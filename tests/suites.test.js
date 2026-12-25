const test = require('node:test'), assert = require('node:assert/strict');
const E = require('../src/engine.js'), C = require('../src/contracts.js'), D = require('../src/draft.js'), F = require('../src/farm.js'), G = require('../src/gestion.js');
const Su = require('../src/suites.js'), Cr = require('../src/courrier.js'), V = require('../src/room.js'), Ch = require('../src/chronique.js'), Di = require('../src/discipline.js'), T = require('../src/trade.js');
const partie = () => { const S = F.assurer(C.assurer(E.newLeague(0))); D.assurer(S); F.completer(S); G.assurer(S); V.assurer(S); Cr.avis(S, 'x', 'x', ['x']); return S; };
const iw = 'entorse du ligament collatéral interne (grade II)';

test('les indices disent la vérité : à qui la réponse plaît, à qui elle déplaît', () => {
  assert.deepEqual(V.indice({ fans: 1, conf: -1, moral: 4 }), { plus: 'Plaît beaucoup au vestiaire, un peu aux partisans', moins: 'Déplaît au proprio', gage: '' });
  assert.deepEqual(V.indice({}), { plus: '', moins: '', gage: '' });
  const S = partie(); S.conf = { n: 0, d: S.d }; const q = V.question(S); assert.equal(q.effets.length, q.choix.length); assert.match(q.effets[0].plus, /vestiaire/); assert.match(q.effets[0].moins, /proprio/);
  // Un orgueilleux prend bien la critique, et l'indice le dit
  const [a, b] = E.roster(S, S.me).filter(p => p.p !== 'G'); a.a[12] = 18; b.a[12] = 8;
  assert.match(Ch.effets(S, { rep: 'creux', cible: a.i })[1].plus, new RegExp(a.l)); assert.match(Ch.effets(S, { rep: 'creux', cible: b.i })[1].moins, new RegExp(b.l));
  assert.ok(Ch.effets(S, { rep: 'minutes', cible: a.i })[0].gage);
  assert.deepEqual(Cr.effets(S, { options: [['Aller en appel'], ['Accepter']] }), [null, null]);
});
test('soins : retour à temps, rechute et aggravation donnent chacun leur message', () => {
  const S = partie(), [a, b, c, d] = E.roster(S, S.me).filter(p => p.p !== 'G');
  Object.assign(a, { inj: 30, iw }); Object.assign(b, { inj: 30, iw }); Object.assign(c, { inj: 6, iw: 'contusion' }); Object.assign(d, { inj: 6, iw: 'contusion' });
  G.soigner(S, a.i, 'operation'); G.soigner(S, b.i, 'readaptation'); G.soigner(S, c.i, 'jouer'); G.soigner(S, d.i, 'jouer');
  Su.jour(S); assert.equal(S.suivi.length, 4);
  S.d += 40; a.inj = 0; b.inj = 15; b.rechute = true; c.joue = undefined; d.joue = undefined; d.inj = 20;
  Su.jour(S); assert.equal(S.suivi.length, 0);
  const suj = p => S.mail.find(m => m.joueur === p.i && m.dos === 'medical').suj;
  assert.match(suj(a), /à temps/); assert.match(suj(b), /Rechute/); assert.match(suj(c), /tenu le coup/); assert.match(suj(d), /aggravé/);
  // Une nouvelle blessure clôt l'histoire sans message
  Object.assign(a, { inj: 30, iw }); delete a.soin; G.soigner(S, a.i, 'repos'); (a.hb ||= []).unshift({ yr: S.yr, d: S.d, iw: 'autre', j: 9 }); const n = S.mail.length; Su.jour(S); assert.equal(S.mail.length, n); assert.equal(S.suivi.length, 0);
});
test('échange : un mois plus tard, un seul message avec les chiffres des deux joueurs', () => {
  const S = partie(), a = E.roster(S, S.me).find(p => p.p === 'C'), b = E.roster(S, 5).find(p => p.p === 'C');
  Su.echange(S, 5, a.i, b.i); b.s[0] += 12; b.s[1] += 6; b.s[2] += 6; a.s[0] += 12; a.s[1] += 1;
  Su.jour(S); assert.equal(S.suivi.length, 1); S.d += 31; Su.jour(S);
  assert.equal(S.suivi.length, 0); assert.match(S.mail[0].corps[0], /12 points en 12 matchs/); assert.match(S.mail[0].corps[1], /1 point en 12/); assert.match(S.mail[0].corps[2], /nouveau joueur produit plus/);
  Su.echange(S, 5, null, null); assert.equal(S.suivi.length, 0);
});
test('déclaration : la presse revient dix matchs plus tard ; promesse : le verdict arrive par courriel', () => {
  const S = partie(); Su.declaration(S, 'On reste calmes.', 'X', 'Y'); Su.declaration(S, 'Deux', 'X', 'Y'); assert.equal(S.suivi.length, 1);
  while (S.r < 13) T.jouer(S);
  const m = S.mail.find(m => m.dos === 'media' && /On reste calmes/.test(m.corps[0])); assert.ok(m); assert.match(m.corps[1], /Depuis : \d+ victoire/);
  const p = E.roster(S, S.me)[0]; Su.promesse(S, p, 'gagner', false); assert.match(S.mail[0].suj, /brisée/); assert.ok(S.mail[0].parler);
});
test('appel : le dossier montre les vraies chances et ce qui pèse', () => {
  const S = partie(), p = E.roster(S, S.me).find(p => p.p !== 'G');
  Di.annoncer(S, p, { w: 'un coup', n: 6, blesse: true, min: 3 }, { n: 6, raisons: [], deja: 1 });
  const c = Di.cause(S, p); assert.equal(c.pct, Math.round(Di.chance(S, p.susp) * 100)); assert.equal(c.contre.length, 2); assert.equal(c.pour.length, 1); assert.match(c.gain, /entre 3 et 5 matchs/);
  const avant = c.pct; S.causes = { yr: S.yr, n: 1 }; assert.ok(Di.cause(S, p).pct < avant);
});
