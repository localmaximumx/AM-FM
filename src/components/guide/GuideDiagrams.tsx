import React from 'react';

/**
 * Lightweight, responsive SVG engineering diagrams for the Learning Guide.
 * All waveforms in these illustrations are computed directly from exact mathematical equations.
 */

function samplePath(
  fn: (u: number) => number,
  x0: number,
  width: number,
  yCenter: number,
  yScale: number,
  steps = 220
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

/** Diagram 1: Complete Analog Communication Chain */
export function CommChainDiagram() {
  const blocks = [
    { label: 'Info Source', sub: 'Voice / Audio', x: 10, color: '#64748B' },
    { label: 'Message', sub: 'm(t) baseband', x: 118, color: '#F59E0B' },
    { label: 'Modulator', sub: 'AM or FM', x: 226, color: '#3B82F6' },
    { label: 'Channel', sub: 'Loss + AWGN', x: 334, color: '#EF4444' },
    { label: 'Receiver', sub: 'IF Filter + Rx', x: 442, color: '#10B981' },
    { label: 'Demodulator', sub: 'Env / Discrim.', x: 550, color: '#10B981' },
    { label: 'Destination', sub: 'Recovered m̂(t)', x: 658, color: '#22D3EE' },
  ];

  return (
    <figure className="my-3 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0B1220] p-3.5 overflow-x-auto">
      <svg viewBox="0 0 760 132" className="w-full min-w-[620px] h-auto" role="img" aria-label="End-to-end analog communication system block diagram">
        <defs>
          <marker id="lg-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
          </marker>
        </defs>

        {/* Domain spans */}
        <rect x="114" y="10" width="102" height="16" rx="4" fill="rgba(245,158,11,0.14)" />
        <text x="165" y="21" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#F59E0B">BASEBAND</text>

        <rect x="222" y="10" width="318" height="16" rx="4" fill="rgba(59,130,246,0.14)" />
        <text x="381" y="21" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#60A5FA">RF / PASSBAND (around fc)</text>

        <rect x="546" y="10" width="206" height="16" rx="4" fill="rgba(34,211,238,0.14)" />
        <text x="649" y="21" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#22D3EE">BASEBAND</text>

        {/* Blocks and arrows */}
        {blocks.map((b, idx) => (
          <g key={b.label}>
            <rect
              x={b.x}
              y={40}
              width="92"
              height="52"
              rx="8"
              fill="rgba(15,23,42,0.75)"
              stroke={b.color}
              strokeWidth="1.4"
            />
            <text x={b.x + 46} y={62} textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#E2E8F0">
              {b.label}
            </text>
            <text x={b.x + 46} y={78} textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">
              {b.sub}
            </text>
            {idx < blocks.length - 1 && (
              <line
                x1={b.x + 92}
                y1={66}
                x2={blocks[idx + 1].x - 2}
                y2={66}
                stroke="#64748B"
                strokeWidth="1.5"
                markerEnd="url(#lg-arrow)"
              />
            )}
          </g>
        ))}

        {/* Carrier injection arrow into Modulator */}
        <line x1="272" y1="118" x2="272" y2="95" stroke="#3B82F6" strokeWidth="1.4" markerEnd="url(#lg-arrow)" />
        <text x="272" y="128" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#60A5FA">
          Carrier c(t) = Ac cos(2πfct)
        </text>

        {/* AWGN injection arrow into Channel */}
        <line x1="380" y1="118" x2="380" y2="95" stroke="#EF4444" strokeWidth="1.4" markerEnd="url(#lg-arrow)" />
        <text x="380" y="128" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#F87171">
          Noise w(t)
        </text>
      </svg>
      <figcaption className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
        Figure 1: Analog communication signal flow from low-frequency baseband message m(t) to high-frequency passband RF transmission and back to recovered baseband audio m̂(t).
      </figcaption>
    </figure>
  );
}

/** Diagram 2: Baseband Message Time Waveform + Conceptual Spectrum */
export function MessageTimeFreqDiagram() {
  const wavePath = samplePath((u) => Math.cos(2 * Math.PI * 3 * u), 36, 280, 68, 36, 180);

  return (
    <figure className="my-3 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0B1220] p-3.5 overflow-x-auto">
      <svg viewBox="0 0 700 142" className="w-full min-w-[540px] h-auto" role="img" aria-label="Baseband message time waveform and frequency spectrum">
        {/* Left: Time domain */}
        <text x="176" y="15" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#E2E8F0">
          Time Domain: m(t) = Am cos(2π fm t)
        </text>
        <line x1="36" y1="68" x2="322" y2="68" stroke="#334155" strokeWidth="1" />
        <line x1="36" y1="26" x2="36" y2="112" stroke="#334155" strokeWidth="1" />
        <line x1="36" y1="32" x2="316" y2="32" stroke="#F59E0B" strokeDasharray="3 3" strokeOpacity="0.45" />
        <text x="30" y="35" textAnchor="end" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#F59E0B">+Am</text>
        <text x="30" y="71" textAnchor="end" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">0</text>
        <text x="30" y="107" textAnchor="end" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#F59E0B">-Am</text>
        <path d={wavePath} fill="none" stroke="#F59E0B" strokeWidth="2" />
        {/* Period annotation */}
        <line x1="36" y1="118" x2="129" y2="118" stroke="#94A3B8" strokeWidth="1" />
        <text x="82" y="131" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">
          Tm = 1/fm (0.25 ms @ 4 kHz)
        </text>

        {/* Right: Frequency domain */}
        <text x="526" y="15" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#E2E8F0">
          Conceptual One-Sided Spectrum |M(f)|
        </text>
        <line x1="380" y1="108" x2="670" y2="108" stroke="#334155" strokeWidth="1.2" />
        <line x1="380" y1="28" x2="380" y2="108" stroke="#334155" strokeWidth="1.2" />
        {/* Continuous speech/audio baseband triangle up to W */}
        <path d="M 380,108 L 380,62 Q 445,56 540,108 Z" fill="rgba(59,130,246,0.22)" stroke="#3B82F6" strokeWidth="1.4" />
        <text x="438" y="96" textAnchor="middle" fontSize="9" fill="#93C5FD">Multi-tone audio</text>
        {/* Single-tone impulse at fm */}
        <line x1="485" y1="108" x2="485" y2="38" stroke="#F59E0B" strokeWidth="2.4" />
        <circle cx="485" cy="38" r="3.5" fill="#F59E0B" />
        <text x="485" y="32" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#F59E0B">
          Single tone fm
        </text>
        <text x="380" y="122" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">0 Hz</text>
        <text x="485" y="122" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#F59E0B">fm</text>
        <text x="540" y="122" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#60A5FA">W (Bandwidth)</text>
        <text x="665" y="122" textAnchor="end" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">f (Hz)</text>
      </svg>
      <figcaption className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
        Figure 2: A pure cosine message has one positive frequency line at fm, whereas real speech/audio occupies a continuous baseband from near 0 Hz up to bandwidth W.
      </figcaption>
    </figure>
  );
}

/** Diagram 3: Timescale Comparison of Message vs High-Frequency Carrier */
export function CarrierTimescaleDiagram() {
  const msgPath = samplePath((u) => Math.cos(2 * Math.PI * 1 * u), 48, 610, 42, 22, 200);
  const carPath = samplePath((u) => Math.cos(2 * Math.PI * 25 * u), 48, 610, 108, 22, 420);

  return (
    <figure className="my-3 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0B1220] p-3.5 overflow-x-auto">
      <svg viewBox="0 0 680 148" className="w-full min-w-[520px] h-auto" role="img" aria-label="Timescale comparison between 4 kHz message and 100 kHz carrier">
        <line x1="48" y1="42" x2="658" y2="42" stroke="#334155" strokeWidth="1" strokeDasharray="2 3" />
        <path d={msgPath} fill="none" stroke="#F59E0B" strokeWidth="2" />
        <text x="48" y="14" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#F59E0B">
          Message m(t): 1 full cycle at fm = 4 kHz (Tm = 250 μs)
        </text>

        <line x1="48" y1="108" x2="658" y2="108" stroke="#334155" strokeWidth="1" strokeDasharray="2 3" />
        <path d={carPath} fill="none" stroke="#3B82F6" strokeWidth="1.4" />
        <text x="48" y="80" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#60A5FA">
          Carrier c(t): 25 full cycles at fc = 100 kHz (Tc = 10 μs) in the same 250 μs
        </text>
        <text x="658" y="142" textAnchor="end" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">
          Ratio fc / fm = 25 (same 0 → 250 μs interval)
        </text>
      </svg>
      <figcaption className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
        Figure 3: Carrier cycles oscillate much faster than the message so the message can cleanly shape the carrier amplitude (AM) or instantaneous frequency (FM).
      </figcaption>
    </figure>
  );
}

/** Diagram 4: AM Under-, Critical-, and Over-Modulation Comparison */
export function AMConditionsDiagram() {
  const cases = [
    { mu: 0.5, title: 'Under-Modulated (μ = 0.5)', color: '#3B82F6', envColor: '#F59E0B', note: 'Amax = 1.5Ac, Amin = 0.5Ac (clean)' },
    { mu: 1.0, title: '100% Modulated (μ = 1.0)', color: '#10B981', envColor: '#F59E0B', note: 'Amax = 2.0Ac, Amin = 0 (max clean η)' },
    { mu: 1.35, title: 'Over-Modulated (μ = 1.35)', color: '#EF4444', envColor: '#F97316', note: 'Envelope crosses 0 → phase reversal!' },
  ];

  return (
    <figure className="my-3 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0B1220] p-3.5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {cases.map((c) => {
          const scale = 24 / (1 + 1.35);
          const carrierPath = samplePath(
            (u) => (1 + c.mu * Math.cos(2 * Math.PI * 2 * u)) * Math.cos(2 * Math.PI * 26 * u),
            12,
            216,
            66,
            scale * 1.9,
            320
          );
          const envTop = samplePath(
            (u) => Math.abs(1 + c.mu * Math.cos(2 * Math.PI * 2 * u)),
            12,
            216,
            66,
            scale * 1.9,
            180
          );
          const envBot = samplePath(
            (u) => -Math.abs(1 + c.mu * Math.cos(2 * Math.PI * 2 * u)),
            12,
            216,
            66,
            scale * 1.9,
            180
          );
          return (
            <div key={c.title} className="rounded-lg border border-slate-200/80 dark:border-[#1E293B] bg-white/80 dark:bg-[#0F172A] p-2.5">
              <div className="text-[11px] font-semibold text-slate-800 dark:text-slate-100 mb-1">
                {c.title}
              </div>
              <svg viewBox="0 0 240 128" className="w-full h-auto" role="img" aria-label={c.title}>
                <line x1="12" y1="66" x2="228" y2="66" stroke="#334155" strokeWidth="1" />
                <path d={carrierPath} fill="none" stroke={c.color} strokeWidth="1.2" opacity="0.9" />
                <path d={envTop} fill="none" stroke={c.envColor} strokeWidth="1.5" strokeDasharray="4 3" />
                <path d={envBot} fill="none" stroke={c.envColor} strokeWidth="1.5" strokeDasharray="4 3" />
              </svg>
              <div className="text-[10.5px] font-mono text-slate-500 dark:text-slate-400 mt-1">
                {c.note}
              </div>
            </div>
          );
        })}
      </div>
      <figcaption className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
        Figure 4: Comparison of AM envelope regimes. Dashed orange curves trace the rectified envelope |1 + μ cos(2πfmt)| seen by a diode detector—when μ &gt; 1, negative troughs fold upward and distort the recovered waveform.
      </figcaption>
    </figure>
  );
}

/** Diagram 5: Annotated Single-Tone Conventional AM Spectrum */
export function AMSpectrumDiagram() {
  return (
    <figure className="my-3 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0B1220] p-3.5 overflow-x-auto">
      <svg viewBox="0 0 680 156" className="w-full min-w-[500px] h-auto" role="img" aria-label="Conventional AM frequency spectrum with carrier, LSB, and USB">
        <line x1="50" y1="114" x2="640" y2="114" stroke="#475569" strokeWidth="1.3" />
        <line x1="50" y1="22" x2="50" y2="114" stroke="#475569" strokeWidth="1.3" />

        {/* Carrier line at fc */}
        <line x1="345" y1="114" x2="345" y2="30" stroke="#3B82F6" strokeWidth="3" />
        <circle cx="345" cy="30" r="4" fill="#3B82F6" />
        <text x="345" y="22" textAnchor="middle" fontSize="10.5" fontFamily="JetBrains Mono, monospace" fill="#60A5FA">
          Carrier (Ac)
        </text>

        {/* LSB at fc - fm */}
        <line x1="225" y1="114" x2="225" y2="72" stroke="#F59E0B" strokeWidth="2.8" />
        <circle cx="225" cy="72" r="3.5" fill="#F59E0B" />
        <text x="225" y="62" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#F59E0B">
          LSB (μAc / 2)
        </text>

        {/* USB at fc + fm */}
        <line x1="465" y1="114" x2="465" y2="72" stroke="#10B981" strokeWidth="2.8" />
        <circle cx="465" cy="72" r="3.5" fill="#10B981" />
        <text x="465" y="62" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#34D399">
          USB (μAc / 2)
        </text>

        {/* Bandwidth bracket BT = 2 fm */}
        <line x1="225" y1="138" x2="465" y2="138" stroke="#22D3EE" strokeWidth="1.4" />
        <line x1="225" y1="132" x2="225" y2="144" stroke="#22D3EE" strokeWidth="1.4" />
        <line x1="465" y1="132" x2="465" y2="144" stroke="#22D3EE" strokeWidth="1.4" />
        <text x="345" y="152" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#22D3EE">
          Occupied Bandwidth BT = 2 fm  (general: 2W)
        </text>

        {/* X axis ticks */}
        <text x="225" y="128" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#CBD5E1">fc − fm (96 kHz)</text>
        <text x="345" y="128" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#CBD5E1">fc (100 kHz)</text>
        <text x="465" y="128" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#CBD5E1">fc + fm (104 kHz)</text>
        <text x="635" y="128" textAnchor="end" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">f (kHz)</text>
      </svg>
      <figcaption className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
        Figure 5: One-sided positive-frequency AM spectrum (cosine amplitudes Ac and μAc/2) at fc = 100 kHz, fm = 4 kHz. In Chapter 3&rsquo;s two-sided Fourier transform S(f), impulse weights are half (Ac/2 and μAc/4) at both +f and −f.
      </figcaption>
    </figure>
  );
}

/** Diagram 6: AM Envelope Detector Concept & RC Time Constant Effects */
export function EnvelopeDetectorDiagram() {
  const envIdeal = samplePath((u) => 0.65 + 0.35 * Math.cos(2 * Math.PI * 1.5 * u), 18, 280, 92, 58, 160);
  // RC ripple (small tau)
  const smallTau = samplePath(
    (u) => {
      const env = 0.65 + 0.35 * Math.cos(2 * Math.PI * 1.5 * u);
      const frac = (u * 14) % 1;
      return env * Math.exp(-frac * 1.15);
    },
    18,
    280,
    92,
    58,
    240
  );
  // Diagonal clipping (large tau)
  const largeTau = samplePath(
    (u) => {
      const env = 0.65 + 0.35 * Math.cos(2 * Math.PI * 1.5 * u);
      const slowDecay = 1.0 * Math.exp(-((u * 1.5) % 1) * 0.45);
      return Math.max(env, u > 0.08 && u < 0.48 ? slowDecay : env);
    },
    350,
    280,
    92,
    58,
    200
  );
  const envIdealRight = samplePath((u) => 0.65 + 0.35 * Math.cos(2 * Math.PI * 1.5 * u), 350, 280, 92, 58, 160);

  return (
    <figure className="my-3 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0B1220] p-3.5 overflow-x-auto">
      <svg viewBox="0 0 650 132" className="w-full min-w-[500px] h-auto" role="img" aria-label="RC envelope detector time constant too small vs too large">
        <text x="158" y="16" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#F59E0B">
          τ Too Small (τ ≈ Tc): Excessive Carrier Ripple
        </text>
        <path d={envIdeal} fill="none" stroke="#94A3B8" strokeWidth="1.2" strokeDasharray="4 3" />
        <path d={smallTau} fill="none" stroke="#F59E0B" strokeWidth="1.8" />
        <text x="158" y="122" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">
          Capacitor discharges too rapidly between RF peaks
        </text>

        <text x="490" y="16" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#EF4444">
          τ Too Large (τ → Tm): Diagonal Clipping
        </text>
        <path d={envIdealRight} fill="none" stroke="#94A3B8" strokeWidth="1.2" strokeDasharray="4 3" />
        <path d={largeTau} fill="none" stroke="#EF4444" strokeWidth="1.8" />
        <text x="490" y="122" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">
          Capacitor cannot fall as fast as falling envelope slope
        </text>
      </svg>
      <figcaption className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
        Figure 6: Selecting the RC time constant τ = RC requires balancing 1/ωc ≪ RC ≪ 1/ωm (period form: 1/fc ≪ τ ≪ 1/fm) to suppress carrier ripple without diagonal clipping.
      </figcaption>
    </figure>
  );
}

/** Diagram 7: Spectrum Comparison of Conventional AM, DSB-SC, SSB, and VSB */
export function AMFamilySpectraDiagram() {
  const rows = [
    { name: 'Conventional AM', bw: '2W', carrier: true, lsb: 'full', usb: 'full', color: '#3B82F6' },
    { name: 'DSB-SC', bw: '2W', carrier: false, lsb: 'full', usb: 'full', color: '#F59E0B' },
    { name: 'SSB (USB)', bw: 'W', carrier: false, lsb: 'none', usb: 'full', color: '#10B981' },
    { name: 'VSB (USB + vestige)', bw: 'W + fv', carrier: false, lsb: 'vestige', usb: 'full', color: '#A855F7' },
  ];

  return (
    <figure className="my-3 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0B1220] p-3.5 overflow-x-auto">
      <svg viewBox="0 0 680 232" className="w-full min-w-[520px] h-auto" role="img" aria-label="Spectrum comparison of AM, DSB-SC, SSB, and VSB">
        {rows.map((r, idx) => {
          const yBase = 48 + idx * 54;
          return (
            <g key={r.name}>
              <text x="14" y={yBase - 12} fontSize="10.5" fontWeight="600" fill="#E2E8F0">
                {r.name}
              </text>
              <text x="14" y={yBase + 2} fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">
                BT = {r.bw}
              </text>

              <line x1="185" y1={yBase} x2="640" y2={yBase} stroke="#334155" strokeWidth="1" />
              {/* Reference dashed fc marker */}
              <line x1="410" y1={yBase - 34} x2="410" y2={yBase + 4} stroke="#475569" strokeDasharray="2 2" />

              {r.carrier && (
                <g>
                  <line x1="410" y1={yBase} x2="410" y2={yBase - 34} stroke={r.color} strokeWidth="2.6" />
                  <circle cx="410" cy={yBase - 34} r="3" fill={r.color} />
                </g>
              )}

              {r.lsb === 'full' && (
                <path
                  d={`M 410,${yBase} L 410,${yBase - 22} L 310,${yBase} Z`}
                  fill={r.color}
                  fillOpacity="0.28"
                  stroke={r.color}
                  strokeWidth="1.4"
                />
              )}
              {r.lsb === 'vestige' && (
                <path
                  d={`M 410,${yBase} L 410,${yBase - 16} Q 385,${yBase - 12} 372,${yBase} Z`}
                  fill={r.color}
                  fillOpacity="0.28"
                  stroke={r.color}
                  strokeWidth="1.4"
                />
              )}
              {r.usb === 'full' && (
                <path
                  d={`M 410,${yBase} L 410,${yBase - 22} L 510,${yBase} Z`}
                  fill={r.color}
                  fillOpacity="0.32"
                  stroke={r.color}
                  strokeWidth="1.4"
                />
              )}
            </g>
          );
        })}

        <text x="310" y="224" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">fc − W</text>
        <text x="410" y="224" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#E2E8F0">fc</text>
        <text x="510" y="224" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">fc + W</text>
      </svg>
      <figcaption className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
        Figure 7: Positive-frequency spectral comparison across the AM family. DSB-SC removes the carrier impulse; SSB removes one redundant sideband; VSB retains a smooth vestige around fc to ease filter realization.
      </figcaption>
    </figure>
  );
}

/** Diagram 8: Constant-Envelope FM Waveform Compression & Expansion */
export function FMWaveformDiagram() {
  const msgPath = samplePath((u) => Math.cos(2 * Math.PI * 1.5 * u), 44, 600, 42, 22, 220);
  // Instantaneous phase integral of cos(2π*1.5*u) is sin(2π*1.5*u)/(2π*1.5)
  const fmPath = samplePath(
    (u) => Math.cos(2 * Math.PI * 15 * u + 5.5 * Math.sin(2 * Math.PI * 1.5 * u)),
    44,
    600,
    114,
    24,
    460
  );

  return (
    <figure className="my-3 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0B1220] p-3.5 overflow-x-auto">
      <svg viewBox="0 0 680 156" className="w-full min-w-[520px] h-auto" role="img" aria-label="FM waveform showing constant amplitude and frequency compression/expansion">
        <text x="44" y="14" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#F59E0B">
          Message m(t) — positive peaks increase fi(t); negative troughs decrease fi(t)
        </text>
        <line x1="44" y1="42" x2="644" y2="42" stroke="#334155" strokeWidth="1" strokeDasharray="2 3" />
        <path d={msgPath} fill="none" stroke="#F59E0B" strokeWidth="2" />

        <text x="44" y="82" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#34D399">
          FM Signal sFM(t) — constant envelope (±Ac), varying instantaneous frequency
        </text>
        <line x1="44" y1="90" x2="644" y2="90" stroke="#10B981" strokeOpacity="0.4" strokeDasharray="4 3" />
        <line x1="44" y1="138" x2="644" y2="138" stroke="#10B981" strokeOpacity="0.4" strokeDasharray="4 3" />
        <text x="38" y="93" textAnchor="end" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#34D399">+Ac</text>
        <text x="38" y="141" textAnchor="end" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#34D399">-Ac</text>
        <path d={fmPath} fill="none" stroke="#10B981" strokeWidth="1.6" />

        <text x="72" y="152" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#60A5FA">Compressed (fc + Δf)</text>
        <text x="242" y="152" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">Stretched (fc − Δf)</text>
        <text x="444" y="152" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#60A5FA">Compressed (fc + Δf)</text>
      </svg>
      <figcaption className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
        Figure 8: Ideal FM maintains a strictly constant amplitude envelope ±Ac while encoding message amplitude into cycle density (instantaneous frequency).
      </figcaption>
    </figure>
  );
}

/** Diagram 9: Lecture Frequency Discriminator vs. Simulator Analytic Phase Differentiator */
export function FMDiscriminatorDiagram() {
  const lecture = ['FM Input s(t)', 'Differentiator d/dt', 'Envelope Det.', 'DC Blocking', 'Recovered m(t)'];
  const sim = ['IF BPF', 'AGC + Limiter', 'Post-BPF', 'Hilbert + Unwrap', 'dθ/dt + LPF'];

  return (
    <figure className="my-3 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0B1220] p-3.5 overflow-x-auto">
      <svg viewBox="0 0 700 156" className="w-full min-w-[560px] h-auto" role="img" aria-label="Comparison of analog FM discriminator and simulator Hilbert phase differentiator">
        <defs>
          <marker id="fm-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
          </marker>
        </defs>

        <text x="12" y="18" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#F59E0B">
          A. Core Analog Frequency Discriminator (Chapter 3, Slide 102)
        </text>
        {lecture.map((step, i) => {
          const x = 12 + i * 138;
          return (
            <g key={step}>
              <rect x={x} y="26" width="116" height="36" rx="7" fill="rgba(15,23,42,0.75)" stroke="#F59E0B" strokeWidth="1.2" />
              <text x={x + 58} y="48" textAnchor="middle" fontSize="10.5" fill="#E2E8F0">{step}</text>
              {i < lecture.length - 1 && (
                <line x1={x + 116} y1="44" x2={x + 135} y2="44" stroke="#64748B" strokeWidth="1.3" markerEnd="url(#fm-arrow)" />
              )}
            </g>
          );
        })}

        <text x="12" y="92" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#34D399">
          B. Simulator Discrete-Time Implementation (src/simulation/demodulation.ts)
        </text>
        {sim.map((step, i) => {
          const x = 12 + i * 138;
          return (
            <g key={step}>
              <rect x={x} y="100" width="116" height="36" rx="7" fill="rgba(15,23,42,0.75)" stroke="#10B981" strokeWidth="1.2" />
              <text x={x + 58} y="122" textAnchor="middle" fontSize="10.5" fill="#E2E8F0">{step}</text>
              {i < sim.length - 1 && (
                <line x1={x + 116} y1="118" x2={x + 135} y2="118" stroke="#64748B" strokeWidth="1.3" markerEnd="url(#fm-arrow)" />
              )}
            </g>
          );
        })}
      </svg>
      <figcaption className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
        Figure 9: Both approaches recover instantaneous frequency fi(t) − fc. Row A matches Chapter 3&rsquo;s 3-block conceptual discriminator (Differentiator → Envelope Detector → DC Blocking); practical receivers and Row B (the simulator) add IF bandpass filtering, hard amplitude limiting, and baseband audio LPF.
      </figcaption>
    </figure>
  );
}

/** Diagram 10: Chapter 4 Receiver Model Marking Exact Pre-Detection and Post-Detection SNR Nodes */
export function SNRMeasurementPointsDiagram() {
  return (
    <figure className="my-3 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0B1220] p-3.5 overflow-x-auto">
      <svg viewBox="0 0 720 148" className="w-full min-w-[560px] h-auto" role="img" aria-label="Receiver architecture showing pre-detection and post-detection SNR measurement points">
        <defs>
          <marker id="snr-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
          </marker>
        </defs>

        {/* Input */}
        <text x="58" y="62" textAnchor="middle" fontSize="10.5" fontFamily="JetBrains Mono, monospace" fill="#CBD5E1">r(t) = s(t) + w(t)</text>
        <line x1="116" y1="68" x2="152" y2="68" stroke="#64748B" strokeWidth="1.5" markerEnd="url(#snr-arrow)" />

        {/* BPF */}
        <rect x="156" y="44" width="124" height="48" rx="8" fill="rgba(15,23,42,0.8)" stroke="#3B82F6" strokeWidth="1.4" />
        <text x="218" y="65" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#E2E8F0">RF/IF Bandpass</text>
        <text x="218" y="80" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#60A5FA">Bandwidth BT</text>

        <line x1="280" y1="68" x2="366" y2="68" stroke="#64748B" strokeWidth="1.5" markerEnd="url(#snr-arrow)" />

        {/* Pre-detection probe */}
        <circle cx="323" cy="68" r="5" fill="#F59E0B" />
        <line x1="323" y1="73" x2="323" y2="112" stroke="#F59E0B" strokeDasharray="3 2" strokeWidth="1.4" />
        <rect x="242" y="112" width="162" height="28" rx="6" fill="rgba(245,158,11,0.14)" stroke="#F59E0B" strokeWidth="1" />
        <text x="323" y="130" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#FBBF24">
          SNR_pre = Ps / (N0 · BT)
        </text>

        {/* Demodulator */}
        <rect x="370" y="44" width="114" height="48" rx="8" fill="rgba(15,23,42,0.8)" stroke="#A855F7" strokeWidth="1.4" />
        <text x="427" y="65" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#E2E8F0">Demodulator</text>
        <text x="427" y="80" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#C084FC">AM or FM</text>

        <line x1="484" y1="68" x2="516" y2="68" stroke="#64748B" strokeWidth="1.5" markerEnd="url(#snr-arrow)" />

        {/* Baseband LPF */}
        <rect x="520" y="44" width="110" height="48" rx="8" fill="rgba(15,23,42,0.8)" stroke="#10B981" strokeWidth="1.4" />
        <text x="575" y="65" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#E2E8F0">Baseband LPF</text>
        <text x="575" y="80" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#34D399">Cutoff W</text>

        <line x1="630" y1="68" x2="688" y2="68" stroke="#64748B" strokeWidth="1.5" markerEnd="url(#snr-arrow)" />

        {/* Post-detection probe */}
        <circle cx="662" cy="68" r="5" fill="#22D3EE" />
        <line x1="662" y1="73" x2="662" y2="112" stroke="#22D3EE" strokeDasharray="3 2" strokeWidth="1.4" />
        <rect x="548" y="112" width="164" height="28" rx="6" fill="rgba(34,211,238,0.14)" stroke="#22D3EE" strokeWidth="1" />
        <text x="630" y="130" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#22D3EE">
          SNR_post (Recovered Audio)
        </text>
      </svg>
      <figcaption className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
        Figure 10: Chapter 4 receiver model distinguishing Pre-Detection SNR (after IF filter BT, before demodulator) from Post-Detection SNR (after demodulator and audio LPF).
      </figcaption>
    </figure>
  );
}

/** Diagram 11: Actual Dual-Branch DSP Pipeline Inside AM/FM LAB */
export function SimulatorPipelineDiagram() {
  return (
    <figure className="my-3 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0B1220] p-3.5 overflow-x-auto">
      <svg viewBox="0 0 740 198" className="w-full min-w-[600px] h-auto" role="img" aria-label="Dual-branch DSP architecture implemented inside the AM/FM simulator">
        <defs>
          <marker id="pipe-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
          </marker>
        </defs>

        {/* Shared Signal Generator */}
        <rect x="10" y="68" width="114" height="62" rx="8" fill="rgba(15,23,42,0.85)" stroke="#F59E0B" strokeWidth="1.5" />
        <text x="67" y="92" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#FBBF24">Shared Generator</text>
        <text x="67" y="107" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">m(t) &amp; c(t)</text>
        <text x="67" y="120" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#64748B">N=8192, fs=1MHz</text>

        {/* Branch lines */}
        <path d="M 124,84 L 148,84 L 148,44 L 166,44" fill="none" stroke="#3B82F6" strokeWidth="1.4" markerEnd="url(#pipe-arrow)" />
        <path d="M 124,114 L 148,114 L 148,154 L 166,154" fill="none" stroke="#10B981" strokeWidth="1.4" markerEnd="url(#pipe-arrow)" />

        {/* AM Branch */}
        <rect x="170" y="20" width="116" height="48" rx="7" fill="rgba(15,23,42,0.8)" stroke="#3B82F6" strokeWidth="1.3" />
        <text x="228" y="40" textAnchor="middle" fontSize="10" fontWeight="600" fill="#E2E8F0">AM Modulator</text>
        <text x="228" y="55" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#60A5FA">DSB-LC / DSB-SC</text>
        <line x1="286" y1="44" x2="314" y2="44" stroke="#64748B" strokeWidth="1.3" markerEnd="url(#pipe-arrow)" />

        <rect x="318" y="20" width="116" height="48" rx="7" fill="rgba(15,23,42,0.8)" stroke="#EF4444" strokeWidth="1.3" />
        <text x="376" y="40" textAnchor="middle" fontSize="10" fontWeight="600" fill="#E2E8F0">Channel (AM)</text>
        <text x="376" y="55" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#F87171">α·sAM + Box-Muller</text>
        <line x1="434" y1="44" x2="462" y2="44" stroke="#64748B" strokeWidth="1.3" markerEnd="url(#pipe-arrow)" />

        <rect x="466" y="20" width="128" height="48" rx="7" fill="rgba(15,23,42,0.8)" stroke="#3B82F6" strokeWidth="1.3" />
        <text x="530" y="40" textAnchor="middle" fontSize="10" fontWeight="600" fill="#E2E8F0">AM Demodulator</text>
        <text x="530" y="55" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#60A5FA">IF BPF → Rect/RC → LPF</text>

        {/* FM Branch */}
        <rect x="170" y="130" width="116" height="48" rx="7" fill="rgba(15,23,42,0.8)" stroke="#10B981" strokeWidth="1.3" />
        <text x="228" y="150" textAnchor="middle" fontSize="10" fontWeight="600" fill="#E2E8F0">FM Modulator</text>
        <text x="228" y="165" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#34D399">Trap. ∫m(τ)dτ</text>
        <line x1="286" y1="154" x2="314" y2="154" stroke="#64748B" strokeWidth="1.3" markerEnd="url(#pipe-arrow)" />

        <rect x="318" y="130" width="116" height="48" rx="7" fill="rgba(15,23,42,0.8)" stroke="#EF4444" strokeWidth="1.3" />
        <text x="376" y="150" textAnchor="middle" fontSize="10" fontWeight="600" fill="#E2E8F0">Channel (FM)</text>
        <text x="376" y="165" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#F87171">α·sFM + Box-Muller</text>
        <line x1="434" y1="154" x2="462" y2="154" stroke="#64748B" strokeWidth="1.3" markerEnd="url(#pipe-arrow)" />

        <rect x="466" y="130" width="128" height="48" rx="7" fill="rgba(15,23,42,0.8)" stroke="#10B981" strokeWidth="1.3" />
        <text x="530" y="150" textAnchor="middle" fontSize="10" fontWeight="600" fill="#E2E8F0">FM Demodulator</text>
        <text x="530" y="165" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#34D399">BPF→Lim→Hilbert dθ/dt</text>

        {/* Merge to Metrics & FFT */}
        <path d="M 594,44 L 612,44 L 612,84 L 626,84" fill="none" stroke="#3B82F6" strokeWidth="1.4" markerEnd="url(#pipe-arrow)" />
        <path d="M 594,154 L 612,154 L 612,114 L 626,114" fill="none" stroke="#10B981" strokeWidth="1.4" markerEnd="url(#pipe-arrow)" />

        <rect x="630" y="64" width="102" height="70" rx="8" fill="rgba(15,23,42,0.85)" stroke="#22D3EE" strokeWidth="1.5" />
        <text x="681" y="88" textAnchor="middle" fontSize="10" fontWeight="600" fill="#22D3EE">Metrics &amp; FFT</text>
        <text x="681" y="104" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">MSE / NRMSE</text>
        <text x="681" y="118" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">Out SNR &amp; Radix-2</text>

        {/* Shared noise seed note */}
        <text x="376" y="102" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">
          Same PRNG seed · Equal-SNR or Shared Weak-Signal Noise Floor
        </text>
      </svg>
      <figcaption className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
        Figure 11: Exact dual-branch execution flow in src/simulation/engine.ts. Both AM and FM always share the identical message array m(t) and deterministic noise seed so comparisons remain fair.
      </figcaption>
    </figure>
  );
}
