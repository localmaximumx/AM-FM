import React from 'react';
import { useSimulation } from '../hooks/useSimulation';
import { SNRSweepChart } from '../components/charts/SNRSweepChart';
import { PanelCard, StatusBadge } from '../components/common/UIPrimitives';

export function AMvsFM() {
  const { config, simulation, snrSweep } = useSimulation();
  const { generator, am, fm, channel } = config;
  const { amMod, fmMod, amMetrics, fmMetrics } = simulation;

  const amBwKHz = amMod.bandwidthHz / 1000;
  const fmBwKHz = fmMod.carsonBandwidthHz / 1000;
  const bwRatio = fmBwKHz / Math.max(0.1, amBwKHz);

  const isFmSuperiorAtSnr = fmMetrics.outputSnrDb > amMetrics.outputSnrDb;

  return (
    <div className="space-y-6">
      {/* Overview Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Technical & Spectral Comparison: AM vs. FM
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Compare noise immunity, bandwidth expansion, power trade-offs, and the FM threshold effect.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge
            tone={isFmSuperiorAtSnr ? 'success' : 'warning'}
            label={
              isFmSuperiorAtSnr
                ? `FM Advantage (+${(fmMetrics.outputSnrDb - amMetrics.outputSnrDb).toFixed(1)} dB Output SNR)`
                : 'AM Advantage / Near Threshold'
            }
          />
        </div>
      </div>

      {/* 01 HEAD-TO-HEAD METRICS & SNR SWEEP */}
      <section className="space-y-3">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
          {/* Left: Detailed Comparison Matrix */}
          <PanelCard className="xl:col-span-7 p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Head-to-head performance at current settings
                </h3>
                <span className="text-[11px] font-mono text-slate-500">
                  Channel SNR: {channel.awgnEnabled ? `${channel.snrDb.toFixed(0)} dB` : 'Clean'}
                </span>
              </div>
              <p className="text-[11px] font-mono text-slate-500 mb-4">
                fm = {(generator.fmHz / 1000).toFixed(1)} kHz · μ = {am.modulationIndex.toFixed(2)}{' '}
                · Δf = {(fm.deviationHz / 1000).toFixed(1)} kHz · β = {fmMod.beta.toFixed(2)}
              </p>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-[#1E293B] text-[10px] font-mono uppercase tracking-wider">
                      <th className="py-2.5 pr-3 text-slate-500">Parameter</th>
                      <th className="py-2.5 px-3 text-amber-500 dark:text-amber-400 font-bold">
                        AM · {am.mode.toUpperCase()}
                      </th>
                      <th className="py-2.5 pl-3 text-emerald-500 dark:text-emerald-400 font-bold">
                        FM · β = {fmMod.beta.toFixed(2)}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]">
                    <tr>
                      <td className="py-3 pr-3 font-medium text-slate-600 dark:text-slate-400">
                        Transmission Bandwidth
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                          {amBwKHz.toFixed(1)} kHz
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">BW = 2 fm</div>
                      </td>
                      <td className="py-3 pl-3">
                        <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                          {fmBwKHz.toFixed(1)} kHz
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">
                          Carson: 2(Δf + fm) · {bwRatio.toFixed(2)}× AM
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 pr-3 font-medium text-slate-600 dark:text-slate-400">
                        Demodulation Fidelity
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                          {amMetrics.nrmsePercent.toFixed(1)}% NRMSE
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">
                          Output SNR {amMetrics.outputSnrDb.toFixed(1)} dB
                        </div>
                      </td>
                      <td className="py-3 pl-3">
                        <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                          {fmMetrics.nrmsePercent.toFixed(1)}% NRMSE
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">
                          Output SNR {fmMetrics.outputSnrDb.toFixed(1)} dB
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 pr-3 font-medium text-slate-600 dark:text-slate-400">
                        Noise Immunity & Behavior
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          Degrades Linearly
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Channel noise adds directly onto envelope; no threshold cutoff.
                        </div>
                      </td>
                      <td className="py-3 pl-3">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          Threshold Effect (~10 dB)
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Limiter rejects amplitude static; sharp click degradation below 10 dB.
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 pr-3 font-medium text-slate-600 dark:text-slate-400">
                        RF Power Efficiency
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                          η = {amMod.efficiencyPercent.toFixed(1)}%
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">
                          {am.mode === 'dsb-sc'
                            ? 'Carrier suppressed (100% efficient)'
                            : 'Most RF power wasted in unmodulated carrier'}
                        </div>
                      </td>
                      <td className="py-3 pl-3">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          Constant Envelope (100%)
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Permits high-efficiency nonlinear (Class-C) power amplifiers.
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 pr-3 font-medium text-slate-600 dark:text-slate-400">
                        Receiver Architecture
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          Simple Diode Detector
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Diode + RC low-pass; minimal component count.
                        </div>
                      </td>
                      <td className="py-3 pl-3">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          Limiter + Discriminator / PLL
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Requires IF bandpass, amplitude clipping, and phase/frequency detector.
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-4 rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0C1322] px-3.5 py-2.5 text-xs text-slate-500 dark:text-slate-400">
              <strong className="text-slate-700 dark:text-slate-200">Scale Note:</strong> The
              simulator employs educational baseband test frequencies (3–5 kHz message, 100 kHz carrier)
              to facilitate discrete-time waveform rendering and Nyquist verification. Real-world broadcast
              allocations span 535–1605 kHz (Medium Wave AM) and 88–108 MHz (VHF FM).
            </div>
          </PanelCard>

          {/* Right: Dynamic SNR Sweep Curve with Threshold Highlight */}
          <div className="xl:col-span-5">
            <SNRSweepChart
              data={snrSweep}
              operatingSnrDb={channel.snrDb}
              awgnEnabled={channel.awgnEnabled}
            />
          </div>
        </div>
      </section>
    </div>
  );
}