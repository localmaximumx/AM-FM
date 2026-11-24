import React from 'react';
import {
  Frac,
  KnowledgeCheck,
  M,
  MathBlock,
  PartBanner,
  SimulatorBridge,
  StageSection,
  WorkedExample,
} from './GuidePrimitives';
import { CommFormulaCalculator } from './GuideInteractives';

export function PartEightContent() {
  return (
    <div className="space-y-1">
      <PartBanner
        id="part-8"
        partNumber="PART VIII · STAGES 33 – 37"
        title="Experiments, Engineering Decisions, Formula Reference & Final Review"
        subtitle="Step-by-step lab procedures, independent hand-calculation verification, Ethiopian broadcasting TCO & weighted decision matrix, complete 22-category formula sheet, and final review."
      />

      {/* STAGE 33 */}
      <StageSection
        id="stage-33"
        stageNum={33}
        title="Conducting the Three Required Laboratory Experiments"
        objective="Execute Clean, Moderate Noise, and Weak Signal experiments systematically and interpret the qualitative differences between AM and FM."
        provenance={['ch3', 'ch4', 'simulator']}
      >
        <p>
          Follow these reproducible laboratory procedures in <strong>Simulation Lab</strong> (using the default{' '}
          <code>4 kHz</code> synthetic cosine message, <code>fc = 100 kHz</code>, AM <code>μ = 0.50</code>, FM{' '}
          <code>Δf = 5.0 kHz</code>) and cross-check results on <strong>AM vs FM Comparison</strong>:
        </p>

        <div className="space-y-3">
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3.5 space-y-1.5 text-[13.5px]">
            <div className="font-bold text-emerald-700 dark:text-emerald-300">
              Experiment 1 · Clean Channel (Preset 1: Clean / Ideal)
            </div>
            <ol className="list-decimal pl-5 space-y-1 text-slate-700 dark:text-slate-300">
              <li>Click <strong>1. Clean (Ideal)</strong> (<code>AWGN Off</code>, <code>0 dB</code> attenuation) and select <strong>AM</strong>. Press <strong>Start Simulation</strong>.</li>
              <li>Inspect Panels 1–5: Panel 3 displays a smooth symmetric envelope (<code>0.5 V</code> to <code>1.5 V</code>); Panel 4 matches Panel 3 identically; Panel 5 overlays recovered <M>m̂(t)</M> tightly on <M>m(t)</M>; Panel 6 shows three clean spikes at <code>96, 100, 104 kHz</code>.</li>
              <li>Switch to <strong>FM</strong> under the exact same clean channel: Panel 3 stays rigidly within <code>±1.0 V</code> with compressed/stretched cycles; Panel 6 shows multiple Bessel sidebands across Carson&rsquo;s <code>18 kHz</code> band.</li>
              <li><strong>Expected Qualitative Observation:</strong> Both AM and FM achieve very high Output SNR and very low NRMSE (small non-zero residual comes from finite-window FFT filter skirts, RC sawtooth droop in AM, and discrete differentiation in FM—not channel noise).</li>
            </ol>
          </div>

          <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3.5 space-y-1.5 text-[13.5px]">
            <div className="font-bold text-amber-700 dark:text-amber-300">
              Experiment 2 · Moderate Noise (Preset 2: Moderate Noise)
            </div>
            <ol className="list-decimal pl-5 space-y-1 text-slate-700 dark:text-slate-300">
              <li>Click <strong>2. Moderate Noise</strong> (<code>Equal-SNR Mode</code>, <code>AWGN On</code>, <code>20 dB</code> SNR, <code>0 dB</code> path loss).</li>
              <li>Compare Panel 4 (visible AWGN fuzz on both RF carriers) and Panel 5 (recovered overlay) for AM vs. FM, and record Output SNR and NRMSE for each.</li>
              <li><strong>Expected Qualitative Observation:</strong> Additive noise perturbs AM&rsquo;s amplitude envelope directly, adding noticeable roughness to AM&rsquo;s recovered wave. Because 20 dB sits comfortably above FM threshold, FM&rsquo;s limiter + wideband discriminator suppresses amplitude noise and pushes phase noise out of the baseband LPF—giving FM clearly higher Output SNR and lower NRMSE than AM.</li>
            </ol>
          </div>

          <div className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-3.5 space-y-1.5 text-[13.5px]">
            <div className="font-bold text-rose-700 dark:text-rose-300">
              Experiment 3 · Weak Signal &amp; FM Threshold (Preset 3: Weak Signal / Path Loss)
            </div>
            <ol className="list-decimal pl-5 space-y-1 text-slate-700 dark:text-slate-300">
              <li>Click <strong>3. Weak Signal (Path Loss)</strong> (<code>Weak-Signal Mode</code>, shared fixed thermal noise floor at <code>20 dB</code> unattenuated carrier reference, <code>−18 dB</code> attenuation).</li>
              <li>Observe Panel 4: the attenuated signal drops almost down into the noise floor (Measured RX SNR falls to roughly <code>~2 dB</code>).</li>
              <li>Compare Panel 5 for AM vs. FM, then open <strong>AM vs FM Comparison</strong> to inspect the 21-point SNR sweep curve.</li>
              <li><strong>Expected Qualitative Observation:</strong> AM becomes noisy yet retains the overall sinusoidal rhythm (graceful degradation). FM crosses below its threshold knee and exhibits sharp, tall impulsive spikes (<code>2π</code> phase-slip clicks), causing FM NRMSE to surge and Output SNR to collapse rapidly—demonstrating the FM threshold cliff firsthand.</li>
            </ol>
          </div>
        </div>
      </StageSection>

      {/* STAGE 34 */}
      <StageSection
        id="stage-34"
        stageNum={34}
        title="Independent Hand Calculation Verification"
        objective="Independently calculate AM μ & sidebands, FM β & Carson BW, and SNR by hand, and explain small expected discrepancies against discrete FFT/waveform outputs."
        provenance={['ch3', 'ch4', 'simulator']}
      >
        <p>
          A disciplined engineer never trusts a simulator blindly. Below are four independent hand calculations you can
          check directly against <strong>Simulation Lab</strong> and the <strong>Hand Calculation Verification</strong>{' '}
          card in <strong>AM vs FM Comparison</strong>:
        </p>

        <WorkedExample title="Four Step-by-Step Hand Verifications (Default Simulator Settings)">
          <div className="space-y-2.5">
            <div>
              <strong>1. AM Modulation Index &amp; Envelope Extrema</strong> (<code>Ac = 1.0 V</code>, <code>μ = 0.50</code>):
              <br />
              Theoretical <span className="font-mono">Amax = Ac(1 + μ) = 1.50 V</span>,{' '}
              <span className="font-mono">Amin = Ac(1 − μ) = 0.50 V</span> ⇒{' '}
              <span className="font-mono">μ = (1.50 − 0.50) / (1.50 + 0.50) = 1.00 / 2.00 = 0.50</span>. Single-tone
              efficiency <span className="font-mono">η = 0.5² / (2 + 0.5²) = 0.25 / 2.25 = 11.11%</span>.
            </div>
            <div>
              <strong>2. AM Spectrum Frequencies &amp; Bandwidth</strong> (<code>fc = 100 kHz</code>, <code>fm = 4 kHz</code>, <code>μ = 0.50</code>):
              <br />
              Carrier at <span className="font-mono">100 kHz</span> (1.00 V), LSB at{' '}
              <span className="font-mono">100 − 4 = 96 kHz</span> (0.25 V), USB at{' '}
              <span className="font-mono">100 + 4 = 104 kHz</span> (0.25 V);{' '}
              <span className="font-mono">BAM = 2(4) = 8.0 kHz</span>.
            </div>
            <div>
              <strong>3. FM Modulation Index &amp; Carson&rsquo;s Bandwidth</strong> (<code>Δf = 5.0 kHz</code>, <code>fm = 4.0 kHz</code>):
              <br />
              <span className="font-mono">β = Δf / fm = 5.0 / 4.0 = 1.25 rad</span>;{' '}
              <span className="font-mono">BT ≈ 2(Δf + fm) = 2(5.0 + 4.0) = 18.0 kHz</span> (spanning{' '}
              <span className="font-mono">91 kHz</span> to <span className="font-mono">109 kHz</span> around{' '}
              <span className="font-mono">100 kHz</span>).
            </div>
            <div>
              <strong>4. Channel Attenuation &amp; Weak-Signal RX SNR</strong> (Reference <code>20 dB</code>, Path Loss <code>−18 dB</code>):
              <br />
              Linear voltage gain <span className="font-mono">α = 10^(−18/20) ≈ 0.1259</span>; power gain{' '}
              <span className="font-mono">α² = 10^(−18/10) ≈ 0.01585</span>. Since noise floor is fixed at{' '}
              <span className="font-mono">−20 dB</span> below unattenuated carrier, expected RX SNR is{' '}
              <span className="font-mono">20 dB − 18 dB = 2.0 dB</span>.
            </div>
          </div>
        </WorkedExample>

        <p className="text-[13.5px] text-slate-600 dark:text-slate-400">
          <strong>Why Small Numerical Differences Occur Between Hand Math and Simulator Readouts:</strong> (1){' '}
          <strong>FFT bin spacing</strong> <M>Δf_bin = f_s / N_FFT = 1,000,000 / 8,192 ≈ 122.07 Hz</M> means a{' '}
          <code>100 kHz</code> peak falls between discrete bins (bin 819 = <code>99.98 kHz</code>), causing slight Hann
          window scalloping (~1–3% amplitude difference). (2) <strong>Finite-sample AWGN variance</strong> on{' '}
          <code>N = 8,192</code> random draws fluctuates by roughly <code>±0.1–0.2 dB</code> around theoretical mean
          power. (3) Discrete time sampling can slightly miss an exact continuous-time carrier peak between samples.
        </p>

        <CommFormulaCalculator />
      </StageSection>

      {/* STAGE 35 */}
      <StageSection
        id="stage-35"
        stageNum={35}
        title="Ethiopian Broadcasting Engineering Decision & Weighted Matrix"
        objective="Connect AM/FM physics to Ethiopian rural and urban broadcasting trade-offs, five-year TCO, and the weighted decision matrix Score = Σ wi ri."
        provenance={['additional', 'simulator']}
      >
        <p>
          Real communication engineers translate physics into deployment decisions. In the{' '}
          <strong>Engineering Decision</strong> tab, AM/FM LAB applies our simulation findings to two contrasting
          Ethiopian broadcasting scenarios:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[13.5px]">
          <div className="rounded-xl border border-blue-500/25 bg-blue-500/5 p-3.5 space-y-1.5">
            <div className="font-bold text-blue-700 dark:text-blue-300">
              Scenario A · Rural &amp; Wide-Area Ethiopian Highlands (When AM Is Defensible)
            </div>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              Rugged highland terrain and dispersed rural villages penalize VHF FM line-of-sight propagation, forcing
              multiple hilltop repeater sites, costly tower/solar/diesel backup power, and hard-to-reach maintenance
              crews. Medium-wave AM bends over terrain via groundwave from fewer sites, degrades gracefully at weak
              fringe signals without an abrupt FM threshold cliff, and works with inexpensive, low-power battery radios.
            </p>
          </div>
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3.5 space-y-1.5">
            <div className="font-bold text-emerald-700 dark:text-emerald-300">
              Scenario B · Urban &amp; Community Radio (When FM Is Preferable)
            </div>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              Dense urban centers (e.g., Addis Ababa, Hawassa, Bahir Dar) enjoy strong line-of-sight coverage from a
              single elevated transmitter with reliable grid power, keeping listeners comfortably above FM threshold.
              Here FM excels: strong rejection of urban electrical interference (motors, power lines, ignition spikes),
              crisp speech/music fidelity, compact antennas, and ubiquitous FM receivers in mobile phones.
            </p>
          </div>
        </div>

        <p>
          <strong>Five-Year Total Cost of Ownership (TCO) &amp; Weighted Engineering Decision Matrix:</strong> The
          Engineering Decision tab separates broadcaster infrastructure costs (<code>5-Yr Infra TCO = CAPEX + 5 × Annual OPEX</code>,
          covering transmitter, antenna/tower, backup power, site prep, electricity, maintenance, and licensing) from
          consumer receiver fleet costs (e.g., 5,000 rural / 20,000 urban listeners), then scores AM vs. FM using a
          normalized weighted sum:
        </p>

        <MathBlock label="35.1" caption="Weighted engineering decision score (src/simulation/tco.ts normalizes by ∑ wi so weights always sum to 100%).">
          Score = <Frac num={<>∑<sub>i</sub> w<sub>i</sub> r<sub>i</sub></>} den={<>∑<sub>i</sub> w<sub>i</sub></>} />
          &nbsp;&nbsp;(when ∑ w<sub>i</sub> = 1: Score = ∑<sub>i</sub> w<sub>i</sub> r<sub>i</sub>)
        </MathBlock>

        <WorkedExample title="Worked Example: Interpreting a Weighted Decision Matrix Score">
          Suppose five criteria carry default weights <code>Coverage 30% (0.30)</code>, <code>5-Yr TCO 25% (0.25)</code>,{' '}
          <code>Audio Quality 20% (0.20)</code>, <code>Impl. Simplicity 15% (0.15)</code>, and{' '}
          <code>Maint. Simplicity 10% (0.10)</code>, with hypothetical 1–10 ratings for a candidate option:{' '}
          <code>[8.5, 7.0, 6.0, 8.0, 8.0]</code>:
          <div className="font-mono text-xs sm:text-[13px] mt-1">
            Score = 0.30(8.5) + 0.25(7.0) + 0.20(6.0) + 0.15(8.0) + 0.10(8.0) = 2.55 + 1.75 + 1.20 + 1.20 + 0.80 = <strong>7.50 / 10</strong>
          </div>
          Raising the <strong>Audio Quality</strong> weight shifts advantage toward FM; raising the{' '}
          <strong>Coverage / Reach</strong> weight in hilly rural terrain shifts advantage toward AM.
        </WorkedExample>

        <SimulatorBridge title="Assumption Transparency (Illustrative Cost Model)">
          All transmitter prices, site counts, power tariffs, maintenance rates, and listener counts in{' '}
          <code>src/simulation/tco.ts</code> are clearly labeled <strong>editable illustrative engineering assumptions</strong>{' '}
          built for comparative sensitivity analysis—not audited vendor quotes or official regulatory filings.
        </SimulatorBridge>
      </StageSection>

      {/* STAGE 36 */}
      <StageSection
        id="stage-36"
        stageNum={36}
        title="Complete Formula Reference (22 Categories)"
        objective="Use this consolidated equation table with symbols, SI units, and validity assumptions for homework, lab reports, and exam review."
        provenance={['ch3', 'ch4', 'additional', 'simulator']}
      >
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[#1E293B]">
          <table className="w-full min-w-[700px] text-left border-collapse text-[12.5px] sm:text-[13px]">
            <thead>
              <tr className="bg-slate-100 dark:bg-[#0D1424] text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-[#1E293B]">
                <th className="py-2 px-2.5 font-semibold w-8">#</th>
                <th className="py-2 px-2.5 font-semibold">Category</th>
                <th className="py-2 px-2.5 font-semibold">Equation</th>
                <th className="py-2 px-2.5 font-semibold">Symbols &amp; Units</th>
                <th className="py-2 px-2.5 font-semibold">Conditions / Provenance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 dark:divide-[#1B2436] bg-white dark:bg-[#101726]">
              {[
                ['1', 'Sinusoidal Signal', 'x(t) = A cos(2πft + φ), T = 1/f, ω = 2πf', 'A [V], f [Hz], T [s], ω [rad/s], φ [rad]', 'Average 1 Ω power P = A²/2 (Ch. 3)'],
                ['2', 'Wavelength & Antenna', 'λ = c / f,   l_ant ≈ λ / 4', 'λ, l [m], c = 3×10⁸ [m/s], f [Hz]', 'Free-space quarter-wave radiation (Ch. 3)'],
                ['3', 'Conventional AM', 's_AM(t) = Ac[1 + ka m(t)] cos(2πfct)', 'Ac [V], ka [V⁻¹], fc [Hz]', 'Undistorted env. requires |ka m(t)| ≤ 1 (Ch. 3)'],
                ['4', 'AM Modulation Index', 'μ = ka mp = (Amax − Amin)/(Amax + Amin)', 'μ [—], mp, Amax, Amin [V]', 'Second form: symmetric tone, 0 ≤ μ ≤ 1 (Ch. 3)'],
                ['5', 'AM Spectrum & BW', 'S(f)=(Ac/2)δ(f±fc)+(kaAc/2)M(f±fc); BAM = 2W', 'BAM, W, fm, fc [Hz]', '2-sided FT (Ch. 3); single-tone BAM = 2fm'],
                ['6', 'AM Power & Efficiency', 'Pc = Ac²/(2R), PT = Pc(1 + μ²/2), η = μ²/(2 + μ²)', 'P [W], R [Ω], η [—]', 'Single-tone; general η = ka²Pm/(1+ka²Pm) (Ch. 3/4)'],
                ['7', 'Envelope Detection', '1/ωc ≪ RC ≪ 1/ωm  (1/fc ≪ τ ≪ 1/fm)', 'τ = RC [s], ω [rad/s]', 'Avoids carrier ripple & diagonal clipping (Ch. 3)'],
                ['8', 'DSB-SC', 's(t) = Ac m(t) cos(2πfct), vo = ½AcAc\'cos(φ)m(t)', 'Ps = Ac²Pm/2 [W], BT = 2W [Hz]', '100% power eff.; coherent LO / Costas Loop (Ch. 3)'],
                ['9', 'SSB & VSB Concepts', 's_SSB=(Ac/2)[m cos ∓ m̂ sin]; H(f+fc)+H(f−fc)=1', 'BT,SSB = W; BT,VSB = W + fv ≈ 1.25W [Hz]', '− USB / + LSB; VSB shaping |f| ≤ W (Ch. 3)'],
                ['10', 'FM Inst. Frequency', 'fi(t) = fc + kf m(t) = (1/2π) dθi/dt', 'fi, fc [Hz], kf [Hz/V], θi [rad]', 'Constant envelope ±Ac, power Ac²/2 (Ch. 3)'],
                ['11', 'FM Phase & Signal', 'θ(t) = 2π∫₀ᵗ fi(τ)dτ; s_FM = Ac cos[2πfct + 2πkf∫m dτ]', 'θ(t) [rad], m(t) [V]', 'Trapezoidal integration in fm.ts (Ch. 3 / Sim)'],
                ['12', 'FM Modulation Index', 'Δf = kf mp,  β = Δf / fm  (multi-tone D = Δf / W)', 'Δf, fm, W [Hz], β, D [rad / —]', 'NBFM β ≪ 1; WBFM β > 1; ∑ Jn²(β) = 1 (Ch. 3)'],
                ['13', "Carson's Rule", 'BT ≈ 2(Δf + fm) = 2fm(β + 1)  [general: 2(Δf + W)]', 'BT, Δf, fm, W [Hz]', 'Ch. 3 estimate; Universal Curve tighter for WBFM'],
                ['14', 'AWGN Channel', 'r(t) = α s(t) + w(t), α = 10^(AdB/20), Sw(f) = N0/2', 'α [—], AdB [dB], N0 [W/Hz]', '2-sided N0/2 & 1-sided N0 both used in Ch. 4'],
                ['15', 'Filtered Noise Power', 'Pn = N0 B = σ²', 'Pn [W], N0 [W/Hz], B [Hz], σ [V]', 'Ideal filter bandwidth B (BT at IF, W at LPF; Ch. 4)'],
                ['16', 'Signal-to-Noise Ratio', 'SNR = Ps / Pn,   SNR_dB = 10 log10(Ps / Pn)', 'Ps, Pn [W], SNR_dB [dB]', 'Power ratio (10 log10); specify node (Ch. 4)'],
                ['17', 'Post-Detection SNR', 'AM: Ac²ka²Pm/(2N0W); FM: 3Ac²kf²Pm/(2N0W³)', 'DSB-SC: Ac²Pm/(2N0W); SSB: Ac²Pm/(4N0W)', 'Ch. 4 Slide 34 (WSS, ideal filters, above threshold)'],
                ['18', 'Figure of Merit', 'F = SNR_post / SNR_ref,   SNR_ref = Ps / (N0 W)', 'F [dimensionless]', 'DSB-SC/SSB = 1; AM = ka²Pm/(1+ka²Pm); FM ≈ ¾(BT/W)²'],
                ['19', 'NRMSE Distortion', 'NRMSE (%) = [√(mean((m − m̂)²)) / (max m − min m)] × 100', 'RMSE [V], NRMSE [%]', 'Simulator recovery distortion metric (metrics.ts)'],
                ['20', 'FFT Frequency Resolution', 'Δf_bin = fs / N_FFT', 'fs [Hz], N_FFT [samples], Δf_bin [Hz]', 'Default 1 MHz / 8192 = 122.07 Hz (fft.ts)'],
                ['21', 'Nyquist Sampling', 'fs > 2 fmax   (Nyquist frequency = fs / 2)', 'fs, fmax [Hz]', 'Prevents spectral aliasing (voice.ts & signalGenerator.ts)'],
                ['22', '5-Yr TCO & Decision Score', 'TCO5 = CAPEX + 5·OPEX;   Score = (∑ wi ri) / (∑ wi)', 'TCO [currency], wi [%], ri [1–10]', 'Illustrative Ethiopian engineering matrix (tco.ts)'],
              ].map(([num, cat, eq, sym, cond]) => (
                <tr key={num}>
                  <td className="py-2 px-2.5 font-mono text-slate-400">{num}</td>
                  <td className="py-2 px-2.5 font-semibold text-slate-900 dark:text-slate-100">{cat}</td>
                  <td className="py-2 px-2.5 font-serif whitespace-nowrap text-slate-900 dark:text-slate-100">{eq}</td>
                  <td className="py-2 px-2.5 text-slate-600 dark:text-slate-300">{sym}</td>
                  <td className="py-2 px-2.5 text-slate-500 dark:text-slate-400">{cond}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </StageSection>

      {/* STAGE 37 */}
      <StageSection
        id="stage-37"
        stageNum={37}
        title="Comprehensive Knowledge Checks & Final Review"
        objective="Verify end-to-end mastery across conceptual reasoning, derivations, waveforms, spectra, receivers, noise, voice conditioning, and engineering decisions."
        provenance={['ch3', 'ch4', 'simulator']}
      >
        <p>
          Test your understanding across all eight parts of the course and laboratory manual. Every question probes
          physical and mathematical reasoning rather than rote memorization:
        </p>

        <KnowledgeCheck
          question="1. (Conceptual & Derivation) Why does the conventional AM formula include '+1' inside Ac[1 + ka m(t)] cos(2πfct)?"
          options={[
            'To double the baseband message frequency fm',
            'To keep the instantaneous envelope strictly positive (when |ka m(t)| ≤ 1) so a simple diode-RC envelope detector works without carrier synchronization',
            'To guarantee 100% power efficiency in the transmitter',
            'To convert amplitude modulation into constant-envelope FM',
          ]}
          correctIndex={1}
          explanation="Adding +1 inserts a large carrier component so 1 + ka m(t) ≥ 0, allowing an inexpensive envelope detector to recover m(t) directly without needing a coherent local oscillator."
        />

        <KnowledgeCheck
          question="2. (Spectrum Interpretation) A 100 kHz carrier is modulated by a 4 kHz tone using Conventional AM (μ = 0.6) vs. FM (Δf = 8 kHz). What are their approximate transmission bandwidths?"
          options={[
            'AM: 4 kHz; FM: 8 kHz',
            'AM: 8 kHz (96–104 kHz); FM: Carson BT ≈ 2(8 + 4) = 24 kHz (88–112 kHz)',
            'AM: 104 kHz; FM: 108 kHz',
            'Both occupy exactly 8 kHz because the message is 4 kHz',
          ]}
          correctIndex={1}
          explanation="Conventional AM always occupies BAM = 2fm = 8 kHz. FM uses Carson's rule BT ≈ 2(Δf + fm) = 2(8 + 4) = 24 kHz across its multiple Bessel sidebands."
        />

        <KnowledgeCheck
          question="3. (Waveform Interpretation) In Simulation Lab, you inspect Panel 3 and see the carrier height stays rigidly constant at ±1.0 V while its cycles bunch tightly together and spread apart. What are you looking at?"
          options={[
            'Over-modulated Conventional AM',
            'DSB-SC with quadrature null',
            'Constant-envelope Frequency Modulation (FM), where cycle density encodes fi(t) = fc + kf m(t)',
            'Unmodulated carrier with AWGN disabled',
          ]}
          correctIndex={2}
          explanation="Constant amplitude ±Ac paired with varying cycle spacing is the unmistakable time-domain signature of FM."
        />

        <KnowledgeCheck
          question="4. (Receiver Behavior) What happens if a DSB-SC coherent detector's local oscillator drifts to a phase error of φ = 90° relative to the incoming carrier?"
          options={[
            'The recovered message doubles in amplitude',
            'The demodulated output collapses to zero (quadrature null: cos 90° = 0)',
            'The receiver switches to envelope detection automatically',
            'Only the upper sideband is recovered',
          ]}
          correctIndex={1}
          explanation="From Chapter 3, coherent detection yields vo(t) = ½ Ac Ac' cos(φ) m(t). At φ = ±90°, cos(φ) = 0 and the signal vanishes completely—which is why Costas Loops are used."
        />

        <KnowledgeCheck
          question="5. (Noise & SNR) An ideal IF filter bandwidth B is tripled in an AWGN channel with constant N0. How does pre-detection noise power Pn = N0 B change?"
          options={[
            'It drops by 3×',
            'It stays unchanged',
            'It triples (+4.77 dB more noise), reducing pre-detection SNR by 4.77 dB',
            'It increases by 9×',
          ]}
          correctIndex={2}
          explanation="Under both Chapter 4 PSD conventions (two-sided N0/2 over ±B or one-sided N0 over B), Pn = N0 B scales linearly with B. Tripling B multiplies Pn by 3 (10 log10(3) ≈ 4.77 dB)."
        />

        <KnowledgeCheck
          question="6. (FM Threshold & Metrics) In Weak-Signal mode (−18 dB loss), FM Output SNR plunges while NRMSE surges with tall spikes in Panel 5. What explains this?"
          options={[
            'FM antennas stop working below 10 dB',
            'Noise-induced ±2π phase slips differentiate into broadband click impulses inside the audio band, breaking high-SNR linearization',
            'The simulator switched off the FM limiter',
            'NRMSE measures carrier frequency instead of waveform error',
          ]}
          correctIndex={1}
          explanation="Below threshold, noise vectors encircle the origin causing 2π phase jumps that differentiate into sharp broadband clicks, causing FM's steep threshold breakdown."
        />

        <KnowledgeCheck
          question="7. (Voice Transmission & Nyquist) Why does voice.ts apply an anti-aliasing low-pass filter BEFORE downsampling a 48 kHz microphone recording to 24 kHz?"
          options={[
            'To make the clip louder before normalization',
            'To prevent frequency components above 12 kHz (fs/2) from folding irreversibly back into the baseband speech spectrum as aliasing distortion',
            'To convert mono speech into stereo',
            'To increase the RF carrier from 60 kHz to 100 MHz',
          ]}
          correctIndex={1}
          explanation="By the Nyquist theorem (fs > 2 fmax), any energy above 12 kHz would alias down into [0, 12 kHz] upon resampling to 24 kHz unless removed beforehand by an anti-aliasing LPF."
        />

        <KnowledgeCheck
          question="8. (Ethiopian Engineering Decision) Why can Medium-Wave AM remain the defensible choice for wide-area rural Ethiopian highlands even though FM wins on urban audio quality?"
          options={[
            'AM has wider audio bandwidth than FM',
            'MF groundwave propagates better over mountainous terrain with fewer repeater sites, degrades gracefully at weak fringe signals (no FM threshold cliff), and serves low-cost battery receivers',
            'FM cannot transmit human speech',
            'AM transmitters are 100% power efficient',
          ]}
          correctIndex={1}
          explanation="Engineering selection depends on context: in hilly rural regions, groundwave reach, fewer hilltop relay stations, graceful weak-signal intelligibility, and ultra-cheap receivers often outweigh FM's urban fidelity advantage."
        />
      </StageSection>
    </div>
  );
}
