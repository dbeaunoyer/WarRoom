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
  const nom = p => `${p.f} ${p.l}`, liste = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l.at(-1)}` : l[0];

  /* ---------- Il hésite à signer ---------- */
  // Combien de jeunes d'un club lui bloquent le chemin à sa position
  const devant = (S, t, p) => S.P.filter(q => q !== p && (q.t === t || (q.t === -4 && q.ferme === t)) && q.age <= 26 && Eng.cat(q) === Eng.cat(p) && Math.max(q.pot || 0, Eng.ovr(q)) >= p.pot).length;
  const PLACES = { F: 6, D: 4, G: 2 };
  const MOTIFS = {
    bouche: 'Il hésite à signer : il voit trop de jeunes devant lui à sa position.',
    oubli: 'Il hésite à signer : il attend une offre depuis longtemps et se sent oublié.',
    club: 'Il hésite à signer : il se demande où s’en va ton équipe.',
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
      Cr().avis(S, `hes:${S.yr}:${p.i}`, `${nom(p)} hésite à signer`, [`J’ai parlé à son agent. ${motif(p)}`, 'Parle-lui, ou échange ses droits pendant qu’ils valent quelque chose. Tout est dans son dossier.'], p.i);
      break;
    }
    // La même chose arrive aux autres clubs : ses droits deviennent une aubaine
    if (S.me !== Eng.humains(S)[0]) return;
    const x = pick(S.P.filter(p => p.t === -3 && p.droits !== undefined && !Eng.humain(S, p.droits) && !(p.k?.an > 0) && !p.refus && p.age >= 19 && p.pot >= 74));
    if (x && R() < .6) { x.refus = 1; Pr().publier(S, { genre: 'Relève', titre: `${x.l} ne veut pas signer à ${S.teams[x.droits].city}`, corps: [`${nom(x)}, ${x.p} de ${x.age} ans, a fait savoir qu’il ne signera pas avec le club qui l’a repêché.`, `${S.teams[x.droits].city} écoute maintenant les offres pour ses droits.`] }); }
  }
  // Ce qu'on peut lui dire. Chaque raison a une bonne réponse ; l'argent aide un peu partout.
  const TONS = { plan: ['Lui montrer son chemin', 'Un an au club-école, puis sa chance avec toi.', 'bouche'], excuses: ['Reconnaître ton silence', 'Tu aurais dû l’appeler avant.', 'oubli'], projet: ['Lui parler du projet', 'Où tu veux amener l’équipe, et son rôle.', 'club'], argent: ['Lui offrir le maximum', 'Le salaire d’entrée le plus haut permis.', null] };
  const chances = (S, p, ton) => Math.max(.15, Math.min(.95, (ton === 'argent' ? .6 : TONS[ton][2] === p.hes.m ? .85 : .3) + (Eng.reput(S) - 50) * .003));
  function convaincre(S, i, ton) {
    const p = S.P[i], non = raison => ({ ok: false, raison });
    if (p?.t !== -3 || p.droits !== S.me || !p.hes) return non('Il n’hésite plus.');
    ton ||= Object.keys(TONS).find(k => TONS[k][2] === p.hes.m) || 'argent';
    if (!TONS[ton]) return non('Choisis quoi lui dire.');
    if (R() < chances(S, p, ton)) {
      delete p.hes; if (ton === 'argent') p.max = 1;
      return { ok: true, texte: ton === 'argent' ? 'Il est prêt à signer, au salaire d’entrée maximum.' : 'Il est rassuré. Il est prêt à signer quand tu voudras.' };
    }
    if (++p.hes.n < 2) return { ok: false, encore: true, raison: 'Il n’est pas convaincu. Il te laisse une dernière chance.' };
    delete p.hes; p.refus = 1;
    return { ok: false, raison: `Il ne signera pas avec toi. Tu peux encore échanger ses droits, sinon tu les perds en juin ${D.finDroits(S, p)}.` };
  }

  /* ---------- Les universitaires jamais repêchés ---------- */
  const ouvert = S => !!S.uni && S.uni.yr === S.yr && !S.uni.fini;
  const universitaires = S => ouvert(S) ? S.uni.l.map(i => S.P[i]) : [];
  function arriver(S) {
    const lieux = Dp.LIEUX.map((l, n) => [l, n]).filter(([l]) => l.continent === 'Amérique du Nord'), l = [];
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
    return x >= .4 ? ['Bonnes chances', 'V'] : x >= .18 ? ['Chances moyennes', 'P'] : ['Peu de chances', 'D'];
  }
  function offrir(S, i) {
    const non = raison => ({ ok: false, raison }), p = S.P[i];
    if (!ouvert(S) || !S.uni.l.includes(i) || p.t !== -3) return non('Il a déjà choisi son club.');
    const l = S.uni.off[S.me] ||= [];
    if (l.includes(i)) { l.splice(l.indexOf(i), 1); return { ok: true, retire: true }; }
    if (F().liste(S, S.me).length + l.length >= F().MAX) return non('Le club-école est plein.');
    if (C.contrats(S, S.me) + l.length >= C.MAX_CONTRATS) return non(`Limite de ${C.MAX_CONTRATS} contrats atteinte.`);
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
      Cr().avis(S, `unif:${S.yr}`, oui.length ? `${oui[0][0].l} a choisi ton club` : 'Il a choisi un autre club', [...oui.map(([p]) => `${nom(p)} s’en vient. Il commence au club-école. Signé après la date limite, il ne peut pas jouer en séries avec toi cette année.`), ...rate.map(([p, t]) => t === null ? `${nom(p)} n’a rien signé.` : `${nom(p)} a choisi ${S.teams[t].city}.`)], (oui[0] || rate[0])[0].i);
    });
    if (pris.length) Pr().publier(S, { genre: 'Relève', titre: 'Les universitaires ont choisi', corps: pris.map(([p, t]) => `${nom(p)}, ${p.p} de ${p.age} ans, signe avec ${S.teams[t].city}.`) });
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
    Cr().avis(S, `uni:${S.yr}`, 'Des universitaires cherchent un club', [`${liste(l.map(nom))} : jamais repêchés, leur saison est finie et ils peuvent signer où ils veulent.`, 'Le salaire est le même partout. Ils regardent leur place dans ton équipe, tes résultats et ta réputation.', 'Fais ton offre dans Équipe, Relève, Espoirs et choix. Ils décident dans quelques jours.']);
  }
  // Si la saison régulière finit avant leur choix, ils tranchent tout de suite
  const fermer = S => { if (S.ph !== 'season' && ouvert(S) && S.me === Eng.humains(S)[0]) choisir(S); };
  return { MOTIFS, TONS, motif, hesiter, chances, convaincre, ouvert, universitaires, arriver, attrait, chance, offrir, choisir, jour, fermer };
})();
if (typeof module !== 'undefined') module.exports = Espoirs;
