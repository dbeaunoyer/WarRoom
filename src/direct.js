/* Le match en continu : entre les buts, les vrais trios patinent, se passent la rondelle et changent au banc.
   Le moteur a déjà tranché ; il donne, tranche par tranche, qui est sur la glace, qui a la rondelle et dans quelle zone, et les tirs.
   Ici on relie ces points par du jeu plausible. Le chrono court plus vite que les patins, et ralentit quand une chance se dessine.
   Repère de la patinoire : le local (0) attaque vers la droite. « att » = le même repère vu par le club qui attaque. */
const Direct = (() => {
  const Co = typeof Bonshommes !== 'undefined' ? Bonshommes : require('./bonshommes.js'), Ph = typeof Physique !== 'undefined' ? Physique : require('./physique.js');
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, u) => a + (b - a) * u, dst = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), CORPS = 9.5, TRANCHE = .7;
  const hasard = g => { let r = g % 2147483646 + 1; for (let i = 0; i < 4; i++) r = r * 16807 % 2147483647; return () => (r = r * 16807 % 2147483647) / 2147483647; };
  const segment = (p, a, b) => { const x = b.x - a.x, y = b.y - a.y, u = cl(((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y || 1), 0, 1); return { u, d: Math.hypot(p.x - a.x - x * u, p.y - a.y - y * u) }; };

  /* o = { qui(i), suivant() : la prochaine tranche ou null à la fin de la période, per, graine, permuter(k, entre, sort) }
     tranche = { t, u: [cinq, cinq], g: [gardiens], k, z: 'D' 'N' 'O' vue par k, tirs: [{ k, type, x, y, sh, pass, but, fort }], but: bool } */
  function creer(o) {
    const R = hasard(o.graine || 7), P = {}, sc = { dir: 1, direct: true, qui: o.qui, per: o.per, e: [], d: [], tirs: [], arrets: [], garde: {}, A: [], B: [], ts: 99, place: { x: 60, y: 0 }, S: null, libre: 0 };
    const z = { T: 0, P, sc, but: null, fin: false, trace: [], dit: '', reel: 0, jeu: 0, coupe: 0, puck: { x: 0, y: 0, vx: 0, vy: 0 }, porteur: null, K: 0 }, eq = [[], []], roles = {}, sortie = {}, attente = [];
    let tr = o.suivant(), chrono = 0, file = [], but = null, vol = null, prochain = 1.6, mode = 'mise', t0 = 0, dernierChg = 0, derK = 0, tK = 0, plan = null, garde = null, cote = 1, tours = 0, tirFait = -9;
    let parle = 0; const dire = t => { if (z.T - parle < 2.2) return; parle = z.T; z.dit = t; }, s = q => q ? -1 : 1, pk = z.puck, att = (k, p) => ({ x: p.x * s(k), y: p.y * s(k) }), nom = i => o.qui(i).l;
    const poser = (i, q, r, x, y) => P[i] = { id: i, q, r, x, y, vx: 0, vy: 0, a: q ? Math.PI : 0, eq: 1, ph: q === 2 ? Ph.profil() : Ph.profil({ ...o.qui(i), g: r === 'g', per: o.per, id: i }) };
    // Chacun sa place : deux défenseurs, le meilleur aux mises au jeu au centre, les ailiers de chaque côté
    function placer(k, l) { const d = l.filter(i => o.qui(i).d), f = l.filter(i => !o.qui(i).d); while (d.length > 2) f.push(d.pop()); while (d.length < 2 && f.length > 3) d.push(f.pop()); const r = ['D-', 'D+'], a = ['C', 'A-', 'A+']; d.forEach((i, n) => roles[i] = r[n]); f.forEach((i, n) => roles[i] = a[n] || 'C'); eq[k] = [...l]; }
    const MISE = { C: [-5.2, 0], 'A-': [-6, -17], 'A+': [-6, 17], 'D-': [-22, -10], 'D+': [-22, 10] };
    function engager() { // la mise au jeu au centre, avec les joueurs de la tranche en cours
      for (const i of Object.keys(P)) if (P[i].r !== 'juge') { if (!tr.u.flat().includes(+i) && !tr.g.includes(+i)) { delete P[i]; } } for (const i in sortie) delete sortie[i];
      for (const k of [0, 1]) { const part = eq[k].filter(j => !tr.u[k].includes(j)); for (const i of tr.u[k]) if (!eq[k].includes(i) && part.length) o.permuter?.(k, i, part.shift()); placer(k, tr.u[k]); for (const i of tr.u[k]) { const m = MISE[roles[i]]; poser(i, k, roles[i], m[0] * s(k), m[1] * s(k)); } poser(tr.g[k], k, 'g', -84 * s(k), 0); }
      if (!P.j0) { poser('j0', 2, 'juge', 0, -10); poser('j1', 2, 'juge', -25, 38); poser('j2', 2, 'juge', 17, -37); } Object.assign(P.j0, { x: 0, y: -10, vx: 0, vy: 0 }); Object.assign(P.j1, { x: -25, y: 38 }); Object.assign(P.j2, { x: 17, y: 37 });
      for (const p of Object.values(P)) delete p.o; Object.assign(pk, { x: 0, y: -4, vx: 0, vy: 0 }); z.trace.length = 0; z.but = null; z.arret = false; z.porteur = null; sc.ts = 99; sc.tirs.length = sc.arrets.length = 0; mode = 'mise'; t0 = z.T; vol = null; plan = null; but = null; z.K = tr.k; dernierChg = tK = z.T;
      sc.gA = tr.g[0]; sc.gB = tr.g[1];
    }
    // Le chrono du match : une tranche de vingt secondes à la fois, et il s'arrête presque quand une chance doit se montrer
    function temps(dt) {
      if (z.but || mode === 'mise' || !tr) return; const v = but ? 1.6 : 20 / TRANCHE; z.jeu = Math.min(tr.t + 20, z.jeu + v * dt); chrono += v * dt; if (chrono < 20 || but) return;
      chrono = 0; const q = o.suivant(); if (!q) { tr = null; mode = 'sirene'; t0 = z.T; z.dit = 'Fin de la période.'; return; } tr = q; z.jeu = tr.t;
      const gros = tr.tirs.find(x => x.but) || tr.tirs.find(x => x.fort); if (gros) { but = gros; plan = null; attente.length = 0; z.etire = z.T; } else for (const x of tr.tirs) { if (!attente.length && z.T - tirFait > 6) attente.push({ ...x, lim: z.T + 2.6 }); }
      if (but) { if (!gros.u[but.k].every(i => eq[but.k].includes(i))) changer(but.k, true); } else if (z.T - dernierChg > 9) { const k = (derK ^= 1); if (att(k, pk).x > 10) changer(k); else derK ^= 1; }
    }
    // Le changement : ceux qui sortent filent au banc, et les autres sautent sur la glace quand ils y arrivent
    function changer(k, tous) { const veut = tous && but ? but.u[k] : tr.u[k], sort = eq[k].filter(i => !veut.includes(i) && !sortie[i]), entre = veut.filter(i => !eq[k].includes(i) && !Object.values(sortie).some(x => x.i === i)); if (!sort.length) return; dernierChg = z.T;
      // Un défenseur pour un défenseur, un avant pour un avant
      sort.sort((a, b) => (z.porteur === a) - (z.porteur === b)).forEach((i, n) => { const d = o.qui(i).d, j = entre.findIndex(e => o.qui(e).d === d), e = entre.splice(Math.max(0, j), 1)[0]; if (e != null) sortie[i] = { i: e, t: z.T + n * .28, k }; }); }
    const PORTE = k => ({ x: (k ? -1 : 1) * 24, y: -38.2 });
    function sauter() {
      for (const i of Object.keys(sortie)) { const p = P[i], x = sortie[i]; if (!p || z.porteur === +i || p.y > -34.5 || Math.abs(Math.abs(p.x) - 24) > 15) continue; const r = roles[i]; delete P[i]; delete roles[i]; delete sortie[i]; const n = poser(x.i, x.k, r, p.x, -38.2); n.a = Math.PI / 2; n.vy = 9; roles[x.i] = r; eq[x.k] = eq[x.k].map(j => j === +i ? x.i : j); o.permuter?.(x.k, x.i, +i); }
    }

    /* ---------- Où aller ---------- dans le repère de son club : son filet à -89, l'autre à 89 */
    function attaque(p, r, a) { // son club a la rondelle
      const c = a.y < -2 ? -1 : a.y > 2 ? 1 : cote, y = r[1] === '-' ? -1 : 1, w = Math.sin(z.T * .9 + p.id) * 3, fort = y === c;
      if (a.x < -32) return r[0] === 'D' ? fort ? [cl(a.x - 6, -84, -50), 15 * c] : [-74, 12 * y] : r === 'C' ? [cl(a.x + 20, -62, -34), -4 * c + w] : fort ? [cl(a.x + 27, -52, -24), 33 * y] : [cl(a.x + 42, -44, -2), 18 * y + w];
      if (a.x < 27) return r[0] === 'D' ? [a.x - (fort ? 24 : 30), 14 * y] : r === 'C' ? [a.x + 5, -9 * c + w] : [a.x + 13, 29 * y + w];
      return r[0] === 'D' ? fort ? [cl(a.x - 24, 33, 40), 20 * y + w] : [33, 9 * y + w] : r === 'C' ? [60 + w, 6 * c - w] : fort ? [cl(a.x + 6, 68, 82), 27 * y + w] : [79, 9 * y + w * .6];
    }
    function defense(p, r, a) { // a : la rondelle vue de son côté, son filet à -89
      const c = a.y < 0 ? -1 : 1, y = r[1] === '-' ? -1 : 1, w = Math.sin(z.T * .8 + p.id * 2) * 2, fort = y === c;
      if (a.x < -25) return r[0] === 'D' ? fort ? [lerp(a.x, -84, .5), lerp(a.y, 0, .45)] : [-79, 8 * y + w] : r === 'C' ? [cl(a.x + 3, -72, -56), a.y * .35] : fort ? [cl(a.x + 24, -56, -40), 21 * y] : [-54 + w, 6 * y];
      if (a.x < 26) return r[0] === 'D' ? [Math.max(-72, a.x - (fort ? 20 : 27)), 12 * y + a.y * .25] : r === 'C' ? [a.x - 9, a.y * .7] : [a.x - 4, 24 * y];
      return r[0] === 'D' ? [Math.min(24, a.x - 34), 16 * y] : r === 'C' ? [a.x - 7, a.y * .85] : fort ? [cl(a.x - 16, 30, 66), 29 * y] : [cl(a.x - 30, 24, 48), 7 * y + w];
    }
    function conduire(p) { // le porteur : il monte par son couloir, puis protège la rondelle le long de la bande
      const a = att(p.q, p), c = plan?.c ?? cote; if (plan?.tir && a.x > 20) return [plan.x, plan.y, 24];
      if (a.x < -76 && Math.abs(a.y) < 14) return [-80, 24 * c, 20]; if (a.x < 24) { const d = P[z.presse], q = d && att(p.q, d), dev = q && q.x > a.x && q.x - a.x < 22 && Math.abs(q.y - a.y) < 11; return dev ? [a.x + 15, cl(a.y + (Math.abs(a.y) > 24 ? -Math.sign(a.y) : a.y >= q.y ? 1 : -1) * 20, -30, 30), 29] : [a.x + 26, lerp(a.y, 23 * c, .6), 28]; } const w = Math.sin(z.T * 1.1 + p.id); return roles[p.id][0] === 'D' && a.x < 50 ? [38, 12 * c + w * 9, 15] : [66 + w * 13, 30 * c, 20];
    }
    function cible(p) {
      const k = z.K;
      if (p.r === 'juge') { const n = +p.id[1]; if (mode === 'mise') return n ? { x: p.x, y: p.y, v: 6 } : z.T - t0 > 1.2 ? { x: -2, y: -22, v: 13 } : { x: 0, y: -10, v: 12 }; const c = pk.y > 0 ? -1 : 1;
        return n === 2 ? { x: cl(pk.x - 17 * s(k), -80, 80), y: lerp(p.y > 0 ? 36 : -36, 36 * c, Math.abs(pk.x) < 30 && Math.abs(p.y) < 30 ? 1 : 0), v: 28 } : { x: (n ? -25 : 25) + (Math.sign(pk.x) === (n ? 1 : -1) ? (n ? 1 : -1) * 8 : 0), y: n ? 38.5 : -37.5, v: 22 }; }
      if (p.r === 'g') { const S = p.q ? 1 : -1, X = S * 89; if (z.arret && p.id === sc.gB) return { x: p.x, y: p.y, v: 0 }; const a = Math.atan2(pk.y, Math.max(4, Math.abs(X - pk.x))), loin = Math.abs(X - pk.x), pr = 4.6 + cl((loin - 14) / 30, 0, 1) * cl(((p.agile ??= o.qui(p.id).h?.lat ?? 65) - 50) / 30, .1, 1) * 2;
        if (plan?.but && plan.vise && p.q !== k) return { x: X - S * 4.6, y: -Math.sign(plan.vise.y) * 3, v: z.T > sc.ts - .6 ? 4 : 10 }; return { x: X - S * Math.cos(a) * pr, y: cl(Math.sin(a) * 5.6, -4.2, 4.2), v: 12 }; }
      if (z.but) { if (p.q === z.butK) { const m = P[sc.S], d = z.T - z.but.t; if (p === m || !m) return { x: cl(z.but.x + 4 * s(p.q), -84, 84), y: z.but.y < 0 ? -27 : 27, v: 18 }; const n = eq[p.q].indexOf(p.id); return d < .25 ? { x: p.x, y: p.y, v: 8 } : { x: m.x + Math.cos(n * 1.35 + .4) * 10.4, y: cl(m.y + Math.sin(n * 1.35 + .4) * 10.4, -37, 37), v: 23 }; } return { x: p.x + p.vx * .4, y: p.y + p.vy * .4, v: 7 }; }
      if (mode === 'sirene') return { x: p.x + p.vx * .4 + (PORTE(p.q).x - p.x) * .06, y: p.y - 4, v: 9 };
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
      if (p.q !== k && p.id === z.presse) { const q = P[z.porteur] || pk, n = { x: -89 * s(p.q), y: 0 }, d = dst(q, n) || 1; return { x: q.x + (q.vx || 0) * .25 + (n.x - q.x) / d * 9, y: q.y + (q.vy || 0) * .25 + (n.y - q.y) / d * 9, v: 30 }; }
      return { x: m[0] * s(p.q), y: cl(m[1], -36, 36) * s(p.q), v: Math.abs(a.x) < 32 ? 30 : 24 };
    }

    /* ---------- Ce que fait la rondelle ---------- */
    const baton = p => { const g = Co.geste(sc, p, z.T + .05), c = Math.cos(p.a), v = Math.sin(p.a); if (g && g.u < .1) return { x: p.x + c * g.rx - v * g.ry, y: p.y + v * g.rx + c * g.ry }; const w = Math.sin(z.T * 7) * 1.1; return { x: p.x + c * 5 - v * w, y: p.y + v * 5 + c * w }; };
    const porter = (q, p, dt) => { const g = z.prise = Math.min(27, (z.prise ?? 27) + dt * 26); pk.vx += (g * g * (q.x - pk.x) - 1.7 * g * (pk.vx - p.vx)) * dt; pk.vy += (g * g * (q.y - pk.y) - 1.7 * g * (pk.vy - p.vy)) * dt; pk.x += pk.vx * dt; pk.y += pk.vy * dt; };
    const libre = (a, b, sauf) => Object.values(P).reduce((m, p) => { if (p.q === 2 || sauf.includes(p.id)) return m; const q = segment(p, a, b); return q.u < .04 ? m : Math.min(m, q.d); }, 30);
    function passer(de, a, perdu) { const t = z.T + .2; sc.tirs.push({ i: de, t, genre: 'tape' }); vol = { de, a, t, x: null, perdu }; }
    function tirer(p) { const g = plan.type === 'echappee' ? 'feinte' : plan.type === 'pointe' ? 'frappe' : plan.une ? 'reception' : 'poignet', t = z.T + ({ feinte: .85, frappe: .6, reception: .34, poignet: .44 })[g]; sc.tirs.push({ i: p.id, t, genre: g }); sc.ts = t; sc.S = p.id; vol = { tir: true, de: p.id, t, k: p.q }; const X = 92 * s(p.q); plan.vise = { x: X, y: (R() < .5 ? -1 : 1) * 4.4 }; if (o.film) o.film.k = p.q; }
    // À qui : un coéquipier démarqué, plutôt devant, jamais hors-jeu
    function receveur(p, vers) { const k = p.q, a = att(k, p), l = eq[k].filter(i => i !== p.id && P[i] && !sortie[i]).map(i => { const q = att(k, P[i]), d = dst(P[i], p), b = libre(pk, P[i], [p.id, i]); return { i, b, n: (q.x - a.x) * vers + Math.min(b, 9) * 3.4 - Math.abs(d - 32) * .5 + R() * 9 - (!z.entre && q.x > 24 ? 99 : 0) - (d < 15 ? 30 : 0) }; }).sort((x, y) => y.n - x.n); return l[0]?.b > 4.4 ? l[0].i : null; }
    const proche = k => eq[k].filter(i => P[i] && !sortie[i]).sort((a, b) => dst(P[a], pk) - dst(P[b], pk))[0];
    function prendre(i) { const p = P[i], change = p.q !== z.K; z.porteur = i; z.K = p.q; z.prise = 15; pk.vx = lerp(pk.vx, p.vx, .8); pk.vy = lerp(pk.vy, p.vy, .8); garde = null; z.arret = false; const a = att(p.q, p); if (change) { tK = z.T; if (mode === 'jeu') dire(a.x > 25 ? `Vol de la rondelle par ${nom(i)}!` : a.x < -45 ? `${nom(i)} récupère dans sa zone.` : `${nom(i)} s’empare de la rondelle.`); z.entre = a.x > 25; cote = a.y < 0 ? -1 : 1; if (plan && plan.k !== p.q) plan = null; } prochain = z.T + .6 + R() * .8; }
    function decider() {
      const p = P[z.porteur]; if (!p || vol || z.T < prochain || z.but) return; const k = p.q, a = att(k, p), x = but && !but.fait ? but : attente.find(q => q.lim > z.T && q.k === k); prochain = z.T + .6 + R() * .9; while (attente[0]?.lim < z.T) attente.shift();
      // Une chance à montrer : le bon club doit d'abord avoir la rondelle, puis la zone
      if (x && x.k === k) { if (!plan?.tir) { const c = x.y * s(k) < 0 ? -1 : 1, X = cl(x.x * s(k), 44, 79); plan = { tir: true, k, sh: x.sh, x: X, y: x.y * s(k), type: x.type, but: x.but, x0: x, c }; }
        const S = P[x.sh], la = a.x > 30; if (x.sh === p.id) { if (la && (dst(p, { x: plan.x * s(k), y: plan.y * s(k) }) < 11 || a.x > 72)) return tirer(p); prochain = z.T + .06; return; }
        if (S && la) { const b = att(k, S); if (b.x > 38 && (Math.hypot(b.x - plan.x, b.y - plan.y) < 13 || z.T - (plan.t ??= z.T) > 1.8) && dst(S, p) > 13 && libre(pk, S, [p.id, S.id]) > 3.2) { plan.une = true; return passer(p.id, S.id); } prochain = z.T + .12; if (z.T - plan.t < 2.6) return; return passer(p.id, S.id); }
        if (!S && !but) { attente.length = 0; plan = null; } else { if (a.x < 20) { const i = receveur(p, 1); if (i != null && R() < .5) return passer(p.id, i); } return; } }
      const tient = z.T - tK, perd = x ? x.k !== k && tient > 1.2 : tr && tr.k !== k && tient > (a.x > 25 ? 5.5 : a.x < -25 ? 3.5 : 99);
      if (perd && (a.x < 20 || R() < .55)) { const v = eq[1 - k].filter(i => P[i] && !sortie[i] && dst(P[i], p) < 48).sort((m, n) => libre(pk, P[n], [p.id, n]) - libre(pk, P[m], [p.id, m]) || 0)[0]; if (v != null) return passer(p.id, v, true); }
      if (perd && a.x > 20) { garde = { k: 1 - k, i: null }; const t = z.T + .2; sc.tirs.push({ i: p.id, t, genre: 'tape' }); vol = { fond: true, de: p.id, t, k: 1 - k }; return; }
      // Sinon il joue : une passe en montant, une rondelle qui circule en zone, ou il garde
      const i = receveur(p, a.x < 25 ? .9 : .12), coince = a.x < 25 && Math.hypot(p.vx, p.vy) < 10; if (i != null && R() < (coince ? 1 : 0) +  (a.x < -40 ? .75 : a.x < 25 ? .5 : .8)) return passer(p.id, i);
      if (a.x > 35) cote = R() < .2 ? -cote : a.y < 0 ? -1 : 1;
    }
    function rondelle(dt) {
      const T = z.T, n = pk, ox = n.x, oy = n.y;
      if (mode === 'mise') { const u = T - t0, j = P.j0, d = 1.2; if (u < d) { const w = cl((u - d + .22) / .22, 0, 1); n.x = lerp(j.x, 0, w); n.y = lerp(j.y + 4.6, 0, w * w); } else if (u < d + .3) { n.x = Math.sin(u * 42) * 1.1; n.y = Math.cos(u * 37) * .7; } else { const k = tr.k, i = eq[k].find(i => roles[i] === (R() < .5 ? 'D-' : 'D+')) ?? eq[k][1]; mode = 'jeu'; z.K = k; z.entre = false; passer(eq[k].find(i => roles[i] === 'C'), i); vol.t = T; } n.vx = n.vy = 0; return; }
      if (z.but) return;
      if (vol && T >= vol.t) {
        if (vol.x == null) { vol.x = n.x; vol.y = n.y; z.porteur = null; vol.v0 = Math.hypot(n.vx, n.vy);
          if (vol.fond) { const S = s(1 - vol.k), c = n.y < 0 ? -1 : 1; n.vx = 62 * S; n.vy = 26 * c; z.K = vol.k; garde = { k: vol.k, i: null, t: T }; vol = null; plan = null; return; }
          if (vol.tir) { const X = P[sc.S], G = tr?.g[1 - vol.k] ?? sc['g' + (vol.k ? 'A' : 'B')]; sc.gB = G; z.eclat = { x: n.x, y: n.y, a: Math.atan2(-n.y, 90 * s(vol.k) - n.x), t: z.reel, n: 7 }; vol.d = cl(Math.hypot(n.x - 89 * s(vol.k), n.y) / 105, .14, .5); vol.G = G;
            const g = P[G], c = Math.cos(g.a), v = Math.sin(g.a), r = R(), lat = plan.vise.y, h = (-v * (89 * s(vol.k) - g.x) + c * lat) > 0 ? 1 : -1, w = r < .3 ? 'papillon' : r < .55 ? (h > 0 ? 'mitaine' : 'bloqueur') : r < .8 ? 'jambiere' : 'couvre'; sc.arrets.length = 0; sc.arrets.push({ t: T + vol.d, genre: plan.but ? r < .5 ? 'papillon' : h > 0 ? 'mitaine' : 'bloqueur' : w, cote: h, rate: !!plan.but, glisse: !!plan.une, fin: plan.but ? 1e9 : T + vol.d + .95 }); }
          else vol.d = cl(Math.hypot(n.x - P[vol.a]?.x, n.y - P[vol.a]?.y) / 68, .14, .9); }
        const u = (T - vol.t) / vol.d;
        if (vol.tir) { const G = P[vol.G], A = sc.arrets[0], q = plan.but ? plan.vise : Co.contact(G, A) || G; if (u < 1) { n.x = lerp(vol.x, q.x, u); n.y = lerp(vol.y, q.y, u); }
          else if (plan.but) { z.but = { t: T, x: P[sc.S].x, y: P[sc.S].y }; z.butK = vol.k; z.dit = `But de ${nom(sc.S)}!`; parle = T + 1; z.auBut?.(plan.x0); vol = null; tirFait = T; }
          else { z.dit = { mitaine: 'Arrêt de la mitaine de ', bloqueur: 'Arrêt du bloqueur de ', papillon: 'Le papillon : arrêt de ', jambiere: 'Arrêt de la jambière de ', couvre: 'Le gardien garde la rondelle : ' }[A.genre] + nom(vol.G) + '.'; parle = T; z.auTir?.(plan.x0); z.arret = true; const tient = A.genre === 'mitaine' || A.genre === 'couvre', k = tr && but !== plan.x0 && tr.k === vol.k && !tient ? vol.k : tient ? 1 - vol.k : R() < .7 ? 1 - vol.k : vol.k; if (but === plan.x0) but = null; attente.length = 0; tirFait = T;
            if (tient) garde = { k, tient: T + .75, G: vol.G, A, x: n.x, y: n.y }; else { const c = Math.sign(n.y - G.y) || 1, S = s(vol.k); n.vx = -20 * S - 8 * R() * S; n.vy = c * (20 + 9 * R()); garde = { k, i: null, t: T }; } z.K = k; z.entre = k === vol.k; sc.ts = T; plan = null; vol = null; } }
        else { const p = P[vol.a]; if (!p) { garde = { k: z.K, i: null, t: T }; n.vx = (n.x - ox) / dt; n.vy = 0; vol = null; } else { const q = baton(p); if (u < 1) { n.x = lerp(vol.x, q.x, u); n.y = lerp(vol.y, q.y, u); } else { const une = plan?.une && vol.a === plan.sh; vol = null; prendre(p.id); if (une && plan) tirer(p); } } }
        if (!garde) { n.vx = (n.x - ox) / dt; n.vy = (n.y - oy) / dt; }
      } else if (garde) {
        if (garde.tient) { const q = Co.contact(P[garde.G], garde.A) || garde; n.x = q.x; n.y = q.y; n.vx = n.vy = 0; if (T > garde.tient) { const i = eq[garde.k].filter(i => P[i] && roles[i][0] === 'D' && !sortie[i]).sort((a, b) => dst(P[a], n) - dst(P[b], n))[0] ?? proche(garde.k); z.arret = false; sc.arrets.length = 0; sc.ts = 99; garde = null; vol = { de: null, a: i, t: T, x: null }; } }
        else { Ph.glisser(n, dt, []); garde.i = proche(garde.k); if (T > garde.t + .5) z.arret = false; const m = P[garde.i]; if (m && dst(m, n) < 6.6 && T > garde.t + .35) { prendre(m.id); sc.ts = 99; } }
      } else if (z.porteur != null && P[z.porteur]) porter(baton(P[z.porteur]), P[z.porteur], dt);
      if (!z.entre && att(z.K, n).x > 25.5) { z.entre = true; if (z.porteur != null && !z.arret) dire(`Entrée de zone de ${nom(z.porteur)}.`); } if (z.entre && att(z.K, n).x < 23) z.entre = false;
    }

    /* ---------- Un pas ---------- */
    z.pas = (_, dt) => {
      z.T += dt; z.reel = z.T; const T = z.T; temps(dt); if (but && !but.fait && z.T - z.etire > 14 && !vol) { but.fait = true; if (!but.but) but = null; else but.fait = false; }
      if (mode === 'jeu' && !z.but) { decider(); sauter(); }
      if (mode === 'sirene' && T - t0 > 1.8) z.fin = true;
      if (z.but && T - z.but.t > 3.2) z.coupe = cl((T - z.but.t - 3.2) / .35, 0, 1); else z.coupe = Math.max(0, z.coupe - dt * 3);
      if (z.but && T - z.but.t > 3.6) { chrono = 20; but = null; const q = o.suivant(); if (!q) { tr = null; z.fin = true; return; } tr = q; z.jeu = tr.t; chrono = 0; engager(); z.dit = 'Mise au jeu au centre.'; for (const p of Object.values(P)) Co.suivre(z, p, dt, Object.values(P)); z.coupe = 1; return; }
      if (sc.tirs.length > 6) sc.tirs.shift(); if (sc.arrets[0] && T > sc.arrets[0].fin) { sc.arrets.length = 0; }
      const l = Object.values(P), V = z.voie = vol && vol.x != null && vol.a && P[vol.a] ? { a: pk, b: P[vol.a] } : null, pres = eq[1 - z.K].filter(i => P[i] && !sortie[i]).sort((a, b) => dst(P[a], pk) - dst(P[b], pk) + (a === z.presse ? -5 : 0) + (b === z.presse ? 5 : 0)); z.presse = pres[0];
      for (const p of l) {
        const c = cible(p), g = p.r === 'g', K = g ? 5 : 2.4; let x = (c.x - p.x) * K, y = (c.y - p.y) * K, mx = c.v, v = Math.hypot(x, y); p.tient = p.id === z.porteur || vol && (p.id === vol.a || p.id === vol.de); if (v > mx) { x *= mx / v; y *= mx / v; }
        if (V && !vol.perdu && p.id !== vol.a && p.id !== vol.de && !g) { const q = segment(p, V.a, V.b); if (q.d < 6.4 && q.u > 0 && q.u < 1) { const X = V.a.x + (V.b.x - V.a.x) * q.u, Y = V.a.y + (V.b.y - V.a.y) * q.u, d = q.d || 1; x += (p.x - X) / d * (6.4 - q.d) * 9; y += (p.y - Y) / d * (6.4 - q.d) * 9; } }
        if (!g) for (const q of l) { if (q === p) continue; const rx = q.x - p.x, ry = q.y - p.y, D = Math.hypot(rx, ry); if (D > 24) continue; const wx = p.vx - q.vx, wy = p.vy - q.vy, w2 = wx * wx + wy * wy, t = w2 > 1 ? cl((rx * wx + ry * wy) / w2, 0, .5) : 0, ex = rx - wx * t, ey = ry - wy * t, E = Math.hypot(ex, ey), m = CORPS + 1 + (p.tient || z.but ? 0 : q.q === p.q ? 7 : 2); if (E >= m) continue;
          let nx = -ex / (E || 1), ny = -ey / (E || 1); if (E < 1.5) { nx = -ry / (D || 1); ny = rx / (D || 1); } const k = (m - E) * 3.2 * (q.r === 'g' ? 1.6 : 1) * (p.tient ? .4 : 1), wl = Math.hypot(x, y) || 1, ux = x / wl, uy = y / wl, av = (nx * ux + ny * uy) * k, co = (-nx * uy + ny * ux) * k, a2 = av < 0 ? av * .3 : av; x += ux * a2 - uy * co; y += uy * a2 + ux * co; }
        v = Math.hypot(x, y); if (v > mx) { x *= mx / v; y *= mx / v; } Ph.patiner(p, x, y, dt);
      }
      for (let n = 0; n < 2; n++) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j], d = dst(a, b) || .1; if (d >= CORPS) continue; const k = Math.min((CORPS - d) * .5, 6 * dt), x = (a.x - b.x) / d, y = (a.y - b.y) / d, ga = a.r === 'g' ? 0 : b.r === 'g' ? 2 : 1, gb = 2 - ga; a.x += x * k * ga; a.y += y * k * ga; b.x -= x * k * gb; b.y -= y * k * gb; Ph.contact(a, b, x, y, false, true); }
      for (const p of l) if (p.r !== 'g') for (const X of [92, -92]) { const d = Math.hypot(p.x - X, p.y) || .1; if (d < 10) { const k = Math.min(10 - d, 28 * dt); p.x += (p.x - X) / d * k; p.y += p.y / d * k; } }
      for (const p of l) {
        if (!p.r) continue; p.x = cl(p.x + p.vx * dt, -96, 96); p.y = cl(p.y + p.vy * dt, -38.5, 38.5); const g = p.r === 'g', G = !z.but && Co.geste(sc, p, T), v = Math.hypot(p.vx, p.vy), recule = !g && p.q !== 2 && p.q !== z.K && roles[p.id]?.[0] === 'D' && !sortie[p.id] && att(p.q, pk).x > att(p.q, p).x + 8 && p.vx * s(p.q) < 0 && v < 27, b = (p.q ? 1 : -1) * 90;
        let h = G && G.genre !== 'tape' && G.u > -.6 && G.u < .4 ? Math.atan2(-p.y, 90 * s(p.q) - p.x) : G && vol?.a && P[vol.a] && G.u < .15 ? Math.atan2(P[vol.a].y - p.y, P[vol.a].x - p.x) : !g && !recule && v > (p.q === 2 ? 17 : 7) ? Math.atan2(p.vy, p.vx) : Math.atan2(pk.y - p.y, pk.x - p.x); const m = p.q ? Math.PI : 0; if (g) h = m + cl(Math.atan2(Math.sin(h - m), Math.cos(h - m)), -1.1, 1.1); let d = Math.atan2(Math.sin(h - p.a), Math.cos(h - p.a)); if (g && p.id === sc.gB && (z.but || z.arret)) d = 0; p.a += d * Math.min(1, dt * (G ? 9 : 6));
      }
      for (const p of l) if (P[p.id]) Co.suivre(z, p, dt, l); rondelle(dt); z.trace.push([pk.x, pk.y]); if (z.trace.length > 16) z.trace.shift();
    };
    // Ce que la caméra doit savoir
    z.chaud = () => !!plan?.tir && Math.abs(pk.x) > 34 || z.arret; z.etat = () => ({ mode, plan, vol, garde, but, sortie, roles, eq });
    engager(); z.dit = 'Mise au jeu.'; return z;
  }
  return { creer };
})();
if (typeof module !== 'undefined') module.exports = Direct;
