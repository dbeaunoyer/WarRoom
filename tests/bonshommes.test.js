const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs');
const E = require('../src/engine.js'), B = require('../src/bonshommes.js'), A = require('../src/anime.js'), S = require('../src/contracts.js').assurer(E.newLeague(0));
test('chaque club a son chandail : 32 motifs différents, aux couleurs du club, et les deux équipes se distinguent', () => {
  assert.equal(B.MOTIFS.length, 32); assert.equal(new Set(B.MOTIFS.map(m => m.slice(0, 3).join())).size, 32);
  for (const t of S.teams) { const a = B.style(t, t.c1, true), b = B.style(t, t.c1, false); assert.equal(a.b, t.c1); assert.equal(b.b, '#ffffff'); assert.notEqual(a.num, a.b); assert.notEqual(b.num, b.b); for (const s of [a, b]) for (const k of ['b', 'x', 'y', 'culotte', 'gants', 'casque', 'bord', 'num']) assert.match(s[k], /^#[0-9a-f]{6}$/i, `${t.nick} ${k}`); }
});
test('l’arrêt dit si la rondelle reste libre, sans changer le match', () => {
  const g = S.sched[0][0], jouer = dg => { const r = Math.random; let a = 5; Math.random = () => (a = a * 16807 % 2147483647) / 2147483647; try { const M = E.mk(S, { h: g[0], a: g[1] }); M.dg = dg; while (!M.over) { M.step(); if (M.attente) M.decider(false); } return M; } finally { Math.random = r; } };
  const M = jouer(g[0]); for (const f of M.films) assert.ok(f.libre === undefined || !f.but && (f.libre === 0 || f.libre === 1));
  const f = { ...M.films.find(f => !['bagarre', 'mise'].includes(f.type) && !f.g.includes(null)), but: false, libre: 1 }, sc = A.scenario(f, i => ({ l: S.P[i].l, d: S.P[i].p === 'D' })), z = A.scene(sc); while (!z.fin) A.pas(z, 1 / 120); assert.ok(z.libre && Math.abs(z.puck.x) < 100 && Math.abs(z.puck.y) < 43);
});
test('le klaxon se prépare au toucher, sonne quand la rondelle entre, et une seule fois', () => {
  const u = fs.readFileSync(`${__dirname}/../src/ui.js`, 'utf8'); assert.match(u, /pointerup[^\n]*preparerSon/); assert.match(u, /but: \(\) => \{ bandeau62\([^;]*; if \(f\.but && f\.k === 0\)[^\n]{0,260}klaxon\(\)/); assert.match(u, /chezLui = k === 0; if \(chezLui && klaxonSonne !== n/);
});
test('une séquence se raconte pareil sur tous les appareils : aucun tri ne tire au hasard, et la mise en échec attend la passe', () => {
  const src = fs.readFileSync(`${__dirname}/../src/anime.js`, 'utf8'); for (const m of src.matchAll(/\.sort\(([^;]{0,160})/g)) assert.doesNotMatch(m[1].split('))')[0], /\bj\(|\bR\(|random/, m[0]);
  const qui = i => { const p = S.P[i], h = {}; for (const k of p.p === 'G' ? ['lat', 'end'] : ['vit', 'acc', 'agi', 'equ', 'end', 'for', 'ech', 'con']) h[k] = E.hab(p, k); return { l: p.l, d: p.p === 'D', p: p.p, h, c: p.c }; };
  let n = 0; for (let x = 0; x < 20 && n < 6; x++) { const g = S.sched[x][x % 8], M = E.mk(S, { h: g[0], a: g[1] }); M.dg = g[0]; while (!M.over) { M.step(); if (M.attente) M.decider(false); }
    for (const f of M.films) { if (['bagarre', 'mise'].includes(f.type) || f.g.includes(null)) continue; const sc = A.scenario(f, qui); if (!sc.echec) continue; const z = A.scene(sc); while (!z.fin && !z.frappe) A.pas(z, 1 / 120); if (z.frappe) { n++; assert.ok(z.frappeT > sc.echec.t); } } }
  assert.ok(n > 0);
});
test('le tir : la palette touche la rondelle au bon moment, et un but passe à côté du gardien', () => {
  const qui = i => { const p = S.P[i], h = {}; for (const k of p.p === 'G' ? ['lat', 'end'] : ['vit', 'acc', 'agi', 'equ', 'end', 'for', 'ech', 'con']) h[k] = E.hab(p, k); return { l: p.l, d: p.p === 'D', p: p.p, h, c: p.c }; };
  const ecart = [], passe = [], genres = new Set(); for (let x = 20; x < 32; x++) { const g = S.sched[x][x % 8], M = E.mk(S, { h: g[0], a: g[1] }); M.dg = g[0]; while (!M.over) { M.step(); if (M.attente) M.decider(false); }
    for (const f of M.films) { if (['bagarre', 'mise'].includes(f.type) || f.g.includes(null)) continue; const sc = A.scenario(f, qui), z = A.scene(sc); let d = 0, m = 99; for (const q of sc.tirs) genres.add(q.genre);
      while (!z.fin && !z.but) { A.pas(z, 1 / 120); const o = z.P[sc.S].o, G = z.P[sc.gB].o; if (z.T < sc.ts) d = Math.hypot(o.bout.x - z.puck.x, o.bout.y - z.puck.y); else m = Math.min(m, Math.hypot(G.x - z.puck.x, G.y - z.puck.y)); } ecart.push(d); if (f.but) passe.push(m); } }
  const p = (l, q) => l.sort((a, b) => a - b)[Math.floor(l.length * q)]; assert.ok(p(ecart, .9) < 2, `palette à ${p(ecart, .9).toFixed(1)} pi`); assert.ok(p(passe, .1) > 3, `but à ${p(passe, .1).toFixed(1)} pi du gardien`); assert.ok(genres.size >= 4);
});
test('pas de tapon : chacun garde son poste, et les trois officiels suivent le jeu', () => {
  const qui = i => { const p = S.P[i], h = {}; for (const k of p.p === 'G' ? ['lat', 'end'] : ['vit', 'acc', 'agi', 'equ', 'end', 'for', 'ech', 'con']) h[k] = E.hab(p, k); return { l: p.l, d: p.p === 'D', p: p.p, h, c: p.c }; };
  let n = 0, t4 = 0, t5 = 0, gel = 0; for (let x = 40; x < 50; x++) { const g = S.sched[x][x % 8], M = E.mk(S, { h: g[0], a: g[1] }); M.dg = g[0]; while (!M.over) { M.step(); if (M.attente) M.decider(false); }
    for (const f of M.films) { const sc = A.scenario(f, qui), z = A.scene(sc); assert.equal(Object.values(z.P).filter(p => p.r === 'juge').length, 3); if (f.type === 'bagarre') { while (z.T < 4.6) A.pas(z, 1 / 120); for (const i of [0, 1]) { const j = z.P[`j${i}`]; assert.ok(Math.min(...sc.duels.map(q => Math.hypot(q.x - j.x, q.y - j.y)), sc.mele.length ? Math.hypot(sc.centre.x - j.x, sc.centre.y - j.y) : 99) < 20, 'juge de lignes loin de la bagarre'); } continue; }
      let k = 0; while (!z.fin && !z.but) { A.pas(z, 1 / 120); if (k++ % 12) continue; const l = Object.values(z.P).filter(p => p.r !== 'g' && p.r !== 'juge'), m = Math.max(...l.map(a => l.filter(b => Math.hypot(a.x - b.x, a.y - b.y) < 14).length)); n++; t4 += m >= 4; t5 += m >= 5; }
      if (z.arret && sc.libre === null) { gel++; assert.ok(z.P.j0.x > 42 && z.P.j1.x > 25, `${z.P.j0.x} ${z.P.j1.x} juges de lignes absents à l’arrêt du jeu`); } } }
  assert.ok(gel > 2); assert.ok(t4 / n < .16, `4 joueurs ensemble ${(t4 / n * 100).toFixed(1)} %`); assert.ok(t5 / n < .03, `5 joueurs ensemble ${(t5 / n * 100).toFixed(1)} %`);
});
test('dessiner tous les films : jamais le numéro d’un officiel, jamais d’erreur', () => {
  const qui = i => { const p = S.P[i], h = {}; for (const k of p.p === 'G' ? ['lat', 'end'] : ['vit', 'acc', 'agi', 'equ', 'end', 'for', 'ech', 'con']) h[k] = E.hab(p, k); return { l: p.l, d: p.p === 'D', p: p.p, h, c: p.c }; };
  const ctx = new Proxy({}, { get: (o, k) => k in o ? o[k] : k.startsWith('create') ? () => ({ addColorStop() {} }) : () => {}, set: (o, k, v) => (o[k] = v, true) }), toile = () => ({ clientWidth: 360, width: 0, height: 0, style: {}, getContext: () => ctx });
  const av = [global.document, global.requestAnimationFrame, global.cancelAnimationFrame, global.devicePixelRatio]; let cb = null, n = 0, bag = 0; global.document = { createElement: toile }; global.requestAnimationFrame = f => { cb = f; return 1; }; global.cancelAnimationFrame = () => {}; global.devicePixelRatio = 2;
  try { for (let x = 50; x < 58; x++) { const g = S.sched[x][x % 8], M = E.mk(S, { h: g[0], a: g[1] }); M.dg = g[0]; while (!M.over) { M.step(); if (M.attente) M.decider(false); }
    for (const f of M.films) { let fin = false; cb = null; A.jouer(f, qui, { toile: toile(), clubs: M.sd.map(s => S.teams[s.t]), couleurs: ['#123456', '#654321'], num: i => S.P[i].n ?? '', dit() {}, fin() { fin = true; } }); for (let t = 1000; !fin && t < 16000; t += 50) { const c = cb; c(t); } assert.ok(fin); n++; bag += f.type === 'bagarre'; } } }
  finally { [global.document, global.requestAnimationFrame, global.cancelAnimationFrame, global.devicePixelRatio] = av; }
  assert.ok(n > 30 && bag > 0, `${n} films, ${bag} bagarres`);
});
