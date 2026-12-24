const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const N = require('../src/negotiation.js');

const neuve = () => C.assurer(E.newLeague(0));

test('agents : la relation change le prix et suit tous les clients', () => {
  const S = neuve(), p = E.roster(S, 0)[0], g = N.agent(p), off = { an: 3, sal: 4000, sb: 0, cl: '', role: 0, bonis: 0 };
  const neutre = N.exige(S, p, off);
  S.agents = { [g.nom]: 10 };
  const amis = N.exige(S, p, off);
  S.agents = { [g.nom]: -10 };
  assert.ok(amis <= neutre && N.exige(S, p, off) >= neutre && N.exige(S, p, off) > amis);
  assert.strictEqual(N.climat(N.relation(S, g.nom)), 'brouillée');
});

test('agents : couper les ponts refroidit la relation selon la rancune', () => {
  const S = neuve(), p = E.roster(S, 0)[0], g = N.agent(p);
  N.rompre(S, p.i);
  assert.strictEqual(N.relation(S, g.nom), +(-1.5 * g.rancune).toFixed(1));
});
