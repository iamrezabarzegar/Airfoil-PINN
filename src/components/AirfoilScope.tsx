import { useMemo } from 'react';
import type { Placement, Point } from '../lib/airfoils';
import { quarterChord, toSvgPath } from '../lib/airfoils';

/**
 * Faint background formulae. The section sweeps through roughly 26–60% of the
 * scope height, so the marks are kept above and below that band to stay clear
 * of the outline.
 */
const EQUATION_MARKS = [
  { text: 'y_t = 5t[0.2969√x − 0.1260x − 0.3516x² + 0.2843x³ − 0.1015x⁴]', size: 11, top: '4%', left: '3%' },
  { text: 'x_U = x − y_t sinθ,  y_U = y_c + y_t cosθ', size: 10.5, top: '15%', left: '12%' },
  { text: 'C_p = (p − p∞) / ½ρ∞V∞²', size: 11, top: '68%', left: '2%' },
  { text: 'E387 — conformal inverse design, tabulated', size: 10.5, top: '80%', left: '11%' },
] as const;

const DEFAULT_PLACEMENT: Placement = { chord: 420, originX: 60, originY: 210 };

interface AirfoilScopeProps {
  points: Point[];
  /** Sweep the section through an angle-of-attack cycle. */
  animate?: boolean;
  /** Draw the faint formula layer. */
  equations?: boolean;
  /** Draw the graph-paper backdrop. */
  grid?: boolean;
  className?: string;
  placement?: Placement;
  viewBox?: string;
  strokeWidth?: number;
}

export function AirfoilScope({
  points,
  animate = false,
  equations = false,
  grid = true,
  className = '',
  placement = DEFAULT_PLACEMENT,
  viewBox = '0 0 560 400',
  strokeWidth = 3,
}: AirfoilScopeProps) {
  const { d, pivot } = useMemo(
    () => ({
      d: toSvgPath(points, placement),
      pivot: quarterChord(points, placement),
    }),
    [points, placement],
  );

  return (
    <div className={`scope ${className}`.trim()}>
      {grid && <div className="scope-grid" />}

      {equations && (
        <div className="scope-equations" aria-hidden="true">
          {EQUATION_MARKS.map((eq) => (
            // The mark is placed with a logical offset so it hugs whichever edge
            // of the scope is on-screen, while the formula itself stays LTR.
            <div
              key={eq.text}
              className="eq"
              style={{ top: eq.top, insetInlineStart: eq.left, fontSize: `${eq.size}px` }}
            >
              <span dir="ltr">{eq.text}</span>
            </div>
          ))}
        </div>
      )}

      <svg viewBox={viewBox} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <g
          className={animate ? 'airfoil-group is-sweeping' : 'airfoil-group'}
          style={{ transformOrigin: `${pivot.x}px ${pivot.y}px` }}
        >
          <path className="airfoil" d={d} strokeWidth={strokeWidth} />
        </g>
      </svg>
    </div>
  );
}
