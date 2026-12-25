const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');

test('reprise vidéo : le pointage reste juste et les contestations perdues coûtent 2 puis 4 minutes', () => {
  const S = E.newLeague(0);
  let contestes = 0, perdus = 0, doubles = 0, refuses = 0;
  for (let n = 0; n < 700; n++) {
    const m = E.mk(S, { h: n % 32, a: (n + 1) % 32 });
    m.dg = 0;
    while (!m.over) { if (m.attente) m.decider(true); else m.step(); }
    for (const k of [0, 1]) assert.strictEqual(m.goals.filter(g => g[0] === k).length + (m.x === 'TB' && m.sd[k].sc > m.sd[1 - k].sc ? 1 : 0), m.sd[k].sc);
    for (const r of m.revues || []) { if (!r.auto && r.motif !== 'majeure') { contestes++; if (r.perdu) perdus++; if (r.minutes === 4) doubles++; } if (r.annule && r.motif !== 'majeure') refuses++; }
    for (const k of [0, 1]) assert.strictEqual(m.pens.filter(p => p[0] === k && /contestation/.test(p[4])).length, m.sd[k].rates || 0);
  }
  assert.ok(contestes > 40 && perdus > 5 && refuses > 10, `${contestes} ${perdus} ${doubles} ${refuses}`);
  // Deux contestations perdues dans le même match sont rares : la règle se vérifie directement
  const m = E.mk(S, { h: 0, a: 1 });
  assert.strictEqual(m.minutesDefi(0), 2);
  m.sd[0].rates = 1;
  assert.strictEqual(m.minutesDefi(0), 4);
});

test('reprise vidéo : une simulation complète ne reste jamais en attente', () => {
  const S = E.newLeague(0);
  for (let n = 0; n < 200; n++) { const m = E.mk(S, { h: 0, a: 1 }); m.dg = 0; m.run(); assert.ok(m.over && !m.attente); }
});

test('les images de reprise se tiennent : tout est placé, l’attaquant va vers le but et le gardien regarde la rondelle', () => {
  const Reprise = require('../src/reprise.js'), ecart = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
  for (const motif of Object.keys(Reprise.NOMS)) for (const faute of [true, false]) {
    const vues = Reprise.angles(motif, faute, '#123456', '#654321', { tireur: 88 }); assert.ok(vues.length > 1 && vues[0].note && vues[0].guides);
    for (const [n, sc] of vues.entries()) {
    assert.equal(sc.plans.length, 4); assert.ok(sc.cam && (!n || sc.doute)); assert.doesNotMatch(sc.svg + sc.guides, /NaN|undefined/);
    const ids = [...sc.svg.matchAll(/<g id="(\w+)" class="bouge"/g)].map(m => m[1]);
    for (const id of ids) assert.ok(sc.plans.every(p => p[id]?.every(Number.isFinite)), `${motif} : ${id} sans position`);
    for (const p of sc.plans) for (const id of Object.keys(p)) assert.ok(id === 'zoom' || ids.includes(id), `${motif} : ${id} n’est pas dessiné`);
    if (motif !== 'obstruction' || n) continue;
    assert.ok(sc.svg.includes('>88<'));
    for (const p of sc.plans) { for (const k of ['a', 's', 'c']) assert.ok(Math.abs(p[k][2]) < 60, `${k} tourne le dos au filet`); }
    const { g, r } = sc.plans[0]; assert.ok(ecart(g[2], Math.atan2(r[1] - g[1], r[0] - g[0]) * 180 / Math.PI) < 25, 'le gardien ne regarde pas la rondelle');
    }
  }
});
