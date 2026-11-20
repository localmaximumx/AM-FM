import React, { useState } from 'react';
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
import { ChannelNoiseModel } from '../../types/simulation';
import { HelpTooltip } from '../common/UIPrimitives';

export function SNRSweepChart({
  data,
  operatingSnrDb,
  awgnEnabled,
  ifBandwidthHz,
  fsHz,
  noiseModel = 'equal-snr',
}: {
  data: SNRSweepPoint[];
  operatingSnrDb: number;
  awgnEnabled: boolean;
  ifBandwidthHz?: number;
  fsHz?: number;
  noiseModel?: ChannelNoiseModel;
}) {
  const { theme } = useSimulation();
  const [metricView, setMetricView] = useState<'nrmse' | 'output-snr'>('nrmse');
  const isDark = theme === 'dark';

  const gridStroke = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = '#64748B';
  const tooltipBg = isDark ? '#0D1424' : '#FFFFFF';
  const tooltipBorder = isDark ? '#2A364F' : '#CBD5E1';

  const clampedOpSnr = Number.isFinite(operatingSnrDb)
    ? Math.max(-10, Math.min(40, operatingSnrDb))
    : 40;

  const approxIfProcessingGainDb =
    ifBandwidthHz && fsHz && ifBandwidthHz > 0
      ? 10 * Math.log10((fsHz / 2) / ifBandwidthHz)
      : null;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#111827] p-3.5 sm:p-4 flex flex-col h-full min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {metricView === 'nrmse'
                ? 'Measured Recovery Error (NRMSE) vs. Received SNR'
                : 'Measured Output SNR vs. Received SNR'}
            </h3>
            <HelpTooltip
              title="Measured Demodulator Sweep vs. Theoretical Threshold"
              description="Plots real demodulated AM and FM recovery metrics across received channel SNR (-10 to 40 dB). The dashed purple line marks the ~10 dB textbook FM threshold reference; actual degradation depends on receiver IF filtering, limiter behavior, and noise conditions."
            />
          </div>
          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
            21-point live sweep through real AM & FM demodulators (−10 to 40 dB received SNR)
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#253248] bg-slate-100 dark:bg-[#0D1424] p-0.5 text-[11px] shrink-0">
          <button
            type="button"
            onClick={() => setMetricView('nrmse')}
            className={`rounded-md px-2.5 py-1.5 sm:px-2 sm:py-1 font-medium transition-colors cursor-pointer ${
              metricView === 'nrmse'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            NRMSE (%)
          </button>
          <button
            type="button"
            onClick={() => setMetricView('output-snr')}
            className={`rounded-md px-2.5 py-1.5 sm:px-2 sm:py-1 font-medium transition-colors cursor-pointer ${
              metricView === 'output-snr'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Output SNR (dB)
          </button>
        </div>
      </div>

      <div className="h-[240px] sm:h-[270px] xl:h-auto xl:flex-1 xl:min-h-[260px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 12, right: 16, left: -12, bottom: 2 }}>
            <CartesianGrid stroke={gridStroke} strokeDasharray="2 3" />
            <XAxis
              dataKey="snrDb"
              type="number"
              domain={[-10, 40]}
              ticks={[-10, 0, 10, 20, 30, 40]}
              tick={{ fill: tickColor, fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
              axisLine={{ stroke: gridStroke }}
              tickLine={false}
            />
            {metricView === 'nrmse' ? (
              <YAxis
                scale="log"
                domain={[0.1, 100]}
                ticks={[0.1, 1, 10, 100]}
                tick={{ fill: tickColor, fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
                axisLine={{ stroke: gridStroke }}
                tickLine={false}
                tickFormatter={(v: number) => (v === 0.1 ? '0.1%' : `${v}%`)}
              />
            ) : (
              <YAxis
                domain={[-10, 50]}
                ticks={[-10, 0, 10, 20, 30, 40, 50]}
                tick={{ fill: tickColor, fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
                axisLine={{ stroke: gridStroke }}
                tickLine={false}
                tickFormatter={(v: number) => `${v} dB`}
              />
            )}
            <Tooltip
              contentStyle={{
                backgroundColor: tooltipBg,
                borderColor: tooltipBorder,
                borderRadius: '8px',
                fontSize: '11px',
                fontFamily: 'JetBrains Mono, monospace',
              }}
              labelFormatter={(v) => `Received Channel SNR = ${v} dB`}
              formatter={(_val, _name, item) => {
                const payload = item.payload as SNRSweepPoint | undefined;
                if (!payload) return ['', ''];
                const key = String(item.dataKey ?? '');
                if (key === 'amNrmse' || key === 'amOutputSnrDb') {
                  return [
                    `${payload.amNrmse.toFixed(2)}% NRMSE | ${payload.amOutputSnrDb.toFixed(1)} dB Out SNR`,
                    'AM',
                  ];
                }
                return [
                  `${payload.fmNrmse.toFixed(2)}% NRMSE | ${payload.fmOutputSnrDb.toFixed(1)} dB Out SNR`,
                  'FM',
                ];
              }}
            />

            {/* Separate Theoretical FM Threshold Reference (~10 dB) */}
            <ReferenceLine
              x={10}
              stroke="#A855F7"
              strokeDasharray="3 3"
              label={{
                value: '10 dB ref',
                position: 'insideTopRight',
                fill: '#A855F7',
                fontSize: 9.5,
                fontFamily: 'JetBrains Mono, monospace',
              }}
            />

            {/* Actual Measured Operating Point */}
            {awgnEnabled && Number.isFinite(operatingSnrDb) && (
              <ReferenceLine
                x={clampedOpSnr}
                stroke="#22D3EE"
                strokeDasharray="5 3"
                strokeWidth={1.5}
              />
            )}

            <Line
              type="monotone"
              dataKey={metricView === 'nrmse' ? 'amNrmse' : 'amOutputSnrDb'}
              name="AM"
              stroke="#F59E0B"
              strokeWidth={2}
              dot={{ r: 2, strokeWidth: 0, fill: '#F59E0B' }}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey={metricView === 'nrmse' ? 'fmNrmse' : 'fmOutputSnrDb'}
              name="FM"
              stroke="#10B981"
              strokeWidth={2}
              dot={{ r: 2, strokeWidth: 0, fill: '#10B981' }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 mt-2">
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-0.5 bg-amber-500" />
            AM
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-0.5 bg-emerald-500" />
            FM
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-3 border-t-2 border-dashed border-purple-400" />
            Theoretical ref (10 dB)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-3 border-t-2 border-dashed border-cyan-400" />
            Measured op. ({awgnEnabled && Number.isFinite(operatingSnrDb) ? `${operatingSnrDb.toFixed(1)} dB` : 'Clean'})
          </span>
        </div>
        <span className="text-[10px] font-mono text-slate-500">Received Channel SNR (dB)</span>
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
        The curve shows real demodulated recovery across received channel SNR (matching{' '}
        {noiseModel === 'weak-signal' ? 'weak-signal attenuated' : 'equal-SNR'} channel conditions).
        The purple line marks the ~10 dB textbook IF benchmark, whereas actual click onset depends on
        receiver IF selectivity, limiter/discriminator design, and noise bandwidth
        {approxIfProcessingGainDb !== null && ifBandwidthHz
          ? ` (theoretical IF bandwidth ratio approximation ≈ +${approxIfProcessingGainDb.toFixed(1)} dB for B_IF = ${(ifBandwidthHz / 1000).toFixed(1)} kHz; observe the measured curve above rather than assuming a fixed cutoff).`
          : '.'}
      </p>
    </div>
  );
}
