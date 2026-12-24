const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const F = require('../src/farm.js');
const D = require('../src/draft.js');
const V = require('../src/room.js');
const R = require('../src/reaction.js');

const neuve = () => { const S = F.assurer(C.assurer(E.newLeague(0))); D.assurer(S); V.assurer(S); return S; };

test('capitaine : un C et deux A différents, et retirer le C blesse', () => {
  const S = neuve();
  assert.strictEqual(new Set([S.capitaine, ...S.adjoints]).size, 3);
  const ancien = E.roster(S, 0).find(p => p.i === S.capitaine), nouveau = E.roster(S, 0).find(p => p.p !== 'G' && !V.lettre(S, p.i));
  ancien.moral = 70;
  V.nommer(S, 0, nouveau.i);
  assert.strictEqual(S.capitaine, nouveau.i);
  assert.ok(ancien.moral < 70);
  assert.strictEqual(new Set([S.capitaine, ...S.adjoints]).size, 3);
  V.nommer(S, 1, S.adjoints[1]);
  assert.strictEqual(new Set([S.capitaine, ...S.adjoints]).size, 3);
});

test('échange : le verdict tombe un an plus tard, une seule fois', () => {
  const S = neuve(), l = E.roster(S, 0).slice().sort((a, b) => E.ovr(b) - E.ovr(a));
  R.suivre(S, { de: 1, donnes: [l.at(-1)], recus: [l[0]] });
  assert.strictEqual(R.verdicts(S).length, 0);
  S.yr++;
  S.d = 999;
  const avant = E.reput(S);
  assert.deepStrictEqual(R.verdicts(S), [1]);
  assert.ok(E.reput(S) > avant);
  assert.strictEqual(R.verdicts(S).length, 0);
});
