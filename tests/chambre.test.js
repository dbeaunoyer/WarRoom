const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const D = require('../src/draft.js');
const V = require('../src/room.js');
const K = require('../src/coachs.js');
const X = require('../src/chambre.js');

// Une saison inventée : v = victoire ou défaite, tirs pour et contre
const ligue = (suite, pour = 30, contre = 30) => {
  const S = K.assurer(V.assurer(D.assurer(C.assurer(E.newLeague(5))))); S.gid = 'chambre'; S.d = 60; S.r = suite.length;
  S.res = [...suite].map(c => [{ h: S.me, a: 9, s: c === 'V' ? [4, 2] : [1, 3], x: '', sog: [[pour], [contre]] }]);
  E.roster(S, S.me).forEach(p => p.moral = 65);
  return S;
};
const moyenne = (suite, genre, pour, contre, prep) => { let t = 0; for (let k = 0; k < 12; k++) { const S = ligue(suite, pour, contre); prep?.(S); t += X.parler(S, genre).moyen; } return t / 12; };

test('le même message porte ou se retourne selon ce que l’équipe vit', () => {
  assert.strictEqual(X.portrait(ligue('VVDDDD', 25, 35)).jeu, 'effort');
  assert.strictEqual(X.portrait(ligue('VVDDDD', 38, 25)).jeu, 'malchance');
  assert.strictEqual(X.portrait(ligue('DVDDDDD')).jeu, 'crise');
  assert.strictEqual(X.portrait(ligue('VVVVV', 32, 28)).jeu, 'lancee');
  assert.ok(moyenne('VVDDDD', 'fouet', 25, 35) > 1, 'fouetter quand l’effort manque');
  assert.ok(moyenne('VVDDDD', 'fouet', 38, 25) < -2, 'fouetter une équipe malchanceuse');
  assert.ok(moyenne('VVVVV', 'fleurs', 32, 28) > 3); assert.ok(moyenne('VVDDDD', 'fleurs', 25, 35) < 0);
  assert.ok(moyenne('VVDDDD', 'calme', 38, 25) > 1);
  assert.ok(moyenne('DVDDDDD', 'poste') > 3); assert.ok(moyenne('VVVVV', 'poste', 32, 28) < 0);
});

test('une visite aux trois semaines, et des phrases complètes', () => {
  const S = ligue('VDVDDD', 24, 33); assert.ok(X.possible(S)); assert.ok(X.alerte(S));
  const c = X.conseil(S); assert.deepStrictEqual(c, X.conseil(S), 'le conseil ne change pas à la réouverture');
  const r = X.parler(S, 'fouet'); assert.ok(r.ok); assert.ok(r.reactions.length && r.reactions.length <= 4);
  for (const t of [c.texte, r.scene, ...r.reactions.map(x => x.dit)]) assert.ok(t && !/undefined|NaN|null/.test(t), t);
  assert.strictEqual(X.parler(S, 'calme').ok, false); assert.strictEqual(X.alerte(S), null);
  S.d += X.PAUSE; assert.ok(X.possible(S));
  assert.strictEqual(X.parler(S, 'inconnu').ok, false);
});

test('une chicane se règle ou s’envenime quand on lave le linge sale', () => {
  let regle = 0, pire = 0;
  for (let k = 0; k < 40; k++) {
    const S = ligue('VDVDDD'), [a, b] = E.roster(S, S.me).filter(p => p.p !== 'G'); E.brouiller(S, a.i, b.i, 60);
    const r = X.parler(S, 'linge'), reste = X.portrait(S).chicanes.length; assert.ok(r.change[0][0].includes(a.l)); reste ? pire++ : regle++;
  }
  assert.ok(regle > 8 && pire > 3, `${regle} réglées, ${pire} envenimées`);
});

test('mettre son poste en jeu : le proprio tient les comptes', () => {
  for (const [suite, gagne] of [[[1, 1, 0, 1], true], [[0, 0, 0], false]]) {
    const S = ligue('DVDDDDD'); S.confiance = 60; X.parler(S, 'poste'); assert.strictEqual(S.confiance, 54);
    for (const v of suite) { S.d += 2; X.apres(S, !!v); }
    assert.strictEqual(S.confiance, gagne ? 66 : 48); assert.ok(!S.chambre.pari);
  }
});

test('l’effet s’use après quelques matchs', () => {
  const S = ligue('VVVVV', 32, 28), avant = X.portrait(S).moral; X.parler(S, 'fleurs'); const haut = X.portrait(S).moral;
  for (let k = 0; k < 5; k++) { S.d += 2; X.apres(S, true); }
  const bas = X.portrait(S).moral; assert.ok(haut > avant && bas < haut && bas >= avant, `${avant} ${haut} ${bas}`); assert.ok(!S.chambre.eff);
});
