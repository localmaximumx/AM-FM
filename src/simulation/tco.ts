import { TCOAssumptions, TCOBreakdownRow, TCOColumnAssumption } from '../types/simulation';

/**
 * Illustrative 5-year TCO defaults for Ethiopian broadcasting scenarios.
 * Users can replace every figure with verified local quotations.
 */
export const DEFAULT_TCO_ASSUMPTIONS: TCOAssumptions = {
  ruralAm: {
    sites: 1,
    equipmentKUsd: 180,
    mastSiteKUsd: 120,
    powerKw: 22,
    hoursPerDay: 18,
    electricityUsdPerKwh: 0.06,
    maintenancePctPerYr: 4,
    licenceKUsdPerYr: 3,
    staffKUsdPerYr: 12,
  },
  ruralFm: {
    sites: 3,
    equipmentKUsd: 90,
    mastSiteKUsd: 70,
    powerKw: 9,
    hoursPerDay: 18,
    electricityUsdPerKwh: 0.06,
    maintenancePctPerYr: 4,
    licenceKUsdPerYr: 3,
    staffKUsdPerYr: 6,
  },
  urbanAm: {
    sites: 1,
    equipmentKUsd: 60,
    mastSiteKUsd: 40,
    powerKw: 2.5,
    hoursPerDay: 18,
    electricityUsdPerKwh: 0.06,
    maintenancePctPerYr: 4,
    licenceKUsdPerYr: 3,
    staffKUsdPerYr: 6,
  },
  urbanFm: {
    sites: 1,
    equipmentKUsd: 25,
    mastSiteKUsd: 15,
    powerKw: 0.4,
    hoursPerDay: 18,
    electricityUsdPerKwh: 0.06,
    maintenancePctPerYr: 4,
    licenceKUsdPerYr: 3,
    staffKUsdPerYr: 6,
  },
};

export function calculateColumnTCO(
  id: TCOBreakdownRow['id'],
  label: string,
  scenario: 'Rural' | 'Urban',
  technology: 'AM' | 'FM',
  col: TCOColumnAssumption
): TCOBreakdownRow {
  const sites = Math.max(0, col.sites);
  const capexKUsd = sites * (Math.max(0, col.equipmentKUsd) + Math.max(0, col.mastSiteKUsd));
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
  const total5YrKUsd = capexKUsd + energyKUsd + maintenanceKUsd + licenceKUsd + staffKUsd;
  const avgPerYrKUsd = total5YrKUsd / 5;

  return {
    id,
    label,
    scenario,
    technology,
    capexKUsd,
    energyKUsd,
    maintenanceKUsd,
    licenceKUsd,
    staffKUsd,
    total5YrKUsd,
    avgPerYrKUsd,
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
