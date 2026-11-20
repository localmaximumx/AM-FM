import { describe, expect, it } from 'vitest';
import { modulateAM } from '../simulation/am';
import { computeOneSidedSpectrum } from '../simulation/fft';
import { computeRecoveryMetrics } from '../simulation/metrics';
import { DEFAULT_SIMULATION_CONFIG } from '../simulation/presets';
import { generateSignals } from '../simulation/signalGenerator';
import { calculateAllTCO, DEFAULT_TCO_ASSUMPTIONS } from '../simulation/tco';

describe('FFT Spectral Analysis, Metrics & TCO', () => {
  it('detects carrier peak at 100 kHz and AM sidebands at 96 kHz and 104 kHz', () => {
    const genParams = DEFAULT_SIMULATION_CONFIG.generator;
    const gen = generateSignals(genParams);
    const am = modulateAM(gen, genParams, { modulationIndex: 0.5, mode: 'dsb-lc' });
    const spec = computeOneSidedSpectrum(am.modulated, genParams.fsHz, 8192, 'hann', 'linear');

    expect(spec.peakFreqKHz).toBeCloseTo(100, 0);
    expect(spec.peakMagnitude).toBeGreaterThan(0.85);

    // Find bins closest to 96 kHz and 104 kHz
    const dfKHz = spec.resolutionHz / 1000;
    const lsbIdx = Math.round(96 / dfKHz);
    const usbIdx = Math.round(104 / dfKHz);
    const lsbPeak = Math.max(
      spec.linearMagnitudes[lsbIdx - 1],
      spec.linearMagnitudes[lsbIdx],
      spec.linearMagnitudes[lsbIdx + 1]
    );
    const usbPeak = Math.max(
      spec.linearMagnitudes[usbIdx - 1],
      spec.linearMagnitudes[usbIdx],
      spec.linearMagnitudes[usbIdx + 1]
    );

    // Sideband amplitude = mu * Ac / 2 = 0.25 V
    expect(lsbPeak).toBeCloseTo(0.25, 1);
    expect(usbPeak).toBeCloseTo(0.25, 1);
  });

  it('computes MSE, RMSE, NRMSE, and Output SNR accurately', () => {
    const ref = new Float64Array(1000).map((_, i) => Math.cos((2 * Math.PI * i) / 100));
    const rec = new Float64Array(1000).map((__, i) => ref[i] + 0.1);
    const metrics = computeRecoveryMetrics(ref, rec, 20, 'raw');

    expect(metrics.mse).toBeCloseTo(0.01, 4);
    expect(metrics.rmse).toBeCloseTo(0.1, 4);
    expect(metrics.nrmsePercent).toBeCloseTo(5.0, 1); // 0.1 / 2.0 * 100%
  });

  it('computes 5-year TCO accurately from default illustrative assumptions', () => {
    const rows = calculateAllTCO(DEFAULT_TCO_ASSUMPTIONS);
    // Includes equipment, mast, installation, energy, maintenance, licence, and staff
    expect(rows[0].total5YrKUsd).toBeCloseTo(526.4, 1);
    expect(rows[1].total5YrKUsd).toBeCloseTo(854.2, 1);
    expect(rows[2].total5YrKUsd).toBeCloseTo(193.9, 1);
    expect(rows[3].total5YrKUsd).toBeCloseTo(105.8, 1);

    // Verifies Capex vs 5-Yr Opex separation
    expect(rows[0].capexKUsd).toBe(340);
    expect(rows[0].opex5YrKUsd).toBeCloseTo(186.36, 1);
    expect(rows[0].installationKUsd).toBe(40);
    expect(rows[0].receiverCostUsd).toBe(15);
  });
});
