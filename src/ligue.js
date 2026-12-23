/* La ligue à plusieurs DG : création, avance d'une semaine et échanges entre humains.
   Aucun accès à la page ni au réseau. */
const Ligue = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const Dr = typeof Repechage !== 'undefined' ? Repechage : require('./draft.js');
  const Cont = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
  const Arch = typeof Recits !== 'undefined' ? Recits : require('./recits.js');
  const Banc = typeof Entraineurs !== 'undefined' ? Entraineurs : require('./coachs.js');
  const Car = typeof Carriere !== 'undefined' ? Carriere : require('./carriere.js');
  const Trad = typeof Trade !== 'undefined' ? Trade : require('./trade.js');
  const Room = typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js');
  const Gest = typeof Gestion !== 'undefined' ? Gestion : require('./gestion.js');
  const Mail = typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js');
  const Back = typeof Coulisses !== 'undefined' ? Coulisses : require('./backstage.js');
  const DELAIS = [24, 48, 72, 0]; // heures ; 0 : la ligue attend toujours tout le monde
  const HEURE = 3600000, DUREE_OFFRE = 7;

  /* Transforme une partie neuve en ligue : `autres` sont les clubs des autres DG. */
  function creer(S, autres, delai = 48) {
    if (S.ligue || S.r) throw new Error('Une ligue se crée avec une partie neuve.');
    const clubs = [S.me, ...autres];
    if (new Set(clubs).size !== clubs.length || clubs.some(t => !S.teams[t])) throw new Error('Chaque DG doit avoir son propre club.');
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
  const etape = S => S.ph === 'done' ? 'loterie' : S.ph === 'intersaison' ? 'depart' : S.ph === 'repechage' ? (Dr.termine(S) ? 'marche' : 'repechage') : 'semaine';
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

  /* Joue la suite : sept jours de calendrier, ou l'étape de la saison morte. */
  function avancer(S) {
    const e = etape(S);
    if (e === 'semaine') {
      const d0 = S.d, ph = S.ph;
      for (let n = 0; n < 7 && S.ph === ph && S.d < d0 + 7 && S.ph !== 'done'; n++) Trad.jouer(S);
    } else if (e === 'loterie') { Dr.ouvrir(S, true); tourner(S); }
    else if (e === 'marche') fermer(S);
    else if (e === 'depart' && humains(S).every(t => !obstacles(S, t).length) && Cont.commencer(S)) {
      S.pred = Eng.table(S).map(x => x.t);
      for (const t of humains(S)) Eng.chez(S, t, () => { S.bilan = null; });
    }
    return S;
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
    if (!Dr.fermer(S)) return false;
    const chacun = f => humains(S).forEach(t => Eng.chez(S, t, f));
    // Ce qui touche toute la ligue se joue une seule fois ; la part de chaque DG, dans son bureau
    Arch.archiver(S); Banc.intersaison(S); Eng.replay(S);
    chacun(() => { S.suivis = []; S.news ||= []; S.majeurs = []; delete S.gala; });
    const avant = new Map(humains(S).map(t => [t, Eng.roster(S, t).map(p => p.i)]));
    Cont.ouvrir(S);
    chacun(() => { S.bilan = { retraites: avant.get(S.me).filter(i => S.P[i].t === -2), partis: avant.get(S.me).filter(i => S.P[i].t === -1) }; });
    const moi = S.me;
    Back.intersaison(S); Car.intersaison(S);
    chacun(() => { if (S.me !== moi) { Car.assurer(S); Car.viser(S); } Arch.chandails(S); });
    Dr.entreSaison(S); Dr.assurer(S);
    chacun(() => { S.art = []; S.vus = []; S.offres = []; });
    S.P.forEach(p => delete p.ech);
    return true;
  }

  /* Offre d'un DG à un autre. `mien` et `leur` : { joueur, choix }, vus par celui qui offre. */
  function offrir(S, de, a, mien, leur) {
    if (de === a || !Eng.humain(S, de) || !Eng.humain(S, a)) return { ok: false, raison: 'Cette offre va d’un DG à un autre.' };
    return Eng.chez(S, a, () => {
      const o = { id: (S.nOffre = (S.nOffre || 0) + 1), de, humain: true, fin: S.d + DUREE_OFFRE,
        veut: leur.joueur ?? null, cm: leur.choix ?? null, donne: mien.joueur ?? null, cl: mien.choix ?? null };
      if ((o.veut === null && o.cm === null) || (o.donne === null && o.cl === null)) return { ok: false, raison: 'Chaque côté doit céder quelque chose.' };
      if (!Trad.ouvert(S)) return { ok: false, raison: 'Le marché est fermé.' };
      if (!Trad.valide(S, o)) return { ok: false, raison: 'Cet échange ne passe pas : effectif ou plafond salarial.' };
      (S.offres ||= []).push(o);
      return { ok: true, id: o.id };
    });
  }

  /* Un vrai message d'un DG à l'autre : il arrive dans son courrier. */
  const LONGUEUR = 1000;
  function ecrire(S, de, a, sujet, texte) {
    if (de === a || !Eng.humain(S, de) || !Eng.humain(S, a)) return { ok: false, raison: 'Ce message va d’un DG à un autre.' };
    // Ce qu'un joueur tape ne doit jamais être lu comme du code par la page
    const net = x => String(x || '').replace(/</g, '‹').replace(/>/g, '›').replace(/&/g, 'et').trim();
    const corps = net(texte).slice(0, LONGUEUR), suj = net(sujet).slice(0, 80) || 'Message';
    if (!corps) return { ok: false, raison: 'Le message est vide.' };
    const ville = S.teams[de].city;
    return Eng.chez(S, a, () => {
      Mail.assurer(S);
      S.mail.unshift({ id: ++S.courrier.n, d: S.d, yr: S.yr, lu: false, drap: false, etat: 'recu', dos: 'dg', vrai: de, eq: de, de: `DG ${ville}`, role: ville, suj, corps: corps.split(/\n+/) });
      return { ok: true };
    });
  }

  return { DELAIS, creer, etape, auMicro, obstacles, peutAvancer, grandMoment, avancer, tourner, choisir, adjoint, offrir, ecrire };
})();
if (typeof module !== 'undefined') module.exports = Ligue;
