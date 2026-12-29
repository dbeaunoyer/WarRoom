/* Fabriqué par outils/anglais.js à partir de src/draft.js : ne pas modifier ici. */
/* Repêchage, choix et espoirs. Aucun accès à la page.
   Un espoir a t = -3 et `droits` = l'équipe qui détient ses droits. */
const Repechage = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const C = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
  const R = Math.random, ri = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = a => a[Math.floor(R() * a.length)];
  const RONDES = 7, ANNEES = 3, FIN_DROITS = 23;
  // Valeur d'échange d'un choix, dans la même unité que la valeur d'un joueur
  const VALEURS = [7, 2.6, 1.5, 1, .7, .5, .4];
  // Un défenseur pour deux attaquants, comme dans un alignement. Avec plus, la ligue déborde de bons défenseurs après quelques années
  const POSITIONS = ['C', 'C', 'LW', 'LW', 'RW', 'RW', 'D', 'D', 'D', 'G'];

  const REGIONS = ['Quebec', 'Ontario and West', 'United States', 'Europe'];
  const Dp = typeof Depistage !== 'undefined' ? Depistage : require('./depistage.js');
  const MAX_SUIVIS = 5, TAILLE = RONDES * 32 + 20;

  // S.suivis ne garde que des espoirs. Les anciennes parties y mêlaient les retours sur les échanges, ce qui faisait planter le dépistage.
  function separer(S) {
    S.suivis ||= [];
    const retours = S.suivis.filter(x => typeof x === 'object' && x);
    if (retours.length) (S.retro ||= []).push(...retours);
    if (S.suivis.some(x => !S.P[x])) S.suivis = S.suivis.filter(x => S.P[x]);
  }
  /* La cuvée du prochain repêchage existe dès le début de la saison, pour pouvoir la dépister. */
  // Les parties commencées avant la 3.39 : la plupart des espoirs étaient déjà rendus à leur maximum
  function marges(S) {
    if (S.potE) return; S.potE = 1;
    for (const p of S.P) if (p.t === -3 && p.age <= 20 && p.pot < 74) p.pot = Math.max(Math.round(Eng.ovr(p) + 2 + 5 * R()), Math.min(76, p.pot + Math.round((74 - p.pot) * .5 * (.5 + R()))));
  }
  function preparer(S) {
    marges(S); Dp.assurer(S);
    // Les espoirs d'une partie commencée avant le dépistage par ville
    if (S.classe) for (const i of S.classe) S.P[i].lieu ??= Dp.tirerLieu();
    separer(S);
    if (S.classe || !(S.ph === 'season' || S.ph === 'done') || (S.anRep ?? 0) >= S.yr) return;
    S.classe = []; S.carnets = S.yr; // cette saison-ci, chaque dépisteur tient son carnet
    const c = CUVEES[tirerCuvee(S)];
    for (let i = 0; i < TAILLE; i++) { const [, base, large] = c.find(x => i < x[0]); S.classe.push(espoir(S, base + R() * large).i); }
    // L'année d'une vedette, tout le monde la voit
    if (S.cuvee === 'vedette') { const p = S.P[S.classe[0]]; p.pot = Math.max(p.pot, ri(91, 95)); p.cen = 4; }
    centrale(S);
  }
  /* Une cuvée ne ressemble pas à l'autre. Par tranche : jusqu'à quel rang, le talent de base et l'écart. */
  const CUVEES = {
    normale: [[3, 8.8, 1.8], [10, 7.5, 1.8], [999, 4.5, 3]],
    garnie: [[4, 9.2, 1.8], [16, 7.9, 1.8], [64, 5.8, 3], [999, 4.7, 3]],
    mince: [[3, 8, 1.6], [8, 6.9, 1.6], [999, 4.1, 2.8]],
    deuxRondes: [[3, 8.8, 1.8], [14, 7.6, 1.8], [64, 6.2, 2.6], [999, 3.6, 2.4]],
    vedette: [[1, 10.8, .6], [10, 7.2, 1.8], [999, 4.4, 3]],
    profonde: [[10, 7.4, 1.6], [999, 5.1, 3]],
  };
  // Jamais deux fois de suite le même profil, sauf une année ordinaire
  function tirerCuvee(S) {
    const l = ['normale', 'normale', 'normale', 'garnie', 'mince', 'deuxRondes', 'vedette', 'profonde'].filter(x => x === 'normale' || x !== S.cuvee);
    return S.cuvee = pick(l);
  }
  /* Une journée de dépistage : on apprend sur les espoirs des villes où sont les dépisteurs,
     un peu sur ceux du même pays, et les joueurs suivis avancent plus vite. */
  /* Les premiers matchs apprennent beaucoup, les suivants de moins en moins : même avec dix dépisteurs, un espoir ordinaire
     garde sa part d'inconnu jusqu'au repêchage. Suivre un joueur (l'étoile) est ce qui le fait vraiment connaître. */
  const apprendre = (vu, g, suivi) => { const r = Math.min(1, (100 - vu) / 80); return Math.min(100, vu + g * r ** 3 + (suivi ? 1.2 * r : 0)); };
  function depister(S) {
    preparer(S);
    if (!S.classe) return;
    const rangs9 = rangs(S); Dp.gerer(S, p => 1 / (1 + rangs9.get(p.i) / 20), p => connu(S, p));
    const gain = Dp.journee(S);
    for (const i of S.classe) {
      const p = S.P[i];
      p.vu = apprendre(p.vu || 0, gain(p.lieu) + .05, S.suivis.includes(i)); gain.noter(p);
    }
  }
  function suivre(S, i) {
    preparer(S);
    if (S.suivis.includes(i)) { S.suivis = S.suivis.filter(x => x !== i); return { ok: true }; }
    if (S.suivis.length >= MAX_SUIVIS) return { ok: false, raison: `You can track ${((n,m)=>n+" "+(+n===1?m:m+"s"))(MAX_SUIVIS,'player')} at a time.` };
    S.suivis.push(i);
    return { ok: true };
  }
  // Ce que tu sais d'un espoir, de 0 à 1. Tes propres espoirs se dévoilent avec les années.
  const connu = (S, p) => Math.min(1, Math.max((p.vu || 0) / 100, p.droits === S.me ? .6 + .2 * Math.max(0, p.age - 18) : 0));
  const PROJ = [[88, 'future star'], [82, 'top line'], [76, 'top 6'], [70, 'role player'], [0, 'barely a big leaguer']];
  const PROJ_D = [[88, 'future star'], [82, 'top pair'], [76, 'top 4'], [70, 'third pair'], [0, 'barely a big leaguer']];
  const PROJ_G = [[88, 'elite goalie'], [82, 'number one'], [76, 'possible starter'], [70, 'backup'], [0, 'barely a big leaguer']];
  const MURIT = [[76, 'ready to play now'], [68, 'one or two seasons away'], [0, 'long-term project']];
  // Au repêchage, on choisit un avenir : ce qu'il vaut déjà à 18 ans ne fait que départager deux espoirs voisins
  const PRET = .1, Ca = () => typeof Carriere !== 'undefined' ? Carriere : require('./carriere.js');
  const mot = (table, x) => table.find(t => x >= t[0])[1];
  // Hasard stable : le même dépisteur redit la même chose du même joueur
  const fige = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
  const PHRASES = ['I’m betting big on him.', 'He leaves me wanting more.', 'The skating doesn’t lie.', 'He disappears in big games.', 'A competitor.', 'Needs another look before deciding.', 'The tools are there, the consistency less so.'];
  /* Ce que chaque dépisteur pense d'un espoir. Personne ne parle d'un joueur qu'il n'a pas vu. L'erreur de chacun lui appartient :
     petite s'il a l'œil, s'il connaît le pays et la position, et s'il l'a vu souvent. */
  const commune = (p, flou) => (p.err || 0) * Math.max(.2, flou);
  function opinions(S, p, flou) {
    return Dp.temoins(S, p).map(({ s, n, cr }) => {
      const z = fige(p.i, s.id ?? 0) - fige(p.i + 41, (s.id ?? 0) + 17), e = z * 13 / Dp.justesse(s, p) * (1 + 1.2 * (1 - Math.min(1, n / 60)));
      return { s, n, cr, e, vu: p.pot + commune(p, flou) + e, w: n * Dp.justesse(s, p) ** 2 };
    });
  }
  // L'erreur de ta propre évaluation : la rumeur, puis la moyenne de tes dépisteurs, les plus crédibles d'abord
  function erreur(S, p, l) {
    const k = connu(S, p), flou = 1 - k; l ||= opinions(S, p, flou);
    const e = l.length ? commune(p, flou) + l.reduce((t, x) => t + x.w * x.e, 0) / l.reduce((t, x) => t + x.w, 0) * (1 - flou * .5) : (p.err || 0) * Math.max(.35, flou);
    // Ton recruteur-chef garde un œil sur la centrale, surtout pour un joueur que tes gens n'ont presque pas vu
    const w = p.droits !== undefined ? 1 : Math.min(1, k / .45) * .78; return e * w + (p.cen || 0) * (1 - w);
  }
  // Fin du repêchage : les carnets se ferment. Mes choix gardent l'avis de chacun (p.avi) et la même évaluation que ce jour-là
  function classer(S, miens) {
    for (const p of miens) {
      const l = opinions(S, p, 1 - connu(S, p)).slice(0, 3), e = erreur(S, p); if (!l.length) continue;
      p.avi = l.map(x => [x.s.id ?? 0, x.s.nom, Math.round(x.vu), Dp.matchs(x.n), Math.round(x.cr * 100) / 100]); p.err = Math.round(e / .4 * 10) / 10;
    }
    Dp.bilanParis(S, (S, p) => opinions(S, p, 1 - connu(S, p)), central);
  }
  const phrase = (table, p, id, vu) => `${PHRASES[Math.floor(fige(p.i + 9, id) * PHRASES.length)]} I see him as ${mot(table, vu) === 'barely a big leaguer' ? 'struggling to break through' : 'like ' + mot(table, vu)}.`;
  /* L'évaluation de tes dépisteurs : des impressions, qui se précisent mais peuvent se tromper jusqu'au bout. */
  function rapport(S, p) {
    const k = connu(S, p), flou = 1 - k, l = opinions(S, p, flou), err = erreur(S, p, l);
    // La semaine du repêchage (combine, entrevues, débats) corrige ta propre évaluation
    const pot = p.pot + err + (S.semaine?.an === S.yr ? S.semaine.aj[p.i] || 0 : 0), niveau = Eng.ovr(p) + err * .4;
    const table = p.p === 'G' ? PROJ_G : p.p === 'D' ? PROJ_D : PROJ;
    const haut = mot(table, pot + 7 * flou), bas = mot(table, pot - 7 * flou);
    const tri = p.a.map((v, i) => [v, (p.p === 'G' ? Eng.GK : Eng.SK)[i]]).sort((a, b) => b[0] - a[0]);
    // Une fois repêché, l'avis du jour reste au dossier (p.avi)
    const avis = l.length ? k < .15 ? [] : l.slice(0, 3).map(x => ({ id: x.s.id ?? 0, nom: x.s.nom, vu: x.vu, n: Dp.matchs(x.n), cr: x.cr, texte: phrase(table, p, x.s.id ?? 0, x.vu) }))
      : (p.avi || []).map(([id, nom, vu, n, cr]) => ({ id, nom, vu, n, cr, texte: phrase(table, p, id, vu) }));
    return {
      connu: k, estime: pot + niveau * PRET, avis,
      potentiel: haut === bas ? haut : `${bas} to ${haut}`, niveau: k < .15 ? 'little seen' : mot(MURIT, niveau),
      forces: k >= .35 ? tri.slice(0, 3).map(x => x[1]) : [], faiblesses: k >= .6 ? tri.slice(-2).map(x => x[1]) : [],
    };
  }
  // Le mot du recruteur-chef : rien que ce que le rapport et l'entrevue permettent de savoir. `x` : le profil de la salle.
  function motChef(S, p, x) {
    const r = rapport(S, p), nom = p.l, pige = (l, sel) => l[Math.floor(fige(p.i + sel, 3) * l.length)];
    const liste = l => l.join(', ').toLowerCase(), note = t => t.charAt(0).toLowerCase() + t.slice(1);
    const blesse = !/^Aucune/.test(x.sante), doute = !!x.doute;
    const risques = (r.connu < .35 ? 2 : r.connu < .6 ? 1 : 0) + (blesse ? 1 : 0) + (doute ? 1 : 0), risque = risques >= 3 ? 'high' : risques ? 'moyen' : 'faible';
    const arrivee = { 'ready to play now': 'this fall', 'one or two seasons away': '1 to 2 years', 'long-term project': '3 years or more' }[r.niveau] || 'too early to say';
    const rang = (S.rep ? disponibles(S) : S.classe.map(i => S.P[i])).map(q => rapport(S, q).estime).filter(e => e > r.estime).length;
    const avis = r.connu < .15 ? 'needs another look' : rang === 0 ? 'take him' : rang < 5 ? 'in my top group' : 'there’s better';
    const phrases = [];
    if (r.connu < .15) phrases.push(pige([`${nom}, I’ve seen him too little to commit.`, `Honestly, we have almost nothing on ${nom}.`], 1), `Word is his profile is “${r.potentiel},” but I wouldn’t put my name on it.`);
    else {
      phrases.push(avis === 'take him' ? pige([`${nom} is the one I’d take.`, `My first name on the board is ${nom}.`], 1) : avis === 'there’s better' ? pige([`${nom} is fine, but there’s better left on the board.`, `I wouldn’t fight for ${nom} at this spot.`], 1) : pige([`${nom} is in my small top group.`, `I’d be comfortable with ${nom}.`], 1));
      phrases.push(`My projection: ${r.potentiel}.`);
      if (r.forces.length) phrases.push(`His strengths: ${liste(r.forces)}.`);
      phrases.push(r.faiblesses.length ? `To work on before moving up: ${liste(r.faiblesses)}.` : 'I haven’t seen him enough to pin down his weaknesses.');
    }
    phrases.push(x.entrevue);
    if (blesse) phrases.push(`On the medical side: ${note(x.sante)}`);
    if (r.connu >= .15) phrases.push(r.niveau === 'ready to play now' ? 'He could battle for a spot at the next camp.' : r.niveau === 'long-term project' ? 'You’ll need patience: if you want help right away, he’s not your guy.' : 'Give him time to mature before counting on him.');
    return { texte: phrases.join(' '), avis, risque, arrivee };
  }
  // Le classement public de la centrale : utile, mais imparfait. Les autres équipes s'y fient.
  const Br = () => typeof Bruit !== 'undefined' ? Bruit : require('./bruit.js');
  const central = p => p.pot + (p.cen || 0) + Eng.ovr(p) * PRET;
  /* La liste d'un autre club : ses propres dépisteurs ont vu les meilleurs, la centrale ne l'influence qu'un peu.
     Toujours la même opinion pour le même DG. */
  const avisClub = (S, t, p) => p.pot + Ca().erreur(S, t, p) * 2.2 + (p.cen || 0) * .35 + Eng.ovr(p) * PRET;
  const tableau = (S, t, l) => l.map(p => [p, avisClub(S, t, p)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  const rangs = S => new Map((S.classe || S.rep?.classe || []).slice().sort((a, b) => central(S.P[b]) - central(S.P[a])).map((i, n) => [i, n + 1]));

  /* Les bulletins de la centrale : octobre, novembre, janvier et mars. Entre deux, les espoirs montent et descendent. */
  const BULLETINS = [0, 45, 100, 165];
  function centrale(S) {
    if (S.ph !== 'season' || !S.classe) return null;
    const n = BULLETINS.filter(d => S.d >= d).length, vieux = S.centrale?.yr === S.yr ? S.centrale : null;
    if (vieux && vieux.n >= n) return vieux;
    const avant = rangs(S);
    if (vieux) for (const i of S.classe) S.P[i].cen = cent((S.P[i].cen || 0) + (R() - R()) * 4);
    const apres = rangs(S), l = [...S.classe].sort((a, b) => apres.get(a) - apres.get(b));
    // Le top 5, avec le rang d'avant pour dire qui monte et qui descend
    const chute = vieux ? vieux.top.map(x => x[0]).filter(i => apres.get(i) > 5).map(i => [i, apres.get(i)]) : [];
    // La centrale révise sa lecture au plus une fois par saison
    const lu = lireCuvee(S, l), type = vieux?.revu ? vieux.type : lu;
    return S.centrale = { yr: S.yr, n, type, avant: vieux?.type, revu: !!vieux && (vieux.revu || lu !== vieux.type), top: l.slice(0, 5).map(i => [i, vieux ? avant.get(i) : null]), chute, pos: accent(l.slice(0, 32).map(i => S.P[i].p)) };
  }
  // Ce que vaut vraiment la cuvée, tranche par tranche, dans l'ordre de la centrale
  function lireCuvee(S, l) {
    const moy = (a, b) => { const x = l.slice(a, b); return x.reduce((s, i) => s + S.P[i].pot, 0) / x.length; };
    const tete = moy(0, 5), ronde1 = moy(5, 32), ronde2 = moy(32, 64), reste = moy(64, l.length), pot = n => S.P[l[n]].pot;
    if (pot(0) >= 88 && pot(0) - Math.max(pot(1), pot(2), pot(3), pot(4)) >= 6) return 'vedette';
    if (reste < 64.8 && ronde1 >= 74.1) return 'deuxRondes';
    if (reste < 64.8) return 'mince';
    if (tete >= 81.2 && ronde1 >= 75.6 && ronde2 >= 72.2) return 'garnie';
    if (reste >= 66.5 && ronde1 >= 73.8) return 'profonde';
    return 'normale';
  }
  function accent(pos) {
    const n = x => pos.filter(p => x.includes(p)).length;
    return n(['G']) >= 6 ? 'gardiens' : n(['D']) >= 16 ? 'defenseurs' : n(['D']) <= 7 ? 'attaquants' : n(['C']) >= 10 ? 'centres' : null;
  }
  // La projection publique d'un espoir : ce que la centrale en pense, erreurs comprises
  const projection = p => mot(p.p === 'G' ? PROJ_G : p.p === 'D' ? PROJ_D : PROJ, Math.min(95, p.pot + (p.cen || 0) * .25));

  /* Potentiel des joueurs actifs : la cote qu'ils peuvent encore atteindre. Il reste de la marge surtout aux jeunes. */
  function potentiels(S) {
    separer(S);
    let n = 0;
    for (const p of S.P) if ((p.t >= -1 || p.t === -4) && p.pot === undefined) {
      const marge = p.age <= 21 ? ri(3, 14) : p.age <= 24 ? ri(1, 9) : p.age <= 27 ? ri(0, 4) : 0;
      p.pot = Math.max(Eng.ovr(p), Math.min(97, Eng.ovr(p) + marge)); n++;
    }
    return n;
  }
  // Passé 27 ans, un joueur a donné ce qu'il avait à donner
  const plafondJoueur = p => p.age < 28 ? Math.max(p.pot || 0, Eng.ovr(p)) : Eng.ovr(p);
  const Po = () => typeof Potentiel !== 'undefined' ? Potentiel : require('./potentiel.js');
  const lettre = p => cote({ pot: plafondJoueur(p) });

  /* Chaque équipe détient ses choix des trois prochains repêchages. */
  function assurer(S) {
    preparer(S); potentiels(S);
    S.choix ||= []; S.nChoix ||= 0;
    for (let an = S.ph === 'intersaison' ? S.yr : S.anRep > S.yr - 1 ? S.anRep + 1 : S.yr, n = 0; n < ANNEES; n++, an++) {
      if (S.choix.some(c => c.an === an) || (S.anRep ?? 0) >= an) continue;
      for (const t of S.teams) for (let ronde = 1; ronde <= RONDES; ronde++) S.choix.push({ id: ++S.nChoix, an, ronde, orig: t.id, t: t.id });
    }
    return S;
  }
  const choixDe = (S, t) => assurer(S).choix.filter(c => c.t === t).sort((a, b) => a.an - b.an || a.ronde - b.ronde || a.orig - b.orig);
  const parId = (S, id) => id >= DROIT ? droitDe(S, id - DROIT) : S.choix.find(c => c.id === id);
  /* Les droits d'un espoir s'échangent comme un choix : pas de salaire, pas de place dans l'effectif. Leur numéro est celui du joueur, plus DROIT. */
  const DROIT = 1e6;
  function droitDe(S, i) {
    const p = S.P[i]; if (!p || p.t !== -3 || p.droits === undefined) return undefined;
    return { id: DROIT + i, droit: i, an: S.yr, ronde: p.rep?.ronde || 7, orig: p.droits, get t() { return p.droits; }, set t(t) { if (t !== p.droits) { delete p.hes; delete p.refus; } p.droits = t; } };
  }
  const droitsDe = (S, t) => espoirs(S, t).map(p => droitDe(S, p.i));
  // Ce que vaut un espoir, sur la même échelle que les choix, selon le potentiel qu'on lui voit
  function valeurEspoir(S, p, pot = p.pot) {
    const x = Math.max(pot, Eng.ovr(p)), brut = x <= 74 ? Math.exp((x - 62) * .17) : Math.exp(2.04 + (x - 74) * .07);
    return Math.max(brut, Math.exp((Eng.ovr(p) - 60) / 9)) * (p.k?.an > 0 ? 1 : p.age >= FIN_DROITS - 1 ? .65 : p.age === FIN_DROITS - 2 ? .85 : 1) * (p.refus ? .7 : 1);
  }
  const deNom = p => `${p.f} ${p.l}${/s$/.test(p.l) ? '’' : '’s'}`;
  const nomChoix = (S, c) => c.droit !== undefined ? `${deNom(S.P[c.droit])} rights` : `${2026 + c.an} ${c.ronde === 1 ? '1st' : (v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(c.ronde)}-round pick${c.orig !== c.t ? ` (${S.teams[c.orig].ab})` : ''}${c.comp ? ' (compensatory)' : ''}${c.cond && c.cond.yr === S.yr ? ' (conditional)' : ''}`;
  // Les DG lisent aussi la centrale : 1re ronde, 2e ronde, puis le reste, selon la cuvée
  const MARCHE = { garnie: [1.12, 1.25, 1.05], mince: [.85, .8, .8], deuxRondes: [1.05, 1.3, .65], profonde: [.95, 1.15, 1.25], vedette: [1, .95, .95] };
  const marcheDe = (S, c) => c.an === S.yr && S.centrale?.yr === S.yr ? S.centrale.type : null;
  // Un choix d'une équipe faible vaut plus ; un choix lointain, moins
  // « les droits de… » ou « un choix de… » dans une phrase
  const enPhrase = (S, c, un = '') => c.droit !== undefined ? `${deNom(S.P[c.droit])} rights` : un + nomChoix(S, c).replace('Picks', 'choix');
  function valeur(S, c) {
    if (c.droit !== undefined) return valeurEspoir(S, S.P[c.droit]);
    const rang = Eng.table(S).findIndex(x => x.t === c.orig), force = c.comp ? .2 - c.comp / 80 : S.r >= 10 ? (rang / (S.teams.length - 1) - .5) * .4 : 0;
    return VALEURS[c.ronde - 1] * (MARCHE[marcheDe(S, c)]?.[Math.min(2, c.ronde - 1)] ?? 1) * (1 + force) * Math.pow(.85, Math.max(0, c.an - S.yr));
  }
  /* Choix conditionnel : il monte d'une ronde si le club qui le cède fait les séries */
  const meilleurDe = (S, c) => S.choix.find(x => x !== c && x.an === c.an && x.ronde === c.ronde - 1 && x.t === c.t && !x.cond);
  const conditionnable = (S, c) => c.droit === undefined && S.ph === 'season' && c.an === S.yr && c.ronde > 1 && !c.cond && !!meilleurDe(S, c);
  function prime(S, c) {
    const haut = meilleurDe(S, c), rang = Eng.table(S).findIndex(x => x.t === c.t), chance = S.r < 10 ? .5 : rang < 16 ? .75 : .2;
    return haut ? Math.max(0, valeur(S, haut) - valeur(S, c)) * chance : 0;
  }

  // À 18 ans, personne n'a fini de grandir : chacun garde de la marge, et les rondes du milieu cachent de vrais joueurs
  const plafondEspoir = (cote, talent, a, b, c) => Math.min(95, Math.round(Math.max(cote + 2 + 5 * c, cote + a * b * 20 + (talent < 8 ? (8 - talent) * 1.1 : (talent - 8) * 1.5 - 2))));
  const cent = x => Math.round(x * 100) / 100; // la sauvegarde garde deux décimales : la partie relue est la même
  function espoir(S, talent) {
    const used = Eng.pris(S.P);
    const p = Eng.newPlayer(S.P.length, -3, pick(POSITIONS), talent, used, new Set());
    p.age = 18; p.sais = 0; p.k = { sal: 0, an: 0, type: 'ELC', cl: null, ret: [] };
    // Le potentiel est la cote qu'il peut atteindre
    p.pot = plafondEspoir(Eng.ovr(p), talent, R(), R(), R());
    p.lieu = Dp.tirerLieu(); p.region = Dp.LIEUX[p.lieu].region; p.vu = 0;
    // Le nom suit la région d'origine
    Eng.nommer(p, used, Dp.LIEUX[p.lieu].noms);
    // De temps en temps, le petit frère d'un joueur de la ligue arrive au repêchage
    if (R() < .012) { const aines = S.P.filter(x => x.t >= 0 && Eng.bassin(x) === Eng.bassin(p) && x.age >= 20 && x.age <= 26 && x.frere === undefined); const a = aines[Math.floor(R() * aines.length)]; if (a) { p.l = a.l; if (p.f === a.f) p.f = 'Alex' === a.f ? 'Sam' : 'Alex'; const pris = Eng.pris(S.P); if (pris.has(`=${p.f} ${p.l}`)) p.f = Eng.initiale(p.f, p.l, pris); Eng.jumeler(a, p); } }
    p.err = cent((R() - R()) * 20); p.cen = cent((R() - R()) * 9);
    // Quelques perles que la centrale ne voit pas venir : à toi de les trouver
    if (R() < .03) { p.pot = Math.min(95, p.pot + ri(5, 9)); p.cen = cent(p.cen - 10); } // erreurs de tes dépisteurs et de la centrale
    S.P.push(p);
    return p;
  }
  // Les espoirs déjà repêchés qui jouent encore chez les juniors
  function juniors(S, t, cible) {
    for (let n = S.P.filter(p => p.t === -3 && p.droits === t).length; n < cible; n++) {
      const p = espoir(S, 4.5 + R() * R() * 4.5);
      p.age = ri(18, 20); p.droits = t;
    }
    // À la création de la ligue, environ la moitié des clubs ont au moins un espoir de potentiel C ou mieux
    if (S.yr > 1 || S.res.length) return;
    const l = espoirs(S, t), meilleur = l[0];
    if (meilleur && meilleur.pot < 74 && R() < .42) meilleur.pot = 74 + Math.floor(R() * R() * 14);
  }
  // Ce que les dépisteurs en pensent : une lettre, pas le chiffre exact
  const cote = p => p.pot >= 86 ? 'A' : p.pot >= 80 ? 'B' : p.pot >= 74 ? 'C' : p.pot >= 68 ? 'D' : 'E';

  /* Loterie de la LNH : les seize clubs exclus des séries, deux tirages, et un gagnant
     ne peut pas monter de plus de dix rangs. */
  const CHANCES = [18.5, 13.5, 11.5, 9.5, 8.5, 7.5, 6.5, 6, 5, 3.5, 3, 2.5, 2, 1.5, .5, .5];
  function ordre(S) {
    const rang = Eng.table(S).map(x => x.t), series = new Set(S.po ? S.po[0].flatMap(s => [s.a, s.b]) : rang.slice(0, 16));
    const dehors = rang.filter(t => !series.has(t)).reverse(), premiere = [...dehors];
    // Pas plus de deux victoires à la loterie en cinq ans
    const gagnees = t => (S.loteries || []).filter(x => x.t === t && S.yr - x.yr < 5 && x.yr !== S.yr).length;
    const gagnants = [];
    for (let rg = 0; rg < 2 && rg < dehors.length; rg++) {
      const admis = dehors.map((t, i) => [t, CHANCES[i] ?? .5]).filter(([t]) => !gagnants.includes(t) && gagnees(t) < 2);
      if (!admis.length) break;
      let x = R() * admis.reduce((s, a) => s + a[1], 0), k = 0;
      while ((x -= admis[k][1]) > 0) k++;
      const t = admis[k][0], de = premiere.indexOf(t), vers = Math.min(de, Math.max(rg, dehors.indexOf(t) - 10));
      gagnants.push(t); premiere.splice(de, 1); premiere.splice(vers, 0, t);
    }
    const sortis = r => r.map(s => s.w[0] === 4 ? s.b : s.w[1] === 4 ? s.a : null).filter(t => t !== null), po = S.po || [];
    // Les deux premières rondes ensemble, selon le classement ; puis les finalistes d'association et le finaliste
    const sorties = [po.slice(0, 2).flat(), ...po.slice(2)].flatMap(r => sortis(r).sort((a, b) => rang.indexOf(b) - rang.indexOf(a)));
    if (S.champ !== null && S.champ !== undefined) sorties.push(S.champ);
    return { premiere: [...premiere, ...sorties], autres: sorties.length + dehors.length === rang.length ? [...dehors, ...sorties] : [...rang].reverse(), dehors, montes: gagnants.filter(t => premiere.indexOf(t) < dehors.indexOf(t)) };
  }

  /* Ouvre le repêchage à la fin des séries. */
  function ouvrir(S, direct = false) {
    assurer(S);
    if (S.ph !== 'done') return false;
    Fer().finEssais(S);
    const o = ordre(S), tours = [];
    for (let ronde = 1; ronde <= RONDES; ronde++) {
      const l = (ronde === 1 ? o.premiere : o.autres).map(orig => ({ ronde, orig, t: S.choix.find(c => c.an === S.yr && c.ronde === ronde && c.orig === orig && !c.comp).t }));
      // Les choix compensatoires prennent leur rang dans la ronde
      S.choix.filter(c => c.an === S.yr && c.ronde === ronde && c.comp).sort((a, b) => a.comp - b.comp).forEach(c => l.splice(c.comp - 1, 0, { ronde, orig: c.orig, t: c.t, comp: c.comp }));
      tours.push(...l);
    }
    preparer(S);
    // Seule une victoire qui fait monter compte dans la limite
    S.loteries ||= []; for (const t of o.montes) S.loteries.push({ yr: S.yr, t });
    S.rep = { v: 1, dehors: o.dehors, lot: 0, an: S.yr, tours, n: 0, classe: S.classe, faits: [], loterie: o.premiere.slice(0, 2), monte: o.premiere[0] !== o.dehors[0] };
    S.ph = 'repechage';
    for (const t of Eng.humains(S)) Eng.chez(S, t, () => Br().ouvrir(S));
    if (!direct) avancer(S);
    return true;
  }
  const restants = S => S.rep.classe.map(i => S.P[i]).filter(p => p.droits === undefined);
  // Ta liste, triée selon tes dépisteurs
  const disponibles = S => restants(S).sort((a, b) => rapport(S, b).estime - rapport(S, a).estime);
  // Le choix qui correspond à un tour ; un compensatoire porte son rang dans la ronde
  const duTour = (S, t) => S.choix.find(c => c.an === S.rep.an && c.ronde === t.ronde && c.orig === t.orig && (c.comp || 0) === (t.comp || 0));
  const termine = S => S.rep.n >= S.rep.tours.length;
  const auTour = S => !termine(S) && S.rep.tours[S.rep.n].t === S.me;
  function selection(S, p) {
    const t = S.rep.tours[S.rep.n];
    p.droits = t.t;
    // Pour l'arbre des échanges et la fiche : quel choix est devenu quel joueur
    p.rep = { an: 2026 + S.yr, rang: S.rep.n + 1, t: t.t, ronde: t.ronde };
    const choix = duTour(S, t);
    if (choix) (S.arbre ||= {})[choix.id] = p.i;
    S.rep.faits.push({ n: ++S.rep.n, ronde: t.ronde, t: t.t, i: p.i });
  }
  /* Les autres équipes suivent leur propre liste. Les tout premiers choix ne se jouent pas au hasard : personne ne passe à côté de son favori.
     Mon adjoint, lui, prend le premier de ma liste. */
  function choisirAuto(S) {
    const n = S.rep.n, t = S.rep.tours[n].t;
    if (Eng.humain(S, t)) { const l = t === S.me ? disponibles(S) : Eng.chez(S, t, () => disponibles(S)); return selection(S, l[0]); }
    const d = tableau(S, t, restants(S));
    selection(S, Br().influence(S, d) || d[Math.min(d.length - 1, n < 5 || R() < .7 ? 0 : ri(1, 2))]);
  }
  /* Un repêchage commencé avant la 3.56 : les choix des autres clubs déjà annoncés sont refaits avec leur propre liste.
     Les miens restent, comme un espoir échangé depuis. Une seule fois ; rend le nombre de choix qui ont changé. */
  function corriger(S) {
    const r = S.rep; if (S.ph !== 'repechage' || !r || r.v || S.ligue) return 0;
    r.v = 1; const vieux = r.faits, refait = f => { const p = S.P[f.i]; return !Eng.humain(S, f.t) && !Eng.humain(S, r.tours[f.n - 1].t) && p.t === -3 && p.droits === f.t; };
    const a = vieux.map(refait); let change = 0;
    vieux.forEach((f, k) => { if (a[k]) { delete S.P[f.i].droits; delete S.P[f.i].rep; } });
    r.faits = []; r.n = 0;
    vieux.forEach((f, k) => {
      if (!a[k]) { r.faits.push(f); r.n++; return; }
      const d = tableau(S, r.tours[r.n].t, restants(S)); selection(S, d[Math.min(d.length - 1, r.n < 5 || R() < .7 ? 0 : ri(1, 2))]);
      if (r.faits[k].i !== f.i) change++;
    });
    return change;
  }
  /* Avant la 3.56, un des trois premiers choix pouvait être un espoir de potentiel D ou E. Au dernier repêchage de la partie,
     ceux-là remontent à ce qu'on attend d'un tel rang. Une seule fois ; rend les joueurs corrigés. */
  function corrigerTete(S) {
    if (S.tete56 || S.ligue) return []; S.tete56 = 1;
    const yr = S.ph === 'repechage' ? S.rep.an : S.anRep, an = yr ? 2026 + yr : 0, l = [];
    for (const p of S.P) {
      if (!an || p.rep?.an !== an || p.rep.rang > 3 || p.t === -2 || p.age > 19 || !/[DE]/.test(Po().vu(S, p).lettre)) continue;
      const avant = p.pot; p.pot = Math.max(p.pot, ri(80, 83));
      while (p.pot < 88 && !/[AB]/.test(Po().vu(S, p).lettre)) p.pot++;
      for (const a of p.avi || []) a[2] += p.pot - avant; // l'avis gardé au dossier dit la même chose
      l.push(p);
    }
    return l;
  }
  function avancer(S) { while (!termine(S) && !auTour(S)) choisirAuto(S); }
  // Une seule sélection des autres équipes
  const pas = S => { if (S.ph !== 'repechage' || termine(S) || auTour(S)) return false; choisirAuto(S); return true; };
  function repecher(S, i, direct = false) {
    const p = S.P[i];
    if (S.ph !== 'repechage' || !auTour(S) || !S.rep.classe.includes(i) || p.droits !== undefined) return false;
    selection(S, p); if (!direct) avancer(S);
    return true;
  }
  function finir(S) { while (!termine(S)) choisirAuto(S); }
  /* Ferme le repêchage : les choix utilisés disparaissent, les non repêchés aussi. */
  function fermer(S) {
    if (S.ph !== 'repechage' || !termine(S)) return false;
    for (const t of Eng.humains(S)) Eng.chez(S, t, () => { (typeof Bilan !== 'undefined' ? Bilan : require('./bilan.js')).repechage(S); Br().fermer(S); });
    S.anRep = S.rep.an;
    S.choix = S.choix.filter(c => c.an > S.rep.an);
    for (const i of S.rep.classe) if (S.P[i].droits === undefined) S.P[i].t = -2;
    delete S.combine; delete S.semaine;
    S.rep = null; S.classe = null; S.suivis = []; S.ph = 'done';
    return true;
  }

  /* ---------- Espoirs ---------- */
  const espoirs = (S, t) => S.P.filter(p => p.t === -3 && p.droits === t).sort((a, b) => b.pot - a.pot || Eng.ovr(b) - Eng.ovr(a));
  // Les droits durent jusqu'à 23 ans : l'année du repêchage où ils tombent, et ceux qui achèvent
  const finDroits = (S, p) => 2026 + S.yr + FIN_DROITS - 1 - p.age;
  const finissants = (S, t) => espoirs(S, t).filter(p => !(p.k?.an > 0) && p.age >= FIN_DROITS - 1);
  /* Ce que tu peux faire d'un espoir aujourd'hui, avec les vraies règles.
     equipe : le grand club ; ecole : le club-école ; essai : club-école comme amateur, sans contrat ; reste : signer et le laisser au junior ; urgence */
  function options(S, p, t = S.me) {
    if (p.t !== -3 || p.droits !== t) return [];
    const Fe = Fer(), signe = p.k?.an > 0;
    // Il hésite ou il a dit non : aucun contrat possible, il faut le convaincre ou échanger ses droits
    if (!signe && (p.hes || p.refus)) return [...(p.hes ? ['parler'] : []), ...(Tr().ouvert(S) ? ['droits'] : [])];
    if (Fe.auJunior(S, p)) {
      if (signe) return Fe.urgence(S, p, t) && !Fe.liste(S, t).some(q => Eng.cat(q) === Eng.cat(p) && !q.inj && !q.ato) ? ['urgence'] : [];
      return Fe.junior(S, p) ? ['reste'] : [];
    }
    const fini = Fe.junior(S, p) && S.ph !== 'intersaison' && Fe.ecoleOk(S, p) && !Fe.premier19(S, p);
    return ['equipe', ...(!Fe.ecoleOk(S, p) ? [] : fini && !signe ? ['essai'] : ['ecole'])];
  }
  /* L'avis de l'adjoint sur un espoir : le geste à faire aujourd'hui et pourquoi, ou null s'il n'y a rien à décider */
  function conseil(S, p, t = S.me) {
    const l = options(S, p, t), signe = p.k?.an > 0, bon = 'ABC'.includes(Po().vu(S, p).lettre);
    if (l.includes('parler')) return ['parler', Esp().motif(p)];
    if (p.refus && !signe) return l.length ? ['droits', `He won’t sign with you. Trade his rights before June ${finDroits(S, p)}, or you lose them.`] : null;
    if (l.includes('urgence')) return ['urgence', 'You’re short at his position, and nobody on the farm can come up.'];
    if (Fer().junior(S, p) && ['season', 'playoffs'].includes(S.ph) && S.r > 0 && Parc().juniorFini(S, p)) {
      if (signe) return ['ecole', 'His junior season is over. On the farm team, he plays without burning a contract year.'];
      return bon && l.includes('essai') ? ['essai', 'His junior season is over. A tryout costs nothing and doesn’t commit you.'] : null;
    }
    if (!signe && p.age >= FIN_DROITS - 1 && l.includes('ecole') && (bon || Eng.ovr(p) >= 62)) return ['ecole', `You lose his rights in June ${finDroits(S, p)}. Sign him and send him to the farm.`];
    return null;
  }
  // Suit tous ses avis d'un coup
  function suivreAvis(S) {
    const faits = [], refus = [];
    for (const p of espoirs(S, S.me)) { const c = conseil(S, p); if (!c) continue; const r = c[0] === 'parler' ? Esp().convaincre(S, p.i) : c[0] === 'droits' ? { ok: false, raison: 'he wants another team. It’s up to you what you trade him for.' } : c[0] === 'essai' ? essayer(S, p.i) : signer(S, p.i, S.me, c[0] === 'ecole'); (r.ok ? faits : refus).push(r.ok ? p : [p, r.raison]); }
    return { faits, refus };
  }
  // Signé en juin, le contrat commence la saison suivante ; signé en saison, il commence tout de suite
  const Esp = () => typeof Espoirs !== 'undefined' ? Espoirs : require('./espoirs.js'), Tr = () => typeof Trade !== 'undefined' ? Trade : require('./trade.js');
  // Celui qu'on a convaincu par l'argent reçoit le maximum
  const entree = (S, p) => { const k = C.entree(S, p); if (p.max) { k.sal = C.maxEntree(S.yr); delete p.max; } return k; };
  const neuf = (S, p) => { const k = entree(S, p); if (S.ph === 'done' || S.ph === 'repechage') k.juin = 1; return k; };
  const Fer = () => typeof Ferme !== 'undefined' ? Ferme : require('./farm.js');
  // Il signe et finit sa saison junior : son contrat ne compte ni au plafond ni dans les 50
  function reserver(S, i, t = S.me) {
    const p = S.P[i]; if (!options(S, p, t).includes('reste')) return { ok: false, raison: 'He can’t sign and stay in junior right now.' };
    p.k = entree(S, p); p.jr = S.yr; return { ok: true };
  }
  function essayer(S, i, t = S.me) {
    const p = S.P[i], Fe = Fer(); if (!options(S, p, t).includes('essai')) return { ok: false, raison: 'The amateur tryout starts when his junior season is over.' };
    if (Fe.liste(S, t).length >= Fe.MAX) return { ok: false, raison: 'The farm team is full.' };
    Fe.versEcole(S, p, t); p.ato = 1; p.k = { sal: C.minimum(S.yr), an: 1, type: 'AHL', cl: null, ret: [] }; return { ok: true };
  }
  function signer(S, i, t = S.me, ecole = false) {
    const p = S.P[i], non = raison => ({ ok: false, raison }), Fe = Fer();
    if (p.t !== -3 || p.droits !== t) return non('You don’t hold this player’s rights.');
    // De retour du junior, il a déjà son contrat
    const dejaSigne = p.k?.an > 0;
    if (!dejaSigne && (p.hes || p.refus)) return non(p.refus ? 'He doesn’t want to sign with your team.' : 'He’s hesitating to sign. Talk to him first.');
    const k = dejaSigne ? p.k : neuf(S, p), tard = Fe.junior(S, p) && Parc().juniorFini(S, p);
    const presse = Eng.humain(S, t) && Fe.auJunior(S, p);
    if (presse && (ecole || !options(S, p, t).includes('urgence'))) return non(Fe.junior(S, p) ? 'He’s finishing the season with his junior team.' : 'He’s finishing his college season.');
    if (ecole && Eng.humain(S, t) && !Fe.ecoleOk(S, p)) return non(p.age < 19 ? 'At 18, a Canadian junior player plays with you or with his junior team.' : 'At 19, only a 1st-round pick from Canadian junior can go to the farm team.');
    if (ecole && Fe.liste(S, t).length >= Fe.MAX) return non('The farm team is full.');
    if (!dejaSigne && C.contrats(S, t) >= C.MAX_CONTRATS) return non(`Limit of ${C.MAX_CONTRATS} contracts reached.`);
    if (ecole) { Fe.versEcole(S, p, t); p.k = k; return { ok: true }; }
    if (!presse && C.places(S, t) >= C.limiteEffectif(S)) return non(`The active roster is limited to ${((n,m)=>n+" "+(+n===1?m:m+"s"))(C.MAX_EFFECTIF,'player')} until the deadline.`);
    if (C.contrats(S, t) >= C.MAX_CONTRATS) return non(`Limit of ${C.MAX_CONTRATS} contracts reached.`);
    if (k.sal > C.marge(S, t)) return non('Not enough cap space.');
    p.t = t; p.k = k; delete p.droits; if (presse) p.urg = 1; else if (tard && S.ph !== 'intersaison') p.fj = S.yr;
    const pris = new Set(Eng.roster(S, t).filter(x => x !== p).map(x => x.n));
    while (p.p !== 'G' && pris.has(p.n)) p.n = p.n >= 98 ? 2 : p.n + 1;
    return { ok: true };
  }
  const Parc = () => typeof Parcours !== 'undefined' ? Parcours : require('./parcours.js');
  /* À l'entre-saison : les espoirs grandissent, les droits trop vieux tombent, les autres équipes signent les leurs. */
  function entreSaison(S) {
    const nieme = n => n === 1 ? '1st' : `${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(n)}`, comps = {}, perdus = {}, Pa = typeof Parcours !== 'undefined' ? Parcours : require('./parcours.js'); Pa.assurer(S);
    for (const p of S.P) {
      if (p.t !== -3) continue;
      Pa.archiver(S, p); delete p.hes;
      p.age++; C.progresser(p);
      // Déjà signé et retourné au junior : 10 matchs avec le grand club ont brûlé une année de contrat
      if (p.k?.an > 0) {
        if ((p.dern || 0) + (p.dser || 0) >= 10) p.k.an--; delete p.dser;
        p.mj = (p.mj || 0) + (p.dern || 0); delete p.dern; delete p.dmin; delete p.jr;
        if (p.k.an > 0 && p.age >= 20) { p.t = -4; p.ferme = p.droits; delete p.droits; delete p.lah; continue; }
      }
      // Une grosse saison junior accélère le développement
      const j = p.lah;
      if (j && j[0] >= 20 && p.pot > Eng.ovr(p) && (p.p === 'G' ? 1 - j[3] / j[2] > .895 : Pa.facilite(p, 2025 + S.yr - 1, (j[1] + j[2]) / j[0]) >= .82)) p.a = p.a.map(x => R() < .5 ? Math.min(20, x + 1) : x);
      delete p.lah;
      if (p.age >= FIN_DROITS) {
        // Un choix de première ronde jamais signé : son club reçoit le même rang en deuxième ronde au prochain repêchage
        const rang = p.rep?.rang; if (rang >= 1 && rang <= S.teams.length && !(p.k?.an > 0) && S.choix?.some(c => c.an === S.yr)) { S.choix.push({ id: ++S.nChoix, an: S.yr, ronde: 2, orig: p.droits, t: p.droits, comp: rang }); (comps[p.droits] ||= []).push(`${nieme(rang)} pick of the 2nd round`); }
        if (Eng.humain(S, p.droits)) (perdus[p.droits] ||= []).push(p); p.t = Eng.ovr(p) >= 68 ? -1 : -2; delete p.droits; delete p.refus; }
    }
    for (const [t, l] of Object.entries(perdus)) Eng.chez(S, +t, () => (typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js')).avis(S, `perdus:${S.yr}`, 'Rights lost', [`You didn’t sign in time: ${l.map(p => `${p.f} ${p.l} (potential ${Eng.chez(S, +t, () => Po().vu(S, p).long)})`).join(', ')}.`, ...(comps[t] ? [`As compensation for your 1st-round pick, you get the ${comps[t].join(' and the ')} in the ${2026 + S.yr} draft.`] : []), 'Those who are ready for the big league are now free agents, open to everyone.']));
    for (const t of S.teams) if (!Eng.humain(S, t.id)) for (const p of espoirs(S, t.id)) if (Eng.ovr(p) >= 72) signer(S, p.i, t.id); else if (p.age >= 20 && Eng.ovr(p) >= 58) signer(S, p.i, t.id, true);
  }
  return { corriger, corrigerTete, PRET, tableau, avisClub, marges, opinions, erreur, classer, DROIT, droitDe, droitsDe, valeurEspoir, enPhrase, espoir, entree, conseil, suivreAvis, options, reserver, essayer, duTour, central, finDroits, finissants, conditionnable, prime, meilleurDe,  CUVEES, BULLETINS, centrale, projection, juniors, potentiels, lettre, plafondJoueur, RONDES, REGIONS, MAX_SUIVIS, preparer, depister, suivre, connu, rapport, motChef, rangs, assurer, choixDe, parId, nomChoix, valeur, cote, ordre, ouvrir, disponibles, termine, auTour, repecher, pas, avancer, choisirAuto, finir, fermer, espoirs, signer, entreSaison };
})();
if (typeof module !== 'undefined') module.exports = Repechage;
