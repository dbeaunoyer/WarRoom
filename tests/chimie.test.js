const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), V = require('../src/room.js'), Pe = require('../src/personnel.js'), N = require('../src/negotiation.js'), T = require('../src/trade.js');
const neuf = () => { const S = require('../src/farm.js').assurer(require('../src/draft.js').assurer(require('../src/contracts.js').assurer(E.newLeague(0)))); V.assurer(S); require('../src/coachs.js').assurer(S); S.mail ||= []; S.courrier ||= { vu: {}, n: 0 }; Pe.assurer(S); S.pers.bud = 50000; return S; };
const cle = (a, b) => a < b ? `${a}-${b}` : `${b}-${a}`;

test('la chimie se bâtit à deux : sortir un joueur garde ce que les deux autres ont joué', () => {
  const S = neuf(), L = S.teams[S.me].L, u = L.F[0], [a, b, c] = u; S.chim = {}; for (const p of S.P) p.inj = 0;
  const debut = V.chimie(S, u); V.roder(S, 20); const plein = V.chimie(S, u); assert.ok(plein - debut >= 60);
  const d = L.F[1][0], mixte = V.chimie(S, [a, b, d]); assert.ok(mixte > debut + 10 && mixte < plein - 10, `${debut} ${mixte} ${plein}`);
  V.roder(S, 50); assert.strictEqual(S.chim[cle(a, b)], 20, 'plafonné à 20');
  S.P[c].inj = 5; S.chim = {}; V.roder(S, 1, i => !S.P[i].inj); assert.strictEqual(S.chim[cle(a, b)], 1); assert.ok(!S.chim[cle(a, c)], 'un blessé ne bâtit rien');
});

test('une ancienne partie garde sa chimie, et le détail explique le total', () => {
  const S = neuf(), u = S.teams[S.me].L.F[0], k = [...u].sort((a, b) => a - b).join('-');
  S.chim = { [k]: 12 }; const x = V.detailChimie(S, u);
  assert.ok(Math.abs(x.matchs - 12) < 1e-9); assert.ok(Object.keys(S.chim).every(z => z.split('-').length === 2));
  if (x.v > 0 && x.v < 100) assert.ok(Math.abs(Object.values(x.parts).reduce((s, v) => s + v, 0) - x.effet) < .05);
  assert.strictEqual(x.sortie.length, 3); assert.ok(x.sortie.every(s => s.matchs === 12)); assert.strictEqual(x.mot, V.motChimie(x.v));
  assert.deepStrictEqual([90, 60, 45, 10].map(V.motChimie), ['excellente', 'bonne', 'moyenne', 'faible']);
});

test('l’agent d’un joueur répond en jours réels, même sans match', () => {
  const S = neuf(); for (let n = 0; n < 60 && !(E.auj(S) < S.d - 1); n++) T.jouer(S); assert.ok(E.auj(S) < S.d - 1);
  const p = E.roster(S, S.me).find(p => p.k?.an > 0); S.mail = [];
  S.offresK = { [p.i]: { jour: E.auj(S) + 1, yr: S.yr, t: S.me, off: {}, mot: '' } }; const d = E.auj(S), prochain = S.d;
  assert.strictEqual(N.repondre({ ...S, offresK: { ...S.offresK } }).length, 0, 'pas le jour même');
  V.vivre(S, d); assert.strictEqual(S.d, prochain); assert.ok(!S.offresK[p.i], 'la réponse est arrivée');
});

test('personnel : prolonger quelqu’un de courtisé le garde, et un budget fondu ne devient pas un refus', () => {
  const S = neuf(), v = Pe.de(S, 'att'); v.an = 1; S.pers.att = { id: v.id, t: (S.me + 5) % S.teams.length, d: S.d };
  const c = Pe.libres(S, 'att')[0]; Pe.offrir(S, c.id, 2, c.sal); const r = Pe.prolonger(S, v.id); assert.ok(r.ok && r.refuse); assert.ok(!Pe.attend(S)); assert.ok(!Pe.offreA(S, c.id));
  S.d += 8; Pe.jour(S, [], 'season'); assert.strictEqual(v.t, S.me);
  const e = Pe.libres(S, 'equ')[0]; Pe.offrir(S, e.id, 2, e.sal); S.pers.bud = Pe.engage(S) - 100; S.prat = null; S.d++; S.mail = []; Pe.reponses(S);
  assert.match(S.mail[0].suj, /ne tient plus/); assert.strictEqual(e.t, null); assert.ok(!S.mail.some(m => /dit non/.test(m.suj)));
});
