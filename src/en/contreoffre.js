/* Fabriqué par outils/anglais.js à partir de src/contreoffre.js : ne pas modifier ici. */
/* La contre-offre : quand un DG de l'ordinateur refuse, il répond avec sa version de l'échange.
   Sa version est toujours une entente que le jugement de trade.js accepte. Aucun hasard dans les prix. Aucun accès à la page. */
const ContreOffre = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const D = typeof Repechage !== 'undefined' ? Repechage : require('./draft.js');
  const Presse = typeof News !== 'undefined' ? News : require('./news.js');
  const Tr = () => typeof Trade !== 'undefined' ? Trade : require('./trade.js');
  const DG = () => typeof Carriere !== 'undefined' ? Carriere : require('./carriere.js');
  const JOURS = 7, BAISSES = 2, ESSAIS = 70, TROP = 1.18;
  const de = v => /^[aeiouyéèêîôh]/i.test(v) ? `${(x=>x+(/s$/.test(x)?"’":"’s"))(v)}` : `${(x=>x+(/s$/.test(x)?"’":"’s"))(v)}`;
  const liste = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0];

  /* ---------- Ses phrases ---------- */
  const GARDE = ['{x}, I don’t have room for {lui}. Keep {le}.', '{x} wouldn’t play here. Let’s drop it.', 'You can keep {x}, that doesn’t solve anything for us.', 'Take {x} out of the deal: my coach wouldn’t know what to do there.', 'On {x}, I’ll pass. I’ve already got what I need down below.', 'Forget {x}, that would cost me a spot for nothing.'];
  const VEUT = {
    patient: ['I need {a}. At that price, {c} is yours.', 'Put in {a} and I’ll sign. Not before.', 'My price for {c} is {a} on top.', 'I’m not giving anything away: {a}, and we close the file.'],
    impulsif: ['Come on, give me {a} and we shake hands right now.', 'I’ve got a good feeling: {a}, and {c} packs his bags.', 'Throw {a} into the package and it’s done before dinner.', 'You add {a}, I say yes, end of story.'],
    veterans: ['I want to win this year. With {a}, I’ll let you have {c}.', 'Give me {a} and we both get what we’re after.', 'I’m losing {c}, I have to fill the hole: {a}.', 'With {a}, I can sell this to my owner.'],
    batisseur: ['I’m building for later. {A}, and {c} is yours.', 'What interests me is {a}. The rest will follow.', 'With {a}, I can let {c} go.', 'Think long term with me: {a}, and we’ve got a deal.'],
    prudent: ['I redid the math. We’re short {a}.', 'To balance my books, I need {a}.', 'On paper, it’s missing {a}. Add that and I’ll sign.', 'By my numbers, it’s missing {a} for {c}.'],
  };
  const RENDS = ['You can keep {x}, I don’t want to empty your cupboard.', 'And I’ll leave you {x}: that would be too much.', 'Keep {x}, and we’re even.', 'No need for {x} here.'];
  const TELQUEL = ['Leave that out and {c} is yours.', 'The rest works for me. We close on that.', 'Without that, you’ve got my yes for {c}.', 'Let’s keep it simple: the rest, I’ll take.'];
  const AUTRE = ['{v} doesn’t go for that. But if you’re looking for {poste}, we can talk about {c}.', 'On {v}, we’re worlds apart. {c}, though, I’m listening.', '{v} is a no. Look at {c} instead: at that price, he’s available.', 'You’re aiming too high with {v}. {c} could do the job for you.', 'I’m keeping {v}. For {c}, though, my door is open.', 'Nobody pries {v} away from me like that. I’m offering you {c} instead.'];
  const AUSSI = ['Add {a} and it’s done.', 'With {a}, we have a deal.', 'It would take {a} to finish this.'];
  const DOUX = ['We know each other, I won’t beat around the bush.', 'With you, I get right to the point.', 'I’m giving you my real price, as usual.'];
  const RETOUR = ['You came closer, I’ll come part of the way too.', 'That’s better. Here’s my final price.', 'We’re getting somewhere. I’ll come down a bit, but I stop there.'];
  const RECUL = ['My price hasn’t moved.', 'It’s no better than before. I repeat.', 'I’m telling you the same thing as last time.', 'My answer doesn’t change.'];
  const AVANCE = ['That’s better. It still needs a little something.', 'We’re getting somewhere, but we’re not there yet.', 'You’re getting close.'];
  const FIN = ['I gave you my price twice and you’re not getting closer. Call me back when you’re serious.', 'We’re going in circles. On {v}, it’s over.', 'I’ve got other calls to make. The {v} file is closed.', 'Twice now I’ve given you the same answer. There won’t be a third.', 'You negotiate backwards. Let’s forget {v} for now.', 'My door was open, you didn’t want to come in. I’m closing it.'];
  const POSTE = { F: 'a forward', D: 'a defenseman', G: 'a goalie' };
  const maj = s => s[0].toUpperCase() + s.slice(1);
  const dire = (S, cle, l, x = {}) => Object.entries(x).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, v), Presse.varie(S, `co${cle}`, l));
  function nomme(S, k) {
    if (k.i !== undefined) return S.P[k.i].l;
    const c = D.parId(S, k.id); if (c.droit !== undefined) return D.enPhrase(S, c);
    const r = `${2026 + c.an} ${c.ronde === 1 ? '1st' : `${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(c.ronde)}`}-round pick`;
    return c.orig === S.me ? `your ${r}` : `${de(S.teams[c.orig].city)} ${r}`;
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
      S.pourparlers = null; DG().noterNego(S, -2, `Talks broken off with ${S.teams[t].city}`);
      return S.contre = { ...jourde(S), t, fin: true, envoye: copie(T), q: dire(S, 'fin', FIN, { v: vise }), jusqua: S.d + JOURS };
    }
    // Son prix baisse seulement si je m'approche ; sinon il répète la même version
    const recule = suite && !mieux, marge = mieux || suite?.doux ? 0 : extra(S, t), meme = recule && memes({ ...suite.envoye, leurs: [], miens: [], cm: [] }, { ...copie(T), leurs: [], miens: [], cm: [] }) && !memes(suite.V, T) && !ferme(S, t, suite.V.leurs), dernier = meme && Tr().evaluer(S, suite.V);
    const w = dernier && dernier.accepte ? { ...suite.w, T: copie(suite.V), ...(suite.w.genre === 'autre' ? { vise: S.P[suite.w.vise] } : {}) } : version(S, T, x, marge);
    if (!w) return null;
    const V = w.T, l = ecarts(T, V), ote = l.filter(k => k[0] === '-' && k[1] === 'moi'), inut = k => (x.inutiles || []).includes(k[2].i), garde = ote.filter(inut).map(k => nomme(S, k[2])), rendus = ote.filter(k => !inut(k)).map(k => nomme(S, k[2])), ajoute = l.filter(k => k[0] === '+' && k[1] === 'moi').map(k => nomme(S, k[2]));
    const c = V.leurs.length ? S.P[V.leurs[0]].l : V.cl.length === 1 ? 'the pick' : 'the rest', a = liste(ajoute), q = [];
    if (suite) q.push(dire(S, mieux ? (!suite.doux && extra(S, t) > 0 ? 'ret' : 'ava') : 'rec', mieux ? (!suite.doux && extra(S, t) > 0 ? RETOUR : AVANCE) : RECUL)); else if (DG().relation(S, t) >= .02) q.push(dire(S, 'doux', DOUX));
    if (w.genre === 'autre') { q.push(dire(S, 'aut', AUTRE, { v: w.vise.l, c, poste: POSTE[Eng.cat(w.vise)] })); if (a) q.push(dire(S, 'aus', AUSSI, { a })); }
    else {
      if (garde.length) q.push(dire(S, 'gar', GARDE, { x: liste(garde), lui: garde.length > 1 ? 'them' : 'him', le: garde.length > 1 ? 'them' : 'him', t: garde.length > 1 ? 'ent' : 't' }));
      const style = S.dgs[t].style; q.push(a ? dire(S, `v${style}`, VEUT[style] || VEUT.patient, { a, A: maj(a), c }) : dire(S, 'tel', TELQUEL, { c }));
    }
    if (rendus.length) q.push(dire(S, 'ren', RENDS, { x: liste(rendus) }));
    S.pourparlers = { ...jourde(S), t, js: [...new Set([...(suite ? suite.js : []), ...T.leurs, ...V.leurs])], cs: [...new Set([...(suite ? suite.cs : []), ...T.cl])], ratio: Math.max(x.ratio, suite ? suite.ratio : 0), baisses, doux: !!(mieux || suite?.doux), envoye: copie(T), V: copie(V), w: { genre: w.genre, ...(w.vise ? { vise: w.vise.i } : {}) } };
    return S.contre = { ...jourde(S), t, T: V, envoye: copie(T), genre: w.genre, q: q.join(' '), l, baisses, blesses: [...V.miens, ...V.leurs].filter(i => S.P[i].inj) };
  }

  /* ---------- « Demander son prix » ---------- */
  const PRIX = {
    patient: ['For {c}, I want {a}. I’m in no hurry.', 'My price is {a}. Take your time to think about it.', '{A}. Anything less and {c} stays here.'],
    impulsif: ['For {c}? {A}, and we settle this right now.', 'Give me {a} and he’s on a plane tonight.', 'I’ll be straight with you: {a}.'],
    veterans: ['I want to win now. For {c}, I need {a}.', 'I need enough to stay good: {a}.', '{A}, and {c} is yours. My room has to come out of this whole.'],
    batisseur: ['I’m thinking three years out. For {c}, it would be {a}.', 'With {a}, I can build. {C} would be yours.', 'What interests me on your side is {a}.'],
    prudent: ['I did the math. For {c}, I need {a}.', 'By my numbers, the right price is {a}.', '{A}. That’s what my numbers say.'],
  };
  const SINON = ['I can also do it another way: {a}.', 'Another way to get there: {a}.', 'If you prefer, it would work with {a}.', 'Otherwise, I’d take {a}.'];
  const DEJA = ['Your offer works for me. Send it and we sign.', 'I have nothing more to ask. It’s a yes.', 'What’s on the table is enough for me.'];
  const NON = {
    avenir: ['{v} is the future of this team. He’s not for trade.', 'We’re building around {v}. Forget it.', 'Everybody calls me about {v}. I tell everybody no.'],
    gardien: ['{v} is my number one goalie and we’re after the Cup. He stays.', 'Without {v}, my season is over. No.', 'You don’t change goalies when you’re winning. {v} isn’t available.'],
    vedette: ['{v} is my best player and we’re after the Cup. He’s not moving.', 'If I let {v} go, I lose my room. It’s a no.', 'We go far with {v} or we don’t go at all. Not for trade.'],
    rien: ['I looked at your team. For {v}, I don’t see anything that works.', 'I’d listen on {v}, but you don’t have what I’m looking for.', 'Even if I take my favorites from your team, it doesn’t add up for {v}.'],
  };
  const PLUTOT = ['If you’re looking for {poste}, talk to me about {c} instead.', '{c}, though, is available.', 'For {c}, my door is open.'];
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
  const objet = (S, cl) => { const c = (cl || []).map(id => D.parId(S, id)).find(c => c?.droit !== undefined); return c ? S.P[c.droit].l : 'this pick'; };
  function demander(S, T) {
    const Tx = Tr(), t = T.t, base = { ...jourde(S), t, envoye: copie(T), blesses: [] };
    if (!(T.leurs.length + T.cl.length)) return { raison: 'First choose what you want to receive.' };
    const fermee = Tx.fermeture(S); if (fermee) return { raison: fermee };
    const porte = ferme(S, t, T.leurs, T.cl); if (porte) return { raison: `${DG().nomDG(t, S)} doesn’t want to talk about it again before ${DG().dateDe(S, porte.jusqua)}.` };
    const tous = T.leurs.map(i => S.P[i]), prise = tous.find(p => !p.k?.an || !Tx.echangeable(S, p)); if (prise) return { raison: `${prise.l} can’t be traded right now.` };
    const clause = tous.find(p => Tx.refuseClause(S, p, S.me)); if (clause) return { raison: `${clause.l} refuses to waive his clause to come to you.` };
    const complet = T.miens.length + T.cm.length, x = complet ? Tx.evaluer(S, T) : null;
    if (x && x.accepte) return S.contre = { ...base, non: true, T: vide(t), genre: 'deja', q: dire(S, 'deja', DEJA) };
    const garde = tous.map(p => [p, pasAVendre(S, t, p)]).find(k => k[1]), offres = garde ? [] : prix(S, T);
    if (!offres.length) {
      const v = (garde ? garde[0] : tous[0]), cat = v && Eng.cat(v), nom = v ? v.l : objet(S, T.cl);
      // Quelqu'un d'autre à la même position, qu'il laisserait partir et que je peux payer
      const autre = v && T.leurs.length === 1 && Eng.roster(S, t).filter(p => p !== v && Eng.cat(p) === cat && p.k?.an && !p.inj && Tx.echangeable(S, p) && !Tx.refuseClause(S, p, S.me) && !pasAVendre(S, t, p) && Tx.boulet(S, p) <= 0 && Eng.ovr(p) >= Eng.ovr(v) - 14).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)).slice(0, 3).find(p => prix(S, { ...vide(t), leurs: [p.i] }, 110).length);
      return S.contre = { ...base, non: true, T: vide(t), genre: 'non', autre: autre ? autre.i : null, q: [dire(S, `non${garde ? garde[1] : 'nothing'}`, NON[garde ? garde[1] : 'rien'], { v: nom }), autre ? dire(S, 'plu', PLUTOT, { c: autre.l, poste: POSTE[cat] }) : ''].filter(Boolean).join(' ') };
    }
    const c = T.leurs.length ? tous[0].l : objet(S, T.cl), style = PRIX[S.dgs[t].style] ? S.dgs[t].style : 'patient';
    const choix = offres.map((o, n) => { const l = ecarts(T, o.T), a = liste(l.filter(k => k[0] === '+').map(k => nomme(S, k[2]))) + (T.miens.some(i => o.T.miens.includes(i)) || T.cm.some(i => o.T.cm.includes(i)) ? ' extra' : ''); return { T: o.T, l, q: n ? dire(S, 'sinon', SINON, { a }) : dire(S, `p${style}`, PRIX[style], { a, A: maj(a), c, C: maj(c) }), blesses: [...o.T.miens, ...o.T.leurs].filter(i => S.P[i].inj) }; });
    return S.contre = { ...base, genre: 'prix', ...choix[0], suivant: choix[1] || null };
  }
  // Son autre prix prend la place du premier, et l'inverse
  function autrePrix(S) { const c = S.contre; if (!c?.suivant) return c; const { T, l, q, blesses } = c; Object.assign(c, c.suivant, { suivant: { T, l, q, blesses } }); return c; }
  // La même version, écrite comme une offre reçue : le DG adjoint sait la lire. Même version, même avis
  const enOffre = c => ({ de: c.t, contre: true, id: `co${cle(c.T)}`, lot: { miens: c.T.miens, leurs: c.T.leurs, cm: c.T.cm, cl: c.T.cl } });
  return { demander, autrePrix, prix, pasAVendre, repondre, enOffre, active, ferme, memes, ecarts, extra, JOURS };
})();
if (typeof module !== 'undefined') module.exports = ContreOffre;
