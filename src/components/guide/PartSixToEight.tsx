import React from 'react';
import {
  Frac,
  Integral,
  KnowledgeCheck,
  M,
  PartBanner,
  StageSection,
} from './GuidePrimitives';
import { SimulatorPipelineDiagram } from './GuideDiagrams';

export function PartSixToEight() {
  return (
    <div className="space-y-2">
      {/* ================================================================= */}
      {/* PART VI — UNDERSTANDING THE ACTUAL SIMULATOR                      */}
      {/* ================================================================= */}
      <PartBanner
        id="part-6"
        partNumber="PART VI"
        title="Understanding the Actual Simulator"
        subtitle="Mapping every stage, control, chart, and numerical metric inside AM/FM LAB directly to its discrete-time DSP code."
      />

      {/* STAGE 22 */}
      <StageSection id="stage-22" stageNum={22} title="Follow the Complete Signal Through the Simulator">
        <p>
          Unlike a single-path toy demo, <span className="font-mono text-xs">src/simulation/engine.ts</span> executes
          both the AM and FM pipelines in parallel from the exact same baseband message array and deterministic PRNG
          noise seed so every comparison is apples-to-apples.
        </p>

        <SimulatorPipelineDiagram />

        <div className="space-y-2.5">
          {[
            {
              step: 'Step 1 · Message Generation (signalGenerator.ts)',
              io: 'Config (waveform, fm, Am, fs, N) → m[n], mNorm[n]',
              op: 'Evaluates m[n] = Am · mNorm[n] on t[n] = n / fs (default N = 8192, fs = 1 MHz, 8.192 ms span).',
              effect: 'Raising fm compresses cycles and widens sideband spacing; raising Am increases message voltage and power.',
            },
            {
              step: 'Step 2 · Carrier Generation (signalGenerator.ts)',
              io: 'Config (fc, Ac, t[n]) → c[n]',
              op: 'Computes c[n] = Ac cos(2π fc t[n]) with Nyquist validation (ensures fc and sidebands stay safely below fs / 2).',
              effect: 'Raising fc packs more RF cycles into each message period and shifts the FFT spectrum right.',
            },
            {
              step: 'Step 3 · AM & FM Modulation (am.ts, fm.ts)',
              io: 'm[n], c[n] → sAM[n] and sFM[n]',
              op: 'AM DSB-LC: Ac(1 + μ mNorm[n])cos(2π fc t); DSB-SC: Ac mNorm[n]cos(2π fc t). FM: trapezoidal integral of m[n] inside Ac cos(2π fc t + 2π kf ∫m dτ).',
              effect: 'Increasing μ deepens AM envelope swing (distorting past 1.0); increasing Δf increases β and widens Carson bandwidth.',
            },
            {
              step: 'Step 4 · Channel Path Loss & AWGN (channel.ts, random.ts)',
              io: 'sAM[n], sFM[n] → rAM[n], rFM[n]',
              op: 'Multiplies by linear gain α = 10^(A_dB / 20), then adds Box-Muller Gaussian noise across Nyquist band fs / 2 using either Equal-SNR or Shared Weak-Signal Noise Floor.',
              effect: 'More negative attenuation shrinks received signal amplitude; lower SNR or stronger noise floor raises σ and corrupts waveforms.',
            },
            {
              step: 'Step 5 · Receiver IF Filtering & Conditioning (demodulation.ts, filters.ts)',
              io: 'rAM[n], rFM[n] → bandpassed IF arrays',
              op: 'Zero-phase FFT-domain IF bandpass filters isolate the signal band around fc. FM adds AGC normalization, hard clipping at ±fmLimiterVolts, and a post-limiter BPF.',
              effect: 'Strips out-of-band Nyquist noise before detection; FM limiter removes amplitude spikes prior to phase extraction.',
            },
            {
              step: 'Step 6 · Demodulation (demodulation.ts)',
              io: 'Filtered IF signals → detected envelope (AM) / Vd (FM)',
              op: 'AM DSB-LC: Half/Full-wave rectifier + numerical RC peak-hold recurrence (τ). AM DSB-SC: Ideal coherent product with 2 cos(2π fc t). FM: FFT Hilbert analytic signal → atan2 + 2π unwrap → central-difference dθ/dt → kd(fi − fc).',
              effect: 'Small τ adds AM ripple; huge τ causes diagonal clipping. Limiter and kd scale FM discriminator output cleanly when above threshold.',
            },
            {
              step: 'Step 7 · Baseband Low-Pass Filtering & DC Removal (filters.ts)',
              io: 'Raw demodulated wave → recoveredMessage[n]',
              op: 'Applies a zero-phase audio LPF (scaled above fm) plus steady-state interior DC mean removal and amplitude normalization.',
              effect: 'Eliminates residual RF carrier ripple and high-frequency FM parabolic noise while restoring 0 V baseline.',
            },
            {
              step: 'Step 8 · Recovered Signal Comparison (SimulationLab.tsx)',
              io: 'm[n] vs. recoveredMessage[n]',
              op: 'Overlays original (gold) and recovered (blue/green) baseband traces on a 1.2 ms Canvas oscilloscope synchronized with the 100 μs RF view.',
              effect: 'Visually reveals phase alignment, AM overmodulation folding, RC droop, noise fuzz, or FM threshold clicks.',
            },
            {
              step: 'Step 9 · Error Metrics & FFT Analysis (metrics.ts, fft.ts)',
              io: 'Trimmed interior arrays → MSE, RMSE, NRMSE %, Output SNR dB, |S(f)|',
              op: 'Trims 5% (up to 256 samples) on each edge to discard FFT filter boundary transients, computes error energy against clean m[n], and runs a windowed Radix-2 FFT (Hann default).',
              effect: 'Provides quantitative distortion and SNR numbers plus spectral peak verification.',
            },
          ].map((row) => (
            <div
              key={row.step}
              className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#101726] p-3 text-xs space-y-1"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-semibold text-slate-900 dark:text-slate-100">{row.step}</span>
                <span className="font-mono text-[11px] text-cyan-600 dark:text-cyan-400">{row.io}</span>
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-snug">{row.op}</p>
              <p className="text-slate-500 dark:text-slate-400 leading-snug">
                <strong className="text-slate-700 dark:text-slate-200">Parameter effect:</strong> {row.effect}
              </p>
            </div>
          ))}
        </div>
      </StageSection>

      {/* STAGE 23 */}
      <StageSection id="stage-23" stageNum={23} title="Understanding the Simulator Controls">
        <p>
          Every control actually exposed in <strong>Simulation Lab</strong> maps directly to a physical parameter in the
          DSP engine (no hidden decorative knobs):
        </p>

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[#1E293B]">
          <table className="w-full min-w-[580px] text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 dark:bg-[#0D1424] text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-[#1E293B]">
                <th className="py-2.5 px-3 font-semibold">Control (Actual UI)</th>
                <th className="py-2.5 px-3 font-semibold">Range / Modes</th>
                <th className="py-2.5 px-3 font-semibold">Physical Role &amp; Formula</th>
                <th className="py-2.5 px-3 font-semibold">Increase (↑) vs. Decrease (↓)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 dark:divide-[#1B2436] bg-white dark:bg-[#101726]">
              <tr>
                <td className="py-2 px-3 font-semibold">Modulation Toggle</td>
                <td className="py-2 px-3 font-mono">AM / FM</td>
                <td className="py-2 px-3">Selects which modulated branch drives the Simulation Lab RF display and receiver controls.</td>
                <td className="py-2 px-3">Both branches always compute in the background for instant side-by-side comparison.</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold">Experiment Presets</td>
                <td className="py-2 px-3 font-mono">1. Clean · 2. Moderate · 3. Weak Signal</td>
                <td className="py-2 px-3">Loads reproducible baseline scenarios (resets playback to Idle rather than auto-running).</td>
                <td className="py-2 px-3">Quickly compares noiseless, 20 dB equal-SNR, and −18 dB shared-noise-floor regimes.</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold">Message Waveform &amp; f<sub>m</sub></td>
                <td className="py-2 px-3 font-mono">Sine/Sq/Tri/Saw · 3–5 kHz</td>
                <td className="py-2 px-3">Baseband test shape and fundamental frequency in <M>m(t)</M>.</td>
                <td className="py-2 px-3">↑ f<sub>m</sub> widens AM (2f<sub>m</sub>) &amp; FM bandwidth, lowers β = Δf/f<sub>m</sub>; ↓ f<sub>m</sub> raises β.</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold">Carrier Frequency f<sub>c</sub></td>
                <td className="py-2 px-3 font-mono">50–200 kHz</td>
                <td className="py-2 px-3">Center RF frequency of <M>c(t)</M>.</td>
                <td className="py-2 px-3">↑ f<sub>c</sub> shifts spectrum right &amp; raises f<sub>c</sub>/f<sub>m</sub>; ↓ f<sub>c</sub> gives wider carrier cycles.</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold">Advanced: f<sub>s</sub>, A<sub>m</sub>, A<sub>c</sub></td>
                <td className="py-2 px-3 font-mono">200–4000 kHz · 0.2–5 V</td>
                <td className="py-2 px-3">Sampling rate, message peak, and carrier peak.</td>
                <td className="py-2 px-3">↑ f<sub>s</sub> improves time resolution &amp; Nyquist ceiling; ↑ A<sub>c</sub> raises transmitted power A<sub>c</sub>²/2.</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold">AM Scheme &amp; Index μ</td>
                <td className="py-2 px-3 font-mono">DSB-LC / DSB-SC · 0–1.5</td>
                <td className="py-2 px-3">Selects large vs. suppressed carrier and envelope depth <M>μ = k_a A_m</M>.</td>
                <td className="py-2 px-3">↑ μ boosts sideband power &amp; η up to 1.0, but &gt; 1.0 causes DSB-LC envelope folding.</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold">FM Deviation Δf</td>
                <td className="py-2 px-3 font-mono">1.0–25.0 kHz</td>
                <td className="py-2 px-3">Peak frequency swing <M>Δf = k_f A_m</M> (readout shows computed <M>β</M> &amp; Carson BW).</td>
                <td className="py-2 px-3">↑ Δf increases β, Carson BW, and above-threshold SNR gain; ↓ Δf moves toward NBFM.</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold">Channel Mode, AWGN &amp; SNR</td>
                <td className="py-2 px-3 font-mono">Equal-SNR / Weak-Signal · 0–40 dB</td>
                <td className="py-2 px-3">Enables Box-Muller AWGN and sets either per-branch SNR or shared fixed noise floor.</td>
                <td className="py-2 px-3">↓ SNR increases noise std σ, raising NRMSE and pushing FM toward threshold.</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold">Path Attenuation</td>
                <td className="py-2 px-3 font-mono">−30 to 0 dB</td>
                <td className="py-2 px-3">Linear channel loss factor <M>α = 10^(A/20)</M>.</td>
                <td className="py-2 px-3">More negative dB reduces received power; in Weak-Signal mode it directly lowers RX SNR.</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold">AM Receiver: τ &amp; Rectifier</td>
                <td className="py-2 px-3 font-mono">5–100 μs · Half / Full</td>
                <td className="py-2 px-3">RC discharge time constant <M>τ = RC</M> and diode rectification polarity (DSB-LC only).</td>
                <td className="py-2 px-3">Too small τ → carrier ripple; too large τ → diagonal clipping; Full-wave halves ripple period.</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold">FM Receiver: k<sub>d</sub> &amp; Limiter</td>
                <td className="py-2 px-3 font-mono">0.05–0.25 V/kHz · 0.5–2.0 V</td>
                <td className="py-2 px-3">Discriminator slope <M>k_d</M> and hard-clipping limiter rail level.</td>
                <td className="py-2 px-3">Limiter strips AM noise spikes; k<sub>d</sub> scales intermediate discriminator voltage before recovery gain.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </StageSection>

      {/* STAGE 24 */}
      <StageSection id="stage-24" stageNum={24} title="Understanding the Visualizations">
        <p>
          Reading RF and baseband waveforms accurately requires paying close attention to the <strong>horizontal time
          scale</strong> and <strong>domain</strong> (time vs. frequency):
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>Original &amp; Recovered Message Oscilloscopes (<span className="font-mono">1.2 ms</span> window):</strong>{' '}
            Horizontal axis is time in milliseconds (<M>ms</M>); vertical axis is voltage (<M>V</M>). At{' '}
            <M>f_m = 4 kHz</M>, <span className="font-mono">1.2 ms</span> shows <span className="font-mono">4.8</span>{' '}
            clean baseband cycles. Comparing the gold original trace against the overlaid recovered trace immediately
            exposes noise fuzz, amplitude error, or overmodulation clipping.
          </li>
          <li>
            <strong>Transmitted AM / FM Carrier Oscilloscope (<span className="font-mono">100 μs</span> zoomed RF window):</strong>{' '}
            Why does this graph use a <span className="font-mono">100 μs</span> window instead of{' '}
            <span className="font-mono">1.2 ms</span>? Because a <M>100 kHz</M> carrier completes{' '}
            <span className="font-mono">120</span> cycles in <span className="font-mono">1.2 ms</span>—compressing 120
            cycles onto a small plot turns the wave into a solid shaded band where individual carrier oscillations
            disappear. Zooming to <span className="font-mono">100 μs</span> displays exactly{' '}
            <span className="font-mono">10</span> crisp carrier cycles directly from the{' '}
            <span className="font-mono">Float64Array</span> so you can inspect AM envelope modulation and FM cycle
            compression/expansion without aliasing.
          </li>
          <li>
            <strong>Channel Noise Impact:</strong> While the raw un-demodulated noisy RF array{' '}
            <span className="font-mono">r[n]</span> sits inside the DSP engine, its effect is observed directly in the
            measured <strong>Channel RX SNR</strong>, the <strong>Recovered Message overlay</strong>, and the{' '}
            <strong>AM vs FM SNR Sweep</strong>.
          </li>
          <li>
            <strong>Transmitted FFT Spectrum (<M>|S(f)|</M>):</strong> Horizontal axis is frequency in{' '}
            <M>kHz</M>; vertical axis is magnitude (linear <M>V</M> or <M>dBV</M>). In AM you should see one tall
            carrier spike at <M>f_c</M> flanked by two symmetric sidebands at <M>f_c ± f_m</M>. In FM you should see
            multiple Bessel-weighted sideband lines spaced by <M>f_m</M> spanning approximately Carson&rsquo;s bandwidth{' '}
            <M>2(Δf + f_m)</M>.
          </li>
          <li>
            <strong>21-Point SNR Sweep (AM vs FM Comparison):</strong> Sweeps channel SNR from{' '}
            <span className="font-mono">−10 dB</span> to <span className="font-mono">+40 dB</span> in{' '}
            <span className="font-mono">2.5 dB</span> steps, plotting actual simulated <strong>NRMSE (%)</strong> and{' '}
            <strong>Output SNR (dB)</strong> alongside a dashed <span className="font-mono">10 dB</span> theoretical
            reference line and a live marker for your current operating point.
          </li>
        </ul>
      </StageSection>

      {/* STAGE 25 */}
      <StageSection id="stage-25" stageNum={25} title="Understanding the Numerical Results">
        <p>
          Do not mix up the different quality metrics reported across Simulation Lab and AM vs FM Comparison:
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#101726] p-3 space-y-1">
            <div className="font-semibold text-blue-600 dark:text-blue-400">1. Input / Reference SNR (Setting)</div>
            <p className="text-slate-600 dark:text-slate-300 leading-snug">
              The <em>configured</em> slider target (<span className="font-mono">0–40 dB</span>). It is an experimental
              input parameter—not a measured post-demodulation performance score.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#101726] p-3 space-y-1">
            <div className="font-semibold text-amber-600 dark:text-amber-400">2. Measured Channel RX SNR</div>
            <p className="text-slate-600 dark:text-slate-300 leading-snug">
              Actual <M>10 log₁₀(P_rx / P_n)</M> computed from the attenuated signal and Box-Muller noise arrays at the
              receiver front end. In Weak-Signal mode, path attenuation directly lowers this number.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#101726] p-3 space-y-1">
            <div className="font-semibold text-emerald-600 dark:text-emerald-400">3. Post-Detection Output SNR (dB)</div>
            <p className="text-slate-600 dark:text-slate-300 leading-snug">
              Measured recovered baseband fidelity: <M>10 log₁₀(mean(m²) / MSE)</M> after demodulation and audio LPF on
              the trimmed steady-state interior. Higher dB means cleaner audio.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#101726] p-3 space-y-1">
            <div className="font-semibold text-purple-600 dark:text-purple-400">4. MSE, RMSE &amp; NRMSE (%)</div>
            <p className="text-slate-600 dark:text-slate-300 leading-snug">
              Waveform distortion metrics: <M>RMSE = √MSE</M> in Volts, and{' '}
              <M>NRMSE (%) = [RMSE / (max(m) − min(m))] × 100</M>. Lower percentage means closer shape match.{' '}
              <strong>NRMSE is a distortion percentage, never an SNR.</strong>
            </p>
          </div>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          <strong>Theoretical vs. Measured Distinction:</strong> Bandwidth formulas (<M>2W</M>, Carson&rsquo;s rule),
          ideal AM extrema <M>A_c(1 ± μ)</M>, and the <M>~10 dB</M> FM threshold reference are closed-form analytical
          baselines. Displayed Output SNR, NRMSE, sampled envelope extrema, and FFT peaks are real discrete-time
          measurements from the simulated arrays—small numerical differences are normal and expected.
        </p>
      </StageSection>

      {/* ================================================================= */}
      {/* PART VII — EXPERIMENTS & ENGINEERING INTERPRETATION               */}
      {/* ================================================================= */}
      <PartBanner
        id="part-7"
        partNumber="PART VII"
        title="Experiments and Engineering Interpretation"
        subtitle="Guided interpretation of the three core laboratory presets, balanced AM vs. FM trade-offs, and illustrative Ethiopian deployment analysis."
      />

      {/* STAGE 26 */}
      <StageSection id="stage-26" stageNum={26} title="Experiment 1 — Clean Signal (Ideal Channel)">
        <p>
          Load <strong>Preset 1: Clean (Ideal)</strong> (<span className="font-mono">AWGN Off</span>,{' '}
          <span className="font-mono">0 dB</span> attenuation) and press <strong>Start Simulation</strong>:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>Transmitted Waveforms:</strong> AM shows a smooth symmetric envelope varying between{' '}
            <M>0.5 V</M> and <M>1.5 V</M> (<M>μ = 0.5</M>); FM stays rigidly locked at <M>±1.0 V</M> while its cycles
            compress and expand smoothly.
          </li>
          <li>
            <strong>Recovered Signals:</strong> Both AM and FM overlay the gold original <M>4 kHz</M> message closely,
            producing very low NRMSE and very high Output SNR.
          </li>
          <li>
            <strong>Why is clean NRMSE not strictly 0.00%?</strong> Even without channel noise, the discrete-time AM RC
            envelope detector introduces tiny residual sawtooth ripple and finite-window FFT filter skirts, while FM
            central-difference differentiation has small <M>O(dt²)</M> discretization error. Understanding this baseline
            residual helps you separate receiver imperfections from channel noise.
          </li>
        </ul>
      </StageSection>

      {/* STAGE 27 */}
      <StageSection id="stage-27" stageNum={27} title="Experiment 2 — Moderate Noise (Equal-SNR Comparison)">
        <p>
          Load <strong>Preset 2: Moderate Noise</strong> (<span className="font-mono">Equal-SNR Mode</span>,{' '}
          <span className="font-mono">20 dB</span> input SNR, <span className="font-mono">−6 dB</span> attenuation):
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>Fair Comparison:</strong> Both AM and FM experience identical channel SNR conditions from the same
            random seed.
          </li>
          <li>
            <strong>Why FM Wins Here:</strong> Additive noise directly perturbs AM&rsquo;s amplitude envelope, passing
            straight into the recovered audio. In FM, the receiver&rsquo;s hard amplitude limiter erases amplitude noise
            before Hilbert phase differentiation, and the audio LPF rejects high-frequency parabolic phase noise—so FM
            achieves noticeably lower NRMSE and higher Output SNR than conventional AM.
          </li>
        </ul>
      </StageSection>

      {/* STAGE 28 */}
      <StageSection id="stage-28" stageNum={28} title="Experiment 3 — Weak Signal (Path Loss & FM Threshold)">
        <p>
          Load <strong>Preset 3: Weak Signal (Path Loss)</strong> (<span className="font-mono">Weak-Signal Mode</span>,{' '}
          <span className="font-mono">−18 dB</span> attenuation, shared fixed receiver noise floor referenced to{' '}
          <span className="font-mono">20 dB</span> unattenuated carrier):
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>What Happens to Measured SNR:</strong> The <span className="font-mono">−18 dB</span> path loss pulls
            the effective front-end SNR down to roughly <span className="font-mono">~2 dB</span> (signal power barely
            above the fixed thermal noise floor).
          </li>
          <li>
            <strong>FM Threshold Breakdown:</strong> Inspect the <strong>AM vs FM Comparison</strong> sweep curve—as
            effective SNR drops below the FM threshold knee, noise-induced <M>±2π</M> phase slips create sharp impulsive
            spikes in the FM discriminator output, causing FM Output SNR to fall rapidly and NRMSE to climb steeply.
            Meanwhile, AM degrades more gradually without a sudden cliff.
          </li>
          <li>
            <strong>Condition Dependence:</strong> Experiment by changing <M>Δf</M> (e.g., <M>5 kHz</M> vs.{' '}
            <M>15 kHz</M>): wider deviation improves high-SNR FM audio fidelity, but widens the IF filter and can shift
            where threshold breakdown begins.
          </li>
        </ul>
      </StageSection>

      {/* STAGE 29 */}
      <StageSection id="stage-29" stageNum={29} title="Interpreting the AM vs. FM Engineering Trade-Off">
        <p>
          Neither AM nor FM is universally &ldquo;better.&rdquo; Good communication engineers choose the modulation that
          best fits the link budget, spectrum allocation, receiver budget, and coverage geometry:
        </p>

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[#1E293B]">
          <table className="w-full min-w-[540px] text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 dark:bg-[#0D1424] text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-[#1E293B]">
                <th className="py-2.5 px-3 font-semibold">Criterion</th>
                <th className="py-2.5 px-3 font-semibold text-blue-600 dark:text-blue-400">Conventional AM (DSB-LC)</th>
                <th className="py-2.5 px-3 font-semibold text-emerald-600 dark:text-emerald-400">Wideband FM</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 dark:divide-[#1B2436] bg-white dark:bg-[#101726]">
              <tr>
                <td className="py-2 px-3 font-semibold">Power Efficiency</td>
                <td className="py-2 px-3">Low (≤ 33.3% single-tone; carrier consumes majority of power)</td>
                <td className="py-2 px-3">Constant envelope; enables high-efficiency Class-C RF amplifiers</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold">Spectrum / Bandwidth</td>
                <td className="py-2 px-3">Compact (<M>B_T = 2W</M>) — fits crowded lower-frequency bands</td>
                <td className="py-2 px-3">Wide (<M>B_T ≈ 2(Δf + W)</M>) — requires VHF/UHF spectrum</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold">Noise Immunity (Good Signal)</td>
                <td className="py-2 px-3">Moderate — amplitude noise passes directly through envelope detector</td>
                <td className="py-2 px-3">Superior — limiter + wideband processing gain (<M>∝ β²</M>)</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold">Weak-Signal Behavior</td>
                <td className="py-2 px-3">Graceful degradation; speech remains intelligible deep into noise</td>
                <td className="py-2 px-3">Sharp threshold cliff; impulsive click noise degrades audio rapidly</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold">Receiver Complexity &amp; Cost</td>
                <td className="py-2 px-3">Very simple, ultra-low-cost diode envelope detector</td>
                <td className="py-2 px-3">Higher complexity (IF limiter, discriminator or PLL)</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold">Transmitter Complexity</td>
                <td className="py-2 px-3">Requires linear high-power modulation stages</td>
                <td className="py-2 px-3">VCO / reactance modulator with nonlinear efficient PA</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold">Audio Quality</td>
                <td className="py-2 px-3">Voice-grade (narrow channel allocation, sensitive to static)</td>
                <td className="py-2 px-3">High-fidelity music and crisp speech when above threshold</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold">Typical Propagation (Real Bands)</td>
                <td className="py-2 px-3">MF/HF groundwave &amp; skywave bend over hills for wide regional reach</td>
                <td className="py-2 px-3">VHF line-of-sight; blocked by mountains without hilltop repeaters</td>
              </tr>
            </tbody>
          </table>
        </div>
      </StageSection>

      {/* STAGE 30 */}
      <StageSection id="stage-30" stageNum={30} title="Applying the Results to Ethiopia (Illustrative Engineering Analysis)">
        <p>
          The <strong>Engineering Decision</strong> tab translates these physical trade-offs into two contrasting
          Ethiopian broadcasting contexts:
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl border border-blue-500/25 bg-blue-500/5 p-3.5 space-y-1.5">
            <div className="font-bold text-blue-600 dark:text-blue-400">
              Scenario A · Wide-Area / Rural Ethiopian Highlands
            </div>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              Mountainous terrain and dispersed rural communities penalize line-of-sight VHF FM, which would require
              multiple hilltop relay sites, diesel/solar backup power, and road access for maintenance. Medium-wave AM
              propagates over terrain via groundwave from fewer sites, degrades gracefully at weak fringe signals (no
              hard FM threshold drop-off), and serves listeners using inexpensive battery-powered receivers.
            </p>
          </div>
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3.5 space-y-1.5">
            <div className="font-bold text-emerald-600 dark:text-emerald-400">
              Scenario B · Urban / Community Radio (e.g., Addis Ababa, Hawassa, Bahir Dar)
            </div>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              Dense urban populations sit well inside line-of-sight coverage from a single elevated transmitter with
              reliable grid power, keeping receivers comfortably above FM threshold. Here FM shines: strong immunity to
              urban electrical interference (motors, power lines, ignition noise), superior music/speech audio fidelity,
              and widespread FM-capable mobile phones and compact radios.
            </p>
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0D1424] px-3.5 py-2.5 text-[11.5px] text-slate-600 dark:text-slate-400">
          <strong>Scope &amp; Assumption Transparency <em>(Project Application Beyond Lecture Slides)</em>:</strong> This
          Ethiopian deployment analysis and TCO model extend the Chapter 3–4 modulation theory into an applied
          engineering decision exercise. All site counts, electricity tariffs, CAPEX/OPEX figures, and consumer receiver
          populations (e.g., 5,000 rural / 20,000 urban) in the Engineering Decision tab are{' '}
          <strong>editable illustrative engineering assumptions</strong> for comparative sensitivity analysis—not
          audited market quotations or official regulatory datasets.
        </div>
      </StageSection>

      {/* ================================================================= */}
      {/* PART VIII — FORMULA REFERENCE & KNOWLEDGE CHECK                   */}
      {/* ================================================================= */}
      <PartBanner
        id="part-8"
        partNumber="PART VIII"
        title="Formula Reference and Knowledge Check"
        subtitle="Complete 17-category Chapter 3 & Chapter 4 quick-reference sheet and final synthesis review."
      />

      {/* STAGE 31 */}
      <StageSection id="stage-31" stageNum={31} title="Complete Formula Reference Sheet">
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[#1E293B]">
          <table className="w-full min-w-[680px] text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 dark:bg-[#0D1424] text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-[#1E293B]">
                <th className="py-2.5 px-2.5 font-semibold w-8">#</th>
                <th className="py-2.5 px-2.5 font-semibold">Category</th>
                <th className="py-2.5 px-2.5 font-semibold">Equation</th>
                <th className="py-2.5 px-2.5 font-semibold">Symbols &amp; Units</th>
                <th className="py-2.5 px-2.5 font-semibold">Conditions / Assumptions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 dark:divide-[#1B2436] bg-white dark:bg-[#101726]">
              <tr>
                <td className="py-2 px-2.5 font-mono text-slate-400">1</td>
                <td className="py-2 px-2.5 font-semibold">Message Signal</td>
                <td className="py-2 px-2.5 font-serif whitespace-nowrap">m(t) = A<sub>m</sub> cos(2π f<sub>m</sub> t), &nbsp; P<sub>m</sub> = E[m²(t)]</td>
                <td className="py-2 px-2.5">A<sub>m</sub> [V], f<sub>m</sub>, W = B<sub>m</sub> [Hz], P<sub>m</sub> [W]</td>
                <td className="py-2 px-2.5">Single-tone: P<sub>m</sub> = A<sub>m</sub>²/2 (1 Ω load); WSS zero-mean in Ch. 4</td>
              </tr>
              <tr>
                <td className="py-2 px-2.5 font-mono text-slate-400">2</td>
                <td className="py-2 px-2.5 font-semibold">Conventional AM</td>
                <td className="py-2 px-2.5 font-serif whitespace-nowrap">s<sub>AM</sub>(t) = A<sub>c</sub>[1 + k<sub>a</sub> m(t)] cos(2π f<sub>c</sub> t)</td>
                <td className="py-2 px-2.5">A<sub>c</sub> [V], k<sub>a</sub> [V⁻¹], f<sub>c</sub> [Hz]</td>
                <td className="py-2 px-2.5">Ch. 3 linear condition: |k<sub>a</sub> m(t)| &lt; 1 (limit ≤ 1) for envelope detection</td>
              </tr>
              <tr>
                <td className="py-2 px-2.5 font-mono text-slate-400">3</td>
                <td className="py-2 px-2.5 font-semibold">AM Modulation Index</td>
                <td className="py-2 px-2.5 font-serif whitespace-nowrap">μ = k<sub>a</sub> m<sub>p</sub> = (A<sub>max</sub> − A<sub>min</sub>) / (A<sub>max</sub> + A<sub>min</sub>)</td>
                <td className="py-2 px-2.5">μ [dimensionless], m<sub>p</sub>, A<sub>max</sub>, A<sub>min</sub> [V]</td>
                <td className="py-2 px-2.5">Modulation factor / % modulation; second form holds for symmetric tone, 0 ≤ μ ≤ 1</td>
              </tr>
              <tr>
                <td className="py-2 px-2.5 font-mono text-slate-400">4</td>
                <td className="py-2 px-2.5 font-semibold">AM Envelope</td>
                <td className="py-2 px-2.5 font-serif whitespace-nowrap">A<sub>max</sub> = A<sub>c</sub>(1 + μ), &nbsp; A<sub>min</sub> = A<sub>c</sub>(1 − μ)</td>
                <td className="py-2 px-2.5">A<sub>max</sub>, A<sub>min</sub>, A<sub>c</sub> [V]</td>
                <td className="py-2 px-2.5">Undistorted single-tone DSB-LC (μ ≤ 1); RC condition: 1/ω<sub>c</sub> ≪ RC ≪ 1/ω<sub>m</sub></td>
              </tr>
              <tr>
                <td className="py-2 px-2.5 font-mono text-slate-400">5</td>
                <td className="py-2 px-2.5 font-semibold">AM Spectrum &amp; BW</td>
                <td className="py-2 px-2.5 font-serif whitespace-nowrap">S(f) = (A<sub>c</sub>/2)δ(f±f<sub>c</sub>) + (k<sub>a</sub>A<sub>c</sub>/2)M(f±f<sub>c</sub>); &nbsp; B<sub>T</sub> = 2W</td>
                <td className="py-2 px-2.5">B<sub>T</sub> = BW<sub>AM</sub>, W, f<sub>c</sub> [Hz]</td>
                <td className="py-2 px-2.5">Two-sided Fourier form (Ch. 3); f<sub>c</sub> &gt; W; bandwidth efficiency η<sub>Bw</sub> = 50%</td>
              </tr>
              <tr>
                <td className="py-2 px-2.5 font-mono text-slate-400">6</td>
                <td className="py-2 px-2.5 font-semibold">AM Power &amp; Efficiency</td>
                <td className="py-2 px-2.5 font-serif whitespace-nowrap">P<sub>s</sub> = (A<sub>c</sub>²/2)(1 + k<sub>a</sub>²P<sub>m</sub>), &nbsp; η = k<sub>a</sub>²P<sub>m</sub>/(1 + k<sub>a</sub>²P<sub>m</sub>)</td>
                <td className="py-2 px-2.5">P<sub>c</sub> = A<sub>c</sub>²/2, P<sub>USB</sub> = P<sub>LSB</sub> = μ²A<sub>c</sub>²/8 [W]</td>
                <td className="py-2 px-2.5">Single-tone cosine: P<sub>T</sub> = P<sub>c</sub>(1 + μ²/2), η = μ²/(2 + μ²) ≤ 33.3%</td>
              </tr>
              <tr>
                <td className="py-2 px-2.5 font-mono text-slate-400">7</td>
                <td className="py-2 px-2.5 font-semibold">DSB-SC</td>
                <td className="py-2 px-2.5 font-serif whitespace-nowrap">s(t) = A<sub>c</sub>m(t)cos(2πf<sub>c</sub>t), &nbsp; v<sub>o</sub>(t) = ½A<sub>c</sub>A<sub>c</sub>&prime;cos(φ)m(t)</td>
                <td className="py-2 px-2.5">P<sub>s</sub> = (A<sub>c</sub>²/2)P<sub>m</sub> [W], B<sub>T</sub> = 2W [Hz]</td>
                <td className="py-2 px-2.5">100% power efficiency; coherent LO or Costas loop needed; null at φ = ±π/2</td>
              </tr>
              <tr>
                <td className="py-2 px-2.5 font-mono text-slate-400">8</td>
                <td className="py-2 px-2.5 font-semibold">SSB &amp; VSB (Ch. 3)</td>
                <td className="py-2 px-2.5 font-serif whitespace-nowrap">s<sub>SSB</sub> = (A<sub>c</sub>/2)[m cos ∓ m̂ sin]; &nbsp; H(f+f<sub>c</sub>)+H(f−f<sub>c</sub>)=1</td>
                <td className="py-2 px-2.5">B<sub>T,SSB</sub> = W; B<sub>T,VSB</sub> = W + f<sub>v</sub> ≈ 1.25W [Hz]</td>
                <td className="py-2 px-2.5">SSB: − USB / + LSB, P<sub>s</sub> = A<sub>c</sub>²P<sub>m</sub>/4; VSB shaping for |f| ≤ W (Ch. 3 theory)</td>
              </tr>
              <tr>
                <td className="py-2 px-2.5 font-mono text-slate-400">9</td>
                <td className="py-2 px-2.5 font-semibold">FM Instantaneous Freq.</td>
                <td className="py-2 px-2.5 font-serif whitespace-nowrap">f<sub>i</sub>(t) = f<sub>c</sub> + k<sub>f</sub> m(t)</td>
                <td className="py-2 px-2.5">f<sub>i</sub>, f<sub>c</sub> [Hz], k<sub>f</sub> [Hz/V]</td>
                <td className="py-2 px-2.5">Linear frequency modulation; ω<sub>i</sub>(t) = dθ<sub>i</sub>/dt = 2π f<sub>i</sub>(t)</td>
              </tr>
              <tr>
                <td className="py-2 px-2.5 font-mono text-slate-400">10</td>
                <td className="py-2 px-2.5 font-semibold">FM Phase &amp; Signal</td>
                <td className="py-2 px-2.5 font-serif whitespace-nowrap">
                  s<sub>FM</sub>(t) = A<sub>c</sub> cos[2π f<sub>c</sub> t + 2π k<sub>f</sub> <Integral lower="0" upper="t" /> m(τ) dτ]
                </td>
                <td className="py-2 px-2.5">θ<sub>i</sub>(t) [rad], A<sub>c</sub> [V]</td>
                <td className="py-2 px-2.5">Constant power A<sub>c</sub>²/2; single-tone Bessel series ∑ J<sub>n</sub>(β)cos[2π(f<sub>c</sub>+nf<sub>m</sub>)t]</td>
              </tr>
              <tr>
                <td className="py-2 px-2.5 font-mono text-slate-400">11</td>
                <td className="py-2 px-2.5 font-semibold">FM Deviation &amp; Index</td>
                <td className="py-2 px-2.5 font-serif whitespace-nowrap">Δf = k<sub>f</sub> m<sub>p</sub>, &nbsp; β = Δf / f<sub>m</sub></td>
                <td className="py-2 px-2.5">Δf, f<sub>m</sub> [Hz], β [rad / —]</td>
                <td className="py-2 px-2.5">Single-tone: β = Δf/f<sub>m</sub> (NBFM β ≪ 1; WBFM β &gt; 1); PLL locked v = (k<sub>f</sub>/k<sub>v</sub>)m(t)</td>
              </tr>
              <tr>
                <td className="py-2 px-2.5 font-mono text-slate-400">12</td>
                <td className="py-2 px-2.5 font-semibold">Carson&rsquo;s Rule</td>
                <td className="py-2 px-2.5 font-serif whitespace-nowrap">B<sub>T</sub> ≈ 2Δf(1 + 1/β) = 2(Δf + W)</td>
                <td className="py-2 px-2.5">B<sub>T</sub>, Δf, W [Hz]</td>
                <td className="py-2 px-2.5">Ch. 3 simple estimate; Universal Curve preferred for wideband FM (~98% power rule)</td>
              </tr>
              <tr>
                <td className="py-2 px-2.5 font-mono text-slate-400">13</td>
                <td className="py-2 px-2.5 font-semibold">AWGN &amp; Noise Power</td>
                <td className="py-2 px-2.5 font-serif whitespace-nowrap">S<sub>w</sub>(f) = N<sub>0</sub>/2 (2-sided), &nbsp; P<sub>n</sub> = N<sub>0</sub> B = σ²</td>
                <td className="py-2 px-2.5">N<sub>0</sub> [W/Hz], B [Hz], P<sub>n</sub> [W], σ [V]</td>
                <td className="py-2 px-2.5">Ch. 4 Slide 10 (two-sided N<sub>0</sub>/2, R<sub>w</sub>=(N<sub>0</sub>/2)δ) &amp; Slide 26 (one-sided N<sub>0</sub>) both give N<sub>0</sub>B</td>
              </tr>
              <tr>
                <td className="py-2 px-2.5 font-mono text-slate-400">14</td>
                <td className="py-2 px-2.5 font-semibold">Linear &amp; dB SNR</td>
                <td className="py-2 px-2.5 font-serif whitespace-nowrap">SNR = P<sub>s</sub> / P<sub>n</sub>, &nbsp; SNR<sub>dB</sub> = 10 log<sub>10</sub>(SNR)</td>
                <td className="py-2 px-2.5">SNR [linear], SNR<sub>dB</sub> [dB]</td>
                <td className="py-2 px-2.5">Power ratio at a specified receiver node (10 log<sub>10</sub> for power)</td>
              </tr>
              <tr>
                <td className="py-2 px-2.5 font-mono text-slate-400">15</td>
                <td className="py-2 px-2.5 font-semibold">Pre-Detection SNR</td>
                <td className="py-2 px-2.5 font-serif whitespace-nowrap">SNR<sub>pre</sub> = <Frac num={<>P<sub>s</sub></>} den={<>N<sub>0</sub> B<sub>T</sub></>} /></td>
                <td className="py-2 px-2.5">P<sub>s</sub> [W], N<sub>0</sub> [W/Hz], B<sub>T</sub> [Hz]</td>
                <td className="py-2 px-2.5">After IF BPF (width B<sub>T</sub>), before demodulator (Ch. 4 Slide 28 &amp; 34)</td>
              </tr>
              <tr>
                <td className="py-2 px-2.5 font-mono text-slate-400">16</td>
                <td className="py-2 px-2.5 font-semibold">Post-Detection SNR</td>
                <td className="py-2 px-2.5 font-serif whitespace-nowrap">AM: A<sub>c</sub>²k<sub>a</sub>²P<sub>m</sub>/(2N<sub>0</sub>W); &nbsp; FM: 3A<sub>c</sub>²k<sub>f</sub>²P<sub>m</sub>/(2N<sub>0</sub>W³)</td>
                <td className="py-2 px-2.5">DSB-SC: A<sub>c</sub>²P<sub>m</sub>/(2N<sub>0</sub>W); SSB: A<sub>c</sub>²P<sub>m</sub>/(4N<sub>0</sub>W)</td>
                <td className="py-2 px-2.5">Ch. 4 Slide 34 (WSS message, ideal filters, high-SNR / above-threshold)</td>
              </tr>
              <tr>
                <td className="py-2 px-2.5 font-mono text-slate-400">17</td>
                <td className="py-2 px-2.5 font-semibold">Figure of Merit</td>
                <td className="py-2 px-2.5 font-serif whitespace-nowrap">F = SNR<sub>post</sub> / SNR<sub>ref</sub>, &nbsp; SNR<sub>ref</sub> = P<sub>s</sub> / (N<sub>0</sub> W)</td>
                <td className="py-2 px-2.5">F [dimensionless]</td>
                <td className="py-2 px-2.5">Ch. 4 Slide 34: DSB-SC/SSB = 1; AM = k<sub>a</sub>²P<sub>m</sub>/(1+k<sub>a</sub>²P<sub>m</sub>); FM ≈ (3/4)(B<sub>T</sub>/W)² (single-tone: 3β²/2)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </StageSection>

      {/* STAGE 32 */}
      <StageSection id="stage-32" stageNum={32} title="Synthesis Knowledge Check">
        <p>
          In addition to the inline checks embedded in earlier parts, test your end-to-end grasp of how Chapter 3,
          Chapter 4, and the simulator fit together:
        </p>

        <KnowledgeCheck
          question="In the receiver block diagram, where is pre-detection SNR (SNR_pre = Ps / (N0 BT)) measured?"
          options={[
            'Directly at the microphone output before modulation',
            'Immediately after the RF/IF bandpass filter (bandwidth BT) and before the demodulator',
            'At the loudspeaker output after the baseband low-pass filter',
            'Inside the transmitter power amplifier before the antenna',
          ]}
          correctIndex={1}
          explanation="Pre-detection SNR evaluates signal-to-noise ratio in the passband of width BT right after the IF bandpass filter, before the demodulator extracts the baseband message."
        />

        <KnowledgeCheck
          question="Why can wideband FM audio quality suddenly collapse below AM quality under severe path attenuation in the Weak-Signal preset?"
          options={[
            'FM antennas stop receiving signals below 10 dB',
            'The FM modulator automatically switches to zero deviation Δf = 0',
            'Below the FM threshold region, noise triggers ±2π phase slips whose derivative produces broadband impulsive click noise that overwhelms the baseband output',
            'AM uses a wider RF bandwidth than wideband FM, collecting less noise',
          ]}
          correctIndex={2}
          explanation="Once noise magnitude approaches the carrier amplitude, random phase encirclements create ±2π jumps. Differentiating those jumps injects sharp broadband clicks through the audio LPF, causing a steeper drop than AM's gradual degradation."
        />

        <KnowledgeCheck
          question="Suppose you increase FM frequency deviation Δf from 5 kHz to 15 kHz while keeping fm = 4 kHz in a strong 25 dB channel. What happens?"
          options={[
            'β increases from 1.25 to 3.75, Carson bandwidth widens from 18 kHz to 38 kHz, and above-threshold FM Output SNR improves',
            'Carson bandwidth shrinks to 8 kHz because the carrier amplitude stays constant',
            'FM becomes overmodulated and suffers diode envelope folding',
            'Transmitted power triples because deviation increases carrier voltage',
          ]}
          correctIndex={0}
          explanation="FM maintains constant power Ac²/2 regardless of Δf. Tripling Δf triples β = Δf/fm, expands Carson's bandwidth 2(Δf + fm) to 38 kHz, and yields stronger wideband noise suppression as long as the receiver stays above threshold."
        />
      </StageSection>
    </div>
  );
}
