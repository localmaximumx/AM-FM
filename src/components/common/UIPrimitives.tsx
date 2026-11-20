import React, { useState } from 'react';
import { Info } from 'lucide-react';

export type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const BADGE_STYLES: Record<BadgeTone, { pill: string; dot: string }> = {
  success: {
    pill: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400',
    dot: 'bg-emerald-500 dark:bg-emerald-400',
  },
  warning: {
    pill: 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-400',
    dot: 'bg-amber-500 dark:bg-amber-400',
  },
  danger: {
    pill: 'bg-red-500/10 border-red-500/30 text-red-700 dark:text-red-400',
    dot: 'bg-red-500 dark:bg-red-400',
  },
  info: {
    pill: 'bg-blue-500/10 border-blue-500/30 text-blue-700 dark:text-blue-400',
    dot: 'bg-blue-500 dark:bg-blue-400',
  },
  neutral: {
    pill: 'bg-slate-500/10 border-slate-500/30 text-slate-600 dark:text-slate-300',
    dot: 'bg-slate-400',
  },
};

export function StatusBadge({
  tone = 'neutral',
  label,
  className = '',
  onClick,
}: {
  tone?: BadgeTone;
  label: string;
  className?: string;
  onClick?: () => void;
}) {
  const styles = BADGE_STYLES[tone];
  const Comp = onClick ? 'button' : 'span';
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${styles.pill} ${
        onClick ? 'cursor-pointer hover:brightness-110' : ''
      } ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${styles.dot}`} />
      <span>{label}</span>
    </Comp>
  );
}

export function PanelCard({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#111827] ${className}`}
    >
      {children}
    </div>
  );
}

export type DotColor = 'purple' | 'blue' | 'amber' | 'emerald' | 'red' | 'cyan' | 'slate';

const DOT_COLORS: Record<DotColor, string> = {
  purple: 'bg-violet-400',
  blue: 'bg-blue-400',
  amber: 'bg-amber-400',
  emerald: 'bg-emerald-400',
  red: 'bg-red-400',
  cyan: 'bg-cyan-400',
  slate: 'bg-slate-400',
};

export function MetricCard({
  dotColor = 'blue',
  label,
  value,
  unit,
  helper,
  valueClassName = '',
}: {
  dotColor?: DotColor;
  label: string;
  value: string;
  unit?: string;
  helper?: string;
  valueClassName?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#111827] px-4 py-3.5 flex flex-col justify-between">
      <div className="flex items-center gap-1.5 mb-2">
        <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${DOT_COLORS[dotColor]}`} />
        <span className="text-[10px] font-semibold tracking-wider uppercase text-slate-500 dark:text-slate-400 truncate">
          {label}
        </span>
      </div>
      <div className="flex items-baseline gap-1.5 mb-1">
        <span
          className={`text-2xl font-semibold tracking-tight font-mono tabular-nums text-slate-900 dark:text-slate-100 ${valueClassName}`}
        >
          {value}
        </span>
        {unit && (
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">{unit}</span>
        )}
      </div>
      {helper && (
        <p className="text-[11px] text-slate-500 dark:text-slate-500 leading-snug truncate">
          {helper}
        </p>
      )}
    </div>
  );
}

export function EquationBanner({
  kicker,
  kickerColor = 'text-violet-600 dark:text-violet-400',
  formula,
  substituted,
}: {
  kicker: string;
  kickerColor?: string;
  formula: string;
  substituted: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#111827] px-4 py-3.5">
      <div className={`text-[10px] font-semibold tracking-wider uppercase mb-1.5 ${kickerColor}`}>
        {kicker}
      </div>
      <div className="font-mono text-sm sm:text-[15px] font-medium text-slate-900 dark:text-slate-100 mb-1 overflow-x-auto whitespace-nowrap">
        {formula}
      </div>
      <div className="font-mono text-xs text-slate-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap">
        {substituted}
      </div>
    </div>
  );
}

export function InfoTooltip({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={title}
        className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-full p-0.5"
      >
        <Info className="w-3.5 h-3.5" />
      </button>
      {open && (
        <div className="absolute left-0 top-6 z-40 w-60 rounded-lg border border-slate-200 dark:border-[#2A364F] bg-white dark:bg-[#0D1424] p-3 shadow-xl text-left">
          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-1">
            {title}
          </div>
          <div className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
            {description}
          </div>
        </div>
      )}
    </div>
  );
}

export function SliderControl({
  label,
  valueDisplay,
  value,
  min,
  max,
  step,
  minLabel,
  maxLabel,
  accentColor = '#3B82F6',
  tooltipTitle,
  tooltipDesc,
  onChange,
}: {
  label: string;
  valueDisplay: string;
  value: number;
  min: number;
  max: number;
  step: number;
  minLabel: string;
  maxLabel: string;
  accentColor?: string;
  tooltipTitle?: string;
  tooltipDesc?: string;
  onChange: (val: number) => void;
}) {
  const pct = max > min ? Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100)) : 0;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <label className="text-xs font-medium text-slate-700 dark:text-slate-300">{label}</label>
          {tooltipTitle && tooltipDesc && (
            <InfoTooltip title={tooltipTitle} description={tooltipDesc} />
          )}
        </div>
        <span className="text-xs font-mono font-medium tabular-nums text-slate-900 dark:text-slate-100">
          {valueDisplay}
        </span>
      </div>
      <input
        type="range"
        className="lab-slider"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        style={
          {
            '--slider-accent': accentColor,
            background: `linear-gradient(to right, ${accentColor} 0%, ${accentColor} ${pct}%, rgba(148,163,184,0.25) ${pct}%, rgba(148,163,184,0.25) 100%)`,
          } as React.CSSProperties
        }
      />
      <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
        <span>{minLabel}</span>
        <span>{maxLabel}</span>
      </div>
    </div>
  );
}

export function NumericField({
  label,
  value,
  unit,
  min,
  max,
  step = 1,
  readOnly = false,
  onChange,
}: {
  label: string;
  value: number | string;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  readOnly?: boolean;
  onChange?: (val: number) => void;
}) {
  return (
    <div className="space-y-1">
      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 truncate">
        {label}
      </label>
      <div className="relative flex items-center rounded-lg border border-slate-300 dark:border-[#243044] bg-slate-50 dark:bg-[#090E1A] px-2.5 py-1.5 focus-within:border-blue-500">
        <input
          type="number"
          value={value}
          min={min}
          max={max}
          step={step}
          readOnly={readOnly}
          onChange={(e) => {
            if (!onChange) return;
            const parsed = parseFloat(e.target.value);
            if (!Number.isNaN(parsed)) {
              onChange(parsed);
            }
          }}
          className="w-full bg-transparent text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
        {unit && (
          <span className="ml-1.5 text-[11px] font-mono text-slate-500 shrink-0">{unit}</span>
        )}
      </div>
    </div>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className = '',
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (val: T) => void;
  className?: string;
}) {
  return (
    <div
      className={`grid rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-100 dark:bg-[#090E1A] p-0.5 ${className}`}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              active
                ? 'bg-[#3B82F6] text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
