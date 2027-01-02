// Les Réglages en onglets, et « Tout » remis une seule fois pour les matchs animés
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), s = fs.readFileSync(__dirname + '/../src/ui.js', 'utf8');
const bloc = s.slice(s.indexOf("  try { if (!localStorage.getItem('warroom.anim65'))"), s.indexOf('  const animations = () =>'));
const passer = m => { new Function('localStorage', 'CLE_ANIM', bloc)({ getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = String(v); } }, 'warroom.animations'); return m['warroom.animations']; };
test('« Buts » devient « Tout » une seule fois, « Aucune » reste', () => {
  const m = { 'warroom.animations': '1' }; assert.strictEqual(passer(m), '2');
  m['warroom.animations'] = '1'; assert.strictEqual(passer(m), '1');
  assert.strictEqual(passer({ 'warroom.animations': '0' }), '0'); assert.strictEqual(passer({}), undefined);
});
test('chaque réglage est dans un onglet, une seule fois', () => {
  const r = s.slice(s.indexOf('  function reg() {'), s.indexOf('  const nonLusClub'));
  for (const a of ["'niveau60'", '`volet60:', "'dose'", '`diff${k}`', "'fin49'", "'bles'", '`adj:', 'langue:', '"popups"', "'animations'", "'klaxon60'", 'tel8:', "'pas:revoir'", "'connecter'", "'courriel'", "'secours'", "'exporter'", "'importer'", "'lgcreer'", "'nouveautes'", "'signaler'", 'confidentialite.html', "'reset'", "'effacer'"]) assert.strictEqual(r.split(a).length - 1, 1, a);
});
test('le match animé qui embarque en pleine période garde l’heure du match', () => {
  const s = fs.readFileSync(__dirname + '/../src/direct.js', 'utf8');
  assert.match(s, /z\.jeu = tr\?\.t \?\? 0/);
});
test('le bouton « Voir les joueurs » est caché quand les joueurs sont déjà là', () => {
  assert.match(s, /v\.hidden = M\.over \|\| !!film\?\.direct \|\| enContinu\(\)/);
});
