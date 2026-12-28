/* L'échange négocié à trois équipes : chaque directeur général juge ce qu'il reçoit. Aucun accès à la page. */
const Trois = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const C = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
  const D = typeof Repechage !== 'undefined' ? Repechage : require('./draft.js');
  const T = typeof Trade !== 'undefined' ? Trade : require('./trade.js');
  const Presse = typeof News !== 'undefined' ? News : require('./news.js');
  const PATIENCE = 6, PAUSE = 10, REPOS = 30;
  const dg = (t, S) => (typeof Carriere !== 'undefined' ? Carriere : require('./carriere.js')).nomDG(t, S);

  const vide = t => ({ t, actifs: [], msgs: [], patience: PATIENCE, demande: null, rompu: null });
  function dossier(S) {
    C.assurer(S); D.assurer(S);
    if (!S.trois) S.trois = vide(S.teams.map(x => x.id).filter(t => t !== S.me).slice(0, 2));
    const d = S.trois;
    if (d.rompu !== null && (S.d - d.rompu >= PAUSE || S.d < d.rompu)) { d.rompu = null; d.patience = PATIENCE; d.msgs = []; }
    d.actifs = d.actifs.filter(a => possede(S, a, a.de));
    return d;
  }
  const equipes = (S, d) => [S.me, ...d.t];
  const objet = (S, a) => a.k === 'j' ? S.P[a.id] : D.parId(S, a.id);
  const possede = (S, a, t) => objet(S, a)?.t === t;
  function choisir(S, place, t) {
    const d = dossier(S), autre = d.t[1 - place];
    if (t === S.me || t === autre || !S.teams[t]) return false;
    const avant = d.t[place];
    d.t[place] = t; d.actifs = d.actifs.filter(a => a.de !== avant && a.vers !== avant && a.par !== avant); d.msgs = []; d.demande = null;
    return true;
  }
  function ajouter(S, k, id, de, vers) {
    const d = dossier(S), eq = equipes(S, d);
    const a = { k, id, de, vers: vers ?? eq.find(t => t !== de), pct: 0, par: de };
    if (!eq.includes(de) || !eq.includes(a.vers) || a.vers === de || !possede(S, a, de) || d.actifs.some(x => x.k === k && x.id === id)) return false;
    d.actifs.push(a); d.demande = null;
    return true;
  }
  const retirer = (S, n) => { const d = dossier(S); d.actifs.splice(n, 1); d.demande = null; };
  function regler(S, n, champ, v) {
    const d = dossier(S), a = d.actifs[n];
    if (!a) return;
    if (champ === 'vers' && equipes(S, d).includes(v) && v !== a.de) { a.vers = v; if (a.par === v) a.par = a.de; }
    if (champ === 'pct' && a.k === 'j' && v >= 0 && v <= 50) a.pct = v;
    if (champ === 'par' && equipes(S, d).includes(v) && v !== a.vers) a.par = v;
    d.demande = null;
  }

  const valeurActif = (S, a) => a.k === 'j' ? T.valeur(S.P[a.id], S, a.pct) : D.valeur(S, objet(S, a));
  const somme = (S, l) => l.reduce((s, a) => s + valeurActif(S, a), 0);
  // Ce qu'une équipe exige : plus si elle cède un de ses trois meilleurs, moins si elle comble un trou
  function seuil(S, d, t) {
    const eff = Eng.roster(S, t), top = [...eff].sort((a, b) => T.valeur(b, S) - T.valeur(a, S)).slice(0, 3).map(p => p.i);
    const moy = c => { const a = eff.filter(p => Eng.cat(p) === c); return a.reduce((s, p) => s + Eng.ovr(p), 0) / a.length; };
    const faible = ['F', 'D', 'G'].sort((a, b) => moy(a) - moy(b))[0];
    const cede = d.actifs.some(a => a.de === t && a.k === 'j' && top.includes(a.id)), comble = d.actifs.some(a => a.vers === t && a.k === 'j' && Eng.cat(S.P[a.id]) === faible);
    // Retenir le salaire d'un joueur est un service qui se paie
    const service = d.actifs.filter(a => a.pct && a.par === t && a.de !== t).reduce((s, a) => s + Math.min(3, S.P[a.id].k.sal * a.pct / 100 * S.P[a.id].k.an / 2000), 0);
    return { exige: 1.02 + (cede ? .12 : 0) - (comble ? .05 : 0), service };
  }
  function bilan(S, d, t) {
    const r = d.actifs.filter(a => a.vers === t), c = d.actifs.filter(a => a.de === t), s = seuil(S, d, t);
    let recu = somme(S, r), cede = somme(S, c), ecart = 0, bloque = false;
    // Chaque club juge avec la même tête qu'à la table à deux : un paquet ne remplace pas une vedette, un blessé non plus
    if (!Eng.humain(S, t) && (r.length || c.length)) {
      const j = l => l.filter(a => a.k === 'j').map(a => S.P[a.id]), x = l => l.filter(a => a.k !== 'j').map(a => objet(S, a)), pct = p => d.actifs.find(a => a.k === 'j' && a.id === p.i)?.pct || 0;
      const v = T.peserPour(S, t, { miens: j(r), leurs: j(c), cm: x(r), cl: x(c), pctM: pct });
      if (v.ju) { recu = v.offert; cede = c.length ? v.demande : 0; ecart = v.ju.ecart; } else bloque = true;
      if (x(c).length > 4) bloque = true;
    }
    const du = cede * (s.exige + ecart + (t === S.me || Eng.humain(S, t) ? 0 : T.durete(S))) + s.service;
    const ratio = Math.min(bloque ? .55 : 9, du ? recu / du : recu ? 2 : 0);
    return { t, recu, cede, du, ratio, interet: Math.round(Math.max(0, Math.min(1, (ratio - .6) / .4)) * 100), accepte: t === S.me || ratio >= 1 };
  }
  // Espace sous le plafond après la transaction
  function plafond(S, d, t) {
    const avant = C.espace(S, t);
    let apres = avant;
    for (const a of d.actifs) {
      if (a.k !== 'j') continue;
      const c = C.coup(S.P[a.id]), retenu = Math.round(c * a.pct / 100);
      if (a.de === t) apres += c;
      if (a.vers === t) apres -= c - retenu;
      if (a.pct && a.par === t) apres -= retenu;
    }
    return { avant, apres };
  }
  const clauses = (S, d) => d.actifs.filter(a => a.k === 'j' && S.P[a.id].k?.cl && T.refuseClause(S, S.P[a.id], a.vers));
  const nom = (S, a) => a.k === 'j' ? `${S.P[a.id].f} ${S.P[a.id].l}` : D.nomChoix(S, objet(S, a)).replace('Choix', 'choix');

  // La relève du club-école qui monte quand un club se retrouve à court
  const releve = (S, t, sort, reste) => sort.size && !(S.ph === 'intersaison' && t === S.me) ? T.montee(S, t, reste) : [];
  // Ce qui rend le montage impossible, peu importe la volonté des directeurs généraux
  function obstacle(S, d = dossier(S)) {
    if (T.fermeture(S)) return T.fermeture(S);
    for (const t of equipes(S, d)) {
      const ville = S.teams[t].city;
      if (!d.actifs.some(a => a.de === t || (a.pct && a.par === t))) return `${ville} ne donne rien : une troisième équipe doit participer.`;
      if (!d.actifs.some(a => a.vers === t || a.de === t)) return `${ville} n’a rien dans la transaction.`;
      const pars = d.actifs.filter(a => a.pct && a.par === t).length;
      if (pars && S.P.filter(p => p.k && p.t >= -1 && p.k.ret.some(x => x.t === t)).length + pars > 3) return `${ville} retient déjà du salaire sur trop de contrats (trois au plus).`;
      const sort = new Set(d.actifs.filter(a => a.de === t && a.k === 'j').map(a => a.id)), entre = d.actifs.filter(a => a.vers === t && a.k === 'j').map(a => S.P[a.id]);
      const reste = Eng.roster(S, t).filter(p => !sort.has(p.i)).concat(entre), haut = releve(S, t, sort, reste), r = reste.concat(haut), n = c => r.filter(p => Eng.cat(p) === c).length;
      if (sort.size && (n('F') < 12 || n('D') < 6 || n('G') < 2)) return `${ville} n’aurait plus assez de joueurs.`;
      if (entre.length && C.compter(S, t, r) > C.limiteEffectif(S)) return `${ville} dépasserait la limite de ${C.MAX_EFFECTIF} joueurs.`;
      if (entre.length && plafond(S, d, t).apres - haut.reduce((s, p) => s + C.coup(p) - C.enfoui(S, p), 0) + C.coussin(S, t) < 0) return `${ville} dépasserait le plafond salarial.`;
    }
    for (const a of d.actifs) if (a.k === 'j') {
      const p = S.P[a.id];
      if (p.ech !== undefined && S.d - p.ech < REPOS) return `${nom(S, a)} vient d’être échangé. Il faut attendre.`;
      if (a.pct && C.retenueBloquee(S, p)) return C.retenueBloquee(S, p);
    }
    const c = clauses(S, d)[0];
    if (c) return `${nom(S, c)} refuse cette destination (clause ${S.P[c.id].k.cl}).`;
    return null;
  }
  /* Demander au joueur de lever sa clause : une seule fois par saison. Il accepte plus facilement pour un club gagnant. */
  function lever(S, i, vers) {
    const p = S.P[i];
    if (p.demandeClause === S.yr) return { ok: false, raison: 'Tu lui as déjà demandé cette saison.' };
    p.demandeClause = S.yr;
    const rang = Eng.table(S).findIndex(x => x.t === vers), chance = (p.k.cl === 'NMC' ? .25 : .4) + (rang < 16 ? .3 : 0) + (p.age >= 33 ? .15 : 0);
    if (Math.random() >= chance) return { ok: false, raison: `${p.l} refuse de lever sa clause.` };
    p.leve = S.yr;
    return { ok: true };
  }
  // Le plus petit ajout de ton côté qui satisfait l'équipe t
  function manque(S, d, t) {
    const pris = new Set(d.actifs.map(a => a.k + a.id));
    const miens = [...D.choixDe(S, S.me).map(c => ({ k: 'c', id: c.id })), ...Eng.roster(S, S.me).filter(p => !p.inj && !p.k.cl).map(p => ({ k: 'j', id: p.i }))]
      .filter(a => !pris.has(a.k + a.id)).map(a => ({ ...a, de: S.me, vers: t, pct: 0, par: S.me }));
    const ok = miens.map(a => ({ a, v: valeurActif(S, a) })).filter(x => bilan(S, { ...d, actifs: [...d.actifs, x.a] }, t).ratio >= 1).sort((x, y) => x.v - y.v)[0];
    return ok?.a || null;
  }
  function proposer(S) {
    if (S.ligue && (S.trois?.t || []).some(t => t !== S.me && S.ligue.humains.includes(t))) return { reponse: 'impossible', raison: 'Un échange à trois ne peut pas inclure le club de l’autre DG.' };
    const d = dossier(S);
    if (d.rompu !== null) return { reponse: 'rompu' };
    const non = obstacle(S, d);
    if (non) return { reponse: 'impossible', raison: non };
    const refus = d.t.map(t => bilan(S, d, t)).filter(b => !b.accepte);
    const dire = (t, texte) => d.msgs.push([t, texte]);
    d.msgs.push([S.me, `Voici ma proposition : ${d.actifs.map(a => `${nom(S, a)} à ${S.teams[a.vers].city}${a.pct ? ` (${String(Math.round(a.pct * 10) / 10).replace('.', ',')} % retenu par ${S.teams[a.par].city})` : ''}`).join(' ; ')}.`]);
    if (!refus.length) { executer(S, d); S.trois = { ...vide(d.t), msgs: d.msgs }; return { reponse: 'oui' }; }
    d.patience--;
    d.demande = null;
    for (const t of d.t) if (!refus.some(b => b.t === t)) dire(t, 'De mon côté, ça me va. Règle le reste.');
    for (const b of refus) {
      if (b.ratio < .7) { dire(b.t, 'On est très loin du compte. Il faut revoir le montage.'); d.patience--; continue; }
      const a = !d.demande && manque(S, d, b.t);
      if (a) { d.demande = { k: a.k, id: a.id, vers: b.t }; dire(b.t, `Ajoute ${a.k === 'j' ? nom(S, a) : 'ton ' + nom(S, a)} et on a une entente.`); } else dire(b.t, 'Il me manque quelque chose. Bonifie ton offre.');
    }
    if (d.patience <= 0) { d.patience = 0; d.rompu = S.d; d.demande = null; dire(refus[0].t, 'On arrête ça là. Rappelle-moi dans une dizaine de jours.'); return { reponse: 'rompu' }; }
    return { reponse: 'non' };
  }
  function executer(S, d) {
    const moi = S.teams[S.me], sortis = [], entres = [], resume = equipes(S, d).map(t => `${S.teams[t].city} obtient ${d.actifs.filter(a => a.vers === t).map(a => nom(S, a)).join(', ') || 'de l’espace pour l’avenir'}.`);
    const retenues = d.actifs.filter(a => a.pct).map(a => `${S.teams[a.par].city} retient ${String(Math.round(a.pct * 10) / 10).replace('.', ',')} % du salaire de ${nom(S, a)}.`);
    const lot = (sens, k) => d.actifs.filter(a => a[sens] === S.me && (a.k === 'c') === (k === 'c')).map(a => objet(S, a));
    T.archiver(S, equipes(S, d).map(t => [t, d.actifs.filter(a => a.vers === t && a.k !== 'c').map(a => objet(S, a)), d.actifs.filter(a => a.vers === t && a.k === 'c').map(a => objet(S, a))]));
    (typeof Reaction !== 'undefined' ? Reaction : require('./reaction.js')).echange(S, { de: d.t[0], donnes: lot('de', 'j'), recus: lot('vers', 'j'), choixDonnes: lot('de', 'c'), choixRecus: lot('vers', 'c') });
    for (const a of d.actifs) {
      const x = objet(S, a);
      if (a.k === 'c') { x.t = a.vers; continue; }
      if (a.pct) C.retenir(S, x, a.par, a.pct);
      if (a.de === S.me) sortis.push(x);
      if (a.vers === S.me) entres.push(x);
      T.changer(S, x, a.vers);
    }
    for (const t of equipes(S, d)) for (const p of releve(S, t, new Set(d.actifs.filter(a => a.de === t && a.k === 'j').map(a => a.id)), Eng.roster(S, t))) T.monter(S, p, t);
    for (const p of sortis) { const n = entres.findIndex(q => Eng.cat(q) === Eng.cat(p)); T.remplacer(S, p, n < 0 ? undefined : entres.splice(n, 1)[0]); }
    for (const t of d.t) S.teams[t].L = Eng.autoLines(S, t);
    S.offres = (S.offres || []).filter(o => T.valide(S, o));
    const autres = d.t.map(t => S.teams[t].city).join(' et ');
    Presse.publier(S, { genre: 'Transaction', titre: `Transaction à trois : ${moi.city}, ${autres} s’entendent`, corps: [resume.join(' '), ...(retenues.length ? [retenues.join(' ')] : []), `« Il fallait un troisième joueur autour de la table pour que ça fonctionne », a résumé le directeur général de ${moi.city}.`] });
    Presse.note(S, `Transaction à trois avec ${autres}.`);
  }

  return { PATIENCE, dg, dossier, equipes, choisir, ajouter, retirer, regler, valeurActif, bilan, plafond, clauses, obstacle, lever, proposer, nom };
})();
if (typeof module !== 'undefined') module.exports = Trois;
