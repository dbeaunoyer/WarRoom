const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), C = require('../src/contracts.js'), D = require('../src/draft.js'), F = require('../src/farm.js'), T = require('../src/trade.js'), B = require('../src/bilan.js'), Bz = require('../src/bruit.js'), Sl = require('../src/draftroom.js'), Cr = require('../src/courrier.js'), Ap = require('../src/appels.js'), Re = require('../src/reaction.js'), Ca = require('../src/carriere.js');
const partie = () => { const S = E.newLeague(0); C.assurer(S); D.assurer(S); F.assurer(S); S.ph = 'season'; S.d = 40; S.r = 12; return S; };
const avec = (v, f) => { const r = Math.random; Math.random = typeof v === 'function' ? v : () => v; try { return f(); } finally { Math.random = r; } };
const tri = (S, t) => E.roster(S, t).filter(p => p.p !== 'G').sort((a, b) => E.ovr(b) - E.ovr(a));
const salle = () => { const S = partie(); D.preparer(S); S.ph = 'done'; S.champ = null; assert.ok(D.ouvrir(S, true)); while (!D.auTour(S)) D.pas(S); return S; };

test('un échange est noté à 1, 3 et 5 ans, une seule fois chacun', () => {
  const S = partie(), t = (S.me + 1) % 32, a = tri(S, S.me).at(-1), b = tri(S, t)[0];
  Re.echange(S, { de: t, donnes: [a], recus: [b], choixDonnes: [], choixRecus: [D.choixDe(S, t)[0]] });
  const x = S.dossiers.at(-1); assert.equal(B.lignes(S, 'ech')[0].now, null);
  assert.equal(B.annuel(S), null);
  S.yr += 1; B.annuel(S); assert.equal(x.v[1], 'A'); assert.match(S.mail[0].suj, /recul/); assert.equal(B.annuel(S), null);
  S.yr += 1; B.annuel(S); assert.deepEqual(Object.keys(x.v), ['1']);
  const rep = E.reput(S); S.yr += 1; B.annuel(S); assert.equal(x.v[3], 'A'); assert.ok(E.reput(S) > rep);
  S.yr += 2; B.annuel(S); assert.equal(x.v[5], 'A'); assert.equal(B.global(S).par[0].n, 'A');
});
test('le même échange vu de l’autre côté est mauvais', () => {
  const S = partie(), t = (S.me + 1) % 32, a = tri(S, S.me)[0], b = tri(S, t).at(-1);
  Re.echange(S, { de: t, donnes: [a], recus: [b] }); S.yr++; assert.equal(B.juger(S, S.dossiers.at(-1)).n, 'E');
});
test('signature : le prix d’aujourd’hui décide, et un contrat fini n’est plus revu', () => {
  const S = partie(), p = tri(S, S.me)[3]; p.k.sal = Math.round(C.marche(S, p) / 2); p.k.an = 2; delete p.k.prol;
  Re.signature(S, p.i); S.yr++; B.annuel(S); const x = S.dossiers.at(-1); assert.equal(x.v[1], 'A');
  S.yr += 2; B.annuel(S); assert.equal(x.v[3], undefined);
});
test('repêchage : mes choix, les laissés-passer et l’avis des dépisteurs sont gardés', () => {
  const S = salle(), i = D.disponibles(S)[0].i; D.repecher(S, i, true); D.finir(S); D.fermer(S);
  const l = S.dossiers.filter(x => x.k === 'rep'); assert.ok(l.length); const x = l.find(y => y.i === i); assert.ok(x.apres.length <= 5 && !x.apres.some(j => S.P[j].rep.t === S.me));
  S.ph = 'season'; S.yr = x.yr + 1; const j = B.juger(S, x); assert.match(j.texte, /Choisi/); assert.ok(j.rang >= 1); assert.ok(Array.isArray(B.depisteurs(S)));
});
test('une partie commencée avant garde ses vieux échanges', () => {
  const S = partie(); S.journal = [{ yr: 1, de: 2, donne: tri(S, 2)[0].i, recu: tri(S, S.me)[0].i, cm: null, cl: null, cmId: null, clId: null }]; delete S.dossiers;
  S.yr = 3; assert.equal(B.lignes(S, 'ech').length, 1); assert.ok(B.global(S).n);
});

test('une rumeur crue monte le prix de mon joueur, un mensonge éventé le baisse', () => {
  const S = partie(), p = tri(S, S.me)[2], t = (S.me + 1) % 32, avant = T.vuPar(S, t, p, true).m;
  avec(0, () => Bz.couler(S, 'monte', p.i, 'X')); assert.ok(T.vuPar(S, t, p, true).m > avant);
  S.d += 13; assert.equal(T.vuPar(S, t, p, true).m, avant);
  const c = Bz.credit(S); avec(.99, () => Bz.couler(S, 'monte', p.i, 'X')); assert.ok(T.vuPar(S, t, p, true).m < avant); assert.equal(Bz.credit(S), c - 10);
});
test('la rumeur d’un rival arrive au courriel ; démentir puis échanger coûte cher', () => {
  const S = partie(); S.bruits = []; let m = null; for (let k = 0; k < 60 && !m; k++) m = (n => avec(() => n++ === 0 ? 0 : .5, () => Bz.jour(S)))(0);
  assert.ok(m, 'aucune rumeur'); assert.equal(m.options.length, 3);
  const p = m.joueur != null ? S.P[m.joueur] : null; avec(0, () => Cr.repondre(S, m.id, 0)); assert.equal(m.etat, 'repondu');
  if (p) { const c = Bz.credit(S); p.t = (S.me + 1) % 32; p.ech = S.d; avec(.99, () => Bz.jour(S)); assert.equal(Bz.credit(S), c - 20); }
});
test('au téléphone, un journaliste reçoit mes histoires', () => {
  const S = partie(); S.bloc = [tri(S, S.me)[2].i]; Ap.ouvrir(S, 'media', 0, 'appel');
  const k = S.conv.choix.map(x => x[0]); assert.ok(k.includes('m:gonfle')); assert.ok(k.includes('m:brasse'));
  Ap.repondre(S, 'm:brasse'); assert.ok(S.conv.fini);
});
test('un nom coulé pousse un club devant moi à le prendre', () => {
  let pris = 0;
  for (let k = 0; k < 25; k++) {
    const S = partie(); D.preparer(S); S.ph = 'done'; S.champ = null; D.ouvrir(S, true);
    const m = S.rep.tours.findIndex(t => t.t === S.me); if (m < 5) continue; while (S.rep.n < m - 4) D.pas(S);
    S.piste.vise = {}; const l = S.rep.classe.map(i => S.P[i]).filter(p => p.droits === undefined).sort((a, b) => D.central(b) - D.central(a)), i = l[7].i;
    avec(0, () => Bz.coulerNom(S, i)); assert.equal(Bz.coulerNom(S, i), null);
    while (!D.auTour(S)) D.pas(S); if (S.piste.prises.some(x => x.i === i)) pris++;
    D.finir(S); D.fermer(S); assert.equal(S.piste, undefined);
  }
  assert.ok(pris >= 5, `pris ${pris}`);
});

test('le téléphone au repêchage : l’appel, la cible et l’échange', () => {
  let conclus = 0;
  for (let k = 0; k < 30; k++) { // l'appel ne vient qu'une fois sur deux ou trois
    const S = salle(), a = Sl.preparerAppel(S); assert.equal(Sl.preparerAppel(S), null); if (!a) continue;
    assert.ok(a.reste > 60 && a.reste <= 165); a.etat = 'ligne'; Sl.repondreAppel(S, 'qui'); assert.ok(a.dit != null);
    const n = S.rep.n, r = Sl.repondreAppel(S, 'oui'); if (!r.conclu) continue; conclus++;
    assert.equal(S.rep.tours[n].t, a.t); assert.ok(a.donne.every(id => D.parId(S, id).t === S.me)); assert.equal(S.dossiers.at(-1).k, 'ech');
    if (a.joueur != null) assert.equal(S.P[a.joueur].t, S.me);
    D.pas(S); assert.equal(S.rep.faits.at(-1).i, a.vise); assert.equal(Sl.appelActif(S), null);
  }
  assert.ok(conclus >= 3, `conclus ${conclus}`);
});
