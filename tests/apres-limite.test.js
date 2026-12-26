// Une fois la date limite passée, plus personne ne parle d'échange
const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), C = require('../src/contracts.js'), D = require('../src/draft.js'), T = require('../src/trade.js'), Di = require('../src/diagnostic.js'), N = require('../src/news.js');
const ligue = r => { const S = D.assurer(C.assurer(E.newLeague(1))); S.mail = []; S.courrier = { vu: {}, n: 0 }; S.r = r; return S; };
const gestes = S => { E.roster(S, S.me).filter(p => E.ovr(p) >= 72).slice(0, 4).forEach(p => p.inj = 30); return Di.causes(S, [{ s: [1, 3], pp: [0, 0, 0, 0], g: -1, gt: 0, gb: 0, xc: 0, t: [30, 30], per: [[0, 0], [0, 0], [0, 0]], F: [], D: [], j: {} }]).find(c => c.cle === 'blesses').sol; };
test('l’adjoint propose les agents libres quand les échanges sont fermés', () => {
  const avant = ligue(5), apres = ligue(5); apres.r = T.limite(apres) + 1;
  assert.ok(T.ouvert(avant) && !T.ouvert(apres));
  assert.ok(gestes(avant).some(x => x.b === 'Chercher du renfort'));
  const l = gestes(apres); assert.ok(l.some(x => x.act === 'voir:lib') && !l.some(x => /téléphone/.test(x.effet)));
});
test('les médias n’écrivent plus de rumeurs d’échange', () => {
  const S = ligue(5); for (let i = 0; i < 12; i++) N.jouer(S);
  S.r = T.limite(S) + 1; S.art = []; S.vus = []; const vus = [];
  for (let i = 0; i < 40; i++) { const a = N.entreMatchs ? N.entreMatchs(S) : null; if (a) vus.push(a.genre); }
  assert.ok(N.entreMatchs && vus.length && !vus.includes('Rumeur'));
});
