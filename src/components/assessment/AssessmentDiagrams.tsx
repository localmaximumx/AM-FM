import React from 'react';
import { ArrowUpRight, Radio, SlidersHorizontal } from 'lucide-react';
import { useSimulation } from '../../hooks/useSimulation';
import { ChannelPresetId } from '../../types/simulation';

/**
 * Technical SVG illustration comparing Ethiopian highland MF AM groundwave diffraction
 * against VHF FM line-of-sight shadowing & ridge-top relay siting, alongside an urban basin view.
 */
export function TerrainPropagationDiagram({
  scenario,
}: {
  scenario: 'rural' | 'urban';
}) {
  if (scenario === 'rural') {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50/70 dark:bg-[#0B1220] p-3.5 sm:p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2.5">
          <h4 className="text-xs sm:text-[13px] font-semibold text-slate-800 dark:text-slate-100">
            Conceptual Propagation Profile: Ethiopian Highland Terrain (Illustrative)
          </h4>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Not to scale · Not a site-specific ITU-R field survey
          </span>
        </div>

        <svg
          viewBox="0 0 760 220"
          className="w-full h-auto block"
          role="img"
          aria-label="Conceptual comparison of MF AM groundwave diffraction and VHF FM line-of-sight propagation over highland ridges and valleys"
        >
          {/* Background grid */}
          <defs>
            <linearGradient id="ruralSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0F172A" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#0F172A" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id="highlandFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#334155" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#1E293B" stopOpacity="0.82" />
            </linearGradient>
          </defs>

          <rect x="0" y="0" width="760" height="220" rx="8" fill="url(#ruralSky)" />

          {/* Terrain profile: highland ridges and deep valley */}
          <path
            d="M 0 182 L 70 172 L 155 170 L 235 128 L 290 108 L 355 162 L 430 176 L 515 112 L 580 158 L 660 172 L 760 165 L 760 220 L 0 220 Z"
            fill="url(#highlandFill)"
            stroke="#475569"
            strokeWidth="1.5"
          />

          {/* Main AM/FM Transmit Tower on Left Plateau */}
          <line x1="95" y1="171" x2="95" y2="96" stroke="#F59E0B" strokeWidth="2.5" />
          <line x1="87" y1="171" x2="95" y2="112" stroke="#F59E0B" strokeWidth="1" opacity="0.6" />
          <line x1="103" y1="171" x2="95" y2="112" stroke="#F59E0B" strokeWidth="1" opacity="0.6" />
          <circle cx="95" cy="94" r="3.5" fill="#F59E0B" />
          {/* Buried AM radial ground screen hint */}
          <line x1="60" y1="176" x2="130" y2="176" stroke="#F59E0B" strokeWidth="1.5" strokeDasharray="3 3" />

          {/* AM Groundwave path curving over ridge into valley */}
          <path
            d="M 98 102 Q 210 82 290 98 Q 365 114 430 158 Q 485 112 520 100 Q 595 118 680 156"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="2.4"
            strokeDasharray="6 4"
          />

          {/* VHF FM Line-of-Sight ray from main site blocked by ridge 1 */}
          <line
            x1="98"
            y1="96"
            x2="288"
            y2="108"
            stroke="#06B6D4"
            strokeWidth="2.2"
          />
          {/* Blocked shadow zone line */}
          <line
            x1="288"
            y1="108"
            x2="430"
            y2="165"
            stroke="#EF4444"
            strokeWidth="1.6"
            strokeDasharray="3 4"
            opacity="0.85"
          />

          {/* Ridge-top FM Repeater Tower on Ridge 2 */}
          <line x1="515" y1="112" x2="515" y2="74" stroke="#06B6D4" strokeWidth="2.2" />
          <circle cx="515" cy="72" r="3.5" fill="#06B6D4" />
          {/* FM repeater LOS rays */}
          <line x1="512" y1="74" x2="420" y2="170" stroke="#06B6D4" strokeWidth="1.8" opacity="0.9" />
          <line x1="518" y1="74" x2="675" y2="164" stroke="#06B6D4" strokeWidth="1.8" opacity="0.9" />

          {/* Rural village markers */}
          <g fill="#E2E8F0">
            <rect x="412" y="168" width="10" height="7" rx="1" />
            <rect x="426" y="169" width="9" height="6" rx="1" />
            <rect x="668" y="162" width="10" height="7" rx="1" />
            <rect x="682" y="161" width="9" height="7" rx="1" />
          </g>

          {/* Annotations */}
          <text x="16" y="24" fill="#F59E0B" fontSize="11.5" fontWeight="600">
            MF AM (531–1602 kHz): Groundwave diffraction over ridges
          </text>
          <text x="16" y="39" fill="#94A3B8" fontSize="10.5">
            Range still depends on soil conductivity, frequency, power, antenna &amp; night skywave
          </text>

          <text x="410" y="24" fill="#22D3EE" fontSize="11.5" fontWeight="600">
            VHF FM (87.5–108 MHz): Line-of-Sight + Ridge Relay
          </text>
          <text x="410" y="39" fill="#94A3B8" fontSize="10.5">
            Clean audio in LOS; shadowed valleys require repeater towers
          </text>

          <text x="58" y="203" fill="#CBD5E1" fontSize="10.5" fontWeight="600">
            Main TX + Ground Radials
          </text>
          <text x="242" y="96" fill="#CBD5E1" fontSize="10">
            Highland Ridge
          </text>
          <text x="352" y="143" fill="#FCA5A5" fontSize="10" fontWeight="600">
            VHF Shadow Zone
          </text>
          <text x="385" y="196" fill="#CBD5E1" fontSize="10.5">
            Valley Settlements
          </text>
          <text x="472" y="64" fill="#22D3EE" fontSize="10.5" fontWeight="600">
            FM Relay Site
          </text>
          <text x="640" y="196" fill="#CBD5E1" fontSize="10.5">
            Distant Woreda
          </text>
        </svg>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50/70 dark:bg-[#0B1220] p-3.5 sm:p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2.5">
        <h4 className="text-xs sm:text-[13px] font-semibold text-slate-800 dark:text-slate-100">
          Conceptual Urban Basin Profile: Elevated FM vs. Urban Electrical Noise (Illustrative)
        </h4>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          Addis Ababa-style basin concept · Not a measured RF study
        </span>
      </div>

      <svg
        viewBox="0 0 760 205"
        className="w-full h-auto block"
        role="img"
        aria-label="Conceptual urban basin profile showing elevated VHF FM transmitter overlooking city buildings versus urban man-made electrical noise affecting AM"
      >
        <defs>
          <linearGradient id="urbanHill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#334155" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#1E293B" stopOpacity="0.85" />
          </linearGradient>
        </defs>

        {/* Ground & elevated urban ridge (left) sloping into dense city basin */}
        <path
          d="M 0 115 L 95 96 L 165 128 L 240 162 L 760 162 L 760 205 L 0 205 Z"
          fill="url(#urbanHill)"
          stroke="#475569"
          strokeWidth="1.5"
        />

        {/* Elevated FM Shared Tower / Ridge Site */}
        <line x1="95" y1="96" x2="95" y2="54" stroke="#06B6D4" strokeWidth="2.4" />
        <circle cx="95" cy="52" r="3.8" fill="#06B6D4" />

        {/* Urban Buildings */}
        <g fill="#475569" stroke="#64748B" strokeWidth="1">
          <rect x="255" y="122" width="32" height="40" />
          <rect x="305" y="102" width="38" height="60" />
          <rect x="362" y="114" width="34" height="48" />
          <rect x="422" y="96" width="44" height="66" />
          <rect x="488" y="118" width="36" height="44" />
          <rect x="546" y="108" width="40" height="54" />
          <rect x="612" y="124" width="38" height="38" />
          <rect x="670" y="116" width="36" height="46" />
        </g>

        {/* Elevated FM clean LOS rays across urban districts */}
        <line x1="98" y1="54" x2="271" y2="122" stroke="#06B6D4" strokeWidth="1.7" opacity="0.85" />
        <line x1="98" y1="54" x2="324" y2="102" stroke="#06B6D4" strokeWidth="1.7" opacity="0.85" />
        <line x1="98" y1="54" x2="444" y2="96" stroke="#06B6D4" strokeWidth="1.9" opacity="0.9" />
        <line x1="98" y1="54" x2="566" y2="108" stroke="#06B6D4" strokeWidth="1.7" opacity="0.85" />
        <line x1="98" y1="54" x2="688" y2="116" stroke="#06B6D4" strokeWidth="1.6" opacity="0.8" />

        {/* Multipath reflection indicator */}
        <path
          d="M 444 96 L 478 136 L 502 126"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="1.3"
          strokeDasharray="3 3"
        />

        {/* Urban Electrical Noise indicator (ignitions, power lines, SMPS) */}
        <path
          d="M 255 154 L 270 144 L 285 157 L 300 142 L 315 156 L 330 145 L 345 156"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="1.6"
        />

        {/* Annotations */}
        <text x="16" y="22" fill="#22D3EE" fontSize="11.5" fontWeight="600">
          Elevated VHF FM Site: Strong urban LOS + Limiter noise rejection
        </text>
        <text x="16" y="37" fill="#94A3B8" fontSize="10.5">
          Compact 0.5 kW site covers dense city footprint; multipath &amp; 87.5–108 MHz congestion are main constraints
        </text>

        <text x="38" y="138" fill="#CBD5E1" fontSize="10" fontWeight="600">
          Elevated Ridge /
        </text>
        <text x="38" y="150" fill="#CBD5E1" fontSize="10" fontWeight="600">
          Shared Tower
        </text>
        <text x="255" y="182" fill="#FBBF24" fontSize="10.5" fontWeight="600">
          Urban Electrical Noise Floor (Power Lines, Vehicles, SMPS) → Degrades AM Envelope
        </text>
        <text x="478" y="92" fill="#7DD3FC" fontSize="10">
          Building Multipath
        </text>
      </svg>
    </div>
  );
}

/**
 * Live bridge showing measured educational DSP simulator results alongside explicit
 * distinction from real-world RF broadcast engineering evidence.
 */
export function SimulatorEvidenceBridge({
  contextNote,
}: {
  contextNote?: string;
}) {
  const { config, simulation, loadPreset, setActiveModule } = useSimulation();
  const { amMod, fmMod, fmDemod, amMetrics, fmMetrics, channel } = simulation;

  const amBwKHz = amMod.bandwidthHz / 1000;
  const fmBwKHz = fmMod.carsonBandwidthHz / 1000;
  const isAwgnOn = config.channel.awgnEnabled;
  const activePresetLabel =
    config.channel.presetId === 'ideal'
      ? 'Experiment 1: Clean'
      : config.channel.presetId === 'moderate'
        ? 'Experiment 2: Moderate Noise'
        : config.channel.presetId === 'difficult'
          ? 'Experiment 3: Weak Signal'
          : 'Custom Lab Settings';

  const openPresetInLab = (presetId: Exclude<ChannelPresetId, 'custom'>) => {
    loadPreset(presetId);
    setActiveModule('simulation-lab');
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#111827] p-4 space-y-3.5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-medium text-blue-600 dark:text-blue-400">
            <Radio className="h-3.5 w-3.5 shrink-0" />
            <span>Live Simulator Evidence</span>
            <span aria-hidden="true" className="text-slate-400">·</span>
            <span className="text-slate-500 dark:text-slate-400">{activePresetLabel}</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
            {contextNote ??
              'Pulled directly from the active Simulation Lab DSP state (scaled educational carrier fc = 100 kHz). Use these measured signal trends alongside—never as a substitute for—real-world Ethiopian RF propagation and cost evidence.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => openPresetInLab('moderate')}
            className="rounded-lg border border-slate-200 dark:border-[#2A364F] bg-slate-50 dark:bg-[#0D1424] hover:bg-slate-100 dark:hover:bg-[#161F33] px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            Test Moderate Noise
          </button>
          <button
            type="button"
            onClick={() => openPresetInLab('difficult')}
            className="rounded-lg border border-slate-200 dark:border-[#2A364F] bg-slate-50 dark:bg-[#0D1424] hover:bg-slate-100 dark:hover:bg-[#161F33] px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            Test Weak Signal
          </button>
          <button
            type="button"
            onClick={() => setActiveModule('simulation-lab')}
            className="inline-flex items-center gap-1 rounded-lg bg-blue-600 hover:bg-blue-500 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="h-3 w-3" />
            <span>Open Lab</span>
            <ArrowUpRight className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Live Numeric Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <div className="rounded-lg border border-slate-200/80 dark:border-[#1E293B] bg-slate-50/70 dark:bg-[#0B1220] px-3 py-2">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Channel Input SNR</div>
          <div className="text-sm font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
            {isAwgnOn ? `${channel.am.actualSnrDb.toFixed(1)} dB` : 'Clean (∞)'}
          </div>
          <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
            Atten {config.channel.attenuationDb} dB
          </div>
        </div>

        <div className="rounded-lg border border-slate-200/80 dark:border-[#1E293B] bg-slate-50/70 dark:bg-[#0B1220] px-3 py-2">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">AM Output SNR</div>
          <div className="text-sm font-mono font-semibold tabular-nums text-amber-600 dark:text-amber-400 mt-0.5">
            {amMetrics.outputSnrDb.toFixed(1)} dB
          </div>
          <div className="text-[10.5px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
            NRMSE {amMetrics.nrmsePercent.toFixed(1)}%
          </div>
        </div>

        <div className="rounded-lg border border-slate-200/80 dark:border-[#1E293B] bg-slate-50/70 dark:bg-[#0B1220] px-3 py-2">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">FM Output SNR</div>
          <div className="text-sm font-mono font-semibold tabular-nums text-cyan-600 dark:text-cyan-400 mt-0.5">
            {fmMetrics.outputSnrDb.toFixed(1)} dB
          </div>
          <div className="text-[10.5px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
            NRMSE {fmMetrics.nrmsePercent.toFixed(1)}%
          </div>
        </div>

        <div className="rounded-lg border border-slate-200/80 dark:border-[#1E293B] bg-slate-50/70 dark:bg-[#0B1220] px-3 py-2">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">FM Threshold State</div>
          <div
            className={`text-sm font-semibold mt-0.5 ${
              fmDemod.theoreticalReferenceState === 'above'
                ? 'text-emerald-600 dark:text-emerald-400'
                : fmDemod.theoreticalReferenceState === 'near'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-red-600 dark:text-red-400'
            }`}
          >
            {fmDemod.theoreticalReferenceState === 'above'
              ? 'Above (~10 dB)'
              : fmDemod.theoreticalReferenceState === 'near'
                ? 'Near Threshold'
                : 'Below Threshold'}
          </div>
          <div className="text-[10.5px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
            Margin {fmDemod.thresholdMarginDb >= 0 ? '+' : ''}
            {fmDemod.thresholdMarginDb.toFixed(1)} dB
          </div>
        </div>

        <div className="rounded-lg border border-slate-200/80 dark:border-[#1E293B] bg-slate-50/70 dark:bg-[#0B1220] px-3 py-2">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">AM Mod / BW</div>
          <div className="text-sm font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
            {amBwKHz.toFixed(1)} kHz
          </div>
          <div className="text-[10.5px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
            μ = {amMod.modulationIndex.toFixed(2)} ({amMod.regime})
          </div>
        </div>

        <div className="rounded-lg border border-slate-200/80 dark:border-[#1E293B] bg-slate-50/70 dark:bg-[#0B1220] px-3 py-2">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">FM Carson BW</div>
          <div className="text-sm font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
            {fmBwKHz.toFixed(1)} kHz
          </div>
          <div className="text-[10.5px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
            β = {fmMod.beta.toFixed(2)} ({(fmBwKHz / Math.max(0.1, amBwKHz)).toFixed(1)}× AM)
          </div>
        </div>
      </div>

      {/* Explicit Simulator vs. Real-World Separation */}
      <div className="text-[11.5px] text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-[#1E293B] pt-2.5 leading-relaxed">
        <strong className="font-semibold text-slate-700 dark:text-slate-300">Scope boundary:</strong>{' '}
        The simulator uses an educational carrier (
        <span className="font-mono tabular-nums">{(config.generator.fcHz / 1000).toFixed(0)} kHz</span>) to reveal baseband-to-RF noise and threshold mechanics. Real Ethiopian broadcasting operates on ITU Region 1 MF (531–1602 kHz) and VHF Band II (87.5–108 MHz), where terrain diffraction, ground conductivity, and antenna siting dominate physical range.
      </div>
    </div>
  );
}
