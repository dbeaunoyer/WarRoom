// Les chiffres des clubs et les petits compteurs : ils doivent redonner exactement ce qui s'est passé sur la glace.
const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), Pause = require('../src/pause.js');
const somme = (l, f) => l.reduce((a, x) => a + f(x), 0);

test('les chiffres des clubs concordent avec le classement et les joueurs', () => {
  const S = E.newLeague(0); S.sim = true;
  for (let i = 0; i < 14; i++) E.finishDay(S);
  const l = Pause.clubs(S), T = E.table(S);
  for (const x of T) {
    const c = l[x.t];
    assert.strictEqual(c.pj, x.gp); assert.strictEqual(c.bp, x.gf); assert.strictEqual(c.bc, x.ga); assert.strictEqual(c.n, x.gp);
    assert.strictEqual(somme(c.dix, n => n), Math.min(10, x.gp));
    assert.ok(c.un.every((n, q) => n <= [x.w, x.l, x.o][q]), 'pas plus de matchs serrés que de matchs');
    assert.ok(c.pb.every((n, q) => n <= [x.w, x.l, x.o][q]));
    assert.strictEqual(c.pr[1], x.o); assert.ok(c.suite !== 0);
  }
  // Deux équipes par mise au jeu, une seule la gagne
  assert.strictEqual(somme(l, c => c.mj) * 2, somme(l, c => c.mjt));
  const sk = S.P.filter(p => p.p !== 'G');
  assert.strictEqual(somme(l, c => c.pun), somme(sk, p => p.s[4])); assert.strictEqual(somme(l, c => c.me), somme(sk, p => p.s[10]));
  // Chaque match a deux gardiens partants ; un but en prolongation reste un but
  assert.strictEqual(S.menuAn, S.yr);
  assert.strictEqual(somme(S.P, p => p.menu?.s?.[3] || 0), somme(T, x => x.gp));
  assert.ok(S.P.every(p => !p.menu?.s || p.p === 'G' || p.menu.s[1] <= p.s[1] && p.menu.s[2] <= p.s[2] && p.menu.s[0] * 3 <= p.s[1]));
  assert.strictEqual(somme(S.P, p => p.menu?.s?.[1] || 0), somme(S.res.flat(), b => b.x === 'P' ? 1 : 0));
});

test('une partie commencée avant ces compteurs garde ses chiffres sans rien inventer', () => {
  const S = E.newLeague(0); S.sim = true;
  for (let i = 0; i < 3; i++) E.finishDay(S);
  delete S.menuAn; for (const b of S.res.flat()) delete b.cl; for (const p of S.P) delete p.menu;
  assert.ok(Pause.clubs(S).every(c => c.pj && c.n === 0));
  E.finishDay(S);
  assert.ok(Pause.clubs(S).every(c => c.n === 1)); assert.strictEqual(S.menuAn, undefined);
});
