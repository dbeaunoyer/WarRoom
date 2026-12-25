const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
test('Tes premiers pas : chaque écran proposé existe et le guide reste facultatif', () => {
  const s = fs.readFileSync(path.join(__dirname, '..', 'src', 'ui.js'), 'utf8'), bloc = /const PAS = \[([\s\S]*?)\n  \];/.exec(s)[1];
  assert.equal(bloc.trim().split('\n').length, 6);
  const nav = new Set([...s.slice(s.indexOf('const NAV = ')).matchAll(/\['([a-z]+)', '[A-ZÉ]/g)].slice(0, 12).map(m => m[1]));
  for (const [, t] of bloc.matchAll(/tab = '([a-z]+)'/g)) assert.ok(nav.has(t), t);
  assert.match(s, /if \(!S\.pas \|\| lg\) return '';/);
  assert.match(s, /if \(quand !== 'morte'\) S\.pas = \{ v: 0 \};/);
});
