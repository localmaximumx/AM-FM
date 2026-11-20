import React from 'react';
import { Info } from 'lucide-react';
import { useSimulation } from '../../hooks/useSimulation';
import { EXPERIMENT_PRESETS } from '../../simulation/presets';
import { PanelCard, StatusBadge } from './UIPrimitives';

export function ExperimentPresetsSection({
  subtitle = 'Load a preset to configure generator, channel and receiver.',
}: {
  subtitle?: string;
}) {
  const { config, loadPreset, setDetailPreset } = useSimulation();

  return (
    <PanelCard className="p-5">
      <div className="mb-4">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Experiment presets
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {EXPERIMENT_PRESETS.map((preset) => {
          const isActive = config.channel.presetId === preset.id;
          return (
            <div
              key={preset.id}
              className={`rounded-xl border p-4 flex flex-col justify-between transition-colors ${
                isActive
                  ? 'border-blue-500/60 bg-blue-500/5 dark:bg-[#131F36]'
                  : 'border-slate-200 dark:border-[#1E293B] bg-slate-50/70 dark:bg-[#0D1424]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-slate-500">
                    {preset.experimentLabel}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {isActive && <StatusBadge tone="info" label="Active" />}
                    <StatusBadge tone={preset.badgeTone} label={preset.badgeText} />
                  </div>
                </div>

                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">
                  {preset.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-3">
                  {preset.description}
                </p>

                <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#090F1C] px-3 py-2 space-y-1 text-[11px] font-mono mb-3">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Channel</span>
                    <span className="text-slate-800 dark:text-slate-200 text-right">
                      {preset.channelSummary}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">AWGN</span>
                    <span className="text-slate-800 dark:text-slate-200 text-right">
                      {preset.awgnLabel}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Attenuation</span>
                    <span className="text-slate-800 dark:text-slate-200 text-right">
                      {preset.attenuationLabel}
                    </span>
                  </div>
                </div>

                <div className="rounded-lg border border-blue-500/20 bg-blue-500/5 px-3 py-2 flex items-start gap-2 mb-4">
                  <Info className="h-3.5 w-3.5 text-blue-400 shrink-0 mt-0.5" />
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    {preset.engineeringNote}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => loadPreset(preset.id)}
                  className="rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] px-3.5 py-1.5 text-xs font-medium text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  Load preset
                </button>
                <button
                  type="button"
                  onClick={() => setDetailPreset(preset)}
                  className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors cursor-pointer"
                >
                  Details
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </PanelCard>
  );
}
