/* Fabriqué par outils/anglais.js à partir de src/relations.js : ne pas modifier ici. */
/* Les relations en dehors de la glace : ce qu'un ami ou un rival change à un contrat, l'histoire de chaque lien,
   et le courant qui passe (ou pas) entre l'entraîneur et chaque joueur. Aucun accès à la page. */
const Relations = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const V = () => typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js');
  const K = () => typeof Entraineurs !== 'undefined' ? Entraineurs : require('./coachs.js');
  const Ch = () => typeof Chambre !== 'undefined' ? Chambre : require('./chambre.js');
  const Presse = () => typeof News !== 'undefined' ? News : require('./news.js');
  const R = Math.random, borne = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x));
  const cle = (a, b) => a < b ? `${a}-${b}` : `${b}-${a}`, lien = (S, a, b) => S.liens?.[cle(a, b)];

  /* ---------- Les contrats ----------
     Un grand ami, c'est une quarantaine de matchs sur la même ligne. Il compte s'il est sous contrat l'an prochain. */
  const AMI = 65, RIVAL = 30, REFUS = 45;
  const reste = (S, q) => S.ph === 'season' || S.ph === 'playoffs' ? q.k?.an > 1 || !!q.k?.prol : q.k?.an > 0;
  function autour(S, p, t) {
    const amis = [], partants = [], rivaux = [];
    if (S.liens) for (const q of Eng.roster(S, t)) {
      if (q === p) continue;
      const r = lien(S, p.i, q.i); if (!r) continue;
      if (r.h >= RIVAL) rivaux.push([q, r.h]); else if (r.f >= AMI) (reste(S, q) ? amis : partants).push([q, r.f]);
    }
    const tri = l => l.sort((a, b) => b[1] - a[1]).map(x => x[0]);
    return { pire: Math.max(0, ...rivaux.map(x => x[1])), amis: tri(amis), partants: tri(partants), rivaux: tri(rivaux) };
  }
  // Le prix demandé pour jouer dans le club t : un ami le fait baisser, un rival ou un coach brouillé le fait monter
  function prix(S, p, t) {
    const x = autour(S, p, t); let f = x.amis.length > 1 ? .94 : x.amis.length ? .96 : 1;
    if (x.rivaux.length) f *= 1.1;
    if (t === S.me && p.t === S.me) { const v = rapport(S, p); if (v !== null) f *= v <= BAS ? 1.06 : v >= HAUT ? .98 : 1; }
    return f * (1 + Eng.mefiance(p, t) * .03);
  }
  // Un joueur libre ne vient pas jouer avec un ennemi
  function refus(S, p, t) {
    if (p.t === t) return null;
    const x = autour(S, p, t);
    return x.pire >= REFUS ? `He refuses to play with ${x.rivaux[0].l}. There’s too much bad blood between them.` : null;
  }
  // Ce que ça vaut quand il compare deux clubs
  const attrait = (S, p, t) => { const x = autour(S, p, t); return (x.amis.length ? 1.07 : 1) * (x.pire >= REFUS ? .6 : x.rivaux.length ? .88 : 1); };
  // Les mêmes faits, en phrases, pour le dossier de l'agent et la fiche : [pour lui ?, texte, effet]
  function raisons(S, p, t = S.me) {
    const x = autour(S, p, t), sien = p.t === t, out = [], noms = l => l.slice(0, 2).map(q => q.l).join(' and ');
    if (x.amis.length) out.push([false, `${sien ? 'He wants to stay with' : 'He’d like to play with'} ${noms(x.amis)}. He’s asking for a little less.`, x.amis.length > 1 ? .06 : .04]);
    else if (sien && x.partants.length) out.push([true, `${x.partants[0].l}, his close friend, has no contract for next year. Extend him first and the price will drop.`, .01]);
    if (x.rivaux.length) out.push([true, `He doesn’t get along with ${noms(x.rivaux)}. ${refus(S, p, t) ? 'He won’t sign.' : 'He’s asking for more.'}`, .1]);
    if (sien && t === S.me) { const v = rapport(S, p); if (v !== null && v <= BAS) out.push([true, `He’s on bad terms with ${K().coach(S).nom}. He’s asking for more to stay.`, .06]); else if (v !== null && v >= HAUT) out.push([false, `He gets along well with ${K().coach(S).nom}.`, .02]); }
    const m = Eng.mefiance(p, t);
    if (m > 0) out.push([true, 'He hasn’t forgotten a broken promise here. He’s asking for more.', m * .03]); else if (m < 0) out.push([false, 'Your word means something to him. He’s asking for a little less.', -m * .03]);
    return out;
  }

  /* ---------- L'histoire du lien ---------- */
  const DEBUT = Date.UTC(2025, 9, 2), saison = y => `${2025 + y}-${String(26 + y).slice(-2)}`;
  const date = (y, d) => { const t = new Date(DEBUT); t.setUTCFullYear(2025 + y); t.setUTCDate(2 + d); return `${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][t.getUTCMonth()]} ${t.getUTCDate()}`; };
  const quand = (S, o) => o[0] === S.yr ? date(o[0], o[1]) : saison(o[0]);
  const du = (S, o) => o[0] === S.yr ? `on ${date(o[0], o[1])}` : `in ${saison(o[0])}`;
  function histoire(S, a, b) {
    const r = lien(S, a, b); if (!r) return '';
    if (r.h < RIVAL && r.me) return `${S.P[r.me[2]].l} became ${S.P[r.me[2] === a ? b : a].l}’s mentor ${du(S, r.me)}.`;
    if (r.h >= RIVAL) {
      const n = r.n || 0, c = r.c; if (!c) return 'They can’t stand each other anymore.';
      const tete = c[2] === 'bagarre' ? `Rivals since their fight ${du(S, c)}` : c[2] === 'chambre' ? `At odds since a dust-up at practice, ${quand(S, c)}` : `Rivals since a dirty hit by ${S.P[c[3]].l}, ${quand(S, c)}`;
      return `${tete}${n > 1 ? `. ${n} run-ins in all` : ''}.`;
    }
    const m = r.m || 0, but = r.b || 0, faits = m ? `${but ? `${but} goal${but !== 1 ? 's' : ''} together` : 'no goals together'} in ${m} game${m !== 1 ? 's' : ''} on the same line` : '';
    return r.o ? `Duo since ${quand(S, r.o)}${faits ? `: ${faits}` : ''}.` : faits ? `${faits[0].toUpperCase()}${faits.slice(1)}.` : 'They’ve gotten used to playing together.';
  }

  /* ---------- L'entraîneur et ses joueurs ----------
     De 0 à 100. Le rôle, la forme, l'effort et l'âge font bouger le courant après chaque match ;
     le tempérament des deux hommes fait le reste. Un nouvel entraîneur repart à neuf. */
  const HAUT = 72, BAS = 25;
  const atomes = (i, k) => { let h = Math.imul(i * 131 + k * 7919 + 17, 2654435761); h ^= h >>> 15; return (h >>> 0) % 29 - 14; };
  const etat = S => { const k = S.bancs?.[S.me]; if (k === undefined) return null; return S.rapport?.k === k ? S.rapport : S.rapport = { k, v: {}, m: {} }; };
  function morceaux(S, p, c) {
    const k = K().coach(S), jeune = p.age <= 23, vieux = p.age >= 31, a = p.a[p.p === 'G' ? 5 : 12], out = [['atomes', atomes(p.i, S.bancs[S.me])]];
    if (jeune) out.push(['jeune', (k.patience - 3) * 7]); else if (vieux) out.push(['vieux', (3 - k.patience) * 5]);
    out.push(['effort', a >= 14 ? 9 : a <= 7 ? -9 : 0], ['forme', borne((p.fo || 0) * 6, -12, 12)], ['voix', (K().notes(k).mot - 12) * 1.2]);
    if (c) out.push(['role', c.banc ? (Eng.ovr(p) >= 68 ? -38 : -12) : c.veut && !c.a ? -30 : c.a && !c.veut ? 20 : 0]);
    if (p.demande) out.push(['demande', -12]);
    return out;
  }
  const depart = (S, p) => borne(57 + morceaux(S, p).reduce((s, x) => s + x[1], 0) * .6, 32, 68);
  const rapport = (S, p) => { if (p.t !== S.me || !S.bancs) return null; const e = etat(S); return e.v[p.i] ?? depart(S, p); };
  const NIVEAUX = v => v >= HAUT ? 'His favorite' : v >= 58 ? 'Good' : v > 40 ? 'Fine' : v > BAS ? 'Tense' : 'Broken';
  const MOTS = {
    atomes: ['The two of them click.', 'Their personalities don’t match.'], jeune: ['This coach gives young players a chance.', 'This coach has no patience with young players.'],
    vieux: ['This coach leans on his veterans.', 'This coach would rather go with young players.'], effort: ['He never cheats on effort.', 'The coach faults him for taking nights off.'],
    forme: ['His last few games have earned him the bench’s trust.', 'His last few games have cost him the bench’s trust.'], voix: ['He responds well to his speeches.', 'He doesn’t respond to his speeches anymore.'],
    role: ['The coach gives him more ice than expected, and he pays him back.', 'He thinks he’s better than the spot he’s given.'], demande: ['', 'He wants out, and you can feel it on the bench.'],
  };
  const MOTS_F = { ...MOTS, jeune: ['This coach gives young players a chance.', 'This coach has no patience with young players.'], vieux: ['This coach leans on her veterans.', 'This coach would rather go with young players.'], effort: ['He never cheats on effort.', 'The coach faults him for taking nights off.'], role: ['The coach gives him more ice than expected, and he pays her back.', 'He thinks he’s better than the spot he’s given.'] };
  // La relation d'un joueur avec le coach, avec sa cause principale
  function avecCoach(S, p) {
    const v = rapport(S, p); if (v === null) return null;
    const e = etat(S), sens = v >= 50 ? 1 : -1, c = e.m[p.i] || morceaux(S, p).sort((a, b) => b[1] * sens - a[1] * sens)[0][0];
    return { v: Math.round(v), nom: NIVEAUX(v), ton: v >= HAUT ? 1 : v <= BAS ? -1 : 0, mot: v > 40 && v < 58 ? 'Nothing special between the two.' : c === 'banc' ? 'He’s not playing, and he holds it against him.' : (K().femme(K().coach(S)) ? MOTS_F : MOTS)[c][v >= 50 ? 0 : 1] };
  }
  function apres(S) {
    const e = etat(S); if (!e) return;
    const ro = V().roles(S), ici = Eng.roster(S, S.me), pr = [];
    for (const p of S.P) if (p.froid && !Eng.humain(S, p.t)) delete p.froid;
    for (const p of ici) {
      const v = e.v[p.i] ?? depart(S, p); if (p.inj) { e.v[p.i] = v; continue; }
      const c = p.p === 'G' ? null : { banc: !ro.habilles.has(p.i), veut: ro.veut.has(p.i), a: ro.role.has(p.i) }, l = morceaux(S, p, c);
      const n = e.v[p.i] = +borne(v + (borne(57 + l.reduce((s, x) => s + x[1], 0), 4, 96) - v) * .06).toFixed(1), sens = n >= 50 ? 1 : -1, x = l.sort((a, b) => b[1] * sens - a[1] * sens)[0][0];
      e.m[p.i] = x === 'role' && c.banc ? 'banc' : x;
      if (n <= BAS) { p.froid = true; p.moral = borne(V().moral(p) - .4); } else delete p.froid;
      delete p.chouchou; if (n >= HAUT) pr.push([n, p]);
    }
    pr.sort((a, b) => b[0] - a[0]).slice(0, 3).forEach(([, p]) => { p.chouchou = true; p.moral = borne(V().moral(p) + .3); });
    for (const i of Object.keys(e.v)) if (S.P[i].t !== S.me && !(S.P[i].t === -4 && S.P[i].ferme === S.me)) { delete e.v[i]; delete e.m[i]; }
    conflit(S, e, ici);
    encadrer(S);
    retours(S);
  }
  const favoris = S => Eng.roster(S, S.me).filter(p => rapport(S, p) >= HAUT).sort((a, b) => rapport(S, b) - rapport(S, a));
  const brouilles = S => Eng.roster(S, S.me).filter(p => rapport(S, p) <= BAS).sort((a, b) => rapport(S, a) - rapport(S, b));

  // Quand ça éclate, c'est toi qui tranches
  function conflit(S, e, ici) {
    if (S.evt || S.ph !== 'season' || (e.dern !== undefined && S.d - e.dern < 35)) return;
    const p = ici.filter(q => !q.inj && e.v[q.i] <= BAS && Eng.ovr(q) >= 68).sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0];
    if (!p || R() > .3) return;
    const k = K().coach(S), kl = k.nom.split(' ').slice(1).join(' '), x = avecCoach(S, p);
    e.dern = S.d;
    S.evt = { type: 'coach', a: p.i, d: S.d, titre: `${p.f} ${p.l} and ${k.nom} aren’t speaking anymore`, texte: `${x.mot} Practice ended in shouting. Both are waiting for you to choose.`, choix: [`Back ${kl}`, `Back ${p.l}`, 'Sit them down in your office'] };
  }
  function regler(S, n) {
    const x = S.evt, p = S.P[x.a], e = etat(S), k = K().coach(S), c = V().caractere(p), bouge = (v, m) => { e.v[p.i] = v; p.moral = borne(V().moral(p) + m); if (v > BAS) delete p.froid; };
    S.evt = null;
    if (n === 0) { bouge(32, c === 'sensible' ? -14 : -9); return `${p.l} got the message, but he didn’t like it. ${k.nom} feels supported.`; }
    if (n === 1) { bouge(46, 9); Ch().facher(S, 14); return `${p.l} thanks you. ${k.nom} took it as an insult: his message will carry less weight for two weeks.`; }
    if (R() < borne(.45 + (K().notes(k).mot - 12) * .04 + (c === 'veteran' || c === 'egal' ? .12 : c === 'competiteur' ? -.08 : 0), .25, .8)) { bouge(56, 6); return 'They talked for a long time. It ended with a handshake.'; }
    bouge(14, -6); return 'They barely said three words. It’s even worse than before.';
  }
  /* ---------- Les mentors ----------
     Tu jumelles un vétéran et un jeune. Leur entente se découvre à l'usage : bonne, le jeune apprend du vétéran ;
     mauvaise, les deux perdent leur temps. Au premier passage, les jumelages faits d'eux-mêmes sont repris. */
  const MAX_DUOS = 3, N = s => (R() + R() + R() - 1.5) * s;
  const genre = p => p.p === 'G' ? 'G' : p.p === 'D' ? 'D' : 'F';
  const apprend = p => p.age <= 23 && (p.pot || 0) > Eng.ovr(p);
  // Ce que le vétéran fait mieux que lui : seules ces habiletés peuvent progresser. [habileté, écart], les plus grands écarts d'abord
  const lecons = (q, p, n = 3) => p.a.map((v, k) => [k, q.a[k] - v]).filter(x => x[1] > 0 && p.a[x[0]] < 20).sort((a, b) => b[1] - a[1]).slice(0, n);
  const peutGuider = (q, p) => q.i !== p.i && q.age >= 29 && (genre(q) === 'G') === (genre(p) === 'G') && lecons(q, p, 1).length > 0;
  // Ce qu'on peut prévoir de l'extérieur, et pourquoi
  function prevoir(S, q, p) {
    const cq = V().caractere(q), cp = V().caractere(p), r = lien(S, q.i, p.i), l = []; let n = 53;
    const plus = (x, t) => { n += x; if (t) l.push([Math.abs(x), t]); };
    if (genre(q) === genre(p)) plus(12, 'Same position'); else plus(-10, 'Not the same position');
    const lead = V().leadership(q); plus((lead - 62) * .45, lead >= 74 ? 'A true leader' : lead < 52 ? 'Not a leader' : '');
    if (q.pays === p.pays) plus(8, 'Same country');
    if (cq === 'competiteur' && cp === 'sensible') plus(-14, 'Too tough for a sensitive kid'); else if (cq === 'competiteur' && cp === 'competiteur') plus(8, 'Two competitors'); else if ((cq === 'veteran' || cq === 'egal') && cp === 'sensible') plus(8, 'Calm, with a sensitive kid');
    if (cq === 'sensible') plus(-5, '');
    if (r?.h >= RIVAL) plus(-30, 'They don’t get along'); else if (r?.f >= 40) plus(10, 'Already friends');
    return { n, avis: n >= 64 ? 'Good bet' : n >= 48 ? 'Worth a try' : 'Risky', ton: n >= 64 ? 1 : n >= 48 ? 0 : -1, pourquoi: l.sort((a, b) => b[0] - a[0]).slice(0, 2).map(x => x[1]) };
  }
  const cible = (S, x) => borne(prevoir(S, S.P[x.m], S.P[x.j]).n + ((atomes(x.m * 7 + x.j, 3)) * 1.25), 5, 95);
  function mentorat(S) {
    if (S.mentorat) return S.mentorat;
    const pris = new Set(), l = [];
    for (const p of Eng.roster(S, S.me).filter(apprend).sort((a, b) => b.pot - a.pot)) { const q = Eng.mentor(S, p); if (q && !pris.has(q.i) && l.length < 2) { pris.add(q.i); l.push({ m: q.i, j: p.i, yr: S.yr, d: S.d, u: 55, g: 0 }); } }
    return S.mentorat = { l };
  }
  const entente = u => u >= 70 ? 'It clicks' : u >= 55 ? 'Getting along' : u >= 42 ? 'Warming up' : u > 28 ? 'Friction' : 'Not working';
  const paires = S => mentorat(S).l.filter(x => S.P[x.m].t === S.me).map(x => ({ ...x, mentor: S.P[x.m], jeune: S.P[x.j], nom: entente(x.u), ton: x.u >= 55 ? 1 : x.u <= 41 ? -1 : 0, absent: S.P[x.j].t !== S.me }));
  const aspirants = S => { const l = mentorat(S).l; return Eng.roster(S, S.me).filter(p => apprend(p) && !l.some(x => x.j === p.i)).sort((a, b) => b.pot - a.pot); };
  const guides = (S, j) => { const l = mentorat(S).l, p = S.P[j]; return Eng.roster(S, S.me).filter(q => peutGuider(q, p) && !l.some(x => x.m === q.i)).map(q => ({ p: q, lecons: lecons(q, p).map(x => x[0]), ...prevoir(S, q, p) })).sort((a, b) => b.n - a.n); };
  function jumeler(S, m, j) {
    const M = mentorat(S), q = S.P[m], p = S.P[j];
    if (M.l.length >= MAX_DUOS) return { ok: false, raison: `Three pairings at a time, no more. Split one up first.` };
    if (!p || !q || p.t !== S.me || q.t !== S.me || !apprend(p) || !peutGuider(q, p) || M.l.some(x => x.m === m || x.j === j)) return { ok: false, raison: 'This pairing isn’t possible.' };
    M.l.push({ m, j, yr: S.yr, d: S.d, u: 50, g: 0 });
    return { ok: true };
  }
  function separer(S, j) {
    const M = mentorat(S), x = M.l.find(z => z.j === j); if (!x) return false;
    M.l = M.l.filter(z => z !== x);
    if (x.u >= 55 && S.P[j].t === S.me) S.P[j].moral = borne(V().moral(S.P[j]) - 4);
    return true;
  }
  function encadrer(S) {
    const M = mentorat(S), org = p => p.t === S.me || (p.t === -4 && p.ferme === S.me);
    for (const x of [...M.l]) {
      const q = S.P[x.m], p = S.P[x.j], fin = t => { M.l = M.l.filter(z => z !== x); if (t) Presse().note(S, t); };
      if (!org(p)) { fin(''); continue; }
      if (!org(q)) { if (x.u >= 55) { p.moral = borne(V().moral(p) - 6); fin(`${p.f} ${p.l} loses his mentor. ${q.l}’s departure hits him hard.`); } else fin(''); continue; }
      if (!apprend(p)) { fin(x.u >= 55 ? `${p.f} ${p.l} no longer needs a mentor. He thanks ${q.f} ${q.l}.` : ''); continue; }
      if (p.t !== S.me || q.t !== S.me || p.inj || q.inj) continue;
      x.u = +borne(x.u + (cible(S, x) - x.u) * .07 + N(2), 3, 97).toFixed(1);
      if (x.u >= 55) {
        q.moral = borne(V().moral(q) + .1);
        const r = (S.liens ||= {})[cle(x.m, x.j)] ||= { f: 0, h: 0, yr: S.yr }; if (r.f < 80) r.f += 1.6; r.me ||= [x.yr, x.d, x.m]; r.yr = S.yr;
        if (R() < .03 + (x.u - 55) * .0012) {
          const l = p.a.map((v, k) => k).filter(k => p.a[k] < 20 && q.a[k] > p.a[k]);
          if (l.length) { const k = l[Math.floor(R() * l.length)]; p.a[k]++; x.g++; x.k = k; }
        }
        if (x.u >= 70 && !x.dit) { x.dit = 1; Presse().note(S, `${q.f} ${q.l} has taken ${p.f} ${p.l} under his wing. They’re always together.`); }
      } else if (x.u <= 28) {
        p.moral = borne(V().moral(p) - .3); q.moral = borne(V().moral(q) - .2);
        if (!x.mal) { x.mal = 1; Presse().note(S, `Between ${q.f} ${q.l} and ${p.f} ${p.l}, the pairing isn’t taking. You should split them up.`); }
      }
    }
  }

  /* ---------- Les retrouvailles ---------- */
  const prochain = S => S.ph === 'season' || S.ph === 'playoffs' ? Eng.today(S).find(g => g.h === S.me || g.a === S.me) : null;
  const HUMEURS = {
    blesse: ['He didn’t want to leave.', 'You traded him and he hasn’t forgotten it.'], fache: ['He left angry.', 'He wanted out, and it ended badly.'], neutre: ['He knows the place well.', 'He left with no hard feelings.'],
  };
  function effetRetour(p) { const f = Eng.elanRetour(p, false); return f >= 1.05 ? 'He’ll play to show you.' : f >= 1.02 ? 'He’ll have a little extra.' : f < 1 ? 'The emotion could throw him off.' : ''; }
  // Ce qui se joue en plus des deux points au prochain match
  function face(S) {
    const g = prochain(S); if (!g) return null;
    Eng.suivreClubs(S);
    const adv = g.h === S.me ? g.a : g.h, L = t => { const x = S.teams[t].L; return new Set([...x.F.flat(), ...x.D.flat(), x.G[0]]); }, eux = Eng.roster(S, adv).filter(p => L(adv).has(p.i) && !p.inj), nous = Eng.roster(S, S.me).filter(p => L(S.me).has(p.i) && !p.inj), l = [];
    for (const p of eux) if (Eng.retourne(S, p, S.me)) l.push({ p, genre: 'eux', texte: `${HUMEURS[p.ex.h][1]} ${effetRetour(p)}`.trim() });
    for (const p of nous) if (Eng.retourne(S, p, adv)) l.push({ p, genre: 'nous', texte: `He faces ${S.teams[adv].city}, his former team. ${HUMEURS[p.ex.h][0]} ${effetRetour(p).replace('show you', 'show them')}`.trim() });
    const duels = []; if (S.liens) for (const p of nous) for (const q of eux) { const r = lien(S, p.i, q.i); if (r && (r.h >= RIVAL || r.f >= AMI)) duels.push([Math.max(r.h * 1.5, r.f), p, q, r.h >= RIVAL]); }
    for (const [, p, q, riv] of duels.sort((a, b) => b[0] - a[0]).slice(0, 2)) l.push({ p, q, genre: riv ? 'rival' : 'ami', texte: riv ? histoire(S, p.i, q.i) : `Two close friends, against each other. ${histoire(S, p.i, q.i)}` });
    return { adv, chezToi: g.h === S.me, l };
  }
  // Une vidéo d'accueil, au premier retour chez toi d'un ancien parti sans chicane
  function aSaluer(S) {
    const f = face(S); if (!f?.chezToi || S.ph !== 'season') return null;
    if (S.hommage?.d === S.d && S.hommage.yr === S.yr) return null;
    return f.l.filter(x => x.genre === 'eux' && !x.p.ex.n && x.p.ex.h !== 'fache' && (Eng.ovr(x.p) >= 72 || x.p.car?.filter(c => c.t === S.me).length >= 2)).map(x => x.p).sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0] || null;
  }
  function saluer(S, i, oui) { const p = aSaluer(S); if (!p || p.i !== i) return false; S.hommage = { i: oui ? i : -1, d: S.d, yr: S.yr }; if (oui) S.fans = borne((S.fans ?? 55) + 2); return true; }
  function retours(S) {
    const x = (S.retours || []).filter(z => z.h === S.me || z.a === S.me).at(-1); if (!x || x.vu?.includes(S.me)) return;
    (x.vu ||= []).push(S.me);
    for (const z of x.l) {
      const p = S.P[z.i], nous = (x.h === S.me ? 0 : 1) === z.k, n = z.b + z.a; if (!z.b && n < 2) continue;
      const fait = z.b >= 3 ? 'scores a hat trick' : z.b === 2 ? 'scores twice' : z.b ? 'marque' : `has ${((n,m)=>n+" "+(+n===1?m:m+"s"))(n,'assist')}`;
      if (nous) { p.moral = borne(V().moral(p) + 4); Presse().note(S, `${p.f} ${p.l} ${fait} against ${S.teams[p.ex.t].city}, his former team. He had that game circled.`); }
      else { if (z.gagne) S.fans = borne((S.fans ?? 55) - (n >= 2 ? 2 : 1)); Presse().note(S, `${p.f} ${p.l} ${fait} against you, his former team.${z.gagne ? ' Your fans didn’t take it well.' : ''}`); }
    }
  }

  // Congédier l'entraîneur soulage les uns et déçoit les autres
  function depart_coach(S) {
    const f = favoris(S), b = brouilles(S);
    f.forEach(p => p.moral = borne(V().moral(p) - 6)); b.forEach(p => { p.moral = borne(V().moral(p) + 8); delete p.froid; });
    const l = (x, un, pl) => x.length ? `${x.slice(0, 3).map(p => p.l).join(', ')} ${x.length > 1 ? pl : un}` : '';
    if (f.length || b.length) Presse().note(S, `The coaching change divides the room: ${[l(b, 'is relieved', 'are relieved'), l(f, 'is disappointed', 'are disappointed')].filter(Boolean).join(', ')}.`);
    delete S.rapport;
  }
  return { MAX_DUOS, paires, aspirants, guides, jumeler, separer, prevoir, face, aSaluer, saluer, AMI, HAUT, BAS, autour, prix, refus, attrait, raisons, histoire, rapport, avecCoach, favoris, brouilles, apres, regler, departCoach: depart_coach };
})();
if (typeof module !== 'undefined') module.exports = Relations;
