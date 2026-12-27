const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), C = require('../src/contracts.js'), F = require('../src/farm.js'), T = require('../src/trade.js'), D = require('../src/draft.js'), P = require('../src/plans.js');
const S = F.assurer(C.assurer(E.newLeague(7))); D.assurer(S); D.potentiels(S);
for (let i = 0; i < 26; i++) T.jouer(S);
const jusqua = ok => { for (let i = 0; i < 20 && !(E.myGame(S) && ok(E.myGame(S))); i++) T.jouer(S); return E.myGame(S); };

test('le rapport cite des faits vrais du prochain adversaire, sans rien changer à la partie', () => {
  jusqua(() => true); const avant = JSON.stringify(S), x = P.rapport(S), r = E.recents(S, x.adv);
  assert.strictEqual(JSON.stringify(S), avant); assert.deepStrictEqual(P.rapport(S), x);
  assert.ok(x.adv !== S.me && x.force.z >= x.faible.z && x.force.k !== x.faible.k);
  for (const a of P.angles(S, x.adv)) assert.doesNotMatch(a.v + a.texte, /undefined|NaN|Infinity/);
  const an = P.angles(S, x.adv).find(a => a.k === 'an'); if (an) assert.ok(an.texte.startsWith(`${r.anb} buts en ${r.an} occasions`));
  assert.strictEqual(x.trio.length, 3); assert.strictEqual(x.gardien.p, 'G');
});

test('sans choix, l’adjoint envoie le meilleur trio défensif ; un choix tient d’un match à l’autre et se retire', () => {
  const L = S.teams[S.me].L, x = P.duel(S);
  assert.deepStrictEqual(x, { f: E.defensif(S, L.F), d: E.defensif(S, L.D), moi: false });
  P.choisir(S, 'f', 3); assert.deepStrictEqual(P.duel(S), { f: 3, d: x.d, moi: true });
  P.choisir(S, 'd', 2); P.choisir(S, 'd', 3); P.choisir(S, 'f', -1); P.choisir(S, 'f', NaN); assert.deepStrictEqual(S.teams[S.me].T.vs, [3, 2]);
  P.choisir(S, 'adjoint'); assert.strictEqual(S.teams[S.me].T.vs, undefined); assert.deepStrictEqual(P.duel(S), x);
});

test('à domicile, le trio et la paire choisis affrontent surtout leur premier trio', () => {
  const g = jusqua(x => x.h === S.me); assert.ok(g && g.h === S.me);
  const part = vs => { S.teams[S.me].T.vs = vs; let n = 0, tot = 0;
    for (let k = 0; k < 4; k++) { const m = new E.Match(JSON.parse(JSON.stringify(S)), g.h, g.a, false); let garde = 0; while (!m.over && garde++ < 20000) { m.step(); if (m.sd[1].ln === 0) { tot++; if (m.sd[0].ln === vs[0]) n++; } } }
    delete S.teams[S.me].T.vs; return n / tot; };
  for (const k of [2, 3]) { const p = part([k, 1]); assert.ok(p > .45, `trio ${k} : ${p.toFixed(2)}`); }
});

test('le plan de relève : personne deux fois, un trou est un départ sans relève', () => {
  for (const [c, , n] of P.POSTES) {
    const x = P.poste(S, c), r = x.lignes.map(l => l.releve).filter(Boolean);
    assert.ok(x.lignes.length <= n && x.lignes.every(l => l.p.t === S.me && l.p.p === c));
    assert.strictEqual(new Set(r.map(p => p.i)).size, r.length); assert.ok(r.every(p => p.p === c && p.t !== S.me && p.age <= 25));
    assert.strictEqual(x.trous, x.lignes.filter(l => l.part && !l.releve).length); assert.strictEqual(x.etat === 'trou', x.trous > 0);
    assert.ok(x.autres.every(p => !r.includes(p)));
    // Un départ passe avant un poste qui ne presse pas
    if (x.trous) assert.ok(x.lignes.every(l => l.part || !l.releve));
  }
});

test('en séries, le DG ne reçoit plus la consigne de confrontation dans ses ajustements', () => {
  assert.doesNotMatch(require('node:fs').readFileSync(__dirname + '/../src/ui.js', 'utf8'), /titreTac\('conf'/);
});
