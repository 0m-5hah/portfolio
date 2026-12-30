/**
 * The trail: the line from Loopi's logo, drawn down a page as it scrolls. It makes one loop at every
 * stop ([data-trail-stop]) and Loopi hangs from its tip, swaying when the page moves, the way he hangs
 * from the rope in onboarding. A page-level device, optional for any host:
 *
 *   import { mountTrail } from '…/loopi/trail';
 *   mountTrail(document.querySelector('.case')!, { x: 40 });
 *
 * Stops get data-trail-state="reached" once the line has passed them, for CSS to respond to.
 * Reduced motion: the whole line is drawn and Loopi stands still at its end.
 */
import { clamp, prefersReducedMotion, svg } from '../core/env';

interface Options {
  /** Distance of the line from the root's left edge, in px. Or read from --trail-x. */
  x?: number;
  /** Loop radius in px. */
  r?: number;
  /** Where the tip sits in the viewport, 0 (top) to 1 (bottom). */
  at?: number;
}

type Seg = { y0: number; y1: number; l0: number; l1: number };

const VIOLET = '#8b6cff';
const FAR = '#5e46c4';

/** Loopi hanging by one hand from (0, 0), in the brand's proportions (head radius 4 units). */
function hangingLoopi(): SVGGElement {
  const g = svg('g', { class: 'trail__loopi' }) as SVGGElement;
  const s = 1.55;
  const line = (pts: [number, number][], colour: string, w = 2.6) =>
    svg('polyline', {
      points: pts.map(([x, y]) => `${x * s},${y * s}`).join(' '),
      fill: 'none',
      stroke: colour,
      'stroke-width': w * s,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    });
  g.append(
    line([[-1, 11], [-4.2, 17.5], [-3.4, 23]], FAR), // far arm hanging
    line([[-1.6, 21], [-3.6, 28.6], [-5.2, 36]], FAR), // far leg
    line([[-1, 11], [-1.6, 21]], VIOLET, 2.9), // torso
    line([[-1, 11], [-0.6, 5.5], [0, 0]], VIOLET), // near arm, holding the line
    line([[-1.6, 21], [-0.2, 28.8], [-1.6, 36.4]], VIOLET), // near leg
  );
  const head = svg('circle', { cx: -5.6 * s, cy: 5.4 * s, r: 4 * s, fill: VIOLET });
  // The cowlick: one curl that loops back over itself.
  const curl = svg('path', {
    d: `M ${-6.2 * s} ${1.6 * s} c ${-0.4 * s} ${-2.2 * s} ${1.6 * s} ${-3.4 * s} ${2.2 * s} ${-1.8 * s} c ${0.5 * s} ${1.3 * s} ${-1.4 * s} ${1.6 * s} ${-1.4 * s} ${0.2 * s} c 0 ${-1.2 * s} ${1.4 * s} ${-2 * s} ${2.6 * s} ${-1.6 * s}`,
    fill: 'none',
    stroke: VIOLET,
    'stroke-width': 0.8 * s,
    'stroke-linecap': 'round',
  });
  g.append(head, curl);
  return g;
}

export function mountTrail(root: HTMLElement, opts: Options = {}): () => void {
  const layer = svg('svg', { class: 'trail', 'aria-hidden': 'true', focusable: 'false' }) as SVGSVGElement;
  const ghost = svg('path', { class: 'trail__ghost' }) as SVGPathElement;
  const path = svg('path', { class: 'trail__line' }) as SVGPathElement;
  const hold = svg('g', {}) as SVGGElement;
  const loopi = hangingLoopi();
  hold.append(loopi);
  layer.append(ghost, path, hold);
  root.prepend(layer);

  let segs: Seg[] = [];
  let total = 0;
  let stops: HTMLElement[] = [];
  let stopLens: number[] = [];
  let rootTop = 0;
  let angle = 0;
  let spin = 0;
  let lastY = scrollY;
  let raf = 0;
  let animating = false;

  function build() {
    const box = root.getBoundingClientRect();
    rootTop = box.top + scrollY;
    const width = box.width;
    const height = root.scrollHeight;
    layer.setAttribute('viewBox', `0 0 ${width} ${height}`);
    layer.style.height = `${height}px`;
    const cssX = parseFloat(getComputedStyle(root).getPropertyValue('--trail-x'));
    const x = opts.x ?? (Number.isFinite(cssX) ? cssX : 32);
    const r = opts.r ?? 17;
    stops = [...root.querySelectorAll<HTMLElement>('[data-trail-stop]')].filter((el) => el.offsetParent !== null);
    if (!stops.length) return;
    const ys = stops.map((el) => {
      const b = el.getBoundingClientRect();
      return b.top + scrollY - rootTop + b.height / 2;
    });
    const end = height - 40;
    let d = `M ${x} ${ys[0] - 120}`;
    const pieces: { kind: 'line' | 'loop'; d: string; y0: number; y1: number }[] = [];
    let cy = ys[0] - 120;
    ys.forEach((y) => {
      pieces.push({ kind: 'line', d: ` L ${x} ${y}`, y0: cy, y1: y });
      // A loop tangent to the line, like the loop in Loopi's mark.
      pieces.push({
        kind: 'loop',
        d: ` A ${r} ${r} 0 1 0 ${x + 2 * r} ${y} A ${r} ${r} 0 1 0 ${x} ${y}`,
        y0: y,
        y1: y + r * 2.4,
      });
      cy = y + r * 2.4;
    });
    // The exit flick from the mark: the trail ends by kicking up and off to the right.
    pieces.push({ kind: 'line', d: ` L ${x} ${end - 30} Q ${x} ${end}, ${x + 34} ${end - 26}`, y0: cy, y1: end });

    // Measure each piece's length by building the path cumulatively.
    segs = [];
    let built = d;
    let prevLen = 0;
    const probe = svg('path', {}) as SVGPathElement;
    layer.append(probe);
    for (const p of pieces) {
      built += p.d;
      probe.setAttribute('d', built);
      const len = probe.getTotalLength();
      segs.push({ y0: p.y0, y1: p.y1, l0: prevLen, l1: len });
      prevLen = len;
    }
    probe.remove();
    d = built;
    total = prevLen;
    path.setAttribute('d', d);
    ghost.setAttribute('d', d);
    path.style.strokeDasharray = `${total} ${total}`;
    // The length at which each stop's loop is complete.
    stopLens = segs.filter((_, i) => i % 2 === 1).map((s) => s.l1);
    update(true);
  }

  function lengthAt(y: number): number {
    for (const s of segs) {
      if (y < s.y0) return s.l0;
      if (y <= s.y1) return s.l0 + (s.l1 - s.l0) * clamp((y - s.y0) / Math.max(1, s.y1 - s.y0));
    }
    return total;
  }

  function update(force = false) {
    if (!segs.length) return;
    const reduce = prefersReducedMotion();
    const y = scrollY - rootTop + innerHeight * (opts.at ?? 0.58);
    const len = reduce ? total : lengthAt(y);
    path.style.strokeDashoffset = String(total - len);
    const tip = path.getPointAtLength(Math.max(0.01, len));
    hold.setAttribute('transform', `translate(${tip.x} ${tip.y})`);
    stops.forEach((el, i) => el.toggleAttribute('data-trail-reached', len >= stopLens[i] - 1));
    stops.forEach((el, i) => (el.dataset.trailState = len >= stopLens[i] - 1 ? 'reached' : 'ahead'));
    layer.classList.toggle('trail--done', len >= total - 1);
    if (reduce) {
      loopi.setAttribute('transform', '');
      return;
    }
    // Sway: a damped pendulum pushed by how fast the page moves.
    const v = scrollY - lastY;
    lastY = scrollY;
    spin += clamp(v, -60, 60) * 0.0009;
    if (!animating || force) kick();
  }

  function kick() {
    if (animating) return;
    animating = true;
    const step = () => {
      spin += -angle * 0.012 - spin * 0.06;
      angle = clamp(angle + spin, -0.5, 0.5);
      loopi.setAttribute('transform', `rotate(${(angle * 180) / Math.PI})`);
      if (Math.abs(angle) < 0.0015 && Math.abs(spin) < 0.0004) {
        animating = false;
        angle = 0;
        loopi.setAttribute('transform', '');
        return;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  let queued = false;
  const onScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      update();
    });
  };
  const ro = new ResizeObserver(() => build());
  ro.observe(root);
  addEventListener('scroll', onScroll, { passive: true });
  // Media and fonts change heights after load.
  addEventListener('load', build);
  build();

  return () => {
    ro.disconnect();
    removeEventListener('scroll', onScroll);
    removeEventListener('load', build);
    cancelAnimationFrame(raf);
    layer.remove();
  };
}
