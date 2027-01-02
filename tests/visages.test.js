const test = require('node:test'), assert = require('node:assert');
const g = '../src/', E = require(g + 'engine.js'), K = require(g + 'coachs.js'), V = require(g + 'visages.js');
test('86 têtes, toutes différentes', () => {
  assert.equal(V.TETES.length, 86);
  assert.equal(new Set(V.TETES.map(x => x.slice(0, 6))).size, 86, 'sans compter le veston ni la cravate');
  const svg = V.TETES.map((x, n) => V.tete(n, '#123456'));
  assert.equal(new Set(svg).size, 86);
  for (const s of svg) assert.ok(!/undefined|NaN/.test(s));
});
test('chaque entraîneur garde sa tête, et aucun ne porte celle d’un autre', () => {
  const r = K.BANC.map((k, i) => V.rang(i, k));
  assert.equal(new Set(r).size, K.BANC.length);
  K.BANC.forEach((k, i) => { const fem = /^Elle/.test(k.mot), t = V.TETES[r[i]]; assert.equal(/[a-e]/.test(t[2]), fem, k.nom); if (fem) assert.equal(t[4], '0'); });
});
test('un adjoint promu a sa propre tête, du bon genre', () => {
  const h = Array.from({ length: 14 }, (_, n) => V.rang(1000 + n, { g: 'm', mot: 'Il écoute.' })), f = Array.from({ length: 8 }, (_, n) => V.rang(1000 + n, { g: 'f', mot: 'Elle écoute.' }));
  assert.equal(new Set([...h, ...f]).size, 22);
  assert.ok([...h, ...f].every(n => n >= K.BANC.length && n < 86));
  assert.ok(f.every(n => /[a-e]/.test(V.TETES[n][2]) && V.TETES[n][4] === '0') && h.every(n => /\d/.test(V.TETES[n][2])));
  assert.equal(V.rang(1003, { mot: 'Elle écoute.' }), V.rang(1003, { g: 'f' }), 'les parties d’avant n’ont pas le genre');
});
test('les entraîneurs ont le même mélange que les directeurs généraux', () => {
  const Ca = require(g + 'carriere.js'), DG = { qc: 12, nord: 3, eur: 2, f: 0 }; assert.equal(Ca.DGS.length, 32);
  const QC = 'Roy,Simard,Lavigne,Drouin,Paradis,Morency,Bérubé,Lafrance,Guay,Bouchard,Sauvé,Thibault,Lemieux-Daigle,Corriveau,Aubry,Trépanier,Lachance,Sirois,Tremblay-Roy,Goulet,Dubé,Plante,Bergeron-Côté,Nadon'.split(','), NORD = 'Ekdahl,Salonen,Holm,Sandell,Karvonen,Fossum'.split(','), EUR = 'Horak,Vanek,Brunner,Dolezal'.split(',');
  const compte = l => { const n = k => k.nom.split(' ').at(-1), c = x => l.filter(k => x.includes(n(k))).length; return { qc: c(QC), nord: c(NORD), eur: c(EUR), f: l.filter(k => /^Elle/.test(k.mot)).length }; };
  const S = E.newLeague(3); K.assurer(S);
  assert.equal(new Set(S.bancs).size, 32);
  assert.deepEqual(compte(S.bancs.map(i => K.BANC[i])), DG, 'derrière les bancs au départ');
  assert.deepEqual(compte(K.BANC), { qc: 24, nord: 6, eur: 4, f: 1 }, 'la liste au complet, deux fois plus longue');
});
test('une entraîneuse est au féminin, en français comme en anglais', () => {
  const Ken = require(g + 'en/coachs.js'), f = K.BANC.map((k, i) => K.femme(k) ? i : -1).filter(i => i >= 0);
  assert.deepEqual(f, [35]); f.forEach(i => { assert.equal(K.titre(K.BANC[i]), 'Entraîneuse-chef'); assert.ok(Ken.femme(Ken.BANC[i]), Ken.BANC[i].mot); });
  assert.equal(Ken.BANC.filter(Ken.femme).length, 1); assert.equal(Ken.titre(Ken.BANC[35]), 'Head coach');
  assert.equal(K.titre(K.BANC[0]), 'Entraîneur-chef'); assert.equal(K.titre({ nom: 'Audrey Farrow', mot: 'Peu de mots.' }), 'Entraîneuse-chef');
  const S = E.newLeague(3); K.assurer(S); const Rel = require(g + 'relations.js'), Pe = require(g + 'personnel.js'); Pe.assurer(S); S.bancs[S.me] = 35;
  for (const p of E.roster(S, S.me)) { const m = Rel.avecCoach(S, p)?.mot || ''; assert.ok(!/Ce coach|Le coach/.test(m), m); }
});
test('une seule DG dans la ligue, et les parties commencées suivent', () => {
  const Ca = require(g + 'carriere.js'), V9 = n => /[a-e]/.test(V.TETES[V.dg(n)][2]);
  assert.deepEqual(Ca.DGS.filter(V9), ['Dana Sutherland']);
  const S = E.newLeague(3); Ca.assurer(S); S.dgs[4].nom = 'Hélène Dansereau'; S.dgLibres = [{ nom: 'Karen Oakes', yr: 0 }]; Ca.assurer(S);
  assert.equal(Ca.nomDG(4, S), 'Henri Dansereau'); assert.equal(S.dgLibres[0].nom, 'Kent Oakes');
});
