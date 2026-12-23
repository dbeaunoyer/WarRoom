const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const F = require('../src/farm.js');
const V = require('../src/room.js');
const N = require('../src/negotiation.js');

const partie = () => { const S = F.assurer(C.assurer(E.newLeague(0))); V.assurer(S); return S; };
const cible = S => { const p = E.roster(S, S.me).find(x => x.p !== 'G'); p.k = { sal: 3000, an: 1, type: 'STD', cl: null, ret: [] }; p.age = 25; return p; };

test('une offre trop basse reçoit une réponse, et l’agent finit par rompre', () => {
  const S = partie(), p = cible(S), d = N.dossier(S, p.i);
  d.off.sal = 850;
  let r;
  for (let k = 0; k < N.PATIENCE && !r?.rompu; k++) r = N.proposer(S, p.i);
  assert.ok(r.rompu);
  assert.ok(d.msgs.length >= 3);
  assert.strictEqual(N.proposer(S, p.i).ok, false);
  S.d += 30;
  d.off.sal = C.maximum(S.yr); p.k.sal = 3000;
  assert.strictEqual(N.bloque(S, p, d), false);
});

test('une offre à la hauteur de la demande est signée, avec bonis et promesse', () => {
  const S = partie(), p = cible(S), d = N.dossier(S, p.i), v = N.voulu(S, p, d);
  Object.assign(d.off, { an: v.an, sal: v.sal, sb: v.sb, cl: v.cl, role: v.role });
  const r = N.proposer(S, p.i);
  assert.ok(r.accepte, JSON.stringify(r));
  assert.strictEqual(p.k.prol.sal, v.sal);
  if (v.sb) assert.ok(p.k.prol.sb > 0);
  if (v.role) assert.ok(S.promesses.some(x => x.i === p.i));
});

test('les bonis et le rôle font baisser le prix ; les bonis survivent au rachat', () => {
  const S = partie(), p = cible(S), base = { an: 5, cl: '', role: 0, sb: 0 };
  assert.ok(N.exige(S, p, { ...base, sb: 50 }) <= N.exige(S, p, base));
  assert.ok(N.exige(S, p, { ...base, role: 2 }) <= N.exige(S, p, base) || N.attendu(S, p) === 0);
  p.age = 30; p.k = { sal: 6000, an: 3, type: 'STD', cl: null, ret: [], sb: 1500 };
  assert.deepStrictEqual(C.rachat(S, p), { an: 6, montant: 1500, sb: 1500 });
});

test('le joueur juge l’ensemble : ce qui manque peut être compensé', () => {
  const S = partie(), p = cible(S); p.age = 31; p.k.sal = 3000;
  const d = N.dossier(S, p.i), v = N.voulu(S, p, d);
  // Un vétéran accepte moins par saison pour une année de plus, et exige plus pour une de moins
  const base = { an: v.an, cl: v.cl, role: v.role, sb: v.sb, bonis: 0 };
  if (v.an < C.dureeMax(S, p)) assert.ok(N.exige(S, p, { ...base, an: v.an + 1 }) < N.exige(S, p, base));
  if (v.an > 1) assert.ok(N.exige(S, p, { ...base, an: v.an - 1 }) > N.exige(S, p, base));
  // Sans clause ni rôle promis, mais mieux payé : il signe et le dit
  Object.assign(d.off, { an: v.an, sal: Math.round(v.sal * 1.15 / 25) * 25, sb: 0, cl: '', role: 0 });
  const r = N.proposer(S, p.i);
  assert.ok(r.accepte, JSON.stringify(r));
  if (v.sb || v.cl || v.role) assert.match(d.msgs.at(-1)[1], /pas tout/);
});

test('la souplesse reste petite et ne change pas d’un essai à l’autre', () => {
  const S = partie(), p = cible(S), d = N.dossier(S, p.i), v = N.voulu(S, p, d);
  const off = { an: v.an, sal: v.sal, sb: v.sb, cl: v.cl, role: v.role, bonis: 0 };
  assert.strictEqual(N.plancher(S, p, d, off), N.plancher(S, p, d, off));
  assert.ok(N.plancher(S, p, d, off) >= N.seuil(S, p, d, off) * .94);
});
