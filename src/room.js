/* Le vestiaire : moral, chimie, promesses, conférences de presse et attentes du propriétaire. Aucun accès à la page. */
const Vestiaire = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const Presse = typeof News !== 'undefined' ? News : require('./news.js');
  // Intensité de chaque marché : elle grossit la pression médiatique et les réactions
  const MARCHES = (typeof E !== 'undefined' ? E : require('./engine.js')).TEAMS.map(t => ({ f: t.mf, nom: t.mf >= 1.3 ? 'Intense' : t.mf >= 1 ? 'Moyen' : 'Modeste' }));
  const R = Math.random, ri = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = a => a[Math.floor(R() * a.length)];
  const borne = x => Math.max(0, Math.min(100, x));
  const moral = p => p.moral ?? 70;
  const humeur = m => m >= 85 ? 'Emballé' : m >= 70 ? 'Satisfait' : m >= 55 ? 'Correct' : m >= 40 ? 'Contrarié' : 'Mécontent';
  const nom = p => `${p.f} ${p.l}`;

  function objectif(S) {
    const rang = (S.pred || []).indexOf(S.me) + 1 || 18;
    if (rang <= 8) return { rang: 8, texte: 'Finir parmi les huit premiers' };
    if (rang <= 21) return { rang: 16, texte: 'Faire les séries' };
    return { rang: 27, texte: 'Ne pas finir dans les cinq derniers' };
  }
  function assurer(S) {
    if (S.objAn !== S.yr) { S.objAn = S.yr; S.obj = objectif(S); S.confiance = Math.max(45, Math.min(75, S.confiance ?? 60)); S.bilanFait = false; S.chim = {}; S.promesses = []; S.conf = null; }
    const eff = Eng.roster(S, S.me);
    if (!eff.some(p => p.i === S.capitaine)) S.capitaine = eff.slice().sort((a, b) => (b.age + b.a[b.p === 'G' ? 5 : 12]) - (a.age + a.a[a.p === 'G' ? 5 : 12]))[0]?.i;
    return S;
  }

  /* ---------- Chimie ---------- */
  const unites = S => { const L = S.teams[S.me].L; return [...L.F, ...L.D]; };
  const cle = u => [...u].sort((a, b) => a - b).join('-');
  // De 0 à 100 : les matchs joués ensemble et le moral du groupe
  const chimie = (S, u) => Math.round(borne(Math.min(20, S.chim?.[cle(u)] || 0) * 3.5 + (u.reduce((s, i) => s + moral(S.P[i]), 0) / u.length - 70) + 20));
  function appliquer(S) {
    for (const p of S.P) if (p.chim) p.chim = 0;
    for (const u of unites(S)) for (const i of u) S.P[i].chim = (chimie(S, u) - 40) * .0004;
  }
  const equipe = S => { const r = Eng.roster(S, S.me); return Math.round(r.reduce((s, p) => s + moral(p), 0) / r.length); };

  // Les joueurs qui s'attendent à un grand rôle : six meilleurs attaquants, quatre meilleurs défenseurs
  function attentes(S) {
    const r = Eng.roster(S, S.me), top = (c, n) => r.filter(p => Eng.cat(p) === c).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)).slice(0, n).map(p => p.i);
    return new Set([...top('F', 6), ...top('D', 4)]);
  }
  const grandRole = S => new Set([...S.teams[S.me].L.F.slice(0, 2).flat(), ...S.teams[S.me].L.D.slice(0, 2).flat()]);

  /* ---------- Rencontres ---------- */
  const peutRencontrer = (S, p) => p.t === S.me && (p.vuDG === undefined || S.d - p.vuDG >= 10 || S.d < p.vuDG);
  // Le caractère découle des attributs et de l'âge ; il décide de ce qui porte
  const caractere = p => { const c = p.a[p.p === 'G' ? 5 : 12]; return c >= 13 ? 'competiteur' : c <= 9 ? 'sensible' : p.age <= 22 ? 'jeune' : p.age >= 32 ? 'veteran' : 'egal'; };
  const PORTRAITS = {
    competiteur: 'Compétiteur orgueilleux : il carbure aux défis, les fleurs le touchent peu.',
    sensible: 'Sensible : il a besoin de se sentir appuyé et se braque sous la pression.',
    veteran: 'Vétéran posé : il aime qu’on lui fasse confiance comme meneur.',
    jeune: 'Jeune et impressionnable : un bon mot compte beaucoup.',
    egal: 'D’humeur égale : il prend les choses comme elles viennent.',
  };
  const EFFETS = {
    ecoute: { competiteur: 4, sensible: 11, veteran: 9, jeune: 7, egal: 7 },
    confiance: { competiteur: 3, sensible: 13, veteran: 4, jeune: 11, egal: 6 },
    felicite: { competiteur: 1, sensible: 8, veteran: 3, jeune: 9, egal: 5 },
    defi: { competiteur: 11, sensible: -10, veteran: 2, jeune: -4, egal: 3 },
    meneur: { competiteur: 4, sensible: -4, veteran: 9, jeune: -5, egal: 3 },
  };
  const LIBELLES = { ecoute: 'Écouter ce qui ne va pas', confiance: 'Lui redire ta confiance', felicite: 'Le féliciter', defi: 'Le mettre au défi', meneur: 'Lui demander d’épauler les autres', promesse: 'Lui promettre un grand rôle' };
  // Les approches offertes dépendent de son moral
  function approches(p) {
    const m = moral(p), l = m < 45 ? ['ecoute', 'confiance', 'promesse'] : m < 80 ? ['felicite', 'defi', 'promesse'] : ['felicite', 'meneur', 'defi'];
    return l.filter(g => g !== 'promesse' || p.p !== 'G').map(g => [g, LIBELLES[g]]);
  }
  function rencontrer(S, i, genre) {
    const p = S.P[i];
    if (!peutRencontrer(S, p)) return { ok: false, raison: 'Tu l’as rencontré récemment. Laisse-lui du temps.' };
    let d, mot;
    if (genre === 'promesse') {
      if (p.p === 'G' || S.promesses.some(x => x.i === i)) return { ok: false, raison: 'Pas de promesse possible pour ce joueur en ce moment.' };
      S.promesses.push({ i, reste: 8, tenus: 0 }); d = 12; mot = '« Parfait. Je vais te le prouver sur la glace. »';
    } else {
      d = EFFETS[genre]?.[caractere(p)];
      if (d === undefined) return { ok: false, raison: 'Approche inconnue.' };
      if (genre === 'felicite' && !(p.fo > 0)) d -= 4; // des fleurs sans les résultats sonnent faux
      mot = d >= 7 ? '« Merci. J’avais besoin de l’entendre. »' : d > 0 ? '« Correct. On continue. »' : d === 0 ? 'Il hausse les épaules.' : '« J’en fais déjà assez. » La rencontre tourne court.';
      // Un meneur qui accepte le mandat tire le groupe avec lui
      if (genre === 'meneur' && d > 0) Eng.roster(S, S.me).forEach(x => { if (x !== p) x.moral = borne(moral(x) + 1); });
    }
    p.vuDG = S.d; p.moral = borne(moral(p) + d);
    return { ok: true, mot, effet: d };
  }

  /* ---------- Le texto : retenir un joueur qui veut partir ---------- */
  // La vraie raison du malaise sort de sa situation, pas du hasard
  function raison(S, p) {
    const role = grandRole(S);
    if (!role.has(p.i) && attentes(S).has(p.i)) return 'role';
    if (Eng.table(S).findIndex(x => x.t === S.me) >= S.teams.length / 2) return 'gagner';
    if (p.k?.an <= 1 && !p.k.prol) return 'contrat';
    return 'confiance';
  }
  const AVEUX = {
    role: 'Honnêtement ? Je me vois dans les deux premiers trios, et ce n’est pas là que tu me mets.',
    gagner: 'Je veux gagner. Là, on perd, et je ne vois pas où on s’en va.',
    contrat: 'Mon contrat achève et personne ne m’en parle. J’en conclus quoi ?',
    confiance: 'J’ai l’impression de ne plus compter pour vous autres.',
  };
  const OUVERTURES = {
    ecoute: { dit: 'Qu’est-ce qui se passe ? Je t’écoute.', pts: { competiteur: 2, sensible: 4, veteran: 3, jeune: 3, egal: 3 } },
    besoin: { dit: 'On a besoin de toi ici. Je ne veux pas te perdre.', pts: { competiteur: 1, sensible: 3, veteran: 1, jeune: 3, egal: 2 } },
    ferme: { dit: 'Tu as un contrat. J’attends que tu l’honores.', pts: { competiteur: 1, sensible: -5, veteran: -2, jeune: -3, egal: -1 } },
  };
  const REPONSES = {
    role: 'Je te donne une place dans les deux premiers trios.',
    gagner: 'Je vais renforcer l’équipe. Donne-moi 20 matchs.',
    contrat: 'On règle ta prolongation dans les prochaines semaines.',
    confiance: 'Tu fais partie du noyau. Je vais m’occuper de toi.',
    franc: 'Je ne te promettrai rien que je ne peux pas tenir.',
  };
  const texto = (S, p) => p.texto && p.texto.yr === S.yr ? p.texto : null;
  function ecrire(S, i) {
    const p = S.P[i];
    if (p.t !== S.me || !p.demande) return { ok: false, raison: 'Il n’a pas demandé à partir.' };
    if (texto(S, p)) return { ok: true, t: p.texto };
    if (!peutRencontrer(S, p)) return { ok: false, raison: 'Vous venez de vous parler. Laisse-lui quelques jours.' };
    p.texto = { yr: S.yr, tour: 0, pts: 0, fil: [['lui', 'Je ne suis plus heureux ici. Je voulais te le dire en face.']] };
    return { ok: true, t: p.texto };
  }
  // Les choix offerts au tour en cours
  function repliques(S, p) {
    const t = texto(S, p);
    if (!t || t.fini) return [];
    if (t.tour === 0) return Object.entries(OUVERTURES).map(([k, x]) => [k, x.dit]);
    return Object.entries(REPONSES).filter(([k]) => k !== 'role' || p.p !== 'G');
  }
  function texter(S, i, choix) {
    const p = S.P[i], t = texto(S, p);
    if (!t || !repliques(S, p).some(([k]) => k === choix)) return null;
    const c = caractere(p);
    if (t.tour === 0) {
      t.pts += OUVERTURES[choix].pts[c]; t.tour = 1; t.cause = raison(S, p);
      t.fil.push(['moi', OUVERTURES[choix].dit], ['lui', (choix === 'ferme' ? 'Si tu le prends comme ça… ' : '') + AVEUX[t.cause]]);
      return t;
    }
    // Répondre à la vraie raison porte ; à côté, ça sonne creux
    const juste = choix === t.cause, franc = choix === 'franc';
    t.pts += juste ? 8 : franc ? { competiteur: 2, sensible: -2, veteran: 6, jeune: -1, egal: 3 }[c] : 0;
    t.fil.push(['moi', REPONSES[choix]]);
    t.fini = true; t.reste = t.pts >= 8; p.vuDG = S.d;
    if (!franc && choix !== 'confiance') {
      const type = choix === 'role' ? undefined : choix;
      S.promesses = S.promesses.filter(x => x.i !== i);
      S.promesses.push({ i, type, reste: { role: 8, gagner: 20, contrat: 15 }[choix], tenus: 0 });
    }
    if (t.reste) { p.demande = false; p.moral = borne(Math.max(62, moral(p) + 14)); }
    else p.moral = borne(moral(p) + (franc ? 1 : 3));
    t.fil.push(['lui', t.reste
      ? (juste ? 'OK. Si tu tiens parole, je reste, et je vais tout donner.' : 'Au moins, tu es franc. Je vais finir ce que j’ai commencé ici.')
      : (juste || franc ? 'J’ai besoin de plus que ça. Ma demande tient toujours.' : 'Ce n’est pas de ça que je te parlais. Ma demande tient toujours.')]);
    return t;
  }
  function ignorer(S, i) {
    const p = S.P[i];
    if (p.t !== S.me || !p.demande || p.ignore === S.yr) return null;
    p.ignore = S.yr; p.moral = borne(moral(p) - 8);
    const fuite = R() < .5;
    if (fuite) Presse.publier(S, { genre: 'Vestiaire', titre: `${p.l} attend toujours une réponse`, corps: [`${nom(p)} a demandé un échange et la direction n’aurait pas donné suite, selon son entourage.`] });
    return { fuite };
  }

  /* ---------- Conférences de presse ---------- */
  const QUESTIONS = [
    { si: 'defaite', q: 'Les revers s’accumulent. Qu’est-ce qui ne va pas ?', choix: [['Je prends le blâme.', 4, -3, 'Le vestiaire apprécie. En haut, on fronce les sourcils.'], ['Les gars doivent en donner plus.', -5, 3, 'Le propriétaire aime la fermeté, les joueurs moins.'], ['On reste calmes, la saison est longue.', 1, 0, 'Une réponse prudente, vite oubliée.']] },
    { si: 'victoire', q: 'Votre équipe roule. Jusqu’où peut-elle aller ?', choix: [['Jusqu’à la Coupe.', 3, 3, 'La ville s’emballe. Il faudra livrer.'], ['Un match à la fois.', 1, 1, 'Sobre et efficace.'], ['On n’a encore rien gagné.', -2, 2, 'Certains joueurs auraient aimé une fleur.']] },
    { si: 'tout', q: 'Des rumeurs d’échange circulent. Un commentaire ?', choix: [['Personne ne part, je crois en ce groupe.', 5, -1, 'Les joueurs respirent.'], ['Tout le monde est évalué.', -5, 2, 'Le vestiaire se crispe.'], ['Je ne commente pas les rumeurs.', 0, 0, 'Les journalistes restent sur leur faim.']] },
    { si: 'tout', q: 'Les partisans trouvent que les billets coûtent cher pour le spectacle offert. Votre réponse ?', choix: [['On leur doit un meilleur effort.', -1, 2, 'Le message passe bien à l’extérieur.'], ['Ils n’ont qu’à voir nos efforts à l’entraînement.', 2, -3, 'La sortie fait jaser, pas en bien.'], ['On les remercie de leur appui.', 0, 1, 'Rien pour faire les manchettes.']] },
  ];
  function repondre(S, n) {
    if (!S.conf) return null;
    const [texte, m, c, suite] = QUESTIONS[S.conf.n].choix[n];
    Eng.roster(S, S.me).forEach(p => p.moral = borne(moral(p) + m));
    S.confiance = borne(S.confiance + c); S.conf = null;
    Presse.publier(S, { genre: 'Conférence de presse', titre: `« ${texte.replace(/\.$/, '')} »`, corps: [`Rencontré par les journalistes, le directeur général n’a pas esquivé la question.`, suite] });
    return suite;
  }
  const question = S => S.conf ? { texte: QUESTIONS[S.conf.n].q, choix: QUESTIONS[S.conf.n].choix.map(c => c[0]) } : null;

  /* ---------- Après chaque journée ---------- */
  function apres(S, matchs, ph) {
    assurer(S);
    const b = (matchs || []).find(z => z.h === S.me || z.a === S.me);
    if (S.conf && S.d - S.conf.d > 5) { S.conf = null; S.confiance = borne(S.confiance - 2); }
    if (b) {
      const k = b.h === S.me ? 0 : 1, gagne = b.s[k] > b.s[1 - k];
      const L = S.teams[S.me].L, habilles = new Set([...L.F.flat(), ...L.D.flat(), ...L.G]), veut = attentes(S), role = grandRole(S);
      const pression = gagne ? 1 : MARCHES[S.me].f;
      const cap = S.P[S.capitaine], meneur = cap && moral(cap) >= 70 ? .3 : 0;
      for (const p of Eng.roster(S, S.me)) {
        let m = moral(p) + (gagne ? 1.1 : -pression) + (70 - moral(p)) * .03 + meneur;
        if (!habilles.has(p.i) && !p.inj) m -= Eng.ovr(p) >= 68 ? 1.8 : .4;
        else if (veut.has(p.i) && !role.has(p.i) && !p.inj) m -= 1.2;
        p.moral = borne(m);
        if (moral(p) < 35 && Eng.ovr(p) >= 72 && !p.demande) { p.demande = true; Presse.publier(S, { genre: 'Vestiaire', titre: `${p.l} voudrait changer d’air`, corps: [`Selon son entourage, ${nom(p)} n’est plus heureux et aimerait être échangé.`, 'Une rencontre avec la direction pourrait encore arranger les choses.'] }); }
        else if (moral(p) >= 55) p.demande = false;
      }
      for (const u of unites(S)) S.chim[cle(u)] = (S.chim[cle(u)] || 0) + 1;
      S.promesses = S.promesses.filter(x => {
        const p = S.P[x.i];
        if (p.t !== S.me) return false;
        if (p.inj) return true;
        x.reste--; if (x.type === 'gagner' ? gagne : role.has(x.i)) x.tenus++;
        // Une prolongation signée règle la promesse sur-le-champ
        const signe = x.type === 'contrat' && (p.k?.prol || p.k?.an > 1);
        if (x.reste > 0 && !signe) return true;
        const tenue = x.type === 'contrat' ? signe : x.type === 'gagner' ? x.tenus >= 10 : x.tenus >= 6;
        if (!tenue && x.type !== undefined) p.demande = true;
        p.moral = borne(moral(p) + (tenue ? 8 : -25));
        Presse.note(S, tenue ? `Promesse tenue envers ${nom(p)}.` : `${nom(p)} : la promesse ${x.type === 'gagner' ? 'd’une équipe gagnante' : x.type === 'contrat' ? 'de prolongation' : 'de temps de glace'} n’a pas été tenue.`);
        return false;
      });
      if (ph === 'season') {
        const rang = Eng.table(S).findIndex(x => x.t === S.me) + 1;
        S.confiance = borne(S.confiance + ((gagne ? .5 : -.5) + (rang <= S.obj.rang ? .3 : -.4)) * MARCHES[S.me].f);
        const recents = S.res.slice(0, S.r).map(r => r.find(z => z.h === S.me || z.a === S.me)).filter(Boolean).slice(-3).map(z => z.s[z.h === S.me ? 0 : 1] > z.s[z.h === S.me ? 1 : 0]);
        const serie = recents.length === 3 && recents.every(x => x === recents[0]);
        if (!S.conf && R() < (serie ? .45 : .1) * MARCHES[S.me].f * [.35, .7, 1.1][S.dose ?? 1]) {
          const genre = serie ? (recents[0] ? 'victoire' : 'defaite') : 'tout';
          const choix = QUESTIONS.map((q, n) => [q, n]).filter(([q]) => q.si === genre);
          S.conf = { n: pick(choix)[1], d: S.d };
        }
      }
    }
    // Bilan du propriétaire à la fin de la saison régulière
    if (ph === 'season' && S.ph !== 'season' && !S.bilanFait) {
      S.bilanFait = true;
      const rang = Eng.table(S).findIndex(x => x.t === S.me) + 1, atteint = S.obj.rang === 16 ? Eng.enSeries(S, S.me) : rang <= S.obj.rang;
      S.confiance = borne(S.confiance + (atteint ? 15 : -20));
      Presse.publier(S, { genre: 'Propriétaire', titre: atteint ? 'Mission accomplie, dit le propriétaire' : 'Le propriétaire est déçu', corps: [`Objectif de la saison : ${S.obj.texte.toLowerCase()}. L’équipe termine au ${rang === 1 ? '1er' : rang + 'e'} rang.`, atteint ? 'La direction a sa pleine confiance pour la suite.' : S.confiance < 25 ? 'En coulisses, on dit que le prochain faux pas sera le dernier.' : 'On s’attend à des correctifs cet été.'] });
    }
    appliquer(S);
  }
  return { ecrire, texter, repliques, texto, ignorer, caractere, PORTRAITS, approches, MARCHES, moral, humeur, assurer, chimie, equipe, peutRencontrer, rencontrer, question, repondre, apres, appliquer };
})();
if (typeof module !== 'undefined') module.exports = Vestiaire;
