# AM/FM LAB — Interactive Communication Systems Simulator

[![Live Demo](https://img.shields.io/badge/Live%20Demo-am--fm--simulator.vercel.app-10b981?style=for-the-badge&logo=vercel)](https://am-fm-simulator.vercel.app)
[![React](https://img.shields.io/badge/React-19-61dafb?style=for-the-badge&logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.0-3178c6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-8.3-646cff?style=for-the-badge&logo=vite)](https://vite.dev)
[![Vitest](https://img.shields.io/badge/Tested%20with-Vitest-6e9f18?style=for-the-badge&logo=vitest)](https://vitest.dev)

> 🌍 **Live Simulator**: [https://am-fm-simulator.vercel.app](https://am-fm-simulator.vercel.app)  
> 📡 **Mission**: Bridging textbook analog communication theory and real-time DSP behavior through an interactive browser-based oscilloscope, spectrum analyzer, and engineering trade-off laboratory.

---

## 🎯 Why AM/FM LAB?

Understanding analog modulation requires seeing how equations behave under real channel impairments—not just reading static diagrams:

- 🔬 **Lab Hardware Scarcity**: Physical RF signal generators, spectrum analyzers, and multi-channel oscilloscopes are expensive and often inaccessible outside university hours.
- 📉 **Static Theory vs. Dynamic Behavior**: Phenomena like AM envelope folding ($\mu > 1$), FM threshold click onset, and Carson's bandwidth expansion are difficult to intuit without live parameter sweeps.
- 🌍 **Infrastructure Decision-Making**: Broadcasting engineers evaluating AM vs. FM deployments (such as rural highlands vs. urban community coverage in Ethiopia) need quantitative 5-year TCO and weighted multi-criteria models alongside RF performance metrics.

**AM/FM LAB** solves this by running a deterministic, discrete-time DSP engine ($f_s = 1\text{ MHz}$, $N = 8192$ samples) directly in the browser with frame-locked HTML5 Canvas oscilloscopes and live spectral analysis.

---

## 🌐 Live Access

| Resource | Link | Description |
| :--- | :--- | :--- |
| **🚀 Live Simulator** | [am-fm-simulator.vercel.app](https://am-fm-simulator.vercel.app) | Full interactive DSP lab, oscilloscope playback, and FFT analyzer |
| **📄 Academic Reports** | [`Academic_Reports/`](./Academic_Reports) | Ethiopian broadcasting use cases, cost/complexity analysis, and engineering decision docs (PDF & DOCX) |

---

## 🌟 Key Features

### 1. Signal Synthesis & Voice Transmission
- **Baseband Waveform Generator**: Synthesizes Sine, Square, Triangle, and Sawtooth message signals ($f_m \in [3, 5]\text{ kHz}$, default $4\text{ kHz}$) with high-frequency carriers ($f_c \in [50, 200]\text{ kHz}$, default $100\text{ kHz}$) and automatic Nyquist validation.
- **Live Voice Transmission**: Microphone capture pipeline (`src/simulation/voice.ts`) for modulating and recovering real audio through the simulated AM/FM chain.

### 2. AM & FM Modulation Engine
- **Amplitude Modulation (AM)**: Supports conventional **DSB-LC** ($s_{\text{AM}}(t) = A_c[1 + \mu m_n(t)]\cos(2\pi f_c t)$) and **DSB-SC** ($A_c m_n(t)\cos(2\pi f_c t)$), covering under-, critical-, and over-modulation ($\mu \in [0, 1.5]$).
- **Frequency Modulation (FM)**: Angle modulation via trapezoidal phase integration with configurable peak deviation ($\Delta f \in [1, 25]\text{ kHz}$), instantaneous frequency tracking $f_i(t)$, Carson's bandwidth calculation, and Bessel sideband coefficients.

### 3. Deterministic Channel & Fairness Modes
- **Seeded AWGN & Path Loss**: Deterministic Box-Muller Additive White Gaussian Noise and path attenuation ($\alpha = 10^{A/20}$).
- **Equal-SNR Mode**: Scales noise to each attenuated signal power so AM and FM are compared at identical measured received channel SNR.
- **Weak-Signal Mode (Shared Fixed Noise Floor)**: Applies a common thermal noise variance (referenced to $A_c^2 / 2$ at $0\text{ dB}$ path loss) so attenuation directly degrades received SNR.

### 4. Demodulation, FFT & Performance Analytics
- **AM Receiver**: Pre-detection IF bandpass filter, half/full-wave rectifier, RC peak-holding envelope detector, smoothing LPF, and DC removal (plus coherent product detection for DSB-SC).
- **FM Receiver**: IF bandpass filter, AGC + amplitude limiter, post-limiter filter, FFT-based Hilbert analytic signal, phase unwrapping, central-difference differentiation, and audio LPF.
- **Real-Time Telemetry**: Radix-2 Cooley-Tukey FFT spectrum analyzer, recovery error metrics (MSE, RMSE, NRMSE %, Output SNR), and a 21-point SNR sweep ($-10\text{ dB}$ to $40\text{ dB}$).

### 5. Engineering Assessment & Learning Modules *(Configurable)*
- **Ethiopian Broadcasting Case Study**: Compares Rural Highlands vs. Urban Community deployments with an editable 5-year TCO calculator (CAPEX, OPEX, Consumer Receiver Distribution) and a dynamic weighted decision matrix.
- **Interactive Learning Guide**: Step-by-step visual walkthroughs of modulation theory.
- *Note: Toggleable in `src/config/features.ts` via `FEATURE_FLAGS` (`showSidebar`, `showLearningGuide`, `showEngineeringAssessment`).*

---

## 🏗️ System Architecture & DSP Pipeline

```text
┌────────────────────┐     ┌─────────────────────┐     ┌──────────────────────────┐
│  Baseband Source   │────▶│  AM / FM Modulator  │────▶│  Channel & AWGN Model    │
│ • Sine/Sq/Tri/Saw  │     │ • DSB-LC / DSB-SC   │     │ • Path Attenuation (dB)  │
│ • Live Mic Voice   │     │ • Trapezoidal FM    │     │ • Seeded Box-Muller AWGN │
└────────────────────┘     └─────────────────────┘     └────────────┬─────────────┘
                                                                    │
┌────────────────────┐     ┌─────────────────────┐                  │
│  Visualizations    │◀────│  Receiver & DSP     │◀─────────────────┘
│ • HTML5 Oscilloscope│    │ • AM Envelope / Prod│
│ • Radix-2 FFT Plot │     │ • FM Hilbert Discrim│
│ • 21-pt SNR Sweep  │     │ • NRMSE & Out SNR   │
└────────────────────┘     └─────────────────────┘
```

### Project Structure
```text
├── Academic_Reports/      # Ethiopian broadcasting & engineering decision reports (PDF/DOCX)
├── public/assets/         # Reference chapters and UI design assets
├── src/
│   ├── components/
│   │   ├── assessment/    # TCO, complexity matrix, and use-case tabs
│   │   ├── charts/        # OscilloscopeCanvas, SpectrumChart, SNRSweepChart, TCOChart
│   │   ├── guide/         # Interactive learning guide components
│   │   ├── lab/           # Modulation pipeline, voice transmission, performance views
│   │   └── layout/        # Header, Sidebar, Modals
│   ├── config/            # Feature flags (src/config/features.ts)
│   ├── hooks/             # Simulation state provider (useSimulation.tsx)
│   ├── pages/             # SimulationLab, EngineeringAssessment, LearningGuide, etc.
│   ├── simulation/        # Core DSP engine (am, fm, channel, demodulation, fft, filters, voice, tco)
│   └── tests/             # Vitest unit & integration suite (9 test files)
└── package.json
```

---

## 🔒 Security & Environment Configuration

- **Zero Hardcoded Secrets**: Sensitive keys are never committed; `.env*` files are excluded via `.gitignore`.
- **Client-Side DSP Execution**: All signal synthesis, modulation, filtering, and FFT calculations execute locally in the browser with no external data persistence.
- **Environment Template**: Copy `.env.example` if configuring optional server-side AI capabilities:
  ```env
  GEMINI_API_KEY="MY_GEMINI_API_KEY"
  APP_URL="MY_APP_URL"
  ```

---

## 🚀 Quickstart

### Prerequisites
- **Node.js** 18+ (or **Bun**)

### 3-Step Setup
```bash
# 1. Clone the repository
git clone https://github.com/localmaximumx/AM-FM.git
cd AM-FM

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```
Open **`http://localhost:3000`** in your browser.

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Vite development server on port `3000` |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm test` | Run the full Vitest DSP & integration test suite |

---

## ⚠️ Modelling Assumptions

- **Scaled Educational Frequencies**: Baseband ($3\text{–}5\text{ kHz}$) and carrier ($50\text{–}200\text{ kHz}$) frequencies are scaled for clear discrete-time Nyquist visualization rather than ITU MW ($535\text{–}1605\text{ kHz}$) or VHF FM ($88\text{–}108\text{ MHz}$) bands.
- **Finite-Window Filtering**: Filters use zero-phase FFT-domain filtering over $N = 8192$ samples; steady-state recovery metrics trim 5% from each edge to exclude boundary transients.
- **Illustrative TCO Defaults**: Ethiopian site counts, electricity tariffs, and receiver populations (5,000 rural / 20,000 urban) are editable educational assumptions rather than procurement quotes.

---

## 📄 License

Distributed under the **Apache-2.0** License.
