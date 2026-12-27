// La partie compressée sur l'appareil : rien ne se perd, même si la page se ferme ou si la place manque
const test = require('node:test'), assert = require('node:assert/strict'), zlib = require('node:zlib');
const Place = require('../src/place.js');
const boite = max => { const m = {}; return { m, getItem: k => m[k] ?? null, setItem(k, v) { if (v.length > (max ?? Infinity)) throw new Error('plein'); m[k] = v; } }; };
const pack = async s => { await new Promise(r => setTimeout(r, 5)); return { gz: zlib.gzipSync(s).toString('base64') }; };
const texte = d => d.raw ?? zlib.gunzipSync(Buffer.from(d.gz, 'base64')).toString();

test('une partie compressée se relit pareille, et une partie d’avant se lit encore', async () => {
  const b = boite(), p = Place.creer(() => b, 'k', pack), t = JSON.stringify({ a: 'é'.repeat(5000) });
  assert.equal(p.lire(), null);
  assert.equal(await p.poser(t), true); assert.ok(b.m.k.startsWith('gz:') && b.m.k.length < t.length / 4); assert.equal(texte(p.lire()), t);
  assert.ok(p.paquet(t).gz); assert.equal(p.paquet('autre'), null);
  b.m.k = t; assert.deepEqual(p.lire(), { raw: t });
});
test('plusieurs sauvegardes de suite : la plus récente reste', async () => {
  const b = boite(); let n = 0; const p = Place.creer(() => b, 'k', s => { n++; return pack(s); });
  const l = ['1', '2', '3', '4', '5'].map(x => p.poser(x)); await Promise.all(l);
  assert.equal(texte(p.lire()), '5'); assert.ok(n <= 2, `${n} compressions`);
});
test('la page se ferme pendant la compression : la dernière partie est écrite tout de suite', async () => {
  const b = boite(), p = Place.creer(() => b, 'k', pack);
  await p.poser('vieille'); const fin = p.poser('récente'); p.forcer(); assert.equal(texte(p.lire()), 'récente');
  await fin; assert.equal(texte(p.lire()), 'récente'); p.forcer(); assert.equal(texte(p.lire()), 'récente');
  const f2 = p.poser('a'); p.forcer(); p.poser('b'); await f2; await new Promise(r => setTimeout(r, 30)); assert.equal(texte(p.lire()), 'b');
});
test('la place manque : le texte complet ne passe pas, la version compressée oui ; sinon le jeu le dit', async () => {
  const t = 'abc'.repeat(3000), b = boite(1000), dit = [], p = Place.creer(() => b, 'k', pack, ok => dit.push(ok));
  const f = p.poser(t); p.forcer(); assert.equal(p.lire(), null); assert.equal(await f, true); assert.equal(texte(p.lire()), t);
  const q = Place.creer(() => boite(10), 'k', pack, ok => dit.push(ok)); assert.equal(await q.poser(t), false); assert.deepEqual(dit, [true, false]);
});
test('un vieux navigateur sans compression garde le texte simple', async () => {
  const b = boite(), p = Place.creer(() => b, 'k', async s => ({ raw: s })); assert.equal(await p.poser('{"x":1}'), true); assert.equal(b.m.k, '{"x":1}');
});
