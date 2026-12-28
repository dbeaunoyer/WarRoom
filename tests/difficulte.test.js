const { test } = require('node:test'), assert = require('node:assert/strict');
const g = '../src/', E = require(g + 'engine.js'), C = require(g + 'contracts.js'), F = require(g + 'farm.js'), D = require(g + 'draft.js'), V = require(g + 'room.js'), T = require(g + 'trade.js'), W = require(g + 'threeway.js');
const neuve = me => { const S = F.assurer(C.assurer(E.newLeague(me))); D.assurer(S); V.assurer(S); F.completer(S); return S; };
test('la difficulté des matchs change les tirs de ton club et de l’adversaire, jamais ceux des autres', () => {
  const S = neuve(4), dif = (h, a) => new E.Match(S, h, a, false).sd.map(s => s.dif);
  assert.equal(E.difficulte(S, 'm'), 1); assert.deepEqual(dif(4, 9), [1, 1]);
  E.regler(S, 'm', 0); let [n, x] = dif(4, 9); assert.ok(n > 1 && x < 1); [x, n] = dif(9, 4); assert.ok(n > 1 && x < 1); assert.deepEqual(dif(8, 9), [1, 1]);
  E.regler(S, 'm', 2); [n, x] = dif(4, 9); assert.ok(n < 1 && x > 1); assert.equal(E.difficulte(S, 'e'), 1, 'les échanges restent à leur niveau');
  assert.deepEqual(E.etendre(JSON.parse(JSON.stringify(E.compacter(S)))).diff, { m: 2, e: 1 }, 'le choix est sauvegardé');
  S.ligue = { humains: [4, 9] }; assert.deepEqual(dif(4, 9), [1, 1], 'à plusieurs, personne n’est avantagé');
});
test('la difficulté des échanges change ce que les autres DG exigent', () => {
  const S = neuve(4), a = E.roster(S, 4)[8], paires = S.teams.map(t => t.id).filter(t => t !== 4).map(t => ({ t, miens: [a.i], leurs: [E.roster(S, t)[8].i], cm: [], cl: [], ret: {}, tiers: null }));
  const de = n => { E.regler(S, 'e', n); return paires.map(x => T.evaluer(S, x)); }, [f, n, d] = [0, 1, 2].map(de); let vus = 0;
  f.forEach((x, k) => { if (x.raison) return; vus++; assert.ok(x.seuil < n[k].seuil && n[k].seuil < d[k].seuil); assert.ok(x.ratio >= d[k].ratio); });
  assert.ok(vus > 5); assert.ok(E.NIVEAUX_DIFF.length === 3 && W);
});
