/* Fabriqué par outils/anglais.js à partir de src/pause.js : ne pas modifier ici. */
/* La saison prend des pauses : le Mondial junior (fin décembre) et la fin de semaine des étoiles
   (début février), avec le bilan de mi-saison de chaque DG. Aucun accès à la page. */
const Pause = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const Presse = typeof News !== 'undefined' ? News : require('./news.js');
  const R = Math.random, ri = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = a => a[Math.floor(R() * a.length)];
  // En jours depuis le 2 octobre : 26 décembre, 27, 29, 31, 2, 4 et 5 janvier ; puis le 2 février
  const MONDIAL = [85, 87, 89, 91, 93, 95], ETOILES = 123;
  const EPREUVE = ['Preliminary round', 'Preliminary round', 'Preliminary round', 'Quarterfinals', 'Demi-finales', 'Medal games'];
  const nom = p => `${p.f} ${p.l}`;
  const annee = S => `${2025 + S.yr}-${String(26 + S.yr).slice(-2)}`;
  const pays = c => Eng.PAYS[c] || c;

  // Le potentiel et les espoirs d'un DG : ses droits, ou ses jeunes au club-école et chez les pros
  const aMoi = (S, p, t) => (p.t === -3 && p.droits === t) || (p.t === -4 && p.ferme === t) || p.t === t;
  const admissible = p => p.age <= 19 && p.pays && (p.t === -3 || p.t === -4 || (p.t >= 0 && (p.s?.[0] || 0) < 15)); // un régulier de la grande ligue reste avec son club

  /* ---------- Mondial junior ---------- */
  function ouvrirMondial(S) {
    const parPays = {};
    for (const p of S.P) if (admissible(p) && !p.inj) (parPays[p.pays] ||= []).push(p);
    const socle = { CAN: 66, USA: 65, SWE: 63, FIN: 62, RUS: 0, CZE: 61, SVK: 59, SUI: 58, GER: 57, LAT: 56, DEN: 55, AUT: 53, NOR: 53, FRA: 52, BLR: 0 };
    const equipes = Object.keys(Eng.PAYS).filter(c => socle[c] !== 0).map(c => {
      const l = (parPays[c] || []).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)).slice(0, 22);
      const bonus = l.slice(0, 8).reduce((s, p) => s + Math.max(0, Eng.ovr(p) - 58) * .12, 0);
      return { c, f: (socle[c] ?? 52) + bonus, j: l.map(p => p.i), v: 0, d: 0, bp: 0, bc: 0 };
    }).sort((a, b) => b.f - a.f).slice(0, 8);
    return { an: S.yr, pas: 0, equipes, stats: {}, matchs: [], podium: null };
  }
  function match(S, M, a, b, ronde) {
    const buts = (x, y) => { let n = 0; const m = Math.max(1, 3 + (x.f - y.f) * .22); for (let k = 0; k < 12; k++) if (R() < m / 12) n++; return n; };
    let sa = buts(a, b), sb = buts(b, a), prol = false;
    if (sa === sb) { prol = true; R() < .5 + (a.f - b.f) * .02 ? sa++ : sb++; }
    for (const [e, n] of [[a, sa], [b, sb]]) {
      const joueurs = e.j.map(i => S.P[i]).filter(p => p.p !== 'G');
      for (const i of e.j) (M.stats[i] ||= [0, 0, 0])[0]++;
      // Les buts vont aux meilleurs de la formation ; le reste revient à des joueurs qui ne sont pas suivis
      const tirer = sauf => { const l = joueurs.filter(p => p !== sauf), tot = l.reduce((s, p) => s + poids(p), 40); let x = R() * tot; for (const p of l) if ((x -= poids(p)) < 0) return p; return null; };
      for (let k = 0; k < n; k++) { const m = tirer(); if (m) M.stats[m.i][1]++; const q = tirer(m); if (q) M.stats[q.i][2]++; }
    }
    a.bp += sa; a.bc += sb; b.bp += sb; b.bc += sa;
    const g = sa > sb ? a : b, p = g === a ? b : a; g.v++; p.d++;
    M.matchs.push({ ronde, a: a.c, b: b.c, s: [sa, sb], prol });
    return [g, p];
  }
  const poids = p => Math.max(4, Eng.ovr(p) - 50) ** 1.5 * (p.p === 'D' ? .55 : 1);
  const classe = l => [...l].sort((a, b) => b.v - a.v || (b.bp - b.bc) - (a.bp - a.bc) || b.f - a.f);

  function journeeMondial(S, M) {
    const e = M.equipes, n = M.pas, groupes = [[e[0], e[3], e[4], e[7]], [e[1], e[2], e[5], e[6]]];
    if (n < 3) for (const g of groupes) { const paires = [[[0, 3], [1, 2]], [[0, 2], [3, 1]], [[0, 1], [2, 3]]][n]; for (const [x, y] of paires) match(S, M, g[x], g[y], EPREUVE[n]); }
    else if (n === 3) { const [A, B] = groupes.map(classe); M.demi = [[A[0], B[3]], [B[1], A[2]], [B[0], A[3]], [A[1], B[2]]].map(([x, y]) => match(S, M, x, y, EPREUVE[n])[0].c); }
    else if (n === 4) { const E2 = c => e.find(x => x.c === c), d = [match(S, M, E2(M.demi[0]), E2(M.demi[1]), EPREUVE[n]), match(S, M, E2(M.demi[2]), E2(M.demi[3]), EPREUVE[n])]; M.finale = d.map(x => x[0].c); M.bronze = d.map(x => x[1].c); }
    else { const E2 = c => e.find(x => x.c === c), [tiers] = match(S, M, E2(M.bronze[0]), E2(M.bronze[1]), 'Bronze medal'), [or, argent] = match(S, M, E2(M.finale[0]), E2(M.finale[1]), 'Final'); M.podium = [or.c, argent.c, tiers.c]; }
    M.pas++;
  }
  const points = (M, i) => (M.stats[i]?.[1] || 0) + (M.stats[i]?.[2] || 0);
  const marqueurs = (S, M, n = 10) => Object.keys(M.stats).map(Number).filter(i => S.P[i].p !== 'G').sort((a, b) => points(M, b) - points(M, a) || M.stats[b][1] - M.stats[a][1]).slice(0, n);
  const miens = (S, M, t = S.me) => Object.keys(M.stats).map(Number).filter(i => aMoi(S, S.P[i], t)).sort((a, b) => points(M, b) - points(M, a));

  // La fin du tournoi fait bouger la valeur des espoirs de chaque DG
  function conclure(S, M) {
    const top = marqueurs(S, M, 1)[0];
    M.champion = M.podium[0]; M.joueur = top;
    if (top != null) (S.P[top].fil ||= []).push([annee(S), 'Top scorer at the world juniors']);
    for (const e of M.equipes) if (e.c === M.champion) for (const i of e.j) (S.P[i].fil ||= []).push([annee(S), `Gold medal at the world juniors (${pays(e.c)})`]);
    M.effets = {};
    for (const t of Eng.humains(S)) for (const i of miens(S, M, t)) {
      const p = S.P[i], rythme = points(M, i) / Math.max(1, M.stats[i][0]), medaille = M.equipes.some(e => e.j.includes(i) && M.podium.includes(e.c));
      let d = p.p === 'G' ? (medaille ? 1 : 0) : rythme >= 1.2 ? 2 : rythme >= .8 ? 1 : M.stats[i][0] >= 4 && !points(M, i) && R() < .5 ? -1 : 0;
      if (d && p.pot) { const avant = p.pot; p.pot = Math.max(Eng.ovr(p), Math.min(95, p.pot + d)); M.effets[i] = p.pot - avant; }
    }
    // Les espoirs encore disponibles au repêchage sont vus de près par tes dépisteurs
    for (const t of Eng.humains(S)) Eng.chez(S, t, () => { for (const e of M.equipes) for (const i of e.j) if (S.classe?.includes(i)) S.P[i].vu = Math.min(100, (S.P[i].vu || 0) + 20); });
  }

  function mondial(S) {
    if (S.mondial?.an !== S.yr) {
      if (S.d < MONDIAL[0] || S.d > MONDIAL.at(-1)) return;
      S.mondial = ouvrirMondial(S);
      for (const t of Eng.humains(S)) Eng.chez(S, t, () => {
        const l = S.mondial.equipes.flatMap(e => e.j).filter(i => aMoi(S, S.P[i], t));
        Presse.publier(S, { genre: 'World Juniors', titre: l.length ? `The world juniors begin with ${l.length} of your prospects` : 'The world juniors begin', corps: [l.length ? `Ones to watch: ${l.slice(0, 5).map(i => `${nom(S.P[i])} (${pays(S.P[i].pays)})`).join(', ')}.` : 'None of your prospects made it this year. Your scouts will be there anyway.', 'The tournament ends January 5.'] });
      });
    }
    const M = S.mondial;
    while (M.pas < MONDIAL.length && S.d >= MONDIAL[M.pas]) {
      journeeMondial(S, M);
      for (const t of Eng.humains(S)) Eng.chez(S, t, () => { for (const i of miens(S, M)) { const p = points(M, i) - (M.vus?.[`${t}:${i}`] || 0); if (p >= 2) Presse.note(S, `World juniors: ${nom(S.P[i])} has ${((n,m)=>n+" "+(+n===1?m:m+"s"))(p,'point')}.`); (M.vus ||= {})[`${t}:${i}`] = points(M, i); } });
      if (M.pas === MONDIAL.length) {
        conclure(S, M);
        for (const t of Eng.humains(S)) Eng.chez(S, t, () => {
          const l = miens(S, M);
          Presse.publier(S, { genre: 'World Juniors', titre: `${((n,m)=>n+" "+(+n===1?m:m+"s"))(pays(M.champion),'win')} gold at the world juniors`, corps: [`Silver: ${pays(M.podium[1])}. Bronze: ${pays(M.podium[2])}.${M.joueur != null ? ` Top scorer: ${nom(S.P[M.joueur])}, ${((n,m)=>n+" "+(+n===1?m:m+"s"))(points(M, M.joueur),'point')}.` : ''}`, l.length ? `Your prospects: ${l.slice(0, 5).map(i => `${nom(S.P[i])}, ${((n,m)=>n+" "+(+n===1?m:m+"s"))(points(M, i),'point')} in ${((n,m)=>n+" "+(+n===1?m:m+"s"))(M.stats[i][0],'game')}`).join('; ')}.` : 'None of your prospects were there.'] });
        });
      }
    }
  }

  /* ---------- Fin de semaine des étoiles ---------- */
  const hab = (p, ...k) => k.reduce((s, x) => s + Eng.hab(p, x), 0) / k.length;
  // v = valeur mesurée à partir de l'habileté ; `bas` : le plus petit chiffre gagne
  const EPREUVES = [
    { k: 'vitesse', n: 'Fastest skater', d: 'One timed lap of the rink.', h: ['vit', 'acc'], v: x => 14.9 - x * .019 + (R() - .5) * .45, bas: true, dec: 3, u: 's' },
    { k: 'puissance', n: 'Hardest shot', d: 'Two slap shots on the radar gun.', h: ['fpu'], v: x => 122 + x * .46 + R() * 9, dec: 1, u: 'km/h' },
    { k: 'precision', n: 'Shooting accuracy', d: 'Hit all four targets.', h: ['ppr'], v: x => 24 - x * .17 + R() * 5, bas: true, dec: 3, u: 's' },
    { k: 'maniement', n: 'Stickhandling', d: 'Obstacle course, puck on the stick.', h: ['con', 'fei'], v: x => 44 - x * .21 + R() * 4, bas: true, dec: 3, u: 's' },
    { k: 'reception', n: 'One-timers', d: 'The hardest and best-placed shots.', h: ['fpr'], v: x => Math.round(x * .24 + R() * 7), dec: 0, u: 'points' },
    { k: 'passes', n: 'Passing challenge', d: 'Targets to hit with a pass.', h: ['pas', 'vis'], v: x => 62 - x * .36 + R() * 7, bas: true, dec: 3, u: 's' },
    { k: 'arrets', n: 'Save streak', d: 'The most breakaway saves in a row.', h: ['ref'], g: true, v: x => Math.max(1, Math.round((x - 55) * .28 + R() * 7)), dec: 0, u: 'saves in a row' },
  ];
  function etoiles(S) {
    const dispo = S.P.filter(p => p.t >= 0 && !p.inj);
    const merite = p => Eng.ovr(p) * 2 + (p.p === 'G' ? p.s[1] : Eng.pts(p.s));
    // Quatre divisions, neuf patineurs et deux gardiens chacune ; au moins un joueur par club
    const divisions = [0, 1, 2, 3].map(d => {
      const l = dispo.filter(p => S.teams[p.t].div === d).sort((a, b) => merite(b) - merite(a));
      const choisis = [];
      for (const t of S.teams.filter(t => t.div === d)) { const p = l.find(x => x.t === t.id && x.p !== 'G'); if (p) choisis.push(p); }
      for (const p of l) if (choisis.filter(x => x.p !== 'G').length < 9 && p.p !== 'G' && !choisis.includes(p)) choisis.push(p);
      return { d, j: [...choisis.filter(x => x.p !== 'G').sort((a, b) => merite(b) - merite(a)).slice(0, 9), ...l.filter(x => x.p === 'G').slice(0, 2)].map(p => p.i) };
    });
    const tous = divisions.flatMap(x => x.j).map(i => S.P[i]);
    const epreuves = EPREUVES.map(e => {
      const l = tous.filter(p => (p.p === 'G') === !!e.g).sort((a, b) => hab(b, ...e.h) - hab(a, ...e.h)).slice(0, e.g ? 4 : 8);
      const res = l.map(p => ({ i: p.i, v: +e.v(hab(p, ...e.h)).toFixed(e.dec) })).sort((a, b) => e.bas ? a.v - b.v : b.v - a.v);
      return { k: e.k, n: e.n, d: e.d, u: e.u, dec: e.dec, res };
    });
    // Le tournoi à trois contre trois : deux demi-finales et une finale
    const force = x => x.j.reduce((s, i) => s + Eng.ovr(S.P[i]), 0) / x.j.length;
    const jeu = (a, b) => { let sa = ri(3, 9), sb = ri(3, 9); if (sa === sb) R() < .5 + (force(a) - force(b)) * .05 ? sa++ : sb++; return { a: a.d, b: b.d, s: [sa, sb], g: sa > sb ? a : b }; };
    const demis = [jeu(divisions[0], divisions[1]), jeu(divisions[2], divisions[3])], finale = jeu(demis[0].g, demis[1].g);
    const vedettes = finale.g.j.map(i => S.P[i]).filter(p => p.p !== 'G'), mvp = vedettes.sort((a, b) => Eng.ovr(b) + R() * 14 - Eng.ovr(a) - R() * 14)[0].i;
    const matchs = [...demis, finale].map(m => ({ a: m.a, b: m.b, s: m.s }));
    for (const e of epreuves) { const p = S.P[e.res[0].i]; (p.fil ||= []).push([annee(S), `All-Stars: ${e.n.toLowerCase()}`]); p.moral = Math.min(100, (p.moral ?? 70) + 4); }
    (S.P[mvp].fil ||= []).push([annee(S), 'All-Star Game MVP']);
    return { an: S.yr, divisions: divisions.map(x => ({ d: x.d, j: x.j })), epreuves, matchs, champion: finale.g.d, mvp };
  }

  // Les chiffres de chaque club, tirés des sommaires : ce qui classe mal devient une piste
  const STATS = [
    { n: 'Goals per game', v: x => x.bp / x.pj, haut: true, dec: 2, piste: 'Rework your top two lines.', ou: 'trios' },
    { n: 'Goals against per game', v: x => x.bc / x.pj, dec: 2, piste: 'Practice the defensive system.', ou: 'cal' },
    { n: 'Shots per game', v: x => x.tp / x.pj, haut: true, dec: 1, piste: 'Play more offensively.', ou: 'ent' },
    { n: 'Shots against per game', v: x => x.tc / x.pj, dec: 1, piste: 'Tighten the defensive tactics.', ou: 'ent' },
    { n: 'Power play', v: x => 100 * x.an / Math.max(1, x.anx), haut: true, dec: 1, u: '%', piste: 'Change your units and practice them.', ou: 'spe' },
    { n: 'Penalty kill', v: x => 100 * (1 - x.dn / Math.max(1, x.dnx)), haut: true, dec: 1, u: '%', piste: 'Use your best defensive players.', ou: 'spe' },
    { n: 'Times shorthanded per game', v: x => x.dnx / x.pj, dec: 2, piste: 'Dial down the physical play.', ou: 'ent' },
    { n: 'Goaltending save percentage', v: x => 100 * (1 - x.bc / Math.max(1, x.tc)), haut: true, dec: 1, u: '%', piste: 'Rethink your goalies.', ou: 'eff' },
  ];
  function cumul(S) {
    const l = S.teams.map(() => ({ pj: 0, bp: 0, bc: 0, tp: 0, tc: 0, an: 0, anx: 0, dn: 0, dnx: 0 }));
    for (const r of S.res) for (const b of r) if (b.sog && b.pp) for (const k of [0, 1]) {
      const x = l[k ? b.a : b.h], o = 1 - k;
      x.pj++; x.bp += b.s[k]; x.bc += b.s[o]; x.tp += b.sog[k].reduce((a, c) => a + c, 0); x.tc += b.sog[o].reduce((a, c) => a + c, 0);
      x.an += b.pp[k][0]; x.anx += b.pp[k][1]; x.dn += b.pp[o][0]; x.dnx += b.pp[o][1];
    }
    return l;
  }
  /* Le tableau des clubs : les chiffres de la saison, tirés des sommaires. Les compteurs `cl` manquent aux matchs
     d'avant leur arrivée : ces colonnes se calculent sur les matchs qui les ont (n), et restent vides sans aucun. */
  function clubs(S) {
    const l = cumul(S).map((x, t) => ({ ...x, t, un: [0, 0, 0], pr: [0, 0], pb: [0, 0, 0], der: [], n: 0, pun: 0, mj: 0, mjt: 0, me: 0 }));
    for (const r of S.res) for (const b of r) for (const k of [0, 1]) {
      const x = l[k ? b.a : b.h], o = 1 - k, gagne = b.s[k] > b.s[o], q = gagne ? 0 : b.x ? 2 : 1;
      if (Math.abs(b.s[k] - b.s[o]) === 1) x.un[q]++;
      if (b.x) x.pr[gagne ? 0 : 1]++;
      x.der.push(q);
      const premier = b.cl ? b.cl[0] : b.go?.length ? b.go[0][0] : -1;
      if (premier === k) x.pb[q]++;
      if (b.cl) { x.n++; x.pun += b.cl[1][k]; x.mj += b.cl[2][k]; x.mjt += b.cl[2][0] + b.cl[2][1]; x.me += b.cl[3][k]; }
    }
    for (const x of l) { let n = 0; const d = x.der.at(-1); while (n < x.der.length && (x.der[x.der.length - 1 - n] === 0) === (d === 0)) n++; x.suite = x.der.length ? (d === 0 ? n : -n) : 0; x.dix = [0, 1, 2].map(q => x.der.slice(-10).filter(y => y === q).length); }
    return l;
  }
  function pistes(S) {
    const l = cumul(S);
    if (!l[S.me].pj) return { pistes: [], forces: [] };
    const rangs = STATS.map(st => {
      const moi = st.v(l[S.me]), rang = 1 + l.filter(x => x.pj && (st.haut ? st.v(x) > moi : st.v(x) < moi)).length;
      return { n: st.n, rang, val: moi.toFixed(st.dec) + (st.u || ''), piste: st.piste, ou: st.ou };
    });
    const tri = [...rangs].sort((a, b) => b.rang - a.rang), seuil = S.teams.length * .6;
    return { pistes: tri.filter(x => x.rang > seuil).slice(0, 3), forces: tri.reverse().filter(x => x.rang <= 8).slice(0, 2).map(({ n, rang, val }) => ({ n, rang, val })) };
  }

  // Les unités spéciales de la saison : le pourcentage et le rang de chaque club, null avant le premier avantage
  function speciales(S) {
    const l = cumul(S), r = [['an', 4], ['dn', 5]].map(([k, n]) => [k, STATS[n].v, l.map(x => x[k + 'x'] > 0)]);
    return l.map((x, t) => Object.fromEntries(r.map(([k, v, a]) => [k, a[t] ? { pct: v(x), rang: 1 + l.filter((y, u) => a[u] && v(y) > v(x)).length, b: x[k], x: x[k + 'x'] } : null])));
  }

  /* ---------- Bilan de mi-saison ---------- */
  function bilan(S) {
    const T = Eng.table(S), x = T.find(l => l.t === S.me), rang = T.indexOf(x) + 1, vise = S.obj?.rang ?? 16, ecart = vise - rang;
    const note = ecart >= 10 ? 'A+' : ecart >= 5 ? 'A' : ecart >= 1 ? 'B+' : ecart >= -2 ? 'B' : ecart >= -6 ? 'C' : ecart >= -11 ? 'D' : 'E';
    // Ce qu'un joueur devrait produire d'après sa cote, comparé à ce qu'il produit
    const l = Eng.roster(S, S.me).filter(p => p.p !== 'G' && p.s[0] >= 15).map(p => ({ i: p.i, pts: Eng.pts(p.s), pj: p.s[0], e: Eng.pts(p.s) / p.s[0] - prevu(p) }));
    const tri = [...l].sort((a, b) => b.e - a.e);
    const mot = ecart >= 5 ? 'The owner is thrilled and lets you know it.' : ecart >= -2 ? 'The owner feels the team is where it should be, and is waiting for what’s next.' : ecart >= -8 ? 'The owner is worried and wants to see some movement by the deadline.' : 'The owner is furious. Your seat is getting hot.';
    const Ve = typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js');
    const patient = ecart < -2 && Ve.enReconstruction(S) ? 'The owner knows the team is rebuilding, and wants progress, not miracles.' : '';
    return { an: S.yr, note, rang, vise, fiche: [x.w, x.l, x.o], pts: x.pts, surprises: tri.filter(y => y.e > 0).slice(0, 3), deceptions: tri.filter(y => y.e < 0).slice(-3).reverse(), mot: patient || mot, ...pistes(S) };
  }

  /* ---------- Évolution aux deux mois : qui monte, qui descend selon ce qu'il a produit ---------- */
  const PAS = 60;
  const prevu = (p, cote = Eng.ovr(p)) => Math.max(.05, (cote - 62) * (p.p === 'D' ? .022 : .034));
  // Écart entre la production depuis le dernier bilan et ce que sa cote promet (null : trop peu joué)
  function forme(p, cote) {
    const ref = p.ref || { pj: 0, pts: 0, t: 0, b: 0 }, pj = (p.s?.[0] || 0) - ref.pj;
    if (p.p === 'G') { const tirs = (p.s?.[4] || 0) - ref.t; return tirs < 150 ? null : (1 - ((p.s?.[5] || 0) - ref.b) / tirs - (.903 + (cote - 75) * .001)) * 18; }
    if (pj < 10) return null;
    return (Eng.pts(p.s) - ref.pts) / pj - prevu(p, cote);
  }
  function evoluer(S) {
    const R = Math.random, listes = {};
    // On se compare aux autres de sa position : la moitié fait mieux, la moitié moins bien
    const groupe = p => p.p === 'G' || p.p === 'D' ? p.p : 'F', ecarts = { F: [], D: [], G: [] };
    for (const p of S.P) if (p.t >= 0 && p.a) { const x = forme(p, Eng.ovr(p)); if (x !== null) ecarts[groupe(p)].push(x); }
    const milieu = {}; for (const [k, l] of Object.entries(ecarts)) milieu[k] = l.sort((a, b) => a - b)[l.length >> 1] || 0;
    for (const p of S.P) {
      if (p.t === -3 || !p.a) continue;
      const cote = Eng.ovr(p), brut = p.t >= 0 ? forme(p, cote) : null, x = brut === null ? null : brut - milieu[groupe(p)], jeune = p.pot && cote < p.pot && p.age <= 23;
      // Plus l'écart est grand, plus la cote a de chances de suivre
      const fort = x === null ? 0 : Math.min(.75, Math.max(0, Math.abs(x) - .07) * 3);
      let d = 0;
      if (jeune && cote < 84 && R() < .05 + (x > .1 ? .25 : 0) - (x !== null && x < -.2 ? .08 : 0)) d = 1;
      // Passé 80, chaque point se gagne plus difficilement
      else if (x > 0 && p.age <= 31 && cote < 85 && R() < fort * (p.age <= 27 ? .85 : .5) * (cote < 80 ? 1 : .6)) d = 1;
      else if (x !== null && x > .05 && p.baisse > 0 && R() < .5) d = 1;
      else if (x < 0 && !jeune && R() < fort * (p.age >= 27 ? 1 : .75)) d = -1;
      else if (p.age >= 34 && R() < .04) d = -1;
      p.ref = { pj: p.s?.[0] || 0, pts: p.p === 'G' ? 0 : Eng.pts(p.s), t: p.s?.[4] || 0, b: p.s?.[5] || 0 };
      if (!d) continue;
      for (let essai = 0; essai < 4 && Eng.ovr(p) === cote; essai++) p.a = p.a.map(v => R() < .5 ? Math.max(1, Math.min(20, v + d)) : v);
      const apres = Eng.ovr(p);
      if (apres === cote) continue;
      // Ce qui est pris maintenant ne sera pas donné deux fois à l'été ; une baisse peut se rattraper
      if (d > 0) { p.mi = 1; if (p.baisse) p.baisse--; } else p.baisse = (p.baisse || 0) + 1;
      if (p.t >= 0 && Eng.humain(S, p.t)) (listes[p.t] ||= []).push({ i: p.i, avant: cote, apres });
    }
    for (const t of Eng.humains(S)) Eng.chez(S, t, () => {
      const l = listes[t] || [], monte = l.filter(y => y.apres > y.avant), baisse = l.filter(y => y.apres < y.avant);
      S.evol = { an: S.yr, l };
      if (!l.length) return;
      const noms = y => y.map(z => `${nom(S.P[z.i])} (${z.avant} → ${z.apres})`).join(', ');
      // Une affaire interne : le rapport arrive au courriel, pas dans les journaux
      const Co = typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js');
      Co.developpement(S, `Who’s rising, who’s slipping with the ${S.teams[t].nick}`, [monte.length ? `Up: ${noms(monte)}.` : '', baisse.length ? `Down: ${noms(baisse)}.` : ''].filter(Boolean));
    });
  }
  function deuxMois(S) {
    const n = Math.floor(S.d / PAS), vu = S.evolVu?.an === S.yr ? S.evolVu.n : null;
    // Une partie déjà avancée commence à compter maintenant
    if (vu === null) { S.evolVu = { an: S.yr, n }; if (S.d > PAS + 10) return; if (!n) return; } else if (n <= vu) return;
    S.evolVu = { an: S.yr, n };
    evoluer(S);
  }

  function pause(S) {
    if (S.d < ETOILES || S.etoiles?.an === S.yr) return;
    // Une partie commencée plus tard dans l'hiver ne rejoue pas la pause
    if (S.d > ETOILES + 20) return;
    S.etoiles = etoiles(S);
    const E3 = S.etoiles;
    for (const t of Eng.humains(S)) Eng.chez(S, t, () => {
      S.bilanMi = bilan(S);
      const gagnants = E3.epreuves.map(e => `${e.n}: ${nom(S.P[e.res[0].i])}`).join(' · ');
      Presse.publier(S, { genre: 'All-Stars', titre: `${nom(S.P[E3.mvp])} shines at All-Star Weekend`, corps: [`The ${Eng.DIVISIONS[E3.champion]} Division wins the three-on-three tournament.`, gagnants + '.'] });
      Presse.publier(S, { genre: 'Mi-saison', titre: `Midseason report: your team’s grade is ${S.bilanMi.note}`, corps: [`${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(S.bilanMi.rang)} in the standings, against a goal of ${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(S.bilanMi.vise)}. ${S.bilanMi.mot}`] });
    });
  }

  function jour(S) {
    if (S.ph !== 'season') return;
    mondial(S);
    deuxMois(S);
    pause(S);
  }
  return { prevu, jour, MONDIAL, ETOILES, points, marqueurs, miens, bilan, speciales, clubs };
})();
if (typeof module !== 'undefined') module.exports = Pause;
