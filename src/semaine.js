/* La semaine du repêchage : combine, entrevues, souper, réunion des dépisteurs, puis ta liste.
   Le combine est commun à la ligue (S.combine) ; les entrevues et la liste appartiennent à chaque DG (S.semaine).
   Aucun accès à la page. */
const Semaine = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const D = typeof Repechage !== 'undefined' ? Repechage : require('./draft.js');
  const Dp = typeof Depistage !== 'undefined' ? Depistage : require('./depistage.js');
  const Q = typeof Entrevues !== 'undefined' ? Entrevues : require('./entrevues.js');
  const Sl = () => typeof Salle !== 'undefined' ? Salle : require('./draftroom.js');
  const R = Math.random, borne = (x, a, b) => Math.max(a, Math.min(b, x));
  const ETAPES = ['accueil', 'combine', 'invites', 'entrevues', 'souper', 'reunion', 'liste', 'fini'];
  // Le jour de juin où chaque étape a lieu
  const JOURS = { accueil: 13, combine: 14, invites: 15, entrevues: 17, souper: 18, reunion: 21, liste: 22, fini: 24 };
  const CALENDRIER = [[14, 15, 'Combine', 'combine'], [17, 17, 'Entrevues', 'entrevues'], [18, 18, 'Souper', 'souper'], [21, 22, 'Réunion des dépisteurs', 'reunion'], [25, 25, 'Repêchage, 1re ronde', 'rep'], [26, 26, 'Repêchage, suite', 'rep']];
  const INVITES = 100, POSTES = { C: 'centres', AG: 'ailiers', AD: 'ailiers', D: 'défenseurs', G: 'gardiens' };
  // Hasard stable : le même joueur donne toujours la même chose
  const alea = (p, sel) => { let h = 2166136261; for (const c of `${p.i}|${p.f}|${p.l}|${sel}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
  const nom = p => `${p.f} ${p.l}`, nieme = n => n === 1 ? '1er' : `${n}e`;

  /* ---------- Le combine ---------- */
  const TESTS = [['Sprint', 'au sprint', 'Patinage'], ['Sauts', 'aux sauts', 'Explosivité'], ['Wingate', 'au Wingate', 'Force et combativité'], ['VO2 max', 'au VO2 max', 'Endurance'], ['Force', 'en force', 'Force physique']];
  const MEDICAL = [
    ['Genou', 'jambe', 'Ligament du genou réparé. Il pourrait céder encore.', 'Vieille entorse au genou, à surveiller.'],
    ['Épaule', '', 'Épaule instable, déjà opérée deux fois.', 'Épaule opérée l’été dernier. Elle guérit bien.'],
    ['Commotions', '', 'Trois commotions en deux ans. Le médecin est inquiet.', 'Commotion en février. Quelques maux de tête depuis.'],
    ['Dos', '', 'Hernie dans le bas du dos. Ça va revenir.', 'Raideurs au dos, à surveiller.'],
    ['Hanche', 'jambe', 'Hanches très usées pour son âge.', 'Hanche un peu coincée, à surveiller.'],
    ['Cheville', 'jambe', 'Cheville fracturée deux fois au même endroit.', 'Cheville encore raide après une fracture.'],
  ];
  // Le dossier médical suit la vraie fragilité du joueur, avec un peu d'erreur. n : 0 sain, 1 à surveiller, 2 à risque
  function medic(p) {
    const v = Eng.fragile(p) + (alea(p, 'medec') - .5) * .26, n = v > 1.27 ? 2 : v > 1.16 ? 1 : 0, m = MEDICAL[Math.floor(alea(p, 'zone') * MEDICAL.length)];
    return { n, zone: n ? m[0] : '', jambe: !!(n && m[1]), texte: n ? m[n === 2 ? 2 : 3] : alea(p, 'gueri') < .2 ? `${m[0] === 'Commotions' ? 'Commotion' : `Blessure (${m[0].toLowerCase()})`} l’an dernier, guérie. Aucune séquelle.` : 'Aucun problème.' };
  }
  // Ceux que la centrale surévalue sont souvent déjà bâtis ; ceux qu'elle rate n'ont souvent jamais touché à une barre
  const marge = p => borne(-(p.cenA ?? p.cen ?? 0) / 8 * .7 + (alea(p, 'marge') - .5) * 1.1, -1.5, 1.5);
  const corps = p => { const z = marge(p); return z > .32 ? 1 : z < -.62 ? -1 : 0; };
  const actif = S => S.ph === 'done' && !!S.classe && (S.anRep ?? 0) < S.yr;
  function combine(S) {
    if (S.combine?.an === S.yr || !S.classe) return S.combine || null;
    const avant = D.rangs(S), ids = [...S.classe].sort((a, b) => avant.get(a) - avant.get(b)).slice(0, INVITES), c = S.combine = { an: S.yr, ids, r: {}, corps: {}, med: {}, mvt: {} };
    const notes = i => {
      const p = S.P[i], h = k => Eng.hab(p, k), z = marge(p), bruit = () => (R() - R()) * 13, base = Eng.ovr(p) * .5;
      const l = p.p === 'G' ? [h('lat'), h('ref'), h('end'), h('end'), h('dur')] : [(h('vit') + h('acc') + h('agi')) / 3, (h('acc') + h('for')) / 2, (h('for') + h('com')) / 2, h('end'), h('for')];
      return l.map((x, n) => x - base + bruit() - (n === 4 || n === 2 ? z * 5 : z * 1.5));
    };
    const n = new Map(ids.map(i => [i, notes(i)]));
    TESTS.forEach((_, t) => [...ids].sort((a, b) => n.get(b)[t] - n.get(a)[t]).forEach((i, k) => (c.r[i] ||= [])[t] = k + 1));
    for (const i of ids) {
      const p = S.P[i], m = medic(p), forme = .5 - c.r[i].reduce((s, x) => s + x, 0) / 5 / INVITES;
      c.corps[i] = corps(p); c.med[i] = m.n; p.cenA = p.cen || 0;
      // La centrale et les autres DG se laissent impressionner par les athlètes, et reculent devant un dossier médical
      p.cen = Math.round((p.cenA + forme * 7 - [0, 1, 3.5][m.n]) * 100) / 100;
    }
    const apres = D.rangs(S);
    for (const i of ids) c.mvt[i] = avant.get(i) - apres.get(i);
    c.ids = ids.sort((a, b) => apres.get(a) - apres.get(b));
    return c;
  }
  const teste = (S, i) => !!S.combine && S.combine.an === S.yr && !!S.combine.r[i];
  const meilleur = (S, i) => { const r = S.combine.r[i], k = r.indexOf(Math.min(...r)); return [k, r[k]]; };
  const pire = (S, i) => { const r = S.combine.r[i], k = r.indexOf(Math.max(...r)); return [k, r[k]]; };
  const rangDit = n => n <= 15 || n > 75 ? nieme(n) : 'dans la moyenne';
  const moyenne = (S, i) => S.combine.r[i].reduce((s, x) => s + x, 0) / 5;
  const CORPS = { 1: 'Jamais entraîné : grosse marge.', '-1': 'Déjà bâti : moins de marge.', 0: '' };
  // La phrase du préparateur physique sur un joueur
  function mot(S, i) {
    const p = S.P[i], c = S.combine, [k, n] = meilleur(S, i), [k2, n2] = pire(S, i), m = medic(p), l = [];
    if (n <= 15) l.push(`${nieme(n)} ${TESTS[k][1]}.`);
    if (n2 > 75) l.push(`${nieme(n2)} ${TESTS[k2][1]}.`);
    if (!l.length) l.push('Dans la moyenne partout.');
    if (m.jambe && c.r[i][1] > 30) l.push('Une jambe pousse moins que l’autre.');
    if (c.corps[i]) l.push(CORPS[c.corps[i]]);
    return l.join(' ');
  }
  function aRetenir(S) {
    const c = S.combine, tri = [...c.ids].sort((a, b) => moyenne(S, a) - moyenne(S, b)), haut = new Set(c.ids.slice(0, 60));
    return { bons: tri.filter(i => haut.has(i)).slice(0, 5), mauvais: tri.filter(i => haut.has(i)).slice(-4).reverse(), medical: c.ids.filter(i => c.med[i] === 2).slice(0, 5) };
  }
  const PREPA = {
    bati: ['{a} soulève déjà comme un vétéran. Il est beau à voir, mais il est presque fini de bâtir.', 'Tout le monde va parler de {a}. Moi, je me demande ce qu’il lui reste à gagner.', '{a} gagne au gymnase. Sur la glace, je veux voir la suite avant de crier au génie.'],
    brut: ['{b} a fini loin en force. Il n’a jamais eu de programme. Donnez-le-moi deux étés.', 'Je n’ai pas vu un mauvais athlète en {b}. J’ai vu quelqu’un qui commence.', 'Ne biffez pas {b} à cause de la barre. Sa charpente peut prendre vingt livres.'],
    genou: ['{g} : j’ai montré les images au médecin. On s’est regardés sans rien dire.', 'Si vous prenez {g}, gardez-moi une place à la clinique.', 'Pour {g}, je ne signe rien. Le risque est réel.'],
    rien: ['Une cuvée sans surprise. Fiez-vous à ce que vous avez vu sur la glace.', 'Un vélo ne marque pas de buts. Gardez ça en tête.'],
  };
  function prepa(S) {
    if (S.semaine?.prepa) return S.semaine.prepa;
    const c = S.combine, t = c.ids.slice(0, 50), a = t.find(i => c.corps[i] === -1 && moyenne(S, i) < 40), b = t.find(i => c.corps[i] === 1), g = t.find(i => c.med[i] === 2);
    const l = [a && ['bati', a], b && ['brut', b], g && ['genou', g]].filter(Boolean).slice(0, 2);
    const texte = l.length ? l.map(([k, i]) => frais(S, `p${k}`, PREPA[k])[1].replace(/\{\w\}/, S.P[i].l)).join(' ') : frais(S, 'prien', PREPA.rien)[1];
    if (S.semaine) S.semaine.prepa = texte;
    return texte;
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
    if (S.semaine?.an !== S.yr) S.semaine = { an: S.yr, mode: null, etape: 'accueil', invites: [], ent: {}, aj: {}, main: {}, debats: [] };
    return S.semaine;
  }
  const enCours = S => !!S.semaine && S.semaine.an === S.yr && S.semaine.etape !== 'fini' && actif(S);
  // Le jour affiché dans l'en-tête, en juin
  const jour = S => S.ph === 'repechage' && S.rep ? (S.rep.n < 32 ? 25 : 26) : S.semaine?.an === S.yr && actif(S) ? JOURS[S.semaine.etape] : null;
  const premiere = S => !S.semFaites;
  const nInvites = S => S.semaine.mode === 'essentiel' ? 2 : 5, nDebats = S => S.semaine.mode === 'essentiel' ? 3 : 6;
  function choisir(S, mode) {
    const s = S.semaine; if (!s || s.etape !== 'accueil') return false;
    s.mode = mode; s.etape = 'combine'; ajuster(S);
    if (mode === 'deleguer') auto(S);
    return true;
  }
  function suivant(S) {
    const s = S.semaine; if (!s) return null;
    let n = ETAPES.indexOf(s.etape) + 1;
    if (ETAPES[n] === 'invites' && s.mode === 'essentiel') { s.invites = suggestions(S).slice(0, 2); n++; }
    if (ETAPES[n] === 'entrevues' && !s.invites.length) n++;
    if (ETAPES[n] === 'souper' && (!s.invites.length || s.mode === 'essentiel')) { if (s.invites.length) souper(S, favori(S)); n++; }
    s.etape = ETAPES[n];
    if (s.etape === 'reunion') preparerDebats(S);
    if (s.etape === 'reunion' && !s.debats.length) s.etape = 'liste';
    if (s.etape === 'liste') etager(S);
    if (s.etape === 'fini') { S.semFaites = (S.semFaites || 0) + 1; archiver(S); }
    return s.etape;
  }
  // Le recruteur-chef termine tout ce qui reste
  function auto(S) {
    const s = S.semaine; if (!s) return;
    if (s.etape === 'accueil') { s.mode ||= 'deleguer'; s.etape = 'combine'; ajuster(S); }
    while (s.etape !== 'fini') {
      if (s.etape === 'invites') for (const i of suggestions(S)) if (s.invites.length < nInvites(S) && !s.invites.includes(i)) s.invites.push(i);
      if (s.etape === 'entrevues') for (const i of s.invites) while (questions(S, i).length) poser(S, i, 0);
      if (s.etape === 'souper' && s.souper == null) souper(S, favori(S));
      if (s.etape === 'reunion') s.debats.forEach((d, n) => { if (d.choix == null) trancher(S, n, conseil(S, d)); });
      suivant(S);
    }
  }
  const deleguer = S => { if (!ouvrir(S)) return false; auto(S); return true; };

  /* ---------- Ta liste ---------- */
  const estime = (S, i) => D.rapport(S, S.P[i]).estime;
  const liste = S => (S.rep ? S.rep.classe : S.classe).slice().map(i => [i, estime(S, i)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  // Ce que la semaine change à l'évaluation de chaque joueur, pour toi seulement
  function ajuster(S) {
    const s = S.semaine, c = S.combine, aj = s.aj = {};
    for (const i of c.ids) aj[i] = c.corps[i] * 2 - [0, 1, 3][c.med[i]] + (s.main[i] || 0);
    for (const i of Object.keys(s.ent)) { const l = lecture(S, +i); aj[i] = (aj[i] || 0) + l.t * 2.4 + l.f + l.c * .8 + l.e * .6 - (l.appris ? 1.2 : 0); }
    for (const i of Object.keys(aj)) aj[i] = borne(aj[i], -7, 7);
    for (const i of Object.keys(s.main)) if (!c.r[i]) aj[i] = (aj[i] || 0) + s.main[i];
  }
  // Où tu devrais choisir, à peu près : la loterie n'est pas encore tirée
  function rangPrevu(S) {
    const ordre = Eng.table(S).map(x => x.t).reverse();
    const l = (S.choix || []).filter(c => c.an === S.yr && c.t === S.me && c.ronde <= 2).map(c => (c.ronde - 1) * 32 + (c.comp || ordre.indexOf(c.orig) + 1)).sort((a, b) => a - b);
    return l[0] || 64;
  }
  // Ceux que ton recruteur-chef inviterait : autour de ton rang, et ceux sur qui les signaux se contredisent
  function suggestions(S) {
    const l = liste(S).filter(i => teste(S, i)), rg = Math.min(60, rangPrevu(S)), n = nInvites(S);
    return l.map((i, k) => [i, Math.abs(k + 1 - rg) - (contradiction(S, i) ? 4 : 0) - (S.suivis?.includes(i) ? 6 : 0) + (k + 1 < rg - 4 ? 6 : 0)]).sort((a, b) => a[1] - b[1]).slice(0, n).map(x => x[0]);
  }

  /* ---------- Les entrevues ---------- */
  function inviter(S, i) {
    const s = S.semaine; if (s?.etape !== 'invites' || !teste(S, i)) return { ok: false, raison: 'Seuls les joueurs du combine peuvent être rencontrés.' };
    if (s.invites.includes(i)) { s.invites = s.invites.filter(x => x !== i); return { ok: true }; }
    if (s.invites.length >= nInvites(S)) return { ok: false, raison: `Tu as ${nInvites(S)} places. Retire quelqu’un d’abord.` };
    s.invites.push(i); return { ok: true };
  }
  const appris = p => alea(p, 'appris') < .22;
  const niveau = v => v > .28 ? 0 : v < -.28 ? 2 : 1;
  function convient(S, i, cond) {
    const p = S.P[i], c = S.combine, rg = () => D.rangs(S).get(i);
    return !cond || ({ G: () => p.p === 'G', pasG: () => p.p !== 'G', D: () => p.p === 'D', europe: () => Dp.LIEUX[p.lieu]?.continent !== 'Amérique du Nord', mou: () => c.r[i]?.[2] > 55, fort: () => c.r[i] && moyenne(S, i) < 30, fragile: () => c.med[i] >= 1, haut: () => rg() <= 10, bas: () => rg() > 30, frere: () => p.frere !== undefined })[cond]();
  }
  const N_QUESTIONS = 3;
  // Les trois questions proposées, de trois familles différentes ; aucune ne revient dans la même semaine
  function questions(S, i) {
    const s = S.semaine, e = s.ent[i] ||= { q: [] };
    if (e.q.length >= N_QUESTIONS) return [];
    if (!e.off) {
      const posees = new Set(Object.values(s.ent).flatMap(x => x.q.map(y => y.n))), vues = new Set([...posees, ...(s.vues || [])]), prises = [];
      for (let k = 0; k < 3; k++) {
        const libre = (x, n) => !posees.has(n) && !prises.includes(n) && !prises.some(m => Q.QUESTIONS[m][0] === x[0]) && convient(S, i, x[4]);
        // Une question faite pour lui passe devant, une fois par entrevue
        const pour = k === 0 && (x => x[4] && !['pasG'].includes(x[4])), a = (x, n) => libre(x, n) && !vues.has(n);
        const l = Q.QUESTIONS.some((x, n) => a(x, n) && pour && pour(x) && !S.semMem?.[`q${n}`]) ? (x, n) => a(x, n) && pour(x) && !S.semMem?.[`q${n}`] : Q.QUESTIONS.some(a) ? a : libre;
        prises.push(frais(S, 'q', Q.QUESTIONS, l)[0]);
      }
      (s.vues ||= []).push(...prises);
      e.off = prises.sort(() => R() - .5);
    }
    return e.off.map(n => ({ n, famille: Q.FAMILLES[Q.QUESTIONS[n][0]], texte: Q.QUESTIONS[n][2] }));
  }
  function poser(S, i, k) {
    const e = S.semaine.ent[i], o = questions(S, i)[k]; if (!o) return null;
    const p = S.P[i], [, tr, , rep] = Q.QUESTIONS[o.n], v = Eng.traits(p)[tr], x = { n: o.n };
    if (appris(p)) { x.a = 1; x.rep = frais(S, 'ap', Q.APPRISES)[1]; x.note = frais(S, 'na', Q.NOTE_APPRISE)[1]; }
    else { x.v = niveau(v + (alea(p, `q${o.n}`) - .5) * .9); x.rep = rep[x.v]; x.note = frais(S, `n${tr}${x.v}`, Q.NOTES[tr][x.v])[1]; x.geste = frais(S, `g${x.v}`, Q.GESTES[x.v])[1]; }
    if (!x.a && !e.q.some(y => y.plus) && R() < .5) { const c = couleur(S, i); if (c) x.plus = c; }
    e.q.push(x); S.semMem[`q${o.n}`] = (S.semMem[`q${o.n}`] || 0) + 1; delete e.off; ajuster(S);
    return x;
  }
  // Un détail bien à lui : sa ville, sa saison, son poste
  function couleur(S, i) {
    const p = S.P[i], pr = Sl().profil(p), ligne = Sl().saison(p, S), l = Dp.LIEUX[p.lieu], ok = { G: p.p === 'G', D: p.p === 'D', F: 'CAGAD'.includes(p.p) && p.p !== 'D' && p.p !== 'G', europe: l?.continent !== 'Amérique du Nord', ici: l?.continent === 'Amérique du Nord' };
    const x = frais(S, 'co', Q.COULEURS, y => !y[0] || ok[y[0]]);
    return x[1][1].replace('{ville}', l?.ville || pr.club).replace('{pts}', ligne.split('-')[3] || '').replace('{pj}', ligne.split('-')[0]);
  }
  // Relancer sur la dernière réponse, une fois par entrevue : les phrases apprises craquent
  const relancable = (S, i) => { const e = S.semaine.ent[i]; return !!e?.q.length && !e.rel; };
  function relancer(S, i) {
    if (!relancable(S, i)) return null;
    const p = S.P[i], e = S.semaine.ent[i], x = e.q.at(-1), tr = Q.QUESTIONS[x.n][1], v = niveau(Eng.traits(p)[tr] + (alea(p, 'rel') - .5) * .3);
    e.rel = { tr, v, q: frais(S, 're', Q.RELANCES)[1], rep: x.a ? frais(S, 'cr', Q.CRAQUE)[1] : frais(S, `s${tr}${v}`, Q.SUITES[tr][v])[1], note: x.a ? frais(S, 'nc', Q.NOTE_CRAQUE)[1] : v === x.v ? 'Même son de cloche. Je le crois.' : 'Ce n’est pas tout à fait ce qu’il disait il y a une minute.', craque: !!x.a };
    x.rel = 1; ajuster(S);
    return e.rel;
  }
  // Ce que l'entrevue laisse croire, trait par trait, de -1 à 1
  function lecture(S, i) {
    const e = S.semaine.ent[i], s = { c: [], t: [], f: [], e: [] };
    for (const x of e?.q || []) if (!x.a) s[Q.QUESTIONS[x.n][1]].push(1 - x.v);
    if (e?.rel) s[e.rel.tr].push(1 - e.rel.v, 1 - e.rel.v);
    if (S.semaine.souper === i) for (const [k, v] of S.semaine.scene.vu) s[k].push(v, v, v);
    const o = Object.fromEntries(Object.entries(s).map(([k, l]) => [k, l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0]));
    return { ...o, appris: !!e?.q.some(x => x.a) };
  }
  // L'entrevue en deux ou trois mots, avec la citation qui le résume
  function resume(S, i) {
    const e = S.semaine?.ent[i]; if (!e?.q.length) return null;
    const l = lecture(S, i), tri = ['c', 't', 'f', 'e'].map(k => [k, l[k]]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])), [k, v] = tri[0], cite = e.q.find(x => !x.a && Q.QUESTIONS[x.n][1] === k) || e.q[0], soupe = S.semaine.souper === i;
    const texte = l.appris && !soupe ? 'Réponses apprises' : Math.abs(v) < .4 ? 'Correct, sans plus' : Q.MOTS[k][v > 0 ? 0 : 2];
    return { texte, ton: l.appris && !soupe ? 'd' : Math.abs(v) < .4 ? '' : v > 0 ? 'v' : 'd', question: Q.QUESTIONS[cite.n][2], cite: cite.rep, souper: soupe, traits: tri.filter(x => Math.abs(x[1]) >= .4).map(([k, v]) => Q.MOTS[k][v > 0 ? 0 : 2]) };
  }
  const favori = S => S.semaine.invites.slice().sort((a, b) => estime(S, b) - estime(S, a))[0];
  // Le souper : l'esprit d'équipe et son trait le plus marqué, sans masque
  function souper(S, i) {
    const s = S.semaine; if (s.souper != null || !s.invites.includes(i)) return null;
    const p = S.P[i], t = Eng.traits(p), autre = ['c', 't', 'f'].sort((a, b) => Math.abs(t[b]) - Math.abs(t[a]))[0];
    s.souper = i;
    s.scene = { vu: ['e', autre].map(k => [k, t[k] >= 0 ? 1 : -1]), textes: ['e', autre].map(k => frais(S, `so${k}${t[k] >= 0 ? 0 : 1}`, Q.SOUPER[k][t[k] >= 0 ? 0 : 1])[1]), fin: appris(p) ? Q.SOUPER_FAUX : Q.SOUPER_VRAI };
    ajuster(S);
    return s.scene;
  }

  /* ---------- La réunion des dépisteurs ---------- */
  const regionDe = s => s.ville != null ? Dp.LIEUX[s.ville].ville : s.fort;
  function preparerDebats(S) {
    const s = S.semaine; if (s.debats.length) return;
    const l = liste(S).slice(0, 60), rg = Math.min(50, rangPrevu(S)), pris = new Set(), paires = [];
    for (let k = 0; k < l.length; k++) for (let j = k + 1; j < Math.min(l.length, k + 5); j++) {
      const ecart = estime(S, l[k]) - estime(S, l[j]);
      if (ecart < 6) paires.push([l[k], l[j], Math.abs(k + 1 - rg) * .35 + ecart - (s.ent[l[k]] || s.ent[l[j]] ? 5 : 0) - (contradiction(S, l[k]) || contradiction(S, l[j]) ? 2 : 0) + R() * 3, k]);
    }
    for (const [x, y, , k] of paires.sort((a, b) => a[2] - b[2])) {
      if (s.debats.length >= nDebats(S)) break;
      if (pris.has(x) || pris.has(y)) continue;
      if (S.P[x].l === S.P[y].l) continue;
      const d = debat(S, x, y, k); if (!d) break;
      pris.add(x); pris.add(y); s.debats.push(d);
    }
    s.debats.sort((a, b) => a.k - b.k);
  }
  const vraie = p => p.pot + Eng.ovr(p) * .5;
  function debat(S, x, y, k) {
    const tous = S.scouts || []; if (tous.length < 2) return null;
    const px = S.P[x], py = S.P[y], poids = (s, p) => (s.oeil || 1) + (s.ville === p.lieu ? .6 : 0) + (s.fort === Dp.LIEUX[p.lieu]?.pays ? .4 : 0) - (S.semaine.debats.filter(d => d.a.s === s.id || d.b.s === s.id).length * .35);
    // Le mieux informé a raison environ trois fois sur quatre
    const bon = vraie(px) >= vraie(py) ? px : py, autre = bon === px ? py : px, vise = R() < .77 ? bon : autre, contre = vise === px ? py : px;
    const s1 = [...tous].sort((a, b) => poids(b, vise) - poids(a, vise))[0], s2 = [...tous].filter(s => s !== s1).sort((a, b) => poids(b, contre) - poids(a, contre))[0];
    const vus = Sl().visionnements(S, vise), n1 = 6 + Math.floor(vus / 3 + R() * 4), n2 = 2 + Math.floor(R() * 3);
    const cote = (s, p, n) => ({ s: s.id, nom: s.nom, de: regionDe(s), n, i: p.i }), a = cote(s1, vise, n1), b = cote(s2, contre, n2), [un, deux] = R() < .5 ? [a, b] : [b, a];
    const dits = [], mots = [];
    for (const [c, eux] of [[un, deux], [deux, un], [un, deux], [deux, un]]) { const t = plaide(S, c, eux, mots); if (t) dits.push([c.i, t]); }
    // Chaque dépisteur arrive avec sa propre liste ; plus il a vu son joueur, plus il ose le monter
    const l = liste(S), kx = l.indexOf(x) + 1, ky = l.indexOf(y) + 1, haut = Math.min(kx, ky), bas = Math.max(kx, ky), h = () => Math.floor(R() * 4);
    const rangs = [un, deux].map(c => { const m = Math.max(1, haut - h() - (c.n >= 10 ? 2 : 0)), o = Math.max(m + 1, bas + 1 + h() + h()); return c.i === x ? [m, o] : [o, m]; });
    return { x, y, k, a: un, b: deux, rangs: [...rangs, [kx, ky]], dits, choix: null };
  }
  function plaide(S, c, eux, mots) {
    const x = S.P[c.i], y = S.P[eux.i], ligne = Sl().saison(x, S), ex = resume(S, c.i), r = teste(S, c.i) ? meilleur(S, c.i) : null, sc = (S.scouts || []).find(s => s.id === c.s) || {}, cat = Eng.cat(x);
    const faible = () => { const f = t => { const l = Eng.roster(S, S.me).filter(p => Eng.cat(p) === t).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)).slice(0, t === 'G' ? 1 : 6); return l.reduce((s, p) => s + Eng.ovr(p), 0) / (l.length || 1); }; return ['F', 'D', 'G'].sort((a, b) => f(a) - f(b))[0]; };
    const ok = { tete: () => true, tout: () => true, vu: () => c.n >= 5, region: () => sc.ville === x.lieu, test: () => r && r[1] <= 12, marge: () => corps(x) === 1 && teste(S, c.i), bati: () => corps(y) === -1 && corps(x) !== -1 && teste(S, eux.i), genou: () => teste(S, c.i) && S.combine.med[eux.i] === 2 && !S.combine.med[c.i], saison: () => x.p !== 'G' && +ligne.split('-')[3] >= 45, besoin: () => faible() === cat && Eng.cat(y) !== cat, caractere: () => ex?.ton === 'v' };
    const precis = t => !['tete', 'tout'].includes(t);
    const neuf = z => !mots.includes(z[1]), permis = ([t, z]) => ok[t]() && !mots.includes(t) && neuf([t, z]);
    const l = Q.POUR.some(z => permis(z) && precis(z[0])) && !mots.some(m => ok[m] && precis(m)) || R() < .55 && Q.POUR.some(z => permis(z) && precis(z[0])) ? z => permis(z) && precis(z[0]) : z => ok[z[0]]() && !precis(z[0]) && neuf(z);
    const [, [t, texte]] = frais(S, 'po', Q.POUR, l);
    if (precis(t)) mots.push(t); mots.push(texte);
    return texte.replaceAll('{x}', x.l).replaceAll('{y}', y.l).replace('{n}', c.n).replace('{ville}', Dp.LIEUX[x.lieu]?.ville || '').replace('{test}', r ? `${nieme(r[1])} ${TESTS[r[0]][1]}` : '').replace('{saison}', ligne).replace('{poste}', POSTES[x.p]).replace('{mot}', ex?.texte || '');
  }
  // Ce que ferait le recruteur-chef : il écoute celui qui a vu le joueur le plus souvent, pas toujours
  const conseil = (S, d) => R() < .55 ? (d.a.n >= d.b.n ? d.a.i : d.b.i) : estime(S, d.x) >= estime(S, d.y) ? d.x : d.y;
  function trancher(S, n, i) {
    const s = S.semaine, d = s.debats[n]; if (!d || d.choix != null || (i !== d.x && i !== d.y)) return false;
    const autre = i === d.x ? d.y : d.x, ecart = estime(S, autre) - estime(S, i);
    d.choix = i; const pas = ecart >= 0 ? (ecart + .6) / 2 : .5;
    s.main[i] = (s.main[i] || 0) + pas; s.main[autre] = (s.main[autre] || 0) - pas;
    ajuster(S);
    return true;
  }
  const debatDe = (S, i) => S.semaine?.debats.find(d => d.choix != null && (d.x === i || d.y === i)) || null;
  // Les trois étages de ta liste
  function etager(S) {
    const l = liste(S), e = l.map(i => estime(S, i)), et = S.semaine.etages = {};
    let un = 1; while (un < 5 && e[0] - e[un] < 6) un++;
    let deux = un + 4; while (deux < 24 && e[un] - e[deux] < 14) deux++;
    l.slice(0, 60).forEach((i, n) => { et[i] = n < un ? 1 : n < deux ? 2 : 3; });
    return et;
  }
  const ETAGES = { 1: 'Étage 1 · à prendre les yeux fermés', 2: 'Étage 2 · top 6, top 4', 3: 'Étage 3 · valeur de 2e ronde' };
  const etage = (S, i) => S.semaine?.etages?.[i] || 0;

  /* ---------- Ce qu'on en garde ---------- */
  // Trois pastilles pour la salle du repêchage : [texte, ton]
  function pastilles(S, i) {
    const s = S.semaine?.an === S.yr ? S.semaine : null, vu = s && s.etape !== 'accueil' && teste(S, i), x = s && resume(S, i), m = vu && medic(S.P[i]);
    const [k, n] = vu ? meilleur(S, i) : [], [k2, n2] = vu ? pire(S, i) : [];
    return {
      combine: !vu ? ['Pas invité', 'nx'] : n <= 15 && moyenne(S, i) < 52 ? [`${nieme(n)} ${TESTS[k][1]}`, 'v'] : n2 > 85 && moyenne(S, i) > 58 ? [`${nieme(n2)} ${TESTS[k2][1]}`, 'd'] : ['Dans la moyenne', ''],
      entrevue: !x ? ['Pas rencontré', 'nx'] : [x.souper ? `Souper : ${x.texte.toLowerCase()}` : x.texte, x.souper && x.ton !== 'd' ? 'o' : x.ton],
      medical: !vu ? ['Inconnu', 'nx'] : m.n ? [m.zone, m.n === 2 ? 'd' : ''] : ['Sain', 'v'],
    };
  }
  // Les quatre boîtes du dossier : [titre, l'essentiel, le détail, ton]
  function boites(S, i) {
    const pa = pastilles(S, i), s = S.semaine, vu = teste(S, i) && s && s.etape !== 'accueil', x = s && resume(S, i), d = s && debatDe(S, i), m = vu && medic(S.P[i]);
    const pour = d && [d.a, d.b].find(c => c.i === i), autre = d && S.P[d.x === i ? d.y : d.x].l;
    return [
      ['Combine', pa.combine[0], vu ? [mot(S, i).replace(`${pa.combine[0]}. `, ''), S.combine.mvt[i] ? `${S.combine.mvt[i] > 0 ? 'Il monte' : 'Il descend'} de ${Math.abs(S.combine.mvt[i])} rang${Math.abs(S.combine.mvt[i]) > 1 ? 's' : ''} à la centrale.` : ''].filter(Boolean).join(' ') : 'Hors du top 100 de la centrale.', pa.combine[1]],
      ['Entrevue', pa.entrevue[0], x ? `« ${x.cite} »${x.souper ? ` ${s.scene.textes[0]}` : ''}` : 'Tu ne sais rien de son caractère.', pa.entrevue[1]],
      ['Médical', pa.medical[0], vu ? m.texte : 'Aucun examen.', pa.medical[1]],
      ['Réunion', d ? (d.choix === i ? `Devant ${autre}` : `Derrière ${autre}`) : 'Pas débattu', d ? `${pour.nom} plaidait pour lui (vu ${pour.n} fois).` : etage(S, i) ? `${ETAGES[etage(S, i)].split(' · ')[0]} de ta liste.` : 'Hors de ta liste.', d ? (d.choix === i ? 'v' : 'd') : 'nx'],
    ];
  }
  // Les signaux qui ne racontent pas la même histoire : à toi de trancher
  function signaux(S, i) {
    const l = [], r = D.rapport(S, S.P[i]), rg = D.rangs(S).get(i);
    if (teste(S, i)) { const m = moyenne(S, i); const k = S.combine.corps[i];
      // Un corps jamais entraîné qui déçoit, ou un corps bâti qui brille : ça s'explique, ça ne se contredit pas
      if (m < 36 && k !== -1) l.push([1, 'il a brillé au combine']); if (m > 66 && k !== 1) l.push([-1, 'il a déçu au combine']); if (k === 1) l.push([1, 'son corps a une grosse marge']); if (k === -1) l.push([-1, 'il est déjà bâti']); if (S.combine.med[i] === 2) l.push([-1, 'le médecin est inquiet']); }
    const x = S.semaine && resume(S, i); if (x?.ton === 'v') l.push([1, 'son entrevue a plu']); if (x?.ton === 'd') l.push([-1, 'son entrevue laisse un doute']);
    if (r.avis.length >= 2) { const a = r.avis.map(v => v.vu), moy = a.reduce((s, v) => s + v, 0) / a.length; if (moy >= 84 && rg > 12) l.push([1, 'tes dépisteurs l’aiment plus que la centrale']); if (moy < 74 && rg <= 20) l.push([-1, 'tes dépisteurs l’aiment moins que la centrale']); }
    return l;
  }
  function contradiction(S, i) {
    const l = signaux(S, i), p = l.find(x => x[0] > 0), m = l.find(x => x[0] < 0);
    return p && m ? `Ça se contredit : ${p[1]}, mais ${m[1]}.` : '';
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

  return { ETAPES, JOURS, CALENDRIER, TESTS, ETAGES, N_QUESTIONS, actif, ouvrir, enCours, jour, premiere, choisir, suivant, auto, deleguer, combine, medic, corps, teste, meilleur, pire, moyenne, mot, aRetenir, prepa, rangDit, nieme, inviter, nInvites, suggestions, rangPrevu, appris, questions, poser, relancable, relancer, lecture, resume, souper, trancher, debatDe, etager, etage, liste, pastilles, boites, signaux, contradiction, noter, ranger };
})();
if (typeof module !== 'undefined') module.exports = Semaine;
