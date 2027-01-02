// Les douze scénarios de la physique des joueurs, mesurés un par un
const { test } = require('node:test'), assert = require('node:assert/strict'), Ph = require('../src/physique.js');
const DT = Ph.PAS, haut = { vit: 92, acc: 92, agi: 92, equ: 92, end: 92, for: 92, ech: 92, con: 92, lat: 92 }, bas = Object.fromEntries(Object.keys(haut).map(k => [k, 45]));
const corps = (o = {}, x = {}) => ({ x: 0, y: 0, vx: 0, vy: 0, a: 0, eq: 1, ph: Ph.profil(o), ...x }), v = p => Math.hypot(p.vx, p.vy), bouge = (p, dt = DT) => { p.x += p.vx * dt; p.y += p.vy * dt; };
const note = (t, x) => t.diagnostic(x);
const courir = (p, w, s, dt = DT, suivre = true) => { for (let t = 0; t < s - 1e-9; t += dt) { const q = w(t); Ph.patiner(p, q ? q[0] : null, q ? q[1] : 0, dt); bouge(p, dt); if (suivre && v(p) > 2) p.a = Math.atan2(p.vy, p.vx); } return p; };

test('1. accélération : progressive, et plus vive chez un patineur explosif', t => {
  const temps = o => { const p = corps(o); let n = 0; while (v(p) < 24 && n < 9) { Ph.patiner(p, 99, 0, DT); n += DT; } return n; }, p = corps(), c = [.25, .5, 1, 2, 4].map((s, i, l) => { courir(p, () => [99, 0], s - (l[i - 1] || 0)); return v(p); });
  c.slice(1).forEach((x, i) => assert.ok(x > c[i])); assert.ok(c[0] < 10 && c[4] > 27 && c[4] <= 33); assert.ok(temps({ h: haut }) < temps({ h: bas }) * .75);
  note(t, `vitesse à 0,25 / 0,5 / 1 / 2 / 4 s : ${c.map(x => x.toFixed(1)).join(' / ')} pi/s ; 24 pi/s atteints en ${temps({ h: haut }).toFixed(2)} s contre ${temps({ h: bas }).toFixed(2)} s`);
});
test('2. freinage : il glisse longtemps s’il relâche, il s’arrête court s’il freine', t => {
  const g = courir(corps({}, { vx: 30 }), () => null, 1), f = corps({}, { vx: 30 }); let n = 0; while (v(f) > 1 && n < 5) { Ph.patiner(f, 0, 0, DT); bouge(f); n += DT; }
  assert.ok(v(g) > 24 && v(g) < 30); assert.ok(n > .5 && n < 1.6 && f.x > 8); note(t, `après 1 s de glisse : ${v(g).toFixed(1)} pi/s ; freinage complet en ${n.toFixed(2)} s et ${f.x.toFixed(1)} pi`);
});
const virer = (o, v0) => { const p = corps(o, { vx: v0 }); let n = 0, min = v0; while (Math.atan2(p.vy, p.vx) < 1.5 && n < 4) { const a = Math.atan2(p.vy, p.vx) + .9; Ph.patiner(p, Math.cos(a) * v0, Math.sin(a) * v0, DT); bouge(p); p.a = Math.atan2(p.vy, p.vx); min = Math.min(min, v(p)); n += DT; } return { large: p.x, perdu: v0 - min, n }; };
test('3. virage de 90 degrés : plus large et plus coûteux à pleine vitesse, plus serré chez un joueur agile', t => {
  const vite = virer({}, 30), lent = virer({}, 10), agile = virer({ h: haut }, 30), lourd = virer({ h: bas }, 30);
  assert.ok(vite.large > lent.large * 2.5 && vite.perdu > lent.perdu); assert.ok(agile.large < lourd.large * .85); note(t, `largeur : ${lent.large.toFixed(1)} pi à 10 pi/s, ${vite.large.toFixed(1)} à 30 ; agile ${agile.large.toFixed(1)}, peu agile ${lourd.large.toFixed(1)} ; vitesse perdue ${vite.perdu.toFixed(1)} pi/s`);
});
test('4. feinte : le défenseur lancé dépasse sa cible avant de revenir', t => {
  const d = corps({}, { vx: 26 }); let loin = 0; for (let n = 0; n < 2; n += DT) { Ph.patiner(d, 0, 26, DT); bouge(d); if (v(d) > 2) d.a = Math.atan2(d.vy, d.vx); loin = Math.max(loin, d.x); } assert.ok(loin > 4 && loin < 20); note(t, `il continue tout droit sur ${loin.toFixed(1)} pi`);
});
const choc = (oa, ob, va, vb, aa = 0, ab = Math.PI, mise) => { const a = corps(oa, { vx: va, a: aa }), b = corps(ob, { vx: vb, x: 9, a: ab }); Ph.contact(b, a, 1, 0, mise === 'a' ? a : false); return { a, b }; };
test('5. face à face : léger à basse vitesse, lourd à haute vitesse', t => {
  const l = choc({}, {}, 4, -3), m = choc({}, {}, 13, -12), h = choc({}, {}, 30, -28); assert.equal(Ph.etat(l.a), 'normal'); assert.ok(!m.a.chute); assert.ok(m.a.eq < l.a.eq && h.a.eq < m.a.eq); assert.ok(v(h.a) < 12); assert.ok(h.a.chute && h.b.chute); note(t, `équilibre après contact : ${l.a.eq.toFixed(2)} / ${m.a.eq.toFixed(2)} / chute`);
});
test('6. contact de côté : plus dur à encaisser lancé qu’immobile', t => {
  const f = vx => { const p = corps({}, { vx }), q = corps({}, { vy: 16, y: -9, a: Math.PI / 2 }); Ph.contact(p, q, 0, 1); return p; }, im = f(0), la = f(30); assert.ok(la.eq < im.eq && la.vy > 2); note(t, `équilibre : ${im.eq.toFixed(2)} immobile, ${la.eq.toFixed(2)} à 30 pi/s`);
});
test('7. poids : 220 lb résiste mieux que 185, sans gagner d’avance', t => {
  const gros = { ...corps() }, petit = { ...corps({}, { vx: -16, x: 9, a: Math.PI }) }; gros.ph = { ...gros.ph, masse: 220 }; petit.ph = { ...petit.ph, masse: 185 }; gros.vx = 16; Ph.contact(petit, gros, 1, 0); assert.ok(gros.vx > petit.vx - 40 && Math.abs(gros.vx - 16) < Math.abs(petit.vx + 16) && gros.eq > petit.eq);
  const g2 = corps({}, { eq: .4 }), p2 = corps({ h: haut }, { vx: -28, x: 9, a: Math.PI }); g2.ph = { ...g2.ph, masse: 220 }; p2.ph = { ...p2.ph, masse: 185 }; Ph.contact(p2, g2, 1, 0, p2); assert.ok(g2.eq < p2.eq); note(t, `à vitesse égale : équilibre ${gros.eq.toFixed(2)} contre ${petit.eq.toFixed(2)} ; le lourd mal appuyé perd contre le léger lancé`);
});
test('8. chute : il tombe du côté poussé, glisse, se relève, reprend', t => {
  const p = corps({}, { vx: 26 }), q = corps({ h: haut }, { vy: 30, y: -9, a: Math.PI / 2 }); Ph.contact(p, q, 0, 1, q); assert.equal(Ph.etat(p), 'chute'); assert.ok(Math.sin(p.chute.a) > 0); const suite = [], x0 = p.x; let n = 0; while (n < 5) { const e = Ph.etat(p); if (suite.at(-1) !== e) suite.push(e); Ph.patiner(p, 20, 0, DT); bouge(p); n += DT; if (e === 'normal') break; }
  assert.deepEqual(suite, ['chute', 'releve', 'leger', 'normal']); assert.ok(p.x > x0 + 3 && n < 3.5); note(t, `retour à l’équilibre normal en ${n.toFixed(2)} s`);
  const tenu = corps({}, { vx: 26, tient: true }); Ph.contact(tenu, corps({ h: haut }, { vy: 30, a: Math.PI / 2 }), 0, 1); assert.ok(!tenu.chute && tenu.eq >= .3);
});
test('9. rondelle : elle rebondit sur la bande, les coins et les patins en perdant de la vitesse, et reste sur la glace', t => {
  const r = { x: 60, y: 30, vx: 20, vy: 60 }; for (let n = 0; n < .5; n += DT) Ph.glisser(r, DT); assert.ok(r.bandes >= 1 && r.vy < 0 && Math.hypot(r.vx, r.vy) < 63);
  const c = { x: 80, y: 20, vx: 90, vy: 70 }; for (let n = 0; n < 4; n += DT) { Ph.glisser(c, DT); assert.ok(Math.abs(c.x) < 99 && Math.abs(c.y) < 42); } const s = { x: 0, y: 1, vx: 60, vy: 0 }; for (let n = 0; n < .4; n += DT) Ph.glisser(s, DT, [{ x: 12, y: 0, vx: 0, vy: 0 }]); assert.ok(s.touches >= 1 && s.vx < 40 && s.vy > 0);
  const bon = Ph.reception(80, 1), mal = Ph.reception(80, -1); assert.ok(mal.garde > bon.garde * 2 && mal.prise < bon.prise && Ph.reception(20, 0).garde < .11); note(t, `bande : ${Math.hypot(r.vx, r.vy).toFixed(0)} pi/s après 63 ; patin : déviée à ${s.vx.toFixed(0)}, ${s.vy.toFixed(0)}`);
});
test('10. fatigue : il accélère, tourne et récupère moins bien, mais il joue encore', t => {
  const f = Ph.profil({ c: 100 }), u = Ph.profil({ c: 70, per: 3 }), un = p => v(courir(corps({}, { ph: p }), () => [99, 0], 1)), a = un(f), b = un(u); assert.ok(b < a && b > a * .82); const r = p => { const q = corps({}, { ph: p, eq: .3 }); let n = 0; while (q.eq < .95) { Ph.patiner(q, 0, 0, DT); n += DT; } return n; }; assert.ok(r(u) > r(f) * 1.1); note(t, `après 1 s : ${a.toFixed(1)} contre ${b.toFixed(1)} pi/s ; équilibre retrouvé en ${r(f).toFixed(2)} contre ${r(u).toFixed(2)} s`);
});
test('11. gardien : d’un poteau à l’autre, il a de l’élan et doit se retourner', t => {
  const g = corps({ g: true }, { y: -3 }); let n = 0, max = 0; while (g.y < 2.8 && n < 3) { Ph.patiner(g, 0, 14, DT); bouge(g); max = Math.max(max, v(g)); n += DT; } assert.ok(n > .4 && n < 1.3 && max < 18); const y = g.y; let pire = y; for (let k = 0; k < .6; k += DT) { Ph.patiner(g, 0, -14, DT); bouge(g); pire = Math.max(pire, g.y); } assert.ok(pire > y + .3); note(t, `poteau à poteau en ${n.toFixed(2)} s, il dépasse de ${(pire - y).toFixed(1)} pi avant de repartir`);
});
test('12. foule : dix joueurs dans un petit espace, sans superposition ni mouvement fou ; même résultat à 30, 60 ou 120 images', () => {
  const E = require('../src/engine.js'), A = require('../src/anime.js'), S = require('../src/contracts.js').assurer(E.newLeague(0)), qui = i => ({ l: S.P[i].l, d: S.P[i].p === 'D' }), films = []; for (let x = 0; films.length < 24; x++) { const g = S.sched[x][0], M = E.mk(S, { h: g[0], a: g[1] }); M.dg = g[0]; while (!M.over) { M.step(); if (M.attente) M.decider(false); } films.push(...M.films.filter(f => f.type !== 'bagarre')); }
  let images = 0, trop = 0; for (const f of films.slice(0, 40)) { const z = A.scene(A.scenario(f, qui)); while (!z.fin) { A.pas(z, DT); const l = Object.values(z.P); images++; for (const p of l) assert.ok(v(p) < 37); for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if (Math.hypot(l[i].x - l[j].x, l[i].y - l[j].y) < 7) trop++; } } assert.ok(trop < images * .02, `${trop} sur ${images}`);
  const voir = hz => { const z = A.scene(A.scenario(films[0], qui)), h = A.horloge(z); for (let k = 0; k < hz * 3; k++) h.avancer(1 / hz); return Object.values(z.P).map(p => [p.x.toFixed(1), p.y.toFixed(1)].join()).join(' '); }; assert.equal(voir(60), voir(120)); assert.equal(voir(30), voir(120));
});
