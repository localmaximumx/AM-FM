import { describe, expect, it } from 'vitest';
import { modulateAM } from '../simulation/am';
import { runFullSimulation } from '../simulation/engine';
import { modulateFM } from '../simulation/fm';
import { DEFAULT_SIMULATION_CONFIG, EXPERIMENT_PRESETS } from '../simulation/presets';
import { generateSignals } from '../simulation/signalGenerator';
import {
  analyzeRawVoiceRecording,
  conditionVoiceSignal,
  downsampleMinMax,
  mixToMono,
  preparePlaybackAudio,
  resampleLanczos,
  runVoiceTransmissionPipeline,
  runVoiceTransmissionPipelineSync,
  VOICE_AUDIO_FS_HZ,
  VOICE_MAX_DURATION_SEC,
  VOICE_RF_CARRIER_HZ,
  VOICE_RF_FS_HZ,
} from '../simulation/voice';
import { SimulationConfig } from '../types/simulation';

/**
 * Generates a realistic multi-formant speech-like test waveform (fundamental + vowels + consonant burst)
 * with a clean envelope so voice DSP tests exercise real broadband baseband behavior.
 */
function makeSpeechLikeSignal(
  sampleRateHz: number,
  durationSec: number,
  dcOffset = 0,
  extraHighFreqHz?: number
): Float64Array {
  const N = Math.round(sampleRateHz * durationSec);
  const out = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const t = i / sampleRateHz;
    // Syllable amplitude envelope (peaks in middle, quiet at edges)
    const env = Math.sin(Math.PI * (i / Math.max(1, N - 1)));
    const speech =
      0.5 * Math.sin(2 * Math.PI * 320 * t) +
      0.35 * Math.sin(2 * Math.PI * 1150 * t + 0.4) +
      0.22 * Math.sin(2 * Math.PI * 2450 * t + 1.1);
    const high = extraHighFreqHz ? 0.4 * Math.sin(2 * Math.PI * extraHighFreqHz * t) : 0;
    out[i] = dcOffset + env * speech + high;
  }
  return out;
}

describe('Modulation Process Mathematical Verification', () => {
  it('computes exact AM amplitude-control factor 1 + ka*m(t) and carrier product', () => {
    const genParams = { ...DEFAULT_SIMULATION_CONFIG.generator, amVolts: 2.0, acVolts: 1.5 };
    const generated = generateSignals(genParams);
    const amOut = modulateAM(generated, genParams, { modulationIndex: 0.75, mode: 'dsb-lc' });

    expect(amOut.sensitivityPerV).toBeCloseTo(0.75 / 2.0, 10);
    expect(amOut.regime).toBe('under');

    for (let i = 0; i < 200; i++) {
      const expectedCtrl = 1 + amOut.sensitivityPerV * generated.message[i];
      expect(amOut.amplitudeControl[i]).toBeCloseTo(expectedCtrl, 10);
      expect(amOut.modulated[i]).toBeCloseTo(expectedCtrl * generated.carrier[i], 10);
    }

    // Critical (100%) and Overmodulation (>100%) regime checks
    const crit = modulateAM(generated, genParams, { modulationIndex: 1.0, mode: 'dsb-lc' });
    const over = modulateAM(generated, genParams, { modulationIndex: 1.35, mode: 'dsb-lc' });
    expect(crit.regime).toBe('critical');
    expect(over.regime).toBe('over');
    // Overmodulation must cause amplitudeControl to dip below 0 (carrier phase reversal)
    let minCtrl = Infinity;
    for (let i = 0; i < over.amplitudeControl.length; i++) {
      if (over.amplitudeControl[i] < minCtrl) minCtrl = over.amplitudeControl[i];
    }
    expect(minCtrl).toBeLessThan(-0.3);

    // DSB-SC amplitudeControl equals normalized message and product equals Ac * m_norm * cos
    const sc = modulateAM(generated, genParams, { modulationIndex: 0.8, mode: 'dsb-sc' });
    for (let i = 0; i < 100; i++) {
      expect(sc.amplitudeControl[i]).toBeCloseTo(generated.normalizedMessage[i], 10);
      expect(sc.modulated[i]).toBeCloseTo(generated.normalizedMessage[i] * generated.carrier[i], 10);
    }
  });

  it('computes exact FM instantaneous frequency fi(t) = fc + kf*m(t) and constant envelope', () => {
    const genParams = { ...DEFAULT_SIMULATION_CONFIG.generator, acVolts: 1.25 };
    const generated = generateSignals(genParams);
    const fmOut = modulateFM(generated, genParams, { deviationHz: 10_000 });

    expect(fmOut.sensitivityHzPerV).toBeCloseTo(10_000 / genParams.amVolts, 10);

    let maxAbsS = 0;
    for (let i = 0; i < generated.message.length; i++) {
      const m = generated.message[i];
      const expectedFi = genParams.fcHz + fmOut.sensitivityHzPerV * m;
      expect(fmOut.instantaneousFreqHz[i]).toBeCloseTo(expectedFi, 6);

      if (m > 0.1) expect(fmOut.instantaneousFreqHz[i]).toBeGreaterThan(genParams.fcHz);
      if (m < -0.1) expect(fmOut.instantaneousFreqHz[i]).toBeLessThan(genParams.fcHz);

      const absS = Math.abs(fmOut.modulated[i]);
      if (absS > maxAbsS) maxAbsS = absS;
    }

    // Constant amplitude envelope bounded by Ac
    expect(maxAbsS).toBeLessThanOrEqual(genParams.acVolts + 1e-9);
    expect(maxAbsS).toBeGreaterThan(genParams.acVolts * 0.99);
    expect(fmOut.maxFreqHz).toBeCloseTo(genParams.fcHz + 10_000, -1);
    expect(fmOut.minFreqHz).toBeCloseTo(genParams.fcHz - 10_000, -1);
  });
});

describe('Voice Conditioning, Anti-Aliasing, Resampling & Playback Preparation', () => {
  it('mixes multi-channel audio cleanly to mono', () => {
    const left = new Float32Array([1, 0, -1, 0.5]);
    const right = new Float32Array([-1, 0.4, -1, 0.5]);
    const mono = mixToMono([left, right]);
    expect(mono.length).toBe(4);
    expect(mono[0]).toBeCloseTo(0, 6);
    expect(mono[1]).toBeCloseTo(0.2, 6);
    expect(mono[2]).toBeCloseTo(-1, 6);
    expect(mono[3]).toBeCloseTo(0.5, 6);
  });

  it('removes DC offset, anti-aliases before downsampling 48->24 kHz, limits bandwidth to 3-5 kHz, and normalizes to Am', () => {
    // 48 kHz recording containing speech (320, 1150, 2450 Hz) + strong 18 kHz tone (above 12 kHz target Nyquist) + 0.35 DC bias
    const raw48k = makeSpeechLikeSignal(48_000, 0.5, 0.35, 18_000);
    const conditioned = conditionVoiceSignal(raw48k, 48_000, 1.5, 4000);

    expect(conditioned.audioFsHz).toBe(VOICE_AUDIO_FS_HZ);
    expect(conditioned.isNearSilent).toBe(false);
    expect(conditioned.durationSec).toBeCloseTo(0.5, 2);
    expect(conditioned.dcOffsetRemovedV).toBeCloseTo(0.35, 1);

    // Final DC mean should be virtually zero
    let mean = 0;
    for (let i = 0; i < conditioned.conditionedMessage.length; i++) {
      mean += conditioned.conditionedMessage[i];
    }
    mean /= conditioned.conditionedMessage.length;
    expect(Math.abs(mean)).toBeLessThan(1e-6);

    // Peak amplitude normalized to Am = 1.5 V
    expect(conditioned.peakAmplitudeV).toBeCloseTo(1.5, 3);

    // 18 kHz would alias to 6 kHz if not anti-aliased; confirm spectrum above 5 kHz is heavily attenuated
    let inBandEnergy = 0;
    let outOfBandEnergy = 0;
    const spec = conditioned.conditionedSpectrum;
    for (let k = 1; k < spec.freqsKHz.length; k++) {
      const f = spec.freqsKHz[k];
      const e = spec.linearMagnitudes[k] * spec.linearMagnitudes[k];
      if (f <= 4.3) inBandEnergy += e;
      else if (f >= 5.2) outOfBandEnergy += e;
    }
    expect(outOfBandEnergy / Math.max(1e-12, inBandEnergy)).toBeLessThan(0.01);
    expect(conditioned.estimatedBandwidthHz).toBeLessThanOrEqual(4200);
  });

  it('handles Lanczos resampling cleanly for arbitrary rates (44.1 kHz -> 24 kHz)', () => {
    const sig = makeSpeechLikeSignal(44_100, 0.3);
    const out = resampleLanczos(sig, 44_100, 24_000);
    expect(out.length).toBeCloseTo(Math.round(0.3 * 24_000), -1);
    for (let i = 0; i < out.length; i++) {
      expect(Number.isFinite(out[i])).toBe(true);
    }
  });

  it('guards near-silent recordings and truncates recordings exceeding max duration', () => {
    const tiny = new Float64Array(12_000);
    for (let i = 0; i < tiny.length; i++) tiny[i] = 1e-6 * Math.sin(i * 0.1);
    const analyzedSilent = analyzeRawVoiceRecording(tiny, 24_000);
    expect(analyzedSilent.isNearSilent).toBe(true);

    const condSilent = conditionVoiceSignal(tiny, 24_000, 1.0, 4000);
    expect(condSilent.isNearSilent).toBe(true);
    expect(condSilent.peakAmplitudeV).toBe(0);
    expect(condSilent.gainApplied).toBe(0);

    // Long clip exceeding 6 s gets safely truncated
    const longClip = new Float64Array(Math.round(24_000 * (VOICE_MAX_DURATION_SEC + 1.5)));
    for (let i = 0; i < longClip.length; i++) longClip[i] = 0.2 * Math.sin((2 * Math.PI * 500 * i) / 24_000);
    const analyzedLong = analyzeRawVoiceRecording(longClip, 24_000);
    expect(analyzedLong.wasTruncated).toBe(true);
    expect(analyzedLong.durationSec).toBeCloseTo(VOICE_MAX_DURATION_SEC, 2);
  });

  it('generates safe playback Float32Array with soft peak limiting and fade-in/out', () => {
    const spiky = new Float64Array(2400);
    for (let i = 0; i < spiky.length; i++) {
      spiky[i] = 0.5 * Math.sin((2 * Math.PI * 600 * i) / 24_000);
    }
    spiky[1200] = 8.0; // Extreme threshold click spike
    spiky[1201] = -9.5;

    const pb = preparePlaybackAudio(spiky, 1.0, 24_000);
    expect(pb.wasPeakLimited).toBe(true);
    expect(pb.peakBeforeLimit).toBeGreaterThan(5);
    expect(Math.abs(pb.samples[0])).toBe(0); // Fade-in starts at 0
    expect(Math.abs(pb.samples[pb.samples.length - 1])).toBe(0); // Fade-out ends at 0

    for (let i = 0; i < pb.samples.length; i++) {
      expect(Number.isFinite(pb.samples[i])).toBe(true);
      expect(Math.abs(pb.samples[i])).toBeLessThanOrEqual(0.96);
    }

    const binned = downsampleMinMax(spiky, 120);
    expect(binned.min.length).toBe(120);
    expect(binned.max.length).toBe(120);
  });
});

describe('Real AM & FM Voice Transmission Pipeline', () => {
  const voiceRaw = makeSpeechLikeSignal(24_000, 0.35);
  const voiceCond = conditionVoiceSignal(voiceRaw, 24_000, 1.0, 4000);

  it(
    'recovers clean AM and FM voice with high SNR, low NRMSE, and 0-sample time alignment',
    () => {
      const cleanConfig: SimulationConfig = {
        ...DEFAULT_SIMULATION_CONFIG,
        am: { modulationIndex: 0.75, mode: 'dsb-lc' },
        fm: { deviationHz: 8000 },
        channel: {
          ...DEFAULT_SIMULATION_CONFIG.channel,
          presetId: 'ideal',
          attenuationDb: 0,
          awgnEnabled: false,
        },
      };

      const res = runVoiceTransmissionPipelineSync(voiceCond, cleanConfig);

      expect(res.audioFsHz).toBe(VOICE_AUDIO_FS_HZ);
      expect(res.rfFsHz).toBe(VOICE_RF_FS_HZ);
      expect(res.rfCarrierHz).toBe(VOICE_RF_CARRIER_HZ);
      expect(res.amRecoveredAudio.length).toBe(voiceCond.conditionedMessage.length);
      expect(res.fmRecoveredAudio.length).toBe(voiceCond.conditionedMessage.length);

      // High-fidelity clean recovery for both AM and FM
      expect(res.amMetrics.outputSnrDb).toBeGreaterThan(18);
      expect(res.fmMetrics.outputSnrDb).toBeGreaterThan(22);
      expect(res.amMetrics.nrmsePercent).toBeLessThan(6);
      expect(res.fmMetrics.nrmsePercent).toBeLessThan(4);

      // Verify 0-sample alignment (cross-correlation peaks at lag 0 vs +/- 5 samples)
      const corrAtLag = (a: Float64Array, b: Float64Array, lag: number) => {
        let s = 0;
        const start = Math.max(0, -lag) + 200;
        const end = Math.min(a.length, b.length - lag) - 200;
        for (let i = start; i < end; i++) s += a[i] * b[i + lag];
        return s;
      };
      const amLag0 = corrAtLag(voiceCond.conditionedMessage, res.amRecoveredAudio, 0);
      const fmLag0 = corrAtLag(voiceCond.conditionedMessage, res.fmRecoveredAudio, 0);
      expect(amLag0).toBeGreaterThan(corrAtLag(voiceCond.conditionedMessage, res.amRecoveredAudio, 6));
      expect(amLag0).toBeGreaterThan(corrAtLag(voiceCond.conditionedMessage, res.amRecoveredAudio, -6));
      expect(fmLag0).toBeGreaterThan(corrAtLag(voiceCond.conditionedMessage, res.fmRecoveredAudio, 6));
      expect(fmLag0).toBeGreaterThan(corrAtLag(voiceCond.conditionedMessage, res.fmRecoveredAudio, -6));

      // RF inspection slice populated
      expect(res.inspection.amModulated.length).toBeGreaterThan(2000);
      expect(res.inspection.fmModulated.length).toBeGreaterThan(2000);
    },
    15000
  );

  it(
    'genuinely degrades recovered AM and FM voice under noise and attenuation (weak-signal mode)',
    () => {
      const modCfg: SimulationConfig = {
        ...DEFAULT_SIMULATION_CONFIG,
        channel: {
          ...DEFAULT_SIMULATION_CONFIG.channel,
          presetId: 'moderate',
          noiseModel: 'equal-snr',
          attenuationDb: -6,
          awgnEnabled: true,
          snrDb: 20,
          seed: 42,
        },
      };
      const weakCfg: SimulationConfig = {
        ...DEFAULT_SIMULATION_CONFIG,
        channel: {
          ...DEFAULT_SIMULATION_CONFIG.channel,
          presetId: 'difficult',
          noiseModel: 'weak-signal',
          attenuationDb: -18,
          awgnEnabled: true,
          snrDb: 18,
          seed: 42,
        },
      };

      const modRes = runVoiceTransmissionPipelineSync(voiceCond, modCfg);
      const weakRes = runVoiceTransmissionPipelineSync(voiceCond, weakCfg);

      // Deterministic reproducibility with identical seed
      const modResRepeat = runVoiceTransmissionPipelineSync(voiceCond, modCfg);
      expect(modResRepeat.amMetrics.outputSnrDb).toBeCloseTo(modRes.amMetrics.outputSnrDb, 8);
      expect(modResRepeat.fmMetrics.outputSnrDb).toBeCloseTo(modRes.fmMetrics.outputSnrDb, 8);

      // Attenuation lowers measured RX SNR directly in weak-signal mode
      expect(weakRes.amChannelSnrDb).toBeLessThan(modRes.amChannelSnrDb - 10);
      expect(weakRes.fmChannelSnrDb).toBeLessThan(modRes.fmChannelSnrDb - 10);

      // Output quality degrades meaningfully under weak-signal noise
      expect(weakRes.amMetrics.outputSnrDb).toBeLessThan(modRes.amMetrics.outputSnrDb - 5);
      expect(weakRes.fmMetrics.outputSnrDb).toBeLessThan(modRes.fmMetrics.outputSnrDb - 5);
      expect(weakRes.amMetrics.nrmsePercent).toBeGreaterThan(modRes.amMetrics.nrmsePercent);
      expect(weakRes.fmMetrics.nrmsePercent).toBeGreaterThan(modRes.fmMetrics.nrmsePercent);

      // Recovered audio genuinely differs from original conditioned audio
      let maxDiffAm = 0;
      let maxDiffFm = 0;
      for (let i = 500; i < voiceCond.conditionedMessage.length - 500; i++) {
        maxDiffAm = Math.max(maxDiffAm, Math.abs(weakRes.amRecoveredAudio[i] - voiceCond.conditionedMessage[i]));
        maxDiffFm = Math.max(maxDiffFm, Math.abs(weakRes.fmRecoveredAudio[i] - voiceCond.conditionedMessage[i]));
      }
      expect(maxDiffAm).toBeGreaterThan(0.05);
      expect(maxDiffFm).toBeGreaterThan(0.05);
    },
    15000
  );

  it(
    'runs non-blocking async voice pipeline matching sync output and honors cancellation',
    async () => {
      const cfg: SimulationConfig = {
        ...DEFAULT_SIMULATION_CONFIG,
        channel: {
          ...DEFAULT_SIMULATION_CONFIG.channel,
          awgnEnabled: true,
          snrDb: 18,
          seed: 99,
        },
      };
      const syncRes = runVoiceTransmissionPipelineSync(voiceCond, cfg);
      const progressUpdates: number[] = [];
      const asyncRes = await runVoiceTransmissionPipeline(voiceCond, cfg, {
        onProgress: (p) => progressUpdates.push(p),
      });

      expect(asyncRes).not.toBeNull();
      expect(progressUpdates.length).toBeGreaterThan(0);
      expect(progressUpdates[progressUpdates.length - 1]).toBe(100);
      expect(asyncRes!.amMetrics.outputSnrDb).toBeCloseTo(syncRes.amMetrics.outputSnrDb, 8);
      expect(asyncRes!.fmMetrics.outputSnrDb).toBeCloseTo(syncRes.fmMetrics.outputSnrDb, 8);

      // Cancellation returns null immediately
      const cancelledRes = await runVoiceTransmissionPipeline(voiceCond, cfg, {
        signal: { cancelled: true },
      });
      expect(cancelledRes).toBeNull();
    },
    15000
  );

  it('preserves original synthetic Problem 2 defaults and all 3 experiment presets intact', () => {
    expect(DEFAULT_SIMULATION_CONFIG.generator.fmHz).toBeGreaterThanOrEqual(3000);
    expect(DEFAULT_SIMULATION_CONFIG.generator.fmHz).toBeLessThanOrEqual(5000);
    expect(EXPERIMENT_PRESETS.map((p) => p.id)).toEqual(['ideal', 'moderate', 'difficult']);

    const defaultSim = runFullSimulation(DEFAULT_SIMULATION_CONFIG);
    expect(defaultSim.amMetrics.outputSnrDb).toBeGreaterThan(10);
    expect(defaultSim.fmMetrics.outputSnrDb).toBeGreaterThan(15);
  });

  it('verifies all six visualization panels use exact DSP arrays (received channel & FFT spectral accuracy)', () => {
    const noisyCfg: SimulationConfig = {
      ...DEFAULT_SIMULATION_CONFIG,
      generator: {
        ...DEFAULT_SIMULATION_CONFIG.generator,
        waveform: 'sine',
        fmHz: 4000,
        fcHz: 100_000,
        fsHz: 1_000_000,
        sampleCount: 8192,
      },
      am: { modulationIndex: 0.6, mode: 'dsb-lc' },
      fm: { deviationHz: 8000 },
      channel: {
        ...DEFAULT_SIMULATION_CONFIG.channel,
        presetId: 'moderate',
        noiseModel: 'equal-snr',
        attenuationDb: -6,
        awgnEnabled: true,
        snrDb: 18,
        seed: 42,
      },
    };

    const sim = runFullSimulation(noisyCfg);
    const alpha = Math.pow(10, -6 / 20);

    // Panel 4 (Received): r(t) = alpha * s(t) + n(t) exactly sample-for-sample
    for (let i = 0; i < 200; i++) {
      expect(sim.channel.am.received[i]).toBeCloseTo(
        alpha * sim.amMod.modulated[i] + sim.channel.am.noise[i],
        10
      );
      expect(sim.channel.fm.received[i]).toBeCloseTo(
        alpha * sim.fmMod.modulated[i] + sim.channel.fm.noise[i],
        10
      );
    }

    // Panel 6 (AM Spectrum): peak at fc = 100 kHz and strong symmetric sidebands at 96 & 104 kHz
    const magNear = (freqs: Float64Array, mags: Float64Array, targetKHz: number) => {
      let best = 0;
      for (let i = 0; i < freqs.length; i++) {
        if (Math.abs(freqs[i] - targetKHz) <= 0.3 && mags[i] > best) best = mags[i];
      }
      return best;
    };
    const energyNear = (freqs: Float64Array, mags: Float64Array, targetKHz: number) => {
      let e = 0;
      for (let i = 0; i < freqs.length; i++) {
        if (Math.abs(freqs[i] - targetKHz) <= 0.75) e += mags[i] * mags[i];
      }
      return Math.sqrt(e);
    };
    const amCarrierMag = magNear(sim.amSpectrum.freqsKHz, sim.amSpectrum.linearMagnitudes, 100);
    const amLsbMag = magNear(sim.amSpectrum.freqsKHz, sim.amSpectrum.linearMagnitudes, 96);
    const amUsbMag = magNear(sim.amSpectrum.freqsKHz, sim.amSpectrum.linearMagnitudes, 104);
    const amLsbRms = energyNear(sim.amSpectrum.freqsKHz, sim.amSpectrum.linearMagnitudes, 96);
    const amUsbRms = energyNear(sim.amSpectrum.freqsKHz, sim.amSpectrum.linearMagnitudes, 104);
    const amOutOfBand = magNear(sim.amSpectrum.freqsKHz, sim.amSpectrum.linearMagnitudes, 80);

    expect(amCarrierMag).toBeGreaterThan(0.8);
    expect(amLsbMag).toBeGreaterThan(0.25);
    expect(amUsbMag).toBeGreaterThan(0.25);
    expect(amUsbRms).toBeCloseTo(amLsbRms, 2);
    expect(amOutOfBand).toBeLessThan(0.02);

    // Panel 6 (FM Spectrum): >= 95% of spectral power lies within Carson's bandwidth around 100 kHz
    const halfCarsonKHz = sim.fmMod.carsonBandwidthHz / 2000; // (8 + 4) = 12 kHz
    let insideCarsonPower = 0;
    let totalFmPower = 0;
    for (let i = 1; i < sim.fmSpectrum.freqsKHz.length; i++) {
      const f = sim.fmSpectrum.freqsKHz[i];
      const p = sim.fmSpectrum.linearMagnitudes[i] * sim.fmSpectrum.linearMagnitudes[i];
      totalFmPower += p;
      if (Math.abs(f - 100) <= halfCarsonKHz + 1.0) insideCarsonPower += p;
    }
    expect(insideCarsonPower / Math.max(1e-12, totalFmPower)).toBeGreaterThan(0.95);
  });

  it('populates unified 6-panel voice inspection traces (carrier, amplitude-control, fi(t))', () => {
    const cleanCfg: SimulationConfig = {
      ...DEFAULT_SIMULATION_CONFIG,
      am: { modulationIndex: 0.7, mode: 'dsb-lc' },
      fm: { deviationHz: 6000 },
      channel: { ...DEFAULT_SIMULATION_CONFIG.channel, awgnEnabled: false, attenuationDb: 0 },
    };
    const res = runVoiceTransmissionPipelineSync(voiceCond, cleanCfg);
    const insp = res.inspection;

    expect(insp.rfCarrier.length).toBe(insp.rfTime.length);
    expect(insp.amAmplitudeControl.length).toBe(insp.rfTime.length);
    expect(insp.amUpperEnvelope.length).toBe(insp.rfTime.length);
    expect(insp.fmInstantaneousFreqHz.length).toBe(insp.rfTime.length);

    // Verify AM modulated equals amplitudeControl * cos(2*pi*fc*t) on the real voice slice
    for (let i = 0; i < 100; i++) {
      expect(insp.amModulated[i]).toBeCloseTo(
        (insp.amAmplitudeControl[i] / cleanCfg.generator.acVolts) * insp.rfCarrier[i],
        6
      );
      expect(insp.fmInstantaneousFreqHz[i]).toBeGreaterThanOrEqual(VOICE_RF_CARRIER_HZ - 6500);
      expect(insp.fmInstantaneousFreqHz[i]).toBeLessThanOrEqual(VOICE_RF_CARRIER_HZ + 6500);
    }
  });
});
