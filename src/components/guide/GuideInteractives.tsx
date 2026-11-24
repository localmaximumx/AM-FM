import React, { useMemo, useState } from 'react';
import { Calculator, Sliders } from 'lucide-react';

/**
 * Compact, real-math interactive educational widgets embedded inside the Learning Guide.
 * All waveforms and numerical readouts are computed directly from exact equations.
 */

function buildSvgPath(
  fn: (u: number) => number,
  x0: number,
  width: number,
  yCenter: number,
  yScale: number,
  steps = 260
): string {
  const parts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const x = x0 + u * width;
    const y = yCenter - fn(u) * yScale;
    parts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return parts.join(' ');
}

/** 1. Interactive AM Modulation Index Explorer */
export function AMIndexExplorer() {
  const [mu, setMu] = useState(0.5);
  const ac = 1.0;

  const regime =
    mu > 1.001
      ? { label: 'Over-Modulated (μ > 1)', tone: 'text-red-500 border-red-500/40 bg-red-500/10' }
      : Math.abs(mu - 1.0) < 0.015
        ? { label: '100% Critical Modulation (μ = 1)', tone: 'text-emerald-500 border-emerald-500/40 bg-emerald-500/10' }
        : { label: 'Under-Modulated (μ < 1)', tone: 'text-blue-500 border-blue-500/40 bg-blue-500/10' };

  const efficiencyPct = ((mu * mu) / (2 + mu * mu)) * 100;
  const aMax = ac * (1 + mu);
  const aMin = ac * (1 - mu);

  const { wave, envPos, envNeg } = useMemo(() => {
    const scale = 42 / Math.max(2.5, 1 + mu);
    return {
      wave: buildSvgPath(
        (u) => (1 + mu * Math.cos(2 * Math.PI * 2 * u)) * Math.cos(2 * Math.PI * 28 * u),
        12, 496, 68, scale, 360
      ),
      envPos: buildSvgPath(
        (u) => Math.abs(1 + mu * Math.cos(2 * Math.PI * 2 * u)),
        12, 496, 68, scale, 200
      ),
      envNeg: buildSvgPath(
        (u) => -Math.abs(1 + mu * Math.cos(2 * Math.PI * 2 * u)),
        12, 496, 68, scale, 200
      ),
    };
  }, [mu]);

  return (
    <div className="my-4 rounded-xl border border-blue-500/25 bg-white dark:bg-[#101726] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
          <Sliders className="h-4 w-4 text-blue-500" />
          <span>Interactive Explorer · AM Modulation Index μ</span>
        </div>
        <span className={`rounded-md border px-2 py-0.5 text-xs font-mono font-semibold ${regime.tone}`}>
          {regime.label}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <label className="text-xs font-mono text-slate-600 dark:text-slate-300 shrink-0">
          μ = <strong className="text-blue-600 dark:text-blue-400">{mu.toFixed(2)}</strong> ({Math.round(mu * 100)}%)
        </label>
        <input
          type="range"
          min={0}
          max={1.5}
          step={0.05}
          value={mu}
          onChange={(e) => setMu(parseFloat(e.target.value))}
          aria-label="AM modulation index mu"
          className="w-full accent-blue-600 cursor-pointer"
        />
      </div>

      <div className="rounded-lg bg-slate-900 dark:bg-[#0B1220] p-2 border border-slate-700/60">
        <svg viewBox="0 0 520 136" className="w-full h-auto" role="img" aria-label="Interactive AM waveform and envelope">
          <line x1="12" y1="68" x2="508" y2="68" stroke="#334155" strokeWidth="1" />
          <path d={wave} fill="none" stroke={mu > 1.001 ? '#EF4444' : '#3B82F6'} strokeWidth="1.25" />
          <path d={envPos} fill="none" stroke="#F59E0B" strokeWidth="1.6" strokeDasharray="4 3" />
          <path d={envNeg} fill="none" stroke="#F59E0B" strokeWidth="1.6" strokeDasharray="4 3" />
        </svg>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
        <div className="rounded-lg bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-[#1E293B] p-2">
          <div className="text-slate-500">Peak Amax</div>
          <div className="font-semibold text-slate-900 dark:text-slate-100">{aMax.toFixed(2)} V</div>
        </div>
        <div className="rounded-lg bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-[#1E293B] p-2">
          <div className="text-slate-500">Min Factor</div>
          <div className={`font-semibold ${aMin < 0 ? 'text-red-500' : 'text-slate-900 dark:text-slate-100'}`}>
            {aMin.toFixed(2)} V
          </div>
        </div>
        <div className="rounded-lg bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-[#1E293B] p-2">
          <div className="text-slate-500">Single-Tone η</div>
          <div className="font-semibold text-blue-600 dark:text-blue-400">{efficiencyPct.toFixed(1)}%</div>
        </div>
        <div className="rounded-lg bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-[#1E293B] p-2">
          <div className="text-slate-500">Envelope Detector</div>
          <div className={`font-semibold ${mu > 1.001 ? 'text-red-500' : 'text-emerald-500'}`}>
            {mu > 1.001 ? 'Distorted (Folds)' : 'Clean Recovery'}
          </div>
        </div>
      </div>
    </div>
  );
}

/** 2. Interactive FM Deviation & Carson Bandwidth Explorer */
export function FMDeviationExplorer() {
  const [devKHz, setDevKHz] = useState(5.0);
  const [fmKHz, setFmKHz] = useState(4.0);

  const beta = devKHz / fmKHz;
  const carsonKHz = 2 * (devKHz + fmKHz);
  const modeLabel = beta < 0.3 ? 'Narrowband FM (NBFM)' : beta <= 1.0 ? 'Transition FM' : 'Wideband FM (WBFM)';

  const { fiPath, fmPath } = useMemo(() => {
    // Visual carrier cycles scaled cleanly while reflecting true relative beta swing
    const visualBeta = Math.min(8.5, beta * 2.2);
    return {
      fiPath: buildSvgPath((u) => Math.cos(2 * Math.PI * 1.5 * u), 12, 496, 30, 14 + (devKHz / 20) * 6, 180),
      fmPath: buildSvgPath(
        (u) => Math.cos(2 * Math.PI * 16 * u + visualBeta * Math.sin(2 * Math.PI * 1.5 * u)),
        12, 496, 94, 24, 420
      ),
    };
  }, [beta, devKHz]);

  return (
    <div className="my-4 rounded-xl border border-emerald-500/25 bg-white dark:bg-[#101726] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
          <Sliders className="h-4 w-4 text-emerald-500" />
          <span>Interactive Explorer · FM Deviation Δf &amp; Carson&apos;s Rule</span>
        </div>
        <span className="rounded-md border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-xs font-mono font-semibold text-emerald-600 dark:text-emerald-400">
          {modeLabel}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-xs font-mono text-slate-600 dark:text-slate-300 block">
            Peak Deviation Δf = <strong className="text-emerald-600 dark:text-emerald-400">{devKHz.toFixed(1)} kHz</strong>
          </label>
          <input
            type="range"
            min={0.5}
            max={20}
            step={0.5}
            value={devKHz}
            onChange={(e) => setDevKHz(parseFloat(e.target.value))}
            aria-label="FM frequency deviation"
            className="w-full accent-emerald-600 cursor-pointer"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-mono text-slate-600 dark:text-slate-300 block">
            Message Frequency fm = <strong className="text-amber-600 dark:text-amber-400">{fmKHz.toFixed(1)} kHz</strong>
          </label>
          <input
            type="range"
            min={1.0}
            max={5.0}
            step={0.2}
            value={fmKHz}
            onChange={(e) => setFmKHz(parseFloat(e.target.value))}
            aria-label="FM message frequency"
            className="w-full accent-amber-500 cursor-pointer"
          />
        </div>
      </div>

      <div className="rounded-lg bg-slate-900 dark:bg-[#0B1220] p-2 border border-slate-700/60">
        <svg viewBox="0 0 520 130" className="w-full h-auto" role="img" aria-label="Interactive FM instantaneous frequency and waveform">
          <text x="14" y="12" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#38BDF8">
            fi(t) = fc ± {devKHz.toFixed(1)} kHz
          </text>
          <line x1="12" y1="30" x2="508" y2="30" stroke="#334155" strokeDasharray="3 3" />
          <path d={fiPath} fill="none" stroke="#38BDF8" strokeWidth="1.7" />
          <text x="14" y="64" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#34D399">
            sFM(t) — Constant Amplitude ±Ac
          </text>
          <line x1="12" y1="94" x2="508" y2="94" stroke="#334155" strokeWidth="1" />
          <path d={fmPath} fill="none" stroke="#10B981" strokeWidth="1.4" />
        </svg>
      </div>

      <div className="grid grid-cols-3 gap-2 text-xs font-mono">
        <div className="rounded-lg bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-[#1E293B] p-2">
          <div className="text-slate-500">Mod Index β</div>
          <div className="font-semibold text-emerald-600 dark:text-emerald-400">{beta.toFixed(2)} rad</div>
        </div>
        <div className="rounded-lg bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-[#1E293B] p-2">
          <div className="text-slate-500">Carson BW</div>
          <div className="font-semibold text-slate-900 dark:text-slate-100">{carsonKHz.toFixed(1)} kHz</div>
        </div>
        <div className="rounded-lg bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-[#1E293B] p-2">
          <div className="text-slate-500">vs. AM BW (2fm)</div>
          <div className="font-semibold text-blue-600 dark:text-blue-400">
            {(carsonKHz / (2 * fmKHz)).toFixed(2)}× AM
          </div>
        </div>
      </div>
    </div>
  );
}

/** 3. Interactive AWGN & SNR Explorer */
export function NoiseSnrExplorer() {
  const [snrDb, setSnrDb] = useState(15);

  const snrLinear = Math.pow(10, snrDb / 10);
  const sigPower = 0.5; // A = 1 V cosine -> Ps = 0.5 W
  const noisePower = sigPower / snrLinear;
  const sigma = Math.sqrt(noisePower);

  // Deterministic Box-Muller unit Gaussian array (fixed seed) so sliding SNR smoothly scales amplitude
  const unitNoise = useMemo(() => {
    let state = 1337;
    const rand = () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return (state + 0.5) / 4294967296;
    };
    const arr = new Float64Array(241);
    for (let i = 0; i < arr.length; i += 2) {
      const u1 = Math.max(1e-7, rand());
      const u2 = rand();
      const mag = Math.sqrt(-2 * Math.log(u1));
      arr[i] = mag * Math.cos(2 * Math.PI * u2);
      if (i + 1 < arr.length) arr[i + 1] = mag * Math.sin(2 * Math.PI * u2);
    }
    return arr;
  }, []);

  const { cleanPath, noisyPath } = useMemo(() => {
    const cleanParts: string[] = [];
    const noisyParts: string[] = [];
    const steps = 240;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const x = 12 + u * 496;
      const s = Math.cos(2 * Math.PI * 3 * u);
      const r = Math.max(-2.1, Math.min(2.1, s + sigma * unitNoise[i]));
      cleanParts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${(64 - s * 28).toFixed(1)}`);
      noisyParts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${(64 - r * 28).toFixed(1)}`);
    }
    return { cleanPath: cleanParts.join(' '), noisyPath: noisyParts.join(' ') };
  }, [sigma, unitNoise]);

  return (
    <div className="my-4 rounded-xl border border-amber-500/25 bg-white dark:bg-[#101726] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
          <Sliders className="h-4 w-4 text-amber-500" />
          <span>Interactive Explorer · AWGN &amp; Signal-to-Noise Ratio</span>
        </div>
        <span className="text-xs font-mono text-amber-600 dark:text-amber-400">
          SNR = {snrDb} dB ({snrLinear >= 100 ? Math.round(snrLinear) : snrLinear.toFixed(1)}× power)
        </span>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <label className="text-xs font-mono text-slate-600 dark:text-slate-300 shrink-0">
          SNR (dB): <strong>{snrDb} dB</strong>
        </label>
        <input
          type="range"
          min={0}
          max={35}
          step={1}
          value={snrDb}
          onChange={(e) => setSnrDb(parseInt(e.target.value, 10))}
          aria-label="SNR in decibels"
          className="w-full accent-amber-500 cursor-pointer"
        />
      </div>

      <div className="rounded-lg bg-slate-900 dark:bg-[#0B1220] p-2 border border-slate-700/60">
        <svg viewBox="0 0 520 128" className="w-full h-auto" role="img" aria-label="Clean versus AWGN-corrupted waveform">
          <line x1="12" y1="64" x2="508" y2="64" stroke="#334155" strokeWidth="1" />
          <path d={noisyPath} fill="none" stroke="#F43F5E" strokeWidth="1.4" opacity="0.9" />
          <path d={cleanPath} fill="none" stroke="#FBBF24" strokeWidth="1.8" strokeDasharray="4 3" />
          <text x="16" y="14" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#FBBF24">--- Clean s(t) (Ps = 0.50 W)</text>
          <text x="200" y="14" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#FB7185">── Received r(t) = s(t) + n(t)</text>
        </svg>
      </div>

      <div className="grid grid-cols-3 gap-2 text-xs font-mono">
        <div className="rounded-lg bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-[#1E293B] p-2">
          <div className="text-slate-500">Linear SNR</div>
          <div className="font-semibold text-slate-900 dark:text-slate-100">{snrLinear.toFixed(2)}</div>
        </div>
        <div className="rounded-lg bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-[#1E293B] p-2">
          <div className="text-slate-500">Noise Power Pn</div>
          <div className="font-semibold text-rose-500">{noisePower.toFixed(4)} W</div>
        </div>
        <div className="rounded-lg bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-[#1E293B] p-2">
          <div className="text-slate-500">Noise RMS σ</div>
          <div className="font-semibold text-amber-600 dark:text-amber-400">{sigma.toFixed(3)} V</div>
        </div>
      </div>
    </div>
  );
}

/** 4. Interactive Nyquist Sampling & Aliasing Explorer */
export function SamplingNyquistExplorer() {
  const fSignalKHz = 4.0;
  const [fsKHz, setFsKHz] = useState(16.0);

  const nyquistRate = 2 * fSignalKHz;
  const isAliased = fsKHz <= nyquistRate;

  // Exact aliased apparent frequency inside [0, fs/2]
  const k = Math.round(fSignalKHz / fsKHz);
  const fAliasKHz = Math.abs(fSignalKHz - k * fsKHz);

  const spanMs = 0.5; // 2 cycles of 4 kHz signal
  const { truePath, aliasPath, dots } = useMemo(() => {
    const trueP = buildSvgPath(
      (u) => Math.cos(2 * Math.PI * fSignalKHz * u * spanMs),
      14, 492, 64, 34, 240
    );
    const aliasP = buildSvgPath(
      (u) => Math.cos(2 * Math.PI * fAliasKHz * u * spanMs),
      14, 492, 64, 34, 240
    );
    const count = Math.floor(fsKHz * spanMs) + 1;
    const pts: { x: number; y: number }[] = [];
    for (let n = 0; n < count; n++) {
      const tMs = n / fsKHz;
      if (tMs > spanMs + 1e-6) break;
      const u = tMs / spanMs;
      pts.push({
        x: 14 + u * 492,
        y: 64 - Math.cos(2 * Math.PI * fSignalKHz * tMs) * 34,
      });
    }
    return { truePath: trueP, aliasPath: aliasP, dots: pts };
  }, [fsKHz, fAliasKHz]);

  return (
    <div className="my-4 rounded-xl border border-cyan-500/25 bg-white dark:bg-[#101726] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
          <Sliders className="h-4 w-4 text-cyan-500" />
          <span>Interactive Explorer · Nyquist Rate &amp; Aliasing (fmax = 4.0 kHz)</span>
        </div>
        <span
          className={`rounded-md border px-2 py-0.5 text-xs font-mono font-semibold ${
            isAliased
              ? 'border-red-500/40 bg-red-500/10 text-red-500'
              : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500'
          }`}
        >
          {isAliased ? `Aliasing! Apparent f = ${fAliasKHz.toFixed(1)} kHz` : 'Valid Sampling (fs > 2 fmax)'}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <label className="text-xs font-mono text-slate-600 dark:text-slate-300 shrink-0">
          Sampling Rate fs = <strong className="text-cyan-600 dark:text-cyan-400">{fsKHz.toFixed(1)} kHz</strong> (Nyquist ≥ 8.0 kHz)
        </label>
        <input
          type="range"
          min={4.5}
          max={24.0}
          step={0.5}
          value={fsKHz}
          onChange={(e) => setFsKHz(parseFloat(e.target.value))}
          aria-label="Sampling frequency fs"
          className="w-full accent-cyan-500 cursor-pointer"
        />
      </div>

      <div className="rounded-lg bg-slate-900 dark:bg-[#0B1220] p-2 border border-slate-700/60">
        <svg viewBox="0 0 520 126" className="w-full h-auto" role="img" aria-label="Nyquist sampling versus aliasing visualization">
          <line x1="14" y1="64" x2="506" y2="64" stroke="#334155" strokeWidth="1" />
          <path d={truePath} fill="none" stroke="#F59E0B" strokeWidth="1.6" strokeDasharray="4 3" />
          {isAliased && <path d={aliasPath} fill="none" stroke="#EF4444" strokeWidth="2" />}
          {dots.map((p, idx) => (
            <circle key={idx} cx={p.x} cy={p.y} r="3.5" fill="#22D3EE" stroke="#0F172A" strokeWidth="1" />
          ))}
          <text x="16" y="14" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#FBBF24">--- True 4 kHz signal</text>
          <text x="160" y="14" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#22D3EE">● Samples @ {fsKHz.toFixed(1)} kHz</text>
          {isAliased && (
            <text x="320" y="14" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#F87171">
              ── False Alias ({fAliasKHz.toFixed(1)} kHz)
            </text>
          )}
        </svg>
      </div>
    </div>
  );
}

/** 5. Tabbed Real-Math Communication Formula Calculator */
export function CommFormulaCalculator() {
  const [tab, setTab] = useState<'am' | 'fm' | 'snr' | 'wave'>('am');

  // AM inputs
  const [ka, setKa] = useState(0.5);
  const [amV, setAmV] = useState(1.0);
  const [acV, setAcV] = useState(1.0);

  // FM inputs
  const [devKHz, setDevKHz] = useState(5.0);
  const [fmKHz, setFmKHz] = useState(4.0);

  // SNR & Noise inputs
  const [psW, setPsW] = useState(0.5);
  const [n0, setN0] = useState(1e-6);
  const [bwKHz, setBwKHz] = useState(10.0);

  // Wavelength input
  const [freqMHz, setFreqMHz] = useState(100.0);

  const mu = Math.max(0, ka * amV);
  const pc = (acV * acV) / 2;
  const pt = pc * (1 + (mu * mu) / 2);
  const eta = (mu * mu) / (2 + mu * mu);

  const beta = fmKHz > 0 ? devKHz / fmKHz : 0;
  const carsonKHz = 2 * (devKHz + fmKHz);

  const pnW = Math.max(1e-18, n0 * (bwKHz * 1000));
  const snrLin = psW / pnW;
  const snrDb = 10 * Math.log10(Math.max(1e-18, snrLin));

  const lambdaM = freqMHz > 0 ? 3e8 / (freqMHz * 1e6) : 0;

  return (
    <div className="my-4 rounded-xl border border-slate-200 dark:border-[#243044] bg-white dark:bg-[#101726] p-4 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
          <Calculator className="h-4 w-4 text-blue-500" />
          <span>Communication Formula Calculator (Hand-Verification Helper)</span>
        </div>
        <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#243044] bg-slate-100 dark:bg-[#0D1424] p-0.5 text-xs">
          {(
            [
              ['am', 'AM μ & η'],
              ['fm', 'FM β & Carson'],
              ['snr', 'SNR & Pn'],
              ['wave', 'λ = c / f'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-md px-2.5 py-1 font-medium cursor-pointer transition-colors ${
                tab === id
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'am' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <label className="space-y-1">
              <span className="text-slate-500 block font-mono">Sensitivity ka (V⁻¹)</span>
              <input type="number" step="0.1" min="0" value={ka} onChange={(e) => setKa(parseFloat(e.target.value) || 0)} className="w-full rounded-lg border border-slate-300 dark:border-[#243044] bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-mono text-slate-900 dark:text-slate-100" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500 block font-mono">Message Peak Am (V)</span>
              <input type="number" step="0.1" min="0" value={amV} onChange={(e) => setAmV(parseFloat(e.target.value) || 0)} className="w-full rounded-lg border border-slate-300 dark:border-[#243044] bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-mono text-slate-900 dark:text-slate-100" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500 block font-mono">Carrier Peak Ac (V)</span>
              <input type="number" step="0.1" min="0.1" value={acV} onChange={(e) => setAcV(parseFloat(e.target.value) || 0.1)} className="w-full rounded-lg border border-slate-300 dark:border-[#243044] bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-mono text-slate-900 dark:text-slate-100" />
            </label>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
            <div className="rounded-lg bg-slate-50 dark:bg-[#0D1424] p-2.5 border border-slate-200 dark:border-[#1E293B]">
              <span className="text-slate-500 block">μ = ka·Am</span>
              <strong className={mu > 1 ? 'text-red-500' : 'text-blue-600 dark:text-blue-400'}>{mu.toFixed(3)}</strong>
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-[#0D1424] p-2.5 border border-slate-200 dark:border-[#1E293B]">
              <span className="text-slate-500 block">Pc (1 Ω)</span>
              <strong>{pc.toFixed(3)} W</strong>
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-[#0D1424] p-2.5 border border-slate-200 dark:border-[#1E293B]">
              <span className="text-slate-500 block">Total PT</span>
              <strong>{pt.toFixed(4)} W</strong>
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-[#0D1424] p-2.5 border border-slate-200 dark:border-[#1E293B]">
              <span className="text-slate-500 block">Efficiency η</span>
              <strong className="text-emerald-600 dark:text-emerald-400">{(eta * 100).toFixed(2)}%</strong>
            </div>
          </div>
        </div>
      )}

      {tab === 'fm' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <label className="space-y-1">
              <span className="text-slate-500 block font-mono">Peak Deviation Δf (kHz)</span>
              <input type="number" step="0.5" min="0.1" value={devKHz} onChange={(e) => setDevKHz(parseFloat(e.target.value) || 0.1)} className="w-full rounded-lg border border-slate-300 dark:border-[#243044] bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-mono text-slate-900 dark:text-slate-100" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500 block font-mono">Message Freq fm or W (kHz)</span>
              <input type="number" step="0.5" min="0.1" value={fmKHz} onChange={(e) => setFmKHz(parseFloat(e.target.value) || 0.1)} className="w-full rounded-lg border border-slate-300 dark:border-[#243044] bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-mono text-slate-900 dark:text-slate-100" />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-mono">
            <div className="rounded-lg bg-slate-50 dark:bg-[#0D1424] p-2.5 border border-slate-200 dark:border-[#1E293B]">
              <span className="text-slate-500 block">β = Δf / fm</span>
              <strong className="text-emerald-600 dark:text-emerald-400">{beta.toFixed(3)} rad</strong>
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-[#0D1424] p-2.5 border border-slate-200 dark:border-[#1E293B]">
              <span className="text-slate-500 block">Carson BT = 2(Δf + fm)</span>
              <strong>{carsonKHz.toFixed(2)} kHz</strong>
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-[#0D1424] p-2.5 border border-slate-200 dark:border-[#1E293B]">
              <span className="text-slate-500 block">Single-Tone FM FoM (3β²/2)</span>
              <strong>{(1.5 * beta * beta).toFixed(2)}</strong>
            </div>
          </div>
        </div>
      )}

      {tab === 'snr' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <label className="space-y-1">
              <span className="text-slate-500 block font-mono">Signal Power Ps (W)</span>
              <input type="number" step="0.1" min="0.0001" value={psW} onChange={(e) => setPsW(parseFloat(e.target.value) || 0.0001)} className="w-full rounded-lg border border-slate-300 dark:border-[#243044] bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-mono text-slate-900 dark:text-slate-100" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500 block font-mono">One-Sided PSD N0 (W/Hz)</span>
              <input type="number" step="0.0000005" min="1e-12" value={n0} onChange={(e) => setN0(parseFloat(e.target.value) || 1e-12)} className="w-full rounded-lg border border-slate-300 dark:border-[#243044] bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-mono text-slate-900 dark:text-slate-100" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500 block font-mono">Filter Bandwidth B (kHz)</span>
              <input type="number" step="1" min="0.1" value={bwKHz} onChange={(e) => setBwKHz(parseFloat(e.target.value) || 0.1)} className="w-full rounded-lg border border-slate-300 dark:border-[#243044] bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-mono text-slate-900 dark:text-slate-100" />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-mono">
            <div className="rounded-lg bg-slate-50 dark:bg-[#0D1424] p-2.5 border border-slate-200 dark:border-[#1E293B]">
              <span className="text-slate-500 block">Noise Power Pn = N0 B</span>
              <strong className="text-rose-500">{pnW.toExponential(2)} W</strong>
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-[#0D1424] p-2.5 border border-slate-200 dark:border-[#1E293B]">
              <span className="text-slate-500 block">Linear SNR = Ps / Pn</span>
              <strong>{snrLin.toFixed(2)}</strong>
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-[#0D1424] p-2.5 border border-slate-200 dark:border-[#1E293B]">
              <span className="text-slate-500 block">SNR (dB) = 10 log10(SNR)</span>
              <strong className="text-amber-600 dark:text-amber-400">{snrDb.toFixed(2)} dB</strong>
            </div>
          </div>
        </div>
      )}

      {tab === 'wave' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <label className="space-y-1">
              <span className="text-slate-500 block font-mono">Frequency f (MHz) [e.g. 0.004 = 4 kHz, 100 = 100 MHz]</span>
              <input type="number" step="0.1" min="0.0001" value={freqMHz} onChange={(e) => setFreqMHz(parseFloat(e.target.value) || 0.001)} className="w-full rounded-lg border border-slate-300 dark:border-[#243044] bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-mono text-slate-900 dark:text-slate-100" />
            </label>
            <div className="grid grid-cols-2 gap-2 font-mono">
              <div className="rounded-lg bg-slate-50 dark:bg-[#0D1424] p-2.5 border border-slate-200 dark:border-[#1E293B]">
                <span className="text-slate-500 block">Wavelength λ = c/f</span>
                <strong className="text-blue-600 dark:text-blue-400">
                  {lambdaM >= 1000 ? `${(lambdaM / 1000).toFixed(2)} km` : `${lambdaM.toFixed(2)} m`}
                </strong>
              </div>
              <div className="rounded-lg bg-slate-50 dark:bg-[#0D1424] p-2.5 border border-slate-200 dark:border-[#1E293B]">
                <span className="text-slate-500 block">Quarter-Wave λ/4</span>
                <strong className="text-emerald-600 dark:text-emerald-400">
                  {lambdaM / 4 >= 1000 ? `${(lambdaM / 4000).toFixed(2)} km` : `${(lambdaM / 4).toFixed(2)} m`}
                </strong>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
