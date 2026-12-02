import { motion } from 'framer-motion';
import { Droplets, Fan, Snowflake, Sun, Wind } from 'lucide-react';
import { ZONE_ORDER, ZONES } from '../data/interventions';
import type { HourlyFactoryState, InterventionPlan, ZoneId } from '../engine/types';
import { formatHour, getRiskColor, getRiskLabel } from '../lib/format';

interface FactoryTwinProps {
  hourState: HourlyFactoryState;
  plan: InterventionPlan;
  safetyLimitWbgt: number;
  onToggleCoolingZone?: (zoneId: ZoneId) => void;
}

export function FactoryTwin({
  hourState,
  plan,
  safetyLimitWbgt,
  onToggleCoolingZone,
}: FactoryTwinProps) {
  return (
    <div className="bg-[#131C2E] border border-[#24314A] rounded-2xl p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-white tracking-wide uppercase">
              Factory Thermal Digital Twin
            </h2>
            <span className="px-2 py-0.5 text-[11px] font-mono rounded bg-[#070B14] border border-[#24314A] text-[#FF6B35]">
              {formatHour(hourState.hour)}
            </span>
          </div>
          <p className="text-xs text-[#9AA7B8] mt-0.5">
            Outdoor {hourState.outdoorTempC}°C / {hourState.outdoorRhPct}% RH · Safety limit{' '}
            {safetyLimitWbgt}°C WBGT · Click a zone to toggle spot cooling
          </p>
        </div>

        {/* Active building/policy badges */}
        <div className="flex flex-wrap items-center gap-1.5">
          {plan.reflectiveRoof && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] bg-[#22D3A6]/15 text-[#22D3A6] border border-[#22D3A6]/30">
              <Sun className="w-3 h-3" /> Cool Roof
            </span>
          )}
          {plan.naturalVentilation && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] bg-[#22D3A6]/15 text-[#22D3A6] border border-[#22D3A6]/30">
              <Wind className="w-3 h-3" /> Louvers
            </span>
          )}
          {plan.industrialFans && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] bg-[#22D3A6]/15 text-[#22D3A6] border border-[#22D3A6]/30">
              <Fan className="w-3 h-3 animate-spin" style={{ animationDuration: '3s' }} /> HVLS Fans
            </span>
          )}
          {plan.hydrationRestPolicy && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] bg-[#22D3A6]/15 text-[#22D3A6] border border-[#22D3A6]/30">
              <Droplets className="w-3 h-3" /> Hydration
            </span>
          )}
        </div>
      </div>

      {/* 3-Zone Architectural Floor Plan */}
      <div className="relative rounded-xl bg-[#070B14] border border-[#24314A] p-3 sm:p-4 overflow-hidden">
        {/* Roof insulation top bar */}
        <div
          className={`h-1.5 w-full rounded-full mb-3 transition-colors ${
            plan.reflectiveRoof ? 'bg-[#22D3A6]/60' : 'bg-[#FF6B35]/35'
          }`}
          title={plan.reflectiveRoof ? 'Reflective cool roof active' : 'Uninsulated metal roof'}
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {ZONE_ORDER.map((zoneId) => {
            const cfg = ZONES[zoneId];
            const zs = hourState.zones[zoneId];
            const color = getRiskColor(zs.risk);
            const hasCooling = plan.targetedCoolingZones.includes(zoneId);
            const isDanger = zs.risk === 'danger' && zs.isWorking;

            // Render representative worker dots (1 dot = ~5 workers)
            const dotCount = Math.max(6, Math.round(cfg.workers / 5));
            const machineCount = Math.min(12, Math.round(cfg.machines / 4));

            return (
              <motion.button
                key={zoneId}
                type="button"
                onClick={() => onToggleCoolingZone?.(zoneId)}
                animate={{
                  borderColor: isDanger ? '#EF4444' : `${color}55`,
                }}
                transition={{ duration: 0.3 }}
                className={`relative text-left rounded-xl border-2 p-3.5 bg-[#0D1424] hover:bg-[#131C2E]/80 transition-colors focus:outline-none focus:ring-2 focus:ring-[#FF6B35] ${
                  !zs.isWorking ? 'opacity-65' : ''
                }`}
                style={{
                  boxShadow: isDanger
                    ? '0 0 24px rgba(239, 68, 68, 0.25), inset 0 0 18px rgba(239, 68, 68, 0.08)'
                    : undefined,
                }}
              >
                {/* Pulsing danger ring */}
                {isDanger && (
                  <span className="pointer-events-none absolute inset-0 rounded-xl border-2 border-[#EF4444]/60 animate-pulse" />
                )}

                {/* Animated cooling rings when targeted cooling is installed */}
                {hasCooling && zs.isWorking && (
                  <div className="pointer-events-none absolute top-3 right-3 flex items-center justify-center w-8 h-8">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-[#22D3A6]/30 animate-ping" />
                    <span className="relative inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#22D3A6]/20 border border-[#22D3A6] text-[#22D3A6]">
                      <Snowflake className="w-3.5 h-3.5" />
                    </span>
                  </div>
                )}

                <div className="flex items-start justify-between gap-2 pr-8">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-white">
                      {cfg.shortName}
                    </div>
                    <div className="text-[11px] text-[#9AA7B8]">
                      {cfg.workers} workers · {cfg.machines} machines
                    </div>
                  </div>
                </div>

                {/* Live WBGT readout */}
                <div className="mt-3 flex items-baseline justify-between">
                  <div>
                    <span
                      className="text-2xl font-bold font-mono tabular-nums"
                      style={{ color: zs.isWorking ? color : '#9AA7B8' }}
                    >
                      {zs.wbgtC.toFixed(1)}°C
                    </span>
                    <span className="text-[11px] text-[#9AA7B8] ml-1">WBGT</span>
                  </div>
                  <span
                    className="px-2 py-0.5 rounded text-[10px] font-bold tracking-wider"
                    style={{
                      backgroundColor: zs.isWorking ? `${color}22` : '#24314A',
                      color: zs.isWorking ? color : '#9AA7B8',
                    }}
                  >
                    {zs.isWorking ? getRiskLabel(zs.risk) : 'OFF-SHIFT'}
                  </span>
                </div>

                <div className="mt-1 text-[11px] text-[#9AA7B8] flex items-center justify-between">
                  <span>
                    Dry-bulb {zs.dryBulbC}°C · {zs.rhPct}% RH
                  </span>
                  <span>{zs.powerKw} kW</span>
                </div>

                {/* Machine & Worker Dots Grid */}
                <div className="mt-3 pt-2.5 border-t border-[#24314A]/70">
                  <div className="flex flex-wrap gap-1 mb-2">
                    {Array.from({ length: machineCount }).map((_, i) => (
                      <span
                        key={`m-${i}`}
                        className="w-3 h-1.5 rounded-sm bg-[#24314A]"
                        title="Machine station"
                      />
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from({ length: dotCount }).map((_, i) => (
                      <span
                        key={`w-${i}`}
                        className="w-2 h-2 rounded-full transition-colors duration-300"
                        style={{
                          backgroundColor: zs.isWorking ? color : '#475569',
                          opacity: zs.isWorking ? 0.9 : 0.4,
                        }}
                      />
                    ))}
                  </div>
                </div>

                <div className="mt-2.5 text-[10px] text-[#9AA7B8] flex items-center justify-between">
                  <span>{hasCooling ? 'Spot cooling: ON' : 'Spot cooling: OFF'}</span>
                  {zs.isWorking && (
                    <span>Output: {Math.round(zs.productivityMultiplier * 100)}%</span>
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="mt-3 pt-2.5 border-t border-[#24314A]/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9AA7B8]">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#22D3A6]" /> Safe (&le;{' '}
              {(safetyLimitWbgt - 1.5).toFixed(1)}°C)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FBBF24]" /> Caution
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444]" /> Danger (&gt; {safetyLimitWbgt}
              °C)
            </span>
          </div>
          <span>Each dot &asymp; 5 workers</span>
        </div>
      </div>
    </div>
  );
}
