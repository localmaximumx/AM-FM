import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { computeSnrSweepCurve, runFullSimulation, SNRSweepPoint } from '../simulation/engine';
import { DEFAULT_SIMULATION_CONFIG, EXPERIMENT_PRESETS, ExperimentPresetMeta } from '../simulation/presets';
import {
  calculateAllTCO,
  DEFAULT_DECISION_WEIGHTS,
  DEFAULT_TCO_ASSUMPTIONS,
  evaluateDecisionMatrix,
} from '../simulation/tco';
import {
  ActiveLabTechnology,
  AMParams,
  AnalysisParams,
  ChannelParams,
  ChannelPresetId,
  DecisionEvaluationResult,
  DecisionWeightConfig,
  FMParams,
  FullSimulationResult,
  ModuleId,
  ReceiverParams,
  SignalGeneratorParams,
  SimulationConfig,
  SimulationLifecycleState,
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
  // Lifecycle controls
  simulationState: SimulationLifecycleState;
  startSimulation: () => void;
  pauseSimulation: () => void;
  resetSimulation: () => void;
  progress: number;
  activeLabTech: ActiveLabTechnology;
  setActiveLabTech: (tech: ActiveLabTechnology) => void;
  // Parameter updaters
  updateGenerator: (patch: Partial<SignalGeneratorParams>) => void;
  updateAM: (patch: Partial<AMParams>) => void;
  updateFM: (patch: Partial<FMParams>) => void;
  updateChannel: (patch: Partial<ChannelParams>) => void;
  updateReceiver: (patch: Partial<ReceiverParams>) => void;
  updateAnalysis: (patch: Partial<AnalysisParams>) => void;
  loadPreset: (presetId: Exclude<ChannelPresetId, 'custom'>) => void;
  resetAll: () => void;
  resetSection: (section: keyof SimulationConfig) => void;
  // TCO and Decision Matrix
  tcoAssumptions: TCOAssumptions;
  setTcoAssumptions: React.Dispatch<React.SetStateAction<TCOAssumptions>>;
  tcoBreakdown: TCOBreakdownRow[];
  resetTco: () => void;
  decisionWeights: DecisionWeightConfig;
  setDecisionWeights: React.Dispatch<React.SetStateAction<DecisionWeightConfig>>;
  decisionEvaluation: DecisionEvaluationResult;
  resetDecisionWeights: () => void;
  // Modals
  resetModalOpen: boolean;
  setResetModalOpen: (open: boolean) => void;
  helpModalOpen: boolean;
  setHelpModalOpen: (open: boolean) => void;
  detailPreset: ExperimentPresetMeta | null;
  setDetailPreset: (preset: ExperimentPresetMeta | null) => void;
}

const SimulationContext = createContext<SimulationContextValue | null>(null);

export function SimulationProvider({ children }: { children: React.ReactNode }) {
  const [activeModule, setActiveModule] = useState<ModuleId>('simulation-lab');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [config, setConfig] = useState<SimulationConfig>(DEFAULT_SIMULATION_CONFIG);
  const [tcoAssumptions, setTcoAssumptions] = useState<TCOAssumptions>(DEFAULT_TCO_ASSUMPTIONS);
  const [decisionWeights, setDecisionWeights] = useState<DecisionWeightConfig>(DEFAULT_DECISION_WEIGHTS);

  // Simulation Lifecycle State
  const [simulationState, setSimulationState] = useState<SimulationLifecycleState>('running');
  const [progress, setProgress] = useState<number>(0.2);
  const [activeLabTech, setActiveLabTech] = useState<ActiveLabTechnology>('am');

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

  // Progressive waveform animation loop: updates display progress without re-running DSP math
  useEffect(() => {
    if (simulationState !== 'running') return;
    let animId: number;
    let lastTime = performance.now();
    const sweepDurationMs = 2200; // 2.2 seconds for full oscilloscope trace

    const loop = (now: number) => {
      const delta = now - lastTime;
      lastTime = now;
      setProgress((prev) => {
        const next = prev + delta / sweepDurationMs;
        return next >= 1.0 ? 0.05 : next;
      });
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [simulationState]);

  const startSimulation = useCallback(() => {
    setSimulationState('running');
    setProgress((prev) => (prev <= 0.02 || prev >= 0.98 ? 0.05 : prev));
  }, []);

  const pauseSimulation = useCallback(() => {
    setSimulationState('paused');
  }, []);

  const resetSimulation = useCallback(() => {
    setSimulationState('idle');
    setProgress(0);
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
    // If idle, activate running state on preset load
    setSimulationState('running');
  }, []);

  const resetAll = useCallback(() => {
    setConfig(DEFAULT_SIMULATION_CONFIG);
    setSimulationState('idle');
    setProgress(0);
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

  const resetDecisionWeights = useCallback(() => {
    setDecisionWeights(DEFAULT_DECISION_WEIGHTS);
  }, []);

  // Compute simulation once per configuration change
  const simulation = useMemo(() => runFullSimulation(config), [config]);

  const snrSweep = useMemo(
    () => computeSnrSweepCurve(config),
    [config.generator, config.am, config.fm, config.receiver, config.channel.seed, config.analysis.reference]
  );

  const tcoBreakdown = useMemo(() => calculateAllTCO(tcoAssumptions), [tcoAssumptions]);

  const decisionEvaluation = useMemo(
    () => evaluateDecisionMatrix(tcoBreakdown, decisionWeights),
    [tcoBreakdown, decisionWeights]
  );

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
    simulationState,
    startSimulation,
    pauseSimulation,
    resetSimulation,
    progress,
    activeLabTech,
    setActiveLabTech,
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
    decisionWeights,
    setDecisionWeights,
    decisionEvaluation,
    resetDecisionWeights,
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
