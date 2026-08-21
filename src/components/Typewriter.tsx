import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n/LanguageContext';
import { usePrefersReducedMotion } from '../hooks/useSequence';

/**
 * `pending` — not this line's turn yet, nothing is drawn (the slot keeps its height).
 * `typing`  — reveal one character at a time, then call onDone.
 * `done`    — already revealed, drawn in full with no animation.
 */
export type TypewriterState = 'pending' | 'typing' | 'done';

interface TypewriterProps {
  text: string;
  state: TypewriterState;
  /** Milliseconds between characters. */
  speed?: number;
  startDelay?: number;
  onDone?: () => void;
  className?: string;
  as?: 'h1' | 'h2' | 'p';
}

export function Typewriter({
  text,
  state,
  speed = 40,
  startDelay = 0,
  onDone,
  className,
  as: Tag = 'p',
}: TypewriterProps) {
  const { isRtl } = useI18n();
  const reducedMotion = usePrefersReducedMotion();

  const [count, setCount] = useState(() => (state === 'done' ? text.length : 0));

  // Held in a ref so a new callback identity never restarts an in-flight run.
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    if (state === 'pending') {
      setCount(0);
      return;
    }

    if (state === 'done') {
      setCount(text.length);
      return;
    }

    if (reducedMotion) {
      setCount(text.length);
      onDoneRef.current?.();
      return;
    }

    setCount(0);
    let timer = 0;
    let i = 0;

    const step = () => {
      i += 1;
      setCount(i);
      timer =
        i < text.length
          ? window.setTimeout(step, speed)
          : window.setTimeout(() => onDoneRef.current?.(), 320);
    };

    timer = window.setTimeout(step, startDelay);
    return () => window.clearTimeout(timer);
  }, [text, speed, startDelay, state, reducedMotion]);

  const shown = text.slice(0, count);
  const showCursor = state === 'typing' && !reducedMotion && count < text.length;

  return (
    <Tag className={className} aria-label={state === 'pending' ? undefined : text}>
      <span aria-hidden="true">
        {/* Persian is a connected script: splitting it into per-character elements
            would break letter joining, so RTL reveals a plain text node instead. */}
        {isRtl
          ? shown
          : Array.from(shown).map((ch, i) => (
              <span className="tw-char" key={i}>
                {ch}
              </span>
            ))}
        {showCursor && <span className="type-cursor" />}
      </span>
    </Tag>
  );
}
