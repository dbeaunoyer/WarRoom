const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const F = require('../src/farm.js');
const V = require('../src/room.js');
const T = require('../src/trade.js');

const ligue = () => { const S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S); V.assurer(S); return S; };
const seance = (S, type) => { const p = V.plan(S), d = p.auj; p.j[d] = type; S.d = d + 1; V.vivre(S, d); };

test('le plan met une séance au début de la pause, et une journée se change à la main', () => {
  const S = ligue(); V.plan(S).dern = 4;
  assert.equal(V.typeJour(S, 5, 0), 'trios');
  assert.equal(V.typeJour(S, 6, 1), 'repos');
  V.plan(S).j[5] = 'intense';
  assert.equal(V.typeJour(S, 5, 0), 'intense');
});

test('chaque séance a son effet : forme, trios, préparation', () => {
  const S = ligue(), p = E.roster(S, S.me)[0], t = S.teams[S.me];
  p.c = 70; p.inj = 0; seance(S, 'repos'); assert.equal(p.c, 73);
  S.chim = {}; seance(S, 'trios'); assert.ok(Object.values(S.chim).every(x => x === 1.5));
  seance(S, 'speciales'); seance(S, 'systeme'); assert.ok(t.prep.spe === .4 && t.prep.sys === .4);
  V.apresMatch(S, S.d); assert.ok(t.prep.spe < .4);
});

test('une blessure à l’entraînement est un événement qui arrête la simulation', () => {
  const S = ligue(); S.majeurs = [];
  for (let n = 0; n < 200 && !S.majeurs.length; n++) seance(S, 'intense');
  assert.ok(S.majeurs.some(e => /entraînement/.test(e.texte) && !e.discret));
  // La fenêtre d’alerte lit un bilan structuré
  assert.ok(S.majeurs.every(e => !e.bilan || (typeof e.bilan.w === 'string' && e.bilan.d > 0)));
});

test('la simulation applique les pratiques sans rien demander', () => {
  const S = ligue(); V.plan(S).def = 'equilibre';
  for (let n = 0; n < 8; n++) T.jouer(S);
  const t = S.teams[S.me];
  assert.ok((t.prep?.spe || 0) + (t.prep?.sys || 0) > 0 || Object.values(S.chim).some(x => x % 1));
});
