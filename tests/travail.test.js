const test = require('node:test'), assert = require('node:assert/strict');
const E = require('../src/engine.js'), C = require('../src/contracts.js'), D = require('../src/draft.js'), F = require('../src/farm.js'), G = require('../src/gestion.js');
const W = require('../src/travail.js'), Ca = require('../src/carriere.js'), Cr = require('../src/courrier.js'), V = require('../src/room.js'), T = require('../src/trade.js');
const partie = () => { const S = F.assurer(C.assurer(E.newLeague(0))); D.assurer(S); F.completer(S); G.assurer(S); V.assurer(S); Ca.assurer(S); Cr.avis(S, 'x', 'x', ['x']); return S; };

test('travail individuel : conseil, limite de trois, résultat après quarante jours', () => {
  const S = partie(); assert.equal(W.commencer(S, W.jeunes(S)[0].i, 0).ok, false); // trop tôt dans la saison
  S.r = 12; W.jour(S); W.jour(S); assert.equal(S.mail.filter(m => m.labo).length, 1);
  const l = W.jeunes(S); assert.ok(l.length >= 4); assert.ok(l.every(p => p.age <= 23));
  const avant = l.slice(0, 3).map(p => { const c = W.conseil(S, p); assert.notEqual(c.faible, c.fort); assert.ok(W.chance(S, p, true) > W.chance(S, p, false)); assert.equal(W.commencer(S, p.i, c.faible).ok, true); return [p, c.faible, p.a[c.faible]]; });
  assert.equal(W.commencer(S, l[3].i, W.conseil(S, l[3]).faible).ok, false);
  S.d += 39; W.jour(S); assert.equal(W.encours(S).length, 3); S.d += 1; W.jour(S); assert.equal(W.encours(S).length, 0);
  for (const [p, k, x] of avant) { assert.ok(p.a[k] - x >= 0 && p.a[k] - x <= 2); assert.ok(S.mail.some(m => m.joueur === p.i && /^Quarante jours/.test(m.corps[0]))); assert.equal(W.commencer(S, p.i, k).ok, false); }
});
test('réputation de négociateur : elle suit tes gestes, joue sur les appels et revient vers le milieu', () => {
  const S = partie(); assert.equal(Ca.nego(S), 50); assert.equal(Ca.appelsNego(S), 1);
  assert.ok(Ca.insulte(S, 5)); assert.equal(Ca.insulte(S, 5), false); assert.equal(Ca.nego(S), 44);
  Ca.silence(S, { de: 7, veut: null }, true); assert.equal(Ca.nego(S), 41); assert.ok(Ca.appelsNego(S) < 1); assert.equal(Ca.niveau(41)[1], 'Difficile');
  Ca.jour(S); assert.ok(Ca.nego(S) > 41);
  for (let n = 0; n < 40; n++) Ca.noterNego(S, 4, 'x'); assert.equal(Ca.nego(S), 100); assert.ok(Math.abs(Ca.appelsNego(S) - 1.4) < 1e-9); assert.equal(S.nego9.l.length, 5);
});
