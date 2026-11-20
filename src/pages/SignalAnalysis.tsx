import React, { useMemo } from 'react';
import { useSimulation } from '../hooks/useSimulation';
import { buildTimeSeriesWindow, formatScientific } from '../utils/chartData';
import { SignalChart } from '../components/charts/SignalChart';
import { SpectrumChart } from '../components/charts/SpectrumChart';
import {
  MetricCard,
  NumericField,
  PanelCard,
  SegmentedControl,
} from '../components/common/UIPrimitives';
import {
  AnalysisStage,
  ReferenceMode,
  SpectrumData,
  SpectrumScale,
  WindowType,
} from '../types/simulation';

function sliceSpectrum(spec: SpectrumData, startKHz: number, stopKHz: number) {
  const out: { freqKHz: number; mag: number }[] = [];
  const lo = Math.min(startKHz, stopKHz);
  const hi = Math.max(startKHz, stopKHz);
  for (let i = 0; i < spec.freqsKHz.length; i++) {
    const f = spec.freqsKHz[i];
    if (f >= lo && f <= hi) {
      out.push({
        freqKHz: Number(f.toFixed(2)),
        mag: Number(spec.magnitudes[i].toFixed(4)),
      });
    }
  }
  // Downsample only if huge span so BarChart renders smoothly
  if (out.length > 260) {
    const stride = Math.ceil(out.length / 260);
    const sampled: { freqKHz: number; mag: number }[] = [];
    for (let i = 0; i < out.length; i += stride) {
      let maxMag = out[i].mag;
      let peakFreq = out[i].freqKHz;
      for (let j = i; j < Math.min(out.length, i + stride); j++) {
        if (out[j].mag > maxMag) {
          maxMag = out[j].mag;
          peakFreq = out[j].freqKHz;
        }
      }
      sampled.push({ freqKHz: peakFreq, mag: maxMag });
    }
    return sampled;
  }
  return out;
}

export function SignalAnalysis() {
  const { config, simulation, updateAnalysis, resetSection } = useSimulation();
  const { analysis, generator, am, channel } = config;
  const { amMod, fmMod, amMetrics, fmMetrics, amSpectrum, fmSpectrum } = simulation;

  const amSpecData = useMemo(
    () => sliceSpectrum(amSpectrum, analysis.startKHz, analysis.stopKHz),
    [amSpectrum, analysis.startKHz, analysis.stopKHz]
  );

  const fmSpecData = useMemo(
    () => sliceSpectrum(fmSpectrum, analysis.startKHz, analysis.stopKHz),
    [fmSpectrum, analysis.startKHz, analysis.stopKHz]
  );

  const errorData = useMemo(
    () =>
      buildTimeSeriesWindow(
        simulation.generated.time,
        {
          amErr: amMetrics.errorSignal,
          fmErr: fmMetrics.errorSignal,
        },
        0.00075,
        'ms',
        650
      ),
    [simulation.generated.time, amMetrics.errorSignal, fmMetrics.errorSignal]
  );

  const handleStageChange = (stage: AnalysisStage) => {
    const fcKHz = generator.fcHz / 1000;
    if (stage === 'message' || stage === 'recovered') {
      updateAnalysis({ stage, startKHz: 0, stopKHz: 20 });
    } else {
      updateAnalysis({
        stage,
        startKHz: Math.max(0, Math.round(fcKHz - 20)),
        stopKHz: Math.round(fcKHz + 20),
      });
    }
  };

  const resolutionHz = generator.fsHz / analysis.fftSize;
  const amBwKHz = amMod.bandwidthHz / 1000;
  const fmBwKHz = fmMod.carsonBandwidthHz / 1000;
  const bwRatio = fmBwKHz / Math.max(0.1, amBwKHz);

  const inputSnrStr = channel.awgnEnabled ? channel.snrDb.toFixed(1) : '∞';
  const amBetterSnr = amMetrics.outputSnrDb >= fmMetrics.outputSnrDb;
  const amBetterMse = amMetrics.mse <= fmMetrics.mse;
  const amBetterBw = amBwKHz <= fmBwKHz;

  const besselText = fmMod.besselCoefficients
    .map((v, idx) => `J${idx} ${v.toFixed(3)}`)
    .join(' · ');

  const scaleUnit = analysis.scale === 'linear' ? 'V' : 'dBV';
  const amSubtitle =
    analysis.stage === 'message'
      ? '|M(f)| · single-sided baseband'
      : analysis.stage === 'carrier'
        ? '|C(f)| · unmodulated carrier'
        : analysis.stage === 'recovered'
          ? '|M̂AM(f)| · recovered message'
          : `|S(f)| · single-sided · ${
              am.mode === 'dsb-lc' ? 'carrier + two sidebands' : 'DSB-SC suppressed carrier'
            }`;
  const fmSubtitle =
    analysis.stage === 'message'
      ? '|M(f)| · single-sided baseband'
      : analysis.stage === 'carrier'
        ? '|C(f)| · unmodulated carrier'
        : analysis.stage === 'recovered'
          ? '|M̂FM(f)| · recovered message'
          : `|S(f)| = Ac |Jn(β)| at fc ± n fm · β = ${fmMod.beta.toFixed(2)}`;

  const amBwLabel =
    analysis.stage === 'message' || analysis.stage === 'recovered'
      ? `fm = ${(generator.fmHz / 1000).toFixed(1)} kHz`
      : analysis.stage === 'carrier'
        ? `fc = ${(generator.fcHz / 1000).toFixed(1)} kHz`
        : `BW = ${amBwKHz.toFixed(1)} kHz`;
  const fmBwLabel =
    analysis.stage === 'message' || analysis.stage === 'recovered'
      ? `fm = ${(generator.fmHz / 1000).toFixed(1)} kHz`
      : analysis.stage === 'carrier'
        ? `fc = ${(generator.fcHz / 1000).toFixed(1)} kHz`
        : `Carson BW ≈ ${fmBwKHz.toFixed(1)} kHz`;

  const amCaption =
    analysis.stage === 'message' || analysis.stage === 'carrier' || analysis.stage === 'recovered'
      ? `Peak @ ${amSpectrum.peakFreqKHz.toFixed(1)} kHz (${amSpectrum.peakMagnitude.toFixed(2)} ${scaleUnit})`
      : `Sidebands at fc ± fm = ${((am.modulationIndex * generator.acVolts) / 2).toFixed(
          2
        )} V · Peak @ ${amSpectrum.peakFreqKHz.toFixed(1)} kHz`;
  const fmCaption =
    analysis.stage === 'message' || analysis.stage === 'carrier' || analysis.stage === 'recovered'
      ? `Peak @ ${fmSpectrum.peakFreqKHz.toFixed(1)} kHz (${fmSpectrum.peakMagnitude.toFixed(2)} ${scaleUnit})`
      : besselText;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Control Column */}
      <div className="lg:col-span-4 xl:col-span-3 space-y-4">
        <PanelCard className="p-4 space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Signal under analysis
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Spectrum is computed for the selected stage
            </p>
          </div>

          <div className="space-y-1.5">
            {(
              [
                { id: 'message', label: 'Message m(t)', tag: 'baseband' },
                { id: 'carrier', label: 'Carrier c(t)', tag: `${(generator.fcHz / 1000).toFixed(0)} kHz` },
                { id: 'modulated', label: 'Modulated s(t)', tag: 'AM · FM' },
                { id: 'received', label: 'Received r(t)', tag: 's + n' },
                { id: 'recovered', label: 'Recovered m̂(t)', tag: 'demod.' },
              ] as const
            ).map((opt) => {
              const active = analysis.stage === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleStageChange(opt.id)}
                  className={`w-full flex items-center justify-between rounded-lg border px-3 py-2 text-xs transition-colors cursor-pointer ${
                    active
                      ? 'border-blue-500/70 bg-blue-500/10 text-slate-900 dark:text-slate-100'
                      : 'border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0C1322] text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-[#2A364F]'
                  }`}
                >
                  <span className="flex items-center gap-2 font-medium">
                    <span
                      className={`h-3.5 w-3.5 rounded-full border flex items-center justify-center ${
                        active ? 'border-blue-500' : 'border-slate-500'
                      }`}
                    >
                      {active && <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />}
                    </span>
                    {opt.label}
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">{opt.tag}</span>
                </button>
              );
            })}
          </div>
        </PanelCard>

        <PanelCard className="p-4 space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Spectrum settings
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">FFT of the simulated signal</p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                FFT size N
              </label>
              <select
                value={analysis.fftSize}
                onChange={(e) => updateAnalysis({ fftSize: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-300 dark:border-[#243044] bg-slate-50 dark:bg-[#090E1A] px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              >
                {[1024, 2048, 4096, 8192].map((n) => (
                  <option key={n} value={n}>
                    {n} pts
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                Window
              </label>
              <select
                value={analysis.window}
                onChange={(e) => updateAnalysis({ window: e.target.value as WindowType })}
                className="w-full rounded-lg border border-slate-300 dark:border-[#243044] bg-slate-50 dark:bg-[#090E1A] px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              >
                <option value="rectangular">Rectangular</option>
                <option value="hann">Hann</option>
                <option value="hamming">Hamming</option>
                <option value="blackman">Blackman</option>
              </select>
            </div>

            <NumericField
              label="Start"
              value={analysis.startKHz}
              unit="kHz"
              min={0}
              max={500}
              step={5}
              onChange={(startKHz) => updateAnalysis({ startKHz: Math.max(0, startKHz) })}
            />
            <NumericField
              label="Stop"
              value={analysis.stopKHz}
              unit="kHz"
              min={1}
              max={500}
              step={5}
              onChange={(stopKHz) => updateAnalysis({ stopKHz: Math.max(1, stopKHz) })}
            />
          </div>

          <SegmentedControl<SpectrumScale>
            value={analysis.scale}
            onChange={(scale) => updateAnalysis({ scale })}
            options={[
              { value: 'linear', label: 'Linear (V)' },
              { value: 'dbv', label: 'dBV' },
            ]}
          />

          <div className="text-[11px] font-mono text-slate-500">
            Resolution Δf = fs / N = {resolutionHz.toFixed(1)} Hz
          </div>
        </PanelCard>

        <PanelCard className="p-4 space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Reference</h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Metrics compare the recovered signal against
            </p>
          </div>
          <SegmentedControl<ReferenceMode>
            value={analysis.reference}
            onChange={(reference) => updateAnalysis({ reference })}
            options={[
              { value: 'raw', label: 'm(t)' },
              { value: 'scaled', label: 'Scaled m(t)' },
            ]}
          />
          <p className="text-[11px] text-slate-500">
            {analysis.reference === 'scaled'
              ? 'DC offset and least-squares gain aligned before comparison'
              : 'Direct comparison against m(t) without gain fitting'}
          </p>
        </PanelCard>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => updateAnalysis({ ...analysis })}
            className="flex-1 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            Analyze
          </button>
          <button
            type="button"
            onClick={() => resetSection('analysis')}
            className="rounded-lg border border-slate-200 dark:border-[#2A364F] bg-slate-100 dark:bg-[#161F33] hover:bg-slate-200 dark:hover:bg-[#1E293B] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Right Analysis Column */}
      <div className="lg:col-span-8 xl:col-span-9 space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
          <MetricCard
            dotColor="red"
            label="INPUT SNR"
            value={inputSnrStr}
            unit={channel.awgnEnabled ? 'dB' : ''}
            helper={`channel · ${channel.presetId}`}
          />
          <MetricCard
            dotColor="amber"
            label="OUTPUT SNR · AM"
            value={amMetrics.outputSnrDb.toFixed(1)}
            unit="dB"
            helper="Pm / MSE"
          />
          <MetricCard
            dotColor="emerald"
            label="OUTPUT SNR · FM"
            value={fmMetrics.outputSnrDb.toFixed(1)}
            unit="dB"
            helper="Pm / MSE"
          />
          <MetricCard
            dotColor="blue"
            label="OCCUPIED BW"
            value={`${amBwKHz.toFixed(0)} / ${fmBwKHz.toFixed(0)}`}
            unit="kHz"
            helper={`AM / FM · ratio ${bwRatio.toFixed(2)} ×`}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SpectrumChart
            title={analysis.stage === 'message' || analysis.stage === 'carrier' ? 'AM chain spectrum' : 'AM spectrum'}
            subtitle={amSubtitle}
            badgeLabel="AM"
            badgeTone="warning"
            barColor="#F59E0B"
            data={amSpecData}
            scale={analysis.scale}
            bandwidthLabel={amBwLabel}
            caption={amCaption}
            height={195}
          />
          <SpectrumChart
            title={analysis.stage === 'message' || analysis.stage === 'carrier' ? 'FM chain spectrum' : 'FM spectrum'}
            subtitle={fmSubtitle}
            badgeLabel="FM"
            badgeTone="success"
            barColor="#10B981"
            data={fmSpecData}
            scale={analysis.scale}
            bandwidthLabel={fmBwLabel}
            caption={fmCaption}
            height={195}
          />
        </div>

        <SignalChart
          title="Recovery error"
          subtitle="e(t) = m(t) − m̂(t)"
          data={errorData}
          series={[
            { key: 'amErr', label: 'AM e(t)', color: '#F59E0B', strokeWidth: 1.4 },
            { key: 'fmErr', label: 'FM e(t)', color: '#10B981', strokeWidth: 1.4 },
          ]}
          xTicks={[0, 0.15, 0.3, 0.45, 0.6, 0.75]}
          height={180}
        />

        {/* Performance Metrics Table */}
        <PanelCard className="p-5">
          <div className="mb-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Performance metrics
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Input SNR {inputSnrStr} dB · {channel.presetId} channel · recovered signal vs{' '}
              {analysis.reference === 'scaled' ? 'scaled m(t)' : 'm(t)'}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#1E293B] text-[10px] font-mono uppercase tracking-wider text-slate-500">
                  <th className="py-2 pr-4">METRIC</th>
                  <th className="py-2 px-4">AM</th>
                  <th className="py-2 px-4">FM</th>
                  <th className="py-2 px-4">UNIT</th>
                  <th className="py-2 pl-4">DEFINITION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B] font-mono tabular-nums">
                <tr>
                  <td className="py-2.5 pr-4 font-sans font-medium text-slate-700 dark:text-slate-300">
                    Channel SNR (input)
                  </td>
                  <td className="py-2.5 px-4 text-slate-900 dark:text-slate-100">{inputSnrStr}</td>
                  <td className="py-2.5 px-4 text-slate-900 dark:text-slate-100">{inputSnrStr}</td>
                  <td className="py-2.5 px-4 text-slate-500">dB</td>
                  <td className="py-2.5 pl-4 text-slate-500">10 log10(Pr / σ²)</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-sans font-medium text-slate-700 dark:text-slate-300">
                    Output SNR
                  </td>
                  <td
                    className={`py-2.5 px-4 ${
                      amBetterSnr
                        ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {amMetrics.outputSnrDb.toFixed(1)}
                  </td>
                  <td
                    className={`py-2.5 px-4 ${
                      !amBetterSnr
                        ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {fmMetrics.outputSnrDb.toFixed(1)}
                  </td>
                  <td className="py-2.5 px-4 text-slate-500">dB</td>
                  <td className="py-2.5 pl-4 text-slate-500">10 log10(Pm / MSE)</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-sans font-medium text-slate-700 dark:text-slate-300">
                    MSE
                  </td>
                  <td
                    className={`py-2.5 px-4 ${
                      amBetterMse
                        ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {formatScientific(amMetrics.mse)}
                  </td>
                  <td
                    className={`py-2.5 px-4 ${
                      !amBetterMse
                        ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {formatScientific(fmMetrics.mse)}
                  </td>
                  <td className="py-2.5 px-4 text-slate-500">V²</td>
                  <td className="py-2.5 pl-4 text-slate-500">(1/N) Σ (m[k] − m̂[k])²</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-sans font-medium text-slate-700 dark:text-slate-300">
                    RMSE
                  </td>
                  <td
                    className={`py-2.5 px-4 ${
                      amBetterMse
                        ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {(amMetrics.rmse * 1000).toFixed(1)}
                  </td>
                  <td
                    className={`py-2.5 px-4 ${
                      !amBetterMse
                        ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {(fmMetrics.rmse * 1000).toFixed(1)}
                  </td>
                  <td className="py-2.5 px-4 text-slate-500">mV</td>
                  <td className="py-2.5 pl-4 text-slate-500">√MSE</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-sans font-medium text-slate-700 dark:text-slate-300">
                    NRMSE
                  </td>
                  <td
                    className={`py-2.5 px-4 ${
                      amBetterMse
                        ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {amMetrics.nrmsePercent.toFixed(1)}
                  </td>
                  <td
                    className={`py-2.5 px-4 ${
                      !amBetterMse
                        ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {fmMetrics.nrmsePercent.toFixed(1)}
                  </td>
                  <td className="py-2.5 px-4 text-slate-500">%</td>
                  <td className="py-2.5 pl-4 text-slate-500">RMSE / (max m − min m)</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-sans font-medium text-slate-700 dark:text-slate-300">
                    Occupied bandwidth
                  </td>
                  <td
                    className={`py-2.5 px-4 ${
                      amBetterBw
                        ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {amBwKHz.toFixed(1)}
                  </td>
                  <td
                    className={`py-2.5 px-4 ${
                      !amBetterBw
                        ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {fmBwKHz.toFixed(1)}
                  </td>
                  <td className="py-2.5 px-4 text-slate-500">kHz</td>
                  <td className="py-2.5 pl-4 text-slate-500">AM: 2 fm · FM: 2(Δf + fm)</td>
                </tr>
              </tbody>
            </table>
          </div>

          <p className="text-[11px] text-slate-500 mt-3">
            Green marks the better value in each row. Occupied bandwidth is lower-is-better.
          </p>
        </PanelCard>
      </div>
    </div>
  );
}
