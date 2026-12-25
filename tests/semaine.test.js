const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const D = require('../src/draft.js');
const Se = require('../src/semaine.js');
const Sl = require('../src/draftroom.js');
const Q = require('../src/entrevues.js');
const L = require('../src/ligue.js');

const fin = (S = E.newLeague(5)) => { D.assurer(S); for (const i of S.classe) S.P[i].vu = 30 + Math.random() * 50; S.ph = 'done'; return S; };
// Une semaine complète, jouée à la main ; renvoie tout ce qui s'est dit
function vivre(S) {
  const dits = []; Se.ouvrir(S); Se.choisir(S, 'complete'); Se.suivant(S);
  for (const i of Se.suggestions(S)) assert.ok(Se.inviter(S, i).ok);
  Se.suivant(S);
  for (const i of S.semaine.invites) { while (Se.questions(S, i).length) { const o = Se.questions(S, i); assert.strictEqual(new Set(o.map(x => x.famille)).size, 3); const k = Math.floor(Math.random() * 3), x = Se.poser(S, i, k); dits.push([o[k].texte, x.rep, x.a]); } Se.relancer(S, i); assert.strictEqual(Se.relancer(S, i), null); }
  Se.suivant(S); Se.souper(S, S.semaine.invites[0]); Se.suivant(S);
  S.semaine.debats.forEach((d, n) => Se.trancher(S, n, d.x)); Se.suivant(S);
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

test('une semaine complète : aucune question répétée, une liste en étages, des boîtes pleines', () => {
  const S = fin(), dits = vivre(S);
  assert.strictEqual(dits.length, 15); assert.strictEqual(new Set(dits.map(x => x[0])).size, 15);
  assert.strictEqual(S.semaine.etape, 'liste'); assert.strictEqual(S.semaine.debats.length, 6);
  // Chaque dépisteur classe son joueur devant l'autre : c'est ce qui fait le débat
  for (const d of S.semaine.debats) [d.a, d.b].forEach((c, n) => { const [x, y] = d.rangs[n]; assert.ok(x >= 1 && y >= 1 && (c.i === d.x ? x < y : y < x)); });
  for (const d of S.semaine.debats) { const l = Se.liste(S); assert.strictEqual(new Set(d.dits.map(x => x[1])).size, d.dits.length); assert.ok(d.dits.every(x => !/[{}]|undefined|NaN/.test(x[1])), JSON.stringify(d.dits)); assert.ok(l.indexOf(d.x) < 80); }
  const l = Se.liste(S); assert.deepStrictEqual([...new Set(l.slice(0, 60).map(i => Se.etage(S, i)))], [1, 2, 3]);
  for (const i of l.slice(0, 60)) for (const b of Se.boites(S, i)) assert.ok(b[1] && b[2] && !/undefined|NaN|[{}]/.test(b.join()), b.join());
  // Au repêchage, la liste reste la même, puis le dossier suit tes choix
  Se.suivant(S); assert.ok(!Se.enCours(S)); assert.ok(D.ouvrir(S, true));
  assert.deepStrictEqual(D.disponibles(S).map(p => p.i).slice(0, 20), l.slice(0, 20));
  assert.strictEqual(Se.jour(S), 25); D.finir(S); assert.strictEqual(Se.jour(S), 26); Se.noter(S); D.fermer(S);
  assert.ok(S.P.some(p => p.sem?.b.length === 4)); assert.strictEqual(S.semaine, undefined); assert.strictEqual(S.combine, undefined);
});

test('d’une année à l’autre, les mots changent', () => {
  let S, mem, avant = new Set();
  for (let an = 0; an < 3; an++) {
    S = fin(E.newLeague(an)); if (mem) S.semMem = mem;
    const dits = vivre(S), q = dits.map(x => x[0]); mem = S.semMem;
    if (an === 1) assert.ok(q.filter(x => avant.has(x)).length <= 5, 'questions déjà posées : ' + q.filter(x => avant.has(x)).length);
    q.forEach(x => avant.add(x));
  }
  assert.ok(avant.size >= 30, `${avant.size}`);
  assert.ok(Q.QUESTIONS.length >= 60); assert.ok(new Set(Q.QUESTIONS.flatMap(x => x[3])).size >= 180);
});

test('l’entrevue donne de vrais indices, et l’essentiel ou la délégation finissent la liste', () => {
  let juste = 0, n = 0;
  for (let k = 0; k < 6; k++) { const S = fin(E.newLeague(k)); vivre(S); for (const i of S.semaine.invites) { const l = Se.lecture(S, i), t = E.traits(S.P[i]); for (const x of 'ctfe') if (Math.abs(l[x]) >= .5 && Math.abs(t[x]) > .15) { n++; if (Math.sign(l[x]) === Math.sign(t[x])) juste++; } } }
  assert.ok(juste / n > .75, `${juste}/${n}`);
  for (const mode of ['essentiel', 'deleguer']) { const S = fin(); Se.ouvrir(S); Se.choisir(S, mode); Se.auto(S); assert.strictEqual(S.semaine.etape, 'fini'); assert.strictEqual(S.semaine.invites.length, mode === 'essentiel' ? 2 : 5); assert.ok(S.semaine.debats.every(d => d.choix != null)); assert.ok(S.debatsVus.length >= 3); }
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
