const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const D = require('../src/draft.js');
const Se = require('../src/semaine.js');
const Sl = require('../src/draftroom.js');
const Q = require('../src/entrevues.js');
const L = require('../src/ligue.js');

const fin = (S = E.newLeague(5)) => { D.assurer(S); delete S.carnets; for (const i of S.classe) S.P[i].vu = 30 + Math.random() * 50; S.ph = 'done'; return S; };
// Une semaine complète, jouée à la main ; renvoie tout ce qui s'est dit
function vivre(S) {
  const dits = []; Se.ouvrir(S); Se.choisir(S, 'complete'); Se.suivant(S);
  for (const i of S.semaine.invites) {
    for (const k of Object.keys(Se.SUJETS).sort(() => Math.random() - .5).slice(0, 2)) { const x = Se.poser(S, i, k); dits.push([Q.QUESTIONS[x.n][2], x.rep, x.a]); assert.ok(Se.SUJETS[k][2].includes(Q.QUESTIONS[x.n][1])); assert.strictEqual(Se.poser(S, i, k), null); }
    assert.strictEqual(Se.restent(S, i), 0); assert.ok(Object.keys(Se.SUJETS).every(k => Se.poser(S, i, k) === null));
  }
  Se.suivant(S); S.semaine.debats.forEach((d, n) => Se.trancher(S, n, d.x)); Se.suivant(S);
  return dits;
}

test('les quatre traits cachés sont stables, bornés et bien répartis', () => {
  const S = E.newLeague(1), t = S.P.map(E.traits);
  for (const k of 'ctfe') { const l = t.map(x => x[k]); assert.ok(l.every(x => x >= -1 && x <= 1)); assert.ok(Math.abs(l.reduce((a, b) => a + b, 0) / l.length) < .15, k); assert.ok(l.some(x => x > .7) && l.some(x => x < -.7)); }
  assert.deepStrictEqual(E.traits(S.P[3]), E.traits(JSON.parse(JSON.stringify(S.P[3]))));
});

test('le combine classe cent joueurs, et le médecin voit la vraie fragilité', () => {
  const S = fin(); Se.ouvrir(S); const c = S.combine;
  assert.strictEqual(c.ids.length, 100);
  for (let t = 0; t < 5; t++) assert.deepStrictEqual(c.ids.map(i => c.r[i][t]).sort((a, b) => a - b), Array.from({ length: 100 }, (_, n) => n + 1));
  const moy = n => { const l = c.ids.filter(i => c.med[i] === n).map(i => E.fragile(S.P[i])); return l.reduce((a, b) => a + b, 0) / l.length; };
  assert.ok(moy(2) > moy(1) && moy(1) > moy(0));
  assert.ok(c.ids.filter(i => c.med[i] === 2).length < 40);
  const avant = JSON.stringify(c); Se.ouvrir(S); assert.strictEqual(JSON.stringify(S.combine), avant);
});

test('une semaine complète : trois étapes, une liste corrigée, des boîtes pleines', () => {
  const S = fin(), dits = vivre(S);
  assert.strictEqual(dits.length, 6); assert.strictEqual(new Set(dits.map(x => x[0])).size, 6);
  assert.strictEqual(S.semaine.etape, 'liste'); assert.strictEqual(S.semaine.debats.length, 3);
  for (const d of S.semaine.debats) {
    assert.ok(d.a.b > d.b.b, 'un des deux connaît mieux son joueur'); assert.notStrictEqual(d.a.s, d.b.s); assert.ok(d.a.n >= 1 && d.b.n >= 1);
    for (const c of [d.a, d.b]) assert.ok(c.dit && !/[{}]|undefined|NaN/.test(c.dit), c.dit);
    const l = Se.liste(S); assert.ok(l.indexOf(d.x) < l.indexOf(d.y));
  }
  const l = Se.liste(S), c = Se.changements(S), t = Se.cibles(S);
  assert.strictEqual(c[0][0], l[0]); assert.ok(c.every(([i, n]) => l[n - 1] === i)); assert.ok(t.viser.length && t.viser.every(([i, n]) => l[n - 1] === i));
  for (const i of l.slice(0, 60)) { assert.ok(!/undefined|NaN|[{}]/.test(Se.raison(S, i, true))); for (const b of Se.boites(S, i)) assert.ok(b[1] && b[2] && !/undefined|NaN|[{}]/.test(b.join()), b.join()); }
  // Au repêchage, la liste reste la même, puis le dossier suit tes choix
  Se.suivant(S); assert.ok(!Se.enCours(S)); assert.ok(D.ouvrir(S, true));
  assert.deepStrictEqual(D.disponibles(S).map(p => p.i).slice(0, 20), l.slice(0, 20));
  assert.strictEqual(Se.jour(S), 25); D.finir(S); assert.strictEqual(Se.jour(S), 26); Se.noter(S); D.fermer(S);
  assert.ok(S.P.some(p => p.sem?.b.length === 4)); assert.strictEqual(S.semaine, undefined); assert.strictEqual(S.combine, undefined); assert.strictEqual(S.dep.vus, undefined);
});

test('chaque étape rapproche ta liste de la vérité', () => {
  const v = (S, i) => S.P[i].pot, ecart = S => S.combine.ids.reduce((t, i) => t + Math.abs(D.erreur(S, S.P[i]) + (S.semaine.aj[i] || 0) + [0, 1, 3][S.combine.med[i]]), 0) / 100; let bon = 0, n = 0;
  for (let k = 0; k < 6; k++) {
    const S = fin(E.newLeague(k)); Se.ouvrir(S); const avant = ecart(S); Se.choisir(S, 'complete'); assert.ok(ecart(S) < avant * .75, `${avant} puis ${ecart(S)}`);
    Se.suivant(S); assert.ok(S.semaine.invites.every(i => D.rangs(S).get(i) >= Math.min(80, Se.rangPrevu(S)) - 3)); Se.suivant(S);
    for (const d of S.semaine.debats) { n++; if (v(S, d.a.i) + E.ovr(S.P[d.a.i]) / 2 > v(S, d.b.i) + E.ovr(S.P[d.b.i]) / 2) bon++; }
  }
  assert.ok(bon / n > .5, `${bon}/${n}`);
});

test('une semaine de l’ancienne formule repart du début, une semaine finie reste au dossier', () => {
  const S = fin(); S.semaine = { an: S.yr, mode: 'complete', etape: 'souper', invites: [S.classe[0]], ent: {}, aj: {}, main: {}, debats: [] };
  assert.ok(!Se.enCours(S)); Se.ouvrir(S); assert.strictEqual(S.semaine.etape, 'accueil'); assert.ok(Se.deleguer(S)); assert.strictEqual(S.semaine.etape, 'fini');
  const T = fin(), i = T.classe[0]; T.semaine = { an: T.yr, mode: 'complete', etape: 'fini', invites: [i], souper: i, scene: { vu: [], textes: [''] }, ent: { [i]: { q: [{ n: 3, v: 0, rep: 'Oui.', note: '' }] } }, aj: { [i]: 2 }, main: {}, debats: [], etages: { [i]: 1 } }; Se.combine(T);
  assert.ok(!Se.enCours(T)); assert.strictEqual(T.semaine.etape, 'fini'); assert.ok(Se.boites(T, i).every(b => b[1])); assert.ok(D.ouvrir(T, true));
});

test('d’une année à l’autre, les mots changent', () => {
  let S, mem, avant = new Set();
  for (let an = 0; an < 3; an++) {
    S = fin(E.newLeague(an)); if (mem) S.semMem = mem;
    const dits = vivre(S), q = dits.map(x => x[0]); mem = S.semMem;
    if (an === 1) assert.ok(q.filter(x => avant.has(x)).length <= 2, 'questions déjà posées : ' + q.filter(x => avant.has(x)).length);
    q.forEach(x => avant.add(x));
  }
  assert.ok(avant.size >= 14, `${avant.size}`);
  assert.ok(Q.QUESTIONS.length >= 60); assert.ok(new Set(Q.QUESTIONS.flatMap(x => x[3])).size >= 180);
});

test('l’entrevue donne de vrais indices, et la délégation finit la liste', () => {
  let juste = 0, n = 0;
  for (let k = 0; k < 10; k++) { const S = fin(E.newLeague(k)); vivre(S); for (const i of S.semaine.invites) { const l = Se.lecture(S, i), t = E.traits(S.P[i]); for (const x of 'ctfe') if (Math.abs(l[x]) >= .5 && Math.abs(t[x]) > .15) { n++; if (Math.sign(l[x]) === Math.sign(t[x])) juste++; } } }
  assert.ok(juste / n > .75, `${juste}/${n}`);
  const S = fin(); Se.ouvrir(S); Se.choisir(S, 'deleguer'); assert.strictEqual(S.semaine.etape, 'fini'); assert.strictEqual(S.semaine.invites.length, 3);
  assert.ok(S.semaine.debats.every(d => d.choix === d.a.i)); assert.strictEqual(S.debatsVus.length, 3);
});

test('ligue à deux : un combine commun, des entrevues à chacun', () => {
  const S = L.creer(E.newLeague(3), [8]); E.chez(S, 3, () => D.assurer(S)); E.chez(S, 8, () => D.assurer(S)); S.ph = 'done';
  for (const t of [3, 8]) E.chez(S, t, () => Se.ouvrir(S));
  const c = JSON.stringify(S.combine.r); E.chez(S, 3, () => vivre(S)); const a = E.chez(S, 3, () => JSON.stringify(S.semaine.ent));
  E.chez(S, 8, () => { assert.strictEqual(Object.keys(S.semaine.ent).length, 0); Se.deleguer(S); });
  assert.strictEqual(JSON.stringify(S.combine.r), c); assert.notStrictEqual(E.chez(S, 8, () => JSON.stringify(S.semaine.ent)), a);
  L.avancer(S); assert.strictEqual(S.ph, 'repechage');
});

test('la rumeur se trompe parfois, mais pas trop', () => {
  const S = fin(); let bon = 0; const l = S.classe.map(i => S.P[i]);
  for (const p of l) { const t = E.traits(p), k = Object.keys(t).sort((a, b) => Math.abs(t[b]) - Math.abs(t[a]))[0]; if (Sl.reputation(p).doute === (t[k] < 0)) bon++; }
  assert.ok(bon / l.length > .62 && bon / l.length < .9, `${bon}/${l.length}`);
});
