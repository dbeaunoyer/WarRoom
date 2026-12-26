const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), T = require('../src/trade.js'), C = require('../src/contracts.js'), DG = require('../src/carriere.js'), D = require('../src/diagnostic.js'), R = require('../src/draft.js');
const neuve = () => DG.assurer(R.assurer(C.assurer(E.newLeague(0))));

test('l’adjoint garde la trace des vrais matchs, et ne parle qu’après une mauvaise passe', () => {
  const S = neuve();
  for (let n = 0; n < 12; n++) T.jouer(S);
  const l = S.teams[S.me].releve;
  assert.ok(l.length >= 9 && l.length <= 10);
  assert.ok(S.teams.every(t => t.id === S.me || !t.releve), 'seulement pour le club du joueur');
  for (const x of l) { assert.strictEqual(x.F.length, 4); assert.ok(x.t[0] > 5 && Object.keys(x.j).length >= 16); }
  assert.ok(JSON.stringify(l).length < 14000, 'une trace légère');
  l.forEach(x => x.s = [4, 1]); assert.strictEqual(D.avis(S), null);
});

test('un trio dominé est nommé, et la solution le change vraiment', () => {
  const S = neuve();
  for (let n = 0; n < 12; n++) T.jouer(S);
  const L = S.teams[S.me].L, trio = [...L.F[2]];
  S.teams[S.me].releve.forEach(x => { x.s = [1, 4]; x.F = L.F.map(u => [...u]); x.pp = [1, 4, 0, 3]; for (const i of trio) x.j[i] = [4, 11, .3, 1.1, -1, 12]; });
  const a = D.avis(S), c = a.causes.find(c => c.cle === 'F2');
  assert.ok(c, JSON.stringify(a.causes.map(c => c.titre)));
  assert.match(c.titre, /Ton 3e trio se fait dominer/); assert.ok(c.sol.length);
  const s = c.sol.find(x => x.act.startsWith('diagplace'));
  if (s) { const [, sort, entre] = s.act.split(':').map(Number); assert.ok(D.placer(S, sort, entre)); assert.ok(!L.F[2].includes(sort) && L.F[2].includes(entre)); const tous = [...L.F, ...L.D].flat(); assert.strictEqual(new Set(tous).size, 18, 'personne en double'); }
  D.taire(S); assert.strictEqual(D.avis(S), null);
});

test('un DG se souvient de ton offre refusée, et de la sienne', () => {
  const S = neuve(); S.d = 20;
  const lui = E.roster(S, 3)[4].i;
  DG.retenir(S, 3, [lui], [], 5);
  assert.strictEqual(DG.souvenir(S, 3, [lui], [], 5.5), null, 'le jour même, c’est de la négociation');
  S.d = 30;
  assert.ok(DG.souvenir(S, 3, [lui], [], 5).x > 0); assert.ok(DG.souvenir(S, 3, [lui], [], 6).x < 0);
  assert.strictEqual(DG.souvenir(S, 3, [lui], [], 5.2), null);
  const autre = E.roster(S, 5)[4].i; DG.retenirRefus(S, { de: 5, donne: autre }); S.d = 31;
  assert.match(DG.souvenir(S, 5, [autre], [], 3).texte, /tu as dit non/);
  S.yr++; assert.strictEqual(DG.souvenir(S, 5, [autre], [], 3), null, 'oublié la saison suivante');
});

test('un DG protège sa relève et compte ses deux prochaines années', () => {
  const S = neuve(), t = 4, r = E.roster(S, t), j = r[5];
  S.P.forEach(p => { if ((p.t === t || p.ferme === t) && p !== j && p.age <= 22) p.pot = 70; });
  j.age = 20; j.pot = 97;
  assert.ok(T.intouchables(S, t).includes(j)); assert.match(T.vuPar(S, t, j, false).motifs.map(m => m.texte).join(' '), /l’avenir du club/);
  const mien = E.roster(S, S.me).find(p => p.p !== 'G'); mien.k = { sal: 6000, an: 5, type: 'STD', cl: null, ret: [] }; mien.age = 27;
  r.forEach(p => { p.k.an = 1; }); assert.strictEqual(C.serre(S, t), 0);
  const avant = T.vuPar(S, t, mien, true).m;
  r.forEach(p => { p.k.an = 4; }); assert.ok(C.serre(S, t) > 0);
  if (C.espace(S, t) >= 800) assert.ok(T.vuPar(S, t, mien, true).m < avant);
});

test('un rappelé renvoyé au retour d’un blessé ne reste pas dans les lignes', () => {
  const E = require('../src/engine.js'), T = require('../src/trade.js'), C = require('../src/contracts.js'), D = require('../src/draft.js');
  const S = D.assurer(C.assurer(E.newLeague(0)));
  for (let n = 0; n < 60; n++) {
    T.jouer(S); for (const o of [...(S.offres || [])]) T.accepter(S, o.id);
    const L = S.teams[S.me].L; for (const i of [...L.F.flat(), ...L.D.flat(), ...L.G, ...L.PP.flat(), ...L.PK.flat()]) assert.strictEqual(S.P[i].t, S.me, `match ${n}`);
  }
});

test('un joueur échangé quitte aussi les unités spéciales, même s’il n’était pas habillé', () => {
  const S = neuve(), L = S.teams[S.me].L, dans = new Set([...L.F.flat(), ...L.D.flat()]), p = E.roster(S, S.me).find(p => p.p !== 'G' && !dans.has(p.i));
  L.PK[0][0] = p.i; L.PP[1][0] = p.i; if (L.SO) L.SO[0][0] = p.i; p.t = 5; T.remplacer(S, p);
  for (const g of ['PP', 'PK', 'SO']) for (const u of L[g] || []) { assert.ok(!u.includes(p.i), g); assert.strictEqual(new Set(u).size, u.length, 'pas de double'); }
});
