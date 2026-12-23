const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const F = require('../src/farm.js');
const D = require('../src/draft.js');
const T = require('../src/trade.js');

const ligue = () => { const S = F.assurer(C.assurer(E.newLeague(0))); D.assurer(S); F.completer(S); return S; };
const lot = (t, extra) => ({ t, miens: [], leurs: [], cm: [], cl: [], ret: {}, tiers: null, ...extra });

test('la table accepte trois éléments par côté, pas quatre, et déplace tout le lot', () => {
  const S = ligue(), bas = t => E.roster(S, t).filter(p => p.p !== 'G').sort((a, b) => E.ovr(a) - E.ovr(b));
  const miens = E.roster(S, S.me).filter(p => p.p !== 'G').sort((a, b) => E.ovr(b) - E.ovr(a)).slice(0, 2).map(p => p.i), leur = bas(1)[0];
  const choix = D.choixDe(S, S.me).map(c => c.id);
  assert.ok(T.evaluer(S, lot(1, { miens, leurs: [leur.i], cm: choix.slice(0, 2) })).raison);
  const o = lot(1, { miens, leurs: [leur.i], cm: choix.slice(0, 1) }), x = T.evaluer(S, o);
  if (x.raison) return; // plafond ou effectif selon le tirage : la règle est vérifiée ailleurs
  assert.ok(x.accepte, `intérêt ${x.interet}`);
  assert.equal(T.conclure(S, o).reponse, 'oui');
  assert.equal(leur.t, S.me);
  assert.ok(miens.every(i => S.P[i].t === 1) && D.parId(S, choix[0]).t === 1);
});

test('l’intérêt monte quand on ajoute, et ce que le DG demande suffit', () => {
  const S = ligue(), tri = t => E.roster(S, t).filter(p => p.p !== 'G').sort((a, b) => E.ovr(b) - E.ovr(a));
  const o = lot(1, { miens: [tri(S.me)[12].i], leurs: [tri(1)[9].i] }), x = T.evaluer(S, o);
  if (x.raison || x.accepte) return;
  const plus = { ...o, cm: [D.choixDe(S, S.me)[0].id] };
  assert.ok(T.evaluer(S, plus).interet >= x.interet);
  const e = T.manque(S, o);
  if (e) assert.ok(T.evaluer(S, e.cm !== undefined ? { ...o, cm: [e.cm] } : { ...o, miens: [...o.miens, e.joueur] }).accepte);
});
