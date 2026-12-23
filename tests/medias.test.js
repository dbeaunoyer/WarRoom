const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const F = require('../src/farm.js');
const V = require('../src/room.js');
const Co = require('../src/courrier.js');

test('les entrevues se renouvellent et nomment le bon joueur', () => {
  const S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S); V.assurer(S);
  const vus = [];
  for (let n = 0; n < 12; n++) { S.d += 30; Co.relever(S); const m = S.mail.find(m => m.entrevue != null && m.d === S.d); if (m) { vus.push(m.entrevue); assert.ok(!/\{joueur\}/.test(m.suj + m.corps.join(''))); assert.strictEqual(Co.choix(m).length, 3); } }
  assert.ok(vus.length >= 10 && new Set(vus).size === vus.length, vus.join());
});

test('une saison complète ne repose pas vite la même question de presse', () => {
  const S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S); V.assurer(S);
  const vus = [];
  for (let n = 0; n < 82; n++) { E.finishDay(S); V.apres(S, S.res[S.r - 1], 'season'); if (S.conf && V.question(S)) { assert.ok(!/\{joueur\}/.test(V.question(S).texte)); vus.push(S.conf.n); V.repondre(S, 0); } }
  assert.ok(new Set(vus.slice(0, 8)).size === Math.min(8, vus.length), vus.join());
});
