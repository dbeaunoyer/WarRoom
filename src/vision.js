/* La vision du propriétaire : ce qu'il attend de toi sur trois saisons. Il la fixe selon la force du club, tu peux en
   discuter une fois au début, et il tranche dès que le but est atteint, ou au bout des trois ans.
   S.vision : { t, an, k, res: [{ yr, serie, tour, jeunes }], dit, fin }. an : la première saison ; fin : 'tenu' ou 'rate'. Aucun accès à la page. */
const Vision = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const Pr = () => typeof News !== 'undefined' ? News : require('./news.js'), V = () => typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js'), Fi = () => typeof Finances !== 'undefined' ? Finances : require('./finances.js');
  const borne = x => Math.max(0, Math.min(100, x)), DUREE = 3, AVANT = 10, JEUNES = 3, MATCHS = 40;
  // Du plus patient au plus pressé
  const PLANS = [
    { k: 'r', nom: 'Rebâtir', texte: 'Bâtir avec les jeunes et revenir en séries', but: `En trois ans : faire les séries une fois, et donner ${MATCHS} matchs à trois joueurs de 23 ans et moins dans une même saison.`, mot: 'Je sais où on en est. Prends le temps qu’il faut, mais montre-moi que ça avance.' },
    { k: 's', nom: 'S’installer en séries', texte: 'Faire les séries deux fois en trois ans', but: 'En trois ans : faire les séries au moins deux fois.', mot: 'Une bonne année par hasard ne m’intéresse pas. Je veux un club qu’on voit au printemps.' },
    { k: 'c', nom: 'Viser la Coupe', texte: 'Atteindre la demi-finale au moins une fois', but: 'En trois ans : te rendre en demi-finale au moins une fois.', mot: 'Ce groupe-là peut gagner. La fenêtre est ouverte, et elle ne le restera pas toujours.' },
  ];
  const plan = k => PLANS.find(p => p.k === k), rangPlan = k => PLANS.findIndex(p => p.k === k);
  const selon = r => r <= 8 ? 'c' : r <= 21 ? 's' : 'r';
  // Le plan promis quand un autre club est venu te chercher passe avant tout
  const choisir = S => S.visionPromis?.t === S.me ? S.visionPromis.k : selon((S.pred || []).indexOf(S.me) + 1 || 18);
  const courante = S => !S.ligue && S.vision?.t === S.me ? S.vision : null;

  // Une nouvelle vision au début d'une saison ; une partie déjà commencée en reçoit une avant la mi-saison
  function assurer(S) {
    if (S.ligue || S.ph !== 'season' || S.r > 40) return S;
    const v = courante(S);
    if (!v || v.fin && v.fini < S.yr || S.yr >= v.an + DUREE) S.vision = { t: S.me, an: S.yr, k: choisir(S), res: [], deb: S.r }, delete S.visionPromis;
    return S;
  }
  const atteint = v => { const n = v.res.filter(x => x.serie).length; return v.k === 'r' ? n >= 1 && v.res.some(x => x.jeunes >= JEUNES) : v.k === 's' ? n >= 2 : v.res.some(x => x.tour >= 3); };
  // Le but ne peut plus être atteint : seulement deux séries ratées sur trois le disent avant la fin
  const perdu = (v, reste) => v.k === 's' && v.res.filter(x => x.serie).length + reste < 2;
  /* Les deux premières saisons d'un club à rebâtir : personne ne te demande les séries, et ton poste ne tient pas à ça.
     Si l'équipe est déjà bonne, il redevient exigeant, sauf quand il t'a accordé du temps */
  const patient = S => { const v = courante(S); return !!v && v.k === 'r' && !v.fin && S.yr - v.an < 2 && (v.dit === 'b' || ((S.pred || []).indexOf(S.me) + 1 || 18) > 16); };

  function suivi(S) {
    const v = courante(S); if (!v) return null;
    const p = plan(v.k), n = v.res.filter(x => x.serie).length, j = v.res.some(x => x.jeunes >= JEUNES), no = Math.min(DUREE, S.yr - v.an + 1);
    const etat = v.fin === 'tenu' ? 'tenu' : v.fin ? 'rate' : v.k === 's' && no === DUREE && n < 2 || v.k !== 's' && no === DUREE ? 'presse' : 'cours';
    return { k: v.k, nom: p.nom, texte: p.texte, but: p.but, dire: p.mot, an: no, sur: DUREE, etat, mot: { tenu: 'Vision réalisée.', rate: 'Vision manquée.', presse: 'Dernière année pour y arriver.', cours: `Année ${no} de ${DUREE}` }[etat], res: v.res, series: n, jeunes: j };
  }

  /* ---------- En parler, une seule fois ---------- */
  function discussion(S) {
    const v = courante(S); if (!v || v.dit || v.fin || S.ph !== 'season' || S.yr !== v.an || S.r - (v.deb || 0) >= AVANT) return null;
    const i = rangPlan(v.k), ind = V().indice, sous = Fi().actif(S) ? 'Ton budget monte de 3 M$' : '';
    return { ...suivi(S), choix: [
      ...(i < 2 ? [{ k: 'h', nom: 'Viser plus haut', but: PLANS[i + 1].but, effet: { ...ind({ conf: 6 }), ...(sous ? { note: sous } : {}) } }] : []),
      { k: 'g', nom: 'Accepter sa vision', but: PLANS[i].but, effet: ind({ conf: 1 }) },
      ...(i > 0 ? [{ k: 'b', nom: 'Demander du temps', but: PLANS[i - 1].but, effet: ind({ conf: -8 }) }] : [])] };
  }
  function repondre(S, k) {
    const x = discussion(S); if (!x || !x.choix.some(c => c.k === k)) return false;
    const v = S.vision; v.dit = k; S.confiance = borne((S.confiance ?? 60) + { h: 6, g: 1, b: -8 }[k]);
    if (k !== 'g') v.k = PLANS[rangPlan(v.k) + (k === 'h' ? 1 : -1)].k;
    if (k === 'h' && Fi().actif(S)) S.fin.budget += 3000;
    return true;
  }

  /* ---------- Au bout de chaque saison ---------- */
  const TOURS = ['Hors des séries', 'Séries : première ronde', 'Séries : deuxième ronde', 'Séries : demi-finale', 'Séries : finale'];
  function noter(S) {
    const v = courante(S); if (!v || v.fin || S.ph !== 'done' || v.res.some(x => x.yr === S.yr)) return;
    const dedans = r => r.some(s => s.a === S.me || s.b === S.me), tour = (S.po || []).filter(dedans).length;
    v.res.push({ yr: S.yr, serie: tour > 0, tour, jeunes: S.P.filter(p => p.t === S.me && p.age <= 23 && p.s?.[0] >= (p.p === 'G' ? MATCHS / 2 : MATCHS)).length, ...(S.champ === S.me ? { coupe: 1 } : {}) });
    const reste = v.an + DUREE - 1 - S.yr, p = plan(v.k), ici = v.res.at(-1);
    if (atteint(v)) return trancher(S, true);
    if (reste <= 0 || perdu(v, reste)) return trancher(S, false);
    const avance = v.k === 'r' ? ici.serie || ici.jeunes >= JEUNES : ici.serie;
    S.confiance = borne((S.confiance ?? 60) + (avance ? 3 : v.k === 'r' ? 0 : -3));
    Pr().publier(S, { genre: 'Propriétaire', titre: avance ? 'Le propriétaire voit son plan avancer' : 'Le plan du propriétaire prend du retard', corps: [`Sa vision sur trois ans : ${p.texte.toLowerCase()}.`, reste > 1 ? 'Il reste deux saisons pour y arriver.' : 'Il reste une saison pour y arriver.'] });
  }
  function trancher(S, tenu) {
    const v = S.vision, p = plan(v.k); v.fin = tenu ? 'tenu' : 'rate'; v.fini = S.yr;
    S.confiance = borne((S.confiance ?? 60) + (tenu ? 15 : v.k === 'r' ? -10 : -14)); Eng.noterDg(S, tenu ? 8 : -5, tenu ? 'Vision du propriétaire réalisée' : 'Vision du propriétaire manquée');
    if (Fi().actif(S)) S.visionB = tenu ? 4000 : -2000;
    Pr().publier(S, { genre: 'Propriétaire', titre: tenu ? 'Le propriétaire a eu ce qu’il voulait' : 'Le propriétaire attendait mieux', corps: [`Sa vision sur trois ans : ${p.texte.toLowerCase()}.`, tenu ? 'C’est fait. Il fixera un nouveau plan avant la prochaine saison.' : 'Ce n’est pas arrivé. Il fixera un nouveau plan avant la prochaine saison, avec moins de patience.', ...(S.visionB ? [tenu ? 'Le budget des joueurs montera de 4 M$ l’an prochain.' : 'Le budget des joueurs baissera de 2 M$ l’an prochain.'] : [])] });
  }
  const annee = x => x.coupe ? 'Coupe gagnée' : TOURS[x.tour];
  return { PLANS, JEUNES, selon, assurer, suivi, discussion, repondre, noter, patient, annee };
})();
if (typeof module !== 'undefined') module.exports = Vision;
