import { ChannelPresetId, SimulationConfig } from '../types/simulation';

export const DEFAULT_SIMULATION_CONFIG: SimulationConfig = {
  generator: {
    waveform: 'sine',
    fmHz: 4000,
    amVolts: 1.0,
    fcHz: 100000,
    acVolts: 1.0,
    fsHz: 1_000_000,
    sampleCount: 8192,
  },
  am: {
    modulationIndex: 0.5,
    mode: 'dsb-lc',
  },
  fm: {
    deviationHz: 5000,
  },
  channel: {
    presetId: 'moderate',
    attenuationDb: 0,
    awgnEnabled: true,
    snrDb: 20,
    seed: 42,
  },
  receiver: {
    mode: 'both',
    amTauUs: 25,
    rectifier: 'half-wave',
    fmLimiterVolts: 1.0,
    fmSlopeKdVPerKhz: 0.1,
  },
  analysis: {
    stage: 'modulated',
    fftSize: 8192,
    window: 'hann',
    startKHz: 80,
    stopKHz: 120,
    scale: 'linear',
    reference: 'raw',
  },
};

export interface ExperimentPresetMeta {
  id: Exclude<ChannelPresetId, 'custom'>;
  experimentLabel: string;
  badgeText: string;
  badgeTone: 'success' | 'warning' | 'danger';
  title: string;
  shortTitle: string;
  description: string;
  channelSummary: string;
  awgnLabel: string;
  attenuationLabel: string;
  engineeringNote: string;
  detailsBody: string[];
  applyChannel: {
    presetId: Exclude<ChannelPresetId, 'custom'>;
    attenuationDb: number;
    awgnEnabled: boolean;
    snrDb: number;
  };
}

export const EXPERIMENT_PRESETS: ExperimentPresetMeta[] = [
  {
    id: 'ideal',
    experimentLabel: 'EXPERIMENT 1',
    badgeText: 'Baseline',
    badgeTone: 'success',
    title: 'Ideal transmission',
    shortTitle: 'Ideal',
    description: 'Clean channel, no additional noise, normal signal strength.',
    channelSummary: 'Clean',
    awgnLabel: 'Off',
    attenuationLabel: '0 dB (normal)',
    engineeringNote:
      'AM and FM recovered signals match m(t); output SNR limited only by the demodulator.',
    detailsBody: [
      'Channel attenuation is set to 0 dB (linear gain a = 1.00) and AWGN is disabled.',
      'Tests baseline envelope detection and analytic frequency discrimination fidelity without noise.',
      'Residual NRMSE reflects only finite RC ripple (AM) or filter/numerical differentiation tolerances (FM).',
    ],
    applyChannel: {
      presetId: 'ideal',
      attenuationDb: 0,
      awgnEnabled: false,
      snrDb: 40,
    },
  },
  {
    id: 'moderate',
    experimentLabel: 'EXPERIMENT 2',
    badgeText: 'Degraded',
    badgeTone: 'warning',
    title: 'Moderate noise',
    shortTitle: 'Moderate',
    description: 'Moderate AWGN with normal signal strength.',
    channelSummary: 'Moderate noise',
    awgnLabel: 'On · SNR ≈ 20 dB',
    attenuationLabel: '0 dB (normal)',
    engineeringNote:
      'AM envelope shows visible ripple; FM recovered message stays cleaner (constant-envelope advantage).',
    detailsBody: [
      'Adds deterministic Box-Muller AWGN at 20 dB channel input SNR with 0 dB path attenuation.',
      'Since 20 dB is comfortably above the ~10 dB FM threshold, FM achieves higher output SNR and lower NRMSE than AM.',
      'Amplitude fluctuations on FM are stripped by the IF bandpass filter and limiter before frequency discrimination.',
    ],
    applyChannel: {
      presetId: 'moderate',
      attenuationDb: 0,
      awgnEnabled: true,
      snrDb: 20,
    },
  },
  {
    id: 'difficult',
    experimentLabel: 'EXPERIMENT 3',
    badgeText: 'Stress test',
    badgeTone: 'danger',
    title: 'Weak signal',
    shortTitle: 'Difficult',
    description: 'High noise with signal attenuation — demonstrates FM threshold behavior.',
    channelSummary: 'Weak signal',
    awgnLabel: 'On · SNR ≈ 5 dB',
    attenuationLabel: '-20 dB',
    engineeringNote:
      'Below the FM threshold the discriminator output degrades sharply (click noise); AM degrades gradually.',
    detailsBody: [
      'Applies -20 dB path attenuation (a = 0.10) alongside strong AWGN at 5 dB input SNR.',
      'In the FM receiver, noise peaks within the IF passband can flip the analytic phasor around the origin, creating 2π phase slips (threshold clicks).',
      'Demonstrates why narrowband/AM voice can remain intelligible in extreme fringe conditions even as wideband FM drops sharply below threshold.',
    ],
    applyChannel: {
      presetId: 'difficult',
      attenuationDb: -20,
      awgnEnabled: true,
      snrDb: 5,
    },
  },
];
