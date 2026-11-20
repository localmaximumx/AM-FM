import React from 'react';
import {
  ExpandableDerivation,
  Frac,
  Integral,
  KnowledgeCheck,
  M,
  MathBlock,
  PartBanner,
  SimulatorBridge,
  StageSection,
  SymbolList,
  WorkedExample,
} from './GuidePrimitives';
import {
  FMDiscriminatorDiagram,
  FMWaveformDiagram,
  SNRMeasurementPointsDiagram,
} from './GuideDiagrams';

export function PartFourToFive() {
  return (
    <div className="space-y-2">
      {/* ================================================================= */}
      {/* PART IV — FREQUENCY MODULATION (FM)                               */}
      {/* ================================================================= */}
      <PartBanner
        id="part-4"
        partNumber="PART IV"
        title="Frequency Modulation (FM)"
        subtitle="Angle modulation, phase integration, Carson's bandwidth rule, Bessel spectra, and frequency discrimination."
      />

      {/* STAGE 12 */}
      <StageSection id="stage-12" stageNum={12} title="Understanding Angle Modulation">
        <p>
          In Amplitude Modulation, information rides in the <em>height</em> of the carrier—leaving it directly exposed
          to additive amplitude noise and fading. <strong>Angle modulation</strong> takes a fundamentally different
          approach: it holds the carrier amplitude strictly constant (<M>A_c</M>) and embeds <M>m(t)</M> inside the
          carrier&rsquo;s <em>instantaneous angle</em> <M>θ_i(t)</M>, written <M>s(t) = A_c cos[θ_i(t)]</M>.
        </p>
        <p>
          Angle modulation has two siblings (Chapter 3): in <strong>Phase Modulation (PM)</strong>, the instantaneous
          phase varies linearly with <M>m(t)</M> (<M>θ_i(t) = 2π f_c t + k_p m(t)</M>, so{' '}
          <M>f_i(t) = f_c + [k_p / (2π)] dm(t)/dt</M>); in <strong>Frequency Modulation (FM)</strong>, the{' '}
          <strong>instantaneous frequency</strong> varies linearly with <M>m(t)</M>:
        </p>

        <MathBlock
          label="12.1"
          caption="Instantaneous frequency of an FM signal (left) and PM instantaneous angle for comparison (right, Chapter 3). When m(t) > 0, FM cycles compress above fc; when m(t) < 0, they stretch below fc."
        >
          f<sub>i</sub>(t) = f<sub>c</sub> + k<sub>f</sub> m(t) &nbsp;&nbsp;&nbsp;
          (PM: θ<sub>i</sub>(t) = 2π f<sub>c</sub> t + k<sub>p</sub> m(t))
        </MathBlock>

        <SymbolList
          items={[
            { symbol: <>θ<sub>i</sub>(t)</>, meaning: 'Instantaneous carrier angle (total phase)', unit: 'rad' },
            { symbol: <>f<sub>i</sub>(t)</>, meaning: 'Instantaneous carrier frequency: (1/2π) dθi/dt', unit: 'Hz' },
            { symbol: <>k<sub>f</sub></>, meaning: 'Frequency sensitivity constant of the FM modulator', unit: 'Hz / V' },
            { symbol: <>k<sub>p</sub></>, meaning: 'Phase sensitivity constant of a PM modulator', unit: 'rad / V' },
            { symbol: 'Δf', meaning: 'Peak frequency deviation: Δf = kf · mp', unit: 'Hz' },
          ]}
        />

        <p>
          Because the carrier envelope stays constant at <M>±A_c</M>, the average transmitted power of FM is always{' '}
          <M>P_FM = A_c² / 2</M> regardless of modulation depth (Chapter 3). <em>Additional practical context:</em> this
          constant envelope also permits high-efficiency nonlinear RF power amplifiers and receiver hard amplitude
          limiters that strip off additive amplitude spikes before demodulation.
        </p>
      </StageSection>

      {/* STAGE 13 */}
      <StageSection id="stage-13" stageNum={13} title="FM Signal Generation">
        <p>
          A common point of confusion for students is: <em>why does an integral appear inside the FM cosine?</em>{' '}
          Because instantaneous angular frequency is the <strong>time derivative</strong> of total instantaneous angle{' '}
          <M>θ_i(t)</M>:
        </p>

        <MathBlock label="13.1" caption="Fundamental calculus link between instantaneous frequency fi(t) (Hz) and total instantaneous angle θi(t) (radians).">
          ω<sub>i</sub>(t) = 2π f<sub>i</sub>(t) = <Frac num={<>dθ<sub>i</sub>(t)</>} den="dt" />
          &nbsp;&nbsp;⇒&nbsp;&nbsp;
          θ<sub>i</sub>(t) = 2π <Integral lower="0" upper="t" /> f<sub>i</sub>(τ) dτ = 2π f<sub>c</sub> t + 2π k<sub>f</sub>{' '}
          <Integral lower="0" upper="t" /> m(τ) dτ
        </MathBlock>

        <p>
          Substituting <M>θ_i(t)</M> into <M>A_c cos[θ_i(t)]</M> gives the general FM time-domain equation:
        </p>

        <MathBlock label="13.2" caption="General FM waveform. Remember: writing cos(2π[fc + kf m(t)]t) is WRONG because differentiating [fc + kf m(t)]t produces an extra spurious t·m'(t) term.">
          s<sub>FM</sub>(t) = A<sub>c</sub> cos&#91; 2π f<sub>c</sub> t + 2π k<sub>f</sub>{' '}
          <Integral lower="0" upper="t" /> m(τ) dτ &#93;
        </MathBlock>

        <p>
          For a single-tone cosine <M>m(t) = A_m cos(2π f_m t)</M>, integrating{' '}
          <M>∫₀ᵗ cos(2π f_m τ) dτ = sin(2π f_m t) / (2π f_m)</M> yields the closed-form single-tone FM expression:
        </p>

        <MathBlock label="13.3" caption="Single-tone FM waveform with peak frequency deviation Δf = kf Am and dimensionless FM modulation index β = Δf / fm (peak phase deviation in radians).">
          s<sub>FM</sub>(t) = A<sub>c</sub> cos&#91; 2π f<sub>c</sub> t + β sin(2π f<sub>m</sub> t) &#93;,
          &nbsp;&nbsp; Δf = k<sub>f</sub> A<sub>m</sub>, &nbsp;&nbsp; β = <Frac num="Δf" den={<>f<sub>m</sub></>} />
        </MathBlock>

        <FMWaveformDiagram />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 my-2 text-xs">
          <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#101726] p-3">
            <div className="font-semibold text-blue-600 dark:text-blue-400">Narrowband FM (NBFM, β ≪ 1 rad)</div>
            <p className="text-slate-600 dark:text-slate-400 mt-1 leading-snug">
              Small-angle expansion (Chapter 3) gives{' '}
              <M>s(t) ≈ A_c cos(2π f_c t) − β A_c sin(2π f_c t) sin(2π f_m t)</M>, occupying <M>B_T ≈ 2 f_m</M> with a
              90° carrier-to-sideband phase shift (unlike AM) and minimal noise-improvement gain.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#101726] p-3">
            <div className="font-semibold text-emerald-600 dark:text-emerald-400">Wideband FM (WBFM, β &gt; 1)</div>
            <p className="text-slate-600 dark:text-slate-400 mt-1 leading-snug">
              Large frequency deviation spreads energy across multiple Bessel sidebands <M>J_n(β)</M>, deliberately
              trading wider RF bandwidth for strong post-detection SNR gain above threshold.
            </p>
          </div>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-400">
          <strong>Hardware FM Generation (Chapter 3):</strong> FM can be generated by the <strong>Direct Method</strong>{' '}
          (varying an oscillator&rsquo;s frequency directly via a voltage-controlled oscillator / varactor) or the{' '}
          <strong>Indirect Method (Armstrong Modulator)</strong>, which first creates a crystal-stable NBFM signal and
          passes it through a <M>×n</M> frequency multiplier to scale carrier frequency (<M>f_c&prime; = n f_c</M>),
          sensitivity (<M>k_f&prime; = n k_f</M>), and modulation index (<M>β&prime; = n β</M>) up to wideband FM.
        </p>

        <SimulatorBridge title="Numerical Phase Integration in src/simulation/fm.ts">
          Because the simulator supports arbitrary waveforms (cosine, square, triangle, sawtooth), <span className="font-mono">fm.ts</span>{' '}
          does not assume the single-tone sine formula. It computes <span className="font-mono">kf = deviationHz / Am</span>{' '}
          and integrates <span className="font-mono">m(t)</span> numerically using the{' '}
          <strong>trapezoidal rule</strong> (<span className="font-mono">integralM += 0.5 * (m[n] + m[n-1]) * dt</span>),
          then evaluates <span className="font-mono">Ac * cos(2π fc t + 2π kf integralM)</span>. It also computes{' '}
          <span className="font-mono">|J₀(β)| … |J₄(β)|</span> via power series for spectral reference.
        </SimulatorBridge>
      </StageSection>

      {/* STAGE 14 */}
      <StageSection id="stage-14" stageNum={14} title="FM Bandwidth and Carson's Rule">
        <p>
          Unlike AM (which is a linear operation producing only <M>f_c ± f_m</M>), FM is a{' '}
          <strong>nonlinear</strong> modulation: expanding <M>cos[2π f_c t + β sin(2π f_m t)]</M> via Fourier series
          generates an infinite set of sideband lines at <M>f_c + n f_m</M> weighted by Bessel functions of the first
          kind, <M>J_n(β)</M> (Chapter 3):
        </p>

        <MathBlock
          label="14.1"
          caption="Exact single-tone FM Bessel series (Chapter 3). Since ∑ J_n²(β) = 1 across all integers n, total FM average power remains constant at Ac²/2 regardless of β."
        >
          s<sub>FM</sub>(t) = A<sub>c</sub> ∑<sub>n=−∞</sub><sup>∞</sup> J<sub>n</sub>(β) cos&#91; 2π(f<sub>c</sub> + n f<sub>m</sub>)t &#93;,
          &nbsp;&nbsp;&nbsp; ∑<sub>n=−∞</sub><sup>∞</sup> J<sub>n</sub><sup>2</sup>(β) = 1
        </MathBlock>

        <p>
          Because higher-order Bessel components decay rapidly past <M>n ≈ β + 1</M>, <strong>Carson&rsquo;s Rule</strong>{' '}
          gives a simple practical estimate of FM transmission bandwidth (Chapter 3):
        </p>

        <MathBlock
          label="14.2"
          caption="Carson's bandwidth rule as written in Chapter 3 (single-tone form on left; generalized multi-tone form with baseband bandwidth W on right)."
        >
          B<sub>T</sub> ≈ 2Δf + 2 f<sub>m</sub> = 2Δf&#40; 1 + <Frac num="1" den="β" /> &#41; = 2 f<sub>m</sub>(β + 1)
          &nbsp;&nbsp;(general: B<sub>T</sub> ≈ 2(Δf + W))
        </MathBlock>

        <p className="text-xs text-slate-600 dark:text-slate-400">
          <strong>Chapter 3 Caveat on Wideband FM:</strong> Chapter 3 explicitly notes that Carson&rsquo;s rule is
          simple to apply but is <em>not an accurate estimate for wideband FM</em>, where tighter estimates use the{' '}
          <strong>Universal Curve for FM Transmission Bandwidth</strong> (counting all Bessel sidebands above a chosen
          amplitude threshold such as 1%). <em>Additional textbook context:</em> Carson&rsquo;s rule is commonly cited
          as capturing roughly ~98% of single-tone FM power.
        </p>

        <WorkedExample title="Carson's Rule Worked Example (Scaled Simulator Defaults vs. Commercial FM)">
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Simulator Default (Scaled Educational Frequencies):</strong> With{' '}
              <span className="font-mono">Δf = 5 kHz</span> and <span className="font-mono">fm = 4 kHz</span>:{' '}
              <span className="font-mono">β = 5 / 4 = 1.25</span>, so{' '}
              <span className="font-mono">BT ≈ 2(5 + 4) = 18 kHz</span>—more than double AM&rsquo;s{' '}
              <span className="font-mono">8 kHz</span> bandwidth for the same 4 kHz message.
            </li>
            <li>
              <strong>Commercial FM Broadcast Reference <em>(additional broadcast context)</em>:</strong> With{' '}
              <span className="font-mono">Δf = 75 kHz</span> and <span className="font-mono">W = 15 kHz</span>:{' '}
              <span className="font-mono">β = 5</span> and{' '}
              <span className="font-mono">BT ≈ 2(75 + 15) = 180 kHz</span> (fitting inside the standard 200 kHz channel
              spacing).
            </li>
          </ul>
        </WorkedExample>

        <KnowledgeCheck
          question="Why does the general FM expression contain an integral ∫ m(τ) dτ inside the cosine?"
          options={[
            'To convert volts into decibels before transmission',
            'Because instantaneous frequency is proportional to the derivative of instantaneous angle dθi/dt, so θi(t) must be the time integral of instantaneous frequency',
            'To remove the DC component from the message before modulation',
            'Because FM can only modulate constant-amplitude square waves',
          ]}
          correctIndex={1}
          explanation="Since fi(t) = (1 / 2π) dθi(t)/dt = fc + kf m(t), integrating both sides with respect to time gives θi(t) = 2π fc t + 2π kf ∫ m(τ) dτ."
        />
      </StageSection>

      {/* STAGE 15 */}
      <StageSection id="stage-15" stageNum={15} title="FM Demodulation">
        <p>
          An FM receiver must convert variations in instantaneous frequency back into a proportional baseband voltage
          while rejecting amplitude noise.
        </p>

        <FMDiscriminatorDiagram />

        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 pt-1">
          Core Analog Frequency Discriminator (Chapter 3)
        </h4>
        <p>
          Chapter 3&rsquo;s core frequency-discriminator architecture uses three sequential blocks (valid when{' '}
          <M>|k_f m(t)| ≪ f_c</M>):
        </p>
        <ol className="list-decimal pl-5 space-y-1">
          <li>
            <strong>Differentiator (<M>d/dt</M>):</strong> Converts frequency variations into proportional amplitude
            variations (FM-to-AM conversion).
          </li>
          <li>
            <strong>Envelope Detector:</strong> Extracts the positive amplitude envelope, which mirrors{' '}
            <M>2π A_c [f_c + k_f m(t)]</M>.
          </li>
          <li>
            <strong>DC Blocking:</strong> Removes the constant <M>2π A_c f_c</M> DC offset to recover a signal
            proportional to <M>m(t)</M>.
          </li>
        </ol>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          <em>Additional practical receiver &amp; simulator stages (not shown in Chapter 3&rsquo;s 3-block conceptual
          discriminator):</em> Real FM receivers place an <strong>RF/IF Bandpass Filter</strong> (width <M>B_T</M>) and
          a <strong>Hard Amplitude Limiter</strong> before the discriminator to reject out-of-band noise and strip
          amplitude fluctuations, followed by a <strong>Baseband Audio LPF</strong> (cutoff <M>W</M>) after DC blocking.
        </p>

        <ExpandableDerivation title="Show Derivative Proof of the FM Differentiator-Envelope Discriminator">
          <p>
            Take the time derivative of the constant-envelope FM signal{' '}
            <M>s_FM(t) = A_c cos[θ_i(t)]</M>, where <M>dθ_i/dt = 2π[f_c + k_f m(t)]</M>:
          </p>
          <p className="font-serif">
            <Frac num={<>ds<sub>FM</sub>(t)</>} den="dt" /> = −A<sub>c</sub> · 2π [ f<sub>c</sub> + k<sub>f</sub> m(t) ] sin[θ<sub>i</sub>(t)]
          </p>
          <p>
            Because <M>|k_f m(t)| ≪ f_c</M>, the bracketed envelope <M>2π A_c [f_c + k_f m(t)]</M> is strictly
            positive. Passing this differentiated wave through an envelope detector yields a voltage proportional to{' '}
            <M>f_c + k_f m(t)</M>; blocking the DC component proportional to <M>f_c</M> recovers <M>k_f m(t)</M>.
          </p>
        </ExpandableDerivation>

        <p className="text-xs text-slate-600 dark:text-slate-400">
          <strong>Phase-Locked Loop (PLL) Demodulator (Chapter 3):</strong> Chapter 3 also presents the{' '}
          <strong>PLL</strong>—a negative-feedback loop comprising a <strong>phase detector (multiplier)</strong>, a{' '}
          <strong>loop low-pass filter</strong>, and a <strong>Voltage-Controlled Oscillator (VCO)</strong> with
          sensitivity <M>k_v</M>. When the loop is phase-locked (<M>φ_1(t) ≈ φ_2(t)</M>), the VCO control voltage
          recovers the message directly as <M>v(t) = (k_f / k_v) m(t)</M>.{' '}
          <em>Additional practical context:</em> PLL demodulators can also extend weak-signal threshold performance by a
          few dB compared to basic discriminators.
        </p>

        <SimulatorBridge title="Discrete-Time Analytic FM Demodulator in src/simulation/demodulation.ts">
          Rather than simulating an analog <span className="font-mono">d/dt + diode</span> circuit,{' '}
          <span className="font-mono">demodulation.ts</span> implements a clean DSP discriminator: (1) zero-phase FFT IF
          bandpass filter (<span className="font-mono">halfBw = max(Δf + 1.5 fm, 2.5 fm)</span>), (2) AGC normalization +
          hard amplitude limiter (<span className="font-mono">±fmLimiterVolts</span>), (3) post-limiter IF bandpass
          filter to remove odd clipping harmonics, (4) FFT-based <strong>Hilbert analytic signal</strong>{' '}
          <span className="font-mono">z[n] = x[n] + j·H&#123;x[n]&#125;</span>, (5) <span className="font-mono">atan2</span>{' '}
          instantaneous phase extraction with <span className="font-mono">2π</span> phase unwrapping, (6){' '}
          <strong>central-difference numerical differentiation</strong>{' '}
          <span className="font-mono">fi[n] = (θ[n+1] − θ[n-1]) / (4π dt)</span>, (7) linear discriminator voltage{' '}
          <span className="font-mono">Vd = kd · (fi − fc)</span>, and (8) zero-phase audio LPF + steady-state DC
          blocking and scaling by <span className="font-mono">1 / (kd · kf)</span>.
        </SimulatorBridge>
      </StageSection>

      {/* ================================================================= */}
      {/* PART V — COMMUNICATION CHANNEL AND NOISE (CHAPTER 4)              */}
      {/* ================================================================= */}
      <PartBanner
        id="part-5"
        partNumber="PART V"
        title="Communication Channel, Noise, and Performance"
        subtitle="Path attenuation, the AWGN model, pre- vs. post-detection SNR, Figure of Merit, and the FM threshold effect."
      />

      {/* STAGE 16 */}
      <StageSection id="stage-16" stageNum={16} title="What Happens in the Communication Channel?">
        <p>
          As an RF wave travels from transmitter to receiver, the physical channel degrades it through{' '}
          <strong>path attenuation</strong> (signal power drops with distance and obstacles),{' '}
          <strong>distortion</strong> (multipath/channel nonlinearities), and <strong>additive noise</strong>. Chapter 4
          classifies physical channel noise into five categories: <strong>Thermal</strong> (Johnson–Nyquist electron
          agitation), <strong>Induced</strong> (electromagnetic pickup), <strong>Crosstalk</strong> (adjacent-line
          coupling), <strong>Impulse</strong> (lightning/switching spikes), and <strong>Inter-modulation</strong> noise.
        </p>
        <p>
          Notice the vital distinction between <strong>attenuation</strong> and <strong>noise</strong>: in a noiseless
          universe, pure attenuation <M>α &lt; 1</M> could be undone perfectly by a linear amplifier. In the real world,
          attenuation hurts because it shrinks the received signal power <M>P_s</M> closer to the receiver&rsquo;s
          noise floor <M>P_n</M>, lowering the Signal-to-Noise Ratio:
        </p>
        <MathBlock label="16.1" caption="Additive channel model with linear path gain α = 10^(A_dB / 20). Chapter 4 introduces r(t) = α s(t) + n(t) generically, then uses w(t) for wideband white noise and n(t) for BPF-filtered narrowband noise.">
          r(t) = α · s(t) + w(t)
        </MathBlock>
      </StageSection>

      {/* STAGE 17 */}
      <StageSection id="stage-17" stageNum={17} title="Additive White Gaussian Noise (AWGN)">
        <p>
          The baseline analytical noise model in Chapter 4 is <strong>AWGN</strong>:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>Additive:</strong> Noise adds linearly to the desired signal: <M>r(t) = s(t) + w(t)</M>.
          </li>
          <li>
            <strong>White:</strong> Noise power is spread uniformly across all frequencies inside the passband of
            interest (flat Power Spectral Density, impulse autocorrelation).
          </li>
          <li>
            <strong>Gaussian:</strong> At any instant <M>t</M>, the noise voltage amplitude follows a zero-mean normal
            (bell-curve) distribution with variance <M>σ²</M> equal to its average power <M>P_n</M>.
          </li>
        </ul>

        <MathBlock label="17.1" caption="Additional mathematical detail expanding on Chapter 4 (which introduces zero-mean Gaussian noise conceptually): Gaussian PDF with rms voltage σ.">
          f<sub>W</sub>(w) = <Frac num="1" den={<>√(2π) σ</>} /> exp&#40; − <Frac num={<>w<sup>2</sup></>} den={<>2σ<sup>2</sup></>} /> &#41;
        </MathBlock>

        <p>
          <strong>Important Chapter 4 PSD Convention (Two-Sided vs. One-Sided):</strong> Chapter 4 introduces white
          noise using the <strong>two-sided</strong> Power Spectral Density <M>S_w(f) = N_0 / 2</M> across{' '}
          <M>−∞ &lt; f &lt; +∞</M> with autocorrelation <M>R_w(τ) = (N_0 / 2) δ(τ)</M>. Passing{' '}
          <M>r(t) = s(t) + w(t)</M> through an ideal receiver IF bandpass filter of bandwidth <M>B_T</M> produces
          narrowband signal plus filtered noise <M>x(t) = s(t) + n(t)</M>, integrating <M>N_0 / 2</M> over both the
          positive and negative passbands of width <M>B_T</M> each: <M>(N_0 / 2) B_T + (N_0 / 2) B_T = N_0 B_T</M>.
          Later in Chapter 4&rsquo;s SNR analysis, the equivalent <strong>one-sided</strong> PSD <M>N_0</M> (for{' '}
          <M>f ≥ 0</M>) is used directly. Both conventions yield the exact same physical filtered noise power:
        </p>

        <MathBlock
          label="17.2"
          caption="Both Chapter 4 representations—two-sided Sw(f) = N0/2 (left) and one-sided PSD N0 (right)—give the exact same filtered noise power Pn = N0 B (N0 BT after IF BPF; N0 W after baseband LPF)."
        >
          S<sub>w</sub>(f) = <Frac num={<>N<sub>0</sub></>} den="2" /> &nbsp;(two-sided), &nbsp;&nbsp;
          R<sub>w</sub>(τ) = <Frac num={<>N<sub>0</sub></>} den="2" /> δ(τ) &nbsp;&nbsp;⇒&nbsp;&nbsp;
          P<sub>n</sub> = N<sub>0</sub> B
        </MathBlock>

        <SymbolList
          items={[
            { symbol: <>N<sub>0</sub> / 2</>, meaning: 'Two-sided white noise PSD (−∞ < f < +∞; Ch. 4 Slide 10)', unit: 'W / Hz' },
            { symbol: <>N<sub>0</sub></>, meaning: 'One-sided noise power spectral density (f ≥ 0; Ch. 4 Slide 26)', unit: 'W / Hz' },
            { symbol: 'B', meaning: 'Equivalent noise bandwidth of the receiver filter (BT or W)', unit: 'Hz' },
            { symbol: <>P<sub>n</sub></>, meaning: 'Total filtered noise power passing through filter B: N0 B', unit: 'W' },
            { symbol: 'σ', meaning: 'RMS noise voltage (σ = √Pn across 1 Ω)', unit: 'V' },
          ]}
        />

        <p>
          <strong>Why receiver filter bandwidth matters:</strong> A wider IF filter lets in proportionally more noise
          power (<M>P_n = N_0 B</M>). That is why a receiver&rsquo;s IF bandpass filter should be just wide enough to
          pass the modulated signal (<M>B_T</M>) without distorting it—any excess bandwidth simply admits unnecessary
          noise.
        </p>

        <SimulatorBridge title="Discrete-Time AWGN Generation in src/simulation/channel.ts & random.ts">
          A digital simulator with sampling rate <span className="font-mono">fs = 1 MHz</span> represents frequencies
          from <span className="font-mono">0</span> to the Nyquist limit <span className="font-mono">fs / 2 = 500 kHz</span>.{' '}
          <span className="font-mono">random.ts</span> uses a deterministic Mulberry32 PRNG (<span className="font-mono">seed = 42</span>)
          paired with the <strong>Box-Muller transform</strong> to produce independent zero-mean Gaussian samples spread
          uniformly across the full <span className="font-mono">500 kHz</span> Nyquist band. When the IF bandpass filter
          later narrows the signal to <span className="font-mono">B_IF</span> (e.g., <span className="font-mono">10–20 kHz</span>),
          it rejects the out-of-band fraction of that noise, providing real discrete-time IF filtering gain.
        </SimulatorBridge>
      </StageSection>

      {/* STAGE 18 */}
      <StageSection id="stage-18" stageNum={18} title="Signal-to-Noise Ratio (SNR)">
        <p>
          <strong>Signal-to-Noise Ratio (SNR)</strong> quantifies signal clarity as the ratio of average signal power to
          average noise power measured at the same circuit node:
        </p>

        <MathBlock label="18.1" caption="Linear power ratio (left) and logarithmic decibel form (right). Always use 10 log10 for power ratios (20 log10 applies only to voltage/amplitude ratios).">
          SNR = <Frac num={<>P<sub>s</sub></>} den={<>P<sub>n</sub></>} />, &nbsp;&nbsp;&nbsp;
          SNR<sub>dB</sub> = 10 log<sub>10</sub>&#40; <Frac num={<>P<sub>s</sub></>} den={<>P<sub>n</sub></>} /> &#41;
        </MathBlock>

        <WorkedExample title="Reading Decibels Quickly">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[11.5px]">
            <div className="rounded bg-white/70 dark:bg-[#0D1424] px-2.5 py-1.5 border border-slate-200/80 dark:border-[#1E293B]">
              0 dB → Ps = Pn (1×)
            </div>
            <div className="rounded bg-white/70 dark:bg-[#0D1424] px-2.5 py-1.5 border border-slate-200/80 dark:border-[#1E293B]">
              +3 dB → 2× power
            </div>
            <div className="rounded bg-white/70 dark:bg-[#0D1424] px-2.5 py-1.5 border border-slate-200/80 dark:border-[#1E293B]">
              +10 dB → 10× power
            </div>
            <div className="rounded bg-white/70 dark:bg-[#0D1424] px-2.5 py-1.5 border border-slate-200/80 dark:border-[#1E293B]">
              +20 dB → 100× power
            </div>
          </div>
          <p className="mt-1.5">
            If received signal power is <span className="font-mono">Ps = 0.50 W</span> and noise power is{' '}
            <span className="font-mono">Pn = 0.005 W</span>, then <span className="font-mono">SNR = 100</span> and{' '}
            <span className="font-mono">SNR_dB = 10 log₁₀(100) = 20 dB</span>. Crucially, an SNR number is meaningless
            unless you specify <strong>where</strong> in the receiver it was measured.
          </p>
        </WorkedExample>
      </StageSection>

      {/* STAGE 19 */}
      <StageSection id="stage-19" stageNum={19} title="Pre-Detection SNR and Post-Detection SNR">
        <p>
          In Chapter 4 performance analysis, practical radio receivers—such as the <strong>superheterodyne receiver</strong>{' '}
          (which translates incoming RF to a standard Intermediate Frequency such as <M>455 kHz</M> for AM or{' '}
          <M>10.7 MHz</M> for FM)—are abstracted into an ideal bandpass filter of bandwidth <M>B_T</M>, a demodulator,
          and a baseband low-pass filter of bandwidth <M>W</M>. Engineers strictly separate two SNR measurement nodes:
        </p>

        <SNRMeasurementPointsDiagram />

        <MathBlock label="19.1" caption="Pre-detection SNR measured at the output of the RF/IF bandpass filter (bandwidth BT) immediately before the demodulator.">
          SNR<sub>pre</sub> = <Frac num={<>P<sub>s</sub></>} den={<>N<sub>0</sub> B<sub>T</sub></>} />
        </MathBlock>

        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>Pre-Detection SNR (<M>SNR_pre</M>):</strong> Measured in the passband <em>after</em> the IF bandpass
            filter of width <M>B_T</M> and <em>before</em> demodulation. Notice that wideband FM uses a larger{' '}
            <M>B_T</M> than AM, so for the same <M>P_s</M> and <M>N_0</M>, FM enters its demodulator with a{' '}
            <em>lower</em> <M>SNR_pre</M>.
          </li>
          <li>
            <strong>Post-Detection SNR (<M>SNR_post</M>):</strong> Measured at baseband <em>after</em> the demodulator
            and audio low-pass filter (bandwidth <M>W</M>). This is what the human listener actually hears. Because
            demodulators process signal and noise differently (especially nonlinear FM discriminators),{' '}
            <M>SNR_post</M> can differ dramatically from <M>SNR_pre</M>.
          </li>
        </ul>
      </StageSection>

      {/* STAGE 20 */}
      <StageSection id="stage-20" stageNum={20} title="Reference SNR and Figure of Merit">
        <p>
          How can we compare AM, DSB-SC, SSB, and FM fairly when they use different transmission bandwidths{' '}
          <M>B_T</M>? Chapter 4 introduces an idealized benchmark called the <strong>baseband reference system</strong>:
          imagine transmitting the same average signal power <M>P_s</M> directly at baseband across bandwidth{' '}
          <M>W</M> over the same noise density <M>N_0</M>:
        </p>

        <MathBlock label="20.1" caption="Baseband reference SNR (left) and dimensionless Figure of Merit F (right) comparing a modulation system's output quality to ideal baseband transmission (Chapter 4).">
          SNR<sub>ref</sub> = <Frac num={<>P<sub>s</sub></>} den={<>N<sub>0</sub> W</>} />, &nbsp;&nbsp;&nbsp;
          F = <Frac num={<>SNR<sub>post</sub></>} den={<>SNR<sub>ref</sub></>} />
        </MathBlock>

        <p>
          The table below reproduces <strong>Chapter 4&rsquo;s summary equations</strong> for a zero-mean wide-sense
          stationary (WSS) message <M>m(t)</M> with power <M>P_m = E[m²(t)]</M> and bandwidth <M>W</M>:
        </p>

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[#1E293B] my-2">
          <table className="w-full min-w-[480px] text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 dark:bg-[#0D1424] text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-[#1E293B]">
                <th className="py-2 px-3 font-semibold">Modulation (Ch. 4)</th>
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
                <td className="py-2 px-3 font-serif">A<sub>c</sub>² (1 + k<sub>a</sub>² P<sub>m</sub>) / (2 N<sub>0</sub> B<sub>T</sub>)</td>
                <td className="py-2 px-3 font-serif">A<sub>c</sub>² k<sub>a</sub>² P<sub>m</sub> / (2 N<sub>0</sub> W)</td>
                <td className="py-2 px-3 font-serif">k<sub>a</sub>² P<sub>m</sub> / (1 + k<sub>a</sub>² P<sub>m</sub>)</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold text-emerald-600 dark:text-emerald-400">SSB (Ch. 3 A<sub>c</sub>/2 scaling)</td>
                <td className="py-2 px-3 font-serif">A<sub>c</sub>² P<sub>m</sub> / (4 N<sub>0</sub> W)</td>
                <td className="py-2 px-3 font-serif">A<sub>c</sub>² P<sub>m</sub> / (4 N<sub>0</sub> W)</td>
                <td className="py-2 px-3 font-serif">1</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold text-cyan-600 dark:text-cyan-400">FM (high-SNR)</td>
                <td className="py-2 px-3 font-serif">A<sub>c</sub>² / (4 N<sub>0</sub> B<sub>T</sub>)*</td>
                <td className="py-2 px-3 font-serif">3 A<sub>c</sub>² k<sub>f</sub>² P<sub>m</sub> / (2 N<sub>0</sub> W³)</td>
                <td className="py-2 px-3 font-serif">≈ (3/4) (B<sub>T</sub> / W)²</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0D1424] px-3.5 py-2.5 text-[11.5px] text-slate-600 dark:text-slate-400 space-y-1">
          <div>
            <strong>Key Assumptions Behind These Simplified Equations:</strong> (1) Zero-mean WSS message with{' '}
            <M>P_m = E[m²(t)]</M> and bandwidth <M>W</M>; (2) AWGN with <M>P_n = N_0 B</M> and ideal rectangular IF/LPF
            filters; (3) Ideal coherent carrier synchronization for DSB-SC and SSB; (4){' '}
            <strong>High-SNR (above-threshold) linear approximation</strong> for conventional AM envelope detection and
            FM discrimination.
          </div>
          <div>
            <strong>Single-Tone Special Cases:</strong> For a single-tone cosine (<M>P_m = A_m² / 2</M>,{' '}
            <M>μ = k_a A_m</M>, <M>β = k_f A_m / f_m</M>): conventional AM reduces to{' '}
            <M>F = μ² / (2 + μ²) ≤ 1/3</M>; general FM gives <M>F = 3 k_f² P_m / W²</M>, which yields Chapter 4&rsquo;s
            wideband estimate <M>F ≈ (3/4)(B_T / W)²</M> when approximating <M>B_T ≈ 2Δf</M> and{' '}
            <M>k_f² P_m ≈ Δf²</M>, or <M>F = (3/2) β²</M> for a single-tone cosine with <M>W = f_m</M>.
          </div>
          <div>
            <strong>*Lecture Slide Verification Note:</strong> Chapter 4 Slide 34 prints FM{' '}
            <M>SNR_pre = A_c² / (4 N_0 B_T)</M>. Note that combining Chapter 4 Slide 28 (<M>SNR_pre = P_s / (N_0 B_T)</M>)
            with Chapter 3&rsquo;s constant-envelope FM power <M>P_s = A_c² / 2</M> yields{' '}
            <M>A_c² / (2 N_0 B_T)</M> (a factor-of-2 difference on the slide). We display the lecture expression
            faithfully while flagging this derivation note.
          </div>
        </div>

        <SimulatorBridge title="Theory vs. What This Simulator Computes Directly">
          The simulator directly measures <strong>channel RX SNR</strong>, <strong>Post-Detection Output SNR</strong>{' '}
          (comparing <span className="font-mono">recoveredMessage</span> against clean <span className="font-mono">m(t)</span>),
          and <strong>NRMSE (%)</strong>. It does <strong>not</strong> explicitly synthesize a separate ideal baseband
          reference channel or display <M>F = SNR_post / SNR_ref</M>; treat Figure of Merit <M>F</M> as the Chapter 4
          analytical lens that explains <em>why</em> the simulator&rsquo;s FM Output SNR surpasses AM at high SNR.
        </SimulatorBridge>
      </StageSection>

      {/* STAGE 21 */}
      <StageSection id="stage-21" stageNum={21} title="FM Noise Performance and the Threshold Effect">
        <p>
          <strong>What Chapter 4 Establishes:</strong> Chapter 4&rsquo;s SNR comparison shows that FM noise performance
          improves dramatically as transmission bandwidth <M>B_T</M> increases (<M>F ≈ (3/4)(B_T/W)²</M> above
          threshold), while cautioning that FM requires a frequency discriminator and exhibits a{' '}
          <strong>threshold</strong> below which demodulated performance deteriorates suddenly and severely.
        </p>
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 pt-1">
          Additional Explanation (Beyond Lecture Slides): Physical Mechanism of FM Gain &amp; Threshold
        </p>
        <ol className="list-decimal pl-5 space-y-1.5">
          <li>
            <strong>Above Threshold (High Carrier-to-Noise Ratio):</strong> The carrier vector is much larger than the
            noise vector. The amplitude limiter strips away the in-phase (amplitude) noise component, leaving only small
            phase perturbations. When the discriminator differentiates phase (<M>d/dt</M>), noise power acquires a{' '}
            <em>parabolic</em> spectrum (<M>∝ f²</M>) that pushes most noise energy to higher frequencies—outside the
            baseband audio filter <M>[0, W]</M>—yielding strong FM processing gain (<M>∝ β²</M>).
          </li>
          <li>
            <strong>Near &amp; Below Threshold (Low Carrier-to-Noise Ratio):</strong> As the carrier shrinks toward the
            noise level, random noise vectors occasionally loop completely around the origin in the complex plane,
            forcing sudden <M>±2π</M> phase jumps. Differentiating a <M>2π</M> step produces a sharp, broadband{' '}
            <strong>impulse (&ldquo;click noise&rdquo;)</strong> that punches straight through the audio LPF.
          </li>
          <li>
            <strong>Why High-SNR Formulas Fail Below Threshold:</strong> The high-SNR FM gain equation assumes
            small-angle linearization (<M>tan⁻¹(n/A_c) ≈ n/A_c</M>). Once noise impulses trigger <M>2π</M> phase slips,
            linearization breaks down and FM Output SNR drops steeply—often falling <em>below</em> AM at the same weak
            signal strength.
          </li>
        </ol>

        <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-300">
          <strong>Important Scientific Caution <em>(additional engineering note)</em>:</strong> Textbooks frequently cite{' '}
          <strong>~10 dB</strong> carrier-to-noise ratio (CNR) at the discriminator input as an{' '}
          <em>illustrative rule-of-thumb</em> for FM threshold (not stated as a fixed number in Chapter 4 slides). FM
          threshold is <strong>not a universal fixed constant</strong>—its exact onset depends on the IF filter
          bandwidth, modulation index <M>β</M>, channel noise model, and demodulator architecture (discriminator vs.
          PLL). Always judge actual threshold degradation from the simulator&rsquo;s measured 21-point Output SNR and
          NRMSE sweep curves rather than assuming a hard 10 dB cliff.
        </div>

        <KnowledgeCheck
          question="If a receiver widens its IF bandpass filter from B = 10 kHz to B = 20 kHz in an AWGN channel (same N0), what happens to pre-detection noise power?"
          options={[
            'Noise power is cut in half because the noise spreads out',
            'Noise power stays unchanged because white noise has constant PSD',
            'Noise power doubles (Pn = N0 B), lowering pre-detection SNR by 3 dB',
            'Noise power increases by a factor of 4',
          ]}
          correctIndex={2}
          explanation="Under both Chapter 4 PSD conventions (two-sided N0/2 over ±B or one-sided N0 over B), filtered noise power is Pn = N0 B. Doubling B doubles noise power and reduces SNR_pre by 10 log10(2) ≈ 3 dB."
        />
      </StageSection>
    </div>
  );
}
