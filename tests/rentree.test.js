const { test } = require('node:test'), assert = require('node:assert');
const g = '../src/', E = require(g + 'engine.js'), T = require(g + 'trade.js'), C = require(g + 'contracts.js'), F = require(g + 'farm.js'), D = require(g + 'draft.js'), V = require(g + 'room.js'), K = require(g + 'carriere.js'), R = require(g + 'rentree.js');
const neuve = me => { const S = F.assurer(C.assurer(E.newLeague(me))); D.assurer(S); V.assurer(S); F.completer(S); return S; };
const propre = x => { const t = JSON.stringify(x); assert.ok(!/undefined|NaN|null null|\[object|\{[a-z]\}/.test(t), t.slice(0, 600)); };
const parler = (S, r) => { let x; for (const n of r) { propre(R.attend(S)); x = R.repondre(S, n); } return x; };
// Un classement voulu : mon club finit au rang demandé
const finir = (S, rang) => {
  const ordre = S.teams.map(t => t.id).filter(t => t !== S.me); ordre.splice(rang - 1, 0, S.me); const pos = new Map(ordre.map((t, i) => [t, i]));
  S.res = S.sched.map(j => j.map(m => ({ h: m.h ?? m[0], a: m.a ?? m[1], s: pos.get(m.h ?? m[0]) < pos.get(m.a ?? m[1]) ? [3, 1] : [1, 3], go: [], pn: [] }))); S.r = S.sched.length; S.ph = 'playoffs';
  return E.table(S).findIndex(x => x.t === S.me) + 1;
};
const forcer = (S, base) => { S.pred = [...S.pred.filter(t => t !== S.me)]; S.pred.splice([27, 14, 3][base], 0, S.me); delete S.rentree; delete S.depart; S.objAn = null; V.assurer(S); R.assurer(S); assert.equal(S.rentree.base, base); };

test('les quatre questions se posent dans toutes les situations, et rien ne manque dans les textes', () => {
  const S = neuve(4);
  for (const sit of Object.keys(R.ETE)) for (const niv of [0, 1, 2, 3]) for (const v of [0, 'tous']) {
    forcer(S, 1); Object.assign(S.rentree, { dern: { niv: 3, tenu: false } }); S.rentree.att.sit = sit; S.rentree.att.q[0] = 0; S.offres = [];
    const r = parler(S, [niv % 3, niv, (niv + 1) % 3, v]); propre(r); propre(R.suivi(S));
    assert.equal(S.obj.rang, R.NIVEAUX[niv].rang); assert.equal(S.obj.dit, 1); assert.equal(R.attend(S), null); assert.equal(r.lignes.some(x => x.i != null && x.d > 0), v !== 'tous');
  }
});
test('viser haut plaît aux partisans, viser bas déplaît au proprio, et l’indice le dit avant', () => {
  const S = neuve(4); forcer(S, 1); R.repondre(S, 1); const x = R.attend(S);
  assert.match(x.choix[3].effet.plus, /partisans/); assert.match(x.choix[0].effet.moins, /proprio/); assert.ok(x.choix[1].voulu); assert.equal(x.choix.filter(c => c.voulu).length, 1);
  assert.equal(R.repondre(S, 9), null); assert.equal(R.attend(S).no, 2);
});
test('la chaise vide : l’objectif du propriétaire, et un seul coup de téléphone fâché', () => {
  const S = neuve(4); forcer(S, 2); S.fans = 60; T.jouer(S); if (S.r === 0) T.jouer(S);
  assert.ok(S.rentree.absent); assert.equal(S.obj.rang, 8); assert.ok(!S.obj.dit); assert.ok(S.art.some(a => /chaise/.test(a.titre))); assert.equal(R.attend(S), null);
});
test('le verdict : une promesse ambitieuse tenue rapporte plus, manquée elle coûte plus, et de peu elle coûte moins', () => {
  const S = neuve(4); forcer(S, 0); const p = (niv, tenu, pres, ton = 1) => { S.rentree.niv = niv; S.rentree.ton = ton; delete S.depart; S.depart = { t: S.me, yr: S.yr, rang: 5 }; return R.peser(S, tenu, pres, false).c; };
  assert.ok(p(2, true) > p(1, true) && p(1, true) > p(0, true)); assert.ok(p(2, false) < p(1, false) && p(1, false) < p(0, false)); assert.ok(p(2, false, true) > p(2, false)); assert.ok(p(1, true, false, 0) > p(1, true) && p(1, false, false, 0) < p(1, false) && p(1, false, false, 2) > p(1, false));
  S.rentree.base = 2; assert.ok(p(0, true) < 6, 'viser trop bas ne rapporte presque rien');
});
test('au bout de la saison, le classement tranche une seule fois ; la Coupe attend les séries', () => {
  for (const [niv, rang, tenu] of [[2, 5, true], [2, 25, false], [0, 18, true], [0, 31, false]]) {
    const S = neuve(4); forcer(S, 1); parler(S, [0, niv, 1, 0]); const f = finir(S, rang), c = S.confiance; assert.ok(Math.abs(f - rang) <= 5, `${f} ${rang}`);
    assert.equal(R.finSaison(S), true); assert.equal(S.rentree.verdict.tenu, tenu, `${niv} ${f}`); assert.equal(S.confiance > c, tenu); assert.equal(R.finSaison(S), false); propre(S.art[0]);
  }
  const S = neuve(4); forcer(S, 1); parler(S, [0, 3, 0, 'tous']); finir(S, 2); assert.equal(R.finSaison(S), true); assert.ok(!S.rentree.verdict);
  const s = (a, b) => ({ a, b, w: [0, 0], g: [] }); S.po = [[s(4, 5)], [s(4, 6)], [s(4, 7)]]; R.finSeries(S); assert.ok(!S.rentree.verdict); S.po.push([s(8, 7)]); R.finSeries(S);
  assert.equal(S.rentree.verdict.tenu, false); assert.ok(S.rentree.verdict.pres);
  delete S.rentree.verdict; S.po[3] = [s(4, 9)]; R.finSeries(S); assert.ok(S.rentree.verdict.tenu);
});
test('la révision de mi-saison sert une fois, et baisser coûte', () => {
  const S = neuve(4); forcer(S, 1); parler(S, [1, 1, 1, 'tous']); finir(S, 10); S.ph = 'season'; S.r = 40; S.res.length = 40;
  assert.equal(R.revision(S).choix.length, 3); const c = S.confiance; assert.ok(R.reviser(S, 'b')); assert.equal(S.obj.rang, 27); assert.equal(S.obj.jour, 16); assert.ok(S.confiance < c); assert.equal(R.revision(S), null); assert.equal(R.reviser(S, 'h'), false);
});
test('une saison complète : la conférence, les rappels, le verdict, puis une nouvelle conférence qui s’en souvient', () => {
  const S = neuve(4); R.assurer(S); assert.equal(S.rentree.att.sit, 'arr'); parler(S, [0, 1, 1, 0]);
  for (let n = 0; S.ph !== 'done' && n < 400; n++) { T.jouer(S); S.congedie = null; }
  assert.ok(S.rentree.verdict); assert.ok(S.rentree.p20 && S.rentree.plim); propre(S.art.filter(a => a.genre === 'Conférence de presse'));
  const tenu = S.rentree.verdict.tenu; D.ouvrir(S); while (D.pas(S)); D.fermer(S); if (S.ph === 'intersaison') D.commencer?.(S); S.yr = Math.max(S.yr, 2); S.ph = 'season'; S.r = 0; S.objAn = null; V.assurer(S); R.assurer(S);
  assert.equal(S.rentree.dern.tenu, tenu); assert.ok(S.rentree.att.sit !== 'arr'); propre(R.attend(S));
});
test('arriver après une saison : le club choisi est à moi, sans rien de la saison jouée sans moi', () => {
  // Si le hasard met justement le club provisoire au dernier rang, on recommence avec une autre ligue
  let S; do {
    S = E.newLeague(null); E.diriger(S, S.pred[15]); C.assurer(S); F.assurer(S); D.assurer(S); F.completer(S); V.assurer(S);
    for (let n = 0; S.ph !== 'done' && n < 400; n++) { T.jouer(S); S.congedie = null; }
  } while (E.table(S).at(-1).t === S.me);
  const prov = S.me, t = E.table(S).at(-1).t, x = K.bilanClub(S, t); assert.equal(x.rang, 32); assert.equal(x.lot, 1); assert.equal(K.parcours(x), 'hors des séries'); assert.equal(K.parcours(K.bilanClub(S, S.champ)), 'champion de la ligue');
  K.arriver(S, t, 'Rimouski', 'Phares'); assert.equal(S.me, t); assert.notEqual(S.me, prov); assert.equal(S.teams[t].city, 'Rimouski'); assert.ok(!S.postes && !S.congedie); assert.equal(S.confiance, 60); assert.equal(S.hist[0].my, 32); assert.equal(S.depart.yr, S.yr + 1); assert.ok(/Rimouski/.test(S.art[0].titre) || S.art.some(a => /Rimouski a un nouveau/.test(a.titre))); propre(S.art);
  V.assurer(S); D.assurer(S); D.ouvrir(S); while (D.pas(S)); assert.ok(V.enReconstruction(S));
});
