const { test } = require('node:test'), assert = require('node:assert');
const g = '../src/', E = require(g + 'engine.js'), T = require(g + 'trade.js'), C = require(g + 'contracts.js'), F = require(g + 'farm.js'), D = require(g + 'draft.js'), V = require(g + 'room.js'), K = require(g + 'carriere.js'), X = require(g + 'finances.js'), A = require(g + 'ambiance.js');
const neuve = me => { const S = F.assurer(C.assurer(E.newLeague(me))); D.assurer(S); V.assurer(S); F.completer(S); S.fans = 55; return S; };
const propre = x => { const t = JSON.stringify(x); assert.ok(!/undefined|NaN|null null|\[object/.test(t), t.slice(0, 500)); };
/* Une saison vite passée : seuls mes matchs comptent, avec la part de victoires voulue. Les séries : n matchs à domicile */
const saison = (S, part, series = 0) => {
  let v = 0, n = 0;
  for (let r = 0; r < S.sched.length; r++) {
    const m = (S.sched[r] || []).map(z => ({ h: z.h ?? z[0], a: z.a ?? z[1] })).find(z => z.h === S.me || z.a === S.me); S.r = r + 1; S.d = E.jourDe(r) + 1;
    if (!m) { X.jour(S, [], 'season', S.d - 1); continue; }
    n++; const gagne = v < part * n; if (gagne) v++; m.s = (m.h === S.me) === gagne ? [3, 1] : [1, 3]; S.fans = Math.max(0, Math.min(100, S.fans + (gagne ? 1 : -1)));
    X.jour(S, [m], 'season', S.d - 1);
  }
  // Un classement qui dit la même chose que les séries demandées
  S.res = S.sched.map(j => j.map(z => { const h = z.h ?? z[0], x = z.a ?? z[1], fort = h === S.me ? !!series : x === S.me ? !series : h < x; return { h, a: x, s: fort ? [3, 1] : [1, 3], go: [], pn: [] }; }));
  S.ph = 'playoffs'; S.po = series ? [[{ a: S.me, b: (S.me + 1) % 32, g: [], w: [0, 0] }]] : [[]];
  for (let i = 0; i < series; i++) X.jour(S, [{ h: S.me, a: (S.me + 1) % 32, s: [3, 2] }], 'playoffs', S.d);
  S.ph = 'done'; X.jour(S, [], 'playoffs', S.d); return S.fin.hist[0];
};
const suivante = S => { S.yr++; S.r = 0; S.d = 0; S.po = null; S.res = []; S.ph = 'season'; X.assurer(S); };
// Les salaires suivent le plafond, comme dans une vraie partie
const hausse = S => { const x = C.plafond(S.yr + 1, S) / C.plafond(S.yr, S); for (const p of S.P) if (p.t === S.me && p.k?.sal) p.k.sal = Math.round(p.k.sal * x); };

test('désactivé : rien ne bouge, et la foule attendue reste celle d’avant', () => {
  const S = neuve(4), a = JSON.stringify(S.fin); X.assurer(S); X.jour(S, [], 'season'); assert.equal(JSON.stringify(S.fin), a); assert.equal(X.actif(S), false);
  assert.equal(X.attendus(S, { h: 4, a: 5 }), null); assert.equal(X.soigner(S, 4, 40), 40); assert.equal(X.depasse(S), 0); assert.equal(X.pousser(S, S.P[0], () => 0), false);
});
test('l’assistance suit l’humeur, le prix, le rival et le jour, sans jamais dépasser l’aréna', () => {
  const S = neuve(12); X.choisir(S, 2); S.fin.hum = 50; const p = o => X.part(S, { neutre: true, ...o }), base = p();
  S.fin.hum = 20; assert.ok(p() < base - .05); S.fin.hum = 80; assert.ok(p() > base + .05); S.fin.hum = 50;
  assert.ok(p({ prix: S.fin.prix + 20 }) < base); assert.ok(p({ prix: S.fin.prix - 20 }) > base);
  const [riv] = X.rivaux(S), pred = S.pred; S.pred = []; const autre = S.teams.find(t => t.id !== S.me && !X.rivaux(S).includes(t.id)).id; assert.ok(X.part(S, { adv: riv, d: 8 }) > X.part(S, { adv: autre, d: 8 })); S.pred = pred;
  S.fin.star = { k: -1, n: 0 }; assert.ok(p() < base); S.fin.star.n = 14; assert.equal(p(), base); S.fin.star = null;
  for (const hum of [0, 50, 100]) for (const suite of [-9, 9]) for (let d = 0; d < 7; d++) { S.fin.hum = hum; S.fin.suite = suite; const x = X.part(S, { adv: riv, d, ser: suite > 0, premier: true }); assert.ok(x >= .45 && x <= 1); }
  // Un gros marché souffre moins d'une mauvaise année
  const chute = me => { const Z = neuve(me); X.choisir(Z, 2); const a = X.part(Z, { neutre: true }); Z.fin.hum = 15; return a - X.part(Z, { neutre: true }); }; assert.ok(chute(1) < chute(5));
});
test('la foule varie d’un match à l’autre, et l’avant-match annonce la même tendance', () => {
  const S = neuve(12); X.choisir(S, 2); saison(S, .5); const l = S.fin.gens.map(x => x[2]), p = S.teams[12].places;
  assert.ok(l.length >= 39 && l.length <= 42); assert.ok(new Set(l).size > 20); assert.ok(Math.max(...l) <= p && Math.max(...l) - Math.min(...l) > p * .08);
  const Z = neuve(12); X.choisir(Z, 2); const g = { h: 12, a: X.rivaux(Z)[0] }; assert.equal(X.attendus(Z, g), Math.round(p * X.part(Z, { adv: g.a, premier: true }) / 10) * 10); assert.equal(X.attendus(Z, { h: 3, a: 12 }), null);
});
test('gagner rapporte, perdre coûte, et le budget de l’an prochain suit', () => {
  for (const me of [1, 5, 12]) {
    const bon = neuve(me), mal = neuve(me); for (const S of [bon, mal]) { X.choisir(S, 2); X.signer(S, 0); }
    const p0 = X.prevoir(bon).solde; assert.ok(p0 > -8000 && p0 < 12000, `départ ${me} : ${p0}`);
    const a = saison(bon, .68, 9), b = saison(mal, .28); propre(a); propre(b);
    assert.ok(a.solde > b.solde + 8000, `${a.solde} ${b.solde}`); assert.ok(a.suivant - a.budget >= b.suivant - b.budget); assert.ok(a.suivant > a.budget); assert.ok(a.ok); assert.ok(b.solde > -20000); assert.ok(a.conf > 0);
    assert.equal(bon.art.filter(x => x.genre === 'Finances du club' && /profit|perte|argent/i.test(x.titre)).length, 1);
    const plaf = C.plafond(bon.yr, bon); for (const x of [a, b]) assert.ok(x.suivant <= plaf && x.suivant >= C.plancher(bon.yr, bon));
  }
});
test('dépasser la limite coupe le budget et bloque l’investissement de l’année d’après', () => {
  const S = neuve(12); X.choisir(S, 2); X.signer(S, 0); assert.ok(X.batir(S, 'loges')); assert.equal(X.batir(S, 'centre'), false);
  S.fin.tele -= 25000; const c = S.confiance, b = saison(S, .3); assert.equal(b.ok, false); assert.ok(b.suivant < b.budget); assert.ok(S.confiance < c); assert.equal(b.conf < 0, true);
  suivante(S); assert.equal(S.fin.an, 2); assert.equal(S.fin.droit, false); assert.equal(X.batir(S, 'centre'), false); assert.equal(S.fin.loges, 1); assert.equal(S.fin.com.an, 2); assert.ok(!S.fin.off); assert.equal(S.fin.hist.length, 1);
});
test('le prix : libre avant le premier match, puis une seule fois', () => {
  const S = neuve(12); X.choisir(S, 2); const p = S.fin.prix; X.fixerPrix(S, 'h'); X.fixerPrix(S, 'h'); assert.equal(S.fin.prix, p + 10); X.fixerPrix(S, 'g'); assert.equal(S.fin.prix, p);
  const o = X.options(S); assert.ok(o[0].gens > o[1].gens && o[1].gens > o[2].gens); assert.equal(o[1].delta, 0); assert.ok(o[1].choisi);
  S.r = 40; assert.ok(X.fixerPrix(S, 'b')); assert.equal(S.fin.prix, p - 10); assert.equal(X.prixOuvert(S), false); assert.equal(X.fixerPrix(S, 'h'), null);
});
test('le commanditaire : deux offres de sortes différentes, l’adjoint signe la plus sûre, chaque boni se gagne', () => {
  const sortes = new Set(), noms = new Set();
  for (let me = 0; me < 32; me += 2) { const S = neuve(me); X.choisir(S, 2); const [a, b] = S.fin.off; assert.equal(S.fin.off.length, 2); assert.ok(a.t !== b.t && a.n !== b.n && a.m >= b.m); sortes.add(a.t).add(b.t); noms.add(a.n).add(b.n); propre(S.fin.off.map(X.clause)); }
  assert.equal(sortes.size, 4); assert.ok(noms.size >= 12);
  const avec = (com, part, series) => { const S = neuve(12); X.choisir(S, 2); S.fin.com = { n: 'Test', m: 5000, an: 2, ...com }; delete S.fin.off; saison(S, part, series); return X.prevoir(S).rev.com - S.fin.tele - 5000; };
  assert.equal(avec({ t: 'series', x: 4000 }, .6, 4), 4000); assert.equal(avec({ t: 'series', x: 4000 }, .4, 0), 0); assert.ok(avec({ t: 'vic', x: 800 }, .7, 0) > avec({ t: 'vic', x: 800 }, .3, 0) + 1500);
  assert.equal(avec({ t: 'foule', x: 2500, c: 100 }, .5, 0), 2500); assert.equal(avec({ t: 'foule', x: 2500, c: 99999 }, .5, 0), 0);
  const Z = neuve(12); X.choisir(Z, 2); const [sure] = Z.fin.off; saison(Z, .5); assert.equal(Z.fin.com.n, sure.n); assert.ok(Z.art.some(a => /s’associe/.test(a.titre)));
});
test('les modes : simple et complet attendent la prochaine saison, désactivé agit tout de suite', () => {
  const S = neuve(12); S.r = 20; assert.deepEqual(X.choisir(S, 2), { ok: true, tout: false }); assert.equal(X.actif(S), false); suivante(S); assert.equal(X.mode(S), 2); assert.ok(!S.fveut);
  X.choisir(S, 1); assert.equal(X.mode(S), 1); assert.ok(S.fin.com, 'l’adjoint signe'); S.r = 5; X.choisir(S, 2); assert.equal(X.mode(S), 1); assert.equal(S.fveut, 2); X.choisir(S, 0); assert.equal(X.actif(S), false); assert.ok(!S.fveut);
  const L = neuve(12); L.ligue = {}; assert.equal(X.choisir(L, 2), null);
});
test('masse au-dessus du budget : permis, mais la confiance baisse', () => {
  const S = neuve(12); X.choisir(S, 2); S.fin.budget = C.masse(S, 12) - 6000; const c = S.confiance; for (const r of [10, 20, 30]) { S.r = r; X.jour(S, [], 'season'); X.jour(S, [], 'season'); }
  assert.equal(Math.round(c - S.confiance), 9); assert.equal(S.art.filter(a => /masse salariale/.test(a.titre)).length, 1);
});
test('une vedette échangée fait baisser les ventes, puis l’effet s’efface', () => {
  const S = neuve(12); X.choisir(S, 2); const p = E.roster(S, 12).sort((a, b) => E.ovr(b) - E.ovr(a))[0]; p.a = p.a.map(() => 20); X.jour(S, [], 'season'); assert.ok(!S.fin.star?.i); p.t = 3; X.jour(S, [], 'season'); assert.equal(S.fin.star.k, -1); assert.equal(S.fin.star.i, p.i);
  const b = saison(S, .5); assert.ok(b.compte.some(([n, v]) => /vedette partie/.test(n) && v < 0));
});
test('investissements : la clinique raccourcit, le centre pousse les jeunes, deux niveaux au plus', () => {
  const S = neuve(12); X.choisir(S, 2); assert.equal(X.soigner(S, 12, 50), 50); X.batir(S, 'clinique'); assert.equal(X.soigner(S, 12, 50), 43); assert.equal(X.soigner(S, 3, 50), 50); assert.equal(X.soigner(S, 12, 5), 5);
  S.fin.invN = 0; X.batir(S, 'clinique'); assert.equal(X.soigner(S, 12, 50), 35); S.fin.invN = 0; assert.equal(X.batir(S, 'clinique'), false); X.batir(S, 'centre');
  const j = E.roster(S, 12)[0]; Object.assign(j, { age: 20, pot: 99, a: j.a.map(() => 10) }); const o = E.ovr(j); assert.ok(X.pousser(S, j, () => .01)); assert.ok(E.ovr(j) > o); j.age = 28; assert.equal(X.pousser(S, j, () => .01), false);
});
test('cinq saisons de suite : les comptes restent raisonnables et la sauvegarde reste petite', () => {
  const S = neuve(5); X.choisir(S, 1); for (let n = 0; n < 5; n++) { const b = saison(S, [.5, .35, .6, .45, .55][n], n % 2 ? 0 : 3); propre(b); assert.ok(Math.abs(b.solde) < 30000, `${b.yr} ${b.solde}`); hausse(S); suivante(S); }
  assert.equal(S.fin.hist.length, 5); assert.ok(JSON.stringify(S.fin).length < 6000); propre(X.prevoir(S));
});
test('une partie toute neuve, sans contrats : le mode attend, sans planter', () => {
  const S = E.newLeague(12); S.fveut = 2; assert.equal(X.assurer(S), false); assert.equal(S.fveut, 2); F.assurer(C.assurer(S)); assert.equal(X.assurer(S), true); assert.equal(X.mode(S), 2); assert.ok(!S.fveut);
});
test('chaque choix a un vrai contrepoids : le prix haut use les partisans, aucune offre ne domine l’autre', () => {
  const fin = k => { const S = neuve(12); X.choisir(S, 2); X.fixerPrix(S, k); saison(S, .5); return S; }, b = fin('b'), h = fin('h');
  assert.ok(h.fin.hist[0].solde > b.fin.hist[0].solde); assert.ok(b.fans > h.fans + 15, `${b.fans} ${h.fans}`);
  suivante(b); suivante(h); assert.ok(X.part(b, { neutre: true }) > X.part(h, { neutre: true }));
 
});
test('deux années de grosses pertes : le club est mis en vente, puis un acheteur change les règles', () => {
  const vus = new Set(), rate = S => { if (S.fin.off) X.signer(S, 0); S.fin.tele -= 40000; assert.equal(saison(S, .3).ok, false); suivante(S); };
  for (let me = 0; me < 32 && vus.size < 3; me += 5) {
    const S = neuve(me); X.choisir(S, 2); rate(S); assert.ok(!S.fin.vente); assert.match(X.attente(S), /je vends/);
    S.fin.tele += 40000; rate(S); assert.ok(S.fin.vente >= 25 && S.fin.vente < 50); assert.ok(S.art.some(a => a.titre === 'Le club est à vendre')); assert.equal(X.batir(S, 'loges'), false);
    S.confiance = 20; const bud = S.fin.budget; S.r = S.fin.vente; X.jour(S, [], 'season'); const k = S.fin.proprio.k, a = X.ACHETEURS[k]; vus.add(k); assert.ok(!S.fin.vente); assert.equal(S.confiance, a.conf);
    const x = X.rencontre(S); propre(x); propre(S.art); if (me % 2) { const lim = S.fin.limite; X.repondre(S, 'p'); assert.ok(k === 'prudence' ? S.fin.budget === bud : S.fin.budget > bud || S.fin.limite > lim); assert.equal(S.fin.promesse, 1); } else { S.r += 10; X.jour(S, [], 'season'); assert.equal(S.confiance, a.conf + 15); assert.equal(S.fin.coupe, a.moins); }
    assert.equal(X.rencontre(S), null); if (k === 'releve') assert.ok(X.batir(S, 'loges'));
    const prom = S.fin.promesse; S.fin.tele += 40000; rate(S); assert.equal(S.fin.hist[0].promis, prom ? -1 : undefined); assert.ok(!S.fin.vente, 'pas de deuxième vente tout de suite'); assert.equal(S.fin.limite, a.limite); assert.doesNotMatch(X.attente(S), /vends/);
  }
  assert.equal(vus.size, 3);
});
test('changer de club : les finances repartent à neuf, dans le même mode', () => {
  const S = neuve(12); X.choisir(S, 2); S.ph = 'done'; S.congedie = { clubs: [3], de: 12 }; assert.ok(K.accepter(S, 3)); assert.ok(!S.fin); assert.equal(S.fveut, 2); suivante(S); assert.equal(X.mode(S), 2); assert.equal(S.fin.hist.length, 0);
});
test('quelques vraies journées : le match à domicile garde son assistance', () => {
  const S = neuve(12); S.fveut = 2; for (let n = 0; n < 9; n++) T.jouer(S); assert.equal(X.mode(S), 2); assert.ok(S.fin.gens.length > 0);
  for (const [r, a, n] of S.fin.gens) assert.equal(S.res[r].find(b => b.h === 12 && b.a === a).ass, n); assert.ok(A.avantMatch(S) === null || A.avantMatch(S).gens > 0); propre(S.fin);
});
test('un gros profit paie un chantier de plus, et un chantier s’use après quatre saisons', () => {
  const S = neuve(12); X.choisir(S, 2); X.batir(S, 'loges'); assert.equal(X.reste(S), 0); S.fin.tele += 20000; const b = saison(S, .5); assert.equal(b.extra, 1); suivante(S); assert.equal(X.reste(S), 2);
  assert.ok(X.batir(S, 'centre')); assert.ok(X.batir(S, 'loges')); assert.equal(X.batir(S, 'clinique'), false); assert.equal(S.fin.loges, 1);
  for (let n = 0; n < 3; n++) { assert.equal(X.investir(S).find(x => x.k === 'loges').niv, 2); saison(S, .5); suivante(S); }
  assert.equal(S.fin.inv.loges.length, 1); assert.equal(X.investir(S).find(x => x.k === 'loges').encore, 1); saison(S, .5); suivante(S); assert.equal(S.fin.inv.loges.length, 0); assert.equal(S.fin.inv.centre.length, 0);
});
test('au plafond, la promesse à un acheteur ambitieux élargit la limite de pertes', () => {
  const S = neuve(1); X.choisir(S, 2); S.fin.budget = C.plafond(S.yr, S); S.fin.proprio = { k: 'ambition', yr: S.yr }; S.fin.renc = 0; const l = S.fin.limite; assert.match(X.rencontre(S).choix[0].bon, /pertes/); X.repondre(S, 'p'); assert.equal(S.fin.limite, l + 4000);
  S.confiance = 50; const b = saison(S, .7, 5); assert.equal(b.promis, 1);
});
