import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Info,
  RotateCcw,
  Sliders,
} from 'lucide-react';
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
  AssessmentOptionId,
  AssessmentScenarioId,
  EtbCostAssumption,
  EtbCostAssumptionsMap,
  EtbTcoBreakdown,
  formatEtbCompact,
  formatEtbMillions,
  ILLUSTRATIVE_FX_REFERENCE_NOTE,
  ProvenanceTier,
  SOURCED_EEU_COMMERCIAL_TARIFF_ETB_KWH,
} from '../../simulation/assessment';

interface EditableFieldSpec {
  key: keyof EtbCostAssumption;
  label: string;
  unit: string;
  step: number;
  min: number;
  max?: number;
  group: 'operations' | 'capex' | 'opex' | 'audience';
  provenance: ProvenanceTier;
}

const EDITABLE_FIELDS: EditableFieldSpec[] = [
  {
    key: 'sites',
    label: 'Transmitter sites',
    unit: 'sites',
    step: 1,
    min: 1,
    max: 25,
    group: 'operations',
    provenance: 'Illustrative Assumption',
  },
  {
    key: 'rfOutputPowerKw',
    label: 'RF output power',
    unit: 'kW / site',
    step: 0.5,
    min: 0.1,
    group: 'operations',
    provenance: 'Engineering Estimate',
  },
  {
    key: 'inputPowerKw',
    label: 'AC electrical power draw',
    unit: 'kW / site',
    step: 0.5,
    min: 0.1,
    group: 'operations',
    provenance: 'Engineering Estimate',
  },
  {
    key: 'hoursPerDay',
    label: 'Operating hours',
    unit: 'h / day',
    step: 1,
    min: 0,
    max: 24,
    group: 'operations',
    provenance: 'Illustrative Assumption',
  },
  {
    key: 'equipmentLifetimeYears',
    label: 'Assumed equipment life',
    unit: 'years',
    step: 1,
    min: 1,
    max: 30,
    group: 'operations',
    provenance: 'Engineering Estimate',
  },
  {
    key: 'transmitterEquipEtb',
    label: 'Transmitter equipment',
    unit: 'ETB / site',
    step: 250_000,
    min: 0,
    group: 'capex',
    provenance: 'Illustrative Assumption',
  },
  {
    key: 'antennaSystemEtb',
    label: 'Antenna system',
    unit: 'ETB / site',
    step: 100_000,
    min: 0,
    group: 'capex',
    provenance: 'Illustrative Assumption',
  },
  {
    key: 'towerAndSiteEtb',
    label: 'Tower & site infrastructure',
    unit: 'ETB / site',
    step: 250_000,
    min: 0,
    group: 'capex',
    provenance: 'Illustrative Assumption',
  },
  {
    key: 'installationEtb',
    label: 'Installation & commissioning',
    unit: 'ETB / site',
    step: 100_000,
    min: 0,
    group: 'capex',
    provenance: 'Illustrative Assumption',
  },
  {
    key: 'monitoringReceiversEtb',
    label: 'Broadcaster monitoring receivers',
    unit: 'ETB / site',
    step: 10_000,
    min: 0,
    group: 'capex',
    provenance: 'Illustrative Assumption',
  },
  {
    key: 'electricityTariffEtbPerKwh',
    label: 'Grid electricity tariff (EEU ref.)',
    unit: 'ETB / kWh',
    step: 0.25,
    min: 0,
    group: 'opex',
    provenance: 'Sourced Market Data',
  },
  {
    key: 'backupFuelEtbPerYr',
    label: 'Backup generator fuel / solar reserve',
    unit: 'ETB / yr / site',
    step: 50_000,
    min: 0,
    group: 'opex',
    provenance: 'Engineering Estimate',
  },
  {
    key: 'siteRentalUtilitiesEtbPerYr',
    label: 'Site rental & utilities',
    unit: 'ETB / yr / site',
    step: 50_000,
    min: 0,
    group: 'opex',
    provenance: 'Illustrative Assumption',
  },
  {
    key: 'maintenanceRepairsEtbPerYr',
    label: 'Maintenance & repairs',
    unit: 'ETB / yr / site',
    step: 50_000,
    min: 0,
    group: 'opex',
    provenance: 'Engineering Estimate',
  },
  {
    key: 'technicalPersonnelEtbPerYr',
    label: 'Technical personnel',
    unit: 'ETB / yr / site',
    step: 50_000,
    min: 0,
    group: 'opex',
    provenance: 'Illustrative Assumption',
  },
  {
    key: 'audienceReceiverUnitEtb',
    label: 'Consumer radio unit price (audience)',
    unit: 'ETB / radio',
    step: 100,
    min: 0,
    group: 'audience',
    provenance: 'Illustrative Assumption',
  },
  {
    key: 'optionalSubsidyUnits',
    label: 'Optional receiver subsidy program',
    unit: 'units (0 = none)',
    step: 100,
    min: 0,
    group: 'audience',
    provenance: 'Illustrative Assumption',
  },
];

function provenanceStyle(tier: ProvenanceTier): string {
  switch (tier) {
    case 'Verified Fact':
      return 'text-emerald-700 dark:text-emerald-400';
    case 'Sourced Market Data':
      return 'text-blue-700 dark:text-blue-400';
    case 'Engineering Estimate':
      return 'text-amber-700 dark:text-amber-400';
    case 'Illustrative Assumption':
      return 'text-slate-500 dark:text-slate-400';
  }
}

export function CostAndTcoTab({
  assumptions,
  tcoMap,
  onUpdateField,
  onReset,
}: {
  assumptions: EtbCostAssumptionsMap;
  tcoMap: Record<AssessmentOptionId, EtbTcoBreakdown>;
  onUpdateField: (
    optionId: AssessmentOptionId,
    field: keyof EtbCostAssumption,
    value: number
  ) => void;
  onReset: () => void;
}) {
  const { theme } = useSimulation();
  const isDark = theme === 'dark';

  const [selectedScenario, setSelectedScenario] = useState<AssessmentScenarioId>('rural');
  const [editorOpen, setEditorOpen] = useState<boolean>(false);
  const [showSubsidyInChart, setShowSubsidyInChart] = useState<boolean>(false);

  const amRow = selectedScenario === 'rural' ? tcoMap.ruralAm : tcoMap.urbanAm;
  const fmRow = selectedScenario === 'rural' ? tcoMap.ruralFm : tcoMap.urbanFm;

  const amKey: AssessmentOptionId = selectedScenario === 'rural' ? 'ruralAm' : 'urbanAm';
  const fmKey: AssessmentOptionId = selectedScenario === 'rural' ? 'ruralFm' : 'urbanFm';

  const lowerCostTech =
    Math.abs(amRow.tco5YearEtb - fmRow.tco5YearEtb) < 1
      ? 'Equal'
      : amRow.tco5YearEtb < fmRow.tco5YearEtb
        ? 'AM'
        : 'FM';
  const costDeltaEtb = Math.abs(amRow.tco5YearEtb - fmRow.tco5YearEtb);

  const gridStroke = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = '#64748B';
  const tooltipBg = isDark ? '#0D1424' : '#FFFFFF';
  const tooltipBorder = isDark ? '#2A364F' : '#CBD5E1';

  const allFourChartData = (
    ['ruralAm', 'ruralFm', 'urbanAm', 'urbanFm'] as AssessmentOptionId[]
  ).map((id) => {
    const r = tcoMap[id];
    return {
      name: r.label,
      CAPEX: Number((r.initialCapexEtb / 1_000_000).toFixed(2)),
      Energy: Number((r.fiveYearEnergyEtb / 1_000_000).toFixed(2)),
      SiteUtilities: Number((r.fiveYearSiteRentalEtb / 1_000_000).toFixed(2)),
      Maintenance: Number((r.fiveYearMaintenanceEtb / 1_000_000).toFixed(2)),
      Personnel: Number((r.fiveYearPersonnelEtb / 1_000_000).toFixed(2)),
      Subsidy: Number((r.optionalReceiverSubsidyEtb / 1_000_000).toFixed(2)),
      FiveYrOpex: Number((r.fiveYearOpexEtb / 1_000_000).toFixed(2)),
    };
  });

  const comparisonRows: {
    component: string;
    category: string;
    provenance: ProvenanceTier;
    amValue: string;
    fmValue: string;
    note?: string;
    isTotal?: boolean;
    isSeparate?: boolean;
  }[] = [
    {
      component: 'Transmitter equipment',
      category: 'CAPEX',
      provenance: 'Illustrative Assumption',
      amValue: formatEtbCompact(amRow.transmitterEquipTotalEtb),
      fmValue: formatEtbCompact(fmRow.transmitterEquipTotalEtb),
      note: `${amRow.sites}× ${amRow.rfOutputPowerKw} kW RF (AM) vs. ${fmRow.sites}× ${fmRow.rfOutputPowerKw} kW RF (FM)`,
    },
    {
      component: 'Antenna system',
      category: 'CAPEX',
      provenance: 'Illustrative Assumption',
      amValue: formatEtbCompact(amRow.antennaSystemTotalEtb),
      fmValue: formatEtbCompact(fmRow.antennaSystemTotalEtb),
      note: 'AM mast radiator/ATU & radials vs. FM multi-bay VHF dipole array',
    },
    {
      component: 'Tower and site infrastructure',
      category: 'CAPEX',
      provenance: 'Illustrative Assumption',
      amValue: formatEtbCompact(amRow.towerAndSiteTotalEtb),
      fmValue: formatEtbCompact(fmRow.towerAndSiteTotalEtb),
      note: 'Includes mast/tower civil works, shelter, fencing & backup power plant',
    },
    {
      component: 'Installation and commissioning',
      category: 'CAPEX',
      provenance: 'Illustrative Assumption',
      amValue: formatEtbCompact(amRow.installationTotalEtb),
      fmValue: formatEtbCompact(fmRow.installationTotalEtb),
    },
    {
      component: 'Receiver equipment (Broadcaster monitoring)',
      category: 'CAPEX',
      provenance: 'Illustrative Assumption',
      amValue: formatEtbCompact(amRow.monitoringReceiversTotalEtb),
      fmValue: formatEtbCompact(fmRow.monitoringReceiversTotalEtb),
      note: 'Broadcaster-owned off-air test & studio monitoring receivers only',
    },
    {
      component: 'Initial CAPEX Subtotal',
      category: 'CAPEX Total',
      provenance: 'Illustrative Assumption',
      amValue: formatEtbMillions(amRow.initialCapexEtb),
      fmValue: formatEtbMillions(fmRow.initialCapexEtb),
      isTotal: true,
    },
    {
      component: 'Electricity / fuel (Annual)',
      category: 'OPEX / yr',
      provenance: 'Sourced Market Data',
      amValue: formatEtbCompact(amRow.annualEnergyTotalEtb),
      fmValue: formatEtbCompact(fmRow.annualEnergyTotalEtb),
      note: `EEU grid tariff (${assumptions[amKey].electricityTariffEtbPerKwh.toFixed(2)} ETB/kWh) × AC draw × ${amRow.hoursPerDay} h/d + backup diesel`,
    },
    {
      component: 'Site rental and utilities (Annual)',
      category: 'OPEX / yr',
      provenance: 'Illustrative Assumption',
      amValue: formatEtbCompact(amRow.annualSiteRentalEtb),
      fmValue: formatEtbCompact(fmRow.annualSiteRentalEtb),
    },
    {
      component: 'Maintenance and repairs (Annual)',
      category: 'OPEX / yr',
      provenance: 'Engineering Estimate',
      amValue: formatEtbCompact(amRow.annualMaintenanceEtb),
      fmValue: formatEtbCompact(fmRow.annualMaintenanceEtb),
    },
    {
      component: 'Technical personnel (Annual)',
      category: 'OPEX / yr',
      provenance: 'Illustrative Assumption',
      amValue: formatEtbCompact(amRow.annualPersonnelEtb),
      fmValue: formatEtbCompact(fmRow.annualPersonnelEtb),
    },
    {
      component: 'Annual OPEX Subtotal (× 5 years)',
      category: 'OPEX Total',
      provenance: 'Engineering Estimate',
      amValue: `${formatEtbMillions(amRow.annualOpexEtb)}/yr (${formatEtbMillions(amRow.fiveYearOpexEtb)} 5-yr)`,
      fmValue: `${formatEtbMillions(fmRow.annualOpexEtb)}/yr (${formatEtbMillions(fmRow.fiveYearOpexEtb)} 5-yr)`,
      isTotal: true,
    },
    {
      component: 'Five-Year Broadcaster TCO (CAPEX + 5 × OPEX)',
      category: '5-Yr TCO',
      provenance: 'Illustrative Assumption',
      amValue: formatEtbMillions(amRow.tco5YearEtb),
      fmValue: formatEtbMillions(fmRow.tco5YearEtb),
      isTotal: true,
    },
    {
      component: 'Audience receiver cost (Paid by listeners — Separate)',
      category: 'Audience cost',
      provenance: 'Illustrative Assumption',
      amValue: `~${Math.round(amRow.audienceReceiverUnitEtb).toLocaleString()} ETB / radio`,
      fmValue: `~${Math.round(fmRow.audienceReceiverUnitEtb).toLocaleString()} ETB / radio`,
      note:
        amRow.optionalSubsidyUnits > 0 || fmRow.optionalSubsidyUnits > 0
          ? `Optional subsidy modeled: AM ${formatEtbCompact(amRow.optionalReceiverSubsidyEtb)} (${amRow.optionalSubsidyUnits.toLocaleString()} units) · FM ${formatEtbCompact(fmRow.optionalReceiverSubsidyEtb)} (${fmRow.optionalSubsidyUnits.toLocaleString()} units)`
          : 'Not included in broadcaster TCO; enter Optional Subsidy Units below to test an NGO/public distribution program',
      isSeparate: true,
    },
  ];

  const handleNumericInput = (
    optionId: AssessmentOptionId,
    field: EditableFieldSpec,
    rawStr: string
  ) => {
    const parsed = parseFloat(rawStr);
    if (Number.isNaN(parsed)) {
      onUpdateField(optionId, field.key, field.min);
      return;
    }
    const clamped =
      field.max !== undefined
        ? Math.max(field.min, Math.min(field.max, parsed))
        : Math.max(field.min, parsed);
    onUpdateField(optionId, field.key, clamped);
  };

  return (
    <div className="space-y-6">
      {/* CAPEX vs OPEX Primer + Transparent Disclaimer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <PanelCard className="lg:col-span-7 p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[15px] font-semibold text-slate-900 dark:text-slate-100">
              CAPEX, OPEX &amp; 5-Year TCO Methodology (ETB)
            </h3>
            <span className="font-mono text-xs text-blue-600 dark:text-blue-400">
              TCO(5 yr) = CAPEX + 5 × Annual OPEX
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <div className="rounded-lg border border-slate-200/80 dark:border-[#1E293B] bg-slate-50/70 dark:bg-[#0D1424] p-3">
              <div className="font-semibold text-slate-800 dark:text-slate-100">
                CAPEX (Initial Capital Expenditure)
              </div>
              <p className="mt-1">
                One-time upfront outlay for RF transmitters, antennas, towers/ground systems, installation/commissioning, and broadcaster off-air monitoring receivers.
              </p>
            </div>
            <div className="rounded-lg border border-slate-200/80 dark:border-[#1E293B] bg-slate-50/70 dark:bg-[#0D1424] p-3">
              <div className="font-semibold text-slate-800 dark:text-slate-100">
                OPEX (Recurring Operating Expenditure)
              </div>
              <p className="mt-1">
                Annual grid electricity (EEU tariff), backup diesel/solar upkeep, site rental &amp; utilities, preventive maintenance/spares, and technical personnel.
              </p>
            </div>
          </div>
        </PanelCard>

        <PanelCard className="lg:col-span-5 p-4 flex flex-col justify-between space-y-2.5">
          <div className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <Info className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                Sourced Tariffs vs. Illustrative Equipment Estimates
              </div>
              <p>
                Electricity uses the sourced <strong>EEU Commercial reform benchmark</strong> (~5.01 ETB/kWh base + 15% VAT + 0.5% fee ≈{' '}
                <span className="font-mono tabular-nums">
                  {SOURCED_EEU_COMMERCIAL_TARIFF_ETB_KWH.toFixed(2)} ETB/kWh
                </span>
                ). {ILLUSTRATIVE_FX_REFERENCE_NOTE}
              </p>
              <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                <strong>Explicit exclusions:</strong> Inflation, foreign-exchange changes, post-5-year equipment replacement, and financial discounting (NPV) are excluded from this undiscounted 5-year sum.
              </p>
            </div>
          </div>
        </PanelCard>
      </div>

      {/* Scenario Selector + 9-Component CAPEX/OPEX Table */}
      <PanelCard className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-[15px] font-semibold text-slate-900 dark:text-slate-100">
              AM vs. FM Infrastructure Cost Comparison ({selectedScenario === 'rural' ? 'Rural / Wide-Area' : 'Urban / Community'})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {selectedScenario === 'rural'
                ? `Compares ${amRow.sites} centralized ${amRow.rfOutputPowerKw} kW MF AM site against ${fmRow.sites} illustrative ${fmRow.rfOutputPowerKw} kW highland VHF FM relay sites to target comparable wide-area coverage.`
                : `Compares ${amRow.sites} peri-urban ${amRow.rfOutputPowerKw} kW MF AM site against ${fmRow.sites} compact rooftop/shared-tower ${fmRow.rfOutputPowerKw} kW VHF FM site for localized city coverage.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#253248] bg-slate-100 dark:bg-[#0D1424] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setSelectedScenario('rural')}
                className={`rounded-md px-3 py-1.5 font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  selectedScenario === 'rural'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Rural / Wide-Area
              </button>
              <button
                type="button"
                onClick={() => setSelectedScenario('urban')}
                className={`rounded-md px-3 py-1.5 font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  selectedScenario === 'urban'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Urban / Community
              </button>
            </div>

            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#2A364F] bg-slate-100 dark:bg-[#161F33] hover:bg-slate-200 dark:hover:bg-[#1E293B] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset defaults</span>
            </button>
          </div>
        </div>

        {/* Operating Basis Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="rounded-lg border border-slate-200/80 dark:border-[#1E293B] bg-slate-50/70 dark:bg-[#0B1220] px-3 py-2">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">AM Modeled System</div>
            <div className="font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400 mt-0.5">
              {amRow.sites} site · {amRow.rfOutputPowerKw} kW RF ({amRow.inputPowerKw} kW AC)
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {amRow.hoursPerDay} h/day · ~{amRow.equipmentLifetimeYears}-yr design life
            </div>
          </div>

          <div className="rounded-lg border border-slate-200/80 dark:border-[#1E293B] bg-slate-50/70 dark:bg-[#0B1220] px-3 py-2">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">FM Modeled System</div>
            <div className="font-mono tabular-nums font-semibold text-cyan-600 dark:text-cyan-400 mt-0.5">
              {fmRow.sites} site{fmRow.sites === 1 ? '' : 's'} · {fmRow.rfOutputPowerKw} kW RF ({fmRow.inputPowerKw} kW AC/site)
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {fmRow.hoursPerDay} h/day · ~{fmRow.equipmentLifetimeYears}-yr design life
            </div>
          </div>

          <div className="rounded-lg border border-slate-200/80 dark:border-[#1E293B] bg-slate-50/70 dark:bg-[#0B1220] px-3 py-2">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Lower 5-Year Broadcaster TCO
            </div>
            <div className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
              {lowerCostTech === 'Equal'
                ? 'AM & FM Equal'
                : `${lowerCostTech} saves ${formatEtbMillions(costDeltaEtb)}`}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Undiscounted 5-year sum (excludes audience radios)
            </div>
          </div>
        </div>

        {/* 9-Category Cost Table */}
        <div className="overflow-x-auto -mx-1 px-1">
          <table className="w-full min-w-[680px] text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#1E293B] text-[11.5px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-3">Component</th>
                <th className="py-2.5 px-2.5 whitespace-nowrap">CAPEX / OPEX</th>
                <th className="py-2.5 px-2.5 whitespace-nowrap">Data Basis</th>
                <th className="py-2.5 px-3 text-right text-amber-700 dark:text-amber-400 whitespace-nowrap">
                  AM ({amRow.sites} site{amRow.sites === 1 ? '' : 's'})
                </th>
                <th className="py-2.5 pl-3 text-right text-cyan-700 dark:text-cyan-400 whitespace-nowrap">
                  FM ({fmRow.sites} site{fmRow.sites === 1 ? '' : 's'})
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]">
              {comparisonRows.map((r) => (
                <tr
                  key={r.component}
                  className={
                    r.isTotal
                      ? 'bg-slate-50/90 dark:bg-[#0F172A]/80 font-semibold'
                      : r.isSeparate
                        ? 'bg-amber-500/5'
                        : 'hover:bg-slate-50/60 dark:hover:bg-[#131B2E]/50'
                  }
                >
                  <td className="py-2.5 pr-3 text-slate-800 dark:text-slate-200">
                    <div className={r.isTotal ? 'font-semibold text-slate-900 dark:text-white' : 'font-medium'}>
                      {r.component}
                    </div>
                    {r.note && (
                      <div className="text-[11px] font-normal text-slate-500 dark:text-slate-400 mt-0.5">
                        {r.note}
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-2.5 font-mono text-[11px] text-slate-600 dark:text-slate-400 whitespace-nowrap">
                    {r.category}
                  </td>
                  <td className={`py-2.5 px-2.5 text-[11px] whitespace-nowrap ${provenanceStyle(r.provenance)}`}>
                    {r.provenance}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800 dark:text-slate-100 whitespace-nowrap">
                    {r.amValue}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-slate-800 dark:text-slate-100 whitespace-nowrap">
                    {r.fmValue}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </PanelCard>

      {/* Interactive 5-Year TCO Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <PanelCard className="lg:col-span-7 p-4 space-y-3 min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h4 className="text-[14.5px] font-semibold text-slate-900 dark:text-slate-100">
                Five-Year TCO Breakdown Across Scenarios (Million ETB)
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Initial CAPEX plus 5-year undiscounted OPEX components · Updates live when assumptions change
              </p>
            </div>
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={showSubsidyInChart}
                onChange={(e) => setShowSubsidyInChart(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-blue-600 cursor-pointer"
              />
              <span className="whitespace-nowrap">Overlay optional subsidy</span>
            </label>
          </div>

          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={allFourChartData}
                margin={{ top: 10, right: 12, left: -8, bottom: 4 }}
                maxBarSize={48}
              >
                <CartesianGrid stroke={gridStroke} strokeDasharray="2 3" vertical={false} />
                <XAxis
                  dataKey="name"
                  interval={0}
                  tick={{ fill: tickColor, fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                  axisLine={{ stroke: gridStroke }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: tickColor, fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                  axisLine={{ stroke: gridStroke }}
                  tickLine={false}
                  unit="M"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: '8px',
                    fontSize: '11.5px',
                    fontFamily: 'JetBrains Mono, monospace',
                  }}
                  formatter={(value, name) => [`${Number(value ?? 0).toFixed(2)}M ETB`, String(name ?? '')]}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="CAPEX" name="Initial CAPEX" stackId="tco" fill="#3B82F6" isAnimationActive={false} />
                <Bar dataKey="Energy" name="5-Yr Energy" stackId="tco" fill="#14B8A6" isAnimationActive={false} />
                <Bar dataKey="SiteUtilities" name="5-Yr Site/Util" stackId="tco" fill="#64748B" isAnimationActive={false} />
                <Bar dataKey="Maintenance" name="5-Yr Maint." stackId="tco" fill="#8B5CF6" isAnimationActive={false} />
                <Bar
                  dataKey="Personnel"
                  name="5-Yr Personnel"
                  stackId="tco"
                  fill="#94A3B8"
                  radius={showSubsidyInChart ? [0, 0, 0, 0] : [4, 4, 0, 0]}
                  isAnimationActive={false}
                />
                {showSubsidyInChart && (
                  <Bar
                    dataKey="Subsidy"
                    name="Optional Subsidy"
                    stackId="tco"
                    fill="#F59E0B"
                    radius={[4, 4, 0, 0]}
                    isAnimationActive={false}
                  />
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </PanelCard>

        <PanelCard className="lg:col-span-5 p-4 space-y-3 min-w-0">
          <div>
            <h4 className="text-[14.5px] font-semibold text-slate-900 dark:text-slate-100">
              CAPEX vs. 5-Year OPEX Structure (Million ETB)
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Compares upfront capital intensity against recurring 5-year operating burden
            </p>
          </div>

          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={allFourChartData}
                margin={{ top: 10, right: 12, left: -8, bottom: 4 }}
                maxBarSize={30}
              >
                <CartesianGrid stroke={gridStroke} strokeDasharray="2 3" vertical={false} />
                <XAxis
                  dataKey="name"
                  interval={0}
                  tick={{ fill: tickColor, fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                  axisLine={{ stroke: gridStroke }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: tickColor, fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                  axisLine={{ stroke: gridStroke }}
                  tickLine={false}
                  unit="M"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: '8px',
                    fontSize: '11.5px',
                    fontFamily: 'JetBrains Mono, monospace',
                  }}
                  formatter={(value, name) => [`${Number(value ?? 0).toFixed(2)}M ETB`, String(name ?? '')]}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="CAPEX" name="Initial CAPEX" fill="#3B82F6" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="FiveYrOpex" name="5-Yr OPEX" fill="#10B981" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </PanelCard>
      </div>

      {/* Expandable Editable Cost Assumptions Panel (Progressive Disclosure) */}
      <PanelCard className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-blue-500 shrink-0" />
            <div>
              <h4 className="text-[14.5px] font-semibold text-slate-900 dark:text-slate-100">
                Editable Cost &amp; Operational Assumptions Panel (ETB)
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Substitute your own Ethiopian supplier quotes, EEU quarterly tariff updates, site counts, or receiver subsidy quantities.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEditorOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#2A364F] bg-slate-100 dark:bg-[#161F33] hover:bg-slate-200 dark:hover:bg-[#1E293B] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
            aria-expanded={editorOpen}
          >
            <span>{editorOpen ? 'Hide editable inputs' : 'Edit cost assumptions'}</span>
            {editorOpen ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {editorOpen && (
          <div className="overflow-x-auto -mx-1 px-1 pt-2 border-t border-slate-200 dark:border-[#1E293B]">
            <table className="w-full min-w-[700px] text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#1E293B] text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-3 sticky left-0 z-10 bg-white dark:bg-[#111827]">
                    Parameter (Unit)
                  </th>
                  <th className="py-2 px-2.5 text-amber-600 dark:text-amber-400 whitespace-nowrap">
                    Rural AM
                  </th>
                  <th className="py-2 px-2.5 text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                    Rural FM
                  </th>
                  <th className="py-2 px-2.5 text-blue-600 dark:text-blue-400 whitespace-nowrap">
                    Urban AM
                  </th>
                  <th className="py-2 pl-2.5 text-cyan-600 dark:text-cyan-400 whitespace-nowrap">
                    Urban FM
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]">
                {(
                  [
                    { id: 'operations', label: 'System Operations & Site Count' },
                    { id: 'capex', label: 'Initial Capital Costs (CAPEX)' },
                    { id: 'opex', label: 'Annual Operating Costs (OPEX)' },
                    { id: 'audience', label: 'Audience Receivers & Optional Subsidy (Separate)' },
                  ] as const
                ).map((section) => (
                  <React.Fragment key={section.id}>
                    <tr className="bg-slate-100/80 dark:bg-[#0D1424]">
                      <td
                        colSpan={5}
                        className="py-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300"
                      >
                        {section.label}
                      </td>
                    </tr>
                    {EDITABLE_FIELDS.filter((f) => f.group === section.id).map((field) => (
                      <tr
                        key={field.key}
                        className={
                          field.group === 'audience'
                            ? 'bg-amber-500/5'
                            : 'hover:bg-slate-50/50 dark:hover:bg-[#131B2E]/40'
                        }
                      >
                        <td
                          className={`py-2 pr-3 sticky left-0 z-10 ${
                            field.group === 'audience'
                              ? 'bg-amber-50 dark:bg-[#171A24]'
                              : 'bg-white dark:bg-[#111827]'
                          }`}
                        >
                          <div className="font-medium text-slate-800 dark:text-slate-200">
                            {field.label}
                          </div>
                          <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                            {field.unit} ·{' '}
                            <span className={provenanceStyle(field.provenance)}>
                              {field.provenance}
                            </span>
                          </div>
                        </td>
                        {(
                          [
                            { id: 'ruralAm' as const, label: 'Rural AM' },
                            { id: 'ruralFm' as const, label: 'Rural FM' },
                            { id: 'urbanAm' as const, label: 'Urban AM' },
                            { id: 'urbanFm' as const, label: 'Urban FM' },
                          ] as const
                        ).map((opt) => (
                          <td key={opt.id} className="py-1.5 px-2.5">
                            <input
                              type="number"
                              step={field.step}
                              min={field.min}
                              max={field.max}
                              aria-label={`${field.label} for ${opt.label}`}
                              value={assumptions[opt.id][field.key]}
                              onChange={(e) => handleNumericInput(opt.id, field, e.target.value)}
                              className="w-28 sm:w-32 rounded-md border border-slate-200 dark:border-[#253248] bg-slate-50 dark:bg-[#0B111E] px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-hidden"
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </PanelCard>
    </div>
  );
}
