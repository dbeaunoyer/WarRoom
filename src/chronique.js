/* La mémoire du club : carrières, meneurs de tous les temps, arbre des échanges,
   et les histoires des journalistes, qui partent des chiffres. Aucun accès à la page. */
const Chronique = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const C = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
  const R = Math.random, pick = a => a[Math.floor(R() * a.length)], ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const borne = x => Math.max(0, Math.min(100, x));
  const nom = p => `${p.f} ${p.l}`;
  const annee = yr => `${2025 + yr}-${String(26 + yr).slice(-2)}`;
  // Le dosage des histoires : 0 calme, 1 normal, 2 animé
  const DOSES = ['Calme', 'Normal', 'Animé'];
  const dose = S => S.dose ?? 1;

  /* ---------- Le passé d'une nouvelle ligue ---------- */
  const courbe = age => age <= 20 ? .5 : age === 21 ? .65 : age === 22 ? .78 : age === 23 ? .9 : age <= 30 ? 1 : age <= 33 ? .9 : .8;
  function saison(p, age, ovr, taille) {
    const s = Array(taille).fill(0), f = Math.min(1.25, courbe(age) / courbe(p.age)), v = .8 + R() * .4;
    if (p.p === 'G') {
      const pj = Math.round((ovr >= 76 ? ri(42, 60) : ri(12, 34)) * Math.min(1, f + .15)), w = Math.round(pj * Math.max(.25, Math.min(.65, .42 + (ovr - 76) * .012)) * v);
      const tirs = pj * ri(27, 31), sv = .898 + (ovr - 76) * .0012 + (R() - .5) * .012;
      s[0] = pj; s[1] = Math.min(pj, w); s[2] = Math.round((pj - s[1]) * .75); s[3] = pj - s[1] - s[2]; s[4] = tirs; s[5] = Math.round(tirs * (1 - sv)); s[6] = Math.round(s[1] / 12 * R() * 1.5); s[7] = pj * 3550;
    } else {
      const pj = ri(58, 84), parMatch = Math.max(.08, Math.pow(Math.max(0, ovr - 56) / 34, 1.5)) * (p.p === 'D' ? .65 : 1);
      const pts = Math.round(pj * parMatch * f * v), g = Math.round(pts * (p.p === 'D' ? .2 : .42) * (.8 + R() * .4));
      s[0] = pj; s[1] = g; s[2] = pts - g; s[3] = ri(-14, 14); s[4] = ri(4, 60);
    }
    return s;
  }
  function passe(S) {
    if (S.passe) return false;
    S.passe = true;
    S.records ||= {};
    const marque = (cle, v, p, an) => { if (v > (S.records[cle]?.v ?? 0)) S.records[cle] = { v, i: p.i, qui: nom(p), t: p.t, detail: an }; };
    for (const p of S.P) {
      // L'âge qu'il avait à la première saison de la partie
      const debut = p.age - (S.yr - 1);
      if (p.t < -1 || debut < 21) continue;
      const n = Math.min(12, debut - 20), taille = p.s.length;
      let t = p.t >= 0 ? p.t : ri(0, S.teams.length - 1);
      const l = [];
      for (let k = 1; k <= n; k++) {
        if (R() < .13) t = pick(S.teams.filter(x => x.id !== t)).id;
        const age = debut - k, s = saison(p, age, Eng.ovr(p), taille), an = annee(1 - k);
        l.unshift({ an, t, s, q: Array(taille).fill(0) });
        if (p.p === 'G') { marque('saisonVict', s[1], p, an); marque('saisonBl', s[6], p, an); }
        else { marque('saisonPts', Eng.pts(s), p, an); marque('saisonButs', s[1], p, an); }
      }
      p.car = l.concat(p.car || []);
    }
    return true;
  }

  /* ---------- Meneurs de tous les temps du club ---------- */
  // Les saisons d'un joueur, celle en cours comprise
  const saisons = (S, p) => (p.car || []).concat(S.archive !== S.yr && p.t >= 0 && p.s[0] ? [{ an: annee(S.yr), t: p.t, s: p.s }] : []);
  function cumul(S, p, t = S.me) {
    const l = saisons(S, p).filter(x => x.t === t), g = p.p === 'G';
    const som = i => l.reduce((n, x) => n + x.s[i], 0);
    return { saisons: l.length, pj: som(0), b: g ? 0 : som(1), a: g ? 0 : som(2), pts: g ? 0 : som(1) + som(2), v: g ? som(1) : 0, bl: g ? som(6) : 0 };
  }
  const LISTES = [['pts', 'Points'], ['b', 'Buts'], ['a', 'Passes'], ['pj', 'Matchs joués'], ['v', 'Victoires de gardien'], ['bl', 'Blanchissages']];
  function meneurs(S, n = 5) {
    const tous = S.P.map(p => ({ i: p.i, ...cumul(S, p) })).filter(x => x.pj);
    return LISTES.map(([k, titre]) => ({ k, titre, l: tous.filter(x => x[k] > 0).sort((a, b) => b[k] - a[k]).slice(0, n) }));
  }

  /* ---------- Arbre des échanges ---------- */
  function arbre(S) {
    const j = S.journal || [];
    return j.map((x, n) => {
      const cote = (i, id, lib) => {
        const l = [];
        if (i != null) l.push({ i });
        if (lib) l.push({ choix: lib, i: S.arbre?.[id] });
        return l.map(e => {
          // Ce que le joueur reçu est devenu : un échange suivant le fait repartir
          const suite = e.i != null ? j.slice(n + 1).find(y => y.donne === e.i) : null;
          return { ...e, suite: suite ? suite.de : null };
        });
      };
      return { an: annee(x.yr), de: x.de, recu: cote(x.recu, x.clId, x.cl), cede: cote(x.donne, x.cmId, x.cm) };
    }).reverse();
  }

  /* ---------- Les histoires ---------- */
  const PAUSE = [20, 12, 7]; // jours entre deux histoires
  // Les points d'un joueur à ses n derniers matchs d'équipe de la saison
  function recents(S, p, n) {
    let pj = 0, pts = 0, b = 0;
    for (let r = S.res.length - 1; r >= 0 && pj < n; r--) {
      const m = (S.res[r] || []).find(z => z.h === p.t || z.a === p.t);
      if (!m) continue;
      pj++;
      for (const g of m.go) { if (g[3] === p.i) { b++; pts++; } else if (g[4] === p.i || g[5] === p.i) pts++; }
    }
    return { pj, pts, b };
  }
  const REPONSES = {
    creux: [['Je crois en lui, ça va débloquer.', 7, -1, 'Le joueur l’a lu. Ça lui fait du bien.'], ['On attend beaucoup plus de sa part.', -7, 2, 'Le message passe, et il fait le tour du vestiaire.'], ['Je ne commente pas les individus.', 0, 0, 'Le journaliste range son calepin.']],
    feu: [['Il mérite tout ce qui lui arrive.', 5, 2, 'La ville en redemande.'], ['C’est l’équipe qui le fait bien paraître.', -3, 0, 'Il n’a pas trop aimé.'], ['On verra dans un mois.', 0, 0, 'Sobre.']],
    equipe: [['C’est à moi de corriger ça.', 3, 0, 'Le vestiaire apprécie.'], ['Les joueurs doivent se regarder dans le miroir.', -3, 2, 'La chambre se raidit.'], ['La saison est longue.', 0, -2, 'Les partisans trouvent ça un peu court.']],
  };
  function sujets(S) {
    const moi = Eng.roster(S, S.me).filter(p => !p.inj), patineurs = moi.filter(p => p.p !== 'G'), out = [];
    for (const p of patineurs) {
      const paie = p.k ? C.coup(p) : 0;
      if (p.s[0] < 14) continue;
      const x = recents(S, p, 14), argent = paie >= 3000 ? `, à ${(paie / 1000).toLocaleString('fr-CA')} M$` : '';
      if (x.pts <= 4 && (Eng.ovr(p) >= 76 || paie >= 4000)) out.push({ cle: `creux:${p.i}`, poids: 3 + paie / 4000, p, type: 'creux', suj: `${p.l} en panne`, fait: `${nom(p)} : ${x.pts} point${x.pts > 1 ? 's' : ''} à ses ${x.pj} derniers matchs${argent}.`, q: 'Qu’est-ce que tu en dis ?' });
      const y = recents(S, p, 7);
      if (y.pts >= 9) out.push({ cle: `feu:${p.i}`, poids: 3, p, type: 'feu', suj: `${p.l} est en feu`, fait: `${nom(p)} : ${y.pts} points, dont ${y.b} buts, à ses ${y.pj} derniers matchs${p.age <= 22 ? `. Il a ${p.age} ans` : ''}.`, q: 'Jusqu’où peut-il aller ?' });
    }
    for (const p of moi.filter(p => p.p === 'G' && p.s[4] >= 300)) {
      const sv = Eng.sv(p.s), txt = sv.toFixed(3).replace('0.', ',');
      if (sv < .888) out.push({ cle: `gcreux:${p.i}`, poids: 3, p, type: 'creux', suj: `Des questions devant le filet`, fait: `${nom(p)} : efficacité de ${txt} en ${p.s[0]} départs.`, q: 'C’est toujours ton homme ?' });
      if (sv > .918) out.push({ cle: `gfeu:${p.i}`, poids: 3, p, type: 'feu', suj: `${p.l} ferme la porte`, fait: `${nom(p)} : efficacité de ${txt} et ${p.s[1]} victoires.`, q: 'Il te surprend ?' });
    }
    // Un palier approche dans les livres du club
    const liste = meneurs(S, 11).find(x => x.k === 'pts').l;
    liste.slice(0, 5).forEach((x, k) => {
      const p = S.P[x.i], devant = liste[k - 1];
      if (devant && p.t === S.me && p.p !== 'G' && devant.pts - x.pts <= 6 && x.saisons) out.push({ cle: `palier:${p.i}:${k}`, poids: 2, p, type: null, suj: `${p.l} près d’un palier`, fait: `${nom(p)} a ${x.pts} points dans l’uniforme du club, à ${devant.pts - x.pts + 1} de dépasser ${nom(S.P[devant.i])} au ${k}${k === 1 ? 'er' : 'e'} rang de tous les temps.`, q: '' });
    });
    // Un ancien revient
    const g = Eng.myGame(S);
    if (g) {
      const adv = g.h === S.me ? g.a : g.h;
      for (const x of S.journal || []) {
        const p = x.donne != null ? S.P[x.donne] : null;
        if (p && p.t === adv && p.s[0] >= 5) out.push({ cle: `ancien:${p.i}`, poids: 5, p, type: null, suj: `${p.l} revient contre toi`, fait: `${nom(p)}, que tu as échangé, affronte ton club ce soir. Depuis le début de la saison : ${p.p === 'G' ? `${p.s[1]} victoires en ${p.s[0]} matchs` : `${Eng.pts(p.s)} points en ${p.s[0]} matchs`}.`, q: '' });
      }
    }
    const f = S.res.map(r => r.find(b => b.h === S.me || b.a === S.me)).filter(Boolean).slice(-10);
    const v = f.filter(b => { const k = b.h === S.me ? 0 : 1; return b.s[k] > b.s[1 - k]; }).length;
    if (f.length === 10 && v <= 3) out.push({ cle: `equipe:${Math.floor(S.r / 20)}`, poids: 4, p: null, type: 'equipe', suj: `${v} victoire${v > 1 ? 's' : ''} en 10 matchs`, fait: `Les ${S.teams[S.me].nick} ont ${v} victoire${v > 1 ? 's' : ''} à leurs 10 derniers matchs.`, q: 'Qui est responsable ?' });
    return out;
  }
  const PLUMES = [['Julie Fontaine', 'Le Continent sportif'], ['Kevin Marsh', 'Ligne bleue, à la radio'], ['Isabelle Côté', 'La Tribune du hockey']];
  function apres(S) {
    if (S.ph !== 'season' || S.r < 10 || !S.courrier) return;
    if (S.chron !== undefined && S.d >= S.chron && S.d - S.chron < PAUSE[dose(S)]) return;
    // Jamais deux fois de suite le même genre d'histoire
    const genre = x => x.cle.split(':')[0];
    const s = sujets(S).filter(x => !S.courrier.vu[`hist:${S.yr}:${x.cle}`] && genre(x) !== S.chronGenre).sort((a, b) => b.poids + R() * 3 - a.poids - R() * 3)[0];
    if (!s) return;
    const [de, role] = pick(PLUMES), rep = s.type ? REPONSES[s.type] : null;
    S.chron = S.d; S.chronGenre = s.cle.split(':')[0]; S.courrier.vu[`hist:${S.yr}:${s.cle}`] = 1;
    S.mail.unshift({ id: ++S.courrier.n, d: S.d, yr: S.yr, lu: false, drap: false, etat: 'recu', dos: 'media', de, role, suj: s.suj, joueur: s.p?.i, corps: [s.fait, ...(s.q ? [s.q] : [])], rep: s.type, cible: s.p?.i ?? null, choix: rep ? rep.map(x => x[0]) : null });
    if (S.mail.length > 80) S.mail.length = 80;
  }
  function repondre(S, id, n) {
    const m = S.mail.find(m => m.id === id);
    if (!m?.choix || m.etat !== 'recu' || !REPONSES[m.rep]?.[n]) return null;
    const [texte, moral, fans, suite] = REPONSES[m.rep][n];
    const vises = m.cible != null ? [S.P[m.cible]].filter(p => p.t === S.me) : Eng.roster(S, S.me);
    for (const p of vises) {
      // Un compétiteur orgueilleux répond bien à la critique
      const d = moral < 0 && p.a[p.p === 'G' ? 5 : 12] >= 14 && m.cible != null ? 3 : moral;
      p.moral = borne((p.moral ?? 70) + d);
    }
    S.fans = borne((S.fans ?? 55) + fans);
    m.etat = 'repondu'; m.reponse = texte; m.suite = suite;
    return suite;
  }
  return { DOSES, dose, passe, cumul, meneurs, arbre, recents, sujets, apres, repondre };
})();
if (typeof module !== 'undefined') module.exports = Chronique;
