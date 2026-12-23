const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const D = require('../src/draft.js');
const F = require('../src/farm.js');
const G = require('../src/gestion.js');

const partie = i => { const S = D.assurer(F.assurer(C.assurer(E.newLeague(i)))); G.assurer(S); return S; };
const entraineur = S => S.P[S.teams[S.me].L.F[0][0]];

test('liste des blessés à long terme : l’allègement vient du placement, le retour exige de la place', () => {
  const S = partie(0), p = entraineur(S), avant = C.espace(S, S.me);
  p.inj = 10; assert.ok(!G.placer(S, p.i).ok);
  p.inj = 40; assert.strictEqual(C.espace(S, S.me), avant);
  assert.ok(G.placer(S, p.i).ok);
  assert.strictEqual(C.espace(S, S.me), avant + C.coup(p));
  p.inj = 0;
  assert.ok(!E.gameLines(S, S.me).F.flat().includes(p.i), 'rétabli mais pas activé : il ne joue pas');
  S.frais.push({ t: S.me, lib: 'test', montant: C.espace(S, S.me), an: 1 });
  assert.ok(!G.activer(S, p.i).ok);
  S.frais.pop();
  if (avant >= 0) { assert.ok(G.activer(S, p.i).ok); assert.ok(!p.ltir); }
});

test('ballottage : une réclamation amène le joueur, sinon il descend au club-école', () => {
  const S = partie(1);
  const p = G.placerAutre(S);
  assert.ok(p && p.t !== S.me);
  // J'ai la priorité quand je suis dernier
  const de = p.t;
  S.frais = S.frais.filter(f => f.t !== S.me);
  for (const x of E.roster(S, S.me)) x.k.sal = C.minimum(S.yr);
  assert.ok(G.reclamer(S, p.i).reclame);
  const hasard = Math.random; Math.random = () => .99;
  try { G.jour(S); } finally { Math.random = hasard; }
  assert.strictEqual(p.t, S.me);
  const q = G.placerAutre(S), club = q.t;
  S.d += G.DUREE; Math.random = () => .99;
  try { G.jour(S); } finally { Math.random = hasard; }
  assert.strictEqual(q.t, -4); assert.strictEqual(q.ferme, club); assert.ok(de >= 0);
});

test('arbitrage : la décision reste entre l’offre et la demande', () => {
  for (let n = 0; n < 20; n++) {
    const S = partie(2), p = entraineur(S);
    S.ph = 'intersaison'; p.k.an = 0; p.age = 25; p.sais = 5; p.ancien = 1500;
    assert.ok(G.arbitrable(S, p));
    const x = G.audience(S, p.i, 2);
    assert.ok(x.ok && x.sal >= x.offre && x.sal <= x.demande);
    if (x.signe) assert.strictEqual(p.k.an, 2);
    else { assert.ok(G.desister(S, p.i).ok); assert.strictEqual(p.t, -1); }
  }
});

test('arbitrage : sous le seuil, le contrat est signé et le montant est rendu', () => {
  const S = partie(3), p = entraineur(S);
  S.ph = 'intersaison'; p.k.an = 0; p.age = 24; p.sais = 4; p.ancien = 850; p.a = p.a.map(() => 8);
  const x = G.audience(S, p.i, 1);
  assert.ok(x.ok && x.signe && Number.isFinite(x.sal));
  assert.strictEqual(p.k.sal, x.sal);
});
