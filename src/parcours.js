/* Le parcours avant les pros : les saisons junior de chaque joueur, le comparable d'un espoir,
   le fil de sa saison et le repêchage revu trois ans plus tard. Aucun accès à la page.
   Le passé ne s'écrit pas dans la sauvegarde : il se recalcule toujours pareil à partir de p.jp = [talent à 18 ans, saison de ses 18 ans].
   Seules les saisons vraiment jouées par les espoirs d'un DG humain sont gardées, dans p.js. */
const Parcours = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const Dep = () => typeof Depistage !== 'undefined' ? Depistage : require('./depistage.js');
  const D = () => typeof Repechage !== 'undefined' ? Repechage : require('./draft.js');
  const Cour = () => typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js');
  const R = Math.random, ri = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = l => l[Math.floor(R() * l.length)], borne = (x, a, b) => Math.max(a, Math.min(b, x));
  // Un hasard qui donne toujours la même réponse pour le même joueur et la même question
  function sort(i, k) { let h = Math.imul(i + 11, 2654435761) ^ Math.imul(k + 7, 1597334677); h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^ h >>> 16) >>> 0) / 4294967296; }

  // Ligue : nom complet, matchs par saison, facilité à marquer
  const LIGUES = {
    JQC: ['junior du Québec', 64, 1.35], JON: ['junior de l’Ontario', 64, 1.2], JOU: ['junior de l’Ouest', 66, 1.2],
    JAM: ['junior américain', 58, 1], UNI: ['universitaire américain', 36, .8],
    JSU: ['junior suédois', 44, 1.1], ESU: ['élite suédoise', 48, .45], JFI: ['junior finlandais', 44, 1.15], EFI: ['élite finlandaise', 52, .5],
    JTC: ['junior tchèque', 42, 1.2], ETC: ['élite tchèque', 48, .5], JSL: ['junior slovaque', 42, 1.25], ESL: ['élite slovaque', 44, .65],
    JSS: ['junior suisse', 42, 1.2], ESS: ['élite suisse', 46, .5], JAL: ['junior allemand', 40, 1.3], EAL: ['élite allemande', 48, .6],
    JRU: ['junior russe', 50, 1.1], ERU: ['élite russe', 52, .4],
  };
  const VILLES = {
    JQC: ['Chicoutimi', 'Rimouski', 'Gatineau', 'Sherbrooke', 'Moncton', 'Halifax', 'Shawinigan', 'Val-d’Or'], JON: ['London', 'Kingston', 'Guelph', 'Barrie', 'Oshawa', 'Sudbury', 'Windsor', 'Kitchener'],
    JOU: ['Saskatoon', 'Kelowna', 'Regina', 'Red Deer', 'Kamloops', 'Brandon', 'Spokane', 'Everett'], JAM: ['Dubuque', 'Omaha', 'Sioux Falls', 'Green Bay', 'Lincoln', 'Youngstown'], UNI: ['Boston', 'Ann Arbor', 'Denver', 'Madison', 'Duluth', 'Providence'],
    SU: ['Stockholm', 'Örnsköldsvik', 'Göteborg', 'Malmö', 'Luleå'], FI: ['Helsinki', 'Tampere', 'Turku', 'Oulu', 'Lahti'], TC: ['Prague', 'Plzeň', 'Brno', 'Pardubice', 'Liberec'], SL: ['Bratislava', 'Košice', 'Trenčín'],
    SS: ['Zurich', 'Berne', 'Lugano', 'Davos'], AL: ['Mannheim', 'Berlin', 'Munich', 'Cologne'], RU: ['Moscou', 'Iaroslavl', 'Kazan', 'Omsk', 'Oufa'],
  };
  const EUROPE = { SWE: 'SU', DEN: 'SU', NOR: 'SU', FIN: 'FI', LAT: 'FI', CZE: 'TC', SVK: 'SL', SUI: 'SS', AUT: 'SS', FRA: 'SS', GER: 'AL', RUS: 'RU', BLR: 'RU' };
  const FRANCO = /[éèêëîïôûçàâ]|eau|ault|ois|ette$|^(Des|Du|La|Le)[a-zA-Z]{3}/;
  const villesDe = li => VILLES[li] || VILLES[li.slice(1)];

  const DELTA = [-7, -3, 0, 2, 4, 5, 6], ecartAge = age => DELTA[borne(age - 16, 0, 6)];
  const saisonDe = S => 2025 + S.yr;
  /* Le talent junior suit ce que le joueur est devenu, avec assez de hasard pour que
     certains gros marqueurs plafonnent et que certains discrets éclosent. */
  function talent(p) {
    if (p.t === -3) return Math.round(Eng.ovr(p) - ecartAge(p.age));
    const o = Eng.ovr(p), haut = p.age < 27 ? Math.max(o, p.pot || 0) : o + Math.max(0, p.age - 31) * .8;
    return Math.round(borne(52 + (haut - 60) * .62 + (sort(p.i, 1) + sort(p.i, 2) - 1) * 9, 49, 77));
  }
  const un = (S, p) => p.jp || (p.t === -2 ? null : (p.jp = [talent(p), saisonDe(S) - p.age + 18]));
  /* Le repêchage de ceux qui étaient là avant toi : une année, un rang et un club, tirés de son talent.
     Écrit une seule fois dans p.rq = [année, rang, club], ou 0 s'il n'a jamais été repêché. Ceux que la partie a repêchés gardent p.rep. */
  const CHOIX = 224;
  function attribuer(S, p, pris) {
    const [t, an18] = un(S, p), x = borne((73 - t) / 20, 0, 1), an = Math.min(an18 + 1, Math.max(an18, 2026));
    if (p.t !== -3 && sort(p.i, 31) < .02 + x * .2) return p.rq = 0;
    const vus = pris[an] ||= new Set(); // Une perle oubliée jusqu'aux deux dernières rondes : rare, mais il y en a dans toutes les ligues
    let rang = x < .3 && sort(p.i, 36) < .06 ? 161 + Math.floor(sort(p.i, 37) * 64) : 1 + Math.floor((CHOIX - 1) * borne(x ** 1.7 * (.35 + sort(p.i, 32) * 1.1) + sort(p.i, 35) ** 5 * .45, 0, 1));
    for (let k = 1; vus.has(rang) && k <= CHOIX; k++) rang = rang % CHOIX + 1;
    vus.add(rang);
    const debut = p.car?.[0]?.t, ici = p.t >= 0 ? p.t : p.t === -4 ? p.ferme : null, club = p.droits ?? (debut >= 0 && sort(p.i, 33) < .75 ? debut : ici !== null && debut === undefined ? ici : Math.floor(sort(p.i, 34) * S.teams.length));
    return p.rq = [an, rang, club];
  }
  const manque = p => p.rq === undefined && !p.rep?.an && (p.t !== -3 || p.droits !== undefined) && !!p.jp;
  function completer(S) {
    const l = S.P.filter(manque); if (!l.length) return;
    const pris = {}; for (const p of S.P) { const r = p.rep?.an ? [p.rep.an, p.rep.rang] : p.rq; if (r) (pris[r[0]] ||= new Set()).add(r[1]); }
    l.sort((a, b) => b.jp[0] - a.jp[0] || a.i - b.i).forEach(p => attribuer(S, p, pris));
  }
  /* Son premier déménagement connu trahit son vrai club d'avant : le repêcheur ne peut pas être celui qui l'a acquis ensuite,
     sauf s'il y avait déjà joué. Répare aussi les parties où le club actuel avait été inscrit. */
  function corriger(S, p) {
    if (!p.rq || !p.fil) return;
    let m, an; for (const [a, x] of p.fil) if ((m = /^(?:Acquis par|Échangé à|Passe à) (.+?)(?: dans un échange avec (.+)| par une offre hostile)?$/.exec(x))) { an = a; break; }
    if (!m) return;
    const id = v => S.teams.findIndex(t => t.city === v), vers = id(m[1]); if (vers < 0 || p.rq[2] !== vers) return;
    const avant = (p.car || []).filter(c => c.an < an); if (avant.some(c => c.t === vers)) return;
    const de = m[2] ? id(m[2]) : -1, autre = Math.floor(sort(p.i, 34) * S.teams.length);
    p.rq[2] = de >= 0 ? de : avant.length ? avant[0].t : x0(S, m[0], vers) ?? (autre === vers ? (autre + 1) % S.teams.length : autre);
  }
  const x0 = (S, texte, vers) => texte.startsWith('Échangé') && S.me !== vers ? S.me : null;
  function assurer(S) { for (const p of S.P) un(S, p); completer(S); for (const p of S.P) corriger(S, p); return S; }
  // { an, rang, t, ronde }, null s'il n'a jamais été repêché, undefined si on ne sait pas (espoir admissible, retraité oublié)
  function repeche(S, p) {
    if (!p.rep?.an && p.rq === undefined) { un(S, p); if (manque(p)) { completer(S); S.P.forEach(q => corriger(S, q)); } }
    const r = p.rep?.an ? [p.rep.an, p.rep.rang, p.rep.t] : p.rq; if (!r) return r === 0 ? null : undefined;
    return { an: r[0], rang: r[1], t: r[2], ronde: p.rep?.an && p.rep.ronde || Math.ceil(r[1] / S.teams.length) };
  }

  // Où il joue à cet âge : la ligue et la ville
  function etape(p, age) {
    const lieu = p.lieu === undefined ? null : Dep().LIEUX[p.lieu], h = sort(p.i, 3), ville = li => { const v = villesDe(li); return lieu && v.includes(lieu.ville) && !(age <= 16 && sort(p.i, 5) < .22) ? lieu.ville : v[Math.floor(sort(p.i, li === 'UNI' || li[0] === 'E' ? 6 : age <= 16 && sort(p.i, 5) < .22 ? 7 : 4) * v.length)]; };
    let li;
    if (p.pays === 'USA') li = age <= 17 || (age === 18 && lieu?.ville === 'Dubuque') ? 'JAM' : 'UNI';
    else if (EUROPE[p.pays]) {
      const c = EUROPE[p.pays];
      li = !lieu && age >= 18 && h < .14 ? ['JON', 'JOU', 'JQC'][Math.floor(h / .14 * 3)] : age >= 20 || (age >= 18 && p.jp[0] >= 62) ? 'E' + c : 'J' + c;
    } else if (age >= 21) li = 'UNI';
    else li = lieu ? lieu.region === 0 ? 'JQC' : lieu.ville === 'London' ? 'JON' : 'JOU' : FRANCO.test(p.l) ? 'JQC' : h < .5 ? 'JON' : 'JOU';
    return { li, ville: ville(li) };
  }
  // Le rythme de points par match dans cette ligue, selon la cote qu'il avait
  const chance = p => .84 + sort(p.i, 8) * .34;
  const rythme = (p, ov, li) => Math.max(.15, .55 + (ov - 60) * .04) * (p.p === 'D' ? .7 : 1) * LIGUES[li][2] * chance(p);
  const fuite = ov => .12 - (ov - 55) * .0012; // la part des tirs qui entrent

  function ligneDe(p, an, part = 1) {
    const age = an - p.jp[1] + 18, { li, ville } = etape(p, age), k = an % 97 * 13, ov = p.jp[0] + ecartAge(age);
    const pj = Math.floor((LIGUES[li][1] - Math.floor(sort(p.i, k + 20) ** 2 * 18)) * part);
    if (p.p === 'G') {
      const m = Math.round(pj * (.55 + sort(p.i, k + 21) * .25)), tirs = Math.round(m * (27 + sort(p.i, k + 22) * 6));
      return { an, age, li, ville, s: [m, Math.round(m * borne(.48 + (ov - 58) * .012 + (sort(p.i, k + 23) - .5) * .2, .15, .85)), tirs, Math.round(tirs * (fuite(ov) + (sort(p.i, k + 24) - .5) * .014))] };
    }
    const pts = Math.round(pj * Math.min(2.1, rythme(p, ov, li) * 1.1 * (.9 + sort(p.i, k + 25) * .2))), b = Math.round(pts * (p.p === 'D' ? .22 + sort(p.i, k + 26) * .1 : .34 + sort(p.i, k + 26) * .16));
    return { an, age, li, ville, s: [pj, b, pts - b] };
  }
  const suivi = (S, p) => p.t === -3 && p.droits !== undefined && Eng.humain(S, p.droits) && p.age <= 19;
  // Une saison jouée pour vrai, avec l'équipe où il a été échangé s'il y a lieu
  function vraie(p, an, s) { const age = an - p.jp[1] + 18, e = etape(p, age); return { an, age, li: e.li, ville: p.jeq && an >= p.jeq[0] ? p.jeq[1] : e.ville, s }; }
  /* Ses trois dernières saisons avant les pros, de la plus récente à la plus vieille */
  function saisons(S, p, max = 3) {
    if (!un(S, p)) return []; // un espoir tout juste créé n'a pas encore de passé
    const now = saisonDe(S), encours = S.ph !== 'intersaison' && S.r > 0, prospect = p.t === -3, gardees = Object.keys(p.js || {}).map(Number);
    const debut = prospect ? now + (encours ? 1 : 0) : Math.max(Math.min(p.car?.length ? +p.car[0].an.slice(0, 4) : p.jp[1] + 2, p.jp[1] + 3, now), ...gardees.map(a => a + 1));
    const l = [];
    for (let an = debut - 1; an >= p.jp[1] - 2 && l.length < max; an--) {
      const la = an === now && prospect;
      if (p.js?.[an]) l.push(vraie(p, an, p.js[an]));
      else if (la && suivi(S, p)) { if (p.lah?.[0]) l.push({ ...vraie(p, an, p.lah), encours: S.ph === 'season' }); }
      else { const x = ligneDe(p, an, la && S.ph === 'season' ? Math.min(1, S.r / S.sched.length) : 1); if (x.s[0]) l.push(la && S.ph === 'season' ? { ...x, encours: true } : x); }
    }
    const rep = (repeche(S, p)?.an ?? 0) - 1;
    for (const x of l) if (x.an === rep) x.rep = true;
    return l;
  }
  const pts = x => x.s[1] + x.s[2], parMatch = x => pts(x) / x.s[0], normal = x => parMatch(x) / LIGUES[x.li][2], arret = x => 1 - x.s[3] / x.s[2];
  const dec = (x, n = 2) => x.toFixed(n).replace('.', ','), pc = x => x.toFixed(3).slice(1).replace('.', ',');

  /* Ce que la suite de ses saisons raconte */
  function tendance(S, p) {
    const l = saisons(S, p).filter(x => x.s[0] >= 8).reverse(); if (l.length < 2) return null;
    const a = l[0], z = l.at(-1), avant = l.at(-2), G = p.p === 'G', dur = x => x.li === 'UNI' || x.li[0] === 'E';
    if (G) {
      const texte = l.map(x => `${pc(arret(x))} à ${x.age} ans`).join(', ') + ' d’efficacité.', d = arret(z) - arret(avant);
      return { ton: d > .004 ? 'V' : d < -.006 ? 'D' : 'P', titre: d > .004 ? 'De plus en plus solide' : d < -.006 ? 'Une saison plus difficile' : 'Constant devant son filet', texte };
    }
    if (p.t === -3) {
      const n = l.map(normal), texte = `${l.map((x, k) => `${dec(parMatch(x))}${k ? '' : ' point par match'} à ${x.age} ans`).join(', ')}.${dur(z) && !dur(avant) ? ' Il joue maintenant contre des plus vieux.' : ''}`;
      const [ton, titre] = n.every((x, k) => !k || x > n[k - 1] * 1.03) ? ['V', 'Il progresse chaque année'] : n.at(-1) > n.at(-2) * 1.15 ? ['V', 'Il débloque cette saison'] : n.at(-1) < n.at(-2) * .85 ? ['D', 'Il produit moins qu’avant'] : ['P', 'Il produit au même rythme'];
      return { ton, titre, texte };
    }
    const o = Eng.ovr(p), r = pts(z) / Math.max(1, pts(a)), texte = `${pts(a)} points à ${a.age} ans, ${pts(z)} à ${z.age} ans.`;
    if (o >= 82 && normal(z) < .72) return { ton: 'V', titre: 'Personne ne l’avait vu venir', texte };
    if (o < 72 && normal(z) > .95) return { ton: 'D', titre: 'Une vedette junior qui a plafonné', texte };
    if (r >= 1.8 && pts(a) >= 8 && z.li === a.li) return { ton: 'V', titre: r >= 2.9 ? 'Une production qui a triplé' : r >= 2.5 ? 'Une production presque triplée' : 'Une production doublée', texte };
    return { ton: 'P', titre: normal(z) > .9 ? 'Un gros marqueur chez les juniors' : normal(z) > .6 ? 'Un bon marqueur chez les juniors' : 'Un joueur discret chez les juniors', texte };
  }
  // Ce que ses points vaudraient chez les pros, sur 82 matchs
  function equivalent(S, p) {
    if (p.p === 'G') return null;
    const x = saisons(S, p).find(x => x.s[0] >= 10); return x ? Math.max(1, Math.round(normal(x) * 14.5)) : null;
  }

  /* ---------- Le comparable ---------- */
  const ROLES9 = { F: [[86, 'Une vedette de la ligue.'], [81, 'Un joueur de premier trio.'], [76, 'Un joueur de deuxième trio.'], [71, 'Un joueur de soutien.'], [66, 'Un joueur utile, pas une vedette.'], [0, 'Il n’a jamais vraiment percé.']],
    D: [[86, 'Un des meilleurs défenseurs de la ligue.'], [80, 'Un défenseur de première paire.'], [75, 'Un défenseur fiable.'], [69, 'Un défenseur de troisième paire.'], [0, 'Il n’a jamais vraiment percé.']],
    G: [[84, 'Un des meilleurs gardiens de la ligue.'], [78, 'Un gardien de confiance.'], [71, 'Un gardien adjoint.'], [0, 'Il n’a jamais vraiment percé.']] };
  function comparable(S, p) {
    const x = saisons(S, p).find(x => x.s[0] >= 15); if (!x || p.t !== -3) return null; assurer(S);
    const val = y => p.p === 'G' ? arret(y) * 40 : parMatch(y) / LIGUES[y.li][2] * 2, but = val(x), g = p.p === 'G' || p.p === 'D' ? p.p : 'F';
    let choix = null, mieux = p.p === 'G' ? .16 : .2;
    for (const q of S.P) {
      if (q.i === p.i || !q.jp || !(q.t >= 0 || q.t === -4) || q.age < 22 || (q.p === 'G' || q.p === 'D' ? q.p : 'F') !== g) continue;
      const an = q.jp[1] + x.age - 18; if (etape(q, x.age).li !== x.li) continue;
      const y = saisons(S, q, 5).find(y => y.an === an); if (!y || y.li !== x.li || y.s[0] < 15) continue;
      const e = Math.abs(val(y) - but) + (q.p === p.p ? 0 : .05); if (e < mieux) { mieux = e; choix = { q, y }; }
    }
    if (!choix) return null;
    const { q, y } = choix, cote = Eng.ovr(q), ans = q.age - x.age, ville = S.teams[q.t >= 0 ? q.t : q.ferme].city;
    return { i: q.i, x, y, ans, ville, ecole: q.t === -4, cote, ton: cote >= 81 ? 'V' : cote >= 71 ? 'P' : 'D', bilan: ROLES9[g].find(([c]) => cote >= c)[1] };
  }

  /* ---------- Le fil de sa saison ---------- */
  const GARDE = 4;
  const de = v => /^[AEIOUYÉÖ]/.test(v) ? `d’${v}` : `de ${v}`;
  // Les grandes nouvelles d'une même journée partent dans un seul courriel par club
  let boite = null;
  function poster(S, l) {
    for (const t of new Set(l.map(x => x[0].droits))) {
      const x = l.filter(y => y[0].droits === t), [p, titre, texte] = x[0], bas = s => s[0].toLowerCase() + s.slice(1);
      Eng.chez(S, t, () => x.length === 1 ? Cour().avis(S, `jr:${S.yr}:${S.d}:${p.i}`, `${p.f} ${p.l} : ${bas(titre)}`, [texte], p.i)
        : Cour().avis(S, `jr:${S.yr}:${S.d}`, `Des nouvelles de ${x.length} de tes espoirs`, x.map(([q, a, b]) => `${q.f} ${q.l} : ${bas(a)}. ${b}`)));
    }
  }
  function noter(S, p, titre, texte, gros) {
    (p.jf ||= []).unshift([saisonDe(S), Eng.auj(S), titre, texte]); p.jf.length = Math.min(p.jf.length, GARDE);
    if (gros && boite) boite.push([p, titre, texte]);
    else if (gros) Eng.chez(S, p.droits, () => Cour().avis(S, `jr:${S.yr}:${S.d}:${p.i}`, `${p.f} ${p.l} : ${titre[0].toLowerCase()}${titre.slice(1)}`, [texte], p.i));
  }
  // Seulement sa dernière saison suivie
  const fil = p => (p.jf || []).filter(x => x[0] === p.jf[0][0]);
  const une = (S, p, cle) => { const m = p.jm?.an === S.yr ? p.jm : (p.jm = { an: S.yr, l: [] }); if (m.l.includes(cle)) return false; m.l.push(cle); return true; };
  // Une journée au junior pour les espoirs des DG humains
  function jour(S) { boite = []; try { journee(S); } finally { const l = boite; boite = null; poster(S, l); } }
  function journee(S) {
    assurer(S);
    const fin = S.sched ? S.r / S.sched.length : 0;
    for (const p of S.P) {
      if (!suivi(S, p)) continue;
      const an = saisonDe(S), e = etape(p, an - p.jp[1] + 18), ville = p.jeq ? p.jeq[1] : e.ville, G = p.p === 'G', [, matchs] = LIGUES[e.li];
      if (juniorFini(S, p)) { fini(S, p, ville); continue; }
      if (p.jbl > S.d && p.jbl - S.d < 90) continue;
      if (p.jbl) delete p.jbl;
      evenements(S, p, e, ville, fin);
      if (p.jbl || (p.lah?.[0] || 0) >= matchs || R() >= matchs / 82) continue;
      p.lah ||= [0, 0, 0, 0]; p.lah[0]++;
      if (G) { const tirs = ri(22, 38); p.lah[1] += R() < borne(.5 + (Eng.ovr(p) - 57) * .012, .2, .8) ? 1 : 0; p.lah[2] += tirs; p.lah[3] += Math.round(tirs * fuite(Eng.ovr(p))); continue; }
      const r = rythme(p, Eng.ovr(p), e.li);
      if (R() < r * .012) { p.lah[1] += 3; if (une(S, p, 'chapeau')) noter(S, p, 'Premier tour du chapeau cette saison', pick([`Ses trois buts donnent la victoire à ${ville}.`, 'Trois buts et une ovation. Son entraîneur a gardé la rondelle.', `Trois buts dans le même match pour ${ville}.`])); continue; }
      // Au-dessus d'un point par match, il en récolte parfois plus d'un le même soir
      const tirer = m => { let n = 0; for (; m > 0; m--) if (R() < m) n++; return n; };
      p.lah[1] += tirer(r * .45); p.lah[2] += tirer(r * .65);
    }
  }
  function evenements(S, p, e, ville, fin) {
    const x = R();
    if (S.r === 3 && p.age >= 18 && sort(p.i, 30 + S.yr) > (p.age === 18 ? .95 : .86) && une(S, p, 'capitaine')) return noter(S, p, 'Nommé capitaine', `Ses coéquipiers à ${ville} l’ont choisi avant le premier match.`, true);
    if (x < .004 && une(S, p, 'blessure')) {
      const j = ri(8, 40), [quoi, ou] = pick([['au poignet', 'poignet'], ['à l’épaule', 'épaule'], ['à la cheville', 'cheville'], ['au genou', 'genou']]); p.jbl = S.d + j;
      return noter(S, p, `Blessé ${quoi}`, `Absence prévue : ${j < 14 ? 'une dizaine de jours' : `${Math.round(j / 7)} semaines`}.`, j >= 21);
    }
    if (x > .994 && fin > .1 && fin < .8 && (p.lah?.[0] || 0) > 8 && une(S, p, 'role')) return noter(S, p, ...(p.p === 'G' ? ['Nouveau gardien numéro un', `L’entraîneur ${de(ville)} lui confie le filet.`] : p.p === 'D' ? ['Promu sur la première paire', `Il joue plus de vingt minutes par match à ${ville}.`] : pick([['Promu au premier trio', `Il joue maintenant avec les meilleurs ${de(ville)}.`], ['Ajouté à l’avantage numérique', 'Son entraîneur veut son tir sur la première unité.']])));
    if (fin > .4 && fin < .62 && e.li[0] === 'J' && x > .99 && p.age >= 18 && !p.jeq && une(S, p, 'echange')) { const v = pick(villesDe(e.li).filter(v => v !== ville)); p.jeq = [saisonDe(S), v]; return noter(S, p, `Échangé à ${v}`, `${v} veut gagner cette année et le voulait pour les séries.`, true); }
    const M = S.mondial;
    if (M?.podium && M.an === S.yr && M.stats[p.i] && une(S, p, 'mondial')) {
      const k = M.equipes.findIndex(q => q.j.includes(p.i)), rang = M.podium.indexOf(M.equipes[k].c), s = M.stats[p.i], n = s[1] + s[2];
      return noter(S, p, rang < 0 ? 'De retour du Mondial junior' : `Médaille ${['d’or', 'd’argent', 'de bronze'][rang]}`, p.p === 'G' ? `Il était de l’équipe nationale au Mondial junior.` : `${n} point${n > 1 ? 's' : ''} en ${s[0]} matchs au Mondial junior.`, rang === 0);
    }
  }
  function fini(S, p, ville) {
    if (une(S, p, 'series')) {
      const n = sort(p.i, 60 + S.yr);
      if (n < .06) return noter(S, p, 'Champion', `${ville} gagne le championnat, et il était de toutes les grandes présences.`, true);
      if (n < .18) return noter(S, p, 'Battu en finale', `${ville} s’incline en finale. Il a joué blessé, dit son entraîneur.`);
      if (n < .5) return noter(S, p, 'Éliminé en séries', `La saison ${de(ville)} est terminée.`);
      return noter(S, p, 'Pas de séries', `${ville} a raté les séries. Sa saison est terminée.`);
    }
  }
  /* Le junior canadien, le seul visé par l'entente avec la ligue : 18 ans, grand club ou junior ; 19 ans, club-école aussi pour un choix de 1re ronde */
  const CANADA = ['JQC', 'JON', 'JOU'];
  const canadien = (S, p) => p.age <= 19 && !!un(S, p) && CANADA.includes(etape(p, p.age).li);
  const universitaire = (S, p) => !!un(S, p) && etape(p, p.age).li === 'UNI';
  const premiereRonde = (S, p) => repeche(S, p)?.ronde === 1;
  // La part du calendrier où son équipe junior s'arrête 
  const arretSaison = (S, p) => { const n = sort(p.i, 60 + S.yr); return n < .18 ? .97 : n < .5 ? .94 : .87 + n * .06; };
  const juniorFini = (S, p) => S.ph === 'playoffs' || (S.ph === 'season' && !!S.sched && S.r / S.sched.length >= arretSaison(S, p));
  // À la fin de la saison, ses statistiques passent dans son dossier. L'année a déjà avancé.
  function archiver(S, p) { if (p.jp && p.lah?.[0] >= 1) (p.js ||= {})[saisonDe(S) - 1] = p.lah.slice(0, p.p === 'G' ? 4 : 3); }

  /* ---------- Le repêchage revu, trois ans plus tard ---------- */
  const valeur = p => p.t === -2 ? 0 : Eng.ovr(p) * .75 + D().plafondJoueur(p) * .25;
  function revoir(S, an) {
    const l = S.P.filter(p => p.rep?.an === an && p.rep.rang && p.t !== -2); if (l.length < 30) return null;
    l.sort((a, b) => valeur(b) - valeur(a) || a.rep.rang - b.rep.rang);
    const rang = new Map(l.map((p, k) => [p.i, k + 1])), club = p => p.t >= 0 ? p.t : p.t === -4 ? p.ferme : p.droits ?? null;
    const ligne = p => [rang.get(p.i), p.i, p.rep.rang, Eng.ovr(p), club(p)], miens = l.filter(p => p.rep.t === S.me), gain = p => Math.log2(p.rep.rang / rang.get(p.i));
    const parGain = miens.slice().sort((a, b) => gain(b) - gain(a)), vol = parGain[0] && gain(parGain[0]) >= .6 ? parGain[0] : null;
    const rate = parGain.slice().reverse().find(p => p !== vol && p.rep.rang <= 64 && gain(p) <= -.8) || null;
    const note = miens.length ? miens.reduce((s, p) => s + gain(p), 0) / miens.length + (vol ? Math.min(1, gain(vol) / 4) : 0) : null;
    return { an, top: l.slice(0, 10).map(ligne), vol: vol && ligne(vol), rate: rate && ligne(rate), moi: S.me, note: note === null ? null : note > .8 ? 'A' : note > .35 ? 'B+' : note > 0 ? 'B' : note > -.4 ? 'C+' : note > -.9 ? 'C' : 'D' };
  }
  function article(S) {
    const an = 2026 + S.yr - 3;
    if (S.ph !== 'season' || !S.sched || S.r < S.sched.length * .85 || S.revu9 === an) return null;
    S.revu9 = an; const r = revoir(S, an); if (!r) return null;
    const nom = i => `${S.P[i].f} ${S.P[i].l}`, n1 = S.P[r.top[0][1]], rg = n => n === 1 ? '1er' : `${n}e`;
    const Presse = typeof News !== 'undefined' ? News : require('./news.js');
    return Presse.publier(S, { genre: 'Repêchage revu', titre: `Repêchage ${an} : si c’était à refaire`, revu: r, corps: [`Trois ans plus tard, la première ronde n’aurait pas la même allure. ${nom(n1.i)} sortirait au premier rang${r.top[0][2] === 1 ? ', comme en ' + an : `, lui qui a été choisi ${rg(r.top[0][2])}`}.`] });
  }
  // Des points par match ramenés à une ligue moyenne
  const facilite = (p, an, x) => x / LIGUES[etape(p, an - p.jp[1] + 18).li][2];
  return { canadien, universitaire, premiereRonde, arretSaison, juniorFini, facilite, assurer, repeche, saisons, tendance, equivalent, comparable, fil, jour, archiver, revoir, article, LIGUES, pts, arret, normal };
})();
if (typeof module !== 'undefined') module.exports = Parcours;
