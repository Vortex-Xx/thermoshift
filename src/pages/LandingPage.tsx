import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Cpu,
  Database,
  FileCheck2,
  Flame,
  Play,
  ShieldCheck,
  ThermometerSun,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface LandingPageProps {
  onStartDemo: () => void;
}

const EVIDENCE_STATS = [
  {
    stat: '4.1%',
    title: 'Average Productivity Loss',
    detail:
      'Measured heat-stress output loss across 8 Dhaka-region garment factories during hot periods.',
    source: 'Cornell Global Labor Institute, 2026',
  },
  {
    stat: 'Quota Trap',
    title: 'Hydration Restricted by Targets',
    detail:
      'Workers skip water and rest breaks when hourly piece-rate quotas are not heat-adjusted.',
    source: '2025 Two-Factory Dhaka Study',
  },
  {
    stat: '3-Part Fix',
    title: 'Roof + Fans + Hydration Works',
    detail:
      'Combining cool-roof modifications, airflow, and hydration measurably reduced worker heat strain.',
    source: 'The Lancet Planetary Health, 2025',
  },
];

const PIPELINE_STEPS = [
  { icon: Database, title: '1. Factory & Grid Data', desc: 'Outdoor T/RH, kW cap, capex budget' },
  { icon: ThermometerSun, title: '2. Thermal Digital Twin', desc: 'Hourly 3-zone dry-bulb & radiant load' },
  { icon: Activity, title: '3. WBGT + Output Models', desc: 'Stull wet-bulb & productivity curve' },
  { icon: Cpu, title: '4. Hard-Constraint Optimizer', desc: 'Safety ≤ 28°C WBGT never traded away' },
  { icon: FileCheck2, title: '5. Decision Plan', desc: 'Zone retrofits, shift & task schedule' },
];

export function LandingPage({ onStartDemo }: LandingPageProps) {
  const navigate = useNavigate();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-16">
      {/* Hero */}
      <section className="relative rounded-3xl border border-[#24314A] bg-gradient-to-br from-[#131C2E] via-[#0D1424] to-[#070B14] p-7 sm:p-12 overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[#FF6B35]/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-[#22D3A6]/10 blur-3xl" />

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="relative max-w-3xl"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF6B35]/15 border border-[#FF6B35]/35 text-[#FF6B35] text-xs font-semibold tracking-wide mb-5">
            <Flame className="w-3.5 h-3.5" />
            BANGLADESH RMG CLIMATE-ADAPTIVE DECISION PLATFORM
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
            Not another dashboard.
            <span className="block text-[#FF6B35] mt-1">A decision.</span>
          </h1>

          <p className="mt-5 text-base sm:text-lg text-[#9AA7B8] leading-relaxed">
            THERMOSHIFT answers the question every garment factory manager faces during a heat wave:{' '}
            <span className="text-white font-medium">
              &ldquo;Given limited capital and grid power, which combination of building retrofits,
              targeted cooling, and shift changes keeps every worker safe while hitting daily
              production targets?&rdquo;
            </span>
          </p>

          <div className="mt-4 inline-flex items-center gap-2 text-xs sm:text-sm text-[#22D3A6] font-medium">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            Worker safety (&le; 28°C WBGT) is a hard constraint — never traded away for output.
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={() => navigate('/simulate')}
              className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#FF6B35] hover:bg-[#ff7f50] text-white font-bold text-sm sm:text-base shadow-xl shadow-[#FF6B35]/25 transition-all"
            >
              Launch Simulator
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onStartDemo}
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#131C2E] hover:bg-[#1a263e] border border-[#24314A] text-white font-semibold text-sm sm:text-base transition-colors"
            >
              <Play className="w-4 h-4 text-[#FF6B35] fill-current" />
              Guided Demo (30s)
            </button>
          </div>
        </motion.div>
      </section>

      {/* Evidence Stats */}
      <section>
        <div className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-widest text-[#9AA7B8]">
            Grounded in Empirical Heat-Stress Research
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {EVIDENCE_STATS.map((item, i) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.08 * i }}
              className="bg-[#131C2E] border border-[#24314A] rounded-2xl p-6 flex flex-col justify-between"
            >
              <div>
                <div className="text-3xl font-extrabold font-mono text-[#FF6B35]">
                  {item.stat}
                </div>
                <h3 className="text-base font-bold text-white mt-2">{item.title}</h3>
                <p className="text-sm text-[#9AA7B8] mt-2 leading-relaxed">{item.detail}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-[#24314A] text-[11px] font-medium text-[#22D3A6]">
                {item.source}
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* How It Works Pipeline */}
      <section className="bg-[#131C2E] border border-[#24314A] rounded-2xl p-6 sm:p-8">
        <h2 className="text-xs font-bold uppercase tracking-widest text-[#9AA7B8] mb-5">
          How THERMOSHIFT Works
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {PIPELINE_STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="rounded-xl bg-[#070B14] border border-[#24314A] p-4 flex flex-col gap-2"
              >
                <div className="w-8 h-8 rounded-lg bg-[#FF6B35]/15 text-[#FF6B35] flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="text-xs font-bold text-white">{step.title}</div>
                <div className="text-xs text-[#9AA7B8]">{step.desc}</div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
