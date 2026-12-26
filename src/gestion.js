/* Actions de directeur général : liste des blessés à long terme, ballottage et arbitrage salarial.
   Aucun accès à la page. Montants en milliers de dollars. */
const Gestion = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const C = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
  const F = typeof Ferme !== 'undefined' ? Ferme : require('./farm.js');
  const R = () => Math.random(), arrondi = x => Math.round(x / 25) * 25;
  const nom = p => `${p.f} ${p.l}`, non = raison => ({ ok: false, raison });
  const note = (S, x) => { S.news.unshift([S.d, x, S.me]); S.news.length = Math.min(S.news.length, 40); };

  // Une partie déjà en cours : mes blessés de longue durée sont déjà sur la liste
  function assurer(S) {
    if (S.bal) return S;
    S.bal = [];
    for (const p of Eng.roster(S, S.me)) if (p.inj >= C.LTIR_JOURS) { p.ltir = true; if (C.saisonFinie(S, p)) p.ltirS = true; }
    return S;
  }

  /* ---------- Liste des blessés à long terme ---------- */
  /* ---------- Soins : des choix pour les blessures, chacun avec son risque ---------- */
  const articulaire = w => /ligament|entorse|épaule|labrum|ménisque|poignet|cheville/.test(w) && !/opéré|réparation|ablation/.test(w);
  /* Les choix de soins. min et max : jours d'absence ; risque : 0 à 1 ; aggrave : le risque est une aggravation, pas une rechute */
  function soins(S, p) {
    if (p.t !== S.me || !p.inj || p.soin || p.iw.startsWith('commotion')) return [];
    const j = Math.round, l = [{ cle: 'repos', nom: 'Repos', min: p.inj, max: p.inj, risque: Eng.risqueRepos(p) }], joue = r => 1 - Math.pow(1 - r, p.inj + 7);
    if (p.inj >= 21) {
      if (articulaire(p.iw)) l.push({ cle: 'operation', nom: 'Opération', min: j(p.inj * 1.35), max: j(p.inj * 1.35), risque: .03 }, { cle: 'readaptation', nom: 'Réadaptation', min: j(p.inj * .8), max: j(p.inj * .8), risque: .33 });
      l.push({ cle: 'specialiste', nom: 'Spécialiste', min: j(p.inj * .7) + 7, max: j(p.inj * 1.3) + 7, risque: .05 });
    } else if (p.inj <= (S.ph === 'playoffs' ? 20 : 10)) l.push({ cle: 'jouer', nom: 'Jouer blessé', min: 0, max: 0, risque: joue(.04), aggrave: true, duree: p.inj + 7 });
    if (S.ph === 'playoffs' && p.inj > 10 && p.inj < 21) l.push({ cle: 'precipiter', nom: 'Précipiter le retour', min: 0, max: 0, risque: joue(.09), aggrave: true, duree: p.inj + 7 });
    return l.length > 1 ? l : [];
  }
  // Ce que la médecin recommande, et pourquoi
  function conseilMedical(S, p) {
    const l = soins(S, p), a = cle => l.find(x => x.cle === cle), series = S.ph === 'season' ? Eng.jourDe(S.sched.length) + 5 - Eng.auj(S) : 0, avant = x => x && S.ph === 'season' && x.max <= series;
    if (!l.length) return null;
    if (a('jouer') || a('precipiter')) return { cle: 'repos', texte: S.ph === 'playoffs' ? 'Je sais que ce sont les séries. Mais s’il joue, il peut perdre bien plus que quelques matchs.' : 'Quelques jours de patience. S’il joue, il risque d’en manquer beaucoup plus.' };
    if (!a('operation')) return p.inj >= 60 ? { cle: 'specialiste', texte: 'Pour une absence aussi longue, je veux un deuxième avis.' } : { cle: 'repos', texte: 'Rien à opérer ici. Il faut laisser le temps faire.' };
    if (avant(a('operation'))) return { cle: 'operation', texte: 'C’est plus long, mais il revient avant les séries, et ça va tenir.' };
    if (avant(a('repos'))) return { cle: 'repos', texte: 'Une opération lui ferait rater le début des séries. Le repos est le bon compromis.' };
    if (avant(a('readaptation'))) return { cle: 'readaptation', texte: 'C’est la seule façon de l’avoir au début des séries. Le risque est réel.' };
    return { cle: 'operation', texte: S.ph === 'season' ? 'Il ne reviendra pas à temps pour les séries. Aussi bien régler le problème pour de bon.' : 'On a le temps. Aussi bien régler le problème pour de bon.' };
  }
  function soigner(S, i, cle, tirage = R) {
    const p = S.P[i];
    if (!soins(S, p).some(x => x.cle === cle)) return non('Ce choix n’est plus possible.');
    const avant = p.inj, moral = n => { p.moral = Math.max(0, Math.min(100, (p.moral ?? 70) + n)); };
    let suite = '';
    if (cle === 'repos') { p.risque = Eng.risqueRepos(p); suite = `repos, absent ${Eng.duree(p.inj)}`; }
    else if (cle === 'operation') { p.inj = Math.round(p.inj * 1.35); p.risque = .03; moral(p.age < 32 ? 3 : -4); suite = `opération, absent ${Eng.duree(p.inj)}`; }
    else if (cle === 'readaptation') { p.inj = Math.round(p.inj * .8); p.risque = .33; moral(p.age < 32 ? -3 : 4); suite = `réadaptation, absent ${Eng.duree(p.inj)}`; }
    else if (cle === 'specialiste') {
      const t = tirage(), f = t < .4 ? .7 : t < .8 ? 1 : 1.3;
      p.inj = Math.round(p.inj * f) + 7; p.risque = .05;
      suite = `le spécialiste ${f < 1 ? 'est plus optimiste' : f > 1 ? 'trouve que c’est plus grave que prévu' : 'confirme le diagnostic'} : ${Eng.duree(p.inj)}`;
    } else { p.joue = { iw: p.iw, j: avant + 7, risque: cle === 'precipiter' ? .09 : .04 }; p.inj = 0; p.c = Math.min(p.c, 62); moral(3); suite = 'il joue malgré la blessure'; }
    if (p.inj) { p.soin = cle; p.rechute = false; }
    (typeof Suites !== 'undefined' ? Suites : require('./suites.js')).soin(S, p, cle);
    note(S, `${nom(p)} : ${suite}.`);
    return { ok: true, suite };
  }
  const admissibles = S => Eng.roster(S, S.me).filter(p => !p.ltir && p.inj >= C.LTIR_JOURS);
  const liste = S => Eng.roster(S, S.me).filter(p => p.ltir);
  function placer(S, i) {
    const p = S.P[i];
    if (p.t !== S.me || p.ltir) return non('Ce joueur ne peut pas être placé sur la liste.');
    if (p.inj < C.LTIR_JOURS) return non(`Il faut une absence d’au moins ${C.LTIR_JOURS} jours.`);
    p.ltir = true; if (C.saisonFinie(S, p)) p.ltirS = true;
    note(S, `${nom(p)} placé sur la liste des blessés à long terme${p.ltirS ? ', saison terminée' : ''}.`);
    return { ok: true, saison: !!p.ltirS };
  }
  // Le joueur revient seulement si son salaire entre de nouveau sous le plafond
  // En séries, seuls les joueurs en uniforme comptent : il peut toujours revenir
  const manque = (S, p) => S.ph === 'playoffs' ? 0 : Math.max(0, C.soulage(S, p) - C.espace(S, S.me));
  function activer(S, i) {
    const p = S.P[i];
    if (p.t !== S.me || !p.ltir) return non('Ce joueur n’est pas sur la liste.');
    if (p.ltirS) return non('Il a été déclaré absent pour toute la saison, séries comprises. Il revient au prochain camp.');
    if (p.inj) return non('Il n’est pas encore rétabli.');
    if (manque(S, p)) return non('Pas assez d’espace : libère d’abord du salaire (renvoi ou échange).');
    p.ltir = false; delete p.ltirA;
    note(S, `${nom(p)} revient de la liste des blessés à long terme.`);
    return { ok: true };
  }

  /* ---------- Ballottage ---------- */
  // Une journée dans la LNH ; trois ici, parce que tu avances d'un match à l'autre
  const DUREE = 3, MAX = 5, GARDE = { F: 12, D: 6, G: 2 };
  // Un club ne se dégarnit jamais sous ce qu'il lui faut pour jouer
  const enTrop = (S, t, p) => Eng.roster(S, t).filter(q => Eng.cat(q) === Eng.cat(p)).length > GARDE[Eng.cat(p)];
  const interesse = (S, t, p) => Eng.roster(S, t).length < C.limiteEffectif(S) && C.coup(p) <= C.espace(S, t)
    && Eng.ovr(p) > Math.min(...Eng.roster(S, t).filter(q => Eng.cat(q) === Eng.cat(p)).map(q => Eng.ovr(q))) + 2;
  function transferer(S, p, t) {
    const de = p.t; p.t = t; p.recl = 1; p.ltir = false; delete p.ltirS; delete p.ltirA; p.reclame = false; delete p.ir; delete p.vv; delete p.papier;
    if (de >= 0 && !Eng.humain(S, de)) S.teams[de].L = Eng.autoLines(S, de);
    if (!Eng.humain(S, t)) S.teams[t].L = Eng.autoLines(S, t);
    const pris = new Set(Eng.roster(S, t).filter(x => x !== p).map(x => x.n));
    while (p.p !== 'G' && pris.has(p.n)) p.n = p.n >= 98 ? 2 : p.n + 1;
  }
  // Un club place un joueur marginal au ballottage
  function placerAutre(S) {
    const clubs = S.teams.filter(t => !Eng.humain(S, t.id)).sort(() => R() - .5);
    for (const t of clubs) {
      const p = Eng.roster(S, t.id).filter(p => C.ballottage(p) && p.k.an > 0 && p.k.cl !== 'NMC' && !p.inj && !S.bal.some(b => b.i === p.i)
        && enTrop(S, t.id, p))
        .sort((a, b) => Eng.ovr(a) - Eng.ovr(b))[0];
      if (p) { S.bal.push({ i: p.i, de: t.id, jour: S.d, reclame: false }); return p; }
    }
    return null;
  }
  // Un joueur au ballottage m'aide s'il est nettement meilleur que mon plus faible régulier en santé et entre sous mon plafond
  function utile(S, p) {
    if (C.coup(p) > C.espace(S, S.me)) return null;
    const L = S.teams[S.me].L, k = Eng.cat(p), lui = Eng.ovr(p);
    const faible = (k === 'F' ? L.F.flat() : k === 'D' ? L.D.flat() : L.G).map(i => S.P[i]).filter(q => !Eng.absent(S, q)).sort((a, b) => Eng.ovr(a) - Eng.ovr(b))[0];
    return faible && lui >= Eng.ovr(faible) + 2 ? { faible: faible.i, gain: lui - Eng.ovr(faible), plein: C.places(S, S.me) >= C.limiteEffectif(S) } : null;
  }
  function reclamer(S, i) {
    const b = S.bal.find(b => b.i === i), p = S.P[i];
    if (!b || p.t !== b.de) return non('Ce joueur n’est plus au ballottage.');
    if (C.places(S, S.me) >= C.limiteEffectif(S)) return non(`Ton équipe a déjà ${C.MAX_EFFECTIF} joueurs.`);
    if (C.coup(p) > C.espace(S, S.me)) return non('Pas assez d’espace sous le plafond.');
    b.reclame = b.reclame === S.me ? false : S.me;
    return { ok: true, reclame: b.reclame === S.me };
  }
  // Appelé après chaque journée : règle les réclamations et renouvelle la liste
  function jour(S) {
    assurer(S);
    if (S.ph === 'season' || S.ph === 'playoffs') C.conformer(S);
    if (S.ph !== 'season') { S.bal = []; return S; }
    const ordre = C.priorite(S);
    S.bal = S.bal.filter(b => {
      const p = S.P[b.i];
      if (p.t !== b.de || !enTrop(S, b.de, p)) return false;
      // Une ancienne sauvegarde notait seulement « oui »
      const dg = b.reclame === true ? S.me : b.reclame;
      if (dg !== false && dg !== undefined) return Eng.chez(S, dg, () => {
        // La priorité va au club le moins bien classé
        const devant = S.teams.map(t => t.id).filter(t => !Eng.humain(S, t) && t !== b.de && ordre.indexOf(t) < ordre.indexOf(S.me) && interesse(S, t, p) && R() < .35).sort((x, y) => ordre.indexOf(x) - ordre.indexOf(y))[0];
        if (devant !== undefined) { transferer(S, p, devant); note(S, `${nom(p)} réclamé par ${S.teams[devant].city}, qui avait priorité sur toi.`); }
        else if (C.coup(p) <= C.espace(S, S.me) && C.places(S, S.me) < C.limiteEffectif(S)) { transferer(S, p, S.me); note(S, `${nom(p)} réclamé au ballottage : il se joint à ton équipe.`); }
        else note(S, `Réclamation de ${nom(p)} annulée : plus de place sous le plafond.`);
        return false;
      });
      if (S.d - b.jour < DUREE) return true;
      // Personne ne l'a réclamé : il descend au club-école
      const preneur = ordre.filter(t => !Eng.humain(S, t) && t !== b.de && interesse(S, t, p) && R() < .3)[0];
      if (preneur !== undefined) transferer(S, p, preneur);
      else { p.t = -4; p.ferme = b.de; S.teams[b.de].L = Eng.autoLines(S, b.de); }
      return false;
    });
    if (S.bal.length < MAX && !Eng.gel(S) && R() < .45) {
      const p = placerAutre(S);
      if (p) for (const t of Eng.humains(S)) Eng.chez(S, t, () => {
        // Seulement un vrai gain, et pas plus d'une fois aux dix jours
        const x = utile(S, p); if (!x || x.gain < 5 || (S.dernBal?.yr === S.yr && S.d - S.dernBal.d < 10)) return;
        S.dernBal = { yr: S.yr, d: S.d }; S.alertesBal = (S.alertesBal || 0) + 1;
        (typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js')).ballottage(S, p, x);
      });
    }
    return S;
  }

  /* ---------- Arbitrage salarial ---------- */
  // Agent libre avec restriction comptant au moins trois saisons
  const SEUIL_DESISTEMENT = 4850;
  const annees = p => { const a = p.age - (p.sais || 0); return a <= 20 ? 4 : a === 21 ? 3 : a <= 23 ? 2 : 1; };
  const arbitrable = (S, p) => C.enSuspens(S, p) && !C.autonome(p) && p.sais >= annees(p);
  function audience(S, i, an) {
    const p = S.P[i];
    if (!arbitrable(S, p) || p.arb) return non('Ce joueur n’est pas admissible à l’arbitrage.');
    if (an !== 1 && an !== 2) return non('Un contrat d’arbitrage dure un ou deux ans.');
    const juste = C.marche(S, p), borne = x => Math.max(C.minimum(S.yr), Math.min(C.maximum(S.yr, S), arrondi(x)));
    const offre = borne(Math.max(C.qualificative(S, p), juste * .82)), demande = borne(Math.max(offre, juste * 1.18));
    const sal = borne(Math.max(offre, Math.min(demande, juste * (.9 + R() * .22))));
    const decision = { an, offre, demande, sal }, signe = sal < SEUIL_DESISTEMENT;
    p.arb = decision;
    if (signe) accepter(S, i);
    return { ok: true, ...decision, signe };
  }
  function accepter(S, i) {
    const p = S.P[i];
    if (!p.arb || !C.enSuspens(S, p)) return non('Aucune décision en attente.');
    p.k = { sal: p.arb.sal, an: p.arb.an, type: 'STD', cl: null, ret: [] };
    note(S, `Arbitrage : ${nom(p)} signe à ${(p.k.sal / 1000).toFixed(3).replace('.', ',')} M$ pour ${p.k.an} an${p.k.an > 1 ? 's' : ''}.`);
    delete p.arb;
    return { ok: true };
  }
  // Seulement si la décision atteint le seuil : le joueur devient libre
  function desister(S, i) {
    const p = S.P[i];
    if (!p.arb || p.arb.sal < SEUIL_DESISTEMENT) return non('Cette décision ne permet pas de désistement.');
    delete p.arb; C.laisser(S, i);
    note(S, `${nom(p)} devient libre : tu t’es désisté de la décision de l’arbitre.`);
    return { ok: true };
  }

  /* ---------- Remplacer les absents : un plan proposé, que le DG confirme ---------- */
  const habilles = L => [...L.F.flat(), ...L.D.flat(), ...L.G];
  const absents = S => habilles(S.teams[S.me].L).filter(i => Eng.absent(S, S.P[i]));
  // Liste à long terme, rappels au besoin, puis le remplaçant direct de chaque absent
  function preparer(S) {
    const ltir = admissibles(S).map(p => p.i), rappels = []; let raison = '';
    for (const i of ltir) placer(S, i);
    // Pas assez de joueurs en santé : on rappelle le meilleur du club-école
    for (const [cat, n] of [['F', 12], ['D', 6], ['G', 2]]) {
      let manque = n - Eng.roster(S, S.me).filter(p => Eng.cat(p) === cat && !Eng.absent(S, p)).length;
      for (const p of S.P.filter(p => p.t === -4 && p.ferme === S.me && Eng.cat(p) === cat && !Eng.absent(S, p)).sort((a, b) => Eng.ovr(b) - Eng.ovr(a))) {
        if (manque <= 0) break;
        const x = F.rappeler(S, p.i); if (x.ok) { rappels.push(p.i); manque--; } else raison ||= x.raison;
      }
    }
    const soir = Eng.gameLines(S, S.me, false), L = S.teams[S.me].L;
    L.F = soir.F; L.D = soir.D; L.G = soir.G; L.PP = soir.PP; L.PK = soir.PK;
    return { ltir, rappels, raison };
  }
  // Ce qui changerait, sans toucher à rien : une ligne par absent
  function releve(S) {
    const sortis = absents(S), avant = S.teams[S.me].L, copie = JSON.parse(JSON.stringify(S)), plan = preparer(copie), apres = copie.teams[S.me].L;
    const places = L => [...L.F.flatMap(l => l.map((i, k) => [['AG', 'C', 'AD'][k], i])), ...L.D.flat().map(i => ['D', i]), ...L.G.map(i => ['G', i])];
    const nouveaux = places(apres);
    const lignes = places(avant).map(([poste, i], n) => ({ poste, i, par: nouveaux[n][1] })).filter(x => sortis.includes(x.i))
      .map(x => ({ ...x, par: x.par === x.i ? null : x.par }));
    return { ...plan, sortis, lignes, rien: !plan.ltir.length && !lignes.some(x => x.par != null) };
  }
  function appliquerReleve(S) {
    const plan = releve(S);
    if (plan.rien) return plan;
    // On garde l'alignement d'avant : il revient quand les blessés reviennent
    const garde = S.retour?.yr === S.yr ? S.retour : { yr: S.yr, L: JSON.parse(JSON.stringify(S.teams[S.me].L)), sortis: [], rappels: [] };
    garde.sortis = [...new Set([...garde.sortis, ...plan.sortis])]; garde.rappels.push(...plan.rappels);
    preparer(S); S.retour = garde;
    return plan;
  }
  // L'adjoint s'en occupe, sauf si le DG a choisi de décider lui-même. L'alignement du DG reste la référence :
  // chaque jour, celui du soir en est refait. Un rétabli reprend donc sa place, et un changement du DG est gardé.
  const adjointActif = S => S.adjointBlesses === undefined ? !S.ligue : !!S.adjointBlesses;
  const GROUPES = ['F', 'D', 'G', 'PP', 'PK', 'SO', 'SX'], copier = x => JSON.parse(JSON.stringify(x));
  function reference(S, L, r) {
    const ref = copier(r.L), mien = i => S.P[i].t === S.me;
    const unites = (A, g) => g === 'G' ? [A.G] : A?.[g] || [];
    for (const g of GROUPES) unites(L, g).forEach((l, x) => l.forEach((i, y) => {
      const u = unites(ref, g)[x], pose = r.pose && unites(r.pose, g)[x];
      if (u && ((pose && pose[y] !== i) || !mien(u[y]))) u[y] = i;
    }));
    // Fusionner place par place peut mettre un joueur deux fois dans une unité spéciale : on garde alors celle d'aujourd'hui
    for (const g of ['PP', 'PK', 'SO', 'SX']) unites(ref, g).forEach((u, x) => { if (new Set(u).size !== u.length && unites(L, g)[x]) ref[g][x] = copier(L[g][x]); });
    const h = habilles(ref);
    return new Set(h).size === h.length && h.every(mien) ? ref : copier(L);
  }
  // Les nouvelles règles de la semaine : gel des Fêtes, droits qui achèvent, blessé rétabli sans place
  function prevenir(S, attente) {
    if (S.ph !== 'season') return;
    const Cr = typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js'), D = typeof Repechage !== 'undefined' ? Repechage : require('./draft.js'), j = Eng.GEL[0] - Eng.auj(S);
    for (const p of attente) Cr.avis(S, `ir:${S.yr}:${S.d}:${p.i}`, `${nom(p)} est rétabli`, [`${nom(p)} peut revenir au jeu, mais ta formation compte déjà ${C.MAX_EFFECTIF} joueurs.`, 'Il attend sur la liste des blessés. Envoie ou échange quelqu’un, et il reprend sa place tout de suite.'], p.i);
    if (j > 0 && j <= 6) Cr.avis(S, `gel:${S.yr}`, 'Le gel des Fêtes approche', ['Du 20 au 27 décembre, personne ne peut échanger ni renvoyer un joueur. Les rappels restent permis.', 'Les autres DG le savent aussi : le téléphone va sonner plus souvent d’ici là.']);
    // Fin mars : les saisons junior sont finies, les espoirs peuvent venir aider
    const Pj = typeof Parcours !== 'undefined' ? Parcours : require('./parcours.js'), venus = S.r >= S.sched.length * .945 ? D.espoirs(S, S.me).filter(p => F.junior(S, p) && Pj.juniorFini(S, p)) : [];
    if (venus.length) Cr.avis(S, `finjr:${S.yr}`, 'Leur saison junior est finie', [`${venus.map(nom).join(', ')} : ${venus.length > 1 ? 'ils peuvent' : 'il peut'} maintenant te rejoindre ou finir l’année au club-école.`, 'Ce rappel ne compte pas dans tes cinq. Sous 10 matchs avec toi, séries comprises, son contrat ne perd pas d’année. Sans contrat, il peut faire un essai au club-école.', 'Tu les trouves dans Équipe, Espoirs.']);
    (typeof Espoirs !== 'undefined' ? Espoirs : require('./espoirs.js')).jour(S);
    // Au 10e match, une année de contrat passe : le DG l'apprend pendant qu'il peut encore choisir
    for (const p of Eng.roster(S, S.me)) if (p.k?.type === 'ELC' && p.k.an > 0 && p.age <= 19 && !p.inj && (p.s[0] === 8 || p.s[0] === 9)) Cr.avis(S, `dix:${S.yr}:${p.i}`, `${nom(p)} : une année de contrat se joue`, [`${nom(p)} a ${p.s[0]} matchs avec toi. Au 10e, une année de son contrat passe.`, F.junior(S, p) ? 'S’il aide ton équipe, garde-le. Sinon, renvoie-le avant : tu gardes son année, mais il finit la saison dans le junior.' : 'S’il aide ton équipe, garde-le. Sinon, renvoie-le avant et tu gardes son année.'], p.i);
    const n = S.sched.length, moment = S.r >= n - 8 ? 2 : S.r >= Math.round(n * .81) ? 1 : 0, l = moment ? D.finissants(S, S.me) : [];
    if (l.length) Cr.avis(S, `droits:${S.yr}:${moment}`, moment === 2 ? 'Dernier rappel : tes espoirs non signés' : 'Des droits achèvent', [`Tu perds les droits de ${l.length > 1 ? 'ces espoirs' : 'cet espoir'} cet été, après le repêchage, si tu ne signes rien :`, ...l.map(p => `${nom(p)}, ${p.p}, ${p.age} ans, potentiel ${D.lettre(p)}.`), 'Tu peux signer dans Équipe, Espoirs. Chaque contrat compte dans ta limite de 50.']);
  }
  function adjoint(S) { (typeof Espoirs !== 'undefined' ? Espoirs : require('./espoirs.js')).fermer(S); (typeof Discipline !== 'undefined' ? Discipline : require('./discipline.js')).jour(S); (typeof Bruit !== 'undefined' ? Bruit : require('./bruit.js')).jour(S); (typeof Suites !== 'undefined' ? Suites : require('./suites.js')).jour(S); (typeof Travail !== 'undefined' ? Travail : require('./travail.js')).jour(S); const attente = F.suivre(S), r = relayer(S); F.finUrgences(S); F.suivre(S); prevenir(S, attente.filter(p => p.ir && p.t === S.me)); return r; }
  function relayer(S) {
    if (S.ph === 'done' && S.retour) {
      // La saison est finie : les rappelés retournent au club-école et ton alignement revient
      const L = S.teams[S.me].L, ref = S.retour.pose ? reference(S, L, S.retour) : null;
      for (const i of S.retour.rappels) { const p = S.P[i]; if (p.t === S.me && !(ref && habilles(ref).includes(i))) { p.t = -4; p.ferme = S.me; } }
      S.teams[S.me].L = ref && ['F', 'D', 'G', 'PP', 'PK'].every(g => (ref[g] || []).flat().every(i => S.P[i].t === S.me)) ? ref : Eng.autoLines(S, S.me);
      delete S.retour; return null;
    }
    if (!adjointActif(S) || !['season', 'playoffs'].includes(S.ph)) return null;
    const club = S.teams[S.me], r = S.retour?.yr === S.yr ? S.retour : null, avant = r ? r.sortis : [];
    if (!r && !absents(S).length && !Eng.roster(S, S.me).some(p => (p.ltir && !p.ltirS || p.ir) && !p.inj)) return null;
    const ref = r ? reference(S, club.L, r) : copier(club.L), rappels = r ? r.rappels : [];
    const renvoyer = garde => { for (const i of [...rappels]) { const p = S.P[i]; if (p.t !== S.me) rappels.splice(rappels.indexOf(i), 1); else if (!garde.includes(i) && !F.ballottage(p) && F.renvoyer(S, i).ok) rappels.splice(rappels.indexOf(i), 1); } };
    // Un rétabli quitte la liste à long terme dès que son salaire entre ; au besoin, un rappelé redescend
    for (const p of Eng.roster(S, S.me).filter(p => p.ltir && !p.ltirS && !p.inj)) if (!activer(S, p.i).ok) { renvoyer([]); activer(S, p.i); }
    if (Eng.roster(S, S.me).some(p => p.ir && !p.inj && !p.ltir)) { renvoyer([]); F.suivre(S); }
    club.L = ref;
    // Un rappelé qu'on vient de renvoyer était peut-être dans cet alignement : quelqu'un du club prend sa place
    for (const i of new Set(GROUPES.flatMap(g => g === 'G' ? ref.G : (ref[g] || []).flat()))) if (S.P[i]?.t !== S.me) F.remplacer(S, S.me, i);
    const sortis = absents(S), lignes = [], monte = []; let raison = '';
    if (!sortis.length) {
      renvoyer(habilles(ref)); club.L = ref;
      // Un rappelé qui devrait passer au ballottage reste, jusqu'à la fin de la saison
      if (rappels.length) S.retour = { yr: S.yr, L: copier(ref), sortis: [], rappels, pose: copier(ref) }; else delete S.retour;
      return null;
    }
    for (const [cat, n] of [['F', 12], ['D', 6], ['G', 2]]) {
      let manque = n - Eng.roster(S, S.me).filter(p => Eng.cat(p) === cat && !Eng.absent(S, p)).length;
      if (manque > 0) for (const p of S.P.filter(p => p.t === -4 && p.ferme === S.me && Eng.cat(p) === cat && !Eng.absent(S, p)).sort((a, b) => Eng.ovr(b) - Eng.ovr(a))) {
        if (manque <= 0) break;
        const x = F.rappeler(S, p.i); if (x.ok) { rappels.push(p.i); monte.push(p.i); manque--; } else raison ||= x.raison;
      }
    }
    // Rappeler ou renvoyer peut toucher l'alignement : on repart toujours de la référence
    const garde = copier(ref); club.L = copier(ref);
    const soir = Eng.gameLines(S, S.me, false);
    renvoyer(habilles(soir)); club.L = copier(garde);
    for (const g of ['F', 'D', 'G', 'PP', 'PK']) club.L[g] = soir[g];
    const places = L => [...L.F.flatMap(l => l.map((i, k) => [['AG', 'C', 'AD'][k], i])), ...L.D.flat().map(i => ['D', i]), ...L.G.map(i => ['G', i])], neufs = places(club.L);
    places(garde).forEach(([poste, i], n) => { if (sortis.includes(i) && !avant.includes(i)) lignes.push({ poste, i, par: neufs[n][1] === i ? null : neufs[n][1] }); });
    S.retour = { yr: S.yr, L: garde, sortis, rappels, pose: copier(club.L) };
    return { ltir: [], rappels: monte, raison, sortis, lignes, rien: !lignes.length };
  }
  const revenus = S => S.retour?.yr === S.yr && S.retour.sortis.length > 0 && S.retour.sortis.every(i => !S.P[i].inj && !S.P[i].sus && !S.P[i].conge);
  function retablir(S) {
    const r = S.retour;
    if (!r) return non('Rien à rétablir.');
    // Les rappelés retournent à l'école s'ils le peuvent sans passer par le ballottage
    for (const i of r.rappels) { const p = S.P[i]; if (p.t === S.me && !F.ballottage(p)) F.renvoyer(S, i); }
    for (const i of r.sortis) if (S.P[i].t === S.me && S.P[i].ltir && !activer(S, i).ok) return non('Libère d’abord du salaire pour réactiver ton blessé.');
    const complet = habilles(r.L).every(i => S.P[i].t === S.me);
    S.teams[S.me].L = complet ? r.L : Eng.autoLines(S, S.me);
    delete S.retour;
    return { ok: true, complet };
  }

  return { utile, conseilMedical, soins, soigner, releve, appliquerReleve, adjoint, adjointActif, revenus, retablir, absents, assurer, admissibles, liste, placer, activer, manque, DUREE, placerAutre, reclamer, jour, SEUIL_DESISTEMENT, arbitrable, audience, accepter, desister };
})();
if (typeof module !== 'undefined') module.exports = Gestion;
