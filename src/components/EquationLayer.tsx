import { useEffect, useMemo, useRef, useState } from 'react';
import { AMBIENT_EQUATIONS } from '../i18n/en';
import { loadKatex } from '../lib/katexLoader';
import { usePrefersReducedMotion } from '../hooks/useSequence';

/**
 * Where each formula sits, as a fraction of the stage box. The diagram renders
 * centred and occupies roughly 15–85% of the height, so the marks pack into the
 * bands above and below it, plus the narrow margins either side.
 */
const SLOTS = [
  { top: '-2%', start: '0%' },
  { top: '3%', start: '31%' },
  { top: '-1%', start: '63%' },
  { top: '8%', start: '14%' },
  { top: '10%', start: '48%' },
  { top: '6%', start: '80%' },
  { top: '84%', start: '1%' },
  { top: '89%', start: '34%' },
  { top: '85%', start: '66%' },
  { top: '94%', start: '15%' },
  { top: '97%', start: '50%' },
  { top: '92%', start: '78%' },
] as const;

/** Time one formula stays on screen before it is swapped out. */
const SWAP_INTERVAL = 1500;
/** Must match the CSS opacity transition on .eqx-item. */
const FADE_MS = 520;

interface LayerState {
  /** Index into AMBIENT_EQUATIONS for each slot. */
  shown: number[];
  /** Whether each slot is currently faded out. */
  hidden: boolean[];
}

/**
 * Real typeset formulae drifting behind the diagram, swapped one at a time so
 * the layer is always changing but never busy. KaTeX is fetched lazily; until
 * it lands the layer simply renders nothing.
 */
export function EquationLayer({ className = '' }: { className?: string }) {
  const reducedMotion = usePrefersReducedMotion();
  const [renderTex, setRenderTex] = useState<((tex: string) => string) | null>(null);
  const [state, setState] = useState<LayerState>(() => ({
    shown: SLOTS.map((_, i) => i),
    hidden: SLOTS.map(() => true),
  }));

  // Next equation to deal out, and which slot gets refreshed next.
  const cursor = useRef(SLOTS.length);
  const slotTurn = useRef(0);

  useEffect(() => {
    let alive = true;
    loadKatex().then((katex) => {
      if (!alive) return;
      setRenderTex(() => (tex: string) =>
        katex.renderToString(tex, { displayMode: false, throwOnError: false, output: 'html' }),
      );
      // Fade the first set in once the typesetting is actually available.
      setState((prev) => ({ ...prev, hidden: SLOTS.map(() => false) }));
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!renderTex || reducedMotion) return;

    let fadeTimer = 0;

    const swap = window.setInterval(() => {
      const slot = slotTurn.current % SLOTS.length;
      slotTurn.current += 1;

      setState((prev) => {
        const hidden = [...prev.hidden];
        hidden[slot] = true;
        return { ...prev, hidden };
      });

      fadeTimer = window.setTimeout(() => {
        setState((prev) => {
          const shown = [...prev.shown];
          const hidden = [...prev.hidden];
          shown[slot] = cursor.current % AMBIENT_EQUATIONS.length;
          cursor.current += 1;
          hidden[slot] = false;
          return { shown, hidden };
        });
      }, FADE_MS);
    }, SWAP_INTERVAL);

    return () => {
      window.clearInterval(swap);
      window.clearTimeout(fadeTimer);
    };
  }, [renderTex, reducedMotion]);

  const html = useMemo(() => {
    if (!renderTex) return null;
    return state.shown.map((index) => renderTex(AMBIENT_EQUATIONS[index]));
  }, [renderTex, state.shown]);

  if (!html) return null;

  return (
    <div className={`eqx-layer ${className}`.trim()} aria-hidden="true">
      {SLOTS.map((slot, i) => (
        <div
          key={i}
          className={`eqx-item ${state.hidden[i] ? 'is-out' : ''}`.trim()}
          style={{ top: slot.top, insetInlineStart: slot.start }}
        >
          <span dir="ltr" dangerouslySetInnerHTML={{ __html: html[i] }} />
        </div>
      ))}
    </div>
  );
}
