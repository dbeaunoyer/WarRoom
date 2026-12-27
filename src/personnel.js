/* Le personnel de soutien : huit postes par club, un bassin sans emploi, des contrats, des entrevues,
   des congédiements et de l'ambition. Aucun accès à la page. Les noms sont inventés.
   Le hasard vient de l'état de la partie : recharger ne change pas la suite. */
const Personnel = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const K = () => typeof Entraineurs !== 'undefined' ? Entraineurs : require('./coachs.js');
  const Presse = () => typeof News !== 'undefined' ? News : require('./news.js');
  const Cour = () => typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js');
  const Dep = () => typeof Depistage !== 'undefined' ? Depistage : require('./depistage.js');
  const borne = (x, a, b) => Math.max(a, Math.min(b, x)), non = raison => ({ ok: false, raison });

  /* ---------- Les postes ---------- */
  const METIERS = {
    att: { n: 'Adjoint à l’attaque', c: 'Attaque', dep: 'ent', h: ['Avantage numérique', 'Créativité'], sal: 500, vide: 'Ton avantage numérique s’organise tout seul.' },
    def: { n: 'Adjoint à la défense', c: 'Défense', dep: 'ent', h: ['Désavantage numérique', 'Jeunes défenseurs'], sal: 480, vide: 'Personne ne prépare ton désavantage numérique.' },
    gar: { n: 'Entraîneur des gardiens', c: 'Gardiens', dep: 'ent', h: ['Technique', 'Confiance'], sal: 210, vide: 'Tes gardiens travaillent seuls dans leur coin.' },
    vid: { n: 'Entraîneur vidéo', c: 'Vidéo', dep: 'ent', h: ['Œil', 'Préparation'], sal: 160, vide: 'Tes contestations se décident à l’œil.' },
    med: { n: 'Médecin en chef', c: 'Médecin', dep: 'med', h: ['Diagnostic', 'Prudence'], sal: 280, vide: 'Tes blessés attendent leur tour à la clinique.' },
    phy: { n: 'Préparateur physique', c: 'Physique', dep: 'per', h: ['Endurance', 'Prévention'], sal: 130, vide: 'Chacun s’entraîne à sa façon.' },
    equ: { n: 'Gérant de l’équipement', c: 'Équipement', dep: 'equ', h: ['Aiguisage', 'Débrouillardise'], sal: 110, vide: 'Quelqu’un a oublié les bâtons à l’aéroport.' },
    ana: { n: 'Analyste', c: 'Analyste', dep: 'ana', h: ['Chiffres', 'Marché'], sal: 170, vide: 'Tu négocies sans comparables.' }
  };
  const CLES = Object.keys(METIERS), DEPS = [['ent', 'Entraîneurs'], ['med', 'Médical'], ['per', 'Performance'], ['equ', 'Équipement'], ['ana', 'Analytique']];
  const LIBRES = { att: 8, def: 8, gar: 7, vid: 7, med: 6, phy: 7, equ: 6, ana: 7 };

  /* ---------- Les gens ---------- */
  const PM = ['Félix', 'Hal', 'Ilkka', 'Noah', 'Bruno', 'Wade', 'Rémi', 'Owen', 'Sébastien', 'Lukas', 'Guillaume', 'Trent', 'Olivier', 'Dale', 'Mathis', 'Kari', 'Yannick', 'Ross', 'Étienne', 'Petr', 'Vincent', 'Clark', 'Raphaël', 'Stig', 'Normand', 'Brock', 'Hugues', 'Emil', 'Carl', 'Duncan', 'Tristan', 'Jonas'];
  const PF = ['Sandra', 'Priyanka', 'Annie', 'Karin', 'Mélissa', 'Erika', 'Joanie', 'Heather', 'Camille', 'Linnea', 'Sophie', 'Dana', 'Valérie', 'Tuuli', 'Geneviève', 'Megan', 'Catherine', 'Ingrid', 'Noémie', 'Brooke'];
  const NF = ['Marchand', 'Norgren', 'Salminen', 'Pettersen', 'Castel', 'Holloway', 'Lavoie', 'Rao', 'Beaudry', 'Whitcomb', 'Karjala', 'Desmeules', 'Hartnell-Roy', 'Vesely', 'Paquin', 'Stenberg', 'Aldridge', 'Thériault', 'Boisclair', 'Kowalski', 'Lachance-Ross', 'Dufresne', 'Merrick', 'Sauriol', 'Eklund', 'Tanguay-Bell', 'Radford', 'Houde', 'Nyberg', 'Charlebois', 'Prescott', 'Lamarre', 'Svoboda', 'Gingras', 'Fairley', 'Arseneault', 'Koskela', 'Deslauriers', 'Mercer', 'Bissonnette', 'Halvorsen', 'Cormier', 'Pruitt', 'Vaillancourt', 'Oakes', 'Ferron', 'Lindahl', 'Racine', 'Cartwright', 'Poulin', 'Jelinek', 'Sirois-Webb', 'Bélisle', 'Granger', 'Ashby', 'Leclair', 'Moreau-King', 'Tellier', 'Hedlund', 'Brassard'];
  const melange = n => { n = Math.imul(n ^ (n >>> 15), 2246822507); n = Math.imul(n ^ (n >>> 13), 3266489909); return (n ^ (n >>> 16)) >>> 0; };
  const jet = (n, sel = 1) => melange(n * 7919 + sel * 104729 + 17) / 4294967296;
  function hasard(S) { const p = S.pers; p.tir = (p.tir || 0) + 1; return melange(p.sem + p.tir * 15485863) / 4294967296; }
  const parmi = (S, l) => l[Math.floor(hasard(S) * l.length)];
  const cloche = S => (hasard(S) + hasard(S) + hasard(S)) / 1.5 - 1;

  // Ses études : diplômes du métier [diplôme, lieu, durée, âge à la fin], puis une formation complémentaire.
  // Le numéro de la personne choisit : toujours les mêmes pour elle.
  const U = 'Université', C = 'Cégep', P = 'Centre de formation professionnelle';
  const ENTR = [['Baccalauréat en intervention sportive', U, 3, 22], ['Baccalauréat en éducation physique et à la santé', U, 4, 23], ['Baccalauréat en kinésiologie', U, 3, 22], ['Certificat en entraînement sportif', U, 1, 24], ['Maîtrise en sciences de l’activité physique', U, 2, 25]];
  const HAUTE = ['Certification d’entraîneur, haute performance', 'Diplôme avancé d’entraîneur', 'Certification d’entraîneur, développement'];
  const ETUDES = {
    att: [ENTR, [...HAUTE, 'Formation en développement des habiletés']],
    def: [ENTR, [...HAUTE, 'Formation en développement des défenseurs']],
    gar: [[...ENTR, ['Baccalauréat en psychologie', U, 3, 22]], ['Certification d’entraîneur des gardiens, niveau 3', 'Certification d’entraîneur des gardiens, niveau 2', 'Formation en préparation mentale']],
    vid: [[['DEC en techniques de l’informatique', C, 3, 20], ['Baccalauréat en informatique', U, 3, 22], ['DEC en production télévisuelle', C, 3, 20], ['Baccalauréat en intervention sportive', U, 3, 22]], ['Certification en analyse vidéo sportive', 'Formation en analyse de la performance', 'Certification d’entraîneur, développement']],
    med: [[['Doctorat en médecine, médecine familiale', U, 7, 27], ['Doctorat en médecine, chirurgie orthopédique', U, 10, 30], ['Doctorat en médecine, médecine d’urgence', U, 10, 30], ['Doctorat en médecine, médecine physique et réadaptation', U, 10, 30]], ['Diplôme de médecine du sport', 'Formation en gestion des commotions cérébrales', 'Surspécialité en traumatologie sportive']],
    phy: [[['Baccalauréat en kinésiologie', U, 3, 22], ['Maîtrise en physiologie de l’exercice', U, 2, 25], ['Maîtrise en physiothérapie', U, 5, 24], ['Baccalauréat en thérapie du sport', U, 4, 23]], ['Certification en force et conditionnement', 'Formation en nutrition sportive', 'Certification en prévention des blessures']],
    equ: [[['DEP en mécanique industrielle', P, 2, 20], ['DEP en soudage-montage', P, 2, 20], ['DEP en cordonnerie', P, 1, 19], ['Diplôme d’études secondaires', 'École secondaire', 5, 17]], ['Formation en aiguisage et profilage de patins', 'Formation en ajustement d’équipement de protection', 'Formation en entretien d’équipement de gardien']],
    ana: [[['Baccalauréat en statistique', U, 3, 22], ['Maîtrise en mathématiques appliquées', U, 2, 25], ['Baccalauréat en actuariat', U, 3, 22], ['Maîtrise en science des données', U, 2, 25], ['Doctorat en statistique', U, 4, 29]], ['Formation en analytique sportive', 'Formation en apprentissage automatique', 'Certificat en visualisation de données']],
    dep: [[['Baccalauréat en intervention sportive', U, 3, 22], ['Baccalauréat en administration', U, 3, 22], ['DEC en sciences humaines', C, 2, 19], ['Baccalauréat en éducation physique et à la santé', U, 4, 23], ['Certificat en gestion du sport', U, 1, 24]], ['Formation en évaluation de joueurs', 'Certification d’entraîneur, développement', 'Formation en recrutement sportif']],
    che: [[...ENTR, ['Baccalauréat en administration', U, 3, 22], ['Baccalauréat en enseignement', U, 4, 23]], ['Certification d’entraîneur, haute performance', 'Diplôme avancé d’entraîneur']]
  };
  const VILLES = ['Montréal', 'Québec', 'Sherbrooke', 'Trois-Rivières', 'Ottawa', 'Moncton', 'Toronto', 'Halifax', 'Winnipeg', 'Calgary', 'Edmonton', 'Vancouver', 'Saskatoon', 'Boston', 'Minneapolis', 'Denver'];
  const CEGEPS = ['Montréal', 'Québec', 'Sherbrooke', 'Trois-Rivières', 'Gatineau', 'Rimouski', 'Saguenay', 'Laval'];
  const MOTS = ['Je connais mon rôle, et je veux aider ce groupe à gagner.', 'Je préfère les faits aux discours.', 'Je ne promets rien. Je travaille.', 'Je veux comprendre l’équipe avant de changer quoi que ce soit.', 'Mon téléphone reste ouvert, même les jours de congé.', 'Je dis les choses directement, dans le bureau, pas dans les médias.', 'Je demande beaucoup aux autres, et encore plus à moi.', 'J’apprends encore à chaque saison.', 'La préparation, c’est la moitié du travail.', 'Je parle peu, mais je suis clair.', 'J’ai déjà gagné. Je sais ce que ça demande.', 'Je cherche un endroit où rester longtemps.', 'Les détails font la différence en fin de match.', 'J’ai commencé dans les petites ligues. Ça m’a tout appris.', 'Un joueur bien encadré progresse plus vite.', 'Je veux que chacun sache ce qu’on attend de lui.'];
  const fem = (p, t) => p.g === 'f' ? t.replace(/\bIl\b/g, 'Elle').replace(/\bil\b/g, 'elle').replace(/sauf lui\b/g, 'sauf elle').replace(/Habitué /g, 'Habituée ') : t;
  // Rend le diplôme, l'école et sa durée, l'année de la fin (si l'âge est connu) et la formation
  function etudes(S, p) {
    const [l, f] = ETUDES[p.m], prend = (t, k) => t[Math.floor(jet(p.id, k) * t.length)], [nom, lieu, duree, fin] = prend(l, 5);
    const ville = prend(/^(DEC|DEP|Dip)/.test(nom) ? CEGEPS : VILLES, 9);
    return { nom, ecole: `${lieu} à ${ville}`, duree, an: p.age ? 2025 + S.yr - p.age + fin : null, plus: prend(f, 10) };
  }
  const mot = p => MOTS[Math.floor(jet(p.id, 6) * MOTS.length)];
  const TRAITS = [['Ambition', 'veut monter, et ne s’en cache pas'], ['Fidélité', 'aime rester à la même place'], ['Franchise', 'dit ce qu’il faut entendre'], ['Calme', 'ne hausse jamais le ton'], ['Exigence', 'refait tout jusqu’à ce que ce soit parfait']];
  const trait = p => TRAITS[Math.floor(jet(p.id, 7) * TRAITS.length)];

  // Ce que chaque caractère change, dit tel quel dans sa fiche
  const EFFET_TRAIT = {
    Ambition: 'Il demande un peu plus, et les autres clubs l’appellent vite pour un meilleur poste.',
    Fidélité: 'Il demande un peu moins, et refuse presque toujours de parler aux autres clubs.',
    Franchise: 'Quand quelque chose cloche, il te l’écrit, même si tu ne veux pas l’entendre.',
    Calme: 'Tes joueurs prennent mieux les défaites.',
    Exigence: 'Tes jeunes progressent plus vite, mais il use le moral des 32 ans et plus.',
  };
  const BANC_GYM = ['ent', 'per'];
  const effetTrait = p => { const t = trait(p)[0], x = t === 'Exigence' && !BANC_GYM.includes(METIERS[p.m].dep) ? 'Il refait son travail jusqu’à ce que ce soit parfait.' : EFFET_TRAIT[t]; return p.g === 'f' ? x.replace(/^Il /, 'Elle ').replace(' il ', ' elle ') : x; };
  // La même chose en quelques mots, pour la rangée fermée
  const traitCourt = p => ({ Ambition: 'Attire vite les autres clubs', Fidélité: 'Veut rester avec le club', Franchise: 'Te dit ce qui cloche', Calme: 'Aide à oublier les défaites', Exigence: BANC_GYM.includes(METIERS[p.m].dep) ? 'Pousse fort les jeunes' : 'Refait tout jusqu’au bout' })[trait(p)[0]];
  const cote = p => Math.round(40 + (p.a[0] + p.a[1]) / 2 * 3);
  const salaire = (m, a, age) => Math.round(METIERS[m].sal * borne(.45 + ((a[0] + a[1]) / 2 - 7) * .11 + (age > 55 ? .08 : age < 36 ? -.1 : 0), .4, 1.75) / 10) * 10;
  function creer(S, m, t, vise = 12) {
    const x = S.pers, id = ++x.nid, pris = new Set(x.l.map(p => p.nom)); let nom, g, n = 0;
    do { g = hasard(S) < (m === 'med' || m === 'ana' ? .42 : .2) ? 'f' : 'm'; nom = `${m === 'med' ? g === 'f' ? 'Dre ' : 'Dr ' : ''}${parmi(S, g === 'f' ? PF : PM)} ${parmi(S, NF)}`; } while (pris.has(nom) && ++n < 40);
    const age = 28 + Math.floor(hasard(S) * 34), a = [0, 1].map(() => borne(Math.round(vise + cloche(S) * 5.5), 5, 19));
    const p = { id, nom, g, age, m, a, t, an: t === null ? 0 : 1 + Math.floor(hasard(S) * 4), dep: S.yr };
    p.sal = salaire(m, a, age); if (age < 38) p.pot = borne(Math.max(...a) + 1 + Math.floor(hasard(S) * 4), 8, 19);
    x.l.push(p); return p;
  }

  /* ---------- Mise en place ---------- */
  function assurer(S) {
    if (S.ligue) return S; // à plusieurs, chaque club garde un personnel moyen
    if (S.pers) { contratCoach(S); return S; }
    K().assurer(S);
    S.pers = { l: [], nid: 0, sem: melange((S.P[7]?.i ?? 7) * 31 + S.yr * 1009 + S.P.slice(0, 20).reduce((s, p) => s + p.a[0] * 13 + p.n, 0) + S.me * 97), vu: {}, an: S.yr, cpt: {}, dits: [] };
    for (const t of S.teams) for (const m of CLES) creer(S, m, t.id);
    // Une partie déjà commencée garde sa médecin
    const doc = de(S, 'med'); if (doc) { doc.nom = Cour().MEDECIN; doc.g = 'f'; doc.age = 49; doc.a = [15, 13]; doc.sal = salaire('med', doc.a, 49); }
    for (const p of equipe(S)) { p.an = Math.max(2, p.an); p.dep = S.yr - Math.floor(jet(p.id, 8) * 6); }
    for (const m of CLES) for (let n = 0; n < LIBRES[m]; n++) creer(S, m, null, n ? 11.5 : 15);
    contratCoach(S);
    S.pers.bud = budget0(S);
    reperes(S);
    return S;
  }
  // De quoi remplacer ton entraîneur-chef dès le premier jour, même en payant encore l'ancien
  const budget0 = S => Math.max(4500, Math.ceil((engage(S) + Math.max(1500, 200 + Math.min(...K().libres(S).map(i => K().par(S, i).salaire)))) / 100) * 100);
  // Un nouveau club : son personnel est déjà en poste, avec le budget qui va avec
  function arriver(S) { for (const m of CLES) { const p = de(S, m) || creer(S, m, S.me); p.an = Math.max(1, p.an); } contratCoach(S); S.pers.bud = budget0(S); reperes(S); }
  // Le contrat de ton entraîneur-chef : posé une fois, à son arrivée
  function contratCoach(S) { const i = S.bancs[S.me]; if (S.pers.chef?.i !== i) S.pers.chef = { i, an: 2 + Math.floor(jet(i, 9) * 2), sal: K().coach(S).salaire }; return S.pers.chef; }
  const trouver = (S, id) => S.pers.l.find(p => p.id === +id);
  const equipe = (S, t = S.me) => S.pers.l.filter(p => p.t === t && !p.chef);
  function de(S, m, t = S.me) { return S.pers?.l.find(p => p.t === t && p.m === m && !p.chef) || null; }
  const libres = (S, m) => S.pers.l.filter(p => p.t === null && !p.chef && (!m || p.m === m)).sort((a, b) => cote(b) - cote(a));
  const du = S => (S.indemnites || []).reduce((s, x) => s + x.salaire, 0);
  const engage = S => (S.pers.chef?.sal ?? K().coach(S).salaire) + equipe(S).reduce((s, p) => s + p.sal, 0) + du(S);
  const reste = S => S.pers.bud - engage(S);

  /* ---------- Ce que ça change ---------- */
  // Le bon match : une force ne sert que si ton équipe en a besoin
  function utile(S, t, m) {
    const c = S.pers.ut ||= {}, k = `${t}${m}`, j = Math.floor(S.d / 6) + S.yr * 100; if (c[k]?.[0] === j) return c[k][1];
    const r = Eng.roster(S, t), def = r.filter(p => p.p === 'D'), g = r.filter(p => p.p === 'G').sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0], age = r.reduce((s, p) => s + p.age, 0) / (r.length || 1);
    const v = m === 'att' ? borne(.7 + r.filter(p => p.p !== 'G' && p.p !== 'D' && p.a[1] >= 14).length * .1, .7, 1.3) : m === 'def' ? borne(.6 + def.filter(p => p.age <= 23).length * .25, .6, 1.4) : m === 'gar' ? (g?.age <= 26 ? 1.3 : g?.age >= 33 ? .7 : 1) : m === 'phy' ? borne(1 + (age - 27) * .12, .7, 1.3) : 1;
    c[k] = [j, v]; return v;
  }
  const RAISON = {
    att: v => v >= 1.1 ? 'Tu as des passeurs : ses jeux vont vivre.' : v < .9 ? 'Peu de passeurs chez toi : ses jeux seront gaspillés.' : 'Ton attaque peut suivre ses idées.',
    def: v => v >= 1.1 ? 'Tes jeunes défenseurs ont besoin de quelqu’un comme ça.' : v < .9 ? 'Presque aucun jeune défenseur à former chez toi.' : 'Un jeune défenseur ou deux en profiteront.',
    gar: v => v >= 1.1 ? 'Ton gardien est jeune : le meilleur moment pour l’encadrer.' : v < .9 ? 'Ton gardien a déjà ses habitudes : peu de place pour progresser.' : 'Ton gardien est au milieu de sa carrière. Un bon appui.',
    phy: v => v >= 1.1 ? 'Ton équipe est âgée : la prévention compte double.' : v < .9 ? 'Ton équipe est jeune et récupère déjà vite.' : 'Un groupe d’âge moyen. Effet normal.',
    vid: () => 'Utile dans toutes les équipes.', med: () => 'Utile dans toutes les équipes.', equ: () => 'Utile dans toutes les équipes.', ana: () => 'Utile à ton bureau, tous les jours.'
  };
  const accord = (S, m) => { const v = utile(S, S.me, m); return { v, nom: v >= 1.1 ? 'Très bon match' : v < .9 ? 'Peu utile ici' : 'Bon match', mot: RAISON[m](v) }; };
  // L'écart à la moyenne de la ligue, pondéré par l'utilité. Un poste vide compte comme un 8.
  function eff(S, t, m, n) { if (!S.pers) return 0; const p = de(S, m, t), d = (p ? p.a[n] : 8) - 12; return d * (d > 0 ? utile(S, t, m) : 1); }
  // Une fois par match : tout ce dont le moteur a besoin
  const pourMatch = (S, t) => S.pers ? { an: eff(S, t, 'att', 0), cre: eff(S, t, 'att', 1), dn: eff(S, t, 'def', 0), cnf: eff(S, t, 'gar', 1), oeil: eff(S, t, 'vid', 0), pre: eff(S, t, 'vid', 1), prv: eff(S, t, 'phy', 1), aig: eff(S, t, 'equ', 0), chi: eff(S, t, 'ana', 0) } : null;
  const voyage = (S, t) => borne(1 - .04 * eff(S, t, 'equ', 1), .6, 1.3);
  const pct = x => `${x > 0 ? '+' : x < 0 ? '−' : ''}${String(Math.abs(Math.round(x * 10) / 10)).replace('.', ',')} %`;
  const EFFETS = {
    att: [d => ['Avantage numérique', pct(d * .8), 'Des chances plus dangereuses à 5 contre 4.'], d => ['Jeu à forces égales', pct(d * .25), 'Des entrées de zone moins prévisibles.']],
    def: [d => ['Désavantage numérique', pct(d * .8), 'L’adversaire obtient de moins bons tirs.'], d => ['Jeunes défenseurs', pct(d * 3), 'Leur chance de progresser l’été, à 23 ans et moins.']],
    gar: [d => ['Progression des gardiens', pct(d * 3), 'Leur chance de s’améliorer l’été.'], d => ['Régularité', pct(d * .3), 'De meilleurs soirs, et des mauvais moins longs.']],
    vid: [d => ['Contestations', pct(d * 3), 'Des reprises plus claires avant de décider.'], d => ['Après la première', pct(d * .2), 'Tes ajustements mordent entre les périodes.']],
    med: [d => ['Guérison', pct(d * 2), 'Des blessés de retour plus vite.'], d => ['Rechutes évitées', pct(d * 5), 'Personne ne revient trop tôt.']],
    phy: [d => ['Récupération', pct(d * 1.5), 'Des jambes plus fraîches entre les matchs.'], d => ['Blessures évitées', pct(d * 2.5), 'Moins de blessures pendant les matchs.']],
    equ: [d => ['Coup de patin', pct(d * .12), 'Un petit rien, à chaque présence.'], d => ['Fatigue des voyages', pct(-d * 4), 'Tout est prêt à l’arrivée.']],
    ana: [d => ['Plan de match', pct(d * .15), 'Il trouve les failles de l’adversaire.'], d => ['Prix de tes contrats', pct(-d * .4), 'De bons comparables à la table.']]
  };
  const change = (S, p) => p.a.map((n, i) => { const d = n - 12, x = d * (d > 0 ? utile(S, S.me, p.m) : 1); return [x, ...EFFETS[p.m][i](x)]; });

  /* ---------- Ce que tu sais de lui ---------- */
  // 5 au départ, 3 après un appel à son ancien club, 1 après une entrevue, 0 chez toi
  const flou = (S, p) => p.t === S.me ? 0 : S.pers.vu[p.id] ?? 3;
  function vues(S, p) { const f = flou(S, p); return p.a.map((n, i) => { if (!f) return [n, n]; const dec = Math.round((jet(p.id, 20 + i) * 2 - 1) * f * .6); return [borne(n + dec - f, 1, 20), borne(n + dec + f, 1, 20)].map((x, k) => k ? Math.max(x, n) : Math.min(x, n)); }); }
  function coteVue(S, p) { const v = vues(S, p), c = k => Math.round(40 + (v[0][k] + v[1][k]) / 2 * 3); return [c(0), c(1)]; }
  const texteCote = (S, p) => { const [a, b] = coteVue(S, p); return a === b ? `${a}` : `${a} à ${b}`; };
  const PARCOURS = 3;
  const essais = S => { const e = S.pers.ess; return e && e.s === S.yr * 100 + Math.floor(S.d / 7) ? PARCOURS - e.n : PARCOURS; };
  function enquete(S, id, quoi) {
    const p = trouver(S, id); if (!p || p.t === S.me) return non('Tu le connais déjà.');
    const f = flou(S, p), neuf = quoi === 'entrevue' ? 0 : 2; if (f <= neuf) return non('Tu sais déjà ce que ça t’apprendrait.');
    if (!essais(S)) return non('Trois démarches par semaine, pas plus. Reviens dans quelques jours.');
    const s = S.yr * 100 + Math.floor(S.d / 7), e = S.pers.ess; S.pers.ess = e?.s === s ? { s, n: e.n + 1 } : { s, n: 1 };
    S.pers.vu[p.id] = neuf;
    const m = METIERS[p.m], fort = p.a[0] >= p.a[1] ? 0 : 1, hi = p.a[fort], lo = p.a[1 - fort];
    const bon = hi >= 15 ? 'vraiment au-dessus du lot' : hi >= 12 ? 'solide' : 'correct, sans plus';
    const dit = quoi === 'entrevue'
      ? [`« ${mot(p)} »`, `Son point fort : ${m.h[fort].toLowerCase()}. C’est ${bon}.`, lo <= 9 ? `Un point plus faible : ${m.h[1 - fort].toLowerCase()}.` : `L’autre moitié du poste se tient : ${m.h[1 - fort].toLowerCase()}.`]
      : [`Ce que son ancien club vante : ${m.h[fort].toLowerCase()}. C’est ${bon}.`, lo <= 9 ? `Un silence, par contre, sur ceci : ${m.h[1 - fort].toLowerCase()}.` : 'Aucune mauvaise surprise dans son dossier.'];
    return { ok: true, dit, cote: texteCote(S, p) };
  }

  /* ---------- L'avis de l'entraîneur-chef ---------- */
  /* Le banc : départ du chef, embauche, intérim */
  function departChef(S, ix, c) {
    const k = K().par(S, ix), it = S.pers.interim;
    if (it?.i === ix) {
      // L'intérim retourne à son ancien poste, ou part avec une indemnité si la place est prise
      const p = trouver(S, it.id); delete S.pers.interim; if (!p) return;
      delete p.chef; if (de(S, p.m) && de(S, p.m) !== p) { congedier(S, p.id); return; } p.t = S.me; return;
    }
    if (k.pid !== undefined) { k.libre = true; }
    if ((c?.an ?? 2) > 0) S.indemnites.push({ nom: k.nom, salaire: c?.sal ?? k.salaire, an: c?.an ?? 2, coach: ix });
    const l = S.pers.chefs ||= []; if (!l.includes(ix)) l.push(ix);
  }
  // Payé jusqu'au bout, l'ancien reste dans ton budget : c'est le vrai prix d'un congédiement
  function engagerChef(S, i, an = 3) {
    assurer(S); const k = K().par(S, i), sal = k.salaire;
    contratCoach(S); const manque = sal - reste(S); if (manque > 0) return non(`Il te manque ${manque} k$ dans ton budget de personnel.`);
    const r = K().congedier(S, i); if (!r.ok) return r;
    S.pers.chef = { i, an, sal }; S.indemnites = S.indemnites.filter(x => x.coach !== i); k.libre = false; S.pers.chefs = (S.pers.chefs || []).filter(x => x !== i);
    return r;
  }
  function interim(S, id) {
    const x = promouvoir(S, id); if (!x.ok) return x;
    const p = x.p, r = K().remplacer(S, x.i); p.chef = true; S.pers.interim = { id: p.id, i: x.i, r: S.r || 0 }; S.pers.chef = { i: x.i, an: Math.max(1, p.an), sal: p.sal };
    return { ...r, p };
  }
  function confirmer(S, an = 2) {
    const it = S.pers.interim; if (!it) return non('Personne n’est là par intérim.');
    const k = K().par(S, it.i), p = trouver(S, it.id), sal = enChef(p).salaire; if (sal - S.pers.chef.sal > reste(S)) return non(`Il te manque ${sal - S.pers.chef.sal - reste(S)} k$ dans ton budget de personnel.`);
    k.salaire = sal; S.pers.chef = { i: it.i, an, sal }; delete S.pers.interim; return { ok: true, nom: k.nom, sal };
  }
  const affinite = (S, p) => { const x = jet(p.id * 61 + S.bancs[S.me] * 7, 11); return x > .8 ? 1 : x < .15 ? -1 : 0; };
  const AVIS = { 1: ['Ils ont déjà travaillé ensemble. Le courant passe.', 'C’est le candidat qu’il voulait.', 'Ils ont la même façon de voir le jeu.'], '-1': ['Ils ne se sont pas quittés en bons termes.', 'Il a des réserves sur sa façon de travailler.', 'Il aurait préféré un autre candidat.'], 0: ['Il n’a pas d’objection.', 'Il le connaît de réputation.', 'Il veut le voir travailler avant de parler.'] };
  const AVIS_F = { 1: ['Ils ont déjà travaillé ensemble. Le courant passe.', 'C’est le candidat qu’elle voulait.', 'Ils ont la même façon de voir le jeu.'], '-1': ['Ils ne se sont pas quittés en bons termes.', 'Elle a des réserves sur sa façon de travailler.', 'Elle aurait préféré un autre candidat.'], 0: ['Elle n’a pas d’objection.', 'Elle le connaît de réputation.', 'Elle veut le voir travailler avant de parler.'] };
  const avisCoach = (S, p) => { const v = affinite(S, p); return { v, mot: (K().femme(K().coach(S)) ? AVIS_F : AVIS)[v][Math.floor(jet(p.id, 12) * 3)] }; };
  // Un homme de confiance de plus, ou quelqu'un qu'on lui impose : l'humeur du coach s'en ressent un mois
  const humeur = S => S.pers?.hum?.fin > S.d && S.pers.hum.an === S.yr ? S.pers.hum.v : 0;
  function reagir(S, p) { const v = METIERS[p.m].dep === 'ent' ? affinite(S, p) : 0; if (v) S.pers.hum = { v, fin: S.d + 30, an: S.yr }; return v; }

  /* ---------- Engager, prolonger, congédier ---------- */
  const veut = (S, p, an = 2) => Math.round(Math.max(p.sal, salaire(p.m, p.a, p.age)) * (p.t === S.me ? 1.05 : 1) * ({ Fidélité: .95, Ambition: 1.06 }[trait(p)[0]] || 1) * (an >= 3 ? .97 : an === 1 ? 1.05 : 1) / 10) * 10;
  const interet = (S, p) => { const x = jet(p.id + S.yr * 17, 13), c = cote(p); return c >= 80 ? 2 + (x > .5 ? 1 : 0) : c >= 74 ? (x > .4 ? 1 : 0) : 0; };
  /* L'offre part, la réponse arrive le lendemain par courriel (tout de suite l'été). On peut offrir moins : le risque monte. */
  const offreA = (S, id) => (S.pers.off || []).find(o => o.id === +id);
  const reserve = S => (S.pers.off || []).reduce((s, o) => s + o.sal, 0);
  function chance(S, p, sal, an) { const r = sal / veut(S, p, an); return borne((r >= 1 ? .96 + (r - 1) : 1 - (1 - r) * 6) - (r >= 1.05 ? .04 : .13) * interet(S, p), .02, .99); }
  // Celui qu'on remplacerait a une offre ailleurs : engager son successeur, c'est le laisser partir (rien à payer), pas le congédier
  const partant = (S, m) => { const a = attend(S); return a && a.p.m === m ? a : null; };
  // Un seul poste, une seule personne : les autres offres pour ce poste tombent
  function retirer(S, m) { const l = S.pers.off || [], x = l.filter(o => trouver(S, o.id)?.m === m); S.pers.off = l.filter(o => !x.includes(o)); return x.map(o => trouver(S, o.id).nom); }
  const libere = (S, m) => partant(S, m)?.p.sal || 0;
  function offrir(S, id, an, sal) {
    assurer(S); const p = trouver(S, id); if (!p || p.t !== null || p.chef) return non('Cette personne n’est plus disponible.');
    if (offreA(S, id)) return non('Ton offre est déjà partie. Réponse demain.');
    if (S.pers.froid?.[p.id] > S.yr * 1000 + S.d) return non(`${p.nom} ne veut plus te parler pour l’instant.`);
    const manque = sal - (reste(S) - reserve(S) + libere(S, p.m)); if (manque > 0) return non(`Il te manque ${manque} k$ dans ton budget de personnel.`);
    const o = { id: p.id, an, sal, d: Eng.auj(S) };
    if (S.ph !== 'season') return { ...trancher(S, o), tout: true };
    (S.pers.off ||= []).push(o); return { ok: true, p, attente: true };
  }
  function trancher(S, o) {
    const p = trouver(S, o.id), m = p && METIERS[p.m]; if (!p || p.t !== null) return non(`${p ? p.nom : 'Cette personne'} a signé ailleurs entre-temps.`);
    if (hasard(S) > chance(S, p, o.sal, o.an)) { const bas = o.sal < veut(S, p, o.an) * .9; if (bas) (S.pers.froid ||= {})[p.id] = S.yr * 1000 + S.d + 15; return non(bas ? `${p.nom} refuse et trouve l’offre trop basse. Laisse passer deux semaines.` : `${p.nom} refuse et regarde une autre offre.`); }
    const r = embaucher(S, p.id, o.an, o.sal); return r.ok ? { ...r, mot: `${p.nom} accepte : ${m.n.toLowerCase()}, ${o.an} an${o.an > 1 ? 's' : ''} à ${o.sal} k$.` } : r;
  }
  function reponses(S) {
    const l = S.pers.off || []; if (!l.length) return; const auj = Eng.auj(S), pretes = l.filter(o => S.ph !== 'season' || auj !== o.d); S.pers.off = l.filter(o => !pretes.includes(o));
    const pris = new Set();
    for (const o of pretes) {
      const p = trouver(S, o.id); if (!p || pris.has(p.m)) continue;
      // Ton budget a fondu entre-temps : c'est ton offre qui tombe, la personne n'a pas dit non
      const manque = o.sal - reste(S) - libere(S, p.m);
      if (p.t === null && manque > 0) { Cour().poste(S, `offp:${S.yr}:${p.id}:${S.d}`, { dos: 'direction', de: 'Ton adjoint', role: 'Direction', suj: `Ton offre à ${p.nom} ne tient plus`, corps: [`Il te manque ${manque} k$ dans ton budget de personnel pour la payer.`, `${p.nom} est encore libre. Tu peux refaire une offre plus basse, ou libérer de l’argent.`], pers: p.id }); continue; }
      const r = trancher(S, o); if (r.ok) { pris.add(p.m); retirer(S, p.m); }
      Cour().poste(S, `offp:${S.yr}:${p.id}:${S.d}`, { dos: 'direction', de: p.nom, role: METIERS[p.m].n, suj: r.ok ? `${p.nom} accepte ton offre` : `${p.nom} dit non`, corps: r.ok ? [`« ${mot(p)} » C’est oui. J’arrive demain matin.`, `${o.an} an${o.an > 1 ? 's' : ''} à ${o.sal} k$ par saison.${r.remplace ? ` ${r.remplace} perd son poste.` : r.laisse ? ` Tu laisses partir ${r.laisse.nom} à ${r.laisse.ville}. Son contrat ne te coûte plus rien.` : ''}`] : [r.raison], pers: p.id });
    }
  }
  function embaucher(S, id, an = 2, offert = 0) {
    assurer(S); const p = trouver(S, id); if (!p || p.t !== null || p.chef) return non('Cette personne n’est plus disponible.');
    const sal = offert || veut(S, p, an), vieux = de(S, p.m);
    if (S.pers.froid?.[p.id] > S.yr * 1000 + S.d) return non(`${p.nom} ne veut plus te parler pour l’instant.`);
    // Remplacer quelqu'un coûte aussi son contrat : il passe aux anciens, à payer
    const pa = partant(S, p.m), manque = sal - reste(S) - libere(S, p.m); if (manque > 0) return non(`Il te manque ${manque} k$ dans ton budget de personnel.`);
    if (pa) repondre(S, 'partir'); else if (vieux) congedier(S, vieux.id);
    p.t = S.me; p.sal = sal; p.an = an; p.dep = S.yr; p.b = repere(S, p.m); delete S.pers.vu[p.id];
    // S'il était encore payé par toi, ça s'arrête
    S.indemnites = S.indemnites.filter(x => x.pid !== p.id);
    return { ok: true, p, avis: reagir(S, p), remplace: pa ? null : vieux?.nom, laisse: pa ? { nom: pa.p.nom, ville: pa.ville } : null };
  }
  function prolonger(S, id, an = 2) {
    if (id === 'chef') { const c = contratCoach(S), sal = veutChef(S); if (c.an > 2) return non('Son contrat court encore longtemps.'); if (sal - c.sal > reste(S)) return non(`Il te manque ${sal - c.sal - reste(S)} k$ dans ton budget de personnel.`); c.sal = sal; c.an += an; return { ok: true, nom: K().coach(S).nom }; }
    const p = trouver(S, id); if (!p || p.t !== S.me) return non('Il ne travaille plus pour toi.');
    if (p.an > 2) return non('Son contrat court encore longtemps.');
    const sal = veut(S, p, an); if (sal - p.sal > reste(S)) return non(`Il te manque ${sal - p.sal - reste(S)} k$ dans ton budget de personnel.`);
    // Courtisé ailleurs : prolonger, c'est le garder. L'autre club se fait dire non et tes offres au même poste tombent
    const at = attend(S), courtise = at?.id === p.id; if (courtise) { delete S.pers.att; retirer(S, p.m); }
    p.sal = sal; p.an += an; return { ok: true, nom: p.nom, refuse: courtise ? at.ville : null };
  }
  const veutChef = S => Math.round(contratCoach(S).sal * (1.04 + Math.max(0, (S.confiance ?? 60) - 55) * .004) / 10) * 10;
  function congedier(S, id) {
    const p = trouver(S, id); if (!p || p.t !== S.me) return non('Il ne travaille plus pour toi.');
    if (p.an > 0) S.indemnites.push({ nom: p.nom, salaire: p.sal, an: p.an, pid: p.id });
    p.t = null; p.an = 0; p.exMoi = S.yr; p.libre = S.d; suivre(S, p.id);
    return { ok: true, nom: p.nom, reste: p.sal };
  }
  const suivre = (S, id) => { const l = S.pers.dits; if (!l.includes(id)) l.push(id); if (l.length > 24) l.shift(); };

  /* ---------- L'intérim : un adjoint prend le banc ---------- */
  function aptes(S) { return ['def', 'att'].map(m => de(S, m)).filter(Boolean); }
  // Ce que vaudrait un adjoint derrière le banc : ses forces, moins l'expérience qui lui manque
  function enChef(p) {
    const [a, b] = p.a, att = p.m === 'att', n = { att: att ? Math.round((a + b) / 2) : 9, def: att ? 9 : Math.round((a + b) / 2), spe: a - 1, dev: att ? 11 : b, mot: 9 + Math.floor(jet(p.id, 15) * 7) };
    for (const k in n) n[k] = borne(n[k], 6, 20);
    return { nom: p.nom, fore: ['eq', 'agr', 'trap'][Math.floor(jet(p.id, 16) * 3)], style: ['ctrl', 'dump', 'vol'][Math.floor(jet(p.id, 17) * 3)], ment: 2 + Math.floor(jet(p.id, 18) * 3), phys: 2 + Math.floor(jet(p.id, 19) * 3), patience: 2 + Math.floor(jet(p.id, 21) * 4), salaire: Math.max(900, Math.round(p.sal * 1.9 / 10) * 10), mot: mot(p), g: p.g, pid: p.id, notes: n };
  }
  const coteChef = p => K().cote(enChef(p));
  function promouvoir(S, id, t = S.me) {
    const p = trouver(S, id); if (!p || p.t !== t) return non('Il ne travaille plus ici.');
    S.bancX ||= []; const k = enChef(p); if (t === S.me) k.salaire = Math.max(k.salaire, p.sal);
    S.bancX.push(k); const i = 1000 + S.bancX.length - 1;
    return { ok: true, i, p };
  }

  /* ---------- Le bilan d'un membre du personnel ---------- */
  const speciales = S => { try { const P = typeof Pause !== 'undefined' ? Pause : require('./pause.js'); return P.speciales(S); } catch { return null; } };
  const part = (S, k) => { const x = speciales(S)?.[S.me]?.[k]; return x ? { pct: x.pct, rang: x.rang } : null; };
  const repere = (S, m) => { const c = S.pers.cpt; return { yr: S.yr, r: S.r || 0, s: m === 'att' ? part(S, 'an') : m === 'def' ? part(S, 'dn') : null, v: { med: c.ret || 0, phy: c.bl || 0 }[m] || 0 }; };
  function reperes(S) { for (const p of equipe(S)) p.b ||= repere(S, p.m); }
  function bilan(S, p) {
    const c = S.pers.cpt;
    if (p.m === 'att' || p.m === 'def') { const k = p.m === 'att' ? 'an' : 'dn', la = part(S, k); return la === null ? null : { type: k, la, avant: p.b?.s && p.b.r >= 5 ? p.b.s : null }; }
    if (p.m === 'med') return { type: 'l', l: [['Retours au jeu', `${c.ret || 0}`, 'cette saison'], ['Rechutes', `${c.rec || 0}`, 'cette saison']] };
    if (p.m === 'phy') return { type: 'l', l: [['Blessures en match', `${c.bl || 0}`, 'cette saison'], ['Forme moyenne', `${Math.round(Eng.roster(S, S.me).reduce((s, x) => s + x.c, 0) / Eng.roster(S, S.me).length)} %`, 'en ce moment']] };
    if (p.m === 'equ') { const n = (S.r || 0); return { type: 'l', l: [['Patins aiguisés', `${(n * 44).toLocaleString('fr-CA')}`, 'cette saison'], ['Bâtons cassés', `${n * 5 + Math.floor(jet(p.id + n, 3) * 6)}`, 'cette saison']] }; }
    if (p.m === 'vid') return { type: 'l', l: [['Contestations gagnées', `${c.cg || 0} sur ${c.cn || 0}`, 'cette saison'], ['Heures de film', `${(S.r || 0) * 9}`, 'cette saison']] };
    if (p.m === 'gar') { const g = Eng.roster(S, S.me).filter(x => x.p === 'G' && x.s[0]).sort((a, b) => b.s[0] - a.s[0])[0]; return g ? { type: 'l', l: [['Son numéro 1', g.l, `${g.age} ans, cote ${Eng.ovr(g)}`], ['Départs', `${g.s[0]}`, 'cette saison']] } : null; }
    return { type: 'l', l: [['Budget sauvé', `${Math.round(Math.max(0, eff(S, S.me, 'ana', 1)) * .4 * 10) / 10} %`.replace('.', ','), 'sur chaque demande'], ['Rapports remis', `${S.r || 0}`, 'cette saison']] };
  }

  // Avec qui ça clique dans la chambre : les gens que son métier touche
  function gang(S, p) {
    const l = Eng.roster(S, S.me), F = p.g === 'f', il = F ? 'elle' : 'il', Il = F ? 'Elle' : 'Il', pris = [], n = k => jet(p.id, k), tri = f => l.filter(f).sort((a, b) => Eng.ovr(b) - Eng.ovr(a));
    const cible = { att: x => x.p !== 'G' && x.p !== 'D', def: x => x.p === 'D', gar: x => x.p === 'G', med: x => x.inj > 0 || x.age >= 31, phy: x => x.age >= 29, vid: x => x.p !== 'G', equ: x => x.age >= 28, ana: x => x.p !== 'G' }[p.m];
    const BON = { att: ['Ils restent après la pratique pour travailler les mises en jeu.', 'Ils préparent ensemble les jeux de l’avantage numérique.'], def: ['Ils regardent les mêmes sorties de zone, encore et encore.', 'Il lui a appris à attendre une seconde de plus.'], gar: ['Ils se comprennent sans parler.', 'Ils arrivent une heure avant les autres.'], med: ['Il suit ses consignes à la lettre.', 'Il lui fait confiance depuis sa dernière blessure.'], phy: ['Il n’a jamais été aussi en forme.', 'Il suit son programme toute l’année.'], vid: ['Il demande ses séquences avant tout le monde.', 'Il regarde ses présences le soir même.'], equ: ['Ses patins sont prêts avant lui.', 'Il ne laisse personne d’autre toucher à ses bâtons.'], ana: ['Il lit tous ses rapports.', 'Il lui pose trois questions par semaine.'] }[p.m];
    const MAL = { att: 'Il voulait une place sur la première unité.', def: 'Il trouve ses exercices trop longs.', gar: 'Il préfère s’arranger seul.', med: 'Il veut toujours revenir plus vite que prévu.', phy: 'Il saute le gym du matin.', vid: 'Il n’aime pas revoir ses erreurs à l’écran.', equ: 'Ses demandes d’équipement changent souvent.', ana: 'Il ne croit pas beaucoup aux statistiques.' }[p.m];
    const out = [], c = avisCoach(S, p); if (METIERS[p.m].dep === 'ent' || c.v) out.push({ ton: c.v, nom: K().coach(S).nom, mot: c.mot });
    const a = tri(cible); if (a.length) { const x = a[Math.floor(n(41) * Math.min(4, a.length))]; pris.push(x); out.push({ ton: 1, i: x.i, mot: BON[n(42) > .5 ? 1 : 0] }); }
    const b = a.filter(x => !pris.includes(x)); if (b.length && n(43) > .45) out.push({ ton: -1, i: b[Math.floor(n(44) * b.length)].i, mot: MAL });
    return out;
  }

  /* ---------- Leur caractère, tous les jours ----------
     calme : part de la pression d'une défaite qui atteint les joueurs ; dur : ce que l'exigence coûte aux vétérans, par match */
  const proches = (S, t, nom) => equipe(S, t).filter(p => trait(p)[0] === nom && (nom !== 'Exigence' || BANC_GYM.includes(METIERS[p.m].dep))).length;
  const climat = S => S.pers ? { calme: 1 - .1 * Math.min(2, proches(S, S.me, 'Calme')), dur: .12 * Math.min(2, proches(S, S.me, 'Exigence')) } : { calme: 1, dur: 0 };
  // La franchise : une vérité que les faits confirment, pas plus d'une fois aux deux mois
  function franc(S) {
    const x = S.pers, mois = Math.floor(S.r / 9), l = equipe(S).filter(p => trait(p)[0] === 'Franchise'); if (!l.length || mois < 1 || mois % 2 !== 1) return;
    const L = S.teams[S.me].L, eff = Eng.roster(S, S.me), dans = new Set([...L.F.flat(), ...L.D.flat()]), table = Eng.table(S), rang = table.findIndex(z => z.t === S.me) + 1, z = table[rang - 1];
    const assis = eff.filter(p => p.p !== 'G' && !dans.has(p.i) && Eng.dispo(S, p)).map(p => { const w = eff.filter(q => dans.has(q.i) && Eng.cat(q) === Eng.cat(p)).sort((a, b) => Eng.ovr(a) - Eng.ovr(b))[0]; return { p, w, d: w ? Eng.ovr(p) - Eng.ovr(w) : 0 }; }).sort((a, b) => b.d - a.d)[0];
    const age = eff.reduce((s, p) => s + p.age, 0) / (eff.length || 1), triste = eff.filter(p => (p.moral ?? 70) < 45 && Eng.ovr(p) >= 72).sort((a, b) => (a.moral ?? 70) - (b.moral ?? 70))[0], qui = parmi(S, l), bas = rang > S.teams.length * .6;
    const faits = [
      assis?.d >= 2 && ['bon', `${assis.p.l} regarde les matchs d’en haut`, [`${assis.p.l} vaut mieux que ${assis.w.l}, et c’est ${assis.w.l} qui joue. Je ne comprends pas, et le vestiaire non plus.`, 'Je te le dis à toi plutôt qu’aux journalistes.'], assis.p.i],
      triste && ['moral', `Tu es en train de perdre ${triste.l}`, [`${triste.l} arrive le dernier et part le premier. Ça fait un bout que personne ne lui a parlé.`, 'C’est ton travail, pas le mien. Mais je le vois tous les jours.'], triste.i],
      bas && age >= 28.5 && ['age', 'On est trop vieux pour être aussi loin', [`${rang}e, avec une moyenne d’âge de ${age.toFixed(1).replace('.', ',')} ans. On ne gagne pas aujourd’hui, et on ne prépare pas demain.`, 'Il va falloir choisir un des deux.']],
      bas && ['rang', 'Arrêtons de nous raconter des histoires', [`${z.w}-${z.l}-${z.o}. Ce n’est pas de la malchance, c’est ce qu’on vaut en ce moment.`, 'Si tu penses que ça va se replacer tout seul, on n’est pas d’accord.']]
    ].filter(Boolean).filter(f => (x.francs || []).at(-1) !== f[0]);
    const f = faits[0]; if (!f) return;
    x.francs = [...(x.francs || []), f[0]].slice(-2);
    Cour().avis(S, `franc:${S.yr}:${mois}`, f[1], f[2], f[3], { de: qui.nom, role: METIERS[qui.m].n, pers: qui.id });
  }

  /* ---------- Jour après jour ---------- */
  const accordF = (p, m, f) => p.g === 'f' ? f : m;
  function jour(S, matchs, ph) {
    assurer(S);
    const x = S.pers;
    if (!x) return;
    reponses(S);
    if (S.ph !== 'season') return;
    if (x.att && S.d - x.att.d > 6) repondre(S, 'partir');
    const mois = Math.floor(S.r / 9); if (x.mois === `${S.yr}-${mois}` || !S.r) return;
    x.mois = `${S.yr}-${mois}`;
    // Un ou deux congédiements ailleurs, surtout chez les clubs qui perdent
    const bas = Eng.table(S).slice(-14).map(z => z.t).filter(t => !Eng.humain(S, t));
    if (S.r >= 12) for (let n = 0; n < 1 + (hasard(S) < .5 ? 1 : 0); n++) {
      const t = parmi(S, bas), l = equipe(S, t), p = l.length && (hasard(S) < .55 ? l.filter(z => z.m === 'att' || z.m === 'def') : l).sort((a, b) => cote(a) - cote(b) + (hasard(S) - .5) * 14)[0];
      if (p) renvoyer(S, p, t);
    }
    combler(S);
    convoiter(S);
    rappels(S);
    franc(S);
    if (S.dep) { S.scouts.forEach(s => depisteur(S, s)); Dep().mois(S); }
  }
  // Un autre club remercie quelqu'un : un courriel pour les adjoints, une brève pour les autres
  function renvoyer(S, p, t) {
    const v = S.teams[t].city, rang = Eng.table(S).findIndex(z => z.t === t) + 1, m = METIERS[p.m]; p.t = null; p.an = 0; p.libre = S.d; p.ex = v; p.sal = salaire(p.m, p.a, p.age); S.pers.trous = [...(S.pers.trous || []), { t, m: p.m, d: S.d }];
    const titre = `${v} se sépare de ${p.nom}`, pourquoi = parmi(S, [`Le club est ${rang}e, et quelqu’un devait payer.`, 'La direction parle de « différends sur la méthode ».', 'L’annonce a été faite en fin de journée.', `Au ${rang}e rang, la patience a ses limites.`, 'Le club n’a pas donné de détails.']);
    if (p.m === 'att' || p.m === 'def') {
      Presse().publier(S, { genre: 'Congédiement', titre, corps: [`${v} remercie ${p.nom}, ${m.n.toLowerCase()}. ${pourquoi}`, Presse().varie(S, 'remA', [`À ${p.age} ans, ${accordF(p, 'il', 'elle')} se dit ${accordF(p, 'prêt', 'prête')} à recommencer ailleurs.`, `À ${p.age} ans, ${accordF(p, 'il', 'elle')} ne devrait pas rester longtemps sans emploi.`, `Son nom circule déjà pour un autre poste. ${accordF(p, 'Il', 'Elle')} a ${p.age} ans.`, `${accordF(p, 'Il', 'Elle')} a ${p.age} ans et une bonne connaissance de la ligue.`])] });
      suivre(S, p.id);
      Cour().poste(S, `pers:${S.yr}:${p.id}:${S.d}`, { dos: 'direction', de: p.nom, role: `${m.n}, sans emploi`, suj: `${p.nom} est disponible`, corps: [parmi(S, [`${v} vient de me montrer la porte. Je suis ${accordF(p, 'prêt', 'prête')} à recommencer ailleurs.`, `Tu l’as peut-être lu : c’est fini pour moi à ${v}. Si tu cherches quelqu’un, je réponds au téléphone.`, `Mon passage à ${v} est terminé. J’aimerais discuter d’un rôle chez vous.`]), `« ${mot(p)} »`], pers: p.id, article: [titre, pourquoi] });
    }
  }
  // Les postes vides ailleurs se comblent : tu l'apprends si tu connaissais la personne
  function combler(S) {
    const x = S.pers, garde = [];
    for (const o of x.trous || []) {
      if (de(S, o.m, o.t)) continue;
      if (S.d - o.d < 5 && S.d >= o.d) { garde.push(o); continue; }
      const l = libres(S, o.m), p = l[Math.floor(hasard(S) * Math.min(3, l.length))] || creer(S, o.m, null);
      p.t = o.t; p.an = 1 + Math.floor(hasard(S) * 3); p.dep = S.yr; delete p.libre; reengage(S, p, S.teams[o.t].city, METIERS[o.m].n);
    }
    x.trous = garde;
    for (const m of CLES) while (libres(S, m).length < 5) creer(S, m, null, 11);
  }
  function reengage(S, p, ville, poste) {
    const x = S.pers, i = x.dits.indexOf(p.id); if (i < 0) return;
    x.dits.splice(i, 1);
    const paie = S.indemnites.filter(z => z.pid === p.id).reduce((s, z) => s + z.salaire, 0); S.indemnites = S.indemnites.filter(z => z.pid !== p.id);
    Cour().poste(S, `eng:${S.yr}:${p.id}:${S.d}`, { dos: 'direction', de: 'Ton adjoint', role: 'Direction', suj: `${p.nom} s’en va à ${ville}`, corps: [`${p.nom} a trouvé un emploi à ${ville} : ${poste.toLowerCase()}.`, paie ? `Bonne nouvelle pour ton budget : tu arrêtes de payer ses ${paie} k$ par saison.` : p.exMoi ? 'Un ancien de chez nous de moins sur le marché.' : 'Un nom de moins sur la liste.'], pers: p.id });
  }
  // Même chose pour un entraîneur-chef : appelé quand un club change de banc
  function chefBouge(S, i, t, quoi) {
    if (!S.pers) return; const k = K().par(S, i); if (i >= 1000) k.libre = quoi === 'congedie'; const v = S.teams[t].city, x = S.pers.chefs ||= [];
    if (quoi === 'congedie') {
      if (!x.includes(i)) x.push(i);
      const z = Eng.table(S).find(y => y.t === t), f = `${z.w}\u2011${z.l}\u2011${z.o}`;
      Cour().poste(S, `chef:${S.yr}:${i}:${S.d}`, { dos: 'direction', de: k.nom, role: K().femme(k) ? 'Entraîneuse-chef, sans emploi' : 'Entraîneur-chef, sans emploi', suj: `${k.nom} est disponible`, corps: [parmi(S, [`${v} m’a montré la porte après une fiche de ${f}. Si ton banc bouge un jour, pense à moi.`, `C’est terminé pour moi à ${v}. Je prends deux jours, puis je réponds à tout le monde.`, `Tu as vu la nouvelle. Je ne garde pas rancune à ${v}, mais je garde mon sifflet.`])], coach: i, article: [`${v} congédie ${k.nom}`, `La fiche de ${f} a eu raison de son poste.`] });
    } else if (x.includes(i) || S.indemnites.some(y => y.coach === i)) {
      S.pers.chefs = x.filter(y => y !== i); const paie = S.indemnites.filter(y => y.coach === i).reduce((s, y) => s + y.salaire, 0); S.indemnites = S.indemnites.filter(y => y.coach !== i);
      Cour().poste(S, `chefe:${S.yr}:${i}:${S.d}`, { dos: 'direction', de: 'Ton adjoint', role: 'Direction', suj: `${k.nom} retrouve un banc à ${v}`, corps: [`${k.nom} devient ${K().femme(k) ? 'l’entraîneuse-chef' : 'l’entraîneur-chef'} à ${v}.`, paie ? `Tu arrêtes donc de lui verser ${(paie / 1000).toFixed(1).replace('.', ',')} M$ par saison.` : 'Un nom de moins sur le marché.'], coach: i });
    }
  }
  // L'ambition : un club sans coach demande la permission de parler à ton adjoint
  function convoiter(S) {
    const x = S.pers; if (x.att || S.r < 20 || S.r > 70 || x.conv === S.yr) return;
    const seuil = { Ambition: 65, Fidélité: 84 }, p = aptes(S).filter(z => coteChef(z) >= (seuil[trait(z)[0]] || 72) && x.refus?.[z.id] !== S.yr).sort((a, b) => (trait(b)[0] === 'Ambition') - (trait(a)[0] === 'Ambition') || coteChef(b) - coteChef(a))[0];
    if (!p || hasard(S) > (trait(p)[0] === 'Ambition' ? .5 : .3)) return;
    const t = parmi(S, Eng.table(S).slice(-10).map(z => z.t).filter(z => !Eng.humain(S, z))); if (t === undefined) return;
    x.conv = S.yr; x.att = { id: p.id, t, d: S.d };
    Cour().poste(S, `conv:${S.yr}:${p.id}`, { dos: 'direction', de: 'Ton adjoint', role: 'Direction', suj: `${S.teams[t].city} veut parler à ${p.nom}`, corps: [`${S.teams[t].city} cherche un entraîneur-chef et demande la permission de rencontrer ${p.nom}.`, 'Ta réponse est attendue d’ici quelques jours. Sans réponse, la règle non écrite veut qu’on laisse partir.'], pers: p.id });
  }
  const attend = S => { const a = S.pers?.att, p = a && trouver(S, a.id); return p && p.t === S.me ? { ...a, p, ville: S.teams[a.t].city } : null; };
  function repondre(S, quoi) {
    const a = attend(S); delete S.pers.att; if (!a) return null; const p = a.p;
    if (quoi === 'partir') {
      const k = promouvoir(S, p.id, S.me); const vieux = S.bancs[a.t]; K().changer(S, a.t, k.i); p.t = a.t; p.an = 9; p.chef = true; suivre(S, p.id); S.pers.dits = S.pers.dits.filter(i => i !== p.id); chefBouge(S, vieux, a.t, 'congedie');
      Presse().publier(S, { genre: 'Direction', titre: `${p.nom} obtient son banc à ${a.ville}`, corps: [`${p.nom} quitte son poste d’adjoint pour devenir ${p.g === 'f' ? 'entraîneuse-chef' : 'entraîneur-chef'} à ${a.ville}.`, `« ${mot(p)} »`] });
      return { ok: true, titre: 'Bonne chance', mot: `${p.nom} part pour ${a.ville}. Il te remercie, et il s’en souviendra.`.replace('Il te', accordF(p, 'Il te', 'Elle te')).replace('et il', accordF(p, 'et il', 'et elle')) };
    }
    const garde = () => { const l = retirer(S, p.m); return l.length ? ` Ton offre à ${l.join(' et à ')} est retirée.` : ''; };
    if (quoi === 'hausse') { const h = Math.round(p.sal * .25 / 10) * 10; if (h > reste(S)) { S.pers.att = { id: p.id, t: a.t, d: a.d }; return non(`Il te manque ${h - reste(S)} k$ pour cette hausse.`); } p.sal += h; p.an = Math.max(p.an, 3); return { ok: true, titre: 'Contrat bonifié', mot: `${p.nom} reste, avec ${h} k$ de plus et un contrat de 3 ans.${garde()}` }; }
    (S.pers.refus ||= {})[p.id] = S.yr; p.a = p.a.map(n => Math.max(5, n - (trait(p)[0] === 'Ambition' ? 2 : 1))); p.rancune = S.yr;
    return { ok: true, titre: 'Permission refusée', mot: `${p.nom} reste, mais ${accordF(p, 'il', 'elle')} l’a mal pris. Son travail s’en ressent.${garde()}` };
  }
  function rappels(S) {
    const it = S.pers.interim; if (it && S.r - it.r >= 20) Cour().poste(S, `int:${S.yr}:${it.id}`, { dos: 'direction', de: 'Ton adjoint', role: 'Direction', suj: `${K().coach(S).nom} : on fait quoi ?`, corps: [`L’intérim de ${K().coach(S).nom} dure depuis ${S.r - it.r} matchs.`, 'Tu peux lui donner le poste pour de bon, ou chercher quelqu’un. Ça se passe dans Équipe, Personnel.'], coach: it.i });
    const fd = S.dep && !S.dep.auto ? S.scouts.filter(s => depisteur(S, s).an === 1) : []; if (S.r >= 55 && fd.length) Cour().poste(S, `findep:${S.yr}`, { dos: 'direction', de: 'Ton adjoint', role: 'Direction', suj: 'Des contrats de dépisteurs achèvent', corps: [`Sans prolongation, ils partent cet été : ${fd.map(s => s.nom).join(', ')}.`, 'Tout se règle dans Équipe, Relève, Dépistage.'] });
    if (S.r < 55) return; const l = equipe(S).filter(p => p.an === 1), c = contratCoach(S); if (!l.length && c.an !== 1) return;
    Cour().poste(S, `fin:${S.yr}`, { dos: 'direction', de: 'Ton adjoint', role: 'Direction', suj: 'Des contrats du personnel achèvent', corps: [`Sans prolongation, ils partent cet été : ${[...(c.an === 1 ? [`${K().coach(S).nom} (${K().titre(K().coach(S)).toLowerCase()})`] : []), ...l.map(p => `${p.nom} (${METIERS[p.m].n.toLowerCase()})`)].join(', ')}.`, 'Tout se règle dans Équipe, Personnel.'] });
  }

  // Dernier rappel, une fois ta saison finie : les contrats qui tombent avant l'été, tant que tu n'as pas tranché
  function finsEte(S) {
    if (!S.pers || S.pers.laisse === S.yr || !(['done', 'repechage'].includes(S.ph) || (S.ph === 'playoffs' && !(typeof Vie !== 'undefined' ? Vie : require('./vie.js')).enVie(S)))) return [];
    const c = contratCoach(S), Dp = typeof Depistage !== 'undefined' ? Depistage : require('./depistage.js');
    return [...(c.an === 1 && !S.pers.interim ? [{ chef: true, nom: K().coach(S).nom, poste: K().titre(K().coach(S)), cote: K().cote(K().coach(S)), veut: veutChef(S) }] : []),
      ...equipe(S).filter(p => p.an === 1).map(p => ({ id: p.id, nom: p.nom, poste: METIERS[p.m].n, cote: cote(p), veut: veut(S, p, 2) })),
      ...(S.dep && !S.dep.auto && S.scouts.length > 4 ? S.scouts.filter(s => depisteur(S, s).an === 1).map(s => ({ id: s.id, dep: true, nom: s.nom, poste: 'Dépisteur', cote: cote(depisteur(S, s)), veut: Dp.veut(s) })) : [])];
  }

  /* ---------- L'été ---------- */
  const Fin = () => typeof Retraite !== 'undefined' ? Retraite : require('./retraite.js');
  function intersaison(S) {
    assurer(S); const x = S.pers, partis = [], R = () => hasard(S);
    // La progression : jeunes défenseurs et gardiens de tous les clubs
    for (const t of S.teams) { const jd = eff(S, t.id, 'def', 1), tec = eff(S, t.id, 'gar', 0);
      for (const p of Eng.roster(S, t.id)) { const d = p.p === 'G' ? tec : p.p === 'D' && p.age <= 23 ? jd : 0; if (d && R() < Math.abs(d) * .03) { const n = Math.floor(R() * 5); if (d > 0 ? Eng.ovr(p) < (p.pot || 0) || p.p === 'G' && Eng.ovr(p) < 88 : Eng.ovr(p) > 60) p.a[n] = borne(p.a[n] + Math.sign(d), 1, 20); } } }
    // L'exigence : les jeunes de 23 ans et moins qui ont encore de la marge
    for (const t of S.teams) { const n = Math.min(2, proches(S, t.id, 'Exigence')); if (n) for (const p of Eng.roster(S, t.id)) if (p.age <= 23 && Eng.ovr(p) < Math.min(85, p.pot || 0) && R() < n * .12) { const k = Math.floor(R() * p.a.length); p.a[k] = Math.min(20, p.a[k] + 1); } }
    for (const p of [...x.l]) {
      p.age++;
      if (p.pot && p.age <= 42 && R() < .45) { const k = R() < .5 ? 0 : 1; if (p.a[k] < p.pot) p.a[k]++; } else if (p.age >= 60 && R() < .35) { const k = R() < .5 ? 0 : 1; p.a[k] = Math.max(5, p.a[k] - 1); }
      if (p.chef) continue;
      if (p.t !== null && --p.an <= 0) { const moi = p.t === S.me; if (moi) { partis.push(p); p.t = null; p.exMoi = S.yr; suivre(S, p.id); } else if (R() < .75) p.an = 1 + Math.floor(R() * 3); else { x.trous = [...(x.trous || []), { t: p.t, m: p.m, d: -9 }]; p.t = null; } }
      if (p.t !== S.me) p.sal = salaire(p.m, p.a, p.age);
      if (p.age >= 66 && R() < .5) { if (p.t === S.me || p.exMoi === S.yr) Fin().partant(S, S.yr + 1, p.nom, p.age, METIERS[p.m].n.toLowerCase()); if (p.t === S.me) partis.push(p); else if (p.t !== null) x.trous = [...(x.trous || []), { t: p.t, m: p.m, d: -9 }]; x.l.splice(x.l.indexOf(p), 1); S.indemnites = S.indemnites.filter(z => z.pid !== p.id); }
    }
    const c = contratCoach(S); c.an--; let sansChef = null;
    if (c.an <= 0) { sansChef = K().coach(S).nom; const a = aptes(S)[0], i = K().libres(S).sort((p, q) => K().cote(K().par(S, q)) - K().cote(K().par(S, p)))[0]; if (S.pers.interim) { c.an = 1; sansChef = null; } else if (a) { interim(S, a.id); S.indemnites = S.indemnites.filter(z => z.coach !== c.i); } else { K().changer(S, S.me, i); contratCoach(S); } }
    // Le bassin se renouvelle
    for (const m of CLES) { const l = libres(S, m); for (const p of l.slice(LIBRES[m])) if (!x.dits.includes(p.id)) x.l.splice(x.l.indexOf(p), 1); creer(S, m, null, 10 + R() * 5); creer(S, m, null, 11); }
    x.cpt = {}; x.an = S.yr; x.bud = Math.max(4500, Math.round((x.bud + ((S.confiance ?? 60) - 50) * 12) / 100) * 100); delete x.att; delete x.hum; x.vu = {};
    combler(S);
    if (partis.length || sansChef) Cour().poste(S, `partis:${S.yr}`, { dos: 'direction', de: 'Ton adjoint', role: 'Direction', suj: 'Des départs dans ton personnel', corps: [`Fin de contrat ou retraite : ${[...(sansChef ? [sansChef] : []), ...partis.map(p => p.nom)].join(', ')}.`, sansChef ? `${K().coach(S).nom} prend le banc en attendant ta décision.` : 'Les remplaçants possibles sont dans Équipe, Personnel, Agents libres.'] });
    return partis.length;
  }

  // Les compteurs que le bilan affiche
  const noter = (S, t, k) => { if (S.pers && t === S.me) S.pers.cpt[k] = (S.pers.cpt[k] || 0) + 1; };

  /* ---------- Les dépisteurs, dans le même moule ---------- */
  function depisteur(S, s) {
    s.a = s.a || [borne(Math.round((s.oeil - .4) * 20), 5, 20), 7 + Math.floor(jet(s.id + 900, 31) * 12)];
    s.an ??= 1 + Math.floor(jet(s.id + 900, 32) * 3); s.age ??= 33 + Math.floor(jet(s.id + 900, 33) * 30);
    return { id: s.id, nom: s.nom, m: 'dep', a: s.a, age: s.age, an: s.an, sal: s.salaire, s };
  }

  return { finsEte, partant, libere, reponses: S => { if (S.pers) reponses(S); }, gang, offrir, offreA, chance, reserve, arriver, METIERS, CLES, DEPS, assurer, trouver, equipe, de, libres, du, engage, reste, cote, coteVue, texteCote, vues, flou, eff, utile, accord, change, pourMatch, voyage, humeur, avisCoach, affinite, enquete, essais, veut, veutChef, interet, embaucher, departChef, engagerChef, interim, confirmer, prolonger, congedier, contratCoach, aptes, enChef, coteChef, promouvoir, bilan, jour, chefBouge, attend, repondre, intersaison, noter, etudes, mot, trait, traitCourt, effetTrait, climat, franc, ETUDES, jet, depisteur, suivre };
})();
if (typeof module !== 'undefined') module.exports = Personnel;
