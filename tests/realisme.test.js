// Le réalisme que voit un fan de hockey : vedettes, plans des DG, clauses et une seule rencontre avec les médias le premier jour.
const test = require('node:test'), assert = require('node:assert');
const q = n => require(`../src/${n}.js`), E = q('engine'), C = q('contracts'), F = q('farm'), T = q('trade'), Ca = q('carriere'), M = q('micro'), Re = q('rentree'), V = q('room'), N = q('negotiation');
const partie = me => F.assurer(C.assurer(E.newLeague(me)));

test('le plan d’un DG suit la force de son club, pas son numéro', () => {
  const S = partie(4), f = S.teams.map(t => ({ t: t.id, v: E.teamOvr(S, t.id).all })).sort((a, b) => b.v - a.v);
  assert.ok(f.slice(0, 9).every(x => T.situation(S, x.t) === 'acheteur'), 'les meilleurs achètent');
  assert.ok(f.slice(-8).every(x => T.situation(S, x.t) === 'vendeur'), 'les plus faibles vendent dès octobre');
  // Une partie commencée avec les plans donnés par numéro les refait une fois
  S.dgs.forEach((g, i) => { g.plan = i < 16 ? 'course' : 'reconstruction'; g.planAns = 1; }); delete S.planFort;
  assert.strictEqual(T.situation(S, f[0].t), 'acheteur'); assert.strictEqual(T.situation(S, f.at(-1).t), 'vendeur');
  assert.ok(new Set(S.teams.slice(0, 16).map(t => T.situation(S, t.id))).size > 1);
});

test('clause M-NTC : trois clubs, chacun avec sa raison, et les vieux contrats se mettent à jour', () => {
  const S = partie(4), l = S.P.filter(p => p.k?.cl === 'M-NTC'); assert.ok(l.length > 5);
  const force = S.teams.map(t => ({ t: t.id, v: E.teamOvr(S, t.id).all })).sort((a, b) => a.v - b.v).map(x => x.t);
  const bien = p => {
    assert.strictEqual(p.k.liste.length, 3); assert.strictEqual(new Set(p.k.liste).size, 3); assert.ok(!p.k.liste.includes(p.t));
    assert.deepStrictEqual(p.k.motifs.map(x => x[0]), p.k.liste); assert.ok(p.k.motifs.every(x => C.motRefus(S, x).length > 5 && !/undefined/.test(C.motRefus(S, x))));
    const r = p.k.motifs.find(x => x[1] === 'rival'); assert.ok(r && S.teams[r[0]].div === S.teams[p.t].div);
    for (const x of p.k.motifs.filter(x => x[1] === 'faible')) assert.ok(force.indexOf(x[0]) < 16, 'un club faible est faible');
  };
  l.forEach(bien);
  for (const p of l) { p.k.liste = [0, 1, 2]; delete p.k.motifs; }
  assert.ok(C.motiver(S)); l.forEach(bien); assert.ok(!C.motiver(S), 'une seule fois');
  const p = l[0]; assert.ok(T.refuseClause(S, p, p.k.liste[0])); assert.ok(C.pourquoi(S, p, p.k.liste[0])); assert.strictEqual(C.pourquoi(S, p, S.teams.find(t => !p.k.liste.includes(t.id)).id), '');
});

test('le premier jour : la conférence de presse du DG, sans point de presse en plus', () => {
  const S = partie(4); V.assurer(S); S.objAn = S.yr;
  assert.ok(Re.attendue(S)); M.avant(S); assert.strictEqual(M.attend(S), null);
  Re.laisser(S); M.avant(S); assert.strictEqual(M.attend(S), null, 'rien de plus une fois la conférence passée');
});

test('les vedettes dominent : la meilleure ligne marque nettement plus que la quatrième', () => {
  const S = partie(4); S.sim = true; for (let i = 0; i < 25; i++) E.finishDay(S);
  const l = S.P.filter(p => p.p !== 'G' && p.s[0] >= 15).map(p => [E.ovr(p), (p.s[1] + p.s[2]) / p.s[0]]).sort((a, b) => b[0] - a[0]), m = a => a.reduce((t, x) => t + x[1], 0) / a.length;
  assert.ok(m(l.slice(0, 20)) > .85, `${m(l.slice(0, 20))} point par match pour les vingt meilleurs`); assert.ok(m(l.slice(0, 20)) > 3 * m(l.slice(300, 500)));
});

test('les blessés : une infirmerie pleine se remplit moins vite', () => {
  const S = partie(4); S.sim = true; let gros = 0, n = 0, tot = 0;
  for (let i = 0; i < 45; i++) { E.finishDay(S); for (const t of S.teams) { const b = S.P.filter(p => p.t === t.id && p.inj > 0).length; n++; tot += b; if (b >= 7) gros++; } }
  assert.ok(tot / n > 1 && tot / n < 3.6, `${tot / n} blessés par club`); assert.ok(gros / n < .02, `${gros} fois sur ${n} avec sept blessés ou plus`);
});

test('Ligue : une seule rangée d’onglets sur téléphone, les séries devant quand elles se jouent', () => {
  const ui = require('fs').readFileSync(require('path').join(__dirname, '../src/ui.js'), 'utf8'), f = ui.match(/function onglets52\(l\) \{[\s\S]*?\n {2}\}/)[0];
  const rendre = (ph, ouvert, l, sub = 'class', pc = false) => new Function('S', 'sub', 'autres52', 'large', 'subs', `${f}; return onglets52`)({ ph }, { ligue: sub }, ouvert, { matches: pc }, (k, x) => `subs${x.length}`)(l);
  const tous = ['class', 'men', 'eq', 'ser', 'pal', 'hist'].map(k => [k, k]), cles = h => [...h.matchAll(/sub:ligue:(\w+)/g)].map(x => x[1]);
  assert.deepStrictEqual(cles(rendre('season', false, tous)), ['class', 'men', 'eq']);
  assert.deepStrictEqual(cles(rendre('season', true, tous)), ['class', 'men', 'eq', 'ser', 'pal', 'hist'], 'aucun écran perdu');
  assert.deepStrictEqual(cles(rendre('playoffs', false, tous)), ['ser', 'men', 'eq']);
  assert.deepStrictEqual(cles(rendre('playoffs', true, tous)).sort(), tous.map(x => x[0]).sort());
  assert.match(rendre('season', false, tous, 'pal'), /aria-pressed="true"[^>]*>pal/, 'le bouton prend le nom de l’écran ouvert');
  assert.strictEqual(rendre('season', false, tous, 'class', true), 'subs6', 'ordinateur inchangé'); assert.strictEqual(rendre('season', false, tous.slice(0, 4)), 'subs4', 'pas de menu pour un seul écran');
});

test('Un joueur parti ne laisse plus de plainte dans la boîte de réception, et son parcours garde chaque club', () => {
  const Co = require('../src/courrier.js'), g = partie(4);
  const p = E.roster(g, g.me).filter(x => x.p !== 'G')[3], n = E.roster(g, g.me).filter(x => x.p !== 'G')[4];
  p.demande = n.demande = true; Co.relever(g);
  const de = i => g.mail.find(m => m.joueur === i && m.role === 'Joueur');
  assert.strictEqual(de(p.i).etat, 'recu');
  E.suivreClubs(g); const vers = (g.me + 5) % g.teams.length; p.t = vers; p.troc = 1; g.d++; Co.relever(g);
  assert.deepStrictEqual([de(p.i).etat, de(p.i).lu, de(p.i).parti], ['archive', true, true]); assert.strictEqual(de(n.i).etat, 'recu', 'celui qui reste garde son message');
  E.suivreClubs(g); assert.match(p.fil.at(-1)[1], new RegExp(`^Échangé de .+ à ${g.teams[vers].city}$`));
  p.t = -1; g.d++; E.suivreClubs(g); p.t = g.me; g.d++; E.suivreClubs(g); assert.strictEqual(p.fil.at(-1)[1], `Signe avec ${g.teams[g.me].city}`);
});
