const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const D = require('../src/draft.js');
const V = require('../src/room.js');
const M = require('../src/courrier.js');

const partie = () => V.assurer(D.assurer(C.assurer(E.newLeague(0))));

test('la boîte reçoit les messages une seule fois', () => {
  const S = partie();
  S.offres = [{ id: 1, de: 4, veut: E.roster(S, S.me)[0].i, donne: E.roster(S, 4)[0].i, fin: S.d + 5 }];
  assert.strictEqual(M.relever(S), true);
  const n = S.mail.length;
  assert.ok(S.mail.some(m => m.de === M.nomDG(4) && m.offre === 1));
  assert.ok(S.mail.some(m => m.dos === 'proprio'));
  M.relever(S);
  assert.strictEqual(S.mail.length, n);
});

test('répondre à une entrevue change les partisans, et une demande expire', () => {
  const S = partie();
  const avance = n => { for (let k = 0; k < n; k++) { S.d++; M.relever(S); } };
  S.fans = 50; M.relever(S); avance(17); S.fans = 50;
  const m = S.mail.find(m => m.entrevue != null);
  assert.ok(m);
  // L'entrevue est tirée au hasard et certaines réponses ne bougent pas les partisans : on les essaie toutes
  assert.ok([0, 1, 2].some(c => { const X = JSON.parse(JSON.stringify(S)); M.repondre(X, m.id, c); return X.fans !== 50; }));
  assert.ok(M.repondre(S, m.id, 0));
  assert.strictEqual(m.etat, 'repondu');
  assert.strictEqual(M.repondre(S, m.id, 1), null);
  avance(17);
  const autre = S.mail.find(x => x.entrevue != null && x.etat === 'recu');
  S.d += 6; M.relever(S);
  assert.strictEqual(autre.etat, 'expire');
});

test('répondre à un agent sans négocier touche le moral du joueur, une seule fois', () => {
  const S = partie(), p = E.roster(S, S.me)[0];
  M.relever(S);
  S.mail.push({ id: 9999, nego: true, joueur: p.i, etat: 'recu' });
  p.moral = 70;
  assert.ok(M.prolongation(S, 9999, 'non'));
  assert.strictEqual(p.moral, 58);
  assert.strictEqual(M.prolongation(S, 9999, 'tard'), null);
});

test('une offre envoyée répond à l’agent : le courriel ne réclame plus rien', () => {
  const N = require('../src/negotiation.js'), K = require('../src/contracts.js'), F = require('../src/farm.js');
  const S = F.assurer(K.assurer(E.newLeague(0))); V.assurer(S); M.assurer?.(S); S.mail ||= []; S.ph = 'season';
  const p = E.roster(S, S.me).find(x => x.p !== 'G'); p.k = { sal: 3000, an: 1, type: 'STD', cl: null, ret: [] }; p.age = 25;
  const m = { id: 9999, nego: true, joueur: p.i, etat: 'recu' }; S.mail.push(m);
  assert.ok(M.attend(S, m));
  const r = N.envoyer(S, p.i); assert.ok(r.ok && r.differe, JSON.stringify(r));
  assert.ok(!M.attend(S, m), 'même une vieille partie, sans la marque, ne garde pas la pastille');
  M.offreFaite(S, p.i, N.dossier(S, p.i).msgs);
  assert.strictEqual(m.etat, 'repondu'); assert.match(m.reponse, /M\$/);
  assert.strictEqual(M.prolongation(S, 9999, 'non'), null, 'plus moyen de dire non avec une offre en cours');
});
