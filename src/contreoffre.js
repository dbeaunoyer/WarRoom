/* La contre-offre : quand un DG de l'ordinateur refuse, il répond avec sa version de l'échange.
   Sa version est toujours une entente que le jugement de trade.js accepte. Aucun hasard dans les prix. Aucun accès à la page. */
const ContreOffre = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const D = typeof Repechage !== 'undefined' ? Repechage : require('./draft.js');
  const Presse = typeof News !== 'undefined' ? News : require('./news.js');
  const Tr = () => typeof Trade !== 'undefined' ? Trade : require('./trade.js');
  const DG = () => typeof Carriere !== 'undefined' ? Carriere : require('./carriere.js');
  const JOURS = 7, BAISSES = 2, ESSAIS = 70, TROP = 1.18;
  const de = v => /^[aeiouyéèêîôh]/i.test(v) ? `d’${v}` : `de ${v}`;
  const liste = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l.at(-1)}` : l[0];

  /* ---------- Ses phrases ---------- */
  const GARDE = ['{x}, je n’ai pas de place pour {lui}. Garde-{le}.', '{x} ne jouerai{t} pas ici. On laisse faire.', 'Tu peux garder {x}, ça ne règle rien pour nous.', 'J’enlève {x} de l’affaire : mon entraîneur ne saurait pas quoi en faire.', 'Pour {x}, je passe. J’ai déjà ce qu’il faut en bas.', 'Oublie {x}, ça me coûterait une place pour rien.'];
  const VEUT = {
    patient: ['Il me faut {a}. À ce prix-là, {c} est à toi.', 'Mets {a} et je signe. Pas avant.', 'Mon prix pour {c}, c’est {a} de plus.', 'Je ne donne rien : {a}, et on ferme le dossier.'],
    impulsif: ['Allez, donne-moi {a} et on se serre la main tout de suite.', 'J’ai un bon feeling : {a}, et {c} fait ses valises.', 'Lance {a} dans le paquet et c’est réglé avant le souper.', 'Tu ajoutes {a}, je dis oui, on n’en parle plus.'],
    veterans: ['Je veux gagner cette année. Avec {a}, je te laisse {c}.', 'Donne-moi {a} et on a tous les deux ce qu’on cherche.', 'Je perds {c}, il faut que je me replace : {a}.', 'Avec {a}, je peux vendre ça à mon propriétaire.'],
    batisseur: ['Je bâtis pour plus tard. {A}, et {c} est à toi.', 'Ce qui m’intéresse, c’est {a}. Le reste suit.', 'Avec {a}, je peux laisser partir {c}.', 'Pense à long terme avec moi : {a}, et on conclut.'],
    prudent: ['J’ai refait les calculs. Il manque {a}.', 'Pour que ça balance dans mes livres, il me faut {a}.', 'Sur papier, il manque {a}. Ajoute ça et je signe.', 'Selon mes chiffres, il manque {a} pour {c}.'],
  };
  const RENDS = ['Tu peux garder {x}, je ne veux pas te vider.', 'Et je te laisse {x} : ça ferait trop.', 'Garde {x}, on sera quittes.', 'Pas besoin de {x} pour ça.'];
  const TELQUEL = ['Laisse ça de côté et {c} est à toi.', 'Le reste me va. On ferme ça là-dessus.', 'Sans ça, tu as mon oui pour {c}.', 'Gardons ça simple : le reste, je le prends.'];
  const AUTRE = ['{v} ne part pas pour ça. Mais si tu cherches {poste}, on peut parler de {c}.', 'Pour {v}, on est dans deux mondes. {c}, par contre, je t’écoute.', '{v}, c’est non. Regarde plutôt {c} : à ce prix-là, il est disponible.', 'Tu vises trop haut avec {v}. {c} pourrait faire ton affaire.', 'Je garde {v}. Pour {c}, par contre, ma porte est ouverte.', 'On ne me sort pas {v} comme ça. Je te propose {c} à la place.'];
  const AUSSI = ['Ajoute {a} et c’est fait.', 'Avec {a}, on s’entend.', 'Il faudrait {a} pour finir.'];
  const DOUX = ['On se connaît, je ne tournerai pas autour du pot.', 'Avec toi, je vais droit au but.', 'Je te donne mon vrai prix, comme d’habitude.'];
  const RETOUR = ['Tu t’es rapproché, je fais un bout de chemin aussi.', 'C’est mieux. Voici mon dernier prix.', 'On avance. Je baisse un peu, mais je m’arrête là.'];
  const RECUL = ['Mon prix n’a pas bougé.', 'Ce n’est pas mieux que tantôt. Je répète.', 'Je te redis la même chose que la dernière fois.', 'Ma réponse ne change pas.'];
  const AVANCE = ['C’est mieux. Il manque encore un petit quelque chose.', 'On avance, mais on n’est pas rendus.', 'Tu t’approches.'];
  const FIN = ['Je t’ai donné mon prix deux fois et tu ne t’approches pas. Rappelle-moi quand tu seras sérieux.', 'On tourne en rond. Pour {v}, c’est terminé.', 'J’ai d’autres appels à faire. Le dossier {v} est fermé.', 'Deux fois que je te réponds la même chose. Je n’irai pas à trois.', 'Tu négocies à l’envers. On oublie {v} pour l’instant.', 'Ma porte était ouverte, tu n’as pas voulu entrer. Je la ferme.'];
  const POSTE = { F: 'un attaquant', D: 'un défenseur', G: 'un gardien' };
  const maj = s => s[0].toUpperCase() + s.slice(1);
  const dire = (S, cle, l, x = {}) => Object.entries(x).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, v), Presse.varie(S, `co${cle}`, l));
  function nomme(S, k) {
    if (k.i !== undefined) return S.P[k.i].l;
    const c = D.parId(S, k.id); if (c.droit !== undefined) return D.enPhrase(S, c);
    const r = `choix de ${c.ronde === 1 ? '1re' : `${c.ronde}e`} ronde ${2026 + c.an}`;
    return c.orig === S.me ? `ton ${r}` : `le ${r} ${de(S.teams[c.orig].city)}`;
  }

  /* ---------- La mémoire d'un marchandage ---------- */
  const jourde = S => ({ yr: S.yr, ph: S.ph, d: S.d });
  const memejeu = (S, x) => x && x.yr === S.yr && x.ph === S.ph;
  // La porte fermée : la date où il reparlera de ce joueur, sinon null
  function ferme(S, t, js, cs = []) {
    const x = (S.portes || []).find(f => memejeu(S, f) && f.t === t && S.d < f.d + JOURS && (f.js.some(i => js.includes(i)) || f.cs.some(c => cs.includes(c))));
    return x ? { jusqua: x.d + JOURS, i: x.js.find(i => js.includes(i)) } : null;
  }
  const copie = T => ({ t: T.t, miens: [...T.miens], leurs: [...T.leurs], cm: [...T.cm], cl: [...T.cl], cond: [...(T.cond || [])], ret: { ...(T.ret || {}) }, tiers: T.tiers ? { ...T.tiers } : null });
  const cle = T => JSON.stringify([T.t, ...['miens', 'leurs', 'cm', 'cl', 'cond'].map(k => [...(T[k] || [])].sort((a, b) => a - b)), Object.entries(T.ret || {}).filter(x => x[1]).sort(), T.tiers || null]);
  const memes = (a, b) => cle(a) === cle(b);
  // Il tient parole jusqu'au lendemain, tant que personne ne se blesse et ne change d'équipe
  function active(S) {
    const x = S.contre;
    if (!x) return null;
    const bon = memejeu(S, x) && S.d <= x.d + 1 && (x.fin || x.non || (x.T.miens.every(i => S.P[i].t === S.me) && x.T.leurs.every(i => S.P[i].t === x.t)
      && x.T.cm.every(i => D.parId(S, i)?.t === S.me) && x.T.cl.every(i => D.parId(S, i)?.t === x.t) && [...x.T.miens, ...x.T.leurs].every(i => !S.P[i].inj || x.blesses.includes(i))));
    if (!bon) S.contre = null;
    return S.contre;
  }

  /* ---------- Sa version de l'échange ---------- */
  // Ce qu'il demande de plus que son vrai prix ; un DG proche de toi va droit au but
  const extra = (S, t) => DG().relation(S, t) >= .02 ? 0 : { patient: .1, prudent: .05, impulsif: 0 }[S.dgs[t].style] ?? .03;
  function version(S, T, x, marge) {
    const Tx = Tr(), t = T.t, noteDe = l => Math.max(0, ...l.map(i => Eng.ovr(S.P[i])));
    let reste = ESSAIS;
    const juge = V => reste-- > 0 ? Tx.evaluer(S, V) : { raison: 'assez', ratio: 0 };
    const oui = (V, m = marge) => { const r = juge(V); return !r.raison && r.ratio >= 1 + m; };
    const plus = (V, k) => k.id !== undefined ? { ...V, cm: [...V.cm, k.id] } : { ...V, miens: [...V.miens, k.i] };
    // Sans ce qui ne lui sert pas, s'il reste quelque chose
    const net = { ...copie(T), miens: T.miens.filter(i => !(x.inutiles || []).includes(i)) };
    for (const i of T.miens) if (!net.miens.includes(i)) delete net.ret[i];
    const base = net.miens.length + net.cm.length ? net : copie(T), r0 = juge(base);
    // Ce qu'il peut demander : un choix ou un joueur, jamais mieux que ce qu'il cède
    const plafond = V => Math.max(noteDe(V.leurs), 60), sit = Tx.situation(S, t), vendeur = sit === 'vendeur', besoin = Tx.besoin(S, t).c, moi = Eng.roster(S, S.me).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)), tetes = new Set(moi.slice(0, 5));
    const atouts = V => [
      ...D.droitsDe(S, S.me).filter(c => !V.cm.includes(c.id) && S.P[c.droit].pot >= 68).map(c => ({ id: c.id, v: D.valeur(S, c) * Tx.vuChoix(S, t, c, true) / Tx.choixVu(S, t, true), p: vendeur ? 1 : 1.35 })),
      ...D.choixDe(S, S.me).filter(c => !V.cm.includes(c.id)).map(c => ({ id: c.id, v: D.valeur(S, c), p: sit === 'vendeur' ? .85 : sit === 'acheteur' ? 1.3 : 1 })),
      ...moi.filter(p => !V.miens.includes(p.i) && !T.miens.includes(p.i) && p.k?.an && !p.inj && !tetes.has(p) && Eng.ovr(p) < plafond(V) && Tx.boulet(S, p) <= 0 && (p.p !== 'G' || V.leurs.every(i => S.P[i].p === 'G')))
        .map(p => ({ i: p.i, v: Tx.valeur(p, S), p: !vendeur && Eng.cat(p) === besoin ? .9 : 1.15 })),
    ].sort((a, b) => a.v * a.p - b.v * b.p || (a.id ?? a.i) - (b.id ?? b.i));
    // Le moins cher qui suffit : on saute ce qui est visiblement trop petit
    const complete = (V, r, m, haut = Infinity) => {
      const besoinV = Math.max(0, (1 + m - r.ratio) * r.demande * r.seuil), l = atouts(V).filter(k => k.v <= haut);
      let seul = null, rs = 0;
      for (const k of l.filter(k => k.v >= besoinV * .8).slice(0, 14)) { const W = plus(V, k), j = juge(W); if (!j.raison && j.ratio >= 1 + m) { seul = W; rs = j.ratio; break; } }
      if (seul && rs <= TROP + m) return seul;
      // Deux morceaux : le plus gros choix raisonnable, puis le plus petit complément
      const gros = l.filter(k => k.id !== undefined && k.v < besoinV * .8).at(-1);
      if (!gros) return seul;
      const V2 = plus(V, gros), r2 = juge(V2), b2 = Math.max(0, (1 + m - r2.ratio) * r2.demande * r2.seuil);
      if (r2.raison) return seul;
      for (const k of atouts(V2).filter(k => k.v <= haut && k.v >= b2 * .8 && (!seul || k.id !== undefined)).slice(0, 8)) { const W = plus(V2, k), j = juge(W); if (!j.raison && j.ratio >= 1 + m && (!seul || j.ratio < rs - .05)) return W; }
      return seul;
    };
    // S'il en recevrait trop, il te rend un morceau : le plus gros dont il peut se passer
    const rendre = (V, m) => {
      const j = juge(V);
      if (j.raison || j.ratio <= TROP + m + .1 || V.miens.length + V.cm.length < 2) return V;
      const bouts = [...V.miens.map(i => ({ i, v: Tx.valeur(S.P[i], S) })), ...V.cm.map(id => ({ id, v: D.valeur(S, D.parId(S, id)) }))].sort((a, b) => b.v - a.v);
      for (const k of bouts) { const W = k.i !== undefined ? { ...V, miens: V.miens.filter(i => i !== k.i) } : { ...V, cm: V.cm.filter(i => i !== k.id) }; if (oui(W, m)) return rendre(W, m); }
      return V;
    };
    if (!r0.raison) {
      if (!memes(base, T) && r0.ratio >= 1 + marge) return { T: base, genre: 'tel' };
      if (r0.ratio >= .55) { const V = complete(base, r0, marge) || (marge ? complete(base, r0, 0) : null); if (V) return { T: rendre(V, 0), genre: 'plus' }; }
    }
    // Trop loin : un autre joueur de la même position, qui vaut ce que tu donnes
    if (T.leurs.length !== 1) return null;
    const vise = S.P[T.leurs[0]], prix = noteDe(T.miens), garde = new Set(Tx.intouchables(S, t));
    const autres = Eng.roster(S, t).filter(p => p !== vise && Eng.cat(p) === Eng.cat(vise) && p.k?.an && !p.inj && !garde.has(p) && Eng.ovr(p) < Eng.ovr(vise) && Eng.ovr(p) >= Math.max(prix - 2, Eng.ovr(vise) - 14) && (Eng.ovr(p) > prix || p.age <= 23 && (p.pot || 0) >= prix + 4) && Tx.boulet(S, p) <= 0 && !ferme(S, t, [p.i])).sort((a, b) => Eng.ovr(b) - Eng.ovr(a) || a.i - b.i);
    for (const p of autres.slice(0, 6)) {
      const V = { ...base, leurs: [p.i], ret: Object.fromEntries(Object.entries(base.ret).filter(([i]) => +i !== vise.i)), tiers: null }, r = juge(V);
      if (r.raison) continue;
      if (r.ratio >= 1 + marge) return { T: rendre(V, marge), genre: 'autre', vise, joueur: p };
      if (r.ratio >= .7) { const W = complete(V, r, marge, 2.8); if (W && W.cm.length + W.miens.length <= V.cm.length + V.miens.length + 1) return { T: rendre(W, marge), genre: 'autre', vise, joueur: p }; }
    }
    return null;
  }
  // Ce qui change entre mon offre et sa version : [signe, clé, quoi]
  function ecarts(T, V) {
    const l = [], sauf = (a, b) => a.filter(x => !b.includes(x));
    sauf(T.leurs, V.leurs).forEach(i => l.push(['-', 'eux', { i }])); sauf(V.leurs, T.leurs).forEach(i => l.push(['+', 'eux', { i }]));
    sauf(T.miens, V.miens).forEach(i => l.push(['-', 'moi', { i }]));
    sauf(T.cm, V.cm).forEach(id => l.push(['-', 'moi', { id }]));
    sauf(V.miens, T.miens).forEach(i => l.push(['+', 'moi', { i }])); sauf(V.cm, T.cm).forEach(id => l.push(['+', 'moi', { id }]));
    return l;
  }
  /* Il répond à une offre refusée : { fin } s'il ferme la porte, sa version, ou null s'il n'a rien à proposer.
     x = le jugement de l'offre. L'ancien marchandage compte : s'approcher l'adoucit, reculer l'impatiente. */
  function repondre(S, T, x) {
    const t = T.t, v = S.pourparlers, suite = v && memejeu(S, v) && v.t === t && S.d - v.d < JOURS && (v.js.some(i => T.leurs.includes(i)) || v.cs.some(c => T.cl.includes(c))) ? v : null;
    const mieux = suite && x.ratio >= suite.ratio * 1.03, baisses = suite ? suite.baisses + (mieux ? 0 : 1) : 0;
    if (baisses >= BAISSES) {
      const js = [...new Set([...suite.js, ...T.leurs])], cs = [...new Set([...suite.cs, ...T.cl])], vise = T.leurs.length ? S.P[T.leurs[0]].l : objet(S, T.cl);
      S.portes = [...(S.portes || []).filter(f => memejeu(S, f) && S.d < f.d + JOURS), { ...jourde(S), t, js, cs }];
      S.pourparlers = null; DG().noterNego(S, -2, `Marchandage rompu avec ${S.teams[t].city}`);
      return S.contre = { ...jourde(S), t, fin: true, envoye: copie(T), q: dire(S, 'fin', FIN, { v: vise }), jusqua: S.d + JOURS };
    }
    // Son prix baisse seulement si je m'approche ; sinon il répète la même version
    const recule = suite && !mieux, marge = mieux || suite?.doux ? 0 : extra(S, t), meme = recule && memes({ ...suite.envoye, leurs: [], miens: [], cm: [] }, { ...copie(T), leurs: [], miens: [], cm: [] }) && !memes(suite.V, T) && !ferme(S, t, suite.V.leurs), dernier = meme && Tr().evaluer(S, suite.V);
    const w = dernier && dernier.accepte ? { ...suite.w, T: copie(suite.V), ...(suite.w.genre === 'autre' ? { vise: S.P[suite.w.vise] } : {}) } : version(S, T, x, marge);
    if (!w) return null;
    const V = w.T, l = ecarts(T, V), ote = l.filter(k => k[0] === '-' && k[1] === 'moi'), inut = k => (x.inutiles || []).includes(k[2].i), garde = ote.filter(inut).map(k => nomme(S, k[2])), rendus = ote.filter(k => !inut(k)).map(k => nomme(S, k[2])), ajoute = l.filter(k => k[0] === '+' && k[1] === 'moi').map(k => nomme(S, k[2]));
    const c = V.leurs.length ? S.P[V.leurs[0]].l : V.cl.length === 1 ? 'le choix' : 'le reste', a = liste(ajoute), q = [];
    if (suite) q.push(dire(S, mieux ? (!suite.doux && extra(S, t) > 0 ? 'ret' : 'ava') : 'rec', mieux ? (!suite.doux && extra(S, t) > 0 ? RETOUR : AVANCE) : RECUL)); else if (DG().relation(S, t) >= .02) q.push(dire(S, 'doux', DOUX));
    if (w.genre === 'autre') { q.push(dire(S, 'aut', AUTRE, { v: w.vise.l, c, poste: POSTE[Eng.cat(w.vise)] })); if (a) q.push(dire(S, 'aus', AUSSI, { a })); }
    else {
      if (garde.length) q.push(dire(S, 'gar', GARDE, { x: liste(garde), lui: garde.length > 1 ? 'eux' : 'lui', le: garde.length > 1 ? 'les' : 'le', t: garde.length > 1 ? 'ent' : 't' }));
      const style = S.dgs[t].style; q.push(a ? dire(S, `v${style}`, VEUT[style] || VEUT.patient, { a, A: maj(a), c }) : dire(S, 'tel', TELQUEL, { c }));
    }
    if (rendus.length) q.push(dire(S, 'ren', RENDS, { x: liste(rendus) }));
    S.pourparlers = { ...jourde(S), t, js: [...new Set([...(suite ? suite.js : []), ...T.leurs, ...V.leurs])], cs: [...new Set([...(suite ? suite.cs : []), ...T.cl])], ratio: Math.max(x.ratio, suite ? suite.ratio : 0), baisses, doux: !!(mieux || suite?.doux), envoye: copie(T), V: copie(V), w: { genre: w.genre, ...(w.vise ? { vise: w.vise.i } : {}) } };
    return S.contre = { ...jourde(S), t, T: V, envoye: copie(T), genre: w.genre, q: q.join(' '), l, baisses, blesses: [...V.miens, ...V.leurs].filter(i => S.P[i].inj) };
  }

  /* ---------- « Demander son prix » ---------- */
  const PRIX = {
    patient: ['Pour {c}, je veux {a}. Je ne suis pas pressé.', 'Mon prix, c’est {a}. Prends le temps d’y penser.', '{A}. En bas de ça, {c} reste ici.'],
    impulsif: ['Pour {c} ? {A}, et on règle ça tout de suite.', 'Donne-moi {a} et il prend l’avion ce soir.', 'Je te le dis franchement : {a}.'],
    veterans: ['Je veux gagner maintenant. Pour {c}, il me faut {a}.', 'Il me faut de quoi rester bon : {a}.', '{A}, et {c} est à toi. Mon vestiaire doit s’y retrouver.'],
    batisseur: ['Je pense à dans trois ans. Pour {c}, ce serait {a}.', 'Avec {a}, je peux bâtir. {C} serait à toi.', 'Ce qui m’intéresse chez vous, c’est {a}.'],
    prudent: ['J’ai fait mes calculs. Pour {c}, il me faut {a}.', 'Selon mes chiffres, le bon prix est {a}.', '{A}. C’est ce que disent mes chiffres.'],
  };
  const SINON = ['Je peux aussi faire ça autrement : {a}.', 'Autre façon d’y arriver : {a}.', 'Si tu préfères, ça marcherait avec {a}.', 'Sinon, je prendrais {a}.'];
  const DEJA = ['Ton offre me va. Envoie-la et on signe.', 'Je n’ai rien à demander de plus. C’est oui.', 'Ce qu’il y a sur la table me suffit.'];
  const NON = {
    avenir: ['{v}, c’est l’avenir du club. Il n’est pas à échanger.', 'On bâtit autour de {v}. Oublie ça.', 'Tout le monde m’appelle pour {v}. Je dis non à tout le monde.'],
    gardien: ['{v}, c’est mon gardien numéro un et on vise la coupe. Il reste.', 'Sans {v}, ma saison est finie. Non.', 'On ne change pas de gardien quand ça gagne. {v} n’est pas disponible.'],
    vedette: ['{v}, c’est mon meilleur joueur et on vise la coupe. Il ne bouge pas.', 'Si je laisse partir {v}, je perds mon vestiaire. C’est non.', 'On va loin avec {v} ou on n’y va pas. Pas à échanger.'],
    rien: ['J’ai regardé ton club. Pour {v}, je ne vois rien qui fait l’affaire.', 'Je t’écouterais pour {v}, mais tu n’as pas ce que je cherche.', 'Même en prenant mes préférés chez toi, le compte n’y est pas pour {v}.'],
  };
  const PLUTOT = ['Si tu cherches {poste}, parle-moi plutôt de {c}.', 'Par contre, {c} est disponible.', 'Pour {c}, ma porte est ouverte.'];
  const vide = t => ({ t, miens: [], leurs: [], cm: [], cl: [], cond: [], ret: {}, tiers: null });
  // Pourquoi un joueur n'est pas à vendre, selon le club et sa saison ; null s'il est ouvert
  function pasAVendre(S, t, p) {
    if (Tr().intouchables(S, t).includes(p)) return 'avenir';
    if (Tr().situation(S, t) !== 'acheteur') return null;
    const mieux = Eng.roster(S, t).filter(q => (q.p === 'G') === (p.p === 'G')).every(q => q === p || Eng.ovr(q) < Eng.ovr(p));
    return !mieux ? null : p.p === 'G' ? 'gardien' : Eng.ovr(p) >= 86 ? 'vedette' : null;
  }
  /* Ses prix pour ce qui est déjà sur la table : une ou deux ententes qu'il accepterait, faites avec mes joueurs et mes choix.
     Il garde ce que j'ai déjà offert, sauf si ça ne mène à rien. Aucun hasard : la même question donne le même prix. */
  function prix(S, T, budget = 380) {
    const Tx = Tr(), t = T.t, marge = extra(S, t), vise = Math.max(60, ...T.leurs.map(i => Eng.ovr(S.P[i]))), besoin = Tx.besoin(S, t).c, vendeur = Tx.situation(S, t) === 'vendeur';
    const gardien = T.leurs.some(i => S.P[i].p === 'G');
    const pieces = [
      // Deux choix par ronde suffisent : les autres se ressemblent
      ...D.choixDe(S, S.me).filter((c, i, l) => T.cm.includes(c.id) || l.slice(0, i).filter(o => o.ronde === c.ronde).length < 2).map(c => ({ id: c.id, v: D.valeur(S, c), g: vendeur ? .85 : 1.1 })),
      ...Eng.roster(S, S.me).filter(p => p.k?.an && !p.inj && Eng.ovr(p) <= vise + 3 && Tx.boulet(S, p) <= 0 && (p.p === 'G') === (gardien && p.p === 'G') && Tx.valeur(p, S) > 0 && !Tx.refuseClause(S, p, t)).map(p => ({ i: p.i, v: Tx.valeur(p, S), g: Eng.cat(p) === besoin ? .85 : 1 })),
    ];
    const cherche = base => {
      const avec = (V, k) => k.id !== undefined ? { ...V, cm: [...V.cm, k.id] } : { ...V, miens: [...V.miens, k.i] };
      const a = V => pieces.filter(k => k.id !== undefined ? !V.cm.includes(k.id) : !V.miens.includes(k.i));
      const bons = []; let front = [{ V: base, c: 0, l: [] }]; const vus = new Set();
      for (let n = 0; n < 4 && front.length && bons.length < 6; n++) {
        const suite = [];
        for (const f of front) for (const k of a(f.V)) {
          const V = avec(f.V, k), id = cle(V); if (vus.has(id) || budget-- <= 0) continue; vus.add(id);
          const x = Tx.evaluer(S, V), l = [...f.l, k], c = f.c + k.v * k.g;
          // Une limite d'effectif peut se régler avec un joueur de plus ; le reste, non
          if (x.raison || (x.inutiles || []).includes(k.i)) continue;
          if (x.ratio >= 1 + marge) bons.push({ V, l, c: c * (1 + .12 * l.length), x }); else suite.push({ V, l, c, r: x.ratio });
        }
        front = suite.sort((p, q) => q.r - p.r || p.c - q.c).filter((f, i, l) => i < 3 || l.slice(0, i).filter(o => o.l[0] === f.l[0]).length < 1).slice(0, 5);
      }
      return bons.sort((p, q) => p.c - q.c);
    };
    let bons = cherche(copie(T));
    if (!bons.length && T.miens.length + T.cm.length) { bons = cherche({ ...copie(T), miens: [], cm: [], cond: [], ret: Object.fromEntries(Object.entries(T.ret || {}).filter(([i]) => T.leurs.includes(+i))) }); }
    if (!bons.length) return [];
    const gros = b => b.l.reduce((m, k) => k.v > m.v ? k : m), un = bons[0], deux = bons.find(b => gros(b) !== gros(un) && !b.l.includes(gros(un)));
    // Ce que j'avais offert et qui ne sert plus revient chez moi
    const allege = V => { for (const [g, i] of [...T.miens.map(i => ['miens', i]), ...T.cm.map(i => ['cm', i])]) { if (!V[g].includes(i)) continue; const W = { ...V, [g]: V[g].filter(k => k !== i) }, x = W.miens.length + W.cm.length ? Tx.evaluer(S, W) : null; if (x && !x.raison && x.ratio >= 1 + marge) V = W; } return V; };
    return [un, deux].filter(Boolean).map(b => ({ T: allege(b.V) }));
  }
  /* Il répond toujours : son prix, un non avec sa raison, ou « rien chez toi ». Le résultat prend la place d'une contre-offre. */
  // Ce qu'on demande quand aucun joueur n'est visé : les droits d'un espoir ou un choix
  const objet = (S, cl) => { const c = (cl || []).map(id => D.parId(S, id)).find(c => c?.droit !== undefined); return c ? S.P[c.droit].l : 'ce choix'; };
  function demander(S, T) {
    const Tx = Tr(), t = T.t, base = { ...jourde(S), t, envoye: copie(T), blesses: [] };
    if (!(T.leurs.length + T.cl.length)) return { raison: 'Choisis d’abord ce que tu veux recevoir.' };
    const fermee = Tx.fermeture(S); if (fermee) return { raison: fermee };
    const porte = ferme(S, t, T.leurs, T.cl); if (porte) return { raison: `${DG().nomDG(t, S)} ne veut plus en parler avant le ${DG().dateDe(S, porte.jusqua)}.` };
    const tous = T.leurs.map(i => S.P[i]), prise = tous.find(p => !p.k?.an || !Tx.echangeable(S, p)); if (prise) return { raison: `${prise.l} ne peut pas être échangé pour l’instant.` };
    const clause = tous.find(p => Tx.refuseClause(S, p, S.me)); if (clause) return { raison: `${clause.l} refuse de lever sa clause pour venir chez toi.` };
    const complet = T.miens.length + T.cm.length, x = complet ? Tx.evaluer(S, T) : null;
    if (x && x.accepte) return S.contre = { ...base, non: true, T: vide(t), genre: 'deja', q: dire(S, 'deja', DEJA) };
    const garde = tous.map(p => [p, pasAVendre(S, t, p)]).find(k => k[1]), offres = garde ? [] : prix(S, T);
    if (!offres.length) {
      const v = (garde ? garde[0] : tous[0]), cat = v && Eng.cat(v), nom = v ? v.l : objet(S, T.cl);
      // Quelqu'un d'autre à la même position, qu'il laisserait partir et que je peux payer
      const autre = v && T.leurs.length === 1 && Eng.roster(S, t).filter(p => p !== v && Eng.cat(p) === cat && p.k?.an && !p.inj && Tx.echangeable(S, p) && !Tx.refuseClause(S, p, S.me) && !pasAVendre(S, t, p) && Tx.boulet(S, p) <= 0 && Eng.ovr(p) >= Eng.ovr(v) - 14).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)).slice(0, 3).find(p => prix(S, { ...vide(t), leurs: [p.i] }, 110).length);
      return S.contre = { ...base, non: true, T: vide(t), genre: 'non', autre: autre ? autre.i : null, q: [dire(S, `non${garde ? garde[1] : 'rien'}`, NON[garde ? garde[1] : 'rien'], { v: nom }), autre ? dire(S, 'plu', PLUTOT, { c: autre.l, poste: POSTE[cat] }) : ''].filter(Boolean).join(' ') };
    }
    const c = T.leurs.length ? tous[0].l : objet(S, T.cl), style = PRIX[S.dgs[t].style] ? S.dgs[t].style : 'patient';
    const choix = offres.map((o, n) => { const l = ecarts(T, o.T), a = liste(l.filter(k => k[0] === '+').map(k => nomme(S, k[2]))) + (T.miens.some(i => o.T.miens.includes(i)) || T.cm.some(i => o.T.cm.includes(i)) ? ' en plus' : ''); return { T: o.T, l, q: n ? dire(S, 'sinon', SINON, { a }) : dire(S, `p${style}`, PRIX[style], { a, A: maj(a), c, C: maj(c) }), blesses: [...o.T.miens, ...o.T.leurs].filter(i => S.P[i].inj) }; });
    return S.contre = { ...base, genre: 'prix', ...choix[0], suivant: choix[1] || null };
  }
  // Son autre prix prend la place du premier, et l'inverse
  function autrePrix(S) { const c = S.contre; if (!c?.suivant) return c; const { T, l, q, blesses } = c; Object.assign(c, c.suivant, { suivant: { T, l, q, blesses } }); return c; }
  // La même version, écrite comme une offre reçue : le DG adjoint sait la lire. Même version, même avis
  const enOffre = c => ({ de: c.t, contre: true, id: `co${cle(c.T)}`, lot: { miens: c.T.miens, leurs: c.T.leurs, cm: c.T.cm, cl: c.T.cl } });
  return { demander, autrePrix, prix, pasAVendre, repondre, enOffre, active, ferme, memes, ecarts, extra, JOURS };
})();
if (typeof module !== 'undefined') module.exports = ContreOffre;
