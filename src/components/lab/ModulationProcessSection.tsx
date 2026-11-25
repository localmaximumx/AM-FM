import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Layers,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { useSimulation } from '../../hooks/useSimulation';
import { computeOneSidedSpectrum } from '../../simulation/fft';
import { ChannelPresetId, ModulationProcessStep } from '../../types/simulation';
import { OscilloscopeCanvas } from '../charts/OscilloscopeCanvas';
import { SpectrumChart } from '../charts/SpectrumChart';
import { PanelCard } from '../common/UIPrimitives';
import {
  DerivationStepCard,
  MathTerm,
  StagePedagogicalShell,
} from './MathStagePrimitives';

const PIPELINE_STAGES: {
  step: ModulationProcessStep;
  shortTitle: string;
  subLabel: string;
}[] = [
  { step: 1, shortTitle: 'Message', subLabel: 'm(t)' },
  { step: 2, shortTitle: 'Carrier', subLabel: 'c(t)' },
  { step: 3, shortTitle: 'Modulation Math', subLabel: 'Derive' },
  { step: 4, shortTitle: 'Modulated Output', subLabel: 's(t)' },
  { step: 5, shortTitle: 'Channel Effects', subLabel: 'r(t)' },
  { step: 6, shortTitle: 'Receiver & Demod', subLabel: 'Process' },
  { step: 7, shortTitle: 'Recovered Output', subLabel: 'm̂(t)' },
  { step: 8, shortTitle: 'Final Comparison', subLabel: 'm vs m̂' },
];

function extractSpectrumSlice(
  signal: Float64Array,
  fsHz: number,
  fftSize: number,
  windowType: 'rectangular' | 'hann' | 'hamming' | 'blackman',
  scale: 'linear' | 'dbv',
  minKHz: number,
  maxKHz: number
) {
  const spec = computeOneSidedSpectrum(signal, fsHz, fftSize, windowType, scale);
  const rows: { freqKHz: number; mag: number }[] = [];
  for (let i = 0; i < spec.freqsKHz.length; i++) {
    const f = spec.freqsKHz[i];
    if (f >= minKHz && f <= maxKHz) {
      rows.push({
        freqKHz: Number(f.toFixed(1)),
        mag: Number(spec.magnitudes[i].toFixed(4)),
      });
    }
  }
  return rows;
}

export function ModulationProcessSection() {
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
    updateAM,
    updateFM,
    updateReceiver,
    loadPreset,
  } = useSimulation();

  const [activeStep, setActiveStep] = useState<ModulationProcessStep>(1);
  const [showAllStages, setShowAllStages] = useState(false);
  const [rfZoomWindow, setRfZoomWindow] = useState<'100us' | '500us'>('500us');
  const [fmStage6View, setFmStage6View] = useState<'vd' | 'fi'>('vd');

  const isAM = activeLabTech === 'am';
  const { generator, am, fm, channel, receiver, analysis } = config;
  const {
    generated,
    amMod,
    fmMod,
    channel: chOut,
    amDemod,
    fmDemod,
    amMetrics,
    fmMetrics,
  } = simulation;

  const activeChannelPath = isAM ? chOut.am : chOut.fm;
  const activeMetrics = isAM ? amMetrics : fmMetrics;

  const fmKHz = generator.fmHz / 1000;
  const fcKHz = generator.fcHz / 1000;
  const ka = amMod.sensitivityPerV;
  const kfKhzPerV = fmMod.sensitivityHzPerV / 1000;
  const devKHz = fmMod.deviationHz / 1000;
  const tcUs = 1e6 / generator.fcHz;
  const tmUs = 1e6 / generator.fmHz;
  const isSine = generator.waveform === 'sine';

  // Windows aligned cleanly across stages
  const basebandWindowSec = 0.0012; // 1.2 ms (~4.8 cycles at 4 kHz)
  const carrierWindowSec = 0.0001; // 100 us (10 cycles at 100 kHz)
  const rfStageWindowSec = rfZoomWindow === '100us' ? 0.0001 : 0.0005;

  // Spectra for Stages 1, 2, 4, 7
  const messageSpectrumData = useMemo(
    () =>
      extractSpectrumSlice(
        generated.message,
        generator.fsHz,
        analysis.fftSize,
        analysis.window,
        analysis.scale,
        0,
        Math.max(15, fmKHz * 4)
      ),
    [generated.message, generator.fsHz, analysis.fftSize, analysis.window, analysis.scale, fmKHz]
  );

  const carrierSpectrumData = useMemo(
    () =>
      extractSpectrumSlice(
        generated.carrier,
        generator.fsHz,
        analysis.fftSize,
        analysis.window,
        analysis.scale,
        Math.max(0, fcKHz - 20),
        fcKHz + 20
      ),
    [generated.carrier, generator.fsHz, analysis.fftSize, analysis.window, analysis.scale, fcKHz]
  );

  const modulatedSpectrumData = useMemo(() => {
    const sig = isAM ? amMod.modulated : fmMod.modulated;
    const spanKHz = isAM ? 20 : Math.max(25, devKHz * 2 + fmKHz * 3);
    return extractSpectrumSlice(
      sig,
      generator.fsHz,
      analysis.fftSize,
      analysis.window,
      analysis.scale,
      Math.max(0, fcKHz - spanKHz),
      fcKHz + spanKHz
    );
  }, [
    isAM,
    amMod.modulated,
    fmMod.modulated,
    generator.fsHz,
    analysis.fftSize,
    analysis.window,
    analysis.scale,
    fcKHz,
    devKHz,
    fmKHz,
  ]);

  const recoveredSpectrumData = useMemo(
    () =>
      extractSpectrumSlice(
        activeMetrics.alignedRecovered,
        generator.fsHz,
        analysis.fftSize,
        analysis.window,
        analysis.scale,
        0,
        Math.max(15, fmKHz * 4)
      ),
    [
      activeMetrics.alignedRecovered,
      generator.fsHz,
      analysis.fftSize,
      analysis.window,
      analysis.scale,
      fmKHz,
    ]
  );

  // Instantaneous frequency converted Hz -> kHz for plotting
  const instantaneousFreqKHz = useMemo(() => {
    const out = new Float64Array(fmMod.instantaneousFreqHz.length);
    for (let i = 0; i < out.length; i++) {
      out[i] = fmMod.instantaneousFreqHz[i] / 1000;
    }
    return out;
  }, [fmMod.instantaneousFreqHz]);

  const demodInstFreqKHz = useMemo(() => {
    const out = new Float64Array(fmDemod.instantaneousFreqHz.length);
    for (let i = 0; i < out.length; i++) {
      out[i] = fmDemod.instantaneousFreqHz[i] / 1000;
    }
    return out;
  }, [fmDemod.instantaneousFreqHz]);

  const fiBounds = useMemo<[number, number]>(() => {
    const pad = Math.max(2, Math.ceil(devKHz * 1.45));
    return [fcKHz - pad, fcKHz + pad];
  }, [fcKHz, devKHz]);

  const amCtrlBounds = useMemo<[number, number]>(() => {
    if (am.mode === 'dsb-sc') return [-1.5, 1.5];
    const maxV = Math.max(2.0, Math.ceil((1 + am.modulationIndex + 0.35) * 2) / 2);
    const minV =
      am.modulationIndex > 1
        ? -Math.max(0.75, Math.ceil((am.modulationIndex - 0.65) * 2) / 2)
        : -0.25;
    return [minV, maxV];
  }, [am.mode, am.modulationIndex]);

  // Consistent color-coded waveform traces across all 8 stages
  const messageTraces = useMemo(
    () => [{ key: 'm', label: 'm(t)', data: generated.message, color: '#F59E0B', lineWidth: 2 }],
    [generated.message]
  );

  const carrierTraces = useMemo(
    () => [{ key: 'c', label: 'c(t)', data: generated.carrier, color: '#06B6D4', lineWidth: 1.7 }],
    [generated.carrier]
  );

  const amControlTraces = useMemo(
    () => [
      {
        key: 'ctrl',
        label: am.mode === 'dsb-sc' ? 'm_norm(t)' : '1 + ka·m(t)',
        data: amMod.amplitudeControl,
        color: am.modulationIndex > 1 && am.mode === 'dsb-lc' ? '#EF4444' : '#8B5CF6',
        lineWidth: 2,
      },
      {
        key: 'm',
        label: 'm(t) [V]',
        data: generated.message,
        color: '#F59E0B',
        lineWidth: 1.35,
        dashed: true,
      },
    ],
    [am.mode, am.modulationIndex, amMod.amplitudeControl, generated.message]
  );

  const fmInstFreqTraces = useMemo(
    () => [
      {
        key: 'fi',
        label: 'fi(t) [kHz]',
        data: instantaneousFreqKHz,
        color: '#10B981',
        lineWidth: 2,
      },
    ],
    [instantaneousFreqKHz]
  );

  const fmPhaseTraces = useMemo(
    () => [
      {
        key: 'phi',
        label: 'φ(t) = 2πkf∫m dτ',
        data: fmMod.phaseDeviationRad,
        color: '#8B5CF6',
        lineWidth: 1.9,
      },
    ],
    [fmMod.phaseDeviationRad]
  );

  const modulatedOutputTraces = useMemo(
    () =>
      isAM
        ? [
            {
              key: 'sam',
              label: 'sAM(t)',
              data: amMod.modulated,
              color: '#3B82F6',
              lineWidth: 1.5,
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
              key: 'sfm',
              label: 'sFM(t)',
              data: fmMod.modulated,
              color: '#10B981',
              lineWidth: 1.7,
            },
          ],
    [isAM, amMod.modulated, amMod.upperEnvelope, amMod.lowerEnvelope, fmMod.modulated]
  );

  const channelTraces = useMemo(
    () => [
      {
        key: 'rx',
        label: isAM ? 'rAM(t)' : 'rFM(t)',
        data: activeChannelPath.received,
        color: '#EF4444',
        lineWidth: 1.45,
      },
      {
        key: 'att',
        label: 'g·s(t) (noiseless)',
        data: activeChannelPath.attenuated,
        color: isAM ? '#3B82F6' : '#10B981',
        lineWidth: 1.35,
        dashed: true,
      },
    ],
    [isAM, activeChannelPath.received, activeChannelPath.attenuated]
  );

  const noiseTraces = useMemo(
    () => [
      {
        key: 'noise',
        label: 'n(t) [AWGN]',
        data: activeChannelPath.noise,
        color: '#F97316',
        lineWidth: 1.3,
      },
    ],
    [activeChannelPath.noise]
  );

  const amDemodIntermediateTraces = useMemo(
    () =>
      am.mode === 'dsb-sc'
        ? [
            {
              key: 'mixed',
              label: 'rIF(t)·2cos(2πfct)',
              data: amDemod.rectified,
              color: '#6366F1',
              lineWidth: 1.25,
            },
            {
              key: 'lpf',
              label: 'LPF Output',
              data: amDemod.detectedEnvelope,
              color: '#14B8A6',
              lineWidth: 2,
            },
          ]
        : [
            {
              key: 'rect',
              label: receiver.rectifier === 'full-wave' ? '|rIF(t)|' : 'max(0, rIF(t))',
              data: amDemod.rectified,
              color: '#6366F1',
              lineWidth: 1.2,
            },
            {
              key: 'env',
              label: 'RC Envelope v_env(t)',
              data: amDemod.detectedEnvelope,
              color: '#14B8A6',
              lineWidth: 2.1,
            },
          ],
    [am.mode, receiver.rectifier, amDemod.rectified, amDemod.detectedEnvelope]
  );

  const fmLimiterTraces = useMemo(
    () => [
      {
        key: 'bpf',
        label: 'IF Bandpassed',
        data: fmDemod.bandpassed,
        color: '#6366F1',
        lineWidth: 1.25,
        dashed: true,
      },
      {
        key: 'lim',
        label: `Limited (±${receiver.fmLimiterVolts.toFixed(1)} V)`,
        data: fmDemod.limited,
        color: '#14B8A6',
        lineWidth: 1.65,
      },
    ],
    [fmDemod.bandpassed, fmDemod.limited, receiver.fmLimiterVolts]
  );

  const fmDiscriminatorTraces = useMemo(
    () => [
      {
        key: 'vd',
        label: 'Discriminator Vd(t)',
        data: fmDemod.discriminatorVoltage,
        color: '#14B8A6',
        lineWidth: 2,
      },
    ],
    [fmDemod.discriminatorVoltage]
  );

  const fmDemodFreqTraces = useMemo(
    () => [
      {
        key: 'fihat',
        label: 'Estimated f̂i(t) [kHz]',
        data: demodInstFreqKHz,
        color: '#6366F1',
        lineWidth: 1.6,
      },
    ],
    [demodInstFreqKHz]
  );

  const recoveredTraces = useMemo(
    () => [
      {
        key: 'mhat',
        label: 'Recovered m̂(t)',
        data: activeMetrics.alignedRecovered,
        color: '#14B8A6',
        lineWidth: 2,
      },
    ],
    [activeMetrics.alignedRecovered]
  );

  const comparisonOverlayTraces = useMemo(
    () => [
      {
        key: 'orig',
        label: 'Original m(t)',
        data: generated.message,
        color: '#F59E0B',
        lineWidth: 2.1,
      },
      {
        key: 'rec',
        label: 'Recovered m̂(t)',
        data: activeMetrics.alignedRecovered,
        color: isAM ? '#3B82F6' : '#10B981',
        lineWidth: 1.7,
        dashed: true,
      },
    ],
    [generated.message, activeMetrics.alignedRecovered, isAM]
  );

  const errorTrace = useMemo(
    () => [
      {
        key: 'err',
        label: 'Error e(t) = m(t) − m̂(t)',
        data: activeMetrics.errorSignal,
        color: '#EF4444',
        lineWidth: 1.6,
      },
    ],
    [activeMetrics.errorSignal]
  );

  const isVisible = (step: ModulationProcessStep) => showAllStages || activeStep === step;
  const isHighlighted = (step: ModulationProcessStep) => !showAllStages && activeStep === step;

  const amRegimeText =
    am.mode === 'dsb-sc'
      ? 'DSB-SC (Suppressed Carrier)'
      : amMod.regime === 'over'
        ? 'Over-Modulation (μ > 1)'
        : amMod.regime === 'critical'
          ? '100% Critical (μ = 1)'
          : 'Under-Modulation (μ < 1)';

  const goPrev = () => setActiveStep((s) => Math.max(1, s - 1) as ModulationProcessStep);
  const goNext = () => setActiveStep((s) => Math.min(8, s + 1) as ModulationProcessStep);

  const renderRfWindowControl = () => (
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
      <span className="text-slate-500 dark:text-slate-400">
        RF Time Window (for Stage 4–6 carrier / envelope inspection):
      </span>
      <div className="inline-flex rounded-md border border-slate-200 dark:border-[#243044] p-0.5 bg-slate-100 dark:bg-[#0D1424]">
        <button
          type="button"
          onClick={() => setRfZoomWindow('100us')}
          className={`px-2 py-0.5 rounded font-mono text-[11px] cursor-pointer ${
            rfZoomWindow === '100us'
              ? 'bg-blue-600 text-white font-semibold'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          100 μs (RF Cycles)
        </button>
        <button
          type="button"
          onClick={() => setRfZoomWindow('500us')}
          className={`px-2 py-0.5 rounded font-mono text-[11px] cursor-pointer ${
            rfZoomWindow === '500us'
              ? 'bg-blue-600 text-white font-semibold'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          500 μs (Envelope)
        </button>
      </div>
    </div>
  );

  // Live AM sideband calculation helper
  const usbKHz = fcKHz + fmKHz;
  const lsbKHz = Math.max(0, fcKHz - fmKHz);
  const sidebandAmpV = (am.modulationIndex * generator.acVolts) / 2;

  // Live FM & channel numbers
  const channelGain = chOut.linearGain;
  const rxSnrDisplay = Number.isFinite(activeChannelPath.actualSnrDb)
    ? `${activeChannelPath.actualSnrDb.toFixed(1)} dB`
    : '∞ (AWGN Off)';
  const rcDischargeRatio =
    (receiver.rectifier === 'full-wave' ? 0.5 : 1.0) * (tcUs / receiver.amTauUs);
  const rcRippleGain =
    rcDischargeRatio > 1e-4
      ? (1 - Math.exp(-rcDischargeRatio)) / rcDischargeRatio
      : 1;
  const fmKdHz = receiver.fmSlopeKdVPerKhz / 1000;

  return (
    <div className="space-y-4">
      {/* Top Pipeline Navigator & Quick Experiment Controls */}
      <PanelCard className="p-4 space-y-3.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="text-xs font-mono font-semibold text-blue-600 dark:text-blue-400">
              End-to-End Signal Processing Derivation · Stages 1–8
            </div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              {isAM
                ? 'AM Communication System: From Message m(t) to Recovered Output m̂(t)'
                : 'FM Communication System: From Message m(t) to Recovered Output m̂(t)'}
            </h2>
            <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-400 max-w-3xl">
              Follow the continuous mathematical derivation across all 8 DSP stages. Every equation plugs in your live
              simulator parameters and connects directly to the signal plots below.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#243044] p-0.5 bg-slate-100 dark:bg-[#0D1424]">
              <button
                type="button"
                onClick={() => setActiveLabTech('am')}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                  isAM
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                AM
              </button>
              <button
                type="button"
                onClick={() => setActiveLabTech('fm')}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                  !isAM
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                FM
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowAllStages((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                showAllStages
                  ? 'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-300'
                  : 'border-slate-200 dark:border-[#243044] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#161F33]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>{showAllStages ? 'Single Stage Focus' : 'All 8 Stages'}</span>
            </button>

            {simulationState === 'running' ? (
              <button
                type="button"
                onClick={pauseSimulation}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/20 px-3 py-1.5 text-xs font-semibold text-amber-600 dark:text-amber-300 cursor-pointer"
              >
                <Pause className="h-3.5 w-3.5" />
                <span>Pause</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={startSimulation}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>{simulationState === 'paused' ? 'Resume' : 'Start'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={resetSimulation}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-[#243044] px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#161F33] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Continuous Connected 8-Stage Signal-Flow Pipeline Strip */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
            <span>SIGNAL-PROCESSING PIPELINE (CLICK ANY STAGE TO INSPECT)</span>
            <span className="tabular-nums">
              {showAllStages ? 'Showing Stages 1–8' : `Active: Stage ${activeStep} / 8`}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-1.5">
            {PIPELINE_STAGES.map((s) => {
              const active = !showAllStages && activeStep === s.step;
              return (
                <button
                  key={s.step}
                  type="button"
                  onClick={() => {
                    setShowAllStages(false);
                    setActiveStep(s.step);
                  }}
                  className={`rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer relative ${
                    active
                      ? isAM
                        ? 'border-blue-500 bg-blue-500/10 text-blue-700 dark:text-blue-200 shadow-xs'
                        : 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200 shadow-xs'
                      : 'border-slate-200 dark:border-[#243044] bg-slate-50/70 dark:bg-[#0D1424] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-[10.5px] font-mono opacity-80 tabular-nums">
                    <span>Stage {s.step}</span>
                    {s.step < 8 && <ArrowRight className="h-3 w-3 opacity-60 hidden xl:inline" />}
                  </div>
                  <div className="text-xs font-semibold truncate mt-0.5">{s.shortTitle}</div>
                  <div className="text-[10.5px] font-mono opacity-75 truncate">{s.subLabel}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Context-Aware Quick Experiment Strip & Prev/Next Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-[#1E293B]">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {isAM ? (
              <>
                <span className="text-slate-500 font-medium">AM Regimes:</span>
                <button
                  type="button"
                  onClick={() => updateAM({ mode: 'dsb-lc', modulationIndex: 0.5 })}
                  className={`rounded-md border px-2 py-1 text-xs font-mono cursor-pointer ${
                    am.mode === 'dsb-lc' && Math.abs(am.modulationIndex - 0.5) < 0.01
                      ? 'border-blue-500 bg-blue-500/15 text-blue-600 dark:text-blue-300 font-semibold'
                      : 'border-slate-200 dark:border-[#243044] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
                  }`}
                >
                  μ=0.5
                </button>
                <button
                  type="button"
                  onClick={() => updateAM({ mode: 'dsb-lc', modulationIndex: 1.0 })}
                  className={`rounded-md border px-2 py-1 text-xs font-mono cursor-pointer ${
                    am.mode === 'dsb-lc' && Math.abs(am.modulationIndex - 1.0) < 0.01
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 font-semibold'
                      : 'border-slate-200 dark:border-[#243044] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
                  }`}
                >
                  μ=1.0
                </button>
                <button
                  type="button"
                  onClick={() => updateAM({ mode: 'dsb-lc', modulationIndex: 1.35 })}
                  className={`rounded-md border px-2 py-1 text-xs font-mono cursor-pointer ${
                    am.mode === 'dsb-lc' && am.modulationIndex > 1.0
                      ? 'border-amber-500 bg-amber-500/15 text-amber-600 dark:text-amber-300 font-semibold'
                      : 'border-slate-200 dark:border-[#243044] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
                  }`}
                >
                  μ=1.35 (Over)
                </button>
              </>
            ) : (
              <>
                <span className="text-slate-500 font-medium">FM Regimes:</span>
                <button
                  type="button"
                  onClick={() => updateFM({ deviationHz: 1000 })}
                  className={`rounded-md border px-2 py-1 text-xs font-mono cursor-pointer ${
                    fm.deviationHz <= 1200
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 font-semibold'
                      : 'border-slate-200 dark:border-[#243044] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
                  }`}
                >
                  NBFM (1 kHz)
                </button>
                <button
                  type="button"
                  onClick={() => updateFM({ deviationHz: 5000 })}
                  className={`rounded-md border px-2 py-1 text-xs font-mono cursor-pointer ${
                    fm.deviationHz === 5000
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 font-semibold'
                      : 'border-slate-200 dark:border-[#243044] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
                  }`}
                >
                  Nominal (5 kHz)
                </button>
                <button
                  type="button"
                  onClick={() => updateFM({ deviationHz: 12000 })}
                  className={`rounded-md border px-2 py-1 text-xs font-mono cursor-pointer ${
                    fm.deviationHz >= 10000
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 font-semibold'
                      : 'border-slate-200 dark:border-[#243044] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
                  }`}
                >
                  Wideband (12 kHz)
                </button>
              </>
            )}

            <span className="text-slate-300 dark:text-slate-700 mx-0.5 hidden sm:inline">|</span>
            <span className="text-slate-500 font-medium hidden sm:inline">Channel:</span>
            {(['ideal', 'moderate', 'difficult'] as Exclude<ChannelPresetId, 'custom'>[]).map((pId) => (
              <button
                key={pId}
                type="button"
                onClick={() => loadPreset(pId)}
                className={`rounded-md border px-2 py-1 text-xs cursor-pointer ${
                  channel.presetId === pId
                    ? 'border-blue-500 bg-blue-500/15 text-blue-600 dark:text-blue-300 font-semibold'
                    : 'border-slate-200 dark:border-[#243044] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
                }`}
              >
                {pId === 'ideal' ? 'Clean' : pId === 'moderate' ? 'Moderate' : 'Weak'}
              </button>
            ))}
          </div>

          {!showAllStages && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={activeStep === 1}
                onClick={goPrev}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-[#243044] px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <span>Prev</span>
              </button>
              <button
                type="button"
                disabled={activeStep === 8}
                onClick={goNext}
                className="inline-flex items-center gap-1 rounded-md border border-blue-500/40 bg-blue-500/10 px-2.5 py-1 text-xs font-semibold text-blue-600 dark:text-blue-300 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <span>Next Stage</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </PanelCard>

      {/* =====================================================================
          STAGE 1: ORIGINAL MESSAGE SIGNAL m(t) (SHARED CONCEPT, TAILORED BRIDGE)
      ===================================================================== */}
      {isVisible(1) && (
        <StagePedagogicalShell
          stage={1}
          accent="amber"
          highlighted={isHighlighted(1)}
          eyebrow="Stage 1 of 8 · Transmitter Input (Baseband)"
          title={`Original Message Signal — ${isSine ? 'm(t) = Aₘ cos(2π fₘ t)' : `m(t) = Aₘ · mₙₒᵣₘ(t) (${generator.waveform})`}`}
          headerMetrics={`fₘ = ${fmKHz.toFixed(2)} kHz · Aₘ = ${generator.amVolts.toFixed(2)} V · Pₘ = ${generated.messagePowerW.toFixed(3)} W`}
          purpose="Define the mathematical form, amplitude limits, and frequency content of the original information waveform before modulation."
          startingPoint={
            <>
              A baseband source ({generator.waveform} wave) sampled at <span className="font-mono">fₛ = {(generator.fsHz / 1000).toFixed(0)} kHz</span>{' '}
              generating discrete samples <span className="font-mono">t[n] = n / fₛ</span>.
            </>
          }
          derivation={
            <>
              <DerivationStepCard
                stepLabel="Step 1.1"
                operationTitle="Normalized Baseband Shape"
                equation={
                  isSine ? (
                    <>
                      m<sub>norm</sub>(t) = <MathTerm accent="amber">cos(2π fₘ t)</MathTerm> ∈ [−1, +1]
                    </>
                  ) : (
                    <>
                      m<sub>norm</sub>(t) = <MathTerm accent="amber">{generator.waveform}(2π fₘ t)</MathTerm> ∈ [−1, +1]
                    </>
                  )
                }
                liveNumeric={`fₘ = ${generator.fmHz} Hz → Period Tₘ = 1/fₘ = ${tmUs.toFixed(1)} μs`}
                why="Representing shape cleanly on a unitless [−1, +1] range separates signal timing (frequency fₘ) from electrical voltage level."
              />
              <DerivationStepCard
                stepLabel="Step 1.2"
                operationTitle="Scale by Message Peak Amplitude Aₘ"
                equation={
                  isSine ? (
                    <>
                      m(t) = <MathTerm accent="amber">Aₘ</MathTerm> · cos(2π fₘ t)
                    </>
                  ) : (
                    <>
                      m(t) = <MathTerm accent="amber">Aₘ</MathTerm> · m<sub>norm</sub>(t)
                    </>
                  )
                }
                liveNumeric={`m(t) = ${generator.amVolts.toFixed(2)} V · ${isSine ? `cos(2π · ${fmKHz.toFixed(2)} kHz · t)` : `m_norm(t)`}, peak-to-peak ${(2 * generator.amVolts).toFixed(2)} V`}
                why="Scaling by Aₘ sets the real physical voltage entering the modulator, which directly determines sensitivity kₐ (in AM) or k_f (in FM)."
                showConnectorAfter={false}
              />
            </>
          }
          physicalInterpretation={
            <>
              In the time plot, <span className="font-mono">m(t)</span> oscillates relatively slowly at{' '}
              <span className="font-mono">{fmKHz.toFixed(2)} kHz</span> (only ~4.8 cycles per 1.2 ms). In frequency, all
              signal energy sits near <strong>0 Hz</strong>. Transmitting this baseband signal directly through air would
              require impractically huge antennas (<span className="font-mono">λ = c/fₘ ≈ {(3e8 / generator.fmHz / 1000).toFixed(1)} km</span>)
              and every station at 3–5 kHz would overlap.
            </>
          }
          visuals={
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
              <OscilloscopeCanvas
                title="Time-Domain Baseband Message m(t)"
                subtitle={`1.2 ms window · Am = ${generator.amVolts.toFixed(2)} V · fm = ${fmKHz.toFixed(2)} kHz`}
                timeSec={generated.time}
                traces={messageTraces}
                windowDurationSec={basebandWindowSec}
                syncReferenceWindowSec={basebandWindowSec}
                timeUnit="ms"
                height={185}
                playback={playbackController}
                theme={theme}
              />
              <SpectrumChart
                title="Baseband Message Spectrum |M(f)|"
                subtitle={`Fundamental frequency at ${fmKHz.toFixed(2)} kHz`}
                badgeLabel={`W = ${fmKHz.toFixed(1)} kHz`}
                badgeTone="warning"
                barColor="#F59E0B"
                data={messageSpectrumData}
                scale={analysis.scale}
                caption={
                  isSine
                    ? `Pure cosine puts all energy into one tone at f = ${fmKHz.toFixed(2)} kHz.`
                    : `${generator.waveform} wave adds integer harmonics above ${fmKHz.toFixed(2)} kHz.`
                }
                height={185}
              />
            </div>
          }
          connectionNext={
            isAM
              ? 'Next, we generate a high-frequency carrier c(t) so that Stage 3 can encode the voltage m(t) onto the carrier’s amplitude envelope.'
              : 'Next, we generate a high-frequency carrier c(t) whose constant amplitude will be preserved while Stage 3 shifts its frequency according to m(t).'
          }
          showInlineNav={!showAllStages}
          onPrev={goPrev}
          onNext={goNext}
        />
      )}

      {/* =====================================================================
          STAGE 2: CARRIER SIGNAL GENERATION c(t)
      ===================================================================== */}
      {isVisible(2) && (
        <StagePedagogicalShell
          stage={2}
          accent="cyan"
          highlighted={isHighlighted(2)}
          eyebrow="Stage 2 of 8 · RF Carrier Oscillator"
          title="Carrier Signal Generation — c(t) = Aᶜ cos(2π fᶜ t)"
          headerMetrics={`fᶜ = ${fcKHz.toFixed(0)} kHz · Aᶜ = ${generator.acVolts.toFixed(2)} V · fᶜ/fₘ = ${(generator.fcHz / generator.fmHz).toFixed(1)}×`}
          purpose="Produce a clean, high-frequency radio-frequency (RF) sinusoid capable of efficient antenna radiation and channel separation."
          startingPoint={
            <>
              Baseband message <span className="font-mono">m(t)</span> at{' '}
              <span className="font-mono">{fmKHz.toFixed(2)} kHz</span> from Stage 1, paired with a local RF oscillator
              tuned to <span className="font-mono">fᶜ = {fcKHz.toFixed(0)} kHz</span>.
            </>
          }
          derivation={
            <>
              <DerivationStepCard
                stepLabel="Step 2.1"
                operationTitle="Carrier Phase Accumulation"
                equation={
                  <>
                    θ₀(t) = <MathTerm accent="cyan">2π fᶜ t</MathTerm> &nbsp;&nbsp;(rate dθ₀/dt = 2π fᶜ rad/s)
                  </>
                }
                liveNumeric={`fᶜ = ${generator.fcHz} Hz → Tᶜ = 1/fᶜ = ${tcUs.toFixed(1)} μs (${(generator.fcHz / generator.fmHz).toFixed(1)}× faster than m(t))`}
                why="Choosing fᶜ ≫ fₘ ensures many carrier oscillations occur within a single message cycle, preventing spectral overlap between modulated sidebands and baseband."
              />
              <DerivationStepCard
                stepLabel="Step 2.2"
                operationTitle="Unmodulated Carrier Sinusoid"
                equation={
                  <>
                    c(t) = <MathTerm accent="cyan">Aᶜ cos(2π fᶜ t)</MathTerm>
                  </>
                }
                liveNumeric={`c(t) = ${generator.acVolts.toFixed(2)} cos(2π · ${fcKHz.toFixed(0)} kHz · t), Power Pc = Aᶜ²/2 = ${(0.5 * generator.acVolts ** 2).toFixed(3)} W`}
                why="Before modulation, c(t) has fixed amplitude Aᶜ and fixed frequency fᶜ, carrying zero information — its spectrum is a single sharp spike at fᶜ."
                showConnectorAfter={false}
              />
            </>
          }
          physicalInterpretation={
            <>
              Look at the 100 μs zoomed scope below: every cycle has identical peak height (±{generator.acVolts.toFixed(2)} V) and identical width ({tcUs.toFixed(1)} μs). Note that{' '}
              <span className="font-mono">{fcKHz.toFixed(0)} kHz</span> is a scaled educational carrier (real stations use 530–1700 kHz for AM and 88–108 MHz for FM) so carrier and message cycles remain easy to inspect together.
            </>
          }
          visuals={
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
              <OscilloscopeCanvas
                title="Time-Domain Carrier c(t) (100 μs RF Zoom)"
                subtitle={`100 μs window (${(fcKHz * 0.1).toFixed(0)} cycles) · Constant peak ±${generator.acVolts.toFixed(2)} V`}
                timeSec={generated.time}
                traces={carrierTraces}
                windowDurationSec={carrierWindowSec}
                syncReferenceWindowSec={basebandWindowSec}
                timeUnit="us"
                height={185}
                playback={playbackController}
                theme={theme}
              />
              <SpectrumChart
                title="Unmodulated Carrier Spectrum |C(f)|"
                subtitle={`Single spectral component at fc = ${fcKHz.toFixed(0)} kHz`}
                badgeLabel={`fc = ${fcKHz.toFixed(0)} kHz`}
                badgeTone="success"
                barColor="#06B6D4"
                data={carrierSpectrumData}
                scale={analysis.scale}
                caption={`All energy sits strictly at fc = ${fcKHz.toFixed(0)} kHz; zero sidebands exist yet.`}
                height={185}
              />
            </div>
          }
          connectionNext={
            isAM
              ? 'We now combine m(t) from Stage 1 with c(t) from Stage 2 by using [1 + kₐ·m(t)] to scale the carrier amplitude in Stage 3.'
              : 'We now let m(t) from Stage 1 perturb the carrier frequency fᶜ from Stage 2, integrating that shift into carrier phase in Stage 3.'
          }
          showInlineNav={!showAllStages}
          onPrev={goPrev}
          onNext={goNext}
        />
      )}

      {/* =====================================================================
          STAGE 3: MODULATION PROCESS (EXACT ZERO-SKIP DERIVATIONS FOR AM & FM)
      ===================================================================== */}
      {isVisible(3) && (
        <StagePedagogicalShell
          stage={3}
          accent="purple"
          highlighted={isHighlighted(3)}
          eyebrow={`Stage 3 of 8 · ${isAM ? 'AM Mathematical Construction' : 'FM Calculus & Phase Construction'}`}
          title={
            isAM
              ? am.mode === 'dsb-sc'
                ? 'DSB-SC Product Modulation — Scaling Carrier Directly by mₙₒᵣₘ(t)'
                : 'AM Modulation Process — From m(t) to [1 + kₐ m(t)] c(t) & Sidebands'
              : 'FM Modulation Process — From fᵢ(t) to Integrated Phase φ(t)'
          }
          headerMetrics={
            isAM
              ? `kₐ = ${ka.toFixed(2)} V⁻¹ · μ = ${am.modulationIndex.toFixed(2)} (${amRegimeText})`
              : `k_f = ${kfKhzPerV.toFixed(2)} kHz/V · Δf = ${devKHz.toFixed(1)} kHz · β = ${fmMod.beta.toFixed(2)} rad`
          }
          purpose={
            isAM
              ? 'Imprint baseband voltage m(t) onto the amplitude envelope of c(t) without losing non-negativity for envelope detection, and reveal how upper/lower sidebands mathematically emerge.'
              : 'Convert instantaneous message voltage m(t) into an instantaneous frequency shift fᵢ(t), integrate that frequency to obtain total carrier phase θ(t), and evaluate constant-amplitude FM.'
          }
          startingPoint={
            <>
              Message <span className="font-mono">m(t) = Aₘ mₙₒᵣₘ(t)</span> (Stage 1) and unmodulated carrier{' '}
              <span className="font-mono">c(t) = Aᶜ cos(2π fᶜ t)</span> (Stage 2).
            </>
          }
          alertBanner={
            isAM && am.mode === 'dsb-lc' && am.modulationIndex > 1.0 ? (
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
                <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <strong>Over-Modulation (μ = {am.modulationIndex.toFixed(2)} &gt; 1.0):</strong> Notice{' '}
                  <span className="font-mono">1 + kₐ·m(t)</span> drops negative (minimum{' '}
                  <span className="font-mono">{(1 - am.modulationIndex).toFixed(2)}</span>), flipping carrier phase by
                  180°. A standard diode envelope detector tracks <span className="font-mono">|1 + kₐ·m(t)|</span> and
                  will fold those negative valleys upward as distortion in Stage 6!
                </div>
              </div>
            ) : undefined
          }
          derivation={
            isAM ? (
              am.mode === 'dsb-sc' ? (
                <>
                  <DerivationStepCard
                    stepLabel="Step 3.1"
                    operationTitle="Normalize m(t) (Suppress Carrier DC Bias)"
                    equation={
                      <>
                        m<sub>norm</sub>(t) = <MathTerm accent="purple">m(t) / Aₘ</MathTerm> = cos(2π fₘ t)
                      </>
                    }
                    liveNumeric={`Range [${(-1).toFixed(2)}, +1.00] (crosses 0 V twice per cycle; no '+1' offset added)`}
                    why="DSB-SC omits the DC carrier term +1 so 100% of transmitter power goes into information sidebands, at the cost of requiring coherent receiver synchronization."
                  />
                  <DerivationStepCard
                    stepLabel="Step 3.2"
                    operationTitle="Multiply Normalized Message by Carrier c(t)"
                    equation={
                      <>
                        s<sub>DSB-SC</sub>(t) = <MathTerm accent="purple">m<sub>norm</sub>(t)</MathTerm> ·{' '}
                        <MathTerm accent="cyan">Aᶜ cos(2π fᶜ t)</MathTerm>
                      </>
                    }
                    liveNumeric={`s_DSB-SC(t) = ${generator.acVolts.toFixed(2)} · m_norm(t) · cos(2π · ${fcKHz.toFixed(0)} kHz · t)`}
                    why="Direct multiplication translates the message spectrum symmetrically around ±fᶜ."
                  />
                  <DerivationStepCard
                    stepLabel="Step 3.3"
                    operationTitle="Apply Product-to-Sum Identity: cos A cos B = ½[cos(A+B) + cos(A−B)]"
                    equation={
                      <>
                        s<sub>DSB-SC</sub>(t) ={' '}
                        <MathTerm accent="blue">(Aᶜ/2) cos(2π(fᶜ + fₘ)t)</MathTerm> +{' '}
                        <MathTerm accent="blue">(Aᶜ/2) cos(2π(fᶜ − fₘ)t)</MathTerm>
                      </>
                    }
                    liveNumeric={`USB at ${usbKHz.toFixed(1)} kHz (${(generator.acVolts / 2).toFixed(2)} V), LSB at ${lsbKHz.toFixed(1)} kHz (${(generator.acVolts / 2).toFixed(2)} V), ZERO carrier line at ${fcKHz.toFixed(0)} kHz`}
                    why="Multiplying two cosines splits the energy cleanly into upper and lower sidebands with no wasted carrier component."
                    showConnectorAfter={false}
                  />
                </>
              ) : (
                <>
                  <DerivationStepCard
                    stepLabel="Step 3.1"
                    operationTitle="Scale m(t) by Amplitude Sensitivity kₐ = μ / Aₘ"
                    equation={
                      <>
                        kₐ m(t) = (μ / Aₘ) · Aₘ m<sub>norm</sub>(t) = <MathTerm accent="purple">μ m<sub>norm</sub>(t)</MathTerm>
                        {isSine && <> = μ cos(2π fₘ t)</>}
                      </>
                    }
                    liveNumeric={`kₐ = ${am.modulationIndex.toFixed(2)} / ${generator.amVolts.toFixed(2)} V = ${ka.toFixed(2)} V⁻¹ → kₐ·m(t) ∈ [−${am.modulationIndex.toFixed(2)}, +${am.modulationIndex.toFixed(2)}]`}
                    why="Multiplying by kₐ turns message voltage into a dimensionless fractional modulation depth μ, telling us how strongly the carrier amplitude should swing."
                  />
                  <DerivationStepCard
                    stepLabel="Step 3.2"
                    operationTitle="Add Unit Carrier Offset (+1) to Form Amplitude Control A_ctrl(t)"
                    equation={
                      <>
                        A<sub>ctrl</sub>(t) = <MathTerm accent="purple">1 + kₐ m(t)</MathTerm>
                        {isSine && <> = 1 + μ cos(2π fₘ t)</>}
                      </>
                    }
                    liveNumeric={`A_ctrl(t) ∈ [${(1 - am.modulationIndex).toFixed(2)}, ${(1 + am.modulationIndex).toFixed(2)}] (${am.modulationIndex <= 1 ? 'stays ≥ 0 → no phase reversal' : 'dips < 0 → phase inversion!'})`}
                    why="Adding +1 keeps the envelope strictly positive whenever μ ≤ 1 so a simple diode + RC circuit can trace the top envelope without complex phase synchronization."
                  />
                  <DerivationStepCard
                    stepLabel="Step 3.3"
                    operationTitle="Multiply Carrier c(t) = Aᶜ cos(2π fᶜ t) by A_ctrl(t)"
                    equation={
                      <>
                        s<sub>AM</sub>(t) = Aᶜ <MathTerm accent="purple">[1 + kₐ m(t)]</MathTerm>{' '}
                        <MathTerm accent="cyan">cos(2π fᶜ t)</MathTerm> = Aᶜ cos(2π fᶜ t) + μ Aᶜ cos(2π fₘ t) cos(2π fᶜ t)
                      </>
                    }
                    liveNumeric={`Upper envelope Aᶜ·A_ctrl(t) swings from ${(generator.acVolts * (1 - am.modulationIndex)).toFixed(2)} V to ${(generator.acVolts * (1 + am.modulationIndex)).toFixed(2)} V`}
                    why="Time-domain multiplication scales every carrier oscillation smoothly by the slowly varying message envelope."
                  />
                  <DerivationStepCard
                    stepLabel="Step 3.4"
                    operationTitle="Expand Product via cos A cos B = ½[cos(A+B) + cos(A−B)]"
                    equation={
                      <>
                        s<sub>AM</sub>(t) ={' '}
                        <MathTerm accent="cyan">Aᶜ cos(2π fᶜ t)</MathTerm> +{' '}
                        <MathTerm accent="blue">(μAᶜ/2) cos(2π(fᶜ+fₘ)t)</MathTerm> +{' '}
                        <MathTerm accent="blue">(μAᶜ/2) cos(2π(fᶜ−fₘ)t)</MathTerm>
                      </>
                    }
                    liveNumeric={`Carrier ${fcKHz.toFixed(0)} kHz (${generator.acVolts.toFixed(2)} V) + USB ${usbKHz.toFixed(1)} kHz (${sidebandAmpV.toFixed(3)} V) + LSB ${lsbKHz.toFixed(1)} kHz (${sidebandAmpV.toFixed(3)} V)`}
                    why="This algebraic identity proves why AM always creates exactly three sinusoidal components (for a pure cosine): original carrier at fᶜ plus symmetric USB at fᶜ+fₘ and LSB at fᶜ−fₘ."
                    showConnectorAfter={false}
                  />
                </>
              )
            ) : (
              <>
                <DerivationStepCard
                  stepLabel="Step 3.1"
                  operationTitle="Linearly Shift Instantaneous Frequency fᵢ(t) with m(t)"
                  equation={
                    <>
                      fᵢ(t) = fᶜ + <MathTerm accent="emerald">k_f m(t)</MathTerm>
                      {isSine && <> = fᶜ + Δf cos(2π fₘ t)</>} &nbsp;&nbsp;(where Δf = k_f Aₘ)
                    </>
                  }
                  liveNumeric={`k_f = ${devKHz.toFixed(1)} kHz / ${generator.amVolts.toFixed(2)} V = ${kfKhzPerV.toFixed(2)} kHz/V → fᵢ(t) ∈ [${(fmMod.minFreqHz / 1000).toFixed(1)}, ${(fmMod.maxFreqHz / 1000).toFixed(1)}] kHz`}
                  why="Frequency modulation encodes information in how fast the carrier oscillates at each instant: positive m(t) speeds up oscillation; negative m(t) slows it down."
                />
                <DerivationStepCard
                  stepLabel="Step 3.2"
                  operationTitle="Convert Instantaneous Frequency fᵢ(t) to Phase Derivative dθ/dt"
                  equation={
                    <>
                      fᵢ(t) = <MathTerm accent="purple">(1 / 2π) · dθ(t)/dt</MathTerm> &nbsp;⇒&nbsp; dθ(t)/dt = 2π fᵢ(t) = 2π fᶜ + 2π k_f m(t)
                    </>
                  }
                  liveNumeric={`Angular frequency ωᵢ(t) swings between ${(2 * Math.PI * (fmMod.minFreqHz / 1000)).toFixed(1)} and ${(2 * Math.PI * (fmMod.maxFreqHz / 1000)).toFixed(1)} krad/s`}
                  why="A cosine takes phase θ(t) as its argument, not frequency directly. Frequency is defined as cycles per second, which equals (1/2π) times the time rate of change of total phase."
                />
                <DerivationStepCard
                  stepLabel="Step 3.3"
                  operationTitle="Integrate dθ/dt from 0 to t to Obtain Total Phase θ(t)"
                  equation={
                    <>
                      θ(t) = 2π ∫₀ᵗ fᵢ(τ) dτ = <MathTerm accent="cyan">2π fᶜ t</MathTerm> +{' '}
                      <MathTerm accent="purple">2π k_f ∫₀ᵗ m(τ) dτ</MathTerm> = 2π fᶜ t + φ(t)
                    </>
                  }
                  liveNumeric={`DSP engine integrates via trapezoidal accumulator: φ[n] = φ[n−1] + 2π·k_f·½(m[n]+m[n−1])Δt`}
                  why="To ensure smooth, continuous carrier phase without jumps when frequency varies, total phase must accumulate the running integral of fᵢ(τ) over time."
                />
                <DerivationStepCard
                  stepLabel="Step 3.4"
                  operationTitle="Evaluate Analytical Integral for Cosine Message → Modulation Index β"
                  equation={
                    <>
                      {isSine ? (
                        <>
                          φ(t) = 2π Δf ∫₀ᵗ cos(2π fₘ τ) dτ ={' '}
                          <MathTerm accent="purple">(Δf / fₘ) sin(2π fₘ t)</MathTerm> ={' '}
                          <MathTerm accent="emerald">β sin(2π fₘ t)</MathTerm>
                        </>
                      ) : (
                        <>
                          φ(t) = 2π k_f ∫₀ᵗ m(τ) dτ &nbsp;&nbsp;(peak deviation β ≈ Δf / fₘ)
                        </>
                      )}
                    </>
                  }
                  liveNumeric={`β = Δf / fₘ = ${devKHz.toFixed(1)} kHz / ${fmKHz.toFixed(2)} kHz = ${fmMod.beta.toFixed(2)} rad peak phase excursion`}
                  why="Integrating cosine turns it into sine (a 90° lag) and divides by 2π fₘ, producing the dimensionless modulation index β = Δf / fₘ measured in radians."
                  showConnectorAfter={false}
                />
              </>
            )
          }
          physicalInterpretation={
            isAM
              ? am.mode === 'dsb-sc'
                ? 'Because there is no +1 carrier offset, the control wave m_norm(t) passes through 0 twice per cycle. Wherever it changes sign, the transmitted RF wave experiences an instant 180° phase flip.'
                : `The violet trace 1 + kₐ·m(t) preserves the exact shape of m(t) lifted above 0 by +1.0. Wherever 1 + kₐ·m(t) rises, the AM carrier amplitude grows proportionally; if μ > 1, 1 + kₐ·m(t) goes negative and causes phase flips.`
              : `Notice the 90° phase relationship between the two plots below: instantaneous frequency fᵢ(t) peaks exactly when m(t) peaks, whereas integrated phase deviation φ(t) reaches zero-crossing slope maxima there and peaks 90° later (since ∫cos = sin).`
          }
          visuals={
            isAM ? (
              <OscilloscopeCanvas
                title={
                  am.mode === 'dsb-sc'
                    ? 'DSB-SC Control Signal m_norm(t) vs. Message m(t)'
                    : 'AM Amplitude-Control Signal 1 + kₐ·m(t) vs. Message m(t)'
                }
                subtitle={
                  am.mode === 'dsb-sc'
                    ? 'No DC offset (+1 omitted): zero crossings invert carrier phase'
                    : `Shifted by +1.0 · Min = ${(1 - am.modulationIndex).toFixed(2)}, Max = ${(1 + am.modulationIndex).toFixed(2)}`
                }
                timeSec={generated.time}
                traces={amControlTraces}
                windowDurationSec={basebandWindowSec}
                syncReferenceWindowSec={basebandWindowSec}
                timeUnit="ms"
                height={195}
                playback={playbackController}
                theme={theme}
                yBounds={amCtrlBounds}
                referenceLineY={0}
                yUnit="norm"
              />
            ) : (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                <OscilloscopeCanvas
                  title="Instantaneous Frequency fᵢ(t) = fᶜ + k_f·m(t)"
                  subtitle={`Swings ${(fmMod.minFreqHz / 1000).toFixed(1)} kHz to ${(fmMod.maxFreqHz / 1000).toFixed(1)} kHz around fc = ${fcKHz.toFixed(0)} kHz`}
                  timeSec={generated.time}
                  traces={fmInstFreqTraces}
                  windowDurationSec={basebandWindowSec}
                  syncReferenceWindowSec={basebandWindowSec}
                  timeUnit="ms"
                  height={185}
                  playback={playbackController}
                  theme={theme}
                  yBounds={fiBounds}
                  referenceLineY={fcKHz}
                  yUnit="kHz"
                />
                <OscilloscopeCanvas
                  title="Integrated Phase Deviation φ(t) = 2π k_f ∫ m(τ) dτ"
                  subtitle={`Peak excursion β = ${fmMod.beta.toFixed(2)} rad (${fmMod.regime} FM regime)`}
                  timeSec={generated.time}
                  traces={fmPhaseTraces}
                  windowDurationSec={basebandWindowSec}
                  syncReferenceWindowSec={basebandWindowSec}
                  timeUnit="ms"
                  height={185}
                  playback={playbackController}
                  theme={theme}
                  yUnit="rad"
                />
              </div>
            )
          }
          connectionNext={
            isAM
              ? 'Plugging [1 + kₐ·m(t)] into the carrier produces the actual physical passband RF waveform s_AM(t) and its sideband spectrum in Stage 4.'
              : 'Evaluating Aᶜ cos(2π fᶜ t + φ(t)) with the integrated phase φ(t) yields the constant-amplitude FM signal s_FM(t) and Bessel spectrum in Stage 4.'
          }
          showInlineNav={!showAllStages}
          onPrev={goPrev}
          onNext={goNext}
        />
      )}

      {/* =====================================================================
          STAGE 4: RESULTING MODULATED SIGNAL s(t) & SPECTRUM
      ===================================================================== */}
      {isVisible(4) && (
        <StagePedagogicalShell
          stage={4}
          accent={isAM ? 'blue' : 'emerald'}
          highlighted={isHighlighted(4)}
          eyebrow="Stage 4 of 8 · Modulator Output (Transmitted RF Signal)"
          title={
            isAM
              ? `Resulting AM Signal s_AM(t) & Spectrum`
              : `Resulting Constant-Envelope FM Signal s_FM(t) & Spectrum`
          }
          headerMetrics={
            isAM
              ? `BW = ${(amMod.bandwidthHz / 1000).toFixed(1)} kHz · η = ${amMod.efficiencyPercent.toFixed(1)}% · P_tx = ${amMod.powerW.toFixed(3)} W`
              : `Carson BW ≈ ${(fmMod.carsonBandwidthHz / 1000).toFixed(1)} kHz · P_tx = ${fmMod.powerW.toFixed(3)} W · Env = ±${generator.acVolts.toFixed(2)} V`
          }
          purpose={
            isAM
              ? 'Observe the completed AM RF waveform ready for the transmitter antenna, verifying its ±Envelope contour and three-line spectrum.'
              : 'Observe the completed constant-amplitude FM waveform ready for transmission, verifying zero-crossing compression/expansion and Bessel sidebands.'
          }
          startingPoint={
            isAM ? (
              <>
                Amplitude control <span className="font-mono">A_ctrl(t)</span> and carrier{' '}
                <span className="font-mono">Aᶜ cos(2π fᶜ t)</span> from Stage 3.
              </>
            ) : (
              <>
                Integrated phase <span className="font-mono">φ(t)</span> and rest phase{' '}
                <span className="font-mono">2π fᶜ t</span> from Stage 3.
              </>
            )
          }
          extraControls={renderRfWindowControl()}
          derivation={
            isAM ? (
              <>
                <DerivationStepCard
                  stepLabel="Step 4.1"
                  operationTitle="Closed-Form Transmitted AM Signal"
                  equation={
                    am.mode === 'dsb-sc' ? (
                      <>
                        s<sub>DSB-SC</sub>(t) = <MathTerm accent="blue">Aᶜ m<sub>norm</sub>(t) cos(2π fᶜ t)</MathTerm>
                      </>
                    ) : (
                      <>
                        s<sub>AM</sub>(t) ={' '}
                        <MathTerm accent="blue">Aᶜ [1 + kₐ m(t)] cos(2π fᶜ t)</MathTerm>
                        {isSine && <> = Aᶜ[1 + μ cos(2π fₘ t)] cos(2π fᶜ t)</>}
                      </>
                    )
                  }
                  liveNumeric={`Envelope peaks at A_max = ${amMod.peakEnvelopeV.toFixed(2)} V, dips to A_min = ${amMod.minEnvelopeV.toFixed(2)} V (fᶜ fixed at ${fcKHz.toFixed(0)} kHz)`}
                  why="Every sample in the DSP engine simply multiplies Aᶜ·A_ctrl[n] by cos(2π fᶜ t[n])."
                />
                <DerivationStepCard
                  stepLabel="Step 4.2"
                  operationTitle="Transmission Bandwidth & Sideband Power Efficiency"
                  equation={
                    <>
                      B<sub>AM</sub> = <MathTerm accent="blue">2 fₘ</MathTerm>, &nbsp;&nbsp;η ={' '}
                      <MathTerm accent="blue">
                        {am.mode === 'dsb-sc' ? '100%' : 'μ²·P_norm / (1 + μ²·P_norm)'}
                      </MathTerm>
                    </>
                  }
                  liveNumeric={
                    am.mode === 'dsb-sc'
                      ? `B = 2(${fmKHz.toFixed(1)}) = ${(amMod.bandwidthHz / 1000).toFixed(1)} kHz (${lsbKHz.toFixed(1)}–${usbKHz.toFixed(1)} kHz) · η = 100%`
                      : `B = ${(amMod.bandwidthHz / 1000).toFixed(1)} kHz (${lsbKHz.toFixed(1)}–${usbKHz.toFixed(1)} kHz) · η = ${amMod.efficiencyPercent.toFixed(1)}% (remaining ${(100 - amMod.efficiencyPercent).toFixed(1)}% sits in unmodulated carrier!)`
                  }
                  why="Quantifying bandwidth and efficiency reveals conventional AM's main engineering cost: sending the +1 carrier wastes ≥66.7% of power at μ ≤ 1 in exchange for cheap receivers."
                  showConnectorAfter={false}
                />
              </>
            ) : (
              <>
                <DerivationStepCard
                  stepLabel="Step 4.1"
                  operationTitle="Closed-Form Transmitted FM Signal"
                  equation={
                    <>
                      s<sub>FM</sub>(t) ={' '}
                      <MathTerm accent="emerald">Aᶜ cos(2π fᶜ t + φ(t))</MathTerm>
                      {isSine && <> = Aᶜ cos(2π fᶜ t + β sin(2π fₘ t))</>}
                    </>
                  }
                  liveNumeric={`Amplitude stays fixed at ±${generator.acVolts.toFixed(2)} V · Power P_FM = Aᶜ²/2 = ${fmMod.powerW.toFixed(3)} W regardless of β!`}
                  why="Because message amplitude acts only inside cos(·)'s phase argument, transmitted envelope never rises or falls with m(t)."
                />
                <DerivationStepCard
                  stepLabel="Step 4.2"
                  operationTitle="Bessel Spectral Expansion & Carson's Bandwidth Rule"
                  equation={
                    <>
                      s<sub>FM</sub>(t) = Aᶜ ∑<sub>n=−∞</sub><sup>∞</sup>{' '}
                      <MathTerm accent="emerald">Jₙ(β)</MathTerm> cos(2π(fᶜ + n fₘ)t), &nbsp;&nbsp;B<sub>T</sub> ≈{' '}
                      <MathTerm accent="blue">2(Δf + fₘ)</MathTerm>
                    </>
                  }
                  liveNumeric={`|J₀|=${fmMod.besselCoefficients[0].toFixed(2)}, |J₁|=${fmMod.besselCoefficients[1].toFixed(2)}, |J₂|=${fmMod.besselCoefficients[2].toFixed(2)}, |J₃|=${fmMod.besselCoefficients[3].toFixed(2)} · Carson BW ≈ 2(${devKHz.toFixed(1)} + ${fmKHz.toFixed(1)}) = ${(fmMod.carsonBandwidthHz / 1000).toFixed(1)} kHz`}
                  why="Nonlinear phase modulation scatters carrier power into an infinite ladder of sidebands weighted by Bessel functions Jₙ(β); ~98% of power fits inside Carson's bandwidth 2(Δf + fₘ)."
                  showConnectorAfter={false}
                />
              </>
            )
          }
          physicalInterpretation={
            isAM
              ? `Look at the RF waveform alongside its dashed ±Envelope: carrier cycle width remains locked at ${tcUs.toFixed(1)} μs while the peak height swells and shrinks smoothly to mirror m(t). In the FFT spectrum, energy sits strictly at fc (${fcKHz.toFixed(0)} kHz) and fc ± fm (${lsbKHz.toFixed(1)} & ${usbKHz.toFixed(1)} kHz).`
              : `Notice the striking contrast with AM: the FM waveform fills an unvarying ±${generator.acVolts.toFixed(2)} V horizontal band, while cycles visibly bunch closer together when m(t) > 0 and stretch apart when m(t) < 0. In frequency, higher β pushes energy outward across multiple sideband pairs.`
          }
          visuals={
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
              <OscilloscopeCanvas
                title={
                  isAM
                    ? `Modulated AM Signal sAM(t) (${rfZoomWindow} window)`
                    : `Modulated FM Signal sFM(t) (${rfZoomWindow} window)`
                }
                subtitle={
                  isAM
                    ? `Fixed carrier frequency ${fcKHz.toFixed(0)} kHz; amplitude envelope tracks Ac[1 + ka·m(t)]`
                    : `Constant amplitude ±${generator.acVolts.toFixed(2)} V; zero-crossings compress & expand`
                }
                timeSec={generated.time}
                traces={modulatedOutputTraces}
                windowDurationSec={rfStageWindowSec}
                syncReferenceWindowSec={basebandWindowSec}
                timeUnit="us"
                height={195}
                playback={playbackController}
                theme={theme}
              />
              <SpectrumChart
                title={isAM ? 'AM Modulated Spectrum |SAM(f)|' : 'FM Modulated Spectrum |SFM(f)|'}
                subtitle={`Centered at fc = ${fcKHz.toFixed(0)} kHz · FFT = ${analysis.fftSize}`}
                badgeLabel={
                  isAM
                    ? `BW = ${(amMod.bandwidthHz / 1000).toFixed(1)} kHz`
                    : `Carson BW = ${(fmMod.carsonBandwidthHz / 1000).toFixed(1)} kHz`
                }
                badgeTone={isAM ? 'warning' : 'success'}
                barColor={isAM ? '#3B82F6' : '#10B981'}
                data={modulatedSpectrumData}
                scale={analysis.scale}
                caption={
                  isAM
                    ? `Carrier at ${fcKHz.toFixed(0)} kHz flanked by LSB (${lsbKHz.toFixed(1)} kHz) and USB (${usbKHz.toFixed(1)} kHz).`
                    : `Bessel sidebands spaced by ${fmKHz.toFixed(1)} kHz around ${fcKHz.toFixed(0)} kHz (|J0|=${fmMod.besselCoefficients[0].toFixed(2)}, |J1|=${fmMod.besselCoefficients[1].toFixed(2)}, |J2|=${fmMod.besselCoefficients[2].toFixed(2)}).`
                }
                height={195}
              />
            </div>
          }
          connectionNext="Stage 5 sends this clean modulated RF signal s(t) across the wireless communication channel, where path attenuation shrinks its voltage and thermal AWGN noise adds random interference."
          showInlineNav={!showAllStages}
          onPrev={goPrev}
          onNext={goNext}
        />
      )}

      {/* =====================================================================
          STAGE 5: TRANSMISSION / CHANNEL EFFECTS r(t) = g*s(t) + n(t)
      ===================================================================== */}
      {isVisible(5) && (
        <StagePedagogicalShell
          stage={5}
          accent="rose"
          highlighted={isHighlighted(5)}
          eyebrow="Stage 5 of 8 · Wireless Propagation & Channel Noise"
          title="Transmission & Channel Effects — r(t) = g · s(t) + n(t)"
          headerMetrics={`Path Gain g = ${channelGain.toFixed(4)} (${channel.attenuationDb.toFixed(0)} dB) · Measured RX SNR = ${rxSnrDisplay}`}
          purpose="Model real-world propagation loss and receiver thermal noise (AWGN) so we see how interference corrupts s(t) before it enters the receiver."
          startingPoint={
            <>
              Clean transmitted RF signal <span className="font-mono">{isAM ? 's_AM(t)' : 's_FM(t)'}</span> from Stage 4
              with transmitted power <span className="font-mono">P_tx = {activeChannelPath.transmittedPowerW.toFixed(3)} W</span>.
            </>
          }
          extraControls={renderRfWindowControl()}
          derivation={
            <>
              <DerivationStepCard
                stepLabel="Step 5.1"
                operationTitle="Free-Space / Path Attenuation Voltage Gain g"
                equation={
                  <>
                    g = <MathTerm accent="rose">10^(A_dB / 20)</MathTerm>, &nbsp;&nbsp;s<sub>att</sub>(t) ={' '}
                    <MathTerm accent="rose">g</MathTerm> · s(t)
                  </>
                }
                liveNumeric={`A_dB = ${channel.attenuationDb.toFixed(0)} dB → g = ${channelGain.toFixed(4)} · Attenuated signal power P_rx = g² P_tx = ${activeChannelPath.receivedSignalPowerW.toFixed(5)} W`}
                why="Electromagnetic waves spread with distance, reducing voltage by g and signal power by g². Note: voltage scales with /20 whereas power scales with /10."
              />
              <DerivationStepCard
                stepLabel="Step 5.2"
                operationTitle="Generate Additive White Gaussian Noise n(t) ~ N(0, σ²)"
                equation={
                  channel.awgnEnabled ? (
                    <>
                      σ = <MathTerm accent="rose">√(P_ref / 10^(SNR_dB / 10))</MathTerm>, &nbsp;&nbsp;n(t) = σ · w(t)
                    </>
                  ) : (
                    <>
                      AWGN Disabled &nbsp;⇒&nbsp; <MathTerm accent="emerald">n(t) = 0 V</MathTerm> (Ideal Noiseless Channel)
                    </>
                  )
                }
                liveNumeric={
                  channel.awgnEnabled
                    ? `${channel.noiseModel === 'weak-signal' ? 'Weak-Signal (fixed thermal floor)' : 'Equal-SNR mode'}: σ = ${activeChannelPath.noiseStdV.toFixed(4)} V rms · Noise power P_n = ${activeChannelPath.noisePowerW.toFixed(5)} W`
                    : 'AWGN Off: noise floor σ = 0.0000 V (switch to Moderate or Weak preset above to inject noise!)'
                }
                why="Electronic front-ends and atmospheric radiation inject random thermal fluctuations modeled by zero-mean Gaussian samples w[n] scaled to variance σ²."
              />
              <DerivationStepCard
                stepLabel="Step 5.3"
                operationTitle="Superpose Attenuated Signal and Noise at Antenna Input"
                equation={
                  <>
                    r(t) = <MathTerm accent="blue">g · s(t)</MathTerm> + <MathTerm accent="rose">n(t)</MathTerm>
                  </>
                }
                liveNumeric={`Measured Channel SNR = 10 log₁₀(P_rx / P_n) = ${rxSnrDisplay}`}
                why="Linear superposition means the antenna delivers signal plus noise together to Stage 6. How strongly n(t) harms recovery depends completely on whether information lives in amplitude (AM) or frequency (FM)."
                showConnectorAfter={false}
              />
            </>
          }
          physicalInterpretation={
            isAM
              ? `In AM, m(t) lives strictly in the carrier's amplitude height. Because n(t) adds directly onto the voltage peaks, AM cannot distinguish message variations from noise ripples inside the passband—any noise falling inside fc ± fm passes straight to the envelope detector.`
              : `In FM, AWGN fuzz visibly distorts the carrier's peaks in r_FM(t), yet the zero-crossing timing still preserves fᵢ(t) accurately as long as signal peaks stay well above noise (~10 dB FM threshold). Below ~10 dB, rare noise spikes push the phasor past zero, creating ±2π phase slips.`
          }
          visuals={
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
              <OscilloscopeCanvas
                title={`Received Channel Signal r(t) vs. Attenuated g·s(t) (${rfZoomWindow})`}
                subtitle={`g = ${channelGain.toFixed(3)} · RX SNR = ${rxSnrDisplay}`}
                timeSec={generated.time}
                traces={channelTraces}
                windowDurationSec={rfStageWindowSec}
                syncReferenceWindowSec={basebandWindowSec}
                timeUnit="us"
                height={190}
                playback={playbackController}
                theme={theme}
              />
              <OscilloscopeCanvas
                title="Injected Channel Noise n(t) (AWGN Sample)"
                subtitle={
                  channel.awgnEnabled
                    ? `σ = ${activeChannelPath.noiseStdV.toFixed(4)} V rms · Seed = ${channel.seed}`
                    : 'Noiseless channel (σ = 0 V)'
                }
                timeSec={generated.time}
                traces={noiseTraces}
                windowDurationSec={rfStageWindowSec}
                syncReferenceWindowSec={basebandWindowSec}
                timeUnit="us"
                height={190}
                playback={playbackController}
                theme={theme}
              />
            </div>
          }
          connectionNext={
            isAM
              ? am.mode === 'dsb-sc'
                ? 'Next, the AM DSB-SC receiver takes noisy r(t) through an IF bandpass filter and multiplies by a coherent local oscillator 2 cos(2π fᶜ t) in Stage 6.'
                : 'Next, the AM receiver takes noisy r(t) through an IF bandpass filter, diode rectifier, and RC peak envelope detector in Stage 6.'
              : 'Next, the FM receiver passes noisy r(t) through an IF bandpass filter, hard amplitude limiter (stripping amplitude noise!), and phase-differentiating discriminator in Stage 6.'
          }
          showInlineNav={!showAllStages}
          onPrev={goPrev}
          onNext={goNext}
        />
      )}

      {/* =====================================================================
          STAGE 6: RECEIVER & DEMODULATION PROCESS (MATCHING demodulation.ts 1:1)
      ===================================================================== */}
      {isVisible(6) && (
        <StagePedagogicalShell
          stage={6}
          accent="teal"
          highlighted={isHighlighted(6)}
          eyebrow={`Stage 6 of 8 · Receiver Front-End & Demodulator (${isAM ? (am.mode === 'dsb-sc' ? 'Coherent Product' : 'Diode + RC Envelope') : 'Limiter + Discriminator'})`}
          title={
            isAM
              ? am.mode === 'dsb-sc'
                ? 'AM DSB-SC Coherent Demodulation — Mixing & Low-Pass Filtering'
                : 'AM Envelope Detection — IF Filter, Diode Rectifier & RC Peak Hold'
              : 'FM Frequency Discrimination — IF Filter, Amplitude Limiter & Phase Derivative'
          }
          headerMetrics={
            isAM
              ? am.mode === 'dsb-sc'
                ? `Coherent LO @ ${fcKHz.toFixed(0)} kHz · Scale = ${(generator.amVolts / (Math.max(1e-4, channelGain) * Math.max(1e-4, generator.acVolts))).toFixed(2)}`
                : `Rectifier: ${receiver.rectifier} · τ = ${receiver.amTauUs.toFixed(0)} μs (${amDemod.isValidTau ? 'Balanced RC' : 'Check τ / μ'})`
              : `IF BW = ${(fmDemod.ifBandwidthHz / 1000).toFixed(1)} kHz · Limiter = ±${receiver.fmLimiterVolts.toFixed(2)} V · k_d = ${receiver.fmSlopeKdVPerKhz.toFixed(2)} V/kHz`
          }
          purpose={
            isAM
              ? am.mode === 'dsb-sc'
                ? 'Multiply DSB-SC back down to baseband using a phase-locked local oscillator and filter out the 2fᶜ harmonic.'
                : 'Extract the slowly varying amplitude envelope from the fast RF oscillations while balancing carrier ripple against diagonal clipping.'
              : 'Strip amplitude noise with a hard limiter, extract instantaneous phase via Hilbert analytic signal, and differentiate phase back into frequency shift.'
          }
          startingPoint={
            <>
              Attenuated, noisy RF signal <span className="font-mono">r(t) = g·s(t) + n(t)</span> arriving at the
              receiver antenna from Stage 5.
            </>
          }
          extraControls={
            <div className="space-y-2">
              {renderRfWindowControl()}
              {isAM && am.mode === 'dsb-lc' && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-slate-500 font-medium">Test RC Time Constant (τ = RC):</span>
                  {[
                    { tau: 5, label: '5 μs (Carrier Ripple)' },
                    { tau: 25, label: '25 μs (Balanced)' },
                    { tau: 100, label: '100 μs (Diagonal Clipping)' },
                  ].map((opt) => (
                    <button
                      key={opt.tau}
                      type="button"
                      onClick={() => updateReceiver({ amTauUs: opt.tau })}
                      className={`rounded-md border px-2 py-1 text-xs font-mono cursor-pointer ${
                        Math.abs(receiver.amTauUs - opt.tau) < 0.5
                          ? 'border-teal-500 bg-teal-500/15 text-teal-700 dark:text-teal-300 font-semibold'
                          : 'border-slate-200 dark:border-[#243044] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          }
          derivation={
            isAM ? (
              am.mode === 'dsb-sc' ? (
                <>
                  <DerivationStepCard
                    stepLabel="Step 6.1"
                    operationTitle="Pre-Detection IF Bandpass Filter"
                    equation={
                      <>
                        r<sub>IF</sub>(t) = <MathTerm accent="indigo">BPF<sub>fc</sub>{'{r(t)}'}</MathTerm>
                      </>
                    }
                    liveNumeric={`Zero-phase BPF centered at fᶜ = ${fcKHz.toFixed(0)} kHz rejects out-of-band noise before mixing`}
                    why="Removing noise outside the signal band prevents noise energy from folding onto baseband during coherent multiplication."
                  />
                  <DerivationStepCard
                    stepLabel="Step 6.2"
                    operationTitle="Multiply by Coherent Local Oscillator 2 cos(2π fᶜ t)"
                    equation={
                      <>
                        v<sub>mix</sub>(t) = r<sub>IF</sub>(t) · <MathTerm accent="teal">2 cos(2π fᶜ t)</MathTerm> = g Aᶜ m<sub>norm</sub>(t) [1 + cos(4π fᶜ t)]
                      </>
                    }
                    liveNumeric={`Product creates baseband term g·Aᶜ·m_norm(t) plus a double-frequency component at 2fᶜ = ${(2 * fcKHz).toFixed(0)} kHz`}
                    why="Using identity 2 cos²(2π fᶜ t) = 1 + cos(4π fᶜ t) shifts half the spectrum down to baseband 0 Hz."
                  />
                  <DerivationStepCard
                    stepLabel="Step 6.3"
                    operationTitle="Audio Low-Pass Filter & Gain Restoration"
                    equation={
                      <>
                        v<sub>LPF</sub>(t) = LPF{'{v_mix(t)}'} ≈ g Aᶜ m<sub>norm</sub>(t) &nbsp;⇒&nbsp; m̂(t) ={' '}
                        <MathTerm accent="teal">(Aₘ / (g Aᶜ))</MathTerm> (v<sub>LPF</sub>(t) − DC)
                      </>
                    }
                    liveNumeric={`Removes 2fᶜ = ${(2 * fcKHz).toFixed(0)} kHz term; scales by ${(generator.amVolts / (Math.max(1e-4, channelGain) * Math.max(1e-4, generator.acVolts))).toFixed(2)}`}
                    why="A low-pass filter strips the 2fᶜ sum term, leaving the scaled baseband message."
                    showConnectorAfter={false}
                  />
                </>
              ) : (
                <>
                  <DerivationStepCard
                    stepLabel="Step 6.1"
                    operationTitle="Pre-Detection IF Bandpass Filter + Diode Rectification"
                    equation={
                      receiver.rectifier === 'full-wave' ? (
                        <>
                          r<sub>rect</sub>(t) = <MathTerm accent="indigo">| r<sub>IF</sub>(t) |</MathTerm>
                        </>
                      ) : (
                        <>
                          r<sub>rect</sub>(t) = <MathTerm accent="indigo">max(0, r<sub>IF</sub>(t))</MathTerm>
                        </>
                      )
                    }
                    liveNumeric={`Mode: ${receiver.rectifier} rectifier after zero-phase IF BPF centered at ${fcKHz.toFixed(0)} kHz`}
                    why="An unrectified RF wave averages to 0 V over every carrier cycle. Diode rectification removes negative symmetry so the positive average tracks the envelope."
                  />
                  <DerivationStepCard
                    stepLabel="Step 6.2"
                    operationTitle="RC Diode Peak-Holding Capacitor Dynamics"
                    equation={
                      <>
                        v<sub>c</sub>[n] ={' '}
                        <MathTerm accent="teal">
                          r<sub>rect</sub>[n] (if r<sub>rect</sub> ≥ v<sub>c</sub>) &nbsp;or&nbsp; v<sub>c</sub>[n−1] · e^(−Δt/τ)
                        </MathTerm>
                      </>
                    }
                    liveNumeric={`Tᶜ = ${tcUs.toFixed(1)} μs ≪ τ = ${receiver.amTauUs.toFixed(1)} μs ≪ Tₘ = ${tmUs.toFixed(1)} μs · Discharge ripple factor = ${rcRippleGain.toFixed(4)}`}
                    why="Between carrier peaks, the capacitor decays slowly with time constant τ = RC. Too small τ lets v_c drop sharply (carrier ripple); too large τ makes v_c fall slower than the falling envelope (diagonal clipping)."
                  />
                  <DerivationStepCard
                    stepLabel="Step 6.3"
                    operationTitle="Post-RC Smoothing LPF, Droop Compensation & DC Blocking"
                    equation={
                      <>
                        v<sub>env</sub>(t) = LPF{'{v_c}'}/gain, &nbsp;&nbsp;m̂(t) ={' '}
                        <MathTerm accent="teal">[v<sub>env</sub>(t) − v̄<sub>env</sub>] · Aₘ / (g Aᶜ μ)</MathTerm>
                      </>
                    }
                    liveNumeric={`Post-RC LPF + carrier DC removal (≈ ${(channelGain * generator.acVolts).toFixed(2)} V) + scaling by ${(generator.amVolts / (Math.max(1e-4, channelGain) * Math.max(1e-4, generator.acVolts) * Math.max(1e-4, am.modulationIndex))).toFixed(2)}`}
                    why="Smoothing suppresses leftover RF ripple, subtracting the mean strips the '+1' carrier DC offset from Stage 3, and dividing by g·Aᶜ·μ restores true message Volts."
                    showConnectorAfter={false}
                  />
                </>
              )
            ) : (
              <>
                <DerivationStepCard
                  stepLabel="Step 6.1"
                  operationTitle="IF Bandpass Pre-Filter & Hard Amplitude Limiter"
                  equation={
                    <>
                      r<sub>lim</sub>(t) = <MathTerm accent="teal">clip( r<sub>IF</sub>(t)/g, −V<sub>lim</sub>, +V<sub>lim</sub> )</MathTerm>
                    </>
                  }
                  liveNumeric={`IF BW = ${(fmDemod.ifBandwidthHz / 1000).toFixed(1)} kHz · AGC normalizes g = ${channelGain.toFixed(3)}, clips at ±${receiver.fmLimiterVolts.toFixed(2)} V, then post-limiter BPF removes 3fᶜ harmonics`}
                  why="Because FM carries zero information in its amplitude, hard limiting slices off additive amplitude noise fluctuations cleanly while preserving zero-crossing timings!"
                />
                <DerivationStepCard
                  stepLabel="Step 6.2"
                  operationTitle="Hilbert Analytic Signal & Unwrapped Instantaneous Phase θ(t)"
                  equation={
                    <>
                      z(t) = r<sub>clean</sub>(t) + j·<MathTerm accent="indigo">H{'{r_clean}'}</MathTerm>, &nbsp;&nbsp;θ(t) = unwrap(atan2(Im z, Re z))
                    </>
                  }
                  liveNumeric={`Extracts continuous instantaneous phase θ[n] across all ${generator.sampleCount} samples`}
                  why="To measure how fast carrier phase rotates at every instant, the DSP receiver builds the complex analytic signal and unwraps 2π phase rollovers."
                />
                <DerivationStepCard
                  stepLabel="Step 6.3"
                  operationTitle="Discrete Phase Differentiation (Inverting Stage 3's Integral!)"
                  equation={
                    <>
                      f̂ᵢ[n] = <MathTerm accent="indigo">(1 / 2π) · (θ[n+1] − θ[n−1]) / (2Δt)</MathTerm>
                    </>
                  }
                  liveNumeric={`Recovers instantaneous frequency estimate f̂ᵢ(t) oscillating around fᶜ = ${fcKHz.toFixed(0)} kHz`}
                  why="Modulation integrated fᵢ(t) into phase (Stage 3.3); therefore demodulation differentiates phase back into instantaneous frequency!"
                />
                <DerivationStepCard
                  stepLabel="Step 6.4"
                  operationTitle="Frequency Discriminator Slope, Audio LPF & DC Removal"
                  equation={
                    <>
                      V<sub>d</sub>(t) = LPF{'{V₀ + k_d(f̂ᵢ(t) − fᶜ)}'}, &nbsp;&nbsp;m̂(t) ={' '}
                      <MathTerm accent="teal">(V<sub>d</sub>(t) − V̄<sub>d</sub>) / (k_d · k_f)</MathTerm>
                    </>
                  }
                  liveNumeric={`k_d = ${receiver.fmSlopeKdVPerKhz.toFixed(2)} V/kHz (${fmKdHz.toExponential(2)} V/Hz), k_f = ${kfKhzPerV.toFixed(2)} kHz/V → Post-detection LPF suppresses f² high-frequency phase noise`}
                  why="Differentiation boosts noise PSD proportionally to f² at high frequencies; the audio LPF slashes all noise above the message band, giving wideband FM its strong noise advantage above threshold."
                  showConnectorAfter={false}
                />
              </>
            )
          }
          physicalInterpretation={
            isAM
              ? am.mode === 'dsb-sc'
                ? 'Look at the two overlapping traces below: the purple mixed signal contains rapid 2fᶜ ripples, and the teal low-pass filter output cleanly extracts the scaled message shape.'
                : `In the plot below, the purple rectified pulses bounce up to the RF peaks every carrier cycle, while the teal RC envelope rides smoothly along the tops. ${!amDemod.isValidTau ? 'Notice current settings distort the envelope: adjust τ toward 25 μs or keep μ ≤ 1.0 to eliminate ripple/clipping.' : 'Current τ sits cleanly inside 1/fᶜ ≪ τ ≪ 1/fₘ, giving tight tracking!'}`
              : `Compare the left and right plots: first, the teal hard limiter clips noisy RF fluctuations into a flat ±${receiver.fmLimiterVolts.toFixed(2)} V envelope; second, the phase differentiator and LPF turn frequency variations back into a baseband discriminator voltage Vd(t) centered at 1.0 V.`
          }
          visuals={
            isAM ? (
              <OscilloscopeCanvas
                title={
                  am.mode === 'dsb-sc'
                    ? `AM Coherent Mixer Output & LPF Recovery (${rfZoomWindow})`
                    : `AM Diode Rectified Signal & RC Envelope Tracker (${rfZoomWindow})`
                }
                subtitle={
                  am.mode === 'dsb-sc'
                    ? `rIF(t)·2cos(2πfct) vs. LPF output`
                    : `${receiver.rectifier} rectifier + RC τ = ${receiver.amTauUs.toFixed(1)} μs`
                }
                timeSec={generated.time}
                traces={amDemodIntermediateTraces}
                windowDurationSec={rfStageWindowSec}
                syncReferenceWindowSec={basebandWindowSec}
                timeUnit="us"
                height={195}
                playback={playbackController}
                theme={theme}
              />
            ) : (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                <OscilloscopeCanvas
                  title={`FM IF Bandpassed vs. Amplitude-Limited RF (${rfZoomWindow})`}
                  subtitle={`Hard limiter clips amplitude noise to ±${receiver.fmLimiterVolts.toFixed(2)} V`}
                  timeSec={generated.time}
                  traces={fmLimiterTraces}
                  windowDurationSec={rfStageWindowSec}
                  syncReferenceWindowSec={basebandWindowSec}
                  timeUnit="us"
                  height={190}
                  playback={playbackController}
                  theme={theme}
                />
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500 dark:text-slate-400">
                      Phase Differentiator Output:
                    </span>
                    <div className="inline-flex rounded-md border border-slate-200 dark:border-[#243044] p-0.5 bg-slate-100 dark:bg-[#0D1424]">
                      <button
                        type="button"
                        onClick={() => setFmStage6View('vd')}
                        className={`px-2 py-0.5 rounded font-mono text-[11px] cursor-pointer ${
                          fmStage6View === 'vd'
                            ? 'bg-teal-600 text-white font-semibold'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        Vd(t) [V]
                      </button>
                      <button
                        type="button"
                        onClick={() => setFmStage6View('fi')}
                        className={`px-2 py-0.5 rounded font-mono text-[11px] cursor-pointer ${
                          fmStage6View === 'fi'
                            ? 'bg-indigo-600 text-white font-semibold'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        f̂ᵢ(t) [kHz]
                      </button>
                    </div>
                  </div>
                  {fmStage6View === 'vd' ? (
                    <OscilloscopeCanvas
                      title="FM Discriminator Output Vd(t) (Post-LPF)"
                      subtitle={`Centered at V0 = 1.0 V · Slope kd = ${receiver.fmSlopeKdVPerKhz.toFixed(2)} V/kHz`}
                      timeSec={generated.time}
                      traces={fmDiscriminatorTraces}
                      windowDurationSec={basebandWindowSec}
                      syncReferenceWindowSec={basebandWindowSec}
                      timeUnit="ms"
                      height={190}
                      playback={playbackController}
                      theme={theme}
                      referenceLineY={1.0}
                      yUnit="V"
                    />
                  ) : (
                    <OscilloscopeCanvas
                      title="Recovered Instantaneous Frequency f̂ᵢ(t) (Pre-LPF Differentiator)"
                      subtitle={`Estimated via (1/2π) dθ/dt around fc = ${fcKHz.toFixed(0)} kHz`}
                      timeSec={generated.time}
                      traces={fmDemodFreqTraces}
                      windowDurationSec={basebandWindowSec}
                      syncReferenceWindowSec={basebandWindowSec}
                      timeUnit="ms"
                      height={190}
                      playback={playbackController}
                      theme={theme}
                      yBounds={fiBounds}
                      referenceLineY={fcKHz}
                      yUnit="kHz"
                    />
                  )}
                </div>
              </div>
            )
          }
          connectionNext="Subtracting the receiver DC bias and normalizing by receiver sensitivity converts Stage 6's detector output directly into the final recovered message m̂(t) in Stage 7."
          showInlineNav={!showAllStages}
          onPrev={goPrev}
          onNext={goNext}
        />
      )}

      {/* =====================================================================
          STAGE 7: RECOVERED MESSAGE SIGNAL m̂(t)
      ===================================================================== */}
      {isVisible(7) && (
        <StagePedagogicalShell
          stage={7}
          accent="teal"
          highlighted={isHighlighted(7)}
          eyebrow="Stage 7 of 8 · Demodulator Baseband Output"
          title="Recovered Message Signal — m̂(t)"
          headerMetrics={`Baseband Output · Est. Fundamental @ ${fmKHz.toFixed(2)} kHz · Reference Mode: ${analysis.reference}`}
          purpose="Obtain the reconstructed baseband waveform m̂(t) in Volts and examine its spectral purity compared to Stage 1's original message."
          startingPoint={
            isAM ? (
              <>
                DC-blocked, post-LPF envelope voltage <span className="font-mono">v_env(t) − v̄_env</span> from Stage 6.
              </>
            ) : (
              <>
                DC-blocked discriminator voltage <span className="font-mono">V_d(t) − V̄_d</span> from Stage 6.
              </>
            )
          }
          derivation={
            <>
              <DerivationStepCard
                stepLabel="Step 7.1"
                operationTitle="Final Receiver Scaling to Original Message Units (Volts)"
                equation={
                  isAM ? (
                    <>
                      m̂(t) ={' '}
                      <MathTerm accent="teal">
                        {am.mode === 'dsb-sc'
                          ? '(v_LPF(t) − DC) · Aₘ / (g · Aᶜ)'
                          : '(v_env(t) − v̄_env) · Aₘ / (g · Aᶜ · μ)'}
                      </MathTerm>
                    </>
                  ) : (
                    <>
                      m̂(t) = <MathTerm accent="teal">(V_d(t) − V̄_d) / (k_d · k_f)</MathTerm>
                    </>
                  )
                }
                liveNumeric={
                  isAM
                    ? `Divides out channel attenuation g = ${channelGain.toFixed(3)}, carrier Aᶜ = ${generator.acVolts.toFixed(2)} V, and μ = ${am.modulationIndex.toFixed(2)}`
                    : `Divides out discriminator slope k_d = ${receiver.fmSlopeKdVPerKhz.toFixed(2)} V/kHz and FM sensitivity k_f = ${kfKhzPerV.toFixed(2)} kHz/V`
                }
                why="Every multiplicative gain introduced during modulation (kₐ or k_f), propagation (g), and detection (k_d) must be inverted cleanly so m̂(t) matches m(t)'s original amplitude scale."
              />
              <DerivationStepCard
                stepLabel="Step 7.2"
                operationTitle="Decompose Recovered Signal into Signal + Residual Error"
                equation={
                  <>
                    m̂(t) = <MathTerm accent="amber">m(t)</MathTerm> +{' '}
                    <MathTerm accent="rose">n<sub>baseband</sub>(t) + distortion(t)</MathTerm>
                  </>
                }
                liveNumeric={`Recovered Output SNR = ${activeMetrics.outputSnrDb.toFixed(1)} dB · RMSE = ${activeMetrics.rmse.toFixed(4)} V (NRMSE = ${activeMetrics.nrmsePercent.toFixed(2)}%)`}
                why="Any mismatch between m̂(t) and m(t) comes from filtered AWGN noise, finite-window filter skirts, RC ripple/clipping (in AM), or phase-slip clicks below threshold (in FM)."
                showConnectorAfter={false}
              />
            </>
          }
          physicalInterpretation={
            <>
              Compare Stage 7&rsquo;s waveform and spectrum directly with Stage 1: in clean or moderate noise conditions,
              the {fmKHz.toFixed(2)} kHz peak rises sharply out of the noise floor.{' '}
              {isAM && am.modulationIndex > 1 && am.mode === 'dsb-lc'
                ? 'Because μ > 1, envelope folding creates non-linear harmonics (2fₘ, 3fₘ) visible in the recovered spectrum!'
                : !isAM && !fmDemod.isAboveThreshold
                  ? 'Because channel SNR fell below FM threshold (~10 dB), sharp click impulses raise the broadband noise floor across the recovered spectrum!'
                  : 'Notice how cleanly the post-detection LPF rejected high-frequency carrier and out-of-band noise.'}
            </>
          }
          visuals={
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
              <OscilloscopeCanvas
                title="Recovered Baseband Message m̂(t)"
                subtitle={`1.2 ms window · Output SNR = ${activeMetrics.outputSnrDb.toFixed(1)} dB · NRMSE = ${activeMetrics.nrmsePercent.toFixed(1)}%`}
                timeSec={generated.time}
                traces={recoveredTraces}
                windowDurationSec={basebandWindowSec}
                syncReferenceWindowSec={basebandWindowSec}
                timeUnit="ms"
                height={185}
                playback={playbackController}
                theme={theme}
              />
              <SpectrumChart
                title="Recovered Baseband Spectrum |M̂(f)|"
                subtitle={`Expected fundamental at fm = ${fmKHz.toFixed(2)} kHz`}
                badgeLabel={`SNR_out = ${activeMetrics.outputSnrDb.toFixed(1)} dB`}
                badgeTone={activeMetrics.outputSnrDb >= 15 ? 'success' : 'warning'}
                barColor="#14B8A6"
                data={recoveredSpectrumData}
                scale={analysis.scale}
                caption={`Any spectral energy outside ${fmKHz.toFixed(2)} kHz (for cosine) represents noise or nonlinear distortion.`}
                height={185}
              />
            </div>
          }
          connectionNext="Finally, in Stage 8 we place Stage 7's recovered output m̂(t) directly on top of Stage 1's original input m(t) to inspect error e(t), scaling, ripple, and overall fidelity."
          showInlineNav={!showAllStages}
          onPrev={goPrev}
          onNext={goNext}
        />
      )}

      {/* =====================================================================
          STAGE 8: FINAL COMPARISON BETWEEN ORIGINAL m(t) AND RECOVERED m̂(t)
      ===================================================================== */}
      {isVisible(8) && (
        <StagePedagogicalShell
          stage={8}
          accent={isAM ? 'blue' : 'emerald'}
          highlighted={isHighlighted(8)}
          eyebrow="Stage 8 of 8 · End-to-End Fidelity Verification"
          title="Final Comparison — Original m(t) vs. Recovered m̂(t)"
          headerMetrics={`Output SNR = ${activeMetrics.outputSnrDb.toFixed(1)} dB · NRMSE = ${activeMetrics.nrmsePercent.toFixed(2)}% · MSE = ${activeMetrics.mse.toExponential(2)} V²`}
          purpose="Measure how faithfully the entire 8-stage communication system preserved the original message, diagnosing every source of error."
          startingPoint={
            <>
              Original message <span className="font-mono">m(t)</span> (Stage 1) and recovered output{' '}
              <span className="font-mono">m̂(t)</span> (Stage 7), evaluated over the steady-state interior window (trimming 5% FFT filter edges).
            </>
          }
          derivation={
            <>
              <DerivationStepCard
                stepLabel="Step 8.1"
                operationTitle="Compute Instantaneous Error Signal e(t)"
                equation={
                  <>
                    e(t) = <MathTerm accent="amber">m(t)</MathTerm> − <MathTerm accent="teal">m̂(t)</MathTerm>
                  </>
                }
                liveNumeric={`Reference alignment: '${analysis.reference}' (${analysis.reference === 'scaled' ? 'least-squares DC + gain fit applied' : 'raw direct voltage comparison'}) · Peak error reflects noise + ripple + phase lag`}
                why="Subtracting the two waveforms point-by-point isolates every artifact introduced by modulation, channel noise, and receiver imperfections."
              />
              <DerivationStepCard
                stepLabel="Step 8.2"
                operationTitle="Quantify Distortion via NRMSE (%) & Output SNR (dB)"
                equation={
                  <>
                    NRMSE = <MathTerm accent="rose">(√MSE / (max m − min m)) × 100%</MathTerm>, &nbsp;&nbsp;SNR<sub>out</sub> ={' '}
                    <MathTerm accent="emerald">10 log₁₀(Pₘ / MSE)</MathTerm>
                  </>
                }
                liveNumeric={`RMSE = ${activeMetrics.rmse.toFixed(4)} V · NRMSE = ${activeMetrics.nrmsePercent.toFixed(2)}% · Output SNR = ${activeMetrics.outputSnrDb.toFixed(1)} dB (Input RX SNR = ${rxSnrDisplay})`}
                why="NRMSE expresses recovery error as a percentage of total signal swing (lower is better), while Output SNR compares useful signal power to residual error power in decibels (higher is better)."
                showConnectorAfter={false}
              />
            </>
          }
          physicalInterpretation={
            <div className="space-y-1.5">
              <p>
                Looking at the overlay below, tight overlap between the solid amber <span className="font-mono">m(t)</span>{' '}
                and dashed {isAM ? 'blue' : 'emerald'} <span className="font-mono">m̂(t)</span> confirms accurate end-to-end
                recovery. Small remaining discrepancies come from real DSP physics:
              </p>
              <ul className="list-disc pl-5 space-y-0.5 text-xs">
                <li>
                  <strong>Amplitude &amp; Alignment:</strong> Receiver scaling compensates channel gain <span className="font-mono">g</span> and modulation index, while Stage 6 zero-phase filters avoid group delay distortion (in AM, the RC half-period lag <span className="font-mono">T_d/2</span> is also compensated).
                </li>
                <li>
                  <strong>{isAM ? 'AM Envelope Distortion / Noise:' : 'FM Threshold & Noise Suppression:'}</strong>{' '}
                  {isAM
                    ? am.modulationIndex > 1 && am.mode === 'dsb-lc'
                      ? 'Overmodulation (μ > 1) folds negative valleys upward — raise carrier offset or lower μ ≤ 1.0 to remove distortion.'
                      : !amDemod.isValidTau
                        ? 'Current RC time constant τ introduces carrier ripple or diagonal clipping.'
                        : 'In AM, passband AWGN enters the envelope directly; output SNR scales nearly 1-for-1 with channel SNR.'
                    : fmDemod.isAboveThreshold
                      ? `Above FM threshold (~10 dB), wideband FM suppresses noise cleanly (Output SNR ${fmMetrics.outputSnrDb.toFixed(1)} dB vs AM ${amMetrics.outputSnrDb.toFixed(1)} dB right now!).`
                      : `Below FM threshold (~10 dB), 2π phase slips create impulsive spikes that pull FM NRMSE up sharply while AM degrades more gradually.`}
                </li>
              </ul>
            </div>
          }
          visuals={
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
              <OscilloscopeCanvas
                title="Original m(t) Overlaid with Recovered m̂(t)"
                subtitle={`Amber = m(t) · Dashed = m̂(t) · Output SNR = ${activeMetrics.outputSnrDb.toFixed(1)} dB`}
                timeSec={generated.time}
                traces={comparisonOverlayTraces}
                windowDurationSec={basebandWindowSec}
                syncReferenceWindowSec={basebandWindowSec}
                timeUnit="ms"
                height={195}
                playback={playbackController}
                theme={theme}
              />
              <OscilloscopeCanvas
                title="Residual Error Signal e(t) = m(t) − m̂(t)"
                subtitle={`RMSE = ${activeMetrics.rmse.toFixed(4)} V · NRMSE = ${activeMetrics.nrmsePercent.toFixed(2)}%`}
                timeSec={generated.time}
                traces={errorTrace}
                windowDurationSec={basebandWindowSec}
                syncReferenceWindowSec={basebandWindowSec}
                timeUnit="ms"
                height={195}
                playback={playbackController}
                theme={theme}
              />
            </div>
          }
          connectionNext={
            isAM
              ? `Journey complete: m(t) → c(t) → [1+kₐm(t)] → s_AM(t) → r_AM(t) → Envelope Detector → m̂(t). Switch the AM/FM toggle at the top to walk through FM's phase calculus pipeline, or adjust channel presets to compare robustness!`
              : `Journey complete: m(t) → c(t) → ∫fᵢ(τ)dτ → s_FM(t) → r_FM(t) → Limiter + Differentiator → m̂(t). Compare FM's ${fmMetrics.outputSnrDb.toFixed(1)} dB Output SNR against AM's ${amMetrics.outputSnrDb.toFixed(1)} dB across Clean, Moderate, and Weak Signal presets!`
          }
          showInlineNav={!showAllStages}
          onPrev={goPrev}
          onNext={goNext}
        />
      )}
    </div>
  );
}
