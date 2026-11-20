import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSimulation } from '../../hooks/useSimulation';
import { SpectrumScale } from '../../types/simulation';
import { StatusBadge } from '../common/UIPrimitives';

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
  height?: number;
}) {
  const { theme } = useSimulation();
  const isDark = theme === 'dark';

  const gridStroke = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = isDark ? '#64748B' : '#64748B';
  const tooltipBg = isDark ? '#0D1424' : '#FFFFFF';
  const tooltipBorder = isDark ? '#2A364F' : '#CBD5E1';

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

      <div className="w-full" style={{ height }}>
        {data.length === 0 ? (
          <div className="h-full flex items-center justify-center rounded-lg border border-dashed border-slate-200 dark:border-[#1E293B] text-xs font-mono text-slate-500">
            No FFT bins in selected Start–Stop frequency span
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 10, left: -16, bottom: 2 }}>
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

      <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0C1322] px-3 py-1.5 font-mono text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed sm:truncate">
        {caption}
      </div>
    </div>
  );
}
