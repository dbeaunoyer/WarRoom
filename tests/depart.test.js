// Le choix du club : la ligue est tirée d'abord, le DG prend ensuite un club tel qu'il est
const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), Vestiaire = require('../src/room.js'), Contrats = require('../src/contracts.js');
const cote = (S, t) => E.teamOvr(S, t).all;

test('ligue tirée : le club choisi garde sa force, son rang et son objectif', () => {
  const S = E.newLeague(null), pred = [...S.pred], dernier = pred[31], avant = cote(S, dernier);
  assert.strictEqual(S.me, null);
  E.diriger(S, dernier, 'Rimouski', 'Phares');
  assert.strictEqual(S.me, dernier); assert.strictEqual(cote(S, dernier), avant); assert.deepStrictEqual(S.pred, pred);
  assert.strictEqual(S.teams[dernier].city, 'Rimouski');
  Contrats.assurer(S); Vestiaire.assurer(S);
  assert.strictEqual(S.obj.texte, Vestiaire.viser(32).texte); assert.strictEqual(S.depart.rang, 32); assert.strictEqual(Vestiaire.patience(S), 3);
  for (const t of S.teams) assert.ok(Contrats.masse(S, t.id) <= Contrats.plafond(1, S), `${t.nick} dépasse le plafond`);
  E.finishDay(S);
});

test('les écarts : de vrais favoris et de vrais clubs à reconstruire, sans club avantagé d’avance', () => {
  let max = 0, min = 0, moi = 0; const n = 12;
  for (let k = 0; k < n; k++) { const S = E.newLeague(null), l = S.pred.map(t => cote(S, t)); max += l[0] / n; min += l[31] / n; const T = E.newLeague(4); moi += T.pred.indexOf(4) / n; }
  assert.ok(max - min > 7 && max - min < 11.5, `écart ${max - min}`); assert.ok(max < 88 && min > 73, `${min} à ${max}`);
  assert.ok(moi > 8 && moi < 23, `club imposé au rang ${moi}`);
});
