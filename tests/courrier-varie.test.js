const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const Co = require('../src/courrier.js');

test('deux blessures de suite ne donnent pas le même message', () => {
  const S = C.assurer(E.newLeague(0)), [a, b] = E.roster(S, S.me);
  S.majeurs = [a, b].map(p => { p.inj = 20; return { genre: 'Blessure', i: p.i, d: S.d, texte: 'Entorse. Absent environ 3 semaines.' }; });
  Co.relever(S);
  const l = S.mail.filter(m => m.dos === 'medical');
  assert.strictEqual(l.length, 2);
  assert.notDeepStrictEqual(l[0].corps, l[1].corps);
});
