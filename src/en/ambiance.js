/* Fabriqué par outils/anglais.js à partir de src/ambiance.js : ne pas modifier ici. */
/* L'ambiance d'un soir de match : foule, avant-match, dépisteurs dans les gradins et réactions des partisans.
   Tout est inventé, mais découle de l'état de la partie. Aucun accès à la page. */
const Ambiance = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const C = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');


  // Hasard stable : la même soirée donne toujours le même portrait
  const des = graine => { let a = (graine >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const soir = (S, sel) => des(S.yr * 100003 + S.d * 131 + S.me * 17 + sel);
  const parmi = (R, a) => a[Math.floor(R() * a.length)];
  const nom = p => `${p.f} ${p.l}`;
  const rang = (S, t) => Eng.table(S).findIndex(x => x.t === t) + 1;
  const POSTE = { F: 'a forward', D: 'a defenseman', G: 'a goalie' };
  const faiblesse = (S, t) => ['F', 'D', 'G'].map(c => { const a = Eng.roster(S, t).filter(p => Eng.cat(p) === c).sort((x, y) => Eng.ovr(y) - Eng.ovr(x)).slice(0, c === 'F' ? 9 : c === 'D' ? 6 : 1); return [c, a.reduce((s, p) => s + Eng.ovr(p), 0) / a.length]; }).sort((a, b) => a[1] - b[1])[0][0];

  const prochain = S => S.ph === 'season' || S.ph === 'playoffs' ? Eng.myGame(S) : null;
  function foule(S, g) {
    // Un match extérieur remplit son stade
    const x = (typeof Dehors !== 'undefined' ? Dehors : require('./dehors.js')).soir(S, g); if (x) return { arena: x.stade, places: x.places, gens: x.places, ambiance: 'sold-out stadium', dehors: x };
    const h = g.h, { arena, places } = S.teams[h], R = soir(S, 5), jour = new Date(Date.UTC(2026, 9, 1) + S.d * 864e5).getUTCDay();
    let plein = .55 + (h === S.me ? (S.fans ?? 50) / 260 : (33 - rang(S, h)) / 130) + (jour === 5 || jour === 6 ? .1 : 0) + (g.ser ? .3 : 0) + R() * .08;
    plein = Math.min(1, plein);
    // Quand le club suit ses finances, la foule attendue est celle qui paiera ses billets
    const vraie = (typeof Finances !== 'undefined' ? Finances : require('./finances.js')).attendus(S, g); if (vraie != null) plein = vraie / places;
    return { arena, places, gens: vraie ?? Math.round(places * plein / 10) * 10, ambiance: plein >= .98 ? 'full house' : plein >= .82 ? 'big crowd' : plein >= .66 ? 'decent crowd' : 'sparse crowd' };
  }
  function gardien(S, t) {
    const L = S.teams[t].L, T = S.teams[t].T, prev = S.lastG?.[t];
    const second = S.ph === 'season' && !S.P[L.G[1]].inj && ((T.g === 'b2b' && S.gap === 1 && prev === L.G[0]) || (T.g === 'alt' && S.r % 3 === 2));
    return S.P[L.G[second ? 1 : 0]];
  }
  // Fiche des deux clubs cette saison
  function duels(S, a, b) {
    let v = 0, d = 0;
    for (const r of S.res) for (const m of r) if ((m.h === a && m.a === b) || (m.h === b && m.a === a)) { const k = m.h === a ? 0 : 1; m.s[k] > m.s[1 - k] ? v++ : d++; }
    return { v, d };
  }
  function avantMatch(S) {
    const g = prochain(S); if (!g) return null;
    const adv = g.h === S.me ? g.a : g.h, k = S.ph === 'playoffs' ? 'q' : 's';
    const vedette = Eng.roster(S, adv).filter(p => p.p !== 'G' && !p.inj).sort((a, b) => Eng.pts(b[k]) - Eng.pts(a[k]) || Eng.ovr(b) - Eng.ovr(a))[0];
    return { adv, ...foule(S, g), moi: gardien(S, S.me), lui: gardien(S, adv), vedette, duels: duels(S, S.me, adv), absents: Eng.roster(S, adv).filter(p => p.inj).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)).slice(0, 2) };
  }

  /* Un dépisteur ne se déplace jamais pour rien : rumeur, joueur qui veut partir, contrat qui finit ou besoin à une position. */
  function gradins(S) {
    if (S.ph !== 'season' || S.r >= Math.round(S.sched.length * .81) || !prochain(S)) return [];
    const R = soir(S, 11), autres = S.teams.map(t => t.id).filter(t => !Eng.humain(S, t)), miens = Eng.roster(S, S.me).filter(p => !p.inj), pistes = [];
    const meilleur = liste => [...liste].sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0];
    for (const a of (S.art || []).filter(a => a.joueur !== undefined && a.equipe !== undefined && !Eng.humain(S, a.equipe) && a.id > (S.nArt || 0) - 12)) {
      const p = S.P[a.joueur];
      if (p.t === S.me && !p.inj) pistes.push({ t: a.equipe, joueur: p.i, chance: .8, raison: `Rumor links them to ${nom(p)}: they’re here to check for themselves.` });
    }
    const mecontent = meilleur(miens.filter(p => p.demande));
    if (mecontent) pistes.push({ t: parmi(R, autres), joueur: mecontent.i, chance: .6, raison: `Word got out that ${nom(mecontent)} wants to leave.` });
    const acheteurs = [...autres].sort((a, b) => rang(S, a) - rang(S, b)).slice(0, 12);
    const fin = meilleur(miens.filter(p => p.k?.an === 1 && !p.k.prol && p.age >= 25 && Eng.ovr(p) >= 68));
    if (fin && rang(S, S.me) > 16 && S.r >= 15) pistes.push({ t: parmi(R, acheteurs), joueur: fin.i, chance: .5, raison: `${nom(fin)} is on an expiring contract and a contender is looking for help for the playoffs.` });
    const chercheur = parmi(R, autres), c = faiblesse(S, chercheur), cible = meilleur(miens.filter(p => Eng.cat(p) === c && p.age <= 30));
    if (cible) pistes.push({ t: chercheur, joueur: cible.i, chance: .3, raison: `They’re looking for ${POSTE[c]}: they’ve circled ${nom(cible)}.` });
    const vus = new Set();
    return pistes.filter(x => R() < x.chance && !vus.has(x.t) && !vus.has('j' + x.joueur) && vus.add(x.t) && vus.add('j' + x.joueur)).slice(0, 2).map(({ t, joueur, raison }) => ({ t, joueur, raison, avant: [...S.P[joueur].s] }));
  }
  /* Après le match : une bonne soirée devant un dépisteur peut mener à une offre. Rien ne s'affiche. */
  function apres(S, presents) {
    const R = soir(S, 23), offres = [];
    for (const x of presents) {
      const p = S.P[x.joueur], joue = p.s[0] > x.avant[0];
      if (!joue) continue;
      const fort = p.p === 'G' ? p.s[1] > x.avant[1] : Eng.pts(p.s) > Eng.pts(x.avant);
      if (R() < (fort ? .45 : .08)) offres.push({ joueur: p.i, equipe: x.t });
    }
    return offres;
  }

  /* Les partisans commentent ce qui vient de se passer. Comptes et messages inventés. */
  const FANS = [['Jimmy from the Burbs', 'tiguy_450'], ['Mélanie B.', 'melbo_hockey'], ['Armchair GM', 'gerant_estrade'], ['Hank Rinkside', 'sly_patine'], ['Superfan Josie', 'jose_fanfinie'], ['Stats & Fries', 'stats_poutine'], ['Uncle Ray', 'mononcreal'], ['Neutral Zone Kim', 'kim_zoneneutre']];
  function reactions(S, n = 4) {
    const R = soir(S, 37), moi = S.teams[S.me], mot = moi.nick.replace(/[^\p{L}]/gu, ''), l = [], dire = (poids, textes) => l.push([poids + R(), parmi(R, textes)]);
    const dernier = [...S.res].reverse().map(r => r.find(b => b.h === S.me || b.a === S.me)).find(Boolean);
    const joueurs = Eng.roster(S, S.me), k = S.ph === 'playoffs' ? 'q' : 's', meneur = joueurs.filter(p => p.p !== 'G').sort((a, b) => Eng.pts(b[k]) - Eng.pts(a[k]))[0];
    if (dernier) {
      const c = dernier.h === S.me ? 0 : 1, eux = S.teams[c ? dernier.h : dernier.a], pour = dernier.s[c], contre = dernier.s[1 - c], sc = `${pour}-${contre}`;
      if (pour > contre) dire(5, contre === 0 ? [`SHUTOUT against ${eux.city}!! Put up a statue of the goalie outside the arena 🧱`, `0 goals against. ZERO. I still have chills.`] : pour - contre >= 3 ? [`${sc} against ${eux.city}. We ran them out of the building 🔥`, `A real beatdown tonight. ${eux.city} is still looking for the puck.`] : [`Phew, ${sc}. My heart can’t take any more like that.`, `${sc} win, not pretty but we’ll take it.`]);
      else dire(5, contre - pour >= 3 ? [`${contre}-${pour} against us. I turned off the TV after the second.`, `Refund the tickets. Seriously.`] : [`Losing like that to ${eux.city} really stings.`, `We were right there, just one goal short. Again.`]);
    }
    const f = Eng.table(S).find(x => x.t === S.me).f.slice(-3).join('');
    if (/^[DP]{3}$/.test(f)) dire(6, [`Three in a row. Is the GM asleep at the wheel? #WakeUp${mot}`, `At some point you have to rattle the cage. A trade, anything.`]);
    if (f === 'VVV') dire(6, [`3 straight wins, I’m starting to look at playoff ticket prices 👀`, `Which street is the parade on?`]);
    if (meneur?.[k][0] >= 5) dire(3, [`${meneur.l} is on a mission this year. Pay the man.`, `Where would we be without ${meneur.l}? I don’t want to know.`]);
    const blesse = joueurs.filter(p => p.inj).sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0];
    if (blesse) dire(3.5, [`${blesse.l} hurt (${blesse.iw})… the infirmary will have its own line soon.`, `Get well soon, ${blesse.l}. We need you.`]);
    const trade = (S.art || []).find(a => a.genre === 'Transaction' && a.id > (S.nArt || 0) - 5);
    if (trade) dire(5.5, [`“${trade.titre}” I’ll wait and see before I complain. Or not.`, `The GM made a move! Finally! Good or bad, we’ll talk in April.`]);
    const g = prochain(S);
    if (g) {
      const eux = S.teams[g.h === S.me ? g.a : g.h];
      dire(2.5, g.h === S.me ? [`Tickets in hand for ${eux.city} tonight. Make some noise!`, `Game night at home. Who’s bringing the wings?`] : [`Game in ${eux.city} tonight. Keep it simple, boys.`, `On the road against ${eux.city}… I’ll take a point and run.`]);
      if (g.ser) dire(7, [`It’s the playoffs. Nobody talk to me before the horn.`, `Playoff beard: day ${1 + Math.floor(R() * 20)}. My girlfriend can’t take it anymore.`]);
    }
    if (C.espace(S, S.me) < 1000) dire(1.5, [`We’re right up against the cap. Who signed those contracts?`]);
    if (!dernier) dire(4, [`The season’s starting and I believe. Like every year. 🙃`, `This is our year (copy-pasted from last year).`]);
    dire(0, [`Can we talk about the price of beer at the arena?`, `My dad says it was better before. My dad is wrong.`]);
    return l.sort((a, b) => b[0] - a[0]).slice(0, n).map(([, texte], i) => { const [qui, compte] = FANS[(S.d + i * 3 + S.me) % FANS.length]; return { qui, compte, texte, jaime: Math.floor(R() * R() * 400) + 3, quand: ['12 min', '48 min', '2 h', '3 h', '5 h', '7 h'][i] }; });
  }

  return { prochain, foule, gardien, avantMatch, gradins, apres, reactions };
})();
if (typeof module !== 'undefined') module.exports = Ambiance;
