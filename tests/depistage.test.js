const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), C = require('../src/contracts.js'), D = require('../src/draft.js'), P = require('../src/depistage.js');

const partie = () => D.assurer(C.assurer(E.newLeague(0)));

test('on embauche jusqu’à dix dépisteurs, dans les limites du budget', () => {
  const S = partie();
  assert.strictEqual(S.scouts.length, 3);
  const avant = P.reste(S);
  assert.ok(P.embaucher(S, S.libresDep[0].id).ok);
  assert.ok(P.reste(S) < avant);
  S.dep.depense = 0;
  while (S.scouts.length < P.MAX) assert.ok(P.embaucher(S, S.libresDep[0].id).ok);
  assert.strictEqual(P.embaucher(S, S.libresDep[0].id).ok, false);
  assert.ok(P.congedier(S, S.scouts[9].id).ok);
});

test('un voyage coûte, prend des jours, et le dépisteur n’apprend qu’une fois arrivé', () => {
  const S = partie(), s = S.scouts[0], moscou = P.LIEUX.findIndex(l => l.ville === 'Moscou'), budget = P.reste(S);
  const r = P.envoyer(S, s.id, moscou);
  assert.ok(r.ok && r.jours >= 5 && r.cout > 30);
  assert.strictEqual(P.reste(S), budget - r.cout);
  assert.strictEqual(P.present(S, s), false);
  S.d += r.jours;
  assert.ok(P.present(S, s));
  const gain = P.journee(S);
  assert.ok(gain(moscou) > gain(P.LIEUX.findIndex(l => l.ville === 'Zurich')));
  S.dep.depense = P.BUDGET;
  assert.strictEqual(P.envoyer(S, s.id, 0).ok, false);
});
