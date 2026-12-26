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
