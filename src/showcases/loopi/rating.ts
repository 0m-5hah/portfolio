/**
 * <loopi-rating>: try Loopi's rating rules. Placement first (answer right or wrong and watch the next
 * question change), then one challenge: how much the rating moves, and what that opens.
 * The maths is rating-model.ts, checked against the app's own functions.
 */
import { h } from '../core/env';
import { ranks } from './content';
import data from './data/rating.json';
import * as m from './rating-model';

const MIN = 760;
const MAX = 1720;
const pct = (r: number) => `${((Math.min(MAX, Math.max(MIN, r)) - MIN) / (MAX - MIN)) * 100}%`;

export class LoopiRating extends HTMLElement {
  private level: m.PlacementLevel = 'intermediate';
  private pattern: boolean[] = [true, true, false, true, false];
  private player = 1000;
  private ch = { level: 3, difficulty: 3, total: 10, wrong: 0, revealed: false, newLearner: true };
  private els: Record<string, HTMLElement> = {};
  private built = false;

  connectedCallback() {
    if (this.built) return;
    this.built = true;
    this.classList.add('lra');
    const levelBtns = h('div', { class: 'lra__seg', role: 'group', 'aria-label': 'How well you know C#' });
    (['intermediate', 'advanced'] as const).forEach((l) => {
      const b = h('button', { type: 'button', 'data-l': l, 'aria-pressed': 'false' }, l === 'intermediate' ? 'Intermediate · 3 questions' : 'Advanced · 5 questions');
      b.addEventListener('click', () => {
        this.level = l;
        this.update();
      });
      levelBtns.append(b);
    });
    const questions = h('ol', { class: 'lra__qs' });
    const start = h('p', { class: 'lra__start', 'aria-live': 'polite' });

    const ruler = h('div', { class: 'lra__ruler', 'aria-hidden': 'true' });
    for (let i = 0; i < ranks.length; i++) {
      const from = Math.max(MIN, ranks[i].from);
      const to = ranks[i + 1]?.from ?? MAX;
      ruler.append(h('span', { class: 'lra__rank', style: `left:${pct(from)};width:calc(${pct(to)} - ${pct(from)})` }, ranks[i].name));
    }
    const you = h('span', { class: 'lra__marker lra__marker--you' });
    const them = h('span', { class: 'lra__marker lra__marker--ch' });
    const after = h('span', { class: 'lra__marker lra__marker--after' });
    ruler.append(them, you, after);

    const field = (label: string, input: HTMLElement, out: HTMLElement) => h('label', { class: 'lra__field' }, h('span', {}, label), input, out);
    const range = (min: number, max: number, val: number, on: (v: number) => void, label: string) => {
      const r = h('input', { type: 'range', min, max, step: 1, value: val, 'aria-label': label }) as HTMLInputElement;
      r.addEventListener('input', () => {
        on(Number(r.value));
        this.update();
      });
      return r;
    };
    const lvOut = h('output', {});
    const dfOut = h('output', {});
    const scOut = h('output', {});
    const wrOut = h('output', {});
    const reveal = h('input', { type: 'checkbox' }) as HTMLInputElement;
    reveal.addEventListener('change', () => {
      this.ch.revealed = reveal.checked;
      this.update();
    });
    const fresh = h('input', { type: 'checkbox', checked: true }) as HTMLInputElement;
    fresh.addEventListener('change', () => {
      this.ch.newLearner = fresh.checked;
      this.update();
    });
    const result = h('div', { class: 'lra__result', 'aria-live': 'polite' });

    this.els = { levelBtns, questions, start, you, them, after, lvOut, dfOut, scOut, wrOut, result };
    this.replaceChildren(
      h(
        'div',
        { class: 'lra__part' },
        h('h3', {}, 'Placement'),
        h('p', { class: 'lra__note' }, 'The real C# question bank’s ratings. Mark each answer right or wrong: the next question is chosen from what you said.'),
        levelBtns,
        questions,
        start,
      ),
      h(
        'div',
        { class: 'lra__part' },
        h('h3', {}, 'Then one challenge'),
        h(
          'div',
          { class: 'lra__fields' },
          field('Level', range(1, 18, this.ch.level, (v) => (this.ch.level = v), 'Challenge level'), lvOut),
          field('Difficulty', range(1, 5, this.ch.difficulty, (v) => (this.ch.difficulty = v), 'Challenge difficulty'), dfOut),
          field('Score', range(6, 10, this.ch.total, (v) => (this.ch.total = v), 'Score out of 10'), scOut),
          field('Wrong tries first', range(0, 4, this.ch.wrong, (v) => (this.ch.wrong = v), 'Wrong tries before solving'), wrOut),
          h('label', { class: 'lra__check' }, reveal, h('span', {}, 'Revealed the answer')),
          h('label', { class: 'lra__check' }, fresh, h('span', {}, 'New learner (first 10 challenges count double)')),
        ),
        ruler,
        h(
          'ul',
          { class: 'lra__legend', 'aria-hidden': 'true' },
          h('li', { style: '--c: var(--lo-text)' }, 'Your rating'),
          h('li', { style: '--c: var(--lo-sunny)' }, 'The challenge'),
          h('li', { style: '--c: var(--lo-violet)' }, 'After it'),
        ),
        result,
      ),
    );
    this.update();
  }

  private update() {
    const bank = (data as { banks: Record<string, m.BankQuestion[]> }).banks.csharp;
    this.els.levelBtns.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.l === this.level)));
    const run = m.placementRun(bank, this.level, this.pattern);
    this.els.questions.replaceChildren(
      ...run.asked.map((q, i) => {
        const toggle = h('button', { type: 'button', class: 'lra__toggle', 'aria-pressed': String(q.right) }, q.right ? 'Right' : 'Wrong');
        toggle.setAttribute('aria-label', `Question ${i + 1}, rated ${q.rating}: ${q.right ? 'answered right' : 'answered wrong'}. Switch.`);
        toggle.addEventListener('click', () => {
          this.pattern[i] = !this.pattern[i];
          this.update();
          (this.els.questions.children[i]?.querySelector('button') as HTMLButtonElement | null)?.focus();
        });
        return h(
          'li',
          {},
          h('span', { class: 'lra__q' }, `Question ${i + 1}`),
          h('span', { class: 'lra__qr' }, `Level ${q.level}, difficulty ${q.difficulty}, rated ${q.rating}`),
          toggle,
        );
      }),
    );
    this.player = run.start;
    const opens = Array.from({ length: 18 }, (_, i) => i + 1).filter((l) => l > 1 && m.levelUnlock(l) <= this.player);
    this.els.start.replaceChildren(
      h('strong', {}, String(this.player)),
      ` starting rating, ${m.rankOf(this.player, ranks)}. `,
      opens.length ? `Levels 2 to ${Math.max(...opens)} open early.` : 'Level 1 first; later levels open as the rating rises.',
    );

    const c = this.ch;
    this.els.lvOut.textContent = String(c.level);
    this.els.dfOut.textContent = String(c.difficulty);
    this.els.scOut.textContent = `${c.total}/10`;
    this.els.wrOut.textContent = String(c.wrong);
    const rating = m.challengeRating(c.level, c.difficulty);
    const k = c.newLearner ? m.provisionalK(0) : m.BASE_K;
    // Only solved attempts are recorded, so a recorded attempt is correct unless the answer was revealed.
    const correct = !c.revealed;
    const res = m.attemptResult(c.revealed ? 0 : c.total, correct, c.revealed, c.wrong);
    const d = m.delta(this.player, c.level, c.difficulty, res, k);
    const next = this.player + d;
    const exp = Math.round(m.expected(this.player, rating) * 100);
    this.els.you.style.left = pct(this.player);
    this.els.them.style.left = pct(rating);
    this.els.after.style.left = pct(next);
    const before = m.rankOf(this.player, ranks);
    const now = m.rankOf(next, ranks);
    const b1 = m.band(this.player);
    const b2 = m.band(next);
    this.els.result.replaceChildren(
      h(
        'p',
        { class: 'lra__delta', 'data-sign': d > 0 ? 'up' : d < 0 ? 'down' : 'flat' },
        h('strong', {}, `${d > 0 ? '+' : ''}${d}`),
        ` rating: ${this.player} → ${next}${now !== before ? `, now ${now}` : ''}.`,
      ),
      h(
        'p',
        {},
        `This challenge is rated ${rating}. At ${this.player}, a perfect result was ${exp}% likely, so ${c.revealed ? 'revealing the answer counts as a loss' : d > 0 ? 'this result beats what was expected' : 'this result falls short of what was expected'}. K is ${Math.round(k)}${c.newLearner ? ', doubled while the rating settles' : ''}.`,
      ),
      h('p', {}, b2 !== b1 ? `Difficulty band ${b1} → ${b2}: Code Assembly now shows up to ${m.decoysAt(b2, 5)} decoy lines, up from ${m.decoysAt(b1, 5)}.` : `Difficulty band ${b1}: Code Assembly shows up to ${m.decoysAt(b1, 5)} decoy lines.`),
    );
  }
}
