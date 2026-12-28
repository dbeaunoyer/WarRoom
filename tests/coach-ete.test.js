const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), Co = require('../src/coachs.js'), D = require('../src/draft.js');
const jouee = () => { const S = Co.assurer(E.newLeague(3)); for (let i = 0; i < 30; i++) E.finishDay(S); return S; };

test('un entraîneur embauché l’été part de zéro, et l’ancien ne compte pas sa saison deux fois', () => {
  const S = jouee(), vieux = S.bancs[S.me], total = x => x.w + x.l + x.o;
  const joues = total(Co.fiche(S, vieux).saison); assert.ok(joues > 0);
  Co.intersaison(S); S.ph = 'intersaison';
  assert.equal(total(Co.fiche(S, vieux).carriere), joues);
  const neuf = Co.libres(S)[0]; assert.ok(Co.remplacer(S, neuf).ok);
  assert.equal(total(Co.fiche(S, vieux).carriere), joues, 'la saison finie ne compte qu’une fois');
  assert.deepEqual(S.debCoach[S.me], { w: 0, l: 0, o: 0 });
});

test('une partie déjà touchée se répare : jamais de victoires négatives', () => {
  const S = jouee(); S.debCoach = { [S.me]: { w: 60, l: 60, o: 9 } }; Co.assurer(S);
  const f = Co.fiche(S, S.bancs[S.me]).saison; assert.ok(f.w >= 0 && f.l >= 0 && f.o >= 0 && f.w + f.l + f.o > 0);
});

test('la relève compte un défenseur pour deux attaquants', () => {
  const S = D.assurer(require('../src/contracts.js').assurer(E.newLeague(5))), n = { F: 0, D: 0, G: 0 };
  for (let g = 0; g < 8; g++) { const X = D.assurer(require('../src/contracts.js').assurer(E.newLeague(g))); X.classe.forEach(i => n[E.cat(X.P[i])]++); }
  assert.ok(n.D / n.F > .4 && n.D / n.F < .62, `${n.D} défenseurs pour ${n.F} attaquants`); assert.ok(S.classe.length > 0);
});
