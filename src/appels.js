/* Les appels et les textos : DG, joueurs, agents, journalistes. Aucun accès à la page. */
const Appels = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const Tr = () => typeof Trade !== 'undefined' ? Trade : require('./trade.js');
  const Ca = () => typeof Carriere !== 'undefined' ? Carriere : require('./carriere.js');
  const Cr = () => typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js');
  const Ng = () => typeof Negociation !== 'undefined' ? Negociation : require('./negotiation.js');
  const Vs = () => typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js');
  const D = () => typeof Repechage !== 'undefined' ? Repechage : require('./draft.js');
  const nom = p => `${p.f} ${p.l}`, sigle = n => n.split(/[\s-]+/).map(x => x[0]).slice(0, 2).join('').toUpperCase();
  const News_ = () => typeof News !== 'undefined' ? News : require('./news.js');
  // Une réplique ne revient pas avant que les autres soient passées
  const dis = (S, cle, liste) => News_().varie(S, `tel:${cle}`, liste);
  const pick = a => a[Math.floor(Math.random() * a.length)];

  /* ---------- La mémoire des conversations ---------- */
  const cleMem = c => `${c.type}:${c.type === 'media' ? c.nom : c.cle}`;
  const historique = (S, c) => S.memoire?.[cleMem(c)] || [];
  function retenir(S, c, code, dit) {
    const l = ((S.memoire ||= {})[cleMem(c)] ||= []);
    l.unshift({ yr: S.yr, d: S.d, code, dit });
    l.length = Math.min(l.length, 6);
  }
  // Ce qu'il te ressort de la dernière fois, si c'est encore frais et s'il y a de quoi
  function rappel(S, c) {
    const x = historique(S, c)[0];
    if (!x || x.yr !== S.yr || x.d >= S.d || S.d - x.d > 45) return null;
    const R = {
      'off:non': ['La dernière fois, t’as dit non. J’espère que t’as réfléchi.', 'Tu m’as fermé la porte l’autre jour. Je suis pas rancunier… pas trop.'],
      'off:attends': ['Tu devais y penser. C’est tout réfléchi ?', 'J’attends encore ta réponse de l’autre fois.'],
      'off:oui': ['Content de notre dernier échange. On remet ça ?', 'Ton gars s’adapte bien chez nous.'],
      'dg:salut': ['T’appelles souvent ces temps-ci, ça me va.', 'Rebonjour, voisin.'],
      'j:promesse': ['Vous m’aviez parlé d’un grand rôle. Je l’ai pas oublié.', 'Ma place, boss : on en est où avec ce que vous m’avez dit ?'],
      'j:defi': ['J’ai pris votre défi au sérieux.', 'Depuis notre discussion, je me lève plus tôt au gym.'],
      'j:feliciter': ['Vos bons mots de l’autre fois m’ont fait du bien.', 'Merci encore pour l’autre jour.'],
      'a:tard': ['Vous deviez nous revenir. Le temps passe.', 'On attend toujours votre proposition.'],
      'a:prix': ['Vous connaissez nos chiffres. Ils n’ont pas fondu.', 'Depuis notre dernier appel, d’autres clubs ont posé des questions.'],
      'm:couler': ['Ta dernière fuite a fait jaser. T’en as une autre ?', 'Mon patron a aimé ton tuyau de l’autre fois.'],
      'm:vestiaire': ['Ton « miroir » de l’autre jour, les gars en parlent encore.', 'T’as secoué le vestiaire la dernière fois. Et là ?'],
      'm:defendre': ['Tu avais défendu ton gars. Tu maintiens ?', 'Ta sortie pour ton joueur a été remarquée.']
    }[x.code];
    return R ? dis(S, `rap:${x.code}`, R) : null;
  }
  const GROUPES = { dg: 'DG', joueurs: 'Joueurs', agents: 'Agents', medias: 'Médias' };
  const medias = S => Cr().journalistes(S);

  // La liste de contacts d'un onglet : qui c'est, où on en est, et comment le joindre
  function contacts(S, groupe) {
    const T = Tr();
    if (groupe === 'dg') return S.teams.filter(t => !Eng.humain(S, t.id)).map(t => ({ cle: t.id, nom: Ca().nomDG(t.id, S), ab: t.ab, sous: `${t.city} · ${Ca().LIEN(Ca().relation(S, t.id)).toLowerCase()} · ${T.SITUATIONS[T.situation(S, t.id)].toLowerCase()}`, tel: true }));
    if (groupe === 'joueurs') return Eng.roster(S, S.me).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)).map(p => ({ cle: p.i, nom: nom(p), ab: sigle(nom(p)), sous: `${p.p} · ${p.demande ? 'veut partir' : p.inj ? 'blessé' : `moral ${Math.round(Vs().moral(p))}`}`, tel: true, sms: true }));
    if (groupe === 'agents') return Eng.roster(S, S.me).filter(p => p.k && p.k.an <= 1 && !p.k.prol).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)).map(p => { const g = Ng().agent(p); return { cle: p.i, nom: g.nom, ab: sigle(g.nom), sous: `Agent de ${nom(p)} · ${Ng().climat(Ng().relation(S, g.nom))}`, sms: true, tel: true }; });
    return medias(S).map(([n, m], k) => ({ cle: k, nom: n, ab: sigle(n), sous: `${m} · ${Cr().climatPresse(Cr().relationPresse(S, n))}`, tel: true }));
  }

  const lui = (c, t) => c.lignes.push(['lui', t]);
  const moi = (c, t) => c.lignes.push(['moi', t]);
  const finir = (c, t) => { if (t) lui(c, t); c.choix = []; c.fini = true; };
  const nomOffre = (S, o) => {
    const lot = (i, id) => [i != null ? nom(S.P[i]) : null, id != null ? `mon ${D().nomChoix(S, D().parId(S, id)).replace('Choix', 'choix')}` : null].filter(Boolean).join(' et ');
    return o.lot ? { donne: 'un lot complet', veut: 'plusieurs éléments' } : {
      donne: lot(o.donne, o.cl),
      veut: [o.veut != null ? nom(S.P[o.veut]) : null, o.cm != null ? `ton ${D().nomChoix(S, D().parId(S, o.cm)).replace('Choix', 'choix')}` : null].filter(Boolean).join(' et ')
    };
  };

  // Ce dont on peut parler à un journaliste : seulement ce qui existe vraiment dans la partie
  function sujets(S) {
    const club = Eng.roster(S, S.me), bas = club.slice().sort((a, b) => Vs().moral(a) - Vs().moral(b))[0];
    const vise = (S.bloc || []).map(i => S.P[i]).find(p => p.t === S.me) || (S.offres || []).map(o => o.veut != null ? S.P[o.veut] : null).find(Boolean);
    const contrat = club.filter(p => p.k && p.k.an <= 1 && !p.k.prol && S.pression?.[p.i]?.yr !== S.yr).sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0];
    const Br = typeof Bruit !== 'undefined' ? Bruit : require('./bruit.js'), saison = S.ph === 'season' && Tr().ouvert(S);
    const gonfle = saison ? [vise, ...(S.bloc || []).map(i => S.P[i])].find(p => p && p.t === S.me && Br.libre(S, p.i)) : null, brasse = saison ? Br.convoite(S) : null;
    return { bas, vise, contrat, gonfle, brasse: brasse && Br.libre(S, brasse.i) ? brasse : null };
  }

  function choixOffre(S, c, o) {
    c.choix = [['off:oui', 'Marché conclu.', 'l’échange se fait']];
    if (!o.lot && o.cl == null && !c.ajoute) c.choix.push(['off:plus', 'Ajoute un choix et on jase.', '']);
    c.choix.push(['off:attends', 'Laisse-moi y penser.', 'l’offre reste'], ['off:non', 'Non merci.', 'raccroche']);
  }

  /* Ouvre une conversation. cle : club, joueur ou journaliste ; offre : un appel entrant d'un DG */
  function ouvrir(S, type, cle, mode = 'appel', offre = null) {
    const c = S.conv = { type, cle, mode, lignes: [], choix: [], fini: false };
    if (type === 'dg') {
      const t = S.teams[cle];
      c.nom = Ca().nomDG(cle, S); c.sous = `${t.city} ${t.nick}`; c.ab = t.ab;
      const o = offre != null ? (S.offres || []).find(x => x.id === offre) : null;
      if (o) {
        c.offre = o.id; c.entrant = true;
        const x = nomOffre(S, o);
        lui(c, rappel(S, c) || dis(S, 'offre', ['Salut. Je ne tournerai pas autour du pot.', 'T’as deux minutes ? J’ai quelque chose pour toi.', 'Je voulais te l’offrir de vive voix.', 'J’ai parlé à mon monde ce matin. Écoute ça.', 'Avant qu’un autre t’appelle, voici mon offre.', 'Ferme ta porte, on va jaser.']));
        lui(c, o.lot ? 'Regarde l’offre que je t’ai envoyée : plusieurs joueurs sont en jeu.' : `Je veux ${x.veut}. Je te donne ${x.donne}.`);
        choixOffre(S, c, o);
      } else {
        const froid = Ca().relation(S, cle) < -.02;
        const sit = Tr().situation(S, cle);
        lui(c, rappel(S, c) || (froid ? dis(S, 'dgfroid', ['Oui ? Fais ça vite.', 'Toi. Qu’est-ce que tu veux ?', 'J’ai pas grand temps. Vas-y.', 'Si c’est pour me refaire le coup, raccroche.'])
          : dis(S, `dg:${sit}`, { acheteur: ['Si t’appelles pour me vendre un joueur, t’as mon attention.', 'On pousse pour la coupe ici. Qu’est-ce que t’as ?', 'Salut ! Je magasine, tu tombes bien.'],
            vendeur: ['Ici, tout est discutable. Qu’est-ce qui t’intéresse ?', 'On rebâtit. Parle-moi de tes jeunes et de tes choix.', 'Salut. J’imagine que t’as vu notre classement.'],
            indecis: ['Hé, bonne surprise. Qu’est-ce qui t’amène ?', 'Je t’écoute.', 'Salut ! On parle affaires ou on prend des nouvelles ?', 'On se demande encore de quel bord aller. Et toi ?'] }[sit])));
        c.choix = [['dg:dispo', 'Qui est disponible chez vous ?', ''], ['dg:besoin', 'Qu’est-ce que tu cherches ?', ''], ['table', 'J’ai une proposition.', 'ouvre la table'], ['dg:salut', 'Je prenais juste des nouvelles.', '']];
      }
    } else if (type === 'joueur') {
      const p = S.P[cle];
      c.nom = nom(p); c.sous = 'Ton joueur'; c.ab = sigle(nom(p));
      const humeur = p.inj ? 'inj' : Vs().moral(p) < 45 ? 'bas' : Vs().caractere(p);
      lui(c, rappel(S, c) || dis(S, `j:${humeur}`, {
        inj: ['Salut boss. Je fais mes traitements, ça avance.', 'Je m’ennuie de la glace. La doc dit d’être patient.', 'Bonjour. Je fais mes exercices, promis.'],
        bas: ['Ouais… vous vouliez me parler ?', 'Si c’est pour mes chiffres, je le sais déjà.', 'Pas ma meilleure passe, hein.'],
        competiteur: ['Boss. On gagne-tu bientôt ?', 'Donnez-moi plus de glace, je suis prêt.', 'Salut. J’haïs perdre, vous le savez.'],
        sensible: ['Bonjour… j’ai-tu fait quelque chose ?', 'Salut boss. J’aime ça quand vous prenez des nouvelles.', 'Oui ? Tout est correct ?'],
        jeune: ['Oh ! Salut monsieur. Je vous écoute.', 'Boss ! J’apprends chaque jour ici.', 'Salut ! Ma mère va capoter que vous m’ayez appelé.'],
        veteran: ['Salut. Tu veux mon avis sur les jeunes ?', 'J’en ai vu, des DG. Vas-y.', 'Bonjour. Le vieux est encore debout.'],
        egal: ['Salut boss !', 'Bonjour. Tout va bien ?', 'Oui patron, je vous écoute.', 'Hé ! Je sortais justement de la douche.'] }[humeur]));
      if (Vs().peutRencontrer(S, p)) c.choix = Vs().approches(p).map(([g, n]) => [`j:${g}`, n, '']);
      else finir(c, 'On s’est parlé il n’y a pas longtemps. Je vous reviens si ça change.');
      if (!c.fini) c.choix.push(['fin', 'Rien de spécial, bonne journée.', '']);
    } else if (type === 'agent') {
      const p = S.P[cle], g = Ng().agent(p);
      c.nom = g.nom; c.sous = `Agent de ${nom(p)}`; c.ab = sigle(g.nom);
      lui(c, rappel(S, c) || (Ng().relation(S, g.nom) <= -3 ? dis(S, 'afroid', ['J’espère que vous appelez avec du sérieux.', 'Après notre dernière discussion, je suis surpris.', 'Soyez bref.'])
        : dis(S, 'agent', [`Bonjour. C’est au sujet de ${p.f}, j’imagine ?`, `Je m’attendais à votre appel. ${p.f} aussi.`, `Ah, le patron. On parle de ${p.f} ?`, `Bonjour ! ${p.f} m’en parlait hier.`])));
      c.choix = [['a:prix', 'Où en êtes-vous ?', ''], ['nego', 'Voici une offre.', 'ouvre la négociation'], ['a:tard', 'On en reparlera plus tard.', '']];
    } else {
      const [n, media] = medias(S)[cle];
      c.nom = n; c.sous = media; c.ab = sigle(n);
      const m = (S.mail || []).find(x => x.de === n && x.entrevue != null && x.etat === 'recu');
      if (m) {
        c.mail = m.id;
        const avant = rappel(S, c);
        if (avant) lui(c, avant);
        lui(c, m.suj);
        c.choix = [...Cr().choix(m).map((t, k) => [`e:${k}`, t, '']), ['e:-1', 'Pas de commentaire.', '']];
      } else if (S.appelsPresse?.[n] !== undefined && S.d >= S.appelsPresse[n] && S.d - S.appelsPresse[n] < 7) finir(c, 'On s’est parlé cette semaine. Rappelle-moi quand tu auras du neuf.');
      else {
        lui(c, rappel(S, c) || dis(S, 'media', ['Un DG qui m’appelle ? Ça, c’est une nouvelle.', 'Je t’écoute. C’est officiel ou entre nous ?', 'J’ai mon calepin. Vas-y.', 'Tu tombes bien, j’ai une page à remplir.', 'Attends, je ferme la radio. Vas-y.', 'On enregistre ou pas ?']));
        const x = sujets(S);
        c.vise = { bas: x.bas?.i, vise: x.vise?.i, contrat: x.contrat?.i, gonfle: x.gonfle?.i, brasse: x.brasse?.i };
        c.choix = [['m:couler', 'Entre nous : j’écoute les offres.', 'les DG appellent'], ['m:vanter', 'Parlons du bon travail du groupe.', 'les partisans aiment'],
          ...(x.bas ? [['m:defendre', `Je tiens à défendre ${x.bas.l}.`, 'son moral monte']] : []),
          ['m:vestiaire', 'Certains doivent se regarder dans le miroir.', 'risqué'],
          ...(x.vise ? [['m:dementir', `${x.vise.l} ne s’en va nulle part.`, 'il est rassuré']] : []),
          ...(x.gonfle ? [['m:gonfle', `Plusieurs clubs m’appellent pour ${x.gonfle.l}.`, 'son prix monte, si on te croit']] : []),
          ...(x.brasse ? [['m:brasse', `${x.brasse.l} voudrait quitter ${S.teams[x.brasse.t].city}, à ce qu’on dit.`, 'son prix baisse, si on te croit']] : []),
          ...(x.contrat ? [['m:agent', `Les demandes pour ${x.contrat.l} sont exagérées.`, 'pression sur son agent']] : []),
          ['fin', 'Finalement, rien. Bonne journée.', '']];
      }
    }
    return c;
  }

  /* Ma réplique. Retourne ce que la page doit ouvrir ensuite, s'il y a lieu */
  function repondre(S, code) {
    const c = S.conv, choix = c?.choix.find(x => x[0] === code);
    if (!choix) return {};
    moi(c, choix[1]);
    const [genre, arg] = code.split(':');
    if (genre !== 'fin') retenir(S, c, code, choix[1]);
    if (code === 'fin') finir(c, dis(S, 'fin', ['Parfait. Bonne journée.', 'C’est bon. À la prochaine.', 'Entendu. Salut.', 'Ça marche. Bye.']));
    else if (code === 'table') { finir(c, 'Envoie, je regarde.'); return { table: c.cle }; }
    else if (code === 'nego') { finir(c, 'Je vous écoute.'); return { nego: c.cle }; }
    else if (genre === 'off') {
      const T = Tr(), o = (S.offres || []).find(x => x.id === c.offre);
      if (!o) finir(c, 'Trop tard, cette offre ne tient plus.');
      else if (arg === 'oui') finir(c, T.accepter(S, o.id) ? 'Excellent. J’envoie les papiers.' : 'Attends… ça ne passe plus. On oublie ça.');
      else if (arg === 'non') { T.refuser(S, o.id); finir(c, dis(S, 'non', ['Dommage. Tu sais où me trouver.', 'Comme tu veux. Tu vas le regretter.', 'Correct. Je vais voir ailleurs.'])); }
      else if (arg === 'attends') finir(c, 'Prends pas trop de temps.');
      else {
        c.ajoute = true;
        const pris = new Set((S.offres || []).map(x => x.cl)), petit = D().choixDe(S, c.cle).filter(x => x.ronde >= 4 && !pris.has(x.id))[0];
        if (petit && Ca().relation(S, c.cle) > -.05 && Math.random() < .5) { o.cl = petit.id; lui(c, `Correct. J’ajoute mon ${D().nomChoix(S, petit).replace('Choix', 'choix')}. C’est mon dernier mot.`); }
        else lui(c, 'Non. C’est ça l’offre.');
        choixOffre(S, c, o);
      }
    } else if (genre === 'dg') {
      const T = Tr();
      if (arg === 'dispo') { const l = T.blocDe(S, c.cle).map(i => nom(S.P[i])); lui(c, l.length ? `Je peux bouger ${l.join(', ')}.` : 'Personne sur le bloc pour l’instant.'); }
      else if (arg === 'besoin') lui(c, `Il nous faut ${T.besoin(S, c.cle).quoi}. Si t’en as un de trop, on jase.`);
      else {
        const vu = S.appelsDg?.[c.cle];
        if (vu === undefined || S.d < vu || S.d - vu >= 7) { Ca().toucher(S, c.cle, .01); (S.appelsDg ||= {})[c.cle] = S.d; finir(c, 'C’est apprécié. On se reparle.'); }
        else finir(c, 'Encore toi ? J’ai une équipe à diriger.');
        return {};
      }
      // Après une première question, on peut raccrocher poliment
      c.choix = c.choix.filter(x => x[0] !== code).map(x => x[0] === 'dg:salut' ? ['fin', 'OK, merci. Bye !', ''] : x);
    } else if (genre === 'j') {
      const r = Vs().rencontrer(S, c.cle, arg);
      finir(c, r.ok ? r.mot : r.raison);
    } else if (genre === 'a') {
      const p = S.P[c.cle], N = Ng();
      if (arg === 'prix') {
        if (N.pari(S, p)) finir(c, N.PARI.replace(/[«»]/g, '').trim());
        else {
          const v = N.voulu(S, p, N.dossier(S, p.i));
          lui(c, `Sa priorité : ${N.PRIORITES[N.priorite(p)][0].toLowerCase()}. On regarde ${v.an} an${v.an > 1 ? 's' : ''} autour de ${(v.sal / 1000).toFixed(2).replace('.', ',')} M$.`);
          c.choix = c.choix.filter(x => x[0] !== code).map(x => x[0] === 'a:tard' ? ['fin', 'OK, merci. Bye !', ''] : x);
        }
      } else { p.moral = Math.max(0, Vs().moral(p) - 2); finir(c, 'Entendu. N’attendez pas trop.'); }
    } else if (genre === 'e') {
      const mot = Cr().repondre(S, c.mail, +arg);
      finir(c, mot ? 'Merci, c’est noté.' : 'On a passé l’heure de tombée.');
    } else if (genre === 'm') {
      (S.appelsPresse ||= {})[c.nom] = S.d;
      if (arg === 'couler') {
        Cr().toucherPresse(S, c.nom, c.sous, 1);
        S.fans = Math.max(0, (S.fans ?? 55) - 2);
        const n = Tr().appels(S, 4);
        finir(c, n ? 'Ça, ça va faire du bruit. Attends-toi à des appels.' : 'Noté. Je sors ça demain.');
      } else if (arg === 'gonfle' || arg === 'brasse') {
        finir(c, (typeof Bruit !== 'undefined' ? Bruit : require('./bruit.js')).couler(S, arg === 'gonfle' ? 'monte' : 'trouble', c.vise[arg], c.nom).texte);
      } else if (arg === 'vanter') { Cr().toucherPresse(S, c.nom, c.sous, .5); S.fans = Math.min(100, (S.fans ?? 55) + 2); finir(c, 'Bon angle. Je le prends.'); }
      else {
        Cr().toucherPresse(S, c.nom, c.sous, .5);
        const bouger = (p, x) => { p.moral = Math.max(0, Math.min(100, Vs().moral(p) + x)); };
        if (arg === 'defendre') { bouger(S.P[c.vise.bas], 8); finir(c, 'Un DG qui défend son gars, ça se cite bien.'); }
        else if (arg === 'vestiaire') {
          const porte = Math.random() < .6;
          for (const p of Eng.roster(S, S.me)) bouger(p, porte ? 3 : -4);
          finir(c, porte ? 'Ouf. Le message va se rendre : ça devrait réveiller du monde.' : 'Ouf. Pas sûr que le vestiaire va l’apprécier.');
        } else if (arg === 'dementir') {
          const p = S.P[c.vise.vise];
          S.bloc = (S.bloc || []).filter(i => i !== p.i);
          S.offres = (S.offres || []).filter(o => o.veut !== p.i);
          bouger(p, 10); finir(c, 'C’est clair. J’enterre la rumeur.');
        } else {
          const p = S.P[c.vise.contrat], g = Ng().agent(p), plie = Math.random() < .55;
          (S.pression ||= {})[p.i] = { yr: S.yr, x: plie ? .95 : 1.04 };
          (S.agents ||= {})[g.nom] = Math.max(-10, Ng().relation(S, g.nom) - 1);
          finir(c, plie ? `Je publie ça. ${g.nom} va devoir ajuster son discours.` : `Je publie ça. Mais ${g.nom} n’est pas du genre à plier…`);
        }
      }
    }
    return {};
  }

  /* Un DG qui fait sonner le téléphone pour un joueur important (cote 79 et plus). La date limite a déjà ses propres appels */
  // Une offre déjà lue au courriel ou posée sur la table : le DG n'appelle pas pour répéter la même chose
  const courriel = (S, o) => (S.mail || []).find(m => m.offre === o.id && m.eq === o.de && m.yr === S.yr);
  const connue = (S, o) => !!(o.vue || courriel(S, o)?.lu);
  // L'offre vient d'être vue quelque part : ni appel ni courriel non lu pour elle
  function voir(S, o) { o.vue = true; const m = courriel(S, o); if (m) m.lu = true; }
  function sonnerie(S) {
    if ((S.ph !== 'season' && S.ph !== 'intersaison') || Tr().enCours(S)) return null;
    return (S.offres || []).find(o => !o.sonne && !o.contre && !o.appel && !connue(S, o) && !Eng.humain(S, o.de) && o.veut != null && Eng.ovr(S.P[o.veut]) >= 79) || null;
  }
  // Les DG qui ont appelé et dont l'offre tient encore : ils attendent une réponse
  const enAttente = S => (S.offres || []).filter(o => (o.sonne || o.appel) && !Eng.humain(S, o.de) && Tr().valide(S, o));
  // Refuser ou laisser sonner : le DG le prend mal
  function ignorer(S, o) { o.sonne = true; Ca().toucher(S, o.de, -.015); }

  return { historique, GROUPES, contacts, ouvrir, repondre, sonnerie, ignorer, enAttente, connue, voir };
})();
if (typeof module !== 'undefined') module.exports = Appels;
