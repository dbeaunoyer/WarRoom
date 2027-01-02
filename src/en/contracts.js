/* Fabriqué par outils/anglais.js à partir de src/contracts.js : ne pas modifier ici. */
/* Contrats, plafond salarial et entre-saison, inspirés de la convention collective de la LNH 2026-2030.
   Les montants sont en milliers de dollars. Aucun accès à la page. */
const Contrats = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const R = Math.random, ri = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = a => a[Math.floor(R() * a.length)];
  const borne = (x, a, b) => Math.max(a, Math.min(b, x)), arrondi = x => Math.round(x / 25) * 25;

  const PLAFONDS = [104000, 113500], MINIMUMS = [850, 900, 950, 1000];
  /* Les deux premiers plafonds sont ceux de la vraie ligue. Les suivants montent de 2 à 8 % : la ligue fixe celui de
     l'an prochain en fin de saison (S.plafs) ; d'ici là, tout montant futur est une estimation à 5 % par an. */
  const rond = x => Math.round(x / 500) * 500;
  const connu = (an, S) => an <= PLAFONDS.length || S?.plafs?.[an] !== undefined;
  function plafond(an, S) {
    if (an <= PLAFONDS.length) return PLAFONDS[an - 1];
    let n = an; while (!connu(n, S)) n--;
    return n === an ? S.plafs[an] : rond((PLAFONDS[n - 1] ?? S.plafs[n]) * Math.pow(1.05, an - n));
  }
  // Le hasard vient de la partie elle-même : les deux DG d'une ligue en ligne voient le même montant
  function fixerPlafond(S, an) {
    if (connu(an, S)) return;
    let h = 2166136261; for (const c of S.P.slice(0, 8).map(p => p.f + p.l).join('') + an) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    h = Math.imul(h ^ h >>> 15, 2246822519) >>> 0; h = (h ^ h >>> 13) >>> 0;
    const u = ((h & 0xffff) + (h >>> 16)) / 131070, avant = plafond(an - 1, S);
    (S.plafs ||= {})[an] = Math.max(rond(avant * (1.02 + .06 * u)), avant + 500);
  }
  const minimum = an => MINIMUMS[Math.min(an, MINIMUMS.length) - 1];
  const maximum = (an, S) => Math.round(plafond(an, S) * .2);
  const MAX_EFFECTIF = 23, MAX_CONTRATS = 50;
  const plancher = (an, S) => Math.round(plafond(an, S) * .7394 / 100) * 100;
  // 23 joueurs jusqu'à la date limite des échanges ; ensuite et durant l'été, pas de maximum pratique
  // Aucune limite de 23 de la date limite jusqu'au camp suivant, repêchage compris
  const limiteEffectif = S => ['playoffs', 'done', 'repechage', 'intersaison'].includes(S.ph) || (S.ph === 'season' && S.sched && S.r >= Math.round(S.sched.length * .81)) ? MAX_CONTRATS : MAX_EFFECTIF;
  /* Liste des blessés : une absence de 7 jours et plus libère la place du joueur dans les 23, pas son salaire.
     Il la garde jusqu'à son retour (p.ir), et n'est réactivé que s'il y a de la place. Les clubs de l'ordinateur s'en passent. */
  const IR_JOURS = 7, surListe = p => !!p.ir || !!p.ltir || p.inj >= IR_JOURS;
  const compter = (S, t, l) => Eng.humain(S, t) ? l.filter(p => !surListe(p)).length : l.length;
  const places = (S, t) => compter(S, t, Eng.roster(S, t));
  const contrats = (S, t) => S.P.filter(p => p.k?.an > 0 && p.k.type !== 'AHL' && (p.t === t || (p.t === -4 && p.ferme === t))).length;

  // Valeur marchande d'un joueur : ce qu'il peut espérer par saison
  function marche(S, p) {
    const age = p.age <= 24 ? .85 : p.age <= 31 ? 1 : p.age <= 34 ? .8 : .55;
    let v = (minimum(S.yr) + 9.2 * Math.pow(Math.max(0, Eng.ovr(p) - 60), 2.05)) * age * (plafond(S.yr, S) / 104000);
    // Au-dessus de 11 % du plafond, chaque palier coûte plus cher à obtenir : le sommet reste près de 15 %
    const haut = plafond(S.yr, S) * .11;
    if (v > haut) v = haut + (v - haut) * .55;
    return arrondi(borne(v, minimum(S.yr), maximum(S.yr, S)));
  }
  const dureeElc = age => age <= 21 ? 3 : age <= 23 ? 2 : 1;
  // Matchs joués dans la LNH ; estimés pour les joueurs sans historique
  const mj = p => p.mj ?? Math.max(0, (p.sais || 0) - 1) * (Eng.ovr(p) >= 68 ? 60 : 10);
  // Il a déjà fait une saison complète avec un grand club : 60 matchs d'un coup, ou 82 en tout (la moitié pour un gardien)
  const saisonPro = p => { const k = p.p === 'G' ? .5 : 1, ici = p.s?.[0] || 0; return ici >= 60 * k || (p.car || []).some(c => c.s?.[0] >= 60 * k) || mj(p) + ici >= 82 * k; };
  const groupe6 = p => p.age >= 25 && (p.sais || 0) >= 3 && mj(p) < (p.p === 'G' ? 28 : 80);
  const autonome = p => p.age >= 27 || (p.sais || 0) - (p.xr || 0) >= 7 || groupe6(p);
  const statut = p => autonome(p) ? 'UFA' : 'RFA';

  function clause(p, sal) {
    if (p.age < 27 || sal < 5000 || R() > .55) return null;
    const c = pick(['NTC', 'M-NTC', 'NMC']);
    return c;
  }
  /* Les trois clubs qu'un joueur refuse, chacun pour une raison : un club faible, le grand rival du sien,
     un petit marché ou un club trop loin de chez lui. S.teams et les effectifs suffisent, donc une vieille partie se met à jour toute seule. */
  const forces = new WeakMap();
  function faibles(S) {
    const cle = `${S.yr}:${Math.floor((S.r || 0) / 10)}`, vu = forces.get(S); if (vu?.cle === cle) return vu.l;
    const f = S.teams.map(t => { const l = S.P.filter(p => p.t === t.id).map(Eng.ovr).sort((a, b) => b - a).slice(0, 18); return { t: t.id, v: l.reduce((a, b) => a + b, 0) / (l.length || 1) }; }).sort((a, b) => a.v - b.v).slice(0, 7).map(x => x.t);
    forces.set(S, { cle, l: f }); return f;
  }
  const loin = (a, b) => Math.hypot(a.lat - b.lat, (a.lon - b.lon) * .75);
  const grandRival = (S, t) => S.teams.filter(x => x.id !== t && x.div === S.teams[t].div).sort((a, b) => loin(S.teams[t], a) - loin(S.teams[t], b))[0]?.id;
  function refus(S, p, t = p.t) {
    const l = [], mien = S.teams[t], met = (id, r, de) => { if (id !== undefined && id !== t && l.length < 3 && !l.some(x => x[0] === id)) l.push([id, r, ...(de === undefined ? [] : [de])]); };
    const f = faibles(S), au = x => x[Math.floor(R() * x.length)];
    if (mien) met(grandRival(S, t), 'rival', t);
    met(au(f), 'faible');
    if (mien && p.age >= 30 && R() < .5) met(au([...S.teams].sort((a, b) => loin(mien, b) - loin(mien, a)).slice(0, 5)).id, 'loin');
    met(au([...S.teams].sort((a, b) => a.mf - b.mf).slice(0, 8)).id, 'marche');
    for (let k = 0; l.length < 3 && k < 20; k++) met(au(f), 'faible');
    return l;
  }
  // Les contrats d'avant n'ont que trois clubs au hasard : ils reçoivent une vraie liste
  function motiver(S) { let n = 0; for (const p of S.P) if (p.k?.cl === 'M-NTC' && !p.k.motifs) { const l = refus(S, p); p.k.liste = l.map(x => x[0]); p.k.motifs = l; n++; } return n > 0; }
  const motRefus = (S, [, r, de]) => r === 'faible' ? 'club is too weak' : r === 'rival' ? `big rival of ${S.teams[de].city}` : r === 'loin' ? 'too far from his family' : 'market is too small';
  // Pourquoi il dit non à ce club-là, ou rien s'il ne le refuse pas
  const pourquoi = (S, p, t) => { const x = p.k?.cl === 'M-NTC' && p.k.motifs?.find(y => y[0] === t); return x ? motRefus(S, x) : ''; };
  function contrat(S, p, sal, an, cl, t = p.t) {
    const k = { sal: arrondi(sal), an, de: an, type: 'STD', cl: cl || null, ret: [] };
    if (cl === 'M-NTC') { k.motifs = refus(S, p, t); k.liste = k.motifs.map(x => x[0]); }
    if (p.age >= 35) k.c35 = true;
    return k;
  }
  const maxEntree = an => minimum(an) + 175;
  const entree = (S, p) => ({ sal: arrondi(borne(minimum(S.yr) + ri(0, 7) * 25, minimum(S.yr), maxEntree(S.yr))), an: dureeElc(p.age), de: dureeElc(p.age), type: 'ELC', cl: null, ret: [], ...(p.pot >= 74 ? { bonis: p.pot >= 80 ? 1000 : 500 } : {}) });

  /* Donne un contrat à chaque joueur d'une partie qui n'en a pas encore. */
  function assurer(S) {
    if (S.plafonne) return S;
    S.plafonne = true; S.frais ||= [];
    for (const p of S.P) {
      p.sais ??= Math.max(0, p.age - 20);
      if (p.age <= 23 && Eng.ovr(p) < 80) p.k = { ...entree(S, p), an: ri(1, dureeElc(p.age)) };
      else { const sal = borne(marche(S, p) * (.82 + R() * .3), minimum(S.yr), maximum(S.yr, S)); p.k = contrat(S, p, sal, ri(1, p.age < 30 ? 6 : 3), clause(p, sal)); }
    }
    // Chaque équipe commence sous le plafond, avec un peu de marge, et au-dessus du plancher
    for (const t of S.teams) {
      const cible = plafond(S.yr, S) * (.9 + R() * .06), r = Eng.roster(S, t.id), total = masse(S, t.id);
      if (total > cible) { const base = r.length * minimum(S.yr), f = (cible - base) / (total - base); r.forEach(p => { if (p.k.type !== 'ELC') p.k.sal = arrondi(minimum(S.yr) + (p.k.sal - minimum(S.yr)) * f); }); }
      // Trop bas : on relève les salaires des contrats réguliers
      // jamais bien au-dessus de leur valeur : un contrat trop lourd, un autre DG le donnerait
      const plancherIci = plancher(S.yr, S) * 1.03, vise = Eng.humain(S, t.id) ? plancherIci : plafond(S.yr, S) * (.83 + R() * .08), reg = r.filter(p => p.k.type !== 'ELC');
      const lever = (bas, max) => { for (let n = 0; n < 4; n++) { const ouverts = reg.filter(p => p.k.sal < max(p)), dus = ouverts.reduce((s, p) => s + p.k.sal, 0), manque = bas - masse(S, t.id); if (manque <= 0 || !dus) return; ouverts.forEach(p => { p.k.sal = borne(arrondi(Math.min(max(p), p.k.sal * (1 + manque / dus))), minimum(S.yr), maximum(S.yr, S)); }); } };
      lever(vise, p => marche(S, p)); lever(Math.max(plancherIci, Math.min(vise, plafond(S.yr, S) * .81)), p => marche(S, p) * (Eng.ovr(p) >= 80 ? 1.08 : 1.45)); lever(plancherIci, () => Infinity);
    }
    return S;
  }

  /* ---------- Plafond ---------- */
  const retenu = p => p.k.ret.reduce((s, x) => s + x.pct, 0);
  // Un jeune que son club s'apprête à signer (p.rfa) compte déjà dans la masse de ce club
  const coup = p => p.k.an ? Math.round(p.k.sal * (100 - retenu(p)) / 100) : p.rfa ? p.rfa.sal : 0;
  // Un contrat renvoyé au club-école compte seulement pour ce qui dépasse le minimum + 375 000 $
  // Signé à 35 ans et plus, pour plus d'un an, avec un boni chaque saison ou un salaire qui baisse : aucun allègement
  const sansRepit = k => !!k?.c35 && k.de > 1 && (k.sb > 0 || !!k.par?.some((x, n, l) => n && x < l[n - 1]));
  const enfoui = (S, p) => sansRepit(p.k) ? coup(p) : Math.max(0, coup(p) - (minimum(S.yr) + 375));
  // Les jeunes et les contrats d'entrée passent sans ballottage
  // Exemption selon l'âge à la signature : [années, matchs] pour un patineur, puis pour un gardien
  const EXEMPTION = { 18: [5, 160, 6, 80], 19: [4, 160, 5, 80], 20: [3, 160, 4, 80], 21: [3, 80, 4, 60], 22: [3, 70, 4, 60], 23: [3, 60, 3, 60], 24: [2, 60, 2, 60], 25: [1, Infinity, 1, Infinity] };
  const ageSignature = p => borne(p.age - (p.sais || 0), 18, 25);
  // Signé à 18 ou 19 ans, une saison de 11 matchs ouvre ses trois dernières années d'exemption (quatre pour un gardien) : p.s11
  const ballottage = p => { const e = EXEMPTION[ageSignature(p)], g = p.p === 'G' ? 2 : 0; if (p.s11 !== undefined && (p.sais || 0) - p.s11 >= (g ? 4 : 3)) return true; return (p.sais || 0) >= e[g] || mj(p) >= e[g + 1]; };
  const sousContrat = p => p.t >= -1 || p.t === -4;
  function frais(S, t) {
    const l = (S.frais || []).filter(f => f.t === t).map(f => ({ lib: f.lib, montant: f.montant, an: f.an }));
    for (const p of S.P) { // un seul passage : la liste des joueurs est longue
      if (p.t === -4 && p.ferme === t) { const m = enfoui(S, p); if (m) l.push({ lib: `On the farm: ${p.f} ${p.l}`, montant: m, an: p.k.an }); }
      if (p.k && p.k.ret.length && sousContrat(p)) for (const x of p.k.ret) if (x.t === t) l.push({ lib: `Retained salary: ${p.f} ${p.l}`, montant: Math.round(p.k.sal * x.pct / 100), an: p.k.an });
    }
    return l;
  }
  const masse = (S, t) => Eng.roster(S, t).reduce((s, p) => s + coup(p), 0) + frais(S, t).reduce((s, f) => s + f.montant, 0) + (S.feuilles || []).reduce((s, f) => s + (f.de === t ? f.sal : 0), 0);
  // Liste des blessés à long terme : un blessé pour 24 jours ou plus libère son salaire
  // Mon club doit placer le joueur sur la liste ; les autres le font d'office
  const LTIR_JOURS = 24;
  /* Convention 2026 : un blessé qui peut revenir libère au plus le salaire moyen de la ligue. S'il est déclaré absent pour
     toute la saison, séries comprises (p.ltirS), il libère tout, mais il ne revient pas. p.ltirA : placé sous l'ancienne règle. */
  const SAISON_J = 190, FIN_J = 250;
  const moyen = S => Math.round(plafond(S.yr, S) * .0382 / 25) * 25;
  const saisonFinie = (S, p) => p.inj > 0 && (S.ph === 'season' || S.ph === 'playoffs') && p.inj >= Math.max(LTIR_JOURS, FIN_J - S.d);
  const soulage = (S, p) => p.ltirS || p.ltirA || p.urg === 2 || saisonFinie(S, p) ? coup(p) : Math.min(coup(p), moyen(S));
  const allegement = (S, t) => Eng.roster(S, t).filter(p => Eng.humain(S, t) ? p.ltir || p.urg === 2 : p.ltir || p.inj >= LTIR_JOURS).reduce((s, p) => s + soulage(S, p), 0);
  /* Retenue de salaire : deux au plus par contrat, à 75 jours de saison d'écart. L'été ne compte pas. */
  const RETENUE_J = 75;
  const jourSaison = S => S.yr * SAISON_J + (S.ph === 'season' ? Math.min(S.d, SAISON_J) : ['playoffs', 'done', 'repechage'].includes(S.ph) ? SAISON_J : 0);
  function retenueBloquee(S, p) {
    const l = p.k?.ret || []; if (!l.length) return '';
    if (l.length >= 2) return `Two teams are already retaining salary on ${p.f} ${p.l}: that’s the maximum.`;
    const n = RETENUE_J - (jourSaison(S) - (l[0].j ?? jourSaison(S)));
    return n > 0 ? `${p.f} ${p.l}’s salary is already retained: ${n} more day${(n !== 1 ? 's' : '')?'s':''} of the season must pass before a second retention.` : '';
  }
  // La deuxième retenue se calcule sur ce que son club paie vraiment
  function retenir(S, p, t, pct) { if (pct) p.k.ret.push({ t, pct: Math.round(pct * (100 - retenu(p)) / 100), j: jourSaison(S) }); }
  /* Plafond des séries : les 20 joueurs en uniforme, plus les rachats, les retenues et les contrats enfouis. */
  function series(S, t, habilles) { const total = [...new Set(habilles)].reduce((s, i) => s + (S.P[i].k ? coup(S.P[i]) : 0), 0) + frais(S, t).reduce((s, f) => s + f.montant, 0), plaf = plafond(S.yr, S); return { total, plaf, trop: Math.max(0, total - plaf) }; }
  // Une partie d'avant garde ce qu'elle avait : ses blessés déjà placés, et ses retenues datées d'aujourd'hui
  function maj26(S) { if (S.r26) return false; S.r26 = true; for (const p of S.P) { if (p.ltir) p.ltirA = true; for (const x of p.k?.ret || []) x.j ??= jourSaison(S); } return true; }
  /* Ce qui est déjà engagé dans un an (k = 1) ou deux (k = 2), en part du plafond prévu. Un DG serré pour ces années-là évite les longs contrats. */
  const engage = (S, t, k) => Eng.roster(S, t).reduce((s, p) => s + (!p.k ? 0 : p.k.an > k ? coup(p) : p.k.prol && p.k.an + p.k.prol.an > k ? p.k.prol.sal : 0), 0) / plafond(S.yr + k, S);
  const serre = (S, t) => engage(S, t, 1) > .74 ? 1 : engage(S, t, 2) > .57 ? 2 : 0;
  const espace = (S, t) => plafond(S.yr, S) + allegement(S, t) - masse(S, t);
  // L'été, un DG peut dépasser le plafond de 10 %. Tout doit rentrer avant de commencer la saison (obstacles)
  const coussin = (S, t) => Eng.humain(S, t) && ['done', 'repechage', 'intersaison'].includes(S.ph) ? Math.round(plafond(S.yr, S) * .1) : 0;
  const marge = (S, t) => espace(S, t) + coussin(S, t);
  /* Qui passe en premier au ballottage : le moins bien classé. Avant le 1er novembre, c'est le classement de la saison passée. */
  const NOVEMBRE = 30;
  const priorite = S => (S.rangP && S.d < NOVEMBRE ? S.rangP.slice() : Eng.table(S).map(x => x.t)).reverse();

  /* ---------- Négociation ---------- */
  const dureeMax = (S, p) => p.t === S.me ? 7 : 6;
  /* La durée voulue : un jeune signe un pont de 2 ou 3 ans, sauf les vedettes ; en pleine force de l'âge,
     certains veulent la sécurité et d'autres parient sur eux. Le tempérament est propre au joueur, sans hasard. */
  function dureeVoulue(p) {
    const cote = Eng.ovr(p), g = (p.i * 7 + 3) % 10;
    if (p.age <= 25) return cote >= 80 || (p.pot || 0) >= 86 ? 6 : 2 + g % 2;
    if (p.age <= 29) return g === 0 ? 3 : (cote >= 80 ? 5 : cote >= 72 ? 4 : 3) + (g >= 5 ? 1 : 0);
    if (p.age <= 32) return cote >= 80 ? 4 : cote >= 72 ? 3 : 2;
    return p.age <= 35 && cote >= 78 ? 2 : 1;
  }
  // Salaire exigé pour une durée et une clause données (sans hasard)
  const Rel = () => typeof Relations !== 'undefined' ? Relations : require('./relations.js');
  const Ri = () => typeof Rival !== 'undefined' ? Rival : require('./rival.js');
  /* L'impôt sur un gros salaire, en pourcentage, selon la ville du club (fédéral et local, arrondi). Le joueur compare ce qu'il lui reste :
     il demande un peu moins où l'impôt est bas, un peu plus où il est haut. Une petite part seulement : le reste pèse plus lourd. */
  const IMPOT = [54, 53, 48, 50, 44, 39, 54, 39, 43, 43, 44, 50, 50, 54, 45, 47, 44, 44, 39, 49, 39, 44, 44, 50, 53, 48, 48, 53, 53, 39, 54, 39], IMPOT_MOY = IMPOT.reduce((a, b) => a + b, 0) / IMPOT.length;
  const impot = t => 1 + ((IMPOT[t] ?? IMPOT_MOY) - IMPOT_MOY) * .004;
  // -1 : bas, 1 : hauts, 0 : dans la moyenne ; pct : l'écart demandé, en points
  const impots = t => { const x = Math.round((impot(t) - 1) * 100); return { sens: x >= 2 ? 1 : x <= -2 ? -1 : 0, pct: Math.abs(x) }; };
  function demande(S, p, an, cl, t = p.t === -1 ? S.me : p.t) {
    const loin = Math.abs(an - dureeVoulue(p)), fidele = p.t === S.me ? .97 : 1.04, rabais = cl === 'NMC' ? .93 : cl === 'NTC' ? .95 : cl === 'M-NTC' ? .97 : 1;
    return arrondi(borne(marche(S, p) * (1 + loin * .04) * fidele * rabais * impot(t) * Rel().prix(S, p, t) * (t === S.me ? Ri().hausse(S, p) : 1) * (S.pers && t >= 0 ? 1 - .004 * (typeof Personnel !== 'undefined' ? Personnel : require('./personnel.js')).eff(S, t, 'ana', 1) : 1), minimum(S.yr), maximum(S.yr, S)));
  }
  // Jusqu'au 30 juin, repêchage compris : le marché ouvre le 1er juillet
  const prolongeable = (S, p) => p.t === S.me && ['season', 'playoffs', 'done', 'repechage'].includes(S.ph) && p.k.an === 1 && !p.k.prol && !p.rt?.ann && !p.rt?.hors;
  /* Les prolongations des autres clubs, comme dans la vraie ligue : les vedettes signent tôt, une vague arrive avant la date limite,
     et ceux qui veulent voir le marché attendent l'été. Le plan de chacun est tiré de son nom et de l'année : rien à sauvegarder. */
  const tirage = (S, p, n) => { let h = 2166136261; for (const c of `${p.i} ${p.og || p.l} ${S.yr} ${n}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const avancement = S => S.sched?.length ? S.r / S.sched.length : 0;
  // Le joueur et son club veulent-ils s'entendre avant l'été ? rangs : les clubs du premier au dernier
  function veutSigner(S, p, rangs) {
    const cote = Eng.ovr(p), plan = (typeof Carriere !== 'undefined' ? Carriere : require('./carriere.js')).planDe(S, p.t);
    let x = autonome(p) ? cote >= 85 ? .62 : cote >= 78 ? .45 : .25 : cote >= 82 || (p.pot || 0) >= 88 ? .5 : .2;
    const r = S.r > 15 ? rangs.indexOf(p.t) : 15;
    if (autonome(p)) x += r < 10 ? .1 : r >= 24 ? -.2 : 0;
    if (p.age >= 34) x -= .15;
    if (plan === 'reconstruction' && p.age >= 30) x -= .3;
    if (p.demande) x -= .4;
    return tirage(S, p, 1) < x;
  }
  // Le moment de la signature, en part de la saison : l'automne, l'hiver, les jours avant la date limite, puis la fin de saison
  function momentSigner(S, p) { const u = tirage(S, p, 2), v = tirage(S, p, 3); return u < .35 ? v * .12 : u < .7 ? .12 + v * .5 : u < .88 ? .7 + v * .1 : .82 + v * .15; }
  const echeantsIA = S => S.P.filter(p => p.t >= 0 && !Eng.humain(S, p.t) && p.k?.an === 1 && !p.k.prol && p.k.type !== 'AHL' && !p.rt?.ann && !p.rt?.hors);
  /* Une journée : trois signatures au plus. Rend { signes, attend } : attend, les vedettes qui veulent voir le marché (dites une fois) */
  function prolongerAutres(S) {
    const signes = [], attend = [];
    if (S.ph !== 'season' || S.proj === S.d) return { signes, attend };
    S.proj = S.d;
    const f = avancement(S), rangs = Eng.table(S).map(x => x.t), an1 = plafond(S.yr + 1, S);
    for (const p of echeantsIA(S).sort((a, b) => Eng.ovr(b) - Eng.ovr(a))) {
      if (Ri().garde(S, p.i)) continue; // son agent t'a promis d'attendre l'été
      if (!veutSigner(S, p, rangs)) {
        if (!attend.length && autonome(p) && Eng.ovr(p) >= 86 && p.att !== S.yr && f >= .4 + tirage(S, p, 4) * .25) { p.att = S.yr; attend.push(p); }
        continue;
      }
      if (signes.length >= 3 || f < momentSigner(S, p)) continue;
      const an = Math.min(7, dureeVoulue(p)), sal = arrondi(demande(S, p, an, null) * (.97 + tirage(S, p, 5) * .1));
      // Il faut de la place l'an prochain, une fois la formation complétée au salaire minimum
      const reste = Eng.roster(S, p.t).filter(q => q !== p && (q.k?.an > 1 || q.k?.prol)).length;
      if (engage(S, p.t, 1) * an1 + sal + Math.max(0, 21 - reste) * minimum(S.yr + 1) * 1.2 > an1) continue;
      p.k.prol = contrat(S, p, sal, an, clause(p, sal)); signes.push(p);
    }
    return { signes, attend };
  }
  const libre = (S, p) => p.t === -1;
  const enSuspens = (S, p) => S.ph === 'intersaison' && p.t === S.me && p.k.an === 0 && !(S.hostiles || []).some(h => h.i === p.i); // une offre hostile en main : on égale ou on le laisse partir

  /* ---------- Le salaire d'une année à l'autre ----------
     k.par : ce que chaque saison du contrat paie, dans l'ordre. Absent : toutes pareilles. Le plafond compte toujours la moyenne. */
  const paie = k => k.par ? k.par.slice(-k.an) : Array(Math.max(0, k.an)).fill(k.sal);
  const somme = l => l.reduce((a, b) => a + b, 0);
  const SENS = { egal: 0, tot: 1, tard: -1 };
  // De -1 (l'argent arrive tard) à 1 (l'argent arrive tôt), selon la première moitié du contrat
  function pente(par) { if (!par || par.length < 2) return 0; const m = Math.floor(par.length / 2); return borne((somme(par.slice(0, m)) / m / (somme(par) / par.length) - 1) / .1, -1, 1); }
  /* Les règles de la ligue. Décroissant : 20 % du premier salaire d'une année à l'autre, jamais sous 71 % de la meilleure.
     Croissant : la hausse reste sous le premier salaire (ou le deuxième, le plus bas), la baisse sous la moitié. */
  function verifierPar(S, par, debut = 0, sb = 0) {
    const non = raison => ({ ok: false, raison }), haut = Math.max(...par), bas = Math.min(...par);
    if (haut === bas) return { ok: true, sens: 0 };
    if (haut > maximum(S.yr, S)) return non('No season above 20% of the cap.');
    if (par.some((x, n) => x < minimum(S.yr + debut + n))) return non('One season falls below the minimum salary.');
    if (bas < sb) return non('The signing bonus is higher than one season’s salary.');
    const m = Math.floor(par.length / 2), tot = somme(par.slice(0, m)) / m >= somme(par) / par.length;
    if (tot) {
      if (bas < haut * .71) return non('No season below 71% of the highest.');
      if (par.some((x, n) => n && Math.abs(x - par[n - 1]) > par[0] * .2)) return non('No more than 20% of the first salary between two seasons.');
      return { ok: true, sens: 1, bas };
    }
    const base = Math.min(par[0], par[1]);
    if (par[1] - par[0] > par[0]) return non('The second season can’t be more than double the first.');
    if (par.some((x, n) => n > 1 && x - par[n - 1] > base)) return non('The raise from one season to the next is too steep.');
    if (par.some((x, n) => n && par[n - 1] - x > base * .5)) return non('The drop from one season to the next is too steep.');
    return { ok: true, sens: -1, base };
  }
  // Une répartition toute faite, en ligne droite, au total exact. Rien à répartir : null
  function repartir(S, sal, an, quoi, debut = 0, sb = 0) {
    if (an < 2 || !SENS[quoi]) return null;
    for (let f = SENS[quoi] > 0 ? 1 - Math.max(.71, 1 - .2 * (an - 1)) : .4; f > .03; f -= .01) {
      const un = SENS[quoi] > 0 ? sal * 2 / (2 - f) : sal * (2 - 2 * f) / (2 - f), der = SENS[quoi] > 0 ? un * (1 - f) : un / (1 - f);
      const par = Array.from({ length: an }, (_, n) => Math.round((un + (der - un) * n / (an - 1)) / 10) * 10); par[Math.floor(an / 2)] += sal * an - somme(par);
      if (verifierPar(S, par, debut, sb).ok) return par;
    }
    return null;
  }

  /* Offre de contrat : prolongation, signature d'un joueur dont le contrat est fini, ou agent libre. */
  // Les bonis de performance sont réservés aux contrats d'un an des 35 ans et plus ou d'un retour de blessure grave
  const bonisPermis = (p, an) => an === 1 && (p.age >= 35 || !!p.grave || !!p.graveAn);
  const MAX_BONIS = 2000;
  // Contrat à deux volets : un salaire plus bas dans les mineures. Seuls les joueurs de soutien et les jeunes l'acceptent.
  const SAL_2V = 80;
  const accepte2v = (S, p) => marche(S, p) <= minimum(S.yr) * 1.6 || (p.age <= 23 && Eng.ovr(p) < 74);
  // Les contrats déjà signés reçoivent leurs deux volets une seule fois : contrats d'entrée, joueurs de soutien et jeunes pas encore établis
  function volets(S) {
    if (S.volets) return false;
    S.volets = 1;
    for (const p of S.P) {
      const k = p.k;
      if (!k || !k.an || k.type === 'AHL' || !(p.t >= 0 || p.t === -4)) continue;
      if (k.type === 'ELC' || (k.sal <= minimum(S.yr) * 1.6 && Eng.ovr(p) < 74) || (p.age <= 23 && Eng.ovr(p) < 74)) k.v2 = SAL_2V;
    }
    return true;
  }
  // Formation pleine : la signature reste possible, le joueur va au club-école
  const pleine = S => places(S, S.me) >= limiteEffectif(S);
  function offrir(S, i, sal, an, cl, bonis = 0, nego = null, v2 = false) {
    const p = S.P[i], non = raison => ({ ok: false, raison });
    const sien = prolongeable(S, p) || enSuspens(S, p);
    if (!sien && !libre(S, p)) return non('This player isn’t available.');
    const mauvais = libre(S, p) && Rel().refus(S, p, S.me); if (mauvais) return non(mauvais);
    const par = nego?.par?.length === an && an > 1 ? nego.par : null;
    if (!par && !(sal > 0)) return non('Below the minimum salary.');
    sal = par ? Math.round(somme(par) / an) : arrondi(sal);
    if (par) { const x = verifierPar(S, par, prolongeable(S, p) ? 1 : 0, Math.round(sal * (nego.sb || 0) / 100)); if (!x.ok) return non(x.raison); }
    if (sal < minimum(S.yr)) return non('Below the minimum salary.');
    if (sal > maximum(S.yr, S)) return non('Above the maximum of 20% of the cap.');
    if (an < 1 || an > (sien ? 7 : 6)) return non(`Maximum term: ${((n,m)=>n+" "+(+n===1?m:m+"s"))(sien ? 7 : 6,'year')}.`);
    if (cl && !autonome(p)) return non('Clauses are reserved for players eligible for unrestricted free agency.');
    if (v2 && !accepte2v(S, p)) return non('He refuses a two-way contract: at his level, he wants a one-way deal.');
    const versEcole = !prolongeable(S, p) && libre(S, p) && pleine(S);
    if (!prolongeable(S, p)) {
      if (versEcole && !v2) return non(`Your roster has ${((n,m)=>n+" "+(+n===1?m:m+"s"))(MAX_EFFECTIF,'player')}. To go to the farm, he needs a two-way contract.`);
      if (versEcole && S.P.filter(x => x.t === -4 && x.ferme === S.me).length >= 36) return non('Your farm team is full.');
      if (contrats(S, S.me) >= MAX_CONTRATS) return non(`Limit of ${MAX_CONTRATS} contracts per organization reached.`);
      // Le joueur dont le contrat est fini compte déjà pour zéro dans la masse
      const cout = versEcole ? Math.max(0, sal - minimum(S.yr) - 375) : sal;
      if (cout > 0 && cout > marge(S, S.me)) return non('Not enough cap space.');
    }
    if (bonis && (!bonisPermis(p, an) || bonis < 0 || bonis > MAX_BONIS)) return non('Bonuses are reserved for one-year contracts (35 and over, or returning from a serious injury), up to $2M.');
    // Une négociation a déjà tranché sur le prix ; sinon, l'agent compare à sa demande
    const veut = demande(S, p, an, cl) * Eng.attrait(S) - bonis * .6;
    if (nego) { if (!nego.accepte) return non('refus'); }
    else if (sal < veut) return non(sal < veut * .8 ? 'The agent finds the offer insulting.' : 'The agent wants a little more.');
    // Le 1er juillet, un joueur convoité répond à l'heure suivante, après avoir comparé
    if (!nego?.decision && enJuillet(S) && libre(S, p) && (S.ligue || S.jf.rivaux[i]?.length)) {
      (S.jf.offres[i] ||= {})[S.me] = { sal, an, cl: cl || null, bonis, sb: nego?.sb || 0, v2, role: nego?.role || 0, ...(par ? { par } : {}) };
      return { ok: true, attente: true };
    }
    const k = contrat(S, p, sal, an, cl, S.me);
    if (par && Math.max(...par) !== Math.min(...par)) { k.sal = sal; k.par = [...par]; }
    if (nego?.sb) k.sb = arrondi(k.sal * nego.sb / 100);
    if (bonis) k.bonis = bonis;
    if (v2) k.v2 = SAL_2V;
    if (prolongeable(S, p)) p.k.prol = k;
    else { if (libre(S, p)) { p.t = versEcole ? -4 : S.me; if (versEcole) p.ferme = S.me; } p.k = k; }
    // Pour l'article et les réactions, publiés par le bureau du DG qui a signé
    (S.signes ||= []).push({ i, t: S.me }); if (S.signes.length > 20) S.signes.shift();
    return { ok: true, ecole: versEcole };
  }
  // Offre qualificative : garde les droits d'un joueur avec restriction pour un an
  const qualificative = (S, p) => { const s = p.ancien || minimum(S.yr); return arrondi(Math.max(minimum(S.yr), s * (s <= 1250 ? 1.1 : s < 1750 ? 1.05 : 1))); };
  function qualifier(S, i) {
    const p = S.P[i];
    if (!enSuspens(S, p) || autonome(p)) return { ok: false, raison: 'This player isn’t a restricted free agent.' };
    const sal = qualificative(S, p);
    if (sal > marge(S, S.me)) return { ok: false, raison: 'Not enough cap space.' };
    p.k = contrat(S, p, sal, 1, null);
    return { ok: true };
  }
  // Avec une offre hostile en main, le laisser partir, c'est ne pas l'égaler
  function laisser(S, i) { const p = S.P[i], h = p.t === S.me && (S.hostiles || []).some(x => x.i === i); if (h) (typeof Carriere !== 'undefined' ? Carriere : require('./carriere.js')).repondre(S, i, false); else if (enSuspens(S, p)) { p.t = -1; p.k.ret = []; } }

  /* ---------- Le 1er juillet, heure par heure ---------- */
  const enJuillet = S => !!S.jf && S.jf.yr === S.yr && !S.jf.fini && S.ph === 'intersaison';
  const clubsIA = S => S.teams.map(t => t.id).filter(t => !Eng.humain(S, t));
  const peutPayer = (S, t, sal) => espace(S, t) >= sal + 1000 && Eng.roster(S, t).length < MAX_EFFECTIF && contrats(S, t) < MAX_CONTRATS;
  const vedette = (S, i) => `${S.P[i].f} ${S.P[i].l}`;
  const ville = (S, t) => S.teams[t].city;
  const argent = s => `$${(s / 1000).toFixed(2)}M`;
  // Ce que vaut une offre aux yeux du joueur : l'argent d'abord, puis la durée qu'il souhaite
  const poids = (p, o) => o.sal * (1 - .02 * Math.abs(o.an - dureeVoulue(p))) * (.97 + R() * .06);
  const meilleur = l => (l || []).slice().sort((a, b) => b.sal - a.sal)[0];
  // Ce que la priorité du joueur change quand il compare des offres
  function gout(S, p, c) { return priorites(S, p, c) * Rel().attrait(S, p, c.t) / impot(c.t); }
  function priorites(S, p, c) {
    const Ng = typeof Negociation !== 'undefined' ? Negociation : require('./negotiation.js'), k = Ng.priorite(p);
    if (k === 'argent') return 1 + (c.sal / (marche(S, p) || 1) - 1) * .5;
    if (k === 'coupe') { const r = Ng.rangClub(S, c.t); return r < 8 ? 1.12 : r >= 22 ? .9 : 1; }
    if (k === 'duree') return 1 + (c.an - dureeVoulue(p)) * .035;
    return 1;
  }
  function courtiser(S, i, t) {
    // Serré pour les prochaines années : il offre un contrat court, ou laisse passer un vétéran
    const p = S.P[i], tendu = serre(S, t); if (tendu && p.age >= 31 && marche(S, p) > 3500) return false;
    const an = Math.max(1, Math.min(tendu ? 2 : 6, dureeVoulue(p) + ri(-1, 1)));
    const sal = borne(arrondi(demande(S, p, an, null, t) * (.93 + R() * .18)), minimum(S.yr), maximum(S.yr, S));
    if (!peutPayer(S, t, sal) || Rel().refus(S, p, t)) return false;
    (S.jf.rivaux[i] ||= []).push({ t, sal, an });
    return true;
  }
  const noter = (S, liste, texte) => liste.unshift({ h: S.jf.h, texte });
  function ouvrirJuillet(S) {
    S.jf = { yr: S.yr, h: 12, fini: false, rivaux: {}, offres: {}, fil: [], rumeurs: [], resultats: {} };
    garnirBassin(S);
    const libres = S.P.filter(p => p.t === -1 && p.k && Eng.ovr(p) >= 66).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)).slice(0, 40);
    libres.forEach((p, n) => {
      const voulu = n < 6 ? ri(3, 5) : n < 18 ? ri(1, 4) : ri(0, 2), ordre = Object.fromEntries(clubsIA(S).map(t => [t, R() - (S.liens && Rel().autour(S, p, t).amis.length ? .6 : 0)])), clubs = clubsIA(S).sort((a, b) => ordre[a] - ordre[b]); // là où joue un ami, on appelle en premier
      for (const t of clubs) { if ((S.jf.rivaux[p.i]?.length || 0) >= voulu) break; courtiser(S, p.i, t); }
    });
    for (const i of Object.keys(S.jf.rivaux).slice(0, 4)) noter(S, S.jf.rumeurs, `${ville(S, pick(S.jf.rivaux[i]).t)} called ${vedette(S, i)}’s agent right at noon.`);
    noter(S, S.jf.fil, 'Free agency is open.');
    return S.jf;
  }
  // Un club mené par la machine embauche un agent libre hors du marché de juillet
  function engager(S, i, t, sal, an) { const p = S.P[i]; p.t = t; p.k = contrat(S, p, sal, an, null); }
  const retrouve = (S, p, t) => { const a = Rel().autour(S, p, t).amis[0]; return a ? ` He joins his friend ${a.f} ${a.l} there.` : ''; };
  function signerRival(S, i, o) {
    const p = S.P[i];
    p.t = o.t; p.k = contrat(S, p, o.sal, o.an, clause(p, o.sal));
    noter(S, S.jf.fil, `${ville(S, o.t)} signs ${vedette(S, i)}: ${o.an} yr${(o.an !== 1 ? 's' : '')?'s':''}, ${argent(p.k.sal)} per season.${retrouve(S, p, o.t)}`);
    delete S.jf.rivaux[i];
  }
  // Le joueur compare les offres des DG à la meilleure des autres clubs
  function trancher(S, i) {
    const p = S.P[i], o = S.jf.offres[i], rival = meilleur(S.jf.rivaux[i]?.filter(x => peutPayer(S, x.t, x.sal)));
    const choix = Object.entries(o).map(([t, x]) => ({ ...x, t: +t, dg: true, n: poids(p, x) * gout(S, p, { ...x, t: +t }) * 1.01 * Eng.chez(S, +t, () => 1 + (Eng.reput(S) - 50) * .002) }));
    if (rival) choix.push({ ...rival, n: poids(p, rival) * gout(S, p, rival) });
    delete S.jf.offres[i];
    let gagnant = null;
    for (const c of choix.sort((a, b) => b.n - a.n)) {
      if (!c.dg) { gagnant = c; signerRival(S, i, c); if (o[S.me]) Ri().vole(S, i, c.t); break; }
      const r = Eng.chez(S, c.t, () => offrir(S, i, c.sal, c.an, c.cl, c.bonis, { accepte: true, sb: c.sb, par: c.par, decision: true }, c.v2));
      if (!r.ok) { noter(S, S.jf.resultats[c.t] ||= [], `${vedette(S, i)}: your offer falls through. ${r.raison}`); continue; }
      gagnant = c;
      if (c.role) Eng.chez(S, c.t, () => (S.promesses ||= []).push({ i, reste: 8, tenus: 0 }));
      noter(S, S.jf.fil, `${((n,m)=>n+" "+(+n===1?m:m+"s"))(vedette(S, i),'pick')} ${ville(S, c.t)}: ${c.an} yr${(c.an !== 1 ? 's' : '')?'s':''}, ${argent(p.k.sal)} per season.${retrouve(S, p, c.t)}`);
      noter(S, S.jf.resultats[c.t] ||= [], `${vedette(S, i)} said yes.`);
      delete S.jf.rivaux[i];
      break;
    }
    for (const c of choix) if (c.dg && gagnant && c.t !== gagnant.t) noter(S, S.jf.resultats[c.t] ||= [], `${vedette(S, i)} preferred ${ville(S, gagnant.t)} (${argent(gagnant.sal)}, ${gagnant.an} yr${(gagnant.an !== 1 ? 's' : '')?'s':''}).`);
  }
  function retirer(S, i) { const o = S.jf?.offres[i]; if (!o) return; delete o[S.me]; if (!Object.keys(o).length) delete S.jf.offres[i]; }
  function avancerJuillet(S) {
    if (!enJuillet(S)) return null;
    const jf = S.jf;
    jf.h++;
    // Les offres hostiles d'abord : une vedette qui change de club change le plafond de deux équipes
    const Ca = typeof Carriere !== 'undefined' ? Carriere : require('./carriere.js'), hr = Ca.heure(S, jf.h);
    jf.hostiles = hr.rendus;
    for (const x of hr.bruits) noter(S, jf.rumeurs, x);
    for (const x of hr.rendus) noter(S, jf.resultats[x.de] ||= [], `${vedette(S, x.i)}: ${x.tombe ? `your offer sheet falls through. ${x.raison}` : x.egale ? `${ville(S, x.t)} matches your offer. He stays there.` : `${ville(S, x.t)} does not match. He is yours.`}`);
    for (const p of hr.signes.sort((a, b) => Eng.ovr(b) - Eng.ovr(a)).slice(0, 3)) noter(S, jf.fil, `${p.f} ${p.l} agrees to terms with ${ville(S, p.t)}: ${p.k.an} year${p.k.an !== 1 ? 's' : ''}, ${argent(p.k.sal)} per season.`);
    // Ton rival double une offre : le joueur se donne une heure avant de choisir
    const db = Ri().doubler(S);
    if (db) { const l = (jf.rivaux[db.i] ||= []).filter(x => x.t !== db.t); l.push({ t: db.t, sal: db.sal, an: db.an }); jf.rivaux[db.i] = l; noter(S, jf.resultats[S.me] ||= [], `${vedette(S, db.i)}: ${db.nom} just topped your offer, ${argent(db.sal)} per season. The player is taking an hour to think.`); }
    for (const i of Object.keys(jf.offres)) if (db?.i === +i) continue; else if (S.P[i].t === -1) trancher(S, +i); else delete jf.offres[i];
    for (const i of Object.keys(jf.rivaux)) {
      if (S.P[i].t !== -1) { delete jf.rivaux[i]; continue; }
      const l = jf.rivaux[i] = jf.rivaux[i].filter(x => peutPayer(S, x.t, x.sal));
      if (!l.length) { delete jf.rivaux[i]; continue; }
      if (db?.i === +i) continue;
      if (jf.h >= 18 || R() < (jf.h - 12) * .09 + .06) signerRival(S, +i, meilleur(l));
      else if (R() < .22) {
        const x = pick(l); x.sal = Math.min(maximum(S.yr, S), arrondi(x.sal * 1.05));
        noter(S, jf.rumeurs, `${ville(S, x.t)} has reportedly raised its offer for ${vedette(S, i)}.`);
      } else if (R() < .12 && l.length < 5) {
        const t = pick(clubsIA(S).filter(t => !l.some(x => x.t === t)));
        if (courtiser(S, +i, t)) noter(S, jf.rumeurs, `${ville(S, t)} joins the race for ${vedette(S, i)}.`);
      }
    }
    if (jf.h >= 18) { jf.fini = true; jf.offres = {}; jf.rivaux = {}; noter(S, jf.fil, 'The first day is over. The market stays open.'); }
    return jf;
  }

  /* ---------- Rachat ---------- */
  // Un tiers du salaire restant avant 26 ans, sinon deux tiers, étalé sur le double des années
  // Les bonis à la signature (k.sb par saison) sont protégés : payés en entier, aux années prévues
  function rachat(S, p) { const part = p.age < 26 ? 1 / 3 : 2 / 3, an = p.k.an * 2, sb = Math.round((p.k.sb || 0) * (100 - retenu(p)) / 100); return { an, montant: Math.round((somme(paie(p.k)) * (100 - retenu(p)) / 100 - sb * p.k.an) * part / an), ...(sb ? { sb } : {}) }; }
  function racheter(S, i) {
    const p = S.P[i];
    if (S.ph !== 'intersaison' || p.t !== S.me || p.k.an < 1) return { ok: false, raison: 'Buyouts happen in the offseason.' };
    if (p.inj) return { ok: false, raison: 'You can’t buy out an injured player.' };
    // Ballottage inconditionnel : une équipe peut réclamer le contrat au complet, sans frais pour toi
    for (const x of Eng.table(S).map(r => r.t).reverse()) {
      if (x === S.me || coup(p) > marche(S, p) * .8 || coup(p) > espace(S, x) || Eng.roster(S, x).length >= MAX_EFFECTIF) continue;
      p.t = x; p.recl = 2;
      return { ok: true, reclame: x };
    }
    const { sb, ...c } = rachat(S, p);
    Eng.noterDg(S, -2, 'Bought-out contracts');
    S.frais.push({ t: S.me, lib: `Buyout: ${p.f} ${p.l}`, ...c });
    if (sb) S.frais.push({ t: S.me, lib: `Signing bonus: ${p.f} ${p.l}`, montant: sb, an: p.k.an });
    p.t = -1; p.k = { ...p.k, an: 0, ret: [] };
    return { ok: true };
  }

  /* ---------- Entre-saison ---------- */
  // La part de vedettes en trop dans la ligue, mesurée au début de l'été (0 : juste ce qu'il faut)
  const VEDETTES = 3.5; let trop = 0;
  const compterVedettes = S => { trop = Math.max(0, Math.min(.4, S.P.filter(p => p.t >= 0 && Eng.ovr(p) >= 85).length / (S.teams.length * VEDETTES) - 1)); };
  function progresser(p) {
    // Avant 23 ans, rien n'est écrit : certains plafonnent tôt, d'autres éclosent
    if (p.pot && p.age <= 22) {
      // Un gros travaillant plafonne moins souvent et éclot plus souvent
      const tr = Eng.traits(p).t, bas = .06 - tr * .03, fp = (typeof Potentiel !== 'undefined' ? Potentiel : require('./potentiel.js')).force(p), r = R() / fp, d = r < bas ? -ri(4, 9) : r < bas + .05 + tr * .025 ? ri(5, 10) : 0;
      if (d) { const avant = p.pot; p.pot = Math.round(borne(p.pot + d, Eng.ovr(p), 96)); if (p.pot !== avant) p.reval = p.reval?.age === p.age ? { ...p.reval, d: p.reval.d + p.pot - avant } : { d: p.pot - avant, age: p.age }; }
    }
    /* Un jeune avec du potentiel monte par étapes et touche son sommet vers 25 ans. Plus vite, la ligue se remplit
       de supervedettes de 21 ans et rajeunit d'une saison à l'autre : mesuré sur vingt ans. */
    const marge = p.pot && Eng.ovr(p) < p.pot, trav = marge ? Eng.traits(p).t : 0;
    let d = marge && p.age <= 24 ? (R() < (p.age <= 22 ? .35 : .5) + trav * .1 ? ri(1, 2) : 0) : marge && p.age <= 27 ? (R() < .35 + trav * .1 ? 1 : 0) : p.age <= 21 ? (R() < .4 ? 1 : 0) : p.age <= 24 ? (R() < .2 ? 1 : 0) : p.age <= 29 ? ri(-1, 1) * (R() < .3 ? 1 : 0) : p.age <= 32 ? -ri(0, 1) * (R() < .6 ? 1 : 0) : p.age <= 35 ? -ri(0, 1) : -ri(0, 2);
    // Près du sommet, chaque pas de plus est rare : sinon la ligue se remplit de supervedettes
    const cote = Eng.ovr(p);
    if (d > 0 && cote >= 85) d = R() < (cote >= 92 ? .05 : cote >= 89 ? .15 : .35) ? 1 : 0;
    // La ligue garde environ trois ou quatre vedettes par club : quand il y en a trop, on y arrive moins souvent et on y reste moins longtemps
    if (trop > 0 && cote >= 81) { if (d > 0 && R() < trop * 2.5) d = 0; else if (!d && cote >= 85 && p.age >= 27 && R() < trop * 1.6) d = -1; }
    if (d > 0 && p.mi && R() < .35) d = 0;
    delete p.mi; delete p.ds; delete p.ref; delete p.baisse;
    if (d) p.a = p.a.map(x => R() < .7 ? borne(x + d, 1, 20) : x);
    // Quelques carrières bifurquent : éclosion tardive ou déclin brutal
    p.courbe ??= R() < .08 ? 'eclosion' : R() < .08 ? 'declin' : 'normale';
    const virage = p.courbe === 'eclosion' && p.age >= 25 && p.age <= 27 ? 1 : p.courbe === 'declin' && p.age >= 30 && p.age <= 32 ? -1 : 0;
    if (virage) { 
      // Une éclosion change un joueur moyen en bon joueur ; un joueur déjà au sommet n'y gagne qu'un peu
      const fort = Eng.ovr(p), pas = () => virage < 0 || fort < 78 ? ri(1, 3) : fort < 84 ? ri(0, 2) : +(R() < .4);
      p.a = p.a.map(x => borne(x + virage * pas(), 1, 20)); p.courbe = 'faite'; p.virage = virage; }
  }
  function ajouterRecrue(S, t, pos) {
    const used = Eng.pris(S.P), nums = new Set(Eng.roster(S, t).map(p => p.n));
    const p = Eng.newPlayer(S.P.length, t, pos, 9 + R() * 4, used, nums);
    p.age = ri(18, 21); p.sais = 0; S.P.push(p); p.k = entree(S, p);
    return p;
  }

  // Bassin d'agents libres moyens, regarni au début de chaque saison
  const BASSIN = 140;
  function garnirBassin(S) {
    // La taille est gardée aussi : une partie en cours reçoit le bassin agrandi sans attendre la saison suivante
    if (S.bassin === S.yr && S.bassinN === BASSIN) return false;
    S.bassin = S.yr; S.bassinN = BASSIN;
    const used = Eng.pris(S.P), moyens = S.P.filter(p => p.t === -1 && Eng.ovr(p) >= 62).length;
    const postes = ['C', 'LW', 'D', 'RW', 'D', 'C', 'G', 'LW', 'D', 'RW'];
    for (let n = 0; n < BASSIN - moyens; n++) {
      const p = Eng.newPlayer(S.P.length, -1, postes[n % postes.length], 8.3 + R() * 1.9, used, new Set());
      p.age = ri(22, 34); p.sais = p.age - 21; S.P.push(p);
      p.k = { sal: marche(S, p), an: 0, type: 'STD', cl: null, ret: [] };
    }
    return true;
  }
  // Les autres DG pigent dans le bassin : pour boucher un trou, ou pour s'améliorer
  function magasiner(S) {
    const signes = [];
    if (S.ph !== 'season' || !S.plafonne) return signes;
    garnirBassin(S);
    const voulu = { F: 12, D: 6, G: 2 };
    for (const t of S.teams) {
      if (Eng.humain(S, t.id)) continue;
      // Le plancher vaut toute la saison
      if (masse(S, t.id) < plancher(S.yr, S)) { atteindrePlancher(S, t.id); S.teams[t.id].L = Eng.autoLines(S, t.id); }
      if (R() > .08) continue;
      if (monter(S, t.id)) S.teams[t.id].L = Eng.autoLines(S, t.id);
      const club = Eng.roster(S, t.id), sains = club.filter(p => !p.inj && p.k.an > 0);
      for (const [c, n] of Object.entries(voulu)) {
        const marge = espace(S, t.id), ici = sains.filter(p => Eng.cat(p) === c), rebati = S.dgs?.[t.id]?.plan === 'reconstruction' && ici.length >= n, dispo = S.P.filter(p => p.t === -1 && Eng.cat(p) === c && !p.inj && marche(S, p) <= marge && !(rebati && p.age >= 31)).sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0];
        if (!dispo || club.length >= MAX_EFFECTIF || contrats(S, t.id) >= MAX_CONTRATS) continue;
        if (ici.length < n || Eng.ovr(dispo) > Math.min(...ici.map(Eng.ovr)) + 3) {
          const sal = marche(S, dispo); dispo.t = t.id; dispo.k = contrat(S, dispo, sal, 1, null); signes.push(dispo); break;
        }
      }
    }
    return signes;
  }

  /* Ouvre l'entre-saison : un an de plus, retraites, fins de contrat. Appeler après E.replay. */
  function ouvrir(S) {
    const bilan = { retraites: [], partis: [] }, Fin = typeof Retraite !== 'undefined' ? Retraite : require('./retraite.js');
    // Les frais d'une saison écoulée disparaissent
    S.frais = S.frais.filter(f => --f.an > 0);
    compterVedettes(S);
    // Le rôle au club-école se lit avant que tout le monde vieillisse
    const Fe = typeof Ferme !== 'undefined' ? Ferme : require('./farm.js'), role = new Map(S.teams.flatMap(t => [...Fe.roles(S, t.id)]));
    for (const p of [...S.P]) {
      if (!sousContrat(p)) continue; // les espoirs et les retraités
      delete p.ltir; delete p.ltirS; delete p.ltirA; delete p.urg; delete p.ir; delete p.vv; delete p.papier; delete p.arb; delete p.reclame;
      const joues = p.dern || 0, glisse = !!p.k.juin || p.k.type === 'ELC' && p.age <= 19 && joues + (p.dser || 0) < 10; // saison et séries ensemble
      delete p.dser; delete p.k.juin;
      p.mj = mj(p) + joues; delete p.dern;
      if (p.s11 === undefined && joues >= 11 && ageSignature(p) <= 19) p.s11 = p.sais || 0;
      // Une saison au club-école ne rapproche pas de l'autonomie complète : il faut 40 matchs avec un grand club, 30 pour un gardien, ou y finir l'année
      if (p.age < 27 && joues < (p.p === 'G' ? 30 : 40) && !(p.t >= 0 && joues >= 10)) p.xr = (p.xr || 0) + 1;
      p.age++; p.sais++;
      // Un jeune de la grande équipe : de vraies minutes le font avancer, les gradins le freinent
      const jeune = p.t >= 0 && p.age <= 23 && p.pot > Eng.ovr(p);
      if (jeune && joues < 20) p.mi = 1;
      progresser(p); (typeof Finances !== 'undefined' ? Finances : require('./finances.js')).pousser(S, p, R); p.graveAn = !!p.grave;
      if (jeune && joues >= 50 && p.dmin >= 14 && R() < .3 && Eng.ovr(p) < Math.min(p.pot, 85)) p.a = p.a.map(x => R() < .6 ? borne(x + 1, 1, 20) : x);
      delete p.dmin;
      if (p.k.type === 'AHL') { p.t = -2; delete p.lah; continue; }
      // Au club-école, plus le rôle est grand, plus un jeune progresse
      if (p.t === -4 && p.age <= 24 && p.lah?.[0] >= 15 && p.pot > Eng.ovr(p) && R() < ({ vedette: .75, regulier: .55, reserve: .3 }[role.get(p.i)] || .5) + (S.coach !== undefined && p.ferme === S.me ? .08 : 0)) p.a = p.a.map(x => R() < .6 ? borne(x + 1, 1, 20) : x);
      delete p.lah;
      p.ancien = p.k.par ? p.k.par.at(-1) : p.k.sal; // la dernière saison fixe l'offre qualificative
      delete p.rfa;
      // Contrat d'entrée d'un joueur de 18 ou 19 ans : sous 10 matchs, il glisse d'un an
      if (p.k.an > 0 && !glisse) p.k.an--;
      if (p.k.an === 0 && p.k.prol) p.k = p.k.prol;
      if (Fin.arrete(S, p, R)) {
        // Contrat de 35 ans et plus sans allègement : le salaire compte même après la retraite
        if (sansRepit(p.k) && p.k.an > 0 && p.t >= 0) S.frais.push({ t: p.t, lib: `35+ contract: ${p.f} ${p.l}`, montant: coup(p), an: p.k.an });
        if (p.t === S.me) bilan.retraites.push(p.i);
        Fin.partir(S, p, p.t); p.t = -2; delete p.lah; continue;
      }
      Fin.rester(S, p);
      if (p.t === -4 && p.k.an === 0) {
        // Au club-école, les jeunes sont gardés pour un an, les autres partent
        if (p.age < 25) p.k = { sal: minimum(S.yr), an: 1, type: 'STD', cl: null, ret: [] };
        else { if (p.ferme === S.me) bilan.partis.push(p.i); p.t = -1; }
      }
      if (p.k.an === 0) p.k.ret = [];
      else p.k.sal = Math.max(p.k.sal, minimum(S.yr));
    }
    // Les autres équipes re-signent leurs meilleurs, puis remplacent les départs
    for (const t of S.teams) {
      if (Eng.humain(S, t.id)) continue;
      for (const p of Eng.roster(S, t.id).filter(p => p.k.an === 0).sort((a, b) => Eng.ovr(b) - Eng.ovr(a))) {
        const an = Math.min(7, dureeVoulue(p)), sal = demande(S, p, an, null) * 1.03;
        // Il pense aux deux prochaines années : un vétéran cher ne passe pas avant la relève à payer
        const reste = espace(S, t.id), lourd = p.age >= 31 && an >= 2 && sal > 3500 && serre(S, t.id);
        const Ca = typeof Carriere !== 'undefined' ? Carriere : require('./carriere.js'), gene = reste - sal < 4000 || serre(S, t.id), cote = Eng.ovr(p);
        // La plupart des jeunes s'entendent avec leur club avant le 1er juillet, surtout les vedettes. Ceux d'un club serré attendent plus souvent
        const jeune = !autonome(p) && cote >= Ca.PLANCHER_RFA && (Ri().garde(S, p.i, S.yr - 1) || R() < (cote >= 85 ? .25 : cote >= 80 ? .4 : .5) * (gene ? 1.7 : 1));
        if (R() < (autonome(p) ? lourd ? .2 : .4 : .95) && sal <= reste - 1000) { if (jeune) Ca.attendre(S, p, arrondi(sal), an); else p.k = contrat(S, p, sal, an, clause(p, sal)); }
        else if (!autonome(p) && qualificative(S, p) <= reste) { if (jeune) Ca.attendre(S, p, qualificative(S, p), 1); else p.k = contrat(S, p, qualificative(S, p), 1, null); }
        else { p.t = -1; bilan.partis.push(p.i); }
      }
    }
    S.ph = 'intersaison'; S.bilan = bilan; S.offres = []; S.feuilles = []; S.rfa57 = 1;
    return S;
  }

  const BESOINS = { F: 13, D: 7, G: 2 };
  const compte = (S, t) => { const r = Eng.roster(S, t).filter(p => p.k.an > 0); return Object.fromEntries(Object.keys(BESOINS).map(c => [c, r.filter(p => Eng.cat(p) === c).length])); };
  // Ce qui empêche de commencer la saison
  function obstacles(S) {
    const l = [], n = compte(S, S.me);
    if (enJuillet(S)) l.push('July 1 isn’t over yet.');
    const attente = Eng.roster(S, S.me).filter(p => p.k.an === 0).length;
    if (S.hostiles?.length) l.push(`${S.hostiles.length} offer sheet${(S.hostiles.length !== 1 ? 's' : '')?'s':''} to settle: match or let go.`);
    if (S.feuilles?.some(f => f.de === S.me)) l.push('A team has not answered your offer sheet yet.');
    if (attente) l.push(`${attente} unsigned player${(attente !== 1 ? 's' : '')?'s':''}: sign them or let them go.`);
    for (const [c, nom] of [['F', 'forwards'], ['D', 'defensemen'], ['G', 'goalies']]) if (n[c] < BESOINS[c]) l.push(`You’re short on ${nom} (${n[c]} of ${BESOINS[c]}).`);
    const eff = places(S, S.me);
    if (eff > MAX_EFFECTIF) l.push(`You have ${((n,m)=>n+" "+(+n===1?m:m+"s"))(eff,'player')}: the active roster is limited to ${MAX_EFFECTIF}. Send down, trade or buy out.`);
    if (contrats(S, S.me) > MAX_CONTRATS) l.push(`You’re over the limit of ${MAX_CONTRATS} contracts.`);
    if (masse(S, S.me) < plancher(S.yr, S)) l.push('Your payroll is below the floor: sign or recall players.');
    if (espace(S, S.me) < 0) l.push(`You’re $${(-espace(S, S.me) / 1000).toFixed(2)}M over the cap. That’s allowed in summer, but not to start the season.`);
    return l;
  }
  // Complète un effectif avec les meilleurs agents libres abordables, sinon des joueurs au minimum
  function completer(S, t) {
    for (const [c, besoin] of Object.entries(BESOINS)) {
      while (compte(S, t)[c] < besoin) {
        // D'abord un rappel du club-école
        const rappel = S.P.filter(p => p.t === -4 && p.ferme === t && p.k.type !== 'AHL' && Eng.cat(p) === c && p.k.an > 0 && coup(p) - enfoui(S, p) <= espace(S, t)).sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0];
        if (rappel) { rappel.t = t; continue; }
        const reserve = minimum(S.yr) * 6, seuil = Math.max(minimum(S.yr), espace(S, t) - reserve), dispo = S.P.filter(p => p.t === -1 && Eng.cat(p) === c && marche(S, p) <= seuil).sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0];
        if (dispo) { dispo.t = t; dispo.k = contrat(S, dispo, marche(S, dispo), Math.min(2, dureeVoulue(dispo)), null); }
        else { const p = ajouterRecrue(S, t, c === 'F' ? pick(['C', 'LW', 'RW']) : c); p.k = { sal: minimum(S.yr), an: 1, type: 'STD', cl: null, ret: [] }; }
      }
    }
    depenser(S, t); atteindrePlancher(S, t);
  }
  /* Un club qui a de l'argent s'en sert : il améliore ses postes les plus faibles jusqu'à sa cible, propre à lui chaque année.
     En reconstruction, il garde plus d'espace. */
  const cible = (S, t) => plafond(S.yr, S) * (S.dgs?.[t]?.plan === 'reconstruction' ? .82 : .9 + ((t * 7 + S.yr * 5) % 8) / 100);
  function depenser(S, t) {
    if (Eng.humain(S, t)) return;
    for (let n = 0; n < 6 && masse(S, t) < cible(S, t); n++) {
      const club = Eng.roster(S, t).filter(p => p.k.an > 0), libre = S.P.filter(p => p.t === -1 && p.k && marche(S, p) <= espace(S, t) - 1000).map(p => ({ p, pire: club.filter(q => Eng.cat(q) === Eng.cat(p)).sort((a, b) => Eng.ovr(a) - Eng.ovr(b))[0] }))
        .filter(x => x.pire && Eng.ovr(x.p) >= Eng.ovr(x.pire) + 2 && (Eng.cat(x.p) !== 'G' || Eng.ovr(x.p) >= 74)).sort((a, b) => Eng.ovr(b.p) - Eng.ovr(a.p))[0];
      if (!libre || contrats(S, t) >= MAX_CONTRATS) return;
      if (club.length >= MAX_EFFECTIF) { if (ballottage(libre.pire)) { libre.pire.t = -1; libre.pire.k.an = 0; libre.pire.k.ret = []; } else { libre.pire.t = -4; libre.pire.ferme = t; } }
      libre.p.t = t; libre.p.k = contrat(S, libre.p, arrondi(marche(S, libre.p) * 1.05), Math.min(2, dureeVoulue(libre.p)), null);
    }
  }
  // Sous le plancher, un club doit dépenser : il embauche le meilleur agent libre, quitte à le surpayer
  function atteindrePlancher(S, t) {
    for (let n = 0; n < 8 && masse(S, t) < plancher(S.yr, S); n++) {
      const libre = S.P.filter(p => p.t === -1 && p.k).sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0];
      if (!libre) return;
      if (Eng.roster(S, t).length >= MAX_EFFECTIF) {
        // La formation est pleine : le moins bon de la même position cède sa place
        const sort = Eng.roster(S, t).filter(p => Eng.cat(p) === Eng.cat(libre)).sort((a, b) => Eng.ovr(a) - Eng.ovr(b))[0];
        if (!sort) return;
        sort.t = -4; sort.ferme = t;
      }
      const sal = borne(arrondi(Math.max(marche(S, libre), plancher(S.yr, S) - masse(S, t) + 25)), minimum(S.yr), Math.min(maximum(S.yr, S), Math.max(minimum(S.yr), espace(S, t))));
      libre.t = t; libre.k = contrat(S, libre, sal, 1, null);
    }
  }
  // Libère les joueurs les plus faibles au-delà de la limite, sans dégarnir une position
  function reduire(S, t) {
    for (const p of Eng.roster(S, t).sort((a, b) => Eng.ovr(a) - Eng.ovr(b))) {
      if (Eng.roster(S, t).length <= MAX_EFFECTIF) break;
      const c = Eng.cat(p);
      if (compte(S, t)[c] <= BESOINS[c]) continue;
      if (!ballottage(p)) { p.t = -4; p.ferme = t; } else { p.t = -1; p.k.an = 0; p.k.ret = []; }
    }
  }
  /* Les clubs de l'ordinateur gardent le plafond toute la saison : un blessé à long terme le reste
     jusqu'à son retour, et ce retour oblige à faire de la place. */
  function conformer(S) {
    for (const { id: t } of S.teams) {
      if (Eng.humain(S, t)) continue;
      for (const p of Eng.roster(S, t)) { if (p.inj >= LTIR_JOURS) { p.ltir = true; if (saisonFinie(S, p)) p.ltirS = true; } else if (!p.inj && p.ltir && !p.ltirS) { p.ltir = false; delete p.ltirA; } }
      let bouge = false;
      for (let n = 0; espace(S, t) < 0 && n < 14; n++) {
        const sains = {}; for (const p of Eng.roster(S, t)) if (!p.inj) sains[Eng.cat(p)] = (sains[Eng.cat(p)] || 0) + 1;
        const relevant = p => S.P.filter(x => x.t === -4 && x.ferme === t && !x.inj && x.k.an > 0 && x.k.type !== 'AHL' && Eng.cat(x) === Eng.cat(p) && coup(x) < coup(p)).sort((a, b) => coup(a) - coup(b) || Eng.ovr(b) - Eng.ovr(a))[0];
        // Un renvoi ne libère qu'un peu plus que le salaire minimum : si le trou est grand, un gros contrat change plutôt de club
        if (-espace(S, t) > 3 * (minimum(S.yr) + 375) && delester(S, t, relevant, sains)) { bouge = true; continue; }
        // Sinon le moins bon descend, jamais un joueur cher et utile
        const p = Eng.roster(S, t).filter(p => !p.inj && !p.ltir && Eng.ovr(p) < 82 && coup(p) - enfoui(S, p) > 0).sort((a, b) => Eng.ovr(a) - Eng.ovr(b))
          .find(p => sains[Eng.cat(p)] > EN_UNIFORME[Eng.cat(p)] || (relevant(p) && coup(relevant(p)) - enfoui(S, relevant(p)) < coup(p) - enfoui(S, p)));
        // Personne d'autre : le contrat le plus lourd pour ce qu'il donne, même un bon joueur. Le plafond passe avant tout
        const q = p || Eng.roster(S, t).filter(p => !p.inj && !p.ltir && coup(p) - enfoui(S, p) > 0 && (sains[Eng.cat(p)] > EN_UNIFORME[Eng.cat(p)] || (relevant(p) && coup(relevant(p)) - enfoui(S, relevant(p)) < coup(p) - enfoui(S, p)))).sort((a, b) => coup(b) / Math.pow(Eng.ovr(b) - 50, 2) - coup(a) / Math.pow(Eng.ovr(a) - 50, 2))[0];
        if (!q) break;
        // Sous le minimum pour jouer, un réserviste moins cher monte à sa place
        if (sains[Eng.cat(q)] <= EN_UNIFORME[Eng.cat(q)]) relevant(q).t = t;
        q.t = -4; q.ferme = t; bouge = true;
      }
      if (bouge) S.teams[t].L = Eng.autoLines(S, t);
    }
  }
  const EN_UNIFORME = { F: 12, D: 6, G: 2 };
  /* ---------- La valeur de l'effectif, chez les clubs de l'ordinateur ---------- */
  const pire = (S, t, c) => Eng.roster(S, t).filter(p => Eng.cat(p) === c && !p.inj && p.k.an > 0).sort((a, b) => Eng.ovr(a) - Eng.ovr(b))[0];
  const allege = (S, p) => coup(p) - enfoui(S, p);
  function descendre(S, t, p) { if (ballottage(p) && coup(p) <= minimum(S.yr) + 375 && Eng.ovr(p) < 72) { p.t = -1; p.k.an = 0; p.k.ret = []; } else { p.t = -4; p.ferme = t; } }
  // Le club qui gagne le plus à prendre ce joueur, avec l'argent et la place pour lui
  function preneur(S, p, prix, sauf) {
    const c = Eng.cat(p); let mieux = null;
    for (const { id: t } of S.teams) {
      if (t === sauf || Eng.humain(S, t) || (S.dgs?.[t]?.plan === 'reconstruction' && p.age >= 31) || contrats(S, t) >= MAX_CONTRATS) continue;
      const q = pire(S, t, c); if (!q) continue;
      const gain = Eng.ovr(p) - Eng.ovr(q); if (gain < 2 || (mieux && gain <= mieux.gain)) continue;
      if (espace(S, t) + allege(S, q) - 500 >= prix) mieux = { t, q, gain };
    }
    return mieux;
  }
  function accueillir(S, x, p) { if (Eng.roster(S, x.t).length >= MAX_EFFECTIF || compte(S, x.t)[Eng.cat(p)] > BESOINS[Eng.cat(p)]) descendre(S, x.t, x.q); p.t = x.t; delete p.ferme; if (S.ph === 'season') S.teams[x.t].L = Eng.autoLines(S, x.t); }
  // Un contrat trop lourd passe à un club qui a l'espace
  function delester(S, t, relevant, sains) {
    for (const p of Eng.roster(S, t).filter(p => !p.inj && !p.ltir && p.k.cl !== 'NMC' && Eng.ovr(p) < 86 && coup(p) > 2 * minimum(S.yr)).sort((a, b) => coup(b) / Math.pow(Eng.ovr(b) - 55, 2) - coup(a) / Math.pow(Eng.ovr(a) - 55, 2))) {
      const c = Eng.cat(p), r = relevant(p); if (sains[c] <= EN_UNIFORME[c] && !r) continue;
      const x = preneur(S, p, coup(p), t); if (!x) continue;
      accueillir(S, x, p); p.recl = 2; if (sains[c] <= EN_UNIFORME[c]) r.t = t; return true;
    }
    return false;
  }
  // Le meilleur du club-école prend la place du moins bon de la grande équipe
  function monter(S, t) {
    let bouge = false;
    for (const c of Object.keys(BESOINS)) for (let n = 0; n < 6; n++) {
      const q = pire(S, t, c), l = q && S.P.filter(p => p.t === -4 && p.ferme === t && !p.inj && p.k.an > 0 && p.k.type !== 'AHL' && Eng.cat(p) === c && Eng.ovr(p) >= Eng.ovr(q) + 3).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)).find(p => allege(S, p) - allege(S, q) <= espace(S, t));
      if (!l) break;
      q.t = -4; q.ferme = t; l.t = t; delete l.ferme; bouge = true;
    }
    return bouge;
  }
  /* Avant le premier match : chacun aligne ses meilleurs, les bons contrats coincés au club-école trouvent preneur,
     et les joueurs autonomes encore à la maison baissent leur prix pour une saison. */
  const RABAIS = [1, .85, .7, .6]; // le prix baisse par étapes : une vedette ne se donne pas au rabais du premier coup
  function placer(S) {
    const ia = S.teams.map(t => t.id).filter(t => !Eng.humain(S, t));
    ia.forEach(t => monter(S, t));
    for (const p of S.P.filter(p => p.t === -4 && !Eng.humain(S, p.ferme) && p.k.an > 0 && !p.inj && Eng.ovr(p) >= 75 && ballottage(p)).sort((a, b) => Eng.ovr(b) - Eng.ovr(a))) { const x = preneur(S, p, coup(p), p.ferme); if (x) { accueillir(S, x, p); p.recl = 2; } }
    for (const p of S.P.filter(p => p.t === -1 && p.k && !p.inj && Eng.ovr(p) >= 74).sort((a, b) => Eng.ovr(b) - Eng.ovr(a))) {
      for (const r of RABAIS) {
        const prix = Math.max(minimum(S.yr), arrondi(marche(S, p) * r)), x = preneur(S, p, prix);
        if (x) { accueillir(S, x, p); p.k = contrat(S, p, prix, 1, null); break; }
      }
    }
  }
  /* Commence la saison suivante. Les équipes repassent sous le plafond et complètent leur effectif. */
  const LIBRES_MAX = 220;
  function commencer(S) {
    if (S.ph !== 'intersaison' || obstacles(S).length) return false;
    (typeof Carriere !== 'undefined' ? Carriere : require('./carriere.js')).finirRfa(S);
    for (const t of S.teams) {
      if (!Eng.humain(S, t.id)) {
        completer(S, t.id);
        // Trop cher : on libère les salaires les moins rentables
        for (let n = 0; espace(S, t.id) < 0 && n < 12; n++) {
          // Ses quatre meilleurs restent : il coupe le moins bon qui règle le dépassement, sinon le plus cher
          const trop = -espace(S, t.id), l = Eng.roster(S, t.id).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)).slice(4).filter(p => p.k.sal > minimum(S.yr) * 1.5), p = l.filter(p => coup(p) >= trop + minimum(S.yr)).at(-1) || l.sort((a, b) => coup(b) - coup(a))[0];
          if (!p) break;
          p.t = -1; p.k.an = 0; p.k.ret = []; completer(S, t.id);
        }
      }
      if (!Eng.humain(S, t.id)) reduire(S, t.id);
    }
    placer(S);
    for (const t of S.teams) { if (!Eng.humain(S, t.id)) reduire(S, t.id); S.teams[t.id].L = Eng.autoLines(S, t.id); }
    // Les agents libres dont personne ne veut finissent par quitter la ligue
    S.P.filter(p => p.t === -1).sort((a, b) => Eng.ovr(b) - Eng.ovr(a) || a.age - b.age).slice(LIBRES_MAX).forEach(p => p.t = -2);
    S.ph = 'season'; S.bilan = null;
    return true;
  }

  return { impot, impots, prolongerAutres, veutSigner, momentSigner, motiver, motRefus, pourquoi, maxEntree, saisonPro, sansRepit, coussin, marge, priorite, moyen, soulage, saisonFinie, retenueBloquee, retenir, jourSaison, series, maj26, paie, pente, verifierPar, repartir, engage, serre, connu, fixerPlafond, IR_JOURS, surListe, compter, places, enJuillet, ouvrirJuillet, avancerJuillet, retirer, meilleur, volets, SAL_2V, accepte2v, pleine, plancher, limiteEffectif, contrats, MAX_CONTRATS, mj, groupe6, qualificative, LTIR_JOURS, bonisPermis, MAX_BONIS, enfoui, ballottage, plafond, minimum, maximum, entree, progresser, marche, assurer, coup, retenu, frais, masse, allegement, espace, statut, autonome, dureeMax, dureeVoulue, demande, prolongeable, enSuspens, engager, offrir, qualifier, laisser, rachat, racheter, ouvrir, obstacles, completer, commencer, MAX_EFFECTIF, garnirBassin, magasiner, conformer };
})();
if (typeof module !== 'undefined') module.exports = Contrats;
