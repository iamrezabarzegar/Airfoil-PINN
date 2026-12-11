# Airfoil-PINN

An airfoil simulator that runs entirely in the browser, in English and Persian. You pick one of four sections, move the angle of attack and the Reynolds number, and the lift, drag and moment coefficients, the pressure or velocity field, the surface pressure distribution and the polar update as you go. I built it as the front end of a proposed exhibit in which a physics-informed neural network (PINN) would predict the flow. That network has not been trained or connected yet: every number in the app currently comes from a Hess–Smith panel method and a set of engineering correlations, and the app says so above the results.

![Workspace for NACA 4412 at 4° and Re = 3.0 × 10⁶](docs/images/workspace.png)

## What it does

- Three screens: language and theme, airfoil choice (grid or carousel), and the workspace.
- Four sections: NACA 0012 and NACA 4412 generated from the four-digit formula, RAE 2822 (129 points) and Eppler E387 (61 points) from the UIUC coordinate database. Each card opens a reader with a chapter on the section, its equations and its measured properties.
- Angle of attack from −12° to 22° and Reynolds number from 5 × 10⁴ to 1.2 × 10⁷ (log slider). The shaded part of each track marks the range the correlations are meant for.
- Lift, drag and quarter-chord moment coefficients with uncertainty bands, the lift-to-drag ratio and a stall indicator.
- Pressure or velocity field with 900 particles moving through it, the surface pressure distribution, and a 41-station polar (−10° to 30°) plotted against angle or drag.
- Side-by-side comparison of two sections at the same conditions.
- Panels for solve time, confidence, reference comparison and a short explanation that depends on the operating point.
- Export of the operating point as CSV (coefficients, bands and surface pressure) or of the field as PNG.
- Full Persian interface with right-to-left layout and Persian digits; dark and light themes. Both choices are kept in local storage.

## Screens

<img src="docs/images/welcome-screen.png" alt="Welcome screen in the dark theme with an animated airfoil drawing and buttons for Persian and English" width="49%"> <img src="docs/images/airfoil-choice.png" alt="Airfoil choice screen in grid view with the four sections NACA 0012, NACA 4412, RAE 2822 and Eppler E387" width="49%">

*Left: the welcome screen, where the language and theme are chosen. Right: the four sections in grid view.*

<img src="docs/images/section-reader.png" alt="Reader panel for NACA 4412 explaining the four-digit naming and showing m = 0.04, p = 0.40 and t = 0.12" width="49%"> <img src="docs/images/velocity-field-12deg.png" alt="Workspace for NACA 4412 at 12 degrees with the velocity field and moving particles; lift coefficient 1.808 and a warning that stall is 2.5 degrees away" width="49%">

*Left: the reader for NACA 4412. Right: the velocity field of NACA 4412 at 12° and Re = 3.0 × 10⁶, where the app reports a lift coefficient of 1.808, a drag coefficient of 0.0592 and 2.5° left before its predicted stall.*

<img src="docs/images/compare-mode.png" alt="Compare mode with the velocity fields of NACA 4412 and NACA 0012 side by side at the same angle and Reynolds number" width="49%"> <img src="docs/images/persian-light-workspace.png" alt="Persian interface in the light theme, right to left, showing the workspace for Eppler E387 with Persian digits" width="49%">

*Left: compare mode, NACA 4412 against NACA 0012 under the same conditions. Right: the Persian interface in the light theme, laid out right to left with Persian digits (Eppler E387 at 6°).*

These captures come from the production build served locally on 11 December 2026.

## What is computed, and how well

| Quantity | Source |
|---|---|
| Lift, quarter-chord moment, surface pressure, field | Hess–Smith panel method in `src/lib/aero.ts`: constant-strength sources, one shared vortex, Kutta condition at the trailing edge. 130 panels for the operating point; 90 for the field (208 × 124 grid) and the polar, which run in a Web Worker (`src/workers/solverWorker.ts`). |
| Drag, stall, separation, uncertainty bands, confidence | Correlations in `src/lib/performance.ts`: turbulent flat-plate friction with Hoerner's form factor, a logistic attached fraction with the Kirchhoff lift factor, and hand-set stall angles and drag terms. None of them is fitted to data. |
| Reference curves | Placeholders in `src/lib/reference.ts`, labeled as such in the app. |
| "Reference CFD" time | A fixed 14 minutes in `src/components/results/TrustPanels.tsx`, not a measurement. |

I checked the solver outside the app (see the report). Against the exact Joukowski solution it under-predicts lift by 2.4 % at 130 panels, and the error falls as the panels are refined. For NACA 4412 it gives a zero-lift angle of −4.30°, against −4.15° from thin-airfoil theory. Against Ladson's NACA 0012 measurements (NASA TM-4074, Re = 5.97 × 10⁶) the lift slope is 12 % high, the drag at zero lift 27 % high, and the drag near stall several times too high. The field and the surface pressure are inviscid at every angle, so they never show separation.

## Running it

You need Node 20 or newer and npm; I used Node 22. There is no back end and no configuration.

```bash
npm install
npm run dev
```

The dev server runs at http://localhost:5178. The port is fixed in `vite.config.ts` with `strictPort`, so Vite stops with an error if the port is taken.

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Type-checks with `tsc -b` and builds to `dist/` |
| `npm run preview` | Serves the built `dist/` |
| `npm run typecheck` | Type-checks without emitting |

On 1 December 2026 I ran `npm ci`, `npm run typecheck`, `npm run build` and `vite preview` with Node 22; all passed, and I went through the three screens in both languages in Chrome. On 11 December 2026 I repeated `npm ci`, `npm run typecheck` and `npm run build` with Node 22.23; all passed, and the screenshots above come from that build.

## Layout

```
src/
  pages/          the three screens
  components/     shared controls, airfoil cards, carousel, reader, welcome-screen diagram
    results/      workspace: controls, stat tiles, field, Cp plot, polar, comparison, trust panels, export
  lib/            aero.ts (panel solver), airfoils.ts (geometry), performance.ts (correlations),
                  reference.ts (placeholder data), colormap.ts, katexLoader.ts
  workers/        solverWorker.ts, the off-thread field and polar solves
  hooks/          useSolver (solve orchestration), useSequence, useLiquid
  i18n/           English and Persian strings, typed against one interface
  styles/         global.css
DESIGN-SYSTEM.md  notes on the visual design and the interaction code
docs/             the project report and screenshots
```

## Stack

React 19, TypeScript 5.7 and Vite 6, with Framer Motion for page transitions, anime.js for the animated diagram on the welcome screen and KaTeX for equations, loaded on demand. Styling is one stylesheet with CSS custom properties; there is no UI framework or state library.

## Tests

There are no automated tests. `npm run build` type-checks the whole project.

## Limitations

- No neural network yet; the PINN, its training data, the precomputed result grid and the kiosk described in the proposal are not built.
- The lift is inviscid until the separation factor acts, so it runs about 12 % above measurements in the linear range.
- The drag and stall model is hand-set and rises far too early near stall.
- The solver is incompressible; RAE 2822 is a transonic section and the app shows nothing transonic.
- The NACA sections keep the open trailing edge of the original definition, and their lift drifts by about 1 % between 130 and 300 panels.
- The welcome screen subtitle still names the PINN–CFD method that the app does not use yet.

## Report

The full report, with the method, the verification and the screenshots, is in [docs/Airfoil-PINN - Project Report.pdf](docs/Airfoil-PINN%20-%20Project%20Report.pdf) (Word version alongside).

## License

This project is released under the MIT License. See [LICENSE](LICENSE).

## Author

Reza Barzegar, B.Sc. student in Mechanical Engineering, Sharif University of Technology. GitHub: [iamrezabarzegar](https://github.com/iamrezabarzegar).
