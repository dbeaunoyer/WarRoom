const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const Trade = require('../src/trade.js');
const C = require('../src/contracts.js');
const D = require('../src/draft.js');

test('la date du jour suit le bureau, pas le prochain match', () => {
  const S = D.assurer(C.assurer(E.newLeague(0)));
  let libres = 0;
  for (let n = 0; n < 12; n++) {
    const joue = S.d, avant = S.nArt || 0;
    Trade.jouer(S);
    assert.ok(E.auj(S) <= S.d && E.auj(S) > joue, `${joue} puis ${E.auj(S)} avant ${S.d}`);
    if (E.auj(S) < S.d) libres++;
    // Le compte rendu porte la date du match, pas celle du suivant
    for (const a of S.art.filter(a => a.id > avant)) assert.ok(a.d >= joue && a.d <= joue + 1, `article du ${a.d}, match du ${joue}`);
  }
  assert.ok(libres > 0, 'aucune journée libre rencontrée');
});
