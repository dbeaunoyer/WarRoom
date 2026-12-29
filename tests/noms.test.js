const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const src = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');
const C = require('../src/carriere.js');
test('Un DG ne porte pas le nom d’un entraîneur, d’un chroniqueur ou d’un autre DG', () => {
  const car = src('carriere.js'), noms = c => [...car.match(new RegExp(`const ${c} = \\[([^\\]]+)\\]`))[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  const dg = [...noms('DGS'), ...noms('RELEVE')]; assert.equal(new Set(dg).size, dg.length);
  for (const f of ['coachs.js', 'chronique.js', 'engine.js', 'personnel.js']) for (const n of dg) assert.ok(!src(f).includes(n), `${n} dans ${f}`);
});
test('Une partie commencée suit le nouveau nom', () => {
  assert.equal(C.nomDG(0, { dgs: [{ nom: 'Anders Holm' }] }), 'Mikael Sandgren');
  assert.equal(C.nomDG(0, { dgs: [{ nom: 'Ingrid Solberg' }] }), 'Ingrid Halden');
});
const E = require('../src/engine.js');
const compte = l => { const m = {}; for (const p of l) m[p.l] = (m[p.l] || 0) + 1; return m; };
test('Une ligue neuve : les noms de famille se répètent rarement, et il y a des frères', () => {
  const S = E.newLeague(0), c = Object.values(compte(S.P));
  assert.ok(Math.max(...c) <= 3); assert.ok(c.filter(n => n > 1).length <= 40);
  const freres = S.P.filter(p => p.frere !== undefined); assert.ok(freres.length >= 10);
  for (const p of freres) assert.equal(S.P[p.frere].l, p.l);
  for (const p of S.P) assert.ok(E.bassin(p), `${p.l} (${p.pays}) : nom d’un autre pays`);
  assert.equal(new Set(S.P.map(p => `${p.f} ${p.l}`)).size, S.P.length);
});
test('Une partie commencée : les noms trop répétés changent une seule fois, sans toucher à mes joueurs ni aux habiletés', () => {
  const S = E.newLeague(0); delete S.noms;
  // L'ancienne réserve : beaucoup de joueurs du même nom
  const ca = S.P.filter(p => p.pays === 'CAN' && p.frere === undefined && p.i >= 8), vus = new Set();
  const memes = ca.filter(p => !vus.has(p.f) && vus.add(p.f)).slice(0, 14); for (const p of memes) p.l = 'Dunlop';
  const cite = memes.find(p => p.t !== S.me); S.news.push({ t: `${cite.f} Dunlop marque deux buts.` });
  const brut = JSON.stringify(E.compacter(S)), avant = memes.map(p => [p.i, E.ovr(p), E.pos2(p)]), T = E.ouvrir(brut);
  const reste = T.P.filter(p => p.l === 'Dunlop'), fixes = memes.filter(p => p.t === S.me || p === cite || E.ovr(p) >= 80);
  assert.ok(reste.length <= Math.max(3, fixes.length + 2), `${reste.length} Dunlop`);
  for (const p of fixes) assert.equal(T.P[p.i].l, 'Dunlop');
  assert.ok(T.P.some(p => p.og === 'Dunlop'));
  for (const [i, o, p2] of avant) { assert.equal(E.ovr(T.P[i]), o); assert.equal(E.pos2(T.P[i]), p2); }
  assert.equal(new Set(T.P.map(p => `${p.f} ${p.l}`)).size, T.P.length);
  const U = E.ouvrir(JSON.stringify(E.compacter(T))); assert.deepEqual(U.P.map(p => p.l), T.P.map(p => p.l));
});
