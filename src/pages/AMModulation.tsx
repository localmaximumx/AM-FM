import React, { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { useSimulation } from '../hooks/useSimulation';
import { buildTimeSeriesWindow } from '../utils/chartData';
import { SignalChart } from '../components/charts/SignalChart';
import {
  EquationBanner,
  MetricCard,
  NumericField,
  PanelCard,
  SegmentedControl,
  SliderControl,
  StatusBadge,
} from '../components/common/UIPrimitives';
import { AMMode } from '../types/simulation';

export function AMModulation() {
  const { config, simulation, updateGenerator, updateAM, resetSection } = useSimulation();
  const { generator, am, receiver } = config;
  const { amMod, amDemod, amMetrics } = simulation;

  const isDsbSc = am.mode === 'dsb-sc';
  const mu = am.modulationIndex;
  const depthPercent = Math.round(mu * 100);
  const markerPct = Math.min(100, Math.max(0, (mu / 1.5) * 100));

  const modChartsData = useMemo(
    () =>
      buildTimeSeriesWindow(
        simulation.generated.time,
        {
          m: simulation.generated.message,
          c: simulation.generated.carrier,
          sAM: amMod.modulated,
          upper: amMod.upperEnvelope,
          lower: amMod.lowerEnvelope,
        },
        0.00075,
        'ms',
        650
      ),
    [simulation]
  );

  const rxChartsData = useMemo(
    () =>
      buildTimeSeriesWindow(
        simulation.generated.time,
        {
          r: simulation.channel.am.received,
          rect: amDemod.rectified,
          env: amDemod.detectedEnvelope,
          rec: amDemod.recoveredMessage,
          orig: simulation.generated.message,
        },
        0.00075,
        'ms',
        650
      ),
    [simulation]
  );

  const envBound = Math.max(1.5, amMod.peakEnvelopeV * 1.1);
  const msgBound = Math.max(1.1, generator.amVolts * 1.2);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Control Column */}
        <div className="lg:col-span-4 xl:col-span-3 space-y-4">
          <PanelCard className="p-4 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Modulation index μ
              </h2>
              <p className="text-[11px] font-mono text-slate-500 mt-0.5">μ = Am / Ac</p>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
                μ = {mu.toFixed(2)}
              </span>
              <span className="text-xs font-mono text-slate-500">({depthPercent}%)</span>
            </div>

            <SliderControl
              label="Modulation index"
              valueDisplay={mu.toFixed(2)}
              value={mu}
              min={0}
              max={1.5}
              step={0.01}
              minLabel="0"
              maxLabel="1.5"
              accentColor="#F59E0B"
              onChange={(val) => updateAM({ modulationIndex: Number(val.toFixed(2)) })}
            />

            {/* Regime segmented bar */}
            <div className="space-y-2">
              <div className="relative h-2 rounded-full overflow-hidden flex bg-slate-200 dark:bg-[#0C1322]">
                <div className="h-full bg-emerald-500" style={{ width: '64%' }} />
                <div className="h-full bg-amber-400" style={{ width: '5%' }} />
                <div className="h-full bg-red-500" style={{ width: '31%' }} />
              </div>
              <div className="relative h-2">
                <span
                  className="absolute -top-0.5 -translate-x-1/2 text-[10px] text-slate-700 dark:text-slate-200"
                  style={{ left: `${markerPct}%` }}
                >
                  ▲
                </span>
              </div>
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
                <span>Under μ&lt;1</span>
                <span>μ = 1</span>
                <span>Over μ&gt;1</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <StatusBadge
                tone={amMod.regime === 'under' ? 'success' : 'neutral'}
                label="Under-modulated"
                onClick={() => updateAM({ modulationIndex: 0.5 })}
              />
              <StatusBadge
                tone={amMod.regime === 'critical' ? 'warning' : 'neutral'}
                label="100%"
                onClick={() => updateAM({ modulationIndex: 1.0 })}
              />
              <StatusBadge
                tone={amMod.regime === 'over' ? 'danger' : 'neutral'}
                label="Over"
                onClick={() => updateAM({ modulationIndex: 1.3 })}
              />
            </div>
          </PanelCard>

          <PanelCard className="p-4 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Carrier</h2>
              <p className="text-[11px] font-mono text-slate-500 mt-0.5">c(t) = Ac cos(2π fc t)</p>
            </div>
            <SliderControl
              label="Carrier frequency fc"
              valueDisplay={`${(generator.fcHz / 1000).toFixed(1)} kHz`}
              value={generator.fcHz / 1000}
              min={50}
              max={200}
              step={1}
              minLabel="50 kHz"
              maxLabel="200 kHz"
              onChange={(val) => updateGenerator({ fcHz: Math.round(val * 1000) })}
            />
            <SliderControl
              label="Carrier amplitude Ac"
              valueDisplay={`${generator.acVolts.toFixed(2)} V`}
              value={generator.acVolts}
              min={0.1}
              max={2}
              step={0.05}
              minLabel="0.1 V"
              maxLabel="2 V"
              onChange={(val) => updateGenerator({ acVolts: val })}
            />
          </PanelCard>

          <PanelCard className="p-4 space-y-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Modulation mode
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Standard AM or suppressed carrier
              </p>
            </div>
            <SegmentedControl<AMMode>
              value={am.mode}
              onChange={(mode) => updateAM({ mode })}
              options={[
                { value: 'dsb-lc', label: 'DSB-LC (AM)' },
                { value: 'dsb-sc', label: 'DSB-SC' },
              ]}
            />
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <NumericField
                label="Message fm"
                value={Number((generator.fmHz / 1000).toFixed(2))}
                unit="kHz"
                min={3}
                max={5}
                step={0.1}
                onChange={(khz) =>
                  updateGenerator({ fmHz: Math.max(1000, Math.min(10000, khz * 1000)) })
                }
              />
              <NumericField
                label="Depth"
                value={depthPercent}
                unit="%"
                min={0}
                max={150}
                step={5}
                onChange={(pct) =>
                  updateAM({ modulationIndex: Math.max(0, Math.min(1.5, pct / 100)) })
                }
              />
            </div>
          </PanelCard>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => updateAM({ ...am })}
              className="flex-1 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              Apply
            </button>
            <button
              type="button"
              onClick={() => resetSection('am')}
              className="rounded-lg border border-slate-200 dark:border-[#2A364F] bg-slate-100 dark:bg-[#161F33] hover:bg-slate-200 dark:hover:bg-[#1E293B] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Right Visualization Column */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-4">
          <EquationBanner
            kicker="AM SIGNAL MODEL"
            kickerColor="text-amber-600 dark:text-amber-400"
            formula={
              isDsbSc
                ? 'sDSB-SC(t) = Ac · mnorm(t) · cos(2π fc t)'
                : 'sAM(t) = Ac [1 + μ m(t)] cos(2π fc t)'
            }
            substituted={
              isDsbSc
                ? `sDSB-SC(t) = ${generator.acVolts.toFixed(2)} · mnorm(t) · cos(2π · ${generator.fcHz.toFixed(
                    0
                  )} · t)`
                : `sAM(t) = ${generator.acVolts.toFixed(2)} · [1 + ${mu.toFixed(
                    2
                  )} m(t)] · cos(2π · ${generator.fcHz.toFixed(0)} · t)`
            }
          />

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
            <MetricCard
              dotColor="amber"
              label="PEAK ENVELOPE"
              value={amMod.peakEnvelopeV.toFixed(2)}
              unit="V"
              helper={isDsbSc ? 'Ac' : 'Ac(1+μ)'}
            />
            <MetricCard
              dotColor="amber"
              label="MIN ENVELOPE"
              value={amMod.minEnvelopeV.toFixed(2)}
              unit="V"
              helper={isDsbSc ? '0 V (phase reversal)' : 'Ac(1−μ)'}
            />
            <MetricCard
              dotColor="blue"
              label="BANDWIDTH"
              value={(amMod.bandwidthHz / 1000).toFixed(1)}
              unit="kHz"
              helper="BW = 2 fm"
            />
            <MetricCard
              dotColor="amber"
              label="EFFICIENCY Η"
              value={amMod.efficiencyPercent.toFixed(1)}
              unit="%"
              helper={isDsbSc ? '100% (no carrier)' : 'μ² / (2 + μ²)'}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <SignalChart
              title="Message signal"
              subtitle={`m(t) · ${(generator.fmHz / 1000).toFixed(1)} kHz`}
              data={modChartsData}
              series={[{ key: 'm', label: 'm(t)', color: '#A78BFA', strokeWidth: 2 }]}
              xTicks={[0, 0.15, 0.3, 0.45, 0.6, 0.75]}
              yDomain={[-msgBound, msgBound]}
              height={180}
            />
            <SignalChart
              title="Carrier signal"
              subtitle={`c(t) · ${(generator.fcHz / 1000).toFixed(0)} kHz`}
              data={modChartsData}
              series={[{ key: 'c', label: 'c(t)', color: '#64748B', strokeWidth: 1.25 }]}
              xTicks={[0, 0.15, 0.3, 0.45, 0.6, 0.75]}
              yDomain={[-Math.max(1, generator.acVolts * 1.15), Math.max(1, generator.acVolts * 1.15)]}
              height={180}
            />
            <SignalChart
              title="AM modulated waveform"
              subtitle="sAM(t)"
              data={modChartsData}
              series={[{ key: 'sAM', label: 'sAM(t)', color: '#F59E0B', strokeWidth: 1.35 }]}
              xTicks={[0, 0.15, 0.3, 0.45, 0.6, 0.75]}
              yDomain={[-envBound, envBound]}
              height={180}
            />
            <SignalChart
              title="AM envelope"
              subtitle={isDsbSc ? '±Ac |m(t)|' : 'Ac[1 + μ m(t)]'}
              data={modChartsData}
              series={[
                { key: 'sAM', label: 'sAM(t)', color: '#F59E0B', strokeWidth: 1.1 },
                { key: 'upper', label: 'Envelope', color: '#A78BFA', strokeWidth: 2 },
                { key: 'lower', label: '−Envelope', color: '#A78BFA', strokeWidth: 1.5, dashed: true },
              ]}
              xTicks={[0, 0.15, 0.3, 0.45, 0.6, 0.75]}
              yDomain={[-envBound, envBound]}
              height={180}
            />
          </div>
        </div>
      </div>

      {/* Bottom AM Receiver — Envelope Detector */}
      <PanelCard className="p-5 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {isDsbSc ? 'AM receiver — synchronous detector' : 'AM receiver — envelope detector'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {isDsbSc
              ? 'Received signal → coherent mixer × 2cos(2πfc t) → LPF → DC block → recovered message'
              : 'Received signal → diode rectifier → RC low-pass → DC block → recovered message'}
          </p>
        </div>

        {/* 5-step flow diagram */}
        <div className="grid grid-cols-1 md:grid-cols-9 items-center gap-2">
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/5 p-3">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Received AM
            </div>
            <div className="text-[10px] font-mono text-slate-500 mt-1">r(t) = s(t) + n(t)</div>
          </div>
          <div className="hidden md:flex justify-center text-cyan-400">
            <ArrowRight className="h-4 w-4" />
          </div>
          <div className="rounded-lg border border-cyan-500/40 bg-cyan-500/5 p-3">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              {isDsbSc ? 'Coherent mixer' : 'Diode rectifier'}
            </div>
            <div className="text-[10px] font-mono text-slate-500 mt-1">
              {isDsbSc ? 'r(t) · 2cos(2πfc t)' : `${receiver.rectifier} · |r(t)|`}
            </div>
          </div>
          <div className="hidden md:flex justify-center text-cyan-400">
            <ArrowRight className="h-4 w-4" />
          </div>
          <div className="rounded-lg border border-cyan-500/40 bg-cyan-500/5 p-3">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              RC low-pass
            </div>
            <div className="text-[10px] font-mono text-slate-500 mt-1">
              τ = RC = {receiver.amTauUs} μs
            </div>
          </div>
          <div className="hidden md:flex justify-center text-cyan-400">
            <ArrowRight className="h-4 w-4" />
          </div>
          <div className="rounded-lg border border-cyan-500/40 bg-cyan-500/5 p-3">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">DC block</div>
            <div className="text-[10px] font-mono text-slate-500 mt-1">removes Ac term</div>
          </div>
          <div className="hidden md:flex justify-center text-cyan-400">
            <ArrowRight className="h-4 w-4" />
          </div>
          <div className="rounded-lg border border-blue-500/40 bg-blue-500/5 p-3">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Recovered message
            </div>
            <div className="text-[10px] font-mono text-slate-500 mt-1">m̂(t) = Vo / (Ac μ)</div>
          </div>
        </div>

        {/* 3 Receiver Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <SignalChart
            title="Received signal"
            subtitle="r(t)"
            data={rxChartsData}
            series={[{ key: 'r', label: 'r(t)', color: '#F59E0B', strokeWidth: 1.35 }]}
            xTicks={[0, 0.15, 0.3, 0.45, 0.6, 0.75]}
            yDomain={[-envBound, envBound]}
            height={175}
          />
          <SignalChart
            title="Detected envelope"
            subtitle="after rectifier + LPF"
            data={rxChartsData}
            series={[
              { key: 'rect', label: 'Rectified', color: '#F59E0B', strokeWidth: 1.0 },
              { key: 'env', label: 'Envelope', color: '#22D3EE', strokeWidth: 2 },
            ]}
            xTicks={[0, 0.15, 0.3, 0.45, 0.6, 0.75]}
            yDomain={[0, envBound]}
            height={175}
          />
          <SignalChart
            title="Recovered message"
            subtitle="m̂(t) vs m(t)"
            data={rxChartsData}
            series={[
              { key: 'orig', label: 'm(t)', color: '#A78BFA', strokeWidth: 1.6, dashed: true },
              { key: 'rec', label: 'm̂(t)', color: '#22D3EE', strokeWidth: 2 },
            ]}
            xTicks={[0, 0.15, 0.3, 0.45, 0.6, 0.75]}
            yDomain={[-msgBound, msgBound]}
            height={175}
          />
        </div>

        {/* 4 Bottom Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
          <MetricCard
            dotColor="blue"
            label="TIME CONSTANT Τ"
            value={`${receiver.amTauUs}`}
            unit="μs"
            helper="1/fc << τ << 1/fm"
          />
          <MetricCard
            dotColor="blue"
            label="LPF CUT-OFF"
            value={(amDemod.lpfCutoffHz / 1000).toFixed(1)}
            unit="kHz"
            helper="1 / (2π τ)"
          />
          <MetricCard
            dotColor={amDemod.isOvermodulated ? 'red' : 'emerald'}
            label="DETECTION CONDITION"
            value={amDemod.isOvermodulated ? 'Distorted' : 'Valid'}
            helper={
              amDemod.isOvermodulated
                ? 'μ > 1 · envelope folding distortion'
                : 'μ ≤ 1 · no envelope distortion'
            }
          />
          <MetricCard
            dotColor={amMetrics.nrmsePercent < 5 ? 'emerald' : 'amber'}
            label="RECOVERY ERROR"
            value={amMetrics.nrmsePercent.toFixed(1)}
            unit="%"
            helper="NRMSE vs m(t)"
          />
        </div>
      </PanelCard>
    </div>
  );
}
