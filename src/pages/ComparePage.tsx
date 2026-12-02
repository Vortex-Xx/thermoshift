import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Loader2,
  Play,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { AnimatedNumber } from '../components/AnimatedNumber';
import type { OptimizerCandidate } from '../engine/types';
import { formatBdt } from '../lib/format';
import { useThermoshiftStore } from '../store/useThermoshiftStore';

export function ComparePage() {
  const navigate = useNavigate();
  const { scenario, comparison, isOptimizing, runOptimizerAsync, applyStrategyB } =
    useThermoshiftStore();

  const { strategyA, strategyB, candidates, explanation } = comparison;

  // Sample up to 160 representative candidates + A & B for crisp scatter rendering
  const scatterData = candidates
    .filter((_, idx) => idx % 3 === 0)
    .map((c) => ({
      x: Number((c.result.capitalCostBdt / 1_000_000).toFixed(2)),
      y: c.result.exposureWorkerHours,
      label: c.label,
      power: c.result.peakEnergyDemandKw,
    }));

  const strategyAPoint = [
    {
      x: Number((strategyA.result.capitalCostBdt / 1_000_000).toFixed(2)),
      y: strategyA.result.exposureWorkerHours,
      label: strategyA.label,
      power: strategyA.result.peakEnergyDemandKw,
    },
  ];

  const strategyBPoint = [
    {
      x: Number((strategyB.result.capitalCostBdt / 1_000_000).toFixed(2)),
      y: strategyB.result.exposureWorkerHours,
      label: strategyB.label,
      power: strategyB.result.peakEnergyDemandKw,
    },
  ];

  const maxCost = Math.max(
    strategyA.result.capitalCostBdt,
    strategyB.result.capitalCostBdt,
    scenario.budgetBdt,
    1
  );
  const maxPower = Math.max(
    strategyA.result.peakEnergyDemandKw,
    strategyB.result.peakEnergyDemandKw,
    strategyA.result.availablePowerKw,
    1
  );
  const maxExposure = Math.max(
    strategyA.result.exposureWorkerHours,
    strategyB.result.exposureWorkerHours,
    100
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">
            Multi-Objective Optimizer &amp; Strategy Comparison
          </h1>
          <p className="text-xs sm:text-sm text-[#9AA7B8]">
            Scenario: {scenario.outdoorTempC}°C peak · {scenario.humidityPct}% RH ·{' '}
            {scenario.electricityPct}% power ({strategyB.result.availablePowerKw} kW cap) · Budget{' '}
            {formatBdt(scenario.budgetBdt)}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => runOptimizerAsync()}
            disabled={isOptimizing}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF6B35] hover:bg-[#ff7f50] disabled:opacity-60 text-white text-sm font-semibold shadow-lg shadow-[#FF6B35]/20 transition-all"
          >
            {isOptimizing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Optimizing...
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                Run THERMOSHIFT
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              applyStrategyB();
              navigate('/report');
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#22D3A6]/15 border border-[#22D3A6]/40 text-[#22D3A6] hover:bg-[#22D3A6]/25 text-sm font-semibold transition-colors"
          >
            Action Plan
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Plain-language decision banner */}
      <div className="bg-[#131C2E] border border-[#22D3A6]/40 rounded-2xl p-4 sm:p-5 flex items-start gap-3.5">
        <div className="w-9 h-9 rounded-xl bg-[#22D3A6]/15 text-[#22D3A6] flex items-center justify-center shrink-0 mt-0.5">
          <Sparkles className="w-5 h-5" />
        </div>
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[#22D3A6] mb-1">
            Why Strategy B Wins
          </div>
          <p className="text-sm text-[#F1F5F9] leading-relaxed">{explanation}</p>
        </div>
      </div>

      {/* Side-by-side Strategy A vs Strategy B */}
      {isOptimizing ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="h-80 rounded-2xl bg-[#131C2E] border border-[#24314A] animate-pulse p-6"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <StrategyCard
            candidate={strategyA}
            isWinner={false}
            budgetBdt={scenario.budgetBdt}
            targetUnits={scenario.productionTarget}
            safetyLimitWbgt={scenario.safetyLimitWbgt}
            maxCost={maxCost}
            maxPower={maxPower}
            maxExposure={maxExposure}
          />
          <StrategyCard
            candidate={strategyB}
            isWinner={true}
            budgetBdt={scenario.budgetBdt}
            targetUnits={scenario.productionTarget}
            safetyLimitWbgt={scenario.safetyLimitWbgt}
            maxCost={maxCost}
            maxPower={maxPower}
            maxExposure={maxExposure}
            onApply={() => {
              applyStrategyB();
              navigate('/simulate');
            }}
          />
        </div>
      )}

      {/* Pareto Scatter: Cost vs Worker Exposure */}
      <div className="bg-[#131C2E] border border-[#24314A] rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-white uppercase tracking-wide">
              Pareto Trade-Off Space ({candidates.length} Evaluated Plans)
            </h2>
            <p className="text-xs text-[#9AA7B8]">
              Capital Cost (Million BDT) vs. Worker Exposure Hours above {scenario.safetyLimitWbgt}
              °C WBGT — bottom-left is ideal.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5 text-[#9AA7B8]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#475569]" /> Candidate Plans
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#EF4444]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444]" /> Strategy A
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#22D3A6]">
              <span className="w-3 h-3 rounded-full bg-[#22D3A6]" /> Strategy B (Chosen)
            </span>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 10, right: 20, bottom: 16, left: 0 }}>
              <CartesianGrid stroke="#24314A" strokeDasharray="3 3" />
              <XAxis
                type="number"
                dataKey="x"
                name="Capital Cost"
                unit="M ৳"
                stroke="#9AA7B8"
                fontSize={11}
              />
              <YAxis
                type="number"
                dataKey="y"
                name="Exposure"
                unit=" wh"
                stroke="#9AA7B8"
                fontSize={11}
              />
              <ZAxis range={[45, 180]} />
              <Tooltip
                cursor={{ strokeDasharray: '3 3', stroke: '#9AA7B8' }}
                contentStyle={{
                  backgroundColor: '#0D1424',
                  borderColor: '#24314A',
                  borderRadius: '0.75rem',
                  fontSize: '12px',
                  color: '#F1F5F9',
                }}
              />
              <Scatter name="Candidate Plans" data={scatterData} fill="#475569" fillOpacity={0.55} />
              <Scatter name="Strategy A" data={strategyAPoint} fill="#EF4444" />
              <Scatter name="Strategy B (THERMOSHIFT)" data={strategyBPoint} fill="#22D3A6" />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

interface StrategyCardProps {
  candidate: OptimizerCandidate;
  isWinner: boolean;
  budgetBdt: number;
  targetUnits: number;
  safetyLimitWbgt: number;
  maxCost: number;
  maxPower: number;
  maxExposure: number;
  onApply?: () => void;
}

function StrategyCard({
  candidate,
  isWinner,
  budgetBdt,
  targetUnits,
  safetyLimitWbgt,
  maxCost,
  maxPower,
  maxExposure,
  onApply,
}: StrategyCardProps) {
  const { result, label } = candidate;

  return (
    <div
      className={`rounded-2xl border p-5 bg-[#131C2E] flex flex-col justify-between ${
        isWinner ? 'border-[#22D3A6]/60 shadow-lg shadow-[#22D3A6]/10' : 'border-[#24314A]'
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-2 mb-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#9AA7B8]">
              {isWinner ? 'Strategy B · THERMOSHIFT Plan' : 'Strategy A · Conventional Baseline'}
            </div>
            <h3 className="text-base font-bold text-white mt-0.5">{label}</h3>
          </div>
          {isWinner ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#22D3A6]/15 text-[#22D3A6] border border-[#22D3A6]/40 shrink-0">
              <Award className="w-3.5 h-3.5" /> WINNER
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#070B14] text-[#9AA7B8] border border-[#24314A] shrink-0">
              Baseline
            </span>
          )}
        </div>

        {/* Animated Bars */}
        <div className="space-y-3.5">
          <BarRow
            label="Capital Cost"
            valueText={formatBdt(result.capitalCostBdt)}
            subText={`Budget: ${formatBdt(budgetBdt)}`}
            pct={(result.capitalCostBdt / maxCost) * 100}
            color={result.isBudgetFeasible ? '#22D3A6' : '#EF4444'}
          />
          <BarRow
            label="Peak Operating Energy"
            valueText={`${result.peakEnergyDemandKw} kW`}
            subText={`Cap: ${result.availablePowerKw} kW`}
            pct={(result.peakEnergyDemandKw / maxPower) * 100}
            color={result.isPowerFeasible ? '#22D3A6' : '#EF4444'}
          />
          <BarRow
            label={`Exposure > ${safetyLimitWbgt}°C WBGT`}
            valueText={`${result.exposureWorkerHours} worker-hrs`}
            subText={`Max WBGT: ${result.maxWorkingWbgtC}°C`}
            pct={(result.exposureWorkerHours / maxExposure) * 100}
            color={result.isSafe ? '#22D3A6' : '#EF4444'}
          />
        </div>

        {/* Constraint Pills */}
        <div className="mt-5 grid grid-cols-2 gap-2 text-xs">
          <StatusPill ok={result.isSafe} label="Safety Limit" />
          <StatusPill ok={result.isPowerFeasible} label="Power Cap" />
          <StatusPill
            ok={result.isOutputFeasible}
            label={`Output (${result.dailyOutputUnits}/${targetUnits})`}
          />
          <StatusPill ok={result.isBudgetFeasible} label="Within Budget" />
        </div>
      </div>

      {onApply && (
        <button
          type="button"
          onClick={onApply}
          className="mt-5 w-full py-2.5 px-4 rounded-xl bg-[#22D3A6]/15 border border-[#22D3A6]/40 text-[#22D3A6] hover:bg-[#22D3A6]/25 text-xs font-semibold transition-colors"
        >
          Load Strategy B into Factory Twin
        </button>
      )}
    </div>
  );
}

function BarRow({
  label,
  valueText,
  subText,
  pct,
  color,
}: {
  label: string;
  valueText: string;
  subText: string;
  pct: number;
  color: string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="text-[#9AA7B8]">{label}</span>
        <span className="font-mono font-semibold text-white">
          {valueText} <span className="text-[#9AA7B8] font-normal">({subText})</span>
        </span>
      </div>
      <div className="h-2.5 w-full rounded-full bg-[#070B14] overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(100, Math.max(3, pct))}%` }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
          className="h-full rounded-full"
          style={{ backgroundColor: color }}
        />
      </div>
    </div>
  );
}

function StatusPill({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div
      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border ${
        ok
          ? 'bg-[#22D3A6]/10 border-[#22D3A6]/30 text-[#22D3A6]'
          : 'bg-[#EF4444]/10 border-[#EF4444]/30 text-[#EF4444]'
      }`}
    >
      {ok ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <XCircle className="w-3.5 h-3.5 shrink-0" />}
      <span className="truncate font-medium">
        <AnimatedNumber value={0} format={() => label} />
      </span>
    </div>
  );
}
