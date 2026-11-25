import React, { useEffect } from 'react';
import {
  Activity,
  BookOpen,
  PanelLeftClose,
  PanelLeftOpen,
  Radio,
  RadioTower,
  X,
} from 'lucide-react';
import { FEATURE_FLAGS } from '../../config/features';
import { useSimulation } from '../../hooks/useSimulation';
import { ModuleId } from '../../types/simulation';
import { StatusBadge } from '../common/UIPrimitives';

export interface NavItemDef {
  id: ModuleId;
  label: string;
  shortLabel: string;
  breadcrumb: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const ALL_NAV_ITEMS: NavItemDef[] = [
  {
    id: 'simulation-lab',
    label: 'Simulation Lab',
    shortLabel: 'Lab',
    breadcrumb: 'AM/FM LAB / Simulation Lab',
    icon: Activity,
  },
  {
    id: 'learning-guide',
    label: 'Learning Guide',
    shortLabel: 'Guide',
    breadcrumb: 'AM/FM LAB / Learning Guide',
    icon: BookOpen,
  },
  {
    id: 'engineering-assessment',
    label: 'Engineering Assessment',
    shortLabel: 'Assessment',
    breadcrumb: 'AM/FM LAB / Engineering Assessment',
    icon: RadioTower,
  },
];

export const NAV_ITEMS: NavItemDef[] = ALL_NAV_ITEMS.filter((item) => {
  if (item.id === 'learning-guide') return FEATURE_FLAGS.showLearningGuide;
  if (item.id === 'engineering-assessment') return FEATURE_FLAGS.showEngineeringAssessment;
  return true;
});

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
    simulationState,
  } = useSimulation();

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [mobileOpen, onCloseMobile]);

  const handleSelect = (id: ModuleId) => {
    setActiveModule(id);
    onCloseMobile();
  };

  const renderContent = (isMobileDrawer: boolean) => {
    // Mobile/tablet drawer always renders expanded even if desktop sidebar was collapsed
    const collapsed = isMobileDrawer ? false : sidebarCollapsed;

    return (
      <div className="flex h-full flex-col justify-between bg-slate-50 dark:bg-[#0B111E] border-r border-slate-200 dark:border-[#1B2436] select-none overflow-y-auto">
        <div>
          {/* Brand */}
          <div className="flex items-center justify-between px-4 pt-5 pb-4">
            <button
              type="button"
              onClick={() => handleSelect('simulation-lab')}
              className="flex items-center gap-3 text-left min-w-0 cursor-pointer"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#3B82F6] text-white shadow-sm">
                <Radio className="h-5 w-5" />
              </div>
              {!collapsed && (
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
            {isMobileDrawer && (
              <button
                type="button"
                onClick={onCloseMobile}
                className="inline-flex items-center justify-center h-9 w-9 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-[#151E30] dark:hover:text-slate-200 cursor-pointer"
                aria-label="Close navigation"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Section Header */}
          {!collapsed && (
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
                  title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center gap-3 rounded-lg px-3 ${
                    isMobileDrawer ? 'py-2.5 min-h-[44px]' : 'py-2'
                  } text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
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
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Simulation Status + Collapse */}
        <div className="p-3 space-y-2.5 pb-safe">
          {!collapsed && (
            <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#101726] p-3">
              <div className="text-[10px] font-semibold tracking-wider uppercase text-slate-500 mb-2">
                SIMULATION
              </div>
              <div className="mb-2">
                <StatusBadge
                  tone={
                    simulationState === 'running'
                      ? 'success'
                      : simulationState === 'paused'
                        ? 'warning'
                        : 'neutral'
                  }
                  label={
                    simulationState === 'running'
                      ? 'Running'
                      : simulationState === 'paused'
                        ? 'Paused'
                        : 'Idle'
                  }
                />
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                Simulation settings are configured automatically.
              </div>
            </div>
          )}

          {!isMobileDrawer && (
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
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-all duration-200 ${
          sidebarCollapsed ? 'w-[68px]' : 'w-[228px]'
        }`}
      >
        {renderContent(false)}
      </aside>

      {/* Mobile & Tablet Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-68 max-w-[82vw] h-full shadow-2xl">
            {renderContent(true)}
          </div>
        </div>
      )}
    </>
  );
}

/** Compact one-handed bottom tab bar for mobile phones (< md) */
export function MobileBottomNav() {
  const { activeModule, setActiveModule } = useSimulation();

  if (NAV_ITEMS.length <= 1) return null;

  return (
    <nav
      aria-label="Primary mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 dark:border-[#1B2436] bg-white/95 dark:bg-[#0B111E]/95 backdrop-blur-md pb-safe"
    >
      <div
        className={`grid h-14 ${
          NAV_ITEMS.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
        }`}
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeModule === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveModule(item.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 px-1 text-[10.5px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {active && (
                <span className="absolute top-0 inset-x-4 h-0.5 rounded-b-full bg-blue-600 dark:bg-blue-400" />
              )}
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate max-w-full">{item.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
