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

  it('applies an identical shared receiver noise floor to AM and FM in weak-signal mode while attenuation lowers received SNR', () => {
    const gen = generateSignals(DEFAULT_SIMULATION_CONFIG.generator);
    const am = modulateAM(gen, DEFAULT_SIMULATION_CONFIG.generator, DEFAULT_SIMULATION_CONFIG.am);
    const fm = modulateFM(gen, DEFAULT_SIMULATION_CONFIG.generator, DEFAULT_SIMULATION_CONFIG.fm);

    // Baseline at 0 dB path attenuation
    const ch0 = simulateChannel(am.modulated, fm.modulated, DEFAULT_SIMULATION_CONFIG.generator.fsHz, {
      presetId: 'custom',
      noiseModel: 'weak-signal',
      attenuationDb: 0,
      awgnEnabled: true,
      snrDb: 20,
      seed: 42,
    });

    // -10 dB path attenuation
    const ch10 = simulateChannel(am.modulated, fm.modulated, DEFAULT_SIMULATION_CONFIG.generator.fsHz, {
      presetId: 'custom',
      noiseModel: 'weak-signal',
      attenuationDb: -10,
      awgnEnabled: true,
      snrDb: 20,
      seed: 42,
    });

    // -20 dB path attenuation
    const ch20 = simulateChannel(am.modulated, fm.modulated, DEFAULT_SIMULATION_CONFIG.generator.fsHz, {
      presetId: 'custom',
      noiseModel: 'weak-signal',
      attenuationDb: -20,
      awgnEnabled: true,
      snrDb: 20,
      seed: 42,
    });

    // 1. Identical absolute receiver noise power & standard deviation across AM and FM
    expect(ch0.am.noisePowerW).toBeCloseTo(ch0.fm.noisePowerW, 12);
    expect(ch0.am.noiseStdV).toBeCloseTo(ch0.fm.noiseStdV, 12);
    expect(ch10.am.noisePowerW).toBeCloseTo(ch10.fm.noisePowerW, 12);
    expect(ch20.am.noisePowerW).toBeCloseTo(ch20.fm.noisePowerW, 12);

    // 2. Noise floor stays constant as path attenuation changes
    expect(ch10.fm.noisePowerW).toBeCloseTo(ch0.fm.noisePowerW, 12);
    expect(ch20.fm.noisePowerW).toBeCloseTo(ch0.fm.noisePowerW, 12);
    expect(ch10.am.noisePowerW).toBeCloseTo(ch0.am.noisePowerW, 12);

    // 3. FM matches reference SNR directly (constant-envelope reference power = Ac^2 / 2)
    expect(ch0.fm.actualSnrDb).toBeCloseTo(20, 0.5);
    expect(ch10.fm.actualSnrDb).toBeCloseTo(10, 0.5);
    expect(ch20.fm.actualSnrDb).toBeCloseTo(0, 0.5);

    // 4. Attenuation reduces received SNR by exact dB steps for both AM and FM
    expect(ch0.am.actualSnrDb - ch10.am.actualSnrDb).toBeCloseTo(10, 5);
    expect(ch0.am.actualSnrDb - ch20.am.actualSnrDb).toBeCloseTo(20, 5);
    expect(ch0.fm.actualSnrDb - ch10.fm.actualSnrDb).toBeCloseTo(10, 5);
    expect(ch0.fm.actualSnrDb - ch20.fm.actualSnrDb).toBeCloseTo(20, 5);

    // 5. AM DSB-LC (mu = 0.5) has 1 + mu^2/2 = 1.125x carrier power (+0.51 dB above shared reference)
    const expectedAmPowerOffsetDb = 10 * Math.log10(am.powerW / fm.powerW);
    expect(ch0.am.actualSnrDb - ch0.fm.actualSnrDb).toBeCloseTo(expectedAmPowerOffsetDb, 5);
  });

  it('guarantees equal-SNR comparison when noiseModel is equal-snr regardless of attenuation', () => {
    const gen = generateSignals(DEFAULT_SIMULATION_CONFIG.generator);
    const am = modulateAM(gen, DEFAULT_SIMULATION_CONFIG.generator, DEFAULT_SIMULATION_CONFIG.am);
    const fm = modulateFM(gen, DEFAULT_SIMULATION_CONFIG.generator, DEFAULT_SIMULATION_CONFIG.fm);

    const chAtt = simulateChannel(am.modulated, fm.modulated, DEFAULT_SIMULATION_CONFIG.generator.fsHz, {
      presetId: 'custom',
      noiseModel: 'equal-snr',
      attenuationDb: -15,
      awgnEnabled: true,
      snrDb: 18,
      seed: 42,
    });

    // Even with -15 dB attenuation, equal-snr mode adjusts noise so received SNR is 18 dB for both
    expect(chAtt.am.actualSnrDb).toBeCloseTo(18, 0.5);
    expect(chAtt.fm.actualSnrDb).toBeCloseTo(18, 0.5);
    expect(Math.abs(chAtt.am.actualSnrDb - chAtt.fm.actualSnrDb)).toBeLessThan(0.1);
  });
});
