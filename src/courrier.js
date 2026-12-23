/* La boîte de réception du DG : ce qui attend une décision, classé par expéditeur. Aucun accès à la page. */
const Courrier = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const R = Math.random, pick = a => a[Math.floor(R() * a.length)];
  const borne = x => Math.max(0, Math.min(100, x));
  const MAX = 80, DUREE_ENTREVUE = 5;
  // Un directeur général par club, dans l'ordre des équipes
  const DGS = (typeof E !== 'undefined' ? E : require('./engine.js')).TEAMS.map(t => t.dg);
  const MEDECIN = 'Dre Karine Phaneuf';
  const Entr = typeof Entraineurs !== 'undefined' ? Entraineurs : require('./coachs.js');
  const nomCoach = S => Entr.assurer(S) && Entr.coach(S).nom;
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
    ['Entrevue : {joueur} à l’écart', 'Sans {joueur}, peut-on encore viser les séries ?', [['Sans aucun doute.', 3, 1, 2, 'Le vestiaire relève le défi.'], ['Ce sera difficile.', -3, 0, -3, 'Les partisans s’inquiètent.'], ['On aura du renfort s’il le faut.', 2, -1, -1, 'La rumeur part.']], 'blesse'],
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
  const nom = p => `${p.f} ${p.l}`;
  // Ce qui est vrai en ce moment, et le joueur dont on parlerait
  function actualite(S) {
    const club = Eng.roster(S, S.me), fort = l => l.sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0];
    const recents = S.res.slice(0, S.r).map(r => r.find(z => z.h === S.me || z.a === S.me)).filter(Boolean).slice(-3).map(z => z.s[z.h === S.me ? 0 : 1] > z.s[z.h === S.me ? 1 : 0]);
    const lim = Math.round(S.sched.length * 5 / 7) - S.r, masse = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
    return { tout: true, serie_noire: recents.length === 3 && recents.every(x => !x), serie_chaude: recents.length === 3 && recents.every(x => x), blesse: fort(club.filter(p => p.inj >= 7 && Eng.ovr(p) >= 75)), gardien: fort(club.filter(p => p.p === 'G' && !p.inj)), recrue: fort(club.filter(p => p.age <= 20 && !p.inj)), meneur: S.P[S.capitaine]?.t === S.me ? S.P[S.capitaine] : null, limite: lim > 0 && lim <= 8, plafond: masse.espace(S, S.me) < 2500 };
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

  function poste(S, cle, m) {
    const c = S.courrier;
    if (c.vu[cle]) return null;
    c.vu[cle] = 1; c.n++;
    const msg = { id: c.n, d: S.d, yr: S.yr, lu: false, drap: false, etat: 'recu', ...m };
    S.mail.unshift(msg);
    if (S.mail.length > MAX) S.mail.length = MAX;
    return msg;
  }

  // Chaque genre de message fait le tour de ses formules avant d'en reprendre une
  const tour = (S, genre, liste) => { const r = S.courrier.rot ||= {}; return liste[(r[genre] = (r[genre] ?? -1) + 1) % liste.length]; };
  // Le mot de la médecin suit la gravité
  const MEDECIN_DIT = {
    court: [['Rien d’alarmant.', 'On le réévalue chaque matin.'], ['C’est mineur, mais je ne précipite rien.', 'Glace, repos, puis on patine.'], ['Il voulait retourner au jeu. J’ai dit non.', 'Quelques jours et ça devrait aller.'], ['Les examens sont rassurants.', 'Tu devrais le revoir bientôt.']],
    moyen: [['L’imagerie a confirmé ce qu’on craignait.', 'Je te tiens au courant de sa réadaptation.'], ['Il va manquer un bon bout.', 'Le plan de retour est déjà sur papier.'], ['Je préfère une semaine de trop qu’une rechute.', 'Prévois ton alignement sans lui.'], ['Il prend bien la nouvelle.', 'La réadaptation commence cette semaine.']],
    long: [['C’est sérieux, je ne vais pas l’enrober.', 'On parle de mois, pas de semaines.'], ['J’ai demandé un second avis. Il dit la même chose.', 'La liste des blessés à long terme s’impose.'], ['Le moral compte autant que la guérison. Passe le voir.', 'Je t’enverrai un suivi aux étapes importantes.'], ['Sa saison est compromise.', 'On ne fixe pas de date de retour pour l’instant.']],
  };
  const COACH_DIT = [
    p => [`Il me faut quelqu’un pour remplacer ${p.l}`, `Sans ${nom(p)}, je dois rebâtir mes combinaisons.`, 'Regarde au club-école ou appelle un autre DG. Je prends ce que tu me trouves.'],
    p => [`${p.l} absent : on fait quoi ?`, `Perdre ${p.l} en ce moment, ça tombe mal.`, 'Je peux patcher une semaine. Après, il me faut du renfort.'],
    p => [`Un trou à combler`, `Mon alignement de demain ne tient plus sans ${p.l}.`, 'As-tu un jeune prêt à monter ? J’aimerais le voir.'],
    p => [`Mes unités spéciales en prennent un coup`, `${p.l} jouait dans toutes les situations importantes.`, 'Je vais distribuer ses minutes, mais ne tarde pas trop.'],
  ];
  const OFFRE = [
    p => [`Offre pour ${p.l}`, `${p.l} m’intéresse. Voici ce que je suis prêt à faire.`],
    p => [`On parle de ${p.l} ?`, `Mes dépisteurs me parlent de ${p.l} depuis un mois. Regarde mon offre.`],
    p => [`${p.l} : j’ai quelque chose pour toi`, `J’ai besoin d’un joueur comme ${p.l}. Je pense que le prix est juste.`],
    p => [`Au sujet de ${p.l}`, `Avant qu’un autre t’appelle pour ${p.l}, voici ma proposition.`],
    p => [`Intéressé par ${p.l}`, `On se connaît : je ne te ferai pas perdre ton temps. C’est pour ${p.l}.`],
  ];
  const OFFRE_LIBRE = [['J’ai une proposition pour toi', 'J’ai un besoin à combler et peut-être toi aussi. Regarde ça.'], ['As-tu deux minutes ?', 'Je fais le tour de la ligue. Voici une idée qui pourrait nous aider tous les deux.'], ['Une idée d’échange', 'J’ai joué avec mes chiffres toute la soirée. Ça pourrait t’intéresser.']];
  const FIN_OFFRE = ['Ne tarde pas trop : mon offre ne restera pas là longtemps.', 'J’ai d’autres clubs à rappeler. Fais-moi signe.', 'Penses-y, mais pas pendant deux semaines.', 'Si les chiffres ne marchent pas, réponds-moi quand même.'];
  const MALHEUREUX = [['On doit se parler', 'Je ne suis plus heureux ici et je ne veux pas te le cacher.', 'Si rien ne change, j’aimerais que tu regardes ailleurs pour moi.'], ['As-tu un moment ?', 'Ça fait des semaines que je me retiens. Mon rôle ne me convient plus.', 'Je veux jouer. Ici ou ailleurs.'], ['Je préfère te le dire en face', 'J’ai parlé avec mon agent hier soir.', 'On se demande si mon avenir est encore ici.'], ['Ça ne va pas', 'Je donne tout à l’entraînement et je ne vois pas la suite.', 'Dis-moi où j’en suis, sinon trouve-moi une autre place.']];
  const AGENT = [p => [`Prolongation de ${p.l}`, 'Le contrat de mon client se termine à la fin de la saison.', 'On préfère régler ça tôt. Dis-moi quand tu veux t’asseoir.'], p => [`${p.l} : la suite`, `${p.l} aime la ville et le vestiaire.`, 'Ça ne veut pas dire qu’il signera à rabais. Parlons-nous.'], p => [`Avant le marché`, 'Des clubs vont nous appeler cet été.', 'On vous donne la première chance de vous entendre.'], p => [`Dossier ${p.l}`, 'Mon client veut savoir où il se situe dans vos plans.', 'Une offre sérieuse réglerait la question.']];
  const VU = [n => `J’ai vu ${n} deux soirs de suite. Il joue plus vite que les autres.`, n => `${n} ne fait pas de bruit, mais il est toujours à la bonne place.`, n => `Le banc au complet regardait ${n} hier. Je le mettrais sur ta liste.`, n => `J’ai conduit quatre heures pour ${n}. Aucun regret.`, n => `${n} a perdu sa bataille, puis il est retourné la gagner. J’aime ça.`, n => `Des défauts, ${n} en a. Mais pas dans la tête.`];
  const DOUTE = ['C’est mon impression, pas une garantie.', 'Je veux le revoir avant de m’avancer.', 'Mon rapport complet suivra.', 'Ça vaut un deuxième regard.'];

  function assurer(S) { S.mail ||= []; S.courrier ||= { vu: {}, n: 0, entrevue: S.d, tuyau: S.d }; return S; }

  // Regarde la partie et dépose les messages qui manquent. Sans effet s'il n'y a rien de neuf.
  function relever(S) {
    assurer(S);
    const avant = S.courrier.n, c = S.courrier, an = S.yr, moi = S.teams[S.me];
    if (S.obj) poste(S, `obj:${an}`, { dos: 'proprio', de: 'Bureau du propriétaire', role: moi.city, suj: 'Objectif de la saison', corps: [`Pour cette saison, la consigne tient en une phrase : ${S.obj.texte.toLowerCase()}.`, 'Je ne me mêle pas de tes décisions. Je les juge au classement et dans les gradins.'] });

    for (const o of S.offres || []) {
      const t = S.teams[o.de], p = o.veut != null ? S.P[o.veut] : null, cle = `offre:${an}:${o.id}`;
      if (c.vu[cle]) continue;
      const [suj, mot] = o.contre ? ['Re : ton offre', 'J’ai regardé ce que tu proposes. Voici ce qu’il me faut pour signer.'] : p ? tour(S, 'offre', OFFRE)(p) : tour(S, 'libre', OFFRE_LIBRE);
      poste(S, cle, { dos: 'echange', de: DGS[o.de], role: `${t.city} ${t.nick}`, eq: o.de, offre: o.id, suj, corps: [mot, tour(S, 'fin', FIN_OFFRE)] });
    }

    for (const m of S.majeurs || []) {
      const p = S.P[m.i];
      if (!p) continue;
      const blessure = p.inj > 0 && /bless/i.test(`${m.genre} ${m.texte}`);
      const cle = `maj:${an}:${m.d}:${m.i}:${m.genre}`;
      if (!c.vu[cle]) poste(S, cle, blessure
        ? (() => { const g = p.inj < 10 ? 'court' : p.inj < 40 ? 'moyen' : 'long', [avis, suite] = tour(S, g, MEDECIN_DIT[g]); return { dos: 'medical', de: MEDECIN, role: 'Équipe médicale', joueur: p.i, suj: `${tour(S, 'sujmed', ['Bilan', 'Infirmerie', 'Rapport médical', 'Nouvelles de la clinique'])} : ${p.l}, ${Eng.duree(p.inj)}`, corps: [tour(S, 'intro', ['Diagnostic : ', 'Verdict des examens : ', 'J’ai les résultats en main : ', 'Voici ce qu’on a trouvé : ']) + m.texte, avis, suite] }; })()
        : { dos: 'ligue', de: m.genre === 'Record' ? 'Service des statistiques' : 'Bureau de la ligue', role: 'Ligue', joueur: p.i, suj: `${m.genre} : ${p.l}`, corps: [m.texte] });
      if (blessure && Eng.ovr(p) >= 75 && !c.vu[`coach:${an}:${m.d}:${m.i}`]) { const [suj, a, b] = tour(S, 'coach', COACH_DIT)(p); poste(S, `coach:${an}:${m.d}:${m.i}`, { dos: 'direction', de: nomCoach(S), role: 'Entraîneur-chef', joueur: p.i, suj, corps: [a, b] }); }
    }

    for (const p of eff(S)) {
      if (p.demande && !c.vu[`dem:${an}:${p.i}`]) { const [suj, a, b] = tour(S, 'dem', MALHEUREUX); poste(S, `dem:${an}:${p.i}`, { dos: 'direction', de: nom(p), role: 'Joueur', joueur: p.i, suj, corps: [a, b] }); }
    }

    // Un joueur annoncé disponible, ou dont le nom circule, finit par écrire
    const inquiets = [...(S.bloc || []), ...(S.dl?.yr === S.yr ? S.dl.convoites.map(x => x.i) : [])];
    for (const i of inquiets) {
      const p = S.P[i], cle = `inq:${an}:${i}`;
      if (!p || p.t !== S.me || p.demande || c.vu[cle]) continue;
      const [suj, a, b] = tour(S, 'inq', [['C’est vrai, ce qu’on dit ?', 'Mon nom circule partout.', 'Si tu veux m’échanger, j’aimerais l’apprendre de toi.'], ['On peut se parler ?', 'Ma famille me pose des questions.', 'Je reste-tu ou pas ?'], ['J’ai entendu des rumeurs', 'Les gars du vestiaire m’en parlent.', 'Dis-moi où j’en suis.']]);
      poste(S, cle, { dos: 'direction', de: nom(p), role: 'Joueur', joueur: i, parler: true, suj, corps: [a, b] });
    }

    // Un agent à la fois écrit pour un contrat qui se termine
    if (S.ph === 'season' && S.d - (c.agent ?? -99) >= 14) {
      const p = eff(S).filter(p => p.k && p.k.an === 1 && !p.k.prol && !c.vu[`agent:${an}:${p.i}`]).sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0];
      if (p) { c.agent = S.d; const [suj, x, y] = tour(S, 'agent', AGENT)(p); poste(S, `agent:${an}:${p.i}`, { dos: 'agent', de: `Agent de ${nom(p)}`, role: 'Représentant', joueur: p.i, nego: true, suj, corps: [x, y] }); }
    }

    if (S.ph === 'season' && S.classe?.length && S.d - c.tuyau >= 18) {
      c.tuyau = S.d;
      const p = S.P[pick(S.classe.slice(0, 20))], qui = pick(S.scouts).nom;
      if (p && !c.vu[`tuyau:${an}:${p.i}`]) poste(S, `tuyau:${an}:${p.i}`, { dos: 'direction', de: qui, role: 'Dépisteur', joueur: p.i, suj: `${tour(S, 'sujvu', ['Un nom à surveiller', 'Vu hier soir', 'Retiens ce nom'])} : ${p.l}`, corps: [tour(S, 'vu', VU)(nom(p)), tour(S, 'doute', DOUTE)] });
    }

    if (S.ph === 'season' && S.d - c.entrevue >= [22, 15, 9][S.dose ?? 1]) {
      c.entrevue = S.d;
      const { n, joueur } = choisirEntrevue(S), [j, media] = pick(JOURNALISTES), dit = x => x.replaceAll('{joueur}', joueur ? nom(joueur) : 'votre joueur');
      poste(S, `ent:${an}:${S.d}`, { dos: 'media', de: j, role: media, entrevue: n, fin: S.d + DUREE_ENTREVUE, suj: dit(ENTREVUES[n][0]), corps: [tour(S, 'abord', ['Aurais-tu cinq minutes pour moi ?', 'Je boucle mon papier ce soir. Une question ?', 'On te prend en direct dans dix minutes.', 'Sans détour, si tu veux bien.', 'J’ai une question que tout le monde se pose.']), dit(ENTREVUES[n][1].replace('Gaétan Roy', nomCoach(S)))] });
    }
    for (const m of S.mail) if (m.entrevue != null && m.etat === 'recu' && (m.yr !== S.yr || S.d > m.fin)) m.etat = 'expire';
    return c.n !== avant;
  }

  const choix = m => ENTREVUES[m.entrevue][2].map(x => x[0]);
  // Répond à une demande d'entrevue ; n = -1 la décline
  function repondre(S, id, n) {
    const m = S.mail.find(m => m.id === id);
    if (!m || m.entrevue == null || m.etat !== 'recu') return null;
    if (n < 0) { m.etat = 'decline'; m.suite = 'Demande déclinée.'; return m.suite; }
    const [ton, fans, conf, moral, suite] = ENTREVUES[m.entrevue][2][n];
    S.fans = borne((S.fans ?? 55) + fans); S.confiance = borne((S.confiance ?? 60) + conf);
    for (const p of eff(S)) p.moral = borne((p.moral ?? 70) + moral);
    m.etat = 'repondu'; m.reponse = ton; m.suite = suite;
    return suite;
  }

  const ouvert = m => m.etat !== 'archive' && m.etat !== 'supprime';
  const nonLus = S => (S.mail || []).filter(m => !m.lu && m.etat !== 'archive' && m.etat !== 'supprime').length;

  return { DGS, assurer, relever, repondre, choix, ouvert, nonLus };
})();
if (typeof module !== 'undefined') module.exports = Courrier;
