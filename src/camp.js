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
    // En ligue, trois se présentent d'eux-mêmes ; seul, le DG choisit qui il invite
    const libres = S.P.filter(p => p.t === -1 && p.k && p.age >= 29 && !p.inj && Eng.ovr(p) >= 66 && Eng.ovr(p) <= 78).sort(() => R() - .5), essais = S.ligue ? libres.slice(0, 3).map(p => p.i) : [];
    S.camp = { yr: S.yr, jour: 0, fini: false, invites: [...l, ...essais], essais, garde: l.filter(i => S.P[i].t === S.me), notes: {}, fil: [], bilan: [] };
    if (!S.ligue) S.camp.cand = candidats(S, libres);
    return S.camp;
  }
  /* ---------- Les invitations : des vétérans sans contrat, qui veulent un vrai rôle ---------- */
  const MAX_ESSAIS = 3;
  // Le rôle qu'il aurait chez toi, selon ceux qui sont devant lui à sa position
  function role(S, p) {
    const c = Eng.cat(p), devant = Eng.roster(S, S.me).filter(x => Eng.cat(x) === c && !x.inj && Eng.ovr(x) >= Eng.ovr(p)).length;
    if (c === 'G') return devant < 2 ? devant ? 'vise le poste d’adjoint' : 'vise le poste de partant' : null;
    if (c === 'D') return devant < 6 ? `vise ta ${devant < 2 ? '1re' : devant < 4 ? '2e' : '3e'} paire` : devant < 7 ? 'accepte d’être réserviste' : null;
    return devant < 12 ? `vise ton ${devant < 3 ? '1er' : `${Math.floor(devant / 3) + 1}e`} trio` : devant < 14 ? 'accepte d’être réserviste' : null;
  }
  function reponse(S, p) {
    const x = role(S, p), n = (Math.imul(p.i + 1, 2654435761) >>> 0) % 97 % 10;
    if (!x) return ['non', n < 5 ? 'trop de monde devant lui' : 'ne jouerait pas assez'];
    if (Eng.ovr(p) >= 76 && n < 3) return ['non', 'veut un contrat garanti'];
    if (n >= 6) return ['peut', n % 2 ? '2 clubs l’invitent aussi' : 'un autre club l’invite'];
    return ['oui', x];
  }
  function candidats(S, libres) {
    const l = [], tri = libres.map(p => [p, reponse(S, p)]).sort((a, b) => Eng.ovr(b[0]) - Eng.ovr(a[0]));
    const prendre = (cat, n) => tri.filter(([p, r]) => Eng.cat(p) === cat && r[0] !== 'non').slice(0, n).forEach(x => l.push(x));
    prendre('F', 4); prendre('D', 2); prendre('G', 1); tri.filter(([, r]) => r[0] === 'non').sort((a, b) => Eng.ovr(b[0]) - Eng.ovr(a[0])).slice(0, 1).forEach(x => l.push(x));
    return l.map(([p, [etat, mot]]) => ({ i: p.i, etat, mot }));
  }
  function inviter(S, i, tirage = R()) {
    const c = S.camp, x = actif(S) && c.jour === 0 && c.cand?.find(x => x.i === i);
    if (!x) return { ok: false, raison: 'Le camp est déjà commencé.' };
    if (c.essais.includes(i)) { for (const k of ['essais', 'invites', 'garde']) c[k] = c[k].filter(j => j !== i); return { ok: true, retire: true }; }
    if (x.etat === 'non') return { ok: false, raison: 'Il a déjà dit non.' };
    if (c.essais.length >= MAX_ESSAIS) return { ok: false, raison: `${MAX_ESSAIS} invités au plus. Retire quelqu’un d’abord.` };
    // Celui qui hésite se décide quand tu l'appelles
    if (x.etat === 'peut') { if (tirage < .45) { x.etat = 'non'; x.mot = 'a choisi un autre camp'; return { ok: true, refus: true }; } x.etat = 'oui'; x.mot = role(S, S.P[i]) || 'veut faire ses preuves'; }
    c.essais.push(i); c.invites.push(i); return { ok: true };
  }
  // Ce qu'il demande à la fin : un bon camp fait monter son prix
  function prix(S, i) { const C = Cont(), n = moyenne(S, i); return Math.max(C.minimum(S.yr), Math.round(C.marche(S, S.P[i]) * (.85 + (n === null ? 0 : borne((n - 6) * .12, -.1, .35))) / 25) * 25); }
  // Un essai trop bon attire les autres : un club à court à sa position peut le signer avant toi
  function vol(S) {
    const c = S.camp, C = Cont();
    for (const i of c.essais) {
      const p = S.P[i], k = Eng.cat(p), n = moyenne(S, i); if (p.t !== -1 || p.inj || n < 7.5 || R() > .22) continue;
      const club = S.teams.filter(t => !Eng.humain(S, t.id) && Eng.roster(S, t.id).length < C.MAX_EFFECTIF && C.espace(S, t.id) >= C.marche(S, p) && C.contrats(S, t.id) < C.MAX_CONTRATS).sort((a, b) => Eng.roster(S, a.id).filter(x => Eng.cat(x) === k).length - Eng.roster(S, b.id).filter(x => Eng.cat(x) === k).length)[0];
      if (!club) continue;
      C.engager(S, i, club.id, C.marche(S, p), 1);
      for (const x of ['essais', 'invites', 'garde']) c[x] = c[x].filter(j => j !== i);
      c.fil.unshift({ j: c.jour, texte: `${club.city} signe ${nom(p)} avant toi : son camp n’est pas passé inaperçu.` });
      return;
    }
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
    if (c.jour === JOURS && c.cand) vol(S);
    // Le camp fait parfois une victime
    if (notes.length && R() < .12) { const p = pick(notes.filter(x => c.invites.includes(x[0].i)))[0]; p.inj = 5 + Math.floor(R() * 15); p.iw = 'élongation à l’aine'; c.fil.unshift({ j: c.jour, texte: `${nom(p)} se blesse au camp (${p.inj} jours).` }); }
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
      const sal = prix(S, i);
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
  return { JOURS, MAX_ESSAIS, inviter, prix, role, actif, ouvrir, avancer, basculer, conseil, apercu, obstacles, terminer, moyenne };
})();
if (typeof module !== 'undefined') module.exports = Camp;
