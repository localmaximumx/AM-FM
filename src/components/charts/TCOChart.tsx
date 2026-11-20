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
import { TCOBreakdownRow } from '../../types/simulation';

export function TCOChart({ rows }: { rows: TCOBreakdownRow[] }) {
  const { theme } = useSimulation();
  const isDark = theme === 'dark';

  const gridStroke = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = isDark ? '#64748B' : '#64748B';
  const tooltipBg = isDark ? '#0D1424' : '#FFFFFF';
  const tooltipBorder = isDark ? '#2A364F' : '#CBD5E1';

  const data = rows.map((r) => ({
    name: r.label,
    Capex: Number(r.capexKUsd.toFixed(1)),
    Energy: Number(r.energyKUsd.toFixed(1)),
    Maintenance: Number(r.maintenanceKUsd.toFixed(1)),
    Licence: Number(r.licenceKUsd.toFixed(1)),
    Staff: Number(r.staffKUsd.toFixed(1)),
  }));

  return (
    <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#111827] p-4 flex flex-col h-full">
      <div className="mb-3">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          5-year TCO by cost component
        </h3>
        <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
          k USD, undiscounted
        </p>
      </div>

      <div className="flex-1 min-h-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 12, left: -10, bottom: 4 }} barSize={56}>
            <CartesianGrid stroke={gridStroke} strokeDasharray="2 3" vertical={false} />
            <XAxis
              dataKey="name"
              tick={{ fill: tickColor, fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
              axisLine={{ stroke: gridStroke }}
              tickLine={false}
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
              formatter={(value, name) => [`$${Number(value ?? 0).toFixed(1)}k`, String(name ?? '')]}
            />
            <Bar dataKey="Capex" stackId="tco" fill="#3B82F6" isAnimationActive={false} />
            <Bar dataKey="Energy" stackId="tco" fill="#14B8A6" isAnimationActive={false} />
            <Bar dataKey="Maintenance" stackId="tco" fill="#8B5CF6" isAnimationActive={false} />
            <Bar dataKey="Licence" stackId="tco" fill="#64748B" isAnimationActive={false} />
            <Bar
              dataKey="Staff"
              stackId="tco"
              fill="#CBD5E1"
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="flex flex-wrap items-center gap-4 mt-2 pt-2 border-t border-slate-100 dark:border-[#1E293B] text-[11px] text-slate-500 dark:text-slate-400">
        {[
          { label: 'Capex', color: '#3B82F6' },
          { label: 'Energy', color: '#14B8A6' },
          { label: 'Maintenance', color: '#8B5CF6' },
          { label: 'Licence', color: '#64748B' },
          { label: 'Staff', color: '#CBD5E1' },
        ].map((item) => (
          <span key={item.label} className="flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-xs inline-block"
              style={{ backgroundColor: item.color }}
            />
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}
