/* Repêchage, choix et espoirs. Aucun accès à la page.
   Un espoir a t = -3 et `droits` = l'équipe qui détient ses droits. */
const Repechage = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const C = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
  const R = Math.random, ri = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = a => a[Math.floor(R() * a.length)];
  const RONDES = 7, ANNEES = 3, FIN_DROITS = 23;
  // Valeur d'échange d'un choix, dans la même unité que la valeur d'un joueur
  const VALEURS = [7, 2.6, 1.5, 1, .7, .5, .4];
  const POSITIONS = ['C', 'C', 'AG', 'AG', 'AD', 'AD', 'D', 'D', 'D', 'D', 'G'];

  /* Chaque équipe détient ses choix des trois prochains repêchages. */
  function assurer(S) {
    S.choix ||= []; S.nChoix ||= 0;
    for (let an = S.ph === 'intersaison' ? S.yr : S.anRep > S.yr - 1 ? S.anRep + 1 : S.yr, n = 0; n < ANNEES; n++, an++) {
      if (S.choix.some(c => c.an === an) || (S.anRep ?? 0) >= an) continue;
      for (const t of S.teams) for (let ronde = 1; ronde <= RONDES; ronde++) S.choix.push({ id: ++S.nChoix, an, ronde, orig: t.id, t: t.id });
    }
    return S;
  }
  const choixDe = (S, t) => assurer(S).choix.filter(c => c.t === t).sort((a, b) => a.an - b.an || a.ronde - b.ronde || a.orig - b.orig);
  const parId = (S, id) => S.choix.find(c => c.id === id);
  const nomChoix = (S, c) => `Choix de ${c.ronde === 1 ? '1re' : c.ronde + 'e'} ronde ${2026 + c.an}${c.orig !== c.t ? ` (${S.teams[c.orig].ab})` : ''}`;
  // Un choix d'une équipe faible vaut plus ; un choix lointain, moins
  function valeur(S, c) {
    const rang = Eng.table(S).findIndex(x => x.t === c.orig), force = S.r >= 10 ? (rang / (S.teams.length - 1) - .5) * .4 : 0;
    return VALEURS[c.ronde - 1] * (1 + force) * Math.pow(.85, Math.max(0, c.an - S.yr));
  }

  function espoir(S, talent) {
    const used = new Set(S.P.map(p => p.l + p.f[0]));
    const p = Eng.newPlayer(S.P.length, -3, pick(POSITIONS), talent, used, new Set());
    p.age = 18; p.sais = 0; p.k = { sal: 0, an: 0, type: 'ELC', cl: null, ret: [] };
    // Le potentiel est la cote qu'il peut atteindre
    p.pot = Math.min(97, Math.max(Eng.ovr(p), Math.round(Eng.ovr(p) - 2 + R() * R() * 24 + (talent - 8) * 1.5)));
    S.P.push(p);
    return p;
  }
  // Ce que les dépisteurs en pensent : une lettre, pas le chiffre exact
  const cote = p => p.pot >= 86 ? 'A' : p.pot >= 80 ? 'B' : p.pot >= 74 ? 'C' : p.pot >= 68 ? 'D' : 'E';

  /* Loterie : les équipes hors des séries, la dernière ayant les meilleures chances, pour les deux premiers rangs. */
  function ordre(S) {
    const rang = Eng.table(S).map(x => x.t), series = new Set(S.po ? S.po[0].flatMap(s => [s.a, s.b]) : rang.slice(0, 4));
    const dehors = rang.filter(t => !series.has(t)).reverse(), chances = [45, 27, 18, 10];
    const restants = dehors.map((t, i) => [t, chances[i] ?? 5]), tires = [];
    while (tires.length < 2 && restants.length) {
      let x = R() * restants.reduce((s, r) => s + r[1], 0), i = 0;
      while ((x -= restants[i][1]) > 0) i++;
      tires.push(restants.splice(i, 1)[0][0]);
    }
    // En séries : les éliminés au premier tour, puis le finaliste, puis le champion
    const perdants = (S.po?.[0] || []).map(s => s.w[0] === 4 ? s.b : s.a).sort((a, b) => rang.indexOf(b) - rang.indexOf(a));
    const finale = S.po?.[1]?.[0], fin = finale ? [finale.a === S.champ ? finale.b : finale.a, S.champ] : [];
    const premiere = [...tires, ...restants.map(r => r[0]), ...perdants, ...fin];
    return { premiere, autres: [...rang].reverse(), dehors };
  }

  /* Ouvre le repêchage à la fin des séries. */
  function ouvrir(S) {
    assurer(S);
    if (S.ph !== 'done') return false;
    const o = ordre(S), tours = [];
    for (let ronde = 1; ronde <= RONDES; ronde++) {
      (ronde === 1 ? o.premiere : o.autres).forEach(orig => tours.push({ ronde, orig, t: S.choix.find(c => c.an === S.yr && c.ronde === ronde && c.orig === orig).t }));
    }
    const classe = [];
    for (let i = 0; i < tours.length + 12; i++) classe.push(espoir(S, i < 3 ? 10 + R() * 2 : i < 10 ? 8.5 + R() * 2 : 5 + R() * 3.5).i);
    S.rep = { an: S.yr, tours, n: 0, classe, faits: [], loterie: o.premiere.slice(0, 2), monte: o.premiere[0] !== o.dehors[0] };
    S.ph = 'repechage';
    avancer(S);
    return true;
  }
  const disponibles = S => S.rep.classe.map(i => S.P[i]).filter(p => p.droits === undefined).sort((a, b) => (b.pot + Eng.ovr(b) * .5) - (a.pot + Eng.ovr(a) * .5));
  const termine = S => S.rep.n >= S.rep.tours.length;
  const auTour = S => !termine(S) && S.rep.tours[S.rep.n].t === S.me;
  function selection(S, p) {
    const t = S.rep.tours[S.rep.n];
    p.droits = t.t;
    S.rep.faits.push({ n: ++S.rep.n, ronde: t.ronde, t: t.t, i: p.i });
  }
  // Les autres équipes choisissent parmi les trois meilleurs, sans toujours prendre le premier
  const choisirAuto = S => { const d = disponibles(S); selection(S, d[Math.min(d.length - 1, R() < .65 ? 0 : ri(1, 2))]); };
  function avancer(S) { while (!termine(S) && !auTour(S)) choisirAuto(S); }
  function repecher(S, i) {
    const p = S.P[i];
    if (S.ph !== 'repechage' || !auTour(S) || !S.rep.classe.includes(i) || p.droits !== undefined) return false;
    selection(S, p); avancer(S);
    return true;
  }
  function finir(S) { while (!termine(S)) choisirAuto(S); }
  /* Ferme le repêchage : les choix utilisés disparaissent, les non repêchés aussi. */
  function fermer(S) {
    if (S.ph !== 'repechage' || !termine(S)) return false;
    S.anRep = S.rep.an;
    S.choix = S.choix.filter(c => c.an > S.rep.an);
    for (const i of S.rep.classe) if (S.P[i].droits === undefined) S.P[i].t = -2;
    S.rep = null; S.ph = 'done';
    return true;
  }

  /* ---------- Espoirs ---------- */
  const espoirs = (S, t) => S.P.filter(p => p.t === -3 && p.droits === t).sort((a, b) => b.pot - a.pot || Eng.ovr(b) - Eng.ovr(a));
  function signer(S, i, t = S.me) {
    const p = S.P[i], non = raison => ({ ok: false, raison });
    if (p.t !== -3 || p.droits !== t) return non('Tu ne détiens pas les droits de ce joueur.');
    if (Eng.roster(S, t).length >= C.MAX_EFFECTIF) return non(`Ton équipe a déjà ${C.MAX_EFFECTIF} joueurs.`);
    const k = C.entree(S, p);
    if (k.sal > C.espace(S, t)) return non('Pas assez d’espace sous le plafond.');
    p.t = t; p.k = k; delete p.droits;
    const pris = new Set(Eng.roster(S, t).filter(x => x !== p).map(x => x.n));
    while (p.p !== 'G' && pris.has(p.n)) p.n = ri(2, 98);
    return { ok: true };
  }
  /* À l'entre-saison : les espoirs grandissent, les droits trop vieux tombent, les autres équipes signent les leurs. */
  function entreSaison(S) {
    for (const p of S.P) {
      if (p.t !== -3) continue;
      if (p.rep === undefined) { p.rep = S.anRep; continue; } // repêché cet été
      p.age++; C.progresser(p);
      if (p.age >= FIN_DROITS) { p.t = Eng.ovr(p) >= 68 ? -1 : -2; delete p.droits; }
    }
    for (const t of S.teams) if (t.id !== S.me) for (const p of espoirs(S, t.id)) if (Eng.ovr(p) >= 68 || (p.age >= 20 && Eng.ovr(p) >= 62)) signer(S, p.i, t.id);
  }
  return { RONDES, assurer, choixDe, parId, nomChoix, valeur, cote, ordre, ouvrir, disponibles, termine, auTour, repecher, choisirAuto, finir, fermer, espoirs, signer, entreSaison };
})();
if (typeof module !== 'undefined') module.exports = Repechage;
