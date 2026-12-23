const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const F = require('../src/farm.js');

test('réputation : bornée, journal condensé, et elle change le prix demandé', () => {
  const S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S);
  assert.strictEqual(E.reput(S), 50);
  assert.strictEqual(E.attrait(S), 1);
  E.noterDg(S, 1, 'Échanges conclus'); E.noterDg(S, 1, 'Échanges conclus');
  assert.deepStrictEqual(S.reputFil.map(x => x.v), [2]);
  E.noterDg(S, 500, 'Champion de la Coupe');
  assert.strictEqual(E.reput(S), 100);
  assert.ok(E.attrait(S) < .93);
  E.noterDg(S, -500, 'Congédié');
  assert.ok(E.reput(S) === 0 && E.attrait(S) > 1.07);
});
