// Gaucher ou droitier : les paires, l'avantage numérique et la valeur d'échange en tiennent compte.
const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), Trade = require('../src/trade.js');

test('l’alignement automatique met chaque défenseur de son côté quand la paire le permet', () => {
  const S = E.newLeague(0);
  for (const t of S.teams) for (const [a, b] of t.L.D) {
    const mal = [E.malPlace(S.P[a], 0), E.malPlace(S.P[b], 1)];
    assert.ok(!(mal[0] && mal[1]), 'jamais les deux à l’envers');
    if (E.MAIN(S.P[a]) !== E.MAIN(S.P[b])) assert.ok(!mal[0] && !mal[1]);
  }
});

test('un défenseur du mauvais côté défend moins bien ; une unité d’un seul côté se reconnaît', () => {
  const S = E.newLeague(0), m = new E.Match(S, 0, 1, false), s = m.sd[0]; s.ln = 0;
  const u = [...s.L.F[0], ...s.L.D[0]], [g, d] = s.L.D[0]; S.P[g].h = 'G'; S.P[d].h = 'D';
  const bon = m.rate(s, u).d; S.P[g].h = 'D'; S.P[d].h = 'G';
  assert.ok(m.rate(s, u).d < bon && m.revers(s, g) && m.revers(s, d));
  s.ln = -1; const special = m.rate(s, u).d; S.P[g].h = 'G'; S.P[d].h = 'D'; assert.strictEqual(m.rate(s, u).d, special, 'seulement à forces égales');
  const pp = S.teams[0].L.PP[0]; for (const i of pp) S.P[i].h = 'G'; assert.ok(E.unCote(S, pp));
  S.P[pp.find(i => S.P[i].p !== 'D')].h = 'D'; assert.ok(!E.unCote(S, pp));
});

test('un défenseur droitier vaut un peu plus cher, pas un attaquant', () => {
  const S = E.newLeague(0), v = (p, h) => { p.h = h; return Trade.valeur(p); }, D = S.P.find(p => p.p === 'D' && p.t === 3), C = S.P.find(p => p.p === 'C' && p.t === 3);
  assert.ok(Math.abs(v(D, 'D') / v(D, 'G') - 1.08) < 1e-9); assert.strictEqual(v(C, 'D'), v(C, 'G'));
});
