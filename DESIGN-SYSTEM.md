# Design & build reference — Airfoil Simulator

A record of what was installed, which skills were used and how, and every
front-end / UI / UX pattern in this project — written so it can be lifted into
other builds.

---

## 1. Stack & installations

### Runtime dependencies

```bash
npm i react react-dom katex framer-motion animejs
npm i -D typescript vite @vitejs/plugin-react @types/react @types/react-dom @types/katex
```

| Package | Version | What it actually does here |
|---|---|---|
| `react` / `react-dom` | ^19.1 | UI |
| `vite` | ^6 | dev server, build, **Web Worker bundling**, code-splitting |
| `katex` | ^0.16 | real maths typesetting (book modal + ambient equation layer) |
| `framer-motion` | ^12.42 | page transitions, staggered reveals, 3D coverflow, spring-driven tilt |
| `animejs` | ^4.5 | the multi-phase engineering timeline on page 1 |

**No Tailwind, no component library.** Plain CSS with custom properties. That was
a deliberate choice — see §2.3.

### Skills installed

```bash
# github.com clone timed out; the codeload tarball worked
curl -sSL -o uiux.tar.gz https://codeload.github.com/nextlevelbuilder/ui-ux-pro-max-skill/tar.gz/refs/heads/main
tar --force-local -xzf uiux.tar.gz          # --force-local: Windows C:\ paths look like remote hosts to tar
cp -r ui-ux-pro-max-skill-main/.claude/skills/* <project>/.claude/skills/
```

Ships 7 skills: `ui-ux-pro-max`, `design`, `design-system`, `ui-styling`,
`brand`, `banner-design`, `slides`. The first is the one with the searchable
database (84 styles, 192 palettes, 98 UX guidelines, GSAP motion presets) driven
by a Python CLI.

`dataviz` was already available as a bundled skill. **21st.dev** was already
connected as an MCP server — no install needed.

### Environment gotchas (Windows + OneDrive)

| Problem | Fix |
|---|---|
| npm registry set to `registry.npmmirror.com`, unreachable | project-local `.npmrc` pinning `registry=https://registry.npmjs.org/` |
| `node_modules` inside OneDrive gets sync-locked | junction to `C:\devstore\...` (note: npm **replaces** the junction on install — it still worked, but don't rely on it surviving) |
| `git clone` from github.com timing out | fetch the codeload tarball with `curl` instead |
| `tar` refusing `C:/...` paths | `tar --force-local` |

---

## 2. How the skills were actually used

### 2.1 `ui-ux-pro-max` — motion and interaction parameters

```bash
python .claude/skills/ui-ux-pro-max/scripts/search.py \
  "engineering simulation tool dark technical" --design-system --motion 7
```

**What I took:** the motion tier guidance — expo-out easing
`cubic-bezier(0.16, 1, 0.3, 1)`, 500–800 ms for page-level transitions,
150–300 ms for hover, press-scale ≈ 0.97, and a hard requirement to honour
`prefers-reduced-motion`. Those became the `--ease-out` / `--ease-spring` tokens
and every duration in the stylesheet.

**What I rejected:** its recommended colour palette (a slate/green SaaS scheme).
This project already had an established monochrome identity (`#000` / `#F9F9F9`).

> **The reusable lesson:** a design-intelligence skill supplies *parameters*, not
> your design language. Take its easing curves, durations, spacing scales and
> accessibility rules; keep your own palette and typography if you already have
> one. Adopting everything wholesale is how projects end up looking generic.

### 2.2 `dataviz` — the chart procedure (used on page 3)

This one has a strict order and I followed it literally:

1. **Pick the form from the data's job.** Magnitude → sequential. Polarity (a
   meaningful zero) → diverging. Identity → categorical. Single headline → a stat
   tile, *not* a chart. That's why Cl/Cd/Cm/L/D are big numbers, not a bar chart.
2. **Assign colour by job.** Velocity magnitude → sequential single hue. Cp (has a
   real zero) → diverging, two hues + neutral midpoint. The two Cp curves →
   categorical pair.
3. **VALIDATE — run the script, never eyeball.**
   ```bash
   node .claude/skills/.../dataviz/scripts/validate_palette.js "#449CC4,#CC7B33" --mode dark --surface "#000000"
   ```
   My first three candidates **failed** the lightness band (dark mode wants OKLCH
   L in 0.48–0.67; I'd picked colours at L ≈ 0.72–0.78). Iterating landed on
   `#449CC4` + `#CC7B33`, which passes all six checks on **both** `#000` and
   `#FFF` — CVD ΔE 19.3 (protan), normal-vision ΔE 23.4, contrast ≥ 3:1.
4. **Mark specs.** 2px lines, ≥8px markers, recessive grid, thin marks.
5. **Hover layer by default.** Crosshair + tooltip on both line charts.
6. **Accessibility pass.** Legend present for ≥2 series, never colour alone.
7. **Render it and look at it.** The validator checks colour, not layout.

Step 7 is not optional — it's how I caught the mirrored contour and the
silhouette/mask mismatch.

### 2.3 21st.dev — used as reference, deliberately not installed

Searched the catalogue for `toggle group / segmented control / carousel`. Good
patterns, but every result installs via `npx shadcn@latest add ...`, which drags
in **Tailwind + Radix + the shadcn file conventions**. This project is plain CSS
with its own tokens.

> **Reusable lesson:** component marketplaces are stack-coupled. If your project
> shares the stack (Next + Tailwind + shadcn), install directly — huge time
> saver. If it doesn't, read the pattern (structure, states, ARIA roles,
> interaction model) and re-implement in your own system. Don't bend the project
> to the library.

---

## 3. The design system

### 3.1 Tokens — one dark-first block, one inverse

```css
:root {
  --bg: #000000;  --fg: #f9f9f9;  --fg-dim: #8f8f8f;
  --pill-bg: #f2f2f2;  --pill-fg: #111111;
  --grid-line: rgba(249,249,249,.10);
  --line-dim:  rgba(249,249,249,.28);
  --hairline:  rgba(249,249,249,.14);
  --card-bg:   rgba(249,249,249,.035);
  --card-border: rgba(249,249,249,.12);
  --paper: #0a0a0b;                 /* modal surface */
  --scrim: rgba(0,0,0,.72);

  /* status ramp — reserved, never used as a data series */
  --good: #4fb477;  --warning: #e3c13f;  --critical: #e0645a;

  --ease-out:    cubic-bezier(.22, 1, .36, 1);
  --ease-spring: cubic-bezier(.34, 1.56, .64, 1);
}
body.light { /* every token above, inverted */ }
```

Three rules that make this scale:

- **Every colour is a token.** No raw hex in component CSS. Theme switching is
  then one class on `<body>` and costs nothing.
- **Semi-transparent neutrals** (`rgba(fg, .12)`) instead of solid greys — they
  work on any surface and invert for free.
- **Status colours are reserved.** They never appear as a chart series, and they
  always ship with an icon *and* a text label, never colour alone.

### 3.2 Typography — role-based stacks, swapped per language

```css
:root {
  --font-display: 'Space Grotesk', system-ui, sans-serif;  /* headings, numbers */
  --font-ui:      'Inter', system-ui, sans-serif;          /* interface */
  --font-mono:    'JetBrains Mono', ui-monospace, monospace; /* technical labels */
  --font-book:    'Newsreader', Georgia, serif;            /* long-form reading */
}
body.lang-fa {
  --font-display: 'Vazirmatn', system-ui, sans-serif;
  --font-ui:      'Vazirmatn', system-ui, sans-serif;
  --font-book:    'Noto Naskh Arabic', Georgia, serif;
}
```

Four roles, not four fonts chosen at random. Mono for anything numeric or
technical is what gives the whole thing its instrument feel.

### 3.3 RTL — logical properties, one stylesheet

No mirrored stylesheet, no `[dir=rtl]` overrides except where genuinely needed.

```css
.timeline    { padding-inline-start: 8px; }
.row-content { margin-inline-start: 22px; }
.scope-bg    { inset-inline-end: -40px; inset-block-end: -40px; }
.book-quote  { border-inline-start: 2px solid var(--hairline); }
```

Direction-dependent **motion** can't use logical properties, so it goes through a
variable:

```css
:root         { --slide-from: -26px; }   /* LTR: slide in from the left  */
body.lang-fa  { --slide-from:  26px; }   /* RTL: from the right          */
.row-content  { transform: translateX(var(--slide-from)); }
```

The genuine `[dir=rtl]` exceptions:

```css
[dir='rtl'] .back-btn svg { transform: scaleX(-1); }  /* chevron follows reading order */
[dir='rtl'] .chart-tip    { transform: translateX(50%); }
```

**Four RTL traps worth memorising:**

1. **Never split Arabic/Persian text into per-character elements.** It's a
   connected script — per-char spans break letter joining. The typewriter renders
   `text.slice(0, n)` as a single text node in RTL, and only uses per-char spans
   in LTR.
2. **No drop caps in Persian.** Same reason — `::first-letter` isolates the glyph.
3. **No synthetic italics.** Arabic-script faces have no true italic; browsers
   fake one by slanting. Force `font-style: normal` under `body.lang-fa`.
4. **Maths stays LTR inside RTL prose.** Put `dir="ltr"` on the *formula*, but let
   the row containing it inherit page direction — so the equation number lands on
   the correct inline end (left, in Persian books).

Numbers: `Intl.NumberFormat('fa-IR')` gives Persian digits and the correct
percent sign for free.

---

## 4. Reusable interaction patterns

### 4.1 The liquid hook — pointer-reactive geometry with zero re-renders

The single most reused piece. On every button in the app.

```ts
const CORNERS = [[0,0],[1,0],[1,1],[0,1]];  // TL, TR, BR, BL — border-radius order

export function useLiquid<T extends HTMLElement>({ minRadius = 6, pull = 9, tilt = 5 } = {}) {
  const ref = useRef<T>(null);

  const onPointerMove = useCallback((e: React.PointerEvent<T>) => {
    if (e.pointerType !== 'mouse') return;      // no hover on touch
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    const maxR = Math.min(r.width, r.height) / 2;

    el.style.borderRadius = CORNERS
      .map(([cx, cy]) => {
        const d = Math.min(Math.hypot(cx - px, cy - py), 1);   // 0 on the corner, 1 far away
        return `${(minRadius + (maxR - minRadius) * d).toFixed(1)}px`;
      })
      .join(' ');

    el.style.setProperty('--pull-x', `${((px - .5) * pull).toFixed(2)}px`);
    el.style.setProperty('--pull-y', `${((py - .5) * tilt).toFixed(2)}px`);
    el.style.setProperty('--glow-x', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--glow-y', `${(py * 100).toFixed(1)}%`);
  }, [minRadius, pull, tilt]);

  const onPointerLeave = useCallback(() => {
    const el = ref.current; if (!el) return;
    el.style.borderRadius = '';                 // fall back to the CSS value
    el.style.removeProperty('--pull-x');
    el.style.removeProperty('--pull-y');
  }, []);

  return { ref, liquidProps: { onPointerMove, onPointerLeave } };
}
```

```css
.pill {
  border-radius: 999px;
  transform: translate(var(--pull-x, 0), var(--pull-y, 0)) scale(var(--pill-scale, 1));
  transition: transform .28s var(--ease-spring), border-radius .12s ease-out;
}
.pill:hover  { --pill-scale: 1.06; }
.pill:active { --pill-scale: .97; }

/* cursor-tracking highlight, free because the vars are already there */
.pill::before {
  content: ''; position: absolute; inset: 0; opacity: 0;
  background: radial-gradient(120px circle at var(--glow-x,50%) var(--glow-y,50%),
              rgba(127,127,127,.28), transparent 70%);
  transition: opacity .25s ease;
}
.pill:hover::before { opacity: 1; }
```

**Why it's fast:** pointer state is written straight to the node and to CSS
variables. React never re-renders while you move the mouse. The same hook works
on circular icon buttons — pass `minRadius: 12` and the circle blobs toward the
cursor instead of squaring off.

### 4.2 Typewriter with an explicit three-state API

The naive version (`play: boolean`) has a bug: lines that haven't started yet
render in full. Use three states instead.

```ts
type TypewriterState = 'pending' | 'typing' | 'done';
// pending → render nothing (CSS min-height holds the slot open, no layout shift)
// typing  → reveal char by char, call onDone at the end
// done    → render complete, no animation, no callback
```

Sequence them with a stage counter: `stage < i ? 'pending' : stage === i ? 'typing' : 'done'`.
Reserve height with `min-height: 1.2em` on the element so nothing jumps.

### 4.3 Staggered reveal

```ts
export function useSequence(steps: number, active: boolean, gap = 240, initialDelay = 0) {
  const [step, setStep] = useState(-1);
  useEffect(() => {
    if (!active) { setStep(-1); return; }
    const timers = Array.from({ length: steps }, (_, i) =>
      window.setTimeout(() => setStep(i), initialDelay + i * gap));
    return () => timers.forEach(clearTimeout);
  }, [steps, active, gap, initialDelay]);
  return step;
}
```

Elements render `className={step >= n ? 'show' : ''}`.

> I first tried doing this with pure CSS `transition-delay` per index. It works,
> but the delay then applies to *every* transitioned property — so theme changes
> on those elements became staggered too. A JS step counter avoids the leak.

### 4.4 3D tilt without re-renders

```tsx
const rotX = useMotionValue(0), rotY = useMotionValue(0);
const sx = useSpring(rotX, { stiffness: 140, damping: 20, mass: .6 });
const sy = useSpring(rotY, { stiffness: 140, damping: 20, mass: .6 });
const transform = useMotionTemplate`rotateX(${sx}deg) rotateY(${sy}deg)`;

// hover → gentle parallax (±15°); drag → full control (±34°); release → spring home
<motion.div style={{ transform }}>…</motion.div>
```

Motion values live outside React state, so dragging costs zero renders. The tilt
sits on a **wrapper** the animation timeline never touches — which is what lets
you grab and rotate the diagram mid-sequence.

---

## 5. Animation architecture

### 5.1 Two libraries, two jobs

| | Use for | Why |
|---|---|---|
| **framer-motion** | component enter/exit, layout, springs, drag, gestures | declarative, React-aware, `AnimatePresence` handles unmount |
| **anime.js v4** | long imperative timelines over many SVG nodes | `createTimeline` with absolute ms positions is far clearer than nested React state for a 21-second, 8-phase sequence |

Don't make one do the other's job.

### 5.2 Page transitions as a scroll metaphor

```tsx
const variants = {
  enter:  (dir: number) => ({ y: dir > 0 ? '12%' : '-12%', opacity: 0, scale: .985 }),
  center: { y: 0, opacity: 1, scale: 1 },
  exit:   (dir: number) => ({ y: dir > 0 ? '-12%' : '12%', opacity: 0, scale: .985 }),
};
<AnimatePresence custom={direction} mode="sync"> … </AnimatePresence>
```

Forward feels like scrolling down (old page rides up and fades, new one rises
into place); back is the exact inverse. `custom` is how you get direction into
the variants.

> Doing this in raw CSS is harder than it looks: the entering element has to be
> in its "from" state for one frame before activating. `AnimatePresence` handles
> that. If you must do it in CSS, drive the from/to offsets with custom properties
> and burn a `requestAnimationFrame` before flipping the class.

### 5.3 The engineering timeline (anime.js v4)

```ts
const tl = createTimeline({ loop: true, defaults: { ease: 'outExpo' } });

// draw-on: prime with the path's own length, animate the offset to zero
const len = path.getTotalLength();
path.style.strokeDasharray  = `${len}`;
path.style.strokeDashoffset = `${len}`;
tl.add(path, { strokeDashoffset: [len, 0], duration: 1500, ease: 'inOutQuad' }, 100);

tl.add(dimNodes,  { opacity: [0, 1], duration: 520, delay: stagger(150) }, 2500);
tl.add(partNodes, { translateX: …, translateY: …, duration: 1050 }, 5400 + i * 85);
```

Phases: plot → dimension → explode with call-outs → reassemble → flow field →
surface pressure → incidence sweep → clear down.

**Rules that made it loop cleanly and stay smooth:**

- Every phase animates **from an explicit start value** (`[from, to]`). The loop
  then resets itself and only needs to hide what's still visible at the end.
- **Only `transform`, `opacity` and `strokeDashoffset`.** Never `d`, never
  width/height. Everything expensive is computed once and cached.
- **Rotation on SVG:** don't fight `transform-origin` / `transform-box`. Wrap in
  a group pre-translated to the pivot, rotate that, and translate the contents
  back:
  ```html
  <g transform="translate(px,py)"><g class="rotor"><g transform="translate(-px,-py)">…</g></g></g>
  ```
- **Scale on SVG is ambiguous** across the attribute/CSS boundary — I swapped the
  pressure-arrow "grow" from `scale` to `strokeDashoffset` and it just worked.

### 5.4 Particles

Two techniques, both cheap:

**Along a known path** — CSS `offset-path`, fully declarative, compositor-friendly:
```css
.particle { offset-path: path("M…"); offset-rotate: auto; animation: flow 3.6s linear infinite; }
@keyframes flow { from { offset-distance: 0%; } to { offset-distance: 100%; } }
```

**Through a vector field** — canvas advection with fading trails:
```js
// erase alpha instead of painting over, or you'll bury whatever is beneath
ctx.globalCompositeOperation = 'destination-out';
ctx.fillStyle = 'rgba(0,0,0,0.11)';
ctx.fillRect(0, 0, w, h);
ctx.globalCompositeOperation = 'source-over';
// …then stroke every particle's step in one batched path
```

Stagger initial particle ages so the loop never has a visible restart.

---

## 6. Layout patterns

### 6.1 A grid that fills the viewport and never scrolls

The brief was "fit 2×2 without shrinking the cards and without a scrollbar".

```css
.view      { display: flex; flex-direction: column; }
.card-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-rows:    repeat(2, minmax(0, 1fr));
  flex: 1 1 auto;
  min-height: 0;              /* the load-bearing line */
}
.card       { height: 100%; display: flex; flex-direction: column; overflow: hidden; }
.card-plate { flex: 1 1 auto; min-height: 64px; }   /* absorbs the slack */
```

`min-height: 0` is what lets a flex child actually shrink below its content size.
Without it the grid overflows and you get the scrollbar back. The plate absorbs
the leftover height so the card can never overflow its cell.

Restructuring the card is what freed the space: instead of plate → text →
controls (three rows), it became plate → **[text | controls]** (two rows), with
the actions sharing the text row's baseline.

### 6.2 3D coverflow

```css
.carousel       { perspective: 1600px; }
.carousel-track { transform-style: preserve-3d; }
.carousel-slide { filter: blur(3px); transition: filter .45s ease; }  /* CSS, not per-frame */
.carousel-slide.is-centre { filter: none; }
```
```tsx
animate={{
  x: `${offset * sign * 72}%`,
  z: isCentre ? 0 : -190 - (distance - 1) * 120,
  rotateY: offset * sign * 34,     // outer edge recedes
  opacity: isCentre ? 1 : isNeighbour ? .55 : 0,
}}
```

Animate **transform and opacity in JS**; leave **blur to a CSS class transition**
— animating `filter` every frame is expensive, transitioning it once per change
is not. Drive it from drag + flick velocity + wheel + arrows + dots + keyboard;
use a signed `ringOffset` so it wraps, and multiply by `sign` so "next" travels
the correct way in RTL.

### 6.3 Multi-view stage

All views mounted, cross-fading, with `inert` on the inactive ones:

```tsx
<section className={viewClass('select')} inert={view !== 'select'}>
```

`inert` (React 19 supports the boolean) removes them from the tab order *and* the
accessibility tree — much better than juggling `tabIndex={-1}`.

---

## 7. Editorial / "book format" modal

What makes long-form content in a dialog feel like a printed page:

- **Serif body at 16.5px / line-height 1.78, capped at `max-width: 68ch`.** The
  measure matters more than the font.
- **Drop cap** via `::first-letter { float: left; font-size: 3.4em; line-height: .86 }`
  — LTR only.
- **Small-caps section headings** in the display face with a hairline rule under.
- **Numbered display equations**: flex row, formula centred and `dir="ltr"`, tag
  pushed to the inline end.
- **Plate + figure caption** at the top, italic and centred.
- **Footnotes** in a smaller, dimmer block behind a top rule.
- **A decorative gutter rail** down the inline-start edge — a spine.

Custom scrollbar that reads as a designed object rather than a browser default:

```css
.reader-scroll::-webkit-scrollbar { width: 16px; }
.reader-scroll::-webkit-scrollbar-track {
  background: var(--fg); border-radius: 999px;
  margin-block: 18px;                                  /* gap top and bottom  */
  border: 3px solid transparent; background-clip: padding-box;   /* inset the pill */
}
.reader-scroll::-webkit-scrollbar-thumb {
  background: var(--bg); border-radius: 999px;
  border: 5px solid transparent; background-clip: padding-box;   /* narrower thumb */
}
```

`border: transparent` + `background-clip: padding-box` is the trick for insetting
a scrollbar without extra elements. Add `scrollbar-color` / `scrollbar-width` for
Firefox.

Smooth scrolling in a heavy modal is about **containment**, not `scroll-behavior`:
`contain: layout paint`, promote the scroller to its own layer, keep
`backdrop-filter` on a separate non-scrolling element, and avoid nested scroll
containers inside the content.

---

## 8. Data-visualisation specifics

- **Fixed colour domains across every view** (`Cp ∈ [-2, 1]`, `V/V∞ ∈ [0, 1.8]`).
  If the scale silently rescales per view, users compare two pictures that aren't
  comparable.
- **Diverging maps pin the neutral to the meaningful zero**, not to the middle of
  the domain — the domain here is asymmetric, so it's a two-segment interpolation.
- **The neutral must be visible against the surface.** My first attempt used
  near-black as the dark-mode midpoint; since most of the field sits near Cp = 0,
  the whole contour vanished. Mid-grey fixed it.
- **Render the field at grid resolution, then let the canvas scale it up** —
  `putImageData` into a small offscreen canvas, `drawImage` to full size with
  `imageSmoothingQuality: 'high'`. Free interpolation, no per-display-pixel work.
- **Semantic colour reuse:** cool = suction in the contour *and* the upper-surface
  curve in the line plot. The same meaning gets the same hue everywhere.
- **Never a bare number.** Every coefficient ships with its uncertainty band.
- **A stat tile is a legitimate "chart".** Four headline numbers beat a bar chart
  of four unrelated quantities.

---

## 9. Performance techniques

| Technique | Where | Effect |
|---|---|---|
| Web Worker + transferable `ArrayBuffer`s | field grid, 41-point polar sweep | ~220 ms of maths off the main thread; zero-copy hand-back |
| **Separate request tokens per job type** | worker | a queued fast job no longer invalidates an in-flight slow one |
| Debounce (180 ms) | slider → expensive recompute | dragging stays smooth |
| `React.lazy` + dynamic `import()` | KaTeX (~260 KB) | initial bundle roughly halved |
| Direct DOM writes | liquid hook, tilt | pointer tracking with no renders |
| Precompute once, animate transforms only | exploded diagram, streamlines | ~0 per-frame cost |
| `will-change` + `contain` | scroll containers, animated pills | fewer repaints |

Worker in Vite:
```ts
new Worker(new URL('../workers/solverWorker.ts', import.meta.url), { type: 'module' })
```

---

## 10. Accessibility checklist actually applied

- `inert` on inactive views; focus trap + Escape + focus restore in the modal.
- `:focus-visible` outlines everywhere — **never removed**.
- `aria-label` on every icon-only button; `aria-live` on the result readout.
- Status = **icon + text + colour**, never colour alone.
- Legend present for ≥2 series; direct labels where they fit.
- `prefers-reduced-motion` collapses all durations to ~0 and stops looping
  animations; the typewriter renders complete and the tilt disables.
- Touch/pen skip hover-only effects (`pointerType !== 'mouse'`).

---

## 11. Bugs worth remembering

These cost real debugging time and will recur in other projects.

1. **CSS beats SVG presentation attributes.** `<path stroke="#449CC4">` loses to
   `.series { stroke: var(--fg) }`. Use `style={{ stroke }}` (inline style wins).
2. **React Fast Refresh doesn't re-run effects whose deps are unchanged.** Edit
   the body of a `requestAnimationFrame` loop and the *old* loop keeps running.
   Hard-reload before concluding a fix didn't work.
3. **Canvas trail fades must use `destination-out`.** `source-over` with a
   translucent fill progressively buries anything on a layer beneath.
4. **`ImageData` row 0 is the top.** If your field generator writes row 0 as the
   bottom of the domain, the image is silently mirrored — and anything sampling
   that grid is mirrored too.
5. **Keep one frame convention.** Rotating the *flow* while drawing a rotated
   *body* left the mask and the silhouette disagreeing. Rotate the geometry
   instead, so the solve and the render share a frame.
6. **A dangling connector line** — an absolutely-positioned rail segment anchored
   `top: 50%` extends *past* the last item. Anchor it `bottom: 50%` with
   `transform-origin: top` so it spans previous-dot → this-dot.
7. **`user-select: none`** belongs on `html, body` early if you don't want
   Ctrl+A dragging text out of an interactive canvas UI.

---

## 12. Applying this to a new project — the short version

1. **Tokens first.** One dark block, one inverted block, every colour a variable.
   Roles for fonts, not favourites.
2. **Logical properties from line one.** Retrofitting RTL is miserable; writing
   `padding-inline-start` from the start costs nothing.
3. **Pick easings and durations once**, put them in tokens, never hand-type a
   cubic-bezier in a component.
4. **One interaction signature.** Here it's the liquid deformation — every
   button, of every shape, behaves the same way. Consistency reads as quality far
   more than novelty does.
5. **Split animation by job**: framer-motion for component life-cycle, a timeline
   library for long imperative choreography.
6. **Run the palette validator before shipping any chart.** It takes ten seconds
   and catches what taste can't.
7. **Render it and look at it.** Every real bug in this project was found by
   screenshotting, not by reading code.
