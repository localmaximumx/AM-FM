import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { useSimulation } from '../hooks/useSimulation';
import { OscilloscopeCanvas } from '../components/charts/OscilloscopeCanvas';
import { SpectrumChart } from '../components/charts/SpectrumChart';
import {
  HelpTooltip,
  MetricCard,
  NumericField,
  PanelCard,
  SegmentedControl,
  SliderControl,
  StatusBadge,
} from '../components/common/UIPrimitives';
import { ChannelPresetId, WaveformType } from '../types/simulation';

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

  const [showAdvancedSignal, setShowAdvancedSignal] = useState(false);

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
  const activeSpectrum = isAM ? amSpectrum : fmSpectrum;

  // Separate display time scales:
  // - Carrier scope: 100 us (10 clear cycles at 100 kHz, 100 native samples at fs = 1 MHz)
  // - Baseband scopes: 1.2 ms (~4.8 complete cycles at 4 kHz, 1200 native samples)
  const carrierWindowSec = 0.0001;
  const basebandWindowSec = 0.0012;

  const transmittedTraces = useMemo(
    () =>
      isAM
        ? [
            {
              key: 's',
              label: 'sAM(t)',
              data: amMod.modulated,
              color: '#3B82F6',
              lineWidth: 1.6,
            },
            {
              key: 'envPos',
              label: '+Envelope',
              data: amMod.upperEnvelope,
              color: '#F59E0B',
              lineWidth: 1.4,
              dashed: true,
            },
            {
              key: 'envNeg',
              label: '-Envelope',
              data: amMod.lowerEnvelope,
              color: '#F59E0B',
              lineWidth: 1.4,
              dashed: true,
            },
          ]
        : [
            {
              key: 's',
              label: 'sFM(t)',
              data: fmMod.modulated,
              color: '#10B981',
              lineWidth: 1.65,
            },
          ],
    [isAM, amMod.modulated, amMod.upperEnvelope, amMod.lowerEnvelope, fmMod.modulated]
  );

  const recoveredTraces = useMemo(
    () => [
      {
        key: 'orig',
        label: 'Original m(t)',
        data: generated.message,
        color: '#94A3B8',
        lineWidth: 1.5,
        dashed: true,
      },
      {
        key: 'rec',
        label: 'Recovered m̂(t)',
        data: activeMetrics.alignedRecovered,
        color: isAM ? '#38BDF8' : '#34D399',
        lineWidth: 2,
      },
    ],
    [generated.message, activeMetrics.alignedRecovered, isAM]
  );

  const messageTraces = useMemo(
    () => [
      {
        key: 'm',
        label: 'm(t)',
        data: generated.message,
        color: '#F59E0B',
        lineWidth: 2,
      },
    ],
    [generated.message]
  );

  // Spectrum data points (window around fc +/- span)
  const spectrumChartData = useMemo(() => {
    const fcKHz = generator.fcHz / 1000;
    const spanKHz = isAM ? 20 : 35;
    const minF = Math.max(0, fcKHz - spanKHz);
    const maxF = fcKHz + spanKHz;

    const rows: { freqKHz: number; mag: number }[] = [];
    for (let i = 0; i < activeSpectrum.freqsKHz.length; i++) {
      const f = activeSpectrum.freqsKHz[i];
      if (f >= minF && f <= maxF) {
        rows.push({
          freqKHz: Number(f.toFixed(1)),
          mag: Number(activeSpectrum.magnitudes[i].toFixed(4)),
        });
      }
    }
    return rows;
  }, [activeSpectrum, generator.fcHz, isAM]);

  const handlePreset = (presetId: Exclude<ChannelPresetId, 'custom'>) => {
    loadPreset(presetId);
  };

  const fmKHz = generator.fmHz / 1000;
  const fcKHz = generator.fcHz / 1000;
  const fsMHz = generator.fsHz / 1e6;
  const carrierToMessageRatio = generator.fcHz / Math.max(1, generator.fmHz);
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
      {/* Concise 4-Step First-Time Laboratory Workflow Guide */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#111827] px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            Quick Lab Workflow
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            DSP signals recompute immediately when settings change · Press Start Simulation to animate the oscilloscope
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2 text-xs">
          {[
            {
              step: '1',
              title: 'Configure Message & Modulation',
              desc: 'Choose AM or FM, waveform, fm, and modulation index/deviation.',
            },
            {
              step: '2',
              title: 'Select Channel Condition',
              desc: 'Pick a preset or tune AWGN SNR, attenuation, and noise mode.',
            },
            {
              step: '3',
              title: 'Start & Observe Waveforms',
              desc: 'Run smooth oscilloscope playback on 100 μs RF & 1.2 ms baseband scales.',
            },
            {
              step: '4',
              title: 'Compare Recovery & Metrics',
              desc: 'Inspect Output SNR, NRMSE, and FFT spectrum, then open AM vs FM.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="flex items-start gap-2.5 rounded-lg border border-slate-100 dark:border-[#1B2538] bg-slate-50/80 dark:bg-[#0D1424] px-2.5 py-2"
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-blue-600/15 text-[11px] font-mono font-bold text-blue-600 dark:text-blue-400">
                {item.step}
              </span>
              <div className="min-w-0">
                <div className="font-semibold text-slate-800 dark:text-slate-200 leading-tight">
                  {item.title}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                  {item.desc}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Top Controls Toolbar: Technology Toggle, Presets, and Lifecycle Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#111827] p-3.5 shadow-xs">
        {/* Technology Toggle */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider hidden sm:inline">
            Modulation:
          </span>
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#253248] p-0.5 bg-slate-100 dark:bg-[#0D1424]">
            <button
              type="button"
              onClick={() => setActiveLabTech('am')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                isAM
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              AM (DSB-LC / SC)
            </button>
            <button
              type="button"
              onClick={() => setActiveLabTech('fm')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                !isAM
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              FM (Angle Modulation)
            </button>
          </div>
        </div>

        {/* Experiment Presets */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider hidden md:inline">
            Presets:
          </span>
          <button
            type="button"
            onClick={() => handlePreset('ideal')}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium border transition-colors cursor-pointer ${
              channel.presetId === 'ideal'
                ? 'border-emerald-500 bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 font-semibold'
                : 'border-slate-200 dark:border-[#243044] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
            }`}
          >
            1. Clean (Ideal)
          </button>
          <button
            type="button"
            onClick={() => handlePreset('moderate')}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium border transition-colors cursor-pointer ${
              channel.presetId === 'moderate'
                ? 'border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold'
                : 'border-slate-200 dark:border-[#243044] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
            }`}
          >
            2. Moderate Noise
          </button>
          <button
            type="button"
            onClick={() => handlePreset('difficult')}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium border transition-colors cursor-pointer ${
              channel.presetId === 'difficult'
                ? 'border-red-500 bg-red-500/10 text-red-500 dark:text-red-400 font-semibold'
                : 'border-slate-200 dark:border-[#243044] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
            }`}
          >
            3. Weak Signal (Path Loss)
          </button>
        </div>

        {/* Simulation Lifecycle Controls */}
        <div className="flex items-center gap-1.5">
          {simulationState === 'running' ? (
            <button
              type="button"
              onClick={pauseSimulation}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 px-3 py-1.5 text-xs font-semibold text-amber-600 dark:text-amber-300 transition-colors cursor-pointer"
            >
              <Pause className="h-3.5 w-3.5" />
              <span>Pause</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={startSimulation}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>{simulationState === 'paused' ? 'Resume' : 'Start Simulation'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={resetSimulation}
            title="Reset playback cursor to t = 0 and return to Idle"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-[#253248] bg-slate-100 dark:bg-[#131B2E] hover:bg-slate-200 dark:hover:bg-[#1C2740] px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Left Controls (4 cols), Right Metrics, Canvas Scopes & Spectrum (8 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Interactive Parameters */}
        <div className="lg:col-span-4 xl:col-span-4 space-y-4">
          {/* 1. Signal Generator Panel */}
          <PanelCard className="p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  1. Message & Carrier
                </h2>
                <p className="text-[11px] font-mono text-slate-500">
                  Baseband m(t) limited to 3–5 kHz
                </p>
              </div>
              <StatusBadge tone="info" label={`fc/fm = ${carrierToMessageRatio.toFixed(1)}×`} />
            </div>

            {/* Waveform Selector */}
            <div>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300 block mb-1.5">
                Message Waveform
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {(['sine', 'square', 'triangle', 'sawtooth'] as WaveformType[]).map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => updateGenerator({ waveform: w })}
                    className={`rounded-md py-1.5 text-center text-xs font-medium capitalize transition-colors cursor-pointer ${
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

            {/* Message Frequency Slider */}
            <SliderControl
              label="Message Frequency fm"
              valueDisplay={`${fmKHz.toFixed(2)} kHz`}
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
                  'Frequency of the baseband information signal m(t) being transmitted. Higher fm widens both AM and FM transmission bandwidth.',
                formula: 'm(t) = Am · cos(2π fm t)',
                example: 'At fm = 4.0 kHz, one message cycle lasts Tm = 1 / 4000 = 0.25 ms.',
              }}
              onChange={(val) => updateGenerator({ fmHz: Math.round(val * 1000) })}
            />

            {/* Carrier Frequency */}
            <SliderControl
              label="Carrier Frequency fc"
              valueDisplay={`${fcKHz.toFixed(0)} kHz`}
              value={fcKHz}
              min={50}
              max={200}
              step={5}
              minLabel="50 kHz"
              maxLabel="200 kHz"
              help={{
                title: 'Carrier Frequency (fc)',
                description:
                  'High-frequency sinusoid whose amplitude (AM) or instantaneous frequency (FM) is modulated to carry the message across the channel.',
                formula: 'c(t) = Ac · cos(2π fc t)',
                example: 'At fc = 100 kHz, each carrier cycle lasts Tc = 10 μs (10 cycles in 100 μs).',
              }}
              onChange={(val) => updateGenerator({ fcHz: Math.round(val * 1000) })}
            />

            {/* Progressive Disclosure: Advanced Signal & Sampling Parameters */}
            <div className="pt-1 border-t border-slate-100 dark:border-[#1E293B]">
              <button
                type="button"
                onClick={() => setShowAdvancedSignal((v) => !v)}
                className="w-full flex items-center justify-between text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 py-1 cursor-pointer"
              >
                <span>Advanced Sampling & Amplitude Settings</span>
                {showAdvancedSignal ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>

              {showAdvancedSignal && (
                <div className="mt-2.5 space-y-3 rounded-lg bg-slate-50 dark:bg-[#0D1424] border border-slate-200/80 dark:border-[#1E293B] p-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <NumericField
                      label="Sampling Rate fs"
                      value={Math.round(generator.fsHz / 1000)}
                      unit="kHz"
                      min={200}
                      max={4000}
                      step={100}
                      help={{
                        title: 'Sampling Frequency (fs)',
                        description:
                          'Discrete-time sample rate used by the DSP engine. Must exceed 2·(fc + BW/2) to satisfy the Nyquist criterion without aliasing.',
                        formula: 'Nyquist limit = fs / 2',
                        example: 'At fs = 1,000 kHz (1 MHz) and fc = 100 kHz, there are 10 samples per carrier cycle.',
                      }}
                      onChange={(kHz) =>
                        updateGenerator({ fsHz: Math.max(200_000, Math.min(4_000_000, kHz * 1000)) })
                      }
                    />
                    <NumericField
                      label="Carrier Ratio fc / fm"
                      value={carrierToMessageRatio.toFixed(1)}
                      unit="×"
                      readOnly
                      help={{
                        title: 'Carrier-to-Message Ratio (fc / fm)',
                        description:
                          'Number of carrier oscillations per single message cycle. A ratio well above 10× ensures the carrier envelope is easy to separate from baseband audio.',
                        formula: 'Ratio = fc / fm',
                        example: '100 kHz / 4 kHz = 25 carrier cycles per message period.',
                      }}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <NumericField
                      label="Message Amp Am"
                      value={generator.amVolts}
                      unit="V"
                      min={0.2}
                      max={5.0}
                      step={0.1}
                      onChange={(v) => updateGenerator({ amVolts: Math.max(0.1, Math.min(5, v)) })}
                    />
                    <NumericField
                      label="Carrier Amp Ac"
                      value={generator.acVolts}
                      unit="V"
                      min={0.2}
                      max={5.0}
                      step={0.1}
                      onChange={(v) => updateGenerator({ acVolts: Math.max(0.1, Math.min(5, v)) })}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 pt-1">
                    <span>fs = {fsMHz.toFixed(2)} MHz · N = {generator.sampleCount}</span>
                    <span>{generated.validation.samplesPerCarrierCycle.toFixed(1)} samp/cycle</span>
                  </div>
                </div>
              )}
            </div>
          </PanelCard>

          {/* 2. Modulation Controls */}
          <PanelCard className="p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {isAM ? '2. AM Modulation Parameters' : '2. FM Modulation Parameters'}
                </h2>
                <p className="text-[11px] font-mono text-slate-500">
                  {isAM ? 'Envelope modulation depth & carrier mode' : 'Frequency swing & Carson bandwidth'}
                </p>
              </div>
              <StatusBadge
                tone={isAM ? (am.modulationIndex > 1.0 ? 'warning' : 'success') : 'success'}
                label={
                  isAM
                    ? am.modulationIndex > 1.0
                      ? 'Overmodulated'
                      : 'Nominal'
                    : `β = ${(fm.deviationHz / generator.fmHz).toFixed(2)}`
                }
              />
            </div>

            {isAM ? (
              <>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Carrier Scheme
                    </span>
                    <HelpTooltip
                      title="DSB-LC vs. DSB-SC"
                      description="DSB-LC transmits a large carrier so a simple diode envelope detector can recover the message. DSB-SC suppresses the carrier for 100% power efficiency, but requires a coherent product demodulator synchronized to fc."
                      formula="DSB-LC: Ac[1 + μ·m_n(t)]cos(2πfct) | DSB-SC: Ac·m_n(t)cos(2πfct)"
                    />
                  </div>
                  <SegmentedControl
                    options={[
                      { value: 'dsb-lc', label: 'DSB-LC (Large Carrier)' },
                      { value: 'dsb-sc', label: 'DSB-SC (Suppressed)' },
                    ]}
                    value={am.mode}
                    onChange={(val) => updateAM({ mode: val })}
                  />
                </div>

                <SliderControl
                  label="Modulation Index μ"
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
                      'Ratio of message-induced envelope swing to unmodulated carrier amplitude. Keeping μ ≤ 1 avoids phase reversals so a diode envelope detector works cleanly.',
                    formula: 'μ = (Vmax − Vmin) / (Vmax + Vmin)',
                    example: 'At Ac = 1 V and μ = 0.5, envelope swings between Vmin = 0.5 V and Vmax = 1.5 V.',
                  }}
                  onChange={(val) => updateAM({ modulationIndex: val })}
                />

                {am.modulationIndex > 1.0 && (
                  <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-600 dark:text-amber-300">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <div className="flex items-center gap-1 font-semibold">
                        <span>Overmodulation (μ &gt; 1.0)</span>
                        <HelpTooltip
                          title="Overmodulation Distortion"
                          description="When μ > 1 in DSB-LC, the term (1 + μ·m_n(t)) becomes negative, inverting the carrier phase. A simple diode envelope detector rectifies |1 + μ·m_n(t)| and folds the negative peaks upward, distorting the audio."
                        />
                      </div>
                      <span className="block mt-0.5 opacity-90">
                        Envelope crosses zero with carrier phase reversals; diode detection exhibits envelope folding.
                      </span>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <>
                <SliderControl
                  label="Frequency Deviation Δf"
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
                      'Maximum shift of the FM carrier frequency above and below fc caused by the peak message amplitude. Larger Δf improves post-detection SNR above threshold at the cost of wider bandwidth.',
                    formula: 'fi(t) = fc + Δf · m_norm(t)',
                    example: 'At fc = 100 kHz and Δf = 5 kHz, instantaneous frequency swings from 95 to 105 kHz.',
                  }}
                  onChange={(val) => updateFM({ deviationHz: Math.round(val * 1000) })}
                />

                <div className="grid grid-cols-2 gap-2 text-xs font-mono p-2.5 rounded-lg bg-slate-100 dark:bg-[#0D1424] border border-slate-200 dark:border-[#1E293B]">
                  <div>
                    <div className="flex items-center gap-1 text-slate-500">
                      <span>Mod Index β</span>
                      <HelpTooltip
                        title="FM Modulation Index (β)"
                        description="Ratio of peak frequency deviation to message frequency. β < 0.3 is narrowband FM (NBFM); β > 1 is wideband FM (WBFM), trading extra bandwidth for higher noise immunity."
                        formula="β = Δf / fm"
                        example="Δf = 5 kHz, fm = 4 kHz → β = 1.25."
                      />
                    </div>
                    <span className="font-semibold text-emerald-500 dark:text-emerald-400">
                      {(fm.deviationHz / generator.fmHz).toFixed(2)}
                    </span>
                  </div>
                  <div>
                    <div className="flex items-center gap-1 text-slate-500">
                      <span>Carson BW</span>
                      <HelpTooltip
                        title="Carson's Bandwidth Rule"
                        description="Practical approximation of the transmission bandwidth containing ~98% of an FM signal's power across its Bessel sidebands."
                        formula="BW ≈ 2(Δf + fm) = 2fm(β + 1)"
                        example="Δf = 5 kHz, fm = 4 kHz → BW ≈ 2(5 + 4) = 18 kHz."
                      />
                    </div>
                    <span className="font-semibold text-emerald-500 dark:text-emerald-400">
                      {(fmMod.carsonBandwidthHz / 1000).toFixed(1)} kHz
                    </span>
                  </div>
                </div>
              </>
            )}
          </PanelCard>

          {/* 3. Channel & Noise Model Panel */}
          <PanelCard className="p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-1.5">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    3. Channel & Noise Model
                  </h2>
                  <HelpTooltip
                    title="AWGN Channel Model"
                    description="Models signal path attenuation plus Additive White Gaussian Noise (AWGN)—zero-mean Gaussian thermal noise spread evenly across the Nyquist bandwidth fs/2."
                    formula="r(t) = α·s(t) + n(t),  α = 10^(A/20)"
                  />
                </div>
                <p className="text-[11px] font-mono text-slate-500">
                  Shared fixed noise floor vs. equal-SNR
                </p>
              </div>
              <StatusBadge
                tone={channel.awgnEnabled ? 'warning' : 'neutral'}
                label={channel.awgnEnabled ? `AWGN On · ${channel.snrDb} dB` : 'AWGN Off'}
              />
            </div>

            {/* Noise Model Selector */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Experimental Comparison Mode
                </span>
                <HelpTooltip
                  title="Equal-SNR vs. Weak-Signal Mode"
                  description="Equal-SNR scales noise to each attenuated signal so AM and FM are evaluated at identical measured received SNR. Weak-Signal fixes a single shared receiver thermal noise floor (referenced to common carrier power Ac²/2) so both AM and FM face identical absolute noise variance while path loss reduces received SNR."
                />
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => updateChannel({ noiseModel: 'equal-snr' })}
                  className={`rounded-md p-2 text-left text-xs transition-colors cursor-pointer border ${
                    !isWeakSignal
                      ? 'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-300 font-semibold'
                      : 'border-slate-200 dark:border-[#243044] text-slate-500 hover:text-slate-700 dark:hover:text-slate-200'
                  }`}
                >
                  <span className="font-bold block">Equal-SNR</span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">
                    Matches measured channel SNR for AM & FM
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => updateChannel({ noiseModel: 'weak-signal' })}
                  className={`rounded-md p-2 text-left text-xs transition-colors cursor-pointer border ${
                    isWeakSignal
                      ? 'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-300 font-semibold'
                      : 'border-slate-200 dark:border-[#243044] text-slate-500 hover:text-slate-700 dark:hover:text-slate-200'
                  }`}
                >
                  <span className="font-bold block">Weak-Signal</span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">
                    Shared fixed noise floor; loss lowers SNR
                  </span>
                </button>
              </div>
              <p className="text-[10.5px] leading-snug text-slate-500 dark:text-slate-400">
                {isWeakSignal
                  ? 'Shared receiver noise floor: identical absolute noise σ² applies to both AM & FM; path attenuation lowers received SNR directly.'
                  : 'Controlled SNR comparison: noise power adapts to attenuated signal power so AM and FM are tested at the same measured channel SNR.'}
              </p>
            </div>

            {/* Channel Attenuation & Noise Sliders */}
            <SliderControl
              label="Path Attenuation"
              valueDisplay={`${channel.attenuationDb.toFixed(0)} dB`}
              value={channel.attenuationDb}
              min={-30}
              max={0}
              step={1}
              minLabel="-30 dB (Weak)"
              maxLabel="0 dB (Direct)"
              help={{
                title: 'Path Attenuation (A)',
                description:
                  'Signal strength loss between transmitter and receiver in decibels. In Weak-Signal mode, every -6 dB halves signal voltage and lowers received SNR by 6 dB.',
                formula: 'α = 10^(A / 20),  P_rx = α² · P_tx',
                example: '-20 dB gives linear amplitude gain α = 0.10 (1% of transmitted power).',
              }}
              onChange={(val) => updateChannel({ attenuationDb: val })}
            />

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-1.5">
                <label
                  htmlFor="awgn-toggle"
                  className="text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  Additive Gaussian Noise (AWGN)
                </label>
                <HelpTooltip
                  title="Additive White Gaussian Noise (AWGN)"
                  description="Deterministic seeded Box-Muller Gaussian noise representing receiver thermal noise across the full Nyquist band (0 to fs/2)."
                  formula="n(t) ~ N(0, σ²),  SNR = 10·log10(P_sig / σ²)"
                />
              </div>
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
                help={{
                  title: 'Input Channel SNR',
                  description:
                    'Signal-to-Noise Ratio entering the receiver front-end before demodulation. In Weak-Signal mode, this sets the shared noise floor at 0 dB path loss; actual received SNR decreases with attenuation.',
                  formula: 'SNR_in (dB) = 10 · log10(P_rx / P_noise)',
                  example: '20 dB reference with -18 dB path loss yields ~2 dB measured received SNR.',
                }}
                onChange={(val) => updateChannel({ snrDb: val })}
              />
            )}
          </PanelCard>

          {/* 4. Receiver Settings */}
          <PanelCard className="p-4 space-y-3.5">
            <div className="flex items-center gap-1.5">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {isAM ? '4. AM Envelope Detector' : '4. FM Frequency Discriminator'}
              </h2>
              {isAM ? (
                <HelpTooltip
                  title="AM Envelope Detector"
                  description="Rectifies the IF-filtered AM signal and smooths carrier peaks with an RC peak-holding circuit to trace the message envelope. (DSB-SC automatically switches to a coherent product detector.)"
                />
              ) : (
                <HelpTooltip
                  title="FM Frequency Discriminator"
                  description="Passes the signal through an IF bandpass filter and amplitude limiter, then extracts instantaneous frequency via analytic Hilbert phase unwrapping and differentiation."
                  formula="Vd(t) = V0 + kd · (fi(t) − fc)"
                />
              )}
            </div>

            {isAM ? (
              <>
                <SliderControl
                  label="RC Time Constant τ"
                  valueDisplay={`${receiver.amTauUs.toFixed(1)} μs`}
                  value={receiver.amTauUs}
                  min={5}
                  max={100}
                  step={1}
                  minLabel="5 μs (RF ripple)"
                  maxLabel="100 μs (Diagonal clip)"
                  help={{
                    title: 'RC Time Constant (τ = R·C)',
                    description:
                      'Controls how fast the detector capacitor discharges between carrier peaks. Must satisfy Tc ≪ τ ≪ Tm: too small leaves carrier ripple; too large causes diagonal clipping on falling edges.',
                    formula: '1 / fc ≪ τ ≪ 1 / fm',
                    example: 'At fc = 100 kHz (Tc = 10 μs) and fm = 4 kHz (Tm = 250 μs), τ = 25 μs sits cleanly in range.',
                  }}
                  onChange={(val) => updateReceiver({ amTauUs: val })}
                />
                <SegmentedControl
                  options={[
                    { value: 'half-wave', label: 'Half-Wave' },
                    { value: 'full-wave', label: 'Full-Wave' },
                  ]}
                  value={receiver.rectifier}
                  onChange={(val) => updateReceiver({ rectifier: val })}
                />
              </>
            ) : (
              <>
                <SliderControl
                  label="Discriminator Slope kd"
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
                      'Conversion gain translating instantaneous frequency offset (fi − fc) in kHz into demodulated discriminator voltage.',
                    formula: 'ΔVd = kd · Δf',
                    example: 'At kd = 0.10 V/kHz and Δf = 5 kHz, voltage swings ±0.50 V around bias V0.',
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
                      'Hard-clips amplitude variations after AGC and IF filtering. Because FM stores information in phase/frequency rather than amplitude, clipping strips amplitude-borne noise without erasing the message.',
                  }}
                  onChange={(val) => updateReceiver({ fmLimiterVolts: val })}
                />
              </>
            )}
          </PanelCard>
        </div>

        {/* Right Column: Key Metrics, Synchronized Canvas Oscilloscopes & Spectrum */}
        <div className="lg:col-span-8 xl:col-span-8 space-y-4">
          {/* Key Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <MetricCard
              dotColor={!Number.isFinite(measuredSnrDb) || measuredSnrDb > 10 ? 'emerald' : 'amber'}
              label="MEASURED RX SNR"
              value={Number.isFinite(measuredSnrDb) ? `${measuredSnrDb.toFixed(1)}` : 'Clean'}
              unit={Number.isFinite(measuredSnrDb) ? 'dB' : ''}
              helper={
                isWeakSignal
                  ? `Shared noise floor · ${channel.attenuationDb} dB loss`
                  : 'Equal-SNR matched channel'
              }
              help={{
                title: 'Measured Input SNR vs. Output SNR',
                description:
                  'Measured RX SNR is the broadband signal-to-noise ratio entering the receiver. Output SNR is measured after IF filtering and demodulation—usually higher than RX SNR due to IF selectivity and (for FM above threshold) wideband FM gain.',
                formula: 'SNR_out = 10 · log10(P_m / MSE)',
              }}
            />
            <MetricCard
              dotColor={activeMetrics.outputSnrDb > 15 ? 'emerald' : activeMetrics.outputSnrDb > 8 ? 'amber' : 'red'}
              label="OUTPUT SNR"
              value={`${activeMetrics.outputSnrDb.toFixed(1)}`}
              unit="dB"
              helper={isAM ? 'After envelope detection' : 'After FM discriminator + LPF'}
              help={{
                title: 'Post-Demodulation Output SNR',
                description:
                  'Ratio of original message power to residual recovery error power MSE over the steady-state interior window.',
                formula: 'SNR_out (dB) = 10 · log10(E[m²] / MSE)',
              }}
            />
            <MetricCard
              dotColor={activeMetrics.nrmsePercent < 5 ? 'emerald' : activeMetrics.nrmsePercent < 15 ? 'amber' : 'red'}
              label="RECOVERY ERROR"
              value={`${activeMetrics.nrmsePercent.toFixed(1)}`}
              unit="%"
              helper={`NRMSE · RMSE ${activeMetrics.rmse.toFixed(3)} V`}
              help={{
                title: 'MSE, RMSE & NRMSE',
                description:
                  'MSE is mean squared error between m(t) and recovered m̂(t). RMSE is its square root in Volts. NRMSE normalizes RMSE by the peak-to-peak message swing to give a percentage error.',
                formula: 'NRMSE = (√MSE / (max m − min m)) × 100%',
                example: 'RMSE = 0.04 V on a 2 Vpp signal gives NRMSE = 2.0%.',
              }}
            />
            <MetricCard
              dotColor="blue"
              label={isAM ? 'TRANSMIT EFFICIENCY' : 'CARSON BANDWIDTH'}
              value={
                isAM
                  ? `${amMod.efficiencyPercent.toFixed(1)}`
                  : `${(fmMod.carsonBandwidthHz / 1000).toFixed(1)}`
              }
              unit={isAM ? '%' : 'kHz'}
              helper={isAM ? 'η = μ² / (2 + μ²) (sine)' : 'BW ≈ 2(Δf + fm)'}
            />
          </div>

          {/* Scientific FM Threshold Status Card (Theoretical Reference vs. Measured Recovery) */}
          {!isAM && (
            <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#111827] p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
                  {fmDegradation.tone === 'success' ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  ) : fmDegradation.tone === 'warning' ? (
                    <Info className="h-4 w-4 text-amber-500 shrink-0" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-red-500 shrink-0" />
                  )}
                  <span>FM Threshold Analysis: Theoretical Benchmark vs. Measured Recovery</span>
                  <HelpTooltip
                    title="FM Threshold Effect"
                    description="In FM receivers, severe click noise occurs when in-band IF noise exceeds the carrier often enough to cause 2π phase slips. Textbooks quote ~10 dB IF SNR as a benchmark, but the actual onset depends on IF bandpass width, receiver limiter/discriminator design, and noise bandwidth."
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
                    label={`Measured: ${fmDegradation.label}`}
                  />
                </div>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <strong>Measured channel SNR:</strong>{' '}
                <span className="font-mono">
                  {Number.isFinite(measuredSnrDb) ? `${measuredSnrDb.toFixed(1)} dB` : 'Clean (no AWGN)'}
                </span>{' '}
                (theoretical textbook reference ~10.0 dB; receiver IF filter span{' '}
                <span className="font-mono">{(fmDemod.ifBandwidthHz / 1000).toFixed(1)} kHz</span>).{' '}
                {fmDegradation.summary}{' '}
                <span className="text-slate-500 dark:text-slate-400">
                  Note: Actual threshold onset depends on IF bandwidth, receiver implementation, and noise conditions rather than a fixed input-SNR cutoff.
                </span>
              </p>
            </div>
          )}

          {/* 1. Transmitted Modulated Waveform — 100 us RF Carrier Scale */}
          <OscilloscopeCanvas
            title={
              isAM
                ? 'Transmitted AM Carrier Waveform — sAM(t) (RF Zoom)'
                : 'Transmitted FM Carrier Waveform — sFM(t) (RF Zoom)'
            }
            subtitle={
              isAM
                ? `100 μs RF window (${(fcKHz * 0.1).toFixed(0)} carrier cycles) · Ac = ${generator.acVolts.toFixed(1)} V · μ = ${am.modulationIndex.toFixed(2)} · fc = ${fcKHz.toFixed(0)} kHz`
                : `100 μs RF window (${(fcKHz * 0.1).toFixed(0)} carrier cycles) · Ac = ${generator.acVolts.toFixed(1)} V · Δf = ${(fm.deviationHz / 1000).toFixed(1)} kHz · fc = ${fcKHz.toFixed(0)} kHz`
            }
            timeSec={generated.time}
            traces={transmittedTraces}
            windowDurationSec={carrierWindowSec}
            syncReferenceWindowSec={basebandWindowSec}
            timeUnit="us"
            height={200}
            playback={playbackController}
            theme={theme}
          />

          {/* 2. Recovered Message vs. Original Message — 1.2 ms Baseband Scale */}
          <OscilloscopeCanvas
            title="Recovered Message vs. Original Message"
            subtitle={`1.2 ms baseband window · Original m(t) vs. Demodulated m̂(t) · Output SNR ${activeMetrics.outputSnrDb.toFixed(1)} dB · NRMSE ${activeMetrics.nrmsePercent.toFixed(1)}%`}
            timeSec={generated.time}
            traces={recoveredTraces}
            windowDurationSec={basebandWindowSec}
            syncReferenceWindowSec={basebandWindowSec}
            timeUnit="ms"
            height={196}
            playback={playbackController}
            theme={theme}
          />

          {/* 3. Original Message Reference — 1.2 ms Baseband Scale */}
          <OscilloscopeCanvas
            title="Original Message Signal — m(t)"
            subtitle={`1.2 ms baseband window · ${generator.waveform.toUpperCase()} · fm = ${fmKHz.toFixed(2)} kHz · Am = ${generator.amVolts.toFixed(1)} V`}
            timeSec={generated.time}
            traces={messageTraces}
            windowDurationSec={basebandWindowSec}
            syncReferenceWindowSec={basebandWindowSec}
            timeUnit="ms"
            height={162}
            playback={playbackController}
            theme={theme}
          />

          {/* 4. Transmitted Spectrum (Recharts Static Analytical Plot) */}
          <SpectrumChart
            title={isAM ? 'Transmitted AM Spectrum |SAM(f)|' : 'Transmitted FM Spectrum |SFM(f)|'}
            subtitle={`Centered at fc = ${fcKHz.toFixed(0)} kHz · FFT Size = ${analysis.fftSize}`}
            badgeLabel={
              isAM
                ? `BW = 2fm = ${(amMod.bandwidthHz / 1000).toFixed(1)} kHz`
                : `Carson BW = ${(fmMod.carsonBandwidthHz / 1000).toFixed(1)} kHz`
            }
            badgeTone={isAM ? 'warning' : 'success'}
            barColor={isAM ? '#3B82F6' : '#10B981'}
            data={spectrumChartData}
            scale={analysis.scale}
            caption={
              isAM
                ? 'Standard AM exhibits carrier impulse with upper and lower sidebands at fc ± fm.'
                : 'FM spectrum spreads across multiple Bessel sidebands satisfying Carson bandwidth rule.'
            }
            height={200}
          />
        </div>
      </div>
    </div>
  );
}