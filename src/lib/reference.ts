import type { AirfoilId } from './airfoils';

/**
 * Reference comparison data.
 *
 * PLACEHOLDER. These curves are stand-ins with realistic shape and magnitude so
 * the comparison UI can be built and reviewed; they are NOT measured data and
 * must be replaced when the real CFD/experimental source is wired up. The UI
 * labels every value fed from here as unverified.
 *
 * Only two sections carry a set, deliberately — the other two exercise the
 * "no reference available" fallback.
 */

export interface ReferencePoint {
  alphaDeg: number;
  cl: number;
  cd: number;
}

export interface ReferenceSet {
  /** Reynolds number the set is quoted at. */
  reynolds: number;
  /** Tolerance, in decades, before the set is considered inapplicable. */
  reynoldsTolerance: number;
  points: ReferencePoint[];
}

export const REFERENCE_SETS: Partial<Record<AirfoilId, ReferenceSet>> = {
  naca0012: {
    reynolds: 3e6,
    reynoldsTolerance: 0.35,
    points: [
      { alphaDeg: -8, cl: -0.86, cd: 0.009 },
      { alphaDeg: -4, cl: -0.44, cd: 0.0068 },
      { alphaDeg: 0, cl: 0.0, cd: 0.0061 },
      { alphaDeg: 4, cl: 0.44, cd: 0.0068 },
      { alphaDeg: 8, cl: 0.86, cd: 0.009 },
      { alphaDeg: 12, cl: 1.24, cd: 0.014 },
      { alphaDeg: 14, cl: 1.4, cd: 0.019 },
      { alphaDeg: 16, cl: 1.52, cd: 0.029 },
    ],
  },
  naca4412: {
    reynolds: 3e6,
    reynoldsTolerance: 0.35,
    points: [
      { alphaDeg: -8, cl: -0.38, cd: 0.0125 },
      { alphaDeg: -4, cl: 0.05, cd: 0.0085 },
      { alphaDeg: 0, cl: 0.48, cd: 0.0072 },
      { alphaDeg: 4, cl: 0.9, cd: 0.0083 },
      { alphaDeg: 8, cl: 1.28, cd: 0.011 },
      { alphaDeg: 12, cl: 1.58, cd: 0.0175 },
      { alphaDeg: 14, cl: 1.66, cd: 0.0245 },
      { alphaDeg: 16, cl: 1.6, cd: 0.04 },
    ],
  },
};

export interface ReferenceLookup {
  cl: number;
  cd: number;
  reynolds: number;
}

/**
 * Interpolate the reference set at the requested incidence, or return null when
 * no set applies — which is the majority case and the one the UI must handle
 * gracefully.
 */
export function lookupReference(
  id: AirfoilId,
  alphaDeg: number,
  reynolds: number,
): ReferenceLookup | null {
  const set = REFERENCE_SETS[id];
  if (!set) return null;

  if (Math.abs(Math.log10(reynolds / set.reynolds)) > set.reynoldsTolerance) return null;

  const pts = set.points;
  if (alphaDeg < pts[0].alphaDeg || alphaDeg > pts[pts.length - 1].alphaDeg) return null;

  for (let i = 1; i < pts.length; i++) {
    if (alphaDeg <= pts[i].alphaDeg) {
      const a = pts[i - 1];
      const b = pts[i];
      const t = (alphaDeg - a.alphaDeg) / (b.alphaDeg - a.alphaDeg || 1);
      return {
        cl: a.cl + t * (b.cl - a.cl),
        cd: a.cd + t * (b.cd - a.cd),
        reynolds: set.reynolds,
      };
    }
  }
  return null;
}
