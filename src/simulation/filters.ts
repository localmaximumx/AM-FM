import { fftInPlace, nextPowerOf2 } from './fft';

/**
 * Computes the analytic signal z[n] = x[n] + j * H{x[n]} using FFT Hilbert transform.
 */
export function computeAnalyticSignal(signal: Float64Array): {
  re: Float64Array;
  im: Float64Array;
} {
  const N = signal.length;
  const fftLen = nextPowerOf2(N);
  const re = new Float64Array(fftLen);
  const im = new Float64Array(fftLen);

  for (let i = 0; i < N; i++) {
    re[i] = signal[i];
  }

  fftInPlace(re, im, false);

  // Multiply positive frequencies (1 .. N/2 - 1) by 2, zero negative frequencies
  const half = fftLen / 2;
  for (let k = 1; k < half; k++) {
    re[k] *= 2;
    im[k] *= 2;
  }
  for (let k = half + 1; k < fftLen; k++) {
    re[k] = 0;
    im[k] = 0;
  }

  fftInPlace(re, im, true);

  return {
    re: re.slice(0, N),
    im: im.slice(0, N),
  };
}

/**
 * Zero-phase smooth frequency-domain low-pass filter using raised-cosine roll-off.
 */
export function zeroPhaseLowPassFilter(
  signal: Float64Array,
  fsHz: number,
  cutoffHz: number
): Float64Array {
  const N = signal.length;
  if (N === 0) return new Float64Array(0);
  const pad = Math.min(N - 1, 512);
  const fftLen = nextPowerOf2(N + 2 * pad);
  const re = new Float64Array(fftLen);
  const im = new Float64Array(fftLen);

  // Left symmetric reflection
  for (let i = 0; i < pad; i++) {
    re[i] = signal[pad - i];
  }
  // Core signal
  for (let i = 0; i < N; i++) {
    re[pad + i] = signal[i];
  }
  // Right symmetric reflection + smooth linear bridge back to re[0] to avoid wraparound step
  for (let i = 0; i < pad; i++) {
    re[pad + N + i] = signal[N - 2 - i];
  }
  const tailStart = pad + N + pad;
  const tailLen = fftLen - tailStart;
  if (tailLen > 0) {
    const startVal = re[tailStart - 1];
    const endVal = re[0];
    for (let i = 0; i < tailLen; i++) {
      const alpha = (i + 1) / (tailLen + 1);
      re[tailStart + i] = startVal + (endVal - startVal) * alpha;
    }
  }

  fftInPlace(re, im, false);

  const df = fsHz / fftLen;
  const passEnd = cutoffHz * 0.9;
  const stopStart = cutoffHz * 1.35;

  for (let k = 0; k < fftLen; k++) {
    const freq = k <= fftLen / 2 ? k * df : (fftLen - k) * df;
    let gain = 1;
    if (freq >= stopStart) {
      gain = 0;
    } else if (freq > passEnd) {
      const ratio = (freq - passEnd) / Math.max(1e-6, stopStart - passEnd);
      gain = 0.5 * (1 + Math.cos(Math.PI * ratio));
    }
    re[k] *= gain;
    im[k] *= gain;
  }

  fftInPlace(re, im, true);
  return re.slice(pad, pad + N);
}

/**
 * Zero-phase frequency-domain bandpass filter centered at centerHz with half-width halfBwHz.
 */
export function zeroPhaseBandPassFilter(
  signal: Float64Array,
  fsHz: number,
  centerHz: number,
  halfBwHz: number
): Float64Array {
  const N = signal.length;
  if (N === 0) return new Float64Array(0);
  const pad = Math.min(N - 1, 256);
  const fftLen = nextPowerOf2(N + 2 * pad);
  const re = new Float64Array(fftLen);
  const im = new Float64Array(fftLen);

  // Tapered symmetric reflection on both ends prevents sudden carrier step discontinuities
  for (let i = 0; i < pad; i++) {
    const taper = 0.5 * (1 + Math.cos((Math.PI * (pad - i)) / pad));
    re[i] = signal[pad - i] * taper;
  }
  for (let i = 0; i < N; i++) {
    re[pad + i] = signal[i];
  }
  for (let i = 0; i < pad; i++) {
    const taper = 0.5 * (1 + Math.cos((Math.PI * (i + 1)) / pad));
    re[pad + N + i] = signal[N - 2 - i] * taper;
  }

  fftInPlace(re, im, false);

  const df = fsHz / fftLen;
  const passHalf = halfBwHz;
  const stopHalf = halfBwHz * 1.4;

  for (let k = 0; k < fftLen; k++) {
    const freq = k <= fftLen / 2 ? k * df : (fftLen - k) * df;
    const dist = Math.abs(freq - centerHz);
    let gain = 1;
    if (dist >= stopHalf) {
      gain = 0;
    } else if (dist > passHalf) {
      const ratio = (dist - passHalf) / Math.max(1e-6, stopHalf - passHalf);
      gain = 0.5 * (1 + Math.cos(Math.PI * ratio));
    }
    re[k] *= gain;
    im[k] *= gain;
  }

  fftInPlace(re, im, true);
  return re.slice(pad, pad + N);
}

/**
 * Removes DC mean from a signal array.
 */
export function removeDcOffset(signal: Float64Array): Float64Array {
  const N = signal.length;
  if (N === 0) return new Float64Array(0);
  let sum = 0;
  for (let i = 0; i < N; i++) {
    sum += signal[i];
  }
  const mean = sum / N;
  const out = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    out[i] = signal[i] - mean;
  }
  return out;
}
