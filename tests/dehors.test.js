const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const E = require('../src/engine.js'), D = require('../src/dehors.js'), A = require('../src/ambiance.js');
const lire = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');
const ligues = [...Array(12)].map(() => E.newLeague(3));

test('Deux ou trois matchs extérieurs par saison, en hiver, entre des clubs différents', () => {
  for (const S of ligues) {
    const l = D.liste(S); assert.ok(l.length === 2 || l.length === 3, String(l.length));
    assert.equal(new Set(l.flatMap(x => [x.h, x.a])).size, l.length * 2);
    for (const [k, x] of l.entries()) {
      assert.ok(x.d >= 87 && x.d <= 150); assert.ok(S.sched[x.r].some(([h, a]) => h === x.h && a === x.a));
      if (k) assert.ok(x.r - l[k - 1].r >= 6);
      assert.ok(x.temp >= -18 && x.temp <= 8); if (x.neige) assert.ok(x.temp <= 1);
    }
  }
});
test('Les clubs changent d’une ligue à l’autre', () => assert.ok(new Set(ligues.map(S => D.liste(S)[0].h)).size > 3));
test('La même partie donne toujours les mêmes matchs, même relue', () => {
  const S = ligues[0]; assert.deepEqual(D.liste(JSON.parse(JSON.stringify(S))), D.liste(S));
});
test('Le calcul ne touche pas au hasard de la partie', () => {
  const vrai = Math.random; let n = 0; Math.random = () => { n++; return vrai(); };
  try { D.liste(JSON.parse(JSON.stringify(ligues[1]))); } finally { Math.random = vrai; } assert.equal(n, 0);
});
test('Un calendrier absent ou ancien ne casse rien', () => {
  assert.deepEqual(D.liste({}), []); assert.deepEqual(D.liste({ sched: [], yr: 1 }), []); assert.equal(D.soir({ ph: 'playoffs' }, { h: 1 }), null);
});
test('Une annonce en début de saison, puis un article avant chaque match, une seule fois', () => {
  const S = JSON.parse(JSON.stringify(ligues[2])), l = D.liste(S), avant = S.art?.length || 0, lus = [];
  for (S.r = 0; S.r < 75; S.r++) { S.d = E.jourDe(S.r); for (let k = 0; k < 2; k++) { const a = D.jour(S); if (a) lus.push([S.r, a]); } }
  assert.equal(lus.length, l.length + 1); assert.ok(S.art.length > avant); assert.ok(lus[0][0] < l[0].r);
  l.forEach((x, i) => assert.ok(lus[i + 1][0] < x.r && x.r - lus[i + 1][0] <= 2));
  for (const [, a] of lus) assert.doesNotMatch(JSON.stringify(a), /undefined|NaN|Classique|Classic|Heritage|Stadium Series/);
});
test('Le soir du match, le Bureau annonce le stade plein', () => {
  const S = JSON.parse(JSON.stringify(ligues[3])), x = D.liste(S)[0]; S.r = x.r; S.d = E.jourDe(x.r); S.me = x.h;
  const f = A.foule(S, { h: x.h, a: x.a }); assert.equal(f.arena, x.stade); assert.equal(f.gens, x.places);
  assert.equal(D.soir(S, { h: x.a, a: x.h }), null);
});
test('Le fichier est chargé dans les deux langues et gardé hors ligne', () => {
  for (const f of ['index.html', 'en.html']) { const h = lire(f), i = h.search(/<script[^>]*dehors\.js/), j = h.search(/<script[^>]*\bui\.js/); assert.ok(i > 0 && i < j, f); }
  assert.match(lire('sw.js'), /'dehors'/);
});
