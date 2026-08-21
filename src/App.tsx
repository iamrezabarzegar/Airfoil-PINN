import { useCallback, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { AirfoilId } from './lib/airfoils';
import { LanguagePage } from './pages/LanguagePage';
import { SelectPage } from './pages/SelectPage';
import { WorkspacePage } from './pages/WorkspacePage';

type View = 'lang' | 'select' | 'workspace';

/** Running order; the difference between two positions gives the travel direction. */
const ORDER: View[] = ['lang', 'select', 'workspace'];

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * Forward reads as scrolling down the document: the outgoing page lifts away
 * while the incoming one rises into its place. Backward is the exact inverse.
 */
const viewVariants = {
  enter: (direction: number) => ({
    y: direction > 0 ? '14%' : '-14%',
    opacity: 0,
    scale: 0.985,
  }),
  center: {
    y: '0%',
    opacity: 1,
    scale: 1,
    transition: { duration: 0.62, ease: EASE },
  },
  exit: (direction: number) => ({
    y: direction > 0 ? '-14%' : '14%',
    opacity: 0,
    scale: 0.985,
    pointerEvents: 'none' as const,
    transition: { duration: 0.5, ease: EASE },
  }),
};

export function App() {
  const [view, setView] = useState<View>('lang');
  const [direction, setDirection] = useState(1);
  const [introPlayed, setIntroPlayed] = useState(false);
  const [airfoil, setAirfoil] = useState<AirfoilId | null>(null);

  const viewRef = useRef<View>('lang');

  const go = useCallback((next: View) => {
    const current = viewRef.current;
    if (current === next) return;
    setDirection(ORDER.indexOf(next) > ORDER.indexOf(current) ? 1 : -1);
    viewRef.current = next;
    setView(next);
  }, []);

  return (
    <div className="stage">
      <AnimatePresence custom={direction} initial={false}>
        <motion.section
          key={view}
          className={`view ${view === 'lang' ? '' : 'view-scroll'}`.trim()}
          custom={direction}
          variants={viewVariants}
          initial="enter"
          animate="center"
          exit="exit"
        >
          {view === 'lang' && (
            <LanguagePage
              introPlayed={introPlayed}
              onIntroDone={() => setIntroPlayed(true)}
              onContinue={() => go('select')}
            />
          )}

          {view === 'select' && (
            <SelectPage
              onBack={() => go('lang')}
              onSelect={(id) => {
                setAirfoil(id);
                go('workspace');
              }}
            />
          )}

          {view === 'workspace' && (
            <WorkspacePage airfoil={airfoil} onBack={() => go('select')} />
          )}
        </motion.section>
      </AnimatePresence>
    </div>
  );
}
