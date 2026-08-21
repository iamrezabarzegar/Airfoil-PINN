import type { Strings } from './types';

/* Equations are language-independent; they live here once and are reused by fa.ts. */
export const EQ = {
  thickness: String.raw`y_t = 5t\left[\,0.2969\sqrt{\tfrac{x}{c}} - 0.1260\left(\tfrac{x}{c}\right) - 0.3516\left(\tfrac{x}{c}\right)^{2} + 0.2843\left(\tfrac{x}{c}\right)^{3} - 0.1015\left(\tfrac{x}{c}\right)^{4}\right]`,
  thickness12: String.raw`y_t = 0.6\left[\,0.2969\sqrt{\tfrac{x}{c}} - 0.1260\left(\tfrac{x}{c}\right) - 0.3516\left(\tfrac{x}{c}\right)^{2} + 0.2843\left(\tfrac{x}{c}\right)^{3} - 0.1015\left(\tfrac{x}{c}\right)^{4}\right]`,
  surfaces: String.raw`x_U = x,\quad y_U = +y_t \qquad\qquad x_L = x,\quad y_L = -y_t`,
  leRadius: String.raw`r_{LE} = 1.1019\,t^{2}c`,
  cosineSpacing: String.raw`\frac{x}{c} = \tfrac{1}{2}\left(1 - \cos\beta\right),\qquad \beta \in [\,0,\pi\,]`,
  thicknessFromTable: String.raw`t(x) = y_U(x) - y_L(x)`,
  camberFromTable: String.raw`y_c(x) = \tfrac{1}{2}\left[\,y_U(x) + y_L(x)\right]`,
  cp: String.raw`C_p = \frac{p - p_\infty}{\tfrac{1}{2}\rho_\infty V_\infty^{2}}`,
  cpCritical: String.raw`C_p^{*} = \frac{2}{\gamma M_\infty^{2}}\left[\left(\frac{2 + (\gamma-1)M_\infty^{2}}{\gamma+1}\right)^{\!\frac{\gamma}{\gamma-1}} - 1\right]`,
  reynolds: String.raw`Re = \frac{\rho V c}{\mu} = \frac{V c}{\nu}`,
  params4412: String.raw`m = 0.04,\qquad p = 0.40,\qquad t = 0.12`,
  camberLine: String.raw`y_c = \begin{cases} \dfrac{m}{p^{2}}\left(2px - x^{2}\right), & 0 \le x < p \\[8pt] \dfrac{m}{(1-p)^{2}}\left[(1-2p) + 2px - x^{2}\right], & p \le x \le 1 \end{cases}`,
  camberSlope: String.raw`\frac{dy_c}{dx} = \begin{cases} \dfrac{2m}{p^{2}}\left(p - x\right), & 0 \le x < p \\[8pt] \dfrac{2m}{(1-p)^{2}}\left(p - x\right), & p \le x \le 1 \end{cases}`,
  theta: String.raw`\theta = \arctan\!\left(\frac{dy_c}{dx}\right)`,
  camberedSurfaces: String.raw`\begin{aligned} x_U &= x - y_t\sin\theta, & \qquad y_U &= y_c + y_t\cos\theta \\[4pt] x_L &= x + y_t\sin\theta, & \qquad y_L &= y_c - y_t\cos\theta \end{aligned}`,

  /* Potential-flow relations — the same theory the diagram's panel solve uses. */
  laplace: String.raw`\nabla^{2}\phi = 0`,
  continuity: String.raw`\nabla\cdot\mathbf{V} = 0`,
  bernoulli: String.raw`p + \tfrac{1}{2}\rho V^{2} = \text{const}`,
  cpFromSpeed: String.raw`C_p = 1 - \left(\frac{V}{V_\infty}\right)^{2}`,
  circulation: String.raw`\Gamma = \oint_{C}\mathbf{V}\cdot d\mathbf{s}`,
  kuttaJoukowski: String.raw`L' = \rho_\infty V_\infty \Gamma`,
  liftCoefficient: String.raw`C_l = \dfrac{L'}{\tfrac{1}{2}\rho_\infty V_\infty^{2} c}`,
  thinAirfoil: String.raw`C_l = 2\pi\left(\alpha - \alpha_{L=0}\right)`,
  momentQuarterChord: String.raw`C_{m,c/4} = \tfrac{\pi}{4}\left(A_2 - A_1\right)`,
  sourcePanel: String.raw`\phi_s = \frac{\sigma}{2\pi}\ln r`,
  vortexPanel: String.raw`\phi_v = -\frac{\gamma}{2\pi}\,\theta`,
  kuttaCondition: String.raw`V_{t,\text{upper}}\big|_{TE} = V_{t,\text{lower}}\big|_{TE}`,
} as const;

/**
 * Formulae cycled through the language page's background layer. Kept to
 * single-line expressions — the piecewise `cases` blocks are too tall to read
 * as ambient decoration.
 */
export const AMBIENT_EQUATIONS: string[] = [
  EQ.thickness12,
  EQ.theta,
  EQ.camberedSurfaces,
  EQ.cp,
  EQ.reynolds,
  EQ.cosineSpacing,
  EQ.leRadius,
  EQ.thicknessFromTable,
  EQ.camberFromTable,
  EQ.cpCritical,
  EQ.laplace,
  EQ.continuity,
  EQ.bernoulli,
  EQ.cpFromSpeed,
  EQ.circulation,
  EQ.kuttaJoukowski,
  EQ.liftCoefficient,
  EQ.thinAirfoil,
  EQ.momentQuarterChord,
  EQ.sourcePanel,
  EQ.vortexPanel,
  EQ.kuttaCondition,
];

export const en: Strings = {
  dir: 'ltr',
  htmlLang: 'en',

  hero: {
    title: 'Welcome To Airfoil Simulator',
    sub1: 'Using PINN - CFD Hybrid Method For Simulation',
    sub2: 'Pressure Contour, Velocity Contour, Time Simulation And Much More!',
    chooseLanguage: 'Choose your language:',
  },

  langNames: { en: 'English', fa: 'فارسی' },

  parts: {
    leadingEdge: 'Leading edge',
    upperSurface: 'Upper surface',
    lowerSurface: 'Lower surface',
    trailingEdge: 'Trailing edge',
    chordLine: 'Chord line',
    camberLine: 'Mean camber line',
    stagnation: 'Stagnation point',
    suctionPeak: 'Suction peak',
    lift: 'Lift',
  },

  select: {
    kicker: 'Step 02 — Geometry',
    title: 'Choose an airfoil',
    subtitle:
      'Pick the section you want to simulate. Open the details of any section to read its geometry and design notes.',
    choose: 'Select',
    details: 'Details',
    detailsAria: 'Open details for {name}',
    viewGrid: 'Grid view — all four sections',
    viewCarousel: 'Carousel view — one section at a time',
    prev: 'Previous section',
    next: 'Next section',
  },

  workspace: {
    kicker: 'Step 03 — Workspace',
    title: 'Simulation workspace',
    subtitle: 'This is where the solver and its controls will live.',
  },

  results: {
    kicker: 'Step 03 — Results',
    demoNotice:
      'Demo data. Lift, moment and surface pressure are solved with a panel method; drag, stall and the uncertainty bands come from engineering correlations. Reference values are placeholders until the trained model is connected.',

    alpha: 'Angle of attack',
    reynolds: 'Reynolds number',

    cl: 'Lift coefficient',
    cd: 'Drag coefficient',
    cm: 'Moment coefficient',
    ld: 'Lift-to-drag ratio',
    ldNote: 'derived',

    fieldTitle: 'Flow field',
    pressure: 'Pressure',
    velocity: 'Velocity',
    fieldCp: 'Pressure coefficient, Cp',
    fieldSpeed: 'Velocity magnitude, V/V∞',
    fixedScale: 'fixed scale',
    solving: 'Solving…',

    cpTitle: 'Surface pressure distribution',
    upperSurface: 'Upper surface',
    lowerSurface: 'Lower surface',
    polarTitle: 'Polar sweep',
    sweeping: 'Sweeping the polar…',

    attached: 'Attached flow',
    nearStall: 'Approaching stall',
    stalled: 'Stalled',
    toStall: 'to stall',
    pastStall: 'past stall',

    confidenceTitle: 'Confidence',
    confidenceInRange:
      'Inside the range this model is characterised over. The bands on the coefficients above reflect the residual spread.',
    confidenceOutOfRange:
      'Outside the characterised range — the bands widen and the numbers should be read as indicative only.',

    speedTitle: 'Solve time',
    speedThis: 'This demo',
    speedCfd: 'Reference CFD',
    speedFaster: 'faster',

    referenceTitle: 'Reference comparison',
    referenceNone: 'none available',
    referenceNoneNote:
      'No reference dataset covers this section at these conditions. The model result above stands alone — treat it accordingly.',
    referencePlaceholder: 'placeholder data',
    model: 'Model',
    reference: 'Reference',
    delta: 'Δ',

    eduTag: 'context',
    eduStall: {
      title: 'Why lift just dropped',
      body: 'Past the stall angle the boundary layer can no longer follow the upper surface against the rising pressure, so it separates. The suction peak collapses, lift falls away and drag climbs sharply — which is why the polar curve turns over rather than continuing to rise.',
    },
    eduNearStall: {
      title: 'Close to the edge',
      body: 'Separation is already spreading forward from the trailing edge, which is what rounds the top of the lift curve. A few more degrees and the suction peak will collapse. Watch the drag figure climb well before lift peaks.',
    },
    eduLowRe: {
      title: 'What low Reynolds number changes',
      body: 'Reynolds number is the ratio of inertial to viscous forces. Below roughly half a million the boundary layer stays laminar over most of the chord, separates more readily, and often re-attaches as a bubble — so drag is higher and stall arrives earlier than the same section would show at flight Reynolds numbers.',
    },
    eduPressure: {
      title: 'Reading the pressure field',
      body: 'Cool regions are suction, where the flow has accelerated and static pressure has dropped; warm regions are above free-stream pressure. Most of the lift comes from the suction over the forward upper surface, not from pressure pushing up on the underside — the plot to the side shows exactly where.',
    },
    eduVelocity: {
      title: 'Reading the velocity field',
      body: 'The tracers follow the solved velocity field. Flow speeds up over the upper surface and slows underneath; the point at the nose where it stops entirely is the stagnation point. Bernoulli ties the two views together: where speed is high, pressure is low.',
    },
    eduOutOfRange: {
      title: 'Outside the validated envelope',
      body: 'This operating point sits beyond the range the model was characterised over, so its output is an extrapolation. The confidence figure drops and the uncertainty bands widen to reflect that — the shape of the result may still be useful, but the magnitudes should not be trusted.',
    },

    exportCsv: 'Export CSV',
    exportPng: 'Export image',

    single: 'Single',
    compare: 'Compare',
    compareTitle: 'Comparison mode',
    compareSecond: 'Second section',

    panels: 'points',
  },

  reader: {
    close: 'Close',
    figure: 'Fig. 1 — {code} at zero incidence, drawn to unit chord.',
    properties: 'Measured properties',
    propertyLabels: {
      maxThickness: 'Maximum thickness',
      maxCamber: 'Maximum camber',
      leRadius: 'Leading-edge radius',
      teGap: 'Trailing-edge gap',
      area: 'Section area',
      points: 'Defining points',
      definition: 'Definition',
    },
    definitionAnalytic: 'Closed form',
    definitionTabulated: 'Coordinate table',
    atChord: 'at {v} chord',
    footnotes: 'Notes',
    source: 'Source',
    none: '—',
  },

  aria: {
    toggleThemeToDark: 'Switch to dark theme',
    toggleThemeToLight: 'Switch to light theme',
    back: 'Back',
  },

  airfoils: {
    naca0012: {
      name: 'NACA 0012',
      tagline: 'Symmetric · 12% thick · the reference section',
      kicker: 'Four-digit series · 1933',
      chapter: 'Chapter I',
      lede:
        'The NACA 0012 is the closest thing aerodynamics has to a standard ruler. It is symmetric, twelve per cent thick, and defined entirely by a single polynomial — which is why it turns up in almost every textbook, every tunnel calibration, and every solver validation suite ever written.',
      sections: [
        {
          heading: 'Reading the digits',
          blocks: [
            {
              kind: 'p',
              text: 'The four digits are not a serial number. Each one is a geometric instruction.',
            },
            {
              kind: 'list',
              items: [
                'First digit — maximum camber as a percentage of chord. Here 0, so the section has no camber at all.',
                'Second digit — the chordwise position of that maximum camber, in tenths of chord. Also 0, since there is nothing to place.',
                'Last two digits — maximum thickness as a percentage of chord. Here 12, giving t = 0.12c.',
              ],
            },
            {
              kind: 'p',
              text: 'A section whose first two digits are zero is symmetric by construction: the mean camber line collapses onto the chord line, and the whole shape is described by its thickness distribution alone.',
            },
          ],
        },
        {
          heading: 'The thickness distribution',
          blocks: [
            {
              kind: 'p',
              text: 'Half the section thickness at any chordwise station is given by a five-term polynomial. The leading square-root term is what rounds the nose; the four polynomial terms taper the tail.',
            },
            { kind: 'eq', tex: EQ.thickness, tag: '1' },
            { kind: 'p', text: 'Substituting t = 0.12 collapses the leading factor to 0.6:' },
            { kind: 'eq', tex: EQ.thickness12, tag: '2' },
            {
              kind: 'p',
              text: 'Note that y_t is a half-thickness — the distance from the chord line out to the surface. The full thickness at any station is twice that.',
            },
          ],
        },
        {
          heading: 'From thickness to surface',
          blocks: [
            {
              kind: 'p',
              text: 'Because there is no camber line to rotate about, the two surfaces are simply mirror images across the chord:',
            },
            { kind: 'eq', tex: EQ.surfaces, tag: '3' },
            {
              kind: 'p',
              text: 'Cambered members of the same family need an extra rotation through θ = arctan(dy_c/dx), which tilts the thickness normal to the camber line. For the 0012 that angle is zero everywhere and the rotation drops out.',
            },
          ],
        },
        {
          heading: 'Edges',
          blocks: [
            { kind: 'p', text: 'The nose is a circular arc to leading order, with radius' },
            { kind: 'eq', tex: EQ.leRadius, tag: '4' },
            {
              kind: 'p',
              text: 'which comes to 1.59 per cent of chord for a twelve per cent section.',
            },
            {
              kind: 'p',
              text: 'The trailing edge is the one place the published polynomial is untidy. As written, the five coefficients sum to 0.0021 rather than zero, leaving the two surfaces about 0.0025c apart — finite thickness where the section ought to close to a point. Replacing the final coefficient −0.1015 with −0.1036 forces the tail shut exactly, at the cost of a hair of difference elsewhere. This page draws the original open-tail form, so the trailing-edge gap in the table below is that discrepancy, not a rendering error.',
            },
          ],
        },
        {
          heading: 'Point spacing',
          blocks: [
            {
              kind: 'p',
              text: 'Sampling x uniformly wastes points in the middle of the section and starves the nose, where curvature is highest. Cosine spacing fixes this by walking a half-circle instead:',
            },
            { kind: 'eq', tex: EQ.cosineSpacing, tag: '5' },
            {
              kind: 'p',
              text: 'Equal steps in β cluster naturally at both edges. The outline drawn here uses 141 stations per surface on that schedule.',
            },
          ],
        },
      ],
      footnotes: [
        'Jacobs, Ward & Pinkerton, “The characteristics of 78 related airfoil sections from tests in the variable-density wind tunnel”, NACA Report No. 460, 1933.',
        'The measured properties are computed from the coordinates actually drawn on this page, not quoted from a table.',
      ],
    },

    naca4412: {
      name: 'NACA 4412',
      tagline: 'Cambered · 12% thick · the general-aviation workhorse',
      kicker: 'Four-digit series · cambered',
      chapter: 'Chapter II',
      lede:
        'Add camber to the 0012 and you get the section that flew half of general aviation. The 4412 carries four per cent camber at forty per cent chord — enough to lift at zero incidence, which a symmetric section cannot do at all.',
      sections: [
        {
          heading: 'Reading the digits',
          blocks: [
            {
              kind: 'p',
              text: 'The same four-digit grammar as Chapter I, except that now every digit does something.',
            },
            {
              kind: 'list',
              items: [
                'First digit — maximum camber, 4 per cent of chord.',
                'Second digit — where that maximum sits, 4 tenths of chord.',
                'Last two digits — maximum thickness, 12 per cent of chord.',
              ],
            },
            { kind: 'eq', tex: EQ.params4412, tag: '6' },
          ],
        },
        {
          heading: 'Thickness, unchanged',
          blocks: [
            {
              kind: 'p',
              text: 'The thickness distribution is identical to the 0012 — same polynomial, same coefficients. Camber does not change how thick the section is, only where that thickness gets hung.',
            },
            { kind: 'eq', tex: EQ.thickness12, tag: '7' },
          ],
        },
        {
          heading: 'The mean camber line',
          blocks: [
            {
              kind: 'p',
              text: 'Camber is defined as two parabolic pieces meeting at the station of maximum camber, chosen so that both the line and its slope stay continuous across the join.',
            },
            { kind: 'eq', tex: EQ.camberLine, tag: '8' },
            {
              kind: 'p',
              text: 'Differentiating gives the local slope, and its arctangent gives the angle through which the thickness must be rotated.',
            },
            { kind: 'eq', tex: EQ.camberSlope, tag: '9' },
            { kind: 'eq', tex: EQ.theta, tag: '10' },
          ],
        },
        {
          heading: 'Offsetting perpendicular to the camber line',
          blocks: [
            {
              kind: 'p',
              text: 'This is the step that separates a cambered section from a symmetric one. Thickness is laid off perpendicular to the camber line rather than vertically, so each surface point shifts in x as well as in y.',
            },
            { kind: 'eq', tex: EQ.camberedSurfaces, tag: '11' },
            {
              kind: 'p',
              text: 'Set the camber to zero and the angle collapses with it: the sine term vanishes, the cosine term goes to one, and the equations degenerate back to the mirror-image case of Chapter I. That degeneracy is the whole reason the four-digit family is written this way.',
            },
          ],
        },
        {
          heading: 'What the camber buys',
          blocks: [
            {
              kind: 'p',
              text: 'A symmetric section makes no lift at zero angle of attack. The 4412 does — its zero-lift angle sits near minus four degrees, so the section is already working before the wing is pitched at all.',
            },
            {
              kind: 'p',
              text: 'The cost is a nose-down pitching moment that no longer vanishes, and a narrower band of incidence over which the section behaves at its best. This is the same geometry driving the exploded diagram on the language screen, where the chord line and the mean camber line are pulled out as separate parts.',
            },
          ],
        },
      ],
      footnotes: [
        'Jacobs, Ward & Pinkerton, “The characteristics of 78 related airfoil sections from tests in the variable-density wind tunnel”, NACA Report No. 460, 1933.',
        'The measured properties are computed from the coordinates actually drawn on this page, not quoted from a table.',
      ],
    },

    rae2822: {
      name: 'RAE 2822',
      tagline: 'Supercritical · transonic · no closed form',
      kicker: 'Royal Aircraft Establishment · transonic',
      chapter: 'Chapter III',
      lede:
        'The RAE 2822 has no equation. It was designed backwards — from a desired pressure distribution to the shape that would produce it — and the only honest way to define it is the coordinate table its designers published.',
      sections: [
        {
          heading: 'Why there is no formula',
          blocks: [
            {
              kind: 'p',
              text: 'The NACA series works forwards: pick digits, evaluate a polynomial, get a shape. Transonic design cannot work that way. What matters at Mach 0.7 is not the geometry but the pressure field it induces — specifically whether the supersonic pocket over the upper surface recompresses gently or slams shut in a strong shock.',
            },
            {
              kind: 'p',
              text: 'So the Royal Aircraft Establishment worked in the opposite direction, using hodograph methods in the Garabedian–Korn tradition: specify the velocity distribution you want, then solve for the contour that delivers it. The output of that process is a set of numbers, not a family of curves.',
            },
          ],
        },
        {
          heading: 'The coordinate table',
          blocks: [
            {
              kind: 'p',
              text: 'The section is distributed as 65 upper-surface and 65 lower-surface points on a shared chordwise schedule, meeting at the leading and trailing edges — 128 distinct stations in all. This page interpolates linearly between them.',
            },
            { kind: 'eq', tex: EQ.thicknessFromTable, tag: '12' },
            { kind: 'eq', tex: EQ.camberFromTable, tag: '13' },
            {
              kind: 'p',
              text: 'Both quantities in the table below are measured exactly this way, on a 4000-station sweep of the interpolated surfaces.',
            },
          ],
        },
        {
          heading: 'Rear loading',
          blocks: [
            {
              kind: 'p',
              text: 'Look at the underside aft of about seventy per cent chord: it turns concave, then sweeps back up to the trailing edge. That cusp is the defining feature of a supercritical section, and it is doing real work.',
            },
            {
              kind: 'p',
              text: 'A supercritical airfoil deliberately flattens its upper surface to keep the supersonic pocket weak. Flattening costs lift, so the design takes it back at the rear, where the concave underside turns the flow and loads the aft section. The result carries its lift well behind the quarter-chord — which is why supercritical wings run notably nose-down pitching moments.',
            },
          ],
        },
        {
          heading: 'Reading pressure at transonic speed',
          blocks: [
            { kind: 'p', text: 'The quantity that matters is the pressure coefficient,' },
            { kind: 'eq', tex: EQ.cp, tag: '14' },
            {
              kind: 'p',
              text: 'and the threshold that matters is the value it takes where the local flow first reaches Mach 1:',
            },
            { kind: 'eq', tex: EQ.cpCritical, tag: '15' },
            {
              kind: 'p',
              text: 'Anywhere the surface pressure falls below that critical value, the flow above the airfoil is supersonic. On a well-designed supercritical section that region is broad and shallow, and it closes through a weak shock rather than a strong one.',
            },
          ],
        },
        {
          heading: 'The validation case',
          blocks: [
            {
              kind: 'p',
              text: 'The RAE 2822 is probably the most-computed airfoil in the world, because AGARD published wind-tunnel data for it that became the standard transonic test case.',
            },
            {
              kind: 'list',
              items: [
                'Case 9 — M∞ = 0.734, α = 2.54°, Re = 6.5 × 10⁶. A weak upper-surface shock with attached flow behind it.',
                'Case 10 — M∞ = 0.754, α = 2.57°, Re = 6.2 × 10⁶. A stronger shock, with shock-induced separation that turbulence models still disagree about.',
              ],
            },
            {
              kind: 'p',
              text: 'Both sets of conditions are the wall-interference-corrected values, which is what most solvers actually run.',
            },
          ],
        },
      ],
      footnotes: [
        'Cook, McDonald & Firmin, “Aerofoil RAE 2822 — pressure distributions, and boundary layer and wake measurements”, AGARD Advisory Report No. 138, 1979.',
        'Coordinates as distributed by the UIUC Applied Aerodynamics Group airfoil database.',
      ],
    },

    e387: {
      name: 'Eppler E387',
      tagline: 'Low Reynolds number · inverse design · Richard Eppler',
      kicker: 'Laminar flow · separation bubble',
      chapter: 'Chapter IV',
      lede:
        'Below a Reynolds number of about half a million, air stops behaving the way the textbooks assume. The E387 was drawn for that regime — for sailplanes, model gliders and small unmanned aircraft, where the boundary layer is laminar over most of the section and separation is not a stall but a bubble.',
      sections: [
        {
          heading: 'Designed from the pressure side',
          blocks: [
            {
              kind: 'p',
              text: 'Richard Eppler’s method, like the RAE’s, runs backwards — but through conformal mapping rather than hodograph analysis. The designer prescribes a velocity distribution over the surface, segment by segment, and the method returns the contour that produces it. Eppler’s code coupled this to a boundary-layer solver, so the shape and the flow over it were designed together.',
            },
            {
              kind: 'p',
              text: 'There is no closed form here either. The section is a table: 61 points in Selig order, tracing one closed loop from the trailing edge, forward over the upper surface, around the nose, and back along the underside.',
            },
          ],
        },
        {
          heading: 'The laminar separation bubble',
          blocks: [
            {
              kind: 'p',
              text: 'At low Reynolds number a laminar boundary layer cannot survive an adverse pressure gradient. It separates. But the free shear layer it leaves behind trips to turbulence almost immediately, and turbulent flow can re-attach — so the flow lifts off, transitions, and lands back on the surface, enclosing a pocket of recirculating air.',
            },
            {
              kind: 'p',
              text: 'That pocket is the laminar separation bubble, and it is the central fact of low-Reynolds-number aerodynamics. A short bubble costs a little drag. A long one — or a bubble that never re-attaches — collapses the lift curve entirely. The E387’s upper surface is shaped to keep the bubble short and predictable across its design range.',
            },
            { kind: 'eq', tex: EQ.reynolds, tag: '16' },
            {
              kind: 'p',
              text: 'For a model glider with a 200 mm chord at 15 m/s in sea-level air, Re works out at roughly 2 × 10⁵ — squarely inside the range this section was drawn for.',
            },
          ],
        },
        {
          heading: 'The shape that follows',
          blocks: [
            {
              kind: 'p',
              text: 'Two features are worth finding on the outline. The first is the shallow concave stretch on the underside between roughly 5 and 25 per cent chord, where the surface dips below the chord line before recovering. The second is the long, gentle upper surface, which holds a mild favourable gradient well aft to keep the flow laminar as long as possible before letting it transition.',
            },
            {
              kind: 'p',
              text: 'Cambered sections of this kind carry their thickness forward and their camber aft; the measured stations below show exactly where.',
            },
          ],
        },
        {
          heading: 'Wind-tunnel legacy',
          blocks: [
            {
              kind: 'p',
              text: 'The E387 is the most thoroughly measured low-Reynolds-number section in the literature. It was run in NASA Langley’s Low-Turbulence Pressure Tunnel and across the UIUC low-speed programme, and the resulting datasets — taken in different facilities, on different models, at nominally identical conditions — became a cautionary study in their own right about how much low-Re measurements depend on the turbulence level of the tunnel itself.',
            },
            {
              kind: 'quote',
              text: 'A low-Reynolds-number airfoil is never measured alone; the tunnel is always part of the answer.',
            },
          ],
        },
      ],
      footnotes: [
        'Eppler, R., “Airfoil Design and Data”, Springer-Verlag, 1990.',
        'McGhee, Walker & Millard, “Experimental results for the Eppler 387 airfoil at low Reynolds numbers in the Langley Low-Turbulence Pressure Tunnel”, NASA TM-4062, 1988.',
        'Coordinates as distributed by the UIUC Applied Aerodynamics Group airfoil database.',
      ],
    },
  },
};
