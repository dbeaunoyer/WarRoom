/* Un autre club te veut : l'été, avant le repêchage, après une bonne saison ou quand ton nom est respecté. Tu pars, tu t'en
   sers pour négocier, ou tu refuses. S.poste : { yr, t, k, rep }. Pas dans une ligue à plusieurs. Aucun accès à la page. */
const Poste = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const Pr = () => typeof News !== 'undefined' ? News : require('./news.js'), Ca = () => typeof Carriere !== 'undefined' ? Carriere : require('./carriere.js'), Vi = () => typeof Vision !== 'undefined' ? Vision : require('./vision.js');
  const C = () => typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js'), V = () => typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js'), Fi = () => typeof Finances !== 'undefined' ? Finances : require('./finances.js'), Ri = () => typeof Rival !== 'undefined' ? Rival : require('./rival.js');
  const R = Math.random, borne = x => Math.max(0, Math.min(100, x)), CONF = 60;
  const ville = (S, t) => S.teams[t].city;
  // Ses chances cet été : ce que la saison a montré, ou ta réputation
  function chance(S) {
    const rang = Eng.table(S).findIndex(x => x.t === S.me) + 1, prevu = (S.pred || []).indexOf(S.me) + 1 || 18, tour = (S.po || []).filter(l => l.some(s => s.a === S.me || s.b === S.me)).length, rep = Eng.reput(S);
    const x = S.champ === S.me || tour >= 3 ? .55 : tour && prevu - rang >= 7 ? .5 : rep >= 65 ? .45 : tour && rep >= 50 ? .25 : 0;
    if (S.posteAn === S.yr - 1) return 0;
    return x * (S.yr === 1 ? .5 : 1) * (S.poste?.yr === S.yr - 1 ? .4 : 1);
  }
  // Un club qui a de quoi se chercher un DG ; les meilleurs n'appellent qu'un nom très respecté
  function club(S) {
    const T = Eng.table(S).map(x => x.t), vus = (S.postes || []).map(x => x.t), haut = Eng.reput(S) >= 75;
    const l = T.map((t, n) => ({ t, x: n >= 16 ? 2 + (Ca().risque(S, t) > 0 ? 3 : 0) : n >= 8 ? 1 : haut ? 1 : 0 })).filter(o => o.x && !Eng.humain(S, o.t) && !vus.includes(o.t) && S.rival?.t !== o.t);
    let r = R() * l.reduce((s, o) => s + o.x, 0); for (const o of l) if ((r -= o.x) < 0) return o.t; return l[0]?.t;
  }
  const ouvert = S => !S.ligue && S.ph === 'done' && !S.congedie && !!S.classe;
  function jour(S) {
    if (!ouvert(S) || S.posteVu === S.yr) return;
    S.posteVu = S.yr;
    if (R() >= chance(S)) return;
    const t = club(S); if (t !== undefined) proposer(S, t);
  }
  function proposer(S, t) {
    S.poste = { yr: S.yr, t, k: Vi().selon(Eng.power(S).indexOf(t) + 1) };
    Pr().publier(S, { genre: 'Direction', titre: `${ville(S, t)} veut te parler`, corps: [`${ville(S, t)} cherche un directeur général, et ton nom est le premier sur la liste.`, 'Le propriétaire du club attend ta réponse avant le repêchage.'] });
  }
  const cote = (S, t) => {
    const x = Ca().bilanClub(S, t), as = S.P[x.as];
    return { t, ville: ville(S, t), c1: S.teams[t].c1, rang: x.rang, serie: x.champ ? 'club champion' : !x.serie ? 'hors séries' : ['1re ronde', '2e ronde', 'en demi-finale', 'en finale'][x.ronde - 1], espace: x.espace, as: as && `${as.f[0]}. ${as.l}, ${Eng.ovr(as)}` };
  };
  function attend(S) {
    const o = S.poste; if (!o || o.rep || o.yr !== S.yr || !ouvert(S) || o.t === S.me) return null;
    const v = Vi().suivi(S), ici = cote(S, S.me), la = cote(S, o.t), fin = Fi().actif(S), ok = (S.confiance ?? 60) >= CONF;
    ici.mission = !v || v.etat === 'tenu' || v.etat === 'rate' ? 'Nouveau plan à venir' : v.nom; la.mission = Vi().PLANS.find(p => p.k === o.k).nom;
    return { t: o.t, ville: la.ville, ici, la, choix: [
      { k: 'oui', nom: 'Accepter le poste', but: `Tu gardes ta réputation et ton bilan. ${ici.ville} engage un nouveau DG.`, effet: { moins: 'Ton ancien club devient ton rival' } },
      // Un propriétaire qui ne te fait pas confiance ne négocie pas : le choix n'est pas offert
      ...(ok ? [{ k: 'nego', nom: 'T’en servir pour négocier ici', but: fin ? 'Tu demandes un plus gros budget à ton propriétaire.' : 'Tu demandes à ton propriétaire de te garder plus longtemps.', effet: { plus: fin ? 'Ton budget monte de 4 M$' : 'Plaît beaucoup au proprio' } }] : []),
      { k: 'non', nom: 'Refuser', but: 'Tu restes, et tu le dis publiquement.', effet: V().indice({ fans: 5, conf: 4 }) }] };
  }
  function repondre(S, k) {
    const x = attend(S); if (!x || !x.choix.some(c => c.k === k)) return null;
    S.poste.rep = k;
    if (k === 'non') { S.fans = borne((S.fans ?? 50) + 5); S.confiance = borne((S.confiance ?? 60) + 4); Pr().publier(S, { genre: 'Direction', titre: `Le DG dit non à ${x.ville}`, corps: ['Un autre club a fait une offre au DG. La réponse est non.', 'Les partisans ont bien reçu la nouvelle.'] }); return { texte: `Tu restes à ${x.ici.ville}.` }; }
    if (k === 'nego') {
      if (Fi().actif(S)) { S.visionB = (S.visionB || 0) + 4000; return { texte: 'Accordé : 4 M$ de plus au budget de la saison prochaine.' }; }
      S.confiance = borne(S.confiance + 10); return { texte: 'Le propriétaire veut te garder, et il te le dit.' };
    }
    partir(S, x.t); return { parti: 1, texte: `Bienvenue à ${x.ville}.` };
  }
  function partir(S, t) {
    const vieux = S.me, plan = S.poste?.k; S.congedie = { clubs: [t], de: vieux }; Ca().accepter(S, t); Ca().remplacer(S, t, vieux);
    S.confiance = 65; S.fans = 55; S.posteAn = S.yr; S.depart = { t, yr: S.yr + 1, rang: Eng.power(S).indexOf(t) + 1 };
    if (plan) S.visionPromis = { t, k: plan };
    const r = Ri().nouveau(S, vieux, `Tu as quitté ${ville(S, vieux)} pour ${ville(S, t)}.`); if (r) r.chaud = 55;
  }
  return { chance, club, jour, proposer, attend, repondre };
})();
if (typeof module !== 'undefined') module.exports = Poste;
