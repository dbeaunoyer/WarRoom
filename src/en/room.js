/* Fabriqué par outils/anglais.js à partir de src/room.js : ne pas modifier ici. */
/* Le vestiaire : moral, chimie, promesses, conférences de presse et attentes du propriétaire. Aucun accès à la page. */
const Vestiaire = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const Presse = typeof News !== 'undefined' ? News : require('./news.js');
  // Intensité de chaque marché : elle grossit la pression médiatique et les réactions
  const MARCHES = (typeof E !== 'undefined' ? E : require('./engine.js')).TEAMS.map(t => ({ f: t.mf, nom: t.mf >= 1.3 ? 'Intense' : t.mf >= 1 ? 'Average' : 'Modest' }));
  const R = Math.random, ri = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = a => a[Math.floor(R() * a.length)];
  const borne = x => Math.max(0, Math.min(100, x));
  const moral = p => p.moral ?? 70;
  const humeur = m => m >= 85 ? 'Thrilled' : m >= 70 ? 'Satisfied' : m >= 55 ? 'Fine' : m >= 40 ? 'Annoyed' : 'Unhappy';
  const nom = p => `${p.f} ${p.l}`;

  // k : le défi, tel qu'on le choisit au départ (a, viser la coupe ; s, faire les séries ; r, reconstruire)
  function viser(rang) {
    if (rang <= 8) return { k: 'a', rang: 8, texte: 'Finish in the top eight' };
    if (rang <= 21) return { k: 's', rang: 16, texte: 'Make the playoffs' };
    return { k: 'r', rang: 27, texte: 'Don’t finish in the bottom five' };
  }
  /* La patience du propriétaire dépend de l'équipe reçue : un club faible au départ se reconstruit.
     Retourne le nombre de saisons pendant lesquelles il ne te congédiera pas. */
  const delai = r => r > 24 ? 3 : r > 16 ? 2 : 0, patience = S => delai(S.depart?.rang || 0);
  const Vi = () => typeof Vision !== 'undefined' ? Vision : require('./vision.js');
  const enReconstruction = S => !!S.depart && S.yr - S.depart.yr < patience(S) || Vi().patient(S);
  // Ce que le propriétaire attend cette année : le rang prévu, ou moins quand il a accepté de rebâtir
  const cible = S => viser(Vi().patient(S) ? 27 : (S.pred || []).indexOf(S.me) + 1 || 18);
  const objectif = S => { const { rang, texte } = cible(S); return { rang, texte }; };
  function assurer(S) {
    Vi().assurer(S);
    if (!S.depart || S.depart.t !== S.me) S.depart = { t: S.me, yr: S.yr, rang: (S.pred || []).indexOf(S.me) + 1 || 18 };
    if (S.objAn !== S.yr) { S.objAn = S.yr; S.obj = objectif(S); S.confiance = Math.max(45, Math.min(75, S.confiance ?? 60)); S.bilanFait = false; S.chim = {}; S.promesses = []; S.conf = null; }
    const eff = Eng.roster(S, S.me);
    if (!eff.some(p => p.i === S.capitaine)) S.capitaine = eff.filter(p => p.p !== 'G').sort((a, b) => leadership(b) - leadership(a))[0]?.i;
    nommerAdjoints(S);
    return S;
  }

  /* ---------- Chimie ---------- */
  const unites = S => { const L = S.teams[S.me].L; return [...L.F, ...L.D]; };
  const cle = u => [...u].sort((a, b) => a - b).join('-');
  // La chimie se bâtit à deux : chaque paire de coéquipiers garde ses matchs ensemble, même si le troisième change
  const RODE = 20, paires = u => u.flatMap((a, x) => u.slice(x + 1).map(b => [a, b]));
  function rodage(S) {
    const c = S.chim ||= {};
    // Les anciennes parties comptaient par trio complet : chaque paire du trio reçoit ces matchs
    for (const k of Object.keys(c)) { const u = k.split('-'); if (u.length > 2) { for (const p of paires(u)) c[cle(p)] = Math.min(RODE, Math.max(c[cle(p)] || 0, c[k])); delete c[k]; } }
    return c;
  }
  function roder(S, n, ok = () => true) { const c = rodage(S); for (const u of unites(S)) for (const p of paires(u)) if (p.every(ok)) c[cle(p)] = Math.min(RODE, (c[cle(p)] || 0) + n); }
  // Ce que l'unité a joué ensemble, sur 20 : ses paires, et la plus rodée compte davantage (deux gars qui se connaissent portent le troisième)
  const poids = l => l.length ? l.reduce((s, n) => s + n, 0) / l.length * 2 / 3 + Math.max(...l) / 3 : 0;
  const ensemble = (S, u) => { const c = rodage(S); return poids(paires(u).map(p => Math.min(RODE, c[cle(p)] || 0))); };
  const moralDe = (S, u) => u.reduce((s, i) => s + moral(S.P[i]), 0) / u.length;
  // De 0 à 100 : les matchs joués ensemble, le moral du groupe et l'ambiance du club
  const chimie = (S, u, matchs = ensemble(S, u)) => Math.round(borne(matchs * 3.5 + (moralDe(S, u) - 70) + 20 + 2 * Eng.ambiance(S, S.P[u[0]]?.t)));
  // L'effet sur les habiletés : 40 ne change rien
  const effetChimie = v => (v - 40) * .0004;
  const motChimie = v => v >= 75 ? 'excellent' : v >= 55 ? 'good' : v >= 40 ? 'average' : 'weak';
  // D'où vient la chimie, en points de pourcentage, et ce qui arrive si quelqu'un sort
  function detailChimie(S, u) {
    const v = chimie(S, u), matchs = ensemble(S, u), m = moralDe(S, u), a = 2 * Eng.ambiance(S, S.P[u[0]]?.t), c = rodage(S);
    return { v, mot: motChimie(v), effet: effetChimie(v) * 100, matchs, moral: m, parts: { depart: -.8, matchs: matchs * .14, moral: (m - 70) * .04, ambiance: a * .04 },
      sortie: u.map(i => { const reste = u.filter(x => x !== i), g = reste.length > 1 ? Math.min(RODE, c[cle(reste)] || 0) : 0; return { i, reste, matchs: g, mot: motChimie(chimie(S, u, reste.length > 1 ? poids([g, 0, 0]) : 0)) }; }), plein: motChimie(chimie(S, u, RODE)) };
  }
  /* ---------- Les jours sans match : pratiques et congés, réglés d'avance au calendrier ---------- */
  // c : forme, chim : matchs de rodage des trios, prep : unités spéciales ou système, risque : blessure par joueur
  const SEANCES = {
    repos: { n: 'Day off', effet: 'Condition goes up, so does morale.', c: 3, moral: .4 },
    leger: { n: 'Light skate', effet: 'Keeps the legs and a bit of cohesion.', c: 1, chim: .4, risque: .0002 },
    trios: { n: 'Line chemistry', effet: 'Lines and pairs learn to play together: their chemistry goes up.', c: -2, chim: 1.5, risque: .0008 },
    speciales: { n: 'Special teams', effet: 'Better power play and penalty kill.', c: -2, prep: 'spe', risque: .0008 },
    systeme: { n: 'Defensive system', effet: 'The opponent gets fewer good chances.', c: -2, prep: 'sys', risque: .0008 },
    intense: { n: 'Intense', effet: 'Young players improve. Fatigue, grumbling and injury risk.', c: -6, moral: -.8, risque: .003, jeunes: .02 },
  };
  // Les plans de saison : ce qu'on fait le 1er, 2e… jour de chaque pause
  const PLANS = {
    mixte: { n: 'Line chemistry, then rest', jour: (rang) => (rang ? 'repos' : 'trios') },
    equilibre: { n: 'Balanced (chemistry, units, system)', jour: (rang, d) => (rang ? 'repos' : ['trios', 'speciales', 'systeme'][d % 3]) },
    leger: { n: 'Take it easy', jour: rang => (rang ? 'repos' : 'leger') },
    repos: { n: 'Always off', jour: () => 'repos' },
  };
  function plan(S) {
    if (!S.prat || S.prat.an !== S.yr) S.prat = { an: S.yr, def: PLANS[S.prat?.def] ? S.prat.def : 'mixte', j: {} };
    const p = S.prat;
    // auj : la prochaine journée pas encore vécue ; dern : le jour du dernier match
    if (p.auj === undefined) { p.auj = S.d; p.dern = S.d - 1; }
    return p;
  }
  const typeJour = (S, d, rang) => { const p = plan(S), x = p.j[d]; return SEANCES[x] ? x : PLANS[p.def].jour(rang, d); };
  const preparation = (t, k) => t.prep?.[k] || 0;
  // Une journée sans match
  function vivre(S, d) {
    const p9 = plan(S), x = SEANCES[typeJour(S, d, d - p9.dern - 1)], club = S.teams[S.me];
    for (const p of Eng.roster(S, S.me)) {
      if (p.inj) continue;
      p.c = borne(p.c + x.c);
      if (x.moral) p.moral = borne(moral(p) + x.moral);
      if (x.jeunes && p.age <= 23 && (p.pot || 0) > Eng.ovr(p) && R() < x.jeunes * (Eng.mentor(S, p) ? 1.6 : 1)) { const k = ri(0, p.a.length - 1); if (p.a[k] < 20) p.a[k]++; }
      if (x.risque && R() < x.risque) {
        p.inj = ri(3, 12); p.iw = 'Injured in practice';
        const texte = `${nom(p)} got hurt in practice.`;
        (p.hb ||= []).unshift({ yr: S.yr, d, iw: p.iw, j: p.inj }); p.hb.length = Math.min(p.hb.length, 8);
        Presse.note(S, texte); Eng.majeur(S, 'Injury', p.i, texte, { w: p.iw, d: p.inj });
      }
    }
    if (x.chim) roder(S, x.chim, i => !S.P[i].inj);
    if (x.prep) { club.prep ||= {}; club.prep[x.prep] = Math.min(1, preparation(club, x.prep) + .4); }
    p9.auj = d + 1;
    (typeof Personnel !== 'undefined' ? Personnel : require('./personnel.js')).reponses(S); // une offre au personnel : la réponse vient le lendemain, match ou pas
    (typeof Trade !== 'undefined' ? Trade : require('./trade.js')).agents(S);
    // Un blessé à l'entraînement est remplacé le jour même
    const Ge = typeof Gestion !== 'undefined' ? Gestion : require('./gestion.js'), fait = Ge.adjoint(S);
    if (fait && !fait.rien) (typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js')).adjoint(S, fait);
  }
  // Toutes les journées libres avant le prochain match
  function pauses(S) { for (let d = plan(S).auj; d < S.d; d++) vivre(S, d); }
  // Après le match du jour d0 : la préparation s'estompe et le calendrier avance
  function apresMatch(S, d0) {
    const p = plan(S), t = S.teams[S.me];
    p.dern = d0; p.auj = Math.min(d0 + 1, S.d);
    for (const k in t.prep || {}) t.prep[k] = +(t.prep[k] * .75).toFixed(3);
  }
  function appliquer(S) {
    for (const p of S.P) if (p.chim) p.chim = 0;
    for (const u of unites(S)) for (const i of u) S.P[i].chim = effetChimie(chimie(S, u));
  }
  const equipe = S => { const r = Eng.roster(S, S.me); return Math.round(r.reduce((s, p) => s + moral(p), 0) / r.length); };

  // Les joueurs qui s'attendent à un grand rôle : six meilleurs attaquants, quatre meilleurs défenseurs
  function attentes(S) {
    const r = Eng.roster(S, S.me), top = (c, n) => r.filter(p => Eng.cat(p) === c).sort((a, b) => Eng.ovr(b) - Eng.ovr(a)).slice(0, n).map(p => p.i);
    return new Set([...top('F', 6), ...top('D', 4)]);
  }
  const grandRole = S => new Set([...S.teams[S.me].L.F.slice(0, 2).flat(), ...S.teams[S.me].L.D.slice(0, 2).flat()]);

  const roles = S => { const L = S.teams[S.me].L; return { habilles: new Set([...L.F.flat(), ...L.D.flat(), ...L.G]), veut: attentes(S), role: grandRole(S) }; };

  /* ---------- Rencontres ---------- */
  const peutRencontrer = (S, p) => p.t === S.me && (p.vuDG === undefined || S.d - p.vuDG >= 10 || S.d < p.vuDG);
  // Le caractère découle des attributs et de l'âge ; il décide de ce qui porte
  const caractere = p => { const c = Eng.nerf(p); return c >= 13 ? 'competiteur' : c <= 9 ? 'sensible' : p.age <= 22 && Eng.matchsVie(p) < 90 ? 'jeune' : p.age >= 32 ? 'veteran' : 'egal'; };
  const PORTRAITS = {
    competiteur: 'Proud competitor: he runs on challenges, compliments barely reach him.',
    sensible: 'Sensitive: he needs to feel supported and shuts down under pressure.',
    veteran: 'Steady veteran: he likes being trusted as a leader.',
    jeune: 'Young and impressionable: a kind word goes a long way.',
    egal: 'Even-tempered: he takes things as they come.',
  };
  // Ce qu'il a vécu en dernier, en une phrase de plus
  const MARQUE = {
    echange: 'His trade shook him: he’s more guarded than before.',
    blessure: 'His long injury left him more fragile, and not just physically.',
    coupe: 'Winning the Cup gave him a confidence he didn’t have.',
    honneur: 'Being handed the Cup first gave him confidence.',
    tenue: 'A promise to him was kept: he remembers.',
    brisee: 'A promise to him was broken: he’s slower to believe what he’s told.',
  };
  const portrait = p => `${PORTRAITS[caractere(p)]}${p.vecu?.length ? ` ${MARQUE[p.vecu.at(-1)[0]]}` : ''}`;
  const EFFETS = {
    ecoute: { competiteur: 4, sensible: 11, veteran: 9, jeune: 7, egal: 7 },
    confiance: { competiteur: 3, sensible: 13, veteran: 4, jeune: 11, egal: 6 },
    felicite: { competiteur: 1, sensible: 8, veteran: 3, jeune: 9, egal: 5 },
    defi: { competiteur: 11, sensible: -10, veteran: 2, jeune: -4, egal: 3 },
    meneur: { competiteur: 4, sensible: -4, veteran: 9, jeune: -5, egal: 3 },
  };
  const LIBELLES = { ecoute: 'Listen to what’s wrong', confiance: 'Tell him you trust him', felicite: 'Praise him', defi: 'Challenge him', meneur: 'Ask him to support the others', promesse: 'Promise him a big role' };
  // Les approches offertes dépendent de son moral
  function approches(p) {
    const m = moral(p), l = m < 45 ? ['ecoute', 'confiance', 'promesse'] : m < 80 ? ['felicite', 'defi', 'promesse'] : ['felicite', 'meneur', 'defi'];
    return l.filter(g => g !== 'promesse' || p.p !== 'G').map(g => [g, LIBELLES[g]]);
  }
  function rencontrer(S, i, genre) {
    const p = S.P[i];
    if (!peutRencontrer(S, p)) return { ok: false, raison: 'You met with him recently. Give him some time.' };
    let d, mot;
    if (genre === 'promesse') {
      if (p.p === 'G' || S.promesses.some(x => x.i === i)) return { ok: false, raison: 'No promise possible for this player right now.' };
      S.promesses.push({ i, reste: 8, tenus: 0 }); d = 12; mot = '“Perfect. I’ll prove it to you on the ice.”';
    } else {
      d = EFFETS[genre]?.[caractere(p)];
      if (d === undefined) return { ok: false, raison: 'Unknown approach.' };
      if (genre === 'felicite' && !(p.fo > 0)) d -= 4; // des fleurs sans les résultats sonnent faux
      mot = d >= 7 ? '“Thanks. I needed to hear it.”' : d > 0 ? '“All right. We keep going.”' : d === 0 ? 'He shrugs.' : '“I already do enough.” The meeting ends quickly.';
      // Un meneur qui accepte le mandat tire le groupe avec lui
      if (genre === 'meneur' && d > 0) Eng.roster(S, S.me).forEach(x => { if (x !== p) x.moral = borne(moral(x) + 1); });
    }
    p.vuDG = S.d; p.moral = borne(moral(p) + d);
    return { ok: true, mot, effet: d };
  }

  // Ce que l'adjoint fait quand le vestiaire lui est confié : il parle à celui qui file le plus mal, sans rien promettre
  function epauler(S) {
    const p = Eng.roster(S, S.me).filter(p => (moral(p) < 45 || p.demande) && peutRencontrer(S, p)).sort((a, b) => moral(a) - moral(b))[0]; if (!p) return false;
    const c = caractere(p), g = ['ecoute', 'confiance'].sort((a, b) => EFFETS[b][c] - EFFETS[a][c])[0]; return rencontrer(S, p.i, g).ok;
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
  const OUVERTURES = {
    ecoute: { dit: 'What’s going on? I’m listening.', pts: { competiteur: 2, sensible: 4, veteran: 3, jeune: 3, egal: 3 } },
    besoin: { dit: 'We need you here. I don’t want to lose you.', pts: { competiteur: 1, sensible: 3, veteran: 1, jeune: 3, egal: 2 } },
    ferme: { dit: 'You have a contract. I expect you to honor it.', pts: { competiteur: 1, sensible: -5, veteran: -2, jeune: -3, egal: -1 } },
  };
  const REPONSES = {
    role: 'I’m giving you a spot on the top two lines.',
    gagner: 'I’m going to strengthen the team. Give me 20 games.',
    contrat: 'We’ll settle your extension in the coming weeks.',
    confiance: 'You’re part of the core. I’ll take care of you.',
    franc: 'I won’t promise you anything I can’t deliver.',
  };
  // Chacun parle à sa façon : les mêmes faits, pas le même ton
  const VOIX = {
    competiteur: { debut: 'I won’t beat around the bush. It’s not working for me here anymore.', fin: 'I don’t play just to take part.' },
    sensible: { debut: 'Hi… I hesitated before writing you. I haven’t been happy here for a while.', fin: 'I can’t stop thinking about it, even at home.' },
    veteran: { debut: 'We know each other well enough to be honest. I think it’s time for me to move on.', fin: 'I don’t have a hundred seasons left.' },
    jeune: { debut: 'Hello. I don’t really know how to say this, but I’m not happy here.', fin: 'I just want my chance.' },
    egal: { debut: 'Got two minutes? I have to be honest: I’m not happy here anymore.', fin: 'It’s nothing against you.' },
  };
  const argent = k => `$${(k / 1000).toLocaleString('en-US', { maximumFractionDigits: 3 })}M`;
  const trio = (S, p) => { const L = S.teams[S.me].L, u = p.p === 'D' ? L.D : L.F, n = u.findIndex(x => x.includes(p.i)); return n < 0 ? null : `${n + 1}${((v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(n + 1)).replace(/\d+/,'')} ${p.p === 'D' ? 'pair' : 'line'}`; };
  // Celui qui occupe la place qu'il voudrait
  const rival = (S, p) => [...grandRole(S)].map(i => S.P[i]).filter(x => x.i !== p.i && (x.p === 'D') === (p.p === 'D') && Eng.ovr(x) <= Eng.ovr(p)).sort((a, b) => Eng.ovr(a) - Eng.ovr(b))[0];
  const fiche = S => { const l = Eng.table(S), k = l.findIndex(x => x.t === S.me), x = l[k]; return { texte: `${x.w}-${x.l}-${x.o}`, rang: k + 1, cave: k >= S.teams.length * .75 }; };
  function aveu(S, p, cause) {
    const t = trio(S, p), pj = p.s?.[0] || 0, stats = p.p !== 'G' && pj ? `${Eng.pts(p.s)} point${Eng.pts(p.s) !== 1 ? 's' : ''} in ${pj} game${pj !== 1 ? 's' : ''}` : '', f = fiche(S);
    if (cause === 'role') { const r = rival(S, p); return `${t ? `You’re playing me on the ${t}.` : 'I’m not even dressed.'}${r ? ` ${r.l} plays ahead of me, and I don’t think he deserves it more.` : ' I’m worth more than this.'}`; }
    if (cause === 'gagner') return f.texte === '0-0-0' ? 'I look at the team on paper and I don’t see how we win with that.' : `We’re ${f.texte}, ${f.rang === 1 ? '1st' : (v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(f.rang)} in the standings. I don’t see where we’re going.`;
    if (cause === 'contrat') return `I make ${argent(p.k.sal)}, my contract is up this year, and nobody’s said a word to me about it.${stats ? ` I have ${stats}, I think that’s worth a conversation.` : ''}`;
    return stats ? `I have ${stats}, and it feels like it changes nothing. Nobody tells me where I’m headed.` : 'I feel like a number. Nobody tells me where I’m headed.';
  }
  function doute(S, p, choix) {
    if (p.trahi !== undefined) return 'You promised me something before. It wasn’t kept. Why would I believe you this time?';
    if (choix === 'franc') return 'I appreciate you not telling me stories. But concretely, what changes for me?';
    if (choix === 'role') { const r = rival(S, p); return r ? `And ${r.l}, what are you going to tell him? I don’t want a spot that lasts two games.` : 'For how long? First bad game, I drop back down?'; }
    if (choix === 'gagner') return fiche(S).cave ? `We’re ${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(fiche(S).rang)}. You’re going to turn that around in 20 games?` : 'Strengthen it how? I’ve heard nice words before.';
    if (choix === 'contrat') return 'A cut-rate extension won’t fix anything. Are you serious about the money too?';
    return 'What does it mean, being part of the core? On the ice, I mean.';
  }
  const SUITES = {
    preuve: 'Here’s my plan, with dates. You can hold me to it.',
    parole: 'You have my word. Just watch me.',
    recul: 'You’re right to doubt. I’m not promising anything, but I wanted you to hear it from me.',
  };
  /* ---------- Parler franchement à un joueur : l'échange, sa place ---------- */
  const DIT = {
    echange: 'I want you to hear it from me: I’m looking to trade you.',
    reste: 'You’re not going anywhere. I’m counting on you.',
    avis: 'How are you feeling here? Tell me the truth.',
  };
  const REACTION = {
    echange: { competiteur: ['Fine. Send me to a team that wins.', -8], sensible: ['Oh… I wasn’t expecting that. I felt at home here.', -15], veteran: ['Thanks for telling me to my face. That’s rare.', -5], jeune: ['Did I do something wrong?', -14], egal: ['It’s a business. Keep me posted.', -7] },
    reste: { competiteur: ['Good. Now, build me a team.', 4], sensible: ['That’s good to hear. Really.', 8], veteran: ['Appreciated. My family will be relieved.', 6], jeune: ['Really? Thanks! I’ll pay you back.', 8], egal: ['Perfect. We keep going.', 4] },
  };
  const peutDiscuter = (S, p) => p.t === S.me && !(p.parle?.yr === S.yr && S.d - p.parle.d < 7);
  function discuter(S, i, sujet) {
    const p = S.P[i];
    if (p.t !== S.me || !DIT[sujet]) return { ok: false, raison: 'This player isn’t yours.' };
    if (!peutDiscuter(S, p)) return { ok: false, raison: 'You two just talked. Give him a few days.' };
    const c = caractere(p);
    let reponse, d, note = '';
    if (sujet === 'avis') {
      const m = moral(p);
      [reponse, d] = p.demande ? ['You know it: I want to leave.', 0] : m >= 70 ? ['I’m good. It’s a good group, and I have my place.', 2] : m >= 45 ? ['Things could be better. I’d like to feel I have a role.', 2] : ['Not great. If this goes on, I’ll have to think about myself.', 1];
    } else if (sujet === 'echange' && p.demande) { [reponse, d] = ['Good. That’s what I was asking for.', 3]; }
    else {
      [reponse, d] = REACTION[sujet][c];
      if (sujet === 'echange') {
        p.blocAn = S.yr;
        if (p.assure === S.yr) { d -= 10; p.trahi = S.yr; Eng.parole(S, p, false); reponse = 'You told me I wasn’t going anywhere. ' + reponse; delete p.assure; }
        if (moral(p) + d < 40) { p.demande = true; note = 'He’s asking to leave.'; }
      } else { if (p.assure === S.yr) d = 0; p.assure = S.yr; note = 'He’ll remember it if you put him on the block.'; }
    }
    p.moral = borne(moral(p) + d); p.parle = { yr: S.yr, d: S.d };
    return { ok: true, dit: DIT[sujet], reponse, effet: d, note };
  }
  /* ---------- La conversation : son vrai problème, ta réponse, l'effet et le suivi ---------- */
  const GAGES = { role: 8, gagner: 20, contrat: 15 }, DELAI = 10;
  const attenteDG = (S, p) => peutRencontrer(S, p) ? 0 : DELAI - (S.d - p.vuDG);
  const promesse = (S, p) => { const x = S.promesses.find(x => x.i === p.i); if (!x) return null; const type = x.type || 'role', total = GAGES[type]; return { type, total, reste: x.reste, joues: Math.max(0, total - x.reste), tenus: x.tenus, but: { role: 6, gagner: 10, contrat: 1 }[type] }; };
  const Rep = () => typeof Repliques !== 'undefined' ? Repliques : require('./repliques.js');
  // Les vrais faits dont ses phrases se servent
  function faits(S, p, titre) {
    const f = fiche(S), pj = p.s?.[0] || 0, L = S.teams[S.me].L, def = p.p === 'D', u = p.p === 'G' ? null : (def ? L.D : L.F).find(x => x.includes(p.i)), t = u ? trio(S, p) : null, r = p.p === 'G' ? null : rival(S, p);
    const joues = S.ph === 'season' ? S.res.slice(0, S.r).map(j => j.find(z => z.h === S.me || z.a === S.me)).filter(Boolean).slice(-5) : [], n = Eng.pts(p.s || []) || 0;
    const e = p.echos?.[0], jour = e ? new Date(Date.UTC(2025 + e.yr, 9, 2 + e.d)).toLocaleDateString('en-US', { day: 'numeric', month: 'long', timeZone: 'UTC' }).replace(/^1 /, '1er ') : '';
    return { t, unite: t ? `${def ? 'the' : 'the'} ${t}` : '', def, gardien: p.p === 'G', pj, age: p.age, min: p.p !== 'G' && pj ? Math.round(p.s[14] / pj / 60) : 0, stats: p.p !== 'G' && pj >= 5 && n ? `${n} point${n !== 1 ? 's' : ''} in ${((n,m)=>n+" "+(+n===1?m:m+"s"))(pj,'game')}` : '',
      bon: pj >= 5 && n / pj >= (def ? .35 : .5), rival: r?.l, ami: u?.filter(i => i !== p.i).map(i => S.P[i]?.l).filter(Boolean)[0], rang: f.rang, fiche: f.texte, sal: p.k ? argent(p.k.sal) : '', gage: promesse(S, p), n5: joues.length, v5: joues.filter(z => z.s[z.h === S.me ? 0 : 1] > z.s[z.h === S.me ? 1 : 0]).length,
      echo: e, jour, redite: !!e && e.yr === S.yr && e.s === titre && S.d - e.d < 60 };
  }
  // Son problème du moment, avec ses mots à lui
  function sujet(S, p) { const s = souci(S, p), x = faits(S, p, s.cle === 'bien' || s.cle === 'promesse' || s.cle === 'depart' ? null : s.titre), l = Rep().sien(S, p, x, s.cle, caractere(p)); return { ...s, dit: l.texte, ligne: l, x }; }
  function souci(S, p) {
    const m = moral(p), pj = p.s?.[0] || 0, t = trio(S, p), minutes = p.p !== 'G' && pj ? `${Math.round(p.s[14] / pj / 60)} min per game` : '', f = fiche(S), infos = (...l) => l.filter(Boolean).join(' · '), saison = S.ph === 'season';
    if (p.demande) return { cle: 'depart', titre: 'He wants out', detail: infos(t, minutes) };
    if (promesse(S, p)) return { cle: 'promesse', ton: 1, titre: 'He’s waiting for you to keep your word', detail: 'Your promise is still running' };
    if (p.p !== 'G' && saison && Eng.dispo(S, p) && attentes(S).has(p.i) && !grandRole(S).has(p.i)) return { cle: 'role', titre: 'He wants more ice time', detail: infos(t || 'Not in the lineup', minutes) };
    if (saison && m < 62 && f.rang > S.teams.length / 2 && pj >= 5) return { cle: 'gagner', titre: 'He’s tired of losing', detail: `${f.texte} · ${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(f.rang)} in the standings` };
    if (saison && p.k?.an === 1 && !p.k.prol && S.r >= 20) return { cle: 'contrat', titre: 'His contract is on his mind', detail: `${argent(p.k.sal)} · it’s up this year` };
    if (pj >= 8 && p.fo < -.9) return { cle: 'panne', titre: 'He’s struggling on the ice', detail: infos(p.p !== 'G' ? `${Eng.pts(p.s)} point${Eng.pts(p.s) !== 1 ? 's' : ''} in ${((n,m)=>n+" "+(+n===1?m:m+"s"))(pj,'game')}` : '', minutes) };
    if (m < 60) return { cle: 'confiance', titre: 'He feels forgotten', detail: infos(t, minutes) };
    return { cle: 'bien', ton: 1, titre: 'Nothing to report', detail: infos(t, minutes) };
  }
  // Une réponse franche ne promet rien : on respecte ou on boude, selon le caractère
  const FRANC = { competiteur: -3, sensible: -8, veteran: 3, jeune: -4, egal: 1 };
  // Le nom de chaque réponse sur son bouton ; ce que tu dis vraiment est dans repliques.js
  const REPLIQUES = { promesse: 'I’m giving you a big role', defi: 'Prove it on the ice', franc: 'Nothing changes for now', renfort: 'We’re going to win, I’m committed', prolonger: 'I want to extend you', ecoute: 'I’m listening', confiance: 'I believe in you', felicite: 'Great work', meneur: 'Help me with the others', reste: 'You’re not going anywhere', echange: 'I’m thinking of trading you' };
  const OFFRES = { depart: ['echange'], promesse: ['confiance', 'defi', 'felicite'], role: ['promesse', 'defi', 'franc', 'echange'], gagner: ['renfort', 'ecoute', 'meneur', 'echange'], contrat: ['prolonger', 'felicite', 'franc', 'echange'], panne: ['confiance', 'ecoute', 'defi', 'echange'], confiance: ['ecoute', 'confiance', 'reste', 'echange'], bien: ['felicite', 'meneur', 'reste', 'echange'] };
  const GAGE = { promesse: 'role', renfort: 'gagner', prolonger: 'contrat' };
  function effetDe(S, p, k) {
    const c = caractere(p);
    if (GAGE[k]) return { role: 12, gagner: 9, contrat: 10 }[GAGE[k]] - (p.trahi === S.yr ? 8 : 0) - Eng.mefiance(p, S.me) * 2;
    if (k === 'franc') return FRANC[c];
    if (k === 'reste') return p.assure === S.yr ? 0 : REACTION.reste[c][1];
    if (k === 'echange') return p.demande ? 3 : REACTION.echange[c][1] - (p.assure === S.yr ? 10 : 0);
    return EFFETS[k][c] - (k === 'confiance' ? Eng.mefiance(p, S.me) * 2 : 0) - (k === 'felicite' && !(p.fo > 0) ? 4 : 0);
  }
  // Tes réponses possibles, avec ce qu'on peut deviner de leur effet
  const reponses = (S, p) => OFFRES[sujet(S, p).cle].map(k => { const d = effetDe(S, p, k); return { k, b: REPLIQUES[k], note: k === 'promesse' ? 'A promise: 8 games to keep it' : k === 'renfort' ? 'A promise: 10 wins in 20 games' : k === 'prolonger' ? 'A promise: 15 games to sign' : k === 'echange' ? p.demande ? 'It’s what he’s asking for' : 'He’ll remember it' : k === 'reste' && d > 0 ? 'He’ll remember it if you trade him' : d >= 7 ? 'With him, it should land' : d > 0 ? 'A small effect, no risk' : d === 0 ? 'It won’t change much' : 'He might take it badly' }; });
  function causer(S, i, k) {
    const p = S.P[i];
    if (!p || p.t !== S.me || !OFFRES[sujet(S, p).cle].includes(k)) return { ok: false, raison: 'That’s no longer possible.' };
    if (!peutRencontrer(S, p)) return { ok: false, raison: 'You two just talked. Give him a few days.' };
    const s = sujet(S, p), avant = Math.round(moral(p)), c = caractere(p), moi = Rep().mien(S, p, s.x, k); let lui, prefixe = '', note = '';
    if (k === 'reste' || k === 'echange') { delete p.parle; const x = discuter(S, i, k); note = x.note; if (p.demande && k === 'echange' && !note) prefixe = x.reponse; else { lui = Rep().annonce(S, p, s.x, k, c); prefixe = /bougeais pas/.test(x.reponse) ? 'You told me I wasn’t going anywhere. ' : ''; } }
    else {
      const d = effetDe(S, p, k);
      if (GAGE[k]) S.promesses.push({ i, ...(k === 'promesse' ? {} : { type: GAGE[k] }), reste: GAGES[GAGE[k]], tenus: 0 });
      if (k === 'meneur' && d > 0) Eng.roster(S, S.me).forEach(x => { if (x !== p) x.moral = borne(moral(x) + 1); });
      lui = GAGE[k] && p.trahi === S.yr ? Rep().doute(S, p, s.x) : Rep().echo(S, p, s.x, k, c, d >= 7 ? 0 : d >= 0 ? 1 : 2);
      p.moral = borne(moral(p) + d);
    }
    p.vuDG = S.d; p.nCauses = (p.nCauses || 0) + 1; Rep().retenir(S, s.ligne, moi, lui);
    const apres = Math.round(moral(p));
    (p.echos ||= []).unshift({ yr: S.yr, d: S.d, k: REPLIQUES[k], s: s.titre, e: apres - avant }); p.echos.length = Math.min(3, p.echos.length);
    return { ok: true, sujet: s, dit: moi.texte, reponse: prefixe + (lui?.texte || ''), avant, apres, note, gage: GAGE[k] || null };
  }
  const texto = (S, p) => p.texto && p.texto.yr === S.yr ? p.texto : null;
  function ecrire(S, i) {
    const p = S.P[i];
    if (p.t !== S.me || !p.demande) return { ok: false, raison: 'He hasn’t asked to leave.' };
    if (texto(S, p)) return { ok: true, t: p.texto };
    if (!peutRencontrer(S, p)) return { ok: false, raison: 'You two just talked. Give him a few days.' };
    p.texto = { yr: S.yr, tour: 0, pts: 0, fil: [['lui', VOIX[caractere(p)].debut]] };
    return { ok: true, t: p.texto };
  }
  // Les choix offerts au tour en cours
  function repliques(S, p) {
    const t = texto(S, p);
    if (!t || t.fini) return [];
    if (t.tour === 0) return Object.entries(OUVERTURES).map(([k, x]) => [k, x.dit]);
    if (t.tour === 1) return Object.entries(REPONSES).filter(([k]) => k !== 'role' || p.p !== 'G');
    return Object.entries(SUITES);
  }
  function texter(S, i, choix) {
    const p = S.P[i], t = texto(S, p);
    if (!t || !repliques(S, p).some(([k]) => k === choix)) return null;
    const c = caractere(p);
    if (t.tour === 0) {
      t.pts += OUVERTURES[choix].pts[c]; t.tour = 1; t.cause = raison(S, p);
      const recul = choix === 'ferme' ? { sensible: 'Wow. OK. I shouldn’t have written you… ', competiteur: 'Don’t throw my contract at me, I know it. ', veteran: 'I’ve always honored my contracts. ', jeune: 'Uh… OK. ', egal: 'If that’s how you want it. ' }[c] : choix === 'besoin' ? 'Nice to hear. Except it doesn’t show. ' : 'Correct. ';
      t.fil.push(['moi', OUVERTURES[choix].dit], ['lui', `${recul}${aveu(S, p, t.cause)} ${VOIX[c].fin}`]);
      return t;
    }
    if (t.tour === 1) {
      // Répondre à la vraie raison porte ; à côté, ça sonne creux
      t.choix = choix; t.juste = choix === t.cause; t.tour = 2;
      t.pts += t.juste ? 8 : choix === 'franc' ? { competiteur: 2, sensible: -2, veteran: 6, jeune: -1, egal: 3 }[c] : 0;
      t.fil.push(['moi', REPONSES[choix]], ['lui', (t.juste || choix === 'franc' ? '' : 'That’s not what I was talking about. ') + doute(S, p, choix)]);
      return t;
    }
    // Le dernier mot : un plan convainc les têtes froides, la parole donnée touche les autres
    const froid = c === 'competiteur' || c === 'veteran' || c === 'egal';
    t.pts += choix === 'preuve' ? (froid ? 4 : 1) : choix === 'parole' ? (froid ? 1 : 4) : c === 'veteran' ? 3 : -3;
    if (p.trahi !== undefined) t.pts -= choix === 'parole' ? 10 : 6;
    if (t.choix === 'gagner' && fiche(S).cave) t.pts -= 3;
    t.fil.push(['moi', SUITES[choix]]);
    t.fini = true; t.reste = t.pts >= 8; t.sursis = t.reste && t.pts < 11; p.vuDG = S.d;
    const promesse = choix !== 'recul' && t.choix !== 'franc' && t.choix !== 'confiance';
    if (promesse) {
      const type = t.choix === 'role' ? undefined : t.choix;
      S.promesses = S.promesses.filter(x => x.i !== i);
      S.promesses.push({ i, type, reste: { role: 8, gagner: 20, contrat: 15 }[t.choix], tenus: 0 });
    }
    if (t.reste) { p.demande = false; p.moral = borne(t.sursis ? Math.max(56, moral(p) + 8) : Math.max(64, moral(p) + 16)); }
    else p.moral = borne(moral(p) + (t.juste ? 3 : 0));
    const fin = !t.reste ? { competiteur: 'No. I’ve made my decision. Find me a place somewhere else.', sensible: 'I’m sorry. I think I need a change of scenery.', veteran: 'Thank you for taking the time. But my request stands.', jeune: 'I don’t know… No. I’d rather leave.', egal: 'We talked, that’s good. But I still want to leave.' }[c]
      : t.sursis ? { competiteur: 'OK. I’ll give you a chance. One.', sensible: 'I’ll try. But don’t let me down, OK?', veteran: 'I’m withdrawing my request for now. Let’s talk again in a month.', jeune: 'OK… I’ll wait and see a bit.', egal: 'All right, we’ll see how it goes.' }[c]
      : { competiteur: 'Now we’re talking. Count on me, I’ll pay you back on the ice.', sensible: 'Thank you. Really. I needed to feel that someone cared.', veteran: 'Works for me. I’m staying, and I’ll look after the kids.', jeune: 'Really? OK! You won’t regret it.', egal: 'Perfect. Moving on.' }[c];
    t.fil.push(['lui', fin]);
    return t;
  }
  function ignorer(S, i) {
    const p = S.P[i];
    if (p.t !== S.me || !p.demande || p.ignore === S.yr) return null;
    p.ignore = S.yr; p.moral = borne(moral(p) - 8);
    const fuite = R() < .5;
    if (fuite) Presse.publier(S, { genre: 'Locker room', titre: `${p.l} is still waiting for an answer`, corps: [`${nom(p)} asked for a trade and management hasn’t followed up, according to his circle.`] });
    return { fuite };
  }

  /* ---------- Conférences de presse ---------- */
  const QUESTIONS = [
    { si: 'defaite', q: 'The losses are piling up. What’s wrong?', choix: [['I take the blame.', 4, -3, 'The room appreciates it. Upstairs, eyebrows go up.'], ['The guys need to give more.', -5, 3, 'The owner likes the firmness, the players less so.'], ['We stay calm, it’s a long season.', 1, 0, 'A careful answer, quickly forgotten.']] },
    { si: 'victoire', q: 'Your team is rolling. How far can it go?', choix: [['All the way to the Cup.', 3, 3, 'The city is buzzing. Now you have to deliver.'], ['One game at a time.', 1, 1, 'Simple and effective.'], ['We haven’t won anything yet.', -2, 2, 'Some players would’ve liked a compliment.']] },
    { si: 'tout', q: 'Trade rumors are going around. Any comment?', choix: [['Nobody’s leaving, I believe in this group.', 5, -1, 'The players breathe easier.'], ['Everyone is being evaluated.', -5, 2, 'The room tenses up.'], ['I don’t comment on rumors.', 0, 0, 'The reporters leave wanting more.']] },
    { si: 'tout', et: 'moyen', q: 'Fans say tickets are expensive for the show they’re getting. Your answer?', choix: [['We owe them a better effort.', -1, 2, 'The message goes over well outside.'], ['They should see how hard we work in practice.', 2, -3, 'The remark gets people talking, and not in a good way.'], ['We thank them for their support.', 0, 1, 'Nothing to make headlines.']] },
    { si: 'defaite', q: 'Three straight losses. Has your coach lost the room?', choix: [['Absolutely not, he has my support.', 3, -2, 'The bench appreciates the gesture.'], ['We’re evaluating everything, no exceptions.', -4, 2, 'The rumor takes off right away.'], ['Ask the players.', -2, -1, 'The players didn’t like having it passed back to them.']] },
    { si: 'defaite', et: 'maison', q: 'Your fans booed last night. Do you understand them?', choix: [['They’re right, we were bad.', -2, 2, 'The honesty goes over well in the stands.'], ['I’d like to see them cheer us on.', 2, -4, 'The line is on repeat on the radio.'], ['It’s part of the game.', 0, 0, 'Quickly forgotten.']] },
    { si: 'victoire', q: 'Three straight wins. Are you going to add a player to push for more?', choix: [['If the right piece comes along, yes.', 0, 3, 'The other GMs take note.'], ['This group deserves its chance as is.', 5, -1, 'The room puffs out its chest.'], ['Too early to talk about it.', 0, 0, 'A manager’s answer.']] },
    { si: 'victoire', et: 'gardien', q: 'Everyone’s talking about your goalie. Is he hiding your problems?', choix: [['A goalie is part of the team.', 1, 1, 'Simple and fair.'], ['Without him, we’d be somewhere else.', -3, 0, 'The skaters feel targeted.'], ['We win with twenty-three.', 3, 0, 'The room likes that.']] },
    { si: 'blesse', q: '{joueur} is out. Who’s going to step up?', choix: [['The kids will grab their chance.', 3, -1, 'On the farm, they’re getting ready.'], ['We’re looking outside.', -2, 2, 'The phones are ringing.'], ['Nobody replaces him, everyone does a little more.', 4, 0, 'A real leader’s answer.']] },
    { si: 'blesse', et: 'rechute', q: 'Some say {joueur} came back too soon last time. What about this time?', choix: [['Health comes before the standings.', 3, -1, 'The medical staff is relieved.'], ['He decides when he’s ready.', 0, -2, 'People question how it’s being handled.'], ['Our medical staff is excellent.', 1, 1, 'Nothing to add.']] },
    { si: 'limite', q: 'The deadline is coming. Are you a buyer?', choix: [['Yes, we want to win now.', 4, 3, 'Expectations go up.'], ['We won’t sacrifice the future.', 0, 1, 'The scouts are happy.'], ['It’ll depend on the next few games.', -2, 0, 'The room knows its fate is in play.']] },
    { si: 'limite', q: 'Several players admit they’re losing sleep over the deadline. A word for them?', choix: [['You’re my guys.', 5, -2, 'The shoulders relax.'], ['That’s the business.', -4, 1, 'Cold, but honest.'], ['Play well and you’ll have nothing to fear.', -1, 2, 'Message heard.']] },
    { si: 'bas', q: 'You’re at the bottom of the standings. Is this a rebuild?', choix: [['Yes, and I own it.', -3, 2, 'The fans know what to expect.'], ['Not a chance.', 3, -2, 'You’ll have to prove it.'], ['We’re repositioning.', 0, -1, 'Nobody’s fooled.']] },
    { si: 'haut', q: 'You’re at the top. Does the pressure change anything?', choix: [['Pressure is a privilege.', 3, 2, 'The line makes the headlines.'], ['We stay humble.', 1, 1, 'Nothing to see here.'], ['The others should be worried.', 4, -1, 'An opponent pins it to the bulletin board.']] },
    { si: 'mecontent', q: 'Word is {joueur} wants out. Can you confirm?', choix: [['He’s still an important part of the group.', 2, 0, 'The door stays open.'], ['Nobody is bigger than the team.', -2, 3, 'The reply makes noise.'], ['We’ll settle it among ourselves.', 3, 0, 'The room appreciates the discretion.']] },
    { si: 'tout', q: 'A former player says your organization treats its people badly. Your reaction?', choix: [['I’m going to call him.', 3, 0, 'The gesture gets noticed.'], ['He has his reasons to be bitter.', -3, 0, 'The feud lasts a week.'], ['Our door is always open.', 1, 1, 'Classique.']] },
    { si: 'tout', q: 'The schedule is packed. Are the players being pushed too hard in practice?', choix: [['We’re going to ease off.', 4, -2, 'The legs thank you.'], ['You don’t win by resting.', -4, 2, 'The veterans grumble.'], ['The coach is handling it very well.', 1, 0, 'Nothing new.']] },
    { si: 'tout', et: 'an', q: 'Are you satisfied with your power play?', choix: [['No, and that’s going to change.', -2, 2, 'The assistant coach has a long night.'], ['The goals will come.', 2, 0, 'Patience requested.'], ['I’ve seen worse.', 0, -2, 'The joke doesn’t land.']] },
    { si: 'tout', q: 'What do you think of the officiating lately?', choix: [['I can’t afford the fine.', 2, 1, 'The press room laughs.'], ['It’s unacceptable.', 4, -4, 'The league sends you a memo.'], ['Let’s control what we control.', 1, 1, 'Sobre.']] },
    { si: 'tout', q: 'A young fan asks: are you ever going to win the Cup?', choix: [['I promise, buddy.', 3, 1, 'The clip goes viral.'], ['We’re working hard for it.', 1, 1, 'Kind and careful.'], ['Ask my players.', -1, 0, 'A little awkward.']] },
  ];
  // Qui fait parler de lui en ce moment : le blessé le plus fort, ou le mécontent
  const vedette = (S, genre) => Eng.roster(S, S.me).filter(p => genre === 'blesse' ? p.inj >= 7 && Eng.ovr(p) >= 75 : p.demande).sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0];
  // La question colle à la saison, et ne revient pas tant que les autres n'ont pas passé
  function choisirQuestion(S, serie, victoires) {
    const rang = Eng.table(S).findIndex(x => x.t === S.me), lim = Math.round(S.sched.length * .81) - S.r;
    const vrai = { tout: true, defaite: serie && !victoires, victoire: serie && victoires, blesse: !!vedette(S, 'blesse'), mecontent: !!vedette(S, 'mecontent'), limite: lim > 0 && lim <= 8, bas: S.r > 12 && rang >= S.teams.length * .75, haut: S.r > 12 && rang < 6 };
    // Certaines questions demandent un fait de plus : on ne parle pas d'un problème que le club n'a pas
    const x = Eng.recents(S, S.me, 5), y = Eng.recents(S, S.me), dernier = S.res[S.r - 1]?.find(b => b.h === S.me || b.a === S.me);
    const faits = { moyen: rang >= S.teams.length / 2, maison: dernier?.h === S.me, gardien: x.n >= 3 && x.bc / x.n <= 2.4, rechute: !!vedette(S, 'blesse')?.rechute, an: y.an >= 20 && y.anb / y.an < .17 };
    const vues = S.confVues ||= [], rang9 = n => vues.lastIndexOf(n);
    const l = QUESTIONS.map((q, n) => n).filter(n => vrai[QUESTIONS[n].si] && (!QUESTIONS[n].et || faits[QUESTIONS[n].et])).sort((a, b) => rang9(a) - rang9(b));
    const neuves = l.filter(n => rang9(n) === rang9(l[0])), urgentes = neuves.filter(n => QUESTIONS[n].si !== 'tout');
    const n = pick(urgentes.length && R() < .7 ? urgentes : neuves), v = vedette(S, QUESTIONS[n].si);
    vues.push(n); if (vues.length > QUESTIONS.length) vues.shift();
    return { n, d: S.d, i: v?.i };
  }
  function repondre(S, n) {
    if (!S.conf) return null;
    const [texte, m, c, suite] = QUESTIONS[S.conf.n].choix[n];
    Eng.roster(S, S.me).forEach(p => p.moral = borne(moral(p) + m));
    S.confiance = borne(S.confiance + c);
    const si = QUESTIONS[S.conf.n].si;
    if ((si === 'defaite' && (m || c)) || (si === 'victoire' && m >= 3)) { const Co = typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js'); (typeof Suites !== 'undefined' ? Suites : require('./suites.js')).declaration(S, texte, ...pick(Co.journalistes(S))); }
    S.conf = null;
    Presse.publier(S, { genre: 'Press conference', titre: `“${texte.replace(/\.$/, '')}”`, corps: [`Asked by reporters, the general manager didn’t dodge the question.`, suite] });
    return suite;
  }
  const question = S => S.conf ? { texte: QUESTIONS[S.conf.n].q.replace('{joueur}', S.conf.i != null ? `${S.P[S.conf.i].f} ${S.P[S.conf.i].l}` : 'Your player'), choix: QUESTIONS[S.conf.n].choix.map(c => c[0]), effets: QUESTIONS[S.conf.n].choix.map(([, moral, conf]) => indice({ moral, conf })) } : null;
  /* L'indice sous une réponse : à qui elle plaît, à qui elle déplaît. « beaucoup » à partir de 4 points. */
  function indice({ fans = 0, conf = 0, moral = 0, joueur, lui = 0, gage }) {
    const l = [['the room', moral], ['the fans', fans], ['the owner', conf], [joueur ? joueur.l : '', lui]].filter(x => x[1]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
    const dire = (verbe, x) => { if (!x.length) return ''; const fort = x.filter(y => Math.abs(y[1]) >= 4).map(y => y[0]), peu = x.filter(y => Math.abs(y[1]) < 4).map(y => y[0]), et = y => y.join(' and '); return fort.length ? `${verbe} ${et(fort)} a lot${peu.length ? `, ${et(peu)} a little` : ''}` : `${verbe} ${et(peu)}`; };
    return { plus: dire('Pleases', l.filter(x => x[1] > 0)), moins: dire('Upsets', l.filter(x => x[1] < 0)), gage: gage ? 'You’re committing: he expects you to keep your word' : '' };
  }

  /* ---------- Le C et les A ---------- */
  // Ce qu'un joueur a pour mener une chambre, de 0 à 100 : le métier d'abord, puis le talent et l'humeur
  const leadership = p => Math.round(borne(30 + Math.min(32, Math.max(0, p.age - 21) * 3) + (Eng.ovr(p) - 70) * .9 + (moral(p) - 70) * .3 + Math.min(10, (p.car?.length || 0)), 5, 99));
  const avisMeneur = v => v >= 75 ? 'a natural leader' : v >= 60 ? 'respected in the room' : v >= 45 ? 'still has to prove himself' : 'too green for that';
  const lettre = (S, i) => i === S.capitaine ? 'C' : S.adjoints?.includes(i) ? 'A' : '';
  function nommerAdjoints(S) {
    const eff = Eng.roster(S, S.me);
    const gardes = (S.adjoints || []).filter(i => i !== S.capitaine && eff.some(p => p.i === i));
    const autres = eff.filter(p => p.p !== 'G' && p.i !== S.capitaine && !gardes.includes(p.i)).sort((a, b) => leadership(b) - leadership(a));
    S.adjoints = [...gardes, ...autres.map(p => p.i)].slice(0, 2);
  }
  // rang 0 : le C ; 1 et 2 : les A. Retirer une lettre pique ; le premier C de la saison peut souder le groupe.
  function nommer(S, rang, i) {
    assurer(S);
    const avant = rang === 0 ? S.capitaine : S.adjoints[rang - 1], p = S.P[i];
    if (avant === i || !p || p.t !== S.me) return;
    const ancien = S.P[avant], touche = (x, v) => { if (x && x.t === S.me) x.moral = borne(moral(x) + v); };
    if (rang === 0) {
      S.adjoints = S.adjoints.map(x => x === i ? avant : x);
      S.capitaine = i;
      const garde = S.adjoints.includes(avant);
      touche(ancien, garde ? -5 : -10);
      if (S.capAn !== S.yr) {
        S.capAn = S.yr;
        const v = leadership(p) >= 70 ? 2 : leadership(p) < 50 ? -3 : 0;
        if (v) Eng.roster(S, S.me).forEach(x => touche(x, v));
      }
      touche(p, 6);
    } else {
      if (i === S.capitaine) return;
      const autre = S.adjoints.indexOf(i);
      if (autre >= 0) S.adjoints[autre] = avant; else touche(ancien, -5);
      S.adjoints[rang - 1] = i;
      if (autre < 0) touche(p, 4);
    }
    nommerAdjoints(S);
  }
  // Ce que les trois lettres apportent au moral après chaque match
  function meneurs(S) {
    const poids = (i, f) => { const p = S.P[i]; return p && p.t === S.me && !p.inj ? (leadership(p) - 55) / 100 * f : 0; };
    return poids(S.capitaine, 1) + (S.adjoints || []).reduce((t, i) => t + poids(i, .35), 0);
  }

  /* ---------- Après chaque journée ---------- */
  function apres(S, matchs, ph) {
    assurer(S);
    const b = (matchs || []).find(z => z.h === S.me || z.a === S.me);
    if (S.conf && S.d - S.conf.d > 5) { S.conf = null; S.confiance = borne(S.confiance - 2); }
    if (b) {
      const k = b.h === S.me ? 0 : 1, gagne = b.s[k] > b.s[1 - k];
      const L = S.teams[S.me].L, habilles = new Set([...L.F.flat(), ...L.D.flat(), ...L.G]), veut = attentes(S), role = grandRole(S);
      const pression = gagne ? 1 : MARCHES[S.me].f;
      const meneur = meneurs(S), gens = (typeof Personnel !== 'undefined' ? Personnel : require('./personnel.js')).climat(S);
      for (const p of Eng.roster(S, S.me)) {
        let m = moral(p) + (gagne ? 1.1 : -pression * gens.calme) - (p.age >= 32 ? gens.dur : 0) + (70 - moral(p)) * .03 + meneur;
        if (!habilles.has(p.i) && Eng.dispo(S, p)) m -= Eng.ovr(p) >= 68 ? 1.8 : .4;
        else if (veut.has(p.i) && !role.has(p.i) && Eng.dispo(S, p)) m -= 1.2;
        p.moral = borne(m);
        if (moral(p) < 35 && Eng.ovr(p) >= 72 && !p.demande) { p.demande = true; Presse.publier(S, { genre: 'Locker room', titre: `${p.l} wants a change of scenery`, corps: [`According to his circle, ${nom(p)} isn’t happy anymore and would like to be traded.`, 'A meeting with management could still smooth things over.'] }); }
        else if (moral(p) >= 55) p.demande = false;
      }
      roder(S, 1, i => !S.P[i].inj);
      S.promesses = S.promesses.filter(x => {
        const p = S.P[x.i];
        if (p.t !== S.me) return false;
        if (Eng.absent(S, p)) return true;
        x.reste--; if (x.type === 'gagner' ? gagne : role.has(x.i)) x.tenus++;
        // Une prolongation signée règle la promesse sur-le-champ
        const signe = x.type === 'contrat' && (p.k?.prol || p.k?.an > 1);
        if (x.reste > 0 && !signe) return true;
        const tenue = x.type === 'contrat' ? signe : x.type === 'gagner' ? x.tenus >= 10 : x.tenus >= 6;
        Eng.parole(S, p, tenue); if (!tenue) p.trahi = S.yr;
        if (!tenue && x.type !== undefined) p.demande = true;
        p.moral = borne(moral(p) + (tenue ? 8 : -25));
        Eng.noterDg(S, tenue ? 3 : -8, tenue ? 'Promise kept' : 'Promise broken');
        (typeof Suites !== 'undefined' ? Suites : require('./suites.js')).promesse(S, p, x.type, tenue);
        Presse.note(S, tenue ? `Promise to ${nom(p)} kept.` : `${nom(p)}: the promise ${x.type === 'gagner' ? 'of a winning team' : x.type === 'contrat' ? 'of an extension' : 'of ice time'} wasn’t kept.`);
        return false;
      });
      if (ph === 'season') {
        const rang = Eng.table(S).findIndex(x => x.t === S.me) + 1;
        const pas = ((gagne ? .5 : -.5) + (rang <= (S.obj.jour ?? S.obj.rang) ? .3 : -.4)) * MARCHES[S.me].f;
        S.confiance = borne(S.confiance + (pas < 0 && enReconstruction(S) ? pas * .4 : pas));
        const recents = S.res.slice(0, S.r).map(r => r.find(z => z.h === S.me || z.a === S.me)).filter(Boolean).slice(-3).map(z => z.s[z.h === S.me ? 0 : 1] > z.s[z.h === S.me ? 1 : 0]);
        const serie = recents.length === 3 && recents.every(x => x === recents[0]);
        if (!S.conf && R() < (serie ? .45 : .1) * MARCHES[S.me].f * [.35, .7, 1.1][S.dose ?? 1]) {
          S.conf = choisirQuestion(S, serie, recents[0]);
        }
      }
    }
    if (b) (typeof Relations !== 'undefined' ? Relations : require('./relations.js')).apres(S);
    if (b) (typeof Chambre !== 'undefined' ? Chambre : require('./chambre.js')).apres(S, b.s[b.h === S.me ? 0 : 1] > b.s[b.h === S.me ? 1 : 0], b);
    // Bilan du propriétaire à la fin de la saison régulière
    if (ph === 'season' && S.ph !== 'season' && !S.bilanFait) {
      S.bilanFait = true;
      // L'objectif annoncé en conférence de presse a son propre verdict
      if (!(typeof Rentree !== 'undefined' ? Rentree : require('./rentree.js')).finSaison(S)) {
      const rang = Eng.table(S).findIndex(x => x.t === S.me) + 1, atteint = S.obj.rang === 16 ? Eng.enSeries(S, S.me) : rang <= S.obj.rang;
      S.confiance = borne(S.confiance + (atteint ? 15 : enReconstruction(S) ? -6 : -20));
      Eng.noterDg(S, atteint ? 8 : -6, atteint ? 'Season goal reached' : 'Season goal missed');
      Presse.publier(S, { genre: 'Owner', titre: atteint ? 'Mission accomplished, says the owner' : 'The owner is disappointed', corps: [`Season goal: ${S.obj.texte.toLowerCase()}. The team finishes ${rang === 1 ? '1st' : (v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(rang)}.`, atteint ? 'Management has full confidence going forward.' : S.confiance < 25 ? 'Behind the scenes, they say the next misstep will be the last.' : 'Changes are expected this summer.'] });
      }
    }
    (typeof Reaction !== 'undefined' ? Reaction : require('./reaction.js')).verdicts(S);
    appliquer(S);
  }
  return { epauler, indice, roles, viser, cible, delai, patience, enReconstruction, leadership, avisMeneur, lettre, nommer, meneurs, SEANCES, PLANS, plan, typeJour, preparation, vivre, pauses, apresMatch, ecrire, texter, repliques, texto, sujet, reponses, causer, promesse, attenteDG, discuter, peutDiscuter, ignorer, caractere, portrait, PORTRAITS, approches, MARCHES, moral, humeur, assurer, chimie, motChimie, detailChimie, roder, equipe, peutRencontrer, rencontrer, question, repondre, apres, appliquer };
})();
if (typeof module !== 'undefined') module.exports = Vestiaire;
