import { INTERVENTION_COEFFICIENTS, ZONE_ORDER } from '../data/interventions';
import { simulateFactory24h } from './thermal';
import type {
  ComparisonResult,
  InterventionPlan,
  OptimizerCandidate,
  ScenarioParams,
  ZoneId,
} from './types';

const ZONE_SUBSETS: ZoneId[][] = [
  [],
  ['sewing'],
  ['cutting'],
  ['ironing'],
  ['sewing', 'ironing'],
  ['sewing', 'cutting'],
  ['cutting', 'ironing'],
  ['sewing', 'cutting', 'ironing'],
];

/**
 * Strategy A: Conventional cooling everywhere (mechanical cooling in all 3 zones,
 * no passive building retrofits or operational shift changes).
 */
export function buildStrategyA(scenario: ScenarioParams): OptimizerCandidate {
  const plan: InterventionPlan = {
    reflectiveRoof: false,
    naturalVentilation: false,
    industrialFans: false,
    targetedCoolingZones: [...ZONE_ORDER],
    hydrationRestPolicy: false,
    shiftReschedule: false,
    taskShiftIroning: false,
  };
  const rawResult = simulateFactory24h(scenario, plan);
  const conventionalCost =
    rawResult.capitalCostBdt + INTERVENTION_COEFFICIENTS.conventionalFullFactoryPremiumBdt;
  const result = {
    ...rawResult,
    capitalCostBdt: conventionalCost,
    isBudgetFeasible: conventionalCost <= scenario.budgetBdt,
    isFullyFeasible:
      rawResult.isSafe &&
      rawResult.isPowerFeasible &&
      rawResult.isOutputFeasible &&
      conventionalCost <= scenario.budgetBdt,
  };
  return {
    id: 'strategy-a',
    label: 'Strategy A: Conventional Cooling Everywhere',
    plan,
    result,
    score: result.capitalCostBdt,
  };
}

function describePlanShort(plan: InterventionPlan): string {
  const parts: string[] = [];
  if (plan.reflectiveRoof) parts.push('Cool Roof');
  if (plan.naturalVentilation) parts.push('Ventilation');
  if (plan.industrialFans) parts.push('Fans');
  if (plan.targetedCoolingZones.length > 0) {
    parts.push(`Cooling(${plan.targetedCoolingZones.join('+')})`);
  }
  if (plan.hydrationRestPolicy) parts.push('Hydration');
  if (plan.shiftReschedule) parts.push('Early Shift');
  if (plan.taskShiftIroning) parts.push('Off-Peak Ironing');
  return parts.length > 0 ? parts.join(' + ') : 'Baseline (No Interventions)';
}

/**
 * Multi-objective optimizer:
 * 1. HARD CONSTRAINT: maxWorkingWbgtC <= safetyLimitWbgt (if any plan achieves it).
 * 2. Among safe plans, prefer plans meeting power, budget, and output targets.
 * 3. Minimize capital cost + energy demand penalty.
 * Returns Strategy A, Strategy B (optimal), and all evaluated candidates for Pareto analysis.
 */
export function runThermoshiftOptimizer(scenario: ScenarioParams): ComparisonResult {
  const strategyA = buildStrategyA(scenario);
  const candidates: OptimizerCandidate[] = [];

  let idx = 0;
  for (const reflectiveRoof of [false, true]) {
    for (const naturalVentilation of [false, true]) {
      for (const industrialFans of [false, true]) {
        for (const hydrationRestPolicy of [false, true]) {
          for (const shiftReschedule of [false, true]) {
            for (const taskShiftIroning of [false, true]) {
              for (const targetedCoolingZones of ZONE_SUBSETS) {
                const plan: InterventionPlan = {
                  reflectiveRoof,
                  naturalVentilation,
                  industrialFans,
                  targetedCoolingZones,
                  hydrationRestPolicy,
                  shiftReschedule,
                  taskShiftIroning,
                };
                const result = simulateFactory24h(scenario, plan);
                const energyPenalty = result.peakEnergyDemandKw * 6000;
                const score = result.capitalCostBdt + energyPenalty;

                candidates.push({
                  id: `cand-${idx++}`,
                  label: describePlanShort(plan),
                  plan,
                  result,
                  score,
                });
              }
            }
          }
        }
      }
    }
  }

  const safeCandidates = candidates.filter((c) => c.result.isSafe);
  const hasFeasibleSafePlan = safeCandidates.length > 0;

  let pool = hasFeasibleSafePlan ? safeCandidates : candidates;

  // Prefer plans meeting power + output + budget
  const fullyFeasible = pool.filter((c) => c.result.isFullyFeasible);
  if (fullyFeasible.length > 0) {
    pool = fullyFeasible;
  } else {
    // Fallback: prioritize power + output feasibility, then budget
    const powerAndOutput = pool.filter(
      (c) => c.result.isPowerFeasible && c.result.isOutputFeasible
    );
    if (powerAndOutput.length > 0) {
      pool = powerAndOutput;
    } else {
      const powerOnly = pool.filter((c) => c.result.isPowerFeasible);
      if (powerOnly.length > 0) pool = powerOnly;
    }
  }

  // Sort by least exposure (if unsafe), then lowest score (cost + energy penalty)
  const sorted = [...pool].sort((a, b) => {
    if (!hasFeasibleSafePlan) {
      if (a.result.exposureWorkerHours !== b.result.exposureWorkerHours) {
        return a.result.exposureWorkerHours - b.result.exposureWorkerHours;
      }
      if (a.result.maxWorkingWbgtC !== b.result.maxWorkingWbgtC) {
        return a.result.maxWorkingWbgtC - b.result.maxWorkingWbgtC;
      }
    }
    return a.score - b.score;
  });

  const strategyB = sorted[0];

  const explanation = buildPlainLanguageExplanation(scenario, strategyA, strategyB, hasFeasibleSafePlan);

  return {
    strategyA,
    strategyB,
    candidates,
    explanation,
    hasFeasibleSafePlan,
  };
}

function buildPlainLanguageExplanation(
  scenario: ScenarioParams,
  a: OptimizerCandidate,
  b: OptimizerCandidate,
  hasFeasibleSafePlan: boolean
): string {
  const savingsBdt = a.result.capitalCostBdt - b.result.capitalCostBdt;
  const powerSavedKw = Number((a.result.peakEnergyDemandKw - b.result.peakEnergyDemandKw).toFixed(1));

  if (!hasFeasibleSafePlan) {
    return `Extreme heat (${scenario.outdoorTempC}°C) exceeds the ${scenario.safetyLimitWbgt}°C WBGT safety limit for all combinations. THERMOSHIFT selects the lowest-exposure plan (${b.result.exposureWorkerHours} worker-hrs) within available power (${b.result.peakEnergyDemandKw} / ${b.result.availablePowerKw} kW).`;
  }

  const reasons: string[] = [];
  if (!a.result.isPowerFeasible && b.result.isPowerFeasible) {
    reasons.push(
      `Strategy A demands ${a.result.peakEnergyDemandKw} kW and trips the ${a.result.availablePowerKw} kW grid limit, whereas THERMOSHIFT stays at ${b.result.peakEnergyDemandKw} kW`
    );
  } else if (powerSavedKw > 0) {
    reasons.push(`cuts peak power demand by ${powerSavedKw} kW`);
  }

  if (savingsBdt > 0) {
    reasons.push(`saves ${(savingsBdt / 1_000_000).toFixed(2)}M BDT in capital cost`);
  }

  if (b.plan.taskShiftIroning || b.plan.shiftReschedule) {
    reasons.push(
      'shifts heat-intensive work away from the 14:00 solar peak instead of brute-forcing mechanical cooling'
    );
  }

  if (b.plan.reflectiveRoof || b.plan.industrialFans || b.plan.naturalVentilation) {
    reasons.push('combines passive roof/airflow upgrades with targeted zone cooling');
  }

  return `THERMOSHIFT keeps max WBGT at ${b.result.maxWorkingWbgtC}°C (≤ ${scenario.safetyLimitWbgt}°C limit) and hits ${b.result.dailyOutputUnits} units/day. It ${reasons.join(', ')}.`;
}
