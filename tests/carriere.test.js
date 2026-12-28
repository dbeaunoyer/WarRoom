const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const D = require('../src/draft.js');
const K = require('../src/carriere.js');

const partie = () => K.assurer(D.assurer(C.assurer(E.newLeague(0))));

test('les DG ont un style, et se souviennent d’un mauvais échange', () => {
  const S = partie(), t = (S.me + 1) % 8;
  assert.ok(S.dgs.every(g => K.STYLES[g.style]));
  S.dgs[t] = { style: 'prudent', rancune: 0 };
  assert.strictEqual(K.humeur(S, t, null, null, false), 0);
  K.noter(S, { de: t, veut: null, donne: null }, 10, 20);
  assert.ok(K.humeur(S, t, null, null, false) > 0);
  assert.strictEqual(S.journal.length, 1);
});

test('offre hostile : égaler garde le joueur, sinon les choix arrivent', () => {
  const S = partie(), t = (S.me + 1) % 8, p = E.roster(S, S.me)[0];
  p.k = { ...p.k, an: 0 }; S.hostiles = [{ i: p.i, t, sal: 5000, an: 4 }];
  const avant = D.choixDe(S, S.me).length;
  assert.ok(K.repondre(S, p.i, false).ok);
  assert.strictEqual(p.t, t);
  assert.strictEqual(D.choixDe(S, S.me).length, avant + K.compensation(5000).length);
});

test('un propriétaire à bout congédie, et un autre club embauche', () => {
  const S = partie(), ancien = S.me;
  while (S.r < 25) E.finishDay(S);
  S.confiance = 5;
  assert.ok(K.verifier(S));
  assert.ok(K.accepter(S, S.congedie.clubs[0]));
  assert.ok(S.me !== ancien && !S.congedie && S.confiance > 50);
});

test('un cadeau rend le DG plus souple, une insulte le refroidit, le temps efface', () => {
  const S = partie(), t = (S.me + 1) % 8;
  S.dgs[t] = { style: 'veterans', rancune: 0 };
  K.noter(S, { de: t, veut: null, donne: null }, 12, 10);
  assert.ok(K.relation(S, t) > 0 && K.humeur(S, t, null, null, false) < 0);
  assert.ok(K.insulte(S, t) && !K.insulte(S, t));
  const avant = K.relation(S, t);
  for (let n = 0; n < 50; n++) K.jour(S);
  assert.ok(Math.abs(K.relation(S, t)) < Math.abs(avant) + .001);
  assert.ok(S.dgs[t].faits.length === 2 && K.nomDG(t));
});

test('refiler un joueur qui se blesse peu après laisse une trace', () => {
  const S = partie(), t = (S.me + 1) % 8, p = E.roster(S, t)[0];
  S.dgs[t] = { style: 'prudent', rancune: 0 };
  p.inj = 0; K.noter(S, { de: t, veut: p.i, donne: null }, 10, 10);
  p.inj = 30; K.jour(S);
  assert.ok(S.dgs[t].rancune > 0);
});

// Un été au 1er juillet, avec de la place et tous mes choix
const ete = () => { const S = partie(); S.jf = null; for (const p of S.P) if (p.t >= 0 && p.k && p.k.an > 1 && p.age <= 25 && p.t !== S.me) p.k.an = 1; C.ouvrir(S); K.assurer(S); D.assurer(S); S.ph = 'intersaison'; for (const p of E.roster(S, S.me).slice(0, 14)) p.t = -2; C.ouvrirJuillet(S); return S; };
const visee = S => K.cibles(S).find(p => K.gageDispo(S, K.exigeFeuille(S, p, 3)) && K.exigeFeuille(S, p, 3) <= C.marge(S, S.me));

test('offre hostile : le joueur n’a pas signé, il refuse trop peu, puis son club répond avant 18 h', () => {
  const S = ete(), p = visee(S); assert.ok(p, 'aucune cible');
  const t = p.t; assert.strictEqual(p.k.an, 0); assert.strictEqual(C.coup(p), p.rfa.sal);
  const veut = K.exigeFeuille(S, p, 3), bas = K.offrir(S, p.i, { sal: veut - 25, an: 3 }); assert.ok(bas.ok && !bas.accepte && !S.feuilles.length);
  const avant = C.espace(S, S.me), r = K.offrir(S, p.i, { sal: veut, an: 3 }); assert.ok(r.accepte && r.juillet, r.raison);
  assert.strictEqual(C.espace(S, S.me), avant - veut); assert.strictEqual(p.t, t); assert.ok(!K.offrir(S, p.i, { sal: veut, an: 3 }).ok);
  const choix = S.feuilles[0].choix; let x; for (let h = 13; h <= 18 && !x; h++) { C.avancerJuillet(S); x = S.jf.hostiles[0]; }
  assert.ok(x); assert.strictEqual(S.feuilles.length, 0); assert.ok(!p.rfa); assert.strictEqual(p.k.sal, veut); assert.strictEqual(p.k.an, 3);
  assert.strictEqual(p.t, x.egale ? t : S.me); for (const id of choix) assert.strictEqual(S.choix.find(c => c.id === id).t, x.egale ? S.me : t);
});

test('offre hostile : un club serré ou un prix salé fait baisser les chances d’égaler', () => {
  const S = ete(), p = visee(S); const v = K.exigeFeuille(S, p, 3), x = (sal, sb = 0) => K.casseTete(S, p.i, { sal, an: 3, sb }).x;
  S.frais = []; for (const q of E.roster(S, p.t)) if (q !== p) q.k = { ...q.k, sal: 800, an: 1, ret: [] };
  const large = x(v), libre = C.espace(S, p.t); assert.ok(x(v * 1.4) < large);
  S.frais.push({ t: p.t, lib: 'test', montant: libre + p.rfa.sal - v, an: 1 }); assert.ok(x(v) < large);
  S.frais.at(-1).montant += 20000; assert.strictEqual(x(v), 0);
});

test('offre hostile : la saison commence sans joueur en suspens, et une partie d’avant la 3.57 retrouve ses cibles', () => {
  const S = ete(), l = K.cibles(S).map(p => p.i); assert.ok(l.length); K.finirRfa(S);
  for (const i of l) assert.ok(!S.P[i].rfa && S.P[i].k.an > 0);
  const p = S.P[l[0]], sal = p.k.sal; delete S.rfa57; p.rfaAn = S.yr; assert.ok(K.reprendre(S)); assert.deepStrictEqual([p.rfa.sal, p.k.an, p.rfaAn], [sal, 0, undefined]); assert.ok(!K.reprendre(S));
});

test('offre hostile : après le 1er juillet, deux rumeurs puis la réponse au septième jour', () => {
  const S = ete(); S.hostiles = []; for (let h = 13; h <= 18; h++) C.avancerJuillet(S);
  const p = visee(S); assert.ok(p); assert.ok(K.offrir(S, p.i, { sal: K.exigeFeuille(S, p, 3), an: 3 }).accepte);
  assert.ok(C.obstacles(S).some(x => /offre hostile/.test(x)));
  assert.strictEqual(K.lendemain(S, p.i), null); assert.strictEqual(K.lendemain(S, p.i), null);
  const f = K.feuilleDe(S, p.i); assert.strictEqual(new Set(f.bruits.map(b => b.texte)).size, 2); assert.ok(f.bruits.every(b => !/[{}]/.test(b.texte)));
  const r = K.lendemain(S, p.i); assert.strictEqual(typeof r.egale, 'boolean'); assert.ok(!K.feuilleDe(S, p.i)); assert.strictEqual(K.lendemain(S, p.i), null);
});
