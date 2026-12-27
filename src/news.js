/* La salle de nouvelles : articles écrits à partir de ce qui s'est passé dans la partie.
   Aucun accès à la page. Les journalistes et les médias sont inventés. */
const News = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const Entr = typeof Entraineurs !== 'undefined' ? Entraineurs : require('./coachs.js');
  const Cont = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
  const R = Math.random, pick = a => a[Math.floor(R() * a.length)], sum = a => a.reduce((x, y) => x + (y || 0), 0);
  const PRESSE = [['Marie-Ève Desbiens', 'Le Continent sportif'], ['Réjean Castonguay', 'La Mise au jeu'], ['Karine Phaneuf', 'Radio Zone Bleue'], ['Alexandre Vézina', 'Le Banc des pénalités']];
  const PRESSE_EN = [['Megan Whitfield', 'The Continental Sports'], ['Doug Harrington', 'Faceoff Weekly'], ['Priya Nolan', 'Blue Zone Radio'], ['Tyler McAllister', 'The Penalty Box']];
  const de = x => (/^[aeiouhâàéèêîôû]/i.test(x) ? 'd’' : 'de ') + x;
  const nom = p => `${p.f} ${p.l}`, but = n => `${n} but${n > 1 ? 's' : ''}`, pl = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`;
  const rangs = n => n === 1 ? '1er' : n + 'e';
  const quand = g => `à ${Math.floor(g[2] / 60)}:${String(g[2] % 60).padStart(2, '0')} ${g[1] > 3 ? 'de la prolongation' : `de la ${g[1] === 1 ? '1re' : g[1] + 'e'} période`}`;

  // Les joueurs nommés dans un texte, avec leur équipe au moment de la parution (null : aucune)
  const nommes = (S, texte) => S.P.filter(p => texte.includes(nom(p))).map(p => [p.i, p.t >= 0 ? p.t : p.t === -4 ? p.ferme : p.droits ?? null]);

  function publier(S, a) {
    const [by, media] = a.by || pick(Eng.anglophone(S) ? PRESSE_EN : PRESSE);
    S.art ||= [];
    S.nArt = (S.nArt || 0) + 1;
    S.art.unshift({ ...a, joueurs: nommes(S, (a.corps || []).join(' ')), id: S.nArt, d: a.d ?? Eng.auj(S), by, media, lu: false });
    S.art.length = Math.min(S.art.length, 30);
    return S.art[0];
  }

  // Une formule ne revient pas avant que les autres de sa famille aient servi
  function varie(S, cle, liste) {
    const vus = (S.varies ||= {})[cle] ||= [], libres = liste.map((x, i) => i).filter(i => !vus.includes(i)), i = libres.length ? pick(libres) : 0;
    vus.push(i); while (vus.length >= liste.length) vus.shift();
    return liste[i];
  }

  /* ---------- Compte rendu de match ---------- */
  // Les secondes en toutes lettres, pour ouvrir un texte
  const UNITES = ['zéro', 'une', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'], DIZAINES = ['', '', 'vingt', 'trente', 'quarante', 'cinquante'];
  const enLettres = n => n < 20 ? UNITES[n] : DIZAINES[Math.floor(n / 10)] + (n % 10 === 1 ? ' et une' : n % 10 ? '-' + UNITES[n % 10] : '');
  const maj = t => t[0].toUpperCase() + t.slice(1);

  /* Ce qui a marqué le match. Chaque fait a un poids (son intérêt), des ouvertures, des titres (facultatifs) et des phrases courtes
     pour quand il passe au second plan. Le fait le plus fort ouvre l'article ; deux ou trois autres suivent. */
  function faits(S, m) {
    const { b, k, moi, eux, buts, pour, contre, gagne, P, ref, retard, avance, fin, score, gardien, sauve } = m, l = [], n = i => nom(P(i)), cote = c => c === k ? moi.city : eux.city;
    const f = (cle, poids, tete, suite, titres) => l.push({ cle, poids, tete, suite, titres });
    const ecart = Math.abs(pour - contre), der = buts[buts.length - 1], pre = buts[0], tirs = sum(b.sog[k]), subis = sum(b.sog[1 - k]);
    const gagnant = gagne ? moi.city : eux.city, perdant = gagne ? eux.city : moi.city, lieu = k === 0 ? 'à domicile' : 'sur la route';

    if (gagne && retard >= 2) f('remontee', 90 + retard * 5, [
      `À ${but(retard)} de retard, bien des équipes commencent à penser au lendemain. Pas ${moi.city}.`,
      `Il y a eu un moment, ce soir, où plus personne n’y croyait. ${moi.city} tirait de l’arrière par ${but(retard)}.`,
      `${eux.city} avait ${but(retard)} d’avance et le match bien en main. ${eux.city} est pourtant reparti battu.`,
      `Quel revirement. Mené par ${but(retard)}, ${moi.city} a tout renversé.`,
      `Les partisans qui sont partis tôt vont s’en mordre les doigts : ${moi.city} a effacé un retard de ${but(retard)}.`],
      [`Le club a d’abord dû effacer un retard de ${but(retard)}.`, `Tout ça après avoir tiré de l’arrière par ${but(retard)}.`, `${eux.city} a eu jusqu’à ${but(retard)} d’avance.`],
      [`La grande remontée ${de(moi.city)}`, `${moi.city} revient de loin`, `Jamais mort : ${moi.city} renverse ${eux.city}`, `De l’abîme à la victoire`, `${eux.city} tenait le match, ${moi.city} le lui arrache`, `Le banc ${de(moi.city)} a refusé d’abdiquer`]);
    if (!gagne && avance >= 2) f('effondrement', 90 + avance * 5, [
      `${maj(enLettres(Math.min(59, avance)))} buts d’avance. Ça aurait dû suffire.`,
      `La soirée était dans la poche. ${moi.city} a trouvé le moyen de la perdre.`,
      `On parlera longtemps de cette avance de ${but(avance)} qui a fondu.`,
      `${moi.city} menait par ${but(avance)}, puis a cessé de jouer.`,
      `Il y a des défaites qui font plus mal que d’autres. Celle-ci, avec ${but(avance)} d’avance, en est une.`],
      [`${moi.city} a pourtant mené par ${but(avance)}.`, `Une avance de ${but(avance)} n’a pas tenu.`, `Le plus dur à avaler : ces ${but(avance)} d’avance envolés.`],
      [`${moi.city} échappe une avance de ${but(avance)}`, `L’avance fond, ${moi.city} rentre bredouille`, `Effondrement : ${eux.city} renverse ${moi.city}`, `${moi.city} laisse filer un match gagné`]);
    if (contre === 0 && gagne) f('blanchissage', 88, [
      `${nom(gardien)} n’a rien donné. Rien du tout.`,
      `${maj(pl(sauve, 'tir'))}, autant d’arrêts. ${nom(gardien)} a passé une soirée parfaite.`,
      `${eux.city} cherchera longtemps une faille dans le jeu ${de(nom(gardien))}.`,
      `Il y a des soirs où un gardien voit la rondelle grosse comme un ballon. C’était celui ${de(nom(gardien))}.`,
      `Le tableau affichait encore un zéro à la sirène, et ${nom(gardien)} en est la raison.`],
      [`${nom(gardien)} a signé le jeu blanc avec ${pl(sauve, 'arrêt')}.`, `Derrière, ${nom(gardien)} a tout arrêté.`],
      [`${gardien.l} ferme la porte à ${eux.city}`, `${gardien.l} transforme son filet en coffre-fort`, `Soirée parfaite pour ${gardien.l}`, `Rien ne passe : ${gardien.l} signe le jeu blanc`, `Zéro au tableau pour ${eux.city}`]);
    if (pour === 0) f('muet', 80, [
      `${pl(tirs, 'tir')}, aucun but. ${moi.city} n’a jamais trouvé la solution.`,
      `${nom(P(b.g[1 - k]))} a fermé la porte et ${moi.city} est resté muet.`,
      `Il manquait l’essentiel à ${moi.city} : un but.`,
      `Une soirée à frapper dans un mur, et le mur s’appelait ${nom(P(b.g[1 - k]))}.`],
      [`${nom(P(b.g[1 - k]))} a réussi le jeu blanc pour ${eux.city}.`, `L’attaque, elle, n’a jamais marqué.`],
      [`${moi.city} réduit au silence`, `${P(b.g[1 - k]).l} fait le mur contre ${moi.city}`, `Aucun but, aucun point pour ${moi.city}`, `${moi.city} n’a jamais trouvé la clé`, `Zéro pointé pour ${moi.city}`]);
    if (sauve >= 34 && contre && contre <= 3) f('vol', gagne ? 78 + sauve - 34 : 55, [
      `Sans ${nom(gardien)}, la soirée finissait autrement. Bien autrement.`,
      `${sauve} arrêts. Le chiffre dit presque tout du match ${de(nom(gardien))}.`,
      `Demandez à ${eux.city} ce qui s’est passé ce soir : la réponse porte un masque et s’appelle ${nom(gardien)}.`,
      `${nom(gardien)} a passé la soirée sous les tirs, et il est resté debout.`],
      [`${nom(gardien)} a repoussé ${pl(sauve, 'tir')}.`, `Avec ${pl(sauve, 'arrêt')}, ${nom(gardien)} a gardé son club dans le match.`, `${nom(gardien)} n’a pas chômé : ${pl(sauve, 'arrêt')}.`],
      gagne ? [`${gardien.l} vole la victoire`, `${gardien.l} dit non ${sauve} fois`, `Merci ${gardien.l}`, `${gardien.l} plus fort que ${eux.city}`] : null);

    // Les pointeurs des deux côtés
    const pts = {}; for (const g of buts) [g[3], g[4], g[5]].forEach((i, x) => { if (i >= 0) { const o = pts[i] ||= { i, c: g[0], b: 0, a: 0 }; o[x ? 'a' : 'b']++; } });
    const tri = Object.values(pts).sort((x, y) => (y.b * 1.5 + y.a) - (x.b * 1.5 + x.a)), fiche = o => [o.b && but(o.b), o.a && pl(o.a, 'passe')].filter(Boolean).join(' et ');
    const chapeau = tri.find(o => o.b >= 3), star = tri.find(o => o.c === k && o.b + o.a >= 3 && o !== chapeau), leur = tri.find(o => o.c !== k && o.b + o.a >= 3 && o !== chapeau), duo = tri.find(o => o.c === k && o.b === 2 && o !== star);
    if (chapeau) { const h = n(chapeau.i), a = P(chapeau.i).l, x = maj(enLettres(chapeau.b)); f('chapeau', chapeau.c === k ? 92 : 74, [
      `Les casquettes ont volé pour ${h}.`,
      `${x} fois, ${h} a déjoué le gardien. ${x} fois, le banc s’est levé.`,
      `Certains soirs appartiennent à un seul joueur. Celui-ci portait le nom ${de(h)}.`,
      `Tour du chapeau pour ${h}, et personne n’a trouvé comment l’arrêter.`],
      [`${h} a réussi le tour du chapeau pour ${cote(chapeau.c)}.`, `Pour ${cote(chapeau.c)}, ${h} a trouvé le fond du filet ${enLettres(chapeau.b)} fois.`],
      [`Tour du chapeau pour ${a}`, `${a} fait pleuvoir les casquettes`, `La soirée ${de(a)}`]); }
    if (star) { const h = n(star.i), a = P(star.i).l; f('star', 60 + (star.b + star.a) * 5, [
      `${h} était partout.`,
      `Il fallait suivre ${h} ce soir : ${fiche(star)}.`,
      `Quand ${h} touchait à la rondelle, quelque chose se passait.`,
      `Le meilleur sur la glace ? ${h}, sans discussion.`,
      `${maj(pl(star.b + star.a, 'point'))} pour ${h}, qui a mené l’attaque ${de(moi.city)} du début à la fin.`],
      [`${h} termine sa soirée avec ${fiche(star)}.`, `${h} a fait sa part : ${fiche(star)}.`, `À l’attaque, ${h} a récolté ${fiche(star)}.`, `${h} a eu la main sur presque tout, avec ${fiche(star)}.`],
      gagne ? [`${a} mène la charge contre ${eux.city}`, `${a} prend les choses en main`, `Grosse soirée pour ${a}`, `${a} fait mal à ${eux.city}`] : [`${a} seul contre tous`, `La belle soirée ${de(a)} ne suffit pas`]); }
    if (leur) { const h = n(leur.i), a = P(leur.i).l; f('leur', gagne ? 30 : 64 + (leur.b + leur.a) * 3, [
      `${moi.city} n’a jamais trouvé ${h}. Les défenseurs le cherchent encore.`,
      `Le plan de match prévoyait de surveiller ${h}. Le plan n’a pas tenu.`,
      `${h} a fait ce qu’il voulait contre ${moi.city}.`,
      `Laisser autant de place à ${h}, ça se paie : ${fiche(leur)}.`],
      [`Du côté ${de(eux.city)}, ${h} a été le plus dangereux avec ${fiche(leur)}.`, `${h} a produit ${fiche(leur)} pour ${eux.city}.`, `Chez l’adversaire, ${h} a récolté ${fiche(leur)}.`],
      gagne ? null : [`${a} fait mal à ${moi.city}`, `Personne n’arrête ${a}`, `${moi.city} n’a pas de réponse pour ${a}`]); }
    if (duo) { const h = n(duo.i); f('double', 42, [
      `Deux buts pour ${h}, et toute une soirée de travail.`, `${h} avait le compas dans l’œil.`, `Il y a des tireurs qui n’ont besoin de rien d’autre qu’un peu d’espace. ${h} en a eu deux fois.`],
      [`${h} a marqué deux fois.`, `Doublé pour ${h}.`, `${h} a touché la cible à deux reprises.`, `Deux des buts ${de(moi.city)} viennent du bâton ${de(h)}.`]); }

    // Comment ça s'est joué
    if (pre && pre[1] === 1 && pre[2] <= 60) f('eclair', 58 + (60 - pre[2]) / 3, [
      `${maj(enLettres(Math.max(1, pre[2])))} seconde${pre[2] > 1 ? 's' : ''}. C’est tout ce qu’il a fallu à ${n(pre[3])} pour lancer la soirée.`,
      `Certains spectateurs cherchaient encore leur siège quand ${n(pre[3])} a marqué.`,
      `Le match n’avait pas une minute que ${n(pre[3])} avait déjà levé les bras.`],
      [`${n(pre[3])} a ouvert la marque dès la ${enLettres(Math.max(1, pre[2])) === 'une' ? 'première' : pre[2] + 'e'} seconde.`, `Le premier but, celui ${de(n(pre[3]))}, est venu dès la première minute.`],
      [`${pre[2]} seconde${pre[2] > 1 ? 's' : ''} pour ouvrir la marque`, `${P(pre[3]).l} n’a pas attendu`]);
    if (b.x === 'P' && der) f('prolongation', 72, gagne ? [
      `Soixante minutes n’ont pas suffi. ${n(der[3])} a réglé la question ${quand(der)}.`,
      `Un tir, un but, tout le monde au vestiaire : ${n(der[3])} a mis fin au débat ${quand(der)}.`,
      `La prolongation a trouvé son homme : ${n(der[3])}.`, `${n(der[3])} n’aura pas besoin de payer son souper ce soir.`] : [
      `Il a manqué un arrêt, un bond, un rien. ${n(der[3])} a tranché ${quand(der)} pour ${eux.city}.`,
      `Un point en banque, un autre échappé : ${n(der[3])} a eu le dernier mot ${quand(der)}.`,
      `La prolongation a été cruelle pour ${moi.city}. ${n(der[3])} y a mis fin.`],
      [`${n(der[3])} a mis fin au match ${quand(der)}.`, `Il a fallu la prolongation, et un but ${de(n(der[3]))}, pour trancher.`],
      gagne ? [`${P(der[3]).l} tranche en prolongation`, `${moi.city} arrache la victoire en prolongation`, `Au bout du suspense, ${moi.city} a le dernier mot`] : [`Crève-cœur en prolongation contre ${eux.city}`, `Si près, mais ${moi.city} tombe en prolongation`, `${eux.city} a le dernier mot en prolongation`]);
    if (b.x === 'TB') f('barrage', 70, gagne ? [
      `Autant jouer à pile ou face. La pièce est tombée du bon côté pour ${moi.city}.`, `Il a fallu les tirs de barrage pour séparer les deux clubs.`, `Soixante-cinq minutes sans gagnant, puis quelques feintes : ${moi.city} repart avec les deux points.`] : [
      `Les tirs de barrage ont souri à ${eux.city}.`, `${moi.city} a tenu soixante-cinq minutes, mais pas les tirs de barrage.`, `Un point, et le sentiment d’en avoir laissé un autre sur la glace.`],
      [`Les tirs de barrage ont décidé du résultat.`, `Rien n’a séparé les deux clubs avant les tirs de barrage.`],
      gagne ? [`${moi.city} sourit aux tirs de barrage`, `Les feintes donnent raison à ${moi.city}`] : [`Les tirs de barrage font mal à ${moi.city}`, `${eux.city} plus adroit aux tirs de barrage`]);
    if (!b.x && ecart === 1 && der && der[1] === 3 && der[2] >= 1020 && (der[0] === k) === gagne) { const reste = 1200 - der[2]; f('tardif', 76, gagne ? [
      `On se dirigeait vers la prolongation. ${n(der[3])} avait d’autres plans.`, `Il restait ${reste >= 60 ? `moins de ${enLettres(Math.ceil(reste / 60))} minutes` : `${pl(reste, 'seconde')}`} à jouer quand ${n(der[3])} a tout réglé.`, `${n(der[3])} a choisi le bon moment pour marquer.`] : [
      `Un point semblait acquis. ${n(der[3])} l’a repris ${quand(der)}.`, `Tout s’est écroulé en fin de match, sur un but ${de(n(der[3]))}.`, `${moi.city} pensait déjà à la prolongation. Pas ${n(der[3])}.`],
      [`${n(der[3])} a fait la différence ${quand(der)}.`, `Le but décisif, signé ${n(der[3])}, est venu ${quand(der)}.`],
      gagne ? [`${P(der[3]).l} à la toute fin`, `${moi.city} frappe au dernier moment`, `Le but tardif ${de(P(der[3]).l)}`] : [`${moi.city} craque à la toute fin`, `${P(der[3]).l} brise le cœur ${de(moi.city)}`]); }
    if (ecart >= 4) f('raclee', 70 + ecart * 3, gagne ? [
      `Ce n’était pas un match, c’était une démonstration.`, `${eux.city} voudra oublier cette soirée au plus vite.`, `${moi.city} n’a jamais levé le pied.`, `${score}. Le pointage raconte assez bien l’histoire.`] : [
      `Il n’y a pas grand-chose à sauver de cette soirée.`, `${score}. Ça se passe de commentaires, mais il y en aura.`, `${moi.city} a passé la soirée à courir après la rondelle.`, `Rien n’a fonctionné, du premier trio au dernier.`],
      gagne ? [`${eux.city} n’a jamais été dans le coup.`, `L’affaire était réglée bien avant la fin.`] : [`Le match était joué bien avant la fin.`, `L’écart final n’est pas volé.`],
      gagne ? [`${moi.city} écrase ${eux.city} ${score}`, `Sans réplique : ${score} pour ${moi.city}`, `Démonstration ${de(moi.city)}`, `${eux.city} n’a jamais vu venir la tempête`, `Festival offensif : ${moi.city} en mène large`] : [`Soirée à oublier pour ${moi.city}`, `${moi.city} n’y était tout simplement pas`, `${eux.city} donne une leçon à ${moi.city}`, `Revers cinglant de ${score}`, `${moi.city} débordé de tous les côtés`]);
    const pires = [1, 2, 3].map(p => [p, buts.filter(g => g[1] === p && g[0] === k).length - buts.filter(g => g[1] === p && g[0] !== k).length]).sort((x, y) => (gagne ? 1 : -1) * (y[1] - x[1]))[0];
    if (Math.abs(pires[1]) >= 2 && (pires[1] > 0) === gagne) { const p = pires[0] === 1 ? 'première' : pires[0] === 2 ? 'deuxième' : 'troisième', nb = buts.filter(g => g[1] === pires[0] && g[0] === (gagne ? k : 1 - k)).length; f('periode', 48 + Math.abs(pires[1]) * 4, [
      `Le match s’est décidé en ${p} période.`, `Vingt minutes ont suffi. Celles de la ${p} période.`, `Tout a basculé en ${p}.`, `Si on ne devait garder qu’une période de ce match, ce serait la ${p}.`],
      [`${gagnant} a marqué ${enLettres(nb).replace(/^une$/, 'un')} fois en ${p}.`, `La ${p} période a fait la différence, avec ${but(nb)} ${de(gagnant)}.`, `C’est en ${p} que ${gagnant} a fait le plus mal.`]); }
    if (Math.abs(tirs - subis) >= 9) { const plus = tirs > subis ? moi.city : eux.city, juste = (tirs > subis) === gagne; f('tirs', juste ? 26 : 57, juste ? [
      `${maj(plus)} avait la rondelle, et l’a gardée.`, `La glace penchait d’un seul côté.`] : [
      `Le hockey n’est pas toujours juste. ${plus} a tiré davantage et a quand même perdu.`, `La feuille des tirs raconte un autre match que le tableau.`, `${plus} a dominé partout, sauf au pointage.`],
      juste ? [`Les tirs, ${Math.max(tirs, subis)} contre ${Math.min(tirs, subis)}, donnent une bonne idée du match.`, `${plus} a eu l’avantage des tirs, ${Math.max(tirs, subis)} à ${Math.min(tirs, subis)}.`] : [`Pourtant, ${plus} a tiré plus souvent, ${Math.max(tirs, subis)} contre ${Math.min(tirs, subis)}.`, `Aux tirs, c’est ${plus} qui menait : ${Math.max(tirs, subis)} à ${Math.min(tirs, subis)}.`, `${perdant} a pourtant obtenu ${Math.max(tirs, subis)} tirs, contre ${Math.min(tirs, subis)}.`],
      juste ? null : gagne ? [`${moi.city} gagne le match que ${eux.city} a joué`, `Moins de tirs, plus de buts pour ${moi.city}`] : [`${moi.city} tire beaucoup, gagne peu`, `${moi.city} domine partout, sauf au pointage`]); }
    const [ab, ao] = b.pp[k], [cb, co] = b.pp[1 - k];
    if (ab >= 2) f('an', 50 + ab * 4, [`${eux.city} a passé trop de temps au cachot, et l’a payé.`, `L’avantage numérique ${de(moi.city)} a fait la différence.`],
      [`L’avantage numérique a frappé ${ab} fois en ${pl(ao, 'occasion')}.`, `À cinq contre quatre, ${moi.city} a marqué ${but(ab)}.`, `Le jeu de puissance a donné ${but(ab)}.`]);
    else if (cb >= 2) f('dn', 50 + cb * 4, [`L’indiscipline a coûté cher à ${moi.city}.`, `On ne peut pas offrir autant de supériorités numériques à ${eux.city} et s’en tirer.`, `Les punitions ont écrit une bonne partie de ce match.`], [`${eux.city} a marqué ${but(cb)} en avantage numérique.`, `Le désavantage numérique a cédé ${cb} fois.`, `Au cachot trop souvent, ${moi.city} a accordé ${but(cb)} à court d’un homme.`]);
    else if (!ab && ao >= 4) f('anvide', gagne ? 28 : 45, [`${maj(enLettres(Math.min(59, ao)))} avantages numériques, aucun but. Difficile de gagner de cette façon.`, `L’avantage numérique ${de(moi.city)} a eu toutes les chances du monde.`], [`L’avantage numérique, lui, est resté muet en ${ao} occasions.`, `Seule ombre : un avantage numérique blanchi en ${ao} essais.`, `Zéro en ${ao} avec l’avantage d’un homme.`].filter((x, i) => gagne || i !== 1));
    const min = b.pn.reduce((s, p) => s + (p[5] || 0), 0);
    if (min >= 34) f('rude', 40 + min / 4, [`Ça a brassé.`, `Les arbitres n’ont pas chômé.`, `Un match qui se jouait autant dans les coins que devant les filets.`], [`Les deux clubs ont récolté ${min} minutes de punition.`, `Le ton a monté plus d’une fois : ${min} minutes de punition au total.`]);

    // Ce que le match raconte au-delà de la soirée
    for (const g of buts) if (g[0] === k && g[7] >= 20 && g[7] % 10 === 0) { const h = n(g[3]); f('cap', 55 + g[7] / 2, [`${h} a maintenant ${g[7]} buts cette saison.`, `Un chiffre rond pour ${h} : ${g[7]} buts.`, `Le ${g[7]}e but de la saison ${de(h)} méritait bien une petite tape dans le dos.`], [`${h} en a profité pour marquer son ${g[7]}e but de la saison.`, `${h} a atteint le plateau des ${g[7]} buts.`], [`${g[7]} buts pour ${P(g[3]).l}`, `${P(g[3]).l} atteint les ${g[7]} buts`]); break; }
    for (const g of buts) if (ref[0] === 's' && ref[1] >= 15 && g[0] === k && g[7] === 1 && P(g[3]).s[0] >= 12) { const h = n(g[3]); f('delivrance', 46, [`${h} attendait celui-là depuis longtemps.`, `Le poids du monde est tombé des épaules ${de(h)}.`], [`${h} a enfin marqué son premier but de la saison.`, `Premier but de la saison pour ${h}, qui a eu droit à toute une accolade.`], [`Enfin un but pour ${P(g[3]).l}`]); break; }
    if (ref[0] === 's') {
      const avant = S.res.slice(0, ref[1]).map(r => r.find(z => (z.h === S.me && z.a === eux.id) || (z.a === S.me && z.h === eux.id))).filter(Boolean), der9 = avant[avant.length - 1];
      if (der9) { const j = der9.h === S.me ? 0 : 1, va = der9.s[j], vb = der9.s[1 - j], gagnait = va > vb;
        if (!gagnait && gagne && vb - va >= 2) f('revanche', 54 + vb - va, [`${moi.city} n’avait pas oublié. La dernière fois, ${eux.city} l’avait emporté ${vb}-${va}.`, `La revanche se fait parfois attendre. Celle-ci est arrivée ce soir.`], [`C’était la revanche du ${vb}-${va} encaissé à la dernière rencontre.`, `${eux.city} avait gagné le dernier duel ${vb}-${va}.`], [`${moi.city} tient sa revanche`, `Compte réglé avec ${eux.city}`]);
        const v = avant.filter(z => { const q = z.h === S.me ? 0 : 1; return (z.s[q] > z.s[1 - q]) === gagne; }).length;
        if (v === avant.length && v >= 2) f('bete', 50 + v * 2, gagne ? [`${moi.city} connaît la recette contre ${eux.city}.`, `${eux.city} doit commencer à en avoir assez de voir ${moi.city}.`] : [`${eux.city} est en train de devenir la bête noire ${de(moi.city)}.`, `Encore ${eux.city}. Toujours ${eux.city}.`], [gagne ? `C’est une ${v + 1}e victoire en ${v + 1} matchs contre ${eux.city} cette saison.` : `${moi.city} a perdu ses ${v + 1} matchs contre ${eux.city} cette saison.`]);
      }
      const x = Eng.table(S).find(z => z.t === S.me), w = gagne ? 'V' : 'D'; let s = 0; while (s < x.f.length && x.f[x.f.length - 1 - s] === w) s++;
      let c = 0; const autre = gagne ? 'D' : 'V'; while (c < x.f.length - 1 && x.f[x.f.length - 2 - c] !== w) c++;
      if (s >= 3) f('serie', 44 + s * 4, gagne ? [`Et de ${enLettres(Math.min(59, s)).replace(/^une$/, 'un')} pour ${moi.city}.`, `Plus rien n’arrête ${moi.city}.`, `La confiance est là, et ça se voit.`] : [`La glissade continue pour ${moi.city}.`, `Ça commence à ressembler à une crise.`, `${moi.city} cherche encore la sortie du tunnel.`],
        gagne ? [`C’est une ${s}e victoire de suite.`, `La séquence atteint maintenant ${s} victoires.`, `${moi.city} n’a pas perdu à ses ${s} dernières sorties.`] : [`C’est un ${s}e revers de suite.`, `La série noire atteint ${s} matchs.`, `${moi.city} n’a pas gagné à ses ${s} dernières sorties.`],
        gagne ? [`${s} de suite pour ${moi.city}`, `${moi.city} roule sur l’or`, `${moi.city} ne s’arrête plus`] : [`${s} défaites de suite pour ${moi.city}`, `La glissade continue`, `${moi.city} s’enfonce encore`]);
      else if (s === 1 && c >= 3) f('fin', 52 + c * 5, gagne ? [`Le soupir de soulagement s’est entendu jusque dans le stationnement.`, `Enfin. ${moi.city} a retrouvé le goût de la victoire.`] : [`Toute bonne chose a une fin.`, `Il fallait bien que ça arrive.`], [gagne ? `${moi.city} met ainsi fin à une série de ${c} défaites.` : `La séquence de ${c} victoires s’arrête là.`], gagne ? [`${moi.city} brise la glace`, `Fin de la disette pour ${moi.city}`] : [`${eux.city} met fin à la belle séquence`, `La série s’arrête à ${c}`]);
    }
    // Toujours de quoi écrire, même un soir tranquille
    if (ecart === 1 && !b.x) f('serre', 34, [`Un match qui aurait pu tomber d’un côté comme de l’autre.`, `Il n’y avait presque rien entre les deux clubs.`, `Personne n’a pu souffler avant la sirène.`, `Un seul but a séparé les deux équipes, et il a fallu se battre pour chaque pouce de glace.`], [`Il s’en est fallu de peu.`, `Tout s’est joué par un but.`]);
    f('ordinaire', 20, gagne ? [`Pas de feu d’artifice, mais deux points bien réels.`, `${moi.city} a fait le travail, sans détour.`, `Une soirée de bureau, au meilleur sens du mot.`, `Ce ne sera pas le match de l’année, mais il compte autant que les autres.`, `Propre, simple, efficace.`] : [`Une soirée où il a toujours manqué un petit quelque chose.`, `${moi.city} n’a pas mal joué. ${eux.city} a juste mieux joué.`, `Le genre de match qu’on oublie vite, sauf au classement.`, `Rien de honteux, rien de bon non plus.`, `${eux.city} a pris les devants et n’a plus regardé derrière.`].slice(0, avance ? 4 : 5), [], null);
    if (pre) f('premier', 18, [], [`${n(pre[3])} avait ouvert la marque ${quand(pre)}.`, `Le premier but est venu ${de(n(pre[3]))}, ${quand(pre)}.`, `C’est ${n(pre[3])} qui a lancé le bal ${quand(pre)}.`, `${cote(pre[0])} a marqué en premier, par ${n(pre[3])}.`, `${n(pre[3])} a brisé la glace ${quand(pre)}.`, `Le pointage est resté vierge jusqu’à ce que ${n(pre[3])} marque ${quand(pre)}.`]);
    if (contre >= 5 && !gagne) f('passoire', 32, [`Accorder ${but(contre)}, ça ne pardonne pas.`], [`${nom(gardien)} a cédé ${contre} fois, souvent laissé à lui-même.`, `Devant ${nom(gardien)}, la défensive a pris congé.`]);
    if (der && !b.x && ecart >= 2 && ecart < 4 && (der[0] === k) === gagne && der[1] === 3) f('clou', 22, [], [`${n(der[3])} a planté le dernier clou ${quand(der)}.`, `${n(der[3])} a mis le match hors de portée ${quand(der)}.`]);
    return l;
  }

  const DIT = {
    joueurv: ['La rondelle me suivait ce soir, mais ce sont mes compagnons de trio qui ont fait le travail.', 'On s’est parlé entre deux périodes et tout le monde a répondu.', 'Je vais prendre les points, mais c’est le résultat qui compte.', 'Quand les jambes sont là, le reste suit.', 'J’ai gardé ça simple : au filet et on verra.', 'Ça faisait un moment que je cherchais ce déclic.', 'Mes passeurs ont tout fait, j’avais juste à pousser la rondelle.', 'Demandez-moi pas comment elle est rentrée.', 'On a du plaisir en ce moment, et ça paraît.', 'Ma mère va être contente, elle regardait le match.', 'J’ai manqué deux filets ouverts cette semaine, il était temps.', 'Le gars à côté de moi me rend la vie facile.'],
    joueurd: ['Les points, ce soir, je les échangerais tous contre la victoire.', 'On n’a pas joué notre match, c’est aussi simple que ça.', 'Ça fait mal, mais on rejoue bientôt.', 'Il faut commencer à l’heure. Ce soir, on a couru après.', 'On se regarde dans le miroir et on revient demain.', 'J’aurais aimé que ça serve à quelque chose.', 'On a donné trop de rondelles gratuites.', 'Personne ici ne va chercher d’excuse.'],
    gardienv: ['Les gars m’ont laissé voir la rondelle, c’est tout ce que je demande.', 'J’ai eu un peu de chance, le poteau aussi a bien joué.', 'Plus il y a de tirs, moins j’ai le temps de réfléchir.', 'Je me suis senti bien dès la période d’échauffement.', 'On gagne ensemble. Moi, je suis juste celui qui ne patine pas.'],
    gardiend: ['Il y en a un que je veux ravoir.', 'Je dois faire l’arrêt de plus, point.', 'On va regarder ça demain, pas ce soir.'],
    coachv: ['On ne s’emballe pas, il reste beaucoup de hockey', 'C’est le genre d’effort qu’on veut voir chaque soir', 'Les gars ont cru au plan jusqu’au bout', 'Les détails étaient là, c’est ce qui me plaît', 'Tout le monde a tiré dans le même sens', 'Je retiens surtout le caractère de ce groupe', 'Ce n’était pas toujours beau, mais je prends les deux points', 'Le banc était vivant du début à la fin', 'J’ai coupé dans mes consignes ce soir, et ils ont mieux joué', 'On a gagné nos batailles le long des rampes'],
    coachd: ['Ce n’est pas acceptable, et les gars le savent', 'On va regarder la vidéo et corriger ça', 'On s’est battus nous-mêmes avec des erreurs évitables', 'Il y a du bon, mais pas pendant assez longtemps', 'La compétition pour les rondelles libres, on l’a perdue', 'Pas d’excuses : on doit être meilleurs', 'J’ai vu des passagers ce soir', 'Je ne lancerai personne sous l’autobus, on a perdu ensemble', 'On était en retard sur tout', 'Demain, on travaille']
  };

  function match(S, b, ref) {
    const k = b.h === S.me ? 0 : 1, moi = S.teams[S.me], eux = S.teams[k ? b.h : b.a], P = i => S.P[i];
    const pour = b.s[k], contre = b.s[1 - k], gagne = pour > contre, lieu = k === 0 ? 'à domicile' : 'sur la route';
    const buts = [...b.go].sort((x, y) => x[1] - y[1] || x[2] - y[2]);
    let a = 0, t = 0, retard = 0, avance = 0;
    for (const g of buts) { g[0] === k ? a++ : t++; retard = Math.max(retard, t - a); avance = Math.max(avance, a - t); }
    const fin = b.x === 'TB' ? ' en tirs de barrage' : b.x ? ' en prolongation' : '', score = `${Math.max(pour, contre)}-${Math.min(pour, contre)}`;
    const gardien = P(b.g[k]), sauve = sum(b.sog[1 - k]) - buts.filter(g => g[0] !== k).length;
    const m = { b, k, moi, eux, buts, pour, contre, gagne, P, ref, retard, avance, fin, score, gardien, sauve };
    const w = gagne ? 'v' : 'd', dire = (cle, l) => varie(S, cle, l);

    // Un sujet qui vient de faire la une cède sa place, sauf s'il s'impose vraiment
    const recents = S.unes ||= [], l = faits(S, m).map(f => ({ ...f, note: f.poids + R() * 14 - (recents.includes(f.cle) ? 24 - recents.indexOf(f.cle) * 4 : 0) })).sort((x, y) => y.note - x.note);
    const une = l.find(f => f.tete.length), pris = new Set([une.cle]);
    recents.unshift(une.cle); recents.length = Math.min(recents.length, 5);
    // Deux faits qui diraient la même chose ne vont pas dans le même texte
    const CONTRE = [['blanchissage', 'vol'], ['raclee', 'periode', 'passoire', 'leur', 'clou'], ['tardif', 'serre', 'clou'], ['prolongation', 'tardif', 'serre'], ['remontee', 'periode'], ['effondrement', 'periode'], ['eclair', 'premier'], ['serie', 'fin', 'bete'], ['revanche', 'bete'], ['muet', 'anvide', 'premier'], ['an', 'dn', 'rude'], ['chapeau', 'cap'], ['star', 'double'], ['tirs', 'vol']];
    const heurte = c => CONTRE.some(g => g.includes(c) && g.some(x => x !== c && pris.has(x)));
    const suite = [], voulu = 1 + (R() < .75) + (R() < .4);
    for (const f of l) { if (suite.length >= voulu) break; if (pris.has(f.cle) || !f.suite.length || heurte(f.cle)) continue; pris.add(f.cle); suite.push(f); }

    // La manchette la moins vue : jamais deux fois la même tant qu'il en reste d'autres
    const frais = c => { const vus = (S.art || []).map(x => x.titre), neufs = c.filter(x => !vus.includes(x)); return neufs.length ? pick(neufs) : c.reduce((p, x) => vus.indexOf(x) > vus.indexOf(p) ? x : p); };
    const titre = frais(une.titres?.length ? une.titres : gagne ? [`${moi.city} tient bon contre ${eux.city}`, `Victoire de caractère ${de(moi.city)}`, `${eux.city} pousse, ${moi.city} résiste`, `Deux points pour ${moi.city}`, `${moi.city} fait le travail contre ${eux.city}`, `Du travail propre signé ${moi.city}`, `${moi.city} ferme les livres devant ${eux.city}`, `${moi.city} prend la mesure ${de(eux.city)}`, `Mission accomplie pour ${moi.city}`, `${eux.city} repart les mains vides`, `${moi.city} trouve la manière`]
      : [`${moi.city} manque de souffle contre ${eux.city}`, `${eux.city} trouve la faille`, `${eux.city} avait la réponse`, `${moi.city} frappe un mur contre ${eux.city}`, `La marche était haute pour ${moi.city}`, `${eux.city} repart avec les deux points`, `Rien à faire contre ${eux.city}`, `${moi.city} l’échappe`, `${moi.city} cherche ses repères`, `Mauvaise soirée pour ${moi.city}`]);

    const resultat = dire('resultat' + w, gagne ? [
      `${moi.city} l’a emporté ${score}${fin} ${lieu} contre ${eux.city}.`, `Marque finale : ${score}${fin}, ${moi.city} devant ${eux.city}.`, `Victoire de ${score}${fin} ${lieu} contre ${eux.city}.`, `Au bout du compte, ${moi.city} bat ${eux.city} ${score}${fin}.`, `${eux.city} s’incline ${score}${fin}.`, `${moi.city} repart avec une victoire de ${score}${fin}.`, `C’est ${score}${fin} pour ${moi.city} contre ${eux.city}.`, `Deux points de plus pour ${moi.city} : ${score}${fin} contre ${eux.city}.`, `${moi.city} a eu le dessus ${score}${fin} ${lieu} contre ${eux.city}.`, `Le tableau indiquait ${score}${fin} en faveur de ${moi.city} à la fin.`] : [
      `${moi.city} s’est incliné ${score}${fin} ${lieu} contre ${eux.city}.`, `Marque finale : ${score}${fin}, ${eux.city} devant ${moi.city}.`, `Défaite de ${score}${fin} ${lieu} contre ${eux.city}.`, `${eux.city} l’emporte ${score}${fin}.`, `Au bout du compte, ${eux.city} bat ${moi.city} ${score}${fin}.`, `${moi.city} a baissé pavillon ${score}${fin} contre ${eux.city}.`, `C’est ${score}${fin} pour ${eux.city}.`, `${eux.city} a eu le dessus ${score}${fin}.`, `Le tableau indiquait ${score}${fin} en faveur de ${eux.city} à la fin.`, `Un revers de ${score}${fin} ${lieu} contre ${eux.city}.`]);
    const phrases = suite.map(f => dire('s_' + f.cle + w, f.suite));
    const corps = [];
    // Le résultat suit l'ouverture, ou ferme le premier paragraphe
    const ouvre = dire('t_' + une.cle + w, une.tete);
    if (phrases.length > 1 && R() < .4) corps.push(`${ouvre} ${phrases.shift()} ${resultat}`); else corps.push(`${ouvre} ${resultat}`);

    // Une voix par article, parfois aucune
    let voix = ''; const r = R(), pts = {};
    buts.filter(g => g[0] === k).forEach(g => [g[3], g[4], g[5]].forEach((i, n) => { if (i >= 0) pts[i] = (pts[i] || 0) + (n ? 1 : 1.5); }));
    const heros = Object.entries(pts).sort((x, y) => y[1] - x[1])[0];
    if (pris.has('blanchissage') || pris.has('vol')) voix = `« ${dire('gardien' + w, DIT['gardien' + w])} », ${dire('verbe', ['a dit', 'a laissé tomber', 'a résumé', 'a lancé'])} ${nom(gardien)}.`;
    else if (r < .4 && heros && heros[1] >= 2) voix = `« ${dire('joueur' + w, DIT['joueur' + w]).replace(/\.$/, '')} », ${dire('verbe', ['a dit', 'a laissé tomber', 'a résumé', 'a lancé'])} ${nom(P(+heros[0]))}.`;
    else if (r < .82) { const mot = dire('coach' + w, DIT['coach' + w]); voix = dire('formule', [`« ${mot} », a commenté l’entraîneur.`, `L’entraîneur n’a pas tourné autour du pot : « ${mot}. »`, `« ${mot} », a dit l’entraîneur en point de presse.`, `Le mot de l’entraîneur : « ${mot}. »`]); }
    voix = voix.replace('. »,', ' »,');
    const milieu = phrases.join(' ');
    if (milieu && voix && R() < .3) corps.push(voix, milieu); else { if (milieu) corps.push(milieu); if (voix) corps.push(voix); }

    if (ref[0] === 's') {
      // Le classement seulement quand il dit quelque chose : rang de tête, ligne des séries, ou un tour d'horizon de temps en temps
      const TB = Eng.table(S), i = TB.findIndex(x => x.t === S.me), x = TB[i], pj = x.w + x.l + x.o, rang = rangs(i + 1), fiche = `${x.w}-${x.l}-${x.o}`;
      if (pj >= 10 && (i === 0 || pj % 10 === 0 || (pj > 60 && i >= 13 && i <= 18 && R() < .5))) corps.push(i === 0 ? dire('tete', [`${moi.city} trône toujours au sommet du classement.`, `Personne n’a fait mieux que ${moi.city} depuis le début de la saison : ${fiche}.`, `Le premier rang de la ligue tient, avec une fiche de ${fiche}.`]) : i >= 13 && i <= 18 && pj > 60 ? dire('course', [`Au ${rang} rang, chaque point compte maintenant dans la course aux séries.`, `La ligne des séries passe tout près : ${moi.city} est ${rang}.`, `Avec ${84 - pj} matchs à jouer, le ${rang} rang ne garantit rien.`]) : dire('bilan', [`Après ${pj} matchs, ${moi.city} est au ${rang} rang avec une fiche de ${fiche}.`, `Bilan après ${pj} matchs : ${fiche}, bon pour le ${rang} rang.`]));
    } else {
      const s = S.po.flat()[ref[1]], z = s.a === S.me ? 0 : 1, mien = s.w[z], leur = s.w[1 - z];
      corps.push(mien === 4 ? `La série est réglée : ${moi.city} élimine ${eux.city} ${mien}-${leur}.` : leur === 4 ? `C’est la fin de la route : ${eux.city} remporte la série ${leur}-${mien}.`
        : mien === leur ? dire('segal', [`Tout est à refaire : la série est égale ${mien}-${leur}.`, `La série est maintenant égale ${mien}-${leur}.`, `Les deux clubs sont dos à dos, ${mien}-${leur}.`]) : mien === 3 || leur === 3 ? `${mien === 3 ? moi.city : eux.city} n’est plus qu’à une victoire de la prochaine étape. La série est de ${Math.max(mien, leur)}-${Math.min(mien, leur)}.` : dire('smene', [`${mien > leur ? moi.city : eux.city} mène la série ${Math.max(mien, leur)}-${Math.min(mien, leur)}.`, `La série est de ${Math.max(mien, leur)}-${Math.min(mien, leur)} en faveur ${de(mien > leur ? moi.city : eux.city)}.`]));
    }
    // S.d est déjà au prochain match : on recule jusqu'au soir de celui-ci
    return publier(S, { genre: 'Match', titre, corps, ref, d: Math.max(0, S.d - (S.gap || 0)) });
  }

  /* ---------- Entre les matchs : rumeurs et dossiers ---------- */
  function sujets(S) {
    const moi = S.teams[S.me], L = moi.L, P = i => S.P[i], autres = S.teams.filter(t => t.id !== S.me);
    const joueurs = Eng.roster(S, S.me), habilles = new Set([...L.F.flat(), ...L.D.flat(), ...L.G]);
    const TB = Eng.table(S), x = TB.find(z => z.t === S.me), gp = x.gp, f = x.f.join('');
    const prudence = () => varie(S, 'prudence', ['Aucune des deux organisations n’a voulu commenter.', 'Les deux directions gardent le silence.', 'Au bureau du DG, on refuse de confirmer quoi que ce soit.', 'Rien n’est signé, et tout peut encore changer.', 'Joint par nos soins, un porte-parole s’est contenté d’un « pas de commentaire ».']);
    const L2 = [], un = (cle, l) => varie(S, cle, l);
    const froids = joueurs.filter(p => p.p !== 'G' && gp >= 6 && Eng.ovr(p) >= 80 && Eng.pts(p.s) / Math.max(1, p.s[0]) < .35);
    if (froids.length) { const p = pick(froids), t = pick(autres); L2.push({ cle: 'froid' + p.i, joueur: p.i, equipe: t.id, genre: 'Rumeur', ecrire: () => ({ titre: un('froidT', [`${p.l} sur le marché ? ${t.city} serait aux aguets`, `La disette de ${p.l} fait jaser`, `${t.city} flaire l’aubaine avec ${p.l}`, `Que se passe-t-il avec ${p.l} ?`]), corps: [un('froidA', [`Avec ${pl(Eng.pts(p.s), 'point')} en ${pl(p.s[0], 'match')}, ${nom(p)} ne produit pas à la hauteur des attentes, et ça commence à jaser.`, `${nom(p)} traîne une fiche de ${pl(Eng.pts(p.s), 'point')} en ${pl(p.s[0], 'match')}. On attendait beaucoup mieux.`, `La patience s’use autour de ${nom(p)}, limité à ${pl(Eng.pts(p.s), 'point')} après ${pl(p.s[0], 'match')}.`]), `${un('froidB', [`Selon nos informations, ${t.city} aurait pris des nouvelles. « À ce prix-là, c’est le genre de pari qu’on regarde », nous glisse une source.`, `Un recruteur de ${t.city} a été vu dans les gradins deux fois plutôt qu’une.`, `À ${t.city}, on croit qu’un changement d’air suffirait à le relancer.`])} ${prudence()}`] }) }); }
    const chauds = joueurs.filter(p => p.p !== 'G' && p.s[0] >= 6 && Eng.pts(p.s) / p.s[0] >= 1);
    if (chauds.length) { const p = pick(chauds); L2.push({ cle: 'chaud' + p.i, genre: 'Dossier', ecrire: () => ({ titre: un('chaudT', [`${p.l}, l’homme de l’heure ${de(moi.city)}`, `Rien n’arrête ${p.l}`, `${p.l} porte l’équipe sur ses épaules`, `La saison de rêve de ${p.l}`]), corps: [un('chaudA', [`${pl(Eng.pts(p.s), 'point')} en ${pl(p.s[0], 'match')} : à ${p.age} ans, ${nom(p)} joue le meilleur hockey de l’équipe.`, `${nom(p)} est sur une lancée : ${pl(Eng.pts(p.s), 'point')} en ${pl(p.s[0], 'match')}.`, `Difficile de trouver plus constant que ${nom(p)}, fort de ${pl(Eng.pts(p.s), 'point')} à ${p.age} ans.`]), un('chaudB', ['Les dépisteurs adverses ont commencé à préparer un plan juste pour lui. « Il faut lui enlever du temps et de l’espace », résume un entraîneur rival.', 'Ses coéquipiers parlent d’un joueur transformé, le premier arrivé et le dernier parti de l’entraînement.', '« Je ne change rien, je me sens bien », répète-t-il à qui veut l’entendre.'])] }) }); }
    if (/DDD$/.test(f.replace(/P/g, 'D'))) L2.push({ cle: 'crise' + Math.floor(gp / 8), genre: 'Rumeur', ecrire: () => ({ titre: un('criseT', [`La soupe est chaude à ${moi.city}`, `${moi.city} cherche la sortie du tunnel`, `Ça grogne à ${moi.city}`, `Jusqu’où ira la glissade ${de(moi.city)} ?`]), corps: [un('criseA', ['Les revers s’accumulent et la patience des partisans s’use. Certains réclament déjà un grand ménage.', 'Les défaites s’empilent et les tribunes ouvertes débordent.', 'L’ambiance s’est alourdie après une autre série de revers.']), un('criseB', ['Dans les coulisses, on dit que la direction écoute les offres sur plus d’un vétéran. « Personne n’est intouchable en ce moment », avance une source près de l’équipe.', 'Une réunion à huis clos aurait eu lieu entre les joueurs. Le message : assez, c’est assez.', 'L’entraîneur promet des changements de trios dès le prochain match.'])] }) });
    if (/VVV$/.test(f)) L2.push({ cle: 'elan' + Math.floor(gp / 8), genre: 'Dossier', ecrire: () => ({ titre: un('elanT', [`${moi.city} s’enflamme et la ville embarque`, `Fièvre du hockey à ${moi.city}`, `${moi.city} ne regarde plus derrière`, `Le train ${de(moi.city)} est parti`]), corps: [un('elanA', ['Trois victoires de suite et plus : les billets s’envolent et les chandails sortent des placards.', 'La séquence victorieuse se prolonge et l’aréna retrouve sa voix.', 'On enchaîne les gains et, soudain, tout le monde parle des séries.']), un('elanB', ['« On sent quelque chose », confie un joueur. Reste à voir si l’élan survivra au prochain voyage.', '« Un match à la fois », tempère l’entraîneur, sans convaincre personne.', 'Les vétérans rappellent que la saison est encore longue.'])] }) });
    const benches = joueurs.filter(p => !habilles.has(p.i) && Eng.dispo(S, p) && Eng.ovr(p) >= 68);
    if (benches.length && gp >= 4) { const p = pick(benches), t = pick(autres); L2.push({ cle: 'banc' + p.i, joueur: p.i, equipe: t.id, genre: 'Rumeur', ecrire: () => ({ titre: un('bancT', [`${p.l} s’impatiente dans les gradins`, `Quel avenir pour ${p.l} ?`, `${p.l} voudrait du temps de glace`, `Le cas ${p.l} reste entier`]), corps: [un('bancA', [`Laissé de côté, ${nom(p)} aimerait jouer. Son entourage ne s’en cache plus.`, `${nom(p)} regarde les matchs d’en haut et trouve le temps long.`, `Encore une soirée en complet-cravate pour ${nom(p)}.`]), `${un('bancB', [`${t.city} serait à la recherche de renfort à sa position et pourrait tendre la perche.`, `Son agent aurait sondé quelques clubs, dont ${t.city}.`, `${t.city} suit le dossier de près.`])} ${prudence()}`] }) }); }
    const [g1, g2] = L.G.map(P);
    if (g2.s[0] >= 3 && g1.s[0] >= 3 && Eng.sv(g2.s) > Eng.sv(g1.s) + .012) L2.push({ cle: 'filet' + Math.floor(gp / 10), genre: 'Débat', ecrire: () => ({ titre: un('filetT', [`Controverse devant le filet : ${g2.l} ou ${g1.l} ?`, `${g2.l} pousse ${g1.l} dans le dos`, `Qui doit garder le filet à ${moi.city} ?`]), corps: [un('filetA', [`Le numéro 2, ${nom(g2)}, présente de meilleurs chiffres que le partant. Les lignes ouvertes ont déjà tranché.`, `Les chiffres de ${nom(g2)} surpassent ceux de ${nom(g1)}, et ça se remarque.`]), un('filetB', ['L’entraîneur refuse de mordre : « J’ai deux bons gardiens, c’est un beau problème. »', '« La compétition les rend meilleurs », soutient l’entraîneur des gardiens.', 'La réponse viendra sans doute de la prochaine sortie.'])] }) });
    const uses = joueurs.filter(p => habilles.has(p.i) && !p.inj && p.c < 65);
    if (uses.length) { const p = pick(uses); L2.push({ cle: 'use' + p.i, genre: 'Dossier', ecrire: () => ({ titre: un('useT', [`${p.l} roule sur les réserves`, `Le réservoir de ${p.l} se vide`, `${p.l} aurait besoin de souffler`]), corps: [`À ${Math.round(p.c)} % de sa forme, ${nom(p)} paie le prix d’un calendrier chargé.`, un('useB', ['Le préparateur physique recommanderait une soirée de congé avant qu’un petit bobo en devienne un gros.', 'Ses minutes pourraient être réduites au prochain match.', 'Lui jure que tout va bien ; ses coups de patin disent autre chose.'])] }) }); }
    joueurs.filter(p => p.inj >= 10).forEach(p => L2.push({ cle: 'blesse' + p.i, genre: 'Infirmerie', ecrire: () => ({ titre: un('blesseT', [`${p.l} au rancart : qui prendra la relève ?`, `Coup dur : ${p.l} sur le carreau`, `${moi.city} devra faire sans ${p.l}`, `L’absence de ${p.l} force des changements`, `${p.l} à l’infirmerie pour un moment`]), corps: [un('blesseA', [`${nom(p)} (${p.iw}) doit s’absenter encore environ ${pl(p.inj, 'jour')}.`, `Diagnostic pour ${nom(p)} : ${p.iw}. Retour prévu dans environ ${pl(p.inj, 'jour')}.`, `Il faudra patienter environ ${pl(p.inj, 'jour')} avant de revoir ${nom(p)} (${p.iw}).`]), un('blesseB', ['Un trou à combler, et une occasion en or pour un réserviste qui attendait son tour.', 'Les trios seront brassés en son absence.', 'Le vestiaire promet de serrer les rangs.', 'La direction dit ne pas vouloir précipiter son retour.'])] }) }));
    const vedettes = S.P.filter(p => p.t >= 0 && p.t !== S.me && p.p !== 'G' && p.s[0] >= 5).sort((a, b) => Eng.pts(b.s) - Eng.pts(a.s)).slice(0, 5), vedette = vedettes.length && pick(vedettes);
    if (vedette) L2.push({ cle: 'ligue' + vedette.i + '-' + Math.floor(gp / 10), genre: 'Autour de la ligue', ecrire: () => { const v = S.teams[vedette.t].city; return { titre: un('ligueT', [`${vedette.l} fait la loi à ${v}`, `${vedette.l} affole les compteurs`, `À ${v}, tout passe par ${vedette.l}`, `${vedette.l}, le cauchemar des gardiens`, `Le numéro que ${vedette.l} donne à ${v}`]), corps: [un('ligueA', [`Avec ${pl(Eng.pts(vedette.s), 'point')}, ${nom(vedette)} est parmi les meilleurs pointeurs de la ligue.`, `${nom(vedette)} totalise déjà ${pl(Eng.pts(vedette.s), 'point')} en ${pl(vedette.s[0], 'match')}.`, `La course aux pointeurs passe par ${nom(vedette)} et ses ${pl(Eng.pts(vedette.s), 'point')}.`]), un('ligueB', ['Ses adversaires cherchent encore la recette pour le ralentir.', 'Les entraîneurs rivaux avouent ajuster leurs trios pour lui.', 'À ce rythme, les trophées individuels sont à sa portée.', '« Il voit le jeu deux secondes avant les autres », dit un défenseur.'])] }; } });
    const a = pick(autres), b2 = pick(autres.filter(t => t !== a)), pa = pick(Eng.roster(S, a.id).filter(p => p.p !== 'G' && Eng.ovr(p) >= 72));
    if (pa) L2.push({ cle: 'echange' + pa.i, genre: 'Rumeur', ecrire: () => ({ titre: un('echT', [`${a.city} et ${b2.city} en discussion ?`, `${pa.l} dans la mire ${de(b2.city)}`, `Ça jase entre ${a.city} et ${b2.city}`, `${a.city} prêt à écouter pour ${pa.l} ?`, `Le téléphone sonne pour ${pa.l}`]), corps: [un('echA', [`Le nom ${de(nom(pa))} circule avec insistance. ${b2.city} chercherait à ajouter de la profondeur.`, `Un dépisteur ${de(b2.city)} aurait vu ${nom(pa)} jouer plus d’une fois ce mois-ci.`, `${b2.city} aurait un intérêt réel pour ${nom(pa)}, sans offre officielle.`, `Les dirigeants ${de(a.city)} auraient reçu des appels au sujet ${de(nom(pa))}.`, `${b2.city} aurait demandé à ${a.city} le prix de ${nom(pa)}.`, `Des sources placent ${nom(pa)} au cœur de pourparlers avec ${b2.city}.`]), `${un('echB', ['Le prix demandé serait élevé, et rien n’indique qu’une entente soit proche.', 'Il faudrait un espoir et un choix pour faire bouger les choses.', 'Les discussions n’en seraient qu’à leurs débuts.', 'Le plafond salarial complique l’affaire.'])} ${prudence()}`] }) });
    return L2;
  }
  function entreMatchs(S) {
    S.vus ||= [];
    // Une fois la date limite passée, plus de rumeurs d'échange
    const ouvert = (typeof Trade !== 'undefined' ? Trade : require('./trade.js')).ouvert(S);
    const libres = sujets(S).filter(a => !S.vus.includes(a.cle) && (ouvert || a.genre !== 'Rumeur'));
    if (!libres.length) return null;
    // On évite de reparler du même genre deux fois de suite, puis on écrit le texte
    const autres = libres.filter(a => a.genre !== S.art?.[0]?.genre), a = pick(autres.length ? autres : libres);
    S.vus.push(a.cle); if (S.vus.length > 40) S.vus.shift();
    const { ecrire, ...reste } = a;
    return publier(S, { ...reste, ...(ecrire ? ecrire() : {}) });
  }

  /* Avance d'une journée et écrit les articles qui en découlent. */
  function jouer(S, live) {
    const ph = S.ph, r = S.r, out = Eng.finishDay(S, live);
    for (const t of Eng.humains(S)) Eng.chez(S, t, () => {
      const b = out.find(z => z.h === S.me || z.a === S.me);
      if (b) {
        if (ph === 'season') match(S, b, ['s', r, b.h]);
        else { const i = S.po.flat().findIndex(s => s.g.includes(b)); match(S, b, ['p', i, S.po.flat()[i].g.indexOf(b)]); }
      }
    });
    Entr.apres(S, out);
    for (const t of Eng.humains(S)) Eng.chez(S, t, () => {
      (typeof Chronique !== 'undefined' ? Chronique : require('./chronique.js')).apres(S);
      (typeof Carriere !== 'undefined' ? Carriere : require('./carriere.js')).verifier(S);
      (typeof Dehors !== 'undefined' ? Dehors : require('./dehors.js')).jour(S);
    });
    if (ph === 'season') for (const p of Cont.magasiner(S)) note(S, `${S.teams[p.t].city} met sous contrat l’agent libre ${p.f} ${p.l}.`);
    if (S.ph === 'season' && R() < .4) entreMatchs(S);
    if (ph !== 'done' && S.ph === 'done') { const c = S.teams[S.champ]; if (S.champ === S.me) publier(S, { genre: 'Séries', ...(typeof Coupe !== 'undefined' ? Coupe : require('./coupe.js')).article(S) }); else publier(S, { genre: 'Séries', titre: `${c.city} soulève la Coupe War Room`, corps: [`La saison est terminée : ${c.city} trône au sommet de la ligue.`, `La fête risque de durer une bonne partie de l’été.`] }); }
    return out;
  }
  const note = (S, x) => { S.news.unshift([S.d, x, S.me]); S.news.length = Math.min(S.news.length, 40); };
  /* ---------- Le cahier d’avant-saison, comme dans un journal sportif ---------- */
  function avantSaison(S) {
    if (S.ph !== 'season' || S.r !== 0 || S.avantS === S.yr) return 0;
    S.avantS = S.yr;
    const ville = t => S.teams[t].city, ovr = p => Math.round(Eng.ovr(p));
    const actifs = S.P.filter(p => p.t >= 0), meilleurs = l => [...l].sort((a, b) => Eng.ovr(b) - Eng.ovr(a));
    // Une seule mesure pour le classement prévu et les forces par position : les meilleurs à chaque poste
    const groupes = [['à l’attaque', p => p.p !== 'D' && p.p !== 'G', 12], ['en défense', p => p.p === 'D', 6], ['devant le filet', p => p.p === 'G', 2]];
    const note = (t, [, f, k]) => { const l = meilleurs(actifs.filter(p => p.t === t && f(p))).slice(0, k); return l.reduce((s, p) => s + Eng.ovr(p), 0) / (l.length || 1); };
    const force = S.teams.map(t => ({ t: t.id, conf: t.conf, f: note(t.id, groupes[0]) * .55 + note(t.id, groupes[1]) * .3 + note(t.id, groupes[2]) * .15 })).sort((a, b) => b.f - a.f);
    const rang = force.findIndex(x => x.t === S.me) + 1, confs = [...new Set(force.map(x => x.conf))].sort();
    const poste = groupes.map(g => ({ nom: g[0], rang: 1 + S.teams.filter(t => note(t.id, g) > note(S.me, g)).length })).sort((a, b) => a.rang - b.rang);
    const miens = meilleurs(actifs.filter(p => p.t === S.me)), jeunes = actifs.filter(p => p.age <= 21 && p.pot).sort((a, b) => b.pot - a.pot || Eng.ovr(b) - Eng.ovr(a)).slice(0, 3);
    const mouv = S.mouv?.yr === S.yr ? S.mouv.l : S.jf?.yr === S.yr ? S.jf.fil.filter(x => /embauche|choisit/.test(x.texte)).slice(0, 5).map(x => x.texte) : [];
    const cahier = [
      { titre: `Nos pronostics : ${ville(force[0].t)} grand favori`, corps: [
        ...confs.map(c => `Association ${Eng.ASSOCIATIONS[c] ?? c} : ${force.filter(x => x.conf === c).slice(0, 8).map((x, i) => `${i + 1}. ${ville(x.t)}`).join(', ')}.`),
        `Notre finale : ${confs.map(c => ville(force.find(x => x.conf === c).t)).join(' contre ')}. Champion prédit : ${ville(force[0].t)}.`,
        `En queue de peloton, on voit ${force.slice(-3).reverse().map(x => ville(x.t)).join(', ')}.`] },
      { titre: `${ville(S.me)} : notre prédiction, ${rangs(rang)} au classement`, corps: [
        rang <= 8 ? 'Sur papier, c’est un prétendant. Tout autre résultat qu’un long printemps serait une déception.' : rang <= 16 ? 'Une place en séries est à portée, à condition que les meilleurs restent en santé.' : rang <= 24 ? 'La marche est haute. Il faudra des surprises pour se rendre en séries.' : 'Année de reconstruction : on surveillera surtout les progrès des jeunes.',
        `La force du club : ${poste[0].nom} (${rangs(poste[0].rang)} de la ligue). Le point à surveiller : ${poste[2].nom} (${rangs(poste[2].rang)}).`,
        `Les visages de l’équipe : ${miens.slice(0, 3).map(p => `${nom(p)} (${ovr(p)})`).join(', ')}.`,
        ...(S.obj?.texte ? [`${S.obj.dit ? 'L’objectif annoncé par le directeur général' : 'L’objectif fixé par le propriétaire'} : ${S.obj.texte.toLowerCase()}.`] : [])] },
      { titre: 'Les dix joueurs à surveiller cette saison', corps: [
        ...meilleurs(actifs).slice(0, 10).map((p, i) => `${i + 1}. ${nom(p)} — ${ville(p.t)}, ${ovr(p)}`),
        ...(jeunes.length ? ['Du côté des jeunes :', ...jeunes.map(p => `${nom(p)} — ${ville(p.t)}, ${p.age} ans`)] : [])] },
      ...(mouv.length ? [{ titre: 'Les meilleurs coups de la saison morte', corps: mouv }] : []),
    ];
    // Publiés à rebours : les pronostics se retrouvent à la une
    cahier.reverse().forEach(a => publier(S, { genre: 'Avant-saison', ...a }));
    return cahier.length;
  }
  return { avantSaison, varie, jouer, match, entreMatchs, sujets, publier, note, nommes };
})();
if (typeof module !== 'undefined') module.exports = News;
