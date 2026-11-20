import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { computeSnrSweepCurve, runFullSimulation, SNRSweepPoint } from '../simulation/engine';
import { DEFAULT_SIMULATION_CONFIG, EXPERIMENT_PRESETS, ExperimentPresetMeta } from '../simulation/presets';
import { calculateAllTCO, DEFAULT_TCO_ASSUMPTIONS } from '../simulation/tco';
import {
  AMParams,
  AnalysisParams,
  ChannelParams,
  ChannelPresetId,
  FMParams,
  FullSimulationResult,
  ModuleId,
  ReceiverParams,
  SignalGeneratorParams,
  SimulationConfig,
  TCOAssumptions,
  TCOBreakdownRow,
} from '../types/simulation';

interface SimulationContextValue {
  activeModule: ModuleId;
  setActiveModule: (id: ModuleId) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  config: SimulationConfig;
  simulation: FullSimulationResult;
  snrSweep: SNRSweepPoint[];
  updateGenerator: (patch: Partial<SignalGeneratorParams>) => void;
  updateAM: (patch: Partial<AMParams>) => void;
  updateFM: (patch: Partial<FMParams>) => void;
  updateChannel: (patch: Partial<ChannelParams>) => void;
  updateReceiver: (patch: Partial<ReceiverParams>) => void;
  updateAnalysis: (patch: Partial<AnalysisParams>) => void;
  loadPreset: (presetId: Exclude<ChannelPresetId, 'custom'>) => void;
  resetAll: () => void;
  resetSection: (section: keyof SimulationConfig) => void;
  tcoAssumptions: TCOAssumptions;
  setTcoAssumptions: React.Dispatch<React.SetStateAction<TCOAssumptions>>;
  tcoBreakdown: TCOBreakdownRow[];
  resetTco: () => void;
  resetModalOpen: boolean;
  setResetModalOpen: (open: boolean) => void;
  helpModalOpen: boolean;
  setHelpModalOpen: (open: boolean) => void;
  detailPreset: ExperimentPresetMeta | null;
  setDetailPreset: (preset: ExperimentPresetMeta | null) => void;
}

const SimulationContext = createContext<SimulationContextValue | null>(null);

export function SimulationProvider({ children }: { children: React.ReactNode }) {
  const [activeModule, setActiveModule] = useState<ModuleId>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [config, setConfig] = useState<SimulationConfig>(DEFAULT_SIMULATION_CONFIG);
  const [tcoAssumptions, setTcoAssumptions] = useState<TCOAssumptions>(DEFAULT_TCO_ASSUMPTIONS);

  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [detailPreset, setDetailPreset] = useState<ExperimentPresetMeta | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      document.body.className =
        'bg-[#0B111E] text-slate-100 antialiased selection:bg-blue-500/30 selection:text-blue-200';
    } else {
      root.classList.remove('dark');
      document.body.className =
        'bg-slate-50 text-slate-900 antialiased selection:bg-blue-500/20 selection:text-blue-900';
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const updateGenerator = useCallback((patch: Partial<SignalGeneratorParams>) => {
    setConfig((prev) => ({
      ...prev,
      generator: { ...prev.generator, ...patch },
    }));
  }, []);

  const updateAM = useCallback((patch: Partial<AMParams>) => {
    setConfig((prev) => ({
      ...prev,
      am: { ...prev.am, ...patch },
    }));
  }, []);

  const updateFM = useCallback((patch: Partial<FMParams>) => {
    setConfig((prev) => ({
      ...prev,
      fm: { ...prev.fm, ...patch },
    }));
  }, []);

  const updateChannel = useCallback((patch: Partial<ChannelParams>) => {
    setConfig((prev) => {
      const next = { ...prev.channel, ...patch };
      // Detect if channel diverges from preset
      if (patch.presetId === undefined) {
        const matched = EXPERIMENT_PRESETS.find(
          (p) =>
            p.applyChannel.awgnEnabled === next.awgnEnabled &&
            p.applyChannel.attenuationDb === next.attenuationDb &&
            (!next.awgnEnabled || p.applyChannel.snrDb === next.snrDb)
        );
        next.presetId = matched ? matched.id : 'custom';
      }
      return { ...prev, channel: next };
    });
  }, []);

  const updateReceiver = useCallback((patch: Partial<ReceiverParams>) => {
    setConfig((prev) => ({
      ...prev,
      receiver: { ...prev.receiver, ...patch },
    }));
  }, []);

  const updateAnalysis = useCallback((patch: Partial<AnalysisParams>) => {
    setConfig((prev) => ({
      ...prev,
      analysis: { ...prev.analysis, ...patch },
    }));
  }, []);

  const loadPreset = useCallback((presetId: Exclude<ChannelPresetId, 'custom'>) => {
    const found = EXPERIMENT_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setConfig((prev) => ({
      ...prev,
      channel: {
        ...prev.channel,
        ...found.applyChannel,
      },
    }));
  }, []);

  const resetAll = useCallback(() => {
    setConfig(DEFAULT_SIMULATION_CONFIG);
  }, []);

  const resetSection = useCallback((section: keyof SimulationConfig) => {
    setConfig((prev) => ({
      ...prev,
      [section]: DEFAULT_SIMULATION_CONFIG[section],
    }));
  }, []);

  const resetTco = useCallback(() => {
    setTcoAssumptions(DEFAULT_TCO_ASSUMPTIONS);
  }, []);

  const simulation = useMemo(() => runFullSimulation(config), [config]);

  const snrSweep = useMemo(
    () => computeSnrSweepCurve(config),
    [config.generator, config.am, config.fm, config.receiver, config.channel.seed, config.analysis.reference]
  );

  const tcoBreakdown = useMemo(() => calculateAllTCO(tcoAssumptions), [tcoAssumptions]);

  const value: SimulationContextValue = {
    activeModule,
    setActiveModule,
    sidebarCollapsed,
    setSidebarCollapsed,
    theme,
    toggleTheme,
    config,
    simulation,
    snrSweep,
    updateGenerator,
    updateAM,
    updateFM,
    updateChannel,
    updateReceiver,
    updateAnalysis,
    loadPreset,
    resetAll,
    resetSection,
    tcoAssumptions,
    setTcoAssumptions,
    tcoBreakdown,
    resetTco,
    resetModalOpen,
    setResetModalOpen,
    helpModalOpen,
    setHelpModalOpen,
    detailPreset,
    setDetailPreset,
  };

  return <SimulationContext.Provider value={value}>{children}</SimulationContext.Provider>;
}

export function useSimulation(): SimulationContextValue {
  const ctx = useContext(SimulationContext);
  if (!ctx) {
    throw new Error('useSimulation must be used within a SimulationProvider');
  }
  return ctx;
}
