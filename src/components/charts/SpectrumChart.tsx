import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSimulation } from '../../hooks/useSimulation';
import { SpectrumScale } from '../../types/simulation';
import { StatusBadge } from '../common/UIPrimitives';

export interface SpectrumMarker {
  freqKHz: number;
  label: string;
  color: string;
}

export interface SpectrumAnnotation {
  label: string;
  value: string;
  color?: string;
}

export function SpectrumChart({
  title,
  subtitle,
  badgeLabel,
  badgeTone,
  barColor,
  data,
  scale,
  caption,
  bandwidthLabel,
  markers,
  annotations,
  height = 200,
}: {
  title: string;
  subtitle: string;
  badgeLabel: string;
  badgeTone: 'warning' | 'success';
  barColor: string;
  data: { freqKHz: number; mag: number }[];
  scale: SpectrumScale;
  caption: string;
  bandwidthLabel?: string;
  markers?: SpectrumMarker[];
  annotations?: SpectrumAnnotation[];
  height?: number;
}) {
  const { theme } = useSimulation();
  const isDark = theme === 'dark';

  const gridStroke = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = isDark ? '#64748B' : '#64748B';
  const tooltipBg = isDark ? '#0D1424' : '#FFFFFF';
  const tooltipBorder = isDark ? '#2A364F' : '#CBD5E1';

  // Snap each requested marker frequency to the nearest real FFT bin present in data
  const snappedMarkers = useMemo(() => {
    if (!markers || markers.length === 0 || data.length === 0) return [];
    const minF = data[0].freqKHz;
    const maxF = data[data.length - 1].freqKHz;
    return markers
      .filter((m) => m.freqKHz >= minF && m.freqKHz <= maxF)
      .map((m) => {
        let bestBin = data[0].freqKHz;
        let bestDist = Math.abs(data[0].freqKHz - m.freqKHz);
        for (let i = 1; i < data.length; i++) {
          const d = Math.abs(data[i].freqKHz - m.freqKHz);
          if (d < bestDist) {
            bestDist = d;
            bestBin = data[i].freqKHz;
          }
        }
        return { ...m, binFreqKHz: bestBin };
      });
  }, [markers, data]);

  return (
    <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#111827] p-3 sm:p-4 flex flex-col min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5 break-words sm:truncate">
            {subtitle}
          </p>
        </div>
        <StatusBadge tone={badgeTone} label={badgeLabel} />
      </div>

      {annotations && annotations.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-2.5 rounded-lg border border-slate-200/80 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0D1424] px-3 py-2 text-[11px] font-mono tabular-nums">
          {annotations.map((item) => (
            <div key={item.label} className="min-w-0">
              <div className="text-[10px] text-slate-500 uppercase tracking-wider truncate">
                {item.label}
              </div>
              <div
                className="font-semibold text-slate-800 dark:text-slate-200 truncate"
                style={item.color ? { color: item.color } : undefined}
              >
                {item.value}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="w-full" style={{ height }}>
        {data.length === 0 ? (
          <div className="h-full flex items-center justify-center rounded-lg border border-dashed border-slate-200 dark:border-[#1E293B] text-xs font-mono text-slate-500">
            No FFT bins in selected Start–Stop frequency span
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 18, right: 12, left: -16, bottom: 2 }}>
              <CartesianGrid stroke={gridStroke} strokeDasharray="2 3" vertical={true} />
              <XAxis
                dataKey="freqKHz"
                tick={{ fill: tickColor, fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
                axisLine={{ stroke: gridStroke }}
                tickLine={false}
                tickFormatter={(v: number) => `${Number(v.toFixed(1))}`}
                minTickGap={24}
              />
              <YAxis
                domain={scale === 'linear' ? [0, 'auto'] : [-80, 10]}
                tick={{ fill: tickColor, fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
                axisLine={{ stroke: gridStroke }}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: tooltipBg,
                  borderColor: tooltipBorder,
                  borderRadius: '8px',
                  fontSize: '11px',
                  fontFamily: 'JetBrains Mono, monospace',
                }}
                labelFormatter={(val) => `f = ${Number(val).toFixed(2)} kHz`}
                formatter={(value) => [
                  `${Number(value ?? 0).toFixed(3)} ${scale === 'linear' ? 'V' : 'dBV'}`,
                  'Magnitude',
                ]}
              />
              {snappedMarkers.map((m, idx) => (
                <ReferenceLine
                  key={`${m.label}-${idx}`}
                  x={m.binFreqKHz}
                  stroke={m.color}
                  strokeDasharray="3 3"
                  strokeWidth={1.2}
                  label={{
                    value: m.label,
                    position: 'top',
                    fill: m.color,
                    fontSize: 10,
                    fontFamily: 'JetBrains Mono, monospace',
                  }}
                />
              ))}
              <Bar dataKey="mag" fill={barColor} maxBarSize={4} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="flex items-center justify-between mt-1 mb-2">
        {bandwidthLabel ? (
          <span className="text-[10px] font-mono text-sky-600 dark:text-sky-400">
            {bandwidthLabel}
          </span>
        ) : (
          <span />
        )}
        <span className="text-[10px] font-mono text-slate-500">Frequency f (kHz)</span>
      </div>

      <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0C1322] px-3 py-1.5 font-mono text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
        {caption}
      </div>
    </div>
  );
}
