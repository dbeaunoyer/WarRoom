const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const D = require('../src/draft.js');
const Ch = require('../src/chronique.js');

test('une nouvelle ligue a un passé, et des meneurs de club', () => {
  const S = D.assurer(C.assurer(E.newLeague(0)));
  Ch.passe(S);
  const v = E.roster(S, 0).find(p => p.age >= 28);
  assert.ok(v.car.length >= 8 && v.car.every(x => x.s[0] > 0));
  const pts = Ch.meneurs(S).find(x => x.k === 'pts').l;
  assert.ok(pts.length === 5 && pts[0].pts >= pts[1].pts);
  assert.ok(S.records.saisonPts.v > 0);
});

test('les histoires partent des chiffres et restent espacées', () => {
  const S = D.assurer(C.assurer(E.newLeague(0)));
  S.mail = []; S.courrier = { vu: {}, n: 0 };
  Ch.passe(S);
  const jours = [];
  while (S.ph === 'season') { E.finishDay(S); const n = S.mail.length; Ch.apres(S); if (S.mail.length > n && S.mail.slice(0, S.mail.length - n).some(m => m.dos === 'media')) jours.push(S.d); }
  assert.ok(jours.slice(1).every((d, i) => d - jours[i] >= 12));
  const m = S.mail.find(x => x.choix);
  if (m) { assert.ok(Ch.repondre(S, m.id, 0)); assert.strictEqual(Ch.repondre(S, m.id, 0), null); }
});

test('les joueurs viennent te voir, et la parole donnée revient après un échange', () => {
  const S = D.assurer(C.assurer(E.newLeague(1)));
  S.mail = []; S.courrier = { vu: {}, n: 0 }; S.promesses = []; S.d = 40; S.r = 20;
  const p = E.roster(S, 1)[0]; S.offres = [{ veut: p.i }];
  Ch.visite(S);
  const m = S.mail[0];
  assert.strictEqual(m.rep, 'rumeur');
  assert.ok(Ch.repondre(S, m.id, 0));
  const avant = E.roster(S, 1)[1].moral ?? 70;
  Ch.echange(S, null, p, 0);
  assert.ok(E.roster(S, 1)[1].moral < avant);
  assert.ok(Ch.reagir(S, S.fil[0].id, 0));
  assert.strictEqual(Ch.reagir(S, S.fil[0].id, 0), null);
});

test('un joueur qui vient te voir : une réponse neutre, sans effet ni promesse, même pour un vieux message', () => {
  const S = D.assurer(C.assurer(E.newLeague(0))); S.mail = [];
  for (const [n, rep] of ['minutes', 'rumeur', 'contrat'].entries()) {
    const p = E.roster(S, 0)[n]; p.moral = 60; S.fans = 50;
    const m = { id: 900 + n, etat: 'recu', rep, cible: p.i, choix: ['ancien 1', 'ancien 2', 'ancien 3'] }; S.mail.push(m);
    const ef = Ch.effets(S, m), k = ef.findIndex(x => !x.plus && !x.moins && !x.gage);
    assert.ok(k >= 0, rep); assert.strictEqual(Ch.choix(m).length, ef.length);
    const texte = Ch.choix(m)[k]; assert.ok(Ch.repondre(S, m.id, k));
    assert.strictEqual(m.reponse, texte); assert.strictEqual(p.moral, 60); assert.strictEqual(S.fans, 50);
  }
  assert.ok(!(S.serments || []).length && !(S.promesses || []).length);
});
