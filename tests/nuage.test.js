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
