const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const src = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');
const C = require('../src/carriere.js');
test('Un DG ne porte pas le nom d’un entraîneur, d’un chroniqueur ou d’un autre DG', () => {
  const car = src('carriere.js'), noms = c => [...car.match(new RegExp(`const ${c} = \\[([^\\]]+)\\]`))[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  const dg = [...noms('DGS'), ...noms('RELEVE')]; assert.equal(new Set(dg).size, dg.length);
  for (const f of ['coachs.js', 'chronique.js', 'engine.js', 'personnel.js']) for (const n of dg) assert.ok(!src(f).includes(n), `${n} dans ${f}`);
});
test('Une partie commencée suit le nouveau nom', () => {
  assert.equal(C.nomDG(0, { dgs: [{ nom: 'Anders Holm' }] }), 'Mikael Sandgren');
  assert.equal(C.nomDG(0, { dgs: [{ nom: 'Ingrid Solberg' }] }), 'Ingrid Halden');
});
