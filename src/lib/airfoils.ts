/**
 * Airfoil geometry.
 *
 * Two kinds of section live here:
 *
 *  - NACA 4-digit sections, which have a closed-form thickness/camber
 *    definition and are generated on demand.
 *  - Tabulated sections (RAE 2822, Eppler E387), which were designed by
 *    inverse/hodograph methods and only exist as published coordinate sets.
 *
 * Every section is normalised to unit chord and stored in a single closed
 * loop ordered  TE -> upper surface -> LE -> lower surface -> TE  so that the
 * rest of the app can treat them identically.
 */

export type Point = readonly [number, number];

export type AirfoilId = 'naca0012' | 'naca4412' | 'rae2822' | 'e387';

/* ------------------------------------------------------------------ *
 * NACA 4-digit series
 * ------------------------------------------------------------------ */

/** Trailing edge left open by ~0.0021c — the coefficient as originally published. */
export const NACA_TE_OPEN = -0.1015;
/** Trailing edge forced closed at y_t = 0. */
export const NACA_TE_CLOSED = -0.1036;

export interface Naca4Params {
  /** Maximum camber as a fraction of chord (first digit / 100). */
  m: number;
  /** Chordwise position of maximum camber (second digit / 10). */
  p: number;
  /** Maximum thickness as a fraction of chord (last two digits / 100). */
  t: number;
}

/**
 * Half-thickness distribution:
 *   y_t = 5t[0.2969*sqrt(x) - 0.1260x - 0.3516x^2 + 0.2843x^3 + a4*x^4]
 */
export function naca4Thickness(x: number, t: number, a4: number = NACA_TE_OPEN): number {
  return (
    5 *
    t *
    (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x * x * x + a4 * x * x * x * x)
  );
}

/** Mean camber line. Symmetric sections (m = 0 or p = 0) return 0 everywhere. */
export function naca4Camber(x: number, m: number, p: number): number {
  if (m === 0 || p === 0) return 0;
  return x < p
    ? (m / (p * p)) * (2 * p * x - x * x)
    : (m / ((1 - p) * (1 - p))) * (1 - 2 * p + 2 * p * x - x * x);
}

/** dy_c/dx — used to rotate the thickness normal to the camber line. */
export function naca4Slope(x: number, m: number, p: number): number {
  if (m === 0 || p === 0) return 0;
  return x < p
    ? ((2 * m) / (p * p)) * (p - x)
    : ((2 * m) / ((1 - p) * (1 - p))) * (p - x);
}

/** Leading-edge radius of a 4-digit section: r_LE = 1.1019 t^2 c. */
export function naca4LeRadius(t: number): number {
  return 1.1019 * t * t;
}

/**
 * Build a closed 4-digit section. Cosine spacing clusters points at the
 * leading and trailing edges where curvature is highest.
 */
export function generateNaca4(
  { m, p, t }: Naca4Params,
  n = 140,
  a4: number = NACA_TE_OPEN,
): Point[] {
  const xs: number[] = [];
  for (let i = 0; i <= n; i++) {
    const beta = (i / n) * Math.PI;
    xs.push(0.5 * (1 - Math.cos(beta)));
  }

  const upper: Point[] = [];
  const lower: Point[] = [];

  for (const x of xs) {
    const yt = naca4Thickness(x, t, a4);
    const yc = naca4Camber(x, m, p);
    const th = Math.atan(naca4Slope(x, m, p));
    const sin = Math.sin(th);
    const cos = Math.cos(th);
    upper.push([x - yt * sin, yc + yt * cos]);
    lower.push([x + yt * sin, yc - yt * cos]);
  }

  // TE -> LE over the top, then LE -> TE underneath (drop the duplicated LE point).
  return [...upper].reverse().concat(lower.slice(1));
}

/* ------------------------------------------------------------------ *
 * Tabulated sections
 *
 * Source: UIUC Applied Aerodynamics Group airfoil coordinate database
 * (https://m-selig.ae.illinois.edu/ads/coord_database.html).
 * ------------------------------------------------------------------ */

/** RAE 2822 upper surface, LE -> TE (65 points). */
const RAE2822_UPPER: readonly Point[] = [
  [0.0, 0.0], [0.000602, 0.003165], [0.002408, 0.006306], [0.005412, 0.009416],
  [0.009607, 0.01248], [0.014984, 0.015489], [0.02153, 0.018441], [0.029228, 0.021348],
  [0.03806, 0.024219], [0.048005, 0.027062], [0.059039, 0.029874], [0.071136, 0.032644],
  [0.084265, 0.03536], [0.098396, 0.038011], [0.113495, 0.040585], [0.129524, 0.043071],
  [0.146447, 0.045457], [0.164221, 0.047729], [0.182803, 0.049874], [0.20215, 0.051885],
  [0.222215, 0.053753], [0.242949, 0.05547], [0.264302, 0.057026], [0.286222, 0.058414],
  [0.308658, 0.059629], [0.331555, 0.06066], [0.354858, 0.061497], [0.37851, 0.062133],
  [0.402455, 0.062562], [0.426635, 0.062779], [0.450991, 0.062774], [0.475466, 0.06253],
  [0.5, 0.062029], [0.524534, 0.061254], [0.549009, 0.060194], [0.573365, 0.058845],
  [0.597545, 0.057218], [0.62149, 0.055344], [0.645142, 0.053258], [0.668445, 0.050993],
  [0.691342, 0.048575], [0.713778, 0.046029], [0.735698, 0.043377], [0.757051, 0.040641],
  [0.777785, 0.037847], [0.79785, 0.035017], [0.817197, 0.032176], [0.835779, 0.029347],
  [0.853553, 0.026554], [0.870476, 0.023817], [0.886505, 0.021153], [0.901604, 0.01858],
  [0.915735, 0.016113], [0.928864, 0.013769], [0.940961, 0.011562], [0.951995, 0.009508],
  [0.96194, 0.007622], [0.970772, 0.005915], [0.97847, 0.004401], [0.985016, 0.003092],
  [0.990393, 0.002001], [0.994588, 0.001137], [0.997592, 0.00051], [0.999398, 0.000128],
  [1.0, 0.0],
];

/** RAE 2822 lower surface, LE -> TE (65 points). */
const RAE2822_LOWER: readonly Point[] = [
  [0.0, 0.0], [0.000602, -0.00316], [0.002408, -0.006308], [0.005412, -0.009443],
  [0.009607, -0.012559], [0.014984, -0.015649], [0.02153, -0.018707], [0.029228, -0.021722],
  [0.03806, -0.024685], [0.048005, -0.027586], [0.059039, -0.030416], [0.071136, -0.03317],
  [0.084265, -0.035843], [0.098396, -0.038431], [0.113495, -0.040929], [0.129524, -0.043326],
  [0.146447, -0.04561], [0.164221, -0.047773], [0.182803, -0.049805], [0.20215, -0.051694],
  [0.222215, -0.053427], [0.242949, -0.054994], [0.264302, -0.056376], [0.286222, -0.057547],
  [0.308658, -0.058459], [0.331555, -0.059046], [0.354858, -0.059236], [0.37851, -0.058974],
  [0.402455, -0.058224], [0.426635, -0.056979], [0.450991, -0.055257], [0.475466, -0.053099],
  [0.5, -0.050563], [0.524534, -0.047719], [0.549009, -0.044642], [0.573365, -0.041397],
  [0.597545, -0.038043], [0.62149, -0.034631], [0.645142, -0.031207], [0.668445, -0.027814],
  [0.691342, -0.024495], [0.713778, -0.021289], [0.735698, -0.018232], [0.757051, -0.015357],
  [0.777785, -0.01269], [0.79785, -0.010244], [0.817197, -0.008027], [0.835779, -0.006048],
  [0.853553, -0.004314], [0.870476, -0.002829], [0.886505, -0.001592], [0.901604, -0.0006],
  [0.915735, 0.000157], [0.928864, 0.000694], [0.940961, 0.001033], [0.951995, 0.001197],
  [0.96194, 0.001212], [0.970772, 0.001112], [0.97847, 0.000935], [0.985016, 0.000719],
  [0.990393, 0.000497], [0.994588, 0.000296], [0.997592, 0.000137], [0.999398, 0.000035],
  [1.0, 0.0],
];

/** Eppler E387, Selig order: TE -> upper -> LE -> lower -> TE (61 points). */
const E387_LOOP: readonly Point[] = [
  [1.0, 0.0], [0.99677, 0.00043], [0.98729, 0.0018], [0.97198, 0.00423],
  [0.95128, 0.00763], [0.92554, 0.01184], [0.8951, 0.01679], [0.86035, 0.02242],
  [0.82183, 0.02866], [0.78007, 0.0354], [0.73567, 0.04249], [0.68922, 0.04975],
  [0.64136, 0.05696], [0.59272, 0.0639], [0.54394, 0.0702], [0.49549, 0.07546],
  [0.44767, 0.07936], [0.40077, 0.08173], [0.35505, 0.08247], [0.31078, 0.08156],
  [0.26813, 0.07908], [0.22742, 0.07529], [0.18906, 0.07037], [0.15345, 0.06448],
  [0.12094, 0.05775], [0.09185, 0.05033], [0.06643, 0.04238], [0.04493, 0.03408],
  [0.02748, 0.02562], [0.01423, 0.01726], [0.00519, 0.00931], [0.00044, 0.00234],
  [0.00091, -0.00286], [0.00717, -0.00682], [0.0189, -0.01017], [0.03596, -0.01265],
  [0.05827, -0.01425], [0.08569, -0.015], [0.118, -0.01502], [0.1549, -0.01441],
  [0.19599, -0.01329], [0.24083, -0.01177], [0.28892, -0.00998], [0.33968, -0.00804],
  [0.39252, -0.00605], [0.44679, -0.0041], [0.50182, -0.00228], [0.55694, -0.00065],
  [0.61147, 0.00074], [0.66472, 0.00186], [0.71602, 0.00268], [0.76475, 0.0032],
  [0.81027, 0.00342], [0.85202, 0.00337], [0.88944, 0.00307], [0.92205, 0.00258],
  [0.94942, 0.00196], [0.97118, 0.00132], [0.98705, 0.00071], [0.99674, 0.00021],
  [1.0, 0.0],
];

/** Splice two LE -> TE surfaces into the canonical TE -> LE -> TE loop. */
function joinSurfaces(upperLeToTe: readonly Point[], lowerLeToTe: readonly Point[]): Point[] {
  return [...upperLeToTe].reverse().concat(lowerLeToTe.slice(1));
}

/* ------------------------------------------------------------------ *
 * Derived geometry
 * ------------------------------------------------------------------ */

export interface Surfaces {
  /** Upper surface ordered LE -> TE, x strictly increasing. */
  upper: Point[];
  /** Lower surface ordered LE -> TE, x strictly increasing. */
  lower: Point[];
}

/** Split the closed loop at its leading edge (the minimum-x point). */
export function splitSurfaces(loop: readonly Point[]): Surfaces {
  let leIdx = 0;
  for (let i = 1; i < loop.length; i++) {
    if (loop[i][0] < loop[leIdx][0]) leIdx = i;
  }
  return {
    upper: loop.slice(0, leIdx + 1).reverse(),
    lower: loop.slice(leIdx),
  };
}

/** Linear interpolation on an x-ascending polyline. */
function interpAt(pts: readonly Point[], x: number): number {
  if (pts.length === 0) return 0;
  if (x <= pts[0][0]) return pts[0][1];
  const last = pts[pts.length - 1];
  if (x >= last[0]) return last[1];

  let lo = 0;
  let hi = pts.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (pts[mid][0] <= x) lo = mid;
    else hi = mid;
  }
  const [x0, y0] = pts[lo];
  const [x1, y1] = pts[hi];
  const span = x1 - x0;
  return span === 0 ? y0 : y0 + ((x - x0) / span) * (y1 - y0);
}

export interface AirfoilMetrics {
  /** Maximum thickness as a fraction of chord. */
  maxThickness: number;
  /** Chordwise station of maximum thickness. */
  maxThicknessAt: number;
  /** Maximum camber as a fraction of chord (signed). */
  maxCamber: number;
  /** Chordwise station of maximum camber. */
  maxCamberAt: number;
  /** Trailing-edge gap, y_upper - y_lower at x = 1. */
  teGap: number;
  /** Enclosed section area, normalised by c^2. */
  area: number;
}

/**
 * Measure a section directly from its coordinates, so quoted numbers always
 * agree with the shape actually being drawn.
 */
export function computeMetrics(loop: readonly Point[]): AirfoilMetrics {
  const { upper, lower } = splitSurfaces(loop);

  const samples = 4000;
  let maxThickness = 0;
  let maxThicknessAt = 0;
  let maxCamber = 0;
  let maxCamberAt = 0;

  for (let i = 0; i <= samples; i++) {
    const x = i / samples;
    const yu = interpAt(upper, x);
    const yl = interpAt(lower, x);
    const thickness = yu - yl;
    const camber = (yu + yl) / 2;
    if (thickness > maxThickness) {
      maxThickness = thickness;
      maxThicknessAt = x;
    }
    if (Math.abs(camber) > Math.abs(maxCamber)) {
      maxCamber = camber;
      maxCamberAt = x;
    }
  }

  // Shoelace formula over the closed loop.
  let twiceArea = 0;
  for (let i = 0; i < loop.length; i++) {
    const [x0, y0] = loop[i];
    const [x1, y1] = loop[(i + 1) % loop.length];
    twiceArea += x0 * y1 - x1 * y0;
  }

  return {
    maxThickness,
    maxThicknessAt,
    maxCamber,
    maxCamberAt,
    teGap: interpAt(upper, 1) - interpAt(lower, 1),
    area: Math.abs(twiceArea) / 2,
  };
}

/* ------------------------------------------------------------------ *
 * SVG path helpers
 * ------------------------------------------------------------------ */

export interface Placement {
  /** Chord length in view units. */
  chord: number;
  /** View-space x of the leading edge. */
  originX: number;
  /** View-space y of the chord line. */
  originY: number;
}

/** Project a unit-chord section into view space and emit a closed SVG path. */
export function toSvgPath(pts: readonly Point[], place: Placement): string {
  let d = '';
  for (let i = 0; i < pts.length; i++) {
    const x = place.originX + pts[i][0] * place.chord;
    const y = place.originY - pts[i][1] * place.chord;
    d += `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)} `;
  }
  return `${d.trim()} Z`;
}

/** Quarter-chord point in view space — the pivot for angle-of-attack rotation. */
export function quarterChord(pts: readonly Point[], place: Placement): { x: number; y: number } {
  const { upper, lower } = splitSurfaces(pts);
  const yc = (interpAt(upper, 0.25) + interpAt(lower, 0.25)) / 2;
  return {
    x: place.originX + 0.25 * place.chord,
    y: place.originY - yc * place.chord,
  };
}

/* ------------------------------------------------------------------ *
 * Registry
 * ------------------------------------------------------------------ */

export interface AirfoilDef {
  id: AirfoilId;
  /** Language-independent designation, e.g. "NACA 0012". */
  code: string;
  /** Closed loop, TE -> upper -> LE -> lower -> TE, unit chord. */
  points: Point[];
  metrics: AirfoilMetrics;
  /** True when the shape comes from a formula rather than a coordinate table. */
  analytic: boolean;
  /** Leading-edge radius / c, where a closed form exists. */
  leRadius?: number;
  /** Where the definition comes from. */
  provenance: string;
}

function define(def: Omit<AirfoilDef, 'metrics'>): AirfoilDef {
  return { ...def, metrics: computeMetrics(def.points) };
}

export const NACA0012_PARAMS: Naca4Params = { m: 0, p: 0, t: 0.12 };
export const NACA4412_PARAMS: Naca4Params = { m: 0.04, p: 0.4, t: 0.12 };

export const AIRFOILS: Record<AirfoilId, AirfoilDef> = {
  naca0012: define({
    id: 'naca0012',
    code: 'NACA 0012',
    points: generateNaca4(NACA0012_PARAMS),
    analytic: true,
    leRadius: naca4LeRadius(NACA0012_PARAMS.t),
    provenance: 'NACA 4-digit series, closed form',
  }),
  naca4412: define({
    id: 'naca4412',
    code: 'NACA 4412',
    points: generateNaca4(NACA4412_PARAMS),
    analytic: true,
    leRadius: naca4LeRadius(NACA4412_PARAMS.t),
    provenance: 'NACA 4-digit series, closed form',
  }),
  rae2822: define({
    id: 'rae2822',
    code: 'RAE 2822',
    points: joinSurfaces(RAE2822_UPPER, RAE2822_LOWER),
    analytic: false,
    provenance: 'UIUC airfoil database — 129 published points',
  }),
  e387: define({
    id: 'e387',
    code: 'Eppler E387',
    points: [...E387_LOOP],
    analytic: false,
    provenance: 'UIUC airfoil database — 61 published points',
  }),
};

export const AIRFOIL_ORDER: AirfoilId[] = ['naca0012', 'naca4412', 'rae2822', 'e387'];

/** Cambered section driving the exploded diagram on the language page. */
export const DECOR_AIRFOIL: Point[] = AIRFOILS.naca4412.points;

/* ------------------------------------------------------------------ *
 * Exploded view
 *
 * Splits a section into the pieces an engineering drawing would call out,
 * each with the direction it travels when the assembly comes apart.
 * ------------------------------------------------------------------ */

export type PartId =
  | 'leadingEdge'
  | 'upperSurface'
  | 'lowerSurface'
  | 'trailingEdge'
  | 'chordLine'
  | 'camberLine';

export interface ExplodedPart {
  id: PartId;
  /** Open SVG path in view coordinates. */
  d: string;
  /** Unit-ish vector the piece travels along when exploded. */
  dir: readonly [number, number];
  /** Point the label's leader line points at, in view coordinates. */
  anchor: { x: number; y: number };
}

/** Chordwise extent treated as "nose" and "tail" rather than open surface. */
const NOSE_END = 0.07;
const TAIL_START = 0.93;

function polyline(pts: readonly Point[], place: Placement): string {
  return pts
    .map(([x, y], i) => {
      const vx = place.originX + x * place.chord;
      const vy = place.originY - y * place.chord;
      return `${i === 0 ? 'M' : 'L'}${vx.toFixed(2)} ${vy.toFixed(2)}`;
    })
    .join(' ');
}

function centroid(pts: readonly Point[], place: Placement): { x: number; y: number } {
  let sx = 0;
  let sy = 0;
  for (const [x, y] of pts) {
    sx += x;
    sy += y;
  }
  const n = pts.length || 1;
  return {
    x: place.originX + (sx / n) * place.chord,
    y: place.originY - (sy / n) * place.chord,
  };
}

export function buildExplodedParts(loop: readonly Point[], place: Placement): ExplodedPart[] {
  const { upper, lower } = splitSurfaces(loop);

  const noseUpper = upper.filter(([x]) => x <= NOSE_END);
  const noseLower = lower.filter(([x]) => x <= NOSE_END);
  // Trace the nose from the upper shoulder, round the leading edge, to the lower shoulder.
  const nose = [...noseUpper].reverse().concat(noseLower.slice(1));

  const upperMid = upper.filter(([x]) => x >= NOSE_END && x <= TAIL_START);
  const lowerMid = lower.filter(([x]) => x >= NOSE_END && x <= TAIL_START);

  const tailUpper = upper.filter(([x]) => x >= TAIL_START);
  const tailLower = lower.filter(([x]) => x >= TAIL_START);
  const tail = [...tailUpper].concat([...tailLower].reverse().slice(1));

  const chord: Point[] = [
    [0, 0],
    [1, 0],
  ];

  const camber: Point[] = [];
  for (let i = 0; i <= 80; i++) {
    const x = i / 80;
    camber.push([x, (interpAtSurface(upper, x) + interpAtSurface(lower, x)) / 2]);
  }

  /* Four of the six pieces share roughly the same chordwise centre, so the
     directions are fanned out to six distinct angles — otherwise their
     call-out labels land on top of each other. */
  return [
    { id: 'leadingEdge', d: polyline(nose, place), dir: [-1, -0.1], anchor: centroid(nose, place) },
    { id: 'upperSurface', d: polyline(upperMid, place), dir: [0.45, -1], anchor: centroid(upperMid, place) },
    { id: 'lowerSurface', d: polyline(lowerMid, place), dir: [0.45, 1], anchor: centroid(lowerMid, place) },
    { id: 'trailingEdge', d: polyline(tail, place), dir: [1, 0.1], anchor: centroid(tail, place) },
    { id: 'camberLine', d: polyline(camber, place), dir: [-0.75, -1], anchor: centroid(camber, place) },
    { id: 'chordLine', d: polyline(chord, place), dir: [-0.75, 1], anchor: centroid(chord, place) },
  ];
}

/** Exposed for the exploded builder; same linear scheme used by computeMetrics. */
function interpAtSurface(pts: readonly Point[], x: number): number {
  return interpAt(pts, x);
}
