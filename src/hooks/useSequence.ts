import { useEffect, useState } from 'react';

/**
 * Drives a staggered reveal. Returns the index of the last step that has
 * fired, or -1 before the sequence starts. Elements render themselves as
 * visible when `step >= theirIndex`.
 */
export function useSequence(
  steps: number,
  active: boolean,
  gap = 240,
  initialDelay = 0,
): number {
  const [step, setStep] = useState(-1);

  useEffect(() => {
    if (!active) {
      setStep(-1);
      return;
    }

    const timers: number[] = [];
    for (let i = 0; i < steps; i++) {
      timers.push(window.setTimeout(() => setStep(i), initialDelay + i * gap));
    }
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [steps, active, gap, initialDelay]);

  return step;
}

/** True when the user has asked the OS to reduce motion. */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}
