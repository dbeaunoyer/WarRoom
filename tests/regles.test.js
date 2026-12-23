const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');

const joueur = (age, sais, mj, p = 'C') => ({ age, sais, mj, p, a: Array(14).fill(10), k: { type: 'STD' } });

test('ballottage selon l’âge à la signature : années ou matchs, à la première limite', () => {
  assert.strictEqual(C.ballottage(joueur(22, 4, 100)), false); // signé à 18 ans
  assert.strictEqual(C.ballottage(joueur(22, 4, 160)), true);
  assert.strictEqual(C.ballottage(joueur(23, 5, 0)), true);
  assert.strictEqual(C.ballottage(joueur(26, 1, 0)), true);
});

test('autonomie, offre qualificative, plancher et formation', () => {
  assert.strictEqual(C.autonome(joueur(27, 1, 500)), true);
  assert.strictEqual(C.autonome(joueur(25, 3, 79)), true); // groupe 6
  assert.strictEqual(C.autonome(joueur(25, 3, 80)), false);
  const S = C.assurer(E.newLeague(0));
  assert.strictEqual(C.qualificative(S, { ancien: 1000 }), 1100);
  assert.strictEqual(C.qualificative(S, { ancien: 1600 }), 1675);
  assert.strictEqual(C.qualificative(S, { ancien: 4000 }), 4000);
  assert.strictEqual(C.plancher(1), 76900);
  assert.strictEqual(C.limiteEffectif(S), 23);
  for (const t of S.teams) assert.strictEqual(E.roster(S, t.id).length, 22);
});

test('ligue nord-américaine : huit villes, plusieurs nationalités, espoirs selon la région', () => {
  const D = require('../src/draft.js'), S = D.assurer(C.assurer(E.newLeague(0)));
  assert.ok(new Set(S.P.map(p => p.pays)).size >= 5);
  assert.ok(S.P.every(p => p.f && p.l && E.PAYS[p.pays]));
  assert.strictEqual(S.teams[1].city, 'Montréal');
  for (const p of S.P.filter(p => p.t === -3 && p.region === 2)) assert.strictEqual(p.pays, 'USA');
});
