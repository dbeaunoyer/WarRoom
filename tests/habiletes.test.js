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

test('un gardien se crée même si tous les numéros habituels sont pris', () => {
  const p = E.newPlayer(0, 0, 'G', 10, new Set(), new Set([1, 29, 30, 31, 33, 35, 37, 40]));
  assert.ok(p.n >= 2 && p.n <= 98);
});

test('le style décrit ce qui ressort chez le joueur', () => {
  const S = E.newLeague(0), styles = S.P.map(E.style);
  assert.ok(styles.every(l => l.length <= 2) && styles.filter(l => l.length).length > S.P.length / 2);
});

test('l’adjoint propose des trajets dans le budget, sans rien déplacer', () => {
  const Dp = require('../src/depistage.js'), D = require('../src/draft.js'), C = require('../src/contracts.js');
  const S = C.assurer(E.newLeague(0)); D.assurer(S); Dp.assurer(S);
  const avant = JSON.stringify(S.scouts), l = Dp.proposer(S, () => 1, () => 0);
  assert.equal(JSON.stringify(S.scouts), avant);
  assert.ok(l.length && new Set(l.map(x => x.ville)).size === l.length && l.reduce((t, x) => t + x.cout, 0) <= Dp.reste(S));
});
