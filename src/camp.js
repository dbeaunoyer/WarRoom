/* Le camp d'entraînement : trois jours entre le dernier contrat et le premier match, où les joueurs
   en balance se battent pour les derniers postes. Aucun accès à la page ni au réseau. */
const Camp = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const Cont = () => typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
  const Fer = () => typeof Ferme !== 'undefined' ? Ferme : require('./farm.js');
  const R = Math.random, borne = (x, a, b) => Math.max(a, Math.min(b, x)), pick = a => a[Math.floor(R() * a.length)];
  const nom = p => `${p.f} ${p.l}`, JOURS = 3;
  const MINIMUM = { F: 12, D: 6, G: 2 }, POSTE = { F: 'attaquants', D: 'défenseurs', G: 'gardiens' };

  const actif = S => !!S.camp && S.camp.yr === S.yr && !S.camp.fini && S.ph === 'season' && S.r === 0;
  const parCote = l => l.slice().sort((a, b) => Eng.ovr(b) - Eng.ovr(a));

  // En balance : la fin de ta formation, et les meilleurs jeunes du club-école
  function invites(S) {
    const club = Eng.roster(S, S.me), surs = new Set();
    for (const [c, n] of [['F', 9], ['D', 4], ['G', 1]]) parCote(club.filter(p => Eng.cat(p) === c)).slice(0, n).forEach(p => surs.add(p.i));
    const ecole = parCote(S.P.filter(p => p.t === -4 && p.ferme === S.me && p.age <= 25 && p.k?.an > 0)).slice(0, 8);
    return [...parCote(club.filter(p => !surs.has(p.i))), ...ecole].map(p => p.i);
  }
  function ouvrir(S) {
    const l = invites(S);
    // Des vétérans sans contrat viennent tenter leur chance à l'essai
    Cont().garnirBassin(S);
    const essais = S.P.filter(p => p.t === -1 && p.k && p.age >= 29 && !p.inj && Eng.ovr(p) >= 66 && Eng.ovr(p) <= 77).sort(() => R() - .5).slice(0, 3).map(p => p.i);
    S.camp = { yr: S.yr, jour: 0, fini: false, invites: [...l, ...essais], essais, garde: l.filter(i => S.P[i].t === S.me), notes: {}, fil: [], bilan: [] };
    return S.camp;
  }
  // La note d'une journée, sur 10 : le talent, la fougue des jeunes, et la forme du moment
  function noter(S, p) {
    const elan = p.age <= 22 && p.pot > Eng.ovr(p) ? .6 : p.age >= 34 ? -.4 : 0;
    return +borne(6 + (Eng.ovr(p) - 70) * .14 + elan + (p.fo || 0) * .5 + (R() + R() - 1) * 2.6, 1, 10).toFixed(1);
  }
  const moyenne = (S, i) => { const l = S.camp.notes[i]; return l?.length ? +(l.reduce((a, b) => a + b, 0) / l.length).toFixed(1) : null; };
  const PHRASES_HAUT = ['{n} vole la vedette.', '{n} force la main à l’entraîneur.', 'Difficile de couper {n} après une journée pareille.', '{n} gagne toutes ses batailles.', 'On ne parle que de {n} en sortant de la patinoire.'];
  const PHRASES_BAS = ['{n} traîne de la patte.', 'Journée à oublier pour {n}.', '{n} semble chercher son air.', 'L’entraîneur a repris {n} devant tout le monde.'];
  function avancer(S) {
    if (!actif(S) || S.camp.jour >= JOURS) return null;
    const c = S.camp;
    c.jour++;
    const notes = c.invites.map(i => S.P[i]).filter(p => !p.inj).map(p => {
      const v = noter(S, p);
      (c.notes[p.i] ||= []).push(v);
      return [p, v];
    }).sort((a, b) => b[1] - a[1]);
    const dire = (liste, p) => c.fil.unshift({ j: c.jour, texte: pick(liste).replace('{n}', nom(p)) });
    if (notes.length) { dire(PHRASES_HAUT, notes[0][0]); if (notes.at(-1)[1] < 5) dire(PHRASES_BAS, notes.at(-1)[0]); }
    // Le duel du jour : le dernier gardé contre le premier coupé, à la même position
    const garde = new Set(c.garde), valeurCamp = i => (moyenne(S, i) ?? 6) * 3 + Eng.ovr(S.P[i]);
    for (const cat of ['F', 'D', 'G']) {
      const de = c.invites.filter(i => Eng.cat(S.P[i]) === cat && !S.P[i].inj), dedans = de.filter(i => garde.has(i)).sort((a, b) => valeurCamp(a) - valeurCamp(b))[0], dehors = de.filter(i => !garde.has(i)).sort((a, b) => valeurCamp(b) - valeurCamp(a))[0];
      if (dedans === undefined || dehors === undefined || valeurCamp(dehors) <= valeurCamp(dedans)) continue;
      c.fil.unshift({ j: c.jour, texte: `Duel pour un poste ${cat === 'F' ? 'à l’attaque' : cat === 'D' ? 'à la défense' : 'devant le filet'} : ${nom(S.P[dehors])} pousse ${nom(S.P[dedans])} vers la sortie.` });
      break;
    }
    // Le camp fait parfois une victime
    if (notes.length && R() < .12) { const p = pick(notes)[0]; p.inj = 5 + Math.floor(R() * 15); p.iw = 'élongation à l’aine'; c.fil.unshift({ j: c.jour, texte: `${nom(p)} se blesse au camp (${p.inj} jours).` }); }
    return c;
  }
  function basculer(S, i) {
    if (!actif(S) || !S.camp.invites.includes(i)) return;
    const g = S.camp.garde, n = g.indexOf(i);
    if (n < 0) g.push(i); else g.splice(n, 1);
  }
  // L'avis de l'entraîneur : les meilleurs au talent et au camp, sans dépasser la limite
  function conseil(S) {
    const c = S.camp, C = Cont(), surs = Eng.roster(S, S.me).filter(p => !c.invites.includes(p.i));
    const note = i => (moyenne(S, i) ?? 6) * 3 + Eng.ovr(S.P[i]) - (S.P[i].inj ? 20 : 0);
    const tri = c.invites.slice().sort((a, b) => note(b) - note(a)), garde = [], n = { F: 0, D: 0, G: 0 };
    surs.forEach(p => n[Eng.cat(p)]++);
    const VISE = { F: 13, D: 7, G: 2 };
    for (const i of tri) { const k = Eng.cat(S.P[i]); if (n[k] < VISE[k] && surs.length + garde.length < C.MAX_EFFECTIF) { garde.push(i); n[k]++; } }
    c.garde = garde;
  }
  // La formation telle qu'elle serait après les coupures
  function apercu(S) {
    const c = S.camp, garde = new Set(c.garde), surs = Eng.roster(S, S.me).filter(p => !c.invites.includes(p.i));
    const l = [...surs, ...c.invites.filter(i => garde.has(i)).map(i => S.P[i])];
    const n = { F: 0, D: 0, G: 0 };
    l.forEach(p => n[Eng.cat(p)]++);
    return { total: l.length, n };
  }
  function obstacles(S) {
    const C = Cont(), a = apercu(S), l = [];
    if (a.total > C.MAX_EFFECTIF) l.push(`Tu gardes ${a.total} joueurs : le maximum est de ${C.MAX_EFFECTIF}.`);
    for (const k of Object.keys(MINIMUM)) if (a.n[k] < MINIMUM[k]) l.push(`Il te faut au moins ${MINIMUM[k]} ${POSTE[k]} (${a.n[k]}).`);
    return l;
  }
  /* Les coupures, puis les rappels. Un joueur non exempté peut être réclamé au ballottage. */
  function terminer(S) {
    if (!actif(S) || S.camp.jour < JOURS) return { ok: false, raison: 'Le camp n’est pas terminé.' };
    const non = obstacles(S);
    if (non.length) return { ok: false, raison: non[0] };
    const c = S.camp, F = Fer(), garde = new Set(c.garde);
    const coupes = c.invites.filter(i => !garde.has(i) && S.P[i].t === S.me), rappels = c.invites.filter(i => garde.has(i) && S.P[i].t === -4);
    for (const i of coupes) {
      const p = S.P[i], note = moyenne(S, i), r = F.renvoyer(S, i);
      if (!r.ok) { c.bilan.push(`${nom(p)} reste : ${r.raison[0].toLowerCase()}${r.raison.slice(1)}`); continue; }
      c.bilan.push(r.reclame !== undefined ? `${nom(p)} est réclamé au ballottage par ${S.teams[r.reclame].city}.` : `${nom(p)} est retranché.`);
      if (note >= 7) { p.moral = borne((p.moral ?? 70) - 10, 0, 100); c.bilan.push(`${p.l} méritait sa place et le sait : son moral chute.`); }
    }
    for (const i of rappels) {
      const p = S.P[i], note = moyenne(S, i), r = F.rappeler(S, i);
      if (!r.ok) { c.bilan.push(`${nom(p)} ne monte pas : ${r.raison}`); continue; }
      c.bilan.push(`${nom(p)} perce la formation !`);
      p.moral = borne((p.moral ?? 70) + 8, 0, 100);
      if (p.age <= 22) S.fans = borne((S.fans ?? 55) + (note >= 7 ? 3 : 1), 0, 100);
    }
    // Les essais : un contrat d'un an pour ceux que tu gardes, merci et bonne chance aux autres
    for (const i of c.essais || []) {
      const p = S.P[i], C = Cont();
      if (p.t !== -1) continue;
      if (!garde.has(i)) { c.bilan.push(`${nom(p)} est libéré de son essai.`); continue; }
      const sal = Math.max(C.minimum(S.yr), Math.round(C.marche(S, p) * .85 / 25) * 25);
      if (C.espace(S, S.me) < sal) { c.bilan.push(`${nom(p)} repart : pas assez d’espace sous le plafond.`); continue; }
      C.engager(S, i, S.me, sal, 1); c.bilan.push(`${nom(p)} décroche un contrat à la fin de son essai.`);
    }
    // La forme du camp suit les joueurs en début de saison
    for (const i of c.invites) { const p = S.P[i], note = moyenne(S, i); if (p.t === S.me && note) p.fo = +borne((p.fo || 0) + (note - 6) * .25, -2.2, 2.2).toFixed(2); }
    if (!c.bilan.length) c.bilan.push('Aucun changement à la formation.');
    S.teams[S.me].L = Eng.autoLines(S, S.me);
    c.fini = true;
    return { ok: true, bilan: c.bilan };
  }
  return { JOURS, actif, ouvrir, avancer, basculer, conseil, apercu, obstacles, terminer, moyenne };
})();
if (typeof module !== 'undefined') module.exports = Camp;
