import { describe, expect, it } from 'vitest';
import {
  calculateAllEtbTco,
  calculateEtbOptionTco,
  DEFAULT_ETB_COST_ASSUMPTIONS,
  DEFAULT_SCENARIO_DECISION_INPUTS,
  evaluateScenarioDecision,
  formatEtbCompact,
  formatEtbMillions,
  SOURCED_EEU_COMMERCIAL_TARIFF_ETB_KWH,
} from '../simulation/assessment';

describe('Engineering Assessment — ETB 5-Year TCO Calculations', () => {
  it('computes exact undiscounted 5-year TCO = Initial CAPEX + Annual OPEX × 5 across all 4 options', () => {
    const tco = calculateAllEtbTco(DEFAULT_ETB_COST_ASSUMPTIONS);

    for (const id of ['ruralAm', 'ruralFm', 'urbanAm', 'urbanFm'] as const) {
      const row = tco[id];
      const expectedCapex =
        row.transmitterEquipTotalEtb +
        row.antennaSystemTotalEtb +
        row.towerAndSiteTotalEtb +
        row.installationTotalEtb +
        row.monitoringReceiversTotalEtb;
      const expectedAnnualOpex =
        row.annualEnergyTotalEtb +
        row.annualSiteRentalEtb +
        row.annualMaintenanceEtb +
        row.annualPersonnelEtb;

      expect(row.initialCapexEtb).toBeCloseTo(expectedCapex, 2);
      expect(row.annualOpexEtb).toBeCloseTo(expectedAnnualOpex, 2);
      expect(row.fiveYearOpexEtb).toBeCloseTo(expectedAnnualOpex * 5, 2);
      expect(row.tco5YearEtb).toBeCloseTo(expectedCapex + expectedAnnualOpex * 5, 2);
      expect(row.yearlyOpexScheduleEtb).toHaveLength(5);
      expect(row.annualizedCostEtb).toBeCloseTo(row.tco5YearEtb / 5, 2);
    }

    // Verify grid electricity calculation uses sourced EEU tariff * AC input power * hours * 365
    const ruralAm = tco.ruralAm;
    const expectedGrid = 1 * 18 * 18 * 365 * SOURCED_EEU_COMMERCIAL_TARIFF_ETB_KWH;
    expect(ruralAm.annualGridElectricityEtb).toBeCloseTo(expectedGrid, 2);

    // Urban FM should have significantly lower 5-year broadcaster TCO than Urban AM
    expect(tco.urbanFm.tco5YearEtb).toBeLessThan(tco.urbanAm.tco5YearEtb);
  });

  it('keeps audience receiver subsidy strictly separate from broadcaster 5-year TCO', () => {
    const withSubsidy = calculateEtbOptionTco('ruralAm', 'rural', 'am', 'Rural · AM', {
      ...DEFAULT_ETB_COST_ASSUMPTIONS.ruralAm,
      audienceReceiverUnitEtb: 1600,
      optionalSubsidyUnits: 2000,
    });
    const withoutSubsidy = calculateEtbOptionTco('ruralAm', 'rural', 'am', 'Rural · AM', {
      ...DEFAULT_ETB_COST_ASSUMPTIONS.ruralAm,
      audienceReceiverUnitEtb: 1600,
      optionalSubsidyUnits: 0,
    });

    // Broadcaster infrastructure TCO must be identical regardless of audience subsidy units
    expect(withSubsidy.tco5YearEtb).toBeCloseTo(withoutSubsidy.tco5YearEtb, 2);
    expect(withSubsidy.optionalReceiverSubsidyEtb).toBe(3_200_000);
    expect(withSubsidy.tcoWithOptionalSubsidyEtb).toBeCloseTo(
      withSubsidy.tco5YearEtb + 3_200_000,
      2
    );
  });

  it('sanitizes negative, NaN, Infinity, and out-of-range cost inputs safely without NaN', () => {
    const res = calculateEtbOptionTco('urbanFm', 'urban', 'fm', 'Urban · FM', {
      sites: -3,
      rfOutputPowerKw: Number.NaN,
      inputPowerKw: -5,
      hoursPerDay: 99, // clamped to 24
      equipmentLifetimeYears: 0, // clamped to 1
      transmitterEquipEtb: Number.POSITIVE_INFINITY,
      antennaSystemEtb: -100,
      towerAndSiteEtb: Number.NaN,
      installationEtb: 0,
      monitoringReceiversEtb: -50,
      electricityTariffEtbPerKwh: -2,
      backupFuelEtbPerYr: Number.NaN,
      siteRentalUtilitiesEtbPerYr: -10,
      maintenanceRepairsEtbPerYr: 0,
      technicalPersonnelEtbPerYr: Number.NEGATIVE_INFINITY,
      audienceReceiverUnitEtb: -500,
      optionalSubsidyUnits: -10,
    });

    expect(res.sites).toBe(0);
    expect(res.hoursPerDay).toBe(24);
    expect(res.equipmentLifetimeYears).toBe(1);
    expect(res.initialCapexEtb).toBe(0);
    expect(res.annualOpexEtb).toBe(0);
    expect(res.tco5YearEtb).toBe(0);
    expect(Number.isFinite(res.tco5YearEtb)).toBe(true);
    expect(formatEtbCompact(52_400_000)).toBe('52.4M ETB');
    expect(formatEtbCompact(650_000)).toBe('650k ETB');
    expect(formatEtbCompact(1_600)).toBe('1,600 ETB');
    expect(formatEtbMillions(12_345_678)).toBe('12.35M ETB');
  });
});

describe('Engineering Assessment — Weighted Decision Matrix Calculations', () => {
  it('computes accurate 1-5 weighted scores and normalized /100 scores for default Rural and Urban scenarios', () => {
    const rural = evaluateScenarioDecision('rural', DEFAULT_SCENARIO_DECISION_INPUTS.rural);
    const urban = evaluateScenarioDecision('urban', DEFAULT_SCENARIO_DECISION_INPUTS.urban);

    expect(rural.totalRawWeight).toBe(100);
    expect(rural.isValidWeights).toBe(true);
    expect(rural.wasNormalized).toBe(false);
    // Manual check for default Rural AM: 0.25*4 + 0.20*3 + 0.20*3 + 0.15*2 + 0.10*3 + 0.10*3 = 3.10
    expect(rural.amWeightedScoreOutOf5).toBeCloseTo(3.1, 2);
    expect(rural.amScoreOutOf100).toBeCloseTo(62.0, 1);
    // Manual check for default Rural FM: 0.25*2 + 0.20*4 + 0.20*2 + 0.15*4 + 0.10*4 + 0.10*2 = 2.90
    expect(rural.fmWeightedScoreOutOf5).toBeCloseTo(2.9, 2);
    expect(rural.fmScoreOutOf100).toBeCloseTo(58.0, 1);
    expect(rural.winner).toBe('AM');

    // Urban default: FM leads clearly
    expect(urban.isValidWeights).toBe(true);
    expect(urban.winner).toBe('FM');
    expect(urban.fmWeightedScoreOutOf5).toBeGreaterThan(urban.amWeightedScoreOutOf5);
    expect(urban.fmScoreOutOf100).toBeCloseTo(urban.fmWeightedScoreOutOf5 * 20, 1);
  });

  it('normalizes weights accurately when raw weights do not sum to 100%', () => {
    const base = DEFAULT_SCENARIO_DECISION_INPUTS.rural;
    // Double every weight so sum = 200%: normalized scores must remain identical
    const doubled = evaluateScenarioDecision('rural', {
      ...base,
      weights: {
        coverageSuitability: 50,
        noiseAndAudioQuality: 40,
        infrastructureLifecycleCost: 40,
        powerRequirements: 30,
        receiverAvailability: 20,
        complexitySimplicity: 20,
      },
    });
    const original = evaluateScenarioDecision('rural', base);

    expect(doubled.totalRawWeight).toBe(200);
    expect(doubled.wasNormalized).toBe(true);
    expect(doubled.amWeightedScoreOutOf5).toBeCloseTo(original.amWeightedScoreOutOf5, 2);
    expect(doubled.fmWeightedScoreOutOf5).toBeCloseTo(original.fmWeightedScoreOutOf5, 2);
    expect(doubled.winner).toBe(original.winner);
  });

  it('dynamically updates winner and detects ties without hardcoded outcomes', () => {
    const ruralBase = DEFAULT_SCENARIO_DECISION_INPUTS.rural;

    // Emphasizing noise/audio & power flips Rural winner from AM to FM
    const fmFavored = evaluateScenarioDecision('rural', {
      ...ruralBase,
      weights: {
        coverageSuitability: 10,
        noiseAndAudioQuality: 40,
        infrastructureLifecycleCost: 10,
        powerRequirements: 30,
        receiverAvailability: 10,
        complexitySimplicity: 0,
      },
    });
    expect(fmFavored.winner).toBe('FM');
    expect(fmFavored.fmWeightedScoreOutOf5).toBeGreaterThan(fmFavored.amWeightedScoreOutOf5);

    // Equal ratings produce a clean TIE
    const tied = evaluateScenarioDecision('urban', {
      weights: DEFAULT_SCENARIO_DECISION_INPUTS.urban.weights,
      amRatings: {
        coverageSuitability: 4,
        noiseAndAudioQuality: 4,
        infrastructureLifecycleCost: 4,
        powerRequirements: 4,
        receiverAvailability: 4,
        complexitySimplicity: 4,
      },
      fmRatings: {
        coverageSuitability: 4,
        noiseAndAudioQuality: 4,
        infrastructureLifecycleCost: 4,
        powerRequirements: 4,
        receiverAvailability: 4,
        complexitySimplicity: 4,
      },
    });
    expect(tied.winner).toBe('TIE');
    expect(tied.marginOutOf5).toBe(0);
  });

  it('handles zero total weights and invalid/out-of-range ratings safely', () => {
    const zeroWeights = evaluateScenarioDecision('rural', {
      ...DEFAULT_SCENARIO_DECISION_INPUTS.rural,
      weights: {
        coverageSuitability: 0,
        noiseAndAudioQuality: 0,
        infrastructureLifecycleCost: 0,
        powerRequirements: 0,
        receiverAvailability: 0,
        complexitySimplicity: 0,
      },
    });
    expect(zeroWeights.isValidWeights).toBe(false);
    expect(zeroWeights.totalRawWeight).toBe(0);
    expect(zeroWeights.winner).toBe('NONE');
    expect(zeroWeights.amWeightedScoreOutOf5).toBe(0);
    expect(zeroWeights.fmWeightedScoreOutOf5).toBe(0);

    // Negative weights and out-of-range ratings are sanitized & clamped to [1, 5]
    const dirtyInputs = evaluateScenarioDecision('urban', {
      weights: {
        coverageSuitability: -20,
        noiseAndAudioQuality: Number.NaN,
        infrastructureLifecycleCost: 50,
        powerRequirements: 0,
        receiverAvailability: 0,
        complexitySimplicity: 0,
      },
      amRatings: {
        coverageSuitability: 0,
        noiseAndAudioQuality: 99,
        infrastructureLifecycleCost: -5, // clamped to 1
        powerRequirements: 3,
        receiverAvailability: 3,
        complexitySimplicity: 3,
      },
      fmRatings: {
        coverageSuitability: 5,
        noiseAndAudioQuality: 5,
        infrastructureLifecycleCost: 12, // clamped to 5
        powerRequirements: 5,
        receiverAvailability: 5,
        complexitySimplicity: 5,
      },
    });

    expect(dirtyInputs.isValidWeights).toBe(true);
    expect(dirtyInputs.totalRawWeight).toBe(50);
    expect(dirtyInputs.amWeightedScoreOutOf5).toBe(1);
    expect(dirtyInputs.fmWeightedScoreOutOf5).toBe(5);
    expect(dirtyInputs.winner).toBe('FM');
  });
});
