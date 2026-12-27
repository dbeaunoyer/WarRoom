const test = require('node:test'), assert = require('node:assert'), E = require('../src/engine.js');

test('les facteurs calculés une fois donnent la même cote, au dernier chiffre près', () => {
  const S = E.newLeague(4), m = E.mk(S, { h: 3, a: 7 });
  for (let n = 0; n < 200 && !m.over; n++) {
    m.step();
    for (const s of m.sd) for (const i of m.on[s.k]) { const f = m.effets(s, i); for (let k = 0; k < 13; k++) assert.strictEqual(f.reduce((x, y) => x * y, S.P[i].a[k]), m.ef(s, i, k)); }
  }
});
