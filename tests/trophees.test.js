const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), C = require('../src/contracts.js'), D = require('../src/draft.js'), F = require('../src/farm.js'), T = require('../src/trade.js');

test('une saison complète remet tous les trophées', () => {
  const S = E.newLeague(0); C.assurer(S); F.assurer(S); D.assurer(S); F.completer(S);
  for (let k = 0; S.ph !== 'done' && k < 500; k++) T.jouer(S);
  const joueurs = new Set(S.aw.map(a => a[0])), clubs = new Set(S.awc.map(a => a[0]));
  assert.strictEqual(joueurs.size, 16);
  assert.strictEqual(clubs.size, 6);
  for (const a of S.aw) assert.ok(S.P[a[1]] && a[2], a[0]);
  for (const a of S.awc) assert.ok(a[1] && S.teams[a[4]], a[0]);
});
