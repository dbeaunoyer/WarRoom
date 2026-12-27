const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const F = require('../src/farm.js');
const V = require('../src/room.js');
const Co = require('../src/courrier.js');

test('les entrevues se renouvellent et nomment le bon joueur', () => {
  const S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S); V.assurer(S);
  const vus = [];
  for (let n = 0; n < 12; n++) { S.d += 30; Co.relever(S); const m = S.mail.find(m => m.entrevue != null && m.d === S.d); if (m) { vus.push(m.entrevue); assert.ok(!/\{joueur\}/.test(m.suj + m.corps.join(''))); assert.strictEqual(Co.choix(m).length, 3); } }
  assert.ok(vus.length >= 10 && new Set(vus).size === vus.length, vus.join());
});

test('une saison complète ne repose pas vite la même question de presse', () => {
  const S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S); V.assurer(S);
  const vus = [];
  for (let n = 0; n < 82; n++) { E.finishDay(S); V.apres(S, S.res[S.r - 1], 'season'); if (S.conf && V.question(S)) { assert.ok(!/\{joueur\}/.test(V.question(S).texte)); vus.push(S.conf.n); V.repondre(S, 0); } }
  assert.ok(new Set(vus.slice(0, 8)).size === Math.min(8, vus.length), vus.join());
});

test('joueurs et entraîneur écrivent sans se répéter, et la réponse touche le moral', () => {
  const S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S); V.assurer(S);
  for (let n = 0; n < 50; n++) { E.finishDay(S); Co.relever(S); }
  const j = S.mail.filter(m => m.role === 'Joueur' && m.options), b = S.mail.filter(m => m.role === 'Entraîneur-chef' && m.options);
  assert.ok(j.length >= 4 && j.length <= 10 && b.length >= 3 && b.length <= 8, `${j.length} ${b.length}`);
  assert.strictEqual(new Set(j.map(m => m.suj)).size, j.length);
  assert.ok(b.every(m => !/\{n\}/.test(m.suj + m.corps.join(''))));
  // Le dernier message peut déjà être expiré : le jeu refuse alors la réponse, et on le vérifie aussi
  const m = j[0], p = S.P[m.pour]; p.moral = 50; p.t = S.me;
  m.etat = 'expire'; assert.strictEqual(Co.repondre(S, m.id, 0), null); assert.strictEqual(p.moral, 50); m.etat = 'recu';
  assert.ok(Co.repondre(S, m.id, 0) && p.moral !== 50 && m.etat === 'repondu');
  assert.strictEqual(Co.repondre(S, m.id, 0), null);
});

test('la deuxième saison, les médias, l’entraîneur et les joueurs écrivent encore', () => {
  const S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S); V.assurer(S); Co.assurer(S);
  const saison = () => { const n = { presse: 0, coach: 0, joueur: 0 }; for (let d = 0; d < 165; d += 3) { S.d = d; S.r = d >> 1; const vus = new Set(S.mail.map(m => m.id)); Co.relever(S); for (const m of S.mail) if (!vus.has(m.id)) { if (m.entrevue != null) n.presse++; else if (m.role === 'Entraîneur-chef') n.coach++; else if (m.role === 'Joueur') n.joueur++; } } return n; };
  const un = saison(); S.yr++; S.d = 0; S.r = 0; const deux = saison();
  for (const [an, n] of [[1, un], [2, deux]]) assert.ok(n.presse >= 6 && n.coach >= 3 && n.joueur >= 3, `saison ${an} : ${JSON.stringify(n)}`);
});
