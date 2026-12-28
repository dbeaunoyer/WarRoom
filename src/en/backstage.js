/* Fabriqué par outils/anglais.js à partir de src/backstage.js : ne pas modifier ici. */
/* Les coulisses : marchés, partisans, demandes du propriétaire, évolution des styles, bonis, clauses et anciens joueurs. */
const Coulisses = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const C = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
  const Presse = typeof News !== 'undefined' ? News : require('./news.js');
  const V = typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js');
  const R = Math.random, pick = a => a[Math.floor(R() * a.length)];
  const borne = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x));
  const nom = p => `${p.f} ${p.l}`;

  const DEMANDES = {
    jeunes: { texte: 'Play at least two players aged 22 or younger (25 games each)', ok: S => Eng.roster(S, S.me).filter(p => p.age <= 22 && p.s[0] >= 25).length >= 2 },
    budget: { texte: 'Finish the season with at least $4M in cap space', ok: S => C.espace(S, S.me) >= 4000 },
    vedette: { texte: 'Have a scorer with at least 50 points', ok: S => Eng.roster(S, S.me).some(p => p.p !== 'G' && Eng.pts(p.s) >= 50) },
    domicile: { texte: 'Win more than half your home games', ok: S => { const x = Eng.table(S).find(z => z.t === S.me); return x.hr[0] * 2 > x.hr[0] + x.hr[1] + x.hr[2]; } },
  };
  function assurer(S) {
    S.anciens ||= []; S.bonisDus ||= []; S.fans ??= 55;
    if (S.demandeAn !== S.yr) { S.demandeAn = S.yr; S.demande = pick(Object.keys(DEMANDES)); S.bilanDemande = false; }
    return S;
  }
  const demande = S => DEMANDES[S.demande].texte;

  /* ---------- Après chaque journée ---------- */
  function apres(S, matchs, ph) {
    assurer(S);
    for (const p of S.P) if (p.inj >= 75) p.grave = true;
    const b = (matchs || []).find(z => z.h === S.me || z.a === S.me), marche = V.MARCHES[S.me];
    if (b && ph === 'season') {
      const k = b.h === S.me ? 0 : 1, gagne = b.s[k] > b.s[1 - k];
      // Plus l'humeur est haute, moins une victoire l'élève et plus une défaite la baisse : sinon elle reste collée à 100 ou à 0
      S.fans = borne(S.fans + (gagne ? 1.4 : -1.4) * marche.f * Math.pow((gagne ? 100 - S.fans : S.fans) / 50, .6));
      if (S.fans < 25) S.confiance = borne(S.confiance - .5);
    }
    // La date limite approche : la machine à rumeurs s'emballe
    const limite = Math.round(S.sched.length * .81), reste = limite - S.r; // la même date limite que le marché des échanges
    if (ph === 'season' && S.r >= Math.round(S.sched.length * .6) && reste > 0 && R() < .35 * marche.f) {
      const autres = S.teams.filter(t => t.id !== S.me), t = pick(autres), miens = Eng.roster(S, S.me).filter(p => p.k.an === 1 && !p.k.prol && Eng.ovr(p) >= 72);
      if (miens.length) { const p = pick(miens); Presse.publier(S, { genre: 'Deadline', titre: Presse.varie(S, 'dlT', [`${p.l} could leave before the deadline`, `${t.city} is circling ${p.l}`, `The countdown is on for ${p.l}`, `${p.l}: stay or go?`, `${p.l}’s future will be written this week`]), corps: [Presse.varie(S, 'dlA', [`${nom(p)} is in the last year of his contract and ${t.city} is said to be interested.`, `With no extension in sight, ${nom(p)} is drawing attention from ${t.city}.`, `${t.city} sees ${nom(p)} as the help they’re missing for the spring.`]), Presse.varie(S, 'dlB', [`${reste} game${reste !== 1 ? 's' : ''} from the deadline, the phone won’t stop ringing.`, `${reste} game${reste !== 1 ? 's' : ''} left before the door closes.`, 'Management will have to choose between a chance now and a return for the future.'])] }); }
    }
    if (ph === 'season' && S.ph !== 'season' && !S.bilanDemande) {
      S.bilanDemande = true;
      const ok = DEMANDES[S.demande].ok(S);
      S.confiance = borne(S.confiance + (ok ? 8 : -8));
      Presse.publier(S, { genre: 'Owner', titre: ok ? 'The owner gets what was asked for' : 'An owner’s request goes unanswered', corps: [`The instruction: ${demande(S).toLowerCase()}.`, ok ? 'It’s done.' : 'It didn’t happen, and it was noticed.'] });
      // Les bonis atteints s'ajouteront au plafond de la saison suivante
      // Chaque DG humain règle les bonis de son club ; le premier règle aussi ceux des clubs de l'ordinateur
      for (const p of S.P) if (p.t >= 0 && montantBonis(p) && (p.t === S.me || (!Eng.humain(S, p.t) && S.me === Eng.humains(S)[0]))) S.bonisDus.push({ t: p.t, lib: `Performance bonuses: ${nom(p)}`, montant: montantBonis(p), an: 1 });
    }
  }
  const SEUIL_BONIS = 35, PAR_CIBLE = 250;
  /* Les bonis d'une recrue : quatre cibles selon sa position, 250 000 $ chacune, jusqu'au maximum de son contrat.
     Rend [nom, où il en est, cible, atteinte ?] */
  function cibles(p) {
    const s = p.s, min = s[0] ? s[14] / s[0] / 60 : 0, d = (x, n) => x.toFixed(n), assez = s[0] >= SEUIL_BONIS;
    if (p.p === 'G') return [['20 wins', s[1], 20, s[1] >= 20], ['3 shutouts', s[6], 3, s[6] >= 3], [`${d(.91, 3).slice(1)} save percentage`, s[0] ? d(Eng.sv(s), 3).slice(1) : '–', null, s[0] >= 25 && Eng.sv(s) >= .91], ['2.70 GAA', s[0] ? d(Eng.gaa(s), 2) : '–', null, s[0] >= 25 && Eng.gaa(s) <= 2.7]];
    const [b, a, t, m] = p.p === 'D' ? [10, 25, 35, 20] : [20, 30, 50, 17];
    return [[`${((n,m)=>n+" "+(+n===1?m:m+"s"))(b,'goal')}`, s[1], b, s[1] >= b], [`${((n,m)=>n+" "+(+n===1?m:m+"s"))(a,'assist')}`, s[2], a, s[2] >= a], [`${((n,m)=>n+" "+(+n===1?m:m+"s"))(t,'point')}`, s[1] + s[2], t, s[1] + s[2] >= t], [`${m} min per game`, s[0] ? d(min, 1) : '–', null, assez && min >= m]];
  }
  // Ce qu'il a gagné : une recrue selon ses chiffres, un vétéran s'il a joué assez de matchs
  const montantBonis = p => !p.k?.bonis ? 0 : p.k.type === 'ELC' ? Math.min(p.k.bonis, cibles(p).filter(c => c[3]).length * PAR_CIBLE) : p.s[0] >= SEUIL_BONIS ? p.k.bonis : 0;

  /* ---------- Clauses ---------- */
  function demanderLever(S, i) {
    const p = S.P[i];
    if (p.t !== S.me || !p.k.cl) return { ok: false, raison: 'This player has no clause.' };
    if (p.demandeLever === S.yr) return { ok: false, raison: 'You already asked him this season.' };
    p.demandeLever = S.yr;
    const oui = R() < (V.moral(p) < 50 ? .8 : p.k.cl === 'NMC' ? .2 : .4);
    if (oui) { p.leve = S.yr; return { ok: true, mot: 'He agrees to waive his clause this season.' }; }
    p.moral = borne(V.moral(p) - 12);
    return { ok: true, mot: 'He refuses, and the request hurt him.' };
  }

  /* ---------- Entre-saison : styles de jeu et retraités ---------- */
  const baisse = (p, i, n) => { p.a[i] = borne(p.a[i] - n, 1, 20); }, hausse = (p, i, n) => baisse(p, i, -n);
  function evoluer(S, p) {
    const avant = p.r;
    if (p.p === 'G') return null;
    // Une blessure grave coûte de la vitesse ; le joueur se réinvente
    if (p.grave) { baisse(p, 4, 2); hausse(p, 8, 2); hausse(p, 9, 1); if (p.p === 'D') p.r = 'Defensive defenseman'; else if (p.a[8] >= 11) p.r = 'Defensive Forward'; }
    else if (p.age >= 31 && R() < .6) {
      baisse(p, 4, 1); hausse(p, 8, 1); hausse(p, p.p === 'D' ? 9 : 10, 1);
      if (p.p !== 'D' && p.age >= 32 && p.a[8] >= 12) p.r = 'Penalty-kill specialist';
      else if (p.p === 'D' && p.a[4] <= 11 && p.a[8] >= 13) p.r = 'Defensive defenseman';
    }
    return p.r !== avant ? { i: p.i, avant, apres: p.r } : null;
  }
  const METIERS = { coach: 'farm team coach', depisteur: 'scout', dg: 'rival general manager' };
  function intersaison(S) {
    assurer(S);
    S.frais.push(...S.bonisDus); S.bonisDus = [];
    const changes = [];
    for (const p of S.P) {
      if (p.t >= 0 || p.t === -4) {
        const c = evoluer(S, p);
        if (c && p.t === S.me) changes.push(c);
      }
      delete p.grave;
    }
    if (changes.length) Presse.publier(S, { genre: 'File', titre: 'Players who reinvented themselves', corps: changes.slice(0, 4).map(c => `${nom(S.P[c.i])}, a ${c.avant.toLowerCase()} until now, has turned into a ${c.apres.toLowerCase()}.`) });
    // Retraités de l'été : les miens sont offerts au DG, des vedettes d'ailleurs deviennent des rivaux
    for (const p of S.P) {
      if (p.t !== -2 || p.age < 33 || p.retraiteVue) continue;
      p.retraiteVue = true;
      if (S.bilan?.retraites.includes(p.i)) S.anciens.push({ i: p.i, role: null, an: S.yr });
      else if (Eng.ovr(p) >= 80 && R() < .15) nommerDg(S, p);
    }
    return changes;
  }
  function nommerDg(S, p) {
    const libres = S.teams.filter(t => !Eng.humain(S, t.id) && !t.dg);
    if (!libres.length) return null;
    const t = pick(libres); t.dg = p.i; S.anciens.push({ i: p.i, role: 'dg', t: t.id, an: S.yr });
    Presse.publier(S, { genre: 'Front office', titre: `${p.l} moves behind the desk`, corps: [`${nom(p)}, freshly retired, becomes general manager in ${t.city}.`] });
    return t;
  }
  const aEmbaucher = S => S.anciens.filter(a => a.role === null && a.an === S.yr);
  function embaucher(S, i, role) {
    const a = aEmbaucher(S).find(a => a.i === i), p = S.P[i];
    if (!a) return { ok: false, raison: 'This former player is no longer available.' };
    if (role === 'coach') { if (S.coach !== undefined) S.anciens = S.anciens.filter(x => !(x.role === 'coach')); S.coach = i; }
    else if (role === 'depisteur') {
      // Il remplace le dépisteur qui n'est pas déjà un ancien
      const s = S.scouts.find(s => s.ancien === undefined);
      if (!s) return { ok: false, raison: 'Your three scouts are already former players.' };
      s.nom = nom(p); s.ancien = i;
    } else return { ok: false, raison: 'Unknown position.' };
    a.role = role;
    return { ok: true };
  }
  return { METIERS, cibles, montantBonis, SEUIL_BONIS, assurer, demande, apres, demanderLever, evoluer, intersaison, aEmbaucher, embaucher, nommerDg };
})();
if (typeof module !== 'undefined') module.exports = Coulisses;
