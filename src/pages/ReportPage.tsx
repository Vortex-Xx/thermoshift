import { ArrowLeft, CheckSquare, Printer, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { INTERVENTION_COEFFICIENTS, ZONES } from '../data/interventions';
import { formatBdtFull } from '../lib/format';
import { useThermoshiftStore } from '../store/useThermoshiftStore';

interface PlanLineItem {
  title: string;
  zoneOrScope: string;
  scheduleOrNote: string;
  powerKw: string;
  costBdt: number;
}

export function ReportPage() {
  const { scenario, comparison } = useThermoshiftStore();
  const { strategyB } = comparison;
  const { plan, result } = strategyB;

  const items: PlanLineItem[] = [];

  if (plan.reflectiveRoof) {
    items.push({
      title: INTERVENTION_COEFFICIENTS.reflectiveRoof.name,
      zoneOrScope: 'Entire Roof Deck',
      scheduleOrNote: 'Permanent passive retrofit (-65% solar radiant gain)',
      powerKw: '0 kW',
      costBdt: INTERVENTION_COEFFICIENTS.reflectiveRoof.costBdt,
    });
  }
  if (plan.naturalVentilation) {
    items.push({
      title: INTERVENTION_COEFFICIENTS.naturalVentilation.name,
      zoneOrScope: 'All 3 Production Zones',
      scheduleOrNote: 'Continuous exhaust during active shifts',
      powerKw: `${INTERVENTION_COEFFICIENTS.naturalVentilation.powerKw} kW`,
      costBdt: INTERVENTION_COEFFICIENTS.naturalVentilation.costBdt,
    });
  }
  if (plan.industrialFans) {
    items.push({
      title: INTERVENTION_COEFFICIENTS.industrialFans.name,
      zoneOrScope: 'All 3 Production Zones',
      scheduleOrNote: 'High-velocity circulation across operator stations',
      powerKw: `${INTERVENTION_COEFFICIENTS.industrialFans.powerKw} kW`,
      costBdt: INTERVENTION_COEFFICIENTS.industrialFans.costBdt,
    });
  }
  for (const zoneId of plan.targetedCoolingZones) {
    items.push({
      title: `Targeted Spot-Cooling (${ZONES[zoneId].shortName})`,
      zoneOrScope: ZONES[zoneId].name,
      scheduleOrNote: 'Operates only during active zone shift hours',
      powerKw: `${INTERVENTION_COEFFICIENTS.targetedCoolingPerZone.powerKw[zoneId]} kW`,
      costBdt: INTERVENTION_COEFFICIENTS.targetedCoolingPerZone.costBdt[zoneId],
    });
  }
  if (plan.hydrationRestPolicy) {
    items.push({
      title: INTERVENTION_COEFFICIENTS.hydrationRestPolicy.name,
      zoneOrScope: 'All 240 Workers',
      scheduleOrNote: '250ml chilled electrolyte every 20 min + 5-min/hr shaded rest',
      powerKw: `${INTERVENTION_COEFFICIENTS.hydrationRestPolicy.powerKw} kW`,
      costBdt: INTERVENTION_COEFFICIENTS.hydrationRestPolicy.costBdt,
    });
  }
  if (plan.shiftReschedule) {
    items.push({
      title: INTERVENTION_COEFFICIENTS.shiftReschedule.name,
      zoneOrScope: 'Sewing & Cutting',
      scheduleOrNote: 'Shift window moved to 06:00–14:00 (avoids 14:00–16:00 heat peak)',
      powerKw: '0 kW',
      costBdt: INTERVENTION_COEFFICIENTS.shiftReschedule.costBdt,
    });
  }
  if (plan.taskShiftIroning) {
    items.push({
      title: INTERVENTION_COEFFICIENTS.taskShiftIroning.name,
      zoneOrScope: 'Ironing & Finishing (55 workers)',
      scheduleOrNote: 'Moved to 16:00–24:00 evening shift (flattens WBGT & kW peak)',
      powerKw: '0 kW',
      costBdt: INTERVENTION_COEFFICIENTS.taskShiftIroning.costBdt,
    });
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/compare"
            className="no-print inline-flex items-center gap-1.5 text-xs text-[#9AA7B8] hover:text-white mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Optimizer
          </Link>
          <h1 className="text-xl sm:text-2xl font-bold text-white">
            THERMOSHIFT Implementation Action Plan
          </h1>
          <p className="text-xs sm:text-sm text-[#9AA7B8]">
            Generated for {scenario.outdoorTempC}°C peak heat · {scenario.humidityPct}% RH ·{' '}
            {scenario.electricityPct}% power ({result.availablePowerKw} kW) · Target{' '}
            {scenario.productionTarget} units/day
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="no-print inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF6B35] hover:bg-[#ff7f50] text-white text-sm font-semibold shadow-lg shadow-[#FF6B35]/20 transition-colors"
        >
          <Printer className="w-4 h-4" />
          Download / Print Report
        </button>
      </div>

      {/* Executive Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <SummaryBox
          label="Max Working WBGT"
          value={`${result.maxWorkingWbgtC}°C`}
          sub={`Limit ≤ ${scenario.safetyLimitWbgt}°C`}
          ok={result.isSafe}
        />
        <SummaryBox
          label="Peak Power Draw"
          value={`${result.peakEnergyDemandKw} kW`}
          sub={`Cap: ${result.availablePowerKw} kW`}
          ok={result.isPowerFeasible}
        />
        <SummaryBox
          label="Daily Output"
          value={`${result.dailyOutputUnits} u/d`}
          sub={`Target: ${scenario.productionTarget} u/d`}
          ok={result.isOutputFeasible}
        />
        <SummaryBox
          label="Total Capex"
          value={formatBdtFull(result.capitalCostBdt)}
          sub={`Budget: ${formatBdtFull(scenario.budgetBdt)}`}
          ok={result.isBudgetFeasible}
        />
      </div>

      {/* Checklist */}
      <div className="print-card bg-[#131C2E] border border-[#24314A] rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <CheckSquare className="w-5 h-5 text-[#22D3A6]" />
          <h2 className="text-base font-bold text-white">
            Recommended Engineering &amp; Operational Checklist
          </h2>
        </div>

        {items.length === 0 ? (
          <p className="text-sm text-[#9AA7B8]">
            No interventions required — baseline conditions remain within the{' '}
            {scenario.safetyLimitWbgt}°C WBGT safety limit.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#24314A] text-[#9AA7B8]">
                  <th className="py-2.5 pr-3 font-medium">Intervention</th>
                  <th className="py-2.5 px-3 font-medium">Zone / Scope</th>
                  <th className="py-2.5 px-3 font-medium">Operational Schedule</th>
                  <th className="py-2.5 px-3 font-medium">Power</th>
                  <th className="py-2.5 pl-3 text-right font-medium">Capex (BDT)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#24314A]/60">
                {items.map((item, idx) => (
                  <tr key={idx}>
                    <td className="py-3 pr-3 font-semibold text-white">{item.title}</td>
                    <td className="py-3 px-3 text-[#9AA7B8]">{item.zoneOrScope}</td>
                    <td className="py-3 px-3 text-[#9AA7B8]">{item.scheduleOrNote}</td>
                    <td className="py-3 px-3 font-mono text-[#F1F5F9]">{item.powerKw}</td>
                    <td className="py-3 pl-3 text-right font-mono text-[#22D3A6]">
                      {formatBdtFull(item.costBdt)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-[#24314A] font-bold">
                  <td colSpan={4} className="py-3 text-white">
                    Total Implementation Cost
                  </td>
                  <td className="py-3 pl-3 text-right font-mono text-[#22D3A6]">
                    {formatBdtFull(result.capitalCostBdt)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* Safety Guarantee Note */}
      <div className="print-card bg-[#131C2E] border border-[#24314A] rounded-2xl p-5 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#22D3A6] shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-[#9AA7B8] leading-relaxed">
          <span className="font-semibold text-white">Safety-First Guarantee:</span> Under this
          plan, worker exposure above {scenario.safetyLimitWbgt}°C WBGT is{' '}
          <strong className="text-white">{result.exposureWorkerHours} worker-hours/day</strong>{' '}
          (compared to {comparison.strategyA.result.exposureWorkerHours} worker-hours under
          Strategy A). All assumptions are editable in{' '}
          <code className="text-[#FF6B35]">src/data/interventions.ts</code>.
        </div>
      </div>
    </div>
  );
}

function SummaryBox({
  label,
  value,
  sub,
  ok,
}: {
  label: string;
  value: string;
  sub: string;
  ok: boolean;
}) {
  return (
    <div className="print-card bg-[#131C2E] border border-[#24314A] rounded-xl p-4">
      <div className="text-xs text-[#9AA7B8]">{label}</div>
      <div
        className="text-lg sm:text-xl font-bold font-mono mt-1"
        style={{ color: ok ? '#22D3A6' : '#EF4444' }}
      >
        {value}
      </div>
      <div className="text-[11px] text-[#9AA7B8] mt-0.5">{sub}</div>
    </div>
  );
}
