import { describe, expect, it } from 'vitest';
import { EMPTY_PLAN, SCENARIO_PRESETS } from '../../data/interventions';
import { runThermoshiftOptimizer } from '../optimizer';
import { calcIndoorWBGT, calcStullWetBulb, simulateFactory24h } from '../thermal';
import type { ScenarioParams } from '../types';

const BASE_SCENARIO: ScenarioParams = {
  outdoorTempC: 40,
  humidityPct: 54,
  selectedHour: 14,
  electricityPct: 80,
  budgetBdt: 1_800_000,
  productionTarget: 960,
  safetyLimitWbgt: 28,
};

describe('THERMOSHIFT Thermal & WBGT Engine', () => {
  it('Stull wet-bulb and indoor WBGT are strictly monotonic in temperature and humidity', () => {
    const tLow = calcStullWetBulb(30, 60);
    const tHigh = calcStullWetBulb(40, 60);
    expect(tHigh).toBeGreaterThan(tLow);

    const rhLow = calcStullWetBulb(35, 45);
    const rhHigh = calcStullWetBulb(35, 85);
    expect(rhHigh).toBeGreaterThan(rhLow);

    const wbgtLow = calcIndoorWBGT(tLow, 32);
    const wbgtHigh = calcIndoorWBGT(tHigh, 42);
    expect(wbgtHigh).toBeGreaterThan(wbgtLow);
  });

  it('Passive roof insulation + fans reduce peak working WBGT compared to baseline', () => {
    const baseline = simulateFactory24h(BASE_SCENARIO, EMPTY_PLAN);
    const mitigated = simulateFactory24h(BASE_SCENARIO, {
      ...EMPTY_PLAN,
      reflectiveRoof: true,
      industrialFans: true,
    });

    expect(mitigated.maxWorkingWbgtC).toBeLessThan(baseline.maxWorkingWbgtC);
    expect(mitigated.exposureWorkerHours).toBeLessThanOrEqual(baseline.exposureWorkerHours);
  });

  it('Optimizer never returns a plan violating the hard WBGT safety constraint when a feasible one exists', () => {
    const comparison = runThermoshiftOptimizer(BASE_SCENARIO);
    expect(comparison.hasFeasibleSafePlan).toBe(true);
    expect(comparison.strategyB.result.isSafe).toBe(true);
    expect(comparison.strategyB.result.maxWorkingWbgtC).toBeLessThanOrEqual(
      BASE_SCENARIO.safetyLimitWbgt
    );
  });

  it('Under load-shedding day, Strategy A fails power constraint while Strategy B succeeds', () => {
    const loadSheddingPreset = SCENARIO_PRESETS.find((p) => p.id === 'load-shedding')!;
    const scenario: ScenarioParams = {
      ...BASE_SCENARIO,
      ...loadSheddingPreset.params,
    };
    const comparison = runThermoshiftOptimizer(scenario);

    expect(comparison.strategyA.result.isPowerFeasible).toBe(false);
    expect(comparison.strategyB.result.isSafe).toBe(true);
    expect(comparison.strategyB.result.isPowerFeasible).toBe(true);
    expect(comparison.strategyB.result.capitalCostBdt).toBeLessThan(
      comparison.strategyA.result.capitalCostBdt
    );
  });
});
