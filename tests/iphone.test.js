const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const src = path.join(__dirname, '../src');

test('iPhone : aucune recherche arrière dans les expressions, Safari plante dessus avant iOS 16.4', () => {
  for (const f of fs.readdirSync(src).filter(f => f.endsWith('.js'))) {
    const code = fs.readFileSync(path.join(src, f), 'utf8').split('\n').filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
    assert.ok(!/\(\?<[!=]/.test(code), f);
  }
});

test('iPhone : les champs font 16 px, sinon Safari zoome tout seul', () => {
  const css = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
  assert.match(css, /@supports\(-webkit-touch-callout:none\)\{input[^}]*select,textarea\{font-size:16px!important\}\}/);
});
