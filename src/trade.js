/* Les échanges : les autres équipes font des offres, un joueur contre un joueur.
   Aucun accès à la page. */
const Trade = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const D = typeof Repechage !== 'undefined' ? Repechage : require('./draft.js');
  const V = typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js');
  const B = typeof Coulisses !== 'undefined' ? Coulisses : require('./backstage.js');
  const F = typeof Ferme !== 'undefined' ? Ferme : require('./farm.js');
  const Presse = typeof News !== 'undefined' ? News : require('./news.js');
  const C = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
  const A = typeof Ambiance !== 'undefined' ? Ambiance : require('./ambiance.js');
  const Rec = typeof Recits !== 'undefined' ? Recits : require('./recits.js');
  const G = typeof Gestion !== 'undefined' ? Gestion : require('./gestion.js');
  const Pz = typeof Pause !== 'undefined' ? Pause : require('./pause.js');
  const R = Math.random, pick = a => a[Math.floor(R() * a.length)];
  const DUREE = 12, MAX = 3, REPOS = 30;

  const talent = p => Math.exp((Eng.ovr(p) - 60) / 9) * (p.age <= 23 ? 1.2 : p.age <= 29 ? 1 : p.age <= 32 ? .85 : .65)
    * (p.p === 'D' && p.h === 'D' ? 1.08 : 1) // les défenseurs droitiers sont rares
    * (p.age < 28 ? 1 + Math.max(0, (p.pot || 0) - Eng.ovr(p)) * .02 : 1); // un jeune avec de la marge vaut plus
  // Un contrat avantageux rend le joueur plus intéressant, un contrat trop lourd moins (S et retenue facultatifs)
  const valeur = (p, S, pct = 0) => {
    if (p.rt?.hors) return .01; // sa carrière est finie : seul son contrat reste
    if (!p.k || !S) return talent(p);
    const paie = C.coup(p) * (100 - pct) / 100;
    return talent(p) * Math.min(1.3, Math.max(.7, Math.sqrt(C.marche(S, p) / Math.max(1, paie))));
  };
  const nom = p => `${p.f} ${p.l}`;
  const DG = () => typeof Carriere !== 'undefined' ? Carriere : require('./carriere.js');
  // La date limite tombe aux cinq septièmes du calendrier
  const limite = S => Math.round(S.sched.length * .81);
  // On échange aussi à la saison morte ; le marché ferme à la date limite et pendant les séries
  const ouvert = S => S.ph === 'intersaison' || (S.ph === 'season' && S.r < limite(S) && !(S.dl?.yr === S.yr && S.dl.fini));
  // Pendant le gel des Fêtes, rien ne se conclut, mais les offres attendent
  const actif = S => ouvert(S) && !Eng.gel(S);
  const fermeture = S => !ouvert(S) ? 'La date limite des échanges est passée.' : Eng.gel(S) ? 'Gel des Fêtes : aucun échange du 20 au 27 décembre.' : null;
  const offres = S => (S.offres ||= []);
  // Chaque équipe doit garder de quoi aligner 12 attaquants, 6 défenseurs et 2 gardiens, avec une marge.
  // Chaque équipe doit garder de quoi aligner 12 attaquants, 6 défenseurs et 2 gardiens, avec une marge.
  const viable = (S, t, sort, entre) => {
    const r = Eng.roster(S, t).filter(p => p !== sort).concat(entre || []), n = c => r.filter(p => Eng.cat(p) === c).length;
    return (!sort || (S.ph === 'intersaison' && t === S.me) || (n('F') >= 12 && n('D') >= 6 && n('G') >= 2)) && (!entre || C.compter(S, t, r.filter(p => !p.urg || p === entre)) <= C.limiteEffectif(S));
  };
  const echangeable = (S, p) => p.ech === undefined || S.d - p.ech >= REPOS;
  const J = (S, i) => i === null || i === undefined ? null : S.P[i];
  const X = (S, id) => id === null || id === undefined ? null : D.parId(S, id);
  // Une offre : veut / cm = mon joueur et mon choix ; donne / cl = les leurs
  // Une offre entre DG à plusieurs éléments porte son lot complet, vu par celui qui la reçoit
  const table = o => ({ t: o.de, miens: o.lot.miens, leurs: o.lot.leurs, cm: o.lot.cm, cl: o.lot.cl, ret: {}, tiers: null });
  const valide = (S, o) => {
    if (o.lot) return !evaluer(S, table(o)).raison;
    const mien = J(S, o.veut), leur = J(S, o.donne), cm = X(S, o.cm), cl = X(S, o.cl);
    return (!mien || mien.t === S.me) && (!leur || leur.t === o.de) && (o.cm == null || cm?.t === S.me) && (o.cl == null || cl?.t === o.de)
      && viable(S, S.me, mien, leur) && viable(S, o.de, leur, mien) && sousPlafond(S, mien, leur, o.ret || SANS, o.de);
  };
  const SANS = { mien: 0, leur: 0 };
  /* ---------- Le contexte : qui achète, qui vend, et pourquoi ---------- */
  const SITUATIONS = { acheteur: 'Acheteur', vendeur: 'Vendeur', indecis: 'Indécis' };
  function situation(S, t) {
    const rang = Eng.table(S).findIndex(x => x.t === t), plan = DG().planDe(S, t);
    if (S.ph === 'season' && S.r >= 25) return rang < 8 || (plan === 'course' && rang < 16) ? 'acheteur' : rang >= 22 || (plan === 'reconstruction' && rang >= 12) ? 'vendeur' : 'indecis';
    // Tôt dans la saison, le plan domine, sauf si le classement le dément déjà
    if (S.ph === 'season' && S.r >= 12 && plan === 'course' && rang >= 24) return 'indecis';
    return plan === 'course' ? 'acheteur' : plan === 'reconstruction' ? 'vendeur' : 'indecis';
  }
  // Un gardien partant à l'infirmerie, ou presque plus de place sous le plafond
  function urgence(S, t) {
    const g = Eng.roster(S, t).filter(p => p.p === 'G').sort((a, b) => Eng.ovr(b) - Eng.ovr(a)).slice(0, 2);
    return { gardien: g.some(p => p.inj >= 10), plafond: C.espace(S, t) < 800 };
  }
  // Un DG dont le club déçoit beaucoup joue son poste : il force les choses
  function sellette(S, t) {
    const prevu = (S.pred || []).indexOf(t);
    return S.ph === 'season' && S.r > 30 && prevu >= 0 && Eng.table(S).findIndex(x => x.t === t) - prevu >= 10;
  }
  // Un salaire bien au-dessus du marché, pour des années : personne n'en veut gratuitement
  function boulet(S, p) {
    if (!p.k?.an) return 0;
    const trop = C.coup(p) - C.marche(S, p) * 1.3;
    return trop > 0 ? trop / 1000 * Math.min(4, p.k.an) * .5 : 0;
  }
  /* La relève qu'un club protège : ses deux meilleurs espoirs de 22 ans et moins, un seul s'il vise la coupe */
  const intouchables = (S, t) => S.P.filter(p => (p.t === t || (p.t === -4 && p.ferme === t)) && p.age <= 22 && (p.pot || 0) >= 78).map(p => [p, DG().potVu(S, t, p)]).filter(x => x[1] >= 84).sort((a, b) => b[1] - a[1] || a[0].i - b[0].i).map(x => x[0]).slice(0, DG().planDe(S, t) === 'course' ? 1 : 2);
  // Ce qui reste d'un joueur blessé : une petite blessure ne change rien
  function absence(S, p) {
    if (!(p.inj >= 21)) return 1;
    const jours = S.ph === 'season' ? Math.max(20, (82 - S.r) * 2.2) : 0;
    return jours && p.k?.an === 1 && !p.k.prol && p.age >= 27 ? Math.max(.08, 1 - p.inj / jours) : Math.max(.6, .95 - p.inj / 700);
  }
  // Un long contrat lourd, quand l'argent des prochaines années est déjà promis
  const pese2 = (S, t, p) => p.k?.an >= 3 && C.coup(p) > 3000 ? C.serre(S, t) : 0;
  /* La valeur d'un joueur aux yeux d'un club : recoit = il l'obtiendrait, sinon il le céderait */
  function vuPar(S, t, p, recoit) {
    let m = 1; const motifs = [];
    if (!S.teams[t] || Eng.humain(S, t)) return { m, motifs };
    const sit = situation(S, t), u = urgence(S, t), location = S.ph === 'season' && p.k?.an === 1 && !p.k.prol, proche = S.ph === 'season' ? Math.min(1, S.r / limite(S)) : 0, note = Eng.ovr(p), vu = DG().potVu(S, t, p);
    const pese = (x, texte) => { m *= x; if (texte) motifs.push({ x, texte }); };
    // L'opinion de ses dépisteurs, qui n'est pas toujours la bonne
    if (p.age < 28 && p.pot) {
      const marge = x => 1 + Math.max(0, x - note) * .02, r = marge(vu) / marge(p.pot);
      pese(r, r >= 1.05 ? (recoit ? `Nos dépisteurs adorent ${p.l} : ils le voient plus haut que bien du monde.` : `Chez nous, on est convaincus que ${p.l} va devenir bien meilleur.`) : r <= .95 && recoit ? `Nos dépisteurs ne croient pas beaucoup en ${p.l}.` : '');
    }
    if (recoit) {
      // Un contrat qui finit en juin : bon à prendre pour gagner tout de suite, mais personne ne paie comme s'il restait
      if (location && p.age >= 27) { if (sit === 'acheteur' && note >= 70) pese(.84 + .2 * proche, 'Une location comme lui nous aide à gagner maintenant.'); else if (sit !== 'vendeur' && note >= 65) pese(.78, `Le contrat de ${p.l} finit en juin : il pourrait partir pour rien.`); }
      if (sit === 'acheteur' && Eng.cat(p) === besoin(S, t).c) pese(1.08, `Il comble notre besoin : il nous faut ${besoin(S, t).quoi}.`);
      if (sit === 'vendeur' && (p.age >= 30 || (location && p.age >= 27))) pese(.75, 'On reconstruit : un vétéran ne nous sert à rien.');
      if (sit === 'vendeur' && p.age <= 24) pese(1.1, 'Les jeunes comme lui nous intéressent beaucoup.');
      if (u.gardien && p.p === 'G') pese(1.2, 'Notre gardien est blessé : on a besoin d’aide tout de suite.');
      if (u.plafond && p.k?.an && C.coup(p) > 3000) pese(.85, 'On n’a presque plus de place sous le plafond.');
      else { const k = pese2(S, t, p); if (k) pese(.9, `On a déjà ${Math.round(C.engage(S, t, k) * 100)} % du plafond d’engagé ${k === 1 ? 'l’an prochain' : 'dans deux ans'} : son contrat est trop long.`); }
    } else {
      if (sit === 'vendeur' && location && p.age >= 27) pese(S.dl?.yr === S.yr && S.dl.h >= 13 ? .76 : .86);
      if (sit === 'vendeur' && p.age >= 31) pese(.9);
      if (p.age <= 22 && vu >= 84 && intouchables(S, t).includes(p)) pese(1.18, `${p.l} est l’avenir du club : il ne bouge pas, sauf pour une offre folle.`);
      else if (sit === 'vendeur' && p.age <= 24 && vu - note >= 5) pese(1.15, 'On ne cède pas notre relève.');
      if (sit === 'acheteur' && location && note >= 72) pese(1.15, 'On veut gagner cette année : on ne s’affaiblit pas.');
      if (sit === 'acheteur' && p.age >= 28 && note >= 78) pese(1.08, 'Il fait partie de notre noyau.');
      if (u.plafond && p.k?.an && C.coup(p) > 3000) pese(.9);
      else if (p.age >= 27 && pese2(S, t, p)) pese(.94);
      if (p.demande) pese(.87);
    }
    const bruit = (typeof Bruit !== 'undefined' ? Bruit : require('./bruit.js')).effet(S, t, p, recoit);
    if (bruit.x !== 1) pese(bruit.x, bruit.texte);
    return { m: Math.max(.72, Math.min(1.22, m)), motifs };
  }
  // Les choix de repêchage : un vendeur les collectionne, un acheteur les dépense
  const choixVu = (S, t, recoit) => Eng.humain(S, t) ? 1 : { vendeur: recoit ? 1.12 : 1.1, acheteur: recoit ? .9 : .92, indecis: 1 }[situation(S, t)];
  // Les droits d'un espoir : chaque club se fie à ses propres dépisteurs, et protège ses meilleurs
  function vuChoix(S, t, c, recoit) {
    const m = choixVu(S, t, recoit); if (c.droit === undefined || Eng.humain(S, t)) return m;
    const p = S.P[c.droit], vu = DG().potVu(S, t, p);
    return m * Math.max(.75, Math.min(1.3, D.valeurEspoir(S, p, vu) / D.valeurEspoir(S, p))) * (!recoit && vu >= 80 && !p.refus ? 1.15 : 1);
  }
  // Ce qui durcit ou adoucit un DG en tant que personne
  function humeurContexte(S, t, cible) {
    if (Eng.humain(S, t)) return { x: 0, motifs: [] };
    let x = 0; const motifs = [];
    if (S.rancunes?.[t] >= S.yr - 1) { x += .06; motifs.push({ x: 1.06, texte: 'La dernière fois, vous avez eu le meilleur. On se méfie.' }); }
    if (t >> 3 === S.me >> 3) { x += .04; motifs.push({ x: 1.04, texte: 'Entre rivaux de division, ça se paie plus cher.' }); }
    if (sellette(S, t) && cible && Eng.ovr(cible) >= 75) x -= .06;
    return { x, motifs };
  }
  // Valeur d'un côté de l'échange
  const cote = (S, i, id, pct = 0) => (J(S, i) ? valeur(S.P[i], S, pct) : 0) + (X(S, id) ? D.valeur(S, X(S, id)) : 0);

  // Un joueur avec clause n'accepte que certaines destinations
  function refuseClause(S, p, vers) {
    const cl = p.k?.cl;
    if (!cl || p.leve === S.yr) return false;
    if (cl === 'M-NTC') return (p.k.liste || []).includes(vers);
    const rang = Eng.table(S).map(x => x.t);
    return !S.r || rang.indexOf(vers) > rang.indexOf(p.t);
  }
  // La raison tient dans la phrase quand il en a donné une
  const nonClause = (S, p, vers) => { const x = C.pourquoi(S, p, vers); return x ? ` (${x})` : ''; };
  // Masse salariale après l'échange. ret = { mien: % retenu par moi, leur: % retenu par l'autre }
  function sousPlafond(S, mien, leur, ret, de = leur?.t) {
    const apres = (t, sort, pctSort, entre, pctEntre) => C.marge(S, t) + (sort ? C.coup(sort) * (100 - pctSort) / 100 : 0) - (entre ? C.coup(entre) * (100 - pctEntre) / 100 : 0);
    // Une équipe qui ne reçoit aucun joueur ne peut pas dépasser le plafond
    return (!leur || apres(S.me, mien, ret.mien, leur, ret.leur) >= 0) && (!mien || de === undefined || apres(de, leur, ret.leur, mien, ret.mien) >= 0);
  }
  const retenus = (S, t) => S.P.filter(p => p.k && p.t >= -1 && p.k.ret.some(x => x.t === t)).length;
  const retenir = (S, p, t, pct) => C.retenir(S, p, t, pct), bloquee = (S, p) => C.retenueBloquee(S, p);

  // Un DG reste un humain : une fois sur vingt, il se trompe pour vrai, et l'impulsif deux fois plus souvent. C'est là qu'on fait un vol
  const gaffe = (S, t) => R() < (DG().assurer(S).dgs[t]?.style === 'impulsif' ? .1 : .05);
  // Entre clubs, chacun regarde ce que l'échange change selon son plan
  function content(S, t, recu, cede, choixR, choixC, erreur) {
    const v = (p, r) => p ? valeur(p, S) * vuPar(S, t, p, r).m : 0, c = (x, r) => x ? D.valeur(S, x) * choixVu(S, t, r) : 0, plan = DG().planDe(S, t);
    if (v(recu, true) + c(choixR, true) < (v(cede, false) + c(choixC, false)) * (erreur ? .75 : .9)) return false;
    if (erreur || !recu || !cede) return true;
    if (plan === 'reconstruction' && recu.age >= 30 && recu.age - cede.age >= 3) return false;
    return !(plan === 'course' && Eng.ovr(cede) - Eng.ovr(recu) >= 4 && !urgence(S, t).plafond);
  }
  /* L'équipe `de` offre des joueurs ou des choix contre `veut`, de valeur comparable (de 82 % à 112 %). */
  // bande : ce que l'autre club est prêt à offrir par rapport à la valeur du joueur
  function proposer(S, veut, de, encore, bande = [.82, 1.12]) {
    C.assurer(S); D.assurer(S); if (durete(S)) bande = bande.map(x => x * (1 - durete(S)));
    if (!actif(S) || offres(S).filter(o => !o.contre).length >= MAX + (encore ? (S.bloc || []).length : 0)) return null;
    const pris = new Set(offres(S).flatMap(o => [o.veut, o.donne])), prisChoix = new Set(offres(S).map(o => o.cl));
    const miens = Eng.roster(S, S.me).filter(p => echangeable(S, p) && (!pris.has(p.i) || (encore && p.i === veut)) && (Eng.ovr(p) >= 62 || p.i === veut));
    if (encore) offres(S).filter(o => o.veut === veut).forEach(o => pris.add(o.donne));
    // Quand mon club est vendeur, les appels visent surtout mes vétérans en fin de contrat
    const locations = situation(S, S.me) === 'vendeur' ? miens.filter(p => p.k?.an === 1 && p.age >= 28) : [];
    const cible = veut !== undefined ? miens.find(p => p.i === veut) : locations.length && R() < .6 ? pick(locations) : miens.length ? pick(miens) : null;
    if (!cible) return null;
    const brut = valeur(cible, S); let vaut = brut; const juste = x => x / vaut >= bande[0] && x / vaut <= bande[1];
    const envie = new Map(S.teams.map(t => [t.id, R() - DG().relation(S, t.id) * 3 - (DG().assurer(S).dgs[t.id].style === 'impulsif' ? .15 : 0)]));
    const equipes = de !== undefined ? [de].filter(t => !Eng.humain(S, t)) : S.teams.map(t => t.id).filter(t => !Eng.humain(S, t) && (DG().relation(S, t) > -.12 || R() < .2)).sort((a, b) => envie.get(a) - envie.get(b));
    let clubs = 6;
    for (const t of equipes) {
      if (refuseClause(S, cible, t) || (encore && offres(S).some(o => o.veut === veut && o.de === t))) continue;
      vaut = brut * vuPar(S, t, cible, true).m - boulet(S, cible);
      if (vaut <= 0) continue;
      const libres = Eng.roster(S, t).filter(p => (p.p === 'G') === (cible.p === 'G') && !p.inj && !pris.has(p.i) && echangeable(S, p) && !refuseClause(S, p, S.me));
      const choix = D.choixDe(S, t).filter(c => !prisChoix.has(c.id));
      const unPourUn = libres.filter(p => juste(valeur(p, S))).map(p => [p.i, null]);
      const contreChoix = choix.filter(c => juste(D.valeur(S, c))).map(c => [null, c.id]);
      const mixte = libres.filter(p => valeur(p, S) < vaut * .82).flatMap(p => choix.filter(c => juste(valeur(p, S) + D.valeur(S, c))).slice(0, 2).map(c => [p.i, c.id]));
      const ok = a => a.filter(([i, id]) => valide(S, { de: t, veut: cible.i, donne: i, cm: null, cl: id }));
      // Le plus souvent un joueur contre un joueur, parfois avec des choix
      const genres = [ok(unPourUn), ok(contreChoix), ok(mixte)], r = R();
      const liste = genres[r < .6 ? 0 : r < .8 ? 1 : 2].length ? genres[r < .6 ? 0 : r < .8 ? 1 : 2] : genres.find(g => g.length);
      if (!liste) continue;
      // Avant d'appeler, le DG relit son offre comme si elle venait de moi : elle doit être bonne pour lui
      if (--clubs < 0) return null;
      const seuil = gaffe(S, t) ? .72 : .92, essais = [...liste].sort(() => R() - .5).slice(0, 4);
      const bonne = essais.find(([i, id]) => { const x = evaluer(S, { t, miens: [cible.i], leurs: i === null ? [] : [i], cm: [], cl: id === null ? [] : [id] }); return !x.raison && x.ratio >= seuil && x.ratio <= 2; }); // au-delà, il refile un boulet : c'est insultant
      if (!bonne) continue;
      return ajouter(S, t, cible.i, bonne[0], false, null, bonne[1]);
    }
    return null;
  }

  /* Un club à court à une position après l'échange (12 attaquants, 6 défenseurs, 2 gardiens) fait monter la relève de son club-école.
     r : la formation une fois l'échange fait. Rend ceux qui montent. */
  function montee(S, t, r) {
    let libre = C.MAX_CONTRATS - C.contrats(S, t); const l = [];
    for (const [c, n] of [['F', 12], ['D', 6], ['G', 2]]) {
      let manque = n - r.filter(p => Eng.cat(p) === c).length; if (manque <= 0) continue;
      for (const p of S.P.filter(p => p.t === -4 && p.ferme === t && Eng.cat(p) === c && p.k?.an > 0 && !p.ato && !p.inj && !r.includes(p) && !F.junior(S, p)).sort((a, b) => Eng.ovr(b) - Eng.ovr(a) || a.i - b.i)) {
        if (!manque) break;
        if (p.k.type === 'AHL' && libre-- <= 0) continue;
        l.push(p); manque--;
      }
    }
    return l;
  }
  function monter(S, p, t) {
    if (p.k.type === 'AHL') p.k = { sal: C.minimum(S.yr), an: 1, type: 'STD', cl: null, ret: [] };
    delete p.papier; p.t = t;
  }
  // Met le nouveau venu à la place du partant, sinon comble le trou avec le meilleur réserviste.
  function remplacer(S, sort, entre) {
    const L = S.teams[S.me].L, groupes = ['F', 'D'];
    if (!sort) return;
    if (sort.p === 'G') { const g = (entre?.p === 'G' && entre) || Eng.roster(S, S.me).filter(p => p.p === 'G' && !L.G.includes(p.i)).sort((a, b) => Eng.raw(b) - Eng.raw(a))[0]; if (g) L.G = L.G.map(i => i === sort.i ? g.i : i); return; }
    let slot = null;
    groupes.forEach(k => L[k].forEach(l => l.forEach((x, j) => { if (x === sort.i) slot = { k, l, j }; })));
    const dresses = c => [...L.F.flat(), ...L.D.flat()].map(i => S.P[i]).filter(p => p !== sort && Eng.cat(p) === c).sort((a, b) => Eng.raw(b) - Eng.raw(a));
    // Pas habillé, mais encore nommé dans une unité spéciale ou aux tirs de barrage : un joueur habillé prend sa place
    if (!slot) { ['PP', 'PK', 'SO', 'SX'].forEach(k => L[k]?.forEach(u => u.forEach((x, j) => { if (x === sort.i) u[j] = (dresses(Eng.cat(sort)).find(p => !u.includes(p.i)) || dresses(Eng.cat(sort))[0])?.i ?? x; }))); return; }
    const habilles = new Set([...L.F.flat(), ...L.D.flat()]);
    const releve = entre && Eng.cat(entre) === slot.k ? entre : Eng.roster(S, S.me).filter(p => Eng.cat(p) === slot.k && !habilles.has(p.i)).sort((a, b) => a.inj - b.inj || Eng.raw(b) - Eng.raw(a))[0];
    slot.l[slot.j] = releve.i;
    // Le remplaçant fait peut-être déjà partie de l'unité : on prend alors un autre joueur habillé
    const autres = dresses(slot.k);
    ['PP', 'PK', 'SO', 'SX'].forEach(k => L[k]?.forEach(u => u.forEach((x, j) => { if (x === sort.i) u[j] = u.includes(releve.i) ? autres.find(p => !u.includes(p.i))?.i ?? releve.i : releve.i; })));
  }
  function changer(S, p, t) {
    const pris = new Set(Eng.roster(S, t).map(x => x.n));
    p.t = t; p.ech = S.d; p.troc = 1; delete p.recl; delete p.urg; delete p.ir; delete p.vv; delete p.papier;
    while (p.p !== 'G' && pris.has(p.n)) p.n = p.n >= 98 ? 2 : p.n + 1;
  }

  /* ---------- L'historique des transactions ----------
     Chaque échange de la ligue, avec la cote et le salaire du moment. À appeler avant que les joueurs changent de club.
     recus = [[équipe, joueurs reçus, choix reçus], ...] */
  const MAX_HISTO = 400;
  const histo = S => noterConditions(S, S.histo ||= retrouver(S));
  /* Un choix conditionnel le dit : [ronde, année, club d'origine, null, état, choix, club qui doit faire les séries].
     État : 1 en attente, 2 remplie, 3 non remplie. Retrouve aussi ceux des échanges conclus avant qu'on le note. */
  function noterConditions(S, l) {
    for (const c of S.choix || []) {
      if (!c.cond || c.cond.yr !== S.yr) continue;
      const pareil = k => k[0] === c.ronde && k[1] === 2026 + c.an && k[2] === c.orig && k[3] == null;
      if (l.some(x => x.x.some(([, , cs]) => cs.some(k => k[5] === c.id && k[4] === 1)))) continue;
      const x = l.findLast ? l.findLast(vise) : [...l].reverse().find(vise), k = x && x.x.filter(([t]) => t !== c.cond.de).flatMap(y => y[2]).find(pareil);
      function vise(x) { return x.x.some(([t]) => t === c.cond.de) && x.x.some(([t, , cs]) => t !== c.cond.de && cs.some(pareil)); }
      if (k) { k[3] = null; k[4] = 1; k[5] = c.id; k[6] = c.cond.de; }
    }
    return l;
  }
  // La saison finie, la condition est tranchée : l'historique garde la réponse
  const conditionFinie = (S, c, remplie) => histo(S).forEach(x => x.x.forEach(([, , cs]) => cs.forEach(k => { if (k[5] === c.id && k[4] === 1) k[4] = remplie ? 2 : 3; })));
  /* Une partie commencée avant l'historique : mes échanges sont au bilan du DG, ceux des autres se retrouvent
     dans les articles et par les joueurs échangés le même jour. `a` : 1 = cotes et salaires d'aujourd'hui, 2 = saison passée, sans salaire. */
  function retrouver(S) {
    const Bi = typeof Bilan !== 'undefined' ? Bilan : require('./bilan.js'), l = [], actuel = p => [p.i, `${p.f[0]}. ${p.l}`, p.p, Eng.ovr(p), p.k?.an ? C.coup(p) : 0, p.k?.an || 0];
    const enSaison = ['season', 'playoffs', 'done', 'repechage'].includes(S.ph), jour = (d, yr = S.yr) => `${DG().dateDe({ yr }, d)} ${new Date(Date.UTC(2025 + yr, 9, 2 + d)).getUTCFullYear()}`;
    // Le joueur garde la date du match qui suit l'échange : l'article donne le vrai jour, sinon c'est le match d'avant
    const avant = new Map(S.sched ? S.sched.map((x, n) => [Eng.jourDe(n), n ? Eng.jourDe(n - 1) : 0]) : []);
    const article = p => (S.art || []).find(a => a.genre === 'Transaction' && a.d <= p.ech && p.ech - a.d <= 5 && (a.joueurs || []).some(([i]) => i === p.i));
    const vraiJour = (p, mien) => article(p)?.d ?? (mien && avant.has(p.ech) ? Math.min(p.ech, avant.get(p.ech) + 1) : avant.get(p.ech) ?? p.ech);
    const rang = (yr, d) => yr * 1000 + d, faits = new Set(), club = p => p.t >= 0 ? p.t : p.ferme;
    for (const x of Bi.assurer(S).filter(x => x.k === 'ech')) {
      const meme = x.yr === S.yr && enSaison, tous = [...x.r, ...x.d].map(([i]) => S.P[i]);
      // Le jour exact : celui d'un joueur qui n'a pas bougé depuis
      const pj = meme ? [...x.r.map(([i]) => [S.P[i], S.me]), ...x.d.map(([i]) => [S.P[i], x.de])].find(([p, t]) => p.ech !== undefined && p.ech <= S.d && club(p) === t)?.[0] : undefined, jr = pj && vraiJour(pj, true);
      if (jr !== undefined) tous.forEach(p => faits.add(p.i));
      const js = k => x[k].map(([i, n]) => { const p = S.P[i]; if (meme) return actuel(p); return [i, `${p.f[0]}. ${p.l}`, p.p, p.age - (S.yr - x.yr) > 23 ? n : 0, 0, 0]; });
      const cs = (k, de) => x[k].map(([id, texte, ronde]) => { const c = D.parId(S, id); return [ronde, c ? 2026 + c.an : +(/20\d\d/.exec(texte || '') || [0])[0], c ? c.orig : de]; });
      l.push({ n: rang(x.yr, jr ?? (meme ? 0 : 500)), d: jr !== undefined ? jour(jr) : `Saison ${2025 + x.yr}-${String(26 + x.yr).slice(-2)}`, a: meme ? 1 : 2, x: [[S.me, js('r'), cs('cr', x.de)], [x.de, js('d'), cs('cd', S.me)]] });
    }
    if (enSaison) {
      // Réclamé au ballottage depuis : on ne sait plus quel club l'avait obtenu
      const autres = S.P.filter(p => p.ech !== undefined && p.ech <= S.d && p.t !== S.me && !p.recl && !faits.has(p.i) && !(p.t === -4 && p.ferme === S.me) && club(p) >= 0), vus = new Set();
      for (const p of autres) if (!vus.has(p.i)) {
        // Un article en parle : il dit aussi le choix cédé
        const art = article(p), jr = vraiJour(p), mot = art && /choix de (\d)\p{L}* ronde (20\d\d)/u.exec(art.corps.join(' '));
        const lot = art ? autres.filter(q => q.ech === p.ech && art.joueurs.some(([i]) => i === q.i)) : autres.filter(q => q.ech === p.ech && !vus.has(q.i));
        lot.forEach(q => vus.add(q.i));
        if (lot.length === 2 && club(lot[0]) !== club(lot[1]) && (lot[0].p === 'G') === (lot[1].p === 'G')) l.push({ n: rang(S.yr, jr), d: jour(jr), a: 1, x: [[club(lot[0]), [actuel(lot[0])], []], [club(lot[1]), [actuel(lot[1])], []]] });
        else if (art && mot && lot.length === 1) { const ville = art.corps[0], de = S.teams.filter(t => t.id !== club(p) && t.id !== S.me && ville.includes(t.city)); if (de.length === 1) l.push({ n: rang(S.yr, jr), d: jour(jr), a: 1, x: [[club(p), [actuel(p)], []], [de[0].id, [], [[+mot[1], +mot[2], club(p)]]]] }); }
      }
    }
    return l.sort((p, q) => p.n - q.n).map(({ n, ...x }) => x);
  }
  function archiver(S, recus, quand) {
    const Sem = typeof Semaine !== 'undefined' ? Semaine : require('./semaine.js'), Ca = typeof Camp !== 'undefined' ? Camp : require('./camp.js'), j = Sem.jour(S);
    const d = quand || (j ? `${j} juin ${2026 + S.yr}` : S.ph === 'intersaison' ? `${C.enJuillet(S) ? '1er juillet' : 'Été'} ${2025 + S.yr}` : Ca.actif(S) ? `Septembre ${2025 + S.yr}`
      : `${DG().dateDe(S, Eng.auj(S))} ${new Date(Date.UTC(2025 + S.yr, 9, 2 + Eng.auj(S))).getUTCFullYear()}`);
    const l = histo(S);
    l.push({ d, x: recus.filter(([, js, cs]) => js.length + cs.length || recus.length === 2).map(([t, js, cs]) => [t, js.map(p => [p.i, `${p.f[0]}. ${p.l}`, p.p, Eng.ovr(p), p.k?.an ? C.coup(p) : 0, p.k?.an || 0]), cs.map(c => c.droit !== undefined ? [0, `${S.P[c.droit].f[0]}. ${S.P[c.droit].l}`, c.orig, c.droit] : c.cond && c.cond.yr === S.yr ? [c.ronde, 2026 + c.an, c.orig, null, 1, c.id, c.cond.de] : [c.ronde, 2026 + c.an, c.orig])]) });
    if (l.length > MAX_HISTO) l.splice(0, l.length - MAX_HISTO);
  }

  function accepter(S, id) {
    const o = offres(S).find(o => o.id === id);
    if (!o || !valide(S, o)) return null;
    if (o.humain && enCours(S)) noterFil(S, `${S.teams[S.me].city} et ${S.teams[o.de].city} concluent un échange.`);
    if (o.lot) {
      const r = conclure(S, table(o), true);
      if (r.reponse !== 'oui') return null;
      S.offres = offres(S).filter(x => x !== o);
      return { part: r.miens[0], arrive: r.leurs[0], cm: null, cl: null };
    }
    const part = J(S, o.veut), arrive = J(S, o.donne), cm = X(S, o.cm), cl = X(S, o.cl), eux = S.teams[o.de], moi = S.teams[S.me];
    const donneVaut = cote(S, o.veut, o.cm), recuVaut = cote(S, o.donne, o.cl);
    const ret = o.ret || SANS;
    DG().noter(S, o, donneVaut, recuVaut);
    archiver(S, [[S.me, arrive ? [arrive] : [], cl ? [cl] : []], [o.de, part ? [part] : [], cm ? [cm] : []], ...(o.tiers ? [[o.tiers.t, [], [D.parId(S, o.tiers.prix)]]] : [])]);
    const l = x => x ? [x] : [], moiId = S.me;
    Re().echange(S, { de: o.de, donnes: l(part), recus: l(arrive), choixDonnes: l(cm), choixRecus: l(cl) });
    if (Eng.humain(S, o.de)) Eng.chez(S, o.de, () => Re().echange(S, { de: moiId, donnes: l(arrive), recus: l(part), choixDonnes: l(cl), choixRecus: l(cm) }));
    (typeof Chronique !== 'undefined' ? Chronique : require('./chronique.js')).echange(S, arrive, part, donneVaut ? (recuVaut - donneVaut) / donneVaut : 0);
    if (part) { retenir(S, part, S.me, ret.mien); changer(S, part, o.de); }
    if (arrive) { retenir(S, arrive, o.tiers ? o.tiers.t : o.de, ret.leur); changer(S, arrive, S.me); }
    if (o.tiers) D.parId(S, o.tiers.prix).t = o.tiers.t;
    if (cm) cm.t = o.de;
    if (cl) cl.t = S.me;
    remplacer(S, part, arrive);
    // L'autre club est à un DG humain : ses trios restent les siens, on bouche seulement le trou
    if (Eng.humain(S, o.de)) Eng.chez(S, o.de, () => remplacer(S, arrive, part)); else eux.L = Eng.autoLines(S, o.de);
    S.offres = offres(S).filter(x => x !== o && valide(S, x));
    if (S.ligue && Eng.humain(S, o.de)) {
      const liste = (p, c) => [p && nom(p), c && D.nomChoix(S, c).replace('Choix', 'choix')].filter(Boolean);
      (S.ligue.echanges ||= []).push({ yr: S.yr, d: S.d, recu: { [S.me]: liste(arrive, cl), [o.de]: liste(part, cm) } });
    }
    const stats = p => p.p === 'G' ? `cote ${Eng.ovr(p)}` : `cote ${Eng.ovr(p)}, ${Eng.pts(p.s)} points en ${p.s[0]} matchs`;
    const lot = (p, c) => [p && `${nom(p)} (${stats(p)})`, c && `un ${D.nomChoix(S, c).replace('Choix', 'choix')}`].filter(Boolean).join(' et ');
    const juge = recuVaut > donneVaut * 1.06 ? `À première vue, ${moi.city} sort gagnant de la transaction.` : recuVaut < donneVaut * .94 ? `Plusieurs observateurs estiment que ${eux.city} a eu le meilleur sur ${moi.city}.` : 'Sur papier, les deux camps y trouvent leur compte.';
    Presse.publier(S, { genre: 'Transaction', titre: arrive ? Presse.varie(S, 'trda', [`C’est officiel : ${arrive.l} débarque à ${moi.city}`, `${moi.city} met la main sur ${arrive.l}`, `${arrive.l} change d’adresse pour ${moi.city}`, `Gros coup de fil : ${arrive.l} s’en vient`, `${moi.city} a son homme : ${arrive.l}`]) : part ? Presse.varie(S, 'trdp', [`${part.l} quitte ${moi.city}`, `${moi.city} tourne la page sur ${part.l}`, `Fin de l’aventure pour ${part.l} à ${moi.city}`, `${part.l} fait ses valises`]) : Presse.varie(S, 'trdc', [`${moi.city} brasse ses choix au repêchage`, `${moi.city} mise sur le repêchage`, `Des choix changent de mains à ${moi.city}`]), corps: [`${moi.city} envoie ${lot(part, cm)} à ${eux.city} en retour de ${lot(arrive, cl)}.`, juge, Presse.varie(S, 'trdq', ['« On pense à l’équipe d’aujourd’hui et à celle de demain », a indiqué le directeur général.', '« C’est une transaction qui répond à un besoin précis », a expliqué le directeur général.', '« On ne fait jamais ça de gaieté de cœur, mais il fallait bouger », a dit le directeur général.', '« On connaît ce qu’on reçoit et on a hâte de le voir avec nous », a souligné le directeur général.', '« Les discussions traînaient depuis un moment, tout s’est réglé vite à la fin », a confié le directeur général.', '« Notre vestiaire avait besoin d’un électrochoc », a admis le directeur général.'])] });
    Presse.note(S, `Échange avec ${eux.city} : ${lot(arrive, cl)} contre ${lot(part, cm)}.`);
    return { part, arrive, cm, cl };
  }
  // Un non clair vaut mieux qu'un silence
  function refuser(S, id) { const o = offres(S).find(o => o.id === id); if (o && !o.contre && !Eng.humain(S, o.de) && valide(S, o)) { DG().noterNego(S, .5, `Réponse claire à ${S.teams[o.de].city}`); DG().retenirRefus(S, o); } S.offres = offres(S).filter(o => o.id !== id); }

  /* Ce que l'équipe `t` exige en retour de son joueur : un rapport de valeur.
     Sans hasard, pour qu'on ne puisse pas redemander jusqu'à ce que ça passe. */
  // Ce que la difficulté ajoute ou enlève au prix demandé par les autres DG
  const durete = S => (Eng.difficulte(S, 'e') - 1) * .08;
  function exigence(S, leur, mien) {
    const seul = !mien;
    if (!mien) mien = leur;
    const eux = Eng.roster(S, leur.t), meilleurs = [...eux].sort((a, b) => talent(b) - talent(a)).slice(0, 3);
    const moyenne = a => a.reduce((s, p) => s + Eng.ovr(p), 0) / a.length;
    const besoin = Eng.cat(mien) !== 'G' && Eng.cat(mien) !== Eng.cat(leur) && moyenne(eux.filter(p => Eng.cat(p) === Eng.cat(mien))) < moyenne(eux.filter(p => Eng.cat(p) === Eng.cat(leur)));
    // Un club ne s'affaiblit pas sur la glace sans une grosse prime. Une équipe en reconstruction
    // accepte plus facilement de céder du présent pour un espoir.
    const rebatit = S.r > 15 && Eng.table(S).findIndex(x => x.t === leur.t) >= 22 && mien.age <= 24 && (mien.pot || 0) - Eng.ovr(mien) >= 8;
    const recul = seul ? (Eng.ovr(leur) >= 70 ? .1 : 0) : Math.max(0, Eng.ovr(leur) - Eng.ovr(mien) - 1) * .07 * (rebatit ? .4 : 1);
    // Un joueur que son club a mis sur le bloc coûte moins cher à obtenir
    const enVente = leur.t !== S.me && !Eng.humain(S, leur.t) && blocDe(S, leur.t).includes(leur.i) ? .08 : 0;
    return (besoin ? .98 : 1.03) + (meilleurs.includes(leur) ? .12 : 0) + recul - enVente;
  }
  // Pourquoi l'échange est impossible, ou null s'il est permis. mien / leur peuvent être nuls (choix seulement)
  function empechement(S, de, mien, leur, cm, cl, ret = SANS) {
    if (fermeture(S)) return fermeture(S);
    if (S.ligue && Eng.humain(S, de)) return 'Ce club est à un autre DG : envoie-lui une offre.';
    if ((!mien && !cm) || (!leur && !cl)) return 'Chaque côté doit offrir un joueur ou un choix.';
    if ((mien && mien.t !== S.me) || (leur && leur.t !== de) || (cm && cm.t !== S.me) || (cl && cl.t !== de) || de === S.me) return 'Choisis ce que tu cèdes et ce que tu veux d’une autre équipe.';
    if ((mien && mien.k && !mien.k.an) || (leur && leur.k && !leur.k.an)) return 'Un joueur sans contrat ne peut pas être échangé.';
    if ((mien && !echangeable(S, mien)) || (leur && !echangeable(S, leur))) return 'Un des joueurs vient d’être échangé. Il faut attendre.';
    if (!viable(S, S.me, mien, leur)) return 'Ton effectif ne le permet pas (trop ou pas assez de joueurs).';
    if (!viable(S, de, leur, mien)) return 'Cette équipe n’aurait pas l’effectif pour ça.';
    if (mien && refuseClause(S, mien, de)) return `${nom(mien)} refuse de lever sa clause pour aller là-bas${nonClause(S, mien, de)}.`;
    if (leur && refuseClause(S, leur, S.me)) return `${nom(leur)} refuse de lever sa clause pour venir chez toi${nonClause(S, leur, S.me)}.`;
    for (const [p, t, pct] of [[mien, S.me, ret.mien], [leur, de, ret.leur]]) {
      if (!pct || !p) continue;
      if (pct > 50) return 'La retenue de salaire est limitée à 50 %.';
      if (bloquee(S, p)) return bloquee(S, p);
      if (retenus(S, t) >= 3) return 'Une équipe ne peut retenir du salaire que sur trois contrats.';
    }
    if (ret.tiers) {
      const { t, pct } = ret.tiers;
      if (!leur) return 'Une troisième équipe ne retient que sur un joueur que tu reçois.';
      if (t === S.me || t === de) return 'La troisième équipe doit être différente.';
      if (ret.leur) return 'Double retenue interdite dans la même transaction : il faut 75 jours de saison entre les deux.';
      if (bloquee(S, leur)) return bloquee(S, leur);
      if (pct > 50 || retenus(S, t) >= 3) return 'La troisième équipe ne peut pas retenir ce salaire.';
      if (prixTiers(S, leur, pct, cm) === undefined) return 'Il te faut un choix de repêchage assez haut pour payer la troisième équipe.';
    }
    if (!sousPlafond(S, mien, leur, effectif(ret), de)) return 'L’échange ferait dépasser le plafond salarial.';
    return null;
  }
  // Ce que coûte le service : un choix d'autant plus haut que le salaire retenu est gros
  function prixTiers(S, leur, pct, cm) {
    const cout = leur.k.sal * pct / 100 * leur.k.an / 1000 * .5;
    return D.choixDe(S, S.me).filter(c => c.id !== cm?.id && D.valeur(S, c) >= Math.min(cout, 6)).sort((a, b) => D.valeur(S, a) - D.valeur(S, b))[0];
  }
  const effectif = ret => ret.tiers ? { mien: ret.mien, leur: ret.tiers.pct } : ret;
  function ajouter(S, de, veut, donne, contre, cm = null, cl = null) {
    S.nOffre = (S.nOffre || 0) + 1;
    const o = { id: S.nOffre, de, veut, donne, cm, cl, fin: S.d + DUREE, contre };
    offres(S).push(o);
    return o;
  }
  const Re = () => typeof Reaction !== 'undefined' ? Reaction : require('./reaction.js');
  // Un DG de l'ordinateur en demande moins à un collègue réputé, plus à un DG mal vu (±4 %)
  const mefiance = (S, de) => Eng.humain(S, de) ? 0 : (Eng.reput(S) - 50) * .0008 + (DG().nego(S) - 50) * .0006;
  /* Ma proposition : mon joueur `i` et mon choix `cm` contre leur joueur `j` et leur choix `cl` (chacun facultatif). */
  function soumettre(S, i, j, ret = SANS, choix = {}) {
    C.assurer(S); D.assurer(S);
    const mien = J(S, i), leur = J(S, j), cm = X(S, choix.mien), cl = X(S, choix.leur);
    const de = leur ? leur.t : cl ? cl.t : S.me, non = empechement(S, de, mien, leur, cm, cl, ret);
    if (non) return { reponse: 'non', raison: non };
    const demande = cote(S, j, choix.leur, ret.tiers ? 0 : ret.leur) * (leur ? vuPar(S, de, leur, false).m : choixVu(S, de, false)) - (leur ? boulet(S, leur) : 0);
    const offert = cote(S, i, choix.mien, ret.mien) * (mien ? vuPar(S, de, mien, true).m : choixVu(S, de, true)) - (mien ? boulet(S, mien) : 0);
    const seuil = Math.max(.98, (leur ? exigence(S, leur, mien) : 1.03) + DG().humeur(S, de, leur, mien, !!cm) + humeurContexte(S, de, leur).x - mefiance(S, de)) + durete(S), rapport = offert / Math.max(.3, demande);
    if (rapport >= seuil) {
      const o = ajouter(S, de, i ?? null, j ?? null, false, choix.mien ?? null, choix.leur ?? null);
      o.ret = effectif(ret);
      if (ret.tiers) o.tiers = { ...ret.tiers, prix: prixTiers(S, leur, ret.tiers.pct, cm).id };
      return { reponse: 'oui', echange: accepter(S, o.id) };
    }
    if (rapport < .7) return { reponse: 'non', raison: 'On est trop loin du compte.' };
    const contre = (veut, id) => {
      S.offres = offres(S).filter(o => !(o.contre && o.donne === (j ?? null) && o.cl === (choix.leur ?? null)));
      return { reponse: 'contre', offre: ajouter(S, de, veut, j ?? null, true, id, choix.leur ?? null) };
    };
    // Contre-proposition : d'abord ajouter un de mes choix, le moins précieux qui suffit
    if (!cm) {
      const c = D.choixDe(S, S.me).filter(c => offert + D.valeur(S, c) * choixVu(S, de, true) >= demande * seuil).sort((a, b) => D.valeur(S, a) - D.valeur(S, b))[0];
      if (c && offert + D.valeur(S, c) * choixVu(S, de, true) <= demande * 1.6) return contre(i ?? null, c.id);
    }
    // Sinon un autre de mes joueurs
    const vaut = p => valeur(p, S) * vuPar(S, de, p, true).m - boulet(S, p) + (cm ? D.valeur(S, cm) * choixVu(S, de, true) : 0);
    const autre = Eng.roster(S, S.me).filter(p => p !== mien && !empechement(S, de, p, leur, cm, cl) && vaut(p) >= demande * (leur ? exigence(S, leur, p) : 1.03)).sort((a, b) => valeur(a, S) - valeur(b, S))[0];
    if (!autre || vaut(autre) > demande * 1.6) return { reponse: 'non', raison: 'Pas à ce prix-là.' };
    return contre(autre.i, choix.mien ?? null);
  }

  /* ---------- La table : autant de joueurs et de choix qu'on veut, l'autre DG juge l'ensemble ---------- */
  const Ju = typeof Jugement !== 'undefined' ? Jugement : require('./jugement.js');
  const Co = () => typeof ContreOffre !== 'undefined' ? ContreOffre : require('./contreoffre.js');
  // Entre DG humains, une simple lecture : c'est l'autre qui décide
  const somme = vals => vals.reduce((t, v) => t + v, 0);
  const meilleur = l => l.slice().sort((a, b) => talent(b) - talent(a))[0];
  /* Ce que le club `de` pense de l'offre. La table à deux, l'échange à trois et la table du repêchage passent tous ici :
     un truc refusé à l'une ne passe pas à l'autre. miens : ce qu'il reçoit ; leurs : ce qu'il cède */
  function peserPour(S, de, { miens, leurs, cm = [], cl = [], pctM = () => 0, pctL = () => 0, extra = () => 0, montes = [] }) {
    const eux_ = leurs.map(p => vuPar(S, de, p, false)), nous = miens.map(p => vuPar(S, de, p, true)), poids = l => l.reduce((t, p) => t + boulet(S, p), 0);
    const vL = leurs.map((p, n) => valeur(p, S, pctL(p)) * eux_[n].m), vCl = cl.map(c => vuChoix(S, de, c, false) * (D.valeur(S, c) + extra(c)) * (!Eng.humain(S, de) && choixDispo(S, de).includes(c.id) ? .92 : 1));
    const vM = miens.map((p, n) => valeur(p, S, pctM(p)) * nous[n].m), vCm = cm.map(c => vuChoix(S, de, c, true) * (D.valeur(S, c) + extra(c)));
    // Un blessé de longue date ne vaut pas le même prix, et presque rien si son contrat finit avant son retour
    if (!Eng.humain(S, de)) miens.forEach((p, n) => { const x = absence(S, p); if (x < 1) { vM[n] *= x; nous[n].motifs.push({ x: 1.9 - x * .5, texte: x < .4 ? `${p.l} ne rejouera presque plus avant la fin de son contrat.` : `${p.l} est blessé pour longtemps : on ne paie pas le plein prix.` }); } });
    // Entre bons joueurs, l'âge et le salaire comptent, mais un 88 reste un 88 : le talent garde le dessus
    if (!Eng.humain(S, de)) { const brut = p => Math.exp((Eng.ovr(p) - 60) / 9), bon = p => Eng.ovr(p) >= 80 && !p.rt?.hors; miens.forEach((p, n) => { if (bon(p)) vM[n] = Math.min(vM[n], brut(p) * 1.45); }); leurs.forEach((p, n) => { if (bon(p)) vL[n] = Math.max(vL[n], brut(p) * (p.age >= 35 ? .4 : .6)); }); }
    const ju = Eng.humain(S, de) ? null : Ju.peser(S, de, { recus: miens.map((p, n) => ({ p, v: vM[n] })), cedes: leurs.map((p, n) => ({ p, v: vL[n] })), choixR: vCm, choixC: vCl, sit: situation(S, de), montes });
    // Se débarrasser d'un gros contrat vaut bien un bon choix, pas une poignée
    const demande = Math.max(leurs.length + cl.length ? .3 : 0, ju ? ju.demande - Math.min(poids(leurs), somme(vL) + 5) : somme([...vL, ...vCl])), offert = Math.max(0, ju ? ju.offert - poids(miens) : somme([...vM, ...vCm]));
    return { eux_, nous, ju, demande, offert };
  }
  // T = { t: l'autre club, miens, leurs (ids de joueurs), cm, cl (ids de choix), ret: { idJoueur: % }, tiers: { t, pct } | null }
  function evaluer(S, T) {
    C.assurer(S); D.assurer(S);
    const de = T.t, miens = T.miens.map(i => S.P[i]), leurs = T.leurs.map(i => S.P[i]), cm = T.cm.map(id => X(S, id)), cl = T.cl.map(id => X(S, id)), ret = T.ret || {}, tiers = T.tiers || null, sous = (T.cond || []).map(id => X(S, id)).filter(c => c && D.conditionnable(S, c)), extra = c => sous.includes(c) ? D.prime(S, c) : 0;
    if (cm.some(c => !c) || cl.some(c => !c) || miens.some(p => !p) || leurs.some(p => !p)) return { offert: 0, demande: 0, apres: 0, interet: 0, accepte: false, prix: null, raison: 'Un élément de l’échange n’est plus disponible.' };
    const pct = p => ret[p.i] || 0, paie = (p, x) => C.coup(p) * (100 - x) / 100;
    // Ceux qui montent du club-école pour combler les trous, dans chaque club
    const mG = miens.length && S.ph !== 'intersaison' ? montee(S, S.me, Eng.roster(S, S.me).filter(p => !miens.includes(p)).concat(leurs)) : [], eG = leurs.length ? montee(S, de, Eng.roster(S, de).filter(p => !leurs.includes(p)).concat(miens)) : [], monte = l => l.reduce((t, p) => t + C.coup(p) - C.enfoui(S, p), 0);
    const { eux_, nous, ju, demande, offert } = peserPour(S, de, { miens, leurs, cm, cl, pctM: pct, pctL: p => tiers ? 0 : pct(p), extra, montes: eG });
    const apres = C.espace(S, S.me) + miens.reduce((t, p) => t + paie(p, pct(p)), 0) - leurs.reduce((t, p) => t + paie(p, tiers ? tiers.pct : pct(p)), 0) - monte(mG);
    const eux = C.espace(S, de) + leurs.reduce((t, p) => t + paie(p, pct(p)), 0) - miens.reduce((t, p) => t + paie(p, pct(p)), 0) - monte(eG);
    const base = { offert, demande, apres, interet: 0, accepte: false, raison: null, prix: null };
    const non = raison => ({ ...base, raison });
    if (fermeture(S)) return non(fermeture(S));
    if (!(miens.length + cm.length) || !(leurs.length + cl.length)) return non('Mets au moins un joueur ou un choix de chaque côté.');
    if (de === S.me || miens.some(p => p.t !== S.me) || leurs.some(p => p.t !== de) || cm.some(c => !c || c.t !== S.me) || cl.some(c => !c || c.t !== de)) return non('Un élément de l’échange n’est plus disponible.');
    const tous = [...miens, ...leurs];
    if (tous.some(p => !p.k?.an)) return non('Un joueur sans contrat ne peut pas être échangé.');
    if (tous.some(p => !echangeable(S, p))) return non('Un des joueurs vient d’être échangé. Il faut attendre.');
    for (const [t, sort, entre, haut] of [[S.me, miens, leurs, mG], [de, leurs, miens, eG]]) {
      const r = Eng.roster(S, t).filter(p => !sort.includes(p)).concat(entre, haut), n = c => r.filter(p => Eng.cat(p) === c).length;
      if (n('G') < 2 && sort.some(p => p.p === 'G') && !(S.ph === 'intersaison' && t === S.me)) return non(t === S.me ? 'Il te resterait un seul gardien, et aucun ne peut monter de ton club-école.' : `${S.teams[de].city} n’aurait plus assez de gardiens.`);
      if (sort.length && !(S.ph === 'intersaison' && t === S.me) && (n('F') < 12 || n('D') < 6 || n('G') < 2)) return non(t === S.me ? 'Il te resterait trop peu de joueurs.' : 'Cette équipe n’aurait pas l’effectif pour ça.');
      // Un club de l'ordinateur fait lui-même sa place ; elle lui coûte des joueurs, et il en tient compte
      if (t === de && !Eng.humain(S, de) ? !ju : C.compter(S, t, r) > Math.max(C.places(S, t), C.limiteEffectif(S))) return non(t === S.me ? 'Tu dépasserais la limite de ton effectif.' : 'Cette équipe n’a pas la place.');
    }
    if (miens.length !== leurs.length) { const t = miens.length > leurs.length ? de : S.me; if (C.contrats(S, t) + Math.abs(miens.length - leurs.length) > C.MAX_CONTRATS) return non(t === de ? `${S.teams[de].city} aurait plus de ${C.MAX_CONTRATS} contrats.` : `Tu aurais plus de ${C.MAX_CONTRATS} contrats.`); }
    const clause = miens.find(p => refuseClause(S, p, de)) || leurs.find(p => refuseClause(S, p, S.me));
    if (clause) return non(`${nom(clause)} refuse de lever sa clause.`);
    for (const [l, t] of [[miens, S.me], [leurs, de]]) {
      const r = l.filter(p => pct(p));
      if (r.some(p => pct(p) > 50)) return non('La retenue de salaire est limitée à 50 %.');
      { const b = r.map(p => bloquee(S, p)).find(Boolean); if (b) return non(b); }
      if (r.length && retenus(S, t) + r.length > 3) return non('Une équipe ne peut retenir du salaire que sur trois contrats.');
    }
    if (tiers) {
      const [leur] = leurs;
      if (leurs.length !== 1) return non('La troisième équipe retient seulement quand tu reçois un seul joueur.');
      if (tiers.t === S.me || tiers.t === de || pct(leur) || bloquee(S, leur) || tiers.pct > 50 || retenus(S, tiers.t) >= 3) return non('La troisième équipe ne peut pas retenir ce salaire.');
      const prix = prixTiers(S, leur, tiers.pct, null);
      if (!prix || T.cm.includes(prix.id)) return non('Il te faut un autre choix assez haut pour payer la troisième équipe.');
      base.prix = prix.id;
    }
    if ((leurs.length && apres + C.coussin(S, S.me) < 0) || (miens.length && eux + C.coussin(S, de) < 0)) return non('L’échange ferait dépasser le plafond salarial.');
    const porte = T.entente || Eng.humain(S, de) ? null : Co().ferme(S, de, T.leurs, T.cl);
    if (porte) return non(`${DG().nomDG(de, S)} ne veut plus parler de ${porte.i !== undefined ? S.P[porte.i].l : 'ce choix'} avant le ${DG().dateDe(S, porte.jusqua)}.`);
    const cible = meilleur(leurs); let seuil = Math.max(.98 - Math.max(0, Eng.humain(S, de) ? 0 : DG().relation(S, de)) * .5, (cible ? exigence(S, cible, meilleur(miens)) : 1.03) + DG().humeur(S, de, cible, meilleur(miens), !!cm.length)) - mefiance(S, de) + (Eng.humain(S, de) ? 0 : durete(S));
    const perso = humeurContexte(S, de, cible); seuil += perso.x;
    const deja = Eng.humain(S, de) ? null : DG().souvenir(S, de, T.leurs, T.cl, offert); if (deja) seuil += deja.x;
    const course = enCours(S) ? leurs.reduce((n, p) => n + (S.dl.recherches.find(r => r.i === p.i && r.vers === undefined)?.clubs.length || 0), 0) : 0;
    seuil += course * .025 + (ju ? ju.ecart : 0);
    let ratio = demande ? offert / (demande * seuil) : 0;
    if (ju && cl.length > 4) ratio = Math.min(ratio, .55); // jamais cinq choix d'un coup, peu importe le prix
    // Les raisons qui pèsent le plus, dites par le DG
    const lourd = miens.find(p => boulet(S, p) > .5), motifs = [...(lourd && !Eng.humain(S, de) ? [{ x: 2, texte: `Le contrat de ${lourd.l} est un boulet : il faudrait ajouter un choix pour qu’on le prenne.` }] : []), ...(ju ? ju.motifs : []), ...nous.flatMap(x => x.motifs), ...eux_.flatMap(x => x.motifs), ...perso.motifs, ...(deja ? [{ x: 1.5, texte: deja.texte }] : [])]
      .sort((a, b) => Math.abs(b.x - 1) - Math.abs(a.x - 1)).map(x => x.texte);
    return { ...base, mG: mG.map(p => p.i), eG: eG.map(p => p.i), inutiles: ju ? ju.inutiles.map(p => p.i) : [], coupe: ju ? ju.coupe.map(p => p.i) : [], motifs: [...new Set(motifs)].slice(0, 2), seuil, ratio, interet: Math.round(Math.max(0, Math.min(1, (ratio - .6) / .4)) * 100), accepte: ratio >= 1 };
  }
  /* L'offre envoyée à la table : il accepte, répond avec sa version, ferme la porte ou refuse.
     Sa propre contre-offre, si elle tient encore, est acceptée telle quelle. */
  function negocier(S, T) {
    const c = Co().active(S);
    if (c && !c.fin && !c.non && c.t === T.t && Co().memes(c.T, T)) { const r = conclure(S, T, true); if (r.reponse === 'oui') S.contre = S.pourparlers = null; return r; }
    const x = evaluer(S, T);
    S.contre = null;
    if (!x.raison && !x.accepte && x.ratio >= .4 && !Eng.humain(S, T.t)) {
      const w = Co().repondre(S, T, x);
      if (w) { DG().retenir(S, T.t, T.leurs, T.cl, x.offert); return { reponse: w.fin ? 'fin' : 'contre', contre: w }; }
    }
    const r = conclure(S, T);
    if (r.reponse === 'oui') S.pourparlers = null;
    return r;
  }
  // Les joueurs que l'autre club retranche : au club-école, ou réclamés au passage par une autre équipe
  function faireplace(S, t, ids = []) {
    for (const i of ids) { const p = S.P[i]; if (p.t === t && !F.renvoyer(S, i, t).ok && p.t === t) { p.t = -4; p.ferme = t; } }
  }
  function conclure(S, T, entente) {
    const x = evaluer(S, entente ? { ...T, entente: true } : T);
    if (x.raison) return { reponse: 'non', raison: x.raison };
    if (!entente && !x.accepte) {
      const vexe = x.ratio < .6 && !Eng.humain(S, T.t) && DG().insulte(S, T.t);
      if (!Eng.humain(S, T.t)) DG().retenir(S, T.t, T.leurs, T.cl, x.offert);
      if (vexe) Eng.noterDg(S, -2, 'Offres jugées insultantes');
      return { reponse: 'non', raison: vexe ? `${DG().nomDG(T.t, S)} trouve ton offre insultante. Il s’en souviendra.` : x.ratio < .7 ? 'On est trop loin du compte.' : 'Pas à ce prix-là.' };
    }
    const de = T.t, miens = T.miens.map(i => S.P[i]), leurs = T.leurs.map(i => S.P[i]), cm = T.cm.map(id => X(S, id)), cl = T.cl.map(id => X(S, id)), ret = T.ret || {}, eux = S.teams[de], moi = S.teams[S.me];
    Eng.noterDg(S, 1, 'Échanges conclus');
    archiver(S, [[S.me, leurs, cl], [de, miens, cm], ...(T.tiers ? [[T.tiers.t, [], [D.parId(S, x.prix)]]] : [])]);
    Re().echange(S, { de, donnes: miens, recus: leurs, choixDonnes: cm, choixRecus: cl });
    if (Eng.humain(S, de)) { const moiId = S.me; Eng.chez(S, de, () => Re().echange(S, { de: moiId, donnes: leurs, recus: miens, choixDonnes: cl, choixRecus: cm })); }
    DG().noter(S, { de, veut: T.miens[0] ?? null, donne: T.leurs[0] ?? null, cm: T.cm[0] ?? null, cl: T.cl[0] ?? null }, x.offert, x.demande, T.miens, T.leurs);
    (typeof Chronique !== 'undefined' ? Chronique : require('./chronique.js')).echange(S, meilleur(leurs) || null, meilleur(miens) || null, x.offert ? (x.demande - x.offert) / x.offert : 0);
    for (const p of miens) { retenir(S, p, S.me, ret[p.i]); changer(S, p, de); }
    for (const p of leurs) { retenir(S, p, T.tiers ? T.tiers.t : de, T.tiers ? T.tiers.pct : ret[p.i]); changer(S, p, S.me); }
    if (T.tiers) D.parId(S, x.prix).t = T.tiers.t;
    if (!Eng.humain(S, de)) {
      const poids = (l, c) => l.reduce((t, p) => t + valeur(p, S), 0) + c.reduce((t, x) => t + D.valeur(S, x), 0);
      if (poids(leurs, cl) > poids(miens, cm) * 1.12) (S.rancunes ||= {})[de] = S.yr;
    }
    for (const c of [...cm, ...cl]) if ((T.cond || []).includes(c.id) && D.conditionnable(S, c)) c.cond = { de: c.t, yr: S.yr };
    histo(S);
    for (const c of cm) c.t = de;
    for (const c of cl) c.t = S.me;
    // Une fois l'échange fait, les trous de chaque club sont comblés, puis chacun prend la place d'un partant de sa position
    for (const i of x.mG || []) monter(S, S.P[i], S.me);
    for (const i of x.eG || []) monter(S, S.P[i], de);
    const placer = (sort, entre) => { const l = [...entre]; for (const p of sort) { const n = l.findIndex(q => Eng.cat(q) === Eng.cat(p)); remplacer(S, p, n < 0 ? null : l.splice(n, 1)[0]); } };
    placer(miens, leurs);
    // L'autre club est à un DG humain : ses trios restent les siens, on bouche seulement les trous
    if (!Eng.humain(S, de)) faireplace(S, de, x.coupe);
    if (Eng.humain(S, de)) Eng.chez(S, de, () => placer(leurs, miens)); else eux.L = Eng.autoLines(S, de);
    if (S.ligue && Eng.humain(S, de)) {
      const liste = (l, c) => [...l.map(nom), ...c.map(x => D.enPhrase(S, x))];
      (S.ligue.echanges ||= []).push({ yr: S.yr, d: S.d, recu: { [S.me]: liste(leurs, cl), [de]: liste(miens, cm) } });
    }
    S.offres = offres(S).filter(o => valide(S, o));
    const stats = p => p.p === 'G' ? `cote ${Eng.ovr(p)}` : `cote ${Eng.ovr(p)}, ${Eng.pts(p.s)} points en ${p.s[0]} matchs`;
    const lot = (l, c) => [...l.map(p => `${nom(p)} (${stats(p)})`), ...c.map(x => D.enPhrase(S, x, 'un '))].join(' et ');
    const juge = x.offert > x.demande * 1.06 ? `Plusieurs observateurs estiment que ${eux.city} a eu le meilleur sur ${moi.city}.` : x.demande > x.offert * 1.06 ? `À première vue, ${moi.city} sort gagnant de la transaction.` : 'Sur papier, les deux camps y trouvent leur compte.';
    const vedette = meilleur(leurs), parti = meilleur(miens);
    Presse.publier(S, { genre: 'Transaction', titre: vedette ? Presse.varie(S, 'trda', [`C’est officiel : ${vedette.l} débarque à ${moi.city}`, `${moi.city} met la main sur ${vedette.l}`, `${vedette.l} change d’adresse pour ${moi.city}`, `Gros coup de fil : ${vedette.l} s’en vient`, `${moi.city} a son homme : ${vedette.l}`]) : parti ? Presse.varie(S, 'trdp', [`${parti.l} quitte ${moi.city}`, `${moi.city} tourne la page sur ${parti.l}`, `Fin de l’aventure pour ${parti.l} à ${moi.city}`, `${parti.l} fait ses valises`]) : Presse.varie(S, 'trdc', [`${moi.city} brasse ses choix au repêchage`, `${moi.city} mise sur le repêchage`, `Des choix changent de mains à ${moi.city}`]), corps: [`${moi.city} envoie ${lot(miens, cm)} à ${eux.city} en retour de ${lot(leurs, cl)}.`, juge, Presse.varie(S, 'trdq', ['« On pense à l’équipe d’aujourd’hui et à celle de demain », a indiqué le directeur général.', '« C’est une transaction qui répond à un besoin précis », a expliqué le directeur général.', '« On ne fait jamais ça de gaieté de cœur, mais il fallait bouger », a dit le directeur général.', '« On connaît ce qu’on reçoit et on a hâte de le voir avec nous », a souligné le directeur général.', '« Les discussions traînaient depuis un moment, tout s’est réglé vite à la fin », a confié le directeur général.', '« Notre vestiaire avait besoin d’un électrochoc », a admis le directeur général.'])] });
    Presse.note(S, `Échange avec ${eux.city} : ${lot(leurs, cl)} contre ${lot(miens, cm)}.`);
    return { reponse: 'oui', miens, leurs, monte: (x.mG || []).map(i => S.P[i]) };
  }

  /* Réglages du joueur : « histoires » agit aussi sur le téléphone des DG. */
  // Les DG se dépêchent dans la semaine qui précède le gel des Fêtes
  const avantGel = S => S.ph === 'season' && Eng.auj(S) >= Eng.GEL[0] - 7 && Eng.auj(S) < Eng.GEL[0];
  const volume = S => [.45, 1, 1.6][S.dose ?? 1] * (avantGel(S) ? 1.6 : 1) * DG().appelsNego(S);
  /* Le DG appelle lui-même pour placer un joueur : retourne les offres obtenues. */
  /* ---------- Le bloc d'échange : les joueurs que j'annonce disponibles ---------- */
  const MAX_BLOC = 6;
  const bloc = S => (S.bloc ||= []).filter(i => S.P[i]?.t === S.me);
  // Qui mordrait ? L'âge, le contrat, la santé, la clause et le plafond des autres clubs
  function interet(S, p) {
    C.assurer(S);
    const raisons = [], note = Eng.ovr(p), paie = p.k?.an ? C.coup(p) : 0, juste = p.k?.an ? C.marche(S, p) : 0;
    let n = note >= 85 ? 1 : note >= 80 ? .85 : note >= 75 ? .65 : note >= 70 ? .45 : note >= 65 ? .25 : .08;
    if (p.age >= 35) { n *= .35; raisons.push(`${p.age} ans`); } else if (p.age >= 32) { n *= .65; raisons.push(`${p.age} ans`); } else if (p.age <= 24 && (p.pot || 0) - note >= 6) { n *= 1.3; raisons.push('jeune avec du potentiel'); }
    if (paie > juste * 1.35) { n *= .3; raisons.push('contrat trop lourd'); } else if (paie > juste * 1.12) { n *= .65; raisons.push('contrat cher'); } else if (juste && paie < juste * .85) { n *= 1.25; raisons.push('bon contrat'); }
    if (paie >= 6000 && p.k.an >= 4 && p.age >= 30) { n *= .7; raisons.push('long terme'); }
    if (p.inj) { n *= .3; raisons.push('blessé'); }
    const autres = S.teams.filter(t => !Eng.humain(S, t.id)), ouverts = autres.filter(t => !refuseClause(S, p, t.id));
    if (ouverts.length < autres.length * .7) { n *= .7; raisons.push('clause de non-échange'); }
    const places = ouverts.filter(t => C.espace(S, t.id) >= paie * .6).length;
    if (paie > 3000 && places < 8) { n *= .6; raisons.push('peu de clubs ont la place sous le plafond'); }
    if (!p.k?.an || !echangeable(S, p)) { n = 0; raisons.push(p.k?.an ? 'vient d’être échangé' : 'sans contrat'); }
    n = Math.min(1, n);
    return { n, niveau: n >= .65 ? 3 : n >= .35 ? 2 : n >= .12 ? 1 : 0, texte: n >= .65 ? 'Intérêt fort' : n >= .35 ? 'Intérêt moyen' : n >= .12 ? 'Intérêt faible' : 'Personne ne mord', raisons };
  }
  // Les clubs qui appellent. Peu d'intérêt : des appels rares et des offres au rabais
  function appels(S, chance = 1) {
    let n = 0;
    for (const i of bloc(S)) {
      const x = interet(S, S.P[i]);
      if (!x.niveau || offres(S).filter(o => o.veut === i).length >= 3 || R() > [0, .04, .12, .25][x.niveau] * volume(S) * chance) continue;
      if (proposer(S, i, undefined, true, [null, [.55, .82], [.72, .98], [.85, 1.12]][x.niveau])) n++;
    }
    for (const id of blocChoix(S)) {
      if (offres(S).filter(o => o.cm === id).length >= 2 || offres(S).length >= 8 || R() > ([0, .16, .09, .06][X(S, id).ronde] ?? .025) * volume(S) * chance) continue;
      if (offreChoix(S, id)) n++;
    }
    return n;
  }
  /* Proposer un joueur à la ligue : les DG intéressés répondent tout de suite par une offre.
     Une fois par semaine et par joueur, sinon on relancerait les dés à volonté. */
  function solliciter(S, i) {
    const p = S.P[i];
    if (!actif(S)) return { ok: false, raison: Eng.gel(S) ? fermeture(S) : 'Le marché est fermé.' };
    const vu = S.sollicite?.[i];
    if (vu && vu.yr === S.yr && S.d - vu.d < 7) return { ok: false, raison: 'Tu viens de le proposer. Laisse passer une semaine.' };
    if (!bloc(S).includes(i)) { const r = annoncer(S, i); if (!r.ok) return r; }
    (S.sollicite ||= {})[i] = { yr: S.yr, d: S.d };
    const x = interet(S, p), voulu = [0, R() < .6 ? 1 : 0, 1 + (R() < .5 ? 1 : 0), 2 + (R() < .5 ? 1 : 0)][x.niveau];
    let n = 0;
    for (let k = 0; k < voulu * 2 && n < voulu; k++) if (offres(S).filter(o => o.veut === i).length < 3 && proposer(S, i, undefined, true, [null, [.55, .82], [.72, .98], [.85, 1.12]][x.niveau])) n++;
    return { ok: true, n };
  }
  // Annoncer ou retirer un joueur. Il l'apprend, et ça ne lui plaît pas
  function annoncer(S, i) {
    const p = S.P[i], l = bloc(S);
    if (l.includes(i)) { S.bloc = l.filter(x => x !== i); return { ok: true, retire: true }; }
    if (p.t !== S.me || !p.k?.an) return { ok: false, raison: 'Ce joueur ne peut pas être échangé.' };
    if (l.length >= MAX_BLOC) return { ok: false, raison: `${MAX_BLOC} joueurs au plus sur le bloc.` };
    S.bloc = [...l, i];
    if (p.assure === S.yr) { delete p.assure; p.trahi = S.yr; Eng.parole(S, p, false); p.moral = Math.max(0, V.moral(p) - 12); Eng.noterDg(S, -4, 'Parole reprise à un joueur'); }
    if (!p.demande && p.blocAn !== S.yr) { p.blocAn = S.yr; p.moral = Math.max(0, V.moral(p) - 7); }
    Presse.note(S, `${nom(p)} est disponible : ton club écoute les offres.`);
    // À la saison morte, le calendrier n'avance pas : les clubs appellent tout de suite
    if (S.ph === 'intersaison') appels(S, 4);
    return { ok: true };
  }
  // Le bloc d'une autre équipe. Un DG humain affiche le sien ; un club de l'ordinateur laisse partir
  // ses contrats trop lourds, ses vétérans, ses surplus et, s'il est largué, ses fins de contrat (sans hasard)
  function blocDe(S, t) {
    if (t === S.me) return bloc(S);
    if (Eng.humain(S, t)) return (S.bureaux?.[t]?.bloc || []).filter(i => S.P[i]?.t === t);
    C.assurer(S);
    const club = Eng.roster(S, t), vedettes = new Set([...club].sort((a, b) => talent(b) - talent(a)).slice(0, 4));
    const largue = S.ph === 'season' && S.r > 20 && Eng.table(S).findIndex(x => x.t === t) >= 22;
    const surplus = new Set(['F', 'D', 'G'].flatMap(c => club.filter(p => Eng.cat(p) === c).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)).slice({ F: 12, D: 6, G: 2 }[c])));
    // Une vedette qui ne prolongera pas : un club hors course l'échange avant la date limite plutôt que de la perdre pour rien
    const perdu = p => largue && S.r > S.sched.length * .55 && p.k?.an === 1 && !p.k.prol && C.autonome(p) && !C.veutSigner(S, p, Eng.table(S).map(x => x.t));
    const score = p => (perdu(p) ? 3 : 0) + (C.coup(p) > C.marche(S, p) * 1.2 && C.coup(p) > 1500 ? 2 : 0) + (p.age >= 33 ? 1 : 0) + (largue && p.k.an <= 1 && p.age >= 27 ? 2 : 0) + (surplus.has(p) && Eng.ovr(p) >= 64 ? 1 : 0);
    return club.filter(p => p.k?.an && (!vedettes.has(p) || perdu(p)) && echangeable(S, p) && score(p) > 0).sort((a, b) => score(b) - score(a) || Eng.ovr(b) - Eng.ovr(a)).slice(0, 3).map(p => p.i);
  }
  /* ---------- Les choix de repêchage sur le bloc ---------- */
  const blocChoix = S => { D.assurer(S); return (S.blocChoix ||= []).filter(id => X(S, id)?.t === S.me); };
  // Les choix qu'une équipe laisse partir : un aspirant donne ses choix moyens, les autres leurs derniers
  function choixDispo(S, t) {
    D.assurer(S);
    if (t === S.me) return blocChoix(S);
    if (Eng.humain(S, t)) return (S.bureaux?.[t]?.blocChoix || []).filter(id => X(S, id)?.t === t);
    const rang = Eng.table(S).findIndex(x => x.t === t), aspirant = S.r > 10 ? rang < 10 : (S.pred || []).indexOf(t) >= 0 && (S.pred || []).indexOf(t) < 10;
    return D.choixDe(S, t).filter(c => (aspirant ? c.ronde >= 2 && c.ronde <= 4 : c.ronde >= 5)).slice(0, 3).map(c => c.id);
  }
  function annoncerChoix(S, id) {
    const l = blocChoix(S);
    if (l.includes(id)) { S.blocChoix = l.filter(x => x !== id); return { ok: true, retire: true }; }
    if (X(S, id)?.t !== S.me) return { ok: false, raison: 'Ce choix n’est plus à toi.' };
    if (l.length >= MAX_BLOC) return { ok: false, raison: `${MAX_BLOC} choix au plus sur le bloc.` };
    S.blocChoix = [...l, id];
    if (S.ph === 'intersaison') appels(S, 4);
    return { ok: true };
  }
  // Un club appelle pour un de mes choix : il offre un joueur de valeur comparable, sinon un de ses choix
  function offreChoix(S, id) {
    if (!actif(S)) return null;
    const c = X(S, id), vaut = D.valeur(S, c), juste = x => x / vaut >= .8 && x / vaut <= 1.15;
    const pris = new Set(offres(S).map(o => o.donne));
    for (const t of S.teams.map(t => t.id).filter(t => !Eng.humain(S, t)).sort(() => R() - .5)) {
      const passe = o => valide(S, { de: t, veut: null, cm: id, ...o });
      const p = pick(Eng.roster(S, t).filter(p => !p.inj && !pris.has(p.i) && echangeable(S, p) && !refuseClause(S, p, S.me) && juste(valeur(p, S)) && passe({ donne: p.i, cl: null })));
      if (p) return ajouter(S, t, null, p.i, false, id, null);
      const autre = D.choixDe(S, t).find(x => x.an !== c.an && juste(D.valeur(S, x)) && passe({ donne: null, cl: x.id }));
      if (autre) return ajouter(S, t, null, null, false, id, autre.id);
    }
    return null;
  }
  function chercher(S, i) {
    for (let k = 0; k < 3; k++) if (!proposer(S, i, undefined, true)) break;
    return offres(S).filter(o => o.veut === i);
  }
  /* ---------- La journée de la date limite, de 8 h à 15 h ---------- */
  const jourLimite = S => S.ph === 'season' && S.sched.length > 0 && S.r === limite(S) - 1 && !(S.dl?.yr === S.yr && S.dl.fini);
  const enCours = S => jourLimite(S) && S.dl?.yr === S.yr;
  const clubsIA = S => S.teams.map(t => t.id).filter(t => !Eng.humain(S, t));
  const noterFil = (S, texte) => S.dl.fil.unshift({ h: S.dl.h, texte });
  // Le point faible d'un club : la position la moins bien classée dans la ligue
  const POSTE = { F: 'un attaquant', D: 'un défenseur', G: 'un gardien' };
  const forces = new WeakMap(); // les forces des 32 clubs ne se recalculent qu'une fois par jour et par échange
  function besoin(S, t) {
    const cle = `${S.yr}|${S.ph}|${S.d}|${S.r}|${histo(S).length}|${S.nIA || 0}`; let m = forces.get(S); if (!m || m.cle !== cle) forces.set(S, m = { cle, v: {} });
    const force = (x, c) => m.v[x + c] ??= (() => { const l = Eng.roster(S, x).filter(p => Eng.cat(p) === c).map(Eng.ovr).sort((a, b) => b - a).slice(0, { F: 12, D: 6, G: 1 }[c]); return l.reduce((a, b) => a + b, 0) / (l.length || 1); })();
    const rangs = ['F', 'D', 'G'].map(c => ({ c, rang: 1 + S.teams.filter(x => force(x.id, c) > force(t, c)).length })).sort((a, b) => b.rang - a.rang);
    return { ...rangs[0], quoi: POSTE[rangs[0].c] };
  }
  // Acheteurs : le haut du classement. Vendeurs : le bas
  function marcheurs(S) {
    const rangs = Eng.table(S).map(x => x.t).filter(t => t !== S.me);
    return { acheteurs: rangs.slice(0, 6), vendeurs: rangs.slice(-6).reverse() };
  }
  // Ce qui se dit dans les coulisses, tiré de ce qui se passe vraiment
  function rumeur(S) {
    const dl = S.dl, m = marcheurs(S), vus = new Set(dl.rumeurs.map(x => x.texte));
    for (let essai = 0; essai < 8; essai++) {
      const r = pick(dl.recherches.filter(x => x.vers === undefined)), a = pick(m.acheteurs.filter(t => !Eng.humain(S, t))), v = pick(m.vendeurs.filter(t => !Eng.humain(S, t)));
      const mien = pick(Eng.humains(S).flatMap(t => Eng.roster(S, t)).filter(p => p.k?.an && Eng.ovr(p) >= 72 && !p.inj));
      const genres = [
        a !== undefined && (() => `${S.teams[a].city} serait prêt à payer cher pour ${besoin(S, a).quoi}.`),
        r && (() => `Le DG de ${S.teams[r.de].city} veut un gros retour pour ${S.P[r.i].l}.`),
        r && r.clubs.length && (() => `${S.teams[pick(r.clubs)].city} serait dans la course pour ${S.P[r.i].l}.`),
        v !== undefined && (() => `${S.teams[v].city} écoute les offres sur presque tout le monde.`),
        mien && a !== undefined && (() => { if (!dl.convoites.some(x => x.i === mien.i) && dl.convoites.length < 4) dl.convoites.push({ i: mien.i, t: a }); return S.ligue ? `Le nom de ${mien.l} circule : ${S.teams[a].city} s’y intéresse.` : `Ton nom circule : ${S.teams[a].city} regarde ${mien.l}.`; }),
      ].filter(Boolean);
      const texte = pick(genres)?.();
      if (texte && !vus.has(texte)) { dl.rumeurs.unshift({ h: dl.h, texte }); return texte; }
    }
    return null;
  }
  function ouvrirLimite(S) {
    if (!jourLimite(S) || S.dl?.yr === S.yr) return S.dl;
    C.assurer(S); D.assurer(S);
    const dispo = clubsIA(S).filter(t => t !== S.me).flatMap(t => blocDe(S, t).map(i => S.P[i])).filter(p => !p.inj).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)).slice(0, 10);
    const rangs = Eng.table(S).map(x => x.t);
    S.dl = { yr: S.yr, h: 8, fini: false, fil: [], rumeurs: [], convoites: [], faits: Object.fromEntries(Eng.humains(S).map(t => [t, Eng.chez(S, t, () => S.journal?.length || 0)])), recherches: dispo.map((p, n) => ({ i: p.i, de: p.t,
      clubs: rangs.slice(0, 16).filter(t => t !== p.t && !Eng.humain(S, t)).sort(() => R() - .5).slice(0, Math.max(1, 4 - Math.floor(n / 2))) })) };
    noterFil(S, 'Les téléphones ouvrent. Fermeture à 15 h.');
    rumeur(S); rumeur(S); rumeur(S);
    return S.dl;
  }
  // Un joueur recherché part chez un des clubs dans la course, contre un choix
  function partir(S, r) {
    const p = S.P[r.i], vaut = valeur(p, S);
    for (const t of [...r.clubs].sort(() => R() - .5)) {
      const choix = D.choixDe(S, t).filter(c => D.valeur(S, c) <= vaut * 1.3).sort((a, b) => D.valeur(S, b) - D.valeur(S, a))[0];
      if (!choix || C.espace(S, t) < C.coup(p) || refuseClause(S, p, t) || !viable(S, r.de, p, null)) continue;
      archiver(S, [[t, [p], []], [r.de, [], [choix]]]);
      changer(S, p, t); choix.t = r.de; r.vers = t;
      for (const x of [t, r.de]) S.teams[x].L = Eng.autoLines(S, x);
      noterFil(S, `${S.teams[t].city} obtient ${nom(p)} de ${S.teams[r.de].city}.`);
      return true;
    }
    return false;
  }
  function avancerLimite(S) {
    if (!enCours(S)) return null;
    const dl = S.dl, tard = dl.h >= 12, chacun = f => Eng.humains(S).forEach(t => Eng.chez(S, t, f));
    dl.h++;
    chacun(() => { S.offres = offres(S).filter(o => !(o.h <= dl.h) && valide(S, o)); });
    // Ce qui touche toute la ligue se joue une seule fois
    for (const r of dl.recherches) {
      if (r.vers !== undefined) continue;
      if (S.P[r.i].t !== r.de) { r.vers = S.P[r.i].t; continue; }
      if (R() < (dl.h >= 15 ? .5 : tard ? .28 : .12)) partir(S, r);
      else if (r.clubs.length < 5 && R() < .25) { const t = pick(clubsIA(S).filter(t => t !== r.de && !r.clubs.includes(t))); if (t !== undefined) r.clubs.push(t); }
    }
    for (let n = 0; n < (tard ? 2 : 1); n++) { const x = entreClubs(S); if (x) noterFil(S, `${S.teams[x.b].city} obtient ${nom(x.pa)} de ${S.teams[x.a].city}.`); }
    if (dl.h < 15) {
      rumeur(S); if (tard) rumeur(S);
      // Les appels : chaque DG a les siens
      chacun(() => {
        const avant = new Set(offres(S).map(o => o.id));
        if (R() < (tard ? .75 : .45)) proposer(S);
        appels(S, 3);
        for (const o of offres(S)) if (!avant.has(o.id)) { o.appel = true; o.h = dl.h + 1; if (!S.ligue) noterFil(S, `${S.teams[o.de].city} t’appelle avec une offre.`); }
      });
    } else {
      dl.fini = true; chacun(() => { S.offres = []; });
      noterFil(S, 'La date limite est passée. Le marché est fermé.');
    }
    return dl;
  }
  /* Les autres DG bougent aussi : des échanges entre eux, plus nombreux à l'approche de la date limite. */
  function entreClubs(S) {
    if (!actif(S) || S.ph !== 'season' || R() > (S.r >= limite(S) - 8 ? .9 : .3) * volume(S)) return null;
    const rangs = Eng.table(S).map(x => x.t), autres = S.teams.map(t => t.id).filter(t => !Eng.humain(S, t));
    const offerts = t => Eng.roster(S, t).sort((x, y) => Eng.ovr(y) - Eng.ovr(x)).slice(3).filter(p => p.k?.an && !p.inj && echangeable(S, p) && !intouchables(S, t).includes(p));
    const tient = (t, sort, entre) => C.espace(S, t) + C.coup(sort) - (entre ? C.coup(entre) : 0) >= 0 && viable(S, t, sort, entre ? [entre] : null);
    for (let essai = 0; essai < 24; essai++) {
      // Les clubs en reconstruction vendent, ceux qui visent la coupe achètent
      const plan = t => DG().planDe(S, t), vendeurs = autres.filter(t => plan(t) === 'reconstruction'), acheteurs = autres.filter(t => plan(t) === 'course');
      const a = vendeurs.length && R() < .5 ? pick(vendeurs) : pick(autres), restants = autres.filter(t => t !== a), cibles = plan(a) === 'reconstruction' ? acheteurs.filter(t => t !== a) : [];
      const b = cibles.length && R() < .7 ? pick(cibles) : pick(restants), pa = pick(offerts(a));
      if (!pa || refuseClause(S, pa, b)) continue;
      let pb = null, choix = null;
      // Un vendeur laisse partir un joueur en fin de contrat à un aspirant, contre un choix
      if (S.r > 15 && ((pa.k.an <= 1 && rangs.indexOf(a) >= 20 && rangs.indexOf(b) < 12) || (plan(a) === 'reconstruction' && plan(b) === 'course' && pa.age >= 29))) { const v = valeur(pa, S); choix = D.choixDe(S, b).filter(c => D.valeur(S, c) >= v * .6 && D.valeur(S, c) <= v * 1.25).sort((x, y) => Math.abs(D.valeur(S, x) - v) - Math.abs(D.valeur(S, y) - v))[0] || null; }
      if (!choix) pb = pick(offerts(b).filter(p => (p.p === 'G') === (pa.p === 'G') && p.p !== pa.p && !refuseClause(S, p, a) && Math.abs(valeur(p, S) / valeur(pa, S) - 1) < .15));
      if ((!pb && !choix) || !tient(a, pa, pb) || !tient(b, pb || { k: { sal: 0, an: 0, ret: [] } }, pa)) continue;
      const erreur = gaffe(S, a) || gaffe(S, b);
      if (!content(S, a, pb, pa, choix, null, erreur) || !content(S, b, pa, pb, null, choix, erreur)) continue;
      archiver(S, [[b, [pa], []], [a, pb ? [pb] : [], pb ? [] : [choix]]]);
      changer(S, pa, b); if (pb) changer(S, pb, a); else choix.t = a;
      for (const t of [a, b]) S.teams[t].L = Eng.autoLines(S, t);
      S.offres = offres(S).filter(o => valide(S, o));
      S.nIA = (S.nIA || 0) + 1;
      if (Math.max(Eng.ovr(pa), pb ? Eng.ovr(pb) : 0) >= 72) {
        const club = t => S.teams[t].city, contre = pb ? nom(pb) : `un ${D.nomChoix(S, choix).replace('Choix', 'choix')}`;
        Presse.publier(S, { genre: 'Transaction', titre: Presse.varie(S, 'iaT', [`${club(b)} obtient ${pa.l} de ${club(a)}`, `${pa.l} passe de ${club(a)} à ${club(b)}`, `${club(b)} frappe : ${pa.l} s’amène`, `${club(a)} laisse partir ${pa.l}`, `Transaction : ${pa.l} prend la route de ${club(b)}`, `${club(b)} se renforce avec ${pa.l}`]), corps: [Presse.varie(S, 'iaA', [`${club(a)} cède ${nom(pa)} à ${club(b)} en retour de ${contre}.`, `${nom(pa)} portera désormais les couleurs de ${club(b)}. ${club(a)} obtient ${contre}.`, `L’entente est conclue : ${club(b)} reçoit ${nom(pa)} et envoie ${contre} à ${club(a)}.`, `${club(b)} a trouvé son homme : ${nom(pa)}. En échange, ${club(a)} reçoit ${contre}.`, `${club(a)} se départit de ${nom(pa)}. ${club(b)} paie avec ${contre}.`]), Presse.varie(S, 'iaB', ['Le temps dira qui sort gagnant de l’échange.', 'Les deux clubs disent avoir comblé un besoin.', 'La décision a pris plusieurs observateurs par surprise.', 'La rumeur courait depuis quelques jours.', 'Les discussions auraient duré plusieurs jours.', 'Chacun y voit une façon de rééquilibrer son alignement.', 'Un changement d’air pour tout le monde.', 'Les deux directions se connaissent bien.', 'On s’attend à le voir en uniforme dès le prochain match.'])] });
      }
      return { a, b, pa, pb, choix };
    }
    return null;
  }

  /* Avance d'une journée, puis fait vivre le marché. Retourne les matchs joués et la nouvelle offre. */
  // Les vedettes des autres clubs qui prolongent leur contrat, ou qui préfèrent attendre l'été
  function prolongations(S) {
    const { signes, attend } = C.prolongerAutres(S), $ = n => (n / 1000).toFixed(n % 100 ? 3 : 1).replace('.', ',') + ' M$';
    for (const p of signes) if (Eng.ovr(p) >= 85) {
      const ville = S.teams[p.t].city, k = p.k.prol;
      Presse.publier(S, { genre: 'Signature', titre: Presse.varie(S, 'prolT', [`${p.l} prolonge à ${ville}`, `Prolongation pour ${p.l} à ${ville}`, `${p.l} reste à ${ville}`, `Entente entre ${p.l} et ${ville}`]), corps: [`${nom(p)}, ${p.age} ans, accepte une prolongation de ${k.an} an${k.an > 1 ? 's' : ''} à ${$(k.sal)} par saison.`, Presse.varie(S, 'prolA', ['Il ne sera pas sur le marché l’été prochain.', 'Un nom de moins pour les clubs qui préparaient leur été.', 'Les deux camps voulaient régler ça avant la fin de la saison.'])] });
    }
    for (const p of attend) {
      const ville = S.teams[p.t].city, vend = Eng.table(S).findIndex(x => x.t === p.t) >= 20;
      Presse.publier(S, { genre: 'Rumeur', titre: Presse.varie(S, 'attT', [`${p.l} veut tester le marché`, `Pas d’entente entre ${p.l} et ${ville}`, `${p.l} attendra l’été`]), corps: [`${nom(p)} ne veut pas parler de prolongation avant la fin de la saison. Son contrat avec ${ville} finit en juin.`, vend ? `${ville} pourrait l’échanger avant la date limite plutôt que de le perdre pour rien.` : `${ville} compte le garder pour les séries, même au risque de le perdre.`] });
    }
  }
  function jouer(S, live) {
    const moi = S.me, chacun = f => Eng.humains(S).map(t => [t, Eng.chez(S, t, f)]);
    chacun(() => { V.assurer(S); V.pauses(S); F.suivre(S); (typeof Finances !== 'undefined' ? Finances : require('./finances.js')).assurer(S); });
    if (S.niv) (typeof Niveaux !== 'undefined' ? Niveaux : require('./niveaux.js')).tenir(S);
    D.centrale(S); chacun(() => D.depister(S)); F.jouer(S);
    chacun(() => { V.assurer(S); G.assurer(S); });
    if (!live) (typeof Incertains !== 'undefined' ? Incertains : require('./incertains.js')).auto(S);
    const d0 = S.d, avant = new Map(chacun(() => S.nArt || 0)), presents = new Map(chacun(() => A.gradins(S))), ph = S.ph, matchs = Presse.jouer(S, live);
    prolongations(S); entreClubs(S);
    G.jour(S); chacun(() => (typeof Parcours !== 'undefined' ? Parcours : require('./parcours.js')).article(S));
    if (S.d !== d0) chacun(() => V.apresMatch(S, d0));
    Pz.jour(S);
    const offres = new Map(chacun(() => { (typeof Finances !== 'undefined' ? Finances : require('./finances.js')).jour(S, matchs, ph, d0); return dg(S, matchs, ph, avant.get(S.me), presents.get(S.me)); }));
    return { matchs, offre: offres.get(moi) };
  }
  // Les agents qui avaient demandé du temps répondent, un jour de match ou d'entraînement
  function agents(S) {
    const Ng = typeof Negociation !== 'undefined' ? Negociation : require('./negotiation.js'), Cr = typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js');
    for (const r of Ng.repondre(S)) {
      if (r.perdu) { const p = S.P[r.i]; Presse.publier(S, { genre: 'Signature', titre: `${p.l} choisit ${r.perdu}`, corps: [`${p.f} ${p.l} s’entend avec ${r.perdu}. Ton offre était aussi sur la table.`] }); } Cr.signale(S, r.i, r.ok && r.accepte ? `C’est oui. ${r.dernier}` : r.ok ? r.dernier : `L’offre ne tient plus : ${r.raison}`); S.reponses9 = (S.reponses9 || 0) + 1; }
  }
  /* Ce qu'une journée apporte au DG dont le bureau est ouvert */
  function dg(S, matchs, ph, avant, presents) {
    V.apres(S, matchs, ph);
    (typeof Rentree !== 'undefined' ? Rentree : require('./rentree.js')).jour(S);
    (typeof Vision !== 'undefined' ? Vision : require('./vision.js')).noter(S);
    (typeof Rival !== 'undefined' ? Rival : require('./rival.js')).jour(S, matchs, ph); (typeof Poste !== 'undefined' ? Poste : require('./poste.js')).jour(S);
    (typeof Personnel !== 'undefined' ? Personnel : require('./personnel.js')).jour(S, matchs, ph);
    agents(S);
    (typeof Reaction !== 'undefined' ? Reaction : require('./reaction.js')).signatures(S);
    B.apres(S, matchs, ph);
    const Ge = typeof Gestion !== 'undefined' ? Gestion : require('./gestion.js'), fait = Ge.adjoint(S);
    if (fait && !fait.rien) (typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js')).adjoint(S, fait);
    Rec.apres(S, matchs);
    (typeof Vie !== 'undefined' ? Vie : require('./vie.js')).jour(S, matchs, ph);
    (typeof Micro !== 'undefined' ? Micro : require('./micro.js')).jour(S, matchs);
    (typeof Retraite !== 'undefined' ? Retraite : require('./retraite.js')).jour(S);
    const vus = A.apres(S, presents), offre = marche(S, avant);
    DG().jour(S);
    const avantBloc = offres(S).length; appels(S);
    const duBloc = offres(S).length > avantBloc ? offres(S)[offres(S).length - 1] : null;
    // Un recruteur convaincu rapporte à son DG
    const suite = vus.map(x => proposer(S, x.joueur, x.equipe)).find(Boolean);
    // À l'approche de la date limite, les DG appellent et veulent une réponse tout de suite
    let appel = null;
    // Un club qui perd son gardien partant n'attend pas
    if (actif(S) && S.ph === 'season' && R() < .08 * volume(S)) {
      const coince = S.teams.map(t => t.id).filter(t => !Eng.humain(S, t) && urgence(S, t).gardien), second = Eng.roster(S, S.me).filter(p => p.p === 'G' && !p.inj).sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[1];
      if (coince.length && second) { appel = proposer(S, second.i, pick(coince)); if (appel) appel.appel = true; }
    }
    if (ouvert(S) && S.r >= limite(S) - 5 && R() < .6 * volume(S) && !appel) { appel = proposer(S); if (appel) appel.appel = true; }
    return appel || offre || suite || duBloc;
  }
  function marche(S, avant) {
    C.assurer(S); D.assurer(S);
    if (Eng.gel(S)) { for (const o of offres(S)) o.fin = Math.max(o.fin, Eng.GEL[1] + 4); return null; }
    // Les DG à qui je n'ai pas répondu relancent, puis retirent leur offre
    if (ouvert(S)) for (const o of offres(S)) {
      if (Eng.humain(S, o.de)) continue;
      // Une offre relancée qui ne tient plus : le DG le dit, sans rancune
      if (!valide(S, o)) { if (o.relance) { const Cr = typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js'), suj = Presse.varie(S, 'retS', ['Offre retirée', 'Je dois retirer mon offre', 'Ça ne tient plus']), mot = Presse.varie(S, 'retC', ['Ma situation a changé de mon côté : mon offre ne tient plus. On s’en reparle.', 'J’ai bougé ailleurs entre-temps. Mon offre n’est plus possible.', 'Mon alignement a changé, et mon offre tombe avec. Garde mon numéro.']); Cr.suivre(S, o.id, suj, mot) || Cr.dg(S, o.de, suj, mot, o.id); } continue; }
      const retrait = o.fin <= S.d;
      if (!retrait && (o.relance || o.fin - S.d > 5)) continue;
      o.relance = true;
      const Cr = typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js'), ecrire = (suj, texte) => Cr.suivre(S, o.id, suj, texte) || Cr.dg(S, o.de, suj, texte, o.id);
      ecrire(retrait ? Presse.varie(S, 'silR', ['Offre retirée', 'Je passe à autre chose', 'On oublie ça', 'Mon offre est tombée']) : Presse.varie(S, 'silS', ['Toujours intéressé ?', 'Mon offre t’attend', 'Des nouvelles ?', 'On fait quoi avec mon offre ?', 'Un oui ou un non ?']), DG().silence(S, o, retrait));
    }
    S.offres = offres(S).filter(o => ouvert(S) && o.fin > S.d && valide(S, o));
    if (!ouvert(S)) return null;
    // Une rumeur sur un de mes joueurs amène souvent une offre de l'équipe nommée.
    const rumeur = (S.art || []).find(a => a.id > avant && a.joueur !== undefined);
    if (rumeur && R() < .65 * volume(S)) { const o = proposer(S, rumeur.joueur, rumeur.equipe) || proposer(S, rumeur.joueur); if (o) return o; }
    return R() < .16 * volume(S) ? proposer(S) : null;
  }
  return { durete, prolongations, montee, monter, absence, peserPour, entreClubs, proposer, choixVu, vuChoix, archiver, histo, conditionFinie, retrouver, agents, echangeable, intouchables, fermeture, SITUATIONS, situation, urgence, boulet, vuPar, besoin, marcheurs, jourLimite, enCours, ouvrirLimite, avancerLimite, blocChoix, choixDispo, annoncerChoix, blocDe, MAX_BLOC, bloc, solliciter, interet, appels, annoncer, evaluer, negocier, conclure, chercher, remplacer, changer, jouer, soumettre, cote, refuseClause, proposer, accepter, refuser, valeur, ouvert, valide, limite };
})();
if (typeof module !== 'undefined') module.exports = Trade;
