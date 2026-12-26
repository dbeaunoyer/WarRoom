// Des gens plus humains : le jugement et le poste des DG, le caractère du personnel, ce que vivent les joueurs
const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), C = require('../src/contracts.js'), D = require('../src/draft.js'), F = require('../src/farm.js'), T = require('../src/trade.js'), K = require('../src/carriere.js'), V = require('../src/room.js'), P = require('../src/personnel.js'), Cr = require('../src/courrier.js'), Re = require('../src/relations.js');
const partie = () => { const S = K.assurer(D.assurer(C.assurer(E.newLeague(0)))); F.assurer(S); V.assurer(S); Cr.assurer?.(S); return S; };

test('un DG se trompe sur les jeunes, toujours de la même façon, et connaît mieux les siens', () => {
  const S = partie(), jeunes = S.P.filter(p => p.t >= 0 && p.age <= 22 && p.pot), t = (S.me + 1) % 32, t2 = (S.me + 2) % 32;
  const ecart = (x, l) => l.map(p => K.potVu(S, x, p) - p.pot), autres = jeunes.filter(p => p.t !== t);
  assert.deepStrictEqual(ecart(t, autres), ecart(t, autres)); assert.notDeepStrictEqual(ecart(t, autres), ecart(t2, autres));
  assert.ok(ecart(t, autres).some(x => x > 1) && ecart(t, autres).some(x => x < -1));
  const moy = l => l.reduce((a, x) => a + x, 0) / l.length, abs = l => moy(l.map(Math.abs));
  const tous = S.teams.filter(x => x.id !== S.me).map(x => x.id);
  assert.ok(Math.abs(moy(tous.flatMap(x => ecart(x, jeunes)))) < 1, 'pas de penchant général');
  assert.ok(abs(tous.flatMap(x => ecart(x, jeunes.filter(p => p.t === x)))) < abs(tous.flatMap(x => ecart(x, jeunes.filter(p => p.t !== x)))));
  const vieux = S.P.find(p => p.t >= 0 && p.age >= 30 && p.pot); if (vieux) assert.equal(K.potVu(S, t, vieux), vieux.pot);
  for (const p of S.P) if (p.t >= 0) assert.equal(K.potVu(S, S.me, p), p.pot || 0);
});
test('deux mauvaises saisons : un nouveau DG, sans rancune, avec un autre style', () => {
  const S = partie(), t = (S.me + 5) % 32, avant = K.nomDG(t, S), style = S.dgs[t].style;
  Object.assign(S.dgs[t], { rancune: .15, rangs: [31, 32] });
  assert.ok(K.risque(S, t) >= .3); assert.equal(K.risque(S, (t + 1) % 32), 0);
  for (let n = 0; n < 60 && K.nomDG(t, S) === avant; n++) K.intersaison(S);
  assert.notEqual(K.nomDG(t, S), avant); assert.notEqual(S.dgs[t].style, style); assert.equal(S.dgs[t].rancune, 0); assert.ok(S.dgs[t].plan);
  assert.ok(S.mail.some(m => m.corps.join(' ').includes(K.nomDG(t, S)))); assert.equal(new Set(S.teams.map(x => K.nomDG(x.id, S))).size, 32);
  assert.ok(E.ouvrir(JSON.stringify(E.compacter(S))).dgs[t].nom === K.nomDG(t, S));
});
test('la ligue change quelques DG par été, pas dix', () => {
  let n = 0; const S = partie();
  for (let an = 0; an < 30; an++) { S.teams.forEach((x, i) => { const g = S.dgs[i]; g.rangs = [...(g.rangs || []), 1 + (i * 7 + an * 5 + Math.floor(Math.random() * 14)) % 32].slice(-3); }); const l = K.changerDG(S); assert.ok(l.length <= 4 && l.every(x => x.t !== S.me)); n += l.length; S.yr++; }
  console.log('nouveaux DG par été', (n / 30).toFixed(1)); assert.ok(n / 30 > .4 && n / 30 < 4);
});
test('ce que vit un joueur change son caractère', () => {
  const S = partie(), p = E.roster(S, S.me).find(x => x.p !== 'G' && x.age > 24 && x.age < 30); p.a[12] = 10;
  assert.equal(V.caractere(p), 'egal'); E.vivre(S, p, 'echange'); assert.equal(V.caractere(p), 'sensible'); assert.match(V.portrait(p), /échange/);
  p.vecu = []; p.a[12] = 12; E.vivre(S, p, 'coupe'); assert.equal(V.caractere(p), 'competiteur');
  for (let i = 0; i < 9; i++) { S.yr++; E.vivre(S, p, 'blessure'); } assert.equal(p.vecu.length, 4); assert.equal(E.nerf(p), 9);
});
test('une promesse brisée coûte cher à ce club seulement, une promesse tenue rapporte', () => {
  const S = partie(), p = E.roster(S, S.me).find(x => x.p !== 'G' && x.age > 24), base = Re.prix(S, p, S.me), ailleurs = Re.prix(S, p, (S.me + 1) % 32);
  E.parole(S, p, false); assert.ok(Re.prix(S, p, S.me) > base * 1.05); assert.equal(Re.prix(S, p, (S.me + 1) % 32), ailleurs); assert.ok(Re.raisons(S, p).some(r => r[0] && /parole/.test(r[1])));
  E.parole(S, p, true); E.parole(S, p, true); E.parole(S, p, true); assert.ok(Re.prix(S, p, S.me) < base);
});
test('le caractère du personnel : calme, exigence, franchise, ambition', () => {
  const S = partie(); P.assurer(S); const l = P.equipe(S), donner = (p, nom) => { let id = 5000 + p.id; while (P.trait({ id })[0] !== nom) id++; p.id = id; };
  l.forEach(p => donner(p, 'Fidélité')); assert.deepStrictEqual(P.climat(S), { calme: 1, dur: 0 });
  donner(l[0], 'Calme'); assert.ok(P.climat(S).calme < 1); donner(l.find(p => p.m === 'phy'), 'Exigence'); assert.ok(P.climat(S).dur > 0);
  const f = l.find(p => p.m === 'def'); donner(f, 'Franchise'); S.ph = 'season'; S.r = 10; const t = E.roster(S, S.me).filter(p => p.p !== 'G').sort((a, b) => E.ovr(b) - E.ovr(a))[0]; t.moral = 20;
  P.franc(S); assert.ok(S.mail.some(m => m.de === f.nom)); const n = S.mail.length; P.franc(S); assert.ok(S.mail.length <= n + 1);
  for (const nom of ['Ambition', 'Fidélité', 'Franchise', 'Calme', 'Exigence']) { donner(f, nom); assert.ok(P.effetTrait(f).length > 20); }
});
test('une saison complète sans plantage', () => {
  const S = partie(); let n = 0; while (S.ph === 'season' && n++ < 90) T.jouer(S); assert.ok(S.r > 60);
});
