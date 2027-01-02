const { test } = require('node:test'), assert = require('node:assert/strict');
// Le moteur garde Math.random au chargement : on lui donne un hasard qu'on peut remettre au départ
let a = 1; Math.random = () => (a = a * 16807 % 2147483647) / 2147483647;
const E = require('../src/engine.js'), D = require('../src/direct.js'), { assurer } = require('../src/contracts.js'), Cachot = require('../src/cachot.js');
const ligue = assurer(E.newLeague(0)), copie = JSON.stringify(ligue);
const jouer = (graine, film) => {
  const S = JSON.parse(copie); a = graine * 7919;
  {
    const g = S.sched[graine % 9][1], M = E.mk(S, { h: g[0], a: g[1] }); M.dg = g[0]; const r = { vus: 0, coups: 0, mal: 0, dehors: 0, film: 0, travers: 0 };
    const qui = i => { const q = S.P[i], h = {}; for (const k of q.p === 'G' ? ['lat', 'end'] : ['vit', 'acc', 'agi', 'equ', 'end', 'for', 'ech', 'con']) h[k] = E.hab(q, k); return { l: q.l, d: q.p === 'D', p: q.p, h, c: q.c, n: q.n }; };
    for (let n = 0; !M.over && n < 400; n++) {
      if (M.attente) M.decider(false); if (!film) { M.step(); continue; }
      const L = D.lire(M); let cour = null; const z = D.creer({ qui, per: M.per, graine: graine + M.per, suivant: () => { const q = L.suivant(); if (q) { cour = q; r.coups += q.coups.length; } return q; }, finPeriode: () => !L.stop && !M.attente, permuter() {}, siffle() {} }); z.auBut = () => { r.vus++; };
      while (!z.fin && z.T < 400) {
        z.pas(z, 1 / 120); assert.ok(Number.isFinite(z.puck.x + z.puck.y), 'rondelle perdue'); const e = z.etat(); if (z.coupe || e.mode !== 'jeu') continue;
        const S0 = Object.values(z.P).filter(p => p.r === 'g' && p.id !== z.porteur && Math.hypot(p.x - z.puck.x, p.y - z.puck.y) < 2); if (S0.length && !z.arret) r.travers++;
        if (cour && e.eq.some((l, k) => l.length !== cour.u[k].length)) r.mal++;
        for (const p of Object.values(z.P)) if (Math.abs(p.x) > 71 && Math.abs(p.y) > 13.5 && Math.hypot(Math.abs(p.x) - 71, Math.abs(p.y) - 13.5) > 28) r.dehors++;
      }
      assert.ok(z.fin, 'période sans fin'); r.film += z.T;
    }
    return { r, M };
  }
};
for (const graine of [5, 12]) test(`le match en continu montre tout, sans rien changer au résultat (${graine})`, () => {
  const a = jouer(graine, true), b = jouer(graine, false), buts = M => M.goals.map(g => g.join());
  assert.ok(a.M.over); assert.ok(a.r.vus >= a.M.goals.length && a.r.vus <= a.M.goals.length + (a.M.revues || []).length + 1, a.r.vus + ' buts vus'); assert.equal(a.r.mal, 0); assert.equal(a.r.dehors, 0); assert.equal(a.r.travers, 0, 'la rondelle passe à travers un gardien'); assert.ok(a.r.film > 120 && a.r.film < 700, a.r.film);
  assert.deepEqual(buts(a.M), buts(b.M)); assert.deepEqual(a.M.sd.map(s => s.sh), b.M.sd.map(s => s.sh));
});
test('le plan du banc des punitions se dessine pour n’importe quel joueur', () => {
  for (const id of [0, 7, 300]) { const s = Cachot.plan({ id, s: require('../src/bonshommes.js').style(ligue.teams[0], '#123456', id % 2 === 0), logo: null, ab: 'MTL', fond: '#123456', decor: null, mot: 'TEST' }); assert.match(s, /^\s*<svg/); assert.doesNotMatch(s, /undefined|NaN/); }
});
