const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js'), C = require('../src/contracts.js'), F = require('../src/farm.js'), G = require('../src/gestion.js'), D = require('../src/draft.js');

test('le plan remplace les absents sans rien toucher avant la confirmation, puis l’ancien alignement revient', () => {
  const S = F.assurer(C.assurer(E.newLeague(0))); D.assurer(S); F.completer(S); G.assurer(S);
  const me = () => S.teams[S.me], avant = JSON.stringify(me().L), a = me().L.F[0][1], b = me().L.D[0][0];
  S.P[a].inj = 10; S.P[b].inj = 30;
  const plan = G.releve(S);
  assert.equal(JSON.stringify(me().L), avant);
  assert.ok(plan.lignes.filter(x => x.par != null).length >= 2 && !plan.rien);
  G.appliquerReleve(S);
  const habilles = [...me().L.F.flat(), ...me().L.D.flat(), ...me().L.G];
  assert.ok(habilles.every(i => !E.absent(S, S.P[i])));
  assert.equal(new Set(habilles).size, habilles.length);
  assert.ok(!G.revenus(S));
  S.P[a].inj = 0; S.P[b].inj = 0;
  assert.ok(G.revenus(S));
  assert.ok(G.retablir(S).ok);
  assert.equal(JSON.stringify(me().L), avant);
});

test('l’adjoint remplace les absents, puis chaque rétabli reprend sa place à son retour', () => {
  const S = F.assurer(C.assurer(E.newLeague(0))); D.assurer(S); F.completer(S); G.assurer(S);
  const L = () => S.teams[S.me].L, a = L().F[0][1], b = L().D[0][0];
  S.P[a].inj = 10; S.P[b].inj = 30; S.ph = 'season';
  S.adjointBlesses = false;
  assert.equal(G.adjoint(S), null, 'le DG décide lui-même');
  delete S.adjointBlesses; // par défaut, l'adjoint s'en occupe
  assert.ok(G.adjoint(S).lignes.length === 2);
  assert.ok(!L().F.flat().includes(a) && !L().D.flat().includes(b));
  S.P[a].inj = 0; G.adjoint(S);
  assert.equal(L().F[0][1], a);
  assert.ok(!L().D.flat().includes(b));
  S.P[b].inj = 0; G.adjoint(S);
  assert.equal(L().D[0][0], b);
  assert.ok(!S.retour);
});

test('le bilan du médecin devance ou retarde le retour sans allonger les blessures en moyenne', () => {
  const S = E.newLeague(0); let ecarts = 0, n = 0, avance = 0, retard = 0;
  for (let j = 0; j < 150; j++) { E.finishDay(S); for (const p of S.P) if (p.bil && p.bil.j === S.d) { n++; ecarts += Math.sign(p.bil.d); if (p.bil.d < 0) avance++; if (p.bil.d > 0) retard++; assert.ok(p.inj >= 0); } }
  assert.ok(avance && retard && n > 100, `${n} bilans`);
  assert.ok(Math.abs(ecarts / n) < .12, `écart ${ecarts / n}`);
});

test('chaque blessure de match s’ajoute à l’historique du joueur', () => {
  const S = E.newLeague(0); let p;
  for (let j = 0; j < 40 && !p; j++) { E.finishDay(S); p = S.P.find(x => x.hb); }
  assert.ok(p && p.hb[0].iw && p.hb[0].j > 0);
});

test('une retenue tapée en argent donne exactement ce montant', () => {
  const C = require('../src/contracts.js'), p = { k: { sal: 6725, an: 2, ret: [{ t: 1, pct: 1100 / 6725 * 100 }] } };
  assert.equal(C.coup(p), 6725 - 1100);
});

test('choix médicaux : opération plus longue, jouer blessé rend disponible, commotion sans raccourci', () => {
  const S = F.assurer(C.assurer(E.newLeague(0))); D.assurer(S); F.completer(S); G.assurer(S);
  const [a, b, c] = E.roster(S, S.me);
  Object.assign(a, { inj: 40, iw: 'entorse du ligament collatéral interne (grade II)' });
  Object.assign(b, { inj: 6, iw: 'contusion après un tir bloqué' });
  Object.assign(c, { inj: 30, iw: 'commotion cérébrale' });
  assert.deepEqual(G.soins(S, a).map(x => x.cle), ['repos', 'operation', 'readaptation', 'specialiste']);
  assert.ok(G.soigner(S, a.i, 'operation').ok && a.inj === 54);
  assert.equal(G.soins(S, a).length, 0);
  assert.ok(G.soigner(S, b.i, 'jouer').ok && b.inj === 0 && b.joue);
  assert.equal(G.soins(S, c).length, 0);
  for (let j = 0; j < 12; j++) E.finishDay(S);
});

test('un meilleur joueur d’un trio plus bas monte, le réserviste entre en bas, et le changement du DG est gardé au retour', () => {
  const S = F.assurer(C.assurer(E.newLeague(0))); D.assurer(S); F.completer(S); G.assurer(S); S.ph = 'season';
  const L = () => S.teams[S.me].L, avant = JSON.stringify(L().F), a = L().F[0][0], pairs = L().D[2].slice();
  S.P[a].inj = 10; G.adjoint(S);
  const mieux = Math.max(...[1, 2, 3].map(k => L().F[k][0]).map(i => E.raw(S.P[i])));
  assert.ok(E.raw(S.P[L().F[0][0]]) >= mieux - .8);
  const h = [...L().F.flat(), ...L().D.flat(), ...L().G];
  assert.ok(new Set(h).size === h.length && h.every(i => !E.absent(S, S.P[i])));
  L().D[2] = [pairs[1], pairs[0]]; // le DG inverse sa troisième paire pendant l'absence
  G.adjoint(S); assert.deepEqual(L().D[2], [pairs[1], pairs[0]]);
  S.P[a].inj = 0; G.adjoint(S);
  assert.equal(JSON.stringify(L().F), avant);
  assert.deepEqual(L().D[2], [pairs[1], pairs[0]]);
  assert.ok(!S.retour);
});

test('un rétabli inscrit sur la liste à long terme reprend sa place sans intervention', () => {
  const S = F.assurer(C.assurer(E.newLeague(0))); D.assurer(S); F.completer(S); G.assurer(S); S.ph = 'season';
  const L = () => S.teams[S.me].L, a = L().F[0][1];
  S.P[a].inj = 40; assert.ok(G.placer(S, a).ok); G.adjoint(S);
  assert.ok(!L().F.flat().includes(a));
  S.P[a].inj = 0; G.adjoint(S);
  assert.ok(!S.P[a].ltir && L().F[0][1] === a);
});

test('le numéro 1 blessé, c’est le numéro 2 qui garde le filet, puis le numéro 1 revient', () => {
  for (const actif of [true, false]) {
    const S = F.assurer(C.assurer(E.newLeague(0))); D.assurer(S); F.completer(S); G.assurer(S); S.ph = 'season'; S.adjointBlesses = actif;
    const L = () => S.teams[S.me].L, [un, deux] = L().G;
    S.P[un].inj = 12; G.adjoint(S);
    const soir = E.gameLines(S, S.me).G;
    assert.equal(soir[0], deux); assert.ok(soir[1] !== un && soir[1] !== deux);
    S.P[un].inj = 0; G.adjoint(S);
    assert.deepEqual(L().G, [un, deux]); assert.deepEqual(E.gameLines(S, S.me).G, [un, deux]);
  }
});

test('sur une saison, l’alignement ne contient que mes joueurs, et les rappelés redescendent à la fin', () => {
  const T = require('../src/trade.js'), S = D.assurer(C.assurer(E.newLeague(0)));
  while (S.ph !== 'done') {
    T.jouer(S);
    const L = S.teams[S.me].L, h = [...L.F.flat(), ...L.D.flat(), ...L.G];
    assert.ok([...h, ...L.PP.flat(), ...L.PK.flat()].every(i => S.P[i].t === S.me), `jour ${S.d}`);
    assert.equal(new Set(h).size, 20);
    // 23 joueurs jusqu'à la date limite, sans compter la liste des blessés ; seul un rappel d'urgence peut dépasser
    const trop = C.places(S, S.me) - C.limiteEffectif(S);
    assert.ok(trop <= (S.retour?.rappels.length || 0), `jour ${S.d} : ${trop} de trop`);
  }
  assert.ok(!S.retour);
});

test('gardien blessé et formation pleine : rappel d’urgence, puis retour sans ballottage', () => {
  for (const actif of [true, false]) for (const jours of [5, 7]) {
    const S = F.assurer(C.assurer(E.newLeague(0))); D.assurer(S); F.completer(S); G.assurer(S); S.ph = 'season'; S.r = 5; S.adjointBlesses = actif;
    // Une formation de 23 avec deux gardiens
    let r = E.roster(S, S.me); for (const g of r.filter(p => p.p === 'G').slice(2)) { g.t = -4; g.ferme = S.me; }
    for (const p of S.P.filter(p => p.t === -4 && p.ferme === S.me && p.p !== 'G')) { if (E.roster(S, S.me).length >= 23) break; p.t = S.me; }
    S.teams[S.me].L = E.autoLines(S, S.me); for (const p of E.roster(S, S.me)) if (p.p !== 'G') p.k.sal = Math.min(p.k.sal, 2500);
    assert.equal(E.roster(S, S.me).length, 23);
    const b = S.teams[S.me].L.G[0]; S.P[b].inj = jours;
    if (actif) G.adjoint(S); else { const x = G.releve(S); assert.ok(x.lignes.every(l => l.par != null), x.raison); G.appliquerReleve(S); }
    const u = E.roster(S, S.me).find(p => p.urg); assert.ok(u && u.p === 'G'); assert.equal(E.roster(S, S.me).length, 24); assert.ok(!S.teams[S.me].L.G.includes(b)); assert.equal(F.ballottage(u), false);
    G.adjoint(S); assert.equal(u.t, S.me, 'il reste tant que le gardien est blessé');
    S.P[b].inj = 0; G.adjoint(S); if (G.revenus(S)) G.retablir(S);
    assert.ok(u.t === -4 || (u.t === -3 && u.droits === S.me), 'de retour au club-école, ou au junior s’il en venait'); assert.ok(!u.urg); assert.equal(E.roster(S, S.me).length, 23); assert.ok(S.teams[S.me].L.G.includes(b));
  }
});

test('rappel d’urgence sans espace sous le plafond : un petit salaire entre sans compter, un gros non', () => {
  const S = F.assurer(C.assurer(E.newLeague(0))); D.assurer(S); F.completer(S); G.assurer(S); S.ph = 'season'; S.r = 5;
  for (const g of E.roster(S, S.me).filter(p => p.p === 'G').slice(2)) { g.t = -4; g.ferme = S.me; }
  const j = S.P.find(p => p.t === -4 && p.ferme === S.me && p.p === 'G'), v = E.roster(S, S.me).find(p => p.p !== 'G'); j.age = 24; j.k = { sal: 900, an: 1, type: 'STD', cl: null, ret: [] };
  v.k.sal += C.espace(S, S.me) - 100; assert.ok(C.espace(S, S.me) < 900);
  assert.equal(F.rappeler(S, j.i).ok, false, 'pas d’urgence, pas d’exception');
  const b = S.teams[S.me].L.G[0]; S.P[b].inj = 7; const e = C.espace(S, S.me);
  j.k.sal = 3000; assert.equal(F.rappeler(S, j.i).ok, false); j.k.sal = 900; assert.ok(F.rappeler(S, j.i).ok); assert.equal(C.espace(S, S.me), e);
  S.P[b].inj = 0; F.finUrgences(S); assert.equal(j.t, -4);
});

test('soins : le repos a un risque pour une grosse blessure seulement, et la médecin recommande une option offerte', () => {
  const S = F.assurer(C.assurer(E.newLeague(0))); D.assurer(S); F.completer(S); G.assurer(S);
  const [a, b, c] = E.roster(S, S.me), iw = 'entorse du ligament collatéral interne (grade II)';
  Object.assign(a, { inj: 40, iw }); Object.assign(b, { inj: 6, iw: 'contusion après un tir bloqué' }); Object.assign(c, { inj: 40, iw });
  const r = (p, cle) => G.soins(S, p).find(x => x.cle === cle).risque;
  assert.equal(r(a, 'repos'), .15); assert.ok(r(a, 'operation') < r(a, 'repos') && r(a, 'repos') < r(a, 'readaptation'));
  assert.equal(r(b, 'repos'), 0); assert.ok(r(b, 'jouer') > .35 && r(b, 'jouer') < .5);
  S.ph = 'season'; S.d = 20; assert.equal(G.conseilMedical(S, a).cle, 'operation');
  S.d = E.jourDe(S.sched.length) + 5 - 45; assert.equal(G.conseilMedical(S, a).cle, 'repos');
  S.d += 10; assert.equal(G.conseilMedical(S, a).cle, 'readaptation'); assert.equal(G.conseilMedical(S, b).cle, 'repos');
  S.d = 20; assert.ok(G.soigner(S, a.i, 'repos').ok); assert.equal(a.risque, .15); assert.equal(G.soins(S, a).length, 0);
  // Ne rien décider revient au repos ; une rechute n'arrive qu'une fois
  c.hb = [{ yr: S.yr, d: 1, iw, j: 40 }]; c.inj = 1; assert.equal(E.risqueRepos(c), .15);
  const vrai = Math.random; let revenu = 0; for (let k = 0; k < 60 && !revenu; k++) { E.finishDay(S); if (!c.inj) revenu = 1; } Math.random = vrai; assert.ok(revenu);
});
