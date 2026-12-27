/* Fabriqué par outils/anglais.js à partir de src/personnel.js : ne pas modifier ici. */
/* Le personnel de soutien : huit postes par club, un bassin sans emploi, des contrats, des entrevues,
   des congédiements et de l'ambition. Aucun accès à la page. Les noms sont inventés.
   Le hasard vient de l'état de la partie : recharger ne change pas la suite. */
const Personnel = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const K = () => typeof Entraineurs !== 'undefined' ? Entraineurs : require('./coachs.js');
  const Presse = () => typeof News !== 'undefined' ? News : require('./news.js');
  const Cour = () => typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js');
  const Dep = () => typeof Depistage !== 'undefined' ? Depistage : require('./depistage.js');
  const borne = (x, a, b) => Math.max(a, Math.min(b, x)), non = raison => ({ ok: false, raison });

  /* ---------- Les postes ---------- */
  const METIERS = {
    att: { n: 'Offense assistant', c: 'Offense', dep: 'ent', h: ['Power play', 'Creativity'], sal: 500, vide: 'Your power play is running itself.' },
    def: { n: 'Defense assistant', c: 'Defense', dep: 'ent', h: ['Penalty kill', 'Young defensemen'], sal: 480, vide: 'Nobody is preparing your penalty kill.' },
    gar: { n: 'Goalie coach', c: 'Goalies', dep: 'ent', h: ['Technique', 'Confidence'], sal: 210, vide: 'Your goalies work alone in their corner.' },
    vid: { n: 'Video coach', c: 'Video', dep: 'ent', h: ['Eye', 'Preparation'], sal: 160, vide: 'Your challenges are decided by eye.' },
    med: { n: 'Head physician', c: 'Physician', dep: 'med', h: ['Diagnosis', 'Caution'], sal: 280, vide: 'Your injured players are waiting their turn at the clinic.' },
    phy: { n: 'Strength coach', c: 'Physical', dep: 'per', h: ['Endurance', 'Prevention'], sal: 130, vide: 'Everyone trains their own way.' },
    equ: { n: 'Equipment manager', c: 'Equipment', dep: 'equ', h: ['Sharpening', 'Resourcefulness'], sal: 110, vide: 'Someone left the sticks at the airport.' },
    ana: { n: 'Analyst', c: 'Analyst', dep: 'ana', h: ['Numbers', 'Market'], sal: 170, vide: 'You’re negotiating without comparables.' }
  };
  const CLES = Object.keys(METIERS), DEPS = [['ent', 'Coaches'], ['med', 'Medical'], ['per', 'Performance'], ['equ', 'Equipment'], ['ana', 'Analytics']];
  const LIBRES = { att: 8, def: 8, gar: 7, vid: 7, med: 6, phy: 7, equ: 6, ana: 7 };

  /* ---------- Les gens ---------- */
  const PM = ['Félix', 'Hal', 'Ilkka', 'Noah', 'Bruno', 'Wade', 'Rémi', 'Owen', 'Sébastien', 'Lukas', 'Guillaume', 'Trent', 'Olivier', 'Dale', 'Mathis', 'Kari', 'Yannick', 'Ross', 'Étienne', 'Petr', 'Vincent', 'Clark', 'Raphaël', 'Stig', 'Normand', 'Brock', 'Hugues', 'Emil', 'Carl', 'Duncan', 'Tristan', 'Jonas'];
  const PF = ['Sandra', 'Priyanka', 'Annie', 'Karin', 'Mélissa', 'Erika', 'Joanie', 'Heather', 'Camille', 'Linnea', 'Sophie', 'Dana', 'Valérie', 'Tuuli', 'Geneviève', 'Megan', 'Catherine', 'Ingrid', 'Noémie', 'Brooke'];
  const NF = ['Marchand', 'Norgren', 'Salminen', 'Pettersen', 'Castel', 'Holloway', 'Lavoie', 'Rao', 'Beaudry', 'Whitcomb', 'Karjala', 'Desmeules', 'Hartnell-Roy', 'Vesely', 'Paquin', 'Stenberg', 'Aldridge', 'Thériault', 'Boisclair', 'Kowalski', 'Lachance-Ross', 'Dufresne', 'Merrick', 'Sauriol', 'Eklund', 'Tanguay-Bell', 'Radford', 'Houde', 'Nyberg', 'Charlebois', 'Prescott', 'Lamarre', 'Svoboda', 'Gingras', 'Fairley', 'Arseneault', 'Koskela', 'Deslauriers', 'Mercer', 'Bissonnette', 'Halvorsen', 'Cormier', 'Pruitt', 'Vaillancourt', 'Oakes', 'Ferron', 'Lindahl', 'Racine', 'Cartwright', 'Poulin', 'Jelinek', 'Sirois-Webb', 'Bélisle', 'Granger', 'Ashby', 'Leclair', 'Moreau-King', 'Tellier', 'Hedlund', 'Brassard'];
  const melange = n => { n = Math.imul(n ^ (n >>> 15), 2246822507); n = Math.imul(n ^ (n >>> 13), 3266489909); return (n ^ (n >>> 16)) >>> 0; };
  const jet = (n, sel = 1) => melange(n * 7919 + sel * 104729 + 17) / 4294967296;
  function hasard(S) { const p = S.pers; p.tir = (p.tir || 0) + 1; return melange(p.sem + p.tir * 15485863) / 4294967296; }
  const parmi = (S, l) => l[Math.floor(hasard(S) * l.length)];
  const cloche = S => (hasard(S) + hasard(S) + hasard(S)) / 1.5 - 1;

  // Ses études : diplômes du métier [diplôme, lieu, durée, âge à la fin], puis une formation complémentaire.
  // Le numéro de la personne choisit : toujours les mêmes pour elle.
  const U = 'University', C = 'College', P = 'Vocational school';
  const ENTR = [['Bachelor’s in sports intervention', U, 3, 22], ['Bachelor’s in physical and health education', U, 4, 23], ['Bachelor’s in kinesiology', U, 3, 22], ['Certificate in athletic training', U, 1, 24], ['Master’s in exercise science', U, 2, 25]];
  const HAUTE = ['Coaching certification, high performance', 'Advanced coaching diploma', 'Coaching certification, development'];
  const ETUDES = {
    att: [ENTR, [...HAUTE, 'Skills development training']],
    def: [ENTR, [...HAUTE, 'Defenseman development training']],
    gar: [[...ENTR, ['Bachelor’s in psychology', U, 3, 22]], ['Goalie coaching certification, level 3', 'Goalie coaching certification, level 2', 'Mental preparation training']],
    vid: [[['College diploma in computer science', C, 3, 20], ['Bachelor’s in computer science', U, 3, 22], ['College diploma in TV production', C, 3, 20], ['Bachelor’s in sports intervention', U, 3, 22]], ['Sports video analysis certification', 'Performance analysis training', 'Coaching certification, development']],
    med: [[['M.D., family medicine', U, 7, 27], ['M.D., orthopedic surgery', U, 10, 30], ['M.D., emergency medicine', U, 10, 30], ['M.D., physical medicine and rehabilitation', U, 10, 30]], ['Sports medicine diploma', 'Concussion management training', 'Fellowship in sports trauma']],
    phy: [[['Bachelor’s in kinesiology', U, 3, 22], ['Master’s in exercise physiology', U, 2, 25], ['Master’s in physiotherapy', U, 5, 24], ['Bachelor’s in sports therapy', U, 4, 23]], ['Strength and conditioning certification', 'Sports nutrition training', 'Injury prevention certification']],
    equ: [[['Trade diploma in industrial mechanics', P, 2, 20], ['Trade diploma in welding', P, 2, 20], ['Trade diploma in shoe repair', P, 1, 19], ['High school diploma', 'High school', 5, 17]], ['Skate sharpening and profiling training', 'Protective equipment fitting training', 'Goalie equipment maintenance training']],
    ana: [[['Bachelor’s in statistics', U, 3, 22], ['Master’s in applied mathematics', U, 2, 25], ['Bachelor’s in actuarial science', U, 3, 22], ['Master’s in data science', U, 2, 25], ['Ph.D. in statistics', U, 4, 29]], ['Sports analytics training', 'Machine learning training', 'Certificate in data visualization']],
    dep: [[['Bachelor’s in sports intervention', U, 3, 22], ['Bachelor’s in business administration', U, 3, 22], ['College diploma in social sciences', C, 2, 19], ['Bachelor’s in physical and health education', U, 4, 23], ['Certificate in sports management', U, 1, 24]], ['Player evaluation training', 'Coaching certification, development', 'Sports recruiting training']],
    che: [[...ENTR, ['Bachelor’s in business administration', U, 3, 22], ['Bachelor’s in education', U, 4, 23]], ['Coaching certification, high performance', 'Advanced coaching diploma']]
  };
  const VILLES = ['Montreal', 'Quebec', 'Sherbrooke', 'Trois-Rivières', 'Ottawa', 'Moncton', 'Toronto', 'Halifax', 'Winnipeg', 'Calgary', 'Edmonton', 'Vancouver', 'Saskatoon', 'Boston', 'Minneapolis', 'Denver'];
  const CEGEPS = ['Montreal', 'Quebec', 'Sherbrooke', 'Trois-Rivières', 'Gatineau', 'Rimouski', 'Saguenay', 'Laval'];
  const MOTS = ['I know my role, and I want to help this group win.', 'I prefer facts to speeches.', 'I promise nothing. I work.', 'I want to understand the team before changing anything.', 'My phone stays on, even on days off.', 'I say things directly, in the office, not in the media.', 'I ask a lot of others, and even more of myself.', 'I’m still learning every season.', 'Preparation is half the work.', 'I don’t say much, but I’m clear.', 'I’ve already won. I know what it takes.', 'I’m looking for a place to stay a long time.', 'Details make the difference late in games.', 'I started in the small leagues. They taught me everything.', 'A well-supported player improves faster.', 'I want everyone to know what’s expected of them.'];
  const fem = (p, t) => p.g === 'f' ? t.replace(/\bHe\b/g, 'She').replace(/\bhe\b/g, 'she').replace(/\bhimself\b/g, 'herself').replace(/\bhim\b/g, 'her').replace(/\bHis\b/g, 'Her').replace(/\bhis\b/g, 'her') : t;
  // Rend le diplôme, l'école et sa durée, l'année de la fin (si l'âge est connu) et la formation
  function etudes(S, p) {
    const [l, f] = ETUDES[p.m], prend = (t, k) => t[Math.floor(jet(p.id, k) * t.length)], [nom, lieu, duree, fin] = prend(l, 5);
    const ville = prend(/^(College|Trade|High|Sports med)/.test(nom) ? CEGEPS : VILLES, 9);
    return { nom, ecole: `${lieu} to ${ville}`, duree, an: p.age ? 2025 + S.yr - p.age + fin : null, plus: prend(f, 10) };
  }
  const mot = p => MOTS[Math.floor(jet(p.id, 6) * MOTS.length)];
  const TRAITS = [['Ambition', 'wants to move up, and doesn’t hide it'], ['Loyalty', 'likes to stay in one place'], ['Candor', 'says what needs to be heard'], ['Calm', 'never raises their voice'], ['High standards', 'redoes everything until it’s perfect']];
  const trait = p => TRAITS[Math.floor(jet(p.id, 7) * TRAITS.length)];

  // Ce que chaque caractère change, dit tel quel dans sa fiche
  const EFFET_TRAIT = {
    'Ambition': 'He asks for a bit more, and other teams are quick to call him about a better job.',
    'Loyalty': 'He asks for a bit less, and almost always refuses to talk to other teams.',
    'Candor': 'When something’s wrong, he writes to you, even if you don’t want to hear it.',
    'Calm': 'Your players handle losses better.',
    'High standards': 'Your young players improve faster, but he wears down the morale of those 32 and over.',
  };
  const BANC_GYM = ['ent', 'per'];
  const effetTrait = p => { const t = trait(p)[0], x = t === 'High standards' && !BANC_GYM.includes(METIERS[p.m].dep) ? 'He redoes his work until it’s perfect.' : EFFET_TRAIT[t]; return p.g === 'f' ? x.replace(/\bHe\b/g, 'She').replace(/\bhe\b/g, 'she').replace(/\bhis\b/g, 'her').replace(/\bhim\b/g, 'her') : x; };
  // La même chose en quelques mots, pour la rangée fermée
  const traitCourt = p => ({ 'Ambition': 'Quickly draws other teams’ interest', 'Loyalty': 'Wants to stay with the team', 'Candor': 'Tells you what’s wrong', 'Calm': 'Helps shake off losses', 'High standards': BANC_GYM.includes(METIERS[p.m].dep) ? 'Pushes young players hard' : 'Redoes it until it’s right' })[trait(p)[0]];
  const cote = p => Math.round(40 + (p.a[0] + p.a[1]) / 2 * 3);
  const salaire = (m, a, age) => Math.round(METIERS[m].sal * borne(.45 + ((a[0] + a[1]) / 2 - 7) * .11 + (age > 55 ? .08 : age < 36 ? -.1 : 0), .4, 1.75) / 10) * 10;
  function creer(S, m, t, vise = 12) {
    const x = S.pers, id = ++x.nid, pris = new Set(x.l.map(p => p.nom)); let nom, g, n = 0;
    do { g = hasard(S) < (m === 'med' || m === 'ana' ? .42 : .2) ? 'f' : 'm'; nom = `${m === 'med' ? g === 'f' ? 'Dr. ' : 'Dr. ' : ''}${parmi(S, g === 'f' ? PF : PM)} ${parmi(S, NF)}`; } while (pris.has(nom) && ++n < 40);
    const age = 28 + Math.floor(hasard(S) * 34), a = [0, 1].map(() => borne(Math.round(vise + cloche(S) * 5.5), 5, 19));
    const p = { id, nom, g, age, m, a, t, an: t === null ? 0 : 1 + Math.floor(hasard(S) * 4), dep: S.yr };
    p.sal = salaire(m, a, age); if (age < 38) p.pot = borne(Math.max(...a) + 1 + Math.floor(hasard(S) * 4), 8, 19);
    x.l.push(p); return p;
  }

  /* ---------- Mise en place ---------- */
  function assurer(S) {
    if (S.ligue) return S; // à plusieurs, chaque club garde un personnel moyen
    if (S.pers) { contratCoach(S); return S; }
    K().assurer(S);
    S.pers = { l: [], nid: 0, sem: melange((S.P[7]?.i ?? 7) * 31 + S.yr * 1009 + S.P.slice(0, 20).reduce((s, p) => s + p.a[0] * 13 + p.n, 0) + S.me * 97), vu: {}, an: S.yr, cpt: {}, dits: [] };
    for (const t of S.teams) for (const m of CLES) creer(S, m, t.id);
    // Une partie déjà commencée garde sa médecin
    const doc = de(S, 'med'); if (doc) { doc.nom = Cour().MEDECIN; doc.g = 'f'; doc.age = 49; doc.a = [15, 13]; doc.sal = salaire('med', doc.a, 49); }
    for (const p of equipe(S)) { p.an = Math.max(2, p.an); p.dep = S.yr - Math.floor(jet(p.id, 8) * 6); }
    for (const m of CLES) for (let n = 0; n < LIBRES[m]; n++) creer(S, m, null, n ? 11.5 : 15);
    contratCoach(S);
    S.pers.bud = budget0(S);
    reperes(S);
    return S;
  }
  // De quoi remplacer ton entraîneur-chef dès le premier jour, même en payant encore l'ancien
  const budget0 = S => Math.max(4500, Math.ceil((engage(S) + Math.max(1500, 200 + Math.min(...K().libres(S).map(i => K().par(S, i).salaire)))) / 100) * 100);
  // Un nouveau club : son personnel est déjà en poste, avec le budget qui va avec
  function arriver(S) { for (const m of CLES) { const p = de(S, m) || creer(S, m, S.me); p.an = Math.max(1, p.an); } contratCoach(S); S.pers.bud = budget0(S); reperes(S); }
  // Le contrat de ton entraîneur-chef : posé une fois, à son arrivée
  function contratCoach(S) { const i = S.bancs[S.me]; if (S.pers.chef?.i !== i) S.pers.chef = { i, an: 2 + Math.floor(jet(i, 9) * 2), sal: K().coach(S).salaire }; return S.pers.chef; }
  const trouver = (S, id) => S.pers.l.find(p => p.id === +id);
  const equipe = (S, t = S.me) => S.pers.l.filter(p => p.t === t && !p.chef);
  function de(S, m, t = S.me) { return S.pers?.l.find(p => p.t === t && p.m === m && !p.chef) || null; }
  const libres = (S, m) => S.pers.l.filter(p => p.t === null && !p.chef && (!m || p.m === m)).sort((a, b) => cote(b) - cote(a));
  const du = S => (S.indemnites || []).reduce((s, x) => s + x.salaire, 0);
  const engage = S => (S.pers.chef?.sal ?? K().coach(S).salaire) + equipe(S).reduce((s, p) => s + p.sal, 0) + du(S);
  const reste = S => S.pers.bud - engage(S);

  /* ---------- Ce que ça change ---------- */
  // Le bon match : une force ne sert que si ton équipe en a besoin
  function utile(S, t, m) {
    const c = S.pers.ut ||= {}, k = `${t}${m}`, j = Math.floor(S.d / 6) + S.yr * 100; if (c[k]?.[0] === j) return c[k][1];
    const r = Eng.roster(S, t), def = r.filter(p => p.p === 'D'), g = r.filter(p => p.p === 'G').sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0], age = r.reduce((s, p) => s + p.age, 0) / (r.length || 1);
    const v = m === 'att' ? borne(.7 + r.filter(p => p.p !== 'G' && p.p !== 'D' && p.a[1] >= 14).length * .1, .7, 1.3) : m === 'def' ? borne(.6 + def.filter(p => p.age <= 23).length * .25, .6, 1.4) : m === 'gar' ? (g?.age <= 26 ? 1.3 : g?.age >= 33 ? .7 : 1) : m === 'phy' ? borne(1 + (age - 27) * .12, .7, 1.3) : 1;
    c[k] = [j, v]; return v;
  }
  const RAISON = {
    att: v => v >= 1.1 ? 'You have passers: these plays will come alive.' : v < .9 ? 'Not many passers on your team: these plays will be wasted.' : 'Your offense can follow these ideas.',
    def: v => v >= 1.1 ? 'Your young defensemen need someone like this.' : v < .9 ? 'Almost no young defensemen to develop on your team.' : 'A young defenseman or two would benefit.',
    gar: v => v >= 1.1 ? 'Your goalie is young: the best time to guide him.' : v < .9 ? 'Your goalie already has his habits: little room to improve.' : 'Your goalie is mid-career. Good support.',
    phy: v => v >= 1.1 ? 'Your team is older: prevention counts double.' : v < .9 ? 'Your team is young and already recovers fast.' : 'A middle-aged group. Normal effect.',
    vid: () => 'Useful on any team.', med: () => 'Useful on any team.', equ: () => 'Useful on any team.', ana: () => 'Useful in your office, every day.'
  };
  const accord = (S, m) => { const v = utile(S, S.me, m); return { v, nom: v >= 1.1 ? 'Very good fit' : v < .9 ? 'Not very useful here' : 'Good fit', mot: RAISON[m](v) }; };
  // L'écart à la moyenne de la ligue, pondéré par l'utilité. Un poste vide compte comme un 8.
  function eff(S, t, m, n) { if (!S.pers) return 0; const p = de(S, m, t), d = (p ? p.a[n] : 8) - 12; return d * (d > 0 ? utile(S, t, m) : 1); }
  // Une fois par match : tout ce dont le moteur a besoin
  const pourMatch = (S, t) => S.pers ? { an: eff(S, t, 'att', 0), cre: eff(S, t, 'att', 1), dn: eff(S, t, 'def', 0), cnf: eff(S, t, 'gar', 1), oeil: eff(S, t, 'vid', 0), pre: eff(S, t, 'vid', 1), prv: eff(S, t, 'phy', 1), aig: eff(S, t, 'equ', 0), chi: eff(S, t, 'ana', 0) } : null;
  const voyage = (S, t) => borne(1 - .04 * eff(S, t, 'equ', 1), .6, 1.3);
  const pct = x => `${x > 0 ? '+' : x < 0 ? '−' : ''}${String(Math.abs(Math.round(x * 10) / 10))}%`;
  const EFFETS = {
    att: [d => ['Power play', pct(d * .8), 'More dangerous chances at 5-on-4.'], d => ['Even-strength play', pct(d * .25), 'Less predictable zone entries.']],
    def: [d => ['Penalty kill', pct(d * .8), 'The opponent gets worse shots.'], d => ['Young defensemen', pct(d * 3), 'Their odds of improving in summer, at 23 and under.']],
    gar: [d => ['Goalie development', pct(d * 3), 'Their odds of improving in summer.'], d => ['Consistency', pct(d * .3), 'Better nights, and shorter bad stretches.']],
    vid: [d => ['Challenges', pct(d * 3), 'Clearer replays before deciding.'], d => ['After the first', pct(d * .2), 'Your adjustments bite between periods.']],
    med: [d => ['Healing', pct(d * 2), 'Injured players back sooner.'], d => ['Setbacks avoided', pct(d * 5), 'Nobody comes back too early.']],
    phy: [d => ['Recovery', pct(d * 1.5), 'Fresher legs between games.'], d => ['Injuries avoided', pct(d * 2.5), 'Fewer injuries during games.']],
    equ: [d => ['Skating', pct(d * .12), 'A little something, every shift.'], d => ['Travel fatigue', pct(-d * 4), 'Everything’s ready on arrival.']],
    ana: [d => ['Game plan', pct(d * .15), 'He finds the opponent’s weak spots.'], d => ['Your contract prices', pct(-d * .4), 'Good comparables at the table.']]
  };
  const change = (S, p) => p.a.map((n, i) => { const d = n - 12, x = d * (d > 0 ? utile(S, S.me, p.m) : 1); return [x, ...EFFETS[p.m][i](x)]; });

  /* ---------- Ce que tu sais de lui ---------- */
  // 5 au départ, 3 après un appel à son ancien club, 1 après une entrevue, 0 chez toi
  const flou = (S, p) => p.t === S.me ? 0 : S.pers.vu[p.id] ?? 3;
  function vues(S, p) { const f = flou(S, p); return p.a.map((n, i) => { if (!f) return [n, n]; const dec = Math.round((jet(p.id, 20 + i) * 2 - 1) * f * .6); return [borne(n + dec - f, 1, 20), borne(n + dec + f, 1, 20)].map((x, k) => k ? Math.max(x, n) : Math.min(x, n)); }); }
  function coteVue(S, p) { const v = vues(S, p), c = k => Math.round(40 + (v[0][k] + v[1][k]) / 2 * 3); return [c(0), c(1)]; }
  const texteCote = (S, p) => { const [a, b] = coteVue(S, p); return a === b ? `${a}` : `${a} to ${b}`; };
  const PARCOURS = 3;
  const essais = S => { const e = S.pers.ess; return e && e.s === S.yr * 100 + Math.floor(S.d / 7) ? PARCOURS - e.n : PARCOURS; };
  function enquete(S, id, quoi) {
    const p = trouver(S, id); if (!p || p.t === S.me) return non('You already know him.');
    const f = flou(S, p), neuf = quoi === 'entrevue' ? 0 : 2; if (f <= neuf) return non('You already know what that would tell you.');
    if (!essais(S)) return non('Three inquiries a week, no more. Come back in a few days.');
    const s = S.yr * 100 + Math.floor(S.d / 7), e = S.pers.ess; S.pers.ess = e?.s === s ? { s, n: e.n + 1 } : { s, n: 1 };
    S.pers.vu[p.id] = neuf;
    const m = METIERS[p.m], fort = p.a[0] >= p.a[1] ? 0 : 1, hi = p.a[fort], lo = p.a[1 - fort];
    const bon = hi >= 15 ? 'truly a cut above' : hi >= 12 ? 'solid' : 'decent, nothing more';
    const dit = quoi === 'entrevue'
      ? [`“${mot(p)}”`, `His strength: ${m.h[fort].toLowerCase()}. It’s ${bon}.`, lo <= 9 ? `A weaker spot: ${m.h[1 - fort].toLowerCase()}.` : `The other half of the job holds up: ${m.h[1 - fort].toLowerCase()}.`]
      : [`What his former team praises: ${m.h[fort].toLowerCase()}. It’s ${bon}.`, lo <= 9 ? `But silence on this: ${m.h[1 - fort].toLowerCase()}.` : 'No bad surprises in his file.'];
    return { ok: true, dit, cote: texteCote(S, p) };
  }

  /* ---------- L'avis de l'entraîneur-chef ---------- */
  /* Le banc : départ du chef, embauche, intérim */
  function departChef(S, ix, c) {
    const k = K().par(S, ix), it = S.pers.interim;
    if (it?.i === ix) {
      // L'intérim retourne à son ancien poste, ou part avec une indemnité si la place est prise
      const p = trouver(S, it.id); delete S.pers.interim; if (!p) return;
      delete p.chef; if (de(S, p.m) && de(S, p.m) !== p) { congedier(S, p.id); return; } p.t = S.me; return;
    }
    if (k.pid !== undefined) { k.libre = true; }
    if ((c?.an ?? 2) > 0) S.indemnites.push({ nom: k.nom, salaire: c?.sal ?? k.salaire, an: c?.an ?? 2, coach: ix });
    const l = S.pers.chefs ||= []; if (!l.includes(ix)) l.push(ix);
  }
  // Payé jusqu'au bout, l'ancien reste dans ton budget : c'est le vrai prix d'un congédiement
  function engagerChef(S, i, an = 3) {
    assurer(S); const k = K().par(S, i), sal = k.salaire;
    contratCoach(S); const manque = sal - reste(S); if (manque > 0) return non(`You’re $${manque}K short in your staff budget.`);
    const r = K().congedier(S, i); if (!r.ok) return r;
    S.pers.chef = { i, an, sal }; S.indemnites = S.indemnites.filter(x => x.coach !== i); k.libre = false; S.pers.chefs = (S.pers.chefs || []).filter(x => x !== i);
    return r;
  }
  function interim(S, id) {
    const x = promouvoir(S, id); if (!x.ok) return x;
    const p = x.p, r = K().remplacer(S, x.i); p.chef = true; S.pers.interim = { id: p.id, i: x.i, r: S.r || 0 }; S.pers.chef = { i: x.i, an: Math.max(1, p.an), sal: p.sal };
    return { ...r, p };
  }
  function confirmer(S, an = 2) {
    const it = S.pers.interim; if (!it) return non('Nobody is here on an interim basis.');
    const k = K().par(S, it.i), p = trouver(S, it.id), sal = enChef(p).salaire; if (sal - S.pers.chef.sal > reste(S)) return non(`You’re $${sal - S.pers.chef.sal - reste(S)}K short in your staff budget.`);
    k.salaire = sal; S.pers.chef = { i: it.i, an, sal }; delete S.pers.interim; return { ok: true, nom: k.nom, sal };
  }
  const affinite = (S, p) => { const x = jet(p.id * 61 + S.bancs[S.me] * 7, 11); return x > .8 ? 1 : x < .15 ? -1 : 0; };
  const AVIS = { 1: ['They’ve worked together before. They click.', 'This is the candidate he wanted.', 'They see the game the same way.'], '-1': ['They didn’t part on good terms.', 'He has reservations about how he works.', 'He would’ve preferred another candidate.'], 0: ['He has no objection.', 'He knows him by reputation.', 'He wants to see him work before saying anything.'] };
  const AVIS_F = { 1: ['They’ve worked together before. They click.', 'This is the candidate she wanted.', 'They see the game the same way.'], '-1': ['They didn’t part on good terms.', 'She has reservations about how he works.', 'She would’ve preferred another candidate.'], 0: ['She has no objection.', 'She knows him by reputation.', 'She wants to see him work before saying anything.'] };
  const avisCoach = (S, p) => { const v = affinite(S, p); return { v, mot: (K().femme(K().coach(S)) ? AVIS_F : AVIS)[v][Math.floor(jet(p.id, 12) * 3)] }; };
  // Un homme de confiance de plus, ou quelqu'un qu'on lui impose : l'humeur du coach s'en ressent un mois
  const humeur = S => S.pers?.hum?.fin > S.d && S.pers.hum.an === S.yr ? S.pers.hum.v : 0;
  function reagir(S, p) { const v = METIERS[p.m].dep === 'ent' ? affinite(S, p) : 0; if (v) S.pers.hum = { v, fin: S.d + 30, an: S.yr }; return v; }

  /* ---------- Engager, prolonger, congédier ---------- */
  const veut = (S, p, an = 2) => Math.round(Math.max(p.sal, salaire(p.m, p.a, p.age)) * (p.t === S.me ? 1.05 : 1) * ({ 'Loyalty': .95, 'Ambition': 1.06 }[trait(p)[0]] || 1) * (an >= 3 ? .97 : an === 1 ? 1.05 : 1) / 10) * 10;
  const interet = (S, p) => { const x = jet(p.id + S.yr * 17, 13), c = cote(p); return c >= 80 ? 2 + (x > .5 ? 1 : 0) : c >= 74 ? (x > .4 ? 1 : 0) : 0; };
  /* L'offre part, la réponse arrive le lendemain par courriel (tout de suite l'été). On peut offrir moins : le risque monte. */
  const offreA = (S, id) => (S.pers.off || []).find(o => o.id === +id);
  const reserve = S => (S.pers.off || []).reduce((s, o) => s + o.sal, 0);
  function chance(S, p, sal, an) { const r = sal / veut(S, p, an); return borne((r >= 1 ? .96 + (r - 1) : 1 - (1 - r) * 6) - (r >= 1.05 ? .04 : .13) * interet(S, p), .02, .99); }
  // Celui qu'on remplacerait a une offre ailleurs : engager son successeur, c'est le laisser partir (rien à payer), pas le congédier
  const partant = (S, m) => { const a = attend(S); return a && a.p.m === m ? a : null; };
  // Un seul poste, une seule personne : les autres offres pour ce poste tombent
  function retirer(S, m) { const l = S.pers.off || [], x = l.filter(o => trouver(S, o.id)?.m === m); S.pers.off = l.filter(o => !x.includes(o)); return x.map(o => trouver(S, o.id).nom); }
  const libere = (S, m) => partant(S, m)?.p.sal || 0;
  function offrir(S, id, an, sal) {
    assurer(S); const p = trouver(S, id); if (!p || p.t !== null || p.chef) return non('This person is no longer available.');
    if (offreA(S, id)) return non('Your offer is already out. Answer tomorrow.');
    if (S.pers.froid?.[p.id] > S.yr * 1000 + S.d) return non(`${p.nom} doesn’t want to talk to you for now.`);
    const manque = sal - (reste(S) - reserve(S) + libere(S, p.m)); if (manque > 0) return non(`You’re $${manque}K short in your staff budget.`);
    const o = { id: p.id, an, sal, d: Eng.auj(S) };
    if (S.ph !== 'season') return { ...trancher(S, o), tout: true };
    (S.pers.off ||= []).push(o); return { ok: true, p, attente: true };
  }
  function trancher(S, o) {
    const p = trouver(S, o.id), m = p && METIERS[p.m]; if (!p || p.t !== null) return non(`${p ? p.nom : 'This person'} signed elsewhere in the meantime.`);
    if (hasard(S) > chance(S, p, o.sal, o.an)) { const bas = o.sal < veut(S, p, o.an) * .9; if (bas) (S.pers.froid ||= {})[p.id] = S.yr * 1000 + S.d + 15; return non(bas ? `${p.nom} declines and finds the offer too low. Let two weeks go by.` : `${p.nom} declines and is looking at another offer.`); }
    const r = embaucher(S, p.id, o.an, o.sal); return r.ok ? { ...r, mot: `${p.nom} accepts: ${m.n.toLowerCase()}, ${o.an} yr${(o.an !== 1 ? 's' : '')?'s':''} at $${o.sal}K.` } : r;
  }
  function reponses(S) {
    const l = S.pers.off || []; if (!l.length) return; const auj = Eng.auj(S), pretes = l.filter(o => S.ph !== 'season' || auj !== o.d); S.pers.off = l.filter(o => !pretes.includes(o));
    const pris = new Set();
    for (const o of pretes) {
      const p = trouver(S, o.id); if (!p || pris.has(p.m)) continue;
      // Ton budget a fondu entre-temps : c'est ton offre qui tombe, la personne n'a pas dit non
      const manque = o.sal - reste(S) - libere(S, p.m);
      if (p.t === null && manque > 0) { Cour().poste(S, `offp:${S.yr}:${p.id}:${S.d}`, { dos: 'direction', de: 'Your assistant', role: 'Front office', suj: `Your offer to ${p.nom} no longer stands`, corps: [`You’re $${manque}K short in your staff budget to pay for it.`, `${p.nom} is still available. You can make a lower offer, or free up some money.`], pers: p.id }); continue; }
      const r = trancher(S, o); if (r.ok) { pris.add(p.m); retirer(S, p.m); }
      Cour().poste(S, `offp:${S.yr}:${p.id}:${S.d}`, { dos: 'direction', de: p.nom, role: METIERS[p.m].n, suj: r.ok ? `${p.nom} accepts your offer` : `${p.nom} says no`, corps: r.ok ? [`“${mot(p)}” It’s a yes. I’ll be there tomorrow morning.`, `${o.an} yr${(o.an !== 1 ? 's' : '')?'s':''} at $${o.sal}K per season.${r.remplace ? ` ${r.remplace} loses the job.` : r.laisse ? ` You let ${r.laisse.nom} go to ${r.laisse.ville}. That contract doesn’t cost you anything anymore.` : ''}`] : [r.raison], pers: p.id });
    }
  }
  function embaucher(S, id, an = 2, offert = 0) {
    assurer(S); const p = trouver(S, id); if (!p || p.t !== null || p.chef) return non('This person is no longer available.');
    const sal = offert || veut(S, p, an), vieux = de(S, p.m);
    if (S.pers.froid?.[p.id] > S.yr * 1000 + S.d) return non(`${p.nom} doesn’t want to talk to you for now.`);
    // Remplacer quelqu'un coûte aussi son contrat : il passe aux anciens, à payer
    const pa = partant(S, p.m), manque = sal - reste(S) - libere(S, p.m); if (manque > 0) return non(`You’re $${manque}K short in your staff budget.`);
    if (pa) repondre(S, 'partir'); else if (vieux) congedier(S, vieux.id);
    p.t = S.me; p.sal = sal; p.an = an; p.dep = S.yr; p.b = repere(S, p.m); delete S.pers.vu[p.id];
    // S'il était encore payé par toi, ça s'arrête
    S.indemnites = S.indemnites.filter(x => x.pid !== p.id);
    return { ok: true, p, avis: reagir(S, p), remplace: pa ? null : vieux?.nom, laisse: pa ? { nom: pa.p.nom, ville: pa.ville } : null };
  }
  function prolonger(S, id, an = 2) {
    if (id === 'chef') { const c = contratCoach(S), sal = veutChef(S); if (c.an > 2) return non('The contract still has a long way to run.'); if (sal - c.sal > reste(S)) return non(`You’re $${sal - c.sal - reste(S)}K short in your staff budget.`); c.sal = sal; c.an += an; return { ok: true, nom: K().coach(S).nom }; }
    const p = trouver(S, id); if (!p || p.t !== S.me) return non('He no longer works for you.');
    if (p.an > 2) return non('The contract still has a long way to run.');
    const sal = veut(S, p, an); if (sal - p.sal > reste(S)) return non(`You’re $${sal - p.sal - reste(S)}K short in your staff budget.`);
    // Courtisé ailleurs : prolonger, c'est le garder. L'autre club se fait dire non et tes offres au même poste tombent
    const at = attend(S), courtise = at?.id === p.id; if (courtise) { delete S.pers.att; retirer(S, p.m); }
    p.sal = sal; p.an += an; return { ok: true, nom: p.nom, refuse: courtise ? at.ville : null };
  }
  const veutChef = S => Math.round(contratCoach(S).sal * (1.04 + Math.max(0, (S.confiance ?? 60) - 55) * .004) / 10) * 10;
  function congedier(S, id) {
    const p = trouver(S, id); if (!p || p.t !== S.me) return non('He no longer works for you.');
    if (p.an > 0) S.indemnites.push({ nom: p.nom, salaire: p.sal, an: p.an, pid: p.id });
    p.t = null; p.an = 0; p.exMoi = S.yr; p.libre = S.d; suivre(S, p.id);
    return { ok: true, nom: p.nom, reste: p.sal };
  }
  const suivre = (S, id) => { const l = S.pers.dits; if (!l.includes(id)) l.push(id); if (l.length > 24) l.shift(); };

  /* ---------- L'intérim : un adjoint prend le banc ---------- */
  function aptes(S) { return ['def', 'att'].map(m => de(S, m)).filter(Boolean); }
  // Ce que vaudrait un adjoint derrière le banc : ses forces, moins l'expérience qui lui manque
  function enChef(p) {
    const [a, b] = p.a, att = p.m === 'att', n = { att: att ? Math.round((a + b) / 2) : 9, def: att ? 9 : Math.round((a + b) / 2), spe: a - 1, dev: att ? 11 : b, mot: 9 + Math.floor(jet(p.id, 15) * 7) };
    for (const k in n) n[k] = borne(n[k], 6, 20);
    return { nom: p.nom, fore: ['eq', 'agr', 'trap'][Math.floor(jet(p.id, 16) * 3)], style: ['ctrl', 'dump', 'vol'][Math.floor(jet(p.id, 17) * 3)], ment: 2 + Math.floor(jet(p.id, 18) * 3), phys: 2 + Math.floor(jet(p.id, 19) * 3), patience: 2 + Math.floor(jet(p.id, 21) * 4), salaire: Math.max(900, Math.round(p.sal * 1.9 / 10) * 10), mot: mot(p), g: p.g, pid: p.id, notes: n };
  }
  const coteChef = p => K().cote(enChef(p));
  function promouvoir(S, id, t = S.me) {
    const p = trouver(S, id); if (!p || p.t !== t) return non('He no longer works here.');
    S.bancX ||= []; const k = enChef(p); if (t === S.me) k.salaire = Math.max(k.salaire, p.sal);
    S.bancX.push(k); const i = 1000 + S.bancX.length - 1;
    return { ok: true, i, p };
  }

  /* ---------- Le bilan d'un membre du personnel ---------- */
  const speciales = S => { try { const P = typeof Pause !== 'undefined' ? Pause : require('./pause.js'); return P.speciales(S); } catch { return null; } };
  const part = (S, k) => { const x = speciales(S)?.[S.me]?.[k]; return x ? { pct: x.pct, rang: x.rang } : null; };
  const repere = (S, m) => { const c = S.pers.cpt; return { yr: S.yr, r: S.r || 0, s: m === 'att' ? part(S, 'an') : m === 'def' ? part(S, 'dn') : null, v: { med: c.ret || 0, phy: c.bl || 0 }[m] || 0 }; };
  function reperes(S) { for (const p of equipe(S)) p.b ||= repere(S, p.m); }
  function bilan(S, p) {
    const c = S.pers.cpt;
    if (p.m === 'att' || p.m === 'def') { const k = p.m === 'att' ? 'an' : 'dn', la = part(S, k); return la === null ? null : { type: k, la, avant: p.b?.s && p.b.r >= 5 ? p.b.s : null }; }
    if (p.m === 'med') return { type: 'l', l: [['Returns to play', `${c.ret || 0}`, 'this season'], ['Setbacks', `${c.rec || 0}`, 'this season']] };
    if (p.m === 'phy') return { type: 'l', l: [['In-game injuries', `${c.bl || 0}`, 'this season'], ['Average condition', `${Math.round(Eng.roster(S, S.me).reduce((s, x) => s + x.c, 0) / Eng.roster(S, S.me).length)}%`, 'right now']] };
    if (p.m === 'equ') { const n = (S.r || 0); return { type: 'l', l: [['Skates sharpened', `${(n * 44).toLocaleString('en-US')}`, 'this season'], ['Broken sticks', `${n * 5 + Math.floor(jet(p.id + n, 3) * 6)}`, 'this season']] }; }
    if (p.m === 'vid') return { type: 'l', l: [['Challenges won', `${c.cg || 0} of ${c.cn || 0}`, 'this season'], ['Hours of film', `${(S.r || 0) * 9}`, 'this season']] };
    if (p.m === 'gar') { const g = Eng.roster(S, S.me).filter(x => x.p === 'G' && x.s[0]).sort((a, b) => b.s[0] - a.s[0])[0]; return g ? { type: 'l', l: [['The number 1', g.l, `${((n,m)=>n+" "+(+n===1?m:m+"s"))(g.age,'yr')}, ${Eng.ovr(g)} OVR`], ['Starts', `${g.s[0]}`, 'this season']] } : null; }
    return { type: 'l', l: [['Budget saved', `${Math.round(Math.max(0, eff(S, S.me, 'ana', 1)) * .4 * 10) / 10}%`, 'on every demand'], ['Reports filed', `${S.r || 0}`, 'this season']] };
  }

  // Avec qui ça clique dans la chambre : les gens que son métier touche
  function gang(S, p) {
    const l = Eng.roster(S, S.me), F = p.g === 'f', il = F ? 'she' : 'he', Il = F ? 'She' : 'He', pris = [], n = k => jet(p.id, k), tri = f => l.filter(f).sort((a, b) => Eng.ovr(b) - Eng.ovr(a));
    const cible = { att: x => x.p !== 'G' && x.p !== 'D', def: x => x.p === 'D', gar: x => x.p === 'G', med: x => x.inj > 0 || x.age >= 31, phy: x => x.age >= 29, vid: x => x.p !== 'G', equ: x => x.age >= 28, ana: x => x.p !== 'G' }[p.m];
    const BON = { att: ['They stay after practice to work on faceoffs.', 'They prepare the power-play setups together.'], def: ['They watch the same breakouts, over and over.', 'He taught him to wait one more second.'], gar: ['They understand each other without talking.', 'They get there an hour before everyone else.'], med: ['He follows his instructions to the letter.', 'He’s trusted him since his last injury.'], phy: ['He’s never been in better shape.', 'He follows his program all year long.'], vid: ['He asks for his clips before everyone else.', 'He watches his shifts the same night.'], equ: ['His skates are ready before he is.', 'He won’t let anyone else touch his sticks.'], ana: ['He reads all his reports.', 'He asks him three questions a week.'] }[p.m];
    const MAL = { att: 'He wanted a spot on the first unit.', def: 'He finds his drills too long.', gar: 'He prefers to manage on his own.', med: 'He always wants to come back sooner than planned.', phy: 'He skips the morning gym session.', vid: 'He doesn’t like seeing his mistakes on screen.', equ: 'His equipment requests change a lot.', ana: 'He doesn’t believe much in statistics.' }[p.m];
    const out = [], c = avisCoach(S, p); if (METIERS[p.m].dep === 'ent' || c.v) out.push({ ton: c.v, nom: K().coach(S).nom, mot: c.mot });
    const a = tri(cible); if (a.length) { const x = a[Math.floor(n(41) * Math.min(4, a.length))]; pris.push(x); out.push({ ton: 1, i: x.i, mot: BON[n(42) > .5 ? 1 : 0] }); }
    const b = a.filter(x => !pris.includes(x)); if (b.length && n(43) > .45) out.push({ ton: -1, i: b[Math.floor(n(44) * b.length)].i, mot: MAL });
    return out;
  }

  /* ---------- Leur caractère, tous les jours ----------
     calme : part de la pression d'une défaite qui atteint les joueurs ; dur : ce que l'exigence coûte aux vétérans, par match */
  const proches = (S, t, nom) => equipe(S, t).filter(p => trait(p)[0] === nom && (nom !== 'High standards' || BANC_GYM.includes(METIERS[p.m].dep))).length;
  const climat = S => S.pers ? { calme: 1 - .1 * Math.min(2, proches(S, S.me, 'Calm')), dur: .12 * Math.min(2, proches(S, S.me, 'High standards')) } : { calme: 1, dur: 0 };
  // La franchise : une vérité que les faits confirment, pas plus d'une fois aux deux mois
  function franc(S) {
    const x = S.pers, mois = Math.floor(S.r / 9), l = equipe(S).filter(p => trait(p)[0] === 'Candor'); if (!l.length || mois < 1 || mois % 2 !== 1) return;
    const L = S.teams[S.me].L, eff = Eng.roster(S, S.me), dans = new Set([...L.F.flat(), ...L.D.flat()]), table = Eng.table(S), rang = table.findIndex(z => z.t === S.me) + 1, z = table[rang - 1];
    const assis = eff.filter(p => p.p !== 'G' && !dans.has(p.i) && Eng.dispo(S, p)).map(p => { const w = eff.filter(q => dans.has(q.i) && Eng.cat(q) === Eng.cat(p)).sort((a, b) => Eng.ovr(a) - Eng.ovr(b))[0]; return { p, w, d: w ? Eng.ovr(p) - Eng.ovr(w) : 0 }; }).sort((a, b) => b.d - a.d)[0];
    const age = eff.reduce((s, p) => s + p.age, 0) / (eff.length || 1), triste = eff.filter(p => (p.moral ?? 70) < 45 && Eng.ovr(p) >= 72).sort((a, b) => (a.moral ?? 70) - (b.moral ?? 70))[0], qui = parmi(S, l), bas = rang > S.teams.length * .6;
    const faits = [
      assis?.d >= 2 && ['bon', `${assis.p.l} is watching games from upstairs`, [`${assis.p.l} is better than ${assis.w.l}, and it’s ${assis.w.l} who plays. I don’t get it, and neither does the room.`, 'I’m telling you rather than the reporters.'], assis.p.i],
      triste && ['moral', `You’re losing ${triste.l}`, [`${triste.l} is last in and first out. Nobody’s talked to him in a while.`, 'That’s your job, not mine. But I see it every day.'], triste.i],
      bas && age >= 28.5 && ['age', 'We’re too old to be this far back', [`${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(rang)}, with an average age of ${age.toFixed(1)}. We’re not winning today, and we’re not building for tomorrow.`, 'We’re going to have to choose one or the other.']],
      bas && ['rang', 'Let’s stop kidding ourselves', [`${z.w}-${z.l}-${z.o}. It’s not bad luck, it’s what we’re worth right now.`, 'If you think it’ll fix itself, we disagree.']]
    ].filter(Boolean).filter(f => (x.francs || []).at(-1) !== f[0]);
    const f = faits[0]; if (!f) return;
    x.francs = [...(x.francs || []), f[0]].slice(-2);
    Cour().avis(S, `franc:${S.yr}:${mois}`, f[1], f[2], f[3], { de: qui.nom, role: METIERS[qui.m].n, pers: qui.id });
  }

  /* ---------- Jour après jour ---------- */
  const accordF = (p, m, f) => p.g === 'f' ? f : m;
  function jour(S, matchs, ph) {
    assurer(S);
    const x = S.pers;
    if (!x) return;
    reponses(S);
    if (S.ph !== 'season') return;
    if (x.att && S.d - x.att.d > 6) repondre(S, 'partir');
    const mois = Math.floor(S.r / 9); if (x.mois === `${S.yr}-${mois}` || !S.r) return;
    x.mois = `${S.yr}-${mois}`;
    // Un ou deux congédiements ailleurs, surtout chez les clubs qui perdent
    const bas = Eng.table(S).slice(-14).map(z => z.t).filter(t => !Eng.humain(S, t));
    if (S.r >= 12) for (let n = 0; n < 1 + (hasard(S) < .5 ? 1 : 0); n++) {
      const t = parmi(S, bas), l = equipe(S, t), p = l.length && (hasard(S) < .55 ? l.filter(z => z.m === 'att' || z.m === 'def') : l).sort((a, b) => cote(a) - cote(b) + (hasard(S) - .5) * 14)[0];
      if (p) renvoyer(S, p, t);
    }
    combler(S);
    convoiter(S);
    rappels(S);
    franc(S);
    if (S.dep) { S.scouts.forEach(s => depisteur(S, s)); Dep().mois(S); }
  }
  // Un autre club remercie quelqu'un : un courriel pour les adjoints, une brève pour les autres
  function renvoyer(S, p, t) {
    const v = S.teams[t].city, rang = Eng.table(S).findIndex(z => z.t === t) + 1, m = METIERS[p.m]; p.t = null; p.an = 0; p.libre = S.d; p.ex = v; p.sal = salaire(p.m, p.a, p.age); S.pers.trous = [...(S.pers.trous || []), { t, m: p.m, d: S.d }];
    const titre = `${v} parts ways with ${p.nom}`, pourquoi = parmi(S, [`The team is ${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(rang)}, and someone had to pay.`, 'Management cites “differences over methods.”', 'The announcement came late in the day.', `In ${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(rang)} place, patience has its limits.`, 'The team gave no details.']);
    if (p.m === 'att' || p.m === 'def') {
      Presse().publier(S, { genre: 'Firing', titre, corps: [`${v} lets go of ${p.nom}, ${m.n.toLowerCase()}. ${pourquoi}`, Presse().varie(S, 'remA', [`At ${p.age}, ${accordF(p, 'he', 'she')} is ${accordF(p, 'ready', 'ready')} to start over somewhere else.`, `At ${p.age}, ${accordF(p, 'he', 'she')} shouldn’t be out of work for long.`, `The name is already coming up for another job. ${accordF(p, 'He', 'She')} is ${p.age}.`, `${accordF(p, 'He', 'She')} is ${p.age} and knows the league well.`])] });
      suivre(S, p.id);
      Cour().poste(S, `pers:${S.yr}:${p.id}:${S.d}`, { dos: 'direction', de: p.nom, role: `${m.n}, out of work`, suj: `${p.nom} is available`, corps: [parmi(S, [`${v} just showed me the door. I’m ${accordF(p, 'ready', 'ready')} to start over somewhere else.`, `You may have read it: I’m done in ${v}. If you’re looking for someone, I pick up the phone.`, `My time in ${v} is over. I’d like to talk about a role with you.`]), `“${mot(p)}”`], pers: p.id, article: [titre, pourquoi] });
    }
  }
  // Les postes vides ailleurs se comblent : tu l'apprends si tu connaissais la personne
  function combler(S) {
    const x = S.pers, garde = [];
    for (const o of x.trous || []) {
      if (de(S, o.m, o.t)) continue;
      if (S.d - o.d < 5 && S.d >= o.d) { garde.push(o); continue; }
      const l = libres(S, o.m), p = l[Math.floor(hasard(S) * Math.min(3, l.length))] || creer(S, o.m, null);
      p.t = o.t; p.an = 1 + Math.floor(hasard(S) * 3); p.dep = S.yr; delete p.libre; reengage(S, p, S.teams[o.t].city, METIERS[o.m].n);
    }
    x.trous = garde;
    for (const m of CLES) while (libres(S, m).length < 5) creer(S, m, null, 11);
  }
  function reengage(S, p, ville, poste) {
    const x = S.pers, i = x.dits.indexOf(p.id); if (i < 0) return;
    x.dits.splice(i, 1);
    const paie = S.indemnites.filter(z => z.pid === p.id).reduce((s, z) => s + z.salaire, 0); S.indemnites = S.indemnites.filter(z => z.pid !== p.id);
    Cour().poste(S, `eng:${S.yr}:${p.id}:${S.d}`, { dos: 'direction', de: 'Your assistant', role: 'Front office', suj: `${p.nom} is off to ${ville}`, corps: [`${p.nom} found a job in ${ville}: ${poste.toLowerCase()}.`, paie ? `Good news for your budget: you stop paying that $${paie}K salary per season.` : p.exMoi ? 'One fewer of our old staff on the market.' : 'One less name on the list.'], pers: p.id });
  }
  // Même chose pour un entraîneur-chef : appelé quand un club change de banc
  function chefBouge(S, i, t, quoi) {
    if (!S.pers) return; const k = K().par(S, i); if (i >= 1000) k.libre = quoi === 'congedie'; const v = S.teams[t].city, x = S.pers.chefs ||= [];
    if (quoi === 'congedie') {
      if (!x.includes(i)) x.push(i);
      const z = Eng.table(S).find(y => y.t === t), f = `${z.w}\u2011${z.l}\u2011${z.o}`;
      Cour().poste(S, `chef:${S.yr}:${i}:${S.d}`, { dos: 'direction', de: k.nom, role: K().femme(k) ? 'Head coach, out of work' : 'Head coach, out of work', suj: `${k.nom} is available`, corps: [parmi(S, [`${v} showed me the door after a record of ${f}. If your bench ever opens up, think of me.`, `I’m done in ${v}. I’m taking two days, then I’ll get back to everyone.`, `You saw the news. I’m not holding a grudge against ${v}, but I’m holding on to my whistle.`])], coach: i, article: [`${v} fires ${k.nom}`, `${f}’s record cost me the job.`] });
    } else if (x.includes(i) || S.indemnites.some(y => y.coach === i)) {
      S.pers.chefs = x.filter(y => y !== i); const paie = S.indemnites.filter(y => y.coach === i).reduce((s, y) => s + y.salaire, 0); S.indemnites = S.indemnites.filter(y => y.coach !== i);
      Cour().poste(S, `chefe:${S.yr}:${i}:${S.d}`, { dos: 'direction', de: 'Your assistant', role: 'Front office', suj: `${k.nom} is back behind a bench in ${v}`, corps: [`${k.nom} becomes ${K().femme(k) ? 'head coach' : 'head coach'} in ${v}.`, paie ? `So you stop paying $${(paie / 1000).toFixed(1)}M per season.` : 'One less name on the market.'], coach: i });
    }
  }
  // L'ambition : un club sans coach demande la permission de parler à ton adjoint
  function convoiter(S) {
    const x = S.pers; if (x.att || S.r < 20 || S.r > 70 || x.conv === S.yr) return;
    const seuil = { 'Ambition': 65, 'Loyalty': 84 }, p = aptes(S).filter(z => coteChef(z) >= (seuil[trait(z)[0]] || 72) && x.refus?.[z.id] !== S.yr).sort((a, b) => (trait(b)[0] === 'Ambition') - (trait(a)[0] === 'Ambition') || coteChef(b) - coteChef(a))[0];
    if (!p || hasard(S) > (trait(p)[0] === 'Ambition' ? .5 : .3)) return;
    const t = parmi(S, Eng.table(S).slice(-10).map(z => z.t).filter(z => !Eng.humain(S, z))); if (t === undefined) return;
    x.conv = S.yr; x.att = { id: p.id, t, d: S.d };
    Cour().poste(S, `conv:${S.yr}:${p.id}`, { dos: 'direction', de: 'Your assistant', role: 'Front office', suj: `${S.teams[t].city} wants to talk to ${p.nom}`, corps: [`${S.teams[t].city} is looking for a head coach and asks for permission to meet with ${p.nom}.`, 'An answer is expected within a few days. If you don’t give one, the unwritten rule is to let them go.'], pers: p.id });
  }
  const attend = S => { const a = S.pers?.att, p = a && trouver(S, a.id); return p && p.t === S.me ? { ...a, p, ville: S.teams[a.t].city } : null; };
  function repondre(S, quoi) {
    const a = attend(S); delete S.pers.att; if (!a) return null; const p = a.p;
    if (quoi === 'partir') {
      const k = promouvoir(S, p.id, S.me); const vieux = S.bancs[a.t]; K().changer(S, a.t, k.i); p.t = a.t; p.an = 9; p.chef = true; suivre(S, p.id); S.pers.dits = S.pers.dits.filter(i => i !== p.id); chefBouge(S, vieux, a.t, 'congedie');
      Presse().publier(S, { genre: 'Front office', titre: `${p.nom} gets a bench in ${a.ville}`, corps: [`${p.nom} leaves the assistant job to become ${p.g === 'f' ? 'head coach' : 'head coach'} in ${a.ville}.`, `“${mot(p)}”`] });
      return { ok: true, titre: 'Good luck', mot: `${p.nom} leaves for ${a.ville}. He thanks you, and he’ll remember it.`.replace(/\bHe\b/g, accordF(p, 'He', 'She')).replace(/\bhe\b/g, accordF(p, 'he', 'she')) };
    }
    const garde = () => { const l = retirer(S, p.m); return l.length ? ` Your offer to ${l.join(' and to ')} is withdrawn.` : ''; };
    if (quoi === 'hausse') { const h = Math.round(p.sal * .25 / 10) * 10; if (h > reste(S)) { S.pers.att = { id: p.id, t: a.t, d: a.d }; return non(`You’re $${h - reste(S)}K short for that raise.`); } p.sal += h; p.an = Math.max(p.an, 3); return { ok: true, titre: 'Improved contract', mot: `${p.nom} stays, with $${h}K more and a 3-year contract.${garde()}` }; }
    (S.pers.refus ||= {})[p.id] = S.yr; p.a = p.a.map(n => Math.max(5, n - (trait(p)[0] === 'Ambition' ? 2 : 1))); p.rancune = S.yr;
    return { ok: true, titre: 'Permission refused', mot: `${p.nom} stays, but ${accordF(p, 'he', 'she')} took it badly. The work is suffering.${garde()}` };
  }
  function rappels(S) {
    const it = S.pers.interim; if (it && S.r - it.r >= 20) Cour().poste(S, `int:${S.yr}:${it.id}`, { dos: 'direction', de: 'Your assistant', role: 'Front office', suj: `${K().coach(S).nom}: what do we do?`, corps: [`${K().coach(S).nom} has been the interim coach for ${((n,m)=>n+" "+(+n===1?m:m+"s"))(S.r - it.r,'game')}.`, 'You can make it permanent, or look for someone. It’s in Team, Staff.'], coach: it.i });
    const fd = S.dep && !S.dep.auto ? S.scouts.filter(s => depisteur(S, s).an === 1) : []; if (S.r >= 55 && fd.length) Cour().poste(S, `findep:${S.yr}`, { dos: 'direction', de: 'Your assistant', role: 'Front office', suj: 'Scout contracts are expiring', corps: [`Without an extension, they leave this summer: ${fd.map(s => s.nom).join(', ')}.`, 'It’s all handled in Team, Pipeline, Scouting.'] });
    if (S.r < 55) return; const l = equipe(S).filter(p => p.an === 1), c = contratCoach(S); if (!l.length && c.an !== 1) return;
    Cour().poste(S, `fin:${S.yr}`, { dos: 'direction', de: 'Your assistant', role: 'Front office', suj: 'Staff contracts are running out', corps: [`Without an extension, they leave this summer: ${[...(c.an === 1 ? [`${K().coach(S).nom} (${K().titre(K().coach(S)).toLowerCase()})`] : []), ...l.map(p => `${p.nom} (${METIERS[p.m].n.toLowerCase()})`)].join(', ')}.`, 'It’s all handled in Team, Staff.'] });
  }

  // Dernier rappel, une fois ta saison finie : les contrats qui tombent avant l'été, tant que tu n'as pas tranché
  function finsEte(S) {
    if (!S.pers || S.pers.laisse === S.yr || !(['done', 'repechage'].includes(S.ph) || (S.ph === 'playoffs' && !(typeof Vie !== 'undefined' ? Vie : require('./vie.js')).enVie(S)))) return [];
    const c = contratCoach(S), Dp = typeof Depistage !== 'undefined' ? Depistage : require('./depistage.js');
    return [...(c.an === 1 && !S.pers.interim ? [{ chef: true, nom: K().coach(S).nom, poste: K().titre(K().coach(S)), cote: K().cote(K().coach(S)), veut: veutChef(S) }] : []),
      ...equipe(S).filter(p => p.an === 1).map(p => ({ id: p.id, nom: p.nom, poste: METIERS[p.m].n, cote: cote(p), veut: veut(S, p, 2) })),
      ...(S.dep && !S.dep.auto && S.scouts.length > 4 ? S.scouts.filter(s => depisteur(S, s).an === 1).map(s => ({ id: s.id, dep: true, nom: s.nom, poste: 'Scout', cote: cote(depisteur(S, s)), veut: Dp.veut(s) })) : [])];
  }

  /* ---------- L'été ---------- */
  const Fin = () => typeof Retraite !== 'undefined' ? Retraite : require('./retraite.js');
  function intersaison(S) {
    assurer(S); const x = S.pers, partis = [], R = () => hasard(S);
    // La progression : jeunes défenseurs et gardiens de tous les clubs
    for (const t of S.teams) { const jd = eff(S, t.id, 'def', 1), tec = eff(S, t.id, 'gar', 0);
      for (const p of Eng.roster(S, t.id)) { const d = p.p === 'G' ? tec : p.p === 'D' && p.age <= 23 ? jd : 0; if (d && R() < Math.abs(d) * .03) { const n = Math.floor(R() * 5); if (d > 0 ? Eng.ovr(p) < (p.pot || 0) || p.p === 'G' && Eng.ovr(p) < 88 : Eng.ovr(p) > 60) p.a[n] = borne(p.a[n] + Math.sign(d), 1, 20); } } }
    // L'exigence : les jeunes de 23 ans et moins qui ont encore de la marge
    for (const t of S.teams) { const n = Math.min(2, proches(S, t.id, 'High standards')); if (n) for (const p of Eng.roster(S, t.id)) if (p.age <= 23 && Eng.ovr(p) < Math.min(85, p.pot || 0) && R() < n * .12) { const k = Math.floor(R() * p.a.length); p.a[k] = Math.min(20, p.a[k] + 1); } }
    for (const p of [...x.l]) {
      p.age++;
      if (p.pot && p.age <= 42 && R() < .45) { const k = R() < .5 ? 0 : 1; if (p.a[k] < p.pot) p.a[k]++; } else if (p.age >= 60 && R() < .35) { const k = R() < .5 ? 0 : 1; p.a[k] = Math.max(5, p.a[k] - 1); }
      if (p.chef) continue;
      if (p.t !== null && --p.an <= 0) { const moi = p.t === S.me; if (moi) { partis.push(p); p.t = null; p.exMoi = S.yr; suivre(S, p.id); } else if (R() < .75) p.an = 1 + Math.floor(R() * 3); else { x.trous = [...(x.trous || []), { t: p.t, m: p.m, d: -9 }]; p.t = null; } }
      if (p.t !== S.me) p.sal = salaire(p.m, p.a, p.age);
      if (p.age >= 66 && R() < .5) { if (p.t === S.me || p.exMoi === S.yr) Fin().partant(S, S.yr + 1, p.nom, p.age, METIERS[p.m].n.toLowerCase()); if (p.t === S.me) partis.push(p); else if (p.t !== null) x.trous = [...(x.trous || []), { t: p.t, m: p.m, d: -9 }]; x.l.splice(x.l.indexOf(p), 1); S.indemnites = S.indemnites.filter(z => z.pid !== p.id); }
    }
    const c = contratCoach(S); c.an--; let sansChef = null;
    if (c.an <= 0) { sansChef = K().coach(S).nom; const a = aptes(S)[0], i = K().libres(S).sort((p, q) => K().cote(K().par(S, q)) - K().cote(K().par(S, p)))[0]; if (S.pers.interim) { c.an = 1; sansChef = null; } else if (a) { interim(S, a.id); S.indemnites = S.indemnites.filter(z => z.coach !== c.i); } else { K().changer(S, S.me, i); contratCoach(S); } }
    // Le bassin se renouvelle
    for (const m of CLES) { const l = libres(S, m); for (const p of l.slice(LIBRES[m])) if (!x.dits.includes(p.id)) x.l.splice(x.l.indexOf(p), 1); creer(S, m, null, 10 + R() * 5); creer(S, m, null, 11); }
    x.cpt = {}; x.an = S.yr; x.bud = Math.max(4500, Math.round((x.bud + ((S.confiance ?? 60) - 50) * 12) / 100) * 100); delete x.att; delete x.hum; x.vu = {};
    combler(S);
    if (partis.length || sansChef) Cour().poste(S, `partis:${S.yr}`, { dos: 'direction', de: 'Your assistant', role: 'Front office', suj: 'Departures from your staff', corps: [`End of contract or retirement: ${[...(sansChef ? [sansChef] : []), ...partis.map(p => p.nom)].join(', ')}.`, sansChef ? `${K().coach(S).nom} takes the bench while you decide.` : 'Possible replacements are in Team, Staff, Free agents.'] });
    return partis.length;
  }

  // Les compteurs que le bilan affiche
  const noter = (S, t, k) => { if (S.pers && t === S.me) S.pers.cpt[k] = (S.pers.cpt[k] || 0) + 1; };

  /* ---------- Les dépisteurs, dans le même moule ---------- */
  function depisteur(S, s) {
    s.a = s.a || [borne(Math.round((s.oeil - .4) * 20), 5, 20), 7 + Math.floor(jet(s.id + 900, 31) * 12)];
    s.an ??= 1 + Math.floor(jet(s.id + 900, 32) * 3); s.age ??= 33 + Math.floor(jet(s.id + 900, 33) * 30);
    return { id: s.id, nom: s.nom, m: 'dep', a: s.a, age: s.age, an: s.an, sal: s.salaire, s };
  }

  return { finsEte, partant, libere, reponses: S => { if (S.pers) reponses(S); }, gang, offrir, offreA, chance, reserve, arriver, METIERS, CLES, DEPS, assurer, trouver, equipe, de, libres, du, engage, reste, cote, coteVue, texteCote, vues, flou, eff, utile, accord, change, pourMatch, voyage, humeur, avisCoach, affinite, enquete, essais, veut, veutChef, interet, embaucher, departChef, engagerChef, interim, confirmer, prolonger, congedier, contratCoach, aptes, enChef, coteChef, promouvoir, bilan, jour, chefBouge, attend, repondre, intersaison, noter, etudes, mot, trait, traitCourt, effetTrait, climat, franc, ETUDES, jet, depisteur, suivre };
})();
if (typeof module !== 'undefined') module.exports = Personnel;
