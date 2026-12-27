/* Fabriqué par outils/anglais.js à partir de src/bilan.js : ne pas modifier ici. */
/* Le bilan de DG : chaque échange, signature et choix au repêchage est noté 1, 3 et 5 ans plus tard. Aucun accès à la page.
   S.dossiers = [{ k: 'ech' | 'sig' | 'rep', yr: première saison qui le juge, v: { 1: 'B', 3: 'A' }, ... }] */
const Bilan = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const C = () => typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
  const Dp = () => typeof Depistage !== 'undefined' ? Depistage : require('./depistage.js');
  const D = () => typeof Repechage !== 'undefined' ? Repechage : require('./draft.js');
  const Cr = () => typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js');
  const Pr = () => typeof News !== 'undefined' ? News : require('./news.js');
  const Ju = () => typeof Jugement !== 'undefined' ? Jugement : require('./jugement.js');
  const ANS = [1, 3, 5], POINTS = { A: 4, B: 3, C: 2, D: 1, E: 0 }, MAX = 160;
  const CHOIX = [1.6, .5, .25, .15, .1, .08, .05];
  const nom = p => `${p.f} ${p.l}`, nieme = n => n === 1 ? '1st' : `${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(n)}`, saison = yr => `${2025 + yr}-${String(26 + yr).slice(-2)}`, ans = n => `${n} yr${n !== 1 ? 's' : ''}`;
  // Une décision prise après les séries compte à partir de la saison suivante
  const depuis = S => S.yr + (['done', 'repechage'].includes(S.ph) ? 1 : 0);
  const age = (S, x) => S.yr - x.yr;

  // Ce que vaut un joueur aujourd'hui : son niveau, plus une part de ce qu'un jeune promet encore
  const niveau = p => p.t === -2 ? 0 : Eng.ovr(p) + (p.age <= 22 ? Math.max(0, (p.pot || 0) - Eng.ovr(p)) * .45 : 0);
  const poids = n => Math.pow(Math.max(0, n - 62) / 10, 1.7);
  const note = (x, seuils) => 'ABCD'[seuils.findIndex(s => x >= s)] || 'E';

  /* ---------- Consigner ---------- */
  function assurer(S) {
    if (S.dossiers) return S.dossiers;
    S.dossiers = [];
    // Une partie commencée avant le bilan : on retrouve les échanges du journal et les joueurs repêchés
    const choix = (id, texte) => id == null ? [] : [[id, texte || 'pick', D().parId(S, id)?.ronde || 3]];
    for (const j of S.journal || []) S.dossiers.push({ k: 'ech', yr: j.yr, de: j.de, d: photo(S, j.donne == null ? [] : [j.donne]), r: photo(S, j.recu == null ? [] : [j.recu]), cd: choix(j.cmId, j.cm), cr: choix(j.clId, j.cl), v: {} });
    for (const p of S.P) if (p.rep?.t === S.me) S.dossiers.push({ k: 'rep', yr: p.rep.an - 2025, i: p.i, rang: p.rep.rang, an: p.rep.an, apres: [], v: {} });
    return S.dossiers;
  }
  // Le niveau du jour, et la dernière saison du contrat : un joueur parti gratuitement ensuite ne compte plus
  const photo = (S, l) => l.map(i => { const p = S.P[i], an = (p.k?.an || 0) + (p.k?.prol?.an || 0); return [i, Math.round(niveau(p)), ...(an ? [depuis(S) + an - 1] : [])]; });
  function ajouter(S, x) { const l = assurer(S); l.push({ ...x, v: {} }); if (l.length > MAX) l.splice(0, l.length - MAX); }
  const vrais = l => (l || []).filter(c => c && c.droit === undefined), espoirsDe = l => (l || []).filter(c => c?.droit !== undefined).map(c => c.droit); // des droits échangés se suivent comme un joueur
  const decrire = (S, l) => vrais(l).map(c => [c.id, D().nomChoix(S, c).replace('Picks', 'pick'), c.ronde]);
  function echange(S, t) {
    assurer(S);
    ajouter(S, { k: 'ech', yr: depuis(S), de: t.de, d: photo(S, [...(t.donnes || []).map(p => p.i), ...espoirsDe(t.choixDonnes)]), r: photo(S, [...(t.recus || []).map(p => p.i), ...espoirsDe(t.choixRecus)]), cd: decrire(S, t.choixDonnes), cr: decrire(S, t.choixRecus) });
  }
  function signature(S, i) {
    const p = S.P[i], k = p.k.prol || p.k;
    ajouter(S, { k: 'sig', yr: depuis(S), i, sal: k.sal, an: k.an });
  }
  // À la fermeture du repêchage : mes choix, l'avis de chaque dépisteur et les cinq joueurs partis juste après
  function repechage(S) {
    const faits = S.rep?.faits || [], Dr = D();
    faits.forEach((f, n) => {
      if (f.t !== S.me) return;
      const apres = []; for (const y of faits.slice(n + 1)) { if (y.t !== S.me) apres.push(y.i); if (apres.length === 5) break; }
      ajouter(S, { k: 'rep', yr: depuis(S), i: f.i, rang: f.n, an: S.P[f.i].rep?.an, apres, avis: Dr.rapport(S, S.P[f.i]).avis.map(a => [a.nom, Math.round(a.vu)]) });
    });
    Dr.classer(S, faits.filter(f => f.t === S.me).map(f => S.P[f.i]));
  }

  /* ---------- Juger ---------- */
  // Un joueur que j'ai ensuite échangé garde la valeur qu'il avait ce jour-là
  function valeurRecue(S, x, [i, avant]) {
    const p = S.P[i], l = S.dossiers, suite = l.slice(l.indexOf(x) + 1).find(y => y.k === 'ech' && y.d.some(z => z[0] === i));
    const chez = p.t === S.me || (p.t === -4 && p.ferme === S.me) || p.t <= -2 && p.t !== -4;
    return (suite ? poids(suite.d.find(z => z[0] === i)[1]) : chez ? poids(niveau(p)) * paye(S, p) : 0) + service(S, x, p, avant, true);
  }
  // Un contrat bien trop cher enlève de la valeur, comme à la table d'échange
  const paye = (S, p) => p.k?.an > 1 && p.k.sal > C().marche(S, p) * 1.2 ? .65 : 1;
  // Parti ailleurs une fois son contrat fini : l'autre club ne l'a pas gardé non plus
  const valeurCedee = (S, x, [i, avant, fin]) => { const p = S.P[i], perdu = fin && S.yr > fin && p.t !== x.de && !(p.t === -4 && p.ferme === x.de); return (perdu ? 0 : poids(niveau(p)) * paye(S, p)) + service(S, x, p, avant, false); };
  // Les saisons déjà jouées comptent aussi : un vétéran qui aide deux ans n'a pas rien donné
  const service = (S, x, p, avant, mien) => (p.car || []).filter(c => +c.an.slice(0, 4) - 2025 >= x.yr && c.s?.[0] >= 20 && (!mien || c.t === S.me)).length * poids(avant) * .2;
  const valeurChoix = (S, [id, , ronde]) => { const i = S.arbre?.[id]; return i != null ? poids(niveau(S.P[i])) : CHOIX[(ronde || 3) - 1] || .05; };
  function jugerEchange(S, x) {
    const recu = Ju().paquet([...x.r.map(y => valeurRecue(S, x, y)), ...x.cr.map(y => valeurChoix(S, y))]), cede = Ju().paquet([...x.d.map(y => valeurCedee(S, x, y)), ...x.cd.map(y => valeurChoix(S, y))]);
    const coupes = (S.hist || []).filter(h => h.ct === S.me && h.yr >= x.yr).length;
    const part = (recu + .3) / (recu + cede + .6) + Math.min(.08, coupes * .05);
    const n = note(part, [.6, .53, .46, .38]);
    const mots = { A: 'You won this trade.', B: 'Slight edge to you.', C: 'Nobody really won.', D: 'Slight edge to them.', E: `${S.teams[x.de].city} won this trade.` };
    return { n, texte: `${mots[n]}${coupes ? ` ${coupes > 1 ? `${coupes} Cups` : 'One Cup'} since.` : ''}` };
  }
  // La note du bilan pour un échange retrouvé par ses joueurs ; null si le dossier n'existe pas
  function noteEchange(S, { de, recu, donne }) {
    if (!recu.length && !donne.length) return null;
    const x = (S.dossiers || []).slice().reverse().find(y => y.k === 'ech' && y.de === de && recu.every(i => y.r.some(z => z[0] === i)) && donne.every(i => y.d.some(z => z[0] === i)));
    return x ? jugerEchange(S, x).n : null;
  }
  function jugerSignature(S, x) {
    const p = S.P[x.i], k = p.k?.prol || p.k;
    if (p.t === -2) return { n: 'E', texte: `Retired before the end of his ${ans(x.an)} contract.` };
    const m = C().marche(S, p) || x.sal, r = m / x.sal;
    const n = note(r, [1.15, .98, .84, .68]), M = v => `$${(v / 1000).toFixed(1)}M`;
    return { n, texte: `Paid ${M(x.sal)}, he’s worth ${M(m)} today.${p.t !== S.me && k ? ' He no longer plays here.' : ''}` };
  }
  function jugerChoix(S, x) {
    const p = S.P[x.i], moi = niveau(p), rang = 1 + S.P.filter(q => q !== p && q.rep?.an === x.an && niveau(q) > moi).length;
    const q = (rang + 2) / (x.rang + 2), n = x.rang <= 3 && rang <= x.rang ? 'A' : q <= .45 ? 'A' : q <= .95 || rang <= x.rang ? 'B' : q <= 1.5 ? 'C' : q <= 2.3 ? 'D' : 'E';
    const passe = (x.apres || []).map(i => S.P[i]).filter(y => niveau(y) >= moi + 4).sort((a, b) => niveau(b) - niveau(a))[0];
    return { n, rang, passe: passe?.i, texte: `Picked ${nieme(x.rang)}. If they did it over today, he’d go ${nieme(rang)}.${passe ? ` You passed on ${nom(passe)}.` : ''}` };
  }
  const juger = (S, x) => (x.k === 'ech' ? jugerEchange : x.k === 'sig' ? jugerSignature : jugerChoix)(S, x);
  // Le verdict change encore tant que le contrat court ; après, le dernier reste
  const clos = (S, x) => x.k === 'sig' && age(S, x) >= x.an;
  const sujet = (S, x) => x.k === 'ech' ? `Trade with ${S.teams[x.de].city}` : nom(S.P[x.i]);

  /* ---------- Chaque été ---------- */
  function annuel(S) {
    const vus = [];
    for (const x of assurer(S)) {
      const a = age(S, x);
      if (!ANS.includes(a) || x.v[a] || (x.k === 'sig' && a > x.an)) continue;
      const j = juger(S, x); x.v[a] = j.n; x.mot = j.texte;
      if (x.k !== 'rep' || x.rang <= 64 || j.n === 'A') vus.push({ x, a, j });
    }
    if (!vus.length) return null;
    // Trois ans plus tard, le verdict compte : la ligue s'en souvient
    const delta = vus.filter(v => v.a === 3 || (v.x.k === 'sig' && v.a === 1)).reduce((t, v) => t + { A: 1, B: .3, C: 0, D: -.4, E: -1 }[v.j.n], 0);
    if (Math.abs(delta) >= .3) Eng.noterDg(S, Math.round(Math.max(-3, Math.min(3, delta)) * 10) / 10, 'Review of your past decisions');
    for (const v of vus.filter(v => v.x.k === 'ech' && v.a === 3).slice(0, 2)) {
      const l = (js, cs) => [...js.map(([i]) => nom(S.P[i])), ...cs.map(c => c[1])].join(', ') || 'rien';
      Pr().publier(S, { genre: 'Looking back', titre: `Three years later: the trade with ${S.teams[v.x.de].city}`, corps: [v.j.texte.replace('You won this trade.', `${S.teams[S.me].city} won this trade.`).replace('for you', `for ${S.teams[S.me].city}`).replace('for them', `for ${S.teams[v.x.de].city}`), `Received: ${l(v.x.r, v.x.cr)}.`, `Given up: ${l(v.x.d, v.x.cd)}.`] });
    }
    const tri = vus.slice().sort((p, q) => Math.abs(POINTS[q.j.n] - 2) - Math.abs(POINTS[p.j.n] - 2) || q.a - p.a), g = global(S);
    const corps = [`${vus.length} decision${vus.length !== 1 ? 's' : ''} to review this summer. Your overall grade: ${g.n}.`, ...tri.slice(0, 4).map(v => `${sujet(S, v.x)}, ${ans(v.a)} later: ${v.j.n}. ${v.j.texte}`)];
    Cr().avis(S, `bilan:${S.yr}`, 'Your decisions, in hindsight', corps, undefined, { bilan: true });
    return vus;
  }

  /* ---------- Lire ---------- */
  const TITRES = { ech: 'Trades', sig: 'Signings', rep: 'Draft' };
  // Une ligne par décision, la plus récente en premier ; « now » est le verdict du jour, null avant une saison complète
  function lignes(S, k) {
    return assurer(S).filter(x => x.k === k).slice().reverse().map(x => {
      const pret = age(S, x) >= 1, j = !pret ? null : clos(S, x) && x.mot ? { n: dernier(x), texte: x.mot } : juger(S, x);
      return { x, titre: sujet(S, x), saison: k === 'rep' ? String(x.an) : saison(x.yr), now: j?.n || null, texte: j ? j.texte : 'Too early to judge: it takes a full season.', passe: j?.passe };
    });
  }
  const dernier = x => x.v[5] || x.v[3] || x.v[1];
  function moyenne(l) {
    const notes = l.filter(y => y.now).map(y => [POINTS[y.now], y.x.k === 'rep' && y.x.rang > 64 ? .4 : 1]), t = notes.reduce((s, y) => s + y[1], 0);
    return t ? { v: notes.reduce((s, [p, w]) => s + p * w, 0) / t, nb: notes.length } : null;
  }
  const lettre = v => note(v, [3.2, 2.5, 1.7, .9]);
  function global(S) {
    const par = Object.keys(TITRES).map(k => { const m = moyenne(lignes(S, k)); return { k, titre: TITRES[k], n: m ? lettre(m.v) : null, v: m?.v, nb: m?.nb || 0 }; }), avec = par.filter(x => x.n);
    return { n: avec.length ? lettre(avec.reduce((t, x) => t + x.v, 0) / avec.length) : '—', par };
  }
  // Qui voit juste : l'avis du jour du repêchage contre ce que le joueur est devenu
  function depisteurs(S) {
    if (S.scouts?.length) return S.scouts.map(s => { const [justes, vus] = Dp().palmares(s); return { nom: s.nom, id: s.id, justes, vus, actif: true }; }).sort((a, b) => b.justes / b.vus - a.justes / a.vus || b.vus - a.vus);
    const f = {};
    for (const x of assurer(S)) if (x.k === 'rep' && x.avis && age(S, x) >= 1) { const p = S.P[x.i], vrai = Math.max(p.pot || 0, Eng.ovr(p)); for (const [n, vu] of x.avis) { const y = f[n] ||= { nom: n, vus: 0, justes: 0 }; y.vus++; if (Math.abs(vu - vrai) <= 3) y.justes++; } }
    return Object.values(f).map(y => ({ ...y, actif: (S.scouts || []).some(s => s.nom === y.nom) })).sort((a, b) => b.justes / b.vus - a.justes / a.vus || b.vus - a.vus);
  }
  return { ANS, TITRES, noteEchange, assurer, echange, signature, repechage, juger, annuel, lignes, global, depisteurs, saison, niveau };
})();
if (typeof module !== 'undefined') module.exports = Bilan;
