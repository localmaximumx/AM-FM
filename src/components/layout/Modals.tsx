import React from 'react';
import { X } from 'lucide-react';
import { useSimulation } from '../../hooks/useSimulation';
import { StatusBadge } from '../common/UIPrimitives';

export function ResetSimulationModal() {
  const { resetModalOpen, setResetModalOpen, resetAll } = useSimulation();
  if (!resetModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reset-dialog-title"
        className="w-full max-w-md rounded-xl border border-slate-200 dark:border-[#243044] bg-white dark:bg-[#111827] p-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 mb-2">
          <h2
            id="reset-dialog-title"
            className="text-base font-semibold text-slate-900 dark:text-slate-100"
          >
            Reset simulation?
          </h2>
          <button
            type="button"
            onClick={() => setResetModalOpen(false)}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5 rounded"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 mb-5">
          All generator, modulation and channel parameters return to their default values. Recorded
          experiment results are kept.
        </p>

        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setResetModalOpen(false)}
            className="rounded-lg border border-slate-200 dark:border-[#2A364F] bg-slate-100 dark:bg-[#161F33] px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#1E293B] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              resetAll();
              setResetModalOpen(false);
            }}
            className="rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] px-3.5 py-1.5 text-xs font-medium text-white cursor-pointer"
          >
            Reset all
          </button>
        </div>
      </div>
    </div>
  );
}

export function HelpGuideModal() {
  const { helpModalOpen, setHelpModalOpen } = useSimulation();
  if (!helpModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-dialog-title"
        className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-xl border border-slate-200 dark:border-[#243044] bg-white dark:bg-[#111827] p-6 shadow-2xl space-y-4"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-blue-500">
              ECE COMMUNICATION SYSTEMS GUIDE
            </div>
            <h2
              id="help-dialog-title"
              className="text-lg font-semibold text-slate-900 dark:text-slate-100 mt-0.5"
            >
              AM/FM LAB — Signal Processing Pipeline
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setHelpModalOpen(false)}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-1 rounded"
            aria-label="Close help"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0C1322] p-3.5 space-y-1.5">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              1. Discrete-Time Grid & Signals
            </div>
            <p>
              Time vector <code className="font-mono text-violet-600 dark:text-violet-400">t[n] = n / fs</code> (default{' '}
              <code className="font-mono">fs = 1.00 MHz</code>,{' '}
              <code className="font-mono">N = 8192</code>). Message tones (3–5 kHz) and carrier (100
              kHz) are educational baseband/IF test frequencies rather than ITU MW/VHF allocations.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0C1322] p-3.5 space-y-1.5">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              2. AM Modulation & Envelope Detector
            </div>
            <p>
              <code className="font-mono text-amber-600 dark:text-amber-400">sAM(t) = Ac[1 + μ·mnorm(t)]cos(2πfc t)</code>.
              Receiver rectifies <code className="font-mono">r(t)</code>, tracks peaks with RC time
              constant <code className="font-mono">τ</code>, smooths carrier ripple, and removes DC.
              Setting <code className="font-mono">μ &gt; 1</code> reveals envelope folding distortion.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0C1322] p-3.5 space-y-1.5">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              3. FM Modulation & Discriminator
            </div>
            <p>
              Phase integrated numerically:{' '}
              <code className="font-mono text-emerald-600 dark:text-emerald-400">φ(t) = 2πkf ∫ m(τ)dτ</code>. Receiver
              applies an IF bandpass filter, amplitude limiter, Hilbert analytic phase unwrapping,
              numerical differentiation, and audio LPF.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0C1322] p-3.5 space-y-1.5">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              4. AWGN Channel & Metrics
            </div>
            <p>
              Box-Muller Gaussian noise scaled to target SNR (0–40 dB) with deterministic seed.
              Metrics (MSE, RMSE, NRMSE, Output SNR) compare the actual demodulated output against{' '}
              <code className="font-mono">m(t)</code>.
            </p>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={() => setHelpModalOpen(false)}
            className="rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] px-4 py-1.5 text-xs font-medium text-white cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export function PresetDetailsModal() {
  const { detailPreset, setDetailPreset, loadPreset } = useSimulation();
  if (!detailPreset) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-[#243044] bg-white dark:bg-[#111827] p-5 shadow-2xl space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
                {detailPreset.experimentLabel}
              </span>
              <StatusBadge tone={detailPreset.badgeTone} label={detailPreset.badgeText} />
            </div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {detailPreset.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setDetailPreset(null)}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-1 rounded"
            aria-label="Close preset details"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0C1322] p-3 space-y-1.5 text-xs font-mono">
          <div className="flex justify-between">
            <span className="text-slate-500">Channel</span>
            <span className="text-slate-900 dark:text-slate-100">{detailPreset.channelSummary}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">AWGN</span>
            <span className="text-slate-900 dark:text-slate-100">{detailPreset.awgnLabel}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Attenuation</span>
            <span className="text-slate-900 dark:text-slate-100">{detailPreset.attenuationLabel}</span>
          </div>
        </div>

        <ul className="space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300 list-disc pl-4">
          {detailPreset.detailsBody.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => setDetailPreset(null)}
            className="rounded-lg border border-slate-200 dark:border-[#2A364F] bg-slate-100 dark:bg-[#161F33] px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#1E293B] cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              loadPreset(detailPreset.id);
              setDetailPreset(null);
            }}
            className="rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] px-3.5 py-1.5 text-xs font-medium text-white cursor-pointer"
          >
            Load preset
          </button>
        </div>
      </div>
    </div>
  );
}
