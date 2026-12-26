const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), C = require('../src/contracts.js'), D = require('../src/draft.js'), F = require('../src/farm.js'), T = require('../src/trade.js'), Di = require('../src/discipline.js'), Cr = require('../src/courrier.js');
const partie = () => { const S = E.newLeague(0); C.assurer(S); D.assurer(S); F.assurer(S); S.ph = 'season'; S.d = 20; return S; };
const joueur = S => E.roster(S, S.me).find(p => p.p !== 'G');
const suspendre = (S, p, n, plus = {}) => { const x = { w: 'un coup à la tête', n, min: 2, blesse: false, ...plus }, j = { n, auto: false, raisons: [], deja: 0 }; Di.dossier(p).s.unshift({ yr: S.yr, d: S.d, w: x.w, n }); p.sus = n; return Di.annoncer(S, p, x, j); };
const avec = (v, f) => { const r = Math.random; Math.random = () => v; try { return f(); } finally { Math.random = r; } };

test('un récidiviste reçoit plus, et une vieille suspension s’oublie après 18 mois', () => {
  const S = partie(), p = joueur(S), x = { w: 'un coup de coude', n: 4, min: 2 };
  assert.equal(Di.juger(S, p, x).n, 4); assert.ok(Di.recidiviste(S, p));
  assert.equal(Di.juger(S, p, x).n, 6);
  S.yr += 2; assert.ok(!Di.recidiviste(S, p));
});
test('deux expulsions du même genre : suspension automatique, de plus en plus longue', () => {
  const S = partie(), p = joueur(S), x = { w: 'un coup de bâton', n: 0, min: 2 };
  avec(.99, () => { assert.equal(Di.juger(S, p, x).n, 0); const j = Di.juger(S, p, x); assert.ok(j.auto); assert.equal(j.n, 1); assert.equal(Di.juger(S, p, x).n, 2); });
});
test('appel gagné : la peine baisse, ce qui est purgé compte', () => {
  const S = partie(), p = joueur(S), m = suspendre(S, p, 4);
  assert.equal(m.options.length, 2); Cr.repondre(S, m.id, 0); assert.equal(p.susp.etat, 'appel');
  p.sus = 3; S.d += 8; avec(.2, () => Di.jour(S)); // .2 : gagné, réduit à 2
  assert.equal(p.sus, 1); assert.equal(p.disc.s[0].n, 2); assert.ok(!p.susp); assert.match(S.mail[0].suj, /Appel gagné/);
});
test('6 matchs et plus : l’arbitre après le commissaire, pas à 5 et moins', () => {
  for (const [n, permis] of [[8, true], [5, false]]) {
    const S = partie(), p = joueur(S), m = suspendre(S, p, n);
    Cr.repondre(S, m.id, 0); S.d += 8; avec(.99, () => Di.jour(S));
    assert.equal(!!p.susp, permis); assert.equal(!!S.mail[0].options, permis); assert.equal(p.sus, n); assert.equal(S.causes.n, 1);
    if (permis) { Cr.repondre(S, S.mail[0].id, 0); S.d += 8; avec(.99, () => Di.jour(S)); assert.ok(!p.susp); assert.equal(p.sus, n); assert.match(S.mail[0].corps.at(-1), /finale/); }
  }
});
test('accepter règle le dossier, et une suspension automatique ne se conteste pas', () => {
  const S = partie(), p = joueur(S), m = suspendre(S, p, 3); Cr.repondre(S, m.id, 1); assert.ok(!p.susp); assert.equal(p.sus, 3);
  const q = E.roster(S, S.me).filter(x => x.p !== 'G')[1]; Di.annoncer(S, q, { w: 'x', n: 1, auto: true }, { n: 1, auto: true, raisons: [], deja: 0 }); assert.ok(!S.mail[0].options && !q.susp);
});
test('une saison : des suspensions en nombre réaliste, et des doubles mineures pour bâton élevé', () => {
  const S = D.assurer(C.assurer(E.newLeague(0))); let sus = 0, exp = 0;
  while (S.ph === 'season') { T.jouer(S); }
  for (const p of S.P) { sus += (p.disc?.s || []).length; exp += (p.disc?.g || []).length; }
  console.log('expulsions', exp, 'suspensions', sus);
  assert.ok(sus >= 15 && sus <= 90, `${sus} suspensions`); assert.ok(exp > sus / 2);
});
test('une partie commencée avant la 3.15 : le dossier abîmé se répare, et une expulsion ne plante plus', () => {
  const S = partie(), p = joueur(S), x = { w: 'un coup de bâton', n: 2, min: 2 };
  p.disc = { yr: 1, d: 12 };
  assert.ok(!Di.recidiviste(S, p)); assert.equal(Di.juger(S, p, x).n, 2); assert.equal(p.disc.g.length, 1);
  const q = E.roster(S, S.me).filter(x => x.p !== 'G')[1]; q.disc = { yr: 1, d: 12 };
  const S2 = E.ouvrir(JSON.stringify(E.compacter(S))); assert.equal(S2.P[q.i].disc, undefined); assert.equal(S2.P[p.i].disc.s.length, 1);
});
