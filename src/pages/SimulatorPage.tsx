import {
  AlertTriangle,
  ArrowRight,
  Bolt,
  CheckCircle2,
  Clock,
  Flame,
  RotateCcw,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { SCENARIO_PRESETS } from '../data/interventions';
import { FactoryTwin } from '../components/FactoryTwin';
import { HourlyChart } from '../components/HourlyChart';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { formatBdt, formatHour } from '../lib/format';
import { useThermoshiftStore } from '../store/useThermoshiftStore';

export function SimulatorPage() {
  const navigate = useNavigate();
  const {
    scenario,
    activePresetId,
    activePlan,
    simulation,
    updateScenario,
    applyPreset,
    toggleIntervention,
    toggleCoolingZone,
    resetPlan,
    applyStrategyB,
  } = useThermoshiftStore();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      {/* Top Preset Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">
            Factory Heat &amp; Operations Simulator
          </h1>
          <p className="text-xs sm:text-sm text-[#9AA7B8]">
            Adjust climate, grid power, and budget constraints — watch worker safety &amp; output
            respond in real time.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {SCENARIO_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                activePresetId === preset.id
                  ? 'bg-[#FF6B35]/20 border-[#FF6B35] text-[#FF6B35]'
                  : 'bg-[#131C2E] border-[#24314A] text-[#9AA7B8] hover:text-white'
              }`}
              title={preset.description}
            >
              {preset.name}
            </button>
          ))}
        </div>
      </div>

      {/* 3-Column Mission Control Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT: Controls */}
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-[#131C2E] border border-[#24314A] rounded-2xl p-4 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#9AA7B8]">
              Climate &amp; Grid Constraints
            </h2>

            <SliderControl
              label="Peak Outdoor Temp"
              value={scenario.outdoorTempC}
              min={28}
              max={45}
              step={1}
              unit="°C"
              onChange={(v) => updateScenario({ outdoorTempC: v })}
            />
            <SliderControl
              label="Afternoon Humidity"
              value={scenario.humidityPct}
              min={30}
              max={95}
              step={1}
              unit="%"
              onChange={(v) => updateScenario({ humidityPct: v })}
            />
            <SliderControl
              label="Inspect Hour"
              value={scenario.selectedHour}
              min={0}
              max={23}
              step={1}
              displayValue={formatHour(scenario.selectedHour)}
              onChange={(v) => updateScenario({ selectedHour: v })}
            />
            <SliderControl
              label="Electricity Availability"
              value={scenario.electricityPct}
              min={40}
              max={100}
              step={5}
              unit="%"
              onChange={(v) => updateScenario({ electricityPct: v })}
            />
            <SliderControl
              label="Capex Budget"
              value={scenario.budgetBdt}
              min={500_000}
              max={3_500_000}
              step={100_000}
              displayValue={formatBdt(scenario.budgetBdt)}
              onChange={(v) => updateScenario({ budgetBdt: v })}
            />
            <SliderControl
              label="Production Target"
              value={scenario.productionTarget}
              min={700}
              max={1100}
              step={20}
              unit=" u/d"
              onChange={(v) => updateScenario({ productionTarget: v })}
            />
          </div>

          {/* Manual Intervention Toggles */}
          <div className="bg-[#131C2E] border border-[#24314A] rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#9AA7B8]">
                Interventions
              </h2>
              <button
                type="button"
                onClick={resetPlan}
                className="inline-flex items-center gap-1 text-[11px] text-[#9AA7B8] hover:text-white"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            </div>

            {(
              [
                ['reflectiveRoof', 'Cool Roof Coating (৳320k)'],
                ['naturalVentilation', 'Cross-Ventilation (৳220k)'],
                ['industrialFans', 'HVLS Fans (৳240k)'],
                ['hydrationRestPolicy', 'Hydration & Rest (৳85k)'],
                ['shiftReschedule', 'Early Shift 06–14h (৳60k)'],
                ['taskShiftIroning', 'Off-Peak Ironing (৳95k)'],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center justify-between gap-2 text-xs text-[#F1F5F9] cursor-pointer py-1"
              >
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={activePlan[key]}
                  onChange={() => toggleIntervention(key)}
                  className="w-4 h-4 rounded border-[#24314A] bg-[#070B14] accent-[#22D3A6]"
                />
              </label>
            ))}

            <button
              type="button"
              onClick={applyStrategyB}
              className="w-full mt-2 py-2 px-3 rounded-lg bg-[#22D3A6]/15 border border-[#22D3A6]/40 text-[#22D3A6] text-xs font-semibold hover:bg-[#22D3A6]/25 transition-colors flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Apply Optimal Plan
            </button>
          </div>
        </div>

        {/* CENTER: Digital Twin + 24h Chart */}
        <div className="lg:col-span-6 space-y-5">
          <FactoryTwin
            hourState={simulation.selectedHourState}
            plan={activePlan}
            safetyLimitWbgt={scenario.safetyLimitWbgt}
            onToggleCoolingZone={toggleCoolingZone}
          />
          <HourlyChart
            hourly={simulation.hourly}
            selectedHour={scenario.selectedHour}
            safetyLimitWbgt={scenario.safetyLimitWbgt}
          />
        </div>

        {/* RIGHT: Live Metrics */}
        <div className="lg:col-span-3 space-y-3">
          <MetricCard
            icon={<Users className="w-4 h-4" />}
            label="Workers in High-Risk Zones"
            value={<AnimatedNumber value={simulation.workersInHighRiskAtSelectedHour} />}
            subtext={`At ${formatHour(scenario.selectedHour)} · ${simulation.exposureWorkerHours} worker-hrs/day`}
            status={simulation.workersInHighRiskAtSelectedHour === 0 ? 'safe' : 'danger'}
          />
          <MetricCard
            icon={<Flame className="w-4 h-4" />}
            label="Max Working WBGT"
            value={<AnimatedNumber value={simulation.maxWorkingWbgtC} decimals={1} suffix="°C" />}
            subtext={`Hard limit: ≤ ${scenario.safetyLimitWbgt}°C WBGT`}
            status={simulation.isSafe ? 'safe' : 'danger'}
          />
          <MetricCard
            icon={<Clock className="w-4 h-4" />}
            label="Heat Productivity Loss"
            value={<AnimatedNumber value={simulation.productivityLossPct} decimals={1} suffix="%" />}
            subtext="Smooth piecewise WBGT curve"
            status={
              simulation.productivityLossPct <= 5
                ? 'safe'
                : simulation.productivityLossPct <= 12
                ? 'caution'
                : 'danger'
            }
          />
          <MetricCard
            icon={<Bolt className="w-4 h-4" />}
            label="Peak Energy Demand"
            value={
              <span>
                <AnimatedNumber value={simulation.peakEnergyDemandKw} decimals={0} /> /{' '}
                {simulation.availablePowerKw} kW
              </span>
            }
            subtext={
              simulation.isPowerFeasible ? 'Within grid/generator cap' : 'EXCEEDS available power'
            }
            status={simulation.isPowerFeasible ? 'safe' : 'danger'}
          />
          <MetricCard
            icon={<Wallet className="w-4 h-4" />}
            label="Capital Cost"
            value={
              <AnimatedNumber
                value={simulation.capitalCostBdt}
                format={(v) => formatBdt(Math.round(v))}
              />
            }
            subtext={`Budget: ${formatBdt(scenario.budgetBdt)}`}
            status={simulation.isBudgetFeasible ? 'safe' : 'caution'}
          />
          <MetricCard
            icon={
              simulation.isOutputFeasible ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <AlertTriangle className="w-4 h-4" />
              )
            }
            label="Daily Output vs Target"
            value={
              <span>
                <AnimatedNumber value={simulation.dailyOutputUnits} /> / {scenario.productionTarget}
              </span>
            }
            subtext="units / day (bottleneck stage)"
            status={simulation.isOutputFeasible ? 'safe' : 'danger'}
          />

          <button
            type="button"
            onClick={() => navigate('/compare')}
            className="w-full py-3 px-4 rounded-xl bg-[#FF6B35] hover:bg-[#ff7f50] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#FF6B35]/25 transition-all"
          >
            Run THERMOSHIFT Optimizer
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

interface SliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  displayValue?: string;
  onChange: (value: number) => void;
}

function SliderControl({
  label,
  value,
  min,
  max,
  step,
  unit = '',
  displayValue,
  onChange,
}: SliderControlProps) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="text-[#9AA7B8]">{label}</span>
        <span className="font-mono font-semibold text-white">
          {displayValue ?? `${value}${unit}`}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label}
        className="w-full h-1.5 rounded-lg bg-[#070B14] cursor-pointer"
      />
    </div>
  );
}

interface MetricCardProps {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  subtext: string;
  status: 'safe' | 'caution' | 'danger';
}

function MetricCard({ icon, label, value, subtext, status }: MetricCardProps) {
  const accent =
    status === 'safe' ? '#22D3A6' : status === 'caution' ? '#FBBF24' : '#EF4444';
  return (
    <div className="bg-[#131C2E] border border-[#24314A] rounded-xl p-3.5">
      <div className="flex items-center justify-between text-xs text-[#9AA7B8] mb-1">
        <span>{label}</span>
        <span style={{ color: accent }}>{icon}</span>
      </div>
      <div className="text-xl font-bold font-mono" style={{ color: accent }}>
        {value}
      </div>
      <div className="text-[11px] text-[#9AA7B8] mt-0.5">{subtext}</div>
    </div>
  );
}
