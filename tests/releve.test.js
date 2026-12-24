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
  assert.equal(G.adjoint(S), null, 'désactivé par défaut');
  S.adjointBlesses = true;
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
  assert.deepEqual(G.soins(S, a).map(x => x.cle), ['operation', 'readaptation', 'specialiste']);
  assert.ok(G.soigner(S, a.i, 'operation').ok && a.inj === 54);
  assert.equal(G.soins(S, a).length, 0);
  assert.ok(G.soigner(S, b.i, 'jouer').ok && b.inj === 0 && b.joue);
  assert.equal(G.soins(S, c).length, 0);
  for (let j = 0; j < 12; j++) E.finishDay(S);
});
