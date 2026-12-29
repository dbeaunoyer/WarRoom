/* Négociation de contrat en plusieurs rondes : un agent, les priorités du joueur, des contre-offres.
   Les montants sont en milliers de dollars. Aucun accès à la page. */
const Negociation = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const C = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
  const V = typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js');
  const borne = (x, a, b) => Math.max(a, Math.min(b, x)), arrondi = x => Math.round(x / 25) * 25;
  const M = n => (n / 1000).toFixed(n % 100 ? 3 : 1).replace('.', ',') + ' M$';
  const ans = n => `${n} an${n > 1 ? 's' : ''}`;

  /* Chaque agent a son caractère. prix : ce qu'il réclame ; patience : les refus qu'il tolère ;
     rancune : la force de sa mémoire après une chicane ; souple : sa marge pour conclure. */
  const AGENTS = [
    { nom: 'Sylvie Caron', style: 'dure, mais fiable', prix: 1.03, patience: 0, rancune: 1.5, souple: 1, effet: 'Elle demande cher, mais elle se souvient longtemps d’un bon dossier comme d’une chicane.' },
    { nom: 'Marc Deslauriers', style: 'aime les longs contrats', prix: 1, patience: 0, rancune: 1, souple: 1, long: true, effet: 'Offre la durée qu’il veut et le salaire baisse. Plus court, il monte.' },
    { nom: 'Josée Bédard', style: 'pragmatique', prix: .99, patience: 0, rancune: .5, souple: 1.5, effet: 'Elle conclut près de la cible et pardonne vite.' },
    { nom: 'Pierre-Luc Amyot', style: 'patient', prix: 1, patience: 2, rancune: .75, souple: 1, effet: 'Tu peux revenir plusieurs fois à la charge.' },
    { nom: 'Nathalie Roux', style: 'négocie serré', prix: 1.02, patience: 0, rancune: 2, souple: 0, effet: 'Aucun rabais de dernière minute, et elle est très rancunière.' },
    { nom: 'Kevin O’Connor', style: 'pressé de conclure', prix: .97, patience: -2, rancune: 1, souple: 1, effet: 'Moins cher, mais il raccroche vite.' }
  ];
  const ROLES = ['Aucune promesse', 'Rôle important (2 premiers trios ou duos)', 'Premier trio ou duo et avantage numérique'];
  const CLAUSES = ['', 'M-NTC', 'NTC', 'NMC'];
  const NOMS_CLAUSES = { '': 'aucune', 'M-NTC': 'non-échange modifiée', NTC: 'non-échange', NMC: 'non-mouvement' };
  const PATIENCE = 6, PAUSE = 14, MAX_BOITE = 40;

  // Hasard stable : mêmes traits pour le même joueur d'une visite à l'autre
  const alea = (p, sel) => { let h = 2166136261; for (const c of `${p.i}|${p.f}|${p.og || p.l}|${sel}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
  const agent = p => AGENTS[Math.floor(alea(p, 'agent') * AGENTS.length)];

  // La relation entre toi et un agent, de -10 à 10 : elle suit tous ses clients
  const relation = (S, nom) => S.agents?.[nom] || 0;
  function marquer(S, g, delta) {
    const v = delta < 0 ? delta * g.rancune : delta;
    (S.agents ||= {})[g.nom] = +borne(relation(S, g.nom) + v, -10, 10).toFixed(1);
  }
  const climat = n => n >= 5 ? 'très bonne' : n >= 2 ? 'bonne' : n > -2 ? 'neutre' : n > -5 ? 'froide' : 'brouillée';
  // Ta réputation et vos antécédents décident de sa patience
  function patienceAgent(S, p, tr) {
    const g = agent(p), r = relation(S, g.nom), rep = E_.reput(S);
    return Math.max(1, PATIENCE - (tr.patience < 30 ? 2 : tr.patience < 55 ? 1 : 0) + g.patience + (r >= 4 ? 1 : r <= -4 ? -1 : 0) + (rep >= 70 ? 1 : rep < 35 ? -1 : 0));
  }

  // Ce qui compte pour le joueur, de 0 à 100
  function traits(S, p) {
    const t = (sel, base, ecart) => Math.round(borne(base + (alea(p, sel) - .5) * ecart, 5, 98));
    return {
      rester: p.t === S.me ? Math.round(borne(t('rester', 60, 50) + (V.moral(p) - 70) * .8 - (p.demande ? 40 : 0), 3, 98)) : t('rester', 40, 40),
      argent: t('argent', 60, 60), role: t('role', p.age <= 29 ? 65 : 45, 60), patience: t('patience', 55, 70)
    };
  }
  /* Derrière le salaire, chaque joueur a une priorité : son agent la dit, et elle change le prix */
  const PRIORITES = {
    argent: ['L’argent', 'Il veut le meilleur salaire possible, où que ce soit.'],
    coupe: ['Gagner', 'Il accepterait moins pour un aspirant, et demande plus à un club de bas de classement.'],
    role: ['Son rôle', 'Le temps de glace promis compte plus que le reste.'],
    rester: ['La stabilité', 'Rester où il est vaut un rabais ; déménager se paie.'],
    duree: ['La sécurité', 'Il échange du salaire contre des années de contrat.']
  };
  function priorite(p) {
    const poids = { argent: 22, coupe: p.age >= 31 ? 40 : p.age >= 27 ? 18 : 6, role: p.age <= 25 ? 36 : 12, rester: 16, duree: p.age >= 27 && p.age <= 33 ? 28 : 10 };
    let x = alea(p, 'priorite') * Object.values(poids).reduce((a, b) => a + b, 0);
    return Object.keys(poids).find(k => (x -= poids[k]) < 0) || 'argent';
  }
  // Le rang d'un club : au classement une fois la saison lancée, sinon selon sa force sur papier
  function rangClub(S, t) {
    if (S.r >= 10) return Eng.table(S).findIndex(x => x.t === t);
    const v = i => Eng.teamOvr(S, i).all;
    return S.teams.filter(x => v(x.id) > v(t)).length;
  }
  function selonPriorite(S, p, off) {
    const k = priorite(p);
    if (k === 'argent') return 1.035;
    if (k === 'coupe') { const r = rangClub(S, S.me); return r < 8 ? .92 : r >= 22 ? 1.08 : 1; }
    if (k === 'rester') return p.t === S.me ? .94 : 1.035;
    if (k === 'duree') return off.an >= voulues(S, p) ? .955 : 1.07;
    return 1 + Math.max(0, attendu(S, p) - off.role) * .05;
  }
  /* ---------- Le dossier de l'agent ----------
     Il ne part pas d'une grille : il regarde la production, les contrats comparables, les salaires
     du vestiaire, le levier du joueur et sa santé. Chaque élément change le prix et se dit à voix haute. */
  const mediane = l => { const t = l.slice().sort((a, b) => a - b); return t.length ? t[Math.floor(t.length / 2)] : null; };
  // La dernière tranche de matchs qui veut dire quelque chose : cette saison, sinon la précédente
  function fiche(p) {
    const min = p.p === 'G' ? 10 : 15;
    if (p.s?.[0] >= min) return { s: p.s, quand: 'cette saison' };
    const s = p.car?.at(-1)?.s;
    return s?.[0] >= min ? { s, quand: 'la saison dernière' } : null;
  }
  const rendement = (p, s) => p.p === 'G' ? (s[4] ? 1 - s[5] / s[4] : 0) : (s[1] + s[2]) / s[0];
  // Son rendement comparé à celui des joueurs de même calibre
  function production(S, p) {
    const f = fiche(p);
    if (!f) return null;
    const cote = Eng.ovr(p), pairs = S.P.filter(x => x !== p && Eng.cat(x) === Eng.cat(p) && Math.abs(Eng.ovr(x) - cote) <= 2).map(x => { const y = fiche(x); return y && y.quand === f.quand ? rendement(x, y.s) : null; }).filter(v => v !== null);
    const attente_ = mediane(pairs), sien = rendement(p, f.s);
    if (pairs.length < 4 || !attente_) return null;
    return { ...f, sien, attente: attente_, ratio: p.p === 'G' ? 1 + (sien - attente_) * 12 : sien / attente_ };
  }
  function evaluation(S, p) {
    const args = []; let f = 1;
    const arg = (effet, texte) => { f *= effet; args.push({ pour: effet > 1, poids: Math.abs(effet - 1), texte }); };
    const pr = production(S, p);
    if (pr && Math.abs(pr.ratio - 1) >= .1) {
      const dit = p.p === 'G' ? `,${String(Math.round(pr.sien * 1000)).padStart(3, '0')} d’efficacité ${pr.quand}` : pr.s[1] + pr.s[2] === 1 ? `Un point en ${pr.s[0]} matchs ${pr.quand}` : `${pr.s[1] + pr.s[2]} points en ${pr.s[0]} matchs ${pr.quand}`;
      arg(1 + borne((pr.ratio - 1) * .15, -.07, .09), `${dit[0].toUpperCase() + dit.slice(1)} : ${pr.ratio > 1 ? 'mieux' : 'moins'} que les joueurs de son calibre.`);
    }
    const comps = comparables(S, p), med = mediane(comps.map(x => x.k.sal)), ref = C.marche(S, p);
    if (med && Math.abs(med / ref - 1) >= .08) {
      const x = comps.find(c => c.k.sal === med);
      arg(1 + borne((med / ref - 1) * .25, -.05, .06), `Ses comparables gagnent ${med > ref ? 'gros' : 'peu'} : ${x.f} ${x.l} touche ${M(med)}.`);
    }
    if (!C.autonome(p)) arg(.95, 'Autonome avec restriction : son levier est limité.');
    if (p.grave || p.graveAn) arg(.96, 'Il sort d’une grosse blessure et cherche de la sécurité.');
    f = borne(f, .88, 1.14);
    // Dans le vestiaire : il ne veut pas gagner moins qu'un coéquipier moins fort que lui
    let plancherClub = 0;
    if (p.t === S.me) {
      const moins = Eng.roster(S, S.me).filter(x => x !== p && Eng.cat(x) === Eng.cat(p) && Eng.ovr(x) <= Eng.ovr(p) - 2 && x.k?.an > 0 && x.k.type !== 'ELC').sort((a, b) => b.k.sal - a.k.sal)[0];
      const base = C.demande(S, p, voulues(S, p), null);
      if (moins && moins.k.sal > base * f) { plancherClub = Math.min(moins.k.sal * .97, base * 1.15); args.push({ pour: true, poids: plancherClub / base - 1, texte: `${moins.f} ${moins.l} gagne ${M(moins.k.sal)} chez toi et il se juge meilleur.` }); }
    }
    // Un ami, un rival ou le coach : déjà compté dans la demande, l'agent le dit tout haut
    for (const [pour, texte, poids] of (typeof Relations !== 'undefined' ? Relations : require('./relations.js')).raisons(S, p)) args.push({ pour, poids, texte });
    const imp = C.impots(S.me), ici = S.teams[S.me].city;
    if (imp.sens) args.push({ pour: imp.sens > 0, poids: imp.pct / 100, texte: imp.sens > 0 ? `Impôts élevés à ${ici} : il demande environ ${imp.pct} % de plus.` : `Impôts bas à ${ici} : il demande environ ${imp.pct} % de moins.` });
    return { facteur: f, plancher: plancherClub, args: args.sort((a, b) => b.poids - a.poids) };
  }
  /* Parier sur lui-même : un jeune qui connaît une saison du tonnerre à sa dernière année préfère attendre */
  function pari(S, p) {
    if (!(p.t === S.me && S.ph === 'season' && p.k?.an === 1 && p.age <= 29 && S.r < 55 && p.s?.[0] >= 15)) return false;
    const pr = production(S, p);
    return !!pr && pr.quand === 'cette saison' && pr.ratio >= 1.2 && alea(p, `pari:${S.yr}`) < .6;
  }
  const PARI = '« Il connaît la saison de sa vie. On ne négocie pas maintenant : revenez après le 55e match, et le prix aura peut-être monté. »';
  const attendu = (S, p) => { const r = Eng.roster(S, S.me).filter(x => Eng.cat(x) === Eng.cat(p) && x !== p), mieux = r.filter(x => Eng.ovr(x) > Eng.ovr(p)).length; if (p.p === 'G') return 0; return mieux < (p.p === 'D' ? 2 : 3) ? 2 : mieux < (p.p === 'D' ? 4 : 6) ? 1 : 0; };

  const cle = S => `${S.yr}:${S.ph}`;
  function dossier(S, i) {
    S.nego ||= {};
    const p = S.P[i];
    let d = S.nego[i];
    if (!d || d.cle !== cle(S)) {
      const tr = traits(S, p), an = Math.min(C.dureeMax(S, p), C.dureeVoulue(p));
      d = S.nego[i] = { cle: cle(S), tours: 0, patience: patienceAgent(S, p, tr), msgs: [], rompu: null };
      const v = voulu(S, p, d);
      d.max = Math.max(PATIENCE, d.patience);
      d.off = { an, sal: arrondi(borne(C.marche(S, p) * .92, C.minimum(S.yr), C.maximum(S.yr, S))), sb: 0, cl: '', role: 0, bonis: 0 };
      const g = agent(p), r = relation(S, g.nom);
      if (r >= 3) d.msgs.push([0, '« Content de vous revoir. Ça s’est toujours bien passé entre nous. »']);
      else if (r <= -3) d.msgs.push([0, '« Je n’ai pas oublié notre dernière discussion. Soyez sérieux cette fois. »']);
      d.msgs.push([0, `« Pour être franc : sa priorité, c’est ${PRIORITES[priorite(p)][0].toLowerCase()}. »`]);
      d.msgs.push([0, `« ${p.f} ${tr.rester >= 65 ? 'veut rester ici' : tr.rester >= 40 ? 'est ouvert à la discussion' : 'va écouter ce que le marché a à offrir'}. Nous voyons ${ans(v.an)} à environ ${M(v.sal)}${v.cl ? ', avec une clause de ' + NOMS_CLAUSES[v.cl] : ''}. »`]);
    }
    return d;
  }
  /* ---------- La répartition année par année ---------- */
  const debutK = (S, p) => C.prolongeable(S, p) ? 1 : 0, boniK = o => Math.round(o.sal * o.sb / 100);
  // Après un changement de salaire, de durée ou de boni : la répartition suit, ou redevient égale
  function ajusterPar(S, i) {
    const p = S.P[i], o = dossier(S, i).off; if (!o.rep || o.rep === 'egal') { o.par = null; return; }
    if (o.rep === 'perso' && o.par?.length === o.an) { const e = o.sal - Math.round(o.par.reduce((a, b) => a + b, 0) / o.an), x = o.par.map(v => v + e); if (C.verifierPar(S, x, debutK(S, p), boniK(o)).ok) { o.par = x; return; } }
    o.par = o.rep === 'perso' ? null : C.repartir(S, o.sal, o.an, o.rep, debutK(S, p), boniK(o)); if (!o.par) o.rep = 'egal';
  }
  function repartition(S, i, quoi) { const o = dossier(S, i).off; if (o.rep === 'perso') o.sal = arrondi(o.sal); o.rep = quoi; ajusterPar(S, i); return o.rep === quoi; }
  // Une saison à la fois : null si les règles le refusent
  function bouger(S, i, n, delta) {
    const p = S.P[i], o = dossier(S, i).off, par = o.par ? [...o.par] : Array(o.an).fill(o.sal); par[n] += delta;
    const x = C.verifierPar(S, par, debutK(S, p), boniK(o)); return x.ok ? par : null;
  }
  function saison(S, i, n, delta) { const o = dossier(S, i).off, par = bouger(S, i, n, delta); if (!par) return false; o.par = par; o.rep = 'perso'; o.sal = Math.round(par.reduce((a, b) => a + b, 0) / o.an); if (par.every(v => v === par[0])) { o.par = null; o.rep = 'egal'; } return true; }
  const marge = d => [.08, .055, .035, .025][Math.min(d.tours, 3)];

  const E_ = typeof E !== 'undefined' ? E : require('./engine.js');
  const voulues = (S, p) => Math.min(C.dureeMax(S, p), C.dureeVoulue(p));
  /* Ce que la durée change au prix. Un vétéran paie pour la sécurité : des années de plus font baisser
     son salaire. Un jeune veut retourner sur le marché : on le paie pour l'attacher plus longtemps. */
  function annees(S, p, an) {
    const e = an - voulues(S, p), securite = borne((p.age - 26) / 6, -.5, 1);
    return e >= 0 ? 1 - Math.min(e, 4) * .025 * securite : 1 - e * (.035 + .025 * Math.max(0, securite));
  }

  /* Un jeune qui n'a pas fini de progresser : quelques saisons au prix d'aujourd'hui, ou un long contrat payé pour ce qu'il va devenir.
     Son agent regarde la lettre que tout le monde voit, pas un chiffre caché. */
  function promesse(p, an) {
    if (p.age > 24 || an <= 3) return 1;
    const [x, haut] = { A: [.34, 88], B: [.18, 80] }[(typeof Repechage !== 'undefined' ? Repechage : require('./draft.js')).lettre(p)] || [0, 80];
    return 1 + x * borne((haut - E_.ovr(p)) / 11, 0, 1) * borne((an - 3) / 3, 0, 1);
  }
  // Salaire réellement exigé pour ces conditions (sans la marge de négociation)
  function exige(S, p, off) {
    const tr = traits(S, p);
    let f = 1;
    if (p.t === S.me) f *= 1 - (tr.rester - 55) / 100 * .1;
    f *= 1 - borne(off.sb, 0, 60) / 60 * (tr.argent / 100) * .05;
    f *= 1 - C.pente(off.par) * .02; // l'argent qui arrive tôt vaut un peu plus
    const manque = attendu(S, p) - off.role;
    f *= 1 + manque * (tr.role / 100) * (manque > 0 ? .06 : .03);
    const g = agent(p);
    f *= g.prix * (1 - relation(S, g.nom) * .004) * selonPriorite(S, p, off);
    if (g.long) f *= off.an < voulues(S, p) ? 1.04 : .98;
    // Une sortie publique du DG fait plier l'agent, ou le braque
    if (S.pression?.[p.i]?.yr === S.yr) f *= S.pression[p.i].x;
    const ev = evaluation(S, p);
    return arrondi(borne(Math.max(C.demande(S, p, voulues(S, p), off.cl || null) * ev.facteur, ev.plancher) * annees(S, p, off.an) * promesse(p, off.an) * f * E_.attrait(S) - (off.bonis || 0) * .6, C.minimum(S.yr), C.maximum(S.yr, S)));
  }
  // Ce que l'agent réclame à voix haute
  function voulu(S, p, d) {
    const tr = traits(S, p), an = Math.min(C.dureeMax(S, p), C.dureeVoulue(p));
    const v = { an, sb: tr.argent >= 75 ? 40 : tr.argent >= 45 ? 25 : 10, cl: C.autonome(p) && C.marche(S, p) >= 5000 ? (tr.rester >= 60 ? 'NTC' : 'M-NTC') : '', role: attendu(S, p), bonis: 0 };
    v.sal = arrondi(borne(exige(S, p, v) * (1 + marge(d)), C.minimum(S.yr), C.maximum(S.yr, S)));
    return v;
  }
  /* Ce qui est sur la table en ce moment : sa dernière contre-offre si elle tient encore, sinon sa demande de départ. */
  const TIENT = 30;
  const contreOffre = (S, d) => d.contre && S.d >= d.contre.j && S.d - d.contre.j <= TIENT ? d.contre : null;
  function demandes(S, p, d) { const c = contreOffre(S, d); if (!c) return voulu(S, p, d); const { an, sal, sb, cl, role } = c; return { an, sal, sb, cl, role, bonis: 0 }; }
  function parole(S, p, d, off) { const c = contreOffre(S, d); return !!c && !manques(c, off).length && off.an === c.an && (off.bonis || 0) >= (c.bonis || 0) && C.pente(off.par) >= (c.pente || 0) - .01; }
  const seuil = (S, p, d, off) => arrondi(Math.min(C.maximum(S.yr, S), exige(S, p, off) * (1 + marge(d) * .4)));

  /* Un joueur ne coche pas une liste : il juge l'ensemble. Il peut signer un peu sous son seuil,
     surtout si on lui donne autre chose. Sa souplesse ne change pas d'un essai à l'autre. */
  function souplesse(S, p, d, off) {
    const v = voulu(S, p, d);
    return alea(p, `souple:${S.yr}`) * .025 * agent(p).souple + (off.an > v.an && p.age >= 29 ? .01 : 0) + (off.sb > v.sb ? .01 : 0) + (off.sal * off.an >= v.sal * v.an * 1.05 ? .01 : 0);
  }
  const plancher = (S, p, d, off) => arrondi(seuil(S, p, d, off) * (1 - souplesse(S, p, d, off)));
  // Ce que l'offre ne donne pas de la liste de l'agent
  function manques(v, off) {
    return [off.sal < v.sal && 'le salaire', off.an < v.an && 'la durée', off.sb < v.sb && 'le boni à la signature', CLAUSES.indexOf(off.cl) < CLAUSES.indexOf(v.cl) && 'la clause', off.role < v.role && 'le rôle'].filter(Boolean);
  }

  const dire = (d, qui, texte) => { d.msgs.push([qui, texte]); if (d.msgs.length > MAX_BOITE) d.msgs.shift(); };
  const bloque = (S, p, d) => d.rompu !== null && (S.ph !== 'season' || S.d < d.rompu);

  /* Envoie l'offre du dossier. L'agent accepte, fait une contre-offre ou claque la porte. */
  function proposer(S, i) {
    const p = S.P[i], d = dossier(S, i), off = d.off, non = raison => ({ ok: false, raison });
    if (pari(S, p)) return non(PARI);
    if (bloque(S, p, d)) return non(S.ph === 'season' ? `L’agent ne prend plus tes appels avant ${d.rompu - S.d} jours.` : 'L’agent ne veut plus rien entendre avant la prochaine saison.');
    if (d.rompu !== null) { d.rompu = null; d.patience = 2; }
    const max = C.dureeMax(S, p);
    if (off.sb < 0 || off.sb > 60) return non('Les bonis à la signature vont de 0 à 60 % du contrat.');
    if (off.cl && !C.autonome(p)) return non('Les clauses sont réservées aux joueurs admissibles à l’autonomie complète.');
    if (off.role && p.p === 'G') off.role = 0;
    const s = seuil(S, p, d, off), dem = demandes(S, p, d), liste = manques(dem, off);
    // Il tient parole : sa propre contre-offre, acceptée telle quelle, est toujours un oui
    const accepte = (parole(S, p, d, off) || off.sal >= plancher(S, p, d, off)) && off.an >= 1 && off.an <= max;
    const essai = C.offrir(S, i, off.sal, off.an, off.cl || null, C.bonisPermis(p, off.an) ? off.bonis : 0, { accepte, sb: off.sb, role: off.role, par: off.par }, !!off.v2);
    if (essai.attente) {
      dire(d, 1, resume(p, off));
      dire(d, 0, '« Bien reçu. D’autres clubs sont sur lui : je te reviens à l’heure suivante. »');
      return { ok: true, accepte: true, attente: true };
    }
    if (essai.ok) {
      if (off.role && !S.promesses?.some(x => x.i === i) && p.t === S.me) (S.promesses ||= []).push({ i, reste: 8, tenus: 0 });
      p.moral = Math.min(100, V.moral(p) + 6);
      marquer(S, agent(p), 2);
      dire(d, 1, resume(p, off));
      dire(d, 0, liste.length ? `« On n’a pas tout (${liste.join(', ')}), mais l’ensemble lui convient. Marché conclu. »` : '« Marché conclu. Envoyez les papiers. »');
      return { ok: true, accepte: true, ecole: essai.ecole };
    }
    // Refus pour une raison de règle (plafond, durée, effectif) : la discussion continue
    if (essai.raison !== 'refus') return essai;
    dire(d, 1, resume(p, off));
    d.tours++;
    const insulte = off.sal < s * .8;
    d.patience -= insulte ? 2 : 1;
    if (insulte) marquer(S, agent(p), -1);
    if (d.patience <= 0) {
      delete d.contre; d.rompu = S.d + Math.round(PAUSE * Math.max(1, agent(p).rancune)); p.moral = Math.max(0, V.moral(p) - (p.t === S.me ? 6 : 0));
      marquer(S, agent(p), -2);
      dire(d, 0, '« On arrête ici. Rappelez-nous quand vous serez sérieux. »');
      return { ok: true, accepte: false, rompu: true };
    }
    const v = voulu(S, p, d), points = [];
    if (insulte) points.push('cette offre n’est pas sérieuse');
    else if (off.sal >= s * .95) points.push('on se rapproche');
    if (attendu(S, p) > off.role && traits(S, p).role >= 55) points.push('il veut une garantie sur son rôle');
    if (off.sb < v.sb && traits(S, p).argent >= 60) points.push('il veut plus d’argent garanti à la signature');
    if (annees(S, p, off.an) > 1) points.push(off.an < v.an ? `à ${ans(off.an)}, le prix monte` : `${ans(off.an)}, c’est long pour lui`);
    else if (off.an <= v.an && off.an < max && p.age >= 29) points.push('une année de plus aiderait');
    const contre = arrondi(borne(exige(S, p, off) * (1 + marge(d)), C.minimum(S.yr), C.maximum(S.yr, S)));
    d.contre = { an: off.an, sal: contre, sb: off.sb, cl: off.cl || '', role: off.role, bonis: off.bonis || 0, pente: C.pente(off.par), j: S.d };
    const fort = evaluation(S, p).args.find(a => a.pour);
    const phrase = points.length ? points.join(', et ') : 'il manque encore un peu';
    dire(d, 0, `« ${phrase[0].toUpperCase() + phrase.slice(1)}. Avec vos conditions, il faudrait ${M(contre)}.${d.patience <= 2 ? ' Et ma patience a des limites.' : ''}${fort && d.tours === 1 ? ` N’oubliez pas ceci. ${fort.texte}` : ''} »`);
    return { ok: true, accepte: false, contre };
  }
  /* ---------- La réponse ne tombe plus tout de suite ----------
     De 1 à 5 jours : plus le joueur est convoité ou hésitant, plus c'est long. */
  function delai(S, p, d, off) {
    if (parole(S, p, d, off)) return { n: 1, raisons: ['ce sont ses propres conditions'] };
    const tr = traits(S, p), ratio = off.sal / (seuil(S, p, d, off) || 1), cote = Eng.ovr(p), libre_ = p.t === -1, raisons = [];
    let n = 1;
    if (cote >= 85) { n += 2; raisons.push('plusieurs clubs le veulent'); } else if (cote >= 78) { n += 1; raisons.push('d’autres clubs se renseignent'); }
    if (ratio >= .9 && ratio <= 1.05) { n += 1; raisons.push('l’offre le fait hésiter'); }
    if (tr.patience >= 65) { n += 1; raisons.push('il prend toujours son temps'); }
    if (!libre_ && tr.rester >= 70) { n -= 1; raisons.push('il a envie de rester'); }
    // Une offre très généreuse ou ridicule se règle vite
    if (ratio >= 1.12) return { n: 1, raisons: ['une offre pareille ne se refuse pas longtemps'] };
    if (ratio < .8) return { n: 1, raisons: ['la réponse ne devrait pas traîner'] };
    return { n: borne(n, 1, 5), raisons };
  }
  const attente = (S, i) => S.offresK?.[i];
  const jours_ = S => S.ph === 'season' || S.ph === 'playoffs';
  /* L'agent ne donne jamais de date : il laisse entendre où il en est. */
  const PENSER = {
    chaud: ['C’est intéressant. On va y penser sérieusement.', 'Il y a du bon là-dedans. Laissez-nous en parler à la maison.', 'On n’est pas loin de quelque chose. Je vous reviens.', 'Mon client a aimé ce qu’il a lu. Il veut dormir là-dessus.',
      'Ça mérite réflexion. Il aime la ville, il faut le dire.', 'Je regarde les chiffres avec lui et on se reparle.', 'Bonne base de discussion. Donnez-nous un peu de temps.', 'Il veut en parler avec sa conjointe avant de dire quoi que ce soit.'],
    tiede: ['Hmm. On va l’examiner, sans promesse.', 'Je transmets. Je ne vous cache pas qu’on attendait un peu mieux.', 'Il va y réfléchir, mais ne retenez pas votre souffle.', 'C’est noté. Il a des questions sur son avenir ici.',
      'On prend le temps de voir ce que ça veut dire pour lui.', 'Pas un non, pas un oui. Laissez-moi travailler.'],
    autonomeChaud: ['Vous êtes la meilleure offre jusqu’à maintenant.', 'Belle proposition. Laissez-moi écouter les autres et je vous reviens.', 'Vous êtes dans le portrait, c’est sûr. J’ai encore deux ou trois appels à retourner.', 'Il aime votre projet. On veut juste voir ce qui rentre encore.',
      'Sérieuse offre. Je ne vous ferai pas attendre pour rien.', 'Pour l’instant, c’est vous qui menez. Pour l’instant.', 'Il veut visiter la ville dans sa tête avant de signer. On se reparle.'],
    autonomeTiede: ['J’ai d’autres clubs au bout du fil. Je vous reviens.', 'On garde votre offre sur la table, mais il y a plus haut.', 'Laissez-moi écouter ce que le marché a à dire.', 'Merci de l’intérêt. Il n’est pas pressé.',
      'C’est un début. D’autres ont des arguments, je vous avertis.', 'Il veut jouer pour un gagnant. Convainquez-moi un peu plus, ou donnez-moi du temps.'],
  };
  function mot(S, p, d, off) {
    const chaud = off.sal >= seuil(S, p, d, off) * .95, l = PENSER[p.t === -1 ? (chaud ? 'autonomeChaud' : 'autonomeTiede') : chaud ? 'chaud' : 'tiede'];
    // Les dernières phrases entendues ne reviennent pas tout de suite
    const vus = (S.motsAgent ||= []), neufs = l.filter(x => !vus.includes(x)), choix = neufs.length ? neufs : l, x = choix[Math.floor(Math.random() * choix.length)];
    vus.push(x); if (vus.length > 14) vus.shift();
    return x;
  }
  // Dépose l'offre ; les règles (plafond, effectif, durée) sont vérifiées tout de suite
  function envoyer(S, i) {
    const p = S.P[i], d = dossier(S, i), off = d.off;
    if (!jours_(S) || pari(S, p)) return proposer(S, i);
    if (attente(S, i)) return { ok: false, raison: 'Une offre attend déjà sa réponse.' };
    if (bloque(S, p, d)) return proposer(S, i);
    const essai = C.offrir(S, i, off.sal, off.an, off.cl || null, C.bonisPermis(p, off.an) ? off.bonis : 0, { accepte: false, sb: off.sb, par: off.par }, !!off.v2);
    if (!essai.ok && essai.raison !== 'refus') return essai;
    const x = delai(S, p, d, off);
    const phrase = mot(S, p, d, off);
    (S.offresK ||= {})[i] = { jour: Eng.auj(S) + x.n, yr: S.yr, t: S.me, off: { ...off }, mot: phrase };
    dire(d, 1, resume(p, off));
    dire(d, 0, `« ${phrase} »`);
    return { ok: true, differe: true, jours: x.n, mot: phrase };
  }
  const retirerOffre = (S, i) => { if (S.offresK) delete S.offresK[i]; };
  /* Un agent libre n'attend pas que toi : plus il est bon et moins l'offre est forte, plus on peut te le souffler. */
  const PERDU = ['Désolé, {v} a fait mieux et il a signé.', 'J’avais prévenu : {v} est arrivé avec plus. C’est signé.', 'Il a choisi {v}. Rien contre vous, le projet lui parlait davantage.', 'Trop tard : la poignée de main est donnée à {v}.', '{v} a mis sur la table ce que vous n’avez pas voulu mettre.'];
  const risque = (S, p, off) => borne(.05 + (Eng.ovr(p) - 70) * .018 - (off.sal / (seuil(S, p, dossier(S, p.i), off) || 1) - 1) * 1.5, 0, .6);
  function souffle(S, i, off) {
    const p = S.P[i];
    if (p.t !== -1 || Math.random() >= risque(S, p, off)) return null;
    const sal = arrondi(borne(off.sal * (1.03 + Math.random() * .12), C.minimum(S.yr), C.maximum(S.yr, S)));
    const clubs = S.teams.map(t => t.id).filter(t => !Eng.humain(S, t) && C.espace(S, t) >= sal + 500 && Eng.roster(S, t).length < C.MAX_EFFECTIF).sort(() => Math.random() - .5);
    if (!clubs.length) return null;
    C.engager(S, i, clubs[0], sal, off.an);
    return S.teams[clubs[0]].city;
  }
  // Les réponses arrivées à échéance, pour le club dont le bureau est ouvert
  function repondre(S) {
    const faites = [];
    for (const [i, x] of Object.entries(S.offresK || {})) {
      if (x.t !== S.me || (x.yr === S.yr && jours_(S) && Eng.auj(S) < x.jour)) continue;
      delete S.offresK[i];
      const d = dossier(S, +i); d.off = { ...x.off };
      const ville = souffle(S, +i, x.off);
      if (ville) {
        const phrase = `« ${PERDU[Math.floor(Math.random() * PERDU.length)].replace('{v}', ville)} »`;
        dire(d, 0, phrase);
        faites.push({ i: +i, ok: true, accepte: false, perdu: ville, dernier: phrase });
        continue;
      }
      const r = proposer(S, +i);
      faites.push({ i: +i, ...r, dernier: d.msgs.at(-1)?.[1] || '' });
    }
    return faites;
  }
  const resume = (p, o) => `« ${ans(o.an)} à ${M(o.sal)}${o.par ? C.pente(o.par) > 0 ? ', payé plus tôt' : C.pente(o.par) < 0 ? ', payé plus tard' : ', réparti à ta façon' : ''}${o.sb ? `, ${o.sb} % en bonis à la signature` : ''}${o.cl ? `, clause de ${NOMS_CLAUSES[o.cl]}` : ''}${o.role ? `, ${o.role === 2 ? (p.p === 'D' ? 'première paire' : 'premier trio') : 'un rôle important'} promis` : ''}. »`;

  function rompre(S, i) {
    const p = S.P[i], d = dossier(S, i);
    delete d.contre; d.rompu = S.d + Math.round(PAUSE * Math.max(1, agent(p).rancune)); marquer(S, agent(p), -1.5); if (p.t === S.me) p.moral = Math.max(0, V.moral(p) - 5);
    dire(d, 1, 'Tu mets fin aux discussions.');
  }

  /* Joueurs comparables : même position, cote et âge voisins, contrat standard en cours */
  function comparables(S, p, n = 4) {
    const loin = x => Math.abs(Eng.ovr(x) - Eng.ovr(p)) + Math.abs(x.age - p.age) * .6 + (x.p === p.p ? 0 : 2);
    return S.P.filter(x => x !== p && x.t >= 0 && x.k?.an > 0 && x.k.type !== 'ELC' && Eng.cat(x) === Eng.cat(p)).sort((a, b) => loin(a) - loin(b)).slice(0, n).sort((a, b) => a.k.sal - b.k.sal);
  }
  // Masse déjà engagée dans i saisons
  function engage(S, i) {
    const joueurs = S.P.filter(p => p.t === S.me && p.k).reduce((s, p) => s + (p.k.an > i ? C.coup(p) : p.k.prol && p.k.an + p.k.prol.an > i ? p.k.prol.sal : 0), 0);
    return joueurs + C.frais(S, S.me).filter(f => f.an > i).reduce((s, f) => s + f.montant, 0);
  }
  // L'avis de l'adjoint : une estimation, pas la vérité exacte
  function avis(S, i) {
    const p = S.P[i], d = dossier(S, i), an = Math.min(C.dureeMax(S, p), C.dureeVoulue(p));
    const idee = { ...d.off, an, par: null, role: attendu(S, p) };
    const cible = arrondi(borne(seuil(S, p, d, idee) * (1 + (alea(p, 'adjoint') - .5) * .06), C.minimum(S.yr), C.maximum(S.yr, S)));
    const r = d.off.sal / (plancher(S, p, d, d.off) || 1);
    return { an, cible, role: idee.role, chance: r >= 1.01 || parole(S, p, d, d.off) ? 'élevées' : r >= .97 ? 'partagées' : r >= .9 ? 'faibles' : 'à peu près nulles' };
  }

  return { evaluation, production, pari, PARI, PRIORITES, priorite, rangClub, AGENTS, relation, climat, ROLES, CLAUSES, NOMS_CLAUSES, PATIENCE, agent, traits, attendu, dossier, exige, annees, seuil, plancher, voulu, demandes, contreOffre, ajusterPar, repartition, bouger, saison, proposer, delai, risque, envoyer, attente, retirerOffre, repondre, rompre, bloque, comparables, engage, avis };
})();
if (typeof module !== 'undefined') module.exports = Negociation;
