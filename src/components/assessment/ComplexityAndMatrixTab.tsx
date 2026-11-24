import React, { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, RotateCcw, Sliders } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSimulation } from '../../hooks/useSimulation';
import { PanelCard } from '../common/UIPrimitives';
import {
  AssessmentScenarioId,
  AssessmentTechId,
  COMPLEXITY_ASSESSMENT_DATA,
  COMPLEXITY_SCALE_LABELS,
  DECISION_CRITERIA_SPECS,
  DecisionCriterionKey,
  RATING_SCALE_LABELS,
  ScenarioDecisionEvaluation,
  ScenarioDecisionInputs,
} from '../../simulation/assessment';

function complexityTone(rating: 1 | 2 | 3 | 4 | 5): string {
  if (rating <= 2) return 'text-emerald-600 dark:text-emerald-400';
  if (rating === 3) return 'text-amber-600 dark:text-amber-400';
  return 'text-rose-600 dark:text-rose-400';
}

export function ComplexityAndMatrixTab({
  decisionInputs,
  ruralEval,
  urbanEval,
  onUpdateWeight,
  onUpdateRating,
  onResetMatrix,
}: {
  decisionInputs: Record<AssessmentScenarioId, ScenarioDecisionInputs>;
  ruralEval: ScenarioDecisionEvaluation;
  urbanEval: ScenarioDecisionEvaluation;
  onUpdateWeight: (
    scenario: AssessmentScenarioId,
    criterion: DecisionCriterionKey,
    weight: number
  ) => void;
  onUpdateRating: (
    scenario: AssessmentScenarioId,
    tech: AssessmentTechId,
    criterion: DecisionCriterionKey,
    rating: number
  ) => void;
  onResetMatrix: (scenario: AssessmentScenarioId) => void;
}) {
  const { theme } = useSimulation();
  const isDark = theme === 'dark';

  const [activeScenario, setActiveScenario] = useState<AssessmentScenarioId>('rural');
  const [assumptionsOpen, setAssumptionsOpen] = useState<boolean>(false);

  const currentInputs = decisionInputs[activeScenario];
  const currentEval = activeScenario === 'rural' ? ruralEval : urbanEval;

  const gridStroke = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = '#64748B';
  const tooltipBg = isDark ? '#0D1424' : '#FFFFFF';
  const tooltipBorder = isDark ? '#2A364F' : '#CBD5E1';

  const criterionChartData = currentEval.rows.map((row) => ({
    name: row.shortLabel,
    AM: row.amRating,
    FM: row.fmRating,
  }));

  const winnerSummary = (() => {
    if (!currentEval.isValidWeights || currentEval.winner === 'NONE') {
      return {
        headline: 'No Recommendation (Total Weight = 0%)',
        detail:
          'Assign at least one positive criterion weight above to calculate weighted scores and determine a recommended technology.',
        toneClass: 'border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-200',
      };
    }
    const driversText =
      currentEval.topDrivers.length > 0
        ? currentEval.topDrivers.join(' and ')
        : 'the active criteria';
    if (currentEval.winner === 'TIE') {
      return {
        headline: `Tie: AM and FM Score Equally (${currentEval.amWeightedScoreOutOf5.toFixed(2)} / 5.00 · ${currentEval.amScoreOutOf100.toFixed(1)} / 100)`,
        detail: `Under your current weights and ratings, AM and FM are tied. Local terrain surveys, ECA frequency availability, and receiver surveys should break the tie.`,
        toneClass: 'border-blue-500/35 bg-blue-500/10 text-blue-900 dark:text-blue-200',
      };
    }
    if (currentEval.winner === 'AM') {
      return {
        headline: `AM Scores Higher (${currentEval.amWeightedScoreOutOf5.toFixed(2)} vs. ${currentEval.fmWeightedScoreOutOf5.toFixed(2)} out of 5 · ${currentEval.amScoreOutOf100.toFixed(1)} vs. ${currentEval.fmScoreOutOf100.toFixed(1)} / 100)`,
        detail: `AM leads by +${currentEval.marginOutOf5.toFixed(2)} points (+${currentEval.marginOutOf100.toFixed(1)}/100), driven primarily by ${driversText} under the active assumptions.`,
        toneClass: 'border-amber-500/35 bg-amber-500/10 text-amber-900 dark:text-amber-200',
      };
    }
    return {
      headline: `FM Scores Higher (${currentEval.fmWeightedScoreOutOf5.toFixed(2)} vs. ${currentEval.amWeightedScoreOutOf5.toFixed(2)} out of 5 · ${currentEval.fmScoreOutOf100.toFixed(1)} vs. ${currentEval.amScoreOutOf100.toFixed(1)} / 100)`,
      detail: `FM leads by +${currentEval.marginOutOf5.toFixed(2)} points (+${currentEval.marginOutOf100.toFixed(1)}/100), driven primarily by ${driversText} under the active assumptions.`,
      toneClass: 'border-cyan-500/35 bg-cyan-500/10 text-cyan-900 dark:text-cyan-200',
    };
  })();

  return (
    <div className="space-y-6">
      {/* SECTION A: IMPLEMENTATION & MAINTENANCE COMPLEXITY (1-5 SCALE) */}
      <PanelCard className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-[#1E293B] pb-3.5">
          <div>
            <h3 className="text-[15.5px] font-semibold text-slate-900 dark:text-slate-100">
              Implementation &amp; Routine Maintenance Complexity (1–5 Scale)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Complexity is scenario-dependent—never a fixed universal constant. Ratings reflect the assumed transmitter architecture, site count, antenna/ground system, ECA coordination, spares, and technician availability.
            </p>
          </div>
          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            1 Very easy · 2 Easy · 3 Moderate · 4 Difficult · 5 Very difficult
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {COMPLEXITY_ASSESSMENT_DATA.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50/60 dark:bg-[#0D1424] p-4 space-y-3"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {item.label}
                  </h4>
                  <div className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {item.sitesContext}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-lg border border-slate-200/80 dark:border-[#1E293B] bg-white dark:bg-[#111827] px-3 py-2">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Initial Implementation
                  </div>
                  <div
                    className={`text-sm font-mono tabular-nums font-semibold mt-0.5 ${complexityTone(
                      item.implementationRating
                    )}`}
                  >
                    {item.implementationRating} / 5 ·{' '}
                    <span className="font-sans font-medium text-xs">
                      {COMPLEXITY_SCALE_LABELS[item.implementationRating]}
                    </span>
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200/80 dark:border-[#1E293B] bg-white dark:bg-[#111827] px-3 py-2">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Routine Maintenance
                  </div>
                  <div
                    className={`text-sm font-mono tabular-nums font-semibold mt-0.5 ${complexityTone(
                      item.maintenanceRating
                    )}`}
                  >
                    {item.maintenanceRating} / 5 ·{' '}
                    <span className="font-sans font-medium text-xs">
                      {COMPLEXITY_SCALE_LABELS[item.maintenanceRating]}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <p>
                  <strong className="font-semibold text-slate-800 dark:text-slate-200">
                    Deployment:
                  </strong>{' '}
                  {item.implementationDrivers}
                </p>
                <p>
                  <strong className="font-semibold text-slate-800 dark:text-slate-200">
                    Maintenance:
                  </strong>{' '}
                  {item.maintenanceDrivers}
                </p>
                <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                  <strong className="font-semibold text-slate-700 dark:text-slate-300">
                    Skills &amp; Spares:
                  </strong>{' '}
                  {item.personnelAndSpares}
                </p>
              </div>
            </div>
          ))}
        </div>
      </PanelCard>

      {/* SECTION B: INTERACTIVE WEIGHTED ENGINEERING DECISION MATRIX */}
      <PanelCard className="p-4 sm:p-5 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-[15.5px] font-semibold text-slate-900 dark:text-slate-100">
              Interactive Weighted Engineering Decision Matrix
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Evaluates AM and FM separately for Rural and Urban Ethiopia on a 1–5 scale where{' '}
              <strong className="font-semibold text-slate-700 dark:text-slate-300">
                higher always means better
              </strong>{' '}
              (lower cost, lower power draw, and lower complexity earn higher scores).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#253248] bg-slate-100 dark:bg-[#0D1424] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setActiveScenario('rural')}
                className={`rounded-md px-3 py-1.5 font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  activeScenario === 'rural'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Rural / Wide-Area
              </button>
              <button
                type="button"
                onClick={() => setActiveScenario('urban')}
                className={`rounded-md px-3 py-1.5 font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  activeScenario === 'urban'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Urban / Community
              </button>
            </div>

            <button
              type="button"
              onClick={() => onResetMatrix(activeScenario)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#2A364F] bg-slate-100 dark:bg-[#161F33] hover:bg-slate-200 dark:hover:bg-[#1E293B] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset {activeScenario === 'rural' ? 'Rural' : 'Urban'} defaults</span>
            </button>
          </div>
        </div>

        {/* Dynamic Winner Banner & Visualizations Shown First */}
        <div className={`rounded-xl border p-4 space-y-1.5 ${winnerSummary.toneClass}`}>
          <div className="text-sm font-bold">{winnerSummary.headline}</div>
          <p className="text-xs sm:text-[13px] leading-relaxed opacity-90">
            {winnerSummary.detail}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Criterion Rating Comparison Bar Chart */}
          <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50/50 dark:bg-[#0B1220] p-4 space-y-2 min-w-0">
            <h4 className="text-xs sm:text-[13px] font-semibold text-slate-800 dark:text-slate-100">
              Individual Criterion Ratings (1–5 Scale · Higher Is Better)
            </h4>
            <div className="h-[235px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={criterionChartData}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
                  barGap={3}
                >
                  <CartesianGrid stroke={gridStroke} strokeDasharray="2 3" horizontal={false} />
                  <XAxis
                    type="number"
                    domain={[0, 5]}
                    ticks={[1, 2, 3, 4, 5]}
                    tick={{ fill: tickColor, fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                    axisLine={{ stroke: gridStroke }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={96}
                    tick={{ fill: tickColor, fontSize: 11 }}
                    axisLine={{ stroke: gridStroke }}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: tooltipBg,
                      borderColor: tooltipBorder,
                      borderRadius: '8px',
                      fontSize: '11.5px',
                      fontFamily: 'JetBrains Mono, monospace',
                    }}
                    formatter={(value, name) => [`${Number(value ?? 0)} / 5`, String(name ?? '')]}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="AM" name="AM Rating" fill="#F59E0B" radius={[0, 4, 4, 0]} isAnimationActive={false} />
                  <Bar dataKey="FM" name="FM Rating" fill="#06B6D4" radius={[0, 4, 4, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Side-by-Side Scenario Weighted Score Summary */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50/50 dark:bg-[#0B1220] p-4 flex flex-col justify-between space-y-4">
            <div className="space-y-3.5">
              <h4 className="text-xs sm:text-[13px] font-semibold text-slate-800 dark:text-slate-100">
                Both Scenarios Live Scoreboard (Normalized / 100)
              </h4>

              {[
                { label: 'Rural / Wide-Area', ev: ruralEval },
                { label: 'Urban / Community', ev: urbanEval },
              ].map((block) => (
                <div key={block.label} className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {block.label}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      Winner: <strong className="text-slate-900 dark:text-white">{block.ev.winner}</strong>
                    </span>
                  </div>

                  {/* AM bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-mono tabular-nums">
                      <span className="text-amber-700 dark:text-amber-400">AM</span>
                      <span className="text-slate-700 dark:text-slate-200">
                        {block.ev.amScoreOutOf100.toFixed(1)} / 100 ({block.ev.amWeightedScoreOutOf5.toFixed(2)}/5)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-[#1E293B] overflow-hidden">
                      <div
                        className="h-full bg-amber-500 transition-all duration-200"
                        style={{ width: `${Math.min(100, block.ev.amScoreOutOf100)}%` }}
                      />
                    </div>
                  </div>

                  {/* FM bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-mono tabular-nums">
                      <span className="text-cyan-700 dark:text-cyan-400">FM</span>
                      <span className="text-slate-700 dark:text-slate-200">
                        {block.ev.fmScoreOutOf100.toFixed(1)} / 100 ({block.ev.fmWeightedScoreOutOf5.toFixed(2)}/5)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-[#1E293B] overflow-hidden">
                      <div
                        className="h-full bg-cyan-500 transition-all duration-200"
                        style={{ width: `${Math.min(100, block.ev.fmScoreOutOf100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <p className="text-[11.5px] text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-[#1E293B] pt-2.5 leading-relaxed">
              Expand <strong>Adjust Decision Assumptions</strong> below to modify criterion weights or individual AM/FM ratings and test sensitivity.
            </p>
          </div>
        </div>

        {/* Collapsible Editable Weights & Ratings Drawer (Initially Collapsed) */}
        <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50/40 dark:bg-[#0B1220]/70 overflow-hidden">
          <button
            type="button"
            onClick={() => setAssumptionsOpen((v) => !v)}
            aria-expanded={assumptionsOpen}
            className="w-full flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-100/70 dark:hover:bg-[#131B2E]/60 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Sliders className="h-4 w-4 text-blue-500 shrink-0" />
              <div>
                <div className="text-xs sm:text-[13.5px] font-semibold text-slate-900 dark:text-slate-100">
                  Adjust Decision Assumptions
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Customize criterion weights (%) and 1–5 AM/FM ratings for {activeScenario === 'rural' ? 'Rural / Wide-Area' : 'Urban / Community'}
                </div>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-[#2A364F] bg-white dark:bg-[#161F33] px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0">
              <span>{assumptionsOpen ? 'Hide editor' : 'Edit weights & ratings'}</span>
              {assumptionsOpen ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </span>
          </button>

          {assumptionsOpen && (
            <div className="border-t border-slate-200 dark:border-[#1E293B] p-4 space-y-4 bg-white dark:bg-[#111827]">
              {/* Formula, Rating Legend & Normalization Status */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50/70 dark:bg-[#0B1220] px-3.5 py-2.5 text-xs">
                <div className="text-slate-600 dark:text-slate-300">
                  <span className="font-mono text-blue-600 dark:text-blue-400 font-semibold">
                    Weighted Score = Σ(wᵢ × rᵢ) / Σwᵢ
                  </span>{' '}
                  <span className="text-slate-400">·</span> Scale: 1 Very poor · 2 Poor · 3 Moderate · 4 Good · 5 Excellent
                </div>
                <div className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
                  Raw Weight Sum:{' '}
                  <strong
                    className={
                      !currentEval.isValidWeights
                        ? 'text-red-500'
                        : currentEval.wasNormalized
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                    }
                  >
                    {currentEval.totalRawWeight.toFixed(0)}%
                  </strong>
                  {currentEval.wasNormalized && (
                    <span className="font-sans text-[11px] text-amber-600 dark:text-amber-400 ml-1.5">
                      (auto-normalized to 100%)
                    </span>
                  )}
                </div>
              </div>

              {!currentEval.isValidWeights && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-3 text-xs text-amber-800 dark:text-amber-200">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    <strong>Total weight is 0%.</strong> Set at least one criterion weight above 0% to compute normalized AM and FM scores.
                  </span>
                </div>
              )}

              {/* Interactive Scoring Table */}
              <div className="overflow-x-auto -mx-1 px-1">
                <table className="w-full min-w-[760px] text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-[#1E293B] text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 pr-3">Criterion</th>
                      <th className="py-2.5 px-2.5 w-[150px]">Weight (%)</th>
                      <th className="py-2.5 px-2 text-right whitespace-nowrap">Eff. %</th>
                      <th className="py-2.5 px-2.5 text-center text-amber-700 dark:text-amber-400 whitespace-nowrap">
                        AM Rating (1–5)
                      </th>
                      <th className="py-2.5 px-2.5 text-center text-cyan-700 dark:text-cyan-400 whitespace-nowrap">
                        FM Rating (1–5)
                      </th>
                      <th className="py-2.5 px-2 text-right text-amber-700 dark:text-amber-400 whitespace-nowrap">
                        AM Contrib.
                      </th>
                      <th className="py-2.5 pl-2 text-right text-cyan-700 dark:text-cyan-400 whitespace-nowrap">
                        FM Contrib.
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]">
                    {DECISION_CRITERIA_SPECS.map((spec) => {
                      const row = currentEval.rows.find((r) => r.key === spec.key)!;
                      const rawWeight = currentInputs.weights[spec.key];
                      const amRating = currentInputs.amRatings[spec.key];
                      const fmRating = currentInputs.fmRatings[spec.key];
                      return (
                        <tr key={spec.key} className="hover:bg-slate-50/50 dark:hover:bg-[#131B2E]/40">
                          <td className="py-2.5 pr-3">
                            <div className="font-semibold text-slate-800 dark:text-slate-200">
                              {spec.label}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {spec.higherMeans}
                            </div>
                          </td>

                          <td className="py-2.5 px-2.5">
                            <div className="flex items-center gap-2">
                              <input
                                type="range"
                                min={0}
                                max={60}
                                step={1}
                                aria-label={`${spec.label} weight slider`}
                                value={Math.min(60, rawWeight)}
                                onChange={(e) =>
                                  onUpdateWeight(activeScenario, spec.key, Number(e.target.value))
                                }
                                className="lab-slider w-20"
                                style={{ ['--slider-accent' as string]: '#3B82F6' }}
                              />
                              <input
                                type="number"
                                min={0}
                                max={100}
                                step={1}
                                aria-label={`${spec.label} weight percent`}
                                value={rawWeight}
                                onChange={(e) => {
                                  const v = parseFloat(e.target.value);
                                  onUpdateWeight(
                                    activeScenario,
                                    spec.key,
                                    Number.isNaN(v) ? 0 : Math.max(0, Math.min(100, v))
                                  );
                                }}
                                className="w-14 rounded-md border border-slate-200 dark:border-[#253248] bg-slate-50 dark:bg-[#0B111E] px-2 py-1 text-right font-mono tabular-nums text-xs text-slate-900 dark:text-slate-100"
                              />
                            </div>
                          </td>

                          <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                            {row.normalizedWeightPct.toFixed(1)}%
                          </td>

                          <td className="py-2.5 px-2.5">
                            <div className="flex items-center justify-center gap-1">
                              {([1, 2, 3, 4, 5] as const).map((val) => (
                                <button
                                  key={val}
                                  type="button"
                                  onClick={() => onUpdateRating(activeScenario, 'am', spec.key, val)}
                                  title={`AM ${spec.label}: ${val} (${RATING_SCALE_LABELS[val]})`}
                                  className={`h-7 w-7 rounded-md font-mono text-xs font-semibold transition-colors cursor-pointer ${
                                    amRating === val
                                      ? 'bg-amber-500 text-slate-950'
                                      : 'border border-slate-200 dark:border-[#253248] bg-white dark:bg-[#0B111E] text-slate-600 dark:text-slate-400 hover:border-amber-400'
                                  }`}
                                >
                                  {val}
                                </button>
                              ))}
                            </div>
                          </td>

                          <td className="py-2.5 px-2.5">
                            <div className="flex items-center justify-center gap-1">
                              {([1, 2, 3, 4, 5] as const).map((val) => (
                                <button
                                  key={val}
                                  type="button"
                                  onClick={() => onUpdateRating(activeScenario, 'fm', spec.key, val)}
                                  title={`FM ${spec.label}: ${val} (${RATING_SCALE_LABELS[val]})`}
                                  className={`h-7 w-7 rounded-md font-mono text-xs font-semibold transition-colors cursor-pointer ${
                                    fmRating === val
                                      ? 'bg-cyan-500 text-slate-950'
                                      : 'border border-slate-200 dark:border-[#253248] bg-white dark:bg-[#0B111E] text-slate-600 dark:text-slate-400 hover:border-cyan-400'
                                  }`}
                                >
                                  {val}
                                </button>
                              ))}
                            </div>
                          </td>

                          <td className="py-2.5 px-2 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400">
                            {row.amWeightedContribution.toFixed(2)}
                          </td>
                          <td className="py-2.5 pl-2 text-right font-mono tabular-nums text-cyan-700 dark:text-cyan-400">
                            {row.fmWeightedContribution.toFixed(2)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-slate-200 dark:border-[#253248] bg-slate-50/80 dark:bg-[#0F172A]/80 font-semibold">
                      <td className="py-2.5 pr-3 text-slate-900 dark:text-white">
                        Total Weighted Score (Out of 5.00 · Normalized / 100)
                      </td>
                      <td className="py-2.5 px-2.5 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        Raw: {currentEval.totalRawWeight.toFixed(0)}%
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {currentEval.isValidWeights ? '100.0%' : '0.0%'}
                      </td>
                      <td className="py-2.5 px-2.5 text-center font-mono tabular-nums text-amber-700 dark:text-amber-400">
                        {currentEval.amScoreOutOf100.toFixed(1)} / 100
                      </td>
                      <td className="py-2.5 px-2.5 text-center font-mono tabular-nums text-cyan-700 dark:text-cyan-400">
                        {currentEval.fmScoreOutOf100.toFixed(1)} / 100
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400">
                        {currentEval.amWeightedScoreOutOf5.toFixed(2)}
                      </td>
                      <td className="py-2.5 pl-2 text-right font-mono tabular-nums text-cyan-700 dark:text-cyan-400">
                        {currentEval.fmWeightedScoreOutOf5.toFixed(2)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}
        </div>
      </PanelCard>
    </div>
  );
}
