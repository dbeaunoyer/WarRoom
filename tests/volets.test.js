const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const F = require('../src/farm.js');

test('formation pleine : un joueur de soutien signe à deux volets et va au club-école', () => {
  const S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S);
  // Un joueur jeune et modeste, fabriqué pour que le test ne dépende pas du tirage de la ligue
  const p = E.roster(S, S.me).find(x => x.p !== 'G'); p.age = 21; p.a = p.a.map(() => 7);
  p.t = -1; p.k = { sal: C.minimum(S.yr), an: 0, type: 'STD', cl: null, ret: [] };
  for (const x of S.P) { if (E.roster(S, S.me).length >= 23) break; if (x.t === -4 && x.ferme === S.me) x.t = S.me; }
  assert.ok(C.accepte2v(S, p));
  const sal = C.demande(S, p, 1, null) + 100;
  assert.equal(C.offrir(S, p.i, sal, 1, null).ok, false);
  const r = C.offrir(S, p.i, sal, 1, null, 0, null, true);
  assert.ok(r.ok && r.ecole, r.raison);
  assert.ok(p.t === -4 && p.ferme === S.me && p.k.v2 > 0);
});

test('une partie en cours : les joueurs de soutien reçoivent les deux volets, pas les vedettes', () => {
  const S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S);
  assert.ok(C.volets(S)); assert.equal(C.volets(S), false);
  const l = S.P.filter(p => p.t >= 0 && p.k?.an > 0);
  assert.ok(l.some(p => p.k.v2) && l.filter(p => E.ovr(p) >= 80 && p.k.type !== 'ELC').every(p => !p.k.v2));
});
