const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const T = require('../src/trade.js');
const P = require('../src/pause.js');
const C = require('../src/contracts.js');
const F = require('../src/farm.js');
const D = require('../src/draft.js');
const V = require('../src/room.js');
const neuve = () => { const S = F.assurer(C.assurer(E.newLeague(0))); D.assurer(S); V.assurer(S); return S; };

function jusqua(S, d) { for (let n = 0; S.d < d && n < 200; n++) T.jouer(S); return S; }

test('Mondial junior puis étoiles : un or, des gagnants aux sept épreuves, un bilan', () => {
  const S = jusqua(neuve(), 100), M = S.mondial;
  assert.strictEqual(M.equipes.length, 8);
  assert.strictEqual(M.podium.length, 3);
  assert.strictEqual(new Set(M.podium).size, 3);
  assert.strictEqual(M.matchs.length, 3 * 4 + 4 + 2 + 2);
  assert.ok(Object.keys(M.stats).every(i => S.P[i].age <= 19));
  assert.strictEqual(S.etoiles, undefined);
  jusqua(S, P.ETOILES);
  const E3 = S.etoiles;
  assert.strictEqual(E3.epreuves.length, 7);
  assert.ok(E3.epreuves.every(e => e.res.length >= 4 && S.P[e.res[0].i] && Number.isFinite(e.res[0].v)));
  assert.strictEqual(E3.matchs.length, 3);
  assert.ok(S.bilanMi.note && S.bilanMi.rang >= 1);
  assert.ok(S.bilanMi.pistes.length <= 3 && S.bilanMi.pistes.every(x => x.rang > S.teams.length * .6 && x.piste));
  const epreuves = JSON.stringify(E3);
  T.jouer(S);
  assert.strictEqual(JSON.stringify(S.etoiles), epreuves);
});
