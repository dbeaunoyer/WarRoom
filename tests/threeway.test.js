const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const D = require('../src/draft.js');
const T3 = require('../src/threeway.js');

const partie = () => { const S = D.assurer(C.assurer(E.newLeague(0))); return { S, d: T3.dossier(S) }; };
const choix = (S, t, ronde) => D.choixDe(S, t).find(c => c.ronde === ronde);

test('les trois équipes doivent participer', () => {
  const { S, d } = partie(), [b] = d.t;
  T3.ajouter(S, 'c', choix(S, S.me, 1).id, S.me, b);
  T3.ajouter(S, 'c', choix(S, b, 7).id, b, S.me);
  assert.match(T3.obstacle(S), /ne donne rien/);
});

test('une entente à trois déplace les actifs ; un refus coûte de la patience', () => {
  const { S, d } = partie(), [b, c] = d.t;
  const petitB = choix(S, b, 7), petitC = choix(S, c, 7), gros = choix(S, b, 1);
  T3.ajouter(S, 'c', gros.id, b, S.me);
  T3.ajouter(S, 'c', petitC.id, c, S.me);
  T3.ajouter(S, 'c', choix(S, S.me, 7).id, S.me, b);
  assert.strictEqual(T3.proposer(S).reponse, 'non');
  assert.ok(d.patience < T3.PATIENCE);
  d.actifs = []; d.patience = T3.PATIENCE;
  const un = choix(S, S.me, 1), deux = choix(S, S.me, 2);
  T3.ajouter(S, 'c', un.id, S.me, b);
  T3.ajouter(S, 'c', deux.id, S.me, c);
  T3.ajouter(S, 'c', petitB.id, b, S.me);
  T3.ajouter(S, 'c', petitC.id, c, S.me);
  assert.strictEqual(T3.proposer(S).reponse, 'oui');
  assert.deepStrictEqual([un.t, deux.t, petitB.t, petitC.t], [b, c, S.me, S.me]);
});

test('une équipe intermédiaire peut retenir une partie du salaire', () => {
  const { S, d } = partie(), [b, c] = d.t;
  const p = E.roster(S, b).filter(x => x.p !== 'G' && !x.k.cl && !x.k.ret.length).sort((x, y) => E.ovr(x) - E.ovr(y))[0];
  p.a = p.a.map(() => 9); p.age = 29; p.k.sal = 2000; p.k.an = 1; // un joueur de soutien à petit contrat, pour que le prix offert suffise
  T3.ajouter(S, 'j', p.i, b, S.me);
  T3.regler(S, 0, 'pct', 50);
  T3.regler(S, 0, 'par', c);
  const plein = C.coup(p), avant = T3.plafond(S, d, c);
  assert.strictEqual(avant.avant - avant.apres, Math.round(plein / 2));
  T3.ajouter(S, 'c', choix(S, S.me, 1).id, S.me, b);
  T3.ajouter(S, 'c', choix(S, S.me, 2).id, S.me, c);
  const r = T3.proposer(S);
  assert.strictEqual(r.reponse, 'oui', r.raison);
  assert.strictEqual(p.t, S.me);
  assert.deepStrictEqual(p.k.ret.map(x => [x.t, x.pct]), [[c, 50]]);
  assert.ok(C.coup(p) < plein);
});
