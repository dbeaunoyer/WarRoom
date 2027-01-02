/* Fabriqué par outils/anglais.js à partir de src/courrier.js : ne pas modifier ici. */
/* La boîte de réception du DG : ce qui attend une décision, classé par expéditeur. Aucun accès à la page. */
const Courrier = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const R = Math.random, pick = a => a[Math.floor(R() * a.length)];
  const borne = x => Math.max(0, Math.min(100, x));
  const MAX = 80, DUREE_ENTREVUE = 5;
  // Un directeur général par club, dans l'ordre des équipes
  // Les mêmes noms qu’au téléphone
  const nomDG = (t, S) => (typeof Carriere !== 'undefined' ? Carriere : require('./carriere.js')).nomDG(t, S);
  const MEDECIN = 'Dr. Karine Phaneuf';
  // Le médecin en poste signe ses courriels ; poste vide : la clinique
  const medecin = S => !S.pers ? MEDECIN : (typeof Personnel !== 'undefined' ? Personnel : require('./personnel.js')).de(S, 'med')?.nom || 'The corner clinic';
  const Entr = typeof Entraineurs !== 'undefined' ? Entraineurs : require('./coachs.js');
  const nomCoach = S => Entr.assurer(S) && Entr.coach(S).nom;
  const JOURNALISTES_EN = [['Claire Bennett', 'The Continental Sports'], ['Marcus Doyle', 'Blue Line Radio'], ['Hannah Cole', 'The Hockey Tribune'], ['Sam Okafor', 'The Ice Network'], ['Jenna Price', 'The Faceoff Podcast'], ['Derek Sullivan', 'The Northern Daily']];
  const JOURNALISTES = [['Julie Fontaine', 'The Continental Sports'], ['Martin Lacroix', 'Blue Line, on the radio'], ['Isabelle Côté', 'The Hockey Tribune'], ['Sam Okafor', 'The Ice Network'], ['Véronique Duval', 'Faceoff Podcast'], ['Pierre-Luc Simard', 'The Northern Daily']];
  // [sujet, question, [ton, partisans, confiance du propriétaire, moral, ce qui en sort][]]
  const ENTREVUES = [
    ['Interview: your early vision', 'What should fans expect from you this season?', [['Ambitious: we’re going for the Cup.', 6, 2, 1, 'The city is buzzing. Now you have to deliver.'], ['Cautious: we’re building.', -2, 3, 0, 'The owner appreciates the restraint.'], ['Protective: I believe in my players.', 1, -1, 4, 'The room remembers that line.']]],
    ['Interview: the trade market', 'Are you a buyer or a seller?', [['A buyer, no question.', 4, -1, 1, 'Expectations go up a notch.'], ['I listen to everyone.', 0, 2, -3, 'Some players wonder if it’s about them.'], ['I like my group.', -1, 0, 4, 'The players breathe easier.']]],
    ['Interview: your coach', 'Does Gaétan Roy still have your confidence?', [['Fully, no reservations.', 0, -1, 3, 'The question is closed for now.'], ['Everyone has to be better.', 2, 3, -4, 'The message lands, the room tightens up.'], ['We’ll discuss it internally.', -2, 1, 0, 'The reporters leave wanting more.']]],
    ['Interview: the pipeline', 'Will we see some young players soon?', [['They’ll get their chance.', 4, 0, -1, 'Fans are watching for call-ups.'], ['Only when they’re ready.', 0, 2, 1, 'A manager’s answer.'], ['Veterans first.', -3, 0, 3, 'The older players appreciate it.']]],
    ['Interview: ticket prices', 'Is the show worth the price?', [['We owe you better.', 5, -3, 0, 'The honesty goes over well in the stands.'], ['Come see for yourselves.', 1, 1, 0, 'Plain and fair.'], ['Quality has a cost.', -5, 3, 0, 'Grumbling on the call-in shows.']]],
    ['Interview: the rough patch', 'How do you stop the bleeding?', [['By getting back to basics.', 0, 1, 2, 'A coach’s answer.'], ['There will be changes.', 2, 2, -4, 'The room holds its breath.'], ['By sticking together.', 1, -1, 4, 'The players appreciate it.']], 'serie_noire'],
    ['Interview: accountability', 'Is it the coach’s fault, the players’, or yours?', [['Mine.', 3, -2, 3, 'People salute your courage.'], ['The guys on the ice.', -3, 2, -5, 'That one stings.'], ['Everybody’s.', 0, 0, 0, 'Nobody is satisfied.']], 'serie_noire'],
    ['Interview: the hot streak', 'What changed?', [['The work is finally paying off.', 2, 1, 3, 'The players recognize themselves.'], ['Our summer decisions.', 1, 2, -2, 'Some find you quick to take credit.'], ['Nothing, we always believed in ourselves.', 3, 0, 2, 'Confidence is contagious.']], 'serie_chaude'],
    ['Interview: {joueur} sidelined', 'Without {joueur}, can you still aim for the playoffs?', [['Without a doubt.', 3, 1, 2, 'The room accepts the challenge.'], ['It’ll be hard.', -3, 0, -3, 'The fans are worried.'], ['Someone else will take his spot.', 2, -1, -1, 'Everyone wants to know who.']], 'blesse'],
    ['Interview: the situation in net', 'Is {joueur} your number one goalie for good?', [['The net is his.', 1, 0, 2, 'He sleeps better.'], ['The net is earned every night.', 0, 2, -2, 'The competition is open.'], ['That’s the coach’s decision.', -1, -1, 0, 'You sound careful.']], 'gardien'],
    ['Interview: the rookie', '{joueur} is turning heads. How far can he go?', [['A future star.', 5, 0, -1, 'The pressure builds on the kid.'], ['Let him learn.', 0, 2, 2, 'Wise answer.'], ['He still has everything to prove.', -2, 1, -2, 'The kid takes it on the chin.']], 'recrue'],
    ['Interview: your captain', 'Is {joueur} the right leader for this group?', [['I wouldn’t trade him for anyone.', 2, 0, 3, 'The captain thanks you.'], ['Leadership is shared.', 0, 0, 1, 'Balanced answer.'], ['We expect more from him.', 1, 2, -4, 'The room rallies behind him.']], 'meneur'],
    ['Interview: before the deadline', 'What exactly are you looking for?', [['Help right now.', 4, 1, 1, 'Expectations go up.'], ['Picks and young players.', -4, 2, -4, 'The veterans get the message.'], ['A good opportunity, nothing more.', 0, 0, 0, 'The reporters shrug.']], 'limite'],
    ['Interview: the salary cap', 'Did you overpay some players?', [['Talent costs money.', 1, -2, 3, 'The agents smile.'], ['There are contracts I regret.', 0, 1, -5, 'Some players feel targeted.'], ['We have room to maneuver.', 1, 1, 0, 'Nobody quite believes you.']], 'plafond'],
    ['Interview: the city', 'What does this team mean to the city?', [['A source of pride.', 4, 1, 1, 'Nice line for the posters.'], ['A business that has to win.', -2, 3, 0, 'The owner approves.'], ['A family.', 2, 0, 3, 'Former players write to you.']], 'tout'],
    ['Interview: your method', 'Are you a numbers GM or a gut GM?', [['The numbers don’t lie.', 0, 2, -1, 'The analysts applaud.'], ['I trust my eyes.', 2, 0, 1, 'The old school is thrilled.'], ['Both, always.', 0, 1, 0, 'Hard to argue with that.']], 'tout'],
    ['Interview: the heat on you', 'Do you feel your job is in danger?', [['Jamais.', 2, -3, 1, 'The owner raises an eyebrow.'], ['That’s the business.', 0, 1, 0, 'Honest.'], ['I don’t sleep much.', 1, -1, 2, 'The admission touches people.']], 'tout'],
    ['Interview: the rivals', 'Which team keeps you up at night?', [['None.', 3, 0, 1, 'An opponent takes notes.'], ['The ones in our division.', 1, 1, 0, 'Raisonnable.'], ['Ours, some nights.', 2, -2, -2, 'The press room laughs, the locker room less so.']], 'tout'],
    ['Interview: development', 'Is your farm team producing enough?', [['The next wave is coming.', 3, 1, 0, 'Fans are following the farm team.'], ['We need to do better at the draft.', 0, 2, 0, 'The scouts work twice as hard.'], ['We prefer proven players.', -2, 0, 2, 'The veterans appreciate it.']], 'tout'],
    ['Interview: off the ice', 'Do your players do enough in the community?', [['We’re going to do more.', 5, 1, -1, 'Hospital visits get added.'], ['Their job is hockey.', -4, 0, 2, 'The answer goes over badly.'], ['Many of them do it quietly.', 2, 0, 2, 'A feature story follows.']], 'tout'],
    ['Interview: the future', 'Where do you see this team in three years?', [['In the final.', 5, 2, 1, 'The bar is high.'], ['Younger and faster.', 1, 1, -2, 'The veterans do the math.'], ['Ask me next year.', -1, 0, 0, 'The dodge gets noticed.']], 'tout'],
  ];
  // [situation, sujet, lignes, [réponse, effet sur le moral, réplique]] ; {n} : le joueur dont on parle
  const DES_JOUEURS = [
    ['banc', 'Can I get a chance?', ['I’ve been watching from the press box for several nights.', 'I’m not asking for a favor, just one game.'], [['Your turn is coming, stay ready.', 4, 'OK. I’ll be ready.'], ['Force the coach’s hand in practice.', 1, 'Got it. You’ll see me.'], ['Right now, the group ahead of you is getting it done.', -5, 'Fair enough. At least I know.']]],
    ['chaud', 'It’s clicking!', ['I’ve rarely seen the ice this well.', 'Tell the coach not to touch my line.'], [['Keep it up, we’re enjoying the show.', 3, 'Thanks. That’s good to hear.'], ['I’ll pass it along.', 5, 'You’re the best.'], ['The coach decides the lines.', -2, 'Yeah. I get it.']]],
    ['froid', 'I’m trying to find my game', ['The puck isn’t going in and I’m overthinking it.', 'Any advice, even something small?'], [['Simplify your game, the rest will follow.', 4, 'I’ll try that tonight.'], ['I have full confidence in you.', 6, 'I needed that.'], ['You need to produce, it’s that simple.', -6, 'Message received.']]],
    ['premier', 'First steps', ['I wanted to thank you for the chance.', 'My mom kept the ticket from my first game.'], [['You earned it.', 6, 'I won’t let you down.'], ['Keep your feet on the ground.', 1, 'Yes, sir.'], ['Nothing is guaranteed.', -3, 'I know. I’m working.']]],
    ['veteran', 'A word about the kids', ['Two or three guys need some guidance.', 'I can take them under my wing, if you want.'], [['Go ahead, it’s your room too.', 5, 'Count on me.'], ['Focus on your own game.', -3, 'Whatever you say.'], ['Talk to the coach about it.', 0, 'I’ll see him tomorrow.']]],
    ['meneur', 'The mood in the room', ['The guys are tired but they’re holding up.', 'A team night would do us good.'], [['Set it up, I’m buying.', 6, 'The guys are going to love it.'], ['After the next win.', 2, 'We’ll go get it.'], ['This isn’t the time.', -4, 'Sounds good.']]],
    ['gardien', 'In net', ['I feel ready to string some starts together.', 'I wanted you to know.'], [['The coach knows, and I’m backing you.', 4, 'Thanks for the trust.'], ['Rest is part of the job.', 0, 'All right, I’ll prepare just the same.'], ['Win, and the net is yours.', 2, 'Works for me.']]],
    ['tout', 'A family matter', ['My partner is due soon.', 'I’d like to stay close to the phone this week.'], [['Your family comes first.', 8, 'I won’t forget this.'], ['Do your best, we’ll adjust.', 3, 'Merci.'], ['The season doesn’t wait.', -9, 'I see.']]],
    ['tout', 'The new routine', ['I changed my pregame prep.', 'I’m sleeping better, eating better. Just wanted to tell you.'], [['Great news.', 3, 'You’ll see the difference.'], ['Share it with the younger guys.', 4, 'Good idea.'], ['What counts is the scoreboard.', -2, 'Of course.']]],
    ['tout', 'The travel', ['Three games in four nights, the legs feel it.', 'Can we leave the day before more often?'], [['I’ll look at the budget.', 4, 'The guys will appreciate it.'], ['Everyone has the same schedule.', -3, 'Correct.'], ['Talk to the coach about practices.', 0, 'I’ll mention it to him.']]],
    ['tout', 'A donation to the hospital', ['A few guys want to raise money for the children’s hospital.', 'Is the team in?'], [['The team doubles it.', 7, 'Wow. Thanks.'], ['We’ll lend you the hall.', 3, 'Perfect, we’ll handle the rest.'], ['Not this year.', -4, 'Dommage.']]],
  ];
  const DU_COACH = [
    ['serie_noire', 'Can we be honest?', ['Three straight losses. Doubt is creeping in.', 'I can crack down or lighten up. Which do you prefer?'], [['Crack down.', -2, 'Hour-and-a-half practice tomorrow.'], ['Lighten up, they’re tense.', 2, 'No morning skate tomorrow.'], ['You’re the coach.', 0, 'I’ll handle it.']]],
    ['serie_chaude', 'The group is on fire', ['I’m not changing a thing while it’s working.', 'I just wanted you to enjoy it for two minutes.'], [['Great work by your whole group.', 2, 'I’ll tell them.'], ['Stay sharp.', 0, 'Toujours.'], ['Give them a day off.', 2, 'They’ll thank you.']]],
    ['blesse', 'Without {n}, I’m shuffling the deck', ['I have three combinations to try.', 'Which one do you like?'], [['Move a kid up and give him ice.', 1, 'We’ll see what he’s made of.'], ['Give the veterans more minutes.', -1, 'They’ll feel it in the third.'], ['Go with your gut.', 0, 'Parfait.']]],
    ['jeune', '{n} impresses me', ['He’s the first one in and the last one out.', 'I’m thinking of giving him more responsibility.'], [['Go for it, turn him loose.', 1, 'He starts tomorrow.'], ['Not too fast.', 0, 'I’ll keep him under wraps a bit longer.'], ['Ask the veterans to guide him.', 2, 'I’ll have a chat with the captain.']]],
    ['veteran', '{n}’s workload', ['At his age, I have to manage his minutes.', 'He won’t be happy, but it’s for his own good.'], [['Do it, and explain it to him.', 1, 'I’ll sit down with him.'], ['Let him play, he knows his body.', 0, 'As you wish.'], ['Give him a maintenance day.', 1, 'Good idea.']]],
    ['gardien', 'My plan in net', ['{n} is carrying a lot.', 'I’m looking for the right night to rest him.'], [['Protect him, we’re thinking long term.', 1, 'The backup will get his start.'], ['He plays as long as he’s winning.', 0, 'I’ll keep a close eye on him.'], ['Ask him what he thinks.', 2, 'He’ll appreciate that.']]],
    ['tout', 'Notes from the video session', ['Our breakout is costing us chances.', 'I want to spend a full practice on it.'], [['Take the time you need.', 0, 'We start tomorrow.'], ['Twenty minutes max, they tune out.', 1, 'Short and clear, I promise.'], ['Power play first.', 0, 'I’ll rearrange my week.']]],
    ['tout', 'Late arrivals', ['Two guys showed up late this morning.', 'Do I crack down or let it go?'], [['Fine to the team fund.', 0, 'The fund just got bigger.'], ['Let the captain handle it.', 2, 'He’s on it.'], ['Benched for the first period.', -3, 'The message will get through.']]],
    ['tout', 'An idea for a line', ['I saw something in practice.', 'I want to shake up my second line a bit.'], [['Try it, we’ll judge after three games.', 1, 'Three games, not one more.'], ['Chemistry is fragile, wait.', 0, 'I’ll be patient.'], ['You have carte blanche.', 0, 'Thanks for the trust.']]],
    ['tout', 'Team morale', ['There’s less laughing than at training camp.', 'A little something from you would help.'], [['I’ll join them for dinner.', 3, 'That’ll mean a lot to them.'], ['Tickets for their families.', 2, 'Nice touch.'], ['They’re professionals.', -2, 'Noted.']]],
    ['tout', 'Your take on discipline', ['We take too many penalties.', 'I want to cut ice time for the guilty ones.'], [['Do it, no exceptions.', -1, 'That’ll calm the sticks down.'], ['Warn them first.', 1, 'One last chance.'], ['We don’t want a soft team.', 1, 'Intense, but smart.']]],
  ];
  const nom = p => `${p.f} ${p.l}`;
  // Ce qui est vrai en ce moment, et le joueur dont on parlerait
  function actualite(S) {
    const club = Eng.roster(S, S.me), fort = l => l.sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0];
    const recents = S.res.slice(0, S.r).map(r => r.find(z => z.h === S.me || z.a === S.me)).filter(Boolean).slice(-3).map(z => z.s[z.h === S.me ? 0 : 1] > z.s[z.h === S.me ? 1 : 0]);
    const lim = Math.round(S.sched.length * .81) - S.r, masse = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
    return { tout: true, serie_noire: recents.length === 3 && recents.every(x => !x), serie_chaude: recents.length === 3 && recents.every(x => x), blesse: fort(club.filter(p => p.inj >= 7 && Eng.ovr(p) >= 75)), gardien: fort(club.filter(p => p.p === 'G' && !p.inj)), recrue: fort(club.filter(p => p.age <= 20 && !p.inj && Eng.matchsVie(p) <= 90)), meneur: S.P[S.capitaine]?.t === S.me ? S.P[S.capitaine] : null, limite: lim > 0 && lim <= 8, plafond: masse.espace(S, S.me) < 2500 };
  }
  // Qui aurait une raison d'écrire, selon la situation
  function auteur(S, si) {
    const club = Eng.roster(S, S.me).filter(p => !p.inj), L = S.teams[S.me].L, habilles = new Set([...L.F.flat(), ...L.D.flat(), ...L.G]), pj = p => p.s?.[0] || 0;
    const parMatch = p => Eng.pts(p.s) / pj(p), patineurs = club.filter(p => p.p !== 'G' && pj(p) >= 5);
    const l = { banc: club.filter(p => !habilles.has(p.i) && Eng.ovr(p) >= 62), chaud: patineurs.filter(p => parMatch(p) >= .9), froid: patineurs.filter(p => Eng.ovr(p) >= 75 && parMatch(p) < .3),
      jeune: club.filter(p => p.age <= 21), premier: club.filter(p => p.age <= 24 && pj(p) && Eng.matchsVie(p) <= 20), veteran: club.filter(p => p.age >= 33), meneur: club.filter(p => p.i === S.capitaine), gardien: club.filter(p => p.p === 'G' && L.G[0] === p.i), tout: club.filter(p => habilles.has(p.i)) }[si] || [];
    return l.length ? pick(l) : null;
  }
  // La formule la moins vue parmi celles qui ont un sujet en ce moment
  function choisirTexte(S, banque, qui, memoire) {
    const vues = S.courrier[memoire] ||= [], rang = n => vues.lastIndexOf(n);
    const l = banque.map((x, n) => ({ n, v: qui(x[0]) })).filter(x => x.v).sort((a, b) => rang(a.n) - rang(b.n));
    // Plutôt ne rien écrire que de redire la même chose trop tôt
    // D'une saison à l'autre, on peut y revenir : seuls les tout derniers sujets restent bloqués, sinon il ne resterait plus rien à dire
    const c = S.courrier, an = c.anVus ||= {}; if (an[memoire]?.[0] !== S.yr) an[memoire] = [S.yr, 0];
    const recents = vues.slice(-Math.min(8, an[memoire][1] + 2));
    while (l.length && recents.includes(l[l.length - 1].n)) l.pop();
    if (!l.length) return null;
    const x = pick(l.filter(y => rang(y.n) === rang(l[0].n)));
    vues.push(x.n); an[memoire][1]++; if (vues.length > banque.length) vues.shift();
    return x;
  }
  function textes(S) {
    const c = S.courrier, an = S.yr, rythme = [28, 18, 12][S.dose ?? 1];
    if (S.ph !== 'season' || !S.r) return;
    if (!plein(S) && depuis(S, c.joueur9) >= rythme) {
      const x = choisirTexte(S, DES_JOUEURS, si => auteur(S, si), 'vuJ');
      if (x) {
        c.joueur9 = S.d;
        const [, suj, corps, options] = DES_JOUEURS[x.n], p = x.v;
        poste(S, `joueur:${an}:${S.d}`, { dos: 'direction', de: nom(p), role: 'Player', joueur: p.i, pour: p.i, options, suj, corps });
      }
    }
    if (!plein(S) && depuis(S, c.coach9) >= rythme + 5) {
      const a = actualite(S), x = choisirTexte(S, DU_COACH, si => ['jeune', 'veteran'].includes(si) ? auteur(S, si) : a[si], 'vuC');
      if (x) {
        c.coach9 = S.d;
        const [, suj, corps, options] = DU_COACH[x.n], p = x.v?.i != null ? x.v : null, dit = t => t.replaceAll('{n}', p ? p.l : 'lui');
        poste(S, `banc:${an}:${S.d}`, { dos: 'direction', de: nomCoach(S), role: Entr.titre(Entr.coach(S)), joueur: p?.i, options, suj: dit(suj), corps: corps.map(dit) });
      }
    }
  }
  // L'entrevue la moins vue parmi celles qui collent à la situation
  function choisirEntrevue(S) {
    const a = actualite(S), vues = S.entVues ||= [], rang = n => vues.lastIndexOf(n);
    const l = ENTREVUES.map((x, n) => n).filter(n => a[ENTREVUES[n][3] || 'tout']).sort((x, y) => rang(x) - rang(y));
    const neuves = l.filter(n => rang(n) === rang(l[0])), urgentes = neuves.filter(n => (ENTREVUES[n][3] || 'tout') !== 'tout');
    const n = pick(urgentes.length && R() < .65 ? urgentes : neuves), v = a[ENTREVUES[n][3] || 'tout'];
    vues.push(n); if (vues.length > ENTREVUES.length) vues.shift();
    return { n, joueur: v?.f ? v : null };
  }
  const eff = S => Eng.roster(S, S.me);

  /* ---------- Le rythme : trois nouveaux messages par jour, puis ce qui peut attendre passe au lendemain ---------- */
  const PAR_JOUR = 3, PATIENTS = /^(pers|eng|chef|chefe|depeng|tuyau|dev|dep|plafd|jr|reval|coach|chrono|palier):/;
  const duJour = S => { const j = Eng.auj(S); let n = 0; for (const m of S.mail) { if (m.yr !== S.yr || m.d !== j) break; n++; } return n; };
  // Jours écoulés depuis un envoi. Le calendrier repart au jour 0 à chaque saison : une date plus loin qu'aujourd'hui vient de la saison d'avant
  const depuis = (S, d) => d === undefined || d > S.d ? Infinity : S.d - d;
  const plein = S => S.ph === 'season' && duJour(S) >= PAR_JOUR;
  // Ce qui attendait sort dans l'ordre, au plus une semaine plus tard ; hors saison, tout sort d'un coup
  const chezMoi = (S, i) => { const p = S.P[i]; return !!p && (p.t === S.me || (p.t === -4 && p.ferme === S.me)); };
  /* Un joueur parti n'écrit plus : ses plaintes, ses demandes et l'appel de son agent quittent la boîte de réception.
     Les mots de remerciement et les messages de retraite restent. */
  const deChezNous = m => m.mien || m.parler || m.pour != null || m.cible != null || (m.role === 'Player' && MALHEUREUX.some(x => x[0] === m.suj));
  function rangerPartis(S) {
    for (const m of S.mail) if (m.etat === 'recu' && m.joueur != null && !m.retr && deChezNous(m) && !chezMoi(S, m.joueur)) Object.assign(m, { etat: 'archive', lu: true, parti: true, suite: 'He is no longer with your club.' });
  }
  function livrer(S) {
    const f = S.courrier.file; if (!f) return;
    while (f.length && (f[0].yr !== S.yr || S.ph !== 'season' || !plein(S) || S.d - f[0].d >= 7)) { const x = f.shift(); if (x.yr === S.yr && !(x.ici && !chezMoi(S, x.m.joueur))) deposer(S, x.m); }
    if (!f.length) delete S.courrier.file;
  }
  function poste(S, cle, m) {
    const c = S.courrier;
    if (c.vu[cle]) return null;
    c.vu[cle] = 1;
    if (S.niv && (typeof Niveaux !== 'undefined' ? Niveaux : require('./niveaux.js')).tait(S, cle)) return null; // un volet confié à l'adjoint n'écrit plus
    if (PATIENTS.test(cle) && S.ph === 'season' && (c.file?.length || plein(S))) { (c.file ||= []).push({ yr: S.yr, d: S.d, m, ...(m.joueur != null && chezMoi(S, m.joueur) ? { ici: 1 } : {}) }); return null; }
    return deposer(S, m);
  }
  function deposer(S, m) {
    const c = S.courrier; c.n++;
    const msg = { id: c.n, d: Eng.auj(S), yr: S.yr, lu: false, drap: false, etat: 'recu', ...m };
    S.mail.unshift(msg);
    if (S.mail.length > MAX) S.mail.length = MAX;
    return msg;
  }

  // Un DG qui relance ou retire son offre répond dans la même conversation, qui remonte en haut de la boîte
  function suivre(S, offre, suj, texte) {
    const k = S.mail.findIndex(m => m.offre === offre && m.yr === S.yr); if (k < 0) return null;
    const [m] = S.mail.splice(k, 1); m.suj = suj; m.d = Eng.auj(S); m.lu = false; m.corps = [...m.corps, `“${texte}”`]; S.mail.unshift(m);
    return m;
  }

  // Chaque genre de message fait le tour de ses formules avant d'en reprendre une
  const tour = (S, genre, liste) => { const r = S.courrier.rot ||= {}; return liste[(r[genre] = (r[genre] ?? -1) + 1) % liste.length]; };
  // Le mot de la médecin suit la gravité
  const MEDECIN_DIT = {
    court: [['Nothing alarming.', 'We’ll reassess him every morning.'], ['It’s minor, but I’m not rushing anything.', 'Ice, rest, then we skate.'], ['He wanted to go back in. I said no.', 'A few days and he should be fine.'], ['The tests are reassuring.', 'You should see him back soon.'], ['He’s limping more than he admits.', 'I’m keeping him away from the rink as long as it takes.'], ['The swelling is already going down.', 'If he sleeps well and listens to me, it’ll go quickly.'], ['Nothing torn, nothing broken.', 'He’s in a bad mood. That’s a good sign.'], ['I’ve seen much worse this week.', 'He’ll ride the bike in the meantime.'], ['He asked me three times if he was playing tomorrow.', 'Three times no.']],
    moyen: [['The imaging confirmed what we feared.', 'I’ll keep you posted on his rehab.'], ['He’s going to miss a good stretch.', 'The return plan is already on paper.'], ['I’d rather have an extra week than a setback.', 'Plan your lineup without him.'], ['He’s taking the news well.', 'Rehab starts this week.'], ['No surgery, and that’s the good news.', 'The bad: there are no shortcuts.'], ['He’ll stay with the team during his rehab.', 'It keeps the mind busy.'], ['We’ll reassess at the halfway mark.', 'Until then, don’t ask me for an exact date.'], ['He’s had this before, in the same spot.', 'This time, we heal it completely.'], ['I found him at the gym an hour after the exam.', 'I sent him home.']],
    long: [['It’s serious, I won’t sugarcoat it.', 'We’re talking months, not weeks.'], ['I asked for a second opinion. It says the same thing.', 'Long-term injured reserve is the way to go.'], ['Morale matters as much as healing. Go see him.', 'I’ll send you updates at the key steps.'], ['His season is in jeopardy.', 'We’re not setting a return date for now.'], ['He didn’t say a word for five minutes.', 'His family arrives tomorrow. Give him some space.'], ['The surgeon is confident.', 'Me, I’ll be confident when he skates.'], ['We’ll rebuild this step by step.', 'Getting back into games is the last page of the plan.'], ['He already wants to know if he’ll be ready for camp.', 'I told him we’d start with stairs.']],
  };
  const COACH_DIT = [
    (p, ouvert) => [`I need someone to replace ${p.l}`, `Without ${nom(p)}, I have to rebuild my combinations.`, `Look on the farm${ouvert ? ' or call another GM' : ' or in free agency'}. I’ll take whoever you find me.`],
    (p, ouvert) => [`${p.l} is out: what do we do?`, `Losing ${p.l} right now is bad timing.`, ouvert ? 'I can patch things up for a week. After that, I need help.' : 'I can patch things up for a week. After that, I want to see a kid from the farm.'],
    p => [`A hole to fill`, `My lineup for tomorrow doesn’t work without ${p.l}.`, 'Do you have a kid ready to come up? I’d like to see him.'],
    p => [`My special teams take a hit`, `${p.l} played in every important situation.`, 'I’ll spread his minutes around, but don’t wait too long.'],
    p => [`I redid my board three times`, `With ${p.l}, everything fell into place. Without ${p.l}, there’s always a name missing.`, 'If you have an idea, my door is open.'],
    p => [`Life without ${p.l}`, 'The guys will roll up their sleeves for two or three games. It’s after that I’m worried about.', 'One more body would help me spread the load.'],
    (p, ouvert) => [`You don’t just replace ${p.l}`, 'I’m not asking for the same player. Just someone reliable.', ouvert ? 'A veteran at a low price would do.' : 'Someone from the farm would do.'],
    p => [`An opportunity for someone`, `${p.l}’s minutes are up for grabs. I have two guys who want them.`, 'I’ll try them. If it doesn’t work, I’ll come see you.'],
    p => [`My plan without ${p.l}`, 'I’m tightening up our game and shortening the bench.', 'That holds for a while. My best players will end up feeling it in their legs.'],
  ];
  const OFFRE = [
    p => [`Offer for ${p.l}`, `I’m interested in ${p.l}. Here’s what I’m ready to do.`],
    p => [`Want to talk about ${p.l}?`, `My scouts have been telling me about ${p.l} for a month. Look at my offer.`],
    p => [`${p.l}: I have something for you`, `I need a player like ${p.l}. I think the price is fair.`],
    p => [`About ${p.l}`, `Before someone else calls you about ${p.l}, here’s my proposal.`],
    p => [`Interested in ${p.l}`, `We know each other: I won’t waste your time. It’s about ${p.l}.`],
    p => [`${p.l}, ${p.l} again`, `My coach wrote ${p.l}’s name on the board and won’t erase it.`],
    p => [`An honest offer for ${p.l}`, 'No games, no ridiculous first offer. Here’s my real price.'],
    p => [`How attached are you to ${p.l}?`, `If the answer is “not that much,” read on.`],
    p => [`I watched ${p.l} play yesterday`, `I told myself ${p.l} would look good in my uniform. So I’m writing to you.`],
    p => [`Just in case, about ${p.l}`, `I know ${p.l} may not be available. It costs nothing to ask.`],
  ];
  const OFFRE_LIBRE = [['I have a proposal for you', 'I have a need to fill and maybe you do too. Take a look.'], ['Got two minutes?', 'I’m going around the league. Here’s an idea that could help us both.'], ['A trade idea', 'I played with my numbers all evening. This might interest you.'], ['A coffee and a proposal', 'I don’t have the coffee, but here’s the proposal.'], ['We could help each other', 'You have what I’m missing, and I think the reverse is true.'], ['I’m emptying my notebook', 'I had three trade ideas with you. Here’s the best one.'], ['Tell me if I’m dreaming', 'My assistant thinks it’s too generous. I’m sending it anyway.']];
  const FIN_OFFRE = ['Don’t wait too long: my offer won’t be there for long.', 'I have other teams to call back. Let me know.', 'Think about it, but not for two weeks.', 'If the numbers don’t work, answer me anyway.', 'Take the evening, not the week.', 'A yes would make me happy, a no would save me time.', 'I’m in my office until late.', 'My owner likes quick answers. So do I.', 'Go over it with your assistant and call me back.'];
  const MALHEUREUX = [['We need to talk', 'I’m not happy here anymore and I don’t want to hide it from you.', 'If nothing changes, I’d like you to look elsewhere for me.'], ['Do you have a moment?', 'I’ve been holding back for weeks. My role doesn’t suit me anymore.', 'I want to play. Here or somewhere else.'], ['I’d rather tell you to your face', 'I talked to my agent last night.', 'We’re wondering if my future is still here.'], ['Things aren’t good', 'I give everything in practice and I don’t see what comes next.', 'Tell me where I stand, otherwise find me another place.'], ['I need some air', 'I go home angry, and my family didn’t ask for that.', 'A fresh start would do us both good.'], ['I’ll be blunt', 'I signed here to play a role. I don’t recognize it anymore.', 'If you have a plan for me, I want to hear it. If not, help me move on.'], ['This isn’t a threat', 'I’ll keep playing hard, you have my word.', 'But if a team calls, pick up.']];
  const AGENT = [p => [`${p.l} extension`, 'My client’s contract expires at the end of the season.', 'We’d rather settle this early. Tell me when you want to sit down.'], p => [`${p.l}: what’s next`, `${p.l} loves the city and the room.`, 'That doesn’t mean he’ll sign at a discount. Let’s talk.'], p => [`Before the market opens`, 'Teams are going to call us this summer.', 'We’re giving you the first chance to get a deal done.'], p => [`${p.l} file`, 'My client wants to know where he fits in your plans.', 'A serious offer would settle the question.'], p => [`${p.l}’s contract is almost up`, `I’m not calling to apply pressure. I’m calling because ${p.l} keeps asking me for news.`, 'What do I tell him?'], p => [`A word about ${p.l}`, 'I compared his numbers to players who signed last summer.', 'I think we can find common ground.'], p => [`${p.l} and the future`, `${p.l} wants to play with a clear mind by spring.`, 'A contract settled early helps everyone.'], p => [`When are you free?`, `It’s about ${p.l}. Thirty minutes, a spreadsheet and some coffee.`, 'We don’t have to agree on the first try.']];
  const VU = [n => `${n} took over the game in the third period.`, n => `I came to see someone else, I left with ${n} on my mind.`, n => `${n} does the little things nobody notices.`, n => `${n}’s hands are already pro caliber.`, n => `I saw ${n} two nights in a row. He plays faster than everyone else.`, n => `${n} doesn’t make noise, but he’s always in the right place.`, n => `The whole bench was watching ${n} yesterday. I’d put him on your list.`, n => `I drove four hours for ${n}. No regrets.`, n => `${n} lost his battle, then went back and won it. I like that.`, n => `${n} has flaws. But not between the ears.`];
  const DOUTE = ['That’s my impression, not a guarantee.', 'I could be wrong, but not by much.', 'He still has a lot to learn.', 'If we wait too long, someone else will take him.', 'His junior coach speaks very highly of him.', 'I want to see him again before I commit.', 'My full report will follow.', 'He’s worth a second look.'];

  function assurer(S) { S.mail ||= []; S.courrier ||= { vu: {}, n: 0, entrevue: S.d, tuyau: S.d }; S.courrier.vu ||= {}; return S; }

  // Aux trente jours, le recruteur-chef fait le point sur les meilleurs espoirs, région par région
  const Po = () => typeof Potentiel !== 'undefined' ? Potentiel : require('./potentiel.js');
  function depistage(S) {
    if (S.ph !== 'season' || S.d < 14 || !S.classe?.length) return;
    const D = typeof Repechage !== 'undefined' ? Repechage : require('./draft.js'), rangs = D.rangs(S), corps = [['Here’s where we stand, region by region.', 'My monthly overview, one region at a time.', 'Here are the names that stand out from our trips.', 'The scouting staff took stock. Here’s our list.'][Math.floor(S.d / 30) % 4]];
    const dispo = S.classe.map(i => S.P[i]).filter(p => p.droits === undefined).sort((a, b) => rangs.get(a.i) - rangs.get(b.i));
    D.REGIONS.forEach((region, r) => {
      const l = dispo.filter(p => p.region === r).slice(0, 3);
      if (!l.length) return;
      corps.push(region.toUpperCase());
      for (const p of l) { const x = D.rapport(S, p); corps.push(`${p.f} ${p.l}, ${p.p}: potential ${Po().vu(S, p).long} (${x.potentiel}), ranked ${rangs.get(p.i)}${x.connu < .15 ? ', still not seen much' : ''}.`); }
    });
    poste(S, `dep:${S.yr}:${Math.floor(S.d / 30)}`, { dos: 'direction', de: 'Head scout', role: 'Scouting', suj: 'Scouting report by region', corps });
  }

  // La centrale de repêchage : à quoi ressemble la cuvée, et les cinq espoirs à surveiller
  const CUVEE = {
    garnie: ['A loaded draft class', 'It’s a big year: talent at the top and depth through the end of the 2nd round.', 'Other GMs know it: this year’s picks cost more, especially in the 2nd round.'],
    mince: ['A thin draft class', 'There aren’t many good players this year. After the first names, it drops off fast.', 'This year’s picks are going at a discount. An established player may be worth more.'],
    deuxRondes: ['Two good rounds, then nothing', 'The first two rounds are very good. After that, the pool dries up.', '2nd-round picks are worth a lot this year. From the 3rd on, they’re worth almost nothing.'],
    vedette: ['One star, then the rest', 'One player is well ahead of everyone. Behind him, it’s an ordinary year.', 'The first pick changes a team. The next ones, a lot less.'],
    profonde: ['No star, but plenty of depth', 'Nobody stands out at the top, but there are good players left very late.', 'Late picks gain value. Better to have several than just one very high.'],
    normale: ['An average draft class', 'A few big names at the top, a decent 1st round, then long-term bets.', 'Picks are going at the usual price.'],
  };
  const BULLETIN = [
    ['first look', 'Here’s our first read on the next draft. There’s a season left to play: things will move.'],
    ['the November update', 'Six more weeks of junior hockey, and we’re starting to see things clearly.'],
    ['midseason review', 'The world juniors are over and our scouts have toured the leagues.'],
    ['final list before the draft', 'This is our last update before the draft.'],
  ];
  const ACCENT = { gardiens: 'A rarity: several goalies are in the top 32.', defenseurs: 'It’s a year for defensemen: half of the top 32 play on the blue line.', attaquants: 'Few defensemen in the top 32. If you want one, be patient or move up.', centres: 'Lots of centers in the top 32.' };
  // Le mot du recruteur-chef : ce que la cuvée change pour ce club-ci
  function pourToi(S, D, x) {
    const rangs = D.rangs(S), l = [...rangs].sort((a, b) => a[1] - b[1]).map(([i]) => S.P[i]), rg = n => n === 1 ? '1st' : `${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(n)}`, dit = p => `${nom(p)} (${p.p}, ${rg(rangs.get(p.i))})`, out = [];
    // La relève : la position la moins garnie chez les 23 ans et moins
    const GROUPES = [['centers', ['C'], 2], ['wingers', ['LW', 'RW'], 3], ['defensemen', ['D'], 3], ['goalies', ['G'], 1]];
    const releve = S.P.filter(p => p.age <= 23 && (p.t === S.me || (p.t === -4 && p.ferme === S.me) || (p.t === -3 && p.droits === S.me)));
    const [quoi, postes] = GROUPES.map(g => [...g, releve.filter(p => g[1].includes(p.p)).reduce((n, p) => n + Math.max(0, (p.pot || 0) - 70), 0) / g[2]]).sort((a, b) => a[3] - b[3])[0];
    // Où on choisirait si la saison finissait aujourd'hui
    const T = Eng.table(S), n = T.length, miens = (S.choix || []).filter(c => c.an === S.yr && c.ronde === 1 && c.t === S.me).map(c => n - T.findIndex(q => q.t === c.orig)).sort((a, b) => a - b);
    const deux = (S.choix || []).filter(c => c.an === S.yr && c.ronde === 2 && c.t === S.me).length;
    if (!miens.length) out.push(`You don’t have a 1st-round pick${deux ? `, but you have ${deux} in the 2nd` : ', or a 2nd'}.`);
    let vise = miens[0] ?? (deux ? 40 : null);
    if (S.r >= 12 && miens.length) out.push(`If the season ended today, you’d pick ${miens.map(k => k === 1 ? '1st' : `around ${rg(k)}`).join(' and ')}.`);
    else if (S.r < 12) vise = miens.length ? 16 : vise;
    const portee = vise === null ? [] : l.slice(Math.max(0, vise - 4), vise + 9), bon = portee.filter(p => postes.includes(p.p)).slice(0, 2);
    out.push(`Your pipeline is mostly short on ${quoi}. ${bon.length ? `${S.r < 12 ? 'In the middle of the 1st round' : 'Within your reach'}: ${bon.map(dit).join(' and ')}.` : vise === null ? 'You’d need a higher pick to fix that.' : `Nothing obvious at that position at your spot${portee.length ? `. The best name in that range: ${dit(portee[Math.min(3, portee.length - 1)])}` : ''}.`}`);
    // Là où nos dépisteurs ne sont pas d'accord avec la centrale
    const vus = l.slice(0, 96).filter(p => D.connu(S, p) >= .35);
    if (vus.length >= 6) {
      const notre = [...vus].sort((a, b) => D.rapport(S, b).estime - D.rapport(S, a).estime), ecart = notre.map((p, k) => [p, vus.indexOf(p) - k]).sort((a, b) => b[1] - a[1])[0];
      if (ecart[1] >= 3) out.push(`We disagree with Central Scouting on ${dit(ecart[0])}: our scouts have him higher than that.`);
    }
    const flou = l.slice(0, Math.max(5, vise ?? 5)).filter(p => D.connu(S, p) < .15), lieux = (typeof Depistage !== 'undefined' ? Depistage : require('./depistage.js')).LIEUX, parLieu = {};
    for (const p of flou) (parLieu[p.lieu] ||= []).push(p);
    const [lieu, qui] = Object.entries(parLieu).sort((a, b) => b[1].length - a[1].length)[0] || [];
    if (qui) out.push(`${qui.length > 1 ? `We don’t know enough about ${qui.length} of the top prospects, all in ${lieux[lieu].ville}` : `We don’t know enough about ${nom(qui[0])}, in ${lieux[lieu].ville}`}. Send a scout there.`);
    return out;
  }
  function centrale(S) {
    const D = typeof Repechage !== 'undefined' ? Repechage : require('./draft.js'), x = S.centrale;
    if (S.ph !== 'season' || x?.yr !== S.yr || !S.classe || S.courrier.vu[`cen:${S.yr}:${x.n}`]) return;
    const [quand, intro] = BULLETIN[x.n - 1], [titre, lecture, marche] = CUVEE[x.type], rg = n => n === 1 ? '1st' : `${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(n)}`;
    const lu = x.avant && x.avant !== x.type ? `We’re revising our read. ${lecture}` : x.avant ? `Our read still holds. ${lecture}` : lecture;
    const debut = [intro, lu, ...(x.pos ? [ACCENT[x.pos]] : [])], top = x.top.map(([i, avant], n) => ({ i, nom: nom(S.P[i]), pos: S.P[i].p, proj: D.projection(S.P[i]), avant, rang: n + 1 }));
    const chute = x.chute.length ? [`${x.chute.length > 1 ? 'Out of' : 'Out of'} the top 5: ${x.chute.map(([i, r]) => `${nom(S.P[i])} (${rg(r)})`).join(', ')}.`] : [], toi = [marche, ...pourToi(S, D, x)];
    const revise = x.n === 1 || (x.avant && x.avant !== x.type);
    poste(S, `cen:${S.yr}:${x.n}`, { dos: 'direction', de: 'Central Scouting', role: 'Prospect rankings', cuvee: { debut, top, chute, toi }, suj: `${2026 + S.yr} draft class: ${revise ? titre.charAt(0).toLowerCase() + titre.slice(1) : quand}`,
      corps: [...debut, ...top.map(t => `${t.rang}. ${t.nom}, ${t.pos}: ${t.proj}.`), ...chute, ...toi] });
  }

  /* Le plafond salarial : la ligue annonce celui de l'an prochain à la fin de la saison régulière, puis rappelle les règles au premier match */
  function plafonds(S) {
    const C = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js'), N = typeof Negociation !== 'undefined' ? Negociation : require('./negotiation.js');
    if (!S.plafonne) return;
    const M = v => `$${(v / 1000).toLocaleString('en-US', { maximumFractionDigits: 1 })}M`, saison = an => `${2025 + an}-${String(26 + an).slice(-2)}`, ligue = { dos: 'ligue', de: 'League office', role: 'Salary cap' };
    const fin = S.ph === 'season' ? S.r >= S.sched.length - 8 : S.ph === 'playoffs' || S.ph === 'done';
    if (fin) {
      const an = S.yr + 1; C.fixerPlafond(S, an);
      const p = C.plafond(an, S), avant = C.plafond(S.yr, S), h = (p / avant - 1) * 100, eng = N.engage(S, 1), n = Eng.roster(S, S.me).filter(x => x.k?.an > 1 || x.k?.prol).length;
      poste(S, `plaf:${an}`, { ...ligue, suj: `${saison(an)} cap: ${M(p)}`, corps: [
        `The salary cap will go from ${M(avant)} to ${M(p)} next season, an increase of ${h.toFixed(1)}%. The floor will be ${M(C.plancher(an, S))}.`,
        h >= 6 ? 'That’s a big jump: teams will have money, and free agents will cost more this summer.' : h < 3.5 ? 'That’s a small bump: tight teams will have to clear money this summer.' : 'That’s about what teams expected.',
        `On your side: ${n} player${(n !== 1 ? 's' : '')?'s':''} already under contract for ${M(eng)}. ${eng > p ? `You’re over by ${M(eng - p)}: you’ll need to make room.` : `You have ${M(p - eng)} left to complete your team.`}`] });
    } else if (S.ph === 'season' && S.r <= 2) {
      const p = C.plafond(S.yr, S), bas = C.plancher(S.yr, S), masse = C.masse(S, S.me), e = C.espace(S, S.me);
      poste(S, `plafd:${S.yr}`, { ...ligue, suj: `${saison(S.yr)} season: ${M(p)} cap`, corps: [
        `This season, the cap is ${M(p)}${S.yr > 1 ? `, up from ${M(C.plafond(S.yr - 1, S))} last year` : ''}. The floor is ${M(bas)}, and a player can earn at most ${M(C.maximum(S.yr, S))}.`,
        `Your payroll: ${M(masse)}. ${e < 0 ? `You’re over by ${M(-e)}.` : `Your cap space: ${M(e)}.`}`,
        masse < bas ? 'You’re below the floor: add players.' : e < 0 ? 'You need to clear money.' : e < 2500 ? 'It’s tight: an injury or a recall could jam you up.' : e < 8000 ? 'That’s a comfortable margin for injuries and the deadline.' : 'You have room to add a very good player.'] });
    }
  }

  // Regarde la partie et dépose les messages qui manquent. Sans effet s'il n'y a rien de neuf.
  function relever(S) {
    assurer(S);
    const avant = S.courrier.n, c = S.courrier, an = S.yr, moi = S.teams[S.me];
    rangerPartis(S); depistage(S); centrale(S); plafonds(S);
    // Un message d'information de plus de deux semaines ne compte plus comme non lu
    for (const m of S.mail) if (!m.lu && !attend(S, m) && (m.yr !== S.yr || Eng.auj(S) - m.d > 14)) m.lu = true;
    // Le médecin écrit quand le retour d'un de tes joueurs bouge beaucoup
    for (const p of eff(S)) if (p.inj && p.bil && Math.abs(p.bil.d) >= 7) poste(S, `bil:${an}:${p.i}:${p.bil.j}`, { dos: 'medical', de: medecin(S), role: 'Medical staff', joueur: p.i, suj: `${p.bil.d < 0 ? 'Good news' : 'Behind'}: ${p.l}`,
      corps: [p.bil.d < 0 ? tour(S, 'bilp', [`${p.f} ${p.l} is recovering faster than expected: about ${Eng.duree(-p.bil.d)} gained.`, `${p.f} ${p.l} passed all my tests this morning. That gains us about ${Eng.duree(-p.bil.d)}.`, `I’ve rarely seen anyone heal this fast. ${p.f} ${p.l} is about ${Eng.duree(-p.bil.d)} ahead of schedule.`]) : tour(S, 'biln', [`${p.f} ${p.l}’s recovery is slowing down: add about ${Eng.duree(p.bil.d)}.`, `${p.f} ${p.l} felt pain while skating. Add about ${Eng.duree(p.bil.d)}.`, `I was hoping for better from ${p.f} ${p.l}’s latest exams. Count on about ${Eng.duree(p.bil.d)} more.`]), `Return now expected in ${Eng.duree(p.inj)}.`] });
    // Un de tes jeunes change de trajectoire : ton recruteur te le dit
    for (const p of S.P) if (p.reval && p.reval.age === p.age && (p.t === S.me || (p.t === -4 && p.ferme === S.me) || (p.t === -3 && p.droits === S.me))) poste(S, `reval:${p.i}:${p.age}`, { dos: 'direction', de: 'Head scout', role: 'Scouting', joueur: p.i, suj: `${p.reval.d > 0 ? 'He’s breaking out' : 'He’s leveling off'}: ${p.l}`,
      corps: [p.reval.d > 0 ? `${p.f} ${p.l} has taken a big step. ${p.reval.m ? p.reval.m + ' ' : ''}I’m raising his potential.` : `I have to be honest: ${p.f} ${p.l} isn’t progressing as planned anymore. ${p.reval.m ? p.reval.m + ' ' : ''}I’m lowering his potential.`] });
    if (S.obj) poste(S, `obj:${an}`, { dos: 'proprio', de: 'Owner’s office', role: moi.city, suj: 'Season goal', corps: (typeof Rentree !== 'undefined' ? Rentree : require('./rentree.js')).attendue(S) ? [`For this season, I hope for one thing: ${S.obj.texte.toLowerCase()}.`, 'The press is waiting for you before the first game. You are the one who announces the goal. I will judge you on what you say.'] : [`This season, the instructions fit in one sentence: ${S.obj.texte.toLowerCase()}.`, 'I don’t meddle in your decisions. I judge them in the standings and in the stands.'] });

    { const x = (typeof Vision !== 'undefined' ? Vision : require('./vision.js')).suivi(S); if (x && S.vision.an === an) poste(S, `obj:v${an}`, { dos: 'proprio', de: 'Owner’s office', role: moi.city, suj: 'My three-year vision', corps: [x.dire, x.but, 'You can discuss it with me during the first ten games, in Office, My team.'] }); }

    for (const o of S.offres || []) {
      const t = S.teams[o.de], p = o.veut != null ? S.P[o.veut] : null, cle = `offre:${an}:${o.id}`;
      if (c.vu[cle]) continue;
      const [suj, mot] = o.contre ? ['Re: your offer', 'I looked at what you’re proposing. Here’s what I need to sign.'] : p ? tour(S, 'offre', OFFRE)(p) : tour(S, 'libre', OFFRE_LIBRE);
      poste(S, cle, { dos: 'echange', de: nomDG(o.de, S), role: `${t.city} ${t.nick}`, eq: o.de, offre: o.id, termes: termes(S, o), suj, corps: [mot, tour(S, 'fin', FIN_OFFRE)] });
    }

    for (const m of S.majeurs || []) {
      const p = S.P[m.i];
      if (!p) continue;
      const blessure = p.inj > 0 && /bless/i.test(`${m.genre} ${m.texte}`);
      const cle = `maj:${an}:${m.d}:${m.i}:${m.genre}`;
      // La décision de la ligue a déjà son courriel, avec ses raisons
      if (m.genre === 'Suspension' && [`susp:${S.yr}:${m.d}:${m.i}`, `susp:${S.yr}:${m.d}:${m.i}:1`].some(k => c.vu[k])) continue;
      if (!c.vu[cle]) poste(S, cle, blessure
        ? (() => { const g = p.inj < 10 ? 'court' : p.inj < 40 ? 'moyen' : 'long', [avis, suite] = tour(S, g, MEDECIN_DIT[g]); return { dos: 'medical', de: medecin(S), role: 'Medical staff', joueur: p.i, suj: `${tour(S, 'sujmed', ['Summary', 'Infirmary', 'Medical report', 'News from the clinic'])}: ${p.l}, ${Eng.duree(p.inj)}`, corps: [tour(S, 'intro', ['Diagnosis: ', 'The exams say: ', 'I have the results in hand: ', 'Here’s what we found: ', 'I just left the exam room: ', 'It’s confirmed: ', 'In short: ']) + m.texte, avis, suite] }; })()
        : { dos: 'ligue', de: m.genre === 'Record' ? 'Statistics department' : 'League office', role: 'League', joueur: p.i, suj: `${m.genre}: ${p.l}`, corps: [m.texte] });
      // L'entraîneur n'écrit pas à chaque blessure : une fois aux dix jours, et jamais pour un court repos que ton adjoint a déjà réglé
      if (blessure && Eng.ovr(p) >= 75 && !c.vu[`coach:${an}:${m.d}:${m.i}`] && (depuis(S, c.renfort) < 10 || (S.adjointBlesses && p.inj < 14))) c.vu[`coach:${an}:${m.d}:${m.i}`] = 1;
      else if (blessure && Eng.ovr(p) >= 75 && !c.vu[`coach:${an}:${m.d}:${m.i}`]) { c.renfort = S.d; const [suj, a, b] = tour(S, 'coach', COACH_DIT)(p, (typeof Trade !== 'undefined' ? Trade : require('./trade.js')).ouvert(S)); poste(S, `coach:${an}:${m.d}:${m.i}`, { dos: 'direction', de: nomCoach(S), role: Entr.titre(Entr.coach(S)), joueur: p.i, suj, corps: [a, b] }); }
    }

    for (const p of eff(S)) {
      if (p.demande && !c.vu[`dem:${an}:${p.i}`]) { const [suj, a, b] = tour(S, 'dem', MALHEUREUX); poste(S, `dem:${an}:${p.i}`, { dos: 'direction', de: nom(p), role: 'Player', joueur: p.i, mien: true, suj, corps: [a, b] }); }
    }

    // Un joueur annoncé disponible, ou dont le nom circule, finit par écrire
    const inquiets = [...(S.bloc || []), ...(S.dl?.yr === S.yr ? S.dl.convoites.map(x => x.i) : [])];
    for (const i of inquiets) {
      const p = S.P[i], cle = `inq:${an}:${i}`;
      if (!p || p.t !== S.me || p.demande || c.vu[cle]) continue;
      const [suj, a, b] = tour(S, 'inq', [['Is it true, what they’re saying?', 'My name is everywhere.', 'If you want to trade me, I’d like to hear it from you.'], ['Can we talk?', 'My family is asking me questions.', 'Am I staying or not?'], ['I’ve heard rumors', 'The guys in the room are asking me about it.', 'Tell me where I stand.'], ['Should I unpack my boxes?', 'We just finished moving in.', 'I’d like to know if it was worth it.'], ['My phone won’t stop', 'Even my cousin asked me where I was headed.', 'I’d like to have an answer for him.'], ['Tell me first', 'I know the business. I won’t get mad.', 'I just don’t want to hear it on the radio.']]);
      poste(S, cle, { dos: 'direction', de: nom(p), role: 'Player', joueur: i, parler: true, suj, corps: [a, b] });
    }

    // Un agent à la fois écrit pour un contrat qui se termine
    if (S.ph === 'season' && !plein(S) && depuis(S, c.agent) >= 14) {
      const p = eff(S).filter(p => p.k && p.k.an === 1 && !p.k.prol && !c.vu[`agent:${an}:${p.i}`]).sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0];
      if (p) { c.agent = S.d; const [suj, x, y] = tour(S, 'agent', AGENT)(p); poste(S, `agent:${an}:${p.i}`, { dos: 'agent', de: `${nom(p)}’s agent`, role: 'Agent', joueur: p.i, nego: true, mien: true, suj, corps: [x, y] }); }
    }

    if (S.ph === 'season' && !plein(S) && S.classe?.length && depuis(S, c.tuyau) >= 18) {
      c.tuyau = S.d;
      const p = S.P[pick(S.classe.slice(0, 20))], qui = pick(S.scouts).nom;
      if (p && !c.vu[`tuyau:${an}:${p.i}`]) poste(S, `tuyau:${an}:${p.i}`, { dos: 'direction', de: qui, role: 'Scout', joueur: p.i, suj: `${tour(S, 'sujvu', ['A name to watch', 'Seen last night', 'Remember this name', 'My favorite of the week', 'This one is changing my mind', 'A note for the draft', 'An evening in the stands'])}: ${p.l}`, corps: [tour(S, 'vu', VU)(nom(p)), tour(S, 'doute', DOUTE)] });
    }

    if (S.ph === 'season' && !plein(S) && depuis(S, c.entrevue) >= [22, 15, 9][S.dose ?? 1] && !(S.niv && (typeof Niveaux !== 'undefined' ? Niveaux : require('./niveaux.js')).delegue(S, 'med'))) {
      c.entrevue = S.d;
      const { n, joueur } = choisirEntrevue(S), [j, media] = pick(Eng.anglophone(S) ? JOURNALISTES_EN : JOURNALISTES), dit = x => x.replaceAll('{joueur}', joueur ? nom(joueur) : 'your player');
      poste(S, `ent:${an}:${S.d}`, { dos: 'media', de: j, role: media, entrevue: n, fin: S.d + DUREE_ENTREVUE, suj: dit(ENTREVUES[n][0]), corps: [tour(S, 'abord', ['Would you have five minutes for me?', 'I’m filing my story tonight. One question?', 'You’re on live in ten minutes.', 'Straight answer, if you don’t mind.', 'I have a question everyone is asking.']), dit(ENTREVUES[n][1].replace('Gaétan Roy', nomCoach(S)))] });
    }
    textes(S);
    livrer(S);
    echeances(S);
    return c.n !== avant;
  }

  /* ---------- Les délais : un message sans réponse finit par tomber ---------- */
  const DELAIS = { options: 7, choix: 7, nego: 14 };
  const relationPresse = (S, qui) => S.journalistes?.[qui] || 0;
  const climatPresse = n => n >= 4 ? 'very good' : n >= 1.5 ? 'good' : n > -1.5 ? 'neutre' : n > -4 ? 'froide' : 'on the rocks';
  // Chaque journaliste se souvient. Très froissé, il écrit ; très bien traité, il te donne un coup de pouce
  function noterPresse(S, m, delta) {
    const n = Math.max(-8, Math.min(8, relationPresse(S, m.de) + delta)), P = typeof News !== 'undefined' ? News : require('./news.js');
    (S.journalistes ||= {})[m.de] = n;
    if (n <= -4) {
      S.fans = borne((S.fans ?? 55) - 3); S.journalistes[m.de] = n + 2.5;
      P.publier(S, { genre: 'Column', titre: `${m.de}: “The GM is hiding”`, corps: [`On ${m.role}, ${m.de} slams the silence from ${S.teams[S.me].city}’s front office.`, 'Fans are starting to ask questions.'] });
    } else if (n >= 4) {
      S.fans = borne((S.fans ?? 55) + 2); S.journalistes[m.de] = n - 2.5;
      P.publier(S, { genre: 'Column', titre: `${m.de} praises the transparency in ${S.teams[S.me].city}`, corps: [`“A GM who answers changes everything,” writes ${m.de}.`] });
    }
  }
  const journalistes = S => Eng.anglophone(S) ? JOURNALISTES_EN : JOURNALISTES;
  const toucherPresse = (S, qui, media, x) => noterPresse(S, { de: qui, role: media }, x);
  function echeances(S) {
    for (const m of S.mail) {
      if (m.etat !== 'recu') continue;
      const genre = m.entrevue != null ? 'entrevue' : m.options ? 'options' : m.choix ? 'choix' : m.nego ? 'nego' : null;
      if (!genre) continue;
      // Les messages déjà là au moment de la mise à jour reçoivent un délai complet
      m.fin ??= S.d + DELAIS[genre];
      if (!(S.d > m.fin || (genre !== 'nego' && m.yr !== S.yr))) continue;
      m.etat = 'expire';
      if (m.bruit != null) { m.suite = 'The story died on its own.'; continue; }
      if (m.retr) { m.suite = Fin().echu(S, m); continue; }
      if (m.appel) { m.suite = 'Without an appeal, the ruling stands.'; const p = S.P[m.joueur]; if (p.susp?.etat === 'choix') delete p.susp; continue; }
      if (m.yr !== S.yr) continue;
      const p = m.joueur != null ? S.P[m.joueur] : null;
      if (genre === 'entrevue') { m.suite = `${m.de} never got an answer and takes it badly.`; noterPresse(S, m, -2); }
      else if (genre === 'nego') {
        if (!p || p.t !== S.me) continue;
        const Ng = typeof Negociation !== 'undefined' ? Negociation : require('./negotiation.js'), g = Ng.agent(p);
        (S.agents ||= {})[g.nom] = Math.max(-10, (S.agents[g.nom] || 0) - g.rancune); p.moral = borne((p.moral ?? 70) - 4);
        m.suite = 'The agent got the message. The relationship cools.';
      } else {
        for (const x of eff(S)) if (m.pour == null || x.i === m.pour) x.moral = borne((x.moral ?? 70) - (m.pour == null ? 2 : 5));
        m.suite = m.pour == null ? 'With no answer, the group is left wondering.' : 'With no answer, he feels ignored.';
      }
    }
  }

  const choix = m => ENTREVUES[m.entrevue][2].map(x => x[0]);
  // Ce que chaque réponse change, dans l'ordre des boutons ; null quand le message n'en dit rien
  function effets(S, m) {
    const V = typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js');
    if (m.ind) return m.ind;
    if (m.entrevue != null) return ENTREVUES[m.entrevue][2].map(([, fans, conf, moral]) => V.indice({ fans, conf, moral }));
    return (m.options || []).map(([, moral]) => typeof moral === 'number' ? V.indice(m.pour == null ? { moral } : { joueur: S.P[m.pour], lui: moral }) : null);
  }
  // Répond à une demande d'entrevue ; n = -1 la décline
  const Fin = () => typeof Retraite !== 'undefined' ? Retraite : require('./retraite.js');
  function repondre(S, id, n) {
    const m = S.mail.find(m => m.id === id);
    if (m?.retr) return m.etat === 'recu' && m.options[n] ? Fin().repondre(S, m, n) : null;
    if (m?.options && m.etat === 'recu' && m.options[n]) {
      if (m.bruit != null) { m.etat = 'repondu'; m.reponse = m.options[n][0]; return m.suite = (typeof Bruit !== 'undefined' ? Bruit : require('./bruit.js')).repondre(S, m, n); }
      if (m.appel) { m.etat = 'repondu'; m.reponse = m.options[n][0]; return m.suite = (typeof Discipline !== 'undefined' ? Discipline : require('./discipline.js')).repondre(S, m, n); }
      // Un joueur : son moral à lui. L'entraîneur : celui du groupe
      const [ton, moral, suite] = m.options[n];
      for (const p of eff(S)) if (m.pour == null || p.i === m.pour) p.moral = borne((p.moral ?? 70) + moral);
      m.etat = 'repondu'; m.reponse = ton; m.suite = `“${suite}”`;
      return m.suite;
    }
    if (!m || m.entrevue == null || m.etat !== 'recu') return null;
    if (n < 0) { m.etat = 'decline'; m.suite = 'Request declined.'; noterPresse(S, m, -.5); return m.suite; }
    const [ton, fans, conf, moral, suite] = ENTREVUES[m.entrevue][2][n];
    S.fans = borne((S.fans ?? 55) + fans); S.confiance = borne((S.confiance ?? 60) + conf);
    for (const p of eff(S)) p.moral = borne((p.moral ?? 70) + moral);
    m.etat = 'repondu'; m.reponse = ton; m.suite = suite; noterPresse(S, m, 1);
    if (m.entrevue === 0 && n === 0) (typeof Suites !== 'undefined' ? Suites : require('./suites.js')).declaration(S, ton, m.de, m.role);
    return suite;
  }

  /* Répondre à l'agent sans ouvrir la négociation : annoncer qu'il n'y aura pas d'offre, ou remettre à plus tard. */
  const SUITES = {
    non: { moral: -12, dit: 'There won’t be an offer from us.', agent: ['At least it’s clear. My client will look elsewhere.', 'Noted. He’ll take it personally, I’m warning you.', 'Thanks for being straight. See you on the open market.'] },
    tard: { moral: -3, dit: 'We’ll talk about it later.', agent: ['All right, but don’t wait too long.', 'I’ll pass it on. He’d like to know before the end of the season.', 'Very well. The phone line stays open.'] },
  };
  function prolongation(S, id, choix) {
    const m = S.mail.find(m => m.id === id), x = SUITES[choix], p = m && S.P[m.joueur];
    if (!x || !m.nego || m.etat !== 'recu' || !p || p.t !== S.me) return null;
    p.moral = borne((p.moral ?? 70) + x.moral);
    m.etat = 'repondu'; m.reponse = x.dit; m.suite = `“${x.agent[(S.d + m.id) % x.agent.length]}”`;
    return m.suite;
  }

  /* Faire une offre, c'est répondre à l'agent : sa demande de prolongation ne réclame plus rien. */
  function offreFaite(S, i, msgs = []) {
    const offre = msgs.filter(x => x[0]).at(-1)?.[1];
    for (const m of S.mail || []) if (m.nego && m.joueur === i && m.etat === 'recu') { m.etat = 'repondu'; m.offert = 1; m.reponse = offre || ''; m.suite = ''; }
  }

  const ouvert = m => m.etat !== 'archive' && m.etat !== 'supprime';
  const nonLus = S => (S.mail || []).filter(m => !m.lu && m.etat !== 'archive' && m.etat !== 'supprime').length;

  // Ce qui attend une réponse de ta part : le seul compte qui mérite un chiffre
  const attend = (S, m) => m.etat === 'recu' && (m.entrevue != null || !!m.options || !!m.choix || m.vrai !== undefined
    || (!!m.nego && S.P[m.joueur]?.t === S.me && !S.offresK?.[m.joueur]) || (m.offre != null && (S.offres || []).some(o => o.id === m.offre)));
  const aRepondre = S => (S.mail || []).filter(m => attend(S, m) && ouvert(m)).length;
  // Jours qu'il reste pour répondre, ou null s'il n'y a pas de délai
  const reste = (S, m) => { const fin = m.offre != null ? (S.offres || []).find(o => o.id === m.offre)?.fin : m.fin; return attend(S, m) && fin != null ? Math.max(0, fin - S.d) : null; };

  // Le rapport de progression, aux deux mois
  function developpement(S, suj, corps) {
    assurer(S);
    return poste(S, `dev:${S.yr}:${S.d}`, { dos: 'direction', de: 'Your assistant', role: 'Development', suj, corps });
  }

  // Le compte rendu de l'adjoint quand il a remplacé les absents à ta place
  function adjoint(S, fait) {
    assurer(S);
    const nom = i => `${S.P[i].f} ${S.P[i].l}`;
    const N = typeof News !== 'undefined' ? News : require('./news.js'), premier = fait.lignes[0], qui = premier ? S.P[premier.i].l : '', n = fait.lignes.length;
    const suj = !premier ? 'Long-term injured reserve' : n > 1 ? N.varie(S, 'adjN', [`${qui} and ${n - 1} other${n > 2 ? 's' : ''}: replaced`, `${n} out, ${n} solutions`, 'The lineup is full']) : premier.par == null ? `${qui} is out: a fill-in` : N.varie(S, 'adj1', [`${S.P[premier.par].l} takes ${qui}’s spot`.replace(/de (?=[AEIOUYÉÈÊÎÔ])/, 'd’'), `${qui} is out: ${S.P[premier.par].l} plays`, `${S.P[premier.par].l} joins the lineup`]);
    const corps = fait.lignes.map(x => x.par == null ? `${nom(x.i)}: a farm team player fills in for one game.${fait.raison ? ` ${fait.raison}` : ''}` : `${nom(x.i)} → ${nom(x.par)}${fait.rappels.includes(x.par) ? ' (recalled)' : ''}.`);
    if (fait.ltir.length) corps.push(`On long-term injured reserve: ${fait.ltir.map(nom).join(', ')}.`);
    return poste(S, `adj:${S.yr}:${S.d}`, { dos: 'direction', de: 'Your assistant', role: 'Front office', suj, corps });
  }

  // Ce que contient une offre, en mots : le courriel le garde même quand l'offre n'existe plus
  function termes(S, o) {
    const D = typeof Repechage !== 'undefined' ? Repechage : require('./draft.js'), l = x => x == null ? [] : [x];
    const mots = (js, cs) => [...js.map(i => `${S.P[i].f} ${S.P[i].l}`), ...cs.map(id => D.enPhrase(S, D.parId(S, id)))].join(', ') || 'rien';
    return { fin: o.fin, toi: o.lot ? mots(o.lot.miens, o.lot.cm) : mots(l(o.veut), l(o.cm)), eux: o.lot ? mots(o.lot.leurs, o.lot.cl) : mots(l(o.donne), l(o.cl)) };
  }
  // Un joueur au ballottage qui aiderait le club : l'adjoint prévient tout de suite
  function ballottage(S, p, x) {
    assurer(S);
    const f = S.P[x.faible];
    const v = S.teams[p.t].city, qui = `${p.p}, ${((n,m)=>n+" "+(+n===1?m:m+"s"))(p.age,'yr')}, ${Eng.ovr(p)} OVR`, corps = [tour(S, 'bal', [`${v} just put ${p.f} ${p.l} on waivers: ${qui}.`, `I didn’t expect to see this name: ${v} puts ${p.f} ${p.l} on waivers (${qui}).`, `${p.f} ${p.l} is on waivers. ${v} has no room left for him (${qui}).`, `Look at ${v}’s list this morning: ${p.f} ${p.l} is on it, ${qui}.`]), tour(S, 'balq', [`He’d be better than ${f.f} ${f.l} (${Eng.ovr(f)}), and his salary fits under your cap.`, `I’d put him ahead of ${f.f} ${f.l} (${Eng.ovr(f)}). We have the cap space.`, `For us, he’d be an upgrade on ${f.f} ${f.l} (${Eng.ovr(f)}), and he fits under the cap.`])];
    if (x.plein) corps.push('Your roster is full: you need to free up a spot first.');
    return poste(S, `bal:${S.yr}:${S.d}:${p.i}`, { dos: 'direction', de: 'Your assistant', role: 'Front office', suj: `Waivers: ${p.f} ${p.l}`, corps, joueur: p.i, bal: true });
  }

  // Un avis de l'adjoint, une seule fois par clé
  function avis(S, cle, suj, corps, joueur, plus) { assurer(S); return poste(S, cle, { dos: 'direction', de: 'Your assistant', role: 'Front office', suj, corps, ...(joueur !== undefined ? { joueur } : {}), ...plus }); }

  return { plein, suivre: (S, o, suj, t) => { assurer(S); return suivre(S, o, suj, t); }, poste: (S, cle, m) => { assurer(S); return poste(S, cle, m); }, termes, MEDECIN, medecin, effets, avis, ballottage, journalistes, toucherPresse, choix, adjoint, developpement, aRepondre, attend, offreFaite, reste, relationPresse, climatPresse, dg: (S, t, suj, texte, offre) => { assurer(S); const o = (S.offres || []).find(o => o.id === offre); const Ca = typeof Carriere !== 'undefined' ? Carriere : require('./carriere.js'); return poste(S, `dg:${S.yr}:${S.d}:${t}:${suj}`, { dos: 'echange', de: Ca.nomDG(t, S), role: `GM, ${S.teams[t].city}`, eq: t, suj, corps: [`“${texte}”`], ...(offre !== undefined ? { offre } : {}), ...(o ? { termes: termes(S, o) } : {}) }); }, signale: (S, i, texte) => { assurer(S); const p = S.P[i]; return poste(S, `sig:${S.yr}:${S.d}:${i}`, { dos: 'agent', de: `${nom(p)}’s agent`, role: 'Agent', joueur: i, suj: `Answer for ${p.l}`, corps: [texte] }); }, nomDG, assurer, relever, repondre, prolongation, choix, ouvert, nonLus };
})();
if (typeof module !== 'undefined') module.exports = Courrier;
