const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');

const patineur = x => { const b = Array(15).fill(0); Object.entries({ toi: 15 * 60, s: 2, hit: 2, ...x }).forEach(([k, v]) => { b[E.ST[k]] = v; }); return b; };
const C = { p: 'C' }, G = { p: 'G' };

test('la note va de 4 à 10 et suit la production', () => {
  const calme = E.note(C, patineur({}));
  assert.ok(calme > 5.5 && calme < 6.5, `${calme}`);
  assert.ok(E.note(C, patineur({ g: 1 })) > E.note(C, patineur({ a: 1 })));
  assert.strictEqual(E.note(C, patineur({ g: 4, a: 2, pm: 4 })), 10);
  assert.ok(E.note(C, patineur({ pm: -9, pim: 20 })) >= 4);
  assert.strictEqual(E.note(C, patineur({ toi: 200, g: 1 })), null);
});

test('à effort égal, moins de glace donne une meilleure note', () => {
  assert.ok(E.note(C, patineur({ toi: 8 * 60, s: 3 })) > E.note(C, patineur({ toi: 22 * 60, s: 3 })));
});

test('gardien : 28 arrêts sur 30 donnent 7,4', () => {
  assert.strictEqual(E.note(G, [0, 0, 0, 0, 30, 2, 0, 3600]), 7.4);
  assert.strictEqual(E.note(G, [0, 0, 0, 0, 5, 0, 0, 300]), null);
});

test('la moyenne suit les matchs joués et les notes de mes matchs sont gardées', () => {
  const S = E.newLeague(0); for (let i = 0; i < 6; i++) E.finishDay(S);
  const notes = {}; S.res.flat().filter(b => b.h === S.me || b.a === S.me).forEach(b => b.nt[b.h === S.me ? 0 : 1].forEach(([i, n]) => (notes[i] ||= []).push(n)));
  assert.ok(Object.keys(notes).length >= 18);
  for (const i in notes) assert.ok(Math.abs(E.noteMoy(S.P[i]) - notes[i].reduce((a, b) => a + b, 0) / notes[i].length) < .02);
});

test('l’adjoint conseille un échange sensé, ou rien', () => {
  const S = E.newLeague(0), m = E.mk(S, E.myGame(S)), L = m.sd[0].L, b = m.sd[0].b, [bas, haut] = [L.F[0][1], L.F[1][1]];
  assert.strictEqual(E.conseilTrio(m, 0), null);
  [bas, haut].forEach(i => { b[i] = patineur({ toi: 8 * 60 }); m.p(i).p = 'C'; m.p(i).a = [...m.p(bas).a]; });
  b[haut] = patineur({ toi: 8 * 60, g: 2 }); b[bas] = patineur({ toi: 8 * 60, pm: -2, s: 0, hit: 0 });
  const c = E.conseilTrio(m, 0);
  assert.deepStrictEqual([c.monte, c.descend, c.de, c.vers], [haut, bas, 1, 0]);
  m.sd[0].hurt.add(haut); assert.strictEqual(E.conseilTrio(m, 0), null);
});

test('les statistiques avancées nuancent la note : contrôle du jeu, chances et tirs difficiles', () => {
  const b = patineur({}), neutre = E.note(C, b, [10, 10, .5, .5, .25]);
  assert.ok(Math.abs(neutre - E.note(C, b)) <= .1);
  assert.ok(E.note(C, b, [16, 6, 1.1, .2, .5]) > neutre + .5); assert.ok(E.note(C, b, [6, 16, .2, 1.1, .05]) < neutre - .5);
  const g = [0, 0, 0, 0, 30, 3, 0, 3600]; assert.ok(E.note(G, g, [3.6, 30]) > E.note(G, g, [2, 30]));
});

test('les tentatives des deux clubs se répondent et s’accumulent dans la saison', () => {
  const S = E.newLeague(2), m = E.mk(S, E.today(S)[0]).run(), somme = (k, j) => Object.entries(m.sd[k].av).filter(([i]) => m.p(+i).p !== 'G').reduce((t, [, v]) => t + v[j], 0);
  for (const k of [0, 1]) { assert.ok(Math.abs(somme(k, 0) - somme(1 - k, 1)) < 1e-9); assert.ok(Math.abs(somme(k, 2) - somme(1 - k, 3)) < 1e-9); assert.ok(somme(k, 0) > 50); }
  E.finishDay(S); assert.ok(S.P.some(p => p.av?.s.length === 5 && p.av.s[0] > 5)); assert.ok(S.P.some(p => p.av?.s.length === 2 && p.av.s[1] > 10));
});
