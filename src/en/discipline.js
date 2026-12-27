/* Fabriqué par outils/anglais.js à partir de src/discipline.js : ne pas modifier ici. */
/* La discipline : audience, dossier du joueur, récidive, suspensions automatiques et appels. Aucun accès à la page.
   p.disc = { s: suspensions passées, g: expulsions de la saison, auto: suspensions automatiques de la saison }
   p.susp = la suspension en cours, tant qu'elle peut être contestée. */
const Discipline = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const Cr = () => typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js');
  const R = () => Math.random(), ri = (a, b) => a + Math.floor(R() * (b - a + 1)), borne = (x, a, b) => Math.max(a, Math.min(b, x));
  const nom = p => `${p.f} ${p.l}`, matchs = n => `${n} game${n !== 1 ? 's' : ''}`;
  const MOIS_18 = 548, FENETRE = 41, SEUIL_ARBITRE = 6;

  // Avant la 3.15, une discussion écrivait par-dessus ce dossier : une fiche sans ses listes repart à neuf
  const dossier = p => { const d = p.disc ||= {}; d.s ||= []; d.g ||= []; d.auto ||= 0; return d; };
  // Les suspensions des 18 derniers mois
  const recentes = (S, p) => (p.disc?.s || []).filter(x => (S.yr - x.yr) * 365 + S.d - x.d <= MOIS_18);
  const recidiviste = (S, p) => recentes(S, p).length > 0;
  const categorie = w => /stick|slew|spear|butt-end|trip/.test(w) ? 'stick' : 'physique';

  /* Un joueur vient d'être expulsé : combien de matchs, et pourquoi.
     x = { w, n, min, blesse, auto } ; n est la première idée de la ligue (0 : aucune suspension) */
  function juger(S, p, x) {
    const d = dossier(p), deja = recentes(S, p).length;
    let n = x.n, auto = !!x.auto;
    if (!auto) {
      if (!n && x.blesse && R() < .25) n = x.min;
      if (!n && deja && R() < .2) n = 1;
      if (n && deja) n += Math.max(1, Math.round(n * .5));
    }
    // L'accumulation : deux expulsions du même genre en 41 matchs, ou trois dans la saison
    const pj = p.s?.[0] || 0, c = categorie(x.w);
    d.g = d.g.filter(g => g.yr === S.yr); d.g.push({ yr: S.yr, c, pj });
    let cumul = false;
    if (!n && (d.g.filter(g => g.c === c && pj - g.pj <= FENETRE).length >= 2 || d.g.length >= 3)) { d.auto = (d.auto || 0) + 1; n = d.auto; auto = cumul = true; }
    const raisons = auto ? [cumul ? `It’s his ${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(d.g.length)} ejection of the season: the suspension is automatic.` : 'In the last five minutes, the suspension is automatic.']
      : [x.blesse ? 'The opponent was hurt on the play.' : 'The opponent isn’t hurt.', deja ? `He’s been suspended ${deja > 1 ? `${((n,m)=>n+" "+(+n===1?m:m+"s"))(deja,'time')}` : 'once'} in the last 18 months: the league treats him as a repeat offender.` : 'He has no recent suspensions.'];
    if (n) { d.s.unshift({ yr: S.yr, d: S.d, w: x.w, n }); d.s.length = Math.min(d.s.length, 6); }
    return { n, auto, raisons, deja };
  }

  // Les chances en appel : le dossier, la blessure, la sévérité, et les causes perdues du DG cette saison
  const perdus = S => S.causes?.yr === S.yr ? S.causes.n : 0;
  const chance = (S, su) => borne(.4 + (su.deja ? -.14 * su.deja : .08) + (su.blesse ? -.12 : .08) + Math.min(.2, (su.n0 - su.min) * .05) - perdus(S) * .08, .06, .75) * (su.palier === 2 ? .7 : 1);
  const avis = c => c >= .55 ? 'Your chances are good.' : c >= .4 ? 'It’s about 50-50.' : c >= .25 ? 'Worth a try, but the league is favored.' : 'Your chances are slim.';
  // Le dossier d'appel : les chances, ce qui aide, ce qui nuit, et ce qu'on peut gagner
  function cause(S, p) {
    const su = p?.susp; if (!su || su.etat !== 'choix') return null;
    const pour = [], contre = [], n = su.n, x = perdus(S), bas = Math.max(1, Math.round(n * .45)), haut = Math.max(bas, Math.min(n - 1, Math.round(n * .75)));
    if (su.deja) contre.push(su.deja > 1 ? `Already suspended ${((n,m)=>n+" "+(+n===1?m:m+"s"))(su.deja,'time')}` : 'Already suspended once'); else pour.push('No recent suspensions');
    if (su.blesse) contre.push('The victim is hurt'); else pour.push('Nobody is hurt');
    if (su.n0 > su.min) pour.push('Harsher penalty than usual');
    if (x) contre.push(x > 1 ? `You’ve lost ${x} appeals this season` : 'You’ve lost one appeal this season');
    if (su.palier === 2) contre.push('The arbitrator rarely overturns the commissioner');
    return { pct: Math.round(chance(S, su) * 100), pour, contre, gain: `From ${((n,m)=>n+" "+(+n===1?m:m+"s"))(n,'game')}, the penalty drops ${bas === haut ? `to ${matchs(bas)}` : `to between ${bas} and ${matchs(haut)}`}. One time in seven, it’s thrown out`, perte: su.palier === 1 ? 'The penalty stands, and your next case this season will be harder to win' : 'The penalty stands, with no further recourse' };
  }

  // Le joueur d'un DG humain est suspendu : la décision arrive par courriel, avec le choix de la contester
  function annoncer(S, p, x, j) {
    const loin = j.n >= SEUIL_ARBITRE;
    p.susp = { n: j.n, n0: j.n, w: x.w, d: S.d, yr: S.yr, min: x.min || j.n, blesse: !!x.blesse, deja: j.deja, palier: 1, etat: 'choix' };
    const corps = [j.auto ? `${nom(p)} is suspended ${matchs(j.n)} for ${x.w}.` : `After ${loin ? 'an in-person' : 'a phone'} hearing, the league suspends ${nom(p)} ${matchs(j.n)} for ${x.w}.`, ...j.raisons];
    if (j.auto || j.n < 2) { delete p.susp; return Cr().avis(S, `susp:${S.yr}:${S.d}:${p.i}`, `${p.l} suspended ${matchs(j.n)}`, [...corps, j.auto ? 'An automatic suspension can’t be appealed.' : 'One game would be served before the answer: nothing to appeal.'], p.i, { de: 'Player Safety', role: 'League' }); }
    corps.push(`Your assistant: “${avis(chance(S, p.susp))} ${perdus(S) ? 'The commissioner also remembers the cases we’ve lost.' : 'Losing would hurt our next cases.'}”`, 'He serves his penalty during the appeal, and the penalty can’t get longer.');
    return demander(S, p, `${p.l} suspended ${matchs(j.n)}`, corps, 'Appeal');
  }
  const demander = (S, p, suj, corps, oui) => Cr().avis(S, `susp:${S.yr}:${S.d}:${p.i}:${p.susp.palier}`, suj, corps, p.i, { de: 'Player Safety', role: 'League', pour: p.i, appel: true, fin: S.d + 5, options: [[oui], ['Accept the decision']] });

  function repondre(S, m, n) {
    const p = S.P[m.joueur], su = p.susp, bouge = x => p.moral = borne((p.moral ?? 70) + x, 0, 100);
    if (!su || su.etat !== 'choix' || p.t !== S.me) return 'There’s nothing left to appeal.';
    if (n === 0) {
      su.etat = 'appel'; su.rep = S.d + (su.palier === 1 ? ri(2, 4) : ri(4, 7)); if (su.palier === 1) bouge(3);
      return su.palier === 1 ? 'The appeal is filed. The commissioner will answer in a few days, and your player appreciates it.' : 'The case is before the independent arbitrator. Answer within a week.';
    }
    const fort = su.palier === 1 && chance(S, su) >= .4; delete p.susp; if (fort) bouge(-4);
    return fort ? 'The penalty stands. He thought you’d fight for him.' : 'The penalty stands. He understands.';
  }

  // La peine change : ce qui est déjà purgé compte
  function ramener(p, n) {
    const su = p.susp, purges = su.n - (p.sus || 0), reste = Math.max(0, n - purges);
    su.n = n; if (reste) p.sus = reste; else delete p.sus;
    const x = p.disc?.s?.find(x => x.yr === su.yr && x.d === su.d); if (x) { if (n) x.n = n; else p.disc.s.splice(p.disc.s.indexOf(x), 1); }
    return { purges, reste };
  }
  function jour(S) {
    for (const p of Eng.roster(S, S.me)) {
      const su = p.susp; if (!su) continue;
      if (su.etat === 'choix') { if (S.d > su.d + 7 && su.palier === 1) delete p.susp; continue; }
      if (su.etat !== 'appel' || S.d < su.rep) continue;
      const qui = su.palier === 1 ? 'The commissioner' : 'The independent arbitrator', avant = su.n, gagne = R() < chance(S, su);
      const bouge = x => p.moral = borne((p.moral ?? 70) + x, 0, 100), corps = [];
      let suj;
      if (gagne) {
        const n = R() < .15 ? 0 : borne(Math.round(avant * (.45 + R() * .3)), 1, avant - 1), { purges, reste } = ramener(p, n);
        suj = n ? `Appeal won: ${p.l} goes from ${avant} to ${matchs(n)}` : `Appeal won: ${p.l}’s suspension is thrown out`;
        corps.push(n ? `${qui} reduces ${nom(p)}’s penalty from ${avant} to ${matchs(n)}.` : `${qui} throws out ${nom(p)}’s suspension, and it’s wiped from his record.`, reste ? `He has ${reste} left to serve.` : purges > n ? `He had already served ${purges}. He returns to play right away.` : 'He can return to play right away.');
        bouge(6);
      } else {
        S.causes = { yr: S.yr, n: perdus(S) + 1 };
        suj = `Appeal lost: ${matchs(avant)} for ${p.l}`; corps.push(`${qui} upholds ${nom(p)}’s penalty: ${matchs(avant)} for ${su.w}.`, p.sus ? `He has ${p.sus} left to serve.` : 'It’s already been served.');
        bouge(-2);
      }
      // Six matchs ou plus après le commissaire : l'arbitre indépendant est permis
      if (su.palier === 1 && su.n >= SEUIL_ARBITRE && p.sus) {
        su.palier = 2; su.etat = 'choix'; su.d2 = S.d;
        corps.push(`At ${((n,m)=>n+" "+(+n===1?m:m+"s"))(SEUIL_ARBITRE,'game')} and up, you can still go to the independent arbitrator. That decision is final.`, `Your assistant: “${avis(chance(S, su))}”`);
        demander(S, p, suj, corps, 'Go to the arbitrator');
      } else {
        const fin = su.palier === 1 && su.n && su.n < SEUIL_ARBITRE ? 'At 5 games or fewer, the commissioner’s decision is final.' : 'The decision is final.';
        delete p.susp; Cr().avis(S, `verdict:${S.yr}:${S.d}:${p.i}`, suj, [...corps, fin], p.i, { de: 'Player Safety', role: 'League' });
      }
    }
  }
  return { dossier, recentes, recidiviste, categorie, juger, annoncer, repondre, jour, chance, cause, avis, SEUIL_ARBITRE };
})();
if (typeof module !== 'undefined') module.exports = Discipline;
