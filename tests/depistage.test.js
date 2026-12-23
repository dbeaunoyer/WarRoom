const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), C = require('../src/contracts.js'), D = require('../src/draft.js'), P = require('../src/depistage.js');

const partie = () => D.assurer(C.assurer(E.newLeague(0)));

test('dix dépisteurs au départ, quelques embauches de plus, dans les limites du budget', () => {
  const S = partie();
  assert.strictEqual(S.scouts.length, 10);
  const avant = P.reste(S);
  assert.ok(P.embaucher(S, S.libresDep[0].id).ok);
  assert.ok(P.reste(S) < avant);
  S.dep.depense = 0;
  while (S.scouts.length < P.MAX) assert.ok(P.embaucher(S, S.libresDep[0].id).ok);
  assert.strictEqual(P.embaucher(S, S.libresDep[0].id).ok, false);
  assert.ok(P.congedier(S, S.scouts[13].id).ok);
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

test('confié à l’adjoint, le dépistage se gère seul sans défoncer le budget', () => {
  const S = partie(); S.dep.auto = true;
  for (let n = 0; n < 40; n++) { S.d += 2; D.depister(S); }
  assert.ok(P.reste(S) >= 0 && S.dep.vu !== undefined);
  assert.ok(S.scouts.every(x => x.ville !== null));
});

test('une ancienne partie à trois dépisteurs passe à dix', () => {
  const S = partie(); S.libresDep.push(...S.scouts.splice(3)); delete S.dep.dix; S.dep.budget = 3000;
  P.assurer(S);
  assert.strictEqual(S.scouts.length, 10);
  assert.strictEqual(S.dep.budget, P.BUDGET);
});
