'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const E = require('../src/engine.js'), C = require('../src/contracts.js'), F = require('../src/farm.js'), D = require('../src/draft.js'), T = require('../src/trade.js');

const partie = () => {
  const S = C.assurer(E.newLeague(0)); S.ph = 'season'; S.d = 20; F.assurer(S); D.assurer(S); F.completer(S);
  for (const p of S.P) if (p.k) { p.k.cl = null; if (p.t >= 0) p.k.sal = 1000; p.inj = 0; }
  return S;
};
const G = (S, t) => E.roster(S, t).filter(p => p.p === 'G').sort((a, b) => E.ovr(b) - E.ovr(a));
const patins = (S, t) => E.roster(S, t).filter(p => p.p !== 'G').sort((a, b) => E.ovr(b) - E.ovr(a));
const table = (t, miens, leurs, plus = {}) => ({ t, miens: miens.map(p => p.i), leurs: leurs.map(p => p.i), cm: [], cl: [], ret: {}, ...plus });

test('un gardien s’échange contre un patineur, et le filet reste gardé des deux côtés', () => {
  const S = partie(), g = G(S, 0)[0], leur = patins(S, 5).at(-1), T0 = table(5, [g], [leur]);
  const bas = patins(S, 0).at(-1); if (E.roster(S, 0).length >= 23) { bas.t = -4; bas.ferme = 0; S.teams[0].L = E.autoLines(S, 0); }
  const x = T.evaluer(S, T0);
  assert.equal(x.raison, null); assert.equal(x.mG.length, 1);
  const r = T.conclure(S, T0, true);
  assert.equal(r.reponse, 'oui'); assert.equal(g.t, 5); assert.equal(leur.t, 0); assert.equal(r.monte[0].t, 0);
  assert.equal(G(S, 0).length, 2);
  for (const t of [0, 5]) { const L = S.teams[t].L; assert.ok(L.G.every(i => S.P[i].t === t && S.P[i].p === 'G')); assert.ok([...L.F.flat(), ...L.D.flat()].every(i => S.P[i].t === t && S.P[i].p !== 'G')); }
});

test('un club qui cède son gardien fait monter sa relève', () => {
  const S = partie(), g = G(S, 5)[0], mien = patins(S, 0).at(-1), r = T.conclure(S, table(5, [mien], [g]), true);
  assert.equal(r.reponse, 'oui', r.raison); assert.equal(G(S, 5).length, 2); assert.ok(S.teams[5].L.G.every(i => S.P[i].t === 5));
});

test('un adjoint ne vaut pas un partant, et un partant coûte plus cher sans relève', () => {
  const S = partie(), a = G(S, 5), b = G(S, 0), mettre = (p, n) => { p.age = 27; p.a = p.a.map(() => (n - 36) / 3.75); p.pot = n; };
  a.forEach((p, n) => mettre(p, n ? 70 : 90)); b.forEach(p => mettre(p, 80));
  const leur = patins(S, 5)[8], avec = T.evaluer(S, table(5, [b[0]], [leur])).ratio;
  a.forEach(p => mettre(p, 65)); const sans = T.evaluer(S, table(5, [b[0]], [leur])).ratio;
  assert.ok(avec < sans * .6, `${avec} ${sans}`);
  a.forEach((p, n) => mettre(p, n ? 70 : 90)); const seul = T.evaluer(S, table(5, [patins(S, 0)[0]], [a[0]])).seuil;
  mettre(a[1], 89); assert.ok(seul > T.evaluer(S, table(5, [patins(S, 0)[0]], [a[0]])).seuil + .2);
});

test('sans relève au club-école, l’échange dit pourquoi', () => {
  const S = partie(); S.P.filter(p => p.t === -4 && p.ferme === 0 && p.p === 'G').forEach(p => p.t = -1);
  assert.match(T.evaluer(S, table(5, [G(S, 0)[0]], [patins(S, 5).at(-1)])).raison, /un seul gardien/);
});

test('à court d’attaquants, un club en fait monter un au lieu de dire non', () => {
  const S = partie(), d = E.roster(S, 0).filter(p => p.p === 'D').at(-1), f = E.roster(S, 5).filter(p => E.cat(p) === 'F');
  f.slice(12).forEach(p => { p.t = -4; p.ferme = 5; }); S.teams[5].L = E.autoLines(S, 5);
  const T0 = table(5, [d], [f[11]]), x = T.evaluer(S, T0); assert.ok(x.eG.length);
  if (!x.raison) { assert.equal(T.conclure(S, T0, true).reponse, 'oui'); assert.ok(E.roster(S, 5).filter(p => E.cat(p) === 'F').length >= 12); }
});
