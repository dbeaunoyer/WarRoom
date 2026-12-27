const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const D = require('../src/draft.js');
const Trade = require('../src/trade.js');
const R = require('../src/recits.js');

const partie = i => D.assurer(C.assurer(E.newLeague(i)));

test('après un match : l’entraîneur et un joueur parlent', () => {
  const S = partie(0);
  for (let i = 0; i < 10 && !S.apres; i++) Trade.jouer(S);
  assert.ok(S.apres.lignes.length >= 2);
  assert.strictEqual(S.apres.lignes[0][1], 'entraîneur-chef');
});

test('les crises de vestiaire se présentent et se règlent', () => {
  let vues = 0;
  for (let n = 0; n < 4; n++) {
    const S = partie(n);
    while (S.ph === 'season') { Trade.jouer(S); if (S.evt) { vues++; assert.ok(R.regler(S, n % 3)); assert.strictEqual(S.evt, null); } }
  }
  assert.ok(vues > 0);
});

test('la saison s’archive une fois ; records, rivalités et chandails suivent', () => {
  const S = partie(0);
  for (let i = 0; i < 200 && S.ph !== 'done'; i++) Trade.jouer(S);
  R.archiver(S); R.archiver(S);
  const p = E.roster(S, S.me).find(x => x.car);
  assert.strictEqual(p.car.length, 1);
  assert.ok(S.records.saisonPts.v > 0 && S.records.saisonVict.v > 0);
  const matchs = R.rivalites(S).reduce((s, x) => s + x.v + x.d, 0);
  assert.ok(matchs >= 56, String(matchs));
  p.car = Array.from({ length: 6 }, () => p.car[0]); p.t = -2;
  R.chandails(S);
  assert.ok(S.candidats.includes(p.i));
  assert.ok(R.honorer(S, p.i));
  assert.strictEqual(S.chandails[0].n, p.n);
  R.chandails(S);
  assert.ok(!S.candidats.includes(p.i));
});

test('portrait : des phrases stables pour chaque joueur, sans valeur manquante', () => {
  const S = partie(0);
  for (const p of S.P) {
    const a = R.portrait(S, p);
    assert.equal(a, R.portrait(S, p));
    assert.ok(a.length > 60 && !/undefined|NaN|null/.test(a), a);
  }
});

test('le portrait tient compte de la cote et du salaire', () => {
  const S = C.assurer(E.newLeague(3)), l = S.P.filter(p => p.t >= 0), phrase = {};
  for (const p of l) {
    const t = R.portrait(S, p), c = E.ovr(p); phrase[t.split('.')[0]] = (phrase[t.split('.')[0]] || 0) + 1;
    if (c >= 78) assert.doesNotMatch(t, /soutien|profondeur|cherche encore sa place|quatrième trio/, `${c} : ${t}`);
    if (c < 82) assert.doesNotMatch(t, /vedettes? |élite|un des meilleurs|premier trio|premier duo|grosses minutes/, `${c} : ${t}`);
    if (p.k.sal >= 8000) assert.doesNotMatch(t, /n’est pas ce qui le fait courir/);
    assert.doesNotMatch(t, /undefined| et et /);
  }
  assert.ok(Object.keys(phrase).length >= 8);
});
