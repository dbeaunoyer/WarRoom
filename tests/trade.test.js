const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const Trade = require('../src/trade.js');

function verifier(S) {
  for (const t of S.teams) {
    const r = E.roster(S, t.id), miens = new Set(r.map(p => p.i)), L = t.L;
    assert.strictEqual(r.length, 25, 'effectif de 25');
    const habilles = [...L.F.flat(), ...L.D.flat()];
    assert.strictEqual(new Set(habilles).size, 18, 'aucun doublon');
    for (const i of [...habilles, ...L.G, ...L.PP.flat(), ...L.PK.flat()]) assert.ok(miens.has(i), 'joueur d’une autre équipe dans l’alignement');
    for (const u of [...L.PP, ...L.PK]) assert.strictEqual(new Set(u).size, u.length);
  }
}

test('accepter toutes les offres garde les alignements valides', () => {
  let echanges = 0;
  for (let essai = 0; essai < 15; essai++) {
    const S = E.newLeague(essai % 8);
    for (let i = 0; i < 200 && S.ph !== 'done'; i++) {
      Trade.jouer(S);
      for (const o of [...(S.offres || [])]) {
        const { veut, donne, de } = o;
        if (!Trade.accepter(S, o.id)) continue;
        echanges++;
        assert.strictEqual(S.P[veut].t, de);
        assert.strictEqual(S.P[donne].t, S.me);
        verifier(S);
      }
    }
    assert.strictEqual(S.ph, 'done');
  }
  assert.ok(echanges > 30, `seulement ${echanges} échanges`);
});

test('les offres sont comparables, limitées à trois et cessent à la date limite', () => {
  const S = E.newLeague(0);
  for (let i = 0; i < 30; i++) Trade.proposer(S);
  assert.strictEqual(S.offres.length, 3);
  for (const o of S.offres) {
    const rapport = Trade.valeur(S.P[o.donne]) / Trade.valeur(S.P[o.veut]);
    assert.ok(rapport >= 0.82 && rapport <= 1.12);
  }
  Trade.refuser(S, S.offres[0].id);
  assert.strictEqual(S.offres.length, 2);
  while (S.r < Trade.LIMITE) Trade.jouer(S);
  assert.strictEqual(S.offres.length, 0);
  assert.strictEqual(Trade.proposer(S), null);
});
