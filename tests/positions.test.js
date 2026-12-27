/* La deuxième position : un don stable, jamais enregistré, qui enlève la pénalité hors position. */
const test = require('node:test'), assert = require('node:assert/strict');
const E = require('../src/engine.js'), N = require('../src/en/engine.js');
const S = E.newLeague(3), attaquants = S.P.filter(p => p.t >= 0 && E.cat(p) === 'F');

test('un peu plus d’un attaquant sur quatre a une deuxième position, jamais un défenseur ni un gardien', () => {
  const part = attaquants.filter(E.pos2).length / attaquants.length; assert.ok(part > .2 && part < .35, `${part}`);
  for (const p of S.P) { const x = E.pos2(p); if (E.cat(p) !== 'F') assert.equal(x, null); else if (x) { assert.notEqual(x, p.p); assert.equal(E.postes(p), `${p.p}/${x}`); } else assert.equal(E.postes(p), p.p); }
  const centre = attaquants.filter(p => /C/.test(E.postes(p)) && E.pos2(p)).length; assert.ok(centre > attaquants.filter(E.pos2).length * .55, 'surtout des centres-ailiers');
  assert.ok(attaquants.some(p => p.p !== 'C' && E.pos2(p) === 'C'), 'des ailiers jouent au centre');
});

test('à sa deuxième position, il ne perd rien ; ailleurs, oui', () => {
  for (const p of attaquants) for (const s of ['AG', 'C', 'AD']) {
    const f = E.fit(p, s); if (s === p.p || s === E.pos2(p)) assert.equal(f, 1); else assert.equal(f, s === 'C' ? .88 : .94);
  }
});

test('elle ne change ni en vieillissant, ni en changeant de langue', () => {
  const EN = x => x.replace(/AG/g, 'LW').replace(/AD/g, 'RW');
  for (const p of attaquants) { assert.equal(E.pos2({ ...p, age: p.age + 9, a: p.a.map(x => x - 2) }), E.pos2(p)); assert.equal(N.postes({ ...p, p: EN(p.p) }), EN(E.postes(p))); }
});

test('l’alignement automatique s’en sert', () => {
  let bien = 0, total = 0;
  for (const t of S.teams) t.L.F.forEach(l => l.forEach((i, k) => { total++; if (E.fit(S.P[i], ['AG', 'C', 'AD'][k]) === 1) bien++; }));
  assert.ok(bien / total > .8, `${bien}/${total}`);
});
