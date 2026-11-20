import React from 'react';
import { useSimulation } from '../hooks/useSimulation';
import { SNRSweepChart } from '../components/charts/SNRSweepChart';
import { TCOChart } from '../components/charts/TCOChart';
import { PanelCard, StatusBadge } from '../components/common/UIPrimitives';
import { TCOAssumptions, TCOColumnAssumption } from '../types/simulation';

interface TCORowSpec {
  key: keyof TCOColumnAssumption;
  label: string;
  unit: string;
  step: number;
}

const TCO_INPUT_ROWS: TCORowSpec[] = [
  { key: 'sites', label: 'Sites required', unit: 'count', step: 1 },
  { key: 'equipmentKUsd', label: 'Equipment & installation', unit: 'k USD / site', step: 5 },
  { key: 'mastSiteKUsd', label: 'Mast, antenna & site works', unit: 'k USD / site', step: 5 },
  { key: 'powerKw', label: 'Electrical power draw', unit: 'kW / site', step: 0.5 },
  { key: 'hoursPerDay', label: 'Operating hours', unit: 'h / day', step: 1 },
  { key: 'electricityUsdPerKwh', label: 'Electricity cost', unit: 'USD / kWh', step: 0.01 },
  { key: 'maintenancePctPerYr', label: 'Maintenance', unit: '% capex / yr', step: 0.5 },
  { key: 'licenceKUsdPerYr', label: 'Licence & spectrum fee', unit: 'k USD / yr / site', step: 0.5 },
  { key: 'staffKUsdPerYr', label: 'Staff & operations', unit: 'k USD / yr / site', step: 1 },
];

export function AMvsFM() {
  const {
    config,
    simulation,
    snrSweep,
    tcoAssumptions,
    setTcoAssumptions,
    tcoBreakdown,
    resetTco,
  } = useSimulation();

  const { generator, am, fm, channel } = config;
  const { amMod, fmMod, amMetrics, fmMetrics } = simulation;

  const amBwKHz = amMod.bandwidthHz / 1000;
  const fmBwKHz = fmMod.carsonBandwidthHz / 1000;
  const bwRatio = fmBwKHz / Math.max(0.1, amBwKHz);

  const ruralAm = tcoBreakdown[0];
  const ruralFm = tcoBreakdown[1];
  const urbanAm = tcoBreakdown[2];
  const urbanFm = tcoBreakdown[3];

  const ruralAmWins = ruralAm.total5YrKUsd <= ruralFm.total5YrKUsd;
  const ruralWinner = ruralAmWins ? ruralAm : ruralFm;
  const ruralLoser = ruralAmWins ? ruralFm : ruralAm;
  const ruralSavingsK = ruralLoser.total5YrKUsd - ruralWinner.total5YrKUsd;
  const ruralSavingsPct =
    ruralLoser.total5YrKUsd > 0 ? (ruralSavingsK / ruralLoser.total5YrKUsd) * 100 : 0;
  const ruralLargestPct =
    ruralWinner.total5YrKUsd > 0 ? (ruralWinner.capexKUsd / ruralWinner.total5YrKUsd) * 100 : 0;

  const urbanFmWins = urbanFm.total5YrKUsd <= urbanAm.total5YrKUsd;
  const urbanWinner = urbanFmWins ? urbanFm : urbanAm;
  const urbanLoser = urbanFmWins ? urbanAm : urbanFm;
  const urbanSavingsK = urbanLoser.total5YrKUsd - urbanWinner.total5YrKUsd;
  const urbanSavingsPct =
    urbanLoser.total5YrKUsd > 0 ? (urbanSavingsK / urbanLoser.total5YrKUsd) * 100 : 0;
  const urbanLargestPct =
    urbanWinner.total5YrKUsd > 0 ? (urbanWinner.capexKUsd / urbanWinner.total5YrKUsd) * 100 : 0;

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

  return (
    <div className="space-y-6">
      {/* 01 TECHNICAL COMPARISON */}
      <section className="space-y-3">
        <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
          01 &nbsp; TECHNICAL COMPARISON
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
          <PanelCard className="xl:col-span-7 p-5 flex flex-col justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Head-to-head at current settings
              </h2>
              <p className="text-[11px] font-mono text-slate-500 mt-0.5 mb-4">
                fm = {(generator.fmHz / 1000).toFixed(1)} kHz · μ = {am.modulationIndex.toFixed(2)}{' '}
                · Δf = {(fm.deviationHz / 1000).toFixed(1)} kHz · input SNR{' '}
                {channel.awgnEnabled ? `${channel.snrDb.toFixed(0)} dB` : '∞'}
              </p>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-[#1E293B] text-[10px] font-mono uppercase tracking-wider">
                      <th className="py-2 pr-3 text-slate-500" />
                      <th className="py-2 px-3 text-amber-600 dark:text-amber-400">
                        — AM · {am.mode.toUpperCase()}
                      </th>
                      <th className="py-2 pl-3 text-emerald-600 dark:text-emerald-400">
                        — FM · β = {fmMod.beta.toFixed(2)}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]">
                    <tr>
                      <td className="py-3 pr-3 font-medium text-slate-600 dark:text-slate-400">
                        Bandwidth
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                          {amBwKHz.toFixed(1)} kHz
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">BW = 2 fm</div>
                      </td>
                      <td className="py-3 pl-3">
                        <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                          {fmBwKHz.toFixed(1)} kHz
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">
                          Carson: 2(Δf + fm) · {bwRatio.toFixed(2)} × AM
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 pr-3 font-medium text-slate-600 dark:text-slate-400">
                        Recovery error
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                          {amMetrics.nrmsePercent.toFixed(1)} % NRMSE
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">
                          at {channel.awgnEnabled ? `${channel.snrDb.toFixed(0)} dB` : 'clean'} input SNR
                        </div>
                      </td>
                      <td className="py-3 pl-3">
                        <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                          {fmMetrics.nrmsePercent.toFixed(1)} % NRMSE
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">
                          Output SNR {fmMetrics.outputSnrDb.toFixed(1)} dB · lower NRMSE is better
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 pr-3 font-medium text-slate-600 dark:text-slate-400">
                        Noise behaviour
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          Degrades gradually
                        </div>
                        <div className="text-[11px] text-slate-500">
                          noise adds directly to the envelope
                        </div>
                      </td>
                      <td className="py-3 pl-3">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          Better above ≈ 10 dB
                        </div>
                        <div className="text-[11px] text-slate-500">
                          amplitude noise rejected by limiter; click noise below threshold
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 pr-3 font-medium text-slate-600 dark:text-slate-400">
                        Power efficiency
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                          η = {amMod.efficiencyPercent.toFixed(1)} %
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">
                          {am.mode === 'dsb-sc'
                            ? 'carrier suppressed'
                            : `μ² / (2 + μ²) at μ = ${am.modulationIndex.toFixed(2)} · most power in carrier`}
                        </div>
                      </td>
                      <td className="py-3 pl-3">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          Constant envelope
                        </div>
                        <div className="text-[11px] text-slate-500">
                          all transmitted power is usable · tolerates efficient nonlinear amplifiers
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 pr-3 font-medium text-slate-600 dark:text-slate-400">
                        Receiver &amp; transmitter
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          Envelope detector
                        </div>
                        <div className="text-[11px] text-slate-500">
                          diode + RC low-pass · low circuit complexity; linear PA needed
                        </div>
                      </td>
                      <td className="py-3 pl-3">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          Limiter + discriminator
                        </div>
                        <div className="text-[11px] text-slate-500">
                          more circuitry than AM, supports Class-C efficient RF stages
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 pr-3 font-medium text-slate-600 dark:text-slate-400">
                        Typical propagation
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          Long range per site
                        </div>
                        <div className="text-[11px] text-slate-500">
                          medium-frequency groundwave / skywave
                        </div>
                      </td>
                      <td className="py-3 pl-3">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          Line-of-sight range
                        </div>
                        <div className="text-[11px] text-slate-500">
                          VHF · limited by terrain and mast height
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-4 rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0C1322] px-3 py-2 text-[11px] text-slate-500 dark:text-slate-400">
              <strong className="text-slate-700 dark:text-slate-200">Educational scale note:</strong>{' '}
              The simulator’s 3–5 kHz message frequencies and 100 kHz carrier are scaled laboratory
              test signals for discrete-time inspection—not actual ITU broadcast band allocations
              (e.g., 535–1605 kHz MW AM or 88–108 MHz VHF FM).
            </div>
          </PanelCard>

          <div className="xl:col-span-5">
            <SNRSweepChart
              data={snrSweep}
              operatingSnrDb={channel.snrDb}
              awgnEnabled={channel.awgnEnabled}
            />
          </div>
        </div>
      </section>

      {/* 02 BROADCASTING SCENARIOS · ETHIOPIA */}
      <section className="space-y-3">
        <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
          02 &nbsp; BROADCASTING SCENARIOS · ETHIOPIA
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Rural */}
          <PanelCard className="p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Rural / wide-area broadcasting
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Reach scattered communities from as few sites as possible
                  </p>
                </div>
                <StatusBadge tone="info" label="Coverage-driven" />
              </div>

              <ul className="space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                <li className="flex items-start gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-400 mt-1.5 shrink-0" />
                  <span>
                    Highland terrain and dispersed settlements favour long range per site:
                    medium-frequency AM can cover a wide area from one high-power transmitter,
                    while VHF FM is line-of-sight and may need several relay sites.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-400 mt-1.5 shrink-0" />
                  <span>
                    Grid access and fuel or solar supply drive running cost at remote sites.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-400 mt-1.5 shrink-0" />
                  <span>
                    AM audio is band-limited and more exposed to noise, which is usually acceptable
                    for speech and news.
                  </span>
                </li>
              </ul>
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0C1322] p-3.5 flex items-center justify-between gap-4">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
                  LOWEST 5-YEAR TCO · CURRENT ASSUMPTIONS
                </div>
                <div className="text-xs font-medium text-slate-700 dark:text-slate-200 mt-0.5">
                  {ruralWinner.technology} is {ruralSavingsPct.toFixed(0)} % below{' '}
                  {ruralLoser.technology} (${ruralLoser.total5YrKUsd.toFixed(0)}k)
                </div>
              </div>
              <div className="text-right">
                <div className="mb-1 flex justify-end">
                  <StatusBadge
                    tone={ruralAmWins ? 'warning' : 'success'}
                    label={ruralWinner.technology}
                  />
                </div>
                <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  ${ruralWinner.total5YrKUsd.toFixed(0)}k
                </div>
              </div>
            </div>
          </PanelCard>

          {/* Urban */}
          <PanelCard className="p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Urban / community broadcasting
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Clear audio for dense populations in a crowded band plan
                  </p>
                </div>
                <StatusBadge tone="info" label="Quality-driven" />
              </div>

              <ul className="space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                <li className="flex items-start gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-400 mt-1.5 shrink-0" />
                  <span>
                    FM offers wider audio bandwidth and better noise performance above threshold,
                    suiting music and talk programming.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-400 mt-1.5 shrink-0" />
                  <span>
                    One low-power FM transmitter can cover a town or district, and limited range
                    reduces interference between neighbouring stations.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-400 mt-1.5 shrink-0" />
                  <span>
                    FM receivers are typically common in phones and low-cost radios, which helps
                    community stations reach listeners.
                  </span>
                </li>
              </ul>
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0C1322] p-3.5 flex items-center justify-between gap-4">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
                  LOWEST 5-YEAR TCO · CURRENT ASSUMPTIONS
                </div>
                <div className="text-xs font-medium text-slate-700 dark:text-slate-200 mt-0.5">
                  {urbanWinner.technology} is {urbanSavingsPct.toFixed(0)} % below{' '}
                  {urbanLoser.technology} (${urbanLoser.total5YrKUsd.toFixed(0)}k)
                </div>
              </div>
              <div className="text-right">
                <div className="mb-1 flex justify-end">
                  <StatusBadge
                    tone={urbanFmWins ? 'success' : 'warning'}
                    label={urbanWinner.technology}
                  />
                </div>
                <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  ${urbanWinner.total5YrKUsd.toFixed(0)}k
                </div>
              </div>
            </div>
          </PanelCard>
        </div>
      </section>

      {/* 03 FIVE-YEAR TOTAL COST OF OWNERSHIP */}
      <section className="space-y-3">
        <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
          03 &nbsp; FIVE-YEAR TOTAL COST OF OWNERSHIP
        </div>

        <PanelCard className="p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Editable assumptions
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Per transmitter site · all results below update as you type
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <StatusBadge
                tone="warning"
                label="Illustrative defaults — replace with local quotes"
              />
              <button
                type="button"
                onClick={resetTco}
                className="rounded-lg border border-slate-200 dark:border-[#2A364F] bg-slate-100 dark:bg-[#161F33] hover:bg-slate-200 dark:hover:bg-[#1E293B] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              >
                Reset defaults
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#1E293B] text-[10px] font-mono uppercase tracking-wider text-slate-500">
                  <th className="py-2 pr-3" rowSpan={2}>
                    Assumption
                  </th>
                  <th className="py-2 px-3" rowSpan={2}>
                    Unit
                  </th>
                  <th className="py-1.5 px-2 text-center text-blue-600 dark:text-blue-400" colSpan={2}>
                    RURAL / WIDE-AREA
                  </th>
                  <th className="py-1.5 px-2 text-center text-blue-600 dark:text-blue-400" colSpan={2}>
                    URBAN / COMMUNITY
                  </th>
                </tr>
                <tr className="border-b border-slate-200 dark:border-[#1E293B] text-[10px] font-mono uppercase tracking-wider">
                  <th className="py-1.5 px-2 text-amber-600 dark:text-amber-400">AM</th>
                  <th className="py-1.5 px-2 text-emerald-600 dark:text-emerald-400">FM</th>
                  <th className="py-1.5 px-2 text-amber-600 dark:text-amber-400">AM</th>
                  <th className="py-1.5 px-2 text-emerald-600 dark:text-emerald-400">FM</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]">
                {TCO_INPUT_ROWS.map((row) => (
                  <tr key={row.key}>
                    <td className="py-2 pr-3 font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">
                      {row.label}
                    </td>
                    <td className="py-2 px-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {row.unit}
                    </td>
                    {(['ruralAm', 'ruralFm', 'urbanAm', 'urbanFm'] as const).map((colKey) => (
                      <td key={colKey} className="py-1.5 px-1.5 min-w-[96px]">
                        <input
                          type="number"
                          step={row.step}
                          min={0}
                          value={tcoAssumptions[colKey][row.key]}
                          onChange={(e) => updateCell(colKey, row.key, e.target.value)}
                          className="w-full rounded-md border border-slate-300 dark:border-[#243044] bg-slate-50 dark:bg-[#090E1A] px-2.5 py-1 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-[11px] font-mono text-slate-500">
            Energy = sites × kW × h/day × 365 × tariff × 5 yr · Maintenance = capex × % × 5 yr ·
            Undiscounted, USD, excludes receivers and inflation.
          </p>
        </PanelCard>
      </section>

      {/* 04 RESULTS */}
      <section className="space-y-4">
        <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
          04 &nbsp; RESULTS
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-8">
            <TCOChart rows={tcoBreakdown} />
          </div>

          <div className="lg:col-span-4 flex flex-col gap-4 justify-between">
            <PanelCard className="p-5 space-y-2 flex-1 flex flex-col justify-center">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
                RURAL / WIDE-AREA
              </div>
              <div>
                <StatusBadge
                  tone={ruralAmWins ? 'warning' : 'success'}
                  label={`${ruralWinner.technology} lowest TCO`}
                />
              </div>
              <div className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 pt-1">
                ${ruralWinner.total5YrKUsd.toFixed(0)}k
              </div>
              <p className="text-xs text-slate-500">
                Saves ${ruralSavingsK.toFixed(0)}k ({ruralSavingsPct.toFixed(0)} %) against{' '}
                {ruralLoser.technology} over five years.
              </p>
              <p className="text-[11px] font-mono text-slate-500">
                Largest block: capex ({ruralLargestPct.toFixed(0)} %)
              </p>
            </PanelCard>

            <PanelCard className="p-5 space-y-2 flex-1 flex flex-col justify-center">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
                URBAN / COMMUNITY
              </div>
              <div>
                <StatusBadge
                  tone={urbanFmWins ? 'success' : 'warning'}
                  label={`${urbanWinner.technology} lowest TCO`}
                />
              </div>
              <div className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 pt-1">
                ${urbanWinner.total5YrKUsd.toFixed(0)}k
              </div>
              <p className="text-xs text-slate-500">
                Saves ${urbanSavingsK.toFixed(0)}k ({urbanSavingsPct.toFixed(0)} %) against{' '}
                {urbanLoser.technology} over five years.
              </p>
              <p className="text-[11px] font-mono text-slate-500">
                Largest block: capex ({urbanLargestPct.toFixed(0)} %)
              </p>
            </PanelCard>
          </div>
        </div>

        {/* Cost breakdown table */}
        <PanelCard className="p-5">
          <div className="mb-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Cost breakdown
            </h2>
            <p className="text-xs font-mono text-slate-500 mt-0.5">k USD over five years</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs font-mono tabular-nums">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#1E293B] text-[10px] uppercase tracking-wider text-slate-500">
                  <th className="py-2 pr-4">OPTION</th>
                  <th className="py-2 px-3">CAPEX</th>
                  <th className="py-2 px-3">ENERGY</th>
                  <th className="py-2 px-3">MAINT.</th>
                  <th className="py-2 px-3">LICENCE</th>
                  <th className="py-2 px-3">STAFF</th>
                  <th className="py-2 px-3">5-YR TCO</th>
                  <th className="py-2 pl-3">AVG / YR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]">
                {tcoBreakdown.map((row) => {
                  const isWinner = row.id === ruralWinner.id || row.id === urbanWinner.id;
                  return (
                    <tr key={row.id}>
                      <td className="py-2.5 pr-4 font-sans font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        <span
                          className={`inline-block w-2.5 h-0.5 mr-2 align-middle ${
                            row.technology === 'AM' ? 'bg-amber-400' : 'bg-emerald-400'
                          }`}
                        />
                        {row.label}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                        {row.capexKUsd.toFixed(1)}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                        {row.energyKUsd.toFixed(1)}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                        {row.maintenanceKUsd.toFixed(1)}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                        {row.licenceKUsd.toFixed(1)}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                        {row.staffKUsd.toFixed(1)}
                      </td>
                      <td
                        className={`py-2.5 px-3 font-semibold ${
                          isWinner
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {row.total5YrKUsd.toFixed(1)}
                      </td>
                      <td className="py-2.5 pl-3 text-slate-700 dark:text-slate-300">
                        {row.avgPerYrKUsd.toFixed(1)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </PanelCard>
      </section>
    </div>
  );
}
