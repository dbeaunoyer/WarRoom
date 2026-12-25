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
  const PAUSE = 21, RAPPEL = 45;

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
  const etat = S => S.chambre?.yr === S.yr ? S.chambre : { yr: S.yr, n: 0 };
  const attente = S => { const e = etat(S); return e.n ? Math.max(0, PAUSE - (S.d - e.d)) : 0; };
  const possible = S => (S.ph === 'season' || S.ph === 'playoffs') && derniers(S, 3).length >= 3 && !attente(S);
  // Le Bureau n'en parle que lorsque ça le mérite
  function alerte(S) {
    if (!possible(S)) return null;
    const x = portrait(S), n = x.suite;
    if (x.jeu === 'crise') return { titre: 'La chambre est à terre', texte: `Une seule victoire ou moins à tes sept derniers matchs. Le groupe attend un signe.`, urgent: 1 };
    if (!x.gagne && n >= 3) return { titre: 'La chambre est tendue', texte: `${n} défaites de suite.${x.chicanes.length ? ' Une chicane traîne entre deux joueurs.' : ''}`, urgent: 1 };
    if (x.chicanes.length && x.moral < 60) return { titre: 'Ça ne se parle plus', texte: 'Une chicane pèse sur la chambre et le moral baisse.', urgent: 0 };
    if (x.gagne && n >= 5 && n <= 6) return { titre: 'La chambre est en feu', texte: `${n} victoires de suite. Un bon mot ferait plaisir.`, urgent: 0 };
    return null;
  }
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
    poste: { crise: 1, effort: .55, malchance: .35, correct: -.6, chanceux: -.6, lancee: -.8 }
  };
  const TOUCHE = {
    fleurs: { competiteur: 3, sensible: 8, veteran: 4, jeune: 7, egal: 5 },
    fouet: { competiteur: 9, sensible: -8, veteran: 6, jeune: 2, egal: 6 },
    linge: { competiteur: 6, sensible: 3, veteran: 7, jeune: 4, egal: 5 },
    calme: { competiteur: 2, sensible: 6, veteran: 3, jeune: 5, egal: 3 },
    poste: { competiteur: 9, sensible: 6, veteran: 6, jeune: 7, egal: 6 }
  };
  const HEURTE = { fleurs: { competiteur: 6, sensible: 2, veteran: 6, jeune: 2, egal: 4 }, fouet: { competiteur: 4, sensible: 9, veteran: 7, jeune: 8, egal: 5 }, linge: { competiteur: 5, sensible: 8, veteran: 4, jeune: 6, egal: 4 }, calme: { competiteur: 5, sensible: 1, veteran: 3, jeune: 1, egal: 2 }, poste: { competiteur: 4, sensible: 6, veteran: 6, jeune: 5, egal: 4 } };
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
    poste: [['« Si ça ne tourne pas, c’est moi qui pars. » On aurait entendu une mouche voler. Puis ton capitaine se lève.', 'Tu mets ta tête sur le billot. Personne ne s’y attendait, et ça les touche.'], ['Tu mets ta tête sur le billot. Certains sont touchés, d’autres mal à l’aise.', 'Le geste impressionne. Reste à voir sur la glace.'], ['Tu parles de ton poste, et ils se demandent ce que tu leur caches.', 'Tu dramatises une situation qui ne l’était pas. Le malaise s’installe.']]
  };
  function parler(S, genre) {
    if (!MESSAGES.some(m => m[0] === genre)) return { ok: false, raison: 'Message inconnu.' };
    if (!possible(S)) return { ok: false, raison: attente(S) ? `Tu y es allé récemment. Attends encore ${attente(S)} jour${attente(S) > 1 ? 's' : ''}.` : 'Ce n’est pas le moment.' };
    const x = portrait(S), e = etat(S), avant = x.moral, k = K().coach(S), mot = K().notes(k).mot, cap = S.P[S.capitaine], meneur = cap && !cap.inj ? V().leadership(cap) : 40;
    let q = JUSTE[genre][x.jeu];
    if (genre === 'linge') q = Math.max(q, x.chicanes.length ? 1 : x.tristes.length >= 3 ? .8 : -1);
    if (genre === 'calme' && x.chicanes.length) q = Math.min(q, .4);
    // Ce qui porte ta voix : l'entraîneur, le capitaine, et la rareté de tes visites
    const boude = e.boude > S.d, porte = borne((1 + (mot - 13) * .03 + (meneur - 60) * .006) * .88 ** e.n * (boude ? .8 : 1), .5, 1.35);
    const lignes = club(S).map(p => {
      const c = V().caractere(p), t = TOUCHE[genre][c];
      let d = q >= 0 ? (t < 0 ? t * (1.05 - .7 * q) : t * q * porte) : q * HEURTE[genre][c] * (2 - porte);
      d = Math.round(borne(d + N(1.6), -12, 12));
      return { i: p.i, c, d };
    });
    // Une chicane mise sur la table se règle, ou s'envenime
    const change = [], ch = genre === 'linge' ? x.chicanes[0] : null, nom = p => p.l;
    if (ch) {
      const [a, b] = ch.ids.map(i => S.P[i]), regle = R() < borne(.4 + (porte - .8) * .7 + (60 - ch.h) * .004, .2, .85), r = S.liens[ch.k];
      r.h = regle ? 8 : Math.min(100, r.h + 15);
      for (const l of lignes) if (ch.ids.includes(l.i)) { l.d = Math.round(borne(regle ? Math.max(l.d, 4) + 3 : Math.min(l.d, -1) - 4, -12, 12)); l.dit = regle ? (l.i === a.i ? `S’est levé et a tendu la main à ${nom(b)}.` : 'A vidé son sac. Il avait l’air soulagé.') : (l.i === a.i ? `N’a pas voulu regarder ${nom(b)}.` : 'Est sorti en claquant la porte.'); }
      change.push([`${nom(a)} et ${nom(b)}`, regle ? 'Leur rivalité est réglée. Ils peuvent rejouer ensemble.' : 'Leur rivalité s’est envenimée. Mieux vaut les séparer.']);
    }
    for (const l of lignes) { const p = S.P[l.i], m = V().moral(p); p.moral = borne(m + l.d); l.d = Math.round(p.moral - m); if (V().moral(p) >= 55) p.demande = false; }
    const apres = groupe(S), moy = lignes.reduce((s, l) => s + l.d, 0) / lignes.length;
    // Le capitaine : dit seulement s'il a pesé dans un sens ou dans l'autre
    if (cap && !cap.inj && q > 0) { if (meneur >= 70) change.push(['Ton capitaine', `${nom(cap)} a appuyé ton message. Sans lui, ça passait moins bien.`]); else if (meneur < 52) change.push(['Ton capitaine', `${nom(cap)} n’a pas su relayer ton message. Il a perdu de sa force.`]); }
    // L'orgueil de l'entraîneur : à peine sorti, tu reviens encore
    const n = e.n + 1, tot = e.n && S.d - e.d < RAPPEL, fache = tot && R() < (k.patience <= 2 ? .75 : k.patience >= 4 ? .3 : .5);
    if (fache) change.push([k.nom, 'Il trouve que tu joues dans ses plates-bandes. Son propre message portera moins pendant deux semaines.'.replace('Il', /^Elle/.test(k.mot) ? 'Elle' : 'Il')]);
    if (genre === 'poste') { S.confiance = borne((S.confiance ?? 60) - 6); change.push(['Le proprio', 'Il a entendu ta promesse et sa confiance baisse. Gagne trois de tes cinq prochains matchs et il te la rendra, avec intérêts.']); }
    // Quatre réactions : les plus fortes, et toujours au moins une voix discordante s'il y en a une
    const tri = [...lignes].filter(l => l.d).sort((a, b) => (!!b.dit - !!a.dit) || Math.abs(b.d) - Math.abs(a.d) || Eng.ovr(S.P[b.i]) - Eng.ovr(S.P[a.i])), sens = moy >= 0 ? 1 : -1, contre = tri.find(l => l.d * sens < 0 && Math.abs(l.d) >= 2 && !l.dit);
    const vus = tri.filter(l => l !== contre).slice(0, contre ? 3 : 4).concat(contre || []), pris = new Set();
    const reactions = vus.map(l => { const t = DITS[l.d > 0 ? 'haut' : 'bas'][l.c], libres = t.filter(s => !pris.has(s)), dit = l.dit || libres[Math.floor(R() * libres.length)] || t[0]; pris.add(dit); return { i: l.i, d: l.d, dit }; });
    const niveau = moy >= 2.2 ? 0 : moy >= -.5 ? 1 : 2, scene = SCENES[genre][niveau][Math.floor(R() * 2)];
    S.chambre = { yr: S.yr, n, d: S.d, hist: e.hist || [], boude: fache ? S.d + 14 : e.boude, reste: 5, eff: Object.fromEntries(lignes.filter(l => l.d).map(l => [l.i, l.d])), pari: genre === 'poste' ? { reste: 5, v: 0 } : e.pari };
    if (niveau !== 1 && R() < .35) Presse().note(S, niveau ? 'Le DG est descendu dans la chambre, et l’ambiance était lourde à la sortie.' : 'Le DG est descendu dans la chambre. Les joueurs en sont ressortis gonflés à bloc.');
    return { ok: true, genre, scene, avant, apres, reactions, change, moyen: moy, juste: q };
  }

  /* ---------- Après chaque match : l'effet s'use, le pari se règle ---------- */
  function apres(S, gagne) {
    if (S.chambre?.yr !== S.yr) S.chambre = { yr: S.yr, n: 0, hist: [] };
    const e = S.chambre;
    if (e.reste > 0) {
      for (const [i, d] of Object.entries(e.eff || {})) { const p = S.P[i]; if (p && p.t === S.me) p.moral = borne(V().moral(p) - d * .13); }
      if (!--e.reste) delete e.eff;
    }
    if (e.pari) {
      e.pari.reste--; if (gagne) e.pari.v++;
      const gagnee = e.pari.v >= 3, perdue = e.pari.reste + e.pari.v < 3;
      if (gagnee || perdue) {
        S.confiance = borne((S.confiance ?? 60) + (gagnee ? 12 : -6)); delete e.pari;
        Presse().note(S, gagnee ? 'Le DG avait mis son poste en jeu devant ses joueurs. Ils ont répondu, et le propriétaire l’a remarqué.' : 'Le DG avait mis son poste en jeu devant ses joueurs. Les victoires n’ont pas suivi, et le propriétaire s’impatiente.');
      }
    }
    // Quand ça va mal, les langues se délient : deux coéquipiers peuvent se prendre aux cheveux
    const x = portrait(S);
    if (!x.gagne && x.suite >= 3 && !x.chicanes.length && R() < .08) {
      const l = club(S).filter(p => !p.inj && p.p !== 'G').map(p => [V().moral(p) + N(8), p]).sort((a, b) => a[0] - b[0]).map(x => x[1]), a = l[0], b = l.find(p => p !== a && !((S.liens?.[a.i < p.i ? `${a.i}-${p.i}` : `${p.i}-${a.i}`]?.f || 0) >= 40));
      if (a && b) { Eng.brouiller(S, a.i, b.i, 65 + Math.floor(R() * 20)); Presse().note(S, `Accrochage à l’entraînement entre ${a.f} ${a.l} et ${b.f} ${b.l}. Les défaites pèsent sur la chambre.`); }
    }
    (e.hist ||= []).push([S.d, groupe(S)]); if (e.hist.length > 9) e.hist.shift();
  }
  const boude = S => S.chambre?.yr === S.yr && S.chambre.boude > S.d;

  return { MESSAGES, PAUSE, portrait, possible, attente, alerte, climat, conseil, parler, apres, boude, LECTURES, DITS, SCENES };
})();
if (typeof module !== 'undefined') module.exports = Chambre;
