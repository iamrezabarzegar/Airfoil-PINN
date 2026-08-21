import { useEffect, useMemo, useRef } from 'react';
import type { AirfoilId } from '../../lib/airfoils';
import { AIRFOILS } from '../../lib/airfoils';
import type { FieldMode } from '../../lib/colormap';
import { fieldColor, fieldDomain, rgbCss } from '../../lib/colormap';
import type { FieldResponse } from '../../workers/solverWorker';
import { useTheme } from '../../app/ThemeContext';
import { useI18n } from '../../i18n/LanguageContext';
import { usePrefersReducedMotion } from '../../hooks/useSequence';

const PARTICLE_COUNT = 900;
/** Chord lengths travelled per second at free-stream speed. */
const ADVECT_RATE = 0.42;
const MAX_AGE = 3.4;

interface FieldViewerProps {
  id: AirfoilId;
  alphaDeg: number;
  field: FieldResponse | null;
  pending: boolean;
  mode: FieldMode;
}

/**
 * Two stacked canvases: a static contour repainted only when a new field
 * arrives, and a particle layer advected through that field every frame. The
 * section itself is drawn on top, masking the region the solver left as NaN.
 */
export function FieldViewer({ id, alphaDeg, field, pending, mode }: FieldViewerProps) {
  const { theme } = useTheme();
  const { strings, num } = useI18n();
  const reducedMotion = usePrefersReducedMotion();

  const contourRef = useRef<HTMLCanvasElement>(null);
  const flowRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const outline = AIRFOILS[id].points;

  /* ---- contour ---- */

  useEffect(() => {
    const canvas = contourRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap || !field) return;

    const rect = wrap.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Paint the grid at its own resolution, then let the canvas scale it up —
    // smooth interpolation for free and no per-pixel work at display size.
    const src = document.createElement('canvas');
    src.width = field.width;
    src.height = field.height;
    const srcCtx = src.getContext('2d');
    if (!srcCtx) return;

    const image = srcCtx.createImageData(field.width, field.height);
    const values = mode === 'pressure' ? field.cp : field.speed;

    for (let i = 0; i < values.length; i++) {
      const k = i * 4;
      const value = values[i];
      if (Number.isNaN(value)) {
        image.data[k + 3] = 0;
        continue;
      }
      const [r, g, b] = fieldColor(value, mode, theme);
      image.data[k] = r;
      image.data[k + 1] = g;
      image.data[k + 2] = b;
      image.data[k + 3] = 255;
    }
    srcCtx.putImageData(image, 0, 0);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
  }, [field, mode, theme]);

  /* ---- particle advection ---- */

  useEffect(() => {
    const canvas = flowRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap || !field || reducedMotion) return;

    const rect = wrap.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x0, x1, y0, y1 } = field.bounds;
    const spanX = x1 - x0;
    const spanY = y1 - y0;

    const toCanvasX = (x: number) => ((x - x0) / spanX) * canvas.width;
    const toCanvasY = (y: number) => ((y1 - y) / spanY) * canvas.height;

    /** Bilinear sample of the velocity grid; null inside the body. */
    const sample = (x: number, y: number): [number, number] | null => {
      const gx = ((x - x0) / spanX) * (field.width - 1);
      const gy = ((y1 - y) / spanY) * (field.height - 1);
      if (gx < 0 || gy < 0 || gx > field.width - 1 || gy > field.height - 1) return null;

      const i0 = Math.floor(gx);
      const j0 = Math.floor(gy);
      const i1 = Math.min(i0 + 1, field.width - 1);
      const j1 = Math.min(j0 + 1, field.height - 1);
      const fx = gx - i0;
      const fy = gy - j0;

      const idx = (i: number, j: number) => j * field.width + i;
      const a = idx(i0, j0);
      const b = idx(i1, j0);
      const c = idx(i0, j1);
      const d = idx(i1, j1);

      if (Number.isNaN(field.speed[a]) || Number.isNaN(field.speed[d])) return null;

      const lerp = (arr: Float32Array) =>
        arr[a] * (1 - fx) * (1 - fy) + arr[b] * fx * (1 - fy) + arr[c] * (1 - fx) * fy + arr[d] * fx * fy;

      return [lerp(field.u), lerp(field.v)];
    };

    interface Particle {
      x: number;
      y: number;
      age: number;
      life: number;
    }

    const spawn = (p: Particle, seedAge: boolean) => {
      p.x = x0 + Math.random() * spanX * 0.35;
      p.y = y0 + Math.random() * spanY;
      p.life = MAX_AGE * (0.5 + Math.random() * 0.5);
      // Staggered ages on first fill, so the loop never has a visible restart.
      p.age = seedAge ? Math.random() * p.life : 0;
    };

    const particles: Particle[] = Array.from({ length: PARTICLE_COUNT }, () => {
      const p: Particle = { x: 0, y: 0, age: 0, life: 0 };
      spawn(p, true);
      return p;
    });

    const ink = theme === 'dark' ? 'rgba(249, 249, 249, 0.78)' : 'rgba(16, 16, 18, 0.72)';

    let raf = 0;
    let last = performance.now();

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      // Erase a slice of alpha rather than painting over: the streaks fade out
      // but the layer stays transparent, so the contour beneath shows through.
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.11)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(1, dpr * 0.85);
      ctx.lineCap = 'round';
      ctx.beginPath();

      for (const p of particles) {
        const velocity = sample(p.x, p.y);
        p.age += dt;

        if (!velocity || p.age > p.life || p.x > x1 || p.y < y0 || p.y > y1) {
          spawn(p, false);
          continue;
        }

        const nx = p.x + velocity[0] * ADVECT_RATE * dt;
        const ny = p.y + velocity[1] * ADVECT_RATE * dt;

        ctx.moveTo(toCanvasX(p.x), toCanvasY(p.y));
        ctx.lineTo(toCanvasX(nx), toCanvasY(ny));

        p.x = nx;
        p.y = ny;
      }

      ctx.stroke();
      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [field, theme, reducedMotion]);

  /* ---- section silhouette, in field coordinates ---- */

  const silhouette = useMemo(() => {
    const bounds = field?.bounds ?? { x0: -0.62, x1: 1.74, y0: -0.68, y1: 0.68 };
    const spanX = bounds.x1 - bounds.x0;
    const spanY = bounds.y1 - bounds.y0;
    const rad = (-alphaDeg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    return outline
      .map(([x, y], i) => {
        // Rotate about the quarter chord so the drawing matches the solve.
        const dx = x - 0.25;
        const px = 0.25 + dx * cos - y * sin;
        const py = dx * sin + y * cos;
        const vx = ((px - bounds.x0) / spanX) * 100;
        const vy = ((bounds.y1 - py) / spanY) * 100;
        return `${i === 0 ? 'M' : 'L'}${vx.toFixed(3)} ${vy.toFixed(3)}`;
      })
      .join(' ')
      .concat(' Z');
  }, [outline, alphaDeg, field]);

  const domain = fieldDomain(mode);
  const label = mode === 'pressure' ? strings.results.fieldCp : strings.results.fieldSpeed;

  const ticks = useMemo(() => {
    const out: number[] = [];
    const steps = 4;
    for (let i = 0; i <= steps; i++) out.push(domain.min + ((domain.max - domain.min) * i) / steps);
    return out;
  }, [domain]);

  const gradient = useMemo(() => {
    const stops: string[] = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const value = domain.min + (domain.max - domain.min) * t;
      stops.push(`${rgbCss(fieldColor(value, mode, theme))} ${(t * 100).toFixed(1)}%`);
    }
    return `linear-gradient(to right, ${stops.join(', ')})`;
  }, [domain, mode, theme]);

  return (
    <div className="field">
      <div className="field-canvas" ref={wrapRef}>
        <canvas className="field-layer" ref={contourRef} />
        <canvas className="field-layer field-flow" ref={flowRef} />

        <svg className="field-outline" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d={silhouette} vectorEffect="non-scaling-stroke" />
        </svg>

        {pending && <div className="field-pending">{strings.results.solving}</div>}
      </div>

      <div className="colorbar">
        <div className="colorbar-head">
          <span className="colorbar-label">{label}</span>
          <span className="colorbar-note">{strings.results.fixedScale}</span>
        </div>
        <div className="colorbar-ramp" style={{ background: gradient }} />
        <div className="colorbar-ticks">
          {ticks.map((t) => (
            <span key={t}>{num(t, 1)}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
