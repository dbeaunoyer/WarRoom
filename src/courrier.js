/* La boîte de réception du DG : ce qui attend une décision, classé par expéditeur. Aucun accès à la page. */
const Courrier = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const R = Math.random, pick = a => a[Math.floor(R() * a.length)];
  const borne = x => Math.max(0, Math.min(100, x));
  const MAX = 80, DUREE_ENTREVUE = 5;
  // Un directeur général par club, dans l'ordre des équipes
  const DGS = ['Gordon Blake', 'Sylvie Gagnon', 'Mike Brennan', 'Dan Kowalski', 'Marc Sullivan', 'Patrick Doyle', 'Erin Tanaka', 'Lars Petersen'];
  const DEPISTEURS = ['Rosaire Tanguay', 'Doug Whitfield', 'Pekka Lahtinen'];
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

  function assurer(S) { S.mail ||= []; S.courrier ||= { vu: {}, n: 0, entrevue: S.d, tuyau: S.d }; return S; }

  // Regarde la partie et dépose les messages qui manquent. Sans effet s'il n'y a rien de neuf.
  function relever(S) {
    assurer(S);
    const avant = S.courrier.n, c = S.courrier, an = S.yr, moi = S.teams[S.me];
    if (S.obj) poste(S, `obj:${an}`, { dos: 'proprio', de: 'Bureau du propriétaire', role: moi.city, suj: 'Objectif de la saison', corps: [`Pour cette saison, la consigne tient en une phrase : ${S.obj.texte.toLowerCase()}.`, 'Je ne me mêle pas de tes décisions. Je les juge au classement et dans les gradins.'] });

    for (const o of S.offres || []) {
      const t = S.teams[o.de], p = o.veut != null ? S.P[o.veut] : null;
      poste(S, `offre:${an}:${o.id}`, { dos: 'echange', de: DGS[o.de], role: `${t.city} ${t.nick}`, eq: o.de, offre: o.id, suj: o.contre ? 'Re : ton offre' : p ? `Offre pour ${p.l}` : 'J’ai une proposition pour toi',
        corps: [o.contre ? 'J’ai regardé ce que tu proposes. Voici ce qu’il me faut pour signer.' : p ? `${p.l} m’intéresse. Voici ce que je suis prêt à faire.` : 'J’ai un besoin à combler et peut-être toi aussi. Regarde ça.', 'Ne tarde pas trop : mon offre ne restera pas là longtemps.'] });
    }

    for (const m of S.majeurs || []) {
      const p = S.P[m.i];
      if (!p) continue;
      const blessure = p.inj > 0 && /bless/i.test(`${m.genre} ${m.texte}`);
      poste(S, `maj:${an}:${m.d}:${m.i}:${m.genre}`, blessure
        ? { dos: 'medical', de: MEDECIN, role: 'Équipe médicale', joueur: p.i, suj: `Bilan : ${p.l}, ${Eng.duree(p.inj)}`, corps: [m.texte, 'Je te tiens au courant de sa réadaptation.'] }
        : { dos: 'ligue', de: m.genre === 'Record' ? 'Service des statistiques' : 'Bureau de la ligue', role: 'Ligue', joueur: p.i, suj: `${m.genre} : ${p.l}`, corps: [m.texte] });
      if (blessure && Eng.ovr(p) >= 75) poste(S, `coach:${an}:${m.d}:${m.i}`, { dos: 'direction', de: nomCoach(S), role: 'Entraîneur-chef', joueur: p.i, suj: `Il me faut quelqu’un pour remplacer ${p.l}`, corps: [`Sans ${nom(p)}, je dois rebâtir mes combinaisons.`, 'Regarde au club-école ou appelle un autre DG. Je prends ce que tu me trouves.'] });
    }

    for (const p of eff(S)) {
      if (p.demande) poste(S, `dem:${an}:${p.i}`, { dos: 'direction', de: nom(p), role: 'Joueur', joueur: p.i, suj: 'On doit se parler', corps: ['Je ne suis plus heureux ici et je ne veux pas te le cacher.', 'Si rien ne change, j’aimerais que tu regardes ailleurs pour moi.'] });
    }

    // Un agent à la fois écrit pour un contrat qui se termine
    if (S.ph === 'season' && S.d - (c.agent ?? -99) >= 14) {
      const p = eff(S).filter(p => p.k && p.k.an === 1 && !p.k.prol && !c.vu[`agent:${an}:${p.i}`]).sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0];
      if (p) { c.agent = S.d; poste(S, `agent:${an}:${p.i}`, { dos: 'agent', de: `Agent de ${nom(p)}`, role: 'Représentant', joueur: p.i, nego: true, suj: `Prolongation de ${p.l}`, corps: [`Le contrat de mon client se termine à la fin de la saison.`, 'On préfère régler ça tôt. Dis-moi quand tu veux t’asseoir.'] }); }
    }

    if (S.ph === 'season' && S.classe?.length && S.d - c.tuyau >= 18) {
      c.tuyau = S.d;
      const p = S.P[pick(S.classe.slice(0, 20))], qui = pick(DEPISTEURS);
      if (p) poste(S, `tuyau:${an}:${p.i}`, { dos: 'direction', de: qui, role: 'Dépisteur', joueur: p.i, suj: `Un nom à surveiller : ${p.l}`, corps: [pick([`J’ai vu ${nom(p)} deux soirs de suite. Il joue plus vite que les autres.`, `${nom(p)} ne fait pas de bruit, mais il est toujours à la bonne place.`, `Le banc au complet regardait ${nom(p)} hier. Je le mettrais sur ta liste.`]), 'C’est mon impression, pas une garantie.'] });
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
