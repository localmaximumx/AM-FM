import React from 'react';
import {
  ExpandableDerivation,
  Frac,
  Integral,
  IntuitionBox,
  KnowledgeCheck,
  M,
  MathBlock,
  MisconceptionBox,
  PartBanner,
  SimulatorBridge,
  StageSection,
  SymbolList,
  WorkedExample,
} from './GuidePrimitives';
import {
  AMvsFMEngineeringDiagram,
  AWGNChannelDiagram,
  FMDiscriminatorDiagram,
  FMGenerationDiagram,
  FMInstantaneousFreqDiagram,
  FMSpectrumDiagram,
  PLLDemodulatorDiagram,
  SNRMeasurementPointsDiagram,
} from './GuideDiagrams';
import { FMDeviationExplorer, NoiseSnrExplorer } from './GuideInteractives';

export function PartFourContent() {
  return (
    <div className="space-y-1">
      <PartBanner
        id="part-4"
        partNumber="PART IV · STAGES 13 – 18"
        title="Frequency and Angle Modulation (FM)"
        subtitle="Angle modulation fundamentals, deriving FM from instantaneous frequency via phase integration, Bessel spectra, Carson's rule, FM demodulators, and balanced AM vs. FM comparison."
      />

      {/* STAGE 13 */}
      <StageSection
        id="stage-13"
        stageNum={13}
        title="Understanding Angle Modulation"
        objective="Distinguish angle modulation from AM, define instantaneous phase θi(t) and instantaneous frequency fi(t), and explain the constant-envelope property."
        provenance={['ch3', 'additional']}
      >
        <IntuitionBox>
          If AM encodes information in the <em>height</em> of carrier waves, angle modulation locks the height at a
          rigid constant <M>±A_c</M> and encodes information in how tightly or loosely the wave cycles are packed along
          time—like compressing and stretching an accordion. Because amplitude no longer carries the message, a receiver
          can clip off amplitude noise spikes before demodulation!
        </IntuitionBox>

        <p>
          Write a general constant-amplitude carrier as <M>s(t) = A_c cos[θ_i(t)]</M>, where <M>θ_i(t)</M> is the{' '}
          <strong>instantaneous angle (total phase)</strong> in radians. The <strong>instantaneous frequency</strong>{' '}
          <M>f_i(t)</M> in Hertz is the rate of change of that angle divided by <M>2π</M>:
        </p>

        <MathBlock label="13.1" caption="Relationship between total instantaneous phase θi(t) and instantaneous frequency fi(t) (left), plus the two Chapter 3 angle-modulation families: PM and FM.">
          f<sub>i</sub>(t) = <Frac num="1" den="2π" /> <Frac num={<>dθ<sub>i</sub>(t)</>} den="dt" />, &nbsp;&nbsp;&nbsp;
          PM: θ<sub>i</sub>(t) = 2π f<sub>c</sub> t + k<sub>p</sub> m(t), &nbsp;&nbsp;&nbsp;
          FM: f<sub>i</sub>(t) = f<sub>c</sub> + k<sub>f</sub> m(t)
        </MathBlock>

        <SymbolList
          items={[
            { symbol: <>θ<sub>i</sub>(t)</>, meaning: 'Total instantaneous carrier angle', unit: 'rad' },
            { symbol: <>f<sub>i</sub>(t)</>, meaning: 'Instantaneous carrier frequency', unit: 'Hz' },
            { symbol: <>k<sub>f</sub></>, meaning: 'FM frequency sensitivity constant', unit: 'Hz / V' },
            { symbol: <>k<sub>p</sub></>, meaning: 'PM phase sensitivity constant', unit: 'rad / V' },
            { symbol: 'Δf', meaning: 'Peak frequency deviation: Δf = kf · max|m(t)|', unit: 'Hz' },
          ]}
        />

        <p>
          <strong>Constant-Envelope Advantage:</strong> Regardless of how strongly <M>m(t)</M> modulates the frequency,
          the peak envelope of <M>s_FM(t) = A_c cos[θ_i(t)]</M> stays fixed at <M>±A_c</M> and the average transmitted
          power remains strictly constant at <M>P_FM = A_c² / 2</M> (1 Ω load, Chapter 3). <em>Additional practical
          benefit:</em> transmitters can use high-efficiency nonlinear Class-C RF power amplifiers without distorting
          the message, and receivers can use hard amplitude limiters to erase additive amplitude spikes.
        </p>
      </StageSection>

      {/* STAGE 14 */}
      <StageSection
        id="stage-14"
        stageNum={14}
        title="FM Signal Generation"
        objective="Derive sFM(t) by integrating instantaneous frequency fi(t) = fc + kf m(t), define Δf and β = Δf / fm, and avoid the common cos(2π fi(t) t) algebra error."
        provenance={['ch3', 'simulator']}
      >
        <p>
          Start from the physical definition of FM: we want the carrier&rsquo;s instantaneous frequency to shift linearly
          above and below <M>f_c</M> in proportion to <M>m(t)</M>, so <M>f_i(t) = f_c + k_f m(t)</M>. Because{' '}
          <M>dθ_i/dt = 2π f_i(t)</M>, we must <strong>integrate</strong> <M>2π f_i(τ)</M> from <M>0</M> to <M>t</M> to
          find the total phase <M>θ_i(t)</M>:
        </p>

        <MathBlock label="14.1" caption="Step-by-step derivation from instantaneous frequency fi(t) to total phase θ(t) and the general FM waveform sFM(t) (Chapter 3).">
          θ(t) = 2π <Integral lower="0" upper="t" /> f<sub>i</sub>(τ) dτ = 2π f<sub>c</sub> t + 2π k<sub>f</sub> <Integral lower="0" upper="t" /> m(τ) dτ
          &nbsp;&nbsp;⇒&nbsp;&nbsp;
          s<sub>FM</sub>(t) = A<sub>c</sub> cos&#91; 2π f<sub>c</sub> t + 2π k<sub>f</sub> <Integral lower="0" upper="t" /> m(τ) dτ &#93;
        </MathBlock>

        <p>
          Now substitute a single-tone cosine message <M>m(t) = A_m cos(2π f_m t)</M>. Because{' '}
          <M>∫₀ᵗ cos(2π f_m τ) dτ = sin(2π f_m t) / (2π f_m)</M>, the factor <M>2π</M> cancels cleanly, leaving the
          single-tone FM equation parameterized by the <strong>FM modulation index <M>β</M></strong>:
        </p>

        <MathBlock label="14.2" caption="Single-tone FM waveform. Peak deviation Δf = kf Am sets how far frequency swings above/below fc; β = Δf / fm is the peak phase deviation in radians.">
          s<sub>FM</sub>(t) = A<sub>c</sub> cos&#91; 2π f<sub>c</sub> t + β sin(2π f<sub>m</sub> t) &#93;,
          &nbsp;&nbsp;&nbsp; Δf = k<sub>f</sub> A<sub>m</sub>, &nbsp;&nbsp;&nbsp; β = <Frac num="Δf" den={<>f<sub>m</sub></>} />
        </MathBlock>

        <FMInstantaneousFreqDiagram />

        <p>
          <strong>Positive vs. Negative Deviation:</strong> When <M>m(t) = +A_m</M>, instantaneous frequency peaks at{' '}
          <M>f_c + Δf</M> (tightly compressed cycles). When <M>m(t) = −A_m</M>, instantaneous frequency drops to{' '}
          <M>f_c − Δf</M> (widely stretched cycles). Note that unlike AM (where <M>μ &gt; 1</M> causes distortion), FM
          routinely operates with <M>β &gt; 1</M> (commercial FM uses <M>β = 5</M>)—higher <M>β</M> simply trades more
          RF bandwidth for stronger noise immunity!
        </p>

        <p className="text-[13.5px] text-slate-600 dark:text-slate-400">
          <strong>Hardware FM Generation (Chapter 3):</strong> (1) <strong>Direct FM</strong> varies a VCO/varactor
          oscillator frequency directly with <M>m(t)</M>. (2) <strong>Indirect FM (Armstrong Method)</strong> builds a
          crystal-stable Narrowband FM wave first, then runs it through a <M>×n</M> frequency multiplier that scales{' '}
          <M>f_c&prime; = n f_c</M>, <M>Δf&prime; = n Δf</M>, and <M>β&prime; = n β</M> up to wideband FM.
        </p>

        <MisconceptionBox>
          <p>
            <strong>Classic Exam Error:</strong> Writing <M>cos(2π[f_c + k_f m(t)]t)</M> without the integral!
            <br />
            <strong>Why it is wrong:</strong> Taking the derivative <M>(1/2π) d/dt</M> of <M>2π[f_c + k_f m(t)]t</M>{' '}
            by the product rule yields <M>f_c + k_f m(t) + k_f t · m&prime;(t)</M>—an unphysical term that grows toward
            infinity as time <M>t</M> increases. Always integrate <M>f_i(τ)</M>.
          </p>
        </MisconceptionBox>
      </StageSection>

      {/* STAGE 15 */}
      <StageSection
        id="stage-15"
        stageNum={15}
        title="FM Modulation Process — Visual and Mathematical"
        objective="Trace the five exact DSP steps from m(t) to sFM(t) and use the simulator's optional fi(t) panel to observe frequency compression."
        provenance={['ch3', 'simulator']}
      >
        <FMGenerationDiagram />

        <ol className="list-decimal pl-5 space-y-1.5">
          <li>
            <strong>Generate baseband message <M>m(t)</M> (Panel 1):</strong> Either a synthetic 3–5 kHz test tone or
            conditioned microphone speech.
          </li>
          <li>
            <strong>Generate reference carrier <M>c(t)</M> (Panel 2):</strong> Constant-frequency sinusoid at{' '}
            <M>f_c</M> providing a visual ruler of &ldquo;unmodulated&rdquo; cycle spacing.
          </li>
          <li>
            <strong>Compute instantaneous frequency <M>f_i(t) = f_c + k_f m(t)</M>:</strong> In{' '}
            <code>src/simulation/fm.ts</code>, <M>k_f = Δf / A_m</M>, so <M>f_i[n]</M> swings symmetrically between{' '}
            <M>f_c − Δf</M> and <M>f_c + Δf</M>.
          </li>
          <li>
            <strong>Integrate numerically to obtain phase <M>θ[n]</M>:</strong> Because AM/FM LAB supports arbitrary
            waveforms (Square, Triangle, Sawtooth, and Recorded Voice), <code>fm.ts</code> integrates{' '}
            <code>m[n]</code> sample-by-sample using the <strong>trapezoidal rule</strong>:{' '}
            <code>integralM += 0.5 * (m[n] + m[n-1]) * dt</code>.
          </li>
          <li>
            <strong>Evaluate <M>s_FM[n] = A_c cos(2π f_c t[n] + 2π k_f · integralM)</M> (Panel 3):</strong> Produces a
            constant-amplitude RF wave whose cycle spacing tracks <M>f_i(t)</M> directly.
          </li>
        </ol>

        <SimulatorBridge title="Inspecting fi(t) Inside Simulation Lab">
          Switch the top modulation toggle to <strong>FM (Angle Mod)</strong>, click the <strong>fi(t)</strong> eye
          button in the telemetry bar, and increase <strong>Frequency Deviation Δf</strong> toward <code>15–25 kHz</code>.
          Compare the optional <code>fi(t)</code> curve directly above Panel 3: wherever <code>fi(t)</code> rises above
          the dashed <code>fc</code> line, the emerald FM cycles visibly squeeze closer together; wherever it dips below{' '}
          <code>fc</code>, the cycles spread apart while staying strictly inside <code>±Ac</code>.
        </SimulatorBridge>
      </StageSection>

      {/* STAGE 16 */}
      <StageSection
        id="stage-16"
        stageNum={16}
        title="FM Spectrum, Bessel Functions, and Carson's Rule"
        objective="Explain why FM creates multiple Bessel sidebands, apply Carson's rule BT ≈ 2(Δf + fm), and state Chapter 3's Universal Curve caveat."
        provenance={['ch3', 'additional', 'simulator']}
      >
        <p>
          Because <M>m(t)</M> sits <em>inside</em> the nonlinear cosine function, single-tone FM does not stop at two
          sidebands like AM. Expanding <M>cos[2π f_c t + β sin(2π f_m t)]</M> via Fourier series yields an infinite
          comb of sideband lines spaced by <M>f_m</M>, weighted by <strong>Bessel functions of the first kind</strong>{' '}
          <M>J_n(β)</M> (Chapter 3):
        </p>

        <MathBlock label="16.1" caption="Exact single-tone FM Bessel expansion (left) and Parseval power identity (right) proving total FM power stays Ac²/2 regardless of β.">
          s<sub>FM</sub>(t) = A<sub>c</sub> ∑<sub>n=−∞</sub><sup>∞</sup> J<sub>n</sub>(β) cos&#91; 2π(f<sub>c</sub> + n f<sub>m</sub>)t &#93;,
          &nbsp;&nbsp;&nbsp; ∑<sub>n=−∞</sub><sup>∞</sup> J<sub>n</sub><sup>2</sup>(β) = 1
        </MathBlock>

        <FMSpectrumDiagram />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[13.5px]">
          <div className="rounded-lg border border-blue-500/25 bg-blue-500/5 p-3">
            <div className="font-semibold text-blue-700 dark:text-blue-300">Narrowband FM (NBFM, β ≪ 1)</div>
            <p className="text-slate-700 dark:text-slate-300 mt-1 leading-snug">
              Only <M>J_0</M> and <M>J_{'±1'}</M> are significant (<M>B_T ≈ 2 f_m</M>). Like AM, it occupies{' '}
              <M>2 f_m</M>, but its sidebands are shifted <M>90°</M> relative to the carrier and it offers minimal noise
              gain.
            </p>
          </div>
          <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-3">
            <div className="font-semibold text-emerald-700 dark:text-emerald-300">Wideband FM (WBFM, β &gt; 1)</div>
            <p className="text-slate-700 dark:text-slate-300 mt-1 leading-snug">
              Energy spreads across many Bessel sidebands (and the carrier <M>J_0(β)</M> even vanishes at{' '}
              <M>β ≈ 2.405</M>!), trading wider bandwidth for major post-detection SNR gain above threshold.
            </p>
          </div>
        </div>

        <p>
          Because <M>|J_n(β)|</M> decays rapidly for <M>|n| &gt; β + 1</M>, <strong>Carson&rsquo;s Rule</strong> gives
          a rapid practical estimate of FM transmission bandwidth (Chapter 3):
        </p>

        <MathBlock label="16.2" caption="Carson's Rule (single-tone on left; multi-tone baseband bandwidth W with deviation ratio D = Δf / W on right).">
          B<sub>T</sub> ≈ 2(Δf + f<sub>m</sub>) = 2 f<sub>m</sub>(β + 1) = 2Δf&#40;1 + <Frac num="1" den="β" />&#41;
          &nbsp;&nbsp;&nbsp;(general: B<sub>T</sub> ≈ 2(Δf + W))
        </MathBlock>

        <p className="text-[13.5px] text-slate-600 dark:text-slate-400">
          <strong>Limitations &amp; Universal Curve (Chapter 3):</strong> Chapter 3 explicitly cautions that
          Carson&rsquo;s rule is simple to use but is <em>not exact for wideband FM</em>—for tighter engineering design,
          engineers consult the <strong>Universal Curve for FM Transmission Bandwidth</strong>, which counts all Bessel
          sidebands whose amplitude exceeds a chosen threshold (e.g., 1% of unmodulated carrier).{' '}
          <em>Additional textbook note:</em> Carson&rsquo;s rule typically captures roughly ~98% of single-tone FM power.
        </p>

        <FMDeviationExplorer />

        <WorkedExample title="Worked Example: Carson's Rule (Simulator Defaults vs. Commercial FM)">
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Simulator Defaults:</strong> <span className="font-mono">Δf = 5.0 kHz</span>,{' '}
              <span className="font-mono">fm = 4.0 kHz</span> ⇒ <span className="font-mono">β = 5.0 / 4.0 = 1.25</span>{' '}
              ⇒ <span className="font-mono">BT ≈ 2(5.0 + 4.0) = 18.0 kHz</span> (2.25× wider than AM&rsquo;s{' '}
              <span className="font-mono">8.0 kHz</span>).
            </li>
            <li>
              <strong>Commercial FM Broadcast <em>(additional broadcast context)</em>:</strong>{' '}
              <span className="font-mono">Δf = 75 kHz</span>, <span className="font-mono">W = 15 kHz</span> ⇒{' '}
              <span className="font-mono">D = 5.0</span> ⇒ <span className="font-mono">BT ≈ 2(75 + 15) = 180 kHz</span>{' '}
              (fitting inside the 200 kHz broadcast channel allocation).
            </li>
          </ul>
        </WorkedExample>
      </StageSection>

      {/* STAGE 17 */}
      <StageSection
        id="stage-17"
        stageNum={17}
        title="FM Demodulation: Frequency Discriminator and PLL"
        objective="Explain how a frequency discriminator and a Phase-Locked Loop recover m(t) from FM, and distinguish analog circuits from AM/FM LAB's Hilbert DSP demodulator."
        provenance={['ch3', 'additional', 'simulator']}
      >
        <p>
          An FM demodulator must measure how fast the carrier angle is spinning—extracting <M>f_i(t) − f_c = k_f m(t)</M>
          —while ignoring amplitude fluctuations. Chapter 3 teaches two foundational architectures:
        </p>

        <h4 className="text-[14px] font-bold text-slate-900 dark:text-slate-100 pt-1">
          A. Frequency Discriminator (Slope / Differentiator Detector)
        </h4>
        <p>
          Intuitively, differentiating a sine wave multiplies its amplitude by its instantaneous frequency—converting FM
          into an AM wave whose envelope is proportional to <M>f_c + k_f m(t)</M>. Chapter 3&rsquo;s core discriminator
          places three blocks in series: <strong>Differentiator (<M>d/dt</M>) → Envelope Detector → DC Blocking</strong>.
        </p>

        <FMDiscriminatorDiagram />

        <ExpandableDerivation title="Show Derivative Proof of the FM Frequency Discriminator">
          <p>
            Differentiate <M>s_FM(t) = A_c cos[θ_i(t)]</M> using the chain rule, where{' '}
            <M>dθ_i/dt = 2π[f_c + k_f m(t)]</M>:
          </p>
          <p className="font-serif">
            <Frac num={<>ds<sub>FM</sub>(t)</>} den="dt" /> = −2π A<sub>c</sub> [ f<sub>c</sub> + k<sub>f</sub> m(t) ] sin[θ<sub>i</sub>(t)]
          </p>
          <p>
            Because <M>|k_f m(t)| ≪ f_c</M>, the envelope <M>2π A_c[f_c + k_f m(t)]</M> is strictly positive. An
            envelope detector extracts <M>f_c + k_f m(t)</M>, and DC blocking removes the constant <M>f_c</M> offset to
            recover <M>m(t)</M>. Practical receivers prepend an IF bandpass filter and hard amplitude limiter, and append
            an audio LPF.
          </p>
        </ExpandableDerivation>

        <h4 className="text-[14px] font-bold text-slate-900 dark:text-slate-100 pt-1">
          B. Phase-Locked Loop (PLL) FM Demodulator
        </h4>
        <p>
          A <strong>PLL</strong> is a negative-feedback control loop containing a <strong>Phase Detector</strong>{' '}
          (multiplier), a <strong>Loop Low-Pass Filter</strong>, and a <strong>Voltage-Controlled Oscillator (VCO)</strong>{' '}
          with sensitivity <M>k_v</M> (Hz/V). Whenever the incoming FM signal speeds up or slows down, the phase error
          changes the VCO control voltage <M>v(t)</M> so the VCO frequency <M>f_c + k_v v(t)</M> tracks{' '}
          <M>f_c + k_f m(t)</M>. In lock (<M>φ_1 ≈ φ_2</M>), the control voltage itself is the recovered message:
        </p>

        <MathBlock label="17.1" caption="Chapter 3 locked PLL FM demodulator output. Additional practical benefit: PLLs can extend weak-signal threshold by several dB compared to basic discriminators.">
          f<sub>c</sub> + k<sub>v</sub> v(t) = f<sub>c</sub> + k<sub>f</sub> m(t) &nbsp;&nbsp;⇒&nbsp;&nbsp;
          v(t) = <Frac num={<>k<sub>f</sub></>} den={<>k<sub>v</sub></>} /> m(t)
        </MathBlock>

        <PLLDemodulatorDiagram />

        <SimulatorBridge title="Discrete-Time Analytic Discriminator in src/simulation/demodulation.ts">
          AM/FM LAB does <strong>not</strong> simulate an analog op-amp differentiator or PLL feedback circuit. Instead,
          <code>demodulateFM</code> runs an exact discrete-time DSP discriminator: (1) zero-phase FFT IF bandpass filter
          around <code>fc</code>, (2) AGC + hard amplitude limiter (<code>±fmLimiterVolts</code>) stripping AM noise,
          (3) post-limiter IF BPF removing odd clipping harmonics, (4) FFT Hilbert analytic signal{' '}
          <code>z[n] = x[n] + j·H&#123;x[n]&#125;</code>, (5) <code>atan2</code> instantaneous phase + <code>2π</code>{' '}
          unwrapping, (6) central-difference derivative <code>fi[n] = (θ[n+1] − θ[n-1]) / (4π dt)</code>, (7){' '}
          <code>Vd = 1.0 + kd(fi − fc)</code>, and (8) zero-phase audio LPF + steady-state DC removal and scaling by{' '}
          <code>1 / (kd · kf)</code>.
        </SimulatorBridge>
      </StageSection>

      {/* STAGE 18 */}
      <StageSection
        id="stage-18"
        stageNum={18}
        title="Comparing AM and FM"
        objective="Evaluate the core engineering trade-offs between AM and FM objectively without claiming that one scheme is universally superior."
        provenance={['ch3', 'ch4']}
      >
        <p>
          Neither AM nor FM is &ldquo;always better.&rdquo; Communication system design is always a quantitative trade
          between bandwidth, power efficiency, receiver cost, weak-signal resilience, and audio fidelity:
        </p>

        <AMvsFMEngineeringDiagram />

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[#1E293B]">
          <table className="w-full min-w-[540px] text-left border-collapse text-[13px] sm:text-[13.5px]">
            <thead>
              <tr className="bg-slate-100 dark:bg-[#0D1424] text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-[#1E293B]">
                <th className="py-2.5 px-3 font-semibold">Property</th>
                <th className="py-2.5 px-3 font-semibold text-blue-600 dark:text-blue-400">Conventional AM (DSB-LC)</th>
                <th className="py-2.5 px-3 font-semibold text-emerald-600 dark:text-emerald-400">Wideband FM</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 dark:divide-[#1B2436] bg-white dark:bg-[#101726]">
              <tr>
                <td className="py-2 px-3 font-semibold">What Varies</td>
                <td className="py-2 px-3">Carrier amplitude varies; frequency fixed at <M>f_c</M></td>
                <td className="py-2 px-3">Instantaneous frequency varies; amplitude fixed at <M>±A_c</M></td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold">Power &amp; Amplifier Efficiency</td>
                <td className="py-2 px-3">Low (≤ 33.3% sine); requires linear RF amplifier</td>
                <td className="py-2 px-3">Constant power <M>A_c²/2</M>; allows efficient nonlinear Class-C PA</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold">Bandwidth <M>B_T</M></td>
                <td className="py-2 px-3 font-mono">2W (compact)</td>
                <td className="py-2 px-3 font-mono">≈ 2(Δf + W) (wide)</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold">Noise Immunity (Strong Signal)</td>
                <td className="py-2 px-3">Moderate — additive noise perturbs envelope directly</td>
                <td className="py-2 px-3">Superior — limiter + wideband processing gain (<M>∝ β²</M>)</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold">Weak-Signal Behavior</td>
                <td className="py-2 px-3">Graceful degradation; speech remains intelligible in hiss</td>
                <td className="py-2 px-3">Sharp FM threshold cliff with impulsive click noise</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold">Receiver Complexity</td>
                <td className="py-2 px-3">Very low (simple diode-RC envelope detector)</td>
                <td className="py-2 px-3">Higher (IF limiter + frequency discriminator or PLL)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </StageSection>
    </div>
  );
}

export function PartFiveContent() {
  return (
    <div className="space-y-1">
      <PartBanner
        id="part-5"
        partNumber="PART V · STAGES 19 – 23"
        title="Communication Channels, Noise, and Performance (Chapter 4)"
        subtitle="Channel attenuation, the AWGN model and PSD conventions, linear vs. dB SNR, pre-/post-detection SNR, Figure of Merit, and the FM threshold effect."
      />

      {/* STAGE 19 */}
      <StageSection
        id="stage-19"
        stageNum={19}
        title="The Communication Channel"
        objective="Model signal degradation via r(t) = α s(t) + n(t), distinguish attenuation from noise, and understand Equal-SNR vs. Weak-Signal channel modes."
        provenance={['ch4', 'simulator']}
      >
        <p>
          An <strong>ideal channel</strong> would deliver an exact, clean replica of <M>s(t)</M>. Real channels
          simultaneously apply <strong>path attenuation</strong> (signal strength shrinks over distance and terrain
          obstacles) and inject <strong>additive noise and interference</strong> (Chapter 4 lists five noise classes:
          Thermal, Induced, Crosstalk, Impulse, and Inter-modulation):
        </p>

        <MathBlock label="19.1" caption="Additive noisy channel model. Path attenuation A_dB (≤ 0 dB) corresponds to linear voltage gain α = 10^(A_dB / 20) and power gain α² = 10^(A_dB / 10).">
          r(t) = α · s(t) + n(t), &nbsp;&nbsp;&nbsp;&nbsp; α = 10<sup>A<sub>dB</sub> / 20</sup>
        </MathBlock>

        <p>
          <strong>Why Attenuation Hurts Even Though Receivers Have Amplifiers:</strong> If there were no noise, an
          amplifier with gain <M>1/α</M> would undo attenuation perfectly. In reality, amplifying <M>r(t)</M> amplifies
          both <M>α s(t)</M> <em>and</em> the receiver&rsquo;s thermal noise <M>n(t)</M> equally—so shrinking{' '}
          <M>α</M> permanently degrades the Signal-to-Noise Ratio!
        </p>

        <SimulatorBridge title="Equal-SNR vs. Weak-Signal Channel Modes in src/simulation/channel.ts">
          AM/FM LAB provides two deliberate experimental channel modes using the exact same Mulberry32 PRNG seed
          (<code>seed = 42</code>):
          <ul className="list-disc pl-5 mt-1 space-y-1">
            <li>
              <strong>Equal-SNR Mode (Presets 1 &amp; 2):</strong> Scales noise variance relative to each branch&rsquo;s
              attenuated power so AM and FM are evaluated at identical measured RX SNR regardless of attenuation.
            </li>
            <li>
              <strong>Weak-Signal Mode (Preset 3):</strong> Fixes a single shared receiver noise floor referenced to the
              common unattenuated carrier power <M>A_c²/2</M> at the configured Reference SNR (e.g., 20 dB). Now raising
              path loss to <code>−18 dB</code> (<M>α ≈ 0.126</M>) drops actual measured RX SNR directly to{' '}
              <code>~2 dB</code>—mirroring real radio link physics.
            </li>
          </ul>
        </SimulatorBridge>
      </StageSection>

      {/* STAGE 20 */}
      <StageSection
        id="stage-20"
        stageNum={20}
        title="Additive White Gaussian Noise (AWGN)"
        objective="Explain Additive, White, and Gaussian noise properties, reconcile Chapter 4's two-sided vs. one-sided PSD conventions, and compute Pn = N0 B."
        provenance={['ch4', 'additional', 'simulator']}
      >
        <p>
          Thermal motion of electrons inside receiver front-end resistors and amplifiers creates ubiquitous background
          hiss modeled in Chapter 4 as <strong>AWGN</strong>:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>Additive:</strong> Combines linearly with the attenuated signal (<M>α s(t) + w(t)</M>).</li>
          <li><strong>White:</strong> Contains equal average power per Hertz across all frequencies in the passband.</li>
          <li><strong>Gaussian:</strong> Instantaneous voltage samples follow a zero-mean normal bell curve with variance <M>σ² = P_n</M>.</li>
        </ul>

        <AWGNChannelDiagram />

        <p>
          <strong>Chapter 4 PSD Convention (Transparent Reconciliation):</strong> Chapter 4 introduces wideband white
          noise using the <strong>two-sided Power Spectral Density</strong> <M>S_w(f) = N_0 / 2</M> across{' '}
          <M>−∞ &lt; f &lt; +∞</M> (autocorrelation <M>R_w(τ) = (N_0/2) δ(τ)</M>). When filtered by an ideal bandpass
          filter of width <M>B</M> around <M>±f_c</M>, integrating <M>N_0/2</M> across both positive and negative bands
          yields <M>(N_0/2) B + (N_0/2) B = N_0 B</M>. Later in Chapter 4&rsquo;s SNR derivations, the equivalent{' '}
          <strong>one-sided PSD</strong> <M>N_0</M> (<M>f ≥ 0</M>) is used directly. Both conventions yield the exact
          same physical filtered noise power:
        </p>

        <MathBlock label="20.1" caption="Two-sided white noise PSD (Chapter 4 Slide 10) and filtered noise power under ideal equivalent noise bandwidth B (BT after IF BPF, W after baseband LPF).">
          S<sub>w</sub>(f) = <Frac num={<>N<sub>0</sub></>} den="2" /> (two-sided), &nbsp;&nbsp;
          P<sub>n</sub> = N<sub>0</sub> B = σ<sup>2</sup>
        </MathBlock>

        <WorkedExample title="Worked Example: Why Receiver Bandwidth Directly Controls Noise Power">
          Given one-sided thermal noise PSD <span className="font-mono">N0 = 2 × 10⁻¹⁰ W/Hz</span>:
          <ul className="list-disc pl-5 mt-1 space-y-0.5">
            <li>An AM IF filter of <span className="font-mono">B = 8 kHz</span> admits <span className="font-mono">Pn = (2×10⁻¹⁰)(8000) = 1.6 μW</span>.</li>
            <li>An FM IF filter of <span className="font-mono">B = 20 kHz</span> admits <span className="font-mono">Pn = (2×10⁻¹⁰)(20000) = 4.0 μW</span> (2.5× more pre-detection noise power).</li>
          </ul>
          This explains why every receiver tightens its IF filter to match <M>B_T</M> as closely as possible without
          clipping the signal&rsquo;s sidebands.
        </WorkedExample>
      </StageSection>

      {/* STAGE 21 */}
      <StageSection
        id="stage-21"
        stageNum={21}
        title="Signal-to-Noise Ratio (SNR)"
        objective="Compute linear and decibel SNR, distinguish power dB (10 log10) from voltage dB (20 log10), and interpret input vs. output SNR."
        provenance={['ch4']}
      >
        <p>
          Absolute noise voltage alone does not tell us whether a signal is readable—<M>1 mV</M> of noise ruins a{' '}
          <M>0.5 mV</M> signal, yet is completely invisible on a <M>10 V</M> signal. Engineers therefore measure the{' '}
          <strong>Signal-to-Noise Ratio (SNR)</strong> as a dimensionless power ratio, usually expressed on the
          logarithmic <strong>decibel (dB)</strong> scale:
        </p>

        <MathBlock label="21.1" caption="Linear power ratio (left) and decibel form (right). Always use 10 log10 for power ratios (20 log10 applies to voltage/amplitude ratios).">
          SNR = <Frac num={<>P<sub>s</sub></>} den={<>P<sub>n</sub></>} />, &nbsp;&nbsp;&nbsp;&nbsp;
          SNR<sub>dB</sub> = 10 log<sub>10</sub>&#40; <Frac num={<>P<sub>s</sub></>} den={<>P<sub>n</sub></>} /> &#41;
        </MathBlock>

        <NoiseSnrExplorer />

        <WorkedExample title="Worked Example: Converting Between Linear Power Ratios and Decibels">
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Linear → dB:</strong> If <span className="font-mono">Ps = 0.50 W</span> and{' '}
              <span className="font-mono">Pn = 0.005 W</span>, then <span className="font-mono">SNR = 0.50 / 0.005 = 100</span>{' '}
              ⇒ <span className="font-mono">SNR_dB = 10 log₁₀(100) = 20.0 dB</span>.
            </li>
            <li>
              <strong>dB → Linear:</strong> If <span className="font-mono">SNR_dB = 3 dB</span>, then{' '}
              <span className="font-mono">SNR = 10^(3/10) ≈ 2.0</span> (signal power is twice noise power). At{' '}
              <span className="font-mono">0 dB</span>, signal power equals noise power (<M>1×</M>); at{' '}
              <span className="font-mono">−3 dB</span>, noise power is twice signal power (<M>0.5×</M>).
            </li>
          </ul>
        </WorkedExample>
      </StageSection>

      {/* STAGE 22 */}
      <StageSection
        id="stage-22"
        stageNum={22}
        title="Pre-Detection SNR, Post-Detection SNR, and Figure of Merit"
        objective="Locate pre-detection and post-detection SNR in the receiver chain and apply Chapter 4's Reference SNR and Figure of Merit F."
        provenance={['ch4', 'simulator']}
      >
        <p>
          An SNR value is ambiguous unless you specify <strong>which node</strong> in the receiver you measured.
          Chapter 4 models a superheterodyne receiver as an IF bandpass filter of bandwidth <M>B_T</M>, a demodulator,
          and a baseband low-pass filter of bandwidth <M>W</M>:
        </p>

        <SNRMeasurementPointsDiagram />

        <p>
          To compare modulation schemes that occupy different RF bandwidths <M>B_T</M> fairly, Chapter 4 defines a
          common <strong>Baseband Reference System</strong> (transmitting the same average power <M>P_s</M> directly
          over bandwidth <M>W</M> with noise power <M>N_0 W</M>) and the dimensionless{' '}
          <strong>Figure of Merit <M>F</M></strong>:
        </p>

        <MathBlock label="22.1" caption="Chapter 4 Pre-Detection SNR, Baseband Reference SNR, and Figure of Merit F comparing post-detection audio quality against ideal baseband transmission.">
          SNR<sub>pre</sub> = <Frac num={<>P<sub>s</sub></>} den={<>N<sub>0</sub> B<sub>T</sub></>} />, &nbsp;&nbsp;&nbsp;
          SNR<sub>ref</sub> = <Frac num={<>P<sub>s</sub></>} den={<>N<sub>0</sub> W</>} />, &nbsp;&nbsp;&nbsp;
          F = <Frac num={<>SNR<sub>post</sub></>} den={<>SNR<sub>ref</sub></>} />
        </MathBlock>

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[#1E293B] my-2">
          <table className="w-full min-w-[500px] text-left border-collapse text-[13px] sm:text-[13.5px]">
            <thead>
              <tr className="bg-slate-100 dark:bg-[#0D1424] text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-[#1E293B]">
                <th className="py-2 px-3 font-semibold">Modulation (Ch. 4 Slide 34)</th>
                <th className="py-2 px-3 font-semibold">SNR<sub>pre</sub></th>
                <th className="py-2 px-3 font-semibold">SNR<sub>post</sub></th>
                <th className="py-2 px-3 font-semibold">Figure of Merit F</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 dark:divide-[#1B2436] bg-white dark:bg-[#101726]">
              <tr>
                <td className="py-2 px-3 font-semibold text-amber-600 dark:text-amber-400">DSB-SC</td>
                <td className="py-2 px-3 font-serif">A<sub>c</sub>² P<sub>m</sub> / (2 N<sub>0</sub> B<sub>T</sub>)</td>
                <td className="py-2 px-3 font-serif">A<sub>c</sub>² P<sub>m</sub> / (2 N<sub>0</sub> W)</td>
                <td className="py-2 px-3 font-serif">1</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold text-blue-600 dark:text-blue-400">Conventional AM</td>
                <td className="py-2 px-3 font-serif">A<sub>c</sub>²(1 + k<sub>a</sub>² P<sub>m</sub>) / (2 N<sub>0</sub> B<sub>T</sub>)</td>
                <td className="py-2 px-3 font-serif">A<sub>c</sub>² k<sub>a</sub>² P<sub>m</sub> / (2 N<sub>0</sub> W)</td>
                <td className="py-2 px-3 font-serif">k<sub>a</sub>² P<sub>m</sub> / (1 + k<sub>a</sub>² P<sub>m</sub>)</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold text-emerald-600 dark:text-emerald-400">SSB (Ch. 3 A<sub>c</sub>/2)</td>
                <td className="py-2 px-3 font-serif">A<sub>c</sub>² P<sub>m</sub> / (4 N<sub>0</sub> W)</td>
                <td className="py-2 px-3 font-serif">A<sub>c</sub>² P<sub>m</sub> / (4 N<sub>0</sub> W)</td>
                <td className="py-2 px-3 font-serif">1</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold text-cyan-600 dark:text-cyan-400">FM (High-SNR)</td>
                <td className="py-2 px-3 font-serif">A<sub>c</sub>² / (4 N<sub>0</sub> B<sub>T</sub>)*</td>
                <td className="py-2 px-3 font-serif">3 A<sub>c</sub>² k<sub>f</sub>² P<sub>m</sub> / (2 N<sub>0</sub> W³)</td>
                <td className="py-2 px-3 font-serif">≈ (3/4)(B<sub>T</sub> / W)²</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0D1424] px-3.5 py-3 text-[13px] leading-relaxed text-slate-600 dark:text-slate-400 space-y-1.5">
          <div>
            <strong>Assumptions:</strong> Zero-mean WSS message with power <M>P_m = E[m²(t)]</M> and bandwidth <M>W</M>;
            ideal rectangular filters; AWGN <M>P_n = N_0 B</M>; ideal coherent sync for DSB-SC/SSB; and{' '}
            <strong>high-SNR (above-threshold) linearization</strong> for AM envelope detection and FM discrimination.
          </div>
          <div>
            <strong>Single-Tone Reductions:</strong> For cosine <M>m(t)</M> (<M>P_m = A_m²/2</M>): Conventional AM gives{' '}
            <M>F = μ² / (2 + μ²) ≤ 1/3</M> (identical to AM power efficiency!), whereas FM gives{' '}
            <M>F = (3/2) β²</M>—exceeding 1 whenever <M>β &gt; √(2/3) ≈ 0.82</M>.
          </div>
          <div>
            <strong>*Transparent Lecture Slide Note:</strong> Chapter 4 Slide 34 prints FM{' '}
            <M>SNR_pre = A_c² / (4 N_0 B_T)</M>, whereas combining <M>P_s = A_c²/2</M> with{' '}
            <M>SNR_pre = P_s / (N_0 B_T)</M> yields <M>A_c² / (2 N_0 B_T)</M>. We preserve the slide formula faithfully
            and flag this factor-of-2 discrepancy transparently.
          </div>
        </div>
      </StageSection>

      {/* STAGE 23 */}
      <StageSection
        id="stage-23"
        stageNum={23}
        title="The FM Threshold Effect"
        objective="Explain why wideband FM deteriorates suddenly at low received carrier-to-noise ratios and why threshold onset is not a single universal fixed number."
        provenance={['ch4', 'additional', 'simulator']}
      >
        <p>
          <strong>What Chapter 4 Establishes:</strong> Above threshold, FM improves post-detection SNR dramatically as
          transmission bandwidth widens (<M>F ≈ (3/4)(B_T/W)²</M>). However, Chapter 4 warns that FM receivers suffer a{' '}
          <strong>threshold effect</strong>: when received carrier-to-noise ratio drops too low, output quality plunges
          steeply—losing FM&rsquo;s advantage over AM.
        </p>

        <p className="text-[13px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 pt-1">
          Additional DSP &amp; Physical Explanation (Beyond Lecture Slides)
        </p>
        <ol className="list-decimal pl-5 space-y-1.5">
          <li>
            <strong>Above Threshold (Carrier Dominates Noise):</strong> The limiter erases amplitude noise, leaving tiny
            phase perturbations <M>Δθ ≈ n_Q / A_c</M>. Differentiating phase (<M>d/dt</M>) shapes output noise into a{' '}
            <em>parabolic</em> PSD (<M>∝ f²</M>) that concentrates noise at high frequencies—mostly outside the baseband
            audio LPF <M>[0, W]</M>, yielding large FM processing gain.
          </li>
          <li>
            <strong>Near &amp; Below Threshold (2π Phase-Slip Clicks):</strong> When random noise vectors rival the
            shrinking carrier vector, the resultant phasor occasionally loops all the way around the origin, jumping by{' '}
            <M>±2π</M> radians. Differentiating a <M>2π</M> step produces a tall, sharp <strong>impulse (&ldquo;click
            noise&rdquo;)</strong> containing broadband energy right inside the audio band.
          </li>
          <li>
            <strong>Not a Fixed Universal Constant:</strong> Textbooks often quote <strong>~10 dB</strong> carrier-to-noise
            ratio at the discriminator input as an <em>illustrative benchmark</em> (not a rigid universal law). Exact
            breakdown depends on IF bandwidth <M>B_IF</M>, deviation <M>Δf</M>, message bandwidth <M>W</M>, and receiver
            architecture (discriminator vs. PLL).
          </li>
        </ol>

        <SimulatorBridge>
          In AM/FM LAB, the <strong>~10 dB</strong> dashed reference line on the <strong>AM vs FM Comparison</strong>{' '}
          21-point sweep is explicitly labeled as a <em>theoretical reference benchmark</em>—never an automatic
          pass/fail switch. Judge actual FM threshold onset from the real measured <strong>Output SNR</strong> cliff,
          spiking <strong>NRMSE (%)</strong>, and impulsive spikes visible in Panel 5 (and audible clicks in Recorded
          Voice mode!).
        </SimulatorBridge>

        <KnowledgeCheck
          question="Why does FM Output SNR suddenly drop below AM Output SNR under severe Weak-Signal path loss?"
          options={[
            'The FM modulator stops varying frequency at low SNR',
            'Random noise causes ±2π phase slips whose derivative creates broadband impulsive clicks inside the audio band, breaking high-SNR linearization',
            'AM magically increases its transmitted carrier power when path loss grows',
            'The audio low-pass filter shuts off below 10 dB',
          ]}
          correctIndex={1}
          explanation="FM's high-SNR gain assumes small phase perturbations. At low CNR, noise-induced 2π phase encirclements differentiate into broadband click impulses that punch straight through the audio LPF."
        />
      </StageSection>
    </div>
  );
}
