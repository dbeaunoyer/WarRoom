// Une partie reçue de quelqu'un d'autre ne doit jamais pouvoir exécuter de code
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const E = require('../src/engine.js');
const src = path.join(__dirname, '..', 'src');

test('une partie piégée est nettoyée au chargement, textes et clés', () => {
  const S = E.newLeague(0), piege = '<img src=x onerror=alert(1)>"`';
  S.teams[3].city += piege; Object.values(S.P)[0].l += piege; S.news.push({ x: piege, ['k' + piege]: [piege] });
  const texte = JSON.stringify(E.compacter(S));
  for (const t of [texte, texte.replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/`/g, '\\u0060')]) assert.ok(!/[<>`]|\\"/.test(JSON.stringify(E.ouvrir(t))));
});

test('une partie normale revient identique', () => {
  const S = E.newLeague(0); for (let i = 0; i < 6; i++) E.finishDay(S);
  const texte = JSON.stringify(E.compacter(S));
  assert.ok(!/[<>`]|\\["u]/.test(texte), 'le jeu ne doit pas écrire ces caractères dans une partie');
  assert.deepStrictEqual(E.ouvrir(texte), E.etendre(JSON.parse(texte)));
});

test('la page n’autorise que ses propres scripts', () => {
  const page = fs.readFileSync(path.join(src, 'index.html'), 'utf8'), regle = page.match(/Content-Security-Policy" content="([^"]+)"/)[1], scripts = regle.match(/script-src ([^;]+)/)[1];
  assert.ok(!/unsafe/.test(scripts));
  for (const [, code] of page.matchAll(/<script>([\s\S]*?)<\/script>/g)) assert.ok(scripts.includes(crypto.createHash('sha256').update(code).digest('base64')), 'le script de la page a changé : mettre le sha256 à jour');
  assert.ok(!/<[^>]+\son[a-z]+=/i.test(page));
  for (const f of fs.readdirSync(src).filter(f => f.endsWith('.js'))) assert.ok(!/<[a-z][^>]*\son(click|load|error|input|change)=/i.test(fs.readFileSync(path.join(src, f), 'utf8')), `${f} : un gestionnaire écrit dans le HTML serait bloqué`);
});

test('le compteur de visites : même site dans le code et dans la règle, sans script', () => {
  const fs = require('fs'), path = require('path'), src = path.join(__dirname, '..', 'src'), assert = require('node:assert');
  const site = /const COMPTEUR = '([a-z0-9-]*)';/.exec(fs.readFileSync(path.join(src, 'index.html'), 'utf8'))[1], regle = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
  if (site) assert.ok(regle.includes(`https://${site}.goatcounter.com`)); else assert.ok(!regle.includes('goatcounter'));
});

test('aucune adresse de courriel en clair dans le jeu', () => {
  const fs = require('fs'), path = require('path'), src = path.join(__dirname, '..', 'src');
  for (const f of fs.readdirSync(src).filter(f => /\.(js|html|webmanifest)$/.test(f))) require('node:assert').doesNotMatch(fs.readFileSync(path.join(src, f), 'utf8'), /[\w.+-]+@[\w-]+\.[a-z]{2,}/i, f);
});
