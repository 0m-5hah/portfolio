// Checks the web rating explorer's maths (src/showcases/loopi/rating-model.ts) against reference results
// produced by the app's own functions (src/showcases/loopi/data/rating.json). Needs no app checkout.
//   node tools/loopi-data/check-rating.mjs
import { readFileSync } from 'node:fs';
import * as m from '../../src/showcases/loopi/rating-model.ts';

const data = JSON.parse(readFileSync(new URL('../../src/showcases/loopi/data/rating.json', import.meta.url), 'utf8'));
let bad = 0;
for (const v of data.vectors) {
  const run = m.placementRun(data.banks[v.lang], v.level, v.pattern.map(Boolean));
  const ids = run.asked.map((a) => a.id).join(',');
  if (ids !== v.asked.join(',') || run.start !== v.start) {
    bad++;
    console.log('placement mismatch', v, run.start, ids);
  }
}
for (const d of data.deltas) {
  const got = m.delta(d.player, d.level, d.difficulty, m.attemptResult(d.total, d.correct, d.revealed, d.wrongTries), d.k);
  if (got !== d.delta) {
    bad++;
    console.log('delta mismatch', d, got);
  }
}
console.log(`${data.vectors.length} placement runs and ${data.deltas.length} rating changes checked, ${bad} mismatches`);
process.exit(bad ? 1 : 0);
