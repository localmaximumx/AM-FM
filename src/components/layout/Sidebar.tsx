import React from 'react';
import {
  Activity,
  LayoutGrid,
  LineChart,
  PanelLeftClose,
  PanelLeftOpen,
  Podcast,
  Radio,
  RadioTower,
  Scale,
  Waves,
  X,
} from 'lucide-react';
import { useSimulation } from '../../hooks/useSimulation';
import { ModuleId } from '../../types/simulation';
import { StatusBadge } from '../common/UIPrimitives';

export interface NavItemDef {
  id: ModuleId;
  label: string;
  breadcrumb: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItemDef[] = [
  { id: 'overview', label: 'Overview', breadcrumb: 'AM/FM LAB / Overview', icon: LayoutGrid },
  {
    id: 'signal-generator',
    label: 'Signal Generator',
    breadcrumb: 'AM/FM LAB / Signal Generation / Signal Generator',
    icon: Activity,
  },
  {
    id: 'am-modulation',
    label: 'AM Modulation',
    breadcrumb: 'AM/FM LAB / Modulation / AM Modulation',
    icon: Radio,
  },
  {
    id: 'fm-modulation',
    label: 'FM Modulation',
    breadcrumb: 'AM/FM LAB / Modulation / FM Modulation',
    icon: RadioTower,
  },
  {
    id: 'channel-noise',
    label: 'Channel & Noise',
    breadcrumb: 'AM/FM LAB / Channel / Channel & Noise',
    icon: Waves,
  },
  {
    id: 'receiver',
    label: 'Receiver',
    breadcrumb: 'AM/FM LAB / Demodulation / Receiver',
    icon: Podcast,
  },
  {
    id: 'signal-analysis',
    label: 'Signal Analysis',
    breadcrumb: 'AM/FM LAB / Analysis / Signal Analysis',
    icon: LineChart,
  },
  {
    id: 'am-vs-fm',
    label: 'AM vs FM',
    breadcrumb: 'AM/FM LAB / Comparison / AM vs FM',
    icon: Scale,
  },
];

export function Sidebar({
  mobileOpen,
  onCloseMobile,
}: {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const {
    activeModule,
    setActiveModule,
    sidebarCollapsed,
    setSidebarCollapsed,
    config,
    simulation,
  } = useSimulation();

  const isValid = simulation.generated.validation.valid;
  const fsMHz = (config.generator.fsHz / 1e6).toFixed(2);

  const handleSelect = (id: ModuleId) => {
    setActiveModule(id);
    onCloseMobile();
  };

  const content = (
    <div className="flex h-full flex-col justify-between bg-slate-50 dark:bg-[#0B111E] border-r border-slate-200 dark:border-[#1B2436] select-none">
      <div>
        {/* Brand */}
        <div className="flex items-center justify-between px-4 pt-5 pb-4">
          <button
            type="button"
            onClick={() => handleSelect('overview')}
            className="flex items-center gap-3 text-left min-w-0 cursor-pointer"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#3B82F6] text-white shadow-sm">
              <Radio className="h-5 w-5" />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
                  AM/FM LAB
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap truncate">
                  Comm. Systems Simulator
                </div>
              </div>
            )}
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-200"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Section Header */}
        {!sidebarCollapsed && (
          <div className="px-4 pt-2 pb-1.5 text-[10px] font-semibold tracking-wider uppercase text-slate-500">
            MODULES
          </div>
        )}

        {/* Navigation Links */}
        <nav className="px-2.5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-blue-50 dark:bg-[#13203B] border border-blue-200 dark:border-[#2563EB]/60 text-blue-700 dark:text-white'
                    : 'border border-transparent text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#151E30] hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-[#3B82F6]' : 'text-slate-400 dark:text-slate-500'
                  }`}
                />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Simulation Status + Collapse */}
      <div className="p-3 space-y-2.5">
        {!sidebarCollapsed && (
          <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#101726] p-3">
            <div className="text-[10px] font-semibold tracking-wider uppercase text-slate-500 mb-2">
              SIMULATION
            </div>
            <div className="mb-2">
              <StatusBadge
                tone={isValid ? 'success' : 'danger'}
                label={isValid ? 'Running' : 'Check params'}
              />
            </div>
            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              fs = {fsMHz} MHz · N = {config.generator.sampleCount}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="hidden lg:flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#151E30] hover:text-slate-900 dark:hover:text-slate-200 transition-colors cursor-pointer"
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="h-4 w-4 shrink-0" />
          ) : (
            <>
              <PanelLeftClose className="h-4 w-4 shrink-0" />
              <span>Collapse sidebar</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-all duration-200 ${
          sidebarCollapsed ? 'w-[68px]' : 'w-[228px]'
        }`}
      >
        {content}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-64 max-w-[80vw] h-full">{content}</div>
        </div>
      )}
    </>
  );
}
