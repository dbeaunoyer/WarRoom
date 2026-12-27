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
      return { mid: m, lettre: lettreDe(m), bas, haut, court: un ? haut : `${haut}-${bas}`, long: un ? haut : `${haut} à ${bas}` };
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
    return x > .66 ? { k: 'pari', nom: 'Un pari', texte: 'Il peut éclore ou plafonner.', f: 1.7 } : x < .3 ? { k: 'sur', nom: 'Un profil sûr', texte: 'Il devrait finir près de cette cote.', f: .4 } : { k: '', nom: 'Entre les deux', texte: 'Ni un pari, ni une garantie.', f: 1 };
  }
  const force = p => profil(p)?.f ?? 1;

  /* Ce qui pousse son potentiel en ce moment : [poids, phrase] */
  function facteurs(S, p) {
    if (!p.pot || p.age > JEUNE - 1 || p.t === -2 || p.t === -1) return [];
    const l = [], G = p.p === 'G', fait = S.ph === 'season' ? S.r / Math.max(1, S.sched?.length || 82) : 1, j = p.s?.[0] || 0, t = Eng.traits(p).t;
    if (p.inj >= 60 || p.grave) l.push([-3, 'Une grosse blessure le ralentit.']);
    if (p.t >= 0 && fait > .25) {
      const min = !G && j ? p.s[14] / j / 60 : 0, dus = Math.round(82 * fait);
      if (j >= dus * (G ? .35 : .55) && (G || min >= 14)) l.push([2, G ? `Il a souvent le filet : ${j} matchs.` : `Il joue beaucoup : ${Math.round(min)} minutes par match.`]);
      else if (j < dus * (G ? .15 : .35) && !(p.inj > 14) && !p.recl) l.push([-2, `Il joue trop peu : ${j} match${j > 1 ? 's' : ''} avec le grand club.`]);
    }
    if (p.t === -4 && (p.lah?.[0] || 0) >= 12) {
      const r = Fe().roles(S, p.ferme).get(p.i);
      if (r === 'vedette') l.push([1, 'Premier rôle au club-école.']); else if (r === 'reserve') l.push([-2, 'Réserviste au club-école : peu de glace.']);
    }
    if (p.t === -3 && p.jp) {
      const x = Pa().tendance(S, p), s = Pa().saisons(S, p, 1)[0];
      if (x?.ton === 'D') l.push([-2, 'Il produit moins que l’an passé.']);
      else if (s?.s[0] >= 15 && (G ? Pa().arret(s) > .905 : Pa().normal(s) >= .82)) l.push([2, G ? 'Il domine dans son filet.' : 'Il domine sa ligue.']);
    }
    // Son travail se voit une fois qu'on le connaît
    if ((p.t !== -3 || Dr().connu(S, p) >= .5) && Math.abs(t) >= .45) l.push(t > 0 ? [1, 'Il travaille fort tous les jours.'] : [-1, 'Il compte trop sur son talent.']);
    const m = p.t >= 0 && Eng.mentor(S, p); if (m && Eng.humain(S, p.t)) l.push([1, `Son mentor, ${m.l}, l’aide.`]);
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
  const point = (n, x) => `${n} point${n > 1 ? 's' : ''} en ${x} match${x > 1 ? 's' : ''}`;
  const pourcent = x => `,${String(Math.round(x * 1000)).padStart(3, '0')}`;
  const LIEU = li => li === 'UNI' ? ['Encore l’université', 'à l’université'] : li[0] === 'E' ? ['Rester en Europe', 'en Europe'] : ['Encore le junior', 'au junior'];
  function progres(S, p) {
    const l = Pa().saisons(S, p).filter(x => x.s[0] >= 8), z = l[0], avant = l[1], t = Pa().tendance(S, p), G = p.p === 'G';
    if (!z) return null;
    const pts = Pa().pts(z);
    if (!avant || !t) return { k: 'P', q: 'Il progresse ?', r: 'Trop tôt', x: G ? `Efficacité de ${pourcent(Pa().arret(z))}, sa première saison suivie.` : `${point(pts, z.s[0])}, sa première saison suivie.` };
    const r = { V: 'Oui', P: 'Il se maintient', D: 'Non, il recule' }[t.ton];
    if (G) return { k: t.ton, q: 'Il progresse ?', r, x: `Efficacité de ${pourcent(Pa().arret(z))}, contre ${pourcent(Pa().arret(avant))} la saison d’avant.` };
    const autre = z.li !== avant.li, rythme = Math.round(Pa().pts(avant) / avant.s[0] * z.s[0]);
    return { k: t.ton, q: 'Il progresse ?', r, x: `${point(pts, z.s[0])}. ${autre ? `Il a changé de ligue : ${Pa().LIGUES[z.li][0]}.` : rythme === pts ? 'Le même rythme que la saison d’avant.' : `Au rythme de la saison d’avant, il en aurait ${rythme}.`}` };
  }
  function etape(S, p) {
    const s = Pa().saisons(S, p, 1)[0], li = s?.li || 'JQC', n = Eng.ovr(p) + Dr().erreur(S, p) * .4, eq = Pa().equivalent(S, p), jr = Fe().junior(S, p), ecole = Fe().ecoleOk(S, p) && !Pa().universitaire(S, p);
    const chez = eq ? ` Dans la grande ligue, il ferait environ ${eq} point${eq > 1 ? 's' : ''} par saison.` : '';
    // Très rare : une ou deux recrues par année sautent le club-école
    if (n >= 75 + Math.max(0, p.age - 18) * .7) return { k: 'V', e: 'pro', q: 'Sa prochaine étape ?', r: 'Les pros', x: `Assez bon pour sauter le club-école, ce qui est très rare.${chez}` };
    if (p.age >= 20 || (p.age === 19 && ecole && n >= 63)) return { k: 'V', e: 'ecole', q: 'Sa prochaine étape ?', r: 'Le club-école', x: `Il a l’âge d’y jouer contre des adultes.${chez}` };
    const [r] = LIEU(li); return { k: 'P', e: 'reste', q: 'Sa prochaine étape ?', r, x: `Puis le club-école, vers ${jr ? 20 : Math.max(20, p.age + 1)} ans.${chez}` };
  }
  function mene(S, p) {
    const c = Pa().comparable(S, p), v = vu(S, p);
    if (!c) return { k: v.mid >= 74 ? 'V' : v.mid >= 68 ? 'P' : 'D', q: 'Où ça peut mener ?', r: `Potentiel ${v.long}`, x: 'Personne dans la ligue n’a eu un parcours semblable.' };
    const G = p.p === 'G', D = p.p === 'D', r = c.ecole ? 'Resté au club-école' : c.cote >= (G ? 84 : 86) ? 'Vedette' : c.cote >= (G ? 78 : 80) ? (G ? 'Numéro un' : D ? 'Première paire' : 'Premier trio') : c.cote >= 71 ? 'Régulier' : 'Joueur de soutien';
    return { k: c.ton, q: 'Où ça peut mener ?', r, i: c.i, x: ` avait les mêmes chiffres à ${c.x.age} ans. Il a ${S.P[c.i].age} ans et joue ${c.ecole ? `au club-école ${/^[aeiouyéèêîô]/i.test(c.ville) ? 'd’' : 'de '}` : 'à '}${c.ville}, cote ${c.cote}.` };
  }
  function dossier(S, p) {
    const a = progres(S, p), b = etape(S, p), c = mene(S, p), v = vu(S, p), pr = profil(p), recule = a?.k === 'D', signe = p.k?.an > 0;
    const titre = v.mid >= 80 ? (recule ? 'Du talent, mais il recule' : 'Un espoir de premier plan') : v.mid >= 74 ? (recule ? 'Un bon espoir qui recule' : 'Un bon espoir') : v.mid >= 68 ? (recule ? 'Un espoir à risque' : pr?.k === 'pari' ? 'Un pari intéressant' : 'Un espoir de profondeur') : recule ? 'Un espoir à risque' : 'Un projet à long terme';
    const un = recule ? 'Il recule cette saison.' : a?.k === 'V' ? 'Il progresse bien.' : v.mid >= 74 ? 'Ses outils sont bons.' : 'Il lui reste du chemin à faire.', ou = LIEU(Pa().saisons(S, p, 1)[0]?.li || 'JQC')[1];
    const deux = p.droits === undefined ? (p.uni ? 'Il est libre de choisir son club.' : 'Il sera au prochain repêchage.') : p.droits !== S.me ? `Ses droits appartiennent à ${S.teams[p.droits].city}.`
      : b.e === 'pro' ? 'Il peut se battre pour un poste avec toi.' : b.e === 'ecole' ? (signe ? 'Le club-école est la bonne place pour lui.' : v.mid >= 68 ? 'Signe-le quand tu peux, et envoie-le au club-école.' : 'Un essai au club-école te dira s’il vaut un contrat.') : `Laisse-le ${ou}, puis vois au club-école.`;
    return { titre, texte: `${un} ${deux}`, q: [a, b, c].filter(Boolean), vu: v, profil: pr, facteurs: facteurs(S, p), ev: p.ev };
  }
  return { vu, profil, force, facteurs, ete, dossier };
})();
if (typeof module !== 'undefined') module.exports = Potentiel;
