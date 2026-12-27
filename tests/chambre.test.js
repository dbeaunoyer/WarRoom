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
const moyenne = (suite, genre, pour, contre, prep) => { let t = 0; for (let k = 0; k < 30; k++) { const S = ligue(suite, pour, contre); prep?.(S); t += X.parler(S, genre).moyen; } return t / 30; };

test('le même message porte ou se retourne selon ce que l’équipe vit', () => {
  assert.strictEqual(X.portrait(ligue('VVDDDD', 25, 35)).jeu, 'effort');
  assert.strictEqual(X.portrait(ligue('VVDDDD', 38, 25)).jeu, 'malchance');
  assert.strictEqual(X.portrait(ligue('DVDDDDD')).jeu, 'crise');
  assert.strictEqual(X.portrait(ligue('VVVVV', 32, 28)).jeu, 'lancee');
  assert.ok(moyenne('VVDDDD', 'fouet', 25, 35) > .4, 'fouetter quand l’effort manque');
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

const T = require('../src/trade.js');
test('la chambre se souvient : promesse d’échange tenue ou oubliée', () => {
  const S = ligue('VDVDDD', 24, 33); S.sched = Array(84).fill([]); assert.ok(X.parler(S, 'fouet', 'promesse').ok); const v = S.chambre.voix || 0;
  const lui = E.roster(S, 11)[0], moi = E.roster(S, S.me).at(-1); X.echange(S, [], [lui]); assert.ok(S.chambre.voix > v); assert.ok(!S.chambre.promis);
  const Z = ligue('VDVDDD', 24, 33); Z.sched = Array(84).fill([]); X.parler(Z, 'fouet', 'promesse'); const w = Z.chambre.voix || 0; Z.d += 22; X.apres(Z, true); assert.ok(Z.chambre.voix < w); assert.ok(!Z.chambre.promis); assert.ok(moi);
});

test('jurer que personne ne part, puis échanger quelqu’un, coûte cher', () => {
  const S = ligue('VDVDVD'); S.sched = Array(84).fill([]); S.r = T.limite(S) - 3; const mo = X.moment(S); assert.strictEqual(mo.genre, 'limite');
  assert.ok(X.parler(S, 'limite').ok); assert.strictEqual(X.moment(S), null, 'une seule fois'); assert.strictEqual(S.chambre.n, 0, 'la visite régulière reste disponible');
  const m = X.portrait(S).moral; X.echange(S, [E.roster(S, S.me)[3]], []); assert.ok(X.portrait(S).moral < m - 4); assert.ok(S.chambre.voix < -1); assert.match(X.voix(S), /croient plus/);
});

test('un départ laisse des amis et une explication à donner', () => {
  const S = ligue('VDVDVD'); S.sched = Array(84).fill([]); const [a, b, c] = E.roster(S, S.me).filter(p => p.p !== 'G').sort((x, y) => E.ovr(y) - E.ovr(x));
  const cle = (x, y) => x.i < y.i ? `${x.i}-${y.i}` : `${y.i}-${x.i}`; S.liens = { [cle(a, b)]: { f: 60, h: 0, yr: S.yr }, [cle(a, c)]: { f: 60, h: 0, yr: S.yr } };
  X.echange(S, [a], []); a.t = 11; const amis = X.clans(S)[0]; assert.strictEqual(amis.k, 'amis'); assert.deepStrictEqual([...amis.ids].sort(), [b.i, c.i].sort());
  assert.strictEqual(X.moment(S).genre, 'depart'); const r = X.parler(S, 'depart'); assert.ok(r.camps.find(x => x.k === 'amis').d > 3);
  assert.strictEqual(X.clans(S).reduce((n, g) => n + g.ids.length, 0), E.roster(S, S.me).length, 'chacun dans un seul clan');
});

test('les gestes ont un prix', () => {
  const S = ligue('VDVDDD', 24, 33); E.roster(S, S.me).forEach(p => { p.c = 80; p.inj = 0; }); X.parler(S, 'fouet', 'punitif'); assert.ok(E.roster(S, S.me).every(p => p.c === 72)); assert.ok(S.chambre.glace.hit > 1);
  const Z = ligue('VVVVV', 32, 28); Z.confiance = 60; X.parler(Z, 'fleurs', 'souper'); assert.strictEqual(Z.confiance, 58); assert.ok(!X.gestes(Z).some(g => g[0] === 'souper'));
  const Y = ligue('VDVDDD', 24, 33), avant = Y.capitaine; X.parler(Y, 'fouet', 'capitaine'); assert.notStrictEqual(Y.capitaine, avant); assert.ok(E.roster(Y, Y.me).some(p => p.i === Y.capitaine));
  assert.strictEqual(X.parler(ligue('VDVDDD'), 'calme', 'inconnu').ok, false);
});

test('la visite se voit au match suivant : plus de mises en échec et de punitions', () => {
  const total = g => { let coups = 0, pun = 0; for (let n = 0; n < 26; n++) { const S = ligue('VDVDDD'); if (g) S.chambre = { yr: S.yr, n: 1, glace: { hit: 1.4, pen: 1.35 } }; const M = E.mk(S, { h: S.me, a: 9 }).run(); coups += Object.values(M.sd[0].b).filter(b => b.length === 15).reduce((s, b) => s + b[10], 0); pun += M.pens.filter(p => p[0] === 0).length; } return [coups, pun]; };
  const [c0, p0] = total(false), [c1, p1] = total(true); assert.ok(c1 > c0 * 1.15, `${c0} ${c1}`); assert.ok(p1 > p0, `${p0} ${p1}`);
});

test('après un échange, plusieurs façons d’en parler, et chacune a son effet', () => {
  const effet = genre => {
    let amis = 0, comp = 0, n = 0;
    for (let g = 1; g <= 6; g++) {
      const S = K.assurer(V.assurer(D.assurer(C.assurer(E.newLeague(g))))); S.gid = 'chambre'; S.ph = 'season'; S.d = 40; const l = E.roster(S, S.me).filter(p => p.p !== 'G').sort((a, b) => E.ovr(b) - E.ovr(a)), eux = E.roster(S, 9).filter(p => p.p !== 'G').sort((a, b) => E.ovr(b) - E.ovr(a));
      l.forEach(p => p.moral = 60); const parti = l[0], neuf = eux[0]; X.echange(S, [parti], [neuf]); parti.t = 9; neuf.t = S.me; neuf.moral = 60; S.chambre.trans = { i: parti.i, d: S.d, r: neuf.i }; S.chambre.partis = [{ i: parti.i, d: S.d, amis: l.slice(1, 5).map(p => p.i) }];
      const mo = X.moment(S); assert.deepStrictEqual(mo.choix.map(c => c[0]), ['merci', 'arrivee', 'page']);
      const r = X.parler(S, genre); assert.ok(r.ok, r.raison); assert.ok(r.scene); assert.strictEqual(S.chambre.n, 0, 'ne brûle pas la visite régulière'); assert.strictEqual(X.moment(S), null, 'une seule fois');
      amis += r.camps.find(c => c.k === 'amis').d; comp += r.moyen; n++;
    }
    return amis / n;
  };
  assert.ok(effet('merci') > 3); assert.ok(effet('depart') > 3); assert.ok(effet('page') < 1); assert.ok(effet('arrivee') < effet('merci'));
});
