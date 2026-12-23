const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js'), V = require('../src/room.js'), T = require('../src/trade.js'), C = require('../src/contracts.js'), D = require('../src/draft.js');

const ligue = () => {
  const S = C.assurer(E.newLeague(0)); D.assurer(S); V.assurer(S);
  const p = E.roster(S, S.me).filter(x => x.p !== 'G').sort((a, b) => E.ovr(b) - E.ovr(a))[2];
  p.demande = true; p.moral = 25; return { S, p };
};

test('répondre à la vraie raison retient le joueur et crée une promesse à tenir', () => {
  const { S, p } = ligue();
  assert.ok(V.ecrire(S, p.i).ok);
  V.texter(S, p.i, 'ecoute');
  const cause = p.texto.cause;
  V.texter(S, p.i, cause);
  V.texter(S, p.i, 'preuve');
  assert.equal(p.demande, false);
  assert.ok(p.moral >= 56);
  if (cause !== 'confiance') assert.ok(S.promesses.some(x => x.i === p.i));
  assert.deepEqual(V.repliques(S, p), []);
});

test('une réponse à côté laisse la demande ouverte, et on peut chercher preneur', () => {
  const { S, p } = ligue();
  V.ecrire(S, p.i); V.texter(S, p.i, 'ferme');
  V.texter(S, p.i, p.texto.cause === 'role' ? 'contrat' : 'role');
  V.texter(S, p.i, 'recul');
  assert.equal(p.demande, true);
  p.k.cl = null;
  const offres = T.chercher(S, p.i);
  assert.ok(offres.length >= 1 && offres.every(o => o.veut === p.i));
  assert.equal(new Set(offres.map(o => o.de)).size, offres.length);
});

test('ignorer un joueur coûte du moral, une seule fois par saison', () => {
  const { S, p } = ligue();
  assert.ok(V.ignorer(S, p.i));
  assert.equal(p.moral, 17);
  assert.equal(V.ignorer(S, p.i), null);
});

test('il cite ses vrais chiffres et se souvient d’une promesse brisée', () => {
  const { S, p } = ligue();
  p.trahi = S.yr;
  V.ecrire(S, p.i); V.texter(S, p.i, 'ecoute'); V.texter(S, p.i, p.texto.cause);
  assert.match(p.texto.fil.at(-1)[1], /déjà promis/);
  V.texter(S, p.i, 'parole');
  assert.equal(p.demande, true);
});
