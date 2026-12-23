/* Le long terme : les DG adverses et leur mémoire, les offres hostiles, le bilan des échanges,
   les courbes de carrière et ton poste. Aucun accès à la page. */
const Carriere = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const C = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
  const D = typeof Repechage !== 'undefined' ? Repechage : require('./draft.js');
  const Presse = typeof News !== 'undefined' ? News : require('./news.js');
  const R = Math.random, pick = a => a[Math.floor(R() * a.length)], ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const nom = p => `${p.f} ${p.l}`, ville = (S, t) => S.teams[t].city;

  /* ---------- Les DG d'en face ---------- */
  const STYLES = {
    patient: ['Patient', 'Il ne signe que si c’est vraiment à son avantage.'],
    impulsif: ['Impulsif', 'Certaines semaines, il dit oui trop vite.'],
    veterans: ['Aime les vétérans', 'Il surpaie les joueurs d’expérience.'],
    batisseur: ['Bâtisseur', 'Il paie cher les jeunes et les choix de repêchage.'],
    prudent: ['Prudent', 'Il négocie au juste prix.'],
  };
  function assurer(S) {
    if (!S.dgs) { const styles = Object.keys(STYLES), l = S.teams.map((t, i) => styles[i % styles.length]).sort(() => R() - .5); S.dgs = l.map(style => ({ style, rancune: 0 })); }
    S.journal ||= []; S.hostiles ||= [];
    return S;
  }
  // Un DG dans les deux derniers après 25 matchs joue son emploi
  const siege = (S, t) => S.ph === 'season' && S.r >= 25 && t !== S.me && Eng.table(S).slice(-6).some(x => x.t === t);
  // Ce que le DG ajoute (ou retire) au prix qu'il exige. mien = mon joueur offert, choix = mon choix offert
  function humeur(S, t, leur, mien, choix) {
    assurer(S);
    const g = S.dgs[t];
    let x = g.rancune;
    if (g.style === 'patient') x += .05;
    if (g.style === 'impulsif') x += Math.floor(S.r / 4) % 3 === 0 ? -.09 : .03;
    if (g.style === 'veterans' && mien) x += mien.age >= 30 ? -.12 : .03;
    if (g.style === 'batisseur') x += (mien && mien.age <= 23) || choix ? -.1 : .04;
    // Sur un siège éjectable, il échange son avenir pour gagner tout de suite
    if (siege(S, t) && mien && mien.age >= 25 && mien.age <= 31 && leur && leur.age <= 24) x -= .12;
    return x;
  }
  function noter(S, o, donne, recu) {
    assurer(S);
    if (recu > donne * 1.18) { const g = S.dgs[o.de]; g.rancune = Math.min(.18, g.rancune + .07); Presse.note(S, `Le DG de ${ville(S, o.de)} a l’impression de s’être fait avoir. Il s’en souviendra.`); }
    const q = id => id == null ? null : D.parId(S, id), lib = id => q(id) ? D.nomChoix(S, q(id)).toLowerCase() : null;
    S.journal.push({ yr: S.yr, de: o.de, donne: o.veut ?? null, recu: o.donne ?? null, cm: lib(o.cm), cl: lib(o.cl), cmId: o.cm ?? null, clId: o.cl ?? null });
    const an = `${2025 + S.yr}-${String(26 + S.yr).slice(-2)}`, fil = (i, texte) => { if (i != null) (S.P[i].fil ||= []).push([an, texte]); };
    fil(o.veut, `Échangé à ${ville(S, o.de)}`); fil(o.donne, `Acquis par ${ville(S, S.me)} dans un échange avec ${ville(S, o.de)}`);
  }
  const DESCRIPTION = t => STYLES[t];

  /* ---------- Trois ans plus tard ---------- */
  function retrospective(S) {
    for (const x of S.journal.filter(x => S.yr - x.yr === 3)) {
      const de = i => i == null ? null : S.P[i], a = de(x.recu), b = de(x.donne);
      if (!a && !b) continue;
      const val = p => !p || p.t === -2 ? 0 : Eng.ovr(p), ecart = val(a) - val(b);
      const etat = p => p.t === -2 ? `${nom(p)} a pris sa retraite` : `${nom(p)} a une cote de ${Eng.ovr(p)} à ${p.age} ans${p.t >= 0 ? `, chez ${ville(S, p.t)}` : ''}`;
      const verdict = ecart >= 4 ? `${ville(S, S.me)} a gagné cet échange` : ecart <= -4 ? `${ville(S, x.de)} rit encore` : 'Personne n’a vraiment gagné';
      Presse.publier(S, { genre: 'Rétrospective', titre: `Trois ans plus tard : ${verdict}`, corps: [`Retour sur la transaction de ${2025 + x.yr}-${String(26 + x.yr).slice(-2)} avec ${ville(S, x.de)}.`,
        `Reçu : ${[a && etat(a), x.cl].filter(Boolean).join(' ; ') || 'rien'}.`, `Cédé : ${[b && etat(b), x.cm].filter(Boolean).join(' ; ') || 'rien'}.`] });
    }
  }

  /* ---------- Offres hostiles ---------- */
  // Compensation selon le salaire offert : les rondes à céder
  const compensation = sal => sal < 1500 ? [] : sal < 4500 ? [2] : sal < 6800 ? [1, 3] : sal < 9200 ? [1, 2, 3] : [1, 1, 2, 3];
  function choixRequis(S, t, sal) {
    const dispo = [...D.choixDe(S, t)], pris = [];
    for (const r of compensation(sal)) { const k = dispo.findIndex(c => c.ronde === r); if (k < 0) return null; pris.push(...dispo.splice(k, 1)); }
    return pris;
  }
  function signer(S, p, t, sal, an) { p.t = t; p.k = { sal, an, de: an, type: 'STD', cl: null, ret: [] }; delete p.rfaAn; }
  // Les autres DG visent mes agents libres avec restriction
  function viser(S) {
    assurer(S);
    S.hostiles = [];
    for (const p of Eng.roster(S, S.me)) {
      if (p.k.an !== 0 || C.autonome(p) || Eng.ovr(p) < 72 || R() > .3) continue;
      const sal = Math.round(C.marche(S, p) * (1.04 + R() * .12) / 25) * 25;
      const t = S.teams.map(x => x.id).filter(t => !Eng.humain(S, t) && C.espace(S, t) >= sal && choixRequis(S, t, sal)).sort(() => R() - .5)[0];
      if (t !== undefined) S.hostiles.push({ i: p.i, t, sal, an: ri(3, 5) });
    }
  }
  function repondre(S, i, egaler) {
    const o = S.hostiles.find(x => x.i === i);
    if (!o) return { ok: false, raison: 'Cette offre n’est plus là.' };
    const p = S.P[i];
    if (egaler) {
      if (C.espace(S, S.me) < o.sal) return { ok: false, raison: 'Tu n’as pas l’espace sous le plafond pour égaler.' };
      signer(S, p, S.me, o.sal, o.an);
    } else {
      (choixRequis(S, o.t, o.sal) || []).forEach(c => c.t = S.me);
      signer(S, p, o.t, o.sal, o.an);
    }
    S.hostiles = S.hostiles.filter(x => x !== o);
    Presse.note(S, egaler ? `Offre hostile égalée : ${nom(p)} reste.` : `${nom(p)} part pour ${ville(S, o.t)} après une offre hostile.`);
    return { ok: true };
  }
  // Mes cibles : les jeunes avec restriction qui viennent de signer chez les autres
  const cibles = S => S.P.filter(p => p.rfaAn === S.yr && p.t >= 0 && p.t !== S.me && Eng.ovr(p) >= 72).sort((a, b) => Eng.ovr(b) - Eng.ovr(a));
  const prixHostile = (S, p) => Math.round(C.marche(S, p) * 1.18 / 25) * 25;
  function offrir(S, i) {
    const p = S.P[i];
    if (S.ph !== 'intersaison' || p.rfaAn !== S.yr) return { ok: false, raison: 'Ce joueur ne peut pas recevoir d’offre hostile.' };
    const sal = prixHostile(S, p), t = p.t, pris = choixRequis(S, S.me, sal);
    if (C.espace(S, S.me) < sal) return { ok: false, raison: 'Pas assez d’espace sous le plafond.' };
    if (!pris) return { ok: false, raison: 'Il te manque les choix de compensation requis.' };
    delete p.rfaAn;
    if (C.espace(S, t) >= sal - C.coup(p) && R() < .6) { signer(S, p, t, sal, 4); Presse.note(S, `${ville(S, t)} égale ton offre hostile pour ${nom(p)}.`); return { ok: true, egale: true }; }
    pris.forEach(c => c.t = t);
    signer(S, p, S.me, sal, 4);
    (p.fil ||= []).push([`${2025 + S.yr}-${String(26 + S.yr).slice(-2)}`, `Passe à ${ville(S, S.me)} par une offre hostile`]);
    Presse.note(S, `Ton offre hostile passe : ${nom(p)} quitte ${ville(S, t)}.`);
    return { ok: true, egale: false };
  }

  /* ---------- Courbes de carrière ---------- */
  function courbes(S) {
    for (const p of S.P) {
      if (!p.virage) continue;
      if (p.t === S.me || (p.t >= 0 && Eng.ovr(p) >= 82)) Presse.note(S, p.virage > 0 ? `Éclosion : ${nom(p)} a franchi un palier pendant l’été.` : `${nom(p)} a perdu un pas : le déclin frappe plus tôt que prévu.`);
      delete p.virage;
    }
  }

  function intersaison(S) {
    assurer(S);
    S.dgs.forEach(g => g.rancune = Math.max(0, g.rancune - .02));
    retrospective(S); courbes(S); viser(S);
  }

  /* ---------- Ton poste ---------- */
  function verifier(S) {
    if (S.ligue) return false; // dans une ligue à plusieurs, personne ne change de club
    if (S.congedie) return true;
    const bas = S.confiance <= (S.yr === 1 ? 6 : 15); // la première saison, on te laisse une chance
    if (!bas || !((S.ph === 'season' && S.r >= 25) || S.ph === 'done')) return false;
    const clubs = Eng.table(S).map(x => x.t).filter(t => t !== S.me).slice(-2).reverse();
    S.congedie = { clubs, de: S.me };
    Presse.publier(S, { genre: 'Propriétaire', titre: `Congédié : ${ville(S, S.me)} change de directeur général`, corps: ['La patience du propriétaire est épuisée. Deux clubs du bas du classement pourraient t’appeler.'] });
    return true;
  }
  function accepter(S, t) {
    if (!S.congedie?.clubs.includes(t)) return false;
    (S.postes ||= []).push({ t: S.me, jusqua: S.yr });
    S.me = t; S.congedie = null;
    Object.assign(S, { confiance: 58, fans: 48, offres: [], promesses: [], suivis: [], mail: [], majeurs: [], indemnites: [], regain: 0, bal: [], hostiles: [], demandeAn: null, objAn: null });
    delete S.courrier;
    for (const p of Eng.roster(S, t)) { delete p.demande; p.moral = 68; }
    S.capitaine = Eng.roster(S, t).sort((a, b) => b.age + Eng.ovr(b) - a.age - Eng.ovr(a))[0].i;
    Presse.note(S, `Nouveau départ avec les ${S.teams[t].nick} de ${ville(S, t)}.`);
    return true;
  }
  return { STYLES, DESCRIPTION, assurer, siege, humeur, noter, retrospective, compensation, choixRequis, viser, repondre, cibles, prixHostile, offrir, courbes, intersaison, verifier, accepter };
})();
if (typeof module !== 'undefined') module.exports = Carriere;
