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
  AMConditionsDiagram,
  AMFamilySpectraDiagram,
  AMGenerationDiagram,
  AMSpectrumDiagram,
  BasebandPassbandDiagram,
  CommChainDiagram,
  DSBSCCoherentDiagram,
  EnvelopeDetectorDiagram,
  MessageCarrierDiagram,
} from './GuideDiagrams';
import { AMIndexExplorer } from './GuideInteractives';

export function PartOneContent() {
  return (
    <div className="space-y-1">
      <PartBanner
        id="part-1"
        partNumber="PART I · STAGES 1 – 3"
        title="Foundations of Analog Communication"
        subtitle="Why analog communication systems exist, how signals are described in time and frequency, and why high-frequency carriers are essential for practical transmission."
      />

      {/* STAGE 1 */}
      <StageSection
        id="stage-1"
        stageNum={1}
        title="What Is an Analog Communication System?"
        objective="Trace how an electrical message moves through a transmitter, noisy channel, and receiver, and explain why modulation is required."
        provenance={['ch3']}
      >
        <IntuitionBox>
          Think of communication as shipping a fragile package (your voice or music) across a long, bumpy road (the
          air or a cable). You cannot simply throw the raw voice voltage across kilometers of air—it would vanish or
          collide with everyone else&rsquo;s voice. Modulation loads that message onto a sturdy high-frequency
          &ldquo;vehicle&rdquo; (the carrier wave), sends it across the channel, and unloads it cleanly at the receiver.
        </IntuitionBox>

        <p>
          In electrical engineering, a <strong>communication system</strong> reliably transfers information from a
          source at one location to a destination at another across a physical medium. In an{' '}
          <strong>analog communication system</strong>, the information is represented by a continuous-time electrical
          waveform whose voltage varies smoothly in direct proportion to the physical source (such as acoustic air
          pressure hitting a microphone diaphragm).
        </p>

        <CommChainDiagram />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 my-2">
          {[
            { name: '1. Information Source', desc: 'Produces the raw physical message (human speech, music, sensor reading) before electrical conversion.' },
            { name: '2. Message Signal m(t)', desc: 'Low-frequency baseband voltage created by an input transducer (e.g., microphone) carrying the information.' },
            { name: '3. Transmitter & Modulator', desc: 'Imprints m(t) onto a high-frequency carrier c(t) via AM or FM and amplifies it for the physical channel.' },
            { name: '4. Communication Channel', desc: 'Propagation medium (free space, coax, twisted pair) that attenuates power and adds noise and interference.' },
            { name: '5. Receiver & Demodulator', desc: 'Selects the target frequency band, rejects out-of-band noise, and extracts the baseband message m̂(t).' },
            { name: '6. Destination', desc: 'Final user or output transducer (loudspeaker, headphones, waveform analyzer) judging audio fidelity.' },
          ].map((item) => (
            <div
              key={item.name}
              className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#101726] p-3"
            >
              <div className="text-[13.5px] font-semibold text-slate-900 dark:text-slate-100">{item.name}</div>
              <p className="text-[13px] text-slate-600 dark:text-slate-400 mt-1 leading-snug">{item.desc}</p>
            </div>
          ))}
        </div>

        <p>
          <strong>Why Modulation Is Indispensable (Chapter 3):</strong> Modulation—systematically varying the
          amplitude, frequency, or phase of a high-frequency carrier according to <M>m(t)</M>—solves three physical
          barriers: (1) <strong>practical antenna sizes</strong> (shorter wavelengths at higher carrier frequencies),
          (2) <strong>channel compatibility</strong> (matching the signal to bands the medium actually propagates), and
          (3) <strong>Frequency-Division Multiplexing (FDM)</strong>, allowing dozens of radio stations to share the air
          simultaneously at separate carrier frequencies <M>f_c</M> without colliding.
        </p>

        <SimulatorBridge>
          The six-panel pipeline inside <strong>Simulation Lab</strong> mirrors this exact chain from top to bottom:
          Group A displays <M>m(t)</M> and <M>c(t)</M>, Group B displays modulated <M>s(t)</M> and noisy channel output{' '}
          <M>r(t)</M>, Group C overlays recovered <M>m̂(t)</M> against original <M>m(t)</M>, and Panel 6 shows the real
          FFT spectrum <M>|S(f)|</M>.
        </SimulatorBridge>
      </StageSection>

      {/* STAGE 2 */}
      <StageSection
        id="stage-2"
        stageNum={2}
        title="Understanding Signals: Time, Frequency, Baseband, and Passband"
        objective="Interpret amplitude, frequency, period, phase, and angular frequency in x(t) = A cos(2πft + φ), and distinguish baseband from passband spectra."
        provenance={['ch3', 'additional']}
      >
        <p>
          Before modulating any signal, we need a precise mathematical language for waveforms. A{' '}
          <strong>continuous-time signal</strong> <M>x(t)</M> assigns a real voltage value to every instant of time{' '}
          <M>t</M>. The fundamental building block of analog communication theory is the{' '}
          <strong>sinusoidal signal</strong>, because Fourier analysis proves that any realistic periodic or
          bandlimited speech waveform can be decomposed into a sum of sinusoids at different frequencies.
        </p>

        <MathBlock
          label="2.1"
          caption="General continuous-time sinusoid. Changing A stretches height; changing f changes cycle density; changing φ shifts the wave horizontally in time."
        >
          x(t) = A cos(2π f t + φ) = A cos(ω t + φ), &nbsp;&nbsp;&nbsp; T = <Frac num="1" den="f" />, &nbsp;&nbsp;&nbsp; ω = 2π f
        </MathBlock>

        <SymbolList
          items={[
            { symbol: 'A', meaning: 'Peak amplitude (maximum excursion from 0 V)', unit: 'V' },
            { symbol: 'f', meaning: 'Ordinary frequency (complete cycles per second)', unit: 'Hz' },
            { symbol: 'T', meaning: 'Period (duration of one full cycle: T = 1/f)', unit: 's' },
            { symbol: 'ω', meaning: 'Angular frequency (radians swept per second: 2πf)', unit: 'rad/s' },
            { symbol: 'φ', meaning: 'Initial phase angle at t = 0 (horizontal shift)', unit: 'rad' },
            { symbol: 'W (Bm)', meaning: 'Baseband message bandwidth (highest significant frequency)', unit: 'Hz' },
          ]}
        />

        <BasebandPassbandDiagram />

        <p>
          <strong>Time Domain vs. Frequency Domain:</strong> A <em>time-domain</em> oscilloscope plot shows how voltage
          changes instant by instant, revealing amplitude swings, clipping, and noise spikes. A{' '}
          <em>frequency-domain</em> spectrum <M>|X(f)|</M> (computed via the Fourier transform or FFT) reveals{' '}
          <em>which frequencies</em> combine to create that waveform and how wide a slice of radio spectrum it occupies.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[13.5px]">
          <div className="rounded-lg border border-amber-500/25 bg-amber-500/5 p-3">
            <div className="font-semibold text-amber-700 dark:text-amber-300">Baseband Signal</div>
            <p className="text-slate-700 dark:text-slate-300 mt-1 leading-snug">
              Spectral energy sits near <M>0 Hz</M> from DC up to a maximum frequency <M>W</M> (e.g., <M>3–5 kHz</M>{' '}
              speech or our <M>4 kHz</M> test tone).
            </p>
          </div>
          <div className="rounded-lg border border-blue-500/25 bg-blue-500/5 p-3">
            <div className="font-semibold text-blue-700 dark:text-blue-300">Passband (RF) Signal</div>
            <p className="text-slate-700 dark:text-slate-300 mt-1 leading-snug">
              Spectral energy is centered around a high carrier frequency <M>f_c ≫ W</M> across a transmission
              bandwidth <M>B_T</M> (zero energy near DC).
            </p>
          </div>
        </div>

        <WorkedExample title="Worked Example: Default Simulator Sinusoid Parameters">
          Suppose <M>m(t) = 1.0 cos(2π · 4000 t)</M> V (the default test message in AM/FM LAB):
          <ul className="list-disc pl-5 mt-1 space-y-0.5">
            <li>
              <strong>Period:</strong> <span className="font-mono">T_m = 1 / 4000 Hz = 0.00025 s = 0.25 ms</span> (so a{' '}
              <span className="font-mono">1.2 ms</span> scope window displays <span className="font-mono">1.2 / 0.25 = 4.8</span>{' '}
              complete cycles).
            </li>
            <li>
              <strong>Angular frequency:</strong> <span className="font-mono">ω_m = 2π(4000) ≈ 25,133 rad/s</span>.
            </li>
            <li>
              <strong>Average power (1 Ω load):</strong>{' '}
              <span className="font-mono">P_m = E[m²(t)] = A_m² / 2 = 1.0² / 2 = 0.50 W</span>.
            </li>
          </ul>
        </WorkedExample>

        <SimulatorBridge>
          In <code>src/simulation/signalGenerator.ts</code>, the simulator evaluates <M>m(t)</M> on a discrete time grid{' '}
          <code>t[n] = n / fs</code> (default <code>fs = 1 MHz</code>, <code>N = 8192</code> samples = <code>8.192 ms</code>).
          Selecting <strong>Square</strong>, <strong>Triangle</strong>, or <strong>Sawtooth</strong> adds odd/even
          harmonics above <M>f_m</M>, demonstrating why non-sinusoidal signals occupy wider bandwidth than a pure tone.
        </SimulatorBridge>
      </StageSection>

      {/* STAGE 3 */}
      <StageSection
        id="stage-3"
        stageNum={3}
        title="Message Signals and Carrier Signals"
        objective="Explain why low-frequency audio cannot be radiated directly in radio systems using λ = c/f, and why fc must greatly exceed W."
        provenance={['ch3', 'simulator']}
      >
        <p>
          Human speech and audio have relatively low frequencies (typically <M>300 Hz – 3.4 kHz</M> for telephony,{' '}
          <M>3–5 kHz</M> in our course assignment, or up to <M>15–20 kHz</M> for music). A{' '}
          <strong>carrier signal</strong> is a pure, unmodulated high-frequency sinusoid{' '}
          <M>c(t) = A_c cos(2π f_c t)</M> that contains <strong>zero information</strong> by itself—its job is to
          transport the low-frequency message across the RF channel.
        </p>

        <MathBlock
          label="3.1"
          caption="Electromagnetic wavelength λ equals the speed of light c ≈ 3 × 10⁸ m/s divided by frequency f. Efficient half-wave/quarter-wave antennas scale proportionally with λ."
        >
          c(t) = A<sub>c</sub> cos(2π f<sub>c</sub> t), &nbsp;&nbsp;&nbsp;&nbsp;
          λ = <Frac num="c" den="f" />, &nbsp;&nbsp;&nbsp;&nbsp;
          l<sub>antenna</sub> ≈ <Frac num="λ" den="4" /> = <Frac num="c" den={<>4 f</>} />
        </MathBlock>

        <MessageCarrierDiagram />

        <WorkedExample title="Worked Example: Why Antenna Size Forces High Carrier Frequencies">
          Using <span className="font-mono">c = 3 × 10⁸ m/s</span> and a quarter-wave monopole antenna{' '}
          <span className="font-mono">l = λ / 4</span>:
          <ul className="list-disc pl-5 mt-1 space-y-1">
            <li>
              <strong>Direct baseband speech (<span className="font-mono">f = 1 kHz</span>, Chapter 3 example):</strong>{' '}
              <span className="font-mono">λ = 3×10⁸ / 10³ = 300 km</span> ⇒{' '}
              <span className="font-mono">λ / 4 = 75 km</span> (physically impossible!).
            </li>
            <li>
              <strong>Simulator tone (<span className="font-mono">f = 4 kHz</span>):</strong>{' '}
              <span className="font-mono">λ = 75 km</span> ⇒ <span className="font-mono">λ / 4 = 18.75 km</span>.
            </li>
            <li>
              <strong>AM Medium-Wave Broadcast (<span className="font-mono">f_c = 1 MHz</span>):</strong>{' '}
              <span className="font-mono">λ = 300 m</span> ⇒ <span className="font-mono">λ / 4 = 75 m</span> (real
              broadcast mast).
            </li>
            <li>
              <strong>FM VHF Broadcast (<span className="font-mono">f_c = 100 MHz</span>):</strong>{' '}
              <span className="font-mono">λ = 3.0 m</span> ⇒ <span className="font-mono">λ / 4 = 0.75 m (75 cm)</span>{' '}
              (fits on a car roof or portable radio).
            </li>
          </ul>
        </WorkedExample>

        <p>
          <strong>Why Must <M>f_c ≫ W</M>?</strong> First, AM shifts the message spectrum to <M>[f_c − W, f_c + W]</M>;
          if <M>f_c &lt; W</M>, negative-frequency spectral components fold across <M>0 Hz</M> and corrupt the positive
          band. Second, in the time domain, an envelope detector needs many carrier oscillations inside each message
          cycle so the carrier peaks trace a smooth, accurate outline of <M>m(t)</M>.
        </p>

        <SimulatorBridge title="Scaled Educational Carrier Frequencies in AM/FM LAB">
          Simulating a real <span className="font-mono">100 MHz</span> FM carrier alongside <span className="font-mono">4 kHz</span>{' '}
          audio in a browser would require <span className="font-mono">fs &gt; 200 MHz</span> (hundreds of millions of
          samples per second). Therefore, AM/FM LAB uses an exact <strong>scaled educational RF carrier</strong>: default{' '}
          <code>fc = 100 kHz</code> at <code>fs = 1 MHz</code> in Synthetic mode (ratio <code>fc/fm = 25</code>, 10
          samples/cycle), and <code>fc = 60 kHz</code> at <code>fs = 480 kHz</code> in Recorded Voice mode (8
          samples/cycle). All modulation equations, spectra, and noise physics remain mathematically identical.
        </SimulatorBridge>

        <KnowledgeCheck
          question="If you shift a 4 kHz voice signal onto a 100 MHz FM carrier instead of radiating 4 kHz directly, by what factor does the required quarter-wave antenna shrink?"
          options={[
            'It shrinks by a factor of 25',
            'It shrinks by a factor of 25,000 (from 18.75 km down to 0.75 m)',
            'Antenna length stays the same because message bandwidth W is still 4 kHz',
            'It grows longer because higher frequency carries more energy',
          ]}
          correctIndex={1}
          explanation="Because λ = c/f is inversely proportional to frequency, raising frequency from 4 kHz to 100 MHz (a factor of 25,000) reduces λ/4 by 25,000×, from 18.75 km to 75 cm."
        />
      </StageSection>
    </div>
  );
}

export function PartTwoContent() {
  return (
    <div className="space-y-1">
      <PartBanner
        id="part-2"
        partNumber="PART II · STAGES 4 – 8"
        title="Amplitude Modulation (Conventional AM)"
        subtitle="Building conventional AM from first principles, visualizing every modulation step, deriving spectrum/bandwidth and power efficiency, and understanding RC envelope detection."
      />

      {/* STAGE 4 */}
      <StageSection
        id="stage-4"
        stageNum={4}
        title="Understanding Conventional AM (DSB-LC)"
        objective="Derive the conventional AM waveform from a carrier and amplitude-control signal, define μ = ka Am, and explain under-, 100%, and over-modulation."
        provenance={['ch3', 'simulator']}
      >
        <IntuitionBox>
          Imagine humming a steady high-pitched note (the carrier) while turning a volume knob up and down in time with
          a slow melody (the message). The pitch stays fixed at <M>f_c</M>, while the outer outline—the{' '}
          <strong>envelope</strong>—traces the shape of your message. If you turn the volume knob past zero into
          negative values, the wave flips upside down and a simple envelope detector gets confused.
        </IntuitionBox>

        <p>
          Let us build the conventional AM equation step by step rather than memorizing it. Start with the unmodulated
          carrier <M>c(t) = A_c cos(2π f_c t)</M>. To vary the carrier&rsquo;s amplitude linearly with the message{' '}
          <M>m(t)</M> <em>without letting the amplitude go negative</em>, we first scale <M>m(t)</M> by a modulator
          sensitivity <M>k_a</M> (units <M>V⁻¹</M>) and add a <strong>DC offset of +1</strong> to create a dimensionless{' '}
          <strong>amplitude-control signal</strong> <M>a(t)</M>:
        </p>

        <MathBlock label="4.1" caption="Step 1: Build a strictly positive amplitude-control signal a(t). Step 2: Multiply a(t) by the unmodulated carrier c(t) to obtain Conventional AM (DSB-LC).">
          a(t) = 1 + k<sub>a</sub> m(t) &nbsp;&nbsp;⇒&nbsp;&nbsp;
          s<sub>AM</sub>(t) = a(t) c(t) = A<sub>c</sub> [ 1 + k<sub>a</sub> m(t) ] cos(2π f<sub>c</sub> t)
        </MathBlock>

        <SymbolList
          items={[
            { symbol: <>A<sub>c</sub></>, meaning: 'Unmodulated carrier peak amplitude', unit: 'V' },
            { symbol: <>k<sub>a</sub></>, meaning: 'Amplitude sensitivity of the AM modulator', unit: 'V⁻¹' },
            { symbol: 'a(t)', meaning: 'Normalized amplitude-control signal 1 + ka m(t)', unit: '—' },
            { symbol: 'μ', meaning: 'Modulation index (modulation factor): μ = ka · max|m(t)|', unit: '—' },
          ]}
        />

        <p>
          <strong>Why the &ldquo;+1&rdquo; DC Offset Matters:</strong> That constant <M>1</M> injects a large carrier
          component <M>A_c cos(2π f_c t)</M> into the transmitted wave. As long as <M>|k_a m(t)| &lt; 1</M> for all{' '}
          <M>t</M> (boundary limit <M>|k_a m(t)| ≤ 1</M>, Chapter 3), the instantaneous envelope{' '}
          <M>A_c[1 + k_a m(t)]</M> stays non-negative everywhere, allowing an ultra-cheap diode envelope detector to
          trace it directly.
        </p>

        <p>
          For a single-tone cosine message <M>m(t) = A_m cos(2π f_m t)</M>, defining the dimensionless{' '}
          <strong>modulation index</strong> <M>μ = k_a A_m</M> produces the single-tone conventional AM waveform and the
          oscilloscope envelope measurement formula (valid for <M>0 ≤ μ ≤ 1</M>):
        </p>

        <MathBlock label="4.2" caption="Single-tone conventional AM (left), modulation index (middle), and oscilloscope envelope ratio (right, valid when μ ≤ 1 so Amax = Ac(1+μ) and Amin = Ac(1−μ)).">
          s<sub>AM</sub>(t) = A<sub>c</sub> [ 1 + μ cos(2π f<sub>m</sub> t) ] cos(2π f<sub>c</sub> t), &nbsp;&nbsp;&nbsp;
          μ = k<sub>a</sub> A<sub>m</sub> = <Frac num={<>A<sub>max</sub> − A<sub>min</sub></>} den={<>A<sub>max</sub> + A<sub>min</sub></>} />
        </MathBlock>

        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>Under-modulation (<M>0 &lt; μ &lt; 1</M>):</strong> Envelope stays strictly above <M>0 V</M>{' '}
            (<M>A_min &gt; 0</M>). Envelope detection is distortion-free, though most power remains in the carrier.
          </li>
          <li>
            <strong>100% / Critical modulation (<M>μ = 1</M>):</strong> Envelope troughs touch <M>0 V</M> without
            crossing (<M>A_min = 0</M>, <M>A_max = 2 A_c</M>). Maximum clean power efficiency for DSB-LC.
          </li>
          <li>
            <strong>Over-modulation (<M>μ &gt; 1</M>):</strong> The control factor <M>1 + μ cos(2π f_m t)</M> swings
            negative during message troughs, inverting the carrier by <M>180°</M>. A diode envelope detector outputs{' '}
            <M>|1 + μ cos(2π f_m t)|</M>, folding negative troughs upward and causing severe harmonic distortion
            (requiring coherent detection instead).
          </li>
        </ul>

        <AMConditionsDiagram />

        <AMIndexExplorer />

        <WorkedExample title="Worked Example: Computing μ and Checking for Over-Modulation">
          Suppose an AM transmitter has <span className="font-mono">Ac = 2.0 V</span>,{' '}
          <span className="font-mono">ka = 0.6 V⁻¹</span>, and message peak <span className="font-mono">Am = 2.0 V</span>:
          <ol className="list-decimal pl-5 mt-1 space-y-0.5">
            <li>
              Compute <span className="font-mono">μ = ka · Am = 0.6 × 2.0 = 1.20</span> (120% modulation).
            </li>
            <li>
              Check condition <span className="font-mono">μ ≤ 1</span>: since <span className="font-mono">1.20 &gt; 1</span>,
              the signal is <strong>over-modulated</strong>—during troughs, <span className="font-mono">Ac(1 − μ) = −0.4 V</span>{' '}
              causes carrier phase reversal and envelope folding.
            </li>
            <li>
              If instead <span className="font-mono">Am = 1.0 V</span>, then <span className="font-mono">μ = 0.60</span>,{' '}
              <span className="font-mono">Amax = 2.0(1.6) = 3.2 V</span>,{' '}
              <span className="font-mono">Amin = 2.0(0.4) = 0.8 V</span>, and verifying{' '}
              <span className="font-mono">(3.2 − 0.8)/(3.2 + 0.8) = 2.4 / 4.0 = 0.60</span> matches cleanly.
            </li>
          </ol>
        </WorkedExample>

        <MisconceptionBox>
          <p>
            <strong>Misconception:</strong> &ldquo;Raising <M>μ</M> above 1.0 just makes the recovered audio louder.&rdquo;
            <br />
            <strong>Reality:</strong> In DSB-LC with an envelope detector, <M>μ &gt; 1</M> destroys the message troughs
            by folding them positive—try dragging the Modulation Index slider in Simulation Lab to <code>1.30</code> and
            watching Panel 5 distort sharply!
          </p>
        </MisconceptionBox>
      </StageSection>

      {/* STAGE 5 */}
      <StageSection
        id="stage-5"
        stageNum={5}
        title="AM Modulation Process — Visual and Mathematical"
        objective="Follow the six concrete DSP operations that transform m(t) and c(t) into sAM(t) and understand the optional Ac[1 + ka m(t)] view."
        provenance={['ch3', 'simulator']}
      >
        <p>
          Seeing an AM waveform emerge step by step removes the mystery of how multiplication shapes an RF carrier.
          Both the textbook block diagram and <code>src/simulation/am.ts</code> execute six logical steps:
        </p>

        <AMGenerationDiagram />

        <ol className="list-decimal pl-5 space-y-1.5">
          <li>
            <strong>Generate baseband message <M>m(t)</M>:</strong> Shown in <strong>Panel 1</strong> (e.g.,{' '}
            <M>4 kHz</M> cosine or conditioned recorded speech).
          </li>
          <li>
            <strong>Generate unmodulated carrier <M>c(t) = A_c cos(2π f_c t)</M>:</strong> Shown in{' '}
            <strong>Panel 2</strong> on the exact same horizontal time axis so you can directly count carrier cycles
            inside each message swing.
          </li>
          <li>
            <strong>Scale the message by sensitivity <M>k_a</M>:</strong> Produces dimensionless{' '}
            <M>k_a m(t) = μ · m_norm(t)</M>, where <M>m_norm(t) = m(t) / A_m ∈ [−1, +1]</M>.
          </li>
          <li>
            <strong>Add the DC offset (+1):</strong> Forms <M>a(t) = 1 + k_a m(t)</M>. Multiplying by <M>A_c</M> gives
            the instantaneous amplitude-control voltage <M>A_c[1 + k_a m(t)]</M>.
          </li>
          <li>
            <strong>Multiply by <M>cos(2π f_c t)</M>:</strong> Sample-by-sample multiplication{' '}
            <code>sAM[n] = Ac · a[n] · cos(2π fc t[n])</code> scales every carrier cycle&rsquo;s height to match{' '}
            <M>A_c a(t)</M>.
          </li>
          <li>
            <strong>Obtain the modulated waveform <M>s_AM(t)</M>:</strong> Displayed in <strong>Panel 3</strong> with
            dashed upper/lower envelope overlays <M>±A_c |1 + k_a m(t)|</M>.
          </li>
        </ol>

        <SimulatorBridge title="Using the Optional Ac[1 + ka·m(t)] Panel & Modulation Process Tab">
          In <strong>Simulation Lab</strong>, click the <strong>Ac[1+ka·m(t)]</strong> eye toggle in the telemetry bar
          above Group A to reveal the live intermediate amplitude-control waveform directly between Group A and Group B
          (a horizontal dashed <code>0 V</code> line makes over-modulation zero-crossings immediately obvious). You can
          also open the <strong>Modulation Process</strong> workspace tab for a dedicated 4-step walkthrough.
        </SimulatorBridge>
      </StageSection>

      {/* STAGE 6 */}
      <StageSection
        id="stage-6"
        stageNum={6}
        title="AM Frequency Spectrum and Bandwidth"
        objective="Derive the carrier, LSB, and USB components using cos A cos B, distinguish two-sided vs. one-sided spectral heights, and compute AM bandwidth."
        provenance={['ch3', 'simulator']}
      >
        <p>
          In the time domain, AM looks like a single fast wave changing height. In the frequency domain, multiplying two
          sinusoids creates <strong>new sum and difference frequencies</strong> called <strong>sidebands</strong>.
          Starting with single-tone conventional AM and applying the product-to-sum identity reveals every spectral
          component:
        </p>

        <MathBlock label="6.1" caption="Product-to-sum trigonometric identity (left) and resulting single-tone AM expansion into Carrier (fc), Upper Sideband (fc + fm), and Lower Sideband (fc − fm).">
          cos A cos B = <Frac num="1" den="2" /> [ cos(A + B) + cos(A − B) ]
          &nbsp;&nbsp;⇒&nbsp;&nbsp;
          s<sub>AM</sub>(t) = A<sub>c</sub> cos(2π f<sub>c</sub> t) +{' '}
          <Frac num={<>μ A<sub>c</sub></>} den="2" /> cos(2π(f<sub>c</sub> + f<sub>m</sub>)t) +{' '}
          <Frac num={<>μ A<sub>c</sub></>} den="2" /> cos(2π(f<sub>c</sub> − f<sub>m</sub>)t)
        </MathBlock>

        <ExpandableDerivation title="Show Step-by-Step Trigonometric Derivation & Chapter 3 Two-Sided Fourier Transform S(f)">
          <p>
            <strong>Step 1 — Expand:</strong> Distribute <M>A_c cos(2π f_c t)</M> across{' '}
            <M>[1 + μ cos(2π f_m t)]</M>:
            <br />
            <span className="font-serif">s<sub>AM</sub>(t) = A<sub>c</sub> cos(2π f<sub>c</sub> t) + μ A<sub>c</sub> cos(2π f<sub>c</sub> t) cos(2π f<sub>m</sub> t)</span>
          </p>
          <p>
            <strong>Step 2 — Apply identity:</strong> Set <M>A = 2π f_c t</M> and <M>B = 2π f_m t</M> to split the
            product into <M>(μ A_c / 2) cos(2π(f_c + f_m)t) + (μ A_c / 2) cos(2π(f_c − f_m)t)</M>.
          </p>
          <p>
            <strong>Step 3 — General Two-Sided Fourier Transform (Chapter 3):</strong> For any general baseband message{' '}
            <M>m(t)</M> with spectrum <M>M(f)</M>, the modulation property of the Fourier transform gives:
            <br />
            <span className="font-serif">
              S(f) = (A<sub>c</sub>/2)[δ(f − f<sub>c</sub>) + δ(f + f<sub>c</sub>)] + (k<sub>a</sub> A<sub>c</sub>/2)[M(f − f<sub>c</sub>) + M(f + f<sub>c</sub>)]
            </span>
          </p>
          <p>
            Note why the two-sided impulse weights are <M>A_c/2</M> and <M>μ A_c/4</M> whereas our simulator&rsquo;s
            one-sided FFT displays <M>A_c</M> and <M>μ A_c/2</M>: a one-sided spectrum folds the equal negative-frequency
            energy onto <M>+f</M>, doubling non-DC line amplitudes.
          </p>
        </ExpandableDerivation>

        <AMSpectrumDiagram />

        <MathBlock label="6.2" caption="Single-tone AM bandwidth (left) and general bandlimited message bandwidth (right, where W is the highest significant message frequency and fc > W).">
          B<sub>AM</sub> = (f<sub>c</sub> + f<sub>m</sub>) − (f<sub>c</sub> − f<sub>m</sub>) = 2 f<sub>m</sub>
          &nbsp;&nbsp;&nbsp;(general message of bandwidth W: B<sub>AM</sub> = 2W)
        </MathBlock>

        <p>
          <strong>Why Does AM Need Twice the Message Bandwidth?</strong> A real baseband message has symmetric positive
          and negative spectrum spanning <M>[−W, +W]</M> (total width <M>2W</M>). Multiplying by <M>cos(2π f_c t)</M>{' '}
          lifts that entire two-sided shape up to center at <M>+f_c</M>, placing the Upper Sideband on{' '}
          <M>[f_c, f_c + W]</M> and the mirror-image Lower Sideband on <M>[f_c − W, f_c]</M>. All information lives in
          those sidebands; the carrier spike at <M>f_c</M> is completely independent of <M>m(t)</M>.
        </p>

        <WorkedExample title="Worked Example: AM Sidebands & Bandwidth at Simulator Defaults">
          With <span className="font-mono">fc = 100 kHz</span>, <span className="font-mono">fm = 4 kHz</span>,{' '}
          <span className="font-mono">Ac = 1.0 V</span>, and <span className="font-mono">μ = 0.50</span>:
          <ul className="list-disc pl-5 mt-1 space-y-0.5">
            <li>Carrier line: <span className="font-mono">fc = 100 kHz</span>, one-sided height <span className="font-mono">1.00 V</span>.</li>
            <li>Lower Sideband (LSB): <span className="font-mono">100 − 4 = 96 kHz</span>, height <span className="font-mono">μAc/2 = 0.25 V</span>.</li>
            <li>Upper Sideband (USB): <span className="font-mono">100 + 4 = 104 kHz</span>, height <span className="font-mono">0.25 V</span>.</li>
            <li>Occupied bandwidth: <span className="font-mono">BAM = 104 − 96 = 8 kHz = 2(4 kHz)</span>.</li>
          </ul>
        </WorkedExample>

        <SimulatorBridge>
          Open <strong>Panel 6 (Frequency Spectrum)</strong> in Simulation Lab with AM selected. You will see the exact
          three peaks at <code>96 kHz</code>, <code>100 kHz</code>, and <code>104 kHz</code>, with bin-snapped markers
          and measured amplitudes directly from <code>computeOneSidedSpectrum</code> (Radix-2 FFT with Hann window).
        </SimulatorBridge>
      </StageSection>

      {/* STAGE 7 */}
      <StageSection
        id="stage-7"
        stageNum={7}
        title="AM Transmitted Power and Efficiency"
        objective="Derive carrier power, sideband power, total AM power, and modulation efficiency η, and explain why conventional AM is power-inefficient."
        provenance={['ch3', 'ch4', 'simulator']}
      >
        <p>
          Because the carrier (<M>f_c</M>), USB (<M>f_c + f_m</M>), and LSB (<M>f_c − f_m</M>) are sinusoids at distinct
          frequencies, they are orthogonal—the average total power across a load resistance <M>R</M> is simply the sum
          of their individual average powers (recall that a cosine of peak amplitude <M>A</M> delivers average power{' '}
          <M>A² / (2R)</M>):
        </p>

        <MathBlock label="7.1" caption="Single-tone conventional AM power breakdown across load resistance R (Chapter 3 often sets normalized R = 1 Ω, giving Pc = Ac²/2).">
          P<sub>c</sub> = <Frac num={<>A<sub>c</sub><sup>2</sup></>} den={<>2 R</>} />, &nbsp;&nbsp;&nbsp;
          P<sub>SB</sub> = P<sub>USB</sub> + P<sub>LSB</sub> = <Frac num={<>μ<sup>2</sup></>} den="2" /> P<sub>c</sub>, &nbsp;&nbsp;&nbsp;
          P<sub>T</sub> = P<sub>c</sub>&#40; 1 + <Frac num={<>μ<sup>2</sup></>} den="2" /> &#41;
        </MathBlock>

        <MathBlock label="7.2" caption="Power efficiency η = sideband power / total power for single-tone AM (left), general zero-mean message AM (middle, Chapter 4), and AM bandwidth efficiency (right, Chapter 3).">
          η = <Frac num={<>P<sub>SB</sub></>} den={<>P<sub>T</sub></>} /> = <Frac num={<>μ<sup>2</sup></>} den={<>2 + μ<sup>2</sup></>} />
          &nbsp;&nbsp;&nbsp;(general: <Frac num={<>k<sub>a</sub><sup>2</sup> P<sub>m</sub></>} den={<>1 + k<sub>a</sub><sup>2</sup> P<sub>m</sub></>} />), &nbsp;&nbsp;&nbsp;
          η<sub>Bw</sub> = <Frac num={<>BW<sub>m</sub></>} den={<>BW<sub>AM</sub></>} /> = 50%
        </MathBlock>

        <ExpandableDerivation title="Show Derivation of Single-Tone Power & Efficiency Assumptions">
          <p>
            From Eq. 6.1, each sideband has peak amplitude <M>μ A_c / 2</M>. Its average power into load <M>R</M> is:
            <br />
            <span className="font-serif">
              P<sub>USB</sub> = P<sub>LSB</sub> = (μ A<sub>c</sub> / 2)² / (2R) = μ² A<sub>c</sub>² / (8R) = (μ² / 4) P<sub>c</sub>
            </span>
          </p>
          <p>
            Adding both sidebands gives <M>P_SB = (μ²/2) P_c</M>, so <M>P_T = P_c + P_SB = P_c(1 + μ²/2)</M>. Dividing{' '}
            <M>P_SB</M> by <M>P_T</M> cancels <M>P_c</M> (and <M>R</M>) immediately, yielding{' '}
            <M>η = (μ²/2) / (1 + μ²/2) = μ² / (2 + μ²)</M>.
          </p>
          <p>
            <strong>Key Assumptions:</strong> Zero-mean single-tone sinusoidal message (<M>P_m = A_m²/2</M>), stationary
            carrier <M>f_c ≫ f_m</M>, and <M>μ ≤ 1</M> for undistorted envelope detection. For non-sinusoidal messages
            (like speech or square waves), use the general formula <M>η = k_a² P_m / (1 + k_a² P_m)</M>—a square wave
            reaches 50% at <M>μ = 1</M> (matching Ch. 3&rsquo;s comparison table &ldquo;33–50% max&rdquo;), while real
            human speech averages much less than 33.3% due to its high peak-to-average ratio.
          </p>
        </ExpandableDerivation>

        <WorkedExample title="Worked Example: AM Transmitter Power & Efficiency (R = 50 Ω and Normalized R = 1 Ω)">
          Consider an AM signal with <span className="font-mono">Ac = 10 V</span> into <span className="font-mono">R = 50 Ω</span>{' '}
          at <span className="font-mono">μ = 0.50</span> vs. <span className="font-mono">μ = 1.00</span>:
          <ul className="list-disc pl-5 mt-1 space-y-1">
            <li>
              <strong>Carrier Power:</strong> <span className="font-mono">Pc = 10² / (2 × 50) = 1.00 W</span>.
            </li>
            <li>
              <strong>At μ = 0.50:</strong> <span className="font-mono">PSB = (0.25 / 2)(1.00) = 0.125 W</span>,{' '}
              <span className="font-mono">PT = 1.125 W</span>,{' '}
              <span className="font-mono">η = 0.25 / 2.25 = 11.1%</span> (88.9% of transmitter electricity heats the
              carrier!).
            </li>
            <li>
              <strong>At μ = 1.00 (100%):</strong> <span className="font-mono">PSB = 0.50 W</span>,{' '}
              <span className="font-mono">PT = 1.50 W</span>,{' '}
              <span className="font-mono">η = 1 / 3 = 33.3%</span>. Even at the clean-envelope limit, two-thirds of
              transmitted power is spent on the unmodulated carrier.
            </li>
          </ul>
        </WorkedExample>

        <SimulatorBridge>
          <code>src/simulation/am.ts</code> computes actual normalized message power{' '}
          <code>P_norm = mean(mNorm²)</code> and evaluates <code>η = (μ² · P_norm) / (1 + μ² · P_norm)</code> so the
          reported AM efficiency is physically exact not only for Sine waves (<code>P_norm = 0.5</code>) but also for
          Square, Triangle, Sawtooth, and Recorded Voice signals.
        </SimulatorBridge>
      </StageSection>

      {/* STAGE 8 */}
      <StageSection
        id="stage-8"
        stageNum={8}
        title="AM Envelope Detection"
        objective="Explain diode-capacitor-resistor envelope detection, justify 1/ωc ≪ RC ≪ 1/ωm, diagnose ripple vs. diagonal clipping, and contrast ideal circuits with DSP code."
        provenance={['ch3', 'simulator']}
      >
        <p>
          Why does broadcasting tolerate conventional AM&rsquo;s 33.3% efficiency ceiling? Because it enables the{' '}
          <strong>diode-RC envelope detector</strong>—a receiver requiring just three passive components (a diode, a
          capacitor, and a resistor) with no synchronized local oscillator:
        </p>

        <EnvelopeDetectorDiagram />

        <ol className="list-decimal pl-5 space-y-1">
          <li>
            <strong>Diode Rectification:</strong> When the incoming AM wave rises above the capacitor voltage, the diode
            becomes forward-biased and conducts, passing only positive carrier peaks.
          </li>
          <li>
            <strong>Capacitor Peak-Charging (<M>C</M>):</strong> The capacitor charges rapidly up to the peak voltage of
            each RF carrier cycle, capturing the envelope height.
          </li>
          <li>
            <strong>Controlled Discharge (<M>R</M>):</strong> As the RF carrier swings downward, the diode turns off
            (reverse-biased) and <M>C</M> discharges exponentially through <M>R</M> with time constant <M>τ = RC</M>.
          </li>
          <li>
            <strong>DC Blocking &amp; Smoothing:</strong> A coupling capacitor/LPF strips the constant carrier offset{' '}
            <M>A_c</M> and residual carrier ripple, leaving the recovered baseband audio <M>m̂(t)</M>.
          </li>
        </ol>

        <MathBlock label="8.1" caption="Chapter 3 RC time-constant design condition in angular frequency (left) and equivalent period form (right).">
          <Frac num="1" den={<>ω<sub>c</sub></>} /> ≪ RC ≪ <Frac num="1" den={<>ω<sub>m</sub></>} />
          &nbsp;&nbsp;&nbsp;⇔&nbsp;&nbsp;&nbsp;
          <Frac num="1" den={<>f<sub>c</sub></>} /> ≪ τ = RC ≪ <Frac num="1" den={<>f<sub>m</sub></>} />
        </MathBlock>

        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>If <M>RC</M> is too small (<M>RC ≈ 1/ω_c</M>):</strong> The capacitor discharges too quickly between
            consecutive carrier cycles, leaving jagged high-frequency <strong>carrier ripple</strong> on the output.
          </li>
          <li>
            <strong>If <M>RC</M> is too large (<M>RC → 1/ω_m</M>):</strong> The capacitor decays too slowly to follow
            steep downward slopes of <M>m(t)</M>, cutting straight across message troughs—known as{' '}
            <strong>diagonal clipping</strong>.
          </li>
        </ul>

        <WorkedExample title="Worked Example: Selecting τ = RC at Simulator Defaults">
          At <span className="font-mono">fc = 100 kHz</span> and <span className="font-mono">fm = 4 kHz</span>:
          <span className="font-mono"> 1/ωc = 1/(2π·10⁵) ≈ 1.59 μs</span> (carrier period <span className="font-mono">10 μs</span>)
          and <span className="font-mono">1/ωm = 1/(2π·4000) ≈ 39.8 μs</span> (message period <span className="font-mono">250 μs</span>).
          The default receiver setting <span className="font-mono">τ = 25 μs</span> sits cleanly between those bounds.
        </WorkedExample>

        <SimulatorBridge title="Ideal Analog Circuit vs. Discrete-Time DSP in src/simulation/demodulation.ts">
          AM/FM LAB does <strong>not</strong> run a SPICE semiconductor diode model (no 0.7 V silicon drop or source
          impedance). Instead, for DSB-LC it runs a faithful discrete-time numerical detector: (1) zero-phase FFT IF
          bandpass filter, (2) ideal half-wave <code>max(0, x)</code> or full-wave <code>|x|</code> rectification, (3)
          sample-by-sample RC peak-hold recurrence{' '}
          <code>vc[n] = rect[n] &gt;= vc ? rect[n] : vc * exp(-dt / τ)</code>, (4) zero-phase smoothing LPF, and (5)
          steady-state DC removal plus analytical droop/lag compensation. Notice that the detector never peeks at{' '}
          <code>m(t)</code>—so over-modulation and poor <code>τ</code> choices genuinely distort Panel 5!
        </SimulatorBridge>

        <KnowledgeCheck
          question="In an AM envelope detector operating at fc = 100 kHz and fm = 4 kHz, what happens if you set RC = 100 μs (far too large)?"
          options={[
            'The bandwidth of the transmitted AM signal doubles',
            'The capacitor discharges too slowly to follow downward message slopes, causing diagonal clipping',
            'The carrier amplitude Ac drops to zero',
            'The diode converts AM into FM automatically',
          ]}
          correctIndex={1}
          explanation="When τ = RC approaches or exceeds 1/ωm (≈ 39.8 μs at 4 kHz), the capacitor voltage cannot fall as fast as the envelope drops, slicing diagonally across the message troughs."
        />
      </StageSection>
    </div>
  );
}

export function PartThreeContent() {
  return (
    <div className="space-y-1">
      <PartBanner
        id="part-3"
        partNumber="PART III · STAGES 9 – 12"
        title="Other Linear Modulation Methods (Chapter 3 Theory)"
        subtitle="How DSB-SC, SSB, and VSB reclaim the carrier power and redundant bandwidth of conventional AM—and why they demand coherent receivers."
      />

      <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 px-4 py-3 text-[13.5px] leading-relaxed text-slate-700 dark:text-slate-300 my-2">
        <strong>Simulator Scope Transparency:</strong> AM/FM LAB lets you actively run{' '}
        <strong>Conventional AM (DSB-LC)</strong>, <strong>DSB-SC</strong> (via the Carrier Scheme toggle), and{' '}
        <strong>FM</strong>. <strong>SSB</strong> and <strong>VSB</strong> are covered below from Chapter 3 as core
        theoretical linear modulation schemes; they are not separate runnable simulator tabs.
      </div>

      {/* STAGE 9 */}
      <StageSection
        id="stage-9"
        stageNum={9}
        title="Double-Sideband Suppressed-Carrier (DSB-SC)"
        objective="Derive DSB-SC modulation and coherent demodulation, explain phase error and quadrature null, and describe carrier synchronization with a Costas Loop."
        provenance={['ch3', 'simulator']}
      >
        <p>
          Conventional AM spends at least 66.7% of single-tone power transmitting a carrier that contains zero
          information. <strong>DSB-SC</strong> removes the &ldquo;+1&rdquo; DC offset completely, multiplying the
          message directly by the carrier:
        </p>

        <MathBlock label="9.1" caption="DSB-SC waveform (Chapter 3; normalized Ac = 1 gives s(t) = m(t) cos(2πfct)). 100% of average power Ps = (Ac²/2) Pm resides in the two sidebands; BT = 2W.">
          s<sub>DSB-SC</sub>(t) = A<sub>c</sub> m(t) cos(2π f<sub>c</sub> t) &nbsp;&nbsp;(unit carrier: s(t) = m(t) cos(2π f<sub>c</sub> t))
        </MathBlock>

        <p>
          <strong>Why an Envelope Detector Fails:</strong> Because <M>m(t)</M> swings both positive and negative around
          zero, every zero-crossing of <M>m(t)</M> flips the carrier phase by <M>180°</M>. A diode envelope detector only
          measures magnitude <M>|m(t)|</M>, turning negative halves positive and destroying the audio.
        </p>

        <DSBSCCoherentDiagram />

        <p>
          <strong>Coherent (Synchronous) Detection:</strong> Instead of envelope detection, the receiver multiplies the
          incoming DSB-SC wave by a locally generated oscillator <M>A_c&prime; cos(2π f_c t + φ)</M> synchronized in
          frequency and phase, then removes the <M>2 f_c</M> component with a baseband low-pass filter:
        </p>

        <MathBlock label="9.2" caption="Chapter 3 coherent product detector output. Phase error φ scales the recovered signal by cos(φ), vanishing entirely at φ = ±π/2 (quadrature null).">
          v<sub>o</sub>(t) = LPF&#123; A<sub>c</sub> m(t) cos(2π f<sub>c</sub> t) · A<sub>c</sub>&prime; cos(2π f<sub>c</sub> t + φ) &#125; ={' '}
          <Frac num="1" den="2" /> A<sub>c</sub> A<sub>c</sub>&prime; cos(φ) m(t)
        </MathBlock>

        <ExpandableDerivation title="Show Coherent Detection Trigonometry & Costas Loop Carrier Recovery">
          <p>
            Using <M>cos(A) cos(B) = ½[cos(A − B) + cos(A + B)]</M> with <M>A = 2π f_c t + φ</M> and{' '}
            <M>B = 2π f_c t</M>:
            <br />
            <span className="font-serif">
              s(t) · A<sub>c</sub>&prime; cos(2π f<sub>c</sub> t + φ) = ½ A<sub>c</sub> A<sub>c</sub>&prime; m(t) cos(φ) + ½ A<sub>c</sub> A<sub>c</sub>&prime; m(t) cos(4π f<sub>c</sub> t + φ)
            </span>
          </p>
          <p>
            The baseband LPF rejects the double-frequency term around <M>2 f_c</M>, leaving{' '}
            <M>½ A_c A_c&prime; cos(φ) m(t)</M>. If the local oscillator drifts by <M>φ = ±90°</M>,{' '}
            <M>cos(±90°) = 0</M> and the audio disappears completely (<strong>quadrature null effect</strong>).
          </p>
          <p>
            <strong>Costas Loop (Chapter 3):</strong> Because no carrier is transmitted, a practical receiver recovers{' '}
            <M>φ → 0</M> using a Costas Loop—two parallel coherent detectors driven by <M>cos(2π f_c t + φ)</M> (I
            branch) and <M>sin(2π f_c t + φ)</M> (Q branch). Multiplying the two LPF outputs produces an error voltage
            proportional to <M>m²(t) sin(2φ)</M> whose DC average drives a VCO until <M>φ = 0</M>.
          </p>
        </ExpandableDerivation>

        <SimulatorBridge>
          In <strong>Simulation Lab</strong>, set <strong>AM Carrier Scheme</strong> to <strong>DSB-SC</strong>. Observe
          Panel 3 (zero-crossings with phase reversals), Panel 6 (the central carrier spike at <code>fc</code> vanishes!),
          and Panel 5 (the receiver switches automatically to ideal coherent product detection multiplying by{' '}
          <code>2 cos(2π fc t)</code> with <code>φ = 0</code>).
        </SimulatorBridge>
      </StageSection>

      {/* STAGE 10 */}
      <StageSection
        id="stage-10"
        stageNum={10}
        title="Single-Sideband Modulation (SSB)"
        objective="Explain why DSB is spectrally redundant, write the Hilbert-transform SSB expression, and compare frequency vs. phase discrimination."
        provenance={['ch3']}
      >
        <p>
          In both conventional AM and DSB-SC, the Upper Sideband (<M>[f_c, f_c + W]</M>) and Lower Sideband (
          <M>[f_c − W, f_c]</M>) carry identical mirror-image copies of the message spectrum.{' '}
          <strong>Single-Sideband (SSB)</strong> eliminates both the carrier <em>and</em> one entire sideband, halving
          the required RF bandwidth from <M>2W</M> to <M>B_T = W</M> while maintaining 100% power efficiency.
        </p>

        <MathBlock label="10.1" caption="Canonical Chapter 3 time-domain SSB signal using the Hilbert transform m̂(t) (a wideband −90° phase shifter). Use minus (−) for USB and plus (+) for LSB. Average power Ps = Ac² Pm / 4.">
          s<sub>SSB</sub>(t) = <Frac num={<>A<sub>c</sub></>} den="2" /> m(t) cos(2π f<sub>c</sub> t) ∓{' '}
          <Frac num={<>A<sub>c</sub></>} den="2" /> m̂(t) sin(2π f<sub>c</sub> t), &nbsp;&nbsp;&nbsp;
          m̂(t) = <Frac num="1" den="π" /> <Integral lower="−∞" upper="∞" /> <Frac num="m(τ)" den="t − τ" /> dτ
        </MathBlock>

        <AMFamilySpectraDiagram />

        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>Frequency Discrimination Method (Filter Method):</strong> Generate DSB-SC first, then pass it
            through a razor-sharp bandpass filter that transmits only USB or only LSB. Works well for voice (which has a
            natural spectral gap between <M>0</M> and <M>300 Hz</M>), but fails if the message has strong energy right at
            DC.
          </li>
          <li>
            <strong>Phase Discrimination Method (Hartley / Hilbert Method):</strong> Implements Eq. 10.1 directly using
            two balanced modulators and a wideband <M>90°</M> Hilbert phase-shifter so the unwanted sideband cancels
            destructively while the desired sideband adds constructively.
          </li>
          <li>
            <strong>Trade-off:</strong> SSB achieves maximum spectral and power efficiency (ideal for long-range HF
            aviation, maritime, and amateur voice), at the cost of complex transmitters and coherent receivers sensitive
            to frequency/phase drift.
          </li>
        </ul>
      </StageSection>

      {/* STAGE 11 */}
      <StageSection
        id="stage-11"
        stageNum={11}
        title="Vestigial-Sideband Modulation (VSB)"
        objective="Explain why VSB bridges SSB and DSB-SC for signals with strong DC/low-frequency energy and state the vestigial filter symmetry condition."
        provenance={['ch3', 'additional']}
      >
        <p>
          Signals like analog television video or high-speed baseband data contain vital information right down to{' '}
          <M>0 Hz</M>. Trying to slice off one sideband cleanly at <M>f_c</M> for pure SSB requires an unrealizable
          brick-wall filter. <strong>Vestigial-Sideband (VSB)</strong> compromises intelligently: it transmits one
          complete sideband plus a small, smoothly tapered <strong>vestige</strong> (width <M>f_v ≪ W</M>) of the
          opposite sideband.
        </p>

        <MathBlock label="11.1" caption="Chapter 3 VSB shaping filter condition (left) ensuring complementary odd symmetry across fc so coherent detection recovers m(t) without distortion, and typical transmission bandwidth (right).">
          H(f + f<sub>c</sub>) + H(f − f<sub>c</sub>) = 1 &nbsp;&nbsp;(|f| ≤ W), &nbsp;&nbsp;&nbsp;&nbsp;
          B<sub>T</sub> = W + f<sub>v</sub> ≈ 1.25 W
        </MathBlock>

        <p>
          <strong>Classic Example — Analog Television (Chapter 3):</strong> Standard analog TV video has a baseband
          bandwidth of <M>W ≈ 4.2 MHz</M> (requiring <M>8.4 MHz</M> in DSB). VSB keeps the full upper sideband plus a{' '}
          <M>0.75 MHz</M> lower vestige (and a small carrier pilot so home TV receivers can use low-cost envelope
          detection), fitting video plus audio cleanly inside a <M>6 MHz</M> channel.
        </p>

        <p className="text-[13.5px] text-slate-500 dark:text-slate-400">
          <strong>Course Scope Note (Chapter 4):</strong> Chapter 4&rsquo;s noise-performance summary table compares
          DSB-SC, Conventional AM, SSB, and FM and does <em>not</em> present a universal closed-form VSB SNR formula.
          <em> Additional engineering context:</em> VSB noise performance depends on the exact vestigial filter roll-off
          and whether a carrier pilot is reinserted, so no single universal VSB SNR equation is invented here.
        </p>
      </StageSection>

      {/* STAGE 12 */}
      <StageSection
        id="stage-12"
        stageNum={12}
        title="Comparing Linear Modulation Methods"
        objective="Contrast Conventional AM, DSB-SC, SSB, and VSB across bandwidth, power efficiency, receiver complexity, and real-world applications."
        provenance={['ch3']}
      >
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[#1E293B]">
          <table className="w-full min-w-[640px] text-left border-collapse text-[13px] sm:text-[13.5px]">
            <thead>
              <tr className="bg-slate-100 dark:bg-[#0D1424] text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-[#1E293B]">
                <th className="py-2.5 px-3 font-semibold">Scheme</th>
                <th className="py-2.5 px-3 font-semibold">Bandwidth B<sub>T</sub></th>
                <th className="py-2.5 px-3 font-semibold">Power Efficiency</th>
                <th className="py-2.5 px-3 font-semibold">Detection Method</th>
                <th className="py-2.5 px-3 font-semibold">Receiver Complexity</th>
                <th className="py-2.5 px-3 font-semibold">Primary Use Case</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 dark:divide-[#1B2436] bg-white dark:bg-[#101726]">
              <tr>
                <td className="py-2.5 px-3 font-semibold text-blue-600 dark:text-blue-400">Conventional AM (DSB-LC)</td>
                <td className="py-2.5 px-3 font-mono">2W</td>
                <td className="py-2.5 px-3">Low (≤ 33.3% sine; carrier dominates)</td>
                <td className="py-2.5 px-3">Simple diode-RC envelope detector</td>
                <td className="py-2.5 px-3">Lowest</td>
                <td className="py-2.5 px-3">Mass-market AM radio broadcasting</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold text-amber-600 dark:text-amber-400">DSB-SC</td>
                <td className="py-2.5 px-3 font-mono">2W</td>
                <td className="py-2.5 px-3">High (100% in USB + LSB)</td>
                <td className="py-2.5 px-3">Coherent product + LO / Costas Loop</td>
                <td className="py-2.5 px-3">Moderate–High</td>
                <td className="py-2.5 px-3">FM stereo (L−R) subcarrier, point-to-point</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold text-emerald-600 dark:text-emerald-400">SSB</td>
                <td className="py-2.5 px-3 font-mono">W</td>
                <td className="py-2.5 px-3">Highest (no carrier, no duplicate SB)</td>
                <td className="py-2.5 px-3">Coherent sync (precise LO freq/phase)</td>
                <td className="py-2.5 px-3">High (sharp filters / Hilbert)</td>
                <td className="py-2.5 px-3">HF aviation, maritime, military voice</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold text-purple-600 dark:text-purple-400">VSB</td>
                <td className="py-2.5 px-3 font-mono">W + f<sub>v</sub> ≈ 1.25W</td>
                <td className="py-2.5 px-3">High (or moderate w/ carrier pilot)</td>
                <td className="py-2.5 px-3">Coherent (or envelope w/ pilot)</td>
                <td className="py-2.5 px-3">Moderate</td>
                <td className="py-2.5 px-3">Analog TV video (energy down to DC)</td>
              </tr>
            </tbody>
          </table>
        </div>

        <KnowledgeCheck
          question="An engineering team must transmit a baseband video signal with essential energy down to 0 Hz while conserving spectrum compared to DSB. Which linear scheme fits best?"
          options={[
            'Conventional AM because it doubles the video bandwidth',
            'Pure SSB because sharp brick-wall filters at 0 Hz are inexpensive',
            'VSB because a tapered vestige preserves low frequencies without unrealizable filters while keeping BT ≈ 1.25W',
            'DSB-SC with a simple diode envelope detector',
          ]}
          correctIndex={2}
          explanation="VSB was created specifically for signals containing energy down to DC (like analog TV), avoiding impossible brick-wall SSB filtering while still saving ~35–40% bandwidth over DSB."
        />
      </StageSection>
    </div>
  );
}
