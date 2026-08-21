import { useMemo, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';
import type { SurfaceCp } from '../../lib/aero';
import { PRESSURE_HEX, SUCTION_HEX } from '../../lib/colormap';
import { useI18n } from '../../i18n/LanguageContext';

const W = 560;
const H = 300;
const PAD = { top: 18, right: 20, bottom: 34, left: 46 };

interface CpPlotProps {
  cp: SurfaceCp;
}

/**
 * Chordwise pressure distribution, plotted the way the textbooks do it: the Cp
 * axis is inverted, so suction is up and the leading-edge peak reads as a peak.
 */
export function CpPlot({ cp }: CpPlotProps) {
  const { strings, num } = useI18n();
  const svgRef = useRef<SVGSVGElement>(null);
  const [hoverX, setHoverX] = useState<number | null>(null);

  const bounds = useMemo(() => {
    let lo = -1.6;
    let hi = 1.05;
    for (const p of [...cp.upper, ...cp.lower]) {
      if (p.cp < lo) lo = p.cp;
      if (p.cp > hi) hi = p.cp;
    }
    return { lo: Math.floor(lo * 2) / 2 - 0.1, hi: Math.ceil(hi * 2) / 2 };
  }, [cp]);

  const sx = (x: number) => PAD.left + x * (W - PAD.left - PAD.right);
  // Inverted: the most negative Cp sits at the top of the frame.
  const sy = (v: number) =>
    PAD.top + ((v - bounds.lo) / (bounds.hi - bounds.lo)) * (H - PAD.top - PAD.bottom);

  const path = (pts: { x: number; cp: number }[]) =>
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.x).toFixed(2)} ${sy(p.cp).toFixed(2)}`).join(' ');

  const yTicks = useMemo(() => {
    const out: number[] = [];
    const step = bounds.hi - bounds.lo > 4 ? 1 : 0.5;
    for (let v = Math.ceil(bounds.lo / step) * step; v <= bounds.hi; v += step) {
      out.push(Number(v.toFixed(2)));
    }
    return out;
  }, [bounds]);

  const nearest = useMemo(() => {
    if (hoverX === null) return null;
    const pick = (pts: { x: number; cp: number }[]) =>
      pts.reduce((best, p) => (Math.abs(p.x - hoverX) < Math.abs(best.x - hoverX) ? p : best), pts[0]);
    if (!cp.upper.length || !cp.lower.length) return null;
    return { upper: pick(cp.upper), lower: pick(cp.lower) };
  }, [hoverX, cp]);

  const onMove = (event: ReactMouseEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const localX = ((event.clientX - rect.left) / rect.width) * W;
    const t = (localX - PAD.left) / (W - PAD.left - PAD.right);
    setHoverX(t < 0 || t > 1 ? null : t);
  };

  return (
    <div className="chart">
      <div className="chart-head">
        <h3 className="chart-title">{strings.results.cpTitle}</h3>
        <div className="chart-legend">
          <span className="legend-item">
            <i className="legend-swatch" style={{ background: SUCTION_HEX }} />
            {strings.results.upperSurface}
          </span>
          <span className="legend-item">
            <i className="legend-swatch" style={{ background: PRESSURE_HEX }} />
            {strings.results.lowerSurface}
          </span>
        </div>
      </div>

      <div className="chart-frame">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="chart-svg"
          onMouseMove={onMove}
          onMouseLeave={() => setHoverX(null)}
        >
          {yTicks.map((v) => (
            <g key={v}>
              <line className="grid-line" x1={PAD.left} y1={sy(v)} x2={W - PAD.right} y2={sy(v)} />
              <text className="axis-text" x={PAD.left - 8} y={sy(v)} textAnchor="end" dy="3.5">
                {num(v, 1)}
              </text>
            </g>
          ))}

          {[0, 0.25, 0.5, 0.75, 1].map((x) => (
            <text key={x} className="axis-text" x={sx(x)} y={H - PAD.bottom + 18} textAnchor="middle">
              {num(x, 2)}
            </text>
          ))}

          {/* Cp = 0 datum */}
          <line className="axis-line" x1={PAD.left} y1={sy(0)} x2={W - PAD.right} y2={sy(0)} />

          {/* Inline style, not the stroke attribute — the .series rule would win. */}
          <path className="series" d={path(cp.lower)} style={{ stroke: PRESSURE_HEX }} />
          <path className="series" d={path(cp.upper)} style={{ stroke: SUCTION_HEX }} />

          {nearest && hoverX !== null && (
            <g className="crosshair">
              <line x1={sx(hoverX)} y1={PAD.top} x2={sx(hoverX)} y2={H - PAD.bottom} />
              <circle cx={sx(nearest.upper.x)} cy={sy(nearest.upper.cp)} r="4.5" fill={SUCTION_HEX} />
              <circle cx={sx(nearest.lower.x)} cy={sy(nearest.lower.cp)} r="4.5" fill={PRESSURE_HEX} />
            </g>
          )}

          <text className="axis-title" x={(W + PAD.left) / 2} y={H - 4} textAnchor="middle">
            x/c
          </text>
          <text className="axis-title" x={6} y={PAD.top - 6} textAnchor="start">
            Cp
          </text>
        </svg>

        {nearest && hoverX !== null && (
          <div
            className="chart-tip"
            style={{ insetInlineStart: `${(sx(hoverX) / W) * 100}%` }}
          >
            <div className="tip-head">x/c {num(hoverX, 3)}</div>
            <div className="tip-row">
              <i style={{ background: SUCTION_HEX }} />
              {num(nearest.upper.cp, 3)}
            </div>
            <div className="tip-row">
              <i style={{ background: PRESSURE_HEX }} />
              {num(nearest.lower.cp, 3)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
