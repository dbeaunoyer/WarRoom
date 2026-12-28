/* Fabriqué par outils/anglais.js à partir de src/jugement.js : ne pas modifier ici. */
/* Comment un DG de l'ordinateur juge un échange : ce que son équipe devient après, pas une simple addition.
   Aucun hasard, pour qu'on ne puisse pas redemander jusqu'à ce que ça passe. Aucun accès à la page. */
const Jugement = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const C = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
  const HABILLES = { F: 12, D: 6, G: 2 }, LOURD = { F: [3, 2.4, 1.6, 1], D: [3.2, 2.2, 1.2], G: [9, 2] }, RANG = { F: 3, D: 2, G: 1 };
  // Le deuxième morceau compte moins que le premier, et ainsi de suite ; l'avenir s'accumule mieux chez un club qui rebâtit
  const suite = (n, avenir) => avenir ? Math.max(.4, .94 ** n) : [1, .85, .7, .58, .46, .36][n] ?? .28;
  const parCote = l => l.slice().sort((a, b) => Eng.ovr(b) - Eng.ovr(a) || a.i - b.i);
  // Ceux qui jouent : les meilleurs à chaque position
  const formation = l => { const s = new Set(); for (const c in HABILLES) parCote(l.filter(p => Eng.cat(p) === c)).slice(0, HABILLES[c]).forEach(p => s.add(p)); return s; };
  // La force d'une formation, en cotes pondérées : le premier trio pèse trois fois le quatrième
  function force(l) {
    let s = 0, t = 0;
    for (const c in HABILLES) parCote(l.filter(p => Eng.cat(p) === c)).slice(0, HABILLES[c]).forEach((p, n) => { const x = LOURD[c][Math.floor(n / RANG[c])]; s += Eng.ovr(p) * x; t += x; });
    return t ? s / t : 0;
  }
  const avenir = (p, vendeur) => p.age <= 22 && (p.pot || 0) - Eng.ovr(p) >= 4 || vendeur && p.age <= 24 && (p.pot || 0) - Eng.ovr(p) >= 3;
  /* Les joueurs qu'il devrait retrancher pour faire de la place : les plus faibles, sans dégarnir une position.
     null : il n'y arriverait pas. */
  function coupes(S, t, avant, apres) {
    let trop = C.compter(S, t, apres) - Math.max(C.compter(S, t, avant), C.limiteEffectif(S));
    const l = [], n = {}; for (const p of apres) n[Eng.cat(p)] = (n[Eng.cat(p)] || 0) + 1;
    for (const p of parCote(apres).reverse()) {
      if (trop <= 0) break;
      const c = Eng.cat(p); if (n[c] <= HABILLES[c] || p.inj) continue;
      l.push(p); n[c]--; trop--;
    }
    return trop > 0 ? null : l;
  }
  // Un paquet ne vaut pas la somme de ses morceaux. Le DG d'en face, les partisans et le bilan comptent tous comme ça
  const paquet = l => l.filter(v => v > 0).sort((a, b) => b - a).reduce((s, v, n) => s + v * ([1, .75, .5, .35][n] ?? .25), 0);
  /* recus / cedes : [{ p, v }], choixR / choixC : [valeur], sit : acheteur, vendeur ou indecis.
     Rend ce que l'offre vaut pour lui, ce qu'il cède, un écart à son exigence et ses raisons. */
  function peser(S, t, { recus, cedes, choixR, choixC, sit, montes = [] }) {
    const vendeur = sit === 'vendeur', sortis = new Set(cedes.map(x => x.p)), avant = Eng.roster(S, t), apres = avant.filter(p => !sortis.has(p)).concat(recus.map(x => x.p), montes);
    const coupe = coupes(S, t, avant, apres);
    if (!coupe) return null;
    const jouait = formation(avant), joue = formation(apres.filter(p => !coupe.includes(p))), inutiles = [];
    // Un réserviste contre un réserviste, c'est correct ; un réserviste de plus ne lui sert à rien
    let passes = cedes.filter(x => !jouait.has(x.p) && !avenir(x.p, vendeur)).length;
    // Un seul gardien joue : un adjoint de plus ne vaut pas le prix d'un partant
    const filet = parCote(apres.filter(p => p.p === 'G')), garde = l => l.filter(x => x.p.p === 'G').length, second = [];
    const morceaux = recus.slice().sort((a, b) => b.v - a.v).map(({ p, v }) => {
      if (avenir(p, vendeur)) return { v, a: vendeur };
      if (p.p === 'G' && p !== filet[0] && joue.has(p) && garde(recus) > garde(cedes)) { second.push(p); return { v: v * .4, a: false }; }
      if (joue.has(p) || passes-- > 0) return { v, a: false };
      inutiles.push(p); return { v: v * (coupe.includes(p) ? .05 : .2), a: false };
    }).concat(choixR.map(v => ({ v, a: vendeur }))).filter(x => x.v > 0).sort((a, b) => b.v - a.v);
    let offert = morceaux.reduce((s, x, n) => s + x.v * suite(n, x.a), 0);
    // Recevoir plus de joueurs qu'il n'en cède pousse des gars à lui hors de l'équipe : c'est une perte
    const deplus = recus.length - cedes.length;
    if (deplus > 0) offert -= [...jouait].filter(p => !sortis.has(p) && !joue.has(p)).map(p => Math.exp((Eng.ovr(p) - 60) / 9) * (coupe.includes(p) ? .6 : .35)).sort((a, b) => a - b).slice(0, deplus).reduce((s, v) => s + v, 0);
    const demandes = [...cedes.map(x => x.v), ...choixC].sort((a, b) => b - a), demande = demandes.reduce((s, v, n) => s + v * ([1, .9][n] ?? .88), 0);
    const motifs = []; let ecart = 0;
    // Un repêchage ne se vide pas dans un seul échange : passé deux choix, chacun coûte plus cher que le précédent
    const trop = choixC.length - 2;
    if (trop > 0) { ecart += trop * .12 + Math.max(0, trop - 1) * .1; motifs.push({ x: 1.8, texte: 'You’re asking for too many picks. We don’t empty our draft in a single trade.' }); }
    // Celui qui cède le meilleur joueur de l'échange ne paie pas en plus avec ses choix
    const top = l => Math.max(0, ...l.map(x => Eng.ovr(x.p)));
    if (cedes.length && choixC.length && top(cedes) >= top(recus) && Math.max(...choixC) >= 1.4) { ecart += .15; motifs.push({ x: 1.7, texte: 'We’re already giving you the best player in the trade. Don’t ask for more.' }); }
    // Sa vedette ne part pas contre un paquet : il lui faut au moins un vrai morceau
    const tete = demandes[0] || 0, plusGros = morceaux[0]?.v || 0;
    if (tete >= 7 && morceaux.length > 1 && plusGros < tete * .45) { ecart += (.45 - plusGros / tete) * 1.2; motifs.push({ x: 1.6, texte: 'A bundle of players doesn’t replace a star. We need at least one big piece.' }); }
    // Deux joueurs de profondeur ne font pas un joueur de premier plan, même quand l'addition arrive
    else if (cedes.length && recus.length > 1 && top(cedes) >= 80 && top(recus) <= top(cedes) - 5 && !morceaux[0]?.a && !choixR.some(v => v >= plusGros)) { ecart += .3; offert = Math.min(offert, plusGros + (offert - plusGros) * .4); motifs.push({ x: 1.6, texte: 'A bundle of players doesn’t replace a star. We need at least one big piece.' }); }
    if (second.length) motifs.push({ x: 1.75, texte: `We already have our starter. ${second[0].l} would be our backup: we won’t pay a number one price.` });
    // Céder son partant sans relève solide coûte cher, même à un club qui rebâtit
    const trou = garde(cedes) ? Eng.ovr(parCote(avant.filter(p => p.p === 'G'))[0]) - (filet[0] ? Eng.ovr(filet[0]) : 0) : 0;
    if (trou > 3) { ecart += Math.min(.6, (trou - 3) * .05) * (vendeur ? .5 : 1); motifs.push({ x: 1.75, texte: 'Without our starter, we have no one solid in net. We need more.' }); }
    if (inutiles.length) { const n = inutiles.map(p => p.l), l = n.length > 1 ? `${n.slice(0, 2).join(' and ')}${n.length > 2 ? ` and ${n.length - 2} other${(n.length > 3 ? 's' : '')?'s':''}` : ''}` : n[0]; motifs.push({ x: 1.9, texte: `${l} wouldn’t play for us. Take ${n.length > 1 ? 'them' : 'him'} out and offer us ${vendeur ? 'a pick or a prospect' : 'a player who helps us'} instead.` }); }
    else if (coupe.length > 1) motifs.push({ x: 1.45, texte: `To take all that, we’d have to cut ${((n,m)=>n+" "+(+n===1?m:m+"s"))(coupe.length,'player')}.` });
    // Un aspirant ne s'affaiblit pas pendant la saison ; s'il s'améliore tout de suite, il est plus souple
    if (sit === 'acheteur' && S.ph === 'season') {
      const chute = force(avant) - force(apres.filter(p => !coupe.includes(p)));
      if (chute > .25) { ecart += Math.min(.3, chute * .16); motifs.push({ x: 1.5, texte: 'We’re going for the Cup: this would weaken us right away. We need help on the ice.' }); }
      else if (chute < -.25) ecart -= Math.min(.05, -chute * .03);
    }
    return { offert: Math.max(0, offert), demande, ecart, motifs, coupe, inutiles };
  }
  return { paquet, peser, coupes, formation, force, avenir };
})();
if (typeof module !== 'undefined') module.exports = Jugement;
