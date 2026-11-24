import React from 'react';
import { X } from 'lucide-react';
import { useSimulation } from '../../hooks/useSimulation';
import { StatusBadge } from '../common/UIPrimitives';

export function ResetSimulationModal() {
  const { resetModalOpen, setResetModalOpen, resetAll } = useSimulation();
  if (!resetModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs"
      onClick={() => setResetModalOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reset-dialog-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl border border-slate-200 dark:border-[#243044] bg-white dark:bg-[#111827] p-4 sm:p-5 shadow-2xl"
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
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-1.5 -m-1 rounded-lg cursor-pointer"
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
            className="rounded-lg border border-slate-200 dark:border-[#2A364F] bg-slate-100 dark:bg-[#161F33] px-4 py-2 sm:py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#1E293B] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              resetAll();
              setResetModalOpen(false);
            }}
            className="rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] px-4 py-2 sm:py-1.5 text-xs font-medium text-white cursor-pointer"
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs"
      onClick={() => setHelpModalOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-dialog-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-xl border border-slate-200 dark:border-[#243044] bg-white dark:bg-[#111827] p-4 sm:p-6 shadow-2xl space-y-4"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[11px] font-mono uppercase tracking-wider text-blue-500">
              ECE COMMUNICATION SYSTEMS GUIDE
            </div>
            <h2
              id="help-dialog-title"
              className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100 mt-0.5"
            >
              AM/FM LAB — Signal Processing Pipeline
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setHelpModalOpen(false)}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-1.5 -m-1 rounded-lg shrink-0 cursor-pointer"
            aria-label="Close help"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0C1322] p-3.5 space-y-1.5">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              1. Signal Source &amp; Message Band
            </div>
            <p>
              Choose a 3–5 kHz generated waveform or record your own voice. Sampling rates and
              carrier scaling are configured automatically for accurate, alias-free baseband and
              passband waveforms.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0C1322] p-3.5 space-y-1.5">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              2. AM Modulation &amp; Envelope Detector
            </div>
            <p>
              Varies carrier amplitude using modulation index <code className="font-mono">μ</code>.
              The receiver rectifies and smooths the envelope to recover the message. Setting{' '}
              <code className="font-mono">μ &gt; 1</code> demonstrates overmodulation distortion.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0C1322] p-3.5 space-y-1.5">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              3. FM Modulation &amp; Discriminator
            </div>
            <p>
              Encodes the message in instantaneous frequency shifts (<code className="font-mono">Δf</code>).
              The receiver filters, amplitude-limits, and discriminates frequency changes to recover
              cleaner audio above the FM threshold.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0C1322] p-3.5 space-y-1.5">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              4. Channel Presets &amp; Verification
            </div>
            <p>
              Compare Clean Channel, Moderate Noise, and Weak Signal conditions directly in the
              Simulation Lab, then expand <strong>Performance Analysis &amp; Verification</strong>{' '}
              for AM vs. FM sweep curves and live hand-calculation checks.
            </p>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={() => setHelpModalOpen(false)}
            className="rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] px-4 py-2 sm:py-1.5 text-xs font-medium text-white cursor-pointer"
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs"
      onClick={() => setDetailPreset(null)}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border border-slate-200 dark:border-[#243044] bg-white dark:bg-[#111827] p-4 sm:p-5 shadow-2xl space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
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
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-1.5 -m-1 rounded-lg shrink-0 cursor-pointer"
            aria-label="Close preset details"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0C1322] p-3 space-y-1.5 text-xs font-mono">
          <div className="flex justify-between gap-2">
            <span className="text-slate-500 shrink-0">Channel</span>
            <span className="text-slate-900 dark:text-slate-100 text-right">{detailPreset.channelSummary}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500 shrink-0">AWGN</span>
            <span className="text-slate-900 dark:text-slate-100 text-right">{detailPreset.awgnLabel}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500 shrink-0">Attenuation</span>
            <span className="text-slate-900 dark:text-slate-100 text-right">{detailPreset.attenuationLabel}</span>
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
            className="rounded-lg border border-slate-200 dark:border-[#2A364F] bg-slate-100 dark:bg-[#161F33] px-4 py-2 sm:py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#1E293B] cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              loadPreset(detailPreset.id);
              setDetailPreset(null);
            }}
            className="rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] px-4 py-2 sm:py-1.5 text-xs font-medium text-white cursor-pointer"
          >
            Load preset
          </button>
        </div>
      </div>
    </div>
  );
}
