/* Fabriqué par outils/anglais.js à partir de src/incertains.js : ne pas modifier ici. */
/* Les joueurs incertains le soir du match : presque guéris ou grippés. Le DG décide s'ils jouent,
   s'ils se reposent, ou s'ils font d'abord l'échauffement. Aucun accès à la page. */
const Incertains = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const Moral = () => typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js');
  const PRESQUE = 4, MAXI = 2, CONTAGION = .2;
  const borne = (x, a, b) => Math.max(a, Math.min(b, x)), pick = l => l[Math.floor(Math.random() * l.length)], cote = p => Eng.ovr(p);
  const pos = p => Eng.cat(p) === 'D' ? 'D' : 'F';

  /* La partie du corps, pour en parler comme à l'aréna */
  const CORPS = [[/ankle/, 'his ankle'], [/knee|ACL|MCL|ligament|meniscus/, 'his knee'], [/shoulder|AC joint|collarbone/, 'his shoulder'], [/wrist/, 'his wrist'], [/hand|finger|thumb/, 'his hand'], [/back|lumbar|hernia/, 'his back'], [/groin|abdom/, 'his groin'], [/hamstring|thigh|quad/, 'his thigh'], [/rib|chest/, 'his ribs'], [/foot|toe|metatars/, 'his foot'], [/elbow/, 'his elbow'], [/hip/, 'his hip']];
  const corps = p => CORPS.find(([r]) => r.test(p.iw || ''))?.[1] || 'his injury';

  // Il jouerait normalement : déjà dans les lignes, ou meilleur que le dernier habillé à sa position
  function habilles(S) { const L = S.teams[S.me].L; return [...L.F.flat(), ...L.D.flat()]; }
  function utile(S, p) { const l = habilles(S); return l.includes(p.i) || l.some(i => pos(S.P[i]) === pos(p) && cote(S.P[i]) < cote(p) - 2); }
  const decision = (S, p) => p.soir && p.soir.yr === S.yr && p.soir.d === S.d ? p.soir : null;
  const grippe = p => !p.inj && p.grippe > 0;
  function possible(S, p) {
    if (p.t !== S.me || p.p === 'G' || p.sus || p.conge || p.ltir || p.ir) return false;
    return grippe(p) ? !p.joue && habilles(S).includes(p.i) : p.inj > 0 && p.inj <= PRESQUE && !/^concussion/.test(p.iw || '') && utile(S, p);
  }
  // Ceux dont il faut parler ce soir, tranchés ou non
  function liste(S) {
    if (S.ligue || !['season', 'playoffs'].includes(S.ph) || !Eng.myGame(S)) return [];
    return Eng.roster(S, S.me).filter(p => decision(S, p) || possible(S, p)).sort((a, b) => cote(b) - cote(a)).slice(0, MAXI);
  }
  const attente = S => liste(S).filter(p => !['joue', 'repos'].includes(decision(S, p)?.etat));

  // Celui qui prendrait sa place : la formation du match, avec et sans lui
  // S'il est déjà sorti des lignes, c'est le moins bon habillé à sa position qui garde sa place
  const dernier = (S, p) => { const l = habilles(S).map(i => S.P[i]).filter(x => pos(x) === pos(p)), m = l.filter(x => x.p === p.p); return (m.length ? m : l).sort((a, b) => cote(a) - cote(b))[0]; };
  function remplacant(S, p) {
    if (!habilles(S).includes(p.i)) return dernier(S, p) || null;
    const avant = p.repos; p.repos = S.d;
    const L = Eng.gameLines(S, S.me); if (avant === undefined) delete p.repos; else p.repos = avant;
    const base = new Set(habilles(S)), l = [...L.F.flat(), ...L.D.flat()].filter(i => !base.has(i)).map(i => S.P[i]).filter(x => pos(x) === pos(p));
    return l.sort((a, b) => cote(b) - cote(a))[0] || null;
  }
  const place = (S, p) => { const L = S.teams[S.me].L, D = p.p === 'D', n = (D ? L.D : L.F).findIndex(u => u.includes(p.i)); return n < 0 ? '' : D ? `${n + 1}${((v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(n + 1)).replace(/\d+/,'')} pair` : `${n + 1}${((v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(n + 1)).replace(/\d+/,'')} line`; };
  // La cote qu'il aurait en jouant diminué
  const diminuee = (p, f) => cote({ ...p, a: p.a.map(x => x * f) });

  function portrait(S, p) {
    const x = decision(S, p), malade = grippe(p) || !!x?.malade;
    const risque0 = malade ? CONTAGION : borne(.05 + p.inj * .05 + (p.age >= 33 ? .04 : 0) + (p.risque || 0) * .2, .08, .34), f0 = malade ? .9 : borne(.96 - p.inj * .012, .9, .96);
    const risque = x?.risque ?? risque0, f = x?.f ?? f0, c = diminuee(p, f), r = remplacant(S, p);
    return { p, malade, etat: x?.etat || 'incertain', jours: malade ? p.grippe : p.inj, corps: corps(p), place: place(S, p), risque, avant: risque0, f, cote: Math.min(c, cote(p) - 1), remplacant: r, constat: x?.constat, mot: mot(p, x ? 1 : 0), avis: avis(S, p, malade, risque, c, r) };
  }
  // La médecin pèse le risque, l'importance du match et l'écart avec le remplaçant
  function avis(S, p, malade, risque, c, r) {
    const ecart = r ? c - cote(r) : 20, series = S.ph === 'playoffs', limite = (series ? .24 : .13) + borne(ecart, 0, 15) * .003;
    const joue = malade ? ecart >= 4 && risque <= CONTAGION : risque <= limite && ecart > 1;
    return { joue, texte: malade ? joue ? '“He’s weak, but he can play. Keep him away from the others.”' : '“A night in bed would do him more good than a game.”'
      : joue ? series ? '“During the season, I’d say no. In the playoffs, you can make a case.”' : '“The risk is small. If he feels good, I’m not against it.”' : ecart <= 1 && risque <= limite ? '“In that shape, he wouldn’t help you more than his replacement.”' : p.inj <= 2 ? '“A little more patience, and it’s behind us.”' : '“It’s too early. I don’t want to see him back here for a month.”' };
  }
  const MOTS = {
    competiteur: [['Put me in the lineup. The rest is my problem.', 'I’m playing. Not even up for discussion.', 'It hurts, but I’ve hurt before.'], ['I’ve played with worse than that.', 'Don’t do this. Let me play.', 'Don’t look at me like that. I’m ready.']],
    sensible: [['I want to help, but I’m a little scared of making it worse.', 'I don’t really know. What would you do?', 'If you need me, I’ll go.'], ['I still feel it a bit. I won’t hide it from you.', 'I’ll respect your decision.', 'I don’t want to hurt the team.']],
    veteran: [['I know my body. At least let me do the warm-up.', 'At my age, you rarely play at a hundred percent.', 'Give me the warm-up, and I’ll tell you the truth.'], ['Honestly? It pulls a little.', 'I can give you twelve good minutes.', 'It’s your call. I’ll be ready.']],
    jeune: [['I’m fine! I’m pretty sure I’m fine.', 'Please, I don’t want to lose my spot.', 'I can play. Ask the coach!'], ['It felt better this morning, I swear.', 'I can do it, look!', 'Can I at least stay on the bench?']],
    egal: [['I can play or wait. You decide.', 'I can deal with it.', 'A few more days wouldn’t hurt, but I can go.'], ['It’s not perfect. It’s playable.', 'Up to you.', 'I feel so-so.']],
  };
  const mot = (p, n) => { const l = MOTS[Moral().caractere(p)][n]; return l[(p.i + (p.hb?.length || 0) + (p.nSoirs || 0)) % l.length]; };
  const CONSTATS = {
    bon: [['No discomfort', 'He’s skating hard both ways. The trainer gives a thumbs-up.'], ['He looks free', 'Not one grimace in fifteen minutes.'], ['Better than expected', 'He called for the puck in every drill.']],
    pareil: [['Nothing new', 'He’s holding up, nothing more.'], ['No better, no worse', 'He’s careful in the corners.'], ['He’s managing the pain', 'Fine in a straight line, slower in the turns.']],
    pire: [['He’s protecting {c}', 'He avoids contact. It worries the trainer.'], ['Things aren’t good', 'He left the ice before the others.'], ['He’s favoring {c}', 'He didn’t take a single full-strength shot.']],
  };
  const GRIPPE = { bon: [['He’s got his color back', 'He drank, he ate, and he’s keeping it all down.']], pareil: [['Still weak', 'He’s skating, but he stops often to catch his breath.']], pire: [['He’s got no legs', 'He sat on the bench after five minutes.']] };

  function echauffement(S, i, tirage = Math.random()) {
    const p = S.P[i]; if (!possible(S, p) || decision(S, p)) return { ok: false, raison: 'This choice is no longer possible.' };
    const x = portrait(S, p), k = tirage < .45 ? 'bon' : tirage < .7 ? 'pareil' : 'pire', c = pick((x.malade ? GRIPPE : CONSTATS)[k]);
    p.soir = { yr: S.yr, d: S.d, etat: 'echauffe', malade: x.malade, ton: k, risque: k === 'bon' ? x.risque * .5 : k === 'pire' ? borne(x.risque * 1.7, 0, .5) : x.risque, f: borne(x.f + (k === 'bon' ? .025 : k === 'pire' ? -.045 : 0), .84, .98), constat: c.map(t => t.replace('{c}', x.corps)) };
    return { ok: true, ton: k };
  }
  const moral = (p, n) => { p.moral = borne((p.moral ?? 70) + n, 0, 100); };
  // Il prend sa place dans les lignes : la sienne, ou celle du moins bon habillé à sa position
  function habiller(S, p) {
    const L = S.teams[S.me].L; if (habilles(S).includes(p.i)) return;
    const pire = dernier(S, p)?.i;
    for (const u of [...L.F, ...L.D]) { const k = u.indexOf(pire); if (k >= 0) { u[k] = p.i; return; } }
  }
  function trancher(S, i, joue, parLeCoach) {
    const p = S.P[i], avant = decision(S, p); if ((!possible(S, p)) || ['joue', 'repos'].includes(avant?.etat)) return { ok: false, raison: 'It’s already decided.' };
    const x = portrait(S, p), c = Moral().caractere(p);
    p.soir = { ...(avant || {}), yr: S.yr, d: S.d, malade: x.malade, risque: x.risque, f: x.f, etat: joue ? 'joue' : 'repos', coach: parLeCoach ? 1 : 0 }; p.nSoirs = (p.nSoirs || 0) + 1;
    if (joue) {
      if (x.malade) { p.grf = x.f; p.expo = x.risque; }
      else { p.joue = { iw: p.iw, j: p.inj, risque: x.risque, f: x.f, soir: 1 }; p.inj = 0; habiller(S, p); }
      moral(p, 2);
    } else { p.repos = S.d; if (x.malade) p.grippe = Math.max(1, p.grippe - 2); if (c === 'competiteur' && !parLeCoach) moral(p, -2); }
    return { ok: true, joue, x };
  }
  // Le DG n'a rien dit (simulation, ou match lancé tout de suite) : l'entraîneur suit l'avis médical
  function auto(S) { for (const p of attente(S)) trancher(S, p.i, portrait(S, p).avis.joue, true); }

  return { liste, attente, portrait, echauffement, trancher, auto, decision };
})();
if (typeof module !== 'undefined') module.exports = Incertains;
