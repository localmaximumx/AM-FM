import React from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSimulation } from '../../hooks/useSimulation';

export function HistogramChart({
  data,
  height = 200,
}: {
  data: { binCenter: number; density: number; gaussianPdf: number }[];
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
      <div className="flex items-start justify-between gap-2 mb-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Noise distribution
          </h3>
          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
            Histogram vs Gaussian pdf
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-mono text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-0.5 bg-red-400" />
            samples
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-0.5 bg-cyan-400" />
            𝒩(0, σ²)
          </span>
        </div>
      </div>

      <div className="w-full" style={{ height }}>
        {data.length === 0 ? (
          <div className="h-full flex items-center justify-center text-xs font-mono text-slate-500 border border-dashed border-slate-200 dark:border-[#1E293B] rounded-lg">
            AWGN disabled (σ = 0 V)
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 8, right: 10, left: -16, bottom: 2 }}>
              <CartesianGrid stroke={gridStroke} strokeDasharray="2 3" />
              <XAxis
                dataKey="binCenter"
                tick={{ fill: tickColor, fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
                axisLine={{ stroke: gridStroke }}
                tickLine={false}
                tickFormatter={(v: number) => `${Number(v.toFixed(2))}`}
              />
              <YAxis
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
                labelFormatter={(v) => `Amplitude = ${v} V`}
                formatter={(val, name) => [Number(val ?? 0).toFixed(3), String(name ?? '')]}
              />
              <Bar
                dataKey="density"
                name="Sample density"
                fill="rgba(248, 113, 113, 0.55)"
                stroke="#F87171"
                strokeWidth={1}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="gaussianPdf"
                name="Gaussian PDF"
                stroke="#22D3EE"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="flex justify-end mt-1">
        <span className="text-[10px] font-mono text-slate-500">
          Amplitude (V) · density (1/V)
        </span>
      </div>
    </div>
  );
}
