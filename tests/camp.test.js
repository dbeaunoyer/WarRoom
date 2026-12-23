const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const F = require('../src/farm.js');
const Cp = require('../src/camp.js');

const neuve = () => { const S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S); Cp.ouvrir(S); return S; };

test('camp : trois journées notées, puis les coupures et les rappels s’appliquent', () => {
  const S = neuve();
  assert.ok(Cp.actif(S) && S.camp.invites.length >= 8);
  assert.ok(!Cp.terminer(S).ok);
  for (let j = 1; j <= 3; j++) assert.strictEqual(Cp.avancer(S).jour, j);
  assert.strictEqual(Cp.avancer(S), null);
  const coupe = S.camp.garde.find(i => S.P[i].p !== 'G' && S.P[i].k.cl !== 'NMC'), jeune = S.camp.invites.find(i => S.P[i].t === -4 && E.cat(S.P[i]) === E.cat(S.P[coupe]));
  Cp.basculer(S, coupe);
  if (jeune !== undefined) Cp.basculer(S, jeune);
  if (Cp.obstacles(S).length) Cp.basculer(S, coupe);
  const r = Cp.terminer(S);
  assert.ok(r.ok, r.raison);
  assert.ok(r.bilan.length && !Cp.actif(S));
  assert.ok(E.roster(S, S.me).length <= C.MAX_EFFECTIF);
});

test('camp : on ne peut pas descendre sous le minimum à une position', () => {
  const S = neuve();
  for (let j = 0; j < 3; j++) Cp.avancer(S);
  S.camp.garde.filter(i => S.P[i].p === 'D').forEach(i => Cp.basculer(S, i));
  assert.ok(Cp.obstacles(S).some(x => /défenseurs/.test(x)) && !Cp.terminer(S).ok);
});
