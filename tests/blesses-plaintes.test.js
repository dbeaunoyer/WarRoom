// Un joueur absent, ou à peine revenu, ne se plaint pas de regarder les matchs
const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), C = require('../src/contracts.js'), D = require('../src/draft.js'), Ch = require('../src/chronique.js');
function ligue() {
  const S = D.assurer(C.assurer(E.newLeague(1))); S.mail = []; S.courrier = { vu: {}, n: 0 }; S.d = 60; S.r = 30;
  const p = E.roster(S, S.me).filter(x => x.p !== 'G').sort((a, b) => E.ovr(b) - E.ovr(a))[0], L = S.teams[S.me].L;
  for (const k of ['F', 'D']) L[k] = L[k].map(t => t.map(i => i === p.i ? -1 : i));
  return { S, p, plaint: () => Ch.visites(S).some(v => v.type === 'minutes' && v.p === p) };
}
test('seul un joueur en santé demande du temps de glace', () => {
  const { S, p, plaint } = ligue(); assert.ok(plaint());
  p.inj = 7; assert.ok(!plaint()); p.inj = 0;
  p.sus = 2; assert.ok(!plaint()); p.sus = 0;
  p.ir = 1; assert.ok(!plaint()); delete p.ir;
  p.hb = [{ yr: S.yr, d: 45, iw: 'genou', j: 12 }]; assert.ok(!plaint(), 'guéri depuis 3 jours');
  S.d = 64; assert.ok(plaint(), 'guéri depuis une semaine');
});
test('le message se ferme si le joueur se blesse après l’avoir envoyé', () => {
  const { S, p } = ligue(), m = { id: 1, yr: S.yr, etat: 'recu', rep: 'minutes', cible: p.i, choix: ['a'] }; S.mail = [m];
  assert.ok(!Ch.fermer(S, m)); p.inj = 20; assert.ok(Ch.fermer(S, m));
  assert.equal(m.etat, 'clos'); assert.match(m.suite, /est blessé/); assert.equal(Ch.repondre(S, 1, 0), null);
});
