import { useMemo, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';
import type { PolarPoint } from '../../hooks/useSolver';
import { useI18n } from '../../i18n/LanguageContext';

const W = 560;
const H = 300;
const PAD = { top: 18, right: 20, bottom: 34, left: 48 };

export type PolarAxis = 'alpha' | 'drag';

interface PolarPlotProps {
  polar: PolarPoint[] | null;
  alphaDeg: number;
  axis: PolarAxis;
  onAxisChange: (axis: PolarAxis) => void;
  stallAngle: number;
}

/**
 * Trend context for the current operating point: the whole swept curve with the
 * live selection marked on it, and the stalled region shaded so the drop-off
 * has a visible cause rather than appearing as a kink.
 */
export function PolarPlot({ polar, alphaDeg, axis, onAxisChange, stallAngle }: PolarPlotProps) {
  const { strings, num } = useI18n();
  const svgRef = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<PolarPoint | null>(null);

  const scales = useMemo(() => {
    if (!polar || polar.length === 0) return null;
    const xs = polar.map((p) => (axis === 'alpha' ? p.alphaDeg : p.cd));
    const ys = polar.map((p) => p.cl);
    const xLo = Math.min(...xs);
    const xHi = Math.max(...xs);
    const yLo = Math.min(...ys);
    const yHi = Math.max(...ys);
    const padY = (yHi - yLo) * 0.08;
    return { xLo, xHi, yLo: yLo - padY, yHi: yHi + padY };
  }, [polar, axis]);

  if (!polar || !scales) {
    return (
      <div className="chart">
        <div className="chart-head">
          <h3 className="chart-title">{strings.results.polarTitle}</h3>
        </div>
        <div className="chart-frame is-empty">{strings.results.sweeping}</div>
      </div>
    );
  }

  const sx = (v: number) =>
    PAD.left + ((v - scales.xLo) / (scales.xHi - scales.xLo || 1)) * (W - PAD.left - PAD.right);
  const sy = (v: number) =>
    H - PAD.bottom - ((v - scales.yLo) / (scales.yHi - scales.yLo || 1)) * (H - PAD.top - PAD.bottom);

  const xOf = (p: PolarPoint) => (axis === 'alpha' ? p.alphaDeg : p.cd);

  const line = polar
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(xOf(p)).toFixed(2)} ${sy(p.cl).toFixed(2)}`)
    .join(' ');

  // Nearest swept station to the live selection.
  const current = polar.reduce((best, p) =>
    Math.abs(p.alphaDeg - alphaDeg) < Math.abs(best.alphaDeg - alphaDeg) ? p : best,
  );

  const tickValues = (lo: number, hi: number, count: number) =>
    Array.from({ length: count + 1 }, (_, i) => lo + ((hi - lo) * i) / count);

  const onMove = (event: ReactMouseEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const localX = ((event.clientX - rect.left) / rect.width) * W;
    if (localX < PAD.left || localX > W - PAD.right) {
      setHover(null);
      return;
    }
    setHover(
      polar.reduce((best, p) =>
        Math.abs(sx(xOf(p)) - localX) < Math.abs(sx(xOf(best)) - localX) ? p : best,
      ),
    );
  };

  return (
    <div className="chart">
      <div className="chart-head">
        <h3 className="chart-title">{strings.results.polarTitle}</h3>
        <div className="chart-switch" role="group">
          <button
            type="button"
            className={axis === 'alpha' ? 'is-active' : ''}
            onClick={() => onAxisChange('alpha')}
          >
            Cl–α
          </button>
          <button
            type="button"
            className={axis === 'drag' ? 'is-active' : ''}
            onClick={() => onAxisChange('drag')}
          >
            Cl–Cd
          </button>
        </div>
      </div>

      <div className="chart-frame">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="chart-svg"
          onMouseMove={onMove}
          onMouseLeave={() => setHover(null)}
        >
          {/* Stalled band, only meaningful on the incidence axis. */}
          {axis === 'alpha' && stallAngle < scales.xHi && (
            <rect
              className="stall-band"
              x={sx(stallAngle)}
              y={PAD.top}
              width={Math.max(0, sx(scales.xHi) - sx(stallAngle))}
              height={H - PAD.top - PAD.bottom}
            />
          )}

          {tickValues(scales.yLo, scales.yHi, 4).map((v) => (
            <g key={`y${v}`}>
              <line className="grid-line" x1={PAD.left} y1={sy(v)} x2={W - PAD.right} y2={sy(v)} />
              <text className="axis-text" x={PAD.left - 8} y={sy(v)} textAnchor="end" dy="3.5">
                {num(v, 2)}
              </text>
            </g>
          ))}

          {tickValues(scales.xLo, scales.xHi, 4).map((v) => (
            <text
              key={`x${v}`}
              className="axis-text"
              x={sx(v)}
              y={H - PAD.bottom + 18}
              textAnchor="middle"
            >
              {num(v, axis === 'alpha' ? 0 : 3)}
            </text>
          ))}

          <path className="series" d={line} />

          {/* Live operating point. */}
          <circle className="marker-halo" cx={sx(xOf(current))} cy={sy(current.cl)} r="9" />
          <circle className="marker-dot" cx={sx(xOf(current))} cy={sy(current.cl)} r="5" />

          {hover && (
            <g className="crosshair">
              <line x1={sx(xOf(hover))} y1={PAD.top} x2={sx(xOf(hover))} y2={H - PAD.bottom} />
              <circle className="hover-dot" cx={sx(xOf(hover))} cy={sy(hover.cl)} r="4.5" />
            </g>
          )}

          <text className="axis-title" x={(W + PAD.left) / 2} y={H - 4} textAnchor="middle">
            {axis === 'alpha' ? 'α (deg)' : 'Cd'}
          </text>
          <text className="axis-title" x={6} y={PAD.top - 6} textAnchor="start">
            Cl
          </text>
        </svg>

        {hover && (
          <div className="chart-tip" style={{ insetInlineStart: `${(sx(xOf(hover)) / W) * 100}%` }}>
            <div className="tip-head">α {num(hover.alphaDeg, 0)}°</div>
            <div className="tip-row">Cl {num(hover.cl, 3)}</div>
            <div className="tip-row">Cd {num(hover.cd, 4)}</div>
          </div>
        )}
      </div>
    </div>
  );
}
