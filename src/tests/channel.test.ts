import { describe, expect, it } from 'vitest';
import { simulateChannel } from '../simulation/channel';
import { modulateAM } from '../simulation/am';
import { modulateFM } from '../simulation/fm';
import { DEFAULT_SIMULATION_CONFIG } from '../simulation/presets';
import { generateSignals } from '../simulation/signalGenerator';
import { generateStandardGaussian } from '../simulation/random';

describe('Channel & Box-Muller AWGN', () => {
  it('generates zero-mean unit-variance Gaussian noise deterministically by seed', () => {
    const g1 = generateStandardGaussian(8192, 42);
    const g2 = generateStandardGaussian(8192, 42);
    const g3 = generateStandardGaussian(8192, 99);

    expect(g1[0]).toBe(g2[0]);
    expect(g1[500]).toBe(g2[500]);
    expect(g1[0]).not.toBe(g3[0]);

    let mean = 0;
    let varSum = 0;
    for (let i = 0; i < g1.length; i++) mean += g1[i];
    mean /= g1.length;
    for (let i = 0; i < g1.length; i++) varSum += (g1[i] - mean) ** 2;
    const variance = varSum / g1.length;

    expect(Math.abs(mean)).toBeLessThan(0.05);
    expect(variance).toBeGreaterThan(0.92);
    expect(variance).toBeLessThan(1.08);
  });

  it('applies exact dB attenuation and scales noise power to target SNR', () => {
    const gen = generateSignals(DEFAULT_SIMULATION_CONFIG.generator);
    const am = modulateAM(gen, DEFAULT_SIMULATION_CONFIG.generator, DEFAULT_SIMULATION_CONFIG.am);
    const fm = modulateFM(gen, DEFAULT_SIMULATION_CONFIG.generator, DEFAULT_SIMULATION_CONFIG.fm);

    const ch = simulateChannel(am.modulated, fm.modulated, DEFAULT_SIMULATION_CONFIG.generator.fsHz, {
      presetId: 'difficult',
      attenuationDb: -20,
      awgnEnabled: true,
      snrDb: 10,
      seed: 42,
    });

    expect(ch.linearGain).toBeCloseTo(0.1, 5);
    expect(ch.fm.actualSnrDb).toBeCloseTo(10, 0);
    expect(ch.am.actualSnrDb).toBeCloseTo(10, 0);
  });
});
