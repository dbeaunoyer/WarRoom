const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js'), C = require('../src/contracts.js'), F = require('../src/farm.js'), G = require('../src/gestion.js'), D = require('../src/draft.js');

test('le plan remplace les absents sans rien toucher avant la confirmation, puis l’ancien alignement revient', () => {
  const S = F.assurer(C.assurer(E.newLeague(0))); D.assurer(S); F.completer(S); G.assurer(S);
  const me = () => S.teams[S.me], avant = JSON.stringify(me().L), a = me().L.F[0][1], b = me().L.D[0][0];
  S.P[a].inj = 10; S.P[b].inj = 30;
  const plan = G.releve(S);
  assert.equal(JSON.stringify(me().L), avant);
  assert.ok(plan.mouvements.length >= 2 && !plan.rien);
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

test('un remplacement refusé laisse l’absent dans son trio, les autres passent', () => {
  const S = F.assurer(C.assurer(E.newLeague(0))); D.assurer(S); F.completer(S); G.assurer(S);
  const L = () => S.teams[S.me].L, a = L().F[0][1], b = L().D[0][0];
  S.P[a].inj = 10; S.P[b].inj = 10;
  const refus = new Set([`abs:${a}`]);
  assert.equal(G.releve(S, refus).cartes.find(c => c.cle === `abs:${a}`).ok, false);
  G.appliquerReleve(S, refus);
  assert.equal(L().F[0][1], a);
  assert.ok(!L().D.flat().includes(b));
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
