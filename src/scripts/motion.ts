/**
 * Scroll-linked motion for the whole site.
 *
 * 1. Scenes: tall [data-scene] sections with a sticky stage. Each fires a
 *    `scene` CustomEvent with its 0–1 progress.
 * 2. Steps: [data-steps] containers mark the child [data-step] nearest the
 *    viewport centre as active (used for scrollytelling).
 * 3. The line: one SVG path that re-forms around each [data-loop] station.
 *
 *    Station attributes
 *      data-loop         shape: scribble | rect | underline | line | vline | tick | mascot | eight | glyph8 | open
 *      data-loop-at      0–1. Pins the station to a point in its [data-scene]'s progress
 *                        instead of its position on the page, so the line only takes
 *                        this shape when that part of the scene is showing.
 *      data-loop-pad     spacing around the element
 *      data-loop-width   stroke width
 *      data-loop-shadow  1 to give the line a cast shadow at this station
 *      data-loop-media   desktop | mobile
 *
 *    Each station gets data-loop-state: future, visited (the line is on it) or left (the line
 *    has moved on), so other elements (the Loopi mascot) can react.
 *
 *    The line never leaves the screen: while it travels between stations both shapes
 *    are clamped into the viewport, so it re-forms in view instead of flying off.
 *
 * Native scrolling is never intercepted. Everything runs from a single
 * requestAnimationFrame that only fires after scroll or resize.
 */

type Pt = [number, number];
type Shape = 'scribble' | 'rect' | 'underline' | 'line' | 'vline' | 'tick' | 'mascot' | 'eight' | 'glyph8' | 'open';

const N = 160;
const M = 240;
const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let reduced = reduceQuery.matches;

const TONE_COLOURS: Record<string, [number, number, number]> = {
  paper: [43, 58, 232],
  loopi: [168, 146, 255],
  night: [140, 155, 255],
  pen: [255, 255, 255],
};

/* ---------------------------------------------------------------- helpers */

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Deterministic noise so each station keeps its own hand-drawn wobble. */
function seeded(seed: number) {
  return (x: number) =>
    Math.sin(x * 1.7 + seed) * 0.6 + Math.sin(x * 3.1 + seed * 2.3) * 0.3 + Math.sin(x * 5.3 + seed * 0.7) * 0.1;
}

function hash(str: string) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return (h % 1000) / 100;
}

function resample(pts: Pt[], n: number): Pt[] {
  const lens = [0];
  for (let i = 1; i < pts.length; i++) {
    lens.push(lens[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const total = lens[lens.length - 1] || 1;
  const out: Pt[] = [];
  let j = 1;
  for (let k = 0; k < n; k++) {
    const target = (k / (n - 1)) * total;
    while (j < lens.length - 1 && lens[j] < target) j++;
    const seg = lens[j] - lens[j - 1] || 1;
    const t = (target - lens[j - 1]) / seg;
    out.push([pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * t, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * t]);
  }
  return out;
}

/** Points along an ellipse, from angle a0 to a1. */
function arc(out: Pt[], cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, steps = 60) {
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
}

/* ---------------------------------------------------------------- the Loopi figure
 * The mascot from learnloopi.com, as one continuous stroke in its 400 x 400 artwork
 * coordinates (hip at 200, 259.5). Limbs are traced out and back so the pen never lifts.
 */
const MASCOT: Pt[] = (() => {
  const hip: Pt = [200, 259.5];
  const p = (x: number, y: number): Pt => [hip[0] + x, hip[1] + y];
  const out: Pt[] = [
    p(-9.7, 109.5), p(-6.8, 55.6), p(0, 0), p(6.8, 55.6), p(9.7, 109.5), p(6.8, 55.6), p(0, 0),
    p(0, -72), p(-9.1, -29), p(-22.1, 11), p(-9.1, -29), p(0, -72),
    p(36, -97.2), p(53.8, -135.3), p(36, -97.2), p(0, -72), p(1, -81.9),
  ];
  // Head: a circle of radius 40 around (5.2, -121.7), entered from the bottom.
  const hc = p(5.2, -121.7);
  arc(out, hc[0], hc[1], 40, 40, Math.PI / 2, Math.PI / 2 + Math.PI * 2, 48);
  // Antenna curl off the top of the head.
  const curl: Pt[] = [[-3, -38], [-1, -48], [10, -54], [15, -62], [13, -71], [5, -72], [0, -63], [6, -55], [17, -53], [28, -61]];
  arc(out, hc[0], hc[1], 40, 40, Math.PI / 2 + Math.PI * 2, Math.PI * 2 + Math.PI * 1.45, 16);
  for (const c of curl) out.push([hc[0] + c[0], hc[1] + c[1]]);
  return out;
})();

/* ---------------------------------------------------------------- glyph metrics
 * For the "8" in the EightScope score, measure the real digit so the drawn 8 has the
 * same height, width and baseline as the "5" next to it.
 */
type Glyph = { ascentFromTop: number; left: number; right: number; ink: number; stem: number };
const glyphCache = new WeakMap<HTMLElement, Glyph>();
const ctx2d = document.createElement('canvas').getContext('2d');

function measureGlyph(el: HTMLElement) {
  if (!ctx2d) return;
  const cs = getComputedStyle(el);
  const size = parseFloat(cs.fontSize);
  ctx2d.font = `${cs.fontWeight} ${size}px ${cs.fontFamily}`;
  const m = ctx2d.measureText('8');
  // The station is an inline span holding an invisible "8", so its box is the font's
  // content area and the baseline sits one font ascent below its top.
  const baseline = m.fontBoundingBoxAscent ?? size * 0.9;
  glyphCache.set(el, {
    ascentFromTop: baseline - m.actualBoundingBoxAscent,
    left: -m.actualBoundingBoxLeft,
    right: m.actualBoundingBoxRight,
    ink: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent,
    stem: size * 0.105,
  });
}

/* ---------------------------------------------------------------- shapes */

function shapeFor(el: HTMLElement, r: DOMRect, vw: number): Pt[] {
  const shape = (el.dataset.loop || 'scribble') as Shape;
  const pad = Number(el.dataset.loopPad ?? 18);
  const noise = seeded(hash(el.id || el.className || shape));
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  const raw: Pt[] = [];

  if (shape === 'scribble') {
    // A pen loop: a little over one turn, slightly tilted, not quite closing on itself.
    // Tall targets need a rounder loop so their corners stay inside it.
    const tall = r.height / r.width > 0.45;
    let rx = tall ? Math.max((r.width / 2) * 1.36, r.width / 2 + pad) : r.width / 2 + pad * 1.6;
    const ry = tall ? Math.max((r.height / 2) * 1.2, r.height / 2 + pad) : r.height / 2 + pad;
    rx = Math.min(rx, vw / 2 - 8);
    const lcx = Math.min(Math.max(cx, rx + 8), vw - rx - 8);
    const tilt = (-3 * Math.PI) / 180;
    for (let i = 0; i <= M; i++) {
      const t = i / M;
      const a = Math.PI * 0.94 - t * Math.PI * 2 * 1.1;
      const grow = 1 + 0.045 * t + 0.018 * noise(a * 1.3);
      const x0 = Math.cos(a) * rx * grow;
      const y0 = Math.sin(a) * ry * grow;
      raw.push([lcx + x0 * Math.cos(tilt) - y0 * Math.sin(tilt), cy + x0 * Math.sin(tilt) + y0 * Math.cos(tilt)]);
    }
  } else if (shape === 'rect') {
    const rr0 = Number(el.dataset.loopRadius ?? 40) + pad;
    const x0 = r.left - pad;
    const y0 = r.top - pad;
    const w = r.width + pad * 2;
    const h = r.height + pad * 2;
    const rr = Math.min(rr0, w / 2, h / 2);
    raw.push([x0 + w / 2, y0], [x0 + w - rr, y0]);
    arc(raw, x0 + w - rr, y0 + rr, rr, rr, -Math.PI / 2, 0, 24);
    raw.push([x0 + w, y0 + h - rr]);
    arc(raw, x0 + w - rr, y0 + h - rr, rr, rr, 0, Math.PI / 2, 24);
    raw.push([x0 + rr, y0 + h]);
    arc(raw, x0 + rr, y0 + h - rr, rr, rr, Math.PI / 2, Math.PI, 24);
    raw.push([x0, y0 + rr]);
    arc(raw, x0 + rr, y0 + rr, rr, rr, Math.PI, Math.PI * 1.5, 24);
    raw.push([x0 + w / 2 + 2, y0]);
  } else if (shape === 'underline') {
    const y = r.bottom + pad * 0.5;
    const x0 = r.left - r.width * 0.02;
    const x1 = r.right + r.width * 0.03;
    for (let i = 0; i <= M; i++) {
      const t = i / M;
      raw.push([x0 + (x1 - x0) * t, y + Math.sin(t * Math.PI) * 5 - t * 6 + noise(t * 6) * 1.5]);
    }
  } else if (shape === 'line') {
    const y = r.top + r.height * Number(el.dataset.loopY ?? 0.5);
    for (let i = 0; i <= M; i++) {
      const t = i / M;
      raw.push([r.left + r.width * t, y + noise(t * 9) * 1.2]);
    }
  } else if (shape === 'vline') {
    // A timeline running down the left edge.
    const x = Math.max(r.left - pad, 8);
    for (let i = 0; i <= M; i++) {
      const t = i / M;
      raw.push([x + noise(t * 7) * 1.6, r.top + r.height * t]);
    }
  } else if (shape === 'tick') {
    // A hand-drawn check mark filling the element.
    const pts: Pt[] = [
      [r.left, r.top + r.height * 0.52],
      [r.left + r.width * 0.36, r.bottom],
      [r.right, r.top],
    ];
    for (let s = 0; s < 2; s++) {
      for (let i = 0; i <= M / 2; i++) {
        const t = i / (M / 2);
        const a = pts[s];
        const b = pts[s + 1];
        raw.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * (s ? -3 : 2)]);
      }
    }
  } else if (shape === 'mascot') {
    const s = Math.min(r.width, r.height) / 400;
    const ox = cx - 200 * s;
    const oy = cy - 200 * s;
    for (const [x, y] of MASCOT) raw.push([ox + x * s, oy + y * s]);
  } else if (shape === 'eight') {
    // A figure of eight filling the element (the EightScope case study's eight areas).
    const rx = r.width / 2 + pad;
    const ry = r.height / 2 + pad;
    for (let i = 0; i <= M; i++) {
      const a = (i / M) * Math.PI * 2;
      raw.push([cx + Math.sin(2 * a) * rx, cy - Math.cos(a) * ry]);
    }
  } else if (shape === 'glyph8') {
    const g = glyphCache.get(el);
    const sw = g ? g.stem : 8;
    const left = r.left + (g ? g.left : 0) + sw / 2;
    const right = r.left + (g ? g.right : r.width) - sw / 2;
    const top = r.top + (g ? g.ascentFromTop : 0) + sw / 2;
    const ink = (g ? g.ink : r.height) - sw;
    const gw = right - left;
    const mx = (left + right) / 2;
    // A typographic 8: a smaller upper bowl sitting on a larger lower bowl.
    const split = 0.46;
    const ryT = (ink * split) / 2;
    const ryB = (ink * (1 - split)) / 2;
    const cyT = top + ryT;
    const cyB = top + ink * split + ryB;
    arc(raw, mx, cyT, gw * 0.42, ryT, Math.PI / 2, Math.PI / 2 + Math.PI * 2, 80);
    arc(raw, mx, cyB, gw * 0.5, ryB, -Math.PI / 2, -Math.PI / 2 - Math.PI * 2, 90);
  } else if (shape === 'open') {
    const x1 = vw + 60;
    for (let i = 0; i <= M; i++) {
      const t = i / M;
      raw.push([r.left + (x1 - r.left) * t, cy + Math.sin(t * Math.PI * 2) * 10 * (1 - t)]);
    }
  }
  if (raw.length < 2) raw.push([cx, cy], [cx + 1, cy]);
  return resample(raw, N);
}

/** Keep a shape on screen: if it has scrolled away, hold it against the nearest edge. */
function keepInView(pts: Pt[], vh: number): Pt[] {
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p[1] < minY) minY = p[1];
    if (p[1] > maxY) maxY = p[1];
  }
  const h = maxY - minY;
  const margin = Math.min(vh * 0.08, 60);
  let dy = 0;
  if (h < vh - margin * 2) {
    if (minY < margin) dy = margin - minY;
    else if (maxY > vh - margin) dy = vh - margin - maxY;
  } else {
    // Taller than the screen: just make sure some of it is showing.
    if (maxY < vh * 0.35) dy = vh * 0.35 - maxY;
    else if (minY > vh * 0.65) dy = vh * 0.65 - minY;
  }
  return dy ? pts.map((p) => [p[0], p[1] + dy] as Pt) : pts;
}

/* ---------------------------------------------------------------- state */

let sceneEls: HTMLElement[] = [];
let stepGroupEls: { group: HTMLElement; steps: HTMLElement[] }[] = [];
let stationEls: HTMLElement[] = [];
const toneCache = new WeakMap<HTMLElement, [number, number, number]>();
const sceneOf = new WeakMap<HTMLElement, HTMLElement>();
const sceneProgress = new WeakMap<HTMLElement, number>();
const stateCache = new WeakMap<HTMLElement, string>();

function collect() {
  sceneEls = Array.from(document.querySelectorAll<HTMLElement>('[data-scene]'));
  stepGroupEls = Array.from(document.querySelectorAll<HTMLElement>('[data-steps]')).map((group) => ({
    group,
    steps: Array.from(group.querySelectorAll<HTMLElement>('[data-step]')),
  }));
  stationEls = Array.from(document.querySelectorAll<HTMLElement>('[data-loop]'));
  for (const el of stationEls) {
    const host = el.closest<HTMLElement>('[data-tone]');
    toneCache.set(el, TONE_COLOURS[host?.dataset.tone || 'paper'] || TONE_COLOURS.paper);
    if (el.dataset.loopAt != null) {
      const scene = el.closest<HTMLElement>('[data-scene]');
      if (scene) sceneOf.set(el, scene);
    }
    if (el.dataset.loop === 'glyph8') measureGlyph(el);
  }
}

const svg = document.querySelector<SVGSVGElement>('.loop-layer');
const path = svg?.querySelector<SVGPathElement>('.loop-line');
const shadow = svg?.querySelector<SVGPathElement>('.loop-shadow');
const tip = svg?.querySelector('circle');
let drawing = false;
let lastD = '';
let lastColour = '';
let lastWidth = '';
let lastShadow = '';

/* ---------------------------------------------------------------- frame
 * Each frame reads all geometry first, then writes. Nothing written in a frame
 * is read back in the same frame, so the browser never lays out twice.
 */

let queued = false;

function frame() {
  queued = false;
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  // ---- read
  const sceneRects = new Map<HTMLElement, DOMRect>();
  for (const el of sceneEls) sceneRects.set(el, el.getBoundingClientRect());
  const stepCentres = stepGroupEls.map(({ steps }) =>
    steps.map((s) => {
      const r = s.getBoundingClientRect();
      return r.top + r.height / 2;
    }),
  );
  const desktop = vw >= 900;
  const stations = stationEls.filter((el) => {
    const media = el.dataset.loopMedia;
    if (media === 'desktop' && !desktop) return false;
    if (media === 'mobile' && desktop) return false;
    return el.offsetParent !== null;
  });
  const rects = stations.map((s) => s.getBoundingClientRect());
  const scrollY = window.scrollY;
  const docHeight = document.documentElement.scrollHeight;

  // Where each station "happens" on screen. Pinned stations happen at a point in
  // their scene's progress, so the line takes their shape only at that moment.
  // data-loop-offset (a fraction of the viewport) delays a station that sits close to the previous one.
  // A pinned station with data-loop-until holds its shape from data-loop-at to that point.
  const anchorsRaw: number[] = [];
  const endsRaw: number[] = [];
  stations.forEach((el, k) => {
    const scene = sceneOf.get(el);
    const sr = scene && sceneRects.get(scene);
    const offset = Number(el.dataset.loopOffset ?? 0) * vh;
    if (sr) {
      const travel = Math.max(1, sr.height - vh);
      const at = Number(el.dataset.loopAt);
      const until = Number(el.dataset.loopUntil ?? at);
      anchorsRaw.push(sr.top + at * travel + vh * 0.5 + offset);
      endsRaw.push(sr.top + Math.max(at, until) * travel + vh * 0.5 + offset);
    } else {
      const c = rects[k].top + rects[k].height / 2 + offset;
      anchorsRaw.push(c);
      endsRaw.push(c);
    }
  });
  // Visit stations in the order they happen, not the order they appear in the markup.
  const order = stations.map((_, k) => k).sort((x, y) => anchorsRaw[x] - anchorsRaw[y]);

  // ---- write
  const scenesMoved = writeScenes(sceneRects, vh);
  writeSteps(stepCentres, vh);
  writeLoop(
    order.map((k) => stations[k]),
    order.map((k) => rects[k]),
    order.map((k) => anchorsRaw[k]),
    order.map((k) => endsRaw[k]),
    vw,
    vh,
    scrollY,
    docHeight,
  );

  // A scene may have changed an element the line follows (the case-time bar).
  // One extra frame lets the line pick up the new size.
  if (scenesMoved) requestFrame();
}

function writeScenes(sceneRects: Map<HTMLElement, DOMRect>, vh: number) {
  let moved = false;
  for (const el of sceneEls) {
    const r = sceneRects.get(el)!;
    const p = reduced ? 1 : clamp(-r.top / Math.max(1, r.height - vh));
    const prev = sceneProgress.get(el) ?? -1;
    if (Math.abs(prev - p) < 0.0005) continue;
    moved = true;
    sceneProgress.set(el, p);
    el.dispatchEvent(new CustomEvent('scene', { detail: p }));
  }
  return moved;
}

function writeSteps(stepCentres: number[][], vh: number) {
  stepGroupEls.forEach(({ group, steps }, k) => {
    let best = 0;
    let bestD = Infinity;
    stepCentres[k].forEach((c, i) => {
      const d = Math.abs(c - vh * 0.5);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    if (group.dataset.active !== String(best)) {
      group.dataset.active = String(best);
      steps.forEach((s, i) => s.toggleAttribute('data-current', i === best));
      group.dispatchEvent(new CustomEvent('step', { detail: best }));
    }
  });
}

function setState(el: HTMLElement, state: string) {
  if (stateCache.get(el) === state) return;
  stateCache.set(el, state);
  el.dataset.loopState = state;
  el.dispatchEvent(new CustomEvent('loopstate', { detail: state }));
}

function writeLoop(
  stations: HTMLElement[],
  rects: DOMRect[],
  anchors: number[],
  ends: number[],
  vw: number,
  vh: number,
  scrollY: number,
  docHeight: number,
) {
  if (!svg || !path || !tip) return;
  if (!stations.length) return hide();

  // Near the end of the page, move the focus down so the last station is always reached.
  const tail = clamp((scrollY + vh - (docHeight - vh * 0.9)) / (vh * 0.9));
  const focus = vh * (0.5 + 0.45 * tail);

  let i = -1;
  for (let k = 0; k < anchors.length; k++) if (anchors[k] <= focus) i = k;

  const baseW = vw < 640 ? 2.2 : 2.8;
  const widthOf = (el: HTMLElement) => {
    if (el.dataset.loop === 'glyph8') return glyphCache.get(el)?.stem ?? 8;
    return Number(el.dataset.loopWidth ?? baseW);
  };
  const toneOf = (el: HTMLElement) => toneCache.get(el) || TONE_COLOURS.paper;
  const shadowOf = (el: HTMLElement) => (el.dataset.loopShadow === '1' ? 1 : 0);

  let a: Pt[];
  let width: number;
  let colour: [number, number, number];
  let shadowAmt: number;
  let arrived: number;
  let leaving = -1;

  if (i < 0 || i >= stations.length - 1) {
    const idx = i < 0 ? 0 : stations.length - 1;
    a = keepInView(shapeFor(stations[idx], rects[idx], vw), vh);
    colour = toneOf(stations[idx]);
    width = widthOf(stations[idx]);
    shadowAmt = shadowOf(stations[idx]);
    arrived = i < 0 ? -1 : idx;
  } else {
    const A = stations[i];
    const B = stations[i + 1];
    // Hold A until its hold ends, then travel towards B.
    const from = Math.min(ends[i], anchors[i + 1]);
    const span = anchors[i + 1] - from || 1;
    const raw = focus <= from ? 0 : clamp((focus - from) / span);
    // Hold each shape for a while, then re-form into the next one.
    let e = clamp((raw - 0.25) / 0.5);
    e = reduced ? (raw < 0.5 ? 0 : 1) : easeInOut(e);
    const SA = e < 1 ? keepInView(shapeFor(A, rects[i], vw), vh) : null;
    const SB = e > 0 ? keepInView(shapeFor(B, rects[i + 1], vw), vh) : null;
    if (SA && SB) a = SA.map((p, k) => [p[0] + (SB[k][0] - p[0]) * e, p[1] + (SB[k][1] - p[1]) * e]);
    else a = (SA || SB)!;
    const ca = toneOf(A);
    const cb = toneOf(B);
    colour = [0, 1, 2].map((c) => Math.round(ca[c] + (cb[c] - ca[c]) * e)) as [number, number, number];
    width = widthOf(A) + (widthOf(B) - widthOf(A)) * e;
    shadowAmt = shadowOf(A) + (shadowOf(B) - shadowOf(A)) * e;
    arrived = e > 0.97 ? i + 1 : i;
    if (e > 0.18) leaving = i;
  }

  // future: not reached yet. visited: the line is on it. left: the line has moved on.
  stations.forEach((el, k) =>
    setState(el, k < arrived || k === leaving ? 'left' : k === arrived ? 'visited' : 'future'),
  );

  // Quadratic curves through the midpoints keep the line smooth with few points.
  const f = (v: number) => Math.round(v * 10) / 10;
  const parts: string[] = ['M' + f(a[0][0]) + ' ' + f(a[0][1])];
  for (let k = 1; k < a.length - 1; k++) {
    parts.push('Q' + f(a[k][0]) + ' ' + f(a[k][1]) + ' ' + f((a[k][0] + a[k + 1][0]) / 2) + ' ' + f((a[k][1] + a[k + 1][1]) / 2));
  }
  const z = a[a.length - 1];
  parts.push('L' + f(z[0]) + ' ' + f(z[1]));
  const d = parts.join('');
  if (d !== lastD) {
    path.setAttribute('d', (lastD = d));
    shadow?.setAttribute('d', d);
  }

  const c = `rgb(${colour[0]},${colour[1]},${colour[2]})`;
  if (c !== lastColour) svg.style.setProperty('--loop-color', (lastColour = c));
  const sh = (shadowAmt * 0.13).toFixed(3);
  if (sh !== lastShadow) svg.style.setProperty('--loop-shadow', (lastShadow = sh));
  const w = width.toFixed(1);
  if (w !== lastWidth) {
    path.setAttribute('stroke-width', (lastWidth = w));
    shadow?.setAttribute('stroke-width', w);
    tip.setAttribute('r', String(Math.min(width, 3) * 1.35));
  }
  if (!drawing) {
    tip.setAttribute('cx', String(f(z[0])));
    tip.setAttribute('cy', String(f(z[1])));
  }
}

function hide() {
  if (lastD && path) {
    path.setAttribute('d', (lastD = ''));
    shadow?.setAttribute('d', '');
  }
  if (tip) tip.setAttribute('cx', '-50');
}

export function requestFrame() {
  if (!queued) {
    queued = true;
    requestAnimationFrame(frame);
  }
}

/* ---------------------------------------------------------------- start */

collect();
window.addEventListener('scroll', requestFrame, { passive: true });
let resizeTimer = 0;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => {
    collect();
    requestFrame();
  }, 100);
});
window.addEventListener('loop:update', () => {
  collect();
  requestFrame();
});
document.fonts?.ready.then(() => {
  collect();
  requestFrame();
});
reduceQuery.addEventListener('change', (e) => {
  reduced = e.matches;
  requestFrame();
});

frame();

// The one load moment: draw the first loop in, on the dash offset, so the main
// thread does no per-frame work while it plays.
if (!reduced && path && tip && window.scrollY < 40 && typeof path.animate === 'function') {
  drawing = true;
  const drawn = [path, shadow].filter(Boolean) as SVGPathElement[];
  for (const el of drawn) {
    el.setAttribute('stroke-dasharray', '1 1');
    el.style.strokeDashoffset = '1';
  }
  tip.setAttribute('cx', '-50');
  const timing: KeyframeAnimationOptions = {
    duration: 1500,
    delay: 350,
    easing: 'cubic-bezier(0.33, 1, 0.68, 1)',
    fill: 'forwards',
  };
  const anims = drawn.map((el) => el.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], timing));
  anims[0].finished.then(() => {
    for (const x of anims) x.cancel();
    for (const el of drawn) {
      el.style.strokeDashoffset = '';
      el.removeAttribute('stroke-dasharray');
    }
    drawing = false;
    requestFrame();
  });
}

export { smooth, clamp };
