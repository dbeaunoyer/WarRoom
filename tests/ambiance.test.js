const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const D = require('../src/draft.js');
const Trade = require('../src/trade.js');
const A = require('../src/ambiance.js');

test('une soirée de match se tient et reste stable', () => {
  const S = D.assurer(C.assurer(E.newLeague(0)));
  for (let i = 0; i < 30; i++) Trade.jouer(S);
  for (let i = 0; i < 40 && !E.myGame(S); i++) Trade.jouer(S);
  const a = A.avantMatch(S);
  assert.ok(a.gens > 0 && a.gens <= a.places);
  assert.ok(a.moi && a.lui && a.vedette);
  assert.deepStrictEqual(A.reactions(S), A.reactions(S));
  assert.strictEqual(A.reactions(S).length, 4);
  assert.deepStrictEqual(A.gradins(S), A.gradins(S));
});

test('les recruteurs viennent pour un joueur à toi, avec une raison, sans rien afficher', () => {
  const S = D.assurer(C.assurer(E.newLeague(1)));
  let vus = 0, notes = 0;
  for (let i = 0; i < 90 && S.ph === 'season'; i++) {
    for (const x of A.gradins(S)) { vus++; assert.strictEqual(S.P[x.joueur].t, S.me); assert.notStrictEqual(x.t, S.me); assert.ok(x.raison.length > 20); }
    Trade.jouer(S);
  }
  notes = S.news.filter(n => n[1].startsWith('Le recruteur')).length;
  assert.ok(vus > 0 && notes === 0, String(vus));
  assert.ok(S.r < 40 || !A.gradins(S).length);
});
