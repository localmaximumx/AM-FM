/**
 * Deterministic PRNG (Mulberry32) and Box-Muller Gaussian noise generator.
 */

export function createSeededRng(seed: number): () => number {
  let state = (Math.floor(seed) >>> 0) || 1;
  return function nextRandom(): number {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates zero-mean unit-variance Gaussian samples N(0, 1) using Box-Muller.
 */
export function generateStandardGaussian(length: number, seed: number): Float64Array {
  const rand = createSeededRng(seed);
  const out = new Float64Array(length);

  let i = 0;
  while (i < length) {
    // Clamp u1 away from 0 to avoid log(0)
    const u1 = Math.max(1e-12, rand());
    const u2 = rand();
    const mag = Math.sqrt(-2.0 * Math.log(u1));
    const z0 = mag * Math.cos(2.0 * Math.PI * u2);
    const z1 = mag * Math.sin(2.0 * Math.PI * u2);

    out[i] = z0;
    if (i + 1 < length) {
      out[i + 1] = z1;
    }
    i += 2;
  }

  return out;
}

export function gaussianPdf(x: number, sigma: number): number {
  if (sigma <= 0) return 0;
  const coeff = 1 / (sigma * Math.sqrt(2 * Math.PI));
  const exponent = -0.5 * (x / sigma) * (x / sigma);
  return coeff * Math.exp(exponent);
}

export function computeNoiseHistogram(
  samples: Float64Array,
  sigma: number,
  binCount = 24
): { binCenter: number; density: number; gaussianPdf: number }[] {
  if (samples.length === 0 || sigma <= 0) {
    return [];
  }

  const range = Math.max(4 * sigma, 1e-6);
  const minVal = -range;
  const maxVal = range;
  const binWidth = (maxVal - minVal) / binCount;
  const counts = new Float64Array(binCount);

  for (let i = 0; i < samples.length; i++) {
    const idx = Math.floor((samples[i] - minVal) / binWidth);
    if (idx >= 0 && idx < binCount) {
      counts[idx] += 1;
    }
  }

  const total = samples.length;
  const result: { binCenter: number; density: number; gaussianPdf: number }[] = [];

  for (let b = 0; b < binCount; b++) {
    const center = minVal + (b + 0.5) * binWidth;
    const density = counts[b] / (total * binWidth);
    result.push({
      binCenter: Number(center.toFixed(4)),
      density,
      gaussianPdf: gaussianPdf(center, sigma),
    });
  }

  return result;
}
