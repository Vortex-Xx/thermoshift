export type ZoneId = 'sewing' | 'cutting' | 'ironing';

export type RiskLevel = 'safe' | 'caution' | 'danger';

export interface ZoneConfig {
  id: ZoneId;
  name: string;
  shortName: string;
  workers: number;
  machines: number;
  /** Internal heat gain from machines & metabolic density (°C) */
  machineHeatGainC: number;
  /** Multiplier on solar roof radiant gain */
  radiantFactor: number;
  /** Base electrical load during active hours (kW) */
  basePowerKw: number;
  /** Baseline daily production capacity at 100% productivity (units/day) */
  baseDailyOutput: number;
  /** Humidity added by process (e.g., steam ironing) (%) */
  processRhOffset: number;
}

export interface ScenarioParams {
  /** Peak afternoon outdoor dry-bulb temperature (°C), 28–45 */
  outdoorTempC: number;
  /** Afternoon outdoor relative humidity (%), 30–95 */
  humidityPct: number;
  /** Currently inspected hour of day, 0–23 */
  selectedHour: number;
  /** Grid electricity availability (% of 120 kW max grid capacity), 40–100 */
  electricityPct: number;
  /** Available capital budget (BDT) */
  budgetBdt: number;
  /** Required daily factory output (units/day) */
  productionTarget: number;
  /** Hard WBGT safety limit for sustained moderate work (°C), default 28 */
  safetyLimitWbgt: number;
}

export interface InterventionPlan {
  reflectiveRoof: boolean;
  naturalVentilation: boolean;
  industrialFans: boolean;
  /** Zones with targeted mechanical/evaporative cooling installed */
  targetedCoolingZones: ZoneId[];
  hydrationRestPolicy: boolean;
  /** Shift factory hours earlier (06:00–14:00 instead of 08:00–16:00) */
  shiftReschedule: boolean;
  /** Move heat-intensive Ironing & Finishing to cooler morning/evening hours */
  taskShiftIroning: boolean;
}

export interface HourlyZoneState {
  hour: number;
  isWorking: boolean;
  dryBulbC: number;
  rhPct: number;
  tnwbC: number;
  tgC: number;
  wbgtC: number;
  risk: RiskLevel;
  productivityMultiplier: number;
  powerKw: number;
}

export interface HourlyFactoryState {
  hour: number;
  outdoorTempC: number;
  outdoorRhPct: number;
  maxZoneWbgtC: number;
  totalPowerKw: number;
  zones: Record<ZoneId, HourlyZoneState>;
}

export interface SimulationResult {
  hourly: HourlyFactoryState[];
  selectedHourState: HourlyFactoryState;
  /** Max WBGT across all zones during active working hours */
  maxWorkingWbgtC: number;
  /** Total worker-hours spent above safetyLimitWbgt */
  exposureWorkerHours: number;
  /** Number of workers currently in danger (WBGT > limit) at selectedHour */
  workersInHighRiskAtSelectedHour: number;
  /** Average productivity loss (%) across working hours */
  productivityLossPct: number;
  /** Projected daily factory output (units/day) */
  dailyOutputUnits: number;
  /** Peak electrical demand during working hours (kW) */
  peakEnergyDemandKw: number;
  /** Available electrical power based on scenario.electricityPct (kW) */
  availablePowerKw: number;
  /** Total capital cost of the plan (BDT) */
  capitalCostBdt: number;
  /** Whether hard safety constraint is met at every working hour */
  isSafe: boolean;
  /** Whether energy demand <= available power */
  isPowerFeasible: boolean;
  /** Whether dailyOutputUnits >= productionTarget */
  isOutputFeasible: boolean;
  /** Whether capitalCostBdt <= budgetBdt */
  isBudgetFeasible: boolean;
  /** Overall feasibility: safe + power + output + budget */
  isFullyFeasible: boolean;
}

export interface OptimizerCandidate {
  id: string;
  label: string;
  plan: InterventionPlan;
  result: SimulationResult;
  score: number;
}

export interface ComparisonResult {
  strategyA: OptimizerCandidate;
  strategyB: OptimizerCandidate;
  candidates: OptimizerCandidate[];
  explanation: string;
  hasFeasibleSafePlan: boolean;
}

export interface ScenarioPreset {
  id: string;
  name: string;
  description: string;
  params: Partial<ScenarioParams>;
}
