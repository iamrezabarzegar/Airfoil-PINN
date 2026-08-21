# Airfoil Simulator

An interactive airfoil playground that runs entirely in your browser. Pick a section, drag the
angle of attack and the Reynolds number around, and watch the pressure field, the surface
pressure distribution and the polar curve redraw as you go. No meshing, no queue, no server —
the solve happens in a Web Worker a few milliseconds after you let go of the slider.

It was built as the front end for a PINN–CFD hybrid workflow. The interface, the solver plumbing
and the whole result layout are done; the trained model isn't plugged in yet, so the numbers you
see today come from a classical panel method plus engineering correlations. The app says as much
on screen — there's a banner above the results and every unverified figure is labelled.

## Running it locally

You need Node 20 or newer (developed on 22) and npm. That's the whole list — no `.env`, no API
keys, no backend.

```bash
npm install
```

```bash
npm run dev
```

Vite serves it at **http://localhost:5178**. The port is pinned in `vite.config.ts` with
`strictPort`, so if something else is already sitting on it the dev server will tell you instead
of quietly hopping to another one.

The rest of the scripts:

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Type-checks the project, then builds to `dist/` |
| `npm run preview` | Serves the built output so you can sanity-check a production bundle |
| `npm run typecheck` | TypeScript only, no emit — handy in a watch terminal |

## Walking through the app

The app is three screens deep, and each one hands off to the next with a vertical page
transition. You can always come back with the arrow in the top-left corner.

### 1 — Welcome and language

The landing screen types itself out, then offers **English** or **فارسی**. Behind the text an
exploded NACA 4412 drifts apart into its labelled parts — leading edge, upper and lower surface,
chord line, mean camber line — with the governing equations fading in and out around it.

The whole app is fully bilingual, right down to RTL layout and Persian digits in every number
and axis label. Your choice is remembered, as is the dark/light theme toggle in the corner.

### 2 — Choose an airfoil

Four sections to pick from, each on its own card with the profile drawn out and a line on what
it's for:

- **NACA 0012** — the symmetric reference section, generated from the closed-form 4-digit series
- **NACA 4412** — the cambered classic, also analytic
- **RAE 2822** — the transonic benchmark, from the 129-point published coordinate table
- **Eppler E387** — the low-Reynolds sailplane section, 61 published points

You can browse them as a grid or flip through them one at a time in the carousel — the toggle
sits at the top of the screen.

Every card also has a **Details** button, and this is the part worth lingering on. It opens a
long-form, chapter-style read on that specific section: where it came from, what it was drawn
for, how it behaves — with typeset equations (KaTeX), footnotes, a drawn plate of the profile
and a properties table (maximum thickness and the station it sits at, camber, leading-edge
radius, trailing-edge gap, section area). Those numbers are measured from the same coordinates
the solver runs on, so nothing quoted can drift away from the shape on screen. All of it is
written out properly in both languages, not machine-translated.

### 3 — The workspace

This is where the actual simulation lives. From the top down:

- **Controls.** Two sliders: angle of attack, and Reynolds number dragged on a log scale
  because it spans more than two decades. The band each slider is characterised over is shaded,
  so you can see when you're stepping outside it.
- **Coefficients.** Cl, Cd, Cm about the quarter chord and L/D, each with an uncertainty band
  that widens as you leave the validated envelope.
- **Stall indicator.** Attached / approaching stall / stalled, with the margin in degrees.
- **Flow field.** A pressure or velocity contour with ~900 particles advected through the solved
  velocity field, so you can actually watch the flow accelerate over the suction side and stall
  when you push the incidence too far. It respects `prefers-reduced-motion`.
- **Surface pressure (Cp).** Upper and lower surface, plotted the conventional way up.
- **Polar sweep.** 41 incidence stations swept in the background, plotted against either α or
  Cd, with the stall angle and your current operating point marked.
- **Compare mode.** Two sections side by side at identical conditions — same field, same
  coefficients, so the difference is the only thing that changes.
- **Trust panels.** Solve time against a representative 2D RANS run, a confidence figure, a
  comparison against reference data where a set exists (and an honest "none available" where it
  doesn't), and a short contextual explanation that changes with what you're looking at — why
  lift just dropped, what low Reynolds number changes, how to read the field you have open.
- **Export.** The current operating point as a CSV (coefficients, uncertainties and the full Cp
  distribution) or the flow field as a PNG.

## What's actually being computed

Worth being precise about, since the app makes a point of it:

- **Solved.** Lift, quarter-chord moment and surface pressure come from a Hess–Smith panel
  method (`src/lib/aero.ts`) — constant-strength source panels for thickness, one shared vortex
  for circulation, Kutta condition at the trailing edge. The streamlines and the stagnation
  point come out of the same solve rather than being drawn to look convincing.
- **Modelled.** Inviscid flow gives you no drag and no stall, so drag, separation, stall and the
  uncertainty bands come from standard engineering correlations in `src/lib/performance.ts`.
- **Placeholder.** The reference comparison data in `src/lib/reference.ts` has realistic shape
  and magnitude but is *not* measured data. It's there so the comparison UI could be built and
  reviewed, and it's flagged as a placeholder in the interface.

The interactive single-point solve runs on the main thread at 130 panels; the field grid and the
polar sweep go to a Web Worker so dragging a slider never blocks the page.

## Project layout

```
src/
  pages/       the three screens
  components/  shared UI, plus results/ for everything in the workspace
  lib/         the physics — panel solver, geometry, viscous model, colormaps
  workers/     off-thread field and polar solves
  hooks/       solver orchestration, animation sequencing, liquid buttons
  i18n/        English and Persian, including the long-form airfoil chapters
  styles/      one global stylesheet
```

`DESIGN-SYSTEM.md` in the root documents the visual language — colour, type, motion and the
reasoning behind them — if you're planning to extend the UI.

## Stack

React 19, TypeScript 5.7, Vite 6, Framer Motion for the page and layout transitions, anime.js
for the exploded diagram on the intro screen, KaTeX for the equations. No UI framework, no state
library, no CSS preprocessor.
