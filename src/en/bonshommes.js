/* Fabriqué par outils/anglais.js à partir de src/bonshommes.js : ne pas modifier ici. */
/* Les joueurs vus de haut dans les buts animés : un chandail propre à chaque club, aux couleurs du club, et un corps qui patine.
   style(t, chez) donne les couleurs et les motifs ; suivre() adoucit le mouvement ; dessiner() trace le joueur.
   Repère du dessin : le joueur regarde vers +x, en pieds. Rien ici ne touche au match. */
const Bonshommes = (() => {
  const ECH = 1.15, cl = (x, a, b) => Math.max(a, Math.min(b, x)), mi = (a, b, u) => a + (b - a) * u;
  const rvb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, hex = l => `#${l.map(v => Math.round(cl(v, 0, 255)).toString(16).padStart(2, '0')).join('')}`;
  const teinte = (h, k) => hex(rvb(h).map(v => k < 0 ? v * (1 + k) : v + (255 - v) * k)), ecart = (a, b) => { const p = rvb(a), q = rvb(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }, lum = h => { const [r, v, b] = rvb(h); return (r * .3 + v * .59 + b * .11) / 255; };

  /* Un motif par club : [empiècement, manches, torse, culotte, gants]
     Couleurs : b = fond du chandail, x = première garniture, y = deuxième, n = noir, a = couleur foncée du club.
     Empiècement : r arrondi, p en pointe, e aux épaules, c au col, - aucun. Manches : bandes [début, fin, couleur], de l'épaule au gant. */
  const un = c => [[.45, .68, c]], MANCHES = {
    large: [[.4, .72, 'x']], bordee: [[.36, .44, 'y'], [.44, .68, 'x'], [.68, .76, 'y']], double: [[.34, .48, 'x'], [.6, .74, 'x']], triple: [[.3, .4, 'x'], [.48, .58, 'y'], [.66, .76, 'x']],
    poignet: [[.56, 1, 'x']], poignet2: [[.5, .6, 'y'], [.6, 1, 'x']], pleine: [[0, 1, 'x']], pleine2: [[0, .5, 'x'], [.5, .6, 'y'], [.6, 1, 'x']], cerceaux: [[.14, .28, 'x'], [.42, .56, 'x'], [.7, .84, 'x']],
    haute: [[.16, .42, 'x'], [.42, .5, 'y']], fine: un('y'), duo: [[.38, .54, 'x'], [.54, .7, 'y']], unie: [],
  };
  const MOTIFS = [
    ['r', 'bordee', 'ourlet', 'a', 'a'], ['-', 'large', 'ceinture', 'n', 'n'], ['p', 'double', 'ourlet', 'a', 'x'], ['e', 'triple', '-', 'a', 'a'], ['-', 'cerceaux', 'cerceaux', 'n', 'n'], ['r', 'poignet', 'ourlet', 'a', 'x'], ['c', 'duo', 'double', 'a', 'a'], ['p', 'bordee', '-', 'x', 'a'],
    ['e', 'poignet2', 'ourlet', 'n', 'n'], ['-', 'double', 'double', 'a', 'a'], ['r', 'triple', 'ceinture', 'x', 'a'], ['-', 'pleine2', 'ourlet', 'n', 'n'], ['e', 'large', 'double', 'a', 'x'], ['c', 'haute', 'ceinture', 'a', 'a'], ['-', 'pleine', 'ourlet', 'n', 'n'], ['r', 'duo', 'double', 'x', 'x'],
    ['p', 'triple', 'double', 'a', 'a'], ['-', 'bordee', 'ceinture', 'a', 'x'], ['r', 'large', 'ourlet', 'n', 'n'], ['p', 'poignet2', 'double', 'a', 'x'], ['e', 'pleine', '-', 'a', 'a'], ['-', 'triple', 'ceinture', 'n', 'x'], ['c', 'large', 'double', 'a', 'a'], ['r', 'haute', '-', 'a', 'x'],
    ['e', 'double', 'ceinture', 'n', 'n'], ['p', 'large', 'ceinture', 'x', 'a'], ['-', 'duo', 'ourlet', 'n', 'x'], ['c', 'poignet', 'double', 'n', 'n'], ['e', 'bordee', 'double', 'a', 'a'], ['c', 'cerceaux', 'ourlet', 'a', 'x'], ['p', 'pleine2', '-', 'x', 'a'], ['r', 'double', 'ceinture', 'n', 'n'],
  ];
  // fonce : la couleur qui porte un numéro blanc. Le club local joue dans cette couleur, le visiteur en blanc.
  function style(t, fonce, couleur) {
    const a = fonce, autre = [t.c1, t.c2].sort((p, q) => ecart(q, a) - ecart(p, a))[0], vif = ecart(autre, a) < 70 ? '#ffffff' : autre, pale = ecart(vif, '#ffffff') < 75;
    const b = couleur ? a : '#ffffff', x = couleur ? vif : a, y = couleur ? pale ? teinte(a, .45) : '#ffffff' : pale ? teinte(a, .5) : vif;
    const c = { a, b, x, y, n: '#16191e' }, m = MOTIFS[(t.id ?? 0) % MOTIFS.length], p = k => c[k];
    return { col: m[0], manches: MANCHES[m[1]].map(([d, f, k]) => [d, f, p(k)]), torse: m[2], b, x, y, culotte: m[3] === 'x' && !couleur ? a : p(m[3]), gants: m[4] === 'x' && !couleur ? a : p(m[4]), casque: couleur ? teinte(a, -.3) : a, bord: couleur ? teinte(a, -.5) : a, num: couleur ? '#ffffff' : lum(a) > .45 ? teinte(a, -.3) : a };
  }

  /* Le mouvement du corps, à chaque pas de simulation : tout passe par des ressorts, rien ne saute */
  const ressort = (o, k, but, w, dt) => { const v = `${k}V`; o[v] = (o[v] || 0) + (w * w * (but - o[k]) - 2 * w * (o[v] || 0)) * dt; o[k] += o[v] * dt; };
  const monde = (o, x, y) => ({ x: o.x + Math.cos(o.a) * x * ECH - Math.sin(o.a) * y * ECH, y: o.y + Math.sin(o.a) * x * ECH + Math.cos(o.a) * y * ECH });
  const loin = (p, a, b) => { const x = b.x - a.x, y = b.y - a.y, u = cl(((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y || 1), 0, 1); return Math.hypot(p.x - a.x - x * u, p.y - a.y - y * u); };
  const croise = (a, b, c, d) => { const k = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x); return k(a, b, c) * k(a, b, d) < 0 && k(c, d, a) * k(c, d, b) < 0; };
  function suivre(z, p, dt, tous = []) {
    const { sc, puck, T } = z, vit = Math.hypot(p.vx, p.vy);
    const o = p.o ||= { x: p.x, y: p.y, a: p.a, ta: p.a, f: p.id === undefined ? 0 : (String(p.id).charCodeAt(0) * 7 + String(p.id).length * 3) % 6, am: 0, pen: 0, bx: 6, by: p.id % 3 ? 1.3 : -1.3, fete: 0, pap: 0, v: vit, sol: 0, vac: 0 };
    // La place affichée suit la vraie place sans retard, mais sans les petites secousses des contacts
    const w = 15; o.x += p.vx * dt + (p.x - o.x) * Math.min(1, dt * w); o.y += p.vy * dt + (p.y - o.y) * Math.min(1, dt * w);
    o.ta += Math.atan2(Math.sin(p.a - o.ta), Math.cos(p.a - o.ta)); ressort(o, 'a', o.ta, 13, dt);
    // Il pousse pour accélérer et glisse quand il a sa vitesse ou qu'il tourne
    const acc = (vit - o.v) / dt; o.v = vit; const pousse = vit < 2.5 ? 0 : cl(.42 + acc / 45 + (vit > 24 ? .2 : 0), .22, 1) * Math.min(1, vit / 9);
    ressort(o, 'am', pousse, 7, dt); o.f += dt * (3.2 + 4.6 * Math.min(1, vit / 26)) * Math.min(1, vit / 5);
    ressort(o, 'pen', cl((o.aV || 0) * vit / 90, -1, 1), 9, dt); o.recul = p.vx * Math.cos(p.a) + p.vy * Math.sin(p.a) < -3; o.rec = mi(o.rec ?? 0, o.recul ? 1 : 0, Math.min(1, dt * 8));
    ressort(o, 'fete', z.but && !p.q && p.r !== 'g' && T - z.but.t > .12 ? 1 : 0, 10, dt);
    // Quelqu'un le suit de près : sa jambe pousse plus court, pour ne pas lui toucher
    let pres = 0; for (const q of tous || []) { if (q === p) continue; const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1; if (d < 15 && -(dx * Math.cos(p.a) + dy * Math.sin(p.a)) / d > .55) pres = Math.max(pres, cl((15 - d) / 4, 0, 1)); } ressort(o, 'pres', pres, 9, dt);
    // L'équilibre se voit : il ouvre les bras quand il vacille, il s'étend sur la glace quand il tombe
    ressort(o, 'vac', p.chute ? 0 : cl((.8 - (p.eq ?? 1)) * 1.7, 0, 1), 9, dt); ressort(o, 'sol', p.chute && p.chute.t < p.chute.sol ? 1 : 0, p.chute && p.chute.t < p.chute.sol ? 12 : 6, dt);
    if (p.r === 'g') { ressort(o, 'pap', !sc.combat && (z.but || T > sc.ts - .12) ? 1 : 0, 16, dt); return; }
    // Le bâton : sur la rondelle quand elle est proche, derrière avant le tir, devant après
    const h = p.id % 3 ? 1 : -1, ca = Math.cos(o.a), sa = Math.sin(o.a), dx = puck.x - o.x, dy = puck.y - o.y, px = dx * ca + dy * sa, py = dy * ca - dx * sa; let bx = 6, by = 1.3 * h, k = 15;
    if (p.chute) { bx = 4.5; by = 3.6 * h; } else if (!sc.combat && !z.but && !z.arret && Math.hypot(dx, dy) < 9 && px > .5) { bx = cl(px, 3.6, 7.4); by = cl(py, -4.2, 4.2); k = z.porteur === p.id ? 40 : 20; }
    if (!sc.combat && p.id === sc.S) { const u = T - sc.ts; if (u > -.34 && u < -.08) { bx = -2.2; by = 5.6 * h; k = 20; } else if (u >= -.08 && u < .06) { bx = 6.8; by = .6 * h; k = 55; } else if (u >= .06 && u < .34) { bx = 6; by = -3.8 * h; k = 22; } }
    // Jamais dans un autre joueur, un autre bâton ou la rondelle : il cherche l'angle libre le plus proche, sinon il le ramène contre lui
    if (!sc.combat && !z.but && !(z.porteur === p.id && !z.arret && Math.hypot(dx, dy) < 7.5) && !(p.id === sc.S && T > sc.ts - .1 && T < sc.ts + .1)) {
      const A = Math.atan2(by, bx), L = Math.hypot(bx, by), pres = tous.filter(q => q !== p && Math.hypot(q.x - p.x, q.y - p.y) < 17), lib = (an, l) => { const a = monde(o, 1.4, 0), b = monde(o, Math.cos(an) * (l + 1), Math.sin(an) * (l + 1)); return pres.every(q => loin(q.o || q, a, b) > 4.9 && !(q.o?.bout && croise(a, b, q.o.main, q.o.bout))) && (z.porteur === p.id || loin(puck, a, b) > 1.7) && !(z.voie && croise(a, b, z.voie.a, z.voie.b)); };
      let ok = null; for (const l of [L, 4.4]) { for (const e of [0, .3, -.3, .6, -.6, .95, -.95, 1.3, -1.3]) if (lib(A + (o.ec ?? 0) + e, l) && Math.abs(A + (o.ec ?? 0) + e) < 1.75) { ok = [(o.ec ?? 0) + e, l]; break; } if (ok) break; }
      if (!ok) { bx = 2.9; by = .9 * h; } else { o.ec = ok[0] * (1 - dt * 2); bx = Math.cos(A + ok[0]) * ok[1]; by = Math.sin(A + ok[0]) * ok[1]; } k = 26;
    }
    o.main = monde(o, 1.5, 0); o.bout = monde(o, o.bx, o.by);
    ressort(o, 'bx', bx, k, dt); ressort(o, 'by', by, k, dt);
  }

  /* ---------- Le dessin ---------- */
  function trait(g, l, w, c, bout = 'round') { g.strokeStyle = c; g.lineWidth = w; g.lineCap = bout; g.beginPath(); l.forEach((q, n) => n ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); }
  function rond(g, x, y, r, c, bord, w = .3) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); if (bord) { g.strokeStyle = bord; g.lineWidth = w; g.stroke(); } }
  // Une manche, de l'épaule au gant en passant par le coude, avec ses bandes
  function manche(g, e, m, s) {
    const c = [mi(e[0], m[0], .45) + .25, mi(e[1], m[1], .45) + Math.sign(e[1]) * .7], l1 = Math.hypot(c[0] - e[0], c[1] - e[1]), l = l1 + Math.hypot(m[0] - c[0], m[1] - c[1]) || 1, pt = u => { const d = u * l; return d < l1 ? [mi(e[0], c[0], d / l1), mi(e[1], c[1], d / l1)] : [mi(c[0], m[0], (d - l1) / (l - l1 || 1)), mi(c[1], m[1], (d - l1) / (l - l1 || 1))]; };
    trait(g, [e, c, m], 1.95, s.bord); trait(g, [e, c, m], 1.42, s.b); for (const [a, b, k] of s.manches) { const q = l1 / l, L = [pt(a)]; if (a < q && b > q) L.push(c); L.push(pt(b)); trait(g, L, 1.42, k, 'butt'); }
    rond(g, m[0], m[1], .8, s.gants, s.b === '#ffffff' ? '#ffffff' : s.bord, .22);
  }
  // Le dos d'un patineur penché vers l'avant : larges épaules devant, taille fine derrière
  function dos(g, k = 1) { g.beginPath(); g.moveTo(1.45, 0); g.bezierCurveTo(1.45, 1.5 * k, 1.25, 2.95 * k, -.1, 2.95 * k); g.bezierCurveTo(-1.5, 2.95 * k, -2.5, 2.3 * k, -3.45, 1.95 * k); g.bezierCurveTo(-4.15, 1.6 * k, -4.15, -1.6 * k, -3.45, -1.95 * k); g.bezierCurveTo(-2.5, -2.3 * k, -1.5, -2.95 * k, -.1, -2.95 * k); g.bezierCurveTo(1.25, -2.95 * k, 1.45, -1.5 * k, 1.45, 0); g.closePath(); }
  function torse(g, s, l = 1) {
    const Y = 3 * l, forme = () => dos(g, l);
    forme(); g.fillStyle = s.b; g.fill(); g.save(); g.clip(); const bande = (x, w, c) => { g.fillStyle = c; g.fillRect(x, -Y, w, 2 * Y); }, d = -4;
    if (s.torse === 'ourlet') bande(d, .85, s.x); else if (s.torse === 'double') { bande(d, .6, s.x); bande(d + .6, .4, s.y); } else if (s.torse === 'ceinture') { bande(d + .35, .7, s.x); } else if (s.torse === 'cerceaux') for (const k of [0, 1.35, 2.7]) bande(d + .3 + k, .65, s.x);
    if (s.col === 'r') { g.beginPath(); g.ellipse(1.35, 0, 1.6, 2.9, 0, 0, 7); g.fillStyle = s.x; g.fill(); g.strokeStyle = s.y; g.lineWidth = .3; g.stroke(); }
    else if (s.col === 'p') { g.beginPath(); g.moveTo(1.5, -3.4); g.lineTo(-1, 0); g.lineTo(1.5, 3.4); g.closePath(); g.fillStyle = s.x; g.fill(); g.strokeStyle = s.y; g.lineWidth = .3; g.stroke(); }
    else if (s.col === 'e') for (const k of [-1, 1]) { g.beginPath(); g.ellipse(-1.3, k * Y, 2.9, 1.1, k * -.22, 0, 7); g.fillStyle = s.x; g.fill(); g.strokeStyle = s.y; g.lineWidth = .3; g.stroke(); }
    else if (s.col === 'c') rond(g, 1.3, 0, 1.85, s.x);
    g.restore(); forme(); g.strokeStyle = s.bord; g.lineWidth = .38; g.stroke();
  }
  const tete = (g, x, c) => { g.beginPath(); g.ellipse(x, 0, 1.38, 1.14, 0, 0, 7); g.fillStyle = c; g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = .26; g.stroke(); trait(g, [[x + .7, -.6], [x + 1, 0], [x + .7, .6]], .34, '#bfe0f3'); };

  // i = { D: sens du dessin, s: style, num, marqueur }
  function dessiner(g, z, p, i) {
    const o = p.o, { D, s } = i, sc = z.sc, T = z.T, x = o.gx * D, y = o.gy * D, a = o.ga + (D < 0 ? Math.PI : 0), ph = Math.sin(o.f), am = o.am, f = cl(o.fete, 0, 1.1), saut = f * .07 * Math.abs(Math.sin(T * 7.5 + (o.f % 2))), E = ECH * (1 + saut), juge = p.r === 'juge', duel = p.r === 'duel', gd = p.r === 'g';
    g.save(); g.lineJoin = 'round'; g.translate(x + .5, y + 1 + saut * 12); g.rotate(a); g.beginPath(); g.ellipse(-1.2, 0, 2.9 * ECH, 3.2 * ECH, 0, 0, 7); g.fillStyle = '#00203028'; g.fill(); g.restore();
    g.save(); g.lineJoin = 'round'; g.translate(x, y); g.rotate(a); g.scale(E, E);
    if (gd) {
      const k = o.pap;
      for (const q of [-1, 1]) { g.save(); g.translate(2.2, q * (1.4 + 1.9 * k)); g.rotate(q * (.12 + 1.2 * k)); g.beginPath(); g.roundRect(-1.9, -1.2, 4.5, 2.4, .8); g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = s.bord; g.lineWidth = .4; g.stroke(); trait(g, [[-1.1, 0], [1.6, 0]], .55, s.x === '#ffffff' ? s.bord : s.x); g.restore(); }
      trait(g, [[1.8, -3.5], [5.2, -1.3]], .6, '#3a2a1c'); trait(g, [[5.2, -1.3], [5.5, 1.4]], .9, '#14171c');
      const bras = [[[-.4, -2.9], [1.7, -3.5]], [[-.4, 2.9], [1.5, 3.7 + .6 * k]]]; for (const [e, m] of bras) manche(g, e, m, s);
      torse(g, s, 1.14); g.beginPath(); g.roundRect(1, -4.7, 1.5, 2.3, .4); g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = s.bord; g.lineWidth = .35; g.stroke(); rond(g, 1.7, 3.8 + .6 * k, 1.25, s.gants, '#ffffff', .3); tete(g, 1.7, s.casque);
    } else {
      const sl = cl(o.sol, 0, 1);
      // Les jambes : chaque poussée part sous le corps, s'ouvre vers l'arrière, puis revient
      for (const k of [-1, 1]) {
        const e = (.5 + .5 * Math.sin(o.f + (k > 0 ? 0 : Math.PI))) ** 1.6 * am * (1 - .7 * f) * (1 - sl), fx = mi(mi(-4.1 - 2.6 * e * mi(1, .25, o.pres || 0), -3 + 2.6 * e, o.rec), -7.2 + k * .5, sl), fy = k * mi(1.5 + 2.5 * e, 1.7, sl), hx = -2.7, hy = k * 1.1;
        trait(g, [[hx, hy], [mi(hx, fx, .6), mi(hy, fy, .6)]], 1.85, juge ? '#15181d' : s.culotte); trait(g, [[mi(hx, fx, .58), mi(hy, fy, .58)], [fx, fy]], 1.35, juge ? '#15181d' : s.b); if (!juge) trait(g, [[mi(hx, fx, .72), mi(hy, fy, .72)], [mi(hx, fx, .86), mi(hy, fy, .86)]], 1.35, s.x, 'butt');
        g.save(); g.translate(fx, fy); g.rotate(k * e * .7 * (1 - 2 * o.rec)); trait(g, [[-1.25, 0], [1.45, 0]], .3, '#8fa2ae'); trait(g, [[-.6, 0], [.7, 0]], .86, '#11151b'); g.restore();
      }
      const h = p.id % 3 ? 1 : -1, sol = cl(o.sol, 0, 1), vac = cl(o.vac, 0, 1) * (1 - sol); let m1, m2, b = [o.bx, o.by];
      if (duel) { const q = T > 1 && T < 3.6 ? n => 2.3 * Math.max(0, Math.sin(T * 13 + n * 1.7 + p.q * 1.3)) ** 2 : () => 0; m1 = [2.1 + q(0), -1.7]; m2 = [2.1 + q(1.8), 1.7]; }
      else if (juge || sc.combat) { const q = juge && T > 3.4 || p.r === 'mele' ? 1 : 0; m1 = [1.2 + 1.7 * q, -2.5]; m2 = [1.2 + 1.7 * q, 2.5]; }
      else {
        m1 = [mi(1.9, 2.5, f), mi(-2.35 * h, -3.3 * h, f)]; m2 = [mi(mi(1.9, b[0], .5), 2.5, f), mi(mi(-2.35 * h, b[1], .5), 3.3 * h, f)]; b = [mi(b[0], m2[0] + 1.9, f), mi(b[1], m2[1] + .9 * h, f)];
        m1[1] -= h * 1.5 * vac; m2[1] += h * 1.3 * vac; m1 = [mi(m1[0], 3.3, sol), mi(m1[1], -3.6 * h, sol)]; m2 = [mi(m2[0], 3.6, sol), mi(m2[1], 3.3 * h, sol)];
        const d = [mi(m1[0], m2[0], f), mi(m1[1], m2[1], f)], n = Math.hypot(b[0] - d[0], b[1] - d[1]) || 1, ux = (b[0] - d[0]) / n, uy = (b[1] - d[1]) / n; trait(g, [[d[0] - ux * .8, d[1] - uy * .8], b], .48, '#3a2a1c'); trait(g, [b, [b[0] - uy * 1.5 * h + ux * .3, b[1] + ux * 1.5 * h + uy * .3]], .78, '#14171c');
      }
      const S = juge ? { ...RAYE } : s; g.save(); g.rotate(ph * am * .09 * (1 - sol) + Math.sin(T * 10 + o.f) * .16 * vac); g.translate(.5 * sol, o.pen * .5); manche(g, [-.1, -2.2], h > 0 ? m1 : m2, S); manche(g, [-.1, 2.2], h > 0 ? m2 : m1, S);
      if (duel) for (const m of [m1, m2]) rond(g, m[0], m[1], 1.05, '#e8c39e', '#8a5f3c', .2);
      torse(g, S); if (juge) { g.save(); dos(g, .95); g.clip(); g.fillStyle = '#15181d'; for (let n = -3; n < 4; n += 1.5) g.fillRect(-4.2, n - .37, 7, .74); g.restore(); }
      g.translate(0, o.pen * .35); tete(g, 1.75 + 1.1 * sol, juge ? '#15181d' : s.casque); g.restore();
    }
    g.restore();
  }
  const RAYE = { b: '#ffffff', x: '#15181d', y: '#15181d', manches: [[.2, .35, '#15181d'], [.5, .65, '#15181d'], [.8, .95, '#15181d']], torse: '-', col: '-', bord: '#15181d', gants: '#e8c39e', casque: '#15181d' };
  // Les numéros, droits et par-dessus tout le monde. Deux chiffres tiennent dans le dos, peu importe où il regarde
  function numero(g, p, i) {
    if (p.r === 'juge') return; const { D, s } = i, a = p.o.ga + (D < 0 ? Math.PI : 0), x = p.o.gx * D - Math.cos(a) * 1.8, y = p.o.gy * D - Math.sin(a) * 1.8 + .2, deux = String(i.num).length > 1;
    g.font = `700 ${deux ? 4.3 : 5}px "IBM Plex Sans Condensed","Arial Narrow",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = s.b; g.lineWidth = .7; g.strokeText(i.num, x, y); g.fillStyle = s.num; g.fillText(i.num, x, y);
  }
  return { style, suivre, dessiner, numero, loin, croise, MOTIFS };
})();
if (typeof module !== 'undefined') module.exports = Bonshommes;
