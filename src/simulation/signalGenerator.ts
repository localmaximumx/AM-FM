import {
  GeneratedSignals,
  SignalGeneratorParams,
  ValidationResult,
  WaveformType,
} from '../types/simulation';

export function validateSignalParams(params: SignalGeneratorParams): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!Number.isFinite(params.fsHz) || params.fsHz <= 0) {
    errors.push('Sampling frequency fs must be positive.');
  }
  if (!Number.isFinite(params.sampleCount) || params.sampleCount < 64 || !Number.isInteger(params.sampleCount)) {
    errors.push('Sample count N must be an integer >= 64.');
  }
  if (!Number.isFinite(params.fmHz) || params.fmHz <= 0) {
    errors.push('Message frequency fm must be positive.');
  }
  if (!Number.isFinite(params.fcHz) || params.fcHz <= 0) {
    errors.push('Carrier frequency fc must be positive.');
  }
  if (!Number.isFinite(params.amVolts) || params.amVolts <= 0) {
    errors.push('Message amplitude Am must be greater than 0 V.');
  }
  if (!Number.isFinite(params.acVolts) || params.acVolts <= 0) {
    errors.push('Carrier amplitude Ac must be greater than 0 V.');
  }

  const nyquistHz = params.fsHz > 0 ? params.fsHz / 2 : 0;
  const samplesPerCarrierCycle =
    params.fcHz > 0 && params.fsHz > 0 ? params.fsHz / params.fcHz : 0;
  const samplesPerMessageCycle =
    params.fmHz > 0 && params.fsHz > 0 ? params.fsHz / params.fmHz : 0;
  const durationMs =
    params.fsHz > 0 && params.sampleCount > 0
      ? (params.sampleCount / params.fsHz) * 1000
      : 0;

  if (params.fsHz > 0 && params.fcHz >= nyquistHz) {
    errors.push(
      `Aliasing: carrier frequency fc (${(params.fcHz / 1000).toFixed(1)} kHz) must be below Nyquist fs/2 (${(nyquistHz / 1000).toFixed(1)} kHz).`
    );
  }
  if (params.fcHz <= params.fmHz) {
    errors.push('Carrier frequency fc must exceed message frequency fm.');
  }
  if (params.fcHz > 0 && params.fmHz > 0 && params.fcHz < 5 * params.fmHz) {
    warnings.push('Ratio fc / fm is low (< 5); envelope/carrier separation may degrade.');
  }
  if (samplesPerCarrierCycle > 0 && samplesPerCarrierCycle < 4) {
    warnings.push(
      `Only ${samplesPerCarrierCycle.toFixed(1)} samples per carrier cycle; increase fs for smoother waveforms.`
    );
  }
  if ((params.sampleCount & (params.sampleCount - 1)) !== 0) {
    warnings.push('Sample count N is not a power of 2; FFT will truncate/pad to nearest power of 2.');
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    nyquistHz,
    samplesPerCarrierCycle,
    samplesPerMessageCycle,
    durationMs,
  };
}

export function evaluateWaveformSample(
  waveform: WaveformType,
  phaseCycles: number
): number {
  const frac = ((phaseCycles % 1) + 1) % 1; // [0, 1)
  switch (waveform) {
    case 'sine':
      return Math.cos(2 * Math.PI * phaseCycles);
    case 'square':
      return Math.cos(2 * Math.PI * phaseCycles) >= 0 ? 1 : -1;
    case 'triangle':
      // Cosine-aligned triangle: +1 at 0, -1 at 0.5, +1 at 1
      return 4 * Math.abs(frac - 0.5) - 1;
    case 'sawtooth':
      // Bipolar sawtooth in [-1, 1]
      return 2 * frac - 1;
    default:
      return Math.cos(2 * Math.PI * phaseCycles);
  }
}

export function computeSignalPower(signal: Float64Array): number {
  if (signal.length === 0) return 0;
  let sumSq = 0;
  for (let i = 0; i < signal.length; i++) {
    sumSq += signal[i] * signal[i];
  }
  return sumSq / signal.length;
}

export function generateSignals(params: SignalGeneratorParams): GeneratedSignals {
  const validation = validateSignalParams(params);
  const safeFs = params.fsHz > 0 ? params.fsHz : 1_000_000;
  const safeN = Math.max(64, Math.min(65536, Math.floor(params.sampleCount) || 8192));
  const dt = 1 / safeFs;

  const time = new Float64Array(safeN);
  const message = new Float64Array(safeN);
  const normalizedMessage = new Float64Array(safeN);
  const carrier = new Float64Array(safeN);

  const safeAm = params.amVolts > 0 ? params.amVolts : 1;
  const safeAc = params.acVolts > 0 ? params.acVolts : 1;

  for (let n = 0; n < safeN; n++) {
    const t = n * dt;
    time[n] = t;

    const normVal = evaluateWaveformSample(params.waveform, params.fmHz * t);
    normalizedMessage[n] = normVal;
    message[n] = safeAm * normVal;
    carrier[n] = safeAc * Math.cos(2 * Math.PI * params.fcHz * t);
  }

  return {
    time,
    message,
    normalizedMessage,
    carrier,
    messagePowerW: computeSignalPower(message),
    carrierPowerW: computeSignalPower(carrier),
    dt,
    validation,
  };
}
