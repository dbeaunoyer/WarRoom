/* L'ambiance d'un soir de match : foule, avant-match, dépisteurs dans les gradins et réactions des partisans.
   Tout est inventé, mais découle de l'état de la partie. Aucun accès à la page. */
const Ambiance = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const C = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
  const ARENAS = [['Centre des Grands-Ducs', 4800], ['Colisée du Sud-Ouest', 9800], ['Amphithéâtre de la Basse-Ville', 8600], ['Aréna des Forges', 5100], ['Centre du Fjord', 6200], ['Colisée du Bas-du-Fleuve', 5600], ['Aréna de la Pointe', 3900], ['Centre de l’Outaouais', 5900]];

  // Hasard stable : la même soirée donne toujours le même portrait
  const des = graine => { let a = (graine >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const soir = (S, sel) => des(S.yr * 100003 + S.d * 131 + S.me * 17 + sel);
  const parmi = (R, a) => a[Math.floor(R() * a.length)];
  const nom = p => `${p.f} ${p.l}`;
  const rang = (S, t) => Eng.table(S).findIndex(x => x.t === t) + 1;
  const POSTE = { F: 'un attaquant', D: 'un défenseur', G: 'un gardien' };
  const faiblesse = (S, t) => ['F', 'D', 'G'].map(c => { const a = Eng.roster(S, t).filter(p => Eng.cat(p) === c).sort((x, y) => Eng.ovr(y) - Eng.ovr(x)).slice(0, c === 'F' ? 9 : c === 'D' ? 6 : 1); return [c, a.reduce((s, p) => s + Eng.ovr(p), 0) / a.length]; }).sort((a, b) => a[1] - b[1])[0][0];

  const prochain = S => S.ph === 'season' || S.ph === 'playoffs' ? Eng.myGame(S) : null;
  function foule(S, g) {
    const h = g.h, [arena, places] = ARENAS[h % ARENAS.length], R = soir(S, 5), jour = new Date(Date.UTC(2026, 9, 1) + S.d * 864e5).getUTCDay();
    let plein = .55 + (h === S.me ? (S.fans ?? 50) / 260 : (9 - rang(S, h)) / 30) + (jour === 5 || jour === 6 ? .1 : 0) + (g.ser ? .3 : 0) + R() * .08;
    plein = Math.min(1, plein);
    return { arena, places, gens: Math.round(places * plein / 10) * 10, ambiance: plein >= .98 ? 'salle comble' : plein >= .82 ? 'grosse foule' : plein >= .66 ? 'foule correcte' : 'gradins clairsemés' };
  }
  function gardien(S, t) {
    const L = S.teams[t].L, T = S.teams[t].T, prev = S.lastG?.[t];
    const second = S.ph === 'season' && !S.P[L.G[1]].inj && ((T.g === 'b2b' && S.gap === 1 && prev === L.G[0]) || (T.g === 'alt' && S.r % 3 === 2));
    return S.P[L.G[second ? 1 : 0]];
  }
  // Fiche des deux clubs cette saison
  function duels(S, a, b) {
    let v = 0, d = 0;
    for (const r of S.res) for (const m of r) if ((m.h === a && m.a === b) || (m.h === b && m.a === a)) { const k = m.h === a ? 0 : 1; m.s[k] > m.s[1 - k] ? v++ : d++; }
    return { v, d };
  }
  function avantMatch(S) {
    const g = prochain(S); if (!g) return null;
    const adv = g.h === S.me ? g.a : g.h, k = S.ph === 'playoffs' ? 'q' : 's';
    const vedette = Eng.roster(S, adv).filter(p => p.p !== 'G' && !p.inj).sort((a, b) => Eng.pts(b[k]) - Eng.pts(a[k]) || Eng.ovr(b) - Eng.ovr(a))[0];
    return { adv, ...foule(S, g), moi: gardien(S, S.me), lui: gardien(S, adv), vedette, duels: duels(S, S.me, adv), absents: Eng.roster(S, adv).filter(p => p.inj).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)).slice(0, 2) };
  }

  /* Un dépisteur ne se déplace jamais pour rien : rumeur, joueur qui veut partir, contrat qui finit ou besoin à une position. */
  function gradins(S) {
    if (S.ph !== 'season' || S.r >= Math.round(S.sched.length * 5 / 7) || !prochain(S)) return [];
    const R = soir(S, 11), autres = S.teams.map(t => t.id).filter(t => t !== S.me), miens = Eng.roster(S, S.me).filter(p => !p.inj), pistes = [];
    const meilleur = liste => [...liste].sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0];
    for (const a of (S.art || []).filter(a => a.joueur !== undefined && a.equipe !== undefined && a.equipe !== S.me && a.id > (S.nArt || 0) - 12)) {
      const p = S.P[a.joueur];
      if (p.t === S.me && !p.inj) pistes.push({ t: a.equipe, joueur: p.i, chance: .8, raison: `La rumeur les lie à ${nom(p)} : ils viennent vérifier sur place.` });
    }
    const mecontent = meilleur(miens.filter(p => p.demande));
    if (mecontent) pistes.push({ t: parmi(R, autres), joueur: mecontent.i, chance: .6, raison: `Le désir de départ de ${nom(mecontent)} s’est su.` });
    const acheteurs = [...autres].sort((a, b) => rang(S, a) - rang(S, b)).slice(0, 4);
    const fin = meilleur(miens.filter(p => p.k?.an === 1 && !p.k.prol && p.age >= 25 && Eng.ovr(p) >= 68));
    if (fin && rang(S, S.me) > 4 && S.r >= 15) pistes.push({ t: parmi(R, acheteurs), joueur: fin.i, chance: .5, raison: `${nom(fin)} est en fin de contrat et un club aspirant cherche du renfort pour les séries.` });
    const chercheur = parmi(R, autres), c = faiblesse(S, chercheur), cible = meilleur(miens.filter(p => Eng.cat(p) === c && p.age <= 30));
    if (cible) pistes.push({ t: chercheur, joueur: cible.i, chance: .3, raison: `Ils cherchent ${POSTE[c]} : ils ont coché ${nom(cible)}.` });
    const vus = new Set();
    return pistes.filter(x => R() < x.chance && !vus.has(x.t) && !vus.has('j' + x.joueur) && vus.add(x.t) && vus.add('j' + x.joueur)).slice(0, 2).map(({ t, joueur, raison }) => ({ t, joueur, raison, avant: [...S.P[joueur].s] }));
  }
  /* Après le match : le dépisteur rend son verdict. Retourne les offres à tenter. */
  function apres(S, presents) {
    const R = soir(S, 23), offres = [];
    for (const x of presents) {
      const p = S.P[x.joueur], joue = p.s[0] > x.avant[0];
      if (!joue) continue;
      const fort = p.p === 'G' ? p.s[1] > x.avant[1] : Eng.pts(p.s) > Eng.pts(x.avant);
      const bilan = p.p === 'G' ? (fort ? 'une victoire' : 'une soirée difficile') : fort ? `${Eng.pts(p.s) - Eng.pts(x.avant)} point${Eng.pts(p.s) - Eng.pts(x.avant) > 1 ? 's' : ''}` : 'aucun point';
      S.news.unshift([S.d, `Le recruteur de ${S.teams[x.t].city} a vu ${nom(p)} : ${bilan}.`]);
      if (R() < (fort ? .45 : .08)) offres.push({ joueur: p.i, equipe: x.t });
    }
    return offres;
  }

  /* Les partisans commentent ce qui vient de se passer. Comptes et messages inventés. */
  const FANS = [['Ti-Guy du 450', 'tiguy_450'], ['Mélanie B.', 'melbo_hockey'], ['Le Gérant d’estrade', 'gerant_estrade'], ['Sylvain Patinoire', 'sly_patine'], ['Josée la Fan Finie', 'jose_fanfinie'], ['Stats & Poutine', 'stats_poutine'], ['Mononc’ Réal', 'mononcreal'], ['Kim en zone neutre', 'kim_zoneneutre']];
  function reactions(S, n = 4) {
    const R = soir(S, 37), moi = S.teams[S.me], mot = moi.nick.replace(/[^\p{L}]/gu, ''), l = [], dire = (poids, textes) => l.push([poids + R(), parmi(R, textes)]);
    const dernier = [...S.res].reverse().map(r => r.find(b => b.h === S.me || b.a === S.me)).find(Boolean);
    const joueurs = Eng.roster(S, S.me), k = S.ph === 'playoffs' ? 'q' : 's', meneur = joueurs.filter(p => p.p !== 'G').sort((a, b) => Eng.pts(b[k]) - Eng.pts(a[k]))[0];
    if (dernier) {
      const c = dernier.h === S.me ? 0 : 1, eux = S.teams[c ? dernier.h : dernier.a], pour = dernier.s[c], contre = dernier.s[1 - c], sc = `${pour}-${contre}`;
      if (pour > contre) dire(5, contre === 0 ? [`BLANCHISSAGE contre ${eux.city}!! Mettez une statue au gardien devant l’aréna 🧱`, `0 but accordé. ZÉRO. J’ai encore des frissons.`] : pour - contre >= 3 ? [`${sc} contre ${eux.city}. On les a sortis de la patinoire 🔥`, `Une vraie volée ce soir. ${eux.city} cherche encore la rondelle.`] : [`Ouf, ${sc}. Mon cœur peut pas en prendre d’autres comme ça.`, `Victoire de ${sc}, pas belle mais on la prend.`]);
      else dire(5, contre - pour >= 3 ? [`${contre}-${pour} contre nous. J’ai fermé la télé après la deuxième.`, `Remboursez les billets. Sérieusement.`] : [`Perdre de même contre ${eux.city}, ça fait mal en titi.`, `On était là, il manquait juste un but. Encore.`]);
    }
    const f = Eng.table(S).find(x => x.t === S.me).f.slice(-3).join('');
    if (/^[DP]{3}$/.test(f)) dire(6, [`Trois de suite. Le DG dort-tu au gaz? #Réveil${mot}`, `À un moment donné faut brasser la cage. Un échange, n’importe quoi.`]);
    if (f === 'VVV') dire(6, [`3 victoires de suite, je commence à regarder le prix des billets de séries 👀`, `La parade, on la passe par quelle rue?`]);
    if (meneur?.[k][0] >= 5) dire(3, [`${meneur.l} est en mission cette année. Payez cet homme.`, `Sans ${meneur.l} on serait où? Je veux pas le savoir.`]);
    const blesse = joueurs.filter(p => p.inj).sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0];
    if (blesse) dire(3.5, [`${blesse.l} blessé (${blesse.iw})… l’infirmerie va finir par avoir son propre trio.`, `Prompt rétablissement à ${blesse.l}. On a besoin de toi.`]);
    for (const x of gradins(S)) dire(4.5, [`Vu le recruteur de ${S.teams[x.t].city} à l’aréna avec son calepin. Touchez pas à ${S.P[x.joueur].l}!`, `Dépisteur de ${S.teams[x.t].city} dans les gradins… ça sent l’échange pour ${S.P[x.joueur].l} 👀`]);
    const trade = (S.art || []).find(a => a.genre === 'Transaction' && a.id > (S.nArt || 0) - 5);
    if (trade) dire(5.5, [`« ${trade.titre} » J’attends de voir avant de chialer. Ou pas.`, `Le DG a bougé! Enfin! Bon ou mauvais, on s’en reparle en avril.`]);
    const g = prochain(S);
    if (g) {
      const eux = S.teams[g.h === S.me ? g.a : g.h];
      dire(2.5, g.h === S.me ? [`Billets en main pour ${eux.city} ce soir. Faites du bruit!`, `Soir de match à la maison. Qui amène les ailes?`] : [`Match à ${eux.city} ce soir. Gardez ça simple les gars.`, `Sur la route contre ${eux.city}… je prends un point et je me sauve.`]);
      if (g.ser) dire(7, [`C’est les séries. Personne me parle avant la sirène.`, `Barbe des séries : jour ${1 + Math.floor(R() * 20)}. Ma blonde est plus capable.`]);
    }
    if (C.espace(S, S.me) < 1000) dire(1.5, [`Le plafond est plein bord. Qui a signé ces contrats-là?`]);
    if (!dernier) dire(4, [`La saison commence et j’y crois. Comme chaque année. 🙃`, `Cette année c’est la bonne (copier-coller de l’an passé).`]);
    dire(0, [`Le prix de la bière à l’aréna, on en parle-tu?`, `Mon père dit que c’était mieux avant. Mon père a tort.`]);
    return l.sort((a, b) => b[0] - a[0]).slice(0, n).map(([, texte], i) => { const [qui, compte] = FANS[(S.d + i * 3 + S.me) % FANS.length]; return { qui, compte, texte, jaime: Math.floor(R() * R() * 400) + 3, quand: ['12 min', '48 min', '2 h', '3 h', '5 h', '7 h'][i] }; });
  }

  return { prochain, foule, gardien, avantMatch, gradins, apres, reactions };
})();
if (typeof module !== 'undefined') module.exports = Ambiance;
