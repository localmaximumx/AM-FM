import React from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Waves,
} from 'lucide-react';
import { useSimulation } from '../hooks/useSimulation';
import { SignalChart } from '../components/charts/SignalChart';
import { SpectrumChart } from '../components/charts/SpectrumChart';
import {
  MetricCard,
  NumericField,
  PanelCard,
  SegmentedControl,
  SliderControl,
  StatusBadge,
} from '../components/common/UIPrimitives';
import {
  buildProgressiveTimeSeriesWindow,
  formatNumber,
} from '../utils/chartData';
import { ChannelPresetId, WaveformType } from '../types/simulation';

export function SimulationLab() {
  const {
    config,
    simulation,
    simulationState,
    startSimulation,
    pauseSimulation,
    resetSimulation,
    progress,
    activeLabTech,
    setActiveLabTech,
    updateGenerator,
    updateAM,
    updateFM,
    updateChannel,
    updateReceiver,
    loadPreset,
  } = useSimulation();

  const { generator, am, fm, channel, receiver, analysis } = config;
  const { generated, amMod, fmMod, amDemod, fmDemod, amMetrics, fmMetrics, amSpectrum, fmSpectrum } = simulation;

  const isAM = activeLabTech === 'am';
  const activeMod = isAM ? amMod : fmMod;
  const activeDemod = isAM ? amDemod : fmDemod;
  const activeMetrics = isAM ? amMetrics : fmMetrics;
  const activeChannelPath = isAM ? simulation.channel.am : simulation.channel.fm;
  const activeSpectrum = isAM ? amSpectrum : fmSpectrum;

  // Window duration: display ~1.2 ms (approx 5 complete cycles of 4 kHz message)
  const windowDurationSec = 0.0012;
  const displayProgress = simulationState === 'idle' ? 1.0 : progress;

  // Real sample time series from the DSP engine
  const messageData = React.useMemo(() => {
    return buildProgressiveTimeSeriesWindow(
      generated.time,
      { m: generated.message },
      windowDurationSec,
      displayProgress,
      'ms',
      400
    );
  }, [generated.time, generated.message, displayProgress]);

  const transmittedData = React.useMemo(() => {
    return buildProgressiveTimeSeriesWindow(
      generated.time,
      isAM
        ? {
            s: amMod.modulated,
            envPos: amMod.upperEnvelope,
            envNeg: amMod.lowerEnvelope,
          }
        : {
            s: fmMod.modulated,
          },
      windowDurationSec,
      displayProgress,
      'ms',
      600
    );
  }, [generated.time, isAM, amMod, fmMod, displayProgress]);

  const recoveredData = React.useMemo(() => {
    return buildProgressiveTimeSeriesWindow(
      generated.time,
      {
        orig: generated.message,
        rec: activeMetrics.alignedRecovered,
      },
      windowDurationSec,
      displayProgress,
      'ms',
      400
    );
  }, [generated.time, generated.message, activeMetrics.alignedRecovered, displayProgress]);

  // Spectrum data points (window around fc +/- 35 kHz)
  const spectrumChartData = React.useMemo(() => {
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

  // Handle Preset selection
  const handlePreset = (presetId: Exclude<ChannelPresetId, 'custom'>) => {
    loadPreset(presetId);
  };

  const fmKHz = generator.fmHz / 1000;
  const fcKHz = generator.fcHz / 1000;
  const measuredSnrDb = activeChannelPath.actualSnrDb;
  const isWeakSignal = channel.noiseModel === 'weak-signal';

  return (
    <div className="space-y-5">
      {/* Top Controls Toolbar: Lifecycle, Technology Toggle, and Presets */}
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
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider hidden md:inline">
            Presets:
          </span>
          <button
            type="button"
            onClick={() => handlePreset('ideal')}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium border transition-colors cursor-pointer ${
              channel.presetId === 'ideal'
                ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400 font-semibold'
                : 'border-slate-200 dark:border-[#243044] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
            }`}
          >
            Clean (Ideal)
          </button>
          <button
            type="button"
            onClick={() => handlePreset('moderate')}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium border transition-colors cursor-pointer ${
              channel.presetId === 'moderate'
                ? 'border-amber-500 bg-amber-500/10 text-amber-400 font-semibold'
                : 'border-slate-200 dark:border-[#243044] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
            }`}
          >
            Moderate Noise
          </button>
          <button
            type="button"
            onClick={() => handlePreset('difficult')}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium border transition-colors cursor-pointer ${
              channel.presetId === 'difficult'
                ? 'border-red-500 bg-red-500/10 text-red-400 font-semibold'
                : 'border-slate-200 dark:border-[#243044] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
            }`}
          >
            Weak Signal (Path Loss)
          </button>
        </div>

        {/* Real Simulation Lifecycle Controls */}
        <div className="flex items-center gap-1.5">
          {simulationState === 'running' ? (
            <button
              type="button"
              onClick={pauseSimulation}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 px-3 py-1.5 text-xs font-semibold text-amber-300 transition-colors cursor-pointer"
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
            title="Reset simulation playback"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-[#253248] bg-slate-100 dark:bg-[#131B2E] hover:bg-slate-200 dark:hover:bg-[#1C2740] px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Left Controls (3 cols), Right Visuals & Waveforms (9 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Interactive Parameters */}
        <div className="lg:col-span-4 xl:col-span-4 space-y-4">
          {/* Signal Generator Panel */}
          <PanelCard className="p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  1. Message & Carrier
                </h2>
                <p className="text-[11px] font-mono text-slate-500">
                  Assignment specification: fm limited to 3–5 kHz
                </p>
              </div>
              <StatusBadge tone="info" label={`${fmKHz.toFixed(1)} kHz`} />
            </div>

            {/* Waveform Selector */}
            <div>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300 block mb-1.5">
                Waveform Type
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

            {/* Message Frequency Slider: 3 to 5 kHz strictly */}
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
              onChange={(val) => updateGenerator({ fcHz: Math.round(val * 1000) })}
            />
          </PanelCard>

          {/* Modulation Controls */}
          <PanelCard className="p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {isAM ? '2. AM Modulation Parameters' : '2. FM Modulation Parameters'}
                </h2>
                <p className="text-[11px] font-mono text-slate-500">
                  {isAM ? 'Standard DSB envelope control' : 'Angle modulation index & swing'}
                </p>
              </div>
              <StatusBadge
                tone={isAM ? (am.modulationIndex > 1.0 ? 'warning' : 'success') : 'success'}
                label={isAM ? (am.modulationIndex > 1.0 ? 'Overmodulated' : 'Nominal') : `β = ${(fm.deviationHz / generator.fmHz).toFixed(2)}`}
              />
            </div>

            {isAM ? (
              <>
                <SegmentedControl
                  options={[
                    { value: 'dsb-lc', label: 'DSB-LC (Large Carrier)' },
                    { value: 'dsb-sc', label: 'DSB-SC (Suppressed)' },
                  ]}
                  value={am.mode}
                  onChange={(val) => updateAM({ mode: val })}
                />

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
                  onChange={(val) => updateAM({ modulationIndex: val })}
                />

                {am.modulationIndex > 1.0 && (
                  <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-300">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>
                      Envelope folding distortion: carrier phase reversals occur at envelope zero-crossings.
                    </span>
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
                  onChange={(val) => updateFM({ deviationHz: Math.round(val * 1000) })}
                />

                <div className="grid grid-cols-2 gap-2 text-xs font-mono p-2.5 rounded-lg bg-slate-100 dark:bg-[#0D1424] border border-slate-200 dark:border-[#1E293B]">
                  <div>
                    <span className="text-slate-500 block">Mod Index β:</span>
                    <span className="font-semibold text-emerald-400">
                      {(fm.deviationHz / generator.fmHz).toFixed(2)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Carson BW:</span>
                    <span className="font-semibold text-emerald-400">
                      {(fmMod.carsonBandwidthHz / 1000).toFixed(1)} kHz
                    </span>
                  </div>
                </div>
              </>
            )}
          </PanelCard>

          {/* Channel & Noise Model Panel */}
          <PanelCard className="p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  3. Channel & Noise Model
                </h2>
                <p className="text-[11px] font-mono text-slate-500">
                  Fixed noise floor vs. equal-SNR testing
                </p>
              </div>
              <StatusBadge
                tone={channel.awgnEnabled ? 'warning' : 'neutral'}
                label={channel.awgnEnabled ? `AWGN On · ${channel.snrDb} dB` : 'AWGN Off'}
              />
            </div>

            {/* Noise Model Selector */}
            <div>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300 block mb-1.5">
                Channel Noise Mode
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => updateChannel({ noiseModel: 'weak-signal' })}
                  className={`rounded-md p-2 text-left text-xs transition-colors cursor-pointer border ${
                    isWeakSignal
                      ? 'border-blue-500 bg-blue-500/10 text-blue-300 font-semibold'
                      : 'border-slate-200 dark:border-[#243044] text-slate-500 hover:text-slate-200'
                  }`}
                >
                  <span className="font-bold block">Weak-Signal</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">
                    Fixed noise floor; attenuation reduces received SNR
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => updateChannel({ noiseModel: 'equal-snr' })}
                  className={`rounded-md p-2 text-left text-xs transition-colors cursor-pointer border ${
                    !isWeakSignal
                      ? 'border-blue-500 bg-blue-500/10 text-blue-300 font-semibold'
                      : 'border-slate-200 dark:border-[#243044] text-slate-500 hover:text-slate-200'
                  }`}
                >
                  <span className="font-bold block">Equal-SNR</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">
                    Locks AM & FM to identical measured channel SNR
                  </span>
                </button>
              </div>
            </div>

            {/* Channel Attenuation & Noise Sliders */}
            <SliderControl
              label="Channel Attenuation (Path Loss)"
              valueDisplay={`${channel.attenuationDb.toFixed(0)} dB`}
              value={channel.attenuationDb}
              min={-30}
              max={0}
              step={1}
              minLabel="-30 dB (Weak)"
              maxLabel="0 dB (Direct)"
              onChange={(val) => updateChannel({ attenuationDb: val })}
            />

            <div className="flex items-center justify-between pt-1">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Additive Gaussian Noise (AWGN)
              </label>
              <input
                type="checkbox"
                checked={channel.awgnEnabled}
                onChange={(e) => updateChannel({ awgnEnabled: e.target.checked })}
                className="h-4 w-4 rounded accent-blue-600 cursor-pointer"
              />
            </div>

            {channel.awgnEnabled && (
              <SliderControl
                label={isWeakSignal ? 'Reference Channel SNR (at 0 dB loss)' : 'Target Channel SNR'}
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
          </PanelCard>

          {/* Receiver Settings */}
          <PanelCard className="p-4 space-y-3.5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {isAM ? '4. AM Diode Envelope Detector' : '4. FM Frequency Discriminator'}
            </h2>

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
                  onChange={(val) => updateReceiver({ fmSlopeKdVPerKhz: val })}
                />
                <SliderControl
                  label="Hard Limiter Voltage"
                  valueDisplay={`${receiver.fmLimiterVolts.toFixed(2)} V`}
                  value={receiver.fmLimiterVolts}
                  min={0.5}
                  max={2.0}
                  step={0.1}
                  minLabel="0.5 V"
                  maxLabel="2.0 V"
                  onChange={(val) => updateReceiver({ fmLimiterVolts: val })}
                />
              </>
            )}
          </PanelCard>
        </div>

        {/* Right Column: Key Metrics, Visually Prominent Waveforms & Spectrum */}
        <div className="lg:col-span-8 xl:col-span-8 space-y-5">
          {/* Key Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <MetricCard
              dotColor={measuredSnrDb > 10 ? 'emerald' : 'amber'}
              label="MEASURED RX SNR"
              value={Number.isFinite(measuredSnrDb) ? `${measuredSnrDb.toFixed(1)}` : 'Clean'}
              unit={Number.isFinite(measuredSnrDb) ? 'dB' : ''}
              helper={
                isWeakSignal
                  ? `Fixed noise floor · ${channel.attenuationDb} dB loss`
                  : 'Equal-SNR matched channel'
              }
            />
            <MetricCard
              dotColor={activeMetrics.outputSnrDb > 15 ? 'emerald' : 'red'}
              label="OUTPUT SNR"
              value={`${activeMetrics.outputSnrDb.toFixed(1)}`}
              unit="dB"
              helper={isAM ? 'After envelope detection' : 'After FM discriminator + LPF'}
            />
            <MetricCard
              dotColor={activeMetrics.nrmsePercent < 10 ? 'emerald' : 'amber'}
              label="RECOVERY ERROR"
              value={`${activeMetrics.nrmsePercent.toFixed(1)}`}
              unit="%"
              helper={`NRMSE · MSE: ${activeMetrics.mse.toFixed(4)}`}
            />
            <MetricCard
              dotColor="blue"
              label={isAM ? 'TRANSMIT EFFICIENCY' : 'CARSON BANDWIDTH'}
              value={isAM ? `${amMod.efficiencyPercent.toFixed(1)}` : `${(fmMod.carsonBandwidthHz / 1000).toFixed(1)}`}
              unit={isAM ? '%' : 'kHz'}
              helper={isAM ? 'η = μ² / (2 + μ²)' : 'BW ≈ 2(Δf + fm)'}
            />
          </div>

          {/* FM Threshold Alert if below 10 dB */}
          {!isAM && (
            <div
              className={`flex items-center justify-between rounded-xl border p-3 text-xs ${
                fmDemod.isAboveThreshold
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-red-500/30 bg-red-500/10 text-red-300'
              }`}
            >
              <div className="flex items-center gap-2">
                {fmDemod.isAboveThreshold ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-red-400 shrink-0" />
                )}
                <span>
                  <strong>FM Threshold Benchmark:</strong> Theoretical click threshold is ~10.0 dB.
                  Current measured channel SNR is{' '}
                  <strong>{Number.isFinite(measuredSnrDb) ? `${measuredSnrDb.toFixed(1)} dB` : 'Clean'}</strong>.
                  {!fmDemod.isAboveThreshold &&
                    ' Below threshold, discriminator phase slips induce sharp output click noise.'}
                </span>
              </div>
              <StatusBadge
                tone={fmDemod.isAboveThreshold ? 'success' : 'danger'}
                label={fmDemod.isAboveThreshold ? 'Above Threshold' : 'Threshold Collapse'}
              />
            </div>
          )}

          {/* 1. Transmitted Modulated Waveform */}
          <SignalChart
            title={isAM ? 'Transmitted AM Waveform — sAM(t)' : 'Transmitted FM Waveform — sFM(t)'}
            subtitle={
              isAM
                ? `Ac = ${generator.acVolts.toFixed(1)} V · μ = ${am.modulationIndex.toFixed(2)} · fc = ${fcKHz.toFixed(0)} kHz`
                : `Ac = ${generator.acVolts.toFixed(1)} V · Δf = ${(fm.deviationHz / 1000).toFixed(1)} kHz · fc = ${fcKHz.toFixed(0)} kHz`
            }
            data={transmittedData}
            series={
              isAM
                ? [
                    { key: 's', label: 'sAM(t)', color: '#3B82F6', strokeWidth: 1.5 },
                    { key: 'envPos', label: '+Envelope', color: '#F59E0B', strokeWidth: 1.2, dashed: true },
                    { key: 'envNeg', label: '-Envelope', color: '#F59E0B', strokeWidth: 1.2, dashed: true },
                  ]
                : [
                    { key: 's', label: 'sFM(t)', color: '#10B981', strokeWidth: 1.5 },
                  ]
            }
            height={200}
          />

          {/* 2. Message Signal vs Recovered Signal */}
          <SignalChart
            title="Recovered Message vs. Transmitted Message"
            subtitle={`Original m(t) vs Demodulated m̂(t) · ${activeMetrics.nrmsePercent.toFixed(1)}% error`}
            data={recoveredData}
            series={[
              { key: 'orig', label: 'Original m(t)', color: '#94A3B8', strokeWidth: 1.5, dashed: true },
              { key: 'rec', label: 'Recovered m̂(t)', color: isAM ? '#38BDF8' : '#34D399', strokeWidth: 2 },
            ]}
            height={200}
          />

          {/* 3. Original Message Reference */}
          <SignalChart
            title="Original Message Signal — m(t)"
            subtitle={`${generator.waveform.toUpperCase()} wave · fm = ${fmKHz.toFixed(2)} kHz · Am = ${generator.amVolts.toFixed(1)} V`}
            data={messageData}
            series={[{ key: 'm', label: 'm(t)', color: '#F59E0B', strokeWidth: 2 }]}
            height={160}
          />

          {/* 4. Transmitted Spectrum */}
          <SpectrumChart
            title={isAM ? 'Transmitted AM Spectrum |SAM(f)|' : 'Transmitted FM Spectrum |SFM(f)|'}
            subtitle={`Centered at fc = ${fcKHz.toFixed(0)} kHz · FFT Size = ${analysis.fftSize}`}
            badgeLabel={isAM ? `BW = 2fm = ${(amMod.bandwidthHz / 1000).toFixed(1)} kHz` : `Carson BW = ${(fmMod.carsonBandwidthHz / 1000).toFixed(1)} kHz`}
            badgeTone={isAM ? 'warning' : 'success'}
            barColor={isAM ? '#3B82F6' : '#10B981'}
            data={spectrumChartData}
            scale={analysis.scale}
            caption={
              isAM
                ? 'Standard AM exhibits carrier impulse with upper and lower sidebands at fc ± fm.'
                : 'FM spectrum spreads across multiple sidebands satisfying Carson bandwidth rule.'
            }
            height={200}
          />
        </div>
      </div>
    </div>
  );
}