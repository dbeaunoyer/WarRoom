const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs');
const E = require('../src/engine.js'), B = require('../src/bonshommes.js'), A = require('../src/anime.js'), S = require('../src/contracts.js').assurer(E.newLeague(0));
test('chaque club a son chandail : 32 motifs différents, aux couleurs du club, et les deux équipes se distinguent', () => {
  assert.equal(B.MOTIFS.length, 32); assert.equal(new Set(B.MOTIFS.map(m => m.slice(0, 3).join())).size, 32);
  for (const t of S.teams) { const a = B.style(t, t.c1, true), b = B.style(t, t.c1, false); assert.equal(a.b, t.c1); assert.equal(b.b, '#ffffff'); assert.notEqual(a.num, a.b); assert.notEqual(b.num, b.b); for (const s of [a, b]) for (const k of ['b', 'x', 'y', 'culotte', 'gants', 'casque', 'bord', 'num']) assert.match(s[k], /^#[0-9a-f]{6}$/i, `${t.nick} ${k}`); }
});
test('l’arrêt dit si la rondelle reste libre, sans changer le match', () => {
  const g = S.sched[0][0], jouer = dg => { const r = Math.random; let a = 5; Math.random = () => (a = a * 16807 % 2147483647) / 2147483647; try { const M = E.mk(S, { h: g[0], a: g[1] }); M.dg = dg; while (!M.over) { M.step(); if (M.attente) M.decider(false); } return M; } finally { Math.random = r; } };
  const M = jouer(g[0]); for (const f of M.films) assert.ok(f.libre === undefined || !f.but && (f.libre === 0 || f.libre === 1));
  const f = { ...M.films.find(f => f.type !== 'bagarre' && !f.g.includes(null)), but: false, libre: 1 }, sc = A.scenario(f, i => ({ l: S.P[i].l, d: S.P[i].p === 'D' })), z = A.scene(sc); while (!z.fin) A.pas(z, 1 / 120); assert.ok(z.libre && Math.abs(z.puck.x) < 100 && Math.abs(z.puck.y) < 43);
});
test('le klaxon se prépare au toucher, sonne quand la rondelle entre, et une seule fois', () => {
  const u = fs.readFileSync(`${__dirname}/../src/ui.js`, 'utf8'); assert.match(u, /pointerup[^\n]*preparerSon/); assert.match(u, /but: \(\) => \{ if \(f\.but && f\.k === my\)/); assert.match(u, /pourMoi && klaxonSonne !== n/);
});
test('une séquence se raconte pareil sur tous les appareils : aucun tri ne tire au hasard, et la mise en échec attend la passe', () => {
  const src = fs.readFileSync(`${__dirname}/../src/anime.js`, 'utf8'); for (const m of src.matchAll(/\.sort\(([^;]{0,160})/g)) assert.doesNotMatch(m[1].split('))')[0], /\bj\(|\bR\(|random/, m[0]);
  const qui = i => { const p = S.P[i], h = {}; for (const k of p.p === 'G' ? ['lat', 'end'] : ['vit', 'acc', 'agi', 'equ', 'end', 'for', 'ech', 'con']) h[k] = E.hab(p, k); return { l: p.l, d: p.p === 'D', h, c: p.c }; };
  let n = 0; for (let x = 0; x < 20 && n < 6; x++) { const g = S.sched[x][x % 8], M = E.mk(S, { h: g[0], a: g[1] }); M.dg = g[0]; while (!M.over) { M.step(); if (M.attente) M.decider(false); }
    for (const f of M.films) { if (f.type === 'bagarre' || f.g.includes(null)) continue; const sc = A.scenario(f, qui); if (!sc.echec) continue; const z = A.scene(sc); while (!z.fin && !z.frappe) A.pas(z, 1 / 120); if (z.frappe) { n++; assert.ok(z.frappeT > sc.echec.t); } } }
  assert.ok(n > 0);
});
