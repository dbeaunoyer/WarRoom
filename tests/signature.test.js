const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const F = require('../src/farm.js');
const V = require('../src/room.js');
const N = require('../src/negotiation.js');
const T = require('../src/trade.js');

test('en saison, la réponse à une offre arrive après le délai annoncé, avec un article', () => {
  const S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S); V.assurer(S);
  const p = E.roster(S, S.me).filter(x => x.k?.an === 1 && !x.k.prol).sort((a, b) => E.ovr(b) - E.ovr(a)).at(-1);
  const d = N.dossier(S, p.i); d.off = { ...d.off, sal: C.marche(S, p) * 2 < C.maximum(S.yr) ? Math.round(C.marche(S, p) * 1.6 / 25) * 25 : C.maximum(S.yr), an: 2 };
  const r = N.envoyer(S, p.i);
  assert.ok(r.ok && r.differe && r.jours >= 1 && r.jours <= 5, JSON.stringify(r));
  assert.ok(!p.k.prol);
  assert.strictEqual(N.envoyer(S, p.i).ok, false);
  for (let n = 0; n < 6 && N.attente(S, p.i); n++) T.jouer(S);
  assert.ok(!N.attente(S, p.i));
  assert.ok(p.k.prol, 'contrat signé');
  assert.ok(S.art.some(a => a.genre === 'Signature'));
});

test('proposer un joueur vedette à la ligue amène des offres tout de suite, une fois par semaine', () => {
  const S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S); V.assurer(S);
  const p = E.roster(S, S.me).filter(x => x.k?.an && !x.k.cl && x.p !== 'G').sort((a, b) => E.ovr(b) - E.ovr(a))[1];
  const r = T.solliciter(S, p.i);
  assert.ok(r.ok, r.raison);
  assert.strictEqual(S.offres.filter(o => o.veut === p.i).length, r.n);
  assert.strictEqual(T.solliciter(S, p.i).ok, false);
});

test('un gardien qui enchaîne les départs est usé, et l’évolution aux deux mois suit les statistiques', () => {
  const S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S); V.assurer(S);
  S.teams[S.me].T.g = 'one';
  const g = S.teams[S.me].L.G[0];
  let max = 0; for (let n = 0; n < 30; n++) { T.jouer(S); max = Math.max(max, S.P[g].ds || 0); }
  assert.ok(max >= 5 || S.P[g].inj, `départs de suite : ${max}`);
  const vus = [];
  let n = 0; while (n++ < 250 && S.ph === 'season') { T.jouer(S); if (S.evol && !vus.includes(S.evol)) vus.push(S.evol); }
  assert.ok(vus.length >= 2, `évaluations : ${vus.length}`);
  assert.ok(S.bilanMi, 'bilan de mi-saison');
  for (const x of vus.flatMap(v => v.l)) assert.ok(x.apres !== x.avant);
  const hauts = S.P.filter(p => p.mi).length, bas = S.P.filter(p => p.baisse).length;
  console.log('hausses', hauts, 'baisses', bas, vus.map(v => v.l.map(x => x.apres - x.avant).join(' ')).join(' | '));
  assert.ok(bas > 0 && hauts > 0);
});

test('aucun match les 24, 25 et 26 décembre, et la ligue joue pendant le mondial junior', () => {
  const S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S); V.assurer(S);
  const jours = [];
  for (let n = 0; n < 250 && S.ph === 'season'; n++) { jours.push(S.d); T.jouer(S); }
  assert.ok(!jours.some(d => d >= 83 && d <= 85), jours.filter(d => d > 75 && d < 95).join(' '));
  assert.ok(jours.some(d => d > 85 && d <= 95), 'des matchs pendant le mondial');
  assert.deepStrictEqual(jours.slice(0, -1), jours.slice(0, -1).map((_, r) => E.jourDe(r)));
});

test('une offre sans réponse amène un rappel, puis un retrait qui refroidit le DG', () => {
  const S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S); V.assurer(S);
  const p = E.roster(S, S.me).filter(x => x.k?.an && !x.k.cl && x.p !== 'G').sort((a, b) => E.ovr(b) - E.ovr(a))[1];
  assert.ok(T.solliciter(S, p.i).n > 0);
  const Ca = require('../src/carriere.js'), o = S.offres[0], avant = Ca.relation(S, o.de);
  for (let n = 0; n < 12 && S.offres.some(x => x.id === o.id); n++) T.jouer(S);
  assert.ok(!S.offres.some(x => x.id === o.id));
  const mails = S.mail.filter(m => m.suj === 'Offre retirée' || m.suj === 'Toujours intéressé?').map(m => m.suj);
  assert.ok(mails.includes('Toujours intéressé?') && mails.includes('Offre retirée'), mails.join(' ; '));
  assert.ok(Ca.relation(S, o.de) < avant, `${avant} → ${Ca.relation(S, o.de)}`);
});

test('hors Montréal, les journaux et les journalistes sont anglophones', () => {
  const Pr = require('../src/news.js'), mtl = E.newLeague(1), tor = E.newLeague(0);
  assert.strictEqual(mtl.teams[mtl.me].city, 'Montréal');
  for (let n = 0; n < 12; n++) {
    assert.ok(/^(The |Faceoff|Blue Zone)/.test(Pr.publier(tor, { titre: 'x', corps: [] }).media));
    assert.ok(!/^The /.test(Pr.publier(mtl, { titre: 'x', corps: [] }).media));
  }
});
