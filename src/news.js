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
  function match(S, b, ref) {
    const k = b.h === S.me ? 0 : 1, adv = k ? b.h : b.a, moi = S.teams[S.me], eux = S.teams[adv];
    const pour = b.s[k], contre = b.s[1 - k], gagne = pour > contre, lieu = k === 0 ? 'à domicile' : 'sur la route';
    const P = i => S.P[i], buts = [...b.go].sort((x, y) => x[1] - y[1] || x[2] - y[2]);
    let m = 0, t = 0, pireRetard = 0, plusGrosseAvance = 0;
    for (const g of buts) { g[0] === k ? m++ : t++; pireRetard = Math.max(pireRetard, t - m); plusGrosseAvance = Math.max(plusGrosseAvance, m - t); }
    const fin = b.x === 'TB' ? ' en tirs de barrage' : b.x ? ' en prolongation' : '';
    const score = `${Math.max(pour, contre)}-${Math.min(pour, contre)}`;
    const arrets = j => sum(b.sog[1 - j]) - buts.filter(g => g[0] !== j).length;
    const points = {};
    buts.filter(g => g[0] === k).forEach(g => [g[3], g[4], g[5]].forEach((i, n) => { if (i >= 0) { points[i] ||= [0, 0]; points[i][n ? 1 : 0]++; } }));
    const vedette = Object.entries(points).sort((x, y) => (y[1][0] * 1.5 + y[1][1]) - (x[1][0] * 1.5 + x[1][1]))[0];
    const gardien = P(b.g[k]), sauve = arrets(k);

    // La manchette la moins vue : jamais deux fois la même tant qu'il en reste d'autres
    const frais = l => { const vus = (S.art || []).map(a => a.titre), neufs = l.filter(t => !vus.includes(t)); return neufs.length ? pick(neufs) : l.reduce((m, t) => vus.indexOf(t) > vus.indexOf(m) ? t : m); };
    let titre;
    if (gagne && contre === 0) titre = frais([`${gardien.l} ferme la porte à ${eux.city}`, `Blanchissage : ${moi.city} ne concède rien`, `${gardien.l} transforme son filet en coffre-fort`, `Soirée parfaite pour ${gardien.l}`, `Zéro au tableau pour ${eux.city}`, `Rien ne passe : ${gardien.l} signe le jeu blanc`, `${eux.city} repart les mains vides`]);
    else if (gagne && pireRetard >= 2) titre = frais([`La grande remontée ${de(moi.city)}`, `${moi.city} revient de loin et surprend ${eux.city}`, `Jamais mort : ${moi.city} renverse ${eux.city}`, `${moi.city} tire les marrons du feu`, `De l’abîme à la victoire`, `${eux.city} tenait le match, ${moi.city} le lui arrache`, `Le banc ${de(moi.city)} a refusé d’abdiquer`]);
    else if (gagne && b.x) titre = frais([`${moi.city} arrache la victoire${fin}`, `Au bout du suspense, ${moi.city} a le dernier mot`, `${moi.city} tranche le débat${fin}`, `Une victoire à l’arraché contre ${eux.city}`]);
    else if (gagne && pour - contre >= 3) titre = frais([`${moi.city} écrase ${eux.city} ${score}`, `${moi.city} fait la fête contre ${eux.city}`, `Sans réplique : ${score} pour ${moi.city}`, `Les gâchettes ${de(moi.city)} se déchaînent`, `Festival offensif : ${moi.city} en mène large`, `${eux.city} n’a jamais vu venir la tempête`, `Démonstration ${de(moi.city)}, ${score}`]);
    else if (gagne) titre = frais([`${moi.city} tient bon contre ${eux.city}`, `Victoire de caractère ${de(moi.city)}`, `${moi.city} protège son avance jusqu’au bout`, `Un but d’écart suffit à ${moi.city}`, `${eux.city} pousse, ${moi.city} résiste`, `Deux points arrachés par ${moi.city}`, `${moi.city} fait juste assez contre ${eux.city}`, `Du travail propre signé ${moi.city}`, `${moi.city} ferme les livres devant ${eux.city}`, `${moi.city} sort vainqueur d’un duel serré`]);
    else if (plusGrosseAvance >= 2) titre = frais([`${moi.city} échappe une avance de ${plusGrosseAvance} buts`, `Effondrement : ${eux.city} renverse ${moi.city}`, `L’avance fond, ${moi.city} rentre bredouille`, `${moi.city} laisse filer un match gagné`]);
    else if (b.x) titre = frais([`${moi.city} se contente d’un point`, `Crève-cœur${fin} contre ${eux.city}`, `${eux.city} a le dernier mot${fin}`, `Si près, mais ${moi.city} tombe${fin}`]);
    else if (contre - pour >= 3) titre = frais([`Soirée à oublier pour ${moi.city}`, `${moi.city} n’y était tout simplement pas`, `À jeter : ${moi.city} plie contre ${eux.city}`, `${eux.city} s’amuse aux dépens de ${moi.city}`, `${eux.city} donne une leçon à ${moi.city}`, `${moi.city} débordé de tous les côtés`, `Revers cinglant de ${score}`]);
    else titre = frais([`${moi.city} manque de souffle contre ${eux.city}`, `Si près du but : ${moi.city} s’incline`, `${eux.city} trouve la faille`, `Il a manqué un but à ${moi.city}`, `${moi.city} s’arrête à un but`, `${eux.city} avait la réponse`, `${moi.city} frappe un mur à ${eux.city}`, `La marche était haute pour ${moi.city}`, `${eux.city} repart avec les deux points`]);

    const corps = [];
    corps.push(`${moi.city} ${gagne ? 'l’a emporté' : 'a baissé pavillon'} ${score}${fin} ${lieu} contre ${eux.city}. ${gagne ? varie(S, 'fete', ['Les partisans pouvaient rentrer le sourire aux lèvres.', 'Le vestiaire avait le cœur à la fête.', 'La musique jouait fort après la sirène.', 'Voilà deux points qui font du bien au moral.', 'La foule en a eu pour son argent.', 'Le genre de soirée qui soude un groupe.']) : varie(S, 'deuil', ['Le silence pesait lourd dans le vestiaire.', 'Voilà le genre de soirée qui fait jaser sur les lignes ouvertes.', 'Les visages étaient longs à la sortie.', 'Personne ne s’est attardé devant les micros.', 'Il faudra tourner la page rapidement.', 'La soirée a laissé un goût amer.'])}`);
    const recit = [];
    if (buts.length) recit.push(`${nom(P(buts[0][3]))} a ouvert la marque ${quand(buts[0])} pour ${buts[0][0] === k ? moi.city : eux.city}.`);
    if (pireRetard >= 2 && gagne) recit.push(`Menés par ${but(pireRetard)}, les hommes ${de(moi.city)} n’ont jamais lâché.`);
    if (plusGrosseAvance >= 2 && !gagne) recit.push(`Avec ${but(plusGrosseAvance)} d’avance, la soirée semblait pourtant dans la poche.`);
    const dernier = buts[buts.length - 1];
    if (b.x === 'P' && dernier) recit.push(`${nom(P(dernier[3]))} a mis fin au débat ${quand(dernier)}.`);
    recit.push(`Au chapitre des tirs, c’est ${sum(b.sog[k])} contre ${sum(b.sog[1 - k])}${b.pp[k][1] ? `, et l’avantage numérique ${b.pp[k][0] ? `a frappé ${b.pp[k][0]} fois en ${pl(b.pp[k][1], 'occasion')}` : `a été blanchi en ${pl(b.pp[k][1], 'occasion')}`}` : ''}.`);
    corps.push(recit.join(' '));
    if (vedette && vedette[1][0] + vedette[1][1] >= 2) corps.push(`${nom(P(+vedette[0]))} s’est illustré avec ${[vedette[1][0] && but(vedette[1][0]), vedette[1][1] && pl(vedette[1][1], 'mention') + ' d’aide'].filter(Boolean).join(' et ')}. « ${varie(S, 'vedette', ['La rondelle me suivait ce soir, mais ce sont mes compagnons de trio qui ont fait le travail.', 'On s’est parlé entre deux périodes et tout le monde a répondu.', 'Je vais prendre les points, mais c’est le résultat qui compte.', 'Quand les jambes sont là, le reste suit.', 'J’ai gardé ça simple : au filet et on verra.', 'Ça faisait un moment que je cherchais ce déclic.', 'Mes passeurs ont tout fait, j’avais juste à pousser la rondelle.'])} »`);
    if (sauve >= 30 || (gagne && contre <= 1)) corps.push(`Devant le filet, ${nom(gardien)} a repoussé ${pl(sauve, 'tir')}${gagne ? ' et mérite une bonne part du crédit' : ', sans obtenir l’appui nécessaire'}.`);
    else if (!gagne && contre >= 5) corps.push(`${nom(gardien)} a accordé ${but(contre)}. La défensive devant lui n’a pas aidé sa cause.`);

    const TB = Eng.table(S), rang = TB.findIndex(x => x.t === S.me), x = TB[rang];
    if (ref[0] === 's') {
      let serie = 0; while (serie < x.f.length && x.f[x.f.length - 1 - serie] === (gagne ? 'V' : 'D')) serie++;
      corps.push(`${moi.city} montre maintenant une fiche de ${x.w}-${x.l}-${x.o}, au ${rangs(rang + 1)} rang.${serie >= 3 ? ` C’est ${gagne ? 'une ' + serie + 'e victoire' : 'un ' + serie + 'e revers'} de suite.` : ''} « ${gagne ? varie(S, 'coachv', ['On ne s’emballe pas, il reste beaucoup de hockey', 'C’est le genre d’effort qu’on veut voir chaque soir', 'On a respecté le plan pendant soixante minutes', 'Les détails étaient là, c’est ce qui me plaît', 'Tout le monde a tiré dans le même sens', 'Je retiens surtout notre repli défensif']) : varie(S, 'coachd', ['Ce n’est pas acceptable, et les gars le savent', 'On va regarder la vidéo et corriger ça', 'On s’est battus nous-mêmes avec des erreurs évitables', 'Il y a du bon, mais pas pendant assez longtemps', 'La compétition pour les rondelles libres, on l’a perdue', 'Pas d’excuses : on doit être meilleurs'])} », a commenté l’entraîneur.`);
    } else {
      const s = S.po.flat()[ref[1]], mien = s.w[s.a === S.me ? 0 : 1], leur = s.w[s.a === S.me ? 1 : 0];
      corps.push(mien === 4 ? `La série est réglée : ${moi.city} élimine ${eux.city} ${mien}-${leur}.` : leur === 4 ? `C’est la fin de la route : ${eux.city} remporte la série ${leur}-${mien}.` : `La série 4 de 7 est maintenant à ${mien}-${leur} du point de vue ${de(moi.city)}.`);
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
    const benches = joueurs.filter(p => !habilles.has(p.i) && !p.inj && Eng.ovr(p) >= 68);
    if (benches.length && gp >= 4) { const p = pick(benches), t = pick(autres); L2.push({ cle: 'banc' + p.i, joueur: p.i, equipe: t.id, genre: 'Rumeur', ecrire: () => ({ titre: un('bancT', [`${p.l} s’impatiente dans les gradins`, `Quel avenir pour ${p.l} ?`, `${p.l} voudrait du temps de glace`, `Le cas ${p.l} reste entier`]), corps: [un('bancA', [`Laissé de côté, ${nom(p)} aimerait jouer. Son entourage ne s’en cache plus.`, `${nom(p)} regarde les matchs d’en haut et trouve le temps long.`, `Encore une soirée en complet-cravate pour ${nom(p)}.`]), `${un('bancB', [`${t.city} serait à la recherche de renfort à sa position et pourrait tendre la perche.`, `Son agent aurait sondé quelques clubs, dont ${t.city}.`, `${t.city} suit le dossier de près.`])} ${prudence()}`] }) }); }
    const [g1, g2] = L.G.map(P);
    if (g2.s[0] >= 3 && g1.s[0] >= 3 && Eng.sv(g2.s) > Eng.sv(g1.s) + .012) L2.push({ cle: 'filet' + Math.floor(gp / 10), genre: 'Débat', ecrire: () => ({ titre: un('filetT', [`Controverse devant le filet : ${g2.l} ou ${g1.l} ?`, `${g2.l} pousse ${g1.l} dans le dos`, `Qui doit garder le filet à ${moi.city} ?`]), corps: [un('filetA', [`Le numéro 2, ${nom(g2)}, présente de meilleurs chiffres que le partant. Les lignes ouvertes ont déjà tranché.`, `Les chiffres de ${nom(g2)} surpassent ceux de ${nom(g1)}, et ça se remarque.`]), un('filetB', ['L’entraîneur refuse de mordre : « J’ai deux bons gardiens, c’est un beau problème. »', '« La compétition les rend meilleurs », soutient l’entraîneur des gardiens.', 'La réponse viendra sans doute de la prochaine sortie.'])] }) });
    const uses = joueurs.filter(p => habilles.has(p.i) && !p.inj && p.c < 65);
    if (uses.length) { const p = pick(uses); L2.push({ cle: 'use' + p.i, genre: 'Dossier', ecrire: () => ({ titre: un('useT', [`${p.l} roule sur les réserves`, `Le réservoir de ${p.l} se vide`, `${p.l} aurait besoin de souffler`]), corps: [`À ${Math.round(p.c)} % de sa forme, ${nom(p)} paie le prix d’un calendrier chargé.`, un('useB', ['Le préparateur physique recommanderait une soirée de congé avant qu’un petit bobo en devienne un gros.', 'Ses minutes pourraient être réduites au prochain match.', 'Lui jure que tout va bien ; ses coups de patin disent autre chose.'])] }) }); }
    joueurs.filter(p => p.inj >= 10).forEach(p => L2.push({ cle: 'blesse' + p.i, genre: 'Infirmerie', ecrire: () => ({ titre: un('blesseT', [`${p.l} au rancart : qui prendra la relève ?`, `Coup dur : ${p.l} sur le carreau`, `${moi.city} devra faire sans ${p.l}`, `L’absence de ${p.l} force des changements`, `${p.l} à l’infirmerie pour un moment`]), corps: [un('blesseA', [`${nom(p)} (${p.iw}) doit s’absenter encore environ ${pl(p.inj, 'jour')}.`, `Diagnostic pour ${nom(p)} : ${p.iw}. Retour prévu dans environ ${pl(p.inj, 'jour')}.`, `Il faudra patienter environ ${pl(p.inj, 'jour')} avant de revoir ${nom(p)} (${p.iw}).`]), un('blesseB', ['Un trou à combler, et une occasion en or pour un réserviste qui attendait son tour.', 'Les trios seront brassés en son absence.', 'Le vestiaire promet de serrer les rangs.', 'La direction dit ne pas vouloir précipiter son retour.'])] }) }));
    const vedettes = S.P.filter(p => p.t >= 0 && p.t !== S.me && p.p !== 'G' && p.s[0] >= 5).sort((a, b) => Eng.pts(b.s) - Eng.pts(a.s)).slice(0, 5), vedette = vedettes.length && pick(vedettes);
    if (vedette) L2.push({ cle: 'ligue' + vedette.i + '-' + Math.floor(gp / 10), genre: 'Autour de la ligue', ecrire: () => { const v = S.teams[vedette.t].city; return { titre: un('ligueT', [`${vedette.l} fait la loi à ${v}`, `${vedette.l} affole les compteurs`, `À ${v}, tout passe par ${vedette.l}`, `${vedette.l}, le cauchemar des gardiens`, `Le numéro que ${vedette.l} donne à ${v}`]), corps: [un('ligueA', [`Avec ${pl(Eng.pts(vedette.s), 'point')}, ${nom(vedette)} est parmi les meilleurs pointeurs de la ligue.`, `${nom(vedette)} totalise déjà ${pl(Eng.pts(vedette.s), 'point')} en ${pl(vedette.s[0], 'match')}.`, `La course aux pointeurs passe par ${nom(vedette)} et ses ${pl(Eng.pts(vedette.s), 'point')}.`]), un('ligueB', ['Ses adversaires cherchent encore la recette pour le ralentir.', 'Les entraîneurs rivaux avouent ajuster leurs trios pour lui.', 'À ce rythme, les trophées individuels sont à sa portée.', '« Il voit le jeu deux secondes avant les autres », dit un défenseur.'])] }; } });
    const a = pick(autres), b2 = pick(autres.filter(t => t !== a)), pa = pick(Eng.roster(S, a.id).filter(p => p.p !== 'G' && Eng.ovr(p) >= 72));
    if (pa) L2.push({ cle: 'echange' + pa.i, genre: 'Rumeur', ecrire: () => ({ titre: un('echT', [`${a.city} et ${b2.city} en discussion ?`, `${pa.l} dans la mire ${de(b2.city)}`, `Ça jase entre ${a.city} et ${b2.city}`, `${a.city} prêt à écouter pour ${pa.l} ?`, `Le téléphone sonne pour ${pa.l}`]), corps: [un('echA', [`Le nom ${de(nom(pa))} circule avec insistance. ${b2.city} chercherait à ajouter de la profondeur.`, `${b2.city} aurait demandé à ${a.city} le prix de ${nom(pa)}.`, `Des sources placent ${nom(pa)} au cœur de pourparlers avec ${b2.city}.`]), `${un('echB', ['Le prix demandé serait élevé, et rien n’indique qu’une entente soit proche.', 'Il faudrait un espoir et un choix pour faire bouger les choses.', 'Les discussions n’en seraient qu’à leurs débuts.', 'Le plafond salarial complique l’affaire.'])} ${prudence()}`] }) });
    return L2;
  }
  function entreMatchs(S) {
    S.vus ||= [];
    const libres = sujets(S).filter(a => !S.vus.includes(a.cle));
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
    });
    if (ph === 'season') for (const p of Cont.magasiner(S)) note(S, `${S.teams[p.t].city} met sous contrat l’agent libre ${p.f} ${p.l}.`);
    if (S.ph === 'season' && R() < .4) entreMatchs(S);
    if (ph !== 'done' && S.ph === 'done') { const c = S.teams[S.champ]; publier(S, { genre: 'Séries', titre: `${c.city} soulève la Coupe War Room`, corps: [`La saison est terminée : ${c.city} trône au sommet de la ligue.`, `La fête risque de durer une bonne partie de l’été.`] }); }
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
        ...(S.obj?.texte ? [`L’objectif fixé par le propriétaire : ${S.obj.texte.toLowerCase()}.`] : [])] },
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
