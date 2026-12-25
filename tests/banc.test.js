const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), C = require('../src/contracts.js'), F = require('../src/farm.js'), T = require('../src/trade.js');
const S = F.assurer(C.assurer(E.newLeague(3)));
for (let i = 0; i < 24; i++) T.jouer(S);

test('les entraîneurs adverses préparent leur match : raisons claires, sans hasard, deux changements au plus', () => {
  let avec = 0;
  for (const g of E.today(S)) for (const [t, o] of [[g.h, g.a], [g.a, g.h]]) {
    const avant = JSON.stringify(S.teams[t].T), x = E.planDuMatch(S, t, o, t === g.h), y = E.planDuMatch(S, t, o, t === g.h);
    assert.deepStrictEqual(x, y); assert.strictEqual(JSON.stringify(S.teams[t].T), avant);
    if (t === S.me) { assert.deepStrictEqual(x.raisons, []); continue; }
    const change = Object.keys(x.T).filter(k => x.T[k] !== S.teams[t].T[k]);
    assert.strictEqual(change.length, x.raisons.length); assert.ok(change.length <= 2);
    if (t === g.a) assert.ok(!change.includes('conf'), 'le visiteur ne choisit pas ses confrontations');
    for (const r of x.raisons) assert.doesNotMatch(r, /undefined|NaN/);
    if (x.raisons.length) avec++;
  }
  assert.ok(avec >= 4, `${avec} plans`);
});

test('un club en déroute resserre son jeu, un avantage numérique muet est redessiné, un humain garde son plan', () => {
  const t = (S.me + 1) % 32;
  const garde = S.res, moi = JSON.stringify(S.teams[S.me].T);
  S.res = Array.from({ length: 10 }, () => [{ h: t, a: S.me, s: [2, 5], pp: [[0, 3], [0, 3]] }]);
  S.teams[t].T = { ...S.teams[t].T, ment: 4, conf: 'libre', pp: '131' };
  const dit = E.revoir(S, t), T2 = S.teams[t].T;
  assert.strictEqual(T2.ment, 3); assert.strictEqual(T2.conf, 'def'); assert.notStrictEqual(T2.pp, '131');
  assert.strictEqual(dit.length, 2); assert.ok(S.teams[t].vire.texte);
  assert.strictEqual(JSON.stringify(S.teams[S.me].T), moi);
  S.res = garde;
});
