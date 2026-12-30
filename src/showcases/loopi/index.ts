/**
 * Loopi showcases: one import registers every element.
 *
 *   import '…/showcases/loopi/index';            // in a bundler (Astro, Vite, Next…)
 *   <script type="module" src="loopi-showcases.js"></script>   // or the prebuilt bundle
 *
 * Elements: <loopi-film> <loopi-onboarding> <loopi-picture> <loopi-trace> <loopi-modes>
 *           <loopi-rating> <loopi-cast>. See src/showcases/README.md.
 */
import { defineFilm, registerFilms, type FilmData } from '../core/film';
import films from './data/films.json';
import { LoopiOnboarding } from './onboarding';
import { LoopiPicture } from './picture';
import { LoopiTrace } from './trace';
import { LoopiModes } from './modes';
import { LoopiRating } from './rating';
import { LoopiCast } from './cast';

registerFilms(films as unknown as Record<string, FilmData>);
defineFilm();

const elements: [string, CustomElementConstructor][] = [
  ['loopi-onboarding', LoopiOnboarding],
  ['loopi-picture', LoopiPicture],
  ['loopi-trace', LoopiTrace],
  ['loopi-modes', LoopiModes],
  ['loopi-rating', LoopiRating],
  ['loopi-cast', LoopiCast],
];
for (const [name, ctor] of elements) if (!customElements.get(name)) customElements.define(name, ctor);

export { mountTrail } from './trail';
export { trackProgress } from '../core/scroll';
export { registerFilms, getFilm } from '../core/film';
export * as content from './content';
