const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), C = require('../src/contracts.js'), F = require('../src/farm.js'), V = require('../src/room.js'), Di = require('../src/discipline.js'), T = require('../src/trade.js');
const partie = () => { const S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S); V.assurer(S); return S; };

test('le joueur dit son vrai problème, et une promesse est suivie match par match', () => {
  const S = partie(); for (let n = 0; n < 6; n++) T.jouer(S);
  const L = S.teams[S.me].L, p = S.P[L.F[0][0]], q = E.roster(S, S.me).filter(x => x.p === p.p && !L.F.slice(0, 2).flat().includes(x.i) && L.F.flat().includes(x.i))[0];
  p.a = p.a.map(() => 18); S.promesses = []; p.demande = false; p.inj = 0; p.moral = 50; delete p.vuDG;
  L.F = L.F.map(u => u.map(i => i === p.i ? q.i : i === q.i ? p.i : i));
  assert.strictEqual(V.sujet(S, p).cle, 'role'); assert.strictEqual(V.reponses(S, p).length, 4);
  const r = V.causer(S, p.i, 'promesse');
  assert.ok(r.ok && r.apres > r.avant && r.gage === 'role'); assert.strictEqual(V.promesse(S, p).total, 8); assert.strictEqual(V.sujet(S, p).cle, 'promesse');
  assert.ok(!V.causer(S, p.i, 'defi').ok, 'pas deux fois de suite'); assert.ok(V.attenteDG(S, p) > 0); assert.strictEqual(p.echos.length, 1);
});

test('toutes les réponses offertes fonctionnent, pour tous les joueurs et tous les moraux', () => {
  const S = partie(); for (let n = 0; n < 25; n++) T.jouer(S);
  const vus = new Set();
  for (const p of E.roster(S, S.me)) for (const m of [20, 55, 85]) for (const dem of [false, true]) {
    p.moral = m; p.demande = dem; S.promesses = S.promesses.filter(x => x.i !== p.i);
    for (const { k, b, note } of V.reponses(S, p)) {
      const c = JSON.parse(JSON.stringify(p)), l = S.promesses.length; delete p.vuDG;
      const r = V.causer(S, p.i, k); assert.ok(r.ok && r.dit && r.reponse && b && note, k); vus.add(k);
      Object.keys(p).forEach(x => delete p[x]); Object.assign(p, c); S.promesses.length = l;
    }
  }
  assert.ok(vus.size >= 8, [...vus].join());
});

test('parler à un joueur n’efface pas son dossier disciplinaire', () => {
  const S = partie(), p = E.roster(S, S.me)[0]; p.disc = { s: [{ yr: S.yr, d: 1, n: 2 }], g: [], auto: 0 };
  assert.ok(V.discuter(S, p.i, 'reste').ok); assert.strictEqual(p.disc.s.length, 1);
  assert.doesNotThrow(() => Di.juger(S, p, { w: 'un coup à la tête', n: 2, min: 1 }));
});

test('les phrases ne se répètent pas d’une conversation à l’autre', () => {
  const S = partie(); for (let n = 0; n < 25; n++) T.jouer(S);
  const dits = [], siens = [], echos = [];
  for (let tour = 0; tour < 3; tour++) { for (const p of E.roster(S, S.me)) {
    assert.strictEqual(V.sujet(S, p).dit, V.sujet(S, p).dit, 'la phrase ne change pas sous les yeux');
    const l = V.reponses(S, p).filter(x => x.k !== 'echange'); if (!l.length) continue;
    delete p.vuDG; const r = V.causer(S, p.i, l[(p.i + tour) % l.length].k); assert.ok(r.ok);
    for (const t of [r.sujet.dit, r.dit, r.reponse]) assert.ok(t && !/undefined|NaN|null|\[object/.test(t), t);
    siens.push(r.sujet.dit); dits.push(r.dit); echos.push(r.reponse);
  } S.d += 11; }
  const pareil = l => l.filter((x, i) => x === l[i - 1]).length;
  console.log(`${siens.length} conversations : ${new Set(siens).size}, ${new Set(dits).size}, ${new Set(echos).size} phrases`);
  assert.strictEqual(pareil(siens) + pareil(dits) + pareil(echos), 0);
  const tour1 = new Set(siens.slice(0, 22)).size;
  assert.ok(new Set(siens).size > siens.length * .55); assert.ok(tour1 >= 20, tour1 + ' phrases différentes sur les 22 premières');
});
