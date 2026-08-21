import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n/LanguageContext';
import type { Lang } from '../i18n/types';
import { useSequence } from '../hooks/useSequence';
import { Typewriter } from '../components/Typewriter';
import type { TypewriterState } from '../components/Typewriter';
import { LiquidButton } from '../components/LiquidButton';
import { ThemeToggle } from '../components/IconButton';
import { ExplodedAirfoil } from '../components/ExplodedAirfoil';
import { EquationLayer } from '../components/EquationLayer';
import { DECOR_AIRFOIL } from '../lib/airfoils';

/* Reveal order along the rail: rings and connectors draw top to bottom first,
   then the three rows slide in, then the diagram stage fades up. */
const STEP_DOT = [0, 2, 4];
const STEP_CONNECTOR = [1, 3];
const STEP_ROW = [5, 6, 7];
const STEP_STAGE = 8;
const TOTAL_STEPS = 9;

interface LanguagePageProps {
  introPlayed: boolean;
  onIntroDone: () => void;
  onContinue: () => void;
}

export function LanguagePage({ introPlayed, onIntroDone, onContinue }: LanguagePageProps) {
  const { strings, setLang } = useI18n();
  const [stage, setStage] = useState(() => (introPlayed ? 3 : 0));
  const [chosen, setChosen] = useState<Lang | null>(null);
  const exitTimer = useRef(0);

  useEffect(() => () => window.clearTimeout(exitTimer.current), []);

  const stateFor = (index: number): TypewriterState =>
    stage < index ? 'pending' : stage === index ? 'typing' : 'done';

  const step = useSequence(TOTAL_STEPS, stage >= 3, 200, 140);
  const shown = (n: number) => (step >= n ? 'show' : '');

  const choose = (lang: Lang) => {
    if (chosen) return;
    setChosen(lang);
    setLang(lang);
    window.clearTimeout(exitTimer.current);
    exitTimer.current = window.setTimeout(onContinue, 420);
  };

  const rows = [
    <div className="t-label" key="label">
      {strings.hero.chooseLanguage}
    </div>,
    <div className="pill-row" key="fa">
      <LiquidButton onClick={() => choose('fa')} active={chosen === 'fa'}>
        {strings.langNames.fa}
      </LiquidButton>
    </div>,
    <div className="pill-row" key="en">
      <LiquidButton onClick={() => choose('en')} active={chosen === 'en'}>
        {strings.langNames.en}
      </LiquidButton>
    </div>,
  ];

  return (
    <>
      <div className={`hero-stage ${shown(STEP_STAGE)}`.trim()}>
        <div className="hero-stage-grid" />
        <EquationLayer />
        <ExplodedAirfoil points={DECOR_AIRFOIL} />
      </div>

      <div className="topbar">
        <div />
        <div />
        <ThemeToggle />
      </div>

      <div className="hero">
        <Typewriter
          as="h1"
          className="title"
          text={strings.hero.title}
          state={stateFor(0)}
          speed={42}
          onDone={() => setStage(1)}
        />
        <Typewriter
          className="subtitle"
          text={strings.hero.sub1}
          state={stateFor(1)}
          speed={20}
          onDone={() => setStage(2)}
        />
        <Typewriter
          className="subtitle-dim"
          text={strings.hero.sub2}
          state={stateFor(2)}
          speed={14}
          onDone={() => {
            setStage(3);
            onIntroDone();
          }}
        />
      </div>

      <div className="timeline">
        {rows.map((content, i) => (
          <div className="t-item" key={i}>
            <div className="t-dot-col">
              {i > 0 && <div className={`connector ${shown(STEP_CONNECTOR[i - 1])}`.trim()} />}
              <div className={`dot ${shown(STEP_DOT[i])}`.trim()} />
            </div>
            <div className={`t-row-content ${shown(STEP_ROW[i])}`.trim()}>{content}</div>
          </div>
        ))}
      </div>
    </>
  );
}
