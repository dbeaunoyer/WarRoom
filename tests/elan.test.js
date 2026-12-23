const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');

test('sur une saison : des gardiens en séquence, et des pointages qui restent réalistes', () => {
  const S = E.newLeague(0);
  let n = 0, buts = 0, chauds = 0, froids = 0;
  while (S.ph === 'season') {
    E.finishDay(S);
    for (const b of S.res[S.r - 1] || []) { n++; buts += b.s[0] + b.s[1]; }
    for (const p of S.P) if (p.gar) p.gar.v > 0 ? chauds++ : froids++;
  }
  assert.ok(chauds > 50 && froids > 50, `${chauds} ${froids}`);
  assert.ok(buts / n > 5.4 && buts / n < 7, 'buts par match : ' + buts / n);
});
