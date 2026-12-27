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
    return x.pire >= REFUS ? `Il refuse de jouer avec ${x.rivaux[0].l}. Il y a trop de mauvais sang entre eux.` : null;
  }
  // Ce que ça vaut quand il compare deux clubs
  const attrait = (S, p, t) => { const x = autour(S, p, t); return (x.amis.length ? 1.07 : 1) * (x.pire >= REFUS ? .6 : x.rivaux.length ? .88 : 1); };
  // Les mêmes faits, en phrases, pour le dossier de l'agent et la fiche : [pour lui ?, texte, effet]
  function raisons(S, p, t = S.me) {
    const x = autour(S, p, t), sien = p.t === t, out = [], noms = l => l.slice(0, 2).map(q => q.l).join(' et ');
    if (x.amis.length) out.push([false, `${sien ? 'Il veut rester avec' : 'Il aimerait jouer avec'} ${noms(x.amis)}. Il demande un peu moins.`, x.amis.length > 1 ? .06 : .04]);
    else if (sien && x.partants.length) out.push([true, `${x.partants[0].l}, son grand ami, n’a pas de contrat pour l’an prochain. Prolonge-le d’abord et le prix baissera.`, .01]);
    if (x.rivaux.length) out.push([true, `Il ne s’entend pas avec ${noms(x.rivaux)}. ${refus(S, p, t) ? 'Il ne signera pas.' : 'Il demande plus.'}`, .1]);
    if (sien && t === S.me) { const v = rapport(S, p); if (v !== null && v <= BAS) out.push([true, `Il est brouillé avec ${K().coach(S).nom}. Il demande plus pour rester.`, .06]); else if (v !== null && v >= HAUT) out.push([false, `Il s’entend bien avec ${K().coach(S).nom}.`, .02]); }
    const m = Eng.mefiance(p, t);
    if (m > 0) out.push([true, 'Il n’a pas oublié une parole brisée ici. Il demande plus.', m * .03]); else if (m < 0) out.push([false, 'Ta parole vaut quelque chose pour lui. Il demande un peu moins.', -m * .03]);
    return out;
  }

  /* ---------- L'histoire du lien ---------- */
  const DEBUT = Date.UTC(2025, 9, 2), saison = y => `${2025 + y}-${String(26 + y).slice(-2)}`;
  const date = (y, d) => { const t = new Date(DEBUT); t.setUTCFullYear(2025 + y); t.setUTCDate(2 + d); return `${t.getUTCDate() === 1 ? '1er' : t.getUTCDate()} ${['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'][t.getUTCMonth()]}`; };
  const quand = (S, o) => o[0] === S.yr ? `le ${date(o[0], o[1])}` : `la saison ${saison(o[0])}`;
  const du = (S, o) => o[0] === S.yr ? `du ${date(o[0], o[1])}` : `de ${saison(o[0])}`;
  function histoire(S, a, b) {
    const r = lien(S, a, b); if (!r) return '';
    if (r.h < RIVAL && r.me) return `${S.P[r.me[2]].l} a été le mentor de ${S.P[r.me[2] === a ? b : a].l} à partir ${du(S, r.me)}.`;
    if (r.h >= RIVAL) {
      const n = r.n || 0, c = r.c; if (!c) return 'Ils ne peuvent plus se sentir.';
      const tete = c[2] === 'bagarre' ? `Rivaux depuis leur bagarre ${du(S, c)}` : c[2] === 'chambre' ? `Brouillés depuis un accrochage à l’entraînement, ${quand(S, c)}` : `Rivaux depuis un mauvais coup ${/^[aeiouyhéèêàâîôû]/i.test(S.P[c[3]].l) ? 'd’' : 'de '}${S.P[c[3]].l}, ${quand(S, c)}`;
      return `${tete}${n > 1 ? `. ${n} accrochages en tout` : ''}.`;
    }
    const m = r.m || 0, but = r.b || 0, faits = m ? `${but ? `${but} but${but > 1 ? 's' : ''} ensemble` : 'aucun but ensemble'} en ${m} match${m > 1 ? 's' : ''} sur la même ligne` : '';
    return r.o ? `Duo depuis ${quand(S, r.o)}${faits ? ` : ${faits}` : ''}.` : faits ? `${faits[0].toUpperCase()}${faits.slice(1)}.` : 'Ils ont pris l’habitude de jouer ensemble.';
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
  const NIVEAUX = v => v >= HAUT ? 'Son favori' : v >= 58 ? 'Bonne' : v > 40 ? 'Correcte' : v > BAS ? 'Tendue' : 'Brouillée';
  const MOTS = {
    atomes: ['Le courant passe bien entre les deux.', 'Leurs caractères ne vont pas ensemble.'], jeune: ['Ce coach donne leur chance aux jeunes.', 'Ce coach n’a pas de patience avec les jeunes.'],
    vieux: ['Ce coach s’appuie sur ses vétérans.', 'Ce coach préfère miser sur les jeunes.'], effort: ['Il ne triche jamais sur l’effort.', 'Le coach lui reproche de prendre des soirées de congé.'],
    forme: ['Ses derniers matchs lui ont gagné la confiance du banc.', 'Ses derniers matchs lui ont coûté la confiance du banc.'], voix: ['Il répond bien à ses discours.', 'Il ne répond plus à ses discours.'],
    role: ['Le coach lui donne plus de glace que prévu, et il le lui rend.', 'Il se juge meilleur que la place qu’on lui donne.'], demande: ['', 'Il veut partir, et ça se sent au banc.'],
  };
  const MOTS_F = { ...MOTS, jeune: ['Cette coach donne leur chance aux jeunes.', 'Cette coach n’a pas de patience avec les jeunes.'], vieux: ['Cette coach s’appuie sur ses vétérans.', 'Cette coach préfère miser sur les jeunes.'], effort: ['Il ne triche jamais sur l’effort.', 'La coach lui reproche de prendre des soirées de congé.'], role: ['La coach lui donne plus de glace que prévu, et il le lui rend.', 'Il se juge meilleur que la place qu’on lui donne.'] };
  // La relation d'un joueur avec le coach, avec sa cause principale
  function avecCoach(S, p) {
    const v = rapport(S, p); if (v === null) return null;
    const e = etat(S), sens = v >= 50 ? 1 : -1, c = e.m[p.i] || morceaux(S, p).sort((a, b) => b[1] * sens - a[1] * sens)[0][0];
    return { v: Math.round(v), nom: NIVEAUX(v), ton: v >= HAUT ? 1 : v <= BAS ? -1 : 0, mot: v > 40 && v < 58 ? 'Rien de spécial entre les deux.' : c === 'banc' ? 'Il ne joue pas, et il lui en veut.' : (K().femme(K().coach(S)) ? MOTS_F : MOTS)[c][v >= 50 ? 0 : 1] };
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
    S.evt = { type: 'coach', a: p.i, d: S.d, titre: `${p.f} ${p.l} et ${k.nom} ne se parlent plus`, texte: `${x.mot} L’entraînement s’est terminé par des cris. Les deux attendent que tu choisisses.`, choix: [`Appuyer ${kl}`, `Appuyer ${p.l}`, 'Les asseoir dans ton bureau'] };
  }
  function regler(S, n) {
    const x = S.evt, p = S.P[x.a], e = etat(S), k = K().coach(S), c = V().caractere(p), bouge = (v, m) => { e.v[p.i] = v; p.moral = borne(V().moral(p) + m); if (v > BAS) delete p.froid; };
    S.evt = null;
    if (n === 0) { bouge(32, c === 'sensible' ? -14 : -9); return `${p.l} a compris le message, mais il ne l’a pas aimé. ${k.nom} se sent appuyé.`; }
    if (n === 1) { bouge(46, 9); Ch().facher(S, 14); return `${p.l} te remercie. ${k.nom} l’a pris comme un affront : son message portera moins pendant deux semaines.`; }
    if (R() < borne(.45 + (K().notes(k).mot - 12) * .04 + (c === 'veteran' || c === 'egal' ? .12 : c === 'competiteur' ? -.08 : 0), .25, .8)) { bouge(56, 6); return 'Ils ont parlé longtemps. Ça s’est terminé par une poignée de main.'; }
    bouge(14, -6); return 'Ils n’ont pas dit trois mots. C’est encore pire qu’avant.';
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
    if (genre(q) === genre(p)) plus(12, 'Même position'); else plus(-10, 'Pas la même position');
    const lead = V().leadership(q); plus((lead - 62) * .45, lead >= 74 ? 'Un vrai meneur' : lead < 52 ? 'Pas un meneur' : '');
    if (q.pays === p.pays) plus(8, 'Même pays');
    if (cq === 'competiteur' && cp === 'sensible') plus(-14, 'Trop dur pour un jeune sensible'); else if (cq === 'competiteur' && cp === 'competiteur') plus(8, 'Deux compétiteurs'); else if ((cq === 'veteran' || cq === 'egal') && cp === 'sensible') plus(8, 'Calme, avec un jeune sensible');
    if (cq === 'sensible') plus(-5, '');
    if (r?.h >= RIVAL) plus(-30, 'Ils ne s’entendent pas'); else if (r?.f >= 40) plus(10, 'Déjà amis');
    return { n, avis: n >= 64 ? 'Bon pari' : n >= 48 ? 'À essayer' : 'Risqué', ton: n >= 64 ? 1 : n >= 48 ? 0 : -1, pourquoi: l.sort((a, b) => b[0] - a[0]).slice(0, 2).map(x => x[1]) };
  }
  const cible = (S, x) => borne(prevoir(S, S.P[x.m], S.P[x.j]).n + ((atomes(x.m * 7 + x.j, 3)) * 1.25), 5, 95);
  function mentorat(S) {
    if (S.mentorat) return S.mentorat;
    const pris = new Set(), l = [];
    for (const p of Eng.roster(S, S.me).filter(apprend).sort((a, b) => b.pot - a.pot)) { const q = Eng.mentor(S, p); if (q && !pris.has(q.i) && l.length < 2) { pris.add(q.i); l.push({ m: q.i, j: p.i, yr: S.yr, d: S.d, u: 55, g: 0 }); } }
    return S.mentorat = { l };
  }
  const entente = u => u >= 70 ? 'Ça clique' : u >= 55 ? 'Bonne entente' : u >= 42 ? 'Ils s’apprivoisent' : u > 28 ? 'Ça accroche' : 'Ça ne marche pas';
  const paires = S => mentorat(S).l.filter(x => S.P[x.m].t === S.me).map(x => ({ ...x, mentor: S.P[x.m], jeune: S.P[x.j], nom: entente(x.u), ton: x.u >= 55 ? 1 : x.u <= 41 ? -1 : 0, absent: S.P[x.j].t !== S.me }));
  const aspirants = S => { const l = mentorat(S).l; return Eng.roster(S, S.me).filter(p => apprend(p) && !l.some(x => x.j === p.i)).sort((a, b) => b.pot - a.pot); };
  const guides = (S, j) => { const l = mentorat(S).l, p = S.P[j]; return Eng.roster(S, S.me).filter(q => peutGuider(q, p) && !l.some(x => x.m === q.i)).map(q => ({ p: q, lecons: lecons(q, p).map(x => x[0]), ...prevoir(S, q, p) })).sort((a, b) => b.n - a.n); };
  function jumeler(S, m, j) {
    const M = mentorat(S), q = S.P[m], p = S.P[j];
    if (M.l.length >= MAX_DUOS) return { ok: false, raison: `Trois jumelages à la fois, pas plus. Sépares-en un d’abord.` };
    if (!p || !q || p.t !== S.me || q.t !== S.me || !apprend(p) || !peutGuider(q, p) || M.l.some(x => x.m === m || x.j === j)) return { ok: false, raison: 'Ce jumelage n’est pas possible.' };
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
      if (!org(q)) { if (x.u >= 55) { p.moral = borne(V().moral(p) - 6); fin(`${p.f} ${p.l} perd son mentor. Le départ de ${q.l} le touche.`); } else fin(''); continue; }
      if (!apprend(p)) { fin(x.u >= 55 ? `${p.f} ${p.l} n’a plus besoin de mentor. Il remercie ${q.f} ${q.l}.` : ''); continue; }
      if (p.t !== S.me || q.t !== S.me || p.inj || q.inj) continue;
      x.u = +borne(x.u + (cible(S, x) - x.u) * .07 + N(2), 3, 97).toFixed(1);
      if (x.u >= 55) {
        q.moral = borne(V().moral(q) + .1);
        const r = (S.liens ||= {})[cle(x.m, x.j)] ||= { f: 0, h: 0, yr: S.yr }; if (r.f < 80) r.f += 1.6; r.me ||= [x.yr, x.d, x.m]; r.yr = S.yr;
        if (R() < .03 + (x.u - 55) * .0012) {
          const l = p.a.map((v, k) => k).filter(k => p.a[k] < 20 && q.a[k] > p.a[k]);
          if (l.length) { const k = l[Math.floor(R() * l.length)]; p.a[k]++; x.g++; x.k = k; }
        }
        if (x.u >= 70 && !x.dit) { x.dit = 1; Presse().note(S, `${q.f} ${q.l} a pris ${p.f} ${p.l} sous son aile. On les voit toujours ensemble.`); }
      } else if (x.u <= 28) {
        p.moral = borne(V().moral(p) - .3); q.moral = borne(V().moral(q) - .2);
        if (!x.mal) { x.mal = 1; Presse().note(S, `Entre ${q.f} ${q.l} et ${p.f} ${p.l}, le jumelage ne prend pas. Tu devrais les séparer.`); }
      }
    }
  }

  /* ---------- Les retrouvailles ---------- */
  const prochain = S => S.ph === 'season' || S.ph === 'playoffs' ? Eng.today(S).find(g => g.h === S.me || g.a === S.me) : null;
  const HUMEURS = {
    blesse: ['Il ne voulait pas partir.', 'Tu l’as échangé et il ne l’a pas oublié.'], fache: ['Il est parti fâché.', 'Il voulait partir, et ça s’était mal fini.'], neutre: ['Il connaît bien la place.', 'Il est parti sans rancune.'],
  };
  function effetRetour(p) { const f = Eng.elanRetour(p, false); return f >= 1.05 ? 'Il va jouer pour te le montrer.' : f >= 1.02 ? 'Il aura un petit extra.' : f < 1 ? 'L’émotion pourrait le déranger.' : ''; }
  // Ce qui se joue en plus des deux points au prochain match
  function face(S) {
    const g = prochain(S); if (!g) return null;
    Eng.suivreClubs(S);
    const adv = g.h === S.me ? g.a : g.h, L = t => { const x = S.teams[t].L; return new Set([...x.F.flat(), ...x.D.flat(), x.G[0]]); }, eux = Eng.roster(S, adv).filter(p => L(adv).has(p.i) && !p.inj), nous = Eng.roster(S, S.me).filter(p => L(S.me).has(p.i) && !p.inj), l = [];
    for (const p of eux) if (Eng.retourne(S, p, S.me)) l.push({ p, genre: 'eux', texte: `${HUMEURS[p.ex.h][1]} ${effetRetour(p)}`.trim() });
    for (const p of nous) if (Eng.retourne(S, p, adv)) l.push({ p, genre: 'nous', texte: `Il affronte ${S.teams[adv].city}, son ancien club. ${HUMEURS[p.ex.h][0]} ${effetRetour(p).replace('te le montrer', 'le leur montrer')}`.trim() });
    const duels = []; if (S.liens) for (const p of nous) for (const q of eux) { const r = lien(S, p.i, q.i); if (r && (r.h >= RIVAL || r.f >= AMI)) duels.push([Math.max(r.h * 1.5, r.f), p, q, r.h >= RIVAL]); }
    for (const [, p, q, riv] of duels.sort((a, b) => b[0] - a[0]).slice(0, 2)) l.push({ p, q, genre: riv ? 'rival' : 'ami', texte: riv ? histoire(S, p.i, q.i) : `Deux grands amis, l’un contre l’autre. ${histoire(S, p.i, q.i)}` });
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
      const fait = z.b >= 3 ? 'réussit un tour du chapeau' : z.b === 2 ? 'marque deux fois' : z.b ? 'marque' : `récolte ${n} passes`;
      if (nous) { p.moral = borne(V().moral(p) + 4); Presse().note(S, `${p.f} ${p.l} ${fait} contre ${S.teams[p.ex.t].city}, son ancien club. Il avait ce match-là encerclé.`); }
      else { if (z.gagne) S.fans = borne((S.fans ?? 55) - (n >= 2 ? 2 : 1)); Presse().note(S, `${p.f} ${p.l} ${fait} contre toi, son ancien club.${z.gagne ? ' Tes partisans ne l’ont pas digéré.' : ''}`); }
    }
  }

  // Congédier l'entraîneur soulage les uns et déçoit les autres
  function depart_coach(S) {
    const f = favoris(S), b = brouilles(S);
    f.forEach(p => p.moral = borne(V().moral(p) - 6)); b.forEach(p => { p.moral = borne(V().moral(p) + 8); delete p.froid; });
    const l = (x, un, pl) => x.length ? `${x.slice(0, 3).map(p => p.l).join(', ')} ${x.length > 1 ? pl : un}` : '';
    if (f.length || b.length) Presse().note(S, `Le changement d’entraîneur divise la chambre : ${[l(b, 'est soulagé', 'sont soulagés'), l(f, 'est déçu', 'sont déçus')].filter(Boolean).join(', ')}.`);
    delete S.rapport;
  }
  return { MAX_DUOS, paires, aspirants, guides, jumeler, separer, prevoir, face, aSaluer, saluer, AMI, HAUT, BAS, autour, prix, refus, attrait, raisons, histoire, rapport, avecCoach, favoris, brouilles, apres, regler, departCoach: depart_coach };
})();
if (typeof module !== 'undefined') module.exports = Relations;
