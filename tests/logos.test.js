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

test('aucun nom de vraie ligue à l’écran, aucun vrai joueur connu tiré au hasard', () => {
  const E = require('../src/engine.js'), fs = require('fs'), path = require('path'), src = path.join(__dirname, '..', 'src');
  for (const f of fs.readdirSync(src).filter(f => /\.(js|html)$/.test(f))) fs.readFileSync(path.join(src, f), 'utf8').split('\n').forEach((l, i) => {
    const sansNote = l.replace(/\/\/ .*$|\/\*.*$/, ''); if (/^\s{3,}[A-ZÀ-Ý][^'`]*$|^\s*\*/.test(l)) return;
    require('node:assert').ok(!/\b(LNH|NHL|Stanley|Barracudas'\s*:)/.test(sansNote), `${f}:${i + 1}`);
  });
  for (let k = 0; k < 6; k++) for (const p of E.newLeague(null).P) require('node:assert').ok(!E.VRAIS.has(`${p.f} ${p.l}`), `${p.f} ${p.l}`);
  const S = E.newLeague(0), t = S.teams.find(t => t.ab === 'TBB'); t.nick = 'Barracudas';
  require('node:assert').strictEqual(E.ouvrir(JSON.stringify(E.compacter(S))).teams[t.id].nick, 'Makos');
});
