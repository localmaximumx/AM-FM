# AM/FM LAB — Interactive Communication Systems Simulator

An interactive Electrical & Computer Engineering (ECE) laboratory simulator built with React, TypeScript, Vite, Tailwind CSS, Recharts, and Vitest.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Scripts

- `npm run dev` — Start Vite development server on port 3000
- `npm run build` — Build production bundle (`dist/`)
- `npm run lint` — TypeScript type check (`tsc --noEmit`)
- `npm test` — Run all Vitest DSP and integration tests

## Modules

1. **Overview** — System block diagram (AM & FM paths), live waveform preview, KPI summary, quick experiments, and 3 experiment presets.
2. **Signal Generator** — Discrete-time message $m(t)$ (Sine, Square, Triangle, Sawtooth; 3–5 kHz) and carrier $c(t)$ (50–200 kHz) with configurable sampling frequency $f_s$, sample count $N$, and Nyquist aliasing validation.
3. **AM Modulation** — Conventional DSB-LC and DSB-SC modulation with adjustable modulation index $\mu \in [0, 1.5]$, demonstrating under-modulation, 100% modulation, overmodulation distortion, and diode RC envelope detection.
4. **FM Modulation** — Frequency modulation via numerical trapezoidal phase integration, instantaneous frequency tracking $f_i(t)$, Carson's rule bandwidth $BW_{FM} \approx 2(\Delta f + f_m)$, Bessel sideband coefficients $J_n(\beta)$, and frequency discrimination.
5. **Channel & Noise** — Path attenuation ($\alpha = 10^{A/20}$) and deterministic seeded Box-Muller AWGN ($n(t) \sim \mathcal{N}(0, \sigma^2)$) with live sample histogram vs. theoretical Gaussian PDF overlay.
6. **Receiver** — Side-by-side AM envelope detector (half-wave/full-wave rectifier, tunable $\tau = RC$) and FM frequency discriminator (IF bandpass, limiter, analytic Hilbert phase unwrapping, differentiation, audio LPF).
7. **Signal Analysis** — Radix-2 Cooley-Tukey FFT spectrum analyzer (Rectangular, Hann, Hamming, Blackman windows; Linear V and dBV scales), recovery error waveform, and MSE / RMSE / NRMSE / Output SNR metrics.
8. **AM vs FM** — Live NRMSE-vs-SNR sweep curve, technical comparison, Ethiopian rural & urban broadcasting scenarios, and an editable 5-year Total Cost of Ownership (TCO) calculator with clearly labeled illustrative defaults.

## Signal Processing Methods & Known Limitations

- **AM Demodulation**: Uses a diode peak-holding RC envelope detector followed by zero-phase post-RC smoothing and DC blocking. Overmodulation ($\mu > 1$) naturally causes envelope folding distortion.
- **FM Demodulation**: Uses a zero-phase IF bandpass filter, amplitude limiter, post-limiter bandpass, FFT-based Hilbert analytic signal, phase unwrapping, central-difference phase differentiation, and post-detection audio LPF. Below ~10 dB SNR, in-band noise induces $2\pi$ phase slips (FM threshold clicks).
- **Scale Note**: Message tones (3–5 kHz) and 100 kHz carrier are scaled educational test frequencies chosen for clear discrete-time visualization rather than ITU MW/VHF broadcast frequency allocations.
- **TCO Assumptions**: Default 5-year TCO values are illustrative engineering assumptions and should be replaced with verified local quotations for procurement decisions.
