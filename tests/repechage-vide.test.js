const test = require('node:test'), assert = require('node:assert');
const E = require('../src/engine.js'), C = require('../src/contracts.js'), F = require('../src/farm.js'), T = require('../src/trade.js'), D = require('../src/draft.js');
const S = F.assurer(C.assurer(E.newLeague(7))); D.assurer(S); D.potentiels(S);
for (let i = 0; i < 40; i++) T.jouer(S);
S.r = 54;

// Vu dans une vraie partie : un jeune 86 et un 73 contre un 88 et les sept choix de l'année, à 100 % d'intérêt
test('un club ne cède jamais sa vedette et tout son repêchage, même pour un jeune payé au rabais', () => {
  const regle = (p, o, age, sal, an) => {
    p.age = age; p.inj = 0; delete p.ech; Object.assign(p.k, { sal, an, ret: [], cl: null });
    for (let k = 0; k < 300 && E.ovr(p) !== o; k++) { const d = E.ovr(p) < o ? 1 : -1; p.a = p.a.map(x => Math.max(1, Math.min(20, x + d * .05))); }
    p.pot = Math.max(p.pot || 0, o);
  };
  const av = t => E.roster(S, t).filter(p => ['AG', 'AD', 'C'].includes(p.p)).sort((a, b) => E.ovr(b) - E.ovr(a)), [m, , , , , x] = av(S.me);
  const tb = E.table(S).map(y => y.t).filter(t => t !== S.me); let vus = 0;
  for (const t of [tb[3], tb[14], tb[23], tb[27]]) for (const [age, an] of [[28, 4], [31, 3], [34, 2]]) {
    const l = av(t)[0]; regle(m, 86, 21, 3000, 2); regle(x, 73, 26, 2000, 2); regle(l, 88, age, 10000, an);
    const cx = D.choixDe(S, t).filter(c => c.droit === undefined && c.an === S.yr).sort((a, b) => a.ronde - b.ronde);
    const ev = n => T.evaluer(S, { t, miens: [m.i, x.i], leurs: [l.i], cm: [], cl: cx.slice(0, n).map(c => c.id) });
    if (ev(0).raison || cx.length < 6) continue; vus++;
    assert.ok(ev(cx.length).interet < 40, `${age} ans : ${ev(cx.length).interet} %`);
    assert.ok(ev(cx.length).motifs.some(z => /trop de choix/.test(z)));
    for (let n = 1; n <= cx.length; n++) assert.ok(ev(n).interet <= ev(n - 1).interet, 'demander plus ne doit jamais plaire davantage');
  }
  assert.ok(vus >= 4, `${vus} cas`);
});
