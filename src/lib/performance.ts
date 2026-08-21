/**
 * Viscous layer on top of the panel solve.
 *
 * The panel method in `aero.ts` is exact for inviscid, incompressible flow, but
 * that means it produces no drag at all (d'Alembert) and no stall — lift just
 * keeps climbing with incidence. This module supplies the missing physics with
 * standard engineering correlations:
 *
 *  - skin friction from the turbulent flat-plate law, scaled by a thickness
 *    form factor;
 *  - separation from a Kirchhoff-style attached-fraction model, which is what
 *    rounds the lift curve over and drops it past stall;
 *  - an uncertainty band that widens as the operating point leaves the range
 *    the model is trustworthy over.
 *
 * These are ENGINEERING MODELS, not solved results, and the UI labels them as
 * such. Only the inviscid quantities (Cl from circulation, Cp, Cm) come out of
 * an actual solve.
 */

import type { AirfoilId } from './airfoils';

export interface OperatingPoint {
  alphaDeg: number;
  reynolds: number;
}

export interface ViscousProfile {
  /** Incidence at which lift peaks, in degrees, at the reference Reynolds number. */
  alphaStallRef: number;
  /** Maximum thickness ratio, used by the drag form factor. */
  thickness: number;
  /** Logistic width of the separation transition, in degrees. */
  stallWidth: number;
  /** Extra profile drag from the design point, e.g. laminar bubbles at low Re. */
  dragOffset: number;
  /** Reynolds window this section is characterised over. */
  validRe: readonly [number, number];
}

/** Reynolds number the stall angles above are quoted at. */
const REFERENCE_RE = 3e6;

/**
 * Separation is already spreading before lift peaks, so the logistic centre
 * sits above the quoted stall angle — that offset is what rounds the top of the
 * lift curve instead of letting it run straight into a corner.
 */
const SEPARATION_OFFSET = 2;

export const VISCOUS_PROFILES: Record<AirfoilId, ViscousProfile> = {
  naca0012: {
    alphaStallRef: 15.5,
    thickness: 0.12,
    stallWidth: 2.2,
    dragOffset: 0,
    validRe: [3e5, 9e6],
  },
  naca4412: {
    alphaStallRef: 14.5,
    thickness: 0.12,
    stallWidth: 2.3,
    dragOffset: 0.0004,
    validRe: [3e5, 9e6],
  },
  rae2822: {
    alphaStallRef: 13.5,
    thickness: 0.121,
    stallWidth: 2.0,
    dragOffset: 0.0002,
    validRe: [1e6, 9e6],
  },
  // Low-Reynolds section: stalls early, carries separation-bubble drag, and is
  // characterised far below the others.
  e387: {
    alphaStallRef: 11,
    thickness: 0.091,
    stallWidth: 1.7,
    dragOffset: 0.0016,
    validRe: [6e4, 1e6],
  },
};

/** Incidence window this model is meant to be trusted inside. */
export const VALID_ALPHA = [-8, 14] as const;

/** Turbulent flat-plate skin friction (Prandtl–Schlichting, 1/7-power form). */
export function skinFriction(reynolds: number): number {
  return 0.074 / Math.pow(Math.max(reynolds, 1e4), 0.2);
}

/** Thickness form factor for a 2D section. */
export function formFactor(thickness: number): number {
  return 1 + 2 * thickness + 60 * Math.pow(thickness, 4);
}

/** Stall onset moves to higher incidence as Reynolds number rises. */
export function stallAngle(profile: ViscousProfile, reynolds: number): number {
  const shift = 1.8 * Math.log10(Math.max(reynolds, 1e4) / REFERENCE_RE);
  return profile.alphaStallRef + Math.max(-4, Math.min(2.5, shift));
}

/**
 * Fraction of the upper surface still attached, as a smooth logistic. 1 is
 * fully attached; it falls through the stall and keeps dropping beyond it.
 */
export function attachedFraction(
  alphaDeg: number,
  profile: ViscousProfile,
  reynolds: number,
): number {
  const centre = stallAngle(profile, reynolds) + SEPARATION_OFFSET;
  return 1 / (1 + Math.exp((Math.abs(alphaDeg) - centre) / profile.stallWidth));
}

export interface Loads {
  /** Lift coefficient after the separation correction. */
  cl: number;
  /** Lift coefficient straight out of the panel solve. */
  clInviscid: number;
  cd: number;
  cm: number;
  /** Lift-to-drag ratio. */
  ld: number;
  /** Kirchhoff attached fraction, 1 = fully attached. */
  attachment: number;
  stalled: boolean;
  /** Degrees remaining before stall onset; negative once past it. */
  stallMargin: number;
  uncertainty: { cl: number; cd: number; cm: number };
  /** 0–1, folds separation and distance from the validated window together. */
  confidence: number;
  inRange: boolean;
}

/**
 * Combine the solved inviscid coefficients with the viscous corrections.
 * `clInviscid` and `cm` come from the panel solve; everything else is modelled.
 */
export function computeLoads(
  clInviscid: number,
  cmInviscid: number,
  id: AirfoilId,
  point: OperatingPoint,
): Loads {
  const profile = VISCOUS_PROFILES[id];
  const f = attachedFraction(point.alphaDeg, profile, point.reynolds);

  // Kirchhoff/Helmholtz separated-flow factor: 1 when attached, 1/4 when fully
  // separated, which is what gives the lift curve its rounded peak and drop.
  const separationFactor = Math.pow((1 + Math.sqrt(f)) / 2, 2);
  const cl = clInviscid * separationFactor;

  const cd0 = 2 * skinFriction(point.reynolds) * formFactor(profile.thickness) + profile.dragOffset;
  // Profile-drag rise with loading, plus a large penalty once flow separates.
  const cd = cd0 + 0.0045 * cl * cl + (1 - f) * 0.28;

  // Separation unloads the aft section, pushing the moment further nose-down.
  const cm = cmInviscid - (1 - f) * 0.05;

  const onset = stallAngle(profile, point.reynolds);
  const stallMargin = onset - Math.abs(point.alphaDeg);

  const [aLo, aHi] = VALID_ALPHA;
  const [reLo, reHi] = profile.validRe;
  const inRange =
    point.alphaDeg >= aLo &&
    point.alphaDeg <= aHi &&
    point.reynolds >= reLo &&
    point.reynolds <= reHi;

  // How far outside the validated window we are, as a 0–1 penalty.
  const alphaOver = Math.max(0, point.alphaDeg - aHi, aLo - point.alphaDeg) / 6;
  const reOver =
    Math.max(0, Math.log10(point.reynolds / reHi), Math.log10(reLo / point.reynolds)) / 0.6;
  const excursion = Math.min(1, Math.hypot(alphaOver, reOver));

  // Separation is the dominant source of model error, so it drives the band.
  const separationPenalty = 1 - f;
  const spread = 0.02 + 0.16 * separationPenalty + 0.1 * excursion;

  const uncertainty = {
    cl: Math.abs(cl) * spread + 0.008,
    cd: cd * (spread + 0.06) + 0.0004,
    cm: Math.abs(cm) * spread + 0.004,
  };

  return {
    cl,
    clInviscid,
    cd,
    cm,
    ld: cd > 1e-6 ? cl / cd : 0,
    attachment: f,
    // Stalled means past the lift peak, which is the quoted stall angle.
    stalled: Math.abs(point.alphaDeg) >= onset,
    stallMargin,
    uncertainty,
    confidence: Math.max(0, Math.min(1, 1 - 0.75 * separationPenalty - 0.5 * excursion)),
    inRange,
  };
}
