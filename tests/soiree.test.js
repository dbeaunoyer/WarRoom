const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');

test('tirs de barrage : les tireurs choisis dans les lignes passent en premier, dans l’ordre', () => {
  const S = E.newLeague(0);
  const choix = [...S.teams[0].L.D.flat()].slice(0, 5).reverse();
  S.teams[0].L.SO = [choix];
  let vus = 0;
  for (let n = 0; n < 400 && vus < 5; n++) {
    const m = E.mk(S, { h: 0, a: 1 }); m.run();
    if (m.x !== 'TB' || m.sd[0].hurt.size) continue;
    vus++;
    const tirs = m.log.filter(e => e.ty === 'so' && e.k === 0).map(e => e.x.split(' : ')[0]);
    assert.deepStrictEqual(tirs.slice(0, 3), choix.slice(0, tirs.length).slice(0, 3).map(i => m.nm(i)));
  }
  assert.ok(vus > 0);
});

test('une ancienne partie sans tireurs en reçoit cinq', () => {
  const S = E.newLeague(0);
  delete S.teams[3].L.SO;
  assert.strictEqual(E.tireurs(S, 3).length, 5);
});

test('bâton brisé, dégagement refusé et foule apparaissent dans les matchs', () => {
  const S = E.newLeague(0), vu = new Set();
  for (let n = 0; n < 250; n++) for (const e of E.mk(S, { h: n % 32, a: (n + 1) % 32 }).run().log) {
    const t = e.x || '';
    if (/casse son bâton/.test(t)) vu.add('baton');
    if (/pas de changement/.test(t)) vu.add('degagement');
    if (/La foule|huées|gradins|La vague|partisans/.test(t)) vu.add('foule');
  }
  assert.strictEqual(vu.size, 3, [...vu].join());
});

test('temps d’arrêt une seule fois, et le patineur de plus suit la priorité du DG', () => {
  const S = E.newLeague(0), g = E.today(S).find(x => x.h === S.me || x.a === S.me), k = g.h === S.me ? 0 : 1;
  E.sixiemes(S, S.me);
  const choisi = S.teams[S.me].L.F[3][2]; S.teams[S.me].L.SX = [[choisi]];
  const m = E.mk(S, g); m.dg = k; m.mom = k ? .8 : -.8;
  assert.ok(m.tempsArret(k));
  assert.ok((k ? -m.mom : m.mom) > 0);
  assert.ok(!m.tempsArret(k));
  const s = m.sd[k]; s.pulled = true;
  for (let n = 0; n < 20; n++) assert.ok(m.ice(s, 5, 5).includes(choisi));
});
