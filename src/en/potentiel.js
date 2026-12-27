/* Fabriqué par outils/anglais.js à partir de src/potentiel.js : ne pas modifier ici. */
/* Le potentiel d'un jeune, tel que ton club le voit. Aucun accès à la page.
   Personne ne connaît le vrai plafond d'un joueur (p.pot) : on en a une fourchette, qui se resserre avec l'âge et les matchs vus,
   et qui peut être décalée. Le potentiel bouge aussi, pour des raisons qu'on peut lire dans la fiche. */
const Potentiel = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const Dr = () => typeof Repechage !== 'undefined' ? Repechage : require('./draft.js'), Pa = () => typeof Parcours !== 'undefined' ? Parcours : require('./parcours.js'), Fe = () => typeof Ferme !== 'undefined' ? Ferme : require('./farm.js');
  const R = Math.random, borne = (x, a, b) => Math.max(a, Math.min(b, x));
  const fige = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
  const JEUNE = 23, lettreDe = x => Dr().cote({ pot: x });

  // Ce qu'on sait d'un joueur déjà chez les pros ou au club-école, de 0 à 1
  function acquis(S, p) {
    const sien = p.t === S.me || (p.t === -4 && p.ferme === S.me);
    return borne([.4, .5, .6, .7, .8, .88, .95][Math.max(0, p.age - 18)] + ((p.mj || 0) + (p.s?.[0] || 0)) / 400 - (sien ? 0 : .12), .3, 1);
  }
  /* La fourchette : mid (l'opinion), bas et haut, et les lettres qui vont avec */
  function vu(S, p) {
    const cote = Eng.ovr(p), vrai = Dr().plafondJoueur(p), rend = (mid, demi) => {
      const m = borne(Math.round(mid), cote, 96), bas = lettreDe(Math.max(cote, m - demi)), haut = lettreDe(Math.min(96, m + demi)), un = bas === haut;
      return { mid: m, lettre: lettreDe(m), bas, haut, court: un ? haut : `${haut}-${bas}`, long: un ? haut : `${haut} to ${bas}` };
    };
    if (p.t === -3) {
      const k = Dr().connu(S, p), aj = S.semaine?.an === S.yr ? S.semaine.aj?.[p.i] || 0 : 0;
      return rend(vrai + Dr().erreur(S, p) + aj, 1.5 + 4 * (1 - k));
    }
    if (p.age > 24 || vrai <= cote) return rend(vrai, 0);
    const c = acquis(S, p); if (c >= .96) return rend(vrai, 0);
    // L'opinion du repêchage le suit ; sinon, chaque club a la sienne, toujours la même
    const e = p.err !== undefined ? p.err : (fige(p.i, S.me + 5) - fige(p.i + 41, 88)) * 18;
    return rend(vrai + e * (1 - c), 1.5 + 4 * (1 - c));
  }

  /* Sûr ou pari : un pari a plus de chances de tout changer, vers le haut comme vers le bas. */
  function profil(p) {
    if (!p.pot || p.age > JEUNE) return null;
    const x = fige(p.i * 1.37, 91) - Eng.traits(p).t * .25;
    return x > .66 ? { k: 'pari', nom: 'A gamble', texte: 'He could break out or level off.', f: 1.7 } : x < .3 ? { k: 'sur', nom: 'A safe profile', texte: 'He should finish close to this rating.', f: .4 } : { k: '', nom: 'In between', texte: 'Not a gamble, not a guarantee.', f: 1 };
  }
  const force = p => profil(p)?.f ?? 1;

  /* Ce qui pousse son potentiel en ce moment : [poids, phrase] */
  function facteurs(S, p) {
    if (!p.pot || p.age > JEUNE - 1 || p.t === -2 || p.t === -1) return [];
    const l = [], G = p.p === 'G', fait = S.ph === 'season' ? S.r / Math.max(1, S.sched?.length || 82) : 1, j = p.s?.[0] || 0, t = Eng.traits(p).t;
    if (p.inj >= 60 || p.grave) l.push([-3, 'A big injury is slowing him down.']);
    if (p.t >= 0 && fait > .25) {
      const min = !G && j ? p.s[14] / j / 60 : 0, dus = Math.round(82 * fait);
      if (j >= dus * (G ? .35 : .55) && (G || min >= 14)) l.push([2, G ? `He gets the net often: ${((n,m)=>n+" "+(+n===1?m:m+"s"))(j,'game')}.` : `He plays a lot: ${((n,m)=>n+" "+(+n===1?m:m+"s"))(Math.round(min),'minute')} per game.`]);
      else if (j < dus * (G ? .15 : .35) && !(p.inj > 14) && !p.recl) l.push([-2, `He plays too little: ${j} game${j !== 1 ? 's' : ''} with the big club.`]);
    }
    if (p.t === -4 && (p.lah?.[0] || 0) >= 12) {
      const r = Fe().roles(S, p.ferme).get(p.i);
      if (r === 'vedette') l.push([1, 'Top role on the farm team.']); else if (r === 'reserve') l.push([-2, 'Extra on the farm team: little ice time.']);
    }
    if (p.t === -3 && p.jp) {
      const x = Pa().tendance(S, p), s = Pa().saisons(S, p, 1)[0];
      if (x?.ton === 'D') l.push([-2, 'He’s producing less than last year.']);
      else if (s?.s[0] >= 15 && (G ? Pa().arret(s) > .905 : Pa().normal(s) >= .82)) l.push([2, G ? 'He dominates in his net.' : 'He dominates his league.']);
    }
    // Son travail se voit une fois qu'on le connaît
    if ((p.t !== -3 || Dr().connu(S, p) >= .5) && Math.abs(t) >= .45) l.push(t > 0 ? [1, 'He works hard every day.'] : [-1, 'He relies too much on his talent.']);
    const m = p.t >= 0 && Eng.mentor(S, p); if (m && Eng.humain(S, p.t)) l.push([1, `His mentor, ${m.l}, is helping him.`]);
    return l;
  }
  // La fin de la saison, avant que les compteurs repartent : le potentiel suit ce que l'année a montré
  // Les bonnes raisons sont un peu plus fréquentes que les mauvaises : le .75 garde la ligue au même niveau d'une année à l'autre
  function ete(S) {
    for (const p of S.P) {
      const l = facteurs(S, p); if (!l.length) continue;
      const total = l.reduce((a, x) => a + x[0], 0) - .75, brut = Math.round(borne(total * (.35 + R() * .6) * Math.sqrt(force(p)), -4, 3));
      // Plus on est près du sommet, plus il est rare de monter encore
      const d = brut > 0 && p.pot >= 82 && R() < .8 ? 0 : brut; if (!d) continue;
      const avant = p.pot; p.pot = Math.round(borne(p.pot + d, Eng.ovr(p), 95)); const fait = p.pot - avant; if (!fait) continue;
      const org = p.t >= 0 ? p.t : p.t === -4 ? p.ferme : p.droits; if (org === undefined || !Eng.humain(S, org)) continue;
      const mot = l.filter(x => Math.sign(x[0]) === Math.sign(fait)).sort((a, b) => Math.abs(b[0]) - Math.abs(a[0]))[0]?.[1];
      p.ev = [2026 + S.yr - 1, fait, mot]; if (Math.abs(fait) >= 2) p.reval = { d: fait, age: p.age + 1, m: mot };
    }
  }

  /* ---------- Le dossier d'un espoir, en clair ---------- */
  const point = (n, x) => `${n} point${n !== 1 ? 's' : ''} in ${x} game${x !== 1 ? 's' : ''}`;
  const pourcent = x => `.${String(Math.round(x * 1000)).padStart(3, '0')}`;
  const LIEU = li => li === 'UNI' ? ['More college', 'in college'] : li[0] === 'E' ? ['Stay in Europe', 'in Europe'] : ['More junior', 'in junior'];
  function progres(S, p) {
    const l = Pa().saisons(S, p).filter(x => x.s[0] >= 8), z = l[0], avant = l[1], t = Pa().tendance(S, p), G = p.p === 'G';
    if (!z) return null;
    const pts = Pa().pts(z);
    if (!avant || !t) return { k: 'P', q: 'Is he improving?', r: 'Too early', x: G ? `Save percentage of ${pourcent(Pa().arret(z))}, his first tracked season.` : `${point(pts, z.s[0])}, his first tracked season.` };
    const r = { V: 'Yes', P: 'He’s holding steady', D: 'No, he’s slipping' }[t.ton];
    if (G) return { k: t.ton, q: 'Is he improving?', r, x: `Save percentage of ${pourcent(Pa().arret(z))}, versus ${pourcent(Pa().arret(avant))} the season before.` };
    const autre = z.li !== avant.li, rythme = Math.round(Pa().pts(avant) / avant.s[0] * z.s[0]);
    return { k: t.ton, q: 'Is he improving?', r, x: `${point(pts, z.s[0])}. ${autre ? `He changed leagues: ${Pa().LIGUES[z.li][0]}.` : rythme === pts ? 'Same pace as the season before.' : `At last season’s pace, he’d have ${rythme}.`}` };
  }
  function etape(S, p) {
    const s = Pa().saisons(S, p, 1)[0], li = s?.li || 'JQC', n = Eng.ovr(p) + Dr().erreur(S, p) * .4, eq = Pa().equivalent(S, p), jr = Fe().junior(S, p), ecole = Fe().ecoleOk(S, p) && !Pa().universitaire(S, p);
    const chez = eq ? ` In the big league, he’d get about ${eq} point${eq !== 1 ? 's' : ''} per season.` : '';
    // Très rare : une ou deux recrues par année sautent le club-école
    if (n >= 75 + Math.max(0, p.age - 18) * .7) return { k: 'V', e: 'pro', q: 'His next step?', r: 'The pros', x: `Good enough to skip the farm team, which is very rare.${chez}` };
    if (p.age >= 20 || (p.age === 19 && ecole && n >= 63)) return { k: 'V', e: 'ecole', q: 'His next step?', r: 'The farm team', x: `He’s old enough to play there against men.${chez}` };
    const [r] = LIEU(li); return { k: 'P', e: 'reste', q: 'His next step?', r, x: `Then the farm team, around age ${jr ? 20 : Math.max(20, p.age + 1)}.${chez}` };
  }
  function mene(S, p) {
    const c = Pa().comparable(S, p), v = vu(S, p);
    if (!c) return { k: v.mid >= 74 ? 'V' : v.mid >= 68 ? 'P' : 'D', q: 'Where can this lead?', r: `Potential ${v.long}`, x: 'Nobody in the league has had a similar path.' };
    const G = p.p === 'G', D = p.p === 'D', r = c.ecole ? 'Stayed on the farm' : c.cote >= (G ? 84 : 86) ? 'Star' : c.cote >= (G ? 78 : 80) ? (G ? 'Number one' : D ? 'Top pair' : 'Top line') : c.cote >= 71 ? 'Regular' : 'Role player';
    return { k: c.ton, q: 'Where can this lead?', r, i: c.i, x: ` had the same numbers at age ${c.x.age}. He’s ${S.P[c.i].age} and plays ${c.ecole ? 'on the farm team in ' : 'in '}${c.ville}, rated ${c.cote}.` };
  }
  function dossier(S, p) {
    const a = progres(S, p), b = etape(S, p), c = mene(S, p), v = vu(S, p), pr = profil(p), recule = a?.k === 'D', signe = p.k?.an > 0;
    const titre = v.mid >= 80 ? (recule ? 'Talent, but he’s slipping' : 'A top prospect') : v.mid >= 74 ? (recule ? 'A good prospect who’s slipping' : 'A good prospect') : v.mid >= 68 ? (recule ? 'A risky prospect' : pr?.k === 'pari' ? 'An interesting gamble' : 'A depth prospect') : recule ? 'A risky prospect' : 'A long-term project';
    const un = recule ? 'He’s slipping this season.' : a?.k === 'V' ? 'He’s improving well.' : v.mid >= 74 ? 'His tools are good.' : 'He still has a ways to go.', ou = LIEU(Pa().saisons(S, p, 1)[0]?.li || 'JQC')[1];
    const deux = p.droits === undefined ? (p.uni ? 'He’s free to choose his team.' : 'He’ll be in the next draft.') : p.droits !== S.me ? `His rights belong to ${S.teams[p.droits].city}.`
      : b.e === 'pro' ? 'He can battle for a spot with you.' : b.e === 'ecole' ? (signe ? 'The farm team is the right place for him.' : v.mid >= 68 ? 'Sign him when you can, and send him to the farm.' : 'A tryout on the farm team will tell you if he’s worth a contract.') : `Leave him ${ou}, then see on the farm team.`;
    return { titre, texte: `${un} ${deux}`, q: [a, b, c].filter(Boolean), vu: v, profil: pr, facteurs: facteurs(S, p), ev: p.ev };
  }
  return { vu, profil, force, facteurs, ete, dossier };
})();
if (typeof module !== 'undefined') module.exports = Potentiel;
