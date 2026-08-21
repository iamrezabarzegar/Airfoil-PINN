import { useState } from 'react';
import { motion } from 'framer-motion';
import { AIRFOILS, AIRFOIL_ORDER } from '../lib/airfoils';
import type { AirfoilId } from '../lib/airfoils';
import type { FieldMode } from '../lib/colormap';
import type { OperatingPoint } from '../lib/performance';
import { VALID_ALPHA, VISCOUS_PROFILES, stallAngle } from '../lib/performance';
import { useSolver } from '../hooks/useSolver';
import { useI18n } from '../i18n/LanguageContext';
import { BackButton, ThemeToggle } from '../components/IconButton';
import { ControlStrip } from '../components/results/ControlStrip';
import { StatRow } from '../components/results/StatRow';
import { FieldViewer } from '../components/results/FieldViewer';
import { CpPlot } from '../components/results/CpPlot';
import { PolarPlot } from '../components/results/PolarPlot';
import type { PolarAxis } from '../components/results/PolarPlot';
import {
  ConfidencePanel,
  EducationPanel,
  ReferencePanel,
  SpeedBenchmark,
  StallBadge,
} from '../components/results/TrustPanels';
import { ExportActions } from '../components/results/ExportActions';
import { CompareView } from '../components/results/CompareView';

const EASE = [0.16, 1, 0.3, 1] as const;

const listVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.075, delayChildren: 0.12 } },
};

const itemVariants = {
  hidden: { y: 28, opacity: 0 },
  show: { y: 0, opacity: 1, transition: { duration: 0.6, ease: EASE } },
};

interface WorkspacePageProps {
  airfoil: AirfoilId | null;
  onBack: () => void;
}

export function WorkspacePage({ airfoil, onBack }: WorkspacePageProps) {
  const { strings, num } = useI18n();
  const s = strings.results;

  const id = airfoil ?? 'naca0012';
  const profile = VISCOUS_PROFILES[id];

  const [point, setPoint] = useState<OperatingPoint>({ alphaDeg: 4, reynolds: 3e6 });
  const [fieldMode, setFieldMode] = useState<FieldMode>('pressure');
  const [polarAxis, setPolarAxis] = useState<PolarAxis>('alpha');
  const [comparing, setComparing] = useState(false);
  const [secondary, setSecondary] = useState<AirfoilId>(
    AIRFOIL_ORDER.find((option) => option !== id) ?? 'naca4412',
  );

  const { loads, cp, solveMs, field, fieldPending, polar } = useSolver(id, point);

  return (
    <>
      <div className="topbar">
        <BackButton onClick={onBack} />

        <div className="results-title">
          <span className="results-code">{AIRFOILS[id].code}</span>
          <span className="results-sub">{s.kicker}</span>
        </div>

        <ThemeToggle />
      </div>

      <motion.div className="results" variants={listVariants} initial="hidden" animate="show">
        <motion.div className="results-banner" variants={itemVariants}>
          <span className="banner-dot" aria-hidden="true" />
          <p>{s.demoNotice}</p>
        </motion.div>

        <motion.div variants={itemVariants}>
          <ControlStrip
            point={point}
            onChange={setPoint}
            validAlpha={VALID_ALPHA}
            validRe={profile.validRe}
          />
        </motion.div>

        <StatRow loads={loads} />

        <motion.div className="results-flags" variants={itemVariants}>
          <StallBadge loads={loads} />
          <div className="mode-switch" role="group" aria-label={s.compareTitle}>
            <button
              type="button"
              className={!comparing ? 'is-active' : ''}
              onClick={() => setComparing(false)}
            >
              {s.single}
            </button>
            <button
              type="button"
              className={comparing ? 'is-active' : ''}
              onClick={() => setComparing(true)}
            >
              {s.compare}
            </button>
          </div>
        </motion.div>

        {comparing ? (
          <CompareView
            primary={id}
            secondary={secondary}
            onSecondary={setSecondary}
            point={point}
            fieldMode={fieldMode}
          />
        ) : (
          <>
            <motion.section className="results-block" variants={itemVariants}>
              <div className="block-head">
                <h2>{s.fieldTitle}</h2>
                <div className="chart-switch" role="group">
                  <button
                    type="button"
                    className={fieldMode === 'pressure' ? 'is-active' : ''}
                    onClick={() => setFieldMode('pressure')}
                  >
                    {s.pressure}
                  </button>
                  <button
                    type="button"
                    className={fieldMode === 'velocity' ? 'is-active' : ''}
                    onClick={() => setFieldMode('velocity')}
                  >
                    {s.velocity}
                  </button>
                </div>
              </div>
              <FieldViewer
                id={id}
                alphaDeg={point.alphaDeg}
                field={field}
                pending={fieldPending}
                mode={fieldMode}
              />
            </motion.section>

            <motion.div className="results-charts" variants={itemVariants}>
              <CpPlot cp={cp} />
              <PolarPlot
                polar={polar}
                alphaDeg={point.alphaDeg}
                axis={polarAxis}
                onAxisChange={setPolarAxis}
                stallAngle={stallAngle(profile, point.reynolds)}
              />
            </motion.div>
          </>
        )}

        <motion.div className="results-panels" variants={itemVariants}>
          <SpeedBenchmark solveMs={solveMs} />
          <ConfidencePanel loads={loads} />
          <ReferencePanel id={id} point={point} loads={loads} />
          <EducationPanel loads={loads} point={point} fieldMode={fieldMode} />
        </motion.div>

        <motion.div className="results-footer" variants={itemVariants}>
          <ExportActions id={id} point={point} loads={loads} cp={cp} />
          <span className="results-meta" dir="ltr">
            {AIRFOILS[id].code} · α {num(point.alphaDeg, 1)}° · {s.panels} {AIRFOILS[id].points.length}
          </span>
        </motion.div>
      </motion.div>
    </>
  );
}
