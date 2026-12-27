/* La conférence de presse du directeur général avant le premier match : c'est lui qui annonce l'objectif de la saison.
   Le propriétaire a son idée, tout le monde écoute la réponse, et le classement tranche au printemps.
   S.rentree : { yr, base, att } tant qu'il n'a pas parlé, puis { yr, base, niv, ton, i, … } jusqu'au verdict. Aucun accès à la page. */
const Rentree = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const V = () => typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js'), Cr = () => typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js');
  const Pr = () => typeof News !== 'undefined' ? News : require('./news.js'), Br = () => typeof Bruit !== 'undefined' ? Bruit : require('./bruit.js');
  const borne = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x)), nom = p => `${p.f} ${p.l}`;
  const rangs = n => n === 1 ? '1er' : `${n}e`;

  /* ---------- Les quatre objectifs, du plus prudent au plus ambitieux ---------- */
  const NIVEAUX = [
    { k: 'r', rang: 27, nom: 'Reconstruire', texte: 'Ne pas finir dans les cinq derniers', but: 'Réussi si tu finis au 27e rang ou mieux.', dit: ['On bâtit avec nos jeunes. Cette année, je veux qu’on sorte des cinq derniers.', 'Je ne vous vendrai pas de rêve. On reconstruit, et on ne finira pas dans les cinq derniers.', 'Soyez patients avec nous. Le but, c’est de progresser et de laisser cinq clubs derrière.'] },
    { k: 's', rang: 16, nom: 'Les séries', texte: 'Faire les séries', but: 'Réussi si tu fais partie des seize clubs en séries.', dit: ['On veut jouer au printemps. Une place en séries, rien de moins.', 'Ma réponse est simple : on fait les séries.', 'Ce groupe-là est prêt à jouer des matchs importants en avril.'] },
    { k: 'a', rang: 8, nom: 'Les huit premiers', texte: 'Finir parmi les huit premiers', but: 'Réussi si tu finis la saison au 8e rang ou mieux.', dit: ['On veut finir parmi les huit meilleurs clubs de la ligue.', 'Faire les séries ne suffit plus. Je vise les huit premiers.', 'Regardez le haut du classement au printemps. On va être là.'] },
    { k: 'c', rang: 4, nom: 'La Coupe', texte: 'Atteindre la finale de la Coupe', but: 'Réussi si tu te rends au moins en finale.', dit: ['On est ici pour gagner la Coupe. Je n’ai pas d’autre réponse.', 'On veut jouer le dernier match de l’année. Vous pouvez l’écrire.', 'C’est notre année. On vise la Coupe.'] },
  ];
  const niveauDe = k => Math.max(0, NIVEAUX.findIndex(n => n.k === k));

  /* ---------- Les questions ----------
     L'été : la question dépend de ce qui vient de se passer. Trois tons : confiant, honnête, patient */
  const ETE = {
    arr: [
      ['Vous arrivez à la tête du club. Qu’est-ce que vous avez trouvé en ouvrant la porte ?', 'Un groupe qui a faim. J’ai hâte que vous le voyiez.', 'Des forces, et des trous. Je ne vous cacherai ni les unes ni les autres.', 'Une page blanche. Donnez-moi le temps d’écrire.'],
      ['Pourquoi avoir accepté ce poste-là ?', 'Parce que ce club peut gagner. Je n’ai pas cherché plus loin.', 'Parce que le travail est difficile et qu’il faut quelqu’un pour le faire.', 'Pour bâtir quelque chose qui va durer.'],
      ['Les partisans ne vous connaissent pas encore. Que voulez-vous leur dire ?', 'Achetez vos billets. Ça va être plaisant.', 'Je vais me tromper des fois. Je vous le dirai quand ça arrivera.', 'Jugez-moi sur trois ans, pas sur trois matchs.'],
    ],
    champ: [
      ['Vous êtes les champions. Est-ce que la faim est encore là ?', 'On y a goûté. On en veut une autre.', 'On ne le saura pas avant janvier. Personne ne le sait.', 'Laissez-les en profiter encore un peu. Le travail revient vite.'],
      ['Tout le monde va vouloir vous battre cette année. Vous êtes prêts à ça ?', 'Qu’ils viennent. On connaît le chemin.', 'Ce sera plus dur que l’an passé. On le sait.', 'Un soir à la fois. C’est comme ça qu’on a gagné.'],
    ],
    tenu: [
      ['L’an passé, vous avez tenu parole. Est-ce que ça vous met de la pression ?', 'J’aime ça, la pression. Ça veut dire qu’on compte pour quelque chose.', 'Oui. Recommencer, c’est toujours plus difficile.', 'L’an passé est rangé. On repart à zéro.'],
      ['Votre plan a fonctionné l’an passé. Qu’est-ce que vous changez ?', 'Presque rien. Quand ça marche, on pousse plus fort.', 'Deux ou trois choses que les autres clubs ont fini par comprendre.', 'On continue de bâtir, un morceau à la fois.'],
    ],
    rate: [
      ['Votre objectif de l’an passé : {o}. C’est manqué. Pourquoi vous croire aujourd’hui ?', 'Parce que cette équipe-là est meilleure. Vous allez le voir vite.', 'Vous avez raison de le demander. C’est à nous de le prouver.', 'Parce qu’on a appris. Ça ne se voit pas toujours tout de suite.'],
      ['L’an passé a laissé un goût amer. Qu’est-ce qui a changé cet été ?', 'L’attitude. Personne n’a oublié, et personne n’a le goût de revivre ça.', 'Pas assez à mon goût. Mais assez pour y croire.', 'On n’a pas paniqué. Le plan reste le même.'],
    ],
    gen: [
      ['Quelle note donnez-vous à votre été ?', 'Une très bonne note. On est meilleurs qu’en avril.', 'Je n’ai pas eu tout ce que je voulais. Personne ne l’a jamais.', 'Je vous donnerai la note au printemps.'],
      ['Les experts vous voient au {n} rang. Ils ont raison ?', 'Ils vont devoir refaire leurs devoirs.', 'Sur papier, oui. On ne joue pas sur du papier.', 'Leur prédiction ne changera pas notre plan.'],
      ['Est-ce que votre équipe est prête pour le premier match ?', 'Elle est prête depuis une semaine.', 'Pas encore à cent pour cent. Le début va nous le dire.', 'Une saison, c’est long. On va monter en vitesse.'],
    ],
  };
  const TONS = [['conf', { m: 1, f: 2, c: -1 }], ['hon', { c: 2, f: 1, m: -1 }], ['pat', { m: 1, f: -1, c: 1 }]];
  // La relance : on lui demande s'il est sérieux. En rajouter, rester là ou nuancer
  const RELANCE = {
    plus: [
      ['Les experts vous voient au {n} rang. Êtes-vous sérieux ?', 'Très sérieux. Gardez la cassette, on se reparle au printemps.', 'Je sais ce qu’ils disent. Je connais mieux mes joueurs qu’eux.', 'C’est un but, pas une garantie. Il va falloir que tout tombe en place.'],
      ['Même votre propriétaire n’en demandait pas autant. Pourquoi aller si loin ?', 'Parce que finir au milieu ne m’intéresse pas.', 'Parce que les joueurs me l’ont demandé.', 'On rêve un peu. On ajustera s’il le faut.'],
    ],
    egal: [
      ['Et si vous n’y arrivez pas ?', 'On va y arriver. Question suivante.', 'Alors je serai ici pour en répondre.', 'Il y a des blessures, il y a de la malchance. On verra.'],
      ['Qu’est-ce qui vous fait croire que c’est possible ?', 'Regardez l’alignement. Il parle tout seul.', 'Le camp. J’ai aimé ce que j’ai vu.', 'Rien n’est fait. Il va falloir rester en santé.'],
    ],
    moins: [
      ['C’est tout ? Vos partisans attendaient plus que ça.', 'C’est ça, le plan, et je ne m’en excuserai pas.', 'J’aime mieux vous dire la vérité en octobre qu’en avril.', 'Si on fait mieux, tant mieux. Je ne ferme aucune porte.'],
      ['Votre propriétaire espérait davantage. Que lui répondez-vous ?', 'Qu’il m’a engagé pour prendre ces décisions-là.', 'La même chose qu’à vous : on fait les choses dans l’ordre.', 'Qu’on aura peut-être une belle surprise.'],
    ],
  };
  const FERME = [1.3, 1, .75];
  const VISAGE = ['Qui sera le visage de votre saison ?', 'S’il y a un joueur à regarder cette année, c’est qui ?', 'Sur les épaules de qui repose cette équipe-là ?'];
  const DIRE_VISAGE = { cap: ['{j}. C’est notre capitaine, et tout part de lui.', 'Notre capitaine. Quand {j} avance, tout le monde suit.'], as: ['{j}. C’est notre meilleur joueur, je ne le cacherai pas.', 'Regardez {j}. Il peut gagner un match tout seul.'], gar: ['{j}. On va aller aussi loin que notre gardien.', 'Le gardien. Avec {j} derrière, on respire mieux.'], jeu: ['{j}. Il est jeune, et il n’a peur de rien.', 'Retenez son nom : {j}. C’est l’avenir, et ça commence maintenant.'] };
  const GROUPE = ['Personne en particulier. On gagne à vingt ou on ne gagne pas.', 'L’équipe. Je ne mettrai pas ça sur les épaules d’un seul gars.'];
  const ROLE = { cap: 'Ton capitaine', as: 'Ta vedette', gar: 'Ton gardien', jeu: 'Ton espoir' };

  /* ---------- Les réactions ---------- */
  const COACH = {
    plus: ['C’est haut. Mais les gars étaient assis plus droits dans la chambre après t’avoir écouté.', 'Tu m’as mis de l’ouvrage sur la table. Je ne m’en plains pas.', 'J’aurais aimé le savoir avant les journalistes. On va s’arranger.'],
    egal: ['C’est ce que je leur disais au camp. On tire dans la même direction.', 'Correct. Maintenant, laissez-nous travailler.', 'C’est juste. Personne ne pourra dire qu’il ne le savait pas.'],
    moins: ['Les vétérans auraient aimé entendre autre chose. Je vais leur parler.', 'Ça enlève de la pression. À moi de garder tout le monde éveillé.', 'Je comprends le plan. Il va falloir l’expliquer à deux ou trois gars.'],
  };
  const MOTS = {
    m: { haut: ['La chambre a aimé l’entendre dit tout haut.', 'Les gars se sont regardés. Ils y croient.'], bas: ['Quelques vétérans ont baissé les yeux.', 'La chambre a trouvé ça froid.'], zero: ['Les joueurs attendent le premier match pour se faire une idée.'] },
    c: { haut: ['Il a hoché la tête du début à la fin.', 'Il a aimé la clarté.'], bas: ['Il s’attendait à une autre réponse.', 'Il a posé sa tasse un peu fort.'], zero: ['Il a pris des notes, sans rien dire.'] },
    f: { haut: ['Les tribunes téléphoniques débordent, du bon bord.', 'Ils en parlent déjà dans les files d’attente.'], bas: ['Ils voulaient rêver un peu plus que ça.', 'Les tribunes téléphoniques ont été dures.'], zero: ['Ils attendent de voir.'] },
  };
  const LUI = { haut: ['Il a gardé la une du journal.', 'Il est arrivé le premier à l’aréna ce matin.'], bas: ['Il aurait aimé mieux qu’on parle d’un autre.', 'Il a senti le poids tout de suite.'], oubli: ['Il a remarqué que son nom n’est pas sorti.'] };
  const PROPRIO = {
    plus2: ['Tu as visé plus haut que moi, et de loin. Je l’admire. Je vais aussi m’en souvenir.', 'Je t’ai écouté. C’est ambitieux. Si tu te rends là, tu pourras me demander ce que tu veux.'],
    plus: ['Tu as mis la barre plus haut que moi. J’aime ça. Maintenant, il faut la passer.', 'J’avais demandé moins. Je ne te retiendrai pas.'],
    egal: ['Tu as dit ce que j’espérais entendre. On est sur la même page.', 'C’est exactement ce qu’on s’était dit. Bonne saison.'],
    moins: ['J’espérais plus. Je te laisse faire, mais je vais regarder de près.', 'Je n’aime pas viser bas. Montre-moi que tu as raison.'],
    absent: ['Les journalistes t’attendaient, et la chaise est restée vide. Ma demande devient donc ton objectif.'],
  };

  /* ---------- Outils ---------- */
  // Un hasard à part : la conférence ne change pas le tirage des matchs
  function hasard(S) {
    const e = S.rentree; e.tir = (e.tir || 0) + 1;
    let t = (S.yr * 7919 + S.me * 104729 + e.tir * 15485863 + (S.P[0]?.n || 0) * 61) >>> 0;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const parmi = (S, l) => l[Math.floor(hasard(S) * l.length)], sens = d => d > 0 ? 'haut' : d < 0 ? 'bas' : 'zero';
  const club = S => Eng.roster(S, S.me), bouge = (p, d) => { p.moral = borne(V().moral(p) + d); };
  const remplir = (S, t, x = {}) => t.replace(/\{(\w)\}/g, (_, k) => ({ n: rangs((S.pred || []).indexOf(S.me) + 1 || 18), o: x.o, j: x.j })[k] ?? '');
  const ecart = (S, niv = S.rentree.niv) => niv - S.rentree.base, cote = d => d > 0 ? 'plus' : d < 0 ? 'moins' : 'egal';
  const journaliste = (S, n) => { const J = Cr().journalistes(S); return J[n % J.length]; };
  const publier = (S, titre, corps, n = 0) => { const [by, media] = journaliste(S, n); Pr().publier(S, { genre: 'Conférence de presse', titre, corps, by: [by, media] }); };
  const fige = S => S.rentree?.yr === S.yr && !S.ligue ? S.rentree : null;

  /* ---------- Avant le premier match ---------- */
  // Les visages proposés : le capitaine, la vedette, le gardien, un jeune. Jamais deux fois le même
  function visages(S) {
    const l = club(S).filter(p => !p.inj && !p.demande).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)), pris = new Set(), out = [];
    const un = (k, p) => { if (p && !pris.has(p.i)) { pris.add(p.i); out.push({ k, i: p.i }); } };
    un('cap', l.find(p => p.i === S.capitaine)); un('as', l.find(p => p.p !== 'G' && !pris.has(p.i))); un('gar', l.find(p => p.p === 'G')); un('jeu', l.find(p => p.age <= 23 && !pris.has(p.i)));
    return out;
  }
  function assurer(S) {
    if (S.ligue || S.ph !== 'season' || S.r !== 0 || S.objAn !== S.yr || S.rentree?.yr === S.yr) return;
    const v = S.rentree, dern = v && v.verdict ? { niv: v.niv, tenu: v.verdict.tenu } : null, base = niveauDe(V().viser((S.pred || []).indexOf(S.me) + 1 || 18).k);
    const e = S.rentree = { yr: S.yr, base, dern, tir: 0 };
    const arrive = S.depart?.yr === S.yr;
    const sit = arrive ? 'arr' : S.hist?.[0]?.yr === S.yr - 1 && S.hist[0].ct === S.me ? 'champ' : dern && hasard(S) < .7 ? (dern.tenu ? 'tenu' : 'rate') : 'gen';
    e.att = { rep: [], sit, q: [Math.floor(hasard(S) * ETE[sit].length), Math.floor(hasard(S) * 3), Math.floor(hasard(S) * 2), Math.floor(hasard(S) * VISAGE.length)], j: Math.floor(hasard(S) * 6), v: visages(S) };
  }
  const attendue = S => { assurer(S); return !!fige(S)?.att && S.ph === 'season' && S.r === 0; };

  /* Ce que chaque réponse déplace. La crédibilité compte : on applaudit moins fort celui qui a déjà parlé pour rien. */
  function effetNiveau(S, niv) {
    const d = ecart(S, niv), cru = .6 + Br().credit(S) / 150, l = club(S), out = { m: 0, c: 0, f: 0 };
    out.f = Math.round(d > 0 ? Math.min(6, 1 + 2 * d) * cru : d < 0 ? 3 * d : 1); out.c = d > 0 ? 2 : d < 0 ? 4 * d : 2; out.m = d > 0 ? 2 : d < 0 ? -1 : 1;
    out.chacun = p => { const c = V().caractere(p); return niv === 0 ? (p.age <= 23 ? 3 : p.age >= 30 || c === 'competiteur' ? -4 : 0) : d >= 2 ? (c === 'competiteur' ? 4 : c === 'sensible' ? -2 : 2) : d > 0 ? (c === 'competiteur' ? 3 : 2) : d < 0 ? (c === 'competiteur' ? -3 : -1) : 1; };
    out.m = l.length ? Math.round(l.reduce((s, p) => s + out.chacun(p), 0) / l.length) : 0;
    return out;
  }
  const effetVisage = (S, i) => { const p = S.P[i], c = V().caractere(p); return c === 'sensible' ? 2 : c === 'competiteur' ? 7 : 5; };

  function attend(S) {
    if (!attendue(S)) return null;
    const e = S.rentree, a = e.att, no = a.rep.length + 1, [de, media] = journaliste(S, a.j + no - 1), ind = x => V().indice(x);
    const x = { no, total: 4, de, media, voulu: NIVEAUX[e.base].texte, rang: (S.pred || []).indexOf(S.me) + 1 };
    if (no === 1) { const q = ETE[a.sit][a.q[0]]; return { ...x, genre: 'ete', texte: remplir(S, q[0], { o: e.dern && NIVEAUX[e.dern.niv].texte.toLowerCase() }), choix: TONS.map(([, t], n) => ({ n, dit: q[n + 1], effet: ind({ moral: t.m, conf: t.c, fans: t.f }) })) }; }
    if (no === 2) return { ...x, genre: 'but', texte: ['Alors, c’est quoi l’objectif cette année ?', 'La question que tout le monde se pose : vous visez quoi ?', 'Au printemps, qu’est-ce qui sera une saison réussie pour vous ?'][a.q[1]], choix: NIVEAUX.map((o, n) => { const t = effetNiveau(S, n); return { n, nom: o.nom, dit: o.dit[a.q[1]], but: o.but, voulu: n === e.base, effet: ind({ moral: t.m, conf: t.c, fans: t.f }) }; }) };
    if (no === 3) { const q = RELANCE[cote(ecart(S, a.rep[1]))][a.q[2]]; return { ...x, genre: 'relance', texte: remplir(S, q[0]), choix: ['Tu en rajoutes', 'Tu restes là', 'Tu nuances'].map((nomC, n) => ({ n, nom: nomC, dit: q[n + 1], effet: ind({ fans: [2, 0, -2][n], conf: [0, 1, 1][n] }), gage: ['Au printemps, tout comptera plus fort, en bien comme en mal.', '', 'Au printemps, tout comptera un peu moins.'][n] })) }; }
    return { ...x, genre: 'visage', texte: VISAGE[a.q[3]], choix: [...a.v.filter(z => S.P[z.i]?.t === S.me).map((z, n) => ({ n, i: z.i, nom: ROLE[z.k], dit: DIRE_VISAGE[z.k][a.q[2]].replace('{j}', nom(S.P[z.i])), effet: ind({ joueur: S.P[z.i], lui: effetVisage(S, z.i) }) })), { n: 'tous', nom: 'Toute l’équipe', dit: GROUPE[a.q[2]], effet: ind({ moral: 1, fans: -1 }) }] };
  }
  function repondre(S, n) {
    const x = attend(S); if (!x || !x.choix.some(c => c.n === n)) return null;
    S.rentree.att.rep.push(n); if (S.rentree.att.rep.length === 3) S.rentree.att.v = visages(S);
    return S.rentree.att.rep.length >= 4 ? conclure(S) : null;
  }

  function fixer(S, niv) {
    const e = S.rentree, o = NIVEAUX[niv]; e.niv = niv;
    // `jour` : ce que le propriétaire regarde au quotidien. Annoncer moins que lui n'achète pas sa patience
    S.obj = { rang: o.rang, texte: o.texte, dit: 1, jour: Math.min(o.rang, NIVEAUX[e.base].rang), ...(o.k === 'c' ? { coupe: 1 } : {}) };
  }
  // Un club qui annonce une reconstruction reçoit des appels pour ses vétérans
  function appeler(S) {
    const Tr = typeof Trade !== 'undefined' ? Trade : require('./trade.js');
    const l = club(S).filter(p => p.age >= 29 && p.k?.an === 1 && Eng.ovr(p) >= 72 && !p.inj).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)).slice(0, 3);
    for (const p of l) if (Tr.proposer(S, p.i)) return p;
    return null;
  }
  function conclure(S) {
    const e = S.rentree, a = e.att, [t, niv, r, v] = a.rep, tot = { m: 0, c: 0, f: 0 }, plus = (x) => { tot.m += x.m || 0; tot.c += x.c || 0; tot.f += x.f || 0; };
    const vu = attendVisage(S, v), obj = effetNiveau(S, niv), d = ecart(S, niv), lignes = [];
    plus(TONS[t][1]); plus({ c: obj.c, f: obj.f }); plus({ f: [2, 0, -2][r], c: [0, 1, 1][r] }); if (!vu) plus({ m: 1, f: -1 });
    for (const p of club(S)) bouge(p, obj.chacun(p) + tot.m);
    S.confiance = borne((S.confiance ?? 60) + tot.c); S.fans = borne((S.fans ?? 55) + tot.f);
    const m = obj.m + tot.m; e.ton = r; delete e.att; fixer(S, niv);
    const mot = (k, x) => parmi(S, MOTS[k][sens(x)]);
    lignes.push({ n: 'Le vestiaire', d: m, t: mot('m', m) }, { n: 'Le proprio', d: tot.c, t: mot('c', tot.c) }, { n: 'Les partisans', d: tot.f, t: mot('f', tot.f) });
    if (vu) {
      const p = S.P[vu.i], x = effetVisage(S, p.i); e.i = p.i; bouge(p, x); lignes.unshift({ i: p.i, d: x, t: parmi(S, LUI[x <= 2 ? 'bas' : 'haut']) });
      const as = visages(S).find(z => z.k === 'as' || z.k === 'cap'), q = as && S.P[as.i];
      if (q && q !== p && Eng.ovr(q) > Eng.ovr(p) && V().caractere(q) === 'competiteur') { bouge(q, -3); lignes.push({ i: q.i, d: -3, t: LUI.oubli[0] }); }
    }
    const appel = niv === 0 ? appeler(S) : null, phrase = NIVEAUX[niv].dit[a.q[1]], titre = `« ${phrase.replace(/\.$/, '')} »`;
    const K = typeof Entraineurs !== 'undefined' ? Entraineurs : require('./coachs.js'); if (!S.bancs) K.assurer(S);
    const coach = K.coach(S);
    publier(S, titre, [`Le directeur général a fixé l’objectif de la saison : ${NIVEAUX[niv].texte.toLowerCase()}.`, d > 0 ? 'C’est plus que ce que le propriétaire demandait.' : d < 0 ? 'C’est moins que ce que le propriétaire espérait.' : 'Le propriétaire et lui sont sur la même page.', ...(vu ? [`Le visage de la saison, selon lui : ${nom(S.P[vu.i])}.`] : [])], a.j);
    lettre(S, d >= 2 ? 'plus2' : cote(d));
    e.res = { titre, lignes, coach: { nom: coach.nom, dit: parmi(S, COACH[cote(d)]) }, but: NIVEAUX[niv].but, appel: appel?.i };
    return e.res;
  }
  const attendVisage = (S, v) => v === 'tous' ? null : S.rentree.att.v.filter(z => S.P[z.i]?.t === S.me)[v] || null;
  const lettre = (S, k) => Cr().poste(S, `dit:${S.yr}`, { dos: 'proprio', de: 'Bureau du propriétaire', role: S.teams[S.me].city, suj: k === 'absent' ? 'La chaise vide' : 'J’ai écouté ta conférence', corps: [parmi(S, PROPRIO[k]), `L’objectif de la saison : ${NIVEAUX[S.rentree.niv].texte.toLowerCase()}. ${NIVEAUX[S.rentree.niv].but}`] });
  // Il ne s'est pas présenté : l'objectif est celui du propriétaire, et les partisans n'aiment pas ça
  function laisser(S) {
    const e = fige(S); if (!e?.att) return null;
    const j = e.att.j; delete e.att; e.absent = 1; e.ton = 1; fixer(S, e.base); delete S.obj.dit;
    S.fans = borne((S.fans ?? 55) - 3); Br().bouger(S, -4);
    publier(S, 'La chaise du directeur général est restée vide', ['Les journalistes attendaient le directeur général avant le premier match. Il ne s’est pas présenté.', `L’objectif reste celui du propriétaire : ${NIVEAUX[e.base].texte.toLowerCase()}.`], j);
    lettre(S, 'absent');
    return e.res = { absent: 1, titre: 'La chaise du directeur général est restée vide', but: NIVEAUX[e.base].but, lignes: [{ n: 'Les partisans', d: -3, t: 'Ils voulaient entendre le patron. Ils ont vu une chaise.' }, { n: 'Les médias', d: -4, t: 'Ils te croiront un peu moins la prochaine fois.' }] };
  }

  /* ---------- Pendant la saison ---------- */
  const limite = S => Math.round(S.sched.length * .81);
  function suivi(S) {
    const e = fige(S); if (!e || e.att || e.niv == null) return null;
    const o = NIVEAUX[e.niv], rang = Eng.table(S).findIndex(x => x.t === S.me) + 1, joue = S.r >= 5, dedans = o.rang === 16 ? Eng.enSeries(S, S.me) : rang <= o.rang;
    const etat = e.verdict ? (e.verdict.tenu ? 'tenu' : 'rate') : !joue ? 'debut' : S.ph !== 'season' && o.k === 'c' ? 'series' : dedans ? 'bon' : rang <= o.rang + 4 ? 'proche' : 'loin';
    const mot = { tenu: 'Objectif atteint.', rate: 'Objectif manqué.', debut: 'Trop tôt pour juger.', series: 'Tout se joue en séries.', bon: 'Tu es dans le coup.', proche: 'Tu es tout près.', loin: 'Tu es en retard.' }[etat];
    return { nom: o.nom, texte: o.texte, but: o.but, rang, etat, mot, absent: !!e.absent, change: e.rev && e.rev !== 'g' ? e.rev : '', ton: e.ton, visage: e.i, voulu: NIVEAUX[e.base].texte, ecart: ecart(S) };
  }
  // À la mi-saison, une seule fois : hausser, garder ou baisser
  function revision(S) {
    const e = fige(S); if (!e || e.att || e.niv == null || e.rev || S.ph !== 'season' || S.r < 38 || S.r >= limite(S)) return null;
    const ind = x => V().indice(x);
    return { ...suivi(S), choix: [
      ...(e.niv < 3 ? [{ k: 'h', nom: `Hausser : ${NIVEAUX[e.niv + 1].nom.toLowerCase()}`, but: NIVEAUX[e.niv + 1].but, effet: ind({ fans: 3, conf: 2, moral: 2 }) }] : []),
      { k: 'g', nom: 'Garder le même', but: NIVEAUX[e.niv].but, effet: ind({ conf: 1 }) },
      ...(e.niv > 0 ? [{ k: 'b', nom: `Baisser : ${NIVEAUX[e.niv - 1].nom.toLowerCase()}`, but: NIVEAUX[e.niv - 1].but, effet: ind({ fans: -4, conf: -5, moral: -2 }) }] : [])] };
  }
  function reviser(S, k) {
    const x = revision(S); if (!x || !x.choix.some(c => c.k === k)) return false;
    const e = S.rentree, d = k === 'h' ? [3, 2, 2] : k === 'b' ? [-4, -5, -2] : [0, 1, 0]; e.rev = k;
    S.fans = borne((S.fans ?? 55) + d[0]); S.confiance = borne((S.confiance ?? 60) + d[1]); if (d[2]) club(S).forEach(p => bouge(p, d[2]));
    if (k === 'g') return true;
    if (k === 'b') Br().bouger(S, -5);
    fixer(S, e.niv + (k === 'h' ? 1 : -1));
    publier(S, k === 'h' ? 'Le directeur général monte la barre' : 'Le directeur général baisse la barre', [`Nouvel objectif à la mi-saison : ${S.obj.texte.toLowerCase()}.`, k === 'h' ? 'Le début de saison lui a donné des idées.' : 'Les partisans ont encore ses mots d’octobre dans les oreilles.'], S.r);
    return true;
  }
  function point(S, cle, titre) {
    const x = suivi(S), bon = x.etat === 'bon', t = NIVEAUX[S.rentree.niv];
    if (S.rentree.absent) return;
    S.fans = borne((S.fans ?? 55) + (bon ? 1 : x.etat === 'loin' ? -1 : 0));
    publier(S, titre, [`L’objectif annoncé en octobre : ${t.texte.toLowerCase()}. L’équipe est au ${rangs(x.rang)} rang.`, bon ? 'Pour l’instant, le classement lui donne raison.' : x.etat === 'proche' ? 'Il n’en manque pas beaucoup.' : 'Le compte n’y est pas. Il reste du temps, mais moins qu’avant.'], S.r);
  }

  /* ---------- Le verdict ----------
     Au bout de la saison régulière, sauf la Coupe : là, on attend la fin du parcours en séries. */
  function peser(S, tenu, pres, mieux) {
    const e = S.rentree, d = ecart(S), f = FERME[e.ton ?? 1], recon = V().enReconstruction(S); let c;
    if (tenu) c = d < 0 ? (mieux ? 10 : 4) : borne(Math.round((15 + 5 * d) * f), 10, 32);
    else { c = recon ? 6 + 4 * Math.max(0, d) : borne(20 + 5 * d, 12, 34); c = -Math.round(c * f * (pres ? .5 : 1)); }
    const fans = tenu ? 4 + 2 * Math.max(0, d) : -Math.round((3 + 2 * Math.max(0, d)) * (pres ? .5 : 1)), cred = e.absent ? 0 : tenu ? borne(8 + 3 * d, 3, 17) : -Math.round(borne(9 + 3 * d, 5, 18) * (pres ? .5 : 1));
    return { tenu, pres: !tenu && pres, c, fans, cred, rep: tenu ? borne(8 + 2 * d, 4, 14) : pres ? -3 : -6 };
  }
  function trancher(S, tenu, pres, mieux, fait) {
    const e = S.rentree, x = peser(S, tenu, pres, mieux), o = NIVEAUX[e.niv], d = ecart(S), p = e.i != null ? S.P[e.i] : null;
    e.verdict = { tenu, pres: x.pres, c: x.c, f: x.fans, cred: x.cred };
    S.confiance = borne((S.confiance ?? 60) + x.c); S.fans = borne((S.fans ?? 55) + x.fans); if (x.cred) Br().bouger(S, x.cred);
    Eng.noterDg(S, x.rep, tenu ? 'Objectif de la saison atteint' : 'Objectif de la saison manqué');
    if (p?.t === S.me) bouge(p, tenu ? 5 : pres ? -2 : -5);
    const qui = e.absent ? 'du propriétaire' : 'du directeur général';
    Pr().publier(S, { genre: 'Propriétaire', titre: tenu ? (d < 0 ? 'Objectif atteint, mais le propriétaire en voulait plus' : d > 0 ? 'Il l’avait dit, il l’a fait' : 'Mission accomplie, dit le propriétaire') : x.pres ? 'L’objectif manqué de peu' : d > 0 ? 'La promesse était trop haute' : 'Le propriétaire est déçu', by: journaliste(S, S.yr),
      corps: [`L’objectif ${qui} : ${o.texte.toLowerCase()}. ${fait}`, tenu ? (d < 0 ? (mieux ? 'L’équipe a fait mieux que promis. On reproche à la direction un peu trop de prudence, sans insister.' : 'La barre était basse, et tout le monde le savait.') : 'La direction a sa pleine confiance pour la suite.') : x.pres ? 'Le propriétaire a vu l’effort. Il attend la dernière marche.' : S.confiance < 25 ? 'En coulisses, on dit que le prochain faux pas sera le dernier.' : 'On s’attend à des correctifs cet été.'] });
  }
  // Appelé par le bilan du propriétaire. Retourne vrai si la conférence s'occupe du verdict
  function finSaison(S) {
    const e = fige(S); if (!e) return false;
    if (e.att) laisser(S);
    if (e.niv == null || e.verdict) return false;
    const T = Eng.table(S), rang = T.findIndex(x => x.t === S.me) + 1, o = NIVEAUX[e.niv], serie = Eng.enSeries(S, S.me);
    if (o.k === 'c') { if (serie) return true; trancher(S, false, false, false, 'L’équipe n’a même pas fait les séries.'); return true; }
    const tenu = o.rang === 16 ? serie : rang <= o.rang, atteint = b => NIVEAUX[b].rang === 16 ? serie : rang <= NIVEAUX[b].rang;
    trancher(S, tenu, !tenu && rang <= o.rang + 2, tenu && atteint(e.base), `L’équipe termine au ${rangs(rang)} rang.`);
    return true;
  }
  function finSeries(S) {
    const e = fige(S); if (!e || e.niv !== 3 || e.verdict || !S.po?.length) return;
    const n = S.po.findIndex(r => !r.some(s => s.a === S.me || s.b === S.me)), dernier = n < 0 ? S.po.length : n; // la dernière ronde jouée, de 1 à 4
    if (dernier >= 4) return trancher(S, true, false, true, S.champ === S.me ? 'L’équipe a gagné la Coupe.' : 'L’équipe est en finale.');
    if (n > 0 || S.ph === 'done') trancher(S, false, dernier === 3, false, dernier === 3 ? 'L’équipe s’est arrêtée en demi-finale.' : dernier === 2 ? 'L’équipe s’est arrêtée en deuxième ronde.' : 'L’équipe s’est arrêtée en première ronde.');
  }

  /* ---------- Jour après jour ---------- */
  function jour(S) {
    if (S.ligue) return;
    if (S.ph === 'season' && S.r === 0) return assurer(S);
    const e = fige(S); if (!e) return;
    if (e.att) laisser(S);
    if (S.ph === 'season') {
      if (S.r >= 20 && !e.p20) { e.p20 = 1; if (S.r < 30) point(S, 'p20', 'Vingt matchs plus tard, où en est l’objectif ?'); }
      if (S.r >= limite(S) - 3 && !e.plim) { e.plim = 1; if (S.r < limite(S) + 4) point(S, 'plim', 'Avant la date limite, l’objectif tient-il encore ?'); }
    } else finSeries(S);
  }
  return { NIVEAUX, ETE, RELANCE, assurer, attendue, attend, repondre, laisser, suivi, revision, reviser, jour, finSaison, finSeries, visages, peser };
})();
if (typeof module !== 'undefined') module.exports = Rentree;
