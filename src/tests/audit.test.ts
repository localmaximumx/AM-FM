import { describe, expect, it } from 'vitest';
import { modulateAM } from '../simulation/am';
import { simulateChannel } from '../simulation/channel';
import { demodulateAM, demodulateFM } from '../simulation/demodulation';
import { computeSnrSweepCurve } from '../simulation/engine';
import { computeOneSidedSpectrum } from '../simulation/fft';
import { besselJ, modulateFM } from '../simulation/fm';
import { computeRecoveryMetrics } from '../simulation/metrics';
import { DEFAULT_SIMULATION_CONFIG } from '../simulation/presets';
import { generateSignals } from '../simulation/signalGenerator';
import { calculateAllTCO, DEFAULT_TCO_ASSUMPTIONS, evaluateDecisionMatrix } from '../simulation/tco';
import { WindowType } from '../types/simulation';

describe('Engineering Audit Verification Suite', () => {
  const baseGen = DEFAULT_SIMULATION_CONFIG.generator;

  it('prevents AM mu = 0 division-by-zero blowup in clean and noisy channels', () => {
    const gen = generateSignals(baseGen);
    const am = modulateAM(gen, baseGen, { modulationIndex: 0, mode: 'dsb-lc' });
    const chNoisy = simulateChannel(am.modulated, am.modulated, baseGen.fsHz, {
      ...DEFAULT_SIMULATION_CONFIG.channel,
      awgnEnabled: true,
      snrDb: 20,
    });
    const rxNoisy = demodulateAM(
      chNoisy.am.received,
      baseGen,
      { modulationIndex: 0, mode: 'dsb-lc' },
      DEFAULT_SIMULATION_CONFIG.receiver,
      chNoisy.linearGain
    );
    const metrics = computeRecoveryMetrics(gen.message, rxNoisy.recoveredMessage, 20, 'raw');

    const maxAbs = rxNoisy.recoveredMessage.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    expect(maxAbs).toBeLessThan(0.3);
    expect(metrics.nrmsePercent).toBeLessThan(40);
    expect(metrics.outputSnrDb).toBeGreaterThan(-1);
  });

  it('models RC diagonal clipping when amTauUs is too large relative to 1/fm', () => {
    const genParams = { ...baseGen, fmHz: 5000 };
    const gen = generateSignals(genParams);
    const am = modulateAM(gen, genParams, { modulationIndex: 0.8, mode: 'dsb-lc' });

    const rxOptimal = demodulateAM(
      am.modulated,
      genParams,
      { modulationIndex: 0.8, mode: 'dsb-lc' },
      { ...DEFAULT_SIMULATION_CONFIG.receiver, amTauUs: 25 },
      1.0
    );
    const rxClipped = demodulateAM(
      am.modulated,
      genParams,
      { modulationIndex: 0.8, mode: 'dsb-lc' },
      { ...DEFAULT_SIMULATION_CONFIG.receiver, amTauUs: 100 },
      1.0
    );

    const mOptimal = computeRecoveryMetrics(gen.message, rxOptimal.recoveredMessage, Infinity, 'raw');
    const mClipped = computeRecoveryMetrics(gen.message, rxClipped.recoveredMessage, Infinity, 'raw');

    expect(rxOptimal.isValidTau).toBe(true);
    expect(rxClipped.isValidTau).toBe(false);
    expect(mOptimal.nrmsePercent).toBeLessThan(3.0);
    expect(mClipped.nrmsePercent).toBeGreaterThan(mOptimal.nrmsePercent * 3);
  });

  it('verifies FM instantaneous frequency model and low boundary transient across beta regimes', () => {
    const regimes = [
      { fmHz: 3000, deviationHz: 1500 }, // beta = 0.50
      { fmHz: 4000, deviationHz: 5000 }, // beta = 1.25
      { fmHz: 5000, deviationHz: 25000 }, // beta = 5.00
    ];

    for (const r of regimes) {
      const gp = { ...baseGen, fmHz: r.fmHz };
      const gen = generateSignals(gp);
      const fm = modulateFM(gen, gp, { deviationHz: r.deviationHz });

      let maxFiErr = 0;
      for (let i = 0; i < gen.message.length; i++) {
        const expected = gp.fcHz + r.deviationHz * gen.normalizedMessage[i];
        maxFiErr = Math.max(maxFiErr, Math.abs(fm.instantaneousFreqHz[i] - expected));
      }
      expect(maxFiErr).toBeLessThan(1e-6);

      const rx = demodulateFM(
        fm.modulated,
        gp,
        { deviationHz: r.deviationHz },
        DEFAULT_SIMULATION_CONFIG.receiver,
        1.0,
        Infinity
      );
      const m = computeRecoveryMetrics(gen.message, rx.recoveredMessage, Infinity, 'raw');
      expect(m.nrmsePercent).toBeLessThan(1.0);
      expect(m.outputSnrDb).toBeGreaterThan(35);
      // Reflection padding keeps t=0 boundary transient well-behaved
      expect(Math.abs(rx.recoveredMessage[0] - gen.message[0])).toBeLessThan(0.6);
    }
  });

  it('demonstrates authentic FM phase-click degradation below IF threshold', () => {
    const gen = generateSignals(baseGen);
    const fm = modulateFM(gen, baseGen, DEFAULT_SIMULATION_CONFIG.fm);

    const chClean = simulateChannel(fm.modulated, fm.modulated, baseGen.fsHz, {
      ...DEFAULT_SIMULATION_CONFIG.channel,
      awgnEnabled: true,
      snrDb: 20,
    });
    const chSubThreshold = simulateChannel(fm.modulated, fm.modulated, baseGen.fsHz, {
      ...DEFAULT_SIMULATION_CONFIG.channel,
      awgnEnabled: true,
      snrDb: -10,
    });

    const rxAbove = demodulateFM(
      chClean.fm.received,
      baseGen,
      DEFAULT_SIMULATION_CONFIG.fm,
      DEFAULT_SIMULATION_CONFIG.receiver,
      chClean.linearGain,
      20
    );
    const rxBelow = demodulateFM(
      chSubThreshold.fm.received,
      baseGen,
      DEFAULT_SIMULATION_CONFIG.fm,
      DEFAULT_SIMULATION_CONFIG.receiver,
      chSubThreshold.linearGain,
      -10
    );

    const mAbove = computeRecoveryMetrics(gen.message, rxAbove.recoveredMessage, 20, 'raw');
    const mBelow = computeRecoveryMetrics(gen.message, rxBelow.recoveredMessage, -10, 'raw');

    expect(mAbove.nrmsePercent).toBeLessThan(1.5);
    expect(mBelow.nrmsePercent).toBeGreaterThan(20.0);
  });

  it('verifies FFT DC, Nyquist, coherent gain normalization across all 4 windows, and FM Bessel amplitudes', () => {
    const N = 4096;
    const fs = 1_000_000;
    const df = fs / N;
    const testSig = new Float64Array(N);
    for (let n = 0; n < N; n++) {
      testSig[n] = 0.75 + 2.0 * Math.cos((2 * Math.PI * 200 * n) / N) + 0.5 * Math.cos(Math.PI * n);
    }

    const windows: WindowType[] = ['rectangular', 'hann', 'hamming', 'blackman'];
    for (const w of windows) {
      const spLin = computeOneSidedSpectrum(testSig, fs, N, w, 'linear');
      const spDbv = computeOneSidedSpectrum(testSig, fs, N, w, 'dbv');

      expect(spLin.linearMagnitudes[0]).toBeCloseTo(0.75, 4);
      expect(spLin.linearMagnitudes[200]).toBeCloseTo(2.0, 4);
      expect(spLin.linearMagnitudes[N / 2]).toBeCloseTo(0.5, 4);
      expect(spLin.peakFreqKHz).toBeCloseTo((200 * df) / 1000, 3);
      expect(spDbv.magnitudes[200]).toBeCloseTo(20 * Math.log10(2.0), 3);
    }

    // Coherent FM Bessel spectrum verification at beta = 1.25
    const N8 = 8192;
    const df8 = fs / N8;
    const fcBin = Math.round(100_000 / df8) * df8;
    const fmBin = Math.round(4_000 / df8) * df8;
    const gp = { ...baseGen, fcHz: fcBin, fmHz: fmBin, sampleCount: N8 };
    const gen = generateSignals(gp);
    const fm = modulateFM(gen, gp, { deviationHz: 1.25 * fmBin });
    const spFm = computeOneSidedSpectrum(fm.modulated, fs, N8, 'hann', 'linear');

    for (let order = 0; order <= 3; order++) {
      const expected = Math.abs(besselJ(order, 1.25));
      const usbIdx = Math.round((fcBin + order * fmBin) / df8);
      const lsbIdx = Math.round((fcBin - order * fmBin) / df8);
      expect(spFm.linearMagnitudes[usbIdx]).toBeCloseTo(expected, 3);
      expect(spFm.linearMagnitudes[lsbIdx]).toBeCloseTo(expected, 3);
    }
  });

  it('cleanly separates raw vs least-squares scaled metrics and channel SNR vs output SNR', () => {
    const N = 1000;
    const orig = new Float64Array(N);
    const gainOffset = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      orig[i] = Math.cos((2 * Math.PI * 10 * i) / N);
      gainOffset[i] = 2.0 * orig[i] - 0.5;
    }

    const rawM = computeRecoveryMetrics(orig, gainOffset, 15, 'raw');
    const scaledM = computeRecoveryMetrics(orig, gainOffset, 15, 'scaled');

    expect(rawM.mse).toBeCloseTo(0.75, 4);
    expect(rawM.nrmsePercent).toBeCloseTo(43.301, 2);
    expect(rawM.inputSnrDb).toBe(15);
    expect(rawM.outputSnrDb).toBeCloseTo(-1.761, 2);

    expect(scaledM.mse).toBeLessThan(1e-20);
    expect(scaledM.outputSnrDb).toBe(80);
    expect(scaledM.inputSnrDb).toBe(15);
  });

  it('computes monotonically improving NRMSE and Output SNR across high-resolution SNR sweep', () => {
    const sweep = computeSnrSweepCurve(DEFAULT_SIMULATION_CONFIG);
    expect(sweep.length).toBeGreaterThanOrEqual(18);
    // Covers sub-0 dB region through 40 dB
    expect(sweep[0].snrDb).toBeLessThan(0);
    expect(sweep[sweep.length - 1].snrDb).toBe(40);
    expect(sweep[0].amNrmse).toBeGreaterThan(sweep[sweep.length - 1].amNrmse);
    expect(sweep[0].fmNrmse).toBeGreaterThan(sweep[sweep.length - 1].fmNrmse);
    expect(sweep[sweep.length - 1].fmOutputSnrDb).toBeGreaterThan(sweep[0].fmOutputSnrDb);
    // Above FM threshold, FM outperforms AM at 20 dB
    const p20 = sweep.find((p) => p.snrDb === 20)!;
    expect(p20.fmNrmse).toBeLessThan(p20.amNrmse);
    expect(p20.fmOutputSnrDb).toBeGreaterThan(p20.amOutputSnrDb);
  });

  it('distinguishes FM theoretical reference states (above / near / below) alongside measured recovery metrics', () => {
    const gen = generateSignals(baseGen);
    const fm = modulateFM(gen, baseGen, DEFAULT_SIMULATION_CONFIG.fm);

    const runAtSnr = (snrDb: number) => {
      const ch = simulateChannel(fm.modulated, fm.modulated, baseGen.fsHz, {
        ...DEFAULT_SIMULATION_CONFIG.channel,
        noiseModel: 'equal-snr',
        attenuationDb: 0,
        awgnEnabled: true,
        snrDb,
      });
      const rx = demodulateFM(
        ch.fm.received,
        baseGen,
        DEFAULT_SIMULATION_CONFIG.fm,
        DEFAULT_SIMULATION_CONFIG.receiver,
        ch.linearGain,
        snrDb
      );
      const metrics = computeRecoveryMetrics(gen.message, rx.recoveredMessage, snrDb, 'raw');
      return { rx, metrics };
    };

    const high = runAtSnr(20);
    const near = runAtSnr(10);
    const low = runAtSnr(5);

    expect(high.rx.isAboveThreshold).toBe(true);
    expect(high.rx.theoreticalReferenceState).toBe('above');
    expect(high.rx.thresholdMarginDb).toBe(10);
    expect(near.rx.theoreticalReferenceState).toBe('near');
    expect(low.rx.isAboveThreshold).toBe(false);
    expect(low.rx.theoreticalReferenceState).toBe('below');
    expect(low.rx.thresholdMarginDb).toBe(-5);

    // Measured NRMSE at 5 dB degrades significantly relative to 20 dB without artificial clamping
    expect(low.metrics.nrmsePercent).toBeGreaterThan(high.metrics.nrmsePercent * 3);
    expect(low.metrics.outputSnrDb).toBeLessThan(high.metrics.outputSnrDb);
  });

  it('calculates complete 5-year TCO with separate receiver distribution and dynamic weighted decision winners', () => {
    const breakdown = calculateAllTCO(DEFAULT_TCO_ASSUMPTIONS);

    // Verify receiver distribution and combined totals are computed accurately and kept distinct
    const ruralAm = breakdown.find((r) => r.id === 'ruralAm')!;
    const urbanFm = breakdown.find((r) => r.id === 'urbanFm')!;
    expect(ruralAm.estimatedReceivers).toBe(5000);
    expect(ruralAm.receiverDistributionKUsd).toBeCloseTo((5000 * 15) / 1000, 4);
    expect(ruralAm.combined5YrKUsd).toBeCloseTo(
      ruralAm.total5YrKUsd + ruralAm.receiverDistributionKUsd,
      4
    );
    expect(urbanFm.estimatedReceivers).toBe(20000);
    expect(urbanFm.receiverDistributionKUsd).toBeCloseTo((20000 * 18) / 1000, 4);

    // Default weights: Rural -> AM, Urban -> FM
    const defaultResult = evaluateDecisionMatrix(breakdown);
    expect(defaultResult.isValidWeights).toBe(true);
    expect(defaultResult.ruralWinner).toBe('AM');
    expect(defaultResult.ruralAm.totalWeightedScore).toBeGreaterThan(
      defaultResult.ruralFm.totalWeightedScore
    );
    expect(defaultResult.urbanWinner).toBe('FM');
    expect(defaultResult.urbanFm.totalWeightedScore).toBeGreaterThan(
      defaultResult.urbanAm.totalWeightedScore
    );

    // Shifting weights heavily to Audio Quality flips Rural winner dynamically to FM
    const audioOnlyResult = evaluateDecisionMatrix(breakdown, {
      coverageWeight: 0,
      tcoWeight: 0,
      audioQualityWeight: 100,
      implSimplicityWeight: 0,
      maintSimplicityWeight: 0,
    });
    expect(audioOnlyResult.ruralWinner).toBe('FM');
    expect(audioOnlyResult.ruralFm.totalWeightedScore).toBeGreaterThan(
      audioOnlyResult.ruralAm.totalWeightedScore
    );

    // Zero total weight is handled safely without throwing or fabricating a winner
    const zeroWeightResult = evaluateDecisionMatrix(breakdown, {
      coverageWeight: 0,
      tcoWeight: 0,
      audioQualityWeight: 0,
      implSimplicityWeight: 0,
      maintSimplicityWeight: 0,
    });
    expect(zeroWeightResult.isValidWeights).toBe(false);
    expect(zeroWeightResult.totalWeight).toBe(0);
    expect(zeroWeightResult.ruralWinner).toBe('NONE');
    expect(zeroWeightResult.urbanWinner).toBe('NONE');
    expect(zeroWeightResult.ruralAm.totalWeightedScore).toBe(0);
  });
});
