import {
  FMThresholdReferenceState,
  GeneratedSignals,
  SignalGeneratorParams,
  SimulationConfig,
  SpectrumData,
  VoiceConditioningResult,
  VoiceInspectionSlice,
  VoicePlaybackBuffer,
  VoiceRecordingData,
  VoiceTransmissionResult,
} from '../types/simulation';
import { modulateAM } from './am';
import { simulateChannel } from './channel';
import { demodulateAM, demodulateFM } from './demodulation';
import { computeOneSidedSpectrum, prevOrEqualPowerOf2 } from './fft';
import { removeDcOffset, zeroPhaseLowPassFilter } from './filters';
import { modulateFM } from './fm';
import { computeRecoveryMetrics } from './metrics';
import { computeSignalPower, validateSignalParams } from './signalGenerator';

/** Conditioned voice audio sample rate (Nyquist = 12 kHz, cleanly supports 3–5 kHz speech & Web Audio) */
export const VOICE_AUDIO_FS_HZ = 24_000;
/** Scaled educational voice RF processing sample rate (exact 20x of 24 kHz; 8 samples per 60 kHz carrier cycle) */
export const VOICE_RF_FS_HZ = 480_000;
/** Scaled educational voice RF carrier frequency (leaves clear separation from 5 kHz baseband and 240 kHz Nyquist) */
export const VOICE_RF_CARRIER_HZ = 60_000;
export const VOICE_UPSAMPLE_FACTOR = VOICE_RF_FS_HZ / VOICE_AUDIO_FS_HZ; // 20

export const VOICE_MIN_DURATION_SEC = 0.25;
export const VOICE_MAX_DURATION_SEC = 6.0;
export const VOICE_NEAR_SILENT_RMS = 1e-4;

const CORE_AUDIO_SAMPLES = 2800; // 2800 * 20 = 56,000 RF samples (~116.7 ms)
const PAD_AUDIO_SAMPLES = 200;   // 200 * 20  =  4,000 RF samples (~8.33 ms on each side -> 64,000 total <= 65,536 FFT)

/**
 * Averages one or more channel arrays into a single mono Float64Array.
 */
export function mixToMono(channels: ArrayLike<number>[]): Float64Array {
  if (channels.length === 0) return new Float64Array(0);
  const length = channels[0].length;
  const mono = new Float64Array(length);
  const invCh = 1 / channels.length;

  for (let i = 0; i < length; i++) {
    let sum = 0;
    for (let c = 0; c < channels.length; c++) {
      sum += channels[c][i] ?? 0;
    }
    mono[i] = sum * invCh;
  }
  return mono;
}

/**
 * Computes peak absolute amplitude and RMS amplitude of a signal.
 */
export function computeAmplitudeStats(signal: Float64Array): {
  peak: number;
  rms: number;
  mean: number;
} {
  const N = signal.length;
  if (N === 0) return { peak: 0, rms: 0, mean: 0 };
  let sum = 0;
  let sumSq = 0;
  let peak = 0;
  for (let i = 0; i < N; i++) {
    const v = signal[i];
    sum += v;
    sumSq += v * v;
    const absV = Math.abs(v);
    if (absV > peak) peak = absV;
  }
  return {
    peak,
    rms: Math.sqrt(sumSq / N),
    mean: sum / N,
  };
}

/**
 * Estimates effective audio bandwidth as the frequency containing 95% of cumulative
 * one-sided spectral energy (excluding DC).
 */
export function estimateAudioBandwidthHz(signal: Float64Array, fsHz: number): number {
  if (signal.length < 64 || fsHz <= 0) return 0;
  const fftSize = Math.min(8192, prevOrEqualPowerOf2(signal.length));
  const start = findMostActiveWindowStart(signal, fftSize);
  const slice = signal.subarray(start, Math.min(signal.length, start + fftSize));
  const spec = computeOneSidedSpectrum(slice, fsHz, fftSize, 'hann', 'linear');

  let totalEnergy = 0;
  for (let k = 1; k < spec.linearMagnitudes.length; k++) {
    const m = spec.linearMagnitudes[k];
    totalEnergy += m * m;
  }
  if (totalEnergy <= 1e-18) return 0;

  let accum = 0;
  const threshold = totalEnergy * 0.95;
  for (let k = 1; k < spec.linearMagnitudes.length; k++) {
    const m = spec.linearMagnitudes[k];
    accum += m * m;
    if (accum >= threshold) {
      return spec.freqsKHz[k] * 1000;
    }
  }
  return fsHz / 2;
}

/**
 * Computes a representative one-sided audio spectrum averaged across up to 4 active windows
 * (or the most active window for short clips) so broadband voice energy is faithfully represented.
 */
export function computeVoiceSpectrum(
  signal: Float64Array,
  fsHz: number,
  fftSize = 4096
): SpectrumData {
  if (signal.length < 64) {
    return computeOneSidedSpectrum(new Float64Array(64), fsHz, 64, 'hann', 'linear');
  }
  const effectiveFft = Math.min(fftSize, prevOrEqualPowerOf2(signal.length));
  const start = findMostActiveWindowStart(signal, effectiveFft);
  const slice = signal.subarray(start, Math.min(signal.length, start + effectiveFft));
  return computeOneSidedSpectrum(slice, fsHz, effectiveFft, 'hann', 'linear');
}

/**
 * Builds inspectable metadata for a freshly recorded raw microphone capture.
 */
export function analyzeRawVoiceRecording(
  rawMonoInput: Float64Array,
  sampleRateHz: number,
  maxDurationSec = VOICE_MAX_DURATION_SEC
): VoiceRecordingData {
  const maxSamples = Math.floor(sampleRateHz * maxDurationSec);
  const wasTruncated = rawMonoInput.length > maxSamples;
  const rawMono = wasTruncated ? rawMonoInput.slice(0, maxSamples) : rawMonoInput;
  const durationSec = sampleRateHz > 0 ? rawMono.length / sampleRateHz : 0;
  const stats = computeAmplitudeStats(rawMono);
  const dcRemoved = removeDcOffset(rawMono);
  const dcStats = computeAmplitudeStats(dcRemoved);
  const isNearSilent = dcStats.rms < VOICE_NEAR_SILENT_RMS || dcStats.peak < 1e-4;
  const estimatedBandwidthHz = isNearSilent
    ? 0
    : estimateAudioBandwidthHz(dcRemoved, sampleRateHz);
  const originalSpectrum = computeVoiceSpectrum(dcRemoved, sampleRateHz, 4096);

  return {
    rawMono,
    sampleRateHz,
    durationSec,
    peakAmplitude: stats.peak,
    rmsAmplitude: dcStats.rms,
    estimatedBandwidthHz,
    wasTruncated,
    isNearSilent,
    originalSpectrum,
  };
}

/**
 * Windowed Lanczos-3 resampler for arbitrary sample-rate conversion.
 * Callers downsampling must apply an anti-aliasing low-pass filter beforehand.
 */
export function resampleLanczos(
  signal: Float64Array,
  fromFs: number,
  toFs: number
): Float64Array {
  const inLen = signal.length;
  if (inLen === 0 || fromFs <= 0 || toFs <= 0) return new Float64Array(0);
  if (Math.abs(fromFs - toFs) < 1e-3) return signal.slice();

  const ratio = toFs / fromFs;
  const outLen = Math.max(1, Math.round(inLen * ratio));
  const out = new Float64Array(outLen);
  const a = 3; // Lanczos-3 kernel

  for (let i = 0; i < outLen; i++) {
    const srcPos = i / ratio;
    const center = Math.floor(srcPos);
    let acc = 0;
    let weightSum = 0;

    for (let k = center - a + 1; k <= center + a; k++) {
      if (k < 0 || k >= inLen) continue;
      const x = srcPos - k;
      let w: number;
      if (Math.abs(x) < 1e-9) {
        w = 1;
      } else if (Math.abs(x) < a) {
        const pix = Math.PI * x;
        w = (Math.sin(pix) / pix) * (Math.sin(pix / a) / (pix / a));
      } else {
        w = 0;
      }
      acc += signal[k] * w;
      weightSum += w;
    }

    out[i] = weightSum > 1e-9 ? acc / weightSum : 0;
  }
  return out;
}

/**
 * Documented 6-stage Voice Signal Conditioning Pipeline:
 * 1. Mono input (already mixed via mixToMono if multi-channel)
 * 2. DC offset removal
 * 3. Anti-aliasing zero-phase low-pass filter prior to downsampling (when inputFs > 24 kHz)
 * 4. Lanczos-3 resampling to simulator audio rate (24 kHz)
 * 5. Adjustable 3–5 kHz educational message bandwidth limit filter + residual DC removal
 * 6. Careful peak normalization to target Am (with silence guard to avoid amplifying noise floor)
 */
export function conditionVoiceSignal(
  rawMono: Float64Array,
  inputFsHz: number,
  amVolts: number,
  bandwidthLimitHz: number
): VoiceConditioningResult {
  const clampedBw = Math.max(3000, Math.min(5000, bandwidthLimitHz));
  const targetAm = Math.max(0.1, amVolts);

  if (rawMono.length === 0 || inputFsHz <= 0) {
    return {
      audioFsHz: VOICE_AUDIO_FS_HZ,
      bandwidthLimitHz: clampedBw,
      amVolts: targetAm,
      durationSec: 0,
      conditionedMessage: new Float64Array(0),
      normalizedMessage: new Float64Array(0),
      dcOffsetRemovedV: 0,
      gainApplied: 0,
      peakAmplitudeV: 0,
      rmsAmplitudeV: 0,
      estimatedBandwidthHz: 0,
      isNearSilent: true,
      conditionedSpectrum: computeVoiceSpectrum(new Float64Array(64), VOICE_AUDIO_FS_HZ, 64),
    };
  }

  // Stage 2: Remove DC offset
  const rawStats = computeAmplitudeStats(rawMono);
  const dcRemoved = removeDcOffset(rawMono);

  // Stage 3: Anti-aliasing LPF prior to downsampling
  let preResample = dcRemoved;
  if (inputFsHz > VOICE_AUDIO_FS_HZ * 1.001) {
    const antiAliasCutoff = Math.min(0.42 * VOICE_AUDIO_FS_HZ, clampedBw * 1.15);
    preResample = zeroPhaseLowPassFilter(dcRemoved, inputFsHz, antiAliasCutoff);
  }

  // Stage 4: Resample to simulator audio rate (24 kHz)
  const resampled = resampleLanczos(preResample, inputFsHz, VOICE_AUDIO_FS_HZ);

  // Stage 5: Apply 3–5 kHz educational message bandwidth limit + final DC zeroing
  const bandlimited = removeDcOffset(
    zeroPhaseLowPassFilter(resampled, VOICE_AUDIO_FS_HZ, clampedBw)
  );

  // Stage 6: Careful normalization with silence guard
  const blStats = computeAmplitudeStats(bandlimited);
  const isNearSilent = blStats.rms < VOICE_NEAR_SILENT_RMS || blStats.peak < 1e-4;

  const normalizedMessage = new Float64Array(bandlimited.length);
  const conditionedMessage = new Float64Array(bandlimited.length);
  let gainApplied = 0;

  if (!isNearSilent && blStats.peak > 1e-6) {
    gainApplied = targetAm / blStats.peak;
    const invPeak = 1 / blStats.peak;
    for (let i = 0; i < bandlimited.length; i++) {
      const norm = Math.max(-1, Math.min(1, bandlimited[i] * invPeak));
      normalizedMessage[i] = norm;
      conditionedMessage[i] = norm * targetAm;
    }
  }

  const finalStats = computeAmplitudeStats(conditionedMessage);
  const conditionedSpectrum = computeVoiceSpectrum(conditionedMessage, VOICE_AUDIO_FS_HZ, 4096);
  const estimatedBandwidthHz = isNearSilent
    ? 0
    : estimateAudioBandwidthHz(conditionedMessage, VOICE_AUDIO_FS_HZ);

  return {
    audioFsHz: VOICE_AUDIO_FS_HZ,
    bandwidthLimitHz: clampedBw,
    amVolts: targetAm,
    durationSec: conditionedMessage.length / VOICE_AUDIO_FS_HZ,
    conditionedMessage,
    normalizedMessage,
    dcOffsetRemovedV: rawStats.mean,
    gainApplied,
    peakAmplitudeV: finalStats.peak,
    rmsAmplitudeV: finalStats.rms,
    estimatedBandwidthHz,
    isNearSilent,
    conditionedSpectrum,
  };
}

/**
 * Finds the start index of the window with the highest RMS signal energy,
 * used so short RF inspection scopes & FFT snapshots show active speech rather than silence.
 */
export function findMostActiveWindowStart(signal: Float64Array, windowSamples: number): number {
  const N = signal.length;
  if (N <= windowSamples || windowSamples <= 0) return 0;

  // Avoid extreme edges (first/last 5%) when possible
  const margin = Math.min(Math.floor(N * 0.05), Math.floor((N - windowSamples) / 2));
  const minStart = Math.max(0, margin);
  const maxStart = Math.max(minStart, N - windowSamples - margin);
  const step = Math.max(1, Math.floor(windowSamples / 8));

  let bestStart = minStart;
  let bestEnergy = -1;

  for (let start = minStart; start <= maxStart; start += step) {
    let energy = 0;
    const end = Math.min(N, start + windowSamples);
    for (let i = start; i < end; i++) {
      energy += signal[i] * signal[i];
    }
    if (energy > bestEnergy) {
      bestEnergy = energy;
      bestStart = start;
    }
  }
  return bestStart;
}

/**
 * Downsamples a long waveform into min/max bins for crisp, fast full-clip Canvas display.
 */
export function downsampleMinMax(
  signal: Float64Array,
  numBins: number
): { min: Float64Array; max: Float64Array } {
  const bins = Math.max(1, Math.min(numBins, signal.length || 1));
  const min = new Float64Array(bins);
  const max = new Float64Array(bins);
  const N = signal.length;
  if (N === 0) return { min, max };

  for (let b = 0; b < bins; b++) {
    const start = Math.floor((b * N) / bins);
    const end = Math.max(start + 1, Math.floor(((b + 1) * N) / bins));
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = start; i < end && i < N; i++) {
      const v = signal[i];
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
    min[b] = Number.isFinite(lo) ? lo : 0;
    max[b] = Number.isFinite(hi) ? hi : 0;
  }
  return { min, max };
}

/**
 * Scales a recovered audio signal into a Web Audio Float32Array at a consistent reference level
 * relative to nominalPeakV (so Original, AM, and FM playback loudness is directly comparable),
 * while applying safe soft-limiting if severe channel noise or FM threshold clicks exceed ±0.95.
 */
export function preparePlaybackAudio(
  signal: Float64Array,
  nominalPeakV: number,
  sampleRateHz = VOICE_AUDIO_FS_HZ
): VoicePlaybackBuffer {
  const N = signal.length;
  const out = new Float32Array(N);
  if (N === 0) {
    return {
      samples: out,
      sampleRateHz,
      durationSec: 0,
      peakBeforeLimit: 0,
      wasPeakLimited: false,
    };
  }

  const centered = removeDcOffset(signal);
  const refGain = 0.85 / Math.max(1e-4, nominalPeakV);
  const limitCeiling = 0.95;

  let peakBeforeLimit = 0;
  let wasPeakLimited = false;

  for (let i = 0; i < N; i++) {
    let val = centered[i] * refGain;
    if (!Number.isFinite(val)) val = 0;
    const absV = Math.abs(val);
    if (absV > peakBeforeLimit) peakBeforeLimit = absV;

    if (absV > limitCeiling) {
      wasPeakLimited = true;
      // Smooth tanh soft-clipper above 0.85 so clicks remain audible without digital wraparound
      val = Math.sign(val) * (0.85 + 0.1 * Math.tanh((absV - 0.85) / 0.25));
    }
    out[i] = val;
  }

  // Apply short 5 ms fade-in / fade-out to avoid playback start/end speaker pop
  const fadeSamples = Math.min(Math.floor(N / 4), Math.round(sampleRateHz * 0.005));
  for (let i = 0; i < fadeSamples; i++) {
    const w = i / fadeSamples;
    out[i] *= w;
    out[N - 1 - i] *= w;
  }

  return {
    samples: out,
    sampleRateHz,
    durationSec: N / sampleRateHz,
    peakBeforeLimit,
    wasPeakLimited,
  };
}

/**
 * Upsamples an audio-rate block by an integer factor (20x) using cubic Hermite interpolation
 * followed by a zero-phase LPF at bandwidthLimitHz to eliminate imaging completely.
 */
function upsampleAudioBlockToRf(
  audioBlock: Float64Array,
  factor: number,
  rfFsHz: number,
  bandwidthLimitHz: number
): Float64Array {
  const inLen = audioBlock.length;
  const outLen = inLen * factor;
  const rawUp = new Float64Array(outLen);

  for (let i = 0; i < inLen; i++) {
    const y0 = audioBlock[Math.max(0, i - 1)];
    const y1 = audioBlock[i];
    const y2 = audioBlock[Math.min(inLen - 1, i + 1)];
    const y3 = audioBlock[Math.min(inLen - 1, i + 2)];

    const a0 = -0.5 * y0 + 1.5 * y1 - 1.5 * y2 + 0.5 * y3;
    const a1 = y0 - 2.5 * y1 + 2.0 * y2 - 0.5 * y3;
    const a2 = -0.5 * y0 + 0.5 * y2;
    const a3 = y1;

    const base = i * factor;
    for (let s = 0; s < factor; s++) {
      const t = s / factor;
      rawUp[base + s] = ((a0 * t + a1) * t + a2) * t + a3;
    }
  }

  return zeroPhaseLowPassFilter(rawUp, rfFsHz, bandwidthLimitHz);
}

interface VoiceBlockState {
  audioLen: number;
  amRecoveredFull: Float64Array;
  fmRecoveredFull: Float64Array;
  amSumRxPower: number;
  amSumNoisePower: number;
  fmSumRxPower: number;
  fmSumNoisePower: number;
  totalRfCount: number;
  inspection: VoiceInspectionSlice | null;
}

interface VoiceRunSetup {
  rfGenTemplate: SignalGeneratorParams;
  amFixedNoisePowerW?: number;
  fmFixedNoisePowerW?: number;
  amIfHalfBw: number;
  fmIfHalfBw: number;
  inspectionAudioStart: number;
  inspectionAudioLen: number;
  numBlocks: number;
}

function buildVoiceRunSetup(
  conditioned: VoiceConditioningResult,
  config: SimulationConfig
): VoiceRunSetup {
  const audioLen = conditioned.conditionedMessage.length;
  const ac = Math.max(1e-6, config.generator.acVolts);
  const am = Math.max(1e-6, conditioned.amVolts);
  const mu = Math.max(0, config.am.modulationIndex);
  const isDsbSc = config.am.mode === 'dsb-sc';
  const alpha = Math.pow(10, config.channel.attenuationDb / 20);
  const noiseModel = config.channel.noiseModel ?? 'equal-snr';
  const snrLinear = Math.pow(10, config.channel.snrDb / 10);

  // Global stationary transmitted powers so AWGN floor never pumps between loud/quiet syllables
  const normPower = computeSignalPower(conditioned.normalizedMessage);
  const fmTxPowerW = 0.5 * ac * ac;
  const amTxPowerW = isDsbSc
    ? 0.5 * ac * ac * Math.max(1e-6, normPower)
    : 0.5 * ac * ac * (1 + mu * mu * normPower);

  let amFixedNoisePowerW: number | undefined;
  let fmFixedNoisePowerW: number | undefined;

  if (config.channel.awgnEnabled) {
    if (noiseModel === 'weak-signal') {
      const sharedW = fmTxPowerW / Math.max(1e-12, snrLinear);
      amFixedNoisePowerW = sharedW;
      fmFixedNoisePowerW = sharedW;
    } else {
      amFixedNoisePowerW = (alpha * alpha * amTxPowerW) / Math.max(1e-12, snrLinear);
      fmFixedNoisePowerW = (alpha * alpha * fmTxPowerW) / Math.max(1e-12, snrLinear);
    }
  }

  const bw = conditioned.bandwidthLimitHz;
  const amIfHalfBw = Math.min(VOICE_RF_CARRIER_HZ * 0.45, Math.max(bw * 1.25, 6000));
  const fmIfHalfBw = Math.min(
    VOICE_RF_CARRIER_HZ * 0.65,
    Math.max(config.fm.deviationHz + 1.25 * bw, 2.0 * bw)
  );

  // Pick a 20 ms active-speech window (480 audio samples = 9600 RF samples) for high-res RF inspection
  const inspectionAudioLen = Math.min(audioLen, Math.round(VOICE_AUDIO_FS_HZ * 0.02));
  const inspectionAudioStart = findMostActiveWindowStart(
    conditioned.conditionedMessage,
    inspectionAudioLen
  );

  const rfGenTemplate: SignalGeneratorParams = {
    waveform: 'sine',
    fmHz: bw,
    amVolts: am,
    fcHz: VOICE_RF_CARRIER_HZ,
    acVolts: ac,
    fsHz: VOICE_RF_FS_HZ,
    sampleCount: (CORE_AUDIO_SAMPLES + 2 * PAD_AUDIO_SAMPLES) * VOICE_UPSAMPLE_FACTOR,
  };

  const numBlocks = Math.max(1, Math.ceil(audioLen / CORE_AUDIO_SAMPLES));

  return {
    rfGenTemplate,
    amFixedNoisePowerW,
    fmFixedNoisePowerW,
    amIfHalfBw,
    fmIfHalfBw,
    inspectionAudioStart,
    inspectionAudioLen,
    numBlocks,
  };
}

function processSingleVoiceBlock(
  blockIdx: number,
  conditioned: VoiceConditioningResult,
  config: SimulationConfig,
  setup: VoiceRunSetup,
  state: VoiceBlockState
): void {
  const audioMsg = conditioned.conditionedMessage;
  const audioLen = audioMsg.length;
  const coreStart = blockIdx * CORE_AUDIO_SAMPLES;
  const coreLen = Math.min(CORE_AUDIO_SAMPLES, audioLen - coreStart);
  if (coreLen <= 0) return;

  const padLeft = PAD_AUDIO_SAMPLES;
  const padRight = PAD_AUDIO_SAMPLES;
  const totalAudioLen = padLeft + coreLen + padRight;
  const audioSlice = new Float64Array(totalAudioLen);

  // Fill padded audio slice using real neighboring speech samples (zero-padded outside clip bounds)
  for (let i = 0; i < totalAudioLen; i++) {
    const src = coreStart - padLeft + i;
    if (src >= 0 && src < audioLen) {
      audioSlice[i] = audioMsg[src];
    } else {
      audioSlice[i] = 0;
    }
  }

  // Upsample audio block (24 kHz -> 480 kHz) with zero-phase anti-imaging LPF
  const rfMessage = upsampleAudioBlockToRf(
    audioSlice,
    VOICE_UPSAMPLE_FACTOR,
    VOICE_RF_FS_HZ,
    conditioned.bandwidthLimitHz
  );
  const rfN = rfMessage.length;
  const dt = 1 / VOICE_RF_FS_HZ;
  const invAm = 1 / Math.max(1e-6, conditioned.amVolts);
  const ac = Math.max(1e-6, config.generator.acVolts);

  const rfTime = new Float64Array(rfN);
  const rfNormMessage = new Float64Array(rfN);
  const rfCarrier = new Float64Array(rfN);

  for (let n = 0; n < rfN; n++) {
    const t = n * dt;
    rfTime[n] = t;
    rfNormMessage[n] = rfMessage[n] * invAm;
    rfCarrier[n] = ac * Math.cos(2 * Math.PI * VOICE_RF_CARRIER_HZ * t);
  }

  const blockGenParams: SignalGeneratorParams = {
    ...setup.rfGenTemplate,
    sampleCount: rfN,
  };

  const generatedBlock: GeneratedSignals = {
    time: rfTime,
    message: rfMessage,
    normalizedMessage: rfNormMessage,
    carrier: rfCarrier,
    messagePowerW: computeSignalPower(rfMessage),
    carrierPowerW: computeSignalPower(rfCarrier),
    dt,
    validation: validateSignalParams(blockGenParams),
  };

  // Reuse the EXACT simulator AM & FM modulators
  const amMod = modulateAM(generatedBlock, blockGenParams, config.am);
  const fmMod = modulateFM(generatedBlock, blockGenParams, config.fm);

  // Reuse the EXACT simulator channel with deterministic block seed & stationary noise floor
  const blockChannelParams = {
    ...config.channel,
    seed: config.channel.seed + blockIdx * 7919,
  };
  const ch = simulateChannel(amMod.modulated, fmMod.modulated, VOICE_RF_FS_HZ, blockChannelParams, {
    amFixedNoisePowerW: setup.amFixedNoisePowerW,
    fmFixedNoisePowerW: setup.fmFixedNoisePowerW,
  });

  // Reuse the EXACT simulator AM & FM demodulators with block-safe theoretical DC bias
  const safeGain = Math.max(1e-4, ch.linearGain);
  const isDsbSc = config.am.mode === 'dsb-sc';

  const amDemod = demodulateAM(
    ch.am.received,
    blockGenParams,
    config.am,
    config.receiver,
    ch.linearGain,
    {
      dcBiasOverride: isDsbSc ? 0 : safeGain * ac,
      audioCutoffHzOverride: conditioned.bandwidthLimitHz,
      ifHalfBwOverride: setup.amIfHalfBw,
    }
  );

  const fmDemod = demodulateFM(
    ch.fm.received,
    blockGenParams,
    config.fm,
    config.receiver,
    ch.linearGain,
    ch.fm.actualSnrDb,
    {
      dcBiasOverride: 1.0,
      audioCutoffHzOverride: conditioned.bandwidthLimitHz,
      ifHalfBwOverride: setup.fmIfHalfBw,
    }
  );

  // Extract interior steady-state core samples (discarding left & right overlap pads)
  const rfCoreStart = padLeft * VOICE_UPSAMPLE_FACTOR;
  const rfCoreLen = coreLen * VOICE_UPSAMPLE_FACTOR;

  // Accumulate exact full-clip channel SNR power over interior core
  for (let n = rfCoreStart; n < rfCoreStart + rfCoreLen; n++) {
    const aSig = ch.am.attenuated[n];
    const aNoise = ch.am.noise[n];
    const fSig = ch.fm.attenuated[n];
    const fNoise = ch.fm.noise[n];
    state.amSumRxPower += aSig * aSig;
    state.amSumNoisePower += aNoise * aNoise;
    state.fmSumRxPower += fSig * fSig;
    state.fmSumNoisePower += fNoise * fNoise;
  }
  state.totalRfCount += rfCoreLen;

  // Decimate strictly band-limited (<= 5 kHz << 12 kHz Nyquist) recovered signals back to 24 kHz
  for (let i = 0; i < coreLen; i++) {
    const rfIdx = rfCoreStart + i * VOICE_UPSAMPLE_FACTOR;
    state.amRecoveredFull[coreStart + i] = amDemod.recoveredMessage[rfIdx];
    state.fmRecoveredFull[coreStart + i] = fmDemod.recoveredMessage[rfIdx];
  }

  // Capture high-resolution RF inspection slice if this block contains the active speech window
  if (
    state.inspection === null &&
    setup.inspectionAudioStart >= coreStart &&
    setup.inspectionAudioStart < coreStart + coreLen
  ) {
    const localAudioOffset = setup.inspectionAudioStart - coreStart;
    const availAudio = Math.min(setup.inspectionAudioLen, coreLen - localAudioOffset);
    const sliceRfLen = Math.max(2048, availAudio * VOICE_UPSAMPLE_FACTOR);
    const sliceRfStart = Math.max(
      rfCoreStart,
      Math.min(rfN - sliceRfLen, rfCoreStart + localAudioOffset * VOICE_UPSAMPLE_FACTOR)
    );
    const sliceRfEnd = Math.min(rfN, sliceRfStart + sliceRfLen);
    const actualLen = sliceRfEnd - sliceRfStart;

    const sliceTime = new Float64Array(actualLen);
    for (let k = 0; k < actualLen; k++) {
      sliceTime[k] = k * dt;
    }

    const amModSlice = amMod.modulated.slice(sliceRfStart, sliceRfEnd);
    const fmModSlice = fmMod.modulated.slice(sliceRfStart, sliceRfEnd);

    const rfFftSize = Math.min(8192, prevOrEqualPowerOf2(actualLen));
    const amRfSpectrum = computeOneSidedSpectrum(
      amModSlice,
      VOICE_RF_FS_HZ,
      rfFftSize,
      config.analysis.window,
      config.analysis.scale
    );
    const fmRfSpectrum = computeOneSidedSpectrum(
      fmModSlice,
      VOICE_RF_FS_HZ,
      rfFftSize,
      config.analysis.window,
      config.analysis.scale
    );

    const amAmpCtrlSlice = new Float64Array(actualLen);
    for (let k = 0; k < actualLen; k++) {
      amAmpCtrlSlice[k] = ac * amMod.amplitudeControl[sliceRfStart + k];
    }

    state.inspection = {
      rfFsHz: VOICE_RF_FS_HZ,
      rfCarrierHz: VOICE_RF_CARRIER_HZ,
      audioStartSec: setup.inspectionAudioStart / VOICE_AUDIO_FS_HZ,
      rfTime: sliceTime,
      rfMessage: rfMessage.slice(sliceRfStart, sliceRfEnd),
      rfCarrier: rfCarrier.slice(sliceRfStart, sliceRfEnd),
      amAmplitudeControl: amAmpCtrlSlice,
      amUpperEnvelope: amMod.upperEnvelope.slice(sliceRfStart, sliceRfEnd),
      amLowerEnvelope: amMod.lowerEnvelope.slice(sliceRfStart, sliceRfEnd),
      amModulated: amModSlice,
      amReceived: ch.am.received.slice(sliceRfStart, sliceRfEnd),
      amEnvelope: amDemod.detectedEnvelope.slice(sliceRfStart, sliceRfEnd),
      amRecoveredRf: amDemod.recoveredMessage.slice(sliceRfStart, sliceRfEnd),
      fmInstantaneousFreqHz: fmMod.instantaneousFreqHz.slice(sliceRfStart, sliceRfEnd),
      fmModulated: fmModSlice,
      fmReceived: ch.fm.received.slice(sliceRfStart, sliceRfEnd),
      fmDiscriminator: fmDemod.discriminatorVoltage.slice(sliceRfStart, sliceRfEnd),
      fmRecoveredRf: fmDemod.recoveredMessage.slice(sliceRfStart, sliceRfEnd),
      amRfSpectrum,
      fmRfSpectrum,
    };
  }
}

function finalizeVoiceResult(
  conditioned: VoiceConditioningResult,
  config: SimulationConfig,
  state: VoiceBlockState
): VoiceTransmissionResult {
  // Single global DC removal across the complete assembled audio tracks
  const amRecoveredAudio = removeDcOffset(state.amRecoveredFull);
  const fmRecoveredAudio = removeDcOffset(state.fmRecoveredFull);

  const amChannelSnrDb =
    config.channel.awgnEnabled && state.amSumNoisePower > 1e-18
      ? 10 * Math.log10(state.amSumRxPower / state.amSumNoisePower)
      : Infinity;
  const fmChannelSnrDb =
    config.channel.awgnEnabled && state.fmSumNoisePower > 1e-18
      ? 10 * Math.log10(state.fmSumRxPower / state.fmSumNoisePower)
      : Infinity;

  const amMetrics = computeRecoveryMetrics(
    conditioned.conditionedMessage,
    amRecoveredAudio,
    amChannelSnrDb,
    config.analysis.reference
  );
  const fmMetrics = computeRecoveryMetrics(
    conditioned.conditionedMessage,
    fmRecoveredAudio,
    fmChannelSnrDb,
    config.analysis.reference
  );

  const fmTheoreticalThresholdDb = 10.0;
  const fmTheoreticalReferenceState: FMThresholdReferenceState = !Number.isFinite(fmChannelSnrDb)
    ? 'above'
    : fmChannelSnrDb >= fmTheoreticalThresholdDb + 2
      ? 'above'
      : fmChannelSnrDb >= fmTheoreticalThresholdDb - 2
        ? 'near'
        : 'below';

  const originalPlayback = preparePlaybackAudio(
    conditioned.conditionedMessage,
    conditioned.amVolts,
    VOICE_AUDIO_FS_HZ
  );
  const amPlayback = preparePlaybackAudio(amRecoveredAudio, conditioned.amVolts, VOICE_AUDIO_FS_HZ);
  const fmPlayback = preparePlaybackAudio(fmRecoveredAudio, conditioned.amVolts, VOICE_AUDIO_FS_HZ);

  const originalSpectrum = computeVoiceSpectrum(
    conditioned.conditionedMessage,
    VOICE_AUDIO_FS_HZ,
    4096
  );
  const amRecoveredSpectrum = computeVoiceSpectrum(amRecoveredAudio, VOICE_AUDIO_FS_HZ, 4096);
  const fmRecoveredSpectrum = computeVoiceSpectrum(fmRecoveredAudio, VOICE_AUDIO_FS_HZ, 4096);

  const fallbackSlice: VoiceInspectionSlice = state.inspection ?? {
    rfFsHz: VOICE_RF_FS_HZ,
    rfCarrierHz: VOICE_RF_CARRIER_HZ,
    audioStartSec: 0,
    rfTime: new Float64Array(0),
    rfMessage: new Float64Array(0),
    rfCarrier: new Float64Array(0),
    amAmplitudeControl: new Float64Array(0),
    amUpperEnvelope: new Float64Array(0),
    amLowerEnvelope: new Float64Array(0),
    amModulated: new Float64Array(0),
    amReceived: new Float64Array(0),
    amEnvelope: new Float64Array(0),
    amRecoveredRf: new Float64Array(0),
    fmInstantaneousFreqHz: new Float64Array(0),
    fmModulated: new Float64Array(0),
    fmReceived: new Float64Array(0),
    fmDiscriminator: new Float64Array(0),
    fmRecoveredRf: new Float64Array(0),
    amRfSpectrum: computeOneSidedSpectrum(new Float64Array(64), VOICE_RF_FS_HZ, 64, 'hann', 'linear'),
    fmRfSpectrum: computeOneSidedSpectrum(new Float64Array(64), VOICE_RF_FS_HZ, 64, 'hann', 'linear'),
  };

  return {
    audioFsHz: VOICE_AUDIO_FS_HZ,
    rfFsHz: VOICE_RF_FS_HZ,
    rfCarrierHz: VOICE_RF_CARRIER_HZ,
    bandwidthLimitHz: conditioned.bandwidthLimitHz,
    durationSec: conditioned.durationSec,
    conditionedMessage: conditioned.conditionedMessage,
    amRecoveredAudio,
    fmRecoveredAudio,
    originalPlayback,
    amPlayback,
    fmPlayback,
    originalSpectrum,
    amRecoveredSpectrum,
    fmRecoveredSpectrum,
    amChannelSnrDb,
    fmChannelSnrDb,
    amMetrics,
    fmMetrics,
    fmTheoreticalThresholdDb,
    fmTheoreticalReferenceState,
    inspection: fallbackSlice,
  };
}

/**
 * Synchronous real AM/FM voice transmission pipeline (reuses the exact DSP engine modules).
 * Primarily used by automated unit tests and deterministic benchmarks.
 */
export function runVoiceTransmissionPipelineSync(
  conditioned: VoiceConditioningResult,
  config: SimulationConfig
): VoiceTransmissionResult {
  const setup = buildVoiceRunSetup(conditioned, config);
  const audioLen = conditioned.conditionedMessage.length;
  const state: VoiceBlockState = {
    audioLen,
    amRecoveredFull: new Float64Array(audioLen),
    fmRecoveredFull: new Float64Array(audioLen),
    amSumRxPower: 0,
    amSumNoisePower: 0,
    fmSumRxPower: 0,
    fmSumNoisePower: 0,
    totalRfCount: 0,
    inspection: null,
  };

  for (let b = 0; b < setup.numBlocks; b++) {
    processSingleVoiceBlock(b, conditioned, config, setup, state);
  }

  return finalizeVoiceResult(conditioned, config, state);
}

/**
 * Non-blocking asynchronous real AM/FM voice transmission pipeline.
 * Yields to the browser event loop between DSP blocks so Canvas oscilloscopes and UI never freeze.
 */
export async function runVoiceTransmissionPipeline(
  conditioned: VoiceConditioningResult,
  config: SimulationConfig,
  options?: {
    onProgress?: (percent: number) => void;
    signal?: { cancelled: boolean };
  }
): Promise<VoiceTransmissionResult | null> {
  const setup = buildVoiceRunSetup(conditioned, config);
  const audioLen = conditioned.conditionedMessage.length;
  const state: VoiceBlockState = {
    audioLen,
    amRecoveredFull: new Float64Array(audioLen),
    fmRecoveredFull: new Float64Array(audioLen),
    amSumRxPower: 0,
    amSumNoisePower: 0,
    fmSumRxPower: 0,
    fmSumNoisePower: 0,
    totalRfCount: 0,
    inspection: null,
  };

  let lastYield = typeof performance !== 'undefined' ? performance.now() : 0;

  for (let b = 0; b < setup.numBlocks; b++) {
    if (options?.signal?.cancelled) return null;

    processSingleVoiceBlock(b, conditioned, config, setup, state);

    const pct = Math.round(((b + 1) / setup.numBlocks) * 100);
    options?.onProgress?.(pct);

    const now = typeof performance !== 'undefined' ? performance.now() : 0;
    if (now - lastYield > 16 || b < setup.numBlocks - 1) {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      lastYield = typeof performance !== 'undefined' ? performance.now() : 0;
    }
  }

  if (options?.signal?.cancelled) return null;
  return finalizeVoiceResult(conditioned, config, state);
}
