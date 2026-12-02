import { useCallback, useEffect, useRef } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { GuidedDemoOverlay } from './components/GuidedDemoOverlay';
import { Layout } from './components/Layout';
import { ComparePage } from './pages/ComparePage';
import { LandingPage } from './pages/LandingPage';
import { ReportPage } from './pages/ReportPage';
import { SimulatorPage } from './pages/SimulatorPage';
import { useThermoshiftStore } from './store/useThermoshiftStore';

const DEMO_STEPS = [
  {
    route: '/simulate',
    caption:
      '1. Mild Day baseline: At 31°C outdoor peak with full grid power, all 3 factory zones operate safely below 28°C WBGT.',
  },
  {
    route: '/simulate',
    caption:
      '2. Heat Wave + Load-Shedding: At 38°C and 65% grid power (78 kW cap), unmitigated Sewing & Ironing turn RED — workers are at risk.',
  },
  {
    route: '/compare',
    caption:
      '3. Strategy A vs Strategy B: Conventional cooling everywhere demands 120 kW and trips the 78 kW limit. THERMOSHIFT finds a safe, feasible plan.',
  },
  {
    route: '/simulate',
    caption:
      '4. Strategy B Applied: Cool roof + ventilation + fans + targeted Sewing cooling + off-peak Ironing turn the entire factory SAFE within power & budget.',
  },
  {
    route: '/report',
    caption:
      '5. Action Plan: Print-ready engineering checklist, shift schedule, and capex breakdown — ready for factory deployment.',
  },
];

function AppShell() {
  const navigate = useNavigate();
  const timerRef = useRef<number | null>(null);
  const {
    guidedDemo,
    setGuidedDemo,
    applyPreset,
    resetPlan,
    applyStrategyB,
  } = useThermoshiftStore();

  const applyDemoStep = useCallback(
    (stepIndex: number) => {
      if (stepIndex >= DEMO_STEPS.length) {
        setGuidedDemo({ active: false, step: 0, caption: '' });
        return;
      }

      const def = DEMO_STEPS[stepIndex];
      if (stepIndex === 0) {
        resetPlan();
        applyPreset('mild-day');
      } else if (stepIndex === 1) {
        resetPlan();
        applyPreset('load-shedding');
      } else if (stepIndex === 2) {
        applyPreset('load-shedding');
      } else if (stepIndex === 3) {
        applyStrategyB();
      }

      setGuidedDemo({ active: true, step: stepIndex, caption: def.caption });
      navigate(def.route);
    },
    [applyPreset, applyStrategyB, navigate, resetPlan, setGuidedDemo]
  );

  const stopDemo = useCallback(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setGuidedDemo({ active: false, step: 0, caption: '' });
  }, [setGuidedDemo]);

  const startDemo = useCallback(() => {
    applyDemoStep(0);
  }, [applyDemoStep]);

  const nextDemoStep = useCallback(() => {
    applyDemoStep(guidedDemo.step + 1);
  }, [applyDemoStep, guidedDemo.step]);

  useEffect(() => {
    if (!guidedDemo.active) return;
    timerRef.current = window.setTimeout(() => {
      applyDemoStep(guidedDemo.step + 1);
    }, 5000);
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, [guidedDemo.active, guidedDemo.step, applyDemoStep]);

  return (
    <>
      <Routes>
        <Route element={<Layout onStartDemo={startDemo} onStopDemo={stopDemo} />}>
          <Route path="/" element={<LandingPage onStartDemo={startDemo} />} />
          <Route path="/simulate" element={<SimulatorPage />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/report" element={<ReportPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      <GuidedDemoOverlay onNext={nextDemoStep} onStop={stopDemo} />
    </>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}

export default App;
