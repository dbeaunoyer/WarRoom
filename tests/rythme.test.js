const test = require('node:test'), assert = require('node:assert');
const g = '../src/', E = require(g + 'engine.js'), C = require(g + 'contracts.js'), F = require(g + 'farm.js'), M = require(g + 'courrier.js');
const partie = () => { const S = F.assurer(C.assurer(E.newLeague(3))); S.d = 40; S.mail = []; S.courrier = { vu: {}, n: 0, entrevue: 40, tuyau: 40, joueur9: 40, coach9: 40, agent: 40 }; return S; };
const info = suj => ({ dos: 'direction', de: 'X', role: 'Y', suj, corps: ['Z'] });

test('ce qui peut attendre passe au lendemain quand la journée est pleine, dans l’ordre et sans se perdre', () => {
  const S = partie(); for (let k = 0; k < 3; k++) M.poste(S, `urgent:${k}`, info('u' + k));
  for (let k = 0; k < 5; k++) assert.equal(M.poste(S, `pers:1:${k}`, info('p' + k)), null);
  assert.equal(M.poste(S, 'pers:1:0', info('p0')), null, 'jamais deux fois'); assert.equal(S.courrier.file.length, 5);
  assert.ok(M.poste(S, 'urgent:9', info('u9')), 'l’urgent n’attend jamais');
  for (let j = 0; j < 9; j++) { S.d++; M.relever(S); }
  const l = S.mail.filter(m => /^p\d$/.test(m.suj)).reverse().map(m => m.suj); assert.deepEqual(l, ['p0', 'p1', 'p2', 'p3', 'p4']); assert.equal(S.courrier.file, undefined);
  const jours = {}; for (const m of S.mail) jours[m.d] = (jours[m.d] || 0) + 1; assert.ok(jours[41] >= 1);
});
test('hors saison, rien n’attend', () => { const S = partie(); S.ph = 'done'; for (let k = 0; k < 6; k++) assert.ok(M.poste(S, `pers:1:${k}`, info('p' + k))); });
test('la relance et le retrait restent dans la conversation de l’offre', () => {
  const S = partie(); M.poste(S, 'offre:1:7', { ...info('Offre'), offre: 7, termes: {} }); M.poste(S, 'x:1', info('Autre')); S.mail[1].lu = true;
  S.d++; const m = M.suivre(S, 7, 'Offre retirée', 'Trop tard.'); assert.equal(S.mail[0], m); assert.equal(m.lu, false); assert.equal(m.corps.at(-1), '« Trop tard. »'); assert.equal(S.mail.length, 2); assert.equal(M.suivre(S, 99, 'a', 'b'), null);
});
