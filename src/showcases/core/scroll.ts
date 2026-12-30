/**
 * A standalone scroll adapter. Gives the 0–1 progress of a tall "track" element as it scrolls past a
 * sticky stage. The showcases never read scroll themselves; a page decides how (or whether) to drive
 * them. This adapter is what the portfolio and the LearnLoopi site use, but any scroll library can call
 * `film.progress = p` instead.
 *
 *   const stop = trackProgress(trackEl, (p) => { film.progress = p; });
 *
 * Progress is 0 when the track's top reaches the top of the viewport and 1 when its bottom reaches the
 * bottom. Native scrolling is never intercepted. One shared requestAnimationFrame serves every track.
 */
import { clamp } from './env';

type Listener = { el: HTMLElement; cb: (p: number) => void; last: number };
const listeners = new Set<Listener>();
let queued = false;

function measure() {
  queued = false;
  const vh = window.innerHeight;
  for (const l of listeners) {
    const r = l.el.getBoundingClientRect();
    const span = r.height - vh;
    const p = span > 0 ? clamp(-r.top / span) : r.top < vh / 2 ? 1 : 0;
    if (Math.abs(p - l.last) > 0.0004) {
      l.last = p;
      l.cb(p);
    }
  }
}

function queue() {
  if (!queued) {
    queued = true;
    requestAnimationFrame(measure);
  }
}

export function trackProgress(el: HTMLElement, cb: (p: number) => void): () => void {
  const l: Listener = { el, cb, last: -1 };
  if (listeners.size === 0) {
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue, { passive: true });
  }
  listeners.add(l);
  queue();
  return () => {
    listeners.delete(l);
    if (listeners.size === 0) {
      removeEventListener('scroll', queue);
      removeEventListener('resize', queue);
    }
  };
}

/** Maps overall progress onto a list of steps: which step is active and how far through it. */
export function stepAt(p: number, steps: number): { index: number; local: number } {
  const x = clamp(p) * steps;
  const index = Math.min(steps - 1, Math.floor(x));
  return { index, local: clamp(x - index) };
}
