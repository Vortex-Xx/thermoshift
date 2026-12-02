import {
  INTERVENTION_COEFFICIENTS,
  MAX_GRID_CAPACITY_KW,
  ZONE_ORDER,
  ZONES,
} from '../data/interventions';
import type {
  HourlyFactoryState,
  HourlyZoneState,
  InterventionPlan,
  RiskLevel,
  ScenarioParams,
  SimulationResult,
  ZoneId,
} from './types';

/**
 * Stull (2011) wet-bulb temperature approximation (°C) from dry-bulb T (°C) and RH (%).
 * Valid for standard sea-level pressure; monotonic in both T and RH over operational range.
 */
export function calcStullWetBulb(tempC: number, rhPercent: number): number {
  const rh = Math.max(5, Math.min(100, rhPercent));
  return (
    tempC * Math.atan(0.151977 * Math.sqrt(rh + 8.313659)) +
    Math.atan(tempC + rh) -
    Math.atan(rh - 1.676331) +
    0.00391838 * Math.pow(rh, 1.5) * Math.atan(0.023101 * rh) -
    4.686035
  );
}

/**
 * Indoor WBGT = 0.7 * Tnwb + 0.3 * Tg.
 */
export function calcIndoorWBGT(tnwbC: number, tgC: number): number {
  return 0.7 * tnwbC + 0.3 * tgC;
}

/**
 * Diurnal outdoor temperature curve (°C) peaking at 14:00 and cooling at 05:00.
 */
export function getDiurnalOutdoorTemp(peakTempC: number, hour: number): number {
  const diurnalRange = 7.5;
  // Cosine wave peaking at hour 14
  const phase = ((hour - 14) / 24) * 2 * Math.PI;
  const normalized = (Math.cos(phase) + 1) / 2; // 1 at 14:00, 0 at 02:00
  return peakTempC - diurnalRange * (1 - normalized);
}

/**
 * Diurnal outdoor relative humidity (%) — higher at night, lower at midday peak.
 */
export function getDiurnalOutdoorRh(afternoonRhPct: number, hour: number): number {
  const phase = ((hour - 14) / 24) * 2 * Math.PI;
  const swing = 14 * (1 - (Math.cos(phase) + 1) / 2);
  return Math.max(25, Math.min(96, afternoonRhPct + swing));
}

/**
 * Solar roof radiant gain (°C) peaking around 13:00–14:00, zero at night.
 */
export function getSolarRoofRadiantGain(hour: number): number {
  if (hour < 7 || hour > 18) return 0;
  const solarPhase = ((hour - 7) / 11) * Math.PI;
  return 4.2 * Math.sin(solarPhase);
}

/**
 * Determines whether a given zone is actively working at `hour` under the plan.
 * Standard shift: 08:00–16:00 (8 hours).
 * Early shift: 06:00–14:00 (8 hours).
 * Ironing task shift: 06:00–10:00 & 17:00–21:00 (8 hours, avoiding midday peak).
 */
export function isZoneWorkingAtHour(
  zoneId: ZoneId,
  hour: number,
  plan: InterventionPlan
): boolean {
  if (zoneId === 'ironing' && plan.taskShiftIroning) {
    // Evening shift (16:00–24:00): avoids midday solar peak AND avoids overlapping kW with Sewing/Cutting
    return hour >= 16 && hour < 24;
  }
  if (plan.shiftReschedule) {
    return hour >= 6 && hour < 14;
  }
  return hour >= 8 && hour < 16;
}

/**
 * Smooth piecewise productivity multiplier based on WBGT excess over threshold.
 * Below threshold: 1.0. Falls smoothly as heat stress rises.
 */
export function calcProductivityMultiplier(
  wbgtC: number,
  thresholdC: number,
  hydrationActive: boolean
): number {
  const effectiveThreshold =
    thresholdC + (hydrationActive ? INTERVENTION_COEFFICIENTS.hydrationRestPolicy.wbgtToleranceBonusC : 0);
  const excess = wbgtC - effectiveThreshold;
  let multiplier = 1.0;
  if (excess > 0) {
    // Smooth curve: ~4% loss per °C initially, steeper above +2°C
    multiplier = Math.max(0.35, 1 - 0.045 * excess - 0.015 * Math.pow(excess, 2));
  }
  if (hydrationActive) {
    multiplier *= 1 - INTERVENTION_COEFFICIENTS.hydrationRestPolicy.outputPenaltyPct;
  }
  return multiplier;
}

export function classifyRisk(wbgtC: number, safetyLimitWbgt: number): RiskLevel {
  if (wbgtC > safetyLimitWbgt) return 'danger';
  if (wbgtC >= safetyLimitWbgt - 1.5) return 'caution';
  return 'safe';
}

export function calcPlanCapitalCost(plan: InterventionPlan): number {
  let cost = 0;
  if (plan.reflectiveRoof) cost += INTERVENTION_COEFFICIENTS.reflectiveRoof.costBdt;
  if (plan.naturalVentilation) cost += INTERVENTION_COEFFICIENTS.naturalVentilation.costBdt;
  if (plan.industrialFans) cost += INTERVENTION_COEFFICIENTS.industrialFans.costBdt;
  if (plan.hydrationRestPolicy) cost += INTERVENTION_COEFFICIENTS.hydrationRestPolicy.costBdt;
  if (plan.shiftReschedule) cost += INTERVENTION_COEFFICIENTS.shiftReschedule.costBdt;
  if (plan.taskShiftIroning) cost += INTERVENTION_COEFFICIENTS.taskShiftIroning.costBdt;
  for (const z of plan.targetedCoolingZones) {
    cost += INTERVENTION_COEFFICIENTS.targetedCoolingPerZone.costBdt[z];
  }
  return cost;
}

/**
 * Runs a deterministic 24-hour thermal, WBGT, energy, and productivity simulation.
 */
export function simulateFactory24h(
  scenario: ScenarioParams,
  plan: InterventionPlan
): SimulationResult {
  const availablePowerKw = (scenario.electricityPct / 100) * MAX_GRID_CAPACITY_KW;
  const capitalCostBdt = calcPlanCapitalCost(plan);

  const hourly: HourlyFactoryState[] = [];
  let maxWorkingWbgtC = -Infinity;
  let exposureWorkerHours = 0;
  let peakEnergyDemandKw = 0;

  const zoneOutputAccum: Record<ZoneId, number> = {
    sewing: 0,
    cutting: 0,
    ironing: 0,
  };
  const zoneWorkHours: Record<ZoneId, number> = {
    sewing: 0,
    cutting: 0,
    ironing: 0,
  };
  let productivitySum = 0;
  let productivityCount = 0;

  for (let hour = 0; hour < 24; hour++) {
    const outdoorTempC = getDiurnalOutdoorTemp(scenario.outdoorTempC, hour);
    const outdoorRhPct = getDiurnalOutdoorRh(scenario.humidityPct, hour);
    const solarGainBase = getSolarRoofRadiantGain(hour);

    const zones = {} as Record<ZoneId, HourlyZoneState>;
    let hourMaxWbgt = -Infinity;
    let hourPowerKw = 0;

    // Shared building power when any zone is working
    const anyZoneWorking = ZONE_ORDER.some((z) => isZoneWorkingAtHour(z, hour, plan));
    if (anyZoneWorking) {
      if (plan.naturalVentilation) hourPowerKw += INTERVENTION_COEFFICIENTS.naturalVentilation.powerKw;
      if (plan.industrialFans) hourPowerKw += INTERVENTION_COEFFICIENTS.industrialFans.powerKw;
      if (plan.hydrationRestPolicy) hourPowerKw += INTERVENTION_COEFFICIENTS.hydrationRestPolicy.powerKw;
    }

    for (const zoneId of ZONE_ORDER) {
      const cfg = ZONES[zoneId];
      const isWorking = isZoneWorkingAtHour(zoneId, hour, plan);
      const hasCooling = plan.targetedCoolingZones.includes(zoneId);

      // Machine heat only applies when zone is actively operating
      const machineGain = isWorking ? cfg.machineHeatGainC : cfg.machineHeatGainC * 0.15;
      let radiantGain = solarGainBase * cfg.radiantFactor;

      if (plan.reflectiveRoof) {
        radiantGain *= 1 - INTERVENTION_COEFFICIENTS.reflectiveRoof.radiantReductionFactor;
      }
      if (hasCooling && isWorking) {
        radiantGain *= 1 - INTERVENTION_COEFFICIENTS.targetedCoolingPerZone.radiantReductionFactor;
      }

      let dryBulbC = outdoorTempC + machineGain + radiantGain * 0.55;
      let rhPct = outdoorRhPct + (isWorking ? cfg.processRhOffset : 0);

      if (plan.reflectiveRoof) {
        dryBulbC += INTERVENTION_COEFFICIENTS.reflectiveRoof.dryBulbDeltaC;
      }
      if (plan.naturalVentilation) {
        dryBulbC += INTERVENTION_COEFFICIENTS.naturalVentilation.dryBulbDeltaC;
        rhPct += INTERVENTION_COEFFICIENTS.naturalVentilation.rhDeltaPct;
      }
      if (plan.industrialFans) {
        dryBulbC += INTERVENTION_COEFFICIENTS.industrialFans.dryBulbDeltaC;
      }
      if (hasCooling && isWorking) {
        dryBulbC += INTERVENTION_COEFFICIENTS.targetedCoolingPerZone.dryBulbDeltaC;
        rhPct += INTERVENTION_COEFFICIENTS.targetedCoolingPerZone.rhDeltaPct;
      }

      rhPct = Math.max(25, Math.min(98, rhPct));

      // Natural wet-bulb (Stull 2011) + fan airflow cooling effect
      const rawTw = calcStullWetBulb(dryBulbC, rhPct);
      const fanCooling = plan.industrialFans ? INTERVENTION_COEFFICIENTS.industrialFans.airVelocityCoolingC : 0;
      const tnwbC = rawTw - fanCooling * 0.65;

      // Globe temperature = dry-bulb + remaining radiant term
      const tgC = dryBulbC + radiantGain * 0.45;

      // Indoor WBGT
      const wbgtC = calcIndoorWBGT(tnwbC, tgC);
      const effectiveLimit =
        scenario.safetyLimitWbgt +
        (plan.hydrationRestPolicy ? INTERVENTION_COEFFICIENTS.hydrationRestPolicy.wbgtToleranceBonusC : 0);

      // Display risk against configured safetyLimitWbgt (hydration reduces physiological strain)
      const adjustedWbgtForRisk =
        wbgtC - (plan.hydrationRestPolicy ? INTERVENTION_COEFFICIENTS.hydrationRestPolicy.wbgtToleranceBonusC * 0.6 : 0);
      const risk = classifyRisk(adjustedWbgtForRisk, scenario.safetyLimitWbgt);

      const productivityMultiplier = isWorking
        ? calcProductivityMultiplier(wbgtC, scenario.safetyLimitWbgt - 0.5, plan.hydrationRestPolicy)
        : 0;

      let zonePowerKw = isWorking ? cfg.basePowerKw : cfg.basePowerKw * 0.08;
      if (hasCooling && isWorking) {
        zonePowerKw += INTERVENTION_COEFFICIENTS.targetedCoolingPerZone.powerKw[zoneId];
      }

      hourPowerKw += zonePowerKw;
      hourMaxWbgt = Math.max(hourMaxWbgt, adjustedWbgtForRisk);

      if (isWorking) {
        if (adjustedWbgtForRisk > maxWorkingWbgtC) {
          maxWorkingWbgtC = adjustedWbgtForRisk;
        }
        if (adjustedWbgtForRisk > scenario.safetyLimitWbgt) {
          exposureWorkerHours += cfg.workers;
        }
        // Keep track of effective limit for clarity
        void effectiveLimit;
        zoneOutputAccum[zoneId] += productivityMultiplier;
        zoneWorkHours[zoneId] += 1;
        productivitySum += productivityMultiplier;
        productivityCount += 1;
      }

      zones[zoneId] = {
        hour,
        isWorking,
        dryBulbC: Number(dryBulbC.toFixed(1)),
        rhPct: Number(rhPct.toFixed(0)),
        tnwbC: Number(tnwbC.toFixed(1)),
        tgC: Number(tgC.toFixed(1)),
        wbgtC: Number(adjustedWbgtForRisk.toFixed(1)),
        risk,
        productivityMultiplier: Number(productivityMultiplier.toFixed(3)),
        powerKw: Number(zonePowerKw.toFixed(1)),
      };
    }

    if (anyZoneWorking && hourPowerKw > peakEnergyDemandKw) {
      peakEnergyDemandKw = hourPowerKw;
    }

    hourly.push({
      hour,
      outdoorTempC: Number(outdoorTempC.toFixed(1)),
      outdoorRhPct: Number(outdoorRhPct.toFixed(0)),
      maxZoneWbgtC: Number(hourMaxWbgt.toFixed(1)),
      totalPowerKw: Number(hourPowerKw.toFixed(1)),
      zones,
    });
  }

  // Factory output is bottlenecked by the lowest-outputting production stage (with small buffer)
  const zoneOutputs = ZONE_ORDER.map((z) => {
    const avgMult = zoneWorkHours[z] > 0 ? zoneOutputAccum[z] / zoneWorkHours[z] : 0;
    return ZONES[z].baseDailyOutput * avgMult;
  });
  const dailyOutputUnits = Math.round(Math.min(...zoneOutputs));

  const avgProductivity = productivityCount > 0 ? productivitySum / productivityCount : 1;
  const productivityLossPct = Number(((1 - avgProductivity) * 100).toFixed(1));

  const selectedHourState = hourly[Math.max(0, Math.min(23, scenario.selectedHour))];
  const workersInHighRiskAtSelectedHour = ZONE_ORDER.reduce((sum, z) => {
    const zs = selectedHourState.zones[z];
    return zs.risk === 'danger' ? sum + ZONES[z].workers : sum;
  }, 0);

  const isSafe = maxWorkingWbgtC <= scenario.safetyLimitWbgt;
  const isPowerFeasible = peakEnergyDemandKw <= availablePowerKw + 0.01;
  const isOutputFeasible = dailyOutputUnits >= scenario.productionTarget;
  const isBudgetFeasible = capitalCostBdt <= scenario.budgetBdt;

  return {
    hourly,
    selectedHourState,
    maxWorkingWbgtC: Number(maxWorkingWbgtC.toFixed(1)),
    exposureWorkerHours,
    workersInHighRiskAtSelectedHour,
    productivityLossPct,
    dailyOutputUnits,
    peakEnergyDemandKw: Number(peakEnergyDemandKw.toFixed(1)),
    availablePowerKw: Number(availablePowerKw.toFixed(1)),
    capitalCostBdt,
    isSafe,
    isPowerFeasible,
    isOutputFeasible,
    isBudgetFeasible,
    isFullyFeasible: isSafe && isPowerFeasible && isOutputFeasible && isBudgetFeasible,
  };
}
