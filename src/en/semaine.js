/* Fabriqué par outils/anglais.js à partir de src/semaine.js : ne pas modifier ici. */
/* La semaine du repêchage en trois étapes : combine, entrevues, débats des dépisteurs, puis le bilan. Chaque étape corrige vraiment ta liste.
   Le combine est commun à la ligue (S.combine) ; les entrevues et la liste appartiennent à chaque DG (S.semaine).
   Aucun accès à la page. */
const Semaine = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const D = typeof Repechage !== 'undefined' ? Repechage : require('./draft.js');
  const Dp = typeof Depistage !== 'undefined' ? Depistage : require('./depistage.js');
  const Q = typeof Entrevues !== 'undefined' ? Entrevues : require('./entrevues.js');
  const Sl = () => typeof Salle !== 'undefined' ? Salle : require('./draftroom.js');
  const R = Math.random, borne = (x, a, b) => Math.max(a, Math.min(b, x));
  const ETAPES = ['accueil', 'combine', 'entrevues', 'reunion', 'liste', 'fini'];
  // Le jour de juin où chaque étape a lieu
  const JOURS = { accueil: 13, combine: 14, entrevues: 17, reunion: 21, liste: 22, fini: 24 };
  const CALENDRIER = [[14, 14, 'Combine', 'combine'], [17, 17, 'Interviews', 'entrevues'], [21, 21, 'Scouts’ debates', 'reunion'], [25, 25, 'Draft, round 1', 'rep'], [26, 26, 'Draft, continued', 'rep']];
  const INVITES = 100, POSTES = { C: 'centers', LW: 'wingers', RW: 'wingers', D: 'defensemen', G: 'goalies' };
  // Hasard stable : le même joueur donne toujours la même chose
  const alea = (p, sel) => { let h = 2166136261; for (const c of `${p.i}|${p.f}|${p.og || p.l}|${sel}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
  const nom = p => `${p.f} ${p.l}`, nieme = n => n === 1 ? '1st' : `${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(n)}`;

  /* ---------- Le combine ---------- */
  const TESTS = [['Sprint', 'in the sprint', 'Skating'], ['Jumps', 'in the jumps', 'Explosiveness'], ['Wingate', 'on the Wingate', 'Strength and compete'], ['VO2 max', 'on the VO2 max', 'Endurance'], ['Strength', 'in strength', 'Physical strength']];
  const MEDICAL = [
    ['Knee', 'jambe', 'Repaired knee ligament. It could go again.', 'Old knee sprain, worth watching.'],
    ['Shoulder', '', 'Unstable shoulder, already operated on twice.', 'Shoulder surgery last summer. Healing well.'],
    ['Concussions', '', 'Three concussions in two years. The doctor is worried.', 'Concussion in February. A few headaches since.'],
    ['Back', '', 'Herniated disc in the lower back. It’ll come back.', 'Back stiffness, worth watching.'],
    ['Hip', 'jambe', 'Very worn hips for his age.', 'Slight hip impingement, worth watching.'],
    ['Ankle', 'jambe', 'Ankle fractured twice in the same spot.', 'Ankle still stiff after a fracture.'],
  ];
  // Le dossier médical suit la vraie fragilité du joueur, avec un peu d'erreur. n : 0 sain, 1 à surveiller, 2 à risque
  function medic(p) {
    const v = Eng.fragile(p) + (alea(p, 'medec') - .5) * .26, n = v > 1.27 ? 2 : v > 1.16 ? 1 : 0, m = MEDICAL[Math.floor(alea(p, 'zone') * MEDICAL.length)];
    return { n, zone: n ? m[0] : '', jambe: !!(n && m[1]), texte: n ? m[n === 2 ? 2 : 3] : alea(p, 'gueri') < .2 ? `${m[0] === 'Concussions' ? 'Concussion' : `Injury (${m[0].toLowerCase()})`} last year, healed. No after-effects.` : 'No problems.' };
  }
  const actif = S => S.ph === 'done' && !!S.classe && (S.anRep ?? 0) < S.yr;
  function combine(S) {
    if (S.combine?.an === S.yr || !S.classe) return S.combine || null;
    const avant = D.rangs(S), ids = [...S.classe].sort((a, b) => avant.get(a) - avant.get(b)).slice(0, INVITES), c = S.combine = { an: S.yr, ids, r: {}, med: {}, mvt: {} };
    const notes = i => {
      const p = S.P[i], h = k => Eng.hab(p, k), bruit = () => (R() - R()) * 13, base = Eng.ovr(p) * .5;
      const l = p.p === 'G' ? [h('lat'), h('ref'), h('end'), h('end'), h('dur')] : [(h('vit') + h('acc') + h('agi')) / 3, (h('acc') + h('for')) / 2, (h('for') + h('com')) / 2, h('end'), h('for')];
      return l.map(x => x - base + bruit());
    };
    const n = new Map(ids.map(i => [i, notes(i)]));
    TESTS.forEach((_, t) => [...ids].sort((a, b) => n.get(b)[t] - n.get(a)[t]).forEach((i, k) => (c.r[i] ||= [])[t] = k + 1));
    for (const i of ids) {
      const p = S.P[i], m = medic(p), forme = .5 - c.r[i].reduce((s, x) => s + x, 0) / 5 / INVITES;
      c.med[i] = m.n; p.cenA = p.cen || 0;
      // La centrale et les autres DG se laissent impressionner par les athlètes, et reculent devant un dossier médical
      p.cen = Math.round((p.cenA + forme * 5 - [0, 1, 3.5][m.n]) * 100) / 100;
    }
    const apres = D.rangs(S);
    for (const i of ids) c.mvt[i] = avant.get(i) - apres.get(i);
    c.ids = ids.sort((a, b) => apres.get(a) - apres.get(b));
    return c;
  }
  const teste = (S, i) => !!S.combine && S.combine.an === S.yr && !!S.combine.r[i];
  const meilleur = (S, i) => { const r = S.combine.r[i], k = r.indexOf(Math.min(...r)); return [k, r[k]]; };
  const pire = (S, i) => { const r = S.combine.r[i], k = r.indexOf(Math.max(...r)); return [k, r[k]]; };
  const moyenne = (S, i) => S.combine.r[i].reduce((s, x) => s + x, 0) / 5;
  // La phrase du préparateur physique sur un joueur
  function mot(S, i) {
    const p = S.P[i], c = S.combine, [k, n] = meilleur(S, i), [k2, n2] = pire(S, i), m = medic(p), l = [];
    if (n <= 15) l.push(`${nieme(n)} ${TESTS[k][1]}.`);
    if (n2 > 75) l.push(`${nieme(n2)} ${TESTS[k2][1]}.`);
    if (!l.length) l.push('Average across the board.');
    if (m.jambe && c.r[i][1] > 30) l.push('One leg pushes less than the other.');
    return l.join(' ');
  }
  /* Ce que le combine t'apprend, en une raison. Le sens suit ton évaluation : elle montait ou elle descendait. */
  const HAUT = [['The fastest in the class', 'Very fast', 'Skates better than you thought'], ['The best jumps in the class', 'Very explosive', 'More explosive than expected'], ['The most powerful in the class', 'Very powerful', 'More powerful than expected'], ['The best endurance in the class', 'Very good endurance', 'Better endurance than expected'], ['The strongest in the class', 'Very strong physically', 'Stronger than expected']];
  const BAS = [['One of the slowest in the class', 'Slower than expected'], ['One of the least explosive', 'Less explosive than expected'], ['Low on power', 'Less powerful than expected'], ['Poor endurance', 'Less endurance than expected'], ['One of the weakest', 'Weaker than expected']];
  const surprise = (S, i, monte) => { const [k, n] = monte ? meilleur(S, i) : pire(S, i); return monte ? HAUT[k][n === 1 ? 0 : n <= 15 ? 1 : 2] : BAS[k][n > 85 ? 0 : 1]; };
  const alerte = (S, i) => { const m = medic(S.P[i]); return m.n ? { risque: m.n === 2, texte: `${m.zone}: ${m.n === 2 ? 'higher injury risk' : 'worth watching'}` } : null; };
  // Le résumé du combine, sur une page : [joueur, nouveau rang, mouvement]
  function bilanCombine(S) {
    const r = classement(S), l = S.combine.ids.map(i => [i, r.get(i), (S.semaine.r0[i] || r.get(i)) - r.get(i)]).filter(x => Math.min(x[1], x[1] + x[2]) <= 45);
    const poids = x => Math.abs(x[2]) / (Math.min(x[1], x[1] + x[2]) + 4), tri = a => a.sort((x, y) => poids(y) - poids(x)).slice(0, 3).sort((x, y) => x[1] - y[1]), sain = x => S.combine.med[x[0]] < 1;
    return { hausse: tri(l.filter(x => x[2] > 0 && S.combine.med[x[0]] < 2)), baisse: tri(l.filter(x => x[2] < 0 && sain(x))), medecin: l.filter(x => S.combine.med[x[0]] && x[1] <= 45).sort((a, b) => S.combine.med[b[0]] - S.combine.med[a[0]] || a[1] - b[1]).slice(0, 3) };
  }

  /* ---------- Ne pas se répéter d'une année à l'autre ---------- */
  // La phrase la moins entendue de la liste ; renvoie [rang, phrase]
  function frais(S, cle, liste, permis = () => true) {
    const m = S.semMem ||= {}, l = liste.map((x, n) => [n, x]).filter(x => permis(x[1], x[0])), lu = n => m[`${cle}${n}`] || 0, min = Math.min(...l.map(x => lu(x[0]))), c = l.filter(x => lu(x[0]) === min), x = c[Math.floor(R() * c.length)];
    m[`${cle}${x[0]}`] = min + 1;
    return x;
  }

  /* ---------- Le déroulement ---------- */
  function ouvrir(S) {
    if (!actif(S)) return null;
    combine(S);
    moderne(S);
    if (S.semaine?.an !== S.yr) { S.semaine = { an: S.yr, v: 2, mode: null, etape: 'accueil', invites: [], ent: {}, aj: {}, main: {}, debats: [] }; S.semaine.r0 = rangsDe(S); }
    return S.semaine;
  }
  // Une semaine commencée avant la 3.39 (souper, étages) repart du début ; finie, elle reste telle quelle
  function moderne(S) { const s = S.semaine; if (s && s.an === S.yr && s.v !== 2 && s.etape !== 'fini' && actif(S)) delete S.semaine; }
  const enCours = S => { const s = S.semaine; return !!s && s.v === 2 && s.an === S.yr && s.etape !== 'fini' && actif(S); };
  // Le jour affiché dans l'en-tête, en juin
  const jour = S => S.ph === 'repechage' && S.rep ? (S.rep.n < 32 ? 25 : 26) : S.semaine?.an === S.yr && actif(S) ? JOURS[S.semaine.etape] : null;
  const premiere = S => !S.semFaites;
  const N_INVITES = 3, N_DEBATS = 3;
  function choisir(S, mode) {
    const s = S.semaine; if (!s || s.etape !== 'accueil') return false;
    s.mode = mode; s.etape = 'combine'; ajuster(S);
    if (mode === 'deleguer') auto(S);
    return true;
  }
  function suivant(S) {
    const s = S.semaine; if (!s || s.etape === 'fini') return null;
    s.etape = ETAPES[ETAPES.indexOf(s.etape) + 1];
    if (s.etape === 'entrevues') { s.invites = suggestions(S); if (!s.invites.length) s.etape = 'reunion'; }
    if (s.etape === 'reunion') { preparerDebats(S); if (!s.debats.length) s.etape = 'liste'; }
    if (s.etape === 'liste') s.r1 = rangsDe(S);
    if (s.etape === 'fini') { S.semFaites = (S.semFaites || 0) + 1; archiver(S); }
    return s.etape;
  }
  // Le recruteur-chef termine tout ce qui reste
  function auto(S) {
    const s = S.semaine; if (!s) return;
    if (s.etape === 'accueil') { s.mode ||= 'deleguer'; s.etape = 'combine'; ajuster(S); }
    while (s.etape !== 'fini') {
      if (s.etape === 'entrevues') for (const i of s.invites) for (const k of ['travail', 'sang']) poser(S, i, k);
      if (s.etape === 'reunion') s.debats.forEach((d, n) => { if (d.choix == null) trancher(S, n, conseil(S, d)); });
      suivant(S);
    }
  }
  const deleguer = S => { if (!ouvrir(S)) return false; auto(S); return true; };

  /* ---------- Ta liste ---------- */
  const estime = (S, i) => D.rapport(S, S.P[i]).estime;
  const liste = S => (S.rep ? S.rep.classe : S.classe).slice().map(i => [i, estime(S, i)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  const classement = S => new Map(liste(S).map((i, n) => [i, n + 1]));
  const rangsDe = S => { const r = classement(S); return Object.fromEntries((S.combine?.ids || []).map(i => [i, r.get(i)])); };
  const mvt = (S, i) => { const s = S.semaine; return s?.r1?.[i] && s.r0?.[i] ? s.r0[i] - s.r1[i] : 0; };
  // Le combine enlève une bonne part de ton erreur, les entrevues un peu plus : ton évaluation se rapproche de la vérité
  const corrige = (S, i) => -D.erreur(S, S.P[i]);
  function ajuster(S) {
    const s = S.semaine, c = S.combine, aj = s.aj = {};
    for (const i of c.ids) aj[i] = corrige(S, i) * .5 + (alea(S.P[i], 'combine') - .5) * 2 - [0, 1, 3][c.med[i]];
    for (const i of Object.keys(s.ent)) for (const x of s.ent[i].q) aj[i] = (aj[i] || 0) + (x.g || 0);
    for (const i of Object.keys(s.main)) aj[i] = (aj[i] || 0) + s.main[i];
    for (const i of Object.keys(aj)) aj[i] = Math.round(borne(aj[i], -12, 12) * 100) / 100;
  }
  // Où tu devrais choisir, à peu près : la loterie n'est pas encore tirée. 0 : aucun choix cette année
  function rangPrevu(S) {
    const ordre = Eng.table(S).map(x => x.t).reverse();
    return (S.choix || []).filter(c => c.an === S.yr && c.t === S.me && c.droit === undefined).map(c => (c.ronde - 1) * 32 + (c.comp || ordre.indexOf(c.orig) + 1)).sort((a, b) => a - b)[0] || 0;
  }
  // Les joueurs à rencontrer : tes préférés parmi ceux qui pourraient encore être libres à ton tour
  const libresA = (S, rg) => { const c = D.rangs(S); return liste(S).filter(i => teste(S, i) && c.get(i) >= rg - 3); };
  const suggestions = S => { const rg = Math.min(80, rangPrevu(S) || 1), l = libresA(S, rg).slice(0, 12); return l.map((i, k) => [i, k - (S.suivis?.includes(i) ? 3 : 0)]).sort((a, b) => a[1] - b[1]).slice(0, N_INVITES).map(x => x[0]); };

  /* ---------- Les entrevues ---------- */
  const appris = p => alea(p, 'appris') < .22;
  const niveau = v => v > .28 ? 0 : v < -.28 ? 2 : 1;
  function convient(S, i, cond) {
    const p = S.P[i], c = S.combine, rg = () => D.rangs(S).get(i);
    return !cond || ({ G: () => p.p === 'G', pasG: () => p.p !== 'G', D: () => p.p === 'D', europe: () => Dp.LIEUX[p.lieu]?.continent !== 'North America', mou: () => c.r[i]?.[2] > 55, fort: () => c.r[i] && moyenne(S, i) < 30, fragile: () => c.med[i] >= 1, haut: () => rg() <= 10, bas: () => rg() > 30, frere: () => p.frere !== undefined })[cond]();
  }
  /* Trois choses à vérifier, deux questions par joueur : à toi de choisir ce qui compte. */
  const N_QUESTIONS = 2;
  const SUJETS = { travail: ['Work', 'Will he improve?', ['t'], 1.8], sang: ['Composure', 'Does he hold up in big games?', ['f', 'c'], 1], equipe: ['Team spirit', 'Does he help the room?', ['e'], .8] };
  const DITS = {
    t: ['He’s more likely to reach his potential.', 'He should improve at a normal pace.', 'He may level off sooner.'], f: ['He should keep his cool late in games.', 'Pressure neither helps him nor hurts him.', 'He could freeze in big games.'],
    c: ['He raises his game when it counts.', 'He plays big games like any other.', 'He could disappear in the playoffs.'], e: ['He’ll help your room.', 'He won’t change the mood in the room.', 'He could disrupt your room.'],
  };
  const sujetsDe = (S, i) => S.semaine.ent[i]?.q.map(x => x.k) || [];
  const restent = (S, i) => N_QUESTIONS - sujetsDe(S, i).length;
  function poser(S, i, k) {
    const s = S.semaine, e = s.ent[i] ||= { q: [] }; if (!SUJETS[k] || !s.invites.includes(i) || e.q.length >= N_QUESTIONS || e.q.some(x => x.k === k)) return null;
    const p = S.P[i], posees = new Set(Object.values(s.ent).flatMap(x => x.q.map(y => y.n))), traits = SUJETS[k][2];
    const ok = (x, n) => traits.includes(x[1]) && !posees.has(n) && convient(S, i, x[4]), pour = x => x[4] && x[4] !== 'pasG';
    // Une question faite pour lui passe devant, si elle n'a jamais servi
    const n = frais(S, 'q', Q.QUESTIONS, Q.QUESTIONS.some((x, n) => ok(x, n) && pour(x) && !S.semMem?.[`q${n}`]) ? (x, n) => ok(x, n) && pour(x) && !S.semMem?.[`q${n}`] : ok)[0];
    const [, tr, , rep] = Q.QUESTIONS[n], x = { n, k, tr }, avant = classement(S).get(i);
    // Une réponse apprise par cœur ne dit rien ; la deuxième question le sort de son texte
    if (!e.q.length && appris(p)) { x.a = 1; x.rep = frais(S, 'ap', Q.APPRISES)[1]; }
    else { x.v = niveau(Eng.traits(p)[tr] + (alea(p, `q${n}`) - .5) * .6); x.rep = rep[x.v]; x.geste = frais(S, `g${x.v}`, Q.GESTES[x.v])[1]; }
    if (!x.a && R() < .4) { const c = couleur(S, i); if (c) x.plus = c; }
    // Ce que tu apprends : son caractère, et un peu de ce que tu avais mal évalué
    const g = x.a ? 0 : (1 - x.v) * SUJETS[k][3], c = corrige(S, i) * .2;
    x.g = x.a ? 0 : Math.round((g + (g && Math.sign(c) !== Math.sign(g) ? 0 : c)) * 100) / 100;
    e.q.push(x); ajuster(S); x.m = avant - classement(S).get(i);
    return x;
  }
  // Ce que la réponse veut dire, en deux ou trois mots et une phrase
  const verdict = x => x.a ? { titre: 'Rehearsed answer', texte: 'He’s reciting. Your next question will take him off script.', ton: '' } : { titre: Q.MOTS[x.tr][x.v] || 'Nothing alarming', texte: DITS[x.tr][x.v], ton: ['v', '', 'd'][x.v] };
  // Un détail bien à lui : sa ville, sa saison, son poste
  function couleur(S, i) {
    const p = S.P[i], pr = Sl().profil(p), ligne = Sl().saison(p, S), l = Dp.LIEUX[p.lieu], ok = { G: p.p === 'G', D: p.p === 'D', F: 'CLWRW'.includes(p.p) && p.p !== 'D' && p.p !== 'G', europe: l?.continent !== 'North America', ici: l?.continent === 'North America' };
    const x = frais(S, 'co', Q.COULEURS, y => !y[0] || ok[y[0]]);
    return x[1][1].replace('{ville}', l?.ville || pr.club).replace('{pts}', ligne.split('-')[3] || '').replace('{pj}', ligne.split('-')[0]);
  }
  // Ce que l'entrevue laisse croire, trait par trait, de -1 à 1
  function lecture(S, i) {
    const s = { c: [], t: [], f: [], e: [] }, q = S.semaine.ent[i]?.q || [];
    for (const x of q) if (!x.a) s[Q.QUESTIONS[x.n][1]].push(1 - x.v);
    return { ...Object.fromEntries(Object.entries(s).map(([k, l]) => [k, l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0])), appris: q.length > 0 && q.every(x => x.a) };
  }
  // L'entrevue en deux ou trois mots, avec la citation qui le résume
  function resume(S, i) {
    const e = S.semaine?.ent[i]; if (!e?.q.length) return null;
    const l = lecture(S, i), tri = ['t', 'c', 'f', 'e'].map(k => [k, l[k]]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])), [k, v] = tri[0], cite = e.q.find(x => !x.a && Q.QUESTIONS[x.n][1] === k) || e.q[0], net = Math.abs(v) >= .4;
    return { texte: l.appris ? 'Rehearsed answers' : net ? Q.MOTS[k][v > 0 ? 0 : 2] : 'Fine, nothing more', ton: l.appris ? 'd' : !net ? '' : v > 0 ? 'v' : 'd', question: Q.QUESTIONS[cite.n][2], cite: cite.rep, traits: tri.filter(x => Math.abs(x[1]) >= .4).map(([k, v]) => Q.MOTS[k][v > 0 ? 0 : 2]) };
  }

  /* ---------- La réunion des dépisteurs ---------- */
  /* Deux dépisteurs, deux joueurs voisins sur ta liste. Leur désaccord est réel : chacun a vu son joueur, un des deux le connaît mieux.
     Le mieux informé a raison trois fois sur quatre : l'écouter améliore vraiment ta liste. */
  const vraie = p => p.pot + Eng.ovr(p) * D.PRET;
  function preparerDebats(S) {
    const s = S.semaine; if (s.debats.length) return;
    const rg = Math.min(80, rangPrevu(S) || 15), l = liste(S).slice(0, Math.max(60, rg + 25)), pris = new Set(), paires = [], vus = new Map(l.map(i => [i, Dp.temoins(S, S.P[i])]));
    for (let k = 0; k < l.length; k++) for (let j = k + 1; j < Math.min(l.length, k + 8); j++) {
      const [x, y] = [l[k], l[j]], ecart = estime(S, x) - estime(S, y), vrai = vraie(S.P[x]) - vraie(S.P[y]);
      if (ecart > 9 || Math.abs(vrai) < 2 || S.P[x].l === S.P[y].l) continue;
      paires.push([x, y, Math.abs(k + 1 - rg) * .35 + ecart * .4 - Math.min(8, Math.abs(vrai)) * .5 + R() * 3, k, vrai > 0 ? x : y]);
    }
    paires.sort((a, b) => a[2] - b[2]);
    const usage = {}, force = [1, 2, 3].map(() => R() < .75);
    for (let n = 0; n < N_DEBATS; n++) for (const [x, y, , k, bon] of paires) {
      if (pris.has(x) || pris.has(y)) continue;
      const d = debat(S, x, y, k, force[n] ? bon : bon === x ? y : x, vus, usage); if (!d) continue;
      pris.add(x); pris.add(y); usage[d.a.s] = usage[d.b.s] = 1; s.debats.push(d); break;
    }
    s.debats.sort((a, b) => a.k - b.k);
  }
  // `fort` : le joueur défendu par celui qui sait. null si les témoins manquent
  function debat(S, x, y, k, fort, vus, usage) {
    const faible = fort === x ? y : x, libre = l => l.filter(t => !usage[t.s.id]).concat(l.filter(t => usage[t.s.id]));
    const t1 = libre(vus.get(fort))[0]; if (!t1) return null;
    const b1 = Dp.barres(t1.cr), t2 = libre(vus.get(faible)).find(t => t.s !== t1.s && Dp.barres(t.cr) < b1); if (!t2) return null;
    const cote = (t, i) => ({ s: t.s.id, nom: t.s.nom, n: Dp.matchs(t.n), b: Dp.barres(t.cr), i }), a = cote(t1, fort), b = cote(t2, faible), mots = [];
    for (const c of [a, b]) c.dit = plaide(S, c, c === a ? b : a, mots);
    const l = liste(S); return { x, y, k, a, b, rg: { [x]: l.indexOf(x) + 1, [y]: l.indexOf(y) + 1 }, choix: null };
  }
  const PEU = ['I only saw him {n} times, but {x} got my attention.', 'Solid, but I haven’t seen him much against the best.', 'I’ve got a good feeling about {x}. For what it’s worth.', 'I came across him {n} times. Enough to want to talk about it.', 'I haven’t seen everything from {x}, but I like what I saw.', '{x} reminds me of other players who made it. I haven’t seen enough games to be sure.'];
  function plaide(S, c, eux, mots) {
    if (c.b <= 2) { const [, t] = frais(S, 'pe', PEU, t => !mots.includes(t) && (c.n > 1 || !t.includes('{n}'))); mots.push(t); return t.replace('{x}', S.P[c.i].l).replace('{n}', c.n); }
    const x = S.P[c.i], y = S.P[eux.i], ligne = Sl().saison(x, S), ex = resume(S, c.i), r = teste(S, c.i) ? meilleur(S, c.i) : null, sc = (S.scouts || []).find(s => s.id === c.s) || {}, cat = Eng.cat(x);
    const faible = () => { const f = t => { const l = Eng.roster(S, S.me).filter(p => Eng.cat(p) === t).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)).slice(0, t === 'G' ? 1 : 6); return l.reduce((s, p) => s + Eng.ovr(p), 0) / (l.length || 1); }; return ['F', 'D', 'G'].sort((a, b) => f(a) - f(b))[0]; };
    const ok = { tete: () => true, tout: () => true, vu: () => c.n >= 4, region: () => sc.ville === x.lieu, test: () => r && r[1] <= 12, marge: () => false, bati: () => false, genou: () => teste(S, c.i) && S.combine.med[eux.i] === 2 && !S.combine.med[c.i], saison: () => x.p !== 'G' && +ligne.split('-')[3] >= 45, besoin: () => faible() === cat && Eng.cat(y) !== cat, caractere: () => ex?.ton === 'v' };
    const precis = t => !['tete', 'tout'].includes(t);
    const neuf = z => !mots.includes(z[1]), permis = ([t, z]) => ok[t]() && !mots.includes(t) && neuf([t, z]);
    const l = Q.POUR.some(z => permis(z) && precis(z[0])) ? z => permis(z) && precis(z[0]) : z => ok[z[0]]() && !precis(z[0]) && neuf(z);
    const [, [t, texte]] = frais(S, 'po', Q.POUR, l);
    if (precis(t)) mots.push(t); mots.push(texte);
    return texte.replaceAll('{x}', x.l).replaceAll('{y}', y.l).replace('{n}', c.n).replace('{ville}', Dp.LIEUX[x.lieu]?.ville || '').replace('{test}', r ? `${nieme(r[1])} ${TESTS[r[0]][1]}` : '').replace('{saison}', ligne).replace('{poste}', POSTES[x.p]).replace('{mot}', ex?.texte || '');
  }
  // Le recruteur-chef écoute celui qui connaît le mieux son joueur
  const conseil = (S, d) => d.a.b >= d.b.b ? d.a.i : d.b.i;
  function trancher(S, n, i) {
    const s = S.semaine, d = s.debats[n]; if (!d || d.choix != null || (i !== d.x && i !== d.y)) return false;
    const autre = i === d.x ? d.y : d.x, ecart = estime(S, autre) - estime(S, i);
    // Ton choix monte et l'autre descend ; déjà devant, l'écart se confirme
    d.choix = i; const pas = ecart >= 0 ? (ecart + 1.2) / 2 : .6;
    s.main[i] = (s.main[i] || 0) + pas; s.main[autre] = (s.main[autre] || 0) - pas;
    ajuster(S);
    return true;
  }
  const debatDe = (S, i) => S.semaine?.debats.find(d => d.choix != null && (d.x === i || d.y === i)) || null;
  /* ---------- Le bilan ---------- */
  // Pourquoi il est là sur ta liste : une seule raison, la plus parlante. `long` : les deux plus fortes
  function raison(S, i, long = false) {
    const s = S.semaine?.an === S.yr && S.semaine.etape !== 'accueil' ? S.semaine : null; if (!s) return '';
    const l = [], d = debatDe(S, i), x = resume(S, i), al = teste(S, i) && alerte(S, i), m = (s.r1 && mvt(S, i)) || 0;
    if (al?.risque) l.push(al.texte.split(': ')[0]);
    if (x && x.ton) l.push(x.texte);
    if (d) l.push(d.choix === i ? 'Debate won' : 'Debate lost');
    if (!l.length && m && teste(S, i)) l.push(surprise(S, i, m > 0));
    if (!l.length && al) l.push(al.texte);
    if (!l.length && x) l.push(x.texte);
    return l.slice(0, long ? 2 : 1).map((t, n) => n ? t.charAt(0).toLowerCase() + t.slice(1) : t).join(' · ');
  }
  // Ce qui plaide pour lui, sinon rien : pour un joueur à viser
  const atout = (S, i) => { const d = debatDe(S, i), x = resume(S, i); return x?.ton === 'v' || d?.choix === i || (!d && !x && mvt(S, i) > 0) ? raison(S, i) : ''; };
  const risque = (S, i) => teste(S, i) && S.combine.med[i] === 2;
  // Ce qui a le plus bougé, dans l'ordre de ta liste : [joueur, rang, mouvement]
  function changements(S) {
    const s = S.semaine, l = liste(S), parle = i => s.ent[i]?.q.length || debatDe(S, i);
    const c = l.slice(0, 50).map((i, k) => [i, k + 1, mvt(S, i)]), tri = c.slice(1).filter(x => x[2]).map(x => [x, Math.abs(x[2]) / (x[1] + 4) + (parle(x[0]) ? 2 : 0)]).sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => x[0]);
    return [c[0], ...tri.sort((a, b) => a[1] - b[1])];
  }
  // Pour ton choix : deux noms à viser qui devraient être libres, et un danger à connaître
  function cibles(S) {
    const rg = rangPrevu(S); if (!rg) return null;
    const l = liste(S), libres = libresA(S, Math.min(80, rg)), bons = libres.filter(i => !risque(S, i)).slice(0, 2), mal = libres.slice(0, 15).find(i => risque(S, i));
    return { rang: rg, viser: bons.map(i => [i, l.indexOf(i) + 1]), risque: mal === undefined ? null : [mal, l.indexOf(mal) + 1] };
  }

  /* ---------- Ce qu'on en garde ---------- */
  // Trois pastilles pour la salle du repêchage : [texte, ton]
  function pastilles(S, i) {
    const s = S.semaine?.an === S.yr ? S.semaine : null, vu = s && s.etape !== 'accueil' && teste(S, i), x = s && resume(S, i), m = vu && medic(S.P[i]);
    const [k, n] = vu ? meilleur(S, i) : [], [k2, n2] = vu ? pire(S, i) : [];
    return {
      combine: !vu ? ['Not invited', 'nx'] : n <= 15 && moyenne(S, i) < 52 ? [`${nieme(n)} ${TESTS[k][1]}`, 'v'] : n2 > 85 && moyenne(S, i) > 58 ? [`${nieme(n2)} ${TESTS[k2][1]}`, 'd'] : ['Average', ''],
      entrevue: !x ? ['Not met', 'nx'] : [x.texte, x.ton],
      medical: !vu ? ['Unknown', 'nx'] : m.n ? [m.zone, m.n === 2 ? 'd' : ''] : ['Healthy', 'v'],
    };
  }
  // Les quatre boîtes du dossier : [titre, l'essentiel, le détail, ton]
  function boites(S, i) {
    const pa = pastilles(S, i), s = S.semaine, vu = teste(S, i) && s && s.etape !== 'accueil', x = s && resume(S, i), d = s && debatDe(S, i), m = vu && medic(S.P[i]);
    const pour = d && [d.a, d.b].find(c => c.i === i), autre = d && S.P[d.x === i ? d.y : d.x].l;
    return [
      ['Combine', pa.combine[0], vu ? [mot(S, i).replace(`${pa.combine[0]}.`, '').trim() || 'Average elsewhere.', S.combine.mvt[i] ? `${S.combine.mvt[i] > 0 ? 'He’s up' : 'He’s down'} ${Math.abs(S.combine.mvt[i])} spot${Math.abs(S.combine.mvt[i]) !== 1 ? 's' : ''} with Central Scouting.` : ''].filter(Boolean).join(' ') : 'Outside Central Scouting’s top 100.', pa.combine[1]],
      ['Interview', pa.entrevue[0], x ? `“${x.cite}”` : 'You know nothing about his character.', pa.entrevue[1]],
      ['Medical', pa.medical[0], vu ? m.texte : 'No exam.', pa.medical[1]],
      ['Debate', d ? (d.choix === i ? `Ahead of ${autre}` : `Behind ${autre}`) : 'Not debated', d ? `${pour.nom} argued for him (seen ${((n,m)=>n+" "+(+n===1?m:m+"s"))(pour.n,'time')}).` : 'Your scouts agree on him.', d ? (d.choix === i ? 'v' : 'd') : 'nx'],
    ];
  }
  // Les signaux qui ne racontent pas la même histoire : à toi de trancher
  function signaux(S, i) {
    const l = [], r = D.rapport(S, S.P[i]), rg = D.rangs(S).get(i);
    if (teste(S, i)) { const m = moyenne(S, i);
      if (m < 36) l.push([1, 'he shone at the combine']); if (m > 66) l.push([-1, 'he disappointed at the combine']); if (S.combine.med[i] === 2) l.push([-1, 'the doctor is worried']); }
    const x = S.semaine && resume(S, i); if (x?.ton === 'v') l.push([1, 'his interview went over well']); if (x?.ton === 'd') l.push([-1, 'his interview leaves some doubt']);
    if (r.avis.length >= 2) { const a = r.avis.map(v => v.vu), moy = a.reduce((s, v) => s + v, 0) / a.length; if (moy >= 84 && rg > 12) l.push([1, 'your scouts like him more than Central Scouting does']); if (moy < 74 && rg <= 20) l.push([-1, 'your scouts like him less than Central Scouting does']); }
    return l;
  }
  function contradiction(S, i) {
    const l = signaux(S, i), p = l.find(x => x[0] > 0), m = l.find(x => x[0] < 0);
    return p && m ? `Mixed signals: ${p[1]}, but ${m[1]}.` : '';
  }
  // Les débats restent au dossier : on saura un jour quel dépisteur avait raison
  function archiver(S) {
    const l = S.debatsVus ||= [];
    for (const d of S.semaine.debats) if (d.choix != null) l.push({ an: 2026 + S.yr, i: d.choix, autre: d.choix === d.x ? d.y : d.x, pour: (d.a.i === d.choix ? d.a : d.b).nom, contre: (d.a.i === d.choix ? d.b : d.a).nom });
    S.debatsVus = l.slice(-40);
  }
  /* À la fin du repêchage : ce que tu savais de tes choix les suit sur leur fiche. */
  function noter(S) {
    if (S.semaine?.an !== S.yr || !S.rep) return;
    for (const f of S.rep.faits) if (f.t === S.me) S.P[f.i].sem = { t: S.me, an: 2026 + S.yr, b: boites(S, f.i).map(x => x.slice()) };
  }
  function ranger(S) { delete S.combine; for (const p of S.P) delete p.cenA; }

  return { ETAPES, JOURS, CALENDRIER, TESTS, SUJETS, N_QUESTIONS, N_INVITES, actif, ouvrir, enCours, jour, premiere, choisir, suivant, auto, deleguer, combine, bilanCombine, surprise, alerte, risque, medic, teste, meilleur, pire, moyenne, mot, nieme, suggestions, rangPrevu, appris, poser, restent, sujetsDe, verdict, lecture, resume, trancher, conseil, debatDe, raison, atout, mvt, changements, cibles, liste, pastilles, boites, signaux, contradiction, noter, ranger };
})();
if (typeof module !== 'undefined') module.exports = Semaine;
