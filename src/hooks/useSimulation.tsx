import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { computeSnrSweepCurve, runFullSimulation, SNRSweepPoint } from '../simulation/engine';
import {
  DEFAULT_SIMULATION_CONFIG,
  EXPERIMENT_PRESETS,
  ExperimentPresetMeta,
} from '../simulation/presets';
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

export interface PlaybackSnapshot {
  /** Normalized cursor position in [0, 1) synchronized across all Canvas oscilloscopes */
  position: number;
  state: SimulationLifecycleState;
}

export interface PlaybackController {
  getSnapshot: () => PlaybackSnapshot;
  subscribe: (listener: (snapshot: PlaybackSnapshot) => void) => () => void;
}

interface SimulationContextValue {
  activeModule: ModuleId;
  setActiveModule: (id: ModuleId) => void;
  labFocusTarget: 'verification' | null;
  openLabVerification: () => void;
  clearLabFocusTarget: () => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  config: SimulationConfig;
  simulation: FullSimulationResult;
  snrSweep: SNRSweepPoint[];
  // Lifecycle controls & coordinated Canvas playback controller
  simulationState: SimulationLifecycleState;
  startSimulation: () => void;
  pauseSimulation: () => void;
  resetSimulation: () => void;
  playbackController: PlaybackController;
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
  includeReceiversInCost: boolean;
  setIncludeReceiversInCost: React.Dispatch<React.SetStateAction<boolean>>;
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

// Full playback sweep across the precomputed DSP capture buffer (~7 ms) takes 6.0 real seconds
const PLAYBACK_CYCLE_DURATION_MS = 6000;

export function SimulationProvider({ children }: { children: React.ReactNode }) {
  const [activeModule, setActiveModule] = useState<ModuleId>('simulation-lab');
  const [labFocusTarget, setLabFocusTarget] = useState<'verification' | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [config, setConfig] = useState<SimulationConfig>(DEFAULT_SIMULATION_CONFIG);
  const [tcoAssumptions, setTcoAssumptions] = useState<TCOAssumptions>(DEFAULT_TCO_ASSUMPTIONS);
  const [includeReceiversInCost, setIncludeReceiversInCost] = useState<boolean>(false);
  const [decisionWeights, setDecisionWeights] =
    useState<DecisionWeightConfig>(DEFAULT_DECISION_WEIGHTS);

  // Simulation lifecycle initializes cleanly in Idle (consistent with Start Simulation button)
  const [simulationState, setSimulationState] = useState<SimulationLifecycleState>('idle');
  const [activeLabTech, setActiveLabTech] = useState<ActiveLabTechnology>('am');

  // Shared ref-based playback state — zero React re-renders during 60 FPS oscilloscope animation
  const playbackPosRef = useRef<number>(0);
  const stateRef = useRef<SimulationLifecycleState>('idle');
  const listenersRef = useRef<Set<(snapshot: PlaybackSnapshot) => void>>(new Set());

  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [detailPreset, setDetailPreset] = useState<ExperimentPresetMeta | null>(null);

  const notifyPlaybackListeners = useCallback(() => {
    const snapshot: PlaybackSnapshot = {
      position: playbackPosRef.current,
      state: stateRef.current,
    };
    listenersRef.current.forEach((listener) => listener(snapshot));
  }, []);

  const playbackController = useMemo<PlaybackController>(
    () => ({
      getSnapshot: () => ({
        position: playbackPosRef.current,
        state: stateRef.current,
      }),
      subscribe: (listener) => {
        listenersRef.current.add(listener);
        return () => {
          listenersRef.current.delete(listener);
        };
      },
    }),
    []
  );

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

  const openLabVerification = useCallback(() => {
    setActiveModule('simulation-lab');
    setLabFocusTarget('verification');
  }, []);

  const clearLabFocusTarget = useCallback(() => {
    setLabFocusTarget(null);
  }, []);

  // Single coordinated requestAnimationFrame playback loop shared by all Canvas oscilloscopes
  useEffect(() => {
    stateRef.current = simulationState;
    notifyPlaybackListeners();

    if (simulationState !== 'running') return;

    let animId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      // Clamp elapsed time so tab backgrounding never causes abrupt jumps
      const deltaMs = Math.min(100, Math.max(0, now - lastTime));
      lastTime = now;

      const nextPos = playbackPosRef.current + deltaMs / PLAYBACK_CYCLE_DURATION_MS;
      playbackPosRef.current = nextPos >= 1 ? nextPos - Math.floor(nextPos) : nextPos;

      notifyPlaybackListeners();
      animId = requestAnimationFrame(step);
    };

    animId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(animId);
    };
  }, [simulationState, notifyPlaybackListeners]);

  // Reset playback cursor to t=0 whenever simulation config changes so displayed waveforms
  // always align cleanly with the newly computed DSP arrays without silently starting playback.
  const resetPlaybackCursorOnly = useCallback(() => {
    playbackPosRef.current = 0;
  }, []);

  const startSimulation = useCallback(() => {
    stateRef.current = 'running';
    setSimulationState('running');
  }, []);

  const pauseSimulation = useCallback(() => {
    stateRef.current = 'paused';
    setSimulationState('paused');
  }, []);

  const resetSimulation = useCallback(() => {
    playbackPosRef.current = 0;
    stateRef.current = 'idle';
    setSimulationState('idle');
    notifyPlaybackListeners();
  }, [notifyPlaybackListeners]);

  const updateGenerator = useCallback(
    (patch: Partial<SignalGeneratorParams>) => {
      resetPlaybackCursorOnly();
      setConfig((prev) => ({
        ...prev,
        generator: { ...prev.generator, ...patch },
      }));
    },
    [resetPlaybackCursorOnly]
  );

  const updateAM = useCallback(
    (patch: Partial<AMParams>) => {
      resetPlaybackCursorOnly();
      setConfig((prev) => ({
        ...prev,
        am: { ...prev.am, ...patch },
      }));
    },
    [resetPlaybackCursorOnly]
  );

  const updateFM = useCallback(
    (patch: Partial<FMParams>) => {
      resetPlaybackCursorOnly();
      setConfig((prev) => ({
        ...prev,
        fm: { ...prev.fm, ...patch },
      }));
    },
    [resetPlaybackCursorOnly]
  );

  const updateChannel = useCallback(
    (patch: Partial<ChannelParams>) => {
      resetPlaybackCursorOnly();
      setConfig((prev) => {
        const next = { ...prev.channel, ...patch };
        if (patch.presetId === undefined) {
          const matched = EXPERIMENT_PRESETS.find(
            (p) =>
              p.applyChannel.awgnEnabled === next.awgnEnabled &&
              p.applyChannel.attenuationDb === next.attenuationDb &&
              (p.applyChannel.noiseModel ?? 'equal-snr') === (next.noiseModel ?? 'equal-snr') &&
              (!next.awgnEnabled || p.applyChannel.snrDb === next.snrDb)
          );
          next.presetId = matched ? matched.id : 'custom';
        }
        return { ...prev, channel: next };
      });
    },
    [resetPlaybackCursorOnly]
  );

  const updateReceiver = useCallback(
    (patch: Partial<ReceiverParams>) => {
      resetPlaybackCursorOnly();
      setConfig((prev) => ({
        ...prev,
        receiver: { ...prev.receiver, ...patch },
      }));
    },
    [resetPlaybackCursorOnly]
  );

  const updateAnalysis = useCallback((patch: Partial<AnalysisParams>) => {
    setConfig((prev) => ({
      ...prev,
      analysis: { ...prev.analysis, ...patch },
    }));
  }, []);

  // Loading a preset updates the channel configuration and syncs cursor to t=0
  // WITHOUT silently starting playback from Idle.
  const loadPreset = useCallback(
    (presetId: Exclude<ChannelPresetId, 'custom'>) => {
      const found = EXPERIMENT_PRESETS.find((p) => p.id === presetId);
      if (!found) return;
      resetPlaybackCursorOnly();
      setConfig((prev) => ({
        ...prev,
        channel: {
          ...prev.channel,
          ...found.applyChannel,
        },
      }));
    },
    [resetPlaybackCursorOnly]
  );

  const resetAll = useCallback(() => {
    playbackPosRef.current = 0;
    stateRef.current = 'idle';
    setConfig(DEFAULT_SIMULATION_CONFIG);
    setSimulationState('idle');
    notifyPlaybackListeners();
  }, [notifyPlaybackListeners]);

  const resetSection = useCallback(
    (section: keyof SimulationConfig) => {
      resetPlaybackCursorOnly();
      setConfig((prev) => ({
        ...prev,
        [section]: DEFAULT_SIMULATION_CONFIG[section],
      }));
    },
    [resetPlaybackCursorOnly]
  );

  const resetTco = useCallback(() => {
    setTcoAssumptions(DEFAULT_TCO_ASSUMPTIONS);
  }, []);

  const resetDecisionWeights = useCallback(() => {
    setDecisionWeights(DEFAULT_DECISION_WEIGHTS);
  }, []);

  // Compute DSP simulation strictly when configuration changes (decoupled from animation playback)
  const simulation = useMemo(() => runFullSimulation(config), [config]);

  // Repaint subscribed canvases after DSP recalculates (even while idle or paused)
  useEffect(() => {
    notifyPlaybackListeners();
  }, [simulation, notifyPlaybackListeners]);

  const snrSweep = useMemo(
    () => computeSnrSweepCurve(config),
    [
      config.generator,
      config.am,
      config.fm,
      config.receiver,
      config.channel.seed,
      config.analysis.reference,
    ]
  );

  const tcoBreakdown = useMemo(() => calculateAllTCO(tcoAssumptions), [tcoAssumptions]);

  const decisionEvaluation = useMemo(
    () => evaluateDecisionMatrix(tcoBreakdown, decisionWeights, includeReceiversInCost),
    [tcoBreakdown, decisionWeights, includeReceiversInCost]
  );

  const value: SimulationContextValue = {
    activeModule,
    setActiveModule,
    labFocusTarget,
    openLabVerification,
    clearLabFocusTarget,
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
    playbackController,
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
    includeReceiversInCost,
    setIncludeReceiversInCost,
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
