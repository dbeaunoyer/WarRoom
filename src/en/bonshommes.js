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
    return { col: m[0], manches: MANCHES[m[1]].map(([d, f, k]) => [d, f, p(k)]), torse: m[2], b, x, y, culotte: m[3] === 'x' && !couleur ? a : p(m[3]), gants: m[4] === 'x' && !couleur ? a : p(m[4]), casque: couleur ? teinte(a, -.3) : a, bord: couleur ? teinte(a, -.5) : a, num: couleur ? '#ffffff' : lum(a) > .45 ? teinte(a, -.3) : a, bande: a };
  }

  /* Le mouvement du corps, à chaque pas de simulation : tout passe par des ressorts, rien ne saute */
  const ressort = (o, k, but, w, dt) => { const v = `${k}V`; o[v] = (o[v] || 0) + (w * w * (but - o[k]) - 2 * w * (o[v] || 0)) * dt; o[k] += o[v] * dt; };
  /* Les gestes du tir, en pieds devant le joueur, du côté de son bâton :
     [moment, palette x, y, rondelle x, y, torsion des épaules, transfert du poids, bâton qui plie]. Le moment 0 est celui du tir. */
  const GESTES = {
    frappe: [[-.72, 5, 2.2, 4.8, 2.4, 0, 0, 0], [-.4, -3.4, 5.6, 4.8, 2.6, .55, -.7, 0], [-.24, -4.2, 5.7, 4.8, 2.6, .6, -.7, 0], [-.07, 1.6, 4.4, 4.8, 2.6, .1, .4, .5], [0, 5.2, 2.6, 5, 2.6, -.2, .8, 1], [.14, 7.2, -2.2, 5, 2, -.5, .9, .1], [.32, 3.6, -5.4, 5, 2, -.6, .6, 0], [.62, 6, 1.3, 5, 1.5, 0, 0, 0]],
    reception: [[-.5, 5, 2.2, 5, 2.4, 0, 0, 0], [-.27, -2.6, 5.5, 5, 2.6, .5, -.5, 0], [-.18, -2.9, 5.5, 5, 2.6, .5, -.5, 0], [-.06, 1.8, 4.2, 5, 2.6, .1, .3, .5], [0, 5.3, 2.6, 5.1, 2.6, -.2, .7, 1], [.13, 7.2, -1.8, 5, 2, -.45, .8, .1], [.3, 4.2, -4.8, 5, 2, -.5, .5, 0], [.58, 6, 1.3, 5, 1.5, 0, 0, 0]],
    poignet: [[-.52, 5, 1.6, 5, 1.6, 0, 0, 0], [-.3, .9, 5, 1.2, 5.1, .4, -.6, .1], [-.2, 1.1, 5, 1.5, 5.1, .4, -.4, .5], [0, 6.4, 2.2, 6.4, 2.3, -.2, .8, 1], [.12, 7.8, -.8, 6, 2, -.4, 1, .1], [.36, 7.4, -1.8, 6, 2, -.4, .8, 0], [.62, 6, 1.3, 5, 1.5, 0, 0, 0]],
    feinte: [[-1, 5.2, 0, 5.2, 0, 0, 0, 0], [-.76, 5.2, 3.7, 5.2, 3.7, .2, 0, 0], [-.48, 5.4, -3.6, 5.4, -3.6, -.3, 0, 0], [-.2, 3.2, 3.9, 3.4, 4, .35, -.3, .2], [0, 6.3, 2.4, 6.3, 2.5, -.15, .6, .8], [.12, 7.7, -.4, 6, 2, -.3, .8, .1], [.34, 7.3, -1.4, 6, 2, -.3, .6, 0], [.58, 6, 1.3, 5, 1.5, 0, 0, 0]],
    tape: [[-.3, 5.6, 2, 5.6, 2.1, 0, 0, 0], [-.11, 3.1, 3.5, 5.6, 2.2, .2, -.2, .1], [0, 5.7, 2.2, 5.7, 2.2, -.1, .5, .5], [.12, 7.4, .2, 5, 2, -.25, .6, 0], [.4, 6, 1.3, 5, 1.5, 0, 0, 0]],
  };
  const cote = p => p.id % 3 ? 1 : -1;
  function geste(sc, p, T) {
    const q = sc.tirs?.find(q => q.i === p.id && T > q.t + GESTES[q.genre][0][0] && T < q.t + GESTES[q.genre].at(-1)[0]); if (!q) return null;
    const l = GESTES[q.genre], u = T - q.t, n = l.findIndex(k => k[0] >= u), a = l[n - 1], b = l[n], v = (u - a[0]) / (b[0] - a[0]), h = cote(p), w = b[0] === 0 ? v * v * (1.6 - .6 * v) : v * v * (3 - 2 * v), m = k => mi(a[k], b[k], w);
    return { u, genre: q.genre, bx: m(1), by: m(2) * h, rx: m(3), ry: m(4) * h, tor: m(5) * h, av: m(6), flex: m(7) };
  }
  const monde = (o, x, y) => ({ x: o.x + (Math.cos(o.a) * x - Math.sin(o.a) * y) * ECH * o.gab, y: o.y + (Math.sin(o.a) * x + Math.cos(o.a) * y) * ECH * o.gab });
  const loin = (p, a, b) => { const x = b.x - a.x, y = b.y - a.y, u = cl(((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y || 1), 0, 1); return Math.hypot(p.x - a.x - x * u, p.y - a.y - y * u); };
  const croise = (a, b, c, d) => { const k = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x); return k(a, b, c) * k(a, b, d) < 0 && k(c, d, a) * k(c, d, b) < 0; };
  function suivre(z, p, dt, tous = []) {
    const { sc, puck, T } = z, vit = Math.hypot(p.vx, p.vy);
    const o = p.o ||= { x: p.x, y: p.y, a: p.a, ta: p.a, f: p.id === undefined ? 0 : (String(p.id).charCodeAt(0) * 7 + String(p.id).length * 3) % 6, am: 0, pen: 0, bx: 6, by: p.id % 3 ? 1.3 : -1.3, fete: 0, pap: 0, v: vit, sol: 0, vac: 0, bras: 0, tor: 0, av: 0, flex: 0, mit: 0, blo: 0, couv: 0, jam: 0, rvh: 0, emp: 0, har: 0, lat: 0, gab: p.ph?.taille || 1, tr: [] };
    // La place affichée suit la vraie place sans retard, mais sans les petites secousses des contacts
    const w = 15; o.x += p.vx * dt + (p.x - o.x) * Math.min(1, dt * w); o.y += p.vy * dt + (p.y - o.y) * Math.min(1, dt * w);
    o.ta += Math.atan2(Math.sin(p.a - o.ta), Math.cos(p.a - o.ta)); ressort(o, 'a', o.ta, 13, dt);
    // Il pousse pour accélérer et glisse quand il a sa vitesse ou qu'il tourne
    const acc = (vit - o.v) / dt; o.v = vit; const pousse = vit < 2.5 ? 0 : cl(.42 + acc / 45 + (vit > 24 ? .2 : 0), .22, 1) * Math.min(1, vit / 9);
    ressort(o, 'am', pousse, 7, dt); o.f += dt * (3.2 + 4.6 * Math.min(1, vit / 26)) * Math.min(1, vit / 5);
    ressort(o, 'pen', cl((o.aV || 0) * vit / 90, -1, 1), 9, dt); o.recul = p.vx * Math.cos(p.a) + p.vy * Math.sin(p.a) < -3; o.rec = mi(o.rec ?? 0, o.recul ? 1 : 0, Math.min(1, dt * 8));
    ressort(o, 'fete', z.but && p.q === (z.butK ?? 0) && p.r !== 'g' && T - z.but.t > .3 ? 1 : 0, 10, dt);
    // Quelqu'un le suit de près : sa jambe pousse plus court, pour ne pas lui toucher
    let pres = 0; for (const q of tous || []) { if (q === p) continue; const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1; if (d < 15 && -(dx * Math.cos(p.a) + dy * Math.sin(p.a)) / d > .55) pres = Math.max(pres, cl((15 - d) / 4, 0, 1)); } ressort(o, 'pres', pres, 9, dt);
    // L'équilibre se voit : il ouvre les bras quand il vacille, il s'étend sur la glace quand il tombe
    ressort(o, 'vac', p.chute ? 0 : cl((.8 - (p.eq ?? 1)) * 1.7, 0, 1), 9, dt); ressort(o, 'sol', p.chute && p.chute.t < p.chute.sol ? 1 : 0, p.chute && p.chute.t < p.chute.sol ? 12 : 6, dt);
    /* Le gardien. Debout, il se déplace à petits pas ou pousse en T ; sur une passe qui traverse, il tombe et glisse en papillon.
       Rondelle dans le coin ou derrière le filet : une jambière à plat contre le poteau, l'autre genou levé. Puis l'arrêt, un rien avant que la rondelle arrive. */
    if (p.r === 'g') {
      const a = sc.arrets && p.id === sc.gB ? sc.arrets.find(a => T < a.fin) : null, u = a ? T - a.t : -9, on = u > (a?.rate ? -.09 : a?.genre === 'harpon' ? -.24 : -.17), sel = g => on && a.genre === g ? 1 : 0, tend = a?.rate ? .8 : 1, serre = u > .45 && !a?.rate ? .45 : 1, pret = z.but && p.id === sc.gB ? 1 : 0, glisse = a?.glisse && u > -.36 && !on ? .85 : 0;
      const X = p.q ? 89 : -89, coin = !sc.combat && !sc.mise && !z.but && !on && !z.arret && Math.abs(puck.x - X) < 9 - (Math.abs(puck.y) < 12 ? 5 : 0) && Math.abs(puck.y) > 4 ? 1 : 0; ressort(o, 'rvh', coin * Math.sign(puck.y * (p.q ? -1 : 1)), 12, dt);
      ressort(o, 'pap', sel('papillon') || sel('couvre') || pret ? 1 : sel('jambiere') ? .9 : sel('mitaine') || sel('bloqueur') ? .4 : sel('harpon') ? .5 : glisse, glisse ? 15 : 24, dt); ressort(o, 'mit', sel('mitaine') * tend * serre, 26, dt); ressort(o, 'blo', sel('bloqueur') * tend * (serre < 1 ? .7 : 1), 26, dt); ressort(o, 'couv', sel('couvre') && u > .02 ? 1 : 0, 16, dt);
      ressort(o, 'jam', sel('jambiere') * (a?.cote || 1), 24, dt); ressort(o, 'emp', sel('empile') * (a?.cote || 1), 20, dt); ressort(o, 'har', sel('harpon') && u < .3 ? 1 : 0, 28, dt); ressort(o, 'lat', cl((p.vy * Math.cos(o.a) - p.vx * Math.sin(o.a)) / 14, -1, 1), 10, dt); return; }
    if (p.r === 'juge') { ressort(o, 'bras', (z.stop != null || z.siffle?.pens) && p.id === 'j2' ? 1 : 0, 11, dt); return; }
    // Le bâton : sur la rondelle quand elle est proche, derrière avant le tir, devant après
    const h = cote(p), G = z.but && T - z.but.t > .34 ? null : geste(sc, p, T + .03), ca = Math.cos(o.a), sa = Math.sin(o.a), dx = puck.x - o.x, dy = puck.y - o.y, px = dx * ca + dy * sa, py = dy * ca - dx * sa; let bx = 6, by = 1.3 * h, k = 15;
    if (p.chute) { bx = 4.5; by = 3.6 * h; } else if (!sc.combat && !z.but && !z.arret && Math.hypot(dx, dy) < 9 && px > .5) { bx = cl(px, 3.6, 7.4); by = cl(py, -4.2, 4.2); k = z.porteur === p.id ? 40 : 20; }
    // Le tir : il s'élance, frappe la rondelle avec sa palette, puis accompagne le geste
    const E = ECH * o.gab; if (G) { bx = G.bx / E; by = G.by / E; k = 62; if (G.u > -.1 && G.u < .04 && px > 0 && Math.hypot(px, py) < 9) { const w = 1 - Math.abs(G.u + .01) / .1; bx = mi(bx, px / E, cl(w, 0, 1)); by = mi(by, py / E, cl(w, 0, 1)); } }
    ressort(o, 'tor', G?.tor || 0, 26, dt); ressort(o, 'av', G?.av || 0, 20, dt); ressort(o, 'flex', G?.flex || 0, 40, dt);
    // Jamais dans un autre joueur, un autre bâton ou la rondelle : il cherche l'angle libre le plus proche, sinon il le ramène contre lui
    if (!sc.combat && !z.but && !(z.porteur === p.id && !z.arret && Math.hypot(dx, dy) < 7.5) && !(G && G.u > -.12 && G.u < .12)) {
      const A = Math.atan2(by, bx), L = Math.hypot(bx, by), pres = tous.filter(q => q !== p && Math.hypot(q.x - p.x, q.y - p.y) < 17), lib = (an, l) => { const a = monde(o, 1.4, 0), b = monde(o, Math.cos(an) * (l + 1), Math.sin(an) * (l + 1)); return pres.every(q => loin(q.o || q, a, b) > 4.9 && !(q.o?.bout && croise(a, b, q.o.main, q.o.bout))) && (z.porteur === p.id || loin(puck, a, b) > 1.7) && !(z.voie && croise(a, b, z.voie.a, z.voie.b)); };
      let ok = null; for (const l of [L, 4.4]) { for (const e of [0, .3, -.3, .6, -.6, .95, -.95, 1.3, -1.3]) if (lib(A + (o.ec ?? 0) + e, l) && Math.abs(A + (o.ec ?? 0) + e) < (G ? 2.9 : 1.75)) { ok = [(o.ec ?? 0) + e, l]; break; } if (ok) break; }
      if (!ok) { bx = 2.9; by = .9 * h; } else { o.ec = ok[0] * (1 - dt * 2); bx = Math.cos(A + ok[0]) * ok[1]; by = Math.sin(A + ok[0]) * ok[1]; } k = G ? 50 : 26;
    }
    o.main = monde(o, 1.5, 0); o.bout = monde(o, o.bx, o.by);
    ressort(o, 'bx', bx, k, dt); ressort(o, 'by', by, k, dt); o.tr.push({ ...o.bout, v: Math.hypot(o.bxV, o.byV) * E }); if (o.tr.length > 11) o.tr.shift();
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
  // Où sont la mitaine et le bloqueur, dans le repère du gardien, et où la rondelle le touche
  const mains = o => { const k = o.pap, m = o.mit || 0, b = o.blo || 0, c = o.couv || 0; return { mt: [mi(mi(1.8, 2.7, m), 3.7, c), mi(mi(3.7 + .4 * k, 6.1, m), 1.1, c)], mb: [mi(mi(1.9, 2.9, b), 3.9, o.har || 0), mi(mi(-3.5, -5.9, b), -2.2, o.har || 0)] }; };
  function contact(p, a) { const o = p.o; if (!o || !a) return null; const h = mains(o), q = a.genre === 'mitaine' ? [h.mt[0] + .35, h.mt[1] + .1] : a.genre === 'bloqueur' ? [3.9, -5.7] : a.genre === 'couvre' ? [4.6, .8] : a.genre === 'jambiere' ? [3.7, 5 * a.cote] : a.genre === 'empile' ? [4.5, 4.4 * a.cote] : a.genre === 'harpon' ? [8.6, -.4] : [4, 2.3 * a.cote]; return monde(o, q[0], q[1]); }
  function dessiner(g, z, p, i) {
    const o = p.o, { D, s } = i, sc = z.sc, T = z.T, x = o.gx * D, y = o.gy * D, a = o.ga + (D < 0 ? Math.PI : 0), ph = Math.sin(o.f), am = o.am, f = cl(o.fete, 0, 1.1), saut = f * .07 * Math.abs(Math.sin(T * 7.5 + (o.f % 2))), E = ECH * o.gab * (1 + saut), juge = p.r === 'juge', duel = p.r === 'duel', gd = p.r === 'g';
    g.save(); g.lineJoin = 'round'; g.translate(x + .5, y + 1 + saut * 12); g.rotate(a); g.beginPath(); g.ellipse(-1.2, 0, 2.9 * ECH * o.gab, 3.2 * ECH * o.gab, 0, 0, 7); g.fillStyle = '#00203028'; g.fill(); g.restore();
    // La palette laisse une traînée quand elle fend l'air
    if (!gd && !sc.combat) for (let n = 1; n < o.tr.length; n++) { const q = o.tr[n], b = o.tr[n - 1]; if (q.v < 34) continue; g.strokeStyle = `rgba(20,23,28,${.3 * n / o.tr.length})`; g.lineWidth = 1.5 * n / o.tr.length; g.lineCap = 'butt'; g.beginPath(); g.moveTo(b.x * D, b.y * D); g.lineTo(q.x * D, q.y * D); g.stroke(); }
    g.save(); g.lineJoin = 'round'; g.translate(x, y); g.rotate(a); g.scale(E, E);
    if (gd) {
      const k = o.pap;
      // Le bâton, pâle, passe devant les jambières ; la palette bouche le trou entre elles
      const { mt, mb } = mains(o), m = o.mit || 0, b = o.blo || 0, e = o.jam || 0, pen = .75 * (m - b) + .5 * e, lat = (o.lat || 0) * (1 - k), rv = o.rvh || 0, E1 = Math.abs(o.emp || 0), cE = Math.sign(o.emp || 1), jamb = q => { const x = Math.max(0, q * e), r = Math.max(0, -q * e), R1 = Math.max(0, q * rv), R2 = Math.max(0, -q * rv), po = Math.max(0, -q * lat); g.save();
        // À petits pas, la jambière du côté qui pousse s'ouvre ; au poteau, l'une est à plat et l'autre prête à pousser ; empilées, elles barrent le bas l'une devant l'autre
        const px = mi(mi(2.6, 2.2, k) - .5 * r + .2 * R2 - .5 * po, q > 0 ? 1.7 : 3.9, E1), py = mi(q * (mi(1.75, 3.5, k) + 1.9 * x - .7 * r + 1.5 * R1 + .5 * R2 + 1.1 * po), cE * 4.1, E1), an = mi(q * (mi(.16, 1.32 + .2 * x, k) + 1.15 * R1 + .3 * R2 + .55 * po), cE * 1.57, E1); g.translate(px, py); g.rotate(an); g.beginPath(); g.roundRect(-2.3, -1.15, 5, 2.3, .75); g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = s.bord; g.lineWidth = .36; g.stroke(); g.fillStyle = s.bande; g.fillRect(-.9, -1, .75, 2); g.fillRect(.9, -1, .75, 2); g.restore(); };
      jamb(-1); jamb(1);
      const hr = o.har || 0, pl = [mi(6, 5, k) - .9 * b + 3.4 * hr, -1.5 - 2.2 * b - .6 * hr];
      // La glissade laisse de la neige derrière les jambières
      if (k > .5 && Math.abs(o.lat || 0) > .25) for (const q of [-1, 0, 1]) trait(g, [[2.4 + q, -Math.sign(o.lat) * 6.4], [2.4 + q, -Math.sign(o.lat) * (6.9 + 3 * Math.abs(o.lat))]], .35, '#8fa8b8');
      for (const [w, c] of [[.95, s.bord], [.5, '#f0e2c4']]) trait(g, [mb, pl], w, c); trait(g, [pl, [pl[0] + .3, pl[1] + 3.2]], 1.25, s.bord); trait(g, [pl, [pl[0] + .3, pl[1] + 3.2]], .75, '#f0e2c4');
      // Le corps suit le bras qui s'étire
      manche(g, [-.2 - .4 * E1, pen - 2.5 * (1 - .4 * E1) - 1.6 * cE * E1], mb, s); manche(g, [-.2 - .4 * E1, pen + 2.5 * (1 - .4 * E1) - 1.6 * cE * E1], mt, s); o.cx = .6 * hr - .6 * E1; o.cy = pen - 1.6 * cE * E1; o.ct = .12 * (m - b) - 1.1 * cE * E1; g.save(); g.translate(o.cx, o.cy); g.rotate(o.ct); torse(g, s, 1.1); g.restore();
      g.save(); g.translate(mb[0], mb[1]); g.rotate(-.35 * b); g.scale(1 + .25 * b, 1 + .25 * b); g.beginPath(); g.roundRect(-.85, -1.05, 1.7, 2.1, .35); g.fillStyle = s.bande; g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = .3; g.stroke(); g.restore();
      g.save(); g.translate(mt[0], mt[1]); g.scale(1 + .28 * m, 1 + .28 * m); g.beginPath(); g.ellipse(0, 0, 1.5, 1.25, .5, 0, 7); g.fillStyle = s.bande; g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = .3; g.stroke(); g.beginPath(); g.arc(.25, .1, .62, 0, 7); g.fillStyle = '#00000045'; g.fill(); g.restore();
      g.translate(.9 * hr - 1 * E1, pen * 1.15 - 3.1 * cE * E1);
      tete(g, 1.7, s.casque);
    } else {
      const sl = cl(o.sol, 0, 1);
      // Les jambes : chaque poussée part sous le corps, s'ouvre vers l'arrière, puis revient
      // Au banc, il est assis : on voit ses genoux devant lui
      if (o.banc) for (const k of [-1, 1]) { trait(g, [[-1, k * 1.2], [mi(2.5, .6, f), k * 1.35]], 1.95, s.bord); trait(g, [[-1, k * 1.2], [mi(2.5, .6, f), k * 1.35]], 1.5, s.culotte); }
      else for (const k of [-1, 1]) {
        const e = (.5 + .5 * Math.sin(o.f + (k > 0 ? 0 : Math.PI))) ** 1.6 * am * (1 - .7 * f) * (1 - sl) * (1 - Math.min(1, Math.abs(o.av))) + Math.max(0, o.av) * (k === cote(p) ? .95 : 0) * (1 - f), fx = mi(mi(-4.1 - 2.6 * e * mi(1, .25, o.pres || 0), -3 + 2.6 * e, o.rec), -7.2 + k * .5, sl), fy = k * mi(1.5 + 2.5 * e, 1.7, sl), hx = -2.7, hy = k * 1.1;
        trait(g, [[hx, hy], [mi(hx, fx, .6), mi(hy, fy, .6)]], 1.85, juge ? '#15181d' : s.culotte); trait(g, [[mi(hx, fx, .58), mi(hy, fy, .58)], [fx, fy]], 1.35, juge ? '#15181d' : s.b); if (!juge) trait(g, [[mi(hx, fx, .72), mi(hy, fy, .72)], [mi(hx, fx, .86), mi(hy, fy, .86)]], 1.35, s.x, 'butt');
        g.save(); g.translate(fx, fy); g.rotate(k * e * .7 * (1 - 2 * o.rec)); trait(g, [[-1.25, 0], [1.45, 0]], .3, '#8fa2ae'); trait(g, [[-.6, 0], [.7, 0]], .86, '#11151b'); g.restore();
      }
      const h = cote(p), sol = cl(o.sol, 0, 1), vac = cl(o.vac, 0, 1) * (1 - sol); let m1, m2, b = [o.bx, o.by];
      if (duel) { const q = T > 1 && T < 3.6 ? n => 2.3 * Math.max(0, Math.sin(T * 13 + n * 1.7 + p.q * 1.3)) ** 2 : () => 0; m1 = [2.1 + q(0), -1.7]; m2 = [2.1 + q(1.8), 1.7]; }
      else if (juge || sc.combat) { const q = juge && sc.combat && T > 3.4 || p.r === 'mele' ? 1 : 0; const br = juge ? 1.9 : 1.2; m1 = [br + 1.1 * q, -2.6]; m2 = [br + 1.1 * q, 2.6]; if (juge && o.bras > .01) m1 = [mi(m1[0], 5.2, o.bras), mi(m1[1], -2, o.bras)]; }
      else {
        m1 = [mi(1.9, 2.5, f), mi(-2.35 * h, -3.3 * h, f)]; m2 = [mi(mi(1.9, b[0], .5), 2.5, f), mi(mi(-2.35 * h, b[1], .5), 3.3 * h, f)]; b = [mi(b[0], m2[0] + 1.9, f), mi(b[1], m2[1] + .9 * h, f)];
        const ar = cl((Math.abs(Math.atan2(b[1], b[0])) - 1.15) / .7, 0, 1) * (b[1] * h > 0 ? 1 : 0) * (1 - f); m1 = [mi(m1[0], 1.7, ar), mi(m1[1], 1.5 * h, ar)]; m2 = [mi(m2[0], mi(1.7, b[0], .42), ar), mi(m2[1], mi(1.5 * h, b[1], .42), ar)];
        m1[1] -= h * 1.5 * vac; m2[1] += h * 1.3 * vac; m1 = [mi(m1[0], 3.3, sol), mi(m1[1], -3.6 * h, sol)]; m2 = [mi(m2[0], 3.6, sol), mi(m2[1], 3.3 * h, sol)];
        const d = [mi(m1[0], m2[0], f), mi(m1[1], m2[1], f)], n = Math.hypot(b[0] - d[0], b[1] - d[1]) || 1, ux = (b[0] - d[0]) / n, uy = (b[1] - d[1]) / n; const fl = o.flex * 1.1 * h; g.strokeStyle = '#3a2a1c'; g.lineWidth = .48; g.lineCap = 'round'; g.beginPath(); g.moveTo(d[0] - ux * .8, d[1] - uy * .8); g.quadraticCurveTo((d[0] + b[0]) / 2 + uy * fl, (d[1] + b[1]) / 2 - ux * fl, b[0], b[1]); g.stroke(); trait(g, [b, [b[0] - uy * 1.5 * h + ux * .3, b[1] + ux * 1.5 * h + uy * .3]], .78, '#14171c');
      }
      const S = juge ? RAYE : s; g.save(); g.rotate(ph * am * .09 * (1 - sol) + Math.sin(T * 10 + o.f) * .16 * vac); g.translate(.5 * sol + .7 * o.av, o.pen * .5); const ct = Math.cos(o.tor), st = Math.sin(o.tor), tr = m => [(m[0] - .7 * o.av) * ct + m[1] * st, m[1] * ct - (m[0] - .7 * o.av) * st]; g.rotate(o.tor); m1 = tr(m1); m2 = tr(m2); manche(g, [-.1, -2.2], h > 0 ? m1 : m2, S); manche(g, [-.1, 2.2], h > 0 ? m2 : m1, S);
      if (duel) for (const m of [m1, m2]) rond(g, m[0], m[1], 1.05, '#e8c39e', '#8a5f3c', .2);
      torse(g, S); if (juge) { g.save(); dos(g, .95); g.clip(); g.fillStyle = '#15181d'; for (let n = -3; n < 4; n += 1.5) g.fillRect(-4.2, n - .37, 7, .74); g.restore(); if (p.id === 'j2') for (const k of [-1, 1]) { trait(g, [[.35, k * 1.95], [.75, k * 3.3]], 1.75, '#15181d', 'butt'); trait(g, [[.38, k * 2.05], [.72, k * 3.2]], 1.3, '#ff6a13', 'butt'); } } // L'arbitre en chef porte un brassard orange
      g.translate(0, o.pen * .35); tete(g, 1.75 + 1.1 * sol, juge ? '#15181d' : s.casque); g.restore();
    }
    g.restore();
  }
  const RAYE = { b: '#ffffff', x: '#15181d', y: '#15181d', manches: [[.2, .35, '#15181d'], [.5, .65, '#15181d'], [.8, .95, '#15181d']], torse: '-', col: '-', bord: '#15181d', gants: '#e8c39e', casque: '#15181d' };
  // Les numéros, droits et par-dessus tout le monde. Deux chiffres tiennent dans le dos, peu importe où il regarde
  /* Le numéro épouse un dos rond : il bombe vers l'extérieur, plus grand au milieu, et ses bords fuient. Dessiné une fois par numéro et par chandail, puis gardé. */
  const CHIFFRES = new Map(), RES = 16, LB = 128, HB = 128;
  function bombe(num, s) {
    const cle = `${num}|${s.num}|${s.b}`; let c = CHIFFRES.get(cle); if (c) return c; if (CHIFFRES.size > 300) CHIFFRES.clear();
    const toile = () => { const t = document.createElement('canvas'); t.width = LB; t.height = HB; return t; }, plat = toile(), a = toile(), fin = toile(), q = plat.getContext('2d'), deux = num.length > 1, M = 1;
    q.font = `700 ${(deux ? 4.3 : 5) * RES}px "IBM Plex Sans Condensed","Arial Narrow",sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round'; q.strokeStyle = s.b; q.lineWidth = .7 * RES; q.strokeText(num, LB / 2, HB / 2 + 3); q.fillStyle = s.num; q.fillText(num, LB / 2, HB / 2 + 3);
    const l = (deux ? 2.45 : 1.7) * RES, h = 2.2 * RES, ga = a.getContext('2d'), gf = fin.getContext('2d'), src = x => Math.asin(cl(x / l, -1, 1) * Math.sin(M)) / M * l;
    for (let x = -l; x < l; x++) { const u = x / l, k = 1.13 - (deux ? .33 : .2) * u * u, d = src(x); ga.drawImage(plat, LB / 2 + d, 0, Math.max(.2, src(x + 1) - d), HB, LB / 2 + x, HB / 2 * (1 - k), 1.35, HB * k); }
    for (let y = -HB / 2; y < HB / 2; y++) { const v = cl(y / h, -1.2, 1.2), k = 1.04 - .13 * v * v; gf.drawImage(a, 0, HB / 2 + y, LB, 1, LB / 2 * (1 - k), HB / 2 + y, LB * k, 1.35); }
    if (document.fonts?.check?.(q.font) !== false) CHIFFRES.set(cle, fin); return fin; // Pas gardé tant que la police n’est pas chargée
  }
  function numero(g, p, i) {
    if (p.r === 'juge' || i.num === '') return; const { D, s } = i, a = p.o.ga + (D < 0 ? Math.PI : 0), G = p.o.gab, t = p.o.ct || 0, u = (p.r === 'g' ? 0 : .7 * p.o.av) - 1.8, X = u * Math.cos(t) + (p.o.cx || 0) * ECH, Y = u * Math.sin(t) + (p.o.cy || 0) * ECH, x = p.o.gx * D + (Math.cos(a) * X - Math.sin(a) * Y) * G, y = p.o.gy * D + (Math.sin(a) * X + Math.cos(a) * Y) * G;
    g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2 + (p.o.tor || 0) + t); g.scale(1.02 * G / RES, .92 * G / RES); // Cousu au chandail : toujours en travers du dos, le haut vers la tête
    g.drawImage(bombe(String(i.num), s), -LB / 2, -HB / 2); g.restore();
  }
  return { style, geste, suivre, contact, dessiner, numero, loin, croise, MOTIFS };
})();
if (typeof module !== 'undefined') module.exports = Bonshommes;
