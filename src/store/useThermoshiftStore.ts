import { create } from 'zustand';
import { EMPTY_PLAN, SCENARIO_PRESETS } from '../data/interventions';
import { runThermoshiftOptimizer } from '../engine/optimizer';
import { simulateFactory24h } from '../engine/thermal';
import type {
  ComparisonResult,
  InterventionPlan,
  ScenarioParams,
  SimulationResult,
  ZoneId,
} from '../engine/types';

const DEFAULT_SCENARIO: ScenarioParams = {
  outdoorTempC: 40,
  humidityPct: 54,
  selectedHour: 14,
  electricityPct: 80,
  budgetBdt: 1_800_000,
  productionTarget: 960,
  safetyLimitWbgt: 28,
};

interface GuidedDemoState {
  active: boolean;
  step: number;
  caption: string;
}

interface ThermoshiftState {
  scenario: ScenarioParams;
  activePresetId: string | null;
  activePlan: InterventionPlan;
  simulation: SimulationResult;
  comparison: ComparisonResult;
  isOptimizing: boolean;
  guidedDemo: GuidedDemoState;

  updateScenario: (patch: Partial<ScenarioParams>) => void;
  applyPreset: (presetId: string) => void;
  toggleIntervention: (key: keyof Omit<InterventionPlan, 'targetedCoolingZones'>) => void;
  toggleCoolingZone: (zoneId: ZoneId) => void;
  setActivePlan: (plan: InterventionPlan) => void;
  resetPlan: () => void;
  runOptimizerAsync: () => Promise<ComparisonResult>;
  applyStrategyB: () => void;
  setGuidedDemo: (patch: Partial<GuidedDemoState>) => void;
}

const initialComparison = runThermoshiftOptimizer(DEFAULT_SCENARIO);

export const useThermoshiftStore = create<ThermoshiftState>((set, get) => ({
  scenario: DEFAULT_SCENARIO,
  activePresetId: 'dhaka-heatwave',
  activePlan: EMPTY_PLAN,
  simulation: simulateFactory24h(DEFAULT_SCENARIO, EMPTY_PLAN),
  comparison: initialComparison,
  isOptimizing: false,
  guidedDemo: {
    active: false,
    step: 0,
    caption: '',
  },

  updateScenario: (patch) => {
    const nextScenario = { ...get().scenario, ...patch };
    const { activePlan } = get();
    set({
      scenario: nextScenario,
      activePresetId: null,
      simulation: simulateFactory24h(nextScenario, activePlan),
      comparison: runThermoshiftOptimizer(nextScenario),
    });
  },

  applyPreset: (presetId) => {
    const preset = SCENARIO_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const nextScenario = { ...get().scenario, ...preset.params };
    const { activePlan } = get();
    set({
      scenario: nextScenario,
      activePresetId: presetId,
      simulation: simulateFactory24h(nextScenario, activePlan),
      comparison: runThermoshiftOptimizer(nextScenario),
    });
  },

  toggleIntervention: (key) => {
    const prev = get().activePlan;
    const nextPlan: InterventionPlan = { ...prev, [key]: !prev[key] };
    set({
      activePlan: nextPlan,
      simulation: simulateFactory24h(get().scenario, nextPlan),
    });
  },

  toggleCoolingZone: (zoneId) => {
    const prev = get().activePlan;
    const exists = prev.targetedCoolingZones.includes(zoneId);
    const nextZones = exists
      ? prev.targetedCoolingZones.filter((z) => z !== zoneId)
      : [...prev.targetedCoolingZones, zoneId];
    const nextPlan: InterventionPlan = { ...prev, targetedCoolingZones: nextZones };
    set({
      activePlan: nextPlan,
      simulation: simulateFactory24h(get().scenario, nextPlan),
    });
  },

  setActivePlan: (plan) => {
    set({
      activePlan: plan,
      simulation: simulateFactory24h(get().scenario, plan),
    });
  },

  resetPlan: () => {
    set({
      activePlan: EMPTY_PLAN,
      simulation: simulateFactory24h(get().scenario, EMPTY_PLAN),
    });
  },

  runOptimizerAsync: async () => {
    set({ isOptimizing: true });
    await new Promise((resolve) => setTimeout(resolve, 350));
    const comparison = runThermoshiftOptimizer(get().scenario);
    set({
      comparison,
      isOptimizing: false,
    });
    return comparison;
  },

  applyStrategyB: () => {
    const { comparison, scenario } = get();
    const plan = comparison.strategyB.plan;
    set({
      activePlan: plan,
      simulation: simulateFactory24h(scenario, plan),
    });
  },

  setGuidedDemo: (patch) => {
    set({
      guidedDemo: { ...get().guidedDemo, ...patch },
    });
  },
}));
