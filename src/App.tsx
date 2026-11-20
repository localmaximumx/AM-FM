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
import { MobileBottomNav, Sidebar } from './components/layout/Sidebar';
import { SimulationProvider, useSimulation } from './hooks/useSimulation';
import { SimulationLab } from './pages/SimulationLab';
import { AMvsFM } from './pages/AMvsFM';
import { EngineeringDecision } from './pages/EngineeringDecision';
import { LearningGuide } from './pages/LearningGuide';

function SimulatorShell() {
  const { activeModule } = useSimulation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const renderPage = () => {
    switch (activeModule) {
      case 'simulation-lab':
        return <SimulationLab />;
      case 'am-vs-fm':
        return <AMvsFM />;
      case 'engineering-decision':
        return <EngineeringDecision />;
      case 'learning-guide':
        return <LearningGuide />;
      default:
        return <SimulationLab />;
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0B111E] text-slate-900 dark:text-slate-100 overflow-x-clip">
      <Sidebar mobileOpen={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)} />

      <div className="flex-1 min-w-0 flex flex-col">
        <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="flex-1 min-w-0 p-3 sm:p-5 lg:p-6 pb-20 md:pb-6 max-w-[1600px] w-full mx-auto">
          {renderPage()}
        </main>
      </div>

      <MobileBottomNav />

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
