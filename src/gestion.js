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
    for (const p of Eng.roster(S, S.me)) if (p.inj >= C.LTIR_JOURS) p.ltir = true;
    return S;
  }

  /* ---------- Liste des blessés à long terme ---------- */
  /* ---------- Soins : des choix pour les blessures, chacun avec son risque ---------- */
  const articulaire = w => /ligament|entorse|épaule|labrum|ménisque|poignet|cheville/.test(w) && !/opéré|réparation|ablation/.test(w);
  function soins(S, p) {
    if (p.t !== S.me || !p.inj || p.soin) return [];
    const commotion = p.iw.startsWith('commotion'), j = Math.round, d = Eng.duree, l = [];
    if (commotion) return l;
    if (p.inj >= 21) {
      if (articulaire(p.iw)) l.push({ cle: 'operation', nom: 'Opération', detail: `Absent ${d(j(p.inj * 1.35))}. Très peu de rechutes.` },
        { cle: 'readaptation', nom: 'Réadaptation', detail: `Absent ${d(j(p.inj * .8))}. Risque de rechute d’environ 1 sur 3.` });
      l.push({ cle: 'specialiste', nom: 'Voir un spécialiste', detail: 'Une semaine de plus, puis un vrai diagnostic : souvent mieux, parfois pire que prévu.' });
    } else if (p.inj <= 10) l.push({ cle: 'jouer', nom: 'Jouer blessé', detail: 'Disponible tout de suite, diminué. La blessure peut s’aggraver.' });
    if (S.ph === 'playoffs' && p.inj > 10 && p.inj <= 21) l.push({ cle: 'precipiter', nom: 'Précipiter le retour', detail: 'En uniforme tout de suite, pour les séries. Gros risque d’aggraver.' });
    return l;
  }
  function soigner(S, i, cle, tirage = R) {
    const p = S.P[i];
    if (!soins(S, p).some(x => x.cle === cle)) return non('Ce choix n’est plus possible.');
    const avant = p.inj, moral = n => { p.moral = Math.max(0, Math.min(100, (p.moral ?? 70) + n)); };
    let suite = '';
    if (cle === 'operation') { p.inj = Math.round(p.inj * 1.35); p.risque = .03; moral(p.age < 32 ? 3 : -4); suite = `opération, absent ${Eng.duree(p.inj)}`; }
    else if (cle === 'readaptation') { p.inj = Math.round(p.inj * .8); p.risque = .33; moral(p.age < 32 ? -3 : 4); suite = `réadaptation, absent ${Eng.duree(p.inj)}`; }
    else if (cle === 'specialiste') {
      const t = tirage(), f = t < .4 ? .7 : t < .8 ? 1 : 1.3;
      p.inj = Math.round(p.inj * f) + 7; p.risque = .05;
      suite = `le spécialiste ${f < 1 ? 'est plus optimiste' : f > 1 ? 'trouve que c’est plus grave que prévu' : 'confirme le diagnostic'} : ${Eng.duree(p.inj)}`;
    } else { p.joue = { iw: p.iw, j: avant + 7, risque: cle === 'precipiter' ? .09 : .04 }; p.inj = 0; p.c = Math.min(p.c, 62); moral(3); suite = 'il joue malgré la blessure'; }
    if (p.inj) p.soin = cle;
    note(S, `${nom(p)} : ${suite}.`);
    return { ok: true, suite };
  }
  const admissibles = S => Eng.roster(S, S.me).filter(p => !p.ltir && p.inj >= C.LTIR_JOURS);
  const liste = S => Eng.roster(S, S.me).filter(p => p.ltir);
  function placer(S, i) {
    const p = S.P[i];
    if (p.t !== S.me || p.ltir) return non('Ce joueur ne peut pas être placé sur la liste.');
    if (p.inj < C.LTIR_JOURS) return non(`Il faut une absence d’au moins ${C.LTIR_JOURS} jours.`);
    p.ltir = true;
    note(S, `${nom(p)} placé sur la liste des blessés à long terme.`);
    return { ok: true };
  }
  // Le joueur revient seulement si son salaire entre de nouveau sous le plafond
  const manque = (S, p) => Math.max(0, C.coup(p) - C.espace(S, S.me));
  function activer(S, i) {
    const p = S.P[i];
    if (p.t !== S.me || !p.ltir) return non('Ce joueur n’est pas sur la liste.');
    if (p.inj) return non('Il n’est pas encore rétabli.');
    if (manque(S, p)) return non('Pas assez d’espace : libère d’abord du salaire (renvoi ou échange).');
    p.ltir = false;
    note(S, `${nom(p)} revient de la liste des blessés à long terme.`);
    return { ok: true };
  }

  /* ---------- Ballottage ---------- */
  const DUREE = 9, MAX = 5, GARDE = { F: 12, D: 6, G: 2 };
  // Un club ne se dégarnit jamais sous ce qu'il lui faut pour jouer
  const enTrop = (S, t, p) => Eng.roster(S, t).filter(q => Eng.cat(q) === Eng.cat(p)).length > GARDE[Eng.cat(p)];
  const interesse = (S, t, p) => Eng.roster(S, t).length < C.limiteEffectif(S) && C.coup(p) <= C.espace(S, t)
    && Eng.ovr(p) > Math.min(...Eng.roster(S, t).filter(q => Eng.cat(q) === Eng.cat(p)).map(q => Eng.ovr(q))) + 2;
  const rang = (S, t) => Eng.table(S).findIndex(x => x.t === t);
  function transferer(S, p, t) {
    const de = p.t; p.t = t; p.ltir = false; p.reclame = false;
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
  function reclamer(S, i) {
    const b = S.bal.find(b => b.i === i), p = S.P[i];
    if (!b || p.t !== b.de) return non('Ce joueur n’est plus au ballottage.');
    if (Eng.roster(S, S.me).length >= C.limiteEffectif(S)) return non(`Ton équipe a déjà ${C.MAX_EFFECTIF} joueurs.`);
    if (C.coup(p) > C.espace(S, S.me)) return non('Pas assez d’espace sous le plafond.');
    b.reclame = b.reclame === S.me ? false : S.me;
    return { ok: true, reclame: b.reclame === S.me };
  }
  // Appelé après chaque journée : règle les réclamations et renouvelle la liste
  function jour(S) {
    assurer(S);
    if (S.ph === 'season' || S.ph === 'playoffs') C.conformer(S);
    if (S.ph !== 'season') { S.bal = []; return S; }
    S.bal = S.bal.filter(b => {
      const p = S.P[b.i];
      if (p.t !== b.de || !enTrop(S, b.de, p)) return false;
      // Une ancienne sauvegarde notait seulement « oui »
      const dg = b.reclame === true ? S.me : b.reclame;
      if (dg !== false && dg !== undefined) return Eng.chez(S, dg, () => {
        // La priorité va au club le moins bien classé
        const devant = S.teams.map(t => t.id).filter(t => !Eng.humain(S, t) && t !== b.de && rang(S, t) > rang(S, S.me) && interesse(S, t, p) && R() < .35).sort((x, y) => rang(S, y) - rang(S, x))[0];
        if (devant !== undefined) { transferer(S, p, devant); note(S, `${nom(p)} réclamé par ${S.teams[devant].city}, qui avait priorité sur toi.`); }
        else if (C.coup(p) <= C.espace(S, S.me) && Eng.roster(S, S.me).length < C.limiteEffectif(S)) { transferer(S, p, S.me); note(S, `${nom(p)} réclamé au ballottage : il se joint à ton équipe.`); }
        else note(S, `Réclamation de ${nom(p)} annulée : plus de place sous le plafond.`);
        return false;
      });
      if (S.d - b.jour < DUREE) return true;
      // Personne ne l'a réclamé : il descend au club-école
      const preneur = S.teams.map(t => t.id).filter(t => !Eng.humain(S, t) && t !== b.de && interesse(S, t, p) && R() < .3)[0];
      if (preneur !== undefined) transferer(S, p, preneur);
      else { p.t = -4; p.ferme = b.de; S.teams[b.de].L = Eng.autoLines(S, b.de); }
      return false;
    });
    if (S.bal.length < MAX && R() < .45) placerAutre(S);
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
    const juste = C.marche(S, p), borne = x => Math.max(C.minimum(S.yr), Math.min(C.maximum(S.yr), arrondi(x)));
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
  // Un trou dans un trio : le meilleur d'en dessous monte s'il vaut vraiment mieux que le réserviste
  function boucher(S, groupe, postes, refus, chaines) {
    const valeur = (p, k) => Eng.ovr(p) * Eng.fit(p, postes[k]), pris = new Set(groupe.flat());
    const sain = i => !Eng.absent(S, S.P[i]) && S.P[i].t === S.me;
    const reste = () => Eng.roster(S, S.me).filter(p => Eng.cat(p) === (postes[0] === 'D' ? 'D' : 'F') && !Eng.absent(S, p) && !pris.has(p.i));
    const nomGroupe = postes[0] === 'D' ? 'paire' : 'trio';
    for (let l = 0; l < groupe.length; l++) for (let k = 0; k < postes.length; k++) {
      let [a, b] = [l, k];
      const absent = groupe[a][b];
      if (sain(absent) || refus.has(`abs:${absent}`)) continue;
      while (!sain(groupe[a][b])) {
        const banc = reste().sort((x, y) => valeur(y, b) - valeur(x, b))[0];
        const bas = groupe.flatMap((ligne, x) => x > a ? ligne.map((i, y) => [x, y, i]) : []).filter(([, , i]) => sain(i)).sort((x, y) => valeur(S.P[y[2]], b) - valeur(S.P[x[2]], b))[0];
        if (bas && (!banc || valeur(S.P[bas[2]], b) > valeur(banc, b) + 1.5)) {
          groupe[a][b] = bas[2]; groupe[bas[0]][bas[1]] = absent;
          (chaines[absent] ||= []).push({ entre: bas[2], vers: a, depuis: bas[0], groupe: nomGroupe });
          [a, b] = [bas[0], bas[1]];
        } else if (banc) { groupe[a][b] = banc.i; pris.add(banc.i); (chaines[absent] ||= []).push({ entre: banc.i, vers: a, depuis: -1, groupe: nomGroupe }); }
        else break;
      }
    }
  }
  // Applique le plan moins ce que le DG a refusé ; retourne la chaîne de mouvements par absent
  function derouler(S, plan, refus) {
    for (const i of plan.ltir) if (!refus.has(`ltir:${i}`)) placer(S, i);
    for (const i of plan.rappels) if (!refus.has(`rappel:${i}`)) F.rappeler(S, i);
    const t = S.teams[S.me], L = JSON.parse(JSON.stringify(t.L)), chaines = {};
    boucher(S, L.F, ['AG', 'C', 'AD'], refus, chaines); boucher(S, L.D, ['D', 'D'], refus, chaines);
    t.L = L;
    const soir = Eng.gameLines(S, S.me);
    soir.G.forEach((i, j) => { const x = L.G[j]; if (x !== i && Eng.absent(S, S.P[x]) && !refus.has(`abs:${x}`)) { L.G[j] = i; (chaines[x] ||= []).push({ entre: i, vers: j, depuis: -1, groupe: 'gardien' }); } });
    L.PP = soir.PP; L.PK = soir.PK;
    return chaines;
  }
  function releve(S, refus = new Set()) {
    const sortis = absents(S);
    const copie = JSON.parse(JSON.stringify(S)), plan = { ltir: admissibles(copie).map(p => p.i), rappels: [] };
    for (const i of plan.ltir) if (!refus.has(`ltir:${i}`)) placer(copie, i);
    // Pas assez de joueurs en santé : on rappelle le meilleur du club-école
    for (const [cat, n] of [['F', 12], ['D', 6], ['G', 2]]) {
      const sains = () => Eng.roster(copie, S.me).filter(p => Eng.cat(p) === cat && !Eng.absent(copie, p)).length;
      const ecole = copie.P.filter(p => p.t === -4 && p.ferme === S.me && Eng.cat(p) === cat && !Eng.absent(copie, p)).sort((a, b) => Eng.ovr(b) - Eng.ovr(a));
      let manque = n - sains();
      for (const p of ecole) {
        if (manque <= 0) break;
        // Un rappel refusé reste affiché, barré
        if (refus.has(`rappel:${p.i}`)) { plan.rappels.push(p.i); manque--; }
        else if (F.rappeler(copie, p.i).ok) { plan.rappels.push(p.i); manque--; }
      }
    }
    const essai = JSON.parse(JSON.stringify(S)), chaines = derouler(essai, plan, refus);
    // Les cartes proposées : une par décision, refusées comprises
    const complet = derouler(JSON.parse(JSON.stringify(S)), plan, new Set([...refus].filter(c => !c.startsWith('abs:'))));
    const cartes = [...plan.ltir.map(i => ({ cle: `ltir:${i}`, i })), ...plan.rappels.map(i => ({ cle: `rappel:${i}`, i })),
      ...sortis.filter(i => chaines[i] || complet[i]).map(i => ({ cle: `abs:${i}`, i, etapes: chaines[i] || complet[i] }))].map(c => ({ ...c, ok: !refus.has(c.cle) }));
    return { ...plan, sortis, cartes, mouvements: Object.values(chaines).flat(), rien: !cartes.length };
  }
  function appliquerReleve(S, refus = new Set()) {
    const plan = releve(S, refus), L = JSON.parse(JSON.stringify(S.teams[S.me].L));
    // On garde l'alignement d'avant : il revient quand les blessés reviennent
    const traites = plan.sortis.filter(i => !refus.has(`abs:${i}`));
    if (!plan.cartes.some(c => c.ok)) return plan;
    const garde = S.retour?.yr === S.yr ? S.retour : { yr: S.yr, L, sortis: [], rappels: [] };
    garde.sortis = [...new Set([...garde.sortis, ...traites])]; garde.rappels.push(...plan.rappels.filter(i => !refus.has(`rappel:${i}`)));
    derouler(S, plan, refus); S.retour = garde;
    return plan;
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

  return { soins, soigner, releve, appliquerReleve, revenus, retablir, absents, assurer, admissibles, liste, placer, activer, manque, DUREE, placerAutre, reclamer, jour, SEUIL_DESISTEMENT, arbitrable, audience, accepter, desister };
})();
if (typeof module !== 'undefined') module.exports = Gestion;
