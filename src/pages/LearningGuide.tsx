import React, { useEffect, useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, List } from 'lucide-react';
import { PartOneToThree } from '../components/guide/PartOneToThree';
import { PartFourToFive } from '../components/guide/PartFourToFive';
import { PartSixToEight } from '../components/guide/PartSixToEight';

interface TocPart {
  id: string;
  label: string;
  title: string;
  stages: { id: string; num: number; title: string }[];
}

const TOC_PARTS: TocPart[] = [
  {
    id: 'part-1',
    label: 'PART I',
    title: 'Communication System',
    stages: [
      { id: 'stage-1', num: 1, title: 'Analog Communication System' },
      { id: 'stage-2', num: 2, title: 'Message Signal m(t)' },
    ],
  },
  {
    id: 'part-2',
    label: 'PART II',
    title: 'Amplitude Modulation',
    stages: [
      { id: 'stage-3', num: 3, title: 'Carrier Signal c(t)' },
      { id: 'stage-4', num: 4, title: 'Conventional AM (DSB-LC)' },
      { id: 'stage-5', num: 5, title: 'AM Spectrum & Bandwidth' },
      { id: 'stage-6', num: 6, title: 'AM Power & Efficiency' },
      { id: 'stage-7', num: 7, title: 'AM Envelope Detection' },
    ],
  },
  {
    id: 'part-3',
    label: 'PART III',
    title: 'Other AM-Family Schemes',
    stages: [
      { id: 'stage-8', num: 8, title: 'DSB-SC' },
      { id: 'stage-9', num: 9, title: 'Single-Sideband (SSB)' },
      { id: 'stage-10', num: 10, title: 'Vestigial-Sideband (VSB)' },
      { id: 'stage-11', num: 11, title: 'AM-Family Comparison' },
    ],
  },
  {
    id: 'part-4',
    label: 'PART IV',
    title: 'Frequency Modulation',
    stages: [
      { id: 'stage-12', num: 12, title: 'Angle Modulation' },
      { id: 'stage-13', num: 13, title: 'FM Signal Generation' },
      { id: 'stage-14', num: 14, title: "FM Bandwidth & Carson's Rule" },
      { id: 'stage-15', num: 15, title: 'FM Demodulation' },
    ],
  },
  {
    id: 'part-5',
    label: 'PART V',
    title: 'Channel & Noise',
    stages: [
      { id: 'stage-16', num: 16, title: 'Channel Impairments' },
      { id: 'stage-17', num: 17, title: 'AWGN Model' },
      { id: 'stage-18', num: 18, title: 'Signal-to-Noise Ratio' },
      { id: 'stage-19', num: 19, title: 'Pre- & Post-Detection SNR' },
      { id: 'stage-20', num: 20, title: 'Reference SNR & Figure of Merit' },
      { id: 'stage-21', num: 21, title: 'FM Threshold Effect' },
    ],
  },
  {
    id: 'part-6',
    label: 'PART VI',
    title: 'Inside the Simulator',
    stages: [
      { id: 'stage-22', num: 22, title: 'Complete Signal Pipeline' },
      { id: 'stage-23', num: 23, title: 'Simulator Controls Guide' },
      { id: 'stage-24', num: 24, title: 'Reading the Visualizations' },
      { id: 'stage-25', num: 25, title: 'Numerical Metrics Explained' },
    ],
  },
  {
    id: 'part-7',
    label: 'PART VII',
    title: 'Experiments & Interpretation',
    stages: [
      { id: 'stage-26', num: 26, title: 'Clean Signal Experiment' },
      { id: 'stage-27', num: 27, title: 'Moderate-Noise Experiment' },
      { id: 'stage-28', num: 28, title: 'Weak-Signal Experiment' },
      { id: 'stage-29', num: 29, title: 'AM vs. FM Trade-Off' },
      { id: 'stage-30', num: 30, title: 'Ethiopian Context Analysis' },
    ],
  },
  {
    id: 'part-8',
    label: 'PART VIII',
    title: 'Reference & Review',
    stages: [
      { id: 'stage-31', num: 31, title: '17-Category Formula Sheet' },
      { id: 'stage-32', num: 32, title: 'Synthesis Knowledge Check' },
    ],
  },
];

export function LearningGuide() {
  const [activeId, setActiveId] = useState<string>('stage-1');
  const [mobileTocOpen, setMobileTocOpen] = useState(false);

  useEffect(() => {
    const ids = TOC_PARTS.flatMap((p) => p.stages.map((s) => s.id));
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0 || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: '-84px 0px -65% 0px', threshold: 0.05 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const jumpTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveId(id);
      setMobileTocOpen(false);
    }
  };

  const renderTocList = () => (
    <nav aria-label="Learning Guide Table of Contents" className="space-y-3">
      {TOC_PARTS.map((part) => (
        <div key={part.id} className="space-y-0.5">
          <button
            type="button"
            onClick={() => jumpTo(part.id)}
            className="w-full text-left px-2 py-1.5 xl:py-1 text-[10.5px] font-mono font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
          >
            {part.label} · {part.title}
          </button>
          <ul className="space-y-0.5 pl-1">
            {part.stages.map((st) => {
              const isActive = activeId === st.id;
              return (
                <li key={st.id}>
                  <button
                    type="button"
                    onClick={() => jumpTo(st.id)}
                    className={`w-full text-left flex items-baseline gap-2 rounded-md px-2 py-2 xl:py-1 text-xs xl:text-[11.5px] transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-blue-500/12 text-blue-700 dark:text-blue-300 font-semibold border-l-2 border-blue-500'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#151F33] hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    <span className="font-mono text-[10px] text-slate-400 shrink-0 w-4">
                      {st.num}.
                    </span>
                    <span className="truncate">{st.title}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="space-y-5">
      {/* Page Header Banner */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#101726] p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 sm:gap-4">
          <div className="space-y-1.5 max-w-3xl min-w-0">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              <BookOpen className="h-3.5 w-3.5 shrink-0" />
              <span>Analog Communication Systems · Textbook &amp; Technical Reference</span>
            </div>
            <h1 className="text-lg sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              AM/FM Learning Guide (Parts I – VIII · Stages 1 – 32)
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              A complete first-principles curriculum covering baseband messages, Conventional AM, DSB-SC, SSB, VSB,
              Frequency Modulation, AWGN noise analysis, and FM threshold physics—explicitly mapped to the exact
              discrete-time DSP algorithms running inside AM/FM LAB.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-[11px] font-mono">
            <span className="rounded-lg border border-slate-200 dark:border-[#243044] bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1 text-slate-600 dark:text-slate-300">
              11 SVG Engineering Figures
            </span>
            <span className="rounded-lg border border-slate-200 dark:border-[#243044] bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1 text-slate-600 dark:text-slate-300">
              17-Category Formula Sheet
            </span>
          </div>
        </div>

        {/* Quick Part Jump Pills (single horizontal swipe strip on mobile, wrapped on tablet/desktop) */}
        <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-[#1B2436] flex overflow-x-auto sm:flex-wrap gap-1.5 pb-1 sm:pb-0">
          {TOC_PARTS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => jumpTo(p.id)}
              className="shrink-0 whitespace-nowrap rounded-md border border-slate-200 dark:border-[#243044] bg-slate-50 dark:bg-[#0D1424] hover:border-blue-500/60 hover:text-blue-600 dark:hover:text-blue-300 px-2.5 py-1.5 sm:py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
            >
              <span className="font-mono font-semibold mr-1">{p.label}:</span>
              {p.title}
            </button>
          ))}
        </div>
      </div>

      {/* Mobile / Tablet Collapsible TOC */}
      <div className="xl:hidden rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#101726] overflow-hidden">
        <button
          type="button"
          onClick={() => setMobileTocOpen((v) => !v)}
          aria-expanded={mobileTocOpen}
          className="w-full flex items-center justify-between px-4 py-3 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <List className="h-4 w-4 text-blue-500" />
            <span>Table of Contents (Stages 1 – 32)</span>
          </span>
          {mobileTocOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
        {mobileTocOpen && (
          <div className="px-3 pb-4 pt-2 border-t border-slate-100 dark:border-[#1B2436] max-h-[60vh] overflow-y-auto">
            {renderTocList()}
          </div>
        )}
      </div>

      {/* Main Two-Column Reading Layout */}
      <div className="flex items-start gap-6">
        {/* Desktop Sticky TOC */}
        <aside className="hidden xl:block w-[272px] shrink-0 sticky top-20 max-h-[calc(100vh-6.5rem)] overflow-y-auto rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#101726] p-3.5">
          <div className="flex items-center gap-2 px-2 pb-2.5 mb-2 border-b border-slate-100 dark:border-[#1B2436] text-[11px] font-mono font-semibold uppercase tracking-wider text-slate-500">
            <List className="h-3.5 w-3.5 text-blue-500" />
            <span>Contents (32 Stages)</span>
          </div>
          {renderTocList()}
        </aside>

        {/* Textbook Content Column */}
        <article className="min-w-0 flex-1 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#101726] px-3.5 sm:px-6 lg:px-8 pb-8 pt-2 overflow-x-clip">
          <PartOneToThree />
          <PartFourToFive />
          <PartSixToEight />
        </article>
      </div>
    </div>
  );
}
