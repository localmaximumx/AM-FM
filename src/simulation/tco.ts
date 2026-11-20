import {
  DecisionEvaluationResult,
  DecisionScoreDetail,
  DecisionWeightConfig,
  DecisionWinner,
  TCOAssumptions,
  TCOBreakdownRow,
  TCOColumnAssumption,
} from '../types/simulation';

/**
 * Illustrative 5-year TCO defaults for Ethiopian broadcasting scenarios.
 * All capital, operating, and consumer receiver population figures (5,000 rural,
 * 20,000 urban) are illustrative engineering assumptions—NOT verified Ethiopian
 * procurement quotations or official market surveys. Users can edit every input.
 */
export const DEFAULT_TCO_ASSUMPTIONS: TCOAssumptions = {
  ruralAm: {
    sites: 1,
    equipmentKUsd: 180,
    mastSiteKUsd: 120,
    installationKUsd: 40,
    receiverCostUsd: 15,
    estimatedReceivers: 5000,
    powerKw: 22,
    hoursPerDay: 18,
    electricityUsdPerKwh: 0.06,
    maintenancePctPerYr: 4,
    licenceKUsdPerYr: 3,
    staffKUsdPerYr: 12,
    implementationComplexity: 4, // 1-5 scale: tall guyed mast and radial ground mesh
    maintenanceComplexity: 3,    // 1-5 scale: centralized at single accessible site
  },
  ruralFm: {
    sites: 3,
    equipmentKUsd: 90,
    mastSiteKUsd: 70,
    installationKUsd: 25,
    receiverCostUsd: 18,
    estimatedReceivers: 5000,
    powerKw: 9,
    hoursPerDay: 18,
    electricityUsdPerKwh: 0.06,
    maintenancePctPerYr: 4,
    licenceKUsdPerYr: 3,
    staffKUsdPerYr: 6,
    implementationComplexity: 4, // 3 remote highland repeater stations (illustrative)
    maintenanceComplexity: 4,    // Multi-site servicing across rugged terrain
  },
  urbanAm: {
    sites: 1,
    equipmentKUsd: 60,
    mastSiteKUsd: 40,
    installationKUsd: 20,
    receiverCostUsd: 15,
    estimatedReceivers: 20000,
    powerKw: 2.5,
    hoursPerDay: 18,
    electricityUsdPerKwh: 0.06,
    maintenancePctPerYr: 4,
    licenceKUsdPerYr: 3,
    staffKUsdPerYr: 6,
    implementationComplexity: 4, // Urban mast footprint and safety zoning
    maintenanceComplexity: 3,
  },
  urbanFm: {
    sites: 1,
    equipmentKUsd: 25,
    mastSiteKUsd: 15,
    installationKUsd: 10,
    receiverCostUsd: 18,
    estimatedReceivers: 20000,
    powerKw: 0.4,
    hoursPerDay: 18,
    electricityUsdPerKwh: 0.06,
    maintenancePctPerYr: 4,
    licenceKUsdPerYr: 3,
    staffKUsdPerYr: 6,
    implementationComplexity: 2, // Compact rooftop or shared tower mount
    maintenanceComplexity: 2,    // Modular solid-state transmitter
  },
};

export const DEFAULT_DECISION_WEIGHTS: DecisionWeightConfig = {
  coverageWeight: 30,
  tcoWeight: 25,
  audioQualityWeight: 20,
  implSimplicityWeight: 15,
  maintSimplicityWeight: 10,
};

export interface DecisionCriterionMeta {
  key: keyof DecisionWeightConfig;
  scoreKey: keyof Omit<DecisionScoreDetail, 'totalWeightedScore'>;
  label: string;
  meaning: string;
  basisType: 'Engineering Judgement (Illustrative)' | 'Model-Derived (Live TCO)';
  basisDetail: string;
}

export const DECISION_CRITERIA_METADATA: DecisionCriterionMeta[] = [
  {
    key: 'coverageWeight',
    scoreKey: 'coverageScore',
    label: 'Coverage & Terrain',
    meaning: 'Ability to reach dispersed or obstructed listeners reliably given local topography and propagation physics.',
    basisType: 'Engineering Judgement (Illustrative)',
    basisDetail:
      'Rural: AM 9.2 (MW groundwave diffracts over ridges depending on ground conductivity & power) vs. FM 4.5 (VHF line-of-sight shadowing requires repeaters). Urban: FM 9.5 (elevated line-of-sight basin coverage) vs. AM 6.0 (urban building shielding & noise floor).',
  },
  {
    key: 'tcoWeight',
    scoreKey: 'tcoScore',
    label: '5-Yr Total Cost',
    meaning: 'Relative economic efficiency over 5 years (lower cost earns a higher score on a 1–10 scale).',
    basisType: 'Model-Derived (Live TCO)',
    basisDetail:
      'Computed dynamically from the editable 5-year TCO table: Score = clamp(1..10, 10 × (1 − Cost / (1.25 × MaxScenarioCost))). Updates immediately when any CAPEX, OPEX, or receiver assumption changes.',
  },
  {
    key: 'audioQualityWeight',
    scoreKey: 'audioQualityScore',
    label: 'Audio Fidelity & Noise Rejection',
    meaning: 'Perceived audio clarity, stereo capability, and resilience to man-made amplitude noise above threshold.',
    basisType: 'Engineering Judgement (Illustrative)',
    basisDetail:
      'Rural: FM 8.5 vs. AM 5.0 (narrower voice bandwidth, envelope noise). Urban: FM 9.2 (high-fidelity stereo + limiter suppression of amplitude static) vs. AM 4.0 (higher urban electrical noise floor).',
  },
  {
    key: 'implSimplicityWeight',
    scoreKey: 'implSimplicityScore',
    label: 'Implementation Simplicity',
    meaning: 'Ease of initial civil works, antenna siting, power hookup, and commissioning (inverted from 1–5 complexity).',
    basisType: 'Engineering Judgement (Illustrative)',
    basisDetail:
      'Derived from each scenario’s 1–5 implementation complexity rating: Score = (6 − Complexity) × 2. Higher complexity (tall AM masts or multi-site mountain FM repeaters) yields lower simplicity scores.',
  },
  {
    key: 'maintSimplicityWeight',
    scoreKey: 'maintSimplicityScore',
    label: 'Maintenance Simplicity',
    meaning: 'Long-term ease of servicing transmitters, backup power, and remote access over 5 years.',
    basisType: 'Engineering Judgement (Illustrative)',
    basisDetail:
      'Derived from each scenario’s 1–5 maintenance complexity rating: Score = (6 − Complexity) × 2. Multi-site mountain access lowers Rural FM simplicity; modular urban FM units score highest.',
  },
];

export function calculateColumnTCO(
  id: TCOBreakdownRow['id'],
  label: string,
  scenario: 'Rural' | 'Urban',
  technology: 'AM' | 'FM',
  col: TCOColumnAssumption
): TCOBreakdownRow {
  const sites = Math.max(0, col.sites);
  const installationKUsd = sites * Math.max(0, col.installationKUsd);
  const capexKUsd =
    sites * (Math.max(0, col.equipmentKUsd) + Math.max(0, col.mastSiteKUsd)) + installationKUsd;

  const energyKUsd =
    (sites *
      Math.max(0, col.powerKw) *
      Math.max(0, col.hoursPerDay) *
      365 *
      Math.max(0, col.electricityUsdPerKwh) *
      5) /
    1000;
  const maintenanceKUsd = capexKUsd * (Math.max(0, col.maintenancePctPerYr) / 100) * 5;
  const licenceKUsd = sites * Math.max(0, col.licenceKUsdPerYr) * 5;
  const staffKUsd = sites * Math.max(0, col.staffKUsdPerYr) * 5;

  const opex5YrKUsd = energyKUsd + maintenanceKUsd + licenceKUsd + staffKUsd;
  const total5YrKUsd = capexKUsd + opex5YrKUsd;

  const receiverCostUsd = Math.max(0, col.receiverCostUsd);
  const estimatedReceivers = Math.max(0, Math.round(col.estimatedReceivers ?? 0));
  const receiverDistributionKUsd = (estimatedReceivers * receiverCostUsd) / 1000;
  const combined5YrKUsd = total5YrKUsd + receiverDistributionKUsd;
  const avgPerYrKUsd = total5YrKUsd / 5;

  return {
    id,
    label,
    scenario,
    technology,
    capexKUsd,
    installationKUsd,
    opex5YrKUsd,
    energyKUsd,
    maintenanceKUsd,
    licenceKUsd,
    staffKUsd,
    total5YrKUsd,
    estimatedReceivers,
    receiverDistributionKUsd,
    combined5YrKUsd,
    avgPerYrKUsd,
    receiverCostUsd,
    implementationComplexity: Math.max(1, Math.min(5, col.implementationComplexity)),
    maintenanceComplexity: Math.max(1, Math.min(5, col.maintenanceComplexity)),
  };
}

export function calculateAllTCO(assumptions: TCOAssumptions): TCOBreakdownRow[] {
  return [
    calculateColumnTCO('ruralAm', 'Rural · AM', 'Rural', 'AM', assumptions.ruralAm),
    calculateColumnTCO('ruralFm', 'Rural · FM', 'Rural', 'FM', assumptions.ruralFm),
    calculateColumnTCO('urbanAm', 'Urban · AM', 'Urban', 'AM', assumptions.urbanAm),
    calculateColumnTCO('urbanFm', 'Urban · FM', 'Urban', 'FM', assumptions.urbanFm),
  ];
}

function determineWinner(amScore: number, fmScore: number, isValid: boolean): DecisionWinner {
  if (!isValid) return 'NONE';
  if (Math.abs(amScore - fmScore) < 1e-6) return 'TIE';
  return amScore > fmScore ? 'AM' : 'FM';
}

export function evaluateDecisionMatrix(
  breakdown: TCOBreakdownRow[],
  weights: DecisionWeightConfig = DEFAULT_DECISION_WEIGHTS,
  includeReceiversInCost = false
): DecisionEvaluationResult {
  const rowMap = new Map(breakdown.map((r) => [r.id, r]));

  const ruralAmRow = rowMap.get('ruralAm')!;
  const ruralFmRow = rowMap.get('ruralFm')!;
  const urbanAmRow = rowMap.get('urbanAm')!;
  const urbanFmRow = rowMap.get('urbanFm')!;

  const safeWeights: DecisionWeightConfig = {
    coverageWeight: Math.max(0, Number.isFinite(weights.coverageWeight) ? weights.coverageWeight : 0),
    tcoWeight: Math.max(0, Number.isFinite(weights.tcoWeight) ? weights.tcoWeight : 0),
    audioQualityWeight: Math.max(
      0,
      Number.isFinite(weights.audioQualityWeight) ? weights.audioQualityWeight : 0
    ),
    implSimplicityWeight: Math.max(
      0,
      Number.isFinite(weights.implSimplicityWeight) ? weights.implSimplicityWeight : 0
    ),
    maintSimplicityWeight: Math.max(
      0,
      Number.isFinite(weights.maintSimplicityWeight) ? weights.maintSimplicityWeight : 0
    ),
  };

  const totalWeight =
    safeWeights.coverageWeight +
    safeWeights.tcoWeight +
    safeWeights.audioQualityWeight +
    safeWeights.implSimplicityWeight +
    safeWeights.maintSimplicityWeight;
  const isValidWeights = totalWeight > 0;

  const normalizedWeights: DecisionWeightConfig = isValidWeights
    ? {
        coverageWeight: Number(((safeWeights.coverageWeight / totalWeight) * 100).toFixed(1)),
        tcoWeight: Number(((safeWeights.tcoWeight / totalWeight) * 100).toFixed(1)),
        audioQualityWeight: Number(((safeWeights.audioQualityWeight / totalWeight) * 100).toFixed(1)),
        implSimplicityWeight: Number(((safeWeights.implSimplicityWeight / totalWeight) * 100).toFixed(1)),
        maintSimplicityWeight: Number(((safeWeights.maintSimplicityWeight / totalWeight) * 100).toFixed(1)),
      }
    : {
        coverageWeight: 0,
        tcoWeight: 0,
        audioQualityWeight: 0,
        implSimplicityWeight: 0,
        maintSimplicityWeight: 0,
      };

  const costOf = (row: TCOBreakdownRow) =>
    includeReceiversInCost ? row.combined5YrKUsd : row.total5YrKUsd;

  const ruralMaxCost = Math.max(costOf(ruralAmRow), costOf(ruralFmRow), 1);
  const urbanMaxCost = Math.max(costOf(urbanAmRow), costOf(urbanFmRow), 1);

  const scoreFromComplexity = (c: number) => Math.max(1, Math.min(10, Math.round((6 - c) * 2)));

  const computeScore = (
    row: TCOBreakdownRow,
    coverageScore: number,
    audioQualityScore: number,
    maxCost: number
  ): DecisionScoreDetail => {
    const costVal = costOf(row);
    const tcoScore = Math.max(
      1,
      Math.min(10, Number((10 * (1 - costVal / (maxCost * 1.25))).toFixed(1)))
    );
    const implSimplicityScore = scoreFromComplexity(row.implementationComplexity);
    const maintSimplicityScore = scoreFromComplexity(row.maintenanceComplexity);

    const totalWeightedScore = isValidWeights
      ? Number(
          (
            (coverageScore * safeWeights.coverageWeight +
              tcoScore * safeWeights.tcoWeight +
              audioQualityScore * safeWeights.audioQualityWeight +
              implSimplicityScore * safeWeights.implSimplicityWeight +
              maintSimplicityScore * safeWeights.maintSimplicityWeight) /
            totalWeight
          ).toFixed(2)
        )
      : 0;

    return {
      coverageScore,
      tcoScore,
      audioQualityScore,
      implSimplicityScore,
      maintSimplicityScore,
      totalWeightedScore,
    };
  };

  // Illustrative engineering judgement scores for coverage & audio quality
  const ruralAmScore = computeScore(ruralAmRow, 9.2, 5.0, ruralMaxCost);
  const ruralFmScore = computeScore(ruralFmRow, 4.5, 8.5, ruralMaxCost);

  const urbanAmScore = computeScore(urbanAmRow, 6.0, 4.0, urbanMaxCost);
  const urbanFmScore = computeScore(urbanFmRow, 9.5, 9.2, urbanMaxCost);

  return {
    weights: safeWeights,
    normalizedWeights,
    totalWeight,
    isValidWeights,
    includeReceiversInCost,
    ruralAm: ruralAmScore,
    ruralFm: ruralFmScore,
    urbanAm: urbanAmScore,
    urbanFm: urbanFmScore,
    ruralWinner: determineWinner(
      ruralAmScore.totalWeightedScore,
      ruralFmScore.totalWeightedScore,
      isValidWeights
    ),
    urbanWinner: determineWinner(
      urbanAmScore.totalWeightedScore,
      urbanFmScore.totalWeightedScore,
      isValidWeights
    ),
  };
}
