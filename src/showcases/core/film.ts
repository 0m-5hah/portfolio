/**
 * <loopi-film>: plays one captured film of the real app (or any video, such as a future 3D render).
 *
 * Attributes
 *   film       id of a film registered with registerFilms() (sizes, duration and chapters come from it)
 *   src        or a video file directly, with `chapters` set as a property
 *   frame      phone | detail | none        what to draw around the picture
 *   playback   auto | scroll | chapter | manual
 *                auto     plays and loops while on screen (optionally only `segment="start-end"`, in seconds)
 *                scroll   follows `progress` (0–1), set by the page or by `scroll-track`
 *                chapter  plays a chapter when `chapter` is set, then holds on its last frame
 *                manual   play()/pause()/seek() only
 *   scroll-track  CSS selector of an ancestor whose scroll progress drives the film (playback="scroll")
 *   label      accessible description of what the film shows
 *
 * Properties: progress, chapter, currentTime, duration, chapters. Methods: play(), pause(), seek(t).
 * Events: `filmchapter` { index, chapter } whenever the visible chapter changes.
 *
 * Reduced motion: nothing moves by itself. The element shows the current chapter's still frame, and a
 * play button lets the visitor choose to watch.
 */
import { clamp, h, mediaUrl, onReducedMotionChange, prefersReducedMotion, watchVisible, whenNear } from './env';
import { trackProgress } from './scroll';

export interface Chapter {
  id: string;
  start: number;
  end: number;
  /** Still image of the chapter's last moment. */
  still: string;
  [key: string]: unknown;
}

export interface FilmData {
  src: string;
  width: number;
  height: number;
  duration: number;
  chapters: Chapter[];
  poster?: string;
}

const registry = new Map<string, FilmData>();
export function registerFilms(films: Record<string, FilmData>) {
  for (const [id, f] of Object.entries(films)) registry.set(id, f);
}
export function getFilm(id: string): FilmData | undefined {
  return registry.get(id);
}

export class LoopiFilm extends HTMLElement {
  static observedAttributes = ['film', 'src', 'playback', 'label'];
  private screen: HTMLElement | null = null;

  private video!: HTMLVideoElement;
  private still!: HTMLImageElement;
  private toggle!: HTMLButtonElement;
  private data: FilmData | null = null;
  private cleanups: (() => void)[] = [];
  private visible = false;
  private loaded = false;
  private userPaused = false;
  private chapterIndex = -1;
  private target = 0;
  private segment: [number, number] | null = null;
  private raf = 0;
  private built = false;

  connectedCallback() {
    if (!this.built) this.build();
    this.load();
  }

  disconnectedCallback() {
    this.cleanups.forEach((c) => c());
    this.cleanups = [];
    cancelAnimationFrame(this.raf);
  }

  attributeChangedCallback(name: string) {
    if (name === 'label') {
      this.screen?.setAttribute('aria-label', this.getAttribute('label') ?? '');
      return;
    }
    if (this.built && this.isConnected) {
      this.disconnectedCallback();
      this.load();
    }
  }

  // ---------------------------------------------------------------------------------- public API
  get chapters(): Chapter[] {
    return this.data?.chapters ?? [];
  }

  get duration(): number {
    return this.data?.duration ?? 0;
  }

  get currentTime(): number {
    return this.video?.currentTime ?? 0;
  }

  /** 0–1 through the whole film (playback="scroll"). */
  set progress(p: number) {
    this.seek(clamp(p) * this.duration);
  }

  /** Play chapter `i` (playback="chapter"); with reduced motion, show its still. */
  set chapter(i: number) {
    const c = this.chapters[i];
    if (!c) return;
    if (this.mode === 'chapter' && !prefersReducedMotion()) {
      this.segment = [c.start, c.end];
      this.userPaused = false;
      this.video.currentTime = c.start;
      this.setChapter(i);
      this.tryPlay();
    } else {
      this.seek(c.end - 0.05);
    }
  }

  get chapter(): number {
    return this.chapterIndex;
  }

  /** Play a time range in seconds; loops it in auto mode, holds at its end otherwise. */
  playSegment(start: number, end: number) {
    this.segment = [start, end];
    if (prefersReducedMotion()) {
      this.seek(end - 0.05);
      return;
    }
    this.userPaused = false;
    this.video.currentTime = start;
    this.tryPlay();
  }

  /** Jump to `t` and keep playing from there (clears any segment). */
  playFrom(t: number) {
    this.segment = null;
    this.seek(t);
    if (!prefersReducedMotion()) this.play();
  }

  seek(t: number) {
    this.target = clamp(t, 0, Math.max(0, this.duration - 0.04));
    this.setChapter(this.indexAt(this.target));
    if (!this.loaded || prefersReducedMotion()) {
      this.showStill(true);
      return;
    }
    // Scrubbing: never queue seeks behind each other; the 'seeked' handler catches up to the latest.
    if (this.mode !== 'scroll' || !this.video.seeking) this.video.currentTime = this.target;
  }

  play() {
    this.userPaused = false;
    this.showStill(false);
    this.tryPlay(true);
  }

  pause() {
    this.userPaused = true;
    this.video?.pause();
  }

  // ---------------------------------------------------------------------------------- internals
  private get mode(): string {
    return this.getAttribute('playback') ?? 'auto';
  }

  private build() {
    this.built = true;
    const frame = this.getAttribute('frame') ?? 'phone';
    this.classList.add('lf', `lf--${frame}`);
    this.video = h('video', { muted: true, playsinline: true, preload: 'none', 'aria-hidden': 'true', tabindex: -1 });
    this.video.muted = true;
    this.video.disablePictureInPicture = true;
    this.still = h('img', { class: 'lf-still', alt: '', decoding: 'async', loading: 'lazy' });
    this.toggle = h('button', { class: 'lf-toggle', type: 'button' });
    this.toggle.addEventListener('click', () => (this.video.paused ? this.play() : this.pause()));
    // The picture is one image to assistive tech; the play/pause button stays a separate control.
    const screen = h('div', { class: 'lf-screen', role: 'img', 'aria-label': this.getAttribute('label') ?? 'A film of the Loopi app' }, this.video, this.still);
    this.screen = screen;
    // Anything the page put inside (a no-JS fallback image) is replaced.
    this.replaceChildren(h('div', { class: 'lf-frame' }, screen), this.toggle);

    this.video.addEventListener('seeked', () => {
      if (Math.abs(this.video.currentTime - this.target) > 0.02 && this.mode === 'scroll') {
        this.video.currentTime = this.target;
      }
    });
    this.video.addEventListener('loadeddata', () => {
      this.loaded = true;
      if (this.mode === 'scroll' && !prefersReducedMotion()) {
        this.video.currentTime = this.target;
        this.showStill(false);
      }
    });
    this.video.addEventListener('play', () => this.syncToggle());
    this.video.addEventListener('pause', () => this.syncToggle());
  }

  private load() {
    const id = this.getAttribute('film');
    this.data = id ? registry.get(id) ?? null : this.data;
    const src = this.getAttribute('src');
    if (!this.data && src) {
      this.data = { src, width: 16, height: 9, duration: 0, chapters: [] };
    }
    if (!this.data) return;
    const d = this.data;
    this.style.setProperty('--lf-aspect', `${d.width} / ${d.height}`);
    const seg = this.getAttribute('segment');
    this.segment = seg ? (seg.split('-').map(Number) as [number, number]) : null;
    this.setChapter(this.segment ? this.indexAt(this.segment[0]) : 0, true);
    this.showStill(true);

    this.cleanups.push(
      whenNear(this, () => {
        this.video.preload = 'auto';
        this.video.src = mediaUrl(this, d.src);
        this.video.load();
      }),
      watchVisible(this, (v) => {
        this.visible = v;
        if (!v) this.video.pause();
        else if (this.mode === 'auto') this.tryPlay();
      }),
      onReducedMotionChange(() => {
        this.video.pause();
        this.showStill(prefersReducedMotion());
        this.syncToggle();
      }),
    );

    if (this.mode === 'scroll') {
      const sel = this.getAttribute('scroll-track');
      const track = sel ? (this.closest(sel) as HTMLElement | null) : null;
      if (track) this.cleanups.push(trackProgress(track, (p) => (this.progress = p)));
    }
    this.video.addEventListener('ended', this.onEnded);
    this.cleanups.push(() => this.video.removeEventListener('ended', this.onEnded));
    this.tick();
    this.syncToggle();
  }

  private onEnded = () => {
    const go = this.dispatchEvent(new CustomEvent('filmend', { bubbles: true, cancelable: true }));
    if (go && this.mode === 'auto' && !this.segment) {
      this.video.currentTime = 0;
      this.tryPlay();
    }
  };

  private tryPlay(force = false) {
    if (!this.data || this.userPaused) return;
    if (prefersReducedMotion() && !force) return;
    if (!this.visible && !force) return;
    if (!this.video.src) {
      this.video.src = mediaUrl(this, this.data.src);
      this.video.preload = 'auto';
    }
    this.showStill(false);
    this.video.play().catch(() => {
      /* Autoplay can be refused (data saver). The still stays up and the play button works. */
      this.showStill(true);
    });
  }

  /** Watches the playhead: loops or holds segments and reports chapter changes. */
  private tick = () => {
    this.raf = requestAnimationFrame(this.tick);
    if (!this.video || this.video.paused) return;
    const t = this.video.currentTime;
    if (this.segment && t >= this.segment[1] - 0.03) {
      if (this.mode === 'auto') this.video.currentTime = this.segment[0];
      else {
        this.video.pause();
        this.video.currentTime = this.segment[1] - 0.04;
      }
    }
    this.setChapter(this.indexAt(t));
  };

  private indexAt(t: number): number {
    const cs = this.chapters;
    let i = 0;
    for (let k = 0; k < cs.length; k++) if (t >= cs[k].start - 0.001) i = k;
    return i;
  }

  private setChapter(i: number, force = false) {
    if (i === this.chapterIndex && !force) return;
    this.chapterIndex = i;
    const c = this.chapters[i];
    if (c && this.data) {
      const url = mediaUrl(this, c.still);
      if (this.still.getAttribute('src') !== url) this.still.src = url;
    }
    this.dispatchEvent(new CustomEvent('filmchapter', { detail: { index: i, chapter: c }, bubbles: true }));
  }

  private showStill(on: boolean) {
    this.classList.toggle('lf--still', on);
  }

  private syncToggle() {
    const scroll = this.mode === 'scroll';
    // Scroll-driven films are controlled by scrolling; others get a pause button (WCAG 2.2.2).
    this.toggle.hidden = scroll && !prefersReducedMotion();
    const playing = !this.video.paused;
    this.toggle.setAttribute('aria-label', playing ? 'Pause the film' : 'Play the film');
    this.toggle.dataset.state = playing ? 'playing' : 'paused';
    if (!playing && prefersReducedMotion()) this.showStill(this.video.currentTime === 0 || scroll);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'loopi-film': LoopiFilm;
  }
}

export function defineFilm() {
  if (!customElements.get('loopi-film')) customElements.define('loopi-film', LoopiFilm);
}
