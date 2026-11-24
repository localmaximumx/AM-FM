import { FMModulationOutput, FMParams, GeneratedSignals, SignalGeneratorParams } from '../types/simulation';
import { computeSignalPower } from './signalGenerator';

/**
 * Computes Bessel function of the first kind J_n(x) for integer n >= 0.
 */
export function besselJ(n: number, x: number): number {
  const halfX = x / 2;
  let sum = 0;
  let factorialN = 1;
  for (let i = 2; i <= n; i++) factorialN *= i;

  let term = Math.pow(halfX, n) / factorialN;
  sum += term;

  for (let k = 1; k <= 35; k++) {
    term *= (-1 * halfX * halfX) / (k * (n + k));
    sum += term;
    if (Math.abs(term) < 1e-15) break;
  }
  return sum;
}

export function modulateFM(
  generated: GeneratedSignals,
  genParams: SignalGeneratorParams,
  fmParams: FMParams,
  initialIntegralM = 0
): FMModulationOutput {
  const N = generated.time.length;
  const modulated = new Float64Array(N);
  const instantaneousFreqHz = new Float64Array(N);
  const phaseDeviationRad = new Float64Array(N);

  const ac = Math.max(1e-6, genParams.acVolts);
  const am = Math.max(1e-6, genParams.amVolts);
  const deviationHz = Math.max(0, fmParams.deviationHz);
  const kf = deviationHz / am; // Hz per Volt
  const beta = deviationHz / Math.max(1e-6, genParams.fmHz);

  const dt = generated.dt;
  const m = generated.message;
  let integralM = initialIntegralM;
  let minFreqHz = Infinity;
  let maxFreqHz = -Infinity;

  for (let n = 0; n < N; n++) {
    if (n > 0) {
      // Trapezoidal numerical integration of m(t)
      integralM += 0.5 * (m[n] + m[n - 1]) * dt;
    }
    const phi = 2 * Math.PI * kf * integralM;
    phaseDeviationRad[n] = phi;

    const fi = genParams.fcHz + kf * m[n];
    instantaneousFreqHz[n] = fi;
    if (fi < minFreqHz) minFreqHz = fi;
    if (fi > maxFreqHz) maxFreqHz = fi;

    modulated[n] = ac * Math.cos(2 * Math.PI * genParams.fcHz * generated.time[n] + phi);
  }

  const carsonBandwidthHz = 2 * (deviationHz + genParams.fmHz);
  const freqSwingHz = 2 * deviationHz;

  let regime: 'narrowband' | 'transition' | 'wideband' = 'transition';
  if (beta < 0.3) {
    regime = 'narrowband';
  } else if (beta > 1.0) {
    regime = 'wideband';
  }

  const besselCoefficients = [0, 1, 2, 3, 4].map((order) => Math.abs(besselJ(order, beta)));

  return {
    modulated,
    instantaneousFreqHz,
    phaseDeviationRad,
    beta,
    deviationHz,
    sensitivityHzPerV: kf,
    carsonBandwidthHz,
    freqSwingHz,
    minFreqHz,
    maxFreqHz,
    powerW: computeSignalPower(modulated),
    regime,
    besselCoefficients,
  };
}
