const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const F = require('../src/farm.js');
const D = require('../src/draft.js');
const T = require('../src/trade.js');

const ligue = () => { const S = F.assurer(C.assurer(E.newLeague(0))); D.assurer(S); F.completer(S); return S; };
const lot = (t, extra) => ({ t, miens: [], leurs: [], cm: [], cl: [], ret: {}, tiers: null, ...extra });

const J = require('../src/jugement.js');
const patins = (S, t) => E.roster(S, t).filter(p => p.p !== 'G' && p.k?.an).sort((a, b) => E.ovr(b) - E.ovr(a));

test('la table n’a plus de limite de nombre et déplace tout le lot', () => {
  const S = ligue();
  let fait = 0;
  for (let t = 0; t < 32 && !fait; t++) {
    if (t === S.me) continue;
    const miens = patins(S, S.me).filter(p => C.coup(p) < 4000 && !p.k.cl).slice(0, 2).map(p => p.i), leur = patins(S, t).at(-1), cm = D.choixDe(S, S.me).slice(0, 4).map(c => c.id), o = lot(t, { miens, leurs: [leur.i], cm }), x = T.evaluer(S, o);
    if (x.raison) continue; // plafond, clause ou effectif selon le tirage
    assert.ok(x.accepte, `intérêt ${x.interet}`);
    assert.equal(T.conclure(S, o).reponse, 'oui');
    assert.equal(leur.t, S.me);
    assert.ok(cm.every(id => D.parId(S, id).t === t) && miens.every(i => S.P[i].t !== S.me));
    assert.ok(C.places(S, t) <= C.limiteEffectif(S), 'le club fait lui-même sa place');
    const n = c => E.roster(S, t).filter(p => E.cat(p) === c).length;
    assert.ok(n('F') >= 12 && n('D') >= 6 && n('G') >= 2);
    fait++;
  }
  assert.ok(fait);
});

test('un paquet de réservistes n’achète jamais une vedette, et le DG dit pourquoi', () => {
  let juges = 0, dit = 0;
  for (let k = 0; k < 3; k++) {
    const S = ligue(), faibles = patins(S, S.me).filter(p => E.ovr(p) <= 75 && !(p.age <= 24 && p.pot - E.ovr(p) >= 3)).slice(-6).map(p => p.i);
    for (let t = 0; t < 32; t++) {
      // Un vétéran en fin de contrat peut partir contre deux réguliers : ce n'est pas une vedette à bâtir autour
      const star = patins(S, t).find(p => p.age <= 31);
      if (t === S.me || E.ovr(star) < 80) continue;
      for (const n of [2, 4, 6]) {
        const x = T.evaluer(S, lot(t, { miens: faibles.slice(0, n), leurs: [star.i] }));
        if (x.raison) continue;
        juges++; assert.ok(!x.accepte, `${n} réservistes, rapport ${x.ratio}`);
        if (x.motifs.some(m => /pas chez nous|gros morceau|retrancher/.test(m))) dit++;
      }
    }
  }
  assert.ok(juges > 10, `${juges} jugées`); assert.ok(dit / juges > .8, `${dit} sur ${juges}`);
});

test('jugement : un réserviste de plus ne vaut presque rien, un espoir compte chez un club qui rebâtit', () => {
  const S = ligue(), t = (S.me + 1) % 32, leur = patins(S, t)[3], base = x => J.peser(S, t, { recus: [], cedes: [{ p: leur, v: 6 }], choixR: [], choixC: [], sit: 'vendeur', ...x });
  const fonds = { ...patins(S, S.me).at(-1), k: leur.k, a: patins(S, S.me).at(-1).a }, un = patins(S, S.me)[4];
  const seul = base({ recus: [{ p: un, v: 6 }] }).offert, plus = base({ recus: [{ p: un, v: 6 }, { p: { ...fonds, age: 30, pot: 50, a: fonds.a.map(() => 5) }, v: 2 }] });
  assert.ok(plus.offert <= seul + .5);
  assert.equal(plus.inutiles.length, 1);
  const choix = n => base({ choixR: Array(n).fill(2) }).offert, choixAch = n => base({ choixR: Array(n).fill(2), sit: 'acheteur' }).offert;
  assert.ok(choix(4) > choixAch(4));
});

test('l’intérêt monte quand on ajoute, et ce que le DG demande suffit', () => {
  const S = ligue(), tri = t => E.roster(S, t).filter(p => p.p !== 'G').sort((a, b) => E.ovr(b) - E.ovr(a));
  const o = lot(1, { miens: [tri(S.me)[12].i], leurs: [tri(1)[9].i] }), x = T.evaluer(S, o);
  if (x.raison || x.accepte) return;
  const plus = { ...o, cm: [D.choixDe(S, S.me)[0].id] };
  assert.ok(T.evaluer(S, plus).interet >= x.interet);
  const e = T.manque(S, o);
  if (e) assert.ok(T.evaluer(S, e.cm !== undefined ? { ...o, cm: [e.cm] } : { ...o, miens: [...o.miens, e.joueur] }).accepte);
});
