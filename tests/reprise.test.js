const { test } = require('node:test'), assert = require('node:assert/strict');
const E = require('../src/engine.js'), A = require('../src/anime.js'), S = require('../src/contracts.js').assurer(E.newLeague(0));
const qui = i => { const p = S.P[i], h = {}; for (const k of p.p === 'G' ? ['lat', 'end'] : ['vit', 'acc', 'agi', 'equ', 'end', 'for', 'ech', 'con']) h[k] = E.hab(p, k); return { l: p.l, d: p.p === 'D', p: p.p, h, c: p.c }; };
const films = []; for (let x = 10; x < 34; x++) { const g = S.sched[x][x % 8], M = E.mk(S, { h: g[0], a: g[1] }); M.dg = g[0]; while (!M.over) { M.step(); if (M.attente) M.decider(false); } M.films.forEach(f => { f.M = M; }); films.push(...M.films); }
const mises = films.filter(f => f.type === 'mise'), buts = films.filter(f => f.but);

test('une mise au jeu ouvre chaque période, et celle d’après une punition est chez le club puni', () => {
  for (const M of new Set(films.map(f => f.M))) for (let p = 1; p <= 3; p++) assert.equal(M.films.filter(f => f.type === 'mise' && f.per === p && !f.t).length, 1);
  const ap = mises.filter(f => f.t); assert.ok(ap.length > 20); for (const f of ap) assert.ok(f.M.pens.some(q => (q[0] ? 69 : -69) === f.x && q[1] === f.per));
  for (const f of mises) f.c.forEach((c, k) => assert.ok(f.u[k].includes(c)));
});
test('la mise au jeu : centres face à face, la rondelle tombe entre eux et va au défenseur du club qui gagne', () => {
  for (const f of mises) {
    const sc = A.scenario(f, qui), z = A.scene(sc), [ca, cb] = [f.c[f.k], f.c[1 - f.k]], m = sc.mise; let chute = 0, proche = 99, av = null;
    while (!z.fin) { A.pas(z, 1 / 120); const l = Object.values(z.P);
      for (const p of l) assert.ok(Number.isFinite(p.x + p.y));
      if (av) assert.ok(Math.hypot(z.puck.x - av.x, z.puck.y - av.y) < 5, 'la rondelle saute'); av = { ...z.puck };
      if (z.T > 1.85 && !chute) { chute = 1; assert.ok(z.P[ca].x < m.x && z.P[cb].x > m.x, 'chacun de son côté'); for (const i of [ca, cb]) assert.ok(Math.hypot(z.P[i].x - m.x, z.P[i].y - m.y) < 9, `centre à ${Math.hypot(z.P[i].x - m.x, z.P[i].y - m.y).toFixed(1)} pi`); for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) proche = Math.min(proche, Math.hypot(l[i].x - l[j].x, l[i].y - l[j].y)); } }
    assert.ok(proche > 7.5, `deux joueurs à ${proche.toFixed(1)} pi`); assert.ok(sc.A.includes(z.porteur)); assert.ok(Math.hypot(z.puck.x - z.P[z.porteur].x, z.puck.y - z.P[z.porteur].y) < 9); assert.ok(!/undefined|null|NaN/.test(JSON.stringify(sc.d)));
  }
});
test('la reprise rejoue exactement le même but', () => {
  for (const f of buts.slice(0, 25)) { const sc = A.scenario(f, qui), l = [0, 1].map(() => { const z = A.scene(sc); while (!z.but && z.T < 9) A.pas(z, 1 / 120); return [z.T, z.puck.x, z.puck.y, ...Object.values(z.P).flatMap(p => [p.x, p.y, p.a])]; }); assert.deepEqual(l[0], l[1]); }
});
test('jouer un but : bandeau, volet, reprise au ralenti, puis la fin ; sans reprise demandée, rien de tout ça', () => {
  const ctx = new Proxy({}, { get: (o, k) => k in o ? o[k] : k.startsWith('create') ? () => ({ addColorStop() {} }) : () => {}, set: (o, k, v) => (o[k] = v, true) }), toile = () => ({ clientWidth: 360, width: 0, height: 0, style: {}, getContext: () => ctx });
  const noms = ['document', 'requestAnimationFrame', 'cancelAnimationFrame', 'devicePixelRatio'], av = noms.map(n => global[n]); let cb; Object.assign(global, { document: { createElement: toile }, requestAnimationFrame: f => { cb = f; return 1; }, cancelAnimationFrame() {}, devicePixelRatio: 2 });
  try { for (const f of buts.slice(0, 6)) for (const avec of [true, false]) { const j = [], t0 = []; let fin = 0, t = 1000; A.jouer(f, qui, { toile: toile(), clubs: [0, 1].map(k => S.teams[k]), couleurs: ['#123456', '#654321'], num: i => S.P[i].n ?? '', bandeau: true, dit() {}, but: () => { j.push('but'); t0.push(t); }, reprise: avec ? n => { j.push(n); t0.push(t); } : null, fin() { fin++; } }); for (; !fin && t < 26000; t += 1000 / 60) cb(t); assert.equal(fin, 1); assert.deepEqual(j, avec ? ['but', 1, 2] : ['but']); if (avec) { const d = (t - t0[2]) / 1000; assert.ok(d > 1.8 && d < 4.5, `reprise de ${d.toFixed(1)} s`); } } }
  finally { noms.forEach((n, i) => { global[n] = av[i]; }); }
});
