const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs');

// ui.js est un bloc : ses fonctions deviennent globales et ne doivent pas remplacer celles du navigateur
test('aucune fonction de l’interface ne remplace une fonction du navigateur', () => {
  const src = fs.readFileSync(__dirname + '/../src/ui.js', 'utf8');
  const noms = [...src.matchAll(/^\s*(?:async )?function (\w+)/gm)].map(m => m[1]);
  const reserves = ['open', 'close', 'stop', 'focus', 'blur', 'print', 'find', 'scroll', 'scrollTo', 'scrollBy', 'alert', 'confirm', 'prompt', 'fetch', 'postMessage', 'atob', 'btoa', 'setTimeout', 'clearTimeout', 'setInterval', 'getSelection', 'matchMedia', 'moveTo', 'resizeTo'];
  assert.deepStrictEqual(noms.filter(n => reserves.includes(n)), []);
});

test('le numéro de version affiché est celui du paquet', () => {
  const v = require('../package.json').version;
  assert.ok(fs.readFileSync(__dirname + '/../src/ui.js', 'utf8').includes(`VERSION = '${v}'`));
  assert.ok(fs.readFileSync(__dirname + '/../src/index.html', 'utf8').includes(`jeu.js?v=${v}"`));
});

test('le jeu hors ligne garde tous les scripts de la page', () => {
  const lire = f => require('node:fs').readFileSync(require('node:path').join(__dirname, '../src', f), 'utf8');
  const page = [...lire('index.html').matchAll(/src="(\w+)\.js\?v=/g)].map(m => m[1]);
  const gardes = lire('sw.js').match(/SCRIPTS = \[(.*?)\]/)[1].match(/\w+/g);
  assert.deepStrictEqual(gardes.sort(), page.sort());
});

test('tous les scripts du jeu se lisent sans erreur de syntaxe', () => {
  const { execFileSync } = require('node:child_process'), dossier = __dirname + '/../src/';
  for (const f of fs.readdirSync(dossier).filter(n => n.endsWith('.js'))) execFileSync(process.execPath, ['--check', dossier + f], { stdio: 'pipe' });
});

test('le journal des nouveautés commence par la version publiée', () => {
  const v = require('../package.json').version, muette = !JSON.parse(fs.readFileSync(__dirname + '/../src/nouveautes.json', 'utf8')).points.length;
  // Une correction peut sortir sans note : alors elle n'est ni à l'écran de mise à jour, ni au journal
  assert.strictEqual(fs.readFileSync(__dirname + '/../src/ui.js', 'utf8').includes(`const NOUVEAUTES = [\n    ['${v}', [`), !muette);
});

test('aucune fonction de l’interface n’est déclarée deux fois au même niveau', () => {
  const noms = [...fs.readFileSync(__dirname + '/../src/ui.js', 'utf8').matchAll(/^  (?:async )?function (\w+)/gm)].map(m => m[1]);
  assert.deepStrictEqual(noms.filter((n, k) => noms.indexOf(n) !== k), []);
});

test('aucune action de l’interface n’est définie deux fois', () => {
  const s = fs.readFileSync(__dirname + '/../src/ui.js', 'utf8'), i = s.indexOf('  const act = {'), bloc = s.slice(i, s.indexOf('\n  };', i));
  const noms = [...bloc.matchAll(/(?:^    |(?<=[)}\]], ))(\w+): (?=(?:async )?(?:\(|\w+ =>))/gm)].map(m => m[1]);
  assert.ok(noms.length > 80, `${noms.length} actions lues`);
  assert.deepStrictEqual(noms.filter((n, k) => noms.indexOf(n) !== k), []);
});

test('l’écran de mise à jour décrit la version publiée, en peu de mots', () => {
  const n = JSON.parse(fs.readFileSync(__dirname + '/../src/nouveautes.json', 'utf8'));
  assert.equal(n.version, require('../package.json').version);
  assert.ok(n.points.length <= 10);
  for (const x of n.points) { assert.ok(Array.isArray(x), 'un titre et un détail'); const [t, d] = x; assert.ok(t.length <= 32, t); assert.ok(d.length <= 120, d); }
});

test('chaque fenêtre de la file d’après-match s’ouvre par son bouton « Article suivant »', () => {
  const src = fs.readFileSync(__dirname + '/../src/ui.js', 'utf8'), bloc = src.slice(src.indexOf('function annoncer('), src.indexOf('function annoncer(') + 900);
  const genres = [...new Set([...bloc.matchAll(/'(\w+):/g)].map(m => m[1]))];
  assert.ok(genres.length >= 4, 'la file a changé de forme');
  assert.deepStrictEqual(genres.filter(g => !new RegExp(`[ ,{]${g}: (?:\\(\\)|\\w+) =>(?! \\[)`).test(src)), []);
});

test('le guide des premiers pas ne partage pas son style avec un autre élément', () => {
  const lire = f => fs.readFileSync(__dirname + '/../src/' + f, 'utf8');
  assert.strictEqual([...lire('ui.js').matchAll(/class="pas9[" ]/g)].length, 1);
  assert.ok(!/\.pas9\{[^}]*display:flex/.test(lire('index.html')));
});

test('le jeu en un fichier contient tous les modules, et PLAN retrouve la bonne ligne', () => {
  const lire = f => fs.readFileSync(__dirname + '/../src/' + f, 'utf8'), l = lire('jeu.js').split('\n'), plan = JSON.parse(l[0].slice(11, -1));
  const modules = fs.readdirSync(__dirname + '/../src/').filter(n => n.endsWith('.js') && !['sw.js', 'jeu.js'].includes(n)).map(n => n.slice(0, -3));
  assert.deepStrictEqual(plan.map(x => x[0]).sort(), modules.sort());
  for (const [n, debut] of plan) {
    const o = lire(`${n}.js`).split('\n'), k = o.findIndex((x, i) => i > 3 && /^  const \w+ = /.test(x) && !/\/[/*]/.test(x));
    if (k > 0) assert.strictEqual(l[debut - 1 + k], o[k], n);
  }
  assert.ok(!/^(const|let) /m.test(l.join('\n')), 'au premier niveau, seulement var');
});
