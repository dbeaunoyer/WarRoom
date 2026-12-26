const test = require('node:test'), assert = require('node:assert/strict');
const E = require('../src/engine.js'), Co = require('../src/coupe.js'), R = require('../src/recits.js');
require('../src/courrier.js');
const base = (() => { const S = E.newLeague(0); require('../src/contracts.js').assurer(S); require('../src/draft.js').assurer(S); require('../src/personnel.js').assurer(S); let n = 0; while (S.ph !== 'done' && n++ < 400) E.finishDay(S); S.me = S.champ; S.capitaine = E.roster(S, S.me)[0].i; return JSON.stringify(S); })();
const gagne = () => JSON.parse(base);

test('le chemin : quatre séries gagnées, la finale en dernier', () => {
  const l = Co.chemin(gagne());
  assert.equal(l.length, 4); assert.ok(l.every(x => x.v === 4 && x.d < 4)); assert.deepEqual(l.map(x => x.der), [false, false, false, true]);
});
test('quatre joueurs différents de ton club, jamais le capitaine', () => {
  const S = gagne(), l = Co.candidats(S);
  assert.equal(l.length, 4); assert.equal(new Set(l.map(x => x.i)).size, 4);
  assert.ok(l.every(x => S.P[x.i].t === S.me && x.i !== S.capitaine && x.texte && x.effet));
});
test('remettre la Coupe : une seule fois, effets réels et deux courriels', () => {
  const S = gagne(), x = Co.candidats(S)[0], f = S.fans ?? 55, c = Co.remettre(S, x.i);
  assert.equal(c.i, x.i); assert.equal(c.tuiles[1][1], Math.round(S.fans - f)); assert.ok(c.tuiles[2][1] >= 0);
  assert.ok(!/undefined|\{p\}/.test(JSON.stringify(c)));
  assert.equal(S.mail.filter(m => /Coupe|propriétaire/.test(m.suj + m.de)).length >= 2, true);
  const avant = S.fans; assert.equal(Co.remettre(S, Co.candidats(S)[1].i).i, x.i); assert.equal(S.fans, avant);
});
test('chaque geste a sa suite', () => {
  for (const x of Co.candidats(gagne())) {
    const S = gagne(), p = S.P[x.i], mef = p.mef?.t === S.me ? p.mef.v : 0; Co.remettre(S, x.i);
    if (x.genre === 'gardien') assert.ok(p.mef.v < mef || mef === -2);
    if (x.genre === 'jeune') assert.ok(p.vecu.some(v => v[0] === 'honneur'));
    const k = [x.i, S.capitaine].sort((a, b) => a - b).join('-'); assert.ok(S.liens[k].f >= 25);
  }
});
test('sans réponse, le capitaine choisit avant l’été ; un autre champion n’ouvre rien', () => {
  const S = gagne(); R.archiver(S); assert.ok(S.coupe.seul);
  const Z = gagne(); Z.me = (Z.champ + 1) % Z.teams.length; assert.equal(Co.gagnee(Z), false); R.archiver(Z); assert.equal(Z.coupe, undefined);
});
