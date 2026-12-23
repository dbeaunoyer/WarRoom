const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const D = require('../src/draft.js');
const F = require('../src/farm.js');
const V = require('../src/room.js');
const Trade = require('../src/trade.js');

const partie = i => V.assurer(D.assurer(F.assurer(C.assurer(E.newLeague(i % 8)))));

test('objectif, capitaine et moral au départ', () => {
  const S = partie(0);
  assert.ok(S.obj.texte);
  assert.strictEqual(S.confiance, 60);
  assert.strictEqual(S.P[S.capitaine].t, S.me);
  assert.strictEqual(V.equipe(S), 70);
});

test('une saison fait bouger le moral, la chimie et la confiance, avec bilan du propriétaire', () => {
  for (let n = 0; n < 4; n++) {
    const S = partie(n);
    let conferences = 0;
    for (let i = 0; i < 200 && S.ph !== 'done'; i++) {
      Trade.jouer(S);
      if (S.conf) { conferences++; assert.ok(V.question(S).choix.length === 3); assert.ok(V.repondre(S, 0)); }
      for (const p of E.roster(S, S.me)) assert.ok(V.moral(p) >= 0 && V.moral(p) <= 100);
      assert.ok(S.confiance >= 0 && S.confiance <= 100);
    }
    assert.ok(conferences > 0);
    assert.ok(S.bilanFait);
    assert.ok(Object.values(S.chim).some(g => g > 10));
  }
});

test('promesse de temps de glace non tenue : le moral chute', () => {
  const S = partie(0);
  const L = S.teams[S.me].L, p = S.P[L.F[3][0]];
  assert.ok(V.rencontrer(S, p.i, 'promesse').ok);
  assert.strictEqual(V.rencontrer(S, p.i, 'felicite').ok, false);
  const apres = p.moral;
  for (let i = 0; i < 40 && S.promesses.length; i++) Trade.jouer(S);
  assert.strictEqual(S.promesses.length, 0);
  assert.ok(p.moral < apres - 10, `${p.moral} contre ${apres}`);
});

test('les blessures ont un nom et une durée', () => {
  const S = partie(0);
  for (let i = 0; i < 40; i++) Trade.jouer(S);
  const b = S.P.filter(p => p.inj);
  assert.ok(b.every(p => p.iw && p.inj <= 380));
});

test('les approches suivent le moral, et le caractère décide de leur effet', () => {
  const p = { p: 'C', age: 27, a: Array(14).fill(11), fo: 1, moral: 30 };
  assert.deepStrictEqual(V.approches(p).map(x => x[0]), ['ecoute', 'confiance', 'promesse']);
  assert.deepStrictEqual(V.approches({ ...p, moral: 90 }).map(x => x[0]), ['felicite', 'meneur', 'defi']);
  p.a[12] = 16; assert.strictEqual(V.caractere(p), 'competiteur');
  p.a[12] = 6; assert.strictEqual(V.caractere(p), 'sensible');
});
