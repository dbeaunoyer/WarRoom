/* Fabriqué par outils/anglais.js à partir de src/plans.js : ne pas modifier ici. */
/* Deux lectures du jeu, sans rien changer à la partie : ce qu'il faut savoir du prochain adversaire,
   et qui prend la relève à chaque position. Aucun hasard, aucun accès à la page. */
const Plans = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const C = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
  const D = typeof Repechage !== 'undefined' ? Repechage : require('./draft.js');
  const F = typeof Ferme !== 'undefined' ? Ferme : require('./farm.js');
  const Po = typeof Potentiel !== 'undefined' ? Potentiel : require('./potentiel.js');
  const moy = l => l.reduce((a, b) => a + b, 0) / (l.length || 1);

  /* ---------- Le prochain adversaire ---------- */
  // Chaque angle : un nom, une valeur, l'explication, et l'écart avec un club moyen (positif : c'est une force)
  function angles(S, t) {
    const r = Eng.recents(S, t), l = [], n = r.n, note = k => { const v = Eng.teamOvr(S, t)[k], tous = S.teams.map(x => Eng.teamOvr(S, x.id)[k]), m = moy(tous); return [Math.round(v), (v - m) / Math.max(1, Math.sqrt(moy(tous.map(x => (x - m) ** 2))))]; };
    if (n >= 5) {
      if (r.an >= 12) l.push({ k: 'an', nom: 'Power play', v: `${Math.round(100 * r.anb / r.an)}%`, texte: `${((n,m)=>n+" "+(+n===1?m:m+"s"))(r.anb,'goal')} on ${r.an} chances in their last ${((n,m)=>n+" "+(+n===1?m:m+"s"))(n,'game')}.`, z: (r.anb / r.an - .2) / .07 });
      if (r.dn >= 12) l.push({ k: 'dn', nom: 'Penalty kill', v: `${Math.round(100 * r.dnb / r.dn)}%`, texte: `${((n,m)=>n+" "+(+n===1?m:m+"s"))(r.dnb,'goal')} allowed on ${r.dn} kills in their last ${((n,m)=>n+" "+(+n===1?m:m+"s"))(n,'game')}.`, z: (.2 - r.dnb / r.dn) / .07 });
      l.push({ k: 'bp', nom: 'Goals scored', v: (r.bp / n).toFixed(1), texte: `${((n,m)=>n+" "+(+n===1?m:m+"s"))(r.bp,'goal')} in their last ${((n,m)=>n+" "+(+n===1?m:m+"s"))(n,'game')}.`, z: (r.bp / n - 2.95) / .6 });
      l.push({ k: 'bc', nom: 'Goals allowed', v: (r.bc / n).toFixed(1), texte: `${((n,m)=>n+" "+(+n===1?m:m+"s"))(r.bc,'goal')} against in their last ${((n,m)=>n+" "+(+n===1?m:m+"s"))(n,'game')}.`, z: (2.95 - r.bc / n) / .6 });
    }
    // Le talent compte un peu moins que ce qui se passe sur la glace ; en début de saison, il n'y a que lui
    for (const [k, nom, texte] of [['f', 'Offense', 'The average rating of their four lines.'], ['d', 'Defense', 'The average rating of their three pairs.']]) { const [v, z] = note(k); l.push({ k, nom, v: String(v), texte, z: z * (n >= 5 ? .7 : 1) }); }
    return l.sort((a, b) => b.z - a.z);
  }
  function rapport(S) {
    const g = Eng.myGame(S); if (!g) return null;
    const adv = g.h === S.me ? g.a : g.h, l = angles(S, adv), L = S.teams[adv].L, trio = L.F[0].map(i => S.P[i]);
    const k = S.ph === 'playoffs' ? 'q' : 's', meneur = Eng.roster(S, adv).filter(p => p.p !== 'G' && !p.inj && Eng.pts(p[k])).sort((a, b) => Eng.pts(b[k]) - Eng.pts(a[k]))[0] || null;
    return { g, adv, chez: g.h === S.me, force: l[0], faible: l.at(-1), gardien: S.P[Eng.gardienPrevu(S, adv, S.ph === 'playoffs')], absents: Eng.roster(S, adv).filter(p => p.inj && Eng.ovr(p) >= 74).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)).slice(0, 3), trio, cote: Math.round(moy(trio.map(Eng.ovr))), meneur };
  }
  // Mon trio et ma paire contre leur premier trio : mon choix, ou celui de l'adjoint
  const duel = (S, t = S.me) => { const vs = S.teams[t].T.vs; return { f: vs ? vs[0] : Eng.defensif(S, S.teams[t].L.F), d: vs ? vs[1] : Eng.defensif(S, S.teams[t].L.D), moi: !!vs }; };
  function choisir(S, quoi, n) {
    const T = S.teams[S.me].T, x = duel(S);
    if (quoi === 'adjoint') { delete T.vs; return; }
    if (!(n >= 0 && n < (quoi === 'f' ? 4 : 3))) return;
    T.vs = quoi === 'f' ? [n, x.d] : [x.f, n];
  }

  /* ---------- La relève ---------- */
  const POSTES = [['C', 'Centers', 4], ['LW', 'Left wings', 4], ['RW', 'Right wings', 4], ['D', 'Defense', 6], ['G', 'Goalies', 2]];
  const PRET = 68; // la cote d'un joueur qui tient sa place dans la grande ligue
  const part = p => p.k.an <= 1 && !p.k.prol || p.age >= 36;
  function poste(S, c) {
    const n = POSTES.find(x => x[0] === c)[2], ordre = 'ABCDE', lettre = p => ordre.indexOf(Po.vu(S, p).lettre);
    const la = Eng.roster(S, S.me).filter(p => p.p === c).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)).slice(0, n);
    const jeunes = [...F.liste(S, S.me).filter(p => p.k.type !== 'AHL' && p.age <= 25), ...D.espoirs(S, S.me).filter(p => !p.refus)].filter(p => p.p === c);
    const prets = jeunes.filter(p => Eng.ovr(p) >= PRET && p.age >= 19).sort((a, b) => Eng.ovr(b) - Eng.ovr(a) || a.i - b.i);
    const tard = jeunes.filter(p => !prets.includes(p) && p.age <= 22 && lettre(p) <= 2).sort((a, b) => lettre(a) - lettre(b) || Eng.ovr(b) - Eng.ovr(a) || a.i - b.i);
    const file = [...prets.map(p => ({ p, pret: true })), ...tard.map(p => ({ p, pret: false }))];
    // Le plus prêt va d'abord où un joueur s'en va
    const rang = la.map((p, k) => k).sort((a, b) => part(la[b]) - part(la[a]) || a - b), r = Array(la.length).fill(null);
    rang.forEach((k, j) => { r[k] = file[j] || null; });
    const lignes = la.map((p, k) => ({ p, part: part(p), releve: r[k]?.p || null, pret: !!r[k]?.pret })), pris = new Set(r.filter(Boolean).map(x => x.p.i));
    const trous = lignes.filter(x => x.part && !x.releve).length, prete = lignes.filter(x => x.pret).length;
    return { c, lignes, trous, etat: trous ? 'trou' : prete * 2 >= lignes.length ? 'solide' : 'correct', autres: D.espoirs(S, S.me).filter(p => p.p === c && !pris.has(p.i)) };
  }
  return { POSTES, angles, rapport, duel, choisir, poste };
})();
if (typeof module !== 'undefined') module.exports = Plans;
