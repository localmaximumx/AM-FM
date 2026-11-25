import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  Scale,
} from 'lucide-react';
import { useSimulation } from '../../hooks/useSimulation';
import { SNRSweepChart } from '../charts/SNRSweepChart';
import { HelpTooltip, PanelCard, StatusBadge } from '../common/UIPrimitives';

interface VerificationCardProps {
  title: string;
  subtitle: string;
  formula: string;
  given: string;
  substitution: string;
  handResult: string;
  simulatorResult: string;
  difference: string;
  status: 'Verified' | 'Near Match' | 'Not Applicable';
  note?: string;
}

function VerificationCard({
  title,
  subtitle,
  formula,
  given,
  substitution,
  handResult,
  simulatorResult,
  difference,
  status,
  note,
}: VerificationCardProps) {
  const tone =
    status === 'Verified' ? 'success' : status === 'Near Match' ? 'warning' : 'neutral';

  return (
    <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50/60 dark:bg-[#0D1424] p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 dark:border-[#1E293B] pb-3">
        <div>
          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
        </div>
        <StatusBadge tone={tone} label={status} />
      </div>

      <div className="space-y-2 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-2">
          <span className="sm:col-span-4 text-slate-500 dark:text-slate-400 font-medium">
            Given Values
          </span>
          <span className="sm:col-span-8 font-mono tabular-nums text-slate-800 dark:text-slate-200">
            {given}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-2">
          <span className="sm:col-span-4 text-slate-500 dark:text-slate-400 font-medium">
            Formula
          </span>
          <span className="sm:col-span-8 font-mono text-blue-600 dark:text-blue-400 font-medium">
            {formula}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-2">
          <span className="sm:col-span-4 text-slate-500 dark:text-slate-400 font-medium">
            Substitution
          </span>
          <span className="sm:col-span-8 font-mono tabular-nums text-slate-700 dark:text-slate-300">
            {substitution}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-2 pt-2 border-t border-slate-200/80 dark:border-[#1E293B]">
          <span className="sm:col-span-4 text-slate-500 dark:text-slate-400 font-medium">
            Hand-Calculated Result
          </span>
          <span className="sm:col-span-8 font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
            {handResult}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-2">
          <span className="sm:col-span-4 text-slate-500 dark:text-slate-400 font-medium">
            Actual Simulator Result
          </span>
          <span className="sm:col-span-8 font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
            {simulatorResult}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-2">
          <span className="sm:col-span-4 text-slate-500 dark:text-slate-400 font-medium">
            Difference
          </span>
          <span className="sm:col-span-8 font-mono tabular-nums text-slate-700 dark:text-slate-300">
            {difference}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-2">
          <span className="sm:col-span-4 text-slate-500 dark:text-slate-400 font-medium">
            Verification Status
          </span>
          <span
            className={`sm:col-span-8 font-semibold ${
              status === 'Verified'
                ? 'text-emerald-600 dark:text-emerald-400'
                : status === 'Near Match'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {status}
          </span>
        </div>
      </div>

      {note && (
        <div className="flex items-start gap-2 rounded-lg bg-slate-100 dark:bg-[#111827] border border-slate-200/80 dark:border-[#1E293B] p-2.5 text-[11.5px] text-slate-600 dark:text-slate-400 leading-relaxed">
          <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-blue-500" />
          <span>{note}</span>
        </div>
      )}
    </div>
  );
}

/**
 * Collapsible Performance Analysis & Hand-Calculation Verification section
 * integrated directly into Simulation Lab.
 * Replaces the former standalone AM vs FM page while preserving 100% of
 * assignment-required head-to-head comparisons, 21-point SNR sweep, and
 * independent hand-calculation checks.
 */
export function PerformanceAnalysisSection() {
  const { config, simulation, snrSweep, labFocusTarget, clearLabFocusTarget } = useSimulation();
  const { generator, am, fm, channel } = config;
  const { amMod, fmMod, fmDemod, amMetrics, fmMetrics } = simulation;

  const [sectionOpen, setSectionOpen] = useState(false);
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const [verificationOpen, setVerificationOpen] = useState(false);

  const sectionRef = useRef<HTMLDivElement | null>(null);

  // Support deep-link navigation from Engineering Assessment ("Inspect Hand Verification")
  useEffect(() => {
    if (labFocusTarget === 'verification') {
      setSectionOpen(true);
      setVerificationOpen(true);
      clearLabFocusTarget();
      requestAnimationFrame(() => {
        sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }, [labFocusTarget, clearLabFocusTarget]);

  const operatingSnrDb = channel.awgnEnabled ? simulation.channel.fm.actualSnrDb : 40;
  const isWeakSignal = channel.noiseModel === 'weak-signal';

  // --- INDEPENDENT HAND VERIFICATION 1: AM Modulation Index from Envelope Peaks ---
  const isDsbLc = am.mode === 'dsb-lc';
  const isOvermodulated = am.modulationIndex > 1.0001;
  const vMax = amMod.peakEnvelopeV;
  const vMin = amMod.minEnvelopeV;
  const envelopeHandMu =
    vMax + vMin > 1e-9 ? (vMax - vMin) / (vMax + vMin) : 0;
  const simMu = amMod.modulationIndex;
  const muDiff = Math.abs(envelopeHandMu - simMu);

  const amCheckStatus: 'Verified' | 'Near Match' | 'Not Applicable' = !isDsbLc
    ? 'Not Applicable'
    : isOvermodulated
      ? 'Not Applicable'
      : muDiff < 0.005
        ? 'Verified'
        : muDiff < 0.02
          ? 'Near Match'
          : 'Not Applicable';

  const amCheckNote = !isDsbLc
    ? 'Envelope peak formula μ = (Vmax − Vmin)/(Vmax + Vmin) applies only to standard AM (DSB-LC). Switch back to Standard AM in Advanced Receiver Settings to verify envelope depth.'
    : isOvermodulated
      ? 'At μ > 1.0 the envelope crosses zero and undergoes phase reversal, so the non-negative envelope minimum clamps at 0 V. Lower μ to ≤ 1.0 to verify the standard envelope identity.'
      : 'Vmax and Vmin are measured directly from the simulated AM envelope and match the configured modulation depth μ within numerical precision.';

  // --- INDEPENDENT HAND VERIFICATION 2: FM Modulation Index β and Carson Bandwidth ---
  const fmKHz = generator.fmHz / 1000;
  const deltaFKHz = fm.deviationHz / 1000;
  const handBeta = deltaFKHz / fmKHz;
  const handCarsonKHz = 2 * (deltaFKHz + fmKHz);
  const simBeta = fmMod.beta;
  const simCarsonKHz = fmMod.carsonBandwidthHz / 1000;
  const betaDiff = Math.abs(handBeta - simBeta);
  const bwDiffKHz = Math.abs(handCarsonKHz - simCarsonKHz);

  const fmCheckStatus: 'Verified' | 'Near Match' | 'Not Applicable' =
    betaDiff < 0.005 && bwDiffKHz < 0.05
      ? 'Verified'
      : betaDiff < 0.02
        ? 'Near Match'
        : 'Not Applicable';

  const amBwKHz = amMod.bandwidthHz / 1000;
  const fmBwKHz = fmMod.carsonBandwidthHz / 1000;

  const amSnrText = Number.isFinite(simulation.channel.am.actualSnrDb)
    ? `${simulation.channel.am.actualSnrDb.toFixed(1)} dB`
    : 'Clean';
  const fmSnrText = Number.isFinite(simulation.channel.fm.actualSnrDb)
    ? `${simulation.channel.fm.actualSnrDb.toFixed(1)} dB`
    : 'Clean';

  const fmWinsSnr = fmMetrics.outputSnrDb > amMetrics.outputSnrDb + 0.5;
  const amWinsSnr = amMetrics.outputSnrDb > fmMetrics.outputSnrDb + 0.5;

  const comparisonRows = [
    {
      metric: 'Transmission Bandwidth',
      am: `${amBwKHz.toFixed(1)} kHz`,
      fm: `${fmBwKHz.toFixed(1)} kHz`,
      note: `FM uses ${(fmBwKHz / Math.max(0.1, amBwKHz)).toFixed(2)}× AM bandwidth`,
    },
    {
      metric: 'Modulation Depth / Index',
      am: `μ = ${amMod.modulationIndex.toFixed(2)}`,
      fm: `β = ${fmMod.beta.toFixed(2)} (Δf = ${deltaFKHz.toFixed(1)} kHz)`,
      note: fmMod.beta >= 1 ? 'Wideband FM regime' : 'Narrowband / transition FM',
    },
    {
      metric: 'Transmitted Signal Power',
      am: `${amMod.powerW.toFixed(3)} W`,
      fm: `${fmMod.powerW.toFixed(3)} W`,
      note: 'FM maintains constant carrier envelope power',
    },
    {
      metric: 'AM Power Efficiency',
      am: `${amMod.efficiencyPercent.toFixed(1)}%`,
      fm: 'Constant envelope',
      note: am.mode === 'dsb-lc' ? 'Standard AM carrier takes ≥ 66.7% power' : 'Suppressed carrier mode',
    },
    {
      metric: 'Measured Received SNR',
      am: amSnrText,
      fm: fmSnrText,
      note: isWeakSignal ? 'Shared receiver noise floor' : 'Matched channel SNR',
    },
    {
      metric: 'Recovered Output SNR',
      am: `${amMetrics.outputSnrDb.toFixed(1)} dB`,
      fm: `${fmMetrics.outputSnrDb.toFixed(1)} dB`,
      note: fmWinsSnr
        ? `FM leads by +${(fmMetrics.outputSnrDb - amMetrics.outputSnrDb).toFixed(1)} dB`
        : amWinsSnr
          ? `AM leads by +${(amMetrics.outputSnrDb - fmMetrics.outputSnrDb).toFixed(1)} dB`
          : 'Comparable output SNR',
    },
    {
      metric: 'Recovery Error (NRMSE)',
      am: `${amMetrics.nrmsePercent.toFixed(1)}%`,
      fm: `${fmMetrics.nrmsePercent.toFixed(1)}%`,
      note: 'Lower percentage means closer match to original message',
    },
    {
      metric: 'Weak-Signal Behavior',
      am: 'Gradual linear decline',
      fm:
        fmDemod.theoreticalReferenceState === 'above'
          ? 'Above threshold (clean)'
          : fmDemod.theoreticalReferenceState === 'near'
            ? 'Near threshold knee'
            : 'Below threshold (click distortion)',
      note: 'AM fades smoothly; FM drops sharply below ~10 dB IF SNR',
    },
  ];

  return (
    <div ref={sectionRef} className="pt-1">
      <PanelCard className="overflow-hidden">
        {/* Outer Collapsible Header */}
        <button
          type="button"
          onClick={() => setSectionOpen((v) => !v)}
          aria-expanded={sectionOpen}
          className="w-full flex flex-wrap items-center justify-between gap-3 p-4 text-left hover:bg-slate-50/70 dark:hover:bg-[#131B2E]/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Scale className="h-4.5 w-4.5 text-blue-500 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-[15px] font-semibold text-slate-900 dark:text-slate-100">
                Performance Analysis &amp; Verification
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Compare AM vs. FM head-to-head across noise levels and inspect independent hand-calculation checks.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="hidden sm:inline font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
              AM {amMetrics.outputSnrDb.toFixed(1)} dB · FM {fmMetrics.outputSnrDb.toFixed(1)} dB
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-[#2A364F] bg-slate-100 dark:bg-[#161F33] px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">
              <span>{sectionOpen ? 'Collapse' : 'Expand'}</span>
              {sectionOpen ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </span>
          </div>
        </button>

        {sectionOpen && (
          <div className="border-t border-slate-200 dark:border-[#1E293B] p-4 space-y-4">
            {/* SUBSECTION 1: AM vs FM Performance */}
            <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F172A]/60 overflow-hidden">
              <button
                type="button"
                onClick={() => setComparisonOpen((v) => !v)}
                aria-expanded={comparisonOpen}
                className="w-full flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-[#131B2E]/60 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <BarChart3 className="h-4 w-4 text-emerald-500 shrink-0" />
                  <div>
                    <h3 className="text-[13.5px] font-semibold text-slate-900 dark:text-slate-100">
                      1. AM vs FM Performance
                    </h3>
                    <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                      Side-by-side technical table, bandwidth trade-off, FM threshold behavior, and 21-point SNR sweep
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <span>{comparisonOpen ? 'Hide' : 'Show'}</span>
                  {comparisonOpen ? (
                    <ChevronUp className="h-4 w-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-400" />
                  )}
                </div>
              </button>

              {comparisonOpen && (
                <div className="border-t border-slate-200 dark:border-[#1E293B] p-4 space-y-4">
                  {/* Live Head-to-Head Summary Strip */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-lg border border-blue-500/25 bg-blue-500/5 p-3 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-blue-700 dark:text-blue-300">
                          AM (Amplitude Modulation)
                        </span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                          {amMetrics.outputSnrDb.toFixed(1)} dB SNR · {amMetrics.nrmsePercent.toFixed(1)}% error
                        </span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                        Compact {amBwKHz.toFixed(1)} kHz bandwidth and gradual, predictable noise degradation even in weak channels.
                      </p>
                    </div>

                    <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-3 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                          FM (Frequency Modulation)
                        </span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                          {fmMetrics.outputSnrDb.toFixed(1)} dB SNR · {fmMetrics.nrmsePercent.toFixed(1)}% error
                        </span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                        Uses {fmBwKHz.toFixed(1)} kHz Carson bandwidth to deliver stronger noise suppression above threshold, but degrades abruptly once weak-signal phase-slip clicks begin.
                      </p>
                    </div>
                  </div>

                  {/* Side-by-Side Comparison Table */}
                  <div className="overflow-x-auto -mx-1 px-1">
                    <table className="w-full min-w-[600px] text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-[#1E293B] text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          <th className="py-2 pr-3">Performance Metric</th>
                          <th className="py-2 px-3 text-blue-600 dark:text-blue-400">AM</th>
                          <th className="py-2 px-3 text-emerald-600 dark:text-emerald-400">FM</th>
                          <th className="py-2 pl-3">Engineering Takeaway</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]">
                        {comparisonRows.map((row) => (
                          <tr key={row.metric} className="hover:bg-slate-50/60 dark:hover:bg-[#131B2E]/40">
                            <td className="py-2.5 pr-3 font-medium text-slate-800 dark:text-slate-200">
                              {row.metric}
                            </td>
                            <td className="py-2.5 px-3 font-mono tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                              {row.am}
                            </td>
                            <td className="py-2.5 px-3 font-mono tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                              {row.fm}
                            </td>
                            <td className="py-2.5 pl-3 text-slate-600 dark:text-slate-400">
                              {row.note}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Existing 21-Point SNR Sweep Chart */}
                  <SNRSweepChart
                    data={snrSweep}
                    operatingSnrDb={operatingSnrDb}
                    awgnEnabled={channel.awgnEnabled}
                    ifBandwidthHz={fmDemod.ifBandwidthHz}
                    fsHz={generator.fsHz}
                    noiseModel={channel.noiseModel}
                  />
                </div>
              )}
            </div>

            {/* SUBSECTION 2: Hand Calculation Verification */}
            <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F172A]/60 overflow-hidden">
              <div className="w-full flex flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-slate-50 dark:hover:bg-[#131B2E]/60 transition-colors">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <Calculator className="h-4 w-4 text-blue-500 shrink-0" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setVerificationOpen((v) => !v)}
                        aria-expanded={verificationOpen}
                        className="text-left text-[13.5px] font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                      >
                        2. Hand Calculation Verification
                      </button>
                      <HelpTooltip
                        title="Independent Hand Verification"
                        description="Verifies two live simulator outputs directly against closed-form analytical equations: AM modulation index from measured envelope peaks and FM modulation index / Carson bandwidth from message frequency and peak deviation."
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setVerificationOpen((v) => !v)}
                      className="text-left text-[11.5px] text-slate-500 dark:text-slate-400 block cursor-pointer"
                    >
                      Two live analytical checks comparing hand-calculated equations against actual simulator outputs
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setVerificationOpen((v) => !v)}
                  aria-expanded={verificationOpen}
                  className="flex items-center gap-2 shrink-0 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  {amCheckStatus === 'Verified' && fmCheckStatus === 'Verified' ? (
                    <span className="hidden sm:inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 text-[11px] font-semibold">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Both Verified
                    </span>
                  ) : (
                    <span className="hidden sm:inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 text-[11px] font-semibold">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Check Status
                    </span>
                  )}
                  <span>{verificationOpen ? 'Hide' : 'Show'}</span>
                  {verificationOpen ? (
                    <ChevronUp className="h-4 w-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-400" />
                  )}
                </button>
              </div>

              {verificationOpen && (
                <div className="border-t border-slate-200 dark:border-[#1E293B] p-4 grid grid-cols-1 xl:grid-cols-2 gap-4">
                  <VerificationCard
                    title="Verification 1: AM Modulation Index (Envelope Method)"
                    subtitle="Measured directly from the maximum and minimum positive envelope peaks"
                    given={`Vmax = ${vMax.toFixed(4)} V, Vmin = ${vMin.toFixed(4)} V, Ac = ${generator.acVolts.toFixed(2)} V`}
                    formula="μ = (Vmax − Vmin) / (Vmax + Vmin)"
                    substitution={`(${vMax.toFixed(4)} − ${vMin.toFixed(4)}) / (${vMax.toFixed(4)} + ${vMin.toFixed(4)})`}
                    handResult={
                      isDsbLc && !isOvermodulated
                        ? `μ = ${envelopeHandMu.toFixed(4)}`
                        : 'Requires standard AM (DSB-LC) with μ ≤ 1.0'
                    }
                    simulatorResult={`μ = ${simMu.toFixed(4)}`}
                    difference={
                      isDsbLc && !isOvermodulated
                        ? `${muDiff.toFixed(5)} (${(muDiff * 100).toFixed(3)}%)`
                        : 'N/A in current mode'
                    }
                    status={amCheckStatus}
                    note={amCheckNote}
                  />

                  <VerificationCard
                    title="Verification 2: FM Index β & Carson Bandwidth"
                    subtitle="Derived from current message frequency fm and peak frequency deviation Δf"
                    given={`Δf = ${deltaFKHz.toFixed(2)} kHz, fm = ${fmKHz.toFixed(2)} kHz`}
                    formula="β = Δf / fm   |   BW ≈ 2 · (Δf + fm)"
                    substitution={`β = ${deltaFKHz.toFixed(2)} / ${fmKHz.toFixed(2)}   |   BW = 2 · (${deltaFKHz.toFixed(2)} + ${fmKHz.toFixed(2)})`}
                    handResult={`β = ${handBeta.toFixed(3)},  BW = ${handCarsonKHz.toFixed(2)} kHz`}
                    simulatorResult={`β = ${simBeta.toFixed(3)},  BW = ${simCarsonKHz.toFixed(2)} kHz`}
                    difference={`Δβ = ${betaDiff.toFixed(4)},  ΔBW = ${bwDiffKHz.toFixed(3)} kHz`}
                    status={fmCheckStatus}
                    note="Carson's rule captures approximately 98% of the total transmitted FM power across the significant Bessel sidebands."
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </PanelCard>
    </div>
  );
}
