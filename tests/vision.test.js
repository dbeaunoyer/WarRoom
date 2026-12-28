const { test } = require('node:test'), assert = require('node:assert/strict');
const g = '../src/', E = require(g + 'engine.js'), Vi = require(g + 'vision.js'), V = require(g + 'room.js'), C = require(g + 'contracts.js'), F = require(g + 'farm.js');
const neuve = me => { const S = F.assurer(C.assurer(E.newLeague(me))); V.assurer(S); return S; };
const forcer = (S, r) => { S.pred = S.pred.filter(t => t !== S.me); S.pred.splice(r - 1, 0, S.me); delete S.vision; V.assurer(S); };
// Une saison finie : jusqu'où le club est allé en séries, et combien de jeunes ont joué
const saison = (S, tour, jeunes = 0) => {
  S.ph = 'done'; S.po = [0, 1, 2, 3].map(k => [k < tour ? { a: S.me, b: 30 } : { a: 28, b: 29 }]); S.champ = 28;
  const l = S.P.filter(p => p.t === S.me && p.p !== 'G'); l.forEach((p, i) => { p.age = i < jeunes ? 21 : 28; p.s[0] = 60; }); Vi.noter(S);
};
const suivante = S => { S.yr++; S.ph = 'season'; S.r = 0; V.assurer(S); };

test('le propriétaire fixe une vision selon la force du club', () => {
  const S = neuve(4); for (const [r, k] of [[2, 'c'], [15, 's'], [30, 'r']]) { forcer(S, r); assert.equal(S.vision.k, k); assert.equal(Vi.suivi(S).an, 1); }
  assert.ok(V.enReconstruction(S), 'il est patient avec un club à rebâtir');
  S.pred = S.pred.filter(t => t !== S.me); S.pred.splice(9, 0, S.me); assert.ok(!Vi.patient(S), 'un club devenu bon doit gagner'); S.vision.dit = 'b'; assert.ok(Vi.patient(S), 'sauf s’il t’a donné du temps');
  S.vision = null; S.ligue = { humains: [4] }; Vi.assurer(S); assert.ok(!S.vision, 'pas de vision dans une ligue à plusieurs');
});
test('on en discute une seule fois, au début', () => {
  const S = neuve(4); forcer(S, 15); const c = S.confiance = 60;
  assert.deepEqual(Vi.discussion(S).choix.map(x => x.k), ['h', 'g', 'b']);
  assert.ok(Vi.repondre(S, 'b')); assert.equal(S.vision.k, 'r'); assert.ok(S.confiance < c); assert.equal(Vi.discussion(S), null); assert.equal(Vi.repondre(S, 'h'), false);
  forcer(S, 2); assert.deepEqual(Vi.discussion(S).choix.map(x => x.k), ['g', 'b']); S.r = 12; assert.equal(Vi.discussion(S), null);
});
test('la vision se juge sur trois saisons', () => {
  const S = neuve(4); forcer(S, 15); S.confiance = 50; saison(S, 1); assert.equal(S.vision.res.length, 1); assert.ok(!S.vision.fin); Vi.noter(S); assert.equal(S.vision.res.length, 1, 'une saison compte une fois');
  suivante(S); saison(S, 0); assert.ok(!S.vision.fin); suivante(S); const c = S.confiance; saison(S, 2); assert.equal(S.vision.fin, 'tenu'); assert.ok(S.confiance > c);
  assert.equal(Vi.suivi(S).etat, 'tenu'); suivante(S); assert.equal(S.vision.an, S.yr, 'un nouveau plan'); assert.ok(!S.vision.fin);
});
test('manquer la vision coûte cher, et deux séries ratées suffisent', () => {
  const S = neuve(4); forcer(S, 15); S.confiance = 60; saison(S, 0); suivante(S); const c = S.confiance; saison(S, 0); assert.equal(S.vision.fin, 'rate'); assert.ok(S.confiance <= c - 14);
});
test('rebâtir demande des jeunes et les séries ; la Coupe demande la demi-finale', () => {
  const S = neuve(4); forcer(S, 30); saison(S, 0, 4); assert.ok(!S.vision.fin); suivante(S); assert.ok(Vi.patient(S)); saison(S, 1); assert.equal(S.vision.fin, 'tenu');
  forcer(Object.assign(S, { ph: 'season', r: 0 }), 2); saison(S, 2); assert.ok(!S.vision.fin); suivante(S); saison(S, 3); assert.equal(S.vision.fin, 'tenu');
});
test('l’impôt change un peu ce que demande un joueur', () => {
  const S = neuve(4), p = S.P.find(p => p.t === -1 && p.k) || S.P.find(p => p.t === 7), d = t => C.demande(S, p, 3, null, t) ;
  assert.ok(C.impot(5) < 1 && C.impot(1) > 1 && C.impot(1) / C.impot(5) < 1.08); assert.equal(C.impots(5).sens, -1); assert.equal(C.impots(1).sens, 1); assert.equal(C.impots(3).sens, 0);
  assert.ok(E.TEAMS.every((_, t) => Math.abs(C.impot(t) - 1) < .05)); assert.ok(d(5) <= d(1));
});
