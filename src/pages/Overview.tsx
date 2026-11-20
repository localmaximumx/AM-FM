import React, { useMemo } from 'react';
import { ArrowRight, ChevronRight, LineChart, Radio, RadioTower, Waves } from 'lucide-react';
import { Line, LineChart as RechartsLineChart, ResponsiveContainer, YAxis } from 'recharts';
import { useSimulation } from '../hooks/useSimulation';
import { buildTimeSeriesWindow } from '../utils/chartData';
import { ExperimentPresetsSection } from '../components/common/ExperimentPresetsSection';
import { MetricCard, PanelCard, StatusBadge } from '../components/common/UIPrimitives';

function PreviewSparkline({
  label,
  data,
  dataKey,
  color,
}: {
  label: string;
  data: Array<Record<string, number>>;
  dataKey: string;
  color: string;
}) {
  return (
    <div className="relative h-12 rounded-md border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0B111E] px-1 overflow-hidden">
      <span className="absolute left-2 top-1 z-10 text-[10px] font-mono text-slate-500 dark:text-slate-400">
        {label}
      </span>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsLineChart data={data} margin={{ top: 4, right: 2, left: 2, bottom: 4 }}>
          <YAxis domain={['auto', 'auto']} hide />
          <Line
            type="monotone"
            dataKey={dataKey}
            stroke={color}
            strokeWidth={1.5}
            dot={false}
            isAnimationActive={false}
          />
        </RechartsLineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function Overview() {
  const { config, simulation, setActiveModule } = useSimulation();
  const { generator, am, fm, channel } = config;
  const { validation } = simulation.generated;

  const previewData = useMemo(
    () =>
      buildTimeSeriesWindow(
        simulation.generated.time,
        {
          m: simulation.generated.message,
          am: simulation.amMod.modulated,
          fm: simulation.fmMod.modulated,
        },
        0.0005,
        'ms',
        320
      ),
    [simulation]
  );

  const snrDisplay = channel.awgnEnabled ? `${channel.snrDb.toFixed(1)}` : '∞';
  const snrHelper = !channel.awgnEnabled
    ? 'Ideal · AWGN off'
    : channel.snrDb >= 18
      ? 'Moderate noise'
      : channel.snrDb >= 10
        ? 'Degraded channel'
        : 'Weak signal · below FM threshold';

  const amStatusLabel =
    am.modulationIndex > 1
      ? `${(am.modulationIndex * 100).toFixed(0)}% · over-modulated`
      : am.modulationIndex === 1
        ? '100% · critical'
        : `${(am.modulationIndex * 100).toFixed(0)}% · under-modulated`;

  return (
    <div className="space-y-5">
      {/* Hero Banner */}
      <PanelCard className="p-5 sm:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-6 space-y-3">
            <div className="text-[11px] font-mono font-semibold tracking-wider uppercase text-blue-500">
              ECE LABORATORY · INTERACTIVE SIMULATOR
            </div>
            <h2 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-tight">
              Communication Systems Laboratory
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
              Explore amplitude and frequency modulation through interactive signal simulations.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setActiveModule('am-modulation')}
                className="rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Start AM experiment
              </button>
              <button
                type="button"
                onClick={() => setActiveModule('fm-modulation')}
                className="rounded-lg border border-slate-200 dark:border-[#2A364F] bg-slate-100 dark:bg-[#161F33] hover:bg-slate-200 dark:hover:bg-[#1E293B] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
              >
                Open FM experiment
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50/70 dark:bg-[#0D1424] p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 uppercase tracking-wider">
              <span>WAVEFORM PREVIEW</span>
              <span>
                fm = {(generator.fmHz / 1000).toFixed(0)} kHz · fc ={' '}
                {(generator.fcHz / 1000).toFixed(0)} kHz
              </span>
            </div>
            <PreviewSparkline label="m(t)" data={previewData} dataKey="m" color="#A78BFA" />
            <PreviewSparkline label="sAM(t)" data={previewData} dataKey="am" color="#F59E0B" />
            <PreviewSparkline label="sFM(t)" data={previewData} dataKey="fm" color="#10B981" />
          </div>
        </div>
      </PanelCard>

      {/* System block diagram */}
      <PanelCard className="p-5 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            System block diagram
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Message → modulator → channel → receiver → recovered signal. AM and FM paths share the
            generator and channel.
          </p>
        </div>

        {/* AM Path */}
        <div className="space-y-2">
          <StatusBadge tone="warning" label="AM path" />
          <div className="grid grid-cols-1 md:grid-cols-9 items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveModule('signal-generator')}
              className="md:col-span-1 lg:col-span-1 rounded-lg border border-slate-200 dark:border-[#243044] bg-slate-50 dark:bg-[#0C1322] p-3 text-left hover:border-blue-500/60 transition-colors cursor-pointer md:min-w-0"
            >
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Message Generator
              </div>
              <div className="text-[10px] font-mono text-slate-500 mt-1">
                m(t) = Am cos(2πfm t)
              </div>
            </button>
            <div className="hidden md:flex justify-center text-amber-500">
              <ArrowRight className="h-4 w-4" />
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('am-modulation')}
              className="rounded-lg border border-amber-500/40 bg-amber-500/5 p-3 text-left hover:border-amber-400 transition-colors cursor-pointer"
            >
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                AM Modulator
              </div>
              <div className="text-[10px] font-mono text-slate-500 mt-1">
                Ac[1+μm(t)]cos(2πfc t)
              </div>
            </button>
            <div className="hidden md:flex justify-center text-amber-500">
              <ArrowRight className="h-4 w-4" />
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('channel-noise')}
              className="rounded-lg border border-red-500/40 bg-red-500/5 p-3 text-left hover:border-red-400 transition-colors cursor-pointer"
            >
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Communication Channel
              </div>
              <div className="text-[10px] font-mono text-slate-500 mt-1">
                AWGN n(t) · attenuation α
              </div>
            </button>
            <div className="hidden md:flex justify-center text-cyan-400">
              <ArrowRight className="h-4 w-4" />
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('receiver')}
              className="rounded-lg border border-cyan-500/40 bg-cyan-500/5 p-3 text-left hover:border-cyan-400 transition-colors cursor-pointer"
            >
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Envelope Detector
              </div>
              <div className="text-[10px] font-mono text-slate-500 mt-1">
                diode + RC low-pass
              </div>
            </button>
            <div className="hidden md:flex justify-center text-amber-500">
              <ArrowRight className="h-4 w-4" />
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('signal-analysis')}
              className="rounded-lg border border-blue-500/40 bg-blue-500/5 p-3 text-left hover:border-blue-400 transition-colors cursor-pointer"
            >
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Recovered Signal
              </div>
              <div className="text-[10px] font-mono text-slate-500 mt-1">
                m̂(t) → compare with m(t)
              </div>
            </button>
          </div>
        </div>

        {/* FM Path */}
        <div className="space-y-2">
          <StatusBadge tone="success" label="FM path" />
          <div className="grid grid-cols-1 md:grid-cols-9 items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveModule('signal-generator')}
              className="rounded-lg border border-slate-200 dark:border-[#243044] bg-slate-50 dark:bg-[#0C1322] p-3 text-left hover:border-blue-500/60 transition-colors cursor-pointer"
            >
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Message Generator
              </div>
              <div className="text-[10px] font-mono text-slate-500 mt-1">
                m(t) = Am cos(2πfm t)
              </div>
            </button>
            <div className="hidden md:flex justify-center text-emerald-500">
              <ArrowRight className="h-4 w-4" />
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('fm-modulation')}
              className="rounded-lg border border-emerald-500/40 bg-emerald-500/5 p-3 text-left hover:border-emerald-400 transition-colors cursor-pointer"
            >
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                FM Modulator
              </div>
              <div className="text-[10px] font-mono text-slate-500 mt-1">
                Ac cos[2πfc t + 2πkf∫m]
              </div>
            </button>
            <div className="hidden md:flex justify-center text-emerald-500">
              <ArrowRight className="h-4 w-4" />
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('channel-noise')}
              className="rounded-lg border border-red-500/40 bg-red-500/5 p-3 text-left hover:border-red-400 transition-colors cursor-pointer"
            >
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Communication Channel
              </div>
              <div className="text-[10px] font-mono text-slate-500 mt-1">
                AWGN n(t) · attenuation α
              </div>
            </button>
            <div className="hidden md:flex justify-center text-cyan-400">
              <ArrowRight className="h-4 w-4" />
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('receiver')}
              className="rounded-lg border border-cyan-500/40 bg-cyan-500/5 p-3 text-left hover:border-cyan-400 transition-colors cursor-pointer"
            >
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Frequency Discriminator
              </div>
              <div className="text-[10px] font-mono text-slate-500 mt-1">
                limiter + differentiator
              </div>
            </button>
            <div className="hidden md:flex justify-center text-emerald-500">
              <ArrowRight className="h-4 w-4" />
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('signal-analysis')}
              className="rounded-lg border border-blue-500/40 bg-blue-500/5 p-3 text-left hover:border-blue-400 transition-colors cursor-pointer"
            >
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Recovered Signal
              </div>
              <div className="text-[10px] font-mono text-slate-500 mt-1">
                m̂(t) → compare with m(t)
              </div>
            </button>
          </div>
        </div>
      </PanelCard>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
        <MetricCard
          dotColor="purple"
          label="MESSAGE FREQUENCY"
          value={(generator.fmHz / 1000).toFixed(2)}
          unit="kHz"
          helper="Range 3–5 kHz"
        />
        <MetricCard
          dotColor="slate"
          label="CARRIER FREQUENCY"
          value={(generator.fcHz / 1000).toFixed(1)}
          unit="kHz"
          helper="fc >> fm"
        />
        <MetricCard
          dotColor="amber"
          label="AM MODULATION INDEX"
          value={am.modulationIndex.toFixed(2)}
          unit="μ"
          helper={amStatusLabel}
        />
        <MetricCard
          dotColor="emerald"
          label="FM DEVIATION"
          value={(fm.deviationHz / 1000).toFixed(2)}
          unit="kHz"
          helper={`β = Δf / fm = ${simulation.fmMod.beta.toFixed(2)}`}
        />
        <MetricCard
          dotColor="red"
          label="CHANNEL SNR"
          value={snrDisplay}
          unit={channel.awgnEnabled ? 'dB' : ''}
          helper={snrHelper}
        />
        <MetricCard
          dotColor={validation.valid ? 'emerald' : 'red'}
          label="SIMULATION"
          value={validation.valid ? 'Ready' : 'Invalid'}
          helper={validation.valid ? 'All parameters valid' : validation.errors[0]}
        />
      </div>

      {/* 4 Quick Experiment Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {[
          {
            id: 'am-modulation' as const,
            icon: Radio,
            iconClass: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
            title: 'AM experiment',
            desc: 'Vary modulation index and observe envelope, over-modulation and detection.',
            range: 'μ: 0 → 1.5',
          },
          {
            id: 'fm-modulation' as const,
            icon: RadioTower,
            iconClass: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
            title: 'FM experiment',
            desc: 'Sweep frequency deviation, track instantaneous frequency and bandwidth.',
            range: 'Δf: 1 → 25 kHz',
          },
          {
            id: 'channel-noise' as const,
            icon: Waves,
            iconClass: 'text-red-400 bg-red-500/10 border-red-500/30',
            title: 'Noise experiment',
            desc: 'Add AWGN and attenuation, then compare AM and FM robustness.',
            range: 'SNR: 40 → 0 dB',
          },
          {
            id: 'signal-analysis' as const,
            icon: LineChart,
            iconClass: 'text-blue-400 bg-blue-500/10 border-blue-500/30',
            title: 'Signal analysis',
            desc: 'Scope, spectrum analyzer, SNR / MSE / RMSE metrics.',
            range: 'Time · Frequency · Metrics',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => setActiveModule(card.id)}
              className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#111827] hover:border-blue-500/50 p-4 text-left flex flex-col justify-between transition-colors cursor-pointer group"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div
                    className={`h-8 w-8 rounded-lg border flex items-center justify-center ${card.iconClass}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-500 group-hover:text-slate-300 transition-colors" />
                </div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">
                  {card.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-3">
                  {card.desc}
                </p>
              </div>
              <div className="text-[11px] font-mono text-slate-500">{card.range}</div>
            </button>
          );
        })}
      </div>

      {/* Experiment Presets */}
      <ExperimentPresetsSection subtitle="Load a preset to configure generator, channel and receiver." />
    </div>
  );
}
