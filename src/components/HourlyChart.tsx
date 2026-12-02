import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { HourlyFactoryState } from '../engine/types';
import { formatHour } from '../lib/format';

interface HourlyChartProps {
  hourly: HourlyFactoryState[];
  selectedHour: number;
  safetyLimitWbgt: number;
}

export function HourlyChart({ hourly, selectedHour, safetyLimitWbgt }: HourlyChartProps) {
  const data = hourly.map((h) => ({
    hour: h.hour,
    label: formatHour(h.hour),
    outdoorTempC: h.outdoorTempC,
    maxZoneWbgtC: h.maxZoneWbgtC,
  }));

  return (
    <div className="bg-[#131C2E] border border-[#24314A] rounded-2xl p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h3 className="text-sm font-semibold text-white uppercase tracking-wide">
            24-Hour Thermal &amp; WBGT Profile
          </h3>
          <p className="text-xs text-[#9AA7B8]">
            Outdoor dry-bulb vs. hottest factory zone WBGT (safety limit: {safetyLimitWbgt}°C)
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <span className="inline-flex items-center gap-1.5 text-[#FF6B35]">
            <span className="w-3 h-0.5 bg-[#FF6B35]" /> Outdoor °C
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#22D3A6]">
            <span className="w-3 h-0.5 bg-[#22D3A6]" /> Max Zone WBGT
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#EF4444]">
            <span className="w-3 h-0.5 border-t border-dashed border-[#EF4444]" /> Limit
          </span>
        </div>
      </div>

      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
            <CartesianGrid stroke="#24314A" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="label"
              stroke="#9AA7B8"
              fontSize={11}
              interval={2}
              tickLine={false}
            />
            <YAxis
              stroke="#9AA7B8"
              fontSize={11}
              domain={[20, 48]}
              tickLine={false}
              unit="°"
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#0D1424',
                borderColor: '#24314A',
                borderRadius: '0.75rem',
                fontSize: '12px',
                color: '#F1F5F9',
              }}
            />
            <ReferenceLine
              y={safetyLimitWbgt}
              stroke="#EF4444"
              strokeDasharray="5 5"
              strokeWidth={1.5}
            />
            <ReferenceLine
              x={formatHour(selectedHour)}
              stroke="#FBBF24"
              strokeWidth={2}
              strokeOpacity={0.8}
            />
            <Line
              type="monotone"
              dataKey="outdoorTempC"
              name="Outdoor Temp (°C)"
              stroke="#FF6B35"
              strokeWidth={2}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="maxZoneWbgtC"
              name="Max Zone WBGT (°C)"
              stroke="#22D3A6"
              strokeWidth={2.5}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
