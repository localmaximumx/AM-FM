import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  HelpCircle,
  Lightbulb,
  XCircle,
} from 'lucide-react';

/**
 * Renders clean display-style mathematical equations without external math libraries.
 * Horizontally scrollable on narrow mobile screens so equations never clip or wrap awkwardly.
 */
export function MathBlock({
  children,
  caption,
  label,
}: {
  children: React.ReactNode;
  caption?: string;
  label?: string;
}) {
  return (
    <div className="my-3.5 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0D1424] px-3 py-3 sm:px-4 sm:py-3.5">
      <div className="flex items-center justify-between gap-3 sm:gap-4 overflow-x-auto pb-0.5">
        <div className="font-serif text-[14.5px] sm:text-[17px] leading-relaxed tracking-wide text-slate-900 dark:text-slate-100 whitespace-nowrap">
          {children}
        </div>
        {label && (
          <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 shrink-0">
            ({label})
          </span>
        )}
      </div>
      {caption && (
        <p className="mt-2 pt-2 border-t border-slate-200/80 dark:border-[#1B2538] text-[11.5px] text-slate-500 dark:text-slate-400 leading-relaxed">
          {caption}
        </p>
      )}
    </div>
  );
}

/** Stacked fraction component for crisp textbook equations */
export function Frac({
  num,
  den,
}: {
  num: React.ReactNode;
  den: React.ReactNode;
}) {
  return (
    <span className="inline-flex flex-col items-center align-middle mx-1 leading-tight text-[0.88em]">
      <span className="px-1 pb-0.5 border-b border-current">{num}</span>
      <span className="px-1 pt-0.5">{den}</span>
    </span>
  );
}

/** Integral sign with lower and upper limits */
export function Integral({
  lower = '0',
  upper = 't',
}: {
  lower?: React.ReactNode;
  upper?: React.ReactNode;
}) {
  return (
    <span className="inline-flex items-center align-middle mx-0.5">
      <span className="text-[1.45em] leading-none font-normal">∫</span>
      <span className="inline-flex flex-col justify-between text-[0.65em] leading-none -ml-0.5 mr-0.5 h-6">
        <span>{upper}</span>
        <span>{lower}</span>
      </span>
    </span>
  );
}

/** Inline math typography helper */
export function M({ children }: { children: React.ReactNode }) {
  return (
    <span className="font-serif italic text-slate-900 dark:text-slate-100 px-0.5">
      {children}
    </span>
  );
}

/** Part banner heading */
export function PartBanner({
  partNumber,
  title,
  subtitle,
  id,
}: {
  partNumber: string;
  title: string;
  subtitle: string;
  id: string;
}) {
  return (
    <div
      id={id}
      className="scroll-mt-24 pt-6 pb-2 border-b-2 border-blue-500/30 dark:border-blue-500/30"
    >
      <div className="text-[11px] font-mono font-semibold uppercase tracking-widest text-blue-600 dark:text-blue-400">
        {partNumber}
      </div>
      <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
        {title}
      </h2>
      <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
        {subtitle}
      </p>
    </div>
  );
}

/** Stage section wrapper */
export function StageSection({
  id,
  stageNum,
  title,
  children,
}: {
  id: string;
  stageNum: number;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-24 space-y-3.5 py-5 border-b border-slate-200/80 dark:border-[#1B2436]"
    >
      <div className="flex items-baseline gap-2.5">
        <span className="inline-flex items-center justify-center rounded-md bg-blue-500/10 border border-blue-500/25 px-2 py-0.5 text-[11px] font-mono font-semibold text-blue-600 dark:text-blue-400 shrink-0">
          Stage {stageNum}
        </span>
        <h3 className="text-base sm:text-[17px] font-bold text-slate-900 dark:text-slate-100 leading-snug">
          {title}
        </h3>
      </div>
      <div className="space-y-3 text-[13.5px] leading-relaxed text-slate-700 dark:text-slate-300">
        {children}
      </div>
    </section>
  );
}

/** Expandable mathematical derivation block */
export function ExpandableDerivation({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="my-3 rounded-xl border border-slate-200 dark:border-[#243044] bg-white dark:bg-[#111827] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-2 px-3.5 sm:px-4 py-3 sm:py-2.5 text-left text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#151F33] transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-2">
          <BookOpen className="h-3.5 w-3.5 text-blue-500 shrink-0" />
          <span>{title}</span>
        </span>
        {open ? (
          <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" />
        ) : (
          <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
        )}
      </button>
      {open && (
        <div className="px-4 pb-4 pt-2 border-t border-slate-100 dark:border-[#1E293B] space-y-2.5 text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
          {children}
        </div>
      )}
    </div>
  );
}

/** Callout connecting theory to exact simulator code implementation */
export function SimulatorBridge({
  title = 'Inside This Simulator',
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="my-3 rounded-xl border border-cyan-500/25 bg-cyan-500/5 px-4 py-3 space-y-1.5">
      <div className="flex items-center gap-2 text-xs font-semibold text-cyan-700 dark:text-cyan-300">
        <Cpu className="h-3.5 w-3.5 shrink-0" />
        <span>{title}</span>
      </div>
      <div className="text-xs sm:text-[12.5px] leading-relaxed text-slate-600 dark:text-slate-300 space-y-1.5">
        {children}
      </div>
    </div>
  );
}

/** Worked numerical example box */
export function WorkedExample({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="my-3 rounded-xl border border-amber-500/25 bg-amber-500/5 px-4 py-3 space-y-1.5">
      <div className="flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
        <Lightbulb className="h-3.5 w-3.5 shrink-0" />
        <span>{title}</span>
      </div>
      <div className="text-xs sm:text-[12.5px] leading-relaxed text-slate-700 dark:text-slate-300 space-y-1.5">
        {children}
      </div>
    </div>
  );
}

/** Symbol definition compact grid */
export function SymbolList({
  items,
}: {
  items: { symbol: React.ReactNode; meaning: string; unit?: string }[];
}) {
  return (
    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 my-2.5 text-xs bg-slate-50/80 dark:bg-[#0D1424]/70 rounded-lg border border-slate-200/80 dark:border-[#1E293B] px-3 sm:px-3.5 py-2.5">
      {items.map((item, idx) => (
        <div key={idx} className="flex items-baseline gap-2 min-w-0">
          <dt className="font-serif italic font-semibold text-slate-900 dark:text-slate-100 shrink-0 min-w-[2.75rem] sm:min-w-[3.2rem]">
            {item.symbol}
          </dt>
          <dd className="text-slate-600 dark:text-slate-300 leading-snug break-words min-w-0">
            {item.meaning}
            {item.unit && (
              <span className="font-mono text-[11px] text-slate-400 ml-1">[{item.unit}]</span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Short interactive multiple-choice Knowledge Check for teaching reinforcement */
export function KnowledgeCheck({
  question,
  options,
  correctIndex,
  explanation,
}: {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const answered = selected !== null;
  const isCorrect = selected === correctIndex;

  return (
    <div className="my-4 rounded-xl border border-slate-200 dark:border-[#243044] bg-white dark:bg-[#111827] p-4 space-y-3">
      <div className="flex items-start gap-2">
        <HelpCircle className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" />
        <div className="text-xs sm:text-[13px] font-semibold text-slate-900 dark:text-slate-100">
          <span className="text-[10px] font-mono uppercase tracking-wider text-blue-600 dark:text-blue-400 mr-2">
            Check Understanding
          </span>
          {question}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {options.map((opt, idx) => {
          const isThisSelected = selected === idx;
          const isThisCorrect = idx === correctIndex;
          let cls =
            'border-slate-200 dark:border-[#243044] bg-slate-50 dark:bg-[#0D1424] text-slate-700 dark:text-slate-300 hover:border-blue-500/60';
          if (answered) {
            if (isThisCorrect) {
              cls =
                'border-emerald-500/60 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-medium';
            } else if (isThisSelected) {
              cls =
                'border-red-500/60 bg-red-500/10 text-red-700 dark:text-red-300';
            } else {
              cls =
                'border-slate-200/70 dark:border-[#1E293B] bg-slate-50/50 dark:bg-[#0B111E] text-slate-400';
            }
          }
          return (
            <button
              key={idx}
              type="button"
              onClick={() => setSelected(idx)}
              className={`rounded-lg border px-3 py-2.5 min-h-[44px] text-left text-xs transition-colors cursor-pointer ${cls}`}
            >
              <span className="font-mono font-semibold mr-1.5">
                {String.fromCharCode(65 + idx)}.
              </span>
              {opt}
            </button>
          );
        })}
      </div>

      {answered && (
        <div
          className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs leading-relaxed ${
            isCorrect
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
              : 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200'
          }`}
        >
          {isCorrect ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
          ) : (
            <XCircle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
          )}
          <div>
            <strong>{isCorrect ? 'Correct. ' : 'Not quite. '}</strong>
            {explanation}
          </div>
        </div>
      )}
    </div>
  );
}
