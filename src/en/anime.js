/* Fabriqué par outils/anglais.js à partir de src/anime.js : ne pas modifier ici. */
/* Les buts et les grosses chances, vus de haut : la simulation a déjà tranché, ici on raconte comment c'est arrivé.
   scenario(film) bâtit le jeu à partir du tireur, du passeur et de l'endroit du tir ; scene(sc) le fait vivre ; jouer() le dessine.
   Repère : le club qui attaque va vers la droite (x de -100 à 100, y de -42,5 à 42,5, en pieds). On retourne au dessin.
   Rien ne touche au hasard du match : la variété vient de la date du jeu et du numéro des joueurs. */
const Anime = (() => {
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, u) => a + (b - a) * u, dst = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function hasard(g) { let r = g % 2147483646 + 1; for (let i = 0; i < 4; i++) r = r * 16807 % 2147483647; return () => (r = r * 16807 % 2147483647) / 2147483647; }

  /* ---------- Le jeu, à partir de ce que le match a décidé ----------
     f = { k, type, x, y, sh, pass, de, tireur, u: [sur la glace], g: [gardiens ou null], but, per, t }
     qui(i) = { l: nom, d: défenseur } */
  function scenario(f, qui) {
    const R = hasard(f.per * 7919 + f.t * 131 + f.sh * 17 + 7), un = l => l[Math.floor(R() * l.length)], j = n => (R() - .5) * 2 * n;
    if (f.type === 'bagarre') return bagarre(f, qui, R, un);
    const dir = f.k ? -1 : 1, X = f.x * dir, Y = f.y * dir, c = Math.abs(Y) < 3 ? (R() < .5 ? 1 : -1) : Math.sign(Y);
    const A = f.u[f.k], B = f.u[1 - f.k], S = f.sh, P = f.pass != null && f.pass !== S && A.includes(f.pass) ? f.pass : null, L = i => qui(i).l;
    const w = {}, e = [], d = [], reste = A.filter(i => i !== S && i !== P), moins = B.length < A.length && f.g[1 - f.k] != null;
    const dit = (t, l) => d.push([t, un(l)]);
    let entree = false, ts, garde = {};
    // Où chacun se tient en zone adverse : les défenseurs à la ligne bleue, un avant devant le filet, les autres sur les côtés
    const libres = { D: [[39, 13 * c], [40, -14 * c], [37, 0], [44, 24 * c]], F: [[83, -4 * c], [61, -26 * c], [62, 26 * c], [64, 2 * c], [80, 28 * c], [48, 0]] };
    const place = (i, loin) => { const l = libres[qui(i).d ? 'D' : 'F'], n = loin ? l.findIndex(p => { const z = Math.hypot(p[0] - X, p[1] - Y); return z > 19 && z < 62 && p[0] < 82; }) : l.findIndex(p => Math.hypot(p[0] - X, p[1] - Y) > 10); return l.splice(Math.max(0, n), 1)[0]; };
    const bouge = (i, p, t0 = 0) => { w[i] = [[t0, p[0], p[1]]]; for (let t = t0 + 1.3 + R() * .5; t < 9; t += 1.4 + R() * .7) w[i].push([t, cl(p[0] + j(4), 30, 87), cl(p[1] + j(4), -36, 36)]); };
    const passe = (t, a, b, h) => { e.push([t, 'passe', a, b, h]); return t + h; };
    const tir = (t, i, h) => { ts = t; e.push([t, 'tir', i, f.but ? 'but' : 'arret', h]); };
    const montee = (i, p, t) => { w[i] = [[0, cl(p[0] * .3 - 34, -60, -6) + j(5), p[1] * .85 + j(4)], [t * .55, 4 + j(4), p[1] * .9], [t, p[0], p[1]], [9, cl(p[0] + 3, 30, 86), p[1] * .9]]; };

    if (f.type === 'echappee') {
      const y0 = un([-1, 1]) * (4 + R() * 14); ts = 3.7 + R() * .3;
      const t1 = P !== null ? .85 : .55;
      w[S] = [[0, -18, y0 + 6 * c], [t1 + .4, 9, y0], [ts - .8, X - 21, y0 * .45], [ts - .3, X - 6, Y + 4 * c], [ts, X, Y], [ts + 1.2, 86, Y - 14 * c]];
      if (P !== null) w[P] = [[0, -52, -y0], [1, -40, -y0 * .8], [ts, 26, -y0], [9, 50, -y0]];
      reste.forEach((i, n) => { w[i] = [[0, -55 - 5 * n, (n - 1) * 17], [ts, 14 - 8 * n, (n - 1) * 15], [9, 45, (n - 1) * 14]]; });
      const vole = f.de != null && B.includes(f.de), a = P ?? S;
      if (vole) { w[f.de] = [[0, -14, y0 * .5], [1.1, -20, y0 * .4], [ts, 34, y0 * .5], [9, 60, 0]]; e.push([0, 'porte', f.de]); passe(P !== null ? .25 : .3, f.de, a, .3); dit(0, [`${L(f.de)} loses the puck in the neutral zone!`, `Bad pass by ${L(f.de)}…`, `${L(f.de)} gets robbed of the puck.`]); }
      else e.push([0, 'porte', a]);
      if (P !== null) { passe(t1, P, S, .4); dit(t1, [`Long pass by ${L(P)}.`, `${L(P)} sends it ahead.`]); }
      dit(t1 + .5, [`${L(S)} is all alone in front of the goalie!`, `${L(S)} is on a breakaway!`, `Nobody ahead of ${L(S)}!`]);
      tir(ts, S, .2); for (const i of B) if (i !== f.de || !vole) garde[i] = 'chasse'; entree = true;
    } else if (f.type === 'surnombre') {
      const a = P ?? reste[0] ?? S; ts = 3.5 + R() * .3;
      w[S] = [[0, -34, 16 * c], [1.5, 6, 20 * c], [ts - .5, X - 8, Y + 7 * c], [ts, X, Y], [ts + 1.5, 86, Y]];
      if (a !== S) w[a] = [[0, -32, -14 * c], [1.4, 12, -19 * c], [2.3, 42, -19 * c], [ts, 64, -16 * c], [ts + 1.5, 76, -10 * c]];
      A.filter(i => !w[i]).forEach((i, n) => { w[i] = [[0, -58 - 4 * n, (n - 1) * 15], [ts, 12 + 4 * n, (n - 1) * 15], [9, 46, (n - 1) * 15]]; });
      const vole = f.de != null && B.includes(f.de); if (vole) { w[f.de] = [[0, -22, -10 * c], [1.2, -24, -6 * c], [ts, 30, -4 * c], [9, 60, 0]]; e.push([0, 'porte', f.de]); passe(.25, f.de, a, .3); dit(0, [`Turnover by ${L(f.de)}!`, `${L(f.de)} loses the handle.`]); } else e.push([0, 'porte', a]);
      dit(.9, ['Two on one!', `Odd-man rush, ${L(a)} carries.`, `They come in two on one.`]);
      if (a !== S) { passe(ts - .55, a, S, .35); dit(ts - .55, [`${L(a)} passes to ${L(S)}…`, `Across to ${L(S)}…`]); }
      tir(ts, S, .22); const ds = B.filter(i => i !== f.de).sort((x, y) => qui(y).d - qui(x).d); ds.forEach((i, n) => { garde[i] = n ? 'chasse' : 'entre'; }); garde.duo = [a, S]; entree = true;
    } else if (f.type === 'revirement') {
      const de = f.de != null && B.includes(f.de) ? f.de : null, r = P ?? S; ts = 2.6 + R() * .4;
      if (de !== null) { w[de] = [[0, 86, 24 * c], [.7, 80, 29 * c], [ts, 82, 12 * c], [9, 84, 6 * c]]; e.push([0, 'porte', de]); dit(0, [`${L(de)} looks for a way out…`, `${L(de)} has the puck behind his net.`]); }
      if (P !== null) { w[P] = [[0, 56, 14 * c], [.9, 62, 22 * c], [ts, 68, 21 * c], [9, 74, 16 * c]]; w[S] = [[0, 50, -12 * c], [ts - .4, X - 9, Y - 3 * c], [ts, X, Y], [9, 84, Y]]; }
      else w[S] = [[0, 54, 8 * c], [.95, 63, 20 * c], [ts - .4, X - 5, Y + 7 * c], [ts, X, Y], [9, 85, Y]];
      reste.forEach(i => bouge(i, place(i)));
      if (de !== null) { passe(.7, de, r, .35); dit(.75, [`Right onto ${L(r)}’s stick!`, `${((n,m)=>n+" "+(+n===1?m:m+"s"))(L(r),'pick')} it off!`]); } else e.push([0, 'porte', r]);
      if (P !== null) passe(ts - .55, P, S, .35);
      dit(ts - .4, [`${L(S)} shoots right away!`, `${L(S)}, right away!`]); tir(ts, S, .2);
    } else if (f.type === 'retour') {
      const T = f.tireur != null && A.includes(f.tireur) ? f.tireur : S; ts = 2.75 + R() * .3; const t1 = ts - .85, p = qui(T).d ? [44, 12 * c] : [58, 20 * c];
      if (T !== S) { bouge(T, p); w[S] = [[0, 72, -9 * c], [t1, 79, -4 * c], [ts, X, Y], [9, 85, Y]]; } else w[S] = [[0, 48, 16 * c], [t1, 62, 13 * c], [ts, X, Y], [9, 86, Y]];
      A.filter(i => !w[i]).forEach(i => bouge(i, place(i)));
      const o = A.find(i => i !== T && i !== S); if (o != null) { e.push([0, 'porte', o]); passe(.75, o, T, .45); dit(0, [`${L(o)} keeps the puck in the offensive zone.`, `${L(o)} looks for ${L(T)}.`]); } else e.push([0, 'porte', T]);
      e.push([t1, 'retour', T, S, .3, .42]); dit(t1, [`Shot by ${L(T)}, the goalie gives up a rebound!`, `${L(T)} shoots… there’s a rebound!`]);
      dit(ts - .1, [`${L(S)} jumps on it!`, `${L(S)} is there!`]); tir(ts, S, .18);
    } else {
      // Enclave, cercle, pointe, déviation : une entrée de zone ou une présence déjà installée
      const mont = !moins && f.type !== 'deviation' && f.type !== 'pointe' && R() < .5, dev = f.type === 'deviation';
      const pS = f.type === 'pointe' ? [X - 2, Y * .95] : dev ? [84, -Y - 4 * c] : f.type === 'cercle' ? [X - 5, Y + 4 * c] : [X - 13, Y - 10 * c];
      const pP = P !== null ? dev && qui(P).d ? [40, 10 * c] : place(P, true) : null;
      const po = reste.map(i => [i, place(i)]), c0 = po.filter(x => x[1][0] < 80).sort((a, b) => (qui(b[0]).d ? 1 : 0) - (qui(a[0]).d ? 1 : 0) + j(1.2))[0]?.[0];
      if (mont) {
        const a = P ?? S; entree = true; ts = 4.5 + R() * .5;
        po.forEach(([i, p]) => montee(i, p, 3.4));
        if (P !== null) { const y = pP[1] || 20 * c; w[P] = [[0, -34, y * .4], [1.7, 20, y * .85], [2.7, 46, y], [ts - .7, Math.max(pP[0], 52), y], [9, 74, y * .8]]; w[S] = [[0, -40, Y * .5 - 8 * c], [1.9, 14, Y * .6 - 6 * c], [ts - .6, X - 12, Y * .9 - 4 * c], [ts, X, Y], [ts + 1.5, cl(X + 6, 0, 86), Y * .8]]; }
        else w[S] = [[0, -34, -6 * c], [1.7, 20, 10 * c], [3, 50, Y + 8 * c], [ts, X, Y], [ts + 1.5, cl(X + 7, 0, 86), Y * .8]];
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

    // Les défenseurs : un carré à court d'un homme, sinon chacun son joueur, les arrières sur ceux du filet
    const def = B.filter(i => !w[i] && !garde[i]);
    if (moins && def.length <= 4) { const net = A.find(i => !qui(i).d && w[i].some(p => p[1] > 80) && i !== S); [...def].sort((a, b) => qui(a).d - qui(b).d).forEach((i, n) => { garde[i] = n === 3 && net != null ? `m${net}` : `b${n}`; }); }
    else { const aM = [...A].sort((a, b) => fin(w[b]) - fin(w[a])), dd = [...def].sort((a, b) => qui(b).d - qui(a).d); dd.forEach((i, n) => { garde[i] = n < aM.length ? `m${aM[n]}` : 'b1'; }); }
    d.sort((a, b) => a[0] - b[0]);
    return { dir, w, e: e.sort((a, b) => a[0] - b[0]), d, ts, entree, garde, A, B, gA: f.g[f.k], gB: f.g[1 - f.k], S, but: f.but, duree: ts + (f.but ? 2.3 : 1.5) };
  }
  const fin = l => l.reduce((m, p) => p[0] <= 5 ? p[1] : m, l[0][1]);

  // Une bagarre ou une mêlée : les couples se battent, les autres regardent, les juges de lignes séparent tout le monde
  function bagarre(f, qui, R, un) {
    const dir = 1, w = {}, garde = {}, A = f.u[0], B = f.u[1], x = f.zone ? 72 * (f.zone === 1 ? -1 : 1) : -20 + R() * 40, y = -12 + R() * 24, d = [], duels = f.duels.map((q, n) => ({ a: q[0], b: q[1], x: x + (n ? 24 * (x > 0 ? -1 : 1) : 0), y: n ? -y - 10 : y }));
    const mele = (f.mele || []).filter(i => !duels.some(q => q.a === i || q.b === i)), tous = [...A, ...B];
    tous.forEach((i, n) => { const z = duels.find(q => q.a === i || q.b === i), a = n / tous.length * 6.28 + .3; if (z) garde[i] = 'duel'; else if (mele.includes(i)) garde[i] = 'mele'; else w[i] = [[0, cl(x + Math.cos(a) * 42, -90, 90), Math.sin(a) * 32], [2, cl(x + Math.cos(a) * 25, -90, 90), cl(y + Math.sin(a) * 21, -37, 37)], [9, cl(x + Math.cos(a) * 24, -90, 90), cl(y + Math.sin(a) * 20, -37, 37)]]; });
    const L = i => qui(i).l;
    if (mele.length) d.push([0, un(['Pushing and shoving in front of the net!', 'A scrum around the goalie!', 'Nobody wants to let go in front of the net.'])]); else if (duels[0]) d.push([0, un(['The gloves are off!', `${L(duels[0].a)} and ${L(duels[0].b)} had been looking for each other for a while.`, 'They drop the gloves!'])]);
    if (duels[0]) d.push([1.6, `${L(duels[0].a)} over ${L(duels[0].b)}.`]);
    if (duels[1]) d.push([2.6, `A second fight: ${L(duels[1].a)} against ${L(duels[1].b)}!`]);
    d.push([3.6, 'The linesmen step in.']);
    return { dir, w, e: [], d, ts: 99, garde, A, B, gA: f.g[0], gB: f.g[1], duels, mele, centre: { x: mele.length ? (x > 0 ? 80 : -80) : x, y: mele.length ? 5 : y }, combat: true, duree: 5.2 };
  }

  /* ---------- Le mouvement ---------- */
  function chemin(w, t) {
    let i = 0; while (i < w.length - 1 && w[i + 1][0] <= t) i++;
    if (i >= w.length - 1) return { x: w.at(-1)[1], y: w.at(-1)[2] };
    const a = w[i], b = w[i + 1], p = w[i - 1], n = w[i + 2], h = b[0] - a[0], u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u;
    const f = k => { const m1 = p ? (b[k] - p[k]) / (b[0] - p[0]) * h : b[k] - a[k], m2 = n ? (n[k] - a[k]) / (n[0] - a[0]) * h : b[k] - a[k]; return (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * b[k] + (u3 - u2) * m2; };
    return { x: f(1), y: f(2) };
  }
  function scene(sc) {
    const P = {}, z = { T: 0, P, sc, but: null, fin: false, trace: [], entre: !sc.entree, dit: '' };
    const poser = (i, q, r) => { const o = P[i] = { id: i, q, r, x: 0, y: 0, vx: 0, vy: 0, a: q ? Math.PI : 0 }; if (Array.isArray(r)) { const a = chemin(r, 0), b = chemin(r, .1); Object.assign(o, a, { vx: (b.x - a.x) * 10, vy: (b.y - a.y) * 10 }); } return o; };
    for (const [q, l] of [[0, sc.A], [1, sc.B]]) for (const i of l) poser(i, q, sc.w[i] || sc.garde[i]);
    if (sc.gA != null) Object.assign(poser(sc.gA, 0, 'g'), { x: -85 }); if (sc.gB != null) Object.assign(poser(sc.gB, 1, 'g'), { x: 85 });
    if (sc.combat) { sc.duels.forEach(q => { Object.assign(P[q.a], { x: q.x - 22, y: q.y + 6 }); Object.assign(P[q.b], { x: q.x + 22, y: q.y - 6 }); }); sc.mele.forEach((i, n) => Object.assign(P[i], { x: sc.centre.x - Math.sign(sc.centre.x) * (6 + 5 * n), y: sc.centre.y + (n % 2 ? 9 : -7) })); for (const n of [0, 1]) Object.assign(poser(`j${n}`, 2, 'juge'), { x: cl(sc.centre.x + (n ? 40 : -40), -84, 84), y: n ? 28 : -28 }); }
    const c0 = sc.e[0] ? P[sc.e[0][2]] : { x: sc.centre.x, y: sc.centre.y - 8, a: 0 }; z.puck = { x: c0.x + 4, y: c0.y };
    // Chaque défenseur part déjà entre son joueur et le filet
    for (const o of Object.values(P)) if (typeof o.r === 'string' && !'g juge duel mele'.includes(o.r)) { const c = cible(z, o); o.x = c.x; o.y = c.y; if (o.r[0] === 'm') { const m = P[o.r.slice(1)]; o.vx = m.vx * .8; o.vy = m.vy * .8; } if (o.r === 'chasse') { const n = sc.B.indexOf(o.id); o.x = P[sc.S].x + (n % 2 ? -12 : 6) - 4 * n; o.y = -26 + 13 * n; } }
    return z;
  }
  function cible(z, p) {
    const { sc, P, puck, T, but } = z, f = { x: p.q ? 89 : -89, y: 0 }, s = Math.sign(f.x);
    if (sc.combat) {
      if (p.r === 'juge') { const n = +p.id[1], q = sc.duels[n % (sc.duels.length || 1)] || sc.centre; return T < 1.6 ? { x: p.x, y: p.y, v: 5 } : T < 3.4 ? { x: q.x + (n ? 11 : -11), y: q.y + 9, v: 24 } : { x: q.x + (n && sc.duels.length < 2 ? 3 : 0), y: q.y + (n ? 2 : -2), v: 14 }; }
      if (p.r === 'duel') { const q = sc.duels.find(q => q.a === p.id || q.b === p.id), g = q.a === p.id ? -1 : 1; if (T > 3.7) return { x: q.x + g * 13, y: q.y + g * 4, v: 9 }; const a = T * 1.5, r = T < 1 ? 5.5 : 4 + Math.sin(T * 13 + g) * .9; return { x: q.x + g * Math.cos(a) * r, y: q.y + g * Math.sin(a) * r, v: 32 }; }
      if (p.r === 'mele') { const n = sc.mele.indexOf(p.id), a = n * 2.4 + T * .5; return { x: sc.centre.x - s * 0 + Math.cos(a) * (T > 3.7 ? 13 : 6) + Math.sin(T * 9 + n) * 1.2, y: sc.centre.y + Math.sin(a) * (T > 3.7 ? 12 : 6) + Math.cos(T * 8 + n) * 1.2, v: 16 }; }
    }
    if (but) {
      if (!p.q && p.r !== 'g') { const m = P[sc.S], d = T - but.t; if (p === m) return { x: cl(but.x + 6, -88, 84), y: but.y < 0 ? -27 : 27, v: 18 }; const n = sc.A.indexOf(p.id); return d < .25 ? { x: p.x, y: p.y, v: 8 } : { x: m.x + Math.cos(n * 1.35 + .4) * 8.5, y: cl(m.y + Math.sin(n * 1.35 + .4) * 8.5, -37, 37), v: 23 }; }
      return p.r === 'g' ? { x: p.x, y: p.y, v: 0 } : { x: p.x + p.vx * .4, y: p.y + p.vy * .4, v: 7 };
    }
    if (Array.isArray(p.r)) { const c = chemin(p.r, T + .13); if (!p.q && !z.entre && p.id !== z.porteur) c.x = Math.min(c.x, 21); return { ...c, v: 35 }; }
    if (p.r === 'g') { const a = Math.atan2(puck.y, Math.max(4, Math.abs(f.x - puck.x))); return { x: f.x - s * Math.cos(a) * 5, y: cl(Math.sin(a) * 5.6, -4.2, 4.2), v: sc.but ? (T > sc.ts - .7 ? 3.2 : 8) : 12 }; }
    if (p.r[0] === 'b') { const n = +p.r[1], h = n < 2, c = n % 2 ? 1 : -1, px = Math.abs(puck.x), pr = puck.y * c > 6; return { x: s * ((h ? 50 : 73) + (px - 55) * .14 - (h && pr && px < 62 ? 3 : 0)), y: c * (h ? 11 : 8) + puck.y * (h ? .36 : .24), v: 23 }; }
    if (p.r === 'entre') { const [a, b] = sc.garde.duo.map(i => P[i]); return { x: Math.min(84, Math.max(a.x, b.x) + (T > sc.ts - 1 ? 5 : 11)), y: lerp(a.y, b.y, .4), v: 26 }; }
    if (p.r === 'chasse') { const m = P[sc.S], n = sc.B.indexOf(p.id); return { x: m.x - 11 - n * 7, y: m.y + (n % 2 ? 1 : -1) * (4 + n * 4), v: 28 }; }
    const m = P[p.r.slice(1)], a = dst(m, f), u = cl(14 / a, 0, .62) * (m.id === sc.S ? .8 : 1); return { x: lerp(m.x + m.vx * .1, f.x, u), y: lerp(m.y + m.vy * .1, f.y, u), v: m.id === sc.S && T > sc.ts - .9 ? 19 : 29 };
  }
  function pas(z, dt) {
    const { sc, P, puck } = z, l = Object.values(P); z.T += dt; const T = z.T;
    for (const p of l) {
      const c = cible(z, p); let x = (c.x - p.x) * 5, y = (c.y - p.y) * 5; const v = Math.hypot(x, y); if (v > c.v) { x *= c.v / v; y *= c.v / v; }
      const ac = (p.r === 'g' ? 60 : p.r === 'duel' ? 190 : 82) * dt; let dx = x - p.vx, dy = y - p.vy; const a = Math.hypot(dx, dy); if (a > ac) { dx *= ac / a; dy *= ac / a; } p.vx += dx; p.vy += dy;
    }
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
      const a = l[i], b = l[j], d = dst(a, b) || .1, m = sc.combat ? 7 : a.q === b.q ? 9 : 8.2; if (d >= m) continue;
      const k = (m - d) * .5 * Math.min(1, dt * 14), x = (a.x - b.x) / d, y = (a.y - b.y) / d, ga = a.r === 'g' ? 0 : b.r === 'g' ? 2 : 1, gb = 2 - ga; a.x += x * k * ga; a.y += y * k * ga; b.x -= x * k * gb; b.y -= y * k * gb;
    }
    for (const p of l) {
      p.x = cl(p.x + p.vx * dt, -96, 96); p.y = cl(p.y + p.vy * dt, -38.5, 38.5);
      p.pas = (p.pas || p.id * 1.7) + Math.hypot(p.vx, p.vy) * dt * .32;
      const vers = sc.combat ? sc.duels.find(q => q.a === p.id || q.b === p.id) || sc.centre : puck, h = Math.hypot(p.vx, p.vy) > 6 && p.r !== 'duel' && p.r !== 'g' && !(p.q && !z.but && p.vx > 0 && p.id !== z.porteur && puck.x < p.x - 6) ? Math.atan2(p.vy, p.vx) : Math.atan2(vers.y - p.y, vers.x - p.x); let d = h - p.a; d = Math.atan2(Math.sin(d), Math.cos(d)); p.a += d * Math.min(1, dt * 7);
    }
    for (const x of sc.d) if (x[0] <= T) z.dit = x[1];
    if (T >= sc.duree) z.fin = true;
    if (sc.combat) return;
    let n = 0; sc.e.forEach((x, i) => { if (x[0] <= T) n = i; }); const e = sc.e[n];
    const baton = p => ({ x: p.x + Math.cos(p.a) * 5 + Math.cos(p.a + 1.57) * Math.sin(T * 7) * 1.1, y: p.y + Math.sin(p.a) * 5 + Math.sin(p.a + 1.57) * Math.sin(T * 7) * 1.1 });
    const colle = (q, k) => { puck.x += (q.x - puck.x) * k; puck.y += (q.y - puck.y) * k; };
    if (z.n !== n) { z.n = n; z.de = { x: puck.x, y: puck.y }; }
    if (z.but) { /* la rondelle reste au fond du filet */ }
    else if (e[1] === 'porte') { z.porteur = e[2]; colle(baton(P[e[2]]), Math.min(1, dt * 16)); }
    else {
      const u = (T - e[0]) / e[4], va = q => { puck.x = lerp(z.de.x, q.x, u); puck.y = lerp(z.de.y, q.y, u); };
      if (e[1] === 'passe') { z.porteur = e[3]; const r = baton(P[e[3]]); u < 1 ? va(r) : colle(r, Math.min(1, dt * 18)); }
      else if (e[1] === 'retour') { const G = P[sc.gB], q = G ? { x: G.x - 3, y: G.y } : { x: 84, y: 0 }; z.porteur = e[3]; if (u < 1) va(q); else { const v = Math.min(1, (T - e[0] - e[4]) / e[5]), r = baton(P[e[3]]); puck.x = lerp(q.x, r.x, v); puck.y = lerp(q.y, r.y, v); } }
      else {
        const G = P[sc.gB]; z.tirDe ||= { x: z.de.x, y: z.de.y }; z.vise ||= { x: 90.6, y: G ? (G.y > 0 ? -2.2 : 2.2) : 0 };
        if (e[3] === 'but') { if (u < 1) va(z.vise); else z.but = { t: T, x: P[sc.S].x, y: P[sc.S].y }; }
        else { const q = G ? { x: G.x - 2.5, y: G.y } : { x: 86, y: 5 }; u < 1 ? va(q) : colle(q, 1); if (u >= 1) z.arret = true; }
      }
    }
    if (puck.x > 25) z.entre = true;
    z.trace.push([puck.x, puck.y]); if (z.trace.length > 16) z.trace.shift();
  }

  /* ---------- Le dessin ----------
     o = { toile, moi: le club du DG (0 ou 1), couleurs: [,], num(i), dit(texte), fin(), logo } */
  function jouer(f, qui, o) {
    const sc = scenario(f, qui), z = scene(sc), cv = o.toile, g = cv.getContext('2d'); let cam = null, der = 0, arr = false, pause = false, req = 0, dernierDit = '';
    const club = q => sc.combat ? q : q ? 1 - f.k : f.k, D = sc.dir;
    const large = () => cv.clientWidth > 520 ? 206 : 128;
    const visee = () => { const L = large() / 2; if (L >= 103) return 0; const x = sc.combat ? sc.centre.x : z.but ? lerp(z.puck.x, z.P[sc.S].x, .6) : z.puck.x; return cl(x * D, -103 + L, 103 - L); };
    function dessine() {
      const w = cv.clientWidth, r = Math.min(2.5, devicePixelRatio || 1), L = large(), e = w / L, h = Math.round(91 * e); if (!w) return;
      if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); cv.style.height = `${h}px`; }
      g.setTransform(r * e, 0, 0, r * e, (L / 2 - (L >= 206 ? 0 : cam)) * r * e, 45.5 * r * e); g.fillStyle = '#10151b'; g.fillRect(-140, -50, 280, 100);
      const bord = () => { g.beginPath(); g.roundRect(-101, -43.5, 202, 87, 27); }, ce = (x, y, R, c, p) => { g.beginPath(); g.arc(x, y, R, 0, 7); if (p) { g.fillStyle = c; g.fill(); } else { g.strokeStyle = c; g.lineWidth = .5; g.stroke(); } }, li = (x, c, l) => { g.fillStyle = c; g.fillRect(x - l / 2, -44, l, 88); };
      const air = o.dehors;
      if (air) { g.fillStyle = air.temp <= 1 ? '#dfe8ef' : '#2f6b3c'; g.fillRect(-140, -50, 280, 100); g.fillStyle = air.temp <= 1 ? '#cfdbe4' : '#37794a'; for (let x = -130; x < 140; x += 40) g.fillRect(x, -50, 20, 100); }
      bord(); g.fillStyle = air ? '#cbe4f2' : '#f4f8fa'; g.fill(); g.save(); g.clip();
      if (air) { g.strokeStyle = '#ffffffb0'; g.lineWidth = .7; for (let n = 0; n < 9; n++) { const x = -92 + n * 21, y = (n * 47) % 70 - 35; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 16, y + (n % 2 ? 14 : -14), x + 38, y + 4); g.stroke(); } }
      li(-89, '#d65a63', .6); li(89, '#d65a63', .6); li(-25, '#4a78c4', 1.6); li(25, '#4a78c4', 1.6); li(0, '#d65a63', 1.6); ce(0, 0, 15, '#4a78c4');
      if (o.logo?.complete && o.logo.naturalWidth) { g.globalAlpha = .55; g.drawImage(o.logo, -13, -13, 26, 26); g.globalAlpha = 1; }
      for (const x of [-69, 69]) for (const y of [-22, 22]) { ce(x, y, 15, '#dd8d93'); ce(x, y, 1, '#d65a63', 1); } for (const x of [-20, 20]) for (const y of [-22, 22]) ce(x, y, 1, '#d65a63', 1);
      for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 89, 0, 6, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2); g.fillStyle = '#bfe0f3'; g.fill(); g.strokeStyle = '#d65a63'; g.lineWidth = .5; g.stroke(); g.beginPath(); g.roundRect(s > 0 ? 89 : -92.6, -3.2, 3.6, 6.4, 1.2); g.fillStyle = z.but && s === D && Math.floor(z.T * 6) % 2 ? '#ffd27a' : '#e3e8ec'; g.fill(); g.strokeStyle = '#b3202c'; g.lineWidth = .9; g.stroke(); }
      g.restore(); bord(); g.strokeStyle = air ? '#8a5a34' : '#c9d6dc'; g.lineWidth = air ? 2.2 : 1.6; g.stroke(); g.lineCap = 'round';
      for (let i = 1; i < z.trace.length; i++) { const a = z.trace[i - 1], b = z.trace[i]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < .75) continue; g.strokeStyle = `rgba(20,24,30,${i / z.trace.length * .45})`; g.lineWidth = 1.1; g.beginPath(); g.moveTo(a[0] * D, a[1] * D); g.lineTo(b[0] * D, b[1] * D); g.stroke(); }
      const R = L >= 206 ? 3.7 : 4.1;
      // Les coups de patin marquent la glace derrière ceux qui vont vite
      if (!sc.combat) for (const p of Object.values(z.P)) { const v = Math.hypot(p.vx, p.vy); if (v < 14 || p.r === 'g') continue; const ux = p.vx / v, uy = p.vy / v, n = Math.min(7, v * .24); g.strokeStyle = '#7f97a670'; g.lineWidth = .45; for (const s of [-1.5, 1.5]) { g.beginPath(); g.moveTo((p.x - ux * 3.4 - uy * s) * D, (p.y - uy * 3.4 + ux * s) * D); g.lineTo((p.x - ux * (3.4 + n) - uy * s * 1.25) * D, (p.y - uy * (3.4 + n) + ux * s * 1.25) * D); g.stroke(); } }
      for (const p of Object.values(z.P).sort((a, b) => a.y * D - b.y * D)) {
        const vit = Math.hypot(p.vx, p.vy), libre = !sc.combat && p.r !== 'g' && vit > 3, bal = libre ? Math.sin(p.pas) * Math.min(1, vit / 22) : 0, arme = !sc.combat && p.id === sc.S ? z.T < sc.ts - .34 ? 0 : z.T < sc.ts ? -1.15 * Math.min(1, (z.T - sc.ts + .34) / .22) : z.T < sc.ts + .5 ? .7 * (1 - (z.T - sc.ts) / .5) : 0 : 0;
        const x = (p.x - p.vy / (vit || 1) * bal * .75) * D, y = (p.y + p.vx / (vit || 1) * bal * .75) * D, a = p.a + bal * .16 + arme + (D < 0 ? Math.PI : 0), gd = p.r === 'g', q = club(p.q), mien = q === o.moi, c = o.couleurs[q];
        g.fillStyle = '#0002'; g.beginPath(); g.ellipse(x + .5, y + 1.1, R, R * .92, 0, 0, 7); g.fill();
        if (p.r === 'juge') { g.save(); g.beginPath(); g.arc(x, y, R * .92, 0, 7); g.fillStyle = '#fff'; g.fill(); g.clip(); g.fillStyle = '#15181d'; for (let n = -4; n < 5; n += 2) g.fillRect(x + n - .5, y - 5, 1, 10); g.restore(); ce(x, y, R * .92, '#15181d'); continue; }
        if (p.r !== 'duel') { g.strokeStyle = '#2b2118'; g.lineWidth = .75; g.beginPath(); g.moveTo(x + Math.cos(a + .45) * R * .8, y + Math.sin(a + .45) * R * .8); const ex = x + Math.cos(a) * 6, ey = y + Math.sin(a) * 6; g.lineTo(ex, ey); g.lineTo(ex - Math.sin(a) * 1.7, ey + Math.cos(a) * 1.7); g.stroke(); }
        else for (const n of [-1, 1]) { const m = z.T > 1 && z.T < 3.6 ? 1.6 * Math.max(0, Math.sin(z.T * 14 + n * 1.6 + p.q)) : 0; ce(x + Math.cos(a + n * .6) * (R + m), y + Math.sin(a + n * .6) * (R + m), 1.2, '#e8c39e', 1); }
        g.beginPath(); if (gd) g.roundRect(x - R * .95, y - R * 1.05, R * 1.9, R * 2.1, 1.5); else g.arc(x, y, R, 0, 7);
        g.fillStyle = mien ? c : '#fff'; g.fill(); g.strokeStyle = mien ? '#fff' : c; g.lineWidth = mien ? .6 : 1.1; g.stroke();
        if (z.but && p.id === sc.S || p.r === 'duel') { g.beginPath(); g.arc(x, y, R + 1.6, 0, 7); g.strokeStyle = '#d8a34a'; g.lineWidth = 1; if (p.r !== 'duel') g.stroke(); }
        g.fillStyle = mien ? '#fff' : c; g.font = `700 ${R * 1.12}px "IBM Plex Sans Condensed","Arial Narrow",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.num(p.id), x, y + .25);
      }
      if (!sc.combat) { ce(z.puck.x * D, z.puck.y * D, 1.35, '#0c0e11', 1); g.strokeStyle = '#fff'; g.lineWidth = .35; g.stroke(); }
      // La neige tombe devant tout le monde, sans cacher les numéros
      if (air?.neige) for (let n = 0; n < 46; n++) { const x = -103 + (n * 53 + z.T * (3 + n % 3)) % 206, y = -46 + (n * 31 + z.T * (9 + n % 5 * 2)) % 92; g.beginPath(); g.arc(x, y, .45 + n % 4 * .13, 0, 7); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#7fa6bf90'; g.lineWidth = .2; g.stroke(); }
    }
    function boucle(t) {
      if (arr) return; let r = der ? Math.min(.05, (t - der) / 1000) : 0; der = t;
      if (!pause) { cam ??= visee(); while (r > 0) { const d = Math.min(1 / 120, r); pas(z, d); cam += (visee() - cam) * Math.min(1, d * (z.but ? 2 : 3.2)); r -= d; } }
      cam ??= visee(); dessine(); if (z.dit !== dernierDit) o.dit(dernierDit = z.dit);
      if (z.fin) { arr = true; return o.fin(); } req = requestAnimationFrame(boucle);
    }
    // Le premier dessin tout de suite : la hauteur ne saute pas
    pas(z, 1 / 120); cam = visee(); dessine(); o.dit(dernierDit = z.dit);
    req = requestAnimationFrame(boucle);
    return { arreter() { arr = true; cancelAnimationFrame(req); }, pauser(x) { pause = x; }, z };
  }
  return { scenario, scene, pas, jouer };
})();
if (typeof module !== 'undefined') module.exports = Anime;
