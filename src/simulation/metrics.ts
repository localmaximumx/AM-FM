import { RecoveryMetrics, ReferenceMode } from '../types/simulation';

/**
 * Computes MSE, RMSE, NRMSE (%), Output SNR (dB), and error signal e(t) = m(t) - m_hat(t)
 * over the steady-state interior window (trimming 5% edges to avoid FFT filter boundary transients).
 */
export function computeRecoveryMetrics(
  original: Float64Array,
  recovered: Float64Array,
  inputSnrDb: number,
  referenceMode: ReferenceMode = 'raw'
): RecoveryMetrics {
  const N = Math.min(original.length, recovered.length);
  if (N === 0) {
    return {
      mse: 0,
      rmse: 0,
      nrmsePercent: 0,
      outputSnrDb: 0,
      inputSnrDb,
      errorSignal: new Float64Array(0),
      alignedRecovered: new Float64Array(0),
    };
  }

  const trim = Math.min(Math.floor(N * 0.05), 256);
  const start = trim;
  const end = Math.max(start + 1, N - trim);
  const count = end - start;

  // Optional least-squares DC + gain alignment when referenceMode === 'scaled'
  let gain = 1;
  let bias = 0;

  if (referenceMode === 'scaled') {
    let meanX = 0;
    let meanY = 0;
    for (let i = start; i < end; i++) {
      meanX += original[i];
      meanY += recovered[i];
    }
    meanX /= count;
    meanY /= count;

    let cov = 0;
    let varY = 0;
    for (let i = start; i < end; i++) {
      const dx = original[i] - meanX;
      const dy = recovered[i] - meanY;
      cov += dx * dy;
      varY += dy * dy;
    }
    gain = varY > 1e-12 ? cov / varY : 1;
    bias = meanX - gain * meanY;
  }

  const alignedRecovered = new Float64Array(N);
  const errorSignal = new Float64Array(N);

  let sumSqErr = 0;
  let sumSqSig = 0;
  let minM = Infinity;
  let maxM = -Infinity;

  for (let i = 0; i < N; i++) {
    const rec = gain * recovered[i] + bias;
    alignedRecovered[i] = rec;
    const err = original[i] - rec;
    errorSignal[i] = err;

    if (i >= start && i < end) {
      sumSqErr += err * err;
      sumSqSig += original[i] * original[i];
      if (original[i] < minM) minM = original[i];
      if (original[i] > maxM) maxM = original[i];
    }
  }

  const mse = sumSqErr / count;
  const rmse = Math.sqrt(mse);
  const p2p = Math.max(1e-9, maxM - minM);
  const nrmsePercent = (rmse / p2p) * 100;
  const signalPower = sumSqSig / count;
  const outputSnrDb =
    mse > 1e-12 ? 10 * Math.log10(signalPower / mse) : 80;

  return {
    mse,
    rmse,
    nrmsePercent,
    outputSnrDb,
    inputSnrDb,
    errorSignal,
    alignedRecovered,
  };
}
