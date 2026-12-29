const { test } = require('node:test'), assert = require('node:assert');
const g = '../src/', E = require(g + 'engine.js'), T = require(g + 'trade.js'), C = require(g + 'contracts.js'), F = require(g + 'farm.js'), D = require(g + 'draft.js'), V = require(g + 'room.js'), M = require(g + 'micro.js');
const partie = me => { const S = F.assurer(C.assurer(E.newLeague(me))); D.assurer(S); V.assurer(S); return S; };
const propre = x => { const t = JSON.stringify(x); assert.ok(!/undefined|NaN|\[object|\{[a-z]\}/.test(t), t.slice(0, 600)); };

test('la banque : trois tons différents par question, et chaque sujet a de quoi varier', () => {
  const n = {};
  for (const [cle, st, q, r] of M.QUESTIONS) { n[cle] = (n[cle] || 0) + 1; assert.ok(M.STYLES[st], cle); assert.equal(r.length, 3, q); assert.equal(new Set(r.map(x => x[0])).size, 3, q); r.forEach(x => assert.ok(M.TONS[x[0]], x[0])); }
  assert.ok(M.QUESTIONS.length >= 80); for (const k in M.TITRES) assert.ok(n[k] >= 3, k);
});

test('chaque situation se joue jusqu’au bout, avec toi, sans toi ou sans commentaire, et l’effet reste mesuré', () => {
  const S = partie(0); for (let i = 0; i < 8; i++) T.jouer(S);
  for (const sit of Object.keys(M.TITRES)) for (const n of [0, 1, 2, 'rien', 'seul']) {
    const L = E.roster(S, S.me); L.forEach(p => p.moral = 60); delete M.etat(S).att;
    M.ouvrir(S, sit, { t: 5, s: '7-1', nb: 6 }); let a = M.attend(S), r = null;
    assert.equal(a.total, 3); assert.equal(M.QUESTIONS[M.etat(S).att.qs[0].n][0], sit); assert.equal(new Set(M.etat(S).att.qs.map(q => q.n)).size, 3); assert.ok(a.titre);
    if (n === 'seul') r = M.laisser(S, true); else for (let k = 0; k < 3; k++) { propre(M.attend(S)); r = M.repondre(S, n); }
    propre(r); assert.ok(r.lignes.length >= 3 && r.titre); assert.equal(M.attend(S), null);
    const vis = r.lignes.filter(x => x.i != null).map(x => x.i);
    for (const p of L) assert.ok(Math.abs(p.moral - 60) <= (vis.includes(p.i) ? 17 : 6), `${sit} ${n} ${p.moral}`);
    if (r.gaffe) { const z = M.rattraper(S, 'nua'); propre(z); assert.equal(M.rattraper(S, 'app'), null); }
  }
});

test('la même critique pique un compétiteur et blesse un sensible, et l’indice le dit avant', () => {
  const S = partie(0), [a, b] = E.roster(S, S.me).filter(p => p.p !== 'G'); a.a[12] = 18; b.a[12] = 6;
  const n = M.QUESTIONS.findIndex(q => q[0] === 'froid' && q[3][1][0] === 'exi');
  assert.match(M.indice(S, { n, i: a.i }, 1).plus, new RegExp(a.l)); assert.match(M.indice(S, { n, i: b.i }, 1).moins, new RegExp(b.l));
});

test('un gardien promis puis laissé au banc le prend mal ; une victoire promise revient aussi', () => {
  const S = partie(0), G = E.roster(S, S.me).filter(p => p.p === 'G'), m = M.etat(S); G.forEach(p => p.moral = 60);
  m.gages = [{ k: 'gar', i: G[1].i, d: S.d, texte: 'C’est mon gardien.' }, { k: 'gag', d: S.d, texte: 'On va gagner.' }]; const f = S.fans = 50;
  M.jour(S, [{ h: S.me, a: 5, s: [1, 2], g: [G[0].i, 0], go: [], pn: [] }]);
  assert.equal(G[1].moral, 51); assert.equal(S.fans, f - 3); assert.equal(m.gages.length, 0);
});

test('des pointes répétées font une rivalité, les bons mots une amitié, et ça survit à l’été', () => {
  const S = partie(0), piq = M.QUESTIONS.findIndex(q => q[0] === 'tout' && q[3][0][0] === 'piq'), q = { n: piq, jr: 1, t: 5 };
  const dire = n => { M.etat(S).att = { sit: 'gv', qui: 'coach', d: S.d, t: 5, qs: [q], rep: [] }; return M.repondre(S, n); };
  const r = dire(0); assert.ok(r.rel.dit && r.rel.nom); for (let i = 0; i < 4; i++) dire(0);
  assert.ok(M.relation(S, 5) <= -3); assert.equal(S.rancunes['0-5'].yr, S.yr); S.yr++; M.etat(S); assert.ok(M.relation(S, 5) <= -3); assert.ok(M.motRelation(S, 5));
  for (let i = 0; i < 8; i++) dire(1); assert.ok(M.relation(S, 5) >= 3);
});

test('un joueur au micro : chaque genre et chaque réaction', () => {
  const S = partie(0); for (let i = 0; i < 8; i++) T.jouer(S);
  const vus = new Set();
  for (let n = 0; n < 90; n++) for (const k of [0, 1, 2, null]) {
    delete M.etat(S).att; assert.ok(M.parler(S, n % 2 === 0, { sit: 'gd', t: 5, s: '6-1' })); const a = M.attend(S); propre(a); vus.add(a.g); assert.ok(a.a !== a.i);
    const r = k === null ? M.laisser(S) : M.reagir(S, a.choix[k % a.choix.length][0]); propre(r); assert.ok(r.lignes.length >= 3); E.roster(S, S.me).forEach(p => p.moral = n % 4 < 2 ? 60 : 40); // des joueurs fâchés, une fois sur deux
  }
  assert.equal(vus.size, 7);
});

test('une saison : jamais deux à la fois, espacés, et les grands rendez-vous y sont', () => {
  const S = partie(3), vus = []; M.avant(S); assert.equal(M.attend(S).sit, 'ouv');
  while (S.ph !== 'done') { T.jouer(S); const a = M.attend(S); if (a) { propre(a); if (vus.at(-1)?.d !== a.d) vus.push(a); } }
  const sits = vus.map(x => x.sit); for (const k of ['der', 'avl', 'apl']) assert.ok(sits.includes(k), `${k} : ${sits}`); assert.ok(sits.includes('deh') || sits.includes('cpe'), `${sits}`);
  assert.ok(vus.filter(x => x.qui === 'dg').every(x => ['avl', 'apl'].includes(x.sit))); assert.ok(vus.length >= 5 && vus.length <= 30, `${vus.length}`); console.log(sits.join(' '));
  const Z = E.ouvrir(JSON.stringify(E.compacter ? E.compacter(S) : S)); assert.equal(JSON.stringify(Z.micro), JSON.stringify(S.micro));
});

test('« Premiers pas » et la voix de recrue sont pour les vraies recrues', () => {
  const S = partie(0), p = E.roster(S, S.me).find(p => p.p === 'D'); p.age = 21; p.a[12] = 11; p.mj = 0; p.car = [{ an: '2025-26', t: 0, s: [82, 9, 30, 0, 0, 0], q: [] }, { an: '2026-27', t: 0, s: [84, 9, 30, 0, 0, 0], q: [] }]; p.s[0] = 31;
  assert.equal(E.matchsVie(p), 197); assert.notEqual(V.caractere(p), 'jeune'); p.car = []; p.s[0] = 3; assert.equal(V.caractere(p), 'jeune');
});

test('une question suit les faits : pas de « l’absence explique vos résultats » quand le club gagne', () => {
  for (const q of M.QUESTIONS) if (q[4]) assert.ok(M.FAITS[q[4]], q[4]);
  const S = partie(0); for (let i = 0; i < 20; i++) T.jouer(S);
  const p = E.roster(S, S.me).filter(p => p.p !== 'G').sort((a, b) => E.ovr(b) - E.ovr(a))[0], mal = M.QUESTIONS.findIndex(q => q[4] === 'blesMal'), bien = M.QUESTIONS.findIndex(q => q[4] === 'blesBien');
  p.inj = 40; const issue = gagne => { for (let r = 0; r < S.r; r++) { const b = S.res[r]?.find(b => b.h === S.me || b.a === S.me); if (!b) continue; const k = b.h === S.me ? 0 : 1; b.s = gagne === !k ? [4, 1] : [1, 4]; b.x = 0; if (b.nt) b.nt[k] = b.nt[k].filter(z => z[0] !== p.i); } S.res = S.res.slice(); const m = S.teams[S.me]; for (const t of S.teams) { t.w = 10; t.l = 10; t.o = 0; } m.w = gagne ? 20 : 0; m.l = gagne ? 0 : 20; };
  issue(true); assert.ok(!M.juste(S, mal, { i: p.i })); assert.ok(M.juste(S, bien, { i: p.i }));
  issue(false); assert.ok(M.juste(S, mal, { i: p.i })); assert.ok(!M.juste(S, bien, { i: p.i }));
});
