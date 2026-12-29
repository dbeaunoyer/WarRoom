const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const F = require('../src/farm.js');
const V = require('../src/room.js');
const N = require('../src/negotiation.js');
const T = require('../src/trade.js');

// Les deux courriels ont plusieurs titres
const RETRAIT = /^(Offre retirée|Je passe à autre chose|On oublie ça|Mon offre est tombée|Je dois retirer mon offre|Ça ne tient plus)$/;

test('en saison, la réponse à une offre arrive après le délai annoncé, avec un article', () => {
  const S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S); V.assurer(S);
  const p = E.roster(S, S.me).filter(x => x.k?.an === 1 && !x.k.prol).sort((a, b) => E.ovr(b) - E.ovr(a)).at(-1);
  const d = N.dossier(S, p.i); d.off = { ...d.off, sal: C.marche(S, p) * 2 < C.maximum(S.yr) ? Math.round(C.marche(S, p) * 1.6 / 25) * 25 : C.maximum(S.yr), an: 2 };
  const r = N.envoyer(S, p.i);
  assert.ok(r.ok && r.differe && r.jours >= 1 && r.jours <= 5, JSON.stringify(r));
  assert.ok(!p.k.prol);
  assert.strictEqual(N.envoyer(S, p.i).ok, false);
  for (let n = 0; n < 6 && N.attente(S, p.i); n++) T.jouer(S);
  assert.ok(!N.attente(S, p.i));
  assert.ok(p.k.prol, 'contrat signé');
  assert.ok(S.art.some(a => a.genre === 'Signature'));
});

test('proposer un joueur vedette à la ligue amène des offres tout de suite, une fois par semaine', () => {
  const S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S); V.assurer(S);
  const p = E.roster(S, S.me).filter(x => x.k?.an && !x.k.cl && x.p !== 'G').sort((a, b) => E.ovr(b) - E.ovr(a))[1];
  const r = T.solliciter(S, p.i);
  assert.ok(r.ok, r.raison);
  assert.strictEqual(S.offres.filter(o => o.veut === p.i).length, r.n);
  assert.strictEqual(T.solliciter(S, p.i).ok, false);
});

test('un gardien qui enchaîne les départs est usé, et l’évolution aux deux mois suit les statistiques', () => {
  const S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S); V.assurer(S);
  S.teams[S.me].T.g = 'one';
  const g = S.teams[S.me].L.G[0];
  let max = 0; for (let n = 0; n < 30; n++) { T.jouer(S); max = Math.max(max, S.P[g].ds || 0); }
  assert.ok(max >= 5 || S.P[g].inj, `départs de suite : ${max}`);
  const vus = [];
  let n = 0; while (n++ < 250 && S.ph === 'season') { T.jouer(S); if (S.evol && !vus.includes(S.evol)) vus.push(S.evol); }
  assert.ok(vus.length >= 2, `évaluations : ${vus.length}`);
  assert.ok(S.bilanMi, 'bilan de mi-saison');
  for (const x of vus.flatMap(v => v.l)) assert.ok(x.apres !== x.avant);
  const hauts = S.P.filter(p => p.mi).length, bas = S.P.filter(p => p.baisse).length;
  console.log('hausses', hauts, 'baisses', bas, vus.map(v => v.l.map(x => x.apres - x.avant).join(' ')).join(' | '));
  assert.ok(bas > 0 && hauts > 0);
});

test('aucun match les 24, 25 et 26 décembre, et la ligue joue pendant le mondial junior', () => {
  const S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S); V.assurer(S);
  const jours = [];
  for (let n = 0; n < 250 && S.ph === 'season'; n++) { jours.push(S.d); T.jouer(S); }
  assert.ok(!jours.some(d => d >= 83 && d <= 85), jours.filter(d => d > 75 && d < 95).join(' '));
  assert.ok(jours.some(d => d > 85 && d <= 95), 'des matchs pendant le mondial');
  assert.deepStrictEqual(jours.slice(0, -1), jours.slice(0, -1).map((_, r) => E.jourDe(r)));
});

test('une offre sans réponse amène un rappel, puis un retrait qui refroidit le DG', () => {
  const S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S); V.assurer(S);
  const p = E.roster(S, S.me).filter(x => x.k?.an && !x.k.cl && x.p !== 'G').sort((a, b) => E.ovr(b) - E.ovr(a))[1];
  assert.ok(T.solliciter(S, p.i).n > 0);
  const Ca = require('../src/carriere.js'), o = S.offres[0], avant = Ca.relation(S, o.de);
  // Des blessures en cours de route rendraient l’offre impossible : ce n’est pas ce qu’on vérifie ici
  for (let n = 0; n < 12 && S.offres.some(x => x.id === o.id); n++) { for (const q of S.P) q.inj = 0; T.jouer(S); }
  assert.ok(!S.offres.some(x => x.id === o.id));
  // Si le joueur visé a changé d’équipe, ou si une pièce de l’offre a changé de main (joueur ou choix), l’offre tombe sans message : ce cas ne se teste pas ici
  if (o.donne != null && S.P[o.donne].t !== o.de || o.veut != null && S.P[o.veut].t !== S.me || !T.ouvert(S) || !T.valide(S, o)) return;
  // Le rappel et le retrait s’ajoutent au courriel de l’offre : une conversation, pas trois courriels
  const fil = S.mail.filter(m => m.offre === o.id);
  assert.strictEqual(fil.length, 1, fil.map(m => m.suj).join(' ; '));
  assert.match(fil[0].suj, RETRAIT); assert.ok(fil[0].corps.length >= 2, fil[0].corps.join(' | '));
  assert.ok(Ca.relation(S, o.de) < avant, `${avant} → ${Ca.relation(S, o.de)}`);
});

test('hors Montréal, les journaux et les journalistes sont anglophones', () => {
  const Pr = require('../src/news.js'), mtl = E.newLeague(1), tor = E.newLeague(0);
  assert.strictEqual(mtl.teams[mtl.me].city, 'Montréal');
  for (let n = 0; n < 12; n++) {
    assert.ok(/^(The |Faceoff|Blue Zone)/.test(Pr.publier(tor, { titre: 'x', corps: [] }).media));
    assert.ok(!/^The /.test(Pr.publier(mtl, { titre: 'x', corps: [] }).media));
  }
});

test('les noms complets restent uniques, même après plusieurs repêchages', () => {
  const D = require('../src/draft.js'), S = F.assurer(C.assurer(E.newLeague(0))); D.assurer(S); F.completer(S);
  const doubles = () => S.P.length - new Set(S.P.map(p => `${p.f} ${p.l}`)).size;
  assert.strictEqual(doubles(), 0);
  S.P[5].f = S.P[9].f; S.P[5].l = S.P[9].l;
  const relu = E.etendre(JSON.parse(JSON.stringify(E.compacter(S))));
  assert.strictEqual(relu.P.length - new Set(relu.P.map(p => `${p.f} ${p.l}`)).size, 0);
});

test('un agent libre convoité peut signer ailleurs pendant que son agent réfléchit', () => {
  const N = require('../src/negotiation.js'), S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S); V.assurer(S);
  const p = E.roster(S, 5).sort((a, b) => E.ovr(b) - E.ovr(a))[0]; p.t = -1; p.k = { sal: 0, an: 0, cl: null, ret: [] };
  const d = N.dossier(S, p.i);
  d.off = { ...d.off, sal: C.minimum(S.yr), an: 1 };
  assert.ok(N.risque(S, p, d.off) > N.risque(S, p, { ...d.off, sal: C.maximum(S.yr) }));
  S.offresK = { [p.i]: { jour: S.d, yr: S.yr, t: S.me, off: { ...d.off } } };
  const hasard = Math.random; Math.random = () => 0;
  let r; try { r = N.repondre(S)[0]; } finally { Math.random = hasard; }
  assert.ok(r.perdu, JSON.stringify(r));
  assert.ok(p.t >= 0 && p.t !== S.me);
});

test('un congédiement donne un article, fait réagir les partisans et secoue les joueurs', () => {
  const Re = require('../src/reaction.js'), S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S); V.assurer(S);
  const eff = E.roster(S, S.me); eff.forEach((p, n) => p.moral = n % 2 ? 40 : 85);
  S.fans = 55; S.art = [];
  const r = Re.limogeage(S, 'Untel', 'Unetelle');
  assert.ok(r.monte > 0 && r.baisse > 0, JSON.stringify(r));
  assert.ok(eff[1].moral > 40 && eff[0].moral < 85);
  assert.notStrictEqual(S.fans, 55);
  assert.strictEqual(S.art[0].genre, 'Congédiement');
});

test('un club faible au départ n’entraîne pas de congédiement pendant la reconstruction', () => {
  const Ca = require('../src/carriere.js'), S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S); V.assurer(S);
  S.depart = { t: S.me, yr: S.yr, rang: 28 }; S.confiance = 0; S.ph = 'done';
  assert.strictEqual(Ca.verifier(S), false);
  S.yr += 3;
  assert.strictEqual(Ca.verifier(S), true);
});

test('le courrier apporte un rapport de dépistage classé par région', () => {
  const Cr = require('../src/courrier.js'), D = require('../src/draft.js'), S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S); V.assurer(S); D.assurer(S);
  S.d = 20; Cr.relever(S);
  const m = S.mail.find(x => x.suj === 'Rapport de dépistage par région');
  assert.ok(m, S.mail.map(x => x.suj).join());
  assert.ok(D.REGIONS.filter(r => m.corps.includes(r.toUpperCase())).length >= 3, m.corps.join(' | '));
  const n = S.mail.length; Cr.relever(S);
  assert.strictEqual(S.mail.filter(x => x.suj === m.suj).length, 1);
});

test('les autres clubs congédient parfois leur entraîneur, au plus quatre fois par saison', () => {
  const Co = require('../src/coachs.js'), S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S); V.assurer(S); Co.assurer(S);
  S.r = 30; S.art = [];
  const avant = [...S.bancs];
  for (let n = 0; n < 2000; n++) Co.limogerIA(S);
  assert.strictEqual(S.limoges.l.length, 4);
  assert.ok(S.limoges.l.every(t => t !== S.me && S.bancs[t] !== avant[t]));
  assert.strictEqual(new Set(S.bancs).size, S.bancs.length);
  assert.ok(S.art.some(a => a.genre === 'Congédiement'));
});

test('une formule d’article ne revient pas avant que les autres aient servi', () => {
  const Pr = require('../src/news.js'), S = {}, l = ['a', 'b', 'c', 'd'];
  const vus = Array.from({ length: 40 }, () => Pr.varie(S, 'x', l));
  for (let n = 3; n < vus.length; n++) assert.strictEqual(new Set(vus.slice(n - 3, n + 1)).size, 4, vus.join(''));
});

test('les rumeurs de la date limite ignorent les joueurs prolongés et comptent juste', () => {
  const B = require('../src/backstage.js'), S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S); V.assurer(S);
  const limite = Math.round(S.sched.length * .81), eff = E.roster(S, S.me);
  eff.forEach(p => { p.k.an = 1; delete p.k.prol; });
  const prolonges = eff.filter((p, n) => n % 2); prolonges.forEach(p => p.k.prol = { sal: 5000, an: 4 });
  S.art = []; S.r = limite - 3;
  const hasard = Math.random; let g = 0;
  for (let n = 0; n < 300; n++) { Math.random = () => (g = (g + .137) % 1) * .9; try { B.apres(S, [], 'season'); } finally { Math.random = hasard; } }
  const rumeurs = S.art.filter(a => a.genre === 'Date limite');
  assert.ok(rumeurs.length, 'aucune rumeur');
  for (const a of rumeurs) { const t = [a.titre, ...a.corps].join(' '); assert.ok(!/-\d+ match/.test(t), t); assert.ok(!prolonges.some(p => a.corps[0].includes(`${p.f} ${p.l}`)), t); }
});

test('le chiffre du courrier ne compte que ce qui attend une réponse, même déjà lu', () => {
  const Cr = require('../src/courrier.js'), S = { me: 0, P: [], offres: [], mail: [
    { etat: 'recu', lu: false }, { etat: 'recu', lu: true, choix: ['a'] }, { etat: 'repondu', options: [] }, { etat: 'archive', entrevue: 1 }, { etat: 'recu', offre: 9 }] };
  assert.strictEqual(Cr.aRepondre(S), 1);
});

const partie = () => { const D = require('../src/draft.js'), S = F.assurer(C.assurer(E.newLeague(0))); D.assurer(S); F.completer(S); V.assurer(S); return S; };

test('choix conditionnel : il vaut plus, puis monte d’une ronde si le club qui le cède fait les séries', () => {
  const D = require('../src/draft.js'), T = require('../src/trade.js'), S = partie();
  const c = S.choix.find(x => x.an === S.yr && x.ronde === 2 && x.t === S.me);
  assert.ok(D.conditionnable(S, c) && D.prime(S, c) > 0);
  const de = S.teams.find(t => t.id !== S.me).id, leur = E.roster(S, de).filter(p => p.p !== 'G' && p.k.an)[15];
  const offre = cond => T.evaluer(S, { t: de, miens: [], leurs: [leur.i], cm: [c.id], cl: [], cond, ret: {}, tiers: null }).offert;
  assert.ok(offre([c.id]) > offre([]));
  c.cond = { de: S.me, yr: S.yr }; c.t = de;
  const premier = S.choix.find(x => x.an === S.yr && x.ronde === 1 && x.t === S.me);
  for (let j = 0; j < 400 && S.ph === 'season'; j++) E.finishDay(S);
  const series = S.po[0].some(x => x.a === S.me || x.b === S.me);
  assert.strictEqual(premier.t, series ? de : S.me);
  assert.strictEqual(c.t, series ? S.me : de);
  assert.ok(!c.cond);
});

test('le gardien choisi avant le match obtient le départ, pour ce jour-là seulement', () => {
  const S = partie(), [a, b] = E.gameLines(S, S.me).G, avis = E.conseilGardien(S, S.me);
  assert.deepStrictEqual(avis.gardiens, [a, b]);
  S.teams[S.me].gs = { yr: S.yr, d: S.d, g: b };
  assert.strictEqual(E.gardienPrevu(S, S.me, false), b);
  S.d += 2;
  assert.strictEqual(E.gardienPrevu(S, S.me, false), a);
});

test('club-école : les priorités prennent les premiers rôles, trois au plus', () => {
  const S = partie(), r = F.liste(S, S.me).filter(p => p.p !== 'G' && E.cat(p) === 'F').sort((x, y) => E.ovr(x) - E.ovr(y));
  assert.ok(r.length > 6);
  assert.strictEqual(F.roles(S, S.me).get(r[0].i) === 'vedette', false);
  assert.ok(F.prioriser(S, r[0].i).ok);
  assert.strictEqual(F.roles(S, S.me).get(r[0].i), 'vedette');
  F.prioriser(S, r[1].i); F.prioriser(S, r[2].i);
  assert.strictEqual(F.prioriser(S, r[3].i).ok, false);
});

test('les DG suivent un plan qui ne change pas à chaque été', () => {
  const R = require('../src/carriere.js'), S = partie();
  const plans = S.teams.map(t => R.planDe(S, t.id));
  for (const p of Object.keys(R.PLANS)) assert.ok(plans.includes(p), p);
  R.planifier(S);
  assert.deepStrictEqual(S.teams.map(t => R.planDe(S, t.id)), plans);
});

test('en séries, des joueurs jouent diminués', () => {
  const S = partie(); let vus = 0;
  for (let j = 0; j < 400 && S.ph !== 'done'; j++) { E.finishDay(S); if (S.ph === 'playoffs') vus = Math.max(vus, S.P.filter(p => p.joue).length); }
  assert.ok(vus > 0);
});

test('la priorité du joueur change le prix qu’il demande', () => {
  const S = partie(), eff = E.roster(S, S.me), vues = new Set(S.P.filter(p => p.t >= 0).map(p => N.priorite(p)));
  assert.strictEqual(vues.size, Object.keys(N.PRIORITES).length);
  const p = eff.find(x => N.priorite(x) === 'duree');
  if (p) { const v = N.voulu(S, p, N.dossier(S, p.i)), prix = an => N.exige(S, p, { ...v, an }); assert.ok(prix(1) > prix(v.an) || v.an === 1); }
});

test('camp : des vétérans à l’essai, et l’avis de l’entraîneur donne une formation valide', () => {
  const Cp = require('../src/camp.js'), S = partie();
  Cp.ouvrir(S);
  // Le DG choisit ses invités ; personne ne se présente sans invitation
  assert.strictEqual(S.camp.essais.length, 0);
  S.camp.cand.filter(x => x.etat !== 'non').slice(0, 3).forEach(x => assert.ok(Cp.inviter(S, x.i, 1).ok));
  assert.ok(S.camp.essais.length > 0 && S.camp.essais.every(i => S.P[i].t === -1 && !S.camp.garde.includes(i)));
  for (let j = 0; j < Cp.JOURS; j++) Cp.avancer(S);
  Cp.conseil(S);
  assert.deepStrictEqual(Cp.obstacles(S), []);
  const essai = S.camp.essais[0]; if (!S.camp.garde.includes(essai)) S.camp.garde.push(essai);
  if (!Cp.obstacles(S).length && C.espace(S, S.me) > 3000) { assert.ok(Cp.terminer(S).ok); assert.strictEqual(S.P[essai].t, S.me); }
});

test('l’agent bâtit un dossier : une grosse saison fait monter le prix, une mauvaise le fait baisser', () => {
  const S = partie(), eff = E.roster(S, S.me).filter(p => p.p !== 'G' && E.cat(p) === 'F' && p.age < 32), p = eff[3]; // un vétéran a un prix fixe
  S.P.filter(x => x.p !== 'G').forEach(x => { x.s = [30, 6, 9, 0, 0, 0, 0, 0]; });
  S.r = 30;
  const v = N.voulu(S, p, N.dossier(S, p.i)), prix = pts => { p.s = [30, pts, 0, 0, 0, 0, 0, 0]; return N.exige(S, p, v); };
  assert.ok(prix(35) > prix(15));
  assert.ok(prix(15) >= prix(3));
  p.s = [30, 35, 0, 0, 0, 0, 0, 0];
  assert.ok(N.evaluation(S, p).args.some(a => a.pour && a.texte.includes('35 points')));
});

test('un jeune en saison du tonnerre à sa dernière année peut attendre', () => {
  const S = partie(); S.r = 30;
  S.P.filter(x => x.p !== 'G').forEach(x => { x.s = [30, 6, 9, 0, 0, 0, 0, 0]; });
  const eff = E.roster(S, S.me).filter(p => p.p !== 'G');
  eff.forEach(p => { p.age = 25; p.k.an = 1; delete p.k.prol; p.s = [30, 20, 25, 0, 0, 0, 0, 0]; });
  const attendent = eff.filter(p => N.pari(S, p));
  assert.ok(attendent.length > 0 && attendent.length < eff.length);
  assert.strictEqual(N.envoyer(S, attendent[0].i).raison, N.PARI);
  S.r = 60;
  assert.ok(!N.pari(S, attendent[0]));
});

test('échanges : un vendeur brade ses locations, un acheteur les paie, un boulet ne passe pas seul', () => {
  const S = partie(); S.r = 40;
  const rang = E.table(S).map(x => x.t).filter(t => t !== S.me), bas = rang.at(-1), haut = rang[0];
  assert.strictEqual(T.situation(S, haut), 'acheteur');
  assert.strictEqual(T.situation(S, bas), 'vendeur');
  const veteran = t => { const p = E.roster(S, t).filter(x => x.p !== 'G')[0]; p.age = 33; p.k.an = 1; delete p.k.prol; delete p.demande; return p; };
  const a = veteran(bas), b = veteran(haut);
  assert.ok(T.vuPar(S, bas, a, false).m < 1 && T.vuPar(S, haut, b, false).m >= 1);
  assert.ok(T.vuPar(S, haut, a, true).m > T.vuPar(S, bas, a, true).m);
  const x = E.roster(S, S.me).filter(p => p.p !== 'G')[8];
  assert.strictEqual(T.boulet(S, x) > 0, C.coup(x) > C.marche(S, x) * 1.3);
  x.k.sal = C.marche(S, x) * 3; x.k.an = 5; x.k.ret = [];
  const r = T.evaluer(S, { t: bas, miens: [x.i], leurs: [a.i], cm: [], cl: [], ret: {}, tiers: null });
  if (!r.raison) assert.ok(!r.accepte && r.motifs.some(m => m.includes('boulet')), JSON.stringify(r.motifs));
});

test('courrier : sans réponse le message tombe, et le journaliste ignoré s’en souvient', () => {
  const M = require('../src/courrier.js'), S = partie();
  S.mail = [{ id: 1, yr: S.yr, d: S.d, de: 'Julie Fontaine', role: 'Le Continent sportif', etat: 'recu', entrevue: 0, fin: S.d + 5 },
    { id: 2, yr: S.yr, d: S.d, de: 'Un joueur', role: 'Joueur', etat: 'recu', options: [['Oui', 1, 'ok']], pour: E.roster(S, S.me)[0].i }];
  S.courrier = { vu: {}, n: 2, entrevue: S.d, tuyau: S.d };
  assert.strictEqual(M.aRepondre(S), 2);
  M.relever(S);
  assert.ok(M.reste(S, S.mail.find(m => m.id === 2)) === 7);
  S.d += 8; M.relever(S);
  assert.ok([1, 2].every(id => S.mail.find(m => m.id === id).etat === 'expire'));
  assert.ok(M.relationPresse(S, 'Julie Fontaine') < 0);
});

test('contacts et appels : chaque liste se remplit, et une offre se conclut au téléphone', () => {
  const A = require('../src/appels.js'), S = partie();
  for (const g of Object.keys(A.GROUPES)) { const l = A.contacts(S, g); if (g !== 'agents') assert.ok(l.length > 0, g); }
  const autre = S.teams.find(t => t.id !== S.me).id;
  for (const type of ['dg', 'joueur', 'media']) {
    const c = A.ouvrir(S, type, type === 'dg' ? autre : type === 'joueur' ? E.roster(S, S.me)[3].i : 0);
    assert.ok(c.lignes.length && c.choix.length, type);
    A.repondre(S, c.choix[0][0]);
    assert.ok(S.conv.lignes.length >= 3, type);
  }
  for (let k = 0; k < 40 && !S.offres?.length; k++) T.proposer(S);
  const o = S.offres[0]; A.ouvrir(S, 'dg', o.de, 'appel', o.id);
  A.repondre(S, 'off:oui');
  assert.ok(S.conv.fini && !S.offres.some(x => x.id === o.id));
});

test('journalistes : chaque message a son effet', () => {
  const A = require('../src/appels.js'), S = partie();
  S.bloc = [E.roster(S, S.me)[5].i];
  E.roster(S, S.me)[6].k.an = 1; delete E.roster(S, S.me)[6].k.prol;
  const appel = code => { S.appelsPresse = {}; A.ouvrir(S, 'media', 0); assert.ok(S.conv.choix.some(x => x[0] === code), code); const v = { ...S.conv.vise }; A.repondre(S, code); assert.ok(S.conv.fini); return v; };
  let v = appel('m:defendre');
  assert.ok(S.P[v.bas].moral > 70 - 30);
  v = appel('m:dementir');
  assert.ok(!S.bloc.includes(v.vise));
  appel('m:vestiaire');
  v = appel('m:agent');
  const p = S.P[v.contrat], d = N.dossier(S, p.i), x = S.pression[p.i].x, avec = N.exige(S, p, d.off);
  delete S.pression[p.i];
  assert.ok(x < 1 ? avec <= N.exige(S, p, d.off) : avec >= N.exige(S, p, d.off));
});

test('les contacts se souviennent : l’historique se garde et la dernière réplique revient', () => {
  const A = require('../src/appels.js'), S = partie(), t = S.teams.find(x => x.id !== S.me).id;
  A.ouvrir(S, 'dg', t); A.repondre(S, 'dg:salut');
  assert.strictEqual(A.historique(S, S.conv).length, 1);
  S.d += 10;
  const c = A.ouvrir(S, 'dg', t);
  assert.ok(['T’appelles souvent ces temps-ci, ça me va.', 'Rebonjour, voisin.'].includes(c.lignes[0][1]));
});

test('gardien retiré : un absent dans la liste du patineur de plus ne plante pas le match', () => {
  const S = partie(), t = S.teams[S.me];
  const habilles = new Set([...t.L.F.flat(), ...t.L.D.flat()]);
  const absent = E.roster(S, S.me).find(p => p.p !== 'G' && !habilles.has(p.i));
  absent.inj = 10; t.L.SX = [[absent.i]];
  const m = new E.Match(S, S.me, (S.me + 1) % S.teams.length, false), s = m.sd[0];
  s.pulled = true;
  for (let n = 0; n < 50; n++) assert.ok(m.ice(s, 5, 5).every(i => s.b[i]));
});

test('un gardien débordé est chassé, et la défaite va à celui qui a donné le but gagnant', () => {
  const S = partie(), m = new E.Match(S, 0, 1, false), s = m.sd[0], partant = s.g;
  m.sd[1].sc = 4; s.b[partant][5] = 5; s.b[partant][4] = 15;
  // L'entraîneur lui laisse parfois une chance : la décision se reprend à chaque but
  let essais = 0; while (!s.chasse && essais++ < 60) m.chasser(0);
  assert.notStrictEqual(s.g, partant);
  assert.ok(m.log.some(l => /est chassé après/.test(l.x)));
  m.chasser(0); // une seule fois par match
  assert.strictEqual(m.log.filter(l => /est chassé après/.test(l.x)).length, 1);
});

test('échauffement : le blessé sort des feuilles de match et son remplaçant y entre', () => {
  const S = partie(); let vu = false;
  for (let n = 0; n < 600 && !vu; n++) {
    const m = new E.Match(S, 0, 1, false), x = (m.inj || [])[0];
    if (!x) continue;
    vu = true;
    for (const s of m.sd) { assert.ok(!s.b[x[0]]); assert.ok([...s.L.F.flat(), ...s.L.D.flat()].every(i => s.b[i])); }
    m.run();
  }
  assert.ok(vu);
});

test('punitions du règlement : gardien remplacé au cachot, jeu à 4 contre 4, nouveaux motifs', () => {
  const S = partie(); let gardien = false, quatre = false; const motifs = new Set();
  for (let r = 0; r < 300; r++) {
    const m = new E.Match(S, r % 32, (r + 1) % 32, false).run();
    for (const p of m.pens) motifs.add(p[4]);
    for (const l of m.log) { if (/punition du gardien/.test(l.x)) gardien = true; if (/4 contre 4/.test(l.x)) quatre = true; }
  }
  assert.ok(gardien && quatre);
  for (const w of ['rondelle par-dessus la baie vitrée', 'avoir retenu le bâton', 'obstruction sur le gardien', 'assaut']) assert.ok(motifs.has(w), w);
});

test('après un coup salaud, le coupable est visé au prochain match entre les deux clubs', () => {
  const S = partie(), h = 0, a = 1;
  const coupable = E.roster(S, a).find(p => S.teams[a].L.F[0].includes(p.i)), victime = S.teams[h].L.F[0][0];
  coupable.compte = { t: h, v: victime, yr: S.yr };
  const m = new E.Match(S, h, a, false);
  assert.ok(m.log.some(l => /n’ont pas oublié le geste/.test(l.x)));
  assert.ok(m.chaud > 0);
  m.run();
  assert.ok(!m.cible, 'quelqu’un est allé le chercher');
  const autre = new E.Match(S, 2, a, false);
  assert.ok(!autre.cible, 'les autres clubs n’ont rien contre lui');
});

test('la durée demandée dépend de l’âge, de la cote et du joueur', () => {
  const S = partie(), C = require('../src/contracts.js'), l = S.P.filter(p => p.t >= 0 && p.k);
  const durees = f => new Set(l.filter(f).map(C.dureeVoulue));
  for (const d of durees(p => p.age <= 25 && E.ovr(p) < 80 && (p.pot || 0) < 86)) assert.ok(d === 2 || d === 3);
  for (const d of durees(p => p.age <= 25 && E.ovr(p) >= 80)) assert.strictEqual(d, 6);
  assert.ok(durees(p => p.age >= 26 && p.age <= 29).size >= 3);
  for (const d of durees(p => p.age >= 33)) assert.ok(d === 1 || d === 2);
});

test('le rapport de progression arrive au courrier, pas dans les articles', () => {
  const S = partie(), Co = require('../src/courrier.js');
  const avant = (S.art || []).length;
  Co.developpement(S, 'Qui monte, qui recule chez les Testeurs', ['En hausse : A.']);
  assert.ok(S.mail.some(m => /Qui monte/.test(m.suj)));
  assert.strictEqual((S.art || []).length, avant);
});

test('après la date limite, le capitaine ne réclame plus de renfort', () => {
  const S = partie(), R = require('../src/recits.js'), T = require('../src/trade.js');
  const cap = E.roster(S, S.me)[0];
  S.evt = { type: 'capitaine', a: cap.i, d: S.d, titre: 't', texte: 't', choix: ['a', 'Je vais chercher du renfort.', 'c'] };
  R.ajuster(S);
  assert.ok(!S.evt.tard, 'avant la date limite, rien ne change');
  S.r = T.limite(S);
  R.ajuster(S);
  assert.ok(S.evt.tard && !S.evt.choix.some(c => /chercher du renfort/.test(c)));
  R.regler(S, 1);
  assert.strictEqual(S.evt, null);
  assert.strictEqual(S.renfort, undefined);
});

test('les anciens noms de trophées sont remplacés une fois', () => {
  const Trophees = require('../src/trophees.js');
  const S = { aw: [['Trophée Art Rose', 0, '', '']], awc: [['Coupe Stanford', 'x', '', '', 0]], P: [{ fil: [[2027, 'Champion de la Coupe Stanford']] }, {}] };
  assert.equal(Trophees.renommer(S), true);
  assert.deepEqual([S.aw[0][0], S.awc[0][0], S.P[0].fil[0][1]], ['Trophée du Marqueur', 'Coupe War Room', 'Champion de la Coupe War Room']);
  assert.equal(Trophees.renommer(S), false);
});

test('le recruteur-chef reste prudent sur un espoir jamais vu', () => {
  const E = require('../src/engine.js'), D = require('../src/draft.js'), Salle = require('../src/draftroom.js');
  const S = require('../src/contracts.js').assurer(E.newLeague(0)); D.assurer(S);
  const p = S.P[S.classe[0]];
  p.vu = 0; const peu = D.motChef(S, p, Salle.profil(p));
  assert.equal(peu.avis, 'à revoir'); assert.ok(!/points forts/.test(peu.texte));
  p.vu = 100; const bien = D.motChef(S, p, Salle.profil(p));
  assert.ok(/points forts/.test(bien.texte) && /À travailler/.test(bien.texte) && bien.avis !== 'à revoir');
});

test('le bilan de l’entre-saison note mieux un renfort qu’une perte', () => {
  const E = require('../src/engine.js'), D = require('../src/draft.js'), Re = require('../src/reaction.js');
  require('../src/trade.js');
  const note = faire => {
    const S = require('../src/contracts.js').assurer(E.newLeague(0)); D.assurer(S); S.ete = Re.photo(S);
    faire(S); return Re.bilanEte(S);
  };
  const tri = (S, f) => S.P.filter(f).sort((a, b) => E.ovr(b) - E.ovr(a));
  const mieux = note(S => tri(S, p => p.t === 5).slice(0, 3).forEach(p => p.t = S.me));
  const pire = note(S => tri(S, p => p.t === S.me && p.p !== 'G').slice(0, 3).forEach(p => p.t = 5));
  assert.ok(mieux.score > pire.score && mieux.ete.note !== pire.ete.note);
  assert.ok(pire.ete.dep !== 'personne' && mieux.ete.arr !== 'personne');
});

test('en ligue, chaque DG a son bilan de l’entre-saison et reçoit ses appels', () => {
  const E = require('../src/engine.js'), D = require('../src/draft.js'), L = require('../src/ligue.js'), A = require('../src/appels.js');
  const S = require('../src/contracts.js').assurer(E.newLeague(0)); require('../src/farm.js').assurer(S); D.assurer(S); require('../src/farm.js').completer(S); require('../src/room.js').assurer(S); L.creer(S, [5]);
  S.ph = 'done'; L.avancer(S);
  for (const t of [0, 5]) E.chez(S, t, () => assert.ok(S.ete?.r.length > 15));
  S.ph = 'season'; L.avancer(S);
  for (const t of [0, 5]) E.chez(S, t, () => { assert.ok(S.reac?.ete?.note); assert.ok(!S.ete); });
  const vedette = S.P.filter(p => p.t === S.me).sort((a, b) => E.ovr(b) - E.ovr(a))[0];
  S.offres = [{ id: 1, de: 7, veut: vedette.i, donne: null }]; S.ph = 'season';
  assert.equal(A.sonnerie(S)?.id, 1);
  // Lue au courriel ou ouverte sur la table : pas d'appel pour la même offre
  S.mail = [{ id: 1, offre: 1, eq: 7, yr: S.yr, lu: false }]; assert.equal(A.sonnerie(S)?.id, 1);
  S.mail[0].lu = true; assert.equal(A.sonnerie(S), null);
  S.mail[0].lu = false; A.voir(S, S.offres[0]); assert.equal(A.sonnerie(S), null); assert.equal(S.mail[0].lu, true);
});

test('le cahier d’avant-saison paraît une fois, avant le premier match', () => {
  const E = require('../src/engine.js'), N = require('../src/news.js');
  const S = require('../src/contracts.js').assurer(E.newLeague(0));
  const n = N.avantSaison(S);
  assert.ok(n >= 3 && S.art.length === n && /pronostics/.test(S.art[0].titre));
  assert.equal(N.avantSaison(S), 0);
  assert.ok(S.art.every(a => a.corps.every(x => x && !/undefined|NaN/.test(x))));
});
