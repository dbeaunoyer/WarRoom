const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const D = require('../src/draft.js');
const F = require('../src/farm.js');
const Trade = require('../src/trade.js');

const partie = i => D.assurer(F.assurer(C.assurer(E.newLeague(i % 8))));
const dansTrios = S => { const L = S.teams[S.me].L; return [...L.F.flat(), ...L.D.flat(), ...L.G, ...L.PP.flat(), ...L.PK.flat()]; };

test('chaque équipe a un club-école hors de l’effectif et du plafond', () => {
  const S = partie(0);
  for (const t of S.teams) assert.strictEqual(F.liste(S, t.id).length, 10);
  assert.strictEqual(E.roster(S, S.me).length, 22);
});

test('renvoi et rappel : trios corrigés, plafond allégé', () => {
  const S = partie(0);
  const p = S.P[S.teams[S.me].L.F[0][0]];
  p.age = 22; p.sais = 2; p.mj = 0; p.k = { sal: 3000, an: 2, type: 'STD', cl: null, ret: [] };
  const avant = C.masse(S, S.me);
  assert.ok(F.renvoyer(S, p.i).ok);
  assert.strictEqual(p.t, -4);
  assert.ok(!dansTrios(S).includes(p.i));
  assert.strictEqual(new Set([...S.teams[S.me].L.F.flat(), ...S.teams[S.me].L.D.flat()]).size, 18);
  assert.strictEqual(C.masse(S, S.me), avant - 3000 + (3000 - 850 - 375));
  assert.ok(F.rappeler(S, p.i).ok);
  assert.strictEqual(C.masse(S, S.me), avant);
});

test('un vétéran passe au ballottage et peut être réclamé', () => {
  let reclames = 0;
  for (let n = 0; n < 20; n++) {
    const S = partie(n), p = E.roster(S, S.me).filter(p => p.p !== 'G').sort((a, b) => E.ovr(b) - E.ovr(a))[0];
    p.age = 30; p.k = { sal: 900, an: 1, type: 'STD', cl: null, ret: [] };
    const r = F.renvoyer(S, p.i);
    assert.ok(r.ok);
    if (r.reclame !== undefined) { reclames++; assert.strictEqual(p.t, r.reclame); }
    assert.ok(!dansTrios(S).includes(p.i));
  }
  assert.ok(reclames > 10, `réclamés ${reclames}`);
});

test('le club-école joue pendant la saison', () => {
  const S = partie(0);
  for (let i = 0; i < 20; i++) Trade.jouer(S);
  assert.strictEqual(S.lah.v + S.lah.d + S.lah.dp, 20);
  assert.ok(F.liste(S, S.me).some(p => p.lah[0] === 20));
});

test('le bassin d’agents libres est garni et les autres DG y pigent', () => {
  const S = partie(0);
  assert.ok(C.garnirBassin(S));
  const libres = () => S.P.filter(p => p.t === -1).length, avant = libres();
  assert.ok(avant >= 140);
  // Une partie commencée avec l'ancien bassin est complétée une seule fois
  S.P.filter(p => p.t === -1).slice(70).forEach(p => p.t = -2); delete S.bassinN;
  assert.ok(C.garnirBassin(S));
  assert.strictEqual(libres(), avant);
  assert.strictEqual(C.garnirBassin(S), false);
  let signes = 0;
  for (let n = 0; n < 200; n++) signes += C.magasiner(S).length;
  assert.ok(signes > 0 && libres() === avant - signes);
  assert.strictEqual(E.roster(S, S.me).length, 22);
  for (const t of S.teams) assert.ok(E.roster(S, t.id).length <= C.MAX_EFFECTIF && C.espace(S, t.id) >= 0);
});

test('un joueur en congé de naissance ne joue pas et revient après', () => {
  const S = partie(0), i = S.teams[S.me].L.F[0][0];
  S.P[i].conge = 1;
  assert.ok(!E.gameLines(S, S.me).F.flat().includes(i));
  E.finishDay(S);
  assert.ok(!S.P[i].conge || S.P[i].t !== S.me);
});

test('une organisation compte une soixantaine de joueurs, dont des contrats de la Ligue américaine', () => {
  const E = require('../src/engine.js'), C = require('../src/contracts.js'), D = require('../src/draft.js'), F = require('../src/farm.js');
  const S = D.assurer(F.assurer(C.assurer(E.newLeague(0))));
  assert.ok(F.completer(S));
  assert.strictEqual(F.completer(S), false);
  const ahl = F.liste(S, 0).filter(p => p.k.type === 'AHL');
  const total = E.roster(S, 0).length + F.liste(S, 0).length + D.espoirs(S, 0).length;
  assert.ok(total >= 55 && total <= 65, String(total));
  assert.strictEqual(ahl.length, 9);
  assert.ok(C.contrats(S, 0) >= 38 && C.contrats(S, 0) <= C.MAX_CONTRATS);
  assert.ok(F.rappeler(S, ahl[0].i, 0).ok || E.roster(S, 0).length >= C.limiteEffectif(S));
});

test('mouvements automatiques : le plan ne touche pas à la partie, respecte les règles et améliore l’équipe', () => {
  let mouvements = 0;
  for (let k = 0; k < 6; k++) {
    const S = partie(k), pro = () => E.roster(S, S.me), ec = F.liste(S, S.me);
    const bon = ec.find(p => E.cat(p) === 'F'), modele = pro().find(p => E.cat(p) === 'F' && E.ovr(p) >= 75);
    bon.a = [...modele.a]; bon.p = modele.p;
    bon.k = { sal: 900, an: 2, type: 'STD', cl: null, ret: [] }; delete bon.papier;
    const fige = JSON.stringify(S), x = F.planifier(S);
    assert.strictEqual(JSON.stringify(S), fige);
    assert.ok(x.plan.some(m => m.haut === bon.i), 'le meilleur du club-école monte');
    for (const m of x.plan) if (m.bas !== null && F.ballottage(S.P[m.bas])) assert.ok(m.risques.some(r => r.quoi === 'ballottage' || r.quoi === 'junior'));
    const faits = F.appliquer(S, x.plan); mouvements += faits.length;
    assert.ok(faits.every(f => !f.refus), JSON.stringify(faits));
    assert.ok(C.places(S, S.me) <= C.MAX_EFFECTIF && C.espace(S, S.me) >= 0);
    for (const [c, n] of [['F', 12], ['D', 6], ['G', 2]]) assert.ok(pro().filter(p => E.cat(p) === c).length >= n);
    const L = S.teams[S.me].L, dedans = [...L.F.flat(), ...L.D.flat(), ...L.G];
    assert.strictEqual(new Set(dedans).size, dedans.length); assert.ok(dedans.every(i => S.P[i].t === S.me));
    assert.strictEqual(F.planifier(S).plan.filter(m => m.haut === bon.i).length, 0, 'pas de va-et-vient');
  }
  assert.ok(mouvements >= 6);
});

test('mouvements automatiques : un dépassement du plafond est expliqué, jamais forcé', () => {
  const S = partie(1), bon = F.liste(S, S.me).find(p => E.cat(p) === 'D'), m = E.roster(S, S.me).filter(p => p.p === 'D').sort((a, b) => E.ovr(b) - E.ovr(a))[0];
  bon.a = [...m.a];
  bon.k = { sal: 60000, an: 2, type: 'STD', cl: null, ret: [] };
  const x = F.planifier(S), b = x.bloques.find(y => y.i === bon.i);
  assert.ok(b && b.quoi === 'plafond' && b.manque > 0);
  assert.ok(x.plan.every(y => y.haut !== bon.i));
});

test('les saisons au club-école restent dans la fiche, club par club', () => {
  const S = partie(2); S.ph = 'season'; const [p] = F.liste(S, 4).filter(x => x.p !== 'G'), g = F.liste(S, 4).find(x => x.p === 'G');
  p.lah = [20, 5, 7, 0]; p.lt = 4; g.lah = [10, 6, 300, 30]; g.lt = 4;
  assert.deepStrictEqual(F.saisons(S, p), [{ an: 2025 + S.yr, t: 4, s: [20, 5, 7], encours: true }]);
  // Échangé au club-école d'une autre équipe : une ligne par club, et le total ne change pas
  p.ferme = 9; for (let k = 0; k < 12; k++) F.jouer(S);
  const l = F.saisons(S, p); assert.deepStrictEqual([l[0].t, l[0].s], [4, [20, 5, 7]]); assert.strictEqual(l[1].t, 9);
  for (const k of [0, 1, 2]) assert.strictEqual(l[0].s[k] + l[1].s[k], p.lah[k]);
  S.ph = 'done'; F.noterSaison(S); F.noterSaison(S);
  assert.strictEqual(F.saisons(S, p).length, 2, 'rangé une seule fois'); assert.ok(F.saisons(S, p).every(x => !x.encours)); assert.strictEqual(F.saisons(S, g)[0].s.length, 4);
  delete p.lah; S.yr++; S.ph = 'season'; assert.strictEqual(F.saisons(S, p).length, 2, 'il reste l’année d’après');
  // Un espoir au junior n'a pas de saison au club-école
  const e = S.P.find(x => x.t === -3); e.lah = [30, 9, 9, 0]; assert.deepStrictEqual(F.saisons(S, e), []);
  // La sauvegarde garde ces saisons
  assert.deepStrictEqual(E.ouvrir(JSON.stringify(E.compacter(S))).P[p.i].ce, p.ce);
});
