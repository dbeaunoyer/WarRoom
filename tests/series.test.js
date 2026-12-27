const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const T = require('../src/trade.js');
const C = require('../src/contracts.js');
const F = require('../src/farm.js');
const D = require('../src/draft.js');
const V = require('../src/room.js');

test('séries : un ajustement vaut pour le match suivant seulement', () => {
  const S = F.assurer(C.assurer(E.newLeague(0))); D.assurer(S); V.assurer(S);
  for (let n = 0; S.ph === 'season' && n < 200; n++) T.jouer(S);
  assert.strictEqual(S.ph, 'playoffs');
  S.me = S.po[0][0].a;
  assert.deepStrictEqual(E.ajustements(S), []);
  T.jouer(S);
  const l = E.ajustements(S);
  // La confrontation ne se propose plus ici : elle se choisit avant le match
  assert.ok(l.length >= 2 && l.length <= 3); assert.ok(!l.some(x => x.k === 'matchup'));
  assert.strictEqual(new Set(l.map(x => x.k)).size, l.length);
  E.ajuster(S, l[0].k);
  assert.strictEqual(E.ajustement(S, S.me), l[0].k);
  T.jouer(S);
  assert.strictEqual(E.ajustement(S, S.me), null);
  for (let n = 0; S.ph === 'playoffs' && n < 100; n++) { const x = E.ajustements(S); if (x.length) E.ajuster(S, x[0].k); T.jouer(S); }
  assert.strictEqual(S.ph, 'done');
});
