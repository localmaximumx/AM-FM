import React, { useMemo } from 'react';
import { useSimulation } from '../hooks/useSimulation';
import { buildTimeSeriesWindow } from '../utils/chartData';
import { SignalChart } from '../components/charts/SignalChart';
import {
  MetricCard,
  NumericField,
  PanelCard,
  SegmentedControl,
  SliderControl,
  StatusBadge,
} from '../components/common/UIPrimitives';
import { ReceiverMode, RectifierMode } from '../types/simulation';

export function Receiver() {
  const { config, simulation, updateReceiver, updateChannel, resetSection } = useSimulation();
  const { receiver, channel, generator, am } = config;
  const { amDemod, fmDemod, amMetrics, fmMetrics } = simulation;

  const chartsData = useMemo(
    () =>
      buildTimeSeriesWindow(
        simulation.generated.time,
        {
          rxAm: simulation.channel.am.received,
          rectAm: amDemod.rectified,
          envAm: amDemod.detectedEnvelope,
          recAm: amDemod.recoveredMessage,
          rxFm: simulation.channel.fm.received,
          vdFm: fmDemod.discriminatorVoltage,
          recFm: fmDemod.recoveredMessage,
          orig: simulation.generated.message,
        },
        0.00075,
        'ms',
        650
      ),
    [simulation, amDemod, fmDemod]
  );

  const showAm = receiver.mode === 'am' || receiver.mode === 'both';
  const showFm = receiver.mode === 'fm' || receiver.mode === 'both';

  const amBound = Math.max(1.5, generator.acVolts * (1 + am.modulationIndex) * 1.15);
  const fmBound = Math.max(1.5, generator.acVolts * 1.25);
  const msgBound = Math.max(1.1, generator.amVolts * 1.25);

  const presetLabel =
    channel.presetId === 'ideal'
      ? 'Ideal channel preset'
      : channel.presetId === 'moderate'
        ? 'Moderate noise preset'
        : channel.presetId === 'difficult'
          ? 'Difficult channel preset'
          : 'Custom channel';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Control Column */}
      <div className="lg:col-span-4 xl:col-span-3 space-y-4">
        <PanelCard className="p-4 space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Receiver mode
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Choose which demodulator chains to simulate
            </p>
          </div>
          <SegmentedControl<ReceiverMode>
            value={receiver.mode}
            onChange={(mode) => updateReceiver({ mode })}
            options={[
              { value: 'am', label: 'AM' },
              { value: 'fm', label: 'FM' },
              { value: 'both', label: 'Both' },
            ]}
          />
          <p className="text-[11px] text-slate-500">
            Both chains receive the same channel conditions
          </p>
        </PanelCard>

        <PanelCard className="p-4 space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Input from channel
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">Linked to Channel & Noise</p>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <NumericField
              label="Input SNR"
              value={channel.awgnEnabled ? Number(channel.snrDb.toFixed(1)) : 40}
              unit="dB"
              min={0}
              max={40}
              step={1}
              onChange={(snrDb) => updateChannel({ snrDb, awgnEnabled: true })}
            />
            <NumericField
              label="Attenuation"
              value={Number(channel.attenuationDb.toFixed(1))}
              unit="dB"
              min={-40}
              max={0}
              step={1}
              onChange={(attenuationDb) =>
                updateChannel({ attenuationDb: Math.min(0, Math.max(-40, attenuationDb)) })
              }
            />
          </div>
          <StatusBadge tone="info" label={presetLabel} />
        </PanelCard>

        <PanelCard className="p-4 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              AM envelope detector
            </h2>
            <p className="text-[11px] font-mono text-slate-500 mt-0.5">
              Valid when 1/fc &lt;&lt; τ &lt;&lt; 1/fm
            </p>
          </div>

          <SliderControl
            label="RC time constant τ"
            valueDisplay={`${receiver.amTauUs} μs`}
            value={receiver.amTauUs}
            min={5}
            max={100}
            step={1}
            minLabel="5 μs"
            maxLabel="100 μs"
            accentColor="#F59E0B"
            onChange={(val) => updateReceiver({ amTauUs: Math.round(val) })}
          />

          <SegmentedControl<RectifierMode>
            value={receiver.rectifier}
            onChange={(rectifier) => updateReceiver({ rectifier })}
            options={[
              { value: 'half-wave', label: 'Half-wave' },
              { value: 'full-wave', label: 'Full-wave' },
            ]}
          />

          <div className="text-[11px] font-mono text-slate-500">
            LPF cut-off fc,LPF = 1/(2πτ) = {(amDemod.lpfCutoffHz / 1000).toFixed(1)} kHz
          </div>
        </PanelCard>

        <PanelCard className="p-4 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              FM discriminator
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Limiter + differentiator + envelope detector
            </p>
          </div>

          <SliderControl
            label="Limiter level"
            valueDisplay={`${receiver.fmLimiterVolts.toFixed(2)} V`}
            value={receiver.fmLimiterVolts}
            min={0.5}
            max={2.0}
            step={0.05}
            minLabel="0.5 V"
            maxLabel="2.0 V"
            accentColor="#10B981"
            onChange={(val) => updateReceiver({ fmLimiterVolts: val })}
          />

          <SliderControl
            label="Output slope kd"
            valueDisplay={`${receiver.fmSlopeKdVPerKhz.toFixed(2)} V/kHz`}
            value={receiver.fmSlopeKdVPerKhz}
            min={0.05}
            max={0.2}
            step={0.01}
            minLabel="0.05"
            maxLabel="0.20 V/kHz"
            accentColor="#22D3EE"
            onChange={(val) => updateReceiver({ fmSlopeKdVPerKhz: val })}
          />
        </PanelCard>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => updateReceiver({ ...receiver })}
            className="flex-1 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            Apply
          </button>
          <button
            type="button"
            onClick={() => resetSection('receiver')}
            className="rounded-lg border border-slate-200 dark:border-[#2A364F] bg-slate-100 dark:bg-[#161F33] hover:bg-slate-200 dark:hover:bg-[#1E293B] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Right Visualization Column */}
      <div className="lg:col-span-8 xl:col-span-9 space-y-5">
        <div
          className={`grid grid-cols-1 ${showAm && showFm ? 'xl:grid-cols-2' : ''} gap-5 items-start`}
        >
          {/* AM Path Column */}
          {showAm && (
            <PanelCard className="p-4 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    AM path — envelope detector
                  </h2>
                  <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                    r(t) → |r| → RC LPF → DC block
                  </p>
                </div>
                <StatusBadge tone="warning" label="AM" />
              </div>

              <div className="space-y-2">
                {[
                  { n: 1, title: 'Received AM', eq: 'r(t) = s(t) + n(t)' },
                  {
                    n: 2,
                    title: 'Diode rectifier',
                    eq: `${receiver.rectifier} · ${
                      receiver.rectifier === 'full-wave' ? '|r(t)|' : 'max(0, r(t))'
                    }`,
                  },
                  { n: 3, title: 'RC low-pass', eq: `τ = RC = ${receiver.amTauUs} μs` },
                  { n: 4, title: 'DC block', eq: 'removes Ac term' },
                  { n: 5, title: 'Recovered message', eq: 'm̂(t) = Vo / (Ac μ)' },
                ].map((step) => (
                  <div
                    key={step.n}
                    className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0C1322] px-3 py-2"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-slate-300 dark:border-[#2A364F] text-[10px] font-mono text-slate-500">
                      {step.n}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {step.title}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">{step.eq}</div>
                    </div>
                  </div>
                ))}
              </div>

              <SignalChart
                title="Received signal"
                subtitle="r(t)"
                data={chartsData}
                series={[{ key: 'rxAm', label: 'r(t)', color: '#F59E0B', strokeWidth: 1.25 }]}
                xTicks={[0, 0.15, 0.3, 0.45, 0.6, 0.75]}
                yDomain={[-amBound, amBound]}
                height={155}
              />

              <SignalChart
                title="Detected envelope"
                subtitle="after rectifier + LPF"
                data={chartsData}
                series={[
                  { key: 'rectAm', label: 'Rectifier', color: '#F59E0B', strokeWidth: 0.9 },
                  { key: 'envAm', label: 'Envelope', color: '#22D3EE', strokeWidth: 1.9 },
                ]}
                xTicks={[0, 0.15, 0.3, 0.45, 0.6, 0.75]}
                yDomain={[0, amBound]}
                height={155}
              />

              <SignalChart
                title="Recovered message"
                subtitle="m̂(t) vs m(t)"
                data={chartsData}
                series={[
                  { key: 'orig', label: 'm(t)', color: '#A78BFA', strokeWidth: 1.5, dashed: true },
                  { key: 'recAm', label: 'm̂(t)', color: '#22D3EE', strokeWidth: 1.9 },
                ]}
                xTicks={[0, 0.15, 0.3, 0.45, 0.6, 0.75]}
                yDomain={[-msgBound, msgBound]}
                height={155}
              />

              <div className="grid grid-cols-2 gap-3">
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
                  label="DETECTION"
                  value={amDemod.isOvermodulated ? 'Distorted' : 'Valid'}
                  helper={amDemod.isOvermodulated ? 'μ > 1 · folding' : 'μ ≤ 1 · no distortion'}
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
          )}

          {/* FM Path Column */}
          {showFm && (
            <PanelCard className="p-4 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    FM path — frequency discriminator
                  </h2>
                  <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                    r(t) → limiter → d/dt → envelope
                  </p>
                </div>
                <StatusBadge tone="success" label="FM" />
              </div>

              <div className="space-y-2">
                {[
                  { n: 1, title: 'Received FM', eq: 'r(t) = s(t) + n(t)' },
                  { n: 2, title: 'Limiter', eq: 'clips amplitude noise' },
                  {
                    n: 3,
                    title: 'Frequency discriminator',
                    eq: 'd/dt → phase differentiator',
                  },
                  { n: 4, title: 'DC block', eq: 'removes Vo' },
                  { n: 5, title: 'Recovered message', eq: 'm̂(t) = (Vd − Vo) / kd' },
                ].map((step) => (
                  <div
                    key={step.n}
                    className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0C1322] px-3 py-2"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-slate-300 dark:border-[#2A364F] text-[10px] font-mono text-slate-500">
                      {step.n}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {step.title}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">{step.eq}</div>
                    </div>
                  </div>
                ))}
              </div>

              <SignalChart
                title="Received signal"
                subtitle="r(t)"
                data={chartsData}
                series={[{ key: 'rxFm', label: 'r(t)', color: '#10B981', strokeWidth: 1.15 }]}
                xTicks={[0, 0.15, 0.3, 0.45, 0.6, 0.75]}
                yDomain={[-fmBound, fmBound]}
                height={155}
              />

              <SignalChart
                title="Discriminator output"
                subtitle="after limiter + differentiator"
                data={chartsData}
                series={[{ key: 'vdFm', label: 'Vd(t)', color: '#22D3EE', strokeWidth: 1.9 }]}
                xTicks={[0, 0.15, 0.3, 0.45, 0.6, 0.75]}
                yDomain={[0.3, 1.7]}
                height={155}
              />

              <SignalChart
                title="Recovered message"
                subtitle="m̂(t) vs m(t)"
                data={chartsData}
                series={[
                  { key: 'orig', label: 'm(t)', color: '#A78BFA', strokeWidth: 1.5, dashed: true },
                  { key: 'recFm', label: 'm̂(t)', color: '#22D3EE', strokeWidth: 1.9 },
                ]}
                xTicks={[0, 0.15, 0.3, 0.45, 0.6, 0.75]}
                yDomain={[-msgBound, msgBound]}
                height={155}
              />

              <div className="grid grid-cols-2 gap-3">
                <MetricCard
                  dotColor="blue"
                  label="LIMITER LEVEL"
                  value={receiver.fmLimiterVolts.toFixed(2)}
                  unit="V"
                  helper="removes amplitude noise"
                />
                <MetricCard
                  dotColor="blue"
                  label="OUTPUT SLOPE KD"
                  value={receiver.fmSlopeKdVPerKhz.toFixed(2)}
                  unit="V/kHz"
                  helper="Vd = Vo + kd (fi − fc)"
                />
                <MetricCard
                  dotColor={fmDemod.thresholdMarginDb >= 0 ? 'emerald' : 'red'}
                  label="THRESHOLD MARGIN"
                  value={
                    channel.awgnEnabled
                      ? `${fmDemod.thresholdMarginDb >= 0 ? '+' : ''}${fmDemod.thresholdMarginDb.toFixed(1)}`
                      : '+∞'
                  }
                  unit="dB"
                  helper={
                    channel.awgnEnabled
                      ? `SNR ${channel.snrDb.toFixed(0)} dB vs ≈ 10 dB`
                      : 'AWGN off'
                  }
                />
                <MetricCard
                  dotColor={fmMetrics.nrmsePercent < 5 ? 'emerald' : 'red'}
                  label="RECOVERY ERROR"
                  value={fmMetrics.nrmsePercent.toFixed(1)}
                  unit="%"
                  helper="NRMSE vs m(t)"
                />
              </div>
            </PanelCard>
          )}
        </div>

        {/* Bottom Recovered Message Comparison */}
        <SignalChart
          title="Recovered message comparison"
          subtitle={`m̂(t) from each demodulator vs original m(t) · input SNR ${
            channel.awgnEnabled ? `${channel.snrDb.toFixed(0)} dB` : '∞'
          }`}
          data={chartsData}
          series={[
            { key: 'orig', label: 'm(t) original', color: '#A78BFA', strokeWidth: 2, dashed: true },
            ...(showAm
              ? [{ key: 'recAm', label: 'm̂(t) AM path', color: '#F59E0B', strokeWidth: 1.75 }]
              : []),
            ...(showFm
              ? [{ key: 'recFm', label: 'm̂(t) FM path', color: '#10B981', strokeWidth: 1.75 }]
              : []),
          ]}
          xTicks={[0, 0.15, 0.3, 0.45, 0.6, 0.75]}
          yDomain={[-msgBound, msgBound]}
          height={210}
        />
      </div>
    </div>
  );
}
