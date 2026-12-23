/* Les échanges : les autres équipes font des offres, un joueur contre un joueur.
   Aucun accès à la page. */
const Trade = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const Presse = typeof News !== 'undefined' ? News : require('./news.js');
  const R = Math.random, pick = a => a[Math.floor(R() * a.length)];
  const DUREE = 12, MAX = 3, LIMITE = 40, REPOS = 30;

  const valeur = p => Math.exp((Eng.ovr(p) - 60) / 9) * (p.age <= 23 ? 1.2 : p.age <= 29 ? 1 : p.age <= 32 ? .85 : .65);
  const nom = p => `${p.f} ${p.l}`;
  const ouvert = S => S.ph === 'season' && S.r < LIMITE;
  const offres = S => (S.offres ||= []);
  // Chaque équipe doit garder de quoi aligner 12 attaquants, 6 défenseurs et 2 gardiens, avec une marge.
  const viable = (S, t, sort, entre) => {
    const r = Eng.roster(S, t).filter(p => p !== sort).concat(entre), n = c => r.filter(p => Eng.cat(p) === c).length;
    return n('F') >= 13 && n('D') >= 7 && n('G') >= 2;
  };
  const echangeable = (S, p) => p.ech === undefined || S.d - p.ech >= REPOS;
  const valide = (S, o) => S.P[o.veut].t === S.me && S.P[o.donne].t === o.de && viable(S, S.me, S.P[o.veut], S.P[o.donne]) && viable(S, o.de, S.P[o.donne], S.P[o.veut]);

  /* L'équipe `de` offre un de ses joueurs contre `veut`, de valeur comparable (de 82 % à 112 %). */
  function proposer(S, veut, de) {
    if (!ouvert(S) || offres(S).filter(o => !o.contre).length >= MAX) return null;
    const pris = new Set(offres(S).flatMap(o => [o.veut, o.donne]));
    const miens = Eng.roster(S, S.me).filter(p => echangeable(S, p) && !pris.has(p.i) && Eng.ovr(p) >= 62);
    const cible = veut !== undefined ? miens.find(p => p.i === veut) : miens.length ? pick(miens) : null;
    if (!cible) return null;
    const equipes = de !== undefined ? [de] : S.teams.map(t => t.id).filter(t => t !== S.me).sort(() => R() - .5);
    for (const t of equipes) {
      const choix = Eng.roster(S, t).filter(p => {
        const rapport = valeur(p) / valeur(cible);
        return rapport >= .82 && rapport <= 1.12 && (p.p === 'G') === (cible.p === 'G') && !p.inj && !pris.has(p.i) && echangeable(S, p) && viable(S, S.me, cible, p) && viable(S, t, p, cible);
      });
      if (!choix.length) continue;
      S.nOffre = (S.nOffre || 0) + 1;
      const o = { id: S.nOffre, de: t, veut: cible.i, donne: pick(choix).i, fin: S.d + DUREE };
      offres(S).push(o);
      return o;
    }
    return null;
  }

  // Met le nouveau venu à la place du partant, sinon comble le trou avec le meilleur réserviste.
  function remplacer(S, sort, entre) {
    const L = S.teams[S.me].L, groupes = ['F', 'D'];
    if (sort.p === 'G') { L.G = L.G.map(i => i === sort.i ? entre.i : i); return; }
    let slot = null;
    groupes.forEach(k => L[k].forEach(l => l.forEach((x, j) => { if (x === sort.i) slot = { k, l, j }; })));
    if (!slot) return;
    const habilles = new Set([...L.F.flat(), ...L.D.flat()]);
    const releve = Eng.cat(entre) === slot.k ? entre : Eng.roster(S, S.me).filter(p => Eng.cat(p) === slot.k && !habilles.has(p.i)).sort((a, b) => a.inj - b.inj || Eng.raw(b) - Eng.raw(a))[0];
    slot.l[slot.j] = releve.i;
    ['PP', 'PK'].forEach(k => L[k].forEach(u => u.forEach((x, j) => { if (x === sort.i) u[j] = releve.i; })));
  }
  function changer(S, p, t) {
    const pris = new Set(Eng.roster(S, t).map(x => x.n));
    p.t = t; p.ech = S.d;
    while (p.p !== 'G' && pris.has(p.n)) p.n = 2 + Math.floor(R() * 97);
  }

  function accepter(S, id) {
    const o = offres(S).find(o => o.id === id);
    if (!o || !valide(S, o)) return null;
    const part = S.P[o.veut], arrive = S.P[o.donne], eux = S.teams[o.de], moi = S.teams[S.me];
    changer(S, part, o.de); changer(S, arrive, S.me);
    remplacer(S, part, arrive);
    eux.L = Eng.autoLines(S, o.de);
    S.offres = offres(S).filter(x => x !== o && valide(S, x));
    const ecart = valeur(arrive) - valeur(part), juge = ecart > valeur(part) * .06 ? `À première vue, ${moi.city} sort gagnant de la transaction.` : ecart < -valeur(part) * .06 ? `Plusieurs observateurs estiment que ${eux.city} a eu le meilleur sur ${moi.city}.` : 'Sur papier, les deux camps y trouvent leur compte.';
    const stats = p => p.p === 'G' ? `cote ${Eng.ovr(p)}` : `cote ${Eng.ovr(p)}, ${Eng.pts(p.s)} points en ${p.s[0]} matchs`;
    Presse.publier(S, { genre: 'Transaction', titre: `C’est officiel : ${arrive.l} débarque à ${moi.city}`, corps: [`${moi.city} envoie ${nom(part)} (${stats(part)}) à ${eux.city} en retour de ${nom(arrive)} (${stats(arrive)}).`, juge, `« On a ajouté un élément qui répond à un besoin. Ce n’est jamais facile de laisser partir un gars du vestiaire », a indiqué le directeur général.`] });
    Presse.note(S, `Échange : ${nom(arrive)} arrive de ${eux.city}, ${nom(part)} prend le chemin inverse.`);
    return { part, arrive };
  }
  function refuser(S, id) { S.offres = offres(S).filter(o => o.id !== id); }

  /* Ce que l'équipe `t` exige en retour de son joueur : un rapport de valeur.
     Sans hasard, pour qu'on ne puisse pas redemander jusqu'à ce que ça passe. */
  function exigence(S, leur, mien) {
    const eux = Eng.roster(S, leur.t), meilleurs = [...eux].sort((a, b) => valeur(b) - valeur(a)).slice(0, 3);
    const moyenne = a => a.reduce((s, p) => s + Eng.ovr(p), 0) / a.length;
    const besoin = Eng.cat(mien) !== 'G' && Eng.cat(mien) !== Eng.cat(leur) && moyenne(eux.filter(p => Eng.cat(p) === Eng.cat(mien))) < moyenne(eux.filter(p => Eng.cat(p) === Eng.cat(leur)));
    return (besoin ? .98 : 1.03) + (meilleurs.includes(leur) ? .12 : 0);
  }
  // Pourquoi l'échange est impossible, ou null s'il est permis
  function empechement(S, mien, leur) {
    if (!ouvert(S)) return 'La date limite des échanges est passée.';
    if (mien.t !== S.me || leur.t === S.me) return 'Choisis un de tes joueurs et un joueur d’une autre équipe.';
    if ((mien.p === 'G') !== (leur.p === 'G')) return 'Un gardien s’échange seulement contre un gardien.';
    if (!echangeable(S, mien) || !echangeable(S, leur)) return 'Un des deux joueurs vient d’être échangé. Il faut attendre.';
    if (!viable(S, S.me, mien, leur)) return 'Ton équipe n’aurait plus assez de joueurs à une position.';
    if (!viable(S, leur.t, leur, mien)) return 'Cette équipe n’aurait plus assez de joueurs à une position.';
    return null;
  }
  function ajouter(S, de, veut, donne, contre) {
    S.nOffre = (S.nOffre || 0) + 1;
    const o = { id: S.nOffre, de, veut, donne, fin: S.d + DUREE, contre };
    offres(S).push(o);
    return o;
  }
  /* Ma proposition : `i` est mon joueur, `j` celui que je veux. */
  function soumettre(S, i, j) {
    const mien = S.P[i], leur = S.P[j], non = empechement(S, mien, leur);
    if (non) return { reponse: 'non', raison: non };
    const de = leur.t, seuil = exigence(S, leur, mien), rapport = valeur(mien) / valeur(leur);
    if (rapport >= seuil) {
      const o = ajouter(S, de, i, j);
      return { reponse: 'oui', echange: accepter(S, o.id) };
    }
    if (rapport < .7) return { reponse: 'non', raison: 'On est trop loin du compte.' };
    // Contre-proposition : le joueur le moins coûteux de mon équipe qui ferait l'affaire
    const autre = Eng.roster(S, S.me).filter(p => p !== mien && !empechement(S, p, leur) && valeur(p) / valeur(leur) >= exigence(S, leur, p)).sort((a, b) => valeur(a) - valeur(b))[0];
    if (!autre || valeur(autre) / valeur(leur) > 1.6) return { reponse: 'non', raison: 'Pas à ce prix-là.' };
    S.offres = offres(S).filter(o => !(o.contre && o.donne === j));
    return { reponse: 'contre', offre: ajouter(S, de, autre.i, j, true) };
  }

  /* Avance d'une journée, puis fait vivre le marché. Retourne les matchs joués et la nouvelle offre. */
  function jouer(S, live) {
    const avant = S.nArt || 0;
    const matchs = Presse.jouer(S, live);
    return { matchs, offre: marche(S, avant) };
  }
  function marche(S, avant) {
    S.offres = offres(S).filter(o => ouvert(S) && o.fin > S.d && valide(S, o));
    if (!ouvert(S)) return null;
    // Une rumeur sur un de mes joueurs amène souvent une offre de l'équipe nommée.
    const rumeur = (S.art || []).find(a => a.id > avant && a.joueur !== undefined);
    if (rumeur && R() < .65) { const o = proposer(S, rumeur.joueur, rumeur.equipe) || proposer(S, rumeur.joueur); if (o) return o; }
    return R() < .1 ? proposer(S) : null;
  }
  return { jouer, soumettre, proposer, accepter, refuser, valeur, ouvert, valide, LIMITE };
})();
if (typeof module !== 'undefined') module.exports = Trade;
