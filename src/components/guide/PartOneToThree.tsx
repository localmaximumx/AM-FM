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
  AMConditionsDiagram,
  AMFamilySpectraDiagram,
  AMSpectrumDiagram,
  CarrierTimescaleDiagram,
  CommChainDiagram,
  EnvelopeDetectorDiagram,
  MessageTimeFreqDiagram,
} from './GuideDiagrams';

export function PartOneToThree() {
  return (
    <div className="space-y-2">
      {/* ================================================================= */}
      {/* PART I — UNDERSTANDING THE COMMUNICATION SYSTEM                   */}
      {/* ================================================================= */}
      <PartBanner
        id="part-1"
        partNumber="PART I"
        title="Understanding the Communication System"
        subtitle="First-principles foundations: why modulation exists, how signals move from baseband to passband, and how message signals are characterized."
      />

      {/* STAGE 1 */}
      <StageSection id="stage-1" stageNum={1} title="What Is an Analog Communication System?">
        <p>
          In electrical engineering, <strong>communication</strong> is the reliable transfer of information from a
          source at one location to a destination at another across a physical medium (air, cable, or optical fiber).
          In an <strong>analog communication system</strong>, the information is represented by a continuous-time
          waveform whose amplitude varies smoothly over time—such as a microphone voltage produced by human speech or
          music.
        </p>

        <CommChainDiagram />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 my-2">
          {[
            { name: '1. Information Source', desc: 'Originates the raw physical phenomenon (speech, music, telemetry) before electrical conversion.' },
            { name: '2. Message Signal m(t)', desc: 'Low-frequency baseband electrical signal produced by a transducer (e.g., microphone).' },
            { name: '3. Transmitter & Modulator', desc: 'Imprints m(t) onto a high-frequency carrier c(t) and amplifies it for radiation or transmission.' },
            { name: '4. Communication Channel', desc: 'Physical propagation path that attenuates the signal and adds thermal/environmental noise w(t).' },
            { name: '5. Receiver & Demodulator', desc: 'Filters out-of-band interference, recovers the original baseband shape m̂(t), and removes carrier artifacts.' },
            { name: '6. Destination', desc: 'Final user or transducer (loudspeaker, recorder, analyzer) evaluating audio fidelity and intelligibility.' },
          ].map((item) => (
            <div
              key={item.name}
              className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#101726] p-3"
            >
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">{item.name}</div>
              <p className="text-[12px] text-slate-600 dark:text-slate-400 mt-1 leading-snug">{item.desc}</p>
            </div>
          ))}
        </div>

        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 pt-1">
          Why Cannot We Transmit Baseband Audio Directly? (Chapter 3 Constraints)
        </h4>
        <p>
          Chapter 3 identifies three fundamental constraints that prevent direct transmission of a raw baseband audio
          signal without modulation:
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>Efficient Radiation (Practical Antenna Size):</strong> Efficient wireless radiation requires an
            antenna length on the order of a quarter-wavelength (<M>l ≈ λ / 4 = c / (4 f_c)</M>, where{' '}
            <M>c ≈ 3 × 10⁸ m/s</M>). For a <M>1 kHz</M> baseband signal (lecture example), <M>λ / 4 = 75 km</M>; for our
            simulator&rsquo;s <M>4 kHz</M> tone, <M>λ / 4 = 18.75 km</M>. Shifting the signal to a <M>100 MHz</M> carrier
            reduces <M>λ / 4</M> to a practical <M>75 cm</M> whip antenna.
          </li>
          <li>
            <strong>Channel Compatibility:</strong> Physical wired and wireless channels are bandlimited and often block
            low frequencies near DC. Modulation shifts the message spectrum <M>M(f)</M> around a carrier frequency{' '}
            <M>f_c</M> that matches the channel&rsquo;s usable passband.
          </li>
          <li>
            <strong>Multiplexing (Frequency-Division Multiplexing, FDM):</strong> If every transmitter operated in the
            same baseband band, signals would overlap and interfere destructively. Assigning each station a distinct
            carrier frequency <M>f_c</M> separates users into non-overlapping passband channels.
          </li>
        </ul>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          <em>Additional preview (Chapter 3, angle modulation):</em> Wideband FM also deliberately expands transmission
          bandwidth to trade RF spectrum for stronger immunity against additive channel noise.
        </p>

        <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0D1424] p-3 text-xs space-y-1">
          <div>
            <strong>Baseband signal:</strong> Signal energy is concentrated near <M>0 Hz</M> up to bandwidth <M>W</M>{' '}
            (e.g., <M>m(t)</M>).
          </div>
          <div>
            <strong>Carrier signal:</strong> Pure high-frequency sinusoid <M>c(t)</M> at frequency <M>f_c ≫ W</M> that
            carries no information by itself.
          </div>
          <div>
            <strong>Modulated (passband) signal:</strong> Composite RF waveform <M>s(t)</M> whose spectral energy is
            centered around <M>f_c</M> across a transmission bandwidth <M>B_T</M>.
          </div>
          <div>
            <strong>Ordinary vs. Angular Frequency:</strong> Throughout this guide, ordinary frequency <M>f</M> is
            measured in <strong>Hertz (Hz)</strong>, while angular frequency <M>ω = 2πf</M> is measured in{' '}
            <strong>radians per second (rad/s)</strong>.
          </div>
        </div>
      </StageSection>

      {/* STAGE 2 */}
      <StageSection id="stage-2" stageNum={2} title="Understanding the Message Signal m(t)">
        <p>
          The message signal <M>m(t)</M> is the baseband waveform that carries the information we want to transmit. In
          communication theory and laboratory testing, we frequently analyze a <strong>single-tone cosine</strong>{' '}
          because linear spectral properties and modulation indices can be computed analytically in closed form:
        </p>

        <MathBlock
          label="2.1"
          caption="Standard single-tone baseband test message. Ordinary frequency fm is in Hz; angular frequency is ωm = 2π fm rad/s."
        >
          m(t) = A<sub>m</sub> cos(2π f<sub>m</sub> t)
        </MathBlock>

        <SymbolList
          items={[
            { symbol: 'm(t)', meaning: 'Instantaneous baseband message voltage', unit: 'V' },
            { symbol: <>A<sub>m</sub></>, meaning: 'Peak amplitude of a single-tone message', unit: 'V' },
            { symbol: <>f<sub>m</sub></>, meaning: 'Message frequency (cycles per second)', unit: 'Hz' },
            { symbol: <>W (B<sub>m</sub>)</>, meaning: 'Message bandwidth (highest significant frequency; Ch. 3 equates Bm = W)', unit: 'Hz' },
            { symbol: <>m<sub>p</sub></>, meaning: 'Peak absolute value max |m(t)|', unit: 'V' },
            { symbol: <>P<sub>m</sub></>, meaning: 'Average normalized power (1 Ω load): E[m²(t)] (time average ⟨m²(t)⟩)', unit: 'W or V²' },
          ]}
        />

        <MessageTimeFreqDiagram />

        <p>
          <strong>Frequency vs. Bandwidth:</strong> A single pure tone at <M>f_m = 4 kHz</M> has only one positive
          frequency component, so its bandwidth is <M>W = f_m = 4 kHz</M> and its period is{' '}
          <M>T_m = 1 / 4000 = 0.25 ms</M>. Real speech, music, or non-sinusoidal periodic waves (square, triangle,
          sawtooth) are <strong>multi-tone signals</strong> composed of many frequencies simultaneously; their{' '}
          <strong>bandwidth <M>W</M></strong> is the highest significant frequency component contained in <M>m(t)</M>.
          Because every modulation scheme maps the baseband span <M>[0, W]</M> into passband sidebands,{' '}
          <M>W</M> directly governs how much RF transmission bandwidth <M>B_T</M> the transmitter consumes.
        </p>

        <WorkedExample title="Single-Tone Message Power & Period (Simulator Default)">
          For the simulator default <M>A_m = 1.0 V</M> and <M>f_m = 4 kHz</M>, the period is{' '}
          <span className="font-mono">Tm = 1 / 4000 s = 0.25 ms</span> (so a <span className="font-mono">1.2 ms</span>{' '}
          oscilloscope window shows <span className="font-mono">4.8</span> complete cycles). The average power of a
          sinusoid across a <span className="font-mono">1 Ω</span> reference load is{' '}
          <span className="font-mono">Pm = Am² / 2 = 0.50 W</span>, and its peak is{' '}
          <span className="font-mono">mp = Am = 1.0 V</span>.
        </WorkedExample>

        <SimulatorBridge title="Inside This Simulator: Discrete-Time Signal Generation (signalGenerator.ts)">
          The simulator evaluates <M>m(t)</M> on a uniform discrete-time grid{' '}
          <span className="font-mono">t[n] = n / fs</span> (default <span className="font-mono">fs = 1 MHz</span>,{' '}
          <span className="font-mono">N = 8192</span> samples, total span <span className="font-mono">8.192 ms</span>).
          It supports <strong>Sine (Cosine)</strong>, <strong>Square</strong>, <strong>Triangle</strong>, and{' '}
          <strong>Sawtooth</strong> waveforms, first normalized to <span className="font-mono">[-1, +1]</span> as{' '}
          <span className="font-mono">normalizedMessage[n]</span> and then scaled by{' '}
          <span className="font-mono">Am</span>. Note that non-sinusoidal waveforms contain harmonics above{' '}
          <span className="font-mono">fm</span>, so their true bandwidth exceeds <span className="font-mono">fm</span>.
        </SimulatorBridge>
      </StageSection>

      {/* ================================================================= */}
      {/* PART II — AMPLITUDE MODULATION (AM)                               */}
      {/* ================================================================= */}
      <PartBanner
        id="part-2"
        partNumber="PART II"
        title="Amplitude Modulation (AM)"
        subtitle="Conventional double-sideband large-carrier AM: envelope math, spectrum, power efficiency, and RC envelope detection."
      />

      {/* STAGE 3 */}
      <StageSection id="stage-3" stageNum={3} title="Understanding the Carrier Signal c(t)">
        <p>
          The unmodulated carrier is a clean, constant-amplitude, high-frequency sinusoid generated by an oscillator at
          the transmitter:
        </p>

        <MathBlock label="3.1" caption="Unmodulated RF carrier wave with constant amplitude Ac and frequency fc.">
          c(t) = A<sub>c</sub> cos(2π f<sub>c</sub> t)
        </MathBlock>

        <CarrierTimescaleDiagram />

        <p>
          Why must <M>f_c ≫ f_m</M> (and in general <M>f_c ≫ W</M>)? First, the lower sideband occupies{' '}
          <M>[f_c − W, f_c]</M>; if <M>f_c</M> were close to <M>W</M>, spectral images would fold across{' '}
          <M>0 Hz</M> and overlap. Second, in the time domain, an envelope detector needs many carrier cycles inside a
          single message cycle so the peaks tightly trace the smooth message contour. Third, an unmodulated carrier by
          itself conveys <strong>zero information</strong>—it is a predictable reference wave whose amplitude,
          frequency, or phase must be varied by <M>m(t)</M> to carry data.
        </p>

        <SimulatorBridge title="Scaled Educational Carrier Frequency">
          Real commercial AM broadcast uses <span className="font-mono">530 – 1700 kHz</span> and commercial FM uses{' '}
          <span className="font-mono">88 – 108 MHz</span>. Simulating a <span className="font-mono">100 MHz</span>{' '}
          carrier with <span className="font-mono">4 kHz</span> audio in a browser would require sampling above{' '}
          <span className="font-mono">200 MHz</span> (millions of samples per millisecond). Therefore, this simulator
          uses a <strong>scaled educational carrier</strong> of <span className="font-mono">fc = 100 kHz</span> (50–200
          kHz slider) with <span className="font-mono">fs = 1 MHz</span>, preserving <span className="font-mono">fc / fm = 25</span>{' '}
          and <span className="font-mono">10</span> samples per carrier cycle while keeping all mathematical physics
          exact.
        </SimulatorBridge>
      </StageSection>

      {/* STAGE 4 */}
      <StageSection id="stage-4" stageNum={4} title="Conventional AM Modulation (DSB-LC)">
        <p>
          In <strong>Conventional AM</strong> (also called <em>Double-Sideband Large-Carrier</em>, DSB-LC), we shift
          and scale the message so the carrier amplitude stays strictly positive, then multiply by the carrier:
        </p>

        <MathBlock
          label="4.1"
          caption="General conventional AM waveform. The constant '1' inserts a large unmodulated carrier component so a simple diode envelope detector can recover m(t)."
        >
          s<sub>AM</sub>(t) = A<sub>c</sub> [ 1 + k<sub>a</sub> m(t) ] cos(2π f<sub>c</sub> t)
        </MathBlock>

        <SymbolList
          items={[
            { symbol: <>A<sub>c</sub></>, meaning: 'Unmodulated carrier peak amplitude', unit: 'V' },
            { symbol: <>k<sub>a</sub></>, meaning: 'Amplitude sensitivity of the modulator', unit: 'V⁻¹' },
            { symbol: 'μ', meaning: 'Modulation index / modulation factor (percentage modulation): μ = ka · mp', unit: '—' },
            { symbol: <>1 + k<sub>a</sub>m(t)</>, meaning: 'Normalized instantaneous envelope factor', unit: '—' },
          ]}
        />

        <p>
          <strong>General Linear Modulation Condition (Chapter 3):</strong> For undistorted envelope recovery of any
          arbitrary message <M>m(t)</M>, the modulator must satisfy <M>|k_a m(t)| &lt; 1</M> for all <M>t</M> (so{' '}
          <M>1 + k_a m(t) &gt; 0</M> everywhere, with boundary limit <M>|k_a m(t)| ≤ 1</M>). If{' '}
          <M>|k_a m(t)| &gt; 1</M>, over-modulation occurs and coherent detection is required instead of envelope
          detection. For a single-tone cosine <M>m(t) = A_m cos(2π f_m t)</M>, substituting <M>μ = k_a A_m</M> yields
          the classic single-tone conventional AM formula:
        </p>

        <MathBlock label="4.2">
          s<sub>AM</sub>(t) = A<sub>c</sub> [ 1 + μ cos(2π f<sub>m</sub> t) ] cos(2π f<sub>c</sub> t)
        </MathBlock>

        <AMConditionsDiagram />

        <p>
          For single-tone AM, three modulation regimes govern whether simple envelope detection succeeds:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>Under-modulation (<M>0 &lt; μ &lt; 1</M>):</strong> Satisfies <M>|k_a m(t)| &lt; 1</M>; the
            envelope <M>A_c[1 + k_a m(t)]</M> stays strictly positive everywhere. Clean envelope recovery is possible,
            though more power sits in the carrier.
          </li>
          <li>
            <strong>Critical / 100% modulation (<M>μ = 1</M>):</strong> The envelope troughs just touch <M>0 V</M>{' '}
            without crossing. This achieves the highest clean power efficiency for conventional AM.
          </li>
          <li>
            <strong>Over-modulation (<M>μ &gt; 1</M>, i.e. <M>|k_a m(t)| &gt; 1</M>):</strong> The term{' '}
            <M>1 + k_a m(t)</M> becomes negative during message troughs, causing a <M>180°</M> carrier phase reversal.
            An envelope detector measures only the magnitude <M>|1 + k_a m(t)|</M>, folding negative troughs upward and
            producing severe distortion (requiring coherent detection instead).
          </li>
        </ul>

        <p>
          When <M>0 ≤ μ ≤ 1</M> for a symmetric tone, the theoretical upper-envelope extrema are{' '}
          <M>A_max = A_c(1 + μ)</M> and <M>A_min = A_c(1 − μ)</M>. Solving these two equations simultaneously allows
          measuring <M>μ</M> directly from an oscilloscope envelope trace:
        </p>

        <MathBlock
          label="4.3"
          caption="Valid for undistorted symmetric conventional AM (μ ≤ 1). In noisy or discretely sampled waveforms, sampled peaks slightly underestimate true continuous peaks unless sampling rate is high and noise is absent."
        >
          μ = <Frac num={<>A<sub>max</sub> − A<sub>min</sub></>} den={<>A<sub>max</sub> + A<sub>min</sub></>} />
        </MathBlock>

        <SimulatorBridge title="How src/simulation/am.ts Computes AM">
          In the simulator, the user directly controls <span className="font-mono">μ</span> (0.0 to 1.5). Because{' '}
          <span className="font-mono">am.ts</span> uses <span className="font-mono">normalizedMessage[n] = m(t) / Am</span>,
          the code computes <span className="font-mono">env[n] = Ac * (1 + μ * mNorm[n])</span> and{' '}
          <span className="font-mono">modulated[n] = env[n] * cos(2π fc t)</span>. This is mathematically identical to{' '}
          <M>k_a = μ / A_m</M>. In the <strong>AM vs FM Comparison</strong> page, the Hand Calculation Verification card
          explicitly separates theoretical extrema <M>A_c(1 ± μ)</M> from the numerically observed discrete-time extrema.
        </SimulatorBridge>

        <KnowledgeCheck
          question="What happens in a conventional AM envelope detector if the modulation index is raised to μ = 1.3?"
          options={[
            'The bandwidth doubles to 4fm while audio stays distortion-free',
            'The envelope crosses zero, flips carrier phase, and the diode detector folds negative troughs upward',
            'Power efficiency reaches 100% because the carrier disappears',
            'The receiver simply lowers its audio volume without changing waveform shape',
          ]}
          correctIndex={1}
          explanation="When μ > 1, 1 + μ cos(2π fm t) drops below zero. A standard envelope detector tracks |1 + μ cos(2π fm t)|, folding those negative regions positive and causing severe harmonic distortion."
        />
      </StageSection>

      {/* STAGE 5 */}
      <StageSection id="stage-5" stageNum={5} title="AM Frequency Spectrum and Bandwidth">
        <p>
          Multiplying the low-frequency message by a high-frequency carrier shifts the message spectrum up to center
          around <M>±f_c</M>. Taking the two-sided Fourier transform of the general conventional AM signal{' '}
          <M>s_AM(t) = A_c[1 + k_a m(t)] cos(2π f_c t)</M> yields Chapter 3&rsquo;s exact spectral expression:
        </p>

        <MathBlock
          label="5.1"
          caption="General two-sided Fourier transform of conventional AM (Chapter 3). For a single-tone cosine m(t) = Am cos(2π fm t), M(f) splits into impulses at ±fm, giving carrier impulses of weight Ac/2 and four side-frequency impulses of weight μAc/4 at ±(fc ± fm)."
        >
          S(f) = <Frac num={<>A<sub>c</sub></>} den="2" /> [ δ(f − f<sub>c</sub>) + δ(f + f<sub>c</sub>) ] +{' '}
          <Frac num={<>k<sub>a</sub> A<sub>c</sub></>} den="2" /> [ M(f − f<sub>c</sub>) + M(f + f<sub>c</sub>) ]
        </MathBlock>

        <p>
          In the time domain, expanding single-tone conventional AM with one trigonometric identity shows the three
          real sinusoidal components directly (whose one-sided positive-frequency amplitudes <M>A_c</M> and{' '}
          <M>μ A_c / 2</M> are twice the two-sided Fourier impulse weights <M>A_c / 2</M> and <M>μ A_c / 4</M> because
          each cosine splits equally between <M>+f</M> and <M>−f</M>):
        </p>

        <MathBlock
          label="5.2"
          caption="Single-tone conventional AM time-domain expansion into carrier at fc plus Upper Sideband (fc + fm) and Lower Sideband (fc − fm)."
        >
          s<sub>AM</sub>(t) = A<sub>c</sub> cos(2π f<sub>c</sub> t) +{' '}
          <Frac num={<>μ A<sub>c</sub></>} den="2" /> cos(2π(f<sub>c</sub> + f<sub>m</sub>)t) +{' '}
          <Frac num={<>μ A<sub>c</sub></>} den="2" /> cos(2π(f<sub>c</sub> − f<sub>m</sub>)t)
        </MathBlock>

        <ExpandableDerivation title="Show Step-by-Step Trigonometric Expansion & Two-Sided Single-Tone S(f)">
          <p>
            Start with <M>s_AM(t) = A_c[1 + μ cos(2π f_m t)] cos(2π f_c t)</M> and distribute{' '}
            <M>A_c cos(2π f_c t)</M>:
          </p>
          <p className="font-serif">
            s<sub>AM</sub>(t) = A<sub>c</sub> cos(2π f<sub>c</sub> t) + μ A<sub>c</sub> cos(2π f<sub>m</sub> t) cos(2π f<sub>c</sub> t)
          </p>
          <p>
            Apply <M>cos(A) cos(B) = ½[cos(A + B) + cos(A − B)]</M> with <M>A = 2π f_c t</M> and <M>B = 2π f_m t</M>:
          </p>
          <p className="font-serif">
            s<sub>AM</sub>(t) = A<sub>c</sub> cos(2π f<sub>c</sub> t) + (μ A<sub>c</sub> / 2) cos(2π(f<sub>c</sub> + f<sub>m</sub>)t) + (μ A<sub>c</sub> / 2) cos(2π(f<sub>c</sub> − f<sub>m</sub>)t)
          </p>
          <p>
            Applying <M>ℱ&#123;cos(2π f₀ t)&#125; = ½[δ(f − f₀) + δ(f + f₀)]</M> gives Chapter 3&rsquo;s exact
            two-sided single-tone spectrum:
          </p>
          <p className="font-serif">
            S(f) = (A<sub>c</sub>/2)[δ(f − f<sub>c</sub>) + δ(f + f<sub>c</sub>)] + (μ A<sub>c</sub>/4)[δ(f − f<sub>c</sub> − f<sub>m</sub>) + δ(f + f<sub>c</sub> + f<sub>m</sub>)] + (μ A<sub>c</sub>/4)[δ(f − f<sub>c</sub> + f<sub>m</sub>) + δ(f + f<sub>c</sub> − f<sub>m</sub>)]
          </p>
        </ExpandableDerivation>

        <AMSpectrumDiagram />

        <p>
          Notice the crucial distinction between <strong>carrier frequency</strong> and{' '}
          <strong>occupied transmission bandwidth</strong> (requiring <M>f_c &gt; W</M> to avoid spectral overlap across{' '}
          <M>0 Hz</M>):
        </p>
        <MathBlock label="5.3" caption="Transmission bandwidth of conventional AM (and DSB-SC) equals twice the baseband message bandwidth W (denoted BW_AM = 2W in Chapter 3).">
          B<sub>T</sub> = BW<sub>AM</sub> = (f<sub>c</sub> + W) − (f<sub>c</sub> − W) = 2W
        </MathBlock>
        <p>
          Even though the carrier sits at <M>f_c = 100 kHz</M>, a <M>4 kHz</M> tone occupies only{' '}
          <M>B_T = 2(4 kHz) = 8 kHz</M> (from <M>96 kHz</M> to <M>104 kHz</M>). All actual message information resides
          exclusively in the two sidebands—the carrier line at <M>f_c</M> never changes amplitude or frequency as the
          message varies.
        </p>
      </StageSection>

      {/* STAGE 6 */}
      <StageSection id="stage-6" stageNum={6} title="AM Transmitted Power and Efficiency">
        <p>
          Because the carrier, USB, and LSB sit at distinct frequencies, they are orthogonal and their average powers
          (normalized to a <M>1 Ω</M> load, where <M>P = A² / 2</M> for a sinusoid of amplitude <M>A</M>) simply add:
        </p>

        <MathBlock label="6.1" caption="Single-tone conventional AM power breakdown across a 1 Ω reference load (Chapter 3). General zero-mean message total power is Ps = (Ac²/2)(1 + ka² Pm) (Chapter 4).">
          P<sub>c</sub> = <Frac num={<>A<sub>c</sub><sup>2</sup></>} den="2" />, &nbsp;&nbsp;
          P<sub>USB</sub> = P<sub>LSB</sub> = <Frac num={<>μ<sup>2</sup> A<sub>c</sub><sup>2</sup></>} den="8" /> = <Frac num={<>μ<sup>2</sup></>} den="4" /> P<sub>c</sub>, &nbsp;&nbsp;
          P<sub>T</sub> = P<sub>c</sub> ( 1 + <Frac num={<>μ<sup>2</sup></>} den="2" /> )
        </MathBlock>

        <p>
          <strong>Power efficiency <M>η</M></strong> is the fraction of total transmitted power carried in the
          information-bearing sidebands (<M>P_SB = P_USB + P_LSB = ¼ μ² A_c² = ½ μ² P_c</M>). Chapter 3 also defines{' '}
          <strong>bandwidth efficiency</strong> <M>η_Bw = BW_m / BW_AM = W / (2W) = 50%</M> because conventional AM
          transmits two redundant mirror-image sidebands:
        </p>

        <MathBlock
          label="6.2"
          caption="Power efficiency for a general zero-mean message (left, Chapter 4) and for single-tone sinusoidal AM where Pm = Am²/2 (middle, Chapter 3), plus AM bandwidth efficiency (right, Chapter 3)."
        >
          η = <Frac num={<>k<sub>a</sub><sup>2</sup> P<sub>m</sub></>} den={<>1 + k<sub>a</sub><sup>2</sup> P<sub>m</sub></>} />
          &nbsp;&nbsp;(single-tone: <Frac num={<>μ<sup>2</sup></>} den={<>2 + μ<sup>2</sup></>} />), &nbsp;&nbsp;
          η<sub>Bw</sub> = <Frac num={<>BW<sub>m</sub></>} den={<>BW<sub>AM</sub></>} /> = 50%
        </MathBlock>

        <WorkedExample title="Numerical AM Power & Efficiency Calculation (μ = 0.5 vs. μ = 1.0)">
          With <span className="font-mono">Ac = 1.0 V</span> (<span className="font-mono">Pc = 0.500 W</span>):
          <ul className="list-disc pl-5 mt-1 space-y-0.5">
            <li>
              At simulator default <span className="font-mono">μ = 0.50</span>:{' '}
              <span className="font-mono">PT = 0.5 × (1 + 0.25/2) = 0.5625 W</span>; sideband power is only{' '}
              <span className="font-mono">0.0625 W</span>, so{' '}
              <span className="font-mono">η = 0.25 / 2.25 = 11.1%</span> (88.9% goes to the unmodulated carrier!).
            </li>
            <li>
              At <span className="font-mono">μ = 1.00</span>:{' '}
              <span className="font-mono">PT = 0.5 × 1.5 = 0.750 W</span> and{' '}
              <span className="font-mono">η = 1 / 3 = 33.3%</span>. <em>Additional context beyond single-tone Ch. 3:</em>{' '}
              this 33.3% ceiling applies to sinusoidal conventional AM at <M>μ = 1</M> (a square wave has{' '}
              <M>P_norm = 1</M> and reaches 50%—matching Ch. 3&rsquo;s comparison table range &ldquo;33–50% max&rdquo;—whereas
              typical speech with a high peak-to-average ratio averages well below 33.3%).
            </li>
          </ul>
        </WorkedExample>

        <SimulatorBridge title="General Waveform Efficiency in src/simulation/am.ts">
          Rather than hard-coding <span className="font-mono">μ² / (2 + μ²)</span>, the simulator computes the actual
          normalized message power <span className="font-mono">P_norm = mean(mNorm²)</span> and evaluates{' '}
          <span className="font-mono">η = (μ² · P_norm) / (1 + μ² · P_norm)</span>. For a sine/cosine wave where{' '}
          <span className="font-mono">P_norm = 0.5</span>, this matches <M>μ² / (2 + μ²)</M> identically; for square,
          triangle, or sawtooth waves, it automatically gives the exact physical efficiency.
        </SimulatorBridge>

        <KnowledgeCheck
          question="Why does conventional AM intentionally transmit a large carrier component even though it wastes at least 66.7% of power for a single tone?"
          options={[
            'The carrier doubles the audio bandwidth of the voice signal',
            'The carrier keeps the envelope positive so an inexpensive diode-RC envelope detector can demodulate the signal without local carrier synchronization',
            'Without the carrier, the sidebands cannot propagate through air',
            'The carrier prevents AWGN from entering the receiver',
          ]}
          correctIndex={1}
          explanation="Conventional AM trades transmitter power efficiency for ultra-simple, low-cost receivers: a single diode, resistor, and capacitor can trace the envelope with no phase-locked local oscillator."
        />
      </StageSection>

      {/* STAGE 7 */}
      <StageSection id="stage-7" stageNum={7} title="AM Demodulation — Envelope Detection">
        <p>
          In Chapter 3, the core <strong>diode-RC envelope detector</strong> consists of a half-wave rectifier diode
          followed by a parallel RC smoothing filter and DC blocker. In practical receivers and this simulator, an
          RF/IF bandpass pre-filter and optional full-wave rectifier are also included:
        </p>
        <ol className="list-decimal pl-5 space-y-1">
          <li>
            <strong>RF/IF Bandpass Filtering <em>(practical / simulator front-end)</em>:</strong> Selects the target
            station around <M>f_c</M> and rejects out-of-band noise and adjacent stations.
          </li>
          <li>
            <strong>Rectification (Diode):</strong> Passes positive carrier peaks (half-wave in Chapter 3&rsquo;s core
            circuit; full-wave is also selectable in the simulator), preventing symmetric RF cycles from averaging to
            zero.
          </li>
          <li>
            <strong>Peak Charging (Capacitor C):</strong> On each carrier peak, the diode conducts and charges capacitor{' '}
            <M>C</M> quickly up to the instantaneous envelope peak.
          </li>
          <li>
            <strong>Controlled Discharge (Resistor R):</strong> Between carrier peaks, the diode turns off and{' '}
            <M>C</M> discharges slowly through <M>R</M> with time constant <M>τ = RC</M>, bridging the gaps between RF
            cycles while following the slower message troughs.
          </li>
          <li>
            <strong>Smoothing LPF &amp; DC Blocking:</strong> Removes residual carrier ripple and strips the constant{' '}
            <M>A_c</M> DC offset to leave the recovered zero-mean message <M>m̂(t)</M>.
          </li>
        </ol>

        <MathBlock
          label="7.1"
          caption="Chapter 3 writes the RC time-constant design condition in angular frequency (left, ω = 2πf); the equivalent period form (right) expresses the same order-of-magnitude separation between carrier oscillation and message variation."
        >
          <Frac num="1" den={<>ω<sub>c</sub></>} /> ≪ RC ≪ <Frac num="1" den={<>ω<sub>m</sub></>} />
          &nbsp;&nbsp;(period form: <Frac num="1" den={<>f<sub>c</sub></>} /> ≪ τ = RC ≪ <Frac num="1" den={<>f<sub>m</sub></>} />)
        </MathBlock>

        <EnvelopeDetectorDiagram />

        <p>
          <em>Additional practical/simulator detail:</em> At the simulator defaults (<M>f_c = 100 kHz</M>,{' '}
          <M>f_m = 4 kHz</M>), one carrier period is <M>10 μs</M> (<M>1/ω_c ≈ 1.59 μs</M>) and one message period is{' '}
          <M>250 μs</M> (<M>1/ω_m ≈ 39.8 μs</M>). Choosing <M>τ = 25 μs</M> sits comfortably in the design window.
          Decreasing <M>τ</M> toward <M>5 μs</M> introduces high-frequency carrier ripple; raising <M>τ</M> toward{' '}
          <M>100 μs</M> causes <strong>diagonal clipping</strong> where the capacitor voltage cannot fall fast enough to
          track steep downward slopes of the message envelope.
        </p>

        <SimulatorBridge title="Discrete-Time Envelope Detector in src/simulation/demodulation.ts">
          This simulator does <strong>not</strong> run a SPICE diode-circuit simulation. Instead, for DSB-LC it
          implements a faithful discrete-time numerical model: (1) a zero-phase FFT-domain IF bandpass filter with
          raised-cosine edges, (2) ideal half-wave (<span className="font-mono">max(0, x)</span>) or full-wave (
          <span className="font-mono">|x|</span>) rectification, (3) an explicit sample-by-sample RC peak-hold
          recurrence <span className="font-mono">vc[n] = rect[n] &gt;= vc ? rect[n] : vc * exp(-dt / τ)</span>, (4) a
          zero-phase smoothing low-pass filter, and (5) steady-state DC removal and gain/lag compensation for the RC
          sawtooth droop.
        </SimulatorBridge>
      </StageSection>

      {/* ================================================================= */}
      {/* PART III — OTHER AM-FAMILY SCHEMES (CHAPTER 3 THEORY)             */}
      {/* ================================================================= */}
      <PartBanner
        id="part-3"
        partNumber="PART III"
        title="Other AM-Family Schemes (Chapter 3 Theory)"
        subtitle="Theoretical extensions of linear modulation—DSB-SC, SSB, and VSB—explaining why engineers trade receiver simplicity for power and spectrum efficiency."
      />

      <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 px-4 py-2.5 text-xs text-slate-700 dark:text-slate-300 my-2">
        <strong>Scope Note:</strong> This simulator implements <strong>Conventional AM (DSB-LC)</strong>,{' '}
        <strong>DSB-SC</strong> (via the AM Carrier Scheme toggle), and <strong>FM</strong>. Single-Sideband (SSB) and
        Vestigial-Sideband (VSB) are covered below as core Chapter 3 theoretical benchmarks so you understand the full
        analog modulation landscape; they are not separate runnable simulator modes.
      </div>

      {/* STAGE 8 */}
      <StageSection id="stage-8" stageNum={8} title="Double-Sideband Suppressed-Carrier (DSB-SC)">
        <p>
          Because the carrier in conventional AM carries no information, we can eliminate the constant &ldquo;1&rdquo;
          term and multiply the message directly by the carrier:
        </p>

        <MathBlock label="8.1" caption="DSB-SC suppresses the unmodulated carrier completely. Average transmitted power is Ps = (Ac²/2) Pm, placing 100% of power in the two sidebands.">
          s<sub>DSB-SC</sub>(t) = A<sub>c</sub> m(t) cos(2π f<sub>c</sub> t), &nbsp;&nbsp;&nbsp;
          P<sub>s</sub> = <Frac num={<>A<sub>c</sub><sup>2</sup></>} den="2" /> P<sub>m</sub>
        </MathBlock>

        <p>
          <strong>What changes?</strong> Every watt of transmitted power now lives in the USB and LSB (100% power
          efficiency), while the occupied transmission bandwidth remains <M>B_T = 2W</M>. However, whenever{' '}
          <M>m(t)</M> crosses zero, the modulated waveform undergoes a <M>180°</M> phase reversal—identical to severe
          overmodulation. Consequently, a diode <strong>envelope detector completely fails</strong> (it recovers{' '}
          <M>|m(t)|</M> instead of <M>m(t)</M>).
        </p>
        <p>
          <strong>Coherent (Synchronous) Demodulation:</strong> Recovering <M>m(t)</M> requires multiplying the received
          signal by a locally generated carrier <M>A_c&prime; cos(2π f_c t + φ)</M> synchronized in frequency and phase,
          followed by a baseband low-pass filter (Chapter 3):
        </p>
        <MathBlock label="8.2" caption="Exact Chapter 3 coherent detector output. Output is maximized when φ = 0 and vanishes completely at φ = ±π/2 (quadrature null).">
          v<sub>o</sub>(t) = LPF&#123; A<sub>c</sub> m(t) cos(2π f<sub>c</sub> t) · A<sub>c</sub>&prime; cos(2π f<sub>c</sub> t + φ) &#125; = <Frac num="1" den="2" /> A<sub>c</sub> A<sub>c</sub>&prime; cos(φ) m(t)
        </MathBlock>
        <p>
          <strong>Carrier Synchronization — The Costas Loop (Chapter 3):</strong> Because DSB-SC transmits no carrier
          component, practical receivers recover carrier phase using a <strong>Costas Loop</strong>, which runs an
          in-phase (I-channel, cosine) and quadrature (Q-channel, sine) coherent detector in parallel. Multiplying the
          I and Q low-pass outputs creates a phase-error voltage proportional to <M>sin(2φ)</M> that drives a
          Voltage-Controlled Oscillator (VCO) in negative feedback until <M>φ → 0</M>.
        </p>

        <SimulatorBridge title="DSB-SC in This Simulator">
          Switching <strong>AM Carrier Scheme</strong> to <strong>DSB-SC</strong> in Simulation Lab runs{' '}
          <span className="font-mono">Ac * mNorm[n] * cos(2π fc t)</span> and switches the AM receiver from the RC
          envelope detector to an <strong>ideal coherent product detector</strong> multiplying by{' '}
          <span className="font-mono">2 cos(2π fc t)</span> (corresponding to <M>A_c&prime; = 2</M> and ideal{' '}
          <M>φ = 0</M> synchronization, then normalizing by <M>A_c</M>) followed by a zero-phase baseband LPF.
        </SimulatorBridge>
      </StageSection>

      {/* STAGE 9 */}
      <StageSection id="stage-9" stageNum={9} title="Single-Sideband Modulation (SSB)">
        <p>
          In both conventional AM and DSB-SC, the Upper Sideband (<M>[f_c, f_c + W]</M>) and Lower Sideband (
          <M>[f_c − W, f_c]</M>) are exact mirror images of one another—transmitting both is spectrally redundant.{' '}
          <strong>Single-Sideband (SSB)</strong> suppresses the carrier <em>and</em> removes one entire sideband,
          transmitting only USB or only LSB. Chapter 3 writes the canonical time-domain SSB waveform using the{' '}
          <strong>Hilbert transform</strong> <M>m̂(t)</M> (a wideband <M>−90°</M> phase shifter):
        </p>

        <MathBlock
          label="9.1"
          caption="Canonical Chapter 3 SSB waveform: use minus (−) for Upper Sideband (USB) and plus (+) for Lower Sideband (LSB). Average transmitted power is Ps = Ac² Pm / 4."
        >
          s<sub>SSB</sub>(t) = <Frac num={<>A<sub>c</sub></>} den="2" /> m(t) cos(2π f<sub>c</sub> t) ∓{' '}
          <Frac num={<>A<sub>c</sub></>} den="2" /> m̂(t) sin(2π f<sub>c</sub> t), &nbsp;&nbsp;
          m̂(t) = <Frac num="1" den="π" /> <Integral lower="−∞" upper="∞" /> <Frac num="m(τ)" den="t − τ" /> dτ
        </MathBlock>

        <AMFamilySpectraDiagram />

        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>Minimum Transmission Bandwidth:</strong> <M>B_T = W</M>—half the bandwidth of AM or DSB-SC,
            allowing twice as many voice channels in the same RF spectrum.
          </li>
          <li>
            <strong>Power Efficiency:</strong> 100% of radiated power carries unique message information (with{' '}
            <M>P_s = A_c² P_m / 4</M> under the <M>A_c / 2</M> amplitude scaling above, matching Chapter 4&rsquo;s SNR
            table).
          </li>
          <li>
            <strong>Two Chapter 3 Generation Methods:</strong> (1) <strong>Frequency Discrimination Method</strong>—pass
            a DSB-SC signal through an ultra-sharp sideband bandpass filter (feasible when <M>m(t)</M> has an energy gap
            near <M>0 Hz</M>, such as <M>300 Hz – 3.4 kHz</M> voice); (2) <strong>Phase Discrimination Method</strong>—implement
            Eq. 9.1 directly with two product modulators and a wideband <M>90°</M> Hilbert phase-shift network.
            Demodulation requires coherent carrier synchronization, just like DSB-SC.
          </li>
        </ul>
      </StageSection>

      {/* STAGE 10 */}
      <StageSection id="stage-10" stageNum={10} title="Vestigial-Sideband Modulation (VSB)">
        <p>
          What if a signal—such as analog television video or high-speed baseband data—contains critical energy all the
          way down to DC (<M>0 Hz</M>)? Attempting to slice off one sideband sharply at <M>f_c</M> for pure SSB is
          physically impossible without distorting low-frequency components.
        </p>
        <p>
          <strong>Vestigial-Sideband (VSB)</strong> solves this by passing one complete sideband plus a small, smoothly
          tapered <strong>vestige</strong> (width <M>f_v ≪ W</M>) of the opposite sideband. In Chapter 3, distortionless
          coherent recovery requires the sideband-shaping filter <M>H(f)</M> to satisfy complementary odd symmetry
          around <M>f_c</M>:
        </p>
        <MathBlock
          label="10.1"
          caption="Chapter 3 VSB sideband-shaping condition (left) and transmission bandwidth (right; typically ~1.25 BWm — e.g., analog TV video uses 4.2 MHz + 0.75 MHz vestige)."
        >
          H(f + f<sub>c</sub>) + H(f − f<sub>c</sub>) = 1 &nbsp;(|f| ≤ W), &nbsp;&nbsp;&nbsp;
          B<sub>T</sub> = W + f<sub>v</sub> ≈ 1.25 W
        </MathBlock>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          <em>Chapter 4 Scope Note:</em> Chapter 4&rsquo;s SNR summary table compares DSB-SC, Conventional AM, SSB, and
          FM and omits VSB. <em>Additional explanation:</em> VSB has no single universal closed-form output-SNR formula
          because its noise power depends on the specific vestigial filter roll-off and whether a carrier pilot is
          reinserted.
        </p>
      </StageSection>

      {/* STAGE 11 */}
      <StageSection id="stage-11" stageNum={11} title="Comparing AM-Family Modulation Schemes">
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[#1E293B]">
          <table className="w-full min-w-[640px] text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 dark:bg-[#0D1424] text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-[#1E293B]">
                <th className="py-2.5 px-3 font-semibold">Scheme</th>
                <th className="py-2.5 px-3 font-semibold">Carrier?</th>
                <th className="py-2.5 px-3 font-semibold">Sidebands</th>
                <th className="py-2.5 px-3 font-semibold">Bandwidth B<sub>T</sub></th>
                <th className="py-2.5 px-3 font-semibold">Power Efficiency</th>
                <th className="py-2.5 px-3 font-semibold">Demodulation</th>
                <th className="py-2.5 px-3 font-semibold">Typical Use / Trade-off</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 dark:divide-[#1B2436] bg-white dark:bg-[#101726]">
              <tr>
                <td className="py-2.5 px-3 font-semibold text-blue-600 dark:text-blue-400">Conventional AM (DSB-LC)</td>
                <td className="py-2.5 px-3">Yes (large)</td>
                <td className="py-2.5 px-3">Both (USB + LSB)</td>
                <td className="py-2.5 px-3 font-mono">2W</td>
                <td className="py-2.5 px-3">Low (≤ 33.3% single-tone)</td>
                <td className="py-2.5 px-3">Envelope detector (simple)</td>
                <td className="py-2.5 px-3">AM broadcasting — ultra-cheap receivers</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold text-amber-600 dark:text-amber-400">DSB-SC</td>
                <td className="py-2.5 px-3">Suppressed</td>
                <td className="py-2.5 px-3">Both (USB + LSB)</td>
                <td className="py-2.5 px-3 font-mono">2W</td>
                <td className="py-2.5 px-3">High (100% in sidebands)</td>
                <td className="py-2.5 px-3">Coherent (sync LO needed)</td>
                <td className="py-2.5 px-3">Point-to-point / stereo subcarrier</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold text-emerald-600 dark:text-emerald-400">SSB</td>
                <td className="py-2.5 px-3">Suppressed</td>
                <td className="py-2.5 px-3">One (USB or LSB)</td>
                <td className="py-2.5 px-3 font-mono">W</td>
                <td className="py-2.5 px-3">Highest (no redundancy)</td>
                <td className="py-2.5 px-3">Coherent (complex Tx/Rx)</td>
                <td className="py-2.5 px-3">HF long-range voice, aviation, maritime</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold text-purple-600 dark:text-purple-400">VSB</td>
                <td className="py-2.5 px-3">Suppressed or pilot</td>
                <td className="py-2.5 px-3">One full + vestige</td>
                <td className="py-2.5 px-3 font-mono">W + f<sub>v</sub></td>
                <td className="py-2.5 px-3">High (near SSB)</td>
                <td className="py-2.5 px-3">Coherent (or env. w/ pilot)</td>
                <td className="py-2.5 px-3">Analog TV video (strong DC/low-freq)</td>
              </tr>
            </tbody>
          </table>
        </div>

        <KnowledgeCheck
          question="Why does DSB-SC require coherent demodulation while SSB cuts transmission bandwidth in half compared to DSB-SC?"
          options={[
            'DSB-SC shifts carrier frequency randomly; SSB compresses audio speed by 2x',
            'DSB-SC crosses zero causing 180° phase flips that break envelope detection; SSB eliminates one redundant mirror-image sideband to reduce BT from 2W to W',
            'DSB-SC has no sidebands; SSB transmits only the carrier',
            'Both schemes actually use the exact same envelope detector and bandwidth',
          ]}
          correctIndex={1}
          explanation="Suppressing the carrier means the waveform flips phase every time m(t) changes sign, requiring a phase-synchronized local oscillator. Because USB and LSB carry identical information, removing one sideband halves BT from 2W to W."
        />
      </StageSection>
    </div>
  );
}
