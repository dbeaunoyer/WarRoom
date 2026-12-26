const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const News = require('../src/news.js');

test('chaque match de mon équipe donne un article, sur plusieurs saisons', () => {
  for (let essai = 0; essai < 20; essai++) {
    const S = E.newLeague(essai % 8);
    let matchs = 0;
    for (let i = 0; i < 200 && S.ph !== 'done'; i++) {
      const avant = S.nArt || 0, soir = S.d;
      const b = News.jouer(S).find(z => z.h === S.me || z.a === S.me);
      const neufs = S.art.filter(a => a.id > avant);
      if (b) {
        matchs++;
        const cr = neufs.find(a => a.ref);
        assert.ok(cr, 'compte rendu manquant');
        assert.strictEqual(cr.d, soir, 'daté du soir du match');
        const [type, x, y] = cr.ref;
        assert.strictEqual(type === 's' ? S.res[x].find(z => z.h === y) : S.po.flat()[x].g[y], b);
      }
      for (const a of neufs) assert.doesNotMatch(a.titre + a.corps.join(' '), /undefined|NaN|\[object/);
    }
    assert.ok(matchs >= 56);
    assert.ok(S.art.length <= 30);
  }
});

test('un article retient les joueurs qu’il nomme et leur équipe', () => {
  const E2 = require('../src/engine.js'), N2 = require('../src/news.js'), S = E2.newLeague(0), p = E2.roster(S, 3)[0];
  const a = N2.publier(S, { genre: 'Test', titre: 'x', corps: [`${p.f} ${p.l} a ouvert la marque.`] });
  assert.deepStrictEqual(a.joueurs.find(j => j[0] === p.i), [p.i, 3]);
});

test('les comptes rendus varient : ouverture, construction et mémoire', () => {
  const S = E.newLeague(3), l = [];
  for (let i = 0; i < 230 && S.ph === 'season'; i++) { const avant = S.nArt || 0; News.jouer(S); l.push(...S.art.filter(a => a.id > avant && a.ref)); }
  assert.ok(l.length >= 80);
  const ouvre = l.map(a => a.corps[0].split(/[.?!] /)[0].replace(/\d+/g, '#'));
  const pire = Math.max(...Object.values(ouvre.reduce((o, x) => (o[x] = (o[x] || 0) + 1, o), {})));
  assert.ok(pire <= 8, 'une même ouverture revient trop : ' + pire);
  assert.ok(l.filter(a => /fiche de \d+-\d+-\d+/.test(a.corps.join(' '))).length < l.length * .7, 'la fiche du club ne revient pas chaque soir');
  assert.ok(new Set(l.map(a => a.corps.length)).size >= 2);
  for (const a of l) assert.doesNotMatch(a.corps.join(' '), / {2}|\.\.(?!\.)|\. »,/, a.corps.join(' '));
});
