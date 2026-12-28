const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const D = require('../src/draft.js');
const Trade = require('../src/trade.js');

const partie = i => D.assurer(C.assurer(E.newLeague(i % 8)));
const finir = S => { for (let i = 0; i < 200 && S.ph !== 'done'; i++) Trade.jouer(S); };

test('chaque équipe commence avec sept choix par année sur trois ans', () => {
  const S = partie(0);
  assert.strictEqual(S.choix.length, 32 * 7 * 3);
  for (const t of S.teams) assert.strictEqual(D.choixDe(S, t.id).length, 21);
});

test('repêchage : 224 sélections, loterie réservée aux exclus des séries, choix échangés respectés', () => {
  for (let n = 0; n < 2; n++) {
    const S = partie(n);
    finir(S);
    const cede = S.choix.find(c => c.an === 1 && c.ronde === 1 && c.t === S.me), autre = (S.me + 1) % 8;
    if (cede) cede.t = autre;
    const series = new Set(S.po[0].flatMap(s => [s.a, s.b]));
    assert.ok(D.ouvrir(S));
    for (const t of S.rep.loterie) assert.ok(!series.has(t));
    assert.strictEqual(S.rep.tours.length, 224);
    assert.strictEqual(S.rep.tours[31].orig, S.champ, 'le champion choisit dernier en 1re ronde');
    if (cede) assert.strictEqual(S.rep.tours.find(t => t.ronde === 1 && t.orig === S.me).t, autre);
    while (!D.termine(S)) { assert.ok(D.auTour(S)); assert.ok(D.repecher(S, D.disponibles(S)[0].i)); }
    assert.strictEqual(new Set(S.rep.faits.map(f => f.i)).size, 224);
    assert.ok(D.fermer(S));
    D.assurer(S);
    assert.ok(S.choix.every(c => c.an >= 2));
    assert.strictEqual(S.choix.length, 32 * 7 * 3);
  }
});

test('un espoir signé rejoint l’effectif avec un contrat d’entrée', () => {
  const S = partie(0);
  finir(S); D.ouvrir(S); D.finir(S);
  const p = D.espoirs(S, S.me).find(p => !(p.k?.an > 0) && !p.hes && !p.refus); // un espoir revenu du junior a déjà son contrat
  assert.ok(p, 'au moins un espoir');
  const n = E.roster(S, S.me).length;
  assert.ok(D.signer(S, p.i).ok);
  assert.strictEqual(E.roster(S, S.me).length, n + 1);
  assert.strictEqual(p.k.type, 'ELC');
  assert.strictEqual(p.k.an, p.age <= 21 ? 3 : p.age <= 23 ? 2 : 1, `à ${p.age} ans`);
});

test('échanger un choix seul ou avec un joueur', () => {
  const S = partie(0);
  const sien = D.choixDe(S, 1).find(c => c.ronde === 7), mien = D.choixDe(S, S.me).find(c => c.ronde === 1);
  const r = Trade.soumettre(S, null, null, undefined, { mien: mien.id, leur: sien.id });
  assert.strictEqual(r.reponse, 'oui');
  assert.strictEqual(mien.t, 1);
  assert.strictEqual(sien.t, S.me);
  const vedette = E.roster(S, 2).filter(p => p.p !== 'G').sort((a, b) => E.ovr(b) - E.ovr(a))[0];
  const petit = D.choixDe(S, S.me).filter(c => c.ronde === 7)[0];
  assert.strictEqual(Trade.soumettre(S, null, vedette.i, undefined, { mien: petit.id }).reponse, 'non');
  assert.strictEqual(vedette.t, 2);
});

test('le dépistage resserre les évaluations au fil de la saison', () => {
  const S = partie(0);
  assert.strictEqual(S.classe.length, 244);
  const cible = S.classe.map(i => S.P[i]).find(p => p.region === 3);
  assert.strictEqual(D.rapport(S, cible).connu, 0);
  assert.ok(D.suivre(S, cible.i).ok);
  // Tôt dans la saison, tes dépisteurs connaissent surtout le coin où ils travaillent ; plus tard, ils ont fait le tour
  const Dp = require('../src/depistage.js'), pays = new Set();
  for (let j = 0; j < 10; j++) { S.d = j * 2; D.depister(S); for (const s of S.scouts) if (Dp.present(S, s)) pays.add(Dp.LIEUX[s.ville].pays); }
  const tot = visite => { const l = S.classe.map(i => S.P[i]).filter(p => p !== cible && pays.has(Dp.LIEUX[p.lieu].pays) === visite); return l.reduce((s, p) => s + D.rapport(S, p).connu, 0) / l.length; };
  assert.ok(pays.size && pays.size < Dp.PAYS_DEP.length); assert.ok(tot(true) > tot(false) * 1.3, `${tot(true)} ${tot(false)}`);
  finir(S);
  assert.ok(D.rapport(S, cible).connu > .5, 'joueur suivi mieux connu');
  // En moyenne : un espoir isolé peut être vu par hasard pendant une tournée
  const region = r => S.classe.map(i => S.P[i]).filter(p => p.region === r && p !== cible);
  const moyen = r => region(r).reduce((s, p) => s + D.rapport(S, p).connu, 0) / region(r).length;
  assert.ok(moyen(0) > .3 && D.rapport(S, cible).connu > moyen(3));
  const couvert = region(0)[0];
  couvert.vu = 100;
  const r = D.rapport(S, couvert);
  assert.ok(!r.potentiel.includes(' à ') || r.potentiel.startsWith('à peine'), r.potentiel);
  assert.ok(r.avis.length >= 1 && r.avis.length <= 3, 'seulement ceux qui l’ont vu');
  assert.strictEqual(r.faiblesses.length, 2);
});

test('au plus cinq joueurs suivis', () => {
  const S = partie(0);
  for (let n = 0; n < 5; n++) assert.ok(D.suivre(S, S.classe[n]).ok);
  assert.strictEqual(D.suivre(S, S.classe[5]).ok, false);
});

test('les joueurs actifs ont un potentiel, avec de la marge chez les jeunes', () => {
  const S = partie(0);
  for (const p of S.P.filter(p => p.t >= 0)) {
    assert.ok(p.pot >= E.ovr(p));
    if (p.age > 27) assert.strictEqual(p.pot, E.ovr(p));
    assert.match(D.lettre(p), /^[A-E]$/);
  }
  assert.ok(S.P.some(p => p.t >= 0 && p.age <= 24 && p.pot > E.ovr(p)));
  assert.strictEqual(D.potentiels(S), 0);
});

test('les suivis sont limités et un joueur suivi est mieux connu', () => {
  const S = partie(0);
  D.preparer(S);
  const [a, ...autres] = S.classe;
  assert.ok(D.suivre(S, a).ok);
  autres.slice(0, D.MAX_SUIVIS - 1).forEach(i => assert.ok(D.suivre(S, i).ok));
  assert.strictEqual(D.suivre(S, autres[D.MAX_SUIVIS]).ok, false);
  S.scouts.forEach(s => s.region = S.P[a].region);
  D.depister(S);
  assert.ok(S.P[a].vu > 1.2);
});

test('les retours sur les échanges ne se mêlent pas aux espoirs suivis', () => {
  const E = require('../src/engine.js'), D = require('../src/draft.js'), R = require('../src/reaction.js'), S = E.newLeague(0);
  D.assurer(S);
  const cible = S.classe[0];
  D.suivre(S, cible);
  R.suivre(S, { de: 1, donnes: [E.roster(S, 0)[20]], recus: [E.roster(S, 1)[20]] });
  assert.deepStrictEqual(S.suivis, [cible]);
  // Une partie déjà abîmée se répare toute seule
  S.suivis.push({ yr: S.yr, d: 3, de: 2, recu: [], donne: [], cr: 0, cd: 0 });
  D.potentiels(S);
  assert.deepStrictEqual(S.suivis, [cible]);
  assert.strictEqual(S.retro.length, 2);
});

test('le tout premier choix est un vrai espoir, et ma liste ne met pas un potentiel faible en tête quand je connais tout le monde', () => {
  const E = require('../src/engine.js'), C = require('../src/contracts.js'), F = require('../src/farm.js'), D = require('../src/draft.js');
  let premiers = 0;
  for (let n = 1; n <= 8; n++) {
    const S = C.assurer(E.newLeague(0)); F.assurer(S); D.assurer(S); F.completer(S); S.ph = 'done'; S.r = S.sched.length; S.po = null; S.champ = 1; D.ouvrir(S);
    const pots = S.rep.classe.map(i => S.P[i].pot).sort((a, b) => b - a); S.rep.tours[0].t = 5; D.choisirAuto(S);
    const p = S.P[S.rep.faits[0].i]; if (p.pot >= pots[9]) premiers++;
    // À avis égal, le potentiel l'emporte sur la cote d'aujourd'hui
    const [a, b] = S.rep.classe.map(i => S.P[i]).filter(q => q.droits === undefined && E.ovr(q) <= 74); a.pot = 88; b.pot = 72; a.cen = b.cen = 0; assert.ok(D.central(a) > D.central(b));
  }
  assert.ok(premiers >= 7, `${premiers} sur 8`);
});

test('un repêchage commencé avant la 3.56 est corrigé une seule fois, sans toucher à mes choix', () => {
  const E = require('../src/engine.js'), C = require('../src/contracts.js'), F = require('../src/farm.js'), D = require('../src/draft.js');
  const S = C.assurer(E.newLeague(0)); F.assurer(S); D.assurer(S); F.completer(S); S.ph = 'done'; S.r = S.sched.length; S.po = null; S.champ = 1; D.ouvrir(S, true);
  S.rep.tours[2].t = S.me; delete S.rep.v;
  // Les anciens choix : les pires de la cuvée, et le mien
  const pire = S.rep.classe.map(i => S.P[i]).sort((a, b) => a.pot - b.pot).slice(0, 6), mien = pire[2];
  pire.forEach((p, k) => { const t = S.rep.tours[k]; p.droits = t.t; p.rep = { an: 2026 + S.yr, rang: k + 1, t: t.t, ronde: 1 }; S.rep.faits.push({ n: ++S.rep.n, ronde: 1, t: t.t, i: p.i }); });
  const echange = pire[4]; echange.droits = S.me;
  assert.equal(D.corriger(S), 4); assert.equal(S.rep.n, 6); assert.deepEqual(S.rep.faits.map(f => f.n), [1, 2, 3, 4, 5, 6]);
  assert.equal(S.rep.faits[2].i, mien.i); assert.equal(mien.droits, S.me); assert.equal(S.rep.faits[4].i, echange.i); assert.equal(echange.droits, S.me);
  assert.equal(pire[0].droits, undefined); assert.equal(pire[0].rep, undefined); assert.ok(S.P[S.rep.faits[0].i].pot > pire[0].pot + 5);
  assert.equal(S.rep.classe.filter(i => S.P[i].droits !== undefined).length, 6); assert.equal(D.corriger(S), 0);
});

test('à deux points de potentiel près, la projection décide de l’ordre de ma liste, pas la cote du moment', () => {
  const D = require('../src/draft.js'); assert.ok(D.PRET <= .1);
  const src = require('node:fs').readFileSync(__dirname + '/../src/ui.js', 'utf8');
  assert.match(src, /if \(quoi === 'voir'\) ficheEspoir\(P\(\+k\)\)/, 'toucher un espoir au repêchage ouvre sa fiche');
});

test('les trois premiers choix de potentiel D ou E du dernier repêchage remontent, une seule fois', () => {
  const E = require('../src/engine.js'), C = require('../src/contracts.js'), F = require('../src/farm.js'), D = require('../src/draft.js'), Po = require('../src/potentiel.js');
  for (const ferme of [false, true]) {
    const S = C.assurer(E.newLeague(0)); F.assurer(S); D.assurer(S); F.completer(S); S.ph = 'done'; S.r = S.sched.length; S.po = null; S.champ = 1; D.ouvrir(S, true);
    S.rep.tours[1].t = S.me; S.rep.classe.forEach(i => { S.P[i].vu = 100; });
    const faible = S.rep.classe.map(i => S.P[i]).filter(p => /[DE]/.test(Po.vu(S, p).lettre)).sort((a, b) => a.pot - b.pot);
    D.choisirAuto(S); D.repecher(S, faible[0].i, true); D.repecher(S, faible[1].i, true); D.finir(S); if (ferme) D.fermer(S);
    const lettres = new Map(S.P.filter(p => p.rep?.rang > 3).map(p => [p.i, p.pot])), l = D.corrigerTete(S);
    assert.ok(l.some(p => p.i === faible[0].i)); assert.match(Po.vu(S, faible[0]).lettre, /[AB]/); assert.ok(faible[0].pot >= 80 && faible[0].pot <= 88);
    for (const [i, pot] of lettres) assert.equal(S.P[i].pot, pot); assert.deepEqual(D.corrigerTete(S), []);
  }
});

test('une partie neuve n’a aucun potentiel à corriger', () => {
  const E = require('../src/engine.js'), C = require('../src/contracts.js'), F = require('../src/farm.js'), D = require('../src/draft.js');
  const S = C.assurer(E.newLeague(3)); F.assurer(S); D.assurer(S); F.completer(S); require('../src/parcours.js').assurer(S);
  assert.deepEqual(D.corrigerTete(S), []);
});
