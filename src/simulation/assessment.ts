/**
 * Engineering Assessment computation engine for Ethiopian AM/FM broadcasting.
 *
 * Primary currency: Ethiopian Birr (ETB).
 * Strictly distinguishes verified regulatory/utility facts, sourced tariff benchmarks,
 * engineering estimates, and editable illustrative cost assumptions.
 *
 * Baseline 5-year TCO formula (undiscounted):
 *   TCO_5yr = Initial_CAPEX + Annual_OPEX * 5
 * Explicit exclusions: inflation, foreign-exchange escalation, equipment replacement
 * beyond 5 years, and financial discounting (NPV/WACC).
 */

export type AssessmentScenarioId = 'rural' | 'urban';
export type AssessmentTechId = 'am' | 'fm';
export type AssessmentOptionId = 'ruralAm' | 'ruralFm' | 'urbanAm' | 'urbanFm';
export type AssessmentWinner = 'AM' | 'FM' | 'TIE' | 'NONE';

export type ProvenanceTier =
  | 'Verified Fact'
  | 'Sourced Market Data'
  | 'Engineering Estimate'
  | 'Illustrative Assumption';

export interface EtbCostAssumption {
  /** Number of transmitter sites required for comparable target coverage */
  sites: number;
  /** Assumed RF output power per transmitter site (kW) — informational / engineering basis */
  rfOutputPowerKw: number;
  /** Assumed AC electrical input power draw per site including cooling & auxiliaries (kW) */
  inputPowerKw: number;
  /** Daily broadcast operating hours (0..24 h/day) */
  hoursPerDay: number;
  /** Assumed primary equipment service lifetime (years) */
  equipmentLifetimeYears: number;

  // --- Initial CAPEX per site (ETB) ---
  /** RF transmitter, exciter, audio processor & dummy load per site (ETB) */
  transmitterEquipEtb: number;
  /** Antenna radiator, matching/tuning network or multi-bay VHF array & feeder per site (ETB) */
  antennaSystemEtb: number;
  /** Mast/tower, radial ground screen (AM) or rooftop mount (FM), shelter & power backup per site (ETB) */
  towerAndSiteEtb: number;
  /** RF engineering, civil installation, lightning protection & commissioning per site (ETB) */
  installationEtb: number;
  /** Broadcaster-owned studio/field monitoring & off-air test receivers per site (ETB) */
  monitoringReceiversEtb: number;

  // --- Recurring Annual OPEX per site (ETB / year) ---
  /** Grid electricity tariff including VAT & regulatory fee (ETB / kWh) */
  electricityTariffEtbPerKwh: number;
  /** Annual backup generator diesel / solar battery servicing allowance per site (ETB / yr) */
  backupFuelEtbPerYr: number;
  /** Annual site lease, security, water & telecom STL link utilities per site (ETB / yr) */
  siteRentalUtilitiesEtbPerYr: number;
  /** Annual preventive maintenance, RF spares & repairs per site (ETB / yr) */
  maintenanceRepairsEtbPerYr: number;
  /** Annual technical engineering & operator personnel allocation per site (ETB / yr) */
  technicalPersonnelEtbPerYr: number;

  // --- Audience Receiver Ecosystem (kept strictly separate from broadcaster budget) ---
  /** Illustrative retail price of a basic compatible consumer radio (ETB / unit) */
  audienceReceiverUnitEtb: number;
  /** Optional number of subsidized community receivers if broadcaster/NGO funds distribution */
  optionalSubsidyUnits: number;
}

export interface EtbCostAssumptionsMap {
  ruralAm: EtbCostAssumption;
  ruralFm: EtbCostAssumption;
  urbanAm: EtbCostAssumption;
  urbanFm: EtbCostAssumption;
}

export interface EtbTcoBreakdown {
  id: AssessmentOptionId;
  scenario: AssessmentScenarioId;
  technology: AssessmentTechId;
  label: string;
  sites: number;
  rfOutputPowerKw: number;
  inputPowerKw: number;
  hoursPerDay: number;
  equipmentLifetimeYears: number;

  // Initial CAPEX totals (ETB across all sites)
  transmitterEquipTotalEtb: number;
  antennaSystemTotalEtb: number;
  towerAndSiteTotalEtb: number;
  installationTotalEtb: number;
  monitoringReceiversTotalEtb: number;
  initialCapexEtb: number;

  // Annual OPEX totals (ETB / year across all sites)
  annualGridElectricityEtb: number;
  annualBackupFuelEtb: number;
  annualEnergyTotalEtb: number;
  annualSiteRentalEtb: number;
  annualMaintenanceEtb: number;
  annualPersonnelEtb: number;
  annualOpexEtb: number;

  // 5-Year OPEX & TCO totals (ETB, undiscounted)
  yearlyOpexScheduleEtb: [number, number, number, number, number];
  fiveYearEnergyEtb: number;
  fiveYearSiteRentalEtb: number;
  fiveYearMaintenanceEtb: number;
  fiveYearPersonnelEtb: number;
  fiveYearOpexEtb: number;
  tco5YearEtb: number;
  annualizedCostEtb: number;

  // Separate audience / optional subsidy receiver costs (NOT in broadcaster TCO by default)
  audienceReceiverUnitEtb: number;
  optionalSubsidyUnits: number;
  optionalReceiverSubsidyEtb: number;
  tcoWithOptionalSubsidyEtb: number;
}

export interface ComplexityRatingEntry {
  id: AssessmentOptionId;
  scenario: AssessmentScenarioId;
  technology: AssessmentTechId;
  label: string;
  sitesContext: string;
  implementationRating: 1 | 2 | 3 | 4 | 5;
  maintenanceRating: 1 | 2 | 3 | 4 | 5;
  implementationDrivers: string;
  maintenanceDrivers: string;
  personnelAndSpares: string;
}

export type DecisionCriterionKey =
  | 'coverageSuitability'
  | 'noiseAndAudioQuality'
  | 'infrastructureLifecycleCost'
  | 'powerRequirements'
  | 'receiverAvailability'
  | 'complexitySimplicity';

export interface DecisionCriterionSpec {
  key: DecisionCriterionKey;
  label: string;
  shortLabel: string;
  defaultWeight: number;
  higherMeans: string;
  description: string;
}

export type AssessmentWeightMap = Record<DecisionCriterionKey, number>;
export type AssessmentRatingMap = Record<DecisionCriterionKey, number>;

export interface ScenarioDecisionInputs {
  weights: AssessmentWeightMap;
  amRatings: AssessmentRatingMap;
  fmRatings: AssessmentRatingMap;
}

export interface CriterionEvaluationRow {
  key: DecisionCriterionKey;
  label: string;
  shortLabel: string;
  rawWeight: number;
  normalizedWeightPct: number;
  amRating: number;
  fmRating: number;
  amWeightedContribution: number; // out of 5 scale contribution
  fmWeightedContribution: number; // out of 5 scale contribution
  amScoreOutOf100Contribution: number;
  fmScoreOutOf100Contribution: number;
}

export interface ScenarioDecisionEvaluation {
  scenario: AssessmentScenarioId;
  totalRawWeight: number;
  isValidWeights: boolean;
  wasNormalized: boolean;
  rows: CriterionEvaluationRow[];
  amWeightedScoreOutOf5: number;
  fmWeightedScoreOutOf5: number;
  amScoreOutOf100: number;
  fmScoreOutOf100: number;
  marginOutOf5: number;
  marginOutOf100: number;
  winner: AssessmentWinner;
  topDrivers: string[];
}

export const COMPLEXITY_SCALE_LABELS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'Very easy',
  2: 'Easy',
  3: 'Moderate',
  4: 'Difficult',
  5: 'Very difficult',
};

export const RATING_SCALE_LABELS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'Very poor',
  2: 'Poor',
  3: 'Moderate',
  4: 'Good',
  5: 'Excellent',
};

/**
 * Sourced EEU General Service / Commercial tariff reference:
 * Base commercial energy rate ~5.0141 ETB/kWh under EEU 2025/2026 quarterly reform schedule,
 * plus 15% VAT and 0.5% regulatory fee => ~5.79 ETB/kWh effective grid rate (user-editable).
 */
export const SOURCED_EEU_COMMERCIAL_TARIFF_ETB_KWH = 5.79;

/**
 * Reference exchange rate note used solely to sanity-check order-of-magnitude imported
 * RF broadcast hardware bands into ETB. All equipment prices remain clearly labeled
 * illustrative estimates requiring formal supplier RFQ tenders in Ethiopia.
 */
export const ILLUSTRATIVE_FX_REFERENCE_NOTE =
  'Imported RF broadcast equipment bands are illustrative order-of-magnitude ETB estimates (not supplier quotations) and exclude customs/FX volatility.';

export const DEFAULT_ETB_COST_ASSUMPTIONS: EtbCostAssumptionsMap = {
  // Case Study A: Rural / Wide-Area — 1 centralized 10 kW MF AM site (approx. 60% AC-to-RF efficiency -> ~17 kW total AC draw with cooling/studio)
  ruralAm: {
    sites: 1,
    rfOutputPowerKw: 10,
    inputPowerKw: 18,
    hoursPerDay: 18,
    equipmentLifetimeYears: 15,
    transmitterEquipEtb: 14_500_000,
    antennaSystemEtb: 8_500_000, // Quarter-wave guyed mast tuning & buried copper radial ground system
    towerAndSiteEtb: 11_000_000, // Tall insulated guyed mast, land fence, shelter & heavy diesel generator
    installationEtb: 4_500_000,
    monitoringReceiversEtb: 180_000, // Broadcaster off-air AM monitoring & modulation test receivers
    electricityTariffEtbPerKwh: SOURCED_EEU_COMMERCIAL_TARIFF_ETB_KWH,
    backupFuelEtbPerYr: 1_250_000, // Frequent outage diesel fuel & generator servicing for high power draw
    siteRentalUtilitiesEtbPerYr: 650_000,
    maintenanceRepairsEtbPerYr: 1_600_000,
    technicalPersonnelEtbPerYr: 1_450_000,
    audienceReceiverUnitEtb: 1_600, // Illustrative basic AM/FM battery portable radio
    optionalSubsidyUnits: 0, // Broadcaster normally does not buy listener radios; user can enter >0 to model NGO/public subsidy
  },

  // Case Study A: Rural / Wide-Area — Illustrative 3-site highland VHF FM network (2 kW RF per site -> ~3.8 kW AC input per site)
  ruralFm: {
    sites: 3,
    rfOutputPowerKw: 2,
    inputPowerKw: 3.8,
    hoursPerDay: 18,
    equipmentLifetimeYears: 12,
    transmitterEquipEtb: 4_800_000,
    antennaSystemEtb: 1_650_000, // 4-bay VHF FM dipole array + low-loss coax feeder
    towerAndSiteEtb: 5_200_000, // Ridge-top lattice tower, shelter, solar-hybrid / small diesel backup & STL link
    installationEtb: 2_100_000,
    monitoringReceiversEtb: 120_000, // Broadcaster FM off-air monitor per site
    electricityTariffEtbPerKwh: SOURCED_EEU_COMMERCIAL_TARIFF_ETB_KWH,
    backupFuelEtbPerYr: 420_000, // Per remote site backup diesel / battery reserve upkeep
    siteRentalUtilitiesEtbPerYr: 480_000, // Per site lease + microwave/satellite relay feed
    maintenanceRepairsEtbPerYr: 780_000, // Per site RF spares + rugged travel logistics
    technicalPersonnelEtbPerYr: 650_000, // Per site allocated technical maintenance coverage
    audienceReceiverUnitEtb: 1_400, // Illustrative portable FM radio (note: many mobile phones also include FM tuners)
    optionalSubsidyUnits: 0,
  },

  // Case Study B: Urban / Community (Addis Ababa illustrative) — 1 compact 1 kW MF AM site (~2.2 kW AC input)
  urbanAm: {
    sites: 1,
    rfOutputPowerKw: 1,
    inputPowerKw: 2.2,
    hoursPerDay: 18,
    equipmentLifetimeYears: 15,
    transmitterEquipEtb: 4_200_000,
    antennaSystemEtb: 3_600_000, // Compact/loaded urban MF antenna + ground counterpoise
    towerAndSiteEtb: 6_500_000, // Urban land/peri-urban plot, mast civil works, zoning & UPS/generator
    installationEtb: 2_200_000,
    monitoringReceiversEtb: 140_000,
    electricityTariffEtbPerKwh: SOURCED_EEU_COMMERCIAL_TARIFF_ETB_KWH,
    backupFuelEtbPerYr: 280_000,
    siteRentalUtilitiesEtbPerYr: 1_400_000, // High urban land lease required for MF ground footprint
    maintenanceRepairsEtbPerYr: 680_000,
    technicalPersonnelEtbPerYr: 960_000,
    audienceReceiverUnitEtb: 1_600,
    optionalSubsidyUnits: 0,
  },

  // Case Study B: Urban / Community (Addis Ababa illustrative) — 1 compact 0.5 kW VHF FM site (~0.9 kW AC input)
  urbanFm: {
    sites: 1,
    rfOutputPowerKw: 0.5,
    inputPowerKw: 0.9,
    hoursPerDay: 18,
    equipmentLifetimeYears: 12,
    transmitterEquipEtb: 1_850_000,
    antennaSystemEtb: 650_000, // Compact 2-bay or 4-bay FM dipole mounted on rooftop/shared tower
    towerAndSiteEtb: 1_450_000, // Rooftop mast/shared tower mount + compact UPS & standby genset
    installationEtb: 750_000,
    monitoringReceiversEtb: 110_000,
    electricityTariffEtbPerKwh: SOURCED_EEU_COMMERCIAL_TARIFF_ETB_KWH,
    backupFuelEtbPerYr: 110_000,
    siteRentalUtilitiesEtbPerYr: 720_000, // Shared rooftop/tower co-location lease
    maintenanceRepairsEtbPerYr: 320_000,
    technicalPersonnelEtbPerYr: 780_000,
    audienceReceiverUnitEtb: 1_400,
    optionalSubsidyUnits: 0,
  },
};

export const COMPLEXITY_ASSESSMENT_DATA: ComplexityRatingEntry[] = [
  {
    id: 'ruralAm',
    scenario: 'rural',
    technology: 'am',
    label: 'Rural AM (1 High-Power MF Site)',
    sitesContext: '1 centralized 10 kW MF transmitter + tall guyed mast + buried ground radials',
    implementationRating: 4,
    maintenanceRating: 3,
    implementationDrivers:
      'Difficult (4/5): Requires high-voltage RF matching networks, tall insulated mast civil engineering, extensive buried copper radial ground system, soil-conductivity validation, and ECA MF coordination.',
    maintenanceDrivers:
      'Moderate (3/5): Servicing is centralized at one road-accessible station, though high-power RF stages, antenna tuning units (ATU), lightning arrestors, and heavy diesel generators require specialized RF/power technicians.',
    personnelAndSpares:
      'Specialized MF broadcast RF engineers are scarcer than VHF technicians; high-power transmitter modules and ATU capacitors have longer import lead times.',
  },
  {
    id: 'ruralFm',
    scenario: 'rural',
    technology: 'fm',
    label: 'Rural FM (3 Highland Repeater Sites)',
    sitesContext: 'Illustrative 3-site VHF FM relay network on elevated ridges + STL links',
    implementationRating: 4,
    maintenanceRating: 4,
    implementationDrivers:
      'Difficult (4/5): Individual FM transmitters are modular, but surveying 3 ridge-top sites, securing access roads, deploying microwave/satellite studio-to-transmitter links (STL), and coordinating multiple VHF frequencies raises project complexity.',
    maintenanceDrivers:
      'Difficult (4/5): Dispersed highland peaks create travel-time, rainy-season road access, solar-battery/generator refueling, and multi-site fault-isolation overhead.',
    personnelAndSpares:
      'Standard solid-state FM spares are relatively interchangeable across sites, but field technicians must cover multiple remote locations.',
  },
  {
    id: 'urbanAm',
    scenario: 'urban',
    technology: 'am',
    label: 'Urban AM (1 Peri-Urban MF Site)',
    sitesContext: '1 kW MF transmitter requiring land footprint, counterpoise & RF safety clearance',
    implementationRating: 4,
    maintenanceRating: 3,
    implementationDrivers:
      'Difficult (4/5): Finding unobstructed urban/peri-urban land for an MF mast and ground screen, obtaining municipal/aviation clearances, and mitigating urban man-made interference make deployment challenging.',
    maintenanceDrivers:
      'Moderate (3/5): City road access simplifies technician dispatch, but impedance-matching retuning (weather/moisture drift) and high-voltage RF maintenance still require trained staff.',
    personnelAndSpares:
      'Urban technical labor is more accessible in Addis Ababa, though specialized MF tuning equipment and spares still require import procurement.',
  },
  {
    id: 'urbanFm',
    scenario: 'urban',
    technology: 'fm',
    label: 'Urban FM (1 Rooftop / Shared Tower Site)',
    sitesContext: '0.5 kW solid-state VHF FM transmitter on elevated city rooftop or shared mast',
    implementationRating: 2,
    maintenanceRating: 2,
    implementationDrivers:
      'Easy (2/5): Compact solid-state exciters and dipole antennas mount cleanly on existing towers or rooftops; the main non-trivial hurdle is ECA/EMA frequency assignment in a congested urban FM band.',
    maintenanceDrivers:
      'Easy (2/5): Modular plug-and-play power amplifier pallets, low AC power draw, municipal grid + UPS backup, and immediate city-level technician access minimize downtime.',
    personnelAndSpares:
      'Local Ethiopian broadcast technicians are widely familiar with VHF FM equipment; spare RF pallets and coaxial connectors are compact and easier to stock.',
  },
];

export const DECISION_CRITERIA_SPECS: DecisionCriterionSpec[] = [
  {
    key: 'coverageSuitability',
    label: 'Coverage suitability',
    shortLabel: 'Coverage',
    defaultWeight: 25,
    higherMeans: 'Higher score = better geographic & terrain coverage for the target audience',
    description:
      'How effectively the modulation band and propagation mechanism serve the intended geographic footprint.',
  },
  {
    key: 'noiseAndAudioQuality',
    label: 'Noise performance and audio quality',
    shortLabel: 'Noise & Audio',
    defaultWeight: 20,
    higherMeans: 'Higher score = cleaner audio, higher post-detection SNR & interference resilience',
    description:
      'Post-detection audio fidelity, rejection of man-made impulse/amplitude noise, and threshold stability.',
  },
  {
    key: 'infrastructureLifecycleCost',
    label: 'Infrastructure and lifecycle cost',
    shortLabel: '5-Yr Cost',
    defaultWeight: 20,
    higherMeans: 'Higher score = lower 5-year CAPEX + OPEX burden for equivalent service',
    description:
      '5-year Total Cost of Ownership (initial equipment/tower CAPEX plus recurring OPEX).',
  },
  {
    key: 'powerRequirements',
    label: 'Power requirements',
    shortLabel: 'Power',
    defaultWeight: 15,
    higherMeans: 'Higher score = lower electrical power consumption & easier backup/solar operation',
    description:
      'Transmitter AC power draw, sensitivity to grid outages, and feasibility of solar/UPS/generator backup.',
  },
  {
    key: 'receiverAvailability',
    label: 'Receiver availability',
    shortLabel: 'Receivers',
    defaultWeight: 10,
    higherMeans: 'Higher score = wider, more affordable existing listener receiver access',
    description:
      'Availability and affordability of compatible consumer radios (standalone sets, feature phones, car radios).',
  },
  {
    key: 'complexitySimplicity',
    label: 'Implementation and maintenance complexity',
    shortLabel: 'Simplicity',
    defaultWeight: 10,
    higherMeans: 'Higher score = simpler installation, frequency setup & ongoing maintenance',
    description:
      'Combined ease of initial civil/RF deployment and routine 5-year troubleshooting and spares logistics.',
  },
];

export const DEFAULT_ASSESSMENT_WEIGHTS: AssessmentWeightMap = {
  coverageSuitability: 25,
  noiseAndAudioQuality: 20,
  infrastructureLifecycleCost: 20,
  powerRequirements: 15,
  receiverAvailability: 10,
  complexitySimplicity: 10,
};

/**
 * Starting 1–5 ratings (higher ALWAYS means better).
 * Users can adjust every weight and every AM/FM rating independently.
 */
export const DEFAULT_SCENARIO_DECISION_INPUTS: Record<
  AssessmentScenarioId,
  ScenarioDecisionInputs
> = {
  rural: {
    weights: { ...DEFAULT_ASSESSMENT_WEIGHTS },
    amRatings: {
      coverageSuitability: 4, // Strong groundwave reach when soil conductivity & power are adequate (not 5 because terrain/conductivity/night skywave still constrain it)
      noiseAndAudioQuality: 3, // Graceful degradation in weak signal (no FM cliff), but narrower bandwidth & atmospheric/electrical static
      infrastructureLifecycleCost: 3, // High single-site CAPEX/fuel, but competitive vs. building & maintaining 3+ remote FM repeater peaks
      powerRequirements: 2, // 10 kW RF (~18 kW AC) demands heavy grid supply & diesel backup
      receiverAvailability: 3, // Portable AM/FM sets exist, though FM-only phones mean rural AM penetration requires local verification
      complexitySimplicity: 3, // Difficult initial mast/ground build (4/5), moderate centralized servicing (3/5)
    },
    fmRatings: {
      coverageSuitability: 2, // VHF line-of-sight creates deep shadow zones in rugged Ethiopian highlands unless many relays are built
      noiseAndAudioQuality: 4, // Superior audio clarity above threshold, though abrupt threshold breakdown occurs at fringe weak-signal edges
      infrastructureLifecycleCost: 2, // Multi-site towers, STL links, and remote highland servicing inflate 5-year network TCO
      powerRequirements: 4, // Lower per-site RF power makes solar-hybrid/small backup feasible per relay
      receiverAvailability: 4, // Broad availability across inexpensive FM radios and mobile handsets
      complexitySimplicity: 2, // Multi-site ridge-top installation, STL coordination, and rainy-season remote maintenance
    },
  },
  urban: {
    weights: { ...DEFAULT_ASSESSMENT_WEIGHTS },
    amRatings: {
      coverageSuitability: 3, // Covers basin + periphery, but reinforced buildings & local interference limit crisp indoor reception
      noiseAndAudioQuality: 2, // Urban man-made electrical noise (ignitions, power lines, SMPS) directly degrades AM envelope
      infrastructureLifecycleCost: 2, // Urban/peri-urban land for MF mast & radials plus higher transmitter cost raises 5-yr TCO
      powerRequirements: 3, // Moderate power draw for 1 kW urban MF, higher than 0.5 kW FM
      receiverAvailability: 2, // Most urban listeners rely on FM-equipped phones, car stereos, and FM home sets rather than AM
      complexitySimplicity: 2, // Land acquisition, MF ground system, zoning, and specialized tuning complicate city deployment
    },
    fmRatings: {
      coverageSuitability: 5, // Elevated city/ridge siting gives clean localized line-of-sight coverage across dense urban districts
      noiseAndAudioQuality: 5, // Wideband audio clarity and limiter suppression of urban amplitude noise (above threshold)
      infrastructureLifecycleCost: 5, // Compact single-site rooftop/shared-tower FM has lowest 5-year CAPEX & OPEX
      powerRequirements: 5, // Sub-kilowatt AC draw pairs cleanly with municipal grid + compact UPS/generator
      receiverAvailability: 5, // Ubiquitous FM receivers in phones, vehicles, and low-cost radios
      complexitySimplicity: 4, // Easy rooftop setup & modular spares (not 5 due to urban ECA frequency congestion/coordination)
    },
  },
};

export function sanitizeNonNegative(value: number, fallback = 0): number {
  if (!Number.isFinite(value) || value < 0) return fallback;
  return value;
}

export function sanitizeClamped(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

/**
 * Calculates undiscounted 5-year TCO in Ethiopian Birr (ETB) for a single broadcasting option.
 * Broadcaster monitoring receivers are included in CAPEX; audience receiver affordability
 * and optional community receiver subsidy programs are computed and returned separately.
 */
export function calculateEtbOptionTco(
  id: AssessmentOptionId,
  scenario: AssessmentScenarioId,
  technology: AssessmentTechId,
  label: string,
  raw: EtbCostAssumption
): EtbTcoBreakdown {
  const sites = sanitizeNonNegative(raw.sites, 0);
  const rfOutputPowerKw = sanitizeNonNegative(raw.rfOutputPowerKw, 0);
  const inputPowerKw = sanitizeNonNegative(raw.inputPowerKw, 0);
  const hoursPerDay = sanitizeClamped(raw.hoursPerDay, 0, 24, 0);
  const equipmentLifetimeYears = sanitizeClamped(raw.equipmentLifetimeYears, 1, 50, 10);

  const transmitterEquipTotalEtb = sites * sanitizeNonNegative(raw.transmitterEquipEtb, 0);
  const antennaSystemTotalEtb = sites * sanitizeNonNegative(raw.antennaSystemEtb, 0);
  const towerAndSiteTotalEtb = sites * sanitizeNonNegative(raw.towerAndSiteEtb, 0);
  const installationTotalEtb = sites * sanitizeNonNegative(raw.installationEtb, 0);
  const monitoringReceiversTotalEtb = sites * sanitizeNonNegative(raw.monitoringReceiversEtb, 0);

  const initialCapexEtb =
    transmitterEquipTotalEtb +
    antennaSystemTotalEtb +
    towerAndSiteTotalEtb +
    installationTotalEtb +
    monitoringReceiversTotalEtb;

  const tariff = sanitizeNonNegative(raw.electricityTariffEtbPerKwh, 0);
  const annualGridElectricityEtb = sites * inputPowerKw * hoursPerDay * 365 * tariff;
  const annualBackupFuelEtb = sites * sanitizeNonNegative(raw.backupFuelEtbPerYr, 0);
  const annualEnergyTotalEtb = annualGridElectricityEtb + annualBackupFuelEtb;
  const annualSiteRentalEtb = sites * sanitizeNonNegative(raw.siteRentalUtilitiesEtbPerYr, 0);
  const annualMaintenanceEtb = sites * sanitizeNonNegative(raw.maintenanceRepairsEtbPerYr, 0);
  const annualPersonnelEtb = sites * sanitizeNonNegative(raw.technicalPersonnelEtbPerYr, 0);

  const annualOpexEtb =
    annualEnergyTotalEtb + annualSiteRentalEtb + annualMaintenanceEtb + annualPersonnelEtb;

  const yearlyOpexScheduleEtb: [number, number, number, number, number] = [
    annualOpexEtb,
    annualOpexEtb,
    annualOpexEtb,
    annualOpexEtb,
    annualOpexEtb,
  ];

  const fiveYearEnergyEtb = annualEnergyTotalEtb * 5;
  const fiveYearSiteRentalEtb = annualSiteRentalEtb * 5;
  const fiveYearMaintenanceEtb = annualMaintenanceEtb * 5;
  const fiveYearPersonnelEtb = annualPersonnelEtb * 5;
  const fiveYearOpexEtb = yearlyOpexScheduleEtb.reduce((acc, y) => acc + y, 0);
  const tco5YearEtb = initialCapexEtb + fiveYearOpexEtb;
  const annualizedCostEtb = tco5YearEtb / 5;

  const audienceReceiverUnitEtb = sanitizeNonNegative(raw.audienceReceiverUnitEtb, 0);
  const optionalSubsidyUnits = Math.round(sanitizeNonNegative(raw.optionalSubsidyUnits, 0));
  const optionalReceiverSubsidyEtb = audienceReceiverUnitEtb * optionalSubsidyUnits;
  const tcoWithOptionalSubsidyEtb = tco5YearEtb + optionalReceiverSubsidyEtb;

  return {
    id,
    scenario,
    technology,
    label,
    sites,
    rfOutputPowerKw,
    inputPowerKw,
    hoursPerDay,
    equipmentLifetimeYears,
    transmitterEquipTotalEtb,
    antennaSystemTotalEtb,
    towerAndSiteTotalEtb,
    installationTotalEtb,
    monitoringReceiversTotalEtb,
    initialCapexEtb,
    annualGridElectricityEtb,
    annualBackupFuelEtb,
    annualEnergyTotalEtb,
    annualSiteRentalEtb,
    annualMaintenanceEtb,
    annualPersonnelEtb,
    annualOpexEtb,
    yearlyOpexScheduleEtb,
    fiveYearEnergyEtb,
    fiveYearSiteRentalEtb,
    fiveYearMaintenanceEtb,
    fiveYearPersonnelEtb,
    fiveYearOpexEtb,
    tco5YearEtb,
    annualizedCostEtb,
    audienceReceiverUnitEtb,
    optionalSubsidyUnits,
    optionalReceiverSubsidyEtb,
    tcoWithOptionalSubsidyEtb,
  };
}

export function calculateAllEtbTco(
  assumptions: EtbCostAssumptionsMap
): Record<AssessmentOptionId, EtbTcoBreakdown> {
  return {
    ruralAm: calculateEtbOptionTco('ruralAm', 'rural', 'am', 'Rural · AM', assumptions.ruralAm),
    ruralFm: calculateEtbOptionTco('ruralFm', 'rural', 'fm', 'Rural · FM', assumptions.ruralFm),
    urbanAm: calculateEtbOptionTco('urbanAm', 'urban', 'am', 'Urban · AM', assumptions.urbanAm),
    urbanFm: calculateEtbOptionTco('urbanFm', 'urban', 'fm', 'Urban · FM', assumptions.urbanFm),
  };
}

/**
 * Evaluates a weighted multi-criteria engineering decision matrix for one scenario.
 * - Ratings are clamped to [1, 5] (higher ALWAYS means better).
 * - Weights are sanitized to >= 0 and automatically normalized when totalRawWeight > 0.
 * - If totalRawWeight === 0, returns isValidWeights: false and winner: 'NONE'.
 */
export function evaluateScenarioDecision(
  scenario: AssessmentScenarioId,
  inputs: ScenarioDecisionInputs
): ScenarioDecisionEvaluation {
  const sanitizedWeights: AssessmentWeightMap = {
    coverageSuitability: sanitizeNonNegative(inputs.weights.coverageSuitability, 0),
    noiseAndAudioQuality: sanitizeNonNegative(inputs.weights.noiseAndAudioQuality, 0),
    infrastructureLifecycleCost: sanitizeNonNegative(inputs.weights.infrastructureLifecycleCost, 0),
    powerRequirements: sanitizeNonNegative(inputs.weights.powerRequirements, 0),
    receiverAvailability: sanitizeNonNegative(inputs.weights.receiverAvailability, 0),
    complexitySimplicity: sanitizeNonNegative(inputs.weights.complexitySimplicity, 0),
  };

  const totalRawWeight = DECISION_CRITERIA_SPECS.reduce(
    (sum, spec) => sum + sanitizedWeights[spec.key],
    0
  );
  const isValidWeights = totalRawWeight > 0;
  const wasNormalized = isValidWeights && Math.abs(totalRawWeight - 100) > 1e-6;

  const rows: CriterionEvaluationRow[] = DECISION_CRITERIA_SPECS.map((spec) => {
    const rawWeight = sanitizedWeights[spec.key];
    const normFrac = isValidWeights ? rawWeight / totalRawWeight : 0;
    const amRating = sanitizeClamped(inputs.amRatings[spec.key], 1, 5, 3);
    const fmRating = sanitizeClamped(inputs.fmRatings[spec.key], 1, 5, 3);
    const amWeightedContribution = normFrac * amRating;
    const fmWeightedContribution = normFrac * fmRating;

    return {
      key: spec.key,
      label: spec.label,
      shortLabel: spec.shortLabel,
      rawWeight,
      normalizedWeightPct: Number((normFrac * 100).toFixed(1)),
      amRating,
      fmRating,
      amWeightedContribution,
      fmWeightedContribution,
      amScoreOutOf100Contribution: amWeightedContribution * 20,
      fmScoreOutOf100Contribution: fmWeightedContribution * 20,
    };
  });

  const amWeightedScoreOutOf5 = isValidWeights
    ? Number(rows.reduce((sum, r) => sum + r.amWeightedContribution, 0).toFixed(2))
    : 0;
  const fmWeightedScoreOutOf5 = isValidWeights
    ? Number(rows.reduce((sum, r) => sum + r.fmWeightedContribution, 0).toFixed(2))
    : 0;
  const amScoreOutOf100 = Number((amWeightedScoreOutOf5 * 20).toFixed(1));
  const fmScoreOutOf100 = Number((fmWeightedScoreOutOf5 * 20).toFixed(1));

  let winner: AssessmentWinner = 'NONE';
  if (isValidWeights) {
    if (Math.abs(amWeightedScoreOutOf5 - fmWeightedScoreOutOf5) < 1e-6) {
      winner = 'TIE';
    } else {
      winner = amWeightedScoreOutOf5 > fmWeightedScoreOutOf5 ? 'AM' : 'FM';
    }
  }

  const marginOutOf5 = Number(Math.abs(amWeightedScoreOutOf5 - fmWeightedScoreOutOf5).toFixed(2));
  const marginOutOf100 = Number(Math.abs(amScoreOutOf100 - fmScoreOutOf100).toFixed(1));

  // Identify top criteria driving the winning margin (or top weighted criteria on a tie)
  const sortedDrivers = [...rows]
    .filter((r) => r.rawWeight > 0)
    .sort((a, b) => {
      if (winner === 'AM') {
        return (
          b.amWeightedContribution -
          b.fmWeightedContribution -
          (a.amWeightedContribution - a.fmWeightedContribution)
        );
      }
      if (winner === 'FM') {
        return (
          b.fmWeightedContribution -
          b.amWeightedContribution -
          (a.fmWeightedContribution - a.amWeightedContribution)
        );
      }
      return b.rawWeight - a.rawWeight;
    });

  const topDrivers = sortedDrivers
    .filter((r) => {
      if (winner === 'AM') return r.amWeightedContribution > r.fmWeightedContribution;
      if (winner === 'FM') return r.fmWeightedContribution > r.amWeightedContribution;
      return true;
    })
    .slice(0, 2)
    .map((r) => r.label);

  return {
    scenario,
    totalRawWeight: Number(totalRawWeight.toFixed(1)),
    isValidWeights,
    wasNormalized,
    rows,
    amWeightedScoreOutOf5,
    fmWeightedScoreOutOf5,
    amScoreOutOf100,
    fmScoreOutOf100,
    marginOutOf5,
    marginOutOf100,
    winner,
    topDrivers,
  };
}

/**
 * Formats ETB amounts cleanly without fake precision:
 * - >= 1,000,000 ETB -> e.g. "52.4M ETB"
 * - >= 10,000 ETB -> e.g. "650k ETB"
 * - < 10,000 ETB -> e.g. "1,600 ETB"
 */
export function formatEtbCompact(amountEtb: number): string {
  const safe = sanitizeNonNegative(amountEtb, 0);
  if (safe >= 1_000_000) {
    return `${(safe / 1_000_000).toFixed(1)}M ETB`;
  }
  if (safe >= 10_000) {
    return `${Math.round(safe / 1_000).toLocaleString()}k ETB`;
  }
  return `${Math.round(safe).toLocaleString()} ETB`;
}

export function formatEtbMillions(amountEtb: number): string {
  const safe = sanitizeNonNegative(amountEtb, 0);
  return `${(safe / 1_000_000).toFixed(2)}M ETB`;
}
