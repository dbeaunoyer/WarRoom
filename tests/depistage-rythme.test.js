const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), C = require('../src/contracts.js'), D = require('../src/draft.js'), F = require('../src/farm.js');

test('le dépistage n’épuise pas la classe : une part d’inconnu reste jusqu’au repêchage', () => {
  const S = D.assurer(F.assurer(C.assurer(E.newLeague(4)))); S.suivis = S.classe.slice(0, 10); S.ph = 'season';
  const med = l => { const v = l.map(i => D.connu(S, S.P[i])).sort((a, b) => a - b); return v[v.length >> 1]; }, autres = S.classe.slice(10);
  for (let j = 0; j < 84; j++) { S.d = j * 2; S.r = j; D.depister(S); if (j === 41) assert.ok(med(autres) > .2 && med(autres) < .7, `mi-saison ${med(autres)}`); }
  assert.ok(med(autres) < .85, `fin ${med(autres)}`); assert.ok(med(S.suivis) > med(autres) + .08, `suivis ${med(S.suivis)}`);
  assert.ok(autres.filter(i => D.connu(S, S.P[i]) >= .95).length < autres.length * .1);
});
