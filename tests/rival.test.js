const { test } = require('node:test'), assert = require('node:assert/strict');
const g = '../src/', E = require(g + 'engine.js'), Ri = require(g + 'rival.js'), Po = require(g + 'poste.js'), Vi = require(g + 'vision.js'), V = require(g + 'room.js'), C = require(g + 'contracts.js'), F = require(g + 'farm.js'), Ca = require(g + 'carriere.js'), D = require(g + 'draft.js');
const neuve = (me = 4) => { const S = F.assurer(C.assurer(E.newLeague(me))); V.assurer(S); Ca.assurer(S); D.assurer(S); return S; };
const avec = (t = 7) => { const S = neuve(); S.r = 10; S.d = 25; Ri.nouveau(S, t, 'Test.'); return S; };
const coup = (S, k) => { assert.ok(Ri.lancer(S, S.rival, k), k); return Ri.attend(S); };

test('les accrochages font un rival, un seul à la fois', () => {
  const S = neuve(); Ri.accrocher(S, 7, 2, 'a'); assert.ok(!S.rival); Ri.accrocher(S, 7, 2, 'b'); assert.equal(S.rival.t, 7); assert.equal(S.rival.nom, Ca.nomDG(7, S));
  Ri.accrocher(S, 9, 5, 'c'); assert.equal(S.rival.t, 7); const x = S.rival.chaud; Ri.accrocher(S, 7, 1, 'd', 1); assert.ok(S.rival.chaud > x); assert.equal(Ri.fiche(S).vol, 1); assert.equal(Ri.fiche(S).h[0].t, 'd');
  const L = neuve(); L.ligue = { humains: [4] }; Ri.accrocher(L, 7, 9, 'x'); Ri.jour(L, []); assert.ok(!L.rival, 'pas de rival dans une ligue à plusieurs');
});
test('sans accrochage, un voisin devient le rival en cours de saison', () => { const S = neuve(); S.r = 10; Ri.jour(S, [], 'season'); assert.ok(!S.rival); S.r = 30; Ri.jour(S, [], 'season'); assert.ok(S.rival && S.rival.t !== S.me); });
test('chaque coup propose des réponses qui changent vraiment quelque chose', () => {
  for (const k of Object.keys(Ri.COUP)) for (let n = 0; n < 4; n++) {
    const S = avec(); S.rival.yr = 0; for (let i = 0; i < 4; i++) Ri.accrocher(S, 7, 0, `h${i}`); const p = E.roster(S, 4).sort((a, b) => E.ovr(b) - E.ovr(a))[0]; p.k.an = 1; delete p.k.prol;
    const x = coup(S, k), c = x.choix[n]; if (!c) continue; const r = Ri.repondre(S, c.k); assert.ok(r.texte); assert.equal(Ri.attend(S), null); assert.equal(Ri.repondre(S, c.k), null);
    if (k === 'treve' && c.k === 'oui') assert.ok(!S.rival);
  }
});
test('le joueur visé coûte plus cher, et le rival tient parole l’été', () => {
  const S = avec(), p = E.roster(S, 4).filter(p => p.p !== 'G').sort((a, b) => E.ovr(b) - E.ovr(a))[0]; for (const q of E.roster(S, 4)) q.k.an = 3; p.k.an = 1; delete p.k.prol;
  const avant = C.demande(S, p, 3, null), x = coup(S, 'vise'); assert.equal(x.i, p.i); assert.ok(C.demande(S, p, 3, null) > avant); Ri.repondre(S, 'rien');
  S.yr++; S.ph = 'intersaison'; Ri.ete(S); assert.ok(Ri.viseEte(S)); p.age = 29; p.k.an = 0; E.roster(S, 7).forEach(q => { q.k.sal = 900; });
  Ca.viser(S); const h = S.hostiles.find(h => h.i === p.i); assert.equal(h.t, 7); assert.ok(h.libre, 'autonome : aucune compensation'); assert.ok(!C.enSuspens(S, p), 'on égale ou on le laisse partir'); const n4 = S.choix.filter(c => c.t === 4).length;
  C.laisser(S, p.i); assert.ok(!S.hostiles.length); assert.equal(p.t, 7); assert.equal(S.rival.vol, 1); assert.equal(S.choix.filter(c => c.t === 4).length, n4); p.t = -1; S.jf = { yr: S.yr, h: 12, offres: {}, rivaux: {}, resultats: {} };
  S.jf.offres[p.i] = { 4: { sal: 5000, an: 4 } }; let n = 0; while (!S.jf.doubl && n++ < 80) { const o = Ri.doubler(S); if (o) { assert.equal(o.t, 7); assert.ok(o.sal > 5000); } } assert.equal(S.jf.doubl, p.i); assert.equal(Ri.doubler(S), null, 'une fois par été');
});
test('un pari se règle au prochain match entre les deux clubs', () => {
  const S = avec(); coup(S, 'pari'); assert.ok(Ri.repondre(S, 'choix')); const c = S.choix.find(c => c.an === S.yr + 1 && c.ronde === 4 && c.orig === 7); S.rival.proch = 999;
  Ri.jour(S, [{ h: 4, a: 7, s: [3, 1] }], 'season'); assert.equal(c.t, 4); assert.deepEqual(S.rival.mm, [1, 0]); assert.ok(!S.rival.pari);
});
test('sans réponse, le coup passe ; un DG congédié n’est plus ton rival', () => {
  const S = avec(); coup(S, 'media'); S.rival.proch = 999; S.d += 9; assert.equal(Ri.attend(S), null); Ri.jour(S, [], 'season'); assert.ok(!S.rival.att);
  S.dgs[7] = { style: 'patient', rancune: 0, nom: 'Phil Rademaker' }; Ri.ete(S); assert.ok(!S.rival);
});
test('un autre club : partir, négocier ou refuser', () => {
  const S = neuve(); D.assurer(S); S.ph = 'done'; S.classe ||= []; const poser = () => { S.poste = null; Po.proposer(S, 20); return Po.attend(S); };
  S.confiance = 70; let x = poser(); assert.deepEqual(x.choix.map(c => c.k), ['oui', 'nego', 'non']); S.confiance = 50; Po.repondre(S, 'non'); assert.equal(S.confiance, 54); assert.equal(Po.attend(S), null);
  S.confiance = 40; assert.deepEqual(poser().choix.map(c => c.k), ['oui', 'non']); assert.equal(Po.repondre(S, 'nego'), null); poser(); S.confiance = 70; Po.repondre(S, 'nego'); assert.ok(S.confiance > 70 || S.visionB === 4000);
  x = poser(); const rep = E.reput(S), k = S.poste.k; assert.ok(Po.repondre(S, 'oui').parti); assert.equal(S.me, 20); assert.equal(S.rival.t, 4, 'l’ancien club devient le rival'); assert.equal(S.rival.nom, Ca.nomDG(4, S)); assert.equal(E.reput(S), rep);
  S.ph = 'season'; S.yr++; S.r = 0; Vi.assurer(S); assert.equal(S.vision.k, k, 'la vision promise tient'); assert.ok(!S.visionPromis);
});
test('l’offre demande une bonne saison ou un nom respecté, et jamais dans une ligue à plusieurs', () => {
  const S = neuve(); S.ph = 'done'; S.classe ||= []; S.po = []; S.champ = 9; S.reput = 40; assert.equal(Po.chance(S), 0); S.champ = 4; assert.ok(Po.chance(S) > 0); S.posteAn = S.yr - 1; assert.equal(Po.chance(S), 0); delete S.posteAn;
  S.ligue = { humains: [4] }; for (let i = 0; i < 30; i++) { delete S.posteVu; Po.jour(S); } assert.ok(!S.poste);
});
