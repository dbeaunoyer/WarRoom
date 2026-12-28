/* Fabriqué par outils/anglais.js à partir de src/conseiller.js : ne pas modifier ici. */
/* Le DG adjoint lit une offre d'échange et dit ce qu'il ferait, en deux phrases.
   Chaque argument cite un fait vrai du jeu ; c'est le poids qu'il lui donne qui peut le tromper : il a son penchant,
   et il évalue la valeur à l'œil. Même offre, même avis : rien ne se tire au hasard à l'affichage. Aucun accès à la page. */
const Conseiller = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const D = typeof Repechage !== 'undefined' ? Repechage : require('./draft.js');
  const C = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
  const T = typeof Trade !== 'undefined' ? Trade : require('./trade.js');
  const borne = (x, a, b) => Math.max(a, Math.min(b, x));
  // Un nombre stable entre 0 et 1, tiré d'un texte
  const alea = t => { let h = 2166136261; for (const c of String(t)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; h = Math.imul(h, 3266489917); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const normale = t => Math.sqrt(-2 * Math.log(Math.max(1e-9, alea(t + 'a')))) * Math.cos(2 * Math.PI * alea(t + 'b'));
  const M = x => ((v,u)=>(v=''+v)[0]==='-'||v[0]==='−'?v[0]+'$'+v.slice(1)+u:'$'+v+u)((x / 1000).toFixed(3).replace(/\.?0+$/, ''),'M');
  const ord = n => n === 1 ? '1st' : (v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(n), ans = n => n > 1 ? `${((n,m)=>n+" "+(+n===1?m:m+"s"))(n,'year')}` : 'a year';

  /* Son penchant, le même toute la partie : ce qu'il surestime un peu. Rien ne l'annonce ; on l'apprend à le lire. */
  const PENCHANTS = [{ avenir: 1.5, present: .75 }, { present: 1.4, avenir: .7 }, { contrat: 1.5, chimie: .6 }, { chimie: 1.8, forme: 1.4 }, { valeur: 1.35, besoin: .75 }];
  const penchant = S => PENCHANTS[Math.floor(alea(`${S.gid || ''}${S.teams[S.me].city}:adj`) * PENCHANTS.length)];

  /* ---------- L'alignement, position par position ---------- */
  const poste = p => p.p === 'C' ? 'C' : p.p === 'D' ? 'D' : p.p === 'G' ? 'G' : 'A';
  // Combien d'hommes comptent à chaque position, et combien ils pèsent
  const PLACES = { C: [1.3, 1.1, .7, .4], A: [1, 1, .85, .85, .5, .5, .3, .3], D: [1, 1, .8, .8, .4, .4], G: [3.4, .6] };
  const AU = { C: 'at center', A: 'on the wing', D: 'on defense', G: 'in front of the net' };
  const parPoste = l => { const g = { C: [], A: [], D: [], G: [] }; l.forEach(p => g[poste(p)].push(p)); for (const k in g) g[k].sort((a, b) => Eng.ovr(b) - Eng.ovr(a)); return g; };
  const force = (l, k) => PLACES[k].reduce((s, w, n) => s + w * (l[n] ? Eng.ovr(l[n]) : 55), 0);
  // Le rang de mon club dans la ligue à une position, avec l'effectif donné
  const rangA = (S, k, effectif) => { const f = force(parPoste(effectif)[k], k); return 1 + S.teams.filter(t => t.id !== S.me && force(parPoste(Eng.roster(S, t.id))[k], k) > f).length; };

  /* ---------- Les arguments ----------
     w : poids, positif pour accepter ; t : l'argument, une proposition complète ; si : ce qui le ferait changer d'idée */
  function arguments_(S, o) {
    const lot = o.lot || { miens: o.veut != null ? [o.veut] : [], leurs: o.donne != null ? [o.donne] : [], cm: o.cm != null ? [o.cm] : [], cl: o.cl != null ? [o.cl] : [] };
    const tri = l => l.map(i => S.P[i]).filter(Boolean).sort((a, b) => T.valeur(b, S) - T.valeur(a, S));
    const mi = tri(lot.miens), le = tri(lot.leurs), ch = l => l.map(id => D.parId(S, id)).filter(Boolean), cm = ch(lot.cm), cl = ch(lot.cl), a = mi[0], b = le[0], out = [];
    const nom = p => a && b && a.l === b.l ? `${p.f} ${p.l}` : p.l, choix = c => c.droit !== undefined ? `prospect ${S.P[c.droit].f} ${S.P[c.droit].l}` : D.nomChoix(S, c).replace(/^20/, 'a 20').replace(/ \(conditional\)/, '');
    const que = n => /^[aeiouyàâéèêëîïôöùûüø]/i.test(n) ? `than ${n}` : `than ${n}`;
    const plus = (genre, w, t, si) => { if (Math.abs(w) >= .15 || genre === 'valeur') out.push({ genre, w, t, si }); };
    const saison = S.ph === 'season', plan = T.situation(S, S.me), rangLigue = Eng.table(S).findIndex(x => x.t === S.me) + 1, tard = saison && S.r >= 12;

    // La valeur sur le marché
    // Contre-offre à plusieurs morceaux : deux joueurs moyens ne valent pas la somme des deux, et tout DG prend sa marge.
    // Il la compare donc au prix courant, pas à une addition
    const paquet = o.contre && o.lot, PRIME = .3;
    const vaut = (l, c) => [...l.map(p => T.valeur(p, S) * T.absence(S, p)), ...c.map(x => D.valeur(S, x))].sort((x, y) => y - x).reduce((s, v, n) => s + v * (paquet || l.length + c.length > 2 ? Math.max(.35, .75 ** n) : 1), 0), sort = vaut(mi, cm), entre = vaut(le, cl), ecart = (entre - sort) / Math.max(1, (entre + sort) / 2) + (paquet ? PRIME : 0);
    const vu = ecart + .07 * normale(`${S.gid || ''}:${S.yr}:${o.id}:v`);
    // Le prix, avec le fait qui l'explique : l'écart de cote, le choix ajouté, ou le salaire à cote égale
    const dc = a && b ? Eng.ovr(b) - Eng.ovr(a) : 0, ds = a?.k?.an && b?.k?.an ? C.coup(b) - C.coup(a) : 0, pts = n => `${n} point${n !== 1 ? 's' : ''}`;
    const prix = () => {
      if (a && b && vu < -.05 && dc <= -3) return cl.length ? `${choix(cl[0])} doesn’t make up for the ${pts(-dc)} of rating between ${nom(a)} and ${nom(b)}` : `${nom(b)} is rated ${pts(-dc)} lower ${que(nom(a))}`;
      if (a && b && vu > .05 && dc >= 3) return `${nom(b)} is rated ${pts(dc)} higher ${que(nom(a))}`;
      if (a && b && vu > .05 && dc < 0 && cl.length) return `${choix(cl[0])} makes up ${vu > .2 ? 'more than ' : ''}for the gap between ${nom(a)} and ${nom(b)}`;
      if (a && b && Math.abs(dc) <= 2 && Math.abs(ds) >= 500 && ds * vu < 0) return `${dc ? 'at a nearly equal rating' : 'at an equal rating'}, ${nom(b)} costs ${M(Math.abs(ds))} ${ds > 0 ? 'more' : 'less'}`;
      if (a && !b && cl.length && vu < -.05) return `${choix(cl[0])} isn’t much for a player rated ${Eng.ovr(a)}`;
      if (a && b && vu > .05 && Math.abs(dc) <= 2 && a.age - b.age >= 2) return `${dc ? 'at a nearly equal rating' : 'at an equal rating'}, ${nom(b)} is ${((n,m)=>n+" "+(+n===1?m:m+"s"))(a.age - b.age,'year')} younger`;
      if (a && b && vu > .12) return `${nom(b)} is worth more ${que(nom(a))} on the market`;
      return vu < -.14 ? 'on the market, we’re worth more than that' : vu < 0 ? 'the offer is a little short' : vu > .12 ? 'on the market, we come out ahead' : 'the price is right';
    };
    plus('valeur', borne(vu * 12, -4, 4), prix(), vu < 0 ? 'unless they add something' : null);

    // Les besoins : ce que l'alignement gagne ou perd, position par position
    const eff = Eng.roster(S, S.me), apres = eff.filter(p => !mi.includes(p)).concat(le), av = parPoste(eff), ap = parPoste(apres);
    for (const k of ['C', 'A', 'D', 'G']) {
      const d = force(ap[k], k) - force(av[k], k); if (Math.abs(d) < 1.2) continue;
      const w = borne(d * .17, -3.2, 3.2);
      if (d < 0) {
        const p = mi.find(p => poste(p) === k) || a, n = av[k].indexOf(p), rel = ap[k][n], r1 = rangA(S, k, eff), r2 = rangA(S, k, apres);
        const quoi = { C: ['first center', 'second center', 'third center'], A: ['best winger', 'second winger', 'third winger'], D: ['best defenseman', 'second defenseman', 'third defenseman'], G: ['number one goalie', 'backup goalie'] }[k][n];
        const t = quoi && rel && !le.includes(rel) && Eng.ovr(p) - Eng.ovr(rel) >= 3 ? `${nom(p)} is your ${quoi} and the next in line is ${rel.l === p.l ? `${rel.f} ${rel.l}` : rel.l}, at ${Eng.ovr(rel)}` : r2 > r1 + 1 ? `we’d go from ${ord(r1)} to ${ord(r2)} in the league ${AU[k]}` : `we lose depth ${AU[k]}`;
        plus('besoin', w * (r1 >= 20 ? 1.25 : 1), t, k === 'G' ? 'unless you already have another goalie in mind' : `unless you already have someone in mind ${AU[k]}`);
      } else {
        const p = le.find(p => poste(p) === k) || b, r1 = rangA(S, k, eff), r2 = rangA(S, k, apres), n = ap[k].indexOf(p);
        const place = k === 'G' ? (n ? 'would support your starter' : 'would be your number one') : k === 'D' ? (n < 2 ? 'would play on your top pair' : n < 4 ? 'would crack your top 4' : null) : k === 'C' ? (n < 1 ? 'would be your first center' : n < 2 ? 'would be your second center' : null) : n < 6 ? 'would crack your top 6' : null;
        plus('besoin', w * (r1 >= 20 ? 1.35 : r1 <= 8 ? .75 : 1), r1 >= 20 && r2 < r1 ? `we’re ${ord(r1)} in the league ${AU[k]} and ${nom(p)} helps us there` : place ? `${nom(p)} ${place}` : `we get stronger ${AU[k]}`, null);
      }
    }

    // Il arrive là où on est déjà bien garnis, ou là où ça presse sans rien régler
    if (b) {
      const k = poste(b), r = rangA(S, k, eff), d = force(ap[k], k) - force(av[k], k);
      if (r <= 8 && (!a || poste(a) !== k)) plus('surplus', -.7, `we’re already ${ord(r)} in the league ${AU[k]}, that’s not where it’s urgent`, null);
      else if (r >= 22 && Math.abs(d) < 1.2) plus('surplus', -.45, `we’re ${ord(r)} in the league ${AU[k]} and this fixes nothing`, null);
    }

    // Aujourd'hui contre demain, selon l'état du club
    const jeune = p => p.age <= 24 && (p.pot || 0) - Eng.ovr(p) >= 4, relR = cl.filter(c => c.ronde <= 2).length - cm.filter(c => c.ronde <= 2).length;
    const demain = (le.filter(jeune).length - mi.filter(jeune).length) * 1.1 + relR * .9 + (a && b ? borne((a.age - b.age) * .13, -1.2, 1.2) : 0);
    const f = plan === 'vendeur' ? 1.5 : plan === 'acheteur' ? .6 : 1, j = [...le, ...mi].find(jeune);
    if (Math.abs(demain) >= .3) {
      const mieux = demain > 0, c = (mieux ? cl : cm).find(c => c.ronde <= 2), y = (mieux ? le : mi).find(jeune);
      const t = c && !(y && mieux) ? (mieux ? `${choix(c)} feeds the pipeline` : `giving up ${choix(c)} mortgages the pipeline`) : y ? (mieux ? `${nom(y)} is ${y.age} and he isn’t done improving` : `${nom(y)} is ${y.age} and his best hockey is ahead of him`) : mieux ? `we get ${ans(a.age - b.age)} younger` : `we get ${ans(b.age - a.age)} older`;
      plus('avenir', demain * f, tard && plan === 'vendeur' && mieux && !y ? `${t}, and in ${ord(rangLigue)} place, that’s what we need` : t, mieux ? null : plan === 'acheteur' ? 'unless you’re going all in this year' : null);
    }
    const deltaNow = ['C', 'A', 'D', 'G'].reduce((s, k) => s + force(ap[k], k) - force(av[k], k), 0);
    if (tard && plan === 'acheteur' && Math.abs(deltaNow) > 3) plus('present', borne(deltaNow * .09, -1.6, 1.6), deltaNow > 0 ? `we’re ${ord(rangLigue)} and this makes us better right away` : `we’re ${ord(rangLigue)}, it’s no time to get weaker`, null);

    // Les contrats
    // Un joueur avec restriction en fin de contrat ne part pas pour rien : le club garde ses droits
    const loc = p => p.k?.an === 1 && !p.k.prol && C.statut(p) === 'UFA', bou = p => T.boulet(S, p);
    if (a && loc(a) && !(b && loc(b))) plus('contrat', (plan === 'vendeur' ? 1.7 : plan === 'acheteur' ? .5 : 1) * (Eng.ovr(a) >= 72 ? 1 : .5), b && b.k?.an > 1 ? `${nom(a)} is at the end of his contract and ${nom(b)} has ${ans(b.k.an)} left` : `${nom(a)} is at the end of his contract and could leave for nothing`, `especially if you don’t plan to keep ${nom(a)}`);
    if (b && loc(b) && !(a && loc(a))) plus('contrat', (plan === 'acheteur' ? -.5 : -1.5) * (Eng.ovr(b) >= 72 ? 1 : .6), `${nom(b)} has only a year left on his contract and nothing says he’d stay`, `unless you’re sure you can extend ${nom(b)}`);
    const bb = le.reduce((s, p) => s + bou(p), 0), ba = mi.reduce((s, p) => s + bou(p), 0), lourd = x => x.slice().sort((p, q) => bou(q) - bou(p))[0];
    if (bb > .3) plus('contrat', -borne(bb * .8, .4, 3), `${nom(lourd(le))} makes ${M(C.coup(lourd(le)))} for ${ans(lourd(le).k.an)}, that’s too much for what he gives`, 'unless they keep part of the salary');
    if (ba > .3) plus('contrat', borne(ba * .8, .4, 3), `we get rid of ${nom(lourd(mi))}’s ${M(C.coup(lourd(mi)))} contract`, null);
    const cap = le.reduce((s, p) => s + (p.k?.an ? C.coup(p) : 0), 0) - mi.reduce((s, p) => s + (p.k?.an ? C.coup(p) : 0), 0), libre = C.espace(S, S.me);
    if (Math.abs(cap) >= 1000 && (libre < 6000 || Math.abs(cap) >= 2500)) plus('contrat', borne(-cap / 1000 * (libre < 6000 ? .28 : .12), -1.4, 1.4), cap > 0 ? `it adds ${M(cap)} to the payroll and we’d have ${M(Math.max(0, libre - cap))} left` : `it frees up ${M(-cap)} under the cap`, null);

    // La forme : la production vient-elle des chances, ou de la chance ?
    const chance = p => { const v = p.av?.s; return saison && p.p !== 'G' && p.s[0] >= 15 && v?.length === 5 ? p.s[1] - v[4] : 0; };
    for (const [p, sens] of [[a, 1], [b, -1]]) if (p) {
      const x = chance(p); if (Math.abs(x) < 3) continue;
      plus('forme', sens * borne(x * .22, -1.4, 1.4), x > 0 ? `${nom(p)} has ${((n,m)=>n+" "+(+n===1?m:m+"s"))(p.s[1],'goal')}, but his chances were worth more like ${Math.round(p.s[1] - x)}` : `${nom(p)} has only ${p.s[1]} goal${p.s[1] !== 1 ? 's' : ''}, but his chances were worth ${Math.round(p.s[1] - x)}`, null);
    }
    // La santé
    const mal = le.filter(p => p.inj >= 7).sort((p, q) => q.inj - p.inj)[0], mm = mi.filter(p => p.inj >= 21)[0];
    if (mal) plus('sante', -borne(mal.inj * .03, .5, 2.4), `${nom(mal)} is out for another ${Eng.duree(mal.inj)}`, null);
    if (mm) plus('sante', .7, `${nom(mm)} is out for another ${Eng.duree(mm.inj)}`, null);
    // Le vestiaire
    const duo = mi.flatMap(p => Eng.liens(S, p.i).filter(l => l.duo && !l.riv && S.P[l.j]?.t === S.me && !lot.miens.includes(l.j)).map(l => [p, S.P[l.j]]))[0], riv = le.flatMap(p => Eng.liens(S, p.i).filter(l => l.riv && S.P[l.j]?.t === S.me && !lot.miens.includes(l.j)).map(l => [p, S.P[l.j]]))[0], dem = mi.find(p => p.demande);
    if (duo) plus('chimie', -.8, `you would break the chemistry between ${nom(duo[0])} and your player ${duo[1].l}`, null);
    if (riv) plus('chimie', -.7, `${nom(riv[0])} and your player ${riv[1].l} can’t stand each other`, null);
    if (dem) plus('chimie', 1.3, `${nom(dem)} wants out and his price will only drop`, null);
    if (o.de >> 3 === S.me >> 3) plus('rival', -.45, `we’d be helping ${S.teams[o.de].city}, a division rival`, null);
    return { l: out, vrai: ecart, calme: Math.abs(deltaNow) < 1.5 };
  }

  /* ---------- Le verdict ---------- */
  const DIT = {
    2: ['If I were you, I’d accept', 'I’d say yes', 'Me, I sign that'],
    1: ['I’d lean toward yes', 'I’d accept it, without jumping for joy', 'I’d be more for it'],
    0: ['I’m really torn', 'Honestly, you can argue both sides', 'I wouldn’t blame you for a yes or a no'],
    '-1': ['I’d lean toward no', 'I’d pass', 'I’d be more against it'],
    '-2': ['I’d decline', 'I’d say no', 'I wouldn’t make that trade'],
    c: ['I wouldn’t say no right away: counter and ask for a little extra', 'There’s something there, but I’d ask for one more pick', 'I’d negotiate before answering, a piece is missing']
  };
  const note = (l, biais = {}) => l.reduce((s, x) => s + x.w * (biais[x.genre] ?? 1), 0);
  const palier = n => n >= 3 ? 2 : n >= 1 ? 1 : n > -1 ? 0 : n > -3 ? -1 : -2;
  const maj = t => t[0].toUpperCase() + t.slice(1);
  function avis(S, o) {
    const { l, vrai, calme } = arguments_(S, o); if (!l.length) return null;
    const cle = `${S.gid || ''}:${S.yr}:${o.id}`, b = penchant(S), choisir = (t, k) => t[Math.floor(alea(cle + k) * t.length)];
    const poids = l.map(x => ({ ...x, w: x.w * (b[x.genre] ?? 1) })).sort((x, y) => Math.abs(y.w) - Math.abs(x.w)), n = poids.reduce((s, x) => s + x.w, 0) + .55 * normale(cle + 'n'), v = palier(n);
    // Il explique d'abord ce qui l'a convaincu, puis ce qui le retient ; deux arguments jamais du même genre
    const sens = v ? Math.sign(v) : Math.sign(poids[0].w), pour = poids.filter(x => x.w * sens > 0), contre = poids.filter(x => x.w * sens < 0 && Math.abs(x.w) >= .3);
    const court = poids.find(x => x.genre === 'valeur' && x.w < 0), nego = !o.contre && !o.lot && court && n > -2.6 && n < .4 && -court.w > .8;
    // Un « prix correct » n'ouvre jamais l'analyse s'il a mieux à dire ; pour négocier, le prix passe en premier
    const fade = x => /^le prix est correct$|^l’offre est un peu courte$|^sur le marché/.test(x.t), mieux = t => t.find(x => !fade(x)) || t[0];
    const un = nego ? court : mieux(pour) || poids[0], deux = nego ? mieux(poids.filter(x => x.w >= .3)) : mieux(contre), renfort = pour.find(x => x !== un && x.genre !== un.genre);
    // Le même joueur deux fois de suite : « il », pas son nom
    const tete = t => t.match(/^(\S+) (?:a |n’a |est |serait |entrerait |jouerait )/)?.[1], suite = x => tete(x.t) && tete(x.t) === tete(un.t) ? x.t.replace(/^\S+/, 'he') : x.t;
    let p1;
    if (deux && deux !== un) p1 = `${maj(un.t)}${choisir(['. However, ', '. On the other hand, ', '. That said, '], 'l')}${suite(deux)}.`;
    else p1 = renfort ? `${maj(un.t)}, and ${suite(renfort)}.` : `${maj(un.t)}${calme ? ', and it changes almost nothing in the lineup' : ''}.`;
    // La condition doit pouvoir renverser son verdict : elle vient de l'argument le plus lourd de ce côté
    const cond = v < 0 ? un.si && !un.si.startsWith('especially') ? un.si : null : v > 0 && v < 2 ? un.si?.startsWith('especially') ? un.si : null : null;
    const p2 = nego ? choisir(DIT.c, 'c') : `${choisir(DIT[v], 'd')}${cond ? `, ${cond}` : ''}`;
    // « Par contre » coupe déjà en deux : on garde deux phrases en tout
    return { texte: [p1.replace('. However, ', '; however, ').replace('. On the other hand, ', '; on the other hand, ').replace('. That said, ', '; that said, '), `${p2}.`], verdict: nego ? 'nego' : v, n, vrai, arguments: poids };
  }
  // Sans penchant ni flou : sert aux tests à mesurer à quelle fréquence il se trompe
  const froid = (S, o) => palier(arguments_(S, o).l.reduce((s, x) => s + (x.genre === 'valeur' ? borne(arguments_(S, o).vrai * 12, -4, 4) : x.w), 0));

  return { avis, froid, PENCHANTS, DIT };
})();
if (typeof module !== 'undefined') module.exports = Conseiller;
