/* Le vestiaire : moral, chimie, promesses, conférences de presse et attentes du propriétaire. Aucun accès à la page. */
const Vestiaire = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const Presse = typeof News !== 'undefined' ? News : require('./news.js');
  // Intensité de chaque marché : elle grossit la pression médiatique et les réactions
  const MARCHES = (typeof E !== 'undefined' ? E : require('./engine.js')).TEAMS.map(t => ({ f: t.mf, nom: t.mf >= 1.3 ? 'Intense' : t.mf >= 1 ? 'Moyen' : 'Modeste' }));
  const R = Math.random, ri = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = a => a[Math.floor(R() * a.length)];
  const borne = x => Math.max(0, Math.min(100, x));
  const moral = p => p.moral ?? 70;
  const humeur = m => m >= 85 ? 'Emballé' : m >= 70 ? 'Satisfait' : m >= 55 ? 'Correct' : m >= 40 ? 'Contrarié' : 'Mécontent';
  const nom = p => `${p.f} ${p.l}`;

  // k : le défi, tel qu'on le choisit au départ (a, viser la coupe ; s, faire les séries ; r, reconstruire)
  function viser(rang) {
    if (rang <= 8) return { k: 'a', rang: 8, texte: 'Finir parmi les huit premiers' };
    if (rang <= 21) return { k: 's', rang: 16, texte: 'Faire les séries' };
    return { k: 'r', rang: 27, texte: 'Ne pas finir dans les cinq derniers' };
  }
  /* La patience du propriétaire dépend de l'équipe reçue : un club faible au départ se reconstruit.
     Retourne le nombre de saisons pendant lesquelles il ne te congédiera pas. */
  const delai = r => r > 24 ? 3 : r > 16 ? 2 : 0, patience = S => delai(S.depart?.rang || 0);
  const Vi = () => typeof Vision !== 'undefined' ? Vision : require('./vision.js');
  const enReconstruction = S => !!S.depart && S.yr - S.depart.yr < patience(S) || Vi().patient(S);
  // Ce que le propriétaire attend cette année : le rang prévu, ou moins quand il a accepté de rebâtir
  const cible = S => viser(Vi().patient(S) ? 27 : (S.pred || []).indexOf(S.me) + 1 || 18);
  const objectif = S => { const { rang, texte } = cible(S); return { rang, texte }; };
  function assurer(S) {
    Vi().assurer(S);
    if (!S.depart || S.depart.t !== S.me) S.depart = { t: S.me, yr: S.yr, rang: (S.pred || []).indexOf(S.me) + 1 || 18 };
    if (S.objAn !== S.yr) { S.objAn = S.yr; S.obj = objectif(S); S.confiance = Math.max(45, Math.min(75, S.confiance ?? 60)); S.bilanFait = false; S.chim = {}; S.promesses = []; S.conf = null; }
    const eff = Eng.roster(S, S.me);
    if (!eff.some(p => p.i === S.capitaine)) S.capitaine = eff.filter(p => p.p !== 'G').sort((a, b) => leadership(b) - leadership(a))[0]?.i;
    nommerAdjoints(S);
    return S;
  }

  /* ---------- Chimie ---------- */
  const unites = S => { const L = S.teams[S.me].L; return [...L.F, ...L.D]; };
  const cle = u => [...u].sort((a, b) => a - b).join('-');
  // La chimie se bâtit à deux : chaque paire de coéquipiers garde ses matchs ensemble, même si le troisième change
  const RODE = 20, paires = u => u.flatMap((a, x) => u.slice(x + 1).map(b => [a, b]));
  function rodage(S) {
    const c = S.chim ||= {};
    // Les anciennes parties comptaient par trio complet : chaque paire du trio reçoit ces matchs
    for (const k of Object.keys(c)) { const u = k.split('-'); if (u.length > 2) { for (const p of paires(u)) c[cle(p)] = Math.min(RODE, Math.max(c[cle(p)] || 0, c[k])); delete c[k]; } }
    return c;
  }
  function roder(S, n, ok = () => true) { const c = rodage(S); for (const u of unites(S)) for (const p of paires(u)) if (p.every(ok)) c[cle(p)] = Math.min(RODE, (c[cle(p)] || 0) + n); }
  // Ce que l'unité a joué ensemble, sur 20 : ses paires, et la plus rodée compte davantage (deux gars qui se connaissent portent le troisième)
  const poids = l => l.length ? l.reduce((s, n) => s + n, 0) / l.length * 2 / 3 + Math.max(...l) / 3 : 0;
  const ensemble = (S, u) => { const c = rodage(S); return poids(paires(u).map(p => Math.min(RODE, c[cle(p)] || 0))); };
  const moralDe = (S, u) => u.reduce((s, i) => s + moral(S.P[i]), 0) / u.length;
  // De 0 à 100 : les matchs joués ensemble, le moral du groupe et l'ambiance du club
  const chimie = (S, u, matchs = ensemble(S, u)) => Math.round(borne(matchs * 3.5 + (moralDe(S, u) - 70) + 20 + 2 * Eng.ambiance(S, S.P[u[0]]?.t)));
  // L'effet sur les habiletés : 40 ne change rien
  const effetChimie = v => (v - 40) * .0004;
  const motChimie = v => v >= 75 ? 'excellente' : v >= 55 ? 'bonne' : v >= 40 ? 'moyenne' : 'faible';
  // D'où vient la chimie, en points de pourcentage, et ce qui arrive si quelqu'un sort
  function detailChimie(S, u) {
    const v = chimie(S, u), matchs = ensemble(S, u), m = moralDe(S, u), a = 2 * Eng.ambiance(S, S.P[u[0]]?.t), c = rodage(S);
    return { v, mot: motChimie(v), effet: effetChimie(v) * 100, matchs, moral: m, parts: { depart: -.8, matchs: matchs * .14, moral: (m - 70) * .04, ambiance: a * .04 },
      sortie: u.map(i => { const reste = u.filter(x => x !== i), g = reste.length > 1 ? Math.min(RODE, c[cle(reste)] || 0) : 0; return { i, reste, matchs: g, mot: motChimie(chimie(S, u, reste.length > 1 ? poids([g, 0, 0]) : 0)) }; }), plein: motChimie(chimie(S, u, RODE)) };
  }
  /* ---------- Les jours sans match : pratiques et congés, réglés d'avance au calendrier ---------- */
  // c : forme, chim : matchs de rodage des trios, prep : unités spéciales ou système, risque : blessure par joueur
  const SEANCES = {
    repos: { n: 'Congé', effet: 'La forme remonte, le moral aussi.', c: 3, moral: .4 },
    leger: { n: 'Patinage léger', effet: 'Garde les jambes et un peu de cohésion.', c: 1, chim: .4, risque: .0002 },
    trios: { n: 'Chimie des trios', effet: 'Les trios et les paires apprennent à jouer ensemble : leur chimie monte.', c: -2, chim: 1.5, risque: .0008 },
    speciales: { n: 'Unités spéciales', effet: 'Avantage et désavantage numérique plus efficaces.', c: -2, prep: 'spe', risque: .0008 },
    systeme: { n: 'Système défensif', effet: 'L’adversaire obtient moins de bonnes chances.', c: -2, prep: 'sys', risque: .0008 },
    intense: { n: 'Intense', effet: 'Les jeunes progressent. Fatigue, grogne et risque de blessure.', c: -6, moral: -.8, risque: .003, jeunes: .02 },
  };
  // Les plans de saison : ce qu'on fait le 1er, 2e… jour de chaque pause
  const PLANS = {
    mixte: { n: 'Chimie des trios, puis congé', jour: (rang) => (rang ? 'repos' : 'trios') },
    equilibre: { n: 'Équilibré (chimie, unités, système)', jour: (rang, d) => (rang ? 'repos' : ['trios', 'speciales', 'systeme'][d % 3]) },
    leger: { n: 'Saison au ménagement', jour: rang => (rang ? 'repos' : 'leger') },
    repos: { n: 'Toujours en congé', jour: () => 'repos' },
  };
  function plan(S) {
    if (!S.prat || S.prat.an !== S.yr) S.prat = { an: S.yr, def: PLANS[S.prat?.def] ? S.prat.def : 'mixte', j: {} };
    const p = S.prat;
    // auj : la prochaine journée pas encore vécue ; dern : le jour du dernier match
    if (p.auj === undefined) { p.auj = S.d; p.dern = S.d - 1; }
    return p;
  }
  const typeJour = (S, d, rang) => { const p = plan(S), x = p.j[d]; return SEANCES[x] ? x : PLANS[p.def].jour(rang, d); };
  const preparation = (t, k) => t.prep?.[k] || 0;
  // Une journée sans match
  function vivre(S, d) {
    const p9 = plan(S), x = SEANCES[typeJour(S, d, d - p9.dern - 1)], club = S.teams[S.me];
    for (const p of Eng.roster(S, S.me)) {
      if (p.inj) continue;
      p.c = borne(p.c + x.c);
      if (x.moral) p.moral = borne(moral(p) + x.moral);
      if (x.jeunes && p.age <= 23 && (p.pot || 0) > Eng.ovr(p) && R() < x.jeunes * (Eng.mentor(S, p) ? 1.6 : 1)) { const k = ri(0, p.a.length - 1); if (p.a[k] < 20) p.a[k]++; }
      if (x.risque && R() < x.risque) {
        p.inj = ri(3, 12); p.iw = 'Blessure à l’entraînement';
        const texte = `${nom(p)} s’est blessé à l’entraînement.`;
        (p.hb ||= []).unshift({ yr: S.yr, d, iw: p.iw, j: p.inj }); p.hb.length = Math.min(p.hb.length, 8);
        Presse.note(S, texte); Eng.majeur(S, 'Blessure', p.i, texte, { w: p.iw, d: p.inj });
      }
    }
    if (x.chim) roder(S, x.chim, i => !S.P[i].inj);
    if (x.prep) { club.prep ||= {}; club.prep[x.prep] = Math.min(1, preparation(club, x.prep) + .4); }
    p9.auj = d + 1;
    (typeof Personnel !== 'undefined' ? Personnel : require('./personnel.js')).reponses(S); // une offre au personnel : la réponse vient le lendemain, match ou pas
    (typeof Trade !== 'undefined' ? Trade : require('./trade.js')).agents(S);
    // Un blessé à l'entraînement est remplacé le jour même
    const Ge = typeof Gestion !== 'undefined' ? Gestion : require('./gestion.js'), fait = Ge.adjoint(S);
    if (fait && !fait.rien) (typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js')).adjoint(S, fait);
  }
  // Toutes les journées libres avant le prochain match
  function pauses(S) { for (let d = plan(S).auj; d < S.d; d++) vivre(S, d); }
  // Après le match du jour d0 : la préparation s'estompe et le calendrier avance
  function apresMatch(S, d0) {
    const p = plan(S), t = S.teams[S.me];
    p.dern = d0; p.auj = Math.min(d0 + 1, S.d);
    for (const k in t.prep || {}) t.prep[k] = +(t.prep[k] * .75).toFixed(3);
  }
  function appliquer(S) {
    for (const p of S.P) if (p.chim) p.chim = 0;
    for (const u of unites(S)) for (const i of u) S.P[i].chim = effetChimie(chimie(S, u));
  }
  const equipe = S => { const r = Eng.roster(S, S.me); return Math.round(r.reduce((s, p) => s + moral(p), 0) / r.length); };

  // Les joueurs qui s'attendent à un grand rôle : six meilleurs attaquants, quatre meilleurs défenseurs
  function attentes(S) {
    const r = Eng.roster(S, S.me), top = (c, n) => r.filter(p => Eng.cat(p) === c).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)).slice(0, n).map(p => p.i);
    return new Set([...top('F', 6), ...top('D', 4)]);
  }
  const grandRole = S => new Set([...S.teams[S.me].L.F.slice(0, 2).flat(), ...S.teams[S.me].L.D.slice(0, 2).flat()]);

  const roles = S => { const L = S.teams[S.me].L; return { habilles: new Set([...L.F.flat(), ...L.D.flat(), ...L.G]), veut: attentes(S), role: grandRole(S) }; };

  /* ---------- Rencontres ---------- */
  const peutRencontrer = (S, p) => p.t === S.me && (p.vuDG === undefined || S.d - p.vuDG >= 10 || S.d < p.vuDG);
  // Le caractère découle des attributs et de l'âge ; il décide de ce qui porte
  const caractere = p => { const c = Eng.nerf(p); return c >= 13 ? 'competiteur' : c <= 9 ? 'sensible' : p.age <= 22 && Eng.matchsVie(p) < 90 ? 'jeune' : p.age >= 32 ? 'veteran' : 'egal'; };
  const PORTRAITS = {
    competiteur: 'Compétiteur orgueilleux : il carbure aux défis, les fleurs le touchent peu.',
    sensible: 'Sensible : il a besoin de se sentir appuyé et se braque sous la pression.',
    veteran: 'Vétéran posé : il aime qu’on lui fasse confiance comme meneur.',
    jeune: 'Jeune et impressionnable : un bon mot compte beaucoup.',
    egal: 'D’humeur égale : il prend les choses comme elles viennent.',
  };
  // Ce qu'il a vécu en dernier, en une phrase de plus
  const MARQUE = {
    echange: 'Son échange l’a secoué : il se protège plus qu’avant.',
    blessure: 'Sa longue blessure l’a rendu plus fragile, et pas seulement du corps.',
    coupe: 'Gagner la coupe lui a donné une assurance qu’il n’avait pas.',
    honneur: 'Recevoir la Coupe en premier lui a donné de l’assurance.',
    tenue: 'On a tenu parole avec lui : il s’en souvient.',
    brisee: 'On a brisé une promesse avec lui : il croit moins vite ce qu’on lui dit.',
  };
  const portrait = p => `${PORTRAITS[caractere(p)]}${p.vecu?.length ? ` ${MARQUE[p.vecu.at(-1)[0]]}` : ''}`;
  const EFFETS = {
    ecoute: { competiteur: 4, sensible: 11, veteran: 9, jeune: 7, egal: 7 },
    confiance: { competiteur: 3, sensible: 13, veteran: 4, jeune: 11, egal: 6 },
    felicite: { competiteur: 1, sensible: 8, veteran: 3, jeune: 9, egal: 5 },
    defi: { competiteur: 11, sensible: -10, veteran: 2, jeune: -4, egal: 3 },
    meneur: { competiteur: 4, sensible: -4, veteran: 9, jeune: -5, egal: 3 },
  };
  const LIBELLES = { ecoute: 'Écouter ce qui ne va pas', confiance: 'Lui redire ta confiance', felicite: 'Le féliciter', defi: 'Le mettre au défi', meneur: 'Lui demander d’épauler les autres', promesse: 'Lui promettre un grand rôle' };
  // Les approches offertes dépendent de son moral
  function approches(p) {
    const m = moral(p), l = m < 45 ? ['ecoute', 'confiance', 'promesse'] : m < 80 ? ['felicite', 'defi', 'promesse'] : ['felicite', 'meneur', 'defi'];
    return l.filter(g => g !== 'promesse' || p.p !== 'G').map(g => [g, LIBELLES[g]]);
  }
  function rencontrer(S, i, genre) {
    const p = S.P[i];
    if (!peutRencontrer(S, p)) return { ok: false, raison: 'Tu l’as rencontré récemment. Laisse-lui du temps.' };
    let d, mot;
    if (genre === 'promesse') {
      if (p.p === 'G' || S.promesses.some(x => x.i === i)) return { ok: false, raison: 'Pas de promesse possible pour ce joueur en ce moment.' };
      S.promesses.push({ i, reste: 8, tenus: 0 }); d = 12; mot = '« Parfait. Je vais te le prouver sur la glace. »';
    } else {
      d = EFFETS[genre]?.[caractere(p)];
      if (d === undefined) return { ok: false, raison: 'Approche inconnue.' };
      if (genre === 'felicite' && !(p.fo > 0)) d -= 4; // des fleurs sans les résultats sonnent faux
      mot = d >= 7 ? '« Merci. J’avais besoin de l’entendre. »' : d > 0 ? '« Correct. On continue. »' : d === 0 ? 'Il hausse les épaules.' : '« J’en fais déjà assez. » La rencontre tourne court.';
      // Un meneur qui accepte le mandat tire le groupe avec lui
      if (genre === 'meneur' && d > 0) Eng.roster(S, S.me).forEach(x => { if (x !== p) x.moral = borne(moral(x) + 1); });
    }
    p.vuDG = S.d; p.moral = borne(moral(p) + d);
    return { ok: true, mot, effet: d };
  }

  // Ce que l'adjoint fait quand le vestiaire lui est confié : il parle à celui qui file le plus mal, sans rien promettre
  function epauler(S) {
    const p = Eng.roster(S, S.me).filter(p => (moral(p) < 45 || p.demande) && peutRencontrer(S, p)).sort((a, b) => moral(a) - moral(b))[0]; if (!p) return false;
    const c = caractere(p), g = ['ecoute', 'confiance'].sort((a, b) => EFFETS[b][c] - EFFETS[a][c])[0]; return rencontrer(S, p.i, g).ok;
  }

  /* ---------- Le texto : retenir un joueur qui veut partir ---------- */
  // La vraie raison du malaise sort de sa situation, pas du hasard
  function raison(S, p) {
    const role = grandRole(S);
    if (!role.has(p.i) && attentes(S).has(p.i)) return 'role';
    if (Eng.table(S).findIndex(x => x.t === S.me) >= S.teams.length / 2) return 'gagner';
    if (p.k?.an <= 1 && !p.k.prol) return 'contrat';
    return 'confiance';
  }
  const OUVERTURES = {
    ecoute: { dit: 'Qu’est-ce qui se passe ? Je t’écoute.', pts: { competiteur: 2, sensible: 4, veteran: 3, jeune: 3, egal: 3 } },
    besoin: { dit: 'On a besoin de toi ici. Je ne veux pas te perdre.', pts: { competiteur: 1, sensible: 3, veteran: 1, jeune: 3, egal: 2 } },
    ferme: { dit: 'Tu as un contrat. J’attends que tu l’honores.', pts: { competiteur: 1, sensible: -5, veteran: -2, jeune: -3, egal: -1 } },
  };
  const REPONSES = {
    role: 'Je te donne une place dans les deux premiers trios.',
    gagner: 'Je vais renforcer l’équipe. Donne-moi 20 matchs.',
    contrat: 'On règle ta prolongation dans les prochaines semaines.',
    confiance: 'Tu fais partie du noyau. Je vais m’occuper de toi.',
    franc: 'Je ne te promettrai rien que je ne peux pas tenir.',
  };
  // Chacun parle à sa façon : les mêmes faits, pas le même ton
  const VOIX = {
    competiteur: { debut: 'Je vais pas tourner autour du pot. Ça marche plus pour moi ici.', fin: 'Moi, je joue pas pour participer.' },
    sensible: { debut: 'Salut… J’ai hésité avant de t’écrire. Je suis pas bien ici depuis un bout.', fin: 'Ça me trotte dans la tête jusque chez nous.' },
    veteran: { debut: 'On se connaît assez pour se parler franchement. Je pense que je suis rendu ailleurs.', fin: 'Il m’en reste pas cent, des saisons.' },
    jeune: { debut: 'Allô. Je sais pas trop comment dire ça, mais je suis pas heureux ici.', fin: 'Je veux juste avoir ma chance.' },
    egal: { debut: 'T’as deux minutes ? Faut que je sois honnête : je suis plus heureux ici.', fin: 'C’est rien contre toi.' },
  };
  const argent = k => `${(k / 1000).toLocaleString('fr-CA', { maximumFractionDigits: 3 })} M$`;
  const trio = (S, p) => { const L = S.teams[S.me].L, u = p.p === 'D' ? L.D : L.F, n = u.findIndex(x => x.includes(p.i)); return n < 0 ? null : `${n + 1}${n ? 'e' : p.p === 'D' ? 're' : 'er'} ${p.p === 'D' ? 'paire' : 'trio'}`; };
  // Celui qui occupe la place qu'il voudrait
  const rival = (S, p) => [...grandRole(S)].map(i => S.P[i]).filter(x => x.i !== p.i && (x.p === 'D') === (p.p === 'D') && Eng.ovr(x) <= Eng.ovr(p)).sort((a, b) => Eng.ovr(a) - Eng.ovr(b))[0];
  const fiche = S => { const l = Eng.table(S), k = l.findIndex(x => x.t === S.me), x = l[k]; return { texte: `${x.w}-${x.l}-${x.o}`, rang: k + 1, cave: k >= S.teams.length * .75 }; };
  function aveu(S, p, cause) {
    const t = trio(S, p), pj = p.s?.[0] || 0, stats = p.p !== 'G' && pj ? `${Eng.pts(p.s)} point${Eng.pts(p.s) > 1 ? 's' : ''} en ${pj} match${pj > 1 ? 's' : ''}` : '', f = fiche(S);
    if (cause === 'role') { const r = rival(S, p); return `${t ? `Tu me fais jouer sur le ${t}.` : 'Je suis même pas en uniforme.'}${r ? ` ${r.l} joue avant moi, pis je pense pas qu’il le mérite plus.` : ' Je vaux plus que ça.'}`; }
    if (cause === 'gagner') return f.texte === '0-0-0' ? 'Je regarde l’équipe sur papier et je vois pas comment on gagne avec ça.' : `On est ${f.texte}, ${f.rang === 1 ? '1ers' : f.rang + 'es'} au classement. Je vois pas où on s’en va.`;
    if (cause === 'contrat') return `Je suis à ${argent(p.k.sal)}, mon contrat finit cette année, pis personne m’en a glissé un mot.${stats ? ` J’ai ${stats}, me semble que ça vaut une conversation.` : ''}`;
    return stats ? `J’ai ${stats}, pis j’ai l’impression que ça change rien. Personne me dit où je m’en vais.` : 'J’ai l’impression d’être un numéro. Personne me dit où je m’en vais.';
  }
  function doute(S, p, choix) {
    if (p.trahi !== undefined) return 'Tu m’avais déjà promis quelque chose. Ça n’a pas été tenu. Pourquoi je te croirais cette fois-ci ?';
    if (choix === 'franc') return 'J’apprécie que tu me contes pas d’histoires. Mais concrètement, qu’est-ce qui change pour moi ?';
    if (choix === 'role') { const r = rival(S, p); return r ? `Pis ${r.l}, tu vas lui dire quoi ? Je veux pas d’une place qui dure deux matchs.` : 'Pour combien de temps ? Au premier mauvais match, je retombe en bas ?'; }
    if (choix === 'gagner') return fiche(S).cave ? `On est ${fiche(S).rang}es. Tu vas virer ça de bord en 20 matchs, toi ?` : 'Renforcer comment ? Des belles paroles, j’en ai entendu.';
    if (choix === 'contrat') return 'Une prolongation au rabais, ça réglera rien. T’es sérieux sur le montant aussi ?';
    return 'Ça veut dire quoi, faire partie du noyau ? Sur la glace, je veux dire.';
  }
  const SUITES = {
    preuve: 'Voici mon plan, avec des dates. Tu pourras me le remettre sous le nez.',
    parole: 'Tu as ma parole. Regarde-moi aller.',
    recul: 'Tu as raison de douter. Je ne te promets rien, mais je voulais que tu l’entendes de moi.',
  };
  /* ---------- Parler franchement à un joueur : l'échange, sa place ---------- */
  const DIT = {
    echange: 'Je veux que tu l’apprennes de moi : je regarde pour t’échanger.',
    reste: 'Tu ne bouges pas. Je compte sur toi.',
    avis: 'Comment tu te sens ici ? Dis-moi les vraies affaires.',
  };
  const REACTION = {
    echange: { competiteur: ['Correct. Envoie-moi dans une équipe qui gagne.', -8], sensible: ['Ah… Je m’attendais pas à ça. Je me sentais chez nous ici.', -15], veteran: ['Merci de me le dire en face. C’est rare.', -5], jeune: ['J’ai-tu fait quelque chose de pas correct ?', -14], egal: ['C’est la business. Tiens-moi au courant.', -7] },
    reste: { competiteur: ['Bon. Asteure, bâtis-moi une équipe.', 4], sensible: ['Ça me fait du bien d’entendre ça. Vraiment.', 8], veteran: ['Apprécié. Ma famille va être soulagée.', 6], jeune: ['Vraiment ? Merci ! Je vais te le remettre.', 8], egal: ['Parfait. On continue.', 4] },
  };
  const peutDiscuter = (S, p) => p.t === S.me && !(p.parle?.yr === S.yr && S.d - p.parle.d < 7);
  function discuter(S, i, sujet) {
    const p = S.P[i];
    if (p.t !== S.me || !DIT[sujet]) return { ok: false, raison: 'Ce joueur n’est pas à toi.' };
    if (!peutDiscuter(S, p)) return { ok: false, raison: 'Vous venez de vous parler. Laisse-lui quelques jours.' };
    const c = caractere(p);
    let reponse, d, note = '';
    if (sujet === 'avis') {
      const m = moral(p);
      [reponse, d] = p.demande ? ['Tu le sais : je veux partir.', 0] : m >= 70 ? ['Je suis bien. Le groupe est bon, pis j’ai ma place.', 2] : m >= 45 ? ['Ça pourrait aller mieux. J’aimerais sentir que j’ai un rôle.', 2] : ['Pas fort. Si ça continue, je vais devoir penser à moi.', 1];
    } else if (sujet === 'echange' && p.demande) { [reponse, d] = ['Tant mieux. C’est ce que je demandais.', 3]; }
    else {
      [reponse, d] = REACTION[sujet][c];
      if (sujet === 'echange') {
        p.blocAn = S.yr;
        if (p.assure === S.yr) { d -= 10; p.trahi = S.yr; Eng.parole(S, p, false); reponse = 'Tu m’avais dit que je bougeais pas. ' + reponse; delete p.assure; }
        if (moral(p) + d < 40) { p.demande = true; note = 'Il demande à partir.'; }
      } else { if (p.assure === S.yr) d = 0; p.assure = S.yr; note = 'Il va s’en souvenir si tu l’annonces disponible.'; }
    }
    p.moral = borne(moral(p) + d); p.parle = { yr: S.yr, d: S.d };
    return { ok: true, dit: DIT[sujet], reponse, effet: d, note };
  }
  /* ---------- La conversation : son vrai problème, ta réponse, l'effet et le suivi ---------- */
  const GAGES = { role: 8, gagner: 20, contrat: 15 }, DELAI = 10;
  const attenteDG = (S, p) => peutRencontrer(S, p) ? 0 : DELAI - (S.d - p.vuDG);
  const promesse = (S, p) => { const x = S.promesses.find(x => x.i === p.i); if (!x) return null; const type = x.type || 'role', total = GAGES[type]; return { type, total, reste: x.reste, joues: Math.max(0, total - x.reste), tenus: x.tenus, but: { role: 6, gagner: 10, contrat: 1 }[type] }; };
  const Rep = () => typeof Repliques !== 'undefined' ? Repliques : require('./repliques.js');
  // Les vrais faits dont ses phrases se servent
  function faits(S, p, titre) {
    const f = fiche(S), pj = p.s?.[0] || 0, L = S.teams[S.me].L, def = p.p === 'D', u = p.p === 'G' ? null : (def ? L.D : L.F).find(x => x.includes(p.i)), t = u ? trio(S, p) : null, r = p.p === 'G' ? null : rival(S, p);
    const joues = S.ph === 'season' ? S.res.slice(0, S.r).map(j => j.find(z => z.h === S.me || z.a === S.me)).filter(Boolean).slice(-5) : [], n = Eng.pts(p.s || []) || 0;
    const e = p.echos?.[0], jour = e ? new Date(Date.UTC(2025 + e.yr, 9, 2 + e.d)).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', timeZone: 'UTC' }).replace(/^1 /, '1er ') : '';
    return { t, unite: t ? `${def ? 'la' : 'le'} ${t}` : '', def, gardien: p.p === 'G', pj, age: p.age, min: p.p !== 'G' && pj ? Math.round(p.s[14] / pj / 60) : 0, stats: p.p !== 'G' && pj >= 5 && n ? `${n} point${n > 1 ? 's' : ''} en ${pj} matchs` : '',
      bon: pj >= 5 && n / pj >= (def ? .35 : .5), rival: r?.l, ami: u?.filter(i => i !== p.i).map(i => S.P[i]?.l).filter(Boolean)[0], rang: f.rang, fiche: f.texte, sal: p.k ? argent(p.k.sal) : '', gage: promesse(S, p), n5: joues.length, v5: joues.filter(z => z.s[z.h === S.me ? 0 : 1] > z.s[z.h === S.me ? 1 : 0]).length,
      echo: e, jour, redite: !!e && e.yr === S.yr && e.s === titre && S.d - e.d < 60 };
  }
  // Son problème du moment, avec ses mots à lui
  function sujet(S, p) { const s = souci(S, p), x = faits(S, p, s.cle === 'bien' || s.cle === 'promesse' || s.cle === 'depart' ? null : s.titre), l = Rep().sien(S, p, x, s.cle, caractere(p)); return { ...s, dit: l.texte, ligne: l, x }; }
  function souci(S, p) {
    const m = moral(p), pj = p.s?.[0] || 0, t = trio(S, p), minutes = p.p !== 'G' && pj ? `${Math.round(p.s[14] / pj / 60)} min par match` : '', f = fiche(S), infos = (...l) => l.filter(Boolean).join(' · '), saison = S.ph === 'season';
    if (p.demande) return { cle: 'depart', titre: 'Il veut partir', detail: infos(t, minutes) };
    if (promesse(S, p)) return { cle: 'promesse', ton: 1, titre: 'Il attend que tu tiennes parole', detail: 'Ta promesse court toujours' };
    if (p.p !== 'G' && saison && Eng.dispo(S, p) && attentes(S).has(p.i) && !grandRole(S).has(p.i)) return { cle: 'role', titre: 'Il veut plus de temps de glace', detail: infos(t || 'Pas en uniforme', minutes) };
    if (saison && m < 62 && f.rang > S.teams.length / 2 && pj >= 5) return { cle: 'gagner', titre: 'Il est tanné de perdre', detail: `${f.texte} · ${f.rang}e au classement` };
    if (saison && p.k?.an === 1 && !p.k.prol && S.r >= 20) return { cle: 'contrat', titre: 'Son contrat le préoccupe', detail: `${argent(p.k.sal)} · il finit cette année` };
    if (pj >= 8 && p.fo < -.9) return { cle: 'panne', titre: 'Il se cherche sur la glace', detail: infos(p.p !== 'G' ? `${Eng.pts(p.s)} point${Eng.pts(p.s) > 1 ? 's' : ''} en ${pj} matchs` : '', minutes) };
    if (m < 60) return { cle: 'confiance', titre: 'Il se sent oublié', detail: infos(t, minutes) };
    return { cle: 'bien', ton: 1, titre: 'Rien à signaler', detail: infos(t, minutes) };
  }
  // Une réponse franche ne promet rien : on respecte ou on boude, selon le caractère
  const FRANC = { competiteur: -3, sensible: -8, veteran: 3, jeune: -4, egal: 1 };
  // Le nom de chaque réponse sur son bouton ; ce que tu dis vraiment est dans repliques.js
  const REPLIQUES = { promesse: 'Je te donne un grand rôle', defi: 'Prouve-le sur la glace', franc: 'Rien ne change pour l’instant', renfort: 'On va gagner, je m’y engage', prolonger: 'Je veux te prolonger', ecoute: 'Je t’écoute', confiance: 'J’ai confiance en toi', felicite: 'Beau travail', meneur: 'Aide-moi avec les autres', reste: 'Tu ne bouges pas d’ici', echange: 'Je pense à t’échanger' };
  const OFFRES = { depart: ['echange'], promesse: ['confiance', 'defi', 'felicite'], role: ['promesse', 'defi', 'franc', 'echange'], gagner: ['renfort', 'ecoute', 'meneur', 'echange'], contrat: ['prolonger', 'felicite', 'franc', 'echange'], panne: ['confiance', 'ecoute', 'defi', 'echange'], confiance: ['ecoute', 'confiance', 'reste', 'echange'], bien: ['felicite', 'meneur', 'reste', 'echange'] };
  const GAGE = { promesse: 'role', renfort: 'gagner', prolonger: 'contrat' };
  function effetDe(S, p, k) {
    const c = caractere(p);
    if (GAGE[k]) return { role: 12, gagner: 9, contrat: 10 }[GAGE[k]] - (p.trahi === S.yr ? 8 : 0) - Eng.mefiance(p, S.me) * 2;
    if (k === 'franc') return FRANC[c];
    if (k === 'reste') return p.assure === S.yr ? 0 : REACTION.reste[c][1];
    if (k === 'echange') return p.demande ? 3 : REACTION.echange[c][1] - (p.assure === S.yr ? 10 : 0);
    return EFFETS[k][c] - (k === 'confiance' ? Eng.mefiance(p, S.me) * 2 : 0) - (k === 'felicite' && !(p.fo > 0) ? 4 : 0);
  }
  // Tes réponses possibles, avec ce qu'on peut deviner de leur effet
  const reponses = (S, p) => OFFRES[sujet(S, p).cle].map(k => { const d = effetDe(S, p, k); return { k, b: REPLIQUES[k], note: k === 'promesse' ? 'Une promesse : 8 matchs pour la tenir' : k === 'renfort' ? 'Une promesse : 10 victoires en 20 matchs' : k === 'prolonger' ? 'Une promesse : 15 matchs pour signer' : k === 'echange' ? p.demande ? 'C’est ce qu’il demande' : 'Il va s’en souvenir' : k === 'reste' && d > 0 ? 'Il va s’en souvenir si tu l’échanges' : d >= 7 ? 'Avec lui, ça devrait porter' : d > 0 ? 'Un petit effet, sans danger' : d === 0 ? 'Ça ne changera pas grand-chose' : 'Il risque de mal le prendre' }; });
  function causer(S, i, k) {
    const p = S.P[i];
    if (!p || p.t !== S.me || !OFFRES[sujet(S, p).cle].includes(k)) return { ok: false, raison: 'Ce n’est plus possible.' };
    if (!peutRencontrer(S, p)) return { ok: false, raison: 'Vous venez de vous parler. Laisse-lui quelques jours.' };
    const s = sujet(S, p), avant = Math.round(moral(p)), c = caractere(p), moi = Rep().mien(S, p, s.x, k); let lui, prefixe = '', note = '';
    if (k === 'reste' || k === 'echange') { delete p.parle; const x = discuter(S, i, k); note = x.note; if (p.demande && k === 'echange' && !note) prefixe = x.reponse; else { lui = Rep().annonce(S, p, s.x, k, c); prefixe = /bougeais pas/.test(x.reponse) ? 'Tu m’avais dit que je bougeais pas. ' : ''; } }
    else {
      const d = effetDe(S, p, k);
      if (GAGE[k]) S.promesses.push({ i, ...(k === 'promesse' ? {} : { type: GAGE[k] }), reste: GAGES[GAGE[k]], tenus: 0 });
      if (k === 'meneur' && d > 0) Eng.roster(S, S.me).forEach(x => { if (x !== p) x.moral = borne(moral(x) + 1); });
      lui = GAGE[k] && p.trahi === S.yr ? Rep().doute(S, p, s.x) : Rep().echo(S, p, s.x, k, c, d >= 7 ? 0 : d >= 0 ? 1 : 2);
      p.moral = borne(moral(p) + d);
    }
    p.vuDG = S.d; p.nCauses = (p.nCauses || 0) + 1; Rep().retenir(S, s.ligne, moi, lui);
    const apres = Math.round(moral(p));
    (p.echos ||= []).unshift({ yr: S.yr, d: S.d, k: REPLIQUES[k], s: s.titre, e: apres - avant }); p.echos.length = Math.min(3, p.echos.length);
    return { ok: true, sujet: s, dit: moi.texte, reponse: prefixe + (lui?.texte || ''), avant, apres, note, gage: GAGE[k] || null };
  }
  const texto = (S, p) => p.texto && p.texto.yr === S.yr ? p.texto : null;
  function ecrire(S, i) {
    const p = S.P[i];
    if (p.t !== S.me || !p.demande) return { ok: false, raison: 'Il n’a pas demandé à partir.' };
    if (texto(S, p)) return { ok: true, t: p.texto };
    if (!peutRencontrer(S, p)) return { ok: false, raison: 'Vous venez de vous parler. Laisse-lui quelques jours.' };
    p.texto = { yr: S.yr, tour: 0, pts: 0, fil: [['lui', VOIX[caractere(p)].debut]] };
    return { ok: true, t: p.texto };
  }
  // Les choix offerts au tour en cours
  function repliques(S, p) {
    const t = texto(S, p);
    if (!t || t.fini) return [];
    if (t.tour === 0) return Object.entries(OUVERTURES).map(([k, x]) => [k, x.dit]);
    if (t.tour === 1) return Object.entries(REPONSES).filter(([k]) => k !== 'role' || p.p !== 'G');
    return Object.entries(SUITES);
  }
  function texter(S, i, choix) {
    const p = S.P[i], t = texto(S, p);
    if (!t || !repliques(S, p).some(([k]) => k === choix)) return null;
    const c = caractere(p);
    if (t.tour === 0) {
      t.pts += OUVERTURES[choix].pts[c]; t.tour = 1; t.cause = raison(S, p);
      const recul = choix === 'ferme' ? { sensible: 'Wow. OK. J’aurais pas dû t’écrire… ', competiteur: 'Sors-moi pas mon contrat, je le connais. ', veteran: 'Je l’ai toujours honoré, mes contrats. ', jeune: 'Euh… OK. ', egal: 'Si tu le prends de même. ' }[c] : choix === 'besoin' ? 'C’est le fun à entendre. Sauf que ça paraît pas. ' : 'Correct. ';
      t.fil.push(['moi', OUVERTURES[choix].dit], ['lui', `${recul}${aveu(S, p, t.cause)} ${VOIX[c].fin}`]);
      return t;
    }
    if (t.tour === 1) {
      // Répondre à la vraie raison porte ; à côté, ça sonne creux
      t.choix = choix; t.juste = choix === t.cause; t.tour = 2;
      t.pts += t.juste ? 8 : choix === 'franc' ? { competiteur: 2, sensible: -2, veteran: 6, jeune: -1, egal: 3 }[c] : 0;
      t.fil.push(['moi', REPONSES[choix]], ['lui', (t.juste || choix === 'franc' ? '' : 'C’est pas de ça que je te parlais. ') + doute(S, p, choix)]);
      return t;
    }
    // Le dernier mot : un plan convainc les têtes froides, la parole donnée touche les autres
    const froid = c === 'competiteur' || c === 'veteran' || c === 'egal';
    t.pts += choix === 'preuve' ? (froid ? 4 : 1) : choix === 'parole' ? (froid ? 1 : 4) : c === 'veteran' ? 3 : -3;
    if (p.trahi !== undefined) t.pts -= choix === 'parole' ? 10 : 6;
    if (t.choix === 'gagner' && fiche(S).cave) t.pts -= 3;
    t.fil.push(['moi', SUITES[choix]]);
    t.fini = true; t.reste = t.pts >= 8; t.sursis = t.reste && t.pts < 11; p.vuDG = S.d;
    const promesse = choix !== 'recul' && t.choix !== 'franc' && t.choix !== 'confiance';
    if (promesse) {
      const type = t.choix === 'role' ? undefined : t.choix;
      S.promesses = S.promesses.filter(x => x.i !== i);
      S.promesses.push({ i, type, reste: { role: 8, gagner: 20, contrat: 15 }[t.choix], tenus: 0 });
    }
    if (t.reste) { p.demande = false; p.moral = borne(t.sursis ? Math.max(56, moral(p) + 8) : Math.max(64, moral(p) + 16)); }
    else p.moral = borne(moral(p) + (t.juste ? 3 : 0));
    const fin = !t.reste ? { competiteur: 'Non. J’ai pris ma décision. Trouve-moi une place ailleurs.', sensible: 'Je suis désolé. Je pense que j’ai besoin de changer d’air.', veteran: 'Je te remercie d’avoir pris le temps. Mais ma demande tient.', jeune: 'Je sais pas… Non. J’aime mieux partir.', egal: 'On s’est parlé, c’est correct. Mais je veux toujours partir.' }[c]
      : t.sursis ? { competiteur: 'OK. Je te donne une chance. Une.', sensible: 'Je vais essayer. Mais laisse-moi pas tomber, OK ?', veteran: 'Je retire ma demande pour le moment. On se reparle dans un mois.', jeune: 'OK… je vais attendre un peu voir.', egal: 'Correct, on va voir comment ça vire.' }[c]
      : { competiteur: 'Ça, c’est parler. Compte sur moi, je vais te le remettre sur la glace.', sensible: 'Merci. Vraiment. J’avais besoin de sentir que quelqu’un tenait à moi.', veteran: 'Ça me va. Je reste, pis je vais m’occuper des jeunes.', jeune: 'Vraiment ? OK ! Tu le regretteras pas.', egal: 'Parfait. On passe à autre chose.' }[c];
    t.fil.push(['lui', fin]);
    return t;
  }
  function ignorer(S, i) {
    const p = S.P[i];
    if (p.t !== S.me || !p.demande || p.ignore === S.yr) return null;
    p.ignore = S.yr; p.moral = borne(moral(p) - 8);
    const fuite = R() < .5;
    if (fuite) Presse.publier(S, { genre: 'Vestiaire', titre: `${p.l} attend toujours une réponse`, corps: [`${nom(p)} a demandé un échange et la direction n’aurait pas donné suite, selon son entourage.`] });
    return { fuite };
  }

  /* ---------- Conférences de presse ---------- */
  const QUESTIONS = [
    { si: 'defaite', q: 'Les revers s’accumulent. Qu’est-ce qui ne va pas ?', choix: [['Je prends le blâme.', 4, -3, 'Le vestiaire apprécie. En haut, on fronce les sourcils.'], ['Les gars doivent en donner plus.', -5, 3, 'Le propriétaire aime la fermeté, les joueurs moins.'], ['On reste calmes, la saison est longue.', 1, 0, 'Une réponse prudente, vite oubliée.']] },
    { si: 'victoire', q: 'Votre équipe roule. Jusqu’où peut-elle aller ?', choix: [['Jusqu’à la Coupe.', 3, 3, 'La ville s’emballe. Il faudra livrer.'], ['Un match à la fois.', 1, 1, 'Sobre et efficace.'], ['On n’a encore rien gagné.', -2, 2, 'Certains joueurs auraient aimé une fleur.']] },
    { si: 'tout', q: 'Des rumeurs d’échange circulent. Un commentaire ?', choix: [['Personne ne part, je crois en ce groupe.', 5, -1, 'Les joueurs respirent.'], ['Tout le monde est évalué.', -5, 2, 'Le vestiaire se crispe.'], ['Je ne commente pas les rumeurs.', 0, 0, 'Les journalistes restent sur leur faim.']] },
    { si: 'tout', et: 'moyen', q: 'Les partisans trouvent que les billets coûtent cher pour le spectacle offert. Votre réponse ?', choix: [['On leur doit un meilleur effort.', -1, 2, 'Le message passe bien à l’extérieur.'], ['Ils n’ont qu’à voir nos efforts à l’entraînement.', 2, -3, 'La sortie fait jaser, pas en bien.'], ['On les remercie de leur appui.', 0, 1, 'Rien pour faire les manchettes.']] },
    { si: 'defaite', q: 'Trois revers de suite. Est-ce que votre entraîneur a perdu le vestiaire ?', choix: [['Absolument pas, il a mon appui.', 3, -2, 'Le banc apprécie le geste.'], ['On évalue tout, sans exception.', -4, 2, 'La rumeur part aussitôt.'], ['Posez la question aux joueurs.', -2, -1, 'Les joueurs n’ont pas aimé se faire renvoyer la rondelle.']] },
    { si: 'defaite', et: 'maison', q: 'Vos partisans ont hué hier soir. Vous les comprenez ?', choix: [['Ils ont raison, on a été mauvais.', -2, 2, 'La franchise plaît dans les gradins.'], ['J’aimerais les voir nous encourager.', 2, -4, 'La phrase tourne en boucle à la radio.'], ['Ça fait partie de la game.', 0, 0, 'Vite oublié.']] },
    { si: 'victoire', q: 'Trois victoires de suite. Allez-vous ajouter un joueur pour pousser ?', choix: [['Si la bonne pièce passe, oui.', 0, 3, 'Les autres DG prennent note.'], ['Ce groupe mérite sa chance tel quel.', 5, -1, 'Le vestiaire gonfle le torse.'], ['Trop tôt pour en parler.', 0, 0, 'Réponse de gestionnaire.']] },
    { si: 'victoire', et: 'gardien', q: 'Tout le monde parle de votre gardien. Est-ce lui qui cache vos problèmes ?', choix: [['Un gardien fait partie de l’équipe.', 1, 1, 'Sobre et juste.'], ['Sans lui, on serait ailleurs.', -3, 0, 'Les patineurs se sentent visés.'], ['On gagne à vingt-trois.', 3, 0, 'Le vestiaire aime ça.']] },
    { si: 'blesse', q: '{joueur} est sur le carreau. Qui va prendre la relève ?', choix: [['Les jeunes vont saisir leur chance.', 3, -1, 'Au club-école, on se prépare.'], ['On regarde à l’extérieur.', -2, 2, 'Les téléphones sonnent.'], ['Personne ne le remplace, tout le monde en fait un peu plus.', 4, 0, 'Une belle réponse de chef.']] },
    { si: 'blesse', et: 'rechute', q: 'Certains disent que {joueur} est revenu trop vite la dernière fois. Et cette fois ?', choix: [['La santé passe avant le classement.', 3, -1, 'L’équipe médicale est soulagée.'], ['C’est lui qui décide quand il est prêt.', 0, -2, 'On s’interroge sur la gestion.'], ['Notre équipe médicale est excellente.', 1, 1, 'Rien à ajouter.']] },
    { si: 'limite', q: 'La date limite approche. Êtes-vous acheteur ?', choix: [['Oui, on veut gagner maintenant.', 4, 3, 'Les attentes montent.'], ['On ne sacrifiera pas l’avenir.', 0, 1, 'Les dépisteurs sont contents.'], ['Ça dépendra des prochains matchs.', -2, 0, 'Le vestiaire sait qu’il joue son sort.']] },
    { si: 'limite', q: 'Plusieurs joueurs avouent mal dormir avec la date limite. Un mot pour eux ?', choix: [['Vous êtes mes gars.', 5, -2, 'Les épaules redescendent.'], ['C’est le métier.', -4, 1, 'Froid, mais honnête.'], ['Jouez bien et vous n’aurez rien à craindre.', -1, 2, 'Le message est entendu.']] },
    { si: 'bas', q: 'Vous êtes dans le fond du classement. Est-ce une reconstruction ?', choix: [['Oui, et je l’assume.', -3, 2, 'Les partisans savent à quoi s’attendre.'], ['Jamais de la vie.', 3, -2, 'Il faudra le prouver.'], ['On se repositionne.', 0, -1, 'Personne n’est dupe.']] },
    { si: 'haut', q: 'Vous êtes au sommet. La pression change-t-elle quelque chose ?', choix: [['La pression, c’est un privilège.', 3, 2, 'La formule fait la manchette.'], ['On reste humbles.', 1, 1, 'Sans histoire.'], ['Les autres devraient s’inquiéter.', 4, -1, 'Un adversaire la colle sur son babillard.']] },
    { si: 'mecontent', q: 'On dit que {joueur} veut partir. Confirmez-vous ?', choix: [['Il reste un membre important du groupe.', 2, 0, 'La porte reste ouverte.'], ['Personne n’est plus grand que l’équipe.', -2, 3, 'La réplique fait du bruit.'], ['Ça se règle entre nous.', 3, 0, 'Le vestiaire apprécie la discrétion.']] },
    { si: 'tout', q: 'Un ancien joueur dit que votre organisation traite mal ses hommes. Réaction ?', choix: [['Je vais l’appeler.', 3, 0, 'Geste remarqué.'], ['Il a ses raisons d’être amer.', -3, 0, 'La chicane dure une semaine.'], ['Notre porte est toujours ouverte.', 1, 1, 'Classique.']] },
    { si: 'tout', q: 'Le calendrier est chargé. Les joueurs sont-ils trop poussés à l’entraînement ?', choix: [['On va lever le pied.', 4, -2, 'Les jambes vous remercient.'], ['On ne gagne pas en se reposant.', -4, 2, 'Les vétérans grincent.'], ['L’entraîneur gère ça très bien.', 1, 0, 'Rien de neuf.']] },
    { si: 'tout', et: 'an', q: 'Êtes-vous satisfait de votre avantage numérique ?', choix: [['Non, et ça va changer.', -2, 2, 'L’entraîneur adjoint a une longue soirée.'], ['Les buts vont venir.', 2, 0, 'Patience demandée.'], ['J’ai vu pire.', 0, -2, 'La blague passe de travers.']] },
    { si: 'tout', q: 'Que pensez-vous de l’arbitrage depuis quelques matchs ?', choix: [['Je n’ai pas les moyens de l’amende.', 2, 1, 'La salle rit.'], ['C’est inacceptable.', 4, -4, 'La ligue vous envoie une note.'], ['Contrôlons ce qu’on contrôle.', 1, 1, 'Sobre.']] },
    { si: 'tout', q: 'Un jeune partisan vous demande : allez-vous gagner la Coupe un jour ?', choix: [['Promis, mon grand.', 3, 1, 'Le clip devient viral.'], ['On travaille fort pour ça.', 1, 1, 'Gentil et prudent.'], ['Demande à mes joueurs.', -1, 0, 'Petit malaise.']] },
  ];
  // Qui fait parler de lui en ce moment : le blessé le plus fort, ou le mécontent
  const vedette = (S, genre) => Eng.roster(S, S.me).filter(p => genre === 'blesse' ? p.inj >= 7 && Eng.ovr(p) >= 75 : p.demande).sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0];
  // La question colle à la saison, et ne revient pas tant que les autres n'ont pas passé
  function choisirQuestion(S, serie, victoires) {
    const rang = Eng.table(S).findIndex(x => x.t === S.me), lim = Math.round(S.sched.length * .81) - S.r;
    const vrai = { tout: true, defaite: serie && !victoires, victoire: serie && victoires, blesse: !!vedette(S, 'blesse'), mecontent: !!vedette(S, 'mecontent'), limite: lim > 0 && lim <= 8, bas: S.r > 12 && rang >= S.teams.length * .75, haut: S.r > 12 && rang < 6 };
    // Certaines questions demandent un fait de plus : on ne parle pas d'un problème que le club n'a pas
    const x = Eng.recents(S, S.me, 5), y = Eng.recents(S, S.me), dernier = S.res[S.r - 1]?.find(b => b.h === S.me || b.a === S.me);
    const faits = { moyen: rang >= S.teams.length / 2, maison: dernier?.h === S.me, gardien: x.n >= 3 && x.bc / x.n <= 2.4, rechute: !!vedette(S, 'blesse')?.rechute, an: y.an >= 20 && y.anb / y.an < .17 };
    const vues = S.confVues ||= [], rang9 = n => vues.lastIndexOf(n);
    const l = QUESTIONS.map((q, n) => n).filter(n => vrai[QUESTIONS[n].si] && (!QUESTIONS[n].et || faits[QUESTIONS[n].et])).sort((a, b) => rang9(a) - rang9(b));
    const neuves = l.filter(n => rang9(n) === rang9(l[0])), urgentes = neuves.filter(n => QUESTIONS[n].si !== 'tout');
    const n = pick(urgentes.length && R() < .7 ? urgentes : neuves), v = vedette(S, QUESTIONS[n].si);
    vues.push(n); if (vues.length > QUESTIONS.length) vues.shift();
    return { n, d: S.d, i: v?.i };
  }
  function repondre(S, n) {
    if (!S.conf) return null;
    const [texte, m, c, suite] = QUESTIONS[S.conf.n].choix[n];
    Eng.roster(S, S.me).forEach(p => p.moral = borne(moral(p) + m));
    S.confiance = borne(S.confiance + c);
    const si = QUESTIONS[S.conf.n].si;
    if ((si === 'defaite' && (m || c)) || (si === 'victoire' && m >= 3)) { const Co = typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js'); (typeof Suites !== 'undefined' ? Suites : require('./suites.js')).declaration(S, texte, ...pick(Co.journalistes(S))); }
    S.conf = null;
    Presse.publier(S, { genre: 'Conférence de presse', titre: `« ${texte.replace(/\.$/, '')} »`, corps: [`Rencontré par les journalistes, le directeur général n’a pas esquivé la question.`, suite] });
    return suite;
  }
  const question = S => S.conf ? { texte: QUESTIONS[S.conf.n].q.replace('{joueur}', S.conf.i != null ? `${S.P[S.conf.i].f} ${S.P[S.conf.i].l}` : 'Votre joueur'), choix: QUESTIONS[S.conf.n].choix.map(c => c[0]), effets: QUESTIONS[S.conf.n].choix.map(([, moral, conf]) => indice({ moral, conf })) } : null;
  /* L'indice sous une réponse : à qui elle plaît, à qui elle déplaît. « beaucoup » à partir de 4 points. */
  function indice({ fans = 0, conf = 0, moral = 0, joueur, lui = 0, gage }) {
    const l = [['au vestiaire', moral], ['aux partisans', fans], ['au proprio', conf], [joueur ? `à ${joueur.l}` : '', lui]].filter(x => x[1]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
    const dire = (verbe, x) => { if (!x.length) return ''; const fort = x.filter(y => Math.abs(y[1]) >= 4).map(y => y[0]), peu = x.filter(y => Math.abs(y[1]) < 4).map(y => y[0]), et = y => y.join(' et '); return fort.length ? `${verbe} beaucoup ${et(fort)}${peu.length ? `, un peu ${et(peu)}` : ''}` : `${verbe} ${et(peu)}`; };
    return { plus: dire('Plaît', l.filter(x => x[1] > 0)), moins: dire('Déplaît', l.filter(x => x[1] < 0)), gage: gage ? 'Tu t’engages : il s’attend à ce que tu tiennes parole' : '' };
  }

  /* ---------- Le C et les A ---------- */
  // Ce qu'un joueur a pour mener une chambre, de 0 à 100 : le métier d'abord, puis le talent et l'humeur
  const leadership = p => Math.round(borne(30 + Math.min(32, Math.max(0, p.age - 21) * 3) + (Eng.ovr(p) - 70) * .9 + (moral(p) - 70) * .3 + Math.min(10, (p.car?.length || 0)), 5, 99));
  const avisMeneur = v => v >= 75 ? 'un meneur naturel' : v >= 60 ? 'respecté dans la chambre' : v >= 45 ? 'encore à faire ses preuves' : 'trop vert pour ça';
  const lettre = (S, i) => i === S.capitaine ? 'C' : S.adjoints?.includes(i) ? 'A' : '';
  function nommerAdjoints(S) {
    const eff = Eng.roster(S, S.me);
    const gardes = (S.adjoints || []).filter(i => i !== S.capitaine && eff.some(p => p.i === i));
    const autres = eff.filter(p => p.p !== 'G' && p.i !== S.capitaine && !gardes.includes(p.i)).sort((a, b) => leadership(b) - leadership(a));
    S.adjoints = [...gardes, ...autres.map(p => p.i)].slice(0, 2);
  }
  // rang 0 : le C ; 1 et 2 : les A. Retirer une lettre pique ; le premier C de la saison peut souder le groupe.
  function nommer(S, rang, i) {
    assurer(S);
    const avant = rang === 0 ? S.capitaine : S.adjoints[rang - 1], p = S.P[i];
    if (avant === i || !p || p.t !== S.me) return;
    const ancien = S.P[avant], touche = (x, v) => { if (x && x.t === S.me) x.moral = borne(moral(x) + v); };
    if (rang === 0) {
      S.adjoints = S.adjoints.map(x => x === i ? avant : x);
      S.capitaine = i;
      const garde = S.adjoints.includes(avant);
      touche(ancien, garde ? -5 : -10);
      if (S.capAn !== S.yr) {
        S.capAn = S.yr;
        const v = leadership(p) >= 70 ? 2 : leadership(p) < 50 ? -3 : 0;
        if (v) Eng.roster(S, S.me).forEach(x => touche(x, v));
      }
      touche(p, 6);
    } else {
      if (i === S.capitaine) return;
      const autre = S.adjoints.indexOf(i);
      if (autre >= 0) S.adjoints[autre] = avant; else touche(ancien, -5);
      S.adjoints[rang - 1] = i;
      if (autre < 0) touche(p, 4);
    }
    nommerAdjoints(S);
  }
  // Ce que les trois lettres apportent au moral après chaque match
  function meneurs(S) {
    const poids = (i, f) => { const p = S.P[i]; return p && p.t === S.me && !p.inj ? (leadership(p) - 55) / 100 * f : 0; };
    return poids(S.capitaine, 1) + (S.adjoints || []).reduce((t, i) => t + poids(i, .35), 0);
  }

  /* ---------- Après chaque journée ---------- */
  function apres(S, matchs, ph) {
    assurer(S);
    const b = (matchs || []).find(z => z.h === S.me || z.a === S.me);
    if (S.conf && S.d - S.conf.d > 5) { S.conf = null; S.confiance = borne(S.confiance - 2); }
    if (b) {
      const k = b.h === S.me ? 0 : 1, gagne = b.s[k] > b.s[1 - k];
      const L = S.teams[S.me].L, habilles = new Set([...L.F.flat(), ...L.D.flat(), ...L.G]), veut = attentes(S), role = grandRole(S);
      const pression = gagne ? 1 : MARCHES[S.me].f;
      const meneur = meneurs(S), gens = (typeof Personnel !== 'undefined' ? Personnel : require('./personnel.js')).climat(S);
      for (const p of Eng.roster(S, S.me)) {
        let m = moral(p) + (gagne ? 1.1 : -pression * gens.calme) - (p.age >= 32 ? gens.dur : 0) + (70 - moral(p)) * .03 + meneur;
        if (!habilles.has(p.i) && Eng.dispo(S, p)) m -= Eng.ovr(p) >= 68 ? 1.8 : .4;
        else if (veut.has(p.i) && !role.has(p.i) && Eng.dispo(S, p)) m -= 1.2;
        p.moral = borne(m);
        if (moral(p) < 35 && Eng.ovr(p) >= 72 && !p.demande) { p.demande = true; Presse.publier(S, { genre: 'Vestiaire', titre: `${p.l} voudrait changer d’air`, corps: [`Selon son entourage, ${nom(p)} n’est plus heureux et aimerait être échangé.`, 'Une rencontre avec la direction pourrait encore arranger les choses.'] }); }
        else if (moral(p) >= 55) p.demande = false;
      }
      roder(S, 1, i => !S.P[i].inj);
      S.promesses = S.promesses.filter(x => {
        const p = S.P[x.i];
        if (p.t !== S.me) return false;
        if (Eng.absent(S, p)) return true;
        x.reste--; if (x.type === 'gagner' ? gagne : role.has(x.i)) x.tenus++;
        // Une prolongation signée règle la promesse sur-le-champ
        const signe = x.type === 'contrat' && (p.k?.prol || p.k?.an > 1);
        if (x.reste > 0 && !signe) return true;
        const tenue = x.type === 'contrat' ? signe : x.type === 'gagner' ? x.tenus >= 10 : x.tenus >= 6;
        Eng.parole(S, p, tenue); if (!tenue) p.trahi = S.yr;
        if (!tenue && x.type !== undefined) p.demande = true;
        p.moral = borne(moral(p) + (tenue ? 8 : -25));
        Eng.noterDg(S, tenue ? 3 : -8, tenue ? 'Promesse tenue' : 'Promesse brisée');
        (typeof Suites !== 'undefined' ? Suites : require('./suites.js')).promesse(S, p, x.type, tenue);
        Presse.note(S, tenue ? `Promesse tenue envers ${nom(p)}.` : `${nom(p)} : la promesse ${x.type === 'gagner' ? 'd’une équipe gagnante' : x.type === 'contrat' ? 'de prolongation' : 'de temps de glace'} n’a pas été tenue.`);
        return false;
      });
      if (ph === 'season') {
        const rang = Eng.table(S).findIndex(x => x.t === S.me) + 1;
        const pas = ((gagne ? .5 : -.5) + (rang <= (S.obj.jour ?? S.obj.rang) ? .3 : -.4)) * MARCHES[S.me].f;
        S.confiance = borne(S.confiance + (pas < 0 && enReconstruction(S) ? pas * .4 : pas));
        const recents = S.res.slice(0, S.r).map(r => r.find(z => z.h === S.me || z.a === S.me)).filter(Boolean).slice(-3).map(z => z.s[z.h === S.me ? 0 : 1] > z.s[z.h === S.me ? 1 : 0]);
        const serie = recents.length === 3 && recents.every(x => x === recents[0]);
        if (!S.conf && R() < (serie ? .45 : .1) * MARCHES[S.me].f * [.35, .7, 1.1][S.dose ?? 1]) {
          S.conf = choisirQuestion(S, serie, recents[0]);
        }
      }
    }
    if (b) (typeof Relations !== 'undefined' ? Relations : require('./relations.js')).apres(S);
    if (b) (typeof Chambre !== 'undefined' ? Chambre : require('./chambre.js')).apres(S, b.s[b.h === S.me ? 0 : 1] > b.s[b.h === S.me ? 1 : 0], b);
    // Bilan du propriétaire à la fin de la saison régulière
    if (ph === 'season' && S.ph !== 'season' && !S.bilanFait) {
      S.bilanFait = true;
      // L'objectif annoncé en conférence de presse a son propre verdict
      if (!(typeof Rentree !== 'undefined' ? Rentree : require('./rentree.js')).finSaison(S)) {
      const rang = Eng.table(S).findIndex(x => x.t === S.me) + 1, atteint = S.obj.rang === 16 ? Eng.enSeries(S, S.me) : rang <= S.obj.rang;
      S.confiance = borne(S.confiance + (atteint ? 15 : enReconstruction(S) ? -6 : -20));
      Eng.noterDg(S, atteint ? 8 : -6, atteint ? 'Objectif de la saison atteint' : 'Objectif de la saison manqué');
      Presse.publier(S, { genre: 'Propriétaire', titre: atteint ? 'Mission accomplie, dit le propriétaire' : 'Le propriétaire est déçu', corps: [`Objectif de la saison : ${S.obj.texte.toLowerCase()}. L’équipe termine au ${rang === 1 ? '1er' : rang + 'e'} rang.`, atteint ? 'La direction a sa pleine confiance pour la suite.' : S.confiance < 25 ? 'En coulisses, on dit que le prochain faux pas sera le dernier.' : 'On s’attend à des correctifs cet été.'] });
      }
    }
    (typeof Reaction !== 'undefined' ? Reaction : require('./reaction.js')).verdicts(S);
    appliquer(S);
  }
  return { epauler, indice, roles, viser, cible, delai, patience, enReconstruction, leadership, avisMeneur, lettre, nommer, meneurs, SEANCES, PLANS, plan, typeJour, preparation, vivre, pauses, apresMatch, ecrire, texter, repliques, texto, sujet, reponses, causer, promesse, attenteDG, discuter, peutDiscuter, ignorer, caractere, portrait, PORTRAITS, approches, MARCHES, moral, humeur, assurer, chimie, motChimie, detailChimie, roder, equipe, peutRencontrer, rencontrer, question, repondre, apres, appliquer };
})();
if (typeof module !== 'undefined') module.exports = Vestiaire;
