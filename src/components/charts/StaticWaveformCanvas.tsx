import React, { useEffect, useMemo, useRef } from 'react';
import { downsampleMinMax } from '../../simulation/voice';

export interface StaticWaveformSeries {
  key: string;
  label: string;
  data: Float64Array;
  color: string;
  alpha?: number;
}

export interface StaticWaveformCanvasProps {
  title: string;
  subtitle?: string;
  series: StaticWaveformSeries[];
  durationSec: number;
  timeUnit?: 's' | 'ms' | 'us';
  yUnit?: string;
  height?: number;
  theme: 'dark' | 'light';
  /** Optional normalized playback progress [0..1] to draw a vertical playhead */
  playheadPosition?: number | null;
}

function niceBound(rawMax: number): number {
  if (!Number.isFinite(rawMax) || rawMax <= 1e-6) return 1.0;
  const padded = rawMax * 1.15;
  const mag = Math.pow(10, Math.floor(Math.log10(padded)));
  const norm = padded / mag;
  const nice = norm <= 1 ? 1 : norm <= 1.5 ? 1.5 : norm <= 2 ? 2 : norm <= 3 ? 3 : norm <= 5 ? 5 : 10;
  return nice * mag;
}

/**
 * High-DPI Canvas waveform renderer optimized for full-duration voice clips
 * (up to hundreds of thousands of samples) using exact min/max envelope binning
 * so peaks are never dropped and React never re-renders per sample.
 */
export function StaticWaveformCanvas({
  title,
  subtitle,
  series,
  durationSec,
  timeUnit = 's',
  yUnit = 'V',
  height = 160,
  theme,
  playheadPosition = null,
}: StaticWaveformCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Precompute symmetric peak bound & binned min/max envelope once per data update
  const { yMax, binnedSeries } = useMemo(() => {
    let peak = 0;
    const binned = series.map((s) => {
      const env = downsampleMinMax(s.data, 720);
      for (let i = 0; i < env.max.length; i++) {
        const a = Math.abs(env.max[i]);
        const b = Math.abs(env.min[i]);
        if (a > peak) peak = a;
        if (b > peak) peak = b;
      }
      return { ...s, env };
    });
    return { yMax: niceBound(peak), binnedSeries: binned };
  }, [series]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const draw = () => {
      const rect = container.getBoundingClientRect();
      const width = rect.width;
      if (width <= 0) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const backingW = Math.round(width * dpr);
      const backingH = Math.round(height * dpr);
      if (canvas.width !== backingW || canvas.height !== backingH) {
        canvas.width = backingW;
        canvas.height = backingH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const isDark = theme === 'dark';
      const bg = isDark ? '#0B1220' : '#F8FAFC';
      const grid = isDark ? 'rgba(51, 65, 85, 0.45)' : 'rgba(203, 213, 225, 0.75)';
      const zeroLine = isDark ? 'rgba(100, 116, 139, 0.55)' : 'rgba(148, 163, 184, 0.85)';
      const text = isDark ? '#94A3B8' : '#475569';

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      const isCompact = width < 440;
      const padLeft = isCompact ? 38 : 46;
      const padRight = 12;
      const padTop = 14;
      const padBottom = 24;
      const plotW = Math.max(10, width - padLeft - padRight);
      const plotH = Math.max(10, height - padTop - padBottom);

      // Grid
      ctx.save();
      ctx.strokeStyle = grid;
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 3]);
      const vDivs = 5;
      for (let i = 0; i <= vDivs; i++) {
        const x = Math.round(padLeft + (plotW * i) / vDivs) + 0.5;
        ctx.beginPath();
        ctx.moveTo(x, padTop);
        ctx.lineTo(x, padTop + plotH);
        ctx.stroke();
      }
      for (let i = 0; i <= 4; i++) {
        const y = Math.round(padTop + (plotH * i) / 4) + 0.5;
        ctx.beginPath();
        ctx.moveTo(padLeft, y);
        ctx.lineTo(padLeft + plotW, y);
        ctx.stroke();
      }
      ctx.restore();

      // Zero line
      const yZero = Math.round(padTop + plotH / 2) + 0.5;
      ctx.strokeStyle = zeroLine;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padLeft, yZero);
      ctx.lineTo(padLeft + plotW, yZero);
      ctx.stroke();

      // Y ticks
      ctx.fillStyle = text;
      ctx.font = '10px "JetBrains Mono", ui-monospace, monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      [yMax, 0, -yMax].forEach((val, idx) => {
        const y = padTop + (plotH * idx) / 2;
        const lbl = val === 0 ? '0.0' : `${val > 0 ? '+' : ''}${val.toFixed(Math.abs(val) >= 10 ? 1 : 2)}`;
        ctx.fillText(lbl, padLeft - 5, y);
      });

      // X ticks
      const mult = timeUnit === 'us' ? 1e6 : timeUnit === 'ms' ? 1e3 : 1;
      const span = durationSec * mult;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let i = 0; i <= vDivs; i++) {
        const x = padLeft + (plotW * i) / vDivs;
        const tVal = (span * i) / vDivs;
        const lbl = timeUnit === 's' ? `${tVal.toFixed(2)}s` : `${tVal.toFixed(1)}`;
        ctx.fillText(lbl, x, padTop + plotH + 5);
      }

      const toY = (v: number) => {
        const c = Math.max(-yMax, Math.min(yMax, v));
        return padTop + plotH / 2 - (c / yMax) * (plotH / 2);
      };

      // Waveform traces
      ctx.save();
      ctx.beginPath();
      ctx.rect(padLeft, padTop, plotW, plotH);
      ctx.clip();

      for (const s of binnedSeries) {
        const bins = s.env.min.length;
        if (bins === 0 || s.data.length === 0) continue;
        ctx.save();
        ctx.strokeStyle = s.color;
        ctx.globalAlpha = s.alpha ?? 1;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        for (let b = 0; b < bins; b++) {
          const x = padLeft + (b / Math.max(1, bins - 1)) * plotW;
          const yHi = toY(s.env.max[b]);
          const yLo = toY(s.env.min[b]);
          if (Math.abs(yLo - yHi) < 1.2) {
            if (b === 0) ctx.moveTo(x, (yHi + yLo) / 2);
            else ctx.lineTo(x, (yHi + yLo) / 2);
          } else {
            ctx.moveTo(x, yHi);
            ctx.lineTo(x, yLo);
          }
        }
        ctx.stroke();
        ctx.restore();
      }

      // Playhead cursor
      if (playheadPosition !== null && playheadPosition >= 0 && playheadPosition <= 1) {
        const px = padLeft + playheadPosition * plotW;
        ctx.strokeStyle = '#22D3EE';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, padTop);
        ctx.lineTo(px, padTop + plotH);
        ctx.stroke();
      }

      ctx.restore();

      // Frame border & unit
      ctx.strokeStyle = grid;
      ctx.lineWidth = 1;
      ctx.strokeRect(padLeft + 0.5, padTop + 0.5, plotW - 1, plotH - 1);

      ctx.fillStyle = text;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText(`Y: ${yUnit} · t (${timeUnit})`, width - padRight, height - 2);
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(container);
    return () => observer.disconnect();
  }, [binnedSeries, durationSec, height, playheadPosition, theme, timeUnit, yMax, yUnit]);

  return (
    <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#111827] p-3 sm:p-4 flex flex-col min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-tight">
            {title}
          </h3>
          {subtitle && (
            <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              {subtitle}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 shrink-0">
          {series.map((s) => (
            <div key={s.key} className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="inline-block w-3 h-0.5 rounded" style={{ backgroundColor: s.color }} />
              <span className="font-mono">{s.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div
        ref={containerRef}
        className="w-full overflow-hidden rounded-lg border border-slate-200/80 dark:border-[#1E293B]"
        style={{ height }}
      >
        <canvas ref={canvasRef} aria-label={title} className="block w-full h-full" />
      </div>
    </div>
  );
}
