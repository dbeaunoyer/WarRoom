const { test } = require('node:test'), assert = require('node:assert'), fs = require('node:fs');
const E = require('../src/engine.js'), C = require('../src/contracts.js'), F = require('../src/farm.js'), T = require('../src/trade.js');
const partie = () => { const S = F.assurer(C.assurer(E.newLeague(5))); let g; for (let i = 0; i < 3 || !(g = E.myGame(S)); i++) T.jouer(S); return { S, g, my: g.h === S.me ? 0 : 1, adv: g.h === S.me ? g.a : g.h }; };

test('le style choisi vaut pour ce match seulement, sans toucher la page Tactique', () => {
  const { S, g, my, adv } = partie(), avant = JSON.stringify(S.teams[S.me].T);
  E.choisirJeu(S, S.me, adv, 'robuste'); assert.equal(E.jeuDuMatch(S, S.me, adv), 'robuste');
  const m = E.mk(S, g); assert.equal(m.sd[my].T.phys, 5); assert.equal(m.sd[my].T.style, 'dump');
  E.choisirJeu(S, S.me, adv, ''); assert.equal(JSON.stringify(S.teams[S.me].T), avant);
  E.choisirJeu(S, S.me, adv, 'ferme'); S.d += 2; assert.equal(E.jeuDuMatch(S, S.me, adv), null, 'le match suivant repart du plan habituel');
  E.choisirJeu(S, S.me, adv, 'nimporte'); assert.equal(S.teams[S.me].T.jeu, undefined);
});
test('chaque club a un rival naturel, et les séries ou un coup salaud en font d’autres', () => {
  const { S } = partie(); S.rancunes = {}; S.riv = {};
  for (const t of S.teams) { S.me = t.id; const r = S.teams.filter(x => E.rivalite(S, x.id)); assert.equal(r.length, 1, t.ab); assert.equal(r[0].div, t.div); }
  S.me = 5; const x = S.teams.find(t => t.id !== 5 && !E.rivalite(S, t.id)).id;
  S.riv[x] = { t: x, v: 2, d: 3, series: 2, gagnees: 1 }; assert.deepEqual(E.rivalite(S, x), { k: 'series', series: 2, gagnees: 1 });
  S.ligue = 1; assert.equal(E.rivalite(S, x), null);
});
test('un match de rivalité part plus chaud et le fil le dit', () => {
  const { S, g, adv } = partie(); S.rancunes = {}; S.riv = {}; const calme = E.rivalite(S, adv) ? null : E.mk(S, g).chaud; if (calme !== null) assert.equal(calme, 0);
  S.riv = { [adv]: { t: adv, series: 1, gagnees: 0 } }; const m = E.mk(S, g); assert.ok(m.rival && m.chaud >= .55); assert.ok(m.log.some(e => /rivalité/.test(JSON.stringify(e))));
});
test('changer la tactique pendant le match change le match en cours', () => {
  const ui = fs.readFileSync(__dirname + '/../src/ui.js', 'utf8'); assert.match(ui, /M\.sd\[my\]\.T\[c\] = v; M\.refit/);
});
test('se connecter sans réseau donne un message, jamais un plantage', async () => {
  const src = fs.readFileSync(__dirname + '/../src/nuage.js', 'utf8'), N = new Function('window', 'document', 'navigator', 'localStorage', src.replace(/if \(typeof module[^\n]*/, '') + ';return Nuage;')({}, {}, {}, { getItem: () => null });
  for (const f of [() => N.connecter(), () => N.entrer('a@b.c', 'x'), () => N.creer('a@b.c', 'x', 'fr'), () => N.oublier('a@b.c', 'fr')]) { let p; assert.doesNotThrow(() => { p = f(); }); await assert.rejects(p, e => N.motif(e) === 'reseau'); }
});

test('historique des transactions : la date suit la langue choisie, même gardée dans l’autre', () => {
  const lire = f => { const t = require('fs').readFileSync(__dirname + '/../src/' + f, 'utf8'), i = t.indexOf('function dateHisto'); return eval('(' + t.slice(i, t.indexOf('\n  }', i) + 4) + ')'); };
  const fr = lire('ui.js'), en = lire('en/ui.js');
  for (const d of ['13 décembre 2026', 'December 13 2026', 'December 13, 2026']) { assert.strictEqual(fr(d), '13 décembre 2026'); assert.strictEqual(en(d), 'December 13, 2026'); }
  assert.strictEqual(fr('July 1 2027'), '1er juillet 2027'); assert.strictEqual(en('1er juillet 2027'), 'July 1, 2027');
  assert.strictEqual(en('Été 2027'), 'Summer 2027'); assert.strictEqual(en('Saison 2026-27'), 'Season 2026-27');
});
