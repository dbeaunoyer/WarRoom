const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const src = path.join(__dirname, '../src');

test('iPhone : aucune recherche arrière dans les expressions, Safari plante dessus avant iOS 16.4', () => {
  for (const f of [...fs.readdirSync(src), ...fs.readdirSync(path.join(src, 'en')).map(f => 'en/' + f)].filter(f => f.endsWith('.js'))) {
    const code = fs.readFileSync(path.join(src, f), 'utf8').split('\n').filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
    assert.ok(!/\(\?<[!=]/.test(code), f);
  }
});

test('iPhone : les champs font 16 px, sinon Safari zoome tout seul', () => {
  const css = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
  assert.match(css, /@supports\(-webkit-touch-callout:none\)\{input[^}]*select,textarea\{font-size:16px!important\}\}/);
});

test('plein écran sur iPhone : l’offre attend un premier match, et rien ne sort d’un navigateur intégré sans marche à suivre', () => {
  const ui = fs.readFileSync(path.join(src, 'ui.js'), 'utf8');
  assert.match(ui, /quoi === 'offre' && \(enPorte\(\) \|\| tab !== 'bureau' \|\| !matchJoue\(\)\)/);
  for (const k of ['appli', 'offre', 'invite']) assert.match(ui, new RegExp(`\\n    ${k}: \\(\\) => \\[`), k);
  // Tout tient sur un écran : le compte d'abord, puis les étapes
  assert.match(ui, /offre: \(\) => \[.*sansSauvegarde\(\).*data-i="courriel".*etapesApple\(\)/);
  // Un iPad récent se présente comme un Mac : on le reconnaît à son écran tactile
  assert.match(ui, /Macintosh.*maxTouchPoints > 1/);
});

test('La zone de toucher de l’interrupteur des réglages ne sort pas des réglages', () => {
  const css = require('fs').readFileSync(require('path').join(__dirname, '../src/index.html'), 'utf8');
  assert.ok(/\.rl9 \.it9::before/.test(css));
  assert.ok(!/(?:^|[},])\s*\.it9(?:\[[^\]]*\])?::/m.test(css), 'sans « .rl9 », elle couvre toute la fiche de joueur');
});
