import React from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  Scale,
} from 'lucide-react';
import { useSimulation } from '../../hooks/useSimulation';
import { SNRSweepChart } from '../charts/SNRSweepChart';
import { PanelCard } from '../common/UIPrimitives';
import {
  AssessmentOptionId,
  EtbTcoBreakdown,
  formatEtbMillions,
  ProvenanceTier,
  ScenarioDecisionEvaluation,
  SOURCED_EEU_COMMERCIAL_TARIFF_ETB_KWH,
} from '../../simulation/assessment';

function winnerLabel(evalResult: ScenarioDecisionEvaluation): string {
  if (!evalResult.isValidWeights || evalResult.winner === 'NONE') {
    return 'No Recommendation (Weights = 0%)';
  }
  if (evalResult.winner === 'TIE') {
    return `Tie (${evalResult.amScoreOutOf100.toFixed(1)} / 100)`;
  }
  return `${evalResult.winner} Leads (${
    evalResult.winner === 'AM'
      ? evalResult.amScoreOutOf100.toFixed(1)
      : evalResult.fmScoreOutOf100.toFixed(1)
  } vs. ${
    evalResult.winner === 'AM'
      ? evalResult.fmScoreOutOf100.toFixed(1)
      : evalResult.amScoreOutOf100.toFixed(1)
  } / 100)`;
}

export function FinalRecommendationTab({
  tcoMap,
  ruralEval,
  urbanEval,
}: {
  tcoMap: Record<AssessmentOptionId, EtbTcoBreakdown>;
  ruralEval: ScenarioDecisionEvaluation;
  urbanEval: ScenarioDecisionEvaluation;
}) {
  const { config, simulation, snrSweep, openLabVerification } = useSimulation();
  const { amMod, fmMod, fmDemod, amMetrics, fmMetrics } = simulation;

  const amBwKHz = amMod.bandwidthHz / 1000;
  const fmBwKHz = fmMod.carsonBandwidthHz / 1000;
  const operatingSnrDb = config.channel.awgnEnabled
    ? simulation.channel.fm.actualSnrDb
    : 40;

  // Extract concrete points from the live SNR sweep to ground the recommendation in measured simulator data
  const sweepAt20 = snrSweep.find((p) => p.snrDb === 20);
  const sweepAt0 = snrSweep.find((p) => p.snrDb === 0);

  return (
    <div className="space-y-6">
      {/* Core Question Hero Synthesis */}
      <PanelCard className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-[#1E293B] pb-3.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-medium text-blue-600 dark:text-blue-400">
              <Scale className="h-3.5 w-3.5 shrink-0" />
              <span>Final Engineering Recommendation</span>
            </div>
            <h3 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              For Which Ethiopian Broadcasting Scenarios Is AM Still Defensible, and Where Is FM Clearly Superior?
            </h3>
          </div>
          <button
            type="button"
            onClick={openLabVerification}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-[#2A364F] bg-slate-50 dark:bg-[#0D1424] hover:bg-slate-100 dark:hover:bg-[#161F33] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Inspect Hand Verification</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <p className="text-[13.5px] leading-relaxed text-slate-700 dark:text-slate-300">
          Neither AM nor FM is universally optimal across Ethiopia. The simulator experiments and field-engineering evaluation establish a clear physical and economic trade-off: <strong>FM</strong> converts extra RF bandwidth (
          <span className="font-mono tabular-nums">{fmBwKHz.toFixed(1)} kHz</span> Carson BW vs.{' '}
          <span className="font-mono tabular-nums">{amBwKHz.toFixed(1)} kHz</span> AM BW in the current lab model) into markedly cleaner post-detection audio whenever received SNR stays above the FM threshold—making it superior for localized, noise-heavy urban environments. <strong>AM</strong> remains defensible only in wide-area rural roles where lower-frequency groundwave diffraction, gradual weak-signal degradation without an abrupt threshold cliff, and single-site regional reach outweigh higher transmitter power and narrower audio fidelity—<em>provided</em> local spectrum, ground conductivity, and AM receiver access are verified.
        </p>

        {/* Live Synthesis KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50/70 dark:bg-[#0B1220] p-3.5">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Rural Decision Matrix (Live)
            </div>
            <div className="text-sm font-bold text-slate-900 dark:text-white mt-1">
              {winnerLabel(ruralEval)}
            </div>
            <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-1">
              5-Yr TCO: AM {formatEtbMillions(tcoMap.ruralAm.tco5YearEtb)} · FM{' '}
              {formatEtbMillions(tcoMap.ruralFm.tco5YearEtb)}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50/70 dark:bg-[#0B1220] p-3.5">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Urban Decision Matrix (Live)
            </div>
            <div className="text-sm font-bold text-slate-900 dark:text-white mt-1">
              {winnerLabel(urbanEval)}
            </div>
            <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-1">
              5-Yr TCO: FM {formatEtbMillions(tcoMap.urbanFm.tco5YearEtb)} · AM{' '}
              {formatEtbMillions(tcoMap.urbanAm.tco5YearEtb)}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50/70 dark:bg-[#0B1220] p-3.5">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Simulator: Above Threshold (20 dB)
            </div>
            <div className="text-sm font-mono tabular-nums font-bold text-cyan-600 dark:text-cyan-400 mt-1">
              {sweepAt20
                ? `FM ${sweepAt20.fmOutputSnrDb.toFixed(1)} dB vs. AM ${sweepAt20.amOutputSnrDb.toFixed(1)} dB`
                : `FM ${fmMetrics.outputSnrDb.toFixed(1)} dB vs. AM ${amMetrics.outputSnrDb.toFixed(1)} dB`}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              {sweepAt20
                ? `NRMSE: FM ${sweepAt20.fmNrmse.toFixed(1)}% vs. AM ${sweepAt20.amNrmse.toFixed(1)}%`
                : 'Measured output SNR advantage'}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50/70 dark:bg-[#0B1220] p-3.5">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Simulator: Weak Signal (0 dB Sweep)
            </div>
            <div className="text-sm font-mono tabular-nums font-bold text-amber-600 dark:text-amber-400 mt-1">
              {sweepAt0
                ? `FM NRMSE ${sweepAt0.fmNrmse.toFixed(1)}% · AM ${sweepAt0.amNrmse.toFixed(1)}%`
                : `FM Margin ${fmDemod.thresholdMarginDb.toFixed(1)} dB`}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              Illustrates FM threshold onset vs. AM gradual decline
            </div>
          </div>
        </div>
      </PanelCard>

      {/* Evidence-Evaluated Hypotheses: When AM Is Defensible vs. When FM Is Superior */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard className="p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-amber-500 shrink-0" />
            <h4 className="text-[15px] font-semibold text-slate-900 dark:text-slate-100">
              When AM Remains Defensible (Conditional Hypothesis)
            </h4>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            AM is not obsolete, but its justification in Ethiopia holds <em>only when all key enabling conditions align</em>:
          </p>
          <ul className="space-y-2 text-[13px] text-slate-700 dark:text-slate-300 leading-relaxed list-disc pl-4">
            <li>
              <strong>Wide-area regional reach is the dominant mandate:</strong> Serving geographically dispersed highland and valley woredas with public-interest speech (agriculture, weather, emergency broadcasts) where VHF line-of-sight shadowing would demand many remote relays.
            </li>
            <li>
              <strong>Suitable MF spectrum, mast land &amp; power are available:</strong> An ECA-assigned MF channel, adequate site area for a tall radiator and buried ground radials, sufficient soil conductivity, and reliable grid plus heavy diesel backup power.
            </li>
            <li>
              <strong>Receiver compatibility is verified locally:</strong> District audience surveys confirm that target rural households actually own or can obtain AM-capable portable sets (rather than relying solely on FM-only mobile handsets).
            </li>
            <li>
              <strong>Lifecycle economics favor a centralized station:</strong> Under our editable ETB model, 1 centralized 10 kW AM site ({formatEtbMillions(tcoMap.ruralAm.tco5YearEtb)}) compares competitively against deploying and maintaining {tcoMap.ruralFm.sites} remote highland FM repeater sites ({formatEtbMillions(tcoMap.ruralFm.tco5YearEtb)}).
            </li>
          </ul>
        </PanelCard>

        <PanelCard className="p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-cyan-500 shrink-0" />
            <h4 className="text-[15px] font-semibold text-slate-900 dark:text-slate-100">
              Where FM Is Clearly Superior (Evidence-Backed)
            </h4>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            FM decisively outperforms AM whenever line-of-sight illumination is achievable and audio quality or site compactness governs:
          </p>
          <ul className="space-y-2 text-[13px] text-slate-700 dark:text-slate-300 leading-relaxed list-disc pl-4">
            <li>
              <strong>Localized urban &amp; community coverage:</strong> Metropolitan footprints (e.g., Addis Ababa illustrative basin) or towns with an accessible ridge or shared tower achieve clean coverage from a single compact 0.5–1 kW site.
            </li>
            <li>
              <strong>Superior noise rejection &amp; audio fidelity:</strong> Confirmed directly by the simulator’s Moderate Noise preset and SNR sweep—above ~10 dB IF SNR, FM’s amplitude limiter strips urban electrical interference and yields substantially higher Output SNR and lower NRMSE than AM.
            </li>
            <li>
              <strong>Lower urban TCO, power draw &amp; maintenance complexity:</strong> Modeled Urban FM 5-year TCO ({formatEtbMillions(tcoMap.urbanFm.tco5YearEtb)}) is a fraction of Urban AM ({formatEtbMillions(tcoMap.urbanAm.tco5YearEtb)}), with 0.9 kW AC draw, simple UPS backup, and Easy (2/5) complexity.
            </li>
            <li>
              <strong>Existing listener hardware ecosystem:</strong> Near-universal FM tuners in feature phones, smartphones, vehicle stereos, and inexpensive home radios maximize audience reach immediately—subject to securing an ECA VHF assignment in congested cities.
            </li>
          </ul>
        </PanelCard>
      </div>

      {/* Live Reused SNR Sweep Chart + Concise Case Study Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 min-w-0">
          <SNRSweepChart
            data={snrSweep}
            operatingSnrDb={operatingSnrDb}
            awgnEnabled={config.channel.awgnEnabled}
            ifBandwidthHz={fmDemod.ifBandwidthHz}
            fsHz={config.generator.fsHz}
            noiseModel={config.channel.noiseModel}
          />
        </div>

        <PanelCard className="lg:col-span-5 p-4 sm:p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3.5">
            <h4 className="text-[15px] font-semibold text-slate-900 dark:text-slate-100">
              Concise Final Recommendations by Case Study
            </h4>

            <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3.5 space-y-1.5 text-xs leading-relaxed">
              <div className="font-semibold text-amber-800 dark:text-amber-300">
                Case Study A — Rural / Wide-Area Ethiopia (Matrix: {ruralEval.winner})
              </div>
              <p className="text-slate-700 dark:text-slate-300">
                {ruralEval.winner === 'AM'
                  ? `Under current assumptions (AM ${ruralEval.amScoreOutOf100.toFixed(1)} vs. FM ${ruralEval.fmScoreOutOf100.toFixed(1)} / 100), AM is recommended as the wide-area backbone for rugged dispersed regions—contingent on local soil-conductivity checks, ECA MF clearance, and verified rural AM radio ownership. Where shared telecom hilltops already exist and FM-only phones dominate, consider a hybrid architecture (AM wide-area primary + solar FM relays for major rural towns).`
                  : ruralEval.winner === 'FM'
                    ? `Under your adjusted weights/ratings (FM ${ruralEval.fmScoreOutOf100.toFixed(1)} vs. AM ${ruralEval.amScoreOutOf100.toFixed(1)} / 100), a distributed solar-backed FM relay network is recommended—requiring careful ridge-top RF siting (ITU-R P.1546) and STL backhaul maintenance.`
                    : `AM and FM currently tie or have no active weights. Conduct a site-specific propagation survey and local receiver audit before selecting a single rural technology.`}
              </p>
            </div>

            <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/5 p-3.5 space-y-1.5 text-xs leading-relaxed">
              <div className="font-semibold text-cyan-800 dark:text-cyan-300">
                Case Study B — Urban / Community Radio (Matrix: {urbanEval.winner})
              </div>
              <p className="text-slate-700 dark:text-slate-300">
                {urbanEval.winner === 'FM'
                  ? `Under current assumptions (FM ${urbanEval.fmScoreOutOf100.toFixed(1)} vs. AM ${urbanEval.amScoreOutOf100.toFixed(1)} / 100), VHF FM is clearly recommended for urban community broadcasting due to superior noise immunity above threshold, audio fidelity for speech/music, ubiquitous FM receivers, lowest 5-year TCO (${formatEtbMillions(tcoMap.urbanFm.tco5YearEtb)}), and Easy (2/5) rooftop deployment—with ECA frequency availability as the primary regulatory gate.`
                  : urbanEval.winner === 'AM'
                    ? `Under your adjusted weights/ratings (AM ${urbanEval.amScoreOutOf100.toFixed(1)} vs. FM ${urbanEval.fmScoreOutOf100.toFixed(1)} / 100), AM scores ahead—typically justified only if urban FM spectrum is completely unavailable or regional spill-over reach is prioritized over audio fidelity.`
                    : `AM and FM currently tie or have no active weights. Confirm metropolitan ECA spectrum availability and target audience listening devices.`}
              </p>
            </div>
          </div>

          <p className="text-[11.5px] text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-[#1E293B] pt-2.5 leading-relaxed">
            Every verdict above updates live from your weighted decision matrix and ETB cost assumptions—never hardcoded.
          </p>
        </PanelCard>
      </div>
    </div>
  );
}

interface SourceRecord {
  id: string;
  institution: string;
  title: string;
  url: string;
  tier: ProvenanceTier;
  usedFor: string;
}

const REFERENCES: SourceRecord[] = [
  {
    id: 'eca',
    institution: 'Ethiopian Communications Authority (ECA)',
    title: 'Communications Service Proclamation No. 1148/2019 & National Table of Frequency Allocations (NTFA)',
    url: 'https://eca.et',
    tier: 'Verified Fact',
    usedFor:
      'Sole statutory authority managing Ethiopian radio frequency spectrum allocation, technical licensing, and interference coordination for AM/FM broadcasting.',
  },
  {
    id: 'ema',
    institution: 'Ethiopian Media Authority (EMA)',
    title: 'Media Proclamation No. 1238/2021 — Public, Commercial & Community Broadcasting Licensing',
    url: 'https://ema.gov.et',
    tier: 'Verified Fact',
    usedFor:
      'Content and broadcasting service licensing prerequisite required before broadcasters apply to ECA for RF frequency assignment.',
  },
  {
    id: 'eeu',
    institution: 'Ethiopian Electric Utility (EEU)',
    title: 'Multi-Year Electricity Tariff Reform Schedule (2024–2028) — Commercial / General Service & Industrial Categories',
    url: 'https://www.eeu.gov.et',
    tier: 'Sourced Market Data',
    usedFor: `Commercial flat-rate energy benchmark (~5.0141 ETB/kWh base under late-2025/2026 quarterly reform schedule, plus 15% VAT and 0.5% regulatory fee => ~${SOURCED_EEU_COMMERCIAL_TARIFF_ETB_KWH.toFixed(2)} ETB/kWh editable default; rates adjust quarterly toward 2028 cost recovery).`,
  },
  {
    id: 'itu-p368',
    institution: 'International Telecommunication Union (ITU-R)',
    title: 'Recommendation ITU-R P.368 — Ground-wave propagation curves for frequencies between 10 kHz and 30 MHz',
    url: 'https://www.itu.int/rec/R-REC-P.368',
    tier: 'Verified Fact',
    usedFor:
      'Technical foundation for MF AM groundwave field-strength estimation as a function of frequency, ground conductivity, distance, and antenna characteristics.',
  },
  {
    id: 'itu-p1546',
    institution: 'International Telecommunication Union (ITU-R)',
    title: 'Recommendation ITU-R P.1546 — Method for point-to-area predictions for terrestrial services in 30 MHz to 4 000 MHz',
    url: 'https://www.itu.int/rec/R-REC-P.1546',
    tier: 'Verified Fact',
    usedFor:
      'Standard engineering methodology for VHF Band II (87.5–108 MHz) FM coverage planning, antenna height gain, terrain clearance, and urban clutter losses.',
  },
  {
    id: 'itu-rr',
    institution: 'International Telecommunication Union (ITU-R)',
    title: 'ITU Radio Regulations — Region 1 Sound Broadcasting Bands (MF 531–1602 kHz, 9 kHz raster; VHF Band II 87.5–108 MHz)',
    url: 'https://www.itu.int/pub/R-REG-RR',
    tier: 'Verified Fact',
    usedFor:
      'International spectrum allocation structure applicable to Ethiopia (ITU Region 1) governing AM and FM channel rasters and cross-border coordination.',
  },
];

const EVIDENCE_CLASSIFICATION_ROWS: {
  tier: ProvenanceTier;
  colorClass: string;
  items: string;
  verificationNote: string;
}[] = [
  {
    tier: 'Verified Fact',
    colorClass: 'text-emerald-700 dark:text-emerald-400',
    items:
      'ECA (Proclamation 1148/2019) & EMA (Proclamation 1238/2021) dual regulatory roles; ITU Region 1 MF (9 kHz) & VHF FM (87.5–108 MHz) bands; ITU-R P.368 & P.1546 propagation mechanisms; mathematical DSP simulator outputs (SNR, NRMSE, Carson BW, FM threshold behavior).',
    verificationNote:
      'Directly verifiable from statutory/ITU documentation and reproducible simulator runs.',
  },
  {
    tier: 'Sourced Market Data',
    colorClass: 'text-blue-700 dark:text-blue-400',
    items:
      'EEU General Service / Commercial electricity tariff benchmark (~5.0141 ETB/kWh base + 15% VAT + 0.5% regulatory fee ≈ 5.79 ETB/kWh) and progressive quarterly adjustment schedule through 2028.',
    verificationNote:
      'Verify exact current quarter tariff and applicable low/medium-voltage industrial demand charges directly with EEU before budgeting.',
  },
  {
    tier: 'Engineering Estimate',
    colorClass: 'text-amber-700 dark:text-amber-400',
    items:
      'Transmitter AC wall-plug input power draw from RF output & cooling overhead, assumed 12–15 year equipment design lifetimes, annual preventive maintenance & backup diesel allowances, and 1–5 implementation/maintenance complexity ratings.',
    verificationNote:
      'Grounded in standard broadcast engineering practice; varies with transmitter vendor efficiency (Class-D/E AM, LDMOS FM) and local grid outage hours.',
  },
  {
    tier: 'Illustrative Assumption',
    colorClass: 'text-slate-600 dark:text-slate-400',
    items:
      'ETB hardware/antenna/tower/installation cost bands, 1 rural AM site vs. 3 rural FM relay sites comparison ratio, site lease/staffing figures, consumer radio retail prices (~1,400–1,600 ETB), default 6-criterion decision weights & starting 1–5 ratings.',
    verificationNote:
      'NOT supplier quotations or market surveys. Replace with formal RFQ bids, local salary scales, and site surveys using the editable Cost & Decision Matrix panels.',
  },
];

export function SourcesAndLimitationsTab() {
  return (
    <div className="space-y-6">
      {/* 4-Tier Transparency Classification */}
      <PanelCard className="p-4 sm:p-5 space-y-4">
        <div>
          <h3 className="text-[15.5px] font-semibold text-slate-900 dark:text-slate-100">
            Transparent Evidence &amp; Assumption Classification
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Every numerical figure and engineering claim in this assessment falls into one of four explicit provenance tiers—never mixing illustrative models with verified Ethiopian procurement quotes.
          </p>
        </div>

        <div className="overflow-x-auto -mx-1 px-1">
          <table className="w-full min-w-[660px] text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#1E293B] text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-3 w-[170px]">Classification Tier</th>
                <th className="py-2.5 px-3">Included Items in This Assessment</th>
                <th className="py-2.5 pl-3 w-[250px]">Action / Verification Required</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B] text-[12.5px]">
              {EVIDENCE_CLASSIFICATION_ROWS.map((row) => (
                <tr key={row.tier} className="align-top">
                  <td className={`py-3 pr-3 font-semibold whitespace-nowrap ${row.colorClass}`}>
                    {row.tier}
                  </td>
                  <td className="py-3 px-3 text-slate-700 dark:text-slate-300 leading-relaxed">
                    {row.items}
                  </td>
                  <td className="py-3 pl-3 text-slate-600 dark:text-slate-400 leading-relaxed">
                    {row.verificationNote}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </PanelCard>

      {/* Credible Sources & Institutional References */}
      <PanelCard className="p-4 sm:p-5 space-y-3.5">
        <div>
          <h3 className="text-[15.5px] font-semibold text-slate-900 dark:text-slate-100">
            Credible Sources &amp; Technical References
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Regulatory institutions, energy authority benchmarks, and international RF propagation standards cited across this assessment.
          </p>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-[#1E293B]">
          {REFERENCES.map((ref) => (
            <div
              key={ref.id}
              className="py-3 first:pt-1 last:pb-0 flex flex-col sm:flex-row sm:items-start justify-between gap-2.5"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {ref.institution}
                  </span>
                  <span aria-hidden="true" className="text-slate-400">·</span>
                  <span
                    className={
                      ref.tier === 'Verified Fact'
                        ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                        : 'text-blue-700 dark:text-blue-400 font-medium'
                    }
                  >
                    {ref.tier}
                  </span>
                </div>
                <div className="text-[13px] font-medium text-slate-800 dark:text-slate-200">
                  {ref.title}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {ref.usedFor}
                </p>
              </div>

              <a
                href={ref.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-[#2A364F] bg-slate-50 dark:bg-[#0D1424] hover:bg-slate-100 dark:hover:bg-[#161F33] px-2.5 py-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 shrink-0 self-start whitespace-nowrap"
              >
                <span>Source</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          ))}
        </div>
      </PanelCard>

      {/* Explicit Engineering & Simulator Limitations */}
      <PanelCard className="p-4 sm:p-5 space-y-3">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
          <div className="space-y-2 text-[13px] text-slate-700 dark:text-slate-300 leading-relaxed">
            <h3 className="text-[15px] font-semibold text-slate-900 dark:text-slate-100">
              Engineering Scope &amp; Limitations
            </h3>
            <ul className="space-y-1.5 list-disc pl-4">
              <li>
                <strong>Not an RF coverage-planning tool:</strong> AM/FM LAB is an educational baseband/passband DSP simulator using scaled carrier frequencies (e.g., 100 kHz synthetic, 60 kHz voice RF). Its waveforms and SNR metrics illustrate modulation physics—they do <em>not</em> predict kilometer-scale broadcast footprints.
              </li>
              <li>
                <strong>Site-specific RF engineering is mandatory before deployment:</strong> Actual Ethiopian AM or FM coverage requires Digital Elevation Model (DEM) terrain profiles, soil-conductivity measurements (for MF groundwave), ITU-R P.368 / P.1546 propagation modeling, antenna radiation-pattern verification, and co-channel/adjacent-channel interference studies.
              </li>
              <li>
                <strong>Regulatory and financial validation required:</strong> Any real deployment must obtain a broadcasting license from EMA, frequency and site authorization from ECA, current quarterly EEU commercial/industrial tariffs, formal imported-equipment RFQ quotes (including customs duties and FX risk), and district-level audience receiver ownership surveys.
              </li>
              <li>
                <strong>Undiscounted 5-year TCO boundary:</strong> The financial model explicitly omits Ethiopian CPI inflation, ETB exchange-rate shifts, capital financing interest, and post-year-5 major transmitter overhaul or replacement costs.
              </li>
            </ul>
          </div>
        </div>
      </PanelCard>
    </div>
  );
}
