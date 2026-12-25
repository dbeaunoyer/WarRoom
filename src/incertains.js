/* Les joueurs incertains le soir du match : presque guéris ou grippés. Le DG décide s'ils jouent,
   s'ils se reposent, ou s'ils font d'abord l'échauffement. Aucun accès à la page. */
const Incertains = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const Moral = () => typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js');
  const PRESQUE = 4, MAXI = 2, CONTAGION = .2;
  const borne = (x, a, b) => Math.max(a, Math.min(b, x)), pick = l => l[Math.floor(Math.random() * l.length)], cote = p => Eng.ovr(p);
  const pos = p => Eng.cat(p) === 'D' ? 'D' : 'F';

  /* La partie du corps, pour en parler comme à l'aréna */
  const CORPS = [[/cheville/, 'sa cheville'], [/genou|ligament|ménisque/, 'son genou'], [/épaule|labrum|clavic|acromio/, 'son épaule'], [/poignet/, 'son poignet'], [/main|doigt|pouce/, 'sa main'], [/dos|lombaire|hernie/, 'son dos'], [/adducteur|aine|abdomin/, 'son aine'], [/ischio|cuisse|quadriceps/, 'sa cuisse'], [/côte|thorac/, 'ses côtes'], [/pied|orteil|métatars/, 'son pied'], [/coude/, 'son coude'], [/hanche/, 'sa hanche']];
  const corps = p => CORPS.find(([r]) => r.test(p.iw || ''))?.[1] || 'sa blessure';

  // Il jouerait normalement : déjà dans les lignes, ou meilleur que le dernier habillé à sa position
  function habilles(S) { const L = S.teams[S.me].L; return [...L.F.flat(), ...L.D.flat()]; }
  function utile(S, p) { const l = habilles(S); return l.includes(p.i) || l.some(i => pos(S.P[i]) === pos(p) && cote(S.P[i]) < cote(p) - 2); }
  const decision = (S, p) => p.soir && p.soir.yr === S.yr && p.soir.d === S.d ? p.soir : null;
  const grippe = p => !p.inj && p.grippe > 0;
  function possible(S, p) {
    if (p.t !== S.me || p.p === 'G' || p.sus || p.conge || p.ltir || p.ir) return false;
    return grippe(p) ? !p.joue && habilles(S).includes(p.i) : p.inj > 0 && p.inj <= PRESQUE && !/^commotion/.test(p.iw || '') && utile(S, p);
  }
  // Ceux dont il faut parler ce soir, tranchés ou non
  function liste(S) {
    if (S.ligue || !['season', 'playoffs'].includes(S.ph) || !Eng.myGame(S)) return [];
    return Eng.roster(S, S.me).filter(p => decision(S, p) || possible(S, p)).sort((a, b) => cote(b) - cote(a)).slice(0, MAXI);
  }
  const attente = S => liste(S).filter(p => !['joue', 'repos'].includes(decision(S, p)?.etat));

  // Celui qui prendrait sa place : la formation du match, avec et sans lui
  // S'il est déjà sorti des lignes, c'est le moins bon habillé à sa position qui garde sa place
  const dernier = (S, p) => { const l = habilles(S).map(i => S.P[i]).filter(x => pos(x) === pos(p)), m = l.filter(x => x.p === p.p); return (m.length ? m : l).sort((a, b) => cote(a) - cote(b))[0]; };
  function remplacant(S, p) {
    if (!habilles(S).includes(p.i)) return dernier(S, p) || null;
    const avant = p.repos; p.repos = S.d;
    const L = Eng.gameLines(S, S.me); if (avant === undefined) delete p.repos; else p.repos = avant;
    const base = new Set(habilles(S)), l = [...L.F.flat(), ...L.D.flat()].filter(i => !base.has(i)).map(i => S.P[i]).filter(x => pos(x) === pos(p));
    return l.sort((a, b) => cote(b) - cote(a))[0] || null;
  }
  const place = (S, p) => { const L = S.teams[S.me].L, D = p.p === 'D', n = (D ? L.D : L.F).findIndex(u => u.includes(p.i)); return n < 0 ? '' : D ? `${n + 1}${n ? 'e' : 're'} paire` : `${n + 1}${n ? 'e' : 'er'} trio`; };
  // La cote qu'il aurait en jouant diminué
  const diminuee = (p, f) => cote({ ...p, a: p.a.map(x => x * f) });

  function portrait(S, p) {
    const x = decision(S, p), malade = grippe(p) || !!x?.malade;
    const risque0 = malade ? CONTAGION : borne(.05 + p.inj * .05 + (p.age >= 33 ? .04 : 0) + (p.risque || 0) * .2, .08, .34), f0 = malade ? .9 : borne(.96 - p.inj * .012, .9, .96);
    const risque = x?.risque ?? risque0, f = x?.f ?? f0, c = diminuee(p, f), r = remplacant(S, p);
    return { p, malade, etat: x?.etat || 'incertain', jours: malade ? p.grippe : p.inj, corps: corps(p), place: place(S, p), risque, avant: risque0, f, cote: Math.min(c, cote(p) - 1), remplacant: r, constat: x?.constat, mot: mot(p, x ? 1 : 0), avis: avis(S, p, malade, risque, c, r) };
  }
  // La médecin pèse le risque, l'importance du match et l'écart avec le remplaçant
  function avis(S, p, malade, risque, c, r) {
    const ecart = r ? c - cote(r) : 20, series = S.ph === 'playoffs', limite = (series ? .24 : .13) + borne(ecart, 0, 15) * .003;
    const joue = malade ? ecart >= 4 && risque <= CONTAGION : risque <= limite && ecart > 1;
    return { joue, texte: malade ? joue ? '« Il est faible, mais il peut jouer. Garde-le loin des autres. »' : '« Une soirée au lit lui ferait plus de bien qu’un match. »'
      : joue ? series ? '« En saison, je dirais non. En séries, ça se défend. »' : '« Le risque est petit. S’il se sent bien, je ne m’y oppose pas. »' : ecart <= 1 && risque <= limite ? '« Diminué comme ça, il ne t’aiderait pas plus que son remplaçant. »' : p.inj <= 2 ? '« Encore un peu de patience, et on n’en parle plus. »' : '« C’est trop tôt. Je ne veux pas le revoir ici pour un mois. »' };
  }
  const MOTS = {
    competiteur: [['Mets-moi dans l’alignement. Le reste, c’est mon problème.', 'Je joue. On en parle même pas.', 'J’ai mal, mais j’ai déjà eu mal.'], ['J’ai déjà joué avec pire que ça.', 'Fais pas ça. Laisse-moi jouer.', 'Regarde-moi pas de même. Je suis prêt.']],
    sensible: [['Je veux aider, mais j’ai un peu peur d’empirer ça.', 'Je sais pas trop. Toi, tu ferais quoi ?', 'Si tu as besoin de moi, je vais y aller.'], ['Je le sens encore un peu. Je te le cache pas.', 'Je vais respecter ta décision.', 'Je veux pas nuire à l’équipe.']],
    veteran: [['Je connais mon corps. Laisse-moi au moins faire l’échauffement.', 'À mon âge, on joue rarement à cent pour cent.', 'Donne-moi l’échauffement, pis je te dirai la vérité.'], ['Honnêtement ? Ça tire un peu.', 'Je peux t’en donner douze bonnes minutes.', 'C’est toi qui tranches. Je serai prêt.']],
    jeune: [['Je suis correct ! Je suis pas mal sûr que je suis correct.', 'S’il te plaît, je veux pas perdre ma place.', 'Je peux jouer. Demande au coach !'], ['Ça allait mieux ce matin, je te jure.', 'Je suis capable, regarde !', 'Est-ce que je peux au moins rester sur le banc ?']],
    egal: [['Je peux jouer ou attendre. Tu décides.', 'C’est endurable.', 'Quelques jours de plus feraient pas de tort, mais je peux y aller.'], ['C’est pas parfait. C’est jouable.', 'À toi de voir.', 'Je me sens moyen.']],
  };
  const mot = (p, n) => { const l = MOTS[Moral().caractere(p)][n]; return l[(p.i + (p.hb?.length || 0) + (p.nSoirs || 0)) % l.length]; };
  const CONSTATS = {
    bon: [['Aucune gêne', 'Il patine fort dans les deux sens. Le soigneur lève le pouce.'], ['Il a l’air libéré', 'Pas une grimace en quinze minutes.'], ['Mieux que prévu', 'Il a demandé la rondelle à chaque exercice.']],
    pareil: [['Rien de nouveau', 'Il tient le coup, sans plus.'], ['Ni mieux ni pire', 'Il est prudent dans les coins.'], ['Il gère sa douleur', 'Correct en ligne droite, plus lent dans les virages.']],
    pire: [['Il protège {c}', 'Il évite les contacts. Ça inquiète le soigneur.'], ['Ça ne va pas', 'Il a quitté la glace avant les autres.'], ['Il ménage {c}', 'Il n’a pas pris un seul lancer à pleine force.']],
  };
  const GRIPPE = { bon: [['Il a repris des couleurs', 'Il a bu, mangé, et il garde tout.']], pareil: [['Encore faible', 'Il patine, mais il s’arrête souvent pour souffler.']], pire: [['Il n’a pas de jambes', 'Il s’est assis au banc après cinq minutes.']] };

  function echauffement(S, i, tirage = Math.random()) {
    const p = S.P[i]; if (!possible(S, p) || decision(S, p)) return { ok: false, raison: 'Ce choix n’est plus possible.' };
    const x = portrait(S, p), k = tirage < .45 ? 'bon' : tirage < .7 ? 'pareil' : 'pire', c = pick((x.malade ? GRIPPE : CONSTATS)[k]);
    p.soir = { yr: S.yr, d: S.d, etat: 'echauffe', malade: x.malade, ton: k, risque: k === 'bon' ? x.risque * .5 : k === 'pire' ? borne(x.risque * 1.7, 0, .5) : x.risque, f: borne(x.f + (k === 'bon' ? .025 : k === 'pire' ? -.045 : 0), .84, .98), constat: c.map(t => t.replace('{c}', x.corps)) };
    return { ok: true, ton: k };
  }
  const moral = (p, n) => { p.moral = borne((p.moral ?? 70) + n, 0, 100); };
  // Il prend sa place dans les lignes : la sienne, ou celle du moins bon habillé à sa position
  function habiller(S, p) {
    const L = S.teams[S.me].L; if (habilles(S).includes(p.i)) return;
    const pire = dernier(S, p)?.i;
    for (const u of [...L.F, ...L.D]) { const k = u.indexOf(pire); if (k >= 0) { u[k] = p.i; return; } }
  }
  function trancher(S, i, joue, parLeCoach) {
    const p = S.P[i], avant = decision(S, p); if ((!possible(S, p)) || ['joue', 'repos'].includes(avant?.etat)) return { ok: false, raison: 'C’est déjà décidé.' };
    const x = portrait(S, p), c = Moral().caractere(p);
    p.soir = { ...(avant || {}), yr: S.yr, d: S.d, malade: x.malade, risque: x.risque, f: x.f, etat: joue ? 'joue' : 'repos', coach: parLeCoach ? 1 : 0 }; p.nSoirs = (p.nSoirs || 0) + 1;
    if (joue) {
      if (x.malade) { p.grf = x.f; p.expo = x.risque; }
      else { p.joue = { iw: p.iw, j: p.inj, risque: x.risque, f: x.f, soir: 1 }; p.inj = 0; habiller(S, p); }
      moral(p, 2);
    } else { p.repos = S.d; if (x.malade) p.grippe = Math.max(1, p.grippe - 2); if (c === 'competiteur' && !parLeCoach) moral(p, -2); }
    return { ok: true, joue, x };
  }
  // Le DG n'a rien dit (simulation, ou match lancé tout de suite) : l'entraîneur suit l'avis médical
  function auto(S) { for (const p of attente(S)) trancher(S, p.i, portrait(S, p).avis.joue, true); }

  return { liste, attente, portrait, echauffement, trancher, auto, decision };
})();
if (typeof module !== 'undefined') module.exports = Incertains;
