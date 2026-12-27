const test = require('node:test'), assert = require('assert');
const E = require('../src/engine.js'), D = require('../src/draft.js'), C = require('../src/contracts.js'), Fe = require('../src/farm.js'), Pa = require('../src/parcours.js'), Po = require('../src/potentiel.js');
const partie = (n = 3) => { const S = E.newLeague(n); C.assurer(S); Fe.assurer(S); D.assurer(S); Pa.assurer(S); return S; };
const rang = l => 'EDCBA'.indexOf(l), large = v => rang(v.haut) - rang(v.bas);

test('la fourchette se resserre à mesure qu’on connaît le joueur, et reste la même d’une visite à l’autre', () => {
  const S = partie(), l = S.classe.map(i => S.P[i]), somme = () => l.reduce((a, p) => a + large(Po.vu(S, p)), 0);
  l.forEach(p => { p.vu = 0; }); const avant = somme(); assert.deepStrictEqual(Po.vu(S, l[0]), Po.vu(S, l[0]));
  l.forEach(p => { p.droits = S.me; p.age = 20; }); const apres = somme();
  assert.ok(apres < avant, `${avant} puis ${apres}`);
  for (const p of l) { const v = Po.vu(S, p); assert.match(v.court, /^[A-E](-[A-E])?$/); assert.ok(rang(v.bas) <= rang(v.lettre) && rang(v.lettre) <= rang(v.haut)); }
});

test('la lettre vient de mes dépisteurs : elle peut se tromper ; un vétéran, lui, est connu', () => {
  const S = partie(), faux = S.classe.map(i => S.P[i]).filter(p => Po.vu(S, p).lettre !== D.lettre(p)).length;
  assert.ok(faux > 5, `${faux} lettres décalées`);
  const v = S.P.find(p => p.t >= 0 && p.age >= 30); assert.strictEqual(Po.vu(S, v).bas, Po.vu(S, v).haut); assert.strictEqual(Po.vu(S, v).lettre, D.lettre(v));
});

test('sûr ou pari : les deux existent, et le pari bouge plus que le sûr', () => {
  const S = partie(), j = S.classe.map(i => S.P[i]), k = q => j.filter(p => Po.profil(p).k === q);
  assert.ok(k('pari').length > 20 && k('sur').length > 20);
  assert.strictEqual(Po.profil(S.P.find(p => p.age > 30)), null);
  const change = l => { let n = 0; for (let t = 0; t < 60; t++) for (const p of l.slice(0, 20)) { const pot = p.pot, a = [...p.a]; C.progresser(p); if (p.pot !== pot) n++; p.pot = pot; p.a = a; delete p.reval; } return n; };
  const a = change(k('pari')), b = change(k('sur')); assert.ok(a > b * 1.5, `${a} contre ${b}`);
});

test('le temps de glace et les blessures poussent le potentiel, et la fiche dit pourquoi', () => {
  const S = partie(), p = S.P.find(x => x.t === S.me && x.p !== 'G' && E.ovr(x) < 74); p.age = 20; p.pot = 80; S.ph = 'done';
  p.s[0] = 78; p.s[14] = 78 * 17 * 60; assert.ok(Po.facteurs(S, p).some(([n, t]) => n > 0 && /joue beaucoup/.test(t)));
  p.s[0] = 12; p.s[14] = 12 * 8 * 60; assert.ok(Po.facteurs(S, p).some(([n, t]) => n < 0 && /joue trop peu/.test(t)));
  p.inj = 120; let bas = 0, mot = 0;
  for (let k = 0; k < 40; k++) { p.pot = 80; delete p.ev; Po.ete(S); if (p.pot < 80) { bas++; if (/blessure|joue trop peu|talent/.test(p.ev[2])) mot++; } assert.ok(p.pot >= 76 && p.pot <= 83); }
  assert.ok(bas > 25, `${bas} baisses`); assert.strictEqual(mot, bas);
});

test('sur plusieurs étés, le niveau de la ligue ne dérive pas', () => {
  const S = partie(); S.ph = 'done'; const j = S.P.filter(p => p.pot && p.age <= 22 && p.t !== -2), moy = () => j.reduce((a, p) => a + p.pot, 0) / j.length;
  S.P.forEach(p => { if (p.t >= 0 && p.p !== 'G') { p.s[0] = 70; p.s[14] = 70 * 60 * (E.ovr(p) > 74 ? 17 : 10); } });
  const avant = moy(); for (let k = 0; k < 6; k++) Po.ete(S); assert.ok(Math.abs(moy() - avant) < 2, `${avant} puis ${moy()}`);
});

test('le dossier répond en clair, et sauter le club-école reste très rare', () => {
  const S = partie(); let pros = 0, n = 0;
  for (const p of S.P.filter(x => x.t === -3)) {
    const d = Po.dossier(S, p); n++; assert.ok(d.titre && d.texte); assert.ok(d.q.length >= 2); assert.ok(!/undefined|NaN|null/.test(d.titre + d.texte + d.q.map(x => x.q + x.r + x.x)));
    if (d.q.find(x => x.e)?.e === 'pro') pros++;
  }
  assert.ok(pros <= n * .025, `${pros} sur ${n}`);
});

test('une partie déjà commencée : ses espoirs actuels sont rééquilibrés une seule fois', () => {
  const S = partie(); delete S.potE; const l = S.classe.map(i => S.P[i]); l.forEach(p => { p.pot = Math.max(E.ovr(p), 58); });
  D.marges(S); const pots = l.map(p => p.pot); assert.ok(l.filter(p => p.pot >= 64).length > l.length / 3);
  D.marges(S); assert.deepStrictEqual(l.map(p => p.pot), pots); Po.dossier(S, l[0]);
});
