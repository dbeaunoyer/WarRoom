const test = require('node:test'), assert = require('node:assert');
const r = n => require(`../src/${n}.js`), E = r('engine'), D = r('draft'), Dp = r('depistage'), B = r('bilan');
const partie = (s = 0) => D.assurer(r('contracts').assurer(E.newLeague(s))), P0 = S => S.classe.map(i => S.P[i]);
const moy = l => l.reduce((a, b) => a + b, 0) / l.length;

test('personne ne parle d’un joueur qu’il n’a pas vu, et chacun a son opinion', () => {
  const S = partie(); for (let n = 0; n < 60; n++) { S.d++; D.depister(S); }
  let avis = 0;
  for (const p of P0(S)) for (const a of D.rapport(S, p).avis) { avis++; const s = S.scouts.find(x => x.id === a.id); assert.ok(S.dep.vus[p.i][s.id] >= 5); assert.strictEqual(Dp.LIEUX[s.ville].pays, Dp.LIEUX[p.lieu].pays); assert.ok(a.n >= 1 && a.cr > 0 && a.cr <= 1); }
  assert.ok(avis > 60);
  const deux = P0(S).map(p => D.opinions(S, p, .4)).filter(l => l.length > 1); assert.ok(deux.length && deux.every(l => l[0].e !== l[1].e));
});

test('un bon œil, le pays et la spécialité : moins d’erreurs', () => {
  const S = partie(), p = P0(S).find(x => x.p === 'D'), pays = Dp.LIEUX[p.lieu].pays, s = { id: 1, nom: 'A B', oeil: 1, fort: 'Ailleurs', spe: 'F', c: {} }, j = Dp.justesse(s, p);
  for (const x of [{ oeil: 1.2 }, { spe: 'D' }, { c: { [pays]: 1 } }]) assert.ok(Dp.justesse({ ...s, ...x }, p) > j * 1.1, JSON.stringify(x));
  const err = (oeil, spe) => moy(P0(S).map(q => { S.dep.vus = { [q.i]: { [S.scouts[0].id]: 60 } }; Object.assign(S.scouts[0], { oeil, spe: spe ? E.cat(q) : E.cat(q) === 'D' ? 'F' : 'D' }); return Math.abs(D.opinions(S, q, .4)[0].e); }));
  assert.ok(err(1.25, true) < err(.85, false) * .7);
});

test('un pays s’apprend sur place et s’oublie ailleurs', () => {
  const S = partie(), s = S.scouts[0], suede = Dp.LIEUX.findIndex(l => l.pays === 'Suède'), vieux = s.fort; assert.notStrictEqual(vieux, 'Suède');
  const avant = Dp.connait(s, vieux); S.scouts = [s]; S.dep.auto = false; s.ville = suede; s.arrive = 0; s.tour = false;
  for (let n = 0; n < 160; n++) { S.d++; Dp.journee(S); }
  assert.ok(Dp.connait(s, 'Suède') > .6 && Dp.connait(s, 'Suède') <= 1); assert.ok(Dp.connait(s, vieux) < avant - .1); assert.strictEqual(s.fort, 'Suède');
});

test('le palmarès : quatre paris par an, jugés un an plus tard', () => {
  const S = partie(), s = S.scouts[0], [b, n] = Dp.palmares(s).slice(); assert.ok(b <= n && n >= 6); assert.match(Dp.palDit(s), /^\d+ bons? choix sur \d+$/);
  for (let k = 0; k < 60; k++) { S.d++; D.depister(S); }
  S.ph = 'done'; assert.ok(D.ouvrir(S, true)); D.finir(S); D.fermer(S); assert.strictEqual(S.dep.vus, undefined);
  const l = S.scouts.filter(x => x.paris?.length); assert.ok(l.length >= 5 && l.every(x => x.paris.length <= 4)); const avant = new Map(l.map(x => [x.id, Dp.palmares(x)[1]]));
  const mien = S.P.find(p => p.avi); assert.ok(mien, 'mes choix gardent l’avis du jour'); assert.strictEqual(D.rapport(S, mien).avis.length, mien.avi.length);
  S.yr++; S.ph = 'season'; S.d = 0; D.preparer(S); for (let k = 0; k < 40; k++) { S.d++; D.depister(S); } S.ph = 'done'; D.ouvrir(S, true); D.finir(S); D.fermer(S);
  for (const x of l) assert.ok(x.pal[1] > avant.get(x.id) && (x.paris || []).every(y => y[0] === 2026 + S.yr));
  const q = B.depisteurs(S); assert.ok(q.length && q.every(x => x.justes <= x.vus));
});

test('une saison commencée avant les carnets garde des avis plausibles', () => {
  const S = partie(); for (const p of P0(S)) p.vu = 60; delete S.dep.vus; delete S.carnets; for (const s of S.scouts) { delete s.c; delete s.spe; }
  assert.ok(P0(S).every(p => D.rapport(S, p).avis.length)); D.depister(S); S.ph = 'done'; assert.ok(D.ouvrir(S, true));
});

test('la cuvée est bien répartie, et une ancienne partie est corrigée une seule fois', () => {
  const D0 = { A: 0, B: 0, C: 0, D: 0, E: 0 }, S = partie(1), T = partie(2); for (const X of [S, T]) for (const p of P0(X)) D0[D.lettre(p)]++;
  assert.ok(D0.E / 488 < .62 && D0.E / 488 > .3, JSON.stringify(D0)); assert.ok(D0.A + D0.B < 60 && D0.C + D0.D > 150, JSON.stringify(D0)); assert.ok(P0(S).every(p => p.pot >= Math.min(95, E.ovr(p) + 2)));
  for (const p of P0(S)) p.pot = E.ovr(p); delete S.potE; D.preparer(S); const un = P0(S).map(p => p.pot); assert.ok(P0(S).filter(p => D.lettre(p) === 'E').length < 244 * .75); D.preparer(S); assert.deepStrictEqual(P0(S).map(p => p.pot), un);
});
