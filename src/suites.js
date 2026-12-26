/* La suite des décisions : quelques semaines après un choix, un court message dit ce que ça a donné.
   Soins, échanges, déclarations aux médias et promesses. Aucun accès à la page. */
const Suites = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const Cr = () => typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js');
  const nom = p => `${p.f} ${p.l}`, borne = v => Math.max(0, Math.min(100, v)), s = n => n > 1 ? 's' : '';
  const MOIS = 30, MATCHS = 10;
  const liste = S => (S.suivi ||= []);
  // Une nouvelle blessure de match remplace l'ancienne : l'histoire du premier choix s'arrête là
  const trace = p => p.hb?.[0] ? `${p.hb.length}:${p.hb[0].yr}:${p.hb[0].d}:${p.hb[0].iw}` : '';
  const envoyer = (S, cle, suj, corps, i, plus) => Cr().avis(S, `suite:${cle}:${S.yr}:${S.d}:${i ?? ''}`, suj, corps, i, { role: 'Suivi', ...plus });

  /* ---------- Les soins ---------- */
  const LE = { repos: 'le repos', operation: 'l’opération', readaptation: 'la réadaptation', specialiste: 'le spécialiste', jouer: 'le laisser jouer blessé', precipiter: 'précipiter son retour' };
  function soin(S, p, cle) {
    const l = liste(S); S.suivi = l.filter(x => !(x.k === 'soin' && x.i === p.i));
    S.suivi.push({ k: 'soin', i: p.i, cle, d: S.d, yr: S.yr, fin: S.d + (p.inj || 0), h: trace(p) });
  }
  const TENU = { repos: 'Le repos a suffi, sans complication.', operation: 'L’opération a tenu. C’est réglé.', readaptation: 'Le pari a marché : il a évité l’opération et la rechute.', specialiste: 'Le deuxième avis a servi : le plan de traitement était le bon.' };
  const RATE = { repos: 'Le repos n’a pas suffi. Ça arrive environ une fois sur sept.', operation: 'C’est très rare après une opération. On n’a rien à se reprocher.', readaptation: 'C’était le risque de la réadaptation : une rechute sur trois.', specialiste: 'Le plan était bon, mais le corps en a décidé autrement.' };
  function suivreSoin(S, x) {
    const p = S.P[x.i], doc = { dos: 'medical', de: Cr().medecin(S) };
    if (x.yr !== S.yr || p.t !== S.me || trace(p) !== x.h) return false;
    const choix = `Ton choix : ${LE[x.cle]}.`;
    if (x.cle === 'jouer' || x.cle === 'precipiter') {
      if (p.inj) { envoyer(S, 'soin', `${p.l} s’est aggravé en jouant`, [choix, `${nom(p)} est maintenant absent environ ${Eng.duree(p.inj)}. Du repos l’aurait évité.`], p.i, doc); return false; }
      if (p.joue) return true;
      envoyer(S, 'soin', `${p.l} a tenu le coup`, [choix, `${nom(p)} a joué malgré sa blessure, et elle est guérie. Le risque a payé.`], p.i, doc); return false;
    }
    if (p.inj && p.rechute) { envoyer(S, 'soin', `Rechute pour ${p.l}`, [choix, `${RATE[x.cle]} Il est encore absent environ ${Eng.duree(p.inj)}.`], p.i, doc); return false; }
    if (p.inj) return true;
    const e = S.d - x.fin, quand = e <= -5 ? `${-e} jours plus tôt que prévu` : e >= 7 ? `${e} jours plus tard que prévu` : 'à temps';
    envoyer(S, 'soin', `${p.l} est revenu ${e <= -5 ? 'plus tôt que prévu' : e >= 7 ? 'plus tard que prévu' : 'à temps'}`, [choix, `${nom(p)} est de retour ${quand}. ${TENU[x.cle]}`], p.i, doc);
    return false;
  }

  /* ---------- Les échanges ---------- */
  const photo = p => ({ i: p.i, s: [p.s[0], p.p === 'G' ? p.s[1] : p.s[1] + p.s[2]] });
  function echange(S, de, donne, recu) {
    if (S.ph !== 'season' || (donne == null && recu == null)) return;
    liste(S).push({ k: 'ech', d: S.d, yr: S.yr, de, donne: donne == null ? null : photo(S.P[donne]), recu: recu == null ? null : photo(S.P[recu]) });
  }
  function suivreEchange(S, x) {
    if (x.yr !== S.yr || S.ph !== 'season') return false;
    if (S.d - x.d < MOIS) return true;
    const vu = f => {
      if (!f) return null;
      const p = S.P[f.i], mj = p.s[0] - f.s[0], n = (p.p === 'G' ? p.s[1] : p.s[1] + p.s[2]) - f.s[1];
      const quoi = p.p === 'G' ? `${n} victoire${s(n)}` : `${n} point${s(n)}`;
      return { p, mj, r: mj ? n / mj : 0, texte: mj < 3 ? `${nom(p)} : ${mj ? `seulement ${mj} match${s(mj)}` : 'aucun match'} depuis l’échange.` : `${nom(p)} : ${quoi} en ${mj} matchs.` };
    };
    const r = vu(x.recu), g = vu(x.donne), l = [];
    if (r) l.push(`Arrivé chez toi. ${r.texte}`);
    if (g) l.push(`Parti à ${S.teams[x.de].city}. ${g.texte}`);
    // On ne compare que ce qui se compare : deux patineurs qui jouent
    if (r && g && r.p.p !== 'G' && g.p.p !== 'G' && r.mj >= 5 && g.mj >= 5) l.push(Math.abs(r.r - g.r) < .15 ? 'Jusqu’ici, personne n’a pris l’avantage.' : r.r > g.r ? 'Jusqu’ici, ton nouveau joueur produit plus.' : 'Jusqu’ici, ton ancien joueur produit plus.');
    envoyer(S, 'ech', `Un mois après l’échange avec ${S.teams[x.de].city}`, l, (r || g).p.i, { dos: 'echange' });
    return false;
  }

  /* ---------- Les déclarations aux médias ---------- */
  function declaration(S, texte, de, media) {
    if (S.ph !== 'season' || liste(S).some(x => x.k === 'mot')) return;
    liste(S).push({ k: 'mot', d: S.d, yr: S.yr, r: S.r, texte, de, media });
  }
  function suivreMot(S, x) {
    if (x.yr !== S.yr || S.ph !== 'season') return false;
    const l = S.res.slice(x.r, S.r).map(r => r?.find(b => b.h === S.me || b.a === S.me)).filter(Boolean);
    if (l.length < MATCHS) return true;
    const v = l.filter(b => { const k = b.h === S.me ? 0 : 1; return b.s[k] > b.s[1 - k]; }).length, n = l.length, bon = v >= n * .65, mal = v <= n * .35;
    S.fans = borne((S.fans ?? 55) + (bon ? 2 : mal ? -2 : 0));
    envoyer(S, 'mot', bon ? 'La suite te donne raison' : mal ? 'Ta phrase a mal vieilli' : 'Ta phrase, dix matchs plus tard', [`Il y a ${n} matchs, tu nous disais : « ${texte9(x.texte)} »`, `Depuis : ${v} victoire${s(v)}, ${n - v} défaite${s(n - v)}. ${bon ? 'Les partisans s’en souviennent, et ils aiment ça.' : mal ? 'Les partisans s’en souviennent, et ils sont déçus.' : 'Le jury délibère encore.'}`], undefined, { dos: 'media', de: x.de, role: x.media });
    return false;
  }
  const texte9 = t => t.replace(/\s+$/, '');

  /* ---------- Les promesses ---------- */
  const QUOI = { gagner: 'une équipe gagnante', contrat: 'une prolongation' };
  function promesse(S, p, type, tenue) {
    envoyer(S, 'prom', tenue ? `Promesse tenue envers ${p.l}` : `Promesse brisée envers ${p.l}`, [`Tu avais promis ${QUOI[type] || 'plus de temps de glace'} à ${nom(p)}.`, tenue ? 'C’est fait. Son moral monte, et les autres joueurs voient que ta parole vaut quelque chose.' : 'Ce n’est pas arrivé. Son moral s’écroule, et ta parole vaut moins dans la ligue.'], p.i, tenue ? {} : { parler: true });
  }

  const SUIVRE = { soin: suivreSoin, ech: suivreEchange, mot: suivreMot };
  function jour(S) { if (S.suivi?.length) S.suivi = S.suivi.filter(x => SUIVRE[x.k]?.(S, x)); }
  return { soin, echange, declaration, promesse, jour };
})();
if (typeof module !== 'undefined') module.exports = Suites;
