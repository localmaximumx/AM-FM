import {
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

  let noisePowerW = 0;
  let noiseStdV = 0;

  if (awgnEnabled) {
    const snrLinear = Math.pow(10, snrDb / 10);
    noisePowerW = receivedSignalPowerW / Math.max(1e-12, snrLinear);
    noiseStdV = Math.sqrt(noisePowerW);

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

export function simulateChannel(
  amTransmitted: Float64Array,
  fmTransmitted: Float64Array,
  fsHz: number,
  channelParams: ChannelParams
): ChannelSimulationOutput {
  const N = amTransmitted.length;
  const linearGain = Math.pow(10, channelParams.attenuationDb / 20);
  const unitGaussian = generateStandardGaussian(N, channelParams.seed);

  const amPath = applyChannelToPath(
    amTransmitted,
    linearGain,
    channelParams.awgnEnabled,
    channelParams.snrDb,
    unitGaussian
  );

  const fmPath = applyChannelToPath(
    fmTransmitted,
    linearGain,
    channelParams.awgnEnabled,
    channelParams.snrDb,
    unitGaussian
  );

  const histogram = channelParams.awgnEnabled
    ? computeNoiseHistogram(fmPath.noise, fmPath.noiseStdV, 24)
    : [];

  return {
    linearGain,
    effectiveSnrDb: channelParams.awgnEnabled ? channelParams.snrDb : Infinity,
    noiseBandwidthHz: fsHz / 2,
    am: amPath,
    fm: fmPath,
    histogram,
  };
}
