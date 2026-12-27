/* Fabriqué par outils/anglais.js à partir de src/reaction.js : ne pas modifier ici. */
/* La réaction des partisans et des médias après un échange. Tout part des faits : qui part, qui
   arrive, l'âge, le salaire, la place au classement. Aucun accès à la page ni au réseau. */
const Reaction = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const Room = () => typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js');
  const Cont = () => typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
  const Dr = () => typeof Repechage !== 'undefined' ? Repechage : require('./draft.js');
  const R = Math.random, borne = (x, a, b) => Math.max(a, Math.min(b, x)), pick = a => a[Math.floor(R() * a.length)];
  const nom = p => `${p.f} ${p.l}`;

  const PSEUDOS = ['PenaltyBoxBench', 'The_Ice_Machine', 'ToqueInTheCorner', 'Section_312', 'UncleHockey', 'OffThePostAndIn', 'Ginger_PP', 'BlueLine77', 'FanSince92', 'ArmchairGM', 'Puck_Drop', 'VintageBucket', 'GameNight', 'Stats_and_Fries', 'TheBigSamantha', 'LilGuy_Defense', 'Empty_Net', 'LoosePuck', 'Hot_Dog_Row_K', 'JerseyTooSmall', 'Good_Gamble_88', 'Grandma_Lise', 'Radio_In_The_Car', 'DullSkates', 'The_Third_Line', 'ColdNachos', 'Alley_Coach', 'Doug_By_The_Lake', 'BrokenStick', 'Quick_Mitt', 'TooManyMen', 'Overtime_Josie', 'The_Real_Sixth', 'Black_Ice', 'Dad_Of_Three', 'Whiteboard', 'GMsNeighbor', 'Clo_On_A_Breakaway'];
  const MEDIAS_EN = [['Claire Bennett', 'The Continental Sports'], ['Marcus Doyle', 'Blue Line Radio'], ['Hannah Cole', 'The Hockey Tribune'], ['Sam Okafor', 'The Ice Network'], ['Jenna Price', 'The Faceoff Podcast'], ['Derek Sullivan', 'The Northern Daily']];
  const MEDIAS = [['Julie Fontaine', 'The Continental Sports'], ['Martin Lacroix', 'Blue Line'], ['Isabelle Côté', 'The Hockey Tribune'], ['Sam Okafor', 'The Ice Network'], ['Véronique Duval', 'Faceoff'], ['Pierre-Luc Simard', 'The Northern Daily']];

  /* Chaque fait a ses phrases : [ton, texte]. ton 1 : content ; -1 : fâché. {p} : parti, {a} : arrivé, {v} : l'autre ville. */
  const FANS = {
    capitaine: [[-1, 'We’re trading the captain?! I’m putting my jersey away.'], [-1, '{p} wore the C. Who’s going to speak up in that room now?'], [1, 'A C on the jersey doesn’t score goals. Good decision.'], [-1, 'You can replace the C. {p}, no.'], [-1, 'I hope {p} at least found out before we did.'], [-1, 'You don’t trade a captain on a weeknight.'], [1, 'A new voice in the room, maybe that’s what we needed.'], [1, 'Thank you, captain. Next man up.']],
    favori: [[-1, 'My daughter has a {p} poster over her bed. Thanks for the evening.'], [-1, '{p} was the only reason to watch on Tuesday nights.'], [-1, 'We just traded the heart of the team.'], [1, 'I liked {p}, but something had to give. No hard feelings.'], [-1, 'My dog is named {p}. What am I supposed to do now?'], [-1, 'Who’s left to cheer for now?'], [-1, 'Three {p} jerseys in this house. Three.'], [1, 'Sentiment is for banners. Good trade.'], [1, '{p} deserves an ovation when he comes back, and we deserve a full team.']],
    vedette: [[1, '{a} IS OURS. Calling in sick tomorrow.'], [1, 'Finally a GM who goes out and gets a real star.'], [1, 'I just bought two tickets. {a}, ladies and gentlemen.'], [-1, '{a} is good, but at what price? I’ll wait and see.'], [-1, 'Big name, big bill. Who’s leaving this summer?'], [-1, '{a} can’t skate by himself. There are still holes elsewhere.'], [-1, 'We’re buying the poster before fixing the defense.'], [-1, 'Nice catch, but my wallet’s nervous about season tickets.'], [-1, '{a} comes in and a kid loses his spot. Not convinced.'], [1, 'My dad cried, and he never cries. Welcome {a}!'], [1, '{a} on our top line, I can’t sleep.'], [1, 'We finally have THE guy other teams watch.'], [1, 'Erase your predictions, we’ve got {a}.'], [-1, 'A star is nice. A team is better.'], [-1, 'We make the front page today, we pay tomorrow.']],
    perte: [[-1, 'Giving up {p} for that? Who approved this?'], [-1, '{v} must still be laughing. We got fleeced.'], [-1, 'I want to see that trade again. There must be a page missing.'], [1, 'Everyone’s losing it, but {p} had peaked.'], [-1, 'I negotiate better than that playing poker with my uncle.'], [-1, '{v} hung up fast, before we could change our minds.'], [-1, 'I showed the trade to my eight-year-old. He said no.'], [-1, '{p} was worth double. At least.'], [1, 'Give the plan a chance, it’s a long season.'], [1, 'Unpopular, but I see where the GM is going.']],
    jeune: [[1, '{a}, remember that name. In three years you’ll thank me.'], [1, 'Fresh blood! We needed it.'], [-1, 'Another project. I want to win now.'], [1, '{a} has hands, watch his shifts before you whine.'], [1, 'A hungry kid can wake up a locker room.'], [1, 'I saw {a} in junior. You’re going to like this.'], [-1, 'Who are we developing for, exactly? Other teams?'], [-1, 'Nice potential. Potential doesn’t play on the power play.']],
    phenomene: [[1, '{a} is already good and he isn’t even done growing. Robbery!'], [1, 'We just filled a spot for ten years.'], [1, 'At his age, {a} already plays like a grown man. Where do I sign?'], [-1, 'A kid is a promise. {p} was a sure thing.'], [1, '{a} is my nephew’s age and he plays like a veteran.'], [1, 'How could {v} let {a} go? Thanks anyway!'], [1, 'The face of the team for the next ten years, that’s him.'], [-1, 'That’s a lot of pressure on a kid’s shoulders.'], [-1, 'I hope we don’t burn him out in two seasons.']],
    vieux: [[-1, '{a} is as old as my couch. And about as fast.'], [-1, 'We’re not getting younger. We’re collecting.'], [1, 'You can’t buy {a}’s experience. Well, now you can.'], [-1, '{a} must have played against my gym teacher.'], [-1, 'We were looking for legs, we found memories.'], [-1, 'Two games in two nights, how does he do it?'], [1, 'In the playoffs, a guy like {a} calms a bench down.'], [1, 'The kids will learn more from {a} than from ten videos.']],
    contrat: [[1, 'Getting rid of {p}’s contract is pure magic.'], [1, 'Cap space! I’m shedding a tear.'], [-1, 'We paid to make him go away. Who signed that contract?'], [1, '{p}’s contract, gone! The team accountant must be dancing.'], [1, 'We can finally breathe under the cap. Now use it well.'], [-1, 'We’re erasing a mistake, not winning anything.'], [-1, 'How much did we have to add to get rid of him?']],
    cher: [[-1, '{a}’s salary, seriously? The cap just screamed.'], [-1, 'We inherited someone else’s problem.'], [-1, 'At that salary, {a} had better drive the ice resurfacer too.'], [-1, 'Did anyone look at the contract before signing the papers?'], [-1, 'Let’s talk again when it’s time to extend our kids.'], [1, 'Expensive, yes. But {a} fills a real need.'], [1, 'It’s not my money. Welcome {a}!']],
    choix: [[1, 'Picks! A rebuild, where do I sign?'], [-1, 'Draft picks don’t score goals in March.'], [1, 'Patience. That’s how you build.'], [1, 'More lottery tickets, better odds. Simple.'], [1, 'Our scout must be smiling.'], [-1, 'I bought tickets to watch people play, not picks.'], [-1, 'A pick is a player you wait five years for.']],
    rival: [[-1, 'We’re helping {v}?! In OUR division?'], [-1, 'He’s going to score a hat trick on us in April, it’s written.'], [-1, 'We’ll see him four times a year. Good luck.'], [-1, 'Helping a division rival, now that’s an idea.'], [-1, '{v} just pulled ahead, courtesy of us.'], [-1, 'Rivals don’t give each other gifts. Except tonight, apparently.'], [-1, 'I don’t want to see him in their jersey.'], [-1, 'My coworker cheers for {v}. I’m taking tomorrow off.'], [-1, 'He knows our plays by heart and we send him to {v}. Brilliant.'], [1, 'Rival or not, a good trade is a good trade.'], [1, 'We’ll beat them with or without him.']],
    demandait: [[1, '{p} wanted out. Let him go.'], [1, 'The room will breathe.'], [1, 'A guy who doesn’t want to be there, it spreads. Well done.'], [1, 'Safe travels, {p}. The door was wide open.'], [-1, 'He wanted out, and everyone knew it. It shows in the return.'], [-1, 'The real question: why did he want to leave?']],
    blesse: [[-1, 'We go get a guy off the injured list. Original.'], [-1, 'Will he at least play before Easter?'], [-1, 'Guess our infirmary was short on people.'], [-1, 'We bought a car without looking under the hood.'], [1, 'Hurt, so cheap. Healthy, we’ll be laughing.'], [1, 'Patience, he’ll be back at the right time.']],
    pousse: [[1, 'The GM believes this year. So do I!'], [1, 'Get the flags out, we’re going to the playoffs.'], [1, 'We’re not sitting on our lead. I love it.'], [1, 'The message to the room is clear: let’s go.'], [1, 'Clear your spring evenings.'], [-1, 'We’re mortgaging the future for one spring. I hope it’s worth it.'], [-1, 'The team was doing fine. Why touch it?']],
    neutre: [[1, 'Not bad. Not bad at all.'], [-1, 'A trade just to say we made a trade.'], [1, 'Let’s wait and see on the ice.'], [-1, 'I don’t get the plan. Is there one?'], [1, 'The GM is doing his homework, I’ll give him a chance.'], [1, 'At least something’s happening. I like it when something’s happening.'], [1, 'My brother-in-law’s already whining, must be a good move.'], [-1, 'I read it three times. Still looking for the win.'], [-1, 'We’re rearranging the deck chairs, boys.'], [-1, 'That’s the kind of move you regret in January.'], [1, 'I didn’t know half the names, but I’m happy.'], [1, 'Logical. Boring, but logical.'], [1, 'Small tweak, good tweak.'], [1, 'I’m confident. Talk to me in February.'], [1, 'It fills a need, that’s all I ask.'], [1, 'OK, I’ll admit it: it’s fine.'], [1, 'At least the GM’s phone works.'], [1, 'A new face is always good, January or June.'], [1, 'I say bravo. And I rarely say bravo.'], [1, 'The kind of quiet move you appreciate later.'], [1, 'Well done, no fuss.'], [1, 'My buddies are split, but I’m in.'], [1, '{v} and us, everybody goes home happy. It happens.'], [-1, 'This doesn’t fix our real problem.'], [-1, 'Change for the sake of change, I know all about it: I’ve redone my kitchen three times.'], [-1, 'I was expecting a bomb. I got a dud.'], [-1, 'Looks like the GM clicked too fast.'], [-1, 'We’ve been going in circles for months.'], [-1, 'I’m turning off the radio for tonight.'], [-1, 'Can someone explain it to me like I’m five?'], [-1, 'Not mad. Just disappointed. That’s worse.'], [-1, '{v} didn’t say yes to do us a favor.'], [-1, 'I’m saving my applause for the ice.'], [-1, 'Another guy who’ll have to learn the system.']]
  };
  const MEDIA = {
    capitaine: ['Trading your captain means turning the whole page. The room will know before the standings do.', 'A team without its captain takes time to find itself. How much time, that’s the question.'],
    favori: ['You don’t trade {p} without consequences. The GM chose the head over the heart.', 'They’ll be chanting {p}’s name in this building for a long time yet.'],
    vedette: ['{a}’s arrival changes the conversation around this team. The expectations too.', 'With {a}, no more excuses: it’s time to win.', '{a} arrives with a name and expectations to match.'],
    perte: ['On paper, {v} comes out ahead. The GM will have to be right against everyone.', 'It’s hard to find an angle that favors the team in this deal with {v}.', 'The GM talks about vision. The numbers talk about a step back.'],
    jeune: ['{a} won’t fix anything tonight. Judge this trade in three years.', 'Betting on {a} means accepting tough nights to get better ones.'],
    phenomene: ['{a} already plays with the big boys, with his best years ahead of him.'],
    vieux: ['{a} brings savvy, not legs. The bet has an expiry date.', '{a} knows the way to spring. The question is whether he still has the gas to get there.'],
    contrat: ['The real win doesn’t wear a jersey: it’s the cap space.', 'A financial page turns. The real grade will come with the next signing.'],
    cher: ['The GM takes on a heavy salary. Cuts will have to come elsewhere.', 'The talent is real, so is the bill. The balance will be delicate.'],
    choix: ['The message is clear: this team is looking beyond this season.', 'The GM is stocking the bank. Now he has to draft well.'],
    rival: ['Doing business with {v}, a direct rival, takes guts. Or recklessness.', 'The next games against {v} will have a little extra spice.'],
    demandait: ['The situation had become untenable. The GM turned the page cleanly.', 'Keeping an unhappy player is expensive. Letting him go can be, too.'],
    blesse: ['Acquiring an injured player is buying with your eyes closed.', 'It’s a medical bet before it’s a hockey one.'],
    pousse: ['From a position of strength, the GM adds. It’s now or never.', 'Few top teams stand still. This one won’t.'],
    neutre: ['A balanced trade, with no clear winner for now.', 'Nothing to upend the standings, but the logic holds up.', 'Everyday management, useful without being spectacular.', 'Both front offices solve a small problem. That’s often the recipe.', 'The verdict belongs to the ice, and it’ll take a few weeks.']
  };

  // Ce qu'un partisan voit dans un joueur : le talent, les années devant lui et, chez un jeune, ce qu'il peut devenir
  const PROMESSE = { A: 9, B: 5, C: 2 };
  const annees = age => age <= 20 ? 1.35 : age <= 21 ? 1.25 : age <= 23 ? 1.15 : age <= 27 ? 1.05 : age <= 29 ? 1 : age <= 31 ? .85 : age <= 33 ? .7 : .55;
  const aura = p => {
    const elan = Math.max(0, Math.min(1, (25 - p.age) / 5)) * (PROMESSE[Dr().lettre(p)] || 0);
    return Math.pow(Math.max(1, Eng.ovr(p) + elan - 55), 1.7) * annees(p.age);
  };
  const auraChoix = c => [0, 130, 45, 20, 10, 6, 4, 3][c.ronde] || 3;

  /* À appeler avant que les joueurs changent de club. `donnes` partent, `recus` arrivent. */
  function juger(S, { de, donnes, recus, choixDonnes = [], choixRecus = [] }) {
    const C = Cont(), rang = Eng.table(S).findIndex(x => x.t === S.me), n = S.teams.length, joue = S.r > 12;
    const haut = joue && rang < n * .28, bas = joue && rang >= n * .72;
    const top = l => l.slice().sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0];
    const meneur = top(Eng.roster(S, S.me).filter(p => p.p !== 'G').sort((a, b) => Eng.pts(b.s) - Eng.pts(a.s)).slice(0, 1));
    const p = top(donnes), a = top(recus), faits = [];
    const recu_ = choixRecus.map(auraChoix), donne_ = choixDonnes.map(auraChoix); let bonus = 0;
    // Un contrat qui finit en juin : précieux pour un club de tête, presque rien pour un club de fond. Une longue blessure se compte pareil des deux côtés
    const reste = x => (x.k?.an === 1 && !x.k.prol && x.age >= 27 ? haut ? .9 : bas ? .45 : .65 : 1) * (x.inj >= 21 ? Tr().absence(S, x) : 1);
    for (const x of donnes) {
      let v = aura(x);
      const demandait = x.demande || x.trahi === S.yr, contrat = x.k.sal > C.marche(S, x) * 1.2 && x.k.an > 1;
      if (x.i === S.capitaine) { v *= 1.45; faits.push('capitaine'); }
      else if ((meneur && x.i === meneur.i && Eng.pts(x.s) > 10) || (x.car?.length >= 4 && Eng.ovr(x) >= 76)) { v *= 1.3; faits.push('favori'); }
      if (demandait) { v *= .65; faits.push('demandait'); }
      if (contrat) { v *= .6; faits.push('contrat'); }
      donne_.push(v * reste(x));
    }
    for (const x of recus) {
      let v = aura(x);
      if (x.k.sal > C.marche(S, x) * 1.2 && x.k.an > 1) { v *= .7; faits.push('cher'); }
      if (x.inj > 7) { if (x.inj < 21) v *= .9; faits.push('blesse'); }
      recu_.push(v * reste(x));
    }
    const recu = Ju().paquet(recu_), donne = Ju().paquet(donne_);
    if (a && Eng.ovr(a) >= 82) faits.push('vedette');
    if (a && a.age <= 23) faits.push(Eng.ovr(a) >= 80 ? 'phenomene' : 'jeune');
    if (a && a.age >= 33) faits.push('vieux');
    if (choixRecus.some(c => c.ronde <= 2) || choixRecus.length >= 2) faits.push('choix');
    // Le contexte : un club de tête doit ajouter, un club de fond a le droit de bâtir pour plus tard
    if (haut && a && Eng.ovr(a) >= 76 && a.age >= 25) { bonus += 18; faits.push('pousse'); }
    if (haut && !recus.length) bonus -= 20;
    if (bas && (choixRecus.length || (a && a.age <= 23))) bonus += 24;
    if (bas && a && a.age >= 32) bonus -= 15;
    const eux = S.teams[de], moi = S.teams[S.me];
    if (eux.conf === moi.conf && eux.div === moi.div && p && Eng.ovr(p) >= 72) { bonus -= 10; faits.push('rival'); }
    const score = Math.round(borne((recu - donne) / Math.max(recu, donne, 60) * 115 + bonus + (R() - .5) * 14, -100, 100));
    if (score <= -30 && p) faits.push('perte');
    return { score, faits: [...new Set(faits)], p, a, ville: eux.city };
  }

  /* Congédier un entraîneur secoue d'abord le vestiaire, puis les partisans. */
  const LIMOGE = {
    soulage: { fans: ['Finally! We’ve been saying it for weeks.', 'It was time to rattle the cage.', 'The message wasn’t getting through anymore, you could see it on the ice.', 'Thanks for everything, but something had to give.'], joueurs: ['We needed a new voice.', 'We’re the ones who play, we own our share. But it’s a fresh start.', 'It’ll wake us up.'] },
    choque: { fans: ['Fired with that record? I don’t get it anymore.', 'The problem wasn’t behind the bench.', 'The GM is trying to save his own skin.', 'We’re going to regret this.'], joueurs: ['I owe him a lot. It’s a tough day.', 'The room is in shock.', 'We didn’t see it coming.'] },
  };
  function limogeage(S, ancien, neuf, moi = Room()) {
    const table = Eng.table(S), rang = table.findIndex(x => x.t === S.me), x = table[rang], Ks = typeof Entraineurs !== 'undefined' ? Entraineurs : require('./coachs.js'), F = Ks.femme(Ks.parNom(S, ancien));
    const gagnait = rang < S.teams.length / 2, humeur = gagnait ? 'choque' : 'soulage', b = LIMOGE[humeur], ville = S.teams[S.me].city;
    const effet = Math.round(borne((gagnait ? -5 : 4) * moi.MARCHES[S.me].f, -9, 9));
    S.fans = borne((S.fans ?? 55) + effet, 0, 100);
    // Ceux qui allaient bien perdent leur repère ; ceux qui s'éteignaient respirent
    let monte = 0, baisse = 0;
    for (const p of Eng.roster(S, S.me)) {
      const moral = p.moral ?? 70;
      const d = moral < 55 ? 10 : (gagnait ? -8 : moral >= 75 ? -4 : 3) - (p.age >= 30 ? 2 : 0);
      p.moral = borne(moral + d, 0, 100); if (d > 0) monte++; else if (d < 0) baisse++;
    }
    const cap = S.P[S.capitaine], dit = x => `“${x}”`, voix = [0, 1].map(n => `${dit(neuve(S, b.fans))} (${pick(PSEUDOS)})`);
    const vestiaire = monte > baisse ? `In the room, the air is lighter: ${((n,m)=>n+" "+(+n===1?m:m+"s"))(monte,'player')} welcome the change${baisse ? `, ${baisse} take it badly` : ''}.` : `The room takes a hit: ${((n,m)=>n+" "+(+n===1?m:m+"s"))(baisse,'player')} take the decision badly${monte ? `, ${monte} see an opportunity` : ''}.`;
    News_().publier(S, { genre: 'Firing', titre: gagnait ? `Thunderbolt in ${ville}: ${ancien} ${F ? 'fired' : 'fired'}` : `${ancien} pays for the losing in ${ville}`,
      corps: [F ? `${ancien} is no longer head coach in ${ville}, after a record of ${x.w}-${x.l}-${x.o} this season. ${neuf} takes the bench right away.` : `${ancien} is no longer head coach in ${ville}, after a record of ${x.w}-${x.l}-${x.o} this season. ${neuf} takes the bench right away.`,
        cap ? `The captain, ${cap.f} ${cap.l}: ${dit(neuve(S, b.joueurs))}` : dit(pick(b.joueurs)), vestiaire,
        `${gagnait ? 'Among the fans, the decision isn’t going over well.' : 'The fans applaud.'} ${voix.join(' ')}`] });
    return { effet, monte, baisse };
  }
  // La formule la moins vue d'une banque, reconnue à son texte : sa place dans la liste change d'une fois à l'autre
  const empreinte = t => { let h = 7; for (const c of t) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h.toString(36); };
  function neuve(S, liste) {
    const vues = S.reacVues ||= [], rang = x => vues.lastIndexOf(x), l = liste.map(x => ({ x, id: empreinte(Array.isArray(x) ? x[1] : x) })).sort((a, b) => rang(a.id) - rang(b.id));
    const c = pick(l.filter(y => rang(y.id) === rang(l[0].id)));
    vues.push(c.id); if (vues.length > 260) vues.shift();
    return c.x;
  }
  const TITRES = [[55, 'Euphoria in the city'], [20, 'The fans applaud'], [-19, 'The city is split'], [-54, 'The grumbling grows'], [-101, 'It’s an uproar']];
  function publier(S, j, resume) {
    const { score, faits, p, a, ville } = j, dire = x => x.replaceAll('{p}', p?.l || 'this player').replaceAll('{a}', a?.l || 'the new guy').replaceAll('{v}', ville);
    const pct = Math.round(borne(50 + score * .46, 3, 97)), pression = Room().MARCHES[S.me].f;
    // Un bon coup emballe plus qu'un mauvais ne fâche
    const effet = Math.round(score > 0 ? borne(score / 8 * pression, 0, 13) : borne(score / 13 * pression, -9, 0));
    S.fans = borne((S.fans ?? 55) + effet, 0, 100);
    // Trois ou quatre voix : la majorité suit le sentiment, une s'en écarte
    const humeur = score >= 0 ? 1 : -1, pris = new Set(), com = [];
    const sujets = [...faits.sort(() => R() - .5), 'neutre', 'neutre', 'neutre', 'neutre'];
    const voulu = score > 55 || score < -55 ? [humeur, humeur, humeur, -humeur] : Math.abs(score) < 20 ? [1, -1, 1, -1] : [humeur, humeur, -humeur, humeur];
    for (const ton of voulu) {
      for (const f of sujets) {
        const l = FANS[f].filter(x => x[0] === ton && !pris.has(x[1]));
        if (!l.length || (f !== 'neutre' && com.some(c => c.fait === f))) continue;
        const [, texte] = neuve(S, l);
        pris.add(texte);
        let qui; do qui = pick(PSEUDOS); while (com.some(c => c.qui === qui));
        com.push({ qui, texte: dire(texte), ton, fait: f, j: Math.round(20 + R() * R() * 900 * (ton === humeur ? 1.6 : .5)) });
        break;
      }
    }
    const sujet = ['capitaine', 'favori', 'vedette', 'perte', 'pousse', 'contrat', 'rival', 'demandait', 'cher', 'vieux', 'blesse', 'choix', 'jeune'].find(f => faits.includes(f)) || 'neutre';
    const [auteur, media] = pick(Eng.anglophone(S) ? MEDIAS_EN : MEDIAS);
    S.reac = { yr: S.yr, d: S.d, score, pct, effet, resume, titre: TITRES.find(t => score >= t[0])[1], media: { qui: auteur, media, texte: dire(neuve(S, MEDIA[sujet])) }, com: com.sort((x, y) => y.j - x.j), vu: false };
    return S.reac;
  }

  /* ---------- Un an plus tard : qui a gagné l'échange ? ---------- */
  const Tr = () => typeof Trade !== 'undefined' ? Trade : require('./trade.js');
  const Ju = () => typeof Jugement !== 'undefined' ? Jugement : require('./jugement.js');
  const News_ = () => typeof News !== 'undefined' ? News : require('./news.js');
  function suivre(S, { de, donnes, recus, choixDonnes = [], choixRecus = [] }) {
    const val = l => l.reduce((t, c) => t + Dr().valeur(S, c), 0);
    (S.retro ||= []).push({ yr: S.yr, d: S.d, de, recu: recus.map(p => p.i), donne: donnes.map(p => p.i), cr: val(choixRecus), cd: val(choixDonnes) });
    if (S.retro.length > 20) S.retro.shift();
  }
  function verdict(S, x) {
    // Le bilan du DG a déjà ce dossier : l'article dit la même chose que lui
    const n = Bi().noteEchange(S, x); if (n) return 'AB'.includes(n) ? 1 : n === 'C' ? 0 : -1;
    const T = Tr(), somme = (ids, choix) => ids.reduce((t, i) => t + (S.P[i] ? T.valeur(S.P[i]) : 0), choix);
    const a = somme(x.recu, x.cr), b = somme(x.donne, x.cd), ecart = (a - b) / Math.max(a, b, 1);
    return ecart > .15 ? 1 : ecart < -.15 ? -1 : 0;
  }
  function verdicts(S) {
    const mur = x => (S.yr > x.yr && S.d >= x.d) || S.yr >= x.yr + 2;
    const prets = (S.retro || []).filter(mur);
    if (!prets.length) return [];
    S.retro = S.retro.filter(x => !mur(x));
    return prets.map(x => {
      const v = verdict(S, x), ville = S.teams[x.de].city, noms = ids => ids.map(i => S.P[i] ? nom(S.P[i]) : '').filter(Boolean).join(', ') || 'draft picks';
      const titre = v > 0 ? `One year later: you won the trade with ${ville}` : v < 0 ? `One year later: ${ville} got the better of you` : `One year later: a draw with ${ville}`;
      Eng.noterDg(S, v * 3, v > 0 ? `Trade won against ${ville}` : `Trade lost against ${ville}`);
      if (v) S.fans = borne((S.fans ?? 55) + v * 3, 0, 100);
      News_().publier(S, { genre: 'Looking back', titre, corps: [`You got ${noms(x.recu)}.`, `You gave up ${noms(x.donne)}.`, v > 0 ? 'Time has proven you right.' : v < 0 ? 'In hindsight, the price was too high.' : 'Nobody regrets it, nobody brags about it.'] });
      return v;
    });
  }

  const Bi = () => typeof Bilan !== 'undefined' ? Bilan : require('./bilan.js');
  // Juge et publie d'un coup, pour le club dont le bureau est ouvert
  function echange(S, t) {
    Bi().echange(S, t);
    (typeof Chambre !== 'undefined' ? Chambre : require('./chambre.js')).echange(S, t.donnes || [], t.recus || []);
    const j = juger(S, t);
    suivre(S, t);
    const court = (l, c) => [...l.map(x => x.l), ...c.map(x => x.droit !== undefined ? `${S.P[x.droit].l}’s rights` : `${x.ronde === 1 ? '1st' : (v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(x.ronde)}-round pick`)].join(', ') || 'rien';
    return publier(S, j, { recu: court(t.recus, t.choixRecus || []), donne: court(t.donnes, t.choixDonnes || []) });
  }
  /* ---------- Une signature : l'article et ce qu'en disent les partisans ---------- */
  const SIGNATURE = {
    aubaine: { titre: ['{v} gets a bargain in {p}', '{p} at a good price: nice move by {v}'], analyse: ['At that price, the GM must be rubbing his hands.', 'Hard to find better for the money.'],
      fans: ['{p} at that salary? Sign before he changes his mind!', 'Finally a contract that makes sense.', 'That leaves room to add. I like it.', 'The GM did his homework.', '{p} could have gotten more elsewhere. Hats off.', 'I reread the amount and I smile.', 'That’s how you build a deep team.', 'His agent isn’t sleeping well tonight. I am.'] },
    juste: { titre: ['{p} agrees to terms with {v}', '{v} and {p} have a deal'], analyse: ['A market-average contract, no nasty surprises.', 'Both sides can live with that.'],
      fans: ['Glad it’s settled.', '{p} stays in our plans, perfect.', 'Fine. Nothing to get worked up about.', 'We’ll judge him on the ice.', 'One less thing to worry about.', 'Good player, good price, good night.', '{p} knows the place, that matters.', 'Not a steal, not a gift.'] },
    cher: { titre: ['{v} goes all in for {p}', '{p}: {v} pays top dollar'], analyse: ['The price raises eyebrows. He’ll have to deliver this season.', 'This contract could weigh heavily on the cap.'],
      fans: ['That much money for {p}? Seriously?', 'We’ll regret this in two years.', 'You do what you have to do, but come on…', 'Who are we going to lose because of that contract?', '{p} had better score on opening night.', 'His agent deserves a star of the game.', 'We’re paying for his best years… behind him.', 'That just cut into our wiggle room.'] },
  };
  function signature(S, i) {
    (typeof Bilan !== 'undefined' ? Bilan : require('./bilan.js')).signature(S, i);
    const Co = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js'), p = S.P[i], k = p.k.prol || p.k, ville = S.teams[S.me].city;
    const marche = Co.marche(S, p) || k.sal, ratio = k.sal / marche, v = ratio < .9 ? 'aubaine' : ratio > 1.15 ? 'cher' : 'juste', b = SIGNATURE[v];
    const dire = x => x.replaceAll('{p}', p.l).replaceAll('{v}', ville), sal = `$${(k.sal / 1000).toFixed(2)}M`;
    // Appui selon la cote et le prix : une vedette fait plaisir même chère, un joueur de soutien payé trop cher agace
    const cote = Eng.ovr(p), effet = (cote >= 85 ? { aubaine: 10, juste: 8, cher: 3 } : cote >= 82 ? { aubaine: 8, juste: 6, cher: 1 } : cote >= 72 ? { aubaine: 3, juste: 2, cher: -2 } : { aubaine: 1, juste: 0, cher: -1 })[v];
    S.fans = borne((S.fans ?? 55) + effet, 0, 100);
    const voix = [0, 1].map(n => `“${dire(neuve(S, b.fans))}” (${pick(PSEUDOS)})`);
    News_().publier(S, { genre: 'Signing', titre: dire(pick(b.titre)), corps: [`${p.f} ${p.l}, ${p.age}, ${p.k.prol ? 'extends' : 'signs'} for ${k.an} yr${k.an !== 1 ? 's' : ''} at ${sal} per season.`, dire(pick(b.analyse)), ...new Set(voix)] });
    return { verdict: v, effet };
  }
  // Toutes les signatures pas encore annoncées de mon club
  function signatures(S) {
    const miennes = (S.signes || []).filter(x => x.t === S.me);
    if (!miennes.length) return 0;
    S.signes = S.signes.filter(x => x.t !== S.me);
    miennes.forEach(x => S.P[x.i]?.k && signature(S, x.i));
    return miennes.length;
  }
  /* ---------- Le bilan de l’entre-saison : la photo au début de l’été, la note au début de la saison ---------- */
  const organisation = S => S.P.filter(p => p.t === S.me || (p.t === -4 && p.ferme === S.me));
  const photo = S => ({ r: organisation(S).map(p => p.i), d: Dr().espoirs(S, S.me).map(p => p.i), t: S.P.map(p => p.t) });
  const ETE = {
    oui: ['Finally a GM who moves before September.', 'We’ll remember this summer.', 'I can’t wait for camp.', 'We’re better than in the spring, period.', 'The kids we drafted, I’m in.', 'I renewed my tickets before I finished reading.', 'We filled our needs, one by one.', 'The division won’t find us so funny.', 'Great work, without selling the farm.', 'Can we start the season tomorrow?', 'A summer when I liked checking my phone.', 'You can finally see a plan.'],
    non: ['That’s it? All summer for that?', 'We came out behind, and not by a little.', 'Wake me up at the deadline.', 'The cap is there for a reason, use it.', 'I’m keeping my tickets, but I’m keeping my expectations too.', 'Was the GM at the cottage or what?', 'Other teams moved forward, we waited.', 'We’re starting over with the same holes.', 'I was hoping for a big name. I still am.', 'There are holes even I can see from my couch.', 'We’re counting on luck this year?', 'Nice team photo, there are players missing from it.'],
  };
  function bilanEte(S) {
    const avant = S.ete, apres = organisation(S), ids = new Set(apres.map(p => p.i)), espoirs = Dr().espoirs(S, S.me).filter(p => !avant.d.includes(p.i));
    const Co = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
    const arr = apres.filter(p => !avant.r.includes(p.i) && !avant.d.includes(p.i)).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)), dep = avant.r.filter(i => !ids.has(i)).map(i => S.P[i]).filter(Boolean).sort((a, b) => Eng.ovr(b) - Eng.ovr(a));
    // La force des vingt meilleurs, cotes d’aujourd’hui des deux côtés : seul le mouvement compte, pas le vieillissement
    const force = l => l.map(p => Eng.ovr(p)).sort((a, b) => b - a).slice(0, 20).reduce((t, x) => t + x, 0) / 20;
    const delta = force(apres) - force(avant.r.map(i => S.P[i]).filter(Boolean));
    const payes = arr.filter(p => p.k?.sal && Eng.ovr(p) >= 68), aubaine = payes.length ? payes.reduce((t, p) => t + borne((Co.marche(S, p) || p.k.sal) / p.k.sal - 1, -.4, .4), 0) / payes.length : 0;
    const releve = Math.min(20, espoirs.reduce((t, p) => t + (p.pot >= 86 ? 8 : p.pot >= 80 ? 5 : 1), 0));
    const n = f => apres.filter(p => p.t === S.me && f(p)).length, trous = (n(p => p.p === 'G') < 2) + (n(p => p.p === 'D') < 6) + (n(p => p.p !== 'D' && p.p !== 'G') < 12);
    const score = Math.round(borne(delta * 22 + aubaine * 60 + releve - 6 - trous * 25, -100, 100));
    const note = score >= 55 ? 'A+' : score >= 35 ? 'A' : score >= 15 ? 'B+' : score >= -5 ? 'B' : score >= -25 ? 'C' : score >= -50 ? 'D' : 'E';
    const effet = Math.round(borne(score / 13 * Room().MARCHES[S.me].f, -9, 9));
    S.fans = borne((S.fans ?? 55) + effet, 0, 100);
    const court = p => `${p.f[0]}. ${p.l} (${p.p})`, liste = (l, k, extra) => [...l.slice(0, k).map(court), l.length > k ? `${l.length - k} other${l.length - k !== 1 ? 's' : ''}` : '', extra || ''].filter(Boolean).join(', ') || 'personne';
    const mots = [delta > .6 ? 'A summer that makes the team stronger.' : delta < -.6 ? 'The team comes out of the summer weaker.' : 'The team barely changes its look.'];
    if (arr[0] && Eng.ovr(arr[0]) >= 76) mots.push(`The catch: ${arr[0].f} ${arr[0].l}.`);
    if (dep[0] && Eng.ovr(dep[0]) >= 76) mots.push(`${dep[0].f} ${dep[0].l}’s departure will be felt.`);
    if (espoirs.length) mots.push(releve >= 10 ? 'The draft brings in real prospects.' : 'At the draft, nothing dazzling.');
    mots.push(trous ? 'And there are still spots to fill before opening night.' : `Still to watch: ${Tr().besoin(S, S.me).quoi}.`);
    const humeur = score >= 0 ? 'oui' : 'non', com = [], pris = new Set();
    for (const ton of [humeur, humeur, humeur === 'oui' ? 'non' : 'oui']) {
      const texte = neuve(S, ETE[ton].filter(x => !pris.has(x)));
      let qui; do qui = pick(PSEUDOS); while (com.some(c => c.qui === qui));
      pris.add(texte); com.push({ qui, texte, ton: ton === 'oui' ? 1 : -1, j: Math.round(20 + R() * R() * 900) });
    }
    // Les gros mouvements de l’été dans toute la ligue, pour le cahier d’avant-saison
    if (avant.t) S.mouv = { yr: S.yr, l: S.P.filter(p => p.t >= 0 && avant.t[p.i] !== undefined && avant.t[p.i] !== p.t && avant.t[p.i] >= -1 && Eng.ovr(p) >= 72).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)).slice(0, 5)
      .map((p, i) => `${i + 1}. ${S.teams[p.t].city} gets ${nom(p)} (${p.p}, ${Math.round(Eng.ovr(p))})${avant.t[p.i] >= 0 ? `, from ${S.teams[avant.t[p.i]].city}` : ', free agent'}.`) };
    const [qui, media] = pick(MEDIAS);
    S.reac = { yr: S.yr, d: S.d, score, pct: Math.round(borne(50 + score * .46, 3, 97)), effet, titre: TITRES.find(t => score >= t[0])[1], media: { qui, media, texte: mots.join(' ') }, com: com.sort((a, b) => b.j - a.j), vu: false,
      ete: { note, arr: liste(arr, 3, espoirs.length ? `${espoirs.length} prospect${espoirs.length !== 1 ? 's' : ''} drafted` : ''), dep: liste(dep, 3), libre: Co.espace(S, S.me) } };
    return S.reac;
  }
  return { photo, bilanEte, limogeage, signature, signatures, juger, publier, echange, suivre, verdicts, FANS, MEDIA };
})();
if (typeof module !== 'undefined') module.exports = Reaction;
