/* Fabriqué par outils/anglais.js à partir de src/entrevues.js : ne pas modifier ici. */
/* La banque des entrevues du repêchage : questions, réponses, notes et scènes de souper.
   Traits : c compétitif, t travaillant, f sang-froid, e esprit d'équipe.
   Une question : [famille, trait, texte, [réponse forte, moyenne, faible], condition]. Aucun accès à la page. */
const Entrevues = (() => {
  const FAMILLES = { video: 'Video session', echec: 'Failure', equipe: 'Team', ambition: 'Ambition', piege: 'Trick question', vie: 'Off the ice' };
  const QUESTIONS = [
    ['video', 'e', 'On this turnover, what were you seeing?', ['I forced the pass. That’s my mistake, not my winger’s.', 'The passing lane was open, then it closed. It happens.', 'My winger was out of position. Look, he’s late.']],
    ['video', 'c', 'Here you lose the race to the puck. Why?', ['I let up for a second. It still makes me mad to see it.', 'He had a step on me. I chose to fall back.', 'We were up 5-1, it didn’t matter anymore.']],
    ['video', 'f', 'Two minutes left, up a goal. Walk me through your play.', ['I took an extra second. I had time, nobody was on me.', 'I just wanted to get the puck out. The boards were the simplest way.', 'I’m not sure anymore. It was all happening fast, I threw it out front.']],
    ['video', 't', 'That faceoff you lost, have you worked on it since?', ['Forty a day since then. I changed my grip.', 'My coach talked to me about it, we watched it on video.', 'Not really. I usually win enough of them.'], 'pasG'],
    ['video', 'c', 'You’re slow getting up after this hit. You okay?', ['I finished my shift, then I went back to see him.', 'I was rattled. I caught my breath on the bench.', 'He should’ve been penalized. I was waiting for the ref.']],
    ['video', 'e', 'You had a teammate alone in front. Did you see him?', ['Yes, too late. I apologized on the bench.', 'I saw him, but I had a good angle.', 'I’m the scorer. Shooting is my job.'], 'pasG'],
    ['video', 't', 'Your backcheck is slow here. What’s going on?', ['I didn’t have the legs. I rebuilt my whole summer around that.', 'It was my third shift in a row.', 'Backchecking isn’t what they ask me to do.'], 'pasG'],
    ['video', 'f', 'That goal took you out of the game, didn’t it?', ['A goal’s a goal. By the next shift, I was fine.', 'A little. It took me a period.', 'Yes. I saw it over and over all night.']],

    ['echec', 't', 'Tell me about a failure.', ['I got cut at 15. I asked why, then I made a list.', 'A so-so season at 16. I learned to be patient.', 'Honestly, I can’t think of one. Things have always gone well.']],
    ['echec', 'e', 'Have you ever let your teammates down?', ['A dumb penalty in the playoffs. I talked to everyone the next day.', 'I missed a practice once. It got sorted out.', 'No. It’s more the other way around.']],
    ['echec', 'f', 'Your worst game this year, what happened after?', ['I slept fine. The next day I watched it once, not twice.', 'I was mad for a day or two.', 'It ruined my week. I thought about it all the time.']],
    ['echec', 'c', 'You lose a final. What do you do that night?', ['Nothing. I sat there in my gear for two hours.', 'I called my parents, then we ate together.', 'We went out. The season was over anyway.']],
    ['echec', 't', 'What criticism do you hear most often?', ['My first step. I’ve had a skating coach for a year.', 'My consistency. I’m working on it.', 'People talk a lot. I don’t listen to that.']],
    ['echec', 'f', 'Have you ever frozen in a big moment?', ['Yes, when I was 14. Now I breathe and look at the clock.', 'Maybe a little, like everyone.', 'I’d rather not talk about it.']],
    ['echec', 'e', 'A fight in the locker room. Where were you?', ['In the middle. I got both guys out, then we talked.', 'I waited for it to blow over. The veterans took care of it.', 'It was because of me, but I was right.']],
    ['echec', 'c', 'You got bumped to the fourth line. Your reaction?', ['I hit everything that moved. Three games later, I was back up.', 'I asked what I needed to change.', 'I thought about asking for a trade.'], 'pasG'],

    ['equipe', 'e', 'How do your teammates describe you?', ['The one who stays after to pick up pucks with the younger guys.', 'Quiet. I talk when I have to.', 'The one who wins games.']],
    ['equipe', 'e', 'A new guy shows up and takes your spot. What do you do?', ['I help him settle in. If he’s better, we win more.', 'I work to get it back.', 'I’d go see the coach. That’s not right.']],
    ['equipe', 'c', 'Would you rather win 1-0 with no points, or lose 5-4 with four?', ['Win. It’s not even a question.', 'Win… but four points is still four points.', 'This year, with the draft? The four points.']],
    ['equipe', 't', 'What time do you get to the rink?', ['First one in. The guy who drives the ice resurfacer knows me by name.', 'A good hour early, like the others.', 'On time. I don’t need more than that.']],
    ['equipe', 'e', 'Tell me about the last guy in your lineup.', ['He blocks shots nobody sees. I gave him the puck from my 30th goal.', 'A good guy. He works hard.', 'Uh… I don’t know him that well.']],
    ['equipe', 'f', 'Your coach yells at you in front of everyone. Then what?', ['I listen to what he says, not how he says it.', 'It stings in the moment. It passes.', 'I answer back. I don’t let people push me around.']],
    ['equipe', 'c', 'Ten seconds left and you’re ahead. Do you block the shot?', ['With my face, if I have to.', 'Yes, if I’m in position.', 'Ten seconds, the goalie can handle it.'], 'pasG'],
    ['equipe', 't', 'Who works hardest on your team?', ['Our third-line center. I try to keep up and I don’t always manage.', 'There are a few of us. Me too, I think.', 'Talent matters more than that.']],

    ['ambition', 't', 'Where do you see yourself in three years?', ['Wherever you tell me to be. Until then, ten more pounds and a better shot.', 'In the big league, I hope.', 'On your top line. I’m ready now.']],
    ['ambition', 'e', 'You’re asked to play a quiet role for two years. Yes?', ['Yes, if it helps the team. I’ll learn.', 'Yes, but I’d like to know the plan after that.', 'I don’t think that’s a good use of my talent.']],
    ['ambition', 'c', 'Who do you compare yourself to?', ['The guy ranked right ahead of me. I want to beat him.', 'Nobody in particular. I watch a few.', 'I don’t think about that. I’m having fun.']],
    ['ambition', 'f', 'Everyone sees you on a top line. Does that weigh on you?', ['No. They’re not the ones playing.', 'Sometimes. I talk to my dad about it.', 'Yes, a lot. I read everything they write.']],
    ['ambition', 't', 'What are you going to improve this summer?', ['My starts, my weak hand and my sleep. It’s already on the schedule.', 'My strength, I’d say.', 'Mostly I’m going to rest. It was a long year.']],
    ['ambition', 'c', 'A fifteen-year career with no Cup, or five years with one?', ['Five years. I want my name on it.', 'Fifteen years… with a shot at it every year.', 'Fifteen years, it pays better.']],
    ['ambition', 'e', 'And if we take you in the third round?', ['I’ll thank everyone at my table, then get to work.', 'I’d be disappointed, but I’d be there.', 'I think you’d be making a mistake.']],
    ['ambition', 'f', 'On draft night, you slide ten spots. What do you do?', ['I stay in my seat and keep the list. I have a good memory.', 'I’d look at my agent, I think.', 'I don’t know if I’d stay in the building.']],

    ['piege', 'f', 'Why shouldn’t we draft you?', ['If you want a guy for tomorrow morning, that’s not me. In two years, yes.', 'Uh… I don’t skate backward well enough?', 'What kind of question is that?']],
    ['piege', 'f', 'How many tennis balls fit in this room?', ['I’d measure one corner, then multiply. Say a hundred thousand?', 'A lot. Fifty thousand?', 'I… I don’t know. Does it matter?']],
    ['piege', 'c', 'Let’s arm wrestle, right here, right now.', ['Push the table back. I’m left-handed, but I’ll let you choose.', 'All right, if you really want to.', 'No thanks. I could get hurt.']],
    ['piege', 'e', 'Name a teammate you wouldn’t draft.', ['I’ll talk about me. They’re not here to answer.', 'I… I’d rather not name anyone.', 'Our goalie. He cost us the season.'], 'pasG'],
    ['piege', 'f', 'I don’t think you have what it takes. Convince me.', ['Watch my last ten games. I have nothing to add.', 'I still had a good season…', 'Then why did you invite me?']],
    ['piege', 'c', 'If you were an animal?', ['A wolverine. It’s small and nobody wants to take its meal.', 'A wolf, I think. They live in a pack.', 'My cat. He sleeps eighteen hours a day.']],
    ['piege', 't', 'Look at this list of ten words for thirty seconds. Recite it.', ['Nine. Give me the same one tomorrow, I’ll get them all.', 'Six or seven… I’m mixing them up.', 'Three. I’m not good at that.']],
    ['piege', 'e', 'Your two best friends on the team cheat on a test. What do you do?', ['I talk to them before the coach finds out. They’d understand.', 'I stay out of it.', 'Everybody does it, no?']],

    ['vie', 't', 'What does a day off look like?', ['A stretch, some wood to split at my grandfather’s, then early to bed.', 'Friends, a movie, nothing special.', 'I sleep until noon, then I play online.']],
    ['vie', 'e', 'Who helped you the most to get here?', ['My mom. She drove the winter roads at five in the morning.', 'My coaches, especially in midget.', 'Me. Nobody did my skating for me.']],
    ['vie', 'f', 'How do you handle social media?', ['My app is deleted from October to June.', 'I look a little, I don’t reply.', 'I reply when people come at me. That’s normal.']],
    ['vie', 'c', 'What do you play with your friends?', ['Anything, but I don’t let my little brother win.', 'Golf. I’m average, and that’s fine.', 'I don’t really like games where you keep score.']],
    ['vie', 't', 'How’s school going?', ['I finished two months early. I studied on the bus.', 'I’m passing. Math, less so.', 'I quit. Hockey takes up everything.']],
    ['vie', 'e', 'Have you ever volunteered?', ['I help out with adaptive hockey on Sundays. They skate better than my brother.', 'With the team, once or twice.', 'No, my agent says I could start.']],
    ['vie', 'f', 'How do you sleep the night before a big game?', ['Like a baby. I even sleep on the bus.', 'Okay, with music.', 'Not much. I play it in my head.']],
    ['vie', 'c', 'What sport did you give up for hockey?', ['Soccer. I was good, but I wasn’t the best.', 'Baseball. The seasons overlapped.', 'None. My parents had chosen for me.']],

    // Des questions qui dépendent de lui
    ['video', 'f', 'That goal through your pads, do you still think about it?', ['No. I shut the door on the next shot, that’s what counts.', 'A little. I’ve worked on my butterfly since.', 'The defenseman screened me. That’s not on me.'], 'G'],
    ['equipe', 'e', 'Your defenseman costs you a goal. What do you tell him?', ['“I’ve got the next one.” Then I tap his pads.', 'Nothing. We talk about it after the game.', 'I raise my arms. People need to know.'], 'G'],
    ['echec', 'c', 'You get pulled after three goals. What do you do on the bench?', ['I keep my mask on. I’m ready to go back in.', 'I sit down and cheer on my backup.', 'I go to the locker room.'], 'G'],
    ['video', 'c', 'One-on-one, he’s charging at you. What are you thinking?', ['About his belly button. And making him regret coming down my side.', 'Keeping my gap.', 'Not looking silly.'], 'D'],
    ['ambition', 'e', 'A defenseman who scores, or one nobody notices?', ['Don’t notice me, if we win.', 'A bit of both.', 'One who scores. That’s what gets paid.'], 'D'],
    ['vie', 't', 'You’re coming from Europe. What scares you the most?', ['The small rink. I rented one with the right dimensions all winter.', 'The language, a little. I’m taking lessons.', 'The food. And if it doesn’t work out, I go home.'], 'europe'],
    ['ambition', 'e', 'Would you come play on the farm, far from home?', ['Tomorrow morning. You don’t cross the ocean to choose your hotel.', 'Yes, for a year or two.', 'I have a clause to go home. My agent insists.'], 'europe'],
    ['piege', 't', 'Your Wingate was so-so. How do you explain it?', ['Poorly prepared. Call me back in three months and test me again.', 'My legs were heavy that morning.', 'A bike isn’t hockey.'], 'mou'],
    ['ambition', 't', 'You dominated the combine. What’s next?', ['A bike doesn’t score goals. I’m back on the ice Monday.', 'I’m happy. I’d worked hard for it.', 'It proves what I was saying: I’m ready.'], 'fort'],
    ['vie', 'f', 'Tell me about your medical file. Does it worry you?', ['No. I know my body and I do my exercises every day.', 'Sometimes, when it’s cold.', 'Who told you about that?'], 'fragile'],
    ['equipe', 'c', 'Central Scouting has you very high. Do you agree?', ['No. I should be first.', 'It’s flattering. We’ll see.', 'It matters mostly to my family.'], 'haut'],
    ['echec', 't', 'Central Scouting has you fairly low. Why?', ['Because my fall was bad. Look at what I did after that.', 'I was playing for a small team.', 'They didn’t come to see me, that’s all.'], 'bas'],
    ['vie', 'e', 'What’s it like having a brother in the league?', ['He showed me everything, then told me to go my own way.', 'People talk to me about him. I’m used to it.', 'I’m better than he was at the same age.'], 'frere'],
    ['video', 't', 'You disappear in the third period. Have you noticed?', ['Yes. I asked for my heart rate data to understand why.', 'I’ve been told. I’m trying to pace myself better.', 'It’s the coach who keeps me on the bench.'], 'pasG'],
  ];
  // Un joueur aux réponses apprises : c'est propre, c'est rond, et ça pourrait venir de n'importe qui
  const APPRISES = ['One shift at a time. I control what I can control.', 'The team is what matters. I just want to help the club win.', 'I work hard every day to become the best version of myself.', 'That’s an excellent question. I learned a lot from that experience.', 'I’m lucky to be surrounded by good people. I stay focused on the process.', 'I respect every organization. It would be an honor, wherever it is.', 'Adversity makes you grow. I always come out stronger.', 'I let my game do the talking. The rest is out of my hands.'];
  // Quand on le relance, le vernis craque
  const CRAQUE = ['Okay… my agent made me practice that one.', 'Can I start over? That’s not how we prepared it.', 'Well… yeah, the team. But I’m still owed some ice time.', 'Honestly? I don’t remember. I said that because it sounds good.', 'He looks at the door before answering. “I was told to say that.”'];
  const RELANCES = ['And the truth?', 'Give me a specific example.', 'You already told me that. Dig a little.', 'Who could confirm that for me?', 'Are you sure?'];
  const SUITES = {
    c: [['“Ask my coach how many sticks I’ve broken after a loss.”', '“I lost a card game yesterday. I’m still thinking about it.”', '“I refused to hug the guy who knocked us out. I’m not proud of it.”'], ['“I like winning. I think everyone does.”', '“Depends on the game, I’d say.”'], ['“Meh. There’s always another game.”', '“I’m not someone who gets mad over a game.”']],
    t: [['“My notebook’s in my bag. I’ve logged every workout for three years.”', '“My gym opens at six. I have the key.”', '“Call the strength coach. He kicks me out at night.”'], ['“I do enough, I think. I could do more.”', '“Depends on the week.”'], ['“I don’t have an example, not off the top of my head.”', '“During the season, I save my energy for games.”']],
    f: [['He takes a sip of water and repeats his answer, word for word, in no hurry.', '“Take your time. I’m comfortable here.”', '“My dad asks me questions like that at breakfast.”'], ['He thinks for a long time, then gives a decent answer.', '“Wait… yeah. I’d say the same thing.”'], ['He blushes, then loses his train of thought.', '“Why do you keep asking?”']],
    e: [['“Call anyone in my locker room. Pick the number.”', '“My captain texted me this morning. The whole team is watching the draft together.”', '“I’m keeping the puck from our youngest guy’s first goal. I’m giving it to him when we’re done here.”'], ['“I get along with everyone, generally.”', '“We’re not all friends, but it’s fine.”'], ['“If I score, everyone’s happy, right?”', '“I haven’t kept in touch with my old team.”']],
  };
  // La lecture du psychologue : un indice, jamais un chiffre
  const NOTES = {
    c: [['He hates losing. You can see it in his jaw.', 'A competitor, at first glance.', 'He moved up in his chair when he talked about winning.', 'There’s a fire in there.'], ['Competitive when it suits him. Worth digging into.', 'I sense neither fire nor ice.', 'Hard to read on competitiveness.'], ['Losing doesn’t seem to bother him much.', 'I’m looking for the spark. I didn’t see it.', 'He loves hockey. I’m not sure he loves fighting for it.']],
    t: [['He has a plan, and he follows it.', 'He talks about work in detail. You can’t make that up.', 'Already has the habits of a pro.', 'He knows exactly what he’s missing.'], ['He works, nothing more.', 'Good intentions. Few details.', 'He’ll do what he’s asked, probably no more.'], ['He relies a lot on his talent.', 'No concrete examples. That worries me.', 'I can’t picture him alone at the gym in July.']],
    f: [['His pace never changed one bit.', 'Calm, even when cornered.', 'He likes pressure, or he hides it very well.', 'He took his time. That’s rare at 18.'], ['A little nervous at first, better by the end.', 'Nothing alarming, nothing special.', 'He holds up, as long as you don’t push too hard.'], ['His hands were shaking under the table.', 'Pressure gets to him fast.', 'He shut down as soon as it got tougher.']],
    e: [['He talked about others before talking about himself.', 'A locker room guy, I’d put money on it.', 'He takes the blame easily. Good sign.', 'The others must follow him.'], ['Fine with his teammates, no particular warmth.', 'Neither a leader nor a problem.', 'He chooses his words when he talks about others.'], ['A lot of “I,” not much “we.”', 'He found someone to blame in under ten seconds.', 'I’d keep an eye on him in a fragile room.']],
  };
  const NOTE_APPRISE = ['Very polished answer. Almost too polished.', 'I heard the same line from another player this morning.', 'He’s reciting. I don’t know what’s behind it.'];
  const NOTE_CRAQUE = ['There’s the real one. The rest was memorized.', 'The speech comes from his agent. Be wary of what he said before.'];
  // Ce qu'on retient de lui, en deux ou trois mots
  const MOTS = { c: ['Hates losing', '', 'Not very competitive'], t: ['Hard worker', '', 'Relies on his talent'], f: ['Calm under pressure', '', 'Nervous'], e: ['Team player', '', 'Plays for himself'] };
  // Le souper : on le voit avec les autres, sans table entre vous
  const SOUPER = {
    c: [['He lost at darts to your assistant. He demanded a rematch, then another.', 'A game was on at the restaurant. He stopped eating in overtime.'], ['Your assistant beat him at darts. He laughed and changed the subject.', 'We talked about the final. He couldn’t remember the score.']],
    t: [['He turned down dessert and asked what time the hotel gym opened.', 'He asked twenty questions about your strength coach. He was taking notes.'], ['He already had his summer plan: three weeks at the beach.', 'When training came up, he looked at his phone.']],
    f: [['A glass spilled on him. He smiled, dried off and finished his sentence.', 'A fan got in his face on the way out. He shook their hand.'], ['The waiter brought the wrong dish. He sulked the whole meal.', 'He barely spoke. He checked three times what was being written about him.']],
    e: [['He thanked the waiter by name and cleared his own plate.', 'He spent the evening telling stories of his teammates’ best plays.'], ['He served himself first and only talked about himself.', 'He laughed about a teammate cut the day before. Nobody else laughed.']],
  };
  const SOUPER_VRAI = 'Away from the interview table, he talks the way he did this afternoon. No mask.';
  const SOUPER_FAUX = 'Away from the interview table, he’s someone else. His nice answers were memorized.';
  // Ce qu'on raconte de lui avant de le rencontrer : une réputation, vraie la plupart du temps. [bonne, mauvaise]
  const REPUTATION = {
    c: [['A competitor, according to his coach.', 'They say he hates losing, even at cards.'], ['People wonder if he really has the fire.', 'Some find him too relaxed.']],
    t: [['First one at the gym, they say.', 'His work habits are praised everywhere.'], ['They say he relies a lot on his talent.', 'His coaches would like to see him work more.']],
    f: [['He’s said to be calm in big moments.', 'Pressure doesn’t seem to reach him.'], ['He’s said to be nervous in big games.', 'Word is he slept badly during the playoffs.']],
    e: [['Captain of his team, loved by all.', 'His teammates speak well of him.'], ['There’s talk of a personality that needs guidance.', 'Word is he plays a bit for his points.']],
  };
  // Les plaidoyers des dépisteurs à la réunion : [condition, phrase]. {x} : celui qu'il défend, {y} : l'autre
  const POUR = [
    ['tete', 'I’m putting my reputation on it: {x} plays on our top two lines.'], ['tete', 'In five years, you’ll thank me for {x}.'], ['tete', 'You look at the points. I look at how {x} gets them.'], ['tete', '{x} makes his teammates better. You can’t teach that.'],
    ['tout', 'I’ve seen both. When the game gets tough, I want {x}.'], ['tout', '{y} has peaked. {x} is just getting started.'], ['tout', 'With {y}, we know what we’re buying. With {x}, we could win big.'], ['tout', 'Nobody in this room is fighting for {y}. I’m fighting for {x}.'], ['tout', 'If {x} slides to us and we pass, I’ll never sleep again.'], ['tout', '{y} is fine. {x} is special.'],
    ['vu', 'I’ve seen him {n} times, {x}. Not once did I leave disappointed.'], ['vu', 'You saw him one night. I saw him {n}. {x} is better than his file.'],
    ['region', 'I know his coach in {ville}. He’s never talked about a player the way he talks about {x}.'], ['region', 'In {ville}, {x} plays against older guys and holds his own.'],
    ['test', '{x} finished {test} at the combine. {y} isn’t in the same class.'], ['test', 'Look at the combine: {x}, {test}. The engine is there.'],
    ['marge', '{x} has never touched a barbell. Picture him with fifteen more pounds.'], ['bati', '{y} is already built like a man. He’s done growing. {x} isn’t.'],
    ['genou', '{y}’s medical file scares me. I take {x} and I sleep fine.'], ['saison', 'His stat line speaks for itself: {saison}. Give me {x}.'],
    ['besoin', 'We’re short on {poste}. {x} fixes that, {y} doesn’t.'], ['caractere', 'You met him, {x}. “{mot}”: that’s what we look for here.'],
  ];
  // Ce qu'on voit pendant qu'il répond, selon le ton de la réponse
  const GESTES = [
    ['He answers without hesitating.', 'He looks you in the eye.', 'He sits up in his chair.', 'He nods before you even finish the question.', 'He puts his hands flat on the table.', 'He smiles, then turns serious again.', 'He lets two seconds go by, on purpose.'],
    ['He thinks for a moment.', 'He looks at the ceiling.', 'He plays with his bracelet.', 'He takes a sip of water.', 'He shrugs.', 'He searches for his words.', 'He glances at your assistant.'],
    ['He looks at the floor.', 'He crosses his arms.', 'He sighs.', 'He checks the time.', 'His leg is moving under the table.', 'He answers too quickly.', 'He laughs, but nobody else does.'],
  ];
  // Un détail bien à lui, ajouté à une réponse sur deux : [condition, phrase]
  const COULEURS = [
    ['', '“In {ville}, we had to shovel the rink before we could play.”'], ['', '“The whole street I grew up on, in {ville}, will be watching the draft.”'], ['', '“My first coach still calls me every Sunday.”'], ['', '“I kept my first skates. They’re in my bag.”'], ['', '“I moved to {ville} at fifteen. I learned to do my own laundry.”'], ['', '“My billet family in {ville} is a second family.”'],
    ['', '“We’d ride the bus eight hours to play one game.”'], ['', '“My dad drove the ice resurfacer. I had the ice to myself in the morning.”'], ['', '“I have two little sisters. They don’t let me get away with anything.”'], ['ici', '“In {pj} games this season, I missed just one, for an exam.”'],
    ['F', '“I finished with {pts} points. There are ten more I should’ve had.”'], ['F', '“I played all three forward positions this year. I don’t mind.”'], ['F', '“I watch my faceoffs before I watch my goals.”'],
    ['D', '“People only talk about a defenseman when he messes up.”'], ['D', '“I was a forward until I was thirteen. I still think a bit like them.”'], ['D', '“I’ve had four different partners this season.”'],
    ['G', '“I went in net because my brother wanted to shoot.”'], ['G', '“I talk to my posts. Yes, I know.”'], ['G', '“I paint my own masks.”'],
    ['europe', '“Back home, I was playing against thirty-year-old men.”'], ['europe', '“I learned French from comic books.”'], ['europe', '“I’d never played on a small rink before this week.”'], ['europe', '“My parents get up in the middle of the night to follow the draft.”'],
  ];
  return { GESTES, COULEURS, REPUTATION, FAMILLES, QUESTIONS, APPRISES, CRAQUE, RELANCES, SUITES, NOTES, NOTE_APPRISE, NOTE_CRAQUE, MOTS, SOUPER, SOUPER_VRAI, SOUPER_FAUX, POUR };
})();
if (typeof module !== 'undefined') module.exports = Entrevues;
