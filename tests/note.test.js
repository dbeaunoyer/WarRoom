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
