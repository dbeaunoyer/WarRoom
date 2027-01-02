/* Fabriqué par outils/anglais.js à partir de src/physique.js : ne pas modifier ici. */
/* La physique des joueurs dans les séquences animées, vue de haut. Unités : pieds, secondes, livres.
   Un corps a une vitesse, une masse, un équilibre et un état. On lui demande d'aller quelque part ; ses patins, sa fatigue et les contacts décident comment il y va.
   Le résultat du jeu vient toujours du match : la physique dit de quelle façon ça se passe, jamais si la rondelle entre. Aucun hasard ici. */
const Physique = (() => {
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), n = x => cl(((x ?? 65) - 65) / 35, -1, 1), PAS = 1 / 120;
  /* h : habiletés sur 99 de la fiche (vit, acc, agi, equ, end, for, ech, con, lat) ; d : défenseur ; g : gardien ; c : condition sur 100 ; per : période */
  function profil({ h = {}, d = false, g = false, c = 100, per = 1, id = 0 } = {}) {
    const frais = cl(1 - (100 - c) / 60 - (per - 1) * .09 * (1 - .6 * n(h.end)), .25, 1), gabarit = ((Number(id) || 0) * 37 % 17 - 8) * 1.2;
    return {
      masse: Math.round(cl((g ? 200 : d ? 207 : 194) + 16 * n(h.for) + gabarit, 168, 236)), vmax: g ? 14 + 3 * n(h.lat) : 32 + 3.5 * n(h.vit), acc: g ? 46 + 9 * n(h.lat) : 27 + 6 * n(h.acc), tenue: g ? 46 + 9 * n(h.lat) : 40 + 9 * n(h.agi), frein: 32 + 6 * n(h.agi),
      get taille() { return cl(1 + (this.masse - 200) / 68 * .17, .92, 1.09); },
      recul: .74 + .07 * n(h.agi), equ: n(h.equ), force: n(h.for), frappe: n(h.ech), mains: n(h.con), end: n(h.end), g, frais,
    };
  }
  const NEUTRE = profil(), de = p => p.ph || NEUTRE;
  const ETATS = ['normal', 'leger', 'fort', 'chute', 'releve'];
  function etat(p) { return p.chute ? p.chute.t < p.chute.sol ? 'chute' : 'releve' : (p.eq ?? 1) > .78 ? 'normal' : p.eq > .45 ? 'leger' : 'fort'; }

  /* Patiner : (wx, wy) est la vitesse voulue, ou null s'il se laisse glisser. La poussée baisse près de la vitesse maximale,
     la tenue des lames limite le virage, et tourner coûte de la vitesse. À basse vitesse, tout est permis. */
  function patiner(p, wx, wy, dt) {
    const f = de(p), fr = f.frais; p.eq ??= 1; if (p.chute) return tomber(p, dt);
    const v = Math.hypot(p.vx, p.vy), sur = .45 + .55 * Math.min(1, p.eq / .7), ux = v > .5 ? p.vx / v : Math.cos(p.a || 0), uy = v > .5 ? p.vy / v : Math.sin(p.a || 0);
    const arriere = !f.g && v > 3 && ux * Math.cos(p.a) + uy * Math.sin(p.a) < -.35, vm = f.vmax * (.92 + .08 * fr) * (arriere ? f.recul : 1);
    if (wx === null) { const k = Math.max(0, v - (1.3 + .0024 * v * v) * dt) / (v || 1); p.vx *= k; p.vy *= k; p.eq = Math.min(1, p.eq + recup(f) * dt); p.charge = 0; return; }
    const w = Math.hypot(wx, wy); if (w > vm) { wx *= vm / w; wy *= vm / w; }
    const dx = wx - p.vx, dy = wy - p.vy; let l = dx * ux + dy * uy, t = -dx * uy + dy * ux;
    const pousse = 1.08 * f.acc * (.82 + .18 * fr) * sur * (arriere ? .78 : 1) * (1 - .9 * cl(v / vm, 0, 1) ** 2), tenue = f.tenue * (.88 + .12 * fr) * sur, lent = cl(1 - v / 7, 0, 1), exige = Math.abs(t) / dt;
    l = cl(l, -(f.frein * sur + lent * 20) * dt, (pousse + lent * 8) * dt); const tm = (tenue + lent * 20) * dt; t = cl(t, -tm, tm);
    const virage = Math.abs(t) / dt; if (v > 8) l -= virage * .07 * (1 - .35 * f.tenue / 49) * dt;
    p.vx += ux * l - uy * t; p.vy += uy * l + ux * t; p.charge = virage / f.tenue;
    // Un virage forcé à pleine vitesse entame l'équilibre ; sinon il le retrouve, moins vite s'il est fatigué
    if (v > 21 && exige > tenue * 2.2 && virage > tenue * .9) p.eq = Math.max(.3, p.eq - (.9 - .4 * f.equ) * (v / 30) * dt); else p.eq = Math.min(1, p.eq + recup(f) * dt);
  }
  const recup = f => (.62 + .25 * f.equ) * (.7 + .3 * f.frais);

  /* Un contact : n va de b vers a. L'élan se transmet selon les masses, l'appui et la force ; le choc entame l'équilibre de chacun.
     tient = la personne joue encore son rôle dans la séquence : elle peut vaciller, pas tomber. prevu = ils se voyaient venir et se sont raidis. */
  function contact(a, b, nx, ny, mise = false, prevu = false) {
    const fa = de(a), fb = de(b); let w = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (w >= 0) return 0;
    // Celui qui frappe pousse avec les jambes et l'épaule au moment du contact
    if (mise) w -= 4 + 3 * de(mise).frappe;
    const appui = (p, f, s) => { const face = s * (Math.cos(p.a) * nx + Math.sin(p.a) * ny); return f.masse * (1 + .22 * f.force) * (.72 + .28 * (p.eq ?? 1)) * (1 + .12 * face) * (p.chute ? .6 : 1) * (f.g ? 1.5 : 1); };
    const ma = appui(a, fa, -1), mb = appui(b, fb, 1), J = -1.12 * w / (1 / ma + 1 / mb); a.vx += nx * J / ma; a.vy += ny * J / ma; b.vx -= nx * J / mb; b.vy -= ny * J / mb;
    for (const [p, f, m, s, o] of [[a, fa, ma, 1, fb], [b, fb, mb, -1, fa]]) {
      const dv = J / m, face = -s * (Math.cos(p.a) * nx + Math.sin(p.a) * ny), cote = face > .5 ? .7 : face < -.5 ? 1.25 : 1.1, v = Math.hypot(p.vx, p.vy), seuil = mise ? 2.2 : 5;
      if (dv <= seuil || p.chute) continue; const donne = mise === p ? .55 : 1, perte = (dv - seuil) / 15 * cote * (1 + v / 70) * (1 - .32 * f.equ) * (1 + .18 * o.force + (mise && mise !== p ? .25 + .2 * o.frappe : 0)) * (1.15 - .15 * f.frais) * donne * (mise ? 1 : a.q !== undefined && a.q === b.q ? .25 : prevu ? .3 : .7);
      p.eq = (p.eq ?? 1) - perte; if (p.tient || f.g) p.eq = Math.max(p.eq, .3); else if (p.eq < .1) chuter(p, s * nx, s * ny, dv);
    }
    return J / 200;
  }
  function chuter(p, nx, ny, choc) { const f = de(p), v = Math.hypot(p.vx, p.vy) || 1, gravite = cl(choc / 16, .4, 1.3); p.eq = .1; p.chute = { t: 0, sol: .55 + .6 * gravite, fin: .55 + .6 * gravite + (.75 - .2 * f.equ) * (1.3 - .3 * f.frais), a: Math.atan2(p.vy / v + ny * .8, p.vx / v + nx * .8) }; }
  // Il glisse sur la glace, puis se relève : un genou, debout, et il repart sans vitesse
  function tomber(p, dt) {
    const c = p.chute, v = Math.hypot(p.vx, p.vy); c.t += dt; const k = Math.max(0, v - 13 * dt) / (v || 1); p.vx *= k; p.vy *= k;
    if (c.t > c.sol) p.eq = .1 + .5 * cl((c.t - c.sol) / (c.fin - c.sol), 0, 1); if (c.t >= c.fin) { p.chute = null; p.eq = .6; }
  }

  /* ---------- La rondelle ---------- Bande : rectangle de 200 sur 85 pieds aux coins de 28 pieds */
  const BX = 98.6, BY = 41.1, RC = 27;
  function glisser(r, dt, corps = []) {
    const v = Math.hypot(r.vx, r.vy), k = Math.max(0, v - (1.6 + .0008 * v * v) * dt) / (v || 1); r.vx *= k; r.vy *= k; r.x += r.vx * dt; r.y += r.vy * dt;
    const cx = BX - RC, cy = BY - RC, qx = Math.abs(r.x) - cx, qy = Math.abs(r.y) - cy; let nx = 0, ny = 0, hors = 0;
    if (qx > 0 && qy > 0) { const d = Math.hypot(qx, qy); if (d > RC) { hors = d - RC; nx = -Math.sign(r.x) * qx / d; ny = -Math.sign(r.y) * qy / d; } } else if (qx > RC) { hors = qx - RC; nx = -Math.sign(r.x); } else if (qy > RC) { hors = qy - RC; ny = -Math.sign(r.y); }
    if (hors) { r.x += nx * hors; r.y += ny * hors; rebond(r, nx, ny, .62, .9, 0, 0); r.bandes = (r.bandes || 0) + 1; }
    for (const p of corps) { const ray = p.r === 'g' ? 4.1 : 4, d = Math.hypot(r.x - p.x, r.y - p.y) || .01; if (d >= ray) continue; const x = (r.x - p.x) / d, y = (r.y - p.y) / d; r.x = p.x + x * ray; r.y = p.y + y * ray; rebond(r, x, y, .3, .8, p.vx, p.vy); r.touches = (r.touches || 0) + 1; }
  }
  // e : ce qui revient ; f : ce qui reste le long de la surface ; (sx, sy) : la vitesse de ce qu'elle frappe
  function rebond(r, nx, ny, e, f, sx, sy) { const vx = r.vx - sx, vy = r.vy - sy, n1 = vx * nx + vy * ny; if (n1 >= 0) return; const tx = vx - nx * n1, ty = vy - ny * n1; r.vx = sx + tx * f - nx * n1 * e; r.vy = sy + ty * f - ny * n1 * e; }
  // Recevoir : une passe dure rebondit devant la palette ; de bonnes mains la calment vite. mains va de -1 à 1
  const reception = (vitesse, mains = 0) => { const dur = cl((vitesse - 32) / 60, 0, 1); return { garde: .1 + .3 * dur * (1 - .6 * mains), prise: 24 - 12 * dur * (1 - .6 * mains) }; };
  return { PAS, ETATS, profil, etat, patiner, contact, chuter, glisser, rebond, reception };
})();
if (typeof module !== 'undefined') module.exports = Physique;
