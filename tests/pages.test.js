const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const lire = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');
const bac = vm.createContext({ document: {}, console }); vm.runInContext(lire('pages.js') + ';globalThis.P = Pages', bac);
const P = bac.P;

test('Un contenu qui rentre fait une page, un petit débord aussi', () => {
  assert.equal(P.compter(1000, 1000), 1);
  assert.equal(P.compter(1020, 1000), 1);
});
test('Chaque largeur de plus fait une page de plus', () => {
  assert.equal(P.compter(2028, 1000), 2);
  assert.equal(P.compter(1528, 1000), 2);
  assert.equal(P.compter(4 * 1000 + 3 * 28, 1000), 4);
});
test('Le moins de pages gagne, et à égalité le moins de colonnes', () => {
  assert.equal(P.meilleur([{ n: 1, pages: 3 }, { n: 2, pages: 2 }, { n: 3, pages: 1 }]).n, 3);
  assert.equal(P.meilleur([{ n: 1, pages: 2 }, { n: 2, pages: 1 }, { n: 3, pages: 1 }]).n, 2);
});
test('Le fichier est chargé par le jeu, dans les deux langues, et gardé hors ligne', () => {
  for (const f of ['index.html', 'en.html']) { const h = lire(f), i = h.search(/<script[^>]*pages\.js/), j = h.search(/<script[^>]*\bui\.js/); assert.ok(i > 0 && i < j, f); }
  assert.match(lire('sw.js'), /'pages'/);
});
test('Le rangement par pages reste réservé au grand écran', () => {
  const ui = lire('ui.js');
  for (const m of ui.matchAll(/^.*Pages\.(?:ranger|refaire|fiche)\(.*$/gm)) assert.match(m[0], /large\.matches/);
  assert.match(ui, /large = matchMedia\('\(min-width:1100px\)'\)/);
});
test('Une seule colonne se demande par sa largeur : Safari ignore un compte de 1', () => {
  assert.match(lire('pages.js'), /columnCount = n > 1 \? n : 'auto'/); assert.match(lire('pages.js'), /columnWidth = n > 1 \? 'auto'/);
});
