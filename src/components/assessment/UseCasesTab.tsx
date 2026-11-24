import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { PanelCard } from '../common/UIPrimitives';
import {
  SimulatorEvidenceBridge,
  TerrainPropagationDiagram,
} from './AssessmentDiagrams';
import { ScenarioDecisionEvaluation } from '../../simulation/assessment';

interface FactorBlock {
  code: string;
  title: string;
  summary: string;
  detail: string;
}

const RURAL_FACTORS: FactorBlock[] = [
  {
    code: 'A',
    title: 'Terrain & Propagation',
    summary:
      'Lower-frequency MF AM groundwaves diffract around ridges more effectively than line-of-sight VHF FM, though AM range is never automatic.',
    detail:
      'Ethiopia combines steep highlands, escarpments, rift valleys, and lowland plains. Medium-wave AM (531–1602 kHz, wavelengths ~187–565 m) can bend over terrain obstructions via groundwave propagation, whereas VHF FM (87.5–108 MHz, wavelengths ~2.8–3.4 m) depends heavily on unobstructed line-of-sight and develops deep shadow zones behind mountains. However, AM does not automatically travel farther in every setting: actual MF coverage depends strongly on operating frequency (lower MF suffers less ground attenuation), transmitter RF power, antenna electrical height and radial ground efficiency, local soil conductivity (rocky dry highlands attenuate groundwaves faster than moist fertile soils), and day-versus-night ionospheric skywave changes (which extend nighttime range but also introduce co-channel fading and interference). Elevated transmitter placement and ridge-top repeaters can substantially expand FM reach.',
  },
  {
    code: 'B',
    title: 'Coverage & Multi-Site Infrastructure',
    summary:
      'Serving dispersed woredas via FM requires multiple hilltop relay stations and STL backhaul; AM concentrates hardware into fewer high-power sites.',
    detail:
      'For geographically dispersed agricultural and pastoral communities, a single centrally placed MF AM transmitter (with a tall mast and ground screen) can serve a broad regional footprint without intermediate relays. Achieving comparable continuous coverage with VHF FM over rugged highlands requires a network of hilltop repeaters, microwave or satellite Studio-to-Transmitter Links (STL), access roads, fencing, and independent site power systems—multiplying civil works and ongoing field logistics.',
  },
  {
    code: 'C',
    title: 'Spectrum & Coordination',
    summary:
      'AM channels occupy ~9 kHz (ITU Region 1) versus ~200 kHz channel spacing for broadcast FM; both require ECA spectrum assignment after EMA licensing.',
    detail:
      'In the simulator, Carson’s rule shows why FM occupies significantly more RF bandwidth than AM for the same 3–5 kHz message. In Ethiopian practice (ITU Region 1), MF AM channels are spaced at 9 kHz while VHF FM broadcast allocations use 100–200 kHz planning grids across 87.5–108 MHz. Although rural VHF spectrum is typically less congested than Addis Ababa, deploying multiple overlapping FM relays still requires careful non-interfering frequency coordination with the Ethiopian Communications Authority (ECA), while MF AM nighttime skywave propagation requires regional and cross-border ITU Region 1 coordination.',
  },
  {
    code: 'D',
    title: 'Receiver Availability (Requires Local Verification)',
    summary:
      'Low-cost AM/FM portable radios remain accessible, but FM-only mobile handsets mean rural AM receiver ownership cannot be assumed without survey data.',
    detail:
      'Hardware accessibility directly determines whether emergency alerts and agricultural advisories reach households. Envelope-detector AM/FM battery or solar portable radios are relatively inexpensive, and AM receivers tolerate simple analog circuitry. However, many modern low-cost feature phones and smartphones sold in Ethiopia include VHF FM tuners (using wired earphones as an antenna) without MF AM reception. Broadcasters must therefore conduct local district-level audience surveys rather than assuming every rural household owns an AM-capable radio.',
  },
  {
    code: 'E',
    title: 'Power & Infrastructure Resilience',
    summary:
      'High-power MF AM requires heavy continuous electrical supply and diesel backup; lower-power rural FM relays can use solar-PV hybrid systems.',
    detail:
      'Wide-area AM transmitters (e.g., 10 kW RF output, ~18 kW AC input including cooling and auxiliaries) consume substantially more electrical power than a single low-power FM site. In rural areas experiencing grid instability or off-grid operation, sustaining a high-power AM station requires heavy diesel generators, fuel storage, and scheduled deliveries. Individual 1–2 kW FM repeaters draw less power per site and can often run on solar-PV plus battery banks or smaller standby generators—though power reliability must then be maintained across multiple remote hilltops.',
  },
];

const URBAN_FACTORS: FactorBlock[] = [
  {
    code: '1',
    title: 'Terrain, Buildings & Urban Noise',
    summary:
      'Elevated VHF FM siting covers a dense city basin cleanly and rejects amplitude-borne electrical noise above threshold, though building multipath persists.',
    detail:
      'Using Addis Ababa as an illustrative urban example (not a measured RF survey), elevated hills or tall shared towers can provide strong line-of-sight illumination across dense urban districts. Urban centers carry heavy man-made impulsive and broadband electrical noise (vehicle ignitions, distribution transformers, fluorescent/LED switching power supplies) that directly corrupts AM amplitude envelopes. As demonstrated in the Simulation Lab’s Moderate Noise preset, FM’s IF limiter rejects amplitude-borne noise above the ~10 dB threshold—though FM is not immune to severe multipath reflections from reinforced concrete buildings or deep indoor shadowing.',
  },
  {
    code: '2',
    title: 'Coverage & Localized Service Area',
    summary:
      'Compact 0.5–1 kW FM transmitters match city-scale community footprints cleanly without requiring large urban land footprints.',
    detail:
      'Urban community radio stations typically target local municipal neighborhoods, commuter corridors, or metropolitan districts rather than multi-hundred-kilometer rural expanses. A single rooftop or shared-tower VHF FM antenna delivers localized coverage with modest RF power, whereas installing a full-efficiency MF AM radiator inside or adjacent to a dense city requires scarce peri-urban land for buried ground radials, mast safety setbacks, and aviation zoning clearance.',
  },
  {
    code: '3',
    title: 'Spectrum & Frequency Coordination',
    summary:
      'Urban VHF FM (87.5–108 MHz) is heavily contested in major cities, making ECA frequency availability and EMA licensing a central constraint.',
    detail:
      'Because broadcast FM requires much wider channel spacing (~200 kHz) than AM (~9 kHz), dense metropolitan areas like Addis Ababa face high VHF Band II congestion across public, commercial, and community stations. Securing a clean, interference-free FM assignment from the Ethiopian Communications Authority (after securing a community/commercial broadcast license from the Ethiopian Media Authority) is often the primary non-hardware bottleneck.',
  },
  {
    code: '4',
    title: 'Receiver Availability & Listening Habits',
    summary:
      'FM reception is near-ubiquitous across urban phones, vehicles, and home radios; dedicated AM listening is far less prevalent in cities.',
    detail:
      'Urban audiences consume local news, public awareness campaigns, educational talk shows, and music primarily through FM-capable mobile phones, car audio systems, and compact AC/battery FM radios. This existing receiver ecosystem gives urban FM stations immediate audience reach without requiring listeners to buy dedicated hardware.',
  },
  {
    code: '5',
    title: 'Transmitter Power & Infrastructure',
    summary:
      'Sub-kilowatt urban FM draws minimal municipal power and backs up easily with UPS/battery banks; urban AM demands higher power and land.',
    detail:
      'A 0.5 kW solid-state urban FM transmitter draws under ~1 kW of wall-plug AC power, operates reliably on municipal Ethiopian Electric Utility (EEU) service, and stays on air through outages using a compact UPS/battery inverter or small generator. Modular rooftop equipment also simplifies local technician access compared with high-voltage AM tuning huts.',
  },
];

const COMPARATIVE_SUMMARY_ROWS = [
  {
    factor: 'Terrain',
    rural:
      'Varied Ethiopian highlands, deep valleys, ridges, and dispersed plains; severe line-of-sight obstructions.',
    urban:
      'Dense urban basin (e.g., Addis Ababa concept), high-rise concrete buildings, multipath reflections, and high electrical noise.',
  },
  {
    factor: 'Coverage requirements',
    rural:
      'Wide-area regional reach across dispersed farming/pastoral woredas for agriculture, weather, and emergency alerts.',
    urban:
      'Localized metropolitan or district community coverage for local news, education, music, and civic campaigns.',
  },
  {
    factor: 'AM suitability',
    rural:
      'Defensible when single-site regional diffraction reach is prioritized and soil conductivity, MF spectrum, and AM receivers are verified.',
    urban:
      'Generally weaker for music/community radio due to urban electrical noise and mast land scarcity; still useful for regional spill-over or resilient emergency voice backup.',
  },
  {
    factor: 'FM suitability',
    rural:
      'Strong audio quality inside line-of-sight zones, but requires multiple ridge-top relays and STL links to cover rugged valleys.',
    urban:
      'Strongly favored: crisp voice/music fidelity, limiter rejection of urban electrical static above threshold, and compact single-site deployment.',
  },
  {
    factor: 'Spectrum considerations',
    rural:
      'Rural VHF FM channels are usually less congested; MF AM (~9 kHz) requires regional & nighttime skywave coordination via ECA.',
    urban:
      'Urban FM band (87.5–108 MHz) faces heavy congestion and strict ECA/EMA frequency coordination due to wider ~200 kHz channel spacing.',
  },
  {
    factor: 'Receiver availability',
    rural:
      'Portable AM/FM sets exist, but rising FM-only mobile handsets mean rural AM ownership must be verified locally before choosing AM.',
    urban:
      'FM tuners are pervasive in phones, car stereos, and home sets; standalone AM usage is substantially smaller.',
  },
  {
    factor: 'Power requirements',
    rural:
      'High-power AM (e.g., 10 kW RF / ~18 kW AC) needs heavy grid + diesel backup; distributed FM relays draw less per site and suit solar-hybrid backup.',
    urban:
      'Compact 0.5 kW FM (~0.9 kW AC) runs cleanly on municipal EEU grid + compact UPS; urban AM requires higher power and larger backup.',
  },
  {
    factor: 'Infrastructure complexity',
    rural:
      'AM: Difficult tall mast/ground radial build at 1 road-accessible site. FM: Modular TXs but difficult multi-site mountain access & STL links.',
    urban:
      'FM: Easy rooftop/shared-tower installation and rapid local maintenance. AM: Difficult peri-urban land siting, ground radials, and RF safety zoning.',
  },
];

function FactorCardList({
  factors,
  accentClass,
}: {
  factors: FactorBlock[];
  accentClass: string;
}) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const toggle = (code: string) =>
    setExpanded((prev) => ({ ...prev, [code]: !prev[code] }));

  return (
    <div className="space-y-2.5">
      {factors.map((f) => {
        const isOpen = Boolean(expanded[f.code]);
        return (
          <div
            key={f.code}
            className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50/60 dark:bg-[#0D1424] p-3.5 transition-colors"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className={`font-mono text-xs font-semibold ${accentClass}`}>
                    {f.code}.
                  </span>
                  <h4 className="text-[13.5px] font-semibold text-slate-900 dark:text-slate-100">
                    {f.title}
                  </h4>
                </div>
                <p className="text-[13px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  {f.summary}
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggle(f.code)}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-[#2A364F] bg-white dark:bg-[#111827] hover:bg-slate-100 dark:hover:bg-[#161F33] px-2.5 py-1 text-[11.5px] font-medium text-slate-600 dark:text-slate-300 shrink-0 cursor-pointer whitespace-nowrap"
                aria-expanded={isOpen}
              >
                <span>{isOpen ? 'Less' : 'Details'}</span>
                {isOpen ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            {isOpen && (
              <p className="text-[13px] text-slate-600 dark:text-slate-300 mt-2.5 pt-2.5 border-t border-slate-200/80 dark:border-[#1E293B] leading-relaxed">
                {f.detail}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function UseCasesTab({
  ruralEval,
  urbanEval,
}: {
  ruralEval: ScenarioDecisionEvaluation;
  urbanEval: ScenarioDecisionEvaluation;
}) {
  return (
    <div className="space-y-6">
      {/* Live Simulator Evidence Bridge */}
      <SimulatorEvidenceBridge contextNote="Connects active Simulation Lab metrics (noise resilience, FM threshold state, and Carson bandwidth) to the two Ethiopian field scenarios below. Click Test Moderate Noise or Test Weak Signal to verify behavior live in the simulator." />

      {/* CASE STUDY A: WIDE-AREA AND RURAL BROADCASTING */}
      <PanelCard className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-[#1E293B] pb-3.5">
          <div className="min-w-0">
            <div className="text-xs font-medium text-amber-600 dark:text-amber-400">
              Case Study A · Wide-Area &amp; Rural Ethiopia
            </div>
            <h3 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              Rural Regional Public-Information Broadcasting
            </h3>
            <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
              Hypothetical regional broadcaster delivering agricultural advisories, weather forecasts, public education, emergency announcements, and government/community updates across dispersed highland and valley settlements.
            </p>
          </div>
          <div className="text-right shrink-0">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Live Matrix Score</div>
            <div className="text-xs font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
              AM {ruralEval.amScoreOutOf100.toFixed(1)} vs. FM {ruralEval.fmScoreOutOf100.toFixed(1)} / 100
            </div>
          </div>
        </div>

        <TerrainPropagationDiagram scenario="rural" />

        <FactorCardList
          factors={RURAL_FACTORS}
          accentClass="text-amber-600 dark:text-amber-400"
        />

        <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3.5 text-[13px] leading-relaxed text-slate-700 dark:text-slate-200">
          <strong className="font-semibold text-slate-900 dark:text-white">
            Case Study A Engineering Assessment:
          </strong>{' '}
          <strong>AM</strong> can be justified for wide-area rural Ethiopia when the primary mandate is uninterrupted regional voice reach (emergency alerts, agriculture, weather) over rugged topography, a suitable MF frequency and reliable power supply are available, and local surveys confirm listener access to AM-capable radios. Conversely, a multi-site <strong>FM</strong> relay network becomes preferable when mountain-top sites already exist (e.g., shared telecom towers), solar-hybrid power is required, FM-only phones dominate the listener base, and clearer audio quality outweighs multi-site maintenance overhead. In weak fringe areas, the simulator’s Weak Signal experiment illustrates why AM’s gradual noise increase can remain intelligible where FM suffers abrupt threshold clicks.
        </div>
      </PanelCard>

      {/* CASE STUDY B: URBAN AND COMMUNITY RADIO */}
      <PanelCard className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-[#1E293B] pb-3.5">
          <div className="min-w-0">
            <div className="text-xs font-medium text-cyan-600 dark:text-cyan-400">
              Case Study B · Urban &amp; Community Radio · Addis Ababa (Illustrative Example)
            </div>
            <h3 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              Metropolitan Community &amp; Civic Broadcasting
            </h3>
            <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
              Illustrative urban broadcaster (using Addis Ababa as a conceptual basin reference—not a measured coverage study) delivering local news, community announcements, educational programs, music/entertainment, and public awareness campaigns.
            </p>
          </div>
          <div className="text-right shrink-0">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Live Matrix Score</div>
            <div className="text-xs font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
              FM {urbanEval.fmScoreOutOf100.toFixed(1)} vs. AM {urbanEval.amScoreOutOf100.toFixed(1)} / 100
            </div>
          </div>
        </div>

        <TerrainPropagationDiagram scenario="urban" />

        <FactorCardList
          factors={URBAN_FACTORS}
          accentClass="text-cyan-600 dark:text-cyan-400"
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-[13px] leading-relaxed">
          <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/5 p-3.5 text-slate-700 dark:text-slate-200">
            <strong className="font-semibold text-slate-900 dark:text-white">
              Why FM Is Attractive for Urban Community Radio:
            </strong>{' '}
            High post-detection SNR above threshold (verified in the simulator’s Moderate Noise and Voice Transmission modes), strong suppression of urban electrical impulse noise, wider audio fidelity suitable for music and discussion, compact rooftop/shared-tower mounting, minimal AC power draw, and near-universal FM tuners in urban phones and vehicles.
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50/70 dark:bg-[#0D1424] p-3.5 text-slate-700 dark:text-slate-300">
            <strong className="font-semibold text-slate-900 dark:text-white">
              When AM Can Still Be Useful Near Cities:
            </strong>{' '}
            AM should not be dismissed automatically. A peri-urban MF transmitter can remain valuable when the metropolitan FM band is completely saturated with no ECA assignments available, when a single national/public station must serve both the city and surrounding rural corridors simultaneously, or as a resilient civil-emergency voice broadcast layer.
          </div>
        </div>

        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3.5 text-[13px] leading-relaxed text-slate-700 dark:text-slate-200">
          <strong className="font-semibold text-slate-900 dark:text-white">
            Case Study B Recommendation:
          </strong>{' '}
          For localized urban and community radio in an Addis Ababa-type environment, <strong>VHF FM</strong> is the clear primary engineering choice—provided EMA broadcasting authorization and an interference-free ECA VHF frequency assignment can be secured.
        </div>
      </PanelCard>

      {/* COMPARATIVE SUMMARY TABLE */}
      <PanelCard className="p-4 sm:p-5 space-y-3.5">
        <div>
          <h3 className="text-[15px] font-semibold text-slate-900 dark:text-slate-100">
            Comparative Summary: Rural Wide-Area vs. Urban Community Scenarios
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Why the optimal engineering decision shifts depending on topography, target coverage, receiver ecosystem, and power infrastructure.
          </p>
        </div>

        <div className="overflow-x-auto -mx-1 px-1">
          <table className="w-full min-w-[660px] text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#1E293B] text-[11.5px] font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-2.5 pr-3 w-[180px]">Factor</th>
                <th className="py-2.5 px-3 text-amber-700 dark:text-amber-400">
                  Rural / Wide-Area
                </th>
                <th className="py-2.5 pl-3 text-cyan-700 dark:text-cyan-400">
                  Urban / Community
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B] text-[12.5px]">
              {COMPARATIVE_SUMMARY_ROWS.map((row) => (
                <tr
                  key={row.factor}
                  className="hover:bg-slate-50/60 dark:hover:bg-[#131B2E]/50 align-top"
                >
                  <td className="py-2.5 pr-3 font-semibold text-slate-800 dark:text-slate-200">
                    {row.factor}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 leading-relaxed">
                    {row.rural}
                  </td>
                  <td className="py-2.5 pl-3 text-slate-600 dark:text-slate-300 leading-relaxed">
                    {row.urban}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </PanelCard>
    </div>
  );
}
