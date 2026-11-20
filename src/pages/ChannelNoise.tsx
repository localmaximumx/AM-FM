import React, { useMemo } from 'react';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { useSimulation } from '../hooks/useSimulation';
import { buildTimeSeriesWindow } from '../utils/chartData';
import { HistogramChart } from '../components/charts/HistogramChart';
import { SignalChart } from '../components/charts/SignalChart';
import { ExperimentPresetsSection } from '../components/common/ExperimentPresetsSection';
import {
  EquationBanner,
  MetricCard,
  NumericField,
  PanelCard,
  SegmentedControl,
  SliderControl,
} from '../components/common/UIPrimitives';

export function ChannelNoise() {
  const { config, simulation, updateChannel, loadPreset, resetSection } = useSimulation();
  const { channel } = config;
  const { channel: chOut } = simulation;

  const chartsData = useMemo(
    () =>
      buildTimeSeriesWindow(
        simulation.generated.time,
        {
          txAm: chOut.am.transmitted,
          txFm: chOut.fm.transmitted,
          noise: chOut.fm.noise,
          rxAm: chOut.am.received,
          rxFm: chOut.fm.received,
        },
        0.00075,
        'ms',
        650
      ),
    [chOut, simulation.generated.time]
  );

  const presetSelectorValue =
    channel.presetId === 'custom' ? 'moderate' : channel.presetId;

  const amBound = Math.max(1.5, config.generator.acVolts * (1 + config.am.modulationIndex) * 1.15);
  const fmBound = Math.max(1.5, config.generator.acVolts * 1.25);
  const noiseBound = Math.max(0.25, chOut.fm.noiseStdV * 3.8);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Control Column */}
        <div className="lg:col-span-4 xl:col-span-3 space-y-4">
          <PanelCard className="p-4 space-y-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Channel condition
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Load a preset or tune the parameters below
              </p>
            </div>
            <SegmentedControl<'ideal' | 'moderate' | 'difficult'>
              value={presetSelectorValue}
              onChange={(id) => loadPreset(id)}
              options={[
                { value: 'ideal', label: 'Ideal' },
                { value: 'moderate', label: 'Moderate' },
                { value: 'difficult', label: 'Difficult' },
              ]}
            />
            <div className="text-[11px] font-mono text-slate-500">
              {channel.presetId === 'custom' ? 'Custom' : channel.presetId.charAt(0).toUpperCase() + channel.presetId.slice(1)}:{' '}
              SNR = {channel.awgnEnabled ? `${channel.snrDb.toFixed(0)} dB` : '∞'} · attenuation{' '}
              {channel.attenuationDb.toFixed(0)} dB
            </div>
          </PanelCard>

          <PanelCard className="p-4 space-y-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Attenuation
              </h2>
              <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                Path loss and weak-signal conditions · a = 10^(A/20)
              </p>
            </div>
            <SliderControl
              label="Channel attenuation A"
              valueDisplay={`${channel.attenuationDb.toFixed(1)} dB`}
              value={channel.attenuationDb}
              min={-40}
              max={0}
              step={1}
              minLabel="-40 dB"
              maxLabel="0 dB"
              onChange={(val) => updateChannel({ attenuationDb: val })}
            />
            <div className="text-[11px] font-mono text-slate-500">
              Linear gain a = {chOut.linearGain.toFixed(2)}
            </div>
          </PanelCard>

          <PanelCard className="p-4 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                AWGN noise
              </h2>
              <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                Additive white Gaussian noise · n(t) ~ 𝒩(0, σ²)
              </p>
            </div>

            <SegmentedControl<'off' | 'on'>
              value={channel.awgnEnabled ? 'on' : 'off'}
              onChange={(v) => updateChannel({ awgnEnabled: v === 'on' })}
              options={[
                { value: 'off', label: 'Off' },
                { value: 'on', label: 'On' },
              ]}
            />

            <SliderControl
              label="Signal-to-noise ratio"
              valueDisplay={channel.awgnEnabled ? `${channel.snrDb.toFixed(1)} dB` : '∞ dB'}
              value={channel.snrDb}
              min={0}
              max={40}
              step={0.5}
              minLabel="0 dB"
              maxLabel="40 dB"
              accentColor="#EF4444"
              onChange={(val) => updateChannel({ snrDb: val, awgnEnabled: true })}
            />

            <div className="grid grid-cols-2 gap-2.5">
              <NumericField
                label="Random seed"
                value={channel.seed}
                unit="int"
                min={1}
                max={999999}
                step={1}
                onChange={(val) => updateChannel({ seed: Math.max(1, Math.round(val)) })}
              />
              <NumericField
                label="Noise power σ²"
                value={(chOut.fm.noisePowerW * 1000).toFixed(2)}
                unit="mW"
                readOnly
              />
            </div>

            <button
              type="button"
              onClick={() => updateChannel({ seed: ((channel.seed + 7) % 99999) + 1 })}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-[#2A364F] bg-slate-100 dark:bg-[#161F33] hover:bg-slate-200 dark:hover:bg-[#1E293B] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Re-draw noise</span>
            </button>
          </PanelCard>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => updateChannel({ ...channel })}
              className="flex-1 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              Apply
            </button>
            <button
              type="button"
              onClick={() => resetSection('channel')}
              className="rounded-lg border border-slate-200 dark:border-[#2A364F] bg-slate-100 dark:bg-[#161F33] hover:bg-slate-200 dark:hover:bg-[#1E293B] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Right Visualization Column */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-4">
          <EquationBanner
            kicker="CHANNEL MODEL"
            kickerColor="text-red-600 dark:text-red-400"
            formula="r(t) = a · s(t) + n(t)"
            substituted={`a = 10^(${channel.attenuationDb.toFixed(
              1
            )}/20) = ${chOut.linearGain.toFixed(2)} · n(t) ~ 𝒩(0, σ²) · ${
              channel.awgnEnabled
                ? `σ² = Pr / 10^(${channel.snrDb.toFixed(1)}/10)`
                : 'AWGN disabled'
            }`}
          />

          <PanelCard className="p-4 space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Channel signal path
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                The same channel acts on both the AM and FM transmitted signals
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-7 items-center gap-2">
              <div className="rounded-lg border border-slate-200 dark:border-[#243044] bg-slate-50 dark:bg-[#0C1322] p-3">
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Transmitted s(t)
                </div>
                <div className="text-[10px] font-mono text-slate-500 mt-1">AM or FM output</div>
              </div>
              <div className="hidden md:flex justify-center text-red-400">
                <ArrowRight className="h-4 w-4" />
              </div>
              <div className="rounded-lg border border-red-500/40 bg-red-500/5 p-3">
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Attenuation
                </div>
                <div className="text-[10px] font-mono text-slate-500 mt-1">
                  a · s(t) · a = {chOut.linearGain.toFixed(2)}
                </div>
              </div>
              <div className="hidden md:flex justify-center text-red-400">
                <ArrowRight className="h-4 w-4" />
              </div>
              <div className="rounded-lg border border-red-500/40 bg-red-500/5 p-3">
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  AWGN adder
                </div>
                <div className="text-[10px] font-mono text-slate-500 mt-1">
                  {channel.awgnEnabled ? `+ n(t) · SNR ${channel.snrDb.toFixed(0)} dB` : 'bypassed'}
                </div>
              </div>
              <div className="hidden md:flex justify-center text-cyan-400">
                <ArrowRight className="h-4 w-4" />
              </div>
              <div className="rounded-lg border border-cyan-500/40 bg-cyan-500/5 p-3">
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Received r(t)
                </div>
                <div className="text-[10px] font-mono text-slate-500 mt-1">to AM / FM receiver</div>
              </div>
            </div>
          </PanelCard>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
            <MetricCard
              dotColor="red"
              label="CHANNEL GAIN A"
              value={chOut.linearGain.toFixed(2)}
              helper={`${channel.attenuationDb.toFixed(1)} dB · ${
                channel.attenuationDb === 0 ? 'normal' : 'attenuated'
              }`}
            />
            <MetricCard
              dotColor="red"
              label="INPUT SNR"
              value={channel.awgnEnabled ? channel.snrDb.toFixed(1) : '∞'}
              unit={channel.awgnEnabled ? 'dB' : ''}
              helper="Pr / σ²"
            />
            <MetricCard
              dotColor="red"
              label="NOISE Σ"
              value={chOut.fm.noiseStdV.toFixed(3)}
              unit="V"
              helper={`σ² = ${(chOut.fm.noisePowerW * 1000).toFixed(2)} mW · FM Pr = ${chOut.fm.receivedSignalPowerW.toFixed(2)} W`}
            />
            <MetricCard
              dotColor="blue"
              label="NOISE BANDWIDTH"
              value={(chOut.noiseBandwidthHz / 1000).toFixed(0)}
              unit="kHz"
              helper="fs / 2 · white spectrum"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <SignalChart
              title="Transmitted AM"
              subtitle="sAM(t)"
              data={chartsData}
              series={[{ key: 'txAm', label: 'sAM(t)', color: '#F59E0B', strokeWidth: 1.3 }]}
              xTicks={[0, 0.15, 0.3, 0.45, 0.6, 0.75]}
              yDomain={[-amBound, amBound]}
              height={175}
            />
            <SignalChart
              title="Transmitted FM"
              subtitle="sFM(t)"
              data={chartsData}
              series={[{ key: 'txFm', label: 'sFM(t)', color: '#10B981', strokeWidth: 1.2 }]}
              xTicks={[0, 0.15, 0.3, 0.45, 0.6, 0.75]}
              yDomain={[-fmBound, fmBound]}
              height={175}
            />
            <SignalChart
              title="Noise n(t)"
              subtitle={`AWGN · σ = ${chOut.fm.noiseStdV.toFixed(3)} V (FM) · ${chOut.am.noiseStdV.toFixed(3)} V (AM)`}
              data={chartsData}
              series={[{ key: 'noise', label: 'n(t)', color: '#F87171', strokeWidth: 1.25 }]}
              xTicks={[0, 0.15, 0.3, 0.45, 0.6, 0.75]}
              yDomain={[-noiseBound, noiseBound]}
              height={175}
            />
            <HistogramChart data={chOut.histogram} height={175} />
            <SignalChart
              title="Received AM"
              subtitle="r(t) = a · sAM(t) + n(t)"
              data={chartsData}
              series={[
                { key: 'txAm', label: 's(t)', color: '#64748B', strokeWidth: 1.0, dashed: true },
                { key: 'rxAm', label: 'r(t)', color: '#F59E0B', strokeWidth: 1.3 },
              ]}
              xTicks={[0, 0.15, 0.3, 0.45, 0.6, 0.75]}
              yDomain={[-amBound, amBound]}
              height={175}
            />
            <SignalChart
              title="Received FM"
              subtitle="r(t) = a · sFM(t) + n(t)"
              data={chartsData}
              series={[
                { key: 'txFm', label: 's(t)', color: '#64748B', strokeWidth: 1.0, dashed: true },
                { key: 'rxFm', label: 'r(t)', color: '#10B981', strokeWidth: 1.2 },
              ]}
              xTicks={[0, 0.15, 0.3, 0.45, 0.6, 0.75]}
              yDomain={[-fmBound, fmBound]}
              height={175}
            />
          </div>
        </div>
      </div>

      <ExperimentPresetsSection subtitle="Channel conditions used throughout the lab." />
    </div>
  );
}
