const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const Trade = require('../src/trade.js');
const C = require('../src/contracts.js');
const D = require('../src/draft.js');

function verifier(S, avant = 0) {
  for (const t of S.teams) {
    const r = E.roster(S, t.id), miens = new Set(r.map(p => p.i)), L = t.L;
    const n = C.places(S, t.id) - r.filter(p => p.urg).length; // les rappelés d’urgence sont en surplus
    assert.ok(r.length >= 20 && n <= Math.max(23, t.id === S.me ? avant : 0), `effectif ${n}, club ${t.id === S.me ? "humain" : "ordinateur"}, ${r.length} en tout`);
    const habilles = [...L.F.flat(), ...L.D.flat()];
    assert.strictEqual(new Set(habilles).size, 18, 'aucun doublon');
    for (const i of [...habilles, ...L.G, ...L.PP.flat(), ...L.PK.flat()]) assert.ok(miens.has(i), 'joueur d’une autre équipe dans l’alignement');
    for (const u of [...L.PP, ...L.PK]) assert.strictEqual(new Set(u).size, u.length);
  }
}

test('accepter toutes les offres garde les alignements valides', () => {
  let echanges = 0;
  for (let essai = 0; essai < 2; essai++) {
    const S = D.assurer(C.assurer(E.newLeague(essai % 8))); // les potentiels comptent dans la valeur
    for (let i = 0; i < 200 && S.ph !== 'done'; i++) {
      Trade.jouer(S);
      for (const o of [...(S.offres || [])]) {
        const { veut, donne, de, cl } = o;
        // Des blessés revenus peuvent déjà me mettre en trop : l'échange ne doit pas empirer ça
        const avant = C.places(S, S.me) - E.roster(S, S.me).filter(p => p.urg).length;
        if (!Trade.accepter(S, o.id)) continue;
        echanges++;
        if (veut !== null) assert.strictEqual(S.P[veut].t, de); // un vétéran qui veut venir ici ne demande qu’un choix
        if (donne !== null) assert.strictEqual(S.P[donne].t, S.me);
        if (cl !== null) assert.strictEqual(S.choix.find(c => c.id === cl).t, S.me);
        verifier(S, avant);
      }
    }
    assert.strictEqual(S.ph, 'done');
  }
  assert.ok(echanges > 15, `seulement ${echanges} échanges`);
});

test('les offres sont comparables, limitées à trois et cessent à la date limite', () => {
  const S = C.assurer(E.newLeague(0));
  for (let i = 0; i < 30; i++) Trade.proposer(S);
  assert.strictEqual(S.offres.length, 3);
  for (const o of S.offres) {
    // La valeur de mon joueur est celle que ce club lui donne, selon sa situation
    const x = S.P[o.veut], rapport = Trade.cote(S, o.donne, o.cl) / (Trade.cote(S, o.veut, o.cm) * Trade.vuPar(S, o.de, x, true).m - Trade.boulet(S, x));
    assert.ok(rapport >= 0.82 && rapport <= 1.12);
  }
  Trade.refuser(S, S.offres[0].id);
  assert.strictEqual(S.offres.length, 2);
  while (S.r < Trade.limite(S)) Trade.jouer(S);
  assert.strictEqual(S.offres.length, 0);
  assert.strictEqual(Trade.proposer(S), null);
});

test('mes propositions : acceptées à bon prix, refusées sinon, sans échange perdant pour l’autre équipe', () => {
  const vus = { oui: 0, contre: 0, non: 0 };
  for (let essai = 0; essai < 10; essai++) {
    const S = D.assurer(C.assurer(E.newLeague(essai % 8))); // les potentiels comptent dans la valeur
    for (const leur of S.P.filter(p => p.t !== S.me)) {
      const mien = E.roster(S, S.me)[(leur.i * 7) % 22];
      const de = leur.t, avant = (S.offres || []).length;
      const pour = (p, recoit) => Trade.valeur(p, S) * Trade.vuPar(S, de, p, recoit).m - Trade.boulet(S, p), pour0 = pour(leur, false), rapport = pour(mien, true) / pour0;
      const r = Trade.soumettre(S, mien.i, leur.i);
      vus[r.reponse]++;
      if (r.reponse === 'oui') {
        // Un contrat si lourd qu'il vaut moins que rien : l'autre club est content de s'en défaire
        if (pour0 > 0) assert.ok(rapport >= 0.98);
        assert.strictEqual(leur.t, S.me);
        assert.strictEqual(mien.t, de);
        verifier(S);
      } else {
        assert.strictEqual(leur.t, de);
        if (r.reponse === 'non') assert.strictEqual((S.offres || []).length, avant);
        else assert.ok(Trade.cote(S, r.offre.veut, r.offre.cm) >= Math.min(Trade.cote(S, leur.i, null), pour0) * 0.75);
      }
    }
  }
  assert.ok(vus.oui && vus.contre && vus.non, JSON.stringify(vus));
});
