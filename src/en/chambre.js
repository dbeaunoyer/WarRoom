/* Fabriqué par outils/anglais.js à partir de src/chambre.js : ne pas modifier ici. */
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
  const Tr = () => typeof Trade !== 'undefined' ? Trade : require('./trade.js');
  const PAUSE = 21, RAPPEL = 45, PAROLE = 21;

  const MESSAGES = [
    ['fleurs', 'Praise the group', 'Recognize the good work of the last few games.'],
    ['fouet', 'Rip into them', 'Demand more effort. The more sensitive ones could take it badly.'],
    ['linge', 'Clear the air', 'Everything on the table, doors closed. It settles a feud, or makes it worse.'],
    ['calme', 'Calm things down', 'Reassure everyone. Small effect, almost no risk.'],
    ['poste', 'Put your job on the line', '“If this doesn’t turn around, I’m the one who goes.” The owner will hear about it.']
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
  // La voix du DG, de -3 à 3 : ce que valent ses paroles passées. D'une saison à l'autre, la moitié s'oublie.
  const etat = S => S.chambre?.yr === S.yr ? S.chambre : { yr: S.yr, n: 0, voix: (S.chambre?.voix || 0) / 2 };
  const ouvrir = S => S.chambre = etat(S);
  const parole = (e, x) => { e.voix = borne((e.voix || 0) + x, -3, 3); };
  const voix = S => { const v = etat(S).voix || 0; return v >= 1.5 ? 'Your word is gold in here.' : v >= .5 ? 'The guys listen to you.' : v > -.5 ? '' : v > -1.5 ? 'The guys have some doubts about your word.' : 'The guys don’t really believe you anymore.'; };
  const de = n => /^[aeiouyhàâéèêëîïôöùûüáíóúøå]/i.test(n) ? `${(x=>x+(/s$/.test(x)?"’":"’s"))(n)}` : `${(x=>x+(/s$/.test(x)?"’":"’s"))(n)}`;

  /* ---------- Les clans ---------- */
  const amisDe = (S, i) => Eng.liens(S, i).filter(l => l.duo && !l.riv && S.P[l.j]?.t === S.me).map(l => l.j);
  function clans(S) {
    const e = etat(S), l = club(S), out = [], pris = new Set(), parti = (e.partis || []).filter(x => S.d - x.d <= 30 && S.P[x.i].t !== S.me).at(-1);
    const ajoute = (k, nom, f) => { const ids = l.filter(p => !pris.has(p.i) && f(p)).map(p => p.i); if (!ids.length) return; ids.forEach(i => pris.add(i)); const m = ids.reduce((s, i) => s + V().moral(S.P[i]), 0) / ids.length, a = e.att?.[k] || 0, v = m - 62 + a * 6; out.push({ k, nom, ids, moral: Math.round(m), ton: v >= 7 ? 1 : v <= -7 ? -1 : 0, mot: v >= 7 ? 'On your side' : v <= -7 ? 'Far from you' : 'In between' }); };
    if (parti) ajoute('amis', `${de(S.P[parti.i].l)} friends`, p => (parti.amis || []).includes(p.i));
    ajoute('vet', 'The veterans', p => p.age >= 31); ajoute('jeune', 'The kids', p => p.age <= 23); ajoute('noyau', 'The core', () => true);
    return out;
  }

  /* ---------- Les moments spéciaux ----------
     Ils ouvrent la porte même si la visite régulière est brûlée, chacun une seule fois, avec son propre message. */
  // Après un départ, plusieurs façons d'en parler : personne ne les prend de la même manière
  function suitesDepart(S, t) {
    const parti = S.P[t.i].l, neuf = t.r !== undefined && S.P[t.r].t === S.me ? S.P[t.r].l : null;
    return [['merci', `Thank ${parti}`, 'Recognize everything he gave the club. His friends and the veterans will appreciate it, the competitors want to know what’s next.'],
      ...(neuf ? [['arrivee', `Get behind ${neuf}`, `Tell them what he will bring. The competitors buy in if they believe it, ${de(parti)} friends much less so.`]] : []),
      ['page', 'Turn the page', '“We have a game to win.” The competitors and veterans get it, the more sensitive ones take it badly.']];
  }
  function moment(S) {
    const e = etat(S), libre = x => x && !(e.vus || []).includes(x.cle) ? x : null, nom = i => S.P[i].l;
    if (S.ph === 'playoffs') { const s = Eng.serieDe(S, S.me); if (s && s.w[0] === 3 && s.w[1] === 3) { const x = libre({ genre: 'sept', cle: `7:${S.po.length}`, titre: 'Game 7', texte: 'A whole season on a single game. The guys are waiting for you.', n: 'Just one game', d: 'Everything rides on the next one. The competitors will love it, the nervous ones a bit less.' }); if (x) return x; } }
    if (S.ph !== 'season') return null;
    const t = e.trans; if (t && S.d - t.d <= 8 && S.P[t.i].t !== S.me) { const x = libre({ genre: 'depart', cle: `t:${t.d}`, i: t.i, titre: 'The room wants to understand', texte: `${nom(t.i)} is gone, and nobody told them why.`, n: 'Explain the trade', d: `Tell them to their faces why ${nom(t.i)} isn’t here anymore. His friends most of all are waiting.`, choix: suitesDepart(S, t) }); if (x) return x; }
    const r = e.retour; if (r && S.d - r.d <= 6 && S.P[r.i].t === S.me && !S.P[r.i].inj) { const x = libre({ genre: 'retour', cle: `r:${r.i}:${r.d}`, i: r.i, titre: `${nom(r.i)} is back`, texte: 'A nice chance to bring the group together.', n: `Mark ${de(nom(r.i))} return`, d: 'A kind word in front of everyone. No risk, and he’ll remember it.' }); if (x) return x; }
    const lim = Tr().limite(S); if (Tr().ouvert(S) && S.r >= lim - 5 && S.r < lim) { const x = libre({ genre: 'limite', cle: 'limite', titre: 'The deadline is coming', texte: 'The guys are checking their phones. Everyone is wondering who’s leaving.', n: 'Promise nobody is leaving', d: 'Everyone breathes. But if you trade someone before the deadline, your word won’t be worth much.' }); if (x) return x; }
    return null;
  }

  /* ---------- Un geste avec la parole ---------- */
  function gestes(S) {
    const e = etat(S), l = [['rien', 'Nothing more', 'Your words are enough.']];
    if (e.souper === undefined || S.d - e.souper >= RAPPEL) l.push(['souper', 'Team dinner', 'Brings the group closer. The owner pays the bill and finds you generous with his money.']);
    l.push(['conge', 'Day off', 'The legs come back, but practice is skipped and the lines lose a bit of chemistry.'], ['punitif', 'Bag skate', 'Proves you’re serious. The legs will be heavy next game.']);
    const c = releve(S); if (c) l.push(['capitaine', `Give ${c.l} the C`, `${S.P[S.capitaine].l} will take it hard. The group will follow if ${c.l} is a better leader.`]);
    if (S.ph === 'season' && Tr().ouvert(S) && !e.promis && !e.serment) l.push(['promesse', 'Promise changes', `You have ${((n,m)=>n+" "+(+n===1?m:m+"s"))(PAROLE,'day')} to make a trade. Otherwise, they’ll remember.`]);
    return l;
  }
  const releve = S => { const c = S.P[S.capitaine]; if (!c || c.t !== S.me) return null; return club(S).filter(p => p.p !== 'G' && p !== c && !p.inj).sort((a, b) => V().leadership(b) - V().leadership(a))[0] || null; };
  const attente = S => { const e = etat(S); return e.n ? Math.max(0, PAUSE - (S.d - e.d)) : 0; };
  const regulier = S => (S.ph === 'season' || S.ph === 'playoffs') && derniers(S, 3).length >= 3 && !attente(S);
  const possible = S => regulier(S) || !!moment(S);
  // Le Bureau n'en parle que lorsque ça le mérite
  function alerte(S) {
    if (!possible(S)) return null;
    const mo = moment(S); if (mo) return { titre: mo.titre, texte: mo.texte, urgent: mo.genre === 'sept' || mo.genre === 'depart' ? 1 : 0 };
    const x = portrait(S), n = x.suite, c = demande(S);
    if (c) return { titre: `${S.P[S.capitaine].l}, your captain`, texte: c.veut === 'viens' ? '“The guys could use hearing from you. Come on down.”' : '“Leave me the room for a few days. I’ll handle it.”', urgent: c.veut === 'viens' ? 1 : 0, bouton: c.veut === 'viens' ? 'Send down' : 'View' };
    if (x.jeu === 'crise') return { titre: 'The room is down', texte: `One win or fewer in your last seven games. The group is waiting for a sign.`, urgent: 1 };
    if (!x.gagne && n >= 3) return { titre: 'The room is tense', texte: `${n} straight losses.${x.chicanes.length ? ' A feud between two players is dragging on.' : ''}`, urgent: 1 };
    if (x.chicanes.length && x.moral < 60) return { titre: 'They’ve stopped talking', texte: 'A feud is weighing on the room and morale is dropping.', urgent: 0 };
    if (x.gagne && n >= 5 && n <= 6) return { titre: 'The room is on fire', texte: `${n} straight wins. A kind word would go over well.`, urgent: 0 };
    return null;
  }
  // Le capitaine qui est venu te voir, tant que sa demande tient
  const demande = S => { const c = etat(S).cap; return c && c.i === S.capitaine && S.P[c.i].t === S.me && regulier(S) ? c : null; };
  function climat(S) {
    const x = portrait(S), n = x.suite, serie = n >= 2 ? `${n} straight ${x.gagne ? 'wins' : 'losses'}.` : `${x.v5} win${x.v5 !== 1 ? 's' : ''} in the last ${((n,m)=>n+" "+(+n===1?m:m+"s"))(Math.min(5, x.matchs.length),'game')}.`;
    const h = etat(S).hist || [], vieux = h.find(([d]) => S.d - d <= 16), ecart = vieux ? x.moral - vieux[1] : 0;
    const titre = x.jeu === 'crise' ? 'The group is down' : x.chicanes.length && x.moral < 65 ? 'The group is divided' : x.jeu === 'lancee' || x.jeu === 'chanceux' ? 'The group is fired up' : x.jeu === 'malchance' || x.jeu === 'effort' ? 'The group is tense' : x.moral >= 70 ? 'The group is doing well' : x.moral >= 55 ? 'The group is okay' : 'The group is in a funk';
    return { moral: x.moral, titre, texte: `${serie} Morale ${x.moral} out of 100${Math.abs(ecart) >= 3 && S.d - vieux[0] >= 5 ? `, it was at ${vieux[1]} ${((n,m)=>n+" "+(+n===1?m:m+"s"))(S.d - vieux[0],'day')} ago` : ''}.` };
  }

  /* ---------- L'entraîneur, avant que tu entres ----------
     Il lit la chambre selon sa cote de motivation : un faible motivateur peut se tromper de problème.
     Les faits qu'il cite restent vrais ; c'est sa lecture qui peut l'égarer. Et son école teinte le conseil. */
  const LECTURES = {
    crise: ['They don’t believe anymore. It’s not about the system now.', 'I don’t have much left to tell them that they haven’t heard.', 'Nobody talks on the bus. I haven’t seen that in a while.'],
    malchance: ['The guys are working hard, effort isn’t what’s missing.', 'We’re doing the right things, the puck just won’t go in.', 'I have nothing to blame them for, it’ll turn eventually.'],
    effort: ['I think we’ve been cheating on effort for a few games.', 'We’re second to every loose puck.', 'Some guys are coasting, and the others see it.'],
    chanceux: ['We’re winning, but between you and me, we’re lucky.', 'The wins are hiding a lot of things these days.', 'Our goalie is saving us. It won’t last forever.'],
    lancee: ['It’s going well, they enjoy coming to the rink.', 'They’re locked in. I’m mostly trying to stay out of the way.', 'We’re playing big-time hockey, and they know it.'],
    correct: ['Nothing serious. A normal team in the middle of a long season.', 'We’re rolling along, nothing more.', 'No fires to put out here.']
  };
  const AUTRE = { crise: 'effort', malchance: 'effort', effort: 'malchance', chanceux: 'lancee', lancee: 'chanceux', correct: 'effort' };
  function conseil(S) {
    const x = portrait(S), k = K().coach(S), n = K().notes(k), e = etat(S), cle = `${S.gid || ''}:${S.yr}:${e.n}:${S.d}:${k.nom}`;
    const voit = alea(cle + 'v') < borne(.35 + n.mot * .035, .4, .95), lu = voit ? x.jeu : AUTRE[x.jeu];
    const un = LECTURES[lu][Math.floor(alea(cle + 'l') * LECTURES[lu].length)], ch = x.chicanes[0], noms = l => l.map(i => S.P[i].l);
    let deux;
    if (voit && ch) { const [a, b] = noms(ch.ids); deux = [`But ${a} and ${b} aren’t speaking anymore, and it shows on the bench.`, `But things are cold between ${a} and ${b}. Everyone feels it.`][Math.floor(alea(cle + 'c') * 2)]; }
    else if (voit && x.tristes.length >= 3) deux = `But I’ve got ${x.tristes.length} who look down, starting with ${[...x.tristes].sort((a, b) => V().moral(a) - V().moral(b))[0].l}.`;
    else if (e.boude > S.d) deux = 'But it’s still my room, let me remind you.';
    else if (k.patience <= 2) deux = lu === 'lancee' || lu === 'correct' ? 'Don’t spoil them too much, they’ll sit back on it.' : 'Me, I’d shake them up. The kids especially.';
    else if (k.patience >= 4) deux = lu === 'lancee' ? 'A kind word from you, they’d remember it.' : 'Go easy, especially with the kids.';
    else deux = lu === 'effort' ? 'If you go in, be clear.' : 'If you go in, don’t throw gas on the fire.';
    return { nom: k.nom, titre: /^Elle/.test(k.mot) ? 'your coach' : 'your coach', texte: `${un} ${deux}`, voit };
  }

  /* ---------- Le message ----------
     Un message juste (1) fait ce qu'il promet à chacun selon son caractère ; à côté de la plaque (-1), il blesse. */
  const JUSTE = {
    fleurs: { lancee: 1, chanceux: .5, malchance: .55, correct: .35, effort: -.6, crise: -.7 },
    fouet: { effort: 1, chanceux: .6, crise: .35, correct: -.35, malchance: -.8, lancee: -1 },
    linge: { crise: .5, effort: .35, malchance: -.1, correct: -.35, chanceux: -.4, lancee: -.8 },
    calme: { malchance: 1, crise: .55, correct: .5, chanceux: .35, lancee: .35, effort: -.25 },
    poste: { crise: 1, effort: .55, malchance: .35, correct: -.6, chanceux: -.6, lancee: -.8 },
    sept: {}, depart: {}, merci: {}, arrivee: {}, page: {}, retour: {}, limite: {}
  };
  const TOUCHE = {
    fleurs: { competiteur: 3, sensible: 8, veteran: 4, jeune: 7, egal: 5 },
    fouet: { competiteur: 9, sensible: -8, veteran: 6, jeune: 2, egal: 6 },
    linge: { competiteur: 6, sensible: 3, veteran: 7, jeune: 4, egal: 5 },
    calme: { competiteur: 2, sensible: 6, veteran: 3, jeune: 5, egal: 3 },
    poste: { competiteur: 9, sensible: 6, veteran: 6, jeune: 7, egal: 6 },
    sept: { competiteur: 10, sensible: -3, veteran: 7, jeune: 3, egal: 5 }, depart: { competiteur: 2, sensible: 5, veteran: 4, jeune: 3, egal: 3 },
    merci: { competiteur: -4, sensible: 6, veteran: 5, jeune: 3, egal: 2 }, arrivee: { competiteur: 7, sensible: 2, veteran: 4, jeune: 5, egal: 4 }, page: { competiteur: 6, sensible: -8, veteran: 6, jeune: -3, egal: 3 }, retour: { competiteur: 2, sensible: 5, veteran: 4, jeune: 4, egal: 3 }, limite: { competiteur: 2, sensible: 8, veteran: 6, jeune: 6, egal: 4 }
  };
  const HEURTE = { arrivee: { competiteur: 6, sensible: 4, veteran: 6, jeune: 3, egal: 4 }, fleurs: { competiteur: 6, sensible: 2, veteran: 6, jeune: 2, egal: 4 }, fouet: { competiteur: 4, sensible: 9, veteran: 7, jeune: 8, egal: 5 }, linge: { competiteur: 5, sensible: 8, veteran: 4, jeune: 6, egal: 4 }, calme: { competiteur: 5, sensible: 1, veteran: 3, jeune: 1, egal: 2 }, poste: { competiteur: 4, sensible: 6, veteran: 6, jeune: 5, egal: 4 } };
  const DITS = {
    haut: {
      competiteur: ['Banged his stick on the floor. He’s ready.', 'Stood up before you even finished.', 'Looked you in the eye and nodded.', 'Was the first one on the ice the next day.'],
      sensible: ['Kept his head high on the way out.', 'Thanked you quietly, near the door.', 'Needed to hear it, you could tell.', 'Smiled for the first time all week.'],
      veteran: ['Spoke up after you. The others listened.', 'Shook your hand without a word.', 'Said out loud what the others were thinking.', 'Made the rounds of the younger guys after you left.'],
      jeune: ['Had his eyes wide open the whole time.', 'Stayed an extra hour on the ice.', 'Called his parents to tell them about it.', 'Has been skating faster since yesterday.'],
      egal: ['Said: “Let’s get to it.”', 'Nodded, simply.', 'Got the group going again with a joke.', 'Got on board without making waves.']
    },
    bas: {
      competiteur: ['Stared at the ceiling for the whole speech.', 'Muttered: “We already know that.”', 'Threw his gloves into his stall.', 'Thinks you’re talking to the wrong guys.'],
      sensible: ['Didn’t say a word, and was the first to leave.', 'Took it personally. He barely ate.', 'Was staring at his skates when you left.', 'Clammed up.'],
      veteran: ['Has seen it all before, and wasn’t impressed.', 'Sighed loud enough for you to hear.', 'Said to a teammate: “What’s that got to do with anything?”', 'Kept his arms crossed from start to finish.'],
      jeune: ['Didn’t dare look up anymore.', 'Is wondering if he still belongs here.', 'Missed three passes in practice the next day.', 'Asked a veteran if he should be worried.'],
      egal: ['Shrugged.', 'Was waiting for it to end.', 'Didn’t see where you were going with it.', 'Went back to his coffee.']
    }
  };
  const SCENES = {
    fleurs: [['You call each of them by name, with a good play to point out. By the end, they’re clapping and yelling.', 'You tell them you’re proud of them. The smile goes around the room.'], ['You toss them a few compliments. Polite, appreciated, quickly forgotten.', 'The guys listen, happy, then go back to what they were doing.'], ['You congratulate them. Silence. They watched the games too.', 'Your compliments fall flat. Nobody believes they earned them.']],
    fouet: [['You don’t yell for long, but you’re dead on. Nobody argues.', 'You put your finger right on it. As you leave, you hear the sticks banging.'], ['You raise your voice. Part of the room buys in, the rest look at their skates.', 'The message gets through, but not to everyone.'], ['You raise your voice, and you watch the faces close one by one.', 'Your anger fills the room. As you leave, they’re still wondering what they did wrong.']],
    linge: [['You close the door. Twenty minutes later, it’s all out, and the air is lighter.', 'It got heated, but everyone spoke. You can tell things are better.'], ['A few get things off their chests, the others wait for it to pass.', 'Things were said. Not all of them.'], ['You open the door to complaints, and more come out than expected.', 'There wasn’t much to air out. Now there is.']],
    calme: [['You tell them to keep it up. Shoulders drop a notch.', 'You speak softly. The room breathes easier.'], ['You reassure them. It doesn’t change the season, but it doesn’t hurt.', 'A few calm words, a pat on the shoulder, and you’re out.'], ['You tell them everything’s fine. The most demanding ones look at each other.', 'You calm down a group that needed waking up.']],
    poste: [['“If this doesn’t turn around, I’m the one who goes.” You could’ve heard a pin drop. Then your captain stands up.', 'You put your neck on the line. Nobody expected it, and it moves them.'], ['You put your neck on the line. Some are moved, others uneasy.', 'The gesture makes an impression. Now to see it on the ice.'], ['You talk about your job, and they wonder what you’re hiding from them.', 'You make a drama out of something that wasn’t one. Unease sets in.']],
    sept: [['“One game. That’s it.” You leave without another word. You can hear the sticks banging all the way down the hall.', 'You talk to them about those who would’ve given anything to be in their place. Nobody moves.'], ['You talk about Game 7. Some have fire in their eyes, others have sweaty palms.', 'They already knew what it was worth. You said it anyway.'], ['The pressure goes up a notch. Maybe one too many.', 'You talk about Game 7, and the silence is heavy.']],
    depart: [['You explain everything, straight up. It doesn’t bring anyone back, but they appreciate the honesty.', 'You answer every question. Even the angriest ones shake your hand.'], ['You give your reasons. Some understand them, others listen.', 'They nod. Someone is still missing from the room.'], ['Your reasons don’t land. His empty stall speaks louder than you do.', 'You explain, they take it. Nobody looks at you.']],
    merci: [['You speak of him the way he deserves. A few stare at the floor, then everyone applauds.', 'You tell a story or two about him. Some laughs, a few sniffles, and the air feels lighter.'], ['Your kind words are sincere. Someone is still missing from the room.', 'They appreciate the gesture. Some would have liked to know what comes next.'], ['Your praise comes a little late. They listen out of politeness.', 'You thank him in front of a silent room. “Then why trade him?” says a voice from the back.']],
    arrivee: [['You tell them what the new guy will bring. Heads come up, and they’re already making room for him.', 'You talk about winning, not about the trade. The guys can’t wait to see him on the ice.'], ['You talk up the new guy. Part of the room buys in, the rest will wait and see.', 'They shake his hand. The ice will tell the rest.'], ['You talk up the new guy, but nobody really believes it.', 'Your compliments make everyone uncomfortable, starting with the new guy.']],
    page: [['“We have a game to win.” Sticks bang, and the page is turned.', 'You look ahead, with no excuses. The message is clear.'], ['You move quickly to the next game. Some follow, others are still in shock.', 'The page is turned. Not for everyone.'], ['You move on to the next game, and nobody follows you.', 'You don’t say one more word about him than you have to. People notice.']],
    retour: [['The room rises to applaud him. His eyes well up.', 'You hand him his jersey in front of everyone. There’s yelling, laughing, and it feels good.'], ['A few pats on the back, a word from you, and everyone goes back to work.', 'You mark his return. A nice little moment.'], ['You mark his return, but their minds are elsewhere.', 'The moment falls flat. They have other worries.']],
    limite: [['“Nobody is leaving.” The shoulders all drop at once. They believe you.', 'You give your word. A few phones finally go dark.'], ['You give your word. They’ll wait and see.', 'They listen to you. Some keep a suitcase within reach.'], ['You give your word. Someone coughs. They’ve heard that one before.', 'You promise, but nobody looks reassured.']]
  };
  // Ce qu'on en voit sur la glace, au match suivant seulement
  const GLACE = {
    fouet: [{ hit: 1.4, pen: 1.35, pr: 1.03 }, { hit: 1.2, pen: 1.5, pr: .98 }], fleurs: [{ pq: 1.03 }, { pr: .98 }], linge: [{ pr: 1.02, cq: .98 }, { pr: .97 }],
    calme: [{ pen: .7, cr: .98 }, { pr: .98 }], poste: [{ pr: 1.04, hit: 1.15 }, { pr: .97 }], sept: [{ pr: 1.03, hit: 1.25, pen: 1.1 }, { pr: .98 }], depart: [{}, {}], merci: [{}, {}], arrivee: [{ pr: 1.02 }, {}], page: [{ hit: 1.15 }, {}], retour: [{ pq: 1.02 }, {}], limite: [{ pr: 1.01 }, {}]
  };
  // Miser sur le nouveau : la chambre y croit s'il vaut celui qui est parti
  const miser = (S, t) => { const x = Eng.ovr(S.P[t.r]) - Eng.ovr(S.P[t.i]); return x >= -1 ? .9 : x >= -5 ? .35 : -.4; };
  const frappes = S => Object.fromEntries(club(S).filter(p => p.p !== 'G').map(p => [p.i, (p.s?.[10] || 0) + (p.q?.[10] || 0)]));
  function parler(S, genre, geste = 'rien') {
    const mo = moment(S), special = !!mo && (mo.genre === genre || !!mo.choix?.some(c => c[0] === genre));
    if (!special && !MESSAGES.some(m => m[0] === genre)) return { ok: false, raison: 'Unknown message.' };
    if (!special && !regulier(S)) return { ok: false, raison: attente(S) ? `You were there recently. Wait ${attente(S)} more day${attente(S) !== 1 ? 's' : ''}.` : 'This isn’t the time.' };
    if (special) geste = 'rien'; else if (!gestes(S).some(g => g[0] === geste)) return { ok: false, raison: 'That gesture isn’t possible right now.' };
    const x = portrait(S), groupes = clans(S), veut = special ? null : demande(S), e = ouvrir(S), avant = x.moral, k = K().coach(S), mot = K().notes(k).mot, cap = S.P[S.capitaine], meneur = cap && !cap.inj ? V().leadership(cap) : 40, change = [], nom = p => p.l;
    let q = special ? (e.voix <= -1.5 && genre === 'limite' ? -.4 : genre === 'arrivee' ? miser(S, e.trans) : .9) : JUSTE[genre][x.jeu];
    if (genre === 'linge') q = Math.max(q, x.chicanes.length ? 1 : x.tristes.length >= 3 ? .8 : -1);
    if (genre === 'calme' && x.chicanes.length) q = Math.min(q, .4);
    // Ce qui porte ta voix : l'entraîneur, le capitaine, ta parole passée et la rareté de tes visites
    const boude = e.boude > S.d, porte = borne((1 + (mot - 13) * .03 + (meneur - 60) * .006 + (e.voix || 0) * .07 + (veut ? (veut.veut === 'viens' ? .12 : -.18) : 0)) * (special ? 1 : .88 ** e.n) * (boude ? .8 : 1), .45, 1.45);
    const ici = i => groupes.find(g => g.ids.includes(i)), jeune = p => p.age <= 23;
    // Le geste change ce que chacun retient
    const plus = (p, c) => geste === 'souper' ? (genre === 'fouet' ? 0 : 2.5) : geste === 'conge' ? (genre === 'fouet' ? -1 : 1.5) : geste === 'punitif' ? (genre === 'fouet' && q > .5 ? 1 : -2.5) - (c === 'sensible' || jeune(p) ? 1.5 : 0) : geste === 'promesse' ? 2.5 : 0;
    const lignes = club(S).map(p => {
      const c = V().caractere(p), t = TOUCHE[genre][c], g = ici(p.i);
      let d = q >= 0 ? (t < 0 ? t * (1.05 - .7 * q) : t * q * porte) : q * (HEURTE[genre]?.[c] || 4) * (2 - porte);
      d += (e.att?.[g?.k] || 0) * .8 + plus(p, c);
      if (g?.k === 'amis') d += genre === 'depart' ? 6 : genre === 'merci' ? 5 : genre === 'arrivee' ? -5 : genre === 'page' ? -6 : genre === 'linge' || genre === 'calme' ? 0 : -2.5;
      if (genre === 'retour' && p.i === mo.i) d += 7;
      if (genre === 'arrivee' && p.i === e.trans.r) d += 5;
      d = Math.round(borne(d + N(1.6), -12, 12));
      return { i: p.i, c, d };
    });
    // Une chicane mise sur la table se règle, ou s'envenime
    const ch = genre === 'linge' ? x.chicanes[0] : null;
    if (ch) {
      const [a, b] = ch.ids.map(i => S.P[i]), regle = R() < borne(.4 + (porte - .8) * .7 + (60 - ch.h) * .004 + (geste === 'souper' ? .12 : 0), .2, .9), r = S.liens[ch.k];
      r.h = regle ? 8 : Math.min(100, r.h + 15);
      for (const l of lignes) if (ch.ids.includes(l.i)) { l.d = Math.round(borne(regle ? Math.max(l.d, 4) + 3 : Math.min(l.d, -1) - 4, -12, 12)); l.dit = regle ? (l.i === a.i ? `Stood up and held out his hand to ${nom(b)}.` : 'Got it all off his chest. He looked relieved.') : (l.i === a.i ? `Wouldn’t look at ${nom(b)}.` : 'Left and slammed the door.'); }
      change.push([`${nom(a)} and ${nom(b)}`, regle ? 'Their rivalry is settled. They can play together again.' : 'Their rivalry has festered. Better to keep them apart.']);
    }
    // Changer de capitaine devant tout le monde
    if (geste === 'capitaine') {
      const neuf = releve(S), ecart = V().leadership(neuf) - V().leadership(cap);
      for (const l of lignes) { if (l.i === cap.i) { l.d = -9; l.dit = 'Took the C off himself and left it on the table.'; } else if (l.i === neuf.i) { l.d = Math.max(l.d, 5); l.dit = 'Took the C without a word. He knows what it means.'; } else l.d += ecart >= 6 ? 2 : -2; }
      const m = [cap.moral, neuf.moral]; V().nommer(S, 0, neuf.i); [cap.moral, neuf.moral] = m;
      change.push([`${nom(neuf)} wears the C`, ecart >= 6 ? 'The group already saw him as its real leader.' : `The room doesn’t quite get what ${nom(cap)} did wrong.`]);
    }
    for (const l of lignes) { const p = S.P[l.i], m = V().moral(p); p.moral = borne(m + l.d); l.d = Math.round(p.moral - m); if (V().moral(p) >= 55) p.demande = false; }
    const apres = groupe(S), moy = lignes.reduce((s, l) => s + l.d, 0) / lignes.length;
    // Chaque clan garde son impression de toi
    const camps = groupes.map(g => { const d = lignes.filter(l => g.ids.includes(l.i)).reduce((s, l) => s + l.d, 0) / g.ids.length; (e.att ||= {})[g.k] = borne((e.att[g.k] || 0) * .5 + d / 6, -2, 2); return { k: g.k, d: Math.round(d) }; });
    const suite = clans(S); for (const c of camps) { const g = suite.find(z => z.k === c.k) || groupes.find(z => z.k === c.k); Object.assign(c, { nom: g.nom, mot: g.mot, ton: g.ton }); }
    if (geste !== 'capitaine' && cap && !cap.inj && q > 0) { if (meneur >= 70 && (lignes.find(l => l.i === cap.i)?.d ?? 0) > 0) change.push(['Your captain', `${nom(cap)} backed up your message. Without him, it wouldn’t have landed as well.`]); else if (meneur < 52) change.push(['Your captain', `${nom(cap)} didn’t carry your message. It lost some of its force.`]); }
    if (veut?.veut === 'reste') { cap.moral = borne(V().moral(cap) - 7); change.push([nom(cap), 'He’d asked you to leave him the room. He took it as a lack of trust.']); }
    if (veut) delete e.cap;
    // Le prix du geste
    const equipe = club(S).filter(p => !p.inj), jambes = d => equipe.forEach(p => { p.c = borne(p.c + d); });
    if (geste === 'souper') { S.confiance = borne((S.confiance ?? 60) - 2); e.souper = S.d; change.push(['Team dinner', 'They got home late and in good spirits. The owner got the bill.']); }
    if (geste === 'conge') { jambes(6); for (const u of Object.keys(S.chim || {})) S.chim[u] = Math.max(0, S.chim[u] - 1); change.push(['Day off', 'The legs are coming back. The lines missed a practice, though.']); }
    if (geste === 'punitif') { jambes(-8); change.push(['Bag skate', 'Sprint after sprint, no pucks. They’ll feel it next game.']); }
    if (geste === 'promesse') { e.promis = { d: S.d }; change.push(['Your word', `You promised changes. You have ${((n,m)=>n+" "+(+n===1?m:m+"s"))(PAROLE,'day')} left to make a trade.`]); }
    if (genre === 'limite') { e.serment = { d: S.d }; change.push(['Your word', 'Nobody leaves before the deadline. If you keep it, your voice will carry more weight.']); }
    // L'orgueil de l'entraîneur : à peine sorti, tu reviens encore
    const tot = !special && e.n && S.d - e.d < RAPPEL, fache = tot && R() < (k.patience <= 2 ? .75 : k.patience >= 4 ? .3 : .5);
    if (fache) change.push([k.nom, `${/^Elle/.test(k.mot) ? 'She' : 'He'} thinks you’re stepping on the coaching staff’s toes. The coach’s own message will carry less weight for two weeks.`]);
    if (genre === 'poste') { S.confiance = borne((S.confiance ?? 60) - 6); e.pari = { reste: 5, v: 0 }; change.push(['The owner', 'He heard your promise and his confidence is dropping. Win three of your next five games and he’ll give it back, with interest.']); }
    // Quatre réactions : les plus fortes, et toujours au moins une voix discordante s'il y en a une
    const tri = [...lignes].filter(l => l.d).sort((a, b) => (!!b.dit - !!a.dit) || Math.abs(b.d) - Math.abs(a.d) || Eng.ovr(S.P[b.i]) - Eng.ovr(S.P[a.i])), sens = moy >= 0 ? 1 : -1, contre = tri.find(l => l.d * sens < 0 && Math.abs(l.d) >= 2 && !l.dit);
    const vus = tri.filter(l => l !== contre).slice(0, contre ? 3 : 4).concat(contre || []), pris = new Set();
    const reactions = vus.map(l => { const t = DITS[l.d > 0 ? 'haut' : 'bas'][l.c], libres = t.filter(s => !pris.has(s)), dit = l.dit || libres[Math.floor(R() * libres.length)] || t[0]; pris.add(dit); return { i: l.i, d: l.d, dit }; });
    const niveau = moy >= 2.2 ? 0 : moy >= -.5 ? 1 : 2, scene = SCENES[genre][niveau][Math.floor(R() * 2)];
    parole(e, q >= .8 ? .4 : q < 0 ? -.4 : 0);
    if (special) (e.vus ||= []).push(mo.cle); else { e.n++; e.d = S.d; e.dit = genre; }
    if (fache) e.boude = S.d + 14;
    // L'effet s'use ; ce qui restait de la visite d'avant s'ajoute
    const vieux = e.reste > 0 ? e.eff || {} : {}; e.reste = 5; e.eff = Object.fromEntries(lignes.filter(l => l.d || vieux[l.i]).map(l => [l.i, l.d + (vieux[l.i] || 0) * .5]));
    e.glace = { ...GLACE[genre][q > 0 && niveau < 2 ? 0 : 1] }; if (geste === 'punitif') e.glace.pr = (e.glace.pr || 1) * .97;
    e.avantG = { genre, coups: frappes(S) };
    if (niveau !== 1 && R() < .35) Presse().note(S, niveau ? 'The GM went down to the locker room, and the mood was heavy on the way out.' : 'The GM went down to the locker room. The players came out fired up.');
    return { ok: true, genre, geste, scene, avant, apres, reactions, change, camps, moyen: moy, juste: q };
  }

  /* ---------- Un échange : la chambre se souvient de ce que tu as dit ---------- */
  function echange(S, donnes, recus) {
    for (const p of [...donnes, ...recus]) if (p?.a) p.troc = 1;
    if (S.ph !== 'season') return;
    const e = ouvrir(S), partis = donnes.filter(p => p && p.t !== undefined && p.a), tous = d => club(S).forEach(p => { if (!partis.includes(p)) p.moral = borne(V().moral(p) + d); });
    for (const p of partis) {
      const amis = Eng.liens(S, p.i).filter(l => l.duo && !l.riv && (S.P[l.j]?.t === S.me)).map(l => l.j).filter(i => !partis.some(z => z.i === i));
      (e.partis ||= []).push({ i: p.i, d: S.d, amis }); if (e.partis.length > 6) e.partis.shift();
    }
    const gros = [...partis].sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0];
    if (gros && (Eng.ovr(gros) >= 76 || gros.i === S.capitaine || e.partis.at(-1).amis.length >= 2)) {
      const neuf = recus.filter(p => p?.a).sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0];
      e.trans = { i: gros.i, d: S.d, ...(neuf ? { r: neuf.i } : {}) };
    }
    if (e.promis && recus.length) { delete e.promis; parole(e, 1); tous(2); Presse().note(S, 'The GM had promised his players changes. He kept his word.'); }
    if (e.serment && partis.length) { delete e.serment; parole(e, -2.2); tous(-6); Presse().note(S, `The GM had sworn nobody would leave. ${gros.f} ${gros.l} is packing his bags, and the room is angry.`); }
    // Tu venais de les féliciter : se débarrasser d'un gars aimé fait mal
    else if (gros && e.n && e.dit === 'fleurs' && S.d - e.d <= 10 && (e.trans?.d === S.d)) { parole(e, -.8); tous(-2); Presse().note(S, `Congratulated a few days ago, the players watch ${gros.f} ${gros.l} leave. It isn’t going over well.`); }
  }

  /* ---------- Après chaque match : l'effet s'use, le pari et les promesses se règlent ---------- */
  function apres(S, gagne, b) {
    const e = ouvrir(S), tous = d => club(S).forEach(p => { p.moral = borne(V().moral(p) + d); });
    if (e.reste > 0) {
      for (const [i, d] of Object.entries(e.eff || {})) { const p = S.P[i]; if (p && p.t === S.me) p.moral = borne(V().moral(p) - d * .13); }
      if (!--e.reste) delete e.eff;
    }
    if (e.pari) {
      e.pari.reste--; if (gagne) e.pari.v++;
      const gagnee = e.pari.v >= 3, perdue = e.pari.reste + e.pari.v < 3;
      if (gagnee || perdue) {
        S.confiance = borne((S.confiance ?? 60) + (gagnee ? 12 : -6)); parole(e, gagnee ? 1 : -.8); delete e.pari;
        Presse().note(S, gagnee ? 'The GM had put his job on the line in front of his players. They answered, and the owner noticed.' : 'The GM had put his job on the line in front of his players. The wins didn’t follow, and the owner is losing patience.');
      }
    }
    if (e.promis && (S.d - e.promis.d > PAROLE || S.ph !== 'season' || !Tr().ouvert(S))) { delete e.promis; parole(e, -1.3); tous(-3); Presse().note(S, 'The GM had promised his players changes. Nothing moved, and the room noticed.'); }
    if (e.serment && (S.ph !== 'season' || !Tr().ouvert(S))) { delete e.serment; parole(e, 1.2); tous(2); Presse().note(S, 'The deadline has passed and nobody left. The GM kept his word to his players.'); }
    // Le match d'après : ce que la visite a changé sur la glace
    if (e.glace) {
      if (b && e.avantG) {
        const k = b.h === S.me ? 0 : 1, la = frappes(S), coups = Object.entries(e.avantG.coups).reduce((s, [i, n]) => s + Math.max(0, (la[i] ?? n) - n), 0), pun = (b.pn || []).filter(z => z[0] === k).length, tirs = (b.sog?.[k] || []).reduce((s, z) => s + z, 0);
        e.bilan = { d: S.d, genre: e.avantG.genre, gagne, coups, pun, tirs };
      }
      delete e.glace; delete e.avantG;
    }
    // Un blessé important revient au jeu
    const l = club(S), meilleurs = [...l].sort((a, z) => Eng.ovr(z) - Eng.ovr(a)).slice(0, 6);
    e.absents ||= {};
    for (const p of meilleurs) if (p.inj) e.absents[p.i] ??= S.d;
    for (const i of Object.keys(e.absents)) { const p = S.P[i]; if (p.t !== S.me) delete e.absents[i]; else if (!p.inj) { if (S.d < e.absents[i] || S.d - e.absents[i] >= 21) e.retour = { i: +i, d: S.d }; delete e.absents[i]; } }
    // Quand ça va mal, les langues se délient : deux coéquipiers peuvent se prendre aux cheveux
    const x = portrait(S);
    if (!x.gagne && x.suite >= 3 && !x.chicanes.length && R() < .08) {
      const t = l.filter(p => !p.inj && p.p !== 'G').map(p => [V().moral(p) + N(8), p]).sort((a, z) => a[0] - z[0]).map(z => z[1]), a = t[0], c = t.find(p => p !== a && !((S.liens?.[a.i < p.i ? `${a.i}-${p.i}` : `${p.i}-${a.i}`]?.f || 0) >= 40));
      if (a && c) { Eng.brouiller(S, a.i, c.i, 65 + Math.floor(R() * 20), 'chambre'); if (!(typeof Vie !== 'undefined' ? Vie : require('./vie.js')).accrochage(S, a, c, x.suite)) Presse().note(S, `A dust-up at practice between ${a.f} ${a.l} and ${c.f} ${c.l}. The losses are weighing on the room.`); }
    }
    leCapitaine(S, e, x, tous);
    (e.hist ||= []).push([S.d, groupe(S)]); if (e.hist.length > 9) e.hist.shift();
  }
  // Le capitaine te demande de descendre, ou de le laisser faire. L'ignorer a un prix ; lui faire confiance peut payer.
  function leCapitaine(S, e, x, tous) {
    const c = S.P[S.capitaine];
    if (e.cap) {
      if (e.cap.i !== S.capitaine || !c || c.t !== S.me) { delete e.cap; return; }
      if (S.d - e.cap.d <= 8) return;
      if (e.cap.veut === 'viens') { c.moral = borne(V().moral(c) - 5); tous(-1.5); parole(e, -.5); Presse().note(S, `${c.f} ${c.l} had asked the GM to come down to the room. He’s still waiting.`); }
      else { const fort = V().leadership(c) >= 68; tous(fort ? 2.5 : -1); if (fort) c.moral = borne(V().moral(c) + 3); Presse().note(S, fort ? `${c.f} ${c.l} took charge of the room. The group is better for it.` : `${c.f} ${c.l} wanted to settle it without the GM. Nothing really changed.`); }
      delete e.cap; return;
    }
    if (!c || c.inj || c.t !== S.me || S.evt || !regulier(S) || V().leadership(c) < 50 || (e.dernCap !== undefined && S.d - e.dernCap < 28) || x.gagne) return;
    const mal = x.jeu === 'crise' || x.jeu === 'effort' || x.jeu === 'malchance' || x.chicanes.length;
    if (!mal || R() > .35) return;
    e.cap = { i: c.i, d: S.d, veut: x.jeu !== 'crise' && V().leadership(c) >= 62 && R() < .4 ? 'reste' : 'viens' }; e.dernCap = S.d;
  }
  // Ce que la visite a donné au match suivant, en une phrase vraie
  function lendemain(S) {
    const r = etat(S).bilan; if (!r || S.d - r.d > 7) return null;
    return `Next game: ${r.gagne ? 'win' : 'loss'}, ${r.coups} hit${r.coups !== 1 ? 's' : ''}, ${((n,m)=>n+" "+(+n===1?m:m+"s"))(r.tirs,'shot')}, ${r.pun} penalt${(r.pun !== 1 ? 's' : '')?'ies':'y'}.`;
  }
  const facher = (S, j) => { const e = ouvrir(S); e.boude = Math.max(e.boude || 0, S.d + j); };
  const boude = S => S.chambre?.yr === S.yr && S.chambre.boude > S.d;

  return { facher, MESSAGES, PAUSE, voix, clans, moment, gestes, demande, regulier, echange, lendemain, portrait, possible, attente, alerte, climat, conseil, parler, apres, boude, LECTURES, DITS, SCENES };
})();
if (typeof module !== 'undefined') module.exports = Chambre;
