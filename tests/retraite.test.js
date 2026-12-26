// La fin de carrière : le vétéran, la blessure de trop, le retour, la relève du capitaine et le bilan de l'été
const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), C = require('../src/contracts.js'), D = require('../src/draft.js'), F = require('../src/farm.js'), Co = require('../src/courrier.js'), Rt = require('../src/retraite.js'), K = require('../src/coachs.js'), Pe = require('../src/personnel.js'), V = require('../src/vie.js'), Vs = require('../src/room.js');
function ligue(club = 1) { const S = D.assurer(F.assurer(C.assurer(E.newLeague(club)))); Pe.assurer(S); Vs.assurer(S); Co.relever(S); S.mail = []; return S; }
const veteran = (S, age = 37) => { const p = E.roster(S, S.me).filter(p => p.p !== 'G' && p.i !== S.capitaine)[2]; p.age = age; p.inj = 0; p.moral = 70; return p; };
const lettre = (S, g) => S.mail.find(m => m.retr === g);
// Mène la partie jusqu'à la lettre voulue en avançant seulement la date
const attendre = (S, r, g) => { S.r = r; S.d = r * 2; S.sched ||= []; for (let n = 0; n < 40 && !lettre(S, g); n++) { S.r++; S.d += 2; Rt.jour(S); } return lettre(S, g); };
const seul = (S, p) => E.roster(S, S.me).forEach(q => { if (q !== p && q.age > 32) q.age = 28; });

test('un vétéran en parle, et ta réponse change ses chances', () => {
  const S = ligue(), p = veteran(S); seul(S, p); p.k.an = 2;
  const m = attendre(S, 38, 'mot'); assert.ok(m); assert.equal(m.joueur, p.i); assert.equal(Co.effets(S, m).length, 3);
  const avant = Rt.chance(S, p); Co.repondre(S, m.id, 0);
  assert.ok(Rt.chance(S, p) < avant - .15); assert.equal(m.etat, 'repondu'); assert.equal(Co.repondre(S, m.id, 1), null, 'une seule réponse');
  const a = Rt.avenir(S, p); assert.ok(a.pour.some(x => /besoin de lui/.test(x))); assert.ok(a.contre.includes('37 ans'));
});
test('la dernière saison annoncée finit par une retraite, et par une dernière rencontre', () => {
  const S = ligue(), p = veteran(S); seul(S, p); p.k = { ...p.k, an: 1 }; const m = attendre(S, 38, 'mot');
  Co.repondre(S, m.id, 2); assert.equal(Rt.chance(S, p), 1); assert.ok(!C.prolongeable(S, p)); assert.ok(S.art.some(a => a.genre === 'Retraite'));
  const der = S.sched.findLastIndex(j => j.some(g => g[0] === S.me)); S.r = der; S.vie && delete S.vie.att; Rt.jour(S);
  assert.equal(V.attend(S)?.cle, 'adieu'); assert.ok(V.decider(S, 'fete').scene);
  E.replay(S); C.ouvrir(S); Rt.ete(S); assert.equal(p.t, -2); assert.ok(Rt.bilanEte(S).moi.includes(p.i)); assert.ok(Rt.adieux(S, p).texte.includes(p.l));
});
for (const [n, nom] of [[0, 'liste'], [2, 'arrêt']]) test(`la blessure de trop : ${nom}`, () => {
  const S = ligue(), p = veteran(S, 38); seul(S, p); Object.assign(p.k, { an: 3 }); delete p.k.c35; p.hb = [{ yr: 1, d: 5, iw: 'genou', j: 200 }, { yr: 1, d: 1, iw: 'genou', j: 90 }]; p.inj = 250; p.iw = 'rupture du ligament croisé antérieur, opérée'; p.ifait = 5;
  let m; for (let y = 0; y < 30 && !m; y++) { S.ts = y * 7919; delete p.rt; S.r = 20; S.d = 40; if (S.retr) delete S.retr.dern; Rt.jour(S); m = lettre(S, 'bless'); } assert.ok(m); assert.equal(m.dos, 'medical');
  const avant = C.espace(S, S.me); Co.repondre(S, m.id, n); assert.ok(p.ltir && p.rt.hors); assert.ok(C.espace(S, S.me) >= avant); assert.ok(E.absent(S, p));
  E.replay(S); C.ouvrir(S);
  if (n) assert.equal(p.t, -2); else { assert.equal(p.t, S.me); assert.equal(p.k.an, 2); assert.ok(p.ltir && p.ltirS && p.inj > 100); for (const q of S.P) if (q.t === -1) q.t = 0; p.k.an = 1; assert.ok(Rt.arrete(S, { ...p, k: { ...p.k, an: 0 } }, () => 1), 'à la fin du contrat'); }
});
test('un retraité peut revenir, seulement s’il y a de la place', () => {
  const S = ligue(), p = veteran(S, 36); S.yr = 2; Object.assign(p, { t: -2, sais: 14, mj: 900, rt: { fini: 2, t: S.me }, retraiteVue: true }); p.k = { ...p.k, an: 0 }; p.a = p.a.map(x => Math.max(x, 14));
  S.mail.unshift({ id: 900, etat: 'recu', retr: 'retour', joueur: p.i, options: [['Oui', 0, ''], ['Non', 0, '']], yr: S.yr, d: S.d });
  for (const q of E.roster(S, S.me)) q.k.sal = 1000;
  for (const q of S.P.filter(q => q.t === S.me + 1)) { if (C.places(S, S.me) >= C.MAX_EFFECTIF) break; C.engager(S, q.i, S.me, 900, 1); }
  const x = E.roster(S, S.me).at(-1); assert.equal(C.places(S, S.me), C.MAX_EFFECTIF);
  assert.match(Co.repondre(S, 900, 0), /pleine/); assert.equal(p.t, -2);
  x.t = -1; assert.match(Co.repondre(S, 900, 0), /dans l’avion/); assert.equal(p.t, S.me); assert.equal(p.k.an, 1); assert.equal(p.s[0], 0);
  assert.equal(new Set(E.roster(S, S.me).map(q => q.n)).has(p.n), true); E.ouvrir(JSON.stringify(E.compacter(S)));
});
test('le capitaine qui part recommande sa relève', () => {
  const S = ligue(), c = S.P[S.capitaine]; c.age = 39; c.k = { ...c.k, an: 2 };
  E.replay(S); C.ouvrir(S); assert.equal(c.t, -2); Vs.assurer(S); Rt.ete(S);
  const m = lettre(S, 'cap'); assert.ok(m); Co.repondre(S, m.id, 1); assert.equal(S.capitaine, m.b);
});
test('un vieil entraîneur-chef finit par partir, et le marché reçoit un nouveau nom', () => {
  const S = ligue(), i = S.bancs[5]; S.yr = 34; const n = K.libres(S).length; Rt.chefs(S);
  assert.ok(S.chefsPartis.length > 0); assert.ok(S.chefsPartis.includes(i)); assert.ok(!K.libres(S).includes(i)); assert.ok(S.bancX.length > 0); assert.ok(S.bancs.every(b => K.par(S, b)?.nom)); assert.ok(K.libres(S).length >= 1, `${n}`);
  const k = S.bancX[0]; assert.ok(K.cote(k) >= 50 && K.cote(k) <= 100);
});
test('au printemps, il te dit ce qu’il a décidé, et il tient parole', () => {
  let oui = 0, non = 0;
  for (let y = 0; y < 14; y++) {
    const S = ligue(), p = veteran(S); seul(S, p); S.ts = y * 6151; p.k.an = 3; const m = attendre(S, 34, 'mot'); if (!m) continue; Co.repondre(S, m.id, 1);
    S.r = 73; S.d += 40; delete S.vie; Rt.jour(S); assert.ok(p.rt.dec || p.rt.ann); p.rt.dec ? oui++ : non++; const reste = !!p.rt.dec;
    E.replay(S); C.ouvrir(S); assert.equal(p.t === -2, !reste);
  }
  assert.ok(oui && non, `${oui}/${non}`);
});
test('sans réponse, la médecin tranche', () => {
  const S = ligue(), p = veteran(S, 38); p.inj = 200; p.iw = 'genou'; assert.match(Rt.echu(S, { retr: 'bless', joueur: p.i }), /blessés/); assert.ok(p.rt.hors);
});
