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

test('l’avantage numérique reste dans des chiffres réels, même pour un club dominant', () => {
  const S = E.newLeague(0); S.sim = true;
  let b = 0, n = 0; const tirs = S.teams.map(() => []);
  while (S.r < 24) for (const m of E.finishDay(S)) { for (const x of m.pp) { b += x[0]; n += x[1]; } [m.h, m.a].forEach((t, k) => tirs[t].push(somme(m.sog[k], x => x || 0))); }
  // Les clubs se tiennent aussi dans les tirs : le meilleur ne tire pas deux fois plus que le pire
  const parMatch = tirs.map(l => somme(l, x => x) / l.length), moy = somme(parMatch, x => x) / 32, ecart = Math.sqrt(somme(parMatch, x => (x - moy) ** 2) / 32);
  assert.ok(moy > 27 && moy < 31, `tirs ${moy}`); assert.ok(ecart < 3.3, `écart de tirs ${ecart}`);
  assert.ok(b / n > .17 && b / n < .25, `moyenne de la ligue : ${(100 * b / n).toFixed(1)} %`);
  // Même écart de force : il pèse moins à 5 contre 4 qu'à 5 contre 5
  const m = new E.Match(S, 0, 1, false), u = [0, 1].map(t => E.roster(S, t).filter(p => p.p !== 'G').slice(0, 5).map(p => p.i)), rt = o => [{ o, d: 0, x: 0 }, { o: 0, d: 0, x: 0 }];
  const gain = k => m.facteurs(0, u, k, rt(4)).r / m.facteurs(0, u, k, rt(0)).r;
  assert.ok(gain([5, 5]) > 1.05); assert.ok(gain([5, 4]) > 1 && gain([5, 4]) < 1 + (gain([5, 5]) - 1) * .4);
});
