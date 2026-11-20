import React from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSimulation } from '../../hooks/useSimulation';

export interface SignalSeriesConfig {
  key: string;
  label: string;
  color: string;
  strokeWidth?: number;
  dashed?: boolean;
  dot?: boolean;
}

export function SignalChart({
  title,
  subtitle,
  data,
  series,
  xAxisLabel = 'Time t (ms)',
  yDomain,
  yTicks,
  xTicks,
  referenceY,
  height = 200,
}: {
  title: string;
  subtitle?: string;
  data: Array<Record<string, number>>;
  series: SignalSeriesConfig[];
  xAxisLabel?: string;
  yDomain?: [number | 'auto', number | 'auto'];
  yTicks?: number[];
  xTicks?: number[];
  referenceY?: number;
  height?: number;
}) {
  const { theme } = useSimulation();
  const isDark = theme === 'dark';

  const gridStroke = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = isDark ? '#64748B' : '#64748B';
  const tooltipBg = isDark ? '#0D1424' : '#FFFFFF';
  const tooltipBorder = isDark ? '#2A364F' : '#CBD5E1';

  return (
    <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#111827] p-4 flex flex-col">
      {/* Header + Legend */}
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
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {series.map((s) => (
            <div key={s.key} className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              <span
                className="inline-block w-3 h-0.5 rounded-full"
                style={{
                  backgroundColor: s.color,
                  borderTop: s.dashed ? `2px dashed ${s.color}` : undefined,
                }}
              />
              <span className="font-mono">{s.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Plot */}
      <div className="w-full" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 10, left: -18, bottom: 2 }}>
            <CartesianGrid stroke={gridStroke} strokeDasharray="2 3" vertical={true} />
            <XAxis
              dataKey="t"
              type="number"
              domain={['dataMin', 'dataMax']}
              ticks={xTicks}
              tick={{ fill: tickColor, fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
              axisLine={{ stroke: gridStroke }}
              tickLine={false}
            />
            <YAxis
              domain={yDomain ?? ['auto', 'auto']}
              ticks={yTicks}
              tick={{ fill: tickColor, fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
              axisLine={{ stroke: gridStroke }}
              tickLine={false}
              tickFormatter={(v: number) => (v > 0 ? `+${Number(v.toFixed(2))}` : `${Number(v.toFixed(2))}`)}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: tooltipBg,
                borderColor: tooltipBorder,
                borderRadius: '8px',
                fontSize: '11px',
                fontFamily: 'JetBrains Mono, monospace',
              }}
              labelFormatter={(val) => `t = ${val}`}
              formatter={(value, name) => [Number(value ?? 0).toFixed(4), String(name ?? '')]}
            />
            {referenceY !== undefined && (
              <ReferenceLine
                y={referenceY}
                stroke={isDark ? '#475569' : '#94A3B8'}
                strokeDasharray="4 4"
              />
            )}
            <ReferenceLine y={0} stroke={isDark ? '#334155' : '#CBD5E1'} strokeDasharray="3 3" />
            {series.map((s) => (
              <Line
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={s.label}
                stroke={s.color}
                strokeWidth={s.strokeWidth ?? 1.75}
                strokeDasharray={s.dashed ? '4 3' : undefined}
                dot={false}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Bottom Right X-axis label */}
      <div className="flex justify-end mt-1">
        <span className="text-[10px] font-mono text-slate-500">{xAxisLabel}</span>
      </div>
    </div>
  );
}
