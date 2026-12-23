const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const F = require('../src/farm.js');
const V = require('../src/room.js');

const partie = () => { const S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S); V.assurer(S); return S; };

test('parler à un joueur change son moral, et une promesse trahie coûte plus cher', () => {
  const S = partie(), p = E.roster(S, S.me)[0];
  p.moral = 70; p.demande = false;
  const a = V.discuter(S, p.i, 'reste');
  assert.ok(a.ok && p.moral > 70 && p.assure === S.yr);
  assert.ok(!V.discuter(S, p.i, 'avis').ok);
  S.d += 8;
  const avant = p.moral, b = V.discuter(S, p.i, 'echange');
  assert.ok(b.ok && p.moral <= avant - 15 && p.trahi === S.yr);
  assert.match(b.reponse, /bougeais pas/);
});
