/**
 * The arithmetic of Loopi's rating, written again for the web from the rules the app uses, so the
 * explorer can show real numbers. tools/loopi-data/check-rating.mjs compares this file against
 * reference results produced by the app's own functions (data/rating.json); run it after the app's
 * rules change.
 */

export const START = 800;
export const MIN = 100;
export const BASE_K = 32;

/** 800, plus 40 a level, plus 50 a difficulty step. */
export const challengeRating = (level: number, difficulty: number) => 800 + 40 * (level - 1) + 50 * (difficulty - 1);

/** A level opens early 150 above its easiest challenge. */
export const levelUnlock = (level: number) => 800 + 40 * (level - 1) + 150;

/** The Elo curve: chance of a perfect result. */
export const expected = (player: number, challenge: number) => 1 / (1 + 10 ** ((challenge - player) / 400));

export function attemptResult(total: number, correct: boolean, revealed: boolean, wrongTries: number) {
  if (revealed) return 0;
  const raw = Math.max(0, Math.min(1, total / 10 - 0.05 * wrongTries));
  return correct ? Math.max(0.6, raw) : raw;
}

export function delta(player: number, level: number, difficulty: number, result: number, k: number) {
  const d = Math.round(k * (result - expected(player, challengeRating(level, difficulty))));
  return Math.max(MIN - player, d);
}

/** K for a new learner: 2x for the first 10 rated challenges, easing to 1x by the 40th. */
export function provisionalK(completed: number) {
  const u = Math.min(1, Math.max(0, (completed - 10) / 30));
  return BASE_K * (2 - u);
}

/** 1–5: how many decoy lines and which challenges come first. */
export const band = (rating: number) => Math.max(1, Math.min(5, 1 + Math.floor((rating - START) / 150)));

/** Decoys shown in Code Assembly at each band (all of them at band 5). */
export const decoysAt = (b: number, available: number) => (b >= 5 ? available : Math.max(2, Math.min(available, b + 1)));

/* ------------------------------------------------------------------ placement */

export interface BankQuestion {
  id: string;
  level: number;
  difficulty: number;
}

const PLACEMENT = {
  length: { intermediate: 3, advanced: 5 },
  start: { intermediate: 1000, advanced: 1150 },
  steps: [150, 100, 75, 50],
  priorSd: 200,
  maxElo: 1300,
};
export type PlacementLevel = keyof typeof PLACEMENT.length;
export const placementLength = (level: PlacementLevel) => PLACEMENT.length[level];

const qr = (q: BankQuestion) => challengeRating(q.level, q.difficulty);

/** The next question: harder after a right answer, easier after a wrong one, closest to a moving aim. */
export function nextQuestion(bank: BankQuestion[], level: PlacementLevel, asked: { q: BankQuestion; right: boolean }[]) {
  let aim = PLACEMENT.start[level];
  asked.forEach((a, i) => {
    const step = PLACEMENT.steps[Math.min(i, PLACEMENT.steps.length - 1)];
    aim += a.right ? step : -step;
  });
  const used = new Set(asked.map((a) => a.q.id));
  const unused = bank.filter((q) => !used.has(q.id));
  if (!unused.length) return null;
  const last = asked[asked.length - 1];
  const lastR = last ? qr(last.q) : null;
  const directed = lastR === null ? unused : unused.filter((q) => (last!.right ? qr(q) > lastR : qr(q) < lastR));
  const same = lastR === null ? [] : unused.filter((q) => qr(q) === lastR);
  const pool = directed.length ? directed : same.length ? same : unused;
  const up = !last || last.right;
  return [...pool].sort(
    (a, b) => Math.abs(qr(a) - aim) - Math.abs(qr(b) - aim) || (up ? qr(b) - qr(a) : qr(a) - qr(b)) || a.id.localeCompare(b.id),
  )[0];
}

/** The most likely rating given the answers, pulled towards 800, between 800 and the ceiling. */
export function startingRating(answers: { rating: number; right: boolean }[]) {
  const right = answers.filter((a) => a.right);
  if (!right.length) return START;
  const ceiling = Math.max(START, Math.min(PLACEMENT.maxElo, Math.max(...right.map((a) => a.rating))));
  let best = -Infinity;
  let estimate = MIN;
  for (let r = MIN; r <= PLACEMENT.maxElo + 1000; r++) {
    let s = -((r - START) ** 2) / (2 * PLACEMENT.priorSd ** 2);
    for (const a of answers) {
      const p = expected(r, a.rating);
      s += Math.log(a.right ? p : 1 - p);
    }
    if (s > best) {
      best = s;
      estimate = r;
    }
  }
  return Math.min(ceiling, Math.max(START, estimate));
}

export function placementRun(bank: BankQuestion[], level: PlacementLevel, pattern: boolean[]) {
  const asked: { q: BankQuestion; right: boolean }[] = [];
  for (let i = 0; i < placementLength(level); i++) {
    const q = nextQuestion(bank, level, asked);
    if (!q) break;
    asked.push({ q, right: !!pattern[i] });
  }
  const answers = asked.map((a) => ({ rating: qr(a.q), right: a.right }));
  return { asked: asked.map((a) => ({ ...a.q, rating: qr(a.q), right: a.right })), start: startingRating(answers) };
}

export const rankOf = (rating: number, ranks: { name: string; from: number }[]) =>
  [...ranks].reverse().find((r) => rating >= r.from)!.name;
