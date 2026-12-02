import type { InterventionPlan, ScenarioPreset, ZoneConfig, ZoneId } from '../engine/types';

/**
 * DEMONSTRATION ASSUMPTIONS — REPLACE WITH CALIBRATED FACTORY AUDIT DATA.
 * All thermal coefficients, equipment loads, and costs represent an illustrative
 * mid-sized Dhaka-region RMG (Ready-Made Garment) facility (~240 workers).
 */

export const MAX_GRID_CAPACITY_KW = 120;

export const ZONES: Record<ZoneId, ZoneConfig> = {
  sewing: {
    id: 'sewing',
    name: 'Sewing Floor',
    shortName: 'Sewing',
    workers: 140,
    machines: 48,
    machineHeatGainC: 2.6,
    radiantFactor: 1.0,
    basePowerKw: 22,
    baseDailyOutput: 1100,
    processRhOffset: 2,
  },
  cutting: {
    id: 'cutting',
    name: 'Cutting Section',
    shortName: 'Cutting',
    workers: 45,
    machines: 18,
    machineHeatGainC: 1.5,
    radiantFactor: 0.85,
    basePowerKw: 12,
    baseDailyOutput: 1200,
    processRhOffset: 0,
  },
  ironing: {
    id: 'ironing',
    name: 'Ironing & Finishing',
    shortName: 'Ironing',
    workers: 55,
    machines: 30,
    machineHeatGainC: 4.4,
    radiantFactor: 1.15,
    basePowerKw: 18,
    baseDailyOutput: 1050,
    processRhOffset: 7,
  },
};

export const ZONE_ORDER: ZoneId[] = ['sewing', 'cutting', 'ironing'];

export interface InterventionMeta {
  key: keyof Omit<InterventionPlan, 'targetedCoolingZones'> | 'targetedCooling';
  name: string;
  category: 'building' | 'cooling' | 'operational';
  costBdt: number;
  powerKw: number;
  summary: string;
}

/**
 * Editable intervention catalog & coefficients (illustrative assumptions).
 */
export const INTERVENTION_COEFFICIENTS = {
  reflectiveRoof: {
    name: 'Reflective & Insulated Roof Coating',
    category: 'building' as const,
    costBdt: 320_000,
    powerKw: 0,
    /** Reduces solar roof radiant gain by 65% */
    radiantReductionFactor: 0.65,
    /** Indoor dry-bulb reduction (°C) */
    dryBulbDeltaC: -2.0,
    summary: 'High-albedo cool-roof membrane + radiant barrier cuts midday roof heat gain by 65% with zero power draw.',
  },
  naturalVentilation: {
    name: 'Cross-Ventilation Louvers & Ridge Vents',
    category: 'building' as const,
    costBdt: 220_000,
    powerKw: 2,
    dryBulbDeltaC: -2.2,
    rhDeltaPct: -4,
    summary: 'Passive ridge exhaust and motorized louvers flush trapped hot air and steam.',
  },
  industrialFans: {
    name: 'HVLS & High-Velocity Circulation Fans',
    category: 'building' as const,
    costBdt: 240_000,
    powerKw: 8,
    /** Increases convective/evaporative heat loss, lowering effective Tnwb */
    airVelocityCoolingC: 2.4,
    dryBulbDeltaC: -1.0,
    summary: 'High-volume low-speed fans boost airflow across workstations, lowering wet-bulb strain.',
  },
  targetedCoolingPerZone: {
    name: 'Targeted Spot-Cooling & Dehumidification Unit',
    category: 'cooling' as const,
    costBdt: {
      sewing: 580_000,
      cutting: 420_000,
      ironing: 520_000,
    } satisfies Record<ZoneId, number>,
    powerKw: {
      sewing: 26,
      cutting: 18,
      ironing: 24,
    } satisfies Record<ZoneId, number>,
    dryBulbDeltaC: -6.2,
    rhDeltaPct: -4,
    radiantReductionFactor: 0.25,
    summary: 'Spot-cools only the selected zone instead of conditioning the entire warehouse volume.',
  },
  conventionalFullFactoryPremiumBdt: 1_430_000,
  hydrationRestPolicy: {
    name: 'Active Hydration & Shaded Micro-Rest Protocol',
    category: 'operational' as const,
    costBdt: 85_000,
    powerKw: 1,
    /** Raises effective physiological WBGT tolerance & stabilizes output */
    wbgtToleranceBonusC: 0.8,
    outputPenaltyPct: 0.02,
    summary: 'Chilled electrolyte stations (250ml / 20 min) + 5-min/hr shaded recovery breaks.',
  },
  shiftReschedule: {
    name: 'Early-Shift Rescheduling (06:00–14:00)',
    category: 'operational' as const,
    costBdt: 60_000,
    powerKw: 0,
    summary: 'Moves core 8-hour shift away from 14:00–17:00 peak outdoor heat.',
  },
  taskShiftIroning: {
    name: 'Off-Peak Ironing Shift (16:00–24:00)',
    category: 'operational' as const,
    costBdt: 95_000,
    powerKw: 0,
    summary: 'Schedules high-heat steam ironing to cooler evening hours, flattening both WBGT and peak kW demand.',
  },
} as const;

export const EMPTY_PLAN: InterventionPlan = {
  reflectiveRoof: false,
  naturalVentilation: false,
  industrialFans: false,
  targetedCoolingZones: [],
  hydrationRestPolicy: false,
  shiftReschedule: false,
  taskShiftIroning: false,
};

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'dhaka-heatwave',
    name: 'Dhaka Heat Wave',
    description: '40°C peak outdoor heat, 54% afternoon humidity, 80% grid power, 1.8M BDT capex budget.',
    params: {
      outdoorTempC: 40,
      humidityPct: 54,
      selectedHour: 14,
      electricityPct: 80,
      budgetBdt: 1_800_000,
      productionTarget: 960,
      safetyLimitWbgt: 28,
    },
  },
  {
    id: 'load-shedding',
    name: 'Load-Shedding Day',
    description: '38°C heat with 65% grid power availability (78 kW generator cap) & 1.5M BDT budget.',
    params: {
      outdoorTempC: 38,
      humidityPct: 56,
      selectedHour: 14,
      electricityPct: 65,
      budgetBdt: 1_500_000,
      productionTarget: 920,
      safetyLimitWbgt: 28,
    },
  },
  {
    id: 'mild-day',
    name: 'Mild Day',
    description: '31°C outdoor peak, 55% humidity, full grid power.',
    params: {
      outdoorTempC: 31,
      humidityPct: 55,
      selectedHour: 14,
      electricityPct: 100,
      budgetBdt: 1_800_000,
      productionTarget: 1000,
      safetyLimitWbgt: 28,
    },
  },
];
