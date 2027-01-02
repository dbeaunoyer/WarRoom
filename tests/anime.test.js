const { test } = require('node:test'), assert = require('node:assert/strict');
const E = require('../src/engine.js'), A = require('../src/anime.js'), S = require('../src/contracts.js').assurer(E.newLeague(0));
const ga = g => ({ h: g[0], a: g[1] }), qui = i => { const p = S.P[i], h = {}; for (const k of p.p === 'G' ? ['lat', 'end'] : ['vit', 'acc', 'agi', 'equ', 'end', 'for', 'ech', 'con']) h[k] = E.hab(p, k); return { l: p.l, d: p.p === 'D', p: p.p, h, c: p.c }; };
const jouer = (dg, n) => { const l = []; for (let x = 0; x < n; x++) { const M = E.mk(S, ga(S.sched[x % 60][x % 8])); M.dg = dg; let c = 0; while (!M.over && c++ < 900) { M.step(); if (M.attente) M.decider(false); } l.push(M); } return l; };
const matchs = jouer(0, 70), films = matchs.flatMap(M => M.films || []);

test('chaque but filmé finit dans le filet, du bon endroit, sans hors-jeu ni saut', () => {
  const vus = {}, ecarts = [];
  for (const f of films.filter(f => !['bagarre', 'mise'].includes(f.type))) {
    const sc = A.scenario(f, qui), z = A.scene(sc), dir = f.k ? -1 : 1; let tir = null, av = null;
    vus[f.type] = (vus[f.type] || 0) + 1;
    assert.ok(sc.ts > 2 && sc.duree < 8, `${f.type} dure ${sc.duree}`); assert.ok(!/undefined|null/.test(JSON.stringify(sc.d)), 'texte incomplet'); assert.ok(sc.d.length >= 1);
    while (!z.fin && z.T < 9) {
      A.pas(z, 1 / 120);
      for (const p of Object.values(z.P)) assert.ok(Number.isFinite(p.x + p.y) && Math.hypot(p.vx, p.vy) < 37, `${f.type} : vitesse`);
      if (av) assert.ok(Math.hypot(z.puck.x - av.x, z.puck.y - av.y) < 5, `${f.type} : la rondelle saute`); av = { ...z.puck };
      if (sc.entree && !z.entre) for (const i of sc.A) if (i !== z.porteur) assert.ok(z.P[i].x < 27, `${f.type} : hors-jeu à ${z.P[i].x.toFixed(1)}`);
      if (tir === null && z.T >= sc.ts) tir = Math.hypot(z.P[f.sh].x - sc.place.x, z.P[f.sh].y - sc.place.y);
    }
    // La place montrée : celle du match, reculée un peu si elle est collée au filet ; une déviation se fait devant le filet
    const e = Math.hypot(sc.place.x - f.x * dir, sc.place.y - f.y * dir); if (f.type === 'deviation') assert.ok(sc.place.x > 65 && Math.abs(sc.place.y) < 12); else assert.ok(e < 1 || Math.hypot(89 - sc.place.x, sc.place.y) < 19.1, `place à ${e.toFixed(1)} pi`);
    ecarts.push(tir); assert.equal(!!z.but, f.but); if (!f.but) assert.ok(z.arret);
  }
  ecarts.sort((a, b) => a - b); assert.ok(ecarts[Math.floor(ecarts.length * .9)] < 9, `tir trop loin de sa vraie place : ${ecarts[Math.floor(ecarts.length * .9)].toFixed(1)}`);
  for (const t of ['echappee', 'surnombre', 'revirement', 'retour', 'deviation', 'enclave', 'cercle', 'pointe']) assert.ok(vus[t], `jamais vu : ${t}`);
});
test('le compte des joueurs est celui du match, plus les trois officiels, et le même jeu se raconte pareil', () => {
  for (const f of films) { const sc = A.scenario(f, qui), n = Object.keys(A.scene(sc).P).length - 3; assert.equal(n, f.u[0].length + f.u[1].length + f.g.filter(g => g !== null).length); assert.deepEqual(A.scenario(f, qui), sc); }
});
test('rien n’est filmé quand personne ne regarde', () => assert.ok(jouer(undefined, 3).every(M => !M.films?.length)));
test('bagarre : cinq minutes au cachot pour les deux, sans changer le compte ; mêlées rares et complètes', () => {
  let duel = 0, melees = 0;
  const M0 = jouer(null, 0); assert.equal(M0.length, 0);
  for (let x = 0; x < 40; x++) {
    const M = E.mk(S, ga(S.sched[x][x % 8])); for (let c = 0; c < 8; c++) M.step();
    if (M.over || M.sd.some(s => s.pen.length)) continue; const u = M.on, p = M.pens.length;
    if (x % 2) { M.melee(u, 0); if (M.pens.length > p) { melees++; assert.ok(M.pens.length - p >= 2); for (const [k, , , i, why] of M.pens.slice(p)) assert.ok(M.sd[k].pen.some(q => q.i === i) || M.sd[k].sit[i] || M.sd[k].hurt.has(i), why); } }
    else if (M.jeter(u, '')) { duel++; const [a, b] = M.combats.at(-1); for (const [k, i] of [[0, a], [1, b]]) { assert.ok(M.sd[k].sit[i].cachot && M.sd[k].sit[i].left >= 300); assert.ok(!M.ice(M.sd[k], 5, 5).includes(i)); } }
  }
  assert.ok(duel > 0 && melees > 5);
});
