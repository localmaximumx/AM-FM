import {
  AMDemodulationOutput,
  AMParams,
  FMDemodulationOutput,
  FMParams,
  ReceiverParams,
  SignalGeneratorParams,
} from '../types/simulation';
import {
  computeAnalyticSignal,
  zeroPhaseBandPassFilter,
  zeroPhaseLowPassFilter,
} from './filters';

/**
 * Genuine AM Demodulator:
 * - For DSB-LC: diode rectifier (half-wave or full-wave) -> RC diode peak envelope detector ->
 *   post-RC smoothing LPF -> DC removal -> gain scaling.
 *   Note: Does NOT access original message m(t). Overmodulation (mu > 1) naturally produces
 *   envelope folding distortion.
 * - For DSB-SC: coherent product detector r(t) * 2 cos(2*pi*fc*t) -> LPF -> scaling.
 */
export interface DemodulationBlockOptions {
  /** Override per-block DC subtraction (e.g., theoretical carrier bias) so voice blocks have zero DC step */
  dcBiasOverride?: number;
  /** Override baseband audio LPF cutoff (e.g., exact 3–5 kHz voice bandwidth limit) */
  audioCutoffHzOverride?: number;
  /** Override IF bandpass half-bandwidth in Hz */
  ifHalfBwOverride?: number;
}

export function demodulateAM(
  received: Float64Array,
  genParams: SignalGeneratorParams,
  amParams: AMParams,
  rxParams: ReceiverParams,
  channelGain: number,
  options?: DemodulationBlockOptions
): AMDemodulationOutput {
  const N = received.length;
  const dt = 1 / genParams.fsHz;
  const tauSec = Math.max(1e-6, rxParams.amTauUs * 1e-6);
  const lpfCutoffHz = 1 / (2 * Math.PI * tauSec);

  const safeGain = Math.max(1e-4, channelGain);
  const safeAc = Math.max(1e-4, genParams.acVolts);
  const harmonicFactor = genParams.waveform === 'sine' ? 1.8 : 4.5;
  const smoothingCutoff =
    options?.audioCutoffHzOverride !== undefined
      ? Math.min(genParams.fcHz * 0.45, options.audioCutoffHzOverride)
      : Math.min(
          genParams.fcHz * 0.45,
          Math.max(genParams.fmHz * (genParams.waveform === 'sine' ? 2.5 : 4.5), lpfCutoffHz * 1.4)
        );
  // Pre-detection IF bandpass filter (fair RF/IF selectivity matching FM receiver front-end)
  const amIfHalfBw =
    options?.ifHalfBwOverride !== undefined
      ? options.ifHalfBwOverride
      : Math.max(genParams.fmHz * harmonicFactor, smoothingCutoff);
  const ifFiltered = zeroPhaseBandPassFilter(received, genParams.fsHz, genParams.fcHz, amIfHalfBw);

  const trim = Math.min(Math.floor(N * 0.05), 256);
  const steadyStart = trim;
  const steadyEnd = Math.max(steadyStart + 1, N - trim);
  const steadyMean = (arr: Float64Array) => {
    let sum = 0;
    for (let i = steadyStart; i < steadyEnd; i++) sum += arr[i];
    return sum / (steadyEnd - steadyStart);
  };

  if (amParams.mode === 'dsb-sc') {
    const mixed = new Float64Array(N);
    for (let n = 0; n < N; n++) {
      const t = n * dt;
      mixed[n] = ifFiltered[n] * 2 * Math.cos(2 * Math.PI * genParams.fcHz * t);
    }
    const audioCutoff =
      options?.audioCutoffHzOverride !== undefined
        ? Math.min(genParams.fcHz * 0.4, options.audioCutoffHzOverride)
        : Math.min(genParams.fcHz * 0.4, Math.max(genParams.fmHz * 3.5, lpfCutoffHz));
    const filtered = zeroPhaseLowPassFilter(mixed, genParams.fsHz, audioCutoff);
    const dc = options?.dcBiasOverride !== undefined ? options.dcBiasOverride : steadyMean(filtered);
    const recovered = new Float64Array(N);
    const scale = genParams.amVolts / (safeGain * safeAc);
    for (let n = 0; n < N; n++) {
      recovered[n] = (filtered[n] - dc) * scale;
    }

    return {
      rectified: mixed,
      detectedEnvelope: filtered,
      recoveredMessage: recovered,
      lpfCutoffHz,
      tauUs: rxParams.amTauUs,
      isOvermodulated: false,
      isValidTau: true,
    };
  }

  // Stage 1: Diode Rectification on IF-filtered received signal
  const rectified = new Float64Array(N);
  const isFullWave = rxParams.rectifier === 'full-wave';
  for (let n = 0; n < N; n++) {
    rectified[n] = isFullWave ? Math.abs(ifFiltered[n]) : Math.max(0, ifFiltered[n]);
  }

  // Stage 2: RC Diode Peak-Holding Envelope Detector
  const rcEnvelope = new Float64Array(N);
  const dischargeFactor = Math.exp(-dt / tauSec);
  // Seed initial capacitor voltage near first carrier peak to avoid startup ramp artifact
  let vc = Math.max(
    ...Array.from(rectified.slice(0, Math.max(10, Math.round(genParams.fsHz / genParams.fcHz))))
  );
  for (let n = 0; n < N; n++) {
    if (rectified[n] >= vc) {
      vc = rectified[n];
    } else {
      vc = vc * dischargeFactor;
    }
    rcEnvelope[n] = vc;
  }

  // Stage 3: Post-RC smoothing low-pass filter to attenuate residual carrier ripple
  const detectedEnvelopeRaw = zeroPhaseLowPassFilter(rcEnvelope, genParams.fsHz, smoothingCutoff);

  // Physics of RC sawtooth discharge between carrier peaks:
  // Average over discharge interval Td has gain (1 - exp(-Td/tau)) / (Td/tau) and lag ~ Td/2
  const tDischarge = isFullWave ? 0.5 / genParams.fcHz : 1 / genParams.fcHz;
  const xRatio = tDischarge / tauSec;
  const rcRippleGain = xRatio > 1e-4 ? (1 - Math.exp(-xRatio)) / xRatio : 1;
  const lagSamples = Math.round((0.5 * tDischarge) / dt);

  const detectedEnvelope = new Float64Array(N);
  for (let n = 0; n < N; n++) {
    const srcIdx = Math.min(N - 1, n + lagSamples);
    detectedEnvelope[n] = detectedEnvelopeRaw[srcIdx] / rcRippleGain;
  }

  // Stage 4: Steady-state DC removal + Scaling
  // At mu = 0 (unmodulated carrier), avoid dividing noise/ripple by 1e-4; use nominal unity sensitivity.
  const dcEnv =
    options?.dcBiasOverride !== undefined ? options.dcBiasOverride : steadyMean(detectedEnvelope);
  const recoveredMessage = new Float64Array(N);
  const effectiveMu = amParams.modulationIndex <= 1e-4 ? 1.0 : amParams.modulationIndex;
  const scaleFactor = genParams.amVolts / (safeGain * safeAc * effectiveMu);
  for (let n = 0; n < N; n++) {
    recoveredMessage[n] = (detectedEnvelope[n] - dcEnv) * scaleFactor;
  }

  const tc = 1 / genParams.fcHz;
  const tm = 1 / genParams.fmHz;
  const isValidTau = tauSec > tc * 0.8 && tauSec < tm * 0.4 && amParams.modulationIndex <= 1.0001;

  return {
    rectified,
    detectedEnvelope,
    recoveredMessage,
    lpfCutoffHz,
    tauUs: rxParams.amTauUs,
    isOvermodulated: amParams.modulationIndex > 1.0001,
    isValidTau,
  };
}

/**
 * Genuine FM Frequency Discriminator:
 * 1. IF Bandpass Filter around fc +/- (Delta_f + 1.5*fm)
 * 2. Amplitude Limiter (clips at +/- limiterLevel after AGC normalization)
 * 3. Post-limiter IF Bandpass Filter to strip clipping harmonics
 * 4. Analytic Signal via Hilbert Transform -> Instantaneous Phase -> Unwrap
 * 5. Phase Differentiation -> Instantaneous Frequency f_i(t)
 * 6. Carrier Removal (f_i - fc) -> Discriminator Voltage Vd = V0 + kd*(f_i - fc)
 * 7. Audio Low-Pass Filter + Steady-state DC removal -> Recovered Message m_hat(t)
 */
export function demodulateFM(
  received: Float64Array,
  genParams: SignalGeneratorParams,
  fmParams: FMParams,
  rxParams: ReceiverParams,
  channelGain: number,
  inputSnrDb: number,
  options?: DemodulationBlockOptions
): FMDemodulationOutput {
  const N = received.length;
  const dt = 1 / genParams.fsHz;
  const safeGain = Math.max(1e-4, channelGain);
  const safeAc = Math.max(1e-4, genParams.acVolts);
  const safeAm = Math.max(1e-4, genParams.amVolts);
  const kf = Math.max(1e-4, fmParams.deviationHz / safeAm);

  // Step 1: IF Bandpass Pre-filter (Carson half-bandwidth + margin)
  const ifHalfBw =
    options?.ifHalfBwOverride !== undefined
      ? options.ifHalfBwOverride
      : Math.max(fmParams.deviationHz + 1.5 * genParams.fmHz, 2.5 * genParams.fmHz);
  const bandpassed = zeroPhaseBandPassFilter(received, genParams.fsHz, genParams.fcHz, ifHalfBw);

  // Step 2: AGC + Amplitude Limiter (strips amplitude noise)
  // Normalize carrier to Ac before clipping at +/- fmLimiterVolts
  const agcScale = 1 / safeGain;
  const limiterThreshold = Math.max(0.1, rxParams.fmLimiterVolts);
  const limited = new Float64Array(N);
  for (let n = 0; n < N; n++) {
    const v = bandpassed[n] * agcScale;
    limited[n] = Math.max(-limiterThreshold, Math.min(limiterThreshold, v));
  }

  // Step 3: Post-limiter IF filter to suppress odd clipping harmonics (3*fc, etc.)
  const ifClean = zeroPhaseBandPassFilter(limited, genParams.fsHz, genParams.fcHz, ifHalfBw * 1.15);

  // Step 4: Analytic signal via Hilbert transform & instantaneous phase extraction
  const analytic = computeAnalyticSignal(ifClean);
  const wrappedPhase = new Float64Array(N);
  for (let n = 0; n < N; n++) {
    wrappedPhase[n] = Math.atan2(analytic.im[n], analytic.re[n]);
  }

  // Unwrap phase
  const unwrapped = new Float64Array(N);
  unwrapped[0] = wrappedPhase[0];
  let offset = 0;
  for (let n = 1; n < N; n++) {
    let diff = wrappedPhase[n] - wrappedPhase[n - 1];
    if (diff > Math.PI) offset -= 2 * Math.PI;
    else if (diff < -Math.PI) offset += 2 * Math.PI;
    unwrapped[n] = wrappedPhase[n] + offset;
  }

  // Step 5: Differentiate phase to estimate instantaneous frequency
  const instantaneousFreqHz = new Float64Array(N);
  for (let n = 0; n < N; n++) {
    let dThetaDt = 0;
    if (n === 0) {
      dThetaDt = (unwrapped[1] - unwrapped[0]) / dt;
    } else if (n === N - 1) {
      dThetaDt = (unwrapped[N - 1] - unwrapped[N - 2]) / dt;
    } else {
      dThetaDt = (unwrapped[n + 1] - unwrapped[n - 1]) / (2 * dt);
    }
    instantaneousFreqHz[n] = dThetaDt / (2 * Math.PI);
  }

  // Step 6: Remove carrier frequency fc and scale by discriminator slope kd (V/kHz)
  const v0 = 1.0; // Nominal discriminator DC bias shown in UI (0.5..1.5 V)
  const kdHz = rxParams.fmSlopeKdVPerKhz / 1000; // V/Hz
  const rawDiscriminatorV = new Float64Array(N);
  for (let n = 0; n < N; n++) {
    rawDiscriminatorV[n] = v0 + kdHz * (instantaneousFreqHz[n] - genParams.fcHz);
  }

  // Step 7: Post-detection Audio Low-Pass Filter
  // Allow higher cutoff for non-sinusoidal waveforms so square/triangle edges survive
  const harmonicFactor = genParams.waveform === 'sine' ? 1.8 : 4.5;
  const audioCutoffHz =
    options?.audioCutoffHzOverride !== undefined
      ? Math.min(genParams.fcHz * 0.35, options.audioCutoffHzOverride)
      : Math.min(genParams.fcHz * 0.35, genParams.fmHz * harmonicFactor);
  const discriminatorVoltage = zeroPhaseLowPassFilter(
    rawDiscriminatorV,
    genParams.fsHz,
    audioCutoffHz
  );

  // Step 8: Steady-state DC Block & Scale by 1 / (kd * kf) to recover m_hat(t)
  // Compute DC mean on the interior steady-state window so edge transients never bias gain/offset.
  let dcMean = v0;
  if (options?.dcBiasOverride !== undefined) {
    dcMean = options.dcBiasOverride;
  } else {
    const trim = Math.min(Math.floor(N * 0.05), 256);
    const steadyStart = trim;
    const steadyEnd = Math.max(steadyStart + 1, N - trim);
    let dcSum = 0;
    for (let n = steadyStart; n < steadyEnd; n++) {
      dcSum += discriminatorVoltage[n];
    }
    dcMean = dcSum / (steadyEnd - steadyStart);
  }

  const recoveredMessage = new Float64Array(N);
  const invGain = 1 / Math.max(1e-12, kdHz * kf);
  for (let n = 0; n < N; n++) {
    recoveredMessage[n] = (discriminatorVoltage[n] - dcMean) * invGain;
  }

  // Theoretical FM threshold reference (textbook Rice / Carson click onset benchmark ~10 dB).
  // Kept strictly separate from experimentally measured output degradation (NRMSE / Output SNR).
  void safeAc;
  const ifBandwidthHz = 2 * ifHalfBw;
  const theoreticalThresholdDb = 10.0;
  const thresholdMarginDb = Number.isFinite(inputSnrDb) ? inputSnrDb - theoreticalThresholdDb : 30.0;
  const isAboveThreshold = Number.isFinite(inputSnrDb) ? inputSnrDb >= theoreticalThresholdDb : true;
  const theoreticalReferenceState: 'above' | 'near' | 'below' = !Number.isFinite(inputSnrDb)
    ? 'above'
    : inputSnrDb >= theoreticalThresholdDb + 2
      ? 'above'
      : inputSnrDb >= theoreticalThresholdDb - 2
        ? 'near'
        : 'below';

  return {
    bandpassed,
    limited,
    instantaneousFreqHz,
    discriminatorVoltage,
    recoveredMessage,
    ifBandwidthHz,
    thresholdMarginDb,
    theoreticalThresholdDb,
    theoreticalReferenceState,
    isAboveThreshold,
  };
}
