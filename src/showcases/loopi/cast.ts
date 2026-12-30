/**
 * <loopi-cast>: Loopi at work in different parts of the app, wearing the same hat in every clip.
 * Each clip plays while it's on screen (stills with reduced motion).
 */
import { h } from '../core/env';
import { mascotPlaces } from './content';

export class LoopiCast extends HTMLElement {
  private built = false;

  connectedCallback() {
    if (this.built) return;
    this.built = true;
    this.classList.add('lca');
    this.replaceChildren(
      h(
        'ul',
        { class: 'lca__list' },
        ...mascotPlaces.map((p) =>
          h(
            'li',
            { class: 'lca__item', 'data-film': p.film },
            h('loopi-film', { film: p.film, frame: 'detail', playback: 'auto', label: `Loopi on the ${p.title} screen, filmed in the app.` }),
            h('h3', {}, p.title),
            h('p', {}, p.text),
          ),
        ),
      ),
    );
  }
}
