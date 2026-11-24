import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
} from 'lucide-react';
import { PlaybackController } from '../../hooks/useSimulation';
import {
  ActiveLabTechnology,
  AMMode,
  MessageSourceMode,
  SpectrumData,
  SpectrumScale,
} from '../../types/simulation';
import { OscilloscopeCanvas } from '../charts/OscilloscopeCanvas';
import { SpectrumAnnotation, SpectrumChart, SpectrumMarker } from '../charts/SpectrumChart';
import { HelpTooltip, StatusBadge } from '../common/UIPrimitives';

export interface PipelineVisualData {
  sourceMode: MessageSourceMode;
  technology: ActiveLabTechnology;
  /** Shared discrete-time axis (seconds) for all five waveform panels */
  timeSec: Float64Array;
  sampleRateHz: number;
  // Panel 1 & 2: Input Signals
  message: Float64Array;
  carrier: Float64Array;
  // Panel 3 & 4: Modulated & Received Channel Signals
  modulated: Float64Array;
  upperEnvelope?: Float64Array;
  lowerEnvelope?: Float64Array;
  received: Float64Array;
  // Panel 5: Recovered Message (aligned with `message` on `timeSec`)
  recovered: Float64Array;
  // Optional Educational Intermediate Trace
  amAmplitudeControlV?: Float64Array; // Ac * [1 + ka * m(t)] (V)
  fmInstantaneousFreqHz?: Float64Array; // fi(t) = fc + kf * m(t) (Hz)
  // Panel 6: Real FFT Spectrum of the modulated signal (plus optional baseband voice spectrum)
  modulatedSpectrum: SpectrumData;
  basebandRecoveredSpectrum?: SpectrumData;
  spectrumScale: SpectrumScale;
  fftSize: number;
  // Engineering Parameters & Measured Metrics
  fcHz: number;
  fmHz: number; // Synthetic fm or Voice bandwidth limit W
  acVolts: number;
  amVolts: number;
  waveformLabel: string;
  // AM-specific
  amMode: AMMode;
  modulationIndex: number;
  amRegime: 'under' | 'critical' | 'over';
  amBandwidthHz: number;
  // FM-specific
  deviationHz: number;
  fmBeta: number;
  carsonBandwidthHz: number;
  // Channel & Recovery Readouts
  attenuationDb: number;
  awgnEnabled: boolean;
  measuredRxSnrDb: number;
  outputSnrDb: number;
  nrmsePercent: number;
  voiceSliceStartSec?: number;
}

export interface CommunicationPipelineVisualizerProps {
  data: PipelineVisualData;
  playback: PlaybackController;
  theme: 'dark' | 'light';
}

function findNearestBinMagnitude(spec: SpectrumData, targetKHz: number, toleranceKHz = 1.0): {
  freqKHz: number;
  linearMag: number;
} | null {
  let bestIdx = -1;
  let bestDist = Infinity;
  for (let i = 0; i < spec.freqsKHz.length; i++) {
    const d = Math.abs(spec.freqsKHz[i] - targetKHz);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  if (bestIdx < 0 || bestDist > toleranceKHz) return null;
  return {
    freqKHz: spec.freqsKHz[bestIdx],
    linearMag: spec.linearMagnitudes[bestIdx],
  };
}

function extractSpectrumWindow(
  spec: SpectrumData,
  minKHz: number,
  maxKHz: number,
  maxBins = 180
): { freqKHz: number; mag: number }[] {
  const rows: { freqKHz: number; mag: number }[] = [];
  for (let i = 0; i < spec.freqsKHz.length; i++) {
    const f = spec.freqsKHz[i];
    if (f >= minKHz && f <= maxKHz) {
      rows.push({
        freqKHz: Number(f.toFixed(2)),
        mag: Number(spec.magnitudes[i].toFixed(4)),
      });
    }
  }
  if (rows.length <= maxBins) return rows;

  // Peak-preserving downsampling for display without hiding spectral lines
  const step = rows.length / maxBins;
  const reduced: { freqKHz: number; mag: number }[] = [];
  for (let b = 0; b < maxBins; b++) {
    const s = Math.floor(b * step);
    const e = Math.max(s + 1, Math.floor((b + 1) * step));
    let best = rows[s];
    for (let j = s + 1; j < e && j < rows.length; j++) {
      if (rows[j].mag > best.mag) best = rows[j];
    }
    reduced.push(best);
  }
  return reduced;
}

const SYNTHETIC_TIMEBASES = [
  { id: '100us', label: '100 μs', sec: 0.0001, unit: 'us' as const },
  { id: '250us', label: '250 μs', sec: 0.00025, unit: 'us' as const },
  { id: '500us', label: '500 μs', sec: 0.0005, unit: 'us' as const },
  { id: '1.2ms', label: '1.2 ms', sec: 0.0012, unit: 'ms' as const },
];

const VOICE_TIMEBASES = [
  { id: '250us', label: '250 μs', sec: 0.00025, unit: 'us' as const },
  { id: '500us', label: '500 μs', sec: 0.0005, unit: 'us' as const },
  { id: '2ms', label: '2.0 ms', sec: 0.002, unit: 'ms' as const },
  { id: '5ms', label: '5.0 ms', sec: 0.005, unit: 'ms' as const },
];

/**
 * Unified 6-panel communication system visualizer shared across AM & FM
 * and across both Synthetic Message and Recorded Voice modes.
 *
 * Organization:
 *  - Group A (Input Signals): Original Message m(t) | Unmodulated Carrier c(t)
 *  - Optional Educational Panel (off by default): Ac[1 + ka*m(t)] (AM) or fi(t) (FM)
 *  - Group B (Transmission & Channel): Modulated s(t) | Received Noisy r(t)
 *  - Group C (Receiver Output): Recovered m̂(t) overlaid with Original m(t)
 *  - Panel 6 (Collapsible): Frequency Spectrum |S(f)| computed from actual FFT
 */
export function CommunicationPipelineVisualizer({
  data,
  playback,
  theme,
}: CommunicationPipelineVisualizerProps) {
  const isAM = data.technology === 'am';
  const isVoice = data.sourceMode === 'voice';

  const [synthTimebaseId, setSynthTimebaseId] = useState<string>('250us');
  const [voiceTimebaseId, setVoiceTimebaseId] = useState<string>('500us');
  const [showIntermediate, setShowIntermediate] = useState<boolean>(false);
  const [showSpectrum, setShowSpectrum] = useState<boolean>(true);
  const [voiceSpectrumMode, setVoiceSpectrumMode] = useState<'rf' | 'baseband'>('rf');

  const timebaseOptions = isVoice ? VOICE_TIMEBASES : SYNTHETIC_TIMEBASES;
  const activeTimebase =
    timebaseOptions.find((o) => o.id === (isVoice ? voiceTimebaseId : synthTimebaseId)) ??
    timebaseOptions[1];

  const inputRfWindowSec = activeTimebase.sec;
  const inputRfTimeUnit = activeTimebase.unit;
  // Baseband recovery comparison window (consistent aligned span for m(t) vs m̂(t))
  const totalBufferSec = data.timeSec.length > 1 ? data.timeSec[data.timeSec.length - 1] : 0.0012;
  const recoveryWindowSec = isVoice
    ? Math.min(totalBufferSec, 0.008) // 8 ms active voice waveform segment
    : Math.min(totalBufferSec, 0.0012); // 1.2 ms (~4.8 cycles at 4 kHz)
  const syncReferenceWindowSec = Math.max(inputRfWindowSec, recoveryWindowSec);

  const fcKHz = data.fcHz / 1000;
  const fmKHz = data.fmHz / 1000;
  const devKHz = data.deviationHz / 1000;
  const carsonKHz = data.carsonBandwidthHz / 1000;
  const carrierCyclesInWindow = data.fcHz * inputRfWindowSec;

  // Panel 1: Original Message m(t)
  const messageTraces = useMemo(
    () => [
      {
        key: 'msg',
        label: 'm(t)',
        data: data.message,
        color: '#F59E0B',
        lineWidth: 2,
      },
    ],
    [data.message]
  );

  // Panel 2: Unmodulated Carrier c(t)
  const carrierTraces = useMemo(
    () => [
      {
        key: 'carrier',
        label: 'c(t)',
        data: data.carrier,
        color: '#818CF8',
        lineWidth: 1.5,
      },
    ],
    [data.carrier]
  );

  // Panel 3: Modulated Signal sAM(t) or sFM(t)
  const modulatedTraces = useMemo(() => {
    if (isAM) {
      const list = [
        {
          key: 'sAM',
          label: 'sAM(t)',
          data: data.modulated,
          color: '#3B82F6',
          lineWidth: 1.6,
        },
      ];
      if (data.upperEnvelope && data.lowerEnvelope) {
        list.push(
          {
            key: 'envPos',
            label: '+Env',
            data: data.upperEnvelope,
            color: '#F59E0B',
            lineWidth: 1.35,
            dashed: true,
          } as (typeof list)[number],
          {
            key: 'envNeg',
            label: '−Env',
            data: data.lowerEnvelope,
            color: '#F59E0B',
            lineWidth: 1.35,
            dashed: true,
          } as (typeof list)[number]
        );
      }
      return list;
    }
    return [
      {
        key: 'sFM',
        label: 'sFM(t)',
        data: data.modulated,
        color: '#10B981',
        lineWidth: 1.6,
      },
    ];
  }, [isAM, data.modulated, data.upperEnvelope, data.lowerEnvelope]);

  // Panel 4: Received Noisy Signal r(t)
  const receivedTraces = useMemo(
    () => [
      {
        key: 'rx',
        label: isAM ? 'rAM(t)' : 'rFM(t)',
        data: data.received,
        color: '#F43F5E',
        lineWidth: 1.5,
      },
    ],
    [isAM, data.received]
  );

  // Panel 5: Recovered Message vs. Original Message (same time window & alignment)
  const recoveredTraces = useMemo(
    () => [
      {
        key: 'orig',
        label: 'Original m(t)',
        data: data.message,
        color: '#94A3B8',
        lineWidth: 1.5,
        dashed: true,
      },
      {
        key: 'rec',
        label: 'Recovered m̂(t)',
        data: data.recovered,
        color: isAM ? '#38BDF8' : '#34D399',
        lineWidth: 2,
      },
    ],
    [data.message, data.recovered, isAM]
  );

  // Optional Educational Intermediate Panel (AM: Ac[1 + ka*m(t)] in V; FM: fi(t) in kHz)
  const intermediateData = useMemo(() => {
    if (isAM && data.amAmplitudeControlV) {
      const boundMax = Math.max(data.acVolts * (1 + Math.max(1.0, data.modulationIndex)) * 1.15, 0.5);
      const boundMin = data.amMode === 'dsb-sc' || data.modulationIndex > 1.0 ? -boundMax * 0.65 : -0.25 * data.acVolts;
      return {
        traces: [
          {
            key: 'ampCtrl',
            label: data.amMode === 'dsb-lc' ? 'Ac[1 + ka·m(t)]' : 'Ac·m_norm(t)',
            data: data.amAmplitudeControlV,
            color: '#F59E0B',
            lineWidth: 2,
          },
        ],
        yBounds: [Number(boundMin.toFixed(2)), Number(boundMax.toFixed(2))] as [number, number],
        referenceLineY: 0,
        yUnit: 'V',
      };
    }

    if (!isAM && data.fmInstantaneousFreqHz) {
      const N = data.fmInstantaneousFreqHz.length;
      const fiKHz = new Float64Array(N);
      for (let i = 0; i < N; i++) {
        fiKHz[i] = data.fmInstantaneousFreqHz[i] / 1000;
      }
      const pad = Math.max(2, devKHz * 1.25);
      return {
        traces: [
          {
            key: 'fi',
            label: 'fi(t) = fc + kf·m(t)',
            data: fiKHz,
            color: '#10B981',
            lineWidth: 2,
          },
        ],
        yBounds: [Number((fcKHz - pad).toFixed(1)), Number((fcKHz + pad).toFixed(1))] as [number, number],
        referenceLineY: fcKHz,
        yUnit: 'kHz',
      };
    }
    return null;
  }, [isAM, data.amAmplitudeControlV, data.fmInstantaneousFreqHz, data.acVolts, data.modulationIndex, data.amMode, fcKHz, devKHz]);

  // Panel 6: Real FFT Spectrum Data + Authentic FFT-derived Markers & Feature Summary
  const spectrumView = useMemo(() => {
    const showVoiceBaseband = isVoice && voiceSpectrumMode === 'baseband' && data.basebandRecoveredSpectrum;
    if (showVoiceBaseband && data.basebandRecoveredSpectrum) {
      const rows = extractSpectrumWindow(data.basebandRecoveredSpectrum, 0, 10, 150);
      return {
        title: `6. Recovered ${isAM ? 'AM' : 'FM'} Voice Baseband Spectrum |M̂(f)|`,
        subtitle: `Baseband 0–10 kHz · Post-demodulation LPF @ ${fmKHz.toFixed(1)} kHz`,
        badgeLabel: `W = ${fmKHz.toFixed(1)} kHz`,
        rows,
        scale: 'linear' as SpectrumScale,
        markers: [
          { freqKHz: fmKHz, label: `W=${fmKHz.toFixed(1)}k`, color: '#F59E0B' },
        ] as SpectrumMarker[],
        annotations: [
          { label: 'Passband Limit', value: `0 – ${fmKHz.toFixed(1)} kHz` },
          { label: 'Peak Bin', value: `${data.basebandRecoveredSpectrum.peakFreqKHz.toFixed(2)} kHz` },
          { label: 'Output SNR', value: `${data.outputSnrDb.toFixed(1)} dB`, color: isAM ? '#38BDF8' : '#34D399' },
          { label: 'Recovery NRMSE', value: `${data.nrmsePercent.toFixed(1)}%` },
        ] as SpectrumAnnotation[],
        caption: `Real FFT of recovered ${isAM ? 'AM' : 'FM'} voice audio at 24 kHz sample rate (0–10 kHz span).`,
      };
    }

    const spec = data.modulatedSpectrum;
    const spanKHz = isAM
      ? Math.max(16, fmKHz * 4)
      : Math.max(24, carsonKHz * 0.95);
    const minF = Math.max(0, fcKHz - spanKHz);
    const maxF = fcKHz + spanKHz;
    const rows = extractSpectrumWindow(spec, minF, maxF, 180);

    if (isAM) {
      const lsbKHz = Math.max(0, fcKHz - fmKHz);
      const usbKHz = fcKHz + fmKHz;
      const carrierBin = findNearestBinMagnitude(spec, fcKHz, 1.5);
      const lsbBin = findNearestBinMagnitude(spec, lsbKHz, 1.5);
      const usbBin = findNearestBinMagnitude(spec, usbKHz, 1.5);

      const markers: SpectrumMarker[] = [
        { freqKHz: lsbKHz, label: isVoice ? 'LSB Edge' : 'LSB', color: '#F59E0B' },
        { freqKHz: fcKHz, label: 'fc', color: '#818CF8' },
        { freqKHz: usbKHz, label: isVoice ? 'USB Edge' : 'USB', color: '#F59E0B' },
      ];

      const annotations: SpectrumAnnotation[] = [
        {
          label: 'Carrier fc',
          value: carrierBin
            ? `${fcKHz.toFixed(1)} kHz (${carrierBin.linearMag.toFixed(2)} V)`
            : `${fcKHz.toFixed(1)} kHz`,
          color: '#818CF8',
        },
        {
          label: isVoice ? 'Lower Sideband' : 'LSB (fc − fm)',
          value: isVoice
            ? `${lsbKHz.toFixed(1)}–${fcKHz.toFixed(1)} kHz`
            : lsbBin
              ? `${lsbKHz.toFixed(1)} kHz (${lsbBin.linearMag.toFixed(2)} V)`
              : `${lsbKHz.toFixed(1)} kHz`,
          color: '#F59E0B',
        },
        {
          label: isVoice ? 'Upper Sideband' : 'USB (fc + fm)',
          value: isVoice
            ? `${fcKHz.toFixed(1)}–${usbKHz.toFixed(1)} kHz`
            : usbBin
              ? `${usbKHz.toFixed(1)} kHz (${usbBin.linearMag.toFixed(2)} V)`
              : `${usbKHz.toFixed(1)} kHz`,
          color: '#F59E0B',
        },
        {
          label: 'Occupied BW',
          value: `${(data.amBandwidthHz / 1000).toFixed(1)} kHz (2${isVoice ? 'W' : 'fm'})`,
          color: '#3B82F6',
        },
      ];

      return {
        title: '6. AM Frequency Spectrum',
        subtitle: `Carrier and sidebands centered at ${fcKHz.toFixed(1)} kHz`,
        badgeLabel: `BW = ${(data.amBandwidthHz / 1000).toFixed(1)} kHz`,
        rows,
        scale: data.spectrumScale,
        markers,
        annotations,
        caption:
          data.amMode === 'dsb-lc'
            ? `DSB-LC AM places a carrier line at fc = ${fcKHz.toFixed(1)} kHz with symmetric lower and upper sidebands spanning fc ± ${fmKHz.toFixed(1)} kHz (total BW = ${(data.amBandwidthHz / 1000).toFixed(1)} kHz).`
            : `DSB-SC AM suppresses the carrier at fc = ${fcKHz.toFixed(1)} kHz while retaining symmetric sidebands at fc ± ${fmKHz.toFixed(1)} kHz.`,
      };
    }

    // FM Spectrum: count real significant sideband peaks (>= 5% of peak linear mag) inside Carson band
    const halfCarson = carsonKHz / 2;
    const lowCarson = Math.max(0, fcKHz - halfCarson);
    const highCarson = fcKHz + halfCarson;
    let maxMagInSpan = 0;
    for (let i = 0; i < spec.freqsKHz.length; i++) {
      const f = spec.freqsKHz[i];
      if (f >= minF && f <= maxF && spec.linearMagnitudes[i] > maxMagInSpan) {
        maxMagInSpan = spec.linearMagnitudes[i];
      }
    }
    const sigThreshold = maxMagInSpan * 0.05;
    let significantPeaks = 0;
    for (let i = 1; i < spec.freqsKHz.length - 1; i++) {
      const f = spec.freqsKHz[i];
      if (f < lowCarson - fmKHz || f > highCarson + fmKHz) continue;
      if (Math.abs(f - fcKHz) < Math.max(0.5, fmKHz * 0.4)) continue;
      const m = spec.linearMagnitudes[i];
      if (m >= sigThreshold && m >= spec.linearMagnitudes[i - 1] && m >= spec.linearMagnitudes[i + 1]) {
        significantPeaks++;
      }
    }
    const carrierBin = findNearestBinMagnitude(spec, fcKHz, 1.5);

    const markers: SpectrumMarker[] = [
      { freqKHz: lowCarson, label: '−BW/2', color: '#F59E0B' },
      { freqKHz: fcKHz, label: 'fc', color: '#818CF8' },
      { freqKHz: highCarson, label: '+BW/2', color: '#F59E0B' },
    ];

    const annotations: SpectrumAnnotation[] = [
      {
        label: 'Carrier fc',
        value: carrierBin
          ? `${fcKHz.toFixed(1)} kHz (${carrierBin.linearMag.toFixed(2)} V)`
          : `${fcKHz.toFixed(1)} kHz`,
        color: '#818CF8',
      },
      {
        label: 'Detected Sidebands',
        value: `${significantPeaks} peaks (≥5% max)`,
        color: '#10B981',
      },
      {
        label: 'Freq Deviation Δf',
        value: `±${devKHz.toFixed(1)} kHz (${isVoice ? 'D' : 'β'}=${data.fmBeta.toFixed(2)})`,
        color: '#34D399',
      },
      {
        label: "Carson's Rule BW",
        value: `≈ ${carsonKHz.toFixed(1)} kHz`,
        color: '#F59E0B',
      },
    ];

    return {
      title: '6. FM Frequency Spectrum',
      subtitle: `Carrier and Bessel sidebands centered at ${fcKHz.toFixed(1)} kHz`,
      badgeLabel: `Carson BW ≈ ${carsonKHz.toFixed(1)} kHz`,
      rows,
      scale: data.spectrumScale,
      markers,
      annotations,
      caption: `FM spreads power across multiple Bessel sidebands around fc = ${fcKHz.toFixed(1)} kHz; ~98% of signal power lies within Carson's bandwidth 2(Δf + ${isVoice ? 'W' : 'fm'}) = ${carsonKHz.toFixed(1)} kHz.`,
    };
  }, [
    isAM,
    isVoice,
    voiceSpectrumMode,
    data.modulatedSpectrum,
    data.basebandRecoveredSpectrum,
    data.spectrumScale,
    data.fftSize,
    data.amBandwidthHz,
    data.amMode,
    data.fmBeta,
    data.outputSnrDb,
    data.nrmsePercent,
    fcKHz,
    fmKHz,
    devKHz,
    carsonKHz,
  ]);

  const amConditionLabel =
    data.amMode === 'dsb-sc'
      ? 'DSB-SC (Suppressed Carrier)'
      : data.amRegime === 'under'
        ? 'Under-Modulated (μ < 1)'
        : data.amRegime === 'critical'
          ? '100% Critical Modulation (μ = 1)'
          : 'Over-Modulated (μ > 1 · Envelope Distortion)';

  return (
    <div className="space-y-3.5">
      {/* Compact Signal Summary & Scope Controls Strip */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#111827] p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Active Mode Summary (Equations neatly placed in tooltip) */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-700 dark:text-slate-300">
            <span className={`font-semibold ${isAM ? 'text-blue-600 dark:text-blue-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
              {isAM ? 'AM Signal Pipeline' : 'FM Signal Pipeline'}
            </span>
            <HelpTooltip
              title={isAM ? 'AM Modulation Formula' : 'FM Modulation Formula'}
              description={
                isAM
                  ? 'Amplitude modulation varies carrier height in proportion to the message signal.'
                  : 'Frequency modulation shifts instantaneous carrier frequency in proportion to the message signal.'
              }
              formula={
                isAM
                  ? 'sAM(t) = Ac[1 + ka·m(t)]cos(2πfct)'
                  : 'sFM(t) = Ac·cos[2πfct + 2πkf∫m(τ)dτ]'
              }
            />
            <span className="text-slate-400 hidden sm:inline">·</span>
            <span className="font-mono tabular-nums">
              {isVoice ? 'Voice BW' : 'fm'} {fmKHz.toFixed(1)} kHz
            </span>
            {isAM ? (
              <span className="font-mono tabular-nums">
                μ = {data.modulationIndex.toFixed(2)} ({amConditionLabel})
              </span>
            ) : (
              <span className="font-mono tabular-nums">
                Δf = {devKHz.toFixed(1)} kHz · {isVoice ? 'D' : 'β'} = {data.fmBeta.toFixed(2)} · BW ≈ {carsonKHz.toFixed(1)} kHz
              </span>
            )}
          </div>

          {/* Scope Timebase + Optional Detail + Spectrum Toggle */}
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-[#253248] bg-slate-100 dark:bg-[#0D1424] p-0.5">
              <span className="px-2 text-[10px] font-medium text-slate-500 hidden sm:inline">
                Time span:
              </span>
              {timebaseOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => (isVoice ? setVoiceTimebaseId(opt.id) : setSynthTimebaseId(opt.id))}
                  className={`rounded-md px-2 py-1 text-[11px] font-mono transition-colors cursor-pointer ${
                    activeTimebase.id === opt.id
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowIntermediate((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                showIntermediate
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-300 font-semibold'
                  : 'border-slate-200 dark:border-[#253248] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
              }`}
              title={
                isAM
                  ? 'Show optional AM amplitude-envelope control curve'
                  : 'Show optional FM instantaneous frequency variation'
              }
            >
              {showIntermediate ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              <span>{isAM ? 'Envelope View' : 'Inst. Freq View'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowSpectrum((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                showSpectrum
                  ? 'border-blue-500/40 bg-blue-500/10 text-blue-600 dark:text-blue-300 font-semibold'
                  : 'border-slate-200 dark:border-[#253248] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              <span>Spectrum</span>
            </button>
          </div>
        </div>

        {/* Honest AM over-modulation caution */}
        {isAM && data.amMode === 'dsb-lc' && data.modulationIndex > 1.0 && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              <strong>Over-modulation (μ = {data.modulationIndex.toFixed(2)} &gt; 1.0):</strong>{' '}
              The AM envelope crosses zero and inverts carrier phase, causing distortion in a standard envelope detector.
            </span>
          </div>
        )}
      </div>

      {/* GROUP A — INPUT SIGNALS (Consistent time axis across m(t) and c(t)) */}
      <section className="space-y-2" aria-label="Group A: Input Signals">
        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Group A — Input Signals
            </span>
            <HelpTooltip
              title="Input Baseband & Carrier Signals"
              description="Displays the unmodulated information signal m(t) alongside the high-frequency carrier c(t) on the exact same time window so their frequency ratio and phase alignment are directly comparable."
            />
          </div>
          <span className="text-[11px] font-mono text-slate-500">
            Aligned time window: {activeTimebase.label} ({carrierCyclesInWindow.toFixed(0)} carrier cycles)
            {isVoice && data.voiceSliceStartSec !== undefined
              ? ` · Active voice @ t = ${data.voiceSliceStartSec.toFixed(2)} s`
              : ''}
          </span>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5">
          <OscilloscopeCanvas
            title="1. Original Message Signal"
            subtitle={`${data.waveformLabel} · ${isVoice ? 'Bandwidth' : 'Frequency'} ${fmKHz.toFixed(1)} kHz`}
            timeSec={data.timeSec}
            traces={messageTraces}
            windowDurationSec={inputRfWindowSec}
            syncReferenceWindowSec={syncReferenceWindowSec}
            timeUnit={inputRfTimeUnit}
            yUnit="V"
            height={176}
            playback={playback}
            theme={theme}
          />

          <OscilloscopeCanvas
            title="2. Unmodulated Carrier Signal"
            subtitle={`High-frequency carrier · fc = ${fcKHz.toFixed(0)} kHz`}
            timeSec={data.timeSec}
            traces={carrierTraces}
            windowDurationSec={inputRfWindowSec}
            syncReferenceWindowSec={syncReferenceWindowSec}
            timeUnit={inputRfTimeUnit}
            yUnit="V"
            height={176}
            playback={playback}
            theme={theme}
          />
        </div>
      </section>

      {/* OPTIONAL EDUCATIONAL INTERMEDIATE PANEL (Hidden by default) */}
      {showIntermediate && intermediateData && (
        <section className="space-y-1.5" aria-label="Optional Intermediate Modulation Signal">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Optional Detail — {isAM ? 'AM Amplitude Envelope' : 'FM Instantaneous Frequency'}
            </span>
            <button
              type="button"
              onClick={() => setShowIntermediate(false)}
              className="text-[11px] text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              Hide
            </button>
          </div>

          <OscilloscopeCanvas
            title={
              isAM
                ? data.amMode === 'dsb-lc'
                  ? 'AM Amplitude Envelope Control'
                  : 'DSB-SC Carrier Weighting'
                : 'FM Instantaneous Frequency'
            }
            subtitle={
              isAM
                ? `Traces carrier height over ${activeTimebase.label} (zero crossings at μ > 1 invert carrier phase)`
                : `Frequency shifts from ${(fcKHz - devKHz).toFixed(1)} kHz to ${(fcKHz + devKHz).toFixed(1)} kHz`
            }
            timeSec={data.timeSec}
            traces={intermediateData.traces}
            windowDurationSec={inputRfWindowSec}
            syncReferenceWindowSec={syncReferenceWindowSec}
            timeUnit={inputRfTimeUnit}
            yBounds={intermediateData.yBounds}
            referenceLineY={intermediateData.referenceLineY}
            yUnit={intermediateData.yUnit}
            height={162}
            playback={playback}
            theme={theme}
          />
        </section>
      )}

      {/* GROUP B — TRANSMISSION AND CHANNEL */}
      <section className="space-y-2" aria-label="Group B: Transmission and Channel">
        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Group B — Transmission &amp; Channel
            </span>
            <HelpTooltip
              title="Modulated TX vs. Received Channel Signal"
              description={
                isAM
                  ? 'Left: AM carrier whose envelope follows m(t). Right: Actual received signal r(t) = α·sAM(t) + n(t) after path attenuation and AWGN.'
                  : 'Left: Constant-envelope FM wave whose cycle spacing compresses where m(t) > 0 and expands where m(t) < 0. Right: Actual received signal r(t) = α·sFM(t) + n(t) after channel loss and AWGN.'
              }
            />
          </div>
          <span className="text-[11px] font-mono text-slate-500">
            Channel: {data.attenuationDb.toFixed(0)} dB loss ·{' '}
            {data.awgnEnabled
              ? `AWGN On (RX SNR ${Number.isFinite(data.measuredRxSnrDb) ? `${data.measuredRxSnrDb.toFixed(1)} dB` : 'Clean'})`
              : 'AWGN Off (Clean)'}
          </span>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5">
          <OscilloscopeCanvas
            title={isAM ? '3. Modulated Signal (AM)' : '3. Modulated Signal (FM)'}
            subtitle={
              isAM
                ? `μ = ${data.modulationIndex.toFixed(2)} · Message controls carrier amplitude`
                : `Δf = ±${devKHz.toFixed(1)} kHz · Message controls carrier frequency`
            }
            timeSec={data.timeSec}
            traces={modulatedTraces}
            windowDurationSec={inputRfWindowSec}
            syncReferenceWindowSec={syncReferenceWindowSec}
            timeUnit={inputRfTimeUnit}
            yUnit="V"
            height={182}
            playback={playback}
            theme={theme}
          />

          <OscilloscopeCanvas
            title={isAM ? '4. Received Noisy Signal (AM)' : '4. Received Noisy Signal (FM)'}
            subtitle={`Path loss ${data.attenuationDb.toFixed(0)} dB · Received SNR ${
              Number.isFinite(data.measuredRxSnrDb) ? `${data.measuredRxSnrDb.toFixed(1)} dB` : 'Clean'
            }`}
            timeSec={data.timeSec}
            traces={receivedTraces}
            windowDurationSec={inputRfWindowSec}
            syncReferenceWindowSec={syncReferenceWindowSec}
            timeUnit={inputRfTimeUnit}
            yUnit="V"
            height={182}
            playback={playback}
            theme={theme}
          />
        </div>
      </section>

      {/* GROUP C — RECEIVER OUTPUT (Prominent Final Comparison) */}
      <section className="space-y-2 rounded-xl border border-blue-500/25 bg-blue-500/[0.03] dark:bg-blue-500/[0.04] p-3" aria-label="Group C: Receiver Output">
        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
              Group C — Recovered Message Comparison
            </span>
            <HelpTooltip
              title="Recovered vs. Original Message"
              description="Overlays the recovered output directly on top of the original message so noise, envelope distortion, or FM threshold spikes are immediately visible."
            />
          </div>
          <span className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300">
            Output SNR {data.outputSnrDb.toFixed(1)} dB · Error {data.nrmsePercent.toFixed(1)}%
          </span>
        </div>

        <OscilloscopeCanvas
          title={
            isAM
              ? `5. Recovered Message vs. Original (${data.amMode === 'dsb-sc' ? 'Coherent AM Detector' : 'AM Envelope Detector'})`
              : '5. Recovered Message vs. Original (FM Discriminator)'
          }
          subtitle={`Dashed: Original message · Solid: Recovered output · Output SNR ${data.outputSnrDb.toFixed(1)} dB · Recovery error ${data.nrmsePercent.toFixed(1)}%`}
          timeSec={data.timeSec}
          traces={recoveredTraces}
          windowDurationSec={recoveryWindowSec}
          syncReferenceWindowSec={syncReferenceWindowSec}
          timeUnit="ms"
          yUnit="V"
          height={210}
          playback={playback}
          theme={theme}
        />
      </section>

      {/* PANEL 6 — FREQUENCY SPECTRUM (Collapsible so waveform workspace stays uncluttered) */}
      <section className="space-y-2" aria-label="Frequency Spectrum">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#111827] px-3.5 py-2.5">
          <button
            type="button"
            onClick={() => setShowSpectrum((v) => !v)}
            className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
          >
            <BarChart3 className={`h-4 w-4 ${isAM ? 'text-blue-500' : 'text-emerald-500'}`} />
            <span>Panel 6 — Frequency Spectrum ({isAM ? 'AM Sidebands & BW' : "FM Sidebands & Carson's Rule"})</span>
            {showSpectrum ? (
              <ChevronUp className="h-4 w-4 text-slate-400" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-400" />
            )}
          </button>

          <div className="flex items-center gap-2">
            {isVoice && showSpectrum && data.basebandRecoveredSpectrum && (
              <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#253248] bg-slate-100 dark:bg-[#0D1424] p-0.5 text-[11px] font-mono">
                <button
                  type="button"
                  onClick={() => setVoiceSpectrumMode('rf')}
                  className={`rounded-md px-2 py-0.5 cursor-pointer ${
                    voiceSpectrumMode === 'rf'
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  RF Modulated
                </button>
                <button
                  type="button"
                  onClick={() => setVoiceSpectrumMode('baseband')}
                  className={`rounded-md px-2 py-0.5 cursor-pointer ${
                    voiceSpectrumMode === 'baseband'
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Recovered Audio
                </button>
              </div>
            )}
            <StatusBadge
              tone={isAM ? 'warning' : 'success'}
              label={spectrumView.badgeLabel}
            />
          </div>
        </div>

        {showSpectrum && (
          <SpectrumChart
            title={spectrumView.title}
            subtitle={spectrumView.subtitle}
            badgeLabel={spectrumView.badgeLabel}
            badgeTone={isAM ? 'warning' : 'success'}
            barColor={isAM ? '#3B82F6' : '#10B981'}
            data={spectrumView.rows}
            scale={spectrumView.scale}
            markers={spectrumView.markers}
            annotations={spectrumView.annotations}
            caption={spectrumView.caption}
            height={210}
          />
        )}
      </section>
    </div>
  );
}
