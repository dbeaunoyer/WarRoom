/* Fabriqué par outils/anglais.js à partir de src/repliques.js : ne pas modifier ici. */
/* Ce que les joueurs et toi vous dites en tête-à-tête : beaucoup de phrases, bâties sur de vrais faits,
   et une mémoire du club pour ne pas réentendre la même. Aucun accès à la page.
   Une phrase est un texte, ou une fonction des faits qui rend une chaîne vide quand le fait manque. */
const Repliques = (() => {
  const MEMOIRE = 150;
  // Son problème, dans ses mots. « tous » : bâti sur les faits, bon pour n'importe quel caractère.
  const LUI = {
    depart: {
      tous: [x => x.pj ? `I’ve been thinking about it for ${((n,m)=>n+" "+(+n===1?m:m+"s"))(x.pj,'game')}. I want out.` : '', 'My request still stands. I’m waiting for news.', x => x.rang > 20 ? `${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(x.rang)} in the standings… You can see why I want out.` : ''],
      competiteur: ['You know it: I want out. I want to play to win.', 'We’re both wasting our time. Find me a team.', 'I haven’t changed my mind. I don’t change my mind often.'],
      sensible: ['It’s not easy to say, but I don’t belong here anymore.', 'I tried, I swear. I need to leave.', 'I’ve been sleeping badly for weeks. Something has to change.'],
      veteran: ['We’re both adults. I want to finish this somewhere else.', 'I won’t make waves. But I want to leave.', 'I don’t have a hundred seasons left. I want to choose them well.'],
      jeune: ['I think it’d be better for me to go somewhere else.', 'My agent talked to you, right? I want to leave.', 'I don’t have a chance here. Somewhere else, maybe I do.'],
      egal: ['You know it: I want to leave.', 'Nothing against you. I just want to be traded.', 'Have you had any calls about me?'],
    },
    promesse: {
      tous: [x => x.gage?.type === 'role' && x.gage.joues ? `${x.gage.tenus} game${(x.gage.tenus !== 1 ? 's' : '')?'s':''} out of ${x.gage.joues} in the role you promised. I’m keeping count.` : '', x => x.gage?.type === 'gagner' && x.gage.joues ? `${x.gage.tenus} win${(x.gage.tenus !== 1 ? 's' : '')?'s':''} since your promise. You need ten.` : '', x => x.gage?.type === 'contrat' ? `You have ${x.gage.reste} game${(x.gage.reste !== 1 ? 's' : '')?'s':''} left for my contract. My agent is waiting for your call.` : '', 'I haven’t told the others. But I’m counting the games.', 'You gave me your word. I’m doing my part.', 'I’m patient. Not forever, but I’m patient.', 'My agent keeps asking where things stand. I tell him to wait.', 'We shook hands on it. To me, that means something.', 'I didn’t put any pressure on you this week. Did you notice?'],
      competiteur: ['You made me a promise. I’m counting the games.', 'I’m doing my part. Do yours.', 'To me, you keep your word.'],
      sensible: ['I’m trusting you on what you promised me.', 'I told my family you’d keep your word.', 'I try not to think about it too much, but I do.'],
      veteran: ['We had a deal. I’ll let you handle it.', 'I’ve known GMs who forget fast. I hope you’re not one of them.', 'I won’t chase you every two days. You know what you said.'],
      jeune: ['What you promised me still stands, right?', 'I’m working hard to deserve what you promised me!', 'The guys are asking me if it’s true, what you told me.'],
      egal: ['We’ll see if you keep your word.', 'Nothing new. I’m waiting to see.', 'Your promise is still running. That’s all I have to say.'],
    },
    role: {
      tous: [x => x.t && x.rival ? `You’re playing me on ${x.unite}. ${x.rival} plays ahead of me, and I don’t think he deserves it more.` : '', x => !x.t ? 'I’m watching games from upstairs, in a suit. That’s not why I play hockey.' : '', x => x.min ? `${((n,m)=>n+" "+(+n===1?m:m+"s"))(x.min,'minute')} a game. I’m barely warmed up and it’s over.` : '', x => x.stats && x.t ? `I have ${x.stats} on ${x.unite}. Imagine with more ice.` : '', x => x.ami ? `I like playing with ${x.ami}, but we end the night sitting on the bench.` : '', x => x.rival ? `Explain to me what ${x.rival} does better than me.` : '', 'I’m first in and last out. I’d like that to show on the sheet.', 'I go cold on the bench. By the time my turn comes, the legs are gone.', 'Give me one week’s trial. If it doesn’t work, I won’t say another word.', 'The coach tells me I’m doing everything right. So why am I not playing?'],
      competiteur: ['I didn’t come here to keep the bench warm.', 'Throw me in there. You’ll see the difference.', 'Late in games, I want to be on the ice. Not next to it.'],
      sensible: ['I wonder if the coach still trusts me.', 'When they don’t call my name in the third, it gets to me.', 'I don’t dare bring it up with the coach. But I’d like to play more.'],
      veteran: ['I’ve still got good hockey left in me. Use it.', 'I can read a game sheet. I drop every month.', 'I’m not done. But a guy gets rusty sitting.'],
      jeune: ['I just want my chance. A real one.', 'I learn more playing than watching, no?', 'My dad calls after games. He asks why I’m not playing.'],
      egal: ['I’d like to play more. It’s that simple.', 'The role I have isn’t the one we talked about.', 'I’m worth more than this. You know it too.'],
    },
    gagner: {
      tous: [x => `We’re ${x.fiche}, ${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(x.rang)} in the standings. I don’t see where we’re going.`, x => x.n5 === 5 && x.v5 <= 1 ? `${x.v5 ? 'One win' : 'No wins'} in the last five games. A week like that is long.` : '', x => x.stats && !x.gardien ? `I have ${x.stats}. I’d trade them all for a winning streak.` : '', x => `${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(x.rang)}. I don’t even check the standings in the morning anymore.`, 'We start games asleep. By the time we wake up, it’s already 2-0.', 'I understand the plan. It’s playing it for sixty minutes that isn’t working.', 'Other teams aren’t afraid to come play here anymore. That bothers me.', 'After the second goal, we hang our heads. I see it on the bench.', 'My dad calls after every game. He’s run out of things to say.', 'We’re playing not to lose. That’s not the same as playing to win.', 'I looked at the schedule. It doesn’t get easier.', 'We’re better than this. The problem is I’m tired of saying it.', 'At family parties, they talk to me about anything but hockey.', 'The reporters ask me the same question every night. I’m out of answers.', 'We have three game plans a week, and we don’t follow any of them.', 'We’re missing a spark. I don’t know where it’ll come from, but not from video.'],
      competiteur: ['I don’t play just to take part.', 'Losing makes me sick. And right now, I’m sick a lot.', 'Some guys laugh in the room after a loss. Not me.'],
      sensible: ['The mood is heavy. We barely talk on the bus anymore.', 'I bring the losses home. My family feels it.', 'I hear the boos, you know. They stay in your head.'],
      veteran: ['I’ve played on good teams. I know what’s missing here.', 'At my age, you don’t get a lost season back.', 'We need a shake-up. Not tomorrow. Now.'],
      jeune: ['Is it always this hard in the big league?', 'I’ve never lost this much in my life. I don’t know how to handle it.', 'Everyone looks discouraged. I don’t know who to look to anymore.'],
      egal: ['We’re losing too much. I think you see it too.', 'We need help. I’m not telling you anything new.', 'Losing sucks. Not much to add.'],
    },
    contrat: {
      tous: [x => `I make ${x.sal}, my contract is up this year, and nobody’s said a word to me about it.`, x => x.stats && !x.gardien ? `I have ${x.stats} and no contract for next year. That’s a weird feeling.` : '', x => x.age >= 30 ? `I’m ${x.age}. Next year, I want to know where I’m waking up in the morning.` : '', x => x.age <= 24 ? `I’m ${x.age}, and all my agent talks about is this coming summer.` : ''],
      competiteur: ['Pay me what I’m worth, or tell me it’s a no.', 'I’m playing for a contract every night. Make it count.', 'Other teams will call this summer. You know it.'],
      sensible: ['We just bought a house here. I don’t even know if we’re staying.', 'My kids are asking if we’re moving. I have nothing to tell them.', 'I try to think about hockey, but the contract always comes back.'],
      veteran: ['It may be my last contract. I’d like to sign it here.', 'I’m not asking for the moon. I’m asking for an answer.', 'I’ve seen guys wait until July. It rarely ends well.'],
      jeune: ['It’s my first real contract. I don’t really know how this works.', 'My agent says to wait. Me, I just want to sign.', 'I’d love to stay here a long time.'],
      egal: ['My contract is almost up. We’re going to have to talk.', 'Do you have a plan for me after this season?', 'I’m open to staying. Your move.'],
    },
    panne: {
      tous: [x => x.stats && !x.gardien ? `I have ${x.stats}. Don’t look at the sheet, I know it by heart.` : '', x => x.gardien ? 'I’m seeing the puck late. Half a second, but that’s enough.' : 'My shots hit legs, posts, everything but the net.', x => x.ami ? `${x.ami} puts the puck right on my tape, and I do nothing with it.` : '', 'The puck never bounces my way. I’ve stopped holding it against it.', x => x.gardien ? '' : 'I’m gripping my stick too tight. Everyone tells me, and it doesn’t help.', 'I changed sticks, gloves, laces. All that’s left is changing my head.', x => x.gardien ? '' : 'I replay my shifts in bed. I blow them there too.'],
      competiteur: ['I’m playing badly. No need to tell me.', 'I broke two sticks in practice. It didn’t fix a thing.', 'I’ll get out of this on my own. Give me time.'],
      sensible: ['Nothing goes in. I’m losing sleep over it.', 'I’m scared of making mistakes, so I make more.', 'I read what they write about me. I shouldn’t.'],
      veteran: ['It’ll come back. I’ve been through it before, but this one is long.', 'The legs are there. It’s between the ears that it’s stuck.', 'I changed my stick, my laces, my breakfast. No luck.'],
      jeune: ['I don’t really know what to do with the puck anymore.', 'In junior, everything worked. Here, everything’s too fast.', 'I want to do well so badly that I think too much.'],
      egal: ['It’s a slump. It happens.', 'I’m doing the same things as before. They’re just not going in.', 'It’ll break when it breaks.'],
    },
    confiance: {
      tous: [x => x.stats && !x.gardien ? `I have ${x.stats}, and it feels like it changes nothing. Nobody tells me where I’m headed.` : '', x => x.t ? `I do my job on ${x.unite}, quietly. It feels like nobody sees it.` : '', x => x.pj >= 20 ? `${((n,m)=>n+" "+(+n===1?m:m+"s"))(x.pj,'game')}, and it’s the first time we’ve sat down together.` : '', 'It’s been a while since we talked. I was starting to wonder.', 'I don’t know what you expect from me. Tell me, I’ll do it.', 'I come in, I play, I leave. It feels like it makes no difference to anyone.', 'A kind word now and then doesn’t cost much against the cap.', 'I read your name in the paper more often than I see you.', 'I switched stalls. Nobody noticed.'],
      competiteur: ['If I’m not in your plans, say so.', 'I battle every night. I’d like to know for whom.', 'I take silence as an answer.'],
      sensible: ['I feel like a number.', 'I feel all alone these days.', 'When you walk by in the hallway, you don’t even look at me.'],
      veteran: ['Back in my day, the GM came down to see us.', 'I don’t need compliments. Just to know where we stand.', 'I’m slowly being forgotten. I know the signs.'],
      jeune: ['I don’t know if I’m doing the right things. Nobody tells me.', 'I don’t want to bother anyone, but I have questions.', 'Do you still think I have a future here?'],
      egal: ['Things could be better.', 'I don’t really know what you expect from me.', 'I haven’t heard from you guys. Good or bad.'],
    },
    bien: {
      tous: [x => x.ami ? `With ${x.ami}, it clicks. We find each other with our eyes closed.` : '', x => x.n5 === 5 && x.v5 >= 4 ? `${((n,m)=>n+" "+(+n===1?m:m+"s"))(x.v5 === 5 ? 'Five' : 'Four','win')} in five games. The music’s loud in the room!` : '', x => x.stats && x.bon ? `I have ${x.stats} and I feel good. Let’s not touch anything.` : '', x => x.gardien ? 'The puck looks as big as a beach ball these days.' : '', x => x.gardien ? 'The defense is making my life easy. Thank them for me.' : '', x => x.ami ? `${x.ami} owes me dinner. We had a bet on the last game.` : '', x => x.min >= 18 ? `${((n,m)=>n+" "+(+n===1?m:m+"s"))(x.min,'minute')} a game, and I’d take more.` : '', x => x.t ? `I like my role on ${x.unite}. I know what I have to do.` : '', x => x.age >= 32 ? `At ${x.age}, I wake up and nothing hurts. That’s already a win.` : '', x => x.age <= 21 ? `I’m ${x.age} and I make a living playing hockey. What would I complain about?` : '', 'The rink coffee is bad. Other than that, all good.', 'The equipment manager told me his stories all week. I like it here.', 'I found a good restaurant next to the rink. Life is good.', 'If you’re looking for a problem, try the next stall.', x => x.rang <= 5 && x.pj >= 5 ? `${x.rang === 1 ? 'First' : `${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(x.rang)}`} in the standings. I wake up in a good mood.` : ''],
      competiteur: ['I’m good. Put me on the ice, and I’ll handle the rest.', 'I’m good, but I’ll be happy in June. Not before.', 'No complaints. I can’t wait for the next game.', 'I beat everyone at ping-pong. The rest follows.', 'The room is hungry. That’s how I like it.', 'Don’t ask me how I’m doing. Ask me how many we’re going to win.'],
      sensible: ['I’m happy here. Thanks for asking.', 'The guys threw me a dinner. I feel at home.', 'It feels good to be asked how I’m doing.', 'My mom’s coming to the next game. I can’t wait.', 'I feel like coming to the rink in the morning. That says it all.', 'I’ve made real friends here. It’s not like that everywhere.', 'I feel heard here. It changes the way I play.', 'We laughed on the plane for two hours. You can tell a good group.'],
      veteran: ['All good. It’s a good group.', 'The kids keep me in shape. Don’t tell them.', 'The knee’s holding up, so is the mood. No complaints.', 'I’ve seen sick rooms. This one is healthy.', 'I sleep, I eat, I play. At my age, that’s happiness.', 'The kids call me “sir.” I pretend it bothers me.'],
      jeune: ['It’s going great! I learn something every day.', 'I still pinch myself when I walk into the rink.', 'I keep the puck from my first game on my nightstand.', 'A veteran bought me dinner last night. I’m one of the guys!', 'My buddies watch every game. I can’t get over it.', 'Sometimes I’m afraid I’ll wake up. It’s so much fun.'],
      egal: ['Nothing to say. We keep going.', 'All good. Did you need something?', 'I’m fine. I do my thing.', 'No drama, no news. That’s a good sign.', 'I’m not asking for anything. Enjoy it, it’s rare.', 'I play, I go home, I do it again. Works for me.'],
    },
  };
  // On s'est déjà parlé du même problème, et il est encore là
  const REDITE = ['We’ve already talked about this. Nothing’s moved since.', 'Remember our last conversation? I’m in the same spot.', x => `On ${x.jour}, I told you the same thing. Here I am telling you again.`, 'I’m going to repeat myself, but that’s because it still bothers me.', 'Me again, same story. I’d rather have a new one.', x => x.echo?.e > 0 ? 'Last time, it did me good. But the problem isn’t solved.' : ''];
  // Ce que tu lui dis
  const MOI = {
    promesse: [x => `You’ll play on my top two ${x.def ? 'pairs' : 'lines'}. It’s up to you to keep your spot.`, 'I’m moving you up the lineup. Eight games to prove me right.', 'You want ice? You’ll get it. Be ready.', x => x.rival ? `I’m putting you ahead of ${x.rival}. Don’t make a liar out of me.` : ''],
    defi: ['Show me I’m wrong. Ice time is earned.', 'I want to see you angry at practice tomorrow morning.', 'You’ve got the talent. Now I want to see the rest.', 'Make it a decision I can’t make any other way.'],
    franc: ['I’ll tell you straight: for now, things stay as they are.', 'I could tell you a nice story. I’d rather tell you no.', 'Nothing changes this week. I wanted you to hear it from me.', 'I don’t have good news for you. But I’m not hiding anything either.'],
    renfort: ['Give me 20 games. We’re going to win at least 10.', 'I’m as fed up as you are. Ten wins in the next twenty, I’m committing to it.', 'I’m not giving up on this season. Ten wins in twenty games. Hold me to it.', 'We’re turning this around. Twenty games, ten wins. You have my word.'],
    prolonger: ['I’ll offer you a contract within 15 games. You have my word.', 'I want to keep you. My offer will come within 15 games.', 'Tell your agent to keep his phone on. Within 15 games, we talk numbers.', 'You won’t get to summer without news. Fifteen games, maximum.'],
    ecoute: ['Let it all out. I want to understand.', 'I turned my phone off. Take your time.', 'Forget I’m the GM. Talk to me.', 'Tell me what you wouldn’t say in front of the others.'],
    confiance: ['I believe in you, in good times and bad.', 'I didn’t pick you for two good weeks. I picked you for the long run.', 'If I had to build my team over again, you’d still be on it.', 'I don’t just look at the scoresheet. I see what you do.'],
    felicite: ['I wanted to tell you I appreciate what you do.', 'We don’t tell you enough: great work.', 'People don’t always see it. I do.', x => x.stats && !x.gardien ? `${x.stats[0].toUpperCase()}${x.stats.slice(1)}: I saw every one of them. Hats off.` : '', 'I noticed your effort this week.'],
    meneur: ['The guys look at you. I need you to pull them up.', 'In the room, your voice carries further than mine.', 'Take a guy under your wing this week. Any of them.', 'When things go wrong, I want you to be the one who stands up.'],
    reste: ['You’re not going anywhere. I’m counting on you.', 'Forget the rumors. You’re here to stay.', 'I got calls about you. I hung up.', 'Unpack your bags. You’re staying with us.'],
    echange: ['I want you to hear it from me: I’m looking to trade you.', 'I’ll be direct: your name is out there, and I’m the one putting it out.', 'I’m listening to offers for you. I wanted to tell you before the reporters did.', 'You might be changing teams. I owed you the truth.'],
  };
  // Comment il le prend : bien, tiède, mal
  const ECHO = {
    competiteur: [['Perfect. I’ll prove it to you on the ice.', 'Good. Now we’re talking.', 'Keep an eye on me next game.', 'That’s all I wanted to hear.'], ['Fine. We keep going.', 'OK. The results will tell.', 'Yeah… We’ll see Saturday.', 'I’ll take note.'], ['I already do enough. Is that all?', 'Save your speeches for the media.', 'You didn’t understand a thing I just said.', 'Well. I have a practice to get to.']],
    sensible: [['Thanks. I needed to hear it.', 'I’ll sleep better tonight. Thanks.', 'You don’t know how much good that does me.', 'I’m leaving here lighter than I came in.'], ['OK… thanks for taking the time.', 'That’s kind. I’ll think about it.', 'All right. Maybe we’ll talk again.', 'I’ll try to look on the bright side.'], ['Oh. I thought you saw me differently.', 'OK… I’m going to go.', 'I should’ve kept that to myself.', 'That’s not easy to hear.']],
    veteran: [['That, I respect. You can count on me.', 'Well said. I’ll spread the word to the guys.', 'It’s been a long time since a GM talked to me like that.', 'Between you and me, that’s what needed to be said.'], ['Noted. We understand each other.', 'Fine. I’ve heard worse.', 'We’ll let time do its thing.', 'I’m listening. I’m nodding. We’ll see.'], ['I’m past the age for that, don’t you think?', 'I’ve played for enough GMs to see that coming.', 'With all due respect, no.', 'You’re talking to a guy who’s been around the block.']],
    jeune: [['Really? You won’t regret it!', 'Wow, OK! Thanks! I’m going back to practice.', 'That makes me want to lace up my skates right now!', 'Yes! Uh… I mean, thank you.'], ['OK, I’ll do my best.', 'All right. I think I understand.', 'OK. I’ll talk about it with the veterans.', 'Thanks. I never really know what to say.'], ['Oh… OK. I understand.', 'Did I say something wrong?', 'OK. I’ll… I’m going to go.', 'That’s not what I was hoping for.']],
    egal: [['Got it. I appreciate it.', 'Works for me. Thanks.', 'Good, one less thing to settle.', 'That’s clear. I like it when it’s clear.'], ['Good.', 'OK. Anything else?', 'It doesn’t change much, but thanks.', 'No problem.'], ['As you wish.', 'Meh. OK.', 'I expected better, but fine.', 'You’re the GM.']],
  };
  // Des réactions propres à ta réponse, quand elle porte
  const PORTE = {
    promesse: [x => x.ami ? `I’ll miss ${x.ami}, but not the bench.` : '', 'Eight games. That’s all I need to convince you.'],
    renfort: ['Ten out of twenty. I’m writing it on my stick tape.', 'If you believe it, I’ll believe it too.'],
    prolonger: ['I’ll tell my agent to stay close to the phone.', 'Fifteen games. I can live with that.'],
    ecoute: ['Just saying it makes it lighter.', 'You listened to the end. That’s rare.'],
    confiance: ['I’ll save that line for the bad nights.', 'OK. I won’t give up.'],
    felicite: ['You just made my day.', 'Turns out I can take a compliment.'],
    meneur: ['I’ll take two or three of them out for dinner tonight.', 'Count on me to shake up the room a little.'],
    defi: ['Tomorrow morning, I’m the first one on the ice.', 'You shouldn’t have said that. Now I’m awake.'],
  };
  // Et quand elle passe mal : il répond à ce que tu viens de dire
  const REFUS = {
    meneur: ['Ask someone else. I already have enough on my shoulders.', 'Me, talk in front of the group? No, I’m not comfortable with that.', 'I’m not a speech guy. Just let me play.', 'That’s a lot of pressure.', 'You don’t name a leader in an office.'],
    defi: ['Earn my spot? I earned it a long time ago.', 'Poking at me doesn’t work.', 'I needed a hand. Not a kick.', 'OK. I thought I was already proving myself.', 'Save your challenges for practice.'],
    franc: ['So we sat down here for nothing.', 'At least it’s clear. It’s not what I wanted, but it’s clear.', 'Nothing? Not even a little?', 'OK. I’ll tell my agent.', 'I was hoping for better from you.'],
  };
  const ANNONCE = {
    echange: { competiteur: ['Fine. Send me to a team that wins.', 'You’ll regret it the first time we face each other.', 'Do it fast, then.'], sensible: ['Oh… I wasn’t expecting that. I felt at home here.', 'I don’t know what to say. I have to call home.', 'And I was starting to love the city, too.'], veteran: ['Thanks for telling me to my face. That’s rare.', 'It’s the job. Just give me time to tell my family.', 'I’ve been through it before. You never get used to it.'], jeune: ['Did I do something wrong?', 'Already? I thought I was in your plans…', 'OK… Am I still playing tonight?'], egal: ['It’s a business. Keep me posted.', 'Fine. Let me know before it gets out.', 'I kind of figured.'] },
    reste: { competiteur: ['Good. Now, build me a team.', 'Glad to hear it. I’m not done here.', 'I’m not moving? Then let’s win.'], sensible: ['That’s good to hear. Really.', 'I’d started looking at boxes. Thanks.', 'I can stop reading the rumors.'], veteran: ['Appreciated. My family will be relieved.', 'Good. I don’t feel like learning everyone’s names again.', 'I’ll take your word for it.'], jeune: ['Really? Thanks! I’ll pay you back.', 'So I can sign a lease?', 'Yes! I really didn’t want to leave.'], egal: ['Perfect. We keep going.', 'Good news. Thanks.', 'OK. One less thing to think about.'] },
  };
  const TRAHI = ['You already promised me something. We’ll see.', 'I bought your word once already.', 'I’d like to believe you. But last time still sticks in my throat.', 'This time, I’ll wait and see it.'];

  const memoire = S => S.teams[S.me].dits ||= [];
  const melange = n => { n = Math.imul(n ^ (n >>> 15), 2246822507); n = Math.imul(n ^ (n >>> 13), 3266489909); return (n ^ (n >>> 16)) >>> 0; };
  /* Choisir une phrase que le club n'a pas entendue ; si tout a été dit, la plus ancienne.
     Sans hasard : la même tant que personne n'a parlé, pour ne pas changer sous les yeux du DG. */
  function choisir(S, p, x, sources) {
    const vus = S.teams[S.me].dits || [], graine = p.i * 977 + S.yr * 131 + (p.nCauses || 0) * 7919, l = [];
    for (const [famille, phrases] of sources) (phrases || []).forEach((t, k) => { const texte = typeof t === 'function' ? t(x) : t; if (texte) l.push({ cle: famille + k, texte, vu: vus.lastIndexOf(famille + k), o: melange(graine + l.length * 104729) }); });
    return l.sort((a, b) => a.vu - b.vu || a.o - b.o)[0];
  }
  const retenir = (S, ...l) => { const m = memoire(S); l.forEach(c => { if (c) m.push(c.cle); }); if (m.length > MEMOIRE) m.splice(0, m.length - MEMOIRE); };
  const sien = (S, p, x, cle, c) => choisir(S, p, x, x.echo && x.redite ? [['re', REDITE]] : [[`${cle}t`, LUI[cle].tous], [`${cle}${c[0]}`, LUI[cle][c]]]);
  const mien = (S, p, x, k) => choisir(S, p, x, [[`m${k}`, MOI[k]]]);
  const echo = (S, p, x, k, c, n) => choisir(S, p, x, n === 2 && REFUS[k] ? [[`r${k}`, REFUS[k]]] : [[`e${c[0]}${n}`, ECHO[c][n]], ...(n === 0 ? [[`p${k}`, PORTE[k]]] : [])]);
  const annonce = (S, p, x, k, c) => choisir(S, p, x, [[`a${k}${c[0]}`, ANNONCE[k][c]]]);
  const doute = (S, p, x) => choisir(S, p, x, [['tr', TRAHI]]);
  return { sien, mien, echo, annonce, doute, retenir, LUI, MOI, ECHO };
})();
if (typeof module !== 'undefined') module.exports = Repliques;
