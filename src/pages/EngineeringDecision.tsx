import React from 'react';
import {
  Award,
  CheckCircle2,
  HelpCircle,
  Radio,
  RadioTower,
  RotateCcw,
  Sliders,
  TrendingDown,
  Wrench,
} from 'lucide-react';
import { useSimulation } from '../hooks/useSimulation';
import { TCOChart } from '../components/charts/TCOChart';
import { MetricCard, PanelCard, StatusBadge } from '../components/common/UIPrimitives';
import {
  DecisionWeightConfig,
  TCOAssumptions,
  TCOColumnAssumption,
} from '../types/simulation';

interface TCORowSpec {
  key: keyof TCOColumnAssumption;
  label: string;
  unit: string;
  step: number;
}

const TCO_INPUT_ROWS: TCORowSpec[] = [
  { key: 'sites', label: 'Sites required', unit: 'count', step: 1 },
  { key: 'equipmentKUsd', label: 'RF transmitter equipment', unit: 'k USD / site', step: 5 },
  { key: 'mastSiteKUsd', label: 'Mast, antenna & land works', unit: 'k USD / site', step: 5 },
  { key: 'installationKUsd', label: 'Installation & commissioning', unit: 'k USD / site', step: 5 },
  { key: 'receiverCostUsd', label: 'Consumer receiver cost', unit: 'USD / unit', step: 1 },
  { key: 'powerKw', label: 'Transmitter power draw', unit: 'kW / site', step: 0.5 },
  { key: 'hoursPerDay', label: 'Operating hours', unit: 'h / day', step: 1 },
  { key: 'electricityUsdPerKwh', label: 'Electricity tariff', unit: 'USD / kWh', step: 0.01 },
  { key: 'maintenancePctPerYr', label: 'Annual maintenance', unit: '% capex / yr', step: 0.5 },
  { key: 'licenceKUsdPerYr', label: 'Licence & spectrum fee', unit: 'k USD / yr / site', step: 0.5 },
  { key: 'staffKUsdPerYr', label: 'Engineering & staff', unit: 'k USD / yr / site', step: 1 },
];

export function EngineeringDecision() {
  const {
    tcoAssumptions,
    setTcoAssumptions,
    tcoBreakdown,
    resetTco,
    decisionWeights,
    setDecisionWeights,
    decisionEvaluation,
    resetDecisionWeights,
  } = useSimulation();

  const ruralAm = tcoBreakdown[0];
  const ruralFm = tcoBreakdown[1];
  const urbanAm = tcoBreakdown[2];
  const urbanFm = tcoBreakdown[3];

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

  const totalWeight =
    decisionWeights.coverageWeight +
    decisionWeights.tcoWeight +
    decisionWeights.audioQualityWeight +
    decisionWeights.implSimplicityWeight +
    decisionWeights.maintSimplicityWeight;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Engineering Decision & Ethiopian Deployment Case Study
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Evaluate real-world deployment trade-offs, 5-year CAPEX/OPEX budgets, implementation complexity, and weighted multi-criteria decisions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge tone="info" label="Illustrative Ethiopian Defaults" />
        </div>
      </div>

      {/* 01 ETHIOPIAN BROADCASTING SCENARIOS */}
      <section className="space-y-3">
        <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
          01 · REGIONAL BROADCASTING SCENARIOS (ETHIOPIA)
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Rural Scenario Card */}
          <PanelCard className="p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Scenario A: Rural Highlands & Regional Coverage
                  </h3>
                  <div className="text-[11px] font-mono text-slate-500">
                    Dispersed settlements · Rugged terrain (e.g., Amhara / Oromia highlands)
                  </div>
                </div>
                <StatusBadge
                  tone={decisionEvaluation.ruralWinner === 'AM' ? 'success' : 'neutral'}
                  label={`${decisionEvaluation.ruralWinner} Recommended`}
                />
              </div>

              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                In rural Ethiopia, communities are distributed across vast mountainous terrain with deep valleys.
                <strong> Medium Wave (AM) groundwave propagation</strong> diffracts effectively around mountain
                obstacles and follows terrain curvature, enabling a single high-power site to cover hundreds of kilometers.
                In contrast, <strong>VHF FM line-of-sight</strong> is severely blocked by mountain peaks, requiring 3 or more
                isolated repeater masts, each necessitating separate access roads, diesel generators, and maintenance staff.
              </p>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
                  <div className="text-xs font-bold text-amber-500 dark:text-amber-400">AM Groundwave</div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    1 centralized transmitter covers entire rural district; modest audio bandwidth sufficient for voice/news.
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-[#253248] bg-slate-50 dark:bg-[#0D1424] p-3">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300">FM Multi-Site</div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    Requires 3+ mountain repeater stations to overcome terrain shadow; higher distributed infrastructure overhead.
                  </div>
                </div>
              </div>
            </div>

            <div className="text-[11px] font-mono text-slate-500 border-t border-slate-200 dark:border-[#1E293B] pt-2">
              Decision outcome: <strong>AM is the primary engineering choice</strong> due to terrain diffraction and single-site economics.
            </div>
          </PanelCard>

          {/* Urban Scenario Card */}
          <PanelCard className="p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Scenario B: Urban Center (Addis Ababa Basin)
                  </h3>
                  <div className="text-[11px] font-mono text-slate-500">
                    High population density · Man-made electrical noise
                  </div>
                </div>
                <StatusBadge
                  tone={decisionEvaluation.urbanWinner === 'FM' ? 'success' : 'neutral'}
                  label={`${decisionEvaluation.urbanWinner} Recommended`}
                />
              </div>

              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                In metropolitan Addis Ababa, listeners reside within an elevated geographic bowl surrounded by Entoto.
                A single <strong>low-power FM transmitter</strong> positioned on Mount Entoto provides line-of-sight
                blanket coverage for the entire city. Furthermore, urban environments suffer from severe man-made impulse
                noise (vehicle ignitions, power lines, construction motors) which directly degrades AM amplitude envelopes.
                FM limiters strip this amplitude static, providing pristine high-fidelity stereo audio.
              </p>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3">
                  <div className="text-xs font-bold text-emerald-500 dark:text-emerald-400">FM VHF Stereo</div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    Mounts on existing Entoto towers; 100% immune to urban electrical static; high fidelity audio.
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-[#253248] bg-slate-50 dark:bg-[#0D1424] p-3">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300">AM Urban Mast</div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    Requires massive 100m+ tower footprint in dense urban real estate; heavily degraded by electrical interference.
                  </div>
                </div>
              </div>
            </div>

            <div className="text-[11px] font-mono text-slate-500 border-t border-slate-200 dark:border-[#1E293B] pt-2">
              Decision outcome: <strong>FM is the undisputed winner</strong> for urban broadcasting fidelity, cost, and noise rejection.
            </div>
          </PanelCard>
        </div>
      </section>

      {/* 02 INTERACTIVE 5-YEAR TOTAL COST OF OWNERSHIP (TCO) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
            02 · 5-YEAR TOTAL COST OF OWNERSHIP (TCO) & CAPEX/OPEX MODEL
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

        {/* Editable Assumption Table */}
        <PanelCard className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Engineering Cost Assumptions (Editable Inputs)
              </h3>
              <p className="text-xs text-slate-500">
                Modify any field to recalculate CapEx, OpEx, and 5-year totals in real-time. Values are illustrative baseline estimates.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#1E293B] text-[10px] font-mono uppercase tracking-wider text-slate-500">
                  <th className="py-2 pr-3">Assumption Parameter</th>
                  <th className="py-2 px-3 text-amber-500 dark:text-amber-400">Rural AM (1 site)</th>
                  <th className="py-2 px-3 text-emerald-500 dark:text-emerald-400">Rural FM (3 sites)</th>
                  <th className="py-2 px-3 text-blue-500 dark:text-blue-400">Urban AM (1 site)</th>
                  <th className="py-2 pl-3 text-cyan-500 dark:text-cyan-400">Urban FM (1 site)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]">
                {TCO_INPUT_ROWS.map((row) => (
                  <tr key={row.key} className="hover:bg-slate-50/50 dark:hover:bg-[#131B2E]/50">
                    <td className="py-2 pr-3 text-slate-700 dark:text-slate-300">
                      <div className="font-medium">{row.label}</div>
                      <div className="text-[10px] font-mono text-slate-400">{row.unit}</div>
                    </td>
                    {(['ruralAm', 'ruralFm', 'urbanAm', 'urbanFm'] as (keyof TCOAssumptions)[]).map((colKey) => (
                      <td key={colKey} className="py-2 px-3">
                        <input
                          type="number"
                          step={row.step}
                          min={0}
                          value={tcoAssumptions[colKey][row.key]}
                          onChange={(e) => updateCell(colKey, row.key, e.target.value)}
                          className="w-24 rounded-md border border-slate-200 dark:border-[#253248] bg-slate-50 dark:bg-[#0B111E] px-2 py-1 text-xs font-mono text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-hidden"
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <PanelCard className="lg:col-span-7 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              5-Year CAPEX & OPEX Financial Summary
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-[#1E293B] text-[10px] font-mono uppercase tracking-wider text-slate-500">
                    <th className="py-2 pr-2">Technology</th>
                    <th className="py-2 px-2 text-right">CAPEX</th>
                    <th className="py-2 px-2 text-right">5-Yr OPEX</th>
                    <th className="py-2 px-2 text-right font-bold">5-Yr Total</th>
                    <th className="py-2 pl-2 text-right">Rx Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B] font-mono">
                  {tcoBreakdown.map((row) => (
                    <tr key={row.id}>
                      <td className="py-2.5 pr-2 font-sans font-medium text-slate-800 dark:text-slate-200">
                        {row.label}
                      </td>
                      <td className="py-2.5 px-2 text-right text-slate-600 dark:text-slate-300">
                        ${row.capexKUsd.toFixed(0)}k
                      </td>
                      <td className="py-2.5 px-2 text-right text-slate-600 dark:text-slate-300">
                        ${row.opex5YrKUsd.toFixed(0)}k
                      </td>
                      <td className="py-2.5 px-2 text-right font-bold text-slate-900 dark:text-white">
                        ${row.total5YrKUsd.toFixed(0)}k
                      </td>
                      <td className="py-2.5 pl-2 text-right text-slate-500">
                        ${row.receiverCostUsd}/unit
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="text-[11px] text-slate-500 leading-relaxed pt-1">
              <strong>CAPEX:</strong> Equipment + Mast/Site + Installation & Commissioning. <br />
              <strong>5-Year OPEX:</strong> Electricity + Maintenance + Spectrum Licences + Operational Staffing.
            </div>
          </PanelCard>

          <div className="lg:col-span-5">
            <TCOChart rows={tcoBreakdown} />
          </div>
        </div>
      </section>

      {/* 03 IMPLEMENTATION & MAINTENANCE COMPLEXITY */}
      <section className="space-y-3">
        <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
          03 · IMPLEMENTATION & MAINTENANCE COMPLEXITY (SCALE 1–5)
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <PanelCard className="p-4 space-y-2 border-l-4 border-l-amber-500">
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100">Rural AM (1 Site)</div>
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-500">Impl. Complexity:</span>
              <span className="font-bold text-amber-500">4 / 5</span>
            </div>
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-500">Maint. Complexity:</span>
              <span className="font-bold text-amber-500">3 / 5</span>
            </div>
            <p className="text-[11px] text-slate-500 pt-1">
              Requires tall &gt;100m guyed tower and extensive buried radial copper ground screen. Centralized at 1 road-connected site.
            </p>
          </PanelCard>

          <PanelCard className="p-4 space-y-2 border-l-4 border-l-emerald-500">
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100">Rural FM (3 Sites)</div>
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-500">Impl. Complexity:</span>
              <span className="font-bold text-emerald-500">4 / 5</span>
            </div>
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-500">Maint. Complexity:</span>
              <span className="font-bold text-red-400">4 / 5</span>
            </div>
            <p className="text-[11px] text-slate-500 pt-1">
              Antennas are compact, but building and servicing 3 isolated mountain repeater stations across rugged terrain adds heavy operational overhead.
            </p>
          </PanelCard>

          <PanelCard className="p-4 space-y-2 border-l-4 border-l-blue-500">
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100">Urban AM (1 Site)</div>
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-500">Impl. Complexity:</span>
              <span className="font-bold text-blue-500">4 / 5</span>
            </div>
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-500">Maint. Complexity:</span>
              <span className="font-bold text-blue-500">3 / 5</span>
            </div>
            <p className="text-[11px] text-slate-500 pt-1">
              Zoning, aviation safety, and land cost make erecting large medium-wave antennas near city centers difficult.
            </p>
          </PanelCard>

          <PanelCard className="p-4 space-y-2 border-l-4 border-l-cyan-500">
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100">Urban FM (1 Site)</div>
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-500">Impl. Complexity:</span>
              <span className="font-bold text-cyan-500">2 / 5 (Simplest)</span>
            </div>
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-500">Maint. Complexity:</span>
              <span className="font-bold text-cyan-500">2 / 5 (Simplest)</span>
            </div>
            <p className="text-[11px] text-slate-500 pt-1">
              Mounts on existing rooftops or Entoto TV mast. Modular solid-state spares and accessible central location.
            </p>
          </PanelCard>
        </div>
      </section>

      {/* 04 WEIGHTED MULTI-CRITERIA DECISION MATRIX */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
            04 · WEIGHTED MULTI-CRITERIA DECISION MATRIX
          </div>
          <button
            type="button"
            onClick={resetDecisionWeights}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#2A364F] bg-slate-100 dark:bg-[#161F33] hover:bg-slate-200 dark:hover:bg-[#1E293B] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset weights</span>
          </button>
        </div>

        <PanelCard className="p-5 space-y-5">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Evaluation Criteria & Weight Allocation
            </h3>
            <p className="text-xs text-slate-500">
              Adjust the criteria weighting percentages (Total: {totalWeight}%) to test sensitivity of the final recommendation.
            </p>
          </div>

          {/* Criteria Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            <div className="rounded-lg p-2.5 bg-slate-100 dark:bg-[#0D1424] border border-slate-200 dark:border-[#1E293B]">
              <div className="flex justify-between text-xs font-semibold">
                <span>Coverage & Terrain</span>
                <span className="text-blue-500">{decisionWeights.coverageWeight}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                step={5}
                value={decisionWeights.coverageWeight}
                onChange={(e) => updateWeight('coverageWeight', Number(e.target.value))}
                className="w-full mt-2 accent-blue-600"
              />
            </div>

            <div className="rounded-lg p-2.5 bg-slate-100 dark:bg-[#0D1424] border border-slate-200 dark:border-[#1E293B]">
              <div className="flex justify-between text-xs font-semibold">
                <span>5-Yr Total Cost</span>
                <span className="text-blue-500">{decisionWeights.tcoWeight}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                step={5}
                value={decisionWeights.tcoWeight}
                onChange={(e) => updateWeight('tcoWeight', Number(e.target.value))}
                className="w-full mt-2 accent-blue-600"
              />
            </div>

            <div className="rounded-lg p-2.5 bg-slate-100 dark:bg-[#0D1424] border border-slate-200 dark:border-[#1E293B]">
              <div className="flex justify-between text-xs font-semibold">
                <span>Audio Fidelity</span>
                <span className="text-blue-500">{decisionWeights.audioQualityWeight}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                step={5}
                value={decisionWeights.audioQualityWeight}
                onChange={(e) => updateWeight('audioQualityWeight', Number(e.target.value))}
                className="w-full mt-2 accent-blue-600"
              />
            </div>

            <div className="rounded-lg p-2.5 bg-slate-100 dark:bg-[#0D1424] border border-slate-200 dark:border-[#1E293B]">
              <div className="flex justify-between text-xs font-semibold">
                <span>Impl. Simplicity</span>
                <span className="text-blue-500">{decisionWeights.implSimplicityWeight}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                step={5}
                value={decisionWeights.implSimplicityWeight}
                onChange={(e) => updateWeight('implSimplicityWeight', Number(e.target.value))}
                className="w-full mt-2 accent-blue-600"
              />
            </div>

            <div className="rounded-lg p-2.5 bg-slate-100 dark:bg-[#0D1424] border border-slate-200 dark:border-[#1E293B]">
              <div className="flex justify-between text-xs font-semibold">
                <span>Maint. Simplicity</span>
                <span className="text-blue-500">{decisionWeights.maintSimplicityWeight}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                step={5}
                value={decisionWeights.maintSimplicityWeight}
                onChange={(e) => updateWeight('maintSimplicityWeight', Number(e.target.value))}
                className="w-full mt-2 accent-blue-600"
              />
            </div>
          </div>

          {/* Decision Matrix Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#1E293B] text-[10px] font-mono uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-3">Technology Option</th>
                  <th className="py-2.5 px-2 text-right">Coverage ({decisionWeights.coverageWeight}%)</th>
                  <th className="py-2.5 px-2 text-right">TCO Score ({decisionWeights.tcoWeight}%)</th>
                  <th className="py-2.5 px-2 text-right">Audio Quality ({decisionWeights.audioQualityWeight}%)</th>
                  <th className="py-2.5 px-2 text-right">Impl. Simplicity ({decisionWeights.implSimplicityWeight}%)</th>
                  <th className="py-2.5 px-2 text-right">Maint. Simplicity ({decisionWeights.maintSimplicityWeight}%)</th>
                  <th className="py-2.5 pl-3 text-right font-bold text-slate-900 dark:text-white">Weighted Score (0–10)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B] font-mono text-slate-700 dark:text-slate-300">
                <tr>
                  <td className="py-3 pr-3 font-sans font-semibold text-amber-500 dark:text-amber-400">
                    Rural Highlands · AM
                  </td>
                  <td className="py-3 px-2 text-right">{decisionEvaluation.ruralAm.coverageScore}</td>
                  <td className="py-3 px-2 text-right">{decisionEvaluation.ruralAm.tcoScore}</td>
                  <td className="py-3 px-2 text-right">{decisionEvaluation.ruralAm.audioQualityScore}</td>
                  <td className="py-3 px-2 text-right">{decisionEvaluation.ruralAm.implSimplicityScore}</td>
                  <td className="py-3 px-2 text-right">{decisionEvaluation.ruralAm.maintSimplicityScore}</td>
                  <td className="py-3 pl-3 text-right text-sm font-bold text-amber-500 dark:text-amber-400">
                    {decisionEvaluation.ruralAm.totalWeightedScore.toFixed(2)}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-3 font-sans font-semibold text-slate-500">
                    Rural Highlands · FM (3 Sites)
                  </td>
                  <td className="py-3 px-2 text-right">{decisionEvaluation.ruralFm.coverageScore}</td>
                  <td className="py-3 px-2 text-right">{decisionEvaluation.ruralFm.tcoScore}</td>
                  <td className="py-3 px-2 text-right">{decisionEvaluation.ruralFm.audioQualityScore}</td>
                  <td className="py-3 px-2 text-right">{decisionEvaluation.ruralFm.implSimplicityScore}</td>
                  <td className="py-3 px-2 text-right">{decisionEvaluation.ruralFm.maintSimplicityScore}</td>
                  <td className="py-3 pl-3 text-right text-sm font-bold text-slate-500">
                    {decisionEvaluation.ruralFm.totalWeightedScore.toFixed(2)}
                  </td>
                </tr>
                <tr className="border-t border-slate-200 dark:border-[#253248]">
                  <td className="py-3 pr-3 font-sans font-semibold text-slate-500">
                    Urban Addis · AM
                  </td>
                  <td className="py-3 px-2 text-right">{decisionEvaluation.urbanAm.coverageScore}</td>
                  <td className="py-3 px-2 text-right">{decisionEvaluation.urbanAm.tcoScore}</td>
                  <td className="py-3 px-2 text-right">{decisionEvaluation.urbanAm.audioQualityScore}</td>
                  <td className="py-3 px-2 text-right">{decisionEvaluation.urbanAm.implSimplicityScore}</td>
                  <td className="py-3 px-2 text-right">{decisionEvaluation.urbanAm.maintSimplicityScore}</td>
                  <td className="py-3 pl-3 text-right text-sm font-bold text-slate-500">
                    {decisionEvaluation.urbanAm.totalWeightedScore.toFixed(2)}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-3 font-sans font-semibold text-cyan-500 dark:text-cyan-400">
                    Urban Addis · FM
                  </td>
                  <td className="py-3 px-2 text-right">{decisionEvaluation.urbanFm.coverageScore}</td>
                  <td className="py-3 px-2 text-right">{decisionEvaluation.urbanFm.tcoScore}</td>
                  <td className="py-3 px-2 text-right">{decisionEvaluation.urbanFm.audioQualityScore}</td>
                  <td className="py-3 px-2 text-right">{decisionEvaluation.urbanFm.implSimplicityScore}</td>
                  <td className="py-3 px-2 text-right">{decisionEvaluation.urbanFm.maintSimplicityScore}</td>
                  <td className="py-3 pl-3 text-right text-sm font-bold text-cyan-500 dark:text-cyan-400">
                    {decisionEvaluation.urbanFm.totalWeightedScore.toFixed(2)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Final Recommendations Verdict Banners */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
              <div className="flex items-center gap-2 mb-1.5">
                <Award className="h-5 w-5 text-amber-500" />
                <h4 className="text-sm font-bold text-amber-400">
                  Rural Decision: Deploy AM (Medium Wave)
                </h4>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                AM achieves a weighted score of <strong>{decisionEvaluation.ruralAm.totalWeightedScore.toFixed(2)}</strong> (vs.{' '}
                {decisionEvaluation.ruralFm.totalWeightedScore.toFixed(2)} for FM). Terrain diffraction and single-site maintenance in mountainous Ethiopia outweigh high audio fidelity.
              </p>
            </div>

            <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-4">
              <div className="flex items-center gap-2 mb-1.5">
                <Award className="h-5 w-5 text-cyan-400" />
                <h4 className="text-sm font-bold text-cyan-400">
                  Urban Decision: Deploy FM (VHF Stereo)
                </h4>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                FM achieves a weighted score of <strong>{decisionEvaluation.urbanFm.totalWeightedScore.toFixed(2)}</strong> (vs.{' '}
                {decisionEvaluation.urbanAm.totalWeightedScore.toFixed(2)} for AM). Low transmit power, immunity to urban electrical static, and superior stereo audio make FM the decisive winner in Addis Ababa.
              </p>
            </div>
          </div>
        </PanelCard>
      </section>
    </div>
  );
}