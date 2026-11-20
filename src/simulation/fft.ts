import { SpectrumData, SpectrumScale, WindowType } from '../types/simulation';

export interface ComplexArray {
  re: Float64Array;
  im: Float64Array;
}

export function nextPowerOf2(n: number): number {
  let p = 1;
  while (p < n) p <<= 1;
  return p;
}

export function prevOrEqualPowerOf2(n: number): number {
  let p = 1;
  while ((p << 1) <= n) p <<= 1;
  return p;
}

/**
 * In-place Radix-2 Cooley-Tukey FFT. Length MUST be a power of 2.
 */
export function fftInPlace(re: Float64Array, im: Float64Array, inverse = false): void {
  const n = re.length;
  if (n <= 1) return;

  // Bit-reversal permutation
  let j = 0;
  for (let i = 1; i < n; i++) {
    let bit = n >> 1;
    while (j & bit) {
      j ^= bit;
      bit >>= 1;
    }
    j ^= bit;
    if (i < j) {
      const tmpRe = re[i];
      re[i] = re[j];
      re[j] = tmpRe;

      const tmpIm = im[i];
      im[i] = im[j];
      im[j] = tmpIm;
    }
  }

  const sign = inverse ? 1 : -1;
  for (let len = 2; len <= n; len <<= 1) {
    const halfLen = len >> 1;
    const angle = (sign * 2 * Math.PI) / len;
    const wLenRe = Math.cos(angle);
    const wLenIm = Math.sin(angle);

    for (let i = 0; i < n; i += len) {
      let wRe = 1;
      let wIm = 0;
      for (let k = 0; k < halfLen; k++) {
        const evenIdx = i + k;
        const oddIdx = i + k + halfLen;

        const oddRe = re[oddIdx] * wRe - im[oddIdx] * wIm;
        const oddIm = re[oddIdx] * wIm + im[oddIdx] * wRe;

        re[oddIdx] = re[evenIdx] - oddRe;
        im[oddIdx] = im[evenIdx] - oddIm;
        re[evenIdx] += oddRe;
        im[evenIdx] += oddIm;

        const nextWRe = wRe * wLenRe - wIm * wLenIm;
        wIm = wRe * wLenIm + wIm * wLenRe;
        wRe = nextWRe;
      }
    }
  }

  if (inverse) {
    for (let i = 0; i < n; i++) {
      re[i] /= n;
      im[i] /= n;
    }
  }
}

export function createWindow(length: number, type: WindowType): { weights: Float64Array; coherentGain: number } {
  const weights = new Float64Array(length);
  let sum = 0;

  for (let n = 0; n < length; n++) {
    let w = 1;
    if (type === 'hann') {
      w = 0.5 * (1 - Math.cos((2 * Math.PI * n) / (length - 1)));
    } else if (type === 'hamming') {
      w = 0.54 - 0.46 * Math.cos((2 * Math.PI * n) / (length - 1));
    } else if (type === 'blackman') {
      w =
        0.42 -
        0.5 * Math.cos((2 * Math.PI * n) / (length - 1)) +
        0.08 * Math.cos((4 * Math.PI * n) / (length - 1));
    }
    weights[n] = w;
    sum += w;
  }

  return {
    weights,
    coherentGain: sum / length,
  };
}

/**
 * Computes a one-sided amplitude spectrum (in Volts or dBV) from real discrete samples.
 */
export function computeOneSidedSpectrum(
  signal: Float64Array,
  fsHz: number,
  fftSize: number,
  windowType: WindowType,
  scale: SpectrumScale = 'linear'
): SpectrumData {
  const validFftSize = prevOrEqualPowerOf2(Math.max(64, fftSize));
  const useLen = Math.min(signal.length, validFftSize);
  const { weights, coherentGain } = createWindow(useLen, windowType);

  const re = new Float64Array(validFftSize);
  const im = new Float64Array(validFftSize);

  for (let i = 0; i < useLen; i++) {
    re[i] = signal[i] * weights[i];
  }

  fftInPlace(re, im, false);

  const numBins = validFftSize / 2 + 1;
  const freqsKHz = new Float64Array(numBins);
  const linearMagnitudes = new Float64Array(numBins);
  const magnitudes = new Float64Array(numBins);
  const resolutionHz = fsHz / validFftSize;

  // Normalization: divide by useLen * coherentGain so a sinusoid of amplitude A
  // yields peak magnitude A in the one-sided spectrum.
  const normFactor = useLen * coherentGain;

  let peakFreqKHz = 0;
  let peakMagnitude = -Infinity;

  for (let k = 0; k < numBins; k++) {
    const freqHz = k * resolutionHz;
    freqsKHz[k] = freqHz / 1000;

    const rawMag = Math.hypot(re[k], im[k]) / normFactor;
    const oneSided = k === 0 || k === validFftSize / 2 ? rawMag : 2 * rawMag;
    linearMagnitudes[k] = oneSided;

    const scaled =
      scale === 'dbv' ? 20 * Math.log10(Math.max(oneSided, 1e-6)) : oneSided;
    magnitudes[k] = scaled;

    if (k > 0 && scaled > peakMagnitude) {
      peakMagnitude = scaled;
      peakFreqKHz = freqsKHz[k];
    }
  }

  return {
    freqsKHz,
    magnitudes,
    linearMagnitudes,
    resolutionHz,
    peakFreqKHz,
    peakMagnitude: peakMagnitude === -Infinity ? 0 : peakMagnitude,
  };
}
