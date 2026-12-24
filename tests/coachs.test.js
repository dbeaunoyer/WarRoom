const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const K = require('../src/coachs.js');

test('chaque club a son entraîneur et deux chouchous ; on peut congédier le sien', () => {
  const S = K.assurer(E.newLeague(0));
  assert.strictEqual(new Set(S.bancs).size, 32);
  assert.strictEqual(E.roster(S, S.me).filter(p => p.chouchou).length, 2);
  K.appliquer(S);
  assert.strictEqual(K.accord(S), 4);
  const ancien = K.coach(S).nom, r = K.congedier(S, K.libres(S)[0]);
  assert.ok(r.ok && r.ancien === ancien && S.regain === 10);
  assert.ok(K.du(S) > 0);
  E.finishDay(S);
  K.apres(S, [{ h: S.me, a: 1 }]);
  assert.strictEqual(S.regain, 9);
});

test('un coach sans patience peut clouer un jeune au banc', () => {
  const S = K.assurer(E.newLeague(0));
  S.bancs[S.me] = 3;
  E.roster(S, S.me).forEach(p => { p.age = 20; delete p.chouchou; });
  const g = E.today(S).find(x => x.h === S.me || x.a === S.me);
  let clous = 0;
  for (let n = 0; n < 60; n++) { const m = E.mk(S, g); m.clouer(); clous += (m.clous || []).length; }
  assert.ok(clous > 0);
});

test('chaque entraîneur a une cote et cinq habiletés stables, et le développement compte', () => {
  const cotes = K.BANC.map(K.cote);
  for (const k of K.BANC) for (const v of Object.values(K.notes(k))) assert.ok(v >= 6 && v <= 20);
  assert.deepStrictEqual(K.notes(K.BANC[5]), K.notes(K.BANC[5]));
  assert.ok(Math.max(...cotes) - Math.min(...cotes) >= 10);
});
