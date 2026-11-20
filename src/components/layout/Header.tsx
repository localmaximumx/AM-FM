import React from 'react';
import { HelpCircle, Menu, Moon, Sun } from 'lucide-react';
import { useSimulation } from '../../hooks/useSimulation';
import { StatusBadge } from '../common/UIPrimitives';
import { NAV_ITEMS } from './Sidebar';

export function Header({ onOpenMobileMenu }: { onOpenMobileMenu: () => void }) {
  const {
    activeModule,
    theme,
    toggleTheme,
    simulation,
    simulationState,
    setResetModalOpen,
    setHelpModalOpen,
  } = useSimulation();

  const currentNav = NAV_ITEMS.find((n) => n.id === activeModule) ?? NAV_ITEMS[0];
  const isValid = simulation.generated.validation.valid;

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-[#1B2436] bg-white/80 dark:bg-[#0B111E]/90 backdrop-blur-sm px-4 sm:px-6 py-3.5 sticky top-0 z-30">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden rounded-lg border border-slate-200 dark:border-[#243044] p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#161F33]"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
        </button>
        <div className="min-w-0">
          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-500 truncate">
            {currentNav.breadcrumb}
          </div>
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 truncate">
            {currentNav.label}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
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
          className="hidden sm:inline-flex"
        />

        {/* Separate Parameter Validity Warning */}
        {!isValid && (
          <StatusBadge
            tone="danger"
            label="Parameter Alert"
            className="hidden sm:inline-flex"
          />
        )}

        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#243044] bg-slate-100 dark:bg-[#131B2E] px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#1C2740] transition-colors cursor-pointer whitespace-nowrap"
          aria-label="Toggle color theme"
        >
          {theme === 'dark' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
          <span>{theme === 'dark' ? 'Dark' : 'Light'}</span>
        </button>

        <button
          type="button"
          onClick={() => setHelpModalOpen(true)}
          className="inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-[#243044] bg-slate-100 dark:bg-[#131B2E] p-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#1C2740] transition-colors cursor-pointer"
          aria-label="Open laboratory guide"
        >
          <HelpCircle className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => setResetModalOpen(true)}
          className="inline-flex items-center rounded-lg border border-slate-200 dark:border-[#243044] bg-slate-100 dark:bg-[#131B2E] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#1C2740] transition-colors cursor-pointer whitespace-nowrap"
        >
          Reset
        </button>
      </div>
    </header>
  );
}
