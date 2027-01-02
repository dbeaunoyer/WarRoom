/* Le long terme : les DG adverses et leur mémoire, les offres hostiles, le bilan des échanges,
   les courbes de carrière et ton poste. Aucun accès à la page. */
const Carriere = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const C = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
  const D = typeof Repechage !== 'undefined' ? Repechage : require('./draft.js');
  const Presse = typeof News !== 'undefined' ? News : require('./news.js');
  const R = Math.random, pick = a => a[Math.floor(R() * a.length)], ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const Ri = () => typeof Rival !== 'undefined' ? Rival : require('./rival.js');
  const nom = p => `${p.f} ${p.l}`, ville = (S, t) => S.teams[t].city;

  /* ---------- Les DG d'en face ---------- */
  // Les clés ne changent pas : les parties en cours gardent leurs DG
  const STYLES = {
    patient: ['Dur en affaires', 'Il veut toujours un petit extra.'],
    impulsif: ['Parieur', 'Il appelle souvent et, certaines semaines, dit oui trop vite.'],
    veterans: ['Aspirant', 'Il veut gagner maintenant et surpaie les joueurs d’expérience.'],
    batisseur: ['Reconstructeur', 'Il paie cher les jeunes et les choix de repêchage.'],
    prudent: ['Comptable', 'Il fuit les gros contrats.'],
  };
  const DGS = ['Marc Levasseur', 'Doug Harmon', 'Sylvain Arsenault', 'Pete Kowalski', 'Lars Nyberg', 'Gilles Thériault', 'Ron Whitaker', 'Dana Sutherland', 'Éric Vaillancourt', 'Mike Brannigan', 'Jarmo Lehtinen', 'Claude Boisvert', 'Steve Ostrowski', 'Kevin Garland', 'Patrice Lavigne', 'Tom Gallagher', 'Mikael Sandgren', 'Jules Corriveau', 'Brad Ellison', 'Réjean Fortier', 'Scott Penwarden', 'Viktor Sedlak', 'Alain Desrosiers', 'Craig Dunham', 'Normand Bélair', 'Jim Rourke', 'Mathias Keller', 'Yvon Marcotte', 'Greg Lindahl', 'Sam Petrakis', 'Luc Charbonneau', 'Wade Forsyth'];
  // Ceux qui attendent leur chance : un club qui change de DG pige ici, ou ramène un ancien congédié ailleurs
  const RELEVE = ['Benoît Lacasse', 'Harvey Stroud', 'Ivar Halden', 'Denis Gauvreau', 'Trevor Hallman', 'Pavel Hruska', 'Charles Morissette', 'Glenn Abernathy', 'Rolf Ekdahl', 'Martin Quesnel', 'Curtis Yarrow', 'Henri Dansereau', 'Warren Tuckett', 'Juha Rantala', 'Serge Bellefleur', 'Neil Cranston', 'Tomas Zelenka', 'François Lussier', 'Barry Whitlock', 'Mikko Saarela', 'Roland Pinsonneault', 'Dean Castellan', 'Kent Oakes', 'Stéphane Guertin', 'Phil Rademaker', 'Emil Strand', 'Jocelyn Barrette', 'Ted Molnar', 'Laurent Chicoine', 'Aubrey Kimball'];
  // Des noms remplacés depuis : les parties commencées suivent
  const RENOMMES = { 'Anders Holm': 'Mikael Sandgren', 'Kevin Marsh': 'Kevin Garland', 'Ingrid Solberg': 'Ivar Halden', 'Sylvie Arsenault': 'Sylvain Arsenault', 'Julie Corriveau': 'Jules Corriveau', 'Nancy Bélair': 'Normand Bélair', 'Ingrid Halden': 'Ivar Halden', 'Chantal Morissette': 'Charles Morissette', 'Hélène Dansereau': 'Henri Dansereau', 'Francine Lussier': 'François Lussier', 'Karen Oakes': 'Kent Oakes', 'Audrey Kimball': 'Aubrey Kimball' };
  const nomDG = (t, S) => { const n = S?.dgs?.[t]?.nom || DGS[t % DGS.length]; return RENOMMES[n] || n; };
  function assurer(S) {
    if (!S.dgs) { const styles = Object.keys(STYLES), l = S.teams.map((t, i) => styles[i % styles.length]).sort(() => R() - .5); S.dgs = l.map(style => ({ style, rancune: 0 })); }
    for (const g of S.dgLibres || []) g.nom = RENOMMES[g.nom] || g.nom;
    S.journal ||= []; S.hostiles ||= [];
    return S;
  }
  /* Chaque DG suit un plan sur plusieurs saisons : rebâtir, tenir le cap ou gagner tout de suite */
  const PLANS = { reconstruction: ['Reconstruction', 'Il échange ses vétérans contre des choix et des jeunes.'], equilibre: ['Équilibre', 'Il cherche à améliorer son club sans hypothéquer l’avenir.'], course: ['Course à la coupe', 'Il paie en choix et en espoirs pour gagner maintenant.'] };
  function planifier(S) {
    // Avant, la force était mal lue et le plan suivait le numéro du club : ces plans-là ne comptent pas
    if (!S.planFort) { S.planFort = 1; S.dgs.forEach(g => { delete g.plan; delete g.planAns; }); }
    const force = S.teams.map(t => { const o = Eng.teamOvr(S, t.id), top = Eng.roster(S, t.id).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)).slice(0, 15); return { t: t.id, v: o.all, age: top.reduce((a, p) => a + p.age, 0) / (top.length || 1) }; }).sort((a, b) => b.v - a.v);
    const n = force.length, changes = [];
    force.forEach((x, rang) => {
      const g = S.dgs[x.t], voulu = rang >= n * .72 || (rang >= n * .5 && x.age >= 28.5) ? 'reconstruction' : rang < n * .3 ? 'course' : 'equilibre';
      // Un plan dure au moins trois saisons, sauf si la réalité le contredit de front
      const tenir = g.plan && (g.planAns = (g.planAns || 0) + 1) < 3 && !(g.plan === 'course' && voulu === 'reconstruction') && !(g.plan === 'reconstruction' && voulu === 'course');
      if (tenir || g.plan === voulu) return;
      if (g.plan) changes.push({ t: x.t, plan: voulu });
      g.plan = voulu; g.planAns = 0;
    });
    return changes;
  }
  /* ---------- Son jugement ----------
     Un DG ne connaît pas le vrai potentiel d'un jeune : il a l'opinion de ses dépisteurs. Toujours la même pour le même DG,
     donc redemander ne change rien. Il connaît mieux ses propres joueurs, et un bâtisseur a l'œil plus juste. */
  const alea = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; h = Math.imul(h, 3266489917); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const opinions = new Map();
  function erreur(S, t, p) {
    const cle = `${S.gid || ''}:${nomDG(t, S)}:${p.i}`; let x = opinions.get(cle);
    if (x === undefined) { if (opinions.size > 30000) opinions.clear(); x = Math.max(-2, Math.min(2, Math.sqrt(-2 * Math.log(Math.max(1e-9, alea(cle + 'a')))) * Math.cos(2 * Math.PI * alea(cle + 'b')))); opinions.set(cle, x); }
    return x;
  }
  function potVu(S, t, p) {
    const vrai = p.pot || 0, note = Eng.ovr(p), flou = p.age <= 20 ? 4.5 : p.age <= 22 ? 3.5 : p.age <= 24 ? 2.5 : p.age <= 26 ? 1.5 : 0;
    if (!vrai || !flou || !S.dgs?.[t] || Eng.humain(S, t)) return vrai;
    const sien = p.t === t || (p.t === -4 && p.ferme === t);
    return Math.max(note, Math.min(97, vrai + erreur(S, t, p) * flou * (sien ? .6 : 1) * ({ batisseur: .8, impulsif: 1.25 }[S.dgs[t].style] || 1)));
  }

  const planDe = (S, t) => { assurer(S); if (!S.dgs[t].plan || !S.planFort) planifier(S); return S.dgs[t].plan; };
  // Ce que le plan change au prix exigé : un bâtisseur d'avenir n'achète pas les mêmes choses
  function selonPlan(S, t, mien, choix) {
    const plan = planDe(S, t);
    if (plan === 'reconstruction') return (mien ? (mien.age <= 23 ? -.06 : mien.age >= 30 ? .1 : 0) : 0) + (choix ? -.05 : 0);
    if (plan === 'course') return (mien ? (mien.age >= 24 && mien.age <= 33 && Eng.ovr(mien) >= 77 ? -.06 : 0) : 0) + (choix && !mien ? .06 : 0);
    return 0;
  }
  // Un DG dans les deux derniers après 25 matchs joue son emploi
  const siege = (S, t) => S.ph === 'season' && S.r >= 25 && t !== S.me && Eng.table(S).slice(-6).some(x => x.t === t);
  // Ce que le DG ajoute (ou retire) au prix qu'il exige. mien = mon joueur offert, choix = mon choix offert
  function humeur(S, t, leur, mien, choix) {
    assurer(S);
    const g = S.dgs[t];
    let x = g.rancune - (g.bon || 0);
    if (g.style === 'prudent' && mien?.k?.an && C.coup(mien) > C.marche(S, mien) * 1.1) x += .12;
    if (g.style === 'patient') x += .05;
    if (g.style === 'impulsif') x += Math.floor(S.r / 4) % 3 === 0 ? -.09 : .03;
    if (g.style === 'veterans' && mien) x += mien.age >= 30 ? -.12 : .03;
    x += selonPlan(S, t, mien, choix);
    if (g.style === 'batisseur') x += (mien && mien.age <= 23) || choix ? -.1 : .04;
    // Sur un siège éjectable, il échange son avenir pour gagner tout de suite
    if (siege(S, t) && mien && mien.age >= 25 && mien.age <= 31 && leur && leur.age <= 24) x -= .12;
    return x;
  }
  /* ---------- Leur mémoire ---------- */
  const fait = (S, g, texte) => { (g.faits ||= []).unshift({ yr: S.yr, t: texte }); g.faits.length = Math.min(g.faits.length, 4); };
  const relation = (S, t) => { const g = assurer(S).dgs[t]; return (g.bon || 0) - g.rancune; };
  /* Tes offres refusées et les siennes que tu as refusées : il compare la prochaine à ce qu'il a déjà entendu cette saison. */
  const cleOffre = (js, cs) => [...js].sort((a, b) => a - b).join() + '|' + [...cs].sort().join();
  const garder = (g, k, x) => { const l = g[k] ||= []; l.push(x); if (l.length > 6) l.shift(); };
  function retenir(S, t, js, cs, v) {
    const g = assurer(S).dgs[t], cle = cleOffre(js, cs), x = (g.dites || []).find(o => o.cle === cle && o.yr === S.yr), jour = S.d;
    if (!x) return garder(g, 'dites', { cle, yr: S.yr, d: jour, v: +v.toFixed(2), n: 1 });
    if (x.d !== jour) { x.n++; x.av = x.v; x.d = jour; x.v = +v.toFixed(2); } else x.v = Math.max(x.v, +v.toFixed(2));
  }
  function retenirRefus(S, o) { const js = o.lot ? o.lot.leurs : o.donne != null ? [o.donne] : []; if (js.length) garder(assurer(S).dgs[o.de], 'refus', { yr: S.yr, d: S.d, js: [...js] }); }
  const dateDe = (S, d) => new Date(Date.UTC(2025 + S.yr, 9, 2 + d)).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', timeZone: 'UTC' }).replace(/^1 /, '1er ');
  // Ce que ce souvenir change au prix qu'il exige. Une offre améliorée le jour même est de la négociation, pas un souvenir.
  function souvenir(S, t, js, cs, v) {
    const g = assurer(S).dgs[t], cle = cleOffre(js, cs), quand = d => dateDe(S, d);
    const x = (g.dites || []).find(o => o.cle === cle && o.yr === S.yr), ref = x && (x.d !== S.d ? { v: x.v, d: x.d } : null);
    if (ref && v >= ref.v * 1.08) return { x: -.02, texte: `C’est mieux que ton offre du ${quand(ref.d)}. Là, on peut se parler.` };
    if (ref && v <= ref.v * 1.02) return { x: .03, texte: `Tu m’as déjà offert ça le ${quand(ref.d)}. Ma réponse n’a pas changé.` };
    const r = (g.refus || []).filter(o => o.yr === S.yr && o.d < S.d && o.js.some(i => js.includes(i))).at(-1);
    if (r) { const p = S.P[r.js.find(i => js.includes(i))]; return { x: .03, texte: `Je t’ai offert ${p.l} le ${quand(r.d)} et tu as dit non. Le prix a monté.` }; }
    return null;
  }
  // Un geste envers un DG : positif, il s'en souvient ; négatif, il nourrit la rancune
  function toucher(S, t, x) { const g = assurer(S).dgs[t]; if (x > 0) g.bon = Math.min(.12, (g.bon || 0) + x); else g.rancune = Math.min(.18, g.rancune - x); }
  /* Ta réputation de négociateur : ce que les DG se disent de toi. 50 au départ ; elle revient lentement vers le milieu.
     Elle joue sur le nombre d'appels et sur le prix demandé, partout dans la ligue. */
  const nego = S => S.nego9?.v ?? 50;
  const NIVEAUX = [[70, 'Franc jeu', 'Les DG t’appellent plus souvent et demandent un peu moins.'], [57, 'Correct', 'Les DG te rappellent volontiers.'], [43, 'Comme un autre', 'Les DG te traitent comme n’importe qui.'], [30, 'Difficile', 'Les DG t’appellent moins et demandent un peu plus.'], [-1, 'Perte de temps', 'Peu de DG t’appellent encore, et ils demandent plus.']];
  const niveau = v => NIVEAUX.find(n => v >= n[0]);
  function noterNego(S, x, motif) {
    const g = S.nego9 ||= { v: 50, l: [] }, avant = niveau(g.v)[1];
    g.v = Math.round(Math.max(0, Math.min(100, g.v + x)) * 10) / 10;
    g.l.unshift({ yr: S.yr, d: S.d, x, t: motif }); g.l.length = Math.min(g.l.length, 5);
    const n = niveau(g.v)[1];
    if (n !== avant && (n === 'Franc jeu' || n === 'Difficile' && x < 0 || n === 'Perte de temps')) Presse.note(S, n === 'Franc jeu' ? 'Entre DG, on dit de toi que tu négocies franchement. Le téléphone va sonner plus souvent.' : 'Entre DG, on dit que négocier avec toi est une perte de temps. Le téléphone va sonner moins souvent.');
  }
  // Multiplie le nombre d'appels : de ×0,6 à ×1,4
  const appelsNego = S => 1 + (nego(S) - 50) * .008;
  const LIEN = x => x >= .07 ? 'Excellente' : x >= .02 ? 'Bonne' : x > -.02 ? 'Neutre' : x > -.1 ? 'Froide' : 'Glaciale';
  // Une offre loin du compte : il n'apprécie pas, une fois par jour au plus
  function insulte(S, t) {
    const g = assurer(S).dgs[t], jour = `${S.yr}-${S.d}`;
    if (g.insulte === jour) return false;
    g.insulte = jour; g.rancune = Math.min(.18, g.rancune + .04); fait(S, g, 'Tu lui as fait une offre insultante.'); Ri().accrocher(S, t, 1, 'Tu lui as fait une offre insultante.'); noterNego(S, -6, `Offre insultante à ${ville(S, t)}`);
    return true;
  }
  /* Une offre restée sans réponse : un rappel, puis il la retire. La rancune s'efface avec les mois. */
  const RAPPELS = ['Toujours là? Mon offre pour {p} attend une réponse.', 'Je relance, au cas où mon message se serait perdu : {p}, oui ou non?', 'Il me reste quelques jours à tenir cette offre pour {p}. Après, je regarde ailleurs.',
    'Un petit signe de vie? J’ai d’autres dossiers qui avancent pendant que tu réfléchis à {p}.', 'Mon propriétaire me demande où on en est pour {p}. Je n’ai rien à lui dire.', 'J’ai regardé mon téléphone toute la fin de semaine. Rien. On parle de {p} ou pas ?', 'Je ne veux pas insister, mais j’insiste : {p}, ça t’intéresse ?', 'Dis-moi au moins si je perds mon temps avec {p}.', 'Mon offre pour {p} a encore quelques jours devant elle. Moi, j’ai un autre appel à faire.'];
  const RETRAITS = ['Écoute, tu ne m’es pas revenu, donc je retire l’offre pour {p}.', 'J’ai compris le message : le silence, c’est un non. L’offre pour {p} ne tient plus.', 'Douze jours sans nouvelles. La prochaine fois, un simple « non merci » ferait l’affaire. Offre retirée.',
    'J’ai passé à autre chose. N’attends plus rien de moi pour {p}.', 'Mes dépisteurs ont eu le temps de faire le tour de la ligue pendant que j’attendais. Offre pour {p} retirée.', 'Tu dois être très occupé. Moi aussi. L’offre pour {p} est morte.', 'J’ai trouvé un autre partenaire de danse. Oublie {p}.', 'Je reprends mon offre pour {p}. Sans rancune, ou presque.', 'C’était une bonne offre pour {p}. Je vais la faire à quelqu’un qui répond.'];
  function silence(S, o, retrait) {
    const g = assurer(S).dgs[o.de], cible = o.veut != null ? nom(S.P[o.veut]) : 'ton choix au repêchage', l = retrait ? RETRAITS : RAPPELS;
    g.tour = (g.tour || 0) + 1;
    if (retrait) { g.rancune = Math.min(.18, g.rancune + .03); g.bon = Math.max(0, (g.bon || 0) - .02); fait(S, g, 'Tu n’as jamais répondu à une de ses offres.'); noterNego(S, -3, `Offre de ${ville(S, o.de)} laissée sans réponse`); }
    return l[(g.tour + o.de) % l.length].replace('{p}', cible);
  }
  // Chaque jour, le temps efface un peu ; un joueur que j'ai refilé qui se blesse laisse une trace
  function jour(S) {
    if (S.nego9) S.nego9.v += (50 - S.nego9.v) * .004;
    for (const [t, g] of assurer(S).dgs.entries()) {
      g.rancune = g.rancune > .002 ? g.rancune * .995 : 0; if (g.bon) g.bon = g.bon > .002 ? g.bon * .995 : 0;
      g.envoyes = (g.envoyes || []).filter(x => {
        const p = S.P[x.i];
        if (x.yr !== S.yr || S.d - x.d > 30 || p.t !== t) return false;
        if (!(p.inj >= 14)) return true;
        g.rancune = Math.min(.18, g.rancune + .05); fait(S, g, `${nom(p)} s’est blessé peu après l’échange.`);
        Presse.note(S, `${nomDG(t, S)} (${ville(S, t)}) digère mal la blessure de ${nom(p)}, obtenu de toi.`);
        return false;
      });
    }
  }
  // donne : ce que je cède ; recu : ce que j'obtiens. envoyes : mes joueurs qui partent chez lui
  function noter(S, o, donne, recu, envoyes, recus) {
    assurer(S);
    const g = S.dgs[o.de];
    if (!Eng.humain(S, o.de)) {
      if (recu > donne * 1.18) { g.rancune = Math.min(.18, g.rancune + .07); g.bon = 0; fait(S, g, 'Il s’est fait avoir dans un échange avec toi.'); Ri().accrocher(S, o.de, 2, 'Tu l’as eu dans un échange.'); noterNego(S, -4, `Échange à sens unique avec ${ville(S, o.de)}`); Presse.note(S, `Le DG de ${ville(S, o.de)} a l’impression de s’être fait avoir. Il s’en souviendra.`); }
      else if (donne > recu * 1.05) { g.bon = Math.min(.1, (g.bon || 0) + Math.min(.08, (donne / recu - 1) * .5)); g.rancune = Math.max(0, g.rancune - .04); fait(S, g, 'Tu lui as fait un beau cadeau.'); noterNego(S, 5, `Échange généreux avec ${ville(S, o.de)}`); Presse.note(S, `${nomDG(o.de, S)} (${ville(S, o.de)}) n’oubliera pas que tu as été généreux.`); }
      else { g.bon = Math.max(0, Math.min(.1, (g.bon || 0) + (recu > donne ? -(recu / donne - 1) || 0 : .02))); fait(S, g, 'Échange équitable entre vous.'); noterNego(S, 4, `Échange équitable avec ${ville(S, o.de)}`); }
      (g.envoyes ||= []).push(...(envoyes || [o.veut]).filter(i => i != null && !S.P[i].inj).map(i => ({ i, d: S.d, yr: S.yr })));
    }
    const q = id => id == null ? null : D.parId(S, id), lib = id => q(id) ? D.nomChoix(S, q(id)).toLowerCase() : null;
    (typeof Suites !== 'undefined' ? Suites : require('./suites.js')).echange(S, o.de, o.veut, o.donne);
    S.journal.push({ yr: S.yr, de: o.de, donne: o.veut ?? null, recu: o.donne ?? null, cm: lib(o.cm), cl: lib(o.cl), cmId: o.cm ?? null, clId: o.cl ?? null });
    const an = `${2025 + S.yr}-${String(26 + S.yr).slice(-2)}`, fil = (i, texte) => { if (i != null) (S.P[i].fil ||= []).push([an, texte]); };
    for (const i of envoyes?.length ? envoyes : [o.veut]) fil(i, `Échangé à ${ville(S, o.de)}`); for (const i of recus?.length ? recus : [o.donne]) fil(i, `Acquis par ${ville(S, S.me)} dans un échange avec ${ville(S, o.de)}`);
  }
  const DESCRIPTION = t => STYLES[t];

  /* ---------- Offres hostiles ---------- */
  /* Compensation selon le salaire offert : les rondes à céder. Paliers de l'été 2026, qui montent avec le plafond.
     Au sommet, la vraie règle demande quatre premières rondes ; le jeu suit trois repêchages : trois premières et une deuxième. */
  const PALIERS = [[1576, []], [2388, [3]], [4776, [2]], [7162, [1, 3]], [9550, [1, 2, 3]], [11940, [1, 1, 2, 3]], [Infinity, [1, 1, 1, 2]]];
  const compensation = (sal, S) => { const k = S ? C.plafond(S.yr, S) / 104000 : 1; return PALIERS.find(x => sal <= x[0] * k)[1]; };
  function choixRequis(S, t, sal) {
    // Ses propres choix seulement ; jusqu'à deux joueurs de compensation, ceux du prochain repêchage
    const l = compensation(sal, S), siens = D.choixDe(S, t).filter(c => c.orig === t && !c.comp), an = Math.min(...S.choix.map(c => c.an)), dispo = l.filter(r => r === 1).length > 1 ? siens : siens.filter(c => c.an === an), pris = [];
    for (const r of l) { const k = dispo.findIndex(c => c.ronde === r); if (k < 0) return null; pris.push(...dispo.splice(k, 1)); }
    return pris;
  }
  function signer(S, p, t, sal, an) { p.t = t; p.k = { sal, an, de: an, type: 'STD', cl: null, ret: [] }; }
  // Les autres DG visent mes agents libres avec restriction
  function viser(S) {
    assurer(S);
    S.hostiles = [];
    // Ton rival en fait une par été, pas plus : ensuite, il passe en dernier
    const riv = Ri().viseEte(S), rang0 = t => t !== S.rival?.t ? 0 : S.hostiles.some(h => h.t === t) || riv ? -1 : 1;
    for (const p of Eng.roster(S, S.me)) {
      // Le joueur que ton rival avait dans sa mire reçoit son offre à coup sûr, avec ou sans restriction
      const sur = riv?.vise.i === p.i, rang = t => sur && t === riv.t ? 2 : rang0(t);
      if (p.k.an !== 0 || !sur && (C.autonome(p) || Eng.ovr(p) < 72 || R() > .3)) continue;
      const sal = Math.round(C.marche(S, p) * (1.04 + R() * .12) / 25) * 25, an = ri(3, 5);
      if (sur && C.autonome(p)) { if (C.espace(S, riv.t) >= sal) S.hostiles.push({ i: p.i, t: riv.t, sal, an: p.age >= 33 ? 2 : an, libre: 1 }); else Presse.note(S, `${ville(S, riv.t)} n’a plus l’espace pour ${nom(p)} : ton rival abandonne.`); continue; }
      const t = S.teams.map(x => x.id).filter(t => !Eng.humain(S, t) && C.espace(S, t) >= sal && choixRequis(S, t, sal)).sort(() => R() - .5).sort((a, b) => rang(b) - rang(a))[0];
      if (t !== undefined) S.hostiles.push({ i: p.i, t, sal, an });
    }
  }
  function repondre(S, i, egaler) {
    const o = S.hostiles.find(x => x.i === i);
    if (!o) return { ok: false, raison: 'Cette offre n’est plus là.' };
    const p = S.P[i];
    if (egaler) {
      if (C.marge(S, S.me) < o.sal) return { ok: false, raison: 'Tu n’as pas l’espace sous le plafond pour égaler.' };
      signer(S, p, S.me, o.sal, o.an);
    } else {
      (!o.libre && choixRequis(S, o.t, o.sal) || []).forEach(c => c.t = S.me);
      signer(S, p, o.t, o.sal, o.an);
      Ri().accrocher(S, o.t, 2, `${Ri().qui(S, o.t)} t’a enlevé ${nom(p)} avec une offre hostile.`, 1);
    }
    S.hostiles = S.hostiles.filter(x => x !== o);
    Presse.note(S, egaler ? `Offre hostile égalée : ${nom(p)} reste.` : `${nom(p)} part pour ${ville(S, o.t)} après une offre hostile.`);
    return { ok: true };
  }
  /* Mes cibles : les jeunes avec restriction qui n'ont pas encore signé. Leur club garde leurs droits et négocie :
     p.rfa = { sal, an, h }, ce qu'il a prévu pour eux, et l'heure de la signature. Son plafond en tient déjà compte. */
  const feuilleDe = (S, i) => (S.feuilles || []).find(f => f.i === i);
  const cibles = S => S.P.filter(p => p.rfa && p.t >= 0 && !Eng.humain(S, p.t) && !feuilleDe(S, p.i)).sort((a, b) => Eng.ovr(b) - Eng.ovr(a));
  const PLANCHER_RFA = 72, boni = o => Math.round(o.sal * (o.sb || 0) / 100);
  // Son club a une entente en tête : il attend, et le marché peut s'en mêler
  function attendre(S, p, sal, an) { p.rfa = { sal, an, h: R() < .3 ? ri(14, 18) : 0 }; p.k.an = 0; p.k.ret = []; delete p.k.prol; }
  function signerChezLui(S, p) { const { sal, an } = p.rfa; delete p.rfa; signer(S, p, p.t, sal, an); }
  // Le salaire qui le fait signer ailleurs : plus que le marché, et nettement plus que ce que son club prépare
  function exigeFeuille(S, p, an, sb = 0) {
    const prevu = p.rfa.an === 1 ? 0 : p.rfa.sal * 1.08;
    return Math.min(C.maximum(S.yr, S), Math.ceil(Math.max(C.demande(S, p, an, null, S.me) * 1.04 * Eng.attrait(S), prevu) * (1 - sb / 60 * .05) / 25) * 25);
  }
  const moyens = (S, t) => S.teams[t].mf ?? Eng.TEAMS[t].mf;
  /* Le casse-tête du club qui a ses droits. Il égale si le joueur compte pour lui, si le prix a du bon sens et s'il a la place.
     Les petits marchés souffrent des gros bonis à la signature, payés tout de suite. */
  function casseTete(S, i, o) {
    const p = S.P[i], t = p.t, libre = C.espace(S, t) + p.rfa.sal, reste = libre - o.sal, m = moyens(S, t), g = S.dgs?.[t] || {};
    const trop = o.sal / C.marche(S, p) - 1, rang = Eng.roster(S, t).filter(q => Eng.cat(q) === Eng.cat(p) && Eng.ovr(q) > Eng.ovr(p)).length;
    let x = .98 - Math.max(0, trop - .05) * 1.9;
    x += (rang < 2 ? .15 : rang < 4 ? .05 : -.1) + (Math.max(p.pot || 0, Eng.ovr(p)) >= 86 ? .12 : 0) + (!rang && Eng.ovr(p) >= 84 ? .1 : 0) + (g.plan === 'reconstruction' && p.age <= 24 ? .08 : 0);
    if (m < 1) x -= (1 - m) * 1.2 * Math.min(1, trop > 0 ? 1 : .4) + (o.sb || 0) / 60 * (1.05 - m) * 1.6;
    x -= C.serre(S, t) ? .1 : 0;
    // Moins de place : il coupe ailleurs, ou il renonce. Au-dessus du plafond, il faudrait libérer un autre contrat
    const aise = C.plafond(S.yr, S) * .03;
    if (reste < aise) x -= .15 + (aise - reste) / C.plafond(S.yr, S) * 5;
    x = reste < -C.plafond(S.yr, S) * .05 ? 0 : Math.max(.03, Math.min(.95, x));
    return { x, libre, reste, moyens: m < 1 ? 'petit marché' : m > 1.15 ? 'gros marché' : 'marché moyen', mot: x >= .7 ? 'très élevées' : x >= .4 ? 'une sur deux' : x >= .15 ? 'assez faibles' : 'presque nulles' };
  }
  // Les choix que je dois avoir en main, sans ceux déjà engagés dans mes autres offres
  function gageDispo(S, sal) {
    const mises = (S.feuilles || []).filter(f => f.de === S.me).flatMap(f => f.choix), garde = S.choix;
    if (!mises.length) return choixRequis(S, S.me, sal);
    S.choix = garde.filter(c => !mises.includes(c.id));
    try { return choixRequis(S, S.me, sal); } finally { S.choix = garde; }
  }
  function offrir(S, i, o) {
    const p = S.P[i], non = raison => ({ ok: false, raison }), sal = Math.round(o.sal / 25) * 25, an = +o.an, sb = +o.sb || 0;
    if (S.ph !== 'intersaison' || !p.rfa || p.t === S.me || Eng.humain(S, p.t)) return non('Ce joueur ne peut pas recevoir d’offre hostile.');
    if (feuilleDe(S, i)) return non('Il a déjà signé une offre hostile.');
    if (an < 1 || an > 7) return non('Durée maximale : 7 ans.');
    if (sal < C.minimum(S.yr)) return non('Sous le salaire minimum.');
    if (sal > C.maximum(S.yr, S)) return non('Au-dessus du maximum de 20 % du plafond.');
    if (C.marge(S, S.me) < sal) return non('Pas assez d’espace sous le plafond.');
    if (C.contrats(S, S.me) >= C.MAX_CONTRATS) return non(`Limite de ${C.MAX_CONTRATS} contrats par organisation atteinte.`);
    const pris = gageDispo(S, sal);
    if (!pris) return non('Il te manque les choix de compensation requis.');
    const Rl = typeof Relations !== 'undefined' ? Relations : require('./relations.js'), mauvais = Rl.refus(S, p, S.me);
    if (mauvais) return non(mauvais);
    const veut = exigeFeuille(S, p, an, sb);
    if (sal < veut) return { ok: true, accepte: false, veut };
    // Le 1er juillet, son club prend son temps, au plus tard jusqu'à 18 h ; après, il a sept jours
    const juil = C.enJuillet(S), f = { i, de: S.me, t: p.t, sal, an, sb, choix: pris.map(c => c.id), jet: R(), hr: juil ? ri(S.jf.h + 1, 18) : 0, j: 1, bruits: [] };
    (S.feuilles ||= []).push(f); toucher(S, p.t, -.04);
    Presse.note(S, `${nom(p)} signe ton offre hostile. ${ville(S, p.t)} doit égaler ou le laisser partir.`);
    return { ok: true, accepte: true, juillet: juil };
  }
  /* L'attente : les rumeurs penchent souvent du bon côté, pas toujours. La barre part des vraies chances et suit les rumeurs. */
  const BRUITS = {
    1: ['Le propriétaire de {ville} aurait donné le feu vert pour égaler.', 'Un autre contrat serait à vendre à {ville}. Ils font de la place.', 'Des coéquipiers de {nom} l’ont appelé. Ils veulent le garder.', 'Le DG de {ville} répète qu’il ne perdra pas {nom} pour des choix.'],
    0: ['Silence radio à {ville}. Personne ne retourne les appels.', '{ville} trouverait ton contrat trop lourd.', 'Les dépisteurs de {ville} étudieraient déjà tes choix.', '{nom} aurait demandé à quoi ressemble la vie chez toi.']
  };
  function bruit(S, f) {
    const p = S.P[f.i], vrai = f.jet < casseTete(S, f.i, f).x ? 1 : 0, sens = R() < .68 ? vrai : 1 - vrai, dits = f.bruits.map(b => b.n), libres = [0, 1, 2, 3].filter(n => !dits.includes(sens * 4 + n));
    if (!libres.length) return null;
    const n = pick(libres), texte = BRUITS[sens][n].replace('{ville}', ville(S, f.t)).replace('{nom}', p.l);
    f.bruits.push({ n: sens * 4 + n, sens, texte }); return texte;
  }
  const tendance = (S, f) => Math.max(.08, Math.min(.92, casseTete(S, f.i, f).x + f.bruits.reduce((a, b) => a + (b.sens ? .11 : -.11), 0)));
  // Hors du 1er juillet : les jours 3 et 5 apportent une rumeur, le jour 7 la réponse
  function lendemain(S, i) {
    const f = feuilleDe(S, i);
    if (!f || C.enJuillet(S)) return null;
    f.j += 2;
    if (f.j >= 7) return regler(S, f);
    bruit(S, f); return null;
  }
  function regler(S, f) {
    const p = S.P[f.i], non = raison => ({ i: f.i, t: f.t, sal: f.sal, an: f.an, tombe: true, raison });
    S.feuilles = S.feuilles.filter(x => x !== f);
    return Eng.chez(S, f.de, () => {
      if (!p.rfa || p.t !== f.t) return non('Il n’est plus disponible.');
      // Le joueur est encore à lui : son plafond compte ce qu'il prévoyait, pas l'offre
      const pris = f.choix.map(id => S.choix.find(c => c.id === id && c.t === S.me));
      if (pris.some(c => !c)) return non('Tu n’as plus les choix de compensation requis.');
      if (C.marge(S, S.me) < f.sal) return non('Pas assez d’espace sous le plafond.');
      const k = casseTete(S, f.i, f), egale = (f.jet ?? R()) < k.x, an = `${2025 + S.yr}-${String(26 + S.yr).slice(-2)}`;
      delete p.rfa; signer(S, p, egale ? f.t : S.me, f.sal, f.an); if (boni(f)) p.k.sb = boni(f);
      if (egale) Presse.note(S, `${ville(S, f.t)} égale ton offre hostile pour ${nom(p)}.`);
      else {
        pris.forEach(c => c.t = f.t);
        (p.fil ||= []).push([an, `Passe à ${ville(S, S.me)} par une offre hostile`]);
        (S.signes ||= []).push({ i: p.i, t: S.me }); if (S.signes.length > 20) S.signes.shift();
        Presse.note(S, `Ton offre hostile passe : ${nom(p)} quitte ${ville(S, f.t)}.`);
      }
      return { i: f.i, t: f.t, sal: f.sal, an: f.an, egale, reste: k.reste, choix: pris.map(c => c.ronde) };
    });
  }
  // Une heure passe le 1er juillet : les clubs répondent aux offres hostiles, d'autres jeunes signent chez eux
  function heure(S, h) {
    const rendus = [], signes = [], bruits = [];
    for (const f of [...(S.feuilles || [])]) if (h >= 18 || h >= f.hr) { const x = { de: f.de, ...regler(S, f) }; rendus.push(x); if (x.de === S.me && !x.tombe && !x.egale) Ri().accrocher(S, x.t, 3, `Tu lui as pris ${nom(S.P[x.i])} avec une offre hostile.`); } else { const x = bruit(S, f); if (x) bruits.push(x); }
    for (const p of S.P) if (p.rfa && p.rfa.h && p.rfa.h <= h && !feuilleDe(S, p.i)) { signerChezLui(S, p); signes.push(p); }
    return { rendus, signes, bruits };
  }
  // Avant la saison : ceux que personne n'a visés s'entendent avec leur club
  function finirRfa(S) { for (const f of [...(S.feuilles || [])]) regler(S, f); for (const p of S.P) if (p.rfa) { if (p.t >= 0) signerChezLui(S, p); else delete p.rfa; } }
  /* Une partie sauvegardée en plein été, avant la 3.57 : tous les jeunes avaient déjà signé avec leur club. On remet les
     meilleurs en négociation, une seule fois, avec l'entente qu'ils venaient de conclure. */
  function reprendre(S) {
    if (S.rfa57) return false;
    S.rfa57 = 1;
    if (S.ph === 'intersaison') for (const p of S.P) if (p.rfaAn === S.yr && p.t >= 0 && !Eng.humain(S, p.t) && p.k?.an > 0 && Eng.ovr(p) >= PLANCHER_RFA) { const { sal, an } = p.k; attendre(S, p, sal, an); p.rfa.h = 0; }
    for (const p of S.P) delete p.rfaAn;
    return true;
  }

  /* ---------- Courbes de carrière ---------- */
  function courbes(S) {
    for (const p of S.P) {
      if (!p.virage) continue;
      if (p.t === S.me || (p.t >= 0 && Eng.ovr(p) >= 82)) Presse.note(S, p.virage > 0 ? `Éclosion : ${nom(p)} a franchi un palier pendant l’été.` : `${nom(p)} a perdu un pas : le déclin frappe plus tôt que prévu.`);
      delete p.virage;
    }
  }

  /* ---------- Un DG perd son emploi ----------
     Le rang final de chaque saison entre au dossier. Deux mauvaises saisons de suite, et le propriétaire peut trancher. */
  function noterSaison(S) { assurer(S); Eng.table(S).forEach((x, n) => { const g = S.dgs[x.t]; g.rangs = [...(g.rangs || []), n + 1].slice(-3); }); }
  function risque(S, t) {
    const g = S.dgs[t], n = S.teams.length, r = g.rangs || [], der = r.at(-1); let suite = 0; while (suite < r.length && r[r.length - 1 - suite] >= n - 9) suite++;
    if (!der || der < n - 9) return 0;
    if (suite < 2) return g.plan === 'course' && der > n - 5 ? .2 : 0; // il promettait la coupe et finit dans la cave
    return .3 + (suite > 2 ? .25 : 0) + (der > n - 4 ? .15 : 0) - (g.plan === 'reconstruction' && suite === 2 ? .15 : 0);
  }
  function changerDG(S) {
    const l = S.teams.map(t => t.id).filter(t => !Eng.humain(S, t)).map(t => ({ t, x: risque(S, t) })).filter(o => o.x > 0 && R() < o.x).sort((a, b) => b.x - a.x).slice(0, 4), faits = [];
    for (const { t } of l) {
      const g = S.dgs[t], ancien = nomDG(t, S), libres = S.dgLibres ||= [], pris = new Set([...S.teams.map(x => nomDG(x.id, S)), ...libres.map(x => x.nom)]);
      const neufs = RELEVE.concat(DGS).filter(n => !pris.has(n)), prets = libres.filter(x => x.yr !== S.yr), retour = prets.length && (R() < .3 || !neufs.length) ? prets[Math.floor(R() * prets.length)] : null;
      if (retour) libres.splice(libres.indexOf(retour), 1);
      const styles = Object.keys(STYLES).filter(s => s !== g.style), nom = retour?.nom || neufs[Math.floor(R() * neufs.length)] || ancien;
      S.dgs[t] = { style: retour && retour.style !== g.style ? retour.style : styles[Math.floor(R() * styles.length)], rancune: 0, nom, arr: S.yr };
      libres.push({ nom: ancien, style: g.style, de: S.teams[t].city, yr: S.yr }); if (libres.length > 6) libres.shift();
      faits.push({ t, ancien, nom, retour: retour?.de, rang: g.rangs.at(-1) });
    }
    return faits;
  }
  // Tu passes d'un club à l'autre : celui que tu quittes engage un DG, celui dont tu prends la place se cherche un poste
  function remplacer(S, pris, quitte) {
    assurer(S); const g = S.dgs[pris], libres = S.dgLibres ||= [], ancien = nomDG(pris, S), noms = new Set([...S.teams.map(x => nomDG(x.id, S)), ...libres.map(x => x.nom)]), neufs = RELEVE.concat(DGS).filter(n => !noms.has(n)), styles = Object.keys(STYLES);
    S.dgs[quitte] = { style: styles[Math.floor(R() * styles.length)], rancune: .06, nom: neufs[Math.floor(R() * neufs.length)] || ancien, arr: S.yr };
    libres.push({ nom: ancien, style: g.style, de: S.teams[pris].city, yr: S.yr }); if (libres.length > 6) libres.shift();
    delete S.planFort; planifier(S);
  }
  const PRESENTE = ['« Je n’ai rien contre toi, et rien pour toi. On part de zéro. »', '« Ce que mon prédécesseur pensait de toi, ça le regarde. Appelle-moi quand tu veux. »', '« J’arrive avec mes idées. Certains joueurs vont redevenir disponibles, d’autres non. »', '« Laisse-moi deux semaines pour lire mes dossiers, puis on se parle. »'];
  function annoncerDG(S, l) {
    if (!l.length) return;
    for (const x of l) {
      const club = S.teams[x.t].city, [style, texte] = STYLES[S.dgs[x.t].style];
      Presse.publier(S, { genre: 'Direction', titre: `${club} : ${x.nom} remplace ${x.ancien}`, corps: [`${x.ancien} paie pour une saison terminée au ${x.rang}e rang. ${x.nom} devient directeur général${x.retour ? `, après son passage à ${x.retour}` : ''}.`, `${style}. ${texte} Son plan : ${PLANS[S.dgs[x.t].plan || 'equilibre'][0].toLowerCase()}.`] });
    }
    const Co = typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js'), un = l[0], club = S.teams[un.t].city;
    for (const t of Eng.humains(S)) Eng.chez(S, t, () => Co.avis(S, `dgneuf:${S.yr}`, l.length > 1 ? `${l.length} clubs changent de DG` : `Nouveau DG à ${club}`, [...l.map(x => `${S.teams[x.t].city} : ${x.nom} remplace ${x.ancien}. ${STYLES[S.dgs[x.t].style][1]}`), 'Nouveau DG, nouvelle opinion sur les joueurs. Un refus de l’an passé peut devenir un oui, et les vieilles rancunes partent avec l’ancien.', `${un.nom} t’a laissé un mot : ${PRESENTE[Math.floor(alea(`${S.gid || ''}${S.yr}${un.nom}`) * PRESENTE.length)]}`]));
  }

  function intersaison(S) {
    assurer(S);
    const neufs = changerDG(S);
    S.dgs.forEach(g => { g.rancune = Math.max(0, g.rancune - .02); g.bon = Math.max(0, (g.bon || 0) - .02); g.envoyes = []; });
    Ri().ete(S); courbes(S); viser(S);
    for (const t of Eng.humains(S)) Eng.chez(S, t, () => (typeof Bilan !== 'undefined' ? Bilan : require('./bilan.js')).annuel(S));
    // Les clubs qui changent de cap l'annoncent
    const plans = planifier(S); annoncerDG(S, neufs);
    for (const c of plans.filter(c => c.t !== S.me && c.plan !== 'equilibre').slice(0, 3)) {
      const club = S.teams[c.t].city, rebatit = c.plan === 'reconstruction';
      Presse.publier(S, { genre: 'Dossier', titre: rebatit ? `${club} repart à neuf` : `${club} veut gagner maintenant`, corps: [rebatit ? `${nomDG(c.t, S)} confirme une reconstruction : les vétérans sont disponibles et les choix au repêchage, précieux.` : `${nomDG(c.t, S)} ne s’en cache plus : l’heure est venue de viser la coupe, quitte à sacrifier des choix.`] });
    }
  }

  /* ---------- Ton poste ---------- */
  function verifier(S) {
    if (S.ligue) return false; // dans une ligue à plusieurs, personne ne change de club
    if (S.congedie) return true;
    const bas = S.confiance <= (S.yr === 1 ? 6 : 15); // la première saison, on te laisse une chance
    // Un club reçu en reconstruction a droit à quelques saisons
    const Ve = typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js');
    if (Ve.enReconstruction(S)) return false;
    if (!bas || !((S.ph === 'season' && S.r >= 25) || S.ph === 'done')) return false;
    Eng.noterDg(S, -15, 'Congédié');
    // Un nom respecté attire un appel de plus
    const clubs = Eng.table(S).map(x => x.t).filter(t => t !== S.me).slice(Eng.reput(S) >= 55 ? -3 : -2).reverse();
    S.congedie = { clubs, de: S.me };
    Presse.publier(S, { genre: 'Propriétaire', titre: `Congédié : ${ville(S, S.me)} change de directeur général`, corps: ['La patience du propriétaire est épuisée. Deux clubs du bas du classement pourraient t’appeler.'] });
    return true;
  }
  /* Arriver après une saison jouée sans moi. Le bureau repart à neuf : rien de cette saison-là ne m'appartient. */
  function bilanClub(S, t) {
    const T = Eng.table(S), k = T.findIndex(x => x.t === t), x = T[k], serie = Eng.enSeries(S, t), ronde = (S.po || []).filter(r => r.some(s => s.a === t || s.b === t)).length;
    const hors = T.filter(z => !Eng.enSeries(S, z.t)).map(z => z.t).reverse(), l = Eng.roster(S, t).sort((a, b) => Eng.ovr(b) - Eng.ovr(a));
    return { rang: k + 1, w: x.w, l: x.l, o: x.o, pts: x.pts, serie, ronde, champ: S.champ === t, lot: hors.indexOf(t) + 1, prem: (S.choix || []).filter(c => c.an === S.yr && c.ronde === 1 && c.t === t).length, espace: C.espace(S, t), fins: l.filter(p => p.k?.an === 1 && !p.k.prol).length, as: l[0]?.i };
  }
  const parcours = x => x.champ ? 'champion de la ligue' : !x.serie ? 'hors des séries' : ['éliminé en première ronde', 'éliminé en deuxième ronde', 'éliminé en demi-finale', 'battu en finale'][x.ronde - 1] || 'éliminé en première ronde';
  function arriver(S, t, city, nick) {
    for (const k of Eng.BUREAU) delete S[k];
    S.news = [];
    const x = bilanClub(S, t); S.congedie = { clubs: [t] }; accepter(S, t); delete S.postes;
    if (city) S.teams[t].city = city; if (nick) S.teams[t].nick = nick;
    const rang = Eng.power(S).indexOf(t) + 1; S.confiance = 60; S.fans = 50; S.depart = { t, yr: S.yr + 1, rang };
    if (S.hist?.[0]?.yr === S.yr) Object.assign(S.hist[0], { my: x.rang, rec: `${x.w}-${x.l}-${x.o}`, pts: x.pts });
    const as = S.P[x.as], v = S.teams[t].city, fin = `${2025 + S.yr}-${2026 + S.yr}`;
    Presse.publier(S, { genre: 'Propriétaire', titre: `${v} a un nouveau directeur général`, corps: [`Le club change de patron après la saison ${fin}. Bilan laissé sur le bureau : ${x.w}-${x.l}-${x.o}, ${x.pts} points, ${x.rang === 1 ? '1er' : x.rang + 'e'} rang, ${parcours(x)}.`,
      as ? `Le meilleur joueur du club reste ${as.f} ${as.l}. ${x.fins > 1 ? `${x.fins} contrats finissent` : x.fins ? 'Un contrat finit' : 'Aucun contrat ne finit'} cet été.` : '', x.prem ? `Au repêchage, le club a ${x.prem > 1 ? `${x.prem} choix` : 'un choix'} de première ronde.` : 'Le club n’a pas de choix de première ronde au prochain repêchage.', 'Premiers dossiers : la loterie, le repêchage et le marché des agents libres.'].filter(Boolean) });
    return S;
  }
  function accepter(S, t) {
    if (!S.congedie?.clubs.includes(t)) return false;
    (S.postes ||= []).push({ t: S.me, jusqua: S.yr });
    S.me = t; S.congedie = null;
    Object.assign(S, { confiance: 58, fans: 48, offres: [], promesses: [], suivis: [], retro: [], mail: [], majeurs: [], indemnites: [], regain: 0, bal: [], hostiles: [], demandeAn: null, objAn: null, chambre: null });
    delete S.courrier; delete S.depart; delete S.rentree; delete S.vision; delete S.visionB;
    // Les finances repartent à neuf avec le nouveau club, dans le même mode
    if (S.fin) { const m = S.fveut || S.fin.mode; delete S.fin; if (m) S.fveut = m; }
    if (S.pers) { for (const k of ['chef', 'att', 'hum', 'interim', 'refus', 'conv', 'froid']) delete S.pers[k]; Object.assign(S.pers, { dits: [], chefs: [], cpt: {}, vu: {} }); (typeof Personnel !== 'undefined' ? Personnel : require('./personnel.js')).arriver(S); }
    for (const p of Eng.roster(S, t)) { delete p.demande; p.moral = 68; }
    S.capitaine = Eng.roster(S, t).sort((a, b) => b.age + Eng.ovr(b) - a.age - Eng.ovr(a))[0].i;
    Presse.note(S, `Nouveau départ avec les ${S.teams[t].nick} de ${ville(S, t)}.`);
    return true;
  }
  return { erreur, potVu, noterSaison, risque, remplacer, changerDG, retenir, dateDe, retenirRefus, souvenir, nego, niveau, noterNego, appelsNego, toucher, PLANS, planifier, planDe,  STYLES, DESCRIPTION, DGS, silence, nomDG, relation, LIEN, insulte, jour, assurer, siege, humeur, noter, compensation, choixRequis, viser, repondre, cibles, offrir, attendre, exigeFeuille, casseTete, gageDispo, feuilleDe, lendemain, tendance, heure, finirRfa, reprendre, PLANCHER_RFA, courbes, intersaison, verifier, accepter, arriver, bilanClub, parcours };
})();
if (typeof module !== 'undefined') module.exports = Carriere;
