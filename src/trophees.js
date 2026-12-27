/* Les trophées de fin de saison. S.aw : ceux des joueurs [nom, joueur, fiche, critère] ;
   S.awc : ceux des clubs, des entraîneurs et des DG [nom, lauréat, fiche, critère, club]. */
const Trophees = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const Bancs = () => typeof Entraineurs !== 'undefined' ? Entraineurs : require('./coachs.js');
  const pts = p => p.s[1] + p.s[2], sv = p => p.s[4] ? 1 - p.s[5] / p.s[4] : 0;
  const arr = p => `${sv(p).toFixed(3).replace('0.', ',')} d'efficacité`;
  const top = (a, f) => a.reduce((m, x) => !m || f(x) > f(m) ? x : m, null);

  function saison(S, T) {
    const jouent = S.P.filter(p => p.t >= 0 && p.s[0] > 0), sk = jouent.filter(p => p.p !== 'G'), av = sk.filter(p => p.p !== 'D');
    const g = jouent.filter(p => p.p === 'G' && p.s[0] >= 25), club = t => T.find(x => x.t === t);
    const recrue = p => p.age <= 26 && (p.sais || 0) <= 1 && !(p.car || []).some(c => c.s[0] > 25);
    // Ce qu'un joueur représente pour son club : sa production, et la part qu'il y prend
    const utile = p => p.p === 'G' ? p.s[0] * (sv(p) - .9) * 100 : pts(p) * (1 + pts(p) / Math.max(1, club(p.t).gf));
    const aw = [], prix = (nom, p, fiche, critere) => { if (p) aw.push([nom, p.i, fiche(p), critere]); };
    const points = p => `${pts(p)} points`;
    prix('Trophée du Marqueur', top(sk, p => pts(p) + p.s[1] / 100), points, 'meneur aux points');
    prix('Trophée du Franc-tireur', top(sk, p => p.s[1]), p => `${p.s[1]} buts`, 'meneur aux buts');
    prix('Trophée du Joueur utile', top(jouent, utile), p => p.p === 'G' ? arr(p) : points(p), 'joueur le plus utile à son club');
    prix('Trophée des Joueurs', top(sk, p => pts(p) + p.s[1] * .5 + Eng.ovr(p)), points, 'le meilleur selon les joueurs');
    prix('Trophée du Défenseur', top(sk.filter(p => p.p === 'D'), p => pts(p) + p.s[3] * .4), p => `${pts(p)} points, ${p.s[3] > 0 ? '+' : ''}${p.s[3]}`, 'meilleur défenseur');
    prix('Trophée du Gardien', top(g, p => (sv(p) - .88) * Math.min(55, p.s[0])), arr, 'meilleur gardien');
    const meilleurClub = top(T.filter(x => g.some(p => p.t === x.t)), x => -x.ga);
    if (meilleurClub) g.filter(p => p.t === meilleurClub.t).forEach(p => prix('Trophée de la Muraille', p, () => `${meilleurClub.ga} buts accordés`, 'club qui a accordé le moins de buts'));
    prix('Trophée de la Recrue', top(jouent.filter(p => recrue(p) && (p.p !== 'G' || p.s[0] >= 25)), p => p.p === 'G' ? p.s[0] * (sv(p) - .89) * 80 : pts(p)), p => p.p === 'G' ? arr(p) : points(p), 'meilleure recrue');
    prix('Trophée de l’Attaquant défensif', top(av.filter(p => p.s[0] >= 50), p => p.s[3] + p.a[8] * 3 + p.s[11] * .1 + p.s[8] * 2), p => `${p.s[3] > 0 ? '+' : ''}${p.s[3]}, ${p.s[11]} tirs bloqués`, 'meilleur attaquant défensif');
    prix('Trophée du Gentilhomme', top(sk.filter(p => p.s[0] >= 60 && p.s[4] <= 24), pts), p => `${pts(p)} points, ${p.s[4]} min de punition`, 'talent et discipline');

    // Leadership et communauté : un joueur ne reçoit qu'un de ces honneurs
    const pris = new Set(), vets = sk.filter(p => p.s[0] >= 40 && p.age >= 27);
    const honneur = (nom, liste, f, fiche, critere) => { const p = top(liste.filter(p => !pris.has(p.i)), f); if (p) { pris.add(p.i); prix(nom, p, fiche, critere); } };
    const revenants = jouent.filter(p => p.graveAn && p.s[0] >= 20);
    honneur('Trophée de la Persévérance', revenants.length ? revenants : vets, p => p.age * 3 + p.s[0], p => `${p.age} ans, ${p.s[0]} matchs`, 'persévérance et dévouement');
    const meneur = p => p.a[12] + p.a[11] + (p.i === S.capitaine ? 4 : 0) + club(p.t).pts / 8;
    honneur('Trophée de l’Engagement', vets, p => meneur(p) + (p.moral ?? 70) / 10, () => 'capitaine dans sa communauté', 'meneur engagé');
    honneur('Trophée du Leadership', vets, meneur, () => 'voix du vestiaire', 'leadership sur la glace et hors glace');
    const tirage = sel => p => (p.i * 37 + S.yr * sel) % 1009;
    honneur('Prix de la Fondation', sk.filter(p => p.s[0] >= 40), tirage(113), () => 'fondation auprès des jeunes', 'implication sociale');
    honneur('Trophée de l’Ouverture', sk.filter(p => p.s[0] >= 40), tirage(331), () => 'hockey accessible à tous', 'impact positif par le hockey');
    S.aw = aw;

    // Clubs, entraîneur : on juge l'écart entre la force sur papier et le classement
    const force = S.teams.map(t => [Eng.teamOvr(S, t.id).all, t.id]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
    const surprise = t => force.indexOf(t) - T.findIndex(x => x.t === t);
    const ville = t => `${S.teams[t].city}`;
    S.awc = [['Trophée de la Saison', `${S.teams[T[0].t].city} ${S.teams[T[0].t].nick}`, `${T[0].pts} points`, 'meilleure fiche en saison', T[0].t]];
    if (S.bancs) {
      const t = top(T.map(x => x.t), t => surprise(t) * 2 + club(t).pts / 4);
      S.awc.push(['Trophée de l’Entraîneur', Bancs().coach(S, t).nom, `${ville(t)}, ${club(t).pts} points`, 'entraîneur de l’année', t]);
    }
  }

  function series(S, finale) {
    const T = Eng.table(S), c = S.champ, nom = t => `${S.teams[t].city} ${S.teams[t].nick}`;
    const mvpVal = p => p.p === 'G' ? (p.q[4] ? 1 - p.q[5] / p.q[4] - .88 : -1) * 330 * Math.min(1, p.q[0] / 8) : p.q[1] + p.q[2] + p.q[1] * .4;
    const p = top(S.P.filter(p => p.t === c && p.q[0] > 0), mvpVal);
    if (p) S.aw.push(['Trophée des Séries', p.i, p.p === 'G' ? `${(1 - p.q[5] / p.q[4]).toFixed(3).replace('0.', ',')} d'efficacité` : `${p.q[1] + p.q[2]} points en ${p.q[0]} matchs`, 'meilleur joueur des séries']);
    const est = [finale.a, finale.b].find(t => S.teams[t].conf === 0), ouest = [finale.a, finale.b].find(t => S.teams[t].conf === 1);
    const clubs = [['Coupe War Room', nom(c), 'champion des séries', 'la coupe', c]];
    if (est !== undefined) clubs.push(['Trophée de l’Est', nom(est), 'champion de l’Est', 'finale d’association', est]);
    if (ouest !== undefined) clubs.push(['Trophée de l’Ouest', nom(ouest), 'champion de l’Ouest', 'finale d’association', ouest]);
    const rondes = t => S.po.filter(r => r.some(s => (s.a === t || s.b === t) && s.w[s.a === t ? 0 : 1] === 4)).length;
    const force = S.teams.map(t => [Eng.teamOvr(S, t.id).all, t.id]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
    const note = x => x.pts + rondes(x.t) * 8 + (force.indexOf(x.t) - T.indexOf(x));
    const dg = top(T, note).t;
    clubs.push(['Trophée du DG', dg === S.me ? 'Toi' : (typeof Carriere !== 'undefined' ? Carriere : require('./carriere.js')).nomDG(dg, S), `${S.teams[dg].city}, ${T.find(x => x.t === dg).pts} points`, 'DG de l’année', dg]);
    S.awc = [...clubs, ...(S.awc || [])];
    return p;
  }
  // Les parties commencées avant gardent les anciens noms : on les remplace une fois
  const ANCIENS = { 'Trophée Art Rose': 'Trophée du Marqueur', 'Trophée Maurice Ricard': 'Trophée du Franc-tireur', 'Trophée Harte': 'Trophée du Joueur utile', 'Trophée Ted Lindsey': 'Trophée des Joueurs', 'Trophée Morris': 'Trophée du Défenseur', 'Trophée Vézeau': 'Trophée du Gardien', 'Trophée Jenkins': 'Trophée de la Muraille', 'Trophée Caldwell': 'Trophée de la Recrue', 'Trophée Selby': 'Trophée de l’Attaquant défensif', 'Trophée Lady Bing': 'Trophée du Gentilhomme', 'Trophée Masterson': 'Trophée de la Persévérance', 'Trophée King Clancey': 'Trophée de l’Engagement', 'Trophée Marc Mercier': 'Trophée du Leadership', 'Trophée Willy O’Roy': 'Trophée de l’Ouverture', 'Trophée Conn Smith': 'Trophée des Séries', 'Trophée Prince de Gaule': 'Trophée de l’Est', 'Coupe Clarence-Campeau': 'Trophée de l’Ouest', 'Trophée Jim Grégoire': 'Trophée du DG', 'Trophée Jack Adamson': 'Trophée de l’Entraîneur', 'Coupe Stanford': 'Coupe War Room', 'Trophée du Président': 'Trophée de la Saison' };
  const neuf = x => ANCIENS[x] || (x === 'Champion de la Coupe Stanford' ? 'Champion de la Coupe War Room' : x);
  function renommer(S) {
    if (S.noms2 === 3) return false;
    for (const x of [...(S.aw || []), ...(S.awc || [])]) x[0] = neuf(x[0]);
    for (const p of S.P) for (const f of p.fil || []) f[1] = neuf(f[1]);
    S.noms2 = 3; return true;
  }
  return { saison, series, renommer };
})();
if (typeof module !== 'undefined') module.exports = Trophees;
