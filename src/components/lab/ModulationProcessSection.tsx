import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Layers,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { useSimulation } from '../../hooks/useSimulation';
import { computeOneSidedSpectrum } from '../../simulation/fft';
import { ModulationProcessStep } from '../../types/simulation';
import { OscilloscopeCanvas } from '../charts/OscilloscopeCanvas';
import { SpectrumChart } from '../charts/SpectrumChart';
import { PanelCard, StatusBadge } from '../common/UIPrimitives';

const STEPS: {
  step: ModulationProcessStep;
  shortTitle: string;
  label: string;
}[] = [
  { step: 1, shortTitle: 'Message', label: 'Step 1: Message m(t)' },
  { step: 2, shortTitle: 'Carrier', label: 'Step 2: Carrier c(t)' },
  { step: 3, shortTitle: 'Operation', label: 'Step 3: Math Operation' },
  { step: 4, shortTitle: 'Output', label: 'Step 4: Modulated Output' },
];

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
  } = useSimulation();

  const [activeStep, setActiveStep] = useState<ModulationProcessStep>(1);
  const [showAllStages, setShowAllStages] = useState(false);

  const isAM = activeLabTech === 'am';
  const { generator, am, fm, analysis } = config;
  const { generated, amMod, fmMod } = simulation;

  const fmKHz = generator.fmHz / 1000;
  const fcKHz = generator.fcHz / 1000;
  const ka = amMod.sensitivityPerV;
  const kfKhzPerV = fmMod.sensitivityHzPerV / 1000;
  const devKHz = fmMod.deviationHz / 1000;

  // Time windows: baseband = 1.2 ms (~4.8 cycles at 4 kHz), RF carrier = 100 us (10 cycles at 100 kHz)
  const basebandWindowSec = 0.0012;
  const carrierWindowSec = 0.0001;

  // Spectra for Step 1 (Message), Step 2 (Carrier), and Step 4 (Modulated Output)
  const messageSpectrumData = useMemo(() => {
    const spec = computeOneSidedSpectrum(
      generated.message,
      generator.fsHz,
      analysis.fftSize,
      analysis.window,
      analysis.scale
    );
    const maxF = Math.max(12, fmKHz * 3.5);
    const rows: { freqKHz: number; mag: number }[] = [];
    for (let i = 0; i < spec.freqsKHz.length; i++) {
      const f = spec.freqsKHz[i];
      if (f <= maxF) {
        rows.push({ freqKHz: Number(f.toFixed(1)), mag: Number(spec.magnitudes[i].toFixed(4)) });
      }
    }
    return rows;
  }, [generated.message, generator.fsHz, analysis.fftSize, analysis.window, analysis.scale, fmKHz]);

  const carrierSpectrumData = useMemo(() => {
    const spec = computeOneSidedSpectrum(
      generated.carrier,
      generator.fsHz,
      analysis.fftSize,
      analysis.window,
      analysis.scale
    );
    const minF = Math.max(0, fcKHz - 20);
    const maxF = fcKHz + 20;
    const rows: { freqKHz: number; mag: number }[] = [];
    for (let i = 0; i < spec.freqsKHz.length; i++) {
      const f = spec.freqsKHz[i];
      if (f >= minF && f <= maxF) {
        rows.push({ freqKHz: Number(f.toFixed(1)), mag: Number(spec.magnitudes[i].toFixed(4)) });
      }
    }
    return rows;
  }, [generated.carrier, generator.fsHz, analysis.fftSize, analysis.window, analysis.scale, fcKHz]);

  const modulatedSpectrumData = useMemo(() => {
    const sig = isAM ? amMod.modulated : fmMod.modulated;
    const spec = computeOneSidedSpectrum(
      sig,
      generator.fsHz,
      analysis.fftSize,
      analysis.window,
      analysis.scale
    );
    const spanKHz = isAM ? 20 : Math.max(25, devKHz * 2 + fmKHz * 3);
    const minF = Math.max(0, fcKHz - spanKHz);
    const maxF = fcKHz + spanKHz;
    const rows: { freqKHz: number; mag: number }[] = [];
    for (let i = 0; i < spec.freqsKHz.length; i++) {
      const f = spec.freqsKHz[i];
      if (f >= minF && f <= maxF) {
        rows.push({ freqKHz: Number(f.toFixed(1)), mag: Number(spec.magnitudes[i].toFixed(4)) });
      }
    }
    return rows;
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

  // Convert instantaneous frequency Hz -> kHz for clean oscilloscope plotting
  const instantaneousFreqKHz = useMemo(() => {
    const out = new Float64Array(fmMod.instantaneousFreqHz.length);
    for (let i = 0; i < out.length; i++) {
      out[i] = fmMod.instantaneousFreqHz[i] / 1000;
    }
    return out;
  }, [fmMod.instantaneousFreqHz]);

  const fiBounds = useMemo<[number, number]>(() => {
    const pad = Math.max(2, Math.ceil(devKHz * 1.4));
    return [fcKHz - pad, fcKHz + pad];
  }, [fcKHz, devKHz]);

  const amCtrlBounds = useMemo<[number, number]>(() => {
    if (am.mode === 'dsb-sc') return [-1.5, 1.5];
    const maxV = Math.max(2.0, Math.ceil((1 + am.modulationIndex + 0.35) * 2) / 2);
    const minV = am.modulationIndex > 1 ? -Math.max(0.75, Math.ceil((am.modulationIndex - 0.65) * 2) / 2) : -0.25;
    return [minV, maxV];
  }, [am.mode, am.modulationIndex]);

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
        label: 'm(t) ref',
        data: generated.message,
        color: '#F59E0B',
        lineWidth: 1.3,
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
              lineWidth: 1.65,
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

  const isVisible = (step: ModulationProcessStep) => showAllStages || activeStep === step;
  const isHighlighted = (step: ModulationProcessStep) => !showAllStages && activeStep === step;

  const amRegimeText =
    am.mode === 'dsb-sc'
      ? 'DSB-SC (Suppressed Carrier)'
      : amMod.regime === 'over'
        ? 'Over-Modulation (μ > 1)'
        : amMod.regime === 'critical'
          ? '100% Critical Modulation (μ = 1)'
          : 'Under-Modulation (μ < 1)';

  return (
    <div className="space-y-4">
      {/* Header & Interactive Step Controller */}
      <PanelCard className="p-4 space-y-3.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="text-xs font-mono text-blue-600 dark:text-blue-400">
              Modulation Process · Step-by-Step Signal Construction
            </div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              {isAM
                ? 'How Conventional AM Shapes Carrier Amplitude'
                : 'How FM Modulates Carrier Phase & Instantaneous Frequency'}
            </h2>
            <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-400 max-w-3xl">
              {isAM
                ? 'Trace the live DSP equations from baseband m(t) and carrier c(t) through the amplitude-control factor [1 + ka·m(t)] to the final AM waveform.'
                : 'Trace how m(t) shifts instantaneous frequency fi(t) = fc + kf·m(t), integrates into carrier phase deviation φ(t), and compresses/stretches constant-amplitude carrier cycles.'}
            </p>
          </div>

          {/* Synchronized Playback + View Toggle */}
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
              <span>{showAllStages ? 'Step-by-Step' : 'All 4 Stages'}</span>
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

        {/* Interactive 4-Step Walkthrough Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {STEPS.map((s) => {
            const active = !showAllStages && activeStep === s.step;
            return (
              <button
                key={s.step}
                type="button"
                onClick={() => {
                  setShowAllStages(false);
                  setActiveStep(s.step);
                }}
                className={`rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                  active
                    ? isAM
                      ? 'border-blue-500 bg-blue-500/10 text-blue-700 dark:text-blue-200'
                      : 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200'
                    : 'border-slate-200 dark:border-[#243044] bg-slate-50/70 dark:bg-[#0D1424] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <div className="text-[11px] font-mono opacity-80">Step {s.step} of 4</div>
                <div className="text-xs font-semibold truncate">{s.shortTitle}</div>
              </button>
            );
          })}
        </div>

        {/* Stepper Previous / Next + Regime Quick Presets */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-[#1E293B]">
          {isAM ? (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-slate-500 font-medium">Test AM Regimes:</span>
              <button
                type="button"
                onClick={() => updateAM({ mode: 'dsb-lc', modulationIndex: 0.5 })}
                className={`rounded-md border px-2.5 py-1 text-xs font-mono cursor-pointer ${
                  am.mode === 'dsb-lc' && am.modulationIndex === 0.5
                    ? 'border-blue-500 bg-blue-500/15 text-blue-600 dark:text-blue-300 font-semibold'
                    : 'border-slate-200 dark:border-[#243044] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
                }`}
              >
                Under (μ=0.5)
              </button>
              <button
                type="button"
                onClick={() => updateAM({ mode: 'dsb-lc', modulationIndex: 1.0 })}
                className={`rounded-md border px-2.5 py-1 text-xs font-mono cursor-pointer ${
                  am.mode === 'dsb-lc' && am.modulationIndex === 1.0
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 font-semibold'
                    : 'border-slate-200 dark:border-[#243044] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
                }`}
              >
                100% (μ=1.0)
              </button>
              <button
                type="button"
                onClick={() => updateAM({ mode: 'dsb-lc', modulationIndex: 1.35 })}
                className={`rounded-md border px-2.5 py-1 text-xs font-mono cursor-pointer ${
                  am.mode === 'dsb-lc' && am.modulationIndex > 1.0
                    ? 'border-amber-500 bg-amber-500/15 text-amber-600 dark:text-amber-300 font-semibold'
                    : 'border-slate-200 dark:border-[#243044] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
                }`}
              >
                Over-Mod (μ=1.35)
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-slate-500 font-medium">Test FM Regimes:</span>
              <button
                type="button"
                onClick={() => updateFM({ deviationHz: 1000 })}
                className={`rounded-md border px-2.5 py-1 text-xs font-mono cursor-pointer ${
                  fm.deviationHz <= 1200
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 font-semibold'
                    : 'border-slate-200 dark:border-[#243044] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
                }`}
              >
                NBFM (Δf=1 kHz)
              </button>
              <button
                type="button"
                onClick={() => updateFM({ deviationHz: 5000 })}
                className={`rounded-md border px-2.5 py-1 text-xs font-mono cursor-pointer ${
                  fm.deviationHz === 5000
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 font-semibold'
                    : 'border-slate-200 dark:border-[#243044] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
                }`}
              >
                Nominal (Δf=5 kHz)
              </button>
              <button
                type="button"
                onClick={() => updateFM({ deviationHz: 12000 })}
                className={`rounded-md border px-2.5 py-1 text-xs font-mono cursor-pointer ${
                  fm.deviationHz >= 10000
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 font-semibold'
                    : 'border-slate-200 dark:border-[#243044] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
                }`}
              >
                Wideband (Δf=12 kHz)
              </button>
            </div>
          )}

          {!showAllStages && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={activeStep === 1}
                onClick={() => setActiveStep((s) => Math.max(1, s - 1) as ModulationProcessStep)}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-[#243044] px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Prev</span>
              </button>
              <button
                type="button"
                disabled={activeStep === 4}
                onClick={() => setActiveStep((s) => Math.min(4, s + 1) as ModulationProcessStep)}
                className="inline-flex items-center gap-1 rounded-md border border-blue-500/40 bg-blue-500/10 px-2.5 py-1 text-xs font-semibold text-blue-600 dark:text-blue-300 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <span>Next Step</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </PanelCard>

      {/* STEP 1: ORIGINAL MESSAGE SIGNAL */}
      {isVisible(1) && (
        <div
          className={`space-y-3 rounded-xl border p-4 transition-colors ${
            isHighlighted(1)
              ? 'border-amber-500/50 bg-amber-500/5'
              : 'border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#101726]'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="text-xs font-mono text-amber-600 dark:text-amber-400">
                Step 1 · Baseband Information Signal
              </div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                Original Message Signal — m(t) = A<sub>m</sub> cos(2π f<sub>m</sub> t)
              </h3>
            </div>
            <div className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              f<sub>m</sub> = {fmKHz.toFixed(2)} kHz · A<sub>m</sub> = {generator.amVolts.toFixed(2)} V · W ={' '}
              {fmKHz.toFixed(2)} kHz ({generator.waveform})
            </div>
          </div>

          <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
            The low-frequency baseband message sits near <span className="font-mono">0 Hz</span> (3–5 kHz educational
            audio band). Because <span className="font-mono">f_m = {fmKHz.toFixed(2)} kHz</span> is far too low for
            practical wireless antennas and would collide with other stations in baseband, we must imprint{' '}
            <span className="font-mono">m(t)</span> onto a high-frequency carrier.
          </p>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
            <OscilloscopeCanvas
              title="Time-Domain Message m(t)"
              subtitle={`1.2 ms baseband window · Am = ${generator.amVolts.toFixed(2)} V · fm = ${fmKHz.toFixed(2)} kHz`}
              timeSec={generated.time}
              traces={messageTraces}
              windowDurationSec={basebandWindowSec}
              syncReferenceWindowSec={basebandWindowSec}
              timeUnit="ms"
              height={180}
              playback={playbackController}
              theme={theme}
            />
            <SpectrumChart
              title="Baseband Message Spectrum |M(f)|"
              subtitle={`Fundamental at fm = ${fmKHz.toFixed(2)} kHz · Message Bandwidth W = ${fmKHz.toFixed(2)} kHz`}
              badgeLabel={`W = ${fmKHz.toFixed(1)} kHz`}
              badgeTone="warning"
              barColor="#F59E0B"
              data={messageSpectrumData}
              scale={analysis.scale}
              caption={
                generator.waveform === 'sine'
                  ? `Pure cosine concentrates all baseband energy at f = ${fmKHz.toFixed(2)} kHz.`
                  : `${generator.waveform} wave produces fundamental at ${fmKHz.toFixed(2)} kHz plus odd/integer harmonics.`
              }
              height={180}
            />
          </div>
        </div>
      )}

      {/* STEP 2: UNMODULATED CARRIER SIGNAL */}
      {isVisible(2) && (
        <div
          className={`space-y-3 rounded-xl border p-4 transition-colors ${
            isHighlighted(2)
              ? 'border-cyan-500/50 bg-cyan-500/5'
              : 'border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#101726]'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="text-xs font-mono text-cyan-600 dark:text-cyan-400">
                Step 2 · High-Frequency RF Carrier (Scaled Educational Frequency)
              </div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                Unmodulated Carrier — c(t) = A<sub>c</sub> cos(2π f<sub>c</sub> t)
              </h3>
            </div>
            <div className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              f<sub>c</sub> = {fcKHz.toFixed(0)} kHz · A<sub>c</sub> = {generator.acVolts.toFixed(2)} V · f<sub>c</sub>/f
              <sub>m</sub> = {(generator.fcHz / generator.fmHz).toFixed(1)}×
            </div>
          </div>

          <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
            The carrier is a pure, constant-amplitude, constant-frequency sinusoid oscillating{' '}
            <span className="font-mono">{(generator.fcHz / generator.fmHz).toFixed(1)}×</span> faster than the message.
            By itself it carries zero information—its spectrum is a single sharp line at{' '}
            <span className="font-mono">f_c = {fcKHz.toFixed(0)} kHz</span>. Note that{' '}
            <span className="font-mono">{fcKHz.toFixed(0)} kHz</span> is a scaled educational carrier (real commercial
            broadcasts use 530–1700 kHz AM and 88–108 MHz FM).
          </p>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
            <OscilloscopeCanvas
              title="Time-Domain Carrier c(t) (100 μs RF Zoom)"
              subtitle={`100 μs window (${(fcKHz * 0.1).toFixed(0)} cycles) · Ac = ${generator.acVolts.toFixed(2)} V · Constant amplitude & spacing`}
              timeSec={generated.time}
              traces={carrierTraces}
              windowDurationSec={carrierWindowSec}
              syncReferenceWindowSec={basebandWindowSec}
              timeUnit="us"
              height={180}
              playback={playbackController}
              theme={theme}
            />
            <SpectrumChart
              title="Carrier Spectrum |C(f)|"
              subtitle={`Single spectral line centered at fc = ${fcKHz.toFixed(0)} kHz`}
              badgeLabel={`fc = ${fcKHz.toFixed(0)} kHz`}
              badgeTone="success"
              barColor="#06B6D4"
              data={carrierSpectrumData}
              scale={analysis.scale}
              caption={`Unmodulated carrier energy sits exclusively at fc = ${fcKHz.toFixed(0)} kHz with zero sidebands.`}
              height={180}
            />
          </div>
        </div>
      )}

      {/* STEP 3: MATHEMATICAL MODULATION OPERATION */}
      {isVisible(3) && (
        <div
          className={`space-y-3 rounded-xl border p-4 transition-colors ${
            isHighlighted(3)
              ? isAM
                ? 'border-blue-500/50 bg-blue-500/5'
                : 'border-emerald-500/50 bg-emerald-500/5'
              : 'border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#101726]'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="text-xs font-mono text-purple-600 dark:text-purple-400">
                Step 3 · Intermediate Mathematical Operation
              </div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                {isAM
                  ? am.mode === 'dsb-sc'
                    ? 'DSB-SC Multiplication: s(t) = Ac · m_norm(t) · cos(2π fc t)'
                    : 'AM Amplitude-Control Signal: 1 + ka · m(t)'
                  : 'FM Instantaneous Frequency fi(t) & Integrated Phase φ(t)'}
              </h3>
            </div>
            {isAM ? (
              <StatusBadge
                tone={am.mode === 'dsb-lc' && amMod.regime === 'over' ? 'warning' : 'info'}
                label={amRegimeText}
              />
            ) : (
              <StatusBadge
                tone="success"
                label={`Δf = ${devKHz.toFixed(1)} kHz · β = ${fmMod.beta.toFixed(2)}`}
              />
            )}
          </div>

          {isAM ? (
            <>
              {/* Exact AM Equation & 5-Step Operational Breakdown */}
              <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0D1424] p-3 space-y-2">
                <div className="font-serif text-base sm:text-lg text-slate-900 dark:text-slate-100 overflow-x-auto whitespace-nowrap">
                  s<sub>AM</sub>(t) = A<sub>c</sub> [ 1 + k<sub>a</sub> m(t) ] cos(2π f<sub>c</sub> t)
                  <span className="ml-4 text-xs sm:text-sm font-mono text-blue-600 dark:text-blue-400">
                    k<sub>a</sub> = {ka.toFixed(2)} V⁻¹ · μ = k<sub>a</sub>A<sub>m</sub> = {am.modulationIndex.toFixed(2)}
                  </span>
                </div>
                <ol className="grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <li className="rounded-md bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-[#1E293B] p-2">
                    <span className="font-mono font-semibold text-amber-500 block">1. Message</span>
                    Take baseband m(t) (peak {generator.amVolts.toFixed(1)} V).
                  </li>
                  <li className="rounded-md bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-[#1E293B] p-2">
                    <span className="font-mono font-semibold text-purple-500 block">2. Scale by ka</span>
                    Multiply by k<sub>a</sub> = {ka.toFixed(2)} V⁻¹ (swing ±{am.modulationIndex.toFixed(2)}).
                  </li>
                  <li className="rounded-md bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-[#1E293B] p-2">
                    <span className="font-mono font-semibold text-blue-500 block">3. Add Offset 1</span>
                    Form 1 + k<sub>a</sub>m(t) ∈ [{(1 - am.modulationIndex).toFixed(2)}, {(1 + am.modulationIndex).toFixed(2)}].
                  </li>
                  <li className="rounded-md bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-[#1E293B] p-2">
                    <span className="font-mono font-semibold text-cyan-500 block">4. Multiply c(t)</span>
                    Multiply carrier A<sub>c</sub>cos(2πf<sub>c</sub>t) by the control factor.
                  </li>
                  <li className="rounded-md bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-[#1E293B] p-2">
                    <span className="font-mono font-semibold text-emerald-500 block">5. AM Output</span>
                    Amplitude follows m(t); carrier frequency stays fixed at {fcKHz.toFixed(0)} kHz.
                  </li>
                </ol>
              </div>

              {am.mode === 'dsb-lc' && am.modulationIndex > 1.0 && (
                <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
                  <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <strong>Over-Modulation Detected (μ = {am.modulationIndex.toFixed(2)} &gt; 1):</strong> Notice that{' '}
                    <span className="font-mono">1 + ka·m(t)</span> dips below <span className="font-mono">0</span> (down
                    to <span className="font-mono">{(1 - am.modulationIndex).toFixed(2)}</span>), reversing carrier
                    phase by 180°. A conventional diode envelope detector can only measure{' '}
                    <span className="font-mono">|1 + ka·m(t)|</span> and therefore produces severe envelope-folding
                    distortion; faithful recovery requires <strong>coherent (synchronous) detection</strong>.
                  </div>
                </div>
              )}

              <OscilloscopeCanvas
                title={
                  am.mode === 'dsb-sc'
                    ? 'Normalized Message Control Signal m_norm(t) (DSB-SC)'
                    : 'Amplitude-Control Signal 1 + ka·m(t) vs. Message m(t)'
                }
                subtitle={
                  am.mode === 'dsb-sc'
                    ? 'No DC carrier offset (crosses 0 every cycle -> requires coherent demodulation)'
                    : `Offset at 1.0 · Min = ${(1 - am.modulationIndex).toFixed(2)}, Max = ${(1 + am.modulationIndex).toFixed(2)} · Must stay >= 0 for clean envelope detection`
                }
                timeSec={generated.time}
                traces={amControlTraces}
                windowDurationSec={basebandWindowSec}
                syncReferenceWindowSec={basebandWindowSec}
                timeUnit="ms"
                height={190}
                playback={playbackController}
                theme={theme}
                yBounds={amCtrlBounds}
                referenceLineY={0}
                yUnit="norm"
              />
            </>
          ) : (
            <>
              {/* Exact FM Equations & 5-Step Operational Breakdown */}
              <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0D1424] p-3 space-y-2">
                <div className="font-serif text-base sm:text-lg text-slate-900 dark:text-slate-100 overflow-x-auto whitespace-nowrap">
                  f<sub>i</sub>(t) = f<sub>c</sub> + k<sub>f</sub> m(t), &nbsp;&nbsp; s<sub>FM</sub>(t) = A<sub>c</sub>{' '}
                  cos[ 2π f<sub>c</sub> t + 2π k<sub>f</sub> ∫<sub>0</sub>
                  <sup>t</sup> m(τ) dτ ]
                </div>
                <div className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                  k<sub>f</sub> = {kfKhzPerV.toFixed(2)} kHz/V · Δf = k<sub>f</sub>A<sub>m</sub> = {devKHz.toFixed(1)}{' '}
                  kHz · β = Δf / f<sub>m</sub> = {fmMod.beta.toFixed(2)} rad · f<sub>i</sub>(t) ∈ [
                  {(fmMod.minFreqHz / 1000).toFixed(1)}, {(fmMod.maxFreqHz / 1000).toFixed(1)}] kHz
                </div>
                <ol className="grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <li className="rounded-md bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-[#1E293B] p-2">
                    <span className="font-mono font-semibold text-amber-500 block">1. Message</span>
                    Take baseband m(t) (peak ±{generator.amVolts.toFixed(1)} V).
                  </li>
                  <li className="rounded-md bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-[#1E293B] p-2">
                    <span className="font-mono font-semibold text-emerald-500 block">2. Scale by kf</span>
                    Multiply by k<sub>f</sub> = {kfKhzPerV.toFixed(2)} kHz/V → ±{devKHz.toFixed(1)} kHz swing.
                  </li>
                  <li className="rounded-md bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-[#1E293B] p-2">
                    <span className="font-mono font-semibold text-cyan-500 block">3. Add fc</span>
                    f<sub>i</sub>(t) = {fcKHz.toFixed(0)} kHz + k<sub>f</sub>m(t): m &gt; 0 raises f<sub>i</sub>, m &lt; 0 lowers f<sub>i</sub>.
                  </li>
                  <li className="rounded-md bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-[#1E293B] p-2">
                    <span className="font-mono font-semibold text-purple-500 block">4. Integrate Phase</span>
                    Numerically integrate φ(t) = 2πk<sub>f</sub>∫m(τ)dτ (trapezoidal rule).
                  </li>
                  <li className="rounded-md bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-[#1E293B] p-2">
                    <span className="font-mono font-semibold text-blue-500 block">5. Constant-Amp FM</span>
                    Evaluate A<sub>c</sub>cos[2πf<sub>c</sub>t + φ(t)] with constant ±{generator.acVolts.toFixed(1)} V envelope.
                  </li>
                </ol>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                <OscilloscopeCanvas
                  title="Instantaneous Frequency fi(t) = fc + kf·m(t)"
                  subtitle={`Swings from ${(fmMod.minFreqHz / 1000).toFixed(1)} kHz (when m < 0) to ${(fmMod.maxFreqHz / 1000).toFixed(1)} kHz (when m > 0)`}
                  timeSec={generated.time}
                  traces={fmInstFreqTraces}
                  windowDurationSec={basebandWindowSec}
                  syncReferenceWindowSec={basebandWindowSec}
                  timeUnit="ms"
                  height={180}
                  playback={playbackController}
                  theme={theme}
                  yBounds={fiBounds}
                  referenceLineY={fcKHz}
                  yUnit="kHz"
                />
                <OscilloscopeCanvas
                  title="Integrated Phase Deviation φ(t) = 2π kf ∫ m(τ) dτ"
                  subtitle={`Peak phase excursion β = ${fmMod.beta.toFixed(2)} rad (for cosine message, integral is sine shifted 90°)`}
                  timeSec={generated.time}
                  traces={fmPhaseTraces}
                  windowDurationSec={basebandWindowSec}
                  syncReferenceWindowSec={basebandWindowSec}
                  timeUnit="ms"
                  height={180}
                  playback={playbackController}
                  theme={theme}
                  yUnit="rad"
                />
              </div>
            </>
          )}
        </div>
      )}

      {/* STEP 4: FINAL MODULATED OUTPUT & SPECTRUM */}
      {isVisible(4) && (
        <div
          className={`space-y-3 rounded-xl border p-4 transition-colors ${
            isHighlighted(4)
              ? isAM
                ? 'border-blue-500/50 bg-blue-500/5'
                : 'border-emerald-500/50 bg-emerald-500/5'
              : 'border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#101726]'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div
                className={`text-xs font-mono ${
                  isAM ? 'text-blue-600 dark:text-blue-400' : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                Step 4 · Final Transmitted Passband Signal
              </div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                {isAM ? 'Resulting AM Waveform sAM(t) & Spectrum' : 'Resulting Constant-Amplitude FM Waveform sFM(t) & Spectrum'}
              </h3>
            </div>
            <div className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              {isAM
                ? `BW = 2fm = ${(amMod.bandwidthHz / 1000).toFixed(1)} kHz · η = ${amMod.efficiencyPercent.toFixed(1)}%`
                : `Carson BW = ${(fmMod.carsonBandwidthHz / 1000).toFixed(1)} kHz · P_FM = ${fmMod.powerW.toFixed(3)} W`}
            </div>
          </div>

          <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
            {isAM
              ? `Compare the RF cycles below with Step 2: the spacing between zero crossings stays fixed at Tc = ${(1000 / fcKHz).toFixed(1)} μs (constant frequency), while the carrier height expands and shrinks smoothly along the ±Envelope contour (amplitude modulation). In frequency, multiplying by m(t) creates symmetric sidebands at fc ± fm.`
              : `Compare the RF cycles below with Step 2: the peak envelope stays strictly constant at ±${generator.acVolts.toFixed(2)} V (constant amplitude), while carrier cycles compress closer together when m(t) > 0 and stretch farther apart when m(t) < 0. In frequency, phase modulation spreads energy into Bessel sidebands spanning Carson's bandwidth 2(Δf + fm).`}
          </p>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
            <OscilloscopeCanvas
              title={isAM ? 'Modulated AM Signal sAM(t) (100 μs RF Zoom)' : 'Modulated FM Signal sFM(t) (100 μs RF Zoom)'}
              subtitle={
                isAM
                  ? `Constant cycle spacing (fc = ${fcKHz.toFixed(0)} kHz); envelope tracks Ac[1 + ka·m(t)]`
                  : `Constant amplitude ±${generator.acVolts.toFixed(2)} V; cycle spacing shifts with fi(t)`
              }
              timeSec={generated.time}
              traces={modulatedOutputTraces}
              windowDurationSec={carrierWindowSec}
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
                  ? `Carrier at ${fcKHz.toFixed(0)} kHz flanked by LSB (${(fcKHz - fmKHz).toFixed(1)} kHz) and USB (${(fcKHz + fmKHz).toFixed(1)} kHz).`
                  : `Bessel sidebands spaced by ${fmKHz.toFixed(1)} kHz around ${fcKHz.toFixed(0)} kHz (|J0|=${fmMod.besselCoefficients[0].toFixed(2)}, |J1|=${fmMod.besselCoefficients[1].toFixed(2)}, |J2|=${fmMod.besselCoefficients[2].toFixed(2)}).`
              }
              height={195}
            />
          </div>
        </div>
      )}
    </div>
  );
}
