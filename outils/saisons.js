/* Joue plusieurs saisons de suite, sans interface, et mesure si la ligue reste réaliste.
   node --require ./tests/graine.js outils/saisons.js [saisons=10]   (GRAINE=n pour un autre monde) */
const E = require('../src/engine.js'), C = require('../src/contracts.js'), F = require('../src/farm.js'), T = require('../src/trade.js'), D = require('../src/draft.js'), B = require('../src/backstage.js');
const N = +process.argv[2] || 10, moy = a => a.reduce((x, y) => x + y, 0) / (a.length || 1), ecart = a => { const m = moy(a); return Math.sqrt(moy(a.map(x => (x - m) ** 2))); };
const S = F.assurer(C.assurer(E.newLeague((+process.env.GRAINE || 0) % 32)));
// Mon club est mené comme les autres, pour ne pas fausser la ligue
function gerer(S) {
  for (const p of E.roster(S, S.me).filter(p => p.k.an === 0)) { const d = Math.min(7, C.dureeVoulue(p)); if (!C.offrir(S, p.i, C.demande(S, p, d), d).ok) C.laisser(S, p.i); }
  C.completer(S, S.me);
  for (const p of E.roster(S, S.me).sort((a, b) => C.coup(b) - C.coup(a))) { if (C.espace(S, S.me) >= 0) break; C.racheter(S, p.i); C.completer(S, S.me); }
  for (const p of E.roster(S, S.me).sort((a, b) => E.ovr(a) - E.ovr(b))) { if (C.places(S, S.me) <= C.MAX_EFFECTIF) break; if (E.roster(S, S.me).filter(q => E.cat(q) === E.cat(p)).length > { F: 13, D: 7, G: 2 }[E.cat(p)]) C.racheter(S, p.i); }
}
function mesurer(S) {
  const m = S.res.flat(), tb = E.table(S), j = S.P.filter(p => p.t >= 0), pat = j.filter(p => p.p !== 'G'), gar = j.filter(p => p.p === 'G'), pts = p => p.s[1] + p.s[2];
  const top = pat.map(pts).sort((a, b) => b - a), buts = pat.map(p => p.s[1]).sort((a, b) => b - a), g = gar.reduce((x, p) => [x[0] + p.s[4], x[1] + p.s[5]], [0, 0]), pp = m.reduce((x, b) => b.pp ? [x[0] + b.pp[0][0] + b.pp[1][0], x[1] + b.pp[0][1] + b.pp[1][1]] : x, [0, 0]);
  const ages = c => { const l = pat.filter(p => p.s[0] >= 40).sort((a, b) => pts(b) - pts(a)).slice(0, c); return moy(l.map(p => p.age)); };
  const reg = gar.filter(p => p.s[0] >= 30).map(E.sv ? p => E.sv(p.s) : p => 1 - p.s[5] / p.s[4]).sort((a, b) => b - a);
  return { an: S.yr + 1, butsMatch: moy(m.map(b => (b.s[0] + b.s[1]) / 2)), tirs: g[0] / m.length / 2, arr: 1 - g[1] / g[0], arrTop: reg[0], pp: 100 * pp[0] / pp[1], ppMatch: pp[1] / m.length / 2, prol: 100 * m.filter(b => b.x).length / m.length,
    meneur: top[0], cent: top.filter(x => x >= 100).length, buteur: buts[0], b50: buts.filter(x => x >= 50).length, b30: buts.filter(x => x >= 30).length, ptsMax: tb[0].pts, ptsMin: Math.min(...tb.map(t => t.pts)), ptsEcart: ecart(tb.map(t => t.pts)),
    age: moy(j.map(p => p.age)), ageTop: ages(30), cote: moy(j.map(E.ovr)), c85: j.filter(p => E.ovr(p) >= 85).length, c90: j.filter(p => E.ovr(p) >= 90).length, masse: 100 * moy(S.teams.map(t => C.masse(S, t.id) / C.plafond(S.yr, S))), jeunes: j.filter(p => p.age <= 22).length, vieux: j.filter(p => p.age >= 35).length };
}
const lignes = [], champs = [], t0 = Date.now();
for (let an = 0; an < N; an++) {
  for (let i = 0; i < 400 && S.ph === 'season'; i++) T.jouer(S);
  const l = mesurer(S); l.tete = null; const rang = E.table(S).map(x => x.t);
  for (let i = 0; i < 200 && S.ph !== 'done'; i++) T.jouer(S);
  champs.push(S.champ); l.champRang = rang.indexOf(S.champ) + 1; delete l.tete; lignes.push(l);
  if (an === N - 1) break;
  D.ouvrir(S); D.finir(S); D.fermer(S); E.replay(S); C.ouvrir(S); B.intersaison(S); D.entreSaison(S); D.assurer(S); gerer(S);
  if (!C.commencer(S)) { console.error('Saison bloquée', C.obstacles(S)); process.exit(1); }
}
console.log(JSON.stringify({ lignes, champions: new Set(champs).size, sec: Math.round((Date.now() - t0) / 1000), matchs: S.sched.length }));
