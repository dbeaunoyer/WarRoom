const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');

const sum = (list, f) => list.reduce((s, x) => s + f(x), 0);
const playSeason = () => {
  const S = E.newLeague(0);
  for (let i = 0; i < 200 && S.ph !== 'done'; i++) E.finishDay(S);
  return S;
};

test('une saison complète mène à un champion', () => {
  const S = playSeason();
  assert.strictEqual(S.ph, 'done');
  assert.strictEqual(S.res.length, 84);
  assert.ok(S.teams[S.champ]);
  for (const t of E.table(S)) assert.strictEqual(t.gp, 84);
});

test('les sommaires concordent avec les statistiques', () => {
  const S = playSeason();
  // Le détail est gardé au complet pour les matchs de mon club
  const boxes = S.res.flat().filter(b => b.h === S.me || b.a === S.me), cote = b => b.h === S.me ? 0 : 1;
  const skaters = S.P.filter(p => p.p !== 'G' && p.t === S.me);
  assert.strictEqual(sum(boxes, b => b.go.filter(x => x[0] === cote(b)).length), sum(skaters, p => p.s[1]));
  assert.strictEqual(sum(boxes, b => sum(b.pn.filter(x => x[0] === cote(b) && !/^(trop de joueurs|avoir retardé la partie \(contestation\)|substitution illégale|avoir quitté le banc|abus du banc)|\(gardien\)$/.test(x[4])), x => x[5])), sum(skaters, p => p.s[4]));
  // Le dernier total affiché pour un joueur est son total de la saison.
  const goals = {}, assists = {};
  for (const b of boxes) {
    for (const g of b.go.filter(x => x[0] === cote(b)).sort((x, y) => x[1] - y[1] || x[2] - y[2])) {
      goals[g[3]] = Math.max(goals[g[3]] || 0, g[7]);
      [g[4], g[5]].filter(i => i >= 0).forEach((i, n) => { assists[i] = Math.max(assists[i] || 0, g[8 + n]); });
    }
  }
  for (const [i, n] of Object.entries(goals)) assert.strictEqual(n, S.P[i].s[1]);
  for (const [i, n] of Object.entries(assists)) assert.strictEqual(n, S.P[i].s[2]);
});

test('une nouvelle saison remet les statistiques à zéro', () => {
  const S = playSeason();
  E.replay(S);
  assert.strictEqual(S.ph, 'season');
  assert.strictEqual(S.hist.length, 1);
  assert.strictEqual(sum(S.P, p => sum(p.s, x => x)), 0);
});

test('blessures : durées lisibles, délais plausibles, séquelle temporaire au retour d’une rupture', () => {
  assert.strictEqual(E.duree(5), '5 jours');
  assert.strictEqual(E.duree(42), '6 semaines');
  assert.strictEqual(E.duree(360), '12 mois');
  assert.ok(E.BLESSURES.every(([, min, max, f]) => min <= max && max <= 380 && f > 0));
  const S = E.newLeague(0), p = E.roster(S, 0).find(x => x.p !== 'G');
  p.a[4] = 15; p.inj = 1; p.iw = 'rupture du tendon d’Achille';
  E.finishDay(S);
  assert.strictEqual(p.a[4], 12);
  for (let k = 0; k < 200 && p.seq; k++) p.seq.j -= 2, E.finishDay(S);
  assert.ok(!p.seq);
});

test('expulsions et suspensions : le suspendu ne joue pas et purge ses matchs', () => {
  const S = E.newLeague(0), vus = { exp: 0, sus: 0, maj: 0 };
  while (S.ph === 'season') {
    const attente = S.P.filter(p => p.sus > 0 && p.t >= 0).map(p => [p, p.sus]);
    const out = E.finishDay(S);
    for (const [p, n] of attente) if (out.some(b => b.h === p.t || b.a === p.t)) assert.ok((p.sus || 0) <= n);
    vus.sus += S.P.filter(p => p.sus > 0).length; vus.maj += (S.majeurs || []).length; S.majeurs = [];
  }
  assert.ok(vus.sus > 0 && vus.maj > 0);
});

test('événements de match : le banc est respecté, le pointage reste cohérent', () => {
  const vus = new Set();
  for (let k = 0; k < 120; k++) {
    const S = E.newLeague(k % 8), m = E.mk(S, E.myGame(S)), s = m.sd[m.sd[0].t === S.me ? 0 : 1], puni = s.L.F[0][0];
    s.bench.add(puni); m.run();
    assert.strictEqual(s.b[puni][14], 0, 'un joueur cloué au banc ne joue pas');
    m.sd.forEach((x, j) => { assert.strictEqual(x.sc, m.goals.filter(g => g[0] === j).length + (m.x === 'TB' && x.sc > m.sd[1 - j].sc ? 1 : 0)); });
    for (const e of m.log) for (const [n, re] of [['arret', /./], ['refus', /Révision vidéo/], ['tp', /Tir de pénalité/], ['dm', /double mineure/], ['retour', /de retour au jeu/]]) if (n === 'arret' ? e.ty === 'arret' : re.test(e.x)) vus.add(n);
  }
  assert.deepStrictEqual([...vus].sort(), ['arret', 'dm', 'refus', 'retour', 'tp']);
});

test('records et jalons annoncés pendant le match', () => {
  const S = E.newLeague(0);
  S.records = { matchButs: { v: 1 }, matchPts: { v: 1 } };
  S.P.forEach(p => { if (p.p !== 'G') p.serie = 6; });
  const m = E.mk(S, E.myGame(S)).run(), textes = m.log.filter(e => e.ty === 'record').map(e => e.x);
  assert.ok(textes.some(x => /séquence à 7 matchs/.test(x)));
  for (let k = 0; k < 30 && S.ph === 'season'; k++) E.finishDay(S);
  assert.ok(S.records.seriePts.v >= 5);
});

test('le club local envoie son trio défensif contre le premier trio adverse, et le banc adverse s’ajuste', () => {
  const S = E.newLeague(0);
  const g = E.today(S).find(x => x.h === S.me || x.a === S.me), m = E.mk(S, g), loc = m.sd[0];
  loc.T = { ...loc.T, conf: 'def' };
  const cible = m.defensif(loc, loc.L.F, [0, 1, 2]);
  let duels = 0, suivis = 0;
  for (let n = 0; n < 3000; n++) { m.ice(m.sd[1], 5, 5); if (m.sd[1].ln !== 0) continue; m.ice(loc, 5, 5); duels++; if (loc.ln === cible) suivis++; }
  assert.ok(suivis / duels > .65);
  const adv = m.sd.find(s => s.t !== S.me); adv.sc = 0; m.sd.find(s => s !== adv).sc = 3; m.per = 1; m.ajuster();
  assert.strictEqual(adv.T.fore, 'agr');
  assert.ok(E.arbitre(S, g.h)[1] > 0);
});

test('les voyages fatiguent, et les blessures cachées sont révélées après les séries', () => {
  const S = E.newLeague(0), id = ab => S.teams.findIndex(t => t.ab === ab);
  S.gap = 2; S.lieu = { [id('VAN')]: id('VAN') };
  const v = E.voyage(S, id('VAN'), id('BOS'));
  assert.ok(v.km > 3000 && v.fuseaux === 3 && v.facteur < .97);
  assert.strictEqual(E.voyage(S, id('BOS'), id('BOS')).facteur, 1);
  const p = E.roster(S, S.me)[0]; p.cache = 'un poignet fracturé';
  while (S.ph !== 'done') E.finishDay(S);
  assert.ok(!S.P.some(x => x.cache));
});

test('32 clubs : 84 matchs, moitié à domicile, et seize qualifiés selon les divisions', () => {
  const S = E.newLeague(0);
  const pj = Array(32).fill(0), dom = Array(32).fill(0), paires = {};
  for (const jour of S.sched) {
    assert.strictEqual(new Set(jour.flat()).size, 32);
    for (const [h, a] of jour) { pj[h]++; pj[a]++; dom[h]++; const k = Math.min(h, a) + '-' + Math.max(h, a); paires[k] = (paires[k] || 0) + 1; }
  }
  assert.ok(pj.every(n => n === 84) && dom.every(n => n === 42));
  for (const [k, n] of Object.entries(paires)) { const [a, b] = k.split('-').map(i => S.teams[i]); assert.strictEqual(n, a.div === b.div ? 4 : a.conf === b.conf ? 3 : 2, k); }
  for (let i = 0; i < 200 && S.ph === 'season'; i++) E.finishDay(S);
  assert.deepStrictEqual(S.po[0].length, 8);
  for (const c of [0, 1]) {
    const q = E.qualifies(S, c);
    assert.strictEqual(new Set(q.series.flat()).size, 8);
    assert.ok(q.series.flat().every(t => S.teams[t].conf === c));
  }
});

test('un geste salaud chauffe le match, appelle une réponse et laisse une rancune', () => {
  let chauds = 0, calmes = 0, n = 0, rancune = null;
  const combats = m => m.pens.filter(x => x[4] === 'bagarre').length / 2, rudes = m => combats(m) * 5 + m.pens.filter(x => ['rudesse', 'double échec', 'conduite antisportive'].includes(x[4])).length;
  const S = E.newLeague(0);
  const [g] = E.today(S), cle = [g.h, g.a].sort((a, b) => a - b).join('-');
  for (let i = 0; i < 1200; i++) {
    delete S.rancunes;
    const froid = E.mk(S, g).run(); calmes += rudes(froid);
    if (froid.sale) rancune = froid.sale;
    S.rancunes = { [cle]: { yr: S.yr, n: 2, mot: 'l’autre soir' } };
    const m = E.mk(S, g); assert.ok(m.log.some(x => /n’ont pas oublié/.test(x.x)));
    chauds += rudes(m.run()); n++;
  }
  assert.ok(chauds > calmes * 1.2, `robustesse ${chauds / n} contre ${calmes / n}`);
  assert.ok(rancune && rancune.n >= 1 && /geste de/.test(rancune.mot));
});

test('le réglage des blessures change leur fréquence', () => {
  const S = E.newLeague(0), [g] = E.today(S);
  const compte = niveau => {
    S.blessures = niveau; let n = 0;
    for (let i = 0; i < 500; i++) { const m = E.mk(S, g); const avant = m.blesser; m.blesser = function (k, j) { n++; return avant.call(this, k, j); }; m.run(); }
    return n;
  };
  const faible = compte(0), eleve = compte(2);
  assert.ok(eleve > faible * 1.6, `${faible} contre ${eleve}`);
});
