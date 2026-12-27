const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const D = require('../src/draft.js');
const F = require('../src/farm.js');
const V = require('../src/room.js');
const T = require('../src/trade.js');
const G = require('../src/gestion.js');
const K = require('../src/coachs.js');
const Cr = require('../src/courrier.js');
const Pe = require('../src/personnel.js');
const partie = () => { const S = F.assurer(D.assurer(C.assurer(E.newLeague(0)))); V.assurer(S); K.assurer(S); Cr.assurer?.(S); S.mail ||= []; S.courrier ||= { vu: {}, n: 0 }; Pe.assurer(S); return S; };

test('chaque club part avec un personnel complet, et le bassin est garni dans chaque département', () => {
  const S = partie();
  for (const t of S.teams) assert.strictEqual(Pe.equipe(S, t.id).length, 8);
  for (const m of Pe.CLES) assert.ok(Pe.libres(S, m).length >= 6, m);
  assert.ok(K.libres(S).length >= 10); assert.ok(Pe.reste(S) >= 700);
  assert.strictEqual(Pe.de(S, 'med').nom, Cr.MEDECIN);
  // Assez d'argent pour changer d'entraîneur-chef dès le départ
  assert.ok(K.libres(S).some(i => K.par(S, i).salaire <= Pe.reste(S)));
});

test('engager, remplacer, congédier : le budget suit au dollar près', () => {
  const S = partie(), vieux = Pe.de(S, 'vid'), avant = Pe.reste(S), p = Pe.libres(S, 'vid')[0], sal = Pe.veut(S, p, 2);
  const r = Pe.embaucher(S, p.id, 2); assert.ok(r.ok, r.raison);
  assert.strictEqual(Pe.de(S, 'vid'), p); assert.strictEqual(vieux.t, null);
  assert.strictEqual(Pe.reste(S), avant - sal); // l'ancien reste payé
  assert.ok(S.indemnites.some(x => x.pid === vieux.id));
  S.pers.bud = Pe.engage(S) + 10; assert.ok(!Pe.embaucher(S, Pe.libres(S, 'ana')[0].id).ok);
});

test('un ancien engagé ailleurs ne coûte plus rien, et un courriel le dit', () => {
  const S = partie(), p = Pe.de(S, 'att'); Pe.congedier(S, p.id); const paye = Pe.du(S); assert.ok(paye > 0);
  for (const q of Pe.libres(S, 'att')) if (q !== p) q.t = -9;
  const t = S.teams.find(x => x.id !== S.me).id; Pe.de(S, 'att', t).t = -9; S.pers.trous = [{ t, m: 'att', d: -9 }]; S.r = 10; S.d = 60; S.pers.mois = null;
  Pe.jour(S, [], 'season');
  assert.strictEqual(p.t, t); assert.strictEqual(Pe.du(S), 0); assert.ok(S.mail.some(m => m.pers === p.id));
});

test('congédier l’entraîneur-chef : intérim, retour au poste, puis agent libre', () => {
  const S = partie(), chef = K.coach(S).nom, a = Pe.de(S, 'def'); S.pers.bud = 20000;
  const r = Pe.interim(S, a.id); assert.ok(r.ok); assert.strictEqual(K.coach(S).nom, a.nom); assert.strictEqual(Pe.de(S, 'def'), null);
  assert.ok(S.indemnites.some(x => x.nom === chef));
  const n = K.notes(K.coach(S)); for (const [c] of K.HABILETES) assert.ok(n[c] >= 6 && n[c] <= 20);
  const i = K.libres(S)[0], e = Pe.engagerChef(S, i); assert.ok(e.ok, e.raison);
  assert.strictEqual(Pe.de(S, 'def'), a, 'il reprend son poste'); assert.strictEqual(S.pers.chef.i, i);
  Pe.interim(S, a.id); const c = Pe.confirmer(S); assert.ok(c.ok, c.raison); assert.strictEqual(S.pers.interim, undefined);
});

test('le budget ne touche jamais le plafond des joueurs', () => {
  const S = partie(), m = C.masse(S, S.me); Pe.congedier(S, Pe.de(S, 'med').id); assert.strictEqual(C.masse(S, S.me), m);
});

test('dix étés : les départements restent garnis, personne en double, la partie se sauvegarde', () => {
  const S = partie(); S.pers.bud = 9000;
  for (let n = 0; n < 10; n++) {
    S.r = 60; S.d = 130; for (let j = 0; j < 8; j++) { S.pers.mois = null; Pe.jour(S, [], 'season'); S.d += 6; }
    S.yr++; S.r = 0; S.d = 0; Pe.intersaison(S);
    for (const m of Pe.CLES) { assert.ok(Pe.libres(S, m).length >= 5, m); for (const t of S.teams) assert.ok(S.pers.l.filter(p => p.t === t.id && p.m === m && !p.chef).length <= 1); }
    assert.ok(K.coach(S).nom && S.pers.chef.an >= 1);
    assert.strictEqual(new Set(S.bancs).size, S.bancs.length, 'un entraîneur sur deux bancs');
  }
  assert.ok(S.pers.l.length < 420, `${S.pers.l.length}`);
  const U = E.ouvrir(JSON.stringify(E.compacter(S))); assert.strictEqual(K.coach(U).nom, K.coach(S).nom);
});

test('les bons postes aident, et une ligue moyenne ne change pas le nombre de buts', () => {
  const S = partie(); const m = S.teams.map(t => Pe.pourMatch(S, t.id)), moy = k => m.reduce((s, x) => s + x[k], 0) / m.length;
  for (const k of ['an', 'dn', 'cre', 'pre', 'aig', 'chi']) assert.ok(Math.abs(moy(k)) < 1.6, `${k} ${moy(k)}`);
});

test('blessés à long terme : au plus le salaire moyen, sauf si la saison est finie', () => {
  const S = partie(), p = E.roster(S, S.me).sort((a, b) => C.coup(b) - C.coup(a))[0]; assert.ok(C.coup(p) > C.moyen(S));
  p.inj = 30; p.iw = 'genou'; S.d = 20; assert.ok(G.placer(S, p.i).ok); assert.strictEqual(C.allegement(S, S.me), C.moyen(S)); assert.ok(!p.ltirS);
  p.ltir = false; p.inj = 300; assert.ok(G.placer(S, p.i).saison); assert.strictEqual(C.allegement(S, S.me), C.coup(p));
  p.inj = 0; assert.match(G.activer(S, p.i).raison, /toute la saison/);
  // Une partie d'avant garde son ancien allègement
  const U = partie(), q = E.roster(U, U.me).sort((a, b) => C.coup(b) - C.coup(a))[0]; q.inj = 30; q.ltir = true; delete U.r26; C.maj26(U); assert.strictEqual(C.allegement(U, U.me), C.coup(q));
});

test('retenue de salaire : 75 jours de saison entre les deux, deux au plus, chacune sur ce qui reste', () => {
  const S = partie(), p = E.roster(S, 1)[0]; S.d = 100; C.retenir(S, p, 2, 50); assert.match(C.retenueBloquee(S, p), /75 jours/);
  S.d = 170; assert.match(C.retenueBloquee(S, p), /encore 5 jours/);
  S.ph = 'intersaison'; S.yr++; S.d = 0; assert.ok(!C.retenueBloquee(S, p)); // 90 jours de saison écoulés
  C.retenir(S, p, 3, 50); assert.strictEqual(C.retenu(p), 75); assert.match(C.retenueBloquee(S, p), /maximum/);
});

test('plafond des séries : l’alignement est ramené sous la limite', () => {
  const S = partie(); S.ph = 'playoffs'; S.po = [[]];
  const uni = L => [...L.F.flat(), ...L.D.flat(), ...L.G], L0 = E.gameLines(S, S.me);
  assert.strictEqual(C.series(S, S.me, uni(L0)).trop, 0);
  // Des salaires gonflés : au-dessus à l'origine, permis au match
  const z = C.series(S, S.me, uni(S.teams[S.me].L)); (S.frais ||= []).push({ t: S.me, lib: 'Rachat', montant: z.plaf - z.total + 1500, an: 1 });
  assert.ok(C.series(S, S.me, uni(S.teams[S.me].L)).trop > 0);
  const L = E.gameLines(S, S.me); assert.strictEqual(C.series(S, S.me, uni(L)).trop, 0); assert.strictEqual(new Set(uni(L)).size, 20);
});

test('gardien d’urgence : un par club, il s’habille quand personne d’autre ne peut', () => {
  const S = partie(); for (const p of S.P) if (p.p === 'G' && (p.t === S.me || (p.t === -4 && p.ferme === S.me))) { p.inj = 20; p.iw = 'aine'; }
  const L = E.gameLines(S, S.me), u = S.P[L.G[0]]; assert.strictEqual(u.ebug, S.me); assert.strictEqual(u.n, '00');
  assert.strictEqual(E.gameLines(S, S.me).G[0], u.i); assert.strictEqual(S.P.filter(p => p.ebug === S.me).length, 1);
  assert.ok(!E.roster(S, S.me).includes(u)); assert.ok(E.ovr(u) < 60, `${E.ovr(u)}`);
  const U = E.ouvrir(JSON.stringify(E.compacter(S))); assert.strictEqual(U.P[u.i].ebug, S.me);
});

test('gardien d’urgence : il entre si les deux gardiens tombent pendant le match', () => {
  const S = partie(), g = E.today(S)[0], m = E.mk ? E.mk(S, g) : new E.Match(S, g.h, g.a, false), s = m.sd[0], b = s.L.G.find(i => i !== s.g); // l'adjoint du soir : ce peut être l'un ou l'autre
  s.hurt.add(b); assert.ok(!m.swapGoalie(0)); assert.ok(m.swapGoalie(0, true)); assert.strictEqual(S.P[s.g].ebug, g.h); assert.ok(s.b[s.g]);
});

test('offres hostiles : les paliers de 2026, avec tes propres choix du prochain repêchage', () => {
  const Ca = require('../src/carriere.js'), S = partie();
  for (const [sal, l] of [[1500, []], [2000, [3]], [4000, [2]], [6000, [1, 3]], [9000, [1, 2, 3]], [11000, [1, 1, 2, 3]], [13000, [1, 1, 1, 2]]]) assert.deepStrictEqual(Ca.compensation(sal, S), l);
});

test('ballottage : onze matchs à 18 ou 19 ans raccourcissent l’exemption', () => {
  const p = { p: 'C', age: 21, sais: 3, mj: 60 }; assert.ok(!C.ballottage(p)); assert.ok(C.ballottage({ ...p, s11: 0 })); assert.ok(!C.ballottage({ ...p, s11: 1 }));
  assert.ok(!C.ballottage({ ...p, p: 'G', s11: 0 }));
});

test('études : diplôme, école et formation pour chaque métier, et une année de fin qui ne bouge pas', () => {
  const S = require('../src/farm.js').assurer(require('../src/draft.js').assurer(require('../src/contracts.js').assurer(require('../src/engine.js').newLeague(0)))), Pe = require('../src/personnel.js');
  require('../src/coachs.js').assurer(S); Pe.assurer(S);
  for (const p of [...S.pers.l, { id: 5003, m: 'che' }, { id: 4, m: 'dep', age: 50 }]) { const e = Pe.etudes(S, p); assert.ok(e.nom && / à \S/.test(e.ecole) && e.duree > 0 && e.plus, p.m); if (p.age) assert.ok(e.an <= 2025 + S.yr + 2, `${p.m} ${p.age} ${e.an}`); }
  const p = S.pers.l[0], an = Pe.etudes(S, p).an; S.yr++; p.age++; assert.strictEqual(Pe.etudes(S, p).an, an);
});

test('offre au personnel : la réponse arrive le lendemain, même un jour sans match, et avant les séries', () => {
  const E = require('../src/engine.js'), Pe = require('../src/personnel.js'), Ro = require('../src/room.js'), Tr = require('../src/trade.js');
  const S = require('../src/farm.js').assurer(require('../src/draft.js').assurer(require('../src/contracts.js').assurer(E.newLeague(0)))); Ro.assurer(S); require('../src/coachs.js').assurer(S); S.mail ||= []; S.courrier ||= { vu: {}, n: 0 }; Pe.assurer(S); S.pers.bud = 50000;
  // jusqu'à une journée d'entraînement avant le prochain match
  for (let n = 0; n < 60 && !(E.auj(S) < S.d - 1); n++) Tr.jouer(S);
  assert.ok(E.auj(S) < S.d - 1, 'aucune pause trouvée');
  const c = Pe.libres(S, 'equ')[0], d = E.auj(S), prochain = S.d; assert.ok(Pe.offrir(S, c.id, 2, c.sal * 2).attente);
  Pe.reponses(S); assert.ok(Pe.offreA(S, c.id), 'pas le jour même');
  Ro.vivre(S, d); assert.strictEqual(S.d, prochain); assert.ok(!Pe.offreA(S, c.id)); assert.ok(S.mail.some(m => m.pers === c.id));
  const b = Pe.libres(S, 'ana')[0]; Pe.offrir(S, b.id, 2, b.sal * 2); S.ph = 'playoffs'; Pe.jour(S, [], 'playoffs'); assert.ok(!Pe.offreA(S, b.id));
});

test('un adjoint courtisé ailleurs : engager son remplaçant le laisse partir sans rien payer, le garder retire les offres', () => {
  const E = require('../src/engine.js'), Pe = require('../src/personnel.js');
  const cas = () => { const S = require('../src/farm.js').assurer(require('../src/draft.js').assurer(require('../src/contracts.js').assurer(E.newLeague(0)))); require('../src/room.js').assurer(S); require('../src/coachs.js').assurer(S); S.mail ||= []; S.courrier ||= { vu: {}, n: 0 }; Pe.assurer(S); const v = Pe.de(S, 'att'), t = (S.me + 5) % S.teams.length; v.an = 3; S.pers.att = { id: v.id, t, d: S.d }; const l = Pe.libres(S, 'att'); S.pers.bud = Pe.engage(S) - v.sal + l[0].sal * 2; return { S, v, t, l }; };
  const lendemain = S => { S.prat = null; S.d++; Pe.reponses(S); };
  { const { S, v, t, l } = cas(), n = S.indemnites.length; assert.strictEqual(Pe.partant(S, 'att').p, v); assert.ok(Pe.offrir(S, l[0].id, 2, l[0].sal * 2).attente); S.courrier.vu = {};
    for (let k = 0; k < 40 && Pe.de(S, 'att') !== l[0]; k++) { if (!Pe.offreA(S, l[0].id)) (S.pers.off ||= []).push({ id: l[0].id, an: 2, sal: l[0].sal * 2, d: S.d }); lendemain(S); }
    assert.strictEqual(Pe.de(S, 'att'), l[0]); assert.strictEqual(S.indemnites.length, n, 'rien à payer'); assert.strictEqual(v.t, t); assert.ok(v.chef); assert.ok(!Pe.attend(S)); assert.ok(S.mail.some(m => m.corps.join(' ').includes(`Tu laisses partir ${v.nom}`))); }
  { const { S, v, l } = cas(); S.pers.bud += 5000; Pe.offrir(S, l[0].id, 2, l[0].sal * 2); assert.match(Pe.repondre(S, 'hausse').mot, /est retirée/); lendemain(S); assert.strictEqual(Pe.de(S, 'att'), v); }
  { const { S, l } = cas(); delete S.pers.att; S.pers.bud = 90000; for (const p of l) Pe.offrir(S, p.id, 2, p.sal * 2); lendemain(S); assert.ok((S.indemnites || []).filter(x => l.some(p => p.id === x.pid)).length === 0, 'pas deux personnes engagées puis congédiées'); assert.strictEqual((S.pers.off || []).length, 0); }
});

test('fin de saison : les contrats qui tombent restent à régler tant que tu n’as pas tranché', () => {
  const S = partie(), l = Pe.equipe(S), c = Pe.contratCoach(S); S.pers.bud = 20000;
  l.forEach((p, n) => { p.an = n < 2 ? 1 : 3; }); c.an = 1; if (S.dep) S.dep.auto = true;
  assert.strictEqual(Pe.finsEte(S).length, 0, 'pas pendant la saison');
  S.ph = 'playoffs'; S.po = [[{ a: S.me, b: (S.me + 1) % 32, w: [1, 2] }]];
  assert.strictEqual(Pe.finsEte(S).length, 0, 'pas pendant mes séries');
  S.po[0][0].w = [1, 4]; assert.strictEqual(Pe.finsEte(S).length, 3);
  S.ph = 'done'; assert.ok(Pe.finsEte(S)[0].chef);
  assert.ok(Pe.prolonger(S, l[0].id).ok); assert.ok(Pe.prolonger(S, 'chef').ok);
  assert.deepStrictEqual(Pe.finsEte(S).map(x => x.id), [l[1].id]);
  S.pers.laisse = S.yr; assert.strictEqual(Pe.finsEte(S).length, 0);
  S.yr++; assert.strictEqual(Pe.finsEte(S).length, 1, 'le choix ne vaut que pour cet été');
});
