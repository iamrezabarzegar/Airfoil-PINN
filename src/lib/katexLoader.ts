type Katex = (typeof import('katex'))['default'];

let pending: Promise<Katex> | null = null;

/**
 * Fetch KaTeX and its stylesheet once, on demand.
 *
 * Both the background formula layer and the reader need it, and neither is on
 * the critical path — keeping it out of the entry bundle roughly halves the
 * initial download.
 */
export function loadKatex(): Promise<Katex> {
  if (!pending) {
    pending = Promise.all([import('katex'), import('katex/dist/katex.min.css')]).then(
      ([module]) => module.default,
    );
  }
  return pending;
}
