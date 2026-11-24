import React from 'react';

/**
 * 20 mathematically computed, responsive SVG engineering diagrams for the Learning Guide.
 * Every waveform is evaluated from its exact analytical formula rather than hand-drawn curves.
 */

function samplePath(
  fn: (u: number) => number,
  x0: number,
  width: number,
  yCenter: number,
  yScale: number,
  steps = 240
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

function DiagramCard({
  caption,
  children,
}: {
  caption: string;
  children: React.ReactNode;
}) {
  return (
    <figure className="my-3.5 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-900 dark:bg-[#0B1220] p-3.5 overflow-x-auto">
      {children}
      <figcaption className="text-[12px] text-slate-300 dark:text-slate-400 mt-2 leading-relaxed">
        {caption}
      </figcaption>
    </figure>
  );
}

/** 1. Complete Analog Communication System */
export function CommChainDiagram() {
  const blocks = [
    { label: 'Info Source', sub: 'Voice / Audio', x: 10, color: '#94A3B8' },
    { label: 'Message', sub: 'm(t) baseband', x: 118, color: '#F59E0B' },
    { label: 'Modulator', sub: 'AM or FM', x: 226, color: '#3B82F6' },
    { label: 'Channel', sub: 'α · s(t) + n(t)', x: 334, color: '#EF4444' },
    { label: 'Receiver', sub: 'IF BPF + Rx', x: 442, color: '#10B981' },
    { label: 'Demodulator', sub: 'Env / Discrim.', x: 550, color: '#10B981' },
    { label: 'Destination', sub: 'Recovered m̂(t)', x: 658, color: '#22D3EE' },
  ];

  return (
    <DiagramCard caption="Figure 1: Complete analog communication system chain from low-frequency baseband message m(t) to high-frequency passband RF transmission and back to recovered baseband audio m̂(t).">
      <svg viewBox="0 0 760 136" className="w-full min-w-[620px] h-auto" role="img" aria-label="Complete analog communication system block diagram">
        <defs>
          <marker id="d1-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
          </marker>
        </defs>
        <rect x="114" y="10" width="102" height="16" rx="4" fill="rgba(245,158,11,0.16)" />
        <text x="165" y="21" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#FBBF24">BASEBAND</text>
        <rect x="222" y="10" width="318" height="16" rx="4" fill="rgba(59,130,246,0.16)" />
        <text x="381" y="21" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#60A5FA">RF / PASSBAND (around fc)</text>
        <rect x="546" y="10" width="206" height="16" rx="4" fill="rgba(34,211,238,0.16)" />
        <text x="649" y="21" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#22D3EE">BASEBAND</text>

        {blocks.map((b, idx) => (
          <g key={b.label}>
            <rect x={b.x} y={40} width="92" height="52" rx="8" fill="rgba(15,23,42,0.85)" stroke={b.color} strokeWidth="1.4" />
            <text x={b.x + 46} y={62} textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#F1F5F9">{b.label}</text>
            <text x={b.x + 46} y={78} textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">{b.sub}</text>
            {idx < blocks.length - 1 && (
              <line x1={b.x + 92} y1={66} x2={blocks[idx + 1].x - 2} y2={66} stroke="#64748B" strokeWidth="1.5" markerEnd="url(#d1-arrow)" />
            )}
          </g>
        ))}

        <line x1="272" y1="120" x2="272" y2="95" stroke="#3B82F6" strokeWidth="1.4" markerEnd="url(#d1-arrow)" />
        <text x="272" y="131" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#60A5FA">Carrier c(t) = Ac cos(2πfct)</text>

        <line x1="380" y1="120" x2="380" y2="95" stroke="#EF4444" strokeWidth="1.4" markerEnd="url(#d1-arrow)" />
        <text x="380" y="131" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#F87171">AWGN w(t)</text>
      </svg>
    </DiagramCard>
  );
}

/** 2. Baseband vs Passband & Sinusoidal Signal Properties */
export function BasebandPassbandDiagram() {
  const wavePath = samplePath((u) => Math.cos(2 * Math.PI * 2.5 * u - 0.5), 36, 260, 74, 34, 200);
  return (
    <DiagramCard caption="Figure 2: Left — Sinusoidal time waveform x(t) = A cos(2πft + φ) showing amplitude A, period T = 1/f, and phase shift φ. Right — Baseband spectrum centered near 0 Hz versus modulated passband spectrum translated to carrier frequency fc.">
      <svg viewBox="0 0 720 156" className="w-full min-w-[540px] h-auto" role="img" aria-label="Sinusoidal time parameters and baseband versus passband frequency spectrum">
        <text x="168" y="16" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#F1F5F9">Time Domain: x(t) = A cos(2π f t + φ)</text>
        <line x1="36" y1="74" x2="310" y2="74" stroke="#475569" strokeWidth="1" />
        <line x1="36" y1="28" x2="36" y2="118" stroke="#475569" strokeWidth="1" />
        <line x1="36" y1="40" x2="296" y2="40" stroke="#F59E0B" strokeDasharray="3 3" strokeOpacity="0.45" />
        <text x="30" y="43" textAnchor="end" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#FBBF24">+A</text>
        <text x="30" y="77" textAnchor="end" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">0</text>
        <text x="30" y="111" textAnchor="end" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#FBBF24">−A</text>
        <path d={wavePath} fill="none" stroke="#F59E0B" strokeWidth="2" />
        <line x1="57" y1="126" x2="161" y2="126" stroke="#38BDF8" strokeWidth="1.3" />
        <line x1="57" y1="121" x2="57" y2="131" stroke="#38BDF8" strokeWidth="1.3" />
        <line x1="161" y1="121" x2="161" y2="131" stroke="#38BDF8" strokeWidth="1.3" />
        <text x="109" y="142" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#38BDF8">Period T = 1 / f</text>

        <text x="530" y="16" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#F1F5F9">Frequency Domain: Baseband vs. Passband</text>
        <line x1="362" y1="112" x2="694" y2="112" stroke="#475569" strokeWidth="1.2" />
        <line x1="362" y1="28" x2="362" y2="112" stroke="#475569" strokeWidth="1.2" />
        {/* Baseband triangle */}
        <path d="M 362,112 L 362,58 Q 396,62 432,112 Z" fill="rgba(245,158,11,0.28)" stroke="#F59E0B" strokeWidth="1.6" />
        <text x="394" y="48" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#FBBF24">Baseband</text>
        <text x="362" y="126" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">0</text>
        <text x="432" y="126" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#FBBF24">W</text>

        {/* Passband around fc */}
        <path d="M 526,112 L 580,58 L 634,112 Z" fill="rgba(59,130,246,0.26)" stroke="#3B82F6" strokeWidth="1.6" />
        <line x1="580" y1="112" x2="580" y2="38" stroke="#60A5FA" strokeWidth="2.2" />
        <circle cx="580" cy="38" r="3" fill="#60A5FA" />
        <text x="580" y="31" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#60A5FA">Passband (RF)</text>
        <text x="526" y="126" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">fc−W</text>
        <text x="580" y="126" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#60A5FA">fc</text>
        <text x="634" y="126" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">fc+W</text>
        <text x="580" y="143" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#34D399">Modulation shifts [0, W] → [fc−W, fc+W]</text>
      </svg>
    </DiagramCard>
  );
}

/** 3. Message Signal and High-Frequency Carrier Timescale Comparison */
export function MessageCarrierDiagram() {
  const msgPath = samplePath((u) => Math.cos(2 * Math.PI * 1 * u), 48, 610, 42, 22, 200);
  const carPath = samplePath((u) => Math.cos(2 * Math.PI * 25 * u), 48, 610, 108, 22, 420);

  return (
    <DiagramCard caption="Figure 3: Direct timescale comparison over 250 μs. One cycle of a 4 kHz message spans 25 full cycles of a 100 kHz carrier (fc / fm = 25), enabling clean envelope or instantaneous-frequency modulation.">
      <svg viewBox="0 0 680 152" className="w-full min-w-[520px] h-auto" role="img" aria-label="Timescale comparison between 4 kHz message and 100 kHz carrier">
        <line x1="48" y1="42" x2="658" y2="42" stroke="#334155" strokeWidth="1" strokeDasharray="2 3" />
        <path d={msgPath} fill="none" stroke="#F59E0B" strokeWidth="2" />
        <text x="48" y="14" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#FBBF24">
          Message m(t): 1 cycle at fm = 4 kHz (Tm = 250 μs · λ/4 = 18.75 km if radiated directly)
        </text>
        <line x1="48" y1="108" x2="658" y2="108" stroke="#334155" strokeWidth="1" strokeDasharray="2 3" />
        <path d={carPath} fill="none" stroke="#60A5FA" strokeWidth="1.4" />
        <text x="48" y="80" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#60A5FA">
          Carrier c(t): 25 cycles at fc = 100 kHz (Tc = 10 μs · at 100 MHz FM broadcast, λ/4 = 0.75 m)
        </text>
        <text x="658" y="145" textAnchor="end" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">
          0 μs ─────────────────────────────── 250 μs
        </text>
      </svg>
    </DiagramCard>
  );
}

/** 4. AM Generation Process (6-Step Visual & Mathematical Pipeline) */
export function AMGenerationDiagram() {
  const mPath = samplePath((u) => Math.cos(2 * Math.PI * 1.5 * u), 14, 130, 56, 20, 120);
  const aPath = samplePath((u) => 0.45 + 0.35 * Math.cos(2 * Math.PI * 1.5 * u), 192, 140, 74, 34, 120);
  const cPath = samplePath((u) => Math.cos(2 * Math.PI * 16 * u), 380, 120, 56, 20, 220);
  const sPath = samplePath(
    (u) => (0.55 + 0.32 * Math.cos(2 * Math.PI * 1.5 * u)) * Math.cos(2 * Math.PI * 16 * u),
    546,
    158,
    56,
    26,
    260
  );
  const envTop = samplePath((u) => 0.55 + 0.32 * Math.cos(2 * Math.PI * 1.5 * u), 546, 158, 56, 26, 120);

  return (
    <DiagramCard caption="Figure 4: Step-by-step Conventional AM generation: scale m(t) by ka, add DC offset +1 to obtain the non-negative amplitude-control signal a(t) = 1 + ka m(t), and multiply by carrier c(t) = Ac cos(2πfct).">
      <svg viewBox="0 0 720 124" className="w-full min-w-[580px] h-auto" role="img" aria-label="AM generation process block diagram and signal waveforms">
        <defs>
          <marker id="d4-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
          </marker>
        </defs>
        <rect x="8" y="14" width="144" height="86" rx="8" fill="rgba(15,23,42,0.85)" stroke="#F59E0B" strokeWidth="1.2" />
        <text x="80" y="30" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#FBBF24">1. Message m(t)</text>
        <line x1="14" y1="56" x2="144" y2="56" stroke="#334155" strokeWidth="1" />
        <path d={mPath} fill="none" stroke="#F59E0B" strokeWidth="1.8" />

        <line x1="152" y1="56" x2="180" y2="56" stroke="#64748B" strokeWidth="1.4" markerEnd="url(#d4-arr)" />
        <text x="166" y="47" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">×ka +1</text>

        <rect x="184" y="14" width="156" height="86" rx="8" fill="rgba(15,23,42,0.85)" stroke="#38BDF8" strokeWidth="1.2" />
        <text x="262" y="30" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#38BDF8">2. Control Ac[1+ka·m(t)]</text>
        <line x1="192" y1="86" x2="332" y2="86" stroke="#334155" strokeWidth="1" />
        <path d={aPath} fill="none" stroke="#38BDF8" strokeWidth="1.8" />

        <line x1="340" y1="56" x2="368" y2="56" stroke="#64748B" strokeWidth="1.4" markerEnd="url(#d4-arr)" />
        <text x="354" y="47" textAnchor="middle" fontSize="11" fontWeight="700" fill="#E2E8F0">×</text>

        <rect x="372" y="14" width="136" height="86" rx="8" fill="rgba(15,23,42,0.85)" stroke="#818CF8" strokeWidth="1.2" />
        <text x="440" y="30" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#A5B4FC">3. Carrier cos(2πfct)</text>
        <line x1="380" y1="56" x2="500" y2="56" stroke="#334155" strokeWidth="1" />
        <path d={cPath} fill="none" stroke="#818CF8" strokeWidth="1.3" />

        <line x1="508" y1="56" x2="534" y2="56" stroke="#64748B" strokeWidth="1.4" markerEnd="url(#d4-arr)" />
        <text x="521" y="47" textAnchor="middle" fontSize="11" fontWeight="700" fill="#E2E8F0">=</text>

        <rect x="538" y="14" width="174" height="86" rx="8" fill="rgba(15,23,42,0.85)" stroke="#3B82F6" strokeWidth="1.4" />
        <text x="625" y="30" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#60A5FA">4. AM Output sAM(t)</text>
        <line x1="546" y1="56" x2="704" y2="56" stroke="#334155" strokeWidth="1" />
        <path d={sPath} fill="none" stroke="#3B82F6" strokeWidth="1.3" />
        <path d={envTop} fill="none" stroke="#F59E0B" strokeWidth="1.3" strokeDasharray="3 2" />

        <text x="360" y="116" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">
          sAM(t) = Ac [1 + ka m(t)] cos(2π fc t)  ·  Envelope stays positive whenever |ka m(t)| ≤ 1
        </text>
      </svg>
    </DiagramCard>
  );
}

/** 5. AM Under-, Critical-, and Over-Modulation Conditions */
export function AMConditionsDiagram() {
  const cases = [
    { mu: 0.5, title: 'Under-Modulated (μ = 0.5)', color: '#3B82F6', envColor: '#F59E0B', note: 'Amax = 1.5Ac, Amin = 0.5Ac (clean)' },
    { mu: 1.0, title: '100% Modulated (μ = 1.0)', color: '#10B981', envColor: '#F59E0B', note: 'Amax = 2.0Ac, Amin = 0 (max clean η)' },
    { mu: 1.35, title: 'Over-Modulated (μ = 1.35)', color: '#EF4444', envColor: '#F97316', note: 'Crosses 0 → 180° phase flip & fold!' },
  ];

  return (
    <DiagramCard caption="Figure 5: Conventional AM modulation regimes. Dashed orange curves show the rectified envelope |1 + μ cos(2πfmt)| traced by a diode detector. At μ > 1, negative troughs fold upward and distort the recovered waveform.">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {cases.map((c) => {
          const scale = 24 / (1 + 1.35);
          const carrierPath = samplePath(
            (u) => (1 + c.mu * Math.cos(2 * Math.PI * 2 * u)) * Math.cos(2 * Math.PI * 26 * u),
            12, 216, 66, scale * 1.9, 320
          );
          const envTop = samplePath(
            (u) => Math.abs(1 + c.mu * Math.cos(2 * Math.PI * 2 * u)),
            12, 216, 66, scale * 1.9, 180
          );
          const envBot = samplePath(
            (u) => -Math.abs(1 + c.mu * Math.cos(2 * Math.PI * 2 * u)),
            12, 216, 66, scale * 1.9, 180
          );
          return (
            <div key={c.title} className="rounded-lg border border-slate-700/80 bg-[#0F172A] p-2.5">
              <div className="text-[11.5px] font-semibold text-slate-100 mb-1">{c.title}</div>
              <svg viewBox="0 0 240 128" className="w-full h-auto" role="img" aria-label={c.title}>
                <line x1="12" y1="66" x2="228" y2="66" stroke="#334155" strokeWidth="1" />
                <path d={carrierPath} fill="none" stroke={c.color} strokeWidth="1.2" opacity="0.95" />
                <path d={envTop} fill="none" stroke={c.envColor} strokeWidth="1.5" strokeDasharray="4 3" />
                <path d={envBot} fill="none" stroke={c.envColor} strokeWidth="1.5" strokeDasharray="4 3" />
              </svg>
              <div className="text-[10.5px] font-mono text-slate-400 mt-1">{c.note}</div>
            </div>
          );
        })}
      </div>
    </DiagramCard>
  );
}

/** 6. Annotated Single-Tone Conventional AM Frequency Spectrum */
export function AMSpectrumDiagram() {
  return (
    <DiagramCard caption="Figure 6: One-sided positive-frequency AM spectrum (cosine amplitudes Ac and μAc/2) at fc = 100 kHz, fm = 4 kHz. In Chapter 3's two-sided Fourier transform S(f), impulse weights are half (Ac/2 and μAc/4) at both +f and −f.">
      <svg viewBox="0 0 680 158" className="w-full min-w-[500px] h-auto" role="img" aria-label="Conventional AM frequency spectrum showing carrier, LSB, and USB">
        <line x1="50" y1="114" x2="640" y2="114" stroke="#475569" strokeWidth="1.3" />
        <line x1="50" y1="22" x2="50" y2="114" stroke="#475569" strokeWidth="1.3" />
        <line x1="345" y1="114" x2="345" y2="30" stroke="#3B82F6" strokeWidth="3" />
        <circle cx="345" cy="30" r="4" fill="#3B82F6" />
        <text x="345" y="21" textAnchor="middle" fontSize="10.5" fontFamily="JetBrains Mono, monospace" fill="#60A5FA">Carrier (Ac)</text>

        <line x1="225" y1="114" x2="225" y2="72" stroke="#F59E0B" strokeWidth="2.8" />
        <circle cx="225" cy="72" r="3.5" fill="#F59E0B" />
        <text x="225" y="61" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#FBBF24">LSB (μAc / 2)</text>

        <line x1="465" y1="114" x2="465" y2="72" stroke="#10B981" strokeWidth="2.8" />
        <circle cx="465" cy="72" r="3.5" fill="#10B981" />
        <text x="465" y="61" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#34D399">USB (μAc / 2)</text>

        <line x1="225" y1="140" x2="465" y2="140" stroke="#22D3EE" strokeWidth="1.4" />
        <line x1="225" y1="134" x2="225" y2="146" stroke="#22D3EE" strokeWidth="1.4" />
        <line x1="465" y1="134" x2="465" y2="146" stroke="#22D3EE" strokeWidth="1.4" />
        <text x="345" y="154" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#22D3EE">Occupied Bandwidth BAM = 2 fm (general: 2W)</text>

        <text x="225" y="129" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#CBD5E1">fc − fm (96 kHz)</text>
        <text x="345" y="129" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#CBD5E1">fc (100 kHz)</text>
        <text x="465" y="129" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#CBD5E1">fc + fm (104 kHz)</text>
        <text x="635" y="129" textAnchor="end" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">f (kHz)</text>
      </svg>
    </DiagramCard>
  );
}

/** 7. AM Envelope Detector Circuit Schematic + RC Time Constant Effects */
export function EnvelopeDetectorDiagram() {
  const envIdeal = samplePath((u) => 0.65 + 0.35 * Math.cos(2 * Math.PI * 1.5 * u), 266, 185, 108, 46, 140);
  const smallTau = samplePath(
    (u) => {
      const env = 0.65 + 0.35 * Math.cos(2 * Math.PI * 1.5 * u);
      const frac = (u * 13) % 1;
      return env * Math.exp(-frac * 1.15);
    },
    266, 185, 108, 46, 200
  );
  const envIdealR = samplePath((u) => 0.65 + 0.35 * Math.cos(2 * Math.PI * 1.5 * u), 482, 185, 108, 46, 140);
  const largeTau = samplePath(
    (u) => {
      const env = 0.65 + 0.35 * Math.cos(2 * Math.PI * 1.5 * u);
      const slowDecay = 1.0 * Math.exp(-((u * 1.5) % 1) * 0.42);
      return Math.max(env, u > 0.08 && u < 0.48 ? slowDecay : env);
    },
    482, 185, 108, 46, 180
  );

  return (
    <DiagramCard caption="Figure 7: Left — Classic half-wave diode-RC envelope detector circuit (Chapter 3). Center & Right — Choosing τ = RC requires 1/ωc ≪ RC ≪ 1/ωm so the capacitor smooths carrier peaks without diagonal clipping.">
      <svg viewBox="0 0 690 144" className="w-full min-w-[540px] h-auto" role="img" aria-label="AM diode RC envelope detector schematic and RC time constant effects">
        {/* Left: Diode-RC Circuit Schematic */}
        <text x="122" y="16" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#60A5FA">Diode-RC Detector Circuit</text>
        <text x="14" y="54" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#CBD5E1">sAM(t)</text>
        <line x1="52" y1="50" x2="78" y2="50" stroke="#94A3B8" strokeWidth="1.8" />
        {/* Diode symbol */}
        <polygon points="78,41 78,59 96,50" fill="none" stroke="#F59E0B" strokeWidth="1.8" />
        <line x1="96" y1="41" x2="96" y2="59" stroke="#F59E0B" strokeWidth="1.8" />
        <text x="87" y="34" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#FBBF24">D</text>
        <line x1="96" y1="50" x2="210" y2="50" stroke="#94A3B8" strokeWidth="1.8" />
        {/* Capacitor C */}
        <line x1="130" y1="50" x2="130" y2="72" stroke="#94A3B8" strokeWidth="1.6" />
        <line x1="120" y1="72" x2="140" y2="72" stroke="#38BDF8" strokeWidth="2" />
        <line x1="120" y1="79" x2="140" y2="79" stroke="#38BDF8" strokeWidth="2" />
        <line x1="130" y1="79" x2="130" y2="108" stroke="#94A3B8" strokeWidth="1.6" />
        <text x="112" y="79" textAnchor="end" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#38BDF8">C</text>
        {/* Resistor R */}
        <line x1="174" y1="50" x2="174" y2="62" stroke="#94A3B8" strokeWidth="1.6" />
        <rect x="168" y="62" width="12" height="30" rx="2" fill="none" stroke="#10B981" strokeWidth="1.6" />
        <line x1="174" y1="92" x2="174" y2="108" stroke="#94A3B8" strokeWidth="1.6" />
        <text x="188" y="80" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#34D399">R</text>
        {/* Ground rail */}
        <line x1="52" y1="108" x2="210" y2="108" stroke="#64748B" strokeWidth="1.6" />
        <circle cx="210" cy="50" r="3" fill="#22D3EE" />
        <circle cx="210" cy="108" r="3" fill="#64748B" />
        <text x="216" y="54" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#22D3EE">vC(t)</text>
        <text x="122" y="130" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">Then DC Block → m̂(t)</text>

        {/* Center: Small tau */}
        <text x="358" y="16" textAnchor="middle" fontSize="10" fontWeight="600" fill="#FBBF24">RC Too Small: Carrier Ripple</text>
        <path d={envIdeal} fill="none" stroke="#94A3B8" strokeWidth="1.1" strokeDasharray="3 3" />
        <path d={smallTau} fill="none" stroke="#F59E0B" strokeWidth="1.7" />
        <text x="358" y="130" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">Discharges too fast between peaks</text>

        {/* Right: Large tau */}
        <text x="574" y="16" textAnchor="middle" fontSize="10" fontWeight="600" fill="#F87171">RC Too Large: Diagonal Clipping</text>
        <path d={envIdealR} fill="none" stroke="#94A3B8" strokeWidth="1.1" strokeDasharray="3 3" />
        <path d={largeTau} fill="none" stroke="#EF4444" strokeWidth="1.7" />
        <text x="574" y="130" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">Cannot track steep falling slope</text>
      </svg>
    </DiagramCard>
  );
}

/** 8. DSB-SC Coherent Detection & Costas Loop */
export function DSBSCCoherentDiagram() {
  return (
    <DiagramCard caption="Figure 8: DSB-SC coherent product detector (top) multiplies r(t) by a phase-locked local oscillator Ac' cos(2πfct + φ) and low-pass filters to ½ Ac Ac' cos(φ) m(t). A Costas Loop (bottom) tracks φ → 0 without a transmitted carrier.">
      <svg viewBox="0 0 700 162" className="w-full min-w-[540px] h-auto" role="img" aria-label="DSB-SC coherent detector and Costas loop architecture">
        <defs>
          <marker id="d8-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
          </marker>
        </defs>
        {/* Coherent Detector Row */}
        <text x="14" y="18" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#FBBF24">A. Coherent Product Detector</text>
        <text x="14" y="54" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#CBD5E1">sDSB-SC(t)</text>
        <line x1="82" y1="50" x2="128" y2="50" stroke="#64748B" strokeWidth="1.5" markerEnd="url(#d8-arr)" />
        <circle cx="144" cy="50" r="15" fill="rgba(15,23,42,0.9)" stroke="#F59E0B" strokeWidth="1.5" />
        <text x="144" y="54" textAnchor="middle" fontSize="13" fontWeight="700" fill="#FBBF24">×</text>
        <line x1="144" y1="88" x2="144" y2="66" stroke="#3B82F6" strokeWidth="1.4" markerEnd="url(#d8-arr)" />
        <text x="144" y="99" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#60A5FA">LO: Ac&apos; cos(2πfct + φ)</text>

        <line x1="159" y1="50" x2="218" y2="50" stroke="#64748B" strokeWidth="1.5" markerEnd="url(#d8-arr)" />
        <rect x="222" y="32" width="128" height="36" rx="7" fill="rgba(15,23,42,0.85)" stroke="#10B981" strokeWidth="1.4" />
        <text x="286" y="48" textAnchor="middle" fontSize="10" fontWeight="600" fill="#F1F5F9">Low-Pass Filter</text>
        <text x="286" y="61" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#34D399">Rejects 2fc term</text>
        <line x1="350" y1="50" x2="394" y2="50" stroke="#64748B" strokeWidth="1.5" markerEnd="url(#d8-arr)" />
        <rect x="398" y="30" width="286" height="40" rx="7" fill="rgba(16,185,129,0.12)" stroke="#10B981" strokeWidth="1.2" />
        <text x="541" y="47" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#34D399">vo(t) = ½ Ac Ac&apos; cos(φ) m(t)</text>
        <text x="541" y="62" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">φ = 0 → max output  |  φ = ±90° → Quadrature Null (0)</text>

        {/* Costas Loop Summary Row */}
        <rect x="14" y="114" width="670" height="40" rx="8" fill="rgba(30,41,59,0.55)" stroke="#334155" strokeWidth="1" />
        <text x="26" y="130" fontSize="9.5" fontWeight="600" fill="#38BDF8">B. Costas Loop Carrier Recovery (I &amp; Q Branches):</text>
        <text x="26" y="145" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#CBD5E1">
          I-branch (cos) → LPF → m(t) cos(φ)   &amp;   Q-branch (sin) → LPF → m(t) sin(φ)   ⇒   I × Q ∝ sin(2φ) → Loop Filter → VCO locks φ → 0
        </text>
      </svg>
    </DiagramCard>
  );
}

/** 9. SSB Sideband Comparison (AM vs DSB-SC vs SSB vs VSB) */
export function AMFamilySpectraDiagram() {
  const rows = [
    { name: 'Conventional AM', bw: '2W', carrier: true, lsb: 'full', usb: 'full', color: '#3B82F6' },
    { name: 'DSB-SC', bw: '2W', carrier: false, lsb: 'full', usb: 'full', color: '#F59E0B' },
    { name: 'SSB (USB only)', bw: 'W', carrier: false, lsb: 'none', usb: 'full', color: '#10B981' },
    { name: 'VSB (USB + vestige)', bw: 'W + fv', carrier: false, lsb: 'vestige', usb: 'full', color: '#A855F7' },
  ];

  return (
    <DiagramCard caption="Figure 9: Positive-frequency spectral comparison across the linear modulation family. SSB cuts transmission bandwidth in half (W vs. 2W) by eliminating one redundant sideband; VSB keeps a tapered vestige around fc to ease filter design.">
      <svg viewBox="0 0 680 232" className="w-full min-w-[520px] h-auto" role="img" aria-label="Spectrum comparison of AM, DSB-SC, SSB, and VSB">
        {rows.map((r, idx) => {
          const yBase = 48 + idx * 54;
          return (
            <g key={r.name}>
              <text x="14" y={yBase - 12} fontSize="10.5" fontWeight="600" fill="#F1F5F9">{r.name}</text>
              <text x="14" y={yBase + 2} fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">BT = {r.bw}</text>
              <line x1="185" y1={yBase} x2="640" y2={yBase} stroke="#334155" strokeWidth="1" />
              <line x1="410" y1={yBase - 34} x2="410" y2={yBase + 4} stroke="#475569" strokeDasharray="2 2" />
              {r.carrier && (
                <g>
                  <line x1="410" y1={yBase} x2="410" y2={yBase - 34} stroke={r.color} strokeWidth="2.6" />
                  <circle cx="410" cy={yBase - 34} r="3" fill={r.color} />
                </g>
              )}
              {r.lsb === 'full' && (
                <path d={`M 410,${yBase} L 410,${yBase - 22} L 310,${yBase} Z`} fill={r.color} fillOpacity="0.28" stroke={r.color} strokeWidth="1.4" />
              )}
              {r.lsb === 'vestige' && (
                <path d={`M 410,${yBase} L 410,${yBase - 16} Q 385,${yBase - 12} 372,${yBase} Z`} fill={r.color} fillOpacity="0.28" stroke={r.color} strokeWidth="1.4" />
              )}
              {r.usb === 'full' && (
                <path d={`M 410,${yBase} L 410,${yBase - 22} L 510,${yBase} Z`} fill={r.color} fillOpacity="0.32" stroke={r.color} strokeWidth="1.4" />
              )}
            </g>
          );
        })}
        <text x="310" y="224" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">fc − W</text>
        <text x="410" y="224" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#F1F5F9">fc</text>
        <text x="510" y="224" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">fc + W</text>
      </svg>
    </DiagramCard>
  );
}

/** 10. FM Generation Process */
export function FMGenerationDiagram() {
  const steps = [
    { title: '1. Message', sub: 'm(t)', detail: 'Baseband voltage', color: '#F59E0B' },
    { title: '2. Inst. Freq', sub: 'fi(t) = fc + kf·m(t)', detail: 'Frequency swing ±Δf', color: '#38BDF8' },
    { title: '3. Integrator', sub: 'θ(t) = 2π∫fi(τ)dτ', detail: 'Accumulated phase', color: '#A855F7' },
    { title: '4. Cosine Map', sub: 'Ac cos[θ(t)]', detail: 'Constant envelope ±Ac', color: '#10B981' },
  ];

  return (
    <DiagramCard caption="Figure 10: FM generation processing chain. Because instantaneous angular frequency is dθ/dt, integrating fi(t) = fc + kf m(t) yields the continuous instantaneous phase θ(t) fed into the constant-amplitude carrier cosine.">
      <svg viewBox="0 0 720 112" className="w-full min-w-[560px] h-auto" role="img" aria-label="FM generation mathematical pipeline">
        <defs>
          <marker id="d10-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
          </marker>
        </defs>
        {steps.map((s, idx) => {
          const x = 12 + idx * 178;
          return (
            <g key={s.title}>
              <rect x={x} y="16" width="154" height="68" rx="9" fill="rgba(15,23,42,0.85)" stroke={s.color} strokeWidth="1.4" />
              <text x={x + 77} y="36" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#F1F5F9">{s.title}</text>
              <text x={x + 77} y="54" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill={s.color}>{s.sub}</text>
              <text x={x + 77} y="72" textAnchor="middle" fontSize="8.5" fill="#94A3B8">{s.detail}</text>
              {idx < steps.length - 1 && (
                <line x1={x + 154} y1="50" x2={x + 175} y2="50" stroke="#64748B" strokeWidth="1.5" markerEnd="url(#d10-arr)" />
              )}
            </g>
          );
        })}
        <text x="360" y="102" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">
          Direct Hardware: VCO / Varactor  |  Indirect Hardware: Armstrong NBFM + ×n Multiplier  |  Simulator: Trapezoidal ∫m(τ)dτ
        </text>
      </svg>
    </DiagramCard>
  );
}

/** 11. FM Instantaneous Frequency & Constant-Envelope Waveform */
export function FMInstantaneousFreqDiagram() {
  const msgPath = samplePath((u) => Math.cos(2 * Math.PI * 1.5 * u), 50, 594, 38, 18, 220);
  const fiPath = samplePath((u) => Math.cos(2 * Math.PI * 1.5 * u), 50, 594, 94, 18, 220);
  const fmPath = samplePath(
    (u) => Math.cos(2 * Math.PI * 15 * u + 5.5 * Math.sin(2 * Math.PI * 1.5 * u)),
    50, 594, 158, 22, 460
  );

  return (
    <DiagramCard caption="Figure 11: Alignment of message m(t), instantaneous frequency fi(t) = fc + kf m(t), and constant-envelope FM waveform sFM(t). Positive m(t) peaks compress cycles toward fc + Δf; negative troughs stretch cycles toward fc − Δf.">
      <svg viewBox="0 0 680 198" className="w-full min-w-[520px] h-auto" role="img" aria-label="FM instantaneous frequency and constant-envelope waveform">
        <text x="50" y="14" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#FBBF24">1. Message m(t)</text>
        <line x1="50" y1="38" x2="644" y2="38" stroke="#334155" strokeWidth="1" strokeDasharray="2 3" />
        <path d={msgPath} fill="none" stroke="#F59E0B" strokeWidth="1.9" />

        <text x="50" y="70" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#38BDF8">2. Instantaneous Frequency fi(t) = fc + kf m(t)</text>
        <line x1="50" y1="94" x2="644" y2="94" stroke="#475569" strokeWidth="1" strokeDasharray="3 3" />
        <text x="44" y="80" textAnchor="end" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#38BDF8">fc+Δf</text>
        <text x="44" y="97" textAnchor="end" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">fc</text>
        <text x="44" y="114" textAnchor="end" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#38BDF8">fc−Δf</text>
        <path d={fiPath} fill="none" stroke="#38BDF8" strokeWidth="1.9" />

        <text x="50" y="130" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#34D399">3. FM Waveform sFM(t) — Strictly Constant Envelope ±Ac</text>
        <line x1="50" y1="136" x2="644" y2="136" stroke="#10B981" strokeOpacity="0.35" strokeDasharray="4 3" />
        <line x1="50" y1="180" x2="644" y2="180" stroke="#10B981" strokeOpacity="0.35" strokeDasharray="4 3" />
        <text x="44" y="140" textAnchor="end" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#34D399">+Ac</text>
        <text x="44" y="182" textAnchor="end" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#34D399">−Ac</text>
        <path d={fmPath} fill="none" stroke="#10B981" strokeWidth="1.5" />

        <text x="86" y="193" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#60A5FA">Compressed (fc + Δf)</text>
        <text x="248" y="193" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">Stretched (fc − Δf)</text>
        <text x="448" y="193" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#60A5FA">Compressed (fc + Δf)</text>
      </svg>
    </DiagramCard>
  );
}

/** 12. FM Bessel Sideband Spectrum & Carson's Bandwidth */
export function FMSpectrumDiagram() {
  // Exact |Jn(2.0)| values for β = 2.0 (illustrative wideband FM)
  const lines = [
    { n: -4, mag: 0.034 },
    { n: -3, mag: 0.129 },
    { n: -2, mag: 0.353 },
    { n: -1, mag: 0.577 },
    { n: 0, mag: 0.224 },
    { n: 1, mag: 0.577 },
    { n: 2, mag: 0.353 },
    { n: 3, mag: 0.129 },
    { n: 4, mag: 0.034 },
  ];
  const centerX = 340;
  const stepX = 56;
  const baseY = 118;
  const maxH = 82;

  return (
    <DiagramCard caption="Figure 12: Single-tone FM magnitude spectrum for β = 2.0 showing exact Bessel weights |Jn(2.0)| spaced by fm around fc. Unlike AM (only 2 sidebands), FM distributes constant power Ac²/2 across multiple sideband pairs bounded approximately by Carson's rule BT ≈ 2(Δf + fm) = 2fm(β + 1).">
      <svg viewBox="0 0 680 162" className="w-full min-w-[520px] h-auto" role="img" aria-label="FM Bessel sideband spectrum and Carson bandwidth">
        <line x1="44" y1={baseY} x2="640" y2={baseY} stroke="#475569" strokeWidth="1.3" />
        <line x1="44" y1="20" x2="44" y2={baseY} stroke="#475569" strokeWidth="1.3" />
        {lines.map((l) => {
          const x = centerX + l.n * stepX;
          const h = (l.mag / 0.6) * maxH;
          const color = l.n === 0 ? '#60A5FA' : Math.abs(l.n) <= 3 ? '#10B981' : '#64748B';
          return (
            <g key={l.n}>
              <line x1={x} y1={baseY} x2={x} y2={baseY - h} stroke={color} strokeWidth={l.n === 0 ? 3 : 2.5} />
              <circle cx={x} cy={baseY - h} r="3" fill={color} />
              <text x={x} y={baseY - h - 7} textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill={color}>
                |J{Math.abs(l.n)}|
              </text>
              <text x={x} y={baseY + 13} textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#CBD5E1">
                {l.n === 0 ? 'fc' : l.n > 0 ? `+${l.n}fm` : `${l.n}fm`}
              </text>
            </g>
          );
        })}
        {/* Carson bracket: ±(β+1)fm = ±3fm */}
        <line x1={centerX - 3 * stepX} y1="145" x2={centerX + 3 * stepX} y2="145" stroke="#F59E0B" strokeWidth="1.5" />
        <line x1={centerX - 3 * stepX} y1="139" x2={centerX - 3 * stepX} y2="151" stroke="#F59E0B" strokeWidth="1.5" />
        <line x1={centerX + 3 * stepX} y1="139" x2={centerX + 3 * stepX} y2="151" stroke="#F59E0B" strokeWidth="1.5" />
        <text x={centerX} y="158" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#FBBF24">
          Carson&apos;s Rule Span: BT ≈ 2(Δf + fm) = 2fm(β + 1)  [±3fm for β = 2]
        </text>
      </svg>
    </DiagramCard>
  );
}

/** 13. FM Frequency Discriminator (Lecture Analog vs Simulator DSP) */
export function FMDiscriminatorDiagram() {
  const lecture = ['FM Input s(t)', 'Differentiator d/dt', 'Envelope Det.', 'DC Blocking', 'Recovered m(t)'];
  const sim = ['IF BPF', 'AGC + Limiter', 'Post-BPF', 'Hilbert + Unwrap', 'dθ/dt + LPF'];

  return (
    <DiagramCard caption="Figure 13: Row A shows Chapter 3's core 3-stage analog frequency discriminator (Differentiator → Envelope Detector → DC Blocking). Row B shows the actual discrete-time Hilbert analytic discriminator implemented in src/simulation/demodulation.ts.">
      <svg viewBox="0 0 700 156" className="w-full min-w-[560px] h-auto" role="img" aria-label="Analog FM discriminator versus simulator Hilbert phase differentiator">
        <defs>
          <marker id="d13-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
          </marker>
        </defs>
        <text x="12" y="18" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#FBBF24">
          A. Core Analog Frequency Discriminator (Chapter 3)
        </text>
        {lecture.map((step, i) => {
          const x = 12 + i * 138;
          return (
            <g key={step}>
              <rect x={x} y="26" width="116" height="36" rx="7" fill="rgba(15,23,42,0.85)" stroke="#F59E0B" strokeWidth="1.2" />
              <text x={x + 58} y="48" textAnchor="middle" fontSize="10.5" fill="#F1F5F9">{step}</text>
              {i < lecture.length - 1 && (
                <line x1={x + 116} y1="44" x2={x + 135} y2="44" stroke="#64748B" strokeWidth="1.3" markerEnd="url(#d13-arr)" />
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
              <rect x={x} y="100" width="116" height="36" rx="7" fill="rgba(15,23,42,0.85)" stroke="#10B981" strokeWidth="1.2" />
              <text x={x + 58} y="122" textAnchor="middle" fontSize="10.5" fill="#F1F5F9">{step}</text>
              {i < sim.length - 1 && (
                <line x1={x + 116} y1="118" x2={x + 135} y2="118" stroke="#64748B" strokeWidth="1.3" markerEnd="url(#d13-arr)" />
              )}
            </g>
          );
        })}
      </svg>
    </DiagramCard>
  );
}

/** 14. Phase-Locked Loop (PLL) FM Demodulator */
export function PLLDemodulatorDiagram() {
  return (
    <DiagramCard caption="Figure 14: Phase-Locked Loop (PLL) FM demodulator (Chapter 3). Negative feedback drives the VCO phase φ2(t) to track incoming FM phase φ1(t), making the VCO control voltage v(t) = (kf / kv) m(t) directly proportional to the message.">
      <svg viewBox="0 0 680 148" className="w-full min-w-[520px] h-auto" role="img" aria-label="Phase-locked loop FM demodulator feedback diagram">
        <defs>
          <marker id="d14-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
          </marker>
        </defs>
        <text x="16" y="48" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#CBD5E1">sFM(t)</text>
        <text x="16" y="61" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">phase φ1(t)</text>
        <line x1="76" y1="50" x2="118" y2="50" stroke="#64748B" strokeWidth="1.5" markerEnd="url(#d14-arr)" />

        <rect x="122" y="28" width="132" height="44" rx="8" fill="rgba(15,23,42,0.85)" stroke="#3B82F6" strokeWidth="1.4" />
        <text x="188" y="47" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#F1F5F9">Phase Detector</text>
        <text x="188" y="62" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#60A5FA">Multiplier (φ1 − φ2)</text>

        <line x1="254" y1="50" x2="306" y2="50" stroke="#64748B" strokeWidth="1.5" markerEnd="url(#d14-arr)" />

        <rect x="310" y="28" width="138" height="44" rx="8" fill="rgba(15,23,42,0.85)" stroke="#A855F7" strokeWidth="1.4" />
        <text x="379" y="47" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#F1F5F9">Loop Filter (LPF)</text>
        <text x="379" y="62" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#C084FC">Removes 2fc term</text>

        <line x1="448" y1="50" x2="564" y2="50" stroke="#10B981" strokeWidth="1.6" markerEnd="url(#d14-arr)" />
        <circle cx="500" cy="50" r="3.5" fill="#10B981" />
        <text x="572" y="46" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#34D399">v(t) = (kf / kv) m(t)</text>
        <text x="572" y="60" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">Recovered Output</text>

        {/* Feedback path through VCO */}
        <path d="M 500,50 L 500,112 L 420,112" fill="none" stroke="#10B981" strokeWidth="1.4" markerEnd="url(#d14-arr)" />
        <rect x="266" y="90" width="150" height="44" rx="8" fill="rgba(15,23,42,0.85)" stroke="#F59E0B" strokeWidth="1.4" />
        <text x="341" y="109" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#F1F5F9">VCO (Sensitivity kv)</text>
        <text x="341" y="124" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#FBBF24">fVCO = fc + kv v(t)</text>

        <path d="M 266,112 L 188,112 L 188,75" fill="none" stroke="#F59E0B" strokeWidth="1.4" markerEnd="url(#d14-arr)" />
        <text x="180" y="103" textAnchor="end" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#FBBF24">φ2(t)</text>
      </svg>
    </DiagramCard>
  );
}

/** 15. AWGN Channel Model (Path Gain + Flat PSD + Gaussian PDF) */
export function AWGNChannelDiagram() {
  const gaussPath = samplePath((u) => Math.exp(-0.5 * Math.pow((u - 0.5) * 6, 2)), 488, 170, 108, 62, 160);
  return (
    <DiagramCard caption="Figure 15: Additive White Gaussian Noise (AWGN) channel model r(t) = α s(t) + w(t). White noise has a flat two-sided PSD N0/2 (one-sided N0) and zero-mean Gaussian amplitude density N(0, σ²), where σ² = Pn = N0 B after filtering.">
      <svg viewBox="0 0 690 144" className="w-full min-w-[540px] h-auto" role="img" aria-label="AWGN channel block diagram, flat white noise PSD, and Gaussian distribution">
        <defs>
          <marker id="d15-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
          </marker>
        </defs>
        {/* Left: Channel summing model */}
        <text x="120" y="16" textAnchor="middle" fontSize="10" fontWeight="600" fill="#F1F5F9">Channel Model</text>
        <text x="12" y="64" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#60A5FA">s(t)</text>
        <line x1="38" y1="60" x2="66" y2="60" stroke="#64748B" strokeWidth="1.5" markerEnd="url(#d15-arr)" />
        <rect x="70" y="42" width="54" height="36" rx="6" fill="rgba(15,23,42,0.85)" stroke="#3B82F6" strokeWidth="1.3" />
        <text x="97" y="64" textAnchor="middle" fontSize="11" fontFamily="JetBrains Mono, monospace" fill="#60A5FA">× α</text>
        <line x1="124" y1="60" x2="154" y2="60" stroke="#64748B" strokeWidth="1.5" markerEnd="url(#d15-arr)" />
        <circle cx="170" cy="60" r="14" fill="rgba(15,23,42,0.9)" stroke="#EF4444" strokeWidth="1.5" />
        <text x="170" y="65" textAnchor="middle" fontSize="14" fontWeight="700" fill="#F87171">+</text>
        <line x1="170" y1="108" x2="170" y2="77" stroke="#EF4444" strokeWidth="1.5" markerEnd="url(#d15-arr)" />
        <text x="170" y="122" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#F87171">w(t) ~ N(0, σ²)</text>
        <line x1="184" y1="60" x2="220" y2="60" stroke="#64748B" strokeWidth="1.5" markerEnd="url(#d15-arr)" />
        <text x="226" y="64" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#F1F5F9">r(t)</text>

        {/* Center: Flat White Noise PSD */}
        <text x="364" y="16" textAnchor="middle" fontSize="10" fontWeight="600" fill="#F1F5F9">White Noise PSD</text>
        <line x1="274" y1="108" x2="454" y2="108" stroke="#475569" strokeWidth="1.2" />
        <line x1="364" y1="30" x2="364" y2="108" stroke="#475569" strokeWidth="1.2" />
        <rect x="282" y="54" width="164" height="54" fill="rgba(239,68,68,0.16)" stroke="#EF4444" strokeWidth="1.4" />
        <text x="364" y="46" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#F87171">Sw(f) = N0 / 2</text>
        <text x="364" y="124" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">Flat across ±f (Pn = N0 B)</text>

        {/* Right: Gaussian PDF */}
        <text x="573" y="16" textAnchor="middle" fontSize="10" fontWeight="600" fill="#F1F5F9">Gaussian PDF fW(w)</text>
        <line x1="484" y1="108" x2="664" y2="108" stroke="#475569" strokeWidth="1.2" />
        <line x1="573" y1="34" x2="573" y2="108" stroke="#475569" strokeDasharray="2 2" />
        <path d={gaussPath} fill="rgba(245,158,11,0.18)" stroke="#F59E0B" strokeWidth="1.8" />
        <text x="573" y="124" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#FBBF24">Mean 0 · RMS σ = √Pn</text>
      </svg>
    </DiagramCard>
  );
}

/** 16. Pre-Detection and Post-Detection SNR Nodes */
export function SNRMeasurementPointsDiagram() {
  return (
    <DiagramCard caption="Figure 16: Chapter 4 receiver model marking exact SNR measurement points: Pre-Detection SNR after IF bandpass filter BT (before demodulator) and Post-Detection SNR after demodulator and baseband LPF (width W).">
      <svg viewBox="0 0 720 148" className="w-full min-w-[560px] h-auto" role="img" aria-label="Receiver architecture showing pre-detection and post-detection SNR nodes">
        <defs>
          <marker id="d16-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
          </marker>
        </defs>
        <text x="58" y="62" textAnchor="middle" fontSize="10.5" fontFamily="JetBrains Mono, monospace" fill="#CBD5E1">r(t) = s(t) + w(t)</text>
        <line x1="116" y1="68" x2="152" y2="68" stroke="#64748B" strokeWidth="1.5" markerEnd="url(#d16-arr)" />
        <rect x="156" y="44" width="124" height="48" rx="8" fill="rgba(15,23,42,0.85)" stroke="#3B82F6" strokeWidth="1.4" />
        <text x="218" y="65" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#F1F5F9">RF/IF Bandpass</text>
        <text x="218" y="80" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#60A5FA">Bandwidth BT</text>

        <line x1="280" y1="68" x2="366" y2="68" stroke="#64748B" strokeWidth="1.5" markerEnd="url(#d16-arr)" />
        <circle cx="323" cy="68" r="5" fill="#F59E0B" />
        <line x1="323" y1="73" x2="323" y2="112" stroke="#F59E0B" strokeDasharray="3 2" strokeWidth="1.4" />
        <rect x="242" y="112" width="162" height="28" rx="6" fill="rgba(245,158,11,0.14)" stroke="#F59E0B" strokeWidth="1" />
        <text x="323" y="130" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#FBBF24">SNR_pre = Ps / (N0 · BT)</text>

        <rect x="370" y="44" width="114" height="48" rx="8" fill="rgba(15,23,42,0.85)" stroke="#A855F7" strokeWidth="1.4" />
        <text x="427" y="65" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#F1F5F9">Demodulator</text>
        <text x="427" y="80" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#C084FC">AM or FM</text>
        <line x1="484" y1="68" x2="516" y2="68" stroke="#64748B" strokeWidth="1.5" markerEnd="url(#d16-arr)" />

        <rect x="520" y="44" width="110" height="48" rx="8" fill="rgba(15,23,42,0.85)" stroke="#10B981" strokeWidth="1.4" />
        <text x="575" y="65" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#F1F5F9">Baseband LPF</text>
        <text x="575" y="80" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#34D399">Cutoff W</text>
        <line x1="630" y1="68" x2="688" y2="68" stroke="#64748B" strokeWidth="1.5" markerEnd="url(#d16-arr)" />

        <circle cx="662" cy="68" r="5" fill="#22D3EE" />
        <line x1="662" y1="73" x2="662" y2="112" stroke="#22D3EE" strokeDasharray="3 2" strokeWidth="1.4" />
        <rect x="548" y="112" width="164" height="28" rx="6" fill="rgba(34,211,238,0.14)" stroke="#22D3EE" strokeWidth="1" />
        <text x="630" y="130" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#22D3EE">SNR_post (Recovered Audio)</text>
      </svg>
    </DiagramCard>
  );
}

/** 17. Six-Panel Simulator Pipeline (CommunicationPipelineVisualizer) */
export function SixPanelPipelineDiagram() {
  return (
    <DiagramCard caption="Figure 17: Unified six-panel visualization architecture in Simulation Lab. Both AM and FM—and both Generated Message and Voice modes—update the exact same six panels from live simulated waveforms.">
      <svg viewBox="0 0 720 186" className="w-full min-w-[580px] h-auto" role="img" aria-label="Six-panel simulator pipeline grouped into Input, Transmission, Receiver Output, and Frequency Spectrum">
        {/* Group A */}
        <rect x="10" y="10" width="224" height="76" rx="8" fill="rgba(245,158,11,0.08)" stroke="#F59E0B" strokeWidth="1.2" />
        <text x="20" y="26" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#FBBF24">GROUP A · INPUT SIGNALS</text>
        <rect x="20" y="34" width="96" height="42" rx="6" fill="rgba(15,23,42,0.9)" stroke="#F59E0B" strokeWidth="1" />
        <text x="68" y="52" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#F1F5F9">1. Message</text>
        <text x="68" y="66" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#FBBF24">m(t)</text>
        <rect x="128" y="34" width="96" height="42" rx="6" fill="rgba(15,23,42,0.9)" stroke="#818CF8" strokeWidth="1" />
        <text x="176" y="52" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#F1F5F9">2. Carrier</text>
        <text x="176" y="66" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#A5B4FC">c(t)</text>

        {/* Group B */}
        <rect x="248" y="10" width="228" height="76" rx="8" fill="rgba(59,130,246,0.08)" stroke="#3B82F6" strokeWidth="1.2" />
        <text x="258" y="26" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#60A5FA">GROUP B · TX &amp; CHANNEL</text>
        <rect x="258" y="34" width="98" height="42" rx="6" fill="rgba(15,23,42,0.9)" stroke="#3B82F6" strokeWidth="1" />
        <text x="307" y="52" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#F1F5F9">3. Modulated</text>
        <text x="307" y="66" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#60A5FA">sAM / sFM(t)</text>
        <rect x="368" y="34" width="98" height="42" rx="6" fill="rgba(15,23,42,0.9)" stroke="#F43F5E" strokeWidth="1" />
        <text x="417" y="52" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#F1F5F9">4. Received</text>
        <text x="417" y="66" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#FB7185">r(t) = αs + n</text>

        {/* Group C */}
        <rect x="490" y="10" width="220" height="76" rx="8" fill="rgba(16,185,129,0.08)" stroke="#10B981" strokeWidth="1.2" />
        <text x="500" y="26" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#34D399">GROUP C · RX OUTPUT</text>
        <rect x="500" y="34" width="200" height="42" rx="6" fill="rgba(15,23,42,0.9)" stroke="#10B981" strokeWidth="1" />
        <text x="600" y="52" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#F1F5F9">5. Recovered m̂(t) vs. m(t)</text>
        <text x="600" y="66" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#34D399">Aligned overlay · SNR &amp; NRMSE</text>

        {/* Bottom row: Optional intermediate + Panel 6 FFT */}
        <rect x="10" y="102" width="330" height="70" rx="8" fill="rgba(245,158,11,0.06)" stroke="#F59E0B" strokeDasharray="4 3" strokeWidth="1.2" />
        <text x="22" y="122" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#FBBF24">OPTIONAL EDUCATIONAL PANEL (Toggleable)</text>
        <text x="22" y="142" fontSize="10" fill="#E2E8F0">AM Mode → Amplitude Control Ac[1 + ka·m(t)] (V)</text>
        <text x="22" y="158" fontSize="10" fill="#E2E8F0">FM Mode → Instantaneous Frequency fi(t) = fc + kf·m(t) (kHz)</text>

        <rect x="356" y="102" width="354" height="70" rx="8" fill="rgba(34,211,238,0.08)" stroke="#22D3EE" strokeWidth="1.3" />
        <text x="368" y="122" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#22D3EE">PANEL 6 · COLLAPSIBLE FREQUENCY SPECTRUM</text>
        <text x="368" y="142" fontSize="10" fill="#E2E8F0">Real Windowed Radix-2 FFT |S(f)| (Hann, Linear / dBV)</text>
        <text x="368" y="158" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">AM: fc, LSB, USB (2fm)  |  FM: Bessel peaks &amp; Carson BW</text>
      </svg>
    </DiagramCard>
  );
}

/** 18. Six-Stage Voice Conditioning Pipeline (src/simulation/voice.ts) */
export function VoiceConditioningDiagram() {
  const stages = [
    { n: '1', name: 'Mono Mix', sub: 'Avg channels', color: '#94A3B8' },
    { n: '2', name: 'DC Removal', sub: 'Subtract mean', color: '#F59E0B' },
    { n: '3', name: 'Anti-Alias LPF', sub: '< 0.42·24 kHz', color: '#38BDF8' },
    { n: '4', name: 'Lanczos-3', sub: 'Resample 24k', color: '#818CF8' },
    { n: '5', name: 'Message LPF', sub: '3–5 kHz limit', color: '#10B981' },
    { n: '6', name: 'Normalize', sub: 'Peak → Am', color: '#EC4899' },
  ];

  return (
    <DiagramCard caption="Figure 18: Exact six-stage voice conditioning pipeline implemented in src/simulation/voice.ts (conditionVoiceSignal) prior to RF upsampling and AM/FM modulation.">
      <svg viewBox="0 0 740 108" className="w-full min-w-[600px] h-auto" role="img" aria-label="Six-stage voice signal conditioning pipeline">
        <defs>
          <marker id="d18-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
          </marker>
        </defs>
        {stages.map((st, idx) => {
          const x = 10 + idx * 122;
          return (
            <g key={st.n}>
              <rect x={x} y="16" width="104" height="62" rx="8" fill="rgba(15,23,42,0.88)" stroke={st.color} strokeWidth="1.3" />
              <text x={x + 52} y="34" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono, monospace" fill={st.color}>STAGE {st.n}</text>
              <text x={x + 52} y="50" textAnchor="middle" fontSize="10" fontWeight="600" fill="#F1F5F9">{st.name}</text>
              <text x={x + 52} y="66" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">{st.sub}</text>
              {idx < stages.length - 1 && (
                <line x1={x + 104} y1="47" x2={x + 120} y2="47" stroke="#64748B" strokeWidth="1.4" markerEnd="url(#d18-arr)" />
              )}
            </g>
          );
        })}
        <text x="370" y="98" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">
          Input: Browser Mic (44.1 / 48 kHz, 0.25–6.0 s)  →  Output: Clean 24 kHz Voice m(t) (Silence guard RMS &lt; 1e−4)
        </text>
      </svg>
    </DiagramCard>
  );
}

/** 19. Voice AM & FM Transmission Pipeline (24 kHz → 480 kHz RF @ 60 kHz → 24 kHz) */
export function VoiceTransmissionDiagram() {
  return (
    <DiagramCard caption="Figure 19: Full voice AM/FM DSP transmission chain in src/simulation/voice.ts. Conditioned 24 kHz speech is overlap-discard blocked, 20× upsampled to 480 kHz around a scaled 60 kHz carrier, transmitted through identical channel conditions, demodulated, and decimated back to 24 kHz for Web Audio playback.">
      <svg viewBox="0 0 740 166" className="w-full min-w-[600px] h-auto" role="img" aria-label="Voice AM and FM dual-path DSP transmission and playback diagram">
        <defs>
          <marker id="d19-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
          </marker>
        </defs>
        <rect x="8" y="48" width="122" height="66" rx="8" fill="rgba(15,23,42,0.9)" stroke="#F59E0B" strokeWidth="1.4" />
        <text x="69" y="70" textAnchor="middle" fontSize="10" fontWeight="600" fill="#FBBF24">Conditioned Voice</text>
        <text x="69" y="86" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#CBD5E1">24 kHz · W = 3–5k</text>
        <text x="69" y="100" textAnchor="middle" fontSize="8" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">20× Hermite → 480k</text>

        <path d="M 130,68 L 154,68 L 154,36 L 172,36" fill="none" stroke="#3B82F6" strokeWidth="1.4" markerEnd="url(#d19-arr)" />
        <path d="M 130,94 L 154,94 L 154,126 L 172,126" fill="none" stroke="#10B981" strokeWidth="1.4" markerEnd="url(#d19-arr)" />

        {/* AM Branch */}
        <rect x="176" y="14" width="128" height="44" rx="7" fill="rgba(15,23,42,0.85)" stroke="#3B82F6" strokeWidth="1.3" />
        <text x="240" y="33" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#F1F5F9">AM Modulator</text>
        <text x="240" y="48" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#60A5FA">fc = 60 kHz · μ</text>
        <line x1="304" y1="36" x2="332" y2="36" stroke="#64748B" strokeWidth="1.3" markerEnd="url(#d19-arr)" />

        <rect x="336" y="14" width="120" height="44" rx="7" fill="rgba(15,23,42,0.85)" stroke="#EF4444" strokeWidth="1.3" />
        <text x="396" y="33" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#F1F5F9">AWGN Channel</text>
        <text x="396" y="48" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#F87171">Global TX Power</text>
        <line x1="456" y1="36" x2="484" y2="36" stroke="#64748B" strokeWidth="1.3" markerEnd="url(#d19-arr)" />

        <rect x="488" y="14" width="118" height="44" rx="7" fill="rgba(15,23,42,0.85)" stroke="#3B82F6" strokeWidth="1.3" />
        <text x="547" y="33" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#F1F5F9">AM Demod</text>
        <text x="547" y="48" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#60A5FA">Env / Coherent</text>

        {/* FM Branch */}
        <rect x="176" y="104" width="128" height="44" rx="7" fill="rgba(15,23,42,0.85)" stroke="#10B981" strokeWidth="1.3" />
        <text x="240" y="123" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#F1F5F9">FM Modulator</text>
        <text x="240" y="138" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#34D399">fc = 60 kHz · Δf</text>
        <line x1="304" y1="126" x2="332" y2="126" stroke="#64748B" strokeWidth="1.3" markerEnd="url(#d19-arr)" />

        <rect x="336" y="104" width="120" height="44" rx="7" fill="rgba(15,23,42,0.85)" stroke="#EF4444" strokeWidth="1.3" />
        <text x="396" y="123" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#F1F5F9">AWGN Channel</text>
        <text x="396" y="138" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#F87171">Stationary Floor</text>
        <line x1="456" y1="126" x2="484" y2="126" stroke="#64748B" strokeWidth="1.3" markerEnd="url(#d19-arr)" />

        <rect x="488" y="104" width="118" height="44" rx="7" fill="rgba(15,23,42,0.85)" stroke="#10B981" strokeWidth="1.3" />
        <text x="547" y="123" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#F1F5F9">FM Demod</text>
        <text x="547" y="138" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#34D399">Limiter + Hilbert</text>

        {/* Output Web Audio */}
        <path d="M 606,36 L 624,36 L 624,68 L 636,68" fill="none" stroke="#3B82F6" strokeWidth="1.4" markerEnd="url(#d19-arr)" />
        <path d="M 606,126 L 624,126 L 624,94 L 636,94" fill="none" stroke="#10B981" strokeWidth="1.4" markerEnd="url(#d19-arr)" />
        <rect x="640" y="44" width="92" height="74" rx="8" fill="rgba(15,23,42,0.9)" stroke="#22D3EE" strokeWidth="1.4" />
        <text x="686" y="66" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#22D3EE">Web Audio</text>
        <text x="686" y="82" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#CBD5E1">Decimate 20×</text>
        <text x="686" y="96" textAnchor="middle" fontSize="8" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">24 kHz + tanh</text>
        <text x="686" y="109" textAnchor="middle" fontSize="8" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">Orig / AM / FM</text>

        <text x="396" y="84" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">
          Overlap-Discard Blocks (2800 core + 200 pad) · 0 DC steps
        </text>
      </svg>
    </DiagramCard>
  );
}

/** 20. AM vs FM Engineering Comparison & Operating Regimes */
export function AMvsFMEngineeringDiagram() {
  const axes = [
    { label: 'Spectrum Efficiency (Narrow BW)', am: 88, fm: 35 },
    { label: 'Above-Threshold Audio & Noise Immunity', am: 42, fm: 94 },
    { label: 'Weak-Signal Graceful Degradation', am: 84, fm: 30 },
    { label: 'Receiver Cost & Simplicity', am: 95, fm: 55 },
    { label: 'Regional Groundwave Terrain Reach', am: 90, fm: 32 },
  ];

  return (
    <DiagramCard caption="Figure 20: Qualitative engineering trade-off profile comparing Conventional AM (blue) and Wideband FM (emerald). Neither scheme dominates every axis—application context (rural terrain vs. urban fidelity) determines the optimal design.">
      <svg viewBox="0 0 680 184" className="w-full min-w-[520px] h-auto" role="img" aria-label="Qualitative engineering comparison bars for AM versus FM">
        <text x="415" y="16" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#60A5FA">■ Conventional AM (DSB-LC)</text>
        <text x="568" y="16" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#34D399">■ Wideband FM</text>
        {axes.map((ax, i) => {
          const y = 32 + i * 30;
          return (
            <g key={ax.label}>
              <text x="14" y={y + 13} fontSize="10" fill="#E2E8F0">{ax.label}</text>
              <rect x="275" y={y} width="380" height="8" rx="3" fill="#1E293B" />
              <rect x="275" y={y} width={ax.am * 3.8} height="8" rx="3" fill="#3B82F6" />
              <rect x="275" y={y + 10} width="380" height="8" rx="3" fill="#1E293B" />
              <rect x="275" y={y + 10} width={ax.fm * 3.8} height="8" rx="3" fill="#10B981" />
            </g>
          );
        })}
      </svg>
    </DiagramCard>
  );
}
