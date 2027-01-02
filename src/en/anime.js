/* Fabriqué par outils/anglais.js à partir de src/anime.js : ne pas modifier ici. */
/* Les buts et les grosses chances, vus de haut : la simulation a déjà tranché, ici on raconte comment c'est arrivé.
   scenario(film) bâtit le jeu à partir du tireur, du passeur et de l'endroit du tir ; scene(sc) le fait vivre ; jouer() le dessine.
   Repère : le club qui attaque va vers la droite (x de -100 à 100, y de -42,5 à 42,5, en pieds). On retourne au dessin.
   Rien ne touche au hasard du match : la variété vient de la date du jeu et du numéro des joueurs. */
const Anime = (() => {
  const Corps = typeof Bonshommes !== 'undefined' ? Bonshommes : require('./bonshommes.js'), Ph = typeof Physique !== 'undefined' ? Physique : require('./physique.js'), Gr = typeof Gradins !== 'undefined' ? Gradins : require('./gradins.js'), Gl = typeof Glace !== 'undefined' ? Glace : require('./glace.js');
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, u) => a + (b - a) * u, dst = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function hasard(g) { let r = g % 2147483646 + 1; for (let i = 0; i < 4; i++) r = r * 16807 % 2147483647; return () => (r = r * 16807 % 2147483647) / 2147483647; }

  /* ---------- Le jeu, à partir de ce que le match a décidé ----------
     f = { k, type, x, y, sh, pass, de, tireur, u: [sur la glace], g: [gardiens ou null], but, per, t }
     qui(i) = { l: nom, d: défenseur, h: habiletés physiques, c: condition } */
  function scenario(f, qui) {
    const R = hasard(f.per * 7919 + f.t * 131 + f.sh * 17 + 7), un = l => l[Math.floor(R() * l.length)], j = n => (R() - .5) * 2 * n;
    if (f.type === 'bagarre') return bagarre(f, qui, R, un); if (f.type === 'mise') return mise(f, qui, R, un);
    const dir = f.k ? -1 : 1, pt = [f.x * dir, f.y * dir], dv = f.type === 'deviation' && pt[0] < 68,
      // Une déviation : le match note d'où part le tir ; celui qui y touche est devant le filet
      x0 = dv ? 76 : pt[0], y0_ = dv ? cl(pt[1] * .3, -7, 7) : pt[1], loinF = Math.hypot(89 - x0, y0_), recule = Math.max(1, (f.type === 'deviation' || f.type === 'retour' ? 15 : 19) / (loinF || 1)),
      // Tirer de trop près n'aurait pas de place pour le bâton ni pour le gardien : on garde l'angle et on recule un peu
      X = 89 - (89 - x0) * recule, Y = y0_ * recule, c = Math.abs(Y) < 3 ? (R() < .5 ? 1 : -1) : Math.sign(Y);
    const A = f.u[f.k], B = f.u[1 - f.k], S = f.sh, P = f.pass != null && f.pass !== S && A.includes(f.pass) ? f.pass : null, L = i => qui(i).l;
    const w = {}, e = [], d = [], reste = A.filter(i => i !== S && i !== P), moins = B.length < A.length && f.g[1 - f.k] != null;
    const dit = (t, l) => d.push([t, un(l)]);
    let entree = false, ts, garde = {}, sortie = 0;
    // Chacun son poste : ailier gauche, centre, ailier droit et deux défenseurs. k : son côté de la glace (-1 en haut, 1 en bas), 0 au centre
    const postes = (l, sens) => { const o = {}, arr = l.filter((i, n) => qui(i).d || n > 2), av = l.filter(i => !arr.includes(i)); arr.forEach((i, n) => { o[i] = { r: 'D', k: n ? sens : -sens }; }); const pris = []; for (const i of av) { let k = { LW: -sens, RW: sens }[qui(i).p] || 0; if (pris.includes(k)) k = [0, -sens, sens].find(x => !pris.includes(x)) ?? 0; pris.push(k); o[i] = { r: k ? 'A' : 'C', k }; } return o; };
    const role = postes(A, 1), roleB = postes(B, -1);
    // Les places en zone adverse : la pointe, le long des bandes, devant le filet, le haut de l'enclave, le coin. Il prend la sienne, sinon la plus proche de son métier
    // À cinq : un défenseur longe la bande du côté de la rondelle, l'autre glisse vers le milieu. Un homme en plus : le 1-3-1, chaque ailier sur le flanc opposé pour tirer sur réception
    const un31 = moins && A.length > 4, deja = [], libres = { D: [[38, 24 * c], [37, -14 * c], [36, 0]], F: [[66, 30 * c], [67, -27 * c], [80, -11 * c], [47, -2 * c], [83, -31], [83, 31]] };
    if (un31) { const l = [[37, 0], [61, -27], [61, 27], [62, 0], [81, -8 * c]]; l.splice(l.map((p, n) => [Math.hypot(p[0] - X, p[1] - Y), n]).reduce((a, b) => b[0] < a[0] ? b : a)[1], 1); libres.D = libres.F = l; for (const i of A) if (role[i].r === 'A') role[i].k *= -1; }
    const place = (i, loin) => { const { r, k } = role[i], l = libres[r === 'D' ? 'D' : 'F'], prix = p => { const z = Math.hypot(p[0] - X, p[1] - Y), cote = Math.abs(p[1]) > 15 ? Math.sign(p[1]) : 0; return (un31 && (r === 'D') !== (p[0] < 45) ? 30 : 0) + (r === 'C' ? cote ? 20 : p[0] > 60 ? 0 : 4 : cote === k ? p[0] > 75 ? 12 : 0 : cote ? 34 : 18) + (z < (un31 ? 11 : 18) ? 95 : 0) + (deja.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 16) || Object.values(w).some(l => l.some(q => q[0] < 5 && Math.hypot(p[0] - q[1], p[1] - q[2]) < 13)) ? 45 : 0) + (loin && (z < 20 || z > 64 || p[0] > 79) ? 50 : 0); }; let n = 0; l.forEach((p, m) => { if (prix(p) < prix(l[n])) n = m; }); return l.splice(n, 1)[0] || [46, 0]; };
    const bouge = (i, p, t0 = 0) => { w[i] = [[t0, p[0], p[1]]]; for (let t = t0 + 1.3 + R() * .5; t < 9; t += 1.4 + R() * .7) w[i].push([t, cl(p[0] + j(3), 30, 87), cl(p[1] + j(3), -36, 36)]); };
    const passe = (t, a, b, h) => { e.push([t, 'passe', a, b, h]); return t + h; };
    const tir = (t, i, h) => { ts = t; e.push([t, 'tir', i, f.but ? 'but' : 'arret', h]); };
    const montee = (i, p, t) => { w[i] = [[0, cl(p[0] * .3 - 34, -60, -6) - (p[0] < 46 ? 18 : 0) + j(4), p[1] * .85 + j(3)], [t * .55, (p[0] < 46 ? -10 : 4) + j(4), p[1] * .9], [t, p[0], p[1]], [9, cl(p[0] + 3, 30, 86), p[1] * .9]]; };

    if (f.type === 'echappee') {
      const y0 = un([-1, 1]) * (4 + R() * 14); ts = 3.7 + R() * .3;
      const t1 = P !== null ? .85 : .55;
      w[S] = [[0, -18, y0 + 6 * c], [t1 + .4, 9, y0], [ts - .8, X - 21, y0 * .45], [ts - .3, X - 6, Y + 4 * c], [ts, X, Y], [ts + 1.2, 86, Y - 14 * c]];
      if (P !== null) w[P] = [[0, -52, -y0], [1, -40, -y0 * .8], [ts, 26, -y0], [9, 50, -y0]];
      reste.forEach((i, n) => { w[i] = [[0, -70 - 5 * n, (n - 1) * 23], [ts, 8 - 8 * n, (n - 1) * 23], [9, 42, (n - 1) * 23]]; });
      const vole = f.de != null && B.includes(f.de), a = P ?? S;
      if (vole) { w[f.de] = [[0, -14, y0 * .5], [1.1, -20, y0 * .4], [ts, 34, y0 * .5], [9, 60, 0]]; e.push([0, 'porte', f.de]); passe(P !== null ? .25 : .3, f.de, a, .3); dit(0, [`${L(f.de)} loses the puck in the neutral zone!`, `Bad pass by ${L(f.de)}…`, `${L(f.de)} gets robbed of the puck.`]); }
      else e.push([0, 'porte', a]);
      if (P !== null) { passe(t1, P, S, .4); dit(t1, [`Long pass by ${L(P)}.`, `${L(P)} sends it ahead.`]); }
      dit(t1 + .5, [`${L(S)} is all alone in front of the goalie!`, `${L(S)} is on a breakaway!`, `Nobody ahead of ${L(S)}!`]);
      tir(ts, S, .2); for (const i of B) if (i !== f.de || !vole) garde[i] = 'chasse'; entree = true;
    } else if (f.type === 'surnombre') {
      const a = P ?? reste[0] ?? S; ts = 3.5 + R() * .3;
      w[S] = [[0, -34, 16 * c], [1.5, 6, 20 * c], [ts - .5, X - 8, Y + 7 * c], [ts, X, Y], [ts + 1.5, cl(X + 5, 0, 80), Y + 9 * c]];
      if (a !== S) w[a] = [[0, -32, -14 * c], [1.4, 12, -19 * c], [2.3, 42, -19 * c], [ts, 64, -16 * c], [ts + 1.5, 76, -10 * c]];
      A.filter(i => !w[i]).forEach((i, n) => { w[i] = [[0, -72 - 4 * n, (n - 1) * 23], [ts, 10 + 4 * n, (n - 1) * 23], [9, 44, (n - 1) * 23]]; });
      const vole = f.de != null && B.includes(f.de); if (vole) { w[f.de] = [[0, -22, -10 * c], [1.2, -24, -6 * c], [ts, 30, -4 * c], [9, 60, 0]]; e.push([0, 'porte', f.de]); passe(.25, f.de, a, .3); dit(0, [`Turnover by ${L(f.de)}!`, `${L(f.de)} loses the handle.`]); } else e.push([0, 'porte', a]);
      dit(.9, ['Two on one!', `Odd-man rush, ${L(a)} carries.`, `They come in two on one.`]);
      if (a !== S) { passe(ts - .55, a, S, .35); dit(ts - .55, [`${L(a)} passes to ${L(S)}…`, `Across to ${L(S)}…`]); }
      tir(ts, S, .22); const ds = B.filter(i => i !== f.de).sort((x, y) => qui(y).d - qui(x).d); ds.forEach((i, n) => { garde[i] = n ? 'chasse' : 'entre'; }); garde.duo = [a, S]; entree = true;
    } else if (f.type === 'revirement') {
      const de = f.de != null && B.includes(f.de) ? f.de : null, r = P ?? S; ts = 2.6 + R() * .4;
      if (de !== null) { w[de] = [[0, 86, 24 * c], [.7, 80, 29 * c], [ts, 83, 27 * c], [9, 78, 25 * c]]; sortie = .8; e.push([0, 'porte', de]); dit(0, [`${L(de)} looks for a way out…`, `${L(de)} has the puck behind his net.`]); }
      if (P !== null) { w[P] = [[0, 56, 14 * c], [.9, 62, 22 * c], [ts, 68, 21 * c], [9, 74, 16 * c]]; w[S] = [[0, 50, -12 * c], [ts - .4, X - 9, Y - 3 * c], [ts, X, Y], [9, cl(X + 2, 0, 75), Y + 14 * c]]; }
      else w[S] = [[0, 54, 8 * c], [.95, 63, 20 * c], [ts - .4, X - 5, Y + 7 * c], [ts, X, Y], [9, cl(X + 2, 0, 75), Y + 14 * c]];
      reste.forEach(i => bouge(i, place(i)));
      if (de !== null) { passe(.7, de, r, .35); dit(.75, [`Right onto ${L(r)}’s stick!`, `${((n,m)=>n+" "+(+n===1?m:m+"s"))(L(r),'pick')} it off!`]); } else e.push([0, 'porte', r]);
      if (P !== null) passe(ts - .55, P, S, .35);
      dit(ts - .4, [`${L(S)} shoots right away!`, `${L(S)}, right away!`]); tir(ts, S, .2);
    } else if (f.type === 'retour') {
      const T = f.tireur != null && A.includes(f.tireur) ? f.tireur : S; ts = 2.75 + R() * .3; const t1 = ts - .85, p = qui(T).d ? [44, 12 * c] : [58, 20 * c];
      if (T !== S) { bouge(T, p); w[S] = [[0, 72, -9 * c], [t1, 79, -4 * c], [ts, X, Y], [9, cl(X + 2, 0, 75), Y + 14 * c]]; } else w[S] = [[0, 48, 16 * c], [t1, 62, 13 * c], [ts, X, Y], [9, cl(X + 2, 0, 75), Y + 14 * c]];
      A.filter(i => !w[i]).forEach(i => bouge(i, place(i)));
      const o = A.find(i => i !== T && i !== S); if (o != null) { e.push([0, 'porte', o]); passe(.75, o, T, .45); dit(0, [`${L(o)} keeps the puck in the offensive zone.`, `${L(o)} looks for ${L(T)}.`]); } else e.push([0, 'porte', T]);
      e.push([t1, 'retour', T, S, .3, .42]); dit(t1, [`Shot by ${L(T)}, the goalie gives up a rebound!`, `${L(T)} shoots… there’s a rebound!`]);
      dit(ts - .1, [`${L(S)} jumps on it!`, `${L(S)} is there!`]); tir(ts, S, .18);
    } else {
      // Enclave, cercle, pointe, déviation : une entrée de zone ou une présence déjà installée
      const mont = !moins && f.type !== 'deviation' && f.type !== 'pointe' && R() < .5, dev = f.type === 'deviation';
      const pS = f.type === 'pointe' ? [X - 2, Y * .95] : dev ? [X + 1, Y - 7 * c] : f.type === 'cercle' ? [X - 5, Y + 4 * c] : [X - 13, Y - 10 * c];
      const pP = P !== null ? dev ? dv ? pt : [40, 10 * c] : place(P, true) : null;
      if (pP) { deja.push(pP); for (const l of new Set([libres.D, libres.F])) for (let n = l.length; n--;) if (Math.hypot(l[n][0] - pP[0], l[n][1] - pP[1]) <= 14) l.splice(n, 1); } const po = reste.map(i => [i, place(i)]), c0 = po.filter(x => x[1][0] < 80).map(x => [x[0], (qui(x[0]).d ? 1 : 0) + j(.6)]).sort((a, b) => b[1] - a[1])[0]?.[0];
      if (mont) {
        const a = P ?? S, kS = role[S].k * 24 || Y * .3; entree = true; ts = 4.5 + R() * .5;
        po.forEach(([i, p]) => montee(i, p, 3.4));
        if (P !== null) { const y = pP[1] || 20 * c; w[P] = [[0, -34, y * .8], [1.7, 20, y], [2.7, 46, y], [ts - .7, Math.max(pP[0], 52), y], [9, 74, y * .8]]; w[S] = [[0, -40, kS], [1.9, 12, kS], [ts - .6, X - 12, Y * .9 - 4 * c], [ts, X, Y], [ts + 1.5, cl(X + 6, 0, 86), Y * .8]]; }
        else w[S] = [[0, -34, kS * .8], [1.7, 20, kS], [3, 50, lerp(kS, Y, .6)], [ts, X, Y], [ts + 1.5, cl(X + 7, 0, 86), Y * .8]];
        e.push([0, 'porte', a]); dit(0, [`${L(a)} comes out with speed.`, `${L(a)} carries the puck.`, `${L(a)} attacks the middle.`]);
        dit(1.8, [`${L(a)} enters the zone.`, `Zone entry by ${L(a)}.`, `${L(a)} crosses the blue line.`]);
        if (P !== null) { if (c0 != null && R() < .45) { passe(2.5, P, c0, .4); passe(ts - 1.25, c0, P, .4); } passe(ts - .6, P, S, .45); dit(ts - .7, [`${L(P)} finds ${L(S)}…`, `${L(P)} to ${L(S)}…`, `${L(S)} gets open…`]); }
      } else {
        ts = 3.5 + R() * .6; po.forEach(([i, p]) => bouge(i, p)); if (P !== null) bouge(P, pP);
        w[S] = [[0, pS[0], pS[1]], [ts * .5, lerp(pS[0], X, .4) + j(2), lerp(pS[1], Y, .3) + j(2)], [ts, X, Y], [ts + 1.5, cl(X + 4, 0, 86), Y * .9]];
        const a = c0 ?? P ?? S; e.push([0, 'porte', a]);
        dit(0, moins ? [`${L(a)} sets up the power play.`, `A man up. ${L(a)} controls.`, `${L(a)} runs the power play.`] : [`${L(a)} controls in the offensive zone.`, `They set up. ${L(a)} has the puck.`, `${L(a)} protects the puck.`]);
        if (P !== null) { if (a !== P) { passe(1.1 + R() * .3, a, P, .5); dit(1.2, [`To ${L(P)}.`, `${L(P)} receives it.`, `The puck moves to ${L(P)}.`]); } if (dev) { passe(ts - .42, P, S, .42); dit(ts - .5, [`Shot by ${L(P)}, tipped!`, `${L(P)} shoots, ${L(S)} gets a piece of it!`]); } else { passe(ts - .55, P, S, .45); dit(ts - .55, [`${L(P)} finds ${L(S)}…`, `${L(P)} sees ${L(S)}…`]); } }
        else if (a !== S) { passe(1.1, a, S, .45); dit(1.3, [`${L(S)} looks for a hole.`, `${L(S)} cuts to the net.`]); }
      }
      if (!dev) dit(ts, f.type === 'pointe' ? [`${L(S)} shoots from distance!`, `Point shot by ${L(S)}!`] : [`${L(S)} shoots!`, `Shot by ${L(S)}!`, `${L(S)} lets it go!`]);
      tir(ts, S, f.type === 'pointe' ? .42 : .26);
    }

    // En défense, chacun sa zone : un carré à court d'un homme, sinon deux arrières près du filet, le centre dans l'enclave et un ailier de chaque côté devant les pointes
    const def = B.filter(i => !w[i] && !garde[i]);
    if (moins && def.length <= 4) [...def].sort((a, b) => qui(a).d - qui(b).d).forEach((i, n) => { garde[i] = `b${n}`; });
    else for (const i of def) garde[i] = `z${roleB[i].r}${roleB[i].k}`;
    d.sort((a, b) => a[0] - b[0]);
    // Celui qui couvre le passeur finit parfois sa mise en échec, une fois la rondelle partie
    let echec = null; if (P !== null && f.type !== 'deviation') { const v = e.filter(x => x[1] === 'passe' && x[2] === P).at(-1), ou = v && chemin(w[P], v[0]), sur = v && B.filter(i => garde[i]?.[0] === 'z').map(i => [i, dst(zone(garde[i], ou), ou)]).sort((a, b) => a[1] - b[1]).filter(x => x[1] < 24)[0]?.[0]; if (v && sur != null && ((f.t * 7 + f.sh * 13 + P) % 100) < 30 + ((qui(sur).h?.ech ?? 65) - 65)) echec = { de: sur, sur: P, t: v[0] + .05 }; }
    const libre = !f.but && f.g[1 - f.k] != null && f.libre != null ? f.libre === f.k ? 0 : 1 : null;
    // Le geste de chaque tir : frappe de la pointe, sur réception, du poignet après l'avoir ramenée, feinte en échappée, ou simple coup de palette
    const tirs = []; for (const x of e) {
      if (x[1] === 'tir') { const q = e.filter(y => y[1] === 'passe' && y[3] === S).at(-1), vite = q && q[0] + q[4] > ts - .4; tirs.push({ i: S, t: ts, genre: f.type === 'deviation' || f.type === 'retour' ? 'tape' : f.type === 'echappee' ? 'feinte' : f.type === 'pointe' ? 'frappe' : vite ? 'reception' : 'poignet' }); }
      else if (x[1] === 'retour') tirs.push({ i: x[2], t: x[0], genre: qui(x[2]).d ? 'frappe' : 'poignet' });
      else if (x[1] === 'passe' && f.type === 'deviation' && x[3] === S) tirs.push({ i: x[2], t: x[0], genre: 'frappe' });
    }
    /* L'arrêt du gardien. Il étire toujours le côté que le tireur vise, l'intérieur du filet : face au jeu, sa mitaine est d'un bord, son bloqueur de l'autre.
       Gelée, la rondelle finit dans la mitaine ou sous son gant ; libre, elle rebondit sur les jambières, le bloqueur ou la jambière étirée. En échappée, il harponne parfois ; en dernier recours, il empile ses jambières. */
    const arrets = []; if (f.g[1 - f.k] != null) for (const x of e) { if (x[1] !== 'tir' && x[1] !== 'retour') continue; const n = (f.t * 7 + f.sh * 13 + f.per * 3) % 10, G = L(f.g[1 - f.k]), t = x[0] + x[4], cm = Y > -5;
      const genre = x[1] === 'retour' ? 'papillon' : f.but ? n < 4 ? 'papillon' : cm ? 'mitaine' : 'bloqueur' : libre === null ? cm && n < 7 ? 'mitaine' : 'couvre' : f.type === 'echappee' && n < 5 ? 'harpon' : f.type === 'retour' && n < 6 || f.type === 'surnombre' && n > 6 ? 'empile' : n < 4 ? 'papillon' : !cm || Y < 5 && n < 8 ? 'bloqueur' : 'jambiere'; arrets.push({ t, glisse: tirs.some(q => q.t === x[0] && q.genre === 'reception'), genre, cote: cm ? 1 : -1, rate: !!f.but && x[1] === 'tir', fin: x[1] === 'retour' ? t + .5 : !f.but && libre !== null ? t + .95 : 99 });
      if (x[1] === 'tir' && !f.but) d.push([t + .06, genre === 'mitaine' ? `${G} snags it with the glove!` : genre === 'couvre' ? `${G} smothers it with his glove.` : genre === 'papillon' ? `${G} shuts the door with the butterfly!` : genre === 'bloqueur' ? `${G} turns it aside with the blocker!` : genre === 'harpon' ? `${G} pokes it away with his stick!` : genre === 'empile' ? `${G} dives and stacks the pads!` : `${G} kicks out the pad!`]); }
    return { qui, per: f.per, arrets, place: { x: X, y: Y }, haut: -c, sortie, roleB, tirs, echec, libre, dir, w, e: e.sort((a, b) => a[0] - b[0]), d, ts, entree, garde, A, B, gA: f.g[f.k], gB: f.g[1 - f.k], S, but: f.but, duree: ts + (f.but ? 2.8 : libre !== null ? 2.2 : 2.9) };
  }
  const fin = l => l.reduce((m, p) => p[0] <= 5 ? p[1] : m, l[0][1]);

  // Une bagarre ou une mêlée : les couples se battent, les autres regardent, les juges de lignes séparent tout le monde
  // La mise au jeu : deux centres face à face, les ailiers au bord du cercle, les défenseurs derrière. Le match a déjà dit qui la gagne (f.k) et qui la prend (f.c)
  const TOMBE = 1.9;
  function mise(f, qui, R, un) {
    const dir = f.k ? -1 : 1, X = (f.x || 0) * dir, c = f.y ? Math.sign(f.y * dir) : R() < .5 ? 1 : -1, Y = f.y ? 22 * c : 0, w = {}, A = f.u[f.k], B = f.u[1 - f.k], ca = f.c[f.k], cb = f.c[1 - f.k], L = i => qui(i).l;
    let recoit = null;
    for (const [l, s, cc] of [[A, 1, ca], [B, -1, cb]]) { // s : le sens de l'attaque
      // Dans sa zone, un défenseur derrière son centre et l'autre devant le filet ; à court d'un homme, celui-là prend la place de l'ailier qui manque
      const sien = X * s < -30, fond = 18, peu = sien && l.filter(i => i !== cc && !qui(i).d).length < 2, pl = { A: [[7, X ? 16 : 20], [7, X ? -16 : -20]], D: sien ? [[15, -4], peu ? [7, -16 * -1] : [2, 26]] : [[fond, 11], [fond, -11]] }, met = (i, p, q, v) => { w[i] = [[0, p[0] - s * (7 + R() * 5), cl(p[1] + (R() - .5) * 9, -37, 37)], [1.05, p[0], p[1]], [TOMBE + .12, p[0], p[1]], [3.2, q[0], q[1]], [9, v[0], v[1]]]; };
      met(cc, [X - s * 6.4, Y], s > 0 ? [X + 9, Y - 7 * c] : [X + 2, Y + 9 * c], s > 0 ? [X + 40, Y * .4] : [X - 20, Y]);
      for (const i of l.filter(i => i !== cc).sort((a, b) => qui(a).d - qui(b).d)) {
        const g = qui(i).d ? 'D' : 'A', o = pl[g].shift() || pl[g === 'D' ? 'A' : 'D'].shift() || [fond + 16, 0], x = cl(X - s * o[0], -84, 84), y = cl(Y + o[1] * (g === 'D' ? -c : c), -38, 38), der = o[0] > 8;
        if (s > 0 && der && recoit === null) { recoit = i; met(i, [x, y], [x - 5, cl(y - 9 * c, -34, 34)], [x + 50, cl(y - 14 * c, -34, 34)]); }
        else met(i, [x, y], der ? [x - s * 2, y] : s > 0 ? [cl(x + 17, -84, 84), y] : [x - 14, y * .8], der ? [x + 20, y] : s > 0 ? [cl(x + 60, -84, 84), y] : [x - 30, y * .6]);
      }
    }
    recoit ??= A.find(i => i !== ca) ?? ca;
    const d = [[0, `${L(ca)} over ${L(cb)}.`], [TOMBE + .25, un([`${((n,m)=>n+" "+(+n===1?m:m+"s"))(L(ca),'win')} it!`, `${L(ca)} beats ${L(cb)} on the draw.`, `${((n,m)=>n+" "+(+n===1?m:m+"s"))(L(ca),'win')} it back to ${L(recoit)}.`])]];
    return { qui, per: f.per, dir, w, e: [[0, 'mise', ca], [TOMBE + .24, 'passe', ca, recoit, .42]], d, ts: 99, garde: {}, A, B, gA: f.g[f.k], gB: f.g[1 - f.k], mise: { x: X, y: Y, c }, tirs: [], haut: -c, duree: 4.1 };
  }
  function bagarre(f, qui, R, un) {
    const dir = 1, w = {}, garde = {}, A = f.u[0], B = f.u[1], x = f.zone ? 72 * (f.zone === 1 ? -1 : 1) : -20 + R() * 40, y = -12 + R() * 24, d = [], duels = f.duels.map((q, n) => ({ a: q[0], b: q[1], x: x + (n ? 24 * (x > 0 ? -1 : 1) : 0), y: n ? -y - 10 : y }));
    const mele = (f.mele || []).filter(i => !duels.some(q => q.a === i || q.b === i)), tous = [...A, ...B], voit = tous.filter(i => !mele.includes(i) && !duels.some(q => q.a === i || q.b === i));
    tous.forEach((i, n) => { const z = duels.find(q => q.a === i || q.b === i), u = (voit.indexOf(i) + .5) / (voit.length || 1) * 2, a = u < 1 ? .6 + u * 1.94 : 3.74 + (u - 1) * 1.94; // Deux passages restent libres pour les juges de lignes
      if (z) garde[i] = 'duel'; else if (mele.includes(i)) garde[i] = 'mele'; else w[i] = [[0, cl(x + Math.cos(a) * 42, -90, 90), Math.sin(a) * 32], [2, cl(x + Math.cos(a) * 25, -90, 90), cl(y + Math.sin(a) * 21, -37, 37)], [9, cl(x + Math.cos(a) * 24, -90, 90), cl(y + Math.sin(a) * 20, -37, 37)]]; });
    const L = i => qui(i).l;
    if (mele.length) d.push([0, un(['Pushing and shoving in front of the net!', 'A scrum around the goalie!', 'Nobody wants to let go in front of the net.'])]); else if (duels[0]) d.push([0, un(['The gloves are off!', `${L(duels[0].a)} and ${L(duels[0].b)} had been looking for each other for a while.`, 'They drop the gloves!'])]);
    if (duels[0]) d.push([1.6, `${L(duels[0].a)} over ${L(duels[0].b)}.`]);
    if (duels[1]) d.push([2.6, `A second fight: ${L(duels[1].a)} against ${L(duels[1].b)}!`]);
    d.push([3.6, 'The linesmen step in.']);
    return { qui, per: f.per, dir, w, e: [], d, ts: 99, garde, A, B, gA: f.g[0], gB: f.g[1], duels, mele, centre: { x: mele.length ? (x > 0 ? 80 : -80) : x, y: mele.length ? 5 : y }, combat: true, duree: 5.2 };
  }

  /* ---------- Le mouvement ---------- */
  function chemin(w, t) {
    let i = 0; while (i < w.length - 1 && w[i + 1][0] <= t) i++;
    if (i >= w.length - 1) return { x: w.at(-1)[1], y: w.at(-1)[2] };
    const a = w[i], b = w[i + 1], p = w[i - 1], n = w[i + 2], h = b[0] - a[0], u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u;
    const f = k => { const m1 = p ? (b[k] - p[k]) / (b[0] - p[0]) * h : b[k] - a[k], m2 = n ? (n[k] - a[k]) / (n[0] - a[0]) * h : b[k] - a[k]; return (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * b[k] + (u3 - u2) * m2; };
    return { x: f(1), y: f(2) };
  }
  // La place de chacun en défense, selon où est la rondelle : la formation glisse d'un bloc, personne ne quitte son côté
  function zone(r, puck) {
    const u = cl((puck.x - 26) / 30, 0, 1), v = u * u * (3 - 2 * u), k = +r.slice(2), f = cl(.5 + puck.y * k / 26, 0, 1), bas = cl((puck.x - 56) / 14, 0, 1);
    let a, b;
    if (r[1] === 'D') { a = { x: Math.min(78, puck.x + 32), y: k * 13 }; b = { x: lerp(77, 72, f), y: k * lerp(12, 18, f) }; const g = f * bas * .6, q = { x: lerp(puck.x, 89, .45), y: puck.y * .6 }; b.x = lerp(b.x, q.x, g); b.y = lerp(b.y, q.y, g); }
    else if (r[1] === 'A') { a = { x: puck.x + 7, y: k * 27 }; b = { x: lerp(60, 51, f), y: k * lerp(14, 25, f) }; }
    else { a = { x: puck.x + 17, y: puck.y * .3 }; const coin = bas * cl((Math.abs(puck.y) - 12) / 12, 0, 1); b = { x: lerp(65 - 8 * bas * cl(1.6 - Math.abs(puck.y) / 14, 0, 1), 68, coin), y: puck.y * lerp(.25, .32, coin) }; }
    return { x: lerp(a.x, b.x, v), y: lerp(a.y, b.y, v) };
  }
  /* Les officiels, selon le système à trois. L'arbitre en chef (j2) suit l'entrée de zone à distance, plonge vers le coin, puis navigue dans son cône :
     le long de la bande quand la rondelle est de son côté, près du poteau quand elle est de l'autre, jamais derrière le filet.
     Le juge de lignes avant (j0) s'arrête sur la ligne bleue, puis se colle à la bande une fois la rondelle entrée ; l'arrière (j1) suit, puis couvre la bleue opposée. */
  function officiel(z, p) {
    const { sc, puck, T, but } = z, n = +p.id[1], h = sc.haut;
    if (sc.mise) { const { x, y, c } = sc.mise, b = x > 30 ? 26 : x < -30 ? -26 : 25; return n === 0 ? T < TOMBE + .1 ? { x, y: y - c * 9.8, v: 20 } : { x: x - 2, y: y - c * 13, v: 12 } : n === 1 ? { x: b, y: -c * 38, v: 16 } : { x: x ? Math.sign(x) * 84 : -17, y: x ? -c * 23 : c * 37, v: 16 }; } if (z.stop == null && (but || z.arret && sc.libre === null)) z.stop = T;
    if (z.stop != null && T > z.stop + .3) {
      if (n === 2) return { x: p.x, y: p.y, v: 5 };
      if (but) return n ? { x: 14, y: h * 14, v: 24 } : { x: 79, y: (but.y < 0 ? 1 : -1) * 11, v: 28 };
      return { x: n ? 66 : 76, y: (n ? h : -h) * 17, v: 31 };
    }
    if (n === 2) {
      const u = cl((puck.x - 24) / 22, 0, 1), f = cl(.5 - puck.y * h / 22, 0, 1), a = { x: puck.x - 14, y: h * 32 }, b = { x: lerp(cl(puck.x - 13, 58, 82), 85, f), y: h * lerp(37, 20, f) };
      return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), v: 31 };
    }
    return n ? { x: puck.x > 26 ? -21 : cl(puck.x - 18, -60, 2), y: h * 38.5, v: 25 } : { x: 26, y: -h * (z.entre ? 39 : 34), v: 20 };
  }
  const CORPS = 9.5, BUT = 6.3; // BUT : la demi-largeur du filet, à l'échelle des joueurs
  function scene(sc) {
    const P = {}, z = { T: 0, P, sc, but: null, fin: false, trace: [], entre: !sc.entree, dit: '' };
    const poser = (i, q, r) => { const o = P[i] = { id: i, q, r, x: 0, y: 0, vx: 0, vy: 0, a: q ? Math.PI : 0, eq: 1, ph: q === 2 ? Ph.profil() : Ph.profil({ ...sc.qui(i), g: r === 'g', per: sc.per, id: i }) }; if (Array.isArray(r)) { const a = chemin(r, 0), b = chemin(r, .1); Object.assign(o, a, { vx: (b.x - a.x) * 10, vy: (b.y - a.y) * 10 }); } return o; };
    for (const [q, l] of [[0, sc.A], [1, sc.B]]) for (const i of l) poser(i, q, sc.w[i] || sc.garde[i]);
    if (sc.gA != null) Object.assign(poser(sc.gA, 0, 'g'), { x: -85 }); if (sc.gB != null) Object.assign(poser(sc.gB, 1, 'g'), { x: 85 });
    if (sc.combat) { sc.duels.forEach(q => { Object.assign(P[q.a], { x: q.x - 22, y: q.y + 6 }); Object.assign(P[q.b], { x: q.x + 22, y: q.y - 6 }); }); sc.mele.forEach((i, n) => Object.assign(P[i], { x: sc.centre.x - Math.sign(sc.centre.x) * (6 + 5 * n), y: sc.centre.y + (n % 2 ? 9 : -7) })); for (const n of [0, 1]) Object.assign(poser(`j${n}`, 2, 'juge'), { x: cl(sc.centre.x + (n ? 40 : -40), -84, 84), y: n ? 28 : -28 }); Object.assign(poser('j2', 2, 'juge'), { x: sc.centre.x - (sc.centre.x > 0 ? 38 : -38), y: sc.centre.y > 0 ? -12 : 12 }); }
    else for (const n of [0, 1, 2]) poser(`j${n}`, 2, 'juge');
    const c0 = sc.e[0] ? P[sc.e[0][2]] : { x: sc.centre.x, y: sc.centre.y - 8, a: 0 }; z.puck = { x: c0.x + 4, y: c0.y, vx: c0.vx || 0, vy: c0.vy || 0 };
    // Chaque défenseur part déjà entre son joueur et le filet
    for (const o of Object.values(P)) if (typeof o.r === 'string' && !'g juge duel mele'.includes(o.r)) { const c = cible(z, o); o.x = c.x; o.y = c.y; if (o.r[0] === 'm') { const m = P[o.r.slice(1)]; o.vx = m.vx * .8; o.vy = m.vy * .8; } }
    if (!sc.combat) for (const n of [0, 1, 2]) { const c = officiel(z, P[`j${n}`]); P[`j${n}`].x = c.x; P[`j${n}`].y = c.y; }
    // Personne ne part l'un sur l'autre
    if (!sc.combat) { const l = Object.values(P); for (let n = 0; n < 60; n++) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j], d = dst(a, b) || .1, m = CORPS + .2; if (d >= m) continue; const poids = p => p.r === 'g' ? 0 : p.r === 'juge' ? 3 : p.id === sc.e[0]?.[2] ? .15 : p.id === sc.S ? .3 : 1, pa = poids(a), pb = poids(b), t = pa + pb || 1, x = (a.x - b.x) / d || 0, y = (a.y - b.y) / d || (i % 2 ? 1 : -1), k = (m - d) * .6; a.x += x * k * pa / t; a.y = cl(a.y + y * k * pa / t, -38, 38); b.x -= x * k * pb / t; b.y = cl(b.y - y * k * pb / t, -38, 38); } }
    return z;
  }
  const l4 = sc => Object.values(sc.garde).includes('b3');
  function cible(z, p) {
    const { sc, P, puck, T, but } = z, f = { x: p.q ? 89 : -89, y: 0 }, s = Math.sign(f.x);
    if (sc.combat) {
      if (p.id === 'j2') return { x: p.x, y: p.y, v: 5 };
      if (p.r === 'juge') { const n = +p.id[1], q = sc.duels[n % (sc.duels.length || 1)] || sc.centre; return T < .7 ? { x: p.x, y: p.y, v: 5 } : T < 3.4 ? { x: q.x + (n ? 11 : -11), y: q.y + 9, v: 24 } : { x: q.x + (n && sc.duels.length < 2 ? 3 : 0), y: q.y + (n ? 2 : -2), v: 14 }; }
      if (p.r === 'duel') { const q = sc.duels.find(q => q.a === p.id || q.b === p.id), g = q.a === p.id ? -1 : 1; if (T > 3.7) return { x: q.x + g * 13, y: q.y + g * 4, v: 9 }; const a = T * 1.5, r = T < 1 ? 5.5 : 4 + Math.sin(T * 13 + g) * .9; return { x: q.x + g * Math.cos(a) * r, y: q.y + g * Math.sin(a) * r, v: 32 }; }
      if (p.r === 'mele') { const n = sc.mele.indexOf(p.id), a = n * 2.4 + T * .5; return { x: sc.centre.x - s * 0 + Math.cos(a) * (T > 3.7 ? 13 : 6) + Math.sin(T * 9 + n) * 1.2, y: sc.centre.y + Math.sin(a) * (T > 3.7 ? 12 : 6) + Math.cos(T * 8 + n) * 1.2, v: 16 }; }
    }
    if (p.r === 'juge') return officiel(z, p);
    if (z.stop != null && !but && p.r !== 'g') return { x: p.x + p.vx * .3, y: p.y + p.vy * .3, v: 7 }; // Le sifflet : tout le monde se laisse glisser
    if (but) {
      if (!p.q && p.r !== 'g') { const m = P[sc.S], d = T - but.t; if (p === m) return { x: cl(but.x + 6, -88, 84), y: but.y < 0 ? -27 : 27, v: 18 }; const n = sc.A.indexOf(p.id); return d < .25 ? { x: p.x, y: p.y, v: 8 } : { x: m.x + Math.cos(n * 1.35 + .4) * 10.4, y: cl(m.y + Math.sin(n * 1.35 + .4) * 10.4, -37, 37), v: 23 }; }
      return p.r === 'g' ? { x: p.x, y: p.y, v: 0 } : { x: p.x + p.vx * .4, y: p.y + p.vy * .4, v: 7 };
    }
    if (z.arret && p.id === sc.S) { const G = P[sc.gB]; if (G) { const d = dst(p, G) || 1; return { x: G.x + (p.x - G.x) / d * 20, y: G.y + (p.y - G.y) / d * 20, v: 14 }; } }
    if (sc.echec && p.id === sc.echec.de && T > sc.echec.t - .5 && T < sc.echec.t + .8 && !z.frappe) { const m = P[sc.echec.sur], t = Math.min(.35, dst(p, m) / 40); return { x: m.x + m.vx * t, y: m.y + m.vy * t, v: 34, fonce: 1 }; }
    if (z.libre && !z.but) { const l = Object.values(P).filter(q => q.q === p.q && q.r !== 'g' && !q.chute).sort((a, b) => dst(a, puck) - dst(b, puck)); if (l[0] === p) { const u = p.q === sc.libre ? 1 : .8; return { x: puck.x + puck.vx * .3, y: puck.y + puck.vy * .3, v: 29 * u }; } }
    if (Array.isArray(p.r)) { const c = chemin(p.r, T + .22), c2 = chemin(p.r, T + .42); c.sx = (c2.x - c.x) * 5 * (z.ry ?? 1); c.sy = (c2.y - c.y) * 5 * (z.ry ?? 1);
      // Le tireur ajuste sa vitesse pour arriver à sa place au moment du tir
      if (p.id === sc.S && T < sc.ts && sc.ts - T < 1.5) { const t = Math.max(.12, sc.ts - T), b = chemin(p.r, sc.ts); return { x: p.x, y: p.y, sx: (b.x - p.x) / t, sy: (b.y - p.y) / t, v: 35 }; } if (!p.q && !z.entre && p.id !== z.porteur) c.x = Math.min(c.x, 20); return { ...c, v: 35 }; }
    if (p.r === 'g' && z.arret && !z.libre) return { x: p.x, y: p.y, v: 0 };
    if (p.r === 'g') { const a = Math.atan2(puck.y, Math.max(4, Math.abs(f.x - puck.x))); // Sur un but, il mord du mauvais côté : la rondelle passe à côté de lui, jamais à travers
      if (sc.but && p.q && T > sc.ts - .5) { const c = -Math.sign(vise(z, puck).y || 1); return { x: f.x - s * 4.6, y: c * 3, v: 15 }; }
      // La profondeur : il sort défier le tireur de loin, d'autant plus s'il bouge bien, et recule quand la rondelle traverse ou que le jeu arrive à lui. Dans le coin, il se colle au poteau
      const loin = Math.abs(f.x - puck.x), prof = 4.6 + cl((loin - 14) / 30, 0, 1) * cl(((p.agile ??= sc.qui(p.id).h?.lat ?? 65) - 50) / 30, .1, 1) * 2 - cl(Math.abs(puck.vy || 0) / 60, 0, 1) * .8;
      return { x: f.x - s * Math.cos(a) * prof, y: cl(Math.sin(a) * 5.6, -4.2, 4.2), v: sc.but ? (T > sc.ts - .7 ? 3.2 : 8) : 12 }; }
    if (p.r[0] === 'z' && T < sc.sortie) { // La sortie de zone : l'ailier du bon côté à la bande, l'autre monte au centre, le centre bas dans l'enclave, l'autre défenseur devant le filet
      const k = +p.r.slice(2), b = -sc.haut, q = p.r[1] === 'D' ? [79, -9 * b] : p.r[1] === 'C' ? [68, 4 * b] : k === b ? [67, 32 * b] : [42, -6 * b]; return { x: q[0], y: q[1], v: 27 }; }
    if (p.r[0] === 'z') return { ...zone(p.r, puck), v: 29 };
    if (p.r[0] === 'b') { // À court d'un homme : un losange quand la rondelle est à la pointe, une boîte quand elle descend sur un côté
      const n = +p.r[1], c = n % 2 ? 1 : -1, trois = !l4(sc), f = cl(.5 + puck.y * c / 24, 0, 1), px = Math.abs(puck.x), los = trois ? 0 : cl((60 - px) / 10, 0, 1) * cl((20 - Math.abs(puck.y)) / 8, 0, 1);
      const bo = n < 2 ? [lerp(61, 54, f), c * lerp(11, 18, f)] : trois ? [75, puck.y * .25] : [lerp(78, 73, f), c * lerp(10, 16, f)], lo = [[51, puck.y * .6], [63, 18], [65, -18], [78, 0]][n] || bo;
      return { x: s * lerp(bo[0], lo[0], los), y: lerp(bo[1], lo[1], los), v: 24 }; }
    if (p.r === 'entre') { const [a, b] = sc.garde.duo.map(i => P[i]); return { x: Math.min(84, Math.max(a.x, b.x) + (T > sc.ts - 1 ? 5 : 11)), y: lerp(a.y, b.y, .4), v: 26 }; }
    if (p.r === 'chasse') { const m = P[sc.S]; const o = sc.roleB[p.id], [b, y] = o.r === 'D' ? [13, o.k * 11] : o.r === 'A' ? [19, o.k * 29] : [31, 0]; return { x: m.x - b, y: cl(y + m.y * (o.r === 'D' ? .6 : .25), -37, 37), v: 28 }; }
    const m = P[p.r.slice(1)], a = dst(m, f), u = cl(14 / a, 0, .62) * (m.id === sc.S ? .8 : 1); return { x: lerp(m.x + m.vx * .1, f.x, u), y: lerp(m.y + m.vy * .1, f.y, u), v: m.id === sc.S && T > sc.ts - .9 ? 19 : 29 };
  }
  // Le chemin de la rondelle, un peu d'avance : la passe ou le tir en cours, ou le prochain. Les autres s'en écartent avant qu'elle parte
  const AVANCE = .8;
  function voie(z) {
    const { sc, P, T, puck } = z; if (sc.combat || z.but || sc.mise && T < TOMBE + .24) return null;
    const e = sc.e.find(x => x[1] !== 'porte' && x[0] + (x[4] || 0) + (x[5] || 0) > T && x[0] - T < AVANCE); if (!e) return null;
    const vers = (i, t) => { const p = P[i], d = Math.max(0, t - T), c = Array.isArray(p.r) ? chemin(p.r, t) : { x: p.x + p.vx * d, y: p.y + p.vy * d }, a = Math.atan2(puck.y - c.y, puck.x - c.x); return { x: c.x + (d > .05 ? Math.cos(a) * 3 : Math.cos(p.a) * 5), y: c.y + (d > .05 ? Math.sin(a) * 3 : Math.sin(p.a) * 5) }; };
    const la = T >= e[0], G = P[sc.gB], a = la ? { ...puck } : vers(e[2], e[0]), fin = e[0] + e[4];
    if (e[1] === 'passe') return { a, b: vers(e[3], fin), sauf: [e[2], e[3]], dans: e[0] - T };
    if (e[1] === 'retour') return T < fin ? { a, b: G ? { x: G.x - 3, y: G.y } : { x: 84, y: 0 }, sauf: [e[2], sc.gB], dans: e[0] - T } : { a: { ...puck }, b: vers(e[3], fin + e[5]), sauf: [e[3], sc.gB], dans: 0 };
    return { a, b: e[3] === 'but' ? vise(z, a) : G ? { x: G.x - 2.5, y: G.y } : { x: 86, y: 5 }, sauf: e[3] === 'but' ? [e[2]] : [e[2], sc.gB], dans: e[0] - T, but: e[3] === 'but' };
  }
  // Un but entre du côté que le gardien laisse ouvert : jamais à travers lui
  const vise = (z, a) => z.vise ||= { x: 92, y: z.P[z.sc.gB] ? 4.5 * (Math.abs(a.y) < 2.5 ? z.P[z.sc.gB].y > 0 ? -1 : 1 : Math.sign(a.y)) : 0 };
  const surSegment = (p, a, b) => { const x = b.x - a.x, y = b.y - a.y, u = cl(((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y || 1), 0, 1); return { u, x: a.x + x * u, y: a.y + y * u }; };
  // Le jeu attend ceux qui le font : si le porteur ou le tireur a pris du retard, la suite arrive un peu plus tard au lieu de le tirer vers sa place
  function rythme(z, dt) {
    const { sc, P, T } = z; if (sc.combat || sc.mise || z.but || T >= sc.ts) return 1; const vol = sc.e.some(e => e[1] !== 'porte' && T >= e[0] && T < e[0] + (e[4] || 0) + (e[5] || 0)); let lag = 0;
    if (!vol) for (const i of new Set([sc.S, z.porteur, sc.e.find(e => e[0] > T)?.[3]])) { const p = P[i]; if (!p || !Array.isArray(p.r)) continue; const c = chemin(p.r, T), q = chemin(p.r, T + .1), x = q.x - c.x, y = q.y - c.y, L = Math.hypot(x, y) || 1; lag = Math.max(lag, ((c.x - p.x) * x + (c.y - p.y) * y) / L, i === sc.S && sc.ts - T < .5 ? dst(c, p) - 2 : 0); }
    return z.ry = (z.ry ?? 1) + ((vol ? 1 : z.reel > 8.5 ? 1 : cl(1 - (lag - 2.5) / 9, sc.tirs?.some(q => q.t > T && q.t - T < .36) ? .8 : .25, 1)) - (z.ry ?? 1)) * Math.min(1, dt * 12);
  }
  function pas(z, dt) {
    const { sc, P, puck } = z, l = Object.values(P); z.reel = (z.reel || 0) + dt; const ry = rythme(z, dt); z.T += dt * ry; const T = z.T, V = z.voie = voie(z);
    for (const p of l) {
      const c = cible(z, p), gd = p.r === 'g'; p.tient = sc.combat ? p.r === 'juge' : !z.but && (p.id === sc.S || sc.e.some(e => e[3] === p.id && e[0] + (e[4] || 0) + (e[5] || 0) + .1 > T || e[2] === p.id && (e[1] === 'porte' ? (sc.e.find(q => q[0] > e[0]) || [99])[0] : e[0]) > T - .02)); let x = c.sx != null ? c.sx + (c.x === p.x ? 0 : c.x - p.x - c.sx * .22) * 4 : (c.x - p.x) * 5, y = c.sy != null ? c.sy + (c.y === p.y ? 0 : c.y - p.y - c.sy * .22) * 4 : (c.y - p.y) * 5, mx = c.v, v = Math.hypot(x, y); if (v > mx) { x *= mx / v; y *= mx / v; }
      // Il libère le chemin de la rondelle
      if (V && !V.sauf.includes(p.id)) { const q = surSegment(p, V.a, V.b), d = dst(p, q), m = gd ? 5.2 : V.but !== undefined ? 8.5 : 6.4; if (d < m && (gd || q.u < 1)) { let nx = (p.x - q.x) / (d || 1), ny = (p.y - q.y) / (d || 1); if (d < .4) { const L = dst(V.a, V.b) || 1; nx = -(V.b.y - V.a.y) / L; ny = (V.b.x - V.a.x) / L; } if (gd) { nx = 0; ny = V.b.y > 0 ? -1 : 1; } const k = (m - d) * 9; x += nx * k; y += ny * k; mx = Math.max(mx, gd ? 15 : 24); } }
      // Il contourne celui qu'il va toucher au lieu de lui passer dessus
      if (!gd && p.r !== 'duel') for (const q of l) {
        if (q === p || c.fonce && q.id === sc.echec.sur) continue; const rx = q.x - p.x, ry = q.y - p.y, D = Math.hypot(rx, ry); if (D > 24) continue; const wx = p.vx - q.vx, wy = p.vy - q.vy, w2 = wx * wx + wy * wy, t = w2 > 1 ? cl((rx * wx + ry * wy) / w2, 0, .5) : 0, ex = rx - wx * t, ey = ry - wy * t, E = Math.hypot(ex, ey), m = CORPS + .9 + (!p.tient && !c.fonce && q.r !== 'g' && !z.libre ? q.q === p.q ? 6 : 3 : 0); if (E >= m) continue;
        let nx = -ex / (E || 1), ny = -ey / (E || 1); if (E < 1.5) { nx = -ry / (D || 1); ny = rx / (D || 1); } // Par le côté plutôt qu'en freinant ; celui qui a un rôle dans le jeu garde sa ligne, les autres lui cèdent la place
        const k = (m - E) * 3.4 * (q.r === 'g' ? 1.6 : 1) * (p.tient ? q.tient ? .5 : .15 : q.tient ? 1.5 : 1) * (p.id === sc.S && T > sc.ts - 1.1 ? .5 : 1), wl = Math.hypot(x, y) || 1, ux = x / wl, uy = y / wl, av = (nx * ux + ny * uy) * k, co = (-nx * uy + ny * ux) * k, a2 = av < 0 ? av * .3 : av; x += ux * a2 - uy * co; y += uy * a2 + ux * co;
      }
      v = Math.hypot(x, y); if (v > mx) { x *= mx / v; y *= mx / v; }
      if (p.r === 'duel') { const ac = 190 * dt; let dx = x - p.vx, dy = y - p.vy; const a = Math.hypot(dx, dy); if (a > ac) { dx *= ac / a; dy *= ac / a; } p.vx += dx; p.vy += dy; } else Ph.patiner(p, x, y, dt);
    }
    // Deux corps ne se traversent pas : ils se touchent, glissent l'un contre l'autre et perdent l'élan qui les rapprochait
    for (let n = 0; n < 3; n++) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
      const a = l[i], b = l[j], d = dst(a, b) || .1, m = a.r === 'duel' && b.r === 'duel' ? 7.6 : sc.combat ? 8.6 : sc.echec && !z.frappeT && T > sc.echec.t && (a.id === sc.echec.de && b.id === sc.echec.sur || b.id === sc.echec.de && a.id === sc.echec.sur) ? 7.8 : CORPS; if (d >= m) continue;
      const k = Math.min((m - d) * .5, 6 * dt), x = (a.x - b.x) / d, y = (a.y - b.y) / d, ga = a.r === 'g' ? 0 : b.r === 'g' ? 2 : a.id === sc.S ? .4 : b.id === sc.S ? 1.6 : 1, gb = 2 - ga; a.x += x * k * ga; a.y += y * k * ga; b.x -= x * k * gb; b.y -= y * k * gb;
      if (a.r === 'duel' || b.r === 'duel') continue;
      const mise = m === 7.8 ? a.id === sc.echec.de ? a : b : false; Ph.contact(a, b, x, y, mise, Math.cos(a.a) * x + Math.sin(a.a) * y < .3 && Math.cos(b.a) * x + Math.sin(b.a) * y > -.3); if (mise) { z.frappe = true; z.frappeT = T; }
    }
    // Ni la rondelle portée, ni le filet
    for (const p of l) { if (sc.combat || p.r === 'g') continue; for (const [q, m] of [[z.porteur === p.id || z.but || V && V.dans <= 0 || sc.mise && T < TOMBE + .5 ? null : puck, 6], [{ x: 92, y: 0 }, 10], [{ x: -92, y: 0 }, 10]]) { if (!q) continue; const d = dst(p, q) || .1; if (d >= m) continue; const k = Math.min(m - d, 28 * dt) * (p.id === sc.S && q !== puck ? .3 : 1); p.x += (p.x - q.x) / d * k; p.y += (p.y - q.y) / d * k; } }
    if (!z.entre && !sc.combat) for (const p of l) if (!p.q && p.id !== z.porteur && p.x > 22) { p.vx = Math.min(p.vx, (25 - p.x) * 4); p.x = Math.min(p.x, 25.5); }
    for (const p of l) {
      const vm = Math.hypot(p.vx, p.vy); if (vm > 35) { p.vx *= 35 / vm; p.vy *= 35 / vm; }
      p.x = cl(p.x + p.vx * dt, -96, 96); p.y = cl(p.y + p.vy * dt, -38.5, 38.5);
      p.pas = (p.pas || p.id * 1.7) + Math.hypot(p.vx, p.vy) * dt * .32;
      const vers = sc.combat ? sc.duels.find(q => q.a === p.id || q.b === p.id) || sc.centre : puck, gt = !p.chute && !sc.combat && !z.but && Corps.geste(sc, p, T), h = p.chute ? p.chute.a : gt && gt.u > -.6 && gt.u < .4 ? Math.atan2(-p.y, 90 - p.x) : Math.hypot(p.vx, p.vy) > (p.r === 'juge' ? 17 : 6) && p.r !== 'duel' && p.r !== 'g' && !(p.q && !z.but && p.vx > 0 && p.id !== z.porteur && puck.x < p.x - 6) ? Math.atan2(p.vy, p.vx) : Math.atan2(vers.y - p.y, vers.x - p.x); let d = (p.r === 'g' && !sc.combat ? (p.q ? Math.PI : 0) + cl(Math.atan2(Math.sin(h - (p.q ? Math.PI : 0)), Math.cos(h - (p.q ? Math.PI : 0))), -1.1, 1.1) : h) - p.a; d = Math.atan2(Math.sin(d), Math.cos(d)); if (p.r === 'g' && !sc.combat && (z.but || z.arret && !z.libre)) d = 0; /* Il garde sa pose après l'arrêt */ p.a += d * Math.min(1, dt * (gt ? 10 : 7));
    }
    for (const p of l) Corps.suivre(z, p, dt, l);
    for (const x of sc.d) if (x[0] <= T) z.dit = x[1];
    if (T >= sc.duree) z.fin = true;
    if (sc.combat) return;
    let n = 0; sc.e.forEach((x, i) => { if (x[0] <= T) n = i; }); const e = sc.e[n];
    const baton = p => { const q = Corps.geste(sc, p, T + .05); if (q && q.u < .1) { const c = Math.cos(p.a), v = Math.sin(p.a); return { x: p.x + c * q.rx - v * q.ry, y: p.y + v * q.rx + c * q.ry }; } return manie(p); }, manie = p => ({ x: p.x + Math.cos(p.a) * 5 + Math.cos(p.a + 1.57) * Math.sin(T * 7) * 1.1, y: p.y + Math.sin(p.a) * 5 + Math.sin(p.a + 1.57) * Math.sin(T * 7) * 1.1 });
    // Le juge de lignes tient la rondelle, la laisse tomber, puis les deux bâtons se la disputent
    if (e[1] === 'mise') { const m = sc.mise, u = cl((T - TOMBE + .2) / .2, 0, 1), k = T > TOMBE ? Math.sin((T - TOMBE) * 42) * 1.1 : 0, j = P.j0; z.main = u < 1; puck.x = lerp(j.x, m.x, u) + k; puck.y = lerp(j.y + m.c * 4.6, m.y, u * u) + k * .6; puck.vx = puck.vy = 0; z.trace.length = 0; return; }
    const avant = { x: puck.x, y: puck.y }, porter = (q, p) => { const g = z.prise = Math.min(27, (z.prise ?? 27) + dt * 26); puck.vx += (g * g * (q.x - puck.x) - 1.7 * g * (puck.vx - p.vx)) * dt; puck.vy += (g * g * (q.y - puck.y) - 1.7 * g * (puck.vy - p.vy)) * dt; puck.x += puck.vx * dt; puck.y += puck.vy * dt; };
    // Elle arrive sur la palette : une passe dure, ou des mains ordinaires, et elle rebondit un peu avant d'être calmée
    const recevoir = p => { if (z.recu === n) return; z.recu = n; const v = Math.hypot(puck.vx - p.vx, puck.vy - p.vy), c = Ph.reception(v, p.ph.mains); z.prise = c.prise; puck.vx = p.vx + (puck.vx - p.vx) * c.garde; puck.vy = p.vy + (puck.vy - p.vy) * c.garde; };
    if (z.n !== n) { const q = e[1] !== 'porte' && sc.tirs?.find(q => q.i === e[2] && q.t === e[0]); if (q && q.genre !== 'tape') z.eclat = { x: puck.x, y: puck.y, a: Math.atan2(-puck.y, 90 - puck.x), t: z.reel, n: q.genre === 'poignet' || q.genre === 'feinte' ? 5 : 9 }; z.n = n; z.dev = null; z.de = { x: puck.x, y: puck.y }; }
    if (z.but) { /* la rondelle reste au fond du filet */ }
    else if (e[1] === 'porte') { z.porteur = e[2]; porter(baton(P[e[2]]), P[e[2]]); }
    else if (z.libre) { if (z.porteur == null) { Ph.glisser(puck, dt, l.filter(p => !p.chute && Math.hypot(p.x - puck.x, p.y - puck.y) > 2)); const m = l.filter(p => p.r !== 'g' && p.q === sc.libre && !p.chute && T > sc.ts + .75).sort((a, b) => dst(a, puck) - dst(b, puck))[0]; if (m && dst(m, puck) < 7) { z.porteur = m.id; z.prise = 14; } } else porter(baton(P[z.porteur]), P[z.porteur]); }
    else {
      const u = (T - e[0]) / e[4], va = q => { puck.x = lerp(z.de.x, q.x, u); puck.y = lerp(z.de.y, q.y, u); };
      if (e[1] === 'passe') { z.porteur = e[3]; const r = baton(P[e[3]]); if (u < 1) va(r); else { recevoir(P[e[3]]); porter(r, P[e[3]]); } }
      else if (e[1] === 'retour') { const G = P[sc.gB], q = G ? Corps.contact(G, sc.arrets.find(a => a.t > e[0])) || { x: G.x - 3, y: G.y } : { x: 84, y: 0 }; z.porteur = e[3]; if (u < 1) va(q); else { const v = Math.min(1, (T - e[0] - e[4]) / e[5]), r = baton(P[e[3]]); puck.x = lerp(q.x, r.x, v); puck.y = lerp(q.y, r.y, v); } }
      else {
        const G = P[sc.gB]; vise(z, z.de);
        if (e[3] === 'but') { if (u < 1) va(z.vise); else { z.but = { t: T, x: P[sc.S].x, y: P[sc.S].y }; z.auBut?.(); } }
        else { const q = G ? Corps.contact(G, sc.arrets.at(-1)) || { x: G.x - 2.5, y: G.y } : { x: 86, y: 5 }; if (u < 1) va(q); else { if (!z.arret && sc.libre !== null) { const c = Math.sign(puck.y - (G?.y || 0)) || 1, v = Math.hypot(puck.vx, puck.vy), k = Math.min(34, 14 + v * .12); z.libre = true; z.porteur = null; puck.vx = -k * .62; puck.vy = c * k * .8; } else if (sc.libre === null) { puck.x = q.x; puck.y = q.y; } z.arret = true; } }
      }
    }
    // Un corps reste sur le chemin : la rondelle le contourne
    const dev = { x: 0, y: 0 }; if (!z.but) for (const p of l) {
      const vol = e[1] !== 'porte' && T < e[0] + e[4] + (e[5] || 0); if (p.id === z.porteur || p.id === e[2] && vol || p.r === 'g' && (!sc.but || e[1] === 'retour') || z.arret) continue;
      const o = p.o, m = 4.6, d = dst(puck, o); if (d >= m) continue; let nx, ny;
      if (vol && V) { const L = dst(V.a, V.b) || 1; nx = -(V.b.y - V.a.y) / L; ny = (V.b.x - V.a.x) / L; } else { nx = (puck.x - o.x) / (d || 1); ny = (puck.y - o.y) / (d || 1); }
      const c = (puck.x - o.x) * nx + (puck.y - o.y) * ny, t2 = Math.max(0, d * d - c * c); if (!p.cote || z.T - p.coteT > .2) p.cote = c < 0 ? -1 : 1; p.coteT = z.T;
      let k = p.cote * Math.sqrt(m * m - t2) - c; if (vol) { dev.x += nx * k; dev.y += ny * k; } else { k = cl(k, -.35, .35); puck.x += nx * k; puck.y = cl(puck.y + ny * k, -41, 41); }
    }
    const enVol = !z.libre && !z.arret && e[1] !== 'porte' && (e[1] !== 'passe' || T < e[0] + e[4]), dv = z.dev = enVol && z.dev || { x: 0, y: 0 }, fin = e[1] === 'tir' ? cl((e[0] + e[4] - T) / .09, 0, 1) : 1 /* le détour se résorbe avant que la rondelle touche le gardien */, ex = dev.x * fin - dv.x, ey = dev.y * fin - dv.y, en = Math.hypot(ex, ey), eu = z.but || !enVol ? 0 : Math.min(1, 1.5 / (en || 1)); dv.x += ex * eu; dv.y += ey * eu; if (!z.but) { puck.x += dv.x; puck.y = cl(puck.y + dv.y, -41, 41); }
    if (!z.libre && e[1] !== 'porte' && T < e[0] + (e[4] || 0) + (e[5] || 0)) { puck.vx = (puck.x - avant.x) / dt; puck.vy = (puck.y - avant.y) / dt; }
    if (puck.x > 25) z.entre = true;
    z.trace.push([puck.x, puck.y]); if (z.trace.length > 16) z.trace.shift();
  }

  // Le temps : des pas toujours égaux, peu importe l'écran, et une image calculée entre les deux derniers pas
  function horloge(z) {
    let reste = 0; const garder = () => { for (const p of Object.values(z.P)) if (p.o) { p.o.x0 = p.o.x; p.o.y0 = p.o.y; p.o.a0 = p.o.a; } z.p0 = { x: z.puck.x, y: z.puck.y }; };
    return {
      avancer(r, apres) { reste += r; while (reste > Ph.PAS - 1e-9) { garder(); (z.pas || pas)(z, Ph.PAS); apres?.(Ph.PAS); reste -= Ph.PAS; } this.voir(); },
      voir() { const u = cl(reste / Ph.PAS, 0, 1); for (const { o } of Object.values(z.P)) { o.gx = lerp(o.x0 ?? o.x, o.x, u); o.gy = lerp(o.y0 ?? o.y, o.y, u); o.ga = lerp(o.a0 ?? o.a, o.a, u); } z.vp = z.p0 ? { x: lerp(z.p0.x, z.puck.x, u), y: lerp(z.p0.y, z.puck.y, u) } : z.puck; },
    };
  }

  /* ---------- Le dessin ----------
     o = { toile, clubs: [local, visiteur], couleurs: [,], num(i), dit(texte), but(): la rondelle entre, fin(), logo, bandeau: le bas de l'image est couvert après un but, bancs: [joueurs assis du local, du visiteur], part: la part des sièges occupés, reprise(1 le volet passe, 2 elle joue) : sans elle, pas de reprise } */
  function jouer(f, qui, o) {
    const sc = o.direct ? o.direct.sc : scenario(f, qui), cv = o.toile, g = cv.getContext('2d'); let z = o.direct || scene(sc), h = horloge(z), z2 = null, rep = 0, bande = [], iB = 0, vu = null, sens = 1, volet = 0, cam = null, camV = 0, camy = 0, camyV = 0, zo = 1, zoV = 0, fond = null, cle = '', der = 0, arr = false, pause = false, req = 0, dernierDit = '';
    const club = q => sc.combat || o.direct ? q : q ? 1 - f.k : f.k, D = sc.dir;
    z.auBut = o.but; const styles = [0, 1].map(q => Corps.style(o.clubs[q], o.couleurs[q], q === 0)), large = () => cv.clientWidth > 520 ? 206 : 128, HT = 100, glace = Gl.creer({ t: f.t, per: f.per, dehors: o.dehors }); const tour = Gr.creer({ styles, dehors: o.dehors, bancs: o.bancs, part: o.part, num: o.num });
    // La caméra suit la rondelle comme à la télévision : elle se rapproche en zone, sur un but et sur une bagarre
    const zoom = () => { const pc = large() > 150; if (o.direct && !rep) return (pc ? 1.18 : 1) * (z.but && z.T > z.but.t + .35 ? 1.12 : z.siffle?.pens ? 1.05 : z.impact?.gros && z.T - z.impact.t < 1 ? 1.42 : z.chaud() ? 1.22 : 1); if (rep) { const l = 97 - Math.min(sc.place.x, 78) + 16; return pc ? cl(206 / l, 2, 3.2) : cl(128 / l, 1.45, 2.3); } return sc.mise ? z.T < 1 ? pc ? 1.05 : 1.08 : pc ? 1.55 : 1.45 : sc.combat ? pc ? 1.7 : 1.3 : z.but && z.T > z.but.t + .35 ? pc ? 1.55 : 1.12 : z.puck.x > 34 ? z.T > sc.ts - .9 ? pc ? 1.5 : 1.16 : pc ? 1.3 : 1.06 : 1; };
    const visee = () => { const L = large() / 2 / zo, x = rep ? Math.min(97 - L, Math.abs(z.puck.x) + L * .5) * sens : z.siffle?.pens ? lerp(z.puck.x, (z.siffle.pens[0].k ? -1 : 1) * 15, .75) : z.impact?.gros && z.T - z.impact.t < 1 ? lerp(z.puck.x, z.impact.x, .7) : sc.mise ? lerp(sc.mise.x, z.puck.x, .5) : sc.combat ? sc.centre.x : z.but ? lerp(z.puck.x, (z.P[sc.S] || z.puck).x, .75) : z.stop != null ? 72 : z.puck.x; return cl(x * D, -borne(L), borne(L)); }, borne = L => L >= 103 ? 0 : 103 - L + Math.min(8, (103 - L) * .6); // De près, on voit les gradins derrière le filet
    const vers = y => cl(y, Gr.HAUT + HT / 2 / zo, Gr.BAS - HT / 2 / zo);
    // De loin, l'image se tient un peu plus haut que la glace : les bancs restent visibles. Après un but, elle monte encore : le banc saute, et le bandeau couvre le bas
    const viseeY = () => { const haut = -4 * cl((1.3 - zo) / .2, 0, 1); return vers(z.siffle?.pens ? 20 : !rep && z.impact?.gros && z.T - z.impact.t < 1 ? z.impact.y * .9 : rep ? lerp(z.puck.y, (z.P[sc.S] || z.puck).y, .4) * .75 * D : sc.mise ? lerp(sc.mise.y, z.puck.y, .4) * D + haut * 2.4 : sc.combat ? sc.centre.y * D : z.but ? (z.P[sc.S] || z.puck).y * .5 * D - (o.bandeau ? 9 : 4) : z.puck.y * cl(.3 + (zo - 1) * 1.5, .3, .6) * D + haut); };
    const camera = d => { const k = z.but ? 2.6 : 4.2; camV += (k * k * (visee() - cam) - 2 * k * camV) * d; cam += camV * d; camyV += (9 * (viseeY() - camy) - 6 * camyV) * d; camy += camyV * d; const q = z.impact?.gros && z.T - z.impact.t < .6 ? 7 : 2.4; zoV += (q * q * (zoom() - zo) - 2 * q * zoV) * d; zo += zoV * d; const b = borne(large() / 2 / zo); cam = cl(cam, -b, b); camy = vers(camy); };
    const bord = g => { g.beginPath(); g.roundRect(-101, -43.5, 202, 87, 27); }, ce = (g, x, y, R, c, p) => { g.beginPath(); g.arc(x, y, R, 0, 7); if (p) { g.fillStyle = c; g.fill(); } else { g.strokeStyle = c; g.lineWidth = .5; g.stroke(); } }, li = (g, x, c, l) => { g.fillStyle = c; g.fillRect(x - l / 2, -44, l, 88); };
    const air = o.dehors;
    function decor(g) {
      if (!air) tour.decor(g);
      if (air) { g.fillStyle = air.temp <= 1 ? '#dfe8ef' : '#2f6b3c'; g.fillRect(-140, -70, 280, 140); g.fillStyle = air.temp <= 1 ? '#cfdbe4' : '#37794a'; for (let x = -130; x < 140; x += 40) g.fillRect(x, -70, 20, 140); tour.decor(g); }
      bord(g); g.fillStyle = air ? '#cbe4f2' : '#f4f8fa'; g.fill(); g.save(); g.clip();
      if (!air) { // La glace sous les projecteurs, marquée par les patins
        const l = g.createLinearGradient(0, -44, 0, 44); l.addColorStop(0, '#d9e6ee'); l.addColorStop(.3, '#f8fbfd'); l.addColorStop(.7, '#f5f9fc'); l.addColorStop(1, '#d3e1ea'); g.fillStyle = l; g.fillRect(-103, -45, 206, 90);
        for (const x of [-84, -50, -17, 17, 50, 84]) for (const y of [-21, 21]) { const q = g.createRadialGradient(x, y, 0, x, y, 19); q.addColorStop(0, '#ffffffd0'); q.addColorStop(1, '#ffffff00'); g.fillStyle = q; g.fillRect(x - 19, y - 19, 38, 38); }
      }
      if (air) { g.strokeStyle = '#ffffffb0'; g.lineWidth = .7; for (let n = 0; n < 9; n++) { const x = -92 + n * 21, y = (n * 47) % 70 - 35; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 16, y + (n % 2 ? 14 : -14), x + 38, y + 4); g.stroke(); } }
      li(g, -89, '#d65a63', .6); li(g, 89, '#d65a63', .6); li(g, -25, '#4a78c4', 1.6); li(g, 25, '#4a78c4', 1.6); li(g, 0, '#d65a63', 1.6); ce(g, 0, 0, 15, '#4a78c4');
      if (o.logo?.complete && o.logo.naturalWidth) { g.globalAlpha = .55; g.drawImage(o.logo, -13, -13, 26, 26); g.globalAlpha = 1; }
      for (const x of [-69, 69]) for (const y of [-22, 22]) { ce(g, x, y, 15, '#dd8d93'); ce(g, x, y, 1, '#d65a63', 1); } for (const x of [-20, 20]) for (const y of [-22, 22]) ce(g, x, y, 1, '#d65a63', 1);
      glace.decor(g); if (!air) {
        // L'ombre de la bande, puis son reflet
        bord(g); g.strokeStyle = '#16324a22'; g.lineWidth = 7; g.stroke(); bord(g); g.strokeStyle = '#16324a22'; g.lineWidth = 4; g.stroke(); }
      g.restore(); bord(g); g.strokeStyle = air ? '#8a5a34' : '#e9f0f4'; g.lineWidth = air ? 2.2 : 2; g.stroke(); if (!air) { g.beginPath(); g.roundRect(-100.2, -42.7, 200.4, 85.4, 26.3); g.strokeStyle = '#e8b93c'; g.lineWidth = .55; g.stroke(); g.beginPath(); g.roundRect(-102, -44.5, 204, 89, 28); g.strokeStyle = '#9fc4d8'; g.lineWidth = .35; g.stroke(); }
    }
    function dessine() {
      const w = cv.clientWidth, r = Math.min(2.5, devicePixelRatio || 1), L = large() / zo, e = w / L, h = Math.round(HT * w / large()); if (!w) return;
      if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); cv.style.height = `${h}px`; }
      // Le décor ne bouge pas : on le dessine une fois, puis on le recopie
      const ec0 = r * w / large() * (large() > 150 ? 1.5 : 1.16), c2 = `${Math.round(ec0 * 100)}${!!(o.logo?.complete && o.logo.naturalWidth)}`; if (c2 !== cle) { cle = c2; fond ||= document.createElement('canvas'); fond.width = Math.round(226 * ec0); fond.height = Math.round(124 * ec0); const q = fond.getContext('2d'); q.setTransform(ec0, 0, 0, ec0, 113 * ec0, 64 * ec0); decor(q); }
      const im = z.impact, ti = im ? z.T - im.t : 9, sec = ti < .45 ? (im.gros ? 1.3 : .5) * Math.exp(-7 * ti) * r * e : 0; // la secousse d'une mise en échec
      g.setTransform(r * e, 0, 0, r * e, (L / 2 - cam) * r * e + Math.sin(ti * 75) * sec, (HT / 2 / zo - camy) * r * e + Math.cos(ti * 61) * sec); g.drawImage(fond, -113, -64, 226, 124);
      const vue = { x0: cam - L / 2, x1: cam + L / 2, y0: camy - HT / 2 / zo, y1: camy + HT / 2 / zo }; tour.salle(g, vue, r * e, ec0); tour.banc(g, z, f, vue, ec0);
      g.save(); bord(g); g.clip();
      for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 89, 0, 9.5, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2); g.fillStyle = '#bfe0f3'; g.fill(); g.strokeStyle = '#d65a63'; g.lineWidth = .5; g.stroke(); const vu = z.but && s === (z.butK == null ? D : z.butK ? -1 : 1), gn = vu ? 2.2 * Math.exp(-3.2 * (z.T - z.but.t)) * Math.cos(16 * (z.T - z.but.t)) + .3 : 0, gy = vu ? z.puck.y * D : 0;
        // Le filet : des mailles, et le fond qui gonfle quand la rondelle y entre
        const fil = () => { g.beginPath(); g.moveTo(s * 89, -BUT); g.lineTo(s * 93.6, -BUT + .9); g.quadraticCurveTo(s * (95.4 + gn * 2.4), gy, s * 93.6, BUT - .9); g.lineTo(s * 89, BUT); }; fil(); g.fillStyle = vu && Math.floor(z.T * 6) % 2 ? '#ffd27a' : '#eef2f5'; g.fill(); g.save(); g.clip(); g.strokeStyle = '#a3b1bb'; g.lineWidth = .17; for (let n = -5; n <= 5; n++) { g.beginPath(); g.moveTo(s * 89, n * 1.15); g.lineTo(s * (94.6 + gn), n * 1.02); g.stroke(); } for (const u of [90, 91, 92, 93, 94]) { g.beginPath(); g.moveTo(s * u, -BUT); g.quadraticCurveTo(s * (u + .7 + gn), gy, s * u, BUT); g.stroke(); } g.restore(); fil(); g.strokeStyle = '#b3202c'; g.lineWidth = .8; g.stroke(); g.lineWidth = 1.3; g.beginPath(); g.moveTo(s * 89, -BUT); g.lineTo(s * 89, BUT); g.stroke(); for (const y of [-BUT, BUT]) ce(g, s * 89, y, .95, '#b3202c', 1); }
      g.restore(); g.lineCap = 'round';
      for (let i = 1; i < z.trace.length; i++) { const a = z.trace[i - 1], b = z.trace[i]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < .75) continue; g.strokeStyle = `rgba(20,24,30,${i / z.trace.length * .45})`; g.lineWidth = 1.1; g.beginPath(); g.moveTo(a[0] * D, a[1] * D); g.lineTo(b[0] * D, b[1] * D); g.stroke(); }
      // Les coups de patin marquent la glace derrière ceux qui vont vite
      if (!sc.combat) for (const p of Object.values(z.P)) { const v = Math.hypot(p.vx, p.vy); if (v < 14 || p.r === 'g') continue; const ux = p.vx / v, uy = p.vy / v, n = Math.min(7, v * .24); g.strokeStyle = '#7f97a670'; g.lineWidth = .45; for (const s of [-1.5, 1.5]) { g.beginPath(); g.moveTo((p.o.gx - ux * 3.4 - uy * s) * D, (p.o.gy - uy * 3.4 + ux * s) * D); g.lineTo((p.o.gx - ux * (3.4 + n) - uy * s * 1.25) * D, (p.o.gy - uy * (3.4 + n) + ux * s * 1.25) * D); g.stroke(); } }
      const tous = Object.values(z.P).sort((a, b) => a.y * D - b.y * D).map(p => [p, { D, s: styles[club(p.q)], num: p.r === 'juge' ? '' : o.num(p.id) }]);
      if (sc.combat) for (const q of sc.duels) for (const n of [-1, 1]) { g.strokeStyle = '#3a2a1c'; g.lineWidth = .6; g.beginPath(); g.moveTo(q.x + n * 13, q.y + 9 * n); g.lineTo(q.x + n * 17, q.y + 5 * n); g.lineTo(q.x + n * 18.6, q.y + 5.6 * n); g.stroke(); }
      const ec = z.eclat, ed = ec ? z.reel - ec.t : 1; if (ed < .34) { g.strokeStyle = `rgba(120,150,172,${.9 * (1 - ed / .34)})`; g.lineWidth = .5; for (let n = 0; n < ec.n; n++) { const a = ec.a + (n - (ec.n - 1) / 2) * .26, d = 1.6 + (9 + n % 3 * 4) * ed, L = 1 + n % 2 * .8, x = Math.cos(a), y = Math.sin(a); g.beginPath(); g.moveTo((ec.x + x * d) * D, (ec.y + y * d) * D); g.lineTo((ec.x + x * (d + L)) * D, (ec.y + y * (d + L)) * D); g.stroke(); } }
      // Le choc d'une mise en échec : un anneau et de la glace qui vole
      if (ti < .5) { const u = ti / .5, G = im.gros ? 1 : .6; g.strokeStyle = `rgba(74,112,140,${.7 * (1 - u)})`; g.lineWidth = 1.1 * (1 - u) + .2; g.beginPath(); g.arc(im.x * D, im.y * D, 3 + 9 * G * Math.sqrt(u), 0, 7); g.stroke(); for (let n = 0; n < 14 * G; n++) { const a = im.a + (n * 2.4 % 2.2 - 1.1), d = 3 + (6 + n * 37 % 11) * G * (1 - (1 - u) ** 2), x = (im.x + Math.cos(a) * d) * D, y = (im.y + Math.sin(a) * d) * D; g.beginPath(); g.arc(x, y, (.35 + n % 3 * .2) * (1 - u * .6), 0, 7); g.fillStyle = `rgba(255,255,255,${1 - u})`; g.fill(); g.strokeStyle = `rgba(90,125,150,${.8 * (1 - u)})`; g.lineWidth = .18; g.stroke(); } }
      // La lumière rouge du but
      if (z.but) { const b = Math.max(0, 1 - (z.T - z.but.t) / 2.4) * (.55 + .45 * Math.sin((z.T - z.but.t) * 15)), x = 93 * (z.butK == null ? D : z.butK ? -1 : 1), q = g.createRadialGradient(x, 0, 0, x, 0, 24); q.addColorStop(0, `rgba(255,40,40,${.75 * b})`); q.addColorStop(1, 'rgba(255,40,40,0)'); g.fillStyle = q; g.fillRect(x - 24, -24, 48, 48); }
      // Chaque joueur se reflète un peu sur la glace
      if (!air) for (const [p, i] of tous) { g.fillStyle = p.r === 'juge' ? '#20262e' : i.s.b === '#ffffff' ? i.s.x : i.s.b; g.globalAlpha = .13; g.beginPath(); g.ellipse(p.o.gx * D + .6, p.o.gy * D + 3.2, 3.9, 3.1, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
      if (!rep) tour.entrants(g, z); for (const [p, i] of tous) Corps.dessiner(g, z, p, i);
      const mq = z.but && z.P[sc.S]; if (mq) { g.beginPath(); g.arc(mq.o.gx * D, mq.o.gy * D, 6.6, 0, 7); g.strokeStyle = '#d8a34a'; g.lineWidth = .9; g.stroke(); }
      for (const [p, i] of tous) Corps.numero(g, p, i);
      // Un tir décolle : la rondelle grossit un peu et son ombre s'éloigne
      if (!sc.combat) { const t = sc.tirs.find(q => z.T > q.t && z.T < q.t + .26 && q.genre !== 'tape'), ht = t && !z.but && !z.arret ? Math.sin((z.T - t.t) / .26 * Math.PI) : 0; if (ht) ce(g, z.vp.x * D + ht * .9, z.vp.y * D + ht * 1.9, 1.2, '#00203035', 1); ce(g, z.vp.x * D, z.vp.y * D, 1.35 + .25 * ht, '#0c0e11', 1); g.strokeStyle = '#fff'; g.lineWidth = .4; g.stroke(); }
      // La neige tombe devant tout le monde, sans cacher les numéros
      if (air?.neige) for (let n = 0; n < 62; n++) { const x = -103 + (n * 53 + z.T * (3 + n % 3)) % 206, y = -63 + (n * 31 + z.T * (9 + n % 5 * 2)) % 122; g.beginPath(); g.arc(x, y, .45 + n % 4 * .13, 0, 7); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#7fa6bf90'; g.lineWidth = .2; g.stroke(); }
      if (z.coupe) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(4,7,15,${z.coupe})`; g.fillRect(0, 0, cv.width, cv.height); }
      // Les coins de l'image un peu plus sombres, comme dans un objectif
      if (!air) { g.setTransform(1, 0, 0, 1, 0, 0); const W = cv.width, H = cv.height, q = g.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, Math.hypot(W, H) * .56); q.addColorStop(0, 'rgba(6,16,30,0)'); q.addColorStop(1, 'rgba(6,16,30,.34)'); g.fillStyle = q; g.fillRect(0, 0, W, H); }
    }
    /* En continu, on garde en mémoire la dernière seconde et demie avant le but : la reprise la repasse, image par image */
    let sansRep = false; const noter = () => { if (!o.direct || !o.reprise || rep) return; if (z.but ? z.T < z.but.t + .46 && vu !== z.but : sc.ts < 50 && z.T > sc.ts - 1.6 || Math.abs(z.puck.x) > 32) { const Q = {}; for (const i in z.P) { const p = z.P[i]; Q[i] = { ...p, chute: p.chute && { ...p.chute }, o: { ...p.o, tr: p.o.tr?.slice(-6) || [] } }; } bande.push({ T: z.T, reel: z.reel, sc: z.sc, P: Q, puck: { ...z.puck }, vp: { ...z.puck }, but: z.but, butK: z.butK, arret: z.arret, porteur: z.porteur, trace: z.trace.slice(), eclat: z.eclat, impact: z.impact, dit: z.dit }); if (!z.but && bande.length > 260) bande.shift(); } else if (!z.but) bande.length = 0; };
    const repasser = r => { const v = bande[Math.min(bande.length - 1, iB | 0)]; iB += r * LENT / Ph.PAS; for (const i in v.P) { const q = v.P[i].o; q.gx = q.x; q.gy = q.y; q.ga = q.a; } z = v; return iB >= bande.length; };
    /* La reprise : la même scène rejouée au ralenti, de près. Tout est à pas fixe et sans hasard, donc c'est exactement le même but.
       On la prépare en douce pendant la fête, quelques pas par image. */
    const LENT = .42, DEBUT = Math.max(0, sc.ts - .75), preparer = n => { z2 ||= scene(sc); while (n-- > 0 && z2.T < DEBUT) pas(z2, Ph.PAS); };
    function boucle(t) {
      if (arr) return; const r = der ? Math.min(.05, (t - der) / 1000) : 0; der = t;
      if (!pause && o.direct) {
        const Z = o.direct, im = Z.impact; cam ??= visee(); const r2 = im?.gros && Z.T - im.t < .5 ? r * .5 : r; // Le temps se suspend un peu sur une grosse mise en échec
        if (volet) { if ((volet -= r) <= 0) { volet = 0; if (rep) { rep = 0; z = Z; z.T = Math.max(z.T, z.but.t + 3.56); bande.length = 0; o.reprise(3); } else { rep = 1; iB = Math.max(0, bande.findIndex(v => v.T > z.but.t - 1.5)); sens = Z.butK ? -1 : 1; repasser(0); o.reprise(2); } zo = zoom(); cam = visee(); camy = viseeY(); camV = camyV = zoV = 0; } }
        else if (rep) { if (repasser(r)) { volet = .24; o.reprise(1); } else for (let n = 0; n < 4; n++) camera(r / 4); }
        else { h.avancer(r2, d => { noter(); camera(d); }); if (fond) glace.suivre(fond.getContext('2d'), z, D, r2); if (o.reprise && z.but && z.but !== vu && z.T > z.but.t + 2.9) { vu = z.but; if (bande.length > 60) { volet = .24; o.reprise(1); } else sansRep = true; } if (sansRep && !z.but) { sansRep = false; o.reprise(3); } }
        tour.avancer(z, f, rep ? r * LENT : r2, rep); o.image?.(Z);
      } else if (!pause) {
        cam ??= visee(); if (o.reprise && z.but && !rep) preparer(5);
        if (volet) { if ((volet -= r) <= 0) { volet = 0; preparer(1e4); z = z2; h = horloge(z); rep = 1; h.avancer(Ph.PAS); zo = zoom(); cam = visee(); camy = viseeY(); camV = camyV = zoV = 0; o.reprise(2); } }
        else { h.avancer(rep ? r * LENT : r, camera); if (!rep && fond) glace.suivre(fond.getContext('2d'), z, D, r); } tour.avancer(z, f, rep ? r * LENT : r, rep);
      }
      cam ??= visee(); dessine(); if (!rep && z.dit !== dernierDit) o.dit(dernierDit = z.dit);
      if (o.direct ? z.fin : rep ? z.but && z.T > z.but.t + .42 || z.fin : z.fin && !volet) { if (!o.direct && !rep && z.but && o.reprise) { volet = .24; o.reprise(1); } else { arr = true; return o.fin(); } } req = requestAnimationFrame(boucle);
    }
    // Le premier dessin tout de suite : la hauteur ne saute pas
    if (o.direct) o.direct.tour?.(tour); else tour.changement(z); (z.pas || pas)(z, Ph.PAS); h.voir(); tour.avancer(z, f, 0); zo = zoom(); cam = visee(); camy = viseeY(); dessine(); o.dit(dernierDit = z.dit);
    req = requestAnimationFrame(boucle);
    return { arreter() { arr = true; cancelAnimationFrame(req); }, pauser(x) { pause = x; }, passer() { if (rep && !volet) { volet = .24; o.reprise(1); } }, get z() { return z; } };
  }
  return { scenario, scene, pas, horloge, jouer };
})();
if (typeof module !== 'undefined') module.exports = Anime;
