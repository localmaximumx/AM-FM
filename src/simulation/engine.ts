import {
  ChannelParams,
  FullSimulationResult,
  SimulationConfig,
  SpectrumData,
} from '../types/simulation';
import { modulateAM } from './am';
import { simulateChannel } from './channel';
import { demodulateAM, demodulateFM } from './demodulation';
import { computeOneSidedSpectrum } from './fft';
import { modulateFM } from './fm';
import { computeRecoveryMetrics } from './metrics';
import { generateSignals } from './signalGenerator';

export function runFullSimulation(config: SimulationConfig): FullSimulationResult {
  const generated = generateSignals(config.generator);
  const amMod = modulateAM(generated, config.generator, config.am);
  const fmMod = modulateFM(generated, config.generator, config.fm);

  const channel = simulateChannel(
    amMod.modulated,
    fmMod.modulated,
    config.generator.fsHz,
    config.channel
  );

  const amDemod = demodulateAM(
    channel.am.received,
    config.generator,
    config.am,
    config.receiver,
    channel.linearGain
  );

  const fmDemod = demodulateFM(
    channel.fm.received,
    config.generator,
    config.fm,
    config.receiver,
    channel.linearGain,
    channel.effectiveSnrDb
  );

  const amMetrics = computeRecoveryMetrics(
    generated.message,
    amDemod.recoveredMessage,
    channel.am.actualSnrDb,
    config.analysis.reference
  );

  const fmMetrics = computeRecoveryMetrics(
    generated.message,
    fmDemod.recoveredMessage,
    channel.fm.actualSnrDb,
    config.analysis.reference
  );

  let amStageSignal: Float64Array;
  let fmStageSignal: Float64Array;

  switch (config.analysis.stage) {
    case 'message':
      amStageSignal = generated.message;
      fmStageSignal = generated.message;
      break;
    case 'carrier':
      amStageSignal = generated.carrier;
      fmStageSignal = generated.carrier;
      break;
    case 'modulated':
      amStageSignal = amMod.modulated;
      fmStageSignal = fmMod.modulated;
      break;
    case 'received':
      amStageSignal = channel.am.received;
      fmStageSignal = channel.fm.received;
      break;
    case 'recovered':
      amStageSignal = amDemod.recoveredMessage;
      fmStageSignal = fmDemod.recoveredMessage;
      break;
    default:
      amStageSignal = amMod.modulated;
      fmStageSignal = fmMod.modulated;
  }

  const amSpectrum: SpectrumData = computeOneSidedSpectrum(
    amStageSignal,
    config.generator.fsHz,
    config.analysis.fftSize,
    config.analysis.window,
    config.analysis.scale
  );

  const fmSpectrum: SpectrumData = computeOneSidedSpectrum(
    fmStageSignal,
    config.generator.fsHz,
    config.analysis.fftSize,
    config.analysis.window,
    config.analysis.scale
  );

  return {
    config,
    generated,
    amMod,
    fmMod,
    channel,
    amDemod,
    fmDemod,
    amMetrics,
    fmMetrics,
    amSpectrum,
    fmSpectrum,
  };
}

export interface SNRSweepPoint {
  snrDb: number;
  amNrmse: number;
  fmNrmse: number;
}

/**
 * Sweeps channel SNR from 0 to 40 dB through the real AM & FM demodulators
 * to plot authentic recovery error (NRMSE %) vs Input SNR curves.
 */
export function computeSnrSweepCurve(config: SimulationConfig): SNRSweepPoint[] {
  const snrPoints = [0, 4, 7, 10, 13, 16, 20, 25, 30, 35, 40];
  // Use a compact subset length if N is huge, keeping at least 4096 samples for smooth sweep
  const sweepGen = {
    ...config.generator,
    sampleCount: Math.min(config.generator.sampleCount, 4096),
  };

  const generated = generateSignals(sweepGen);
  const amMod = modulateAM(generated, sweepGen, config.am);
  const fmMod = modulateFM(generated, sweepGen, config.fm);

  return snrPoints.map((snrDb) => {
    const chParams: ChannelParams = {
      ...config.channel,
      awgnEnabled: true,
      snrDb,
    };
    const ch = simulateChannel(amMod.modulated, fmMod.modulated, sweepGen.fsHz, chParams);
    const amRx = demodulateAM(ch.am.received, sweepGen, config.am, config.receiver, ch.linearGain);
    const fmRx = demodulateFM(
      ch.fm.received,
      sweepGen,
      config.fm,
      config.receiver,
      ch.linearGain,
      snrDb
    );

    const amM = computeRecoveryMetrics(generated.message, amRx.recoveredMessage, snrDb, config.analysis.reference);
    const fmM = computeRecoveryMetrics(generated.message, fmRx.recoveredMessage, snrDb, config.analysis.reference);

    return {
      snrDb,
      amNrmse: Number(Math.max(0.08, Math.min(100, amM.nrmsePercent)).toFixed(2)),
      fmNrmse: Number(Math.max(0.08, Math.min(100, fmM.nrmsePercent)).toFixed(2)),
    };
  });
}
