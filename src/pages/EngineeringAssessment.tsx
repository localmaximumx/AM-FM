import React, { useMemo, useState } from 'react';
import {
  BookCheck,
  Calculator,
  Compass,
  MapPin,
  Scale,
} from 'lucide-react';
import {
  AssessmentOptionId,
  AssessmentScenarioId,
  AssessmentTechId,
  calculateAllEtbTco,
  DecisionCriterionKey,
  DEFAULT_ETB_COST_ASSUMPTIONS,
  DEFAULT_SCENARIO_DECISION_INPUTS,
  EtbCostAssumption,
  EtbCostAssumptionsMap,
  evaluateScenarioDecision,
  ScenarioDecisionInputs,
} from '../simulation/assessment';
import { UseCasesTab } from '../components/assessment/UseCasesTab';
import { CostAndTcoTab } from '../components/assessment/CostAndTcoTab';
import { ComplexityAndMatrixTab } from '../components/assessment/ComplexityAndMatrixTab';
import {
  FinalRecommendationTab,
  SourcesAndLimitationsTab,
} from '../components/assessment/RecommendationAndSourcesTab';

type AssessmentTabId =
  | 'use-cases'
  | 'cost-tco'
  | 'complexity-matrix'
  | 'recommendation'
  | 'sources';

const ASSESSMENT_TABS: {
  id: AssessmentTabId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'use-cases', label: 'Ethiopian Use Cases', shortLabel: 'Use Cases', icon: MapPin },
  { id: 'cost-tco', label: 'Cost & 5-Yr TCO (ETB)', shortLabel: 'Cost & TCO', icon: Calculator },
  {
    id: 'complexity-matrix',
    label: 'Complexity & Decision Matrix',
    shortLabel: 'Matrix',
    icon: Scale,
  },
  {
    id: 'recommendation',
    label: 'Final Recommendation',
    shortLabel: 'Verdict',
    icon: Compass,
  },
  { id: 'sources', label: 'Sources & Limitations', shortLabel: 'Sources', icon: BookCheck },
];

export function EngineeringAssessment() {
  const [activeTab, setActiveTab] = useState<AssessmentTabId>('use-cases');

  // Interactive ETB CAPEX/OPEX/TCO state
  const [costAssumptions, setCostAssumptions] = useState<EtbCostAssumptionsMap>(() => ({
    ruralAm: { ...DEFAULT_ETB_COST_ASSUMPTIONS.ruralAm },
    ruralFm: { ...DEFAULT_ETB_COST_ASSUMPTIONS.ruralFm },
    urbanAm: { ...DEFAULT_ETB_COST_ASSUMPTIONS.urbanAm },
    urbanFm: { ...DEFAULT_ETB_COST_ASSUMPTIONS.urbanFm },
  }));

  // Interactive Weighted Decision Matrix state (separate for Rural & Urban)
  const [decisionInputs, setDecisionInputs] = useState<
    Record<AssessmentScenarioId, ScenarioDecisionInputs>
  >(() => ({
    rural: {
      weights: { ...DEFAULT_SCENARIO_DECISION_INPUTS.rural.weights },
      amRatings: { ...DEFAULT_SCENARIO_DECISION_INPUTS.rural.amRatings },
      fmRatings: { ...DEFAULT_SCENARIO_DECISION_INPUTS.rural.fmRatings },
    },
    urban: {
      weights: { ...DEFAULT_SCENARIO_DECISION_INPUTS.urban.weights },
      amRatings: { ...DEFAULT_SCENARIO_DECISION_INPUTS.urban.amRatings },
      fmRatings: { ...DEFAULT_SCENARIO_DECISION_INPUTS.urban.fmRatings },
    },
  }));

  const tcoMap = useMemo(() => calculateAllEtbTco(costAssumptions), [costAssumptions]);
  const ruralEval = useMemo(
    () => evaluateScenarioDecision('rural', decisionInputs.rural),
    [decisionInputs.rural]
  );
  const urbanEval = useMemo(
    () => evaluateScenarioDecision('urban', decisionInputs.urban),
    [decisionInputs.urban]
  );

  const handleUpdateCostField = (
    optionId: AssessmentOptionId,
    field: keyof EtbCostAssumption,
    value: number
  ) => {
    setCostAssumptions((prev) => ({
      ...prev,
      [optionId]: {
        ...prev[optionId],
        [field]: value,
      },
    }));
  };

  const handleResetCosts = () => {
    setCostAssumptions({
      ruralAm: { ...DEFAULT_ETB_COST_ASSUMPTIONS.ruralAm },
      ruralFm: { ...DEFAULT_ETB_COST_ASSUMPTIONS.ruralFm },
      urbanAm: { ...DEFAULT_ETB_COST_ASSUMPTIONS.urbanAm },
      urbanFm: { ...DEFAULT_ETB_COST_ASSUMPTIONS.urbanFm },
    });
  };

  const handleUpdateWeight = (
    scenario: AssessmentScenarioId,
    criterion: DecisionCriterionKey,
    weight: number
  ) => {
    setDecisionInputs((prev) => ({
      ...prev,
      [scenario]: {
        ...prev[scenario],
        weights: {
          ...prev[scenario].weights,
          [criterion]: Math.max(0, Math.min(100, Number.isFinite(weight) ? weight : 0)),
        },
      },
    }));
  };

  const handleUpdateRating = (
    scenario: AssessmentScenarioId,
    tech: AssessmentTechId,
    criterion: DecisionCriterionKey,
    rating: number
  ) => {
    const ratingKey = tech === 'am' ? 'amRatings' : 'fmRatings';
    const clamped = Math.max(1, Math.min(5, Math.round(rating)));
    setDecisionInputs((prev) => ({
      ...prev,
      [scenario]: {
        ...prev[scenario],
        [ratingKey]: {
          ...prev[scenario][ratingKey],
          [criterion]: clamped,
        },
      },
    }));
  };

  const handleResetMatrix = (scenario: AssessmentScenarioId) => {
    setDecisionInputs((prev) => ({
      ...prev,
      [scenario]: {
        weights: { ...DEFAULT_SCENARIO_DECISION_INPUTS[scenario].weights },
        amRatings: { ...DEFAULT_SCENARIO_DECISION_INPUTS[scenario].amRatings },
        fmRatings: { ...DEFAULT_SCENARIO_DECISION_INPUTS[scenario].fmRatings },
      },
    }));
  };

  return (
    <div className="space-y-5 font-sans">
      {/* Page Header & Concise Case Study Overview */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#111827] p-4 sm:p-5 space-y-4">
        <div className="min-w-0 max-w-3xl">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Ethiopian Broadcasting Evaluation · ITU Region 1 MF/VHF · Currency: ETB
          </div>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5 text-balance">
            Engineering Assessment: AM vs. FM Broadcasting in Ethiopia
          </h2>
          <p className="text-xs sm:text-[13.5px] text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
            Connects our AM/FM simulation results to practical Ethiopian broadcasting deployment, comparing propagation coverage, 5-year ETB lifecycle costs, deployment complexity, and weighted engineering trade-offs across two representative case studies.
          </p>
        </div>

        {/* Clear Indication of the Two Case Studies */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          <div className="rounded-lg border border-slate-200/80 dark:border-[#1E293B] bg-slate-50/70 dark:bg-[#0B1220] px-3.5 py-2.5">
            <div className="text-xs font-semibold text-amber-700 dark:text-amber-400">
              Case Study A — Rural / Wide-Area Broadcasting
            </div>
            <p className="text-[11.5px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
              Dispersed highland and valley woredas where regional coverage, terrain diffraction, and single-site reach compete against multi-site FM relay networks.
            </p>
          </div>

          <div className="rounded-lg border border-slate-200/80 dark:border-[#1E293B] bg-slate-50/70 dark:bg-[#0B1220] px-3.5 py-2.5">
            <div className="text-xs font-semibold text-cyan-700 dark:text-cyan-400">
              Case Study B — Urban / Community Radio
            </div>
            <p className="text-[11.5px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
              Dense metropolitan and town centers (e.g., Addis Ababa basin) where audio clarity, noise rejection, compact rooftop siting, and listener FM handsets govern.
            </p>
          </div>
        </div>

        {/* Section Tabs */}
        <div
          role="tablist"
          aria-label="Engineering Assessment sections"
          className="flex items-center gap-1 overflow-x-auto border-t border-slate-200 dark:border-[#1E293B] pt-3 -mx-1 px-1"
        >
          {ASSESSMENT_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33] hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Tab Panel */}
      <div role="tabpanel">
        {activeTab === 'use-cases' && (
          <UseCasesTab ruralEval={ruralEval} urbanEval={urbanEval} />
        )}
        {activeTab === 'cost-tco' && (
          <CostAndTcoTab
            assumptions={costAssumptions}
            tcoMap={tcoMap}
            onUpdateField={handleUpdateCostField}
            onReset={handleResetCosts}
          />
        )}
        {activeTab === 'complexity-matrix' && (
          <ComplexityAndMatrixTab
            decisionInputs={decisionInputs}
            ruralEval={ruralEval}
            urbanEval={urbanEval}
            onUpdateWeight={handleUpdateWeight}
            onUpdateRating={handleUpdateRating}
            onResetMatrix={handleResetMatrix}
          />
        )}
        {activeTab === 'recommendation' && (
          <FinalRecommendationTab
            tcoMap={tcoMap}
            ruralEval={ruralEval}
            urbanEval={urbanEval}
          />
        )}
        {activeTab === 'sources' && <SourcesAndLimitationsTab />}
      </div>
    </div>
  );
}
