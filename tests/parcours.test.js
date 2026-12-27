const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), D = require('../src/draft.js'), Pa = require('../src/parcours.js'), Tr = require('../src/trade.js'), C = require('../src/contracts.js'), F = require('../src/farm.js');
const partie = () => D.assurer(F.assurer(C.assurer(E.newLeague(3))));
function ligue() { const S = Pa.assurer(partie()); return S; }
// Huit espoirs de la cuvée passent au club, comme s'il les avait repêchés l'été d'avant
function miens(S) { const l = S.classe.slice(10, 60).map(i => S.P[i]).filter((p, k) => k % 6 === 0); l.forEach((p, k) => { p.droits = S.me; p.rep = { an: 2025 + S.yr, rang: 20 + k, t: S.me }; }); S.classe = S.classe.filter(i => !l.includes(S.P[i])); return l; }

test('le passé junior est toujours le même, ne touche pas aux cotes et ne pèse presque rien', () => {
  const S = partie();
  const cotes = S.P.map(p => E.ovr(p)); Pa.assurer(S);
  assert.deepStrictEqual(S.P.map(p => E.ovr(p)), cotes);
  const avant = S.P.map(p => Pa.saisons(S, p)), T = E.ouvrir(JSON.stringify(E.compacter(S)));
  S.P.forEach((p, i) => assert.deepStrictEqual(Pa.saisons(T, T.P[i]), avant[i]));
  assert.ok(S.P.every(p => JSON.stringify(p.jp).length < 14));
});

test('les saisons junior sont crédibles : une ligue du pays, des matchs, des points et l’année du repêchage', () => {
  const S = ligue(); let etoiles = 0;
  for (const p of S.P.filter(p => p.t >= 0)) {
    const l = Pa.saisons(S, p);
    assert.ok(l.length >= 1 && l.length <= 3, `${p.l} : ${l.length} saisons à ${p.age} ans`);
    if (l.some(x => x.rep)) etoiles++;
    for (const x of l) {
      const [nom, matchs] = Pa.LIGUES[x.li]; assert.ok(nom && x.ville);
      assert.ok(x.s[0] > 0 && x.s[0] <= matchs && x.s.every(n => Number.isFinite(n) && n >= 0));
      if (p.p === 'G') assert.ok(Pa.arret(x) > .84 && Pa.arret(x) < .95); else assert.ok(Pa.pts(x) <= x.s[0] * 2.2);
      if (p.pays === 'USA') assert.ok(['JAM', 'UNI'].includes(x.li));
    }
  }
  assert.ok(etoiles > 600);
});

test('les meilleurs marquaient plus chez les juniors, avec des surprises', () => {
  const S = ligue(), l = S.P.filter(p => p.t >= 0 && p.p !== 'G').map(p => [E.ovr(p), Pa.saisons(S, p)[0]]).filter(x => x[1]);
  const moy = f => { const v = l.filter(f).map(x => Pa.normal(x[1])); return v.reduce((a, b) => a + b, 0) / v.length; };
  assert.ok(moy(x => x[0] >= 80) > moy(x => x[0] < 72) * 1.25);
  assert.ok(l.some(x => x[0] < 73 && Pa.normal(x[1]) > .95), 'une vedette junior a plafonné');
});

test('un comparable joue dans la même ligue au même âge, avec une production semblable', () => {
  const S = ligue(); let n = 0;
  for (const i of S.classe) {
    const p = S.P[i], c = Pa.comparable(S, p); if (!c) continue;
    n++; const q = S.P[c.i];
    assert.ok(q.age >= 22 && c.y.li === c.x.li && c.y.age === c.x.age && (q.p === 'G') === (p.p === 'G') && (q.p === 'D') === (p.p === 'D'));
    if (p.p !== 'G') assert.ok(Math.abs(Pa.pts(c.x) / c.x.s[0] - Pa.pts(c.y) / c.y.s[0]) < .16);
  }
  assert.ok(n > 60);
});

test('une saison jouée au junior reste au dossier après l’été et remplit son fil', () => {
  const S = ligue(), l = miens(S);
  while (S.ph === 'season') { S.d++; S.r = Math.min(S.sched.length, S.r + 1); Pa.jour(S); if (S.r >= S.sched.length) break; }
  const vus = l.map(p => { const x = Pa.saisons(S, p)[0]; assert.strictEqual(x.an, 2025 + S.yr); assert.deepStrictEqual(x.s, p.lah.slice(0, x.s.length)); assert.ok(x.s[0] > 8 && x.s[0] <= 82, `${p.l} : ${x.s[0]} matchs`); return x.s.slice(0, 3); });
  assert.ok(l.some(p => Pa.fil(p).length), 'il se passe quelque chose'); assert.ok(l.every(p => Pa.fil(p).length <= 4));
  const an = 2025 + S.yr; S.yr++; S.r = 0; D.entreSaison(S);
  l.forEach((p, k) => { assert.ok(!p.lah); const x = Pa.saisons(S, p, 5).find(x => x.an === an); assert.deepStrictEqual(x.s.slice(0, 3), vus[k]); });
});

test('le repêchage revu paraît une seule fois, trois ans plus tard, avec les choix du club', () => {
  const S = ligue(); S.yr = 4; const an = 2027, l = S.P.filter(p => p.t >= 0 && p.age < 25).slice(0, 90);
  assert.strictEqual(Pa.revoir(S, an), null, 'rien sans repêchage connu');
  l.forEach((p, k) => p.rep = { an, rang: k + 1, t: k % 32 });
  S.me = 5; const r = Pa.revoir(S, an);
  assert.strictEqual(r.top.length, 10); assert.ok(r.top.every(([n, i], k) => n === k + 1 && S.P[i].rep.an === an));
  assert.match(r.note, /^(A|B\+|B|C\+|C|D)$/); if (r.vol) assert.ok(r.vol[2] > r.vol[0]); if (r.rate) assert.ok(r.rate[2] < r.rate[0]);
  assert.strictEqual(Pa.article(S), null, 'pas en début de saison');
  S.r = S.sched.length - 5; assert.ok(Pa.article(S)); assert.strictEqual(S.art.filter(a => a.revu).length, 1);
  assert.ok(!Pa.article(S)); assert.strictEqual(S.art.filter(a => a.revu).length, 1);
});

test('dans une vraie saison, les espoirs avancent chaque jour sans rien briser', () => {
  const S = ligue(), l = miens(S); for (let k = 0; k < 40 && S.ph === 'season'; k++) Tr.jouer(S);
  assert.ok(l.some(p => p.lah?.[0] > 3)); l.forEach(p => assert.ok(Pa.saisons(S, p).length));
});

test('chaque joueur a son repêchage : crédible, sans doublon, écrit une seule fois, et celui de la partie l’emporte', () => {
  const S = ligue(), l = S.P.filter(p => p.t >= 0), r = l.map(p => Pa.repeche(S, p)), vus = new Set();
  assert.ok(r.every(x => x !== undefined)); const jamais = r.filter(x => x === null).length; assert.ok(jamais > 20 && jamais < l.length * .2, `${jamais}`);
  for (const p of S.P) { const x = Pa.repeche(S, p); if (!x) continue; const k = `${x.an}:${x.rang}`; assert.ok(!vus.has(k), k); vus.add(k); assert.ok(x.rang >= 1 && x.rang <= 224 && x.ronde >= 1 && x.ronde <= 7 && S.teams[x.t] && x.an <= 2026); }
  const part = f => { const v = l.filter(p => f(E.ovr(p))).map(p => Pa.repeche(S, p)); return v.filter(x => x?.ronde === 1).length / v.length; };
  assert.ok(part(o => o >= 84) > part(o => o < 74) * 1.5);
  const T = E.ouvrir(JSON.stringify(E.compacter(S))); T.yr = 6; Pa.assurer(T); l.forEach((p, k) => assert.deepStrictEqual(Pa.repeche(T, T.P[p.i]), r[k]));
  l[0].rep = { an: 2027, rang: 33, t: 4 }; assert.deepStrictEqual(Pa.repeche(S, l[0]), { an: 2027, rang: 33, t: 4, ronde: 2 });
  const libre = S.P.find(p => p.t === -3 && p.droits === undefined); if (libre) assert.strictEqual(Pa.repeche(S, libre), undefined);
});

test('le club repêcheur est celui d’avant l’échange, même dans une partie déjà mal inscrite', () => {
  const S = ligue(), [a, b, c] = E.roster(S, 5), v = i => S.teams[i].city;
  a.rq = [2026, 13, 5]; a.car = [{ an: '2026-27', t: 5, s: [84] }]; a.fil = [['2026-27', `Acquis par ${v(5)} dans un échange avec ${v(9)}`], ['2026-27', 'Médaille d’or']];
  b.rq = [2015, 40, 5]; b.car = [{ an: '2016-17', t: 5, s: [60] }, { an: '2020-21', t: 9, s: [60] }]; b.fil = [['2026-27', `Acquis par ${v(5)} dans un échange avec ${v(9)}`]];
  c.rq = [2026, 60, 5]; delete c.car; c.fil = [['2026-27', `Passe à ${v(5)} par une offre hostile`]];
  Pa.assurer(S); Pa.assurer(S);
  assert.strictEqual(Pa.repeche(S, a).t, 9); assert.strictEqual(Pa.repeche(S, b).t, 5, 'il y avait déjà joué'); assert.notStrictEqual(Pa.repeche(S, c).t, 5);
});

test('capitaines juniors : rares, et un seul courriel par jour pour tes espoirs', () => {
  const D = require('../src/draft.js'); let n = 0, joueurs = 0;
  for (let k = 0; k < 6; k++) {
    const S = E.newLeague(0); require('../src/contracts.js').assurer(S); require('../src/farm.js').assurer(S); D.assurer(S); Pa.assurer(S);
    S.P.filter(p => p.t === -3).slice(0, 40).forEach((p, x) => { p.droits = S.me; p.age = 18 + x % 2; }); S.mail = []; S.d = 3; S.r = 3; Pa.jour(S);
    const l = S.P.filter(p => p.droits === S.me && p.jf?.some(x => x[2] === 'Nommé capitaine')); n += l.length; joueurs += 40;
    const c = S.mail.filter(m => /capitaine|nouvelles de/.test(m.suj)); assert.ok(c.length <= 1, `${c.length} courriels`); if (l.length) assert.equal(c.length, 1);
    if (l.length > 1) assert.ok(l.every(p => c[0].corps.some(t => t.includes(p.l))));
  }
  assert.ok(n > 5 && n / joueurs < .2, `${n} sur ${joueurs}`);
});
