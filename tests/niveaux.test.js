const { test } = require('node:test'), assert = require('node:assert');
const g = '../src/', E = require(g + 'engine.js'), T = require(g + 'trade.js'), C = require(g + 'contracts.js'), F = require(g + 'farm.js'), D = require(g + 'draft.js'), V = require(g + 'room.js'), N = require(g + 'niveaux.js'), P = require(g + 'personnel.js'), K = require(g + 'coachs.js'), Dp = require(g + 'depistage.js'), Cr = require(g + 'courrier.js'), Mi = require(g + 'micro.js'), Vi = require(g + 'vie.js'), Re = require(g + 'rentree.js'), Se = require(g + 'semaine.js');
const partie = n => { const S = F.assurer(C.assurer(E.newLeague(5))); D.assurer(S); V.assurer(S); K.assurer(S); P.assurer(S); Dp.assurer(S); if (n !== undefined) N.poser(S, n); return S; };
const attendent = S => S.mail.filter(m => m.etat === 'recu' && (m.entrevue != null || m.pers != null || m.options && !m.retr && !m.appel || m.choix));

test('une partie d’avant garde tout, et chaque niveau confie les bons volets', () => {
  const S = partie(); assert.equal(N.niveau(S), 2); assert.equal(N.tenir(S), 0);
  for (const n of [0, 1, 2]) { N.poser(S, n); assert.equal(N.niveau(S), n); for (const [k] of N.VOLETS) assert.equal(N.delegue(S, k), N.CONFIE[n].includes(k), `${n} ${k}`); }
  N.confier(S, 'med', true); assert.equal(N.niveau(S), -1, 'un mélange à soi');
  S.ligue = 1; assert.ok(!N.delegue(S, 'med')); assert.ok(!N.poser(S, 0));
});

test('en Simple, une demi-saison se joue sans rien qui attende, et l’entraîneur reste', () => {
  const S = partie(0), chef = S.bancs[S.me];
  N.tenir(S); assert.ok(!Re.attendue(S) && S.rentree.niv === S.rentree.base && !S.rentree.absent, 'l’objectif du propriétaire, sans chaise vide');
  for (let i = 0; i < 40; i++) {
    T.jouer(S); N.tenir(S);
    assert.deepEqual(attendent(S).map(m => m.suj), []); assert.ok(!Mi.attend(S) && !Vi.attend(S) && !S.conf && !P.attend(S));
    assert.ok(!S.mail.some(m => N.tait(S, m.cle || '')));
  }
  assert.equal(S.bancs[S.me], chef, 'jamais congédié sans ton accord');
  assert.ok(C.places(S, S.me) <= C.limiteEffectif(S)); assert.ok(S.dep.auto); assert.ok(F.liste(S, S.me).some(p => p.prio));
  for (const k of ['PP', 'PK']) for (const i of S.teams[S.me].L[k].flat()) assert.equal(S.P[i].t, S.me);
});

test('changer de niveau en cours de route : ce qui attendait se classe sans reproche', () => {
  const S = partie(); for (let i = 0; i < 30; i++) T.jouer(S);
  const avant = attendent(S).length, presse = JSON.stringify(S.journalistes || {}); assert.ok(avant > 0);
  N.poser(S, 0); assert.equal(attendent(S).length, 0); assert.equal(JSON.stringify(S.journalistes || {}), presse);
  N.poser(S, 2); assert.ok(!N.delegue(S, 'rep') && !S.dep.auto);
});

test('l’adjoint propose un entraîneur, et toi seul décides', () => {
  const S = partie(0); S.r = 40; S.d = 100; const i = K.libres(S).find(i => K.par(S, i).salaire <= P.reste(S)), chef = S.bancs[S.me]; assert.ok(i !== undefined);
  S.niv.banc = { yr: S.yr, d: S.d, i, v: 2, rang: 28 }; assert.equal(N.banc(S).i, i);
  assert.ok(N.changerBanc(S, false).garde); assert.equal(S.bancs[S.me], chef); assert.equal(N.banc(S), null);
  S.niv.banc = { yr: S.yr, d: S.d, i, v: 2, rang: 28 }; assert.ok(N.changerBanc(S, true).ok); assert.equal(S.bancs[S.me], i);
});

test('en juin, le recruteur-chef fait la semaine du repêchage', () => {
  const S = partie(1); assert.ok(!N.delegue(S, 'rep')); N.confier(S, 'rep', true);
  S.ph = 'done'; S.champ = 0; assert.ok(Se.actif(S)); N.tenir(S); assert.equal(S.semaine.etape, 'fini');
});
