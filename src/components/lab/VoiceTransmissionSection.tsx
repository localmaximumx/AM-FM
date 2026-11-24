import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  AudioLines,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  Mic,
  Play,
  RefreshCw,
  ShieldCheck,
  Square,
  Volume2,
} from 'lucide-react';
import { useSimulation } from '../../hooks/useSimulation';
import {
  analyzeRawVoiceRecording,
  conditionVoiceSignal,
  runVoiceTransmissionPipeline,
  VOICE_AUDIO_FS_HZ,
  VOICE_MAX_DURATION_SEC,
  VOICE_MIN_DURATION_SEC,
  VOICE_RF_CARRIER_HZ,
  VOICE_RF_FS_HZ,
} from '../../simulation/voice';
import {
  SpectrumData,
  VoicePlaybackBuffer,
  VoiceRecordingData,
  VoiceTransmissionResult,
} from '../../types/simulation';
import { SpectrumChart } from '../charts/SpectrumChart';
import { StaticWaveformCanvas } from '../charts/StaticWaveformCanvas';
import { PanelCard, SliderControl, StatusBadge } from '../common/UIPrimitives';

type PlaybackTrackId = 'raw' | 'original' | 'am' | 'fm';

export interface VoiceTransmissionSectionProps {
  bandwidthLimitHz: number;
  onBandwidthLimitChange: (hz: number) => void;
  onResultChange: (result: VoiceTransmissionResult | null) => void;
}

function mapSpectrumToRows(
  spec: SpectrumData,
  minKHz: number,
  maxKHz: number,
  maxBins = 140
): { freqKHz: number; mag: number }[] {
  const filtered: { freqKHz: number; mag: number }[] = [];
  for (let i = 0; i < spec.freqsKHz.length; i++) {
    const f = spec.freqsKHz[i];
    if (f >= minKHz && f <= maxKHz) {
      filtered.push({
        freqKHz: Number(f.toFixed(2)),
        mag: Number(spec.magnitudes[i].toFixed(4)),
      });
    }
  }
  if (filtered.length <= maxBins) return filtered;

  const step = filtered.length / maxBins;
  const reduced: { freqKHz: number; mag: number }[] = [];
  for (let b = 0; b < maxBins; b++) {
    const start = Math.floor(b * step);
    const end = Math.max(start + 1, Math.floor((b + 1) * step));
    let best = filtered[start];
    for (let j = start + 1; j < end && j < filtered.length; j++) {
      if (filtered[j].mag > best.mag) best = filtered[j];
    }
    reduced.push(best);
  }
  return reduced;
}

function getPreferredRecorderMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const type of candidates) {
    if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return undefined;
}

function describeMicError(err: unknown): string {
  const name = err instanceof DOMException || err instanceof Error ? err.name : '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'Microphone permission was denied. Allow microphone access in your browser site settings and try again, or switch back to Synthetic Message mode.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'No microphone input device was detected on this system. Connect a microphone or continue using the Synthetic Message generator.';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'Your microphone appears to be busy or blocked by another application. Close other audio apps and try recording again.';
  }
  if (name === 'OverconstrainedError') {
    return 'Requested audio constraints could not be satisfied by your microphone hardware.';
  }
  if (err instanceof Error && err.message) {
    return `Could not access microphone: ${err.message}`;
  }
  return 'Could not start microphone recording. Check browser permissions and try again.';
}

/**
 * Voice Recording, 6-Stage Conditioning, and Real Web Audio Comparison Deck.
 * Feeds the resulting VoiceTransmissionResult into SimulationLab's shared 6-panel
 * CommunicationPipelineVisualizer so Synthetic and Voice modes reuse the exact same six charts.
 */
export function VoiceTransmissionSection({
  bandwidthLimitHz,
  onBandwidthLimitChange,
  onResultChange,
}: VoiceTransmissionSectionProps) {
  const { theme, config } = useSimulation();

  // Recording state
  const [isRecording, setIsRecording] = useState(false);
  const [isDecoding, setIsDecoding] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [liveLevel, setLiveLevel] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);

  // Captured & transmitted voice state
  const [rawRecording, setRawRecording] = useState<VoiceRecordingData | null>(null);
  const [isActiveAsMessage, setIsActiveAsMessage] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [txResult, setTxResult] = useState<VoiceTransmissionResult | null>(null);
  const [showConditioningDetails, setShowConditioningDetails] = useState<boolean>(true);

  // Audio playback state
  const [playingTrack, setPlayingTrack] = useState<PlaybackTrackId | null>(null);
  const [playProgress, setPlayProgress] = useState<number>(0);

  // Refs for browser audio lifecycle
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordAudioCtxRef = useRef<AudioContext | null>(null);
  const recordRafRef = useRef<number | null>(null);
  const recordTimerRef = useRef<number | null>(null);
  const recordStartMsRef = useRef<number>(0);
  const meterCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const playbackCtxRef = useRef<AudioContext | null>(null);
  const playbackSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const playbackRafRef = useRef<number | null>(null);

  const isSupported =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) &&
    typeof MediaRecorder !== 'undefined' &&
    typeof AudioContext !== 'undefined';

  // Pure deterministic 6-stage conditioning whenever raw recording, bandwidth limit, or Am changes
  const conditioned = useMemo(() => {
    if (!rawRecording) return null;
    return conditionVoiceSignal(
      rawRecording.rawMono,
      rawRecording.sampleRateHz,
      config.generator.amVolts,
      bandwidthLimitHz
    );
  }, [rawRecording, config.generator.amVolts, bandwidthLimitHz]);

  const rawPlaybackBuffer = useMemo<VoicePlaybackBuffer | null>(() => {
    if (!rawRecording || rawRecording.rawMono.length === 0) return null;
    const N = rawRecording.rawMono.length;
    const samples = new Float32Array(N);
    let peak = 0;
    for (let i = 0; i < N; i++) {
      const a = Math.abs(rawRecording.rawMono[i]);
      if (a > peak) peak = a;
    }
    const scale = peak > 0.95 ? 0.92 / peak : 1;
    for (let i = 0; i < N; i++) {
      samples[i] = rawRecording.rawMono[i] * scale;
    }
    return {
      samples,
      sampleRateHz: rawRecording.sampleRateHz,
      durationSec: rawRecording.durationSec,
      peakBeforeLimit: peak,
      wasPeakLimited: peak > 0.95,
    };
  }, [rawRecording]);

  const stopAudioPlayback = useCallback(() => {
    if (playbackRafRef.current !== null) {
      cancelAnimationFrame(playbackRafRef.current);
      playbackRafRef.current = null;
    }
    if (playbackSourceRef.current) {
      try {
        playbackSourceRef.current.onended = null;
        playbackSourceRef.current.stop();
        playbackSourceRef.current.disconnect();
      } catch {
        // Ignore already-stopped source
      }
      playbackSourceRef.current = null;
    }
    setPlayingTrack(null);
    setPlayProgress(0);
  }, []);

  const cleanupRecordingResources = useCallback(() => {
    if (recordRafRef.current !== null) {
      cancelAnimationFrame(recordRafRef.current);
      recordRafRef.current = null;
    }
    if (recordTimerRef.current !== null) {
      window.clearTimeout(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (recordAudioCtxRef.current) {
      recordAudioCtxRef.current.close().catch(() => {});
      recordAudioCtxRef.current = null;
    }
    setLiveLevel(0);
  }, []);

  useEffect(() => {
    return () => {
      stopAudioPlayback();
      cleanupRecordingResources();
      if (playbackCtxRef.current) {
        playbackCtxRef.current.close().catch(() => {});
        playbackCtxRef.current = null;
      }
    };
  }, [stopAudioPlayback, cleanupRecordingResources]);

  useEffect(() => {
    onResultChange(isActiveAsMessage ? txResult : null);
  }, [isActiveAsMessage, txResult, onResultChange]);

  const togglePlayTrack = useCallback(
    async (trackId: PlaybackTrackId, bufferData: VoicePlaybackBuffer | null) => {
      if (playingTrack === trackId) {
        stopAudioPlayback();
        return;
      }
      stopAudioPlayback();
      if (!bufferData || bufferData.samples.length === 0) return;

      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!playbackCtxRef.current || playbackCtxRef.current.state === 'closed') {
          playbackCtxRef.current = new AudioCtx();
        }
        const ctx = playbackCtxRef.current;
        if (ctx.state === 'suspended') {
          await ctx.resume();
        }

        const audioBuf = ctx.createBuffer(1, bufferData.samples.length, bufferData.sampleRateHz);
        audioBuf.getChannelData(0).set(bufferData.samples);

        const source = ctx.createBufferSource();
        source.buffer = audioBuf;
        source.connect(ctx.destination);

        const startTime = ctx.currentTime;
        const duration = Math.max(0.05, audioBuf.duration);

        playbackSourceRef.current = source;
        setPlayingTrack(trackId);
        setPlayProgress(0);

        source.onended = () => {
          if (playbackSourceRef.current === source) {
            playbackSourceRef.current = null;
            if (playbackRafRef.current !== null) {
              cancelAnimationFrame(playbackRafRef.current);
              playbackRafRef.current = null;
            }
            setPlayingTrack(null);
            setPlayProgress(0);
          }
        };

        source.start(0);

        const tick = () => {
          if (playbackSourceRef.current !== source) return;
          const elapsed = ctx.currentTime - startTime;
          const pct = Math.max(0, Math.min(1, elapsed / duration));
          setPlayProgress(pct);
          if (pct < 1) {
            playbackRafRef.current = requestAnimationFrame(tick);
          }
        };
        playbackRafRef.current = requestAnimationFrame(tick);
      } catch {
        setErrorMessage(
          'Audio playback could not start in this browser. Click Play again after interacting with the page.'
        );
        stopAudioPlayback();
      }
    },
    [playingTrack, stopAudioPlayback]
  );

  const stopRecording = useCallback(() => {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      try {
        rec.stop();
      } catch {
        // Ignore stop race
      }
    }
    setIsRecording(false);
  }, []);

  const startRecording = useCallback(async () => {
    stopAudioPlayback();
    setErrorMessage(null);
    setInfoNotice(null);

    if (!isSupported) {
      setErrorMessage(
        'This browser does not support local microphone capture (MediaDevices / MediaRecorder / Web Audio API). You can still use the Synthetic Message generator.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      mediaStreamRef.current = stream;
      recordedChunksRef.current = [];

      const mimeType = getPreferredRecorderMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };

      recorder.onerror = () => {
        cleanupRecordingResources();
        setIsRecording(false);
        setErrorMessage(
          'Microphone recording encountered a browser capture error. Please try recording again.'
        );
      };

      recorder.onstop = async () => {
        cleanupRecordingResources();
        setIsRecording(false);

        const chunks = recordedChunksRef.current;
        if (chunks.length === 0) {
          setErrorMessage(
            'Recording was empty. Please speak into your microphone for at least 0.5 seconds.'
          );
          return;
        }

        setIsDecoding(true);
        try {
          const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
          const arrayBuf = await blob.arrayBuffer();
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          const decodeCtx = new AudioCtx();
          try {
            const decoded = await decodeCtx.decodeAudioData(arrayBuf.slice(0));
            const numChannels = decoded.numberOfChannels;
            const length = decoded.length;
            const mono = new Float64Array(length);
            const invCh = 1 / Math.max(1, numChannels);
            for (let ch = 0; ch < numChannels; ch++) {
              const chData = decoded.getChannelData(ch);
              for (let i = 0; i < length; i++) {
                mono[i] += chData[i] * invCh;
              }
            }

            const analyzed = analyzeRawVoiceRecording(mono, decoded.sampleRate, VOICE_MAX_DURATION_SEC);
            if (analyzed.durationSec < VOICE_MIN_DURATION_SEC) {
              setErrorMessage(
                `Recording is too short (${analyzed.durationSec.toFixed(2)} s). Please record at least ${VOICE_MIN_DURATION_SEC.toFixed(2)} s of speech.`
              );
              return;
            }

            setRawRecording(analyzed);
            setIsActiveAsMessage(false);
            setTxResult(null);
            setShowConditioningDetails(true);

            if (analyzed.isNearSilent) {
              setInfoNotice(
                'The recording appears nearly silent. Check your microphone input level and speak closer to the mic, or click Record Again.'
              );
            } else if (analyzed.wasTruncated) {
              setInfoNotice(
                `Recording reached the ${VOICE_MAX_DURATION_SEC.toFixed(0)}-second educational clip limit and was automatically trimmed.`
              );
            } else {
              setInfoNotice(
                'Voice captured locally. Click "Use Recording as Message" to transmit through AM and FM and inspect all six synchronized pipeline graphs below.'
              );
            }
          } finally {
            decodeCtx.close().catch(() => {});
          }
        } catch {
          setErrorMessage(
            'Could not decode the recorded audio clip in this browser. Try recording again for 1–4 seconds.'
          );
        } finally {
          setIsDecoding(false);
        }
      };

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const meterCtx = new AudioCtx();
      recordAudioCtxRef.current = meterCtx;
      const sourceNode = meterCtx.createMediaStreamSource(stream);
      const analyser = meterCtx.createAnalyser();
      analyser.fftSize = 1024;
      sourceNode.connect(analyser);
      const timeDomainBuf = new Float32Array(analyser.fftSize);

      recordStartMsRef.current = performance.now();
      setElapsedSec(0);
      setIsRecording(true);
      recorder.start(100);

      recordTimerRef.current = window.setTimeout(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      }, VOICE_MAX_DURATION_SEC * 1000);

      const drawMeter = () => {
        if (!mediaStreamRef.current) return;
        const sec = (performance.now() - recordStartMsRef.current) / 1000;
        setElapsedSec(Math.min(VOICE_MAX_DURATION_SEC, sec));

        analyser.getFloatTimeDomainData(timeDomainBuf);
        let sumSq = 0;
        for (let i = 0; i < timeDomainBuf.length; i++) {
          sumSq += timeDomainBuf[i] * timeDomainBuf[i];
        }
        const rms = Math.sqrt(sumSq / timeDomainBuf.length);
        setLiveLevel(Math.min(1, rms * 5.5));

        const canvas = meterCanvasRef.current;
        if (canvas) {
          const ctx2d = canvas.getContext('2d');
          if (ctx2d) {
            const w = canvas.width;
            const h = canvas.height;
            ctx2d.fillStyle = theme === 'dark' ? '#0B1220' : '#F8FAFC';
            ctx2d.fillRect(0, 0, w, h);

            ctx2d.strokeStyle =
              theme === 'dark' ? 'rgba(100,116,139,0.4)' : 'rgba(148,163,184,0.6)';
            ctx2d.beginPath();
            ctx2d.moveTo(0, h / 2);
            ctx2d.lineTo(w, h / 2);
            ctx2d.stroke();

            ctx2d.strokeStyle = '#EF4444';
            ctx2d.lineWidth = 2;
            ctx2d.beginPath();
            for (let i = 0; i < timeDomainBuf.length; i++) {
              const x = (i / (timeDomainBuf.length - 1)) * w;
              const y = h / 2 - timeDomainBuf[i] * (h * 0.44);
              if (i === 0) ctx2d.moveTo(x, y);
              else ctx2d.lineTo(x, y);
            }
            ctx2d.stroke();
          }
        }
        recordRafRef.current = requestAnimationFrame(drawMeter);
      };
      recordRafRef.current = requestAnimationFrame(drawMeter);
    } catch (err) {
      cleanupRecordingResources();
      setIsRecording(false);
      setErrorMessage(describeMicError(err));
    }
  }, [cleanupRecordingResources, isSupported, stopAudioPlayback, theme]);

  // Run the real AM & FM voice DSP pipeline whenever active recording or simulation config changes
  useEffect(() => {
    if (
      !isActiveAsMessage ||
      !conditioned ||
      conditioned.isNearSilent ||
      conditioned.conditionedMessage.length === 0
    ) {
      return;
    }

    const cancelToken = { cancelled: false };
    stopAudioPlayback();

    const timer = window.setTimeout(async () => {
      if (cancelToken.cancelled) return;
      setIsProcessing(true);
      setProgressPct(0);

      try {
        const result = await runVoiceTransmissionPipeline(conditioned, config, {
          onProgress: (pct) => {
            if (!cancelToken.cancelled) setProgressPct(pct);
          },
          signal: cancelToken,
        });

        if (!cancelToken.cancelled && result) {
          setTxResult(result);
        }
      } finally {
        if (!cancelToken.cancelled) {
          setIsProcessing(false);
        }
      }
    }, 100);

    return () => {
      cancelToken.cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isActiveAsMessage, conditioned, config, stopAudioPlayback]);

  const handleUseRecordingAsMessage = () => {
    if (!conditioned) return;
    if (conditioned.isNearSilent) {
      setErrorMessage(
        'Cannot transmit a near-silent recording (RMS below noise guard). Please record clearer speech first.'
      );
      return;
    }
    setErrorMessage(null);
    setIsActiveAsMessage(true);
    setShowConditioningDetails(false);
  };

  const handleRecordAgain = () => {
    stopAudioPlayback();
    setIsActiveAsMessage(false);
    setTxResult(null);
    startRecording();
  };

  const rawSpectrumRows = useMemo(() => {
    if (!rawRecording) return [];
    const maxKHz = Math.min(12, rawRecording.sampleRateHz / 2000);
    return mapSpectrumToRows(rawRecording.originalSpectrum, 0, maxKHz, 120);
  }, [rawRecording]);

  const conditionedSpectrumRows = useMemo(() => {
    if (!conditioned) return [];
    return mapSpectrumToRows(conditioned.conditionedSpectrum, 0, 10, 120);
  }, [conditioned]);

  const amSnr = txResult?.amMetrics.outputSnrDb ?? 0;
  const fmSnr = txResult?.fmMetrics.outputSnrDb ?? 0;
  const amNrmse = txResult?.amMetrics.nrmsePercent ?? 0;
  const fmNrmse = txResult?.fmMetrics.nrmsePercent ?? 0;
  const fmBelowThreshold =
    txResult !== null &&
    (txResult.fmTheoreticalReferenceState === 'below' ||
      (txResult.fmMetrics.nrmsePercent > 18 && txResult.fmMetrics.outputSnrDb < 8));

  return (
    <div className="space-y-3.5">
      {/* 1. Microphone Capture & Controls Card */}
      <PanelCard className="p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Mic className="h-4 w-4 text-rose-500 shrink-0" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Real Microphone Voice Source
              </h2>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
              Record {VOICE_MIN_DURATION_SEC}–{VOICE_MAX_DURATION_SEC.toFixed(0)} s of speech, condition it to 3–5 kHz, and drive the shared six-panel AM/FM visualizer and real Web Audio playback below.
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-600 dark:text-emerald-400 shrink-0">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>100% Local Browser DSP</span>
          </div>
        </div>

        {/* Recording Controls Bar */}
        <div className="flex flex-wrap items-center gap-2">
          {!isRecording ? (
            <button
              type="button"
              onClick={startRecording}
              disabled={!isSupported || isDecoding}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors cursor-pointer"
            >
              <Mic className="h-3.5 w-3.5" />
              <span>{rawRecording ? 'Record New Clip' : 'Start Recording'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 hover:opacity-90 px-3.5 py-2 text-xs font-semibold text-white dark:text-slate-900 shadow-xs transition-colors cursor-pointer"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              <span>
                Stop Recording ({elapsedSec.toFixed(1)}s / {VOICE_MAX_DURATION_SEC.toFixed(0)}s)
              </span>
            </button>
          )}

          {rawRecording && !isRecording && (
            <>
              <button
                type="button"
                onClick={() => togglePlayTrack('raw', rawPlaybackBuffer)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  playingTrack === 'raw'
                    ? 'border-sky-500 bg-sky-500/15 text-sky-600 dark:text-sky-300'
                    : 'border-slate-200 dark:border-[#253248] bg-slate-50 dark:bg-[#0D1424] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#161F33]'
                }`}
              >
                {playingTrack === 'raw' ? (
                  <Square className="h-3.5 w-3.5 fill-current" />
                ) : (
                  <Play className="h-3.5 w-3.5 fill-current" />
                )}
                <span>{playingTrack === 'raw' ? 'Stop Original' : 'Playback Original'}</span>
              </button>

              <button
                type="button"
                onClick={handleRecordAgain}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#253248] bg-slate-50 dark:bg-[#0D1424] hover:bg-slate-100 dark:hover:bg-[#161F33] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Record Again</span>
              </button>

              <button
                type="button"
                onClick={handleUseRecordingAsMessage}
                disabled={conditioned?.isNearSilent || isProcessing}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                  isActiveAsMessage
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : 'bg-blue-600 hover:bg-blue-500 text-white shadow-xs'
                }`}
              >
                <AudioLines className="h-3.5 w-3.5" />
                <span>
                  {isActiveAsMessage ? 'Transmitting (Active)' : 'Use Recording as Message'}
                </span>
              </button>
            </>
          )}
        </div>

        {/* Live Recording Visualizer & Level Meter */}
        {isRecording && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/5 p-3 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="inline-flex items-center gap-2 text-rose-600 dark:text-rose-400 font-semibold">
                <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
                RECORDING MICROPHONE INPUT
              </span>
              <span className="tabular-nums text-slate-700 dark:text-slate-300">
                {elapsedSec.toFixed(1)} s / {VOICE_MAX_DURATION_SEC.toFixed(1)} s
              </span>
            </div>
            <canvas
              ref={meterCanvasRef}
              width={640}
              height={56}
              className="w-full h-14 rounded-md border border-slate-200 dark:border-[#1E293B]"
            />
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-slate-500 shrink-0">Level</span>
              <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-[#1E293B] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 via-amber-500 to-rose-500 transition-all duration-75"
                  style={{ width: `${Math.round(liveLevel * 100)}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {isDecoding && (
          <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs text-blue-700 dark:text-blue-300 font-mono">
            Decoding microphone audio locally via Web Audio API...
          </div>
        )}

        {errorMessage && (
          <div className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {infoNotice && !errorMessage && (
          <div className="flex items-start gap-2 rounded-lg border border-blue-500/25 bg-blue-500/5 p-2.5 text-xs text-slate-700 dark:text-slate-300">
            <Info className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" />
            <span>{infoNotice}</span>
          </div>
        )}

        {isProcessing && (
          <div className="rounded-lg border border-blue-500/30 bg-blue-500/5 p-2.5 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-mono text-blue-700 dark:text-blue-300">
              <span>Running real AM &amp; FM DSP modulation, AWGN channel, and demodulation...</span>
              <span className="tabular-nums font-semibold">{progressPct}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-[#1E293B] overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all duration-100"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}
      </PanelCard>

      {/* 2. Collapsible Raw vs. Conditioned Inspection */}
      {rawRecording && conditioned && (
        <PanelCard className="p-3.5 space-y-3">
          <button
            type="button"
            onClick={() => setShowConditioningDetails((v) => !v)}
            className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
          >
            <div>
              <h3 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">
                Voice Signal Conditioning ({rawRecording.durationSec.toFixed(2)} s · {(rawRecording.sampleRateHz / 1000).toFixed(1)} kHz → 24.0 kHz · {(conditioned.bandwidthLimitHz / 1000).toFixed(1)} kHz LPF)
              </h3>
              <p className="text-[11px] font-mono text-slate-500">
                Mono → DC Removal → Anti-Alias LPF → Lanczos-3 Resample → 3–5 kHz LPF → Normalization (Scaled RF fc = {VOICE_RF_CARRIER_HZ / 1000} kHz @ {VOICE_RF_FS_HZ / 1000} kHz)
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <StatusBadge
                tone={conditioned.isNearSilent ? 'warning' : 'success'}
                label={conditioned.isNearSilent ? 'Near-Silent' : 'Conditioned'}
              />
              {showConditioningDetails ? (
                <ChevronUp className="h-4 w-4 text-slate-400" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-400" />
              )}
            </div>
          </button>

          {showConditioningDetails && (
            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-[#1E293B]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
                <SliderControl
                  label="Educational Message Bandwidth Limit"
                  valueDisplay={`${(bandwidthLimitHz / 1000).toFixed(1)} kHz`}
                  value={bandwidthLimitHz / 1000}
                  min={3.0}
                  max={5.0}
                  step={0.2}
                  minLabel="3.0 kHz"
                  maxLabel="5.0 kHz"
                  accentColor="#E11D48"
                  onChange={(kHz) => onBandwidthLimitChange(Math.round(kHz * 1000))}
                />
                <div className="grid grid-cols-2 gap-2 text-[11px] font-mono tabular-nums rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0D1424] p-2.5 text-slate-600 dark:text-slate-300">
                  <div>
                    <span className="text-slate-500 block">Raw Est. BW</span>
                    <strong>{(rawRecording.estimatedBandwidthHz / 1000).toFixed(2)} kHz</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Conditioned BW</span>
                    <strong>{(conditioned.estimatedBandwidthHz / 1000).toFixed(2)} kHz</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">DC Removed</span>
                    <strong>{conditioned.dcOffsetRemovedV.toExponential(1)}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Norm. Gain</span>
                    <strong>{conditioned.gainApplied.toFixed(2)}×</strong>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                <StaticWaveformCanvas
                  title="Full-Clip Conditioned Voice"
                  subtitle={`Duration ${conditioned.durationSec.toFixed(2)} s · Band-limited to ${(conditioned.bandwidthLimitHz / 1000).toFixed(1)} kHz`}
                  series={[
                    {
                      key: 'cond',
                      label: 'Conditioned voice',
                      data: conditioned.conditionedMessage,
                      color: '#F59E0B',
                    },
                  ]}
                  durationSec={conditioned.durationSec}
                  timeUnit="s"
                  yUnit="V"
                  height={130}
                  theme={theme}
                  playheadPosition={playingTrack === 'original' || playingTrack === 'raw' ? playProgress : null}
                />

                <SpectrumChart
                  title="Conditioned Voice Spectrum"
                  subtitle={`Raw ${(rawRecording.estimatedBandwidthHz / 1000).toFixed(1)} kHz → Band-limited ${(conditioned.bandwidthLimitHz / 1000).toFixed(1)} kHz`}
                  badgeLabel="Band-Limited Audio"
                  badgeTone="success"
                  barColor="#F59E0B"
                  data={conditionedSpectrumRows.length > 0 ? conditionedSpectrumRows : rawSpectrumRows}
                  scale="linear"
                  caption="Low-pass filtering keeps recorded speech energy inside the 3–5 kHz message band."
                  height={130}
                />
              </div>
            </div>
          )}
        </PanelCard>
      )}

      {/* 3. Real Web Audio Comparison Table (Original vs Recovered AM vs Recovered FM) */}
      {txResult && (
        <PanelCard className="p-3.5 sm:p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Volume2 className="h-4 w-4 text-blue-500 shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Real Voice Audio Playback &amp; Comparison
                </h3>
                <p className="text-[11px] font-mono text-slate-500">
                  Playback uses actual demodulated AM &amp; FM outputs under identical channel settings
                </p>
              </div>
            </div>
            <StatusBadge
              tone={fmBelowThreshold ? 'danger' : 'info'}
              label={fmBelowThreshold ? 'FM Near/Below Threshold' : '6 Shared Panels Active Below'}
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#1E293B] text-left text-[11px] font-mono text-slate-500">
                  <th className="py-1.5 pr-3">Audio Signal</th>
                  <th className="py-1.5 px-3">Listen (Web Audio)</th>
                  <th className="py-1.5 px-3">RX SNR</th>
                  <th className="py-1.5 px-3">Output SNR</th>
                  <th className="py-1.5 pl-3">NRMSE</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]/70">
                <tr>
                  <td className="py-2.5 pr-3">
                    <div className="font-semibold text-slate-900 dark:text-slate-100">Original voice</div>
                    <div className="text-[10.5px] font-mono text-slate-500">
                      Conditioned {(txResult.bandwidthLimitHz / 1000).toFixed(1)} kHz m(t)
                    </div>
                  </td>
                  <td className="py-2.5 px-3 min-w-[180px]">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => togglePlayTrack('original', txResult.originalPlayback)}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer shrink-0 ${
                          playingTrack === 'original'
                            ? 'bg-amber-600 text-white'
                            : 'bg-slate-100 dark:bg-[#161F33] text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        {playingTrack === 'original' ? <Square className="h-3 w-3 fill-current" /> : <Play className="h-3 w-3 fill-current" />}
                        <span>{playingTrack === 'original' ? 'Stop' : 'Play'}</span>
                      </button>
                      <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-[#1E293B] overflow-hidden">
                        <div
                          className="h-full bg-amber-500"
                          style={{ width: `${playingTrack === 'original' ? Math.round(playProgress * 100) : 0}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-500">Ref</td>
                  <td className="py-2.5 px-3 font-mono text-slate-500">—</td>
                  <td className="py-2.5 pl-3 font-mono text-slate-500">0.0%</td>
                </tr>

                <tr>
                  <td className="py-2.5 pr-3">
                    <div className="font-semibold text-blue-600 dark:text-blue-400">Recovered AM voice</div>
                    <div className="text-[10.5px] font-mono text-slate-500">
                      {config.am.mode.toUpperCase()} · μ = {config.am.modulationIndex.toFixed(2)}
                      {txResult.amPlayback.wasPeakLimited ? ' · Peak-limited' : ''}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 min-w-[180px]">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => togglePlayTrack('am', txResult.amPlayback)}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer shrink-0 ${
                          playingTrack === 'am'
                            ? 'bg-blue-600 text-white'
                            : 'bg-blue-500/10 text-blue-600 dark:text-blue-300 border border-blue-500/30'
                        }`}
                      >
                        {playingTrack === 'am' ? <Square className="h-3 w-3 fill-current" /> : <Play className="h-3 w-3 fill-current" />}
                        <span>{playingTrack === 'am' ? 'Stop' : 'Play AM'}</span>
                      </button>
                      <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-[#1E293B] overflow-hidden">
                        <div
                          className="h-full bg-blue-500"
                          style={{ width: `${playingTrack === 'am' ? Math.round(playProgress * 100) : 0}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {Number.isFinite(txResult.amChannelSnrDb) ? `${txResult.amChannelSnrDb.toFixed(1)} dB` : 'Clean'}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums font-semibold text-blue-600 dark:text-blue-400">
                    {amSnr.toFixed(1)} dB
                  </td>
                  <td className="py-2.5 pl-3 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {amNrmse.toFixed(1)}%
                  </td>
                </tr>

                <tr>
                  <td className="py-2.5 pr-3">
                    <div className="font-semibold text-emerald-600 dark:text-emerald-400">Recovered FM voice</div>
                    <div className="text-[10.5px] font-mono text-slate-500">
                      Δf = {(config.fm.deviationHz / 1000).toFixed(1)} kHz
                      {txResult.fmPlayback.wasPeakLimited ? ' · Peak-limited' : ''}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 min-w-[180px]">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => togglePlayTrack('fm', txResult.fmPlayback)}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer shrink-0 ${
                          playingTrack === 'fm'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30'
                        }`}
                      >
                        {playingTrack === 'fm' ? <Square className="h-3 w-3 fill-current" /> : <Play className="h-3 w-3 fill-current" />}
                        <span>{playingTrack === 'fm' ? 'Stop' : 'Play FM'}</span>
                      </button>
                      <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-[#1E293B] overflow-hidden">
                        <div
                          className="h-full bg-emerald-500"
                          style={{ width: `${playingTrack === 'fm' ? Math.round(playProgress * 100) : 0}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {Number.isFinite(txResult.fmChannelSnrDb) ? `${txResult.fmChannelSnrDb.toFixed(1)} dB` : 'Clean'}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                    {fmSnr.toFixed(1)} dB
                  </td>
                  <td className="py-2.5 pl-3 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {fmNrmse.toFixed(1)}%
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div
            className={`rounded-lg border p-2.5 text-xs leading-relaxed flex items-start gap-2 ${
              fmBelowThreshold
                ? 'border-red-500/30 bg-red-500/5 text-slate-700 dark:text-slate-200'
                : 'border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0D1424] text-slate-600 dark:text-slate-300'
            }`}
          >
            {fmBelowThreshold ? (
              <AlertTriangle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
            )}
            <span>
              {fmBelowThreshold
                ? `FM threshold breakdown: at ${txResult.fmChannelSnrDb.toFixed(1)} dB RX SNR, FM exhibits audible 2π phase-slip clicks (Output SNR ${fmSnr.toFixed(1)} dB, NRMSE ${fmNrmse.toFixed(1)}%) while AM degrades more smoothly into hiss (${amSnr.toFixed(1)} dB, NRMSE ${amNrmse.toFixed(1)}%).`
                : `Switch AM / FM in the top bar or change Presets 1–3 to update both the audio playback above and the six synchronized signal panels below.`}
            </span>
          </div>
        </PanelCard>
      )}
    </div>
  );
}
