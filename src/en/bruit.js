/* Fabriqué par outils/anglais.js à partir de src/bruit.js : ne pas modifier ici. */
/* La guerre d'information : fausses pistes au repêchage, rumeurs de saison, et ta crédibilité auprès des médias. Aucun accès à la page.
   S.credit : 0 à 100. S.bruits : les rumeurs qui changent un prix, jusqu'au jour `fin`.
   S.piste : le repêchage de l'année, { an, noms: [{ i, src, cru }], vise: { tour: i }, prises: [] } */
const Bruit = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const D = () => typeof Repechage !== 'undefined' ? Repechage : require('./draft.js');
  const Cr = () => typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js');
  const Ca = () => typeof Carriere !== 'undefined' ? Carriere : require('./carriere.js');
  const Tr = () => typeof Trade !== 'undefined' ? Trade : require('./trade.js');
  const Pr = () => typeof News !== 'undefined' ? News : require('./news.js');
  const Ch = () => typeof Chronique !== 'undefined' ? Chronique : require('./chronique.js');
  const R = () => Math.random(), pick = a => a[Math.floor(R() * a.length)], borne = (x, a, b) => Math.max(a, Math.min(b, x));
  const nom = p => `${p.f} ${p.l}`, ville = (S, t) => S.teams[t].city, DUREE = 12;

  const credit = S => S.credit ?? 60;
  const mot = S => { const c = credit(S); return c >= 75 ? 'solide' : c >= 50 ? 'good' : c >= 30 ? 'fragile' : 'down'; };
  const bouger = (S, x) => { S.credit = Math.round(borne(credit(S) + x, 0, 100)); };
  const actifs = S => (S.bruits ||= []).filter(b => b.yr === S.yr && b.fin > S.d);

  /* ---------- Pendant la saison ---------- */
  // Ce qu'une rumeur change au prix. recoit : ils reçoivent mon joueur ; sinon, je veux le leur
  function effet(S, t, p, recoit) {
    let x = 1, texte = '';
    for (const b of S.bruits?.length ? actifs(S) : []) {
      if (recoit && b.c === 'monte' && b.i === p.i) { x *= 1.1; texte = 'We know several teams have called you about him.'; }
      if (recoit && b.c === 'dementi' && b.i === p.i) { x *= .93; texte = 'Nobody else is calling you about him: we know it.'; }
      if (!recoit && b.c === 'trouble' && b.i === p.i) { x *= .91; texte = 'With everything being written about him, we’re ready to move.'; }
      if (!recoit && b.c === 'besoin' && b.pos === Eng.cat(p)) { x *= 1.07; texte = 'We read the papers: you need help at that position.'; }
      if (!recoit && b.c === 'dette' && b.t === t) { x *= .95; texte = 'Fine. I did owe you something.'; }
    }
    return { x, texte };
  }
  // Un joueur d'un autre club, à la position qui me manque, dont on peut parler
  function convoite(S) {
    const c = Tr().besoin(S, S.me).c;
    return S.P.filter(p => p.t >= 0 && !Eng.humain(S, p.t) && Eng.cat(p) === c && Eng.ovr(p) >= 74 && Eng.ovr(p) <= 84 && p.k?.an && !p.inj).sort((a, b) => (b.demande ? 9 : 0) + (b.k.an === 1 ? 4 : 0) + Eng.ovr(b) / 4 - (a.demande ? 9 : 0) - (a.k.an === 1 ? 4 : 0) - Eng.ovr(a) / 4)[0] || null;
  }
  const libre = (S, i) => !actifs(S).some(b => b.i === i);
  /* J'appelle un journaliste. monte : faire croire qu'on se bat pour mon joueur ; trouble : brasser le joueur d'un autre club */
  function couler(S, c, i, media) {
    const p = S.P[i], vrai = c === 'monte' && (S.offres || []).filter(o => o.veut === i || o.lot?.miens?.includes(i)).length > 0, b = { yr: S.yr, i, fin: S.d + DUREE };
    S.bruits ||= [];
    if (vrai) { S.bruits.push({ ...b, c: 'monte' }); bouger(S, 3); return { ok: true, texte: `I checked, and it’s true about ${p.l}. I’m publishing.` }; }
    if (R() < .3 + credit(S) / 180) {
      S.bruits.push({ ...b, c }); p.moral = borne((p.moral ?? 70) - (c === 'monte' ? 3 : 5), 0, 100);
      Pr().publier(S, { genre: 'Rumor', titre: c === 'monte' ? `${p.l} is drawing interest` : `Trouble around ${p.l}`, corps: [c === 'monte' ? `Several teams have reportedly called ${ville(S, S.me)} about ${nom(p)}, according to our sources.` : `${nom(p)} is reportedly no longer so happy in ${ville(S, p.t)}, according to our sources.`, `By ${media || 'our insiders'}.`] });
      // Un DG finit parfois par savoir d'où ça vient
      if (c === 'trouble' && R() < .3) { Ca().toucher(S, p.t, -.05); Cr().dg(S, p.t, 'I know where this came from', `Leave ${p.l} alone. That reporter talks too much, and I know who made the call. I’ll remember it.`); }
      return { ok: true, texte: 'Interesting. You’ll be reading this tomorrow morning.' };
    }
    bouger(S, -10);
    if (c === 'monte') S.bruits.push({ ...b, c: 'dementi' }); else Ca().toucher(S, p.t, -.04);
    return { ok: false, texte: c === 'monte' ? `I called three GMs. Nobody wants ${p.l}. Don’t do that to me again.` : `${p.l}’s GM laughed in my face: he’s happy there, and now they know you’re digging.` };
  }

  // Les autres clubs coulent des histoires sur moi aussi
  const POS = { F: 'a forward', D: 'a defenseman', G: 'a goalie' };
  function jour(S) {
    regler(S);
    if (S.ph !== 'season' || S.r < 6 || !Tr().ouvert?.(S) || S.dernBruit?.yr === S.yr && S.d - S.dernBruit.d < 16 || R() > .035 + .02 * Ch().dose(S)) return null;
    const rivaux = S.teams.map(t => t.id).filter(t => !Eng.humain(S, t)), froids = rivaux.filter(t => Ca().relation(S, t) < -.02 || S.teams[t].div === S.teams[S.me].div), t = pick(froids.length ? froids : rivaux);
    S.dernBruit = { yr: S.yr, d: S.d }; S.bruits ||= [];
    const besoin = Tr().besoin(S, S.me), cible = Eng.roster(S, S.me).filter(p => Eng.ovr(p) >= 74 && libre(S, p.i) && !p.demande).sort(() => R() - .5)[0], surBesoin = R() < .45 || !cible;
    const b = surBesoin ? { yr: S.yr, c: 'besoin', pos: besoin.c, t, fin: S.d + DUREE } : { yr: S.yr, c: 'marche', i: cible.i, t, fin: S.d + DUREE };
    S.bruits.push(b);
    if (!surBesoin) cible.moral = borne((cible.moral ?? 70) - 6, 0, 100);
    const corps = surBesoin ? [Pr().varie(S, 'brA', [`A reporter writes that you’re looking for ${POS[besoin.c]} at any price.`, `According to a column this morning, you’ve been calling everywhere for ${POS[besoin.c]}.`, `The radio keeps saying your team needs ${POS[besoin.c]}, and fast.`.replace('for a', 'for a')]), `For about ${((n,m)=>n+" "+(+n===1?m:m+"s"))(DUREE,'day')}, other GMs will ask for more at that position.`]
      : [Pr().varie(S, 'brM', [`A reporter writes that ${nom(cible)} is on the market.`, `A radio show spent twenty minutes on ${nom(cible)} leaving.`, `An opposing scout reportedly saw your assistant discussing ${nom(cible)}. It became a headline.`, `Someone swears ${nom(cible)} put his house up for sale. It’s not true, but it’s going around.`]), Pr().varie(S, 'brN', ['He read it, and it worries him.', 'A teammate showed it to him on the bus.', 'He didn’t bring it up. He just smiled less at practice.', 'He heard it from his mother.'])];
    return Cr().avis(S, `bruit:${S.yr}:${S.d}`, surBesoin ? Pr().varie(S, 'brS', ['A rumor drives prices up', 'Your need is made public', 'You’re in the papers']) : `${cible.l}’s name is out there`, [...corps, `Would a denial be believed? Your credibility with the media is ${mot(S)}.`], surBesoin ? undefined : cible.i, { bruit: S.bruits.indexOf(b), fin: S.d + 7, options: [['Deny it publicly'], ['Find out who talked'], ['Let it pass']] });
  }
  function repondre(S, m, n) {
    const b = S.bruits?.[m.bruit]; if (!b || b.fin <= S.d) return 'The story is already dead.';
    const p = b.i != null ? S.P[b.i] : null;
    if (n === 0) {
      const cru = R() < .25 + credit(S) / 130;
      if (cru) b.fin = S.d;
      if (p) { p.moral = borne((p.moral ?? 70) + (cru ? 7 : 2), 0, 100); (S.dementis ||= []).push({ i: p.i, yr: S.yr, d: S.d }); }
      return cru ? `They believe you. ${p ? `${p.l} can breathe. If you trade him within a month, your word won’t be worth much.` : 'Prices go back to normal.'}` : 'The denial gets a few smiles. The story keeps going around.';
    }
    if (n === 1) {
      if (R() > .6) return 'Your assistant asked around. Nobody’s talking.';
      Ca().toucher(S, b.t, .02); S.bruits.push({ yr: S.yr, c: 'dette', t: b.t, fin: S.d + 30 });
      return `It came from ${ville(S, b.t)}. ${Ca().nomDG(b.t, S)} knows that you know: for a month, you’ll be asked for a little less.`;
    }
    return 'You don’t answer. It’ll blow over.';
  }
  // Une parole donnée publiquement se vérifie
  function regler(S) {
    if (S.dementis?.length) S.dementis = S.dementis.filter(x => {
      if (x.yr !== S.yr) return false;
      const p = S.P[x.i];
      if (p.t !== S.me && p.ech !== undefined) {
        bouger(S, -20); Pr().publier(S, { genre: 'Rumor', titre: `“He’s not going anywhere,” the GM said of ${p.l}`, corps: [`The general manager had denied the rumor. ${nom(p)} left anyway. The next denial will carry less weight.`] });
        return false;
      }
      if (S.d - x.d >= 30) { bouger(S, 4); return false; }
      return true;
    });
    // Les courriels pointent une rumeur par sa place : on ne vide la liste qu'à la fin de la saison
    if (S.bruits?.length && S.bruits.every(b => b.yr !== S.yr)) S.bruits = [];
  }

  /* ---------- Le repêchage ---------- */
  const PORTEE = 4; // jusqu'à quatre choix devant moi, un club peut croire mes signaux
  // Ouvre le repêchage : qui les autres visent vraiment, et ce que mon souper a révélé
  function ouvrir(S) {
    if (S.piste?.an === S.yr) return S.piste;
    const x = S.piste = { an: S.yr, noms: [], vise: {}, dits: {}, prises: [], coule: false }, s = S.semaine?.an === S.yr ? S.semaine : null;
    if (s?.souper != null) x.noms.push({ i: s.souper, src: 'souper', cru: R() < .55 });
    const classe = S.rep.classe.map(i => S.P[i]);
    S.rep.tours.slice(0, 32).forEach((t, n) => {
      if (Eng.humain(S, t.t) || R() > .5) return;
      // Il vise quelqu'un de sa propre liste ; plus le choix est haut, moins il s'en écarte
      const l = D().tableau(S, t.t, classe).map(p => p.i), large = Math.min(7, 1 + n), vrai = l[Math.max(0, n + Math.floor(R() * large) - 2)], faux = R() < .3 ? l[Math.max(0, n + Math.floor(R() * 9) - 2)] : null;
      if (vrai === undefined) return;
      x.vise[n] = vrai; x.dits[n] = faux ?? vrai;
    });
    return x;
  }
  /* Couler un nom à un journaliste, une fois par repêchage. Vraie cible ou fausse piste : eux ne le savent pas */
  function coulerNom(S, i) {
    const x = ouvrir(S);
    if (x.coule || S.P[i].droits !== undefined) return null;
    x.coule = true;
    const cru = R() < .3 + credit(S) / 170;
    x.noms.push({ i, src: 'fuite', cru, n: S.rep.n });
    return { cru };
  }
  const monProchain = S => S.rep.tours.findIndex((t, n) => n >= S.rep.n && t.t === S.me);
  // Le club au micro : prend-il celui que je semble vouloir, ou celui qu'il visait ?
  function influence(S, restants) {
    const x = S.piste; if (!x || x.an !== S.rep.an) return null;
    const n = S.rep.n, t = S.rep.tours[n].t, rang = i => restants.findIndex(p => p.i === i);
    const vise = x.vise[n], k = vise !== undefined ? rang(vise) : -1;
    if (k >= 0 && k <= Math.min(9, 2 + n) && (x.force === n || R() < .8)) return restants[k];
    for (const h of Eng.humains(S)) {
      const y = Eng.chez(S, h, () => S.piste && { p: S.piste, m: monProchain(S) });
      if (!y || y.m < 0 || y.m - n > PORTEE) continue;
      for (const z of y.p.noms) { const r = rang(z.i); if (z.cru && r >= 0 && r <= Math.min(8 + (y.m - n), 3 + n) && R() < .38) { y.p.prises.push({ t, i: z.i, n: n + 1, src: z.src }); return restants[r]; } }
    }
    return null;
  }
  // Ce qui se dit dans la salle sur les prochains clubs ; trois fois sur dix, c'est du bluff
  function dits(S) {
    const x = S.piste; if (!x || x.an !== S.rep?.an) return [];
    return Object.entries(x.dits).filter(([n, i]) => +n >= S.rep.n && +n < S.rep.n + 6 && !Eng.humain(S, S.rep.tours[n].t) && S.P[i].droits === undefined).slice(0, 3).map(([n, i]) => ({ n: +n + 1, t: S.rep.tours[n].t, i }));
  }
  // À la fermeture : l'effet de mes signaux, raconté par un journaliste
  function fermer(S) {
    const x = S.piste; if (!x || x.an !== S.rep?.an) return null;
    const mien = i => S.rep.faits.some(f => f.i === i && f.t === S.me), corps = [];
    for (const z of x.noms) {
      const p = S.P[z.i], pris = x.prises.find(y => y.i === z.i), quoi = z.src === 'souper' ? `your dinner with ${nom(p)}` : `${nom(p)}’s name, which you had leaked,`;
      if (pris) corps.push(`${ville(S, pris.t)} took ${nom(p)} ${pris.n === 1 ? '1st' : `${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(pris.n)}`}. According to our sources, ${quoi} didn’t go unnoticed.`);
      if (z.src === 'fuite') {
        // Il était là à mon tour et je l'ai ignoré : le journaliste comprend qu'il a servi
        const f = S.rep.faits.find(y => y.i === z.i), la = S.rep.faits.some(y => y.t === S.me && y.n > (z.n || 0) && y.ronde === 1 && (!f || f.n > y.n));
        if (mien(z.i)) bouger(S, 8); else if (la) { bouger(S, -10); corps.push(`You could have taken ${nom(p)} and you didn’t. The reporter figured out he’d been used as bait.`); }
      }
    }
    if (corps.length) Cr().avis(S, `piste:${S.yr}`, 'What your signals changed', corps);
    const r = x.prises.length; delete S.piste; return { corps, prises: r };
  }
  return { credit, mot, bouger, actifs, effet, convoite, couler, jour, repondre, ouvrir, coulerNom, influence, dits, fermer, libre };
})();
if (typeof module !== 'undefined') module.exports = Bruit;
