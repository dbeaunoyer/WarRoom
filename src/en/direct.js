/* Fabriqué par outils/anglais.js à partir de src/direct.js : ne pas modifier ici. */
/* Le match en continu : entre les buts, les vrais trios patinent, se passent la rondelle et changent au banc.
   Le moteur a déjà tranché ; il donne, tranche par tranche, qui est sur la glace, qui a la rondelle et dans quelle zone, et les tirs.
   Ici on relie ces points par du jeu plausible. Le chrono court plus vite que les patins, et ralentit quand une chance se dessine.
   Repère de la patinoire : le local (0) attaque vers la droite. « att » = le même repère vu par le club qui attaque. */
const Direct = (() => {
  const Co = typeof Bonshommes !== 'undefined' ? Bonshommes : require('./bonshommes.js'), Ph = typeof Physique !== 'undefined' ? Physique : require('./physique.js');
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, u) => a + (b - a) * u, dst = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), CORPS = 9.5, TRANCHE = .52, SPECIALE = 1.25; // secondes de film pour vingt secondes de match ; plus lent quand un club est à court d'un homme
  const hasard = g => { let r = g % 2147483646 + 1; for (let i = 0; i < 4; i++) r = r * 16807 % 2147483647; return () => (r = r * 16807 % 2147483647) / 2147483647; };
  const segment = (p, a, b) => { const x = b.x - a.x, y = b.y - a.y, u = cl(((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y || 1), 0, 1); return { u, d: Math.hypot(p.x - a.x - x * u, p.y - a.y - y * u) }; };

  /* o = { qui(i), suivant() : la prochaine tranche ou null à la fin de la période, per, graine, permuter(k, entre, sort) }
     tranche = { t, u: [cinq, cinq], g: [gardiens], k, z: 'D' 'N' 'O' vue par k, tirs: [{ k, type, x, y, sh, pass, but, fort }], but: bool } */
  function creer(o) {
    const R = hasard(o.graine || 7), P = {}, sc = { dir: 1, direct: true, qui: o.qui, per: o.per, e: [], d: [], tirs: [], arrets: [], garde: {}, A: [], B: [], ts: 99, place: { x: 60, y: 0 }, S: null, libre: 0 };
    const z = { T: 0, P, sc, but: null, fin: false, trace: [], dit: '', reel: 0, jeu: 0, coupe: 0, puck: { x: 0, y: 0, vx: 0, vy: 0 }, porteur: null, K: 0 }, eq = [[], []], roles = {}, sortie = {}, attente = [];
    let tr = o.suivant(), chrono = 0, file = [], but = null, vol = null, prochain = 1.6, mode = 'mise', t0 = 0, dernierChg = 0, derK = 0, tK = 0, plan = null, garde = null, cote = 1, tours = 0, tirFait = -9, mec = null, dernierCoup = 0, saute = false; const coups = [], box = [[], []], gOut = [null, null], n9 = k => tr?.n?.[k] ?? eq[k].length, plus = k => cl(eq[k].length - eq[1 - k].length, -2, 2) - (gOut[k] ? 1 : 0) + (gOut[1 - k] ? 1 : 0), debout = i => P[i] && !P[i].chute && !sortie[i];
    z.jeu = tr?.t ?? 0; // on peut embarquer en pleine période : l'horloge part de là
    let parle = 0; const dire = t => { if (z.T - parle < 2.2) return; parle = z.T; z.dit = t; }, s = q => q ? -1 : 1, pk = z.puck, att = (k, p) => ({ x: p.x * s(k), y: p.y * s(k) }), nom = i => o.qui(i).l;
    const poser = (i, q, r, x, y) => P[i] = { id: i, q, r, x, y, vx: 0, vy: 0, a: q ? Math.PI : 0, eq: 1, ph: q === 2 ? Ph.profil() : Ph.profil({ ...o.qui(i), g: r === 'g', per: o.per, id: i }) };
    // Chacun sa place : deux défenseurs, le meilleur aux mises au jeu au centre, les ailiers de chaque côté
    function placer(k, l) { const d = l.filter(i => o.qui(i).d), f = l.filter(i => !o.qui(i).d); const nd = Math.min(2, l.length - 1); while (d.length > nd) f.push(d.pop()); while (d.length < nd && f.length > l.length - nd) d.push(f.pop()); const r = ['D-', 'D+'], a = f.length === 2 ? ['C', 'A+'] : ['C', 'A-', 'A+', 'X']; d.forEach((i, n) => roles[i] = r[n]); f.forEach((i, n) => roles[i] = a[n] || 'C'); eq[k] = [...l]; }
    // Les places à la mise au jeu, dans le repère du club : au centre, ou dans une zone (x < 0 : il défend)
    function place(r, X, Y) { const c = Y < 0 ? -1 : 1, q = r === 'A-' ? -1 : 1; if (r === 'C') return [X - 5.2, Y]; if (!X) return { 'A-': [-6, -17], 'A+': [-6, 17], 'D-': [-22, -10], 'D+': [-22, 10], X: [-15, 0] }[r];
      if (r === 'X') return [X - 13, Y - 11 * c]; if (r[0] === 'A') return [X - 6, cl(Y + 16 * q, -37, 37)]; const e = (r === 'D-' ? -1 : 1) === c; return X < 0 ? e ? [X - 14, Y + 4 * c] : [X + 2, Y - 24 * c] : e ? [X - 33, Y + 3 * c] : [X - 30, Y - 17 * c]; }
    const PORTE = k => ({ x: (k ? -1 : 1) * 24, y: -38.2 }), CACHOT = k => ({ x: (k ? -1 : 1) * 14, y: 38.2 });
    function engager() { // la mise au jeu, avec les joueurs de la tranche en cours
      const X = tr.lieu?.x || 0, Y = tr.lieu?.y || 0; z.siffle = null; mec = null; saute = false; coups.length = 0;
      for (const i of Object.keys(P)) if (P[i].r !== 'juge') { if (!tr.u.flat().includes(+i) && !tr.g.includes(+i)) { delete P[i]; } } for (const i in sortie) delete sortie[i];
      for (const k of [0, 1]) { box[k] = [...(tr.box?.[k] || [])]; const part = eq[k].filter(j => !tr.u[k].includes(j) && !box[k].includes(j)); for (const i of tr.u[k]) if (!eq[k].includes(i) && part.length) o.permuter?.(k, i, part.shift()); placer(k, tr.u[k]); for (const i of tr.u[k]) { const m = place(roles[i], X * s(k), Y * s(k)); poser(i, k, roles[i], m[0] * s(k), m[1] * s(k)); } gOut[k] = tr.g[k] == null ? 1 : null; if (tr.g[k] != null) poser(tr.g[k], k, 'g', -84 * s(k), 0); }
      o.cachot?.(box); if (!P.j0) { poser('j0', 2, 'juge', X, Y - 10); poser('j1', 2, 'juge', -25, 38); poser('j2', 2, 'juge', 17, -37); } const jy = Y > 0 ? Y - 10 : Y < 0 ? Y + 10 : -10; Object.assign(P.j0, { x: X, y: jy, vx: 0, vy: 0, a: jy < Y ? Math.PI / 2 : -Math.PI / 2 }); Object.assign(P.j1, { x: X ? Math.sign(X) * 25 : -25, y: Y > 0 ? -38 : 38 }); Object.assign(P.j2, X ? { x: Math.sign(X) * 50, y: Y > 0 ? -33 : 33 } : { x: 17, y: 37 });
      for (const p of Object.values(P)) { delete p.o; p.chute = null; } Object.assign(pk, { x: X, y: lerp(jy, Y, .46), vx: 0, vy: 0 }); z.trace.length = 0; z.but = null; z.arret = false; z.porteur = null; z.impact = null; sc.ts = 99; sc.tirs.length = sc.arrets.length = 0; mode = 'mise'; t0 = z.T; z.mise = { x: X, y: Y, j: jy }; vol = null; plan = null; but = null; garde = null; z.K = tr.k; dernierChg = tK = dernierCoup = z.T;
      sc.gA = tr.g[0]; sc.gB = tr.g[1]; recevoir(); cote = Y * s(tr.k) < 0 ? -1 : 1;
    }
    // Une tranche arrive : ses tirs, ses mises en échec, et ceux qui sortent du cachot
    function recevoir() {
      for (const c of tr.coups || []) if (coups.length < 3) coups.push({ ...c, lim: z.T + 5 });
      const gros = tr.tirs.find(x => x.but) || tr.tirs.find(x => x.fort); if (gros) { but = gros; plan = null; attente.length = 0; z.etire = z.T; } else for (const x of tr.tirs) { if (!attente.length && z.T - tirFait > 6) attente.push({ ...x, lim: z.T + 2.6 }); }
    }
    function suite() { chrono = 0; const q = o.suivant(); if (q) { tr = q; z.jeu = tr.t; return true; } tr = null; if (o.finPeriode?.() === false) { z.fin = true; z.coupe = 1; } else { mode = 'sirene'; t0 = z.T; z.porteur = null; vol = null; z.dit = 'End of the period.'; } return false; }
    // Le sifflet : une punition, un gardien qui garde la rondelle ou une mêlée. Le jeu s'arrête, puis on reprend par une mise au jeu
    function siffler(pens, mot) { z.siffle = { t: z.T, pens: pens?.length ? pens : null }; mode = 'sifflet'; t0 = z.T; mec = null; plan = null; for (const e of pens || []) { const p = P[e.i]; if (p) { p.puni = e.k; delete sortie[e.i]; if (z.porteur === e.i) z.porteur = null; } } const e = pens?.[0]; z.dit = e ? `${nom(e.i)}, ${e.min} min: ${e.motif}.` : mot; parle = z.T; if (o.siffle?.(pens) && pens?.length) z.siffle.plan = pens[0]; }
    // Le chrono du match : une tranche de vingt secondes à la fois, et il s'arrête presque quand une chance doit se montrer
    function temps(dt) {
      if (z.but || mode !== 'jeu' || !tr) return; const v = but ? 1.6 : 20 / (eq[0].length !== eq[1].length || gOut[0] || gOut[1] ? SPECIALE : TRANCHE); z.jeu = Math.min(tr.t + 20, z.jeu + v * dt); chrono += v * dt; if (chrono < 20 || but || mec || vol?.tir || z.arret) return;
      if (tr.pens?.length) return siffler(tr.pens); if (tr.bref) return siffler(null, 'Play is stopped.'); if (!suite()) return; if (tr.lieu) { siffler(null, 'Play is stopped.'); z.siffle.deja = true; return; } recevoir();
      for (const k of [0, 1]) { const l = tr.box?.[k] || []; // La punition est finie : il saute sur la glace
        for (const i of box[k].filter(i => !l.includes(i))) if (eq[k].length < tr.u[k].length && !P[i]) { const c = CACHOT(k); eq[k].push(i); placer(k, eq[k]); const p = poser(i, k, roles[i], c.x, c.y); p.a = -Math.PI / 2; p.vy = -12; dire(`${nom(i)} is out of the penalty box.`); }
        if (box[k].length !== l.length) { box[k] = [...l]; o.cachot?.(box); }
        const G = eq[k].g ?? null; if (tr.g[k] == null && !gOut[k]) { gOut[k] = Object.values(P).find(p => p.r === 'g' && p.q === k)?.id ?? 1; z.dit = 'The goalie heads to the bench: six skaters!'; parle = z.T; } else if (tr.g[k] != null && gOut[k]) { if (!P[tr.g[k]]) poser(tr.g[k], k, 'g', 24 * s(k), -37); gOut[k] = null; }
        else if (tr.g[k] != null && !P[tr.g[k]]) { const w = Object.values(P).find(p => p.r === 'g' && p.q === k); if (w) { delete P[w.id]; Object.assign(poser(tr.g[k], k, 'g', w.x, w.y), { a: w.a }); } } }
      sc.gA = tr.g[0]; sc.gB = tr.g[1];
      const gros = but; if (gros) { if (!gros.u[but.k].every(i => eq[but.k].includes(i))) changer(but.k, true); } for (const k of [0, 1]) if (eq[k].length !== tr.u[k].length) changer(k); if (!gros && z.T - dernierChg > 9) { const k = (derK ^= 1); if (att(k, pk).x > 10) changer(k); else derK ^= 1; }
    }
    // Le changement : ceux qui sortent filent au banc, et les autres sautent sur la glace quand ils y arrivent
    function changer(k, tous) { const veut = tous && but ? but.u[k] : tr.u[k], sort = eq[k].filter(i => !veut.includes(i) && !sortie[i]), entre = veut.filter(i => !eq[k].includes(i) && !Object.values(sortie).some(x => x.i === i)); if (!sort.length && !entre.length) return; dernierChg = z.T;
      // Un défenseur pour un défenseur, un avant pour un avant
      sort.sort((a, b) => (z.porteur === a) - (z.porteur === b)).forEach((i, n) => { const d = o.qui(i).d, j = entre.findIndex(e => o.qui(e).d === d), e = entre.splice(Math.max(0, j), 1)[0]; if (e != null || eq[k].length - Object.values(sortie).filter(x => x.k === k && x.i == null).length > veut.length) sortie[i] = { i: e ?? null, t: z.T + n * .28, k }; });
      for (const i of entre) if (eq[k].length + 0 < veut.length && !P[i]) { const q = PORTE(k); eq[k].push(i); placer(k, eq[k]); const p = poser(i, k, roles[i], q.x + eq[k].length * 2 - 9, q.y); p.a = Math.PI / 2; p.vy = 10; } }
    function sauter() {
      for (const i of Object.keys(sortie)) { const p = P[i], x = sortie[i]; if (!p || p.chute || z.porteur === +i || p.y > -34.5 || Math.abs(Math.abs(p.x) - 24) > 15) continue; const r = roles[i]; delete P[i]; delete roles[i]; delete sortie[i]; if (x.i == null) { eq[x.k] = eq[x.k].filter(j => j !== +i); placer(x.k, eq[x.k]); continue; } const n = poser(x.i, x.k, r, p.x, -38.2); n.a = Math.PI / 2; n.vy = 9; roles[x.i] = r; eq[x.k] = eq[x.k].map(j => j === +i ? x.i : j); o.permuter?.(x.k, x.i, +i); }
      for (const k of [0, 1]) { const g = P[gOut[k]]; if (g && g.r === 'g' && g.y < -34) delete P[g.id]; }
    }

    /* ---------- Où aller ---------- dans le repère de son club : son filet à -89, l'autre à 89 */
    function attaque(p, r, a) { // son club a la rondelle
      const c = a.y < -2 ? -1 : a.y > 2 ? 1 : cote, y = r[1] === '-' ? -1 : 1, w = Math.sin(z.T * .9 + p.id) * 3, fort = y === c, n = plus(p.q);
      // En avantage, un arrière au centre, un homme de chaque côté, un dans l'enclave et un devant le filet
      if (a.x >= 27 && n > 0 && r !== 'X' && eq[p.q].length < 6) { const q4 = eq[p.q].length === 4; return { 'D-': [36, 7 * c + w], 'D+': [56 + w, 25], 'A-': [57 - w, -25], C: [62, -3 * c + w], 'A+': q4 ? [57 - w, -25] : [81, 5 * -c] }[r]; }
      if (r === 'X') return a.x < 27 ? [a.x + 6, 15 * c] : [80, -7 * c];
      if (a.x < -32) return r[0] === 'D' ? fort ? [cl(a.x - 6, -84, -50), 15 * c] : [-74, 12 * y] : r === 'C' ? [cl(a.x + 20, -62, -34), -4 * c + w] : fort ? [cl(a.x + 27, -52, -24), 33 * y] : [cl(a.x + 42, -44, -2), 18 * y + w];
      if (a.x < 27) return r[0] === 'D' ? [a.x - (fort ? 24 : 30), 14 * y] : r === 'C' ? [a.x + 5, -9 * c + w] : [a.x + 13, 29 * y + w];
      return r[0] === 'D' ? fort ? [cl(a.x - 24, 33, 40), 20 * y + w] : [33, 9 * y + w] : r === 'C' ? [60 + w, 6 * c - w] : fort ? [cl(a.x + 6, 68, 82), 27 * y + w] : [79, 9 * y + w * .6];
    }
    function defense(p, r, a) { // a : la rondelle vue de son côté, son filet à -89
      const c = a.y < 0 ? -1 : 1, y = r[1] === '-' ? -1 : 1, w = Math.sin(z.T * .8 + p.id * 2) * 2, fort = y === c, n = plus(p.q);
      // À court d'un homme : le carré. À court de deux : le triangle. Il se déplace avec la rondelle, sans courir après
      if (r === 'X') return [a.x - 12, a.y * .4]; if (n < 0 && a.x < -20) { const g = a.y * .22; return r[0] === 'D' ? [-78 + w * .5, 8.5 * y + g] : eq[p.q].length === 3 ? [-61, a.y * .45 + w] : [-59 + w * .5, (r === 'C' ? -9.5 : 9.5) + g]; }
      if (a.x < -25) return r[0] === 'D' ? fort ? [lerp(a.x, -84, .5), lerp(a.y, 0, .45)] : [-79, 8 * y + w] : r === 'C' ? [cl(a.x + 3, -72, -56), a.y * .35] : fort ? [cl(a.x + 24, -56, -40), 21 * y] : [-54 + w, 6 * y];
      if (a.x < 26) return r[0] === 'D' ? [Math.max(-72, a.x - (fort ? 20 : 27)), 12 * y + a.y * .25] : r === 'C' ? [a.x - 9, a.y * .7] : [a.x - 4, 24 * y];
      return r[0] === 'D' ? [Math.min(24, a.x - 34), 16 * y] : r === 'C' ? [a.x - 7, a.y * .85] : fort ? [cl(a.x - 16, 30, 66), 29 * y] : [cl(a.x - 30, 24, 48), 7 * y + w];
    }
    function conduire(p) { // le porteur : il monte par son couloir, puis protège la rondelle le long de la bande
      const a = att(p.q, p), c = plan?.c ?? cote; if (plan?.tir && a.x > 20) return [plan.x, plan.y, 24];
      if (a.x < -76 && Math.abs(a.y) < 14) return [-80, 24 * c, 20]; if (a.x < 24) { const d = P[z.presse], q = d && att(p.q, d), dev = q && q.x > a.x && q.x - a.x < 22 && Math.abs(q.y - a.y) < 11; return dev ? [a.x + 15, cl(a.y + (Math.abs(a.y) > 24 ? -Math.sign(a.y) : a.y >= q.y ? 1 : -1) * 20, -30, 30), 29] : [a.x + 26, lerp(a.y, 23 * c, .6), 28]; } const w = Math.sin(z.T * 1.1 + p.id); if (plus(p.q) > 0 && eq[p.q].length < 6) { const q = attaque(p, roles[p.id], a); return [q[0] + w * 4, q[1] + w * 3, 14]; } return roles[p.id][0] === 'D' && a.x < 50 ? [38, 12 * c + w * 9, 15] : [66 + w * 13, 30 * c, 20];
    }
    function cible(p) {
      const k = z.K, M = z.mise;
      if (p.puni != null) { const q = CACHOT(p.puni); return { x: q.x, y: q.y, v: 21 }; }
      if (p.r === 'juge') { const n = +p.id[1]; if (mode === 'sifflet') return { x: p.x + p.vx * .3, y: p.y + p.vy * .3, v: 6 }; if (mode === 'mise') return n ? { x: p.x, y: p.y, v: 6 } : z.T - t0 > 1.2 ? { x: M.x - 2, y: M.y + (M.j - M.y) * 2.2, v: 13 } : { x: M.x, y: M.j, v: 12 }; const c = pk.y > 0 ? -1 : 1;
        return n === 2 ? { x: cl(pk.x - 17 * s(k), -80, 80), y: lerp(p.y > 0 ? 36 : -36, 36 * c, Math.abs(pk.x) < 30 && Math.abs(p.y) < 30 ? 1 : 0), v: 28 } : { x: (n ? -25 : 25) + (Math.sign(pk.x) === (n ? 1 : -1) ? (n ? 1 : -1) * 8 : 0), y: n ? 38.5 : -37.5, v: 22 }; }
      if (p.r === 'g' && gOut[p.q] === p.id) return { ...PORTE(p.q), v: 30 }; if (p.r === 'g') { const S = p.q ? 1 : -1, X = S * 89; if (z.arret && p.id === sc.gB) return { x: p.x, y: p.y, v: 0 }; const a = Math.atan2(pk.y, Math.max(4, Math.abs(X - pk.x))), loin = Math.abs(X - pk.x), pr = 4.6 + cl((loin - 14) / 30, 0, 1) * cl(((p.agile ??= o.qui(p.id).h?.lat ?? 65) - 50) / 30, .1, 1) * 2;
        if (plan?.but && plan.vise && p.q !== k) return battu(p, S, X); return { x: X - S * Math.cos(a) * pr, y: cl(Math.sin(a) * 5.6, -4.2, 4.2), v: Math.abs(p.x - X) > 20 ? 30 : 12 }; }
      if (z.but) { if (p.q === z.butK) { const m = P[sc.S], d = z.T - z.but.t; if (p === m || !m) return { x: cl(z.but.x + 4 * s(p.q), -84, 84), y: z.but.y < 0 ? -27 : 27, v: 18 }; const n = eq[p.q].indexOf(p.id); return d < .25 ? { x: p.x, y: p.y, v: 8 } : { x: m.x + Math.cos(n * 1.35 + .4) * 10.4, y: cl(m.y + Math.sin(n * 1.35 + .4) * 10.4, -37, 37), v: 23 }; } return { x: p.x + p.vx * .4, y: p.y + p.vy * .4, v: 7 }; }
      if (mode === 'sirene') return { x: p.x + p.vx * .4 + (PORTE(p.q).x - p.x) * .06, y: p.y - 4, v: 9 };
      if (mode === 'sifflet') return { x: p.x + p.vx * .35, y: p.y + p.vy * .35, v: 8 };
      if (mec && p.id === mec.i) { const v = P[mec.v], d = dst(p, v), t = cl(d / 40, 0, .7); return { x: v.x + v.vx * t, y: cl(v.y + v.vy * t, -38, 38), v: 36 }; }
      if (mode === 'mise') return z.T - t0 < 1.25 ? { x: p.x, y: p.y, v: 3 } : viser(p);
      return viser(p);
    }
    function viser(p) {
      const k = z.K, r = roles[p.id]; if (sortie[p.id] && z.T > sortie[p.id].t && z.porteur !== p.id && vol?.a !== p.id) { const q = PORTE(p.q); return { ...q, x: q.x + (r[1] === '-' ? -7 : r[1] === '+' ? 7 : 0), v: 32 }; }
      if (garde && garde.k === p.q && garde.i === p.id) return { x: pk.x + pk.vx * .25, y: pk.y + pk.vy * .25, v: 31 };
      if (vol && vol.a === p.id) return { x: p.x + p.vx * .5, y: p.y + p.vy * .5, v: 24 };
      if (z.porteur === p.id) { const q = conduire(p); return { x: q[0] * s(p.q), y: q[1] * s(p.q), v: q[2] }; }
      if (plan?.tir && p.id === plan.sh && p.q === k && att(k, pk).x > 20) return { x: plan.x * s(k), y: plan.y * s(k), v: 30 };
      const a = att(p.q, pk), m = p.q === k ? attaque(p, r, a) : defense(p, r, a);
      if (p.q === k && !z.entre && m[0] > 22.5) m[0] = 22.5; // il attend à la ligne bleue
      // Le plus proche presse le porteur, côté filet
      if (p.q !== k && p.id === z.presse && !(plus(p.q) < 0 && a.x < -20 && z.porteur != null && dst(p, pk) > 15)) { const q = P[z.porteur] || pk, n = { x: -89 * s(p.q), y: 0 }, d = dst(q, n) || 1; return { x: q.x + (q.vx || 0) * .25 + (n.x - q.x) / d * 9, y: q.y + (q.vy || 0) * .25 + (n.y - q.y) / d * 9, v: 30 }; }
      return { x: m[0] * s(p.q), y: cl(m[1], -36, 36) * s(p.q), v: Math.abs(a.x) < 32 ? 30 : 24 };
    }

    /* ---------- Ce que fait la rondelle ---------- */
    const baton = p => { const g = Co.geste(sc, p, z.T + .05), c = Math.cos(p.a), v = Math.sin(p.a); if (g && g.u < .1) return { x: p.x + c * g.rx - v * g.ry, y: p.y + v * g.rx + c * g.ry }; const w = Math.sin(z.T * 7) * 1.1; return { x: p.x + c * 5 - v * w, y: p.y + v * 5 + c * w }; };
    const porter = (q, p, dt) => { const g = z.prise = Math.min(27, (z.prise ?? 27) + dt * 26); pk.vx += (g * g * (q.x - pk.x) - 1.7 * g * (pk.vx - p.vx)) * dt; pk.vy += (g * g * (q.y - pk.y) - 1.7 * g * (pk.vy - p.vy)) * dt; pk.x += pk.vx * dt; pk.y += pk.vy * dt; };
    const libre = (a, b, sauf) => Object.values(P).reduce((m, p) => { if (p.q === 2 || sauf.includes(p.id)) return m; const q = segment(p, a, b); return q.u < .04 ? m : Math.min(m, q.d); }, 30);
    function passer(de, a, perdu) { const t = z.T + .2; sc.tirs.push({ i: de, t, genre: 'tape' }); vol = { de, a, t, x: null, perdu }; }
    function tirer(p) { const g = plan.type === 'echappee' ? 'feinte' : plan.type === 'pointe' ? 'frappe' : plan.une ? 'reception' : 'poignet', t = z.T + ({ feinte: .85, frappe: .6, reception: .34, poignet: .44 })[g]; sc.tirs.push({ i: p.id, t, genre: g }); sc.ts = t; sc.S = p.id; vol = { tir: true, de: p.id, t, k: p.q }; const X = 92 * s(p.q); plan.vise = { x: X, y: (R() < .5 ? -1 : 1) * 3.9 }; const G = plan.but && P[tr?.g[1 - p.q]]; if (G) { const e = y => { plan.vise.y = y; const c = battu(G, s(p.q), 89 * s(p.q)); return Math.hypot(c.x - G.x, c.y - G.y); }; plan.vise.y = e(3.9) < e(-3.9) ? 3.9 : -3.9; } if (o.film) o.film.k = p.q; }
    // À qui : un coéquipier démarqué, plutôt devant, jamais hors-jeu
    function receveur(p, vers) { const k = p.q, a = att(k, p), l = eq[k].filter(i => i !== p.id && debout(i)).map(i => { const q = att(k, P[i]), d = dst(P[i], p), b = libre(pk, P[i], [p.id, i]); return { i, b, n: (q.x - a.x) * vers + Math.min(b, 9) * 3.4 - Math.abs(d - 32) * .5 + R() * 9 - (!z.entre && q.x > 24 ? 99 : 0) - (d < 15 ? 30 : 0) }; }).sort((x, y) => y.n - x.n); return l[0]?.b > 4.4 ? l[0].i : null; }
    const proche = k => eq[k].filter(debout).sort((a, b) => dst(P[a], pk) - dst(P[b], pk))[0];
    function prendre(i) { const p = P[i], change = p.q !== z.K; z.porteur = i; z.K = p.q; z.prise = 15; pk.vx = lerp(pk.vx, p.vx, .8); pk.vy = lerp(pk.vy, p.vy, .8); garde = null; z.arret = false; const a = att(p.q, p); if (change) { tK = z.T; if (mode === 'jeu') dire(a.x > 25 ? `${nom(i)} steals the puck!` : a.x < -45 ? `${((n,m)=>n+" "+(+n===1?m:m+"s"))(nom(i),'pick')} it up in his own zone.` : `${nom(i)} grabs the puck.`); z.entre = a.x > 25; cote = a.y < 0 ? -1 : 1; if (plan && plan.k !== p.q) plan = null; } prochain = z.T + .6 + R() * .8; }
    function decider() {
      const p = P[z.porteur]; if (!p || p.chute || vol || z.T < prochain || z.but) return; const k = p.q, a = att(k, p), x = but && !but.fait ? but : attente.find(q => q.lim > z.T && q.k === k); prochain = z.T + .6 + R() * .9; while (attente[0]?.lim < z.T) attente.shift();
      // Une chance à montrer : le bon club doit d'abord avoir la rondelle, puis la zone
      if (x && x.k === k) { if (!plan?.tir) { const c = x.y * s(k) < 0 ? -1 : 1, X = cl(x.x * s(k), 44, 79); plan = { tir: true, k, sh: x.sh, x: X, y: x.y * s(k), type: x.type, but: x.but, x0: x, c }; }
        const S = P[x.sh], la = a.x > 30; if (x.sh === p.id) { if (la && a.x < 83 && (dst(p, { x: plan.x * s(k), y: plan.y * s(k) }) < 11 || a.x > 64)) return tirer(p); prochain = z.T + .06; return; }
        if (S && la && !S.chute) { const b = att(k, S); if (b.x > 38 && (Math.hypot(b.x - plan.x, b.y - plan.y) < 13 || z.T - (plan.t ??= z.T) > 1.8) && dst(S, p) > 13 && libre(pk, S, [p.id, S.id]) > 3.2) { plan.une = true; return passer(p.id, S.id); } prochain = z.T + .12; if (z.T - plan.t < 2.6) return; return passer(p.id, S.id); }
        if (!S && !but) { attente.length = 0; plan = null; } else { if (a.x < 20) { const i = receveur(p, 1); if (i != null && R() < .5) return passer(p.id, i); } return; } }
      const tient = z.T - tK, perd = x ? x.k !== k && tient > 1.2 : tr && tr.k !== k && tient > (a.x > 25 ? 5.5 : a.x < -25 ? 3.5 : 99);
      if (perd && (a.x < 20 || R() < .55)) { const v = eq[1 - k].filter(i => debout(i) && dst(P[i], p) < 48).sort((m, n) => libre(pk, P[n], [p.id, n]) - libre(pk, P[m], [p.id, m]) || 0)[0]; if (v != null) return passer(p.id, v, true); }
      // À court d'un homme, on dégage loin
      if (a.x < 5 && plus(k) < 0 && tient > .5) { const t = z.T + .25; sc.tirs.push({ i: p.id, t, genre: 'tape' }); vol = { fond: true, loin: 1, de: p.id, t, k: 1 - k }; dire(`${nom(p.id)} clears the puck.`); return; }
      if (perd && a.x > 20) { garde = { k: 1 - k, i: null }; const t = z.T + .2; sc.tirs.push({ i: p.id, t, genre: 'tape' }); vol = { fond: true, de: p.id, t, k: 1 - k }; return; }
      // Sinon il joue : une passe en montant, une rondelle qui circule en zone, ou il garde
      const i = receveur(p, a.x < 25 ? .9 : .12), coince = a.x < 25 && Math.hypot(p.vx, p.vy) < 10; if (i != null && R() < (coince ? 1 : 0) +  (a.x < -40 ? .75 : a.x < 25 ? .5 : .8)) return passer(p.id, i);
      if (a.x > 35) cote = R() < .2 ? -cote : a.y < 0 ? -1 : 1;
    }
    // Sur un but, le gardien se fait battre du mauvais côté : il laisse libre la ligne entre la rondelle et le coin visé
    function battu(p, S, X) {
      const v = plan.vise, a = vol?.tir && vol.x != null ? vol : pk, L = Math.hypot(v.x - a.x, v.y - a.y) || 1, c = -Math.sign(v.y) * S, nx = -(v.y - a.y) / L * c, ny = (v.x - a.x) / L * c, gx = X - S * 4.6, u = cl((gx - a.x) / ((v.x - a.x) || 1), 0, 1), m = PASSE + .5;
      return { x: cl((a.x + (v.x - a.x) * u + nx * m) * S, 74, 89) * S, y: a.y + (v.y - a.y) * u + ny * m, v: 24 };
    }
    const fermee = k => { const g = plan?.but && P[tr?.g[1 - k]]; if (!g) return false; const v = plan.vise, L = Math.hypot(v.x - pk.x, v.y - pk.y) || 1; return Math.abs((v.x - pk.x) * (g.y - pk.y) - (v.y - pk.y) * (g.x - pk.x)) / L < 5.2; };
    // Une rondelle libre rebondit sur les corps ; une passe ou un tir les contourne
    const PASSE = 5.4, gardiens = () => Object.values(P).filter(p => p.r === 'g' && !gOut[p.q]);
    const corps = () => Object.values(P).filter(p => p.r && p.r !== 'juge' && p.puni == null && !gOut[p.q]?.r && !(vol && (vol.a === p.id || vol.de === p.id)));
    const contourner = (n, sauf) => { for (const p of corps()) { if (p.id === sauf) continue; const m = p.r === 'g' ? 4.6 : 3.3, d = dst(p, n) || .1; if (d < m) { n.x = p.x + (n.x - p.x) / d * m; n.y = p.y + (n.y - p.y) / d * m; } } };
    function rondelle(dt) {
      const T = z.T, n = pk, ox = n.x, oy = n.y;
      if (mode === 'mise') { const u = T - t0, j = P.j0, d = 1.2; const M = z.mise, e = Math.sign(M.y - M.j) || 1; if (u < d) { const w = cl((u - d + .22) / .22, 0, 1); n.x = lerp(j.x, M.x, w); n.y = lerp(j.y + 4.6 * e, M.y, w * w); } else if (u < d + .3) { n.x = M.x + Math.sin(u * 42) * 1.1; n.y = M.y + Math.cos(u * 37) * .7; } else { const k = tr.k, i = eq[k].find(i => roles[i] === (R() < .5 ? 'D-' : 'D+')) ?? eq[k].find(i => roles[i] !== 'C'); mode = 'jeu'; z.K = k; z.entre = att(k, n).x > 26; passer(eq[k].find(i => roles[i] === 'C'), i); vol.t = T; } n.vx = n.vy = 0; return; }
      if (z.but) return;
      // Emporté derrière le filet par son élan : il revient devant avant de tirer ; et il attend que le gardien ouvre le coin
      if (vol?.tir && vol.x == null && T >= vol.t && (att(vol.k, n).x > 85 && (vol.att || 0) < 2.5 || fermee(vol.k) && (vol.att || 0) < .45)) { vol.att = (vol.att || 0) + dt; vol.t += dt; sc.ts = sc.tirs.at(-1).t = vol.t; }
      if (vol && T >= vol.t) {
        if (vol.x == null) { vol.x = n.x; vol.y = n.y; z.porteur = null; vol.v0 = Math.hypot(n.vx, n.vy);
          if (vol.fond) { const S = s(1 - vol.k), c = n.y < 0 ? -1 : 1; n.vx = (vol.loin ? 92 : 62) * S; n.vy = (vol.loin ? 17 : 26) * c; z.K = vol.k; garde = { k: vol.k, i: null, t: T, de: vol.de }; vol = null; plan = null; return; }
          if (vol.tir) { const G = P[tr?.g[1 - vol.k]] ? tr.g[1 - vol.k] : null; if (G != null) sc.gB = G; z.eclat = { x: n.x, y: n.y, a: Math.atan2(-n.y, 90 * s(vol.k) - n.x), t: z.reel, n: 7 }; vol.d = cl(Math.hypot(n.x - 89 * s(vol.k), n.y) / 105, .14, .85); vol.G = G; if (G == null) { if (!plan.but) plan.vise.y = (plan.vise.y < 0 ? -1 : 1) * 8.5; } else {
            const g = P[G], c = Math.cos(g.a), v = Math.sin(g.a), r = R(), lat = plan.vise.y, h = (-v * (89 * s(vol.k) - g.x) + c * lat) > 0 ? 1 : -1, w = plan.x0?.gel ? r < .5 && h > 0 ? 'mitaine' : 'couvre' : r < .4 ? 'papillon' : r < .65 ? 'bloqueur' : 'jambiere'; sc.arrets.length = 0; sc.arrets.push({ t: T + vol.d + (plan.but ? .26 : 0), genre: plan.but ? r < .5 ? 'papillon' : h > 0 ? 'mitaine' : 'bloqueur' : w, cote: h, rate: !!plan.but, glisse: !!plan.une, fin: plan.but ? 1e9 : T + vol.d + .95 }); } }
          else vol.d = cl(Math.hypot(n.x - P[vol.a]?.x, n.y - P[vol.a]?.y) / 68, .14, .9); }
        const u = (T - vol.t) / vol.d;
        if (vol.tir) { const G = P[vol.G], A = sc.arrets[0], q = plan.but || !G ? plan.vise : Co.contact(G, A) || G; if (u < 1) { n.x = lerp(vol.x, q.x, u); n.y = lerp(vol.y, q.y, u); contourner(n, plan.but ? null : vol.G); }
          else if (plan.but) { z.but = { t: T, x: P[sc.S].x, y: P[sc.S].y }; z.butK = vol.k; z.dit = `${nom(sc.S)} scores!`; parle = T + 1; z.auBut?.(plan.x0); vol = null; tirFait = T; }
          else if (!G) { z.dit = `${nom(sc.S)} misses the net.`; parle = T; if (but === plan.x0) but = null; garde = { k: 1 - vol.k, i: null, t: T }; n.vx = -14 * s(vol.k); n.vy = 22 * Math.sign(n.y); z.K = 1 - vol.k; z.entre = false; sc.ts = 99; plan = null; vol = null; }
          else { z.dit = { mitaine: 'Glove save by ', bloqueur: 'Blocker save by ', papillon: 'Butterfly save by ', jambiere: 'Pad save by ', couvre: 'The goalie holds on to the puck: ' }[A.genre] + nom(vol.G) + '.'; parle = T; z.auTir?.(plan.x0); z.arret = true; const tient = A.genre === 'mitaine' || A.genre === 'couvre', k = tr && but !== plan.x0 && tr.k === vol.k && !tient ? vol.k : tient ? 1 - vol.k : R() < .7 ? 1 - vol.k : vol.k; if (but === plan.x0) but = null; attente.length = 0; tirFait = T;
            if (tient) garde = { k, tient: T + .75, G: vol.G, A, x: n.x, y: n.y }; else { const c = Math.sign(n.y - G.y) || 1, S = s(vol.k); n.vx = -20 * S - 8 * R() * S; n.vy = c * (20 + 9 * R()); garde = { k, i: null, t: T }; } z.K = k; z.entre = k === vol.k; sc.ts = T; plan = null; vol = null; } }
        else { const p = P[vol.a]; if (!p) { garde = { k: z.K, i: null, t: T }; n.vx = (n.x - ox) / dt; n.vy = 0; vol = null; } else { const q = baton(p); if (u < 1) { n.x = lerp(vol.x, q.x, u); n.y = lerp(vol.y, q.y, u); contourner(n); } else { const une = plan?.une && vol.a === plan.sh; vol = null; prendre(p.id); if (une && plan) tirer(p); } } }
        if (!garde) { n.vx = (n.x - ox) / dt; n.vy = (n.y - oy) / dt; }
      } else if (garde) {
        if (garde.tient) { const q = Co.contact(P[garde.G], garde.A) || garde; n.x = q.x; n.y = q.y; n.vx = n.vy = 0; if (T > garde.tient + .3) { garde = null; const c = pk.y < 0 ? -1 : 1, K = z.K; siffler(null, z.dit); z.siffle.lieu = { x: -69 * s(K), y: 22 * c }; return; } else if (0) { const i = eq[garde.k].filter(i => P[i] && roles[i][0] === 'D' && !sortie[i]).sort((a, b) => dst(P[a], n) - dst(P[b], n))[0] ?? proche(garde.k); z.arret = false; sc.arrets.length = 0; sc.ts = 99; garde = null; vol = { de: null, a: i, t: T, x: null }; } }
        else { Ph.glisser(n, dt, garde.de != null && T < garde.t + .3 ? corps().filter(p => p.id !== garde.de) : T > garde.t + .12 ? corps() : gardiens()); garde.i = proche(garde.k); if (T > garde.t + .5) z.arret = false; const m = P[garde.i]; if (m && !mec && dst(m, n) < 6.6 && T > garde.t + .35) { prendre(m.id); sc.ts = 99; } }
      } else if (z.porteur != null && P[z.porteur]) { porter(baton(P[z.porteur]), P[z.porteur], dt); Ph.glisser(n, 0, []); }
      if (!z.entre && att(z.K, n).x > 25.5) { z.entre = true; if (z.porteur != null && !z.arret) dire(`Zone entry by ${nom(z.porteur)}.`); } if (z.entre && att(z.K, n).x < 23) z.entre = false;
    }

    // Un but qui tarde : la caméra coupe, et on reprend avec le tireur en possession, tout près de l'endroit du tir
    function forcer() {
      const x = but, k = x.k, S = s(k); mec = null; garde = null; z.coupe = 1; z.etire = z.T;
      if (!P[x.sh]) { const j = eq[k].find(i => sortie[i]?.i === x.sh) ?? eq[k].filter(i => i !== z.porteur)[0] ?? eq[k][0], q = roles[j]; delete P[j]; delete sortie[j]; delete roles[j]; roles[x.sh] = q; eq[k] = eq[k].map(i => i === j ? x.sh : i); o.permuter?.(k, x.sh, j); }
      delete sortie[x.sh]; const X = cl(x.x * S, 44, 79), Y = x.y * S, p = poser(x.sh, k, roles[x.sh], Math.max(34, X - 15) * S, cl(Y * 1.1, -34, 34) * S); p.a = k ? Math.PI : 0; p.vx = 16 * S;
      z.porteur = x.sh; z.K = k; z.entre = true; z.arret = false; tK = z.T; cote = Y < 0 ? -1 : 1; plan = null; sc.ts = 99; Object.assign(pk, { x: p.x + 5 * S, y: p.y, vx: p.vx, vy: 0 }); z.trace.length = 0; prochain = z.T + .3;
    }

    /* ---------- Les mises en échec ----------
       Le moteur dit qui frappe. Il prend son élan, vise celui qui a la rondelle ou qui vient de s'en départir, et la physique fait le reste. */
    function frapper() {
      const T = z.T; while (coups[0] && coups[0].lim < T) coups.shift();
      if (!mec) {
        const c = coups[0]; if (!c || z.arret || vol?.tir || plan?.tir && Math.abs(pk.x) > 40 || T - dernierCoup < 2.4) return; if (!debout(c.i) || P[c.i].puni != null) { const i = eq[c.k].filter(debout).sort((a, b) => dst(P[a], pk) - dst(P[b], pk))[1]; if (i == null || c.v != null) { coups.shift(); return; } c.i = i; }
        if (z.porteur === c.i || vol && (vol.a === c.i || vol.de === c.i)) return; const A = P[c.i], por = P[z.porteur], ok = i => debout(i) && P[i].q !== c.k, v = c.v != null && ok(c.v) ? c.v : por && por.q !== c.k ? por.id : vol?.a != null && ok(vol.a) ? vol.a : eq[1 - c.k].filter(ok).sort((a, b) => dst(P[a], pk) - dst(P[b], pk))[0];
        if (v == null || dst(P[v], pk) > (c.v != null ? 45 : 17)) return; const d = dst(A, P[v]); if (d < 12 || d > 42) { if (c.v == null && d > 42) { const i = eq[c.k].filter(debout).filter(i => { const e = dst(P[i], P[v]); return e > 12 && e < 36; })[0]; if (i != null) c.i = i; } return; }
        mec = { ...c, v, t: T }; return;
      }
      const a = P[mec.i], b = P[mec.v]; if (!a || !b || a.chute || b.chute || T - mec.t > 1.7) { coups.shift(); mec = null; return; } const d = dst(a, b); if (d > CORPS + .5) return;
      const x = (a.x - b.x) / d, y = (a.y - b.y) / d, w = Math.hypot(a.vx - b.vx, a.vy - b.vy), bande = Math.abs(b.y) > 30 && y * b.y < 0, avait = z.porteur === b.id, r = R(), gros = mec.v0 ?? coups[0]?.v != null, tombe = gros || w > 17 && r < .55;
      b.tient = a.tient = false; const e = a.eq; Ph.contact(a, b, x, y, a, false); if (a.chute) { a.chute = null; a.eq = Math.max(.5, (e ?? 1) * .6); } const f = tombe ? 19 + 9 * cl(w / 40, 0, 1) : 11; b.vx = b.vx * .35 - x * f; b.vy = b.vy * .35 - y * f; if (tombe && !b.chute) Ph.chuter(b, -x, -y, 15); else if (!tombe) { b.chute = null; b.eq = .35; } if (tombe) b.chute.fin = Math.max(b.chute.fin, 1.7);
      z.impact = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, a: Math.atan2(-y, -x), t: T, gros: tombe, k: mec.k }; dernierCoup = T; coups.shift(); mec = null;
      if (tombe || T - parle > 1.2) { parle = T; z.dit = gros ? `Huge hit by ${nom(a.id)} on ${nom(b.id)}!` : bande ? `${nom(a.id)} crushes ${nom(b.id)} into the boards.` : tombe ? `${nom(a.id)} knocks down ${nom(b.id)}!` : `${nom(a.id)} hits ${nom(b.id)}.`; }
      // La rondelle se libère si c'est lui qui l'avait
      if (avait || vol && (vol.a === b.id || vol.de === b.id && vol.x == null)) { const A = R() * 6.3; z.porteur = null; vol = null; if (plan) plan = null; pk.vx = b.vx * .5 + Math.cos(A) * 11; pk.vy = b.vy * .5 + Math.sin(A) * 11; garde = { k: but && !but.fait ? but.k : tr?.k ?? a.q, i: null, t: T - .1 }; }
    }

    // Les coins de la patinoire sont ronds : personne ne passe à travers la bande
    function coin(p) { const x = Math.abs(p.x) - 71, y = Math.abs(p.y) - 13.5, d = Math.hypot(x, y); if (x < 0 || y < 0 || d < 25) return; const ux = x / d * Math.sign(p.x), uy = y / d * Math.sign(p.y), v = p.vx * ux + p.vy * uy; p.x -= ux * (d - 25); p.y -= uy * (d - 25); if (v > 0) { p.vx -= ux * v; p.vy -= uy * v; } }

    /* ---------- Un pas ---------- */
    z.pas = (_, dt) => {
      z.T += dt; z.reel = z.T; const T = z.T; temps(dt); if (but && !vol && mode === 'jeu' && z.T - z.etire > (but.but ? 11 : 9)) { if (but.but) forcer(); else { but = null; plan = null; } }
      if (mode === 'jeu' && !z.but) { decider(); sauter(); frapper(); }
      if (mode === 'sirene' && T - t0 > 1.8) z.fin = true;
      if (z.but) sc.place = { x: Math.abs(z.but.x), y: z.but.y }; if (z.siffle?.plan && !z.siffle.vu && T - z.siffle.t > 2.7) { z.siffle.vu = true; o.plan?.(z.siffle.plan); } const quitte = z.but ? T - z.but.t - 3.2 : z.siffle ? T - z.siffle.t - (z.siffle.plan ? 6.1 : z.siffle.pens ? 2.5 : .6) : -1; if (quitte > 0) z.coupe = cl(quitte / .35, 0, 1); else z.coupe = Math.max(0, z.coupe - dt * 3);
      if (quitte > .4) { const w = z.siffle; but = null; if (!w?.deja && !suite()) { z.fin = true; return; } if (w?.lieu && !tr.lieu) tr.lieu = w.lieu; if (w?.vu) o.plan?.(null); engager(); z.dit = tr.lieu?.x ? 'Faceoff in the zone.' : 'Faceoff at centre ice.'; for (const p of Object.values(P)) Co.suivre(z, p, dt, Object.values(P)); z.coupe = 1; return; }
      if (sc.tirs.length > 6) sc.tirs.shift(); if (sc.arrets[0] && T > sc.arrets[0].fin) { sc.arrets.length = 0; }
      const l = Object.values(P), V = z.voie = vol && vol.x != null && vol.a && P[vol.a] ? { a: pk, b: P[vol.a] } : null, pres = eq[1 - z.K].filter(debout).sort((a, b) => dst(P[a], pk) - dst(P[b], pk) + (a === z.presse ? -5 : 0) + (b === z.presse ? 5 : 0)); z.presse = pres[0];
      for (const p of l) {
        let c = cible(p); if (vol?.tir && vol.de === p.id && att(p.q, p).x + Math.max(0, p.vx * s(p.q)) * .35 > 72) c = { x: 68 * s(p.q), y: p.y + Math.sign(p.y || 1) * 2, v: 20 }; const g = p.r === 'g', K = g ? 5 : 2.4; let x = (c.x - p.x) * K, y = (c.y - p.y) * K, mx = c.v, v = Math.hypot(x, y); p.tient = p.id === z.porteur || vol && (p.id === vol.a || p.id === vol.de); if (v > mx) { x *= mx / v; y *= mx / v; }
        if (V && !vol.perdu && p.id !== vol.a && p.id !== vol.de && !g) { const q = segment(p, V.a, V.b); if (q.d < 6.4 && q.u > 0 && q.u < 1) { const X = V.a.x + (V.b.x - V.a.x) * q.u, Y = V.a.y + (V.b.y - V.a.y) * q.u, d = q.d || 1; x += (p.x - X) / d * (6.4 - q.d) * 9; y += (p.y - Y) / d * (6.4 - q.d) * 9; } }
        if (!g) for (const q of l) { if (q === p || mec && (p.id === mec.i || p.id === mec.v && q.id === mec.i)) continue; const rx = q.x - p.x, ry = q.y - p.y, D = Math.hypot(rx, ry); if (D > 24) continue; const wx = p.vx - q.vx, wy = p.vy - q.vy, w2 = wx * wx + wy * wy, t = w2 > 1 ? cl((rx * wx + ry * wy) / w2, 0, .5) : 0, ex = rx - wx * t, ey = ry - wy * t, E = Math.hypot(ex, ey), m = CORPS + 1 + (p.tient || z.but ? 0 : q.q === p.q ? 9 : 2.5); if (E >= m) continue;
          let nx = -ex / (E || 1), ny = -ey / (E || 1); if (E < 1.5) { nx = -ry / (D || 1); ny = rx / (D || 1); } const k = (m - E) * 3.2 * (q.r === 'g' ? 1.6 : 1) * (p.tient ? .4 : 1), wl = Math.hypot(x, y) || 1, ux = x / wl, uy = y / wl, av = (nx * ux + ny * uy) * k, co = (-nx * uy + ny * ux) * k, a2 = av < 0 ? av * .3 : av; x += ux * a2 - uy * co; y += uy * a2 + ux * co; }
        v = Math.hypot(x, y); if (v > mx) { x *= mx / v; y *= mx / v; } Ph.patiner(p, x, y, dt);
      }
      for (let n = 0; n < 2; n++) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j], d = dst(a, b) || .1; if (d >= CORPS) continue; const k = Math.min((CORPS - d) * .5, 6 * dt), x = (a.x - b.x) / d, y = (a.y - b.y) / d, ga = a.r === 'g' ? 0 : b.r === 'g' ? 2 : 1, gb = 2 - ga; a.x += x * k * ga; a.y += y * k * ga; b.x -= x * k * gb; b.y -= y * k * gb; Ph.contact(a, b, x, y, false, true); }
      for (const p of l) if (p.r !== 'g') for (const X of [92, -92]) { const d = Math.hypot(p.x - X, p.y) || .1; if (d < 10) { const k = Math.min(10 - d, 28 * dt); p.x += (p.x - X) / d * k; p.y += p.y / d * k; } }
      for (const p of l) {
        if (!p.r) continue; p.x = cl(p.x + p.vx * dt, -96, 96); p.y = cl(p.y + p.vy * dt, -38.5, 38.5); coin(p); const g = p.r === 'g', G = !z.but && Co.geste(sc, p, T), v = Math.hypot(p.vx, p.vy), recule = !g && p.q !== 2 && p.q !== z.K && roles[p.id]?.[0] === 'D' && !sortie[p.id] && att(p.q, pk).x > att(p.q, p).x + 8 && p.vx * s(p.q) < 0 && v < 27, b = (p.q ? 1 : -1) * 90;
        let h = p.chute ? p.chute.a : p.puni != null && v > 4 ? Math.atan2(p.vy, p.vx) : G && G.genre !== 'tape' && G.u > -.6 && G.u < .4 ? Math.atan2(-p.y, 90 * s(p.q) - p.x) : G && vol?.a && P[vol.a] && G.u < .15 ? Math.atan2(P[vol.a].y - p.y, P[vol.a].x - p.x) : !g && !recule && v > (p.q === 2 ? 17 : 7) ? Math.atan2(p.vy, p.vx) : Math.atan2(pk.y - p.y, pk.x - p.x); const m = p.q ? Math.PI : 0; if (g) h = m + cl(Math.atan2(Math.sin(h - m), Math.cos(h - m)), -1.1, 1.1); let d = Math.atan2(Math.sin(h - p.a), Math.cos(h - p.a)); if (g && p.id === sc.gB && (z.but || z.arret)) d = 0; p.a += d * Math.min(1, dt * (G ? 9 : 6));
      }
      for (const p of l) if (p.puni != null && p.y > 37 && dst(p, CACHOT(p.puni)) < 6) { const k = p.puni; delete P[p.id]; eq[k] = eq[k].filter(i => i !== p.id); if (!box[k].includes(p.id)) { box[k].push(p.id); o.cachot?.(box); } }
      for (const p of l) if (P[p.id]) Co.suivre(z, p, dt, l); rondelle(dt); z.trace.push([pk.x, pk.y]); if (z.trace.length > 16) z.trace.shift();
    };
    // Ce que la caméra doit savoir
    z.chaud = () => z.siffle ? false : !!plan?.tir && Math.abs(pk.x) > 34 || z.arret; z.etat = () => ({ mode, plan, vol, garde, but, sortie, roles, eq });
    engager(); z.dit = 'Faceoff.'; return z;
  }
  /* Lire le match, tranche par tranche, une période à la fois. Rien n'est décidé ici : on regarde ce que le moteur vient de faire.
     L.stop dit pourquoi on s'arrête avant la fin de la période : une contestation, une reprise vidéo ou une bagarre. */
  function lire(M, avant) {
    const per = M.per, n = l => (l || []).length, L = { per, stop: null, suivant };
    function suivant() {
      if (L.stop || M.over || M.per !== per || M.attente) return null; avant?.(); const nf = n(M.films), np = n(M.pens), ng = n(M.goals), nr = n(M.revues), t = M.t;
      const cachot = s => [...new Set([...s.pen.map(p => p.i), ...Object.keys(s.sit).filter(i => s.sit[i].cachot).map(Number)])], box = M.sd.map(cachot); M.step();
      const vus = (M.films || []).slice(nf), tirs = (M.tirsVus || []).map(f => ({ k: f.k, type: f.type, x: f.x, y: f.y, sh: f.sh, pass: f.pass, u: f.u, fort: vus.includes(f) })), revue = n(M.revues) > nr && M.revues.at(-1).but, d = tirs.at(-1);
      if (n(M.goals) > ng) { const g = M.goals.at(-1); if (d && d.sh === g[3] && d.k === g[0]) Object.assign(d, { but: true, fort: false }); else tirs.push({ k: g[0], type: null, x: g[0] ? -74 : 74, y: 6, sh: g[3], pass: g[4], u: M.on.map(l => [...l]), but: true }); } else if (d && (M.attente || revue)) Object.assign(d, { but: true, fort: false, doute: true });
      if (d && !d.but && M.gelVu === d.k) d.gel = true;
      const mise = vus.find(f => f.type === 'mise'), bagarre = vus.find(f => f.type === 'bagarre'); if (bagarre) L.stop = { bagarre }; else if (n(M.revues) > nr) L.stop = { revue: M.revues.at(-1) };
      return { t, u: M.on.map(l => [...l]), g: M.sd.map(s => s.pulled ? null : s.g), k: M.ron?.k ?? d?.k ?? 0, z: M.ron?.z ?? 'N', tirs, box, coups: M.coups || [], lieu: mise && mise.x ? { x: mise.x, y: mise.y } : null, bref: !!bagarre, doute: !!(M.attente || revue),
        pens: M.pens.slice(np).filter(p => p[5] < 10 && p[4] !== 'bagarre' && M.sd[p[0]].pen.some(q => q.i === p[3])).map(p => ({ k: p[0], i: p[3], motif: p[4], min: p[5] })) };
    }
    return L;
  }
  return { creer, lire };
})();
if (typeof module !== 'undefined') module.exports = Direct;
