/* Fabriqué par outils/anglais.js à partir de src/ligue.js : ne pas modifier ici. */
/* La ligue à plusieurs DG : création, avance d'une semaine et échanges entre humains.
   Aucun accès à la page ni au réseau. */
const Ligue = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const Dr = typeof Repechage !== 'undefined' ? Repechage : require('./draft.js');
  const Sm = typeof Semaine !== 'undefined' ? Semaine : require('./semaine.js');
  const Cont = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
  const Arch = typeof Recits !== 'undefined' ? Recits : require('./recits.js');
  const Banc = typeof Entraineurs !== 'undefined' ? Entraineurs : require('./coachs.js');
  const Car = typeof Carriere !== 'undefined' ? Carriere : require('./carriere.js');
  const Trad = typeof Trade !== 'undefined' ? Trade : require('./trade.js');
  const Room = typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js');
  const Gest = typeof Gestion !== 'undefined' ? Gestion : require('./gestion.js');
  const Mail = typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js');
  const Back = typeof Coulisses !== 'undefined' ? Coulisses : require('./backstage.js');
  const Cmp = typeof Camp !== 'undefined' ? Camp : require('./camp.js');
  const Reac = typeof Reaction !== 'undefined' ? Reaction : require('./reaction.js');
  const Actu = typeof News !== 'undefined' ? News : require('./news.js');
  const DELAIS = [24, 48, 72, 0]; // heures ; 0 : la ligue attend toujours tout le monde
  const HEURE = 3600000, DUREE_OFFRE = 7;

  /* Transforme une partie neuve en ligue : `autres` sont les clubs des autres DG. */
  function creer(S, autres, delai = 48) {
    if (S.ligue || S.r) throw new Error('A league is created with a new game.');
    const clubs = [S.me, ...autres];
    if (new Set(clubs).size !== clubs.length || clubs.some(t => !S.teams[t])) throw new Error('Each GM must have their own team.');
    // Chaque nouveau bureau part de celui d'origine, avant que les modules le remplissent
    const neuf = {};
    for (const k of Eng.BUREAU) if (k in S) neuf[k] = S[k];
    const modele = JSON.stringify(neuf);
    S.ligue = { humains: clubs, delai: DELAIS.includes(delai) ? delai : 48 };
    S.bureaux = {};
    for (const t of autres) S.bureaux[t] = JSON.parse(modele);
    for (const t of clubs) Eng.chez(S, t, () => { Back.assurer(S); Room.assurer(S); Gest.assurer(S); });
    return S;
  }

  // Autour de la date limite, personne n'avance sans les autres
  const grandMoment = S => S.ph === 'season' && S.r >= Trad.limite(S) - 5 && S.r < Trad.limite(S);
  /* Où en est la ligue : la semaine à jouer, ou l'étape de la saison morte. */
  const enCamp = S => S.ligue.humains.some(t => Eng.chez(S, t, () => Cmp.actif(S)));
  const etape = S => enCamp(S) ? 'camp' : Trad.jourLimite(S) ? 'limite' : Cont.enJuillet(S) ? 'juillet' : S.ph === 'done' ? 'loterie' : S.ph === 'intersaison' ? 'depart' : S.ph === 'repechage' ? (Dr.termine(S) ? 'marche' : 'repechage') : 'semaine';
  const auMicro = S => S.ph === 'repechage' && !Dr.termine(S) ? S.rep.tours[S.rep.n].t : null;
  const humains = S => S.ligue.humains;
  // Ce qui empêche chaque DG de commencer la saison
  const obstacles = (S, t) => Eng.chez(S, t, () => Cont.obstacles(S));

  /* `prets` : { club: heure du clic }. Dit si la ligue peut passer à la suite. Le délai ne vaut que
     pour les semaines : au repêchage, au marché et au départ, on attend tout le monde. */
  function peutAvancer(S, prets, maintenant) {
    const dg = humains(S), la = dg.filter(t => prets[t]), e = etape(S);
    if (e === 'repechage') return { ok: false, attente: 'repechage' };
    if (e === 'depart' && dg.some(t => obstacles(S, t).length)) return { ok: false, attente: 'effectif' };
    if (la.length === dg.length) return { ok: true };
    if (e !== 'semaine' || !la.length || !S.ligue.delai) return { ok: false, attente: 'tous' };
    if (grandMoment(S)) return { ok: false, attente: 'date-limite' };
    const fin = Math.min(...la.map(t => prets[t])) + S.ligue.delai * HEURE;
    return maintenant >= fin ? { ok: true, force: true } : { ok: false, attente: 'delai', fin };
  }

  /* ---------- Les matchs entre DG ---------- */
  // Le jour du calendrier d'une ronde, et sa date écrite
  const jourDe = Eng.jourDe;
  const date = (yr, d) => new Date(Date.UTC(2025 + yr, 9, 2 + d)).toLocaleDateString('en-US', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const entreDg = (S, a, b) => a !== b && Eng.humain(S, a) && Eng.humain(S, b);
  // Les matchs entre DG de la saison en cours, lus au calendrier et dans les séries
  function saison(S) {
    const l = [], garder = (b, x) => { if (entreDg(S, b.h, b.a)) l.push({ yr: S.yr, h: b.h, a: b.a, s: [...b.s], x: b.x || 0, ...x }); };
    (S.res || []).forEach((jour, r) => (jour || []).forEach(b => garder(b, { r })));
    (S.po || []).flat().forEach((ser, n) => ser.g.forEach((b, g) => garder(b, { po: true, n, g })));
    return l;
  }
  // Tous les duels, des saisons passées à aujourd'hui
  const duels = S => [...(S.ligue.duels || []), ...saison(S)];
  // Ceux qui s'en viennent : au calendrier, ou la série en cours
  function prochains(S) {
    if (S.ph === 'season') return S.sched.slice(S.r).flatMap((jour, k) => jour.filter(g => entreDg(S, g[0], g[1])).map(g => ({ h: g[0], a: g[1], d: S.d + jourDe(S.r + k) - jourDe(S.r) })));
    const serie = S.ph === 'playoffs' && S.po[S.po.length - 1].find(x => entreDg(S, x.a, x.b) && Math.max(...x.w) < 4);
    return serie ? [{ serie: true, h: serie.a, a: serie.b, w: [...serie.w] }] : [];
  }
  // Ceux que la prochaine semaine jouera
  const cetteSemaine = S => prochains(S).filter(m => m.serie || m.d < S.d + 7);
  const nomClub = (S, t) => `${S.teams[t].city} ${S.teams[t].nick}`;
  const pointage = (S, m) => `${nomClub(S, m.a)} ${m.s[1]}, ${nomClub(S, m.h)} ${m.s[0]}${m.x ? ' (overtime)' : ''}`;
  // Un mot de la ligue dans le courriel de chaque DG
  function prevenir(S, suj, corps) {
    for (const t of humains(S)) Eng.chez(S, t, () => {
      Mail.assurer(S);
      S.mail.unshift({ id: ++S.courrier.n, d: S.d, yr: S.yr, lu: false, drap: false, etat: 'recu', dos: 'dg', eq: humains(S).find(x => x !== t), de: 'League office', role: 'Two-player league', suj, corps });
    });
  }
  function annoncer(S) {
    const v = cetteSemaine(S);
    if (!v.length) return;
    const lignes = v.map(m => m.serie ? `Series between ${nomClub(S, m.h)} and ${nomClub(S, m.a)}: ${m.w[0]} to ${m.w[1]}.` : `${date(S.yr, m.d)}: ${nomClub(S, m.a)} at ${nomClub(S, m.h)}.`);
    prevenir(S, v[0].serie ? 'You’re facing each other in the playoffs' : 'Your teams play each other this week', [...lignes, 'Check your lines before tapping “Ready.”']);
  }

  /* Joue la suite : sept jours de calendrier, ou l'étape de la saison morte. */
  function avancer(S) {
    const e = etape(S), deja = e === 'semaine' ? saison(S).length : 0;
    jouer(S, e);
    // Le bilan de l’entre-saison, pour chaque DG : photo à la fin de la saison, note quand la suivante commence.
    // Fait ici, une seule fois et sur la partie commune, pour que les deux appareils ne l’écrivent pas en même temps
    const ete = ['done', 'repechage', 'intersaison'].includes(S.ph);
    for (const t of humains(S)) Eng.chez(S, t, () => {
      if (ete && !S.ete) S.ete = Reac.photo(S);
      else if (S.ph === 'season' && S.ete) { Reac.bilanEte(S); delete S.ete; }
      if (!Cmp.actif(S)) Actu.avantSaison(S);
    });
    if (e === 'semaine') {
      const joues = saison(S).slice(deja);
      if (joues.length) prevenir(S, joues.length > 1 ? 'Your game results' : 'Your game result', joues.map(m => `${pointage(S, m)}.`));
    }
    if (e === 'semaine' || e === 'depart') annoncer(S);
    // La semaine s'arrête au matin de la date limite : l'horloge commune démarre à 8 h
    if (e === 'semaine' && Trad.jourLimite(S)) { Trad.ouvrirLimite(S); prevenir(S, 'It’s trade deadline day', ['The clock is shared: each hour moves ahead when you’re both ready.', 'The market closes at 3 p.m.']); }
    return S;
  }
  function jouer(S, e) {
    if (e === 'camp') {
      // Trois « Prêt » pour les journées, un dernier pour les coupures
      for (const t of humains(S)) Eng.chez(S, t, () => { if (S.camp.jour < Cmp.JOURS) Cmp.avancer(S); else if (!Cmp.terminer(S).ok) { S.camp.garde = S.camp.invites.filter(i => S.P[i].t === S.me); Cmp.terminer(S); } });
    } else if (e === 'juillet') Cont.avancerJuillet(S);
    else if (e === 'limite') { if (Trad.enCours(S)) Trad.avancerLimite(S); else Trad.ouvrirLimite(S); }
    else if (e === 'semaine') {
      const d0 = S.d, ph = S.ph;
      for (let n = 0; n < 7 && S.ph === ph && S.d < d0 + 7 && S.ph !== 'done' && !Trad.jourLimite(S); n++) Trad.jouer(S);
      // Les séries sont finies : le combine est le même pour tous
      if (S.ph === 'done') for (const t of humains(S)) Eng.chez(S, t, () => Sm.ouvrir(S));
    } else if (e === 'loterie') { for (const t of humains(S)) Eng.chez(S, t, () => Sm.deleguer(S)); Dr.ouvrir(S, true); tourner(S); }
    else if (e === 'marche') fermer(S);
    else if (e === 'depart' && humains(S).every(t => !obstacles(S, t).length) && Cont.commencer(S)) {
      S.pred = Eng.table(S).map(x => x.t);
      for (const t of humains(S)) Eng.chez(S, t, () => { S.bilan = null; Cmp.ouvrir(S); });
    }
  }

  /* ---------- Repêchage à tour de rôle ---------- */
  // L'ordinateur choisit jusqu'au prochain tour d'un DG
  function tourner(S) { while (S.ph === 'repechage' && !Dr.termine(S) && !Eng.humain(S, auMicro(S))) if (!Dr.pas(S)) break; return S; }
  function choisir(S, t, i) {
    if (auMicro(S) !== t || !Eng.chez(S, t, () => Dr.repecher(S, i, true))) return false;
    tourner(S); return true;
  }
  function adjoint(S, t) {
    if (auMicro(S) !== t || !Eng.humain(S, t)) return false;
    Eng.chez(S, t, () => Dr.choisirAuto(S)); tourner(S); return true;
  }

  /* ---------- Du repêchage au marché des agents libres ---------- */
  function fermer(S) {
    if (S.ph === 'repechage' && Dr.termine(S)) for (const t of humains(S)) Eng.chez(S, t, () => { Sm.noter(S); delete S.semaine; });
    if (!Dr.fermer(S)) return false;
    const chacun = f => humains(S).forEach(t => Eng.chez(S, t, f));
    // Les duels de la saison qui finit restent au dossier
    (S.ligue.duels ||= []).push(...saison(S).map(({ yr, h, a, s, x, po }) => ({ yr, h, a, s, x, po })));
    // Ce qui touche toute la ligue se joue une seule fois ; la part de chaque DG, dans son bureau
    Arch.archiver(S); (typeof Potentiel !== 'undefined' ? Potentiel : require('./potentiel.js')).ete(S); Banc.intersaison(S); Eng.replay(S);
    chacun(() => { S.suivis = []; S.news ||= []; S.majeurs = []; delete S.gala; });
    const avant = new Map(humains(S).map(t => [t, Eng.roster(S, t).map(p => p.i)]));
    Cont.ouvrir(S);
    chacun(() => { S.bilan = { retraites: avant.get(S.me).filter(i => S.P[i].t === -2), partis: avant.get(S.me).filter(i => S.P[i].t === -1) }; });
    const moi = S.me;
    Back.intersaison(S); Car.intersaison(S);
    chacun(() => { if (S.me !== moi) { Car.assurer(S); Car.viser(S); } Arch.chandails(S); });
    Dr.entreSaison(S); Dr.assurer(S);
    chacun(() => { S.art = []; S.vus = []; S.offres = []; (typeof Retraite !== 'undefined' ? Retraite : require('./retraite.js')).ete(S); });
    Cont.ouvrirJuillet(S);
    S.P.forEach(p => delete p.ech);
    return true;
  }

  /* Offre d'un DG à un autre, vue par celui qui offre. Chaque côté : { joueur, choix } ou { joueurs: [], choix: [] } */
  const liste = v => v === null || v === undefined ? [] : [].concat(v);
  function offrir(S, de, a, mien, leur) {
    if (de === a || !Eng.humain(S, de) || !Eng.humain(S, a)) return { ok: false, raison: 'This offer goes from one GM to another.' };
    return Eng.chez(S, a, () => {
      const lot = { miens: liste(leur.joueurs ?? leur.joueur), cm: liste(leur.choix), leurs: liste(mien.joueurs ?? mien.joueur), cl: liste(mien.choix) };
      if (!(lot.miens.length + lot.cm.length) || !(lot.leurs.length + lot.cl.length)) return { ok: false, raison: 'Each side has to give up something.' };
      const o = { id: (S.nOffre = (S.nOffre || 0) + 1), de, humain: true, fin: S.d + DUREE_OFFRE, veut: lot.miens[0] ?? null, cm: lot.cm[0] ?? null, donne: lot.leurs[0] ?? null, cl: lot.cl[0] ?? null };
      // Un joueur et un choix au plus : l'offre garde sa forme simple
      if (Object.values(lot).some(l => l.length > 1)) o.lot = lot;
      if (Trad.fermeture(S)) return { ok: false, raison: Trad.fermeture(S) };
      if (!Trad.valide(S, o)) return { ok: false, raison: (o.lot && Trad.evaluer(S, { t: de, ...lot }).raison) || 'This trade doesn’t work: roster or salary cap.' };
      (S.offres ||= []).push(o);
      return { ok: true, id: o.id };
    });
  }

  /* Un vrai message d'un DG à l'autre : il arrive dans son courriel. */
  const LONGUEUR = 1000;
  function ecrire(S, de, a, sujet, texte) {
    if (de === a || !Eng.humain(S, de) || !Eng.humain(S, a)) return { ok: false, raison: 'This message goes from one GM to another.' };
    // Ce qu'un joueur tape ne doit jamais être lu comme du code par la page
    const net = x => String(x || '').replace(/</g, '‹').replace(/>/g, '›').replace(/&/g, 'et').trim();
    const corps = net(texte).slice(0, LONGUEUR), suj = net(sujet).slice(0, 80) || 'Message';
    if (!corps) return { ok: false, raison: 'The message is empty.' };
    const ville = S.teams[de].city;
    return Eng.chez(S, a, () => {
      Mail.assurer(S);
      S.mail.unshift({ id: ++S.courrier.n, d: S.d, yr: S.yr, lu: false, drap: false, etat: 'recu', dos: 'dg', vrai: de, eq: de, de: `${ville} GM`, role: ville, suj, corps: corps.split(/\n+/) });
      return { ok: true };
    });
  }

  return { DELAIS, saison, duels, prochains, cetteSemaine, annoncer, date, creer, etape, auMicro, obstacles, peutAvancer, grandMoment, avancer, tourner, choisir, adjoint, offrir, ecrire };
})();
if (typeof module !== 'undefined') module.exports = Ligue;
