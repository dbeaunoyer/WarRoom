/* Fabriqué par outils/anglais.js à partir de src/vie.js : ne pas modifier ici. */
/* La vie de vestiaire : le souper des recrues, les accrochages, le trophée d'après-victoire, la barbe des séries,
   les voyages et les premières fois. Aucun accès à la page.
   Un seul moment attend ta réponse à la fois (S.vie.att) ; sans réponse, le capitaine s'en occupe.
   Le hasard vient de la date et du club : recharger la partie ne change pas la suite. */
const Vie = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const V = () => typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js');
  const Presse = () => typeof News !== 'undefined' ? News : require('./news.js');
  const Rec = () => typeof Recits !== 'undefined' ? Recits : require('./recits.js');
  const borne = x => Math.max(0, Math.min(100, x)), nom = p => `${p.f} ${p.l}`;
  const Fin = () => typeof Retraite !== 'undefined' ? Retraite : require('./retraite.js');
  const DELAI = 6, ECART = 12;

  /* ---------- Outils ---------- */
  function etat(S) {
    if (!S.vie || S.vie.an !== S.yr) S.vie = { an: S.yr, fait: {}, hist: [], tir: 0, tro: null, passe: S.vie?.tro ? { k: S.vie.tro.k } : S.vie?.passe };
    return S.vie;
  }
  function hasard(S) {
    const v = etat(S); v.tir++;
    let t = (S.yr * 7919 + S.d * 104729 + S.me * 1299709 + v.tir * 15485863 + (S.P[0]?.n || 0) * 31 + (S.ts || 0) % 1e6) >>> 0;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const parmi = (S, l) => l[Math.floor(hasard(S) * l.length)];
  // Une phrase ne revient pas avant que les autres de sa famille aient servi
  function dire(S, cle, liste) {
    const vus = (S.varies ||= {})['vie_' + cle] ||= [], libres = liste.map((x, i) => i).filter(i => !vus.includes(i)), i = libres.length ? parmi(S, libres) : 0;
    vus.push(i); while (vus.length >= liste.length) vus.shift();
    return liste[i];
  }
  const club = S => Eng.roster(S, S.me), sains = S => club(S).filter(p => !p.inj);
  const paire = (a, b) => a < b ? `${a}-${b}` : `${b}-${a}`;
  const lien = (S, a, b) => (S.liens ||= {})[paire(a, b)] ||= { f: 0, h: 0, yr: S.yr };
  const rapprocher = (S, a, b, n) => { const r = lien(S, a, b); r.f = Math.min(100, Math.max(r.f, 25) + n); r.h = Math.max(0, r.h - n); r.yr = S.yr; };
  const bouge = (p, d) => { p.moral = borne(V().moral(p) + d); };
  const tous = (S, d) => club(S).forEach(p => bouge(p, d));
  const groupe = S => { const l = club(S); return Math.round(l.reduce((s, p) => s + V().moral(p), 0) / (l.length || 1)); };
  const annee = S => `${2025 + S.yr}-${String(26 + S.yr).slice(-2)}`;
  const date = (S, d = S.d) => new Date(Date.UTC(2025 + S.yr, 9, 2 + d)).toLocaleDateString('en-US', { day: 'numeric', month: 'long', timeZone: 'UTC' }).replace(/^1 /, '1er ');
  const souvenir = (S, p, texte) => { (p.fil ||= []).push([annee(S), texte]); };
  const auClub = (S, x) => S.P[x].t === S.me;
  const matchsAvant = p => (p.car || []).reduce((s, c) => s + (c.s?.[0] || 0), 0), butsAvant = p => (p.car || []).reduce((s, c) => s + (c.s?.[1] || 0), 0);
  const recrue = p => p.age <= 24 && (p.sais || 0) <= 1 && matchsAvant(p) <= 25;
  const capitaine = S => S.P[S.capitaine]?.t === S.me ? S.P[S.capitaine] : club(S).sort((a, b) => V().leadership(b) - V().leadership(a))[0];
  const veterans = S => sains(S).filter(p => p.age >= 29).sort((a, b) => V().leadership(b) - V().leadership(a));
  const prochain = S => S.ph === 'season' || S.ph === 'playoffs' ? Eng.today(S).find(g => g.h === S.me || g.a === S.me) : null;
  const argent = n => `$${String(Math.round(n / 100) * 100).replace(/\B(?=(\d{3})+$)/g, ',')}`;
  const reagir = (S, p, d, dit) => ({ i: p.i, d, dit: `“\u00a0${dit}\u00a0”` });

  /* ---------- Les moments à décider ---------- */
  const COSTUMES = ['dressed as a lobster', 'dressed as a bride', 'dressed as a chicken', 'dressed as Elvis', 'dressed as a ballerina', 'dressed as a mailman', 'dressed as a pirate', 'dressed as a banana', 'dressed as a monk', 'dressed as a pink cowboy', 'dressed as a hot dog', 'dressed as the tooth fairy', 'dressed as Santa Claus', 'dressed as a chef', 'dressed as a unicorn', 'dressed as a gondolier'];
  const PLATS = ['Prime rib', 'Lobster', 'Seafood platter', '60-day dry-aged steak', 'King crab', 'Filet mignon'], DESSERTS = ['Dessert, “for the table”', 'Second dessert, “to be polite”', 'The cake ordered by mistake', 'Three rounds of tiramisu', 'A cheese plate nobody touched'];
  const M = {
    trophee: {
      titre: 'The locker room trophy', n: 'The trophy',
      quand: S => S.ph === 'season' && S.r >= 1 && S.r <= 8 ? {} : null,
      sous: () => ['An object for winning nights', 'The last winner hands it to a teammate'],
      avis: S => [capitaine(S), 'your captain', dire(S, 'tro', ['It has to be something ridiculous, otherwise it’s worthless. The guys will fight over it.', 'Every good team has one. Choose well, we’ll be dragging it around until June.', 'Last year, on my old team, it was a duck. We lost 50 games. Choose better.', 'It has to look good in photos and be embarrassing to wear.'])],
      choix: () => Object.entries(OBJETS).map(([k, o]) => [k, o.n, o.t]),
      parDefaut: S => parmi(S, Object.keys(OBJETS)),
      regler(S, x, k) { const v = etat(S), o = OBJETS[k], p = capitaine(S); v.tro = { k, i: null, n: {} }; tous(S, 1);
        return { scene: `${o.scene} The trophy is now waiting for its first win.`, reactions: [reagir(S, p, 1, dire(S, 'trr', ['Perfect. It’s ugly, it’s heavy, it’s us.', 'I want to be the first to get it.', 'My kids are going to ask why Daddy is wearing that.', 'Now we have a reason to win.']))], change: [['After every win', 'The trophy changes hands. You can follow the count in the Locker Room tab.']] }; }
    },
    souper: {
      titre: 'Rookie dinner', n: 'Dinner',
      quand(S) { const g = prochain(S), l = sains(S).filter(p => recrue(p) && p.s[0] >= 3); return S.ph === 'season' && S.r >= 9 && S.r <= 34 && g?.a === S.me && l.length ? { l: l.sort((a, b) => a.age - b.age).slice(0, 4).map(p => p.i), v: S.teams[g.h].city } : null; },
      cree(S, x) { const n = sains(S).length, plat = 260 * n + Math.floor(hasard(S) * 900), vin = 5200 + Math.floor(hasard(S) * 9800), des = 900 + Math.floor(hasard(S) * 1300), vet = veterans(S)[0] || capitaine(S);
        x.cos = x.l.map(() => dire(S, 'cos', COSTUMES)); x.fac = [[`${dire(S, 'plat', PLATS)} for ${n}`, plat], [`${de(vet.l)} bottles`, vin], [dire(S, 'des', DESSERTS), des]].map(([t, m]) => [t, Math.round(m / 100) * 100]); },
      sous: (S, x) => [`Tonight, ${a(x.v)}`, x.l.length > 1 ? `${NB[x.l.length]} rookies, a restaurant picked by the veterans` : 'Just one rookie, a restaurant picked by the veterans'],
      avis: (S, x) => [capitaine(S), 'your captain', `${x.l.slice(0, 2).map((i, k) => `${S.P[i].l} ${k ? '' : 'is coming '}${x.cos[k]}`).join(', ')}. ${dire(S, 'soa', ['The wine list is twelve pages long. We only ask one thing: will you let us go?', 'We booked the back room. The owner of the place looks happy, too happy.', 'It’s tradition. I went through it my first year, and I still remember it.', 'It’s going to cost somebody a lot. Do you want to step in, or sleep soundly?', 'Nobody leaves before midnight, but everybody’s at practice tomorrow. Promise.'])}`],
      choix: (S, x) => [['amuse', 'Amusez-vous', x.l.length > 1 ? 'The group loves it. A kid on a small salary might find it less funny.' : 'The group loves it. The kid is looking at the prices.'], ['plafond', 'Yes, but with a cap', 'Less wine, fewer memories. Nobody’s mad.'], ['carte', 'Slip the waiter your card', 'The rookies won’t forget it. Neither will the owner.']],
      parDefaut: () => 'amuse', expire: (S, x) => !x.l.some(i => auClub(S, i)),
      regler(S, x, k) {
        const J = x.l.map(i => S.P[i]).filter(p => p.t === S.me), j = J[0] || sains(S)[0], vets = veterans(S), vet = vets[0] || capitaine(S), vet2 = vets[1] || vet, r = [], change = [], total = x.fac.reduce((s, f) => s + f[1], 0), seul = J.length < 2;
        const fete = dire(S, 'sos', [`${j.l} sang standing on a chair.`, `${j.l} gave a three-minute speech about the honor of being there. Nobody understood a word, everybody cried.`, `${j.l} served the veterans all night, a towel over his arm.`, `${j.l} lost the coin flip, then best of three, then best of five.`, `The waiter asked ${j.l} for an autograph. He thought he was the singer.`, `${j.l} told the story of his worst date. The table couldn’t finish dessert.`]);
        let scene;
        if (k === 'amuse') { tous(S, 3); scene = `${fete} ${seul ? `He held out his card, hand shaking, then the waiter came back: ${vet.l}${vet2 !== vet ? ` and ${vet2.l} had` : ' had'} already paid for everything.` : `The bill came to ${argent(total)}. ${J[1].l} held out his card, hand shaking, then the waiter came back: ${vet.l} had already covered two-thirds.`}`; J.forEach(p => bouge(p, 3)); r.push(reagir(S, j, 6, dire(S, 'soj', ['My mom saw the picture. I’m a dead man.', 'I’ve never been so embarrassed. It was the best night of the year.', 'I got half the jokes. I laughed at all of them.', 'I guess I’m one of the guys now.']))); if (vet !== j) r.push(reagir(S, vet, 3, dire(S, 'sov', ['My first year, I’m the one who paid. All of it.', 'He hung in there. I like that.', 'I have a headache, and I regret nothing.', 'We’re doing it again next year. With different ones.'])));
          const radin = J.slice(1).find(p => (p.k?.sal || 0) < 1100); if (radin) { bouge(radin, -5); r.push(reagir(S, radin, -2, dire(S, 'sor', ['That costume was hot in there.', 'I looked at my bank account this morning. Bad idea.', 'It was funny. For the others.']))); }
          if (hasard(S) < .2) { club(S).forEach(p => p.c = Math.max(40, p.c - 5)); change.push(['The next day’s practice', 'The legs were heavy. The coach understood without asking.']); } }
        else if (k === 'plafond') { tous(S, 1); scene = `${fete} Nobody ordered the four-figure bottle, and everyone was in bed at a reasonable hour.`; r.push(reagir(S, j, 1, dire(S, 'sop', ['Fine by me. I still have a bank account.', 'A nice quiet evening.', 'Nobody put a cap on the costume, though.']))); if (vet !== j) r.push(reagir(S, vet, 0, dire(S, 'soq', ['Back in my day, there was no cap.', 'It’s wiser. It’s duller, too.', 'The boss is watching. That’s his job.']))); }
        else { tous(S, 2); J.forEach(p => bouge(p, 5)); S.confiance = borne((S.confiance ?? 60) - 1); scene = `${fete} When it came time to pay, the waiter shook his head: someone had already left a card. Yours. ${argent(total)}, tip not included.`; r.push(reagir(S, j, 7, dire(S, 'soc', ['He paid? Him? I’m going to block shots with my face.', 'My dad told me to thank you. Me too.', 'I didn’t even know you knew where we were.']))); change.push(['The owner', 'He saw the bill go by. He smiled, but he saw it.']); }
        if (vet !== j) { rapprocher(S, j.i, vet.i, 18); change.push([`${j.l} and ${vet.l}`, S.liens[paire(j.i, vet.i)].f >= 40 ? 'A bond was formed. They look for each other on the ice.' : 'They talk more since that night.']); }
        J.forEach(p => souvenir(S, p, `Rookie dinner, ${a(x.v)}. ${maj(x.cos[x.l.indexOf(p.i)])}.`));
        return { scene, reactions: r, change };
      }
    },
    voyage: {
      titre: 'A trip for two', n: 'Trip',
      quand(S) { const g = prochain(S); return S.ph === 'season' && S.r >= 36 && S.r <= 52 && g?.a === S.me ? { v: S.teams[g.h].city } : null; },
      sous: (S, x) => ['Two road games, one extra seat per player', `First stop: ${x.v}`],
      avis: S => [capitaine(S), 'your captain', dire(S, 'voa', ['Once a year, we bring someone along. You choose who. Careful, everyone has already called home.', 'The plane is booked, so are the rooms. All that’s missing is the guests.', 'It’s the trip the guys have been waiting for since October. Tell us who we’re bringing.'])],
      choix: () => [['peres', 'The dads', 'They’ll criticize the power play. Their boys will play out of their skin.'], ['meres', 'The moms', 'The plane will never have been so clean. Watch out for the photo albums.'], ['mentors', 'Childhood mentors', 'The first coach, the uncle, the neighbor who drove to the rink.'], ['non', 'Not this year', 'We keep our minds on hockey. A few will be disappointed.']],
      parDefaut: S => parmi(S, ['peres', 'meres']),
      regler(S, x, k) {
        if (k === 'non') { tous(S, -2); const p = capitaine(S); return { scene: 'The plane left with empty seats. Nobody said anything, and that was kind of the problem.', reactions: [reagir(S, p, -2, dire(S, 'von', ['My dad had already packed his suitcase.', 'We understand. We’re still disappointed.', 'Next year, maybe.']))], change: [] }; }
        const L = sains(S), p = parmi(S, L.filter(z => z.age <= 25)) || parmi(S, L), q = parmi(S, L.filter(z => z !== p)), qui = { peres: 'dads’', meres: 'moms’', mentors: 'mentors' }[k];
        tous(S, 3); bouge(p, 4); etat(S).voy = { d: S.d, k };
        const scene = { peres: dire(S, 'vop', [`${de(p.l)} father gave the goalie his instructions during warm-up. The goalie nodded.`, `${de(p.l)} dad explained the forecheck to the whole plane, using salt shakers.`, `Twenty-three dads in the same box, and not two who agree on the top line.`, `${de(p.l)} father dusted off his old coaching jacket for the occasion. He still had his whistle.`]), meres: dire(S, 'vom', [`${de(p.l)} mother showed the bath pictures to all of row 12.`, `They made the beds at the hotel. The hotel sent a thank-you note.`, `${de(p.l)} mother asked the coach why her boy wasn’t playing more. In front of everyone.`, `They yelled louder than the entire arena, and the referee heard his name.`]), mentors: dire(S, 'voe', [`${p.l} brought the man who used to open the rink at five in the morning. He cried during the anthem. They both cried.`, `The neighbor who drove ${p.l} to practice got a jersey with her name on it.`, `${de(p.l)} first coach still had the sheet with his first stats, folded in his wallet.`]) }[k];
        souvenir(S, p, `The ${qui} trip, ${a(x.v)}`);
        return { scene, reactions: [reagir(S, p, 7, dire(S, 'vor', ['Everything I have starts there.', 'We didn’t sleep. We talked all night.', 'I’d never seen him so proud.', 'It reminded me why I play.'])), reagir(S, q, 3, dire(S, 'voq', ['He ate all my dessert, then he gave me advice.', 'They exchanged phone numbers. We’re done for.', 'The best trip of the year, by far.']))], change: [['Next game', 'They’ll be in the stands. You never forget a goal scored in front of them.']] };
      }
    },
    retraite: {
      titre: 'Two days together', n: 'Retirement',
      quand: S => S.ph === 'season' && S.r >= 56 && S.r <= 74 && S.gap >= 2 ? {} : null,
      sous: () => ['A gap in the schedule', 'The team gets away together, far from the rink'],
      avis: S => [{ l: '', f: Rec().coach(S.me) }, 'your coach', dire(S, 'rea', ['They see each other every day, but they don’t look at each other anymore. Let’s take them somewhere.', 'It’s a long season. Two days without a puck can be worth more than ten practices.', 'Pick the place. I’ll take care of the bus.'])],
      choix: () => [['chalet', 'A cabin in the woods', 'The fireplace, the snowshoes, no signal. The lines grow closer.'], ['peche', 'Fishing', 'Silence settles a lot of quarrels.'], ['golf', 'Golf in the sun', 'We recharge the batteries.'], ['casino', 'The casino', 'The group will have a blast. One wallet, less so.']],
      parDefaut: S => parmi(S, ['chalet', 'peche', 'golf']),
      regler(S, x, k) {
        const L = sains(S), p = parmi(S, L), q = parmi(S, L.filter(z => z !== p)), change = []; let scene, r;
        if (k === 'chalet') { tous(S, 2); (typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js')).roder(S, 3);
          scene = dire(S, 'rec', [`The power was out all evening. ${p.l} pulled out his guitar. He knows two songs.`, `${p.l} burned dinner. Everyone ate it anyway, and lied.`, `The boot hockey tournament ended at midnight, in the snow. Score unknown, three protests.`, `${p.l} and ${q.l} got lost on snowshoes. They were found a hundred feet from the cabin.`]); change.push(['Line chemistry', 'It goes up a notch across the board.']); r = ['We talked, for real.', 'No phone for two days. I survived.', 'I now know everybody’s snoring.']; }
        else if (k === 'peche') { tous(S, 1.5); let n = 0; const dans = new Set(club(S).map(z => z.i)); for (const [z, l] of Object.entries(S.liens || {})) { const [i, j] = z.split('-').map(Number); if (dans.has(i) && dans.has(j) && l.h >= 15) { l.h = Math.max(0, l.h - 25); n++; } }
          scene = dire(S, 'rep', [`${p.l} pulled out a trout the size of a finger and demanded a photo. ${q.l} swears he lost a monster.`, `Six hours in a rowboat with ${q.l} fixes everything, says ${p.l}. Or it fixes one of the two.`, `Nobody caught anything, except ${p.l}, who caught a hook in his hat.`]); change.push(['The quarrels', n ? 'They’ve lost their edge.' : 'There were none to settle. All the better.']); r = ['The fish was this big. No, bigger.', 'Silence feels good.', 'I found out I don’t like fishing. But I like the guys.']; }
        else if (k === 'golf') { tous(S, 2); club(S).forEach(z => z.c = Math.min(100, z.c + 8)); scene = dire(S, 'reg', [`${p.l} hit three balls into the same pond. On the fourth, he threw the club. It flew better.`, `${q.l} fell asleep in the sun with a cap on his belly. The mark is still there.`, `${p.l} claims an 84. His foursome says it was more like a 97.`]); change.push(['Condition', 'The legs are rested.']); r = ['So the sun still exists.', 'My skin is burned and my spirits are through the roof.', 'I like my wrist shot better than my tee shot.']; }
        else { tous(S, 4); bouge(p, -8); scene = dire(S, 'rek', [`${q.l} left with ${de(p.l)} chips. And his watch.`, `${p.l} had a foolproof system. It took twenty minutes to fail.`, `The blackjack table applauded when ${p.l} finally stood up.`]); change.push([p.l, 'He promised never to gamble again. He promised that last year too.']); r = ['A crazy night. We were all there.', 'I won enough to pay for the cab.', 'What happens there stays there.']; }
        rapprocher(S, p.i, q.i, 15);
        return { scene, reactions: [reagir(S, q, k === 'casino' ? 4 : 2, dire(S, 'rr' + k, r))], change };
      }
    },
    plateau: {
      titre: 'A big number', n: 'Milestone',
      quand(S) { const p = sains(S).find(z => palier(z)); return p && (S.ph === 'season' || S.ph === 'playoffs') ? { i: p.i, n: palier(p) } : null; },
      sous: (S, x) => [`${((n,m)=>n+" "+(+n===1?m:m+"s"))(x.n,'game')}`, `${nom(S.P[x.i])}, ${((n,m)=>n+" "+(+n===1?m:m+"s"))(S.P[x.i].age,'yr')}, the same hockey bag since the beginning`],
      avis: (S, x) => { const c = capitaine(S), z = c.i === x.i ? veterans(S).find(p => p.i !== x.i) || c : c; return [z, z.i === S.capitaine ? 'your captain' : 'in the room', dire(S, 'pla', [`${((n,m)=>n+" "+(+n===1?m:m+"s"))(x.n,'game')}, with everything he’s blocked. We have to mark that properly.`, 'He’ll say he doesn’t want anything. He’ll be lying.', 'His family is in town. What do we do?', 'The kids don’t realize what it takes to play that many. Let’s show them.'])]; },
      choix: () => [['baton', 'A silver stick', 'The classic gift, presented at center ice before the game.'], ['famille', 'A trip for his family', 'For the ones who looked after the kids during all those games.'], ['souper', 'A dinner with the whole team', 'Speeches, old photos, half-true stories.']],
      parDefaut: () => 'baton', expire: (S, x) => !auClub(S, x.i),
      regler(S, x, k) {
        const p = S.P[x.i], q = parmi(S, sains(S).filter(z => z.i !== p.i)); (p.vie ||= {}).pl = x.n; let scene, change = [];
        if (k === 'baton') { bouge(p, 7); S.fans = borne((S.fans ?? 55) + 1); scene = dire(S, 'plb', [`The crowd rose before the announcement even came. ${p.l} lifted the silver stick, and the bench banged on the boards until the faceoff.`, `${p.l} took the stick, then the microphone. He said thank you eleven times.`, `His kids pushed the cart to center ice. The littlest one dropped the stick. The stick is fine.`]); change.push(['The fans', 'They loved the ceremony.']); }
        else if (k === 'famille') { bouge(p, 10); scene = dire(S, 'plf', [`${p.l} said nothing for a long moment. His partner answered for him.`, `The envelope held four plane tickets. ${p.l} looked at his daughters, and the room looked at its skates.`, `“She’s the one who played ${((n,m)=>n+" "+(+n===1?m:m+"s"))(x.n,'game')},” said ${p.l}, pointing to his wife.`]); }
        else { bouge(p, 5); tous(S, 2); if (q) rapprocher(S, p.i, q.i, 18); scene = dire(S, 'pls', [`Someone dug up his draft photo. The haircut got its own speech.`, `${q?.l || 'One of the kids'} did an impression of ${de(p.l)} that will go down in history.`, `The locker room stories went on until one in the morning. Some of them may have been true.`]); change.push([`${p.l}${q ? ` and ${q.l}` : ''}`, 'They grew closer.']); }
        souvenir(S, p, `${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(x.n)} game in the big league, ${date(S)}`);
        return { scene, reactions: [reagir(S, p, { baton: 7, famille: 10, souper: 7 }[k], dire(S, 'plr', ['The first one was yesterday. I swear.', 'Thanks. Everything hurts, but thanks.', 'I still want a few more.', 'I wasn’t supposed to play ten.']))], change };
      }
    },
    accrochage: {
      titre: 'Dust-up at practice', n: 'Dust-up', quand: () => null,
      sous: (S, x) => [`${S.P[x.a].l} vs. ${S.P[x.b].l}`, x.s >= 3 ? `After ${x.s} straight losses` : 'The room is on edge'],
      scene: (S, x) => dire(S, 'aco', [`${S.P[x.a].l} finishes his check on ${S.P[x.b].l} in the middle of a drill. The gloves come off. The whistle is no use anymore.`, `One slash too many, one word too many. ${S.P[x.a].l} and ${S.P[x.b].l} roll around on the ice while the others watch.`, `${S.P[x.b].l} laughs at ${de(S.P[x.a].l)} botched pass. Bad timing. It takes three men to separate them.`, `Everyone heard ${S.P[x.a].l} yell at ${S.P[x.b].l}. Then everyone saw what came next.`, `A one-on-one drill is done one-on-one. ${S.P[x.a].l} and ${S.P[x.b].l} took it literally.`]),
      avis: S => [{ l: '', f: Rec().coach(S.me) }, 'your coach', dire(S, 'aca', ['It’s been simmering for a week. Me, I’d let them get it off their chests.', 'I’d rather have this than guys who don’t care. But something has to be done.', 'The others are watching what you’ll do. Not what I’ll do.', 'I can handle the ice. The rest is your office.'])],
      choix: () => [['laisser', 'Let it go', 'It could clear the air and wake the team up. Or split it in two.'], ['asseoir', 'Sit them down together', 'A three-way meeting in your office. Slower, safer.'], ['trio', 'Pair them in practice', 'A week side by side in every drill. A real gamble.'], ['pizza', 'Buy pizza for everyone', 'We laugh about it. The problem stays.']],
      parDefaut: () => 'asseoir', expire: (S, x) => !auClub(S, x.a) || !auClub(S, x.b),
      regler(S, x, k) {
        const p = S.P[x.a], q = S.P[x.b], l = lien(S, p.i, q.i), de100 = hasard(S), r = [], change = []; let scene;
        const paix = (h, t) => { l.h = Math.min(l.h, h); change.push([`${p.l} and ${q.l}`, t]); }, pire = (n, t) => { l.h = Math.min(100, l.h + n); change.push([`${p.l} and ${q.l}`, t]); };
        if (k === 'laisser') { if (de100 < .55) { tous(S, 3); paix(10, 'It’s settled, their way.'); scene = dire(S, 'acl', [`The next day, ${p.l} had a black eye and ${q.l} brought him a coffee. The room breathed again.`, `They never talked about it again. But next game, it was ${q.l} who jumped into the scrum for ${p.l}.`]); r.push(reagir(S, p, 3, dire(S, 'acp', ['He throws a good punch, that son of a gun.', 'It’s done. Moving on.']))); } else { tous(S, -3); pire(10, 'The rivalry has festered. Better keep them apart.'); scene = `Silence took over the room, then two corners formed. ${de(p.l)} corner, and ${de(q.l)} corner.`; r.push(reagir(S, q, -3, dire(S, 'acq', ['As long as he’s here, I have nothing to say.', 'Nobody did anything. Noted.']))); } }
        else if (k === 'asseoir') { if (de100 < .8) { tous(S, 1); paix(20, 'They respect each other. It’s a start.'); scene = dire(S, 'acs', [`Ten minutes of silence, then ${q.l} started. An hour later, they walked out talking about fishing.`, `${p.l} spoke first. It was about everything, except Tuesday’s drill.`, `You closed the door and put two coffees on the desk. They drank them cold, but they talked.`]); r.push(reagir(S, p, 1, dire(S, 'act', ['We won’t go on vacation together. But we’re fine.', 'He had his reasons. So did I.']))); } else { change.push([`${p.l} and ${q.l}`, 'Nothing is settled. Keep them away from each other.']); scene = `They nodded at the right times. In the hallway, they went their separate ways.`; r.push(reagir(S, q, -1, 'I said what he wanted to hear.')); } }
        else if (k === 'trio') { if (de100 < .5) { tous(S, 2); l.h = 0; l.f = Math.max(l.f, 48); change.push([`${p.l} and ${q.l}`, 'A real duo. Try them together.']); scene = dire(S, 'acj', [`Monday, not a word. Wednesday, a pass. Friday, ${p.l} finished ${de(q.l)} sentence.`, `After chasing the same puck long enough, they ended up chasing it together.`]); r.push(reagir(S, q, 4, dire(S, 'acu', ['Turns out the big goof is funny.', 'We were seeing the same game. We’d just never said it.']))); } else { tous(S, -2); pire(15, 'The gamble didn’t pay off. It’s worse than before.'); scene = `Three days. That’s how long it took before round two. ${q.l} left the ice first.`; r.push(reagir(S, p, -4, 'Never again on the same line. Never.')); } }
        else { tous(S, 2); l.h = Math.max(0, l.h - 10); change.push([`${p.l} and ${q.l}`, 'They ate at two different tables.']); scene = dire(S, 'acz', ['Fourteen pizzas, not a crust left. Everyone laughed, except two.', 'The delivery guy asked if it was a party. Nobody knew what to answer.']); r.push(reagir(S, parmi(S, sains(S)), 2, dire(S, 'acy', ['Pizza on a Tuesday? Fight more often.', 'All-dressed. The boss knows his people.']))); }
        return { scene, reactions: r, change };
      }
    },
    adieu: {
      titre: 'Before the game', n: 'His last game',
      quand: () => null, // ouvert par Retraite, le jour du dernier match à la maison
      expire: (S, x) => !auClub(S, x.i),
      sous: (S, x) => [nom(S.P[x.i]), `No. ${S.P[x.i].n} · ${((n,m)=>n+" "+(+n===1?m:m+"s"))(Fin().matchs(S.P[x.i]),'game')}`],
      scene: S => dire(S, 'adi', ['He sat alone on the bench half an hour before everyone.', 'He laced his skates twice. The first time was fine.', 'His parents are in section 112. He pretended not to see them.', 'He went around the locker room and shook every trainer’s hand.']),
      avis: S => [capitaine(S), 'your captain', dire(S, 'ada', ['Whatever you choose, the guys will be behind him.', 'Do it right. The kids are watching how we treat our old guys.', 'He’ll say he doesn’t want anything. Don’t listen to him.'])],
      choix: (S, x) => [['fete', 'A ceremony before the faceoff', 'Pleases the fans and the room.'], ['match', 'Have him start the game', `Pleases ${S.P[x.i].l} a lot.`], ['rien', 'Nothing special, we’re playing to win', `Upsets ${S.P[x.i].l} and the veterans.`]],
      parDefaut: () => 'match',
      regler(S, x, k) {
        const p = S.P[x.i], vieux = club(S).filter(q => q.age >= 31 && q !== p), change = []; let scene, d, dit;
        if (k === 'fete') { d = 6; bouge(p, d); tous(S, 3); S.fans = borne((S.fans ?? 55) + 4); dit = 'I said no speeches. I talked for six minutes.'; scene = dire(S, 'adf', ['A video, a framed stick, his family on the carpet. The ovation lasted longer than the ceremony.', 'The announcer said his name and couldn’t go on. The crowd finished the sentence.']); change.push(['The fans', 'They’ll remember this night.']); souvenir(S, p, 'A ceremony before his last home game'); }
        else if (k === 'match') { d = 12; bouge(p, d); tous(S, 1); dit = 'The anthem, the faceoff, the first shift. That’s all I wanted.'; scene = dire(S, 'adm', ['He was the last to leave the blue line after the anthem. The referee waited.', 'The crowd rose before the puck even dropped. He looked at his skates.']); change.push(['In the room', 'The group liked the gesture.']); souvenir(S, p, 'He started his last home game'); }
        else { d = -10; bouge(p, d); vieux.forEach(q => bouge(q, -4)); dit = 'We’re playing to win. I got it.'; scene = 'He got dressed, he played, he went home. Someone left a puck in his stall, no note.'; change.push(['The veterans', 'They noticed how you leave this place.']); }
        return { scene, reactions: [reagir(S, p, d, dit)], change };
      }
    },
    golf: {
      titre: 'End-of-season golf', n: 'Golf',
      quand: S => etat(S).fini ? {} : null,
      sous: () => ['The stalls are cleaned out', 'One last day together before summer'],
      avis: S => [capitaine(S), 'your captain', dire(S, 'goa', ['We’re golfing earlier than we wanted. Since we’re here, let’s do it right.', 'Last chance to see everyone before September. Coming to play?', 'The carts are booked. Nobody said we’d bring them back in one piece.'])],
      choix: () => [['quatuors', 'Mixed foursomes', 'A veteran, a kid, two guys who never talk. Bonds for next year.'], ['partisans', 'With the fans', 'A day for those who paid for their tickets to the very end.'], ['bilan', 'Meetings instead', 'Everyone takes a turn in your office. Useful, less fun.']],
      parDefaut: () => 'quatuors',
      regler(S, x, k) {
        const L = sains(S), p = parmi(S, L), q = parmi(S, L.filter(z => z !== p)), change = []; let scene;
        if (k === 'quatuors') { tous(S, 2); rapprocher(S, p.i, q.i, 22); scene = dire(S, 'goq', [`${p.l} buried a cart in a sand trap. ${q.l} was driving. Versions differ.`, `${q.l} hit the shot of the year on the 14th, in the wrong direction.`, `${de(p.l)} foursome turned in a card of 71. It was unanimously rejected.`]); change.push([`${p.l} and ${q.l}`, 'They’re spending part of the summer together.']); }
        else if (k === 'partisans') { S.fans = borne((S.fans ?? 55) + 3); scene = dire(S, 'gof', [`A nine-year-old beat ${p.l} in the putting contest. ${p.l} asked for a rematch.`, `${q.l} signed caps, jerseys and a cast.`, `A season-ticket holder of thirty years finished her round ahead of ${p.l}. She reminded him all afternoon.`]); change.push(['The fans', 'They leave with a smile, in spite of everything.']); }
        else { S.confiance = borne((S.confiance ?? 60) + 1); scene = dire(S, 'gob', [`Twenty-two meetings, fifteen minutes each. ${p.l} talked for forty minutes. ${q.l}, thirty seconds.`, `Promises, doubts, two guys who cried. You know your team better tonight.`]); change.push(['The owner', 'He appreciates the seriousness.']); }
        return { scene, reactions: [reagir(S, p, 2, dire(S, 'gor', ['Have a good summer, boss. We’ll come back stronger.', 'I can’t wait for camp already. Almost.', 'I leave tomorrow. I’ll keep my phone on.', 'Golf is nice. I would’ve preferred it in July.']))], change };
      }
    }
  };
  const NB = ['Zero', 'One', 'Two', 'Three', 'Four'], maj = t => t[0].toUpperCase() + t.slice(1);
  function de(x) { return `${x}${/s$/.test(x) ? "’" : "’s"}`; }
  function a(v) { return `in ${v}`; }
  function palier(p) { const n = matchsAvant(p) + p.s[0]; for (const z of [1000, 500]) if (n >= z && n <= z + 12 && (p.vie?.pl || 0) < z) return z; return 0; }

  /* ---------- Le trophée d'après-victoire ---------- */
  const OBJETS = {
    ceinture: { n: 'The championship belt', le: 'The belt', t: 'Wide as a plate, shiny as a Christmas tree.', scene: 'The belt came in the mail. It doesn’t fit around anybody.' },
    casque: { n: 'The hard hat', le: 'The hard hat', t: 'For the one who did the dirty work.', scene: 'The hard hat comes from the construction site behind the arena. The foreman kept a jersey in return.' },
    cape: { n: 'The cape', le: 'The cape', t: 'Red, with a gold collar. Impossible to keep a straight face.', scene: 'The cape comes from a costume shop. The tag is still on the collar.' },
    hache: { n: 'The axe', le: 'The axe', t: 'Made of foam. The insurance people insisted.', scene: 'The axe is foam, but nobody dares take it lightly.' }
  };
  const REMISES = ['He took a puck off the leg and came back. Give it to him.', 'He never stopped skating. It’s his, period.', 'He’s been chasing it all week. He’s got it.', 'We all know who gets it tonight.', 'Don’t look at him like that, he’s going to wear it on the bus.', 'He won his battles, all of his battles.', 'I wanted to keep it. He played too well.', 'For his whole body of work, and for the lunch he bought me.', 'That’s the kind of game his parents will frame.', 'Nobody else. Not even close.'];
  function remettre(S, b) {
    const v = etat(S), t = v.tro; if (!t || !b) return;
    const k = b.h === S.me ? 0 : 1; if (b.s[k] <= b.s[1 - k]) return;
    const l = sains(S).filter(p => p.i !== t.i && p.nt?.d?.length).map(p => [p.nt.d.at(-1) + hasard(S) * 1.6, p]).sort((x, y) => y[0] - x[0]), p = l[0]?.[1]; if (!p) return;
    const but = b.go.filter(g => g[0] === k && g[3] === p.i).length, pas = b.go.filter(g => g[0] === k && (g[4] === p.i || g[5] === p.i)).length, adv = S.teams[k ? b.h : b.a].city, tirs = (b.sog[1 - k] || []).reduce((s, z) => s + (z || 0), 0), arrets = tirs - b.go.filter(g => g[0] !== k).length;
    const fait = p.p === 'G' ? `${((n,m)=>n+" "+(+n===1?m:m+"s"))(arrets,'save')} against ${adv}` : but || pas ? `${[but && `${but} goal${but !== 1 ? 's' : ''}`, pas && `${pas} assist${pas !== 1 ? 's' : ''}`].filter(Boolean).join(' and ')} vs. ${adv}` : dire(S, 'omb', ['A game in the shadows, seen by the whole room,', 'Everything on the ice, nothing on the scoresheet,', 'Blocked shots and bruises,', 'The work nobody films,']) + ` against ${adv}`;
    t.de = t.i != null && auClub(S, t.i) ? t.i : capitaine(S).i; if (t.de === p.i) t.de = null;
    t.i = p.i; t.fait = fait; t.mot = dire(S, 'rem', REMISES); t.d = S.d; t.n[p.i] = (t.n[p.i] || 0) + 1; bouge(p, 1);
  }

  /* ---------- La barbe des séries ---------- */
  const BARBES = [['Lumberjack', ['You can’t see his mouth anymore.', 'A bird circled it.', 'He found a piece of granola bar from game 3.']], ['Respectable', ['His girlfriend votes for the razor.', 'It adds five years to him.', 'He combs it between periods.']], ['Patchy', ['Nice on the left. On the right, we pray.', 'There’s a hole, and everyone stares at it.', 'From a distance, it works.']], ['Eleven hairs', ['He counted them. Everyone counted them.', 'His mom thinks it’s handsome.', 'He asked for extra time.']]];
  function enVie(S) { if (S.ph !== 'playoffs' || !S.po) return null; const l = S.po.flat().filter(s => s.a === S.me || s.b === S.me), s = l.at(-1); return s && s.w[s.a === S.me ? 1 : 0] < 4 ? l.length : null; }
  function barbe(S) {
    const ronde = enVie(S); if (!ronde) return null;
    const cote = p => Math.min(3, Math.max(0, (p.age >= 31 ? 0 : p.age >= 26 ? 1 : p.age >= 22 ? 2 : 3) + ((p.i * 7 + S.yr) % 5 === 0 ? 1 : 0)));
    const l = club(S).map(p => [cote(p), p]).sort((x, y) => x[0] - y[0] || x[1].i - y[1].i), pris = [];
    for (let n = 0; n < 4; n++) { const x = l.filter(z => z[0] === n), z = x[(S.yr + n) % (x.length || 1)]; if (z) pris.push({ p: z[1], titre: BARBES[n][0], mot: BARBES[n][1][(S.yr + ronde + z[1].i) % 3], n }); }
    return { ronde, l: pris };
  }

  /* ---------- Surnoms et superstitions ---------- */
  const SURNOMS = [
    [p => p.p === 'G' && Eng.ovr(p) >= 78, ['The Wall', 'The Big Door', 'The Notary']], [p => p.p !== 'G' && p.a[7] >= 15, ['The Steamroller', 'The Truck', 'The Tornado']], [p => p.p !== 'G' && p.a[4] >= 16, ['The Rocket', 'The Draft', 'The Arrow']],
    [p => p.p !== 'G' && p.a[1] >= 16, ['The Professor', 'The Mailman', 'The Conductor']], [p => p.p !== 'G' && p.a[0] >= 16, ['The Cannon', 'Thunder', 'Buckshot']], [p => p.p !== 'G' && p.a[9] >= 15, ['The Screen', 'The Shield', 'The Fence']],
    [p => p.age >= 34, ['Grand-papa', 'The Dean', 'The Museum']], [p => p.age <= 20, ['The Kid', 'Daycare', 'Baby']], [p => p.p !== 'G' && p.a[12] >= 15, ['The Sheriff', 'The Bailiff', 'Hailstorm']], [() => true, ['The Mayor', 'Coffee', 'The Machine', 'The Engine', 'The Clock', 'The Ghost', 'Pipes', 'Slipper', 'The Janitor', 'Mustache', 'Biscuit', 'The Neighbor']]
  ];
  const SUPERSTITIONS = ['He always puts his left skate on first. Once, he got it wrong: he took everything off.', 'He eats the same spaghetti at 1:15 p.m., from the same plate.', 'He never steps on the locker room logo. He jumps over it.', 'He taps the door frame three times, and a fourth if the opponent is good.', 'He’s worn the same undershirt since junior. We keep our distance.', 'He refuses to count his goals out loud.', 'He has to be the last one out of the locker room. So does another guy. It takes a while.', 'He talks to his sticks. He swears they answer.', 'He retapes his sticks between periods, even when they’re perfect.', 'He won’t eat anything red on game day.', 'He calls his grandmother before every start. She knows the lines.', 'He always sits in the same seat on the bus. A rookie learned that the hard way.', 'He kisses his favorite post after warm-up.', 'He kept the same piece of gum through a seven-game winning streak.', 'He laces his skates, unlaces them, then laces them for real.', 'He juggles three balls before getting dressed. If he drops one, he starts over.'];
  function etiqueter(S) {
    const v = etat(S);
    if (S.ph !== 'season') return;
    if (S.r % 14 === 11 && v.sur !== S.r) { v.sur = S.r; const pris = new Set(club(S).map(p => p.vie?.n).filter(Boolean)), l = club(S).filter(p => !p.vie?.n && p.s[0] >= 8); if (l.length) { const p = parmi(S, l), n = SURNOMS.filter(([f]) => f(p)).slice(0, 2).flatMap(x => x[1]).filter(z => !pris.has(z)); if (n.length) { (p.vie ||= {}).n = parmi(S, n); Presse().note(S, dire(S, 'suo', [`In the room, nobody calls ${p.l} by his name anymore. It’s “${p.vie.n}” now.`, `${nom(p)} has a nickname: “${p.vie.n}.” He pretends not to like it.`, `Someone wrote “${p.vie.n}” above ${de(p.l)} stall. It stuck.`])); } } }
    if (S.r % 14 === 4 && v.sup !== S.r) { v.sup = S.r; const pris = new Set(S.P.map(p => p.vie?.u).filter(z => z != null)), l = club(S).filter(p => p.vie?.u == null && p.s[0] >= 3), n = SUPERSTITIONS.map((x, i) => i).filter(i => !pris.has(i)); if (l.length && n.length) (parmi(S, l).vie ||= {}).u = parmi(S, n); }
  }
  // Ce que la fiche raconte : surnom, manie, première rondelle
  const portrait = p => p.vie ? { surnom: p.vie.n || '', manie: p.vie.u != null ? SUPERSTITIONS[p.vie.u] || '' : '', but: p.vie.b || null } : null;

  /* ---------- Les premières fois ---------- */
  function premieres(S, b) {
    const k = b.h === S.me ? 0 : 1, adv = S.teams[k ? b.h : b.a].city, jour = S.d - (S.gap || 0), le = `on ${date(S, jour)}`;
    const neufs = club(S).filter(p => p.s[0] === 1 && !matchsAvant(p) && p.age <= (S.yr === 1 ? 21 : 26) && !p.vie?.m);
    for (const p of neufs) { (p.vie ||= {}).m = 1; bouge(p, 2); souvenir(S, p, `First game, against ${adv}, ${le}. ${dire(S, 'solo', ['The others stayed in the tunnel: two laps alone on the ice, then he tripped on the blue line.', 'One solo lap, no helmet, with the eyes of a kid.', 'Alone on the ice for a minute. He waved to his parents.', 'He thought the group was following him. He did three laps before looking back.', 'A solo lap, and a puck fired into the empty net. The crowd counted it.', 'The bench held everyone back. He skated alone, red as a goal light.'])}`); }
    if (neufs.length) Presse().note(S, neufs.length > 1 ? `First game in the big league for ${neufs.map(p => p.l).join(', ').replace(/, ([^,]*)$/, ' and $1')}. The team let them skate alone in warm-up.` : `First game in the big league for ${nom(neufs[0])}. The team let him skate alone in warm-up.`);
    for (const g of [...b.go].sort((x, y) => x[1] - y[1] || x[2] - y[2])) { const p = S.P[g[3]]; if (g[0] !== k || p.t !== S.me || g[7] !== 1 || p.vie?.b || butsAvant(p) || !p.vie?.m) continue;
      const q = S.P[g[4]] || capitaine(S); (p.vie ||= {}).b = { d: date(S, jour), an: 2025 + S.yr + (jour > 90 ? 1 : 0), adv, par: q && q !== p ? q.l : '' }; bouge(p, 4); souvenir(S, p, `First goal, against ${adv}, ${le}`);
      Presse().note(S, dire(S, 'pbu', [`First career goal for ${nom(p)}. ${p.vie.b.par ? `${p.vie.b.par} grabbed the puck for him.` : 'The puck is his.'}`, `${nom(p)} has his first goal. The puck is already at the framer’s.`, `The puck from ${de(p.l)} first goal is sleeping at his parents’ place tonight.`])); }
    const v = etat(S);
    if (v.voy && S.d - v.voy.d > 0) { const g = b.go.find(z => z[0] === k), p = g && S.P[g[3]], qui = { peres: 'his father', meres: 'his mother', mentors: 'his mentor' }[v.voy.k]; delete v.voy; if (p) { bouge(p, 3); souvenir(S, p, `A goal in front of ${qui}, against ${adv}`); Presse().note(S, `${nom(p)} scored in front of ${qui}. He pointed to the stands before even raising his arms.`); } }
  }

  /* ---------- Jour après jour ---------- */
  const libre = S => { const v = etat(S); return !v.att && !S.evt && (v.dern === undefined || S.d - v.dern >= ECART); };
  function ouvrir(S, cle, x) {
    const v = etat(S), m = M[cle]; x = { cle, d: S.d, ...x }; m.cree?.(S, x);
    const [t, s] = m.sous(S, x), av = m.avis(S, x);
    Object.assign(x, { t, s, avis: [`${av[0].f}${av[0].l ? ` ${av[0].l}` : ''}, ${av[1]}`, `“\u00a0${av[2]}\u00a0”`], ...(m.scene ? { scene: m.scene(S, x) } : {}) });
    v.att = x; v.dern = S.d; v.fait[cle] = (v.fait[cle] || 0) + 1;
    return x;
  }
  function decider(S, k, parCap) {
    const v = etat(S), x = v.att; if (!x) return null;
    const m = M[x.cle], c = m.choix(S, x).find(z => z[0] === k); if (!c) return null;
    const avant = groupe(S), r = m.regler(S, x, k), res = { cle: x.cle, titre: m.titre, choix: c[1], avant, apres: groupe(S), parCap: !!parCap, d: S.d, ...r };
    delete v.att; v.res = res; v.hist.unshift([S.d, m.titre, c[1], r.scene]); v.hist.length = Math.min(v.hist.length, 10);
    if (parCap) Presse().note(S, `${m.titre}: ${capitaine(S).l} took care of it. ${r.scene}`);
    return res;
  }
  const laisser = S => { const x = etat(S).att; return x ? decider(S, M[x.cle].parDefaut(S, x), true) : null; };
  function jour(S, matchs, ph) {
    const v = etat(S), b = matchs?.find(z => z.h === S.me || z.a === S.me);
    if (b) { premieres(S, b); remettre(S, b); etiqueter(S); }
    // Sans réponse, le capitaine s'en occupe ; un joueur parti emporte l'affaire avec lui
    if (v.att) { const m = M[v.att.cle]; if (m.expire?.(S, v.att)) delete v.att; else if (S.d - v.att.d > DELAI || S.d < v.att.d) laisser(S); }
    if (S.ph === 'playoffs' && enVie(S) && !v.rasoir) { v.rasoir = 1; Presse().note(S, 'The razors are put away. Nobody shaves as long as the team is alive.'); }
    const dehors = S.ph === 'done' || (S.ph === 'playoffs' && !enVie(S));
    if (dehors && !v.fini && S.champ !== S.me) { v.fini = 1; if (v.rasoir) Presse().note(S, 'The day after elimination, the arena barber didn’t get a minute’s rest.'); }
    if (v.fini && !v.att && !v.fait.golf) { ouvrir(S, 'golf', {}); return; }
    if (!libre(S) || !b) return;
    for (const cle of ['plateau', 'trophee', 'souper', 'voyage', 'retraite']) {
      if (cle !== 'plateau' && v.fait[cle]) continue;
      const x = M[cle].quand(S); if (!x) continue;
      // Un rendez-vous de saison ne tombe pas toujours au même match
      if (['souper', 'voyage', 'retraite'].includes(cle) && hasard(S) > .3) continue;
      ouvrir(S, cle, x); return;
    }
  }
  // Appelé par la chambre quand deux coéquipiers se prennent aux cheveux : faux si le moment n'est pas bon
  function accrochage(S, p, q, suite) { const v = etat(S); if (v.att || S.evt || S.ph !== 'season' || (v.dern !== undefined && S.d >= v.dern && S.d - v.dern < 5)) return false; ouvrir(S, 'accrochage', { a: p.i, b: q.i, s: suite }); return true; }

  const attend = S => { const x = S.vie?.an === S.yr ? S.vie.att : null; return x && !M[x.cle].expire?.(S, x) ? { ...x, titre: M[x.cle].titre, choix: M[x.cle].choix(S, x) } : null; };
  const trophee = S => { const t = S.vie?.an === S.yr ? S.vie.tro : null; return t ? { ...t, nom: OBJETS[t.k].le, compte: Object.entries(t.n).map(([i, n]) => [+i, n]).filter(([i]) => auClub(S, i)).sort((x, y) => y[1] - x[1]) } : null; };
  return { jour, attend, decider, laisser, accrochage, trophee, barbe, portrait, OBJETS, MOMENTS: M, ouvrir, etat, enVie, dire, rapprocher };
})();
if (typeof module !== 'undefined') module.exports = Vie;
