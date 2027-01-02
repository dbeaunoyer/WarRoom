/* Fabriqué par outils/anglais.js à partir de src/gradins.js : ne pas modifier ici. */
/* Ce qui entoure la patinoire dans les actions animées : les bancs des joueurs et la foule.
   creer(o) place tout une fois ; avancer() règle l'humeur ; dessiner() trace. Repère de la patinoire, en pieds, haut de l'image en négatif.
   Le club local est au banc de droite, du côté où il attaque. Rien ici ne touche au match. */
const Gradins = (() => {
  const Co = typeof module !== 'undefined' ? require('./bonshommes.js') : Bonshommes;
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), mi = (a, b, u) => a + (b - a) * u, HAUT = -63, BAS = 59, COTE = 113, PAS = 3.05, PLACES = 8, B0 = 3.5, B1 = 46.5, ASSIS = -49.2, C0 = 6, C1 = 24; // C0 à C1 : le cachot, en face des bancs, du même côté que le banc du club
  const place = (k, n) => ({ x: (k ? -1 : 1) * (7.4 + n * 5.1), y: ASSIS }), hasard = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  const LINGE = ['#5d6b7c', '#39465a', '#7b6a5c', '#8a949f', '#2c3442', '#6b4f55'], CHEVEUX = ['#3a2a1f', '#6b4a2c', '#1e1a19', '#a98455', '#8b8f96'], PEAU = '#d9ae8a';

  // Des rangées qui suivent la bande, coupées par les escaliers
  function sieges(part) {
    const l = []; let n = 0;
    for (let r = 0; r < 6; r++) {
      const d = 3.1 + r * 3.05, X = 101 + d, Y = 43.5 + d, R = 27 + d, h = 2 * (X - R), v = 2 * (Y - R), q = Math.PI * R / 2, tour = 2 * (h + v) + 4 * q;
      for (let s = PAS / 2 + (r % 2) * PAS / 2; s < tour; s += PAS) {
        let u = s, x, y, a; const droit = (L, f) => { if (x !== undefined) return; if (u < L) f(u); else u -= L; }, coin = (cx, cy, a0) => droit(q, t => { a = a0 + t / R; x = cx + Math.cos(a) * R; y = cy + Math.sin(a) * R; });
        droit(h, t => { x = -X + R + t; y = -Y; a = -Math.PI / 2; }); coin(X - R, -Y + R, -Math.PI / 2); droit(v, t => { x = X; y = -Y + R + t; a = 0; }); coin(X - R, Y - R, 0);
        droit(h, t => { x = X - R - t; y = Y; a = Math.PI / 2; }); coin(-X + R, Y - R, Math.PI / 2); droit(v, t => { x = -X; y = Y - R - t; a = Math.PI; }); coin(-X + R, -Y + R, Math.PI);
        n++; if (x === undefined || y < HAUT - 1 || y > BAS + 1 || Math.abs(x) > COTE + 1) continue;
        if (y < -44 && Math.abs(x) < B1 + 2.6 && y > -57.4 || y > 44 && Math.abs(x) < C1 + 2.4 && y < 56.6) continue; // Les bancs prennent cette place
        if (escalier(x, y)) continue; if (hasard(n * 3.3) > part) continue;
        const c = hasard(n), vis = hasard(n * 1.7) < .07;
        l.push({ x, y, a: a + Math.PI, vis, linge: vis ? 6 : c < .42 ? 7 : c < .62 ? 8 : Math.floor(hasard(n * 2.1) * 6), tete: Math.floor(hasard(n * 5.9) * 5), en: hasard(n * 7.7), ph: hasard(n * 9.1) * 6.3, serviette: hasard(n * 4.3) < .1, up: 0 });
      }
    }
    return l;
  }
  const escalier = (x, y) => Math.abs(y) > 44 && Math.abs(x) < 84 ? Math.abs((Math.abs(x) + 14) % 28 - 14) < 1.5 && Math.abs(x) > 50 || y > 44 && Math.abs(Math.abs(x) - 28) < 1.5 : Math.abs(x) > 100 && Math.abs(Math.abs(y) - 13) < 1.4;

  // Un spectateur, prêt d'avance : assis, debout les bras en l'air, ou les mains sur la tête
  const POSES = 3, TAILLE = 5.2;
  function planche(ech, tissus) {
    const c = document.createElement('canvas'), T = Math.ceil(TAILLE * ech); c.width = T * tissus.length * POSES; c.height = T * CHEVEUX.length; const g = c.getContext('2d');
    tissus.forEach((t, i) => CHEVEUX.forEach((h, j) => { for (let p = 0; p < POSES; p++) {
      g.setTransform(ech, 0, 0, ech, (i * POSES + p + .5) * T, (j + .5) * T); g.lineCap = 'round'; const bras = (m, w) => { for (const k of [-1, 1]) { g.strokeStyle = t; g.lineWidth = w; g.beginPath(); g.moveTo(0, k * .95); g.lineTo(m[0], k * m[1]); g.stroke(); g.fillStyle = PEAU; g.beginPath(); g.arc(m[0], k * m[1], .29, 0, 7); g.fill(); } };
      if (p === 1) bras([1.1, 1.6], .95); g.fillStyle = t; g.strokeStyle = '#0b1018'; g.lineWidth = .22; g.beginPath(); g.ellipse(-.15, 0, 1, 1.45, 0, 0, 7); g.fill(); g.stroke(); if (!p) { g.fillStyle = '#1a2230'; g.beginPath(); g.ellipse(1.05, 0, .55, .85, 0, 0, 7); g.fill(); }
      g.fillStyle = PEAU; g.beginPath(); g.arc(.34, 0, .54, 0, 7); g.fill(); g.fillStyle = h; g.beginPath(); g.arc(.12, 0, .57, 0, 7); g.fill(); if (p === 2) bras([.35, .62], .55);
    } }));
    return { c, T };
  }

  function creer(o) {
    const gens = o.dehors ? [] : sieges(o.part ?? .93), s = { foule: 0, bras: 0, nous: 0, decu: 0 }, [L, V] = o.styles, autre = L.x === '#ffffff' || L.x === L.b ? '#e6ebf0' : L.x, tissus = [...LINGE, V.num === '#ffffff' ? '#e6ebf0' : V.num, L.b, autre]; let pl = null, cle = 0, tt = 0;
    // Huit joueurs par banc ; les deux derniers rentrent au banc au début de l'action
    const bancs = [0, 1].map(k => (o.bancs?.[k] || []).slice(0, PLACES).map((id, n) => { const q = place(k, n); return { id, k, n, r: 'banc', q: k, o: { x: q.x, y: q.y, gx: q.x, gy: q.y, a: Math.PI / 2, ga: Math.PI / 2, f: n * 1.9, am: 0, pen: 0, rec: 0, bx: 2.9, by: 1.1, fete: 0, pap: 0, sol: 0, vac: 0, bras: 0, tor: 0, av: 0, flex: 0, att: 0, gab: .8, tr: [], banc: 1 }, r0: 0 }; }));
    /* Le changement : deux joueurs du trio précédent rentrent au banc pendant que l'action commence.
       Seulement là où il n'y a personne sur leur chemin. */
    function changement(z) {
      if (z.sc.combat) return; const D = z.sc.dir, l = Object.values(z.P).flatMap(p => [0, .5, 1].map(t => ({ x: (p.x + p.vx * t) * D, y: (p.y + p.vy * t) * D })));
      for (const b of bancs) for (const k of [b, [...b].reverse()][b === bancs[0] ? 0 : 1].filter(p => l.every(q => Math.hypot(q.x - p.o.x, q.y + 38) > 13)).filter((p, i, a) => !i || Math.abs(p.n - a[0].n) > 1).slice(0, 2)) { k.r0 = 1; k.t0 = .1 + k.n % 3 * .22; }
    }
    function avancer(z, f, dt, rep) {
      tt += dt; const but = z.but ? z.T - z.but.t : -1, local = f.k === 0, sc = z.sc, chaud = !sc.combat && !sc.mise && z.T > sc.ts - .8, vers = (k, v, w) => { s[k] += (v - s[k]) * Math.min(1, dt * w); };
      const arret = z.arret && !z.but, im = z.impact, boum = im && im.gros && im.k === 0 && z.T - im.t < 1.4; // un gros coup du club local lève la foule
      vers('foule', sc.combat ? .8 : but > 0 ? local ? 1 : .05 : boum ? .6 : chaud ? local ? .5 : arret ? .45 : .18 : sc.mise ? .12 : .06, but > 0 ? 7 : 4);
      vers('bras', but > .12 && local ? 1 : 0, 8); vers('nous', but > .12 && !local ? 1 : 0, 7); vers('decu', but > .12 && !local || arret && local ? 1 : 0, 6);
      for (const b of bancs) for (const p of b) { const q = p.o, joie = z.but && f.k === p.k && but > .12 + p.n * .05 ? 1 : 0; q.fete += (joie - q.fete) * Math.min(1, dt * 9); q.f += dt * .6;
        if (p.r0) { const but0 = place(p.k, p.n), u = cl((z.T - p.t0) / 1.25, 0, 1), e = rep ? 1 : u; q.gx = q.x = but0.x; q.gy = q.y = mi(-33, ASSIS, 1 - (1 - e) ** 1.7); q.ga = q.a = -Math.PI / 2 + Math.PI * cl((e - .78) / .22, 0, 1); q.banc = e > .62 ? 1 : 0; q.am = (1 - e) * .6; q.f += dt * 5 * (1 - e); } }
    }
    function decor(g) {
      if (!o.dehors) { g.fillStyle = '#1b2431'; g.fillRect(-140, -70, 280, 140); for (let r = 5; r >= 0; r--) { const d = 1.55 + (r + 1) * 3.05; g.beginPath(); g.roundRect(-101 - d, -43.5 - d, 202 + 2 * d, 87 + 2 * d, 27 + d); g.fillStyle = r % 2 ? '#202b3a' : '#263344'; g.fill(); g.strokeStyle = '#121924'; g.lineWidth = .35; g.stroke(); }
        g.fillStyle = '#3b495c'; for (const x of [-56, 56, -84, 84]) g.fillRect(x - .9, -66, 1.8, 20); for (const x of [-84, -56, -28, 28, 56, 84]) g.fillRect(x - .9, 46, 1.8, 20); }
      for (const k of [0, 1]) { const x = k ? -B1 : B0; g.fillStyle = '#0d131c'; g.fillRect(x - .8, -57.2, B1 - B0 + 1.6, 13.4); g.fillStyle = '#39434f'; g.fillRect(x, -56.6, B1 - B0, 12.8); g.fillStyle = '#2b333d'; g.fillRect(x, -56.6, B1 - B0, 3.4); g.fillStyle = '#8c6a45'; g.fillRect(x + .8, -52.4, B1 - B0 - 1.6, 2.6); g.fillStyle = '#a98459'; g.fillRect(x + .8, -52.4, B1 - B0 - 1.6, .6); g.fillStyle = o.styles[k].bord; g.fillRect(x, -57.2, B1 - B0, .9); } cabines(g);
    }
    // Le cachot : deux cabines, et la table du marqueur entre les deux
    function cabines(g) { g.fillStyle = '#0d131c'; g.fillRect(-C1 - .8, 43.8, 2 * C1 + 1.6, 12.6); g.fillStyle = '#2b333d'; g.fillRect(-C0, 44, 2 * C0, 11.8); g.fillStyle = '#d5dde5'; g.fillRect(-C0 + .8, 45.2, 2 * C0 - 1.6, 2.2); g.fillStyle = '#15181d'; g.fillRect(-1.3, 45.5, 2.6, 1.4);
      for (const x of [-2.6, 2.6]) { g.fillStyle = '#39465a'; g.beginPath(); g.ellipse(x, 50.2, 1.9, 1.2, 0, 0, 7); g.fill(); g.fillStyle = CHEVEUX[x > 0 ? 1 : 3]; g.beginPath(); g.arc(x, 49.9, .95, 0, 7); g.fill(); }
      for (const k of [0, 1]) { const x = k ? -C1 : C0; g.fillStyle = '#39434f'; g.fillRect(x, 44, C1 - C0, 11.8); g.fillStyle = '#8c6a45'; g.fillRect(x + .8, 50.6, C1 - C0 - 1.6, 2.6); g.fillStyle = '#a98459'; g.fillRect(x + .8, 52.6, C1 - C0 - 1.6, .6); g.fillStyle = o.styles[k].bord; g.fillRect(x, 55.4, C1 - C0, .9); } }
    const punis = [[], []], chaise = (k, n) => ({ x: (k ? -1 : 1) * (11 + n * 4.9), y: 49.6 });
    function cachot(l) { for (const k of [0, 1]) punis[k] = (l[k] || []).slice(0, 3).map((id, n) => { const q = chaise(k, n); return punis[k].find(p => p.id === id && p.n === n) || { id, k, n, r: 'banc', q: k, o: { x: q.x, y: q.y, gx: q.x, gy: q.y, a: -Math.PI / 2, ga: -Math.PI / 2, f: n * 1.7, am: 0, pen: 0, rec: 0, bx: 2.9, by: 1.1, fete: 0, pap: 0, sol: 0, vac: 0, bras: 0, tor: 0, av: 0, flex: 0, att: 0, gab: .85, tr: [], banc: 1 } }; }); }
    cachot(o.punis || []);
    // L'entraîneur, debout derrière ses joueurs : il lève les bras sur un but de son club
    function coach(g, k, f, z) { const j = z.but && f.k === k ? bancs[k][0]?.o.fete || 0 : 0, x = (k ? -1 : 1) * (25 + Math.sin(tt * .5 + k * 2) * 7), y = -54.6; g.save(); g.translate(x, y); g.rotate(Math.PI / 2); g.lineCap = 'round'; for (const q of [-1, 1]) { const m = [mi(1.3, 1.9, j), q * mi(.7, 2.9, j)]; g.strokeStyle = '#0d1016'; g.lineWidth = 1.25; g.beginPath(); g.moveTo(-.1, q * 1.5); g.lineTo(m[0], m[1]); g.stroke(); g.strokeStyle = '#2a3140'; g.lineWidth = .85; g.stroke(); g.fillStyle = PEAU; g.beginPath(); g.arc(m[0], m[1], .5, 0, 7); g.fill(); }
      g.beginPath(); g.ellipse(-.2, 0, 1.35, 2.1, 0, 0, 7); g.fillStyle = '#2a3140'; g.fill(); g.strokeStyle = '#0d1016'; g.lineWidth = .35; g.stroke(); g.fillStyle = o.styles[k].bord; g.fillRect(.5, -.25, .8, .5); g.fillStyle = PEAU; g.beginPath(); g.arc(.45, 0, 1, 0, 7); g.fill(); g.fillStyle = CHEVEUX[k ? 4 : 0]; g.beginPath(); g.arc(.12, 0, 1.02, 0, 7); g.fill(); g.restore(); }
    // Une salle tranquille ou un banc assis ne bouge pas : on garde l'image, et on la recopie
    const calme = () => s.foule < .2 && s.bras < .02 && s.nous < .02 && s.decu <= .5, tous = { x0: -200, x1: 200, y0: -200, y1: 200 }, images = {};
    function image(nom, ech, x, y, w, h, trace) { const e = Math.round(ech * 4) / 4; let m = images[nom]; if (!m || m.e !== e) { m = images[nom] = { e, c: m?.c || document.createElement('canvas') }; m.c.width = Math.ceil(w * e); m.c.height = Math.ceil(h * e); const q = m.c.getContext('2d'); q.setTransform(e, 0, 0, e, -x * e, -y * e); trace(q, e); } return m.c; }
    function salle(g, v, ech, fixe) { if (!gens.length) return; if (calme()) g.drawImage(image('salle', fixe, -113, -64, 226, 124, (q, e) => { foule(q, tous, e); ombre(q); }), -113, -64, 226, 124); else { foule(g, v, ech); ombre(g); } }
    // v = ce que la caméra montre : on ne trace que ça
    function foule(g, v, ech) {
      const M = g.getTransform?.() || { a: 1, e: 0, f: 0 }, e = Math.min(14, Math.ceil(ech * 1.2)); if (!pl || cle !== e) { cle = e; pl = planche(e, tissus); }
      for (const p of gens) { if (p.x < v.x0 - 3 || p.x > v.x1 + 3 || p.y < v.y0 - 3 || p.y > v.y1 + 3) continue;
        const h = p.vis ? Math.max(s.nous, s.foule * (1 - s.bras) * .4) : s.foule < .2 ? 0 : s.foule, up = cl((h - p.en * .75) / .25, 0, 1), fete = p.vis ? s.nous : s.bras, pose = up > .4 && fete > .35 ? 1 : !p.vis && s.decu > .5 && p.en < .34 ? 2 : 0, saut = up * fete * Math.abs(Math.sin(tt * (5.2 + p.en) + p.ph)), t = TAILLE * (1 + .1 * up + .14 * saut), a = p.a + Math.sin(tt * .9 + p.ph * 3) * .1 * up, d = .5 * up + .5 * saut, k = M.a, co = Math.cos(a) * k, si = Math.sin(a) * k;
        g.setTransform(co, si, -si, co, M.e + (p.x + Math.cos(p.a) * d) * k, M.f + (p.y + Math.sin(p.a) * d) * k); g.drawImage(pl.c, (p.linge * POSES + pose) * pl.T, p.tete * pl.T, pl.T, pl.T, -t / 2, -t / 2, t, t);
        if (pose === 1 && p.serviette) { const w = Math.sin(tt * 11 + p.ph) * .9; g.translate(1.1, 1.6); g.rotate(w * .8); g.beginPath(); g.moveTo(-.1, -.1); g.quadraticCurveTo(.6, -.5 + w * .3, 1.5, -.55); g.lineTo(1.7, .55); g.quadraticCurveTo(.7, .6 + w * .3, 0, .35); g.closePath(); g.fillStyle = '#f4f7fa'; g.fill(); g.strokeStyle = '#0b1018'; g.lineWidth = .14; g.stroke(); } }
      g.setTransform(M.a, 0, 0, M.a, M.e, M.f);
    }
    // La pénombre des gradins : la salle s'éclaire un peu quand le club local marque
    function ombre(g) { if (o.dehors) return; g.beginPath(); g.rect(-140, -70, 280, 140); g.roundRect(-102, -44.5, 204, 89, 28); g.rect(-B1 - 1, -57.3, B1 - B0 + 2, 13); g.rect(B0 - 1, -57.3, B1 - B0 + 2, 13); g.rect(-C1 - 1, 43.6, 2 * C1 + 2, 12.9); g.fillStyle = `rgba(8,13,22,${.46 - .3 * s.bras})`; g.fill('evenodd'); }
    function banc(g, z, f, v, fixe) {
      if (v.y1 > 44) for (const k of [0, 1]) for (const p of punis[k]) { const i = { D: 1, s: o.styles[k], num: o.num(p.id) }; Co.dessiner(g, z, p, i); Co.numero(g, p, i); }
      if (v.y0 > -43) return; for (const k of [0, 1]) { const X = k ? -B1 : B0; if (X > v.x1 + 4 || X + B1 - B0 < v.x0 - 4) continue; const l = bancs[k].filter(p => p.o.banc), trace = q => { for (const p of l) Co.dessiner(q, z, p, { D: 1, s: o.styles[k] }); for (const p of l) Co.numero(q, p, { D: 1, s: o.styles[k], num: o.num(p.id) }); };
        if (l.length === bancs[k].length && l.every(p => p.o.fete < .01 && p.o.y < ASSIS + .05 && p.o.am < .01)) g.drawImage(image('banc' + k, fixe, X - 4, -58, B1 - B0 + 8, 18, trace), X - 4, -58, B1 - B0 + 8, 18); else trace(g); coach(g, k, f, z); }
    }
    // Ceux qui rentrent sont encore sur la glace : on les trace par-dessus la bande qu'ils enjambent
    function entrants(g, z) { for (const b of bancs) for (const p of b) if (!p.o.banc) { Co.dessiner(g, z, p, { D: 1, s: o.styles[p.k] }); Co.numero(g, p, { D: 1, s: o.styles[p.k], num: o.num(p.id) }); } }
    // Un joueur saute sur la glace, l'autre prend sa place au banc
    function permuter(k, entre, sort) { const b = bancs[k]; if (b.some(p => p.id === sort)) return; const p = b.find(p => p.id === entre) || b[Math.abs(sort) % (b.length || 1)]; if (p) { p.id = sort; delete images['banc' + k]; } }
    return { avancer, changement, permuter, cachot, decor, salle, banc, entrants, bancs, gens, humeur: s };
  }
  return { creer, HAUT, BAS, COTE, PLACES };
})();
if (typeof module !== 'undefined') module.exports = Gradins;
