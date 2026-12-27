/* Fabriqué par outils/anglais.js à partir de src/trophees.js : ne pas modifier ici. */
/* Les trophées de fin de saison. S.aw : ceux des joueurs [nom, joueur, fiche, critère] ;
   S.awc : ceux des clubs, des entraîneurs et des DG [nom, lauréat, fiche, critère, club]. */
const Trophees = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const Bancs = () => typeof Entraineurs !== 'undefined' ? Entraineurs : require('./coachs.js');
  const pts = p => p.s[1] + p.s[2], sv = p => p.s[4] ? 1 - p.s[5] / p.s[4] : 0;
  const arr = p => `${sv(p).toFixed(3).replace(/^0/, '')} save percentage`;
  const top = (a, f) => a.reduce((m, x) => !m || f(x) > f(m) ? x : m, null);

  function saison(S, T) {
    const jouent = S.P.filter(p => p.t >= 0 && p.s[0] > 0), sk = jouent.filter(p => p.p !== 'G'), av = sk.filter(p => p.p !== 'D');
    const g = jouent.filter(p => p.p === 'G' && p.s[0] >= 25), club = t => T.find(x => x.t === t);
    const recrue = p => p.age <= 26 && (p.sais || 0) <= 1 && !(p.car || []).some(c => c.s[0] > 25);
    // Ce qu'un joueur représente pour son club : sa production, et la part qu'il y prend
    const utile = p => p.p === 'G' ? p.s[0] * (sv(p) - .9) * 100 : pts(p) * (1 + pts(p) / Math.max(1, club(p.t).gf));
    const aw = [], prix = (nom, p, fiche, critere) => { if (p) aw.push([nom, p.i, fiche(p), critere]); };
    const points = p => `${((n,m)=>n+" "+(+n===1?m:m+"s"))(pts(p),'point')}`;
    prix('Scoring Trophy', top(sk, p => pts(p) + p.s[1] / 100), points, 'points leader');
    prix('Sniper Trophy', top(sk, p => p.s[1]), p => `${((n,m)=>n+" "+(+n===1?m:m+"s"))(p.s[1],'goal')}`, 'goals leader');
    prix('Most Valuable Trophy', top(jouent, utile), p => p.p === 'G' ? arr(p) : points(p), 'most valuable to his team');
    prix('Players’ Trophy', top(sk, p => pts(p) + p.s[1] * .5 + Eng.ovr(p)), points, 'the best according to the players');
    prix('Defenseman Trophy', top(sk.filter(p => p.p === 'D'), p => pts(p) + p.s[3] * .4), p => `${((n,m)=>n+" "+(+n===1?m:m+"s"))(pts(p),'point')}, ${p.s[3] > 0 ? '+' : ''}${p.s[3]}`, 'best defenseman');
    prix('Goaltender Trophy', top(g, p => (sv(p) - .88) * Math.min(55, p.s[0])), arr, 'best goalie');
    const meilleurClub = top(T.filter(x => g.some(p => p.t === x.t)), x => -x.ga);
    if (meilleurClub) g.filter(p => p.t === meilleurClub.t).forEach(p => prix('Brick Wall Trophy', p, () => `${((n,m)=>n+" "+(+n===1?m:m+"s"))(meilleurClub.ga,'goal')} against`, 'team that allowed the fewest goals'));
    prix('Rookie Trophy', top(jouent.filter(p => recrue(p) && (p.p !== 'G' || p.s[0] >= 25)), p => p.p === 'G' ? p.s[0] * (sv(p) - .89) * 80 : pts(p)), p => p.p === 'G' ? arr(p) : points(p), 'best rookie');
    prix('Defensive Forward Trophy', top(av.filter(p => p.s[0] >= 50), p => p.s[3] + p.a[8] * 3 + p.s[11] * .1 + p.s[8] * 2), p => `${p.s[3] > 0 ? '+' : ''}${p.s[3]}, ${p.s[11]} blocked shots`, 'best defensive forward');
    prix('Gentleman Trophy', top(sk.filter(p => p.s[0] >= 60 && p.s[4] <= 24), pts), p => `${((n,m)=>n+" "+(+n===1?m:m+"s"))(pts(p),'point')}, ${p.s[4]} PIM`, 'talent and discipline');

    // Leadership et communauté : un joueur ne reçoit qu'un de ces honneurs
    const pris = new Set(), vets = sk.filter(p => p.s[0] >= 40 && p.age >= 27);
    const honneur = (nom, liste, f, fiche, critere) => { const p = top(liste.filter(p => !pris.has(p.i)), f); if (p) { pris.add(p.i); prix(nom, p, fiche, critere); } };
    const revenants = jouent.filter(p => p.graveAn && p.s[0] >= 20);
    honneur('Perseverance Trophy', revenants.length ? revenants : vets, p => p.age * 3 + p.s[0], p => `${((n,m)=>n+" "+(+n===1?m:m+"s"))(p.age,'yr')}, ${((n,m)=>n+" "+(+n===1?m:m+"s"))(p.s[0],'game')}`, 'perseverance and dedication');
    const meneur = p => p.a[12] + p.a[11] + (p.i === S.capitaine ? 4 : 0) + club(p.t).pts / 8;
    honneur('Dedication Trophy', vets, p => meneur(p) + (p.moral ?? 70) / 10, () => 'captain in his community', 'committed leader');
    honneur('Leadership Trophy', vets, meneur, () => 'voice of the locker room', 'leadership on and off the ice');
    const tirage = sel => p => (p.i * 37 + S.yr * sel) % 1009;
    honneur('Foundation Award', sk.filter(p => p.s[0] >= 40), tirage(113), () => 'foundation for kids', 'community involvement');
    honneur('Open Ice Trophy', sk.filter(p => p.s[0] >= 40), tirage(331), () => 'making the game accessible to everyone', 'positive impact through hockey');
    S.aw = aw;

    // Clubs, entraîneur : on juge l'écart entre la force sur papier et le classement
    const force = S.teams.map(t => [Eng.teamOvr(S, t.id).all, t.id]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
    const surprise = t => force.indexOf(t) - T.findIndex(x => x.t === t);
    const ville = t => `${S.teams[t].city}`;
    S.awc = [['Season Trophy', `${S.teams[T[0].t].city} ${S.teams[T[0].t].nick}`, `${((n,m)=>n+" "+(+n===1?m:m+"s"))(T[0].pts,'point')}`, 'best regular-season record', T[0].t]];
    if (S.bancs) {
      const t = top(T.map(x => x.t), t => surprise(t) * 2 + club(t).pts / 4);
      S.awc.push(['Coach Trophy', Bancs().coach(S, t).nom, `${ville(t)}, ${((n,m)=>n+" "+(+n===1?m:m+"s"))(club(t).pts,'point')}`, 'coach of the year', t]);
    }
  }

  function series(S, finale) {
    const T = Eng.table(S), c = S.champ, nom = t => `${S.teams[t].city} ${S.teams[t].nick}`;
    const mvpVal = p => p.p === 'G' ? (p.q[4] ? 1 - p.q[5] / p.q[4] - .88 : -1) * 330 * Math.min(1, p.q[0] / 8) : p.q[1] + p.q[2] + p.q[1] * .4;
    const p = top(S.P.filter(p => p.t === c && p.q[0] > 0), mvpVal);
    if (p) S.aw.push(['Playoff MVP Trophy', p.i, p.p === 'G' ? `${(1 - p.q[5] / p.q[4]).toFixed(3).replace(/^0/, '')} save percentage` : `${((n,m)=>n+" "+(+n===1?m:m+"s"))(p.q[1] + p.q[2],'point')} in ${((n,m)=>n+" "+(+n===1?m:m+"s"))(p.q[0],'game')}`, 'best player of the playoffs']);
    const est = [finale.a, finale.b].find(t => S.teams[t].conf === 0), ouest = [finale.a, finale.b].find(t => S.teams[t].conf === 1);
    const clubs = [['War Room Cup', nom(c), 'playoff champion', 'the Cup', c]];
    if (est !== undefined) clubs.push(['East Trophy', nom(est), 'Eastern champion', 'conference final', est]);
    if (ouest !== undefined) clubs.push(['West Trophy', nom(ouest), 'Western champion', 'conference final', ouest]);
    const rondes = t => S.po.filter(r => r.some(s => (s.a === t || s.b === t) && s.w[s.a === t ? 0 : 1] === 4)).length;
    const force = S.teams.map(t => [Eng.teamOvr(S, t.id).all, t.id]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
    const note = x => x.pts + rondes(x.t) * 8 + (force.indexOf(x.t) - T.indexOf(x));
    const dg = top(T, note).t;
    clubs.push(['GM Trophy', dg === S.me ? 'You' : (typeof Carriere !== 'undefined' ? Carriere : require('./carriere.js')).nomDG(dg, S), `${S.teams[dg].city}, ${((n,m)=>n+" "+(+n===1?m:m+"s"))(T.find(x => x.t === dg).pts,'point')}`, 'GM of the year', dg]);
    S.awc = [...clubs, ...(S.awc || [])];
    return p;
  }
  // Les parties commencées avant gardent les anciens noms : on les remplace une fois
  const ANCIENS = { 'Trophée Art Rose': 'Scoring Trophy', 'Trophée Maurice Ricard': 'Sniper Trophy', 'Trophée Harte': 'Most Valuable Trophy', 'Trophée Ted Lindsey': 'Players’ Trophy', 'Trophée Morris': 'Defenseman Trophy', 'Trophée Vézeau': 'Goaltender Trophy', 'Trophée Jenkins': 'Brick Wall Trophy', 'Trophée Caldwell': 'Rookie Trophy', 'Trophée Selby': 'Defensive Forward Trophy', 'Trophée Lady Bing': 'Gentleman Trophy', 'Trophée Masterson': 'Perseverance Trophy', 'Trophée King Clancey': 'Dedication Trophy', 'Trophée Marc Mercier': 'Leadership Trophy', 'Trophée Willy O’Roy': 'Open Ice Trophy', 'Trophée Conn Smith': 'Playoff MVP Trophy', 'Trophée Prince de Gaule': 'East Trophy', 'Coupe Clarence-Campeau': 'West Trophy', 'Trophée Jim Grégoire': 'GM Trophy', 'Trophée Jack Adamson': 'Coach Trophy', 'Coupe Stanford': 'War Room Cup', 'Trophée du Président': 'Season Trophy' };
  const neuf = x => ANCIENS[x] || (x === 'Champion de la Coupe Stanford' ? 'War Room Cup champion' : x);
  function renommer(S) {
    if (S.noms2 === 3) return false;
    for (const x of [...(S.aw || []), ...(S.awc || [])]) x[0] = neuf(x[0]);
    for (const p of S.P) for (const f of p.fil || []) f[1] = neuf(f[1]);
    S.noms2 = 3; return true;
  }
  return { saison, series, renommer };
})();
if (typeof module !== 'undefined') module.exports = Trophees;
