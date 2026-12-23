const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');

test('les habiletés détaillées suivent les attributs sans changer la valeur du joueur', () => {
  const S = E.newLeague(0), p = S.P.find(x => x.p !== 'G' && x.a[4] >= 10 && x.a[4] <= 15);
  const patin = ['vit', 'acc', 'agi', 'equ'].map(k => E.hab(p, k));
  assert.ok(Math.abs(patin.reduce((a, b) => a + b) / 4 - (36 + p.a[4] * 3.1)) < 1.5);
  assert.deepEqual(patin, ['vit', 'acc', 'agi', 'equ'].map(k => E.hab({ ...p }, k)));
  for (const q of S.P) for (const [, l] of E.HAB[q.p === 'G' ? 'gardien' : 'patineur']) for (const [k] of l) { const v = E.hab(q, k); assert.ok(v >= 25 && v <= 99, `${k} ${v}`); }
});
