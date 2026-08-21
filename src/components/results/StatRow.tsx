import { motion } from 'framer-motion';
import type { Loads } from '../../lib/performance';
import { useI18n } from '../../i18n/LanguageContext';

const EASE = [0.16, 1, 0.3, 1] as const;

interface StatTileProps {
  label: string;
  value: string;
  band?: string;
  unit?: string;
  emphasis?: boolean;
}

function StatTile({ label, value, band, unit, emphasis }: StatTileProps) {
  return (
    <motion.div
      className={`stat ${emphasis ? 'is-emphasis' : ''}`.trim()}
      variants={{
        hidden: { y: 22, opacity: 0 },
        show: { y: 0, opacity: 1, transition: { duration: 0.55, ease: EASE } },
      }}
    >
      <div className="stat-label">{label}</div>
      <div className="stat-value" dir="ltr">
        {value}
        {unit && <span className="stat-unit">{unit}</span>}
      </div>
      {/* Never a bare number: the band travels with the value. */}
      <div className="stat-band" dir="ltr">
        {band ?? ' '}
      </div>
    </motion.div>
  );
}

export function StatRow({ loads }: { loads: Loads }) {
  const { strings, num } = useI18n();
  const s = strings.results;

  return (
    <motion.div
      className="stat-row"
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07 } } }}
    >
      <StatTile
        label={s.cl}
        value={num(loads.cl, 3)}
        band={`± ${num(loads.uncertainty.cl, 3)}`}
        emphasis
      />
      <StatTile label={s.cd} value={num(loads.cd, 4)} band={`± ${num(loads.uncertainty.cd, 4)}`} />
      <StatTile label={s.cm} value={num(loads.cm, 3)} band={`± ${num(loads.uncertainty.cm, 3)}`} />
      <StatTile label={s.ld} value={num(loads.ld, 1)} band={s.ldNote} />
    </motion.div>
  );
}
