import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { PlaybackController, PlaybackSnapshot } from '../../hooks/useSimulation';
import { HelpTooltip, HelpTooltipProps } from '../common/UIPrimitives';

export interface OscilloscopeTrace {
  key: string;
  label: string;
  data: Float64Array;
  color: string;
  lineWidth?: number;
  dashed?: boolean;
}

export interface OscilloscopeCanvasProps {
  title: string;
  subtitle?: string;
  help?: HelpTooltipProps;
  timeSec: Float64Array;
  traces: OscilloscopeTrace[];
  /** Displayed horizontal time span in seconds (e.g., 100e-6 for RF carrier, 1.2e-3 for baseband) */
  windowDurationSec: number;
  /** Shared reference max window used to synchronize cursor travel across different time-scale scopes */
  syncReferenceWindowSec?: number;
  timeUnit: 'ms' | 'us';
  height?: number;
  playback: PlaybackController;
  theme: 'dark' | 'light';
  /** Optional explicit [min, max] Y bounds for offset signals such as 1 + ka*m(t) or fi(t) in kHz */
  yBounds?: [number, number];
  /** Optional reference horizontal axis value (defaults to 0) */
  referenceLineY?: number;
  /** Optional Y-axis unit label shown beside top-right or ticks */
  yUnit?: string;
}

function niceSymmetricBound(rawMax: number): number {
  if (!Number.isFinite(rawMax) || rawMax <= 1e-6) return 1.0;
  const padded = rawMax * 1.15;
  const magnitude = Math.pow(10, Math.floor(Math.log10(padded)));
  const norm = padded / magnitude;
  let nice: number;
  if (norm <= 1.0) nice = 1.0;
  else if (norm <= 1.25) nice = 1.25;
  else if (norm <= 1.5) nice = 1.5;
  else if (norm <= 2.0) nice = 2.0;
  else if (norm <= 2.5) nice = 2.5;
  else if (norm <= 3.0) nice = 3.0;
  else if (norm <= 4.0) nice = 4.0;
  else if (norm <= 5.0) nice = 5.0;
  else if (norm <= 6.0) nice = 6.0;
  else if (norm <= 8.0) nice = 8.0;
  else nice = 10.0;
  return nice * magnitude;
}

/**
 * High-DPI HTML5 Canvas oscilloscope rendering directly from precomputed DSP Float64Arrays.
 * Subscribes to a single shared RAF PlaybackController so all oscilloscopes stay frame-locked
 * with zero per-frame React re-renders and zero carrier decimation distortion.
 */
export function OscilloscopeCanvas({
  title,
  subtitle,
  help,
  timeSec,
  traces,
  windowDurationSec,
  syncReferenceWindowSec = 0.0012,
  timeUnit,
  height = 196,
  playback,
  theme,
  yBounds,
  referenceLineY = 0,
  yUnit,
}: OscilloscopeCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef<{ width: number; height: number }>({ width: 640, height });

  // Compute stable vertical range once per DSP result (never jitters during animation)
  const [yMinVal, yMaxVal] = useMemo<[number, number]>(() => {
    if (yBounds && Number.isFinite(yBounds[0]) && Number.isFinite(yBounds[1]) && yBounds[1] > yBounds[0]) {
      return yBounds;
    }
    let peak = 0;
    for (const trace of traces) {
      const arr = trace.data;
      const len = arr.length;
      // Exclude edge 2% when determining scale so single filter boundary spikes don't flatten view
      const edge = Math.min(Math.floor(len * 0.02), 64);
      const start = len > edge * 2 ? edge : 0;
      const end = len > edge * 2 ? len - edge : len;
      for (let i = start; i < end; i++) {
        const v = Math.abs(arr[i]);
        if (Number.isFinite(v) && v > peak) peak = v;
      }
    }
    const bound = niceSymmetricBound(peak);
    return [-bound, bound];
  }, [traces, yBounds]);

  const drawFrame = useCallback(
    (snapshot: PlaybackSnapshot) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const { width, height: cssHeight } = sizeRef.current;
      if (width <= 0 || cssHeight <= 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const backingW = Math.round(width * dpr);
      const backingH = Math.round(cssHeight * dpr);
      if (canvas.width !== backingW || canvas.height !== backingH) {
        canvas.width = backingW;
        canvas.height = backingH;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const isDark = theme === 'dark';
      const bgColor = isDark ? '#0B1220' : '#F8FAFC';
      const gridColor = isDark ? 'rgba(51, 65, 85, 0.45)' : 'rgba(203, 213, 225, 0.75)';
      const zeroLineColor = isDark ? 'rgba(100, 116, 139, 0.55)' : 'rgba(148, 163, 184, 0.85)';
      const textColor = isDark ? '#94A3B8' : '#475569';
      const mutedTextColor = isDark ? '#64748B' : '#64748B';
      const cursorColor =
        snapshot.state === 'running'
          ? '#22D3EE'
          : snapshot.state === 'paused'
            ? '#F59E0B'
            : '#64748B';

      // Clear background
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, width, cssHeight);

      // Responsive plot layout bounds for mobile & tablet widths
      const isCompact = width < 480;
      const isVeryCompact = width < 360;
      const padLeft = isCompact ? 38 : 48;
      const padRight = isCompact ? 10 : 14;
      const padTop = 22;
      const padBottom = 28;
      const plotW = Math.max(10, width - padLeft - padRight);
      const plotH = Math.max(10, cssHeight - padTop - padBottom);

      // Draw graticule grid (5 horizontal divisions on desktop/tablet, 4 on very narrow phones)
      ctx.save();
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 3]);

      const vDivs = isVeryCompact ? 4 : 5;
      for (let i = 0; i <= vDivs; i++) {
        const x = Math.round(padLeft + (plotW * i) / vDivs) + 0.5;
        ctx.beginPath();
        ctx.moveTo(x, padTop);
        ctx.lineTo(x, padTop + plotH);
        ctx.stroke();
      }

      const hDivs = 4;
      for (let i = 0; i <= hDivs; i++) {
        const y = Math.round(padTop + (plotH * i) / hDivs) + 0.5;
        ctx.beginPath();
        ctx.moveTo(padLeft, y);
        ctx.lineTo(padLeft + plotW, y);
        ctx.stroke();
      }
      ctx.restore();

      const ySpan = Math.max(1e-9, yMaxVal - yMinVal);
      const valueToY = (v: number) => {
        const clamped = Math.max(yMinVal - ySpan * 0.05, Math.min(yMaxVal + ySpan * 0.05, v));
        return padTop + ((yMaxVal - clamped) / ySpan) * plotH;
      };

      // Reference axis (0 V by default, or fc / 1.0 when customized)
      if (referenceLineY >= yMinVal && referenceLineY <= yMaxVal) {
        const yRef = Math.round(valueToY(referenceLineY)) + 0.5;
        ctx.save();
        ctx.strokeStyle = zeroLineColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padLeft, yRef);
        ctx.lineTo(padLeft + plotW, yRef);
        ctx.stroke();
        ctx.restore();
      }

      // Determine sample window from real Float64Array time axis
      const N = timeSec.length;
      const dt = N > 1 ? timeSec[1] - timeSec[0] : 1e-6;
      const totalDuration = N > 1 ? timeSec[N - 1] : 0;
      const effectiveWindow = Math.min(windowDurationSec, Math.max(dt, totalDuration));
      const windowSamples = Math.max(2, Math.round(effectiveWindow / dt));

      // Synchronize physical simulation start time t0 across all scopes using shared reference span
      const sharedRefWindow = Math.min(syncReferenceWindowSec, totalDuration);
      const sharedScrollSpan = Math.max(0, totalDuration - sharedRefWindow);
      const localMaxStart = Math.max(0, totalDuration - effectiveWindow);
      const tStart =
        localMaxStart > 0
          ? Math.min(snapshot.position * sharedScrollSpan, localMaxStart)
          : 0;
      const startIdx = Math.max(0, Math.min(N - 2, Math.round(tStart / dt)));
      const endIdx = Math.min(N - 1, startIdx + windowSamples);
      const actualSpan = Math.max(1, endIdx - startIdx);

      // Draw Y-axis labels
      ctx.fillStyle = textColor;
      ctx.font = `${isCompact ? '9.5px' : '10px'} "JetBrains Mono", ui-monospace, monospace`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      const yMid = (yMinVal + yMaxVal) / 2;
      const yTickVals = [
        yMaxVal,
        (yMaxVal + yMid) / 2,
        yMid,
        (yMinVal + yMid) / 2,
        yMinVal,
      ];
      for (let i = 0; i < yTickVals.length; i++) {
        const val = yTickVals[i];
        const y = padTop + (plotH * i) / (yTickVals.length - 1);
        const formatted =
          Math.abs(val) < 1e-6
            ? '0.0'
            : `${val > 0 && yMinVal < 0 ? '+' : ''}${
                Math.abs(val) >= 100
                  ? val.toFixed(0)
                  : Math.abs(val) >= 10 || (isCompact && Math.abs(val) >= 1)
                    ? val.toFixed(1)
                    : val.toFixed(2)
              }`;
        ctx.fillText(formatted, padLeft - 5, y);
      }

      // Draw X-axis labels (stable relative time axis 0 .. window in us or ms)
      const mult = timeUnit === 'us' ? 1e6 : 1e3;
      const spanInUnit = effectiveWindow * mult;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let i = 0; i <= vDivs; i++) {
        const x = padLeft + (plotW * i) / vDivs;
        const tVal = (spanInUnit * i) / vDivs;
        const label =
          timeUnit === 'us'
            ? `${Math.round(tVal)}`
            : spanInUnit < 1
              ? tVal.toFixed(2)
              : tVal.toFixed(2);
        ctx.fillText(label, x, padTop + plotH + 6);
      }

      // Clip to plot area before stroking traces
      ctx.save();
      ctx.beginPath();
      ctx.rect(padLeft, padTop, plotW, plotH);
      ctx.clip();

      // Render each real DSP trace directly from Float64Array
      for (const trace of traces) {
        const arr = trace.data;
        if (!arr || arr.length === 0) continue;

        ctx.save();
        ctx.strokeStyle = trace.color;
        ctx.lineWidth = trace.lineWidth ?? 1.75;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        if (trace.dashed) {
          ctx.setLineDash([5, 4]);
        }

        ctx.beginPath();

        // Preserve full peak fidelity: draw every sample natively unless > 2 samples per pixel,
        // in which case draw exact min/max envelope per horizontal pixel column (never drops RF peaks).
        if (actualSpan <= plotW * 2) {
          for (let i = startIdx; i <= endIdx; i++) {
            const x = padLeft + ((i - startIdx) / actualSpan) * plotW;
            const y = valueToY(arr[i]);
            if (i === startIdx) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
        } else {
          const cols = Math.floor(plotW);
          for (let col = 0; col <= cols; col++) {
            const s0 = startIdx + Math.floor((col / cols) * actualSpan);
            const s1 = Math.min(
              endIdx,
              startIdx + Math.floor(((col + 1) / cols) * actualSpan)
            );
            let minV = arr[s0];
            let maxV = arr[s0];
            for (let k = s0 + 1; k <= s1; k++) {
              const v = arr[k];
              if (v < minV) minV = v;
              if (v > maxV) maxV = v;
            }
            const x = padLeft + col;
            const yMin = valueToY(maxV);
            const yMaxPx = valueToY(minV);
            if (col === 0) {
              ctx.moveTo(x, yMin);
              ctx.lineTo(x, yMaxPx);
            } else {
              ctx.lineTo(x, yMin);
              ctx.lineTo(x, yMaxPx);
            }
          }
        }

        ctx.stroke();
        ctx.restore();
      }

      // Draw subtle vertical trigger marker at left edge (t0 reference)
      ctx.save();
      ctx.strokeStyle = cursorColor;
      ctx.globalAlpha = snapshot.state === 'idle' ? 0.35 : 0.7;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(padLeft + 1, padTop);
      ctx.lineTo(padLeft + 1, padTop + plotH);
      ctx.stroke();
      ctx.restore();

      ctx.restore(); // end clip

      // Plot frame border
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      ctx.strokeRect(padLeft + 0.5, padTop + 0.5, plotW - 1, plotH - 1);

      // Top status & synchronized playback time readout (drawn directly on Canvas)
      const tStartMs = (startIdx * dt * 1000).toFixed(2);
      const tEndMs = (endIdx * dt * 1000).toFixed(2);
      const stateLabel =
        snapshot.state === 'running'
          ? 'LIVE'
          : snapshot.state === 'paused'
            ? 'PAUSED'
            : 'IDLE';

      const isShortHeader = width < 540;

      ctx.fillStyle = cursorColor;
      ctx.beginPath();
      ctx.arc(padLeft + 6, 11, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = textColor;
      ctx.font = `600 ${isCompact ? '9.5px' : '10px'} "JetBrains Mono", ui-monospace, monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const leftStatusText = isShortHeader
        ? `${stateLabel} · ${tStartMs}–${tEndMs} ms`
        : `${stateLabel} · t = ${tStartMs} → ${tEndMs} ms (${actualSpan + 1} native samples)`;
      ctx.fillText(leftStatusText, padLeft + 14, 11);

      // Top-right horizontal scale indicator
      ctx.fillStyle = mutedTextColor;
      ctx.textAlign = 'right';
      const spanLabel = isShortHeader
        ? timeUnit === 'us'
          ? `${Math.round(spanInUnit)} μs`
          : `${spanInUnit.toFixed(2)} ms`
        : timeUnit === 'us'
          ? `Window: ${Math.round(spanInUnit)} μs (${Math.round(spanInUnit / vDivs)} μs/div)`
          : `Window: ${spanInUnit.toFixed(2)} ms (${(spanInUnit / vDivs).toFixed(2)} ms/div)`;
      ctx.fillText(spanLabel, width - padRight, 11);

      // Bottom-right axis unit label
      ctx.fillStyle = mutedTextColor;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText(yUnit ? `Y: ${yUnit} · Δt (${timeUnit})` : `Δt (${timeUnit})`, width - padRight, cssHeight - 2);

      // Bottom-left synchronized buffer playback position bar
      const barW = Math.min(isCompact ? 96 : 140, plotW * 0.28);
      const barH = 3;
      const barX = padLeft;
      const barY = cssHeight - 6;
      ctx.fillStyle = isDark ? 'rgba(51, 65, 85, 0.5)' : 'rgba(203, 213, 225, 0.9)';
      ctx.fillRect(barX, barY, barW, barH);
      ctx.fillStyle = cursorColor;
      ctx.fillRect(barX, barY, Math.max(4, barW * snapshot.position), barH);
    },
    [timeSec, traces, windowDurationSec, syncReferenceWindowSec, timeUnit, yMinVal, yMaxVal, referenceLineY, yUnit, theme]
  );

  // Subscribe to the single coordinated playback controller & handle ResizeObserver cleanly
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width > 0) {
        sizeRef.current = { width: rect.width, height };
        drawFrame(playback.getSnapshot());
      }
    };

    updateSize();

    const observer = new ResizeObserver(updateSize);
    observer.observe(container);

    const unsubscribe = playback.subscribe(drawFrame);

    return () => {
      unsubscribe();
      observer.disconnect();
    };
  }, [playback, drawFrame, height]);

  return (
    <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#111827] p-3 sm:p-4 flex flex-col min-w-0">
      {/* Header + Legend */}
      <div className="flex flex-wrap items-start justify-between gap-2 mb-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-tight">
              {title}
            </h3>
            {help && <HelpTooltip {...help} />}
          </div>
          {subtitle && (
            <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2 sm:truncate">
              {subtitle}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 shrink-0">
          {traces.map((t) => (
            <div
              key={t.key}
              className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400"
            >
              <span
                className="inline-block w-3.5 h-0"
                style={{
                  borderTop: `${t.lineWidth ? Math.min(2.5, t.lineWidth) : 2}px ${
                    t.dashed ? 'dashed' : 'solid'
                  } ${t.color}`,
                }}
              />
              <span className="font-mono">{t.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* High-DPI Canvas Plot */}
      <div
        ref={containerRef}
        className="w-full overflow-hidden rounded-lg border border-slate-200/80 dark:border-[#1E293B]"
        style={{ height }}
      >
        <canvas
          ref={canvasRef}
          aria-label={title}
          className="block w-full h-full"
        />
      </div>
    </div>
  );
}
