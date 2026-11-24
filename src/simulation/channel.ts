import {
  ChannelNoiseModel,
  ChannelParams,
  ChannelPathOutput,
  ChannelSimulationOutput,
} from '../types/simulation';
import { computeNoiseHistogram, generateStandardGaussian } from './random';
import { computeSignalPower } from './signalGenerator';

function applyChannelToPath(
  transmitted: Float64Array,
  linearGain: number,
  awgnEnabled: boolean,
  snrDb: number,
  noiseModel: ChannelNoiseModel,
  sharedFixedNoisePowerW: number | null,
  unitGaussian: Float64Array
): ChannelPathOutput {
  const N = transmitted.length;
  const attenuated = new Float64Array(N);
  const noise = new Float64Array(N);
  const received = new Float64Array(N);

  for (let i = 0; i < N; i++) {
    attenuated[i] = linearGain * transmitted[i];
  }

  const transmittedPowerW = computeSignalPower(transmitted);
  const receivedSignalPowerW = computeSignalPower(attenuated);

  let targetNoisePowerW = 0;
  let noiseStdV = 0;

  if (awgnEnabled) {
    const snrLinear = Math.pow(10, snrDb / 10);

    if (noiseModel === 'weak-signal' && sharedFixedNoisePowerW !== null) {
      // Weak-signal mode (shared fixed receiver thermal noise floor):
      // Both AM and FM receivers experience the exact same absolute noise variance
      // sigma_floor^2 referenced to a common nominal carrier power (P_ref at 0 dB loss).
      // Path attenuation reduces received signal power (P_rx = alpha^2 * P_tx) while
      // the receiver noise floor remains fixed, so measured SNR drops directly with path loss.
      targetNoisePowerW = sharedFixedNoisePowerW;
    } else {
      // Equal-SNR mode:
      // Noise variance is scaled relative to each path's attenuated received signal power
      // so AM and FM are compared at identical measured channel SNR regardless of path loss
      // or differences in transmitted waveform power.
      targetNoisePowerW = receivedSignalPowerW / Math.max(1e-12, snrLinear);
    }

    noiseStdV = Math.sqrt(Math.max(0, targetNoisePowerW));

    for (let i = 0; i < N; i++) {
      noise[i] = noiseStdV * unitGaussian[i];
      received[i] = attenuated[i] + noise[i];
    }
  } else {
    for (let i = 0; i < N; i++) {
      received[i] = attenuated[i];
    }
  }

  const measuredNoisePower = awgnEnabled ? computeSignalPower(noise) : 0;
  const actualSnrDb =
    awgnEnabled && measuredNoisePower > 0
      ? 10 * Math.log10(receivedSignalPowerW / measuredNoisePower)
      : Infinity;

  return {
    transmitted,
    attenuated,
    noise,
    received,
    transmittedPowerW,
    receivedSignalPowerW,
    noisePowerW: measuredNoisePower,
    noiseStdV: Math.sqrt(measuredNoisePower),
    actualSnrDb,
  };
}

export interface ChannelBlockOverrides {
  amFixedNoisePowerW?: number;
  fmFixedNoisePowerW?: number;
}

export function simulateChannel(
  amTransmitted: Float64Array,
  fmTransmitted: Float64Array,
  fsHz: number,
  channelParams: ChannelParams,
  overrides?: ChannelBlockOverrides
): ChannelSimulationOutput {
  const N = amTransmitted.length;
  const linearGain = Math.pow(10, channelParams.attenuationDb / 20);
  const unitGaussian = generateStandardGaussian(N, channelParams.seed);
  const noiseModel: ChannelNoiseModel = channelParams.noiseModel ?? 'equal-snr';

  // Common nominal carrier reference power (constant-envelope FM power = Ac^2 / 2).
  // Using a single shared reference guarantees AM and FM face identical absolute
  // receiver thermal noise variance in weak-signal mode.
  const fmTxPowerW = computeSignalPower(fmTransmitted);
  const amTxPowerW = computeSignalPower(amTransmitted);
  const referencePowerW = fmTxPowerW > 1e-12 ? fmTxPowerW : amTxPowerW;

  const snrLinear = Math.pow(10, channelParams.snrDb / 10);
  const sharedFixedNoisePowerW =
    channelParams.awgnEnabled && noiseModel === 'weak-signal'
      ? referencePowerW / Math.max(1e-12, snrLinear)
      : null;

  const amOverrideNoiseW =
    overrides?.amFixedNoisePowerW !== undefined
      ? overrides.amFixedNoisePowerW
      : sharedFixedNoisePowerW;
  const fmOverrideNoiseW =
    overrides?.fmFixedNoisePowerW !== undefined
      ? overrides.fmFixedNoisePowerW
      : sharedFixedNoisePowerW;

  const amPath = applyChannelToPath(
    amTransmitted,
    linearGain,
    channelParams.awgnEnabled,
    channelParams.snrDb,
    overrides?.amFixedNoisePowerW !== undefined ? 'weak-signal' : noiseModel,
    amOverrideNoiseW,
    unitGaussian
  );

  const fmPath = applyChannelToPath(
    fmTransmitted,
    linearGain,
    channelParams.awgnEnabled,
    channelParams.snrDb,
    overrides?.fmFixedNoisePowerW !== undefined ? 'weak-signal' : noiseModel,
    fmOverrideNoiseW,
    unitGaussian
  );

  const histogram = channelParams.awgnEnabled
    ? computeNoiseHistogram(fmPath.noise, fmPath.noiseStdV, 24)
    : [];

  return {
    linearGain,
    effectiveSnrDb: channelParams.awgnEnabled
      ? noiseModel === 'weak-signal'
        ? fmPath.actualSnrDb
        : channelParams.snrDb
      : Infinity,
    noiseBandwidthHz: fsHz / 2,
    noiseModel,
    referencePowerW,
    sharedNoiseFloorW: sharedFixedNoisePowerW !== null ? fmPath.noisePowerW : null,
    am: amPath,
    fm: fmPath,
    histogram,
  };
}
