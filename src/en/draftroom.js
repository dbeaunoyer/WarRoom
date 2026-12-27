/* Fabriqué par outils/anglais.js à partir de src/draftroom.js : ne pas modifier ici. */
/* La salle de repêchage en direct : dossiers des espoirs, offres pour les choix, rumeurs. Aucun accès à la page. */
const Salle = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const D = typeof Repechage !== 'undefined' ? Repechage : require('./draft.js');

  // Hasard stable : le même joueur garde la même taille et les mêmes statistiques
  const alea = (p, sel) => { let h = 2166136261; for (const c of `${p.i}|${p.f}|${p.l}|${sel}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
  const entre = (p, sel, a, b) => Math.floor(a + alea(p, sel) * (b - a + 1));
  const CLUBS = [['Rouyn', 'Sherbrooke', 'Chicoutimi', 'Blainville', 'Victoriaville', 'Baie-Comeau'], ['London', 'Kitchener', 'Saskatoon', 'Kelowna', 'Oshawa'], ['Boston (college)', 'Michigan (college)', 'Fargo', 'Dubuque'], ['Tampere', 'Luleå', 'Plzeň', 'Zug', 'Mannheim']];
  const Q = () => typeof Entrevues !== 'undefined' ? Entrevues : require('./entrevues.js');
  const Sm = () => typeof Semaine !== 'undefined' ? Semaine : require('./semaine.js');
  // Ce qu'on raconte de lui, d'après son trait le plus marqué ; la rumeur se trompe une fois sur quatre
  function reputation(p) {
    const t = Eng.traits(p), k = Object.keys(t).sort((a, b) => Math.abs(t[b]) - Math.abs(t[a]))[0], bon = (t[k] >= 0) === (alea(p, 'car') < .75);
    return { texte: Q().REPUTATION[k][bon ? 0 : 1][entre(p, 'mot', 0, 1)], doute: !bon };
  }

  // Sa saison : la même ligne que dans son dossier junior. L'estimation ne sert qu'à un espoir sans passé
  const Pc = () => typeof Parcours !== 'undefined' ? Parcours : require('./parcours.js');
  function saison(p, S) {
    const l = S && p.t === -3 ? Pc().saisons(S, p, 1)[0] : null, x = l?.s;
    if (x) return p.p === 'G' ? `${Pc().arret(l).toFixed(3).replace('0.', '.')}, ${(x[3] / x[0]).toFixed(2)} GAA` : `${x[0]}-${x[1]}-${x[2]}-${x[1] + x[2]}`;
    const note = i => p.a[i] / 20;
    const pj = entre(p, 'pj', 40, 66);
    if (p.p === 'G') return `${(0.884 + (p.a[0] - 8) * .004 + alea(p, 'sv') * .012).toFixed(3).replace('0.', '.')}, ${(3.6 - (p.a[0] - 8) * .12 - alea(p, 'moy') * .3).toFixed(2)} GAA`;
    const rythme = Math.max(.15, (note(0) + note(1) + note(2) + note(3)) / 4 * 2.4 - .35) * (p.p === 'D' ? .7 : 1) * (.8 + alea(p, 'r') * .45), pts = Math.round(pj * rythme), b = Math.round(pts * (p.p === 'D' ? .25 : .3 + note(0) * .25));
    return `${pj}-${b}-${pts - b}-${pts}`;
  }

  // `S` : pour savoir ce que la semaine du repêchage a révélé
  function profil(p, S = null) {
    const pouces = p.p === 'D' ? entre(p, 'taille', 71, 77) : p.p === 'G' ? entre(p, 'taille', 72, 78) : entre(p, 'taille', 69, 76);
    const clubs = p.lieu === undefined ? CLUBS[p.region ?? 0] : [(typeof Depistage !== 'undefined' ? Depistage : require('./depistage.js')).LIEUX[p.lieu].ville];
    return { taille: `${Math.floor(pouces / 12)}-${pouces % 12}`, poids: Math.round(pouces * 2.55 + entre(p, 'poids', -4, 22) - 5), club: clubs[entre(p, 'club', 0, clubs.length - 1)], saison: saison(p, S), ...caractere(S, p), sante: S && Sm().teste(S, p.i) ? Sm().medic(p).texte.replace(/^.*healed\. /, '') : 'No medical data.' };
  }
  // Rencontré : ce que l'entrevue a donné. Sinon : la rumeur
  function caractere(S, p) {
    const e = S?.semaine?.an === S?.yr && S?.semaine ? Sm().resume(S, p.i) : null, r = reputation(p);
    return e ? { entrevue: `In the interview: ${e.texte.charAt(0).toLowerCase() + e.texte.slice(1)}.`, doute: e.ton === 'd' } : { entrevue: r.texte, doute: r.doute };
  }
  // Évaluation en fourchettes (sur 99) : plus le joueur a été vu, plus elles sont étroites
  function fourchettes(S, p) {
    const k = D.connu(S, p), flou = 1 - k, faux = D.erreur(S, p);
    return Eng.HAB[p.p === 'G' ? 'gardien' : 'patineur'].map(([famille, l]) => {
      const liste = l.map(([cle, nom]) => {
        const centre = Eng.hab(p, cle) + (alea(p, 'f' + cle) - .5) * 14 * flou + faux * .3, demi = 2 + flou * 9;
        return { nom, bas: Math.min(99, Math.max(25, Math.round(centre - demi))), haut: Math.max(25, Math.min(99, Math.round(centre + demi))) };
      });
      const moy = c => Math.round(liste.reduce((t, x) => t + x[c], 0) / liste.length);
      return { famille, bas: moy('bas'), haut: moy('haut'), liste };
    });
  }
  const visionnements = (S, p) => Math.round(D.connu(S, p) * 18);

  /* ---------- Échanger des choix pendant le repêchage ---------- */
  const rang = c => c === 1 ? '1st' : (v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(c);
  const du = (S, tour) => D.duTour(S, tour);
  const position = (S, c) => c.an === S.rep.an ? S.rep.tours.findIndex(t => t.ronde === c.ronde && t.orig === c.orig && (t.comp || 0) === (c.comp || 0)) : -1;
  // Barème : un choix vaut moins à mesure qu'on descend ; les choix futurs sont escomptés
  function cote(S, c) {
    const n = position(S, c);
    return n >= 0 ? 30 * Math.exp(-n / 13) + .4 : [13, 4.5, 2.2, 1.3, .9, .7, .5][c.ronde - 1] * Math.pow(.85, Math.max(0, c.an - S.rep.an - 1));
  }
  const nom = (S, c) => { const n = position(S, c); return n >= 0 ? `${rang(n + 1)} overall pick` : D.nomChoix(S, c).replace('Picks', 'choix'); };
  const somme = (S, ids) => ids.reduce((s, id) => s + cote(S, D.parId(S, id)), 0);
  // Les choix de l'équipe t encore à venir, sans celui qu'on convoite
  const libres = (S, t) => S.choix.filter(c => c.t === t && (position(S, c) > S.rep.n || c.an > S.rep.an));
  // Le plus petit lot (au plus trois choix, dont le premier disponible cette année) qui atteint la cible
  function lot(S, t, cible) {
    const a = libres(S, t).sort((x, y) => cote(S, y) - cote(S, x));
    const premier = a.filter(c => position(S, c) >= 0).sort((x, y) => position(S, x) - position(S, y))[0];
    if (!premier) return null;
    const ids = [premier.id];
    while (somme(S, ids) < cible && ids.length < 3) {
      const reste = a.filter(c => !ids.includes(c.id)), manque = cible - somme(S, ids);
      const x = reste.filter(c => cote(S, c) >= manque).pop() || reste[0];
      if (!x) break;
      ids.push(x.id);
    }
    return somme(S, ids) >= cible && somme(S, ids) <= cible * 1.6 ? ids : null;
  }
  /* Les offres reçues quand c'est à toi : au plus deux, tirées une seule fois par tour. */
  function offres(S) {
    const r = S.rep;
    if (!D.auTour(S)) return [];
    if (r.offres?.n === r.n) return r.offres.liste;
    const mien = du(S, r.tours[r.n]), liste = [];
    const chance = r.tours[r.n].ronde === 1 ? .75 : r.tours[r.n].ronde === 2 ? .35 : .1;
    for (const t of S.teams.map(x => x.id).filter(t => !Eng.humain(S, t)).sort(() => Math.random() - .5)) {
      if (liste.length >= 2 || Math.random() > chance) continue;
      const ids = lot(S, t, cote(S, mien) * (1 + Math.random() * .15));
      if (ids) liste.push({ t, donne: ids, relance: false });
    }
    r.offres = { n: r.n, liste };
    return liste;
  }
  function ceder(S, tour, vers) { const c = du(S, tour); c.t = vers; tour.t = vers; }
  function prendre(S, ids) {
    for (const id of ids) {
      const c = D.parId(S, id), n = position(S, c);
      c.t = S.me;
      if (n >= 0) S.rep.tours[n].t = S.me;
    }
  }
  function donner(S, ids, vers) { for (const id of ids) { const c = D.parId(S, id), n = position(S, c); c.t = vers; if (n >= 0) S.rep.tours[n].t = vers; } }
  // Un échange de choix entre au bilan du DG
  const archive = (S, de, recusJ, recusC, donnesJ, donnesC) => M().archiver(S, [[S.me, recusJ, recusC], [de, donnesJ, donnesC]], `${2026 + S.yr} draft`);
  const consigner = (S, de, donnes, ids) => (archive(S, de, [], ids.map(id => D.parId(S, id)), [], donnes), typeof Bilan !== 'undefined' ? Bilan : require('./bilan.js')).echange(S, { de, donnes: [], recus: [], choixDonnes: donnes, choixRecus: ids.map(id => D.parId(S, id)) });
  function accepter(S, k) {
    const o = offres(S)[k];
    if (!o || o.donne.some(id => D.parId(S, id).t !== o.t)) return false;
    consigner(S, o.t, [du(S, S.rep.tours[S.rep.n])], o.donne);
    ceder(S, S.rep.tours[S.rep.n], o.t); prendre(S, o.donne); S.rep.offres = null;
    return true;
  }
  // Exiger un choix de plus : une seule fois, et l'autre équipe peut se retirer
  function relancer(S, k) {
    const o = offres(S)[k];
    if (!o || o.relance) return { ok: false };
    const plus = libres(S, o.t).filter(c => !o.donne.includes(c.id)).sort((a, b) => cote(S, a) - cote(S, b)).find(c => cote(S, c) >= .5);
    if (plus && Math.random() < .55) { o.donne.push(plus.id); o.relance = true; return { ok: true, ajoute: true }; }
    offres(S).splice(k, 1);
    return { ok: true, ajoute: false };
  }
  const refuser = (S, k) => { offres(S).splice(k, 1); };
  /* Monter : acheter le choix de l'équipe au micro avec les tiens. null si c'est impossible. */
  function monter(S) {
    const r = S.rep;
    if (D.termine(S) || D.auTour(S) || (S.ligue && Eng.humain(S, r.tours[r.n].t))) return null;
    const tour = r.tours[r.n], cible = du(S, tour);
    // Certaines équipes tiennent à leur choix (stable pour un même tour)
    if (((r.n * 7919 + tour.t * 131 + r.an) % 10) < 3) return { refuse: true };
    const ids = lot(S, S.me, cote(S, cible) * 1.1);
    return ids ? { donne: ids } : null;
  }
  function confirmerMontee(S) {
    const m = monter(S);
    if (!m?.donne) return false;
    const tour = S.rep.tours[S.rep.n], eux = tour.t;
    consigner(S, eux, m.donne.map(id => D.parId(S, id)), [du(S, tour).id]);
    donner(S, m.donne, eux); ceder(S, tour, S.me);
    return true;
  }

  /* ---------- Proposer un échange pendant le repêchage ---------- */
  // Les joueurs sont ramenés au barème des choix (un choix de 1re ronde à venir vaut 13)
  const M = () => typeof Trade !== 'undefined' ? Trade : require('./trade.js');
  const coteJoueur = (S, p) => M().valeur(p, S) * 13 / 7;
  // Le choix au micro se négocie aussi, jusqu'à la dernière seconde
  const enJeu = (S, t) => { const r = S.rep, c = !D.termine(S) && r.tours[r.n].t === t ? du(S, r.tours[r.n]) : null; return c ? [c, ...libres(S, t)] : libres(S, t); };
  // Un club qui tient à son choix le cède seulement pour une offre bien plus forte
  const tient = (S, leur) => { const r = S.rep; if (D.termine(S)) return false; const x = r.tours[r.n]; return ((r.n * 7919 + x.t * 131 + r.an) % 10) < 3 && leur.choix.includes(du(S, x)?.id); };
  const choixOfferts = (S, t) => enJeu(S, t).sort((a, b) => cote(S, b) - cote(S, a));
  const joueursOfferts = (S, t) => Eng.roster(S, t).filter(p => p.k.an > 1).sort((a, b) => Eng.ovr(b) - Eng.ovr(a));
  const total = (S, c) => c.choix.reduce((s, id) => s + cote(S, D.parId(S, id)), 0) + c.joueurs.reduce((s, i) => s + coteJoueur(S, S.P[i]), 0);
  // Ce que l'autre DG exige : 10 % de plus que ce qu'il cède
  // Des choix contre des choix : le barème. Dès qu'un joueur est dans l'échange, il le juge comme à la table d'échange
  const interet = (S, mien, leur, vers) => {
    if (!total(S, leur)) return 0;
    const garde = tient(S, leur) ? 1.4 : 1.1, simple = total(S, mien) / (total(S, leur) * garde);
    if (vers == null || !(mien.joueurs.length + leur.joueurs.length)) return simple;
    const j = l => l.map(i => S.P[i]), c = l => l.map(id => D.parId(S, id)), v = M().peserPour(S, vers, { miens: j(mien.joueurs), leurs: j(leur.joueurs), cm: c(mien.choix), cl: c(leur.choix) });
    return v.ju ? Math.min(simple * 1.15, v.offert / (v.demande * (garde + v.ju.ecart))) : 0;
  };
  function proposer(S, vers, mien, leur) {
    const C = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
    const non = raison => ({ ok: false, raison });
    if (D.termine(S)) return non('The draft is over.');
    if (S.ligue && Eng.humain(S, vers)) return non('At the draft, trades between GMs aren’t offered yet.');
    if (vers === S.me || !(mien.choix.length + mien.joueurs.length) || !(leur.choix.length + leur.joueurs.length)) return non('Each side must offer a player or a pick.');
    const aux = (c, t) => c.choix.every(id => enJeu(S, t).some(x => x.id === id)) && c.joueurs.every(i => S.P[i].t === t && S.P[i].k.an > 1);
    if (!aux(mien, S.me) || !aux(leur, vers)) return non('One of the pieces is no longer available.');
    for (const [c, t] of [[mien, vers], [leur, S.me]]) for (const i of c.joueurs) if (M().refuseClause(S, S.P[i], t)) return non(`${S.P[i].f} ${S.P[i].l} refuses to waive his clause.`);
    const paie = c => c.joueurs.reduce((s, i) => s + C.coup(S.P[i]), 0);
    for (const [t, recu, cede] of [[S.me, leur, mien], [vers, mien, leur]]) {
      if (recu.joueurs.length && C.marge(S, t) + paie(cede) - paie(recu) < 0) return non(t === S.me ? 'You’d go over the cap.' : 'They’d go over the cap.');
      if (recu.joueurs.length && C.compter(S, t, [...Eng.roster(S, t).filter(p => !cede.joueurs.includes(p.i)), ...recu.joueurs.map(i => S.P[i])]) > Math.max(C.places(S, t), C.limiteEffectif(S))) return non(t === S.me ? 'Your roster would be too big.' : 'Their roster would be too big.');
    }
    const r = interet(S, mien, leur, vers);
    if (r < 1) return non(tient(S, leur) ? 'We’re attached to that pick. It would take a much stronger offer.' : r < .7 ? 'We’re a long way off.' : 'It’s close. Add something and we have a deal.');
    const Re = typeof Reaction !== 'undefined' ? Reaction : require('./reaction.js'), choix = (c, t) => c.choix.map(id => enJeu(S, t).find(x => x.id === id));
    archive(S, vers, leur.joueurs.map(i => S.P[i]), choix(leur, vers), mien.joueurs.map(i => S.P[i]), choix(mien, S.me));
    Re.echange(S, { de: vers, donnes: mien.joueurs.map(i => S.P[i]), recus: leur.joueurs.map(i => S.P[i]), choixDonnes: choix(mien, S.me), choixRecus: choix(leur, vers) });
    donner(S, mien.choix, vers); prendre(S, leur.choix);
    for (const i of mien.joueurs) M().changer(S, S.P[i], vers);
    for (const i of leur.joueurs) M().changer(S, S.P[i], S.me);
    for (const t of [S.me, vers]) S.teams[t].L = Eng.autoLines(S, t);
    if (S.rep.offres) S.rep.offres = null;
    return { ok: true };
  }

  /* ---------- Le téléphone sonne pendant ton choix ---------- */
  const Ca = () => typeof Carriere !== 'undefined' ? Carriere : require('./carriere.js');
  const RINGS = [.8, .45, .25];
  // Un appel au plus par tour ; `reste` est la seconde du chrono où il sonne
  function preparerAppel(S) {
    const r = S.rep;
    if (S.ligue || !D.auTour(S) || r.appel?.n === r.n) return null;
    const tour = r.tours[r.n], base = { n: r.n };
    r.appel = base;
    if (Math.random() > (RINGS[tour.ronde - 1] || 0)) return null;
    const cible = cote(S, du(S, tour)), deja = offres(S).map(o => o.t), rangs = D.disponibles(S).length;
    for (const t of S.teams.map(x => x.id).filter(t => !Eng.humain(S, t) && !deja.includes(t)).sort(() => Math.random() - .5)) {
      let donne = lot(S, t, cible * (1.05 + Math.random() * .2)), joueur = null;
      // Parfois, un joueur et un choix plus tardif au lieu de choix seulement
      if (Math.random() < .4) {
        const premier = libres(S, t).filter(c => position(S, c) > r.n && cote(S, c) < cible * .9).sort((a, b) => cote(S, b) - cote(S, a))[0];
        const p = premier && joueursOfferts(S, t).find(p => { const v = coteJoueur(S, p) + cote(S, premier); return p.k.cl !== 'NMC' && v >= cible * .98 && v <= cible * 1.35 && !M().refuseClause(S, p, S.me); });
        if (p) { donne = [premier.id]; joueur = p.i; }
      }
      if (!donne || !rangs) continue;
      const l = S.rep.classe.map(i => S.P[i]).filter(p => p.droits === undefined).sort((a, b) => D.central(b) - D.central(a)), vise = l[Math.floor(Math.random() * Math.min(4, l.length))].i;
      Object.assign(base, { t, donne, joueur, vise, reste: 165 - Math.floor(Math.random() * 90), etat: 'attente', dits: [], ajoute: false });
      return base;
    }
    return null;
  }
  const appelActif = S => { const a = S.rep?.appel; return a?.t !== undefined && a.n === S.rep.n && D.auTour(S) && a.etat !== 'fini' ? a : null; };
  const contenu = (S, a) => [...(a.joueur != null ? [`${S.P[a.joueur].f} ${S.P[a.joueur].l}`] : []), ...a.donne.map(id => `my ${nom(S, D.parId(S, id))}`)];
  /* Ma réplique au bout du fil : qui, plus, oui, non */
  function repondreAppel(S, quoi) {
    const a = appelActif(S); if (!a) return { fini: true, texte: 'He hung up.' };
    const dire = (moi, lui) => { a.dits.push(['moi', moi], ['lui', lui]); return { texte: lui }; };
    if (quoi === 'qui') {
      a.demande = true;
      // Une bonne relation délie les langues ; sinon il lance un autre nom
      const franc = Math.random() < .6 + Ca().relation(S, a.t) * 2, autres = D.disponibles(S).slice(0, 8).filter(p => p.i !== a.vise), p = franc ? S.P[a.vise] : autres[Math.floor(Math.random() * autres.length)] || S.P[a.vise];
      a.dit = p.i;
      return dire('Who are you moving up for?', `Between you and me: ${p.f} ${p.l}. Make up your mind fast.`);
    }
    if (quoi === 'plus') {
      a.pousse = true;
      const plus = libres(S, a.t).filter(c => !a.donne.includes(c.id)).sort((x, y) => cote(S, x) - cote(S, y)).find(c => cote(S, c) >= .5);
      if (plus && Math.random() < .5) { a.donne.push(plus.id); return dire('I need more.', `All right, I’ll add my ${nom(S, plus)}. That’s my last offer.`); }
      if (Math.random() < .5) return dire('I need more.', 'No. It’s that or nothing, and the clock is running for you, not for me.');
      a.etat = 'fini'; return { fini: true, texte: 'Too greedy. The line went dead.' };
    }
    if (quoi === 'oui') {
      const r = S.rep, n = r.n;
      if (a.donne.some(id => D.parId(S, id).t !== a.t) || (a.joueur != null && S.P[a.joueur].t !== a.t)) { a.etat = 'fini'; return { fini: true, texte: 'The offer no longer stands.' }; }
      if (a.joueur != null) {
        const C = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js'), p = S.P[a.joueur];
        if (C.marge(S, S.me) < C.coup(p)) return dire('Deal.', `You don’t have the cap space for ${p.l}. Too bad.`);
        if (C.compter(S, S.me, [...Eng.roster(S, S.me), p]) > Math.max(C.places(S, S.me), C.limiteEffectif(S))) return dire('Deal.', 'Your roster is full, you can’t take him.');
      }
      a.etat = 'fini';
      if (a.joueur != null) archive(S, a.t, [S.P[a.joueur]], a.donne.map(id => D.parId(S, id)), [], [du(S, r.tours[n])]);
      // Un simple changement de rang ne soulève pas la foule ; un joueur, oui
      if (a.joueur == null) consigner(S, a.t, [du(S, r.tours[n])], a.donne);
      else (typeof Reaction !== 'undefined' ? Reaction : require('./reaction.js')).echange(S, { de: a.t, donnes: [], recus: [S.P[a.joueur]], choixDonnes: [du(S, r.tours[n])], choixRecus: a.donne.map(id => D.parId(S, id)) });
      ceder(S, r.tours[n], a.t); prendre(S, a.donne);
      if (a.joueur != null) { M().changer(S, S.P[a.joueur], S.me); for (const t of [S.me, a.t]) S.teams[t].L = Eng.autoLines(S, t); }
      // Il est monté pour quelqu'un : il le prend
      if (S.piste) { S.piste.vise[n] = a.vise; S.piste.force = n; }
      r.offres = null;
      return { fini: true, conclu: true, texte: `Deal done with ${S.teams[a.t].city}.` };
    }
    a.etat = 'fini'; if (quoi === 'ignore') Ca().toucher(S, a.t, -.015);
    return { fini: true, texte: quoi === 'ignore' ? 'You let it ring.' : 'You keep your pick.' };
  }

  /* ---------- Ambiance ---------- */
  // Chaque dépisteur défend son favori parmi les dix premiers de ta liste
  function table(S) {
    const top = D.disponibles(S).slice(0, 10);
    if (!top.length) return [];
    const avis = [['Director of scouting', `“On my list, ${top[0].f} ${top[0].l} comes out on top.”`, top[0].i]];
    [...(S.scouts || [])].sort((a, b) => (b.oeil || 1) - (a.oeil || 1)).slice(0, 3).forEach(s => {
      const choix = top.map(p => [p, D.rapport(S, p).avis.find(a => a.nom === s.nom)]).filter(x => x[1]).sort((a, b) => b[1].vu - a[1].vu)[0];
      if (choix) avis.push([s.nom, `“${choix[0].f} ${choix[0].l}. ${choix[1].texte}”`, choix[0].i]);
    });
    return avis;
  }
  const POSTES = { F: 'forwards', D: 'defensemen', G: 'a goalie' };
  function rumeurs(S) {
    const r = S.rep;
    if (D.termine(S)) return [];
    const suivants = r.tours.slice(r.n, r.n + 6).filter(t => !Eng.humain(S, t.t)), l = (typeof Bruit !== 'undefined' ? Bruit : require('./bruit.js')).dits(S).map(x => `${S.teams[x.t].city} (picking ${rang(x.n)}) would be very tempted by ${S.P[x.i].l}.`);
    const faible = t => ['F', 'D', 'G'].map(c => { const a = Eng.roster(S, t).filter(p => Eng.cat(p) === c).sort((x, y) => Eng.ovr(y) - Eng.ovr(x)).slice(0, c === 'F' ? 9 : c === 'D' ? 6 : 1); return [c, a.reduce((s, p) => s + Eng.ovr(p), 0) / a.length]; }).sort((a, b) => a[1] - b[1])[0][0];
    if (suivants[0]) l.push(`${S.teams[suivants[0].t].city} is mostly looking for ${POSTES[faible(suivants[0].t)]}.`);
    const monte = suivants[1 + r.n % 3];
    if (monte) l.push(`${S.teams[monte.t].city} would like to move up a few spots.`);
    const vise = D.disponibles(S)[r.n % 3];
    if (vise) l.push(`At least two teams have ${vise.l} very high on their list.`);
    return l;
  }

  return { saison, preparerAppel, appelActif, contenu, repondreAppel, reputation, proposer, interet, choixOfferts, joueursOfferts, profil, fourchettes, visionnements, offres, accepter, relancer, refuser, monter, confirmerMontee, table, rumeurs, nom, position, somme };
})();
if (typeof module !== 'undefined') module.exports = Salle;
