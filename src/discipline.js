/* La discipline : audience, dossier du joueur, récidive, suspensions automatiques et appels. Aucun accès à la page.
   p.disc = { s: suspensions passées, g: expulsions de la saison, auto: suspensions automatiques de la saison }
   p.susp = la suspension en cours, tant qu'elle peut être contestée. */
const Discipline = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const Cr = () => typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js');
  const R = () => Math.random(), ri = (a, b) => a + Math.floor(R() * (b - a + 1)), borne = (x, a, b) => Math.max(a, Math.min(b, x));
  const nom = p => `${p.f} ${p.l}`, matchs = n => `${n} match${n > 1 ? 's' : ''}`;
  const MOIS_18 = 548, FENETRE = 41, SEUIL_ARBITRE = 6;

  // Avant la 3.15, une discussion écrivait par-dessus ce dossier : une fiche sans ses listes repart à neuf
  const dossier = p => { const d = p.disc ||= {}; d.s ||= []; d.g ||= []; d.auto ||= 0; return d; };
  // Les suspensions des 18 derniers mois
  const recentes = (S, p) => (p.disc?.s || []).filter(x => (S.yr - x.yr) * 365 + S.d - x.d <= MOIS_18);
  const recidiviste = (S, p) => recentes(S, p).length > 0;
  const categorie = w => /bâton|fauchage|dard|six-pouces|croc/.test(w) ? 'bâton' : 'physique';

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
    const raisons = auto ? [cumul ? `C’est sa ${d.g.length}e expulsion de la saison : la suspension est automatique.` : 'Dans les cinq dernières minutes, la suspension est automatique.']
      : [x.blesse ? 'L’adversaire s’est blessé sur le jeu.' : 'L’adversaire n’est pas blessé.', deja ? `Il a été suspendu ${deja > 1 ? `${deja} fois` : 'une fois'} dans les 18 derniers mois : la ligue le traite en récidiviste.` : 'Il n’a aucune suspension récente.'];
    if (n) { d.s.unshift({ yr: S.yr, d: S.d, w: x.w, n }); d.s.length = Math.min(d.s.length, 6); }
    return { n, auto, raisons, deja };
  }

  // Les chances en appel : le dossier, la blessure, la sévérité, et les causes perdues du DG cette saison
  const perdus = S => S.causes?.yr === S.yr ? S.causes.n : 0;
  const chance = (S, su) => borne(.4 + (su.deja ? -.14 * su.deja : .08) + (su.blesse ? -.12 : .08) + Math.min(.2, (su.n0 - su.min) * .05) - perdus(S) * .08, .06, .75) * (su.palier === 2 ? .7 : 1);
  const avis = c => c >= .55 ? 'Tes chances sont bonnes.' : c >= .4 ? 'C’est à peu près du 50-50.' : c >= .25 ? 'Ça se tente, mais la ligue part favorite.' : 'Tes chances sont minces.';
  // Le dossier d'appel : les chances, ce qui aide, ce qui nuit, et ce qu'on peut gagner
  function cause(S, p) {
    const su = p?.susp; if (!su || su.etat !== 'choix') return null;
    const pour = [], contre = [], n = su.n, x = perdus(S), bas = Math.max(1, Math.round(n * .45)), haut = Math.max(bas, Math.min(n - 1, Math.round(n * .75)));
    if (su.deja) contre.push(su.deja > 1 ? `Déjà suspendu ${su.deja} fois` : 'Déjà suspendu une fois'); else pour.push('Aucune suspension récente');
    if (su.blesse) contre.push('La victime est blessée'); else pour.push('Personne n’est blessé');
    if (su.n0 > su.min) pour.push('Peine plus sévère que d’habitude');
    if (x) contre.push(x > 1 ? `Tu as perdu ${x} appels cette saison` : 'Tu as perdu un appel cette saison');
    if (su.palier === 2) contre.push('L’arbitre renverse rarement le commissaire');
    return { pct: Math.round(chance(S, su) * 100), pour, contre, gain: `De ${n} matchs, la peine tombe ${bas === haut ? `à ${matchs(bas)}` : `entre ${bas} et ${matchs(haut)}`}. Une fois sur sept, elle est annulée`, perte: su.palier === 1 ? 'La peine reste, et ta prochaine cause cette saison sera plus dure à gagner' : 'La peine reste, sans autre recours' };
  }

  // Le joueur d'un DG humain est suspendu : la décision arrive par courriel, avec le choix de la contester
  function annoncer(S, p, x, j) {
    const loin = j.n >= SEUIL_ARBITRE;
    p.susp = { n: j.n, n0: j.n, w: x.w, d: S.d, yr: S.yr, min: x.min || j.n, blesse: !!x.blesse, deja: j.deja, palier: 1, etat: 'choix' };
    const corps = [j.auto ? `${nom(p)} est suspendu ${matchs(j.n)} pour ${x.w}.` : `Après une audience ${loin ? 'en personne' : 'au téléphone'}, la ligue suspend ${nom(p)} ${matchs(j.n)} pour ${x.w}.`, ...j.raisons];
    if (j.auto || j.n < 2) { delete p.susp; return Cr().avis(S, `susp:${S.yr}:${S.d}:${p.i}`, `${p.l} suspendu ${matchs(j.n)}`, [...corps, j.auto ? 'Une suspension automatique ne se conteste pas.' : 'Un match, ce serait purgé avant la réponse : rien à contester.'], p.i, { de: 'Sécurité des joueurs', role: 'Ligue' }); }
    corps.push(`Ton adjoint : « ${avis(chance(S, p.susp))} ${perdus(S) ? 'Le commissaire se souvient aussi de nos causes perdues.' : 'Perdre nuirait à nos prochaines causes.'} »`, 'Il purge sa peine pendant l’appel, et la peine ne peut pas augmenter.');
    return demander(S, p, `${p.l} suspendu ${matchs(j.n)}`, corps, 'Aller en appel');
  }
  const demander = (S, p, suj, corps, oui) => Cr().avis(S, `susp:${S.yr}:${S.d}:${p.i}:${p.susp.palier}`, suj, corps, p.i, { de: 'Sécurité des joueurs', role: 'Ligue', pour: p.i, appel: true, fin: S.d + 5, options: [[oui], ['Accepter la décision']] });

  function repondre(S, m, n) {
    const p = S.P[m.joueur], su = p.susp, bouge = x => p.moral = borne((p.moral ?? 70) + x, 0, 100);
    if (!su || su.etat !== 'choix' || p.t !== S.me) return 'Il n’y a plus rien à contester.';
    if (n === 0) {
      su.etat = 'appel'; su.rep = S.d + (su.palier === 1 ? ri(2, 4) : ri(4, 7)); if (su.palier === 1) bouge(3);
      return su.palier === 1 ? 'L’appel est déposé. Le commissaire répond dans quelques jours, et ton joueur apprécie.' : 'Le dossier est devant l’arbitre indépendant. Réponse d’ici une semaine.';
    }
    const fort = su.palier === 1 && chance(S, su) >= .4; delete p.susp; if (fort) bouge(-4);
    return fort ? 'La peine tient. Il pensait que tu te battrais pour lui.' : 'La peine tient. Il comprend.';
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
      const qui = su.palier === 1 ? 'Le commissaire' : 'L’arbitre indépendant', avant = su.n, gagne = R() < chance(S, su);
      const bouge = x => p.moral = borne((p.moral ?? 70) + x, 0, 100), corps = [];
      let suj;
      if (gagne) {
        const n = R() < .15 ? 0 : borne(Math.round(avant * (.45 + R() * .3)), 1, avant - 1), { purges, reste } = ramener(p, n);
        suj = n ? `Appel gagné : ${p.l} passe de ${avant} à ${matchs(n)}` : `Appel gagné : la suspension de ${p.l} est annulée`;
        corps.push(n ? `${qui} réduit la peine de ${nom(p)} de ${avant} à ${matchs(n)}.` : `${qui} annule la suspension de ${nom(p)}, et elle s’efface de son dossier.`, reste ? `Il lui en reste ${reste} à purger.` : purges > n ? `Il en avait déjà purgé ${purges}. Il revient au jeu tout de suite.` : 'Il peut revenir au jeu tout de suite.');
        bouge(6);
      } else {
        S.causes = { yr: S.yr, n: perdus(S) + 1 };
        suj = `Appel perdu : ${matchs(avant)} pour ${p.l}`; corps.push(`${qui} maintient la peine de ${nom(p)} : ${matchs(avant)} pour ${su.w}.`, p.sus ? `Il lui en reste ${p.sus} à purger.` : 'Elle est déjà purgée.');
        bouge(-2);
      }
      // Six matchs ou plus après le commissaire : l'arbitre indépendant est permis
      if (su.palier === 1 && su.n >= SEUIL_ARBITRE && p.sus) {
        su.palier = 2; su.etat = 'choix'; su.d2 = S.d;
        corps.push(`À ${SEUIL_ARBITRE} matchs et plus, tu peux encore aller devant l’arbitre indépendant. Sa décision est finale.`, `Ton adjoint : « ${avis(chance(S, su))} »`);
        demander(S, p, suj, corps, 'Aller devant l’arbitre');
      } else {
        const fin = su.palier === 1 && su.n && su.n < SEUIL_ARBITRE ? 'À 5 matchs ou moins, sa décision est finale.' : 'La décision est finale.';
        delete p.susp; Cr().avis(S, `verdict:${S.yr}:${S.d}:${p.i}`, suj, [...corps, fin], p.i, { de: 'Sécurité des joueurs', role: 'Ligue' });
      }
    }
  }
  return { dossier, recentes, recidiviste, categorie, juger, annoncer, repondre, jour, chance, cause, avis, SEUIL_ARBITRE };
})();
if (typeof module !== 'undefined') module.exports = Discipline;
