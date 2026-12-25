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

test('un retraité de moins de 200 matchs ne garde que son nom ; un vrai vétéran garde sa carrière', () => {
  const S = E.newLeague(0); C.assurer(S); F.assurer(S);
  const [a, b] = E.roster(S, 1);
  a.t = -2; a.mj = 80; a.car = [{ an: '2025-26', t: 1, s: [80, 10, 10] }];
  b.t = -2; b.mj = 600; b.car = [{ an: '2025-26', t: 1, s: [600, 100, 200] }]; b.hb = [{ yr: 1, d: 1, iw: 'x', j: 3 }];
  const relu = E.etendre(JSON.parse(JSON.stringify(E.compacter(S))));
  assert.deepStrictEqual([relu.P[a.i].f, relu.P[a.i].l, relu.P[a.i].t, relu.P[a.i].car], [a.f, a.l, -2, undefined]);
  assert.strictEqual(relu.P[b.i].car.length, 1);
  assert.strictEqual(relu.P[b.i].hb, undefined);
  assert.ok(a.car && b.hb, 'la partie en mémoire n’est pas touchée');
});

test('l’été recalibre les buts quand la ligue marque trop peu', () => {
  const S = E.newLeague(0); C.assurer(S);
  for (const t of S.teams) t.L ||= null;
  while (S.ph === 'season') E.finishDay(S);
  const tot = S.P.reduce((n, p) => n + (p.p !== 'G' ? p.s[1] : 0), 0);
  for (const p of S.P) if (p.p !== 'G') p.s[1] = Math.round(p.s[1] * .8);
  E.replay(S);
  assert.ok(tot > 0 && S.cal > 1.05 && S.cal <= 1.3, `calibrage ${S.cal}`);
});

test('l’historique de carrière est allégé sans rien perdre, même pour une ligne inhabituelle', () => {
  const S = E.newLeague(0); C.assurer(S); F.assurer(S);
  const p = E.roster(S, S.me)[0], z = Array(15).fill(0);
  p.car = [{ an: '2014-15', t: 2, s: [70, 7, 12, ...Array(12).fill(0)], q: [...z] }, { an: '1999-00', t: 3, s: [1, ...Array(14).fill(0)], q: [5, ...Array(14).fill(0)], sal: 900 }, { an: '2025-26', t: 1, s: [80, 10, 10] }];
  const avant = JSON.parse(JSON.stringify(p.car)), texte = JSON.stringify(E.compacter(S)), relu = E.etendre(JSON.parse(texte));
  assert.deepStrictEqual(relu.P[p.i].car, avant); assert.deepStrictEqual(p.car, avant); assert.equal(relu.P[p.i].cz, undefined);
  // Une version plus ancienne a pu ajouter une saison à côté : elle suit les autres
  const vieux = JSON.parse(texte); vieux.P[p.i].car = [avant[0]]; assert.equal(E.etendre(vieux).P[p.i].car.length, 4);
});
