const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), C = require('../src/contracts.js'), F = require('../src/farm.js'), D = require('../src/draft.js'), T = require('../src/trade.js'), Es = require('../src/espoirs.js'), B = require('../src/backstage.js'), G = require('../src/gestion.js'), Co = require('../src/contreoffre.js');
const partie = () => { const S = E.newLeague(0); C.assurer(S); F.assurer(S); D.assurer(S); B.assurer(S); for (const t of S.teams) D.juniors(S, t.id, 5); G.adjoint(S); return S; };
const un = (S, t, o = {}) => Object.assign(D.espoirs(S, t)[0], o);

test('les droits d’un espoir s’échangent comme un choix, sans toucher à la masse ni à l’effectif', () => {
  const S = partie(), a = un(S, S.me, { pot: 90, age: 18 }), id = D.DROIT + a.i, de = 5, r5 = D.choixDe(S, de).find(c => c.ronde === 4), masse = C.espace(S, S.me), n = E.roster(S, S.me).length;
  const x = T.evaluer(S, { t: de, miens: [], leurs: [], cm: [id], cl: [r5.id] }); assert.strictEqual(x.raison, null); assert.ok(x.accepte);
  assert.strictEqual(T.negocier(S, { t: de, miens: [], leurs: [], cm: [id], cl: [r5.id], cond: [], ret: {} }).reponse, 'oui');
  assert.strictEqual(a.droits, de); assert.strictEqual(a.t, -3); assert.strictEqual(r5.t, S.me); assert.strictEqual(C.espace(S, S.me), masse); assert.strictEqual(E.roster(S, S.me).length, n);
  assert.strictEqual(T.histo(S).at(-1).x[1][2][0][3], a.i); assert.ok(!D.espoirs(S, S.me).includes(a)); assert.doesNotThrow(() => JSON.stringify(S));
});
test('un meilleur espoir vaut plus, et celui qui refuse de signer vaut moins', () => {
  const S = partie(), v = pot => D.valeurEspoir(S, { a: Array(13).fill(5), p: 'C', age: 18, pot });
  assert.ok(v(90) > v(80) && v(80) > v(70) && v(70) > v(60));
  const a = un(S, S.me, { pot: 84, age: 18 }), c = D.droitDe(S, a.i), avant = D.valeur(S, c); a.refus = 1; assert.ok(D.valeur(S, c) < avant); c.t = 3; assert.strictEqual(a.refus, undefined);
});
test('un DG à qui on demande son prix peut réclamer les droits d’un espoir sans planter', () => {
  const S = partie(); D.espoirs(S, S.me).slice(0, 5).forEach((p, k) => { p.pot = 72 + k * 3; });
  for (let t = 1; t < 9; t++) for (const p of E.roster(S, t).slice(4, 8)) { const r = Co.demander(S, { t, miens: [], leurs: [p.i], cm: [], cl: [], cond: [], ret: {} }); assert.ok(r); }
});
test('un espoir qui hésite ne signe pas ; bien lui parler le ramène, deux échecs le perdent', () => {
  const S = partie(); S.ph = 'season'; S.r = 10;
  const a = un(S, S.me, { pot: 82, age: 21, hes: { yr: S.yr, m: 'oubli', n: 0 } });
  assert.deepStrictEqual(D.options(S, a), ['parler', 'droits']); assert.ok(!D.signer(S, a.i, S.me, true).ok); assert.strictEqual(D.conseil(S, a)[0], 'parler');
  // Le hasard est réel : on recommence la même conversation jusqu'à voir chaque issue
  const hesite = () => { delete a.refus; delete a.max; a.hes = { yr: S.yr, m: 'oubli', n: 0 }; }, jusqua = f => { for (let k = 0; k < 300; k++) { hesite(); if (f()) return true; } return false; };
  assert.ok(jusqua(() => Es.convaincre(S, a.i, 'argent').ok)); assert.strictEqual(D.entree(S, { ...a }).sal, C.maxEntree(S.yr)); assert.ok(!D.options(S, a).includes('parler'));
  assert.ok(jusqua(() => { if (!Es.convaincre(S, a.i, 'plan').encore) return false; const x = Es.convaincre(S, a.i, 'plan'); assert.ok(!x.encore); return !x.ok; }));
  assert.ok(a.refus); assert.deepStrictEqual(D.options(S, a), ['droits']); assert.ok(!D.signer(S, a.i, S.me, true).ok);
});
test('les universitaires libres arrivent, reçoivent mon offre et choisissent un club', () => {
  let venus = 0;
  for (let k = 0; k < 6; k++) {
    const S = partie(); S.ph = 'season'; S.r = Math.round(S.sched.length * .93); S.d = E.jourDe(S.r); G.adjoint(S);
    const l = Es.universitaires(S); assert.ok(l.length >= 3 && l.length <= 5); assert.ok(l.every(p => p.t === -3 && p.age >= 21 && p.age <= 24 && p.droits === undefined));
    F.liste(S, S.me).slice(-6).forEach(p => { p.t = -2; }); for (const p of l) { const r = Es.offrir(S, p.i); assert.ok(r.ok, r.raison); }
    S.d += 7; G.adjoint(S); assert.ok(!Es.ouvert(S)); assert.ok(l.every(p => p.t === -2 || (p.t === -4 && p.k.an > 0 && p.k.type === 'ELC')));
    venus += l.filter(p => p.ferme === S.me).length; const n = S.P.length; G.adjoint(S); assert.strictEqual(S.P.length, n);
  }
  assert.ok(venus > 0);
});
test('les bonis d’une recrue suivent ses chiffres, sans dépasser son maximum', () => {
  const p = { p: 'C', s: Array(16).fill(0), k: { type: 'ELC', bonis: 1000 } }; p.s[0] = 60; p.s[1] = 25; p.s[2] = 10; p.s[14] = 60 * 60 * 10;
  assert.strictEqual(B.montantBonis(p), 250); p.s[2] = 32; assert.strictEqual(B.montantBonis(p), 750); p.k.bonis = 500; assert.strictEqual(B.montantBonis(p), 500);
  assert.strictEqual(B.montantBonis({ p: 'C', s: p.s, k: { type: 'std', bonis: 2000 } }), 2000);
});

test('à la création de la ligue, environ la moitié des clubs ont un espoir de potentiel C ou mieux', () => {
  const E = require('../src/engine.js'), C = require('../src/contracts.js'), F = require('../src/farm.js'), D = require('../src/draft.js'), A = require('node:assert');
  let bons = 0, clubs = 0;
  for (let k = 0; k < 4; k++) {
    const S = F.assurer(C.assurer(E.newLeague(0))); D.assurer(S); F.completer(S);
    for (const t of S.teams) { clubs++; bons += 'ABC'.includes(D.lettre(D.espoirs(S, t.id)[0])); }
  }
  A.ok(bons / clubs > .33 && bons / clubs < .75, `${bons} sur ${clubs}`);
});
