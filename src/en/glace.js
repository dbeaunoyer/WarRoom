/* Fabriqué par outils/anglais.js à partir de src/glace.js : ne pas modifier ici. */
/* L'usure de la glace dans les actions animées : neuve et luisante au début de la période, coupée par les patins et enneigée à la fin.
   creer({ t, per, dehors }) : t en secondes depuis le début de la période. Les mêmes marques restent toute la période, et d'autres s'ajoutent.
   decor(g) les trace une fois sur la patinoire ; suivre(g, z, D) ajoute celles des joueurs pendant l'action. Rien ici ne touche au match. */
const Glace = (() => {
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), PERIODE = 1200, usure = t => cl((t || 0) / PERIODE, 0, 1);
  const suite = n => { let r = (n * 7919 + 13) % 2147483646 + 1; for (let i = 0; i < 5; i++) r = r * 16807 % 2147483647; return () => (r = r * 16807 % 2147483647) / 2147483647; };
  const dedans = (x, y, m = 2) => { const X = 101 - m, Y = 43.5 - m, R = 27 - m, dx = Math.abs(x) - (X - R), dy = Math.abs(y) - (Y - R); return Math.abs(x) < X && Math.abs(y) < Y && (dx < 0 || dy < 0 || Math.hypot(dx, dy) < R); };

  // Là où ça patine le plus : les cercles, l'enclave, devant les filets, le long des bandes et devant les bancs
  function lieu(R) {
    const k = R(), s = R() < .5 ? -1 : 1, v = R() < .5 ? -1 : 1, a = R() * 6.283, d = Math.sqrt(R());
    if (k < .34) return [(R() - .5) * 200, (R() - .5) * 86, R() * 6.283];
    if (k < .5) return [s * 69 + Math.cos(a) * d * 14, v * 22 + Math.sin(a) * d * 14, a + 1.57];
    if (k < .56) return [Math.cos(a) * d * 14, Math.sin(a) * d * 14, a + 1.57];
    if (k < .72) return [s * (58 + R() * 24), (R() - .5) * 34, R() * 6.283];
    if (k < .82) return [s * (81 + R() * 7), (R() - .5) * 13, 1.57 + (R() - .5) * .5];
    if (k < .93) return [(R() - .5) * 168, v * (36 + R() * 5), (R() - .5) * .35];
    return [s * (5 + R() * 40), -(35 + R() * 7), 1.57 + (R() - .5) * 1.2];
  }
  function creer(o = {}) {
    const u = usure(o.t), R = suite((o.per || 1) * 31 + 5), coupes = [], neige = [], N = Math.round(150 + 800 * u), M = Math.round(26 * u);
    while (coupes.length < N) { const [x, y, a] = lieu(R), l = 3 + R() * R() * 13, c = (R() - .5) * 1.5, w = R(); if (!dedans(x, y)) continue; coupes.push({ x, y, a, l, c, w }); }
    const Q = suite((o.per || 1) * 97 + 11); while (neige.length < M) { const [x, y, a] = lieu(Q), t = 1 + Q() * 2.4, n = 7 + Math.floor(Q() * 8), g = Array.from({ length: n }, () => [(Q() + Q() - 1) * t * 1.9, (Q() + Q() - 1) * t * .7, .08 + Q() * Q() * .36]); if (dedans(x, y, 3)) neige.push({ x, y, a, g }); }

    function decor(g) {
      g.save(); g.lineCap = 'round';
      // Neuve : une mince pellicule d'eau qui luit sous les projecteurs
      const neuf = cl(1 - u * 5, 0, 1); if (neuf > 0 && !o.dehors) for (let n = 0; n < 8; n++) { const x = -88 + n * 25, l = n % 2 ? 9 : 5, q = g.createLinearGradient(x - l, 0, x + l, 0); q.addColorStop(0, 'rgba(150,200,230,0)'); q.addColorStop(.45, `rgba(150,200,230,${.2 * neuf})`); q.addColorStop(.55, `rgba(255,255,255,${.8 * neuf})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.save(); g.transform(1, 0, -.55, 1, 0, 0); g.fillStyle = q; g.fillRect(x - l, -46, 2 * l, 92); g.restore(); }
      // Usée : elle perd son lustre
      g.fillStyle = `rgba(150,176,193,${.2 * u})`; g.fillRect(-103, -46, 206, 92);
      for (const c of coupes) { const ex = Math.cos(c.a) * c.l, ey = Math.sin(c.a) * c.l, mx = c.x + ex / 2 - ey * c.c * .3, my = c.y + ey / 2 + ex * c.c * .3, trait = (d, s, w) => { g.strokeStyle = s; g.lineWidth = w; g.beginPath(); g.moveTo(c.x + d, c.y + d); g.quadraticCurveTo(mx + d, my + d, c.x + ex + d, c.y + ey + d); g.stroke(); };
        trait(0, `rgba(96,128,148,${.16 + .2 * c.w * (.4 + .6 * u)})`, .13 + .14 * c.w); trait(.2, `rgba(255,255,255,${.4 + .35 * c.w})`, .13 + .1 * c.w); }
      // La neige : des petits tas soulevés par les arrêts
      for (const n of neige) { const co = Math.cos(n.a), si = Math.sin(n.a); for (const [pas, s, k] of [[.3, 'rgba(112,142,160,.3)', 1.15], [0, 'rgba(255,255,255,.75)', 1]]) { g.fillStyle = s; g.beginPath(); for (const [x, y, r] of n.g) { const X = n.x + x * co - y * si + pas, Y = n.y + x * si + y * co + pas; g.moveTo(X + r * k, Y); g.arc(X, Y, r * k, 0, 6.3); } g.fill(); } }
      g.restore();
    }
    /* Pendant l'action : chaque patin laisse sa coupe, et un arrêt brusque soulève de la neige qui reste là.
       dt = le temps passé depuis la dernière image, D = le sens du dessin. */
    // On note les marques, puis on les trace d'un coup, deux fois par seconde : toucher à l'image de la glace force à la recopier au complet
    const avant = new Map(); let file = [], depuis = 0;
    function suivre(g, z, D, dt) {
      if (!(dt > 0) || z.sc.combat) return; noter(z, D, dt); if ((depuis += dt) < .5 || !file.length) return; depuis = 0;
      g.save(); g.lineCap = 'round'; g.lineWidth = .2; g.strokeStyle = z.sc.direct ? 'rgba(96,128,148,.07)' : 'rgba(96,128,148,.26)';
      g.beginPath(); for (const m of file) if (m.length === 4) { g.moveTo(m[0], m[1]); g.lineTo(m[2], m[3]); } g.stroke();
      for (const m of file) if (m.length === 3) { const [X, Y, h] = m; g.fillStyle = 'rgba(112,142,160,.28)'; g.beginPath(); g.arc(X + .2, Y + .2, .17 + .24 * h, 0, 6.3); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(X, Y, .12 + .24 * h, 0, 6.3); g.fill(); }
      g.restore(); file = [];
    }
    function noter(z, D, dt) {
      for (const p of Object.values(z.P)) {
        if (!p.o) continue; const x = p.o.gx * D, y = p.o.gy * D, v = Math.hypot(p.vx, p.vy), a = avant.get(p.id), q = { x, y, v, n: a?.n || 0, m: a?.m || [x, y] }; avant.set(p.id, q); if (!a || v < 7) continue;
        const dx = x - a.x, dy = y - a.y, d = Math.hypot(dx, dy); if (d < .02 || d > 4) continue; const ux = dx / d, uy = dy / d;
        const ml = Math.hypot(x - a.m[0], y - a.m[1]); if (ml > 1.4) { if (ml < 6) { const X = (x - a.m[0]) / ml * 1.3, Y = (y - a.m[1]) / ml * 1.3; for (const s of [-1, 1]) file.push([a.m[0] - Y * s, a.m[1] + X * s, x - Y * s, y + X * s]); } q.m = [x, y]; }
        const frein = (a.v - v) / dt; if (frein > 60 && v > 14 && z.T - q.n > 2.5) { q.n = z.T; const T = Math.floor(z.T * 60); for (let n = 0; n < 7; n++) { const e = Math.sin(T + n * 12.9) * 43758.5, h = e - Math.floor(e), X = x + ux * (2.5 + h * 3) - uy * (n - 4) * .7, Y = y + uy * (2.5 + h * 3) + ux * (n - 3) * .5; if (dedans(X, Y, 1.5)) file.push([X, Y, h]); } }
      }
    }
    return { usure: u, coupes, neige, decor, suivre };
  }
  return { creer, usure, dedans, PERIODE };
})();
if (typeof module !== 'undefined') module.exports = Glace;
