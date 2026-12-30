/**
 * <loopi-trace>: step through a real program, one line at a time, the way Loopi's walkthrough does.
 * Every step (the line, the plain-English narration, "why it moves on", the variables and the output)
 * was produced by Loopi's own offline interpreters (tools/loopi-data/build-data.mjs). Changing the
 * starting value switches to another real run of the same program. Tapping a line shows Loopi's
 * generated "Explain this line" text at three levels.
 *
 * Attributes
 *   language   csharp | python   which program to open with
 *   autoplay   steps forward on its own while on screen (never with reduced motion)
 */
import { h, prefersReducedMotion, richText, svg, watchVisible } from '../core/env';
import data from './data/trace-shopping.json';

interface Step {
  line: number;
  say: string[];
  next: string;
  vars: { name: string; type: string; value: string }[];
  changed: string[];
  out: string;
}
interface Variant {
  value: string;
  code: string;
  output: string;
  steps: Step[];
}
interface Explain {
  summary: string;
  beginner: string[];
  steps: string[];
  uses: string[];
  creates: string[];
  changes: string[];
  tokens: { text: string; meaning: string }[];
  developer: string[];
}
interface Program {
  id: string;
  label: string;
  source: string;
  price: string;
  initial: string;
  variable: string;
  line: number;
  explain: Record<string, Explain>;
  variants: Variant[];
}

const programs = (data as unknown as { programs: Program[] }).programs;

const KEYWORDS: Record<string, RegExp> = {
  csharp: /\b(decimal|int|while|Console|WriteLine|bool|string)\b/g,
  python: /\b(while|print)\b/g,
};

function highlight(line: string, lang: string): DocumentFragment {
  const frag = document.createDocumentFragment();
  // strings, numbers, keywords; everything else as text
  const re = new RegExp(`(\\$?"[^"]*"|f"[^"]*"|\\b\\d+(?:\\.\\d+)?m?\\b|${KEYWORDS[lang].source})`, 'g');
  let last = 0;
  for (const m of line.matchAll(re)) {
    if (m.index! > last) frag.append(line.slice(last, m.index));
    const t = m[0];
    const cls = t.includes('"') ? 'str' : /^\d/.test(t) ? 'num' : 'kw';
    frag.append(h('span', { class: `ltr-${cls}` }, t));
    last = m.index! + t.length;
  }
  frag.append(line.slice(last));
  return frag;
}

export class LoopiTrace extends HTMLElement {
  private program!: Program;
  private variant!: Variant;
  private step = 0;
  private timer = 0;
  private playing = false;
  private explaining: number | null = null;
  private explainTab: 'beginner' | 'syntax' | 'developer' = 'beginner';
  private els: Record<string, HTMLElement> = {};
  private lines: HTMLButtonElement[] = [];
  private arrow!: SVGPathElement;
  private built = false;

  connectedCallback() {
    if (this.built) return;
    this.built = true;
    this.classList.add('ltr');
    this.build();
    const start = programs.find((p) => p.id === this.getAttribute('language')) ?? programs[0];
    this.useProgram(start);
    watchVisible(this, (v) => {
      if (v && this.hasAttribute('autoplay') && !prefersReducedMotion() && !this.playing && this.step === 0) this.setPlaying(true);
      if (!v) this.setPlaying(false);
    });
  }

  disconnectedCallback() {
    clearTimeout(this.timer);
  }

  private build() {
    const langs = h('div', { class: 'ltr__langs', role: 'group', 'aria-label': 'Language' });
    for (const p of programs) {
      const b = h('button', { type: 'button', class: 'ltr__lang', 'data-id': p.id, 'aria-pressed': 'false' }, p.label);
      b.addEventListener('click', () => this.useProgram(p));
      langs.append(b);
    }
    const slider = h('input', { type: 'range', class: 'ltr__slider', min: 0, step: 1, 'aria-label': 'Starting money' });
    slider.addEventListener('input', () => this.useVariant(this.program.variants[Number(slider.value)], true));
    const value = h('output', { class: 'ltr__value' });
    const controls = h(
      'div',
      { class: 'ltr__top' },
      langs,
      h('label', { class: 'ltr__money' }, h('span', {}, 'Loopi starts with'), slider, value),
    );

    const code = h('div', { class: 'ltr__code', role: 'list', 'aria-label': 'The program' });
    const gutter = svg('svg', { class: 'ltr__arrow', 'aria-hidden': 'true' });
    this.arrow = svg('path', {}) as SVGPathElement;
    gutter.append(this.arrow);

    const back = h('button', { type: 'button', class: 'ltr__btn', 'aria-label': 'Previous step' }, 'Back');
    const next = h('button', { type: 'button', class: 'ltr__btn ltr__btn--go', 'aria-label': 'Next step' }, 'Next step');
    const play = h('button', { type: 'button', class: 'ltr__btn ltr__btn--play', 'aria-pressed': 'false' }, 'Play');
    back.addEventListener('click', () => this.go(this.step - 1, true));
    next.addEventListener('click', () => this.go(this.step + 1, true));
    play.addEventListener('click', () => this.setPlaying(!this.playing));
    const counter = h('p', { class: 'ltr__count', 'aria-live': 'polite' });
    const ticks = h('div', { class: 'ltr__ticks', 'aria-hidden': 'true' });

    const panel = h('div', { class: 'ltr__panel' });
    const vars = h('table', { class: 'ltr__vars' });
    const out = h('pre', { class: 'ltr__out', 'aria-label': 'Console output' });

    this.els = { slider, value, code, back, next, play, counter, ticks, panel, vars, out, langs };
    this.replaceChildren(
      controls,
      h(
        'div',
        { class: 'ltr__grid' },
        h(
          'div',
          { class: 'ltr__left' },
          h('div', { class: 'ltr__codewrap' }, gutter, code),
          ticks,
          h('div', { class: 'ltr__nav' }, back, counter, next, play),
          h('p', { class: 'ltr__hint' }, 'Tap any line to explain it.'),
        ),
        h(
          'div',
          { class: 'ltr__right' },
          panel,
          h('div', { class: 'ltr__state' }, h('h4', {}, 'Variables'), vars, h('h4', {}, 'Console'), out),
        ),
      ),
    );
    this.addEventListener('keydown', (e) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      if (e.key === 'ArrowRight') this.go(this.step + 1, true);
      if (e.key === 'ArrowLeft') this.go(this.step - 1, true);
    });
  }

  private useProgram(p: Program) {
    this.program = p;
    this.els.langs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === p.id)));
    const s = this.els.slider as HTMLInputElement;
    s.max = String(p.variants.length - 1);
    const i = p.variants.findIndex((v) => v.value === p.initial);
    s.value = String(i);
    this.explaining = null;
    this.useVariant(p.variants[i], false);
  }

  private useVariant(v: Variant, keepPlace: boolean) {
    const was = this.step;
    this.variant = v;
    (this.els.value as HTMLOutputElement).value = this.program.id === 'csharp' ? `$${v.value}` : `$${v.value}`;
    (this.els.slider as HTMLInputElement).setAttribute('aria-valuetext', `${v.value} dollars`);
    const lines = v.code.split('\n');
    this.lines = lines.map((text, i) => {
      const n = i + 1;
      const b = h(
        'button',
        { type: 'button', class: 'ltr__line', role: 'listitem', 'aria-label': `Line ${n}: ${text.trim() || 'blank'}. Explain this line.` },
        h('span', { class: 'ltr__n' }, String(n)),
        h('code', {}, highlight(text, this.program.id)),
      );
      if (!this.program.explain[n]) b.disabled = true;
      b.addEventListener('click', () => this.explain(n));
      return b;
    });
    this.els.code.replaceChildren(...this.lines);
    this.els.ticks.replaceChildren(...v.steps.map(() => h('span')));
    this.go(keepPlace ? Math.min(was, v.steps.length - 1) : 0, false);
  }

  private go(i: number, user: boolean) {
    const steps = this.variant.steps;
    if (i < 0 || i >= steps.length) {
      if (i >= steps.length) this.setPlaying(false);
      return;
    }
    if (user) this.setPlaying(false);
    const prev = steps[this.step];
    this.step = i;
    const s = steps[i];
    this.lines.forEach((b, k) => {
      b.toggleAttribute('data-run', k + 1 === s.line);
      b.toggleAttribute('data-explain', this.explaining === k + 1);
    });
    [...this.els.ticks.children].forEach((t, k) => t.toggleAttribute('data-on', k <= i));
    (this.els.back as HTMLButtonElement).disabled = i === 0;
    (this.els.next as HTMLButtonElement).disabled = i === steps.length - 1;
    this.els.counter.textContent = `Step ${i + 1} of ${steps.length} · line ${s.line}`;
    this.drawArrow(i > 0 ? steps[i - 1].line : s.line, s.line, prev !== s);
    this.renderVars(s);
    this.els.out.textContent = steps.slice(0, i + 1).map((x) => x.out).join('') || ' ';
    if (this.explaining === null) this.renderNarration(s);
  }

  /** The trail motif: when the program jumps back up (a loop), a line loops back to the test. */
  private drawArrow(from: number, to: number, animate: boolean) {
    const a = this.lines[from - 1];
    const b = this.lines[to - 1];
    if (!a || !b || to >= from) {
      this.arrow.setAttribute('d', '');
      return;
    }
    const top = this.els.code.offsetTop;
    const y1 = a.offsetTop - top + a.offsetHeight / 2;
    const y2 = b.offsetTop - top + b.offsetHeight / 2;
    const x = 22;
    const bulge = Math.min(18, 6 + (y1 - y2) * 0.08);
    this.arrow.setAttribute('d', `M ${x} ${y1} C ${x - bulge} ${y1}, ${x - bulge * 1.4} ${y1 - 8}, ${x - bulge * 1.3} ${(y1 + y2) / 2} S ${x - bulge} ${y2}, ${x} ${y2}`);
    const len = this.arrow.getTotalLength();
    this.arrow.style.strokeDasharray = `${len}`;
    if (animate && !prefersReducedMotion()) {
      this.arrow.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' });
    }
  }

  private renderVars(s: Step) {
    const rows = s.vars.map((v) =>
      h(
        'tr',
        { 'data-changed': s.changed.includes(v.name) ? '' : undefined },
        h('th', { scope: 'row' }, v.name),
        h('td', { class: 'ltr__type' }, v.type),
        h('td', { class: 'ltr__val' }, v.value),
      ),
    );
    this.els.vars.replaceChildren(
      h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Name'), h('th', { scope: 'col' }, 'Type'), h('th', { scope: 'col' }, 'Value'))),
      h('tbody', {}, ...(rows.length ? rows : [h('tr', {}, h('td', { colspan: 3 }, 'None yet'))])),
    );
  }

  private renderNarration(s: Step) {
    this.els.panel.replaceChildren(
      h('h4', {}, `What the computer does on line ${s.line}`),
      h('ol', { class: 'ltr__say' }, ...s.say.map((t) => h('li', {}, richText(t)))),
      h('h4', {}, 'Why it moves on'),
      h('p', { class: 'ltr__next' }, richText(s.next)),
    );
  }

  private explain(n: number) {
    this.setPlaying(false);
    this.explaining = this.explaining === n ? null : n;
    this.lines.forEach((b, k) => b.toggleAttribute('data-explain', this.explaining === k + 1));
    if (this.explaining === null) {
      this.renderNarration(this.variant.steps[this.step]);
      return;
    }
    this.renderExplain();
  }

  private renderExplain() {
    const n = this.explaining!;
    const e = this.program.explain[n];
    const tabs = h('div', { class: 'ltr__tabs', role: 'tablist', 'aria-label': 'Explanation level' });
    (['beginner', 'syntax', 'developer'] as const).forEach((t) => {
      const b = h('button', { type: 'button', role: 'tab', 'aria-selected': String(this.explainTab === t) }, t[0].toUpperCase() + t.slice(1));
      b.addEventListener('click', () => {
        this.explainTab = t;
        this.renderExplain();
      });
      tabs.append(b);
    });
    let body: HTMLElement;
    if (this.explainTab === 'beginner') {
      body = h(
        'div',
        {},
        ...e.beginner.map((p) => h('p', {}, richText(p))),
        h('h5', {}, 'What the computer does, step by step'),
        h('ol', {}, ...e.steps.map((p) => h('li', {}, richText(p)))),
      );
    } else if (this.explainTab === 'syntax') {
      body = h('dl', { class: 'ltr__tokens' }, ...e.tokens.flatMap((t) => [h('dt', {}, h('code', {}, t.text)), h('dd', {}, richText(t.meaning))]));
    } else {
      body = h('div', {}, ...(e.developer.length ? e.developer.map((p) => h('p', {}, richText(p))) : [h('p', {}, 'No developer notes for this line.')]));
    }
    const close = h('button', { type: 'button', class: 'ltr__close' }, 'Back to the run');
    close.addEventListener('click', () => this.explain(n));
    this.els.panel.replaceChildren(h('h4', {}, `Explain this line · line ${n}`), tabs, body, close);
  }

  private setPlaying(on: boolean) {
    // Pressing Play is the visitor's choice, so it works with reduced motion too; only autoplay is off.
    this.playing = on;
    this.els.play?.setAttribute('aria-pressed', String(this.playing));
    if (this.els.play) this.els.play.textContent = this.playing ? 'Pause' : 'Play';
    clearTimeout(this.timer);
    if (this.playing) {
      if (this.step >= this.variant.steps.length - 1) this.go(0, false);
      const tick = () => {
        if (!this.playing) return;
        if (this.step >= this.variant.steps.length - 1) return this.setPlaying(false);
        this.go(this.step + 1, false);
        this.timer = window.setTimeout(tick, 1500);
      };
      this.timer = window.setTimeout(tick, 900);
    }
  }
}
