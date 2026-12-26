const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const C = require('../src/contracts.js');
const D = require('../src/draft.js');
const Trade = require('../src/trade.js');
const S_ = require('../src/draftroom.js');

let partagee; // la ligue du test d'échange, reprise par le suivant
const ouverte = i => { const S = D.assurer(C.assurer(E.newLeague(i % 8))); for (let k = 0; k < 200 && S.ph !== 'done'; k++) Trade.jouer(S); D.ouvrir(S, true); return S; };

test('en direct, les choix se font un à un jusqu’au dernier', () => {
  const S = ouverte(0);
  assert.strictEqual(S.rep.n, 0);
  for (let k = 0; k < 300 && !D.termine(S); k++) if (D.auTour(S)) assert.ok(D.repecher(S, D.disponibles(S)[0].i, true)); else assert.ok(D.pas(S));
  assert.strictEqual(S.rep.faits.length, 224);
  assert.ok(D.fermer(S));
});

test('dossier stable, offres payées en choix et montée au classement', () => {
  let vuOffre = 0, vuMontee = 0;
  for (let n = 0; n < 3; n++) {
    const S = ouverte(n);
    while (!D.termine(S)) {
      if (D.auTour(S)) {
        const p = D.disponibles(S)[0];
        assert.deepStrictEqual(S_.profil(p), S_.profil(p));
        assert.ok(S_.fourchettes(S, p).flatMap(f => f.liste).every(f => f.bas >= 25 && f.haut <= 99 && f.bas <= f.haut));
        const o = S_.offres(S)[0];
        if (o) {
          const n0 = S.rep.n;
          assert.ok(S_.accepter(S, 0));
          assert.strictEqual(S.rep.tours[n0].t, o.t);
          assert.ok(o.donne.every(id => D.parId(S, id).t === S.me));
          vuOffre++;
        } else D.repecher(S, p.i, true);
      } else {
        const m = S_.monter(S);
        if (m?.donne && !vuMontee) { const eux = S.rep.tours[S.rep.n].t; assert.ok(S_.confirmerMontee(S)); assert.ok(D.auTour(S)); assert.ok(m.donne.every(id => D.parId(S, id).t === eux)); vuMontee++; } else D.pas(S);
      }
    }
  }
  assert.ok(vuOffre > 0 && vuMontee > 0, `${vuOffre} ${vuMontee}`);
});

test('je peux proposer un échange au repêchage : refusé s’il est trop faible, conclu s’il est généreux', () => {
  const S = ouverte(1), vers = S.teams.find(t => t.id !== S.me).id; partagee = JSON.parse(JSON.stringify(S));
  const miens = S_.choixOfferts(S, S.me), leur = { choix: [S_.choixOfferts(S, vers).sort((a, b) => D.valeur(S, b) - D.valeur(S, a)).pop().id], joueurs: [] };
  const faible = { choix: [miens.at(-1).id], joueurs: [] }, fort = { choix: miens.map(c => c.id), joueurs: [] };
  assert.strictEqual(S_.proposer(S, vers, { choix: [], joueurs: [] }, leur).ok, false);
  if (S_.interet(S, faible, leur) < 1) assert.strictEqual(S_.proposer(S, vers, faible, leur).ok, false);
  assert.ok(S_.proposer(S, vers, fort, leur).ok);
  assert.strictEqual(D.parId(S, leur.choix[0]).t, S.me);
  assert.ok(fort.choix.every(id => D.parId(S, id).t === vers));
});

test('au repêchage, la saison d’un espoir est la même que dans son dossier junior', () => {
  const S = ouverte(2), J = require('../src/parcours.js');
  J.assurer(S);
  let vus = 0;
  for (const p of D.disponibles(S).slice(0, 60)) {
    const x = J.saisons(S, p, 1)[0]?.s;
    if (!x || p.p === 'G') continue;
    assert.strictEqual(S_.saison(p, S), `${x[0]}-${x[1]}-${x[2]}-${x[1] + x[2]}`);
    assert.strictEqual(S_.profil(p, S).saison, S_.saison(p, S));
    vus++;
  }
  assert.ok(vus > 20);
});

test('le choix au micro s’achète avant mon tour, et c’est alors à moi de parler', () => {
  const S = JSON.parse(JSON.stringify(partagee)); while (D.auTour(S)) D.pas(S);
  const vers = S.rep.tours[S.rep.n].t, cible = S_.choixOfferts(S, vers).find(c => S_.nom(S, c).startsWith(`${S.rep.n + 1}`));
  assert.ok(cible, 'le choix au micro est offert');
  const leur = { choix: [cible.id], joueurs: [] }, miens = S_.choixOfferts(S, S.me).slice(0, 14).map(c => c.id);
  assert.strictEqual(S_.proposer(S, vers, { choix: miens.slice(-1), joueurs: [] }, leur).ok, false);
  for (const c of S.choix) if (c.an > S.rep.an && c.t !== vers && miens.length < 40) { c.t = S.me; miens.push(c.id); }
  const r = S_.proposer(S, vers, { choix: miens, joueurs: [] }, leur);
  assert.ok(r.ok, r.raison); assert.ok(D.auTour(S)); assert.strictEqual(cible.t, S.me);
});
