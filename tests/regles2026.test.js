// Les huit écarts avec la convention 2026 : plafond d'été, ballottage, rappels, 35 ans et plus, ordre du repêchage, loterie, compensation, 19 ans
const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), C = require('../src/contracts.js'), F = require('../src/farm.js'), D = require('../src/draft.js'), T = require('../src/trade.js'), S_ = require('../src/draftroom.js'), G = require('../src/gestion.js');
const base = (() => { const S = E.newLeague(0); C.assurer(S); D.assurer(S); F.assurer(S); return JSON.stringify(S); })();
const partie = () => { const S = JSON.parse(base); S.ph = 'season'; E.autoLines(S, 0); return S; };
// Une saison finie sans la jouer : un classement par numéro de club et des séries où le favori gagne toujours
function finie() {
  const S = partie(), n = S.teams.length;
  S.res = [S.teams.flatMap(a => S.teams.filter(b => b.id > a.id).map(b => ({ h: a.id, a: b.id, s: [3, 1] })))];
  const rang = E.table(S).map(x => x.t); let l = rang.slice(0, n / 2); S.po = [];
  while (l.length > 1) { const r = []; for (let i = 0; i < l.length / 2; i++) r.push({ a: l[i], b: l[l.length - 1 - i], w: [4, 0] }); S.po.push(r); l = r.map(s => s.a); }
  S.champ = l[0]; S.ph = 'done'; return { S, rang };
}

test('l’été, 10 % de plus que le plafond pour le DG seulement, et rien de plus en saison', () => {
  const S = partie(), cap = C.plafond(S.yr, S);
  assert.strictEqual(C.coussin(S, S.me), 0); assert.strictEqual(C.marge(S, S.me), C.espace(S, S.me));
  S.ph = 'intersaison'; assert.strictEqual(C.coussin(S, S.me), cap * .1); assert.strictEqual(C.coussin(S, 5), 0);
  const p = E.roster(S, S.me)[0]; p.k.sal += C.espace(S, S.me) + 500;
  assert.ok(C.espace(S, S.me) < 0 && C.marge(S, S.me) > 0);
  assert.ok(C.obstacles(S).some(x => /dépasses le plafond/.test(x)), 'il faut revenir sous le plafond pour commencer');
  const libre = S.P.find(q => q.t === -1 && q.k) || S.P.find(q => q.t === -4 && q.ferme === S.me); libre.t = S.me; libre.k = { sal: 0, an: 0, type: 'STD', cl: null, ret: [] }; libre.age = 22; libre.sais = 2; libre.ancien = 900;
  assert.ok(C.qualifier(S, libre.i).ok, 'une offre qualificative passe dans le coussin');
});

test('ballottage : le classement de la saison passée jusqu’au 1er novembre', () => {
  const { S, rang } = finie(); S.rangP = [...rang].reverse(); S.ph = 'season';
  S.d = 10; assert.strictEqual(C.priorite(S)[0], rang[0]);
  S.d = 30; assert.strictEqual(C.priorite(S)[0], rang.at(-1));
  delete S.rangP; S.d = 10; assert.strictEqual(C.priorite(S)[0], rang.at(-1), 'une vieille sauvegarde suit le classement actuel');
});

test('35 ans et plus : aucun allègement avec un boni ou un salaire qui baisse sur plusieurs saisons', () => {
  const S = partie(), k = x => ({ k: { sal: 4000, an: 2, de: 2, type: 'STD', cl: null, ret: [], c35: true, ...x } }), reste = 4000 - C.minimum(S.yr) - 375;
  assert.strictEqual(C.enfoui(S, k({})), reste);
  assert.strictEqual(C.enfoui(S, k({ sb: 500 })), 4000); assert.strictEqual(C.enfoui(S, k({ par: [4500, 3500] })), 4000);
  assert.strictEqual(C.enfoui(S, k({ par: [3500, 4500] })), reste); assert.strictEqual(C.enfoui(S, k({ sb: 500, de: 1, an: 1 })), reste);
  assert.strictEqual(C.enfoui(S, k({ sb: 500, c35: undefined })), reste);
});

test('ordre du repêchage : les finalistes d’association, le finaliste et le champion passent en dernier à chaque ronde', () => {
  const { S, rang } = finie(), o = D.ordre(S);
  assert.strictEqual(o.autres.length, 32); assert.strictEqual(new Set(o.autres).size, 32);
  assert.deepStrictEqual(o.autres.slice(0, 16), [...rang].reverse().slice(0, 16));
  assert.deepStrictEqual(o.autres.slice(16, 28), rang.slice(4, 16).reverse(), 'les deux premières rondes ensemble');
  assert.deepStrictEqual([...o.autres.slice(28, 30)].sort(), [rang[2], rang[3]].sort());
  assert.strictEqual(o.autres[30], rang[1]); assert.strictEqual(o.autres[31], S.champ);
});

test('loterie : seulement les victoires qui font monter comptent, aux deux tirages', () => {
  const { S } = finie(); let montes = 0;
  for (let n = 0; n < 300; n++) { const o = D.ordre(S); montes += o.montes.length; for (const t of o.montes) assert.ok(o.premiere.indexOf(t) < o.dehors.indexOf(t)); assert.ok(o.dehors.indexOf(o.premiere[0]) <= 10); }
  assert.ok(montes > 200);
  const avant = D.ordre(S).dehors[1]; S.loteries = [{ yr: 0, t: avant }, { yr: 0, t: avant }];
  for (let n = 0; n < 100; n++) assert.ok(!D.ordre(S).montes.includes(avant));
});

test('choix de 1re ronde jamais signé : le même rang en 2e ronde, qui s’échange et se repêche', () => {
  const { S } = finie(); D.juniors(S, S.me, 2); S.yr = 1; S.anRep = 0;
  const p = D.espoirs(S, S.me)[0]; p.age = 22; p.rep = { an: 2022, rang: 9, t: S.me }; delete p.k;
  p.k = { sal: 0, an: 0, type: 'ELC', cl: null, ret: [] };
  D.assurer(S); const n = S.choix.length; D.entreSaison(S);
  const c = S.choix.find(x => x.comp); assert.ok(c); assert.strictEqual(S.choix.length, n + 1); assert.deepStrictEqual([c.ronde, c.comp, c.t], [2, 9, S.me]);
  assert.match(D.nomChoix(S, c), /compensatoire/); assert.ok(D.valeur(S, c) > 0); assert.ok(S.mail.some(m => JSON.stringify(m).includes('En compensation')));
  S.ph = 'done'; assert.ok(D.ouvrir(S, true)); assert.strictEqual(S.rep.tours.length, 225);
  assert.strictEqual(S.rep.tours[32 + 8].comp, 9); assert.strictEqual(S_.choixOfferts(S, S.me).filter(x => x === c).length, 1);
  D.finir(S); assert.strictEqual(S.rep.faits.length, 225); assert.ok(D.fermer(S)); assert.ok(!S.choix.some(x => x.comp));
});

const Pa = require('../src/parcours.js');
// Des espoirs du junior canadien, à l'âge et au rang voulus
const juniors = (S, ...l) => { D.juniors(S, S.me, l.length); const e = D.espoirs(S, S.me); Pa.assurer(S); return l.map(([age, rang], k) => { const p = e[k]; Object.assign(p, { age, pays: 'CAN', region: 1, rep: { an: 2025 + S.yr, rang, t: S.me, ronde: Math.ceil(rang / 32) } }); delete p.lieu; delete p.k; return p; }); };

test('19 ans : le club-école pour tous les choix de 1re ronde, le junior pour les autres', () => {
  const S = partie(), [a, b, c, d] = juniors(S, [19, 5], [19, 30], [19, 60], [18, 1]);
  for (const p of [a, b]) { assert.ok(D.options(S, p).includes('ecole')); assert.ok(D.signer(S, p.i, S.me, true).ok); assert.strictEqual(p.t, -4); }
  assert.match(D.signer(S, c.i, S.me, true).raison, /1re ronde/); assert.match(D.signer(S, d.i, S.me, true).raison, /18 ans/);
  c.t = S.me; c.k = C.entree(S, c); delete c.droits;
  assert.match(F.renvoyer(S, c.i, S.me, false, true).raison, /1re ronde/); assert.ok(F.renvoyer(S, c.i).junior); assert.strictEqual(c.t, -3);
});

test('en saison : il signe et reste au junior, revient en urgence seulement, puis rejoint les pros à la fin', () => {
  const S = partie(), [a, b, c] = juniors(S, [18, 40], [18, 50], [19, 90]); S.r = 20; S.d = 45;
  assert.deepStrictEqual(D.options(S, a), ['reste']); assert.match(D.signer(S, a.i).raison, /junior/);
  const n = C.contrats(S, S.me), m = C.masse(S, S.me); assert.ok(D.reserver(S, a.i).ok); const an = a.k.an;
  assert.strictEqual(C.contrats(S, S.me), n); assert.strictEqual(C.masse(S, S.me), m); assert.deepStrictEqual(D.options(S, a), []);
  const g = p => E.cat(p) === E.cat(a), bl = [...E.roster(S, S.me), ...F.liste(S, S.me)].filter(g); bl.forEach(p => { p.inj = 20; p.iw = 'dos'; });
  assert.deepStrictEqual(D.options(S, a), ['urgence']); assert.ok(D.signer(S, a.i).ok); assert.strictEqual(a.t, S.me);
  bl.forEach(p => p.inj = 0); F.finUrgences(S); assert.strictEqual(a.t, -3, 'l’urgence passée, il retourne au junior');
  S.r = Math.round(S.sched.length * .98); assert.ok(Pa.juniorFini(S, a));
  const q = F.rappels(S).faits; assert.ok(D.signer(S, a.i).ok); assert.strictEqual(F.rappels(S).faits, q, 'hors de la limite de cinq');
  assert.deepStrictEqual(D.options(S, b), ['equipe', 'essai']); assert.ok(D.essayer(S, b.i).ok); assert.match(F.rappeler(S, b.i).raison, /amateur/);
  assert.ok(D.signer(S, c.i, S.me, true).ok);
  G.adjoint(S); S.ph = 'done'; F.finEssais(S);
  for (const p of [a, b, c]) { assert.strictEqual(p.t, -3); assert.strictEqual(p.droits, S.me); }
  assert.ok(!b.k); assert.strictEqual(a.k.an, an);
  D.entreSaison(S); assert.strictEqual(a.k.an, an, 'le contrat glisse'); assert.strictEqual(c.t, -4, 'à 20 ans, le club-école');
});

test('un universitaire finit sa saison avant de signer', () => {
  const S = partie(), [a] = juniors(S, [19, 12]); a.pays = 'USA'; S.r = 20;
  assert.ok(Pa.universitaire(S, a)); assert.deepStrictEqual(D.options(S, a), []); assert.match(D.signer(S, a.i).raison, /universitaire/);
  S.ph = 'intersaison'; assert.deepStrictEqual(D.options(S, a), ['equipe', 'ecole']);
});

test('les matchs de séries comptent dans les 9 permis avant de perdre une année de contrat', () => {
  for (const [s, q, an] of [[5, 4, 3], [5, 5, 2]]) {
    const S = partie(), [a] = juniors(S, [18, 4]); a.t = S.me; a.k = { ...C.entree(S, a), an: 3, de: 3 }; delete a.droits; a.sais = 0; a.s[0] = s; a.q[0] = q; a.pot = 90;
    E.replay(S); C.ouvrir(S); assert.strictEqual(a.k.an, an); assert.strictEqual(a.dser, undefined);
  }
});

test('l’autonomie complète demande sept saisons avec un grand club, pas au club-école', () => {
  const S = partie(), p = E.roster(S, 3).find(p => p.p !== 'G'); Object.assign(p, { age: 25, sais: 7, mj: 300 });
  assert.ok(C.autonome(p)); p.xr = 1; assert.ok(!C.autonome(p));
  const q = F.liste(S, 3).find(p => p.p !== 'G' && p.k.type !== 'AHL'); Object.assign(q, { age: 21, sais: 1, k: { sal: 900, an: 3, type: 'STD', cl: null, ret: [] } });
  E.replay(S); C.ouvrir(S); assert.strictEqual(q.xr, 1);
});

test('l’avis de l’adjoint : seulement quand il y a une décision, et suivi d’un seul geste', () => {
  const S = partie(), [a, b, c] = juniors(S, [18, 4], [18, 40], [18, 200]); a.pot = 90; a.k = { ...C.entree(S, a), an: 3, de: 3 }; b.pot = 90; c.pot = 55;
  S.r = 20; assert.ok([a, b, c].every(p => !D.conseil(S, p)));
  S.r = Math.round(S.sched.length * .98); assert.deepStrictEqual([a, b, c].map(p => D.conseil(S, p)?.[0]), ['ecole', 'essai', undefined]);
  const r = D.suivreAvis(S); assert.ok(r.faits.includes(a) && r.faits.includes(b)); assert.strictEqual(a.t, -4); assert.ok(b.ato); assert.strictEqual(c.t, -3);
});

test('un universitaire de 20 ans : signé en mars, une année de contrat passe ; signé en juin, non', () => {
  for (const [ph, an] of [['season', 2], ['done', 3]]) {
    const S = partie(), [a] = juniors(S, [20, 12]); Object.assign(a, { pays: 'USA', pot: 90, sais: 0 }); S.r = Math.round(S.sched.length * .98); S.ph = ph;
    assert.ok(D.signer(S, a.i, S.me, true).ok, 'signature'); assert.strictEqual(a.k.an, 3); E.replay(S); C.ouvrir(S); assert.strictEqual(a.k.an, an); assert.strictEqual(a.k.juin, undefined);
  }
});

test('un espoir n’a pas encore fait une saison complète avec un grand club', () => {
  const p = (o, s = 0) => ({ p: 'C', t: 0, sais: 1, mj: 0, s: [s], ...o }), an = n => [{ an: '2026-27', t: 0, s: [n] }];
  assert.ok(!C.saisonPro(p({}))); assert.ok(!C.saisonPro(p({ car: an(40), mj: 40 }, 30)));
  assert.ok(C.saisonPro(p({ car: an(70), mj: 70 }))); assert.ok(C.saisonPro(p({ mj: 50 }, 32))); assert.ok(C.saisonPro(p({}, 75))); assert.ok(C.saisonPro(p({ t: -4, mj: 60 }, 51))); assert.ok(C.saisonPro(p({ p: 'G', car: an(31), mj: 31 })));
});

test('salaire maximum d’une recrue, et rappel avant le 10e match', () => {
  assert.deepStrictEqual([1, 2, 3, 4].map(an => { const S = partie(); S.yr = an; let m = 0; for (let i = 0; i < 300; i++) m = Math.max(m, C.entree(S, { age: 18 }).sal); return m; }), [1025, 1075, 1125, 1175]);
  const S = partie(), G = require('../src/gestion.js'), a = E.roster(S, S.me).find(p => p.p !== 'G'); S.ph = 'season'; S.r = 20;
  a.age = 18; a.inj = 0; a.k = { ...C.entree(S, a), an: 3, de: 3 };
  const lus = () => JSON.stringify(S.courrier || S.mails || S).split(`dix:${S.yr}:${a.i}`).length - 1;
  a.s[0] = 7; G.adjoint(S); assert.strictEqual(lus(), 0); a.s[0] = 9; G.adjoint(S); const n = lus(); assert.ok(n > 0); G.adjoint(S); assert.strictEqual(lus(), n);
});
