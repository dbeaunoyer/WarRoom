/* La réaction des partisans et des médias après un échange. Tout part des faits : qui part, qui
   arrive, l'âge, le salaire, la place au classement. Aucun accès à la page ni au réseau. */
const Reaction = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const Room = () => typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js');
  const Cont = () => typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
  const Dr = () => typeof Repechage !== 'undefined' ? Repechage : require('./draft.js');
  const R = Math.random, borne = (x, a, b) => Math.max(a, Math.min(b, x)), pick = a => a[Math.floor(R() * a.length)];
  const nom = p => `${p.f} ${p.l}`;

  const PSEUDOS = ['BancDesPunitions', 'La_Zamboni', 'TuqueAuCoin', 'Section_312', 'MononcHockey', 'PoteauRentrant', 'Ginette_PP', 'LigneBleue77', 'AbonneDepuis92', 'LeGerantDeSalon', 'Mise_au_jeu', 'CasqueVintage', 'SoirDeGame', 'Stats_et_Poutine', 'LaGrandeSamantha', 'TiGuy_Defense', 'Filet_Desert', 'RondelleLibre'];
  const MEDIAS_EN = [['Claire Bennett', 'The Continental Sports'], ['Marcus Doyle', 'Blue Line Radio'], ['Hannah Cole', 'The Hockey Tribune'], ['Sam Okafor', 'The Ice Network'], ['Jenna Price', 'The Faceoff Podcast'], ['Derek Sullivan', 'The Northern Daily']];
  const MEDIAS = [['Julie Fontaine', 'Le Continent sportif'], ['Martin Lacroix', 'Ligne bleue'], ['Isabelle Côté', 'La Tribune du hockey'], ['Sam Okafor', 'Le Réseau des glaces'], ['Véronique Duval', 'Mise au jeu'], ['Pierre-Luc Simard', 'Le Quotidien du Nord']];

  /* Chaque fait a ses phrases : [ton, texte]. ton 1 : content ; -1 : fâché. {p} : parti, {a} : arrivé, {v} : l'autre ville. */
  const FANS = {
    capitaine: [[-1, 'On échange le capitaine?! Je range mon chandail.'], [-1, '{p} portait le C. Qui va parler dans cette chambre-là?'], [1, 'Un C sur le chandail ne marque pas de buts. Bonne décision.']],
    favori: [[-1, 'Ma fille a son affiche de {p} au-dessus du lit. Merci pour la soirée.'], [-1, '{p} était la seule raison de regarder les mardis soirs.'], [-1, 'On vient d’échanger le cœur de l’équipe.'], [1, 'J’aimais {p}, mais il fallait bouger. Sans rancune.']],
    vedette: [[1, '{a} CHEZ NOUS. J’appelle au travail demain : malade.'], [1, 'Enfin un DG qui va chercher une vraie vedette.'], [1, 'Je viens d’acheter deux billets. {a}, mesdames et messieurs.'], [-1, '{a} est bon, mais à quel prix? J’attends de voir.'], [-1, 'Une grosse pointure, une grosse facture. Qui part à l’été?'], [-1, '{a} ne patine pas tout seul. Il reste des trous ailleurs.'], [-1, 'On achète l’affiche avant de réparer la défensive.'], [-1, 'Belle prise, mais mon portefeuille tremble pour les abonnements.'], [-1, '{a} arrive et un jeune perd sa place. Pas convaincu.']],
    perte: [[-1, 'Donner {p} pour ça? Qui a approuvé ça?'], [-1, '{v} doit encore rire. On s’est fait avoir.'], [-1, 'Je veux revoir la transaction. Il doit manquer une page.'], [1, 'Tout le monde capote, mais {p} avait plafonné.']],
    jeune: [[1, '{a}, retenez ce nom. Dans trois ans vous allez me remercier.'], [1, 'Du sang neuf! On en avait besoin.'], [-1, 'Encore un projet. Moi, je veux gagner maintenant.']],
    phenomene: [[1, '{a} est déjà bon et il n’a même pas fini de grandir. Volé!'], [1, 'On vient de régler un poste pour dix ans.'], [1, 'À son âge, {a} joue déjà comme un grand. Je signe où?'], [-1, 'Un jeune, c’est une promesse. {p}, c’était une certitude.']],
    vieux: [[-1, '{a} a l’âge de mon divan. Et il est aussi rapide.'], [-1, 'On rajeunit pas, là. On collectionne.'], [1, 'L’expérience de {a}, ça ne s’achète pas. Bien, là, oui.']],
    contrat: [[1, 'Se débarrasser du contrat de {p}, c’est de la magie.'], [1, 'De l’espace sous le plafond! Je verse une larme.'], [-1, 'On a payé pour le faire partir. Qui l’avait signé, ce contrat-là?']],
    cher: [[-1, 'Le salaire de {a}, sérieux? Le plafond vient de crier.'], [-1, 'On a hérité du problème des autres.']],
    choix: [[1, 'Des choix! La reconstruction, je signe où?'], [-1, 'Des choix de repêchage, ça ne compte pas de buts en mars.'], [1, 'Patience. C’est comme ça qu’on bâtit.']],
    rival: [[-1, 'On renforce {v}?! Dans NOTRE division?'], [-1, 'Il va nous marquer un tour du chapeau en avril, c’est écrit.'], [-1, 'On va le voir quatre fois par année. Bonne chance.'], [-1, 'Aider un rival de division, il fallait y penser.'], [-1, '{v} vient de prendre une longueur d’avance, gracieuseté de nous.'], [-1, 'Entre rivaux on ne se fait pas de cadeaux. Sauf ce soir, on dirait.'], [-1, 'Je ne veux pas le voir avec leur chandail.']],
    demandait: [[1, '{p} voulait partir. Qu’il parte.'], [1, 'La chambre va respirer.']],
    blesse: [[-1, 'On va chercher un gars sur la liste des blessés. Original.']],
    pousse: [[1, 'Le DG y croit cette année. Moi aussi!'], [1, 'Sortez les drapeaux, on s’en va en séries.']],
    neutre: [[1, 'Pas pire. Pas pire pantoute.'], [-1, 'Un échange pour dire qu’on a fait un échange.'], [1, 'Attendons de voir sur la glace.'], [-1, 'Je ne comprends pas le plan. Y en a-t-il un?'], [1, 'Le DG fait ses devoirs, je lui laisse la chance.'], [1, 'Ça bouge au moins. J’aime ça quand ça bouge.'], [1, 'Mon beau-frère chiale déjà, ça doit être un bon coup.'], [-1, 'J’ai relu trois fois. Je cherche encore le gain.'], [-1, 'On brasse les chaises sur le pont, les boys.'], [-1, 'Ça, c’est le genre de move qu’on regrette en janvier.']]
  };
  const MEDIA = {
    capitaine: ['Échanger son capitaine, c’est tourner une page au complet. Le vestiaire le saura avant le classement.'],
    favori: ['On n’échange pas {p} sans conséquences. Le DG a choisi la tête contre le cœur.'],
    vedette: ['L’arrivée de {a} change la conversation autour de ce club. Les attentes aussi.', 'Avec {a}, plus d’excuses : il faut gagner.'],
    perte: ['Sur papier, {v} sort gagnant. Le DG devra avoir raison contre tout le monde.'],
    jeune: ['{a} ne réglera rien ce soir. Jugez cet échange dans trois ans.'],
    phenomene: ['{a} joue déjà dans la cour des grands, avec ses meilleures années devant lui.'],
    vieux: ['{a} apporte du métier, pas des jambes. Le pari a une date d’expiration.'],
    contrat: ['Le vrai gain ne porte pas de chandail : c’est la marge sous le plafond.'],
    cher: ['Le DG absorbe un salaire lourd. Il faudra couper ailleurs.'],
    choix: ['Le message est clair : ce club regarde plus loin que cette saison.'],
    rival: ['Faire affaire avec {v}, un rival direct, demande du cran. Ou de l’inconscience.'],
    demandait: ['La situation était devenue intenable. Le DG a tourné la page proprement.'],
    blesse: ['Acquérir un joueur blessé, c’est acheter les yeux fermés.'],
    pousse: ['En position de force, le DG ajoute. C’est le moment ou jamais.'],
    neutre: ['Un échange d’équilibre, sans gagnant évident pour l’instant.', 'Rien pour renverser le classement, mais la logique se défend.']
  };

  // Ce qu'un partisan voit dans un joueur : le talent, les années devant lui et, chez un jeune, ce qu'il peut devenir
  const PROMESSE = { A: 9, B: 5, C: 2 };
  const annees = age => age <= 20 ? 1.35 : age <= 21 ? 1.25 : age <= 23 ? 1.15 : age <= 27 ? 1.05 : age <= 29 ? 1 : age <= 31 ? .85 : age <= 33 ? .7 : .55;
  const aura = p => {
    const elan = Math.max(0, Math.min(1, (25 - p.age) / 5)) * (PROMESSE[Dr().lettre(p)] || 0);
    return Math.pow(Math.max(1, Eng.ovr(p) + elan - 55), 1.7) * annees(p.age);
  };
  const auraChoix = c => [0, 130, 45, 20, 10, 6, 4, 3][c.ronde] || 3;

  /* À appeler avant que les joueurs changent de club. `donnes` partent, `recus` arrivent. */
  function juger(S, { de, donnes, recus, choixDonnes = [], choixRecus = [] }) {
    const C = Cont(), rang = Eng.table(S).findIndex(x => x.t === S.me), n = S.teams.length, joue = S.r > 12;
    const haut = joue && rang < n * .28, bas = joue && rang >= n * .72;
    const top = l => l.slice().sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0];
    const meneur = top(Eng.roster(S, S.me).filter(p => p.p !== 'G').sort((a, b) => Eng.pts(b.s) - Eng.pts(a.s)).slice(0, 1));
    const p = top(donnes), a = top(recus), faits = [];
    let recu = choixRecus.reduce((s, c) => s + auraChoix(c), 0), donne = choixDonnes.reduce((s, c) => s + auraChoix(c), 0), bonus = 0;
    for (const x of donnes) {
      let v = aura(x);
      const demandait = x.demande || x.trahi === S.yr, contrat = x.k.sal > C.marche(S, x) * 1.2 && x.k.an > 1;
      if (x.i === S.capitaine) { v *= 1.45; faits.push('capitaine'); }
      else if ((meneur && x.i === meneur.i && Eng.pts(x.s) > 10) || (x.car?.length >= 4 && Eng.ovr(x) >= 76)) { v *= 1.3; faits.push('favori'); }
      if (demandait) { v *= .65; faits.push('demandait'); }
      if (contrat) { v *= .6; faits.push('contrat'); }
      donne += v;
    }
    for (const x of recus) {
      let v = aura(x);
      if (x.k.sal > C.marche(S, x) * 1.2 && x.k.an > 1) { v *= .7; faits.push('cher'); }
      if (x.inj > 7) { v *= .75; faits.push('blesse'); }
      recu += v;
    }
    if (a && Eng.ovr(a) >= 82) faits.push('vedette');
    if (a && a.age <= 23) faits.push(Eng.ovr(a) >= 80 ? 'phenomene' : 'jeune');
    if (a && a.age >= 33) faits.push('vieux');
    if (choixRecus.some(c => c.ronde <= 2) || choixRecus.length >= 2) faits.push('choix');
    // Le contexte : un club de tête doit ajouter, un club de fond a le droit de bâtir pour plus tard
    if (haut && a && Eng.ovr(a) >= 76 && a.age >= 25) { bonus += 18; faits.push('pousse'); }
    if (haut && !recus.length) bonus -= 20;
    if (bas && (choixRecus.length || (a && a.age <= 23))) bonus += 24;
    if (bas && a && a.age >= 32) bonus -= 15;
    const eux = S.teams[de], moi = S.teams[S.me];
    if (eux.conf === moi.conf && eux.div === moi.div && p && Eng.ovr(p) >= 72) { bonus -= 10; faits.push('rival'); }
    const score = Math.round(borne((recu - donne) / Math.max(recu, donne, 60) * 115 + bonus + (R() - .5) * 14, -100, 100));
    if (score <= -30 && p) faits.push('perte');
    return { score, faits: [...new Set(faits)], p, a, ville: eux.city };
  }

  /* Congédier un entraîneur secoue d'abord le vestiaire, puis les partisans. */
  const LIMOGE = {
    soulage: { fans: ['Enfin ! Ça fait des semaines qu’on le dit.', 'Il était temps de brasser la cage.', 'Le message ne passait plus, ça se voyait sur la glace.', 'Merci pour tout, mais fallait que ça bouge.'], joueurs: ['On avait besoin d’une nouvelle voix.', 'C’est nous qui jouons, on a notre part à prendre. Mais on repart à neuf.', 'Ça va nous réveiller.'] },
    choque: { fans: ['Congédié avec cette fiche-là ? Je ne comprends plus rien.', 'Le problème n’était pas derrière le banc.', 'Le DG cherche à sauver sa peau.', 'On va le regretter.'], joueurs: ['Je lui dois beaucoup. C’est une dure journée.', 'Le vestiaire est sous le choc.', 'On n’a rien vu venir.'] },
  };
  function limogeage(S, ancien, neuf, moi = Room()) {
    const table = Eng.table(S), rang = table.findIndex(x => x.t === S.me), x = table[rang];
    const gagnait = rang < S.teams.length / 2, humeur = gagnait ? 'choque' : 'soulage', b = LIMOGE[humeur], ville = S.teams[S.me].city;
    const effet = Math.round(borne((gagnait ? -5 : 4) * moi.MARCHES[S.me].f, -9, 9));
    S.fans = borne((S.fans ?? 55) + effet, 0, 100);
    // Ceux qui allaient bien perdent leur repère ; ceux qui s'éteignaient respirent
    let monte = 0, baisse = 0;
    for (const p of Eng.roster(S, S.me)) {
      const moral = p.moral ?? 70;
      const d = moral < 55 ? 10 : (gagnait ? -8 : moral >= 75 ? -4 : 3) - (p.age >= 30 ? 2 : 0);
      p.moral = borne(moral + d, 0, 100); if (d > 0) monte++; else if (d < 0) baisse++;
    }
    const cap = S.P[S.capitaine], dit = x => `« ${x} »`, voix = [0, 1].map(n => `${dit(neuve(S, `lim:${humeur}${n}:`, b.fans))} (${pick(PSEUDOS)})`);
    const vestiaire = monte > baisse ? `Dans le vestiaire, l’air est plus léger : ${monte} joueurs accueillent bien le changement${baisse ? `, ${baisse} le prennent mal` : ''}.` : `Le vestiaire encaisse : ${baisse} joueurs prennent mal la décision${monte ? `, ${monte} y voient une chance` : ''}.`;
    News_().publier(S, { genre: 'Congédiement', titre: gagnait ? `Coup de tonnerre à ${ville} : ${ancien} congédié` : `${ancien} paie pour les insuccès à ${ville}`,
      corps: [`${ancien} n’est plus l’entraîneur-chef à ${ville}. Il laissait une fiche de ${x.w}-${x.l}-${x.o} cette saison. ${neuf} prend le banc dès maintenant.`,
        cap ? `Le capitaine, ${cap.f} ${cap.l} : ${dit(neuve(S, `lim:${humeur}j:`, b.joueurs))}` : dit(pick(b.joueurs)), vestiaire,
        `${gagnait ? 'Chez les partisans, la décision passe mal.' : 'Les partisans applaudissent.'} ${voix.join(' ')}`] });
    return { effet, monte, baisse };
  }
  // La formule la moins vue d'une banque
  function neuve(S, cle, liste) {
    const vues = S.reacVues ||= [], rang = x => vues.lastIndexOf(x), l = liste.map((x, i) => ({ x, id: `${cle}${i}` })).sort((a, b) => rang(a.id) - rang(b.id));
    const c = pick(l.filter(y => rang(y.id) === rang(l[0].id)));
    vues.push(c.id); if (vues.length > 60) vues.shift();
    return c.x;
  }
  const TITRES = [[55, 'Euphorie en ville'], [20, 'Les partisans applaudissent'], [-19, 'La ville est partagée'], [-54, 'La grogne monte'], [-101, 'C’est le tollé']];
  function publier(S, j, resume) {
    const { score, faits, p, a, ville } = j, dire = x => x.replaceAll('{p}', p?.l || 'ce joueur').replaceAll('{a}', a?.l || 'le nouveau').replaceAll('{v}', ville);
    const pct = Math.round(borne(50 + score * .46, 3, 97)), pression = Room().MARCHES[S.me].f;
    // Un bon coup emballe plus qu'un mauvais ne fâche
    const effet = Math.round(score > 0 ? borne(score / 8 * pression, 0, 13) : borne(score / 13 * pression, -9, 0));
    S.fans = borne((S.fans ?? 55) + effet, 0, 100);
    // Trois ou quatre voix : la majorité suit le sentiment, une s'en écarte
    const humeur = score >= 0 ? 1 : -1, pris = new Set(), com = [];
    const sujets = [...faits.sort(() => R() - .5), 'neutre', 'neutre', 'neutre', 'neutre'];
    const voulu = score > 55 || score < -55 ? [humeur, humeur, humeur, -humeur] : Math.abs(score) < 20 ? [1, -1, 1, -1] : [humeur, humeur, -humeur, humeur];
    for (const ton of voulu) {
      for (const f of sujets) {
        const l = FANS[f].filter(x => x[0] === ton && !pris.has(x[1]));
        if (!l.length || (f !== 'neutre' && com.some(c => c.fait === f))) continue;
        const [, texte] = neuve(S, `${f}${ton}:`, l);
        pris.add(texte);
        let qui; do qui = pick(PSEUDOS); while (com.some(c => c.qui === qui));
        com.push({ qui, texte: dire(texte), ton, fait: f, j: Math.round(20 + R() * R() * 900 * (ton === humeur ? 1.6 : .5)) });
        break;
      }
    }
    const sujet = ['capitaine', 'favori', 'vedette', 'perte', 'pousse', 'contrat', 'rival', 'demandait', 'cher', 'vieux', 'blesse', 'choix', 'jeune'].find(f => faits.includes(f)) || 'neutre';
    const [auteur, media] = pick(Eng.anglophone(S) ? MEDIAS_EN : MEDIAS);
    S.reac = { yr: S.yr, d: S.d, score, pct, effet, resume, titre: TITRES.find(t => score >= t[0])[1], media: { qui: auteur, media, texte: dire(neuve(S, `m:${sujet}:`, MEDIA[sujet])) }, com: com.sort((x, y) => y.j - x.j), vu: false };
    return S.reac;
  }

  /* ---------- Un an plus tard : qui a gagné l'échange ? ---------- */
  const Tr = () => typeof Trade !== 'undefined' ? Trade : require('./trade.js');
  const News_ = () => typeof News !== 'undefined' ? News : require('./news.js');
  function suivre(S, { de, donnes, recus, choixDonnes = [], choixRecus = [] }) {
    const val = l => l.reduce((t, c) => t + Dr().valeur(S, c), 0);
    (S.retro ||= []).push({ yr: S.yr, d: S.d, de, recu: recus.map(p => p.i), donne: donnes.map(p => p.i), cr: val(choixRecus), cd: val(choixDonnes) });
    if (S.retro.length > 20) S.retro.shift();
  }
  function verdict(S, x) {
    const T = Tr(), somme = (ids, choix) => ids.reduce((t, i) => t + (S.P[i] ? T.valeur(S.P[i]) : 0), choix);
    const a = somme(x.recu, x.cr), b = somme(x.donne, x.cd), ecart = (a - b) / Math.max(a, b, 1);
    return ecart > .15 ? 1 : ecart < -.15 ? -1 : 0;
  }
  function verdicts(S) {
    const mur = x => (S.yr > x.yr && S.d >= x.d) || S.yr >= x.yr + 2;
    const prets = (S.retro || []).filter(mur);
    if (!prets.length) return [];
    S.retro = S.retro.filter(x => !mur(x));
    return prets.map(x => {
      const v = verdict(S, x), ville = S.teams[x.de].city, noms = ids => ids.map(i => S.P[i] ? nom(S.P[i]) : '').filter(Boolean).join(', ') || 'des choix de repêchage';
      const titre = v > 0 ? `Un an plus tard : tu as gagné l’échange avec ${ville}` : v < 0 ? `Un an plus tard : ${ville} a eu le meilleur sur toi` : `Un an plus tard : match nul avec ${ville}`;
      Eng.noterDg(S, v * 3, v > 0 ? `Échange gagné contre ${ville}` : `Échange perdu contre ${ville}`);
      if (v) S.fans = borne((S.fans ?? 55) + v * 3, 0, 100);
      News_().publier(S, { genre: 'Rétrospective', titre, corps: [`Tu avais obtenu ${noms(x.recu)}.`, `Tu avais cédé ${noms(x.donne)}.`, v > 0 ? 'Le temps te donne raison.' : v < 0 ? 'Avec le recul, le prix était trop élevé.' : 'Personne ne regrette, personne ne se vante.'] });
      return v;
    });
  }

  // Juge et publie d'un coup, pour le club dont le bureau est ouvert
  function echange(S, t) {
    const j = juger(S, t);
    suivre(S, t);
    const court = (l, c) => [...l.map(x => x.l), ...c.map(x => `choix de ${x.ronde === 1 ? '1re' : x.ronde + 'e'} ronde`)].join(', ') || 'rien';
    return publier(S, j, { recu: court(t.recus, t.choixRecus || []), donne: court(t.donnes, t.choixDonnes || []) });
  }
  /* ---------- Une signature : l'article et ce qu'en disent les partisans ---------- */
  const SIGNATURE = {
    aubaine: { titre: ['{v} fait une aubaine avec {p}', '{p} à bon prix : joli coup à {v}'], analyse: ['À ce prix, le DG a de quoi se frotter les mains.', 'Difficile de trouver mieux pour l’argent.'],
      fans: ['{p} à ce salaire-là? Signez avant qu’il change d’idée!', 'Enfin un contrat qui a du bon sens.', 'Ça laisse de la place pour ajouter. J’aime ça.', 'Le DG a bien fait ses devoirs.'] },
    juste: { titre: ['{p} s’entend avec {v}', '{v} et {p} s’entendent'], analyse: ['Un contrat dans la moyenne du marché, sans mauvaise surprise.', 'Les deux côtés peuvent vivre avec ça.'],
      fans: ['Content que ce soit réglé.', '{p} reste dans nos plans, parfait.', 'Correct. Rien pour s’énerver.', 'On va le juger sur la glace.'] },
    cher: { titre: ['{v} met le paquet pour {p}', '{p} : {v} paie le gros prix'], analyse: ['Le prix fait sourciller. Il devra livrer dès cette saison.', 'Ce contrat pourrait peser lourd sous le plafond.'],
      fans: ['Autant d’argent pour {p}? Sérieux?', 'On va le regretter dans deux ans.', 'Il faut ce qu’il faut, mais là…', 'Qui va-t-on perdre à cause de ce contrat-là?'] },
  };
  function signature(S, i) {
    const Co = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js'), p = S.P[i], k = p.k.prol || p.k, ville = S.teams[S.me].city;
    const marche = Co.marche(S, p) || k.sal, ratio = k.sal / marche, v = ratio < .9 ? 'aubaine' : ratio > 1.15 ? 'cher' : 'juste', b = SIGNATURE[v];
    const dire = x => x.replaceAll('{p}', p.l).replaceAll('{v}', ville), sal = `${(k.sal / 1000).toFixed(2).replace('.', ',')} M$`;
    // Appui selon la cote et le prix : une vedette fait plaisir même chère, un joueur de soutien payé trop cher agace
    const cote = Eng.ovr(p), effet = (cote >= 85 ? { aubaine: 10, juste: 8, cher: 3 } : cote >= 82 ? { aubaine: 8, juste: 6, cher: 1 } : cote >= 72 ? { aubaine: 3, juste: 2, cher: -2 } : { aubaine: 1, juste: 0, cher: -1 })[v];
    S.fans = borne((S.fans ?? 55) + effet, 0, 100);
    const voix = [0, 1].map(n => `« ${dire(neuve(S, `sig:${v}${n}:`, b.fans))} » (${pick(PSEUDOS)})`);
    News_().publier(S, { genre: 'Signature', titre: dire(pick(b.titre)), corps: [`${p.f} ${p.l}, ${p.age} ans, ${p.k.prol ? 'prolonge' : 'signe'} pour ${k.an} an${k.an > 1 ? 's' : ''} à ${sal} par saison.`, dire(pick(b.analyse)), ...new Set(voix)] });
    return { verdict: v, effet };
  }
  // Toutes les signatures pas encore annoncées de mon club
  function signatures(S) {
    const miennes = (S.signes || []).filter(x => x.t === S.me);
    if (!miennes.length) return 0;
    S.signes = S.signes.filter(x => x.t !== S.me);
    miennes.forEach(x => S.P[x.i]?.k && signature(S, x.i));
    return miennes.length;
  }
  /* ---------- Le bilan de l’entre-saison : la photo au début de l’été, la note au début de la saison ---------- */
  const organisation = S => S.P.filter(p => p.t === S.me || (p.t === -4 && p.ferme === S.me));
  const photo = S => ({ r: organisation(S).map(p => p.i), d: Dr().espoirs(S, S.me).map(p => p.i), t: S.P.map(p => p.t) });
  const ETE = {
    oui: ['Enfin un DG qui bouge avant septembre.', 'Cet été-là, on va s’en rappeler.', 'J’ai déjà hâte au camp.', 'On est meilleurs qu’au printemps, point.', 'Les jeunes repêchés, j’embarque.'],
    non: ['C’est tout ? Tout l’été pour ça ?', 'On a perdu au change, et pas à peu près.', 'Réveillez-moi à la date limite.', 'Le plafond sert à quelque chose, utilisez-le.', 'Je garde mes billets, mais je garde aussi mes attentes.'],
  };
  function bilanEte(S) {
    const avant = S.ete, apres = organisation(S), ids = new Set(apres.map(p => p.i)), espoirs = Dr().espoirs(S, S.me).filter(p => !avant.d.includes(p.i));
    const Co = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
    const arr = apres.filter(p => !avant.r.includes(p.i) && !avant.d.includes(p.i)).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)), dep = avant.r.filter(i => !ids.has(i)).map(i => S.P[i]).filter(Boolean).sort((a, b) => Eng.ovr(b) - Eng.ovr(a));
    // La force des vingt meilleurs, cotes d’aujourd’hui des deux côtés : seul le mouvement compte, pas le vieillissement
    const force = l => l.map(p => Eng.ovr(p)).sort((a, b) => b - a).slice(0, 20).reduce((t, x) => t + x, 0) / 20;
    const delta = force(apres) - force(avant.r.map(i => S.P[i]).filter(Boolean));
    const payes = arr.filter(p => p.k?.sal && Eng.ovr(p) >= 68), aubaine = payes.length ? payes.reduce((t, p) => t + borne((Co.marche(S, p) || p.k.sal) / p.k.sal - 1, -.4, .4), 0) / payes.length : 0;
    const releve = Math.min(20, espoirs.reduce((t, p) => t + (p.pot >= 86 ? 8 : p.pot >= 80 ? 5 : 1), 0));
    const n = f => apres.filter(p => p.t === S.me && f(p)).length, trous = (n(p => p.p === 'G') < 2) + (n(p => p.p === 'D') < 6) + (n(p => p.p !== 'D' && p.p !== 'G') < 12);
    const score = Math.round(borne(delta * 22 + aubaine * 60 + releve - 6 - trous * 25, -100, 100));
    const note = score >= 55 ? 'A+' : score >= 35 ? 'A' : score >= 15 ? 'B+' : score >= -5 ? 'B' : score >= -25 ? 'C' : score >= -50 ? 'D' : 'E';
    const effet = Math.round(borne(score / 13 * Room().MARCHES[S.me].f, -9, 9));
    S.fans = borne((S.fans ?? 55) + effet, 0, 100);
    const court = p => `${p.f[0]}. ${p.l} (${p.p})`, liste = (l, k, extra) => [...l.slice(0, k).map(court), l.length > k ? `${l.length - k} autre${l.length - k > 1 ? 's' : ''}` : '', extra || ''].filter(Boolean).join(', ') || 'personne';
    const mots = [delta > .6 ? 'Un été qui renforce le club.' : delta < -.6 ? 'Le club sort de l’été affaibli.' : 'Le club change peu de visage.'];
    if (arr[0] && Eng.ovr(arr[0]) >= 76) mots.push(`La prise : ${arr[0].f} ${arr[0].l}.`);
    if (dep[0] && Eng.ovr(dep[0]) >= 76) mots.push(`Le départ de ${dep[0].f} ${dep[0].l} va paraître.`);
    if (espoirs.length) mots.push(releve >= 10 ? 'Le repêchage apporte de la vraie relève.' : 'Au repêchage, rien d’éclatant.');
    mots.push(trous ? 'Et il reste des postes à combler avant le premier match.' : `Reste à surveiller : ${Tr().besoin(S, S.me).quoi}.`);
    const humeur = score >= 0 ? 'oui' : 'non', com = [], pris = new Set();
    for (const ton of [humeur, humeur, humeur === 'oui' ? 'non' : 'oui']) {
      const texte = pick(ETE[ton].filter(x => !pris.has(x)));
      let qui; do qui = pick(PSEUDOS); while (com.some(c => c.qui === qui));
      pris.add(texte); com.push({ qui, texte, ton: ton === 'oui' ? 1 : -1, j: Math.round(20 + R() * R() * 900) });
    }
    // Les gros mouvements de l’été dans toute la ligue, pour le cahier d’avant-saison
    if (avant.t) S.mouv = { yr: S.yr, l: S.P.filter(p => p.t >= 0 && avant.t[p.i] !== undefined && avant.t[p.i] !== p.t && avant.t[p.i] >= -1 && Eng.ovr(p) >= 72).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)).slice(0, 5)
      .map((p, i) => `${i + 1}. ${S.teams[p.t].city} obtient ${nom(p)} (${p.p}, ${Math.round(Eng.ovr(p))})${avant.t[p.i] >= 0 ? `, parti de ${S.teams[avant.t[p.i]].city}` : ', agent libre'}.`) };
    const [qui, media] = pick(MEDIAS);
    S.reac = { yr: S.yr, d: S.d, score, pct: Math.round(borne(50 + score * .46, 3, 97)), effet, titre: TITRES.find(t => score >= t[0])[1], media: { qui, media, texte: mots.join(' ') }, com: com.sort((a, b) => b.j - a.j), vu: false,
      ete: { note, arr: liste(arr, 3, espoirs.length ? `${espoirs.length} espoir${espoirs.length > 1 ? 's' : ''} repêché${espoirs.length > 1 ? 's' : ''}` : ''), dep: liste(dep, 3), libre: Co.espace(S, S.me) } };
    return S.reac;
  }
  return { photo, bilanEte, limogeage, signature, signatures, juger, publier, echange, suivre, verdicts, FANS, MEDIA };
})();
if (typeof module !== 'undefined') module.exports = Reaction;
