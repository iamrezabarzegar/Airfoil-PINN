import { useCallback, useRef } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';

/** Corner order matches the border-radius shorthand: TL, TR, BR, BL. */
const CORNERS: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];

export interface LiquidOptions {
  /** Radius of the corner the pointer is sitting on, in px. */
  minRadius?: number;
  /** How far the element leans toward the pointer horizontally, in px. */
  pull?: number;
  /** How far it leans vertically, in px. */
  tilt?: number;
}

/**
 * Shared "liquid" pointer behaviour: the corner nearest the pointer tightens
 * while the far corners stay round, and the whole element leans a couple of
 * pixels into the cursor.
 *
 * Values are written straight to the node — tracking the pointer never costs a
 * React render, which is what keeps this cheap enough to put on every button.
 */
export function useLiquid<T extends HTMLElement>({
  minRadius = 6,
  pull = 9,
  tilt = 5,
}: LiquidOptions = {}) {
  const ref = useRef<T>(null);

  const onPointerMove = useCallback(
    (event: ReactPointerEvent<T>) => {
      // Touch and pen have no hover state; deforming on tap just looks like a glitch.
      if (event.pointerType !== 'mouse') return;

      const el = ref.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const px = (event.clientX - rect.left) / rect.width;
      const py = (event.clientY - rect.top) / rect.height;
      const maxRadius = Math.min(rect.width, rect.height) / 2;

      const radii = CORNERS.map(([cx, cy]) => {
        // 0 when the pointer is on the corner, 1 when it is as far away as possible.
        const distance = Math.min(Math.hypot(cx - px, cy - py), 1);
        return `${(minRadius + (maxRadius - minRadius) * distance).toFixed(1)}px`;
      });

      el.style.borderRadius = radii.join(' ');
      el.style.setProperty('--pull-x', `${((px - 0.5) * pull).toFixed(2)}px`);
      el.style.setProperty('--pull-y', `${((py - 0.5) * tilt).toFixed(2)}px`);
      el.style.setProperty('--glow-x', `${(px * 100).toFixed(1)}%`);
      el.style.setProperty('--glow-y', `${(py * 100).toFixed(1)}%`);
    },
    [minRadius, pull, tilt],
  );

  const onPointerLeave = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.borderRadius = '';
    el.style.removeProperty('--pull-x');
    el.style.removeProperty('--pull-y');
  }, []);

  return { ref, liquidProps: { onPointerMove, onPointerLeave } };
}
