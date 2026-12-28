/* Les entraîneurs-chefs : un système, de la patience (ou pas) avec les jeunes, des chouchous,
   et la porte de sortie. Aucun accès à la page. Les noms sont inventés. */
const Entraineurs = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const R = Math.random, pick = a => a[Math.floor(R() * a.length)];
  const c = (nom, fore, style, ment, phys, patience, salaire, mot) => ({ nom, fore, style, ment, phys, patience, salaire, mot });
  const BANC = [
    c('Gaétan Roy', 'eq', 'ctrl', 3, 3, 3, 2500, 'Un homme de structure, juste avec tout le monde.'),
    c('Pierre-Luc Simard', 'agr', 'vol', 4, 3, 4, 2200, 'Jeune, offensif, il donne des chances.'),
    c('Mario Lavigne', 'eq', 'ctrl', 3, 2, 5, 2000, 'Développe les jeunes et déteste les punitions.'),
    c('Yvon Drouin', 'trap', 'dump', 2, 4, 1, 3500, 'Vieille école : les vétérans d’abord.'),
    c('Serge Paradis', 'agr', 'dump', 3, 5, 2, 2800, 'Il veut que ça frappe.'),
    c('André Morency', 'trap', 'ctrl', 2, 2, 4, 2400, 'Patient, il gagne 2-1.'),
    c('Claude Bérubé', 'eq', 'vol', 4, 3, 2, 3000, 'Il raccourcit son banc dès que ça chauffe.'),
    c('Dany Lafrance', 'agr', 'ctrl', 5, 3, 3, 2600, 'Tout à l’attaque, tout le temps.'),
    c('Stéphane Guay', 'trap', 'dump', 1, 3, 2, 1800, 'Défense d’abord, le reste si on a le temps.'),
    c('Julien Bouchard', 'eq', 'ctrl', 3, 2, 5, 1600, 'Première chance dans la grande ligue.'),
    c('Martin Sauvé', 'agr', 'vol', 4, 4, 3, 3200, 'Un motivateur qui parle fort.'),
    c('Alain Thibault', 'eq', 'dump', 3, 4, 1, 3800, 'Une bague, une grosse tête et aucune patience.'),
    c('Robert Lemieux-Daigle', 'eq', 'ctrl', 1, 2, 1, 1500, 'Un système clair et peu de discours.'),
    c('Scott Halpern', 'agr', 'vol', 3, 5, 3, 1870, 'Il aime les longues possessions.'),
    c('Normand Corriveau', 'trap', 'dump', 5, 4, 5, 2240, 'Exigeant, mais il explique.'),
    c('Glen Forsyth', 'eq', 'vol', 2, 3, 2, 2610, 'Il mise sur la vitesse.'),
    c('Michel Aubry', 'agr', 'dump', 4, 2, 4, 2980, 'La défensive passe en premier.'),
    c('Dave Kowal', 'trap', 'ctrl', 1, 5, 1, 3350, 'Il donne de la corde à ses vedettes.'),
    c('Simon Trépanier', 'eq', 'dump', 3, 4, 3, 3720, 'Un système clair et peu de discours.'),
    c('Ron McAfee', 'agr', 'ctrl', 5, 3, 5, 1690, 'Il aime les longues possessions.'),
    c('Lars Ekdahl', 'trap', 'vol', 2, 2, 2, 2060, 'Exigeant, mais il explique.'),
    c('Pat Gilmore', 'eq', 'ctrl', 4, 5, 4, 2430, 'Il mise sur la vitesse.'),
    c('Denis Lachance', 'agr', 'vol', 1, 4, 1, 2800, 'La défensive passe en premier.'),
    c('Kirk Wilmot', 'trap', 'dump', 3, 3, 3, 3170, 'Il donne de la corde à ses vedettes.'),
    c('Jake Ferris', 'eq', 'vol', 5, 2, 5, 3540, 'Un système clair et peu de discours.'),
    c('Benoît Sirois', 'agr', 'dump', 2, 5, 2, 1510, 'Il aime les longues possessions.'),
    c('Todd Marchetti', 'trap', 'ctrl', 4, 4, 4, 1880, 'Exigeant, mais il explique.'),
    c('Mika Salonen', 'eq', 'dump', 1, 3, 1, 2250, 'Il mise sur la vitesse.'),
    c('Gilles Tremblay-Roy', 'agr', 'ctrl', 3, 2, 3, 2620, 'La défensive passe en premier.'),
    c('Craig Stanton', 'trap', 'vol', 5, 5, 5, 2990, 'Il donne de la corde à ses vedettes.'),
    c('Victor Goulet', 'eq', 'ctrl', 2, 4, 2, 3360, 'Un système clair et peu de discours.'),
    c('Hank Voss', 'agr', 'vol', 4, 3, 4, 3730, 'Il aime les longues possessions.'),
    c('Sylvain Dubé', 'trap', 'dump', 1, 2, 1, 1700, 'Exigeant, mais il explique.'),
    c('Pavel Horak', 'eq', 'vol', 3, 5, 3, 2070, 'Il mise sur la vitesse.'),
    c('Rob Kinsella', 'agr', 'dump', 5, 4, 5, 2440, 'La défensive passe en premier.'),
    c('Marie-Ève Plante', 'trap', 'ctrl', 2, 3, 2, 2810, 'Elle donne de la corde à ses vedettes.'),
    c('Doug Ferland', 'eq', 'dump', 4, 2, 4, 3180, 'Un système clair et peu de discours.'),
    c('Anders Holm', 'agr', 'ctrl', 1, 5, 1, 3550, 'Il aime les longues possessions.'),
    c('Luc Bergeron-Côté', 'trap', 'vol', 3, 4, 3, 1520, 'Exigeant, mais il explique.'),
    c('Ken Abbott', 'eq', 'ctrl', 5, 3, 5, 1890, 'Il mise sur la vitesse.'),
    c('Ismaël Nadon', 'agr', 'vol', 2, 2, 2, 2260, 'La défensive passe en premier.'),
    c('Troy Manning', 'trap', 'dump', 4, 5, 4, 2630, 'Il donne de la corde à ses vedettes.'),
    // Avec eux, la liste a le même mélange d'origines que les directeurs généraux de la ligue (Carriere.DGS)
    c('Bill Harkness', 'eq', 'dump', 3, 3, 2, 2400, 'La défensive passe en premier.'),
    c('Laura Pemberton', 'agr', 'vol', 4, 3, 4, 2600, 'Elle mise sur la vitesse.'),
    c('Marcus Boateng', 'eq', 'ctrl', 3, 3, 4, 2350, 'Il aime les longues possessions.'),
    c('Keith Donnelly', 'agr', 'dump', 3, 5, 2, 2150, 'Il veut que ça frappe.'),
    c('Ted Yamada', 'trap', 'ctrl', 3, 2, 4, 1950, 'Un système clair et peu de discours.'),
    c('Colleen Barrett', 'agr', 'dump', 3, 5, 1, 3800, 'Elle veut que ça frappe.'),
    c('Nick Stavros', 'trap', 'dump', 2, 4, 2, 2700, 'Exigeant, mais il explique.'),
    c('Grant Ferguson', 'eq', 'ctrl', 4, 3, 3, 3720, 'Il donne de la corde à ses vedettes.'),
    c('Raj Dhaliwal', 'agr', 'vol', 4, 2, 4, 2050, 'Il mise sur la vitesse.'),
    c('Steph Kozlowski', 'eq', 'ctrl', 3, 2, 3, 3050, 'Elle aime les longues possessions.'),
    c('Darnell Hughes', 'agr', 'ctrl', 4, 4, 3, 2620, 'Il mise sur la vitesse.'),
    c('Wayne Tillman', 'trap', 'dump', 2, 5, 1, 2900, 'La défensive passe en premier.'),
    c('Megan Ashworth', 'agr', 'vol', 5, 2, 5, 1750, 'Elle donne de la corde à ses vedettes.'),
    c('Rick Sandoval', 'eq', 'vol', 3, 3, 3, 2300, 'Exigeant, mais il explique.'),
    c('Cam Redfern', 'trap', 'ctrl', 2, 3, 4, 1850, 'Un système clair et peu de discours.'),
    c('Joan Mulvaney', 'eq', 'dump', 4, 3, 1, 2550, 'Elle raccourcit son banc dès que ça chauffe.'),
    c('Henrik Sandell', 'eq', 'ctrl', 3, 2, 4, 2450, 'Il aime les longues possessions.'),
    c('Timo Karvonen', 'trap', 'ctrl', 2, 3, 3, 2100, 'Patient, il gagne 2-1.'),
    c('Astrid Fossum', 'eq', 'ctrl', 3, 2, 5, 1600, 'Elle laisse les jeunes apprendre de leurs erreurs.'),
    c('Jiri Vanek', 'trap', 'vol', 3, 4, 2, 2800, 'Exigeant, mais il explique.'),
    c('Lena Brunner', 'eq', 'ctrl', 3, 3, 3, 2980, 'Elle prépare chaque match dans le détail.'),
    c('Marek Dolezal', 'agr', 'ctrl', 4, 3, 4, 1700, 'Il donne de la corde à ses vedettes.'),
  ];
  // Au départ d'une partie, qui remplace l'entraîneur du même rang : les bancs ont ainsi le même mélange que les bureaux des DG
  const DEPART = { 5: 42, 7: 43, 9: 60, 11: 47, 16: 62, 18: 49, 22: 61, 28: 52 };
  const SYSTEME = ['fore', 'style', 'ment', 'phys'];
  // Les adjoints montés derrière un banc portent un numéro à partir de 1000 (S.bancX)
  const par = (S, i) => i >= 1000 ? S.bancX?.[i - 1000] || BANC[0] : BANC[i];
  // Une entraîneuse : son genre, ou son portrait (« Elle… », « She… » en anglais), ou le prénom des nouveaux venus
  const femme = k => k?.g === 'f' || /^(Elle|She) /.test(k?.mot || '') || /^(Émilie|Audrey|Ingrid) /.test(k?.nom || '');
  const parNom = (S, nom) => [...BANC, ...(S.bancX || [])].find(k => k.nom === nom);
  const titre = k => femme(k) ? 'Entraîneuse-chef' : 'Entraîneur-chef';
  const coach = (S, t = S.me) => par(S, S.bancs[t]);
  const Pers = () => typeof Personnel !== 'undefined' ? Personnel : require('./personnel.js');
  /* Cinq habiletés sur 20, tirées du profil et du salaire (un entraîneur cher est généralement meilleur,
     avec des aubaines et des déceptions). Fixes : rien à sauvegarder, les parties en cours les ont aussi. */
  const HABILETES = [['att', 'Attaque'], ['def', 'Défense'], ['spe', 'Unités spéciales'], ['dev', 'Développement'], ['mot', 'Motivation']];
  function notes(k) {
    if (k.notes) return { ...k.notes };
    const i = BANC.indexOf(k), base = 10 + (k.salaire - 1500) / 2300 * 6, alea = n => ((i * 37 + n * 53 + i * n * 11) % 7) - 3;
    const biais = [(k.ment - 3) * 1.2, (3 - k.ment) * 1.2 + (k.fore === 'trap' ? 1.5 : 0), k.style === 'ctrl' ? 1 : 0, (k.patience - 3) * 1.6, (k.phys - 3) * .7];
    return Object.fromEntries(HABILETES.map(([c], n) => [c, Math.max(6, Math.min(20, Math.round(base + biais[n] + alea(n))))]));
  }
  // La cote globale, sur la même échelle que celle des joueurs
  const cote = k => { const v = Object.values(notes(k)); return Math.round(40 + v.reduce((a, b) => a + b, 0) / v.length * 3); };
  // Deux préférés par club : des joueurs d'expérience, sauf chez les coachs patients
  function favoris(S, t) {
    const k = coach(S, t), r = Eng.roster(S, t).filter(p => p.p !== 'G').sort((a, b) => (k.patience >= 4 ? a.age - b.age : b.age - a.age) || Eng.ovr(b) - Eng.ovr(a));
    return r.slice(0, 2).map(p => p.i);
  }
  function marquer(S) {
    S.P.forEach(p => { delete p.chouchou; delete p.froid; });
    S.teams.forEach(t => favoris(S, t.id).forEach(i => S.P[i].chouchou = true));
  }
  function assurer(S) {
    S.indemnites ||= [];
    // Une embauche faite l'été notait la fiche du club de l'an passé : la nouvelle saison part de zéro
    if (S.debCoach && S.bancs) for (const x of Eng.table(S)) { const b = S.debCoach[x.t]; if (b && (b.w > x.w || b.l > x.l || b.o > x.o)) delete S.debCoach[x.t]; }
    if (S.bancs) return S;
    S.bancs = S.teams.map((t, i) => DEPART[i] ?? i);
    marquer(S);
    return S;
  }
  // Combien d'éléments du plan du DG correspondent au système du coach (0 à 4)
  const accord = (S, t = S.me) => { const k = coach(S, t), T = S.teams[t].T; return SYSTEME.filter(x => typeof k[x] === 'number' ? Math.abs(k[x] - T[x]) < 1 : k[x] === T[x]).length; };
  const appliquer = S => { const k = coach(S); SYSTEME.forEach(x => S.teams[S.me].T[x] = k[x]); };
  /* La fiche d'un entraîneur dans ta partie. La saison en cours se lit au classement, moins ce que le club
     avait déjà au moment de son arrivée ; les saisons passées s'additionnent à l'entre-saison. */
  function saison(S, t) {
    if (S.ph === 'intersaison') return { w: 0, l: 0, o: 0 }; // L'an passé est déjà à la fiche, la nouvelle saison n'a pas commencé
    const x = Eng.table(S).find(z => z.t === t), b = S.debCoach?.[t] || { w: 0, l: 0, o: 0 };
    return { w: x.w - b.w, l: x.l - b.l, o: x.o - b.o };
  }
  function fiche(S, i) {
    const t = S.bancs.indexOf(i), p = S.fiches?.[i] || { w: 0, l: 0, o: 0, an: 0, coupes: 0 }, c = t < 0 ? { w: 0, l: 0, o: 0 } : saison(S, t);
    return { saison: c, carriere: { w: p.w + c.w, l: p.l + c.l, o: p.o + c.o }, an: p.an, coupes: p.coupes };
  }
  // Ferme le passage d'un entraîneur sur un banc : ses matchs vont à sa fiche
  function archiver(S, t, complete) {
    const c = saison(S, t), p = (S.fiches ||= {})[S.bancs[t]] ||= { w: 0, l: 0, o: 0, an: 0, coupes: 0 };
    p.w += c.w; p.l += c.l; p.o += c.o;
    if (complete) { p.an++; if (S.champ === t) p.coupes++; }
  }
  const libres = S => [...BANC.map((k, i) => i), ...(S.bancX || []).map((k, i) => k.libre ? i + 1000 : -1)].filter(i => i >= 0 && !S.bancs.includes(i) && !S.chefsPartis?.includes(i));
  function congedier(S, i) {
    if (!libres(S).includes(i)) return { ok: false, raison: 'Cet entraîneur n’est pas disponible.' };
    return remplacer(S, i);
  }
  function remplacer(S, i) {
    const ancien = coach(S), ix = S.bancs[S.me], c = S.pers?.chef?.i === ix ? S.pers.chef : null;
    (typeof Relations !== 'undefined' ? Relations : require('./relations.js')).departCoach(S);
    if (S.pers) Pers().departChef(S, ix, c); else S.indemnites.push({ nom: ancien.nom, salaire: ancien.salaire, an: 2 });
    archiver(S, S.me);
    const x = Eng.table(S).find(z => z.t === S.me); (S.debCoach ||= {})[S.me] = S.ph === 'intersaison' ? { w: 0, l: 0, o: 0 } : { w: x.w, l: x.l, o: x.o };
    S.bancs[S.me] = i; S.regain = 10;
    S.confiance = Math.max(0, (S.confiance ?? 60) - 4);
    marquer(S);
    return { ok: true, ancien: ancien.nom, neuf: par(S, i).nom };
  }
  // Un club change de banc sans indemnité pour toi : un autre club, ou l'entre-saison
  function changer(S, t, i) {
    archiver(S, t); const x = Eng.table(S).find(z => z.t === t); (S.debCoach ||= {})[t] = x && S.ph !== 'intersaison' ? { w: x.w, l: x.l, o: x.o } : { w: 0, l: 0, o: 0 };
    S.bancs[t] = i; marquer(S);
  }
  const du = S => (S.indemnites || []).reduce((s, x) => s + x.salaire, 0);
  // Après une journée : le regain s'use, les jeunes cloués au banc le prennent mal
  function apres(S, matchs) {
    assurer(S);
    const b = (matchs || []).find(z => z.h === S.me || z.a === S.me);
    if (b && S.regain) S.regain--;
    limogerIA(S);
  }
  /* Les autres clubs aussi perdent patience : en milieu de saison, un club en queue de peloton change d'entraîneur. */
  const AU_PLUS = 4;
  function limogerIA(S) {
    if (S.ph !== 'season' || S.r < 20 || S.r > 68) return null;
    if (S.limoges?.an !== S.yr) S.limoges = { an: S.yr, l: [] };
    if (S.limoges.l.length >= AU_PLUS || R() >= .04) return null;
    const t = pick(Eng.table(S).slice(-8).map(x => x.t).filter(t => !Eng.humain(S, t) && !S.limoges.l.includes(t))), dispo = libres(S);
    if (t === undefined || !dispo.length) return null;
    const vieux = S.bancs[t], ancien = coach(S, t), i = pick(dispo), x = Eng.table(S).find(z => z.t === t);
    archiver(S, t); (S.debCoach ||= {})[t] = { w: x.w, l: x.l, o: x.o };
    S.bancs[t] = i; S.limoges.l.push(t); marquer(S);
    if (S.pers) { Pers().chefBouge(S, vieux, t, 'congedie'); Pers().chefBouge(S, i, t, 'engage'); }
    const Pr = typeof News !== 'undefined' ? News : require('./news.js'), ville = S.teams[t].city;
    Pr.publier(S, { genre: 'Congédiement', titre: `${ville} congédie ${ancien.nom}`, corps: [`Avec une fiche de ${x.w}-${x.l}-${x.o}, la direction de ${ville} a tranché : ${ancien.nom} n’est plus ${femme(ancien) ? 'l’entraîneuse-chef' : 'l’entraîneur-chef'}.`, `${par(S, i).nom} prend la relève dès maintenant.`, `${ancien.nom} est disponible pour les clubs qui cherchent un entraîneur.`] });
    return { t, ancien: ancien.nom };
  }
  function intersaison(S) {
    assurer(S);
    for (const t of S.teams) archiver(S, t.id, true);
    S.debCoach = Object.fromEntries(Eng.table(S).map(x => [x.t, { w: x.w, l: x.l, o: x.o }]));
    (typeof Retraite !== 'undefined' ? Retraite : require('./retraite.js')).chefs(S);
    S.debCoach = {};
    // Un bon développeur fait progresser les jeunes
    const k = coach(S);
    const chance = (notes(k).dev - 10) * .05;
    for (const p of Eng.roster(S, S.me)) if (p.age <= 22 && p.pot > Eng.ovr(p) && R() < chance) p.a = p.a.map(x => R() < .6 ? Math.min(20, x + 1) : x);
    S.indemnites.forEach(x => x.an--); S.indemnites = S.indemnites.filter(x => x.an > 0);
    // Les clubs qui ont fini derniers changent de coach
    const dernier = Eng.table(S).at(-1)?.t;
    if (dernier !== undefined && !Eng.humain(S, dernier)) { const v = S.bancs[dernier]; S.bancs[dernier] = pick(libres(S)); if (S.pers) { Pers().chefBouge(S, v, dernier, 'congedie'); Pers().chefBouge(S, S.bancs[dernier], dernier, 'engage'); } }
    if (S.pers) Pers().intersaison(S);
    marquer(S);
  }
  return { BANC, femme, parNom, titre, SYSTEME, HABILETES, notes, cote, fiche, coach, par, remplacer, changer, assurer, marquer, accord, appliquer, libres, congedier, du, apres, limogerIA, intersaison };
})();
if (typeof module !== 'undefined') module.exports = Entraineurs;
