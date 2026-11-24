import React from 'react';
import {
  Frac,
  IntuitionBox,
  KnowledgeCheck,
  M,
  MathBlock,
  MisconceptionBox,
  PartBanner,
  SimulatorBridge,
  StageSection,
  WorkedExample,
} from './GuidePrimitives';
import {
  SixPanelPipelineDiagram,
  VoiceConditioningDiagram,
  VoiceTransmissionDiagram,
} from './GuideDiagrams';
import { SamplingNyquistExplorer } from './GuideInteractives';

export function PartSixContent() {
  return (
    <div className="space-y-1">
      <PartBanner
        id="part-6"
        partNumber="PART VI · STAGES 24 – 28"
        title="Understanding the Actual Simulator (AM/FM LAB)"
        subtitle="Exact technical documentation of Simulation Lab: modes, controls, synchronized playback, the unified six-panel pipeline, intermediate views, and performance metrics."
      />

      {/* STAGE 24 */}
      <StageSection
        id="stage-24"
        stageNum={24}
        title="Understanding the Simulation Lab Architecture"
        objective="Navigate Synthetic vs. Recorded Voice modes, AM/FM switching, Presets 1–3, and understand the separation between DSP computation and oscilloscope animation."
        provenance={['simulator']}
      >
        <p>
          <strong>Simulation Lab</strong> is driven by a real deterministic discrete-time DSP engine (
          <code>src/simulation/engine.ts</code> and <code>src/simulation/voice.ts</code>). Both AM and FM branches
          always execute from the identical baseband message array and identical PRNG noise seed so switching between
          them or opening <strong>AM vs FM Comparison</strong> is always a fair, apples-to-apples test.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-[13.5px]">
          <div className="rounded-lg border border-blue-500/25 bg-blue-500/5 p-3 space-y-1">
            <div className="font-semibold text-blue-700 dark:text-blue-300">Synthetic (Default) Mode</div>
            <p className="text-slate-700 dark:text-slate-300 leading-snug">
              Generates clean 3–5 kHz test tones (Sine, Square, Triangle, Sawtooth) at <code>fs = 1 MHz</code>,{' '}
              <code>N = 8192</code> samples (<code>8.192 ms</code>), carrier <code>fc = 50–200 kHz</code>. Required
              baseline for the Problem 2 assignment and hand verification.
            </p>
          </div>
          <div className="rounded-lg border border-rose-500/25 bg-rose-500/5 p-3 space-y-1">
            <div className="font-semibold text-rose-700 dark:text-rose-300">Record Voice Mode (Experimental)</div>
            <p className="text-slate-700 dark:text-slate-300 leading-snug">
              Captures <code>0.25–6.0 s</code> of local microphone speech, conditions it to <code>3–5 kHz</code> at{' '}
              <code>24 kHz</code>, transmits it through the exact same AM/FM modulators, channel, and demodulators, and
              plays back real recovered Web Audio.
            </p>
          </div>
        </div>

        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>Modulation Toggle (<code>AM (DSB-LC / SC)</code> vs. <code>FM (Angle Mod)</code>):</strong> Updates
            the exact same six visualization panels and swaps Panel 2/4 parameter cards between AM and FM—preventing a
            cluttered 12-graph screen.
          </li>
          <li>
            <strong>Experiment Presets (<code>1. Clean</code>, <code>2. Moderate Noise</code>, <code>3. Weak Signal</code>):</strong>{' '}
            Load reproducible baseline parameters and cleanly reset oscilloscope playback to Idle (never auto-starting
            unexpectedly).
          </li>
          <li>
            <strong>Start / Pause / Resume / Reset &amp; Playback Synchronization:</strong> All five waveform scopes
            subscribe to one shared <code>playbackController</code> running on <code>requestAnimationFrame</code>.
            Pressing <strong>Start Simulation</strong> scrolls a synchronized phase cursor across all panels smoothly
            without triggering React re-renders.
          </li>
        </ul>

        <IntuitionBox title="Crucial Distinction: Recomputing Signals vs. Animating Playback">
          Whenever you adjust a control (such as <M>μ</M>, <M>Δf</M>, channel preset, or receiver settings), the
          simulation engine immediately recomputes all discrete-time waveforms, spectra, and SNR/NRMSE metrics. Pressing{' '}
          <strong>Start / Pause / Reset</strong> does <em>not</em> re-run modulation math—it simply animates or freezes
          the oscilloscope time cursor over the already-computed waveforms!
        </IntuitionBox>
      </StageSection>

      {/* STAGE 25 */}
      <StageSection
        id="stage-25"
        stageNum={25}
        title="The Six-Panel Communication Pipeline"
        objective="Interpret every one of the six synchronized panels in Simulation Lab and connect each trace directly to its underlying communication stage."
        provenance={['ch3', 'ch4', 'simulator']}
      >
        <p>
          Both AM and FM—and both Generated Message and Recorded Voice modes—share a unified six-panel communication
          visualizer organized into three logical waveform groups plus a collapsible frequency spectrum:
        </p>

        <SixPanelPipelineDiagram />

        <div className="space-y-2.5 text-[13.5px]">
          {[
            {
              title: 'Panel 1 — Original Message Signal m(t) [Group A]',
              body: 'Displays the clean baseband information waveform before modulation (gold trace, Volts vs. time). Uses the shared Group A/B span selector (100 μs / 250 μs / 500 μs / 1.2 ms in Generated mode; 250 μs / 500 μs / 2.0 ms / 5.0 ms in Voice mode) so you can align every crest and trough vertically with c(t) and s(t).',
            },
            {
              title: 'Panel 2 — Unmodulated Carrier Signal c(t) [Group A]',
              body: 'Displays c(t) = Ac cos(2π fc t) (indigo trace) on the exact same horizontal time axis as m(t). Lets you count carrier cycles per message cycle visually (e.g., 25 cycles in 250 μs at fc = 100 kHz, fm = 4 kHz).',
            },
            {
              title: 'Panel 3 — Modulated Signal sAM(t) or sFM(t) [Group B]',
              body: 'Shows the transmitted RF waveform leaving the modulator. In AM (blue), dashed amber ±envelope lines highlight Ac|1 + ka·m(t)| and immediately expose zero-crossings when μ > 1. In FM (emerald), amplitude stays locked at ±Ac while cycle density compresses where m(t) > 0 and expands where m(t) < 0.',
            },
            {
              title: 'Panel 4 — Received Noisy Signal r(t) [Group B]',
              body: 'Displays the exact channel output r(t) = α·s(t) + n(t) computed by the AWGN channel model (rose trace)—never a fake cosmetic noise overlay. Lowering SNR or increasing negative attenuation visibly shrinks the carrier into Gaussian fuzz.',
            },
            {
              title: 'Panel 5 — Recovered Message m̂(t) vs. Original m(t) [Group C]',
              body: 'Overlays the demodulator output m̂(t) (solid blue for AM, solid emerald for FM) directly atop the original message m(t) (dashed slate) on a consistent baseband comparison window (1.2 ms synthetic / 8.0 ms active voice). Instantly reveals noise ripple, AM diagonal clipping, over-modulation folding, or FM threshold spikes.',
            },
            {
              title: 'Panel 6 — Frequency Spectrum |S(f)| [Collapsible]',
              body: 'Displays the real one-sided Radix-2 FFT (Hann window default, linear V or dBV) centered around fc with bin-snapped markers. In AM, inspect carrier fc plus LSB (fc − fm) and USB (fc + fm) spanning 2fm. In FM, observe multiple Bessel sideband peaks bounded by Carson markers (−BW/2, fc, +BW/2). In Voice mode, toggle between RF Modulated and Recovered Audio (0–10 kHz) spectra.',
            },
          ].map((p) => (
            <div
              key={p.title}
              className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#101726] p-3.5"
            >
              <div className="font-semibold text-slate-900 dark:text-slate-100">{p.title}</div>
              <p className="text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">{p.body}</p>
            </div>
          ))}
        </div>
      </StageSection>

      {/* STAGE 26 */}
      <StageSection
        id="stage-26"
        stageNum={26}
        title="Optional Intermediate Educational Visualizations"
        objective="Use the toggleable Ac[1 + ka·m(t)] (AM) and fi(t) (FM) panels to connect equations directly to waveform shapes."
        provenance={['ch3', 'simulator']}
      >
        <p>
          To keep the default six-panel workspace uncluttered while still exposing the &ldquo;missing link&rdquo; between
          inputs (Group A) and modulated output (Group B), the telemetry bar includes an optional eye-toggle button:
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>In AM Mode — <code>Ac[1+ka·m(t)]</code> (Amplitude-Control Signal):</strong> Plots the instantaneous
            envelope factor in Volts with a dashed <code>0 V</code> reference line. When <M>μ ≤ 1</M>, the curve stays
            above <code>0 V</code>; the moment you push <M>μ &gt; 1</M>, you see it dip below zero—explaining visually
            why carrier phase flips <M>180°</M> and diode detection distorts. (In DSB-SC mode, it plots bipolar{' '}
            <code>Ac · m_norm(t)</code>.)
          </li>
          <li>
            <strong>In FM Mode — <code>fi(t)</code> (Instantaneous Frequency):</strong> Plots{' '}
            <M>f_i(t) = f_c + k_f m(t)</M> in kHz around a dashed <code>fc</code> centerline, swinging from{' '}
            <M>f_c − Δf</M> to <M>f_c + Δf</M>. Aligning this curve directly above Panel 3 shows immediately why FM wave
            cycles crowd together at peaks of <M>f_i(t)</M> and stretch out at troughs.
          </li>
        </ul>
      </StageSection>

      {/* STAGE 27 */}
      <StageSection
        id="stage-27"
        stageNum={27}
        title="Simulation Parameters and Their Effects"
        objective="Map every actual control in Simulation Lab to its physical variable, valid range, and visual/numerical impact."
        provenance={['simulator']}
      >
        <p>
          Controls in Panels 1 and 3 are <strong>shared</strong> across AM and FM so comparisons stay consistent, while
          Panels 2 and 4 automatically switch to <strong>method-specific</strong> modulation and receiver settings:
        </p>

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[#1E293B]">
          <table className="w-full min-w-[600px] text-left border-collapse text-[13px] sm:text-[13.5px]">
            <thead>
              <tr className="bg-slate-100 dark:bg-[#0D1424] text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-[#1E293B]">
                <th className="py-2.5 px-3 font-semibold">Actual UI Control</th>
                <th className="py-2.5 px-3 font-semibold">Scope</th>
                <th className="py-2.5 px-3 font-semibold">Range / Options</th>
                <th className="py-2.5 px-3 font-semibold">Effect on Signals &amp; Metrics</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 dark:divide-[#1B2436] bg-white dark:bg-[#101726]">
              <tr>
                <td className="py-2 px-3 font-semibold">Signal Source &amp; Waveform</td>
                <td className="py-2 px-3 font-mono text-xs">Shared</td>
                <td className="py-2 px-3 font-mono text-xs">Synthetic (Sine/Sq/Tri/Saw) · Record Voice</td>
                <td className="py-2 px-3">Selects baseband m(t). Non-sine waveforms add harmonics above fm.</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold">Message Freq f<sub>m</sub> / Voice Limit W</td>
                <td className="py-2 px-3 font-mono text-xs">Shared</td>
                <td className="py-2 px-3 font-mono text-xs">3.0 – 5.0 kHz</td>
                <td className="py-2 px-3">↑ f<sub>m</sub> widens AM (2f<sub>m</sub>) &amp; FM Carson BW; lowers FM β = Δf/f<sub>m</sub>.</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold">Carrier Freq f<sub>c</sub> (Synthetic)</td>
                <td className="py-2 px-3 font-mono text-xs">Shared</td>
                <td className="py-2 px-3 font-mono text-xs">50 – 200 kHz</td>
                <td className="py-2 px-3">Shifts spectrum right and changes carrier-to-message ratio f<sub>c</sub>/f<sub>m</sub>.</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold">Advanced: f<sub>s</sub>, A<sub>m</sub>, A<sub>c</sub></td>
                <td className="py-2 px-3 font-mono text-xs">Shared</td>
                <td className="py-2 px-3 font-mono text-xs">200–4000 kHz · 0.2–5.0 V</td>
                <td className="py-2 px-3">f<sub>s</sub> sets Nyquist limit f<sub>s</sub>/2; A<sub>c</sub> sets carrier power A<sub>c</sub>²/2.</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold">Carrier Scheme &amp; Mod Index μ</td>
                <td className="py-2 px-3 font-mono text-xs text-blue-500">AM Only</td>
                <td className="py-2 px-3 font-mono text-xs">DSB-LC / DSB-SC · 0.0 – 1.5</td>
                <td className="py-2 px-3">↑ μ boosts sideband power &amp; η up to 1.0; μ &gt; 1 causes DSB-LC envelope folding.</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold">RC Time Constant τ &amp; Rectifier</td>
                <td className="py-2 px-3 font-mono text-xs text-blue-500">AM Only</td>
                <td className="py-2 px-3 font-mono text-xs">5 – 100 μs · Half / Full</td>
                <td className="py-2 px-3">Small τ → carrier ripple; large τ → diagonal clipping; Full-wave halves ripple period.</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold">Frequency Deviation Δf</td>
                <td className="py-2 px-3 font-mono text-xs text-emerald-500">FM Only</td>
                <td className="py-2 px-3 font-mono text-xs">1.0 – 25.0 kHz (k<sub>f</sub> = Δf/A<sub>m</sub>)</td>
                <td className="py-2 px-3">↑ Δf increases β (or D), widens Carson BW, and raises above-threshold FM SNR gain.</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold">Limiter Rail &amp; Slope k<sub>d</sub></td>
                <td className="py-2 px-3 font-mono text-xs text-emerald-500">FM Only</td>
                <td className="py-2 px-3 font-mono text-xs">0.5–2.0 V · 0.05–0.25 V/kHz</td>
                <td className="py-2 px-3">Limiter strips AM spikes before Hilbert phase extraction; k<sub>d</sub> sets discriminator slope.</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold">Noise Mode, Path Loss &amp; SNR</td>
                <td className="py-2 px-3 font-mono text-xs">Shared</td>
                <td className="py-2 px-3 font-mono text-xs">Equal-SNR / Weak-Signal · −30..0 dB · 0..40 dB</td>
                <td className="py-2 px-3">Controls α and AWGN variance σ². Weak-Signal mode ties path loss directly to RX SNR.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </StageSection>

      {/* STAGE 28 */}
      <StageSection
        id="stage-28"
        stageNum={28}
        title="Performance Metrics: SNR, NRMSE, Alignment, and FM Threshold Sweep"
        objective="Compute MSE, RMSE, NRMSE, and Output SNR, explain why time alignment is mandatory, and separate measured metrics from theoretical benchmarks."
        provenance={['ch4', 'simulator']}
      >
        <p>
          In <code>src/simulation/metrics.ts</code>, every recovery metric compares the clean original message{' '}
          <M>m[n]</M> against the demodulated waveform <M>m̂[n]</M> over the trimmed interior steady-state region
          (trimming 5%—up to 256 samples—on each edge to exclude zero-phase FFT filter boundary transients):
        </p>

        <MathBlock label="28.1" caption="Discrete-time recovery error and post-detection SNR formulas computed in src/simulation/metrics.ts.">
          MSE = <Frac num="1" den="M" /> ∑ (m[n] − m̂[n])<sup>2</sup>, &nbsp;&nbsp;
          RMSE = √MSE, &nbsp;&nbsp;
          NRMSE (%) = <Frac num="RMSE" den={<>max(m) − min(m)</>} /> × 100%, &nbsp;&nbsp;
          SNR<sub>out</sub> = 10 log<sub>10</sub>&#40;<Frac num={<>P<sub>m</sub></>} den="MSE" />&#41;
        </MathBlock>

        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>Interpreting NRMSE (%):</strong> Normalized Root Mean Square Error measures waveform shape error as
            a percentage of the message&rsquo;s peak-to-peak swing. Smaller is better (e.g., <code>&lt; 5%</code> is
            clean tracking; <code>&gt; 15%</code> signals heavy noise, over-modulation, or FM threshold clicks).{' '}
            <strong>NRMSE is a distortion percentage, never an SNR.</strong>
          </li>
          <li>
            <strong>Why Time Alignment Matters:</strong> Even an exact copy of <M>m(t)</M> shifted by half a cycle would
            yield huge pointwise MSE! AM/FM LAB uses zero-phase FFT filters and analytical RC sawtooth lag compensation
            so <M>m̂[n]</M> aligns at 0-sample offset with <M>m[n]</M>.
          </li>
          <li>
            <strong>Measured vs. Theoretical Distinction:</strong> Measured RX SNR, Output SNR (dB), and NRMSE (%) are
            computed directly from simulated arrays. By contrast, Carson&rsquo;s BW, Chapter 4&rsquo;s Reference SNR /
            Figure of Merit <M>F</M>, and the dashed <strong>~10 dB</strong> FM threshold marker on the 21-point sweep
            (<code>−10 dB</code> to <code>+40 dB</code> in <code>2.5 dB</code> steps on the <strong>AM vs FM Comparison</strong>{' '}
            page) are <em>analytical reference baselines</em>.
          </li>
        </ul>

        <WorkedExample title="Worked Example: Calculating RMSE, NRMSE, and Output SNR">
          Suppose a <span className="font-mono">1.0 V</span> peak sine message (<span className="font-mono">max − min = 2.0 V</span>,{' '}
          <span className="font-mono">Pm = 0.50 W</span>) is recovered with measured{' '}
          <span className="font-mono">MSE = 0.0050 V²</span>:
          <ul className="list-disc pl-5 mt-1 space-y-0.5">
            <li><span className="font-mono">RMSE = √0.0050 ≈ 0.0707 V</span>.</li>
            <li><span className="font-mono">NRMSE = (0.0707 / 2.0) × 100% ≈ 3.54%</span> (low distortion).</li>
            <li><span className="font-mono">SNR_out = 10 log₁₀(0.50 / 0.0050) = 10 log₁₀(100) = 20.0 dB</span>.</li>
          </ul>
        </WorkedExample>
      </StageSection>
    </div>
  );
}

export function PartSevenContent() {
  return (
    <div className="space-y-1">
      <PartBanner
        id="part-7"
        partNumber="PART VII · STAGES 29 – 32"
        title="Voice Transmission Laboratory"
        subtitle="Capturing real browser microphone speech, applying the 6-stage conditioning & anti-aliasing pipeline, transmitting voice through AM/FM, and interpreting audible recovery."
      />

      {/* STAGE 29 */}
      <StageSection
        id="stage-29"
        stageNum={29}
        title="Recording and Inspecting Real Voice"
        objective="Explain how browser audio capture works locally and why raw microphone recordings must be conditioned before RF modulation."
        provenance={['simulator', 'additional']}
      >
        <p>
          Selecting <strong>Record Voice</strong> in Panel 1 opens the local browser voice capture deck (
          <code>VoiceTransmissionSection.tsx</code>). No audio ever leaves your computer—everything runs locally via the
          browser&rsquo;s <code>MediaDevices.getUserMedia</code>, <code>MediaRecorder</code>, and{' '}
          <code>Web Audio API</code> (with hardware echo cancellation, noise suppression, and auto-gain disabled so you
          study authentic acoustic waveforms).
        </p>

        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>Capture Bounds &amp; Decoding:</strong> Clips must be between <code>0.25 s</code> and{' '}
            <code>6.0 s</code>. Upon stopping, <code>AudioContext.decodeAudioData</code> decodes the recorded audio
            buffer at your microphone&rsquo;s native sample rate (typically <code>44.1 kHz</code> or <code>48 kHz</code>)
            and averages all input channels into a single <strong>mono</strong> <code>Float64Array</code>.
          </li>
          <li>
            <strong>Raw Inspection Readouts:</strong> <code>analyzeRawVoiceRecording</code> measures clip duration,
            native sample rate, peak &amp; RMS amplitude, detects near-silent recordings (<code>RMS &lt; 10⁻⁴</code>),
            and estimates <strong>effective bandwidth</strong> as the frequency containing <strong>95%</strong> of
            cumulative one-sided spectral energy.
          </li>
          <li>
            <strong>Why Raw Microphone Audio Is Not Immediately RF-Ready:</strong> Raw microphone captures often carry a
            small <strong>DC bias</strong> (which shifts AM modulation depth unevenly), energy well above 5 kHz (sibilants
            and room hiss that violate our 3–5 kHz assignment band), variable microphone loudness (risking AM
            over-modulation or under-utilization), and a sample rate mismatched to the RF modulator.
          </li>
        </ul>
      </StageSection>

      {/* STAGE 30 */}
      <StageSection
        id="stage-30"
        stageNum={30}
        title="Voice Signal Conditioning and the Nyquist Theorem"
        objective="Document the exact 6-stage voice conditioning pipeline in voice.ts and explain Nyquist sampling (fs > 2 fmax) and anti-aliasing."
        provenance={['additional', 'simulator']}
      >
        <p>
          Before your voice ever reaches the AM or FM modulator, <code>conditionVoiceSignal</code> in{' '}
          <code>src/simulation/voice.ts</code> executes an exact, deterministic <strong>six-stage conditioning pipeline</strong>:
        </p>

        <VoiceConditioningDiagram />

        <ol className="list-decimal pl-5 space-y-1.5">
          <li><strong>Mono Conversion (<code>mixToMono</code>):</strong> Averages stereo/multi-channel microphone tracks into one mono baseband signal.</li>
          <li><strong>DC Offset Removal (<code>removeDcOffset</code>):</strong> Subtracts the clip mean so speech centers symmetrically around <code>0 V</code>.</li>
          <li><strong>Anti-Aliasing Zero-Phase LPF:</strong> Whenever input sample rate exceeds <code>24 kHz</code>, filters below <code>min(0.42 × 24 kHz, 1.15 × W)</code> <em>before</em> downsampling so high frequencies cannot fold back into the speech band.</li>
          <li><strong>Lanczos-3 Resampling (<code>resampleLanczos</code>):</strong> Converts arbitrary browser audio rates (44.1/48 kHz) cleanly to the standardized simulator audio rate <code>VOICE_AUDIO_FS_HZ = 24,000 Hz</code> (Nyquist limit <code>12 kHz</code>).</li>
          <li><strong>Educational 3–5 kHz Message LPF + Residual DC Zeroing:</strong> Band-limits speech to the user&rsquo;s chosen <code>3.0–5.0 kHz</code> assignment cutoff <M>W</M> using a zero-phase FFT low-pass filter.</li>
          <li><strong>Peak Normalization with Silence Guard:</strong> Scales peak speech amplitude to match configured <code>Am</code> (so <code>normalizedMessage ∈ [−1, +1]</code>), refusing to amplify near-silent noise floors (<code>RMS &lt; 10⁻⁴</code>).</li>
        </ol>

        <MathBlock label="30.1" caption="Nyquist–Shannon Sampling Theorem: sampling frequency fs must strictly exceed twice the highest signal frequency fmax to avoid irreversible spectral folding (aliasing).">
          f<sub>s</sub> &gt; 2 f<sub>max</sub> &nbsp;&nbsp;&nbsp;&nbsp;
          (Aliased frequency when f<sub>s</sub> ≤ 2 f<sub>max</sub>: f<sub>alias</sub> = |f<sub>max</sub> − k f<sub>s</sub>|)
        </MathBlock>

        <SamplingNyquistExplorer />

        <WorkedExample title="Worked Example: Why Stage 3 (Anti-Aliasing) Must Come Before Stage 4 (Downsampling)">
          Suppose a 48 kHz microphone picks up a <code>15 kHz</code> high-pitched whistle alongside your speech, and you
          downsample straight to <code>24 kHz</code> <em>without</em> an anti-aliasing filter. Because{' '}
          <code>15 kHz &gt; fs/2 = 12 kHz</code>, the whistle folds directly to{' '}
          <span className="font-mono">|15 − 24| = 9 kHz</span> (and a <code>20 kHz</code> component folds right into the
          speech band at <span className="font-mono">|20 − 24| = 4 kHz</span>!), permanently corrupting the voice.
          Filtering below <code>10.08 kHz</code> first prevents aliasing completely.
        </WorkedExample>

        <SimulatorBridge title="Overlap-Discard Block Buffering & Playback Clipping Protection">
          Long voice clips (up to <code>6 s = 144,000</code> audio samples → <code>2.88 million</code> RF samples at
          480 kHz!) cannot be FFT-filtered in one giant array without freezing the browser. Therefore,{' '}
          <code>voice.ts</code> processes audio in <strong>overlap-discard blocks</strong> (<code>2,800</code> core
          samples + <code>200</code> overlap pad samples on each side → <code>64,000</code> RF samples per block,
          yielding to the UI between blocks), uses theoretical DC bias overrides so block seams have zero clicks, and
          applies a smooth <code>tanh</code> soft-limiter above <code>±0.95</code> plus <code>5 ms</code> fade-in/out
          before Web Audio playback.
        </SimulatorBridge>
      </StageSection>

      {/* STAGE 31 */}
      <StageSection
        id="stage-31"
        stageNum={31}
        title="Transmitting Voice Through AM and FM"
        objective="Trace the exact upsampling, 60 kHz scaled RF carrier, stationary channel noise, demodulation, and decimation path for real speech."
        provenance={['ch3', 'ch4', 'simulator']}
      >
        <p>
          When you click <strong>Use Recording as Message</strong>, AM/FM LAB feeds your conditioned speech through the
          exact same <code>modulateAM</code>, <code>modulateFM</code>, <code>simulateChannel</code>,{' '}
          <code>demodulateAM</code>, and <code>demodulateFM</code> functions used by synthetic tones:
        </p>

        <VoiceTransmissionDiagram />

        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>20× Upsampling to RF Rate:</strong> Each <code>24 kHz</code> voice block is upsampled by{' '}
            <code>20×</code> via cubic Hermite interpolation + zero-phase anti-imaging LPF to{' '}
            <code>VOICE_RF_FS_HZ = 480 kHz</code>.
          </li>
          <li>
            <strong>Scaled Educational Voice RF Carrier (<code>60 kHz</code>):</strong> Modulates onto{' '}
            <code>VOICE_RF_CARRIER_HZ = 60 kHz</code> (8 RF samples per carrier cycle, cleanly separating 5 kHz baseband
            sidebands from DC and from the 240 kHz Nyquist ceiling). As in Synthetic mode, commercial broadcast carriers
            (1 MHz AM / 100 MHz FM) would require gigabyte sample buffers in JavaScript; scaling to 60 kHz preserves
            every modulation, spectrum, and threshold law exactly while remaining interactive in real time.
          </li>
          <li>
            <strong>Stationary Global Channel Power:</strong> Unlike a constant sine wave, human speech alternates
            between loud vowels and quiet pauses. <code>voice.ts</code> computes a single <em>global</em> clip TX power
            so AWGN variance stays physically stationary across syllables instead of artificially &ldquo;pumping&rdquo;
            up and down during silence.
          </li>
          <li>
            <strong>Active-Speech Inspection Slice:</strong> Because a 3-second clip spans thousands of milliseconds,
            <code>findMostActiveWindowStart</code> locates the highest-RMS <code>20 ms</code> speech segment and feeds
            its RF arrays directly into the shared six-panel visualizer below.
          </li>
        </ul>
      </StageSection>

      {/* STAGE 32 */}
      <StageSection
        id="stage-32"
        stageNum={32}
        title="Listening and Comparing Recovered Voice Audio"
        objective="Correlate audible speech quality (hiss, clipping, FM threshold clicks) with waveforms, spectra, Output SNR, and NRMSE."
        provenance={['simulator']}
      >
        <p>
          The playback table inside <strong>Real Voice Audio Playback &amp; Comparison</strong> lets you audition three
          level-matched Web Audio tracks at <code>24 kHz</code>: <strong>Original voice</strong> (conditioned{' '}
          <M>m(t)</M>), <strong>Recovered AM voice</strong>, and <strong>Recovered FM voice</strong>.
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>Preset 1 (Clean):</strong> Both AM and FM sound nearly indistinguishable from the conditioned
            original (notice the gentle telephone-like warmth from the 3–5 kHz bandwidth limit).
          </li>
          <li>
            <strong>Preset 2 (Moderate Noise, 20 dB):</strong> AM develops steady background hiss tracking the envelope
            noise, whereas wideband FM sounds noticeably cleaner and quieter—matching FM&rsquo;s higher Output SNR and
            lower NRMSE.
          </li>
          <li>
            <strong>Preset 3 (Weak Signal, −18 dB loss):</strong> Listen closely to FM versus AM! FM breaks up with
            harsh, sharp crackling pops (audible <strong>2π phase-slip clicks</strong> below threshold), while AM sounds
            hissy yet often keeps spoken words more recognizable—audibly proving why FM threshold matters in real
            broadcasting.
          </li>
          <li>
            <strong>Over-Modulation Test:</strong> In AM DSB-LC, push <M>μ</M> to <code>1.40</code>—your voice develops
            harsh buzzing distortion that matches the folded waveform in Panel 5.
          </li>
        </ul>

        <MisconceptionBox title="Educational Simulation Boundary">
          This voice laboratory performs <strong>100% local discrete-time DSP simulation</strong> inside your browser
          using Web Audio API. It does <strong>not</strong> radiate actual RF electromagnetic waves over the air or
          transmit on any licensed radio frequency.
        </MisconceptionBox>
      </StageSection>
    </div>
  );
}
