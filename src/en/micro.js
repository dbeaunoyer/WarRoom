/* Fabriqué par outils/anglais.js à partir de src/micro.js : ne pas modifier ici. */
/* Le point de presse après les gros moments : l'entraîneur au micro (tu choisis ses mots, ou il y va seul),
   le DG convoqué autour de la date limite, et un joueur qui se vide le cœur. Aucun accès à la page.
   Un seul point de presse attend à la fois (S.micro.att) ; sans réponse, l'entraîneur s'en charge avant le match suivant.
   Le hasard vient de la date et du club : recharger la partie ne change pas la suite. */
const Micro = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const V = () => typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js');
  const K = () => typeof Entraineurs !== 'undefined' ? Entraineurs : require('./coachs.js');
  const Vi = () => typeof Vie !== 'undefined' ? Vie : require('./vie.js');
  const Cr = () => typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js');
  const Re = () => typeof Relations !== 'undefined' ? Relations : require('./relations.js');
  const Presse = () => typeof News !== 'undefined' ? News : require('./news.js');
  const borne = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x)), nom = p => `${p.f} ${p.l}`;
  const ECART = 12;

  /* ---------- La banque ----------
     [situation ou sujet, style du journaliste, question, [ton, réponse][]]
     {j} joueur, {l} son nom de famille, {v} ville adverse, {c} l'autre entraîneur, {s} le pointage, {n} un nombre */
  const QUESTIONS = [
    ['ouv', 'hist', 'First game of the year. What did you tell the players this morning?', [['sob', 'Play your game, not the next guy’s. The rest will follow.'], ['exi', 'That jobs won in camp can be lost in two weeks.'], ['gag', 'That we’re going to win tonight.']]],
    ['ouv', 'chif', 'The experts can’t agree on your team. Where do you rank it?', [['fla', 'Higher than they do. I’ve seen this group work.'], ['sob', 'Ask me after twenty games.'], ['exi', 'Wherever our effort puts us. Right now, nowhere.']]],
    ['ouv', 'chic', 'Is last year behind you, or is it still hanging around the room?', [['pro', 'We’ve turned the page. These guys worked all summer.'], ['exi', 'I hope it’s still there. It should sting a little.'], ['hum', 'What last year?']], 'passeDur'],
    ['der', 'hist', 'Last game on the schedule. What do you take away from this year?', [['fla', 'A group that never let go of each other.'], ['exi', 'Too many points left on the table.'], ['sob', 'We’ll look back when it’s over.']]],
    ['der', 'chif', 'Will you rest your regulars for the last game?', [['pro', 'The guys who are hurting will get a breather. They earned it.'], ['exi', 'No. You don’t turn off the lights before the end.'], ['sob', 'We’ll decide tomorrow morning.']], 'qualifie'],
    ['der', 'chic', 'Some guys are playing for their jobs tomorrow, aren’t they?', [['men', 'Yes. And they know who they are.'], ['pro', 'One game doesn’t erase a season. Nobody’s life is on the line.'], ['hum', 'Even I’m playing for mine.']]],
    ['ser', 'hist', 'A series against {v} is about to start. Sleeping well?', [['hum', 'Like a baby. I wake up every two hours.'], ['sob', 'We’re ready. We just want it to start.'], ['gag', 'Very well. We’re going to win Game 1.']]],
    ['ser', 'chic', '{v} says it’s the better team. What’s your answer?', [['piq', 'You win on the ice, not at the mic. They’re about to learn that.'], ['sal', 'They’re an excellent team. We’ll have to be at our best.'], ['sob', 'I didn’t read anything. I was watching video.']], 'eux'],
    ['ser', 'chif', 'Where will this series be decided?', [['exi', 'Discipline. If we take penalties like we did in the season, we’re done.'], ['fla', 'Depth. I trust all four of my lines.'], ['piq', 'In front of their net. Their defensemen don’t like getting hit.']]],
    ['sep', 'hist', 'A Game 7. Is this why you do the job?', [['fla', 'I’d go to war with this group.'], ['sob', 'It’s sixty minutes, like the others.'], ['gag', 'Yes. And we’re going to win it.']]],
    ['sep', 'chic', 'If you lose tomorrow, is it a failure?', [['exi', 'Yes. We didn’t come here to look good.'], ['pro', 'No. Nobody will be ashamed of what these guys gave.'], ['bla', 'If we lose, come and see me. Not them.']]],
    ['sep', 'chif', 'After six games, what’s left to invent against {v}?', [['sal', 'Nothing. {c} has had an answer for everything we tried.'], ['piq', 'Them, nothing. Us, we still have some left.'], ['sob', 'We’ll do what we already do, only better.']]],
    ['bor', 'hist', 'One loss and it’s over. How do you talk to a group in that spot?', [['pro', 'You talk less. They know, and they’re ready.'], ['exi', 'You ask them if they really want to go golfing.'], ['gag', 'You tell them there’ll be another game. There will be.']]],
    ['bor', 'chic', 'Will you change something, or go down with the same guys?', [['men', 'There will be changes. Big names too.'], ['fla', 'The same guys. They got us here.'], ['hum', 'I’d rather swim.']]],
    ['bor', 'chif', 'What has {v} done better than you since the start?', [['sal', 'Pretty much everything. Give them credit.'], ['exi', 'They’re hungrier. Hard to say, but that’s it.'], ['bla', 'I was too slow to adjust. It starts with me.']], 'domine'],
    ['cha', 'hist', 'One win and you’re through. Can you smell the next round?', [['sob', 'The fourth one is the toughest. We haven’t won anything.'], ['gag', 'We finish it next game.'], ['fla', 'The group is ready. I’ve rarely seen it this calm.']]],
    ['cha', 'chic', '{v} looks done. Do you agree?', [['piq', 'I see guys checking the clock, yes.'], ['sal', 'Not at all. A wounded team is the most dangerous kind.'], ['exi', 'Worry about us. We finished the last game badly.']], 'balai'],
    ['cha', 'chif', 'Do you approach this game differently from the other three?', [['sob', 'No. We do what works, only better.'], ['exi', 'We’ll have our foot on the gas from the start.'], ['hum', 'I’ll try to talk less. Wish me luck.']], 'trois'],
    ['gag', 'hist', 'You just knocked out {v}. Who comes to mind first?', [['fla', 'The guys who played hurt and never told anyone.'], ['sal', '{c}. We shook hands for a long time.'], ['sob', 'The next opponent. It moves fast.']]],
    ['gag', 'chic', 'A lot of people picked you to lose. Did you keep the list?', [['hum', 'It’s on my fridge.'], ['piq', 'Yes. And {v} was at the top.'], ['sob', 'I don’t have time to read.']], 'surprise'],
    ['gag', 'chif', 'Is that good enough to beat the next opponent?', [['exi', 'No. We’ll need more, and they know it.'], ['fla', 'This group always finds a way.'], ['sob', 'First, we’ll get some sleep.']]],
    ['cpe', 'hist', 'You’re champions. Has it sunk in?', [['fla', 'They’re the Cup, not me. Go and talk to them.'], ['hum', 'Tomorrow, maybe. Tonight I’m looking for my shoes.'], ['sob', 'Not yet. I’m thinking of the people who believed first.']]],
    ['cpe', 'chic', 'Everyone will want to beat you next year. Worried yet?', [['piq', 'Let them come. They know where we live.'], ['exi', 'Anyone who parties too long will hear from me in September.'], ['hum', 'Give me one day. Just one.']]],
    ['cpe', 'chif', 'When did you know it was possible?', [['fla', 'After a loss. Nobody looked for an excuse.'], ['sal', 'When {v} pushed us to the limit. What a team.'], ['sob', 'When the horn sounded. Not before.']]],
    ['deh', 'hist', 'It’s over for this year. What do you tell the fans?', [['bla', 'That I’m sorry. They deserved better.'], ['pro', 'That these guys gave everything, even when it didn’t show.'], ['gros', 'That we’ll be back, and stronger. Write it down.']]],
    ['deh', 'chic', 'Has this group run its course?', [['men', 'We’ll have to ask some questions. Real ones.'], ['fla', 'Not at all. It’s short on experience, not on talent.'], ['sob', 'I don’t make decisions the day after a loss.']]],
    ['deh', 'chif', 'Concretely, what was missing?', [['exi', 'Consistency. One night out of three, we didn’t show up.'], ['bla', 'A better plan. That’s my job.'], ['sob', 'Nothing. Other teams were better than us, period.']]],
    ['gv', 'hist', '{s} against {v}. Was that your best game?', [['fla', 'Close to it. Everyone pitched in.'], ['exi', 'No. We let up in the third and I didn’t like it.'], ['sal', 'They had a bad night. They’ll bounce back.']]],
    ['gv', 'chic', 'At {s}, did you need to keep attacking?', [['piq', 'It’s not my job to stop my own team.'], ['sal', 'I played the fourth line. I have respect for {c}.'], ['sob', 'We play sixty minutes, whatever the score.']]],
    ['gv', 'chif', 'Does this {s} show what your team really is?', [['gag', 'Yes. And you’ll see it again next game.'], ['sob', 'One game is one game.'], ['exi', 'I’d like to see it against a team that defends.']]],
    ['gv', 'hist', 'We could hear the music from here. Is it a party in the room?', [['pro', 'Let them enjoy it. It’s a long season.'], ['exi', 'It stops at midnight.'], ['hum', 'Yes, and they have terrible taste.']]],
    ['gd', 'chic', '{s}. That’s embarrassing, isn’t it?', [['exi', 'Yes. And anyone who isn’t embarrassed has a problem.'], ['bla', 'The game plan was bad. It was mine.'], ['pro', 'It’s one game out of the season. We’re not burning down the rink.']]],
    ['gd', 'hist', 'What gets said in a room after a {s} loss?', [['pro', 'Nothing. They sat there, heads down. They care.'], ['exi', 'I talked. They listened. I won’t repeat it here.'], ['hum', 'Mostly: where’s the exit?']]],
    ['gd', 'chif', 'At what point did the game get away from you?', [['sob', 'After their second goal. We stopped keeping it simple.'], ['exi', 'During the anthem.'], ['sal', 'They were faster everywhere. Well done, {v}.']]],
    ['gd', 'chic', 'Will some players pay for this {s}?', [['men', 'Look at the lineup next game.'], ['pro', 'We lost together. We’ll respond together.'], ['gag', 'Yes, and so will {v} next time. And we’re winning the next game.']]],
    ['rob', 'chic', 'It got rough against {v}. Will you remember it?', [['piq', 'We don’t forget anything. Neither does the schedule.'], ['sal', 'It’s hockey. I spoke with {c}, it’s settled.'], ['exi', 'We got taken off our game. That’s what I’ll remember.']]],
    ['rob', 'hist', 'Your players stood up for each other. Does that mean something to you?', [['fla', 'A lot. You can’t teach that.'], ['sob', 'It’s normal. It’s a team.'], ['exi', 'Yes, but not while we’re down five on three.']]],
    ['rob', 'chif', 'All those penalty minutes, is it too many?', [['exi', 'Way too many. Half of them were foolish.'], ['arb', 'Some of them I’m still looking for on the video.'], ['pro', 'I’d rather have that than a team that gets pushed around.']]],
    ['rob', 'chic', 'Did the referees lose control?', [['arb', 'They never had it.'], ['hum', 'My wallet tells me not to answer.'], ['sob', 'It’s a tough job. They did their best.']]],
    ['sv', 'hist', '{n} wins in a row. What’s the secret?', [['fla', 'Nobody cares who gets the credit.'], ['hum', 'I haven’t changed my tie. Don’t tell my family.'], ['exi', 'We’re winning in spite of some bad habits.']]],
    ['sv', 'chic', 'You’re bound to lose one eventually. Do you think about it?', [['gag', 'Not next game, anyway.'], ['sob', 'We think about the first shift. That’s all.'], ['pro', 'The day it happens, I’ll still be proud of them.']]],
    ['sv', 'chif', 'Does this streak say you’re among the best?', [['fla', 'Yes. I’m not afraid to say it.'], ['sob', 'It says we’re healthy and working hard.'], ['exi', 'The best do it when it counts. We’re not there yet.']], 'avantAvril'],
    ['sd', 'chic', '{n} losses in a row. Are the players still listening to you?', [['bla', 'If the message isn’t getting through, I’m delivering it badly.'], ['exi', 'Some are. The others will watch from upstairs.'], ['pro', 'Come to a practice. You won’t doubt it anymore.']]],
    ['sd', 'hist', '{n} losses. How do you walk into the rink with a smile?', [['hum', 'You use the back door.'], ['pro', 'You remember these guys have won together before.'], ['exi', 'You don’t smile. You work.']]],
    ['sd', 'chif', 'When does it stop?', [['gag', 'Next game. You can print that.'], ['sob', 'When we score first. We’re always chasing.'], ['men', 'When I find twenty guys who want it to stop.']]],
    ['avl', 'chic', 'The deadline is coming. Tell us: are you buying or selling?', [['fla', 'Buying. This group deserves some help.'], ['men', 'I’m listening on everyone. Everyone.'], ['sob', 'The phone rings. I answer. That’s all.']]],
    ['avl', 'hist', 'Players are checking their phones all day. What do you tell them?', [['pro', 'That if something happens, they’ll hear it from me. Not from you.'], ['exi', 'That there’s only one way to stay: play well.'], ['hum', 'To put it in airplane mode.']]],
    ['avl', 'chif', 'Do you have the cap space to make a big move?', [['sob', 'Enough to be in the conversation.'], ['men', 'To bring one in, one would have to go out.'], ['piq', 'More than {v}, and it bothers them.']]],
    ['apl', 'hist', 'The deadline has passed. Are you happy with your work?', [['fla', 'This is the group I want. We go to war with it.'], ['sob', 'We’ll know in the spring.'], ['bla', 'I wanted to do more. I couldn’t find the right price.']]],
    ['apl', 'chic', 'Fans were expecting something else. Did you let them down?', [['bla', 'If they’re let down, that’s on me. Not on the team.'], ['exi', 'It’s up to the players to answer them now.'], ['hum', 'My mother had suggestions too.']], 'pasTete'],
    ['apl', 'chif', 'With this team, what’s the goal?', [['gros', 'To go far. I’m saying it out loud.'], ['sob', 'To finish the season well. One step at a time.'], ['exi', 'More than what we’ve shown so far.']]],
    ['froid', 'chif', '{j} doesn’t have a point in his last {n} games. Are you worried?', [['pro', 'No. He does plenty of things you don’t count.'], ['exi', 'He’s paid to produce. He knows it better than I do.'], ['hum', 'It’ll go in. He’s already tried everybody’s stick.']]],
    ['froid', 'chic', 'Where did {j} go? We don’t see him anymore.', [['men', 'He could find himself further down the bench.'], ['bla', 'I’m using him wrong. I’ll find him better linemates.'], ['sob', 'He’s in a slump. It happens to the best.']]],
    ['froid', 'hist', 'We saw {l} stay late after practice. Is he putting too much pressure on himself?', [['pro', 'That’s what I love about him. It’ll come.'], ['exi', 'He should put in as much during games.'], ['sob', 'We told him to go home for dinner.']]],
    ['chaud', 'hist', '{j} is on fire. What’s it like watching him play?', [['fla', 'It’s special. I have the best seat in the house.'], ['sob', 'He’s keeping it simple. That’s when he’s at his best.'], ['exi', 'He can still be better without the puck.']]],
    ['chaud', 'chif', 'Can {j} keep up this pace?', [['fla', 'Why not? He works harder than anyone.'], ['sob', 'Nobody keeps that up all year. He’ll help in other ways.'], ['hum', 'I’m not touching anything. Not even him.']]],
    ['chaud', 'chic', 'Without {l}, do you win that game?', [['fla', 'No. You have to say it when a guy carries you.'], ['sob', 'We win as a team of twenty. He’d be the first to say it.'], ['exi', 'Some others need to wake up, yes.']], 'porte'],
    ['garb', 'chic', '{j} had a rough game. Will he be in net next time?', [['gar', 'Yes. He’s my goalie, and he’s starting the next game.'], ['men', 'We’ll talk tomorrow. Nothing is guaranteed.'], ['pro', 'We left him alone. Look at the chances we gave up.']]],
    ['garb', 'chif', 'Should {j} have stopped one or two of those shots?', [['exi', 'Yes. He’ll tell you himself.'], ['pro', 'A few went in off our own players.'], ['sob', 'I haven’t seen the goals again. We’ll talk about it.']]],
    ['garb', 'hist', 'A goalie feels alone on a night like that. Did you talk to {l}?', [['pro', 'I put my hand on his shoulder. He understood.'], ['gar', 'Yes. I told him he’s playing the next one.'], ['hum', 'You don’t talk to a goalie after a game. It’s in the contract.']]],
    ['garv', 'hist', '{j} shut the door. What was the save of the game?', [['fla', 'All of them. He stole us two points.'], ['sob', 'The first one. It settled everyone down.'], ['exi', 'No goalie should have to make that many.']]],
    ['garv', 'chif', 'Is {j} your number one now, no debate?', [['gar', 'Yes. And he’s in net next game.'], ['sob', 'We have two goalies. We’ll need both.'], ['hum', 'Ask the other one, I’m curious too.']], 'deuxG'],
    ['puni', 'chic', '{j} spent the night in the penalty box. Does it still stick in your throat?', [['exi', 'Yes. He cost us minutes and legs.'], ['pro', 'He was defending a teammate. I’ll take that any night.'], ['arb', 'We should ask the referee what he saw.']]],
    ['puni', 'chif', 'Does {j} still help the team with that many penalties?', [['men', 'Not like that. If he keeps it up, he’ll sit.'], ['fla', 'Yes. The others play bigger when he’s out there.'], ['sob', 'We ask him to play on the edge, not over it.']]],
    ['rec', 'hist', '{j} is learning the job in front of everyone. How is he doing?', [['fla', 'Better than I did at his age. Nothing scares him.'], ['exi', 'He has talent. He’s missing professional habits.'], ['pro', 'He’s going to make mistakes. We’ll let him.']]],
    ['rec', 'chic', 'Would {j} be better off with the farm team?', [['men', 'We’re thinking about it. Nothing is given here.'], ['fla', 'No. He earned his spot.'], ['sob', 'We look at it week by week.']], 'jeunePeine'],
    ['bles', 'hist', 'You’re playing without {j}. Is the team thinking about him?', [['fla', 'Every day. You don’t replace a guy like that.'], ['pro', 'Yes, and there’s no rush. His health comes first.'], ['sob', 'His sweater is hanging there. That says it all.']]],
    ['bles', 'chif', 'Does {j}’s absence explain your results?', [['exi', 'No. Every team has injuries.'], ['fla', 'In part. He’s a big piece.'], ['sob', 'I’m not hiding behind that.']], 'blesMal'],
    ['cap', 'hist', 'What does {j} bring as captain when it matters?', [['fla', 'He doesn’t say much. When he does, you could hear a pin drop.'], ['sob', 'He does the same thing every day. It’s reassuring.'], ['exi', 'I’m waiting for him to take up even more space.']]],
    ['cap', 'chic', 'Is {j} tough enough on his teammates?', [['pro', 'You don’t see what happens when the door is closed.'], ['exi', 'He could raise his voice. I told him so.'], ['hum', 'Ask him. I’ll watch from a distance.']]],
    ['banc', 'chic', '{j} is watching from upstairs. Did he do something to you?', [['exi', 'He knows why. It starts in practice.'], ['pro', 'Nothing at all. He’s the best teammate we have right now.'], ['bla', 'It’s unfair to him. It’s my decision, and it’s a hard one.']]],
    ['banc', 'hist', 'How do you keep a guy like {j} motivated when he isn’t playing?', [['fla', 'He motivates himself. He’s a true pro.'], ['sob', 'We talk to him every day. His turn will come.'], ['exi', 'If he needs me for that, it’s a problem.']]],
    ['ctr', 'chif', '{j}’s contract is ending. Will you keep him?', [['fla', 'I want him to finish his career here.'], ['men', 'At the right price. Otherwise, we’ll wish him luck.'], ['sob', 'We’re talking to his agent. Not to you.']]],
    ['ctr', 'chic', 'Could {j} leave for nothing this summer?', [['men', 'I won’t let that happen. One way or another.'], ['pro', 'He’s earned the right to decide. I trust him.'], ['hum', 'Everyone can leave. Even you.']], 'ufa'],
    ['mec', 'chic', 'Word is {j} wants out. Is it true?', [['exi', 'Anyone who doesn’t want to be here can tell me to my face.'], ['pro', 'He’s one of ours, and I want him here.'], ['sob', 'That stays between him and us.']]],
    ['mec', 'hist', '{j} seems unhappy lately. Have you two talked?', [['bla', 'Yes. And he was right about a few things.'], ['fla', 'He’s still an important player. I told him so.'], ['men', 'My door is open. So is the exit.']]],
    ['tout', 'chif', 'What do you think of your power play?', [['exi', 'Too many passes, not enough shots. It’s simple.'], ['pro', 'The chances are there. They’ll go in.'], ['hum', 'I dream about it at night. They’re not nice dreams.']], 'anFaible'],
    ['tout', 'chic', 'A question on the officiating: are you fine with it?', [['arb', 'If I answer, I pay. But you saw what I saw.'], ['sob', 'We control what we control.'], ['exi', 'If we stay out of the box, we won’t have to talk about it.']]],
    ['tout', 'hist', 'An elementary school wrote to you this morning. Did you read the letters?', [['fla', 'All of them. They’re up on the wall in the room.'], ['hum', 'Yes. Their line combinations are better than yours.'], ['sob', 'Not yet. Tonight, I promise.']]],
    ['tout', 'chic', '{c} said your team plays back on its heels. Your reaction?', [['piq', '{c} should look at that other bench first.'], ['sal', 'That’s someone I respect. We’ll listen.'], ['hum', 'I was just looking for my heels.']], 'creux'],
    ['tout', 'chif', 'Your bottom two lines don’t play much. Is that on purpose?', [['bla', 'No. I have to spread the ice time better.'], ['exi', 'Ice time is earned.'], ['fla', 'They do the work nobody sees. They’ll get more.']], 'courtBanc'],
    ['tout', 'hist', 'It’s been a long trip. Are the guys tired?', [['pro', 'Yes. We’ll cancel tomorrow morning’s skate.'], ['exi', 'Everybody travels. It’s no excuse.'], ['hum', 'I am. They’re twenty-four years old.']], 'route'],
    ['tout', 'chic', 'Is everyone in that room pulling in the same direction?', [['fla', 'Yes. That’s this group’s strength.'], ['men', 'Almost. We’re working on the almost.'], ['sob', 'A room is twenty-three personalities. It’s normal to have some friction.']], 'tendu'],
    ['tout', 'hist', 'You had a word with {c} after the game. Can you share it?', [['sal', 'We congratulated each other. We have the same crazy job.'], ['piq', 'I asked if everything was all right. Really.'], ['sob', 'That stays between the two of us.']], 'apres'],
    ['tout', 'chif', 'What don’t the advanced stats tell us about your team?', [['fla', 'How many shots they block with a smile.'], ['exi', 'That we lose too many battles along the boards.'], ['hum', 'Who ate all the cookies on the plane.']]],
    // Ajoutées à la fin : les parties sauvegardées retiennent les questions par leur numéro
    ['bles', 'chif', 'You keep winning without {j}. How do you do it?', [['fla', 'Everyone is doing a little more. I’m proud of them.'], ['sob', 'It takes twenty guys, with or without him.'], ['exi', 'We’re winning, but the margin is thin. They need to know that.']], 'blesBien'],
    ['tout', 'chif', 'Your power play is clicking. What’s the recipe?', [['fla', 'Five guys who want the puck.'], ['sob', 'We shoot and we go to the net.'], ['hum', 'Nice try. It stays in my notebook.']], 'anBon'],
    ['apl', 'chic', 'You’re among the best. Did you hesitate before touching this team?', [['fla', 'Yes. This group has already shown me everything.'], ['sob', 'We always look. We don’t always move.'], ['exi', 'No. Being among the best in the regular season gets you nothing.']], 'tete'],
    ['ser', 'chic', 'You’re favored against {v}. Does that change anything?', [['sob', 'No. Being the favorite doesn’t score goals.'], ['sal', 'Look at their lineup. Nobody is the favorite here.'], ['gag', 'Yes. We have to win, and we’re going to win game one.']], 'nous']
  ];
  /* Une question se pose seulement si les faits lui donnent raison (le cinquième élément nomme la condition).
     x : t l'autre club, b le match joué, gagne, i le joueur visé */
  const rangDe = (S, t) => Eng.table(S).findIndex(z => z.t === t) + 1;
  const points = S => { const r = Eng.recents(S, S.me); return S.ph === 'season' && r.n >= 10 ? r.pts : null; };
  const avantage = S => { const r = Eng.recents(S, S.me); return r.an >= 20 ? r.anb / r.an : null; };
  const manques = (S, i) => { let n = 0; for (const b of miens(S).reverse()) { if (!b.nt || b.nt[b.h === S.me ? 0 : 1]?.some(z => z[0] === i)) break; n++; } return n; };
  const serie = S => { const s = S.ph === 'playoffs' ? Eng.serieDe(S, S.me) : null; if (!s) return null; const k = s.a === S.me ? 0 : 1; return { moi: s.w[k], eux: s.w[1 - k] }; };
  const FAITS = {
    blesMal: (S, x) => manques(S, x.i) >= 3 && points(S) !== null && points(S) <= 9 && rangDe(S, S.me) > 8,
    blesBien: (S, x) => manques(S, x.i) >= 5 && points(S) >= 12,
    passeDur: S => { const h = S.hist?.[0]; return !!h && h.yr === S.yr - 1 && h.ct !== S.me && h.my > 8; },
    qualifie: S => Eng.enSeries(S, S.me),
    eux: (S, x) => x.t != null && rangDe(S, x.t) < rangDe(S, S.me), nous: (S, x) => x.t != null && rangDe(S, x.t) > rangDe(S, S.me) + 3,
    surprise: (S, x) => x.t != null && rangDe(S, x.t) < rangDe(S, S.me),
    domine: S => { const s = serie(S); return !!s && s.eux - s.moi >= 2; }, balai: S => { const s = serie(S); return !!s && s.moi - s.eux >= 2; }, trois: S => { const s = serie(S); return !!s && s.moi + s.eux === 3; },
    avantAvril: S => S.r < S.sched.length * .75,
    tete: S => rangDe(S, S.me) <= 8, pasTete: S => rangDe(S, S.me) > 8,
    jeunePeine: (S, x) => { const p = S.P[x.i]; return p.p !== 'G' && Eng.ovr(p) < 80 && p.s[0] >= 8 && (p.s[1] + p.s[2]) / p.s[0] < .3; },
    ufa: (S, x) => (typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js')).autonome(S.P[x.i]),
    anFaible: S => avantage(S) !== null && avantage(S) < .17, anBon: S => avantage(S) >= .24,
    creux: S => points(S) !== null && points(S) <= 10,
    // Six attaquants sous onze minutes par match : les deux derniers trios jouent peu
    courtBanc: S => S.r >= 10 && club(S).filter(p => p.p !== 'G' && p.p !== 'D' && p.s[0] >= 8 && p.s[14] / p.s[0] < 660).length >= 6,
    route: S => { const [a, b] = miens(S).slice(-2); return !!b && S.ph === 'season' && b.h !== S.me && Eng.voyage({ ...S, lieu: { ...S.lieu, [S.me]: a.h } }, S.me, b.h).km >= 1500; },
    tendu: S => { const l = club(S); return l.reduce((n, p) => n + V().moral(p), 0) / l.length < 62 || l.some(p => p.demande); },
    apres: (S, x) => !!x.b, porte: (S, x) => !!x.b && x.gagne === true && (x.b.go || []).filter(g => g[0] === (x.b.h === S.me ? 0 : 1) && g[3] === x.i).length >= 2,
    deuxG: (S, x) => { const p = S.P[x.i]; return club(S).some(q => q !== p && q.p === 'G' && q.s[0] >= p.s[0] * .6 && q.s[0] >= 3); },
  };
  const juste = (S, n, x = {}) => { const c = QUESTIONS[n][4]; return !c || !!FAITS[c](S, x); };
  // Ce que vaut un ton : m vestiaire, c propriétaire, f partisans, l le joueur visé, r l'autre club
  const TONS = {
    pro: { m: 1, c: -1, l: 5 }, exi: { m: -1, c: 2, f: 1 }, fla: { m: 2, f: 1, c: -1, l: 6 }, sob: { c: 1 }, piq: { m: 2, f: 2, c: -1, r: -1 }, sal: { c: 1, f: -1, r: 1 },
    gag: { m: 2, f: 2 }, gros: { m: 1, f: 3, c: 1 }, gar: { l: 6, f: 1 }, arb: { m: 2, f: 2, c: -3 }, hum: { m: 1, f: 1, c: -1 }, bla: { m: 2, c: -2, l: 5 }, men: { m: -2, c: 2, f: 1 }, rien: { f: -1 },
  };
  // Une critique ne tombe pas pareil sur chacun
  const PIQUE = { competiteur: 4, sensible: -8, jeune: -4, veteran: -2, egal: -3 }, MENACE = { competiteur: 1, sensible: -10, jeune: -7, veteran: -6, egal: -6 };
  const STYLES = { hist: 'Loves a good story', chic: 'Looking for trouble', chif: 'All about the numbers' }, QUI = ['hist', 'chic', 'chif', 'chif', 'hist', 'chic'];

  /* ---------- Outils ---------- */
  function etat(S) {
    if (!S.bancs) K().assurer(S);
    const m = S.micro ||= { rel: {}, vus: [], tons: [], gages: [] };
    if (m.an !== S.yr) { m.an = S.yr; m.fait = {}; m.gages = []; delete m.dern; delete m.att; delete m.res; }
    return m;
  }
  function hasard(S) {
    const v = etat(S); v.tir = (v.tir || 0) + 1;
    let t = (S.yr * 6151 + S.d * 98317 + S.me * 1572869 + v.tir * 12582917 + (S.P[0]?.n || 0) * 53 + (S.ts || 0) % 1e6) >>> 0;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const parmi = (S, l) => l[Math.floor(hasard(S) * l.length)], dire = (S, cle, l) => Vi().dire(S, `mic_${cle}`, l);
  const club = S => Eng.roster(S, S.me), bouge = (p, d) => { p.moral = borne(V().moral(p) + d); };
  const miens = S => S.res.slice(0, S.r).map(r => r?.find(b => b.h === S.me || b.a === S.me)).filter(Boolean);
  const pris = b => [...(b.go || [])].flatMap(g => [g[3], g[4], g[5]]);
  const maSerie = S => (S.po || []).flat().filter(s => s.a === S.me || s.b === S.me).at(-1);
  const prochain = S => S.ph === 'season' || S.ph === 'playoffs' ? Eng.today(S).find(g => g.h === S.me || g.a === S.me) : null;
  const limite = S => Math.round(S.sched.length * .81);
  const remplir = (S, t, x) => {
    const p = x.i != null ? S.P[x.i] : null, v = { j: p && nom(p), l: p?.l, v: x.t != null ? S.teams[x.t].city : '', c: x.t != null ? K().coach(S, x.t).nom : '', s: x.s, n: x.nb };
    return t.replace(/\b(de|que) \{([jlvc])\}/gi, (_, m, k) => /^[aeiouyhàâéèêëîïôöùûüáíóúøå]/i.test(v[k] || '') ? `${m.slice(0, -1)}’${v[k]}` : `${m} ${v[k]}`).replace(/\{(\w)\}/g, (_, k) => v[k] ?? '');
  };

  /* ---------- De qui on parle ---------- */
  function sujets(S, b) {
    const l = club(S), out = {}, ro = V().roles(S), k = b ? (b.h === S.me ? 0 : 1) : 0, j = miens(S), sain = l.filter(p => !p.inj);
    if (S.ph === 'season') for (const p of sain.filter(p => p.p !== 'G' && p.p !== 'D' && ro.habilles.has(p.i)).sort((x, y) => Eng.ovr(y) - Eng.ovr(x)).slice(0, 6)) {
      let n = 0; for (const x of [...j].reverse()) { if (!x.nt?.[x.h === S.me ? 0 : 1]?.some(z => z[0] === p.i) || pris(x).includes(p.i)) break; n++; }
      if (n >= 5) { out.froid = { i: p.i, nb: n }; break; }
    }
    const chaud = sain.filter(p => p.p !== 'G').map(p => [p, (b?.go || []).filter(g => g[0] === k && g[3] === p.i).length]).filter(([p, n]) => n >= 2 || p.serie >= 5).sort((x, y) => y[1] - x[1] || (y[0].serie || 0) - (x[0].serie || 0))[0];
    if (chaud) out.chaud = { i: chaud[0].i };
    if (b) {
      const g = b.g?.[k], ga = b.s[1 - k];
      if (S.P[g]?.t === S.me) { if (ga >= 5) out.garb = { i: g }; else if (ga <= 1 && b.s[k] > ga) out.garv = { i: g }; }
      const pun = {}; for (const x of b.pn || []) if (x[0] === k && S.P[x[3]]?.t === S.me) pun[x[3]] = (pun[x[3]] || 0) + (x[5] || 2);
      const pire = Object.entries(pun).sort((x, y) => y[1] - x[1])[0]; if (pire?.[1] >= 7) out.puni = { i: +pire[0] };
    }
    const un = (cle, p) => { if (p) out[cle] = { i: p.i }; }, tri = f => l.filter(f).sort((x, y) => Eng.ovr(y) - Eng.ovr(x))[0];
    un('rec', tri(p => p.age <= 22 && Eng.matchsVie(p) <= 82 && !p.inj && ro.habilles.has(p.i))); un('bles', tri(p => p.inj >= 10 && Eng.ovr(p) >= 75)); un('cap', sain.find(p => p.i === S.capitaine));
    un('banc', S.ph === 'season' && S.r >= 5 ? tri(p => !ro.habilles.has(p.i) && p.p !== 'G' && Eng.dispo(S, p) && Eng.ovr(p) >= 70) : null);
    un('mec', tri(p => p.demande)); un('ctr', S.r >= 30 ? tri(p => p.k?.an === 1 && !p.k.prol && Eng.ovr(p) >= 76) : null);
    return out;
  }
  // Une question ne revient pas tant que les autres du même genre n'ont pas passé
  function tirer(S, cle, sauf = [], x = {}) {
    const vus = etat(S).vus, l = QUESTIONS.map((q, n) => n).filter(n => QUESTIONS[n][0] === cle && !sauf.includes(n) && juste(S, n, x)); if (!l.length) return null;
    const min = Math.min(...l.map(n => vus.lastIndexOf(n))), n = parmi(S, l.filter(n => vus.lastIndexOf(n) === min));
    vus.push(n); if (vus.length > QUESTIONS.length * 2) vus.shift();
    return n;
  }
  const journaliste = (S, style) => { const l = QUI.map((s, i) => i).filter(i => QUI[i] === style); return parmi(S, l); };

  /* ---------- Quand on sort les micros ---------- */
  const TITRES = {
    ouv: 'First game of the year', der: 'Before the last game', ser: 'Before the series', sep: 'Before Game 7', bor: 'Backs against the wall', cha: 'One win from the next round', gag: 'The series is won', cpe: 'Champions', deh: 'The season is over',
    gv: 'A big win', gd: 'A big loss', rob: 'A rough game', sv: 'The team is rolling', sd: 'Nothing is working', avl: 'The deadline is coming', apl: 'The deadline has passed',
  };
  function ouvrir(S, sit, x = {}) {
    const m = etat(S), dg = sit === 'avl' || sit === 'apl', su = sujets(S, x.b), qs = [], base = { t: x.t, s: x.s, nb: x.nb };
    const poser = (cle, plus = {}) => { const n = tirer(S, cle, qs.map(q => q.n), { ...x, ...plus }); if (n != null) qs.push({ n, jr: journaliste(S, QUESTIONS[n][1]), ...base, ...plus }); };
    if (x.avant != null) poser('gag', { t: x.avant });
    poser(sit);
    const chauds = ['garb', 'garv', 'puni', 'chaud', 'froid', 'mec'], autres = ['bles', 'rec', 'banc', 'cap'], ici = l => l.filter(k => su[k] && !(x.gagne && ['garb', 'puni'].includes(k)) && !(x.gagne === false && k === 'garv'));
    const suj = dg ? ici(['mec', 'ctr', 'froid', 'bles']) : ici(chauds).length ? ici(chauds) : ici(autres);
    if (suj.length && !['cpe', 'deh'].includes(sit)) { const k = parmi(S, suj); poser(k, su[k]); }
    const libre = !['cpe', 'deh'].includes(sit) && !dg;
    while (qs.length < 3) { const avant = qs.length; poser(dg || sit !== 'cpe' && sit !== 'deh' && x.t != null && hasard(S) < .4 && !dg && !qs.some(q => QUESTIONS[q.n][0] === 'tout') ? dg ? sit : 'tout' : sit); if (qs.length === avant && libre) poser('tout'); if (qs.length === avant) break; }
    m.att = { sit, qui: dg ? 'dg' : 'coach', d: S.d, r: S.r, ...base, qs: qs.slice(0, 3), rep: [] }; m.dern = S.d;
    return m.att;
  }

  /* ---------- Un joueur au micro ----------
     [genre, phrases, qui prend le coup] : {a} un coéquipier */
  const JOUEUR = {
    groupe: ['We have passengers. I won’t name them, they know who they are.', 'Some guys are counting their points while we lose.', 'I wish we were as angry in the room as our fans are in the stands.'],
    coeq: ['{a} needs to look in the mirror.', 'You can’t defend with four guys. {a} knows it.', 'I’m tired of skating for {a}. Print that.'],
    coach: ['We change systems every week. At some point you get lost.', 'Ask the coach. I go when I get the tap on the shoulder.', 'We finished the game with our best guys on the bench. I didn’t get it.'],
    dg: ['We’re waiting for help. Everyone knows it, even you.', 'We won’t win the Cup with holes in the lineup.', 'Management watches the same games we do. I hope.'],
    adv: ['{v} plays dirty. We’ll remember it.', 'I have no respect for what they did tonight.', 'One of their guys talked all night. He’ll hear from me next time.'],
    louange: ['Stop filming me. Go see {a}, he was the game.', '{a} does all the little things. We wouldn’t be here without him.', 'I’d play ten more years next to {a}.'],
    blame: ['That’s on me. I was bad and I know it.', 'Look no further. The third goal was my fault.', 'A guy in my role has to give more. Period.'],
  };
  const SENS = { groupe: 'He’s going after the whole room', coeq: 'He’s targeting a teammate', coach: 'He’s targeting his coach', dg: 'He’s targeting you', adv: 'He’s targeting the opponent', louange: 'He tips his hat to a teammate', blame: 'He takes the blame' };
  function parler(S, gagne, x) {
    const m = etat(S), l = club(S).filter(p => !p.inj && V().roles(S).habilles.has(p.i)), c = p => V().caractere(p);
    const cap = l.find(p => p.i === S.capitaine), autres = l.filter(p => Eng.ovr(p) >= 72 && p !== cap), qui = cap && hasard(S) < .5 ? cap : parmi(S, autres.length ? autres : l); if (!qui) return null;
    const fache = V().moral(qui) < 50 || c(qui) === 'competiteur';
    const g = parmi(S, gagne ? ['louange', 'louange', 'adv', 'blame'] : fache ? ['groupe', 'coeq', 'coach', 'dg', 'adv', 'blame'] : ['groupe', 'blame', 'blame', 'adv', 'coeq']);
    const pos = l.filter(p => p !== qui && p.p !== 'G'), liens = p => Eng.liens(S, qui.i).find(z => z.j === p.i);
    const a = g === 'louange' ? pos.sort((p, q) => (q.s[1] + q.s[2]) - (p.s[1] + p.s[2]))[Math.floor(hasard(S) * Math.min(5, pos.length))] : g === 'coeq' ? pos.sort((p, q) => (liens(q)?.h || 0) - (liens(p)?.h || 0) || V().moral(p) - V().moral(q))[0] : null;
    m.att = { sit: x.sit, qui: 'joueur', g, i: qui.i, a: a?.i, d: S.d, r: S.r, t: x.t, s: x.s, dit: Vi().dire(S, `mic_${g}`, JOUEUR[g]) }; m.dern = S.d;
    return m.att;
  }
  const REACTIONS = {
    app: ['Back him', 'You say he’s right. He likes it, the others a bit less.'], pri: ['Talk in private', 'Nothing reaches the media. Nobody is humiliated.'], pub: ['Call him out publicly', 'These things get settled in the room. He won’t like it.'],
    plus: ['Double down', 'You go to the reporters and say the same thing.'], sim: ['Leave it there', 'The gesture speaks for itself.'],
  };
  const choixJoueur = g => g === 'louange' || g === 'blame' ? ['plus', 'sim'] : ['app', 'pri', 'pub'];

  /* ---------- Les effets ---------- */
  const visage = p => V().caractere(p);
  function effet(S, q, n) {
    const Q = QUESTIONS[q.n], ton = n === 'rien' ? 'rien' : Q[3][n][0], x = { m: 0, c: 0, f: 0, l: 0, r: 0, ...TONS[ton], ton }, st = Q[1], p = q.i != null ? S.P[q.i] : null;
    if (p) { if (ton === 'exi') x.l = PIQUE[visage(p)]; else if (ton === 'men') x.l = MENACE[visage(p)]; if (x.m > 1) x.m = 1; } else x.l = 0;
    // Le style de celui qui pose la question : la chicane grossit le mauvais, les belles histoires grossissent le bon
    if (st === 'chic') { if (x.l < 0) x.l -= 2; if (x.m < 0) x.m--; if (ton === 'piq' || ton === 'arb') x.f++; } else if (st === 'hist') { if (x.l > 0) x.l++; if (ton === 'fla' || ton === 'pro') x.f++; } else if (ton === 'sob' || ton === 'exi') x.c++;
    if (ton === 'rien' && st === 'chic') { x.m = -1; if (p) x.l = -3; }
    if (x.r && q.t == null) x.r = 0;
    return x;
  }
  const indice = (S, q, n) => { const x = effet(S, q, n), p = q.i != null ? S.P[q.i] : null; return { ...V().indice({ moral: x.m, conf: x.c, fans: x.f, joueur: p, lui: x.l }), gage: x.ton === 'gag' ? 'Promise: you’ll have to win the next game' : x.ton === 'gar' ? 'Promise: he’ll have to start the next game' : '' }; };
  function attend(S) {
    const a = S.micro?.an === S.yr ? S.micro.att : null; if (!a) return null;
    const J = Cr().journalistes(S), x = { ...a, titre: TITRES[a.sit], coach: K().coach(S) };
    if (a.qui === 'joueur') return { ...x, dit: remplir(S, a.dit.replace('{a}', a.a != null ? nom(S.P[a.a]) : ''), a), sens: SENS[a.g], choix: choixJoueur(a.g).map(k => [k, ...REACTIONS[k]]) };
    const q = a.qs[a.rep.length];
    return { ...x, no: a.rep.length + 1, total: a.qs.length, question: q && { texte: remplir(S, QUESTIONS[q.n][2], q), de: J[q.jr % J.length][0], media: J[q.jr % J.length][1], style: STYLES[QUESTIONS[q.n][1]], i: q.i, choix: QUESTIONS[q.n][3].map(([, t], n) => [n, remplir(S, t, q), indice(S, q, n)]) } };
  }
  // Rivaux ou amis, d'un banc à l'autre : de -5 à 5, ça reste d'une saison à l'autre
  const relation = (S, t) => S.micro?.rel?.[t] || 0;
  const motRelation = (S, t) => { const r = relation(S, t); return r <= -3 ? 'The two coaches can’t stand each other. Your games get rougher.' : r < 0 ? 'The two coaches have traded jabs.' : r >= 3 ? 'The two coaches have become friends. Their GM listens to you more.' : r > 0 ? 'The two coaches respect each other.' : ''; };
  const REPLIQUES = {
    piq: ['I heard it. We’ll answer on the ice.', 'When people talk that much, they’re scared.', 'I’m putting it up in our room. Thanks for the gift.', 'Some people like cameras more than practices.', 'Tell them we know their address too.'],
    sal: ['That means a lot. We feel the same way.', 'That’s class. I owe that coach a coffee.', 'We battle for sixty minutes, then we respect each other.', 'Coming from that bench, it means something.'],
    calme: ['I don’t play that game.', 'No comment. We have a game to prepare for.', 'It’s part of the show.'],
  };
  function lier(S, t, sens) {
    const m = etat(S), autre = K().coach(S, t), sec = sens < 0 && autre.patience >= 4 && hasard(S) < .5, d = sec ? -1 : sens < 0 ? -2 : 1.5;
    const r = m.rel[t] = borne((m.rel[t] || 0) + d, -5, 5), cle = S.me < t ? `${S.me}-${t}` : `${t}-${S.me}`;
    if (sens < 0 && r <= -3) { const x = (S.rancunes ||= {})[cle]; if (!x || x.yr !== S.yr) S.rancunes[cle] = { yr: S.yr, n: 1, mot: 'the two coaches’ words' }; }
    if (sens > 0 && S.dgs) (typeof Carriere !== 'undefined' ? Carriere : require('./carriere.js')).toucher(S, t, .015);
    return { t, r, nom: autre.nom, dit: dire(S, sec ? 'calme' : sens < 0 ? 'piq' : 'sal', REPLIQUES[sec ? 'calme' : sens < 0 ? 'piq' : 'sal']), mot: motRelation(S, t) };
  }
  function amis(S, i, d) { const l = Eng.liens(S, i).filter(x => x.duo && !x.riv && S.P[x.j]?.t === S.me).map(x => S.P[x.j]); l.forEach(p => bouge(p, d)); return l; }
  const banc = (S, p, d) => { const v = Re().rapport(S, p); if (v !== null && S.rapport?.v) S.rapport.v[p.i] = borne(v + d, 4, 96); };
  const LUI = { haut: ['He read the quote before leaving the arena. He was smiling.', 'He sent it to his parents.', 'He was the first one at practice.', 'He hasn’t mentioned it, but it shows.'], bas: ['He saw the quote before anyone. He said nothing.', 'He left through the back door.', 'He’d rather have heard it in an office.', 'His agent called before breakfast.'], pique: ['It stung. He asked for more work.', 'He cut out the article and taped it in his stall.', 'He said: “That’s fair.”'] };
  const GROUPE = { haut: ['Nobody felt sold out.', 'The guys liked the tone.', 'The line went around the room, in a good way.'], bas: ['The silence was heavy this morning.', 'Everyone wondered if it was about him.', 'The guys would rather have heard it inside.'], zero: ['Nothing that changes the day.', 'The guys weren’t listening.'] };
  const HAUT = { haut: ['He liked the firmness.', 'He found it worthy of the club.'], bas: ['He wanted a different tone.', 'He read it at breakfast, and put down his cup.'], zero: ['He didn’t react.'] };
  const FOULE = { haut: ['The quote is everywhere tonight.', 'Fans want more.'], bas: ['The phone-in shows didn’t like it.', 'They expected more.'], zero: ['They’ve already forgotten.'] };
  const sens = d => d > 0 ? 'haut' : d < 0 ? 'bas' : 'zero';

  // Trois réponses données : tout le monde a entendu
  function conclure(S, seul, gaffe) {
    const m = etat(S), a = m.att, J = Cr().journalistes(S), tot = { m: 0, c: 0, f: 0 }, eux = {}, lignes = [], liens = {};
    let une = null;
    a.qs.forEach((q, k) => {
      const n = a.rep[k], x = effet(S, q, n), Q = QUESTIONS[q.n], texte = n === 'rien' ? null : remplir(S, Q[3][n][1], q);
      if (gaffe === k) { x.m--; if (x.l < 0) x.l -= 3; }
      tot.m += x.m; tot.c += x.c; tot.f += x.f; if (q.i != null && x.l) eux[q.i] = [(eux[q.i]?.[0] || 0) + x.l, x.ton]; if (x.r) liens[q.t] = (liens[q.t] || 0) + x.r;
      const j = J[q.jr % J.length]; Cr().toucherPresse(S, j[0], j[1], n === 'rien' ? -.8 : x.ton === 'hum' || x.ton === 'fla' ? .4 : .1);
      if (n === 'rien') { if (!une) une = [-1, null]; } else { const poids = (gaffe === k ? 20 : 0) + Math.abs(x.l) + Math.abs(x.m) * 2 + Math.abs(x.r) * 3 + Math.abs(x.c) + (x.ton === 'gag' || x.ton === 'gar' ? 4 : 0); if (!une || poids > une[0]) une = [poids, texte, x.ton]; }
      if (x.ton === 'gag' && S.ph !== 'done' || x.ton === 'gar') m.gages = [...m.gages.filter(g => g.k !== x.ton), { k: x.ton, i: q.i, d: S.d, texte }];
      m.tons.push(x.ton); m.tons = m.tons.slice(-9);
      if (x.ton === 'gros' && a.qui === 'dg') (typeof Suites !== 'undefined' ? Suites : require('./suites.js')).declaration(S, texte, ...j);
    });
    // La réputation : toujours sévère, la chambre se méfie ; toujours doux, le propriétaire s'impatiente
    const dur = m.tons.filter(t => t === 'exi' || t === 'men').length, doux = m.tons.filter(t => t === 'pro' || t === 'bla' || t === 'fla').length; let rep = '';
    if (m.tons.length >= 9 && dur >= 6) { tot.m--; rep = 'Always tough in public: the room is starting to distrust the mics.'; } else if (m.tons.length >= 9 && doux >= 7) { tot.c--; rep = 'Always defending everyone: the owner thinks the bar is too low.'; }
    tot.m = borne(tot.m, -4, 4); tot.c = borne(tot.c, -4, 4); tot.f = borne(tot.f, -5, 5);
    for (const [i, [d0, ton]] of Object.entries(eux)) { const p = S.P[i]; if (p.t !== S.me) continue; const d = borne(d0, -13, 10); bouge(p, d); if (a.qui === 'coach') banc(S, p, d / 2); const pique = d > 0 && (ton === 'exi' || ton === 'men'), l = d <= -5 ? amis(S, p.i, -2) : []; lignes.push({ i: p.i, d, t: dire(S, pique ? 'pique' : `lui${sens(d)}`, LUI[pique ? 'pique' : sens(d)]) + (l.length ? ` ${l.length > 1 ? 'His friends in the room didn’t like it either.' : `His friend ${l[0].l} didn’t like it either.`}` : '') }); }
    club(S).forEach(p => bouge(p, tot.m)); S.confiance = borne((S.confiance ?? 60) + tot.c); S.fans = borne((S.fans ?? 55) + tot.f);
    lignes.push({ n: 'The room', d: tot.m, t: dire(S, `gr${sens(tot.m)}`, GROUPE[sens(tot.m)]) }, { n: 'The owner', d: tot.c, t: dire(S, `pr${sens(tot.c)}`, HAUT[sens(tot.c)]) }, { n: 'The fans', d: tot.f, t: dire(S, `fa${sens(tot.f)}`, FOULE[sens(tot.f)]) });
    const rel = Object.entries(liens).filter(([, r]) => r).map(([t, r]) => lier(S, +t, r))[0], qui = a.qui === 'dg' ? 'The general manager' : K().coach(S).nom;
    const titre = une?.[1] ? `“${une[1].replace(/\.$/, '')}”` : a.qui === 'dg' ? 'The general manager has nothing to say' : 'The coach has nothing to say';
    const res = { sit: a.sit, qui: a.qui, seul: !!seul, titre, lignes, rep, rel, d: S.d, gage: m.gages.filter(g => g.d === S.d).map(g => g.k), rien: !une?.[1] };
    if (gaffe != null) { const q = a.qs[gaffe]; res.gaffe = { texte: remplir(S, QUESTIONS[q.n][3][a.rep[gaffe]][1], q), i: q.i }; }
    Presse().publier(S, { genre: 'Press conference', titre, corps: [une?.[1] ? `${qui} stepped up to the mics. ${lignes[0].t}` : 'No answers to the questions. Reporters wrote their own version.', ...(rel ? [`${rel.nom} replied: “${rel.dit}”`] : [])] });
    delete m.att; m.res = res;
    return res;
  }
  function repondre(S, n) {
    const a = etat(S).att; if (!a || a.qui === 'joueur' || !(n === 'rien' || QUESTIONS[a.qs[a.rep.length].n][3][n])) return null;
    a.rep.push(n); return a.rep.length >= a.qs.length ? conclure(S) : null;
  }
  // Il y va seul : ses mots lui ressemblent, et il lui arrive d'en dire trop
  function laisser(S, vu) {
    const m = etat(S), a = m.att; if (!a) return null;
    if (a.qui === 'joueur') return reagir(S, null);
    if (a.qui === 'dg') { while (a.rep.length < a.qs.length) a.rep.push('rien'); return conclure(S, true); }
    const k = K().coach(S), gout = { exi: 6 - k.patience, men: 3.5 - k.patience, pro: k.patience, bla: k.patience - 2, fla: k.patience - .5, sob: 2.5, piq: k.phys - 2, arb: k.phys - 2.5, sal: k.patience - 1, hum: 1.2, gag: k.ment - 2.5, gar: 1.5, gros: 1 };
    while (a.rep.length < a.qs.length) { const l = QUESTIONS[a.qs[a.rep.length].n][3].map(([t], n) => [n, Math.max(.2, gout[t] ?? 1) * (.5 + hasard(S))]).sort((x, y) => y[1] - x[1]); a.rep.push(l[0][0]); }
    let g = null; const dur = a.qs.map((q, n) => n).filter(n => ['exi', 'men', 'arb', 'piq'].includes(QUESTIONS[a.qs[n].n][3][a.rep[n]][0]));
    if (vu && dur.length && hasard(S) < (k.patience <= 2 ? .4 : .2)) g = parmi(S, dur);
    return conclure(S, true, g);
  }
  const APRES = { app: ['Back him', 'Your coach has the last word, and everyone sees it.'], nua: ['Soften the quote', 'You give the media your version. It calms the room.'], pri: ['Talk in private', 'Message received. Outside, the quote stands.'] };
  function rattraper(S, k) {
    const r = etat(S).res; if (!r?.gaffe || r.fait || !APRES[k]) return null;
    const p = r.gaffe.i != null ? S.P[r.gaffe.i] : null, d = { app: [-1, 1, -2], nua: [2, -2, 4], pri: [1, 0, 2] }[k];
    club(S).forEach(q => bouge(q, d[0])); S.confiance = borne(S.confiance + d[1]); if (p?.t === S.me) bouge(p, d[2]);
    r.fait = { k, t: { app: 'You took the coach’s side. The room knows who’s in charge.', nua: 'Your version is making the rounds. The owner doesn’t like hearing two stories.', pri: 'You talked for ten minutes. The next mic will be handled with more care.' }[k], l: [['The room', d[0]], ...(d[1] ? [['The owner', d[1]]] : []), ...(p?.t === S.me ? [[p.l, d[2]]] : [])] };
    return r;
  }
  function reagir(S, k) {
    const m = etat(S), a = m.att; if (!a || a.qui !== 'joueur' || (k && !choixJoueur(a.g).includes(k))) return null;
    const p = S.P[a.i], q = a.a != null ? S.P[a.a] : null, lignes = [], fier = visage(p) === 'competiteur', dit = attend(S).dit, note = (o, d, t) => { bouge(o, d); lignes.push({ i: o.i, d, t }); };
    let g = { groupe: -2, coeq: -1, coach: -1, dg: -1, adv: 1, louange: 1, blame: 2 }[a.g], c = { groupe: 1, dg: -2, coach: -1 }[a.g] || 0, f = { adv: 2, blame: 2, louange: 1, groupe: 1 }[a.g] || 0, rel = null;
    const L = (x, y, h, d) => { const z = (S.liens ||= {})[x < y ? `${x}-${y}` : `${y}-${x}`] ||= { f: 0, h: 0, yr: S.yr }; z.h = borne(z.h + h); z.f = borne(z.f + d); z.yr = S.yr; };
    const eux = k === 'app' || k === 'plus' ? 5 : k === 'pub' ? (fier ? -3 : -6) : k === 'pri' ? -1 : 1;
    if (p.t === S.me) note(p, eux, k === 'app' ? 'He knows you’re behind him.' : k === 'plus' ? 'He wasn’t asking for that much.' : k === 'pub' ? 'He got called out in front of everyone.' : k === 'pri' ? 'He got the message. He’ll go and see the guys.' : 'He said what he had to say.');
    if (q?.t === S.me) { if (a.g === 'coeq') { const d = k === 'app' ? -8 : k === 'pub' ? -1 : k === 'pri' ? -2 : -5; L(p.i, q.i, k === 'pri' ? 6 : 14, -6); note(q, d, k === 'app' ? 'Two people are pointing at him instead of one.' : k === 'pri' ? 'They talked it out. It isn’t forgotten.' : 'He’s waiting for an apology.'); } else { L(p.i, q.i, -5, 8); note(q, k === 'plus' ? 7 : 5, 'He didn’t know where to look.'); } }
    if (a.g === 'groupe' || a.g === 'coach' || a.g === 'dg') { if (k === 'app') { g += a.g === 'groupe' ? -1 : 1; c += a.g === 'groupe' ? 1 : -2; } else if (k === 'pub') { g += a.g === 'groupe' ? 2 : -1; c += 2; } else if (k === 'pri') g++; }
    if (a.g === 'coach' && p.t === S.me) banc(S, p, k === 'pri' ? -3 : -8);
    if (a.g === 'blame' && k === 'plus') f++;
    club(S).forEach(o => bouge(o, g)); S.confiance = borne((S.confiance ?? 60) + c); S.fans = borne((S.fans ?? 55) + f);
    if (a.g === 'adv' && a.t != null && k !== 'pub') rel = lier(S, a.t, -1);
    lignes.push({ n: 'The room', d: g, t: dire(S, `gr${sens(g)}`, GROUPE[sens(g)]) }, { n: 'The owner', d: c, t: dire(S, `pr${sens(c)}`, HAUT[sens(c)]) }, { n: 'The fans', d: f, t: dire(S, `fa${sens(f)}`, FOULE[sens(f)]) });
    const titre = `“${dit.replace(/\.$/, '')}”`, res = { sit: a.sit, qui: 'joueur', i: p.i, seul: !k, titre, lignes, rel, rep: '', gage: [], d: S.d };
    Presse().publier(S, { genre: 'Locker room', titre, corps: [`${nom(p)} spoke to reporters after the game. ${lignes[0].t}`, ...(rel ? [`${rel.nom} replied: “${rel.dit}”`] : [])] });
    delete m.att; m.res = res;
    return res;
  }

  /* ---------- La citation qui revient ---------- */
  function tenir(S, b) {
    const m = etat(S), k = b.h === S.me ? 0 : 1, gagne = b.s[k] > b.s[1 - k];
    for (const x of m.gages) {
      if (x.k === 'gag') { S.fans = borne((S.fans ?? 55) + (gagne ? 2 : -3)); if (gagne) club(S).forEach(p => bouge(p, 1)); Presse().publier(S, { genre: 'Press conference', titre: gagne ? 'Promise kept' : 'The quote didn’t age well', corps: [`Before the game, the coach had said: “${x.texte}”`, gagne ? 'The team backed it up.' : 'The team lost. The quote has been playing on a loop since the horn.'] }); continue; }
      const p = S.P[x.i]; if (!p || p.t !== S.me || p.inj) continue;
      const la = b.g?.[k] === p.i; bouge(p, la ? 2 : -9); if (!la) banc(S, p, -8);
      if (!la) Presse().publier(S, { genre: 'Press conference', titre: `${p.l} was expecting to play`, corps: [`The coach had said: “${x.texte}”`, `${nom(p)} watched the game from the bench. He took it badly, and the room noticed.`] });
    }
    m.gages = [];
  }

  /* ---------- Jour après jour ---------- */
  // Avant le tout premier match, rien ne s'est encore joué : le Bureau demande lui-même
  function avant(S) {
    if (S.ph !== 'season' || S.r !== 0 || S.ligue) return;
    // Une seule rencontre avec les médias ce jour-là : la conférence de presse du directeur général passe avant
    if (S.rentree?.yr === S.yr) { if (S.micro?.att?.sit === 'ouv') delete S.micro.att; return; }
    const m = etat(S), g = prochain(S); if (m.att || m.fait.ouv || !g) return;
    m.fait.ouv = 1; ouvrir(S, 'ouv', { t: g.h === S.me ? g.a : g.h });
  }
  function jour(S, matchs) {
    const m = etat(S), b = matchs?.find(z => z.h === S.me || z.a === S.me);
    if (m.att && (b || S.d - m.att.d > 8)) laisser(S);
    if (b) tenir(S, b);
    const f = m.fait, une = (cle, sit, x) => { if (f[cle]) return false; f[cle] = 1; ouvrir(S, sit, x); return true; }, pr = prochain(S), adv = pr ? (pr.h === S.me ? pr.a : pr.h) : null;
    if (S.ph === 'done' && S.champ === S.me) { const s = maSerie(S); une('cpe', 'cpe', { t: s ? s.a === S.me ? s.b : s.a : null }); return; }
    if ((S.ph === 'playoffs' || S.ph === 'done') && !Vi().enVie(S)) { une('deh', 'deh'); return; }
    if (S.ph === 'playoffs') {
      const s = Eng.serieDe(S, S.me); if (!s) return;
      const k = s.a === S.me ? 0 : 1, t = k ? s.a : s.b, moi = s.w[k], eux = s.w[1 - k], no = S.po.length;
      if (!s.g.length) { const av = no > 1 ? S.po[no - 2].find(z => z.a === S.me || z.b === S.me) : null; une(`ser${no}`, 'ser', { t, ...(av ? { avant: av.a === S.me ? av.b : av.a } : {}) }); return; }
      if (moi === 3 && eux === 3) { une(`sep${no}`, 'sep', { t }); return; }
      if (eux === 3) { une(`bor${no}`, 'bor', { t }); return; }
      if (moi === 3) { une(`cha${no}`, 'cha', { t }); return; }
    }
    if (S.ph === 'season') {
      if (S.r === S.sched.length - 1) { une('der', 'der', { t: adv }); return; }
      const reste = limite(S) - S.r;
      if (reste > 0 && reste <= 3) { if (une('avl', 'avl', { t: adv })) return; } else if (reste <= 0 && reste > -4) { if (une('apl', 'apl', { t: adv })) return; }
    }
    if (!b || m.dern !== undefined && S.d - m.dern < (S.ph === 'playoffs' ? 5 : ECART)) return;
    const k = b.h === S.me ? 0 : 1, d = b.s[k] - b.s[1 - k], t = k ? b.h : b.a, gagne = d > 0, x = { b, t, gagne, s: `${Math.max(...b.s)}-${Math.min(...b.s)}` };
    const pun = (b.pn || []).reduce((n, z) => n + (z[5] || 2), 0), suite = miens(S).reverse(), n = suite.findIndex(z => (z.s[z.h === S.me ? 0 : 1] > z.s[z.h === S.me ? 1 : 0]) !== gagne), serie = n < 0 ? suite.length : n;
    const sit = d >= 5 ? 'gv' : d <= -5 ? 'gd' : pun >= 50 ? 'rob' : S.ph === 'season' && serie >= 5 ? (gagne ? 'sv' : 'sd') : null;
    if (!sit || hasard(S) > [.35, .75, 1][S.dose ?? 1]) return;
    x.nb = serie;
    if (S.r >= 5 && hasard(S) < .35) parler(S, gagne, { sit, ...x }); else ouvrir(S, sit, x);
  }
  return { QUESTIONS, FAITS, juste, TONS, JOUEUR, TITRES, STYLES, APRES, etat, ouvrir, parler, attend, repondre, laisser, reagir, rattraper, relation, motRelation, sujets, avant, jour, remplir, indice };
})();
if (typeof module !== 'undefined') module.exports = Micro;
