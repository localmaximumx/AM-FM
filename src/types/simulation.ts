export type ModuleId =
  | 'simulation-lab'
  | 'engineering-assessment'
  | 'engineering-decision'
  | 'learning-guide'
  | 'overview'
  | 'signal-generator'
  | 'am-modulation'
  | 'fm-modulation'
  | 'channel-noise'
  | 'receiver'
  | 'signal-analysis';

export type SimulationLifecycleState = 'idle' | 'running' | 'paused';
export type ChannelNoiseModel = 'equal-snr' | 'weak-signal';
export type ActiveLabTechnology = 'am' | 'fm';
export type MessageSourceMode = 'synthetic' | 'voice';
export type ModulationProcessStep = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type WaveformType = 'sine' | 'square' | 'triangle' | 'sawtooth';
export type AMMode = 'dsb-lc' | 'dsb-sc';
export type RectifierMode = 'half-wave' | 'full-wave';
export type ReceiverMode = 'am' | 'fm' | 'both';
export type ChannelPresetId = 'ideal' | 'moderate' | 'difficult' | 'custom';
export type AnalysisStage = 'message' | 'carrier' | 'modulated' | 'received' | 'recovered';
export type WindowType = 'rectangular' | 'hann' | 'hamming' | 'blackman';
export type SpectrumScale = 'linear' | 'dbv';
export type ReferenceMode = 'raw' | 'scaled';

export interface SignalGeneratorParams {
  waveform: WaveformType;
  fmHz: number;        // Message frequency in Hz (default 4000)
  amVolts: number;     // Message amplitude Am in V (default 1.0)
  fcHz: number;        // Carrier frequency fc in Hz (default 100000)
  acVolts: number;     // Carrier amplitude Ac in V (default 1.0)
  fsHz: number;        // Sampling frequency fs in Hz (default 1_000_000)
  sampleCount: number; // Number of samples N (default 8192)
}

export interface AMParams {
  modulationIndex: number; // mu (0..1.5, default 0.50)
  mode: AMMode;            // 'dsb-lc' | 'dsb-sc'
}

export interface FMParams {
  deviationHz: number;     // Delta f in Hz (default 5000)
}

export interface ChannelParams {
  presetId: ChannelPresetId;
  noiseModel?: ChannelNoiseModel; // 'equal-snr' | 'weak-signal' (default 'equal-snr')
  attenuationDb: number;   // A in dB (-40..0, default 0)
  awgnEnabled: boolean;    // true | false
  snrDb: number;           // Target input SNR in dB (0..40, default 20)
  seed: number;            // Integer random seed (default 42)
}

export interface ReceiverParams {
  mode: ReceiverMode;
  amTauUs: number;         // RC time constant in microseconds (5..100, default 25)
  rectifier: RectifierMode;
  fmLimiterVolts: number;  // Limiter clipping level in V (0.5..2.0, default 1.0)
  fmSlopeKdVPerKhz: number;// Discriminator slope kd in V/kHz (0.05..0.25, default 0.10)
}

export interface AnalysisParams {
  stage: AnalysisStage;
  fftSize: number;         // 1024 | 2048 | 4096 | 8192
  window: WindowType;
  startKHz: number;
  stopKHz: number;
  scale: SpectrumScale;
  reference: ReferenceMode;
}

export interface SimulationConfig {
  generator: SignalGeneratorParams;
  am: AMParams;
  fm: FMParams;
  channel: ChannelParams;
  receiver: ReceiverParams;
  analysis: AnalysisParams;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  nyquistHz: number;
  samplesPerCarrierCycle: number;
  samplesPerMessageCycle: number;
  durationMs: number;
}

export interface GeneratedSignals {
  time: Float64Array;
  message: Float64Array;
  normalizedMessage: Float64Array;
  carrier: Float64Array;
  messagePowerW: number;
  carrierPowerW: number;
  dt: number;
  validation: ValidationResult;
}

export interface AMModulationOutput {
  modulated: Float64Array;
  amplitudeControl: Float64Array; // 1 + ka*m(t) for DSB-LC, m_norm(t) for DSB-SC
  upperEnvelope: Float64Array;
  lowerEnvelope: Float64Array;
  modulationIndex: number;
  sensitivityPerV: number;        // ka = mu / Am [V^-1]
  peakEnvelopeV: number;
  minEnvelopeV: number;
  bandwidthHz: number;
  efficiencyPercent: number;
  powerW: number;
  regime: 'under' | 'critical' | 'over';
}

export interface FMModulationOutput {
  modulated: Float64Array;
  instantaneousFreqHz: Float64Array;
  phaseDeviationRad: Float64Array;
  beta: number;
  deviationHz: number;
  sensitivityHzPerV: number;
  carsonBandwidthHz: number;
  freqSwingHz: number;
  minFreqHz: number;
  maxFreqHz: number;
  powerW: number;
  regime: 'narrowband' | 'transition' | 'wideband';
  besselCoefficients: number[]; // |J_0(beta)| .. |J_4(beta)|
}

export interface ChannelPathOutput {
  transmitted: Float64Array;
  attenuated: Float64Array;
  noise: Float64Array;
  received: Float64Array;
  transmittedPowerW: number;
  receivedSignalPowerW: number;
  noisePowerW: number;
  noiseStdV: number;
  actualSnrDb: number;
}

export interface ChannelSimulationOutput {
  linearGain: number;
  effectiveSnrDb: number;
  noiseBandwidthHz: number;
  noiseModel: ChannelNoiseModel;
  referencePowerW: number;
  sharedNoiseFloorW: number | null;
  am: ChannelPathOutput;
  fm: ChannelPathOutput;
  histogram: {
    binCenter: number;
    density: number;
    gaussianPdf: number;
  }[];
}

export interface AMDemodulationOutput {
  rectified: Float64Array;
  detectedEnvelope: Float64Array;
  recoveredMessage: Float64Array;
  lpfCutoffHz: number;
  tauUs: number;
  isOvermodulated: boolean;
  isValidTau: boolean;
}

export type FMThresholdReferenceState = 'above' | 'near' | 'below';

export interface FMDemodulationOutput {
  bandpassed: Float64Array;
  limited: Float64Array;
  instantaneousFreqHz: Float64Array;
  discriminatorVoltage: Float64Array;
  recoveredMessage: Float64Array;
  ifBandwidthHz: number;
  thresholdMarginDb: number;
  theoreticalThresholdDb: number;
  theoreticalReferenceState: FMThresholdReferenceState;
  isAboveThreshold: boolean;
}

export interface RecoveryMetrics {
  mse: number;
  rmse: number;
  nrmsePercent: number;
  outputSnrDb: number;
  inputSnrDb: number;
  errorSignal: Float64Array;
  alignedRecovered: Float64Array;
}

export interface SpectrumData {
  freqsKHz: Float64Array;
  magnitudes: Float64Array; // Linear V or dBV depending on scale
  linearMagnitudes: Float64Array;
  resolutionHz: number;
  peakFreqKHz: number;
  peakMagnitude: number;
}

export interface FullSimulationResult {
  config: SimulationConfig;
  generated: GeneratedSignals;
  amMod: AMModulationOutput;
  fmMod: FMModulationOutput;
  channel: ChannelSimulationOutput;
  amDemod: AMDemodulationOutput;
  fmDemod: FMDemodulationOutput;
  amMetrics: RecoveryMetrics;
  fmMetrics: RecoveryMetrics;
  amSpectrum: SpectrumData;
  fmSpectrum: SpectrumData;
}

export interface TCOColumnAssumption {
  sites: number;
  equipmentKUsd: number;
  mastSiteKUsd: number;
  installationKUsd: number;
  receiverCostUsd: number;
  estimatedReceivers: number;
  powerKw: number;
  hoursPerDay: number;
  electricityUsdPerKwh: number;
  maintenancePctPerYr: number;
  licenceKUsdPerYr: number;
  staffKUsdPerYr: number;
  implementationComplexity: number; // 1 (simplest) to 5 (most complex)
  maintenanceComplexity: number;    // 1 (simplest) to 5 (most complex)
}

export interface TCOAssumptions {
  ruralAm: TCOColumnAssumption;
  ruralFm: TCOColumnAssumption;
  urbanAm: TCOColumnAssumption;
  urbanFm: TCOColumnAssumption;
}

export interface TCOBreakdownRow {
  id: 'ruralAm' | 'ruralFm' | 'urbanAm' | 'urbanFm';
  label: string;
  scenario: 'Rural' | 'Urban';
  technology: 'AM' | 'FM';
  capexKUsd: number;
  installationKUsd: number;
  opex5YrKUsd: number;
  energyKUsd: number;
  maintenanceKUsd: number;
  licenceKUsd: number;
  staffKUsd: number;
  total5YrKUsd: number;             // Infrastructure 5-year total (CAPEX + 5-Yr OPEX)
  estimatedReceivers: number;       // Illustrative receiver population assumption
  receiverDistributionKUsd: number; // Consumer receiver distribution cost (k USD)
  combined5YrKUsd: number;          // Infrastructure 5-Yr Total + Receiver Distribution (k USD)
  avgPerYrKUsd: number;
  receiverCostUsd: number;
  implementationComplexity: number;
  maintenanceComplexity: number;
}

export interface DecisionWeightConfig {
  coverageWeight: number;      // % (default 30)
  tcoWeight: number;           // % (default 25)
  audioQualityWeight: number;  // % (default 20)
  implSimplicityWeight: number;// % (default 15)
  maintSimplicityWeight: number;// % (default 10)
}

export interface DecisionScoreDetail {
  coverageScore: number;       // 1-10
  tcoScore: number;            // 1-10
  audioQualityScore: number;   // 1-10
  implSimplicityScore: number; // 1-10
  maintSimplicityScore: number;// 1-10
  totalWeightedScore: number;  // 0-10
}

export type DecisionWinner = 'AM' | 'FM' | 'TIE' | 'NONE';

export interface DecisionEvaluationResult {
  weights: DecisionWeightConfig;
  normalizedWeights: DecisionWeightConfig;
  totalWeight: number;
  isValidWeights: boolean;
  includeReceiversInCost: boolean;
  ruralAm: DecisionScoreDetail;
  ruralFm: DecisionScoreDetail;
  urbanAm: DecisionScoreDetail;
  urbanFm: DecisionScoreDetail;
  ruralWinner: DecisionWinner;
  urbanWinner: DecisionWinner;
}

export interface VoiceRecordingData {
  rawMono: Float64Array;
  sampleRateHz: number;
  durationSec: number;
  peakAmplitude: number;
  rmsAmplitude: number;
  estimatedBandwidthHz: number;
  wasTruncated: boolean;
  isNearSilent: boolean;
  originalSpectrum: SpectrumData;
}

export interface VoiceConditioningResult {
  audioFsHz: number;             // 24000 Hz conditioned audio rate
  bandwidthLimitHz: number;      // 3000..5000 Hz educational message LPF limit
  amVolts: number;               // Target message peak amplitude (Am)
  durationSec: number;
  conditionedMessage: Float64Array;   // Scaled to target peak Am (in Volts)
  normalizedMessage: Float64Array;    // Scaled to [-1, 1]
  dcOffsetRemovedV: number;
  gainApplied: number;
  peakAmplitudeV: number;
  rmsAmplitudeV: number;
  estimatedBandwidthHz: number;
  isNearSilent: boolean;
  conditionedSpectrum: SpectrumData;
}

export interface VoicePlaybackBuffer {
  samples: Float32Array;
  sampleRateHz: number;
  durationSec: number;
  peakBeforeLimit: number;
  wasPeakLimited: boolean;
}

export interface VoiceInspectionSlice {
  rfFsHz: number;
  rfCarrierHz: number;
  audioStartSec: number;
  rfTime: Float64Array;
  rfMessage: Float64Array;
  rfCarrier: Float64Array;
  amAmplitudeControl: Float64Array;
  amUpperEnvelope: Float64Array;
  amLowerEnvelope: Float64Array;
  amModulated: Float64Array;
  amReceived: Float64Array;
  amEnvelope: Float64Array;
  amRecoveredRf: Float64Array;
  fmInstantaneousFreqHz: Float64Array;
  fmModulated: Float64Array;
  fmReceived: Float64Array;
  fmDiscriminator: Float64Array;
  fmRecoveredRf: Float64Array;
  amRfSpectrum: SpectrumData;
  fmRfSpectrum: SpectrumData;
}

export interface VoiceTransmissionResult {
  audioFsHz: number;
  rfFsHz: number;
  rfCarrierHz: number;
  bandwidthLimitHz: number;
  durationSec: number;
  // Full-clip audio-rate signals (24 kHz)
  conditionedMessage: Float64Array;
  amRecoveredAudio: Float64Array;
  fmRecoveredAudio: Float64Array;
  // Safe Web Audio playback buffers
  originalPlayback: VoicePlaybackBuffer;
  amPlayback: VoicePlaybackBuffer;
  fmPlayback: VoicePlaybackBuffer;
  // Audio-rate spectra (0 .. 12 kHz)
  originalSpectrum: SpectrumData;
  amRecoveredSpectrum: SpectrumData;
  fmRecoveredSpectrum: SpectrumData;
  // Full-clip channel & recovery metrics
  amChannelSnrDb: number;
  fmChannelSnrDb: number;
  amMetrics: RecoveryMetrics;
  fmMetrics: RecoveryMetrics;
  fmTheoreticalThresholdDb: number;
  fmTheoreticalReferenceState: FMThresholdReferenceState;
  // High-resolution RF inspection window around loudest active speech segment
  inspection: VoiceInspectionSlice;
}
