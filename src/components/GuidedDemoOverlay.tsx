import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight, Sparkles, X } from 'lucide-react';
import { useThermoshiftStore } from '../store/useThermoshiftStore';

interface GuidedDemoOverlayProps {
  onNext: () => void;
  onStop: () => void;
}

export function GuidedDemoOverlay({ onNext, onStop }: GuidedDemoOverlayProps) {
  const guidedDemo = useThermoshiftStore((s) => s.guidedDemo);

  return (
    <AnimatePresence>
      {guidedDemo.active && (
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          className="no-print fixed bottom-5 left-1/2 -translate-x-1/2 z-50 w-[94vw] max-w-2xl bg-[#131C2E]/95 backdrop-blur-md border-2 border-[#FF6B35] rounded-2xl p-4 shadow-2xl shadow-black/60"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#FF6B35]/20 text-[#FF6B35] flex items-center justify-center shrink-0 mt-0.5">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#FF6B35]">
                  Guided Demo · Step {guidedDemo.step + 1} of 5
                </div>
                <p className="text-sm text-white mt-0.5 leading-snug">{guidedDemo.caption}</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onNext}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FF6B35] hover:bg-[#ff7f50] text-white text-xs font-semibold transition-colors"
              >
                {guidedDemo.step < 4 ? 'Next' : 'Finish'}
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onStop}
                aria-label="Close guided demo"
                className="p-1.5 rounded-lg text-[#9AA7B8] hover:text-white hover:bg-[#24314A]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
