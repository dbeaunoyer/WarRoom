/* Fabriqué par outils/anglais.js à partir de src/depistage.js : ne pas modifier ici. */
/* Le dépistage : des villes à couvrir, jusqu'à dix dépisteurs, des voyages qui prennent du temps
   et un budget par saison. Aucun accès à la page. Les noms sont inventés. */
const Depistage = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const R = Math.random, ri = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = a => a[Math.floor(R() * a.length)];
  const MAX = 14, EQUIPE = 10, BUDGET = 5000; // milliers de dollars par saison

  // continent, pays, région des filtres, noms de la nationalité, poids, puis les villes : nom, latitude, longitude
  const PAYS_DEP = [
    ['North America', 'Quebec', 0, ['qc'], 14, [['Chicoutimi', 48.4, -71.1], ['Rimouski', 48.4, -68.5], ['Gatineau', 45.5, -75.7]]],
    ['North America', 'English Canada', 1, ['ca'], 30, [['London', 43, -81.2], ['Saskatoon', 52.1, -106.7], ['Kelowna', 49.9, -119.5]]],
    ['North America', 'United States', 2, ['us'], 27, [['Boston', 42.4, -71.1], ['Ann Arbor', 42.3, -83.7], ['Dubuque', 42.5, -90.7]]],
    ['Europe', 'Sweden', 3, ['se'], 10, [['Stockholm', 59.3, 18.1], ['Örnsköldsvik', 63.3, 18.7]]],
    ['Europe', 'Finland', 3, ['fi'], 7, [['Helsinki', 60.2, 24.9], ['Tampere', 61.5, 23.8]]],
    ['Europe', 'Czechia', 3, ['cz'], 5, [['Prague', 50.1, 14.4], ['Plzeň', 49.7, 13.4]]],
    ['Europe', 'Slovakia', 3, ['sk'], 2, [['Bratislava', 48.1, 17.1]]],
    ['Europe', 'Switzerland', 3, ['ch'], 2, [['Zurich', 47.4, 8.5]]],
    ['Europe', 'Germany', 3, ['de'], 2, [['Mannheim', 49.5, 8.5]]],
    ['Asia', 'Russia', 3, ['ru'], 6, [['Moscow', 55.8, 37.6], ['Yaroslavl', 57.6, 39.9]]],
  ];
  const LIEUX = PAYS_DEP.flatMap(([continent, pays, region, noms, poids, villes]) => villes.map(([ville, lat, lon]) => ({ ville, pays, continent, region, noms, lat, lon, poids: poids / villes.length })));
  const tirerLieu = () => { let x = R() * LIEUX.reduce((s, l) => s + l.poids, 0); for (let i = 0; i < LIEUX.length; i++) if ((x -= LIEUX[i].poids) <= 0) return i; return 0; };

  const NOMS = ['Rosaire Tanguay', 'Doug Whitfield', 'Pekka Lahtinen', 'Marcel Ouimet', 'Ken Sorensen', 'Anders Lindqvist', 'Josef Havel', 'Nancy Rioux', 'Walt Brisco', 'Jari Niskanen', 'Gaston Plourde', 'Irina Sorokina', 'Phil Mackey', 'Urs Keller', 'Denise Carrier', 'Tobias Ahlgren', 'Ray Kuchar', 'Miroslav Zeman'];
  // Salaire selon l'oeil ; le pays qu'il connaît le mieux
  function creer(nom, i, oeil, fort) { return { id: i, nom, oeil, fort, salaire: Math.round((90 + (oeil - .8) * 480) / 5) * 5, ville: null, arrive: 0, tour: false }; }
  const distance = (a, b) => { const rad = x => x * Math.PI / 180, x = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
  const trajet = (S, s, i) => {
    const de = s.ville === null ? S.teams[S.me] : LIEUX[s.ville], km = Math.round(distance(de, LIEUX[i]) / 10) * 10;
    return { km, jours: km < 800 ? 1 : km < 3000 ? 3 : km < 7000 ? 5 : 7, cout: Math.round((4 + km * .009) * (S.pers ? 1 - .03 * (carnet(S, s)[1] - 12) : 1)) };
  };

  /* Deux habiletés comme le reste du personnel : l'œil et le carnet d'adresses (des voyages moins chers), et un contrat. */
  const Pers = () => typeof Personnel !== 'undefined' ? Personnel : require('./personnel.js');
  const carnet = (S, s) => Pers().depisteur(S, s).a;
  const PRENOMS = ['Rosaire', 'Doug', 'Pekka', 'Marcel', 'Ken', 'Anders', 'Nancy', 'Walt', 'Jari', 'Gaston', 'Irina', 'Phil', 'Urs', 'Denise', 'Tobias', 'Ray', 'Lorraine', 'Bertrand', 'Kjell', 'Monique'], FAMILLES = ['Pronovost', 'Ellsworth', 'Mäkelä', 'Gervais', 'Sorensen', 'Lindgren', 'Hradec', 'Thibodeau', 'Brisbois', 'Virtala', 'Plourde', 'Sorokin', 'McCready', 'Keller', 'Career', 'Åström', 'Kuchar', 'Zeman', 'Loiselle', 'Trudgeon'];
  function garnir(S) { const pris = new Set([...S.scouts, ...S.libresDep].map(s => s.nom)); for (let g = 0; S.libresDep.length < 10 && g < 200; g++) { const nom = `${pick(PRENOMS)} ${pick(FAMILLES)}`; if (pris.has(nom)) continue; pris.add(nom); const id = 1 + Math.max(...S.scouts.map(s => s.id), ...S.libresDep.map(s => s.id), ...(S.dep.dette || []).map(x => x.id)); S.libresDep.push(creer(nom, id, Math.round((.75 + R() * .55) * 20) / 20, pick(PAYS_DEP)[1])); } }
  const dette = S => (S.dep.dette || []).reduce((s, x) => s + x.sal, 0);
  const veut = s => Math.round(Math.max(s.salaire, (90 + (s.oeil - .8) * 480)) * 1.06 / 5) * 5;
  // Une saison de moins à chacun. Confié à l'adjoint : il renouvelle lui-même. Sinon, un contrat fini, c'est un départ.
  function contrats(S) {
    for (const s of [...S.scouts, ...S.libresDep]) { Pers().depisteur(S, s); s.age++; }
    for (const s of [...S.scouts]) if (s.age >= 66 && s.ancien === undefined && S.scouts.length > 4 && R() < .4) { S.scouts.splice(S.scouts.indexOf(s), 1); (typeof Retraite !== 'undefined' ? Retraite : require('./retraite.js')).partant(S, S.yr, s.nom, s.age, 'scout'); }
    const partis = []; for (const s of [...S.scouts]) { Pers().depisteur(S, s); if (--s.an > 0) continue; if (S.dep.auto || S.scouts.length <= 4) { s.salaire = veut(s); s.an = 2; } else { S.scouts.splice(S.scouts.indexOf(s), 1); S.libresDep.push({ ...s, ville: null, tour: false, an: 2, dit: true }); partis.push(s.nom); } }
    S.dep.dette = (S.dep.dette || []).map(x => ({ ...x, an: x.an - 1 })).filter(x => x.an > 0);
    if (S.libresDep.length > 14) S.libresDep.splice(0, S.libresDep.length - 14);
    if (partis.length) Courr().poste(S, `depfin:${S.yr}`, { dos: 'direction', de: 'Your assistant', role: 'Front office', suj: 'Some scouts have left', corps: [`End of contract for ${partis.join(', ')}.`, 'They’re still available: Team, Staff, Free agents, Scouts.'] });
  }
  const Courr = () => typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js');
  function prolonger(S, id, an = 2) { const s = assurer(S).scouts.find(x => x.id === id); if (!s) return non('He no longer works for you.'); if (s.an > 2) return non('The contract still has a long way to run.'); const v = veut(s), plus = v - s.salaire; if (plus > reste(S)) return non(`You’re $${plus - reste(S)}K short in your scouting budget.`); S.dep.depense += plus; s.salaire = v; s.an += an; return { ok: true, nom: s.nom }; }
  // Une fois par mois : un ancien se place ailleurs, le bassin se regarnit
  function mois(S) {
    garnir(S); const l = S.libresDep.filter(s => s.dit); if (!l.length || R() > .4) return;
    const s = pick(l), t = pick(S.teams.filter(t => t.id !== S.me)), d = (S.dep.dette || []).find(x => x.id === s.id); S.libresDep.splice(S.libresDep.indexOf(s), 1); S.dep.dette = (S.dep.dette || []).filter(x => x !== d);
    Courr().poste(S, `depeng:${S.yr}:${s.id}`, { dos: 'direction', de: 'Your assistant', role: 'Front office', suj: `${s.nom} is off to ${t.city}`, corps: [`${s.nom}, your former scout, now works for ${t.city}.`, d ? `You won’t have to pay the $${d.sal}K next year.` : 'One less name on the list.'] }); garnir(S);
  }

  // La cellule de départ : dix dépisteurs répartis, chacun avec son pays fort et sa première ville
  const CELLULE = [['Quebec', 0, 1.05], ['English Canada', 3, 1], ['Finland', 11, .95], ['English Canada', 4, .95], ['United States', 6, 1], ['Sweden', 9, 1], ['Czechia', 13, .95], ['Russia', 18, .9], ['United States', 7, .9], ['Switzerland', 16, .9]];
  function assurer(S) {
    if (!S.dep) {
      const anciens = S.scouts || [];
      S.dep = { budget: BUDGET, depense: 0, yr: S.yr, dix: true };
      S.scouts = CELLULE.map(([fort, ville, oeil], i) => ({ ...creer(anciens[i]?.nom || NOMS[i], i, oeil, fort), ville, ...(anciens[i]?.ancien !== undefined ? { ancien: anciens[i].ancien } : {}) }));
      S.libresDep = NOMS.slice(EQUIPE).map((nom, k) => creer(nom, k + EQUIPE, Math.round((.8 + R() * .5) * 20) / 20, pick(PAYS_DEP)[1]));
      S.dep.depense = S.scouts.reduce((n, s) => n + s.salaire, 0);
    }
    // Une partie d'avant : la cellule passe à dix et le budget suit, une seule fois
    if (!S.dep.dix) {
      S.dep.dix = true; S.dep.budget = BUDGET;
      while (S.scouts.length < EQUIPE && S.libresDep.length) {
        const [s] = S.libresDep.splice(0, 1), pris = new Set(S.scouts.map(x => x.ville)), c = CELLULE.find(c => !pris.has(c[1]));
        S.scouts.push({ ...s, fort: c ? c[0] : s.fort, ville: c ? c[1] : 0, arrive: S.d, tour: false }); S.dep.depense += s.salaire;
      }
    }
    // Une nouvelle saison : le budget repart, les salaires d'abord
    if (S.dep.yr !== S.yr) { if (S.pers) contrats(S); S.dep = { budget: BUDGET, depense: S.scouts.reduce((n, s) => n + s.salaire, 0) + dette(S), yr: S.yr, dix: true, auto: S.dep.auto, dette: S.dep.dette }; garnir(S); S.scouts.forEach(s => s.arrive = 0); }
    return S;
  }
  const reste = S => assurer(S).dep.budget - S.dep.depense;
  const non = raison => ({ ok: false, raison });

  function envoyer(S, id, i) {
    const s = assurer(S).scouts.find(x => x.id === id);
    if (!s || !LIEUX[i] || s.ville === i) return non('He’s already there.');
    const t = trajet(S, s, i);
    if (t.cout > reste(S)) return non('The scouting budget doesn’t allow this trip.');
    S.dep.depense += t.cout; s.ville = i; s.arrive = S.d + t.jours; s.depuis = 0;
    return { ok: true, ...t };
  }
  function embaucher(S, id) {
    assurer(S);
    const k = S.libresDep.findIndex(x => x.id === id);
    if (k < 0) return non('This scout is no longer available.');
    if (S.scouts.length >= MAX) return non(`Maximum of ${MAX} scouts.`);
    if (S.libresDep[k].salaire > reste(S)) return non('The scouting budget doesn’t allow this salary.');
    const [s] = S.libresDep.splice(k, 1);
    S.dep.depense += s.salaire; s.ville = null; delete s.dit; Pers().depisteur(S, s); s.an = Math.max(1, s.an); S.dep.dette = (S.dep.dette || []).filter(x => x.id !== s.id); S.scouts.push(s);
    return { ok: true };
  }
  // Son salaire de l'année reste payé
  function congedier(S, id) {
    const k = assurer(S).scouts.findIndex(x => x.id === id);
    if (k < 0 || S.scouts.length <= 1) return non('You have to keep at least one scout.');
    const [s] = S.scouts.splice(k, 1);
    Pers().depisteur(S, s); if (s.an > 1) (S.dep.dette ||= []).push({ id: s.id, nom: s.nom, sal: s.salaire, an: s.an });
    S.libresDep.push({ ...s, ville: null, tour: false, an: 2, dit: true });
    return { ok: true };
  }
  // La tournée : il fait le tour des villes du pays où il se trouve
  function tournee(S, id) { const s = assurer(S).scouts.find(x => x.id === id); if (!s || s.ville === null) return non('Send your scout to a city first.'); s.tour = !s.tour; s.depuis = 0; return { ok: true }; }

  // L'adjoint propose où envoyer les dépisteurs : là où il reste le plus à apprendre sur les bons espoirs, sans dépasser le budget.
  // poids(p) dit ce que vaut un espoir, connu(p) ce qu'on en sait déjà. Rien ne bouge ici.
  function proposer(S, poids, connu, refus = new Set()) {
    assurer(S);
    const dispo = (S.classe || []).map(i => S.P[i]).filter(p => p.droits === undefined && p.lieu !== undefined);
    const valeur = LIEUX.map((l, i) => dispo.filter(p => p.lieu === i).reduce((t, p) => t + poids(p) * (1 - connu(p)), 0));
    const pris = new Set(S.scouts.filter(s => s.ville !== null).map(s => s.ville)), l = [];
    let budget = reste(S);
    for (const s of S.scouts) {
      if (refus.has(s.id)) continue;
      const ici = s.ville === null ? 0 : valeur[s.ville];
      const x = LIEUX.map((_, i) => ({ i, t: trajet(S, s, i) })).filter(({ i, t }) => !pris.has(i) && t.cout <= budget && valeur[i] > ici * 1.4)
        .map(x => ({ ...x, v: valeur[x.i] * (1 + .5 * connait(s, LIEUX[x.i].pays)) / (1 + x.t.jours * .12) })).sort((a, b) => b.v - a.v)[0]; // le pays qu'il connaît d'abord
      if (!x || !valeur[x.i]) continue;
      pris.add(x.i); budget -= x.t.cout;
      l.push({ id: s.id, nom: s.nom, ville: x.i, jours: x.t.jours, cout: x.t.cout, espoirs: dispo.filter(p => p.lieu === x.i).sort((a, b) => poids(b) - poids(a)) });
    }
    return l;
  }
  // Confié à l'adjoint : aux dix jours, il déplace lui-même ceux qui ont fait le tour de leur ville.
  // Il étale le budget de voyage sur la saison pour ne pas tout dépenser en octobre.
  function gerer(S, poids, connu) {
    if (!assurer(S).dep.auto || (S.d - (S.dep.vu ?? -99) < 10 && S.d >= S.dep.vu)) return 0;
    S.dep.vu = S.d;
    const salaires = S.scouts.reduce((n, s) => n + s.salaire, 0), permis = salaires + (S.dep.budget - salaires) * Math.min(1, .2 + S.d / 200);
    let n = 0;
    for (const x of proposer(S, poids, connu)) {
      const s = S.scouts.find(s => s.id === x.id);
      if (s.tour || s.arrive > S.d || S.dep.depense + x.cout > permis) continue;
      if (envoyer(S, x.id, x.ville).ok) n++;
    }
    return n;
  }
  /* ---------- Qui sait quoi ----------
     Chaque dépisteur a son carnet (S.dep.vus : espoir → dépisteur → ce qu'il en a vu), un pays qu'il apprend avec les années
     (s.c, de 0 à 1) et une position qu'il lit mieux que les autres. Son avis ne vaut que ce qu'il a vraiment vu. */
  const SPES = { F: 'Forwards', D: 'Defensemen', G: 'Goalies' };
  const specialite = s => s.spe ||= 'FFFDDG'[[...s.nom].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 6];
  const connait = (s, pays) => s.c?.[pays] ?? (s.fort === pays ? .6 : 0);
  // Une saison sur place vaut près de 40 points ; ce qu'on ne visite plus s'oublie lentement
  function apprendrePays(S, la) {
    for (const s of S.scouts) {
      const ici = la.includes(s) ? LIEUX[s.ville].pays : null, c = s.c ||= { [s.fort]: .6 };
      if (ici) c[ici] = Math.min(1, (c[ici] || 0) + .0045);
      for (const k of Object.keys(c)) { if (k !== ici) c[k] -= .0011; c[k] = Math.round(c[k] * 1e4) / 1e4; if (c[k] <= 0) delete c[k]; }
      const top = Object.keys(c).sort((a, b) => c[b] - c[a])[0]; if (top && c[top] > (c[s.fort] || 0) + .05) s.fort = top;
    }
  }
  // La justesse de son œil sur ce joueur-là : 1 est un dépisteur ordinaire
  const justesse = (s, p) => s.oeil * (.85 + .3 * connait(s, LIEUX[p.lieu]?.pays)) * (specialite(s) === Eng.cat(p) ? 1.2 : .93);
  const matchs = n => Math.max(1, Math.round(n * .17));
  // Ce qu'il faut croire de lui sur ce joueur, de 0 à 1 ; en barres, de 1 à 5
  const credit = (s, p, n) => Math.min(1, .1 + .9 * Math.pow(Math.min(1, n / 70), .6) * Math.max(0, Math.min(1, (justesse(s, p) - .45) / .95)));
  const barres = c => 1 + Math.round(c * 4);
  // Ceux qui ont vraiment vu ce joueur : { s, n, cr }, le plus crédible d'abord
  function temoins(S, p) {
    const e = S.dep?.vus?.[p.i], tous = S.scouts || []; let l = e ? tous.map(s => ({ s, n: e[s.id] || 0 })).filter(x => x.n >= 5) : [];
    // Une saison commencée avant les carnets : ceux qui étaient les mieux placés
    if (!l.length && S.carnets !== S.yr && (p.vu || 0) >= 15 && p.t === -3 && p.lieu !== undefined && (!p.avi && S.classe?.includes(p.i))) {
      const pays = LIEUX[p.lieu].pays, place = s => (s.ville === p.lieu ? 3 : 0) + (s.ville != null && LIEUX[s.ville].pays === pays ? 2 : 0) + connait(s, pays) + s.oeil * .1;
      l = [...tous].sort((a, b) => place(b) - place(a)).slice(0, 3).map((s, k) => ({ s, n: Math.max(5, p.vu * [1, .5, .25][k]) }));
    }
    return l.map(x => ({ ...x, cr: credit(x.s, p, x.n) })).sort((a, b) => b.cr - a.cr);
  }
  /* ---------- Le palmarès ----------
     À chaque repêchage, un dépisteur se mouille pour quatre joueurs qu'il voit mieux que la centrale (s.paris).
     Un an plus tard, le choix est bon si le joueur vaut mieux que ceux repêchés autour de lui. */
  function palmares(s) {
    if (s.pal) return s.pal;
    // Sa carrière avant la partie : son âge donne le nombre, son œil donne la réussite
    let h = [...s.nom].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 11); const jet = () => (h = Math.imul(h ^ h >>> 13, 1274126177) >>> 0) / 4294967296;
    const n = 6 + Math.floor(jet() * 5) + Math.max(0, Math.floor(((s.age || 40) - 38) / 6)), p = Math.max(.2, Math.min(.85, .5 + (s.oeil - 1.05) * .7));
    let b = 0; for (let k = 0; k < n; k++) b += jet() < p;
    return s.pal = [b, n];
  }
  const palDit = s => { const [b, n] = palmares(s); return `${b} good pick${b !== 1 ? 's' : ''} out of ${n}`; };
  const vaut = p => Math.max(p.pot || 0, Eng.ovr(p));
  // Fin du repêchage : on juge les paris de l'an passé, puis chacun prend les siens. `avis(S, p)` : ce que les témoins pensent
  function bilanParis(S, avis, central) {
    const an = 2026 + S.yr, juger = s => {
      if (!s.paris?.length) return; const pal = palmares(s);
      s.paris = s.paris.filter(([a, i, rg]) => {
        if (a >= an) return true; const p = S.P[i]; if (!p) return false;
        const l = S.P.filter(q => q.rep?.an === a && q !== p && Math.abs(q.rep.rang - rg) <= 12).map(vaut).sort((x, y) => x - y);
        if (l.length) { pal[1]++; if (vaut(p) > l[Math.floor(l.length / 2)]) pal[0]++; } return false;
      });
      if (!s.paris.length) delete s.paris;
    };
    for (const s of [...S.scouts, ...(S.libresDep || [])]) juger(s);
    if (!S.classe) return; const par = {}, l = [...S.classe].sort((a, b) => central(S.P[b]) - central(S.P[a]));
    l.slice(0, 130).forEach((i, k) => { for (const x of avis(S, S.P[i])) (par[x.s.id] ||= []).push([k + 1, i, x.vu + Eng.ovr(S.P[i]) * .25 - central(S.P[i])]); });
    for (const s of S.scouts) { const v = (par[s.id] || []).sort((a, b) => b[2] - a[2]).slice(0, 4); if (v.length) s.paris = [...(s.paris || []), ...v.map(([rg, i]) => [an, i, rg])]; }
    delete S.dep.vus;
  }
  const present = (S, s) => s.ville !== null && S.d >= s.arrive;
  // Ce qu'un dépisteur apprend en une journée de matchs sur un espoir
  function apprend(s, lieu) {
    const l = LIEUX[s.ville], x = s.ville === lieu ? 2.2 : l.pays === LIEUX[lieu].pays ? .45 : l.continent === LIEUX[lieu].continent ? .08 : 0;
    return x * s.oeil * (1 + .35 * connait(s, LIEUX[lieu].pays)) * (s.ancien !== undefined ? 1.15 : 1);
  }
  function journee(S) {
    assurer(S);
    for (const s of S.scouts) if (s.tour && present(S, s) && ++s.depuis >= 8) {
      const villes = LIEUX.map((l, i) => i).filter(i => LIEUX[i].pays === LIEUX[s.ville].pays);
      if (villes.length > 1) envoyer(S, s.id, villes[(villes.indexOf(s.ville) + 1) % villes.length]);
    }
    const la = S.scouts.filter(s => present(S, s)), gains = LIEUX.map((l, i) => la.reduce((n, s) => n + apprend(s, i), 0));
    apprendrePays(S, la);
    const f = lieu => Math.min(3.2, gains[lieu]), parS = la.map(s => [s.id, LIEUX.map((l, i) => apprend(s, i))]);
    // Chacun note ce qu'il a vu dans son carnet
    f.noter = p => { const c = (S.dep.vus ||= {})[p.i] ||= {}; for (const [id, g] of parS) if (g[p.lieu] >= .3) c[id] = Math.min(100, Math.round(((c[id] || 0) + g[p.lieu]) * 100) / 100); };
    return f;
  }

  return { palmares, palDit, bilanParis, SPES, specialite, connait, justesse, matchs, credit, barres, temoins, prolonger, veut, dette, mois, garnir, MAX, BUDGET, LIEUX, PAYS_DEP, tirerLieu, assurer, reste, trajet, envoyer, proposer, gerer, embaucher, congedier, tournee, present, journee };
})();
if (typeof module !== 'undefined') module.exports = Depistage;
