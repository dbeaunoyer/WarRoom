const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const T = require('../src/trade.js');
const C = require('../src/contracts.js');
const D = require('../src/draft.js');
const K = require('../src/conseiller.js');

const ligue = (t, jours) => { const S = D.assurer(C.assurer(E.newLeague(t))); S.gid = `test${t}`; for (let i = 0; i < jours; i++) T.jouer(S); return S; };
const offres = function* (S, n) { for (let k = 0; k < n; k++) { S.offres = []; if (T.proposer(S)) yield S.offres[S.offres.length - 1]; } };

test('deux phrases, toujours les mêmes pour la même offre, sans rien tirer au hasard', () => {
  const S = ligue(4, 10); let n = 0;
  for (const o of offres(S, 25)) {
    const vrai = Math.random; Math.random = () => { throw new Error('hasard'); };
    let a, b; try { a = K.avis(S, o); b = K.avis(S, o); } finally { Math.random = vrai; }
    assert.deepStrictEqual(a.texte, b.texte); assert.strictEqual(a.texte.length, 2); n++;
    for (const t of a.texte) { assert.match(t, /^\p{Lu}.*\.$/u); assert.ok(!/undefined|NaN|null|Infinity/.test(t), t); }
    assert.ok(a.texte.join(' ').length < 300, a.texte.join(' '));
  }
  assert.ok(n > 8);
});

test('ni blanc ni noir, et il se trompe parfois sans dire n’importe quoi', () => {
  const v = {}; let n = 0, accord = 0, oppose = 0;
  for (const t of [1, 9, 17, 25]) {
    const S = ligue(t, 14);
    for (const o of offres(S, 40)) {
      const a = K.avis(S, o); n++; v[a.verdict] = (v[a.verdict] || 0) + 1;
      const lui = a.n >= 1 ? 1 : a.n <= -1 ? -1 : 0, froid = Math.sign(K.froid(S, o)); if (lui === froid) accord++; if (lui * froid < 0) oppose++;
    }
  }
  assert.ok(n > 60); assert.ok(accord / n > .6 && accord / n < .95, `accord ${accord / n}`); assert.ok(oppose / n < .1);
  assert.ok(Object.keys(v).length >= 5, JSON.stringify(v)); assert.ok(Object.values(v).every(x => x / n < .5), JSON.stringify(v));
});

test('les besoins du club changent son avis', () => {
  const S = ligue(6, 3), moi = E.roster(S, S.me), lui = E.roster(S, 11), C1 = moi.filter(p => p.p === 'C').sort((a, b) => E.ovr(b) - E.ovr(a))[0], A1 = lui.find(p => p.p === 'AG');
  const avant = K.avis(S, { id: 1, de: 11, veut: C1.i, donne: A1.i, cm: null, cl: null });
  const perte = avant.arguments.find(x => x.genre === 'besoin' && x.w < 0); assert.ok(perte, 'perdre son premier centre compte');
  assert.match(perte.t, /centre/);
});
