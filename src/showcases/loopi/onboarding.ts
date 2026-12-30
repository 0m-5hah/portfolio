/**
 * <loopi-onboarding>: Loopi's first run, as one film with a map of the world it happens in.
 *
 * Attributes
 *   drive         scroll | auto      scroll: progress through `scroll-track` scrubs the film, one equal
 *                                    share of scroll per moment. auto: the film plays and loops.
 *   scroll-track  CSS selector of the tall ancestor that drives it (drive="scroll")
 *   map           "off" hides the world map
 *
 * With reduced motion (or drive="storyboard") it shows every moment as a still with its caption.
 */
import { getFilm, type LoopiFilm } from '../core/film';
import { clamp, h, mediaUrl, prefersReducedMotion, onReducedMotionChange, richText, svg } from '../core/env';
import { stepAt, trackProgress } from '../core/scroll';
import { onboarding, onboardingRoute, onboardingTiles } from './content';

const TW = 70; // tile size in map units: a phone screen's proportions
const TH = 152;
const GAP = 22;
const ROW_GAP = 46; // room for labels under the top row

/** Which chapter's last frame shows each screen, for the map's thumbnails. */
const TILE_STILL: Record<string, string> = {
  start: 'launch',
  welcome: 'intro',
  language: 'lasso',
  level: 'hook',
  goal: 'swing',
  account: 'run',
  home: 'home',
};

export class LoopiOnboarding extends HTMLElement {
  private film!: LoopiFilm;
  private captions: HTMLLIElement[] = [];
  private segs: SVGPathElement[] = [];
  private tiles = new Map<string, SVGGElement>();
  private dot!: SVGCircleElement;
  private cleanups: (() => void)[] = [];
  private current = -1;

  connectedCallback() {
    this.render();
    this.cleanups.push(onReducedMotionChange(() => this.render()));
  }

  disconnectedCallback() {
    this.cleanups.forEach((c) => c());
    this.cleanups = [];
  }

  private get storyboard() {
    return this.getAttribute('drive') === 'storyboard' || prefersReducedMotion();
  }

  private render() {
    this.cleanups.forEach((c) => c());
    this.cleanups = [];
    this.current = -1;
    const data = getFilm('onboarding');
    if (!data) return;
    this.classList.add('lob');
    this.classList.toggle('lob--storyboard', this.storyboard);

    if (this.storyboard) {
      this.replaceChildren(
        h(
          'ol',
          { class: 'lob__board' },
          ...data.chapters.map((c) => {
            const cap = onboarding[c.id];
            return h(
              'li',
              {},
              h('img', { src: mediaUrl(this, c.still), alt: '', loading: 'lazy', width: 320, height: 693 }),
              h('h3', {}, cap?.title ?? c.id),
              h('p', {}, richText(cap?.text ?? '')),
            );
          }),
        ),
      );
      return;
    }

    const drive = this.getAttribute('drive') ?? 'auto';
    this.film = h('loopi-film', {
      film: 'onboarding',
      frame: 'phone',
      playback: drive === 'scroll' ? 'scroll' : 'auto',
      label: 'Loopi’s onboarding, filmed in the app: the launch mark, the wordmark’s i becoming Loopi, a lasso, a fall, a question-mark grappling hook, a swing on the progress bar and a portal to Home.',
    }) as unknown as LoopiFilm;

    this.captions = data.chapters.map((c, i) => {
      const cap = onboarding[c.id];
      return h(
        'li',
        { class: 'lob__cap', 'data-i': i },
        h('h3', {}, cap?.title ?? c.id),
        h('p', {}, richText(cap?.text ?? '')),
        cap?.how ? h('p', { class: 'lob__how' }, richText(cap.how)) : null,
      );
    });
    const side = h(
      'div',
      { class: 'lob__side' },
      h('ol', { class: 'lob__caps' }, ...this.captions),
      this.getAttribute('map') === 'off' ? null : this.buildMap(),
    );
    this.replaceChildren(h('div', { class: 'lob__stage' }, h('div', { class: 'lob__phone' }, this.film), side));
    this.measure();

    this.addEventListener('filmchapter', this.onChapter as EventListener);
    this.cleanups.push(() => this.removeEventListener('filmchapter', this.onChapter as EventListener));

    if (drive === 'scroll') {
      const track = this.closest(this.getAttribute('scroll-track') ?? '[data-showcase-track]') as HTMLElement | null;
      if (track) {
        const n = data.chapters.length;
        this.cleanups.push(
          trackProgress(track, (p) => {
            const { index, local } = stepAt(p, n);
            const c = data.chapters[index];
            // Hold briefly at both ends of each moment so its caption can be read.
            const u = clamp((local - 0.08) / 0.84);
            this.film.seek(c.start + (c.end - c.start) * u);
            this.drawRoute(index, u);
          }),
        );
      }
    }
    this.setActive(0);
    this.drawRoute(0, 0);
  }

  private onChapter = (e: CustomEvent<{ index: number }>) => {
    if (e.target !== this.film) return;
    this.setActive(e.detail.index);
    if (this.getAttribute('drive') !== 'scroll') this.drawRoute(e.detail.index, 1);
  };

  private setActive(i: number) {
    if (i === this.current) return;
    this.current = i;
    this.captions.forEach((li, k) => li.toggleAttribute('data-active', k === i));
    const id = getFilm('onboarding')!.chapters[i]?.id;
    const tile = id ? onboarding[id]?.tile : undefined;
    this.tiles.forEach((g, key) => g.toggleAttribute('data-active', key === tile));
  }

  /** The route draws up to the current moment; the hop that belongs to it draws as it plays. */
  private drawRoute(index: number, u: number) {
    this.setActive(index);
    const chapters = getFilm('onboarding')!.chapters;
    const order = (id: string) => chapters.findIndex((c) => c.id === id);
    const at = onboardingRoute.findIndex((r) => order(r.chapter) === index);
    const done = onboardingRoute.filter((r) => order(r.chapter) < index).length;
    this.segs.forEach((p, k) => {
      const len = Number(p.dataset.len);
      const shown = k < done ? 1 : k === at ? u : 0;
      p.style.strokeDashoffset = String(len * (1 - shown));
    });
    if (!this.dot || !this.segs.length) return;
    const seg = at >= 0 ? this.segs[at] : this.segs[Math.max(0, done - 1)];
    const t = at >= 0 ? u : done > 0 ? 1 : 0;
    const pt = seg.getPointAtLength(Number(seg.dataset.len) * t);
    this.dot.setAttribute('cx', String(pt.x));
    this.dot.setAttribute('cy', String(pt.y));
  }

  /** Path lengths can only be measured once the map is in the document. */
  private measure() {
    for (const p of this.segs) {
      const len = p.getTotalLength();
      p.dataset.len = String(len);
      p.style.strokeDasharray = `${len} ${len}`;
      p.style.strokeDashoffset = String(len);
    }
  }

  private buildMap(): SVGElement {
    const cols = 6;
    const W = cols * (TW + GAP) + GAP;
    const H = 2 * TH + ROW_GAP + GAP * 2 + 34;
    const map = svg('svg', { class: 'lob__map', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Map of the onboarding world: each screen is a cell, and Loopi travels between them.' });
    const pos = (id: string) => {
      const t = onboardingTiles.find((x) => x.id === id)!;
      return { x: GAP + t.x * (TW + GAP), y: GAP + t.y * (TH + ROW_GAP) };
    };
    const chapters = getFilm('onboarding')!.chapters;
    for (const t of onboardingTiles) {
      const { x, y } = pos(t.id);
      const g = svg('g', { class: 'lob__tile' }) as SVGGElement;
      const clipId = `lob-clip-${t.id}`;
      const clip = svg('clipPath', { id: clipId });
      clip.append(svg('rect', { x, y, width: TW, height: TH, rx: 9 }));
      g.append(clip);
      const still = chapters.find((c) => c.id === TILE_STILL[t.id])?.still;
      if (still) {
        const img = svg('image', { x, y, width: TW, height: TH, preserveAspectRatio: 'xMidYMid slice', 'clip-path': `url(#${clipId})` });
        img.setAttribute('href', mediaUrl(this, still));
        g.append(img);
      }
      g.append(svg('rect', { x, y, width: TW, height: TH, rx: 9, class: 'lob__frame' }));
      const label = svg('text', { x: x + TW / 2, y: y + TH + 16, 'text-anchor': 'middle' });
      label.textContent = t.label;
      // Long labels wrap onto two lines.
      if (t.label.includes(', ')) {
        label.textContent = '';
        t.label.split(', ').forEach((part, i) => {
          const ts = svg('tspan', { x: x + TW / 2, dy: i ? 14 : 0 });
          ts.textContent = part + (i === 0 && t.label.includes(', ') ? ',' : '');
          label.append(ts);
        });
      }
      g.append(label);
      this.tiles.set(t.id, g);
      map.append(g);
    }
    const centre = (id: string) => {
      const p = pos(id);
      return { x: p.x + TW / 2, y: p.y + TH * 0.62 };
    };
    this.segs = onboardingRoute.map((r) => {
      const a = centre(r.from);
      const b = centre(r.to);
      let d: string;
      if (r.move === 'hook') {
        // The ? hook: a loop on the spot, the screen hauled in from the right.
        d = `M${a.x} ${a.y} c 40 -10 52 -62 18 -74 c -26 -9 -44 18 -28 34`;
      } else if (r.move === 'lasso') {
        d = `M${a.x} ${a.y} C ${a.x + 30} ${a.y - 40}, ${b.x - 30} ${b.y - 40}, ${b.x} ${b.y}`;
      } else if (r.move === 'swing') {
        d = `M${a.x} ${a.y} Q ${(a.x + b.x) / 2} ${a.y + 70}, ${b.x} ${b.y}`;
      } else if (r.move === 'portal') {
        d = `M${a.x} ${a.y} C ${a.x + 40} ${a.y - 10}, ${b.x - 40} ${b.y + 10}, ${b.x} ${b.y}`;
      } else {
        d = `M${a.x} ${a.y} L ${b.x} ${b.y}`;
      }
      const p = svg('path', { d, class: `lob__seg lob__seg--${r.move}` }) as SVGPathElement;
      map.append(p);
      return p;
    });
    this.dot = svg('circle', { r: 7, class: 'lob__dot', cx: centre('start').x, cy: centre('start').y }) as SVGCircleElement;
    map.append(this.dot);
    return map;
  }
}
