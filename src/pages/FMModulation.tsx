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
  SliderControl,
  StatusBadge,
} from '../components/common/UIPrimitives';

export function FMModulation() {
  const { config, simulation, updateGenerator, updateFM, resetSection } = useSimulation();
  const { generator, fm, receiver, channel } = config;
  const { fmMod, fmDemod, fmMetrics } = simulation;

  const beta = fmMod.beta;
  const devKHz = fm.deviationHz / 1000;
  const fmKHz = generator.fmHz / 1000;
  const fcKHz = generator.fcHz / 1000;
  const kfKHzPerV = fmMod.sensitivityHzPerV / 1000;

  // Position of beta marker on bar (0..4 range mapped cleanly)
  const markerPct = Math.min(96, Math.max(4, (beta / 3.0) * 100));

  const modChartsData = useMemo(
    () =>
      buildTimeSeriesWindow(
        simulation.generated.time,
        {
          m: simulation.generated.message,
          c: simulation.generated.carrier,
          sFM: fmMod.modulated,
          fiKHz: Float64Array.from(fmMod.instantaneousFreqHz, (v) => v / 1000),
          envPos: new Float64Array(simulation.generated.time.length).fill(generator.acVolts),
          envNeg: new Float64Array(simulation.generated.time.length).fill(-generator.acVolts),
        },
        0.00075,
        'ms',
        700
      ),
    [simulation, generator.acVolts]
  );

  const rxChartsData = useMemo(
    () =>
      buildTimeSeriesWindow(
        simulation.generated.time,
        {
          r: simulation.channel.fm.received,
          vd: fmDemod.discriminatorVoltage,
          rec: fmDemod.recoveredMessage,
          orig: simulation.generated.message,
        },
        0.00075,
        'ms',
        650
      ),
    [simulation]
  );

  const acBound = Math.max(1.5, generator.acVolts * 1.25);
  const msgBound = Math.max(1.1, generator.amVolts * 1.2);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Control Column */}
        <div className="lg:col-span-4 xl:col-span-3 space-y-4">
          <PanelCard className="p-4 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Frequency deviation Δf
              </h2>
              <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                β = Δf / fm · Δf = kf · Am
              </p>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                β = {beta.toFixed(2)}
              </span>
              <span className="text-xs font-mono text-slate-500">
                (Δf = {devKHz.toFixed(0)} kHz)
              </span>
            </div>

            <SliderControl
              label="Frequency deviation Δf"
              valueDisplay={`${devKHz.toFixed(2)} kHz`}
              value={devKHz}
              min={1}
              max={25}
              step={0.5}
              minLabel="1 kHz"
              maxLabel="25 kHz"
              accentColor="#10B981"
              onChange={(val) => updateFM({ deviationHz: Math.round(val * 1000) })}
            />

            <div className="space-y-2">
              <div className="relative h-2 rounded-full overflow-hidden flex bg-slate-200 dark:bg-[#0C1322]">
                <div className="h-full bg-slate-500" style={{ width: '14%' }} />
                <div className="h-full bg-amber-400" style={{ width: '20%' }} />
                <div className="h-full bg-emerald-500" style={{ width: '66%' }} />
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
                <span>NBFM β&lt;0.3</span>
                <span>β = 1</span>
                <span>WBFM β&gt;1</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <StatusBadge
                tone={fmMod.regime === 'wideband' ? 'success' : 'neutral'}
                label="Wideband"
                onClick={() => updateFM({ deviationHz: Math.round(generator.fmHz * 1.25) })}
              />
              <StatusBadge
                tone={fmMod.regime === 'transition' ? 'warning' : 'neutral'}
                label="Transition"
                onClick={() => updateFM({ deviationHz: Math.round(generator.fmHz * 0.7) })}
              />
              <StatusBadge
                tone={fmMod.regime === 'narrowband' ? 'info' : 'neutral'}
                label="Narrowband"
                onClick={() => updateFM({ deviationHz: Math.round(generator.fmHz * 0.25) })}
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
              valueDisplay={`${fcKHz.toFixed(1)} kHz`}
              value={fcKHz}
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
                Message & sensitivity
              </h2>
              <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                Single tone m(t) = Am cos(2π fm t)
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <NumericField
                label="Message fm"
                value={Number(fmKHz.toFixed(2))}
                unit="kHz"
                min={3}
                max={5}
                step={0.1}
                onChange={(khz) =>
                  updateGenerator({ fmHz: Math.max(1000, Math.min(10000, khz * 1000)) })
                }
              />
              <NumericField
                label="Message Am"
                value={Number(generator.amVolts.toFixed(2))}
                unit="V"
                min={0.1}
                max={2}
                step={0.05}
                onChange={(v) => updateGenerator({ amVolts: Math.max(0.1, Math.min(2, v)) })}
              />
              <NumericField
                label="Sensitivity kf"
                value={Number(kfKHzPerV.toFixed(2))}
                unit="kHz/V"
                min={0.5}
                max={50}
                step={0.5}
                onChange={(kfNew) =>
                  updateFM({
                    deviationHz: Math.max(
                      500,
                      Math.min(25000, Math.round(kfNew * 1000 * generator.amVolts))
                    ),
                  })
                }
              />
              <NumericField
                label="Carson BW"
                value={(fmMod.carsonBandwidthHz / 1000).toFixed(1)}
                unit="kHz"
                readOnly
              />
            </div>

            <div className="text-[11px] font-mono text-slate-500 pt-1">
              {generator.fmHz >= 3000 && generator.fmHz <= 5000
                ? 'fm within 3–5 kHz'
                : `fm = ${fmKHz.toFixed(1)} kHz`}{' '}
              ·{' '}
              {generator.fcHz > fm.deviationHz + generator.fmHz
                ? 'fc >> Δf + fm satisfied'
                : 'fc close to Δf + fm'}
            </div>
          </PanelCard>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => updateFM({ ...fm })}
              className="flex-1 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              Apply
            </button>
            <button
              type="button"
              onClick={() => resetSection('fm')}
              className="rounded-lg border border-slate-200 dark:border-[#2A364F] bg-slate-100 dark:bg-[#161F33] hover:bg-slate-200 dark:hover:bg-[#1E293B] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Right Visualization Column */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-4">
          <EquationBanner
            kicker="FM SIGNAL MODEL"
            kickerColor="text-emerald-600 dark:text-emerald-400"
            formula="sFM(t) = Ac cos[2π fc t + β sin(2π fm t)]"
            substituted={`sFM(t) = ${generator.acVolts.toFixed(2)} · cos[2π · ${generator.fcHz.toFixed(
              0
            )} · t + ${beta.toFixed(2)} sin(2π · ${generator.fmHz.toFixed(0)} · t)]`}
          />

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
            <MetricCard
              dotColor="emerald"
              label="CARSON BANDWIDTH"
              value={(fmMod.carsonBandwidthHz / 1000).toFixed(1)}
              unit="kHz"
              helper="BW ≈ 2(Δf + fm)"
            />
            <MetricCard
              dotColor="emerald"
              label="MODULATION INDEX B"
              value={beta.toFixed(2)}
              helper="β = Δf / fm"
            />
            <MetricCard
              dotColor="blue"
              label="FREQUENCY SWING"
              value={(fmMod.freqSwingHz / 1000).toFixed(1)}
              unit="kHz"
              helper={`fc ± Δf · ${(fmMod.minFreqHz / 1000).toFixed(0)}–${(
                fmMod.maxFreqHz / 1000
              ).toFixed(0)} kHz`}
            />
            <MetricCard
              dotColor="purple"
              label="ENVELOPE"
              value={generator.acVolts.toFixed(2)}
              unit="V"
              helper="constant · = Ac"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <SignalChart
              title="Message signal"
              subtitle={`m(t) · ${fmKHz.toFixed(1)} kHz`}
              data={modChartsData}
              series={[{ key: 'm', label: 'm(t)', color: '#A78BFA', strokeWidth: 2 }]}
              xTicks={[0, 0.15, 0.3, 0.45, 0.6, 0.75]}
              yDomain={[-msgBound, msgBound]}
              height={180}
            />
            <SignalChart
              title="Carrier signal"
              subtitle={`c(t) · ${fcKHz.toFixed(0)} kHz`}
              data={modChartsData}
              series={[{ key: 'c', label: 'c(t)', color: '#64748B', strokeWidth: 1.25 }]}
              xTicks={[0, 0.15, 0.3, 0.45, 0.6, 0.75]}
              yDomain={[-acBound, acBound]}
              height={180}
            />
            <SignalChart
              title="FM modulated waveform"
              subtitle="sFM(t)"
              data={modChartsData}
              series={[
                { key: 'sFM', label: 'sFM(t)', color: '#10B981', strokeWidth: 1.25 },
                { key: 'envPos', label: 'Envelope ±Ac', color: '#A78BFA', strokeWidth: 1.4, dashed: true },
                { key: 'envNeg', label: '−Ac', color: '#A78BFA', strokeWidth: 1.4, dashed: true },
              ]}
              xTicks={[0, 0.15, 0.3, 0.45, 0.6, 0.75]}
              yDomain={[-acBound, acBound]}
              height={180}
            />
            <SignalChart
              title="Instantaneous frequency"
              subtitle="fi(t) = fc + kf m(t)"
              data={modChartsData}
              series={[{ key: 'fiKHz', label: 'fi(t)', color: '#10B981', strokeWidth: 2 }]}
              referenceY={fcKHz}
              xTicks={[0, 0.15, 0.3, 0.45, 0.6, 0.75]}
              yDomain={[
                Math.floor(fcKHz - devKHz * 1.4),
                Math.ceil(fcKHz + devKHz * 1.4),
              ]}
              height={180}
            />
          </div>
        </div>
      </div>

      {/* Bottom FM Receiver — Frequency Discriminator */}
      <PanelCard className="p-5 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            FM receiver — frequency discriminator
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Received signal → limiter → differentiator + envelope detector → DC block → recovered
            message
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-9 items-center gap-2">
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/5 p-3">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Received FM
            </div>
            <div className="text-[10px] font-mono text-slate-500 mt-1">r(t) = s(t) + n(t)</div>
          </div>
          <div className="hidden md:flex justify-center text-cyan-400">
            <ArrowRight className="h-4 w-4" />
          </div>
          <div className="rounded-lg border border-cyan-500/40 bg-cyan-500/5 p-3">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">Limiter</div>
            <div className="text-[10px] font-mono text-slate-500 mt-1">clips amplitude noise</div>
          </div>
          <div className="hidden md:flex justify-center text-cyan-400">
            <ArrowRight className="h-4 w-4" />
          </div>
          <div className="rounded-lg border border-cyan-500/40 bg-cyan-500/5 p-3">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Frequency discriminator
            </div>
            <div className="text-[10px] font-mono text-slate-500 mt-1">
              d/dt → phase differentiator
            </div>
          </div>
          <div className="hidden md:flex justify-center text-cyan-400">
            <ArrowRight className="h-4 w-4" />
          </div>
          <div className="rounded-lg border border-cyan-500/40 bg-cyan-500/5 p-3">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">DC block</div>
            <div className="text-[10px] font-mono text-slate-500 mt-1">removes Vo</div>
          </div>
          <div className="hidden md:flex justify-center text-cyan-400">
            <ArrowRight className="h-4 w-4" />
          </div>
          <div className="rounded-lg border border-blue-500/40 bg-blue-500/5 p-3">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Recovered message
            </div>
            <div className="text-[10px] font-mono text-slate-500 mt-1">m̂(t) = (Vd − Vo) / kd</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <SignalChart
            title="Received signal"
            subtitle="r(t)"
            data={rxChartsData}
            series={[{ key: 'r', label: 'r(t)', color: '#10B981', strokeWidth: 1.25 }]}
            xTicks={[0, 0.15, 0.3, 0.45, 0.6, 0.75]}
            yDomain={[-acBound, acBound]}
            height={175}
          />
          <SignalChart
            title="Discriminator output"
            subtitle="after limiter + differentiator"
            data={rxChartsData}
            series={[{ key: 'vd', label: 'Vd(t)', color: '#22D3EE', strokeWidth: 2 }]}
            xTicks={[0, 0.15, 0.3, 0.45, 0.6, 0.75]}
            yDomain={[0.3, 1.7]}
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

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
          <MetricCard
            dotColor="blue"
            label="OUTPUT SLOPE KD"
            value={receiver.fmSlopeKdVPerKhz.toFixed(2)}
            unit="V/kHz"
            helper="Vd = Vo + kd (fi − fc)"
          />
          <MetricCard
            dotColor="blue"
            label="LIMITER LEVEL"
            value={receiver.fmLimiterVolts.toFixed(2)}
            unit="V"
            helper="removes amplitude noise"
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
                ? `SNR ${channel.snrDb.toFixed(0)} dB vs ≈ 10 dB threshold`
                : 'AWGN off · clean'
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
    </div>
  );
}
