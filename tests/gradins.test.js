const { test } = require('node:test'), assert = require('node:assert/strict');
const E = require('../src/engine.js'), A = require('../src/anime.js'), B = require('../src/bonshommes.js'), G = require('../src/gradins.js'), S = require('../src/contracts.js').assurer(E.newLeague(0));
const qui = i => { const p = S.P[i], h = {}; for (const k of p.p === 'G' ? ['lat', 'end'] : ['vit', 'acc', 'agi', 'equ', 'end', 'for', 'ech', 'con']) h[k] = E.hab(p, k); return { l: p.l, d: p.p === 'D', p: p.p, h, c: p.c }; };
const g = S.sched[3][2], styles = [0, 1].map(k => B.style(S.teams[g[k]], S.teams[g[k]].c1, !k)), bancs = [0, 1].map(k => Array.from({ length: 13 }, (_, i) => 1000 * k + i)), creer = o => G.creer({ styles, bancs, num: () => 7, ...o });
const M = E.mk(S, { h: g[0], a: g[1] }); M.dg = g[0]; while (!M.over) { M.step(); if (M.attente) M.decider(false); }
const films = M.films.filter(f => f.type !== 'bagarre');

test('la salle : personne sur la glace ni sur les bancs, et moins de monde quand l’assistance baisse', () => {
  const pleine = creer({ part: 1 }).gens, vide = creer({ part: .5 }).gens;
  for (const p of pleine) { assert.ok(Math.abs(p.x) > 101 || Math.abs(p.y) > 43.5 || Math.hypot(Math.abs(p.x) - 74, Math.abs(p.y) - 16.5) > 28, `assis sur la glace ${p.x} ${p.y}`); assert.ok(!(p.y < -44 && p.y > -57 && Math.abs(p.x) > 3.5 && Math.abs(p.x) < 46.5), 'assis au banc'); }
  const r = vide.length / pleine.length; assert.ok(r > .4 && r < .6, `${r}`); assert.equal(creer({ part: 1, dehors: {} }).gens.length, 0);
});
test('huit joueurs par banc, le local à droite, et le même décor à chaque fois', () => {
  const t = creer({}); assert.deepEqual(t.bancs.map(b => b.length), [8, 8]); assert.ok(t.bancs[0].every(p => p.o.x > 0) && t.bancs[1].every(p => p.o.x < 0)); assert.deepEqual(t.gens, creer({}).gens);
});
test('le changement de trio finit au banc sans toucher à personne', () => {
  let n = 0; for (const f of films) { const sc = A.scenario(f, qui), z = A.scene(sc), t = creer({}); t.changement(z); const l = t.bancs.flat().filter(p => p.r0); n += l.length;
    while (z.T < 1.9) { A.pas(z, 1 / 120); t.avancer(z, f, 1 / 120); for (const p of l) if (!p.o.banc) for (const q of Object.values(z.P)) assert.ok(Math.hypot(q.x * sc.dir - p.o.x, q.y * sc.dir - p.o.y) > 5.5, `${f.type} : contact`); }
    assert.ok(t.bancs.flat().every(p => p.o.banc && p.o.y < -47)); }
  assert.ok(n > 10);
});
test('la foule lève les bras pour le local, pas pour le visiteur, et seul le banc qui marque fête', () => {
  for (const k of [0, 1]) { const x = films.find(q => q.type !== 'mise' && q.k === k && !q.g.includes(null)), F = x ? { ...x, but: true } : null; if (!F) continue;
    const sc = A.scenario(F, qui), z = A.scene(sc), t = creer({}); while (!z.fin && !(z.but && z.T > z.but.t + 1.2)) { A.pas(z, 1 / 120); t.avancer(z, F, 1 / 120); }
    assert.ok(z.but); assert.ok(k ? t.humeur.bras < .05 && t.humeur.decu > .8 : t.humeur.bras > .9 && t.humeur.decu < .05); assert.ok(t.bancs[k].every(p => p.o.fete > .8)); assert.ok(t.bancs[1 - k].every(p => p.o.fete < .05)); }
});
test('le gardien fait le bon arrêt : la rondelle le touche au bon endroit et reste dans sa mitaine', () => {
  const vus = new Set(); let n = 0; for (let x = 4; x < 18; x++) { const g = S.sched[x][x % 8], M = E.mk(S, { h: g[0], a: g[1] }); M.dg = g[0]; while (!M.over) { M.step(); if (M.attente) M.decider(false); }
    for (const f of M.films) { if (['mise', 'bagarre'].includes(f.type) || f.but || f.g.includes(null)) continue; const sc = A.scenario(f, qui), z = A.scene(sc), a = sc.arrets.at(-1), G = z.P[sc.gB]; vus.add(a.genre); n++;
      while (!z.arret && !z.fin) A.pas(z, 1 / 120); const d = Math.hypot(G.x - z.puck.x, G.y - z.puck.y); assert.ok(d < 13, `${a.genre} à ${d.toFixed(1)} pi`); if (sc.libre === null) assert.ok(['mitaine', 'couvre'].includes(a.genre)); else assert.ok(!['mitaine', 'couvre'].includes(a.genre));
      if (a.genre === 'mitaine') { const x0 = G.x, y0 = G.y; for (let k = 0; k < 90; k++) A.pas(z, 1 / 120); assert.ok(Math.hypot(G.x - x0, G.y - y0) < 3.5, 'il glisse après l’arrêt'); assert.ok(Math.hypot(G.x - z.puck.x, G.y - z.puck.y) < 9); assert.ok(G.o.mit > .3); } } }
  assert.ok(n > 30 && vus.size >= 6, [...vus].join());
});
