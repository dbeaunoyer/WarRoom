/* Fabriqué par outils/anglais.js à partir de src/niveaux.js : ne pas modifier ici. */
/* Les niveaux de gestion : Simple, Normal, Complet. Six volets que le DG garde ou confie à son adjoint.
   S.niv : { n: niveau choisi, v: { rep, tac, per, eco, ves, med : 1 quand l'adjoint s'en occupe }, … }. Sans S.niv, le DG gère tout.
   Un volet confié n'écrit plus de courriels et n'attend plus de réponse. Dans une ligue à plusieurs, chacun gère tout.
   Aucun accès à la page. */
const Niveaux = (() => {
  const q = (nom, f) => () => f() || require(`./${nom}.js`);
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const V = q('room', () => typeof Vestiaire !== 'undefined' && Vestiaire), K = q('coachs', () => typeof Entraineurs !== 'undefined' && Entraineurs), P9 = q('personnel', () => typeof Personnel !== 'undefined' && Personnel);
  const F = q('farm', () => typeof Ferme !== 'undefined' && Ferme), C = q('contracts', () => typeof Contrats !== 'undefined' && Contrats), D = q('draft', () => typeof Repechage !== 'undefined' && Repechage);
  const Dp = q('depistage', () => typeof Depistage !== 'undefined' && Depistage), Sem = q('semaine', () => typeof Semaine !== 'undefined' && Semaine), Es = q('espoirs', () => typeof Espoirs !== 'undefined' && Espoirs);
  const Vi = q('vie', () => typeof Vie !== 'undefined' && Vie), Mi = q('micro', () => typeof Micro !== 'undefined' && Micro), Re = q('rentree', () => typeof Rentree !== 'undefined' && Rentree), Ch = q('chambre', () => typeof Chambre !== 'undefined' && Chambre);
  const Rel = q('relations', () => typeof Relations !== 'undefined' && Relations), Ca = q('camp', () => typeof Camp !== 'undefined' && Camp), Pr = q('news', () => typeof News !== 'undefined' && News), In = q('incertains', () => typeof Incertains !== 'undefined' && Incertains);

  const NIVEAUX = ['Simple', 'Normal', 'Full'];
  const VOLETS = [['rep', 'Draft and scouting', 'The combine, your list and your scouts.'], ['tac', 'Tactics and training', 'Instructions, special teams and workload.'], ['per', 'Coach and staff', 'Hire, fire and extend.'],
    ['eco', 'Farm team', 'Call-ups and send-downs for your young players.'], ['ves', 'Locker room', 'Meetings, promises and conflicts.'], ['med', 'Media', 'Interviews and press conferences.']];
  const CONFIE = [['rep', 'tac', 'per', 'eco', 'ves', 'med'], ['eco', 'ves', 'med'], []];
  const delegue = (S, k) => !!S && !S.ligue && !!S.niv?.v?.[k];
  // Le niveau qui correspond aux volets d'aujourd'hui ; -1 quand le DG a fait son propre mélange
  const niveau = S => NIVEAUX.findIndex((_, n) => VOLETS.every(([k]) => delegue(S, k) === CONFIE[n].includes(k)));
  const simple = S => niveau(S) === 0;

  /* ---------- Le courriel ---------- */
  const CLES = { rep: /^(dep|cen|tuyau|reval|hes|uni|unif|perdus|depfin|depeng|findep|jr|finjr)$/, per: /^(pers|eng|chefe?|conv|int|fin|partis|offp|franc)$/, eco: /^(dev|adj|coach|dix|labo|ir)$/, ves: /^(joueur|banc|dem|inq|visite)$/, med: /^(ent|hist|bruit|piste)$/ };
  const voletDe = cle => { const g = String(cle).split(':')[0]; return Object.keys(CLES).find(k => CLES[k].test(g)) || null; };
  const tait = (S, cle) => { const k = voletDe(cle); return !!k && delegue(S, k); };
  // Ce qui attendait une réponse quand le volet change de mains : l'adjoint prend la suite, sans reproche pour le DG
  function classer(S) {
    for (const m of S.mail || []) {
      if (m.etat !== 'recu') continue;
      const k = m.entrevue != null || m.bruit != null || (m.dos === 'media' && m.choix) ? 'med' : m.pers != null ? 'per' : (m.options && !m.retr && !m.appel) || m.parler || (m.choix && m.role === 'Player') ? 'ves' : null;
      if (k && delegue(S, k)) Object.assign(m, { etat: 'archive', lu: true, suite: 'Your assistant took care of it.' });
    }
    const f = S.courrier?.file; if (f) S.courrier.file = f.filter(x => !(x.m.pers != null && delegue(S, 'per')));
  }

  /* ---------- Choisir ---------- */
  function confier(S, k, oui) {
    if (S.ligue || !VOLETS.some(x => x[0] === k)) return false;
    S.niv ||= { v: {} };
    if (oui) S.niv.v[k] = 1; else delete S.niv.v[k];
    for (const z of ['ferme', 'sys', 'dix']) delete S.niv[z];
    if (k === 'rep' && S.dep) { S.dep.auto = !!oui; delete S.dep.vu; }
    if (k === 'eco' && oui) S.adjointBlesses = true;
    if (k === 'per' && !oui) delete S.niv.banc;
    classer(S); return true;
  }
  function poser(S, n) { if (S.ligue || !CONFIE[n]) return false; for (const [k] of VOLETS) confier(S, k, CONFIE[n].includes(k)); return true; }

  /* ---------- Ce que l'adjoint fait ---------- */
  const fois = (S, k, jours) => { const t = S.niv[k]; if (t && t[0] === S.yr && t[1] === S.ph && S.d >= t[2] && S.d - t[2] < jours) return false; S.niv[k] = [S.yr, S.ph, S.d]; return true; };
  // Les médias : des réponses neutres. Ni gain ni gêne
  function medias(S) {
    let n = 0;
    if (S.conf) { S.conf = null; n++; }
    if (Re().attendue(S)) for (let g = 0; g < 6 && Re().attend(S); g++) { const x = Re().attend(S); n++; Re().repondre(S, x.genre === 'ete' ? 1 : x.genre === 'but' ? (x.choix.find(c => c.voulu) || x.choix[0]).n : x.genre === 'relance' ? 1 : 'tous'); }
    const sage = ['pro', 'sob', 'bla', 'gar', 'hum', 'exi'];
    for (let g = 0; g < 8; g++) {
      const x = Mi().attend(S); if (!x || x.qui === 'joueur') break; n++;
      if (x.qui !== 'dg') { Mi().laisser(S); break; }
      const tons = Mi().QUESTIONS[Mi().etat(S).att.qs[Mi().etat(S).att.rep.length].n][3].map(r => r[0]), k = sage.map(t => tons.indexOf(t)).find(i => i >= 0);
      if (Mi().repondre(S, k ?? 0)) break;
    }
    return n;
  }
  function vestiaire(S) {
    let n = 0;
    if (Vi().attend(S)) { Vi().laisser(S); n++; }
    if (Mi().attend(S)?.qui === 'joueur') { Mi().laisser(S); n++; }
    const p = Rel().aSaluer(S); if (p) { Rel().saluer(S, p.i, true); n++; }
    const a = Ch().alerte(S);
    if (a?.urgent) {
      const mo = Ch().moment(S), jeu = Ch().portrait(S).jeu;
      // Il ne promet rien à ta place
      const mot = mo ? (mo.genre === 'limite' ? null : mo.choix ? mo.choix[0][0] : mo.genre) : { crise: 'calme', effort: 'fouet', malchance: 'calme', chanceux: 'fouet', lancee: 'fleurs' }[jeu] || 'calme';
      if (mot && Ch().parler(S, mot).ok) n++;
    }
    if (S.ph === 'season' && V().epauler(S)) n++;
    if (S.ph === 'season' && fois(S, 'duos', 12)) for (const j of Rel().aspirants(S).slice(0, 4)) { const g = Rel().guides(S, j.i)[0]; if (!g || !(g.n > 0) || !Rel().jumeler(S, g.p.i, j.i).ok) continue; n++; }
    return n;
  }
  function tactique(S) {
    let n = 0; const club = S.teams[S.me], i = S.bancs?.[S.me];
    if (i !== undefined && S.niv.sys !== i) { K().appliquer(S); S.niv.sys = i; n++; }
    if (S.ph === 'season') {
      const pl = V().plan(S), sains = Eng.roster(S, S.me).filter(p => !p.inj), c = sains.reduce((s, p) => s + (p.c ?? 100), 0) / (sains.length || 1), d = c < 74 ? 'leger' : c > 82 || pl.def === 'mixte' || pl.def === 'repos' ? 'equilibre' : pl.def;
      if (pl.def !== d) { pl.def = d; n++; }
    }
    // Les unités spéciales suivent les joueurs en uniforme
    const L = club.L, dans = new Set([...L.F.flat(), ...L.D.flat(), ...L.G]), sg = [...dans].sort((a, b) => a - b).join();
    if (S.niv.uni !== sg) { const x = Eng.autoLines(S, S.me, p => dans.has(p.i) && !Eng.absent(S, p)); for (const k of ['PP', 'PK', 'SO']) if (x[k]) L[k] = x[k]; S.niv.uni = sg; n++; }
    const s = Eng.serieDe(S, S.me);
    if (s?.g.length && !Eng.ajustement(S, S.me)) { const b = s.g.at(-1), k = b.h === S.me ? 0 : 1, G = L.G, a = b.s[k] < b.s[1 - k] && Eng.ajustements(S).find(z => z.k !== 'gardien' || Eng.ovr(S.P[G[1]]) >= Eng.ovr(S.P[G[0]]) - 7); if (a) { Eng.ajuster(S, a.k); n++; } }
    return n;
  }
  // Le personnel : garder ceux qu'un autre club veut, prolonger, combler les trous. L'entraîneur-chef reste ta décision
  function personnel(S) {
    const Pe = P9(); Pe.assurer(S); if (!S.pers) return 0; let n = 0;
    if (Pe.attend(S)) { if (!Pe.repondre(S, 'hausse')?.ok && Pe.attend(S)) Pe.repondre(S, 'partir'); n++; }
    if (!fois(S, 'dix', 10)) return n;
    const it = S.pers.interim; if (it && (S.ph !== 'season' || (S.r || 0) - it.r >= 20 || it.r > (S.r || 0)) && Pe.confirmer(S, 2).ok) n++;
    const fini = S.ph !== 'season' || S.r >= 55;
    if (fini && S.ph !== 'intersaison') {
      if (Pe.contratCoach(S).an === 1 && !S.pers.interim && Pe.prolonger(S, 'chef', 2).ok) n++;
      for (const p of Pe.equipe(S).filter(p => p.an === 1).sort((a, b) => Pe.cote(b) - Pe.cote(a))) if (Pe.prolonger(S, p.id, 2).ok) n++;
    }
    for (const m of Pe.CLES) {
      if (Pe.de(S, m)) continue;
      const x = Pe.libres(S, m).filter(p => Pe.veut(S, p, 2) <= Pe.reste(S)).sort((a, b) => Pe.cote(b) - Pe.cote(a))[0];
      if (x && Pe.embaucher(S, x.id, 2).ok) n++;
    }
    proposerBanc(S);
    return n;
  }
  // Une saison qui dérape : l'adjoint a un nom pour le banc, mais il te le demande d'abord. Une fois par saison
  function proposerBanc(S) {
    if (S.ph !== 'season' || S.r < 25 || S.r > S.sched.length - 15 || S.niv.bancAn === S.yr || S.pers.interim) return;
    const rang = Eng.table(S).findIndex(x => x.t === S.me) + 1, dix = S.res.slice(Math.max(0, S.r - 10), S.r).map(r => r.find(z => z.h === S.me || z.a === S.me)).filter(Boolean), v = dix.filter(b => { const k = b.h === S.me ? 0 : 1; return b.s[k] > b.s[1 - k]; }).length;
    if (rang < (S.obj?.rang ?? 16) + 6 || v > 3) return;
    const ici = K().cote(K().coach(S)), x = K().libres(S).map(i => [i, K().par(S, i)]).filter(([, k]) => k.salaire <= P9().reste(S) && K().cote(k) >= ici).sort((a, b) => K().cote(b[1]) - K().cote(a[1]))[0];
    if (x) { S.niv.bancAn = S.yr; S.niv.banc = { yr: S.yr, d: S.d, i: x[0], v, rang }; }
  }
  function banc(S) {
    const b = delegue(S, 'per') && S.niv.banc; if (!b || b.yr !== S.yr || S.ph !== 'season' || S.d - b.d > 21 || !K().libres(S).includes(b.i) || S.pers.interim) return null;
    const k = K().par(S, b.i); return { ...b, neuf: k, ancien: K().coach(S), cote: [K().cote(K().coach(S)), K().cote(k)] };
  }
  function changerBanc(S, oui) { const b = banc(S); delete S.niv.banc; if (!b) return null; return oui ? P9().engagerChef(S, b.i) : { ok: true, garde: true }; }

  // Le club-école : il évite les mouvements qui feraient perdre un joueur pour presque rien
  function ecole(S) {
    let n = 0; if (Ca().actif(S)) { while (S.camp.jour < Ca().JOURS && Ca().avancer(S)); Ca().conseil(S); if (Ca().terminer(S).ok) { n++; Pr().note(S, 'Your assistant ran camp and made the final cuts.'); } }
    if (!['season', 'playoffs'].includes(S.ph) || Ca().actif(S)) return n;
    const t = S.me, trop = C().places(S, t) > C().limiteEffectif(S) || C().espace(S, t) < 0, sains = c => Eng.roster(S, t).filter(p => Eng.cat(p) === c && !Eng.absent(S, p)).length, manque = sains('G') < 2 || sains('D') < 6 || sains('F') < 12;
    if (trop || manque ? !fois(S, 'ferme', 1) : !fois(S, 'ferme', 8)) return n;
    const { plan } = F().planifier(S), ok = plan.filter(m => !(m.bas !== null && m.haut !== null && m.risques.length && !trop && !manque));
    if (ok.length) n += F().appliquer(S, ok).filter(x => !x.refus).length;
    const jeunes = F().liste(S, t).filter(p => p.age <= 23 && !p.ato), libre = F().MAX_PRIO - F().liste(S, t).filter(p => p.prio).length;
    if (libre > 0) for (const p of jeunes.filter(p => !p.prio && p.pot > Eng.ovr(p)).sort((a, b) => b.pot - a.pot).slice(0, libre)) if (F().prioriser(S, p.i).ok) n++;
    return n;
  }
  // Le repêchage : les voyages, la semaine de juin et les contrats des espoirs
  function repechage(S) {
    let n = 0; if (S.dep && !S.dep.auto) { S.dep.auto = true; n++; }
    if (Sem().actif(S) && S.semaine?.an !== S.yr && Sem().deleguer(S)) n++; else if (S.ph === 'done' && Sem().enCours(S)) { Sem().auto(S); n++; }
    const cle = S.ph === 'intersaison' ? S.yr * 2 + 1 : ['done', 'repechage'].includes(S.ph) || (S.ph === 'season' && S.r >= S.sched.length * .75) ? S.yr * 2 : 0;
    if (!cle || S.niv.sign === `${S.ph}${cle}`) return n;
    S.niv.sign = `${S.ph}${cle}`;
    for (const p of D().espoirs(S, S.me)) {
      if (p.k?.an > 0 || p.refus) continue;
      const presse = D().finissants(S, S.me).includes(p) && p.pot >= 68, pret = S.ph === 'intersaison' && (Eng.ovr(p) >= 72 || (p.age >= 20 && Eng.ovr(p) >= 58));
      if (!presse && !pret || C().contrats(S, S.me) >= C().MAX_CONTRATS - 3) continue;
      if (p.hes) for (let g = 0; g < 2 && p.hes; g++) Es().convaincre(S, p.i);
      const o = D().options(S, p), ecole = o.includes('ecole'); if (!ecole && !o.includes('equipe') && !o.includes('reste')) continue;
      if (D().signer(S, p.i, S.me, ecole).ok) n++;
    }
    return n;
  }

  /* Tout ce qui attend, réglé d'un coup. Sans effet quand il n'y a rien : on peut l'appeler souvent. */
  const TACHES = { rep: repechage, per: personnel, eco: ecole, tac: tactique, ves: vestiaire, med: medias };
  function tenir(S) {
    if (!S || S.ligue || S.congedie || !S.niv?.v || !S.P || !S.teams) return 0;
    let n = 0; for (const k of Object.keys(TACHES)) if (S.niv.v[k]) n += TACHES[k](S) || 0;
    if (simple(S) && S.ph !== 'intersaison' && In().attente(S).length) { In().auto(S); n++; }
    return n;
  }
  return { NIVEAUX, VOLETS, CONFIE, delegue, niveau, simple, voletDe, tait, confier, poser, tenir, banc, changerBanc, classer };
})();
if (typeof module !== 'undefined') module.exports = Niveaux;
