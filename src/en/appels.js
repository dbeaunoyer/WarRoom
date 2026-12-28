/* Fabriqué par outils/anglais.js à partir de src/appels.js : ne pas modifier ici. */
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
      'off:non': ['Last time, you said no. I hope you’ve thought about it.', 'You shut the door on me the other day. I don’t hold grudges… not much.'],
      'off:attends': ['You were supposed to think about it. Made up your mind?', 'I’m still waiting for your answer from last time.'],
      'off:oui': ['Happy with our last trade. Want to do it again?', 'Your guy is settling in well here.'],
      'dg:salut': ['You’ve been calling a lot lately, fine by me.', 'Hello again, neighbor.'],
      'j:promesse': ['You’d talked to me about a big role. I haven’t forgotten.', 'My spot, boss: where are we with what you told me?'],
      'j:defi': ['I took your challenge seriously.', 'Since we talked, I get to the gym earlier.'],
      'j:feliciter': ['Your kind words the other day did me good.', 'Thanks again for the other day.'],
      'a:tard': ['You were supposed to get back to us. Time is passing.', 'We’re still waiting for your proposal.'],
      'a:prix': ['You know our numbers. They haven’t melted.', 'Since our last call, other teams have asked questions.'],
      'm:couler': ['Your last leak got people talking. Got another?', 'My boss liked your tip last time.'],
      'm:vestiaire': ['Your “mirror” line the other day, the guys are still talking about it.', 'You shook up the room last time. And now?'],
      'm:defendre': ['You stood up for your guy. Do you stand by it?', 'People noticed you standing up for your player.']
    }[x.code];
    return R ? dis(S, `rap:${x.code}`, R) : null;
  }
  const GROUPES = { dg: 'DG', joueurs: 'Players', agents: 'Agents', medias: 'Media' };
  const medias = S => Cr().journalistes(S);

  // La liste de contacts d'un onglet : qui c'est, où on en est, et comment le joindre
  function contacts(S, groupe) {
    const T = Tr();
    if (groupe === 'dg') return S.teams.filter(t => !Eng.humain(S, t.id)).map(t => ({ cle: t.id, nom: Ca().nomDG(t.id, S), ab: t.ab, sous: `${t.city} · ${Ca().LIEN(Ca().relation(S, t.id)).toLowerCase()} · ${T.SITUATIONS[T.situation(S, t.id)].toLowerCase()}`, tel: true }));
    if (groupe === 'joueurs') return Eng.roster(S, S.me).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)).map(p => ({ cle: p.i, nom: nom(p), ab: sigle(nom(p)), sous: `${p.p} · ${p.demande ? 'wants out' : p.inj ? 'injured' : `morale ${Math.round(Vs().moral(p))}`}`, tel: true, sms: true }));
    if (groupe === 'agents') return Eng.roster(S, S.me).filter(p => p.k && p.k.an <= 1 && !p.k.prol).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)).map(p => { const g = Ng().agent(p); return { cle: p.i, nom: g.nom, ab: sigle(g.nom), sous: `${nom(p)}’s agent · ${Ng().climat(Ng().relation(S, g.nom))}`, sms: true, tel: true }; });
    return medias(S).map(([n, m], k) => ({ cle: k, nom: n, ab: sigle(n), sous: `${m} · ${Cr().climatPresse(Cr().relationPresse(S, n))}`, tel: true }));
  }

  const lui = (c, t) => c.lignes.push(['lui', t]);
  const moi = (c, t) => c.lignes.push(['moi', t]);
  const finir = (c, t) => { if (t) lui(c, t); c.choix = []; c.fini = true; };
  const nomOffre = (S, o) => {
    const lot = (i, id) => [i != null ? nom(S.P[i]) : null, id != null ? `my ${D().nomChoix(S, D().parId(S, id)).replace('Picks', 'choix')}` : null].filter(Boolean).join(' and ');
    return o.lot ? { donne: 'a whole package', veut: 'several pieces' } : {
      donne: lot(o.donne, o.cl),
      veut: [o.veut != null ? nom(S.P[o.veut]) : null, o.cm != null ? `your ${D().nomChoix(S, D().parId(S, o.cm)).replace('Picks', 'choix')}` : null].filter(Boolean).join(' and ')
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
    c.choix = [['off:oui', 'Deal.', 'the trade goes through']];
    if (!o.lot && o.cl == null && !c.ajoute) c.choix.push(['off:plus', 'Add a pick and we’ll talk.', '']);
    c.choix.push(['off:attends', 'Let me think about it.', 'the offer stays'], ['off:non', 'No thanks.', 'raccroche']);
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
        lui(c, rappel(S, c) || dis(S, 'offre', ['Hi. I won’t beat around the bush.', 'Got two minutes? I have something for you.', 'I wanted to offer it to you in person.', 'I talked to my people this morning. Listen to this.', 'Before someone else calls you, here’s my offer.', 'Close your door, let’s talk.']));
        lui(c, o.lot ? 'Look at the offer I sent you: several players are involved.' : `I want ${x.veut}. I’ll give you ${x.donne}.`);
        choixOffre(S, c, o);
      } else {
        const froid = Ca().relation(S, cle) < -.02;
        const sit = Tr().situation(S, cle);
        lui(c, rappel(S, c) || (froid ? dis(S, 'dgfroid', ['Yes? Make it quick.', 'You. What do you want?', 'I don’t have much time. Go ahead.', 'If it’s to pull that on me again, hang up.'])
          : dis(S, `dg:${sit}`, { acheteur: ['If you’re calling to sell me a player, you have my attention.', 'We’re pushing for the Cup here. What have you got?', 'Hi! I’m shopping, good timing.'],
            vendeur: ['Everything’s up for discussion here. What are you interested in?', 'We’re rebuilding. Talk to me about your kids and your picks.', 'Hi. I guess you’ve seen where we are in the standings.'],
            indecis: ['Hey, nice surprise. What brings you?', 'I’m listening.', 'Hi! Talking business or just catching up?', 'We’re still wondering which way to go. You?'] }[sit])));
        c.choix = [['dg:dispo', 'Who’s available on your team?', ''], ['dg:besoin', 'What are you looking for?', ''], ['table', 'I have a proposal.', 'opens the table'], ['dg:salut', 'I was just checking in.', '']];
      }
    } else if (type === 'joueur') {
      const p = S.P[cle];
      c.nom = nom(p); c.sous = 'Your player'; c.ab = sigle(nom(p));
      const humeur = p.inj ? 'inj' : Vs().moral(p) < 45 ? 'bas' : Vs().caractere(p);
      lui(c, rappel(S, c) || dis(S, `j:${humeur}`, {
        inj: ['Hi boss. I’m doing my treatments, it’s coming along.', 'I miss the ice. The doc says to be patient.', 'Hello. I’m doing my exercises, promise.'],
        bas: ['Yeah… you wanted to talk to me?', 'If it’s about my numbers, I already know.', 'Not my best stretch, huh.'],
        competiteur: ['Boss. Are we winning soon?', 'Give me more ice, I’m ready.', 'Hi. I hate losing, you know that.'],
        sensible: ['Hello… did I do something?', 'Hi boss. I like it when you check in.', 'Yes? Everything okay?'],
        jeune: ['Oh! Hello, sir. I’m listening.', 'Boss! I learn something every day here.', 'Hi! My mom’s going to freak out that you called me.'],
        veteran: ['Hi. Want my take on the kids?', 'I’ve seen a lot of GMs. Go ahead.', 'Hello. The old guy’s still standing.'],
        egal: ['Hi boss!', 'Hello. Everything good?', 'Yes boss, I’m listening.', 'Hey! I was just getting out of the shower.'] }[humeur]));
      if (Vs().peutRencontrer(S, p)) c.choix = Vs().approches(p).map(([g, n]) => [`j:${g}`, n, '']);
      else finir(c, 'We talked not long ago. I’ll get back to you if anything changes.');
      if (!c.fini) c.choix.push(['fin', 'Nothing special, have a good day.', '']);
    } else if (type === 'agent') {
      const p = S.P[cle], g = Ng().agent(p);
      c.nom = g.nom; c.sous = `${nom(p)}’s agent`; c.ab = sigle(g.nom);
      lui(c, rappel(S, c) || (Ng().relation(S, g.nom) <= -3 ? dis(S, 'afroid', ['I hope you’re calling with something serious.', 'After our last discussion, I’m surprised.', 'Be brief.'])
        : dis(S, 'agent', [`Hello. This is about ${p.f}, I imagine?`, `I was expecting your call. So was ${p.f}.`, `Ah, the boss. Are we talking about ${p.f}?`, `Hello! ${p.f} was talking to me about it yesterday.`])));
      c.choix = [['a:prix', 'Where do you stand?', ''], ['nego', 'Here’s an offer.', 'opens the negotiation'], ['a:tard', 'We’ll talk about it later.', '']];
    } else {
      const [n, media] = medias(S)[cle];
      c.nom = n; c.sous = media; c.ab = sigle(n);
      const m = (S.mail || []).find(x => x.de === n && x.entrevue != null && x.etat === 'recu');
      if (m) {
        c.mail = m.id;
        const avant = rappel(S, c);
        if (avant) lui(c, avant);
        lui(c, m.suj);
        c.choix = [...Cr().choix(m).map((t, k) => [`e:${k}`, t, '']), ['e:-1', 'No comment.', '']];
      } else if (S.appelsPresse?.[n] !== undefined && S.d >= S.appelsPresse[n] && S.d - S.appelsPresse[n] < 7) finir(c, 'We talked this week. Call me back when you have something new.');
      else {
        lui(c, rappel(S, c) || dis(S, 'media', ['A GM calling me? Now that’s news.', 'I’m listening. On the record or between us?', 'I have my notebook. Go ahead.', 'Good timing, I have a page to fill.', 'Wait, let me turn off the radio. Go ahead.', 'Are we recording or not?']));
        const x = sujets(S);
        c.vise = { bas: x.bas?.i, vise: x.vise?.i, contrat: x.contrat?.i, gonfle: x.gonfle?.i, brasse: x.brasse?.i };
        c.choix = [['m:couler', 'Between us: I’m listening to offers.', 'GMs will call'], ['m:vanter', 'Let’s talk about the group’s good work.', 'the fans like it'],
          ...(x.bas ? [['m:defendre', `I want to stand up for ${x.bas.l}.`, 'his morale goes up']] : []),
          ['m:vestiaire', 'Some of them need to look in the mirror.', 'risky'],
          ...(x.vise ? [['m:dementir', `${x.vise.l} isn’t going anywhere.`, 'he’s reassured']] : []),
          ...(x.gonfle ? [['m:gonfle', `Several teams are calling me about ${x.gonfle.l}.`, 'his price goes up, if they believe you']] : []),
          ...(x.brasse ? [['m:brasse', `I hear ${x.brasse.l} would like to leave ${S.teams[x.brasse.t].city}.`, 'his price drops, if they believe you']] : []),
          ...(x.contrat ? [['m:agent', `${x.contrat.l}’s demands are out of line.`, 'pressure on his agent']] : []),
          ['fin', 'Never mind. Have a good day.', '']];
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
    if (code === 'fin') finir(c, dis(S, 'fin', ['Perfect. Have a good day.', 'All good. Until next time.', 'Got it. Bye.', 'Works for me. Bye.']));
    else if (code === 'table') { finir(c, 'Go ahead, I’m looking.'); return { table: c.cle }; }
    else if (code === 'nego') { finir(c, 'I’m listening.'); return { nego: c.cle }; }
    else if (genre === 'off') {
      const T = Tr(), o = (S.offres || []).find(x => x.id === c.offre);
      if (!o) finir(c, 'Too late, that offer no longer stands.');
      else if (arg === 'oui') finir(c, T.accepter(S, o.id) ? 'Excellent. I’m sending the papers.' : 'Wait… it doesn’t work anymore. Let’s forget it.');
      else if (arg === 'non') { T.refuser(S, o.id); finir(c, dis(S, 'non', ['Too bad. You know where to find me.', 'Suit yourself. You’ll regret it.', 'Fine. I’ll look elsewhere.'])); }
      else if (arg === 'attends') finir(c, 'Don’t take too long.');
      else {
        c.ajoute = true;
        const pris = new Set((S.offres || []).map(x => x.cl)), petit = D().choixDe(S, c.cle).filter(x => x.ronde >= 4 && !pris.has(x.id))[0];
        if (petit && Ca().relation(S, c.cle) > -.05 && Math.random() < .5) { o.cl = petit.id; lui(c, `Fine. I’ll add my ${D().nomChoix(S, petit).replace('Picks', 'choix')}. That’s my final word.`); }
        else lui(c, 'No. That’s the offer.');
        choixOffre(S, c, o);
      }
    } else if (genre === 'dg') {
      const T = Tr();
      if (arg === 'dispo') { const l = T.blocDe(S, c.cle).map(i => nom(S.P[i])); lui(c, l.length ? `I can move ${l.join(', ')}.` : 'Nobody on the block for now.'); }
      else if (arg === 'besoin') lui(c, `We need ${T.besoin(S, c.cle).quoi}. If you have one to spare, let’s talk.`);
      else {
        const vu = S.appelsDg?.[c.cle];
        if (vu === undefined || S.d < vu || S.d - vu >= 7) { Ca().toucher(S, c.cle, .01); (S.appelsDg ||= {})[c.cle] = S.d; finir(c, 'Appreciated. We’ll talk again.'); }
        else finir(c, 'You again? I have a team to run.');
        return {};
      }
      // Après une première question, on peut raccrocher poliment
      c.choix = c.choix.filter(x => x[0] !== code).map(x => x[0] === 'dg:salut' ? ['fin', 'OK, thanks. Bye!', ''] : x);
    } else if (genre === 'j') {
      const r = Vs().rencontrer(S, c.cle, arg);
      finir(c, r.ok ? r.mot : r.raison);
    } else if (genre === 'a') {
      const p = S.P[c.cle], N = Ng();
      if (arg === 'prix') {
        if (N.pari(S, p)) finir(c, N.PARI.replace(/[“”]/g, '').trim());
        else {
          const v = N.voulu(S, p, N.dossier(S, p.i));
          lui(c, `His priority: ${N.PRIORITES[N.priorite(p)][0].toLowerCase()}. We’re looking at ${v.an} year${v.an !== 1 ? 's' : ''} at around $${(v.sal / 1000).toFixed(2)}M.`);
          c.choix = c.choix.filter(x => x[0] !== code).map(x => x[0] === 'a:tard' ? ['fin', 'OK, thanks. Bye!', ''] : x);
        }
      } else { p.moral = Math.max(0, Vs().moral(p) - 2); finir(c, 'Got it. Don’t wait too long.'); }
    } else if (genre === 'e') {
      const mot = Cr().repondre(S, c.mail, +arg);
      finir(c, mot ? 'Thanks, noted.' : 'We’re past deadline.');
    } else if (genre === 'm') {
      (S.appelsPresse ||= {})[c.nom] = S.d;
      if (arg === 'couler') {
        Cr().toucherPresse(S, c.nom, c.sous, 1);
        S.fans = Math.max(0, (S.fans ?? 55) - 2);
        const n = Tr().appels(S, 4);
        finir(c, n ? 'That’s going to make noise. Expect some calls.' : 'Noted. I’m running it tomorrow.');
      } else if (arg === 'gonfle' || arg === 'brasse') {
        finir(c, (typeof Bruit !== 'undefined' ? Bruit : require('./bruit.js')).couler(S, arg === 'gonfle' ? 'monte' : 'trouble', c.vise[arg], c.nom).texte);
      } else if (arg === 'vanter') { Cr().toucherPresse(S, c.nom, c.sous, .5); S.fans = Math.min(100, (S.fans ?? 55) + 2); finir(c, 'Good angle. I’ll take it.'); }
      else {
        Cr().toucherPresse(S, c.nom, c.sous, .5);
        const bouger = (p, x) => { p.moral = Math.max(0, Math.min(100, Vs().moral(p) + x)); };
        if (arg === 'defendre') { bouger(S.P[c.vise.bas], 8); finir(c, 'A GM standing up for his guy, that’s a good quote.'); }
        else if (arg === 'vestiaire') {
          const porte = Math.random() < .6;
          for (const p of Eng.roster(S, S.me)) bouger(p, porte ? 3 : -4);
          finir(c, porte ? 'Ouch. The message will get there: it should wake some people up.' : 'Ouch. Not sure the room will appreciate it.');
        } else if (arg === 'dementir') {
          const p = S.P[c.vise.vise];
          S.bloc = (S.bloc || []).filter(i => i !== p.i);
          S.offres = (S.offres || []).filter(o => o.veut !== p.i);
          bouger(p, 10); finir(c, 'That’s clear. I’m burying the rumor.');
        } else {
          const p = S.P[c.vise.contrat], g = Ng().agent(p), plie = Math.random() < .55;
          (S.pression ||= {})[p.i] = { yr: S.yr, x: plie ? .95 : 1.04 };
          (S.agents ||= {})[g.nom] = Math.max(-10, Ng().relation(S, g.nom) - 1);
          finir(c, plie ? `I’m publishing that. ${g.nom} will have to adjust the pitch.` : `I’m publishing that. But ${g.nom} isn’t the type to bend…`);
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
