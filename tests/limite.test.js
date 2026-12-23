const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const D = require('../src/draft.js');
const F = require('../src/farm.js');
const V = require('../src/room.js');
const T = require('../src/trade.js');

test('la date limite se joue de 8 h à 15 h puis ferme le marché', () => {
  let parti = 0;
  for (let n = 0; n < 4; n++) {
    const S = F.assurer(C.assurer(E.newLeague(0))); D.assurer(S); F.completer(S); V.assurer(S);
    while (!T.jourLimite(S)) E.finishDay(S);
    const d = T.ouvrirLimite(S);
    assert.strictEqual(d.h, 8);
    assert.ok(d.recherches.length && T.ouvert(S) && T.enCours(S));
    for (let h = 9; h <= 15; h++) assert.strictEqual(T.avancerLimite(S).h, h);
    assert.ok(d.fini && !T.ouvert(S) && !T.jourLimite(S) && !S.offres.length);
    assert.strictEqual(T.avancerLimite(S), null);
    parti += d.recherches.filter(r => r.vers !== undefined).length;
    for (const t of S.teams) if (t.id !== S.me) assert.ok(E.roster(S, t.id).filter(p => p.p === 'G').length >= 2);
  }
  assert.ok(parti > 0);
});
