/** Small shared helpers. No dependencies, no framework. */

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (t: number) => t * t * (3 - 2 * t);

const reduceQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;

/** True when the visitor asked for reduced motion. Showcases show still frames and never autoplay. */
export function prefersReducedMotion(): boolean {
  return document.documentElement.dataset.motion === 'reduce' || !!reduceQuery?.matches;
}

export function onReducedMotionChange(cb: () => void): () => void {
  reduceQuery?.addEventListener('change', cb);
  return () => reduceQuery?.removeEventListener('change', cb);
}

/** Resolve a media file name against the element's `media-base` attribute (or the global default). */
export function mediaUrl(el: Element, file: string): string {
  if (/^(https?:)?\/\//.test(file) || file.startsWith('/')) return file;
  const base =
    el.closest('[media-base]')?.getAttribute('media-base') ??
    (globalThis as { LOOPI_MEDIA_BASE?: string }).LOOPI_MEDIA_BASE ??
    '/showcases/loopi/media/';
  return base.replace(/\/?$/, '/') + file;
}

/** Calls `cb` once when the element first comes within `margin` of the viewport. */
export function whenNear(el: Element, cb: () => void, margin = '120% 0px'): () => void {
  if (!('IntersectionObserver' in window)) {
    cb();
    return () => {};
  }
  const io = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        cb();
      }
    },
    { rootMargin: margin },
  );
  io.observe(el);
  return () => io.disconnect();
}

/** Tracks whether an element is on screen. */
export function watchVisible(el: Element, cb: (visible: boolean) => void, threshold = 0.25): () => void {
  if (!('IntersectionObserver' in window)) {
    cb(true);
    return () => {};
  }
  const io = new IntersectionObserver((entries) => entries.forEach((e) => cb(e.isIntersecting)), { threshold });
  io.observe(el);
  return () => io.disconnect();
}

/** Tiny element builder: h('div', { class: 'x' }, child, 'text'). */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number | boolean | undefined> = {},
  ...children: (Node | string | null | undefined | false)[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false) continue;
    if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, String(v));
  }
  for (const c of children) if (c !== null && c !== undefined && c !== false) el.append(c);
  return el;
}

export function svg(tag: string, attrs: Record<string, string | number> = {}): SVGElement {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

/** Renders `code` in backticks as <code>, everything else as text. */
export function richText(text: string): DocumentFragment {
  const frag = document.createDocumentFragment();
  text.split(/(`[^`]+`)/g).forEach((part) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 1) frag.append(h('code', {}, part.slice(1, -1)));
    else if (part) frag.append(part);
  });
  return frag;
}
