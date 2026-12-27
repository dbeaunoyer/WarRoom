const test = require('node:test'), assert = require('node:assert');
const g = '../src/', E = require(g + 'engine.js'), K = require(g + 'coachs.js'), V = require(g + 'visages.js');
test('64 têtes, toutes différentes', () => {
  assert.equal(V.TETES.length, 64);
  assert.equal(new Set(V.TETES.map(x => x.slice(0, 6))).size, 64, 'sans compter le veston ni la cravate');
  const svg = V.TETES.map((x, n) => V.tete(n, '#123456'));
  assert.equal(new Set(svg).size, 64);
  for (const s of svg) assert.ok(!/undefined|NaN/.test(s));
});
test('chaque entraîneur garde sa tête, et aucun ne porte celle d’un autre', () => {
  const r = K.BANC.map((k, i) => V.rang(i, k));
  assert.equal(new Set(r).size, K.BANC.length);
  K.BANC.forEach((k, i) => { const fem = /^Elle/.test(k.mot), t = V.TETES[r[i]]; assert.equal(/[a-e]/.test(t[2]), fem, k.nom); if (fem) assert.equal(t[4], '0'); });
});
test('un adjoint promu a sa propre tête, du bon genre', () => {
  const h = Array.from({ length: 14 }, (_, n) => V.rang(1000 + n, { g: 'm', mot: 'Il écoute.' })), f = Array.from({ length: 8 }, (_, n) => V.rang(1000 + n, { g: 'f', mot: 'Elle écoute.' }));
  assert.equal(new Set([...h, ...f]).size, 22);
  assert.ok([...h, ...f].every(n => n >= K.BANC.length && n < 64));
  assert.ok(f.every(n => /[a-e]/.test(V.TETES[n][2]) && V.TETES[n][4] === '0') && h.every(n => /\d/.test(V.TETES[n][2])));
  assert.equal(V.rang(1003, { mot: 'Elle écoute.' }), V.rang(1003, { g: 'f' }), 'les parties d’avant n’ont pas le genre');
});
