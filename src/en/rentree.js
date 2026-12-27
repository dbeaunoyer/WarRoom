/* Fabriqué par outils/anglais.js à partir de src/rentree.js : ne pas modifier ici. */
/* La conférence de presse du directeur général avant le premier match : c'est lui qui annonce l'objectif de la saison.
   Le propriétaire a son idée, tout le monde écoute la réponse, et le classement tranche au printemps.
   S.rentree : { yr, base, att } tant qu'il n'a pas parlé, puis { yr, base, niv, ton, i, … } jusqu'au verdict. Aucun accès à la page. */
const Rentree = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const V = () => typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js'), Cr = () => typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js');
  const Pr = () => typeof News !== 'undefined' ? News : require('./news.js'), Br = () => typeof Bruit !== 'undefined' ? Bruit : require('./bruit.js');
  const borne = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x)), nom = p => `${p.f} ${p.l}`;
  const rangs = n => n === 1 ? '1st' : `${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(n)}`;

  /* ---------- Les quatre objectifs, du plus prudent au plus ambitieux ---------- */
  const NIVEAUX = [
    { k: 'r', rang: 27, nom: 'Rebuild', texte: 'Don’t finish in the bottom five', but: 'Met if you finish 27th or better.', dit: ['We’re building with our kids. This year, I want us out of the bottom five.', 'I won’t sell you a dream. We’re rebuilding, and we won’t finish in the bottom five.', 'Be patient with us. The goal is to improve and leave five clubs behind us.'] },
    { k: 's', rang: 16, nom: 'The playoffs', texte: 'Make the playoffs', but: 'Met if you’re one of the sixteen playoff teams.', dit: ['We want to play in the spring. A playoff spot, nothing less.', 'My answer is simple: we make the playoffs.', 'This group is ready to play big games in April.'] },
    { k: 'a', rang: 8, nom: 'The top eight', texte: 'Finish in the top eight', but: 'Met if you finish the season 8th or better.', dit: ['We want to finish among the eight best clubs in the league.', 'Making the playoffs isn’t enough anymore. I’m aiming for the top eight.', 'Look at the top of the standings in the spring. We’ll be there.'] },
    { k: 'c', rang: 4, nom: 'The Cup', texte: 'Reach the Cup final', but: 'Met if you at least reach the final.', dit: ['We’re here to win the Cup. I have no other answer.', 'We want to play the last game of the year. You can print that.', 'This is our year. We’re going for the Cup.'] },
  ];
  const niveauDe = k => Math.max(0, NIVEAUX.findIndex(n => n.k === k));

  /* ---------- Les questions ----------
     L'été : la question dépend de ce qui vient de se passer. Trois tons : confiant, honnête, patient */
  const ETE = {
    arr: [
      ['You’re taking over the club. What did you find when you opened the door?', 'A hungry group. I can’t wait for you to see it.', 'Strengths, and holes. I won’t hide either from you.', 'A blank page. Give me time to write.'],
      ['Why did you take this job?', 'Because this club can win. I didn’t look any further.', 'Because the job is hard and somebody has to do it.', 'To build something that lasts.'],
      ['The fans don’t know you yet. What do you want to tell them?', 'Buy your tickets. This will be fun.', 'I’ll get it wrong sometimes. I’ll tell you when it happens.', 'Judge me on three years, not three games.'],
    ],
    champ: [
      ['You’re the champions. Is the hunger still there?', 'We got a taste. We want another one.', 'We won’t know before January. Nobody does.', 'Let them enjoy it a little longer. The work comes back fast.'],
      ['Everyone will want to beat you this year. Are you ready for that?', 'Let them come. We know the way.', 'It will be harder than last year. We know it.', 'One night at a time. That’s how we won.'],
    ],
    tenu: [
      ['Last year, you kept your word. Does that put pressure on you?', 'I like pressure. It means we matter.', 'Yes. Doing it again is always harder.', 'Last year is put away. We start from zero.'],
      ['Your plan worked last year. What are you changing?', 'Almost nothing. When it works, you push harder.', 'Two or three things the other clubs finally figured out.', 'We keep building, one piece at a time.'],
    ],
    rate: [
      ['Your goal last year: {o}. You missed it. Why should we believe you today?', 'Because this team is better. You’ll see it soon.', 'You’re right to ask. It’s up to us to prove it.', 'Because we learned. It doesn’t always show right away.'],
      ['Last year left a bitter taste. What changed this summer?', 'The attitude. Nobody forgot, and nobody wants to live through that again.', 'Not enough for my liking. But enough to believe.', 'We didn’t panic. The plan stays the same.'],
    ],
    gen: [
      ['What grade do you give your summer?', 'A very good one. We’re better than we were in April.', 'I didn’t get everything I wanted. Nobody ever does.', 'I’ll give you the grade in the spring.'],
      ['The experts have you in {n} place. Are they right?', 'They’ll have to redo their homework.', 'On paper, yes. We don’t play on paper.', 'Their prediction won’t change our plan.'],
      ['Is your team ready for the first game?', 'It’s been ready for a week.', 'Not a hundred percent yet. The start will tell us.', 'A season is long. We’ll pick up speed.'],
    ],
  };
  const TONS = [['conf', { m: 1, f: 2, c: -1 }], ['hon', { c: 2, f: 1, m: -1 }], ['pat', { m: 1, f: -1, c: 1 }]];
  // La relance : on lui demande s'il est sérieux. En rajouter, rester là ou nuancer
  const RELANCE = {
    plus: [
      ['The experts have you in {n} place. Are you serious?', 'Very serious. Keep the tape, we’ll talk in the spring.', 'I know what they say. I know my players better than they do.', 'It’s a goal, not a guarantee. Everything will have to fall into place.'],
      ['Even your owner didn’t ask for that much. Why go that far?', 'Because finishing in the middle doesn’t interest me.', 'Because the players asked me to.', 'We’re dreaming a little. We’ll adjust if we have to.'],
    ],
    egal: [
      ['And if you don’t get there?', 'We’ll get there. Next question.', 'Then I’ll be here to answer for it.', 'There are injuries, there’s bad luck. We’ll see.'],
      ['What makes you think it’s possible?', 'Look at the lineup. It speaks for itself.', 'Training camp. I liked what I saw.', 'Nothing is done yet. We’ll have to stay healthy.'],
    ],
    moins: [
      ['That’s it? Your fans expected more than that.', 'That’s the plan, and I won’t apologize for it.', 'I’d rather tell you the truth in October than in April.', 'If we do better, great. I’m not closing any doors.'],
      ['Your owner hoped for more. What do you say to that?', 'That I was hired to make these decisions.', 'The same thing I tell you: we do things in order.', 'That we may be in for a nice surprise.'],
    ],
  };
  const FERME = [1.3, 1, .75];
  const VISAGE = ['Who will be the face of your season?', 'If there’s one player to watch this year, who is it?', 'Whose shoulders does this team rest on?'];
  const DIRE_VISAGE = { cap: ['{j}. He’s our captain, and everything starts with him.', 'Our captain. When {j} moves forward, everyone follows.'], as: ['{j}. He’s our best player, I won’t hide it.', 'Watch {j}. He can win a game on his own.'], gar: ['{j}. We’ll go as far as our goalie takes us.', 'The goalie. With {j} back there, we breathe easier.'], jeu: ['{j}. He’s young, and he isn’t afraid of anything.', 'Remember the name: {j}. He’s the future, and it starts now.'] };
  const GROUPE = ['Nobody in particular. We win with twenty or we don’t win.', 'The team. I won’t put that on one guy’s shoulders.'];
  const ROLE = { cap: 'Your captain', as: 'Your star', gar: 'Your goalie', jeu: 'Your young talent' };

  /* ---------- Les réactions ---------- */
  const COACH = {
    plus: ['That’s high. But the guys sat up straighter in the room after hearing you.', 'You put work on my table. I’m not complaining.', 'I’d have liked to know before the reporters did. We’ll manage.'],
    egal: ['That’s what I told them at camp. We’re pulling the same way.', 'Good. Now let us work.', 'Fair enough. Nobody can say they didn’t know.'],
    moins: ['The veterans would have liked to hear something else. I’ll talk to them.', 'It takes the pressure off. It’s on me to keep everyone awake.', 'I get the plan. We’ll have to explain it to two or three guys.'],
  };
  const MOTS = {
    m: { haut: ['The room liked hearing it said out loud.', 'The guys looked at each other. They believe it.'], bas: ['A few veterans looked down.', 'The room found it cold.'], zero: ['The players are waiting for the first game to make up their minds.'] },
    c: { haut: ['Nodded from start to finish.', 'Liked how clear it was.'], bas: ['Expected a different answer.', 'Put the coffee cup down a little hard.'], zero: ['Took notes without a word.'] },
    f: { haut: ['The phone-in shows are overflowing, in a good way.', 'They’re already talking about it in line.'], bas: ['They wanted to dream a little more than that.', 'The phone-in shows were rough.'], zero: ['They’re waiting to see.'] },
  };
  const LUI = { haut: ['He kept the front page.', 'He was first at the rink this morning.'], bas: ['He would have preferred someone else’s name.', 'He felt the weight right away.'], oubli: ['He noticed his name didn’t come up.'] };
  const PROPRIO = {
    plus2: ['You aimed higher than I did, by a lot. I admire that. I’ll also remember it.', 'I listened to you. It’s ambitious. If you get there, you can ask me for whatever you want.'],
    plus: ['You set the bar higher than I did. I like that. Now you have to clear it.', 'I had asked for less. I won’t hold you back.'],
    egal: ['You said what I hoped to hear. We’re on the same page.', 'That’s exactly what we agreed on. Have a good season.'],
    moins: ['I hoped for more. I’ll let you work, but I’ll be watching closely.', 'I don’t like aiming low. Show me you’re right.'],
    absent: ['The press was waiting for you, and the chair stayed empty. So my request becomes your goal.'],
  };

  /* ---------- Outils ---------- */
  // Un hasard à part : la conférence ne change pas le tirage des matchs
  function hasard(S) {
    const e = S.rentree; e.tir = (e.tir || 0) + 1;
    let t = (S.yr * 7919 + S.me * 104729 + e.tir * 15485863 + (S.P[0]?.n || 0) * 61) >>> 0;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const parmi = (S, l) => l[Math.floor(hasard(S) * l.length)], sens = d => d > 0 ? 'haut' : d < 0 ? 'bas' : 'zero';
  const club = S => Eng.roster(S, S.me), bouge = (p, d) => { p.moral = borne(V().moral(p) + d); };
  const remplir = (S, t, x = {}) => t.replace(/\{(\w)\}/g, (_, k) => ({ n: rangs((S.pred || []).indexOf(S.me) + 1 || 18), o: x.o, j: x.j })[k] ?? '');
  const ecart = (S, niv = S.rentree.niv) => niv - S.rentree.base, cote = d => d > 0 ? 'plus' : d < 0 ? 'moins' : 'egal';
  const journaliste = (S, n) => { const J = Cr().journalistes(S); return J[n % J.length]; };
  const publier = (S, titre, corps, n = 0) => { const [by, media] = journaliste(S, n); Pr().publier(S, { genre: 'Press conference', titre, corps, by: [by, media] }); };
  const fige = S => S.rentree?.yr === S.yr && !S.ligue ? S.rentree : null;

  /* ---------- Avant le premier match ---------- */
  // Les visages proposés : le capitaine, la vedette, le gardien, un jeune. Jamais deux fois le même
  function visages(S) {
    const l = club(S).filter(p => !p.inj && !p.demande).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)), pris = new Set(), out = [];
    const un = (k, p) => { if (p && !pris.has(p.i)) { pris.add(p.i); out.push({ k, i: p.i }); } };
    un('cap', l.find(p => p.i === S.capitaine)); un('as', l.find(p => p.p !== 'G' && !pris.has(p.i))); un('gar', l.find(p => p.p === 'G')); un('jeu', l.find(p => p.age <= 23 && !pris.has(p.i)));
    return out;
  }
  function assurer(S) {
    if (S.ligue || S.ph !== 'season' || S.r !== 0 || S.objAn !== S.yr || S.rentree?.yr === S.yr) return;
    const v = S.rentree, dern = v && v.verdict ? { niv: v.niv, tenu: v.verdict.tenu } : null, base = niveauDe(V().viser((S.pred || []).indexOf(S.me) + 1 || 18).k);
    const e = S.rentree = { yr: S.yr, base, dern, tir: 0 };
    const arrive = S.depart?.yr === S.yr;
    const sit = arrive ? 'arr' : S.hist?.[0]?.yr === S.yr - 1 && S.hist[0].ct === S.me ? 'champ' : dern && hasard(S) < .7 ? (dern.tenu ? 'tenu' : 'rate') : 'gen';
    e.att = { rep: [], sit, q: [Math.floor(hasard(S) * ETE[sit].length), Math.floor(hasard(S) * 3), Math.floor(hasard(S) * 2), Math.floor(hasard(S) * VISAGE.length)], j: Math.floor(hasard(S) * 6), v: visages(S) };
  }
  const attendue = S => { assurer(S); return !!fige(S)?.att && S.ph === 'season' && S.r === 0; };

  /* Ce que chaque réponse déplace. La crédibilité compte : on applaudit moins fort celui qui a déjà parlé pour rien. */
  function effetNiveau(S, niv) {
    const d = ecart(S, niv), cru = .6 + Br().credit(S) / 150, l = club(S), out = { m: 0, c: 0, f: 0 };
    out.f = Math.round(d > 0 ? Math.min(6, 1 + 2 * d) * cru : d < 0 ? 3 * d : 1); out.c = d > 0 ? 2 : d < 0 ? 4 * d : 2; out.m = d > 0 ? 2 : d < 0 ? -1 : 1;
    out.chacun = p => { const c = V().caractere(p); return niv === 0 ? (p.age <= 23 ? 3 : p.age >= 30 || c === 'competiteur' ? -4 : 0) : d >= 2 ? (c === 'competiteur' ? 4 : c === 'sensible' ? -2 : 2) : d > 0 ? (c === 'competiteur' ? 3 : 2) : d < 0 ? (c === 'competiteur' ? -3 : -1) : 1; };
    out.m = l.length ? Math.round(l.reduce((s, p) => s + out.chacun(p), 0) / l.length) : 0;
    return out;
  }
  const effetVisage = (S, i) => { const p = S.P[i], c = V().caractere(p); return c === 'sensible' ? 2 : c === 'competiteur' ? 7 : 5; };

  function attend(S) {
    if (!attendue(S)) return null;
    const e = S.rentree, a = e.att, no = a.rep.length + 1, [de, media] = journaliste(S, a.j + no - 1), ind = x => V().indice(x);
    const x = { no, total: 4, de, media, voulu: NIVEAUX[e.base].texte, rang: (S.pred || []).indexOf(S.me) + 1 };
    if (no === 1) { const q = ETE[a.sit][a.q[0]]; return { ...x, genre: 'ete', texte: remplir(S, q[0], { o: e.dern && NIVEAUX[e.dern.niv].texte.toLowerCase() }), choix: TONS.map(([, t], n) => ({ n, dit: q[n + 1], effet: ind({ moral: t.m, conf: t.c, fans: t.f }) })) }; }
    if (no === 2) return { ...x, genre: 'but', texte: ['So, what’s the goal this year?', 'The question on everyone’s mind: what are you aiming for?', 'In the spring, what will a successful season look like to you?'][a.q[1]], choix: NIVEAUX.map((o, n) => { const t = effetNiveau(S, n); return { n, nom: o.nom, dit: o.dit[a.q[1]], but: o.but, voulu: n === e.base, effet: ind({ moral: t.m, conf: t.c, fans: t.f }) }; }) };
    if (no === 3) { const q = RELANCE[cote(ecart(S, a.rep[1]))][a.q[2]]; return { ...x, genre: 'relance', texte: remplir(S, q[0]), choix: ['You double down', 'You stand by it', 'You soften it'].map((nomC, n) => ({ n, nom: nomC, dit: q[n + 1], effet: ind({ fans: [2, 0, -2][n], conf: [0, 1, 1][n] }), gage: ['In the spring, everything will count for more, good or bad.', '', 'In the spring, everything will count for a little less.'][n] })) }; }
    return { ...x, genre: 'visage', texte: VISAGE[a.q[3]], choix: [...a.v.filter(z => S.P[z.i]?.t === S.me).map((z, n) => ({ n, i: z.i, nom: ROLE[z.k], dit: DIRE_VISAGE[z.k][a.q[2]].replace('{j}', nom(S.P[z.i])), effet: ind({ joueur: S.P[z.i], lui: effetVisage(S, z.i) }) })), { n: 'tous', nom: 'The whole team', dit: GROUPE[a.q[2]], effet: ind({ moral: 1, fans: -1 }) }] };
  }
  function repondre(S, n) {
    const x = attend(S); if (!x || !x.choix.some(c => c.n === n)) return null;
    S.rentree.att.rep.push(n); if (S.rentree.att.rep.length === 3) S.rentree.att.v = visages(S);
    return S.rentree.att.rep.length >= 4 ? conclure(S) : null;
  }

  function fixer(S, niv) {
    const e = S.rentree, o = NIVEAUX[niv]; e.niv = niv;
    // `jour` : ce que le propriétaire regarde au quotidien. Annoncer moins que lui n'achète pas sa patience
    S.obj = { rang: o.rang, texte: o.texte, dit: 1, jour: Math.min(o.rang, NIVEAUX[e.base].rang), ...(o.k === 'c' ? { coupe: 1 } : {}) };
  }
  // Un club qui annonce une reconstruction reçoit des appels pour ses vétérans
  function appeler(S) {
    const Tr = typeof Trade !== 'undefined' ? Trade : require('./trade.js');
    const l = club(S).filter(p => p.age >= 29 && p.k?.an === 1 && Eng.ovr(p) >= 72 && !p.inj).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)).slice(0, 3);
    for (const p of l) if (Tr.proposer(S, p.i)) return p;
    return null;
  }
  function conclure(S) {
    const e = S.rentree, a = e.att, [t, niv, r, v] = a.rep, tot = { m: 0, c: 0, f: 0 }, plus = (x) => { tot.m += x.m || 0; tot.c += x.c || 0; tot.f += x.f || 0; };
    const vu = attendVisage(S, v), obj = effetNiveau(S, niv), d = ecart(S, niv), lignes = [];
    plus(TONS[t][1]); plus({ c: obj.c, f: obj.f }); plus({ f: [2, 0, -2][r], c: [0, 1, 1][r] }); if (!vu) plus({ m: 1, f: -1 });
    for (const p of club(S)) bouge(p, obj.chacun(p) + tot.m);
    S.confiance = borne((S.confiance ?? 60) + tot.c); S.fans = borne((S.fans ?? 55) + tot.f);
    const m = obj.m + tot.m; e.ton = r; delete e.att; fixer(S, niv);
    const mot = (k, x) => parmi(S, MOTS[k][sens(x)]);
    lignes.push({ n: 'The room', d: m, t: mot('m', m) }, { n: 'The owner', d: tot.c, t: mot('c', tot.c) }, { n: 'The fans', d: tot.f, t: mot('f', tot.f) });
    if (vu) {
      const p = S.P[vu.i], x = effetVisage(S, p.i); e.i = p.i; bouge(p, x); lignes.unshift({ i: p.i, d: x, t: parmi(S, LUI[x <= 2 ? 'bas' : 'haut']) });
      const as = visages(S).find(z => z.k === 'as' || z.k === 'cap'), q = as && S.P[as.i];
      if (q && q !== p && Eng.ovr(q) > Eng.ovr(p) && V().caractere(q) === 'competiteur') { bouge(q, -3); lignes.push({ i: q.i, d: -3, t: LUI.oubli[0] }); }
    }
    const appel = niv === 0 ? appeler(S) : null, phrase = NIVEAUX[niv].dit[a.q[1]], titre = `“${phrase.replace(/\.$/, '')}”`;
    const K = typeof Entraineurs !== 'undefined' ? Entraineurs : require('./coachs.js'); if (!S.bancs) K.assurer(S);
    const coach = K.coach(S);
    publier(S, titre, [`The general manager set the goal for the season: ${NIVEAUX[niv].texte.toLowerCase()}.`, d > 0 ? 'That’s more than the owner asked for.' : d < 0 ? 'That’s less than the owner hoped for.' : 'The owner and the GM are on the same page.', ...(vu ? [`The face of the season, according to the GM: ${nom(S.P[vu.i])}.`] : [])], a.j);
    lettre(S, d >= 2 ? 'plus2' : cote(d));
    e.res = { titre, lignes, coach: { nom: coach.nom, dit: parmi(S, COACH[cote(d)]) }, but: NIVEAUX[niv].but, appel: appel?.i };
    return e.res;
  }
  const attendVisage = (S, v) => v === 'tous' ? null : S.rentree.att.v.filter(z => S.P[z.i]?.t === S.me)[v] || null;
  const lettre = (S, k) => Cr().poste(S, `dit:${S.yr}`, { dos: 'proprio', de: 'Owner’s office', role: S.teams[S.me].city, suj: k === 'absent' ? 'The empty chair' : 'I watched your press conference', corps: [parmi(S, PROPRIO[k]), `The goal for the season: ${NIVEAUX[S.rentree.niv].texte.toLowerCase()}. ${NIVEAUX[S.rentree.niv].but}`] });
  // Il ne s'est pas présenté : l'objectif est celui du propriétaire, et les partisans n'aiment pas ça
  function laisser(S) {
    const e = fige(S); if (!e?.att) return null;
    const j = e.att.j; delete e.att; e.absent = 1; e.ton = 1; fixer(S, e.base); delete S.obj.dit;
    S.fans = borne((S.fans ?? 55) - 3); Br().bouger(S, -4);
    publier(S, 'The general manager’s chair stayed empty', ['The press was waiting for the general manager before the first game. Nobody showed up.', `The goal is still the owner’s: ${NIVEAUX[e.base].texte.toLowerCase()}.`], j);
    lettre(S, 'absent');
    return e.res = { absent: 1, titre: 'The general manager’s chair stayed empty', but: NIVEAUX[e.base].but, lignes: [{ n: 'The fans', d: -3, t: 'They wanted to hear from the boss. They saw a chair.' }, { n: 'The media', d: -4, t: 'They’ll believe you a little less next time.' }] };
  }

  /* ---------- Pendant la saison ---------- */
  const limite = S => Math.round(S.sched.length * .81);
  function suivi(S) {
    const e = fige(S); if (!e || e.att || e.niv == null) return null;
    const o = NIVEAUX[e.niv], rang = Eng.table(S).findIndex(x => x.t === S.me) + 1, joue = S.r >= 5, dedans = o.rang === 16 ? Eng.enSeries(S, S.me) : rang <= o.rang;
    const etat = e.verdict ? (e.verdict.tenu ? 'tenu' : 'rate') : !joue ? 'debut' : S.ph !== 'season' && o.k === 'c' ? 'series' : dedans ? 'bon' : rang <= o.rang + 4 ? 'proche' : 'loin';
    const mot = { tenu: 'Goal met.', rate: 'Goal missed.', debut: 'Too early to judge.', series: 'It all comes down to the playoffs.', bon: 'You’re on track.', proche: 'You’re very close.', loin: 'You’re behind.' }[etat];
    return { nom: o.nom, texte: o.texte, but: o.but, rang, etat, mot, absent: !!e.absent, change: e.rev && e.rev !== 'g' ? e.rev : '', ton: e.ton, visage: e.i, voulu: NIVEAUX[e.base].texte, ecart: ecart(S) };
  }
  // À la mi-saison, une seule fois : hausser, garder ou baisser
  function revision(S) {
    const e = fige(S); if (!e || e.att || e.niv == null || e.rev || S.ph !== 'season' || S.r < 38 || S.r >= limite(S)) return null;
    const ind = x => V().indice(x);
    return { ...suivi(S), choix: [
      ...(e.niv < 3 ? [{ k: 'h', nom: `Raise it: ${NIVEAUX[e.niv + 1].nom.toLowerCase()}`, but: NIVEAUX[e.niv + 1].but, effet: ind({ fans: 3, conf: 2, moral: 2 }) }] : []),
      { k: 'g', nom: 'Keep the same one', but: NIVEAUX[e.niv].but, effet: ind({ conf: 1 }) },
      ...(e.niv > 0 ? [{ k: 'b', nom: `Lower it: ${NIVEAUX[e.niv - 1].nom.toLowerCase()}`, but: NIVEAUX[e.niv - 1].but, effet: ind({ fans: -4, conf: -5, moral: -2 }) }] : [])] };
  }
  function reviser(S, k) {
    const x = revision(S); if (!x || !x.choix.some(c => c.k === k)) return false;
    const e = S.rentree, d = k === 'h' ? [3, 2, 2] : k === 'b' ? [-4, -5, -2] : [0, 1, 0]; e.rev = k;
    S.fans = borne((S.fans ?? 55) + d[0]); S.confiance = borne((S.confiance ?? 60) + d[1]); if (d[2]) club(S).forEach(p => bouge(p, d[2]));
    if (k === 'g') return true;
    if (k === 'b') Br().bouger(S, -5);
    fixer(S, e.niv + (k === 'h' ? 1 : -1));
    publier(S, k === 'h' ? 'The general manager raises the bar' : 'The general manager lowers the bar', [`New goal at midseason: ${S.obj.texte.toLowerCase()}.`, k === 'h' ? 'The start of the season sparked some ideas.' : 'The fans still have October’s words in their ears.'], S.r);
    return true;
  }
  function point(S, cle, titre) {
    const x = suivi(S), bon = x.etat === 'bon', t = NIVEAUX[S.rentree.niv];
    if (S.rentree.absent) return;
    S.fans = borne((S.fans ?? 55) + (bon ? 1 : x.etat === 'loin' ? -1 : 0));
    publier(S, titre, [`The goal announced in October: ${t.texte.toLowerCase()}. The team is in ${rangs(x.rang)} place.`, bon ? 'For now, the standings back it up.' : x.etat === 'proche' ? 'It isn’t far off.' : 'The numbers aren’t there. There’s time left, but less than before.'], S.r);
  }

  /* ---------- Le verdict ----------
     Au bout de la saison régulière, sauf la Coupe : là, on attend la fin du parcours en séries. */
  function peser(S, tenu, pres, mieux) {
    const e = S.rentree, d = ecart(S), f = FERME[e.ton ?? 1], recon = V().enReconstruction(S); let c;
    if (tenu) c = d < 0 ? (mieux ? 10 : 4) : borne(Math.round((15 + 5 * d) * f), 10, 32);
    else { c = recon ? 6 + 4 * Math.max(0, d) : borne(20 + 5 * d, 12, 34); c = -Math.round(c * f * (pres ? .5 : 1)); }
    const fans = tenu ? 4 + 2 * Math.max(0, d) : -Math.round((3 + 2 * Math.max(0, d)) * (pres ? .5 : 1)), cred = e.absent ? 0 : tenu ? borne(8 + 3 * d, 3, 17) : -Math.round(borne(9 + 3 * d, 5, 18) * (pres ? .5 : 1));
    return { tenu, pres: !tenu && pres, c, fans, cred, rep: tenu ? borne(8 + 2 * d, 4, 14) : pres ? -3 : -6 };
  }
  function trancher(S, tenu, pres, mieux, fait) {
    const e = S.rentree, x = peser(S, tenu, pres, mieux), o = NIVEAUX[e.niv], d = ecart(S), p = e.i != null ? S.P[e.i] : null;
    e.verdict = { tenu, pres: x.pres, c: x.c, f: x.fans, cred: x.cred };
    S.confiance = borne((S.confiance ?? 60) + x.c); S.fans = borne((S.fans ?? 55) + x.fans); if (x.cred) Br().bouger(S, x.cred);
    Eng.noterDg(S, x.rep, tenu ? 'Season goal reached' : 'Season goal missed');
    if (p?.t === S.me) bouge(p, tenu ? 5 : pres ? -2 : -5);
    const qui = e.absent ? 'The owner’s' : 'The general manager’s';
    Pr().publier(S, { genre: 'Owner', titre: tenu ? (d < 0 ? 'Goal met, but the owner wanted more' : d > 0 ? 'Said it, did it' : 'Mission accomplished, says the owner') : x.pres ? 'The goal barely missed' : d > 0 ? 'The promise was too high' : 'The owner is disappointed', by: journaliste(S, S.yr),
      corps: [`${qui} goal: ${o.texte.toLowerCase()}. ${fait}`, tenu ? (d < 0 ? (mieux ? 'The team did better than promised. Management is blamed for a little too much caution, nothing more.' : 'The bar was low, and everyone knew it.') : 'Management has full confidence going forward.') : x.pres ? 'The owner saw the effort and now expects the last step.' : S.confiance < 25 ? 'Behind the scenes, they say the next misstep will be the last.' : 'Changes are expected this summer.'] });
  }
  // Appelé par le bilan du propriétaire. Retourne vrai si la conférence s'occupe du verdict
  function finSaison(S) {
    const e = fige(S); if (!e) return false;
    if (e.att) laisser(S);
    if (e.niv == null || e.verdict) return false;
    const T = Eng.table(S), rang = T.findIndex(x => x.t === S.me) + 1, o = NIVEAUX[e.niv], serie = Eng.enSeries(S, S.me);
    if (o.k === 'c') { if (serie) return true; trancher(S, false, false, false, 'The team didn’t even make the playoffs.'); return true; }
    const tenu = o.rang === 16 ? serie : rang <= o.rang, atteint = b => NIVEAUX[b].rang === 16 ? serie : rang <= NIVEAUX[b].rang;
    trancher(S, tenu, !tenu && rang <= o.rang + 2, tenu && atteint(e.base), `The team finishes in ${rangs(rang)} place.`);
    return true;
  }
  function finSeries(S) {
    const e = fige(S); if (!e || e.niv !== 3 || e.verdict || !S.po?.length) return;
    const n = S.po.findIndex(r => !r.some(s => s.a === S.me || s.b === S.me)), dernier = n < 0 ? S.po.length : n; // la dernière ronde jouée, de 1 à 4
    if (dernier >= 4) return trancher(S, true, false, true, S.champ === S.me ? 'The team won the Cup.' : 'The team is in the final.');
    if (n > 0 || S.ph === 'done') trancher(S, false, dernier === 3, false, dernier === 3 ? 'The team went out in the semifinals.' : dernier === 2 ? 'The team went out in the second round.' : 'The team went out in the first round.');
  }

  /* ---------- Jour après jour ---------- */
  function jour(S) {
    if (S.ligue) return;
    if (S.ph === 'season' && S.r === 0) return assurer(S);
    const e = fige(S); if (!e) return;
    if (e.att) laisser(S);
    if (S.ph === 'season') {
      if (S.r >= 20 && !e.p20) { e.p20 = 1; if (S.r < 30) point(S, 'p20', 'Twenty games in, where does the goal stand?'); }
      if (S.r >= limite(S) - 3 && !e.plim) { e.plim = 1; if (S.r < limite(S) + 4) point(S, 'plim', 'Before the deadline, does the goal still hold?'); }
    } else finSeries(S);
  }
  return { NIVEAUX, ETE, RELANCE, assurer, attendue, attend, repondre, laisser, suivi, revision, reviser, jour, finSaison, finSeries, visages, peser };
})();
if (typeof module !== 'undefined') module.exports = Rentree;
