/* Fabriqué par outils/anglais.js à partir de src/negotiation.js : ne pas modifier ici. */
/* Négociation de contrat en plusieurs rondes : un agent, les priorités du joueur, des contre-offres.
   Les montants sont en milliers de dollars. Aucun accès à la page. */
const Negociation = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const C = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
  const V = typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js');
  const borne = (x, a, b) => Math.max(a, Math.min(b, x)), arrondi = x => Math.round(x / 25) * 25;
  const M = n => ((v,u)=>(v=''+v)[0]==='-'||v[0]==='−'?v[0]+'$'+v.slice(1)+u:'$'+v+u)((n / 1000).toFixed(n % 100 ? 3 : 1),'M');
  const ans = n => `${n} yr${n !== 1 ? 's' : ''}`;

  /* Chaque agent a son caractère. prix : ce qu'il réclame ; patience : les refus qu'il tolère ;
     rancune : la force de sa mémoire après une chicane ; souple : sa marge pour conclure. */
  const AGENTS = [
    { nom: 'Sylvie Caron', style: 'tough, but reliable', prix: 1.03, patience: 0, rancune: 1.5, souple: 1, effet: 'She asks for a lot, but she remembers a good deal as long as she remembers a quarrel.' },
    { nom: 'Marc Deslauriers', style: 'likes long contracts', prix: 1, patience: 0, rancune: 1, souple: 1, long: true, effet: 'Give him the term he wants and the salary drops. Shorter, it goes up.' },
    { nom: 'Josée Bédard', style: 'pragmatique', prix: .99, patience: 0, rancune: .5, souple: 1.5, effet: 'She closes near the target and forgives quickly.' },
    { nom: 'Pierre-Luc Amyot', style: 'patient', prix: 1, patience: 2, rancune: .75, souple: 1, effet: 'You can come back to the table several times.' },
    { nom: 'Nathalie Roux', style: 'drives a hard bargain', prix: 1.02, patience: 0, rancune: 2, souple: 0, effet: 'No last-minute discounts, and she holds a serious grudge.' },
    { nom: 'Kevin O’Connor', style: 'in a hurry to close', prix: .97, patience: -2, rancune: 1, souple: 1, effet: 'Cheaper, but he hangs up fast.' }
  ];
  const ROLES = ['No promises', 'Big role (top 2 lines or pairs)', 'Top line or pair and power play'];
  const CLAUSES = ['', 'M-NTC', 'NTC', 'NMC'];
  const NOMS_CLAUSES = { '': 'none', 'M-NTC': 'modified no-trade', NTC: 'no-trade', NMC: 'non-mouvement' };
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
  const climat = n => n >= 5 ? 'very good' : n >= 2 ? 'good' : n > -2 ? 'neutre' : n > -5 ? 'froide' : 'on the rocks';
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
    argent: ['Money', 'He wants the best salary possible, wherever it is.'],
    coupe: ['Winning', 'He’d take less from a contender, and asks more from a team near the bottom.'],
    role: ['His role', 'The ice time he’s promised matters more than the rest.'],
    rester: ['Stability', 'Staying where he is earns a discount; moving costs extra.'],
    duree: ['Security', 'He trades salary for contract years.']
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
    if (p.s?.[0] >= min) return { s: p.s, quand: 'this season' };
    const s = p.car?.at(-1)?.s;
    return s?.[0] >= min ? { s, quand: 'last season' } : null;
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
      const dit = p.p === 'G' ? `.${String(Math.round(pr.sien * 1000)).padStart(3, '0')} save percentage ${pr.quand}` : pr.s[1] + pr.s[2] === 1 ? `One point in ${((n,m)=>n+" "+(+n===1?m:m+"s"))(pr.s[0],'game')} ${pr.quand}` : `${((n,m)=>n+" "+(+n===1?m:m+"s"))(pr.s[1] + pr.s[2],'point')} in ${((n,m)=>n+" "+(+n===1?m:m+"s"))(pr.s[0],'game')} ${pr.quand}`;
      arg(1 + borne((pr.ratio - 1) * .15, -.07, .09), `${dit[0].toUpperCase() + dit.slice(1)}: ${pr.ratio > 1 ? 'better' : 'less'} than players of his caliber.`);
    }
    const comps = comparables(S, p), med = mediane(comps.map(x => x.k.sal)), ref = C.marche(S, p);
    if (med && Math.abs(med / ref - 1) >= .08) {
      const x = comps.find(c => c.k.sal === med);
      arg(1 + borne((med / ref - 1) * .25, -.05, .06), `His comparables make ${med > ref ? 'a lot' : 'a little'}: ${x.f} ${x.l} gets ${M(med)}.`);
    }
    if (!C.autonome(p)) arg(.95, 'Restricted free agent: his leverage is limited.');
    if (p.grave || p.graveAn) arg(.96, 'He’s coming off a big injury and looking for security.');
    f = borne(f, .88, 1.14);
    // Dans le vestiaire : il ne veut pas gagner moins qu'un coéquipier moins fort que lui
    let plancherClub = 0;
    if (p.t === S.me) {
      const moins = Eng.roster(S, S.me).filter(x => x !== p && Eng.cat(x) === Eng.cat(p) && Eng.ovr(x) <= Eng.ovr(p) - 2 && x.k?.an > 0 && x.k.type !== 'ELC').sort((a, b) => b.k.sal - a.k.sal)[0];
      const base = C.demande(S, p, voulues(S, p), null);
      if (moins && moins.k.sal > base * f) { plancherClub = Math.min(moins.k.sal * .97, base * 1.15); args.push({ pour: true, poids: plancherClub / base - 1, texte: `${moins.f} ${moins.l} makes ${M(moins.k.sal)} on your team and he thinks he’s better.` }); }
    }
    // Un ami, un rival ou le coach : déjà compté dans la demande, l'agent le dit tout haut
    for (const [pour, texte, poids] of (typeof Relations !== 'undefined' ? Relations : require('./relations.js')).raisons(S, p)) args.push({ pour, poids, texte });
    const imp = C.impots(S.me), ici = S.teams[S.me].city;
    if (imp.sens) args.push({ pour: imp.sens > 0, poids: imp.pct / 100, texte: imp.sens > 0 ? `High taxes in ${ici}: he asks for about ${imp.pct}% more.` : `Low taxes in ${ici}: he asks for about ${imp.pct}% less.` });
    return { facteur: f, plancher: plancherClub, args: args.sort((a, b) => b.poids - a.poids) };
  }
  /* Parier sur lui-même : un jeune qui connaît une saison du tonnerre à sa dernière année préfère attendre */
  function pari(S, p) {
    if (!(p.t === S.me && S.ph === 'season' && p.k?.an === 1 && p.age <= 29 && S.r < 55 && p.s?.[0] >= 15)) return false;
    const pr = production(S, p);
    return !!pr && pr.quand === 'this season' && pr.ratio >= 1.2 && alea(p, `pari:${S.yr}`) < .6;
  }
  const PARI = '“He’s having the season of his life. We’re not negotiating now: come back after the 55th game, and the price may have gone up.”';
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
      if (r >= 3) d.msgs.push([0, '“Good to see you again. It’s always gone well between us.”']);
      else if (r <= -3) d.msgs.push([0, '“I haven’t forgotten our last discussion. Be serious this time.”']);
      d.msgs.push([0, `“To be honest: his priority is ${PRIORITES[priorite(p)][0].toLowerCase()}.”`]);
      d.msgs.push([0, `“${p.f} ${tr.rester >= 65 ? 'wants to stay here' : tr.rester >= 40 ? 'is open to talking' : 'will listen to what the market has to offer'}. We see ${ans(v.an)} at around ${M(v.sal)}${v.cl ? ', with a clause: ' + NOMS_CLAUSES[v.cl] : ''}.”`]);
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
    return [off.sal < v.sal && 'the salary', off.an < v.an && 'the term', off.sb < v.sb && 'the signing bonus', CLAUSES.indexOf(off.cl) < CLAUSES.indexOf(v.cl) && 'the clause', off.role < v.role && 'the role'].filter(Boolean);
  }

  const dire = (d, qui, texte) => { d.msgs.push([qui, texte]); if (d.msgs.length > MAX_BOITE) d.msgs.shift(); };
  const bloque = (S, p, d) => d.rompu !== null && (S.ph !== 'season' || S.d < d.rompu);

  /* Envoie l'offre du dossier. L'agent accepte, fait une contre-offre ou claque la porte. */
  function proposer(S, i) {
    const p = S.P[i], d = dossier(S, i), off = d.off, non = raison => ({ ok: false, raison });
    if (pari(S, p)) return non(PARI);
    if (bloque(S, p, d)) return non(S.ph === 'season' ? `The agent won’t take your calls for ${((n,m)=>n+" "+(+n===1?m:m+"s"))(d.rompu - S.d,'day')}.` : 'The agent won’t hear anything more before next season.');
    if (d.rompu !== null) { d.rompu = null; d.patience = 2; }
    const max = C.dureeMax(S, p);
    if (off.sb < 0 || off.sb > 60) return non('Signing bonuses range from 0 to 60% of the contract.');
    if (off.cl && !C.autonome(p)) return non('Clauses are reserved for players eligible for unrestricted free agency.');
    if (off.role && p.p === 'G') off.role = 0;
    const s = seuil(S, p, d, off), dem = demandes(S, p, d), liste = manques(dem, off);
    // Il tient parole : sa propre contre-offre, acceptée telle quelle, est toujours un oui
    const accepte = (parole(S, p, d, off) || off.sal >= plancher(S, p, d, off)) && off.an >= 1 && off.an <= max;
    const essai = C.offrir(S, i, off.sal, off.an, off.cl || null, C.bonisPermis(p, off.an) ? off.bonis : 0, { accepte, sb: off.sb, role: off.role, par: off.par }, !!off.v2);
    if (essai.attente) {
      dire(d, 1, resume(p, off));
      dire(d, 0, '“Got it. Other teams are on him: I’ll get back to you next hour.”');
      return { ok: true, accepte: true, attente: true };
    }
    if (essai.ok) {
      if (off.role && !S.promesses?.some(x => x.i === i) && p.t === S.me) (S.promesses ||= []).push({ i, reste: 8, tenus: 0 });
      p.moral = Math.min(100, V.moral(p) + 6);
      marquer(S, agent(p), 2);
      dire(d, 1, resume(p, off));
      dire(d, 0, liste.length ? `“We didn’t get everything (${liste.join(', ')}), but overall it works for him. Deal.”` : '“Deal. Send the papers.”');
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
      dire(d, 0, '“We’re done here. Call us back when you’re serious.”');
      return { ok: true, accepte: false, rompu: true };
    }
    const v = voulu(S, p, d), points = [];
    if (insulte) points.push('this offer isn’t serious');
    else if (off.sal >= s * .95) points.push('we’re getting closer');
    if (attendu(S, p) > off.role && traits(S, p).role >= 55) points.push('he wants a guarantee on his role');
    if (off.sb < v.sb && traits(S, p).argent >= 60) points.push('he wants more guaranteed money at signing');
    if (annees(S, p, off.an) > 1) points.push(off.an < v.an ? `at ${ans(off.an)}, the price goes up` : `${ans(off.an)} is long for him`);
    else if (off.an <= v.an && off.an < max && p.age >= 29) points.push('one more year would help');
    const contre = arrondi(borne(exige(S, p, off) * (1 + marge(d)), C.minimum(S.yr), C.maximum(S.yr, S)));
    d.contre = { an: off.an, sal: contre, sb: off.sb, cl: off.cl || '', role: off.role, bonis: off.bonis || 0, pente: C.pente(off.par), j: S.d };
    const fort = evaluation(S, p).args.find(a => a.pour);
    const phrase = points.length ? points.join(', and ') : 'it’s still a little short';
    dire(d, 0, `“${phrase[0].toUpperCase() + phrase.slice(1)}. On your terms, it would take ${M(contre)}.${d.patience <= 2 ? ' And my patience has limits.' : ''}${fort && d.tours === 1 ? ` Don’t forget this. ${fort.texte}` : ''}”`);
    return { ok: true, accepte: false, contre };
  }
  /* ---------- La réponse ne tombe plus tout de suite ----------
     De 1 à 5 jours : plus le joueur est convoité ou hésitant, plus c'est long. */
  function delai(S, p, d, off) {
    if (parole(S, p, d, off)) return { n: 1, raisons: ['those are his own terms'] };
    const tr = traits(S, p), ratio = off.sal / (seuil(S, p, d, off) || 1), cote = Eng.ovr(p), libre_ = p.t === -1, raisons = [];
    let n = 1;
    if (cote >= 85) { n += 2; raisons.push('several teams want him'); } else if (cote >= 78) { n += 1; raisons.push('other teams are asking around'); }
    if (ratio >= .9 && ratio <= 1.05) { n += 1; raisons.push('the offer makes him hesitate'); }
    if (tr.patience >= 65) { n += 1; raisons.push('he always takes his time'); }
    if (!libre_ && tr.rester >= 70) { n -= 1; raisons.push('he wants to stay'); }
    // Une offre très généreuse ou ridicule se règle vite
    if (ratio >= 1.12) return { n: 1, raisons: ['you don’t turn down an offer like that for long'] };
    if (ratio < .8) return { n: 1, raisons: ['the answer shouldn’t take long'] };
    return { n: borne(n, 1, 5), raisons };
  }
  const attente = (S, i) => S.offresK?.[i];
  const jours_ = S => S.ph === 'season' || S.ph === 'playoffs';
  /* L'agent ne donne jamais de date : il laisse entendre où il en est. */
  const PENSER = {
    chaud: ['It’s interesting. We’ll think about it seriously.', 'There’s good stuff in there. Let us talk about it at home.', 'We’re not far from something. I’ll get back to you.', 'My client liked what he read. He wants to sleep on it.',
      'It’s worth thinking over. He likes the city, I have to say.', 'I’ll go over the numbers with him and we’ll talk again.', 'Good basis for discussion. Give us a little time.', 'He wants to talk it over with his partner before saying anything.'],
    tiede: ['Hmm. We’ll look at it, no promises.', 'I’ll pass it on. I won’t hide that we expected a bit better.', 'He’ll think about it, but don’t hold your breath.', 'Noted. He has questions about his future here.',
      'We’re taking the time to see what this means for him.', 'Not a no, not a yes. Let me work.'],
    autonomeChaud: ['You’re the best offer so far.', 'Nice proposal. Let me listen to the others and I’ll get back to you.', 'You’re in the picture, for sure. I still have two or three calls to return.', 'He likes your project. We just want to see what else comes in.',
      'Serious offer. I won’t keep you waiting for nothing.', 'For now, you’re in the lead. For now.', 'He wants to picture himself in the city before signing. We’ll talk again.'],
    autonomeTiede: ['I have other teams on the line. I’ll get back to you.', 'We’re keeping your offer on the table, but there are higher ones.', 'Let me hear what the market has to say.', 'Thanks for your interest. He’s in no hurry.',
      'It’s a start. Others have good arguments, I’m warning you.', 'He wants to play for a winner. Convince me a little more, or give me time.'],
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
    if (attente(S, i)) return { ok: false, raison: 'An offer is already waiting for his answer.' };
    if (bloque(S, p, d)) return proposer(S, i);
    const essai = C.offrir(S, i, off.sal, off.an, off.cl || null, C.bonisPermis(p, off.an) ? off.bonis : 0, { accepte: false, sb: off.sb, par: off.par }, !!off.v2);
    if (!essai.ok && essai.raison !== 'refus') return essai;
    const x = delai(S, p, d, off);
    const phrase = mot(S, p, d, off);
    (S.offresK ||= {})[i] = { jour: Eng.auj(S) + x.n, yr: S.yr, t: S.me, off: { ...off }, mot: phrase };
    dire(d, 1, resume(p, off));
    dire(d, 0, `“${phrase}”`);
    return { ok: true, differe: true, jours: x.n, mot: phrase };
  }
  const retirerOffre = (S, i) => { if (S.offresK) delete S.offresK[i]; };
  /* Un agent libre n'attend pas que toi : plus il est bon et moins l'offre est forte, plus on peut te le souffler. */
  const PERDU = ['Sorry, {v} did better and he signed.', 'I warned you: {v} came in with more. It’s signed.', 'He chose {v}. Nothing against you, the project just spoke to him more.', 'Too late: he already shook hands with {v}.', '{v} put on the table what you wouldn’t.'];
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
        const phrase = `“${PERDU[Math.floor(Math.random() * PERDU.length)].replace('{v}', ville)}”`;
        dire(d, 0, phrase);
        faites.push({ i: +i, ok: true, accepte: false, perdu: ville, dernier: phrase });
        continue;
      }
      const r = proposer(S, +i);
      faites.push({ i: +i, ...r, dernier: d.msgs.at(-1)?.[1] || '' });
    }
    return faites;
  }
  const resume = (p, o) => `“${ans(o.an)} at ${M(o.sal)}${o.par ? C.pente(o.par) > 0 ? ', paid earlier' : C.pente(o.par) < 0 ? ', paid later' : ', spread your way' : ''}${o.sb ? `, ${o.sb}% in signing bonuses` : ''}${o.cl ? `, ${NOMS_CLAUSES[o.cl]} clause` : ''}${o.role ? `, ${o.role === 2 ? (p.p === 'D' ? 'top pair' : 'top line') : 'a big role'} promised` : ''}.”`;

  function rompre(S, i) {
    const p = S.P[i], d = dossier(S, i);
    delete d.contre; d.rompu = S.d + Math.round(PAUSE * Math.max(1, agent(p).rancune)); marquer(S, agent(p), -1.5); if (p.t === S.me) p.moral = Math.max(0, V.moral(p) - 5);
    dire(d, 1, 'You end the talks.');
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
    return { an, cible, role: idee.role, chance: r >= 1.01 || parole(S, p, d, d.off) ? 'high' : r >= .97 ? 'even' : r >= .9 ? 'faibles' : 'slim to none' };
  }

  return { evaluation, production, pari, PARI, PRIORITES, priorite, rangClub, AGENTS, relation, climat, ROLES, CLAUSES, NOMS_CLAUSES, PATIENCE, agent, traits, attendu, dossier, exige, annees, seuil, plancher, voulu, demandes, contreOffre, ajusterPar, repartition, bouger, saison, proposer, delai, risque, envoyer, attente, retirerOffre, repondre, rompre, bloque, comparables, engage, avis };
})();
if (typeof module !== 'undefined') module.exports = Negociation;
