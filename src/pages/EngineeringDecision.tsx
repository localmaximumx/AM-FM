import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  ChevronDown,
  ChevronUp,
  Info,
  RotateCcw,
} from 'lucide-react';
import { useSimulation } from '../hooks/useSimulation';
import { TCOChart } from '../components/charts/TCOChart';
import { HelpTooltip, PanelCard, StatusBadge } from '../components/common/UIPrimitives';
import { DECISION_CRITERIA_METADATA } from '../simulation/tco';
import {
  DecisionEvaluationResult,
  DecisionWeightConfig,
  DecisionWinner,
  TCOAssumptions,
  TCOColumnAssumption,
} from '../types/simulation';

interface TCORowSpec {
  key: keyof TCOColumnAssumption;
  label: string;
  unit: string;
  step: number;
  category: 'infra' | 'receivers';
}

const TCO_INPUT_ROWS: TCORowSpec[] = [
  { key: 'sites', label: 'Transmitter sites (illustrative)', unit: 'count', step: 1, category: 'infra' },
  { key: 'equipmentKUsd', label: 'RF transmitter equipment', unit: 'k USD / site', step: 5, category: 'infra' },
  { key: 'mastSiteKUsd', label: 'Mast, antenna & site works', unit: 'k USD / site', step: 5, category: 'infra' },
  { key: 'installationKUsd', label: 'Installation & commissioning', unit: 'k USD / site', step: 5, category: 'infra' },
  { key: 'powerKw', label: 'Transmitter power draw', unit: 'kW / site', step: 0.5, category: 'infra' },
  { key: 'hoursPerDay', label: 'Operating hours', unit: 'h / day', step: 1, category: 'infra' },
  { key: 'electricityUsdPerKwh', label: 'Electricity tariff', unit: 'USD / kWh', step: 0.01, category: 'infra' },
  { key: 'maintenancePctPerYr', label: 'Annual maintenance', unit: '% CAPEX / yr', step: 0.5, category: 'infra' },
  { key: 'licenceKUsdPerYr', label: 'Licence & spectrum fee', unit: 'k USD / yr / site', step: 0.5, category: 'infra' },
  { key: 'staffKUsdPerYr', label: 'Operational staffing', unit: 'k USD / yr / site', step: 1, category: 'infra' },
  { key: 'receiverCostUsd', label: 'Consumer receiver unit cost', unit: 'USD / unit (illustrative)', step: 1, category: 'receivers' },
  { key: 'estimatedReceivers', label: 'Estimated receiver population', unit: 'units (editable estimate)', step: 500, category: 'receivers' },
];

function getTopWeightedCriteria(weights: DecisionWeightConfig): string {
  const entries: { label: string; weight: number }[] = [
    { label: 'Coverage & Terrain', weight: weights.coverageWeight },
    { label: '5-Yr Total Cost', weight: weights.tcoWeight },
    { label: 'Audio Fidelity', weight: weights.audioQualityWeight },
    { label: 'Implementation Simplicity', weight: weights.implSimplicityWeight },
    { label: 'Maintenance Simplicity', weight: weights.maintSimplicityWeight },
  ]
    .filter((e) => e.weight > 0)
    .sort((a, b) => b.weight - a.weight);

  if (entries.length === 0) return 'no active criteria';
  if (entries.length === 1) return entries[0].label;
  return `${entries[0].label} and ${entries[1].label}`;
}

function buildScenarioVerdict(
  scenarioName: string,
  winner: DecisionWinner,
  amScore: number,
  fmScore: number,
  evaluation: DecisionEvaluationResult
): {
  title: string;
  body: string;
  badgeLabel: string;
  badgeTone: 'success' | 'warning' | 'info' | 'neutral';
  borderClass: string;
  titleClass: string;
  iconClass: string;
} {
  if (!evaluation.isValidWeights || winner === 'NONE') {
    return {
      title: `${scenarioName}: No Recommendation (Total Weight = 0%)`,
      body: 'All decision criteria currently have 0% weight. Assign at least one positive weight above to calculate weighted scores and generate a technology recommendation.',
      badgeLabel: 'Weights Required',
      badgeTone: 'warning',
      borderClass: 'border-amber-500/30 bg-amber-500/10',
      titleClass: 'text-amber-600 dark:text-amber-400',
      iconClass: 'text-amber-500',
    };
  }

  const topCriteria = getTopWeightedCriteria(evaluation.weights);
  const margin = Math.abs(amScore - fmScore);
  const costBasis = evaluation.includeReceiversInCost
    ? 'combined 5-year TCO (infrastructure + consumer receivers)'
    : '5-year infrastructure TCO';

  if (winner === 'TIE') {
    return {
      title: `${scenarioName}: Tie — AM & FM Scored Equally (${amScore.toFixed(2)})`,
      body: `Under the current weights (led by ${topCriteria}) and ${costBasis}, AM and FM achieve identical weighted scores (${amScore.toFixed(2)} / 10). Refine local site surveys, backup power costs, or audio-vs-coverage priorities to break the tie.`,
      badgeLabel: 'Tie (AM = FM)',
      badgeTone: 'info',
      borderClass: 'border-blue-500/30 bg-blue-500/10',
      titleClass: 'text-blue-600 dark:text-blue-400',
      iconClass: 'text-blue-500',
    };
  }

  if (winner === 'AM') {
    return {
      title: `${scenarioName}: AM Recommended (Score ${amScore.toFixed(2)} vs. ${fmScore.toFixed(2)})`,
      body: `AM leads FM by +${margin.toFixed(2)} points under the active weighting (prioritizing ${topCriteria}) using ${costBasis}. This reflects AM's stronger weighted combination of propagation reach, single-site structure, and modeled cost under your current assumptions.`,
      badgeLabel: 'AM Recommended',
      badgeTone: 'success',
      borderClass: 'border-amber-500/30 bg-amber-500/10',
      titleClass: 'text-amber-600 dark:text-amber-400',
      iconClass: 'text-amber-500',
    };
  }

  return {
    title: `${scenarioName}: FM Recommended (Score ${fmScore.toFixed(2)} vs. ${amScore.toFixed(2)})`,
    body: `FM leads AM by +${margin.toFixed(2)} points under the active weighting (prioritizing ${topCriteria}) using ${costBasis}. This reflects FM's higher audio fidelity, amplitude-noise rejection above threshold, and/or simpler compact-site economics under your current assumptions.`,
    badgeLabel: 'FM Recommended',
    badgeTone: 'success',
    borderClass: 'border-cyan-500/30 bg-cyan-500/10',
    titleClass: 'text-cyan-600 dark:text-cyan-400',
    iconClass: 'text-cyan-500',
  };
}

export function EngineeringDecision() {
  const {
    tcoAssumptions,
    setTcoAssumptions,
    tcoBreakdown,
    resetTco,
    includeReceiversInCost,
    setIncludeReceiversInCost,
    decisionWeights,
    setDecisionWeights,
    decisionEvaluation,
    resetDecisionWeights,
  } = useSimulation();

  const [showCriteriaBasis, setShowCriteriaBasis] = useState(false);

  const updateCell = (
    colKey: keyof TCOAssumptions,
    fieldKey: keyof TCOColumnAssumption,
    raw: string
  ) => {
    const val = parseFloat(raw);
    if (Number.isNaN(val)) return;
    setTcoAssumptions((prev) => ({
      ...prev,
      [colKey]: {
        ...prev[colKey],
        [fieldKey]: Math.max(0, val),
      },
    }));
  };

  const updateWeight = (key: keyof DecisionWeightConfig, val: number) => {
    setDecisionWeights((prev) => ({
      ...prev,
      [key]: Math.max(0, Math.min(100, val)),
    }));
  };

  const ruralVerdict = buildScenarioVerdict(
    'Rural Highlands Decision',
    decisionEvaluation.ruralWinner,
    decisionEvaluation.ruralAm.totalWeightedScore,
    decisionEvaluation.ruralFm.totalWeightedScore,
    decisionEvaluation
  );

  const urbanVerdict = buildScenarioVerdict(
    'Urban Community Decision',
    decisionEvaluation.urbanWinner,
    decisionEvaluation.urbanAm.totalWeightedScore,
    decisionEvaluation.urbanFm.totalWeightedScore,
    decisionEvaluation
  );

  return (
    <div className="space-y-6 font-sans">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Engineering Decision &amp; Ethiopian Deployment Case Study
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Evaluate illustrative Ethiopian deployment scenarios, 5-year CAPEX/OPEX and receiver distribution costs, complexity, and a dynamic weighted decision matrix.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge tone="info" label="Illustrative Engineering Scenarios" />
        </div>
      </div>

      {/* 01 ETHIOPIAN BROADCASTING SCENARIOS */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center rounded-md bg-blue-500/10 border border-blue-500/20 px-1.5 py-0.5 text-[11px] font-mono font-semibold text-blue-600 dark:text-blue-400">
              01
            </span>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
              Illustrative Ethiopian Broadcasting Scenarios
            </h3>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Scenario site counts &amp; geographic examples are illustrative models—not verified RF propagation surveys.
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
          {/* Scenario 1: Rural Highlands and Regional Coverage */}
          <PanelCard className="p-4 sm:p-5 flex flex-col justify-between space-y-4 min-w-0">
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2.5">
                <div className="min-w-0">
                  <h4 className="text-[15px] font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                    Scenario 1: Rural Highlands &amp; Regional Coverage
                  </h4>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Illustrative scenario · Dispersed settlements &amp; rugged highland terrain
                  </div>
                </div>
                <StatusBadge
                  tone={ruralVerdict.badgeTone}
                  label={ruralVerdict.badgeLabel}
                />
              </div>

              <p className="text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
                Dispersed highland districts present steep ridges and deep valleys where VHF line-of-sight links face terrain shadowing.
                Medium Wave (AM) groundwave diffraction can extend farther around terrain obstacles, though actual AM coverage is never automatic—it depends heavily on <strong className="font-semibold text-slate-800 dark:text-slate-100">ground conductivity, carrier frequency, transmitter power, antenna design, and local terrain</strong>.
                By comparison, an illustrative multi-site FM repeater deployment (modeled here as 3 sites) can deliver cleaner audio within line-of-sight pockets, but multiplies site civil works, power backup, and remote maintenance.
              </p>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0D1424] p-3">
                  <dt className="font-semibold text-slate-800 dark:text-slate-200">Terrain &amp; Propagation</dt>
                  <dd className="text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    AM groundwave diffracts over ridges (subject to soil conductivity, power &amp; antenna efficiency); FM VHF relies primarily on line-of-sight and suffers shadow zones.
                  </dd>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0D1424] p-3">
                  <dt className="font-semibold text-slate-800 dark:text-slate-200">Coverage &amp; Site Requirements</dt>
                  <dd className="text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    AM models 1 centralized tall guyed mast + radial ground screen; FM models 3 illustrative ridge-top repeaters (requiring site-specific RF surveys before real deployment).
                  </dd>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0D1424] p-3">
                  <dt className="font-semibold text-slate-800 dark:text-slate-200">Spectrum &amp; Licensing</dt>
                  <dd className="text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    AM uses narrow (~9 kHz ITU Region 1) channels with regional coordination; FM uses wider (~200 kHz) VHF allocations, typically less congested in rural zones.
                  </dd>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0D1424] p-3">
                  <dt className="font-semibold text-slate-800 dark:text-slate-200">Receivers &amp; Affordability</dt>
                  <dd className="text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    Simple battery/solar-powered AM/FM portable radios are widely used; low-cost envelope-detector AM sets are inexpensive, though FM-only phone tuners are increasingly common.
                  </dd>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0D1424] p-3">
                  <dt className="font-semibold text-slate-800 dark:text-slate-200">Power &amp; Backup Systems</dt>
                  <dd className="text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    High-power AM draws substantial grid power and requires heavy diesel generator backup; remote FM repeaters draw less power per site and can pair with solar-PV + battery banks or smaller generators.
                  </dd>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0D1424] p-3">
                  <dt className="font-semibold text-slate-800 dark:text-slate-200">Installation &amp; Maintenance</dt>
                  <dd className="text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    AM centralizes servicing at 1 road-accessible site (complex mast/ground build); multi-site highland FM requires seasonal road/trail access and spares logistics across multiple peaks.
                  </dd>
                </div>
              </dl>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-[#1E293B] pt-3">
              <span>
                Current matrix outcome:{' '}
                <strong className="font-semibold text-slate-800 dark:text-slate-200">
                  {ruralVerdict.badgeLabel}
                </strong>
              </span>
              <span className="font-mono tabular-nums text-[11.5px] text-slate-600 dark:text-slate-300">
                AM {decisionEvaluation.ruralAm.totalWeightedScore.toFixed(2)} vs. FM{' '}
                {decisionEvaluation.ruralFm.totalWeightedScore.toFixed(2)}
              </span>
            </div>
          </PanelCard>

          {/* Scenario 2: Urban Community Broadcasting */}
          <PanelCard className="p-4 sm:p-5 flex flex-col justify-between space-y-4 min-w-0">
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2.5">
                <div className="min-w-0">
                  <h4 className="text-[15px] font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                    Scenario 2: Urban Community Broadcasting
                  </h4>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Illustrative scenario · High population density &amp; urban electrical noise
                  </div>
                </div>
                <StatusBadge
                  tone={urbanVerdict.badgeTone}
                  label={urbanVerdict.badgeLabel}
                />
              </div>

              <p className="text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
                In a dense urban basin (for example, an illustrative elevated-ridge siting concept analogous to hills overlooking Addis Ababa—not a verified RF survey), a compact low-power VHF FM transmitter can cover the surrounding urban footprint cleanly without requiring large land footprints.
                Urban environments contain strong man-made electrical noise (vehicle ignitions, power distribution lines, switching supplies) that degrades AM amplitude envelopes.
                <strong className="font-semibold text-slate-800 dark:text-slate-100"> FM amplitude limiters reject much of this amplitude-borne noise</strong> above threshold, though FM is <em>not 100% immune</em>—severe multipath reflections, co-channel crowding, and deep indoor shadowing still affect reception.
              </p>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0D1424] p-3">
                  <dt className="font-semibold text-slate-800 dark:text-slate-200">Terrain &amp; Propagation</dt>
                  <dd className="text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    Elevated VHF FM sites achieve strong urban line-of-sight with some building multipath; AM suffers high urban electrical noise floors and reinforced-concrete attenuation indoors.
                  </dd>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0D1424] p-3">
                  <dt className="font-semibold text-slate-800 dark:text-slate-200">Coverage &amp; Site Requirements</dt>
                  <dd className="text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    FM mounts compact antennas on existing rooftops or shared broadcast towers; urban AM masts require costly land footprints, ground radials, and aviation zoning clearance.
                  </dd>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0D1424] p-3">
                  <dt className="font-semibold text-slate-800 dark:text-slate-200">Spectrum &amp; Licensing</dt>
                  <dd className="text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    Urban FM bands (88–108 MHz) are often heavily congested, making frequency assignment and interference coordination a key regulatory constraint alongside licensing fees.
                  </dd>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0D1424] p-3">
                  <dt className="font-semibold text-slate-800 dark:text-slate-200">Receivers &amp; Affordability</dt>
                  <dd className="text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    FM reception is ubiquitous across feature phones, car stereos, and affordable home radios; dedicated AM listening is less common among urban listeners.
                  </dd>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0D1424] p-3">
                  <dt className="font-semibold text-slate-800 dark:text-slate-200">Power &amp; Backup Systems</dt>
                  <dd className="text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    Sub-kilowatt urban FM uses reliable municipal grid power backed by compact UPS/battery banks or a small standby generator; urban AM needs higher power and heavier backup.
                  </dd>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0D1424] p-3">
                  <dt className="font-semibold text-slate-800 dark:text-slate-200">Installation &amp; Maintenance</dt>
                  <dd className="text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    Modular solid-state FM transmitters on city-accessible sites allow rapid technician response and low maintenance overhead compared with high-voltage AM matching networks.
                  </dd>
                </div>
              </dl>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-[#1E293B] pt-3">
              <span>
                Current matrix outcome:{' '}
                <strong className="font-semibold text-slate-800 dark:text-slate-200">
                  {urbanVerdict.badgeLabel}
                </strong>
              </span>
              <span className="font-mono tabular-nums text-[11.5px] text-slate-600 dark:text-slate-300">
                FM {decisionEvaluation.urbanFm.totalWeightedScore.toFixed(2)} vs. AM{' '}
                {decisionEvaluation.urbanAm.totalWeightedScore.toFixed(2)}
              </span>
            </div>
          </PanelCard>
        </div>
      </section>

      {/* 02 INTERACTIVE 5-YEAR TOTAL COST OF OWNERSHIP (TCO) */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center rounded-md bg-blue-500/10 border border-blue-500/20 px-1.5 py-0.5 text-[11px] font-mono font-semibold text-blue-600 dark:text-blue-400">
              02
            </span>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
              5-Year Total Cost of Ownership (TCO) &amp; Receiver Distribution
            </h3>
            <HelpTooltip
              title="Five-Year Total Cost of Ownership (5-Yr TCO)"
              description="Combines upfront capital expenditure (CAPEX) with five years of recurring operating costs (OPEX). Here we also show estimated consumer receiver distribution costs separately so broadcaster-only budgets and ecosystem-wide costs remain distinct."
              formula="Combined 5-Yr Cost = Infra CAPEX + 5-Yr Infra OPEX + (Receivers × Unit Cost)"
            />
          </div>
          <button
            type="button"
            onClick={resetTco}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#2A364F] bg-slate-100 dark:bg-[#161F33] hover:bg-slate-200 dark:hover:bg-[#1E293B] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset illustrative defaults</span>
          </button>
        </div>

        {/* Illustrative Disclaimer Banner */}
        <div className="flex items-start gap-2.5 rounded-xl border border-blue-500/25 bg-blue-500/5 px-4 py-3 text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
          <Info className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" />
          <span>
            <strong className="font-semibold text-slate-800 dark:text-slate-100">Illustrative Assumptions Notice:</strong> All default unit costs, electricity tariffs, site counts, and estimated consumer receiver populations (<strong className="font-semibold text-slate-800 dark:text-slate-100">5,000 rural</strong> and <strong className="font-semibold text-slate-800 dark:text-slate-100">20,000 urban</strong>) are editable illustrative assumptions—<strong className="font-semibold text-slate-800 dark:text-slate-100">not</strong> verified Ethiopian procurement quotations or official market surveys. Edit any cell below to test local figures.
          </span>
        </div>

        {/* Editable Assumption Table */}
        <PanelCard className="p-3.5 sm:p-5 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-[15px] font-semibold text-slate-900 dark:text-slate-100">
                Engineering Cost &amp; Receiver Population Assumptions (Editable)
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Modify any input to recalculate Infrastructure CAPEX, 5-Year OPEX, Receiver Distribution Cost, and Combined 5-Year Total in real time.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto -mx-1 px-1">
            <table className="w-full min-w-[620px] text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#1E293B] text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-3 sticky left-0 z-10 bg-white dark:bg-[#111827]">
                    Assumption Parameter
                  </th>
                  <th className="py-2.5 px-3 text-amber-600 dark:text-amber-400 whitespace-nowrap">
                    Rural AM ({tcoAssumptions.ruralAm.sites} site{tcoAssumptions.ruralAm.sites === 1 ? '' : 's'})
                  </th>
                  <th className="py-2.5 px-3 text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                    Rural FM ({tcoAssumptions.ruralFm.sites} site{tcoAssumptions.ruralFm.sites === 1 ? '' : 's'})
                  </th>
                  <th className="py-2.5 px-3 text-blue-600 dark:text-blue-400 whitespace-nowrap">
                    Urban AM ({tcoAssumptions.urbanAm.sites} site{tcoAssumptions.urbanAm.sites === 1 ? '' : 's'})
                  </th>
                  <th className="py-2.5 pl-3 text-cyan-600 dark:text-cyan-400 whitespace-nowrap">
                    Urban FM ({tcoAssumptions.urbanFm.sites} site{tcoAssumptions.urbanFm.sites === 1 ? '' : 's'})
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]">
                {TCO_INPUT_ROWS.map((row) => (
                  <tr
                    key={row.key}
                    className={
                      row.category === 'receivers'
                        ? 'bg-amber-500/5 hover:bg-amber-500/10'
                        : 'hover:bg-slate-50/50 dark:hover:bg-[#131B2E]/50'
                    }
                  >
                    <td
                      className={`py-2.5 pr-3 sticky left-0 z-10 text-slate-700 dark:text-slate-200 ${
                        row.category === 'receivers'
                          ? 'bg-amber-50 dark:bg-[#181B25]'
                          : 'bg-white dark:bg-[#111827]'
                      }`}
                    >
                      <div className="font-medium text-[12.5px]">{row.label}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{row.unit}</div>
                    </td>
                    {(['ruralAm', 'ruralFm', 'urbanAm', 'urbanFm'] as (keyof TCOAssumptions)[]).map((colKey) => (
                      <td key={colKey} className="py-2 px-3">
                        <input
                          type="number"
                          step={row.step}
                          min={0}
                          value={tcoAssumptions[colKey][row.key]}
                          onChange={(e) => updateCell(colKey, row.key, e.target.value)}
                          className="w-24 rounded-md border border-slate-200 dark:border-[#253248] bg-slate-50 dark:bg-[#0B111E] px-2.5 py-2 sm:py-1.5 text-sm sm:text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-hidden"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </PanelCard>

        {/* 5-Year Financial Breakdown Table & Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
          <PanelCard className="lg:col-span-7 p-3.5 sm:p-5 flex flex-col justify-between space-y-4 min-w-0">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-[15px] font-semibold text-slate-900 dark:text-slate-100">
                  5-Year Cost Summary: Infrastructure vs. Receiver Distribution
                </h4>
                <span className="text-xs text-slate-500 dark:text-slate-400">All figures in k USD</span>
              </div>

              <div className="overflow-x-auto -mx-1 px-1">
                <table className="w-full min-w-[560px] text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-[#1E293B] text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 pr-2 sticky left-0 z-10 bg-white dark:bg-[#111827]">
                        Option
                      </th>
                      <th className="py-2.5 px-2 text-right whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 justify-end">
                          Infra CAPEX
                          <HelpTooltip
                            title="Capital Expenditure (CAPEX)"
                            description="Upfront one-time investment for RF transmitter hardware, antenna mast/civil works, and installation & commissioning across all required sites."
                            formula="CAPEX = Sites × (Equip + Mast/Site + Install)"
                          />
                        </span>
                      </th>
                      <th className="py-2.5 px-2 text-right whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 justify-end">
                          5-Yr OPEX
                          <HelpTooltip
                            title="Operating Expenditure (5-Yr OPEX)"
                            description="Five years of recurring operating costs: electrical power consumption, annual preventive maintenance, spectrum licence fees, and operational staffing."
                            formula="OPEX_5yr = Energy + Maint + Licence + Staff"
                          />
                        </span>
                      </th>
                      <th className="py-2.5 px-2 text-right whitespace-nowrap">Infra 5-Yr</th>
                      <th className="py-2.5 px-2 text-right whitespace-nowrap text-amber-600 dark:text-amber-400">
                        Receiver Dist.
                      </th>
                      <th className="py-2.5 pl-2 text-right whitespace-nowrap font-bold text-slate-900 dark:text-white">
                        Combined 5-Yr
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]">
                    {tcoBreakdown.map((row) => (
                      <tr key={row.id}>
                        <td className="py-2.5 pr-2 sticky left-0 z-10 bg-white dark:bg-[#111827] font-medium text-slate-800 dark:text-slate-200">
                          <div className="text-[12.5px] whitespace-nowrap">{row.label}</div>
                          <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                            {row.estimatedReceivers.toLocaleString()} rx × ${row.receiverCostUsd}
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          ${row.capexKUsd.toFixed(1)}k
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          ${row.opex5YrKUsd.toFixed(1)}k
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                          ${row.total5YrKUsd.toFixed(1)}k
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-amber-600 dark:text-amber-400">
                          ${row.receiverDistributionKUsd.toFixed(1)}k
                        </td>
                        <td className="py-2.5 pl-2 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                          ${row.combined5YrKUsd.toFixed(1)}k
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed pt-3 border-t border-slate-100 dark:border-[#1E293B] space-y-1">
              <div>
                <strong className="font-semibold text-slate-800 dark:text-slate-200">1. Infrastructure CAPEX:</strong> Equipment + Mast/Site + Installation &amp; Commissioning.
              </div>
              <div>
                <strong className="font-semibold text-slate-800 dark:text-slate-200">2. 5-Year Infrastructure OPEX:</strong> Electricity + Maintenance + Licences + Operational Staffing.
              </div>
              <div>
                <strong className="font-semibold text-slate-800 dark:text-slate-200">3. Consumer Receiver Distribution:</strong> Estimated Receiver Population × Unit Cost (kept separately visible from broadcaster infrastructure).
              </div>
              <div>
                <strong className="font-semibold text-slate-800 dark:text-slate-200">4. Combined 5-Year Total:</strong> Infrastructure 5-Yr Total + Consumer Receiver Distribution Cost.
              </div>
            </div>
          </PanelCard>

          <div className="lg:col-span-5">
            <TCOChart rows={tcoBreakdown} />
          </div>
        </div>
      </section>

      {/* 03 IMPLEMENTATION & MAINTENANCE COMPLEXITY */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center justify-center rounded-md bg-blue-500/10 border border-blue-500/20 px-1.5 py-0.5 text-[11px] font-mono font-semibold text-blue-600 dark:text-blue-400">
            03
          </span>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
            Implementation &amp; Maintenance Complexity (Scale 1–5 · Illustrative Judgement)
          </h3>
          <HelpTooltip
            title="Implementation & Maintenance Complexity"
            description="Engineering judgement ratings on a 1 (simplest) to 5 (most complex) scale. Implementation covers tower civil works, ground systems, and siting; Maintenance covers long-term spares, power backup, and physical site access."
            formula="Matrix Simplicity Score = (6 − Complexity) × 2  (on 1–10 scale)"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <PanelCard className="p-4 space-y-2.5 border-l-4 border-l-amber-500">
            <div className="text-[13.5px] font-semibold text-slate-900 dark:text-slate-100">
              Rural AM ({tcoAssumptions.ruralAm.sites} Site)
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Impl. Complexity</span>
              <span className="font-mono tabular-nums font-semibold text-amber-500">
                {tcoAssumptions.ruralAm.implementationComplexity} / 5
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Maint. Complexity</span>
              <span className="font-mono tabular-nums font-semibold text-amber-500">
                {tcoAssumptions.ruralAm.maintenanceComplexity} / 5
              </span>
            </div>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 pt-1">
              Requires a tall guyed mast, buried radial ground screen, and heavy power backup, centralized at 1 road-accessible site.
            </p>
          </PanelCard>

          <PanelCard className="p-4 space-y-2.5 border-l-4 border-l-emerald-500">
            <div className="text-[13.5px] font-semibold text-slate-900 dark:text-slate-100">
              Rural FM ({tcoAssumptions.ruralFm.sites} Sites)
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Impl. Complexity</span>
              <span className="font-mono tabular-nums font-semibold text-emerald-500">
                {tcoAssumptions.ruralFm.implementationComplexity} / 5
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Maint. Complexity</span>
              <span className="font-mono tabular-nums font-semibold text-red-400">
                {tcoAssumptions.ruralFm.maintenanceComplexity} / 5
              </span>
            </div>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 pt-1">
              Compact VHF antennas, but deploying and servicing multiple remote highland repeaters increases access and solar/generator upkeep.
            </p>
          </PanelCard>

          <PanelCard className="p-4 space-y-2.5 border-l-4 border-l-blue-500">
            <div className="text-[13.5px] font-semibold text-slate-900 dark:text-slate-100">
              Urban AM ({tcoAssumptions.urbanAm.sites} Site)
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Impl. Complexity</span>
              <span className="font-mono tabular-nums font-semibold text-blue-500">
                {tcoAssumptions.urbanAm.implementationComplexity} / 5
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Maint. Complexity</span>
              <span className="font-mono tabular-nums font-semibold text-blue-500">
                {tcoAssumptions.urbanAm.maintenanceComplexity} / 5
              </span>
            </div>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 pt-1">
              Land cost, aviation clearance, and safety zoning complicate siting large medium-wave radiators near dense cities.
            </p>
          </PanelCard>

          <PanelCard className="p-4 space-y-2.5 border-l-4 border-l-cyan-500">
            <div className="text-[13.5px] font-semibold text-slate-900 dark:text-slate-100">
              Urban FM ({tcoAssumptions.urbanFm.sites} Site)
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Impl. Complexity</span>
              <span className="font-mono tabular-nums font-semibold text-cyan-500">
                {tcoAssumptions.urbanFm.implementationComplexity} / 5{' '}
                <span className="font-sans font-medium">(Simplest)</span>
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Maint. Complexity</span>
              <span className="font-mono tabular-nums font-semibold text-cyan-500">
                {tcoAssumptions.urbanFm.maintenanceComplexity} / 5{' '}
                <span className="font-sans font-medium">(Simplest)</span>
              </span>
            </div>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 pt-1">
              Compact rooftop or shared-tower mounting with modular solid-state spares and straightforward urban technician access.
            </p>
          </PanelCard>
        </div>
      </section>

      {/* 04 WEIGHTED MULTI-CRITERIA DECISION MATRIX */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center rounded-md bg-blue-500/10 border border-blue-500/20 px-1.5 py-0.5 text-[11px] font-mono font-semibold text-blue-600 dark:text-blue-400">
              04
            </span>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
              Weighted Multi-Criteria Decision Matrix
            </h3>
            <HelpTooltip
              title="Decision Matrix Weights"
              description="Each criterion is scored from 1–10 and weighted by relative engineering priority. Weights are normalized automatically by their sum (Σw_i) whenever total weight > 0, and recommendations update dynamically."
              formula="Score = Σ(w_i · s_i) / Σw_i"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#2A364F] bg-white dark:bg-[#111827] px-2.5 py-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeReceiversInCost}
                onChange={(e) => setIncludeReceiversInCost(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-blue-600 cursor-pointer"
              />
              <span>Include receiver distribution in TCO score</span>
            </label>
            <button
              type="button"
              onClick={resetDecisionWeights}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#2A364F] bg-slate-100 dark:bg-[#161F33] hover:bg-slate-200 dark:hover:bg-[#1E293B] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset weights</span>
            </button>
          </div>
        </div>

        <PanelCard className="p-3.5 sm:p-5 space-y-5 min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h4 className="text-[15px] font-semibold text-slate-900 dark:text-slate-100">
                Evaluation Criteria, Formula &amp; Weight Allocation
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Adjust weights to test recommendation sensitivity. Raw weight sum:{' '}
                <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                  {decisionEvaluation.totalWeight}%
                </span>{' '}
                {decisionEvaluation.isValidWeights && decisionEvaluation.totalWeight !== 100
                  ? '(automatically normalized to 100% in the weighted average)'
                  : ''}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0D1424] px-3 py-1.5 text-xs font-mono text-blue-600 dark:text-blue-300">
              Weighted Score = Σ(wᵢ · sᵢ) / Σwᵢ
            </div>
          </div>

          {/* Zero-Weight Safety Alert */}
          {!decisionEvaluation.isValidWeights && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-[13px] text-amber-700 dark:text-amber-300">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                <strong>Invalid Weight Total (0%):</strong> At least one criterion must have a weight greater than 0% to compute normalized weighted scores and determine a recommendation.
              </span>
            </div>
          )}

          {/* Criteria Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-3.5">
            {DECISION_CRITERIA_METADATA.map((crit) => {
              const rawVal = decisionWeights[crit.key];
              const normVal = decisionEvaluation.normalizedWeights[crit.key];
              return (
                <div
                  key={crit.key}
                  className="rounded-lg p-3 bg-slate-100 dark:bg-[#0D1424] border border-slate-200 dark:border-[#1E293B]"
                >
                  <div className="flex items-center justify-between gap-1 text-xs font-semibold text-slate-800 dark:text-slate-100">
                    <span className="truncate">{crit.label}</span>
                    <HelpTooltip
                      title={crit.label}
                      description={`${crit.meaning} (${crit.basisType}) ${crit.basisDetail}`}
                    />
                  </div>
                  <div className="flex items-baseline justify-between mt-1.5">
                    <span className="text-xs font-mono tabular-nums font-bold text-blue-500">{rawVal}%</span>
                    <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      eff. {normVal.toFixed(0)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={60}
                    step={5}
                    value={rawVal}
                    onChange={(e) => updateWeight(crit.key, Number(e.target.value))}
                    className="w-full mt-2 accent-blue-600 cursor-pointer"
                  />
                </div>
              );
            })}
          </div>

          {/* Progressive Disclosure: Criterion Definitions & Scoring Basis */}
          <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50/70 dark:bg-[#0D1424] px-3.5 py-2.5">
            <button
              type="button"
              onClick={() => setShowCriteriaBasis((v) => !v)}
              className="w-full flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <span>Criterion Definitions &amp; Score Basis (Engineering Judgement vs. Model-Derived TCO)</span>
              {showCriteriaBasis ? (
                <ChevronUp className="h-4 w-4 text-slate-400" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-400" />
              )}
            </button>
            {showCriteriaBasis && (
              <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                {DECISION_CRITERIA_METADATA.map((crit) => (
                  <div
                    key={crit.key}
                    className="rounded-lg border border-slate-200/80 dark:border-[#1E293B] bg-white dark:bg-[#111827] p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-800 dark:text-slate-100">
                        {crit.label}
                      </span>
                      <span
                        className={`text-[11px] font-medium px-2 py-0.5 rounded ${
                          crit.basisType.startsWith('Model')
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                            : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {crit.basisType}
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                      {crit.meaning}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                      {crit.basisDetail}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Decision Matrix Table */}
          <div className="overflow-x-auto -mx-1 px-1">
            <table className="w-full min-w-[600px] text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#1E293B] text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-3 sticky left-0 z-10 bg-white dark:bg-[#111827]">
                    Technology Option
                  </th>
                  <th className="py-2.5 px-2 text-right whitespace-nowrap">
                    Coverage* ({decisionEvaluation.normalizedWeights.coverageWeight.toFixed(0)}%)
                  </th>
                  <th className="py-2.5 px-2 text-right whitespace-nowrap">
                    TCO ({decisionEvaluation.normalizedWeights.tcoWeight.toFixed(0)}%)
                  </th>
                  <th className="py-2.5 px-2 text-right whitespace-nowrap">
                    Audio* ({decisionEvaluation.normalizedWeights.audioQualityWeight.toFixed(0)}%)
                  </th>
                  <th className="py-2.5 px-2 text-right whitespace-nowrap">
                    Impl.* ({decisionEvaluation.normalizedWeights.implSimplicityWeight.toFixed(0)}%)
                  </th>
                  <th className="py-2.5 px-2 text-right whitespace-nowrap">
                    Maint.* ({decisionEvaluation.normalizedWeights.maintSimplicityWeight.toFixed(0)}%)
                  </th>
                  <th className="py-2.5 pl-3 text-right whitespace-nowrap font-bold text-slate-900 dark:text-white">
                    Weighted Score (0–10)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B] text-slate-700 dark:text-slate-300">
                <tr
                  className={
                    decisionEvaluation.ruralWinner === 'AM'
                      ? 'bg-amber-500/5'
                      : ''
                  }
                >
                  <td
                    className={`py-3 pr-3 sticky left-0 z-10 whitespace-nowrap font-semibold text-[12.5px] ${
                      decisionEvaluation.ruralWinner === 'AM'
                        ? 'bg-amber-50 dark:bg-[#171B24] text-amber-600 dark:text-amber-400'
                        : 'bg-white dark:bg-[#111827] text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Rural Highlands · AM
                  </td>
                  <td className="py-3 px-2 text-right font-mono tabular-nums">{decisionEvaluation.ruralAm.coverageScore}</td>
                  <td className="py-3 px-2 text-right font-mono tabular-nums">{decisionEvaluation.ruralAm.tcoScore}</td>
                  <td className="py-3 px-2 text-right font-mono tabular-nums">{decisionEvaluation.ruralAm.audioQualityScore}</td>
                  <td className="py-3 px-2 text-right font-mono tabular-nums">{decisionEvaluation.ruralAm.implSimplicityScore}</td>
                  <td className="py-3 px-2 text-right font-mono tabular-nums">{decisionEvaluation.ruralAm.maintSimplicityScore}</td>
                  <td
                    className={`py-3 pl-3 text-right font-mono tabular-nums text-sm font-bold ${
                      decisionEvaluation.ruralWinner === 'AM'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {decisionEvaluation.ruralAm.totalWeightedScore.toFixed(2)}
                  </td>
                </tr>
                <tr
                  className={
                    decisionEvaluation.ruralWinner === 'FM'
                      ? 'bg-emerald-500/5'
                      : ''
                  }
                >
                  <td
                    className={`py-3 pr-3 sticky left-0 z-10 whitespace-nowrap font-semibold text-[12.5px] ${
                      decisionEvaluation.ruralWinner === 'FM'
                        ? 'bg-emerald-50 dark:bg-[#102026] text-emerald-600 dark:text-emerald-400'
                        : 'bg-white dark:bg-[#111827] text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Rural Highlands · FM ({tcoAssumptions.ruralFm.sites} Sites)
                  </td>
                  <td className="py-3 px-2 text-right font-mono tabular-nums">{decisionEvaluation.ruralFm.coverageScore}</td>
                  <td className="py-3 px-2 text-right font-mono tabular-nums">{decisionEvaluation.ruralFm.tcoScore}</td>
                  <td className="py-3 px-2 text-right font-mono tabular-nums">{decisionEvaluation.ruralFm.audioQualityScore}</td>
                  <td className="py-3 px-2 text-right font-mono tabular-nums">{decisionEvaluation.ruralFm.implSimplicityScore}</td>
                  <td className="py-3 px-2 text-right font-mono tabular-nums">{decisionEvaluation.ruralFm.maintSimplicityScore}</td>
                  <td
                    className={`py-3 pl-3 text-right font-mono tabular-nums text-sm font-bold ${
                      decisionEvaluation.ruralWinner === 'FM'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {decisionEvaluation.ruralFm.totalWeightedScore.toFixed(2)}
                  </td>
                </tr>
                <tr
                  className={`border-t border-slate-200 dark:border-[#253248] ${
                    decisionEvaluation.urbanWinner === 'AM' ? 'bg-amber-500/5' : ''
                  }`}
                >
                  <td
                    className={`py-3 pr-3 sticky left-0 z-10 whitespace-nowrap font-semibold text-[12.5px] ${
                      decisionEvaluation.urbanWinner === 'AM'
                        ? 'bg-amber-50 dark:bg-[#171B24] text-amber-600 dark:text-amber-400'
                        : 'bg-white dark:bg-[#111827] text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Urban Community · AM
                  </td>
                  <td className="py-3 px-2 text-right font-mono tabular-nums">{decisionEvaluation.urbanAm.coverageScore}</td>
                  <td className="py-3 px-2 text-right font-mono tabular-nums">{decisionEvaluation.urbanAm.tcoScore}</td>
                  <td className="py-3 px-2 text-right font-mono tabular-nums">{decisionEvaluation.urbanAm.audioQualityScore}</td>
                  <td className="py-3 px-2 text-right font-mono tabular-nums">{decisionEvaluation.urbanAm.implSimplicityScore}</td>
                  <td className="py-3 px-2 text-right font-mono tabular-nums">{decisionEvaluation.urbanAm.maintSimplicityScore}</td>
                  <td
                    className={`py-3 pl-3 text-right font-mono tabular-nums text-sm font-bold ${
                      decisionEvaluation.urbanWinner === 'AM'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {decisionEvaluation.urbanAm.totalWeightedScore.toFixed(2)}
                  </td>
                </tr>
                <tr
                  className={
                    decisionEvaluation.urbanWinner === 'FM' ? 'bg-cyan-500/5' : ''
                  }
                >
                  <td
                    className={`py-3 pr-3 sticky left-0 z-10 whitespace-nowrap font-semibold text-[12.5px] ${
                      decisionEvaluation.urbanWinner === 'FM'
                        ? 'bg-cyan-50 dark:bg-[#0F1F2B] text-cyan-600 dark:text-cyan-400'
                        : 'bg-white dark:bg-[#111827] text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Urban Community · FM
                  </td>
                  <td className="py-3 px-2 text-right font-mono tabular-nums">{decisionEvaluation.urbanFm.coverageScore}</td>
                  <td className="py-3 px-2 text-right font-mono tabular-nums">{decisionEvaluation.urbanFm.tcoScore}</td>
                  <td className="py-3 px-2 text-right font-mono tabular-nums">{decisionEvaluation.urbanFm.audioQualityScore}</td>
                  <td className="py-3 px-2 text-right font-mono tabular-nums">{decisionEvaluation.urbanFm.implSimplicityScore}</td>
                  <td className="py-3 px-2 text-right font-mono tabular-nums">{decisionEvaluation.urbanFm.maintSimplicityScore}</td>
                  <td
                    className={`py-3 pl-3 text-right font-mono tabular-nums text-sm font-bold ${
                      decisionEvaluation.urbanWinner === 'FM'
                        ? 'text-cyan-600 dark:text-cyan-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {decisionEvaluation.urbanFm.totalWeightedScore.toFixed(2)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            * Columns marked with an asterisk use illustrative engineering-judgement ratings (1–10 scale); TCO Score is computed directly from the editable 5-year cost model above.
          </p>

          {/* 100% Dynamically Generated Recommendations Verdict Banners */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <div className={`rounded-xl border p-4 ${ruralVerdict.borderClass}`}>
              <div className="flex items-center gap-2 mb-1.5">
                <Award className={`h-5 w-5 shrink-0 ${ruralVerdict.iconClass}`} />
                <h4 className={`text-sm font-semibold ${ruralVerdict.titleClass}`}>
                  {ruralVerdict.title}
                </h4>
              </div>
              <p className="text-[13px] text-slate-700 dark:text-slate-300 leading-relaxed">
                {ruralVerdict.body}
              </p>
            </div>

            <div className={`rounded-xl border p-4 ${urbanVerdict.borderClass}`}>
              <div className="flex items-center gap-2 mb-1.5">
                <Award className={`h-5 w-5 shrink-0 ${urbanVerdict.iconClass}`} />
                <h4 className={`text-sm font-semibold ${urbanVerdict.titleClass}`}>
                  {urbanVerdict.title}
                </h4>
              </div>
              <p className="text-[13px] text-slate-700 dark:text-slate-300 leading-relaxed">
                {urbanVerdict.body}
              </p>
            </div>
          </div>
        </PanelCard>
      </section>
    </div>
  );
}