const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), C = require('../src/contracts.js'), D = require('../src/draft.js'), F = require('../src/farm.js');

test('la sauvegarde allégée redonne la même partie', () => {
  const S = E.newLeague(0); C.assurer(S); F.assurer(S); D.assurer(S); F.completer(S);
  const vieux = S.P.find(p => p.t === -1) || S.P[40];
  const court = JSON.stringify(E.compacter(S));
  assert.ok(court.length < JSON.stringify(S).length * .85);
  assert.deepStrictEqual(E.etendre(JSON.parse(court)), JSON.parse(JSON.stringify(S)));
  const jamais = S.P.find(p => p.t === -4 && !p.mj);
  jamais.t = -2;
  const nu = E.etendre(JSON.parse(JSON.stringify(E.compacter(S)))).P[jamais.i];
  assert.deepStrictEqual([nu.f, nu.l, nu.t, nu.k.ret], [jamais.f, jamais.l, -2, []]);
  assert.ok(JSON.stringify(E.compacter(S).P[jamais.i]).length < 120);
  vieux.t = -2; vieux.moral = 50; vieux.mj = 400;
  const relu = E.etendre(JSON.parse(JSON.stringify(E.compacter(S))));
  assert.strictEqual(relu.P[vieux.i].moral, undefined);
  assert.strictEqual(vieux.moral, 50); // la partie en mémoire n'est pas touchée
});

test('un nom de famille, un pays ; les frères se reconnaissent', () => {
  const S = E.newLeague(0), pays = new Map();
  for (const p of S.P) { if (pays.has(p.l)) assert.strictEqual(p.pays, pays.get(p.l), p.l); pays.set(p.l, p.pays); }
  const [a, b] = E.roster(S, 0).filter(p => p.p === 'D');
  b.l = a.l; b.pays = 'XXX'; a.age = 26; b.age = 24; delete a.frere; delete b.frere; delete S.freres;
  const relu = E.etendre(JSON.parse(JSON.stringify(E.compacter(S))));
  assert.strictEqual(relu.P[a.i].pays, relu.P[b.i].pays);
  assert.strictEqual(relu.P[a.i].l, relu.P[b.i].l);
  assert.ok(relu.P[a.i].frere !== undefined && relu.P[b.i].frere !== undefined);
});
