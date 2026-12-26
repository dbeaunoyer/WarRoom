const { test } = require('node:test'), assert = require('node:assert');
const g = '../src/', E = require(g + 'engine.js'), T = require(g + 'trade.js'), C = require(g + 'contracts.js'), F = require(g + 'farm.js'), D = require(g + 'draft.js'), V = require(g + 'room.js'), W = require(g + 'vie.js');
const partie = me => { const S = F.assurer(C.assurer(E.newLeague(me))); D.assurer(S); V.assurer(S); return S; };
const L = S => E.roster(S, S.me).filter(p => !p.inj);
const contexte = (S, c) => { const l = L(S), j = [...l].sort((a, b) => a.age - b.age); return { souper: { l: j.slice(0, 2).map(p => p.i), v: 'Buffalo' }, accrochage: { a: l[2].i, b: l[5].i, s: 4 }, voyage: { v: 'Boston' }, plateau: { i: l[4].i, n: 500 }, adieu: { i: j.at(-1).i, sur: true } }[c] || {}; };

test('chaque choix de chaque moment donne une scène complète et un effet mesuré', () => {
  const S = partie(0);
  for (const c of Object.keys(W.MOMENTS)) for (const [k] of W.MOMENTS[c].choix(S, contexte(S, c))) for (let n = 0; n < 6; n++) {
    W.ouvrir(S, c, contexte(S, c));
    const x = W.attend(S); assert.ok(x.titre && x.t && x.s && x.avis[1].length > 10, c);
    const r = W.decider(S, k), tout = JSON.stringify(r);
    assert.ok(r.scene.length > 20 && r.reactions.length, `${c} ${k}`);
    assert.ok(!/undefined|NaN|null|\[object/.test(tout), tout);
    assert.ok(Math.abs(r.apres - r.avant) <= 6, `${c} ${k} : ${r.avant} → ${r.apres}`);
    assert.equal(W.attend(S), null);
  }
});

test('une saison : au plus un moment à la fois, espacés, et le capitaine règle ce qui traîne', () => {
  const S = partie(3), vus = [];
  while (S.ph !== 'done') { T.jouer(S); const x = W.attend(S); if (x && vus.at(-1)?.d !== x.d) vus.push(x); if (x) assert.ok(S.d - x.d <= 12, x.cle); }
  const choisis = vus.filter(x => !['golf', 'accrochage'].includes(x.cle));
  for (let i = 1; i < choisis.length; i++) assert.ok(choisis[i].d - choisis[i - 1].d >= 12);
  assert.ok(vus.length >= 2 && vus.length <= 14, `${vus.length} moments`);
  assert.equal(vus[0].cle, 'trophee'); assert.equal(vus.at(-1).cle, 'golf');
  const t = W.trophee(S), gagnes = S.teams[S.me].w ?? 82;
  assert.ok(t.compte.length > 2 && t.compte.reduce((s, x) => s + x[1], 0) <= gagnes + 28);
  // La sauvegarde garde tout
  const Z = E.ouvrir(JSON.stringify(E.compacter ? E.compacter(S) : S)); assert.equal(JSON.stringify(Z.vie), JSON.stringify(S.vie));
  assert.ok(E.roster(S, S.me).some(p => p.vie?.u != null) && E.roster(S, S.me).every(p => JSON.stringify(Z.P[p.i].vie) === JSON.stringify(p.vie)));
});

test('les textes d’un même moment ne se répètent pas avant que les autres aient servi', () => {
  const S = partie(5), l = [];
  for (let i = 0; i < 6; i++) { W.ouvrir(S, 'golf', {}); l.push(W.decider(S, 'quatuors').reactions[0].dit); }
  assert.equal(new Set(l.slice(0, 4)).size, 4);
});

test('un moment meurt avec un échange, et l’élimination vide les barbes', () => {
  const S = partie(7), x = contexte(S, 'accrochage'); W.ouvrir(S, 'accrochage', x);
  S.P[x.a].t = (S.me + 1) % 32; assert.equal(W.attend(S), null);
  assert.equal(W.barbe(S), null);
  E.roster(S, S.me).forEach((p, k) => { p.age = [33, 28, 23, 19][k % 4]; }); // un gars de chaque génération
  S.ph = 'playoffs'; S.po = [[{ a: S.me, b: 1, w: [2, 1] }]]; assert.equal(W.barbe(S).l.length, 4);
  S.po[0][0].w = [2, 4]; assert.equal(W.barbe(S), null);
});

test('le souper tient debout même si des recrues partent avant la réponse', () => {
  const S = partie(9), x = contexte(S, 'souper'), ailleurs = (S.me + 1) % 32;
  W.ouvrir(S, 'souper', x); S.P[x.l[0]].t = ailleurs;
  assert.ok(!/undefined/.test(JSON.stringify(W.decider(S, 'amuse'))));
  W.ouvrir(S, 'souper', x); S.P[x.l[1]].t = ailleurs;
  assert.equal(W.attend(S), null); T.jouer(S); assert.ok(!W.etat(S).att || W.etat(S).att.cle !== 'souper');
});
