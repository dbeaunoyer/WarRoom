/* Les finances du club : le budget du propriétaire, l'assistance, trois décisions par saison et un bilan au printemps.
   Trois modes : 0 désactivé (le plafond seulement), 1 simple (l'adjoint décide), 2 complet.
   S.fin : la saison en cours et les bilans passés. S.fveut : le mode voulu pour la prochaine saison.
   Montants en milliers de dollars. L'assistance ne change jamais le résultat d'un match. Aucun accès à la page. */
const Finances = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js'), C = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
  const Pr = () => typeof News !== 'undefined' ? News : require('./news.js'), Pe = () => typeof Personnel !== 'undefined' ? Personnel : require('./personnel.js'), De = () => typeof Dehors !== 'undefined' ? Dehors : require('./dehors.js');
  const Cr = () => typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js');
  const borne = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x)), cent = x => Math.round(x / 100) * 100, nom = p => `${p.f} ${p.l}`;
  const MODES = ['Désactivé', 'Simple', 'Complet'], NEUTRE = .87, PLANCHER = .45;
  const INVEST = {
    centre: { nom: 'Centre d’entraînement', effet: ['Chaque été, un jeune sur quatre progresse davantage.', 'Chaque été, un jeune sur deux progresse davantage.'] },
    clinique: { nom: 'Clinique', effet: ['Les blessures durent 15 % moins longtemps.', 'Les blessures durent 30 % moins longtemps.'] },
    loges: { nom: 'Loges', effet: ['Rapportent 2,5 M$ par saison dès l’an prochain.', 'Rapportent 5 M$ par saison dès l’an prochain.'] },
  };
  const MAX_INV = 2, DUREE = 4, LOGE = 2500, LIMITE = 3000, CHOIX = 10; // l'adjoint signe un commanditaire après dix matchs
  /* Deux années de suite au-delà de sa limite, et le propriétaire vend. L'acheteur a son caractère : un plus gros budget
     avec peu de patience, des comptes serrés, ou un investissement de plus. Il te rencontre : lui promettre les séries, ou demander du temps. */
  const ACHETEURS = {
    ambition: { qui: 'Un riche entrepreneur', plus: 6000, moins: 0, limite: 6000, conf: 45, mot: 'Je veux gagner, et vite. Je peux te donner plus d’argent, mais je ne serai pas patient.' },
    prudence: { qui: 'Un groupe d’investisseurs', plus: 0, moins: 4000, limite: 1000, conf: 60, mot: 'On veut des comptes en ordre. Sans promesse de ta part, le budget va baisser.' },
    releve: { qui: 'Une famille de la région', plus: 3000, moins: 2000, limite: LIMITE, conf: 55, mot: 'On bâtit pour longtemps. Tu auras un investissement de plus par saison.' },
  };
  const COMMANDITAIRES = ['Assurances Cormoran', 'Quincaillerie Tournevent', 'Transport Grandquai', 'Boulangerie Farinel', 'Télécom Hautsignal', 'Pneus Rouleroc', 'Meubles Boisjour', 'Énergie Vivolt', 'Outils Fortemain', 'Café Brûlemoulin', 'Fromagerie Valclair', 'Pizzeria Quatrefeux', 'Céréales Grainvif', 'Chocolaterie Noirvelours', 'Caisse Pierrevive', 'Autobus Largeroute', 'Autos Clairchemin', 'Motoneiges Blancpiste', 'Matelas Songedoux', 'Peintures Vifcoloris', 'Toitures Hautfaîte', 'Piscines Bellevague', 'Chaussures Bonpas', 'Lunettes Clairvoie', 'Pharmacie Bonsoin', 'Épicerie Panierplein', 'Déneigement Nordéclair', 'Imprimerie Encrevive', 'Jouets Tourniquet', 'Croustilles Craquedor'];

  /* ---------- Outils ---------- */
  // Un hasard à part, stable : le même match donne toujours la même foule, et le tirage des matchs ne bouge pas
  const jet = (S, ...n) => { let t = n.reduce((a, x) => Math.imul(a ^ (x + 0x9E37), 16777619), 2166136261 ^ (S.yr * 7919 + S.me)) >>> 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const f = S => S.teams[S.me].mf ?? Eng.TEAMS[S.me].mf, places = S => S.teams[S.me].places, cout = S => C.plafond(S.yr, S) / 104000;
  const mode = S => S.ligue ? 0 : S.fin?.mode || 0, actif = S => mode(S) > 0 && S.fin.an === S.yr;
  const ouvert = S => S.ph === 'intersaison' || (S.ph === 'season' && S.r === 0);
  const reference = S => Math.round((72 + 22 * f(S)) * cout(S));
  const mesMatchs = S => { let n = 0; for (const j of S.sched || []) for (const m of j || []) if ((m.h ?? m[0]) === S.me) n++; return n || 42; };
  const loin = (a, b) => Math.hypot(a.lat - b.lat, ((a.lon ?? a.lng) - (b.lon ?? b.lng)) * .75);
  const rivaux = S => { const t = S.teams[S.me]; return S.teams.filter(x => x.id !== t.id && x.div === t.div).sort((a, b) => loin(a, t) - loin(b, t)).slice(0, 2).map(x => x.id); };
  const boutique = S => (150 + 125 * f(S)) * cout(S);

  /* ---------- L'assistance ----------
     Une part de l'aréna, de .45 à 1. L'humeur des partisans pèse le plus, et elle avance lentement (e.hum). */
  function part(S, { adv = null, d = S.d, ser = false, prix = S.fin.prix, premier = false, neutre = false } = {}) {
    const e = S.fin, m = f(S);
    let x = NEUTRE + (m - 1) * .12; const h = (e.hum - 50) * .003;
    x += h < 0 ? h * borne(1.6 - .6 * m, .55, 1.2) : h;       // un gros marché reste presque plein dans une mauvaise année
    x -= .5 * (prix / reference(S) - 1);
    x += .04 * vedette(S);
    if (!neutre) {
      x += borne(e.suite, -5, 5) * .008;
      const jour = new Date(Date.UTC(2025 + S.yr, 9, 2 + d)).getUTCDay(); x += [.01, -.02, -.02, 0, 0, .03, .05][jour];
      if (adv != null) {
        if (rivaux(S).includes(adv)) x += .04;
        const rang = S.r >= 10 ? Eng.table(S).findIndex(z => z.t === adv) + 1 : (S.pred || []).indexOf(adv) + 1 || 16; x += rang <= 6 ? .025 : rang > 26 ? -.03 : 0;
      }
      if (premier) x += .08;
      if (S.ph === 'season' && S.r >= S.sched.length * .75) { const r = Eng.table(S).findIndex(z => z.t === S.me) + 1; if (r >= 10 && r <= 20) x += .03; }
    }
    if (ser) x += .2;
    return borne(x, PLANCHER, 1);
  }
  // Ce que la vedette perdue ou gagnée change encore : de 1 à 0 sur quatorze matchs à domicile
  const vedette = S => { const v = S.fin.star; return v ? v.k * Math.max(0, 1 - v.n / 14) : 0; };
  // La foule attendue ce soir chez moi, sans la part de hasard ; null si les finances sont désactivées
  function attendus(S, g) { return actif(S) && g.h === S.me ? Math.round(places(S) * part(S, { adv: g.a, ser: !!g.ser || S.ph === 'playoffs', premier: S.ph === 'season' && !S.fin.gens.length }) / 10) * 10 : null; }
  const moyenne = S => { const l = S.fin.gens; return l.length ? Math.round(l.reduce((n, x) => n + x[2], 0) / l.length) : Math.round(places(S) * part(S, { neutre: true }) / 10) * 10; };

  /* ---------- La saison ---------- */
  const depenses = S => ({ arena: Math.round((13000 + places(S) * .45) * cout(S)), voyages: Math.round((S.teams[S.me].conf ? 7400 : 6200) * cout(S)), personnel: Math.round(5000 * cout(S) + (S.pers ? Pe().engage(S) : 4000) + (S.dep?.depense || 3500)) });
  const facteur = S => f(S) * (.8 + (S.fans ?? 50) / 250) * cout(S);
  /* Deux offres par contrat, tirées de quatre sortes : l'argent sûr, un pari sur les séries, sur les victoires ou sur l'assistance.
     En moyenne elles se valent ; la meilleure dépend de la saison que tu prépares. La plus sûre passe en premier. */
  function offres(S, vus = []) {
    const k = facteur(S), l = ['sur', 'series', 'vic', 'foule'], libres = COMMANDITAIRES.filter(n => !vus.includes(n)), a = l.splice(Math.floor(jet(S, 501) * 4), 1)[0], b = l[Math.floor(jet(S, 502) * 3)];
    const N = { sur: { m: 6000, an: 3 }, series: { m: 4500, x: 4000, an: 1 }, vic: { m: 3000, x: 800, an: 2 }, foule: { m: 4800, x: 2500, an: 2 } };
    const i = Math.floor(jet(S, 503) * libres.length), j = (i + 1 + Math.floor(jet(S, 504) * (libres.length - 1))) % libres.length;
    const o = [[a, i], [b, j]].map(([t, n]) => ({ t, n: libres[n], m: cent(N[t].m * k), an: N[t].an, ...(N[t].x ? { x: cent(N[t].x * k) } : {}), ...(t === 'foule' ? { c: Math.round(places(S) * Math.min(.96, NEUTRE + (f(S) - 1) * .12 + .01) / 100) * 100 } : {}) }));
    return o.sort((x, y) => y.m - x.m);
  }
  const clause = o => o.t === 'series' ? `${M(o.x)} de plus si tu fais les séries.` : o.t === 'vic' ? `${M(o.x)} de plus par dix victoires.` : o.t === 'foule' ? `${M(o.x)} de plus si l’assistance moyenne atteint ${n1(o.c)}.` : 'Montant garanti.';
  // Le boni gagné ; en cours de saison, celui que ton rythme annonce
  function boni(S) {
    const e = S.fin, c = e.com; if (!c?.x) return 0;
    if (c.t === 'series') return S.ph !== 'season' && S.ph !== 'intersaison' && Eng.enSeries(S, S.me) ? c.x : 0;
    if (c.t === 'vic') return c.x * (S.sched.length || 84) * (e.nj ? (e.vic || 0) / e.nj : .5) / 10;
    return moyenne(S) >= c.c ? c.x : 0;
  }
  // Ce que le propriétaire veut payer en salaires, selon la taille du marché
  const viser = S => Math.round(C.plafond(S.yr, S) * borne(.81 + (f(S) - 1) * .35, .8, 1) / 500) * 500;
  function borner(S, b) { return Math.round(borne(b, C.plancher(S.yr, S) + 5000, C.plafond(S.yr, S)) / 500) * 500; }
  function ouvrir(S, m) {
    const v = S.fin, an = S.yr, suite = v && v.hist?.[0]?.yr === an - 1 && v.tele ? v : null, b = suite?.hist[0], masse = C.masse(S, S.me);
    const e = S.fin = { mode: m, an, hist: v?.hist || [], hum: v?.hum ?? S.fans ?? 50, suite: 0, gens: [], prix: suite ? Math.round(v.prix * C.plafond(an, S) / C.plafond(an - 1, S)) : v?.prix || reference(S), inv: Object.fromEntries(Object.keys(INVEST).map(k => [k, (v?.inv?.[k] || []).filter(x => an - x < DUREE)])), b: 0, bt: 0, s: 0, ns: 0, j: 0, jr: 0, star: null, gros: v?.gros, tous: v?.tous, eff: 0, effP: 0 };
    e.loges = e.inv.loges.length; e.vus = v?.vus || []; if (b?.extra) e.extra = 1; e.droit = !b || b.ok; e.proprio = v?.proprio; e.limite = ACHETEURS[e.proprio?.k]?.limite || LIMITE;
    // La première année, le budget couvre l'équipe reçue ; ensuite, il suit les bilans
    e.budget = suite ? borner(S, b.suivant * C.plafond(an, S) / C.plafond(an - 1, S) + (S.visionB || 0)) : borner(S, Math.max(viser(S), masse + 1500));
    delete S.visionB;
    const com = v?.com; if (com && com.an > 1) e.com = { ...com, an: com.an - 1 }; else { e.off = offres(S, e.vus); e.vus = [...e.off.map(o => o.n), ...e.vus].slice(0, 12); }
    // La télé et le partage de la ligue : posés une fois pour qu'une saison ordinaire sans séries finisse un peu dans le rouge, puis ils suivent le plafond
    if (suite) e.tele = Math.round(borne(v.tele * C.plafond(an, S) / C.plafond(an - 1, S) - borne(b.solde * .4, -5000, 6000), 6000, 130000)); // le partage de la ligue aide un club qui a perdu, et donne moins à un club riche
    else {
      const x = depenses(S), n = mesMatchs(S), plein = Math.min(.98, NEUTRE + (f(S) - 1) * .12);
      e.tele = Math.round(borne(e.budget * .35 + masse * .65 - 1000 + x.arena + x.voyages + x.personnel - n * places(S) * plein * reference(S) / 1000 - n * boutique(S) - 6000 * f(S) * cout(S), 6000, 95000));
    }
    if (m === 1) {
      // L'adjoint suit le marché, monte un peu quand l'aréna est pleine et baisse quand elle se vide
      const a = b?.moy / places(S), r = reference(S); if (b) e.prix = Math.round(borne(e.prix + (a >= .96 ? 5 : a < .75 ? -5 : 0), r * .8, r * 1.25)); if (e.off) signer(S, 0);
    }
    const h = e.hist; if (b && !b.ok && h[1]?.yr === an - 2 && !h[1].ok && !(an - e.proprio?.yr < 3)) mettreEnVente(S);
    e.prix0 = e.prix; return e;
  }
  const annoncer = (S, cle, titre, corps) => {
    Pr().publier(S, { genre: 'Finances du club', titre, corps });
    Cr().poste(S, `${cle}:${S.yr}`, { dos: 'proprio', de: 'Bureau du propriétaire', role: S.teams[S.me].city, suj: titre, corps });
  };
  function mettreEnVente(S) {
    S.fin.vente = 25 + Math.floor(jet(S, 611) * 25);
    annoncer(S, 'vente', 'Le club est à vendre', ['Le propriétaire a perdu trop d’argent deux années de suite. Il cherche un acheteur.', 'D’ici la vente, aucun investissement. Le nouveau propriétaire arrive pendant la saison, avec ses propres idées.']);
  }
  function vendre(S) {
    const e = S.fin, l = Object.keys(ACHETEURS).filter(k => k !== 'releve' || e.mode === 2), k = l[Math.floor(jet(S, 612) * l.length)], a = ACHETEURS[k];
    delete e.vente; e.proprio = { k, yr: S.yr }; e.limite = Math.max(e.limite, a.limite); S.confiance = a.conf; e.renc = S.r; if (k === 'releve') e.droit = true;
    annoncer(S, 'vendu', 'Le club est vendu', [`${a.qui} achète le club.`, `« ${a.mot} »`, 'Sa confiance en toi repart à neuf. Il veut te rencontrer.']);
  }
  /* La rencontre : deux réponses, chacune avec son prix. Au plafond, le budget ne monte plus : il accepte plus de pertes. */
  function rencontre(S) {
    const e = S.fin; if (!actif(S) || e.renc == null) return null;
    const a = ACHETEURS[e.proprio.k], gain = a.plus ? borner(S, e.budget + a.plus) - e.budget : 0, large = a.plus && gain < 1500;
    return { qui: a.qui, mot: a.mot, choix: [
      { k: 'p', nom: 'Lui promettre les séries', gain: large ? 0 : gain, large, bon: large ? `Il accepte ${M(e.limite + 4000)} de pertes cette saison.` : gain ? `Ton budget monte de ${M(gain)} tout de suite.` : 'Ton budget reste le même.', mal: 'Si tu rates les séries, sa confiance chute.' },
      { k: 't', nom: 'Lui demander du temps', bon: 'Sa confiance en toi monte.', mal: a.moins ? `Ton budget baisse de ${M(a.moins)} l’an prochain.` : 'Ton budget reste le même.' }] };
  }
  function repondre(S, k) {
    const x = rencontre(S), e = S.fin; if (!x) return null; delete e.renc;
    if (k === 'p') { e.promesse = 1; if (x.choix[0].large) e.limite += 4000; else e.budget += x.choix[0].gain; }
    else { S.confiance = borne(S.confiance + 15); e.coupe = ACHETEURS[e.proprio.k].moins; }
    return x;
  }
  // Combien de chantiers il reste à choisir cette saison : un, plus un après un gros profit, plus un avec la famille
  const parAn = S => 1 + (S.fin.extra ? 1 : 0) + (S.fin.proprio?.k === 'releve' ? 1 : 0), reste = S => S.fin.droit && !S.fin.vente ? Math.max(0, parAn(S) - (S.fin.invN || 0)) : 0;
  const seuil = S => cent(5000 * f(S) * cout(S));
  /* Appelé avant de regarder les finances et après chaque journée : ferme l'année finie et ouvre la nouvelle */
  function assurer(S) {
    // Les contrats d'abord : une partie toute neuve n'en a pas encore
    if (S.ligue || !S.P || !(S.fveut || S.fin?.mode) || S.P.some(p => p.t === S.me && !p.k)) return false;
    if (S.fin?.mode && S.fin.an !== S.yr) { if (!S.fin.bilan) fermer(S, true); S.fveut ??= S.fin.mode; }
    if (S.fveut && ouvert(S) && S.fin?.an !== S.yr) { ouvrir(S, S.fveut); delete S.fveut; return true; }
    return false;
  }
  // Désactiver se fait en tout temps ; Simple ou Complet, entre deux saisons, pour que le bilan reste juste
  function choisir(S, m) {
    m = +m; if (S.ligue || !MODES[m]) return null;
    if (!m) { delete S.fveut; if (S.fin) S.fin.mode = 0; return { ok: true, tout: true }; }
    if (S.fin?.an === S.yr && S.fin.mode === m) { delete S.fveut; return { ok: true, tout: true }; }
    if (!ouvert(S)) { S.fveut = m; return { ok: true, tout: false }; }
    delete S.fveut;
    if (S.fin?.an === S.yr) { S.fin.mode = m; if (m === 1 && S.fin.off) signer(S, 0); } else ouvrir(S, m);
    return { ok: true, tout: true };
  }

  /* ---------- Les décisions ---------- */
  function signer(S, n) { const e = S.fin, o = e.off?.[n]; if (!o) return null; e.com = o; delete e.off; return e.com; }
  const prixOuvert = S => S.ph === 'intersaison' || (S.ph === 'season' && (S.r === 0 || (!S.fin.prixAn && S.r < S.sched.length * .9)));
  function options(S) {
    const e = S.fin, base = S.ph === 'season' && S.r > 0 ? e.prix : e.prix0, reste = mesMatchs(S) - e.gens.length - (e.air || 0), p0 = part(S, { neutre: true, prix: base }), l = places(S);
    return [-10, 0, 10].map(d => { const p = base + d, x = part(S, { neutre: true, prix: p }); return { k: d < 0 ? 'b' : d ? 'h' : 'g', prix: p, gens: Math.round(l * x / 100) * 100, delta: Math.round(reste * l * (x * p - p0 * base) / 1000), choisi: p === e.prix }; });
  }
  function fixerPrix(S, k) { if (mode(S) !== 2 || !prixOuvert(S)) return null; const o = options(S).find(x => x.k === k); if (!o) return null; if (S.ph === 'season' && S.r > 0) { if (o.prix === S.fin.prix) return null; S.fin.prixAn = 1; } S.fin.prix = o.prix; return o; }
  // Un chantier sert quatre saisons, puis il est à refaire
  const investir = S => Object.entries(INVEST).map(([k, x]) => { const l = S.fin.inv[k]; return { k, nom: x.nom, effet: x.effet[Math.max(0, l.length - 1)], niv: l.length, plein: l.length >= MAX_INV, encore: l.length ? DUREE - (S.fin.an - l[0]) : 0 }; });
  function batir(S, k) { const e = S.fin; if (mode(S) !== 2 || !INVEST[k] || !reste(S) || e.inv[k].length >= MAX_INV) return false; e.inv[k].push(e.an); e.invN = (e.invN || 0) + 1; return true; }
  // Les effets des investissements, demandés par le reste du jeu
  const niveau = (S, k) => actif(S) || (mode(S) && S.fin.an === S.yr - 1) ? S.fin.inv[k].length : 0;
  const soigner = (S, t, d) => t === S.me && d >= 8 && niveau(S, 'clinique') ? Math.max(7, Math.round(d * (1 - .15 * niveau(S, 'clinique')))) : d;
  function pousser(S, p, R) {
    const n = niveau(S, 'centre'); if (!n || p.age > 24 || !(p.t === S.me || p.ferme === S.me) || !p.pot || Eng.ovr(p) >= p.pot || R() >= .25 * n) return false;
    p.a = p.a.map(x => R() < .5 ? borne(x + 1, 1, 20) : x); return true;
  }

  /* ---------- Chaque journée ---------- */
  function etoiles(S) {
    const e = S.fin, l = Eng.roster(S, S.me), gros = l.filter(p => Eng.ovr(p) >= 84).map(p => p.i), tous = l.map(p => p.i);
    if (e.gros) {
      const parti = e.gros.find(i => { const p = S.P[i]; return p && p.t !== S.me && p.t >= -1; }), arrive = gros.find(i => !e.tous.includes(i) && S.P[i].ferme !== S.me);
      if (parti != null || arrive != null) e.star = { k: parti != null ? (arrive != null ? 0 : -1) : 1, n: 0, i: parti ?? arrive };
    }
    e.gros = gros; e.tous = tous;
  }
  function jour(S, matchs, ph, d0 = S.d) {
    assurer(S); if (!actif(S)) return;
    const e = S.fin, N = S.sched.length;
    if (ph === 'season' && S.r > e.jr) { e.j += C.masse(S, S.me) / N * (S.r - e.jr); e.jr = S.r; }
    if (ph === 'season') etoiles(S);
    const b = (matchs || []).find(z => z.h === S.me || z.a === S.me);
    if (b && (ph === 'season' || ph === 'playoffs')) {
      const chez = b.h === S.me, gagne = b.s[chez ? 0 : 1] > b.s[chez ? 1 : 0];
      if (chez) {
        const air = ph === 'season' ? De().du(S, S.r - 1, S.me) : null, l = places(S);
        const x = air ? 1 : borne(part(S, { adv: b.a, d: d0, ser: ph === 'playoffs', premier: ph === 'season' && !e.gens.length }) + (jet(S, ph === 'season' ? S.r : 900 + e.ns, b.a) - .5) * .04, PLANCHER, 1);
        const gens = air ? air.places : x > .993 ? l : Math.round(l * x); b.ass = gens;
        const art = boutique(S) * (.55 + e.hum / 111), star = vedette(S) * .3;
        if (ph === 'playoffs') { e.s += gens * e.prix * .75 / 1000 + art; e.ns++; } // billets plus chers, mais la ligue garde une bonne part de la recette
        else {
          // Dans un stade, la ligue garde la moitié de la recette
          e.b += gens * e.prix * (air ? .5 : 1) / 1000; e.bt += art * (1 + star); e.eff += art * star;
          if (e.prix !== e.prix0) e.effP += gens * e.prix / 1000 - Math.min(l, l * borne(x + .5 * (e.prix - e.prix0) / reference(S), PLANCHER, 1)) * e.prix0 / 1000;
          if (air) e.air = (e.air || 0) + 1; else e.gens.push([S.r - 1, b.a, gens]);
          if (e.star) e.star.n++;
          // Un prix trop haut use la patience des partisans, un petit prix la refait
          S.fans = borne((S.fans ?? 55) - (e.prix / reference(S) - 1) * 3);
          articles(S);
        }
        e.hum += ((S.fans ?? 50) - e.hum) * .12;
      }
      if (ph === 'season') { e.nj = (e.nj || 0) + 1; if (gagne) e.vic = (e.vic || 0) + 1; }
      e.suite = gagne ? Math.max(1, e.suite + 1) : Math.min(-1, e.suite - 1);
    }
    if (ph === 'season' && S.ph === 'season') {
      if (e.off && S.r >= CHOIX) { const c = signer(S, 0); Pr().publier(S, { genre: 'Finances du club', titre: `${c.n} s’associe au club`, corps: ['Personne n’avait tranché, alors ton adjoint a signé l’offre la plus sûre.'] }); }
      surveiller(S); if (e.vente && S.r >= e.vente) vendre(S); else if (e.renc != null && S.r >= e.renc + CHOIX) repondre(S, 't');
    }
    if (S.ph === 'done' && !e.bilan) fermer(S);
  }
  // Une masse plus haute que le budget est permise, mais le propriétaire perd patience
  const depasse = S => actif(S) ? Math.max(0, C.masse(S, S.me) - S.fin.budget) : 0;
  function surveiller(S) {
    const e = S.fin, x = depasse(S); if (x <= 500 || S.r % 10 || e.vuR === S.r) return; e.vuR = S.r;
    S.confiance = borne((S.confiance ?? 60) - Math.min(4, 1 + x / 3000));
    if (!e.averti) { e.averti = 1; Pr().publier(S, { genre: 'Propriétaire', titre: 'Le propriétaire surveille la masse salariale', corps: [`La masse du club dépasse de ${M(x)} le budget de ${M(e.budget)}.`, 'Le propriétaire le tolère, mais sa confiance va baisser tant que ça dure.'] }); }
  }
  const M = x => `${(Math.round(x / 100) / 10).toFixed(1).replace('.', ',')} M$`;
  function articles(S) {
    const e = S.fin, l = e.gens, p = places(S), d = l.slice(-6).map(x => x[2] / p), pub = (k, titre, corps) => { if (e[k]) return; e[k] = 1; Pr().publier(S, { genre: 'Finances du club', titre, corps }); };
    if (d.length < 6) return;
    if (d.every(x => x >= .985)) pub('aP', 'Six salles combles de suite', [`Le ${S.teams[S.me].arena} affiche complet depuis six matchs.`, 'Le propriétaire a été vu souriant près des guichets.']);
    else if (d.reduce((a, x) => a + x, 0) / 6 < .72) pub('aV', 'Des rangées vides se remarquent', [`Moyenne des six derniers matchs à domicile : ${n1(Math.round(l.slice(-6).reduce((a, x) => a + x[2], 0) / 6))} partisans, pour ${n1(p)} places.`, 'Quelques victoires ramèneraient du monde. Un billet moins cher aussi.']);
  }
  const n1 = x => x.toLocaleString('fr-CA');

  /* ---------- Les prévisions et le bilan ---------- */
  function prevoir(S) {
    const e = S.fin, N = S.sched.length || 84, fini = S.ph === 'done' || !!e.bilan, enSaison = S.ph === 'season', reste = enSaison || S.ph === 'intersaison' ? Math.max(0, mesMatchs(S) - e.gens.length - (e.air || 0)) : 0;
    const x = part(S, { neutre: true }), d = depenses(S), masse = C.masse(S, S.me);
    const rev = { billets: e.b + reste * places(S) * x * e.prix / 1000 + e.loges * LOGE, com: e.tele + (e.com?.m || e.off?.[0].m || 0) + boni(S), boutique: e.bt + reste * boutique(S) * (.55 + e.hum / 111), series: e.s };
    const dep = { joueurs: e.j + (fini || !(enSaison || S.ph === 'intersaison') ? 0 : masse * (N - e.jr) / N), arena: d.arena, personnel: d.personnel, voyages: d.voyages };
    const tot = o => { for (const k in o) o[k] = Math.round(o[k]); return Object.values(o).reduce((a, b) => a + b, 0); };
    const r = tot(rev), t = tot(dep); return { rev, dep, fixes: dep.arena + dep.personnel + dep.voyages, revenus: r, depenses: t, solde: r - t, masse, budget: e.budget, reste: e.budget - masse };
  }
  function fermer(S, tard) {
    const e = S.fin; if (e.bilan || (!e.gens.length && !e.j)) { e.bilan ||= 1; return null; }
    if (e.renc != null) repondre(S, 't');
    const x = prevoir(S), ok = x.solde >= -e.limite, serie = tard ? e.ns > 0 : Eng.enSeries(S, S.me);
    let suivant = e.budget;
    if (!ok) suivant -= Math.min(6000, 1500 + (-x.solde - e.limite) / 2); else if (x.solde > 0) suivant += Math.min(4000, x.solde * .4);
    if (serie) suivant += 3000;
    suivant = borner(S, suivant + (viser(S) - e.budget) * .15 - (e.coupe || 0));
    let conf = ok ? (x.solde >= 5000 ? 6 : x.solde >= 0 ? 4 : 1) : -Math.round(borne(5 + (-x.solde - e.limite) / 1500, 5, 12));
    if (e.promesse) conf += serie ? 8 : -15;
    // Seulement ce qui a changé quelque chose
    const compte = e.ns ? [[e.ns === 1 ? 'Séries, un match à domicile' : `Séries, ${e.ns} matchs à domicile`, Math.round(e.s)]] : [];
    if (Math.abs(e.eff) >= 100) compte.push([e.eff < 0 ? 'Boutique, vedette partie' : 'Boutique, nouvelle vedette', Math.round(e.eff)]);
    if (Math.abs(e.effP) >= 100) compte.push([e.prix > e.prix0 ? 'Billets plus chers' : 'Billets moins chers', Math.round(e.effP)]);
    if (boni(S) >= 100) compte.push(['Boni du commanditaire', Math.round(boni(S))]);
    if (Math.abs(e.budget - e.j) >= 500) compte.push([e.budget > e.j ? 'Masse sous le budget' : 'Masse au-dessus du budget', Math.round(e.budget - e.j)]);
    const b = { yr: e.an, revenus: x.revenus, depenses: x.depenses, solde: x.solde, limite: e.limite, ok, budget: e.budget, suivant, conf, moy: moyenne(S), compte, ...(x.solde >= seuil(S) ? { extra: 1 } : {}), ...(e.promesse ? { promis: serie ? 1 : -1 } : {}) };
    e.bilan = 1; e.hist = [b, ...e.hist].slice(0, 12); S.confiance = borne((S.confiance ?? 60) + conf);
    const [mot, titre] = verdict(b);
    Pr().publier(S, { genre: 'Finances du club', titre, corps: [`Revenus : ${M(b.revenus)}. Dépenses : ${M(b.depenses)}. ${b.solde >= 0 ? `Profit de ${M(b.solde)}.` : `Perte de ${M(-b.solde)}.`}`, `« ${mot} »`, ...(b.promis ? [promis(b)] : []), `Le budget des joueurs sera d’environ ${M(suivant)} l’an prochain.`] });
    return b;
  }
  const promis = b => b.promis > 0 ? 'Tu avais promis les séries, et tu as tenu parole.' : 'Tu avais promis les séries. Le propriétaire s’en souvient.';
  const verdict = b => b.solde >= 5000 ? ['Belle année. Tu vas avoir plus d’argent pour travailler.', 'Le club finit l’année avec un beau profit'] : b.solde >= 0 ? ['On finit du bon côté. C’est tout ce que je demandais.', 'Le club termine l’année sans perdre d’argent']
    : b.ok ? ['C’est serré, mais tu as respecté ma limite.', 'Une petite perte pour le club'] : ['Tu as dépassé ma limite. Je coupe dans ton budget.', 'Le club perd trop d’argent'];
  // Ce que le propriétaire dit de la saison en cours
  const attente = S => { const e = S.fin, h = e.hist[0]; return e.vente ? 'Je vends le club. L’acheteur décidera de la suite.' : h && !h.ok && h.yr === e.an - 1 && !(e.an + 1 - e.proprio?.yr < 3) ? `Une autre perte de plus de ${M(e.limite)} et je vends le club.` : `Ne perds pas plus de ${M(e.limite)} cette saison, sinon je coupe ton budget l’an prochain.`; };
  // Le dernier bilan reste affiché jusqu'au premier match de la saison suivante
  const dernier = S => mode(S) && S.fin.hist[0] && (S.ph !== 'season' || S.r === 0) && S.ph !== 'playoffs' ? S.fin.hist[0] : null;
  const adjoint = S => { const x = prevoir(S); return x.reste < 0 ? 'La masse dépasse le budget. Le propriétaire va m’en parler.' : x.solde < -S.fin.limite ? 'On s’enligne vers une trop grosse perte. Il faudrait alléger la masse ou gagner plus.' : x.solde < 0 ? 'On s’enligne vers une petite perte. Garde un œil sur la masse.' : 'On s’enligne vers un profit. Tu as un peu de marge.'; };
  return { MODES, INVEST, MAX_INV, ACHETEURS, COMMANDITAIRES, DUREE, parAn, reste, seuil, clause, rencontre, repondre, promis, attente, mode, actif, ouvert, reference, assurer, choisir, part, attendus, moyenne, signer, options, prixOuvert, fixerPrix, investir, batir, niveau, soigner, pousser, jour, depasse, prevoir, fermer, dernier, verdict, adjoint, rivaux };
})();
if (typeof module !== 'undefined') module.exports = Finances;
