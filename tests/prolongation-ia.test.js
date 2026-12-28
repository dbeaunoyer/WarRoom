'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const E = require('../src/engine.js'), C = require('../src/contracts.js'), F = require('../src/farm.js'), D = require('../src/draft.js'), T = require('../src/trade.js');

const saison = () => { const S = C.assurer(E.newLeague(0)); F.assurer(S); D.assurer(S); F.completer(S); return S; };
// Une saison de prolongations sans jouer les matchs
const passer = S => { const l = [], a = []; for (let r = 0; r < S.sched.length; r += 1) { S.r = r; S.d = 1000 + r; const x = C.prolongerAutres(S); assert.ok(x.signes.length <= 3); l.push(...x.signes); a.push(...x.attend); } return { l, a }; };

test('les clubs de l’ordinateur prolongent une partie de leurs vedettes en saison, jamais les miennes', () => {
  let fins = 0, gardes = 0;
  for (let n = 0; n < 4; n++) {
    const S = saison(), avant = S.P.filter(p => p.t >= 0 && p.t !== S.me && p.k.an === 1 && E.ovr(p) >= 82), { l, a } = passer(S);
    fins += avant.length; gardes += avant.filter(p => p.k.prol).length;
    assert.ok(E.roster(S, S.me).every(p => !p.k.prol));
    assert.ok(l.every(p => p.k.an === 1 && p.k.prol.an >= 1 && p.k.prol.an <= 7 && p.k.prol.sal >= C.minimum(S.yr)));
    assert.equal(new Set(a).size, a.length); assert.ok(a.every(p => !p.k.prol && C.autonome(p)));
    for (const t of S.teams) if (t.id !== S.me && l.some(p => p.t === t.id)) assert.ok(C.engage(S, t.id, 1) <= 1);
  }
  assert.ok(gardes / fins > .3 && gardes / fins < .75, `${gardes} sur ${fins}`);
});

test('le plan d’un joueur ne change pas d’un jour à l’autre, et une journée ne compte qu’une fois', () => {
  const S = saison(); S.r = 100; S.d = 100; const x = C.prolongerAutres(S), y = C.prolongerAutres(S);
  assert.ok(x.signes.length > 0); assert.equal(y.signes.length, 0);
});

test('un club hors course met sur le marché la vedette qui ne prolongera pas', () => {
  const S = saison(), rangs = E.table(S).map(x => x.t); S.r = Math.round(S.sched.length * .7);
  const t = rangs.filter(t => t !== S.me).at(-1), v = E.roster(S, t).sort((a, b) => E.ovr(b) - E.ovr(a))[0];
  for (const x of S.teams) { if (x.id === t) { x.w = 0; x.l = 50; } else { x.w = 30; x.l = 20; } }
  v.age = 29; v.k = { sal: 5000, an: 1, type: 'STD', cl: null, ret: [] }; v.demande = 1;
  const veut = C.veutSigner(S, v, E.table(S).map(x => x.t));
  assert.equal(T.blocDe(S, t).includes(v.i), !veut);
  v.k.prol = { sal: 9000, an: 5 }; assert.ok(!T.blocDe(S, t).includes(v.i));
});
