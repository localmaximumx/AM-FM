import {
  DecisionEvaluationResult,
  DecisionScoreDetail,
  DecisionWeightConfig,
  TCOAssumptions,
  TCOBreakdownRow,
  TCOColumnAssumption,
} from '../types/simulation';

/**
 * Illustrative 5-year TCO defaults for Ethiopian broadcasting scenarios.
 * Users can replace every figure with verified local quotations.
 */
export const DEFAULT_TCO_ASSUMPTIONS: TCOAssumptions = {
  ruralAm: {
    sites: 1,
    equipmentKUsd: 180,
    mastSiteKUsd: 120,
    installationKUsd: 40,
    receiverCostUsd: 15,
    powerKw: 22,
    hoursPerDay: 18,
    electricityUsdPerKwh: 0.06,
    maintenancePctPerYr: 4,
    licenceKUsdPerYr: 3,
    staffKUsdPerYr: 12,
    implementationComplexity: 4, // 1-5 scale: large mast and ground mesh
    maintenanceComplexity: 3,    // 1-5 scale: centralized at single accessible site
  },
  ruralFm: {
    sites: 3,
    equipmentKUsd: 90,
    mastSiteKUsd: 70,
    installationKUsd: 25,
    receiverCostUsd: 18,
    powerKw: 9,
    hoursPerDay: 18,
    electricityUsdPerKwh: 0.06,
    maintenancePctPerYr: 4,
    licenceKUsdPerYr: 3,
    staffKUsdPerYr: 6,
    implementationComplexity: 4, // 3 remote mountain repeater stations
    maintenanceComplexity: 4,    // Multi-site access across rugged terrain
  },
  urbanAm: {
    sites: 1,
    equipmentKUsd: 60,
    mastSiteKUsd: 40,
    installationKUsd: 20,
    receiverCostUsd: 15,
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
    powerKw: 0.4,
    hoursPerDay: 18,
    electricityUsdPerKwh: 0.06,
    maintenancePctPerYr: 4,
    licenceKUsdPerYr: 3,
    staffKUsdPerYr: 6,
    implementationComplexity: 2, // Standard rooftop or existing mast mount
    maintenanceComplexity: 2,    // Compact modular solid-state transmitter
  },
};

export const DEFAULT_DECISION_WEIGHTS: DecisionWeightConfig = {
  coverageWeight: 30,
  tcoWeight: 25,
  audioQualityWeight: 20,
  implSimplicityWeight: 15,
  maintSimplicityWeight: 10,
};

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
    avgPerYrKUsd,
    receiverCostUsd: Math.max(0, col.receiverCostUsd),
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

export function evaluateDecisionMatrix(
  breakdown: TCOBreakdownRow[],
  weights: DecisionWeightConfig = DEFAULT_DECISION_WEIGHTS
): DecisionEvaluationResult {
  const rowMap = new Map(breakdown.map((r) => [r.id, r]));

  const ruralAmRow = rowMap.get('ruralAm')!;
  const ruralFmRow = rowMap.get('ruralFm')!;
  const urbanAmRow = rowMap.get('urbanAm')!;
  const urbanFmRow = rowMap.get('urbanFm')!;

  // Cost scoring: relative to scenario max cost (lower cost -> higher score 1..10)
  const ruralMaxCost = Math.max(ruralAmRow.total5YrKUsd, ruralFmRow.total5YrKUsd, 1);
  const urbanMaxCost = Math.max(urbanAmRow.total5YrKUsd, urbanFmRow.total5YrKUsd, 1);

  const scoreFromComplexity = (c: number) => Math.max(1, Math.min(10, Math.round((6 - c) * 2)));

  const computeScore = (
    row: TCOBreakdownRow,
    coverageScore: number,
    audioQualityScore: number,
    maxCost: number
  ): DecisionScoreDetail => {
    const tcoScore = Math.max(1, Math.min(10, Number((10 * (1 - (row.total5YrKUsd / (maxCost * 1.25)))).toFixed(1))));
    const implSimplicityScore = scoreFromComplexity(row.implementationComplexity);
    const maintSimplicityScore = scoreFromComplexity(row.maintenanceComplexity);

    const totalWeight =
      weights.coverageWeight +
      weights.tcoWeight +
      weights.audioQualityWeight +
      weights.implSimplicityWeight +
      weights.maintSimplicityWeight;
    const norm = totalWeight > 0 ? totalWeight : 100;

    const totalWeightedScore = Number(
      (
        (coverageScore * weights.coverageWeight +
          tcoScore * weights.tcoWeight +
          audioQualityScore * weights.audioQualityWeight +
          implSimplicityScore * weights.implSimplicityWeight +
          maintSimplicityScore * weights.maintSimplicityWeight) /
        norm
      ).toFixed(2)
    );

    return {
      coverageScore,
      tcoScore,
      audioQualityScore,
      implSimplicityScore,
      maintSimplicityScore,
      totalWeightedScore,
    };
  };

  // Rural Highlands: AM Groundwave diffracts over mountains; FM VHF requires 3+ LOS repeaters
  const ruralAmScore = computeScore(ruralAmRow, 9.2, 5.0, ruralMaxCost);
  const ruralFmScore = computeScore(ruralFmRow, 4.5, 8.5, ruralMaxCost);

  // Urban Addis Ababa: High building density, industrial noise makes AM crackle; FM stereo is pristine
  const urbanAmScore = computeScore(urbanAmRow, 6.0, 4.0, urbanMaxCost);
  const urbanFmScore = computeScore(urbanFmRow, 9.5, 9.2, urbanMaxCost);

  return {
    weights,
    ruralAm: ruralAmScore,
    ruralFm: ruralFmScore,
    urbanAm: urbanAmScore,
    urbanFm: urbanFmScore,
    ruralWinner: ruralAmScore.totalWeightedScore >= ruralFmScore.totalWeightedScore ? 'AM' : 'FM',
    urbanWinner: urbanFmScore.totalWeightedScore >= urbanAmScore.totalWeightedScore ? 'FM' : 'AM',
  };
}
