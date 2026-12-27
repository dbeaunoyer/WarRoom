/* Fabriqué par outils/anglais.js à partir de src/espoirs.js : ne pas modifier ici. */
/* Les espoirs qui choisissent : celui qui hésite à signer avec son club, et les universitaires jamais
   repêchés qui se trouvent une équipe en mars. Aucun accès à la page. */
const Espoirs = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const C = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
  const D = typeof Repechage !== 'undefined' ? Repechage : require('./draft.js');
  const Dp = typeof Depistage !== 'undefined' ? Depistage : require('./depistage.js');
  const F = () => typeof Ferme !== 'undefined' ? Ferme : require('./farm.js');
  const Pa = () => typeof Parcours !== 'undefined' ? Parcours : require('./parcours.js');
  const Cr = () => typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js');
  const Pr = () => typeof News !== 'undefined' ? News : require('./news.js');
  const R = Math.random, pick = l => l[Math.floor(R() * l.length)], ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const nom = p => `${p.f} ${p.l}`, liste = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0];

  /* ---------- Il hésite à signer ---------- */
  // Combien de jeunes d'un club lui bloquent le chemin à sa position
  const devant = (S, t, p) => S.P.filter(q => q !== p && (q.t === t || (q.t === -4 && q.ferme === t)) && q.age <= 26 && Eng.cat(q) === Eng.cat(p) && Math.max(q.pot || 0, Eng.ovr(q)) >= p.pot).length;
  const PLACES = { F: 6, D: 4, G: 2 };
  const MOTIFS = {
    bouche: 'He’s hesitating to sign: he sees too many young players ahead of him at his position.',
    oubli: 'He’s hesitating to sign: he’s been waiting a long time for an offer and feels forgotten.',
    club: 'He’s hesitating to sign: he wonders where your team is headed.',
  };
  const motif = p => MOTIFS[p.hes?.m] || MOTIFS.oubli;
  function raison(S, p, t) {
    if (devant(S, t, p) >= PLACES[Eng.cat(p)]) return 'bouche';
    if (p.age >= 20) return 'oubli';
    return S.r >= 20 && Eng.table(S).findIndex(x => x.t === t) >= S.teams.length - 8 ? 'club' : null;
  }
  // Un bon espoir sans contrat, au moins un an après son repêchage. Au plus un par saison et par club.
  function hesiter(S) {
    if (S.hesAn === S.yr || S.r < S.sched.length * .6 || S.r >= S.sched.length * .75) return;
    S.hesAn = S.yr;
    const l = D.espoirs(S, S.me).filter(p => !(p.k?.an > 0) && !p.refus && p.age >= 19 && p.pot >= 70).map(p => [p, raison(S, p, S.me)]).filter(x => x[1]);
    for (const [p, m] of l) if (R() < .5) {
      p.hes = { yr: S.yr, m, n: 0 };
      Cr().avis(S, `hes:${S.yr}:${p.i}`, `${nom(p)} is hesitating to sign`, [`I talked to his agent. ${motif(p)}`, 'Talk to him, or trade his rights while they’re worth something. It’s all in his file.'], p.i);
      break;
    }
    // La même chose arrive aux autres clubs : ses droits deviennent une aubaine
    if (S.me !== Eng.humains(S)[0]) return;
    const x = pick(S.P.filter(p => p.t === -3 && p.droits !== undefined && !Eng.humain(S, p.droits) && !(p.k?.an > 0) && !p.refus && p.age >= 19 && p.pot >= 74));
    if (x && R() < .6) { x.refus = 1; Pr().publier(S, { genre: 'Pipeline', titre: `${x.l} doesn’t want to sign in ${S.teams[x.droits].city}`, corps: [`${nom(x)}, ${x.p}, age ${x.age}, has let it be known he won’t sign with the team that drafted him.`, `${S.teams[x.droits].city} is now listening to offers for his rights.`] }); }
  }
  // Ce qu'on peut lui dire. Chaque raison a une bonne réponse ; l'argent aide un peu partout.
  const TONS = { plan: ['Show him his path', 'A year on the farm, then his chance with you.', 'bouche'], excuses: ['Own up to your silence', 'You should’ve called him sooner.', 'oubli'], projet: ['Talk to him about the project', 'Where you want to take the team, and his role.', 'club'], argent: ['Offer him the maximum', 'The highest entry-level salary allowed.', null] };
  const chances = (S, p, ton) => Math.max(.15, Math.min(.95, (ton === 'argent' ? .6 : TONS[ton][2] === p.hes.m ? .85 : .3) + (Eng.reput(S) - 50) * .003));
  function convaincre(S, i, ton) {
    const p = S.P[i], non = raison => ({ ok: false, raison });
    if (p?.t !== -3 || p.droits !== S.me || !p.hes) return non('He’s no longer hesitating.');
    ton ||= Object.keys(TONS).find(k => TONS[k][2] === p.hes.m) || 'argent';
    if (!TONS[ton]) return non('Choose what to tell him.');
    if (R() < chances(S, p, ton)) {
      delete p.hes; if (ton === 'argent') p.max = 1;
      return { ok: true, texte: ton === 'argent' ? 'He’s ready to sign, at the maximum entry-level salary.' : 'He’s reassured. He’s ready to sign whenever you want.' };
    }
    if (++p.hes.n < 2) return { ok: false, encore: true, raison: 'He’s not convinced. He’s giving you one last chance.' };
    delete p.hes; p.refus = 1;
    return { ok: false, raison: `He won’t sign with you. You can still trade his rights, or you lose them in June ${D.finDroits(S, p)}.` };
  }

  /* ---------- Les universitaires jamais repêchés ---------- */
  const ouvert = S => !!S.uni && S.uni.yr === S.yr && !S.uni.fini;
  const universitaires = S => ouvert(S) ? S.uni.l.map(i => S.P[i]) : [];
  function arriver(S) {
    const lieux = Dp.LIEUX.map((l, n) => [l, n]).filter(([l]) => l.continent === 'North America'), l = [];
    for (let n = ri(3, 5); n > 0; n--) {
      const p = D.espoir(S, 7.2 + R() * 1.7), [lieu, k] = pick(lieux);
      p.lieu = k; p.region = lieu.region; Eng.nommer(p, Eng.pris(S.P), lieu.noms);
      p.age = ri(21, 24); p.pot = Math.min(82, Math.max(Eng.ovr(p), Eng.ovr(p) + ri(3, 14) - (p.age - 21) * 2)); p.rq = 0; p.vu = 8; p.uni = S.yr;
      l.push(p.i);
    }
    S.uni = { yr: S.yr, l, off: {}, fin: S.d + 6 };
  }
  // Ce qu'il regarde : sa place, les résultats et la réputation du DG
  function attrait(S, p, t) {
    const libre = Math.max(-2, PLACES[Eng.cat(p)] - devant(S, t, p)), rang = Eng.table(S).findIndex(x => x.t === t);
    return libre * 5 + (S.teams.length / 2 - rang) * .6 + (Eng.humain(S, t) ? Eng.chez(S, t, () => Eng.reput(S) - 50) * .25 : 0);
  }
  const INTERET = .2, HASARD = 24; // part des clubs qui lui font une offre, et ce qui ne se calcule pas dans son choix
  const place = (S, t) => F().liste(S, t).length < F().MAX && C.contrats(S, t) < C.MAX_CONTRATS;
  function chance(S, p, t = S.me) {
    const moi = attrait(S, p, t); let x = 1;
    for (const q of S.teams) if (q.id !== t) { const d = (attrait(S, p, q.id) - moi) / HASARD, bat = d >= 1 ? 1 : d <= -1 ? 0 : d >= 0 ? 1 - (1 - d) ** 2 / 2 : (1 + d) ** 2 / 2; x *= 1 - INTERET * bat; }
    return x >= .4 ? ['Good odds', 'V'] : x >= .18 ? ['Average odds', 'P'] : ['Low odds', 'D'];
  }
  function offrir(S, i) {
    const non = raison => ({ ok: false, raison }), p = S.P[i];
    if (!ouvert(S) || !S.uni.l.includes(i) || p.t !== -3) return non('He’s already chosen his team.');
    const l = S.uni.off[S.me] ||= [];
    if (l.includes(i)) { l.splice(l.indexOf(i), 1); return { ok: true, retire: true }; }
    if (F().liste(S, S.me).length + l.length >= F().MAX) return non('The farm team is full.');
    if (C.contrats(S, S.me) + l.length >= C.MAX_CONTRATS) return non(`Limit of ${C.MAX_CONTRATS} contracts reached.`);
    l.push(i); return { ok: true };
  }
  function choisir(S) {
    const res = [];
    for (const i of S.uni.l) {
      const p = S.P[i]; if (p.t !== -3) continue;
      const clubs = S.teams.map(t => t.id).filter(t => place(S, t) && (Eng.humain(S, t) ? S.uni.off[t]?.includes(i) : R() < INTERET)).map(t => [t, attrait(S, p, t) + R() * HASARD]).sort((a, b) => b[1] - a[1]);
      if (!clubs.length) { p.t = -2; res.push([p, null]); continue; }
      const t = clubs[0][0]; p.k = D.entree(S, p); F().versEcole(S, p, t); res.push([p, t]);
    }
    S.uni.fini = 1; const pris = res.filter(x => x[1] !== null);
    for (const h of Eng.humains(S)) Eng.chez(S, h, () => {
      const off = S.uni.off[h] || []; if (!off.length) return;
      const oui = pris.filter(([p, t]) => t === h && off.includes(p.i)), rate = res.filter(([p, t]) => t !== h && off.includes(p.i));
      Cr().avis(S, `unif:${S.yr}`, oui.length ? `${oui[0][0].l} has chosen your team` : 'He chose another team', [...oui.map(([p]) => `${nom(p)} is on his way. He starts on the farm team. Signed after the deadline, he can’t play in the playoffs with you this year.`), ...rate.map(([p, t]) => t === null ? `${nom(p)} hasn’t signed anything.` : `${nom(p)} chose ${S.teams[t].city}.`)], (oui[0] || rate[0])[0].i);
    });
    if (pris.length) Pr().publier(S, { genre: 'Pipeline', titre: 'The college players have chosen', corps: pris.map(([p, t]) => `${nom(p)}, ${p.p}, age ${p.age}, signs with ${S.teams[t].city}.`) });
  }
  // Chaque jour de la saison
  function jour(S) {
    if (S.ph !== 'season') return;
    hesiter(S);
    const premier = S.me === Eng.humains(S)[0];
    if (premier && S.uni?.yr !== S.yr && S.r >= S.sched.length * .92) arriver(S);
    if (!ouvert(S)) return;
    if (premier && S.d >= S.uni.fin) return choisir(S);
    const l = universitaires(S);
    Cr().avis(S, `uni:${S.yr}`, 'College players are looking for a team', [`${liste(l.map(nom))}: never drafted, their season is over and they can sign wherever they want.`, 'The salary is the same everywhere. They look at their spot on your team, your results and your reputation.', 'Make your offer in Team, Pipeline, Prospects and picks. They decide in a few days.']);
  }
  // Si la saison régulière finit avant leur choix, ils tranchent tout de suite
  const fermer = S => { if (S.ph !== 'season' && ouvert(S) && S.me === Eng.humains(S)[0]) choisir(S); };
  return { MOTIFS, TONS, motif, hesiter, chances, convaincre, ouvert, universitaires, arriver, attrait, chance, offrir, choisir, jour, fermer };
})();
if (typeof module !== 'undefined') module.exports = Espoirs;
