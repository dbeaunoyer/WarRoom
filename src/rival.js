/* Le DG rival : un seul à la fois, celui avec qui les accrochages s'accumulent. Deux ou trois fois par saison, il tente un
   coup et tu réponds. S.rival : { t, nom, yr, chaud (0 à 100), h: [{ yr, d, ete, t }], mm: [V, D], ser: [V, D], vol,
   an, coups, proch, dern, att, vise, cible, defi, pari }. Avant d'être ton rival, un DG garde sa chaleur dans S.dgs[t].chaud.
   Pas de rival dans une ligue à plusieurs. Aucun accès à la page. */
const Rival = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const Pr = () => typeof News !== 'undefined' ? News : require('./news.js'), Ca = () => typeof Carriere !== 'undefined' ? Carriere : require('./carriere.js');
  const C = () => typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js'), V = () => typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js');
  const R = Math.random, ri = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = l => l[Math.floor(R() * l.length)], borne = x => Math.max(0, Math.min(100, x));
  const SEUIL = 3, COUPS = 3, DELAI = 8;
  const cur = S => !S.ligue && S.rival && S.rival.t !== S.me ? S.rival : null;
  const fam = r => r.nom.split(' ').at(-1), qui = (S, t) => fam({ nom: Ca().nomDG(t, S) }), ville = (S, t) => S.teams[t].city, nom = p => `${p.f} ${p.l}`;
  const fans = (S, x) => { S.fans = borne((S.fans ?? 50) + x); }, conf = (S, x) => { S.confiance = borne((S.confiance ?? 60) + x); };
  const moral = (S, x) => { for (const p of Eng.roster(S, S.me)) p.moral = borne(V().moral(p) + x); };
  const chauffe = (r, x) => { r.chaud = borne(r.chaud + x); };
  const dire = (S, r, t) => { r.h.unshift({ yr: S.yr, d: S.d, ...(S.ph === 'intersaison' ? { ete: 1 } : {}), t }); r.h.length = Math.min(r.h.length, 6); };

  function nouveau(S, t, pourquoi) {
    if (S.ligue || t === S.me) return null;
    const r = S.rival = { t, nom: Ca().nomDG(t, S), yr: S.yr, chaud: 40, h: [], mm: [0, 0], ser: [0, 0], vol: 0, an: S.yr, coups: 0, proch: S.d + ri(5, 12) };
    dire(S, r, pourquoi);
    Pr().publier(S, { genre: 'Direction', titre: `${r.nom} en a contre toi`, corps: [`Entre toi et ${r.nom}, de ${ville(S, t)}, c’est devenu personnel.`, pourquoi, 'Attends-toi à entendre parler de ce club cette saison.'] });
    return r;
  }
  /* Un accrochage avec un DG. Avec le rival, il s'ajoute à l'histoire ; avec un autre, il s'accumule jusqu'à en faire un rival. */
  function accrocher(S, t, x, texte, vol = 0) {
    if (S.ligue || t === S.me || t < 0) return;
    const r = cur(S), g = Ca().assurer(S).dgs[t]; if (!g) return;
    if (r) { if (r.t !== t) { g.chaud = Math.min(5, (g.chaud || 0) + x); return; } chauffe(r, x * 6); r.vol += vol; if (texte) dire(S, r, texte); return; }
    g.chaud = (g.chaud || 0) + x;
    if (g.chaud >= SEUIL && S.rivalFin !== S.yr) { const n = nouveau(S, t, texte); if (n) { n.vol = vol; g.chaud = 0; } }
  }
  // Sans accrochage, un voisin de classement finit par devenir le rival
  function trouver(S) {
    const l = Ca().assurer(S).dgs, moi = S.teams[S.me], T = Eng.table(S).map(x => x.t), ici = T.indexOf(S.me);
    const t = S.teams.map(x => x.id).filter(t => !Eng.humain(S, t)).map(t => ({ t, x: (l[t].chaud || 0) * 10 + l[t].rancune * 60 + (S.teams[t].conf === moi.conf ? 4 : 0) + (S.teams[t].div === moi.div ? 6 : 0) - Math.abs(T.indexOf(t) - ici) * .3 })).sort((a, b) => b.x - a.x)[0].t;
    return nouveau(S, t, `${ville(S, t)} et toi, vous courez après la même place.`);
  }

  /* ---------- Ses coups ---------- */
  const prochains = (S, r) => S.ph !== 'season' ? 0 : S.sched.slice(S.r).filter(j => j.some(g => g.includes(S.me) && g.includes(r.t))).length;
  const visable = S => Eng.roster(S, S.me).filter(p => C().prolongeable(S, p) && Eng.ovr(p) >= 74).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)).slice(0, 4);
  const jeuneDe = (S, r) => Eng.roster(S, r.t).filter(p => p.k.an === 1 && !p.k.prol && Eng.ovr(p) >= 72 && p.age <= 24 && !C().autonome(p)).sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0];
  const choix4 = (S, t) => (S.choix || []).find(c => c.an === S.yr + 1 && c.ronde === 4 && c.orig === t && c.t === t && !c.cond);
  const CITE = {
    vise: ['Le contrat finit, j’appelle. C’est mon travail.', 'Un joueur comme lui mérite qu’on le veuille pour vrai.', 'Tu avais juste à le signer avant.'],
    media: ['Il y a des clubs qui parlent beaucoup pour ce qu’ils gagnent.', 'Moi, je n’ai jamais eu peur de cette équipe-là.', 'Ils achètent des noms. Nous, on bâtit une équipe.', 'On va voir s’ils tiennent jusqu’au printemps.'],
    pari: ['Ton club contre le mien, au prochain match. Tu embarques ?', 'On arrête de se parler par les journaux. On règle ça sur la glace.', 'Si tu es si sûr de ton équipe, mets quelque chose sur la table.'],
    ligue: ['Je leur ai juste raconté comment tu négocies.', 'Ils m’ont demandé mon avis. Je l’ai donné.', 'Il faut bien que quelqu’un les avertisse.'],
    treve: ['On perd notre temps, tous les deux. On passe à autre chose ?', 'J’ai une équipe à gérer, et toi aussi. Je suis prêt à tourner la page.', 'Ça commence à nuire à nos joueurs. On arrête ?'],
  };
  const COUP = {
    vise: {
      quand: (S, r) => { const p = pick(visable(S)); return p ? { i: p.i } : null; },
      poser: (S, r, a) => { r.vise = { i: a.i, yr: S.yr }; const j = jeuneDe(S, r); if (j) a.j = j.i; },
      titre: (S, r) => `${fam(r)} vise ton joueur`,
      texte: (S, r, a) => `${fam(r)} a appelé l’agent de ${nom(S.P[a.i])}. L’agent te demande maintenant 6 % de plus. S’il n’a pas signé le 1er juillet, ${ville(S, r.t)} lui fera une offre.`,
      choix: (S, r, a) => { const p = S.P[a.i], j = a.j != null && S.P[a.j]; return [
        { k: 'signe', nom: 'Négocier sa prolongation', but: `Tu règles le contrat de ${p.l} avant l’été.`, effet: { plus: 'S’il signe, tes partisans aiment ça', moins: 'Il coûte 6 % de plus' } },
        { k: 'parle', nom: 'Répliquer dans les médias', but: '« Qu’il s’occupe de son vestiaire. »', effet: { ...V().indice({ fans: 4 }), moins: 'La rivalité monte' } },
        ...(j ? [{ k: 'vole', nom: `Viser ${j.l} à ton tour`, but: `Le jeune de ${ville(S, r.t)} finit aussi son contrat : ${j.p}, ${j.age} ans, cote ${Eng.ovr(j)}. Son agent accepte d’attendre l’été.`, effet: { gage: 'Une cible d’offre hostile le 1er juillet' } }] : []),
        { k: 'rien', nom: 'Ne rien faire', but: 'Tu as encore le temps de le signer d’ici l’été.', effet: {} }]; },
      faire: (S, r, a, k) => { const p = S.P[a.i]; dire(S, r, `${fam(r)} a tourné autour de ${nom(p)}.`);
        if (k === 'parle') { fans(S, 4); chauffe(r, 10); return `Tes partisans t’appuient. ${ville(S, r.t)} n’a pas aimé.`; }
        if (k === 'vole') { r.cible = { i: a.j, yr: S.yr }; chauffe(r, 5); return `L’agent de ${S.P[a.j].l} attendra ton offre le 1er juillet.`; }
        return k === 'signe' ? 'À toi de t’entendre avec son agent.' : 'Tu laisses passer. Pour l’instant.'; },
    },
    media: {
      quand: () => ({}), titre: (S, r) => `${fam(r)} parle contre toi`,
      texte: (S, r) => `${fam(r)} a parlé de ton club devant les caméras de ${ville(S, r.t)}. Tes joueurs l’ont entendu, tes partisans aussi.`,
      choix: (S, r) => [
        { k: 'parle', nom: 'Répondre sur le même ton', but: 'Ta réponse fait le tour de la ligue.', effet: { ...V().indice({ fans: 4, conf: -2 }), moins: 'Déplaît un peu au proprio. La rivalité monte' } },
        ...(prochains(S, r) ? [{ k: 'glace', nom: 'Laisser tes joueurs répondre', but: `Tu affiches sa phrase dans le vestiaire avant le prochain match contre ${ville(S, r.t)}.`, effet: { plus: 'Victoire : partisans et vestiaire contents', moins: 'Défaite : tu as l’air fou' } }] : []),
        { k: 'rien', nom: 'Ne pas répondre', but: 'Tu ne lui donnes pas cette satisfaction.', effet: V().indice({ fans: -1, conf: 2 }) }],
      faire: (S, r, a, k) => { dire(S, r, `${fam(r)} a parlé contre toi dans les médias.`);
        if (k === 'parle') { fans(S, 4); conf(S, -2); chauffe(r, 12); return 'Ta réponse fait les manchettes.'; }
        if (k === 'glace') { r.defi = 1; return 'La phrase est affichée au mur du vestiaire.'; }
        fans(S, -1); conf(S, 2); return 'L’histoire meurt d’elle-même.'; },
    },
    pari: {
      quand: (S, r) => prochains(S, r) ? {} : null, titre: (S, r) => `${fam(r)} te lance un pari`,
      texte: (S, r) => `${fam(r)} t’appelle pour parier sur le prochain match entre vos deux clubs.`,
      choix: (S, r) => [
        ...(choix4(S, S.me) && choix4(S, r.t) ? [{ k: 'choix', nom: 'Parier un choix de 4e ronde', but: `Le perdant donne son choix de ${2026 + S.yr}.`, effet: { gage: 'Un choix à gagner ou à perdre' } }] : []),
        { k: 'chandail', nom: 'Parier l’honneur', but: 'Le perdant porte le chandail de l’autre club devant les journalistes.', effet: { plus: 'Victoire : plaît beaucoup aux partisans', moins: 'Défaite : leur déplaît autant' } },
        { k: 'rien', nom: 'Refuser', but: 'Tu as autre chose à faire.', effet: V().indice({ fans: -2 }) }],
      faire: (S, r, a, k) => { if (k === 'rien') { fans(S, -2); dire(S, r, 'Tu as refusé son pari.'); return `${fam(r)} va le raconter à tout le monde.`; } r.pari = k; return 'Pari tenu. Le prochain match entre vous deux décidera.'; },
    },
    ligue: {
      quand: (S, r) => ({ l: S.teams.map(x => x.id).filter(t => t !== r.t && !Eng.humain(S, t)).sort(() => R() - .5).slice(0, 3) }),
      poser: (S, r, a) => a.l.forEach(t => Ca().toucher(S, t, -.04)), titre: (S, r) => `${fam(r)} parle dans ton dos`,
      texte: (S, r, a) => `${fam(r)} a appelé les DG de ${ville(S, a.l[0])}, ${ville(S, a.l[1])} et ${ville(S, a.l[2])} pour parler contre toi. Ces trois clubs te demandent maintenant plus cher dans un échange.`,
      choix: () => [
        { k: 'appel', nom: 'Appeler les trois DG', but: 'Tu leur donnes ta version.', effet: { plus: 'Leur prix redevient normal', moins: 'La rivalité monte' } },
        { k: 'parle', nom: 'Tout raconter aux journalistes', but: 'Tout le monde saura comment ça s’est passé.', effet: { ...V().indice({ fans: 4 }), moins: 'Les trois clubs restent méfiants' } },
        { k: 'rien', nom: 'Laisser faire', but: 'Leur méfiance va s’effacer avec les mois.', effet: V().indice({ conf: 2 }) }],
      faire: (S, r, a, k) => { dire(S, r, `${fam(r)} a parlé contre toi à trois autres DG.`);
        if (k === 'appel') { a.l.forEach(t => { const g = S.dgs[t]; g.rancune = Math.max(0, g.rancune - .04); }); chauffe(r, 10); return `Les trois DG ont compris. ${fam(r)} l’a très mal pris.`; }
        if (k === 'parle') { fans(S, 4); return 'L’histoire est sortie. Les partisans sont de ton bord.'; }
        conf(S, 2); return 'Tu gardes ton calme, et le propriétaire l’a remarqué.'; },
    },
    treve: {
      quand: (S, r) => r.yr < S.yr && r.h.length > 3 ? {} : null, titre: (S, r) => `${fam(r)} propose une trêve`,
      texte: (S, r) => `${fam(r)} t’appelle sans journaliste autour. Cette chicane dure depuis ${S.yr - r.yr > 1 ? `${S.yr - r.yr} ans` : 'l’an passé'}.`,
      choix: () => [
        { k: 'oui', nom: 'Accepter la trêve', but: 'Ce DG redevient ouvert à tes échanges. Un autre rival viendra peut-être.', effet: { plus: 'La rivalité est finie', moins: 'Déplaît un peu aux partisans' } },
        { k: 'rien', nom: 'Refuser', but: 'Pas après tout ça.', effet: { ...V().indice({ fans: 3 }), moins: 'La rivalité monte' } }],
      faire: (S, r, a, k) => { if (k !== 'oui') { fans(S, 3); chauffe(r, 15); dire(S, r, 'Tu as refusé sa trêve.'); return `${fam(r)} raccroche. Ce n’est pas fini.`; }
        fans(S, -3); const g = S.dgs[r.t]; g.rancune = 0; g.chaud = 0; Ca().toucher(S, r.t, .05); finir(S); return `La hache est enterrée avec ${r.nom}.`; },
    },
  };
  const finir = S => { S.rival = null; S.rivalFin = S.yr; };
  function lancer(S, r, force) {
    const l = Object.keys(COUP).filter(k => force ? k === force : k !== r.dern && k !== r.avant).map(k => [k, COUP[k].quand(S, r)]).filter(x => x[1]);
    if (!l.length) return false;
    const [k, a] = l.find(x => x[0] === 'vise' && R() < .4) || pick(l);
    r.avant = r.dern; r.dern = k; r.coups++; r.proch = S.d + ri(38, 58);
    r.att = { k, d: S.d, ...a, dit: Pr().varie(S, `riv${k}`, CITE[k]) }; COUP[k].poser?.(S, r, r.att);
    return true;
  }
  const tient = (S, r) => { const a = r.att; return !!a && S.ph === 'season' && S.d >= a.d && S.d - a.d <= DELAI && (a.k !== 'vise' || C().prolongeable(S, S.P[a.i])) && (a.k !== 'pari' || prochains(S, r) > 0); };
  // Ce qui attend une réponse, prêt à afficher
  function attend(S) {
    const r = cur(S); if (!r || !tient(S, r)) return null;
    const a = r.att, c = COUP[a.k];
    return { k: a.k, i: a.i, t: r.t, nom: r.nom, titre: c.titre(S, r, a), texte: c.texte(S, r, a), dit: a.dit, choix: c.choix(S, r, a) };
  }
  function repondre(S, k) {
    const x = attend(S); if (!x || !x.choix.some(c => c.k === k)) return null;
    const r = S.rival, a = r.att; delete r.att;
    return { k: x.k, i: a.i, texte: COUP[x.k].faire(S, r, a, k) };
  }

  /* ---------- Chaque jour ---------- */
  function jour(S, matchs, ph) {
    if (S.ligue) return;
    let r = cur(S);
    if (r && Ca().nomDG(r.t, S) !== r.nom) { finir(S); r = null; }
    series(S);
    r = cur(S);
    if (S.ph !== 'season') { if (r) delete r.att; return; }
    if (!r) { if (S.rivalFin !== S.yr && S.r >= (S.yr === 1 ? 25 : 8) && S.r < S.sched.length - 15) trouver(S); return; }
    if (r.an !== S.yr) { r.an = S.yr; r.coups = 0; r.proch = S.d + ri(10, 26); delete r.att; delete r.defi; delete r.pari; delete r.cible; }
    const b = ph === 'season' && matchs?.find(z => (z.h === S.me && z.a === r.t) || (z.a === S.me && z.h === r.t));
    if (b) { const k = b.h === S.me ? 0 : 1; croiser(S, r, b.s[k] > b.s[1 - k]); }
    const v = r.vise && r.vise.yr === S.yr && S.P[r.vise.i];
    if (v && v.t === S.me && v.k?.prol) { delete r.vise; fans(S, 2); chauffe(r, 5); dire(S, r, `Tu as prolongé ${nom(v)} avant l’été.`); }
    // Sans réponse, c'est comme ne rien faire
    if (r.att && !tient(S, r)) { const a = r.att; delete r.att; if (S.P[a.i]?.t === S.me || a.i == null) COUP[a.k].faire(S, r, a, 'rien'); r = cur(S); if (!r) return; }
    if (!r.att && r.coups < COUPS && S.d >= r.proch && S.r < S.sched.length - 6) lancer(S, r);
    // Entre les deux clubs, le prochain match part plus rude
    const g = r.chaud >= 45 && Eng.myGame(S);
    if (g && (g.h === r.t || g.a === r.t)) { const cle = `${Math.min(S.me, r.t)}-${Math.max(S.me, r.t)}`, x = (S.rancunes ||= {})[cle]; if (!x || x.yr !== S.yr) S.rancunes[cle] = { yr: S.yr, n: 1, mot: 'la chicane entre les deux DG' }; }
  }
  // Un match entre vos deux clubs : la fiche, puis ce qui était en jeu
  function croiser(S, r, gagne) {
    r.mm[gagne ? 0 : 1]++;
    if (r.defi) { delete r.defi; fans(S, gagne ? 4 : -3); moral(S, gagne ? 4 : -2); dire(S, r, gagne ? 'Tes joueurs lui ont répondu sur la glace.' : `${fam(r)} a eu le dernier mot sur la glace.`); }
    if (!r.pari) return;
    const p = r.pari; delete r.pari; chauffe(r, 6);
    if (p === 'choix') {
      const c = choix4(S, gagne ? r.t : S.me); if (!c) return; c.t = gagne ? S.me : r.t;
      dire(S, r, gagne ? 'Tu lui as gagné un choix de 4e ronde.' : `${fam(r)} t’a gagné un choix de 4e ronde.`);
    } else { fans(S, gagne ? 6 : -6); dire(S, r, gagne ? `${fam(r)} a porté ton chandail devant les journalistes.` : 'Tu as porté son chandail devant les journalistes.'); }
    Pr().note(S, gagne ? `Pari gagné contre ${r.nom}.` : `Pari perdu contre ${r.nom}.`);
  }
  // Une série finie contre un club laisse des traces, qu'il soit ton rival ou non
  function series(S) {
    if (S.ph !== 'playoffs' && S.ph !== 'done') return;
    (S.po || []).forEach((l, n) => {
      const s = l.find(z => z.a === S.me || z.b === S.me); if (!s?.w || Math.max(...s.w) < 4 || S.rivalSer >= S.yr * 10 + n) return;
      S.rivalSer = S.yr * 10 + n;
      const k = s.a === S.me ? 0 : 1, t = k ? s.a : s.b, gagne = s.w[k] === 4, sept = s.w[1 - k] === 3 || s.w[k] === 3;
      const r = cur(S); if (r?.t === t) r.ser[gagne ? 0 : 1]++;
      accrocher(S, t, sept ? 3 : 2, gagne ? `Tu l’as éliminé en ${s.w[0] + s.w[1]} matchs.` : `${qui(S, t)} t’a éliminé en ${s.w[0] + s.w[1]} matchs.`);
    });
  }

  /* ---------- L'été ---------- */
  // Appelé une fois l'année changée et les DG congédiés remplacés
  function ete(S) {
    const r = cur(S); if (!r) return;
    if (Ca().nomDG(r.t, S) !== r.nom) { finir(S); Pr().publier(S, { genre: 'Direction', titre: `${r.nom} perd son poste`, corps: [`${ville(S, r.t)} a tranché. Ton rival n’est plus DG.`, 'Tu n’auras plus à surveiller ce club de près. Un autre prendra sûrement la place.'] }); return; }
    delete r.att; delete r.defi; delete r.pari; r.chaud = Math.max(25, r.chaud - 12);
  }
  const viseEte = S => { const r = cur(S); return r?.vise && r.vise.yr === S.yr - 1 ? r : null; };
  /* Une fois par été, il double ton offre à un agent libre. Le joueur attend une heure : tu peux monter la tienne. */
  function doubler(S) {
    const r = cur(S), jf = S.jf; if (!r || jf.doubl || jf.h > 16) return null;
    const l = Object.keys(jf.offres).map(Number).filter(i => jf.offres[i][S.me] && S.P[i].t === -1 && Eng.ovr(S.P[i]) >= 74), i = l.length && R() < .4 ? pick(l) : null; if (i == null) return null;
    const o = jf.offres[i][S.me], sal = Math.min(C().maximum(S.yr, S), Math.round(o.sal * 1.06 / 25) * 25); if (sal > C().espace(S, r.t)) return null;
    jf.doubl = i; return { i, t: r.t, sal, an: Math.max(1, o.an), nom: r.nom };
  }
  const vole = (S, i, t) => { const r = cur(S); if (r?.t === t) accrocher(S, t, 1, `${qui(S, t)} t’a enlevé ${nom(S.P[i])} sur le marché des agents libres.`, 1); };
  const hausse = (S, p) => { const r = S.rival; return r?.vise && r.vise.i === p.i && r.vise.yr === S.yr && p.t === S.me ? 1.06 : 1; };
  const garde = (S, i, yr = S.yr) => !!S.rival?.cible && S.rival.cible.i === i && S.rival.cible.yr === yr;

  const MOTS = [[70, 'On verra qui rit en avril.'], [45, 'Je n’ai pas oublié.'], [0, 'Rien de personnel. Enfin, presque.']];
  // La carte du Bureau
  function fiche(S) {
    const r = cur(S); if (!r) return null;
    return { t: r.t, nom: r.nom, depuis: S.yr - r.yr, chaud: r.chaud, mot: MOTS.find(x => r.chaud >= x[0])[1], mm: r.mm, ser: r.ser, vol: r.vol, h: r.h.slice(0, 4), enjeu: r.pari === 'choix' ? 'Pari en cours : un choix de 4e ronde au prochain match entre vous.' : r.pari ? 'Pari en cours : le perdant du prochain match porte le chandail de l’autre.' : r.defi ? 'Sa phrase est affichée dans ton vestiaire jusqu’au prochain match entre vous.' : '' };
  }
  return { COUP, CITE, accrocher, nouveau, trouver, lancer, attend, repondre, jour, ete, viseEte, doubler, vole, hausse, garde, qui, fiche, cur };
})();
if (typeof module !== 'undefined') module.exports = Rival;
