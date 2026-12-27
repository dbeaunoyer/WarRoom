/* La chambre : le DG descend parler à tout le groupe. Le même message porte ou se retourne contre lui selon ce que
   l'équipe vit vraiment, qui l'écoute, le capitaine et l'entraîneur. Un DG qui descend trop souvent ne pogne plus.
   Aucun accès à la page. */
const Chambre = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const V = () => typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js');
  const K = () => typeof Entraineurs !== 'undefined' ? Entraineurs : require('./coachs.js');
  const Presse = () => typeof News !== 'undefined' ? News : require('./news.js');
  const R = Math.random, N = s => s * Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R()), borne = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x));
  // Un choix stable : le même texte tant que rien n'a changé
  const alea = t => { let h = 2166136261; for (const c of String(t)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
  const Tr = () => typeof Trade !== 'undefined' ? Trade : require('./trade.js');
  const PAUSE = 21, RAPPEL = 45, PAROLE = 21;

  const MESSAGES = [
    ['fleurs', 'Féliciter le groupe', 'Souligner le beau travail des derniers matchs.'],
    ['fouet', 'Fouetter les troupes', 'Exiger plus d’effort. Les plus sensibles pourraient mal le prendre.'],
    ['linge', 'Laver le linge sale en famille', 'Tout mettre sur la table, portes fermées. Ça règle une chicane, ou ça l’empire.'],
    ['calme', 'Calmer le jeu', 'Rassurer tout le monde. Petit effet, presque sans danger.'],
    ['poste', 'Mettre ton poste en jeu', '« Si ça ne tourne pas, c’est moi qui pars. » Le proprio va l’entendre.']
  ];

  /* ---------- Ce que l'équipe vit vraiment ---------- */
  const club = S => Eng.roster(S, S.me);
  const groupe = S => { const l = club(S); return l.length ? Math.round(l.reduce((s, p) => s + V().moral(p), 0) / l.length) : 70; };
  function derniers(S, n = 7) {
    const mien = z => z && z.s && (z.h === S.me || z.a === S.me), out = [];
    if (S.ph === 'playoffs') for (const s of (S.po || []).flat()) for (const g of s.g || []) if (mien(g)) out.push(g);
    if (out.length < n) out.unshift(...(S.res || []).map(j => (j || []).find(mien)).filter(Boolean).slice(-(n - out.length)));
    return out.slice(-n).map(z => { const k = z.h === S.me ? 0 : 1, t = i => (z.sog?.[i] || []).reduce((a, b) => a + b, 0); return { v: z.s[k] > z.s[1 - k], tirs: t(k), contre: t(1 - k) }; });
  }
  function chicanes(S) {
    const ici = new Set(club(S).map(p => p.i));
    return Object.entries(S.liens || {}).filter(([, r]) => r.h >= 30).map(([k, r]) => ({ k, h: r.h, ids: k.split('-').map(Number) })).filter(x => x.ids.every(i => ici.has(i))).sort((a, b) => b.h - a.h);
  }
  function portrait(S) {
    const m = derniers(S), v = m.filter(x => x.v).length, d = m.length - v, cinq = m.slice(-5), v5 = cinq.filter(x => x.v).length;
    let suite = 0; for (let i = m.length - 1; i >= 0 && m[i].v === m.at(-1).v; i--) suite++;
    const tirs = cinq.length ? cinq.reduce((s, x) => s + x.tirs - x.contre, 0) / cinq.length : 0, gagne = m.at(-1)?.v;
    const perd = cinq.length >= 3 && (v5 <= 1 || (!gagne && suite >= 3));
    // Six défaites en sept matchs : l'effort ou la chance ne sont plus la question
    const jeu = m.length >= 7 && v <= 1 ? 'crise' : perd ? (tirs >= 1 ? 'malchance' : 'effort') : cinq.length >= 5 && v5 >= 4 ? (tirs <= -4 ? 'chanceux' : 'lancee') : 'correct';
    const ch = chicanes(S), tristes = club(S).filter(p => V().moral(p) < 50 || p.demande);
    return { jeu, matchs: m, suite, gagne, tirs, v5, d, chicanes: ch, tristes, moral: groupe(S) };
  }

  /* ---------- Disponible ? ---------- */
  // La voix du DG, de -3 à 3 : ce que valent ses paroles passées. D'une saison à l'autre, la moitié s'oublie.
  const etat = S => S.chambre?.yr === S.yr ? S.chambre : { yr: S.yr, n: 0, voix: (S.chambre?.voix || 0) / 2 };
  const ouvrir = S => S.chambre = etat(S);
  const parole = (e, x) => { e.voix = borne((e.voix || 0) + x, -3, 3); };
  const voix = S => { const v = etat(S).voix || 0; return v >= 1.5 ? 'Ta parole vaut de l’or ici.' : v >= .5 ? 'Les gars t’écoutent.' : v > -.5 ? '' : v > -1.5 ? 'Les gars doutent un peu de ta parole.' : 'Les gars ne te croient plus vraiment.'; };
  const de = n => /^[aeiouyhàâéèêëîïôöùûüáíóúøå]/i.test(n) ? `d’${n}` : `de ${n}`;

  /* ---------- Les clans ---------- */
  const amisDe = (S, i) => Eng.liens(S, i).filter(l => l.duo && !l.riv && S.P[l.j]?.t === S.me).map(l => l.j);
  function clans(S) {
    const e = etat(S), l = club(S), out = [], pris = new Set(), parti = (e.partis || []).filter(x => S.d - x.d <= 30 && S.P[x.i].t !== S.me).at(-1);
    const ajoute = (k, nom, f) => { const ids = l.filter(p => !pris.has(p.i) && f(p)).map(p => p.i); if (!ids.length) return; ids.forEach(i => pris.add(i)); const m = ids.reduce((s, i) => s + V().moral(S.P[i]), 0) / ids.length, a = e.att?.[k] || 0, v = m - 62 + a * 6; out.push({ k, nom, ids, moral: Math.round(m), ton: v >= 7 ? 1 : v <= -7 ? -1 : 0, mot: v >= 7 ? 'Avec toi' : v <= -7 ? 'Loin de toi' : 'Entre deux' }); };
    if (parti) ajoute('amis', `Les amis ${de(S.P[parti.i].l)}`, p => (parti.amis || []).includes(p.i));
    ajoute('vet', 'Les vétérans', p => p.age >= 31); ajoute('jeune', 'Les jeunes', p => p.age <= 23); ajoute('noyau', 'Le noyau', () => true);
    return out;
  }

  /* ---------- Les moments spéciaux ----------
     Ils ouvrent la porte même si la visite régulière est brûlée, chacun une seule fois, avec son propre message. */
  // Après un départ, plusieurs façons d'en parler : personne ne les prend de la même manière
  function suitesDepart(S, t) {
    const parti = S.P[t.i].l, neuf = t.r !== undefined && S.P[t.r].t === S.me ? S.P[t.r].l : null;
    return [['merci', `Remercier ${parti}`, 'Souligner tout ce qu’il a donné au club. Ses amis et les vétérans vont l’apprécier, les compétiteurs attendent la suite.'],
      ...(neuf ? [['arrivee', `Miser sur ${neuf}`, `Dire ce qu’il va apporter. Les compétiteurs embarquent s’ils y croient, les amis ${de(parti)} beaucoup moins.`]] : []),
      ['page', 'Tourner la page', '« On a un match à gagner. » Les compétiteurs et les vétérans comprennent, les plus sensibles le prennent mal.']];
  }
  function moment(S) {
    const e = etat(S), libre = x => x && !(e.vus || []).includes(x.cle) ? x : null, nom = i => S.P[i].l;
    if (S.ph === 'playoffs') { const s = Eng.serieDe(S, S.me); if (s && s.w[0] === 3 && s.w[1] === 3) { const x = libre({ genre: 'sept', cle: `7:${S.po.length}`, titre: 'Match numéro 7', texte: 'Une saison sur un seul match. Les gars t’attendent.', n: 'Un seul match', d: 'Tout se joue au prochain. Les compétiteurs vont adorer, les nerveux un peu moins.' }); if (x) return x; } }
    if (S.ph !== 'season') return null;
    const t = e.trans; if (t && S.d - t.d <= 8 && S.P[t.i].t !== S.me) { const x = libre({ genre: 'depart', cle: `t:${t.d}`, i: t.i, titre: 'La chambre veut comprendre', texte: `${nom(t.i)} est parti, et personne ne leur a expliqué pourquoi.`, n: 'Expliquer la transaction', d: `Leur dire en face pourquoi ${nom(t.i)} n’est plus là. Ses amis surtout l’attendent.`, choix: suitesDepart(S, t) }); if (x) return x; }
    const r = e.retour; if (r && S.d - r.d <= 6 && S.P[r.i].t === S.me && !S.P[r.i].inj) { const x = libre({ genre: 'retour', cle: `r:${r.i}:${r.d}`, i: r.i, titre: `${nom(r.i)} est de retour`, texte: 'Une belle occasion de rassembler le groupe.', n: `Souligner le retour ${de(nom(r.i))}`, d: 'Un bon mot devant tout le monde. Sans risque, et il s’en souviendra.' }); if (x) return x; }
    const lim = Tr().limite(S); if (Tr().ouvert(S) && S.r >= lim - 5 && S.r < lim) { const x = libre({ genre: 'limite', cle: 'limite', titre: 'La date limite approche', texte: 'Les gars regardent leur téléphone. Tout le monde se demande qui part.', n: 'Promettre que personne ne part', d: 'Tout le monde respire. Mais si tu échanges quelqu’un avant la date limite, ta parole ne vaudra plus grand-chose.' }); if (x) return x; }
    return null;
  }

  /* ---------- Un geste avec la parole ---------- */
  function gestes(S) {
    const e = etat(S), l = [['rien', 'Rien de plus', 'Tes mots suffisent.']];
    if (e.souper === undefined || S.d - e.souper >= RAPPEL) l.push(['souper', 'Souper d’équipe', 'Resserre le groupe. Le proprio paie la facture et te trouve généreux avec son argent.']);
    l.push(['conge', 'Journée de congé', 'Les jambes reviennent, mais la pratique saute et les trios perdent un peu de chimie.'], ['punitif', 'Entraînement punitif', 'Prouve que tu es sérieux. Les jambes seront lourdes au prochain match.']);
    const c = releve(S); if (c) l.push(['capitaine', `Donner le C à ${c.l}`, `${S.P[S.capitaine].l} va le prendre dur. Le groupe suivra si ${c.l} est un meilleur meneur.`]);
    if (S.ph === 'season' && Tr().ouvert(S) && !e.promis && !e.serment) l.push(['promesse', 'Promettre du changement', `Tu as ${PAROLE} jours pour conclure un échange. Sinon, ils s’en souviendront.`]);
    return l;
  }
  const releve = S => { const c = S.P[S.capitaine]; if (!c || c.t !== S.me) return null; return club(S).filter(p => p.p !== 'G' && p !== c && !p.inj).sort((a, b) => V().leadership(b) - V().leadership(a))[0] || null; };
  const attente = S => { const e = etat(S); return e.n ? Math.max(0, PAUSE - (S.d - e.d)) : 0; };
  const regulier = S => (S.ph === 'season' || S.ph === 'playoffs') && derniers(S, 3).length >= 3 && !attente(S);
  const possible = S => regulier(S) || !!moment(S);
  // Le Bureau n'en parle que lorsque ça le mérite
  function alerte(S) {
    if (!possible(S)) return null;
    const mo = moment(S); if (mo) return { titre: mo.titre, texte: mo.texte, urgent: mo.genre === 'sept' || mo.genre === 'depart' ? 1 : 0 };
    const x = portrait(S), n = x.suite, c = demande(S);
    if (c) return { titre: `${S.P[S.capitaine].l}, ton capitaine`, texte: c.veut === 'viens' ? '« Les gars auraient besoin de t’entendre. Descends donc. »' : '« Laisse-moi la chambre quelques jours. Je m’en occupe. »', urgent: c.veut === 'viens' ? 1 : 0, bouton: c.veut === 'viens' ? 'Descendre' : 'Voir' };
    if (x.jeu === 'crise') return { titre: 'La chambre est à terre', texte: `Une seule victoire ou moins à tes sept derniers matchs. Le groupe attend un signe.`, urgent: 1 };
    if (!x.gagne && n >= 3) return { titre: 'La chambre est tendue', texte: `${n} défaites de suite.${x.chicanes.length ? ' Une chicane traîne entre deux joueurs.' : ''}`, urgent: 1 };
    if (x.chicanes.length && x.moral < 60) return { titre: 'Ça ne se parle plus', texte: 'Une chicane pèse sur la chambre et le moral baisse.', urgent: 0 };
    if (x.gagne && n >= 5 && n <= 6) return { titre: 'La chambre est en feu', texte: `${n} victoires de suite. Un bon mot ferait plaisir.`, urgent: 0 };
    return null;
  }
  // Le capitaine qui est venu te voir, tant que sa demande tient
  const demande = S => { const c = etat(S).cap; return c && c.i === S.capitaine && S.P[c.i].t === S.me && regulier(S) ? c : null; };
  function climat(S) {
    const x = portrait(S), n = x.suite, serie = n >= 2 ? `${n} ${x.gagne ? 'victoires' : 'défaites'} de suite.` : `${x.v5} victoire${x.v5 > 1 ? 's' : ''} aux ${Math.min(5, x.matchs.length)} derniers matchs.`;
    const h = etat(S).hist || [], vieux = h.find(([d]) => S.d - d <= 16), ecart = vieux ? x.moral - vieux[1] : 0;
    const titre = x.jeu === 'crise' ? 'Le groupe est à terre' : x.chicanes.length && x.moral < 65 ? 'Le groupe est divisé' : x.jeu === 'lancee' || x.jeu === 'chanceux' ? 'Le groupe est gonflé à bloc' : x.jeu === 'malchance' || x.jeu === 'effort' ? 'Le groupe est tendu' : x.moral >= 70 ? 'Le groupe va bien' : x.moral >= 55 ? 'Le groupe est correct' : 'Le groupe file un mauvais coton';
    return { moral: x.moral, titre, texte: `${serie} Moral ${x.moral} sur 100${Math.abs(ecart) >= 3 && S.d - vieux[0] >= 5 ? `, il était à ${vieux[1]} il y a ${S.d - vieux[0]} jours` : ''}.` };
  }

  /* ---------- L'entraîneur, avant que tu entres ----------
     Il lit la chambre selon sa cote de motivation : un faible motivateur peut se tromper de problème.
     Les faits qu'il cite restent vrais ; c'est sa lecture qui peut l'égarer. Et son école teinte le conseil. */
  const LECTURES = {
    crise: ['Ils n’y croient plus. Ce n’est plus une question de système.', 'Je n’ai plus grand-chose à leur dire qu’ils n’ont pas entendu.', 'Personne ne parle dans l’autobus. Ça fait un bout que je n’ai pas vu ça.'],
    malchance: ['Les gars travaillent fort, c’est pas l’effort qui manque.', 'On fait les bonnes affaires, la rondelle ne veut pas rentrer.', 'Je n’ai pas de reproche à leur faire, ça va finir par tourner.'],
    effort: ['Je trouve qu’on triche sur l’effort depuis quelques matchs.', 'On arrive deuxièmes sur toutes les rondelles libres.', 'Y en a qui se promènent, pis les autres le voient.'],
    chanceux: ['On gagne, mais entre toi et moi, on est chanceux.', 'Les victoires cachent bien des affaires ces temps-ci.', 'Notre gardien nous sauve. Ça ne durera pas éternellement.'],
    lancee: ['Ça va bien, ils ont du fun à venir à l’aréna.', 'Ils sont dedans. J’essaie surtout de ne pas nuire.', 'On joue du gros hockey, pis ils le savent.'],
    correct: ['Rien de grave. Une équipe normale au milieu d’une longue saison.', 'Ça roule, sans plus.', 'Pas de feu à éteindre ici.']
  };
  const AUTRE = { crise: 'effort', malchance: 'effort', effort: 'malchance', chanceux: 'lancee', lancee: 'chanceux', correct: 'effort' };
  function conseil(S) {
    const x = portrait(S), k = K().coach(S), n = K().notes(k), e = etat(S), cle = `${S.gid || ''}:${S.yr}:${e.n}:${S.d}:${k.nom}`;
    const voit = alea(cle + 'v') < borne(.35 + n.mot * .035, .4, .95), lu = voit ? x.jeu : AUTRE[x.jeu];
    const un = LECTURES[lu][Math.floor(alea(cle + 'l') * LECTURES[lu].length)], ch = x.chicanes[0], noms = l => l.map(i => S.P[i].l);
    let deux;
    if (voit && ch) { const [a, b] = noms(ch.ids); deux = [`Mais ${a} et ${b} ne se parlent plus, pis ça paraît sur le banc.`, `Par contre, entre ${a} et ${b}, c’est froid. Tout le monde le sent.`][Math.floor(alea(cle + 'c') * 2)]; }
    else if (voit && x.tristes.length >= 3) deux = `Par contre, j’en ai ${x.tristes.length} qui ont la mine basse, à commencer par ${[...x.tristes].sort((a, b) => V().moral(a) - V().moral(b))[0].l}.`;
    else if (e.boude > S.d) deux = 'Mais c’est encore ma chambre, je te le rappelle.';
    else if (k.patience <= 2) deux = lu === 'lancee' || lu === 'correct' ? 'Ne les gâte pas trop, ils vont s’asseoir dessus.' : 'Moi, je les brasserais. Les jeunes surtout.';
    else if (k.patience >= 4) deux = lu === 'lancee' ? 'Un bon mot de ta part, ils s’en souviendraient.' : 'Vas-y doucement, surtout avec les jeunes.';
    else deux = lu === 'effort' ? 'Si tu y vas, sois clair.' : 'Si tu y vas, ne mets pas d’huile sur le feu.';
    return { nom: k.nom, titre: /^Elle/.test(k.mot) ? 'ton entraîneuse' : 'ton entraîneur', texte: `${un} ${deux}`, voit };
  }

  /* ---------- Le message ----------
     Un message juste (1) fait ce qu'il promet à chacun selon son caractère ; à côté de la plaque (-1), il blesse. */
  const JUSTE = {
    fleurs: { lancee: 1, chanceux: .5, malchance: .55, correct: .35, effort: -.6, crise: -.7 },
    fouet: { effort: 1, chanceux: .6, crise: .35, correct: -.35, malchance: -.8, lancee: -1 },
    linge: { crise: .5, effort: .35, malchance: -.1, correct: -.35, chanceux: -.4, lancee: -.8 },
    calme: { malchance: 1, crise: .55, correct: .5, chanceux: .35, lancee: .35, effort: -.25 },
    poste: { crise: 1, effort: .55, malchance: .35, correct: -.6, chanceux: -.6, lancee: -.8 },
    sept: {}, depart: {}, merci: {}, arrivee: {}, page: {}, retour: {}, limite: {}
  };
  const TOUCHE = {
    fleurs: { competiteur: 3, sensible: 8, veteran: 4, jeune: 7, egal: 5 },
    fouet: { competiteur: 9, sensible: -8, veteran: 6, jeune: 2, egal: 6 },
    linge: { competiteur: 6, sensible: 3, veteran: 7, jeune: 4, egal: 5 },
    calme: { competiteur: 2, sensible: 6, veteran: 3, jeune: 5, egal: 3 },
    poste: { competiteur: 9, sensible: 6, veteran: 6, jeune: 7, egal: 6 },
    sept: { competiteur: 10, sensible: -3, veteran: 7, jeune: 3, egal: 5 }, depart: { competiteur: 2, sensible: 5, veteran: 4, jeune: 3, egal: 3 },
    merci: { competiteur: -4, sensible: 6, veteran: 5, jeune: 3, egal: 2 }, arrivee: { competiteur: 7, sensible: 2, veteran: 4, jeune: 5, egal: 4 }, page: { competiteur: 6, sensible: -8, veteran: 6, jeune: -3, egal: 3 }, retour: { competiteur: 2, sensible: 5, veteran: 4, jeune: 4, egal: 3 }, limite: { competiteur: 2, sensible: 8, veteran: 6, jeune: 6, egal: 4 }
  };
  const HEURTE = { arrivee: { competiteur: 6, sensible: 4, veteran: 6, jeune: 3, egal: 4 }, fleurs: { competiteur: 6, sensible: 2, veteran: 6, jeune: 2, egal: 4 }, fouet: { competiteur: 4, sensible: 9, veteran: 7, jeune: 8, egal: 5 }, linge: { competiteur: 5, sensible: 8, veteran: 4, jeune: 6, egal: 4 }, calme: { competiteur: 5, sensible: 1, veteran: 3, jeune: 1, egal: 2 }, poste: { competiteur: 4, sensible: 6, veteran: 6, jeune: 5, egal: 4 } };
  const DITS = {
    haut: {
      competiteur: ['A cogné son bâton par terre. Il est prêt.', 'S’est levé avant même que tu finisses.', 'T’a regardé dans les yeux et a hoché la tête.', 'A été le premier sur la glace le lendemain.'],
      sensible: ['A gardé la tête haute en sortant.', 'T’a remercié à voix basse, près de la porte.', 'Avait besoin de l’entendre, ça se voyait.', 'A souri pour la première fois de la semaine.'],
      veteran: ['A pris la parole après toi. Les autres ont écouté.', 'T’a serré la main sans dire un mot.', 'A dit tout haut ce que les autres pensaient.', 'A fait le tour des plus jeunes après ton départ.'],
      jeune: ['Avait les yeux grands ouverts tout le long.', 'Est resté une heure de plus sur la glace.', 'A appelé ses parents pour leur raconter.', 'Patine plus vite depuis hier.'],
      egal: ['A dit : « On s’y met. »', 'A hoché la tête, simplement.', 'A relancé le groupe avec une blague.', 'A embarqué sans faire de vagues.']
    },
    bas: {
      competiteur: ['A regardé le plafond pendant tout le discours.', 'A lâché : « On le sait déjà. »', 'A lancé ses gants dans son casier.', 'Pense que tu t’adresses aux mauvais gars.'],
      sensible: ['N’a pas dit un mot, et il est parti le premier.', 'L’a pris pour lui. Il n’a presque pas mangé.', 'Fixait ses patins quand tu es sorti.', 'S’est refermé comme une huître.'],
      veteran: ['En a vu d’autres, et ça ne l’a pas impressionné.', 'A soupiré assez fort pour que tu l’entendes.', 'A dit à un voisin : « C’est quoi, le rapport ? »', 'A croisé les bras du début à la fin.'],
      jeune: ['N’osait plus lever les yeux.', 'Se demande s’il a encore sa place ici.', 'A raté trois passes à l’entraînement du lendemain.', 'A demandé à un vétéran s’il devait s’inquiéter.'],
      egal: ['A haussé les épaules.', 'Attendait que ça finisse.', 'N’a pas compris où tu voulais en venir.', 'Est retourné à son café.']
    }
  };
  const SCENES = {
    fleurs: [['Tu nommes chacun par son nom, avec un bon coup à souligner. À la fin, ça applaudit et ça crie.', 'Tu leur dis que tu es fier d’eux. Le sourire fait le tour de la chambre.'], ['Tu leur lances quelques fleurs. Poli, apprécié, vite oublié.', 'Les gars écoutent, contents, puis retournent à leurs affaires.'], ['Tu les félicites. Un silence. Ils ont vu les matchs, eux aussi.', 'Tes compliments tombent à plat. Personne ne croit les avoir mérités.']],
    fouet: [['Tu ne cries pas longtemps, mais tu cries juste. Personne ne te contredit.', 'Tu mets le doigt sur le bobo. Quand tu sors, on entend les bâtons cogner.'], ['Tu hausses le ton. Une partie de la chambre embarque, l’autre regarde ses patins.', 'Le message passe, mais pas pour tout le monde.'], ['Tu hausses le ton, et tu vois les visages se fermer un par un.', 'Ta colère remplit la chambre. En sortant, ils se demandent encore ce qu’ils ont fait de travers.']],
    linge: [['Tu fermes la porte. Vingt minutes plus tard, tout est sorti, et l’air est plus léger.', 'Ça a brassé, mais chacun a parlé. On sent que ça va mieux.'], ['Quelques-uns vident leur sac, les autres attendent que ça passe.', 'Des choses se sont dites. Pas toutes.'], ['Tu ouvres la porte aux reproches, et il en sort plus que prévu.', 'Il n’y avait pas grand-chose à laver. Maintenant, il y en a.']],
    calme: [['Tu leur dis de continuer comme ça. Les épaules redescendent d’un cran.', 'Tu parles doucement. Ça respire mieux dans la chambre.'], ['Tu les rassures. Ça ne change pas la saison, mais ça ne nuit pas.', 'Quelques mots calmes, une tape sur l’épaule, et tu ressors.'], ['Tu leur dis que tout va bien. Les plus exigeants se regardent.', 'Tu calmes un groupe qui avait plutôt besoin de se réveiller.']],
    poste: [['« Si ça ne tourne pas, c’est moi qui pars. » On aurait entendu une mouche voler. Puis ton capitaine se lève.', 'Tu mets ta tête sur le billot. Personne ne s’y attendait, et ça les touche.'], ['Tu mets ta tête sur le billot. Certains sont touchés, d’autres mal à l’aise.', 'Le geste impressionne. Reste à voir sur la glace.'], ['Tu parles de ton poste, et ils se demandent ce que tu leur caches.', 'Tu dramatises une situation qui ne l’était pas. Le malaise s’installe.']],
    sept: [['« Un match. C’est tout. » Tu sors sans rien ajouter. Les bâtons cognent jusque dans le corridor.', 'Tu leur parles de ceux qui auraient tout donné pour être à leur place. Personne ne bouge.'], ['Tu parles du match numéro 7. Certains ont le feu dans les yeux, d’autres les mains moites.', 'Ils savaient déjà ce que ça valait. Tu l’as dit quand même.'], ['La pression monte d’un cran. Peut-être un de trop.', 'Tu parles du match numéro 7, et le silence est lourd.']],
    depart: [['Tu expliques tout, sans détour. Ça ne ramène personne, mais ils apprécient la franchise.', 'Tu réponds à toutes les questions. Même les plus fâchés te serrent la main.'], ['Tu donnes tes raisons. Certains les comprennent, d’autres les écoutent.', 'Ils hochent la tête. Il manque encore quelqu’un dans la chambre.'], ['Tes raisons ne passent pas. Sa place vide parle plus fort que toi.', 'Tu expliques, ils encaissent. Personne ne te regarde.']],
    merci: [['Tu parles de lui comme il le mérite. Quelques-uns fixent le plancher, puis tout le monde applaudit.', 'Tu racontes une ou deux histoires sur lui. Ça rit, ça renifle un peu, et l’air est plus léger.'], ['Tes bons mots sont sincères. Il manque quand même quelqu’un dans la chambre.', 'Ils apprécient le geste. Certains auraient aimé savoir ce qui s’en vient.'], ['Tes fleurs arrivent un peu tard. On t’écoute par politesse.', 'Tu le remercies devant une chambre silencieuse. « Alors pourquoi l’avoir échangé ? », lance une voix au fond.']],
    arrivee: [['Tu dis ce que le nouveau va apporter. Les têtes se relèvent, et on lui fait déjà une place.', 'Tu parles de victoires, pas de transaction. Les gars ont hâte de le voir sur la glace.'], ['Tu vantes le nouveau. Une partie de la chambre embarque, l’autre attend de voir.', 'Ils lui donnent la main. Pour le reste, la glace le dira.'], ['Tu vantes le nouveau, mais personne n’y croit vraiment.', 'Tes compliments mettent tout le monde mal à l’aise, le nouveau le premier.']],
    page: [['« On a un match à gagner. » Les bâtons cognent, et la page est tournée.', 'Tu regardes en avant, sans une excuse. Le message est clair.'], ['Tu passes vite au prochain match. Les uns suivent, les autres sont encore sous le choc.', 'La page est tournée. Pas pour tout le monde.'], ['Tu passes au prochain match, et personne ne te suit.', 'Tu ne dis pas un mot de lui de plus que nécessaire. Ça se remarque.']],
    retour: [['La chambre se lève pour l’applaudir. Il en a les yeux pleins d’eau.', 'Tu lui remets son chandail devant tout le monde. Ça crie, ça rit, ça fait du bien.'], ['Quelques tapes dans le dos, un mot de ta part, et tout le monde retourne à l’ouvrage.', 'Tu soulignes son retour. Un beau petit moment.'], ['Tu soulignes son retour, mais les têtes sont ailleurs.', 'Le moment tombe à plat. Ils ont d’autres soucis.']],
    limite: [['« Personne ne part. » Les épaules tombent d’un seul coup. Ils te croient.', 'Tu donnes ta parole. Quelques téléphones se ferment enfin.'], ['Tu donnes ta parole. Ils attendent de voir.', 'Ils t’écoutent. Certains gardent leur valise à portée de main.'], ['Tu donnes ta parole. Quelqu’un tousse. Ils l’ont déjà entendue, celle-là.', 'Tu promets, mais personne n’a l’air rassuré.']]
  };
  // Ce qu'on en voit sur la glace, au match suivant seulement
  const GLACE = {
    fouet: [{ hit: 1.4, pen: 1.35, pr: 1.03 }, { hit: 1.2, pen: 1.5, pr: .98 }], fleurs: [{ pq: 1.03 }, { pr: .98 }], linge: [{ pr: 1.02, cq: .98 }, { pr: .97 }],
    calme: [{ pen: .7, cr: .98 }, { pr: .98 }], poste: [{ pr: 1.04, hit: 1.15 }, { pr: .97 }], sept: [{ pr: 1.03, hit: 1.25, pen: 1.1 }, { pr: .98 }], depart: [{}, {}], merci: [{}, {}], arrivee: [{ pr: 1.02 }, {}], page: [{ hit: 1.15 }, {}], retour: [{ pq: 1.02 }, {}], limite: [{ pr: 1.01 }, {}]
  };
  // Miser sur le nouveau : la chambre y croit s'il vaut celui qui est parti
  const miser = (S, t) => { const x = Eng.ovr(S.P[t.r]) - Eng.ovr(S.P[t.i]); return x >= -1 ? .9 : x >= -5 ? .35 : -.4; };
  const frappes = S => Object.fromEntries(club(S).filter(p => p.p !== 'G').map(p => [p.i, (p.s?.[10] || 0) + (p.q?.[10] || 0)]));
  function parler(S, genre, geste = 'rien') {
    const mo = moment(S), special = !!mo && (mo.genre === genre || !!mo.choix?.some(c => c[0] === genre));
    if (!special && !MESSAGES.some(m => m[0] === genre)) return { ok: false, raison: 'Message inconnu.' };
    if (!special && !regulier(S)) return { ok: false, raison: attente(S) ? `Tu y es allé récemment. Attends encore ${attente(S)} jour${attente(S) > 1 ? 's' : ''}.` : 'Ce n’est pas le moment.' };
    if (special) geste = 'rien'; else if (!gestes(S).some(g => g[0] === geste)) return { ok: false, raison: 'Ce geste n’est pas possible en ce moment.' };
    const x = portrait(S), groupes = clans(S), veut = special ? null : demande(S), e = ouvrir(S), avant = x.moral, k = K().coach(S), mot = K().notes(k).mot, cap = S.P[S.capitaine], meneur = cap && !cap.inj ? V().leadership(cap) : 40, change = [], nom = p => p.l;
    let q = special ? (e.voix <= -1.5 && genre === 'limite' ? -.4 : genre === 'arrivee' ? miser(S, e.trans) : .9) : JUSTE[genre][x.jeu];
    if (genre === 'linge') q = Math.max(q, x.chicanes.length ? 1 : x.tristes.length >= 3 ? .8 : -1);
    if (genre === 'calme' && x.chicanes.length) q = Math.min(q, .4);
    // Ce qui porte ta voix : l'entraîneur, le capitaine, ta parole passée et la rareté de tes visites
    const boude = e.boude > S.d, porte = borne((1 + (mot - 13) * .03 + (meneur - 60) * .006 + (e.voix || 0) * .07 + (veut ? (veut.veut === 'viens' ? .12 : -.18) : 0)) * (special ? 1 : .88 ** e.n) * (boude ? .8 : 1), .45, 1.45);
    const ici = i => groupes.find(g => g.ids.includes(i)), jeune = p => p.age <= 23;
    // Le geste change ce que chacun retient
    const plus = (p, c) => geste === 'souper' ? (genre === 'fouet' ? 0 : 2.5) : geste === 'conge' ? (genre === 'fouet' ? -1 : 1.5) : geste === 'punitif' ? (genre === 'fouet' && q > .5 ? 1 : -2.5) - (c === 'sensible' || jeune(p) ? 1.5 : 0) : geste === 'promesse' ? 2.5 : 0;
    const lignes = club(S).map(p => {
      const c = V().caractere(p), t = TOUCHE[genre][c], g = ici(p.i);
      let d = q >= 0 ? (t < 0 ? t * (1.05 - .7 * q) : t * q * porte) : q * (HEURTE[genre]?.[c] || 4) * (2 - porte);
      d += (e.att?.[g?.k] || 0) * .8 + plus(p, c);
      if (g?.k === 'amis') d += genre === 'depart' ? 6 : genre === 'merci' ? 5 : genre === 'arrivee' ? -5 : genre === 'page' ? -6 : genre === 'linge' || genre === 'calme' ? 0 : -2.5;
      if (genre === 'retour' && p.i === mo.i) d += 7;
      if (genre === 'arrivee' && p.i === e.trans.r) d += 5;
      d = Math.round(borne(d + N(1.6), -12, 12));
      return { i: p.i, c, d };
    });
    // Une chicane mise sur la table se règle, ou s'envenime
    const ch = genre === 'linge' ? x.chicanes[0] : null;
    if (ch) {
      const [a, b] = ch.ids.map(i => S.P[i]), regle = R() < borne(.4 + (porte - .8) * .7 + (60 - ch.h) * .004 + (geste === 'souper' ? .12 : 0), .2, .9), r = S.liens[ch.k];
      r.h = regle ? 8 : Math.min(100, r.h + 15);
      for (const l of lignes) if (ch.ids.includes(l.i)) { l.d = Math.round(borne(regle ? Math.max(l.d, 4) + 3 : Math.min(l.d, -1) - 4, -12, 12)); l.dit = regle ? (l.i === a.i ? `S’est levé et a tendu la main à ${nom(b)}.` : 'A vidé son sac. Il avait l’air soulagé.') : (l.i === a.i ? `N’a pas voulu regarder ${nom(b)}.` : 'Est sorti en claquant la porte.'); }
      change.push([`${nom(a)} et ${nom(b)}`, regle ? 'Leur rivalité est réglée. Ils peuvent rejouer ensemble.' : 'Leur rivalité s’est envenimée. Mieux vaut les séparer.']);
    }
    // Changer de capitaine devant tout le monde
    if (geste === 'capitaine') {
      const neuf = releve(S), ecart = V().leadership(neuf) - V().leadership(cap);
      for (const l of lignes) { if (l.i === cap.i) { l.d = -9; l.dit = 'A décousu son C lui-même et l’a laissé sur la table.'; } else if (l.i === neuf.i) { l.d = Math.max(l.d, 5); l.dit = 'A pris le C sans dire un mot. Il sait ce que ça veut dire.'; } else l.d += ecart >= 6 ? 2 : -2; }
      const m = [cap.moral, neuf.moral]; V().nommer(S, 0, neuf.i); [cap.moral, neuf.moral] = m;
      change.push([`${nom(neuf)} porte le C`, ecart >= 6 ? 'Le groupe voyait déjà en lui son vrai meneur.' : `La chambre ne comprend pas trop ce que ${nom(cap)} a fait de mal.`]);
    }
    for (const l of lignes) { const p = S.P[l.i], m = V().moral(p); p.moral = borne(m + l.d); l.d = Math.round(p.moral - m); if (V().moral(p) >= 55) p.demande = false; }
    const apres = groupe(S), moy = lignes.reduce((s, l) => s + l.d, 0) / lignes.length;
    // Chaque clan garde son impression de toi
    const camps = groupes.map(g => { const d = lignes.filter(l => g.ids.includes(l.i)).reduce((s, l) => s + l.d, 0) / g.ids.length; (e.att ||= {})[g.k] = borne((e.att[g.k] || 0) * .5 + d / 6, -2, 2); return { k: g.k, d: Math.round(d) }; });
    const suite = clans(S); for (const c of camps) { const g = suite.find(z => z.k === c.k) || groupes.find(z => z.k === c.k); Object.assign(c, { nom: g.nom, mot: g.mot, ton: g.ton }); }
    if (geste !== 'capitaine' && cap && !cap.inj && q > 0) { if (meneur >= 70 && (lignes.find(l => l.i === cap.i)?.d ?? 0) > 0) change.push(['Ton capitaine', `${nom(cap)} a appuyé ton message. Sans lui, ça passait moins bien.`]); else if (meneur < 52) change.push(['Ton capitaine', `${nom(cap)} n’a pas su relayer ton message. Il a perdu de sa force.`]); }
    if (veut?.veut === 'reste') { cap.moral = borne(V().moral(cap) - 7); change.push([nom(cap), 'Il t’avait demandé de lui laisser la chambre. Il l’a pris comme un manque de confiance.']); }
    if (veut) delete e.cap;
    // Le prix du geste
    const equipe = club(S).filter(p => !p.inj), jambes = d => equipe.forEach(p => { p.c = borne(p.c + d); });
    if (geste === 'souper') { S.confiance = borne((S.confiance ?? 60) - 2); e.souper = S.d; change.push(['Souper d’équipe', 'Ils sont rentrés tard et de bonne humeur. Le proprio, lui, a reçu la facture.']); }
    if (geste === 'conge') { jambes(6); for (const u of Object.keys(S.chim || {})) S.chim[u] = Math.max(0, S.chim[u] - 1); change.push(['Journée de congé', 'Les jambes reviennent. Les trios, eux, ont manqué une pratique.']); }
    if (geste === 'punitif') { jambes(-8); change.push(['Entraînement punitif', 'Des lignes et des lignes, sans rondelle. Ils vont le sentir au prochain match.']); }
    if (geste === 'promesse') { e.promis = { d: S.d }; change.push(['Ta parole', `Tu as promis du changement. Il te reste ${PAROLE} jours pour conclure un échange.`]); }
    if (genre === 'limite') { e.serment = { d: S.d }; change.push(['Ta parole', 'Personne ne part d’ici la date limite. Si tu la tiens, ta voix prendra du poids.']); }
    // L'orgueil de l'entraîneur : à peine sorti, tu reviens encore
    const tot = !special && e.n && S.d - e.d < RAPPEL, fache = tot && R() < (k.patience <= 2 ? .75 : k.patience >= 4 ? .3 : .5);
    if (fache) change.push([k.nom, `${/^Elle/.test(k.mot) ? 'Elle' : 'Il'} trouve que tu joues dans ses plates-bandes. Son propre message portera moins pendant deux semaines.`]);
    if (genre === 'poste') { S.confiance = borne((S.confiance ?? 60) - 6); e.pari = { reste: 5, v: 0 }; change.push(['Le proprio', 'Il a entendu ta promesse et sa confiance baisse. Gagne trois de tes cinq prochains matchs et il te la rendra, avec intérêts.']); }
    // Quatre réactions : les plus fortes, et toujours au moins une voix discordante s'il y en a une
    const tri = [...lignes].filter(l => l.d).sort((a, b) => (!!b.dit - !!a.dit) || Math.abs(b.d) - Math.abs(a.d) || Eng.ovr(S.P[b.i]) - Eng.ovr(S.P[a.i])), sens = moy >= 0 ? 1 : -1, contre = tri.find(l => l.d * sens < 0 && Math.abs(l.d) >= 2 && !l.dit);
    const vus = tri.filter(l => l !== contre).slice(0, contre ? 3 : 4).concat(contre || []), pris = new Set();
    const reactions = vus.map(l => { const t = DITS[l.d > 0 ? 'haut' : 'bas'][l.c], libres = t.filter(s => !pris.has(s)), dit = l.dit || libres[Math.floor(R() * libres.length)] || t[0]; pris.add(dit); return { i: l.i, d: l.d, dit }; });
    const niveau = moy >= 2.2 ? 0 : moy >= -.5 ? 1 : 2, scene = SCENES[genre][niveau][Math.floor(R() * 2)];
    parole(e, q >= .8 ? .4 : q < 0 ? -.4 : 0);
    if (special) (e.vus ||= []).push(mo.cle); else { e.n++; e.d = S.d; e.dit = genre; }
    if (fache) e.boude = S.d + 14;
    // L'effet s'use ; ce qui restait de la visite d'avant s'ajoute
    const vieux = e.reste > 0 ? e.eff || {} : {}; e.reste = 5; e.eff = Object.fromEntries(lignes.filter(l => l.d || vieux[l.i]).map(l => [l.i, l.d + (vieux[l.i] || 0) * .5]));
    e.glace = { ...GLACE[genre][q > 0 && niveau < 2 ? 0 : 1] }; if (geste === 'punitif') e.glace.pr = (e.glace.pr || 1) * .97;
    e.avantG = { genre, coups: frappes(S) };
    if (niveau !== 1 && R() < .35) Presse().note(S, niveau ? 'Le DG est descendu dans la chambre, et l’ambiance était lourde à la sortie.' : 'Le DG est descendu dans la chambre. Les joueurs en sont ressortis gonflés à bloc.');
    return { ok: true, genre, geste, scene, avant, apres, reactions, change, camps, moyen: moy, juste: q };
  }

  /* ---------- Un échange : la chambre se souvient de ce que tu as dit ---------- */
  function echange(S, donnes, recus) {
    for (const p of [...donnes, ...recus]) if (p?.a) p.troc = 1;
    if (S.ph !== 'season') return;
    const e = ouvrir(S), partis = donnes.filter(p => p && p.t !== undefined && p.a), tous = d => club(S).forEach(p => { if (!partis.includes(p)) p.moral = borne(V().moral(p) + d); });
    for (const p of partis) {
      const amis = Eng.liens(S, p.i).filter(l => l.duo && !l.riv && (S.P[l.j]?.t === S.me)).map(l => l.j).filter(i => !partis.some(z => z.i === i));
      (e.partis ||= []).push({ i: p.i, d: S.d, amis }); if (e.partis.length > 6) e.partis.shift();
    }
    const gros = [...partis].sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0];
    if (gros && (Eng.ovr(gros) >= 76 || gros.i === S.capitaine || e.partis.at(-1).amis.length >= 2)) {
      const neuf = recus.filter(p => p?.a).sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0];
      e.trans = { i: gros.i, d: S.d, ...(neuf ? { r: neuf.i } : {}) };
    }
    if (e.promis && recus.length) { delete e.promis; parole(e, 1); tous(2); Presse().note(S, 'Le DG avait promis du changement à ses joueurs. Il a tenu parole.'); }
    if (e.serment && partis.length) { delete e.serment; parole(e, -2.2); tous(-6); Presse().note(S, `Le DG avait juré que personne ne partirait. ${gros.f} ${gros.l} fait ses valises, et la chambre est en colère.`); }
    // Tu venais de les féliciter : se débarrasser d'un gars aimé fait mal
    else if (gros && e.n && e.dit === 'fleurs' && S.d - e.d <= 10 && (e.trans?.d === S.d)) { parole(e, -.8); tous(-2); Presse().note(S, `Félicités il y a quelques jours, les joueurs voient partir ${gros.f} ${gros.l}. Ça passe mal.`); }
  }

  /* ---------- Après chaque match : l'effet s'use, le pari et les promesses se règlent ---------- */
  function apres(S, gagne, b) {
    const e = ouvrir(S), tous = d => club(S).forEach(p => { p.moral = borne(V().moral(p) + d); });
    if (e.reste > 0) {
      for (const [i, d] of Object.entries(e.eff || {})) { const p = S.P[i]; if (p && p.t === S.me) p.moral = borne(V().moral(p) - d * .13); }
      if (!--e.reste) delete e.eff;
    }
    if (e.pari) {
      e.pari.reste--; if (gagne) e.pari.v++;
      const gagnee = e.pari.v >= 3, perdue = e.pari.reste + e.pari.v < 3;
      if (gagnee || perdue) {
        S.confiance = borne((S.confiance ?? 60) + (gagnee ? 12 : -6)); parole(e, gagnee ? 1 : -.8); delete e.pari;
        Presse().note(S, gagnee ? 'Le DG avait mis son poste en jeu devant ses joueurs. Ils ont répondu, et le propriétaire l’a remarqué.' : 'Le DG avait mis son poste en jeu devant ses joueurs. Les victoires n’ont pas suivi, et le propriétaire s’impatiente.');
      }
    }
    if (e.promis && (S.d - e.promis.d > PAROLE || S.ph !== 'season' || !Tr().ouvert(S))) { delete e.promis; parole(e, -1.3); tous(-3); Presse().note(S, 'Le DG avait promis du changement à ses joueurs. Rien n’a bougé, et la chambre l’a remarqué.'); }
    if (e.serment && (S.ph !== 'season' || !Tr().ouvert(S))) { delete e.serment; parole(e, 1.2); tous(2); Presse().note(S, 'La date limite est passée et personne n’est parti. Le DG a tenu parole devant ses joueurs.'); }
    // Le match d'après : ce que la visite a changé sur la glace
    if (e.glace) {
      if (b && e.avantG) {
        const k = b.h === S.me ? 0 : 1, la = frappes(S), coups = Object.entries(e.avantG.coups).reduce((s, [i, n]) => s + Math.max(0, (la[i] ?? n) - n), 0), pun = (b.pn || []).filter(z => z[0] === k).length, tirs = (b.sog?.[k] || []).reduce((s, z) => s + z, 0);
        e.bilan = { d: S.d, genre: e.avantG.genre, gagne, coups, pun, tirs };
      }
      delete e.glace; delete e.avantG;
    }
    // Un blessé important revient au jeu
    const l = club(S), meilleurs = [...l].sort((a, z) => Eng.ovr(z) - Eng.ovr(a)).slice(0, 6);
    e.absents ||= {};
    for (const p of meilleurs) if (p.inj) e.absents[p.i] ??= S.d;
    for (const i of Object.keys(e.absents)) { const p = S.P[i]; if (p.t !== S.me) delete e.absents[i]; else if (!p.inj) { if (S.d < e.absents[i] || S.d - e.absents[i] >= 21) e.retour = { i: +i, d: S.d }; delete e.absents[i]; } }
    // Quand ça va mal, les langues se délient : deux coéquipiers peuvent se prendre aux cheveux
    const x = portrait(S);
    if (!x.gagne && x.suite >= 3 && !x.chicanes.length && R() < .08) {
      const t = l.filter(p => !p.inj && p.p !== 'G').map(p => [V().moral(p) + N(8), p]).sort((a, z) => a[0] - z[0]).map(z => z[1]), a = t[0], c = t.find(p => p !== a && !((S.liens?.[a.i < p.i ? `${a.i}-${p.i}` : `${p.i}-${a.i}`]?.f || 0) >= 40));
      if (a && c) { Eng.brouiller(S, a.i, c.i, 65 + Math.floor(R() * 20), 'chambre'); if (!(typeof Vie !== 'undefined' ? Vie : require('./vie.js')).accrochage(S, a, c, x.suite)) Presse().note(S, `Accrochage à l’entraînement entre ${a.f} ${a.l} et ${c.f} ${c.l}. Les défaites pèsent sur la chambre.`); }
    }
    leCapitaine(S, e, x, tous);
    (e.hist ||= []).push([S.d, groupe(S)]); if (e.hist.length > 9) e.hist.shift();
  }
  // Le capitaine te demande de descendre, ou de le laisser faire. L'ignorer a un prix ; lui faire confiance peut payer.
  function leCapitaine(S, e, x, tous) {
    const c = S.P[S.capitaine];
    if (e.cap) {
      if (e.cap.i !== S.capitaine || !c || c.t !== S.me) { delete e.cap; return; }
      if (S.d - e.cap.d <= 8) return;
      if (e.cap.veut === 'viens') { c.moral = borne(V().moral(c) - 5); tous(-1.5); parole(e, -.5); Presse().note(S, `${c.f} ${c.l} avait demandé au DG de descendre dans la chambre. Il attend encore.`); }
      else { const fort = V().leadership(c) >= 68; tous(fort ? 2.5 : -1); if (fort) c.moral = borne(V().moral(c) + 3); Presse().note(S, fort ? `${c.f} ${c.l} a pris la chambre en main. Le groupe s’en porte mieux.` : `${c.f} ${c.l} voulait régler ça sans le DG. Rien n’a vraiment changé.`); }
      delete e.cap; return;
    }
    if (!c || c.inj || c.t !== S.me || S.evt || !regulier(S) || V().leadership(c) < 50 || (e.dernCap !== undefined && S.d - e.dernCap < 28) || x.gagne) return;
    const mal = x.jeu === 'crise' || x.jeu === 'effort' || x.jeu === 'malchance' || x.chicanes.length;
    if (!mal || R() > .35) return;
    e.cap = { i: c.i, d: S.d, veut: x.jeu !== 'crise' && V().leadership(c) >= 62 && R() < .4 ? 'reste' : 'viens' }; e.dernCap = S.d;
  }
  // Ce que la visite a donné au match suivant, en une phrase vraie
  function lendemain(S) {
    const r = etat(S).bilan; if (!r || S.d - r.d > 7) return null;
    return `Au match suivant : ${r.gagne ? 'victoire' : 'défaite'}, ${r.coups} mise${r.coups > 1 ? 's' : ''} en échec, ${r.tirs} tirs, ${r.pun} punition${r.pun > 1 ? 's' : ''}.`;
  }
  const facher = (S, j) => { const e = ouvrir(S); e.boude = Math.max(e.boude || 0, S.d + j); };
  const boude = S => S.chambre?.yr === S.yr && S.chambre.boude > S.d;

  return { facher, MESSAGES, PAUSE, voix, clans, moment, gestes, demande, regulier, echange, lendemain, portrait, possible, attente, alerte, climat, conseil, parler, apres, boude, LECTURES, DITS, SCENES };
})();
if (typeof module !== 'undefined') module.exports = Chambre;
