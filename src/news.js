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
    S.art.unshift({ ...a, joueurs: nommes(S, (a.corps || []).join(' ')), id: S.nArt, d: S.d, by, media, lu: false });
    S.art.length = Math.min(S.art.length, 30);
    return S.art[0];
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
    if (gagne && contre === 0) titre = frais([`${gardien.l} ferme la porte à ${eux.city}`, `Blanchissage : ${moi.city} ne concède rien`, `Rien ne passe : ${gardien.l} signe le jeu blanc`, `${eux.city} repart les mains vides`]);
    else if (gagne && pireRetard >= 2) titre = frais([`La grande remontée ${de(moi.city)}`, `${moi.city} revient de loin et surprend ${eux.city}`, `Jamais mort : ${moi.city} renverse ${eux.city}`, `Le banc ${de(moi.city)} a refusé d’abdiquer`]);
    else if (gagne && b.x) titre = frais([`${moi.city} arrache la victoire${fin}`, `Au bout du suspense, ${moi.city} a le dernier mot`, `${moi.city} tranche le débat${fin}`, `Une victoire à l’arraché contre ${eux.city}`]);
    else if (gagne && pour - contre >= 3) titre = frais([`${moi.city} écrase ${eux.city} ${score}`, `Festival offensif : ${moi.city} en mène large`, `${eux.city} n’a jamais vu venir la tempête`, `Démonstration ${de(moi.city)}, ${score}`]);
    else if (gagne) titre = frais([`${moi.city} tient bon contre ${eux.city}`, `Victoire de caractère ${de(moi.city)}`, `${moi.city} protège son avance jusqu’au bout`, `Un but d’écart suffit à ${moi.city}`, `${eux.city} pousse, ${moi.city} résiste`, `Deux points arrachés par ${moi.city}`]);
    else if (plusGrosseAvance >= 2) titre = frais([`${moi.city} échappe une avance de ${plusGrosseAvance} buts`, `Effondrement : ${eux.city} renverse ${moi.city}`, `L’avance fond, ${moi.city} rentre bredouille`, `${moi.city} laisse filer un match gagné`]);
    else if (b.x) titre = frais([`${moi.city} se contente d’un point`, `Crève-cœur${fin} contre ${eux.city}`, `${eux.city} a le dernier mot${fin}`, `Si près, mais ${moi.city} tombe${fin}`]);
    else if (contre - pour >= 3) titre = frais([`Soirée à oublier pour ${moi.city}`, `${eux.city} donne une leçon à ${moi.city}`, `${moi.city} débordé de tous les côtés`, `Revers cinglant de ${score}`]);
    else titre = frais([`${moi.city} manque de souffle contre ${eux.city}`, `Si près du but : ${moi.city} s’incline`, `${eux.city} trouve la faille`, `Il a manqué un but à ${moi.city}`, `${moi.city} s’arrête à un but`, `${eux.city} avait la réponse`]);

    const corps = [];
    corps.push(`${moi.city} ${gagne ? 'l’a emporté' : 'a baissé pavillon'} ${score}${fin} ${lieu} contre ${eux.city}. ${gagne ? pick(['Les partisans pouvaient rentrer le sourire aux lèvres.', 'Le vestiaire avait le cœur à la fête.']) : pick(['Le silence pesait lourd dans le vestiaire.', 'Voilà le genre de soirée qui fait jaser sur les lignes ouvertes.'])}`);
    const recit = [];
    if (buts.length) recit.push(`${nom(P(buts[0][3]))} a ouvert la marque ${quand(buts[0])} pour ${buts[0][0] === k ? moi.city : eux.city}.`);
    if (pireRetard >= 2 && gagne) recit.push(`Menés par ${but(pireRetard)}, les hommes ${de(moi.city)} n’ont jamais lâché.`);
    if (plusGrosseAvance >= 2 && !gagne) recit.push(`Avec ${but(plusGrosseAvance)} d’avance, la soirée semblait pourtant dans la poche.`);
    const dernier = buts[buts.length - 1];
    if (b.x === 'P' && dernier) recit.push(`${nom(P(dernier[3]))} a mis fin au débat ${quand(dernier)}.`);
    recit.push(`Au chapitre des tirs, c’est ${sum(b.sog[k])} contre ${sum(b.sog[1 - k])}${b.pp[k][1] ? `, et l’avantage numérique ${b.pp[k][0] ? `a frappé ${b.pp[k][0]} fois en ${pl(b.pp[k][1], 'occasion')}` : `a été blanchi en ${pl(b.pp[k][1], 'occasion')}`}` : ''}.`);
    corps.push(recit.join(' '));
    if (vedette && vedette[1][0] + vedette[1][1] >= 2) corps.push(`${nom(P(+vedette[0]))} s’est illustré avec ${[vedette[1][0] && but(vedette[1][0]), vedette[1][1] && pl(vedette[1][1], 'mention') + ' d’aide'].filter(Boolean).join(' et ')}. « ${pick(['La rondelle me suivait ce soir, mais ce sont mes compagnons de trio qui ont fait le travail.', 'On s’est parlé entre deux périodes et tout le monde a répondu.', 'Je vais prendre les points, mais c’est le résultat qui compte.'])} »`);
    if (sauve >= 30 || (gagne && contre <= 1)) corps.push(`Devant le filet, ${nom(gardien)} a repoussé ${pl(sauve, 'tir')}${gagne ? ' et mérite une bonne part du crédit' : ', sans obtenir l’appui nécessaire'}.`);
    else if (!gagne && contre >= 5) corps.push(`${nom(gardien)} a accordé ${but(contre)}. La défensive devant lui n’a pas aidé sa cause.`);

    const TB = Eng.table(S), rang = TB.findIndex(x => x.t === S.me), x = TB[rang];
    if (ref[0] === 's') {
      let serie = 0; while (serie < x.f.length && x.f[x.f.length - 1 - serie] === (gagne ? 'V' : 'D')) serie++;
      corps.push(`${moi.city} montre maintenant une fiche de ${x.w}-${x.l}-${x.o}, au ${rangs(rang + 1)} rang.${serie >= 3 ? ` C’est ${gagne ? 'une ' + serie + 'e victoire' : 'un ' + serie + 'e revers'} de suite.` : ''} « ${gagne ? pick(['On ne s’emballe pas, il reste beaucoup de hockey', 'C’est le genre d’effort qu’on veut voir chaque soir']) : pick(['Ce n’est pas acceptable, et les gars le savent', 'On va regarder la vidéo et corriger ça'])} », a commenté l’entraîneur.`);
    } else {
      const s = S.po.flat()[ref[1]], mien = s.w[s.a === S.me ? 0 : 1], leur = s.w[s.a === S.me ? 1 : 0];
      corps.push(mien === 4 ? `La série est réglée : ${moi.city} élimine ${eux.city} ${mien}-${leur}.` : leur === 4 ? `C’est la fin de la route : ${eux.city} remporte la série ${leur}-${mien}.` : `La série 4 de 7 est maintenant à ${mien}-${leur} du point de vue ${de(moi.city)}.`);
    }
    return publier(S, { genre: 'Match', titre, corps, ref });
  }

  /* ---------- Entre les matchs : rumeurs et dossiers ---------- */
  function sujets(S) {
    const moi = S.teams[S.me], L = moi.L, P = i => S.P[i], autres = S.teams.filter(t => t.id !== S.me);
    const joueurs = Eng.roster(S, S.me), habilles = new Set([...L.F.flat(), ...L.D.flat(), ...L.G]);
    const TB = Eng.table(S), x = TB.find(z => z.t === S.me), gp = x.gp, f = x.f.join('');
    const prudence = 'Aucune des deux organisations n’a voulu commenter.';
    const L2 = [];
    const froids = joueurs.filter(p => p.p !== 'G' && gp >= 6 && Eng.ovr(p) >= 80 && Eng.pts(p.s) / Math.max(1, p.s[0]) < .35);
    if (froids.length) { const p = pick(froids), t = pick(autres); L2.push({ cle: 'froid' + p.i, joueur: p.i, equipe: t.id, genre: 'Rumeur', titre: `${p.l} sur le marché ? ${t.city} serait aux aguets`, corps: [`Avec ${pl(Eng.pts(p.s), 'point')} en ${pl(p.s[0], 'match')}, ${nom(p)} ne produit pas à la hauteur des attentes, et ça commence à jaser.`, `Selon nos informations, ${t.city} aurait pris des nouvelles. « À ce prix-là, c’est le genre de pari qu’on regarde », nous glisse une source. ${prudence}`] }); }
    const chauds = joueurs.filter(p => p.p !== 'G' && p.s[0] >= 6 && Eng.pts(p.s) / p.s[0] >= 1);
    if (chauds.length) { const p = pick(chauds); L2.push({ cle: 'chaud' + p.i, genre: 'Dossier', titre: `${p.l}, l’homme de l’heure ${de(moi.city)}`, corps: [`${pl(Eng.pts(p.s), 'point')} en ${pl(p.s[0], 'match')} : à ${p.age} ans, ${nom(p)} joue le meilleur hockey de l’équipe.`, `Les dépisteurs adverses ont commencé à préparer un plan juste pour lui. « Il faut lui enlever du temps et de l’espace », résume un entraîneur rival.`] }); }
    if (/DDD$/.test(f.replace(/P/g, 'D'))) L2.push({ cle: 'crise' + Math.floor(gp / 8), genre: 'Rumeur', titre: `La soupe est chaude à ${moi.city}`, corps: [`Les revers s’accumulent et la patience des partisans s’use. Certains réclament déjà un grand ménage.`, `Dans les coulisses, on dit que la direction écoute les offres sur plus d’un vétéran. « Personne n’est intouchable en ce moment », avance une source près de l’équipe.`] });
    if (/VVV$/.test(f)) L2.push({ cle: 'elan' + Math.floor(gp / 8), genre: 'Dossier', titre: `${moi.city} s’enflamme et la ville embarque`, corps: [`Trois victoires de suite et plus : les billets s’envolent et les chandails sortent des placards.`, `« On sent quelque chose », confie un joueur. Reste à voir si l’élan survivra au prochain voyage.`] });
    const benches = joueurs.filter(p => !habilles.has(p.i) && !p.inj && Eng.ovr(p) >= 68);
    if (benches.length && gp >= 4) { const p = pick(benches), t = pick(autres); L2.push({ cle: 'banc' + p.i, joueur: p.i, equipe: t.id, genre: 'Rumeur', titre: `${p.l} s’impatiente dans les gradins`, corps: [`Laissé de côté, ${nom(p)} aimerait jouer. Son entourage ne s’en cache plus.`, `${t.city} serait à la recherche de renfort à sa position et pourrait tendre la perche. ${prudence}`] }); }
    const [g1, g2] = L.G.map(P);
    if (g2.s[0] >= 3 && g1.s[0] >= 3 && Eng.sv(g2.s) > Eng.sv(g1.s) + .012) L2.push({ cle: 'filet' + Math.floor(gp / 10), genre: 'Débat', titre: `Controverse devant le filet : ${g2.l} ou ${g1.l} ?`, corps: [`Le numéro 2, ${nom(g2)}, présente de meilleurs chiffres que le partant. Les lignes ouvertes ont déjà tranché.`, `L’entraîneur refuse de mordre : « J’ai deux bons gardiens, c’est un beau problème. »`] });
    const uses = joueurs.filter(p => habilles.has(p.i) && !p.inj && p.c < 65);
    if (uses.length) { const p = pick(uses); L2.push({ cle: 'use' + p.i, genre: 'Dossier', titre: `${p.l} roule sur les réserves`, corps: [`À ${Math.round(p.c)} % de sa forme, ${nom(p)} paie le prix d’un calendrier chargé.`, `Le préparateur physique recommanderait une soirée de congé avant qu’un petit bobo en devienne un gros.`] }); }
    joueurs.filter(p => p.inj >= 10).forEach(p => L2.push({ cle: 'blesse' + p.i, genre: 'Infirmerie', titre: `${p.l} au rancart : qui prendra la relève ?`, corps: [`${nom(p)} (${p.iw}) doit s’absenter encore environ ${pl(p.inj, 'jour')}.`, `Un trou à combler, et une occasion en or pour un réserviste qui attendait son tour.`] }));
    const vedette = S.P.filter(p => p.t >= 0 && p.t !== S.me && p.p !== 'G' && p.s[0] >= 5).sort((a, b) => Eng.pts(b.s) - Eng.pts(a.s))[0];
    if (vedette) L2.push({ cle: 'ligue' + vedette.i + '-' + Math.floor(gp / 10), genre: 'Autour de la ligue', titre: `${vedette.l} fait la loi à ${S.teams[vedette.t].city}`, corps: [`Avec ${pl(Eng.pts(vedette.s), 'point')}, ${nom(vedette)} domine le classement des pointeurs.`, `Ses adversaires cherchent encore la recette pour le ralentir.`] });
    const a = pick(autres), b2 = pick(autres.filter(t => t !== a)), pa = pick(Eng.roster(S, a.id).filter(p => p.p !== 'G' && Eng.ovr(p) >= 72));
    if (pa) L2.push({ cle: 'echange' + pa.i, genre: 'Rumeur', titre: `${a.city} et ${b2.city} en discussion ?`, corps: [`Le nom ${de(nom(pa))} circule avec insistance. ${b2.city} chercherait à ajouter de la profondeur.`, `Le prix demandé serait élevé, et rien n’indique qu’une entente soit proche. ${prudence}`] });
    return L2;
  }
  function entreMatchs(S) {
    S.vus ||= [];
    const libres = sujets(S).filter(a => !S.vus.includes(a.cle));
    if (!libres.length) return null;
    const a = pick(libres); S.vus.push(a.cle); if (S.vus.length > 40) S.vus.shift();
    return publier(S, a);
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
    if (ph !== 'done' && S.ph === 'done') { const c = S.teams[S.champ]; publier(S, { genre: 'Séries', titre: `${c.city} soulève la Coupe Stanford`, corps: [`La saison est terminée : ${c.city} trône au sommet de la ligue.`, `La fête risque de durer une bonne partie de l’été.`] }); }
    return out;
  }
  const note = (S, x) => { S.news.unshift([S.d, x, S.me]); S.news.length = Math.min(S.news.length, 40); };
  return { jouer, match, entreMatchs, sujets, publier, note, nommes };
})();
if (typeof module !== 'undefined') module.exports = News;
