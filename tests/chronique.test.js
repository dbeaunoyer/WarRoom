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
  while (S.ph === 'season') { E.finishDay(S); const n = S.mail.length; Ch.apres(S); if (S.mail.length > n) jours.push(S.d); }
  assert.ok(jours.slice(1).every((d, i) => d - jours[i] >= 12));
  const m = S.mail.find(x => x.choix);
  if (m) { assert.ok(Ch.repondre(S, m.id, 0)); assert.strictEqual(Ch.repondre(S, m.id, 0), null); }
});
