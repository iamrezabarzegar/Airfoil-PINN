import { motion } from 'framer-motion';
import { AIRFOILS, AIRFOIL_ORDER } from '../../lib/airfoils';
import type { AirfoilId } from '../../lib/airfoils';
import type { OperatingPoint } from '../../lib/performance';
import type { FieldMode } from '../../lib/colormap';
import { useSolver } from '../../hooks/useSolver';
import { useI18n } from '../../i18n/LanguageContext';
import { FieldViewer } from './FieldViewer';

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * One column of the comparison. It runs its own solver instance, which is why
 * this is a component rather than a loop inside the parent — hooks can't be
 * called per item.
 */
function ComparePane({
  id,
  point,
  fieldMode,
  onPick,
  options,
}: {
  id: AirfoilId;
  point: OperatingPoint;
  fieldMode: FieldMode;
  onPick?: (id: AirfoilId) => void;
  options?: AirfoilId[];
}) {
  const { strings, num } = useI18n();
  const { loads, field, fieldPending } = useSolver(id, point);
  const s = strings.results;

  return (
    <motion.div
      className="compare-pane"
      variants={{
        hidden: { y: 24, opacity: 0 },
        show: { y: 0, opacity: 1, transition: { duration: 0.55, ease: EASE } },
      }}
    >
      <div className="compare-pane-head">
        {onPick && options ? (
          <select
            className="compare-select"
            value={id}
            onChange={(event) => onPick(event.target.value as AirfoilId)}
            aria-label={s.compareSecond}
          >
            {options.map((option) => (
              <option key={option} value={option}>
                {AIRFOILS[option].code}
              </option>
            ))}
          </select>
        ) : (
          <span className="compare-name">{AIRFOILS[id].code}</span>
        )}

        {loads.stalled && <span className="panel-tag is-critical">{s.stalled}</span>}
      </div>

      <FieldViewer
        id={id}
        alphaDeg={point.alphaDeg}
        field={field}
        pending={fieldPending}
        mode={fieldMode}
      />

      <dl className="compare-stats">
        <div>
          <dt>Cl</dt>
          <dd dir="ltr">{num(loads.cl, 3)}</dd>
        </div>
        <div>
          <dt>Cd</dt>
          <dd dir="ltr">{num(loads.cd, 4)}</dd>
        </div>
        <div>
          <dt>L/D</dt>
          <dd dir="ltr">{num(loads.ld, 1)}</dd>
        </div>
      </dl>
    </motion.div>
  );
}

interface CompareViewProps {
  primary: AirfoilId;
  secondary: AirfoilId;
  onSecondary: (id: AirfoilId) => void;
  point: OperatingPoint;
  fieldMode: FieldMode;
}

/** Two sections at identical conditions, deliberately its own mode. */
export function CompareView({
  primary,
  secondary,
  onSecondary,
  point,
  fieldMode,
}: CompareViewProps) {
  return (
    <motion.div
      className="compare-grid"
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.1 } } }}
      initial="hidden"
      animate="show"
    >
      <ComparePane id={primary} point={point} fieldMode={fieldMode} />
      <ComparePane
        id={secondary}
        point={point}
        fieldMode={fieldMode}
        onPick={onSecondary}
        options={AIRFOIL_ORDER.filter((option) => option !== primary)}
      />
    </motion.div>
  );
}
