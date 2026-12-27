const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), T = require('../src/trade.js'), C = require('../src/contracts.js'), F = require('../src/farm.js'), D = require('../src/draft.js'), Trois = require('../src/threeway.js');
const ligue = () => { const S = F.assurer(C.assurer(E.newLeague(0))); D.assurer(S); F.completer(S); return S; };
const patins = (S, t) => E.roster(S, t).filter(p => p.p !== 'G' && p.k?.an).sort((a, b) => E.ovr(b) - E.ovr(a));

test('mon échange est noté avec la date, les clubs, les cotes et les salaires du moment', () => {
  const S = ligue(), a = patins(S, S.me)[8], b = patins(S, 6)[8]; a.k.cl = b.k.cl = null; const c = D.choixDe(S, S.me)[2], cotes = [E.ovr(a), C.coup(a), E.ovr(b), C.coup(b)];
  const r = T.conclure(S, { t: 6, miens: [a.i], leurs: [b.i], cm: [c.id], cl: [], cond: [], ret: { [b.i]: 50 }, tiers: null }, true);
  assert.equal(r.reponse, 'oui', r.raison); assert.equal(S.histo.length, 1);
  const { d, x: [moi, eux] } = S.histo[0];
  assert.match(d, /^(\d+(er)? \p{L}+|Septembre) \d{4}$/u); assert.equal(moi[0], S.me); assert.equal(eux[0], 6);
  assert.deepEqual([moi[1][0][0], moi[1][0][3], moi[1][0][4]], [b.i, cotes[2], cotes[3]], 'le salaire entier, avant la retenue');
  assert.deepEqual([eux[1][0][0], eux[1][0][3], eux[1][0][4]], [a.i, cotes[0], cotes[1]]);
  assert.deepEqual(eux[2], [[c.ronde, 2026 + c.an, c.orig]]);
});

test('les échanges des autres clubs sont notés aussi, chacun une seule fois', () => {
  const S = ligue(); S.histo = [];
  for (let n = 0; n < 45; n++) T.jouer(S);
  const ia = S.histo.filter(x => !x.x.some(([t]) => t === S.me));
  assert.ok(ia.length >= 3, `${ia.length}`); assert.ok(ia.length >= (S.nIA || 0), 'aucun oubli');
  for (const { d, x } of S.histo) {
    assert.ok(/\d{4}$/.test(d), d); assert.ok(x.length >= 2 && new Set(x.map(k => k[0])).size === x.length); assert.ok(x.some(k => k[1].length));
    for (const [, js, cs] of x) { for (const [i, nom, pos, cote, sal, an] of js) assert.ok(S.P[i] && nom.length > 3 && pos && cote > 30 && sal > 0 && an > 0, nom); for (const [ronde, quand, orig] of cs) assert.ok(ronde >= 1 && ronde <= 7 && quand > 2026 && S.teams[orig]); }
  }
  assert.ok(JSON.stringify(S.histo).length / S.histo.length < 400, 'une trace légère');
});

test('l’historique garde les 400 derniers échanges', () => {
  const S = ligue(), p = patins(S, 3)[4]; for (let n = 0; n < 405; n++) T.archiver(S, [[4, [p], []], [3, [], []]], `jour ${n} 2027`);
  assert.equal(S.histo.length, 400); assert.equal(S.histo.at(-1).d, 'jour 404 2027');
});

test('une partie d’avant l’historique retrouve ses échanges, sans en inventer', () => {
  const S = ligue(); S.histo = []; let miens = 0;
  for (let n = 0; n < 60; n++) {
    T.jouer(S);
    if (n % 20 === 5) { const t = 3 + n % 7, a = patins(S, S.me)[9], b = patins(S, t)[9]; a.k.cl = b.k.cl = null; const r = T.conclure(S, { t, miens: [a.i], leurs: [b.i], cm: [], cl: [], cond: [], ret: {}, tiers: null }, true); if (r.reponse === 'oui') miens++; }
  }
  const vrai = S.histo, cle = x => x.x.map(([t, js]) => `${t}:${js.map(j => j[0])}`).sort().join('|'), justes = new Map(vrai.map(x => [cle(x), x.d]));
  delete S.histo; const l = T.histo(S), moi = l.filter(x => x.x.some(([t]) => t === S.me));
  assert.ok(miens >= 1); assert.equal(moi.length, vrai.filter(x => x.x.some(([t]) => t === S.me)).length, 'tous les miens');
  const mois = ['octobre', 'novembre', 'décembre', 'janvier', 'février', 'mars', 'avril'], num = d => { const [j, m] = d.split(' '); return mois.indexOf(m) * 31 + parseInt(j); }; let bons = 0; for (const x of l) { assert.ok(justes.has(cle(x)), `inventé : ${JSON.stringify(x)}`); if (Math.abs(num(justes.get(cle(x))) - num(x.d)) <= 2) bons++; }
  // Quand les deux joueurs ont rebougé, le jour est perdu : on dit la saison, jamais un faux jour
  const vagues = l.filter(x => x.d.startsWith('Saison')).length;
  assert.ok(vagues <= 1 + l.length * .1, `${vagues} sans jour`); assert.ok(bons >= (l.length - vagues) * .95, `${bons} dates sur ${l.length}`); assert.ok(l.length >= vrai.length * .5, `${l.length} sur ${vrai.length}`);
  const n = l.length; T.archiver(S, [[3, [patins(S, 3)[2]], []], [4, [], []]]); assert.equal(S.histo.length, n + 1);
});

test('un choix conditionnel le dit dans l’historique, puis dit comment ça a fini', () => {
  const S = ligue(); S.ph = 'season'; S.histo = [];
  const c = S.choix.find(x => x.an === S.yr && x.ronde === 2 && x.t === 5 && x.orig === 5), autre = S.choix.find(x => x.an === S.yr + 1 && x.ronde === 2 && x.t === 5);
  // Un échange conclu avant qu'on note la condition : elle se retrouve toute seule
  S.histo.push({ d: 'hier', x: [[S.me, [], [[2, 2026 + c.an, 5], [2, 2026 + autre.an, 5]]], [5, [], [[1, 2027, S.me]]]] });
  c.cond = { de: 5, yr: S.yr }; c.t = S.me;
  const k = T.histo(S)[0].x[0][2]; assert.deepEqual(k[0], [2, 2026 + c.an, 5, null, 1, c.id, 5]); assert.equal(k[1].length, 3, 'l’autre choix n’a pas de condition');
  T.histo(S); assert.equal(S.histo[0].x[0][2][0][4], 1);
  T.conditionFinie(S, c, true); delete c.cond; assert.equal(T.histo(S)[0].x[0][2][0][4], 2);
});
