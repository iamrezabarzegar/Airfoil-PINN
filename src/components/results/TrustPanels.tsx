import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { AirfoilId } from '../../lib/airfoils';
import type { Loads, OperatingPoint } from '../../lib/performance';
import { lookupReference } from '../../lib/reference';
import { useI18n } from '../../i18n/LanguageContext';
import { formatRe } from './ControlStrip';
import type { FieldMode } from '../../lib/colormap';

/** Representative wall-clock for a converged 2D RANS case, for the comparison. */
const REFERENCE_CFD_SECONDS = 14 * 60;

/* ------------------------------------------------------------------ *
 * Stall / separation indicator
 * ------------------------------------------------------------------ */

export function StallBadge({ loads }: { loads: Loads }) {
  const { strings, num } = useI18n();
  const s = strings.results;

  const state = loads.stalled ? 'critical' : loads.stallMargin < 3 ? 'warning' : 'good';

  return (
    <div className={`badge is-${state}`} role="status">
      <svg viewBox="0 0 16 16" aria-hidden="true" className="badge-icon">
        {state === 'good' ? (
          <path d="M3 8.5l3.2 3.2L13 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <>
            <path d="M8 2.6l5.9 10.2H2.1z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M8 6.4v3.1" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="8" cy="11.4" r="0.9" fill="currentColor" />
          </>
        )}
      </svg>
      <span className="badge-text">
        {loads.stalled ? s.stalled : state === 'warning' ? s.nearStall : s.attached}
      </span>
      <span className="badge-value" dir="ltr">
        {loads.stallMargin >= 0
          ? `${num(loads.stallMargin, 1)}° ${s.toStall}`
          : `${num(-loads.stallMargin, 1)}° ${s.pastStall}`}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Confidence
 * ------------------------------------------------------------------ */

export function ConfidencePanel({ loads }: { loads: Loads }) {
  const { strings, pct } = useI18n();
  const s = strings.results;
  const level = loads.confidence > 0.75 ? 'good' : loads.confidence > 0.45 ? 'warning' : 'critical';

  return (
    <div className="panel">
      <div className="panel-head">
        <h3>{s.confidenceTitle}</h3>
        <span className={`panel-tag is-${level}`}>{pct(loads.confidence, 0)}</span>
      </div>
      <div className="meter">
        <motion.span
          className={`meter-fill is-${level}`}
          animate={{ width: `${Math.round(loads.confidence * 100)}%` }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>
      <p className="panel-note">
        {loads.inRange ? s.confidenceInRange : s.confidenceOutOfRange}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Speed benchmark
 * ------------------------------------------------------------------ */

export function SpeedBenchmark({ solveMs }: { solveMs: number }) {
  const { strings, num } = useI18n();
  const s = strings.results;

  // Ease the readout toward the live value so it reads as a counter.
  const [shown, setShown] = useState(solveMs);
  const raf = useRef(0);
  useEffect(() => {
    const start = performance.now();
    const from = shown;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 320);
      setShown(from + (solveMs - from) * t);
      if (t < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [solveMs]);

  const speedup = (REFERENCE_CFD_SECONDS * 1000) / Math.max(solveMs, 0.01);

  return (
    <div className="panel panel-speed">
      <div className="panel-head">
        <h3>{s.speedTitle}</h3>
      </div>
      <div className="speed-rows">
        <div className="speed-row">
          <span className="speed-name">{s.speedThis}</span>
          <span className="speed-value is-fast" dir="ltr">
            {num(shown, 1)} ms
          </span>
        </div>
        <div className="speed-bar">
          <span className="speed-bar-fill is-fast" style={{ width: '3%' }} />
        </div>
        <div className="speed-row">
          <span className="speed-name">{s.speedCfd}</span>
          <span className="speed-value" dir="ltr">
            ~{num(REFERENCE_CFD_SECONDS / 60, 0)} min
          </span>
        </div>
        <div className="speed-bar">
          <span className="speed-bar-fill" style={{ width: '100%' }} />
        </div>
      </div>
      <p className="panel-note" dir="ltr">
        ≈ {num(Math.round(speedup / 1000) * 1000, 0)}× {strings.results.speedFaster}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Reference comparison
 * ------------------------------------------------------------------ */

export function ReferencePanel({
  id,
  point,
  loads,
}: {
  id: AirfoilId;
  point: OperatingPoint;
  loads: Loads;
}) {
  const { strings, num } = useI18n();
  const s = strings.results;
  const reference = lookupReference(id, point.alphaDeg, point.reynolds);

  if (!reference) {
    return (
      <div className="panel panel-muted">
        <div className="panel-head">
          <h3>{s.referenceTitle}</h3>
          <span className="panel-tag">{s.referenceNone}</span>
        </div>
        <p className="panel-note">{s.referenceNoneNote}</p>
      </div>
    );
  }

  const rows: Array<[string, number, number, number]> = [
    ['Cl', loads.cl, reference.cl, 3],
    ['Cd', loads.cd, reference.cd, 4],
  ];

  return (
    <div className="panel">
      <div className="panel-head">
        <h3>{s.referenceTitle}</h3>
        <span className="panel-tag is-warning">{s.referencePlaceholder}</span>
      </div>
      <table className="compare-table">
        <thead>
          <tr>
            <th />
            <th>{s.model}</th>
            <th>{s.reference}</th>
            <th>{s.delta}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, model, ref, digits]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td dir="ltr">{num(model, digits)}</td>
              <td dir="ltr">{num(ref, digits)}</td>
              <td dir="ltr" className="delta">
                {model - ref >= 0 ? '+' : '−'}
                {num(Math.abs(model - ref), digits)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="panel-note" dir="ltr">
        Re {formatRe(reference.reynolds)}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Contextual explanation
 * ------------------------------------------------------------------ */

export function EducationPanel({
  loads,
  point,
  fieldMode,
}: {
  loads: Loads;
  point: OperatingPoint;
  fieldMode: FieldMode;
}) {
  const { strings } = useI18n();
  const s = strings.results;

  // Most urgent thing on screen wins.
  const topic = !loads.inRange
    ? s.eduOutOfRange
    : loads.stalled
      ? s.eduStall
      : loads.stallMargin < 3
        ? s.eduNearStall
        : point.reynolds < 5e5
          ? s.eduLowRe
          : fieldMode === 'pressure'
            ? s.eduPressure
            : s.eduVelocity;

  return (
    <motion.div
      className="panel panel-edu"
      key={topic.title}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="panel-head">
        <h3>{topic.title}</h3>
        <span className="panel-tag">{s.eduTag}</span>
      </div>
      <p className="panel-body">{topic.body}</p>
    </motion.div>
  );
}
