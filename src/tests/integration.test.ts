import { describe, expect, it } from 'vitest';
import { runFullSimulation } from '../simulation/engine';
import { DEFAULT_SIMULATION_CONFIG, EXPERIMENT_PRESETS } from '../simulation/presets';

describe('End-to-End Simulation Integration', () => {
  it(
    'updates demodulated quality across Ideal, Moderate, and Difficult presets',
    () => {
      const idealPreset = EXPERIMENT_PRESETS.find((p) => p.id === 'ideal')!;
      const modPreset = EXPERIMENT_PRESETS.find((p) => p.id === 'moderate')!;
      const diffPreset = EXPERIMENT_PRESETS.find((p) => p.id === 'difficult')!;

      const simIdeal = runFullSimulation({
        ...DEFAULT_SIMULATION_CONFIG,
        channel: { ...DEFAULT_SIMULATION_CONFIG.channel, ...idealPreset.applyChannel },
      });
      const simModerate = runFullSimulation({
        ...DEFAULT_SIMULATION_CONFIG,
        channel: { ...DEFAULT_SIMULATION_CONFIG.channel, ...modPreset.applyChannel },
      });
      const simDifficult = runFullSimulation({
        ...DEFAULT_SIMULATION_CONFIG,
        channel: { ...DEFAULT_SIMULATION_CONFIG.channel, ...diffPreset.applyChannel },
      });

      // Ideal has lowest error
      expect(simIdeal.amMetrics.nrmsePercent).toBeLessThan(simModerate.amMetrics.nrmsePercent);
      expect(simIdeal.fmMetrics.nrmsePercent).toBeLessThan(simModerate.fmMetrics.nrmsePercent);

      // At Moderate (20 dB, above threshold), FM outperforms AM
      expect(simModerate.fmMetrics.outputSnrDb).toBeGreaterThan(simModerate.amMetrics.outputSnrDb);

      // Difficult has much higher error than Moderate
      expect(simDifficult.fmMetrics.nrmsePercent).toBeGreaterThan(simModerate.fmMetrics.nrmsePercent);
      expect(simDifficult.amMetrics.nrmsePercent).toBeGreaterThan(simModerate.amMetrics.nrmsePercent);
    },
    15000
  );

  it('proves receivers actually process received signals rather than copying m(t)', () => {
    const simNoNoise = runFullSimulation({
      ...DEFAULT_SIMULATION_CONFIG,
      channel: { ...DEFAULT_SIMULATION_CONFIG.channel, awgnEnabled: false },
    });
    const simNoisy = runFullSimulation({
      ...DEFAULT_SIMULATION_CONFIG,
      channel: { ...DEFAULT_SIMULATION_CONFIG.channel, awgnEnabled: true, snrDb: 8 },
    });

    expect(simNoisy.amDemod.recoveredMessage[200]).not.toBeCloseTo(
      simNoNoise.amDemod.recoveredMessage[200],
      3
    );
    expect(simNoisy.fmDemod.recoveredMessage[200]).not.toBeCloseTo(
      simNoNoise.fmDemod.recoveredMessage[200],
      3
    );
  });

  it('handles non-sinusoidal waveforms cleanly across AM and FM pipelines', () => {
    for (const waveform of ['square', 'triangle', 'sawtooth'] as const) {
      const sim = runFullSimulation({
        ...DEFAULT_SIMULATION_CONFIG,
        generator: { ...DEFAULT_SIMULATION_CONFIG.generator, waveform },
        channel: { ...DEFAULT_SIMULATION_CONFIG.channel, awgnEnabled: false },
      });

      expect(Number.isFinite(sim.amMetrics.nrmsePercent)).toBe(true);
      expect(Number.isFinite(sim.fmMetrics.nrmsePercent)).toBe(true);
      // Square/sawtooth have sharp edges band-limited by the RC detector (6.4 kHz), while triangle preserves harmonics
      const minExpectedDb = waveform === 'triangle' ? 15 : 6;
      expect(sim.amMetrics.outputSnrDb).toBeGreaterThan(minExpectedDb);
      expect(sim.fmMetrics.outputSnrDb).toBeGreaterThan(minExpectedDb);
    }
  });

  it('reflects receiver FM slope kd in discriminator voltage and analysis stage peaks', () => {
    const simLowKd = runFullSimulation({
      ...DEFAULT_SIMULATION_CONFIG,
      receiver: { ...DEFAULT_SIMULATION_CONFIG.receiver, fmSlopeKdVPerKhz: 0.05 },
      channel: { ...DEFAULT_SIMULATION_CONFIG.channel, awgnEnabled: false },
    });
    const simHighKd = runFullSimulation({
      ...DEFAULT_SIMULATION_CONFIG,
      receiver: { ...DEFAULT_SIMULATION_CONFIG.receiver, fmSlopeKdVPerKhz: 0.2 },
      channel: { ...DEFAULT_SIMULATION_CONFIG.channel, awgnEnabled: false },
    });

    const maxSwingLow = Math.max(...Array.from(simLowKd.fmDemod.discriminatorVoltage, (v) => Math.abs(v - 1)));
    const maxSwingHigh = Math.max(...Array.from(simHighKd.fmDemod.discriminatorVoltage, (v) => Math.abs(v - 1)));
    expect(maxSwingHigh).toBeGreaterThan(maxSwingLow * 2.5);

    const simMsgStage = runFullSimulation({
      ...DEFAULT_SIMULATION_CONFIG,
      analysis: { ...DEFAULT_SIMULATION_CONFIG.analysis, stage: 'message' },
    });
    expect(simMsgStage.amSpectrum.peakFreqKHz).toBeCloseTo(4.0, 0);

    const simCarrierStage = runFullSimulation({
      ...DEFAULT_SIMULATION_CONFIG,
      analysis: { ...DEFAULT_SIMULATION_CONFIG.analysis, stage: 'carrier' },
    });
    expect(simCarrierStage.amSpectrum.peakFreqKHz).toBeCloseTo(100.0, 0);
  });

  it('uses the identical message signal for both AM and FM and matches default hand calculations within tolerance', () => {
    const sim = runFullSimulation(DEFAULT_SIMULATION_CONFIG);
    const { generated, amMod, fmMod } = sim;

    // Both AM and FM operate on the single shared generated.message buffer
    expect(generated.message.length).toBe(DEFAULT_SIMULATION_CONFIG.generator.sampleCount);
    expect(amMod.modulated.length).toBe(generated.message.length);
    expect(fmMod.modulated.length).toBe(generated.message.length);

    // Verification 1: AM default (Ac = 1 V, mu = 0.5) => Vmax = 1.5 V, Vmin = 0.5 V, mu = 0.5
    let obsMax = -Infinity;
    let obsMin = Infinity;
    for (let i = 0; i < amMod.upperEnvelope.length; i++) {
      if (amMod.upperEnvelope[i] > obsMax) obsMax = amMod.upperEnvelope[i];
      if (amMod.upperEnvelope[i] < obsMin) obsMin = amMod.upperEnvelope[i];
    }
    const obsMu = (obsMax - obsMin) / (obsMax + obsMin);
    expect(Math.abs(obsMax - 1.5)).toBeLessThan(0.005);
    expect(Math.abs(obsMin - 0.5)).toBeLessThan(0.005);
    expect(Math.abs(obsMu - 0.5)).toBeLessThan(0.005);

    // Verification 2: FM default (Delta f = 5 kHz, fm = 4 kHz) => beta = 1.25, Carson BW = 18 kHz
    let obsMaxDevHz = 0;
    for (let i = 0; i < fmMod.instantaneousFreqHz.length; i++) {
      const dev = Math.abs(fmMod.instantaneousFreqHz[i] - DEFAULT_SIMULATION_CONFIG.generator.fcHz);
      if (dev > obsMaxDevHz) obsMaxDevHz = dev;
    }
    const obsBeta = obsMaxDevHz / DEFAULT_SIMULATION_CONFIG.generator.fmHz;
    const obsCarsonKHz = (2 * (obsMaxDevHz + DEFAULT_SIMULATION_CONFIG.generator.fmHz)) / 1000;
    expect(fmMod.beta).toBeCloseTo(1.25, 4);
    expect(fmMod.carsonBandwidthHz / 1000).toBeCloseTo(18.0, 4);
    expect(Math.abs(obsBeta - 1.25)).toBeLessThan(0.01);
    expect(Math.abs(obsCarsonKHz - 18.0)).toBeLessThan(0.05);
  });
});
