# Design notes

These notes describe the visual design of the app and the interface code that carries it, as the code stands. They are meant for anyone who extends the interface. The aerodynamics are described in the report in `docs/`.

## Stack

| Package | Version | Use |
|---|---|---|
| `react`, `react-dom` | ^19.1 | UI |
| `vite` | ^6 | dev server, build, Web Worker bundling, code splitting |
| `framer-motion` | ^12.42 | page transitions, staggered reveals, carousel, tilt |
| `animejs` | ^4.5 | the looping timeline of the welcome-screen diagram |
| `katex` | ^0.16 | equations in the reader and on the welcome screen |

There is no CSS framework and no component library: one stylesheet, `src/styles/global.css`, with custom properties. `.npmrc` pins the public npm registry.

## Tokens and themes

Dark is the base theme and `body.light` overrides every color and shadow token, so switching theme is one class on `<body>`. Fonts, easing curves and `--slide-from` are not theme tokens; `body.lang-fa` sets the Persian fonts and offset. Component rules use tokens only.

```css
:root {
  --bg: #000000;  --fg: #f9f9f9;  --fg-dim: #8f8f8f;
  --pill-bg: #f2f2f2;  --pill-fg: #111111;
  --hairline: rgba(249, 249, 249, 0.14);
  --card-bg: rgba(249, 249, 249, 0.035);
  --card-border: rgba(249, 249, 249, 0.12);
  --paper: #0a0a0b;
  --good: #4fb477;  --warning: #e3c13f;  --critical: #e0645a;
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
}
```

Neutrals are semi-transparent tints of the foreground, so they work on either surface. The three status colors are kept for state (attached, near stall, stalled; confidence levels) and always appear with an icon and a label; they are never used for a data series.

## Typography

Four roles, each a custom property:

| Role | English | Persian |
|---|---|---|
| `--font-display` (headings, large numbers) | Space Grotesk | Vazirmatn |
| `--font-ui` (interface) | Inter | Vazirmatn |
| `--font-mono` (technical labels, axis ticks) | JetBrains Mono | JetBrains Mono |
| `--font-book` (reader text) | Newsreader | Noto Naskh Arabic |

`body.lang-fa` swaps the families. The fonts load from Google Fonts in `index.html`.

## Right-to-left layout

The stylesheet uses logical properties (`padding-inline-start`, `inset-inline-end` and the like), so one set of rules serves both directions. Motion that depends on direction reads its offset from a variable: `--slide-from` is −26px in English and 26px in Persian. Four rules use `[dir='rtl']` directly: the back button and carousel arrows are mirrored, and the chart tooltip shifts the other way.

Details that matter for Persian:

- The typewriter on the welcome screen splits English text into one span per character but reveals Persian as a single text node, because Persian letters join and separate spans would break the joins.
- The drop cap of the reader is switched off in Persian (`body.lang-fa .book-lede::first-letter`).
- Italic runs in the reader are set upright in Persian, since the Arabic-script faces have no italic and browsers would slant the glyphs.
- Equations are rendered with `dir="ltr"` inside Persian text.
- Numbers go through `Intl.NumberFormat` with the `fa-IR` locale, which gives Persian digits and separators. Values formatted by hand, such as the Reynolds number label, still use Western digits.
- Anything that maps a value to a position must stay left to right. The color bar under the field did not at first: its ticks followed the page direction while the gradient did not. `.colorbar-ticks` now sets `direction: ltr`.

## Interaction code

`useLiquid` (`src/hooks/useLiquid.ts`) gives every button the same pointer response: the corner nearest the pointer tightens, the far corners stay round, and the element leans a few pixels toward the cursor. It writes the radius and a few custom properties straight to the DOM node, so moving the pointer causes no React render. It ignores touch and pen input.

The typewriter (`src/components/Typewriter.tsx`) takes one of three states, `pending`, `typing` or `done`, so lines that have not started render nothing while their height stays reserved.

`useSequence` (`src/hooks/useSequence.ts`) reveals elements one after another with a step counter driven by timers, and shows everything at once when reduced motion is requested.

The diagram on the welcome screen (`src/components/ExplodedAirfoil.tsx`) tilts with Framer Motion values and springs on a wrapper element, so dragging it causes no React render and does not interfere with the anime.js timeline inside. The timeline loops through about 21 seconds: the outline draws itself, dimensions appear, the section comes apart into labeled parts and back, streamlines and a pressure distribution from the panel solver appear, and the section pitches through a few degrees. It animates only transforms, opacity and stroke offsets.

## Pages and layout

`App.tsx` mounts one screen at a time inside `AnimatePresence`. Going forward, the old screen moves up and fades while the new one rises in; going back reverses the motion.

The airfoil grid fills the viewport without scrolling: a two-by-two grid with `minmax(0, 1fr)` rows and `min-height: 0` on the flex child, so it can shrink, and a drawing area in each card that takes the remaining height. Below 700px the grid becomes one column.

The carousel places cards in 3D (`perspective: 1600px`): the center card is sharp, the others are rotated, pushed back and blurred. Transform and opacity are animated by Framer Motion; the blur changes through a CSS transition on a class, not per frame. The carousel reacts to dragging, the wheel, arrow buttons, dots and the keyboard, and reverses direction in Persian.

The reader dialog sets body text at a measure of 68ch, numbers its equations, traps focus, closes on Escape and returns focus to the button that opened it. Its scrollbar is styled with transparent borders and `background-clip: padding-box`.

## Charts and the field

- The field uses fixed color domains, Cp from −2 to 1 and speed from 0 to 1.8 times the free stream, so two views can be compared (`src/lib/colormap.ts`).
- Pressure uses a diverging map with its neutral point pinned at Cp = 0; the neutral is a visible gray so that the far field does not disappear into the background. Speed uses a single-hue sequential map. Suction is the same blue in the field and in the upper-surface curve of the Cp plot.
- The field is written at grid resolution (208 × 124) into an offscreen canvas and scaled up with `imageSmoothingQuality = 'high'`.
- The particle layer fades old trails with `destination-out`, so it does not cover the contour beneath it, and is not drawn when reduced motion is requested.
- Every coefficient tile shows its band.

## Performance

| Technique | Where |
|---|---|
| Web Worker with transferable `Float32Array` buffers | field grid and polar sweep (`src/workers/solverWorker.ts`) |
| A separate request counter per job type | a new field request does not discard a running polar sweep |
| 180 ms debounce | angle slider to field request |
| Dynamic `import()` | KaTeX and its stylesheet (`src/lib/katexLoader.ts`), and the reader dialog |
| Direct DOM writes and motion values | button pointer response, diagram tilt |

Measured under Node 22 on my machine: the 130-panel point solve takes about 6.5 ms, the field about 340 ms and the polar about 120 ms.

## Accessibility

- `:focus-visible` outlines on the buttons, `aria-label` on icon-only buttons and `aria-live` on the carousel readout.
- Stall and confidence states use an icon, a text label and a color.
- `prefers-reduced-motion` shortens every CSS transition and animation to almost nothing, stops the particle layer and shows the typewriter text at once.

## Pitfalls met while building it

- An SVG presentation attribute such as `stroke="#449CC4"` loses to a CSS rule; use an inline `style`.
- `ImageData` row 0 is the top of the image. The field sampler writes the top row of the domain first (`sampleField` in `src/lib/aero.ts`); writing it the other way mirrors both the contour and the particles.
- The field rotates the body, not the free stream, so that the solved field, the masked interior and the drawn outline share one frame.
