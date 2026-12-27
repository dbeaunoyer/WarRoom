/* La même logique partout : la table à deux, l'échange à trois, les offres de l'ordinateur, les partisans, le bilan et les contrats */
const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), C = require('../src/contracts.js'), F = require('../src/farm.js'), D = require('../src/draft.js'), T = require('../src/trade.js'), R = require('../src/reaction.js');
const B = require('../src/bilan.js'), Tr = require('../src/threeway.js'), N = require('../src/negotiation.js'), V = require('../src/room.js'), DG = require('../src/carriere.js');
const ligue = () => { const S = D.assurer(F.assurer(C.assurer(E.newLeague(0)))); F.completer(S); V.assurer(S); S.r = 40; return S; };
const regler = (S, t, n, cote, age, k = {}) => {
  const p = E.roster(S, t).filter(p => p.p !== 'G')[n]; p.a = p.a.map(() => 10);
  for (let g = 0; E.ovr(p) < cote && g < 600; g++) p.a[g % p.a.length] = Math.min(20, p.a[g % p.a.length] + .25);
  p.age = age; p.pot = k.pot || cote; p.inj = k.inj || 0; p.car = []; p.k = { sal: C.marche(S, p), an: k.an || 4, type: 'STD', cl: null, ret: [] }; return p;
};
const pour = (S, donnes, recus) => { let s = 0; for (let n = 0; n < 20; n++) s += R.juger(S, { de: 5, donnes, recus }).score; return s / 20; };

test('un joueur blessé jusqu’à la fin de son contrat ne rapporte presque rien', () => {
  const S = ligue(), p = regler(S, S.me, 0, 80, 29, { an: 1 }), sain = T.peserPour(S, 5, { miens: [p], leurs: [] }).offert;
  assert.strictEqual(T.absence(S, p), 1); p.inj = 160;
  assert.ok(T.absence(S, p) < .2); assert.ok(T.peserPour(S, 5, { miens: [p], leurs: [] }).offert < sain * .3);
});

test('l’échange à trois ne laisse pas passer ce que la table à deux refuse', () => {
  const S = ligue(), mien = regler(S, S.me, 0, 80, 27), leur = regler(S, 5, 0, 80, 27), a = (p, vers) => ({ k: 'j', id: p.i, de: p.t, vers, pct: 0, par: p.t });
  const ratio = l => Tr.bilan(S, { t: [5, 9], actifs: l }, 5).ratio, juste = ratio([a(leur, S.me), a(mien, 5)]);
  assert.ok(juste > .75, String(juste));
  mien.inj = 160; mien.k.an = 1; assert.ok(ratio([a(leur, S.me), a(mien, 5)]) < juste * .5); mien.inj = 0; mien.k.an = 4;
  const choix = D.choixDe(S, 5).slice(0, 7).map(c => ({ k: 'c', id: c.id, de: 5, vers: S.me, pct: 0, par: 5 }));
  assert.ok(ratio([a(leur, S.me), a(mien, 5), ...choix]) <= .55);
});

test('l’ordinateur n’offre presque jamais un échange qu’il refuserait lui-même', () => {
  const S = ligue(); let n = 0, mauvais = 0;
  for (let i = 0; i < 160 && n < 60; i++) {
    S.offres = []; const o = T.proposer(S); if (!o) continue; n++;
    const x = T.evaluer(S, { t: o.de, miens: [o.veut], leurs: o.donne == null ? [] : [o.donne], cm: [], cl: o.cl == null ? [] : [o.cl] });
    if (!x.raison && x.ratio < .9) mauvais++;
  }
  assert.ok(n >= 25, `${n} offres`); assert.ok(mauvais <= n * .2, `${mauvais} mauvaises sur ${n}`);
});

test('entre clubs, une reconstruction ne vide presque jamais ses jeunes pour des vieux', () => {
  const S = ligue(); let n = 0, fou = 0;
  for (let i = 0; i < 900 && n < 90; i++) {
    const x = T.entreClubs(S); if (!x) continue; n++; for (const p of [x.pa, x.pb]) if (p) delete p.ech;
    if (x.pb) for (const [t, r, c] of [[x.a, x.pb, x.pa], [x.b, x.pa, x.pb]]) if (DG.planDe(S, t) === 'reconstruction' && r.age >= 30 && r.age - c.age >= 3) fou++;
  }
  assert.ok(n >= 30, `${n} échanges`); assert.ok(fou <= n * .1, `${fou} sur ${n}`);
});

test('les partisans voient qu’un paquet ne remplace pas une vedette et qu’un blessé n’aide pas', () => {
  const S = ligue(), star = regler(S, S.me, 0, 88, 27), trois = [0, 1, 2].map(n => regler(S, 5, n, 73, 27));
  assert.ok(pour(S, [star], trois) < -15); assert.ok(pour(S, trois, [star]) > 15);
  const bon = regler(S, S.me, 1, 78, 27), sain = regler(S, 5, 3, 82, 28), avant = pour(S, [bon], [sain]);
  sain.inj = 160; sain.k.an = 1; assert.ok(pour(S, [bon], [sain]) < avant - 40);
});

test('au bilan, un joueur parti gratuitement ne compte plus, et l’article dit la même chose', () => {
  const S = ligue(); S.dossiers = []; const r = regler(S, 5, 0, 82, 28, { an: 1 }), d = regler(S, S.me, 0, 76, 24);
  R.echange(S, { de: 5, donnes: [d], recus: [r] }); r.t = S.me; d.t = 5; const x = S.dossiers.at(-1); S.yr += 1;
  const garde = B.juger(S, x).n; r.t = 9; const parti = B.juger(S, x).n;
  assert.ok('AB'.includes(garde), garde); assert.ok('DE'.includes(parti), parti);
  assert.strictEqual(B.noteEchange(S, { de: 5, recu: [r.i], donne: [d.i] }), parti);
  assert.strictEqual(R.verdicts(S).at(-1), -1);
});

test('contrats : un jeune promis à l’élite coûte plus cher à long terme, un vétéran non', () => {
  const S = ligue(), an = (p, n) => N.exige(S, p, { an: n, sal: 0, sb: 0, cl: '', role: 2, bonis: 0 }), j = regler(S, S.me, 0, 76, 21, { pot: 92 }), v = regler(S, S.me, 1, 76, 34);
  const long = an(j, 6), court = an(j, 3); j.pot = 76;
  assert.ok(long > an(j, 6) * 1.05, `${an(j, 6)} → ${long}`); assert.ok(court < long, `${court} → ${long}`); assert.ok(an(v, 2) <= an(v, 1) * 1.06, `${an(v, 1)} → ${an(v, 2)}`);
});
