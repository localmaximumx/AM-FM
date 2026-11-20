# AM/FM LAB — Interactive Communication Systems Simulator

[![Live Demo](https://img.shields.io/badge/Live%20Demo-am--fm--simulator.vercel.app-000000?style=for-the-badge&logo=vercel)](https://am-fm-simulator.vercel.app)

**Live Simulator:** [https://am-fm-simulator.vercel.app](https://am-fm-simulator.vercel.app)

An interactive Electrical & Computer Engineering (ECE) communication systems laboratory simulator built with React, TypeScript, Vite, Tailwind CSS, HTML5 Canvas, Recharts, and Vitest.

## What the Simulator Does

AM/FM LAB models an end-to-end discrete-time analog communication chain for both **Amplitude Modulation (AM)** and **Frequency Modulation (FM)** using a shared baseband message signal $m(t)$:

1. **Signal Generation**: Synthesizes Sine, Square, Triangle, or Sawtooth baseband signals ($f_m \in [3, 5]\text{ kHz}$, default $4\text{ kHz}$) and a high-frequency carrier ($f_c \in [50, 200]\text{ kHz}$, default $100\text{ kHz}$) at sampling rate $f_s = 1\text{ MHz}$ ($N = 8192$ samples) with Nyquist validation.
2. **Modulation**:
   - **AM**: Conventional DSB-LC ($s_{AM}(t) = A_c[1 + \mu m_n(t)]\cos(2\pi f_c t)$) and DSB-SC ($A_c m_n(t)\cos(2\pi f_c t)$), supporting under-, critical-, and over-modulation ($\mu \in [0, 1.5]$).
   - **FM**: Angle modulation via trapezoidal phase integration with configurable peak frequency deviation $\Delta f \in [1, 25]\text{ kHz}$, instantaneous frequency tracking $f_i(t)$, Carson's bandwidth rule, and Bessel sideband coefficients.
3. **Channel & AWGN Modeling**: Deterministic seeded Box-Muller AWGN and path attenuation ($\alpha = 10^{A/20}$) with two explicit experimental modes:
   - **Equal-SNR Mode**: Scales noise to each attenuated signal power so AM and FM are evaluated at identical measured received channel SNR.
   - **Weak-Signal Mode (Shared Fixed Noise Floor)**: Applies the exact same absolute receiver thermal noise variance (referenced to common carrier power $A_c^2 / 2$ at $0\text{ dB}$ path loss) to both AM and FM so path attenuation directly lowers received SNR.
4. **Demodulation & Spectral Analysis**:
   - **AM Receiver**: Pre-detection IF bandpass filter, diode rectifier (half-wave/full-wave), RC peak-holding envelope detector ($\tau = RC$), post-RC smoothing LPF, and DC removal (coherent product detector for DSB-SC).
   - **FM Receiver**: Pre-detection IF bandpass filter, AGC + amplitude limiter, post-limiter IF filter, FFT-based Hilbert analytic signal, phase unwrapping, central-difference differentiation, and audio LPF.
   - **Analysis**: Radix-2 Cooley-Tukey FFT spectrum analyzer, recovery error metrics (MSE, RMSE, NRMSE %, Output SNR), and a 21-point live SNR sweep ($-10$ to $40\text{ dB}$).
5. **Ethiopian Engineering Case Study**: Illustrative Rural Highlands and Urban Community broadcasting scenarios, editable 5-year TCO calculator separating Infrastructure CAPEX/OPEX from Consumer Receiver Distribution costs, and a dynamic weighted multi-criteria decision matrix.

---

## Quick Start & Scripts

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

- `npm run dev` — Start Vite development server on port 3000
- `npm run build` — Build production bundle (`dist/`)
- `npm run lint` — TypeScript type check (`tsc --noEmit`)
- `npm test` — Run the complete Vitest DSP and integration test suite

---

## How to Use the Simulator

The application is organized into three modules in the left sidebar:

### 1. Simulation Lab
1. **Configure Message & Modulation**: Choose **AM** or **FM**, select waveform type, message frequency $f_m$ (3–5 kHz), carrier frequency $f_c$, and modulation index $\mu$ or frequency deviation $\Delta f$. Expand *Advanced Sampling & Amplitude Settings* to adjust $f_s$, $A_m$, or $A_c$.
2. **Select a Channel Condition**: Click one of the three presets (**1. Clean (Ideal)**, **2. Moderate Noise**, **3. Weak Signal (Path Loss)**) or manually tune attenuation, AWGN toggle, SNR, and comparison mode (*Equal-SNR* vs. *Weak-Signal*).
3. **Start & Observe Waveforms**: The simulator opens in **Idle** state displaying the initial precomputed window. Click **Start Simulation** to run smooth, frame-locked HTML5 Canvas oscilloscope playback across all three plots (100 μs RF carrier zoom + 1.2 ms baseband recovered/original windows). Use **Pause**, **Resume**, and **Reset** at any time.
4. **Compare Recovery & Metrics**: Inspect Measured RX SNR, Output SNR, NRMSE (%), transmit efficiency / Carson bandwidth, FM threshold analysis (separating the ~10 dB theoretical reference from measured recovery degradation), and the FFT spectrum. Hover, focus, or tap any `?` icon for concise formula-backed explanations.

### 2. AM vs FM Comparison
- Review the side-by-side technical comparison table at your active Simulation Lab parameters.
- Inspect the 21-point **Measured Recovery Error (NRMSE %) / Output SNR (dB)** sweep across $-10$ to $40\text{ dB}$ received channel SNR, with separate markers for the ~10 dB theoretical FM reference and your actual measured operating point.
- Inspect the live **Hand Calculation Verification** panels below the comparison table.

### 3. Engineering Decision
- Compare the two illustrative Ethiopian broadcasting scenarios (**Rural Highlands & Regional Coverage** and **Urban Community Broadcasting**).
- Edit any infrastructure cost, electricity tariff, site count, or estimated receiver population input to update Infrastructure CAPEX, 5-Year Infrastructure OPEX, Consumer Receiver Distribution Cost, and Combined 5-Year Total in real time.
- Adjust the five weighted decision sliders (with zero-weight protection and automatic normalization) to inspect how the scores and dynamically generated recommendations respond.

---

## Independent Hand-Calculation Checks

Both checks are computed live in **AM vs FM Comparison → Hand Calculation Verification** and compare analytical hand calculations against numerically observed extrema from the discrete-time DSP arrays within explicit tolerances.

### Check 1: AM Modulation Index (Envelope Method, DSB-LC)
- **Default Given Values**: $A_c = 1.00\text{ V}$, $\mu = 0.50$, $f_m = 4.0\text{ kHz}$, $f_c = 100\text{ kHz}$, $f_s = 1\text{ MHz}$
- **Formulas**:
  - $V_{\max} = A_c(1 + \mu)$
  - $V_{\min} = A_c(1 - \mu)$
  - $\mu = \dfrac{V_{\max} - V_{\min}}{V_{\max} + V_{\min}}$
- **Substitution & Hand Result**:
  - $V_{\max} = 1.00(1 + 0.50) = 1.5000\text{ V}$
  - $V_{\min} = 1.00(1 - 0.50) = 0.5000\text{ V}$
  - $\mu = \dfrac{1.5000 - 0.5000}{1.5000 + 0.5000} = 0.5000$
- **Simulator Verification**: Compares theoretical envelope values against discrete-time extrema sampled directly from the computed envelope array (`amMod.upperEnvelope`), reporting agreement only within $\pm 0.005$ tolerance (and explicitly flagging DSB-SC or $\mu > 1$ overmodulation).

### Check 2: FM Modulation Index ($\beta$) & Carson Bandwidth
- **Default Given Values**: $\Delta f = 5.0\text{ kHz}$, $f_m = 4.0\text{ kHz}$
- **Formulas**:
  - $\beta = \dfrac{\Delta f}{f_m}$
  - $BW_{\text{Carson}} \approx 2(\Delta f + f_m)$
- **Substitution & Hand Result**:
  - $\beta = \dfrac{5.0}{4.0} = 1.2500$
  - $BW_{\text{Carson}} \approx 2(5.0 + 4.0) = 18.00\text{ kHz}$
- **Simulator Verification**: Compares hand results against both the engine outputs and the numerically observed peak deviation $\max |f_i(t) - f_c|$ from `fmMod.instantaneousFreqHz` within $\pm 0.01$ ($\beta$) and $\pm 0.05\text{ kHz}$ ($BW$).

---

## Important Modelling Assumptions & Limitations

- **Scaled Educational Frequencies**: Message frequencies ($3\text{–}5\text{ kHz}$) and carrier frequencies ($50\text{–}200\text{ kHz}$, default $100\text{ kHz}$) are chosen for clear discrete-time Nyquist visualization rather than real ITU Medium Wave ($535\text{–}1605\text{ kHz}$) or VHF FM ($88\text{–}108\text{ MHz}$) broadcast bands.
- **Discrete-Time Envelope & Filter Models**: Filters use zero-phase FFT-domain filtering over a finite $N$-sample window; steady-state recovery metrics trim 5% at each edge to exclude boundary transients. Overmodulation ($\mu > 1$) naturally causes envelope folding in the diode detector.
- **FM Threshold Behaviour**: The $\sim 10\text{ dB}$ figure is a textbook IF reference benchmark. Actual measured click onset in the simulator depends on receiver IF bandwidth ($B_{\text{IF}}$), limiter/discriminator implementation, and broadband vs. in-band noise power. No artificial collapse is injected.
- **Illustrative Ethiopian Scenarios & Cost Defaults**: Site counts (e.g., 3 rural FM repeaters), geographic analogies (e.g., elevated urban ridges), cost figures, electricity tariffs, engineering-judgement matrix scores, and default consumer receiver populations (**5,000 rural**, **20,000 urban**) are **illustrative assumptions**, not verified Ethiopian RF propagation surveys, market studies, or vendor procurement quotations.

---

## AI Assistance & Independent Validation Statement (Template)

> *Replace bracketed fields before academic submission:*
>
> **AI Assistance Disclosure**: Portions of the user interface, visualization tooling, and code refactoring for this simulator were developed with assistance from an AI coding assistant. All DSP equations, modulation/demodulation algorithms, channel fairness models, cost assumptions, and engineering conclusions were reviewed and independently validated by **[Student / Team Name]**.
>
> **Independent Validation Summary**:
> - Verified automated Vitest suite (`npm test`): **[Pass / Date]**.
> - Verified TypeScript compilation (`npm run lint`) and production build (`npm run build`): **[Pass / Date]**.
> - Independently confirmed AM envelope modulation index ($\mu = 0.50$) and FM Carson bandwidth ($\beta = 1.25, BW = 18\text{ kHz}$) by hand calculation against live simulator outputs: **[Verified / Date]**.
> - Manually tested Start, Pause, Resume, Reset, all three channel presets, weak-signal noise fairness, and dynamic weighted decision matrix updates in the browser: **[Verified / Date]**.

---

## Required Experiment Screenshots Checklist

Use this checklist when capturing figures for the laboratory report:

- [ ] **Experiment 1 — Clean (Ideal) Channel** (`AWGN Off`, `0 dB` attenuation):
  - Capture **Simulation Lab** showing AM and FM transmitted 100 μs carrier zoom, recovered vs. original 1.2 ms overlay (minimal NRMSE), and FFT spectrum.
- [ ] **Experiment 2 — Moderate Noise** (`Equal-SNR`, `20 dB` input SNR, `0 dB` attenuation):
  - Capture **Simulation Lab** (both AM and FM views) and **AM vs FM Comparison** showing FM's higher Output SNR / lower NRMSE above threshold and the live **Hand Calculation Verification** table.
- [ ] **Experiment 3 — Weak Signal (Path Loss)** (`Weak-Signal` shared noise floor, `20 dB` ref SNR, `-18 dB` attenuation → `~2 dB` measured received SNR):
  - Capture **Simulation Lab** (FM view showing theoretical reference vs. measured degradation) and **AM vs FM Comparison** (showing the operating point moved to ~2 dB on the high-resolution SNR sweep).
- [ ] **Bonus / Decision Matrix Check** (Optional for report completeness):
  - Capture **Engineering Decision** showing Infrastructure vs. Consumer Receiver Distribution 5-year TCO and the weighted matrix recommendation updating when weights change.
