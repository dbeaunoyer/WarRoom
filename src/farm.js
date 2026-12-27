/* Club-école, ballottage et développement. Aucun accès à la page.
   Un joueur au club-école a t = -4 et `ferme` = son équipe. */
const Ferme = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const C = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
  const R = Math.random, ri = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = a => a[Math.floor(R() * a.length)];
  const MAX = 36, HABILLES = { F: 12, D: 6, G: 2 };


  const liste = (S, t) => S.P.filter(p => p.t === -4 && p.ferme === t);
  const nomClub = (S, t) => S.teams[t].ecole;

  /* Chaque équipe commence avec une dizaine de joueurs dans son club-école. */
  function assurer(S) {
    if (S.lah) return S;
    S.lah = { v: 0, d: 0, dp: 0 };
    const used = Eng.pris(S.P);
    for (const t of S.teams) for (const pos of ['C', 'C', 'AG', 'AD', 'AD', 'D', 'D', 'D', 'G', 'G']) {
      const p = Eng.newPlayer(S.P.length, -4, pos, 4.5 + R() * 3.5, used, new Set());
      p.ferme = t.id; p.age = ri(19, 27); p.sais = Math.max(0, p.age - 20);
      p.k = p.age <= 23 ? { ...C.entree(S, p), an: ri(1, 2) } : { sal: C.minimum(S.yr), an: ri(1, 2), type: 'STD', cl: null, ret: [] };
      S.P.push(p);
    }
    return S;
  }

  /* La profondeur d'une organisation : une vingtaine de contrats de la LNH au club-école, quelques
     contrats propres à la Ligue américaine et des espoirs dans le junior. Complétée à chaque saison. */
  const CIBLE = 19, CIBLE_AHL = 9, CIBLE_JUNIOR = 8;
  // Les autres clubs portent une profondeur plus petite, pour garder la sauvegarde légère
  const AUTRES = [11, 4, 4];
  const POSTES = ['C', 'AG', 'AD', 'D', 'D', 'G', 'C', 'AG', 'AD', 'D'];
  function completer(S) {
    if (S.ph !== 'season' || S.org === S.yr) return false;
    S.org = S.yr;
    const D = typeof Repechage !== 'undefined' ? Repechage : require('./draft.js');
    // Les joueurs de profondeur sans contrat sont repris avant qu'on en crée de nouveaux
    const libres = S.P.filter(p => p.t === -1 && p.age <= 31 && Eng.ovr(p) < 62);
    const ajouter = (t, n, ahl) => {
      const repris = libres.pop();
      if (repris) { repris.t = -4; repris.ferme = t; repris.k = ahl ? { sal: C.minimum(S.yr), an: 1, type: 'AHL', cl: null, ret: [] } : { sal: C.minimum(S.yr), an: 1, type: 'STD', cl: null, ret: [] }; return; }
      const p = Eng.newPlayer(S.P.length, -4, POSTES[n % POSTES.length], (ahl ? 4 : 4.8) + R() * (ahl ? 2.4 : 3), Eng.pris(S.P), new Set());
      p.ferme = t; p.age = ri(20, ahl ? 31 : 27); p.sais = Math.max(0, p.age - 20);
      p.k = ahl ? { sal: C.minimum(S.yr), an: 1, type: 'AHL', cl: null, ret: [] } : p.age <= 23 ? { ...C.entree(S, p), an: ri(1, 3) } : { sal: C.minimum(S.yr), an: ri(1, 2), type: 'STD', cl: null, ret: [] };
      S.P.push(p);
    };
    // Les autres clubs ne gardent pas tout le monde : les moins bons en trop sont libérés
    for (const t of S.teams) if (!Eng.humain(S, t.id)) {
      const l = liste(S, t.id).filter(p => p.k.type !== 'AHL').sort((a, b) => Eng.ovr(b) - Eng.ovr(a));
      l.slice(AUTRES[0] + 6).forEach(p => p.t = -1);
      for (let n = C.contrats(S, t.id) - (C.MAX_CONTRATS - 4); n > 0; n--) { const p = liste(S, t.id).filter(p => p.k.type !== 'AHL').sort((a, b) => Eng.ovr(a) - Eng.ovr(b))[0]; if (!p) break; p.t = -1; }
      C.completer(S, t.id);
    }
    for (const t of S.teams) {
      const l = liste(S, t.id), ahl = l.filter(p => p.k.type === 'AHL').length;
      const [nLnh, nAhl, nJr] = Eng.humain(S, t.id) ? [CIBLE, CIBLE_AHL, CIBLE_JUNIOR] : AUTRES;
      for (let n = l.length - ahl; n < nLnh; n++) ajouter(t.id, n, false);
      for (let n = ahl; n < nAhl; n++) ajouter(t.id, n + 3, true);
      D.juniors(S, t.id, nJr);
    }
    // Ceux que personne n'a repris sortent du hockey
    for (const p of libres) p.t = -2;
    return true;
  }

  /* Rappel d'urgence : quand les blessures ne laissent plus assez de joueurs en santé à une position, un joueur monte
     même si la formation est pleine. Il redescend sans ballottage dès que l'urgence est passée. */
  const sains = (S, t, c, sauf) => Eng.roster(S, t).filter(x => x.i !== sauf && Eng.cat(x) === c && !Eng.absent(S, x)).length;
  const urgence = (S, p, t = S.me) => Eng.humain(S, t) && sains(S, t, Eng.cat(p), p.i) < HABILLES[Eng.cat(p)];
  function finUrgences(S, t = S.me) {
    for (const p of Eng.roster(S, t).filter(p => p.urg && !urgence(S, p, t))) {
      // Un junior rappelé d'urgence retourne toujours dans son équipe
      const prete = junior(S, p) && !Pa().juniorFini(S, p);
      if ((!prete && p.urg !== 2 && C.places(S, t) <= C.limiteEffectif(S)) || !renvoyer(S, p.i, t).ok) delete p.urg;
    }
  }
  /* Un joueur que personne n'a réclamé monte et descend librement, jusqu'à 10 matchs ou 30 jours avec le grand club. */
  const VV_MATCHS = 10, VV_JOURS = 30, joues = p => C.mj(p) + (p.s?.[0] || 0);
  const libre = p => p.vv && joues(p) - p.vv.m < VV_MATCHS && p.vv.j < VV_JOURS ? { matchs: VV_MATCHS - joues(p) + p.vv.m, jours: VV_JOURS - p.vv.j } : null;
  const ballottage = p => !p.urg && p.k.type !== 'AHL' && !libre(p) && C.ballottage(p);
  const Pa = () => typeof Parcours !== 'undefined' ? Parcours : require('./parcours.js');
  // Un joueur du junior canadien de 18 ou 19 ans : le grand club ou son équipe junior
  const junior = (S, p) => Pa().canadien(S, p);
  // Le club-école s'ouvre à 19 ans pour un choix de 1re ronde, et pour tous dès que leur saison junior est finie
  const premier19 = (S, p) => p.age === 19 && junior(S, p) && Pa().premiereRonde(S, p);
  const ecoleOk = (S, p) => !junior(S, p) || premier19(S, p) || Pa().juniorFini(S, p);
  // Sa saison junior se joue en ce moment : il ne peut pas en sortir
  const auJunior = (S, p) => p.t === -3 && S.ph === 'season' && (S.r > 0 || (p.jr === S.yr && !premier19(S, p))) && !Pa().juniorFini(S, p) && (p.jr === S.yr || junior(S, p) || Pa().universitaire(S, p));
  // Il passe au club-école : ses chiffres junior sont rangés, ceux du club-école repartent à zéro
  function versEcole(S, p, t) {
    if (junior(S, p) && Pa().juniorFini(S, p)) p.fj = S.yr;
    if (p.t === -3 && p.lah) { p.lj = p.lah; (p.js ||= {})[2025 + S.yr] = p.lah.slice(0, p.p === 'G' ? 4 : 3); delete p.lah; }
    p.t = -4; p.ferme = t; delete p.droits;
  }
  /* Ses saisons au club-école. p.lt : le club où il y joue ; p.lc : ses totaux au moment de changer de club-école ;
     p.ce : les saisons finies, [année, club, PJ, B, A] ou [année, club, PJ, V, tirs, buts] pour un gardien. */
  const moinsDe = (a, b) => a.map((x, k) => x - (b[k] || 0));
  function enCours(S, p) {
    const an = 2025 + S.yr, t = p.lt ?? (p.t === -4 ? p.ferme : undefined);
    if (p.t === -3 || t === undefined || !p.lah?.[0] || p.ce?.some(x => x[0] === an)) return [];
    let avant = []; const n = p.p === 'G' ? 4 : 3, l = [];
    for (const [t2, s] of [...(p.lc || []), [t, p.lah]]) { const d = moinsDe(s.slice(0, n), avant); if (d[0]) l.push([an, t2, ...d]); avant = s; }
    return l;
  }
  function noterSaison(S) { for (const p of S.P) { const l = enCours(S, p); if (l.length) (p.ce ||= []).push(...l); delete p.lt; delete p.lc; } }
  const saisons = (S, p) => [...(p.ce || []).map(x => [x, false]), ...enCours(S, p).map(x => [x, S.ph === 'season'])].map(([[an, t, ...s], encours]) => ({ an, t, s, encours }));
  /* La saison finie, ceux qui ont rejoint les pros après leur saison junior redeviennent des espoirs, sauf après 10 matchs avec le grand club */
  function finEssais(S) {
    noterSaison(S);
    for (const p of S.P) {
      if (p.fj !== S.yr) continue; delete p.fj;
      if (!(p.t >= 0 || p.t === -4) || (p.s?.[0] || 0) + (p.q?.[0] || 0) >= 10) { delete p.lj; continue; }
      const t = p.t >= 0 ? p.t : p.ferme; if (p.t >= 0) remplacer(S, t, p.i);
      p.t = -3; p.droits = t; delete p.ferme; delete p.urg; delete p.ir; delete p.papier; delete p.jr;
      delete p.lah; if (p.lj) p.lah = p.lj; delete p.lj;
      if (p.ato) { delete p.ato; delete p.k; }
    }
  }
  // Après la date limite : cinq rappels réguliers d'ici la fin du calendrier, sans compter les urgences
  const MAX_RAPPELS = 5, MAX_ICI = 4; // et quatre de ces rappelés à la fois avec le grand club
  const rappels = S => S.ph === 'season' && S.r >= Math.round(S.sched.length * .81) ? { faits: S.rapL?.yr === S.yr ? S.rapL.n : 0, max: MAX_RAPPELS, ici: Eng.roster(S, S.me).filter(p => p.rl === S.yr).length, maxIci: MAX_ICI } : null;
  /* Chaque jour : les séjours avancent, et un blessé rétabli reprend sa place s'il y en a une */
  function suivre(S) {
    // Un rappelé d'urgence cède sa place : il n'empêche jamais un blessé de revenir
    const attente = [], plein = () => C.places(S, S.me) - Eng.roster(S, S.me).filter(p => p.urg).length >= C.limiteEffectif(S);
    for (const p of Eng.roster(S, S.me)) {
      if (p.vv) { p.vv.j += Math.max(0, S.d - p.vv.d); p.vv.d = S.d; if (!libre(p)) delete p.vv; }
      if (p.inj >= C.IR_JOURS) p.ir = 1;
      else if (p.ir && !p.inj && !p.ltir) { if (!plein()) delete p.ir; else { if (p.ir !== 2) attente.push(p); p.ir = 2; } }
    }
    return attente;
  }
  // Retire un joueur des trios et des unités, et met le meilleur disponible à sa place
  function remplacer(S, t, i) {
    const L = S.teams[t].L, sort = S.P[i];
    for (const [groupe, unites] of [['F', L.F], ['D', L.D], ['G', [L.G]], ['PP', L.PP], ['PK', L.PK], ['SO', L.SO || []], ['SX', L.SX || []]]) {
      unites.forEach(u => u.forEach((x, j) => {
        if (x !== i) return;
        const pris = new Set(['PP', 'PK', 'SO', 'SX'].includes(groupe) ? u : [...L.F.flat(), ...L.D.flat(), ...L.G]);
        const c = ['PP', 'PK', 'SO', 'SX'].includes(groupe) ? (sort.p === 'D' ? 'D' : 'F') : Eng.cat(sort);
        const releve = Eng.roster(S, t).filter(p => Eng.cat(p) === c && !pris.has(p.i)).sort((a, b) => (a.inj > 0) - (b.inj > 0) || Eng.raw(b) - Eng.raw(a))[0];
        if (releve) u[j] = releve.i;
      }));
    }
  }
  const ouvert = S => S.ph === 'season' || S.ph === 'playoffs' || S.ph === 'intersaison';

  // Pourquoi on ne peut pas renvoyer ce joueur, ou null si c'est permis
  function empeche(S, i, t = S.me) {
    const p = S.P[i];
    if (!ouvert(S)) return 'Les mouvements sont gelés jusqu’à l’entre-saison.';
    if (p.t !== t) return 'Ce joueur n’est pas dans ton équipe.';
    if (p.k.cl === 'NMC') return 'Sa clause de non-mouvement l’empêche.';
    if (p.k.an === 0) return 'Règle d’abord son contrat.';
    if (p.ltir) return 'Il est sur la liste des blessés à long terme.';
    if (Eng.gel(S) && Eng.humain(S, t) && !p.urg && !S.retour?.rappels?.includes(i)) return 'Gel des Fêtes : aucun renvoi du 20 au 27 décembre.';
    if ((!junior(S, p) || Pa().juniorFini(S, p)) && liste(S, t).length >= MAX) return 'Le club-école est plein.';
    const c = Eng.cat(p), n = Eng.roster(S, t).filter(x => Eng.cat(x) === c).length, poste = { F: 'attaquants', D: 'défenseurs', G: 'gardiens' }[c];
    if (n <= HABILLES[c]) return `Il ne te reste que ${n} ${poste}, le minimum pour aligner une équipe est de ${HABILLES[c]}. Rappelle, signe ou échange d’abord.`;
    return null;
  }
  /* Envoie un joueur au club-école. Un joueur non exempté peut être réclamé au ballottage. */
  function renvoyer(S, i, t = S.me, essai = false, a19 = false) {
    const p = S.P[i], raison = empeche(S, i, t);
    if (raison) return { ok: false, raison };
    const c = Eng.cat(p);
    // Un espoir de 18 ou 19 ans retourne dans son équipe junior, avec son contrat, jusqu'à la fin de la saison
    if (a19 && !ecoleOk(S, p)) return { ok: false, raison: p.age < 19 ? 'À 18 ans, il joue avec toi ou dans son équipe junior.' : 'À 19 ans, seul un choix de 1re ronde peut aller au club-école.' };
    if (a19 && liste(S, t).length >= MAX) return { ok: false, raison: 'Le club-école est plein.' };
    delete p.rl;
    if (junior(S, p) && !a19 && !Pa().juniorFini(S, p)) {
      p.t = -3; p.droits = t; if (S.ph === 'season') p.jr = S.yr; delete p.urg; delete p.ir; remplacer(S, t, i); if (t === S.me) suivre(S);
      return { ok: true, junior: true };
    }
    const doit = ballottage(p);
    if (doit && !essai) {
      // Les équipes les moins bien classées ont la priorité
      for (const x of C.priorite(S)) {
        if (x === t) continue;
        const pareils = Eng.roster(S, x).filter(q => Eng.cat(q) === c), pire = Math.min(...pareils.map(q => Eng.ovr(q)));
        if (Eng.ovr(p) > pire + 2 && C.coup(p) <= C.espace(S, x) && Eng.roster(S, x).length < C.limiteEffectif(S) && R() < .6) {
          p.t = x; p.recl = 1; remplacer(S, t, i); S.teams[x].L = Eng.autoLines(S, x);
          return { ok: true, reclame: x };
        }
      }
    }
    versEcole(S, p, t); delete p.urg; delete p.ir; remplacer(S, t, i);
    if (Eng.humain(S, t)) {
      if (doit) p.vv = { m: joues(p), j: 0, d: S.d };
      if (S.ph === 'season' && S.r > 0) p.papier = 1;
      if (t === S.me) suivre(S);
    }
    return { ok: true };
  }
  function rappeler(S, i, t = S.me) {
    const p = S.P[i], non = raison => ({ ok: false, raison });
    if (!ouvert(S)) return non('Les mouvements sont gelés jusqu’à l’entre-saison.');
    if (p.t !== -4 || p.ferme !== t) return non('Ce joueur n’est pas dans ton club-école.');
    if (p.uni === S.yr && S.ph === 'playoffs') return non('Signé après la date limite, il ne peut pas jouer en séries cette année.');
    if (p.ato) return non('Il est à l’essai comme amateur : un essai ne permet pas de jouer avec le grand club.');
    const pleine = C.places(S, t) >= C.limiteEffectif(S), presse = urgence(S, p, t), quota = Eng.humain(S, t) ? rappels(S) : null;
    if (pleine && !presse) return non(`Formation pleine : ${C.places(S, t)} sur ${C.MAX_EFFECTIF}, sans compter les absences de ${C.IR_JOURS} jours et plus. Renvoie d’abord un joueur au club-école.`);
    if (p.papier && !presse) return non('Il vient de descendre : il doit jouer un match au club-école avant de remonter.');
    if (quota && !presse && quota.faits >= quota.max) return non(`Tes ${quota.max} rappels d’après la date limite sont faits. Seule une urgence permet d’en faire un autre.`);
    if (quota && !presse && quota.ici >= quota.maxIci) return non(`Tu as déjà ${quota.maxIci} joueurs rappelés depuis la date limite. Renvoie d’abord l’un d’eux.`);
    // Ce qu'il compte déjà au plafond comme joueur renvoyé est libéré
    // En urgence, un petit salaire (le minimum et 375 000 $) entre sans compter au plafond
    const cher = C.coup(p) - C.enfoui(S, p) > C.marge(S, t), exempte = cher && presse && C.coup(p) <= C.minimum(S.yr) + 375;
    if (cher && !exempte) return non('Pas assez d’espace sous le plafond.');
    // Un contrat de la Ligue américaine ne permet pas de jouer dans la LNH : il faut en signer un nouveau
    if (p.k.type === 'AHL') {
      if (C.contrats(S, t) >= C.MAX_CONTRATS) return non(`Tu as déjà ${C.MAX_CONTRATS} contrats : libères-en un d’abord.`);
      p.k = { sal: C.minimum(S.yr), an: 1, type: 'STD', cl: null, ret: [] };
    }
    if (quota && !presse) { S.rapL = { yr: S.yr, n: quota.faits + 1 }; p.rl = S.yr; }
    if (p.vv) p.vv.d = S.d;
    delete p.papier; p.t = t; if (exempte) p.urg = 2; else if (presse) p.urg = 1;
    const pris = new Set(Eng.roster(S, t).filter(x => x !== p).map(x => x.n));
    while (p.p !== 'G' && pris.has(p.n)) p.n = p.n >= 98 ? 2 : p.n + 1;
    return { ok: true };
  }

  /* Les mouvements automatiques. Le plan se prépare sur une copie de la partie, avec les vraies règles, sans rien changer.
     Chaque mouvement : { bas, haut, pourquoi, risques } ; `bloques` : ce qui aurait aidé, mais que les règles refusent. */
  const VISE = { F: 13, D: 7, G: 2 }, ECART = 3;
  function planifier(S0) {
    const S = JSON.parse(JSON.stringify(S0)), t = S.me, plan = [], bloques = [], vus = new Set();
    if (!ouvert(S)) return { plan, bloques, raison: 'Les mouvements sont gelés jusqu’à l’entre-saison.' };
    const attend = p => p.ir && !p.inj && !p.ltir, sain = p => attend(p) || !Eng.absent(S, p);
    const pros = c => Eng.roster(S, t).filter(p => Eng.cat(p) === c), forme = c => pros(c).filter(sain).length;
    const releve = c => liste(S, t).filter(p => Eng.cat(p) === c && !p.inj && !p.papier && !p.ato && p.k.an > 0 && !vus.has(p.i)).sort((a, b) => Eng.ovr(b) - Eng.ovr(a));
    const libere = p => C.coup(p) - C.enfoui(S, p), manquePlace = () => C.places(S, t) >= C.limiteEffectif(S);
    // Le moins bon qui peut descendre ; à cotes proches, plutôt un joueur exempté de ballottage
    const poids = p => Eng.ovr(p) + (junior(S, p) || ballottage(p) ? ECART : 0);
    // Il faut garder quatre centres en santé : un ailier ne prend pas la place du quatrième
    const centreRare = (p, haut) => p.p === 'C' && haut?.p !== 'C' && pros('F').filter(x => x.p === 'C' && sain(x)).length <= 4;
    const sortant = (c, reste, haut) => pros(c).filter(p => !centreRare(p, haut) && sain(p) && !C.surListe(p) && !vus.has(p.i) && !empeche(S, p.i) && forme(c) > reste).sort((a, b) => poids(a) - poids(b))[0];
    const risquesBas = p => junior(S, p) && !Pa().juniorFini(S, p) ? [{ quoi: 'junior', texte: `${p.f} ${p.l} retourne au junior jusqu’à la fin de la saison.` }] : ballottage(p) ? [{ quoi: 'ballottage', texte: `${p.f} ${p.l} doit passer au ballottage : une autre équipe peut le réclamer.` }] : [];
    const risquesHaut = p => {
      const l = [], q = rappels(S);
      if (q && !urgence(S, p, t)) l.push({ quoi: 'rappel', texte: `${p.f} ${p.l} utilise un de tes ${q.max} rappels d’après la date limite (${q.faits} déjà fait${q.faits > 1 ? 's' : ''}).` });
      if (p.k.type === 'AHL') l.push({ quoi: 'contrat', texte: `${p.f} ${p.l} a un contrat de la Ligue américaine : il faut lui donner un contrat du grand club d’un an.` });
      return l;
    };
    // Essaie un mouvement sur la copie ; bas et haut peuvent manquer
    function essayer(bas, haut, pourquoi) {
      const risques = [...(bas ? risquesBas(bas) : []), ...(haut ? risquesHaut(haut) : [])];
      if (haut) {
        const trou = libere(haut) - C.marge(S, t) - (bas ? libere(bas) : 0);
        if (trou > 0 && !urgence(S, haut, t)) { vus.add(haut.i); if (!bloques.some(x => x.quoi === 'plafond')) bloques.push({ i: haut.i, quoi: 'plafond', manque: trou }); return false; }
        if (haut.k.type === 'AHL' && C.contrats(S, t) >= C.MAX_CONTRATS) { vus.add(haut.i); return false; }
      }
      if (bas && !renvoyer(S, bas.i, t, true).ok) { vus.add(bas.i); return false; }
      if (haut) { const x = rappeler(S, haut.i, t); vus.add(haut.i); if (!x.ok) { bloques.push({ i: haut.i, quoi: 'regle', raison: x.raison }); haut = null; if (!bas) return false; } }
      if (bas) vus.add(bas.i);
      plan.push({ bas: bas ? bas.i : null, haut: haut ? haut.i : null, pourquoi, risques: haut ? risques : risques.filter(x => x.quoi === 'junior' || x.quoi === 'ballottage') });
      return true;
    }
    const pireEnTrop = () => ['F', 'D', 'G'].map(c => sortant(c, VISE[c])).filter(Boolean).sort((a, b) => poids(a) - poids(b))[0];
    // 1. Trop de joueurs, ou un blessé rétabli qui attend sa place
    for (let n = 0; n < 12; n++) {
      const retour = Eng.roster(S, t).find(attend), trop = C.places(S, t) - C.limiteEffectif(S);
      if (trop <= 0 && !(retour && trop === 0)) break;
      const bas = pireEnTrop(); if (!bas) break;
      essayer(bas, null, trop > 0 ? `Tu as plus de ${C.limiteEffectif(S)} joueurs.` : `Fait une place à ${retour.f} ${retour.l}, rétabli.`);
    }
    // 2. Trop de salaire : on descend le réserviste qui en libère le plus
    for (let n = 0; n < 8 && C.espace(S, t) < 0; n++) {
      const bas = ['F', 'D', 'G'].flatMap(c => forme(c) > VISE[c] ? pros(c) : []).filter(p => sain(p) && !vus.has(p.i) && !empeche(S, p.i) && libere(p) > 0).sort((a, b) => Eng.ovr(a) - Eng.ovr(b))[0];
      if (!bas) break; essayer(bas, null, 'Ta masse salariale dépasse le plafond.');
    }
    // 3. Pas assez de joueurs en santé à une position
    for (const c of ['G', 'D', 'F']) for (let n = 0; n < 8 && forme(c) < VISE[c]; n++) {
      const haut = releve(c)[0]; if (!haut) break;
      const bas = manquePlace() && !urgence(S, haut, t) ? pireEnTrop() : null;
      if (manquePlace() && !urgence(S, haut, t) && !bas) break;
      essayer(bas, haut, `Il te manque un ${{ F: 'attaquant', D: 'défenseur', G: 'gardien' }[c]} en santé.`);
    }
    // 4. Un meilleur joueur attend au club-école
    for (const c of ['G', 'D', 'F']) for (let n = 0; n < 6; n++) {
      const haut = releve(c)[0], bas = haut && sortant(c, HABILLES[c], haut);
      if (!haut || !bas || Eng.ovr(haut) < Eng.ovr(bas) + ECART) break;
      essayer(bas, haut, `${haut.l} a une cote de ${Eng.ovr(haut)}, contre ${Eng.ovr(bas)} pour ${bas.l}.`);
    }
    return { plan, bloques: bloques.slice(0, 3) };
  }
  // Applique les mouvements pour vrai. Le rappelé prend la place exacte de celui qui descend dans les trios et les unités.
  function appliquer(S, plan) {
    const faits = [];
    for (const m of plan) {
      const avant = JSON.stringify(S.teams[S.me].L), f = { bas: null, haut: null };
      if (m.bas !== null) { const x = renvoyer(S, m.bas); if (!x.ok) { faits.push({ refus: x.raison, i: m.bas }); continue; } f.bas = m.bas; f.junior = x.junior; f.reclame = x.reclame; }
      if (m.haut !== null) { const x = rappeler(S, m.haut); if (x.ok) f.haut = m.haut; else faits.push({ refus: x.raison, i: m.haut }); }
      if (f.bas !== null && f.haut !== null && Eng.cat(S.P[f.bas]) === Eng.cat(S.P[f.haut])) S.teams[S.me].L = JSON.parse(avant, (k, v) => v === f.bas ? f.haut : v);
      if (f.bas !== null || f.haut !== null) faits.push(f);
    }
    return faits;
  }

  /* Une journée de matchs pour les clubs-écoles : statistiques simplifiées. lah = [PJ, B, A] ou [PJ, V, tirs, buts] */
  // La place d'un joueur au club-école : les places de choix vont aux priorités du DG, puis aux meilleurs
  const PLACES = { F: [6, 6], D: [4, 2], G: [1, 1] };
  const roles = (S, t) => {
    const out = new Map(), r = liste(S, t).sort((a, b) => (b.prio ? 1 : 0) - (a.prio ? 1 : 0) || Eng.ovr(b) - Eng.ovr(a));
    for (const c of ['F', 'D', 'G']) r.filter(p => Eng.cat(p) === c).forEach((p, n) => out.set(p.i, n < PLACES[c][0] ? 'vedette' : n < PLACES[c][0] + PLACES[c][1] ? 'regulier' : 'reserve'));
    return out;
  };
  const ROLES = { vedette: 'premier rôle', regulier: 'régulier', reserve: 'réserviste' };
  const MAX_PRIO = 3;
  function prioriser(S, i) {
    const p = S.P[i];
    if (p.t !== -4 || p.ferme !== S.me) return { ok: false, raison: 'Ce joueur n’est pas à ton club-école.' };
    if (p.prio) delete p.prio;
    else if (liste(S, S.me).filter(x => x.prio).length >= MAX_PRIO) return { ok: false, raison: `${MAX_PRIO} priorités au plus.` };
    else p.prio = true;
    return { ok: true };
  }
  function jouer(S) {
    assurer(S);
    if (S.ph !== 'season') return;
    completer(S);
    (typeof Parcours !== 'undefined' ? Parcours : require('./parcours.js')).jour(S); // les espoirs encore au junior
    for (const t of S.teams) {
      const r = liste(S, t.id);
      if (!r.length) continue;
      const force = r.reduce((s, p) => s + Eng.ovr(p), 0) / r.length;
      const gagne = R() < Math.max(.2, Math.min(.8, .5 + (force - 62) * .02)), gardiens = r.filter(p => p.p === 'G').sort((a, b) => Eng.ovr(b) - Eng.ovr(a));
      Eng.chez(S, t.id, () => S.lah[gagne ? 'v' : R() < .2 ? 'dp' : 'd']++);
      const partant = gardiens.find(p => p.papier) || (gardiens.length ? gardiens[gardiens.length > 1 && R() < .35 ? 1 : 0] : null);
      const role = roles(S, t.id);
      for (const p of r) {
        p.lah ||= [0, 0, 0, 0];
        if (p.lt !== t.id) { if (p.lt !== undefined && p.lah[0]) (p.lc ||= []).push([p.lt, [...p.lah]]); p.lt = t.id; }
        if (p.p !== 'G' && role.get(p.i) === 'reserve' && !p.papier && R() < .6) continue;
        if (p.p === 'G') {
          if (p !== partant) continue;
          const tirs = ri(22, 36), buts = Math.max(0, Math.round(tirs * (.11 - (Eng.ovr(p) - 62) * .0016) + R() * 2 - 1));
          delete p.papier; p.lah[0]++; p.lah[1] += gagne ? 1 : 0; p.lah[2] += tirs; p.lah[3] += buts;
        } else {
          const rythme = Math.max(.08, .32 + (Eng.ovr(p) - 62) * .035) * (p.p === 'D' ? .7 : 1) * (role.get(p.i) === 'vedette' ? 1.2 : 1);
          delete p.papier; p.lah[0]++; p.lah[1] += R() < rythme * .4 ? 1 : 0; p.lah[2] += R() < rythme * .6 ? 1 : 0;
        }
      }
    }
  }
  return { junior, premier19, ecoleOk, auJunior, versEcole, finEssais, noterSaison, saisons, urgence, libre, rappels, suivre, finUrgences, roles, ROLES, MAX_PRIO, prioriser,  MAX, liste, nomClub, assurer, completer, ballottage, empeche, renvoyer, rappeler, remplacer, planifier, appliquer, jouer };
})();
if (typeof module !== 'undefined') module.exports = Ferme;
