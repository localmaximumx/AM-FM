import React, { useState } from 'react';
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
  const [showReceivers, setShowReceivers] = useState(true);
  const isDark = theme === 'dark';

  const gridStroke = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = '#64748B';
  const tooltipBg = isDark ? '#0D1424' : '#FFFFFF';
  const tooltipBorder = isDark ? '#2A364F' : '#CBD5E1';

  const data = rows.map((r) => ({
    name: r.label,
    Capex: Number(r.capexKUsd.toFixed(1)),
    Energy: Number(r.energyKUsd.toFixed(1)),
    Maintenance: Number(r.maintenanceKUsd.toFixed(1)),
    Licence: Number(r.licenceKUsd.toFixed(1)),
    Staff: Number(r.staffKUsd.toFixed(1)),
    Receivers: Number(r.receiverDistributionKUsd.toFixed(1)),
  }));

  const legendItems = [
    { label: 'Infra CAPEX', color: '#3B82F6' },
    { label: 'Energy', color: '#14B8A6' },
    { label: 'Maintenance', color: '#8B5CF6' },
    { label: 'Licence', color: '#64748B' },
    { label: 'Staff', color: '#CBD5E1' },
    ...(showReceivers ? [{ label: 'Consumer Receivers', color: '#F59E0B' }] : []),
  ];

  return (
    <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#111827] p-3.5 sm:p-4 flex flex-col h-full min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold text-slate-900 dark:text-slate-100">
            5-Year Cost Breakdown by Component
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            k USD, undiscounted · illustrative estimates
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#253248] bg-slate-100 dark:bg-[#0D1424] p-0.5 text-[11px] shrink-0">
          <button
            type="button"
            onClick={() => setShowReceivers(false)}
            className={`rounded-md px-2.5 py-1.5 sm:px-2 sm:py-1 font-medium transition-colors cursor-pointer ${
              !showReceivers
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Infra Only
          </button>
          <button
            type="button"
            onClick={() => setShowReceivers(true)}
            className={`rounded-md px-2.5 py-1.5 sm:px-2 sm:py-1 font-medium transition-colors cursor-pointer ${
              showReceivers
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            + Receivers
          </button>
        </div>
      </div>

      <div className="h-[250px] sm:h-[280px] lg:h-auto lg:flex-1 lg:min-h-[260px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 8, left: -14, bottom: 4 }} maxBarSize={46}>
            <CartesianGrid stroke={gridStroke} strokeDasharray="2 3" vertical={false} />
            <XAxis
              dataKey="name"
              interval={0}
              tick={{ fill: tickColor, fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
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
            <Bar dataKey="Capex" name="Infra CAPEX" stackId="tco" fill="#3B82F6" isAnimationActive={false} />
            <Bar dataKey="Energy" stackId="tco" fill="#14B8A6" isAnimationActive={false} />
            <Bar dataKey="Maintenance" stackId="tco" fill="#8B5CF6" isAnimationActive={false} />
            <Bar dataKey="Licence" stackId="tco" fill="#64748B" isAnimationActive={false} />
            <Bar
              dataKey="Staff"
              stackId="tco"
              fill="#CBD5E1"
              radius={showReceivers ? [0, 0, 0, 0] : [4, 4, 0, 0]}
              isAnimationActive={false}
            />
            {showReceivers && (
              <Bar
                dataKey="Receivers"
                name="Consumer Receivers"
                stackId="tco"
                fill="#F59E0B"
                radius={[4, 4, 0, 0]}
                isAnimationActive={false}
              />
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="flex flex-wrap items-center gap-3.5 mt-2 pt-2 border-t border-slate-100 dark:border-[#1E293B] text-[11px] text-slate-500 dark:text-slate-400">
        {legendItems.map((item) => (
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
