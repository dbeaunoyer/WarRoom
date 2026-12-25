const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), Logos = require('../src/logos.js');

test('chaque club a son propre logo, et un club renommé garde ses initiales', () => {
  const l = E.TEAMS.map(Logos.de);
  assert.ok(l.every(s => s && s.startsWith('<svg') && s.endsWith('</svg>') && !/undefined|NaN/.test(s)));
  // Une balise mal fermée rend l'image invisible
  for (const x of l) { const pile = []; for (const [, fin, nom, seul] of x.matchAll(/<(\/?)([\w]+)[^>]*?(\/?)>/g)) { if (fin) assert.equal(pile.pop(), nom); else if (!seul) pile.push(nom); } assert.equal(pile.length, 0); }
  assert.equal(new Set(l).size, 32);
  assert.equal(Logos.de({ ab: 'TOR', nick: 'Mon club' }), null);
  const css = Logos.css([{ ...E.TEAMS[0], nick: 'Mon club' }, ...E.TEAMS.slice(1)]);
  assert.ok(!css.includes('"TOR"') && css.includes('"MTL"'));
});
