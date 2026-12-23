const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const D = require('../src/draft.js');
const F = require('../src/farm.js');
const V = require('../src/room.js');
const B = require('../src/backstage.js');
const Trade = require('../src/trade.js');

const partie = i => B.assurer(V.assurer(D.assurer(F.assurer(C.assurer(E.newLeague(i % 8))))));

test('bonis de performance : réservés, payés sur le plafond suivant', () => {
  const S = partie(0), p = E.roster(S, S.me)[0];
  p.age = 30; p.k = { sal: 3000, an: 1, type: 'STD', cl: null, ret: [] };
  assert.strictEqual(C.offrir(S, p.i, 9000, 1, null, 1000).ok, false);
  p.age = 36;
  assert.strictEqual(C.offrir(S, p.i, 20000, 1, null, 3000).ok, false);
  assert.ok(C.offrir(S, p.i, C.demande(S, p, 1), 1, null, 1000).ok);
  assert.strictEqual(p.k.prol.bonis, 1000);
  S.bonisDus = [{ t: S.me, lib: 'Bonis', montant: 1000, an: 1 }];
  B.intersaison(S);
  assert.ok(C.frais(S, S.me).some(f => f.montant === 1000));
});

test('une blessure grave change le style d’un joueur', () => {
  const S = partie(0), p = E.roster(S, S.me).find(p => p.p === 'D');
  p.a[4] = 16; p.a[8] = 10; p.r = 'Défenseur offensif'; p.grave = true;
  const c = B.evoluer(S, p);
  assert.strictEqual(p.a[4], 14);
  assert.strictEqual(p.r, 'Défenseur défensif');
  assert.ok(c);
});

test('troisième équipe : elle retient, est payée d’un choix, sans double retenue', () => {
  const S = partie(0);
  const leur = E.roster(S, 1).find(p => p.p !== 'G' && !p.k.cl);
  const mien = E.roster(S, S.me).filter(p => p.p !== 'G' && !p.k.cl).sort((a, b) => E.ovr(b) - E.ovr(a))[0];
  leur.k = { sal: 4000, an: 1, type: 'STD', cl: null, ret: [] };
  mien.a = mien.a.map(() => 18); leur.a = leur.a.map(() => 8); mien.k = { sal: 1000, an: 3, type: 'STD', cl: null, ret: [] };
  assert.match(Trade.soumettre(S, mien.i, leur.i, { mien: 0, leur: 25, tiers: { t: 2, pct: 50 } }).raison, /Double retenue/);
  const avant = D.choixDe(S, 2).length;
  const r = Trade.soumettre(S, mien.i, leur.i, { mien: 0, leur: 0, tiers: { t: 2, pct: 50 } });
  assert.strictEqual(r.reponse, 'oui', r.raison);
  assert.strictEqual(C.coup(leur), 2000);
  assert.ok(C.frais(S, 2).some(f => f.montant === 2000));
  assert.strictEqual(D.choixDe(S, 2).length, avant + 1);
});

test('un ancien peut devenir entraîneur ou dépisteur', () => {
  const S = partie(0), [a, b] = E.roster(S, S.me);
  S.anciens.push({ i: a.i, role: null, an: S.yr }, { i: b.i, role: null, an: S.yr });
  assert.ok(B.embaucher(S, a.i, 'coach').ok);
  assert.ok(B.embaucher(S, b.i, 'depisteur').ok);
  assert.strictEqual(S.coach, a.i);
  assert.strictEqual(S.scouts[0].ancien, b.i);
  assert.strictEqual(B.aEmbaucher(S).length, 0);
});

test('le marché, les partisans et la demande du propriétaire évoluent', () => {
  const S = partie(1);
  assert.strictEqual(V.MARCHES[S.me].nom, 'Intense');
  for (let i = 0; i < 200 && S.ph !== 'done'; i++) Trade.jouer(S);
  assert.ok(S.fans >= 0 && S.fans <= 100);
  assert.ok(S.bilanDemande);
});
