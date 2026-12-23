const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const D = require('../src/draft.js');
const F = require('../src/farm.js');
const V = require('../src/room.js');
const T = require('../src/trade.js');

const ligue = () => { const S = F.assurer(C.assurer(E.newLeague(0))); D.assurer(S); F.completer(S); V.assurer(S); return S; };
const meilleur = S => E.roster(S, S.me).filter(p => p.p !== 'G' && p.k?.an).sort((a, b) => E.ovr(b) - E.ovr(a))[0];

test('un joueur vieux et trop payé attire moins qu’un jeune bien payé', () => {
  const S = ligue(), p = meilleur(S);
  Object.assign(p, { age: 26, inj: 0 }); p.k.sal = C.marche(S, p); p.k.cl = null;
  const jeune = T.interet(S, p).n;
  p.age = 36; p.k.sal = C.marche(S, p) * 2;
  const vieux = T.interet(S, p);
  assert.ok(vieux.n < jeune * .4, `${vieux.n} contre ${jeune}`);
  assert.ok(vieux.raisons.includes('contrat trop lourd'));
});

test('un joueur sur le bloc finit par attirer des offres, et le prend mal', () => {
  const S = ligue(), p = meilleur(S);
  Object.assign(p, { age: 25, inj: 0, moral: 70 }); p.k.sal = C.marche(S, p); p.k.cl = null;
  assert.ok(T.annoncer(S, p.i).ok);
  assert.ok(p.moral < 70 && T.bloc(S).includes(p.i));
  S.offres = [];
  for (let n = 0; n < 200 && !S.offres.length; n++) T.appels(S);
  assert.ok(S.offres.some(o => o.veut === p.i));
  assert.ok(T.annoncer(S, p.i).retire && !T.bloc(S).length);
});

test('les autres clubs ont un bloc stable, et un DG humain montre le sien', () => {
  const S = ligue(), clubs = S.teams.map(t => t.id).filter(t => t !== S.me);
  const un = clubs.map(t => T.blocDe(S, t)), deux = clubs.map(t => T.blocDe(S, t));
  assert.deepStrictEqual(un, deux);
  assert.ok(un.some(l => l.length) && un.every(l => l.length <= 3));
  const L = require('../src/ligue.js'), A = L.creer(ligue(), [5]);
  E.chez(A, 5, () => assert.ok(T.annoncer(A, meilleur(A).i).ok));
  assert.strictEqual(T.blocDe(A, 5).length, 1);
});

test('un choix sur le bloc attire une offre, et les autres clubs en montrent', () => {
  const S = ligue(), c = D.choixDe(S, S.me)[0];
  assert.ok(T.annoncerChoix(S, c.id).ok && T.blocChoix(S).includes(c.id));
  S.offres = [];
  for (let n = 0; n < 200 && !S.offres.length; n++) T.appels(S);
  const o = S.offres[0];
  assert.ok(o && o.cm === c.id && o.veut === null);
  assert.ok(T.accepter(S, o.id));
  assert.strictEqual(D.parId(S, c.id).t, o.de);
  assert.ok(S.teams.some(t => t.id !== S.me && T.choixDispo(S, t.id).length));
  assert.ok(T.annoncerChoix(S, D.choixDe(S, S.me)[0].id).ok);
});
