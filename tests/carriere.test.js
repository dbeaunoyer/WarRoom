const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const D = require('../src/draft.js');
const K = require('../src/carriere.js');

const partie = () => K.assurer(D.assurer(C.assurer(E.newLeague(0))));

test('les DG ont un style, et se souviennent d’un mauvais échange', () => {
  const S = partie(), t = (S.me + 1) % 8;
  assert.ok(S.dgs.every(g => K.STYLES[g.style]));
  S.dgs[t] = { style: 'prudent', rancune: 0 };
  assert.strictEqual(K.humeur(S, t, null, null, false), 0);
  K.noter(S, { de: t, veut: null, donne: null }, 10, 20);
  assert.ok(K.humeur(S, t, null, null, false) > 0);
  assert.strictEqual(S.journal.length, 1);
});

test('offre hostile : égaler garde le joueur, sinon les choix arrivent', () => {
  const S = partie(), t = (S.me + 1) % 8, p = E.roster(S, S.me)[0];
  p.k = { ...p.k, an: 0 }; S.hostiles = [{ i: p.i, t, sal: 5000, an: 4 }];
  const avant = D.choixDe(S, S.me).length;
  assert.ok(K.repondre(S, p.i, false).ok);
  assert.strictEqual(p.t, t);
  assert.strictEqual(D.choixDe(S, S.me).length, avant + K.compensation(5000).length);
});

test('un propriétaire à bout congédie, et un autre club embauche', () => {
  const S = partie(), ancien = S.me;
  while (S.r < 25) E.finishDay(S);
  S.confiance = 5;
  assert.ok(K.verifier(S));
  assert.ok(K.accepter(S, S.congedie.clubs[0]));
  assert.ok(S.me !== ancien && !S.congedie && S.confiance > 50);
});

test('un cadeau rend le DG plus souple, une insulte le refroidit, le temps efface', () => {
  const S = partie(), t = (S.me + 1) % 8;
  S.dgs[t] = { style: 'veterans', rancune: 0 };
  K.noter(S, { de: t, veut: null, donne: null }, 12, 10);
  assert.ok(K.relation(S, t) > 0 && K.humeur(S, t, null, null, false) < 0);
  assert.ok(K.insulte(S, t) && !K.insulte(S, t));
  const avant = K.relation(S, t);
  for (let n = 0; n < 50; n++) K.jour(S);
  assert.ok(Math.abs(K.relation(S, t)) < Math.abs(avant) + .001);
  assert.ok(S.dgs[t].faits.length === 2 && K.nomDG(t));
});

test('refiler un joueur qui se blesse peu après laisse une trace', () => {
  const S = partie(), t = (S.me + 1) % 8, p = E.roster(S, t)[0];
  S.dgs[t] = { style: 'prudent', rancune: 0 };
  p.inj = 0; K.noter(S, { de: t, veut: p.i, donne: null }, 10, 10);
  p.inj = 30; K.jour(S);
  assert.ok(S.dgs[t].rancune > 0);
});
