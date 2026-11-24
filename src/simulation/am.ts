import { AMModulationOutput, AMParams, GeneratedSignals, SignalGeneratorParams } from '../types/simulation';
import { computeSignalPower } from './signalGenerator';

export function modulateAM(
  generated: GeneratedSignals,
  genParams: SignalGeneratorParams,
  amParams: AMParams
): AMModulationOutput {
  const N = generated.time.length;
  const modulated = new Float64Array(N);
  const amplitudeControl = new Float64Array(N);
  const upperEnvelope = new Float64Array(N);
  const lowerEnvelope = new Float64Array(N);

  const ac = Math.max(1e-6, genParams.acVolts);
  const am = Math.max(1e-6, genParams.amVolts);
  const mu = Math.max(0, amParams.modulationIndex);
  const ka = mu / am;
  const mNorm = generated.normalizedMessage;
  const isDsbSc = amParams.mode === 'dsb-sc';

  for (let n = 0; n < N; n++) {
    const t = generated.time[n];
    const carrierCos = Math.cos(2 * Math.PI * genParams.fcHz * t);

    if (isDsbSc) {
      const ctrl = mNorm[n];
      const env = ac * ctrl;
      amplitudeControl[n] = ctrl;
      modulated[n] = env * carrierCos;
      upperEnvelope[n] = Math.abs(env);
      lowerEnvelope[n] = -Math.abs(env);
    } else {
      const ctrl = 1 + mu * mNorm[n]; // Equivalent to 1 + ka * m(t)
      const env = ac * ctrl;
      amplitudeControl[n] = ctrl;
      modulated[n] = env * carrierCos;
      upperEnvelope[n] = env;
      lowerEnvelope[n] = -env;
    }
  }

  const peakEnvelopeV = isDsbSc ? ac : ac * (1 + mu);
  const minEnvelopeV = isDsbSc ? 0 : ac * (1 - mu);
  const bandwidthHz = 2 * genParams.fmHz;

  // Power efficiency for sinusoidal/general message:
  // For DSB-SC: 100%. For DSB-LC: eta = (mu^2 * P_mnorm) / (1 + mu^2 * P_mnorm)
  // For unit-peak cosine, P_mnorm = 0.5 => mu^2 / (2 + mu^2)
  const normPower = computeSignalPower(mNorm);
  const efficiencyPercent = isDsbSc
    ? 100
    : ((mu * mu * normPower) / (1 + mu * mu * normPower)) * 100;

  let regime: 'under' | 'critical' | 'over' = 'under';
  if (mu > 1.0001) {
    regime = 'over';
  } else if (Math.abs(mu - 1.0) <= 0.02) {
    regime = 'critical';
  }

  return {
    modulated,
    amplitudeControl,
    upperEnvelope,
    lowerEnvelope,
    modulationIndex: mu,
    sensitivityPerV: ka,
    peakEnvelopeV,
    minEnvelopeV,
    bandwidthHz,
    efficiencyPercent,
    powerW: computeSignalPower(modulated),
    regime,
  };
}
