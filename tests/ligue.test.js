const test = require('node:test'), assert = require('node:assert');
const d = '../src/';
const E = require(d + 'engine.js'), C = require(d + 'contracts.js'), D = require(d + 'draft.js'), T = require(d + 'trade.js'), F = require(d + 'farm.js'), L = require(d + 'ligue.js');
const neuve = () => { const S = E.newLeague(0); C.assurer(S); F.assurer(S); D.assurer(S); F.completer(S); return S; };

test('chaque DG garde son bureau', () => {
  const S = L.creer(neuve(), [5]);
  S.confiance = 71; S.mail = [{ id: 'a' }];
  E.chez(S, 5, () => { assert.strictEqual(S.me, 5); assert.notStrictEqual(S.confiance, 71); assert.ok(!S.mail?.length); S.confiance = 33; });
  assert.strictEqual(S.me, 0);
  assert.strictEqual(S.confiance, 71);
  assert.strictEqual(S.mail[0].id, 'a');
  assert.strictEqual(S.bureaux[5].confiance, 33);
  assert.strictEqual(E.chez(S, 9, () => 1), undefined);
});

test('la semaine avance pour les deux, et l’ordinateur ne touche pas à leurs clubs', () => {
  const S = L.creer(neuve(), [5]);
  for (let k = 0; k < 8; k++) L.avancer(S);
  assert.ok(S.r > 20 && S.me === 0);
  const autre = S.bureaux[5];
  for (const b of [S, autre]) { assert.ok(b.art.some(a => a.genre === 'Match'), 'compte rendu'); assert.ok(b.fans >= 0 && b.confiance >= 0); }
  assert.ok(autre.capitaine !== undefined);
  // Aucune offre d'un club humain fabriquée par l'ordinateur
  for (const o of [...S.offres, ...(autre.offres || [])]) assert.ok(o.humain || ![0, 5].includes(o.de));
  // La partie se sauvegarde et se relit avec les deux bureaux
  const relu = E.etendre(JSON.parse(JSON.stringify(E.compacter(S))));
  assert.strictEqual(relu.bureaux[5].confiance, S.bureaux[5].confiance);
});

test('une saison complète à deux se rend jusqu’à la coupe', () => {
  const S = L.creer(neuve(), [5]);
  for (let k = 0; S.ph !== 'done' && k < 60; k++) L.avancer(S);
  assert.strictEqual(S.ph, 'done');
  assert.strictEqual(S.me, 0);
  assert.strictEqual(L.etape(S), 'loterie');
});

test('prêt, délai de 48 heures et date limite', () => {
  const S = L.creer(neuve(), [5]), h = 3600000;
  assert.strictEqual(L.peutAvancer(S, {}, 0).ok, false);
  assert.strictEqual(L.peutAvancer(S, { 0: h, 5: 2 * h }, 3 * h).ok, true);
  assert.strictEqual(L.peutAvancer(S, { 0: h }, 48 * h).ok, false);
  assert.strictEqual(L.peutAvancer(S, { 0: h }, 49 * h).force, true);
  S.r = T.limite(S) - 2;
  assert.strictEqual(L.peutAvancer(S, { 0: h }, 500 * h).attente, 'date-limite');
});

test('un DG offre un échange à l’autre, qui l’accepte', () => {
  const S = L.creer(neuve(), [5]);
  const choix = t => D.choixDe(S, t)[0].id, mien = choix(0), leur = choix(5);
  const r = L.offrir(S, 0, 5, { choix: mien }, { choix: leur });
  assert.strictEqual(r.ok, true, r.raison);
  assert.strictEqual((S.offres || []).length, 0);
  E.chez(S, 5, () => assert.ok(T.accepter(S, r.id)));
  assert.strictEqual(D.parId(S, mien).t, 5);
  assert.strictEqual(D.parId(S, leur).t, 0);
});

test('un DG écrit à l’autre', () => {
  const S = L.creer(neuve(), [5]);
  assert.strictEqual(L.ecrire(S, 0, 5, '', '   ').ok, false);
  assert.strictEqual(L.ecrire(S, 0, 9, 'Salut', 'x').ok, false);
  assert.strictEqual(L.ecrire(S, 0, 5, 'Salut', 'Ton ailier m’intéresse.\n<b>Appelle-moi</b>').ok, true);
  assert.strictEqual(S.me, 0);
  assert.ok(!S.mail?.length);
  const m = S.bureaux[5].mail[0];
  assert.strictEqual(m.vrai, 0);
  assert.deepStrictEqual(m.corps, ['Ton ailier m’intéresse.', '‹b›Appelle-moi‹/b›']);
});

test('la saison morte à deux : loterie, repêchage à tour de rôle, marché, départ', () => {
  const S = L.creer(neuve(), [5]);
  for (let k = 0; S.ph !== 'done' && k < 60; k++) L.avancer(S);
  assert.strictEqual(L.etape(S), 'loterie');
  assert.strictEqual(L.peutAvancer(S, { 0: 1 }, 1e12).ok, false, 'la saison morte attend les deux');
  L.avancer(S);
  assert.strictEqual(S.ph, 'repechage');
  let miens = 0;
  while (L.etape(S) === 'repechage') {
    const t = L.auMicro(S);
    assert.ok([0, 5].includes(t), 'l’ordinateur s’arrête au tour d’un DG');
    assert.strictEqual(L.adjoint(S, t === 0 ? 5 : 0), false, 'pas à la place de l’autre');
    assert.ok(L.adjoint(S, t)); miens++;
  }
  assert.ok(miens >= 2);
  assert.strictEqual(L.etape(S), 'marche');
  L.avancer(S);
  assert.strictEqual(S.ph, 'intersaison');
  assert.strictEqual(S.yr, 2);
  assert.strictEqual(S.me, 0);
  assert.strictEqual(L.etape(S), 'juillet');
  while (L.etape(S) === 'juillet') L.avancer(S);
  assert.strictEqual(L.etape(S), 'depart');
  for (const t of [0, 5]) E.chez(S, t, () => {
    assert.ok(S.bilan.retraites && S.bilan.partis);
    for (const p of E.roster(S, t).filter(p => p.k.an === 0)) C.laisser(S, p.i);
    S.hostiles = [];
    C.completer(S, t);
  });
  for (const t of [0, 5]) assert.deepStrictEqual(L.obstacles(S, t), [], 'club ' + t);
  assert.strictEqual(L.peutAvancer(S, { 0: 1, 5: 1 }, 2).ok, true);
  L.avancer(S);
  assert.strictEqual(S.ph, 'season');
  assert.strictEqual(L.etape(S), 'camp');
  for (let n = 0; n < 4; n++) L.avancer(S);
  assert.strictEqual(L.etape(S), 'semaine');
  L.avancer(S);
  assert.ok(S.r > 0);
});

test('les duels : annoncés, joués, notés et conservés d’une saison à l’autre', () => {
  const S = L.creer(neuve(), [5]);
  const premier = L.prochains(S)[0];
  assert.ok(premier && [premier.h, premier.a].sort().join() === '0,5');
  let annonces = 0, joues = 0;
  for (let k = 0; S.ph === 'season' && k < 60; k++) {
    // La date annoncée est bien celle du calendrier, et le match se joue cette semaine-là
    const etape = L.etape(S), prevus = L.cetteSemaine(S).length, avant = L.saison(S).length;
    L.avancer(S);
    const faits = L.saison(S).length - avant;
    // La semaine de la date limite s'arrête à 8 h : le match attend la fin de la journée
    if (etape === 'semaine' && L.etape(S) !== 'limite') assert.strictEqual(faits, prevus);
    joues += faits;
    if (faits) annonces++;
  }
  assert.ok(joues >= 2 && annonces >= 1);
  assert.ok(S.mail.some(m => /votre match|vos matchs/.test(m.suj)));
  const total = L.duels(S).length;
  for (let k = 0; S.ph !== 'done' && k < 40; k++) L.avancer(S);
  const fin = L.duels(S).length;
  assert.ok(fin >= total);
  L.avancer(S);
  while (L.etape(S) === 'repechage') L.adjoint(S, L.auMicro(S));
  L.avancer(S);
  assert.strictEqual(L.duels(S).length, fin, 'les duels survivent à la nouvelle saison, sans doublon');
});

test('entre DG, une offre à plusieurs éléments déplace tout le lot', () => {
  const S = L.creer(neuve(), [5]);
  const mes = D.choixDe(S, 0).slice(0, 3).map(c => c.id), ses = E.chez(S, 5, () => D.choixDe(S, 5).slice(0, 2).map(c => c.id));
  assert.strictEqual(L.offrir(S, 0, 5, { choix: [...mes, 'x'] }, { choix: ses }).ok, false);
  const r = L.offrir(S, 0, 5, { choix: mes }, { choix: ses });
  assert.ok(r.ok, r.raison);
  E.chez(S, 5, () => assert.ok(T.accepter(S, r.id)));
  assert.ok(mes.every(id => D.parId(S, id).t === 5) && ses.every(id => D.parId(S, id).t === 0));
  assert.strictEqual(E.chez(S, 5, () => S.offres.length), 0);
});

test('date limite à deux : la semaine s’arrête à 8 h, puis une heure à la fois quand les deux sont prêts', () => {
  const T = require('../src/trade.js'), D = require('../src/draft.js'), C = require('../src/contracts.js'), F = require('../src/farm.js'), V = require('../src/room.js');
  const S = F.assurer(C.assurer(E.newLeague(0))); D.assurer(S); F.completer(S); V.assurer(S);
  L.creer(S, [5]);
  for (let n = 0; n < 60 && L.etape(S) !== 'limite'; n++) L.avancer(S);
  assert.strictEqual(L.etape(S), 'limite');
  assert.strictEqual(S.dl.h, 8);
  assert.ok(!L.peutAvancer(S, { 0: 1 }, 1e13).ok && L.peutAvancer(S, { 0: 1, 5: 1 }, 1e13).ok);
  const r = S.r, moi = S.me;
  for (let h = 9; h <= 15; h++) {
    L.avancer(S);
    assert.strictEqual(S.dl.h, h);
    assert.strictEqual(S.me, moi);
    assert.ok(S.r === r);
  }
  assert.ok(S.dl.fini && !T.ouvert(S) && L.etape(S) === 'semaine');
  assert.ok(S.dl.fil.every(f => !/t’appelle/.test(f.texte)) && S.dl.rumeurs.every(f => !/Ton nom/.test(f.texte)));
  L.avancer(S);
  assert.ok(S.r > r);
});
