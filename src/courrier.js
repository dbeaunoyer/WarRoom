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
  const JOURNALISTES = [['Julie Fontaine', 'Le Continent sportif'], ['Kevin Marsh', 'Ligne bleue, à la radio'], ['Isabelle Côté', 'La Tribune du hockey']];
  // [sujet, question, [ton, partisans, confiance du propriétaire, moral, ce qui en sort][]]
  const ENTREVUES = [
    ['Entrevue : ta première vision', 'Qu’est-ce que les partisans doivent attendre de toi cette saison ?', [['Ambitieux : on vise la Coupe.', 6, 2, 1, 'La ville s’emballe. Il faudra livrer.'], ['Prudent : on construit.', -2, 3, 0, 'Le propriétaire apprécie la mesure.'], ['Protecteur : je crois en mes joueurs.', 1, -1, 4, 'Le vestiaire retient la phrase.']]],
    ['Entrevue : le marché des échanges', 'Es-tu acheteur ou vendeur ?', [['Acheteur, sans hésiter.', 4, -1, 1, 'Les attentes montent d’un cran.'], ['J’écoute tout le monde.', 0, 2, -3, 'Certains joueurs se demandent s’ils sont visés.'], ['Mon groupe me convient.', -1, 0, 4, 'Les joueurs respirent.']]],
    ['Entrevue : ton entraîneur', 'Gaétan Roy a-t-il toujours ta confiance ?', [['Entière et sans réserve.', 0, -1, 3, 'La question est close pour un temps.'], ['Tout le monde doit faire mieux.', 2, 3, -4, 'Le message passe, le vestiaire se raidit.'], ['On en parle à l’interne.', -2, 1, 0, 'Les journalistes restent sur leur faim.']]],
    ['Entrevue : la relève', 'Verra-t-on des jeunes bientôt ?', [['Ils auront leur chance.', 4, 0, -1, 'Les partisans guettent les rappels.'], ['Seulement quand ils seront prêts.', 0, 2, 1, 'Une réponse de gestionnaire.'], ['Les vétérans d’abord.', -3, 0, 3, 'Les anciens apprécient.']]],
    ['Entrevue : le prix des billets', 'Le spectacle vaut-il le prix demandé ?', [['On vous doit mieux.', 5, -3, 0, 'La franchise plaît dans les gradins.'], ['Venez voir, vous jugerez.', 1, 1, 0, 'Sobre et correct.'], ['La qualité a un coût.', -5, 3, 0, 'Grogne sur les tribunes téléphoniques.']]],
  ];
  const nom = p => `${p.f} ${p.l}`;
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
      const n = (c.tour = (c.tour ?? -1) + 1) % ENTREVUES.length, [j, media] = pick(JOURNALISTES);
      poste(S, `ent:${an}:${S.d}`, { dos: 'media', de: j, role: media, entrevue: n, fin: S.d + DUREE_ENTREVUE, suj: ENTREVUES[n][0], corps: ['Aurais-tu cinq minutes pour moi ?', ENTREVUES[n][1].replace('Gaétan Roy', nomCoach(S))] });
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
