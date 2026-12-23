const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');

const sum = (list, f) => list.reduce((s, x) => s + f(x), 0);
const playSeason = () => {
  const S = E.newLeague(0);
  for (let i = 0; i < 200 && S.ph !== 'done'; i++) E.finishDay(S);
  return S;
};

test('une saison complète mène à un champion', () => {
  const S = playSeason();
  assert.strictEqual(S.ph, 'done');
  assert.strictEqual(S.res.length, 56);
  assert.ok(S.teams[S.champ]);
  for (const t of E.table(S)) assert.strictEqual(t.gp, 56);
});

test('les sommaires concordent avec les statistiques', () => {
  const S = playSeason();
  const boxes = S.res.flat();
  const skaters = S.P.filter(p => p.p !== 'G');
  assert.strictEqual(sum(boxes, b => b.go.length), sum(skaters, p => p.s[1]));
  assert.strictEqual(sum(boxes, b => sum(b.pn, x => x[5])), sum(skaters, p => p.s[4]));
  // Le dernier total affiché pour un joueur est son total de la saison.
  const goals = {}, assists = {};
  for (const b of boxes) {
    for (const g of [...b.go].sort((x, y) => x[1] - y[1] || x[2] - y[2])) {
      goals[g[3]] = Math.max(goals[g[3]] || 0, g[7]);
      [g[4], g[5]].filter(i => i >= 0).forEach((i, n) => { assists[i] = Math.max(assists[i] || 0, g[8 + n]); });
    }
  }
  for (const [i, n] of Object.entries(goals)) assert.strictEqual(n, S.P[i].s[1]);
  for (const [i, n] of Object.entries(assists)) assert.strictEqual(n, S.P[i].s[2]);
});

test('une nouvelle saison remet les statistiques à zéro', () => {
  const S = playSeason();
  E.replay(S);
  assert.strictEqual(S.ph, 'season');
  assert.strictEqual(S.hist.length, 1);
  assert.strictEqual(sum(S.P, p => sum(p.s, x => x)), 0);
});
