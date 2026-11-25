import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  Layers,
  Mic,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { useSimulation } from '../hooks/useSimulation';
import {
  HelpTooltip,
  MetricCard,
  PanelCard,
  SegmentedControl,
  SliderControl,
  StatusBadge,
} from '../components/common/UIPrimitives';
import {
  CommunicationPipelineVisualizer,
  PipelineVisualData,
} from '../components/lab/CommunicationPipelineVisualizer';
import { ModulationProcessSection } from '../components/lab/ModulationProcessSection';
import { PerformanceAnalysisSection } from '../components/lab/PerformanceAnalysisSection';
import { VoiceTransmissionSection } from '../components/lab/VoiceTransmissionSection';
import { computeOneSidedSpectrum } from '../simulation/fft';
import {
  ChannelPresetId,
  MessageSourceMode,
  VoiceTransmissionResult,
  WaveformType,
} from '../types/simulation';

function classifyMeasuredDegradation(nrmsePercent: number, outputSnrDb: number): {
  label: string;
  tone: 'success' | 'warning' | 'danger';
  summary: string;
} {
  if (nrmsePercent < 5 && outputSnrDb >= 18) {
    return {
      label: 'Low Degradation',
      tone: 'success',
      summary: `Recovered audio tracks m(t) closely (Output SNR ${outputSnrDb.toFixed(1)} dB, NRMSE ${nrmsePercent.toFixed(1)}%).`,
    };
  }
  if (nrmsePercent < 15 && outputSnrDb >= 8) {
    return {
      label: 'Moderate Degradation',
      tone: 'warning',
      summary: `Noticeable noise in recovered waveform (Output SNR ${outputSnrDb.toFixed(1)} dB, NRMSE ${nrmsePercent.toFixed(1)}%).`,
    };
  }
  return {
    label: 'Severe Degradation',
    tone: 'danger',
    summary: `Heavy recovery distortion / phase-slip clicks observed (Output SNR ${outputSnrDb.toFixed(1)} dB, NRMSE ${nrmsePercent.toFixed(1)}%).`,
  };
}

export function SimulationLab() {
  const {
    theme,
    config,
    simulation,
    simulationState,
    startSimulation,
    pauseSimulation,
    resetSimulation,
    playbackController,
    activeLabTech,
    setActiveLabTech,
    updateGenerator,
    updateAM,
    updateFM,
    updateChannel,
    updateReceiver,
    loadPreset,
  } = useSimulation();

  const [showAdvancedChannel, setShowAdvancedChannel] = useState(false);
  const [showAdvancedReceiver, setShowAdvancedReceiver] = useState(false);
  const [messageSource, setMessageSource] = useState<MessageSourceMode>('synthetic');
  const [labWorkspaceTab, setLabWorkspaceTab] = useState<'oscilloscopes' | 'modulation-process'>('oscilloscopes');
  const [voiceBandwidthLimitHz, setVoiceBandwidthLimitHz] = useState<number>(4000);
  const [voiceTxResult, setVoiceTxResult] = useState<VoiceTransmissionResult | null>(null);

  const isVoiceMode = messageSource === 'voice';

  const { generator, am, fm, channel, receiver, analysis } = config;
  const {
    generated,
    amMod,
    fmMod,
    fmDemod,
    amMetrics,
    fmMetrics,
    amSpectrum,
    fmSpectrum,
  } = simulation;

  const isAM = activeLabTech === 'am';
  const activeMetrics = isAM ? amMetrics : fmMetrics;
  const activeChannelPath = isAM ? simulation.channel.am : simulation.channel.fm;

  // Always provide the true modulated-signal FFT for Panel 6 (reusing simulation spectrum when analysis.stage === 'modulated')
  const syntheticModulatedSpectrum = useMemo(() => {
    if (analysis.stage === 'modulated') {
      return isAM ? amSpectrum : fmSpectrum;
    }
    return computeOneSidedSpectrum(
      isAM ? amMod.modulated : fmMod.modulated,
      generator.fsHz,
      analysis.fftSize,
      analysis.window,
      analysis.scale
    );
  }, [
    analysis.stage,
    analysis.fftSize,
    analysis.window,
    analysis.scale,
    isAM,
    amSpectrum,
    fmSpectrum,
    amMod.modulated,
    fmMod.modulated,
    generator.fsHz,
  ]);

  // Intermediate AM amplitude-control voltage Ac * [1 + ka * m(t)] (or Ac * m_norm for DSB-SC)
  const syntheticAmAmplitudeControlV = useMemo(() => {
    const src = amMod.amplitudeControl;
    const out = new Float64Array(src.length);
    for (let i = 0; i < src.length; i++) {
      out[i] = generator.acVolts * src[i];
    }
    return out;
  }, [amMod.amplitudeControl, generator.acVolts]);

  // Unified 6-panel data bundle for Synthetic Mode
  const syntheticPipelineData = useMemo<PipelineVisualData>(
    () => ({
      sourceMode: 'synthetic',
      technology: activeLabTech,
      timeSec: generated.time,
      sampleRateHz: generator.fsHz,
      message: generated.message,
      carrier: generated.carrier,
      modulated: isAM ? amMod.modulated : fmMod.modulated,
      upperEnvelope: isAM ? amMod.upperEnvelope : undefined,
      lowerEnvelope: isAM ? amMod.lowerEnvelope : undefined,
      received: activeChannelPath.received,
      recovered: activeMetrics.alignedRecovered,
      amAmplitudeControlV: isAM ? syntheticAmAmplitudeControlV : undefined,
      fmInstantaneousFreqHz: !isAM ? fmMod.instantaneousFreqHz : undefined,
      modulatedSpectrum: syntheticModulatedSpectrum,
      spectrumScale: analysis.scale,
      fftSize: analysis.fftSize,
      fcHz: generator.fcHz,
      fmHz: generator.fmHz,
      acVolts: generator.acVolts,
      amVolts: generator.amVolts,
      waveformLabel: generator.waveform.toUpperCase(),
      amMode: am.mode,
      modulationIndex: am.modulationIndex,
      amRegime: amMod.regime,
      amBandwidthHz: amMod.bandwidthHz,
      deviationHz: fm.deviationHz,
      fmBeta: fmMod.beta,
      carsonBandwidthHz: fmMod.carsonBandwidthHz,
      attenuationDb: channel.attenuationDb,
      awgnEnabled: channel.awgnEnabled,
      measuredRxSnrDb: activeChannelPath.actualSnrDb,
      outputSnrDb: activeMetrics.outputSnrDb,
      nrmsePercent: activeMetrics.nrmsePercent,
    }),
    [
      activeLabTech,
      isAM,
      generated.time,
      generated.message,
      generated.carrier,
      generator.fsHz,
      generator.fcHz,
      generator.fmHz,
      generator.acVolts,
      generator.amVolts,
      generator.waveform,
      am.mode,
      am.modulationIndex,
      amMod.modulated,
      amMod.upperEnvelope,
      amMod.lowerEnvelope,
      amMod.regime,
      amMod.bandwidthHz,
      fm.deviationHz,
      fmMod.modulated,
      fmMod.instantaneousFreqHz,
      fmMod.beta,
      fmMod.carsonBandwidthHz,
      activeChannelPath.received,
      activeChannelPath.actualSnrDb,
      activeMetrics.alignedRecovered,
      activeMetrics.outputSnrDb,
      activeMetrics.nrmsePercent,
      syntheticAmAmplitudeControlV,
      syntheticModulatedSpectrum,
      analysis.scale,
      analysis.fftSize,
      channel.attenuationDb,
      channel.awgnEnabled,
    ]
  );

  // Unified 6-panel data bundle for Recorded Voice Mode (reusing the exact same visualizer)
  const voicePipelineData = useMemo<PipelineVisualData | null>(() => {
    if (!voiceTxResult || voiceTxResult.inspection.rfTime.length === 0) return null;
    const insp = voiceTxResult.inspection;
    const vMetrics = isAM ? voiceTxResult.amMetrics : voiceTxResult.fmMetrics;
    const vRxSnr = isAM ? voiceTxResult.amChannelSnrDb : voiceTxResult.fmChannelSnrDb;
    const wHz = voiceTxResult.bandwidthLimitHz;
    const amRegime: 'under' | 'critical' | 'over' =
      am.modulationIndex > 1.001 ? 'over' : Math.abs(am.modulationIndex - 1.0) <= 0.01 ? 'critical' : 'under';

    return {
      sourceMode: 'voice',
      technology: activeLabTech,
      timeSec: insp.rfTime,
      sampleRateHz: insp.rfFsHz,
      message: insp.rfMessage,
      carrier: insp.rfCarrier,
      modulated: isAM ? insp.amModulated : insp.fmModulated,
      upperEnvelope: isAM ? insp.amUpperEnvelope : undefined,
      lowerEnvelope: isAM ? insp.amLowerEnvelope : undefined,
      received: isAM ? insp.amReceived : insp.fmReceived,
      recovered: isAM ? insp.amRecoveredRf : insp.fmRecoveredRf,
      amAmplitudeControlV: isAM ? insp.amAmplitudeControl : undefined,
      fmInstantaneousFreqHz: !isAM ? insp.fmInstantaneousFreqHz : undefined,
      modulatedSpectrum: isAM ? insp.amRfSpectrum : insp.fmRfSpectrum,
      basebandRecoveredSpectrum: isAM
        ? voiceTxResult.amRecoveredSpectrum
        : voiceTxResult.fmRecoveredSpectrum,
      spectrumScale: analysis.scale,
      fftSize: Math.min(8192, insp.rfTime.length),
      fcHz: insp.rfCarrierHz,
      fmHz: wHz,
      acVolts: generator.acVolts,
      amVolts: generator.amVolts,
      waveformLabel: 'RECORDED VOICE',
      amMode: am.mode,
      modulationIndex: am.modulationIndex,
      amRegime,
      amBandwidthHz: 2 * wHz,
      deviationHz: fm.deviationHz,
      fmBeta: fm.deviationHz / Math.max(1, wHz),
      carsonBandwidthHz: 2 * (fm.deviationHz + wHz),
      attenuationDb: channel.attenuationDb,
      awgnEnabled: channel.awgnEnabled,
      measuredRxSnrDb: vRxSnr,
      outputSnrDb: vMetrics.outputSnrDb,
      nrmsePercent: vMetrics.nrmsePercent,
      voiceSliceStartSec: insp.audioStartSec,
    };
  }, [
    voiceTxResult,
    isAM,
    activeLabTech,
    analysis.scale,
    generator.acVolts,
    generator.amVolts,
    am.mode,
    am.modulationIndex,
    fm.deviationHz,
    channel.attenuationDb,
    channel.awgnEnabled,
  ]);

  const handlePreset = (presetId: Exclude<ChannelPresetId, 'custom'>) => {
    loadPreset(presetId);
  };

  const fmKHz = generator.fmHz / 1000;
  const measuredSnrDb = activeChannelPath.actualSnrDb;
  const isWeakSignal = channel.noiseModel === 'weak-signal';

  const fmDegradation = classifyMeasuredDegradation(
    fmMetrics.nrmsePercent,
    fmMetrics.outputSnrDb
  );
  const refStateLabel =
    fmDemod.theoreticalReferenceState === 'above'
      ? 'Above ~10 dB Reference'
      : fmDemod.theoreticalReferenceState === 'near'
        ? 'Near ~10 dB Reference'
        : 'Below ~10 dB Reference';

  return (
    <div className="space-y-4">
      {/* Top Experiment Control Bar: Modulation Toggle, Guided Flow & Playback Controls */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#111827] p-3 sm:p-3.5 shadow-xs space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5 sm:gap-3">
          {/* Primary AM / FM Toggle */}
          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider hidden sm:inline">
              Modulation
            </span>
            <div className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto rounded-lg border border-slate-200 dark:border-[#253248] p-0.5 bg-slate-100 dark:bg-[#0D1424]">
              <button
                type="button"
                onClick={() => setActiveLabTech('am')}
                className={`rounded-md px-3.5 py-2 sm:py-1.5 text-xs font-semibold transition-all cursor-pointer text-center whitespace-nowrap ${
                  isAM
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                AM (Amplitude)
              </button>
              <button
                type="button"
                onClick={() => setActiveLabTech('fm')}
                className={`rounded-md px-3.5 py-2 sm:py-1.5 text-xs font-semibold transition-all cursor-pointer text-center whitespace-nowrap ${
                  !isAM
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                FM (Frequency)
              </button>
            </div>
          </div>

          {/* Quick Channel Preset Buttons */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0 sm:flex-wrap">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider hidden md:inline shrink-0">
              Channel
            </span>
            <button
              type="button"
              onClick={() => handlePreset('ideal')}
              className={`shrink-0 rounded-lg px-2.5 py-1.5 sm:py-1 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                channel.presetId === 'ideal'
                  ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold'
                  : 'border-slate-200 dark:border-[#243044] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
              }`}
            >
              Clean Channel
            </button>
            <button
              type="button"
              onClick={() => handlePreset('moderate')}
              className={`shrink-0 rounded-lg px-2.5 py-1.5 sm:py-1 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                channel.presetId === 'moderate'
                  ? 'border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold'
                  : 'border-slate-200 dark:border-[#243044] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
              }`}
            >
              Moderate Noise
            </button>
            <button
              type="button"
              onClick={() => handlePreset('difficult')}
              className={`shrink-0 rounded-lg px-2.5 py-1.5 sm:py-1 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                channel.presetId === 'difficult'
                  ? 'border-red-500 bg-red-500/10 text-red-600 dark:text-red-400 font-semibold'
                  : 'border-slate-200 dark:border-[#243044] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
              }`}
            >
              Weak Signal
            </button>
          </div>

          {/* Simulation Lifecycle Controls */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            {simulationState === 'running' ? (
              <button
                type="button"
                onClick={pauseSimulation}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 px-3.5 py-2 sm:py-1.5 text-xs font-semibold text-amber-600 dark:text-amber-300 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Pause className="h-3.5 w-3.5" />
                <span>Pause</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={startSimulation}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3.5 py-2 sm:py-1.5 text-xs font-semibold text-white shadow-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>{simulationState === 'paused' ? 'Resume' : 'Start Simulation'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={resetSimulation}
              title="Reset playback cursor and return to Idle"
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 dark:border-[#253248] bg-slate-100 dark:bg-[#131B2E] hover:bg-slate-200 dark:hover:bg-[#1C2740] px-3 sm:px-2.5 py-2 sm:py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Concise Experiment Workflow Guide */}
        <div className="text-[11.5px] text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-[#1E293B] pt-2">
          <strong className="font-semibold text-slate-700 dark:text-slate-300">Experiment flow:</strong>{' '}
          1. Choose AM or FM → 2. Pick a 3–5 kHz message or record voice → 3. Select a channel condition → 4. Press Start and observe the 6 signal stages → 5. Expand Performance Analysis below to compare AM vs. FM.
        </div>
      </div>

      {/* Main Grid: Left Simplified Controls (4 cols), Right Metrics & Visualizer (8 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
        {/* Left Column: Primary Experiment Controls */}
        <div className="lg:col-span-4 xl:col-span-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-4 min-w-0">
          {/* 1. Signal Source & Message */}
          <PanelCard className="p-3.5 sm:p-4 space-y-3.5 min-w-0">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                1. Message Signal
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Choose a generated 3–5 kHz test tone or record your own voice.
              </p>
            </div>

            {/* Signal Source Selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300 block">
                Signal Source
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setMessageSource('synthetic')}
                  className={`rounded-md px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer border text-center ${
                    !isVoiceMode
                      ? 'border-blue-500 bg-blue-600 text-white shadow-xs'
                      : 'border-slate-200 dark:border-[#243044] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
                  }`}
                >
                  Generated Message
                </button>
                <button
                  type="button"
                  onClick={() => setMessageSource('voice')}
                  className={`rounded-md px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer border inline-flex items-center justify-center gap-1.5 ${
                    isVoiceMode
                      ? 'border-rose-500 bg-rose-600 text-white shadow-xs'
                      : 'border-slate-200 dark:border-[#243044] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
                  }`}
                >
                  <Mic className="h-3.5 w-3.5" />
                  <span>Record Voice</span>
                </button>
              </div>
            </div>

            {isVoiceMode ? (
              <div className="space-y-2.5 pt-0.5">
                <SliderControl
                  label="Voice Bandwidth Limit"
                  valueDisplay={`${(voiceBandwidthLimitHz / 1000).toFixed(1)} kHz`}
                  value={voiceBandwidthLimitHz / 1000}
                  min={3.0}
                  max={5.0}
                  step={0.2}
                  minLabel="3.0 kHz"
                  maxLabel="5.0 kHz"
                  accentColor="#E11D48"
                  help={{
                    title: 'Voice Bandwidth Limit (W)',
                    description:
                      'Band-limits your recorded speech to 3–5 kHz so it matches the standard audio test band before AM or FM modulation.',
                  }}
                  onChange={(kHz) => setVoiceBandwidthLimitHz(Math.round(kHz * 1000))}
                />
                <p className="text-[11.5px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  Modulation settings and channel presets below apply directly to your recorded voice.
                </p>
              </div>
            ) : (
              <>
                {/* Waveform Selector */}
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300 block mb-1.5">
                    Message Waveform
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {(['sine', 'square', 'triangle', 'sawtooth'] as WaveformType[]).map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => updateGenerator({ waveform: w })}
                        className={`rounded-md py-2 sm:py-1.5 text-center text-xs font-medium capitalize transition-colors cursor-pointer ${
                          generator.waveform === w
                            ? 'bg-blue-600 text-white font-semibold shadow-xs'
                            : 'border border-slate-200 dark:border-[#243044] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
                        }`}
                      >
                        {w}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Message Frequency Slider (3-5 kHz) */}
                <SliderControl
                  label="Message Frequency (fm)"
                  valueDisplay={`${fmKHz.toFixed(1)} kHz`}
                  value={fmKHz}
                  min={3.0}
                  max={5.0}
                  step={0.1}
                  minLabel="3.0 kHz"
                  maxLabel="5.0 kHz"
                  accentColor="#3B82F6"
                  help={{
                    title: 'Message Frequency (fm)',
                    description:
                      'Frequency of the baseband audio message signal being transmitted. Higher message frequency widens both AM and FM transmission bandwidth.',
                    formula: 'm(t) = Am · cos(2π fm t)',
                  }}
                  onChange={(val) => updateGenerator({ fmHz: Math.round(val * 1000) })}
                />
              </>
            )}
          </PanelCard>

          {/* 2. Modulation Controls */}
          <PanelCard className="p-3.5 sm:p-4 space-y-3.5 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {isAM ? '2. AM Modulation' : '2. FM Modulation'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {isAM
                    ? 'Adjust how strongly the message varies carrier amplitude.'
                    : 'Adjust how far the message shifts carrier frequency.'}
                </p>
              </div>
              <StatusBadge
                tone={isAM ? (am.modulationIndex > 1.0 ? 'warning' : 'success') : 'success'}
                label={
                  isAM
                    ? am.modulationIndex > 1.0
                      ? 'Overmodulated'
                      : am.mode === 'dsb-sc'
                        ? 'DSB-SC Mode'
                        : 'Standard AM'
                    : isVoiceMode
                      ? `D = ${(fm.deviationHz / voiceBandwidthLimitHz).toFixed(2)}`
                      : `β = ${(fm.deviationHz / generator.fmHz).toFixed(2)}`
                }
              />
            </div>

            {isAM ? (
              <>
                <SliderControl
                  label="Modulation Index (μ)"
                  valueDisplay={am.modulationIndex.toFixed(2)}
                  value={am.modulationIndex}
                  min={0.0}
                  max={1.5}
                  step={0.05}
                  minLabel="0.0 (Unmod)"
                  maxLabel="1.5 (Overmod)"
                  accentColor={am.modulationIndex > 1.0 ? '#F59E0B' : '#3B82F6'}
                  help={{
                    title: 'AM Modulation Index (μ)',
                    description:
                      'Controls the depth of amplitude variation on the carrier. Keeping μ ≤ 1.0 avoids envelope distortion in standard envelope detectors.',
                    formula: 'μ = (Vmax − Vmin) / (Vmax + Vmin)',
                  }}
                  onChange={(val) => updateAM({ modulationIndex: val })}
                />

                {am.modulationIndex > 1.0 && am.mode === 'dsb-lc' && (
                  <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-700 dark:text-amber-300">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold block">Overmodulation (μ &gt; 1.0)</span>
                      <span className="opacity-90">
                        Envelope crosses zero and causes distortion during standard envelope detection.
                      </span>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <>
                <SliderControl
                  label="Peak Frequency Deviation (Δf)"
                  valueDisplay={`${(fm.deviationHz / 1000).toFixed(1)} kHz`}
                  value={fm.deviationHz / 1000}
                  min={1.0}
                  max={25.0}
                  step={0.5}
                  minLabel="1.0 kHz"
                  maxLabel="25.0 kHz"
                  accentColor="#10B981"
                  help={{
                    title: 'Peak Frequency Deviation (Δf)',
                    description:
                      'Maximum frequency shift above and below the carrier. Larger Δf improves noise resistance above threshold but requires wider bandwidth.',
                    formula: 'BW ≈ 2(Δf + fm)',
                  }}
                  onChange={(val) => updateFM({ deviationHz: Math.round(val * 1000) })}
                />

                <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums p-2.5 rounded-lg bg-slate-100 dark:bg-[#0D1424] border border-slate-200 dark:border-[#1E293B]">
                  <div>
                    <div className="flex items-center gap-1 text-slate-500 font-sans">
                      <span>{isVoiceMode ? 'Deviation Ratio D' : 'Modulation Index β'}</span>
                      <HelpTooltip
                        title={isVoiceMode ? 'FM Deviation Ratio (D = Δf / W)' : 'FM Modulation Index (β)'}
                        description="Ratio of peak frequency deviation to message frequency. Values above 1 indicate wideband FM with stronger noise suppression above threshold."
                        formula={isVoiceMode ? 'D = Δf / W' : 'β = Δf / fm'}
                      />
                    </div>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {(fm.deviationHz / (isVoiceMode ? voiceBandwidthLimitHz : generator.fmHz)).toFixed(2)}
                    </span>
                  </div>
                  <div>
                    <div className="flex items-center gap-1 text-slate-500 font-sans">
                      <span>Carson Bandwidth</span>
                      <HelpTooltip
                        title="Carson's Bandwidth Rule"
                        description="Practical FM transmission bandwidth containing roughly 98% of the signal power."
                        formula="BW ≈ 2(Δf + fm)"
                      />
                    </div>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {isVoiceMode
                        ? ((2 * (fm.deviationHz + voiceBandwidthLimitHz)) / 1000).toFixed(1)
                        : (fmMod.carsonBandwidthHz / 1000).toFixed(1)}{' '}
                      kHz
                    </span>
                  </div>
                </div>
              </>
            )}
          </PanelCard>

          {/* 3. Channel Condition (Primary Presets + Collapsible Advanced Channel Settings) */}
          <PanelCard className="p-3.5 sm:p-4 space-y-3 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    3. Channel Condition
                  </h2>
                  <HelpTooltip
                    title="Channel Noise & Path Loss"
                    description="Test how AM and FM perform across three standard communication conditions: clean baseline, moderate interference, and weak-signal reception."
                  />
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Select a test environment to compare recovery quality.
                </p>
              </div>
              {channel.presetId === 'custom' && (
                <StatusBadge tone="info" label="Custom" />
              )}
            </div>

            {/* Three Required Preset Cards */}
            <div className="space-y-1.5">
              {(
                [
                  {
                    id: 'ideal' as const,
                    title: 'Clean Channel',
                    desc: 'No noise or path loss — ideal baseline recovery.',
                    activeClass:
                      'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
                  },
                  {
                    id: 'moderate' as const,
                    title: 'Moderate Noise',
                    desc: 'Typical interference — shows FM noise rejection above threshold.',
                    activeClass:
                      'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300',
                  },
                  {
                    id: 'difficult' as const,
                    title: 'Weak Signal',
                    desc: 'Heavy path loss — reveals AM gradual fade vs. FM threshold drop.',
                    activeClass:
                      'border-red-500 bg-red-500/10 text-red-700 dark:text-red-300',
                  },
                ] as const
              ).map((preset) => {
                const selected = channel.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handlePreset(preset.id)}
                    className={`w-full rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                      selected
                        ? preset.activeClass
                        : 'border-slate-200 dark:border-[#243044] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#161F33]'
                    }`}
                  >
                    <div className="text-xs font-semibold">{preset.title}</div>
                    <div className="text-[11px] opacity-80 mt-0.5 leading-snug">
                      {preset.desc}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Collapsible Advanced Channel Settings */}
            <div className="pt-1 border-t border-slate-100 dark:border-[#1E293B]">
              <button
                type="button"
                onClick={() => setShowAdvancedChannel((v) => !v)}
                aria-expanded={showAdvancedChannel}
                className="w-full flex items-center justify-between text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 py-1 cursor-pointer"
              >
                <span>Advanced Channel Settings</span>
                {showAdvancedChannel ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>

              {showAdvancedChannel && (
                <div className="mt-2.5 space-y-3 rounded-lg bg-slate-50 dark:bg-[#0D1424] border border-slate-200/80 dark:border-[#1E293B] p-3">
                  {/* Comparison Noise Model */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        Noise Comparison Mode
                      </span>
                      <HelpTooltip
                        title="Equal-SNR vs. Weak-Signal Mode"
                        description="Equal-SNR matches measured received SNR across AM and FM. Weak-Signal fixes a shared receiver thermal noise floor so path attenuation lowers received SNR directly."
                      />
                    </div>
                    <SegmentedControl
                      options={[
                        { value: 'equal-snr', label: 'Equal-SNR' },
                        { value: 'weak-signal', label: 'Weak-Signal' },
                      ]}
                      value={isWeakSignal ? 'weak-signal' : 'equal-snr'}
                      onChange={(val) => updateChannel({ noiseModel: val })}
                    />
                  </div>

                  {/* Path Attenuation */}
                  <SliderControl
                    label="Path Attenuation"
                    valueDisplay={`${channel.attenuationDb.toFixed(0)} dB`}
                    value={channel.attenuationDb}
                    min={-30}
                    max={0}
                    step={1}
                    minLabel="-30 dB"
                    maxLabel="0 dB"
                    onChange={(val) => updateChannel({ attenuationDb: val })}
                  />

                  {/* Manual AWGN Toggle */}
                  <div className="flex items-center justify-between pt-0.5">
                    <label
                      htmlFor="awgn-toggle"
                      className="text-xs font-medium text-slate-600 dark:text-slate-300"
                    >
                      Channel Noise (AWGN)
                    </label>
                    <input
                      id="awgn-toggle"
                      type="checkbox"
                      checked={channel.awgnEnabled}
                      onChange={(e) => updateChannel({ awgnEnabled: e.target.checked })}
                      className="h-4 w-4 rounded accent-blue-600 cursor-pointer"
                    />
                  </div>

                  {channel.awgnEnabled && (
                    <SliderControl
                      label={isWeakSignal ? 'Reference SNR (at 0 dB loss)' : 'Input Channel SNR'}
                      valueDisplay={`${channel.snrDb.toFixed(0)} dB`}
                      value={channel.snrDb}
                      min={0}
                      max={40}
                      step={1}
                      minLabel="0 dB"
                      maxLabel="40 dB"
                      accentColor="#F59E0B"
                      onChange={(val) => updateChannel({ snrDb: val })}
                    />
                  )}
                </div>
              )}
            </div>
          </PanelCard>

          {/* 4. Collapsible Advanced Receiver Settings (Initially Collapsed) */}
          <PanelCard className="p-3.5 sm:p-4 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowAdvancedReceiver((v) => !v)}
                    aria-expanded={showAdvancedReceiver}
                    className="text-left text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                  >
                    Advanced Receiver Settings
                  </button>
                  <HelpTooltip
                    title={isAM ? 'AM Receiver Controls' : 'FM Receiver Controls'}
                    description={
                      isAM
                        ? 'Fine-tune the AM envelope detector RC time constant, rectifier mode, or switch to experimental DSB-SC suppressed-carrier detection.'
                        : 'Fine-tune the FM frequency discriminator gain and amplitude limiter clipping threshold.'
                    }
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowAdvancedReceiver((v) => !v)}
                  className="text-left text-xs text-slate-500 dark:text-slate-400 mt-0.5 block w-full cursor-pointer"
                >
                  {isAM
                    ? 'RC time constant, rectifier & DSB-SC mode'
                    : 'Discriminator slope & amplitude limiter'}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowAdvancedReceiver((v) => !v)}
                aria-expanded={showAdvancedReceiver}
                aria-label="Toggle Advanced Receiver Settings"
                className="p-1 -m-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 shrink-0 cursor-pointer"
              >
                {showAdvancedReceiver ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </button>
            </div>

            {showAdvancedReceiver && (
              <div className="mt-3.5 pt-3.5 border-t border-slate-100 dark:border-[#1E293B] space-y-3.5">
                {isAM ? (
                  <>
                    <SliderControl
                      label="RC Time Constant (τ)"
                      valueDisplay={`${receiver.amTauUs.toFixed(1)} μs`}
                      value={receiver.amTauUs}
                      min={5}
                      max={100}
                      step={1}
                      minLabel="5 μs (Ripple)"
                      maxLabel="100 μs (Clip)"
                      help={{
                        title: 'Envelope Detector RC Time Constant (τ)',
                        description:
                          'Too small leaves high-frequency carrier ripple; too large causes diagonal clipping on falling message edges.',
                        formula: '1 / fc ≪ τ ≪ 1 / fm',
                      }}
                      onChange={(val) => updateReceiver({ amTauUs: val })}
                    />
                    <div className="space-y-1.5">
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-300 block">
                        Rectifier Mode
                      </span>
                      <SegmentedControl
                        options={[
                          { value: 'half-wave', label: 'Half-Wave' },
                          { value: 'full-wave', label: 'Full-Wave' },
                        ]}
                        value={receiver.rectifier}
                        onChange={(val) => updateReceiver({ rectifier: val })}
                      />
                    </div>
                    <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-[#1E293B]">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          AM Carrier Mode
                        </span>
                        <HelpTooltip
                          title="DSB-LC vs. DSB-SC"
                          description="Standard AM (DSB-LC) includes a carrier for simple envelope detection. DSB-SC suppresses the carrier for higher power efficiency and uses coherent detection."
                        />
                      </div>
                      <SegmentedControl
                        options={[
                          { value: 'dsb-lc', label: 'Standard (DSB-LC)' },
                          { value: 'dsb-sc', label: 'Experimental (DSB-SC)' },
                        ]}
                        value={am.mode}
                        onChange={(val) => updateAM({ mode: val })}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <SliderControl
                      label="Discriminator Slope (kd)"
                      valueDisplay={`${receiver.fmSlopeKdVPerKhz.toFixed(2)} V/kHz`}
                      value={receiver.fmSlopeKdVPerKhz}
                      min={0.05}
                      max={0.25}
                      step={0.01}
                      minLabel="0.05 V/kHz"
                      maxLabel="0.25 V/kHz"
                      help={{
                        title: 'Discriminator Slope (kd)',
                        description:
                          'Gain converting instantaneous frequency offset into demodulated output voltage.',
                        formula: 'ΔVd = kd · Δf',
                      }}
                      onChange={(val) => updateReceiver({ fmSlopeKdVPerKhz: val })}
                    />
                    <SliderControl
                      label="Amplitude Limiter Level"
                      valueDisplay={`${receiver.fmLimiterVolts.toFixed(2)} V`}
                      value={receiver.fmLimiterVolts}
                      min={0.5}
                      max={2.0}
                      step={0.1}
                      minLabel="0.5 V"
                      maxLabel="2.0 V"
                      help={{
                        title: 'FM Amplitude Limiter',
                        description:
                          'Clips amplitude fluctuations before frequency detection so amplitude noise is stripped without erasing the message.',
                      }}
                      onChange={(val) => updateReceiver({ fmLimiterVolts: val })}
                    />
                  </>
                )}
              </div>
            )}
          </PanelCard>
        </div>

        {/* Right Column: Unified 6-Panel Communication Pipeline Visualizer (Synthetic & Voice) */}
        <div className="lg:col-span-8 xl:col-span-8 space-y-4 min-w-0">
          {isVoiceMode ? (
            <>
              <VoiceTransmissionSection
                bandwidthLimitHz={voiceBandwidthLimitHz}
                onBandwidthLimitChange={setVoiceBandwidthLimitHz}
                onResultChange={setVoiceTxResult}
              />

              {voicePipelineData && (
                <CommunicationPipelineVisualizer
                  data={voicePipelineData}
                  playback={playbackController}
                  theme={theme}
                />
              )}
            </>
          ) : (
            <>
              {/* Workspace View Switcher: Unified 6-Panel Communication Pipeline (Default) vs. Step-by-Step Guide */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#111827] p-2">
                <div className="grid grid-cols-2 sm:inline-flex gap-1 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setLabWorkspaceTab('oscilloscopes')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                      labWorkspaceTab === 'oscilloscopes'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
                    }`}
                  >
                    <Activity className="h-3.5 w-3.5" />
                    <span>Signal Pipeline (6 Panels)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLabWorkspaceTab('modulation-process')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                      labWorkspaceTab === 'modulation-process'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>Step-by-Step Math</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setMessageSource('voice')}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 px-2.5 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-300 transition-colors cursor-pointer"
                >
                  <Mic className="h-3.5 w-3.5" />
                  <span>Try Real Voice</span>
                </button>
              </div>

              {labWorkspaceTab === 'modulation-process' ? (
                <ModulationProcessSection />
              ) : (
                <>
                  {/* 4 Key Visible Metrics */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
                    <MetricCard
                      dotColor={!Number.isFinite(measuredSnrDb) || measuredSnrDb > 10 ? 'emerald' : 'amber'}
                      label="RECEIVED SNR"
                      value={Number.isFinite(measuredSnrDb) ? `${measuredSnrDb.toFixed(1)}` : 'Clean'}
                      unit={Number.isFinite(measuredSnrDb) ? 'dB' : ''}
                      helper={
                        channel.awgnEnabled
                          ? `Channel quality · ${channel.attenuationDb} dB loss`
                          : 'No channel noise added'
                      }
                      help={{
                        title: 'Received Signal-to-Noise Ratio (SNR)',
                        description:
                          'Signal strength relative to noise entering the receiver before demodulation.',
                      }}
                    />
                    <MetricCard
                      dotColor={activeMetrics.outputSnrDb > 15 ? 'emerald' : activeMetrics.outputSnrDb > 8 ? 'amber' : 'red'}
                      label="OUTPUT SNR"
                      value={`${activeMetrics.outputSnrDb.toFixed(1)}`}
                      unit="dB"
                      helper={isAM ? 'Recovered AM audio' : 'Recovered FM audio'}
                      help={{
                        title: 'Recovered Output SNR',
                        description:
                          'Quality of the demodulated message compared against the original message. Higher dB means cleaner audio.',
                        formula: 'SNR_out = 10 · log10(P_m / MSE)',
                      }}
                    />
                    <MetricCard
                      dotColor={activeMetrics.nrmsePercent < 5 ? 'emerald' : activeMetrics.nrmsePercent < 15 ? 'amber' : 'red'}
                      label="RECOVERY ERROR"
                      value={`${activeMetrics.nrmsePercent.toFixed(1)}`}
                      unit="%"
                      helper="NRMSE · Lower is cleaner"
                      help={{
                        title: 'Recovery Error (NRMSE)',
                        description:
                          'Normalized Root Mean Square Error measuring how closely the recovered waveform matches the original message as a percentage of signal swing. Lower values indicate better fidelity.',
                        formula: 'NRMSE = (√MSE / (max m − min m)) × 100%',
                      }}
                    />
                    <MetricCard
                      dotColor="blue"
                      label={isAM ? 'AM EFFICIENCY' : 'CARSON BANDWIDTH'}
                      value={
                        isAM
                          ? `${amMod.efficiencyPercent.toFixed(1)}`
                          : `${(fmMod.carsonBandwidthHz / 1000).toFixed(1)}`
                      }
                      unit={isAM ? '%' : 'kHz'}
                      helper={isAM ? 'Useful sideband power share' : 'Approx. FM occupied span'}
                      help={
                        isAM
                          ? {
                              title: 'AM Modulation Efficiency (η)',
                              description:
                                'Percentage of total transmitted AM power carried in the information-bearing sidebands rather than the unmodulated carrier.',
                              formula: 'η = μ² / (2 + μ²)',
                            }
                          : {
                              title: "FM Carson's Rule Bandwidth",
                              description:
                                'Approximate radio bandwidth containing ~98% of the transmitted FM power.',
                              formula: 'BW ≈ 2(Δf + fm)',
                            }
                      }
                    />
                  </div>

                  {/* Concise FM Threshold Status Indicator */}
                  {!isAM && (
                    <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#111827] p-3.5 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
                          {fmDegradation.tone === 'success' ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                          ) : fmDegradation.tone === 'warning' ? (
                            <Info className="h-4 w-4 text-amber-500 shrink-0" />
                          ) : (
                            <AlertTriangle className="h-4 w-4 text-red-500 shrink-0" />
                          )}
                          <span>FM Threshold Status</span>
                          <HelpTooltip
                            title="FM Threshold Effect"
                            description="FM provides strong noise suppression above roughly 10 dB IF SNR, but degrades sharply with phase-slip click noise when the signal falls too close to the noise floor."
                          />
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge
                            tone={
                              fmDemod.theoreticalReferenceState === 'above'
                                ? 'info'
                                : fmDemod.theoreticalReferenceState === 'near'
                                  ? 'warning'
                                  : 'danger'
                            }
                            label={refStateLabel}
                          />
                          <StatusBadge
                            tone={fmDegradation.tone}
                            label={fmDegradation.label}
                          />
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {fmDegradation.summary}
                      </p>
                    </div>
                  )}

                  {/* Unified 6-Panel Communication System Visualization */}
                  <CommunicationPipelineVisualizer
                    data={syntheticPipelineData}
                    playback={playbackController}
                    theme={theme}
                  />
                </>
              )}
            </>
          )}

          {/* Collapsible AM vs FM Performance Comparison & Hand Calculation Verification */}
          <PerformanceAnalysisSection />
        </div>
      </div>
    </div>
  );
}