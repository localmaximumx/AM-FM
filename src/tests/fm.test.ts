import { describe, expect, it } from 'vitest';
import { demodulateFM } from '../simulation/demodulation';
import { modulateFM } from '../simulation/fm';
import { computeRecoveryMetrics } from '../simulation/metrics';
import { DEFAULT_SIMULATION_CONFIG } from '../simulation/presets';
import { generateSignals } from '../simulation/signalGenerator';

describe('FM Modulation & Analytic Discriminator', () => {
  const genParams = { ...DEFAULT_SIMULATION_CONFIG.generator };
  const generated = generateSignals(genParams);

  it('computes accurate beta, instantaneous frequency, Carson bandwidth, and Bessel coefficients', () => {
    const fm = modulateFM(generated, genParams, { deviationHz: 5000 });
    expect(fm.beta).toBeCloseTo(1.25, 4);
    expect(fm.carsonBandwidthHz).toBeCloseTo(18000, 1);
    expect(fm.minFreqHz).toBeCloseTo(95000, 1);
    expect(fm.maxFreqHz).toBeCloseTo(105000, 1);
    expect(fm.regime).toBe('wideband');
    expect(fm.besselCoefficients[0]).toBeCloseTo(0.646, 2);
    expect(fm.besselCoefficients[1]).toBeCloseTo(0.511, 2);
  });

  it('recovers message accurately via analytic Hilbert frequency discriminator in clean channel', () => {
    const fmParams = { deviationHz: 5000 };
    const fm = modulateFM(generated, genParams, fmParams);
    const rx = demodulateFM(
      fm.modulated,
      genParams,
      fmParams,
      DEFAULT_SIMULATION_CONFIG.receiver,
      1.0,
      Infinity
    );
    const metrics = computeRecoveryMetrics(generated.message, rx.recoveredMessage, Infinity);
    expect(metrics.nrmsePercent).toBeLessThan(1.5);
    expect(metrics.outputSnrDb).toBeGreaterThan(30);
  });
});
