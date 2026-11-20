import { describe, expect, it } from 'vitest';
import { modulateAM } from '../simulation/am';
import { demodulateAM } from '../simulation/demodulation';
import { computeRecoveryMetrics } from '../simulation/metrics';
import { DEFAULT_SIMULATION_CONFIG } from '../simulation/presets';
import { generateSignals } from '../simulation/signalGenerator';

describe('AM Modulation & Envelope Demodulation', () => {
  const genParams = { ...DEFAULT_SIMULATION_CONFIG.generator };
  const generated = generateSignals(genParams);

  it('handles mu = 0 (unmodulated carrier)', () => {
    const am = modulateAM(generated, genParams, { modulationIndex: 0, mode: 'dsb-lc' });
    expect(am.peakEnvelopeV).toBeCloseTo(1.0, 5);
    expect(am.minEnvelopeV).toBeCloseTo(1.0, 5);
    expect(am.efficiencyPercent).toBeCloseTo(0, 5);
    expect(am.regime).toBe('under');
  });

  it('handles mu = 0.5 (50% under-modulated)', () => {
    const am = modulateAM(generated, genParams, { modulationIndex: 0.5, mode: 'dsb-lc' });
    expect(am.peakEnvelopeV).toBeCloseTo(1.5, 5);
    expect(am.minEnvelopeV).toBeCloseTo(0.5, 5);
    expect(am.bandwidthHz).toBeCloseTo(8000, 1);
    expect(am.efficiencyPercent).toBeCloseTo((0.25 / 2.25) * 100, 1);
    expect(am.regime).toBe('under');
  });

  it('handles mu = 1.0 (100% critical modulation)', () => {
    const am = modulateAM(generated, genParams, { modulationIndex: 1.0, mode: 'dsb-lc' });
    expect(am.peakEnvelopeV).toBeCloseTo(2.0, 5);
    expect(am.minEnvelopeV).toBeCloseTo(0.0, 5);
    expect(am.regime).toBe('critical');
  });

  it('detects overmodulation (mu = 1.3) and produces genuine envelope distortion in demodulator', () => {
    const amNormal = modulateAM(generated, genParams, { modulationIndex: 0.5, mode: 'dsb-lc' });
    const rxNormal = demodulateAM(
      amNormal.modulated,
      genParams,
      { modulationIndex: 0.5, mode: 'dsb-lc' },
      DEFAULT_SIMULATION_CONFIG.receiver,
      1.0
    );
    const metricsNormal = computeRecoveryMetrics(generated.message, rxNormal.recoveredMessage, Infinity);
    expect(metricsNormal.nrmsePercent).toBeLessThan(2.0);
    expect(rxNormal.isOvermodulated).toBe(false);

    const amOver = modulateAM(generated, genParams, { modulationIndex: 1.3, mode: 'dsb-lc' });
    expect(amOver.regime).toBe('over');
    const rxOver = demodulateAM(
      amOver.modulated,
      genParams,
      { modulationIndex: 1.3, mode: 'dsb-lc' },
      DEFAULT_SIMULATION_CONFIG.receiver,
      1.0
    );
    const metricsOver = computeRecoveryMetrics(generated.message, rxOver.recoveredMessage, Infinity);
    expect(rxOver.isOvermodulated).toBe(true);
    // Overmodulation folding causes significant NRMSE degradation
    expect(metricsOver.nrmsePercent).toBeGreaterThan(5.0);
  });

  it('supports DSB-SC suppressed-carrier modulation and coherent demodulation', () => {
    const amSc = modulateAM(generated, genParams, { modulationIndex: 0.5, mode: 'dsb-sc' });
    expect(amSc.efficiencyPercent).toBeCloseTo(100, 3);
    expect(amSc.minEnvelopeV).toBeCloseTo(0, 5);

    const rxSc = demodulateAM(
      amSc.modulated,
      genParams,
      { modulationIndex: 0.5, mode: 'dsb-sc' },
      DEFAULT_SIMULATION_CONFIG.receiver,
      1.0
    );
    const metricsSc = computeRecoveryMetrics(generated.message, rxSc.recoveredMessage, Infinity);
    expect(metricsSc.nrmsePercent).toBeLessThan(1.5);
  });

  it('reflects receiver RC time constant tau in LPF cutoff and diagonal clipping distortion', () => {
    const am = modulateAM(generated, genParams, { modulationIndex: 0.85, mode: 'dsb-lc' });
    const rxFast = demodulateAM(
      am.modulated,
      genParams,
      { modulationIndex: 0.85, mode: 'dsb-lc' },
      { ...DEFAULT_SIMULATION_CONFIG.receiver, amTauUs: 25 },
      1.0
    );
    const rxTooSlow = demodulateAM(
      am.modulated,
      genParams,
      { modulationIndex: 0.85, mode: 'dsb-lc' },
      { ...DEFAULT_SIMULATION_CONFIG.receiver, amTauUs: 100 },
      1.0
    );

    expect(rxFast.lpfCutoffHz).toBeGreaterThan(rxTooSlow.lpfCutoffHz);
    const mFast = computeRecoveryMetrics(generated.message, rxFast.recoveredMessage, Infinity);
    const mSlow = computeRecoveryMetrics(generated.message, rxTooSlow.recoveredMessage, Infinity);
    expect(mSlow.nrmsePercent).toBeGreaterThan(mFast.nrmsePercent);
  });
});
