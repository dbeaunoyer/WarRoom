const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), C = require('../src/contracts.js'), F = require('../src/farm.js'), V = require('../src/room.js'), T = require('../src/trade.js'), I = require('../src/incertains.js'), Cp = require('../src/camp.js');
const partie = () => { const S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S); V.assurer(S); return S; };
const blesser = (S, p, j) => { p.inj = j; p.iw = 'entorse de la cheville'; delete p.grippe; };

test('incertain : l’échauffement change le risque, puis le DG tranche', () => {
  const S = partie(); for (let n = 0; n < 4; n++) T.jouer(S);
  E.roster(S, S.me).forEach(p => { p.inj = 0; delete p.grippe; delete p.joue; });
  const p = S.P[S.teams[S.me].L.F[0][0]]; blesser(S, p, 2); while (!E.myGame(S)) S.d++;
  assert.deepStrictEqual(I.attente(S).map(x => x.i), [p.i]);
  const a = I.portrait(S, p); assert.ok(a.cote < E.ovr(p) && a.risque > 0 && a.corps === 'sa cheville' && a.remplacant);
  assert.ok(I.echauffement(S, p.i, .99).ok); assert.ok(I.portrait(S, p).risque > a.risque); assert.ok(!I.echauffement(S, p.i).ok);
  assert.ok(I.trancher(S, p.i, true).ok); assert.ok(!I.trancher(S, p.i, false).ok); assert.strictEqual(I.attente(S).length, 0);
  assert.ok(!E.absent || !E.absent(S, p)); assert.ok(E.gameLines(S, S.me).F.flat().includes(p.i));
  const pj = p.s[0]; T.jouer(S); assert.strictEqual(p.s[0], pj + 1); assert.ok(!p.joue?.soir, 'la décision vaut un seul soir');
});

test('incertain : au repos, il ne joue pas et garde sa place', () => {
  const S = partie(); for (let n = 0; n < 4; n++) T.jouer(S);
  E.roster(S, S.me).forEach(p => { p.inj = 0; delete p.grippe; delete p.joue; });
  const p = S.P[S.teams[S.me].L.F[0][0]]; p.grippe = 4; while (!E.myGame(S)) S.d++;
  assert.ok(I.portrait(S, p).malade); assert.ok(I.trancher(S, p.i, false).ok);
  assert.ok(!E.gameLines(S, S.me).F.flat().includes(p.i)); const pj = p.s[0]; T.jouer(S);
  assert.strictEqual(p.s[0], pj); assert.strictEqual(p.repos, undefined); assert.ok(p.inj || S.teams[S.me].L.F.flat().includes(p.i)); // sauf si l'entraînement l'a blessé pour vrai
});

test('incertain : sans décision, l’entraîneur tranche et la saison se simule', () => {
  const S = partie(); let soirs = 0, joues = 0;
  for (let n = 0; n < 45; n++) { T.jouer(S); for (const p of E.roster(S, S.me)) if (p.soir?.coach && !p.vuT) { soirs++; if (p.soir.etat === 'joue') joues++; } }
  console.log(`${soirs} décisions, ${joues} jouées`);
  assert.ok(E.roster(S, S.me).every(p => !p.joue?.soir && p.repos === undefined));
});

test('camp : le DG choisit ses invités, trois au plus', () => {
  const S = partie(); Cp.ouvrir(S); const c = S.camp;
  assert.strictEqual(c.essais.length, 0); assert.ok(c.cand.length >= 4 && c.cand.length <= 8);
  const oui = c.cand.filter(x => x.etat !== 'non'), non = c.cand.find(x => x.etat === 'non');
  if (non) assert.ok(!Cp.inviter(S, non.i).ok);
  oui.slice(0, 3).forEach(x => assert.ok(Cp.inviter(S, x.i, .9).ok)); assert.strictEqual(c.essais.length, 3);
  if (oui[3]) assert.ok(!Cp.inviter(S, oui[3].i, .9).ok);
  assert.ok(Cp.inviter(S, oui[0].i).retire); assert.strictEqual(c.essais.length, 2);
  for (let j = 0; j < 3; j++) Cp.avancer(S);
  assert.ok(!Cp.inviter(S, oui[0].i).ok); for (const i of c.essais) assert.ok(Cp.prix(S, i) >= C.minimum(S.yr));
  assert.ok(c.garde.every(i => c.invites.includes(i))); Cp.conseil(S); const r = Cp.terminer(S); assert.ok(r.ok, r.raison);
});

test('camp : un invité qui hésite peut choisir un autre club', () => {
  const S = partie(); Cp.ouvrir(S); S.camp.cand[0].etat = 'peut';
  assert.ok(Cp.inviter(S, S.camp.cand[0].i, .1).refus); assert.strictEqual(S.camp.cand[0].etat, 'non'); assert.strictEqual(S.camp.essais.length, 0);
});
