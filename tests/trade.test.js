const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const Trade = require('../src/trade.js');
const C = require('../src/contracts.js');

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
    const S = C.assurer(E.newLeague(essai % 8));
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
  const S = C.assurer(E.newLeague(0));
  for (let i = 0; i < 30; i++) Trade.proposer(S);
  assert.strictEqual(S.offres.length, 3);
  for (const o of S.offres) {
    const rapport = Trade.valeur(S.P[o.donne], S) / Trade.valeur(S.P[o.veut], S);
    assert.ok(rapport >= 0.82 && rapport <= 1.12);
  }
  Trade.refuser(S, S.offres[0].id);
  assert.strictEqual(S.offres.length, 2);
  while (S.r < Trade.LIMITE) Trade.jouer(S);
  assert.strictEqual(S.offres.length, 0);
  assert.strictEqual(Trade.proposer(S), null);
});

test('mes propositions : acceptées à bon prix, refusées sinon, sans échange perdant pour l’autre équipe', () => {
  const vus = { oui: 0, contre: 0, non: 0 };
  for (let essai = 0; essai < 10; essai++) {
    const S = C.assurer(E.newLeague(essai % 8));
    for (const leur of S.P.filter(p => p.t !== S.me)) {
      const mien = E.roster(S, S.me)[(leur.i * 7) % 25];
      const rapport = Trade.valeur(mien, S) / Trade.valeur(leur, S), de = leur.t, avant = (S.offres || []).length;
      const r = Trade.soumettre(S, mien.i, leur.i);
      vus[r.reponse]++;
      if (r.reponse === 'oui') {
        assert.ok(rapport >= 0.98);
        assert.strictEqual(leur.t, S.me);
        assert.strictEqual(mien.t, de);
        verifier(S);
      } else {
        assert.strictEqual(leur.t, de);
        if (r.reponse === 'non') assert.strictEqual((S.offres || []).length, avant);
        else assert.ok(Trade.valeur(S.P[r.offre.veut], S) >= Trade.valeur(leur, S) * 0.98);
      }
    }
  }
  assert.ok(vus.oui && vus.contre && vus.non, JSON.stringify(vus));
});
