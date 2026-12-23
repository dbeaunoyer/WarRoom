const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const F = require('../src/farm.js');
const V = require('../src/room.js');
const Re = require('../src/reaction.js');

const neuve = () => { const S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S); V.assurer(S); return S; };
const tri = (S, t) => E.roster(S, t).sort((a, b) => E.ovr(b) - E.ovr(a));

test('brader son capitaine pour un joueur faible fâche ; obtenir une vedette pour presque rien réjouit', () => {
  const S = neuve(), vedette = tri(S, S.me)[0], faible = tri(S, 5).at(-1);
  S.capitaine = vedette.i; S.fans = 55;
  const non = Re.echange(S, { de: 5, donnes: [vedette], recus: [faible] });
  assert.ok(non.score < -40 && non.effet < 0 && S.fans < 55, String(non.score));
  assert.ok(non.com.length >= 3 && non.com.filter(c => c.ton < 0).length > non.com.filter(c => c.ton > 0).length);
  assert.ok(!/\{[pav]\}/.test(JSON.stringify(non)));
  const gros = tri(S, 5)[0]; gros.a = gros.a.map(() => 18); gros.age = 26;
  const oui = Re.echange(S, { de: 5, donnes: [tri(S, S.me).at(-1)], recus: [gros] });
  assert.ok(oui.score > 40 && oui.effet > 0, String(oui.score));
});

test('les commentaires se renouvellent d’un échange à l’autre', () => {
  const S = neuve(), textes = [];
  for (let n = 0; n < 4; n++) textes.push(...Re.echange(S, { de: 5, donnes: [tri(S, S.me)[n]], recus: [tri(S, 5)[n]] }).com.map(c => c.texte.replace(/\b[A-ZÉ][a-zé'-]+\b/g, '')));
  assert.ok(new Set(textes).size >= textes.length * .75, `${new Set(textes).size}/${textes.length}`);
});
