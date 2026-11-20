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

    if (noiseModel === 'weak-signal') {
      // Weak-signal experiment with fixed receiver thermal noise floor:
      // Noise variance sigma_floor^2 is referenced to the nominal transmitted power at 0 dB path loss.
      // As path attenuation reduces signal amplitude (alpha = 10^(A/20)),
      // the received signal power drops (P_rx = alpha^2 * P_tx), while the noise floor remains constant.
      // Consequently, path attenuation directly and independently degrades measured received SNR.
      noisePowerW = transmittedPowerW / Math.max(1e-12, snrLinear);
    } else {
      // Equal-SNR comparison:
      // Noise power is scaled relative to the received (attenuated) signal power so that
      // AM and FM are evaluated under identical effective channel SNR conditions.
      noisePowerW = receivedSignalPowerW / Math.max(1e-12, snrLinear);
    }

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
  const noiseModel: ChannelNoiseModel = channelParams.noiseModel ?? 'equal-snr';

  const amPath = applyChannelToPath(
    amTransmitted,
    linearGain,
    channelParams.awgnEnabled,
    channelParams.snrDb,
    noiseModel,
    unitGaussian
  );

  const fmPath = applyChannelToPath(
    fmTransmitted,
    linearGain,
    channelParams.awgnEnabled,
    channelParams.snrDb,
    noiseModel,
    unitGaussian
  );

  const histogram = channelParams.awgnEnabled
    ? computeNoiseHistogram(fmPath.noise, fmPath.noiseStdV, 24)
    : [];

  return {
    linearGain,
    effectiveSnrDb: channelParams.awgnEnabled
      ? (noiseModel === 'weak-signal' ? fmPath.actualSnrDb : channelParams.snrDb)
      : Infinity,
    noiseBandwidthHz: fsHz / 2,
    noiseModel,
    am: amPath,
    fm: fmPath,
    histogram,
  };
}
