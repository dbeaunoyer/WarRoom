/* La boîte de réception du DG : ce qui attend une décision, classé par expéditeur. Aucun accès à la page. */
const Courrier = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const R = Math.random, pick = a => a[Math.floor(R() * a.length)];
  const borne = x => Math.max(0, Math.min(100, x));
  const MAX = 80, DUREE_ENTREVUE = 5;
  // Un directeur général par club, dans l'ordre des équipes
  // Les mêmes noms qu’au téléphone
  const nomDG = (t, S) => (typeof Carriere !== 'undefined' ? Carriere : require('./carriere.js')).nomDG(t, S);
  const MEDECIN = 'Dre Karine Phaneuf';
  // Le médecin en poste signe ses courriels ; poste vide : la clinique
  const medecin = S => !S.pers ? MEDECIN : (typeof Personnel !== 'undefined' ? Personnel : require('./personnel.js')).de(S, 'med')?.nom || 'La clinique du coin';
  const Entr = typeof Entraineurs !== 'undefined' ? Entraineurs : require('./coachs.js');
  const nomCoach = S => Entr.assurer(S) && Entr.coach(S).nom;
  const JOURNALISTES_EN = [['Claire Bennett', 'The Continental Sports'], ['Marcus Doyle', 'Blue Line Radio'], ['Hannah Cole', 'The Hockey Tribune'], ['Sam Okafor', 'The Ice Network'], ['Jenna Price', 'The Faceoff Podcast'], ['Derek Sullivan', 'The Northern Daily']];
  const JOURNALISTES = [['Julie Fontaine', 'Le Continent sportif'], ['Martin Lacroix', 'Ligne bleue, à la radio'], ['Isabelle Côté', 'La Tribune du hockey'], ['Sam Okafor', 'Le Réseau des glaces'], ['Véronique Duval', 'Balado Mise au jeu'], ['Pierre-Luc Simard', 'Le Quotidien du Nord']];
  // [sujet, question, [ton, partisans, confiance du propriétaire, moral, ce qui en sort][]]
  const ENTREVUES = [
    ['Entrevue : ta première vision', 'Qu’est-ce que les partisans doivent attendre de toi cette saison ?', [['Ambitieux : on vise la Coupe.', 6, 2, 1, 'La ville s’emballe. Il faudra livrer.'], ['Prudent : on construit.', -2, 3, 0, 'Le propriétaire apprécie la mesure.'], ['Protecteur : je crois en mes joueurs.', 1, -1, 4, 'Le vestiaire retient la phrase.']]],
    ['Entrevue : le marché des échanges', 'Es-tu acheteur ou vendeur ?', [['Acheteur, sans hésiter.', 4, -1, 1, 'Les attentes montent d’un cran.'], ['J’écoute tout le monde.', 0, 2, -3, 'Certains joueurs se demandent s’ils sont visés.'], ['Mon groupe me convient.', -1, 0, 4, 'Les joueurs respirent.']]],
    ['Entrevue : ton entraîneur', 'Gaétan Roy a-t-il toujours ta confiance ?', [['Entière et sans réserve.', 0, -1, 3, 'La question est close pour un temps.'], ['Tout le monde doit faire mieux.', 2, 3, -4, 'Le message passe, le vestiaire se raidit.'], ['On en parle à l’interne.', -2, 1, 0, 'Les journalistes restent sur leur faim.']]],
    ['Entrevue : la relève', 'Verra-t-on des jeunes bientôt ?', [['Ils auront leur chance.', 4, 0, -1, 'Les partisans guettent les rappels.'], ['Seulement quand ils seront prêts.', 0, 2, 1, 'Une réponse de gestionnaire.'], ['Les vétérans d’abord.', -3, 0, 3, 'Les anciens apprécient.']]],
    ['Entrevue : le prix des billets', 'Le spectacle vaut-il le prix demandé ?', [['On vous doit mieux.', 5, -3, 0, 'La franchise plaît dans les gradins.'], ['Venez voir, vous jugerez.', 1, 1, 0, 'Sobre et correct.'], ['La qualité a un coût.', -5, 3, 0, 'Grogne sur les tribunes téléphoniques.']]],
    ['Entrevue : la mauvaise passe', 'Comment arrête-t-on l’hémorragie ?', [['En retournant à la base.', 0, 1, 2, 'Une réponse d’entraîneur.'], ['Il y aura des changements.', 2, 2, -4, 'Le vestiaire retient son souffle.'], ['En se serrant les coudes.', 1, -1, 4, 'Les joueurs apprécient.']], 'serie_noire'],
    ['Entrevue : la responsabilité', 'Est-ce la faute de l’entraîneur, des joueurs ou la vôtre ?', [['La mienne.', 3, -2, 3, 'On salue votre courage.'], ['Celle de ceux qui sont sur la glace.', -3, 2, -5, 'La phrase fait mal.'], ['De tout le monde.', 0, 0, 0, 'Personne n’est satisfait.']], 'serie_noire'],
    ['Entrevue : la bonne séquence', 'Qu’est-ce qui a changé ?', [['Le travail finit par payer.', 2, 1, 3, 'Les joueurs se reconnaissent.'], ['Nos décisions de l’été.', 1, 2, -2, 'Certains vous trouvent vite sur les félicitations.'], ['Rien, on a toujours cru en nous.', 3, 0, 2, 'La confiance est contagieuse.']], 'serie_chaude'],
    ['Entrevue : {joueur} à l’écart', 'Sans {joueur}, peut-on encore viser les séries ?', [['Sans aucun doute.', 3, 1, 2, 'Le vestiaire relève le défi.'], ['Ce sera difficile.', -3, 0, -3, 'Les partisans s’inquiètent.'], ['Un autre va prendre sa place.', 2, -1, -1, 'Tout le monde veut savoir qui.']], 'blesse'],
    ['Entrevue : la situation devant le filet', '{joueur} est-il votre gardien numéro un pour de bon ?', [['Le filet est à lui.', 1, 0, 2, 'Il dort mieux.'], ['Le filet se mérite chaque soir.', 0, 2, -2, 'La compétition est ouverte.'], ['C’est la décision de l’entraîneur.', -1, -1, 0, 'On vous sent prudent.']], 'gardien'],
    ['Entrevue : la recrue', '{joueur} fait tourner les têtes. Jusqu’où ira-t-il ?', [['Une future vedette.', 5, 0, -1, 'La pression monte sur le jeune.'], ['Laissons-le apprendre.', 0, 2, 2, 'Sage réponse.'], ['Il a encore tout à prouver.', -2, 1, -2, 'Le jeune encaisse.']], 'recrue'],
    ['Entrevue : votre capitaine', '{joueur} est-il le bon meneur pour ce groupe ?', [['Je ne le changerais pour personne.', 2, 0, 3, 'Le capitaine vous remercie.'], ['Le leadership se partage.', 0, 0, 1, 'Réponse équilibrée.'], ['On attend plus de lui.', 1, 2, -4, 'Le vestiaire se range derrière lui.']], 'meneur'],
    ['Entrevue : avant la date limite', 'Que cherchez-vous exactement ?', [['De l’aide tout de suite.', 4, 1, 1, 'Les attentes montent.'], ['Des choix et des jeunes.', -4, 2, -4, 'Les vétérans comprennent le message.'], ['Une bonne occasion, sans plus.', 0, 0, 0, 'Les journalistes haussent les épaules.']], 'limite'],
    ['Entrevue : le plafond salarial', 'Avez-vous trop donné à certains joueurs ?', [['Le talent se paie.', 1, -2, 3, 'Les agents sourient.'], ['Il y a des contrats que je regrette.', 0, 1, -5, 'Des joueurs se sentent visés.'], ['On a de la marge de manœuvre.', 1, 1, 0, 'Personne ne vous croit tout à fait.']], 'plafond'],
    ['Entrevue : la ville', 'Qu’est-ce que ce club représente pour la ville ?', [['Une fierté.', 4, 1, 1, 'Belle phrase pour les affiches.'], ['Une entreprise qui doit gagner.', -2, 3, 0, 'Le propriétaire approuve.'], ['Une famille.', 2, 0, 3, 'Les anciens vous écrivent.']], 'tout'],
    ['Entrevue : votre méthode', 'Êtes-vous un DG de statistiques ou d’instinct ?', [['Les chiffres ne mentent pas.', 0, 2, -1, 'Les analystes applaudissent.'], ['Je fais confiance à mes yeux.', 2, 0, 1, 'La vieille école est ravie.'], ['Les deux, toujours.', 0, 1, 0, 'Difficile de vous contredire.']], 'tout'],
    ['Entrevue : votre pression', 'Sentez-vous votre poste menacé ?', [['Jamais.', 2, -3, 1, 'Le propriétaire lève un sourcil.'], ['C’est le métier.', 0, 1, 0, 'Honnête.'], ['Je dors très peu.', 1, -1, 2, 'La confidence touche.']], 'tout'],
    ['Entrevue : les rivaux', 'Quel club vous empêche de dormir ?', [['Aucun.', 3, 0, 1, 'Un adversaire prend des notes.'], ['Ceux de notre division.', 1, 1, 0, 'Raisonnable.'], ['Le nôtre, certains soirs.', 2, -2, -2, 'La salle rit, le vestiaire moins.']], 'tout'],
    ['Entrevue : le développement', 'Votre club-école produit-il assez ?', [['La relève s’en vient.', 3, 1, 0, 'Les partisans suivent le club-école.'], ['Il faut faire mieux au repêchage.', 0, 2, 0, 'Les dépisteurs redoublent d’ardeur.'], ['On préfère les valeurs sûres.', -2, 0, 2, 'Les vétérans apprécient.']], 'tout'],
    ['Entrevue : hors glace', 'Vos joueurs en font-ils assez dans la communauté ?', [['On va en faire plus.', 5, 1, -1, 'Des visites d’hôpital s’ajoutent.'], ['Leur travail, c’est le hockey.', -4, 0, 2, 'La réponse passe mal.'], ['Plusieurs le font sans le dire.', 2, 0, 2, 'Un reportage suit.']], 'tout'],
    ['Entrevue : la suite', 'Où voyez-vous ce club dans trois ans ?', [['En finale.', 5, 2, 1, 'La barre est haute.'], ['Plus jeune et plus rapide.', 1, 1, -2, 'Les vétérans font leurs calculs.'], ['Posez-moi la question l’an prochain.', -1, 0, 0, 'Esquive remarquée.']], 'tout'],
  ];
  // [situation, sujet, lignes, [réponse, effet sur le moral, réplique]] ; {n} : le joueur dont on parle
  const DES_JOUEURS = [
    ['banc', 'Je peux avoir une chance ?', ['Ça fait plusieurs soirs que je regarde du haut des gradins.', 'Je ne demande pas un passe-droit, juste un match.'], [['Ton tour s’en vient, reste prêt.', 4, 'OK. Je vais être prêt.'], ['Force la main à l’entraîneur à l’entraînement.', 1, 'Compris. Vous allez me voir.'], ['Pour le moment, le groupe en avant de toi fait le travail.', -5, 'Correct. Au moins je le sais.']]],
    ['chaud', 'Ça roule !', ['J’ai rarement vu aussi clair sur la glace.', 'Dites à l’entraîneur de ne pas toucher à mon trio.'], [['Continue, on te regarde aller.', 3, 'Merci. Ça fait du bien à entendre.'], ['Je passe le message.', 5, 'Vous êtes un chef.'], ['L’entraîneur décide des trios.', -2, 'Ouin. Je comprends.']]],
    ['froid', 'Je cherche mes repères', ['La rondelle ne rentre pas et j’y pense trop.', 'Avez-vous un conseil, même un petit ?'], [['Simplifie ton jeu, le reste va suivre.', 4, 'Je vais essayer ça ce soir.'], ['J’ai pleinement confiance en toi.', 6, 'J’avais besoin de ça.'], ['Il faut produire, c’est aussi simple que ça.', -6, 'Message reçu.']]],
    ['premier', 'Premiers pas', ['Je voulais vous dire merci pour la chance.', 'Ma mère a gardé le billet de mon premier match.'], [['Tu l’as méritée.', 6, 'Je ne vous décevrai pas.'], ['Reste les pieds sur terre.', 1, 'Oui, monsieur.'], ['Rien n’est acquis.', -3, 'Je sais. Je travaille.']]],
    ['veteran', 'Un mot sur les jeunes', ['Deux ou trois gars ont besoin d’encadrement.', 'Je peux les prendre sous mon aile, si vous voulez.'], [['Vas-y, c’est ton vestiaire aussi.', 5, 'Comptez sur moi.'], ['Concentre-toi sur ton jeu.', -3, 'Comme vous voulez.'], ['Parles-en à l’entraîneur.', 0, 'Je vais le voir demain.']]],
    ['meneur', 'L’ambiance dans le vestiaire', ['Les gars sont fatigués mais ils tiennent.', 'Une soirée d’équipe ferait du bien.'], [['Organise ça, c’est moi qui paie.', 6, 'Les gars vont capoter.'], ['Après la prochaine victoire.', 2, 'On va aller la chercher.'], ['Ce n’est pas le moment.', -4, 'Très bien.']]],
    ['gardien', 'Devant le filet', ['Je me sens d’attaque pour enchaîner les départs.', 'Je voulais que vous le sachiez.'], [['L’entraîneur le sait, je l’appuie.', 4, 'Merci de la confiance.'], ['Le repos fait partie du travail.', 0, 'D’accord, je me prépare pareil.'], ['Gagne, et le filet sera à toi.', 2, 'Ça me va.']]],
    ['tout', 'Une question de famille', ['Ma conjointe accouche bientôt.', 'J’aimerais rester près du téléphone cette semaine.'], [['Ta famille passe avant tout.', 8, 'Je n’oublierai pas ça.'], ['Fais au mieux, on s’ajustera.', 3, 'Merci.'], ['La saison n’attend pas.', -9, 'Je vois.']]],
    ['tout', 'La nouvelle routine', ['J’ai changé ma préparation d’avant-match.', 'Je dors mieux, je mange mieux. Juste vous le dire.'], [['Excellente nouvelle.', 3, 'Vous allez voir la différence.'], ['Parles-en aux plus jeunes.', 4, 'Bonne idée.'], ['Ce qui compte, c’est le pointage.', -2, 'Évidemment.']]],
    ['tout', 'Les voyages', ['Trois matchs en quatre soirs, les jambes le sentent.', 'Est-ce qu’on peut partir la veille plus souvent ?'], [['Je vais regarder le budget.', 4, 'Les gars vont apprécier.'], ['Tout le monde a le même calendrier.', -3, 'Correct.'], ['Parle à l’entraîneur pour les séances.', 0, 'Je vais lui en glisser un mot.']]],
    ['tout', 'Un don à l’hôpital', ['Quelques gars veulent amasser des fonds pour l’hôpital pour enfants.', 'Est-ce que le club embarque ?'], [['Le club double la mise.', 7, 'Wow. Merci.'], ['On vous prête la salle.', 3, 'Parfait, on s’occupe du reste.'], ['Pas cette année.', -4, 'Dommage.']]],
  ];
  const DU_COACH = [
    ['serie_noire', 'On se parle franchement ?', ['Trois revers de suite. Le doute s’installe.', 'Je peux serrer la vis ou alléger. Tu préfères quoi ?'], [['Serre la vis.', -2, 'Entraînement d’une heure et demie demain.'], ['Allège, ils sont tendus.', 2, 'Congé de patins demain matin.'], ['C’est toi l’entraîneur.', 0, 'Je m’en occupe.']]],
    ['serie_chaude', 'Le groupe est en feu', ['Je ne change rien tant que ça marche.', 'Je voulais seulement que tu en profites deux minutes.'], [['Beau travail à tout ton groupe.', 2, 'Je leur transmets.'], ['Reste vigilant.', 0, 'Toujours.'], ['Donne-leur une journée.', 2, 'Ils vont te remercier.']]],
    ['blesse', 'Sans {n}, je brasse les cartes', ['J’ai trois combinaisons à essayer.', 'Laquelle te parle ?'], [['Monte un jeune et donne-lui de la glace.', 1, 'On va voir ce qu’il a dans le ventre.'], ['Donne plus de minutes aux vétérans.', -1, 'Ils vont le sentir en troisième.'], ['Fais à ta tête.', 0, 'Parfait.']]],
    ['jeune', '{n} m’impressionne', ['Il arrive le premier et il repart le dernier.', 'Je songe à lui donner plus de responsabilités.'], [['Vas-y, lance-le.', 1, 'Il commence demain.'], ['Pas trop vite.', 0, 'Je le garde au chaud encore un peu.'], ['Demande aux vétérans de l’encadrer.', 2, 'Je jase avec le capitaine.']]],
    ['veteran', 'La charge de {n}', ['À son âge, je dois doser ses minutes.', 'Il ne sera pas content, mais c’est pour son bien.'], [['Fais-le, et explique-lui.', 1, 'Je vais m’asseoir avec lui.'], ['Laisse-le jouer, il connaît son corps.', 0, 'Comme tu veux.'], ['Congé d’entraînement pour lui.', 1, 'Bonne idée.']]],
    ['gardien', 'Mon plan devant le filet', ['{n} en prend beaucoup.', 'Je cherche le bon soir pour le reposer.'], [['Protège-le, on voit loin.', 1, 'L’adjoint aura son départ.'], ['Il joue tant qu’il gagne.', 0, 'Je le surveille de près.'], ['Demande-lui son avis.', 2, 'Il va apprécier.']]],
    ['tout', 'Notes de la séance vidéo', ['La sortie de zone nous coûte des occasions.', 'Je veux y mettre une séance complète.'], [['Prends le temps qu’il faut.', 0, 'On commence demain.'], ['Pas plus de vingt minutes, ils décrochent.', 1, 'Courte et claire, promis.'], ['L’avantage numérique d’abord.', 0, 'Je réorganise ma semaine.']]],
    ['tout', 'Des retards au vestiaire', ['Deux gars sont arrivés en retard ce matin.', 'Je sévis ou je laisse passer ?'], [['Amende au fonds d’équipe.', 0, 'Le fonds vient de grossir.'], ['Laisse le capitaine régler ça.', 2, 'Il s’en charge.'], ['Banc pour la première période.', -3, 'Le message va passer.']]],
    ['tout', 'Une idée de trio', ['J’ai vu quelque chose à l’entraînement.', 'Je veux brasser un peu ma deuxième ligne.'], [['Essaie, on jugera après trois matchs.', 1, 'Trois matchs, pas un de plus.'], ['La chimie est fragile, attends.', 0, 'Je patiente.'], ['Carte blanche.', 0, 'Merci de la confiance.']]],
    ['tout', 'Le moral des troupes', ['Ça rit moins qu’au camp d’entraînement.', 'Un petit quelque chose de ta part aiderait.'], [['Je passe souper avec eux.', 3, 'Ça va compter pour eux.'], ['Des billets pour leurs familles.', 2, 'Bien pensé.'], ['Ce sont des professionnels.', -2, 'C’est noté.']]],
    ['tout', 'Ton avis sur la discipline', ['On prend trop de punitions.', 'Je veux couper le temps de glace des fautifs.'], [['Fais-le, sans exception.', -1, 'Ça va calmer les bâtons.'], ['Avertis-les d’abord.', 1, 'Une dernière chance.'], ['On ne veut pas d’une équipe molle.', 1, 'Intense, mais intelligent.']]],
  ];
  const nom = p => `${p.f} ${p.l}`;
  // Ce qui est vrai en ce moment, et le joueur dont on parlerait
  function actualite(S) {
    const club = Eng.roster(S, S.me), fort = l => l.sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0];
    const recents = S.res.slice(0, S.r).map(r => r.find(z => z.h === S.me || z.a === S.me)).filter(Boolean).slice(-3).map(z => z.s[z.h === S.me ? 0 : 1] > z.s[z.h === S.me ? 1 : 0]);
    const lim = Math.round(S.sched.length * .81) - S.r, masse = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
    return { tout: true, serie_noire: recents.length === 3 && recents.every(x => !x), serie_chaude: recents.length === 3 && recents.every(x => x), blesse: fort(club.filter(p => p.inj >= 7 && Eng.ovr(p) >= 75)), gardien: fort(club.filter(p => p.p === 'G' && !p.inj)), recrue: fort(club.filter(p => p.age <= 20 && !p.inj && Eng.matchsVie(p) <= 90)), meneur: S.P[S.capitaine]?.t === S.me ? S.P[S.capitaine] : null, limite: lim > 0 && lim <= 8, plafond: masse.espace(S, S.me) < 2500 };
  }
  // Qui aurait une raison d'écrire, selon la situation
  function auteur(S, si) {
    const club = Eng.roster(S, S.me).filter(p => !p.inj), L = S.teams[S.me].L, habilles = new Set([...L.F.flat(), ...L.D.flat(), ...L.G]), pj = p => p.s?.[0] || 0;
    const parMatch = p => Eng.pts(p.s) / pj(p), patineurs = club.filter(p => p.p !== 'G' && pj(p) >= 5);
    const l = { banc: club.filter(p => !habilles.has(p.i) && Eng.ovr(p) >= 62), chaud: patineurs.filter(p => parMatch(p) >= .9), froid: patineurs.filter(p => Eng.ovr(p) >= 75 && parMatch(p) < .3),
      jeune: club.filter(p => p.age <= 21), premier: club.filter(p => p.age <= 24 && pj(p) && Eng.matchsVie(p) <= 20), veteran: club.filter(p => p.age >= 33), meneur: club.filter(p => p.i === S.capitaine), gardien: club.filter(p => p.p === 'G' && L.G[0] === p.i), tout: club.filter(p => habilles.has(p.i)) }[si] || [];
    return l.length ? pick(l) : null;
  }
  // La formule la moins vue parmi celles qui ont un sujet en ce moment
  function choisirTexte(S, banque, qui, memoire) {
    const vues = S.courrier[memoire] ||= [], rang = n => vues.lastIndexOf(n);
    const l = banque.map((x, n) => ({ n, v: qui(x[0]) })).filter(x => x.v).sort((a, b) => rang(a.n) - rang(b.n));
    // Plutôt ne rien écrire que de redire la même chose trop tôt
    // D'une saison à l'autre, on peut y revenir : seuls les tout derniers sujets restent bloqués, sinon il ne resterait plus rien à dire
    const c = S.courrier, an = c.anVus ||= {}; if (an[memoire]?.[0] !== S.yr) an[memoire] = [S.yr, 0];
    const recents = vues.slice(-Math.min(8, an[memoire][1] + 2));
    while (l.length && recents.includes(l[l.length - 1].n)) l.pop();
    if (!l.length) return null;
    const x = pick(l.filter(y => rang(y.n) === rang(l[0].n)));
    vues.push(x.n); an[memoire][1]++; if (vues.length > banque.length) vues.shift();
    return x;
  }
  function textes(S) {
    const c = S.courrier, an = S.yr, rythme = [28, 18, 12][S.dose ?? 1];
    if (S.ph !== 'season' || !S.r) return;
    if (!plein(S) && depuis(S, c.joueur9) >= rythme) {
      const x = choisirTexte(S, DES_JOUEURS, si => auteur(S, si), 'vuJ');
      if (x) {
        c.joueur9 = S.d;
        const [, suj, corps, options] = DES_JOUEURS[x.n], p = x.v;
        poste(S, `joueur:${an}:${S.d}`, { dos: 'direction', de: nom(p), role: 'Joueur', joueur: p.i, pour: p.i, options, suj, corps });
      }
    }
    if (!plein(S) && depuis(S, c.coach9) >= rythme + 5) {
      const a = actualite(S), x = choisirTexte(S, DU_COACH, si => ['jeune', 'veteran'].includes(si) ? auteur(S, si) : a[si], 'vuC');
      if (x) {
        c.coach9 = S.d;
        const [, suj, corps, options] = DU_COACH[x.n], p = x.v?.i != null ? x.v : null, dit = t => t.replaceAll('{n}', p ? p.l : 'lui');
        poste(S, `banc:${an}:${S.d}`, { dos: 'direction', de: nomCoach(S), role: Entr.titre(Entr.coach(S)), joueur: p?.i, options, suj: dit(suj), corps: corps.map(dit) });
      }
    }
  }
  // L'entrevue la moins vue parmi celles qui collent à la situation
  function choisirEntrevue(S) {
    const a = actualite(S), vues = S.entVues ||= [], rang = n => vues.lastIndexOf(n);
    const l = ENTREVUES.map((x, n) => n).filter(n => a[ENTREVUES[n][3] || 'tout']).sort((x, y) => rang(x) - rang(y));
    const neuves = l.filter(n => rang(n) === rang(l[0])), urgentes = neuves.filter(n => (ENTREVUES[n][3] || 'tout') !== 'tout');
    const n = pick(urgentes.length && R() < .65 ? urgentes : neuves), v = a[ENTREVUES[n][3] || 'tout'];
    vues.push(n); if (vues.length > ENTREVUES.length) vues.shift();
    return { n, joueur: v?.f ? v : null };
  }
  const eff = S => Eng.roster(S, S.me);

  /* ---------- Le rythme : trois nouveaux messages par jour, puis ce qui peut attendre passe au lendemain ---------- */
  const PAR_JOUR = 3, PATIENTS = /^(pers|eng|chef|chefe|depeng|tuyau|dev|dep|plafd|jr|reval|coach|chrono|palier):/;
  const duJour = S => { const j = Eng.auj(S); let n = 0; for (const m of S.mail) { if (m.yr !== S.yr || m.d !== j) break; n++; } return n; };
  // Jours écoulés depuis un envoi. Le calendrier repart au jour 0 à chaque saison : une date plus loin qu'aujourd'hui vient de la saison d'avant
  const depuis = (S, d) => d === undefined || d > S.d ? Infinity : S.d - d;
  const plein = S => S.ph === 'season' && duJour(S) >= PAR_JOUR;
  // Ce qui attendait sort dans l'ordre, au plus une semaine plus tard ; hors saison, tout sort d'un coup
  const chezMoi = (S, i) => { const p = S.P[i]; return !!p && (p.t === S.me || (p.t === -4 && p.ferme === S.me)); };
  /* Un joueur parti n'écrit plus : ses plaintes, ses demandes et l'appel de son agent quittent la boîte de réception.
     Les mots de remerciement et les messages de retraite restent. */
  const deChezNous = m => m.mien || m.parler || m.pour != null || m.cible != null || (m.role === 'Joueur' && MALHEUREUX.some(x => x[0] === m.suj));
  function rangerPartis(S) {
    for (const m of S.mail) if (m.etat === 'recu' && m.joueur != null && !m.retr && deChezNous(m) && !chezMoi(S, m.joueur)) Object.assign(m, { etat: 'archive', lu: true, parti: true, suite: 'Il n’est plus avec ton club.' });
  }
  function livrer(S) {
    const f = S.courrier.file; if (!f) return;
    while (f.length && (f[0].yr !== S.yr || S.ph !== 'season' || !plein(S) || S.d - f[0].d >= 7)) { const x = f.shift(); if (x.yr === S.yr && !(x.ici && !chezMoi(S, x.m.joueur))) deposer(S, x.m); }
    if (!f.length) delete S.courrier.file;
  }
  function poste(S, cle, m) {
    const c = S.courrier;
    if (c.vu[cle]) return null;
    c.vu[cle] = 1;
    if (S.niv && (typeof Niveaux !== 'undefined' ? Niveaux : require('./niveaux.js')).tait(S, cle)) return null; // un volet confié à l'adjoint n'écrit plus
    if (PATIENTS.test(cle) && S.ph === 'season' && (c.file?.length || plein(S))) { (c.file ||= []).push({ yr: S.yr, d: S.d, m, ...(m.joueur != null && chezMoi(S, m.joueur) ? { ici: 1 } : {}) }); return null; }
    return deposer(S, m);
  }
  function deposer(S, m) {
    const c = S.courrier; c.n++;
    const msg = { id: c.n, d: Eng.auj(S), yr: S.yr, lu: false, drap: false, etat: 'recu', ...m };
    S.mail.unshift(msg);
    if (S.mail.length > MAX) S.mail.length = MAX;
    return msg;
  }

  // Un DG qui relance ou retire son offre répond dans la même conversation, qui remonte en haut de la boîte
  function suivre(S, offre, suj, texte) {
    const k = S.mail.findIndex(m => m.offre === offre && m.yr === S.yr); if (k < 0) return null;
    const [m] = S.mail.splice(k, 1); m.suj = suj; m.d = Eng.auj(S); m.lu = false; m.corps = [...m.corps, `« ${texte} »`]; S.mail.unshift(m);
    return m;
  }

  // Chaque genre de message fait le tour de ses formules avant d'en reprendre une
  const tour = (S, genre, liste) => { const r = S.courrier.rot ||= {}; return liste[(r[genre] = (r[genre] ?? -1) + 1) % liste.length]; };
  // Le mot de la médecin suit la gravité
  const MEDECIN_DIT = {
    court: [['Rien d’alarmant.', 'On le réévalue chaque matin.'], ['C’est mineur, mais je ne précipite rien.', 'Glace, repos, puis on patine.'], ['Il voulait retourner au jeu. J’ai dit non.', 'Quelques jours et ça devrait aller.'], ['Les examens sont rassurants.', 'Tu devrais le revoir bientôt.'], ['Il boite plus qu’il ne l’avoue.', 'Je le garde loin de la patinoire le temps qu’il faut.'], ['L’enflure descend déjà.', 'S’il dort bien et qu’il m’écoute, ça ira vite.'], ['Rien de déchiré, rien de cassé.', 'Il est de mauvaise humeur. C’est bon signe.'], ['J’ai vu bien pire cette semaine.', 'Il fera du vélo en attendant.'], ['Il m’a demandé trois fois s’il jouait demain.', 'Trois fois non.']],
    moyen: [['L’imagerie a confirmé ce qu’on craignait.', 'Je te tiens au courant de sa réadaptation.'], ['Il va manquer un bon bout.', 'Le plan de retour est déjà sur papier.'], ['Je préfère une semaine de trop qu’une rechute.', 'Prévois ton alignement sans lui.'], ['Il prend bien la nouvelle.', 'La réadaptation commence cette semaine.'], ['Pas de chirurgie, et c’est la bonne nouvelle.', 'La mauvaise : il n’y a pas de raccourci.'], ['Il va rester avec l’équipe pendant sa réadaptation.', 'Ça garde la tête occupée.'], ['On réévalue à la mi-parcours.', 'D’ici là, ne me demande pas de date précise.'], ['Il a déjà eu ça au même endroit.', 'Cette fois, on le guérit au complet.'], ['Je l’ai trouvé au gymnase une heure après l’examen.', 'Je l’ai renvoyé chez lui.']],
    long: [['C’est sérieux, je ne vais pas l’enrober.', 'On parle de mois, pas de semaines.'], ['J’ai demandé un second avis. Il dit la même chose.', 'La liste des blessés à long terme s’impose.'], ['Le moral compte autant que la guérison. Passe le voir.', 'Je t’enverrai un suivi aux étapes importantes.'], ['Sa saison est compromise.', 'On ne fixe pas de date de retour pour l’instant.'], ['Il n’a rien dit pendant cinq minutes.', 'Sa famille arrive demain. Laisse-lui un peu d’air.'], ['Le chirurgien est confiant.', 'Moi, je serai confiante quand il patinera.'], ['On va reconstruire ça étape par étape.', 'Le retour au jeu, c’est la dernière page du plan.'], ['Il veut déjà savoir s’il sera prêt au camp.', 'Je lui ai dit qu’on commencerait par les escaliers.']],
  };
  const COACH_DIT = [
    (p, ouvert) => [`Il me faut quelqu’un pour remplacer ${p.l}`, `Sans ${nom(p)}, je dois rebâtir mes combinaisons.`, `Regarde au club-école${ouvert ? ' ou appelle un autre DG' : ' ou chez les agents libres'}. Je prends ce que tu me trouves.`],
    (p, ouvert) => [`${p.l} absent : on fait quoi ?`, `Perdre ${p.l} en ce moment, ça tombe mal.`, ouvert ? 'Je peux patcher une semaine. Après, il me faut du renfort.' : 'Je peux patcher une semaine. Après, je veux voir un jeune du club-école.'],
    p => [`Un trou à combler`, `Mon alignement de demain ne tient plus sans ${p.l}.`, 'As-tu un jeune prêt à monter ? J’aimerais le voir.'],
    p => [`Mes unités spéciales en prennent un coup`, `${p.l} jouait dans toutes les situations importantes.`, 'Je vais distribuer ses minutes, mais ne tarde pas trop.'],
    p => [`J’ai refait mon tableau trois fois`, `Avec ${p.l}, tout tombait en place. Sans ${p.l}, il manque toujours un nom.`, 'Si tu as une idée, mon bureau est ouvert.'],
    p => [`Vivre sans ${p.l}`, 'Les gars vont se retrousser les manches deux ou trois matchs. C’est après que ça m’inquiète.', 'Un corps de plus m’aiderait à répartir la charge.'],
    (p, ouvert) => [`${p.l}, ça ne se remplace pas tel quel`, 'Je ne te demande pas le même joueur. Juste quelqu’un de fiable.', ouvert ? 'Un vétéran à petit prix ferait l’affaire.' : 'Quelqu’un du club-école ferait l’affaire.'],
    p => [`Une occasion pour quelqu’un`, `Les minutes de ${p.l} sont libres. J’ai deux gars qui les veulent.`, 'Je les essaie. Si ça ne marche pas, je reviens te voir.'],
    p => [`Mon plan sans ${p.l}`, 'Je resserre le jeu et je raccourcis le banc.', 'Ça tient un temps. Mes meilleurs vont finir par le sentir dans les jambes.'],
  ];
  const OFFRE = [
    p => [`Offre pour ${p.l}`, `${p.l} m’intéresse. Voici ce que je suis prêt à faire.`],
    p => [`On parle de ${p.l} ?`, `Mes dépisteurs me parlent de ${p.l} depuis un mois. Regarde mon offre.`],
    p => [`${p.l} : j’ai quelque chose pour toi`, `J’ai besoin d’un joueur comme ${p.l}. Je pense que le prix est juste.`],
    p => [`Au sujet de ${p.l}`, `Avant qu’un autre t’appelle pour ${p.l}, voici ma proposition.`],
    p => [`Intéressé par ${p.l}`, `On se connaît : je ne te ferai pas perdre ton temps. C’est pour ${p.l}.`],
    p => [`${p.l}, encore ${p.l}`, `Mon entraîneur a écrit le nom de ${p.l} au tableau et ne veut plus l’effacer.`],
    p => [`Une offre honnête pour ${p.l}`, 'Pas de jeu, pas de première offre ridicule. Voici mon vrai prix.'],
    p => [`Tu tiens beaucoup à ${p.l} ?`, `Si la réponse est « pas tant que ça », lis la suite.`],
    p => [`J’ai regardé jouer ${p.l} hier`, `Je me suis dit que ${p.l} serait bien dans mon uniforme. Alors je t’écris.`],
    p => [`Au cas où, pour ${p.l}`, `Je sais que ${p.l} n’est peut-être pas disponible. Ça ne coûte rien de demander.`],
  ];
  const OFFRE_LIBRE = [['J’ai une proposition pour toi', 'J’ai un besoin à combler et peut-être toi aussi. Regarde ça.'], ['As-tu deux minutes ?', 'Je fais le tour de la ligue. Voici une idée qui pourrait nous aider tous les deux.'], ['Une idée d’échange', 'J’ai joué avec mes chiffres toute la soirée. Ça pourrait t’intéresser.'], ['Un café et une proposition', 'Je n’ai pas le café, mais voici la proposition.'], ['On pourrait s’aider', 'Tu as ce qui me manque, et je pense que l’inverse est vrai.'], ['Je vide mon carnet', 'J’avais trois idées d’échange avec toi. Voici la meilleure.'], ['Dis-moi si je rêve', 'Mon adjoint trouve ça trop généreux. Je te l’envoie quand même.']];
  const FIN_OFFRE = ['Ne tarde pas trop : mon offre ne restera pas là longtemps.', 'J’ai d’autres clubs à rappeler. Fais-moi signe.', 'Penses-y, mais pas pendant deux semaines.', 'Si les chiffres ne marchent pas, réponds-moi quand même.', 'Prends la soirée, pas la semaine.', 'Un oui me ferait plaisir, un non me ferait gagner du temps.', 'Je suis à mon bureau jusqu’à tard.', 'Mon propriétaire aime les réponses rapides. Moi aussi.', 'Regarde ça avec ton adjoint et rappelle-moi.'];
  const MALHEUREUX = [['On doit se parler', 'Je ne suis plus heureux ici et je ne veux pas te le cacher.', 'Si rien ne change, j’aimerais que tu regardes ailleurs pour moi.'], ['As-tu un moment ?', 'Ça fait des semaines que je me retiens. Mon rôle ne me convient plus.', 'Je veux jouer. Ici ou ailleurs.'], ['Je préfère te le dire en face', 'J’ai parlé avec mon agent hier soir.', 'On se demande si mon avenir est encore ici.'], ['Ça ne va pas', 'Je donne tout à l’entraînement et je ne vois pas la suite.', 'Dis-moi où j’en suis, sinon trouve-moi une autre place.'], ['J’ai besoin d’air', 'Je rentre à la maison fâché, et ma famille n’a rien demandé.', 'Un nouveau départ nous ferait du bien à tous les deux.'], ['Je vais être franc', 'J’ai signé ici pour jouer un rôle. Je ne le reconnais plus.', 'Si tu as un plan pour moi, je veux l’entendre. Sinon, aide-moi à partir.'], ['Ce n’est pas une menace', 'Je vais continuer à jouer fort, tu as ma parole.', 'Mais si un club appelle, réponds.']];
  const AGENT = [p => [`Prolongation de ${p.l}`, 'Le contrat de mon client se termine à la fin de la saison.', 'On préfère régler ça tôt. Dis-moi quand tu veux t’asseoir.'], p => [`${p.l} : la suite`, `${p.l} aime la ville et le vestiaire.`, 'Ça ne veut pas dire qu’il signera à rabais. Parlons-nous.'], p => [`Avant le marché`, 'Des clubs vont nous appeler cet été.', 'On vous donne la première chance de vous entendre.'], p => [`Dossier ${p.l}`, 'Mon client veut savoir où il se situe dans vos plans.', 'Une offre sérieuse réglerait la question.'], p => [`${p.l} achève son contrat`, `Je n’appelle pas pour mettre de la pression. J’appelle parce que ${p.l} me demande des nouvelles.`, 'Qu’est-ce que je lui réponds ?'], p => [`Un mot sur ${p.l}`, 'J’ai comparé ses chiffres à ceux des joueurs qui ont signé l’été passé.', 'Je pense qu’on peut trouver un terrain d’entente.'], p => [`${p.l} et la suite`, `${p.l} veut jouer l’esprit tranquille d’ici le printemps.`, 'Un contrat réglé tôt, ça aide tout le monde.'], p => [`Quand es-tu libre ?`, `C’est au sujet de ${p.l}. Trente minutes, un tableau de chiffres et du café.`, 'On n’est pas obligés de s’entendre du premier coup.']];
  const VU = [n => `${n} a pris le match en main en troisième période.`, n => `J’étais venu pour un autre, je suis reparti avec ${n} en tête.`, n => `${n} fait les petites choses que personne ne remarque.`, n => `Les mains de ${n} sont déjà de calibre professionnel.`, n => `J’ai vu ${n} deux soirs de suite. Il joue plus vite que les autres.`, n => `${n} ne fait pas de bruit, mais il est toujours à la bonne place.`, n => `Le banc au complet regardait ${n} hier. Je le mettrais sur ta liste.`, n => `J’ai conduit quatre heures pour ${n}. Aucun regret.`, n => `${n} a perdu sa bataille, puis il est retourné la gagner. J’aime ça.`, n => `Des défauts, ${n} en a. Mais pas dans la tête.`];
  const DOUTE = ['C’est mon impression, pas une garantie.', 'Je peux me tromper, mais pas de beaucoup.', 'Il a encore des croûtes à manger.', 'Si on attend trop, un autre va le prendre.', 'Son entraîneur junior en dit beaucoup de bien.', 'Je veux le revoir avant de m’avancer.', 'Mon rapport complet suivra.', 'Ça vaut un deuxième regard.'];

  function assurer(S) { S.mail ||= []; S.courrier ||= { vu: {}, n: 0, entrevue: S.d, tuyau: S.d }; S.courrier.vu ||= {}; return S; }

  // Aux trente jours, le recruteur-chef fait le point sur les meilleurs espoirs, région par région
  const Po = () => typeof Potentiel !== 'undefined' ? Potentiel : require('./potentiel.js');
  function depistage(S) {
    if (S.ph !== 'season' || S.d < 14 || !S.classe?.length) return;
    const D = typeof Repechage !== 'undefined' ? Repechage : require('./draft.js'), rangs = D.rangs(S), corps = [['Voici où on en est, région par région.', 'Mon tour d’horizon du mois, une région à la fois.', 'Voici les noms qui ressortent de nos tournées.', 'La cellule a fait le point. Voici notre liste.'][Math.floor(S.d / 30) % 4]];
    const dispo = S.classe.map(i => S.P[i]).filter(p => p.droits === undefined).sort((a, b) => rangs.get(a.i) - rangs.get(b.i));
    D.REGIONS.forEach((region, r) => {
      const l = dispo.filter(p => p.region === r).slice(0, 3);
      if (!l.length) return;
      corps.push(region.toUpperCase());
      for (const p of l) { const x = D.rapport(S, p); corps.push(`${p.f} ${p.l}, ${p.p} : potentiel ${Po().vu(S, p).long} (${x.potentiel}), rang ${rangs.get(p.i)}${x.connu < .15 ? ', encore peu vu' : ''}.`); }
    });
    poste(S, `dep:${S.yr}:${Math.floor(S.d / 30)}`, { dos: 'direction', de: 'Recruteur-chef', role: 'Dépistage', suj: 'Rapport de dépistage par région', corps });
  }

  // La centrale de repêchage : à quoi ressemble la cuvée, et les cinq espoirs à surveiller
  const CUVEE = {
    garnie: ['Une cuvée bien garnie', 'C’est une grosse année : du talent en tête et de la profondeur jusqu’à la fin de la 2e ronde.', 'Les autres DG le savent : les choix de cette année coûtent plus cher, surtout en 2e ronde.'],
    mince: ['Une cuvée mince', 'Il n’y a pas beaucoup de bons joueurs cette année. Passé les premiers noms, ça tombe vite.', 'Les choix de cette année se négocient à rabais. Un joueur établi vaut peut-être mieux.'],
    deuxRondes: ['Deux bonnes rondes, puis plus rien', 'Les deux premières rondes sont très bonnes. Ensuite, le bassin se vide.', 'Les choix de 2e ronde valent cher cette année. À partir de la 3e, ils ne valent presque rien.'],
    vedette: ['Une vedette, puis les autres', 'Un joueur est loin devant tout le monde. Derrière lui, c’est une année ordinaire.', 'Le premier choix change une équipe. Les suivants, pas mal moins.'],
    profonde: ['Pas de vedette, mais de la profondeur', 'Personne ne se détache en tête, mais il reste de bons joueurs très tard.', 'Les choix tardifs prennent de la valeur. Mieux vaut en avoir plusieurs qu’un seul très haut.'],
    normale: ['Une cuvée dans la moyenne', 'Quelques beaux noms au sommet, une 1re ronde correcte, puis des paris à long terme.', 'Les choix se négocient au prix habituel.'],
  };
  const BULLETIN = [
    ['premier coup d’œil', 'Voici notre première lecture du prochain repêchage. Il reste une saison à jouer : ça va bouger.'],
    ['le point de novembre', 'Six semaines de hockey junior de plus, et on commence à y voir clair.'],
    ['bilan de mi-saison', 'Le Mondial junior est passé et nos recruteurs ont fait le tour des ligues.'],
    ['dernière liste avant le repêchage', 'C’est notre dernière mise à jour avant le repêchage.'],
  ];
  const ACCENT = { gardiens: 'Fait rare : plusieurs gardiens sont dans les 32 premiers.', defenseurs: 'C’est une année de défenseurs : la moitié des 32 premiers jouent à la ligne bleue.', attaquants: 'Peu de défenseurs dans les 32 premiers. Si tu en cherches un, sois patient ou monte.', centres: 'Beaucoup de centres dans les 32 premiers.' };
  // Le mot du recruteur-chef : ce que la cuvée change pour ce club-ci
  function pourToi(S, D, x) {
    const rangs = D.rangs(S), l = [...rangs].sort((a, b) => a[1] - b[1]).map(([i]) => S.P[i]), rg = n => n === 1 ? '1er' : `${n}e`, dit = p => `${nom(p)} (${p.p}, ${rg(rangs.get(p.i))})`, out = [];
    // La relève : la position la moins garnie chez les 23 ans et moins
    const GROUPES = [['centres', ['C'], 2], ['ailiers', ['AG', 'AD'], 3], ['défenseurs', ['D'], 3], ['gardiens', ['G'], 1]];
    const releve = S.P.filter(p => p.age <= 23 && (p.t === S.me || (p.t === -4 && p.ferme === S.me) || (p.t === -3 && p.droits === S.me)));
    const [quoi, postes] = GROUPES.map(g => [...g, releve.filter(p => g[1].includes(p.p)).reduce((n, p) => n + Math.max(0, (p.pot || 0) - 70), 0) / g[2]]).sort((a, b) => a[3] - b[3])[0];
    // Où on choisirait si la saison finissait aujourd'hui
    const T = Eng.table(S), n = T.length, miens = (S.choix || []).filter(c => c.an === S.yr && c.ronde === 1 && c.t === S.me).map(c => n - T.findIndex(q => q.t === c.orig)).sort((a, b) => a - b);
    const deux = (S.choix || []).filter(c => c.an === S.yr && c.ronde === 2 && c.t === S.me).length;
    if (!miens.length) out.push(`Tu n’as pas de choix de 1re ronde${deux ? `, mais tu en as ${deux} en 2e` : ', ni de 2e'}.`);
    let vise = miens[0] ?? (deux ? 40 : null);
    if (S.r >= 12 && miens.length) out.push(`Si la saison finissait aujourd’hui, tu choisirais ${miens.map(k => k === 1 ? '1er' : `vers le ${rg(k)} rang`).join(' et ')}.`);
    else if (S.r < 12) vise = miens.length ? 16 : vise;
    const portee = vise === null ? [] : l.slice(Math.max(0, vise - 4), vise + 9), bon = portee.filter(p => postes.includes(p.p)).slice(0, 2);
    out.push(`Ta relève manque surtout de ${quoi}. ${bon.length ? `${S.r < 12 ? 'En milieu de 1re ronde' : 'À ta portée'} : ${bon.map(dit).join(' et ')}.` : vise === null ? 'Il te faudrait un choix plus haut pour y remédier.' : `Rien d’évident à cette position à ton rang${portee.length ? `. Le meilleur nom dans le coin : ${dit(portee[Math.min(3, portee.length - 1)])}` : ''}.`}`);
    // Là où nos dépisteurs ne sont pas d'accord avec la centrale
    const vus = l.slice(0, 96).filter(p => D.connu(S, p) >= .35);
    if (vus.length >= 6) {
      const notre = [...vus].sort((a, b) => D.rapport(S, b).estime - D.rapport(S, a).estime), ecart = notre.map((p, k) => [p, vus.indexOf(p) - k]).sort((a, b) => b[1] - a[1])[0];
      if (ecart[1] >= 3) out.push(`On n’est pas d’accord avec la centrale sur ${dit(ecart[0])} : nos dépisteurs le voient plus haut que ça.`);
    }
    const flou = l.slice(0, Math.max(5, vise ?? 5)).filter(p => D.connu(S, p) < .15), lieux = (typeof Depistage !== 'undefined' ? Depistage : require('./depistage.js')).LIEUX, parLieu = {};
    for (const p of flou) (parLieu[p.lieu] ||= []).push(p);
    const [lieu, qui] = Object.entries(parLieu).sort((a, b) => b[1].length - a[1].length)[0] || [];
    if (qui) out.push(`${qui.length > 1 ? `On connaît mal ${qui.length} des meilleurs espoirs, tous à ${lieux[lieu].ville}` : `On connaît mal ${nom(qui[0])}, à ${lieux[lieu].ville}`}. Envoie un dépisteur là-bas.`);
    return out;
  }
  function centrale(S) {
    const D = typeof Repechage !== 'undefined' ? Repechage : require('./draft.js'), x = S.centrale;
    if (S.ph !== 'season' || x?.yr !== S.yr || !S.classe || S.courrier.vu[`cen:${S.yr}:${x.n}`]) return;
    const [quand, intro] = BULLETIN[x.n - 1], [titre, lecture, marche] = CUVEE[x.type], rg = n => n === 1 ? '1er' : `${n}e`;
    const lu = x.avant && x.avant !== x.type ? `On révise notre lecture. ${lecture}` : x.avant ? `Notre lecture tient toujours. ${lecture}` : lecture;
    const debut = [intro, lu, ...(x.pos ? [ACCENT[x.pos]] : [])], top = x.top.map(([i, avant], n) => ({ i, nom: nom(S.P[i]), pos: S.P[i].p, proj: D.projection(S.P[i]), avant, rang: n + 1 }));
    const chute = x.chute.length ? [`${x.chute.length > 1 ? 'Sortis' : 'Sorti'} du top 5 : ${x.chute.map(([i, r]) => `${nom(S.P[i])} (${rg(r)})`).join(', ')}.`] : [], toi = [marche, ...pourToi(S, D, x)];
    const revise = x.n === 1 || (x.avant && x.avant !== x.type);
    poste(S, `cen:${S.yr}:${x.n}`, { dos: 'direction', de: 'Centrale de repêchage', role: 'Classement des espoirs', cuvee: { debut, top, chute, toi }, suj: `Cuvée ${2026 + S.yr} : ${revise ? titre.charAt(0).toLowerCase() + titre.slice(1) : quand}`,
      corps: [...debut, ...top.map(t => `${t.rang}. ${t.nom}, ${t.pos} : ${t.proj}.`), ...chute, ...toi] });
  }

  /* Le plafond salarial : la ligue annonce celui de l'an prochain à la fin de la saison régulière, puis rappelle les règles au premier match */
  function plafonds(S) {
    const C = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js'), N = typeof Negociation !== 'undefined' ? Negociation : require('./negotiation.js');
    if (!S.plafonne) return;
    const M = v => `${(v / 1000).toLocaleString('fr-CA', { maximumFractionDigits: 1 })} M$`, saison = an => `${2025 + an}-${String(26 + an).slice(-2)}`, ligue = { dos: 'ligue', de: 'Bureau de la ligue', role: 'Plafond salarial' };
    const fin = S.ph === 'season' ? S.r >= S.sched.length - 8 : S.ph === 'playoffs' || S.ph === 'done';
    if (fin) {
      const an = S.yr + 1; C.fixerPlafond(S, an);
      const p = C.plafond(an, S), avant = C.plafond(S.yr, S), h = (p / avant - 1) * 100, eng = N.engage(S, 1), n = Eng.roster(S, S.me).filter(x => x.k?.an > 1 || x.k?.prol).length;
      poste(S, `plaf:${an}`, { ...ligue, suj: `Plafond ${saison(an)} : ${M(p)}`, corps: [
        `Le plafond salarial passera de ${M(avant)} à ${M(p)} la saison prochaine, une hausse de ${h.toFixed(1).replace('.', ',')} %. Le plancher sera de ${M(C.plancher(an, S))}.`,
        h >= 6 ? 'C’est une grosse hausse : les clubs auront de l’argent, et les agents libres vont coûter plus cher cet été.' : h < 3.5 ? 'C’est une petite hausse : les clubs serrés devront libérer de l’argent cet été.' : 'C’est à peu près ce que les clubs attendaient.',
        `De ton côté : ${n} joueur${n > 1 ? 's' : ''} déjà sous contrat pour ${M(eng)}. ${eng > p ? `Tu dépasses de ${M(eng - p)} : il faudra faire de la place.` : `Il te reste ${M(p - eng)} pour compléter ton équipe.`}`] });
    } else if (S.ph === 'season' && S.r <= 2) {
      const p = C.plafond(S.yr, S), bas = C.plancher(S.yr, S), masse = C.masse(S, S.me), e = C.espace(S, S.me);
      poste(S, `plafd:${S.yr}`, { ...ligue, suj: `Saison ${saison(S.yr)} : plafond de ${M(p)}`, corps: [
        `Pour cette saison, le plafond est de ${M(p)}${S.yr > 1 ? `, contre ${M(C.plafond(S.yr - 1, S))} l’an dernier` : ''}. Le plancher est de ${M(bas)}, et un joueur peut gagner au plus ${M(C.maximum(S.yr, S))}.`,
        `Ta masse salariale : ${M(masse)}. ${e < 0 ? `Tu dépasses de ${M(-e)}.` : `Ton espace : ${M(e)}.`}`,
        masse < bas ? 'Tu es sous le plancher : ajoute des joueurs.' : e < 0 ? 'Il faut libérer de l’argent.' : e < 2500 ? 'C’est serré : une blessure ou un rappel peut te coincer.' : e < 8000 ? 'C’est une marge confortable pour les blessures et la date limite.' : 'Tu as la place pour ajouter un très bon joueur.'] });
    }
  }

  // Regarde la partie et dépose les messages qui manquent. Sans effet s'il n'y a rien de neuf.
  function relever(S) {
    assurer(S);
    const avant = S.courrier.n, c = S.courrier, an = S.yr, moi = S.teams[S.me];
    rangerPartis(S); depistage(S); centrale(S); plafonds(S);
    // Un message d'information de plus de deux semaines ne compte plus comme non lu
    for (const m of S.mail) if (!m.lu && !attend(S, m) && (m.yr !== S.yr || Eng.auj(S) - m.d > 14)) m.lu = true;
    // Le médecin écrit quand le retour d'un de tes joueurs bouge beaucoup
    for (const p of eff(S)) if (p.inj && p.bil && Math.abs(p.bil.d) >= 7) poste(S, `bil:${an}:${p.i}:${p.bil.j}`, { dos: 'medical', de: medecin(S), role: 'Équipe médicale', joueur: p.i, suj: `${p.bil.d < 0 ? 'Bonne nouvelle' : 'Retard'} : ${p.l}`,
      corps: [p.bil.d < 0 ? tour(S, 'bilp', [`${p.f} ${p.l} récupère plus vite que prévu : environ ${Eng.duree(-p.bil.d)} de gagné.`, `${p.f} ${p.l} a passé tous mes tests ce matin. On gagne environ ${Eng.duree(-p.bil.d)}.`, `J’ai rarement vu quelqu’un guérir aussi vite. ${p.f} ${p.l} a environ ${Eng.duree(-p.bil.d)} d’avance.`]) : tour(S, 'biln', [`La guérison de ${p.f} ${p.l} ralentit : il faut ajouter environ ${Eng.duree(p.bil.d)}.`, `${p.f} ${p.l} a senti une douleur en patinant. Ajoute environ ${Eng.duree(p.bil.d)}.`, `J’espérais mieux des derniers examens de ${p.f} ${p.l}. Il faut compter environ ${Eng.duree(p.bil.d)} de plus.`]), `Retour maintenant prévu dans ${Eng.duree(p.inj)}.`] });
    // Un de tes jeunes change de trajectoire : ton recruteur te le dit
    for (const p of S.P) if (p.reval && p.reval.age === p.age && (p.t === S.me || (p.t === -4 && p.ferme === S.me) || (p.t === -3 && p.droits === S.me))) poste(S, `reval:${p.i}:${p.age}`, { dos: 'direction', de: 'Recruteur-chef', role: 'Dépistage', joueur: p.i, suj: `${p.reval.d > 0 ? 'Il éclot' : 'Il plafonne'} : ${p.l}`,
      corps: [p.reval.d > 0 ? `${p.f} ${p.l} a pris une nouvelle dimension. ${p.reval.m ? p.reval.m + ' ' : ''}Je révise son potentiel à la hausse.` : `Je dois être honnête : ${p.f} ${p.l} ne progresse plus comme prévu. ${p.reval.m ? p.reval.m + ' ' : ''}Je révise son potentiel à la baisse.`] });
    if (S.obj) poste(S, `obj:${an}`, { dos: 'proprio', de: 'Bureau du propriétaire', role: moi.city, suj: 'Objectif de la saison', corps: (typeof Rentree !== 'undefined' ? Rentree : require('./rentree.js')).attendue(S) ? [`Pour cette saison, j’espère une chose : ${S.obj.texte.toLowerCase()}.`, 'Les journalistes t’attendent avant le premier match. C’est toi qui annonces l’objectif. Je vais te juger sur ce que tu auras dit.'] : [`Pour cette saison, la consigne tient en une phrase : ${S.obj.texte.toLowerCase()}.`, 'Je ne me mêle pas de tes décisions. Je les juge au classement et dans les gradins.'] });

    { const x = (typeof Vision !== 'undefined' ? Vision : require('./vision.js')).suivi(S); if (x && S.vision.an === an) poste(S, `obj:v${an}`, { dos: 'proprio', de: 'Bureau du propriétaire', role: moi.city, suj: 'Ma vision sur trois ans', corps: [x.dire, x.but, 'Tu peux en discuter avec moi pendant les dix premiers matchs, dans Bureau, Mon club.'] }); }

    for (const o of S.offres || []) {
      const t = S.teams[o.de], p = o.veut != null ? S.P[o.veut] : null, cle = `offre:${an}:${o.id}`;
      if (c.vu[cle]) continue;
      const [suj, mot] = o.contre ? ['Re : ton offre', 'J’ai regardé ce que tu proposes. Voici ce qu’il me faut pour signer.'] : p ? tour(S, 'offre', OFFRE)(p) : tour(S, 'libre', OFFRE_LIBRE);
      poste(S, cle, { dos: 'echange', de: nomDG(o.de, S), role: `${t.city} ${t.nick}`, eq: o.de, offre: o.id, termes: termes(S, o), suj, corps: [mot, tour(S, 'fin', FIN_OFFRE)] });
    }

    for (const m of S.majeurs || []) {
      const p = S.P[m.i];
      if (!p) continue;
      const blessure = p.inj > 0 && /bless/i.test(`${m.genre} ${m.texte}`);
      const cle = `maj:${an}:${m.d}:${m.i}:${m.genre}`;
      // La décision de la ligue a déjà son courriel, avec ses raisons
      if (m.genre === 'Suspension' && [`susp:${S.yr}:${m.d}:${m.i}`, `susp:${S.yr}:${m.d}:${m.i}:1`].some(k => c.vu[k])) continue;
      if (!c.vu[cle]) poste(S, cle, blessure
        ? (() => { const g = p.inj < 10 ? 'court' : p.inj < 40 ? 'moyen' : 'long', [avis, suite] = tour(S, g, MEDECIN_DIT[g]); return { dos: 'medical', de: medecin(S), role: 'Équipe médicale', joueur: p.i, suj: `${tour(S, 'sujmed', ['Bilan', 'Infirmerie', 'Rapport médical', 'Nouvelles de la clinique'])} : ${p.l}, ${Eng.duree(p.inj)}`, corps: [tour(S, 'intro', ['Diagnostic : ', 'Verdict des examens : ', 'J’ai les résultats en main : ', 'Voici ce qu’on a trouvé : ', 'Je sors de la salle d’examen : ', 'C’est confirmé : ', 'En bref : ']) + m.texte, avis, suite] }; })()
        : { dos: 'ligue', de: m.genre === 'Record' ? 'Service des statistiques' : 'Bureau de la ligue', role: 'Ligue', joueur: p.i, suj: `${m.genre} : ${p.l}`, corps: [m.texte] });
      // L'entraîneur n'écrit pas à chaque blessure : une fois aux dix jours, et jamais pour un court repos que ton adjoint a déjà réglé
      if (blessure && Eng.ovr(p) >= 75 && !c.vu[`coach:${an}:${m.d}:${m.i}`] && (depuis(S, c.renfort) < 10 || (S.adjointBlesses && p.inj < 14))) c.vu[`coach:${an}:${m.d}:${m.i}`] = 1;
      else if (blessure && Eng.ovr(p) >= 75 && !c.vu[`coach:${an}:${m.d}:${m.i}`]) { c.renfort = S.d; const [suj, a, b] = tour(S, 'coach', COACH_DIT)(p, (typeof Trade !== 'undefined' ? Trade : require('./trade.js')).ouvert(S)); poste(S, `coach:${an}:${m.d}:${m.i}`, { dos: 'direction', de: nomCoach(S), role: Entr.titre(Entr.coach(S)), joueur: p.i, suj, corps: [a, b] }); }
    }

    for (const p of eff(S)) {
      if (p.demande && !c.vu[`dem:${an}:${p.i}`]) { const [suj, a, b] = tour(S, 'dem', MALHEUREUX); poste(S, `dem:${an}:${p.i}`, { dos: 'direction', de: nom(p), role: 'Joueur', joueur: p.i, mien: true, suj, corps: [a, b] }); }
    }

    // Un joueur annoncé disponible, ou dont le nom circule, finit par écrire
    const inquiets = [...(S.bloc || []), ...(S.dl?.yr === S.yr ? S.dl.convoites.map(x => x.i) : [])];
    for (const i of inquiets) {
      const p = S.P[i], cle = `inq:${an}:${i}`;
      if (!p || p.t !== S.me || p.demande || c.vu[cle]) continue;
      const [suj, a, b] = tour(S, 'inq', [['C’est vrai, ce qu’on dit ?', 'Mon nom circule partout.', 'Si tu veux m’échanger, j’aimerais l’apprendre de toi.'], ['On peut se parler ?', 'Ma famille me pose des questions.', 'Je reste-tu ou pas ?'], ['J’ai entendu des rumeurs', 'Les gars du vestiaire m’en parlent.', 'Dis-moi où j’en suis.'], ['Est-ce que je défais mes boîtes ?', 'On vient de finir de s’installer.', 'J’aimerais savoir si ça valait la peine.'], ['Mon téléphone n’arrête pas', 'Même mon cousin m’a demandé où je m’en allais.', 'J’aimerais avoir une réponse à lui donner.'], ['Dis-le-moi en premier', 'Je connais la business. Je ne me fâcherai pas.', 'Je ne veux juste pas l’apprendre à la radio.']]);
      poste(S, cle, { dos: 'direction', de: nom(p), role: 'Joueur', joueur: i, parler: true, suj, corps: [a, b] });
    }

    // Un agent à la fois écrit pour un contrat qui se termine
    if (S.ph === 'season' && !plein(S) && depuis(S, c.agent) >= 14) {
      const p = eff(S).filter(p => p.k && p.k.an === 1 && !p.k.prol && !c.vu[`agent:${an}:${p.i}`]).sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0];
      if (p) { c.agent = S.d; const [suj, x, y] = tour(S, 'agent', AGENT)(p); poste(S, `agent:${an}:${p.i}`, { dos: 'agent', de: `Agent de ${nom(p)}`, role: 'Représentant', joueur: p.i, nego: true, mien: true, suj, corps: [x, y] }); }
    }

    if (S.ph === 'season' && !plein(S) && S.classe?.length && depuis(S, c.tuyau) >= 18) {
      c.tuyau = S.d;
      const p = S.P[pick(S.classe.slice(0, 20))], qui = pick(S.scouts).nom;
      if (p && !c.vu[`tuyau:${an}:${p.i}`]) poste(S, `tuyau:${an}:${p.i}`, { dos: 'direction', de: qui, role: 'Dépisteur', joueur: p.i, suj: `${tour(S, 'sujvu', ['Un nom à surveiller', 'Vu hier soir', 'Retiens ce nom', 'Mon coup de cœur de la semaine', 'Celui-là me fait changer d’avis', 'Note pour le repêchage', 'Une soirée dans les estrades'])} : ${p.l}`, corps: [tour(S, 'vu', VU)(nom(p)), tour(S, 'doute', DOUTE)] });
    }

    if (S.ph === 'season' && !plein(S) && depuis(S, c.entrevue) >= [22, 15, 9][S.dose ?? 1] && !(S.niv && (typeof Niveaux !== 'undefined' ? Niveaux : require('./niveaux.js')).delegue(S, 'med'))) {
      c.entrevue = S.d;
      const { n, joueur } = choisirEntrevue(S), [j, media] = pick(Eng.anglophone(S) ? JOURNALISTES_EN : JOURNALISTES), dit = x => x.replaceAll('{joueur}', joueur ? nom(joueur) : 'votre joueur');
      poste(S, `ent:${an}:${S.d}`, { dos: 'media', de: j, role: media, entrevue: n, fin: S.d + DUREE_ENTREVUE, suj: dit(ENTREVUES[n][0]), corps: [tour(S, 'abord', ['Aurais-tu cinq minutes pour moi ?', 'Je boucle mon papier ce soir. Une question ?', 'On te prend en direct dans dix minutes.', 'Sans détour, si tu veux bien.', 'J’ai une question que tout le monde se pose.']), dit(ENTREVUES[n][1].replace('Gaétan Roy', nomCoach(S)))] });
    }
    textes(S);
    livrer(S);
    echeances(S);
    return c.n !== avant;
  }

  /* ---------- Les délais : un message sans réponse finit par tomber ---------- */
  const DELAIS = { options: 7, choix: 7, nego: 14 };
  const relationPresse = (S, qui) => S.journalistes?.[qui] || 0;
  const climatPresse = n => n >= 4 ? 'très bonne' : n >= 1.5 ? 'bonne' : n > -1.5 ? 'neutre' : n > -4 ? 'froide' : 'brouillée';
  // Chaque journaliste se souvient. Très froissé, il écrit ; très bien traité, il te donne un coup de pouce
  function noterPresse(S, m, delta) {
    const n = Math.max(-8, Math.min(8, relationPresse(S, m.de) + delta)), P = typeof News !== 'undefined' ? News : require('./news.js');
    (S.journalistes ||= {})[m.de] = n;
    if (n <= -4) {
      S.fans = borne((S.fans ?? 55) - 3); S.journalistes[m.de] = n + 2.5;
      P.publier(S, { genre: 'Chronique', titre: `${m.de} : « Le DG se cache »`, corps: [`Au micro de ${m.role}, ${m.de} dénonce le silence de la direction de ${S.teams[S.me].city}.`, 'Les partisans commencent à se poser des questions.'] });
    } else if (n >= 4) {
      S.fans = borne((S.fans ?? 55) + 2); S.journalistes[m.de] = n - 2.5;
      P.publier(S, { genre: 'Chronique', titre: `${m.de} salue la transparence à ${S.teams[S.me].city}`, corps: [`« Un DG qui répond, ça change tout », écrit ${m.de}.`] });
    }
  }
  const journalistes = S => Eng.anglophone(S) ? JOURNALISTES_EN : JOURNALISTES;
  const toucherPresse = (S, qui, media, x) => noterPresse(S, { de: qui, role: media }, x);
  function echeances(S) {
    for (const m of S.mail) {
      if (m.etat !== 'recu') continue;
      const genre = m.entrevue != null ? 'entrevue' : m.options ? 'options' : m.choix ? 'choix' : m.nego ? 'nego' : null;
      if (!genre) continue;
      // Les messages déjà là au moment de la mise à jour reçoivent un délai complet
      m.fin ??= S.d + DELAIS[genre];
      if (!(S.d > m.fin || (genre !== 'nego' && m.yr !== S.yr))) continue;
      m.etat = 'expire';
      if (m.bruit != null) { m.suite = 'L’histoire est morte d’elle-même.'; continue; }
      if (m.retr) { m.suite = Fin().echu(S, m); continue; }
      if (m.appel) { m.suite = 'Sans appel, la décision tient.'; const p = S.P[m.joueur]; if (p.susp?.etat === 'choix') delete p.susp; continue; }
      if (m.yr !== S.yr) continue;
      const p = m.joueur != null ? S.P[m.joueur] : null;
      if (genre === 'entrevue') { m.suite = `${m.de} n’a jamais eu de réponse et le prend mal.`; noterPresse(S, m, -2); }
      else if (genre === 'nego') {
        if (!p || p.t !== S.me) continue;
        const Ng = typeof Negociation !== 'undefined' ? Negociation : require('./negotiation.js'), g = Ng.agent(p);
        (S.agents ||= {})[g.nom] = Math.max(-10, (S.agents[g.nom] || 0) - g.rancune); p.moral = borne((p.moral ?? 70) - 4);
        m.suite = 'L’agent a compris le message. La relation se refroidit.';
      } else {
        for (const x of eff(S)) if (m.pour == null || x.i === m.pour) x.moral = borne((x.moral ?? 70) - (m.pour == null ? 2 : 5));
        m.suite = m.pour == null ? 'Sans réponse, le groupe reste avec sa question.' : 'Sans réponse, il se sent ignoré.';
      }
    }
  }

  const choix = m => ENTREVUES[m.entrevue][2].map(x => x[0]);
  // Ce que chaque réponse change, dans l'ordre des boutons ; null quand le message n'en dit rien
  function effets(S, m) {
    const V = typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js');
    if (m.ind) return m.ind;
    if (m.entrevue != null) return ENTREVUES[m.entrevue][2].map(([, fans, conf, moral]) => V.indice({ fans, conf, moral }));
    return (m.options || []).map(([, moral]) => typeof moral === 'number' ? V.indice(m.pour == null ? { moral } : { joueur: S.P[m.pour], lui: moral }) : null);
  }
  // Répond à une demande d'entrevue ; n = -1 la décline
  const Fin = () => typeof Retraite !== 'undefined' ? Retraite : require('./retraite.js');
  function repondre(S, id, n) {
    const m = S.mail.find(m => m.id === id);
    if (m?.retr) return m.etat === 'recu' && m.options[n] ? Fin().repondre(S, m, n) : null;
    if (m?.options && m.etat === 'recu' && m.options[n]) {
      if (m.bruit != null) { m.etat = 'repondu'; m.reponse = m.options[n][0]; return m.suite = (typeof Bruit !== 'undefined' ? Bruit : require('./bruit.js')).repondre(S, m, n); }
      if (m.appel) { m.etat = 'repondu'; m.reponse = m.options[n][0]; return m.suite = (typeof Discipline !== 'undefined' ? Discipline : require('./discipline.js')).repondre(S, m, n); }
      // Un joueur : son moral à lui. L'entraîneur : celui du groupe
      const [ton, moral, suite] = m.options[n];
      for (const p of eff(S)) if (m.pour == null || p.i === m.pour) p.moral = borne((p.moral ?? 70) + moral);
      m.etat = 'repondu'; m.reponse = ton; m.suite = `« ${suite} »`;
      return m.suite;
    }
    if (!m || m.entrevue == null || m.etat !== 'recu') return null;
    if (n < 0) { m.etat = 'decline'; m.suite = 'Demande déclinée.'; noterPresse(S, m, -.5); return m.suite; }
    const [ton, fans, conf, moral, suite] = ENTREVUES[m.entrevue][2][n];
    S.fans = borne((S.fans ?? 55) + fans); S.confiance = borne((S.confiance ?? 60) + conf);
    for (const p of eff(S)) p.moral = borne((p.moral ?? 70) + moral);
    m.etat = 'repondu'; m.reponse = ton; m.suite = suite; noterPresse(S, m, 1);
    if (m.entrevue === 0 && n === 0) (typeof Suites !== 'undefined' ? Suites : require('./suites.js')).declaration(S, ton, m.de, m.role);
    return suite;
  }

  /* Répondre à l'agent sans ouvrir la négociation : annoncer qu'il n'y aura pas d'offre, ou remettre à plus tard. */
  const SUITES = {
    non: { moral: -12, dit: 'Il n’y aura pas d’offre de notre part.', agent: ['Au moins, c’est clair. Mon client va regarder ailleurs.', 'C’est noté. Il va le prendre personnellement, je vous avertis.', 'Merci pour la franchise. On se reverra sur le marché.'] },
    tard: { moral: -3, dit: 'On en reparlera plus tard.', agent: ['D’accord, mais n’attendez pas trop.', 'Je transmets. Il aimerait savoir avant la fin de la saison.', 'Très bien. Le téléphone reste ouvert.'] },
  };
  function prolongation(S, id, choix) {
    const m = S.mail.find(m => m.id === id), x = SUITES[choix], p = m && S.P[m.joueur];
    if (!x || !m.nego || m.etat !== 'recu' || !p || p.t !== S.me) return null;
    p.moral = borne((p.moral ?? 70) + x.moral);
    m.etat = 'repondu'; m.reponse = x.dit; m.suite = `« ${x.agent[(S.d + m.id) % x.agent.length]} »`;
    return m.suite;
  }

  /* Faire une offre, c'est répondre à l'agent : sa demande de prolongation ne réclame plus rien. */
  function offreFaite(S, i, msgs = []) {
    const offre = msgs.filter(x => x[0]).at(-1)?.[1];
    for (const m of S.mail || []) if (m.nego && m.joueur === i && m.etat === 'recu') { m.etat = 'repondu'; m.offert = 1; m.reponse = offre || ''; m.suite = ''; }
  }

  const ouvert = m => m.etat !== 'archive' && m.etat !== 'supprime';
  const nonLus = S => (S.mail || []).filter(m => !m.lu && m.etat !== 'archive' && m.etat !== 'supprime').length;

  // Ce qui attend une réponse de ta part : le seul compte qui mérite un chiffre
  const attend = (S, m) => m.etat === 'recu' && (m.entrevue != null || !!m.options || !!m.choix || m.vrai !== undefined
    || (!!m.nego && S.P[m.joueur]?.t === S.me && !S.offresK?.[m.joueur]) || (m.offre != null && (S.offres || []).some(o => o.id === m.offre)));
  const aRepondre = S => (S.mail || []).filter(m => attend(S, m) && ouvert(m)).length;
  // Jours qu'il reste pour répondre, ou null s'il n'y a pas de délai
  const reste = (S, m) => { const fin = m.offre != null ? (S.offres || []).find(o => o.id === m.offre)?.fin : m.fin; return attend(S, m) && fin != null ? Math.max(0, fin - S.d) : null; };

  // Le rapport de progression, aux deux mois
  function developpement(S, suj, corps) {
    assurer(S);
    return poste(S, `dev:${S.yr}:${S.d}`, { dos: 'direction', de: 'Ton adjoint', role: 'Développement', suj, corps });
  }

  // Le compte rendu de l'adjoint quand il a remplacé les absents à ta place
  function adjoint(S, fait) {
    assurer(S);
    const nom = i => `${S.P[i].f} ${S.P[i].l}`;
    const N = typeof News !== 'undefined' ? News : require('./news.js'), premier = fait.lignes[0], qui = premier ? S.P[premier.i].l : '', n = fait.lignes.length;
    const suj = !premier ? 'Liste à long terme' : n > 1 ? N.varie(S, 'adjN', [`${qui} et ${n - 1} autre${n > 2 ? 's' : ''} : remplacés`, `${n} absents, ${n} solutions`, 'L’alignement est complet']) : premier.par == null ? `${qui} absent : un dépannage` : N.varie(S, 'adj1', [`${S.P[premier.par].l} prend la place de ${qui}`.replace(/de (?=[AEIOUYÉÈÊÎÔ])/, 'd’'), `${qui} absent : ${S.P[premier.par].l} joue`, `${S.P[premier.par].l} entre dans l’alignement`]);
    const corps = fait.lignes.map(x => x.par == null ? `${nom(x.i)} : un joueur du club-école dépanne le temps d’un match.${fait.raison ? ` ${fait.raison}` : ''}` : `${nom(x.i)} → ${nom(x.par)}${fait.rappels.includes(x.par) ? ' (rappelé)' : ''}.`);
    if (fait.ltir.length) corps.push(`Sur la liste à long terme : ${fait.ltir.map(nom).join(', ')}.`);
    return poste(S, `adj:${S.yr}:${S.d}`, { dos: 'direction', de: 'Ton adjoint', role: 'Direction', suj, corps });
  }

  // Ce que contient une offre, en mots : le courriel le garde même quand l'offre n'existe plus
  function termes(S, o) {
    const D = typeof Repechage !== 'undefined' ? Repechage : require('./draft.js'), l = x => x == null ? [] : [x];
    const mots = (js, cs) => [...js.map(i => `${S.P[i].f} ${S.P[i].l}`), ...cs.map(id => D.enPhrase(S, D.parId(S, id)))].join(', ') || 'rien';
    return { fin: o.fin, toi: o.lot ? mots(o.lot.miens, o.lot.cm) : mots(l(o.veut), l(o.cm)), eux: o.lot ? mots(o.lot.leurs, o.lot.cl) : mots(l(o.donne), l(o.cl)) };
  }
  // Un joueur au ballottage qui aiderait le club : l'adjoint prévient tout de suite
  function ballottage(S, p, x) {
    assurer(S);
    const f = S.P[x.faible];
    const v = S.teams[p.t].city, qui = `${p.p}, ${p.age} ans, cote ${Eng.ovr(p)}`, corps = [tour(S, 'bal', [`${v} vient de placer ${p.f} ${p.l} au ballottage : ${qui}.`, `Je ne m’attendais pas à voir ce nom-là : ${v} met ${p.f} ${p.l} au ballottage (${qui}).`, `${p.f} ${p.l} est au ballottage. ${v} n’a plus de place pour lui (${qui}).`, `Regarde la liste de ${v} ce matin : ${p.f} ${p.l} y est, ${qui}.`]), tour(S, 'balq', [`Il ferait mieux que ${f.f} ${f.l} (${Eng.ovr(f)}), et son salaire entre sous ton plafond.`, `Je le mettrais devant ${f.f} ${f.l} (${Eng.ovr(f)}). On a la place sous le plafond.`, `Pour nous, ce serait mieux que ${f.f} ${f.l} (${Eng.ovr(f)}), et ça passe sous le plafond.`])];
    if (x.plein) corps.push('Ta formation est pleine : il faut d’abord libérer une place.');
    return poste(S, `bal:${S.yr}:${S.d}:${p.i}`, { dos: 'direction', de: 'Ton adjoint', role: 'Direction', suj: `Ballottage : ${p.f} ${p.l}`, corps, joueur: p.i, bal: true });
  }

  // Un avis de l'adjoint, une seule fois par clé
  function avis(S, cle, suj, corps, joueur, plus) { assurer(S); return poste(S, cle, { dos: 'direction', de: 'Ton adjoint', role: 'Direction', suj, corps, ...(joueur !== undefined ? { joueur } : {}), ...plus }); }

  return { plein, suivre: (S, o, suj, t) => { assurer(S); return suivre(S, o, suj, t); }, poste: (S, cle, m) => { assurer(S); return poste(S, cle, m); }, termes, MEDECIN, medecin, effets, avis, ballottage, journalistes, toucherPresse, choix, adjoint, developpement, aRepondre, attend, offreFaite, reste, relationPresse, climatPresse, dg: (S, t, suj, texte, offre) => { assurer(S); const o = (S.offres || []).find(o => o.id === offre); const Ca = typeof Carriere !== 'undefined' ? Carriere : require('./carriere.js'); return poste(S, `dg:${S.yr}:${S.d}:${t}:${suj}`, { dos: 'echange', de: Ca.nomDG(t, S), role: `DG, ${S.teams[t].city}`, eq: t, suj, corps: [`« ${texte} »`], ...(offre !== undefined ? { offre } : {}), ...(o ? { termes: termes(S, o) } : {}) }); }, signale: (S, i, texte) => { assurer(S); const p = S.P[i]; return poste(S, `sig:${S.yr}:${S.d}:${i}`, { dos: 'agent', de: `Agent de ${nom(p)}`, role: 'Représentant', joueur: i, suj: `Réponse pour ${p.l}`, corps: [texte] }); }, nomDG, assurer, relever, repondre, prolongation, choix, ouvert, nonLus };
})();
if (typeof module !== 'undefined') module.exports = Courrier;
