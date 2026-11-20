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
import { SNRSweepPoint } from '../../simulation/engine';

export function SNRSweepChart({
  data,
  operatingSnrDb,
  awgnEnabled,
}: {
  data: SNRSweepPoint[];
  operatingSnrDb: number;
  awgnEnabled: boolean;
}) {
  const { theme } = useSimulation();
  const isDark = theme === 'dark';

  const gridStroke = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = isDark ? '#64748B' : '#64748B';
  const tooltipBg = isDark ? '#0D1424' : '#FFFFFF';
  const tooltipBorder = isDark ? '#2A364F' : '#CBD5E1';

  return (
    <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#111827] p-4 flex flex-col h-full">
      <div className="mb-2">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Recovery error vs input SNR
        </h3>
        <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
          NRMSE of m̂(t) · live sweep of the simulator demodulators
        </p>
      </div>

      <div className="flex-1 min-h-[220px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 2 }}>
            <CartesianGrid stroke={gridStroke} strokeDasharray="2 3" />
            <XAxis
              dataKey="snrDb"
              type="number"
              domain={[0, 40]}
              ticks={[0, 10, 20, 30, 40]}
              tick={{ fill: tickColor, fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
              axisLine={{ stroke: gridStroke }}
              tickLine={false}
            />
            <YAxis
              scale="log"
              domain={[0.1, 100]}
              ticks={[0.1, 1, 10, 100]}
              tick={{ fill: tickColor, fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
              axisLine={{ stroke: gridStroke }}
              tickLine={false}
              tickFormatter={(v: number) => (v === 0.1 ? '0.1 %' : `${v}`)}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: tooltipBg,
                borderColor: tooltipBorder,
                borderRadius: '8px',
                fontSize: '11px',
                fontFamily: 'JetBrains Mono, monospace',
              }}
              labelFormatter={(v) => `Input SNR = ${v} dB`}
              formatter={(val, name) => [`${Number(val ?? 0).toFixed(2)} %`, String(name ?? '')]}
            />
            {awgnEnabled && (
              <ReferenceLine
                x={Math.max(0, Math.min(40, operatingSnrDb))}
                stroke="#22D3EE"
                strokeDasharray="4 4"
              />
            )}
            <Line
              type="monotone"
              dataKey="amNrmse"
              name="AM"
              stroke="#F59E0B"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="fmNrmse"
              name="FM"
              stroke="#10B981"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 mt-2">
        <div className="flex items-center gap-4 text-[11px] font-mono text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-0.5 bg-amber-500" />
            AM
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-0.5 bg-emerald-500" />
            FM
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-3 border-t-2 border-dashed border-cyan-400" />
            Operating point ({awgnEnabled ? `${operatingSnrDb} dB` : 'Clean'})
          </span>
        </div>
        <span className="text-[10px] font-mono text-slate-500">Input SNR (dB)</span>
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
        Both chains use IF bandpass pre-filtering at equal channel SNR (over fs/2); the ~10 dB IF FM
        click threshold falls below 0 dB broadband SNR due to IF processing gain.
      </p>
    </div>
  );
}
