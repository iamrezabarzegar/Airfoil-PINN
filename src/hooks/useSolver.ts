import { useEffect, useMemo, useRef, useState } from 'react';
import { AIRFOILS } from '../lib/airfoils';
import type { AirfoilId } from '../lib/airfoils';
import { integrateLoads, resampleLoop, solvePanels, surfaceCp } from '../lib/aero';
import type { SurfaceCp } from '../lib/aero';
import { computeLoads, VISCOUS_PROFILES } from '../lib/performance';
import type { Loads, OperatingPoint } from '../lib/performance';
import type { FieldResponse, PolarResponse, SolverResponse } from '../workers/solverWorker';

/** Panels used for the interactive single-point solve. */
const POINT_PANELS = 130;
/** Fewer panels for the field, which is sampled at thousands of stations. */
const FIELD_PANELS = 90;
const FIELD_W = 208;
const FIELD_H = 124;
const FIELD_BOUNDS = { x0: -0.62, x1: 1.74, y0: -0.68, y1: 0.68 };

/** Incidence stations for the polar sweep. */
const POLAR_ALPHAS = Array.from({ length: 41 }, (_, i) => -10 + i);

/** Slider dragging shouldn't queue a field solve per frame. */
const FIELD_DEBOUNCE = 180;

export interface PolarPoint {
  alphaDeg: number;
  cl: number;
  cd: number;
  stalled: boolean;
}

export interface SolverState {
  /** Solved instantly on the main thread. */
  loads: Loads;
  cp: SurfaceCp;
  /** Measured cost of the interactive solve, in milliseconds. */
  solveMs: number;
  field: FieldResponse | null;
  fieldPending: boolean;
  polar: PolarPoint[] | null;
}

export function useSolver(id: AirfoilId, point: OperatingPoint): SolverState {
  const workerRef = useRef<Worker | null>(null);
  // Separate counters: a queued field request must not invalidate an in-flight
  // polar sweep, which takes far longer to come back.
  const fieldToken = useRef(0);
  const polarToken = useRef(0);

  const [field, setField] = useState<FieldResponse | null>(null);
  const [fieldPending, setFieldPending] = useState(true);
  const [rawPolar, setRawPolar] = useState<PolarResponse | null>(null);

  useEffect(() => {
    const worker = new Worker(new URL('../workers/solverWorker.ts', import.meta.url), {
      type: 'module',
    });
    workerRef.current = worker;

    worker.onmessage = (event: MessageEvent<SolverResponse>) => {
      const data = event.data;
      // Ignore anything superseded while it was in flight.
      if (data.kind === 'field') {
        if (data.token !== fieldToken.current) return;
        setField(data);
        setFieldPending(false);
      } else {
        if (data.token !== polarToken.current) return;
        setRawPolar(data);
      }
    };

    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  /* ---- instant single-point solve ---- */

  const { loads, cp, solveMs } = useMemo(() => {
    const started = performance.now();
    const loop = resampleLoop(AIRFOILS[id].points, POINT_PANELS);
    const solution = solvePanels(loop, (point.alphaDeg * Math.PI) / 180);
    const { cm } = integrateLoads(solution);
    return {
      loads: computeLoads(solution.cl, cm, id, point),
      cp: surfaceCp(solution),
      solveMs: performance.now() - started,
    };
  }, [id, point]);

  /* ---- polar sweep, once per section ---- */

  useEffect(() => {
    const worker = workerRef.current;
    if (!worker) return;
    setRawPolar(null);
    polarToken.current += 1;
    worker.postMessage({
      kind: 'polar',
      token: polarToken.current,
      points: AIRFOILS[id].points,
      panels: FIELD_PANELS,
      alphasDeg: POLAR_ALPHAS,
    });
  }, [id]);

  /* ---- field, debounced against slider drags ---- */

  useEffect(() => {
    const worker = workerRef.current;
    if (!worker) return;
    setFieldPending(true);

    const timer = window.setTimeout(() => {
      fieldToken.current += 1;
      worker.postMessage({
        kind: 'field',
        token: fieldToken.current,
        points: AIRFOILS[id].points,
        alpha: (point.alphaDeg * Math.PI) / 180,
        panels: FIELD_PANELS,
        width: FIELD_W,
        height: FIELD_H,
        bounds: FIELD_BOUNDS,
      });
    }, FIELD_DEBOUNCE);

    return () => window.clearTimeout(timer);
  }, [id, point.alphaDeg]);

  /* ---- polar with the viscous layer applied ---- */

  const polar = useMemo<PolarPoint[] | null>(() => {
    if (!rawPolar) return null;
    const profile = VISCOUS_PROFILES[id];
    return rawPolar.alphasDeg.map((alphaDeg, i) => {
      const l = computeLoads(rawPolar.clInviscid[i], rawPolar.cm[i], id, {
        alphaDeg,
        reynolds: point.reynolds,
      });
      return {
        alphaDeg,
        cl: l.cl,
        cd: l.cd,
        stalled: Math.abs(alphaDeg) >= profile.alphaStallRef,
      };
    });
  }, [rawPolar, id, point.reynolds]);

  return { loads, cp, solveMs, field, fieldPending, polar };
}

export { FIELD_BOUNDS };
