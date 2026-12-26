const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const F = require('../src/farm.js');
const V = require('../src/room.js');
const N = require('../src/negotiation.js');
const partie = () => { const S = F.assurer(C.assurer(E.newLeague(0))); V.assurer(S); return S; };
const cible = S => { const p = E.roster(S, S.me).find(x => x.p !== 'G'); p.k = { sal: 3000, an: 1, type: 'STD', cl: null, ret: [] }; p.age = 27; return p; };
const tot = l => l.reduce((a, b) => a + b, 0);

test('les règles d’une saison à l’autre', () => {
  const S = partie(), ok = (...par) => C.verifierPar(S, par).ok;
  assert.ok(ok(6000, 6000, 6000)); assert.ok(ok(10000, 8600, 7100)); assert.ok(!ok(10000, 8500, 7000), 'sous 71 %'); assert.ok(!ok(10000, 7900, 7900), 'plus de 20 % d’un coup');
  assert.ok(ok(4000, 8000, 8000)); assert.ok(!ok(4000, 8100, 8100), 'plus du double'); assert.ok(!ok(3000, 4000, 7500), 'hausse trop forte');
  assert.ok(!ok(21000, 20000, 19000), 'au-dessus du maximum'); assert.ok(!ok(840, 1200, 1200), 'sous le minimum');
});

test('les répartitions toutes faites respectent les règles et le total, à tous les prix', () => {
  const S = partie(); let n = 0;
  for (const sal of [900, 1200, 2025, 3725, 6000, 9375, 15000, 19000]) for (let an = 2; an <= 7; an++) for (const q of ['tot', 'tard']) for (const sb of [0, .25, .6]) {
    const par = C.repartir(S, sal, an, q, 1, Math.round(sal * sb)); if (!par) continue; n++;
    assert.strictEqual(tot(par), sal * an); assert.ok(C.verifierPar(S, par, 1, Math.round(sal * sb)).ok); assert.strictEqual(Math.sign(C.pente(par)), q === 'tot' ? 1 : -1);
  }
  assert.ok(n > 200, `${n}`);
});

test('payer tôt fait baisser le prix, payer tard le monte, et le contrat signé garde ses saisons', () => {
  const S = partie(), p = cible(S), d = N.dossier(S, p.i), v = N.voulu(S, p, d);
  const an = Math.max(3, v.an); Object.assign(d.off, { an, sal: v.sal, sb: 0, cl: v.cl, role: v.role });
  const egal = N.exige(S, p, d.off); assert.ok(N.repartition(S, p.i, 'tot')); const t = N.exige(S, p, d.off); assert.ok(N.repartition(S, p.i, 'tard')); const r = N.exige(S, p, d.off);
  assert.ok(t < egal && egal < r, `${t} ${egal} ${r}`);
  N.repartition(S, p.i, 'tot'); d.off.sal = Math.round(v.sal * 1.2 / 25) * 25; N.ajusterPar(S, p.i);
  const par = [...d.off.par], x = N.proposer(S, p.i); assert.ok(x.accepte, JSON.stringify(x));
  const k = p.k.prol; assert.deepStrictEqual(k.par, par); assert.strictEqual(k.sal, d.off.sal);
  // Deux ans plus tard : il reste les dernières saisons, et le plafond compte toujours la moyenne
  p.k = { ...k, an: k.an - 1 }; assert.deepStrictEqual(C.paie(p.k), par.slice(1)); assert.strictEqual(C.coup(p), k.sal);
  const avec = C.rachat(S, p).montant, sans = (() => { const y = p.k; p.k = { ...y, par: undefined }; const m = C.rachat(S, p).montant; p.k = y; return m; })(); assert.ok(avec < sans, 'le rachat coûte moins cher');
});

test('saison par saison : les boutons bloquent aux limites et le cap suit la moyenne', () => {
  const S = partie(), p = cible(S), d = N.dossier(S, p.i); Object.assign(d.off, { an: 4, sal: 5000, sb: 0 });
  let n = 0; while (N.saison(S, p.i, 0, 100)) assert.ok(++n < 60);
  assert.ok(n > 5); assert.strictEqual(d.off.sal, Math.round(tot(d.off.par) / 4)); assert.ok(C.verifierPar(S, d.off.par, 1).ok);
  d.off.sal += 300; N.ajusterPar(S, p.i); assert.strictEqual(d.off.rep, 'perso'); assert.ok(Math.abs(tot(d.off.par) - d.off.sal * 4) <= 4);
  d.off.an = 5; N.ajusterPar(S, p.i); assert.strictEqual(d.off.par, null); assert.strictEqual(d.off.rep, 'egal');
});
