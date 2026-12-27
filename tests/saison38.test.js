// La fin de saison : contrats avant le 1er juillet, dépenses des clubs, sommets de la ligue, taille des sauvegardes
const test = require('node:test'), assert = require('node:assert/strict');
const E = require('../src/engine.js'), C = require('../src/contracts.js'), F = require('../src/farm.js');
const neuve = me => F.assurer(C.assurer(E.newLeague(me)));

test('un contrat qui finit se prolonge jusqu’au repêchage, et tient après le 30 juin', () => {
  for (const ph of ['season', 'playoffs', 'done', 'repechage']) {
    const S = neuve(0), p = E.roster(S, 0).filter(p => p.k.type === 'STD' && p.age < 30).sort((a, b) => E.ovr(b) - E.ovr(a))[0];
    p.k.an = 1; S.ph = ph;
    assert.ok(C.prolongeable(S, p), ph);
    const r = C.offrir(S, p.i, C.demande(S, p, 3) + 500, 3); assert.ok(r.ok, `${ph} : ${r.raison}`);
    assert.equal(p.k.prol.an, 3); assert.ok(!C.prolongeable(S, p));
  }
  const S = neuve(0), p = E.roster(S, 0)[0]; p.k.an = 1; S.ph = 'intersaison';
  assert.ok(!C.prolongeable(S, p), 'le marché est ouvert : c’est une nouvelle entente');
});

test('les clubs de l’ordinateur dépensent leur argent et respectent le plancher', () => {
  const S = neuve(3), pl = C.plafond(S.yr, S);
  const part = () => S.teams.filter(t => t.id !== 3).map(t => C.masse(S, t.id) / pl).sort((a, b) => a - b);
  let l = part(); assert.ok(l[0] >= C.plancher(S.yr, S) / pl, `au départ, ${l[0]}`); assert.ok(l.at(-1) <= 1);
  // Un club vidé de ses gros salaires remonte au-dessus du plancher pendant la saison
  for (const p of E.roster(S, 5)) if (p.k.sal > 3000) p.k.sal = 1000;
  assert.ok(C.masse(S, 5) < C.plancher(S.yr, S));
  C.magasiner(S);
  assert.ok(C.masse(S, 5) >= C.plancher(S.yr, S)); assert.ok(C.espace(S, 5) >= 0); assert.ok(E.roster(S, 5).length <= C.MAX_EFFECTIF);
  // Mon club, lui, ne dépense jamais tout seul
  const avant = C.masse(S, 3); C.completer(S, 3); C.magasiner(S); assert.equal(C.masse(S, 3), avant);
});

test('une éclosion ne fait pas une supervedette d’un joueur déjà très bon', () => {
  const S = neuve(0), bons = S.P.filter(p => p.t >= 0 && E.ovr(p) >= 85 && E.ovr(p) < 90); let gains = 0;
  for (const p of bons) { p.age = 26; p.pot = E.ovr(p); p.courbe = 'eclosion'; const avant = E.ovr(p); C.progresser(p); const g = E.ovr(p) - avant; gains += g; assert.ok(g <= 7, `+${g}`); }
  assert.ok(bons.length > 20 && gains / bons.length < 4, `moyenne ${gains / bons.length}`);
});

test('une vieille retraite ordinaire s’allège, pas celle d’un ancien du club', () => {
  const S = neuve(0); S.yr = 6;
  const [a, b, c] = E.roster(S, 4), ligne = t => ({ an: '2026-27', t, s: [70, 5, 9, ...Array(12).fill(0)], q: Array(15).fill(0) });
  for (const [p, fini, t] of [[a, 2, 4], [b, 2, 0], [c, 5, 4]]) { p.p = 'C'; p.t = -2; p.mj = 400; p.s = Array(15).fill(0); p.rt = { fini }; p.car = [ligne(t)]; }
  const T = E.compacter(S).P;
  assert.ok(T[a.i].g && !T[a.i].cz); assert.ok(!T[b.i].g && T[b.i].cz); assert.ok(!T[c.i].g);
  const R = E.ouvrir(JSON.stringify(E.compacter(S))); assert.equal(R.P[a.i].l, a.l); assert.equal(R.P[a.i].t, -2); assert.equal(R.P.length, S.P.length);
});
