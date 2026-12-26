// Ce que l'écran de match annonce : les bagarres et les avantages numériques
const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js');
const S = E.newLeague(3), match = (h, a) => E.mk(S, { h, a });

test('l’avantage dit qui en profite, à combien on joue et le temps qui reste avant que ça change', () => {
  const m = match(1, 2), pen = (k, ...l) => m.sd[k].pen = l.map(left => ({ left, minor: true }));
  assert.equal(m.avantage(), null);
  pen(0, 80); assert.deepEqual(m.avantage(), { k: 1, n: [5, 4], reste: 80 });
  pen(0, 120, 40); assert.deepEqual(m.avantage(), { k: 1, n: [5, 3], reste: 40 });
  pen(0, 100); pen(1, 60); assert.equal(m.avantage(), null);
  pen(0, 100, 60); assert.deepEqual(m.avantage(), { k: 1, n: [4, 3], reste: 60 });
  pen(0, 20, 60, 120); pen(1); assert.equal(m.avantage().reste, 60);
});

test('chaque bagarre garde ses deux joueurs et le gagnant annoncé au fil', () => {
  let vues = 0;
  for (let i = 0; i < 160; i++) {
    const m = match(i % 32, (i + 7) % 32); let an = 0;
    while (!m.over) { if (m.attente) m.decider(false); else m.step(); const a = m.avantage(); if (a) { an++; assert.ok(a.reste > 0 && a.reste % 20 === 0 && a.n[0] > a.n[1]); } }
    const l = m.log.filter(x => / a le dessus sur /.test(x.x)), c = m.combats || [];
    assert.equal(c.length, l.length); c.forEach(([a, b, w], n) => { vues++; assert.ok(m.sd[0].b[a] && m.sd[1].b[b]); assert.ok(l[n].x.includes(`${m.nm(w ? b : a)} a le dessus sur ${m.nm(w ? a : b)}`)); });
  }
  assert.ok(vues > 5);
});

test('un article sur un joueur sans club ne fait plus planter les Nouvelles', () => {
  const ui = require('node:fs').readFileSync(require('node:path').join(__dirname, '../src/ui.js'), 'utf8');
  const def = ui.match(/const SANS_CLUB = .*?;/)[0], T = ui.match(/T = (i => S\.teams\[i\] \|\| SANS_CLUB)/)[1], art = ui.match(/const couleurArt = a => .*?;\n/)[0];
  const couleur = new Function('S', `${def} const T = ${T}, rubrique = () => 'ligue'; ${art} return couleurArt;`)(S);
  for (const joueurs of [[[5, null]], [[5, -1]], [], undefined]) assert.match(couleur({ joueurs }), /#566070/);
  assert.ok(couleur({ joueurs: [[5, null], [6, 9]] }).includes(S.teams[9].c1));
});
