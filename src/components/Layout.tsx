import { Flame, Play, ShieldAlert, ShieldCheck, Square } from 'lucide-react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useThermoshiftStore } from '../store/useThermoshiftStore';

const NAV_ITEMS = [
  { to: '/', label: 'Overview' },
  { to: '/simulate', label: 'Simulator' },
  { to: '/compare', label: 'Optimizer & Compare' },
  { to: '/report', label: 'Action Plan' },
];

interface LayoutProps {
  onStartDemo: () => void;
  onStopDemo: () => void;
}

export function Layout({ onStartDemo, onStopDemo }: LayoutProps) {
  const location = useLocation();
  const simulation = useThermoshiftStore((s) => s.simulation);
  const guidedDemo = useThermoshiftStore((s) => s.guidedDemo);
  const showDisclaimer = location.pathname !== '/';

  return (
    <div className="min-h-screen flex flex-col bg-[#070B14] text-[#F1F5F9]">
      <header className="no-print sticky top-0 z-40 border-b border-[#24314A] bg-[#070B14]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <NavLink to="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="w-9 h-9 rounded-lg bg-[#FF6B35]/15 border border-[#FF6B35]/40 flex items-center justify-center text-[#FF6B35] group-hover:bg-[#FF6B35]/25 transition-colors">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-wider text-white">THERMOSHIFT</div>
              <div className="text-[10px] uppercase tracking-widest text-[#9AA7B8]">
                RMG Heat-Decision Twin
              </div>
            </div>
          </NavLink>

          <nav className="hidden md:flex items-center gap-1 bg-[#0D1424] p-1 rounded-xl border border-[#24314A]">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-[#131C2E] text-white border border-[#24314A] shadow-sm'
                      : 'text-[#9AA7B8] hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <div
              className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
                simulation.isSafe
                  ? 'bg-[#22D3A6]/10 border-[#22D3A6]/30 text-[#22D3A6]'
                  : 'bg-[#EF4444]/10 border-[#EF4444]/30 text-[#EF4444]'
              }`}
            >
              {simulation.isSafe ? (
                <ShieldCheck className="w-3.5 h-3.5" />
              ) : (
                <ShieldAlert className="w-3.5 h-3.5" />
              )}
              <span>{simulation.isSafe ? 'WBGT Safe' : `${simulation.maxWorkingWbgtC}°C Peak`}</span>
            </div>

            {guidedDemo.active ? (
              <button
                type="button"
                onClick={onStopDemo}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#EF4444]/20 text-[#EF4444] border border-[#EF4444]/40 hover:bg-[#EF4444]/30 transition-colors"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                Stop Demo
              </button>
            ) : (
              <button
                type="button"
                onClick={onStartDemo}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#FF6B35] text-white hover:bg-[#ff7f50] transition-colors shadow-lg shadow-[#FF6B35]/20"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Guided Demo
              </button>
            )}
          </div>
        </div>

        {/* Mobile Nav */}
        <div className="md:hidden flex items-center gap-1 px-4 pb-2 overflow-x-auto">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap ${
                  isActive
                    ? 'bg-[#131C2E] text-white border border-[#24314A]'
                    : 'text-[#9AA7B8]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      {showDisclaimer && (
        <footer className="no-print border-t border-[#24314A] bg-[#070B14] py-4 px-4 text-center text-xs text-[#9AA7B8]">
          Illustrative simulation using editable assumptions, not measured factory data. Thermal
          model uses Stull (2011) wet-bulb approximation and ISO 7243 indoor WBGT weighting.
        </footer>
      )}
    </div>
  );
}
