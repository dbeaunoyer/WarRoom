/* Fabriqué par outils/anglais.js à partir de src/news.js : ne pas modifier ici. */
/* La salle de nouvelles : articles écrits à partir de ce qui s'est passé dans la partie.
   Aucun accès à la page. Les journalistes et les médias sont inventés. */
const News = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const Entr = typeof Entraineurs !== 'undefined' ? Entraineurs : require('./coachs.js');
  const Cont = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
  const R = Math.random, pick = a => a[Math.floor(R() * a.length)], sum = a => a.reduce((x, y) => x + (y || 0), 0);
  const PRESSE = [['Marie-Ève Desbiens', 'The Continental Sports'], ['Réjean Castonguay', 'The Faceoff'], ['Karine Phaneuf', 'Blue Zone Radio'], ['Alexandre Vézina', 'The Penalty Box']];
  const PRESSE_EN = [['Megan Whitfield', 'The Continental Sports'], ['Doug Harrington', 'Faceoff Weekly'], ['Priya Nolan', 'Blue Zone Radio'], ['Tyler McAllister', 'The Penalty Box']];
  const de = x => `${x}${/s$/.test(x) ? "’" : "’s"}`;
  const nom = p => `${p.f} ${p.l}`, but = n => `${n} goal${n !== 1 ? 's' : ''}`, pl = (n, m) => `${n} ${({ tir: 'shot', arrêt: 'save', occasion: 'chance', match: 'game', jour: 'day', passe: 'assist', but: 'goal' })[m] || m}${n !== 1 ? 's' : ''}`;
  const rangs = n => n === 1 ? '1st' : (v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(n);
  const quand = g => `at ${Math.floor(g[2] / 60)}:${String(g[2] % 60).padStart(2, '0')} ${g[1] > 3 ? 'of overtime' : `of the ${g[1] === 1 ? '1st' : (v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(g[1])} period`}`;

  // Les joueurs nommés dans un texte, avec leur équipe au moment de la parution (null : aucune)
  const nommes = (S, texte) => S.P.filter(p => texte.includes(nom(p))).map(p => [p.i, p.t >= 0 ? p.t : p.t === -4 ? p.ferme : p.droits ?? null]);

  function publier(S, a) {
    const [by, media] = a.by || pick(Eng.anglophone(S) ? PRESSE_EN : PRESSE);
    S.art ||= [];
    S.nArt = (S.nArt || 0) + 1;
    S.art.unshift({ ...a, joueurs: nommes(S, (a.corps || []).join(' ')), id: S.nArt, d: a.d ?? Eng.auj(S), by, media, lu: false });
    S.art.length = Math.min(S.art.length, 30);
    return S.art[0];
  }

  // Une formule ne revient pas avant que les autres de sa famille aient servi
  function varie(S, cle, liste) {
    const vus = (S.varies ||= {})[cle] ||= [], libres = liste.map((x, i) => i).filter(i => !vus.includes(i)), i = libres.length ? pick(libres) : 0;
    vus.push(i); while (vus.length >= liste.length) vus.shift();
    return liste[i];
  }

  /* ---------- Compte rendu de match ---------- */
  // Les secondes en toutes lettres, pour ouvrir un texte
  const UNITES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], DIZAINES = ['', '', 'twenty', 'thirty', 'forty', 'fifty'];
  const enLettres = n => n < 20 ? UNITES[n] : DIZAINES[Math.floor(n / 10)] + (n % 10 ? '-' + UNITES[n % 10] : '');
  const maj = t => t[0].toUpperCase() + t.slice(1);

  /* Ce qui a marqué le match. Chaque fait a un poids (son intérêt), des ouvertures, des titres (facultatifs) et des phrases courtes
     pour quand il passe au second plan. Le fait le plus fort ouvre l'article ; deux ou trois autres suivent. */
  function faits(S, m) {
    const { b, k, moi, eux, buts, pour, contre, gagne, P, ref, retard, avance, fin, score, gardien, sauve } = m, l = [], n = i => nom(P(i)), cote = c => c === k ? moi.city : eux.city;
    const f = (cle, poids, tete, suite, titres) => l.push({ cle, poids, tete, suite, titres });
    const ecart = Math.abs(pour - contre), der = buts[buts.length - 1], pre = buts[0], tirs = sum(b.sog[k]), subis = sum(b.sog[1 - k]);
    const gagnant = gagne ? moi.city : eux.city, perdant = gagne ? eux.city : moi.city, lieu = k === 0 ? 'at home' : 'on the road';

    if (gagne && retard >= 2) f('remontee', 90 + retard * 5, [
      `Trailing by ${but(retard)}, plenty of teams start thinking about tomorrow. Not ${moi.city}.`,
      `There was a moment tonight when nobody believed anymore. ${moi.city} trailed by ${but(retard)}.`,
      `${eux.city} led by ${but(retard)} with the game well in hand. ${eux.city} still left with a loss.`,
      `What a turnaround. Down ${but(retard)}, ${moi.city} flipped everything.`,
      `The fans who left early will regret it: ${moi.city} erased a deficit of ${but(retard)}.`],
      [`The team first had to erase a deficit of ${but(retard)}.`, `All of that after trailing by ${but(retard)}.`, `${eux.city} led by as many as ${but(retard)}.`],
      [`${de(moi.city)} big comeback`, `${moi.city} comes all the way back`, `Never say die: ${moi.city} overturns ${eux.city}`, `From the abyss to victory`, `${eux.city} had it, ${moi.city} took it away`, `${de(moi.city)} bench refused to quit`]);
    if (!gagne && avance >= 2) f('effondrement', 90 + avance * 5, [
      `A lead of ${((n,m)=>n+" "+(+n===1?m:m+"s"))(maj(enLettres(Math.min(59, avance))),'goal')}. It should have been enough.`,
      `The night was in the bag. ${moi.city} found a way to lose it.`,
      `People will talk for a long time about that lead of ${but(avance)} that melted away.`,
      `${moi.city} led by ${but(avance)}, then stopped playing.`,
      `Some losses hurt more than others. This one, after leading by ${but(avance)}, is one of them.`],
      [`${moi.city} even led by ${but(avance)}.`, `A lead of ${but(avance)} didn’t hold.`, `The hardest part to swallow: a lead of ${but(avance)}, gone.`],
      [`${moi.city} blows a lead of ${but(avance)}`, `The lead melts, ${moi.city} goes home empty-handed`, `Collapse: ${eux.city} overturns ${moi.city}`, `${moi.city} lets a won game slip away`]);
    if (contre === 0 && gagne) f('blanchissage', 88, [
      `${nom(gardien)} gave up nothing. Nothing at all.`,
      `${maj(pl(sauve, 'tir'))}, just as many saves. ${nom(gardien)} had a perfect night.`,
      `${eux.city} will be looking for a hole in ${de(nom(gardien))} game for a long time.`,
      `Some nights a goalie sees the puck as big as a beach ball. This was ${de(nom(gardien))} night.`,
      `The board still showed a zero at the horn, and ${nom(gardien)} is the reason why.`],
      [`${nom(gardien)} posted the shutout with ${pl(sauve, 'save')}.`, `At the back, ${nom(gardien)} stopped everything.`],
      [`${gardien.l} shuts the door on ${eux.city}`, `${gardien.l} turns his net into a vault`, `Perfect night for ${gardien.l}`, `Nothing gets by: ${gardien.l} posts the shutout`, `Zero on the board for ${eux.city}`]);
    if (pour === 0) f('muet', 80, [
      `${pl(tirs, 'tir')}, no goals. ${moi.city} never found the answer.`,
      `${nom(P(b.g[1 - k]))} shut the door and ${moi.city} stayed silent.`,
      `${moi.city} was missing the essential: a goal.`,
      `A night spent hitting a wall, and the wall’s name was ${nom(P(b.g[1 - k]))}.`],
      [`${nom(P(b.g[1 - k]))} recorded the shutout for ${eux.city}.`, `The offense never scored.`],
      [`${moi.city} kept off the board`, `${P(b.g[1 - k]).l} stands tall against ${moi.city}`, `No goals, no points for ${moi.city}`, `${moi.city} never found the key`, `A big fat zero for ${moi.city}`]);
    if (sauve >= 34 && contre && contre <= 3) f('vol', gagne ? 78 + sauve - 34 : 55, [
      `Without ${nom(gardien)}, the night ends differently. Very differently.`,
      `${((n,m)=>n+" "+(+n===1?m:m+"s"))(sauve,'save')}. The number says almost everything about ${de(nom(gardien))} game.`,
      `Ask ${eux.city} what happened tonight: the answer wears a mask and goes by ${nom(gardien)}.`,
      `${nom(gardien)} spent the night under fire, and he stayed on his feet.`],
      [`${nom(gardien)} turned aside ${pl(sauve, 'tir')}.`, `With ${pl(sauve, 'save')}, ${nom(gardien)} kept his team in the game.`, `${nom(gardien)} was busy: ${pl(sauve, 'save')}.`],
      gagne ? [`${gardien.l} steals the win`, `${gardien.l} says no ${((n,m)=>n+" "+(+n===1?m:m+"s"))(sauve,'time')}`, `Thank you, ${gardien.l}`, `${gardien.l} too much for ${eux.city}`] : null);

    // Les pointeurs des deux côtés
    const pts = {}; for (const g of buts) [g[3], g[4], g[5]].forEach((i, x) => { if (i >= 0) { const o = pts[i] ||= { i, c: g[0], b: 0, a: 0 }; o[x ? 'a' : 'b']++; } });
    const tri = Object.values(pts).sort((x, y) => (y.b * 1.5 + y.a) - (x.b * 1.5 + x.a)), fiche = o => [o.b && but(o.b), o.a && pl(o.a, 'passe')].filter(Boolean).join(' and ');
    const chapeau = tri.find(o => o.b >= 3), star = tri.find(o => o.c === k && o.b + o.a >= 3 && o !== chapeau), leur = tri.find(o => o.c !== k && o.b + o.a >= 3 && o !== chapeau), duo = tri.find(o => o.c === k && o.b === 2 && o !== star);
    if (chapeau) { const h = n(chapeau.i), a = P(chapeau.i).l, x = maj(enLettres(chapeau.b)); f('chapeau', chapeau.c === k ? 92 : 74, [
      `Caps flew for ${h}.`,
      `${((n,m)=>n+" "+(+n===1?m:m+"s"))(x,'time')} ${h} beat the goalie. ${((n,m)=>n+" "+(+n===1?m:m+"s"))(x,'time')} the bench rose.`,
      `Some nights belong to one player. This was ${de(h)} night.`,
      `A hat trick for ${h}, and nobody figured out how to stop him.`],
      [`${h} recorded the hat trick for ${cote(chapeau.c)}.`, `For ${cote(chapeau.c)}, ${h} found the back of the net ${((n,m)=>n+" "+(+n===1?m:m+"s"))(enLettres(chapeau.b),'time')}.`],
      [`Hat trick for ${a}`, `${a} makes it rain caps`, `${de(a)} big night`]); }
    if (star) { const h = n(star.i), a = P(star.i).l; f('star', 60 + (star.b + star.a) * 5, [
      `${h} was everywhere.`,
      `All eyes were on ${h} tonight: ${fiche(star)}.`,
      `Every time ${h} touched the puck, something happened.`,
      `The best player on the ice? ${h}, no debate.`,
      `${maj(pl(star.b + star.a, 'point'))} for ${h}, who led ${de(moi.city)} attack from start to finish.`],
      [`${h} finishes his night with ${fiche(star)}.`, `${h} did his part: ${fiche(star)}.`, `Up front, ${h} had ${fiche(star)}.`, `${h} had a hand in almost everything, with ${fiche(star)}.`],
      gagne ? [`${a} leads the charge against ${eux.city}`, `${a} takes matters into his own hands`, `Big night for ${a}`, `${a} hurts ${eux.city}`] : [`${a} alone against everyone`, `${de(a)} fine night isn’t enough`]); }
    if (leur) { const h = n(leur.i), a = P(leur.i).l; f('leur', gagne ? 30 : 64 + (leur.b + leur.a) * 3, [
      `${moi.city} never found ${h}. The defensemen are still looking for him.`,
      `The game plan was to watch ${h}. The plan didn’t hold.`,
      `${h} did whatever he wanted against ${moi.city}.`,
      `Give ${h} that much room and you pay: ${fiche(leur)}.`],
      [`On ${de(eux.city)} side, ${h} was the most dangerous with ${fiche(leur)}.`, `${h} produced ${fiche(leur)} for ${eux.city}.`, `For the other team, ${h} had ${fiche(leur)}.`],
      gagne ? null : [`${a} hurts ${moi.city}`, `Nobody can stop ${a}`, `${moi.city} has no answer for ${a}`]); }
    if (duo) { const h = n(duo.i); f('double', 42, [
      `Two goals for ${h}, and a full night’s work.`, `${h} had his sights dialed in.`, `Some shooters need nothing more than a little room. ${h} got some twice.`],
      [`${h} scored twice.`, `Two goals for ${h}.`, `${h} hit the target twice.`, `Two of ${((n,m)=>n+" "+(+n===1?m:m+"s"))(de(moi.city),'goal')} came off ${de(h)} stick.`]); }

    // Comment ça s'est joué
    if (pre && pre[1] === 1 && pre[2] <= 60) f('eclair', 58 + (60 - pre[2]) / 3, [
      `${maj(enLettres(Math.max(1, pre[2])))} second${pre[2] !== 1 ? 's' : ''}. That’s all ${n(pre[3])} needed to get the night started.`,
      `Some fans were still looking for their seats when ${n(pre[3])} scored.`,
      `The game wasn’t a minute old and ${n(pre[3])} already had his arms in the air.`],
      [`${n(pre[3])} opened the scoring at the ${Math.max(1, pre[2]) === 1 ? 'first' : (v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(pre[2])} second mark.`, `The first goal, ${de(n(pre[3]))}, came in the very first minute.`],
      [`${pre[2]} second${pre[2] !== 1 ? 's' : ''} to open the scoring`, `${P(pre[3]).l} didn’t wait`]);
    if (b.x === 'P' && der) f('prolongation', 72, gagne ? [
      `Sixty minutes weren’t enough. ${n(der[3])} settled it ${quand(der)}.`,
      `One shot, one goal, everyone to the locker room: ${n(der[3])} ended the debate ${quand(der)}.`,
      `Overtime found its man: ${n(der[3])}.`, `${n(der[3])} won’t have to pay for dinner tonight.`] : [
      `One save, one bounce, a tiny detail. ${n(der[3])} settled it ${quand(der)} for ${eux.city}.`,
      `One point in the bank, another one lost: ${n(der[3])} had the last word ${quand(der)}.`,
      `Overtime was cruel to ${moi.city}. ${n(der[3])} put an end to it.`],
      [`${n(der[3])} ended the game ${quand(der)}.`, `It took overtime, and ${de(n(der[3]))} goal, to decide it.`],
      gagne ? [`${P(der[3]).l} settles it in overtime`, `${moi.city} snatches the win in overtime`, `After all the suspense, ${moi.city} has the last word`] : [`Overtime heartbreak for ${eux.city}`, `So close, but ${moi.city} falls in overtime`, `${eux.city} has the last word in overtime`]);
    if (b.x === 'TB') f('barrage', 70, gagne ? [
      `Might as well flip a coin. It landed the right way for ${moi.city}.`, `It took a shootout to separate the two teams.`, `Sixty-five minutes without a winner, then a few dekes: ${moi.city} leaves with both points.`] : [
      `The shootout smiled on ${eux.city}.`, `${moi.city} held for sixty-five minutes, but not in the shootout.`, `One point, and the feeling of having left another one on the ice.`],
      [`The shootout decided it.`, `Nothing separated the two teams until the shootout.`],
      gagne ? [`${moi.city} smiles in the shootout`, `The dekes pay off for ${moi.city}`] : [`The shootout hurts ${moi.city}`, `${eux.city} sharper in the shootout`]);
    if (!b.x && ecart === 1 && der && der[1] === 3 && der[2] >= 1020 && (der[0] === k) === gagne) { const reste = 1200 - der[2]; f('tardif', 76, gagne ? [
      `Overtime was coming. ${n(der[3])} had other plans.`, `There was ${reste >= 60 ? `less than ${((n,m)=>n+" "+(+n===1?m:m+"s"))(enLettres(Math.ceil(reste / 60)),'minute')}` : `${pl(reste, 'seconde')}`} left when ${n(der[3])} settled everything.`, `${n(der[3])} picked the right time to score.`] : [
      `A point seemed locked up. ${n(der[3])} took it back ${quand(der)}.`, `It all fell apart late in the game, on ${de(n(der[3]))} goal.`, `${moi.city} was already thinking about overtime. ${n(der[3])} wasn’t.`],
      [`${n(der[3])} made the difference ${quand(der)}.`, `The deciding goal, by ${n(der[3])}, came ${quand(der)}.`],
      gagne ? [`${P(der[3]).l} at the very end`, `${moi.city} strikes at the last moment`, `${de(P(der[3]).l)} late goal`] : [`${moi.city} cracks at the very end`, `${P(der[3]).l} breaks ${de(moi.city)} heart`]); }
    if (ecart >= 4) f('raclee', 70 + ecart * 3, gagne ? [
      `It wasn’t a game, it was a clinic.`, `${eux.city} will want to forget this night as soon as possible.`, `${moi.city} never let up.`, `${score}. The score tells the story pretty well.`] : [
      `There isn’t much to salvage from this night.`, `${score}. No comment needed, but there will be plenty.`, `${moi.city} spent the night chasing the puck.`, `Nothing worked, from the top line to the fourth.`],
      gagne ? [`${eux.city} was never in it.`, `It was settled long before the end.`] : [`The game was over long before the end.`, `The final margin isn’t stolen.`],
      gagne ? [`${moi.city} crushes ${eux.city} ${score}`, `No contest: ${score} for ${moi.city}`, `${de(moi.city)} clinic`, `${eux.city} never saw the storm coming`, `Goal fest: ${moi.city} runs wild`] : [`A night to forget for ${moi.city}`, `${moi.city} just didn’t show up`, `${eux.city} teaches ${moi.city} a lesson`, `A stinging ${score} loss`, `${moi.city} overwhelmed from all sides`]);
    const pires = [1, 2, 3].map(p => [p, buts.filter(g => g[1] === p && g[0] === k).length - buts.filter(g => g[1] === p && g[0] !== k).length]).sort((x, y) => (gagne ? 1 : -1) * (y[1] - x[1]))[0];
    if (Math.abs(pires[1]) >= 2 && (pires[1] > 0) === gagne) { const p = pires[0] === 1 ? 'first' : pires[0] === 2 ? 'second' : 'third', nb = buts.filter(g => g[1] === pires[0] && g[0] === (gagne ? k : 1 - k)).length; f('periode', 48 + Math.abs(pires[1]) * 4, [
      `The game was decided in the ${p} period.`, `Twenty minutes were enough. Those of the ${p} period.`, `Everything turned in the ${p}.`, `If you had to keep just one period of this game, it’d be the ${p}.`],
      [`${gagnant} scored ${((n,m)=>n+" "+(+n===1?m:m+"s"))(enLettres(nb),'time')} in the ${p}.`, `The ${p} period made the difference, with ${de(gagnant)} ${but(nb)}.`, `It’s in the ${p} that ${gagnant} did the most damage.`]); }
    if (Math.abs(tirs - subis) >= 9) { const plus = tirs > subis ? moi.city : eux.city, juste = (tirs > subis) === gagne; f('tirs', juste ? 26 : 57, juste ? [
      `${maj(plus)} had the puck, and kept it.`, `The ice was tilted one way.`] : [
      `Hockey isn’t always fair. ${plus} shot more and still lost.`, `The shot chart tells a different story than the scoreboard.`, `${plus} dominated everywhere, except on the scoreboard.`],
      juste ? [`The shots, ${Math.max(tirs, subis)} to ${Math.min(tirs, subis)}, give a good idea of the game.`, `${plus} had the edge in shots, ${Math.max(tirs, subis)} to ${Math.min(tirs, subis)}.`] : [`And yet ${plus} shot more often, ${Math.max(tirs, subis)} to ${Math.min(tirs, subis)}.`, `In shots, ${plus} led: ${Math.max(tirs, subis)} to ${Math.min(tirs, subis)}.`, `${perdant} still had ${((n,m)=>n+" "+(+n===1?m:m+"s"))(Math.max(tirs, subis),'shot')}, against ${Math.min(tirs, subis)}.`],
      juste ? null : gagne ? [`${((n,m)=>n+" "+(+n===1?m:m+"s"))(moi.city,'win')} the game ${eux.city} played`, `Fewer shots, more goals for ${moi.city}`] : [`${moi.city} shoots a lot, wins little`, `${moi.city} dominates everywhere, except on the scoreboard`]); }
    const [ab, ao] = b.pp[k], [cb, co] = b.pp[1 - k];
    if (ab >= 2) f('an', 50 + ab * 4, [`${eux.city} spent too much time in the box, and paid for it.`, `${de(moi.city)} power play made the difference.`],
      [`The power play struck ${((n,m)=>n+" "+(+n===1?m:m+"s"))(ab,'time')} on ${pl(ao, 'occasion')}.`, `On the five-on-four, ${moi.city} scored ${but(ab)}.`, `The power play produced ${but(ab)}.`]);
    else if (cb >= 2) f('dn', 50 + cb * 4, [`Lack of discipline cost ${moi.city} dearly.`, `You can’t hand ${eux.city} that many power plays and get away with it.`, `Penalties wrote a good part of this game.`], [`${eux.city} scored ${but(cb)} on the power play.`, `The penalty kill gave way ${((n,m)=>n+" "+(+n===1?m:m+"s"))(cb,'time')}.`, `In the box too often, ${moi.city} allowed ${but(cb)} while shorthanded.`]);
    else if (!ab && ao >= 4) f('anvide', gagne ? 28 : 45, [`${maj(enLettres(Math.min(59, ao)))} power plays, no goals. Hard to win that way.`, `${de(moi.city)} power play had every chance in the world.`], [`The power play stayed silent on ${ao} chances.`, `The only shadow: a power play blanked on ${((n,m)=>n+" "+(+n===1?m:m+"s"))(ao,'trie')}.`, `Zero for ${ao} with the man advantage.`].filter((x, i) => gagne || i !== 1));
    const min = b.pn.reduce((s, p) => s + (p[5] || 0), 0);
    if (min >= 34) f('rude', 40 + min / 4, [`It got rough.`, `The referees were kept busy.`, `A game played as much in the corners as in front of the nets.`], [`The two teams piled up ${min} penalty minutes.`, `Tempers flared more than once: ${min} penalty minutes in total.`]);

    // Ce que le match raconte au-delà de la soirée
    for (const g of buts) if (g[0] === k && g[7] >= 20 && g[7] % 10 === 0) { const h = n(g[3]); f('cap', 55 + g[7] / 2, [`${h} now has ${((n,m)=>n+" "+(+n===1?m:m+"s"))(g[7],'goal')} this season.`, `A round number for ${h}: ${((n,m)=>n+" "+(+n===1?m:m+"s"))(g[7],'goal')}.`, `${de(h)} ${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(g[7])} goal of the season deserved a little pat on the back.`], [`${h} took the opportunity to score his ${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(g[7])} goal of the season.`, `${h} hit the ${g[7]}-goal mark.`], [`${((n,m)=>n+" "+(+n===1?m:m+"s"))(g[7],'goal')} for ${P(g[3]).l}`, `${P(g[3]).l} reaches ${((n,m)=>n+" "+(+n===1?m:m+"s"))(g[7],'goal')}`]); break; }
    for (const g of buts) if (ref[0] === 's' && ref[1] >= 15 && g[0] === k && g[7] === 1 && P(g[3]).s[0] >= 12) { const h = n(g[3]); f('delivrance', 46, [`${h} had been waiting for that one for a long time.`, `The weight of the world fell off ${de(h)} shoulders.`], [`${h} finally scored his first goal of the season.`, `First goal of the season for ${h}, who got quite the hug.`], [`Finally a goal for ${P(g[3]).l}`]); break; }
    if (ref[0] === 's') {
      const avant = S.res.slice(0, ref[1]).map(r => r.find(z => (z.h === S.me && z.a === eux.id) || (z.a === S.me && z.h === eux.id))).filter(Boolean), der9 = avant[avant.length - 1];
      if (der9) { const j = der9.h === S.me ? 0 : 1, va = der9.s[j], vb = der9.s[1 - j], gagnait = va > vb;
        if (!gagnait && gagne && vb - va >= 2) f('revanche', 54 + vb - va, [`${moi.city} hadn’t forgotten. Last time, ${eux.city} won ${vb}-${va}.`, `Revenge can take a while. This one came tonight.`], [`It was revenge for the ${vb}-${va} loss in the last meeting.`, `${eux.city} had won the last meeting ${vb}-${va}.`], [`${moi.city} gets its revenge`, `Score settled with ${eux.city}`]);
        const v = avant.filter(z => { const q = z.h === S.me ? 0 : 1; return (z.s[q] > z.s[1 - q]) === gagne; }).length;
        if (v === avant.length && v >= 2) f('bete', 50 + v * 2, gagne ? [`${moi.city} knows the recipe against ${eux.city}.`, `${eux.city} must be getting tired of seeing ${moi.city}.`] : [`${eux.city} is becoming ${de(moi.city)} nemesis.`, `${eux.city} again. Always ${eux.city}.`], [gagne ? `That’s ${((n,m)=>n+" "+(+n===1?m:m+"s"))(v + 1,'win')} in ${((n,m)=>n+" "+(+n===1?m:m+"s"))(v + 1,'game')} against ${eux.city} this season.` : `${moi.city} has lost all ${((n,m)=>n+" "+(+n===1?m:m+"s"))(v + 1,'game')} against ${eux.city} this season.`]);
      }
      const x = Eng.table(S).find(z => z.t === S.me), w = gagne ? 'V' : 'D'; let s = 0; while (s < x.f.length && x.f[x.f.length - 1 - s] === w) s++;
      let c = 0; const autre = gagne ? 'D' : 'V'; while (c < x.f.length - 1 && x.f[x.f.length - 2 - c] !== w) c++;
      if (s >= 3) f('serie', 44 + s * 4, gagne ? [`That’s ${enLettres(Math.min(59, s))} for ${moi.city}.`, `Nothing can stop ${moi.city}.`, `The confidence is there, and it shows.`] : [`The slide continues for ${moi.city}.`, `It’s starting to look like a crisis.`, `${moi.city} is still looking for a way out of the tunnel.`],
        gagne ? [`That’s a ${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(s)} straight win.`, `The streak is now at ${((n,m)=>n+" "+(+n===1?m:m+"s"))(s,'win')}.`, `${moi.city} hasn’t lost in its last ${((n,m)=>n+" "+(+n===1?m:m+"s"))(s,'game')}.`] : [`That’s a ${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(s)} straight loss.`, `The losing streak reaches ${((n,m)=>n+" "+(+n===1?m:m+"s"))(s,'game')}.`, `${moi.city} hasn’t won in its last ${((n,m)=>n+" "+(+n===1?m:m+"s"))(s,'game')}.`],
        gagne ? [`${s} in a row for ${moi.city}`, `${moi.city} is rolling`, `${moi.city} keeps on winning`] : [`${s} straight losses for ${moi.city}`, `The slide continues`, `${moi.city} sinks deeper`]);
      else if (s === 1 && c >= 3) f('fin', 52 + c * 5, gagne ? [`You could hear the sigh of relief all the way to the parking lot.`, `Finally. ${moi.city} remembers what winning tastes like.`] : [`All good things must come to an end.`, `It had to happen.`], [gagne ? `${moi.city} snaps a ${c}-game losing streak.` : `The ${c}-game winning streak ends there.`], gagne ? [`${moi.city} breaks through`, `${moi.city} ends its drought`] : [`${eux.city} ends the winning streak`, `The streak stops at ${c}`]);
    }
    // Toujours de quoi écrire, même un soir tranquille
    if (ecart === 1 && !b.x) f('serre', 34, [`A game that could have gone either way.`, `There was next to nothing between the two teams.`, `Nobody could breathe before the horn.`, `A single goal separated the two teams, and every inch of ice was a battle.`], [`It was that close.`, `It all came down to one goal.`]);
    f('ordinaire', 20, gagne ? [`No fireworks, but two very real points.`, `${moi.city} got the job done, no detours.`, `A day at the office, in the best sense of the word.`, `It won’t be the game of the year, but it counts as much as the others.`, `Clean, simple, efficient.`] : [`A night where a little something was always missing.`, `${moi.city} didn’t play badly. ${eux.city} just played better.`, `The kind of game you forget quickly, except in the standings.`, `Nothing shameful, nothing good either.`, `${eux.city} took the lead and never looked back.`].slice(0, avance ? 4 : 5), [], null);
    if (pre) f('premier', 18, [], [`${n(pre[3])} had opened the scoring ${quand(pre)}.`, `The first goal was ${de(n(pre[3]))}, ${quand(pre)}.`, `${n(pre[3])} got things going ${quand(pre)}.`, `${cote(pre[0])} scored first, through ${n(pre[3])}.`, `${n(pre[3])} broke the ice ${quand(pre)}.`, `The game stayed scoreless until ${n(pre[3])} scored ${quand(pre)}.`]);
    if (contre >= 5 && !gagne) f('passoire', 32, [`Giving up ${but(contre)} is unforgiving.`], [`${nom(gardien)} was beaten ${((n,m)=>n+" "+(+n===1?m:m+"s"))(contre,'time')}, often left to fend for himself.`, `In front of ${nom(gardien)}, the defense took the night off.`]);
    if (der && !b.x && ecart >= 2 && ecart < 4 && (der[0] === k) === gagne && der[1] === 3) f('clou', 22, [], [`${n(der[3])} drove in the last nail ${quand(der)}.`, `${n(der[3])} put the game out of reach ${quand(der)}.`]);
    return l;
  }

  const DIT = {
    joueurv: ['The puck was following me tonight, but my linemates did the work.', 'We talked between periods and everyone answered.', 'I’ll take the points, but it’s the result that counts.', 'When the legs are there, the rest follows.', 'I kept it simple: get to the net and see what happens.', 'I’d been looking for that spark for a while.', 'My passers did it all, I just had to push the puck in.', 'Don’t ask me how it went in.', 'We’re having fun right now, and it shows.', 'My mom’s going to be happy, she was watching.', 'I missed two open nets this week, it was about time.', 'The guy next to me makes my life easy.'],
    joueurd: ['I’d trade all my points tonight for the win.', 'We didn’t play our game, it’s that simple.', 'It hurts, but we play again soon.', 'You have to start on time. Tonight, we chased it.', 'We look in the mirror and come back tomorrow.', 'I would’ve liked it to count for something.', 'We gave away too many free pucks.', 'Nobody in here is looking for excuses.'],
    gardienv: ['The guys let me see the puck, that’s all I ask.', 'I had a little luck, and the post played well too.', 'The more shots there are, the less time I have to think.', 'I felt good right from warm-up.', 'We win together. I’m just the one who doesn’t skate.'],
    gardiend: ['There’s one I’d like to have back.', 'I have to make one more save, period.', 'We’ll look at it tomorrow, not tonight.'],
    coachv: ['Let’s not get carried away, there’s a lot of hockey left', 'That’s the kind of effort we want to see every night', 'The guys believed in the plan right to the end', 'The details were there, that’s what I like', 'Everyone was pulling in the same direction', 'What I’ll remember is the character of this group', 'It wasn’t always pretty, but I’ll take the two points', 'The bench was alive from start to finish', 'I cut down on the instructions tonight, and they played better', 'We won our battles along the boards'],
    coachd: ['It’s not acceptable, and the guys know it', 'We’ll look at the video and fix it', 'We beat ourselves with avoidable mistakes', 'There was some good, but not for long enough', 'We lost the battle for loose pucks', 'No excuses: we have to be better', 'I saw passengers tonight', 'I won’t throw anyone under the bus, we lost together', 'We were late on everything', 'Tomorrow, we work']
  };

  function match(S, b, ref) {
    const k = b.h === S.me ? 0 : 1, moi = S.teams[S.me], eux = S.teams[k ? b.h : b.a], P = i => S.P[i];
    const pour = b.s[k], contre = b.s[1 - k], gagne = pour > contre, lieu = k === 0 ? 'at home' : 'on the road';
    const buts = [...b.go].sort((x, y) => x[1] - y[1] || x[2] - y[2]);
    let a = 0, t = 0, retard = 0, avance = 0;
    for (const g of buts) { g[0] === k ? a++ : t++; retard = Math.max(retard, t - a); avance = Math.max(avance, a - t); }
    const fin = b.x === 'TB' ? ' in a shootout' : b.x ? ' in overtime' : '', score = `${Math.max(pour, contre)}-${Math.min(pour, contre)}`;
    const gardien = P(b.g[k]), sauve = sum(b.sog[1 - k]) - buts.filter(g => g[0] !== k).length;
    const m = { b, k, moi, eux, buts, pour, contre, gagne, P, ref, retard, avance, fin, score, gardien, sauve };
    const w = gagne ? 'v' : 'd', dire = (cle, l) => varie(S, cle, l);

    // Un sujet qui vient de faire la une cède sa place, sauf s'il s'impose vraiment
    const recents = S.unes ||= [], l = faits(S, m).map(f => ({ ...f, note: f.poids + R() * 14 - (recents.includes(f.cle) ? 24 - recents.indexOf(f.cle) * 4 : 0) })).sort((x, y) => y.note - x.note);
    const une = l.find(f => f.tete.length), pris = new Set([une.cle]);
    recents.unshift(une.cle); recents.length = Math.min(recents.length, 5);
    // Deux faits qui diraient la même chose ne vont pas dans le même texte
    const CONTRE = [['blanchissage', 'vol'], ['raclee', 'periode', 'passoire', 'leur', 'clou'], ['tardif', 'serre', 'clou'], ['prolongation', 'tardif', 'serre'], ['remontee', 'periode'], ['effondrement', 'periode'], ['eclair', 'premier'], ['serie', 'fin', 'bete'], ['revanche', 'bete'], ['muet', 'anvide', 'premier'], ['an', 'dn', 'rude'], ['chapeau', 'cap'], ['star', 'double'], ['tirs', 'vol']];
    const heurte = c => CONTRE.some(g => g.includes(c) && g.some(x => x !== c && pris.has(x)));
    const suite = [], voulu = 1 + (R() < .75) + (R() < .4);
    for (const f of l) { if (suite.length >= voulu) break; if (pris.has(f.cle) || !f.suite.length || heurte(f.cle)) continue; pris.add(f.cle); suite.push(f); }

    // La manchette la moins vue : jamais deux fois la même tant qu'il en reste d'autres
    const frais = c => { const vus = (S.art || []).map(x => x.titre), neufs = c.filter(x => !vus.includes(x)); return neufs.length ? pick(neufs) : c.reduce((p, x) => vus.indexOf(x) > vus.indexOf(p) ? x : p); };
    const titre = frais(une.titres?.length ? une.titres : gagne ? [`${moi.city} holds off ${eux.city}`, `${de(moi.city)} character win`, `${eux.city} pushes, ${moi.city} holds`, `Two points for ${moi.city}`, `${moi.city} gets it done against ${eux.city}`, `Clean work by ${moi.city}`, `${moi.city} closes the books on ${eux.city}`, `${moi.city} gets ${de(eux.city)} number`, `Mission accomplished for ${moi.city}`, `${eux.city} leaves empty-handed`, `${moi.city} finds a way`]
      : [`${moi.city} runs out of gas against ${eux.city}`, `${eux.city} finds the opening`, `${eux.city} had the answer`, `${moi.city} hits a wall against ${eux.city}`, `The step was too high for ${moi.city}`, `${eux.city} leaves with both points`, `No stopping ${eux.city}`, `${moi.city} lets it slip away`, `${moi.city} can’t find its game`, `Bad night for ${moi.city}`]);

    const resultat = dire('resultat' + w, gagne ? [
      `${moi.city} won ${score}${fin} ${lieu} against ${eux.city}.`, `Final score: ${score}${fin}, ${moi.city} over ${eux.city}.`, `A ${score}${fin} win ${lieu} against ${eux.city}.`, `In the end, ${moi.city} beats ${eux.city} ${score}${fin}.`, `${eux.city} falls ${score}${fin}.`, `${moi.city} leaves with a ${score}${fin} win.`, `It’s ${score}${fin} for ${moi.city} against ${eux.city}.`, `Two more points for ${moi.city}: ${score}${fin} against ${eux.city}.`, `${moi.city} came out on top ${score}${fin} ${lieu} against ${eux.city}.`, `The board read ${score}${fin} for ${moi.city} at the end.`] : [
      `${moi.city} lost ${score}${fin} ${lieu} against ${eux.city}.`, `Final score: ${score}${fin}, ${eux.city} over ${moi.city}.`, `A ${score}${fin} loss ${lieu} against ${eux.city}.`, `${((n,m)=>n+" "+(+n===1?m:m+"s"))(eux.city,'win')} ${score}${fin}.`, `In the end, ${eux.city} beats ${moi.city} ${score}${fin}.`, `${moi.city} went down ${score}${fin} against ${eux.city}.`, `It’s ${score}${fin} for ${eux.city}.`, `${eux.city} came out on top ${score}${fin}.`, `The board read ${score}${fin} for ${eux.city} at the end.`, `A ${score}${fin} setback ${lieu} against ${eux.city}.`]);
    const phrases = suite.map(f => dire('s_' + f.cle + w, f.suite));
    const corps = [];
    // Le résultat suit l'ouverture, ou ferme le premier paragraphe
    const ouvre = dire('t_' + une.cle + w, une.tete);
    if (phrases.length > 1 && R() < .4) corps.push(`${ouvre} ${phrases.shift()} ${resultat}`); else corps.push(`${ouvre} ${resultat}`);

    // Une voix par article, parfois aucune
    let voix = ''; const r = R(), pts = {};
    buts.filter(g => g[0] === k).forEach(g => [g[3], g[4], g[5]].forEach((i, n) => { if (i >= 0) pts[i] = (pts[i] || 0) + (n ? 1 : 1.5); }));
    const heros = Object.entries(pts).sort((x, y) => y[1] - x[1])[0];
    if (pris.has('blanchissage') || pris.has('vol')) voix = `“${dire('gardien' + w, DIT['gardien' + w])},” ${dire('verbe', ['said', 'offered', 'summed up', 'quipped'])} ${nom(gardien)}.`;
    else if (r < .4 && heros && heros[1] >= 2) voix = `“${dire('joueur' + w, DIT['joueur' + w]).replace(/\.$/, '')},” ${dire('verbe', ['said', 'offered', 'summed up', 'quipped'])} ${nom(P(+heros[0]))}.`;
    else if (r < .82) { const mot = dire('coach' + w, DIT['coach' + w]); voix = dire('formule', [`“${mot},” said the coach.`, `The coach didn’t beat around the bush: “${mot}.”`, `“${mot},” the coach said in his press conference.`, `The coach’s word: “${mot}.”`]); }
    voix = voix.replace(',”', ',”');
    const milieu = phrases.join(' ');
    if (milieu && voix && R() < .3) corps.push(voix, milieu); else { if (milieu) corps.push(milieu); if (voix) corps.push(voix); }

    if (ref[0] === 's') {
      // Le classement seulement quand il dit quelque chose : rang de tête, ligne des séries, ou un tour d'horizon de temps en temps
      const TB = Eng.table(S), i = TB.findIndex(x => x.t === S.me), x = TB[i], pj = x.w + x.l + x.o, rang = rangs(i + 1), fiche = `${x.w}-${x.l}-${x.o}`;
      if (pj >= 10 && (i === 0 || pj % 10 === 0 || (pj > 60 && i >= 13 && i <= 18 && R() < .5))) corps.push(i === 0 ? dire('tete', [`${moi.city} still sits atop the standings.`, `Nobody has done better than ${moi.city} since the start of the season: ${fiche}.`, `First place in the league holds, with a record of ${fiche}.`]) : i >= 13 && i <= 18 && pj > 60 ? dire('course', [`In ${rang} place, every point now counts in the playoff race.`, `The playoff line is very close: ${moi.city} is ${rang}.`, `With ${((n,m)=>n+" "+(+n===1?m:m+"s"))(84 - pj,'game')} to play, ${rang} place guarantees nothing.`]) : dire('bilan', [`After ${((n,m)=>n+" "+(+n===1?m:m+"s"))(pj,'game')}, ${moi.city} is in ${rang} place with a record of ${fiche}.`, `Record after ${((n,m)=>n+" "+(+n===1?m:m+"s"))(pj,'game')}: ${fiche}, good for ${rang} place.`]));
    } else {
      const s = S.po.flat()[ref[1]], z = s.a === S.me ? 0 : 1, mien = s.w[z], leur = s.w[1 - z];
      corps.push(mien === 4 ? `The series is over: ${moi.city} eliminates ${eux.city} ${mien}-${leur}.` : leur === 4 ? `It’s the end of the road: ${((n,m)=>n+" "+(+n===1?m:m+"s"))(eux.city,'win')} the series ${leur}-${mien}.`
        : mien === leur ? dire('segal', [`Back to square one: the series is tied ${mien}-${leur}.`, `The series is now tied ${mien}-${leur}.`, `The two teams are even, ${mien}-${leur}.`]) : mien === 3 || leur === 3 ? `${mien === 3 ? moi.city : eux.city} is one win from the next round. The series stands ${Math.max(mien, leur)}-${Math.min(mien, leur)}.` : dire('smene', [`${mien > leur ? moi.city : eux.city} leads the series ${Math.max(mien, leur)}-${Math.min(mien, leur)}.`, `The series stands ${Math.max(mien, leur)}-${Math.min(mien, leur)} in ${de(mien > leur ? moi.city : eux.city)} favor.`]));
    }
    // S.d est déjà au prochain match : on recule jusqu'au soir de celui-ci
    return publier(S, { genre: 'Game', titre, corps, ref, d: Math.max(0, S.d - (S.gap || 0)) });
  }

  /* ---------- Entre les matchs : rumeurs et dossiers ---------- */
  function sujets(S) {
    const moi = S.teams[S.me], L = moi.L, P = i => S.P[i], autres = S.teams.filter(t => t.id !== S.me);
    const joueurs = Eng.roster(S, S.me), habilles = new Set([...L.F.flat(), ...L.D.flat(), ...L.G]);
    const TB = Eng.table(S), x = TB.find(z => z.t === S.me), gp = x.gp, f = x.f.join('');
    const prudence = () => varie(S, 'prudence', ['Neither organization would comment.', 'Both front offices are keeping quiet.', 'The GM’s office won’t confirm anything.', 'Nothing is signed, and everything can still change.', 'Reached for comment, a spokesperson offered only a “no comment.”']);
    const L2 = [], un = (cle, l) => varie(S, cle, l);
    const froids = joueurs.filter(p => p.p !== 'G' && gp >= 6 && Eng.ovr(p) >= 80 && Eng.pts(p.s) / Math.max(1, p.s[0]) < .35);
    if (froids.length) { const p = pick(froids), t = pick(autres); L2.push({ cle: 'froid' + p.i, joueur: p.i, equipe: t.id, genre: 'Rumor', ecrire: () => ({ titre: un('froidT', [`${p.l} on the market? ${t.city} may be lurking`, `${p.l}’s drought has people talking`, `${t.city} smells a bargain in ${p.l}`, `What’s going on with ${p.l}?`]), corps: [un('froidA', [`With ${pl(Eng.pts(p.s), 'point')} in ${pl(p.s[0], 'match')}, ${nom(p)} isn’t producing up to expectations, and people are starting to talk.`, `${nom(p)} is stuck at ${pl(Eng.pts(p.s), 'point')} in ${pl(p.s[0], 'match')}. Much more was expected.`, `Patience is wearing thin with ${nom(p)}, held to ${pl(Eng.pts(p.s), 'point')} after ${pl(p.s[0], 'match')}.`]), `${un('froidB', [`From what we hear, ${t.city} has been asking around. “At that price, it’s the kind of bet you look at,” a source tells us.`, `A scout from ${t.city} has been seen in the stands not once but twice.`, `In ${t.city}, they think a change of scenery would be enough to get him going.`])} ${prudence()}`] }) }); }
    const chauds = joueurs.filter(p => p.p !== 'G' && p.s[0] >= 6 && Eng.pts(p.s) / p.s[0] >= 1);
    if (chauds.length) { const p = pick(chauds); L2.push({ cle: 'chaud' + p.i, genre: 'File', ecrire: () => ({ titre: un('chaudT', [`${p.l}, ${de(moi.city)} man of the hour`, `Nothing stops ${p.l}`, `${p.l} carries the team on his back`, `${p.l}’s dream season`]), corps: [un('chaudA', [`${pl(Eng.pts(p.s), 'point')} in ${pl(p.s[0], 'match')}: at ${p.age}, ${nom(p)} is playing the best hockey on the team.`, `${nom(p)} is on a roll: ${pl(Eng.pts(p.s), 'point')} in ${pl(p.s[0], 'match')}.`, `It’s hard to find anyone steadier than ${nom(p)}, with ${pl(Eng.pts(p.s), 'point')} at age ${p.age}.`]), un('chaudB', ['Opposing scouts have started preparing a plan just for him. “You have to take away his time and space,” says a rival coach.', 'His teammates describe a changed player, first to arrive and last to leave practice.', '“I’m not changing a thing, I feel good,” he tells anyone who’ll listen.'])] }) }); }
    if (/DDD$/.test(f.replace(/P/g, 'D'))) L2.push({ cle: 'crise' + Math.floor(gp / 8), genre: 'Rumor', ecrire: () => ({ titre: un('criseT', [`The heat is on in ${moi.city}`, `${moi.city} is looking for a way out`, `They’re grumbling in ${moi.city}`, `How far will ${de(moi.city)} slide go?`]), corps: [un('criseA', ['The losses are piling up and fans are losing patience. Some are already calling for a big cleanup.', 'The losses are stacking up and the call-in shows are overflowing.', 'The mood has turned heavy after another string of losses.']), un('criseB', ['Behind the scenes, management is said to be listening to offers on more than one veteran. “Nobody is untouchable right now,” says a source close to the team.', 'A closed-door players’ meeting reportedly took place. The message: enough is enough.', 'The coach promises line changes as early as the next game.'])] }) });
    if (/VVV$/.test(f)) L2.push({ cle: 'elan' + Math.floor(gp / 8), genre: 'File', ecrire: () => ({ titre: un('elanT', [`${moi.city} catches fire and the city jumps aboard`, `Hockey fever in ${moi.city}`, `${moi.city} isn’t looking back`, `${de(moi.city)} train has left the station`]), corps: [un('elanA', ['Three straight wins and counting: tickets are flying and jerseys are coming out of closets.', 'The winning streak goes on and the arena finds its voice again.', 'The wins keep coming and, suddenly, everyone is talking playoffs.']), un('elanB', ['“We feel something,” says one player. We’ll see if the momentum survives the next road trip.', '“One game at a time,” cautions the coach, convincing no one.', 'The veterans remind everyone that the season is still long.'])] }) });
    const benches = joueurs.filter(p => !habilles.has(p.i) && Eng.dispo(S, p) && Eng.ovr(p) >= 68);
    if (benches.length && gp >= 4) { const p = pick(benches), t = pick(autres); L2.push({ cle: 'banc' + p.i, joueur: p.i, equipe: t.id, genre: 'Rumor', ecrire: () => ({ titre: un('bancT', [`${p.l} is getting impatient in the press box`, `What’s next for ${p.l}?`, `${p.l} would like some ice time`, `${p.l} question remains open`]), corps: [un('bancA', [`Left out, ${nom(p)} would like to play. His circle isn’t hiding it anymore.`, `${nom(p)} watches the games from up top, and time is dragging.`, `Another night in a suit and tie for ${nom(p)}.`]), `${un('bancB', [`${t.city} is said to be looking for help at his position and could reach out.`, `His agent has reportedly sounded out a few teams, including ${t.city}.`, `${t.city} is following the situation closely.`])} ${prudence()}`] }) }); }
    const [g1, g2] = L.G.map(P);
    if (g2.s[0] >= 3 && g1.s[0] >= 3 && Eng.sv(g2.s) > Eng.sv(g1.s) + .012) L2.push({ cle: 'filet' + Math.floor(gp / 10), genre: 'Debate', ecrire: () => ({ titre: un('filetT', [`Goalie controversy: ${g2.l} or ${g1.l}?`, `${g2.l} is breathing down ${g1.l}’s neck`, `Who should be in net for ${moi.city}?`]), corps: [un('filetA', [`The backup, ${nom(g2)}, has better numbers than the starter. The call-in shows have already decided.`, `${nom(g2)}’s numbers beat ${nom(g1)}’s, and people are noticing.`]), un('filetB', ['The coach won’t bite: “I have two good goalies, that’s a nice problem to have.”', '“Competition makes them better,” says the goalie coach.', 'The answer will probably come next game.'])] }) });
    const uses = joueurs.filter(p => habilles.has(p.i) && !p.inj && p.c < 65);
    if (uses.length) { const p = pick(uses); L2.push({ cle: 'use' + p.i, genre: 'File', ecrire: () => ({ titre: un('useT', [`${p.l} is running on fumes`, `${p.l}’s tank is getting empty`, `${p.l} could use a breather`]), corps: [`At ${Math.round(p.c)}% condition, ${nom(p)} is paying the price for a heavy schedule.`, un('useB', ['The strength coach is said to be recommending a night off before something small turns into something big.', 'His minutes could be cut next game.', 'He swears he’s fine; his stride says otherwise.'])] }) }); }
    joueurs.filter(p => p.inj >= 10).forEach(p => L2.push({ cle: 'blesse' + p.i, genre: 'Infirmary', ecrire: () => ({ titre: un('blesseT', [`${p.l} on the shelf: who steps up?`, `Tough blow: ${p.l} is out`, `${moi.city} will have to do without ${p.l}`, `${p.l}’s absence forces changes`, `${p.l} out for a while`]), corps: [un('blesseA', [`${nom(p)} (${p.iw}) will miss about ${pl(p.inj, 'jour')} more.`, `Diagnosis for ${nom(p)}: ${p.iw}. Expected back in about ${pl(p.inj, 'jour')}.`, `It’ll be about ${pl(p.inj, 'jour')} before we see ${nom(p)} again (${p.iw}).`]), un('blesseB', ['A hole to fill, and a golden opportunity for a depth player waiting his turn.', 'The lines will be shuffled in his absence.', 'The room promises to close ranks.', 'Management says it won’t rush him back.'])] }) }));
    const vedettes = S.P.filter(p => p.t >= 0 && p.t !== S.me && p.p !== 'G' && p.s[0] >= 5).sort((a, b) => Eng.pts(b.s) - Eng.pts(a.s)).slice(0, 5), vedette = vedettes.length && pick(vedettes);
    if (vedette) L2.push({ cle: 'ligue' + vedette.i + '-' + Math.floor(gp / 10), genre: 'Around the league', ecrire: () => { const v = S.teams[vedette.t].city; return { titre: un('ligueT', [`${vedette.l} rules in ${v}`, `${vedette.l} is lighting up the scoresheet`, `In ${v}, everything runs through ${vedette.l}`, `${vedette.l}, a goalie’s nightmare`, `The show ${vedette.l} is putting on in ${v}`]), corps: [un('ligueA', [`With ${pl(Eng.pts(vedette.s), 'point')}, ${nom(vedette)} is among the league’s top scorers.`, `${nom(vedette)} already has ${pl(Eng.pts(vedette.s), 'point')} in ${pl(vedette.s[0], 'match')}.`, `The scoring race runs through ${nom(vedette)} and his ${pl(Eng.pts(vedette.s), 'point')}.`]), un('ligueB', ['Opponents are still looking for the recipe to slow him down.', 'Rival coaches admit they adjust their lines for him.', 'At this pace, the individual trophies are within reach.', '“He sees the play two seconds before everyone else,” says a defenseman.'])] }; } });
    const a = pick(autres), b2 = pick(autres.filter(t => t !== a)), pa = pick(Eng.roster(S, a.id).filter(p => p.p !== 'G' && Eng.ovr(p) >= 72));
    if (pa) L2.push({ cle: 'echange' + pa.i, genre: 'Rumor', ecrire: () => ({ titre: un('echT', [`${a.city} and ${b2.city} in talks?`, `${pa.l} in ${de(b2.city)} sights`, `There’s chatter between ${a.city} and ${b2.city}`, `${a.city} ready to listen on ${pa.l}?`, `The phone is ringing for ${pa.l}`]), corps: [un('echA', [`${de(nom(pa))} name keeps coming up. ${b2.city} is said to be looking to add depth.`, `One of ${de(b2.city)} scouts has reportedly watched ${nom(pa)} more than once this month.`, `${b2.city} is said to have real interest in ${nom(pa)}, with no official offer.`, `${de(a.city)} management has reportedly received calls about ${de(nom(pa))} availability.`, `${b2.city} has reportedly asked ${a.city} for the price on ${nom(pa)}.`, `Sources put ${nom(pa)} at the heart of talks with ${b2.city}.`]), `${un('echB', ['The asking price is said to be high, and there’s no sign a deal is close.', 'It would take a prospect and a pick to get things moving.', 'Talks are said to be in the early stages.', 'The salary cap complicates things.'])} ${prudence()}`] }) });
    return L2;
  }
  function entreMatchs(S) {
    S.vus ||= [];
    // Une fois la date limite passée, plus de rumeurs d'échange
    const ouvert = (typeof Trade !== 'undefined' ? Trade : require('./trade.js')).ouvert(S);
    const libres = sujets(S).filter(a => !S.vus.includes(a.cle) && (ouvert || a.genre !== 'Rumor'));
    if (!libres.length) return null;
    // On évite de reparler du même genre deux fois de suite, puis on écrit le texte
    const autres = libres.filter(a => a.genre !== S.art?.[0]?.genre), a = pick(autres.length ? autres : libres);
    S.vus.push(a.cle); if (S.vus.length > 40) S.vus.shift();
    const { ecrire, ...reste } = a;
    return publier(S, { ...reste, ...(ecrire ? ecrire() : {}) });
  }

  /* Avance d'une journée et écrit les articles qui en découlent. */
  function jouer(S, live) {
    const ph = S.ph, r = S.r, out = Eng.finishDay(S, live);
    for (const t of Eng.humains(S)) Eng.chez(S, t, () => {
      const b = out.find(z => z.h === S.me || z.a === S.me);
      if (b) {
        if (ph === 'season') match(S, b, ['s', r, b.h]);
        else { const i = S.po.flat().findIndex(s => s.g.includes(b)); match(S, b, ['p', i, S.po.flat()[i].g.indexOf(b)]); }
      }
    });
    Entr.apres(S, out);
    for (const t of Eng.humains(S)) Eng.chez(S, t, () => {
      (typeof Chronique !== 'undefined' ? Chronique : require('./chronique.js')).apres(S);
      (typeof Carriere !== 'undefined' ? Carriere : require('./carriere.js')).verifier(S);
      (typeof Dehors !== 'undefined' ? Dehors : require('./dehors.js')).jour(S);
    });
    if (ph === 'season') for (const p of Cont.magasiner(S)) note(S, `${S.teams[p.t].city} signs free agent ${p.f} ${p.l}.`);
    if (S.ph === 'season' && R() < .4) entreMatchs(S);
    if (ph !== 'done' && S.ph === 'done') { const c = S.teams[S.champ]; if (S.champ === S.me) publier(S, { genre: 'Playoffs', ...(typeof Coupe !== 'undefined' ? Coupe : require('./coupe.js')).article(S) }); else publier(S, { genre: 'Playoffs', titre: `${c.city} lifts the War Room Cup`, corps: [`The season is over: ${c.city} sits on top of the league.`, `The party could last a good part of the summer.`] }); }
    return out;
  }
  const note = (S, x) => { S.news.unshift([S.d, x, S.me]); S.news.length = Math.min(S.news.length, 40); };
  /* ---------- Le cahier d’avant-saison, comme dans un journal sportif ---------- */
  function avantSaison(S) {
    if (S.ph !== 'season' || S.r !== 0 || S.avantS === S.yr) return 0;
    S.avantS = S.yr;
    const ville = t => S.teams[t].city, ovr = p => Math.round(Eng.ovr(p));
    const actifs = S.P.filter(p => p.t >= 0), meilleurs = l => [...l].sort((a, b) => Eng.ovr(b) - Eng.ovr(a));
    // Une seule mesure pour le classement prévu et les forces par position : les meilleurs à chaque poste
    const groupes = [['on offense', p => p.p !== 'D' && p.p !== 'G', 12], ['on defense', p => p.p === 'D', 6], ['in front of the net', p => p.p === 'G', 2]];
    const note = (t, [, f, k]) => { const l = meilleurs(actifs.filter(p => p.t === t && f(p))).slice(0, k); return l.reduce((s, p) => s + Eng.ovr(p), 0) / (l.length || 1); };
    const force = S.teams.map(t => ({ t: t.id, conf: t.conf, f: note(t.id, groupes[0]) * .55 + note(t.id, groupes[1]) * .3 + note(t.id, groupes[2]) * .15 })).sort((a, b) => b.f - a.f);
    const rang = force.findIndex(x => x.t === S.me) + 1, confs = [...new Set(force.map(x => x.conf))].sort();
    const poste = groupes.map(g => ({ nom: g[0], rang: 1 + S.teams.filter(t => note(t.id, g) > note(S.me, g)).length })).sort((a, b) => a.rang - b.rang);
    const miens = meilleurs(actifs.filter(p => p.t === S.me)), jeunes = actifs.filter(p => p.age <= 21 && p.pot).sort((a, b) => b.pot - a.pot || Eng.ovr(b) - Eng.ovr(a)).slice(0, 3);
    const mouv = S.mouv?.yr === S.yr ? S.mouv.l : S.jf?.yr === S.yr ? S.jf.fil.filter(x => /embauche|choisit/.test(x.texte)).slice(0, 5).map(x => x.texte) : [];
    const cahier = [
      { titre: `Our predictions: ${ville(force[0].t)} the heavy favorite`, corps: [
        ...confs.map(c => `${Eng.ASSOCIATIONS[c] ?? c} Conference: ${force.filter(x => x.conf === c).slice(0, 8).map((x, i) => `${i + 1}. ${ville(x.t)}`).join(', ')}.`),
        `Our final: ${confs.map(c => ville(force.find(x => x.conf === c).t)).join(' vs. ')}. Predicted champion: ${ville(force[0].t)}.`,
        `At the back of the pack, we see ${force.slice(-3).reverse().map(x => ville(x.t)).join(', ')}.`] },
      { titre: `${ville(S.me)}: our prediction, ${rangs(rang)} in the standings`, corps: [
        rang <= 8 ? 'On paper, this is a contender. Anything short of a long spring would be a disappointment.' : rang <= 16 ? 'A playoff spot is within reach, as long as the best players stay healthy.' : rang <= 24 ? 'It’s a big step. It’ll take surprises to make the playoffs.' : 'A rebuilding year: we’ll mostly be watching the young players’ progress.',
        `The team’s strength: ${poste[0].nom} (${rangs(poste[0].rang)} in the league). What to watch: ${poste[2].nom} (${rangs(poste[2].rang)}).`,
        `The faces of the team: ${miens.slice(0, 3).map(p => `${nom(p)} (${ovr(p)})`).join(', ')}.`,
        ...(S.obj?.texte ? [`${S.obj.dit ? 'The goal announced by the general manager' : 'The goal set by the owner'}: ${S.obj.texte.toLowerCase()}.`] : [])] },
      { titre: 'The ten players to watch this season', corps: [
        ...meilleurs(actifs).slice(0, 10).map((p, i) => `${i + 1}. ${nom(p)} — ${ville(p.t)}, ${ovr(p)}`),
        ...(jeunes.length ? ['Among the young players:', ...jeunes.map(p => `${nom(p)} — ${ville(p.t)}, ${((n,m)=>n+" "+(+n===1?m:m+"s"))(p.age,'yr')}`)] : [])] },
      ...(mouv.length ? [{ titre: 'The best moves of the offseason', corps: mouv }] : []),
    ];
    // Publiés à rebours : les pronostics se retrouvent à la une
    cahier.reverse().forEach(a => publier(S, { genre: 'Avant-saison', ...a }));
    return cahier.length;
  }
  return { avantSaison, varie, jouer, match, entreMatchs, sujets, publier, note, nommes };
})();
if (typeof module !== 'undefined') module.exports = News;
