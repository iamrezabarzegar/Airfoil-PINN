import { lazy, Suspense, useState } from 'react';
import { motion } from 'framer-motion';
import { AIRFOILS, AIRFOIL_ORDER } from '../lib/airfoils';
import type { AirfoilId } from '../lib/airfoils';
import { useI18n } from '../i18n/LanguageContext';
import { AirfoilCard } from '../components/AirfoilCard';
import { AirfoilCarousel } from '../components/AirfoilCarousel';
import { ViewToggle } from '../components/ViewToggle';
import type { ViewMode } from '../components/ViewToggle';
import { BackButton, ThemeToggle } from '../components/IconButton';

/* The reader pulls in KaTeX and its fonts — fetch it the first time a chapter
   is opened rather than shipping it with the page. */
const AirfoilReader = lazy(() =>
  import('../components/AirfoilReader').then((m) => ({ default: m.AirfoilReader })),
);

const EASE = [0.16, 1, 0.3, 1] as const;

/* Sections arrive one after another as the page scrolls in. */
const listVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.085, delayChildren: 0.16 } },
};

const itemVariants = {
  hidden: { y: 30, opacity: 0 },
  show: { y: 0, opacity: 1, transition: { duration: 0.6, ease: EASE } },
};

interface SelectPageProps {
  onBack: () => void;
  onSelect: (id: AirfoilId) => void;
}

export function SelectPage({ onBack, onSelect }: SelectPageProps) {
  const { strings } = useI18n();
  const [reading, setReading] = useState<AirfoilId | null>(null);
  const [chosen, setChosen] = useState<AirfoilId | null>(null);
  const [mode, setMode] = useState<ViewMode>('grid');
  const [index, setIndex] = useState(0);

  const choose = (id: AirfoilId) => {
    if (chosen) return;
    setChosen(id);
    window.setTimeout(() => onSelect(id), 380);
  };

  return (
    <>
      <div className="topbar">
        <BackButton onClick={onBack} />
        <ViewToggle mode={mode} onChange={setMode} />
        <ThemeToggle />
      </div>

      <motion.div variants={listVariants} initial="hidden" animate="show" className="select-body">
        <motion.div className="page-head" variants={itemVariants}>
          <div className="kicker">{strings.select.kicker}</div>
          <h1 className="title display">{strings.select.title}</h1>
          <p className="subtitle-dim">{strings.select.subtitle}</p>
        </motion.div>

        {mode === 'grid' ? (
          <motion.div className="card-grid" variants={listVariants}>
            {AIRFOIL_ORDER.map((id) => (
              <motion.div key={id} variants={itemVariants} className="card-cell">
                <AirfoilCard
                  id={id}
                  chosen={chosen === id}
                  onSelect={() => choose(id)}
                  onDetails={() => setReading(id)}
                />
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <motion.div variants={itemVariants} className="carousel-cell">
            <AirfoilCarousel
              ids={AIRFOIL_ORDER}
              index={index}
              onIndex={setIndex}
              chosen={chosen}
              onSelect={choose}
              onDetails={setReading}
            />
          </motion.div>
        )}
      </motion.div>

      {reading && (
        <Suspense fallback={null}>
          <AirfoilReader airfoil={AIRFOILS[reading]} onClose={() => setReading(null)} />
        </Suspense>
      )}
    </>
  );
}
