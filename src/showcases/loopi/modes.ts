/**
 * <loopi-modes>: the five challenge modes as the app's Practice rack presents them, lightest (most
 * help) to heaviest (no help). Each weight plays a real attempt filmed in the app, wrong answer
 * included, with the feedback it gave; the rack clip shows Loopi lifting that weight.
 *
 * Attributes
 *   drive         scroll | manual   scroll: progress through `scroll-track` moves along the rack
 *   scroll-track  CSS selector of the tall ancestor that drives it
 */
import { getFilm, type LoopiFilm } from '../core/film';
import { h, svg } from '../core/env';
import { stepAt, trackProgress } from '../core/scroll';
import { modes, type Mode } from './content';

function weightIcon(i: number): SVGElement {
  const s = svg('svg', { viewBox: '0 0 64 40', class: 'lmo__icon', 'aria-hidden': 'true' });
  const r = 7 + i * 2.6;
  s.append(svg('rect', { x: 4, y: 18.5, width: 56, height: 3, rx: 1.5, class: 'lmo__bar' }));
  for (const x of [17 - i * 1.2, 47 + i * 1.2]) {
    s.append(svg('rect', { x: x - 3, y: 20 - r, width: 6, height: r * 2, rx: 2.5, class: 'lmo__plate' }));
  }
  return s;
}

export class LoopiModes extends HTMLElement {
  private film!: LoopiFilm;
  private rack!: LoopiFilm;
  private buttons: HTMLButtonElement[] = [];
  private info!: HTMLElement;
  private caps!: HTMLOListElement;
  private index = -1;
  private chosen = false;
  private cleanups: (() => void)[] = [];
  private built = false;

  connectedCallback() {
    if (this.built) return;
    this.built = true;
    this.classList.add('lmo');
    const rackRow = h('div', { class: 'lmo__rack', role: 'tablist', 'aria-label': 'Challenge modes, lightest to heaviest' });
    this.buttons = modes.map((m, i) => {
      const b = h(
        'button',
        { type: 'button', role: 'tab', class: 'lmo__weight', 'aria-selected': 'false' },
        weightIcon(i),
        h('span', { class: 'lmo__name' }, m.name),
        h('span', { class: 'lmo__load' }, m.weight),
      );
      b.addEventListener('click', () => {
        // Once the visitor picks a weight, stop advancing on our own.
        this.chosen = true;
        this.show(i, true);
      });
      rackRow.append(b);
      return b;
    });
    rackRow.prepend(h('span', { class: 'lmo__scale', 'aria-hidden': 'true' }, h('span', {}, 'More help'), h('span', {}, 'Less help')));
    this.film = h('loopi-film', { frame: 'phone', playback: 'auto' });
    this.rack = h('loopi-film', {
      film: 'rack',
      frame: 'detail',
      playback: 'chapter',
      label: 'The Practice tab’s weight rack in the app, with Loopi lifting the weight for the chosen mode.',
    });
    this.info = h('div', { class: 'lmo__info' });
    this.caps = h('ol', { class: 'lmo__caps' });
    this.replaceChildren(
      rackRow,
      h(
        'div',
        { class: 'lmo__body' },
        h('div', { class: 'lmo__phone' }, this.film),
        h('div', { class: 'lmo__side' }, this.info, this.caps, h('figure', { class: 'lmo__rackfig' }, this.rack, h('figcaption', {}, 'The same weights on the app’s Practice tab.'))),
      ),
    );
    this.film.addEventListener('filmchapter', (e) => {
      const i = (e as CustomEvent).detail.index;
      [...this.caps.children].forEach((li, k) => li.toggleAttribute('data-active', k === i));
    });
    // advance: when an attempt finishes, move on to the next, heavier weight (and back to the lightest).
    this.film.addEventListener('filmend', (e) => {
      if (!this.hasAttribute('advance') || this.chosen) return;
      e.preventDefault();
      this.show((this.index + 1) % modes.length, false);
    });
    rackRow.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      this.chosen = true;
      this.show((this.index + d + modes.length) % modes.length, true);
    });

    if (this.getAttribute('drive') === 'scroll') {
      const track = this.closest(this.getAttribute('scroll-track') ?? '[data-showcase-track]') as HTMLElement | null;
      if (track) this.cleanups.push(trackProgress(track, (p) => this.show(stepAt(p, modes.length).index, false)));
    }
    this.show(0, false);
  }

  disconnectedCallback() {
    this.cleanups.forEach((c) => c());
    this.cleanups = [];
    this.built = false;
  }

  private show(i: number, user: boolean) {
    if (i === this.index) return;
    this.index = i;
    const m: Mode = modes[i];
    this.buttons.forEach((b, k) => {
      b.setAttribute('aria-selected', String(k === i));
      b.tabIndex = k === i ? 0 : -1;
    });
    if (user) this.buttons[i].focus();
    this.film.setAttribute('label', `A real attempt at ${m.challenge} in ${m.appName} mode, filmed in the app, including a wrong answer and its feedback.`);
    this.film.setAttribute('film', m.film);
    this.info.replaceChildren(
      h('h3', {}, m.name),
      h('p', { class: 'lmo__app' }, `In the app: ${m.appName}. On the rack: ${m.weight}.`),
      h('p', { class: 'lmo__rackline' }, m.rack),
      h('p', { class: 'lmo__challenge' }, m.challenge),
    );
    const data = getFilm(m.film);
    this.caps.replaceChildren(
      ...(data?.chapters ?? []).map((c) => h('li', { 'data-id': c.id }, m.captions[c.id] ?? '')),
    );
    // The rack film has one chapter per mode, in the same order.
    const rackData = getFilm('rack');
    const ci = rackData?.chapters.findIndex((c) => c.id === m.id) ?? -1;
    if (ci >= 0) this.rack.chapter = ci;
  }
}
