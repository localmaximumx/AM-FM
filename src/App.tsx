/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Header } from './components/layout/Header';
import {
  HelpGuideModal,
  PresetDetailsModal,
  ResetSimulationModal,
} from './components/layout/Modals';
import { MobileBottomNav, NAV_ITEMS, Sidebar } from './components/layout/Sidebar';
import { FEATURE_FLAGS } from './config/features';
import { SimulationProvider, useSimulation } from './hooks/useSimulation';
import { SimulationLab } from './pages/SimulationLab';
import { EngineeringAssessment } from './pages/EngineeringAssessment';
import { LearningGuide } from './pages/LearningGuide';

function SimulatorShell() {
  const { activeModule } = useSimulation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const showSidebar = FEATURE_FLAGS.showSidebar && NAV_ITEMS.length > 1;
  const showMobileNav = NAV_ITEMS.length > 1;

  const renderPage = () => {
    switch (activeModule) {
      case 'simulation-lab':
        return <SimulationLab />;
      case 'engineering-assessment':
      case 'engineering-decision':
        return <EngineeringAssessment />;
      case 'learning-guide':
        return <LearningGuide />;
      default:
        return <SimulationLab />;
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0B111E] text-slate-900 dark:text-slate-100 overflow-x-clip">
      {showSidebar && (
        <Sidebar mobileOpen={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)} />
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main
          className={`flex-1 min-w-0 p-3 sm:p-5 lg:p-6 ${
            showMobileNav ? 'pb-20 md:pb-6' : 'pb-6'
          } max-w-[1600px] w-full mx-auto`}
        >
          {renderPage()}
        </main>
      </div>

      {showMobileNav && <MobileBottomNav />}

      <ResetSimulationModal />
      <HelpGuideModal />
      <PresetDetailsModal />
    </div>
  );
}

export default function App() {
  return (
    <SimulationProvider>
      <SimulatorShell />
    </SimulationProvider>
  );
}
