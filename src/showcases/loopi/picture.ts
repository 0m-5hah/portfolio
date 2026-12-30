/**
 * <loopi-picture>: a "Picture it" story from the app, with each button press translated into the
 * line of code it stands for. The film plays on its own; the beat for the current press lights up,
 * and choosing a beat jumps the film to it.
 *
 * Attributes
 *   stories   comma-separated story film ids to offer (default: all in content.ts)
 */
import { getFilm, type LoopiFilm } from '../core/film';
import { h, mediaUrl, prefersReducedMotion } from '../core/env';
import { stories, type Story } from './content';

export class LoopiPicture extends HTMLElement {
  private film!: LoopiFilm;
  private rows: HTMLElement[] = [];
  private list!: HTMLOListElement;
  private tabs: HTMLButtonElement[] = [];
  private built = false;

  connectedCallback() {
    if (this.built) return;
    this.built = true;
    this.classList.add('lpic');
    const ids = this.getAttribute('stories')?.split(',').map((s) => s.trim());
    const offered = ids ? stories.filter((s) => ids.includes(s.film)) : stories;

    const tablist = h('div', { class: 'lpic__tabs', role: 'tablist', 'aria-label': 'Stories' });
    this.tabs = offered.map((s, i) => {
      const b = h(
        'button',
        { type: 'button', role: 'tab', class: 'lpic__tab', 'aria-selected': i === 0 ? 'true' : 'false' },
        h('span', { class: 'lpic__level' }, s.level),
        h('span', {}, s.title),
      );
      b.addEventListener('click', () => this.choose(s));
      tablist.append(b);
      return b;
    });

    this.film = h('loopi-film', { frame: 'phone', playback: 'auto' });
    this.list = h('ol', { class: 'lpic__beats' });
    this.replaceChildren(
      tablist,
      h('div', { class: 'lpic__body' }, h('div', { class: 'lpic__phone' }, this.film), this.list),
    );
    this.film.addEventListener('filmchapter', (e) => this.highlight((e as CustomEvent).detail.index));
    this.choose(offered[0]);
  }

  private choose(s: Story) {
    this.tabs.forEach((t, i) => t.setAttribute('aria-selected', String(stories.indexOf(s) === stories.indexOf(this.storyAt(i)))));
    this.film.setAttribute('label', `“${s.title}”, a Picture it story from ${s.level} in the app, filmed on the preview build.`);
    this.film.setAttribute('film', s.film);
    const data = getFilm(s.film);
    this.rows = s.beats.map((b, i) => {
      if (!b.code) return h('li', { hidden: true });
      const row = h(
        'li',
        { class: 'lpic__beat' },
        h(
          'button',
          { type: 'button', class: 'lpic__jump', 'aria-label': `Show “${b.press}” in the film` },
          h('span', { class: 'lpic__press' }, b.press),
        ),
        h('p', { class: 'lpic__what' }, b.picture),
        h('pre', { class: 'lpic__code', 'data-lang': s.language }, h('code', {}, b.code)),
      );
      row.querySelector('button')!.addEventListener('click', () => {
        const c = data?.chapters[i];
        if (!c) return;
        if (prefersReducedMotion()) this.film.seek(c.end - 0.05);
        else this.film.playFrom(c.start - 0.4);
        this.highlight(i);
      });
      return row;
    });
    this.list.replaceChildren(...this.rows);
    // Reduced motion: each beat shows its own still beside its code.
    if (prefersReducedMotion() && data) {
      this.rows.forEach((row, i) => {
        if (row.hidden) return;
        row.prepend(h('img', { class: 'lpic__still', src: mediaUrl(this, data.chapters[i].still), alt: '', loading: 'lazy' }));
      });
    }
    this.highlight(0);
  }

  private storyAt(i: number): Story {
    const ids = this.getAttribute('stories')?.split(',').map((s) => s.trim());
    const offered = ids ? stories.filter((s) => ids.includes(s.film)) : stories;
    return offered[i];
  }

  private highlight(i: number) {
    // "Next" presses only change scene; keep the previous line lit.
    let k = i;
    while (k > 0 && this.rows[k]?.hidden) k--;
    this.rows.forEach((r, j) => r.toggleAttribute('data-active', j === k && !r.hidden));
  }
}
