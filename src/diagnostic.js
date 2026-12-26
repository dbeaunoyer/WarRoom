/* L'adjoint cherche pourquoi le club perd. Il lit ce qui s'est vraiment passé pendant les derniers matchs
   (chances et tirs avec chaque trio sur la glace, unités spéciales, gardien, 3e période, fatigue, blessures),
   chiffre ce que chaque problème a coûté en buts, et propose des gestes concrets. Rien n'est tiré au hasard. Aucun accès à la page. */
const Diagnostic = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const GARDE = 10, FENETRE = 6, MINIMUM = 5, SILENCE = 5;
  const ord = (n, f) => n === 1 ? (f ? '1re' : '1er') : n + 'e', un = x => Math.round(x), pl = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`;
  const virgule = x => x.toFixed(1).replace('.', ',').replace(',0', '');

  // Après un match : la trace que l'adjoint relira, gardée sur dix matchs
  function noter(S, m, k) {
    const s = m.sd[k], o = m.sd[1 - k], b = m.box(), r = x => Math.round(x * 100) / 100, j = {}, per = [[0, 0], [0, 0], [0, 0]];
    for (const i in s.b) { const v = s.av[i]; if (S.P[i].p !== 'G' && v) j[i] = [v[0], v[1], r(v[2]), r(v[3]), s.b[i][3], un(s.b[i][14] / 60)]; }
    for (const g of m.goals) if (g[1] <= 3) per[g[1] - 1][g[0] === k ? 0 : 1]++;
    const x = { yr: S.yr, po: m.po ? 1 : 0, s: [b.s[k], b.s[1 - k]], t: [s.sog, o.sog].map(z => z.reduce((a, c) => a + c, 0)), pp: [...(b.pp?.[k] || [0, 0]), ...(b.pp?.[1 - k] || [0, 0])], per, j, g: s.g, xc: r(s.av[s.g]?.[0] || 0), gt: s.av[s.g]?.[1] || 0, gb: s.b[s.g]?.[5] || 0, F: s.L.F.map(l => [...l]), D: s.L.D.map(l => [...l]) };
    const l = S.teams[s.t].releve ||= []; l.push(x); if (l.length > GARDE) l.shift();
  }
  const matchs = S => (S.teams[S.me].releve || []).filter(x => x.yr === S.yr && x.po === (S.ph === 'playoffs' ? 1 : 0)).slice(-FENETRE);
  const somme = (l, f) => l.reduce((a, x) => a + f(x), 0);
  const dispo = p => !p.inj && !p.sus && !p.conge;

  // Ce qu'un trio ou une paire a donné ensemble : tirs, chances et buts, avec lui sur la glace
  function unite(S, l, ids, cle) {
    const ens = l.filter(x => x[cle].some(u => ids.every(i => u.includes(i))) && ids.every(i => x.j[i]?.[5] >= 4));
    const t = n => somme(ens, x => somme(ids, i => x.j[i][n]) / ids.length);
    return { n: ens.length, tp: t(0), tc: t(1), xp: t(2), xc: t(3), pm: t(4) };
  }
  // Le meilleur échange de place : un joueur de la même position, ailleurs dans la formation ou laissé de côté
  function releve(S, l, ids, cle) {
    const L = S.teams[S.me].L, bilan = i => { const g = l.filter(x => x.j[i]?.[5] >= 4); return g.length ? somme(g, x => x.j[i][2] - x.j[i][3]) / g.length : 0; };
    const faible = ids.map(i => S.P[i]).filter(p => p).sort((a, b) => Eng.ovr(a) + bilan(a.i) * 6 - Eng.ovr(b) - bilan(b.i) * 6)[0];
    if (!faible) return null;
    const rang = i => L[cle].findIndex(u => u.includes(i)), ici = rang(faible.i);
    const c = Eng.roster(S, S.me).filter(p => p.p === faible.p && !ids.includes(p.i) && dispo(p) && (rang(p.i) < 0 || rang(p.i) > ici) && Eng.ovr(p) >= Eng.ovr(faible) - 3)
      .map(p => ({ p, v: Eng.ovr(p) - Eng.ovr(faible) + (bilan(p.i) - bilan(faible.i)) * 6 })).filter(x => x.v > 0).sort((a, b) => b.v - a.v)[0];
    return c ? { sort: faible, entre: c.p, dehors: rang(c.p.i) < 0 } : null;
  }
  const mieux = (S, k) => { const T = S.teams[S.me].T; return Object.keys(Eng.TAC[k].o).filter(v => v !== T[k]).sort((a, b) => Eng.tacFit(S, S.me, k, b) - Eng.tacFit(S, S.me, k, a))[0]; };
  const tac = (S, k, v, effet) => ({ act: `diagtac:${k}:${v}`, b: `${Eng.TAC[k].n} : ${Eng.TAC[k].o[v][0]}`.replace(/'/g, '’'), effet });

  // Après la date limite, aucun échange : il reste les joueurs sans contrat
  const renfort = S => S.ph === 'playoffs' ? null : (typeof Trade !== 'undefined' ? Trade : require('./trade.js')).ouvert(S) ? { act: 'tab:contacts', b: 'Chercher du renfort', effet: 'Le téléphone est ouvert.' } : { act: 'voir:lib', b: 'Voir les agents libres', effet: 'La date limite est passée : plus d’échange avant l’été.' };

  function causes(S, l) {
    const t = S.teams[S.me], T = t.T, n = l.length, out = [], dire = (cle, cout, titre, texte, sol) => { if (cout >= 1.5) out.push({ cle, cout, titre, texte, sol: sol.filter(Boolean).slice(0, 2) }); };
    // Un trio ou une paire qui se fait dominer
    for (const [cle, mot, f] of [['F', 'trio', 0], ['D', 'paire', 1]]) t.L[cle].forEach((ids, k) => {
      const u = unite(S, l, ids, cle), part = u.tp / Math.max(1, u.tp + u.tc);
      if (u.n < 3 || part > .47) return;
      const r = releve(S, l, ids, cle), l3 = ids.map(i => S.P[i].l), noms = `${l3.slice(0, -1).join(', ')} et ${l3.at(-1)}`;
      dire(cle + k, u.xc - u.xp, `${f ? 'Ta' : 'Ton'} ${ord(k + 1, f)} ${mot} se fait dominer`, `Avec ${noms} sur la glace, tu n’as que ${un(part * 100)} % des tirs${u.pm <= -1 ? ` et tu accordes ${pl(un(-u.pm), 'but')} de plus que tu en marques` : ''}, en ${u.n} matchs.`, [
        r && { act: `diagplace:${r.sort.i}:${r.entre.i}`, b: `${r.entre.l} à la place de ${r.sort.l}`, effet: r.dehors ? `${r.sort.l} sort de la formation.` : `${r.sort.l} descend et joue contre moins fort.` },
        f ? { act: 'voir:trios', b: 'Revoir tes paires', effet: 'Un partenaire plus défensif peut suffire.' } : k >= 2 && T.use !== 'top' ? tac(S, 'use', 'top', 'Moins de minutes pour ce trio, plus pour tes meilleurs.') : k < 2 && T.use !== 'roll' ? tac(S, 'use', 'roll', 'Les minutes difficiles sont partagées.') : null]);
    });
    // Les unités spéciales, comparées à ce que donne une unité ordinaire
    const pp = i => somme(l, x => x.pp[i]), [anb, an, dnb, dn] = [0, 1, 2, 3].map(pp);
    if (an >= 14 && anb / an < .14) dire('pp', .205 * an - anb, 'Ton avantage numérique ne marque pas', `${anb} but${anb > 1 ? 's' : ''} en ${an} occasions. Une unité ordinaire en aurait ${un(.205 * an)}.`, [tac(S, 'pp', mieux(S, 'pp'), 'Le dessin qui convient le mieux à tes joueurs, à part l’actuel.'), { act: 'voir:trios', b: 'Revoir les unités', effet: 'Tes meilleurs tireurs sont-ils sur la première ?' }]);
    if (dn >= 14 && dnb / dn > .27) dire('pk', dnb - .205 * dn, 'Ton désavantage numérique coule', `${pl(dnb, 'but')} accordés en ${dn} punitions.`, [tac(S, 'pk', mieux(S, 'pk'), 'La formation qui convient le mieux à tes joueurs, à part l’actuelle.')]);
    if (dn / n >= 4.2) dire('cachot', (dn - 3.1 * n) * .205, 'Vous passez trop de temps au cachot', `${virgule(dn / n)} désavantages par match, alors que la moyenne est d’environ 3.`, [T.phys > 1 && { act: `diagtac:phys:${T.phys - 1}`, b: 'Un jeu plus discipliné', effet: 'Moins de punitions, mais moins de mises en échec.' }]);
    // Le gardien : jugé sur la difficulté des tirs, pas seulement sur les buts
    const g = l.at(-1).g, dep = l.filter(x => x.g === g), tirs = somme(dep, x => x.gt), buts = somme(dep, x => x.gb), attendu = somme(dep, x => x.xc), p = S.P[g];
    if (p && dep.length >= 3 && tirs >= 75 && p.t === S.me) {
      const autre = Eng.roster(S, S.me).filter(x => x.p === 'G' && x.i !== g && dispo(x) && t.L.G.includes(x.i))[0];
      dire('gardien', buts - attendu, `${p.l} se cherche devant le filet`, `Il a accordé ${buts} buts. Selon la difficulté des tirs, on en attendait ${un(attendu)}.`, [autre && { act: `diaggardien:${autre.i}`, b: `Donner le prochain match à ${autre.l}`, effet: `Une soirée de repos. ${autre.l} est coté ${Eng.ovr(autre)}.` }, T.g !== 'alt' && tac(S, 'g', 'alt', 'Le numéro 2 prend un départ sur trois.')]);
    }
    // Le jeu à cinq contre cinq, dans l'ensemble
    const tp = somme(l, x => x.t[0]), tc = somme(l, x => x.t[1]);
    if (tp / Math.max(1, tp + tc) < .465) { const k = Eng.tacFit(S, S.me, 'style', T.style) <= Eng.tacFit(S, S.me, 'fore', T.fore) ? 'style' : 'fore', autre = k === 'style' ? 'fore' : 'style'; dire('jeu', (tc - tp) * .05, 'La rondelle est toujours dans ton territoire', `${un(tp / n)} tirs pour et ${un(tc / n)} contre par match.`, [k, autre].map(x => { const v = mieux(S, x); return Eng.tacFit(S, S.me, x, v) > Eng.tacFit(S, S.me, x, T[x]) ? tac(S, x, v, 'Convient mieux à tes joueurs que ton choix actuel.') : null; })); }
    // Les fins de match
    const p3 = [0, 1].map(k => somme(l, x => x.per[2][k])), avant = [0, 1].map(k => somme(l, x => x.per[0][k] + x.per[1][k]));
    if (p3[1] - p3[0] >= 4 && avant[1] - avant[0] <= 2) dire('troisieme', (p3[1] - p3[0]) * .6, 'Tout se perd en troisième période', `${pl(p3[0], 'but')} pour et ${p3[1]} contre en troisième, alors que tu tiens le coup avant.`, [T.use !== 'roll' && tac(S, 'use', 'roll', 'Tout le monde garde des jambes pour la fin.'), T.fore === 'agr' && tac(S, 'fore', 'eq', 'Moins de fatigue et moins de surnombres contre toi.')]);
    // La fatigue et l'infirmerie
    const gros = [...t.L.F.slice(0, 2), ...t.L.D.slice(0, 2)].flat().map(i => S.P[i]).filter(Boolean), forme = somme(gros, x => x.c) / (gros.length || 1);
    if (forme < 80) dire('fatigue', (82 - forme) * .3, 'Tes meilleurs sont brûlés', `Tes deux premiers trios et tes deux premières paires sont à ${un(forme)} % de leur forme.`, [T.use !== 'roll' && tac(S, 'use', 'roll', 'Tes vedettes jouent moins et récupèrent.'), { act: 'tab:cal', b: 'Donner des congés', effet: 'Choisis le repos pour les prochaines journées libres.' }]);
    const bl = Eng.roster(S, S.me).filter(x => x.inj >= 5 && Eng.ovr(x) >= 72);
    if (bl.length >= 2) dire('blesses', somme(bl, x => (Eng.ovr(x) - 68) * .05), 'Il manque trop de gros morceaux', `${bl.map(x => x.l).slice(0, 4).join(', ')} à l’infirmerie.`, [{ act: 'voir:eff', b: 'Voir les rappels possibles', effet: 'Peut-être qu’un jeune du club-école est prêt.' }, renfort(S)]);
    return out.sort((a, b) => b.cout - a.cout);
  }

  /* L'avis du moment : null si le club va bien, si l'adjoint manque de matchs ou s'il vient de parler. */
  function avis(S) {
    if (S.ph !== 'season' && S.ph !== 'playoffs') return null;
    const l = matchs(S), n = l.length, pertes = l.filter(x => x.s[0] < x.s[1]).length;
    if (n < MINIMUM || pertes < Math.ceil(n * .6)) return null;
    if (S.diag9 && S.diag9.yr === S.yr && S.r - S.diag9.r < SILENCE && S.r >= S.diag9.r) return null;
    const c = causes(S, l).slice(0, 2);
    if (!c.length) {
      const xp = somme(l, x => somme(Object.values(x.j), v => v[2]) / 5), xc = somme(l, x => somme(Object.values(x.j), v => v[3]) / 5), tp = somme(l, x => x.t[0]), bp = somme(l, x => x.s[0]);
      c.push(xp >= xc * .97 ? { cle: 'malchance', cout: 0, titre: 'Tu joues bien, mais ça ne rentre pas', texte: `Tu obtiens autant de bonnes chances que l’adversaire, et seulement ${un(bp / Math.max(1, tp) * 100)} % de tes tirs entrent. Je ne changerais rien.`, sol: [] } : { cle: 'talent', cout: 0, titre: 'Rien ne cloche en particulier', texte: 'Les autres sont un peu meilleurs partout. Ce n’est pas le système : il manque de talent.', sol: [renfort(S)].filter(Boolean) });
    }
    return { pertes, n, causes: c };
  }
  const taire = S => { S.diag9 = { yr: S.yr, r: S.r }; };
  // Change deux joueurs de place ; un joueur qui n'habille pas prend toutes les places de celui qui sort
  function placer(S, sort, entre) {
    const L = S.teams[S.me].L, a = S.P[sort], b = S.P[entre];
    if (!a || !b || a.t !== S.me || b.t !== S.me || a.p !== b.p || !dispo(b)) return false;
    const habille = [...L.F, ...L.D].flat().includes(entre), change = u => u.map(i => i === sort ? entre : habille && i === entre ? sort : i);
    for (const k of habille ? ['F', 'D'] : ['F', 'D', 'PP', 'PK', 'SO']) if (L[k]) L[k] = L[k].map(change);
    return true;
  }
  return { noter, avis, causes, matchs, unite, taire, placer };
})();
if (typeof module !== 'undefined') module.exports = Diagnostic;
