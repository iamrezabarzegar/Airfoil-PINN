/**
 * Colour ramps for the field contours.
 *
 * Two jobs, two rules (per the dataviz method):
 *  - velocity magnitude is a MAGNITUDE, so it gets a sequential single-hue ramp
 *    running light→dark against the surface;
 *  - pressure coefficient has a meaningful zero, so it gets a DIVERGING ramp —
 *    two hues with a neutral midpoint pinned to Cp = 0.
 *
 * The two poles are the same validated pair the Cp plot uses: cool = suction,
 * warm = positive pressure. Both passed all six palette checks on the #000 and
 * #FFF surfaces (CVD ΔE 19.3 protan, normal-vision ΔE 23.4).
 */

export type RGB = readonly [number, number, number];

export const SUCTION_HEX = '#449CC4';
export const PRESSURE_HEX = '#CC7B33';

/** Fixed across every section and operating point, so views stay comparable. */
export const CP_DOMAIN = { min: -2, max: 1 } as const;
export const SPEED_DOMAIN = { min: 0, max: 1.8 } as const;

interface Ramp {
  low: RGB;
  mid: RGB;
  high: RGB;
}

/** Sequential velocity ramp, one cool hue, oriented against the surface. */
const SPEED_RAMP: Record<'dark' | 'light', Ramp> = {
  dark: { low: [10, 22, 32], mid: [46, 123, 160], high: [176, 224, 243] },
  light: { low: [234, 244, 249], mid: [79, 163, 200], high: [16, 58, 78] },
};

/**
 * Diverging pressure ramp. Most of the domain sits near Cp = 0, so the neutral
 * midpoint has to be a *readable* grey rather than the surface colour —
 * otherwise the far field disappears into the background and only the extremes
 * are visible.
 */
const CP_RAMP: Record<'dark' | 'light', Ramp> = {
  dark: { low: [68, 156, 196], mid: [96, 98, 102], high: [204, 123, 51] },
  light: { low: [68, 156, 196], mid: [190, 190, 188], high: [204, 123, 51] },
};

function mix(a: RGB, b: RGB, t: number): RGB {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Sequential lookup: 0 → low, 0.5 → mid, 1 → high. */
export function speedColor(value: number, theme: 'dark' | 'light'): RGB {
  const ramp = SPEED_RAMP[theme];
  const t = clamp01((value - SPEED_DOMAIN.min) / (SPEED_DOMAIN.max - SPEED_DOMAIN.min));
  return t < 0.5 ? mix(ramp.low, ramp.mid, t * 2) : mix(ramp.mid, ramp.high, (t - 0.5) * 2);
}

/**
 * Diverging lookup with the neutral pinned to Cp = 0 rather than to the middle
 * of the domain, which is asymmetric.
 */
export function cpColor(value: number, theme: 'dark' | 'light'): RGB {
  const ramp = CP_RAMP[theme];
  const v = Math.max(CP_DOMAIN.min, Math.min(CP_DOMAIN.max, value));
  if (v < 0) return mix(ramp.mid, ramp.low, v / CP_DOMAIN.min);
  return mix(ramp.mid, ramp.high, v / CP_DOMAIN.max);
}

export type FieldMode = 'pressure' | 'velocity';

export function fieldColor(value: number, mode: FieldMode, theme: 'dark' | 'light'): RGB {
  return mode === 'pressure' ? cpColor(value, theme) : speedColor(value, theme);
}

export function fieldDomain(mode: FieldMode): { min: number; max: number } {
  return mode === 'pressure' ? CP_DOMAIN : SPEED_DOMAIN;
}

export const rgbCss = (c: RGB) => `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
