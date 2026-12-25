const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), C = require('../src/contracts.js'), D = require('../src/draft.js'), V = require('../src/room.js'), K = require('../src/coachs.js'), L = require('../src/relations.js'), N = require('../src/negotiation.js'), Rc = require('../src/recits.js');
const ligue = () => { const S = D.assurer(C.assurer(E.newLeague(3))); V.assurer(S); K.assurer(S); S.liens = {}; return S; };
const cle = (a, b) => a < b ? `${a}-${b}` : `${b}-${a}`;
const duo = S => E.roster(S, S.me).filter(p => p.p !== 'G').sort((a, b) => E.ovr(b) - E.ovr(a));

test('un grand ami sous contrat fait baisser le prix, un rival le fait monter', () => {
  const S = ligue(), [a, b] = duo(S); a.k.an = 1; b.k.an = 4; a.k.prol = b.k.prol = null; const v0 = L.rapport(S, a), base = L.prix(S, a, S.me);
  S.liens[cle(a.i, b.i)] = { f: 80, h: 0, yr: S.yr }; assert.ok(L.prix(S, a, S.me) < base); assert.match(L.raisons(S, a)[0][1], /rester avec/); assert.ok(N.evaluation(S, a).args.some(x => /rester avec/.test(x.texte)));
  b.k.an = 1; assert.strictEqual(L.prix(S, a, S.me), base, 'un ami sans contrat ne compte pas'); assert.match(L.raisons(S, a)[0][1], /Prolonge-le/);
  S.liens[cle(a.i, b.i)] = { f: 80, h: 50, yr: S.yr }; assert.ok(L.prix(S, a, S.me) > base); assert.ok(v0 > 0);
});

test('un agent libre refuse de rejoindre son ennemi', () => {
  const S = ligue(), [a] = duo(S), x = E.roster(S, 9)[2]; x.t = -1; S.liens[cle(a.i, x.i)] = { f: 0, h: 60, yr: S.yr };
  const r = C.offrir(S, x.i, C.maximum(S.yr), 3, null); assert.strictEqual(r.ok, false); assert.match(r.raison, /refuse de jouer avec/); assert.ok(L.attrait(S, x, S.me) < 1);
});

test('une rivalité dure des semaines, et chaque lien raconte son histoire', () => {
  const S = ligue(), [a, b, c] = duo(S), z = E.roster(S, 9)[2]; E.brouiller(S, a.i, z.i, 32, 'bagarre'); E.brouiller(S, z.i, a.i, 15);
  for (let n = 0; n < 25; n++) E.mk(S, { h: 12, a: 13 }).liensMaj(); assert.strictEqual(S.liens[cle(a.i, z.i)].h, 47, 'les matchs des autres n’effacent rien');
  assert.match(L.histoire(S, a.i, z.i), /^Rivaux depuis leur bagarre du .+\. 2 accrochages en tout\.$/);
  for (let n = 0; n < 21; n++) { const M = E.mk(S, { h: S.me, a: 9 }); M.run(); }
  const [k, r] = Object.entries(S.liens).sort((x, y) => (y[1].m || 0) - (x[1].m || 0))[0], [i, j] = k.split('-').map(Number); assert.ok(r.m >= 20 && r.o, JSON.stringify(r)); assert.match(L.histoire(S, i, j), /^Duo depuis le .+ : (\d+ buts?|aucun but) ensemble en \d+ matchs sur la même ligne\.$/); assert.ok(b && c);
});

test('un joueur privé de son rôle se brouille avec le coach, et tu tranches', () => {
  const S = ligue(), p = duo(S).find(q => q.p !== 'D'), ph = S.ph; assert.strictEqual(ph, 'season');
  const Li = S.teams[S.me].L, u = Li.F.findIndex(x => x.includes(p.i)), pl = u >= 0 ? Li.F[u].indexOf(p.i) : -1; if (u >= 0) Li.F[u][pl] = E.roster(S, S.me).filter(q => q.p !== 'G' && q.p !== 'D' && !Li.F.flat().includes(q.i))[0]?.i ?? Li.F[3][0];
  p.fo = -1; const v0 = L.rapport(S, p); for (let n = 0; n < 40; n++) { S.evt = null; L.apres(S); } assert.ok(L.rapport(S, p) < v0 - 15); S.rapport.v[p.i] = 10; delete S.rapport.dern;
  for (let n = 0; n < 60 && !S.evt; n++) L.apres(S); assert.strictEqual(S.evt?.type, 'coach'); assert.strictEqual(S.evt.choix.length, 3); assert.ok(p.froid);
  assert.match(Rc.regler(S, 1), /remercie/); assert.strictEqual(S.evt, null); assert.ok(!p.froid); assert.ok(S.chambre.boude > S.d);
});

test('un nouvel entraîneur repart à neuf', () => {
  const S = ligue(), [a, b] = duo(S); L.apres(S); S.rapport.v[a.i] = 90; S.rapport.v[b.i] = 10; a.moral = b.moral = 60; assert.ok(L.favoris(S).includes(a)); assert.ok(L.brouilles(S).includes(b));
  assert.ok(K.congedier(S, K.libres(S)[0]).ok); assert.strictEqual(a.moral, 54); assert.strictEqual(b.moral, 68); assert.ok(L.rapport(S, a) < 72 && L.rapport(S, b) > 25);
});

test('un joueur ne voit que ses propres liens', () => {
  const S = ligue(), [a, b, c] = duo(S); S.liens[cle(a.i, b.i)] = { f: 60, h: 0, yr: S.yr }; S.liens[cle(b.i, c.i)] = { f: 0, h: 60, yr: S.yr };
  assert.deepStrictEqual(E.liens(S, a.i).map(x => [x.j, x.duo, x.riv]), [[b.i, true, false]]);
});
