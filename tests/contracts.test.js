const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const F = require("../src/farm.js");
const Trade = require('../src/trade.js');
const D = require('../src/draft.js');
const B = require('../src/backstage.js');

const partie = i => F.assurer(C.assurer(E.newLeague(i % 8)));
const finir = S => { for (let i = 0; i < 200 && S.ph !== 'done'; i++) Trade.jouer(S); assert.strictEqual(S.ph, 'done'); };
const entreSaison = S => {
  assert.ok(D.ouvrir(S));
  D.finir(S);
  assert.ok(D.fermer(S));
  E.replay(S); C.ouvrir(S); B.intersaison(S); D.entreSaison(S); D.assurer(S);
};

test('au départ, toutes les équipes sont sous le plafond avec des contrats valides', () => {
  for (let n = 0; n < 40; n++) {
    const S = partie(n);
    assert.strictEqual(C.plafond(1), 104000);
    assert.strictEqual(C.maximum(1), 20800);
    for (const t of S.teams) {
      assert.ok(C.espace(S, t.id) >= 0, 'plafond');
      assert.ok(C.masse(S, t.id) > 70000, `masse ${C.masse(S, t.id)}`);
    }
    for (const p of S.P) {
      assert.ok(p.k.sal >= 850 && p.k.sal <= 20800);
      assert.ok(p.k.an >= 1 && p.k.an <= 7);
      if (p.k.type === 'ELC') assert.ok(p.k.sal <= 1000);
      if (p.k.cl) assert.ok(p.age >= 27);
    }
  }
});

test('offres de contrat : minimum, maximum, durée et plafond', () => {
  const S = partie(0), p = E.roster(S, S.me)[0];
  p.k.an = 1; p.k.prol = undefined;
  assert.strictEqual(C.offrir(S, p.i, 500, 3).ok, false);
  assert.strictEqual(C.offrir(S, p.i, 25000, 3).ok, false);
  assert.strictEqual(C.offrir(S, p.i, 20800, 8).ok, false);
  assert.strictEqual(C.offrir(S, p.i, C.demande(S, p, 3) - 100, 3).ok, false);
  assert.strictEqual(C.offrir(S, p.i, C.demande(S, p, 3), 3).ok, true);
  assert.strictEqual(p.k.prol.an, 3);
  const q = E.roster(S, S.me)[1];
  q.t = -1;
  assert.strictEqual(C.offrir(S, q.i, 20000, 7).ok, false, 'six ans au plus pour un agent libre');
});

test('le rachat étale le tiers ou les deux tiers sur le double des années', () => {
  const S = partie(0), p = E.roster(S, S.me)[0];
  p.age = 30; p.k = { sal: 6000, an: 3, type: 'STD', cl: null, ret: [] };
  assert.deepStrictEqual(C.rachat(S, p), { an: 6, montant: 2000 });
  p.age = 24;
  assert.deepStrictEqual(C.rachat(S, p), { an: 6, montant: 1000 });
});

test('retenue de salaire : au plus 50 %, et elle reste sur la masse', () => {
  const S = partie(0);
  const leur = S.P.find(p => p.t !== S.me && p.p !== 'G' && !p.k.cl);
  const mien = E.roster(S, S.me).filter(p => p.p === leur.p && !p.k.cl).sort((a, b) => Trade.valeur(b, S) - Trade.valeur(a, S))[0];
  mien.k.sal = 4000; mien.k.ret = []; leur.k.sal = 900; leur.k.an = 1;
  assert.strictEqual(Trade.soumettre(S, mien.i, leur.i, { mien: 60, leur: 0 }).reponse, 'non');
  mien.a = mien.a.map(() => 18); leur.a = leur.a.map(() => 8);
  const de = leur.t;
  assert.strictEqual(Trade.soumettre(S, mien.i, leur.i, { mien: 50, leur: 0 }).reponse, 'oui');
  assert.strictEqual(C.coup(mien), 2000);
  assert.strictEqual(mien.t, de);
  assert.ok(C.frais(S, S.me).some(f => f.montant === 2000));
});

test('plusieurs saisons de suite avec entre-saison', () => {
  for (let n = 0; n < 1; n++) {
    const S = partie(n);
    for (let an = 0; an < 6; an++) {
      finir(S);
      entreSaison(S);
      assert.strictEqual(S.ph, 'intersaison');
      // le directeur général automatique : re-signe ce qu'il peut, laisse partir le reste
      for (const p of E.roster(S, S.me).filter(p => p.k.an === 0)) {
        const d = Math.min(7, C.dureeVoulue(p));
        if (!C.offrir(S, p.i, C.demande(S, p, d), d).ok) C.laisser(S, p.i);
      }
      C.completer(S, S.me);
      for (const p of E.roster(S, S.me).sort((a, b) => C.coup(b) - C.coup(a))) {
        if (C.espace(S, S.me) >= 0) break;
        C.racheter(S, p.i); C.completer(S, S.me);
      }
      for (const p of E.roster(S, S.me).sort((a, b) => E.ovr(a) - E.ovr(b))) {
        if (E.roster(S, S.me).length <= C.MAX_EFFECTIF) break;
        if (E.roster(S, S.me).filter(q => E.cat(q) === E.cat(p)).length > { F: 13, D: 7, G: 2 }[E.cat(p)]) C.racheter(S, p.i);
      }
      assert.deepStrictEqual(C.obstacles(S), []);
      assert.strictEqual(C.commencer(S), true);
      for (const t of S.teams) {
        const r = E.roster(S, t.id);
        assert.ok(r.length >= 22 && r.length <= 27, `effectif ${r.length}`);
        assert.ok(C.espace(S, t.id) >= 0, `plafond saison ${S.yr} : ${C.espace(S, t.id)}`);
        assert.strictEqual(new Set([...t.L.F.flat(), ...t.L.D.flat()]).size, 18);
      }
    }
    assert.ok(Math.max(...S.teams.flatMap(t => E.roster(S, t.id)).map(p => p.age)) < 41);
  }
});

test('un club de l’ordinateur garde le plafond quand son blessé à long terme revient', () => {
  const S = partie(0), t = S.teams.find(x => x.id !== S.me).id, star = E.roster(S, t).sort((a, b) => E.ovr(b) - E.ovr(a))[0];
  star.inj = 60;
  C.conformer(S);
  assert.ok(star.ltir);
  star.inj = 10;
  assert.ok(C.allegement(S, t) >= Math.min(C.coup(star), C.moyen(S)), 'le répit dure jusqu’au retour');
  // Le club a dépensé le répit, puis le joueur revient
  const autre = E.roster(S, t).filter(p => p !== star).sort((a, b) => E.ovr(a) - E.ovr(b))[0];
  autre.k.sal += C.espace(S, t) - Math.min(C.coup(star), C.moyen(S)) + 500;
  star.inj = 0;
  C.conformer(S);
  assert.ok(!star.ltir);
  assert.ok(C.espace(S, t) >= 0, `espace ${C.espace(S, t)}`);
  assert.strictEqual(star.t, t, 'la vedette reste');
});

test('le plafond varie de 2 à 8 % par an, est annoncé avant l’été et rappelé au premier match', () => {
  const Cr = require('../src/courrier.js'), S = C.assurer(E.newLeague(0)); require('../src/draft.js').assurer(S);
  Cr.relever(S); const m = S.mail.find(m => /^Saison .* : plafond/.test(m.suj)); assert.ok(m); assert.match(m.corps[0], /104 M\$/);
  assert.strictEqual(C.plafond(5, {}), 131500); // sans annonce : l'estimation à 5 %
  for (let an = 3; an < 13; an++) { assert.ok(!C.connu(an, S)); C.fixerPlafond(S, an); const h = C.plafond(an, S) / C.plafond(an - 1, S) - 1; assert.ok(h > .015 && h < .085, `${an} : ${h}`); }
  assert.ok(new Set(Object.values(S.plafs).map((v, i, l) => i && Math.round((v / l[i - 1] - 1) * 200))).size > 3);
  S.yr = 13; S.r = S.sched.length - 4; Cr.relever(S); Cr.relever(S);
  const a = S.mail.filter(m => /^Plafond /.test(m.suj)); assert.strictEqual(a.length, 1); assert.ok(C.connu(14, S)); assert.match(a[0].corps[2], /sous contrat/);
});

test('la limite de 23 joueurs ne revient pas entre la finale et le camp suivant', () => {
  const C = require('../src/contracts.js'), sched = Array(80).fill([]);
  for (const ph of ['playoffs', 'done', 'repechage', 'intersaison']) assert.strictEqual(C.limiteEffectif({ ph, sched, r: 80 }), C.MAX_CONTRATS, ph);
  assert.strictEqual(C.limiteEffectif({ ph: 'season', sched, r: 0 }), C.MAX_EFFECTIF);
});
