const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const F = require('../src/farm.js');
const D = require('../src/draft.js');
const T = require('../src/trade.js');
const Co = require('../src/contreoffre.js');
const G = require('../src/carriere.js');

const ligue = () => { const S = F.assurer(C.assurer(E.newLeague(0))); D.assurer(S); F.completer(S); return S; };
const patins = (S, t) => E.roster(S, t).filter(p => p.p !== 'G' && p.k?.an).sort((a, b) => E.ovr(b) - E.ovr(a));
const lot = (t, extra) => ({ t, miens: [], leurs: [], cm: [], cl: [], cond: [], ret: {}, tiers: null, ...extra });
// Des offres refusées qui amènent une contre-offre
function* marches(S) {
  for (let t = 0; t < 32; t++) if (t !== S.me) for (const [a, b] of [[8, 3], [6, 2], [10, 6], [5, 0]]) {
    const o = lot(t, { miens: [patins(S, S.me)[a].i], leurs: [patins(S, t)[b].i] }), x = T.evaluer(S, o);
    if (!x.raison && !x.accepte && x.ratio >= .4) yield o;
  }
}
const premiere = (S, bon = r => r.reponse === 'contre') => { for (const o of marches(S)) { S.pourparlers = null; S.portes = []; const r = T.negocier(S, o); if (bon(r)) return { o, r }; } };

test('sa version est toujours une entente qu’il accepte, et elle change quelque chose', () => {
  const S = ligue(); let n = 0;
  for (const o of marches(S)) {
    S.pourparlers = null; S.portes = [];
    const avant = JSON.stringify(o), r = T.negocier(S, o);
    assert.equal(JSON.stringify(o), avant, 'mon offre reste intacte');
    if (r.reponse !== 'contre') continue;
    n++; assert.ok(T.evaluer(S, r.contre.T).accepte); assert.ok(r.contre.l.length); assert.ok(!/[{}]|undefined/.test(r.contre.q), r.contre.q);
    if (n > 25) break;
  }
  assert.ok(n > 5, `${n} contre-offres`);
});

test('il tient parole : acceptée telle quelle, elle est conclue ; le surlendemain, elle ne tient plus', () => {
  const S = ligue(), { r } = premiere(S), V = JSON.parse(JSON.stringify(r.contre.T));
  // Même s'il devient de mauvaise humeur entre-temps
  S.dgs[V.t].rancune = .18; S.d++;
  assert.ok(Co.active(S));
  assert.equal(T.negocier(S, V).reponse, 'oui');
  assert.ok(V.leurs.every(i => S.P[i].t === S.me));
  assert.equal(S.contre, null);
  const S2 = ligue(); assert.ok(premiere(S2)); S2.d += 2; assert.equal(Co.active(S2), null);
  const S3 = ligue(), c = premiere(S3).r.contre; S3.P[c.T.leurs[0]].inj = 12; assert.equal(Co.active(S3), null, 'une blessure annule');
});

test('redemander sans s’approcher deux fois ferme la porte sept jours, pas pour les autres joueurs', () => {
  const S = ligue(), { o, r: un } = premiere(S), prix = JSON.stringify(un.contre.T);
  const deux = T.negocier(S, o);
  assert.equal(deux.reponse, 'contre'); assert.equal(JSON.stringify(deux.contre.T), prix, 'son prix ne baisse pas parce que je répète');
  const r = T.negocier(S, o);
  assert.equal(r.reponse, 'fin'); assert.ok(r.contre.q && !/[{}]/.test(r.contre.q));
  assert.match(T.evaluer(S, o).raison, /ne veut plus parler/);
  const autre = patins(S, o.t).find(p => !Co.ferme(S, o.t, [p.i]));
  assert.ok(!/ne veut plus/.test(T.evaluer(S, { ...o, leurs: [autre.i] }).raison || ''));
  S.d += Co.JOURS; assert.ok(!/ne veut plus/.test(T.evaluer(S, o).raison || ''));
});

test('un DG proche donne son vrai prix, un dur en affaires demande un extra', () => {
  const S = ligue(), t = (S.me + 1) % 32; G.relation(S, t); S.dgs[t] = { style: 'patient', rancune: 0 };
  assert.ok(Co.extra(S, t) > 0); G.toucher(S, t, .06); assert.equal(Co.extra(S, t), 0);
});

test('l’adjoint donne son avis sur sa version : deux phrases, toujours les mêmes, pas toujours d’accord', () => {
  const A = require('../src/conseiller.js'), S = ligue(), verdicts = new Set(); let n = 0;
  for (const o of marches(S)) {
    S.pourparlers = null; S.portes = [];
    const r = T.negocier(S, o); if (r.reponse !== 'contre') continue;
    const a = A.avis(S, Co.enOffre(r.contre)); if (!a) continue;
    assert.equal(a.texte.length, 2); assert.ok(!/undefined|NaN|contre-offre/.test(a.texte.join()), a.texte.join());
    assert.deepEqual(a.texte, A.avis(S, Co.enOffre(r.contre)).texte);
    verdicts.add(Math.sign(a.verdict)); if (++n > 40) break;
  }
  assert.ok(n > 5 && verdicts.size > 1, `${n} avis, ${[...verdicts]}`);
});

test('demander son prix : toujours une réponse, et un prix demandé est un prix accepté', () => {
  const S = ligue(), avant = {}; let deux = 0;
  for (const t of [1, 4, 7, 11, 16, 20, 25, 29].filter(t => t !== S.me)) for (const n of [0, 5, 11]) {
    const p = patins(S, t)[n], T1 = lot(t, { leurs: [p.i] }), x = Co.demander(S, T1);
    if (x.raison) { assert.ok(x.raison.length > 15); continue; }
    avant[x.genre] = (avant[x.genre] || 0) + 1; assert.ok(!/[{}]|undefined/.test(x.q), x.q);
    if (x.genre !== 'prix') { assert.ok(Co.active(S).non); continue; }
    const V = JSON.stringify(x.T); assert.ok(T.evaluer(S, x.T).accepte); assert.ok(!Co.pasAVendre(S, t, p));
    if (x.suivant) { deux++; Co.autrePrix(S); assert.ok(T.evaluer(S, S.contre.T).accepte); assert.notEqual(JSON.stringify(S.contre.T), V); }
    assert.equal(JSON.stringify(Co.demander(S, T1).T), V, 'la même question donne le même prix');
  }
  assert.ok(avant.prix >= 5 && avant.non >= 1 && deux >= 2, JSON.stringify(avant));
});

test('son prix tient compte de ce que j’offre déjà, à plusieurs joueurs et choix, et accepter conclut', () => {
  const S = ligue(); let n = 0;
  for (let t = 0; t < 32 && n < 3; t++) if (t !== S.me) {
    const T1 = lot(t, { miens: [patins(S, S.me)[14].i], cm: [D.choixDe(S, S.me).at(-1).id], leurs: [patins(S, t)[6].i, patins(S, t)[10].i] }), x = Co.demander(S, T1);
    if (x.genre !== 'prix') continue;
    n++; assert.deepEqual(x.T.leurs, T1.leurs); assert.ok(T.evaluer(S, x.T).accepte);
    if (n === 3) { const r = T.negocier(S, x.T); assert.equal(r.reponse, 'oui'); assert.ok(T1.leurs.every(i => S.P[i].t === S.me)); assert.equal(S.contre, null); }
  }
  assert.equal(n, 3);
});

test('un jeune intouchable n’est pas à échanger, et la raison est dite', () => {
  const S = ligue(); let vus = 0;
  for (let t = 0; t < 32 && vus < 3; t++) if (t !== S.me) for (const p of T.intouchables(S, t).filter(p => p.t === t && p.k?.an).slice(0, 1)) {
    const x = Co.demander(S, lot(t, { leurs: [p.i] })); if (x.raison) continue;
    vus++; assert.equal(x.genre, 'non'); assert.ok(x.q.includes(p.l)); if (x.autre !== null) { assert.equal(S.P[x.autre].t, t); assert.equal(E.cat(S.P[x.autre]), E.cat(p)); }
  }
  assert.equal(vus, 3);
});
