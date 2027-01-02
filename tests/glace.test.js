const { test } = require('node:test'), assert = require('node:assert/strict');
const G = require('../src/glace.js'), E = require('../src/engine.js'), A = require('../src/anime.js'), S = require('../src/contracts.js').assurer(E.newLeague(0));

test('la glace s’use pendant la période et repart neuve à la suivante', () => {
  const t = [0, 300, 600, 900, 1200].map(t => G.creer({ t, per: 1 }));
  for (let i = 1; i < t.length; i++) { assert.ok(t[i].coupes.length > t[i - 1].coupes.length); assert.ok(t[i].neige.length > t[i - 1].neige.length); }
  assert.equal(t[0].neige.length, 0); assert.equal(G.creer({ t: 0, per: 2 }).coupes.length, t[0].coupes.length);
  assert.deepEqual(t[3].coupes.slice(0, t[1].coupes.length), t[1].coupes); assert.deepEqual(t[3].neige.slice(0, t[1].neige.length), t[1].neige);
  assert.notDeepEqual(G.creer({ t: 600, per: 2 }).coupes[0], t[2].coupes[0]); assert.deepEqual(G.creer({ t: 600, per: 1 }).coupes, t[2].coupes);
});
test('les marques restent sur la glace, même sans heure connue', () => {
  for (const o of [{ t: 1200, per: 3 }, {}, { t: 5000, per: 4, dehors: {} }]) { const g = G.creer(o); assert.ok(g.usure >= 0 && g.usure <= 1); for (const m of [...g.coupes, ...g.neige]) assert.ok(G.dedans(m.x, m.y), `${m.x} ${m.y}`); }
});
test('chaque action connaît son heure, et le dessin se fait sans valeur perdue', () => {
  const m = S.sched[3][2], M = E.mk(S, { h: m[0], a: m[1] }); M.dg = m[0]; while (!M.over) { M.step(); if (M.attente) M.decider(false); }
  assert.ok(M.films.length > 5); for (const f of M.films) assert.ok(Number.isFinite(f.t) && f.per >= 1, f.type);
  let n = 0; const g = new Proxy({}, { get: (c, k) => k in c ? c[k] : (...a) => { n++; for (const x of a) if (typeof x === 'number') assert.ok(Number.isFinite(x), String(k)); return { addColorStop() {} }; }, set: (c, k, v) => { c[k] = v; return true; } });
  const f = M.films.find(q => !['mise', 'bagarre'].includes(q.type) && !q.g.includes(null)), z = A.scene(A.scenario(f, i => ({ l: S.P[i].l, d: S.P[i].p === 'D', p: S.P[i].p, h: {}, c: 100 }))), t = G.creer(f); t.decor(g); const avant = n;
  for (let k = 0; k < 360; k++) { A.pas(z, 1 / 120); for (const p of Object.values(z.P)) Object.assign(p.o ||= {}, { gx: p.x, gy: p.y }); if (k % 4 === 3) t.suivre(g, z, 1, 1 / 30); }
  assert.ok(n > avant + 100);
});
