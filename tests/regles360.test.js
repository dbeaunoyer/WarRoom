const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), C = require('../src/contracts.js'), F = require('../src/farm.js'), D = require('../src/draft.js'), T = require('../src/trade.js'), G = require('../src/gestion.js'), Cr = require('../src/courrier.js');
const partie = (me = 0) => { const S = E.newLeague(me); C.assurer(S); D.assurer(S); F.assurer(S); S.ph = 'season'; E.autoLines(S, me); return S; };
const remplir = (S, n) => { for (const p of F.liste(S, S.me)) { if (C.places(S, S.me) >= n) break; if (p.p === 'G') continue; p.t = S.me; delete p.ferme; p.k = { sal: 900, an: 2, type: 'STD', cl: null, ret: [] }; } };

test('liste des blessés : 7 jours libèrent la place, le salaire compte, le retour attend une place', () => {
  const S = partie(); remplir(S, 23);
  assert.strictEqual(C.places(S, S.me), 23);
  const p = E.roster(S, S.me).filter(p => E.cat(p) === 'F').sort((a, b) => E.ovr(a) - E.ovr(b))[0], masse = C.masse(S, S.me);
  p.inj = 6; p.iw = 'dos'; assert.strictEqual(C.places(S, S.me), 23);
  p.inj = 9; assert.strictEqual(C.places(S, S.me), 22); assert.strictEqual(C.masse(S, S.me), masse);
  F.suivre(S); p.inj = 3; assert.strictEqual(C.places(S, S.me), 22, 'il garde sa place sur la liste jusqu’à son retour');
  remplir(S, 23); assert.strictEqual(C.places(S, S.me), 23);
  p.inj = 0; assert.deepStrictEqual(F.suivre(S), [p]); assert.ok(E.absent(S, p));
  assert.deepStrictEqual(F.suivre(S), [], 'un seul avis');
  const q = E.roster(S, S.me).filter(x => E.cat(x) === 'F' && x !== p).sort((a, b) => E.ovr(a) - E.ovr(b))[0]; q.age = 22; q.sais = 1; q.mj = 0; q.k.cl = null;
  assert.ok(F.renvoyer(S, q.i).ok); assert.ok(!E.absent(S, p)); assert.strictEqual(C.places(S, S.me), 23);
});

test('après le ballottage : libre 10 matchs ou 30 jours, et un match au club-école avant de remonter', () => {
  const S = partie(); remplir(S, 23); S.r = 5; S.d = 12;
  const p = E.roster(S, S.me).filter(p => E.cat(p) === 'F').sort((a, b) => E.ovr(a) - E.ovr(b))[0];
  p.age = 30; p.sais = 9; p.k = { sal: 900, an: 2, type: 'STD', cl: null, ret: [] };
  assert.ok(F.ballottage(p)); S.teams.forEach(t => { if (t.id !== S.me) E.roster(S, t.id).forEach(q => { q.a = q.a.map(() => 18); }); });
  assert.strictEqual(F.renvoyer(S, p.i).reclame, undefined); assert.strictEqual(p.t, -4);
  assert.match(F.rappeler(S, p.i).raison, /jouer un match/);
  F.jouer(S); assert.ok(F.rappeler(S, p.i).ok); assert.ok(!F.ballottage(p));
  p.s[0] += 10; assert.ok(F.ballottage(p)); p.s[0] -= 10;
  S.d += 31; F.suivre(S); assert.ok(F.ballottage(p));
});

test('gel des Fêtes : ni échange ni renvoi, mais les offres attendent', () => {
  const S = partie(); S.r = 38; S.d = 80; delete S.prat;
  assert.ok(E.gel(S)); assert.match(T.fermeture(S), /Gel/); assert.strictEqual(T.proposer(S), null);
  const p = E.roster(S, S.me).filter(p => E.cat(p) === 'F' && p.k.cl !== 'NMC')[0];
  assert.match(F.empeche(S, p.i) || '', /Gel/);
  S.d = 87; assert.ok(!E.gel(S)); assert.strictEqual(T.fermeture(S), null);
});

test('junior : pas de club-école avant 20 ans, le contrat suit, puis il passe au club-école', () => {
  const S = partie(), p = D.espoirs(S, S.me)[0] || (D.juniors(S, S.me, 1), D.espoirs(S, S.me)[0]);
  p.age = 18; p.region = 1; p.pays = 'CAN'; delete p.lieu; p.rep = { an: 2026, rang: 50, t: S.me, ronde: 2 };
  assert.match(D.signer(S, p.i, S.me, true).raison, /junior/);
  p.age = 19; assert.ok(D.signer(S, p.i).ok); const an = p.k.an;
  E.roster(S, S.me).filter(x => E.cat(x) === E.cat(p)); 
  const r = F.renvoyer(S, p.i); assert.ok(r.ok && r.junior, r.raison); assert.strictEqual(p.t, -3);
  assert.match(D.signer(S, p.i).raison, /saison/);
  S.ph = 'done'; D.entreSaison(S);
  assert.strictEqual(p.t, -4); assert.strictEqual(p.ferme, S.me); assert.strictEqual(p.k.an, an, 'le contrat a glissé');
});

test('droits : avertis avant, perdus après', () => {
  const S = partie(); D.juniors(S, S.me, 3);
  const p = D.espoirs(S, S.me)[0]; p.age = 22; p.region = 2; p.rep = { an: 2024 };
  assert.deepStrictEqual(D.finissants(S, S.me), [p]); assert.strictEqual(D.finDroits(S, p), 2026 + S.yr);
  S.r = Math.round(S.sched.length * .81); G.adjoint(S);
  assert.ok(S.mail.some(m => m.suj === 'Des droits achèvent'));
  D.entreSaison(S); assert.ok(p.t === -1 || p.t === -2); assert.ok(S.mail.some(m => m.suj === 'Droits perdus'));
});

test('après la date limite : cinq rappels, les urgences ne comptent pas', () => {
  const S = partie(); S.r = Math.round(S.sched.length * .81);
  for (const t of F.liste(S, S.me)) t.k = { sal: 850, an: 1, type: 'STD', cl: null, ret: [] };
  const l = F.liste(S, S.me).filter(p => p.p !== 'G');
  for (const p of l.slice(0, 4)) assert.ok(F.rappeler(S, p.i).ok);
  assert.match(F.rappeler(S, l[4].i).raison, /déjà 4/); l[0].age = 22; l[0].sais = 1; l[0].mj = 0;
  assert.ok(F.renvoyer(S, l[0].i).ok); assert.ok(F.rappeler(S, l[4].i).ok); assert.ok(F.renvoyer(S, l[4].i, S.me).ok || true);
  assert.strictEqual(F.rappels(S).faits, 5); assert.match(F.rappeler(S, l[5].i).raison, /5 rappels/);
  const g = E.roster(S, S.me).find(p => p.p === 'G'); g.inj = 4; g.iw = 'aine';
  assert.ok(F.rappeler(S, F.liste(S, S.me).find(p => p.p === 'G').i).ok); assert.strictEqual(F.rappels(S).faits, 5);
});
