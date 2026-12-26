const test = require('node:test');
const assert = require('node:assert');
const r = n => require(`../src/${n}.js`);
const E = r('engine'), Dp = r('depistage'), Pe = r('personnel'), Cr = r('courrier');
const partie = () => { const S = r('farm').assurer(r('draft').assurer(r('contracts').assurer(E.newLeague(0)))); r('room').assurer(S); r('coachs').assurer(S); S.mail ||= []; S.courrier ||= { vu: {}, n: 0 }; Pe.assurer(S); Dp.assurer(S); S.scouts.forEach(s => Pe.depisteur(S, s)); return S; };

test('dépisteurs : congédier un contrat à terme coûte l’an prochain, sauf s’il est réembauché', () => {
  const S = partie(), s = S.scouts[0], id = s.id; s.an = 3; const n = S.scouts.length;
  assert.ok(Dp.congedier(S, id).ok); assert.strictEqual(Dp.dette(S), s.salaire); assert.strictEqual(S.scouts.length, n - 1);
  assert.ok(Dp.embaucher(S, id).ok); assert.strictEqual(Dp.dette(S), 0);
});

test('dépisteurs : une fin de contrat est un départ, sauf si l’adjoint s’en occupe', () => {
  const S = partie(); S.scouts.forEach((s, k) => s.an = k ? 3 : 1); const nom = S.scouts[0].nom; S.yr++; Dp.assurer(S);
  assert.ok(!S.scouts.some(s => s.nom === nom)); assert.ok(S.mail.some(m => m.corps.join(' ').includes(nom)));
  const U = partie(); U.dep.auto = true; U.scouts.forEach(s => s.an = 1); const n = U.scouts.length; U.yr++; Dp.assurer(U); assert.strictEqual(U.scouts.length, n); assert.ok(U.scouts.every(s => s.an === 2));
});

test('dépisteurs : prolonger, carnet d’adresses et bassin toujours garni', () => {
  const S = partie(), s = S.scouts[1]; s.an = 1; const v = Dp.veut(s), avant = Dp.reste(S), paie = s.salaire; assert.ok(Dp.prolonger(S, s.id).ok); assert.strictEqual(s.an, 3); assert.strictEqual(Dp.reste(S), avant - (v - paie));
  s.a[1] = 6; const cher = Dp.trajet(S, s, 12).cout; s.a[1] = 19; assert.ok(Dp.trajet(S, s, 12).cout < cher);
  for (let k = 0; k < 6; k++) { S.yr++; Dp.assurer(S); Dp.mois(S); assert.ok(S.libresDep.length >= 9 && S.scouts.length >= 4); assert.strictEqual(new Set([...S.scouts, ...S.libresDep].map(x => x.id)).size, S.scouts.length + S.libresDep.length); }
});
