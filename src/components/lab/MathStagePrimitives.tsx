import React from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, Link2 } from 'lucide-react';
import { ModulationProcessStep } from '../../types/simulation';

export type SignalAccent =
  | 'amber'
  | 'cyan'
  | 'purple'
  | 'blue'
  | 'emerald'
  | 'rose'
  | 'teal'
  | 'indigo';

const ACCENT_CARD_BORDER: Record<SignalAccent, string> = {
  amber: 'border-amber-500/45 bg-amber-500/[0.04]',
  cyan: 'border-cyan-500/45 bg-cyan-500/[0.04]',
  purple: 'border-purple-500/45 bg-purple-500/[0.04]',
  blue: 'border-blue-500/45 bg-blue-500/[0.04]',
  emerald: 'border-emerald-500/45 bg-emerald-500/[0.04]',
  rose: 'border-rose-500/45 bg-rose-500/[0.04]',
  teal: 'border-teal-500/45 bg-teal-500/[0.04]',
  indigo: 'border-indigo-500/45 bg-indigo-500/[0.04]',
};

const ACCENT_LABEL_TEXT: Record<SignalAccent, string> = {
  amber: 'text-amber-600 dark:text-amber-400',
  cyan: 'text-cyan-600 dark:text-cyan-400',
  purple: 'text-purple-600 dark:text-purple-400',
  blue: 'text-blue-600 dark:text-blue-400',
  emerald: 'text-emerald-600 dark:text-emerald-400',
  rose: 'text-rose-600 dark:text-rose-400',
  teal: 'text-teal-600 dark:text-teal-400',
  indigo: 'text-indigo-600 dark:text-indigo-400',
};

const TERM_HIGHLIGHT_BG: Record<SignalAccent, string> = {
  amber: 'bg-amber-500/15 text-amber-800 dark:text-amber-200 border border-amber-500/30',
  cyan: 'bg-cyan-500/15 text-cyan-800 dark:text-cyan-200 border border-cyan-500/30',
  purple: 'bg-purple-500/15 text-purple-800 dark:text-purple-200 border border-purple-500/30',
  blue: 'bg-blue-500/15 text-blue-800 dark:text-blue-200 border border-blue-500/30',
  emerald: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border border-emerald-500/30',
  rose: 'bg-rose-500/15 text-rose-800 dark:text-rose-200 border border-rose-500/30',
  teal: 'bg-teal-500/15 text-teal-800 dark:text-teal-200 border border-teal-500/30',
  indigo: 'bg-indigo-500/15 text-indigo-800 dark:text-indigo-200 border border-indigo-500/30',
};

export function MathTerm({
  accent,
  children,
  title,
}: {
  accent: SignalAccent;
  children: React.ReactNode;
  title?: string;
}) {
  return (
    <span
      title={title}
      className={`inline-block rounded px-1.5 py-0.5 mx-0.5 font-semibold ${TERM_HIGHLIGHT_BG[accent]}`}
    >
      {children}
    </span>
  );
}

export interface DerivationStepProps {
  stepLabel: string;
  operationTitle: string;
  why: React.ReactNode;
  equation: React.ReactNode;
  liveNumeric?: React.ReactNode;
  showConnectorAfter?: boolean;
}

export function DerivationStepCard({
  stepLabel,
  operationTitle,
  why,
  equation,
  liveNumeric,
  showConnectorAfter = true,
}: DerivationStepProps) {
  return (
    <div className="space-y-1.5">
      <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0D1424] p-3 space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400 shrink-0">
              {stepLabel}
            </span>
            <span className="text-xs sm:text-[13px] font-semibold text-slate-900 dark:text-slate-100">
              {operationTitle}
            </span>
          </div>
        </div>

        <div className="font-serif text-[15px] sm:text-base text-slate-900 dark:text-slate-100 overflow-x-auto whitespace-nowrap py-1 px-2.5 rounded-md bg-slate-50 dark:bg-[#0A101D] border border-slate-200/80 dark:border-[#1B2436]">
          {equation}
        </div>

        {liveNumeric && (
          <div className="text-[11.5px] sm:text-xs font-mono text-slate-700 dark:text-slate-300 tabular-nums bg-slate-100/70 dark:bg-[#111827] rounded px-2.5 py-1.5 border border-slate-200/60 dark:border-[#1B2436]">
            <span className="text-slate-500 dark:text-slate-400 mr-1.5">With current values:</span>
            {liveNumeric}
          </div>
        )}

        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <strong className="font-semibold text-slate-800 dark:text-slate-200">Why this operation: </strong>
          {why}
        </p>
      </div>

      {showConnectorAfter && (
        <div className="flex justify-center" aria-hidden="true">
          <ArrowDown className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
        </div>
      )}
    </div>
  );
}

export interface StagePedagogicalShellProps {
  stage: ModulationProcessStep;
  totalStages?: number;
  accent: SignalAccent;
  highlighted: boolean;
  eyebrow: string;
  title: string;
  headerMetrics?: React.ReactNode;
  purpose: React.ReactNode;
  startingPoint: React.ReactNode;
  physicalInterpretation: React.ReactNode;
  connectionNext: React.ReactNode;
  alertBanner?: React.ReactNode;
  extraControls?: React.ReactNode;
  derivation: React.ReactNode;
  visuals: React.ReactNode;
  showInlineNav?: boolean;
  onPrev?: () => void;
  onNext?: () => void;
}

export function StagePedagogicalShell({
  stage,
  totalStages = 8,
  accent,
  highlighted,
  eyebrow,
  title,
  headerMetrics,
  purpose,
  startingPoint,
  physicalInterpretation,
  connectionNext,
  alertBanner,
  extraControls,
  derivation,
  visuals,
  showInlineNav = false,
  onPrev,
  onNext,
}: StagePedagogicalShellProps) {
  return (
    <section
      aria-label={`Stage ${stage}: ${title}`}
      className={`space-y-4 rounded-xl border p-4 sm:p-5 transition-colors ${
        highlighted
          ? ACCENT_CARD_BORDER[accent]
          : 'border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#101726]'
      }`}
    >
      {/* Stage Heading */}
      <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-200/80 dark:border-[#1E293B]">
        <div className="min-w-0 space-y-0.5">
          <div className={`text-xs font-mono font-semibold ${ACCENT_LABEL_TEXT[accent]}`}>
            {eyebrow}
          </div>
          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
            {title}
          </h3>
        </div>
        {headerMetrics && (
          <div className="text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums">
            {headerMetrics}
          </div>
        )}
      </div>

      {/* Purpose & Starting Point Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50/90 dark:bg-[#0D1424] p-3 space-y-1">
          <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Purpose of This Stage
          </div>
          <p className="text-xs sm:text-[13px] text-slate-700 dark:text-slate-200 leading-relaxed">
            {purpose}
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50/90 dark:bg-[#0D1424] p-3 space-y-1">
          <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Starting Point (From Previous Stage)
          </div>
          <div className="text-xs sm:text-[13px] text-slate-700 dark:text-slate-200 leading-relaxed">
            {startingPoint}
          </div>
        </div>
      </div>

      {extraControls}
      {alertBanner}

      {/* Step-by-Step Mathematical Derivation */}
      <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50/60 dark:bg-[#0B1220] p-3 sm:p-3.5 space-y-2.5">
        <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Continuous Mathematical Derivation
        </div>
        {derivation}
      </div>

      {/* Physical Interpretation */}
      <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50/90 dark:bg-[#0D1424] p-3 space-y-1">
        <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Physical Waveform &amp; Spectrum Interpretation
        </div>
        <div className="text-xs sm:text-[13px] text-slate-700 dark:text-slate-200 leading-relaxed">
          {physicalInterpretation}
        </div>
      </div>

      {/* Live DSP Visualization */}
      <div className="space-y-2">
        <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Live Signal Visualization
        </div>
        {visuals}
      </div>

      {/* Connection to Next Stage */}
      <div className="rounded-lg border border-blue-500/25 bg-blue-500/[0.05] p-3 flex items-start gap-2.5">
        <Link2 className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
        <div className="text-xs sm:text-[13px] text-slate-700 dark:text-slate-200 leading-relaxed">
          <strong className="font-semibold text-blue-700 dark:text-blue-300">
            {stage < totalStages ? `Connection to Stage ${stage + 1}: ` : 'End-to-End Pipeline Takeaway: '}
          </strong>
          {connectionNext}
        </div>
      </div>

      {/* Inline Stepper Navigation */}
      {showInlineNav && (onPrev || onNext) && (
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/80 dark:border-[#1E293B]">
          <button
            type="button"
            disabled={stage === 1}
            onClick={onPrev}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#243044] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#161F33] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Previous Stage</span>
          </button>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            Stage {stage} of {totalStages}
          </span>
          <button
            type="button"
            disabled={stage === totalStages}
            onClick={onNext}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <span>{stage === totalStages ? 'Pipeline Complete' : `Next: Stage ${stage + 1}`}</span>
            {stage < totalStages && <ArrowRight className="h-3.5 w-3.5" />}
          </button>
        </div>
      )}
    </section>
  );
}
