const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const F = require('../src/farm.js');

const neuve = () => { const S = F.assurer(C.assurer(E.newLeague(0))); F.completer(S); S.ph = 'intersaison'; C.ouvrirJuillet(S); return S; };

test('1er juillet : une offre sur un joueur convoité attend l’heure suivante, puis il choisit', () => {
  const S = neuve();
  const i = +Object.keys(S.jf.rivaux)[0], p = S.P[i];
  for (const x of E.roster(S, S.me).slice(0, 8)) { x.t = -2; }
  p.a = p.a.map(() => 8);
  const sal = C.meilleur(S.jf.rivaux[i]).sal * 2;
  const r = C.offrir(S, i, Math.min(sal, C.espace(S, S.me)), 3, null, 0, { accepte: true });
  assert.ok(r.ok && r.attente, r.raison);
  assert.strictEqual(p.t, -1);
  assert.ok(C.obstacles(S).some(x => /1er juillet/.test(x)));
  C.avancerJuillet(S);
  assert.ok(p.t !== -1);
  assert.ok(S.jf.resultats[S.me].length === 1);
});

test('1er juillet : six heures, les convoités signent, et le marché reste ouvert après', () => {
  const S = neuve();
  const convoites = Object.keys(S.jf.rivaux).length;
  assert.ok(convoites > 5);
  const marge = S.teams.map(t => C.espace(S, t.id));
  for (let h = 13; h <= 18; h++) assert.strictEqual(C.avancerJuillet(S).h, h);
  assert.ok(S.jf.fini && !C.enJuillet(S) && C.avancerJuillet(S) === null);
  assert.ok(S.jf.fil.filter(f => /embauche/.test(f.texte)).length >= convoites * .55);
  for (const t of S.teams) assert.ok(C.espace(S, t.id) >= Math.min(0, marge[t.id]), 'club ' + t.id);
});
