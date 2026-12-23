const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs');

// ui.js est un bloc : ses fonctions deviennent globales et ne doivent pas remplacer celles du navigateur
test('aucune fonction de l’interface ne remplace une fonction du navigateur', () => {
  const src = fs.readFileSync(__dirname + '/../src/ui.js', 'utf8');
  const noms = [...src.matchAll(/^\s*(?:async )?function (\w+)/gm)].map(m => m[1]);
  const reserves = ['open', 'close', 'stop', 'focus', 'blur', 'print', 'find', 'scroll', 'scrollTo', 'scrollBy', 'alert', 'confirm', 'prompt', 'fetch', 'postMessage', 'atob', 'btoa', 'setTimeout', 'clearTimeout', 'setInterval', 'getSelection', 'matchMedia', 'moveTo', 'resizeTo'];
  assert.deepStrictEqual(noms.filter(n => reserves.includes(n)), []);
});
