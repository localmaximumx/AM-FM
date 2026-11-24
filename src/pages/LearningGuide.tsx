import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Compass,
  FileText,
  FlaskConical,
  Layers,
  List,
  Mic,
  PlayCircle,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { useSimulation } from '../hooks/useSimulation';
import { ChannelPresetId } from '../types/simulation';
import {
  PartOneContent,
  PartThreeContent,
  PartTwoContent,
} from '../components/guide/PartOneToThree';
import {
  PartFiveContent,
  PartFourContent,
} from '../components/guide/PartFourToFive';
import {
  PartSevenContent,
  PartSixContent,
} from '../components/guide/PartSixToSeven';
import { PartEightContent } from '../components/guide/PartEight';

interface LearningGuideProps {
  onOpenLab?: () => void;
  onRunPreset?: (presetId: Exclude<ChannelPresetId, 'custom'>) => void;
}

interface StageNavItem {
  id: string;
  stage: number;
  label: string;
}

interface PartNavGroup {
  partId: string;
  shortLabel: string;
  partLabel: string;
  title: string;
  summary: string;
  stageRange: string;
  readTime: string;
  stages: StageNavItem[];
}

const GUIDE_PARTS: PartNavGroup[] = [
  {
    partId: 'part-1',
    shortLabel: 'Part I',
    partLabel: 'Part I · Foundations',
    title: 'Foundations of Analog Communication',
    summary: 'System chain, sinusoidal time/frequency signals, λ = c/f, and why carriers exist.',
    stageRange: 'Stages 1–3',
    readTime: '5 min',
    stages: [
      { id: 'stage-1', stage: 1, label: 'Analog Communication System' },
      { id: 'stage-2', stage: 2, label: 'Understanding Signals' },
      { id: 'stage-3', stage: 3, label: 'Message & Carrier Signals' },
    ],
  },
  {
    partId: 'part-2',
    shortLabel: 'Part II',
    partLabel: 'Part II · Conventional AM',
    title: 'Amplitude Modulation (Conventional AM)',
    summary: 'AM derivation, visual process, spectrum & 2W bandwidth, power/efficiency, and RC envelope detection.',
    stageRange: 'Stages 4–8',
    readTime: '8 min',
    stages: [
      { id: 'stage-4', stage: 4, label: 'Conventional AM & μ Regimes' },
      { id: 'stage-5', stage: 5, label: 'AM Process (Visual & Math)' },
      { id: 'stage-6', stage: 6, label: 'AM Spectrum & Bandwidth' },
      { id: 'stage-7', stage: 7, label: 'AM Power & Efficiency' },
      { id: 'stage-8', stage: 8, label: 'AM Envelope Detection' },
    ],
  },
  {
    partId: 'part-3',
    shortLabel: 'Part III',
    partLabel: 'Part III · Linear Schemes',
    title: 'Other Linear Modulation Methods',
    summary: 'DSB-SC coherent detection & Costas Loop, SSB Hilbert transform, VSB, and comparison.',
    stageRange: 'Stages 9–12',
    readTime: '6 min',
    stages: [
      { id: 'stage-9', stage: 9, label: 'DSB-SC & Costas Loop' },
      { id: 'stage-10', stage: 10, label: 'Single-Sideband (SSB)' },
      { id: 'stage-11', stage: 11, label: 'Vestigial-Sideband (VSB)' },
      { id: 'stage-12', stage: 12, label: 'Compare Linear Methods' },
    ],
  },
  {
    partId: 'part-4',
    shortLabel: 'Part IV',
    partLabel: 'Part IV · Frequency Mod',
    title: 'Frequency & Angle Modulation (FM)',
    summary: 'Angle modulation, phase integration, Bessel spectra, Carson rule, Discriminator & PLL, AM vs FM.',
    stageRange: 'Stages 13–18',
    readTime: '9 min',
    stages: [
      { id: 'stage-13', stage: 13, label: 'Angle Modulation' },
      { id: 'stage-14', stage: 14, label: 'FM Generation & β' },
      { id: 'stage-15', stage: 15, label: 'FM Process (Visual & Math)' },
      { id: 'stage-16', stage: 16, label: "FM Spectrum & Carson's Rule" },
      { id: 'stage-17', stage: 17, label: 'FM Demodulation (Discr. & PLL)' },
      { id: 'stage-18', stage: 18, label: 'Compare AM and FM' },
    ],
  },
  {
    partId: 'part-5',
    shortLabel: 'Part V',
    partLabel: 'Part V · Channel & Noise',
    title: 'Communication Channels & Noise (Ch. 4)',
    summary: 'Attenuation, AWGN & PSD conventions, linear/dB SNR, Figure of Merit F, and FM threshold.',
    stageRange: 'Stages 19–23',
    readTime: '8 min',
    stages: [
      { id: 'stage-19', stage: 19, label: 'Communication Channel' },
      { id: 'stage-20', stage: 20, label: 'AWGN & PSD Conventions' },
      { id: 'stage-21', stage: 21, label: 'Signal-to-Noise Ratio (SNR)' },
      { id: 'stage-22', stage: 22, label: 'Pre-/Post-Detection SNR & F' },
      { id: 'stage-23', stage: 23, label: 'FM Threshold Effect' },
    ],
  },
  {
    partId: 'part-6',
    shortLabel: 'Part VI',
    partLabel: 'Part VI · The Simulator',
    title: 'Understanding the Actual Simulator',
    summary: 'Simulation Lab modes, unified 6-panel pipeline, optional intermediate views, controls & metrics.',
    stageRange: 'Stages 24–28',
    readTime: '7 min',
    stages: [
      { id: 'stage-24', stage: 24, label: 'Simulation Lab Architecture' },
      { id: 'stage-25', stage: 25, label: 'Six-Panel Pipeline' },
      { id: 'stage-26', stage: 26, label: 'Intermediate Views' },
      { id: 'stage-27', stage: 27, label: 'Parameters & Effects' },
      { id: 'stage-28', stage: 28, label: 'Performance Metrics (NRMSE)' },
    ],
  },
  {
    partId: 'part-7',
    shortLabel: 'Part VII',
    partLabel: 'Part VII · Voice Lab',
    title: 'Voice Transmission Laboratory',
    summary: 'Microphone capture, 6-stage conditioning & Nyquist aliasing, 60 kHz/480 kHz RF path, audio playback.',
    stageRange: 'Stages 29–32',
    readTime: '7 min',
    stages: [
      { id: 'stage-29', stage: 29, label: 'Recording & Inspecting Voice' },
      { id: 'stage-30', stage: 30, label: '6-Stage Conditioning & Nyquist' },
      { id: 'stage-31', stage: 31, label: 'Voice Through AM & FM' },
      { id: 'stage-32', stage: 32, label: 'Listening & Comparing Audio' },
    ],
  },
  {
    partId: 'part-8',
    shortLabel: 'Part VIII',
    partLabel: 'Part VIII · Lab & Ref',
    title: 'Experiments, Decisions, Formulas & Review',
    summary: '3 required lab procedures, hand verification + calculator, Ethiopian TCO matrix, 22 formulas & quiz.',
    stageRange: 'Stages 33–37',
    readTime: '8 min',
    stages: [
      { id: 'stage-33', stage: 33, label: 'Three Required Experiments' },
      { id: 'stage-34', stage: 34, label: 'Hand Calculation Verification' },
      { id: 'stage-35', stage: 35, label: 'Ethiopian Decision Matrix' },
      { id: 'stage-36', stage: 36, label: '22-Category Formula Sheet' },
      { id: 'stage-37', stage: 37, label: 'Final Knowledge Checks' },
    ],
  },
];

const QUICK_HELP_CARDS = [
  {
    icon: Sliders,
    title: 'How do the 6 panels & controls work?',
    subtitle: 'Jump to Part VI: 6-panel pipeline, intermediate views, controls & NRMSE',
    partId: 'part-6',
    stageId: 'stage-25',
    accent: 'text-cyan-600 dark:text-cyan-400',
  },
  {
    icon: Mic,
    title: 'How does real Voice Transmission work?',
    subtitle: 'Jump to Part VII: 6-stage conditioning, Nyquist & 60 kHz RF pipeline',
    partId: 'part-7',
    stageId: 'stage-30',
    accent: 'text-rose-600 dark:text-rose-400',
  },
  {
    icon: FlaskConical,
    title: 'Why did FM break down in Weak Signal?',
    subtitle: 'Jump to Part V: AWGN, SNR, Figure of Merit & FM threshold clicks',
    partId: 'part-5',
    stageId: 'stage-23',
    accent: 'text-amber-600 dark:text-amber-400',
  },
  {
    icon: FileText,
    title: 'Need formulas or hand verification?',
    subtitle: 'Jump to Part VIII: Hand calculations, calculator & 22-category sheet',
    partId: 'part-8',
    stageId: 'stage-36',
    accent: 'text-emerald-600 dark:text-emerald-400',
  },
];

function renderPartContent(partId: string) {
  switch (partId) {
    case 'part-1':
      return <PartOneContent />;
    case 'part-2':
      return <PartTwoContent />;
    case 'part-3':
      return <PartThreeContent />;
    case 'part-4':
      return <PartFourContent />;
    case 'part-5':
      return <PartFiveContent />;
    case 'part-6':
      return <PartSixContent />;
    case 'part-7':
      return <PartSevenContent />;
    case 'part-8':
      return <PartEightContent />;
    default:
      return <PartOneContent />;
  }
}

export function LearningGuide({ onOpenLab, onRunPreset }: LearningGuideProps = {}) {
  const { setActiveModule, loadPreset } = useSimulation();
  const handleOpenLab = () => {
    if (onOpenLab) {
      onOpenLab();
    } else {
      setActiveModule('simulation-lab');
    }
  };
  const handleRunPreset = (presetId: Exclude<ChannelPresetId, 'custom'>) => {
    if (onRunPreset) {
      onRunPreset(presetId);
    } else {
      loadPreset(presetId);
      setActiveModule('simulation-lab');
    }
  };

  const [selectedPartId, setSelectedPartId] = useState<string>('part-1');
  const [showAllParts, setShowAllParts] = useState<boolean>(false);
  const [activeStageId, setActiveStageId] = useState<string>('stage-1');
  const [mobileTocOpen, setMobileTocOpen] = useState<boolean>(false);
  const [pendingScrollId, setPendingScrollId] = useState<string | null>(null);

  const selectedIndex = Math.max(
    0,
    GUIDE_PARTS.findIndex((p) => p.partId === selectedPartId)
  );
  const currentPart = GUIDE_PARTS[selectedIndex];
  const prevPart = selectedIndex > 0 ? GUIDE_PARTS[selectedIndex - 1] : null;
  const nextPart =
    selectedIndex < GUIDE_PARTS.length - 1 ? GUIDE_PARTS[selectedIndex + 1] : null;

  useEffect(() => {
    if (!pendingScrollId) return;
    const raf = window.requestAnimationFrame(() => {
      const el = document.getElementById(pendingScrollId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      setPendingScrollId(null);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [pendingScrollId, selectedPartId, showAllParts]);

  useEffect(() => {
    const visibleStages = showAllParts
      ? GUIDE_PARTS.flatMap((g) => g.stages)
      : currentPart.stages;
    const elements = visibleStages
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveStageId(visible[0].target.id);
        }
      },
      { rootMargin: '-90px 0px -65% 0px', threshold: 0.05 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [selectedPartId, showAllParts, currentPart]);

  const navigateTo = (partId: string, stageId?: string) => {
    const targetPart = GUIDE_PARTS.find((p) => p.partId === partId);
    const targetStageId = stageId ?? targetPart?.stages[0]?.id ?? 'stage-1';
    setSelectedPartId(partId);
    setActiveStageId(targetStageId);
    setMobileTocOpen(false);
    setPendingScrollId(stageId ?? partId);
  };

  const progressPct = Math.round(((selectedIndex + 1) / GUIDE_PARTS.length) * 100);

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#111827] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3.5">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              <BookOpen className="h-3.5 w-3.5 shrink-0" />
              <span>University Textbook &amp; Interactive Lab Manual · Ch. 3 &amp; Ch. 4</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              AM/FM Communication Systems Learning Guide
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
              8 structured parts · 37 stages · 20 mathematically generated diagrams · 5 interactive calculators &amp;
              explorers. Study one focused part at a time, then test every equation live in Simulation Lab.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowAllParts((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                showAllParts
                  ? 'border-blue-500/40 bg-blue-500/10 text-blue-600 dark:text-blue-300'
                  : 'border-slate-200 dark:border-[#243044] bg-slate-50 dark:bg-[#0D1424] text-slate-700 dark:text-slate-300 hover:border-blue-500/40'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>{showAllParts ? 'Showing Full 37-Stage Guide' : 'View Full Guide'}</span>
            </button>
            <button
              type="button"
              onClick={handleOpenLab}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              <PlayCircle className="h-3.5 w-3.5" />
              <span>Open Simulation Lab</span>
            </button>
          </div>
        </div>

        {/* Quick Help Jump Cards */}
        <div className="pt-1 border-t border-slate-200/80 dark:border-[#1E293B]">
          <div className="flex items-center gap-1.5 text-xs font-mono font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
            <Compass className="h-3.5 w-3.5 text-blue-500" />
            <span>Quick Jump — Start Where You Need Help</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {QUICK_HELP_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.title}
                  type="button"
                  onClick={() => navigateTo(card.partId, card.stageId)}
                  className="text-left rounded-lg border border-slate-200 dark:border-[#1F2C44] bg-slate-50/80 dark:bg-[#0D1424] hover:border-blue-500/50 hover:bg-blue-500/5 p-3 transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-1.5 text-[13px] font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                    <Icon className={`h-3.5 w-3.5 shrink-0 ${card.accent}`} />
                    <span>{card.title}</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                    {card.subtitle}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Provenance Legend & Progress */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80 dark:border-[#1E293B] text-[11.5px] font-mono">
          <div className="flex flex-wrap items-center gap-2 text-slate-500 dark:text-slate-400">
            <span>Source Tags:</span>
            <span className="rounded border border-blue-500/30 bg-blue-500/10 px-1.5 py-0.5 text-blue-700 dark:text-blue-300">Course Ch. 3</span>
            <span className="rounded border border-indigo-500/30 bg-indigo-500/10 px-1.5 py-0.5 text-indigo-700 dark:text-indigo-300">Course Ch. 4</span>
            <span className="rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-amber-700 dark:text-amber-300">Additional Theory</span>
            <span className="rounded border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.5 text-cyan-700 dark:text-cyan-300">Simulator DSP</span>
          </div>
          {!showAllParts && (
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
              <span>Part {selectedIndex + 1} of {GUIDE_PARTS.length} ({progressPct}%)</span>
              <div className="w-24 h-1.5 rounded-full bg-slate-200 dark:bg-[#1E293B] overflow-hidden">
                <div className="h-full bg-blue-600 transition-all" style={{ width: `${progressPct}%` }} />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Part Selector Strip */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#111827] p-2.5 sm:p-3">
        <div className="flex items-center justify-between gap-2 px-1 pb-2">
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {showAllParts
              ? 'Jump to Any Part (All 37 Stages Visible)'
              : `Step ${selectedIndex + 1} of ${GUIDE_PARTS.length} · ${currentPart.title} (${currentPart.stageRange})`}
          </span>
          {!showAllParts && (
            <span className="text-xs font-mono text-slate-400 hidden sm:inline">
              Est. {currentPart.readTime}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:grid lg:grid-cols-8 lg:overflow-visible lg:pb-0">
          {GUIDE_PARTS.map((part) => {
            const isSelected = !showAllParts && selectedPartId === part.partId;
            return (
              <button
                key={part.partId}
                type="button"
                onClick={() => navigateTo(part.partId)}
                className={`shrink-0 text-left rounded-lg border px-2.5 py-2 transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-blue-500 bg-blue-600 text-white shadow-xs'
                    : 'border-slate-200 dark:border-[#1F2C44] bg-slate-50 dark:bg-[#0D1424] text-slate-700 dark:text-slate-300 hover:border-blue-500/50'
                }`}
              >
                <div
                  className={`text-[10.5px] font-mono font-semibold uppercase ${
                    isSelected ? 'text-blue-100' : 'text-blue-600 dark:text-blue-400'
                  }`}
                >
                  {part.shortLabel}
                </div>
                <div className="text-xs font-semibold leading-tight mt-0.5 whitespace-nowrap lg:whitespace-normal">
                  {part.partLabel.replace(/^Part [IVX]+ · /, '')}
                </div>
                <div
                  className={`text-[10px] font-mono mt-0.5 ${
                    isSelected ? 'text-blue-100/90' : 'text-slate-400'
                  }`}
                >
                  {part.stageRange}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile Collapsible TOC */}
      <div className="lg:hidden rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#111827] overflow-hidden">
        <button
          type="button"
          onClick={() => setMobileTocOpen((v) => !v)}
          className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
        >
          <span className="flex items-center gap-2 min-w-0">
            <List className="h-4 w-4 text-blue-500 shrink-0" />
            <span className="truncate">
              {showAllParts
                ? 'All 37 Stages (Table of Contents)'
                : `${currentPart.partLabel} — ${currentPart.stageRange}`}
            </span>
          </span>
          {mobileTocOpen ? (
            <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
          )}
        </button>
        {mobileTocOpen && (
          <div className="px-3 pb-3 pt-2 border-t border-slate-200 dark:border-[#1E293B] space-y-3 max-h-[60vh] overflow-y-auto">
            {(showAllParts ? GUIDE_PARTS : [currentPart]).map((group) => (
              <div key={group.partId} className="space-y-1">
                <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400 px-2">
                  {group.partLabel}
                </div>
                {group.stages.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => navigateTo(group.partId, s.id)}
                    className={`w-full text-left rounded-md px-2.5 py-2 text-[13px] transition-colors cursor-pointer ${
                      activeStageId === s.id
                        ? 'bg-blue-500/15 text-blue-600 dark:text-blue-300 font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
                    }`}
                  >
                    <span className="font-mono text-xs mr-1.5 opacity-70">{s.stage}.</span>
                    {s.label}
                  </button>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Main Content Layout: Desktop Sticky Sidebar + Full-Width Reading Column */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <aside className="hidden lg:block lg:col-span-3 sticky top-20 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#111827] p-3.5 max-h-[calc(100vh-6.5rem)] overflow-y-auto space-y-3">
          {!showAllParts ? (
            <>
              <div>
                <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  In This Part ({currentPart.stageRange})
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                  {currentPart.summary}
                </p>
              </div>
              <div className="space-y-1">
                {currentPart.stages.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => navigateTo(currentPart.partId, s.id)}
                    className={`w-full text-left rounded-lg px-2.5 py-2 text-[13px] leading-snug transition-colors cursor-pointer ${
                      activeStageId === s.id
                        ? 'bg-blue-500/15 text-blue-600 dark:text-blue-300 font-semibold border border-blue-500/25'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33] hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    <span className="font-mono text-[11px] mr-1.5 opacity-70">{s.stage}.</span>
                    {s.label}
                  </button>
                ))}
              </div>

              <div className="pt-2.5 border-t border-slate-200/80 dark:border-[#1E293B] space-y-1">
                <div className="text-[10.5px] font-mono font-semibold uppercase tracking-wider text-slate-400 px-1 mb-1">
                  All 8 Parts (37 Stages)
                </div>
                {GUIDE_PARTS.map((group) => {
                  const active = group.partId === selectedPartId;
                  return (
                    <button
                      key={group.partId}
                      type="button"
                      onClick={() => navigateTo(group.partId)}
                      className={`w-full flex items-center justify-between rounded-md px-2 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                        active
                          ? 'bg-blue-500/10 text-blue-600 dark:text-blue-300 font-semibold'
                          : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
                      }`}
                    >
                      <span className="truncate">{group.partLabel}</span>
                      <span className="font-mono text-[10px] opacity-75 shrink-0 ml-1.5">
                        {group.stageRange.replace('Stages ', '')}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-1.5 text-xs font-mono font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
                <List className="h-3.5 w-3.5 text-blue-500" />
                <span>All 37 Stages</span>
              </div>
              {GUIDE_PARTS.map((group) => (
                <div key={group.partId} className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => navigateTo(group.partId)}
                    className="w-full text-left px-1.5 py-1 text-[10.5px] font-mono font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    {group.partLabel}
                  </button>
                  {group.stages.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => navigateTo(group.partId, s.id)}
                      className={`w-full text-left rounded-md px-2 py-1.5 text-xs leading-snug transition-colors cursor-pointer ${
                        activeStageId === s.id
                          ? 'bg-blue-500/15 text-blue-600 dark:text-blue-300 font-semibold'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161F33]'
                      }`}
                    >
                      <span className="font-mono text-[10.5px] mr-1 opacity-70">{s.stage}.</span>
                      {s.label}
                    </button>
                  ))}
                </div>
              ))}
            </>
          )}
        </aside>

        {/* Main Reading Column */}
        <article className="lg:col-span-9 min-w-0 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#111827] px-4 py-3 sm:px-7 sm:py-5 lg:px-8">
          <div className="w-full space-y-2">
            {showAllParts ? (
              <>
                <PartOneContent />
                <PartTwoContent />
                <PartThreeContent />
                <PartFourContent />
                <PartFiveContent />
                <PartSixContent />
                <PartSevenContent />
                <PartEightContent />
              </>
            ) : (
              renderPartContent(selectedPartId)
            )}

            {/* Next / Previous Part Navigation */}
            {!showAllParts && (
              <div className="pt-5 pb-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                {prevPart ? (
                  <button
                    type="button"
                    onClick={() => navigateTo(prevPart.partId)}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-[#243044] bg-slate-50 dark:bg-[#0D1424] hover:border-blue-500/50 px-3.5 py-2.5 text-left transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4 text-slate-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[10.5px] font-mono uppercase text-slate-400">Previous Part</div>
                      <div className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {prevPart.partLabel}
                      </div>
                    </div>
                  </button>
                ) : (
                  <div />
                )}

                {nextPart && (
                  <button
                    type="button"
                    onClick={() => navigateTo(nextPart.partId)}
                    className="inline-flex items-center justify-between sm:justify-end gap-2 rounded-lg border border-blue-500/35 bg-blue-500/10 hover:bg-blue-500/15 px-3.5 py-2.5 text-right transition-colors cursor-pointer"
                  >
                    <div className="min-w-0 text-left sm:text-right">
                      <div className="text-[10.5px] font-mono uppercase text-blue-600 dark:text-blue-400">
                        Next Part
                      </div>
                      <div className="text-xs sm:text-sm font-semibold text-blue-700 dark:text-blue-200 truncate">
                        {nextPart.partLabel}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-blue-500 shrink-0" />
                  </button>
                )}
              </div>
            )}

            {/* Interactive Lab Launcher */}
            <div className="mt-4 mb-2 rounded-xl border border-blue-500/25 bg-blue-500/5 p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <Sparkles className="h-4 w-4 text-blue-500 shrink-0" />
                <span>Apply What You Just Studied in Simulation Lab</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Launch any of the three required experiments directly into Simulation Lab (synthetic or recorded voice)
                and press <strong>Start Simulation</strong> to inspect live waveforms, FFT peaks, Output SNR, and NRMSE.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleRunPreset('ideal')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 transition-colors cursor-pointer"
                >
                  <PlayCircle className="h-3.5 w-3.5" />
                  <span>Preset 1: Clean</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRunPreset('moderate')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 px-3 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300 transition-colors cursor-pointer"
                >
                  <PlayCircle className="h-3.5 w-3.5" />
                  <span>Preset 2: Moderate Noise</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRunPreset('difficult')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 hover:bg-red-500/20 px-3 py-2 text-xs font-semibold text-red-700 dark:text-red-300 transition-colors cursor-pointer"
                >
                  <PlayCircle className="h-3.5 w-3.5" />
                  <span>Preset 3: Weak Signal</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenLab}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors cursor-pointer ml-auto"
                >
                  <span>Open Simulation Lab</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
