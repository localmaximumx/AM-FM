import React from 'react';
import { HelpCircle, Menu, Moon, Radio, Sun } from 'lucide-react';
import { FEATURE_FLAGS } from '../../config/features';
import { useSimulation } from '../../hooks/useSimulation';
import { StatusBadge } from '../common/UIPrimitives';
import { ALL_NAV_ITEMS, NAV_ITEMS } from './Sidebar';

export function Header({ onOpenMobileMenu }: { onOpenMobileMenu: () => void }) {
  const {
    activeModule,
    setActiveModule,
    theme,
    toggleTheme,
    simulation,
    simulationState,
    setResetModalOpen,
    setHelpModalOpen,
  } = useSimulation();

  const currentNav = ALL_NAV_ITEMS.find((n) => n.id === activeModule) ?? ALL_NAV_ITEMS[0];
  const isValid = simulation.generated.validation.valid;
  const sidebarVisible = FEATURE_FLAGS.showSidebar && NAV_ITEMS.length > 1;

  return (
    <header className="flex items-center justify-between gap-2 sm:gap-4 border-b border-slate-200 dark:border-[#1B2436] bg-white/85 dark:bg-[#0B111E]/90 backdrop-blur-sm px-3 sm:px-6 py-2.5 sm:py-3.5 sticky top-0 z-30">
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        {sidebarVisible ? (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="lg:hidden inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-[#243044] h-9 w-9 shrink-0 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#161F33] cursor-pointer"
            aria-label="Open navigation menu"
          >
            <Menu className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setActiveModule('simulation-lab')}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#3B82F6] text-white shadow-sm hover:bg-[#2563EB] transition-colors cursor-pointer"
            aria-label="AM/FM LAB Simulation Lab"
          >
            <Radio className="h-5 w-5" />
          </button>
        )}
        <div className="min-w-0">
          <div className="hidden sm:block text-[11px] font-mono text-slate-500 dark:text-slate-500 truncate">
            {currentNav.breadcrumb}
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <h1 className="text-base sm:text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 truncate">
              {currentNav.label}
            </h1>
            {/* Compact mobile-only simulation state indicator dot */}
            <span
              className={`sm:hidden inline-block h-2 w-2 rounded-full shrink-0 ${
                !isValid
                  ? 'bg-red-500'
                  : simulationState === 'running'
                    ? 'bg-emerald-500'
                    : simulationState === 'paused'
                      ? 'bg-amber-500'
                      : 'bg-slate-400'
              }`}
              title={
                !isValid
                  ? 'Parameter Alert'
                  : simulationState === 'running'
                    ? 'Simulation Running'
                    : simulationState === 'paused'
                      ? 'Simulation Paused'
                      : 'Simulation Idle'
              }
            />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Real Simulation Lifecycle Activity Status */}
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
              ? 'Simulation Running'
              : simulationState === 'paused'
                ? 'Simulation Paused'
                : 'Simulation Idle'
          }
          className="hidden md:inline-flex"
        />

        {/* Separate Parameter Validity Warning */}
        {!isValid && (
          <StatusBadge
            tone="danger"
            label="Parameter Alert"
            className="hidden md:inline-flex"
          />
        )}

        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#243044] bg-slate-100 dark:bg-[#131B2E] h-9 w-9 sm:h-auto sm:w-auto sm:px-2.5 sm:py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#1C2740] transition-colors cursor-pointer whitespace-nowrap"
          aria-label="Toggle color theme"
        >
          {theme === 'dark' ? <Moon className="h-4 w-4 sm:h-3.5 sm:w-3.5" /> : <Sun className="h-4 w-4 sm:h-3.5 sm:w-3.5" />}
          <span className="hidden sm:inline">{theme === 'dark' ? 'Dark' : 'Light'}</span>
        </button>

        <button
          type="button"
          onClick={() => setHelpModalOpen(true)}
          className="inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-[#243044] bg-slate-100 dark:bg-[#131B2E] h-9 w-9 sm:h-auto sm:w-auto sm:p-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#1C2740] transition-colors cursor-pointer"
          aria-label="Open laboratory guide"
        >
          <HelpCircle className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => setResetModalOpen(true)}
          className="inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-[#243044] bg-slate-100 dark:bg-[#131B2E] h-9 sm:h-auto px-2.5 sm:px-3 sm:py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#1C2740] transition-colors cursor-pointer whitespace-nowrap"
        >
          Reset
        </button>
      </div>
    </header>
  );
}
