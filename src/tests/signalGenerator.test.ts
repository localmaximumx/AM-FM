import { describe, expect, it } from 'vitest';
import { generateSignals, validateSignalParams } from '../simulation/signalGenerator';
import { DEFAULT_SIMULATION_CONFIG } from '../simulation/presets';

describe('Signal Generator', () => {
  it('generates exact sample count, time step, amplitude, and frequency for sine wave', () => {
    const params = { ...DEFAULT_SIMULATION_CONFIG.generator };
    const out = generateSignals(params);

    expect(out.time.length).toBe(params.sampleCount);
    expect(out.message.length).toBe(params.sampleCount);
    expect(out.carrier.length).toBe(params.sampleCount);
    expect(out.dt).toBeCloseTo(1 / params.fsHz, 12);

    // Peak amplitude at t = 0 is Am for cosine
    expect(out.message[0]).toBeCloseTo(params.amVolts, 5);
    expect(out.carrier[0]).toBeCloseTo(params.acVolts, 5);

    // Half-period of 4 kHz is 125 us = sample 125 at 1 MHz -> -Am
    expect(out.message[125]).toBeCloseTo(-params.amVolts, 4);
    expect(out.messagePowerW).toBeCloseTo(0.5, 2);
  });

  it('supports square, triangle, and sawtooth waveforms with proper bounds', () => {
    for (const waveform of ['square', 'triangle', 'sawtooth'] as const) {
      const out = generateSignals({
        ...DEFAULT_SIMULATION_CONFIG.generator,
        waveform,
        amVolts: 1.5,
      });
      let maxVal = -Infinity;
      let minVal = Infinity;
      for (let i = 0; i < out.message.length; i++) {
        if (out.message[i] > maxVal) maxVal = out.message[i];
        if (out.message[i] < minVal) minVal = out.message[i];
      }
      expect(maxVal).toBeLessThanOrEqual(1.5001);
      expect(minVal).toBeGreaterThanOrEqual(-1.5001);
      expect(maxVal - minVal).toBeGreaterThan(2.5);
    }
  });

  it('detects Nyquist aliasing when carrier frequency >= fs/2', () => {
    const res = validateSignalParams({
      ...DEFAULT_SIMULATION_CONFIG.generator,
      fsHz: 200_000,
      fcHz: 120_000,
    });
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.toLowerCase().includes('aliasing'))).toBe(true);
  });
});
