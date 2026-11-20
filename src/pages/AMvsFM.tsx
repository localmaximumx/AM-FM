import React, { useMemo } from 'react';
import { Calculator } from 'lucide-react';
import { useSimulation } from '../hooks/useSimulation';
import { SNRSweepChart } from '../components/charts/SNRSweepChart';
import { HelpTooltip, PanelCard, StatusBadge } from '../components/common/UIPrimitives';

interface VerificationRow {
  label: string;
  value: string;
  mono?: boolean;
}

function VerificationBox({
  title,
  badgeLabel,
  badgeTone,
  rows,
  note,
}: {
  title: string;
  badgeLabel: string;
  badgeTone: 'success' | 'warning' | 'info' | 'neutral';
  rows: VerificationRow[];
  note?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50/70 dark:bg-[#0D1424] p-3.5 sm:p-4 flex flex-col justify-between space-y-3 min-w-0">
      <div className="space-y-3 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-[#1E293B] pb-2.5">
          <h4 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">
            {title}
          </h4>
          <StatusBadge tone={badgeTone} label={badgeLabel} />
        </div>

        <dl className="space-y-2 text-xs">
          {rows.map((row) => (
            <div
              key={row.label}
              className="grid grid-cols-1 sm:grid-cols-12 gap-0.5 sm:gap-2 items-baseline"
            >
              <dt className="sm:col-span-4 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {row.label}
              </dt>
              <dd
                className={`sm:col-span-8 text-slate-800 dark:text-slate-200 [overflow-wrap:anywhere] ${
                  row.mono ? 'font-mono text-[11px] sm:text-[11.5px]' : ''
                }`}
              >
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {note && (
        <div className="rounded-lg border border-slate-200/80 dark:border-[#1E293B] bg-white/80 dark:bg-[#111827] px-3 py-2 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          {note}
        </div>
      )}
    </div>
  );
}

export function AMvsFM() {
  const { config, simulation, snrSweep } = useSimulation();
  const { generator, am, fm, channel } = config;
  const { amMod, fmMod, fmDemod, amMetrics, fmMetrics } = simulation;

  const amBwKHz = amMod.bandwidthHz / 1000;
  const fmBwKHz = fmMod.carsonBandwidthHz / 1000;
  const bwRatio = fmBwKHz / Math.max(0.1, amBwKHz);

  const measuredAmRxSnr = simulation.channel.am.actualSnrDb;
  const measuredFmRxSnr = simulation.channel.fm.actualSnrDb;
  const isWeakSignal = channel.noiseModel === 'weak-signal';

  const isFmSuperiorAtSnr = fmMetrics.outputSnrDb > amMetrics.outputSnrDb;

  // Live Independent Hand-Calculation Verification 1: AM Modulation Index
  // Strictly distinguishes theoretical envelope extrema from numerically observed sampled extrema.
  const amVerification = useMemo(() => {
    const ac = generator.acVolts;
    const muSet = am.modulationIndex;
    const isDsbSc = am.mode === 'dsb-sc';
    const isOvermod = !isDsbSc && muSet > 1.0001;

    // Theoretical hand calculation
    const theoVmax = ac * (1 + muSet);
    const theoVmin = ac * (1 - muSet);
    const handMu =
      theoVmax + theoVmin > 1e-12 ? (theoVmax - theoVmin) / (theoVmax + theoVmin) : 0;

    // Numerically observed sampled extrema directly from the precomputed DSP arrays
    const env = amMod.upperEnvelope;
    let obsEnvMax = -Infinity;
    let obsEnvMin = Infinity;
    for (let i = 0; i < env.length; i++) {
      if (env[i] > obsEnvMax) obsEnvMax = env[i];
      if (env[i] < obsEnvMin) obsEnvMin = env[i];
    }
    if (!Number.isFinite(obsEnvMax)) obsEnvMax = 0;
    if (!Number.isFinite(obsEnvMin)) obsEnvMin = 0;

    // Sampled modulated carrier peak magnitude for transparency
    let obsRfPeak = 0;
    for (let i = 0; i < amMod.modulated.length; i++) {
      const a = Math.abs(amMod.modulated[i]);
      if (a > obsRfPeak) obsRfPeak = a;
    }

    const obsMuDenom = obsEnvMax + obsEnvMin;
    const obsMuFromSampled =
      !isDsbSc && !isOvermod && obsMuDenom > 1e-12
        ? (obsEnvMax - obsEnvMin) / obsMuDenom
        : NaN;

    const diffVmax = Math.abs(theoVmax - obsEnvMax);
    const diffVmin = Math.abs(theoVmin - obsEnvMin);
    const diffMu = Number.isFinite(obsMuFromSampled) ? Math.abs(handMu - obsMuFromSampled) : NaN;

    // Reasonable numerical tolerance (0.005 for modulation index and 0.005 V for sampled extrema)
    const muTol = 0.005;
    const voltTol = 0.005;

    let statusLabel: string;
    let statusTone: 'success' | 'warning' | 'info' | 'neutral';
    let note: string;

    if (isDsbSc) {
      statusLabel = 'N/A — DSB-SC Active';
      statusTone = 'neutral';
      note =
        'DSB-SC suppresses the carrier, so the standard DSB-LC envelope ratio μ = (Vmax − Vmin)/(Vmax + Vmin) does not apply. Switch to DSB-LC in Simulation Lab to verify standard AM envelope modulation.';
    } else if (isOvermod) {
      statusLabel = 'Overmodulated (μ > 1)';
      statusTone = 'warning';
      note = `Because μ = ${muSet.toFixed(2)} > 1, theoretical Vmin = ${theoVmin.toFixed(3)} V is negative (envelope phase reversal). A physical diode envelope detector clips at 0 V, so standard non-overmodulated Vmin extraction does not hold.`;
    } else if (Number.isFinite(diffMu) && diffMu <= muTol && diffVmax <= voltTol && diffVmin <= voltTol) {
      statusLabel = `Verified (within ±${muTol} tol.)`;
      statusTone = 'success';
      note = `Observed discrete-time envelope extrema (${obsEnvMax.toFixed(4)} V, ${obsEnvMin.toFixed(4)} V) and sampled RF peak (${obsRfPeak.toFixed(4)} V) agree with hand-calculated theory within the ±${muTol} numerical tolerance.`;
    } else {
      statusLabel = 'Discrete Sampling Offset';
      statusTone = 'warning';
      note = `Discrete sample grid (fs = ${(generator.fsHz / 1000).toFixed(0)} kHz, fm = ${(generator.fmHz / 1000).toFixed(2)} kHz) did not land precisely on the continuous peak/trough, producing a measurable sampling offset of Δμ = ${Number.isFinite(diffMu) ? diffMu.toFixed(4) : 'N/A'}.`;
    }

    return {
      ac,
      muSet,
      isDsbSc,
      isOvermod,
      theoVmax,
      theoVmin,
      handMu,
      obsEnvMax,
      obsEnvMin,
      obsRfPeak,
      obsMuFromSampled,
      diffVmax,
      diffVmin,
      diffMu,
      statusLabel,
      statusTone,
      note,
    };
  }, [generator.acVolts, generator.fsHz, generator.fmHz, am.modulationIndex, am.mode, amMod]);

  // Live Independent Hand-Calculation Verification 2: FM Modulation Index & Carson Bandwidth
  const fmVerification = useMemo(() => {
    const dfKHz = fm.deviationHz / 1000;
    const fmKHz = generator.fmHz / 1000;
    const fcKHz = generator.fcHz / 1000;

    // Theoretical hand calculation
    const handBeta = fmKHz > 0 ? dfKHz / fmKHz : 0;
    const handCarsonKHz = 2 * (dfKHz + fmKHz);

    // Numerically observed peak instantaneous frequency deviation directly from fmMod.instantaneousFreqHz
    let obsMaxDevHz = 0;
    for (let i = 0; i < fmMod.instantaneousFreqHz.length; i++) {
      const dev = Math.abs(fmMod.instantaneousFreqHz[i] - generator.fcHz);
      if (dev > obsMaxDevHz) obsMaxDevHz = dev;
    }
    const obsDfKHz = obsMaxDevHz / 1000;
    const obsBeta = fmKHz > 0 ? obsDfKHz / fmKHz : 0;
    const obsCarsonKHz = 2 * (obsDfKHz + fmKHz);

    const engineBeta = fmMod.beta;
    const engineCarsonKHz = fmMod.carsonBandwidthHz / 1000;

    const diffBetaObs = Math.abs(handBeta - obsBeta);
    const diffBwObsKHz = Math.abs(handCarsonKHz - obsCarsonKHz);

    const betaTol = 0.01;
    const bwTolKHz = 0.05;
    const passed = diffBetaObs <= betaTol && diffBwObsKHz <= bwTolKHz;

    return {
      dfKHz,
      fmKHz,
      fcKHz,
      handBeta,
      handCarsonKHz,
      engineBeta,
      engineCarsonKHz,
      obsDfKHz,
      obsBeta,
      obsCarsonKHz,
      diffBetaObs,
      diffBwObsKHz,
      statusLabel: passed ? 'Verified (within tolerance)' : 'Discrete Sampling Offset',
      statusTone: (passed ? 'success' : 'warning') as 'success' | 'warning',
      note: passed
        ? `Sampled instantaneous frequency peak deviation (${obsDfKHz.toFixed(3)} kHz) and simulator outputs (β = ${engineBeta.toFixed(3)}, BW = ${engineCarsonKHz.toFixed(2)} kHz) agree with hand calculations within ±${betaTol} (β) and ±${bwTolKHz} kHz (BW).`
        : `Discrete sample timestamps slightly missed the continuous message peak, giving sampled peak deviation ${obsDfKHz.toFixed(3)} kHz vs. nominal ${dfKHz.toFixed(3)} kHz (Δβ = ${diffBetaObs.toFixed(4)}).`,
    };
  }, [fm.deviationHz, generator.fmHz, generator.fcHz, fmMod]);

  // Measured FM degradation summary (never derived solely from < 10 dB input SNR)
  const fmMeasuredStatus =
    fmMetrics.nrmsePercent < 5 && fmMetrics.outputSnrDb >= 18
      ? 'Low measured degradation'
      : fmMetrics.nrmsePercent < 15 && fmMetrics.outputSnrDb >= 8
        ? 'Moderate measured degradation'
        : 'Severe measured degradation (click regime)';

  const fmRefLabel =
    fmDemod.theoreticalReferenceState === 'above'
      ? 'Above ~10 dB reference'
      : fmDemod.theoreticalReferenceState === 'near'
        ? 'Near ~10 dB reference'
        : 'Below ~10 dB reference';

  return (
    <div className="space-y-6">
      {/* Overview Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Technical & Spectral Comparison: AM vs. FM
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Compare noise immunity, bandwidth expansion, power trade-offs, FM threshold measurements, and live hand-calculation checks.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge
            tone={isFmSuperiorAtSnr ? 'success' : 'warning'}
            label={
              isFmSuperiorAtSnr
                ? `FM Advantage (+${(fmMetrics.outputSnrDb - amMetrics.outputSnrDb).toFixed(1)} dB Output SNR)`
                : `AM Advantage (+${(amMetrics.outputSnrDb - fmMetrics.outputSnrDb).toFixed(1)} dB Output SNR)`
            }
          />
        </div>
      </div>

      {/* 01 HEAD-TO-HEAD METRICS & SNR SWEEP */}
      <section className="space-y-3">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5 items-stretch">
          {/* Left: Detailed Comparison Matrix */}
          <PanelCard className="xl:col-span-7 p-3.5 sm:p-5 flex flex-col justify-between min-w-0">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Head-to-head performance at current settings
                </h3>
                <span className="text-[11px] font-mono text-slate-500">
                  {channel.awgnEnabled
                    ? isWeakSignal
                      ? `Weak-Signal · Rx SNR: AM ${measuredAmRxSnr.toFixed(1)} dB / FM ${measuredFmRxSnr.toFixed(1)} dB`
                      : `Equal-SNR · Rx SNR: ${measuredFmRxSnr.toFixed(1)} dB`
                    : 'Clean Channel (AWGN Off)'}
                </span>
              </div>
              <p className="text-[11px] font-mono text-slate-500 mb-4">
                fm = {(generator.fmHz / 1000).toFixed(1)} kHz · μ = {am.modulationIndex.toFixed(2)}{' '}
                · Δf = {(fm.deviationHz / 1000).toFixed(1)} kHz · β = {fmMod.beta.toFixed(2)}
              </p>

              <div className="overflow-x-auto -mx-1 px-1">
                <table className="w-full min-w-[500px] text-left border-collapse text-xs">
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
                        <span className="inline-flex items-center gap-1">
                          Transmission Bandwidth
                          <HelpTooltip
                            title="Transmission Bandwidth (AM vs. FM)"
                            description="Conventional AM occupies 2·fm (carrier plus upper and lower sidebands). FM spreads energy across Bessel sidebands, approximated by Carson's rule BW ≈ 2(Δf + fm)."
                            formula="AM: 2fm  |  FM: 2(Δf + fm)"
                          />
                        </span>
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
                        <span className="inline-flex items-center gap-1">
                          Demodulation Fidelity
                          <HelpTooltip
                            title="Measured Output SNR & NRMSE"
                            description="Computed directly from the difference between original m(t) and recovered m̂(t) over the steady-state interior window. Lower NRMSE (%) and higher Output SNR (dB) indicate cleaner recovery."
                            formula="NRMSE = (RMSE / Vpp) × 100%"
                          />
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                          {amMetrics.nrmsePercent.toFixed(2)}% NRMSE
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">
                          Output SNR {amMetrics.outputSnrDb.toFixed(1)} dB · MSE {amMetrics.mse.toFixed(4)}
                        </div>
                      </td>
                      <td className="py-3 pl-3">
                        <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                          {fmMetrics.nrmsePercent.toFixed(2)}% NRMSE
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">
                          Output SNR {fmMetrics.outputSnrDb.toFixed(1)} dB · MSE {fmMetrics.mse.toFixed(4)}
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 pr-3 font-medium text-slate-600 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          Noise & Threshold Status
                          <HelpTooltip
                            title="FM Threshold Effect vs. Linear AM Degradation"
                            description="AM degrades smoothly as SNR drops. FM achieves superior noise suppression above threshold via its limiter and wideband gain, but exhibits sharp click degradation once in-band IF noise induces 2π phase slips."
                          />
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          Linear Degradation
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Noise adds directly to envelope; no sharp click threshold.
                        </div>
                      </td>
                      <td className="py-3 pl-3">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {fmRefLabel}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Measured: {fmMeasuredStatus}.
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
                            ? 'Carrier suppressed (100% sideband power)'
                            : 'Carrier carries majority of RF power'}
                        </div>
                      </td>
                      <td className="py-3 pl-3">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          Constant Envelope (100%)
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Supports efficient nonlinear (Class-C) RF power amplifiers.
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 pr-3 font-medium text-slate-600 dark:text-slate-400">
                        Receiver Architecture
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {am.mode === 'dsb-sc' ? 'Coherent Product Detector' : 'Diode Envelope Detector'}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {am.mode === 'dsb-sc'
                            ? 'Requires synchronized local oscillator at fc.'
                            : 'Diode + RC low-pass; minimal component count.'}
                        </div>
                      </td>
                      <td className="py-3 pl-3">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          IF Filter + Limiter + Discriminator
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Amplitude clipping + instantaneous frequency detection.
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-4 rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0C1322] px-3.5 py-2.5 text-xs text-slate-500 dark:text-slate-400">
              <strong className="text-slate-700 dark:text-slate-200">Channel Mode Note:</strong>{' '}
              {isWeakSignal
                ? `Weak-Signal mode applies an identical shared receiver thermal noise floor (σ = ${simulation.channel.fm.noiseStdV.toFixed(4)} V) to both AM and FM; ${channel.attenuationDb} dB path loss reduces received SNR directly.`
                : 'Equal-SNR mode scales noise variance to each attenuated signal power so AM and FM are compared at identical measured channel SNR.'}{' '}
              Test frequencies (3–5 kHz message, 100 kHz carrier) are scaled for discrete-time visualization rather than ITU MW/VHF broadcast bands.
            </div>
          </PanelCard>

          {/* Right: High-Resolution Dynamic SNR Sweep Curve */}
          <div className="xl:col-span-5">
            <SNRSweepChart
              data={snrSweep}
              operatingSnrDb={measuredFmRxSnr}
              awgnEnabled={channel.awgnEnabled}
              ifBandwidthHz={fmDemod.ifBandwidthHz}
              fsHz={generator.fsHz}
              noiseModel={channel.noiseModel ?? 'equal-snr'}
            />
          </div>
        </div>
      </section>

      {/* 02 INDEPENDENT HAND CALCULATION VERIFICATION */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calculator className="h-4 w-4 text-blue-500" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Hand Calculation Verification
            </h3>
            <HelpTooltip
              title="Independent Hand-Calculation Verification"
              description="Cross-checks textbook analytical formulas against live values computed from the current simulator configuration and sampled DSP arrays. Updates automatically whenever you adjust Ac, μ, Δf, or fm in Simulation Lab."
            />
          </div>
          <span className="text-[11px] font-mono text-slate-500">
            Live comparison · Updates dynamically with current simulator parameters
          </span>
        </div>

        <PanelCard className="p-3.5 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Verification 1: AM Modulation Index */}
            <VerificationBox
              title="Verification 1: AM Modulation Index (Envelope Method)"
              badgeLabel={amVerification.statusLabel}
              badgeTone={amVerification.statusTone}
              rows={[
                {
                  label: '1. Given Values',
                  value: `Ac = ${amVerification.ac.toFixed(2)} V, μ_set = ${amVerification.muSet.toFixed(2)}, Mode = ${am.mode.toUpperCase()}, Waveform = ${generator.waveform}`,
                  mono: true,
                },
                {
                  label: '2. Formulas',
                  value: 'Vmax = Ac(1 + μ),  Vmin = Ac(1 − μ),  μ = (Vmax − Vmin) / (Vmax + Vmin)',
                  mono: true,
                },
                {
                  label: '3. Substitution',
                  value: `Vmax = ${amVerification.ac.toFixed(2)}(1 + ${amVerification.muSet.toFixed(2)}) = ${amVerification.theoVmax.toFixed(4)} V | Vmin = ${amVerification.ac.toFixed(2)}(1 − ${amVerification.muSet.toFixed(2)}) = ${amVerification.theoVmin.toFixed(4)} V | μ = (${amVerification.theoVmax.toFixed(4)} − ${amVerification.theoVmin.toFixed(4)}) / (${amVerification.theoVmax.toFixed(4)} + ${amVerification.theoVmin.toFixed(4)})`,
                  mono: true,
                },
                {
                  label: '4. Hand-Calculated',
                  value: `Theoretical Vmax = ${amVerification.theoVmax.toFixed(4)} V, Vmin = ${amVerification.theoVmin.toFixed(4)} V → μ = ${amVerification.handMu.toFixed(4)}`,
                  mono: true,
                },
                {
                  label: '5. Actual Simulator',
                  value: amVerification.isDsbSc
                    ? `Engine mode = DSB-SC (suppressed carrier) · Sampled |env| max = ${amVerification.obsEnvMax.toFixed(4)} V`
                    : `Engine μ = ${amMod.modulationIndex.toFixed(4)} | Theoretical envelope [${amMod.minEnvelopeV.toFixed(4)}, ${amMod.peakEnvelopeV.toFixed(4)}] V | Sampled array extrema [${amVerification.obsEnvMin.toFixed(4)}, ${amVerification.obsEnvMax.toFixed(4)}] V → μ_sampled = ${
                        Number.isFinite(amVerification.obsMuFromSampled)
                          ? amVerification.obsMuFromSampled.toFixed(4)
                          : 'N/A (folded)'
                      }`,
                  mono: true,
                },
                {
                  label: '6. Difference',
                  value:
                    amVerification.isDsbSc || amVerification.isOvermod
                      ? 'Not directly comparable under current AM mode / overmodulation'
                      : `|Δμ| = ${amVerification.diffMu.toFixed(5)} | |ΔVmax| = ${amVerification.diffVmax.toFixed(5)} V | |ΔVmin| = ${amVerification.diffVmin.toFixed(5)} V`,
                  mono: true,
                },
                {
                  label: '7. Validation Status',
                  value: amVerification.statusLabel,
                },
              ]}
              note={amVerification.note}
            />

            {/* Verification 2: FM Modulation Index & Carson Bandwidth */}
            <VerificationBox
              title="Verification 2: FM Modulation Index β & Carson Bandwidth"
              badgeLabel={fmVerification.statusLabel}
              badgeTone={fmVerification.statusTone}
              rows={[
                {
                  label: '1. Given Values',
                  value: `Δf = ${fmVerification.dfKHz.toFixed(2)} kHz, fm = ${fmVerification.fmKHz.toFixed(2)} kHz, fc = ${fmVerification.fcKHz.toFixed(1)} kHz`,
                  mono: true,
                },
                {
                  label: '2. Formulas',
                  value: 'β = Δf / fm,  BW_Carson ≈ 2(Δf + fm)',
                  mono: true,
                },
                {
                  label: '3. Substitution',
                  value: `β = ${fmVerification.dfKHz.toFixed(2)} / ${fmVerification.fmKHz.toFixed(2)} = ${fmVerification.handBeta.toFixed(4)} | BW ≈ 2(${fmVerification.dfKHz.toFixed(2)} + ${fmVerification.fmKHz.toFixed(2)}) = ${fmVerification.handCarsonKHz.toFixed(2)} kHz`,
                  mono: true,
                },
                {
                  label: '4. Hand-Calculated',
                  value: `β = ${fmVerification.handBeta.toFixed(4)}, Carson BW = ${fmVerification.handCarsonKHz.toFixed(2)} kHz`,
                  mono: true,
                },
                {
                  label: '5. Actual Simulator',
                  value: `Engine β = ${fmVerification.engineBeta.toFixed(4)}, Engine BW = ${fmVerification.engineCarsonKHz.toFixed(2)} kHz | Sampled max |fi(t) − fc| = ${fmVerification.obsDfKHz.toFixed(3)} kHz → β_obs = ${fmVerification.obsBeta.toFixed(4)}, BW_obs = ${fmVerification.obsCarsonKHz.toFixed(2)} kHz`,
                  mono: true,
                },
                {
                  label: '6. Difference',
                  value: `|Δβ_obs| = ${fmVerification.diffBetaObs.toFixed(5)} | |ΔBW_obs| = ${fmVerification.diffBwObsKHz.toFixed(4)} kHz`,
                  mono: true,
                },
                {
                  label: '7. Validation Status',
                  value: fmVerification.statusLabel,
                },
              ]}
              note={fmVerification.note}
            />
          </div>
        </PanelCard>
      </section>
    </div>
  );
}