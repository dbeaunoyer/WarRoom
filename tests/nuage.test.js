const test = require('node:test'), assert = require('node:assert');
const N = require('../src/nuage.js');

test('une grosse partie est découpée puis relue au complet', async () => {
  const docs = {}, db = N.base(async c => docs[c] ?? null, async (c, x) => { docs[c] = x; });
  const gz = 'a'.repeat(N.MORCEAU * 2 + 10);
  await db.doc('saves/main').set({ ts: 5, v: 1, gz });
  assert.strictEqual(Object.keys(docs).length, 4);
  const s = await db.doc('saves/main').get();
  assert.ok(s.exists && s.data().gz === gz && s.data().ts === 5);
  delete docs['saves/main_1'];
  await assert.rejects(db.doc('saves/main').get());
  assert.strictEqual((await db.doc('saves/autre').get()).exists, false);
});

test('deux appareils : on choisit seulement quand les deux ont avancé', () => {
  assert.strictEqual(N.decider(10, undefined, 0), 'envoyer');
  assert.strictEqual(N.decider(undefined, 10, 0), 'charger');
  assert.strictEqual(N.decider(10, 10, 10), 'rien');
  assert.strictEqual(N.decider(10, 20, 10), 'charger');  // joué ailleurs seulement
  assert.strictEqual(N.decider(20, 10, 10), 'envoyer');  // joué ici seulement
  assert.strictEqual(N.decider(20, 30, 10), 'choisir');
  assert.strictEqual(N.decider(30, 20, 10), 'choisir');
});

test('le compte par courriel : chaque refus de Firebase donne un motif clair', () => {
  const m = c => N.motif({ code: `auth/${c}` });
  assert.strictEqual(m('email-already-in-use'), 'pris');
  // Courriel inconnu ou mauvais mot de passe : la même réponse, pour ne pas dire qui a un compte
  assert.deepStrictEqual(['invalid-credential', 'wrong-password', 'user-not-found'].map(m), ['faux', 'faux', 'faux']);
  assert.strictEqual(m('network-request-failed'), 'reseau');
  assert.strictEqual(N.motif(new Error('x')), 'autre');
});

test('effacer son compte : il faut une connexion récente, sinon rien n’est touché', () => {
  const m = min => ({ metadata: { lastSignInTime: new Date(1e12 - min * 60000).toUTCString() } });
  assert.ok(N.connexionRecente(m(1), 1e12));
  assert.ok(!N.connexionRecente(m(5), 1e12));
  assert.ok(!N.connexionRecente(null, 1e12));
  assert.ok(!N.connexionRecente({}, 1e12));
});
