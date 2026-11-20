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
import { Sidebar } from './components/layout/Sidebar';
import { SimulationProvider, useSimulation } from './hooks/useSimulation';
import { AMModulation } from './pages/AMModulation';
import { AMvsFM } from './pages/AMvsFM';
import { ChannelNoise } from './pages/ChannelNoise';
import { FMModulation } from './pages/FMModulation';
import { Overview } from './pages/Overview';
import { Receiver } from './pages/Receiver';
import { SignalAnalysis } from './pages/SignalAnalysis';
import { SignalGenerator } from './pages/SignalGenerator';

function SimulatorShell() {
  const { activeModule } = useSimulation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const renderPage = () => {
    switch (activeModule) {
      case 'overview':
        return <Overview />;
      case 'signal-generator':
        return <SignalGenerator />;
      case 'am-modulation':
        return <AMModulation />;
      case 'fm-modulation':
        return <FMModulation />;
      case 'channel-noise':
        return <ChannelNoise />;
      case 'receiver':
        return <Receiver />;
      case 'signal-analysis':
        return <SignalAnalysis />;
      case 'am-vs-fm':
        return <AMvsFM />;
      default:
        return <Overview />;
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0B111E] text-slate-900 dark:text-slate-100">
      <Sidebar mobileOpen={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)} />

      <div className="flex-1 min-w-0 flex flex-col">
        <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">{renderPage()}</main>
      </div>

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
