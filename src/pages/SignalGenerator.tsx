import React, { useMemo } from 'react';
import { AlertTriangle } from 'lucide-react';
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
} from '../components/common/UIPrimitives';
import { WaveformType } from '../types/simulation';

export function SignalGenerator() {
  const { config, simulation, updateGenerator, resetSection } = useSimulation();
  const { generator } = config;
  const { validation, messagePowerW } = simulation.generated;

  const messagePeriodUs = (1e6 / Math.max(1, generator.fmHz)).toFixed(0);
  const carrierPeriodUs = (1e6 / Math.max(1, generator.fcHz)).toFixed(1);
  const ratioFcFm = (generator.fcHz / Math.max(1, generator.fmHz)).toFixed(0);
  const nyquistKHz = (validation.nyquistHz / 1000).toFixed(0);

  const msgSeries = useMemo(
    () =>
      buildTimeSeriesWindow(
        simulation.generated.time,
        { m: simulation.generated.message },
        0.001,
        'ms',
        500
      ),
    [simulation.generated]
  );

  const carrierSeries = useMemo(
    () =>
      buildTimeSeriesWindow(
        simulation.generated.time,
        { c: simulation.generated.carrier },
        0.00004,
        'us',
        400
      ),
    [simulation.generated]
  );

  const waveformLabel =
    generator.waveform.charAt(0).toUpperCase() + generator.waveform.slice(1);

  const messageFormula =
    generator.waveform === 'sine'
      ? 'm(t) = Am cos(2π fm t)'
      : generator.waveform === 'square'
        ? 'm(t) = Am sgn(cos(2π fm t))'
        : generator.waveform === 'triangle'
          ? 'm(t) = Am tri(2π fm t)'
          : 'm(t) = Am saw(2π fm t)';

  const messageSub = `${generator.amVolts.toFixed(2)} · ${
    generator.waveform === 'sine' ? 'cos' : generator.waveform
  }(2π · ${generator.fmHz.toFixed(0)} · t)`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Control Column */}
      <div className="lg:col-span-4 xl:col-span-3 space-y-4">
        <PanelCard className="p-4 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Message signal m(t)
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">Test tone, 3–5 kHz</p>
          </div>

          <div className="space-y-1.5">
            <div className="text-[10px] font-semibold tracking-wider uppercase text-slate-500">
              WAVEFORM
            </div>
            <SegmentedControl<WaveformType>
              value={generator.waveform}
              onChange={(waveform) => updateGenerator({ waveform })}
              options={[
                { value: 'sine', label: 'Sine' },
                { value: 'square', label: 'Square' },
                { value: 'triangle', label: 'Triangle' },
                { value: 'sawtooth', label: 'Sawtooth' },
              ]}
            />
          </div>

          <SliderControl
            label="Message frequency fm"
            valueDisplay={`${(generator.fmHz / 1000).toFixed(2)} kHz`}
            value={generator.fmHz / 1000}
            min={3}
            max={5}
            step={0.05}
            minLabel="3 kHz"
            maxLabel="5 kHz"
            tooltipTitle="Message frequency fm"
            tooltipDesc="Allowed range 3–5 kHz. Sets the tone of m(t)."
            onChange={(val) => updateGenerator({ fmHz: Math.round(val * 1000) })}
          />

          <SliderControl
            label="Message amplitude Am"
            valueDisplay={`${generator.amVolts.toFixed(2)} V`}
            value={generator.amVolts}
            min={0.1}
            max={2}
            step={0.05}
            minLabel="0.1 V"
            maxLabel="2 V"
            accentColor="#8B5CF6"
            onChange={(val) => updateGenerator({ amVolts: val })}
          />
        </PanelCard>

        <PanelCard className="p-4 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Carrier c(t)
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">High-frequency sinusoid</p>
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
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Sampling</h2>
            <p className="text-[11px] text-slate-500 mt-0.5">Discrete-time simulation grid</p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <NumericField
              label="Sampling fs"
              value={Number((generator.fsHz / 1e6).toFixed(2))}
              unit="MHz"
              min={0.2}
              max={5}
              step={0.1}
              onChange={(mhz) =>
                updateGenerator({ fsHz: Math.max(100_000, Math.min(5_000_000, mhz * 1e6)) })
              }
            />
            <NumericField
              label="Samples N"
              value={generator.sampleCount}
              unit="pts"
              min={512}
              max={32768}
              step={512}
              onChange={(n) =>
                updateGenerator({ sampleCount: Math.max(256, Math.min(32768, Math.round(n))) })
              }
            />
          </div>

          <div className="space-y-1 text-[11px] font-mono text-slate-500 dark:text-slate-400 pt-1">
            <div>Nyquist fs/2 = {nyquistKHz} kHz</div>
            <div>Samples per carrier cycle = {validation.samplesPerCarrierCycle.toFixed(1)}</div>
            <div>Samples per message cycle = {validation.samplesPerMessageCycle.toFixed(0)}</div>
            <div>Signal duration T = {validation.durationMs.toFixed(2)} ms</div>
          </div>

          {(!validation.valid || validation.warnings.length > 0) && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 text-[11px] text-amber-800 dark:text-amber-300 space-y-1">
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>{validation.valid ? 'Sampling warning' : 'Invalid configuration'}</span>
              </div>
              {validation.errors.map((e, i) => (
                <p key={i} className="text-red-700 dark:text-red-300">
                  {e}
                </p>
              ))}
              {validation.warnings.map((w, i) => (
                <p key={i}>{w}</p>
              ))}
            </div>
          )}
        </PanelCard>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => updateGenerator({ ...generator })}
            className="flex-1 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            Generate signals
          </button>
          <button
            type="button"
            onClick={() => resetSection('generator')}
            className="rounded-lg border border-slate-200 dark:border-[#2A364F] bg-slate-100 dark:bg-[#161F33] hover:bg-slate-200 dark:hover:bg-[#1E293B] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Right Visualization Column */}
      <div className="lg:col-span-8 xl:col-span-9 space-y-4">
        {/* Equation Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <EquationBanner
            kicker="MESSAGE SIGNAL"
            kickerColor="text-violet-600 dark:text-violet-400"
            formula={messageFormula}
            substituted={`m(t) = ${messageSub}`}
          />
          <EquationBanner
            kicker="CARRIER SIGNAL"
            kickerColor="text-slate-600 dark:text-slate-400"
            formula="c(t) = Ac cos(2π fc t)"
            substituted={`c(t) = ${generator.acVolts.toFixed(2)} · cos(2π · ${generator.fcHz.toFixed(
              0
            )} · t)`}
          />
        </div>

        {/* 4 Metric Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
          <MetricCard
            dotColor="purple"
            label="MESSAGE PERIOD TM"
            value={messagePeriodUs}
            unit="μs"
            helper="1 / fm"
          />
          <MetricCard
            dotColor="slate"
            label="CARRIER PERIOD TC"
            value={carrierPeriodUs}
            unit="μs"
            helper="1 / fc"
          />
          <MetricCard
            dotColor={generator.fcHz >= 5 * generator.fmHz ? 'emerald' : 'amber'}
            label="RATIO FC / FM"
            value={ratioFcFm}
            unit="×"
            helper={
              generator.fcHz >= 5 * generator.fmHz
                ? 'fc >> fm satisfied'
                : 'Low carrier-to-message ratio'
            }
          />
          <MetricCard
            dotColor="purple"
            label="MESSAGE POWER"
            value={messagePowerW.toFixed(2)}
            unit="W"
            helper={
              generator.waveform === 'sine'
                ? 'Am² / 2 (1 Ω)'
                : 'Discrete RMS² (1 Ω)'
            }
          />
        </div>

        {/* Message Waveform Chart */}
        <SignalChart
          title="Message signal m(t)"
          subtitle={`${waveformLabel} · fm = ${(generator.fmHz / 1000).toFixed(
            2
          )} kHz · Am = ${generator.amVolts.toFixed(2)} V`}
          data={msgSeries}
          series={[{ key: 'm', label: 'm(t)', color: '#A78BFA', strokeWidth: 2 }]}
          xAxisLabel="Time t (ms)"
          xTicks={[0, 0.2, 0.4, 0.6, 0.8, 1.0]}
          yDomain={[-Math.max(1, generator.amVolts * 1.15), Math.max(1, generator.amVolts * 1.15)]}
          height={230}
        />

        {/* Carrier Waveform Chart */}
        <SignalChart
          title="Carrier signal c(t)"
          subtitle={`fc = ${(generator.fcHz / 1000).toFixed(
            1
          )} kHz · Ac = ${generator.acVolts.toFixed(2)} V · 40 μs window`}
          data={carrierSeries}
          series={[{ key: 'c', label: 'c(t)', color: '#64748B', strokeWidth: 1.75 }]}
          xAxisLabel="Time t (μs)"
          xTicks={[0, 8, 16, 24, 32, 40]}
          yDomain={[-Math.max(1, generator.acVolts * 1.15), Math.max(1, generator.acVolts * 1.15)]}
          height={230}
        />
      </div>
    </div>
  );
}
