/* Les matchs extérieurs : deux ou trois par saison, dans un stade, entre des clubs tirés au hasard.
   Le choix se calcule à partir du calendrier : rien à garder dans la partie, et le même résultat partout. Aucun accès à la page. */
const Dehors = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const PREMIER = 87, DERNIER = 150, ECART = 6; // du 28 décembre à la fin de février, jamais deux coup sur coup
  const des = graine => { let a = (graine >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const de = x => (/^[aeiouhâàéèêîôû]/i.test(x) ? 'd’' : 'de ') + x, stade = v => `Stade ${de(v)}`;
  const dateDe = (S, d) => new Date(Date.UTC(2025 + S.yr, 9, 2 + d)).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', timeZone: 'UTC' }).replace(/^1 /, '1er ');

  // Le temps qu'il fait : plus froid au nord. La glace d'un stade tient jusqu'à 8 degrés
  function meteo(lat, R) {
    const temp = Math.round(Math.max(-18, Math.min(8, 6 - (lat - 32) * .85 + (R() - .5) * 10))), ciel = R();
    const neige = temp <= 1 && ciel < .45;
    return { temp, neige, mot: neige ? 'neige légère' : ciel < .7 ? 'ciel dégagé' : 'ciel couvert' };
  }
  const garde = new WeakMap();
  /* Les matchs extérieurs de la saison, dans l'ordre : { r, d, h, a, stade, places, temp, neige, mot } */
  function liste(S) {
    if (!Array.isArray(S.sched) || S.sched.length < 40) return [];
    const c = garde.get(S.sched); if (c?.yr === S.yr) return c.l;
    let g = S.yr * 7919 + 17; for (const j of S.sched) for (const [h, a] of j || []) g = (Math.imul(g, 31) + h * 37 + a) >>> 0;
    const R = des(g), l = [], n = R() < .5 ? 2 : 3, dates = S.sched.map((_, r) => r).filter(r => { const d = Eng.jourDe(r); return d >= PREMIER && d <= DERNIER; }), pris = new Set();
    for (let k = 0; k < n; k++) {
      // Un match par tranche de l'hiver, et jamais deux fois le même club
      const tranche = dates.slice(Math.ceil(k * dates.length / n), Math.floor((k + 1) * dates.length / n)).filter(r => !l.length || r - l.at(-1).r >= ECART);
      const r = tranche[Math.floor(R() * tranche.length)], x = R(), libres = (S.sched[r] || []).filter(m => !m.some(t => pris.has(t))); if (!libres.length) continue;
      const [h, a] = libres[Math.floor(x * libres.length)], t = S.teams[h]; pris.add(h); pris.add(a);
      l.push({ r, d: Eng.jourDe(r), h, a, stade: stade(t.city), places: 38000 + Math.round(R() * 30) * 1000, ...meteo(t.lat ?? 44, R) });
    }
    garde.set(S.sched, { yr: S.yr, l }); return l;
  }
  const du = (S, r, h) => liste(S).find(x => x.r === r && x.h === h) || null;
  // Le match de ce soir, s'il se joue dehors
  const soir = (S, g) => S.ph === 'season' && g ? du(S, S.r, g.h) : null;
  const degres = t => `${t < 0 ? '−' : ''}${Math.abs(t)} °C`;
  const temps = x => `${degres(x.temp)}, ${x.mot}`;

  /* Les articles : l'annonce en octobre, puis un texte deux matchs avant chaque sortie. Appelé après chaque journée. */
  function jour(S) {
    if (S.ph !== 'season') return null;
    const l = liste(S).filter(x => x.r > S.r); if (!l.length) return null;
    const N = typeof News !== 'undefined' ? News : require('./news.js'), v = t => S.teams[t].city, f = S.air?.yr === S.yr ? S.air : S.air = { yr: S.yr, vus: [] };
    f.vus ||= [];
    const base = S.d - Eng.jourDe(S.r), mien = l.find(x => x.h === S.me || x.a === S.me), dit = c => { if (f.vus.includes(c + S.me)) return false; f.vus.push(c + S.me); return true; };
    if (S.r >= 5 && dit('an')) return N.publier(S, {
      genre: 'Match extérieur', titre: mien ? `${v(S.me)} jouera dehors cet hiver` : l.length > 1 ? `${l.length} matchs en plein air cet hiver` : 'Un match en plein air cet hiver', corps: [
        l.length > 1 ? `La ligue sort des arénas : ${l.length} matchs de la saison se joueront dans des stades.` : 'La ligue sort de l’aréna : un match de la saison se jouera dans un stade.',
        ...l.map(x => `${v(x.a)} contre ${v(x.h)}, le ${dateDe(S, base + x.d)}. ${x.stade}, ${x.places.toLocaleString('fr-CA')} places.`),
        mien ? 'Ton club est du nombre. Le match compte au classement comme les autres.' : 'Ces matchs comptent au classement comme les autres.'] });
    const x = l.find(x => x.r - S.r <= 2);
    if (x && dit(`m${x.r}`)) return N.publier(S, {
      genre: 'Match extérieur', titre: `${v(x.a)} et ${v(x.h)} se donnent rendez-vous dehors`, corps: [
        `La glace est prête au ${x.stade}. Le match aura lieu le ${dateDe(S, base + x.d)}, devant ${x.places.toLocaleString('fr-CA')} partisans si le stade se remplit.`,
        `Les prévisions : ${temps(x)}. ${x.neige ? 'Les pelles seront sorties entre les périodes.' : x.temp > 3 ? 'Les préposés surveilleront la glace de près.' : 'Les joueurs s’attendent à une glace dure et rapide.'}`,
        x === mien ? 'Ton équipe s’entraînera sur place la veille.' : 'Le reste de la ligue regardera ça du salon.'] });
    return null;
  }
  return { liste, du, soir, temps, jour, degres };
})();
if (typeof module !== 'undefined') module.exports = Dehors;
