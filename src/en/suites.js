/* Fabriqué par outils/anglais.js à partir de src/suites.js : ne pas modifier ici. */
/* La suite des décisions : quelques semaines après un choix, un court message dit ce que ça a donné.
   Soins, échanges, déclarations aux médias et promesses. Aucun accès à la page. */
const Suites = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const Cr = () => typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js');
  const nom = p => `${p.f} ${p.l}`, borne = v => Math.max(0, Math.min(100, v)), s = n => n !== 1 ? 's' : '';
  const MOIS = 30, MATCHS = 10;
  const liste = S => (S.suivi ||= []);
  // Une nouvelle blessure de match remplace l'ancienne : l'histoire du premier choix s'arrête là
  const trace = p => p.hb?.[0] ? `${p.hb.length}:${p.hb[0].yr}:${p.hb[0].d}:${p.hb[0].iw}` : '';
  const envoyer = (S, cle, suj, corps, i, plus) => Cr().avis(S, `suite:${cle}:${S.yr}:${S.d}:${i ?? ''}`, suj, corps, i, { role: 'Follow-up', ...plus });

  /* ---------- Les soins ---------- */
  const LE = { repos: 'rest', operation: 'surgery', readaptation: 'rehab', specialiste: 'the specialist', jouer: 'letting him play hurt', precipiter: 'rushing his return' };
  function soin(S, p, cle) {
    const l = liste(S); S.suivi = l.filter(x => !(x.k === 'soin' && x.i === p.i));
    S.suivi.push({ k: 'soin', i: p.i, cle, d: S.d, yr: S.yr, fin: S.d + (p.inj || 0), h: trace(p) });
  }
  const TENU = { repos: 'Rest was enough, no complications.', operation: 'The surgery held. It’s fixed.', readaptation: 'The bet paid off: he avoided both surgery and a setback.', specialiste: 'The second opinion helped: the treatment plan was the right one.' };
  const RATE = { repos: 'Rest wasn’t enough. It happens about one time in seven.', operation: 'It’s very rare after surgery. We have nothing to blame ourselves for.', readaptation: 'That was the risk of rehab: a setback one time in three.', specialiste: 'The plan was good, but the body decided otherwise.' };
  function suivreSoin(S, x) {
    const p = S.P[x.i], doc = { dos: 'medical', de: Cr().medecin(S) };
    if (x.yr !== S.yr || p.t !== S.me || trace(p) !== x.h) return false;
    const choix = `Your choice: ${LE[x.cle]}.`;
    if (x.cle === 'jouer' || x.cle === 'precipiter') {
      if (p.inj) { envoyer(S, 'soin', `${p.l} made it worse by playing`, [choix, `${nom(p)} is now out for about ${Eng.duree(p.inj)}. Rest would have prevented it.`], p.i, doc); return false; }
      if (p.joue) return true;
      envoyer(S, 'soin', `${p.l} held up`, [choix, `${nom(p)} played through his injury, and it’s healed. The risk paid off.`], p.i, doc); return false;
    }
    if (p.inj && p.rechute) { envoyer(S, 'soin', `Setback for ${p.l}`, [choix, `${RATE[x.cle]} He’s out for about another ${Eng.duree(p.inj)}.`], p.i, doc); return false; }
    if (p.inj) return true;
    const e = S.d - x.fin, quand = e <= -5 ? `${((n,m)=>n+" "+(+n===1?m:m+"s"))(-e,'day')} earlier than expected` : e >= 7 ? `${((n,m)=>n+" "+(+n===1?m:m+"s"))(e,'day')} later than expected` : 'on time';
    envoyer(S, 'soin', `${p.l} came back ${e <= -5 ? 'earlier than expected' : e >= 7 ? 'later than expected' : 'on time'}`, [choix, `${nom(p)} is back ${quand}. ${TENU[x.cle]}`], p.i, doc);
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
      const quoi = p.p === 'G' ? `${n} win${s(n)}` : `${n} point${s(n)}`;
      return { p, mj, r: mj ? n / mj : 0, texte: mj < 3 ? `${nom(p)}: ${mj ? `only ${mj} game${s(mj)}` : 'no games'} since the trade.` : `${nom(p)}: ${quoi} in ${((n,m)=>n+" "+(+n===1?m:m+"s"))(mj,'game')}.` };
    };
    const r = vu(x.recu), g = vu(x.donne), l = [];
    if (r) l.push(`Joined you. ${r.texte}`);
    if (g) l.push(`Went to ${S.teams[x.de].city}. ${g.texte}`);
    // On ne compare que ce qui se compare : deux patineurs qui jouent
    if (r && g && r.p.p !== 'G' && g.p.p !== 'G' && r.mj >= 5 && g.mj >= 5) l.push(Math.abs(r.r - g.r) < .15 ? 'So far, nobody has the edge.' : r.r > g.r ? 'So far, your new player is producing more.' : 'So far, your former player is producing more.');
    envoyer(S, 'ech', `One month after the trade with ${S.teams[x.de].city}`, l, (r || g).p.i, { dos: 'echange' });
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
    envoyer(S, 'mot', bon ? 'Time is proving you right' : mal ? 'Your quote has aged badly' : 'Your quote, ten games later', [`${((n,m)=>n+" "+(+n===1?m:m+"s"))(n,'game')} ago, you told us: “${texte9(x.texte)}”`, `Since then: ${v} win${s(v)}, ${n - v} loss${(s(n - v))?'es':''}. ${bon ? 'Fans remember it, and they love it.' : mal ? 'Fans remember it, and they’re disappointed.' : 'The jury is still out.'}`], undefined, { dos: 'media', de: x.de, role: x.media });
    return false;
  }
  const texte9 = t => t.replace(/\s+$/, '');

  /* ---------- Les promesses ---------- */
  const QUOI = { gagner: 'a winning team', contrat: 'an extension' };
  function promesse(S, p, type, tenue) {
    envoyer(S, 'prom', tenue ? `Promise kept to ${p.l}` : `Promise broken to ${p.l}`, [`You promised ${nom(p)} ${QUOI[type] || 'more ice time'}.`, tenue ? 'It’s done. His morale goes up, and the other players see that your word is worth something.' : 'It didn’t happen. His morale collapses, and your word is worth less around the league.'], p.i, tenue ? {} : { parler: true });
  }

  const SUIVRE = { soin: suivreSoin, ech: suivreEchange, mot: suivreMot };
  function jour(S) { if (S.suivi?.length) S.suivi = S.suivi.filter(x => SUIVRE[x.k]?.(S, x)); }
  return { soin, echange, declaration, promesse, jour };
})();
if (typeof module !== 'undefined') module.exports = Suites;
