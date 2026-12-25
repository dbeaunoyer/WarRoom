const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), C = require('../src/contracts.js'), D = require('../src/draft.js'), M = require('../src/courrier.js');

const ligue = () => { const S = D.assurer(C.assurer(E.newLeague(3))); S.mail = []; return S; };

test('la centrale envoie quatre bulletins par saison, jamais deux fois le même', () => {
  const S = ligue();
  for (const d of [0, 1, 45, 60, 100, 165, 180]) { S.d = d; D.centrale(S); M.relever(S); M.relever(S); }
  const l = S.mail.filter(m => m.cuvee);
  assert.equal(l.length, 4);
  for (const m of l) {
    assert.equal(m.cuvee.top.length, 5);
    assert.ok(m.cuvee.toi.length >= 2);
    assert.ok(!/undefined|NaN|null/.test(m.suj + m.corps.join(' ')), m.corps.join('\n'));
  }
  // Le premier bulletin n'a rien à comparer, les autres disent d'où vient chaque nom
  assert.ok(l.at(-1).cuvee.top.every(t => t.avant === null) && l[0].cuvee.top.every(t => t.avant > 0));
});

test('la lecture de la centrale décrit la cuvée réelle, et le prix des choix suit', () => {
  const orig = { ...D.CUVEES }, lus = {};
  for (const type of ['mince', 'deuxRondes']) {
    lus[type] = 0;
    for (let n = 0; n < 5; n++) {
      const S = ligue();
      S.classe = null; delete S.centrale;
      for (const k in orig) D.CUVEES[k] = orig[type];
      D.preparer(S); Object.assign(D.CUVEES, orig);
      if (S.centrale.type === type) lus[type]++;
    }
    assert.ok(lus[type] >= 3, `${type} : ${lus[type]} sur 5`);
  }
  const S = ligue(), c = S.choix.find(c => c.an === S.yr && c.ronde === 2);
  const prix = type => { S.centrale.type = type; return D.valeur(S, c); };
  assert.ok(prix('deuxRondes') > prix('normale') && prix('mince') < prix('normale'));
});
