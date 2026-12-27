/* Le travail individuel des jeunes : l'entraîneur recommande quoi développer, tu acceptes, tu choisis autre chose
   ou tu laisses faire. Quarante jours plus tard, il te dit ce que ça a donné. Aucun accès à la page. */
const Travail = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const Fe = () => typeof Ferme !== 'undefined' ? Ferme : require('./farm.js');
  const Co = () => typeof Entraineurs !== 'undefined' ? Entraineurs : require('./coachs.js');
  const Cr = () => typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js');
  const DUREE = 40, MAX = 3, R = () => Math.random(), nom = p => `${p.f} ${p.l}`, borne = (x, a, b) => Math.max(a, Math.min(b, x));
  const NOMS = p => p.p === 'G' ? Eng.GK : Eng.SK;
  const org = S => Co().assurer(S) && [...Eng.roster(S, S.me), ...Fe().liste(S, S.me)];
  const encours = S => (S.labo || []).filter(x => x.yr === S.yr);
  // Un seul travail par joueur et par saison ; il faut encore avoir de la place pour grandir
  const fait = (S, i) => S.laboFait?.an === S.yr && S.laboFait.l.includes(i);
  const admissible = (S, p) => p.age <= 23 && (p.pot || 0) > Eng.ovr(p) && !(p.inj > 0) && !fait(S, p.i) && !encours(S).some(x => x.i === p.i);
  const jeunes = S => org(S).filter(p => admissible(S, p)).sort((a, b) => (b.pot - a.pot) || Eng.ovr(b) - Eng.ovr(a)).slice(0, 6);
  const ouvert = S => S.ph === 'season' && S.r >= 8 && S.r <= S.sched.length - 15;

  // Le conseil : la faiblesse qui lui coûte le plus à sa position. L'autre choix : pousser sa plus grande force
  function conseil(S, p) {
    const base = p.a.reduce((x, y) => x + y, 0) / p.a.length, gain = p.a.map((x, i) => Eng.ovr({ ...p, a: p.a.map((y, j) => j === i ? y + 10 : y) }) - Eng.ovr(p));
    const l = p.a.map((x, i) => ({ i, x, g: gain[i] })).filter(y => y.x < 19 && y.g > 0);
    if (l.length < 2) return null;
    const faible = l.slice().sort((a, b) => b.g * (base + 5 - b.x) - a.g * (base + 5 - a.x))[0], fort = l.filter(y => y !== faible).sort((a, b) => b.g * b.x - a.g * a.x)[0], n = NOMS(p);
    return { faible: faible.i, fort: fort.i, texte: faible.x < base - 1 ? `${n[faible.i]} : c’est ce qui le retient le plus à sa position.` : `${n[faible.i]} : il est déjà correct, et ça compte beaucoup à sa position.` };
  }
  const chance = (S, p, reco) => borne(.45 + (Co().notes(Co().coach(S)).dev - 10) * .03 + ((p.moral ?? 65) - 65) * .003 + (reco ? .1 : 0), .25, .85);
  function commencer(S, i, k) {
    const p = S.P[i], c = p && conseil(S, p);
    if (!ouvert(S)) return { ok: false, raison: 'Le travail individuel se fait en saison, du 8e match jusqu’à 15 matchs de la fin.' };
    if (encours(S).length >= MAX) return { ok: false, raison: `L’entraîneur peut suivre ${MAX} jeunes à la fois.` };
    if (!c || !org(S).includes(p) || !admissible(S, p) || ![c.faible, c.fort].includes(k)) return { ok: false, raison: 'Ce joueur ne peut pas commencer ce travail.' };
    S.labo = encours(S); S.labo.push({ i, k, yr: S.yr, d: S.d, vu: S.d, reco: k === c.faible });
    if (S.laboFait?.an !== S.yr) S.laboFait = { an: S.yr, l: [] };
    S.laboFait.l.push(i);
    return { ok: true, nom: NOMS(p)[k] };
  }
  const avis = (S, cle, suj, corps, i, plus) => Cr().avis(S, `labo:${cle}:${S.yr}:${i ?? ''}`, suj, corps, i, { dos: 'direction', de: Co().coach(S).nom, role: Co().titre(Co().coach(S)), ...plus });
  function finir(S, x, p) {
    const n = NOMS(p)[x.k], c = chance(S, p, x.reco), u = R(), avant = Eng.ovr(p), plus = u < c ? 2 : u < c + (1 - c) / 2 ? 1 : 0;
    p.a = p.a.map((y, j) => j === x.k ? Math.min(20, y + plus) : y);
    const cote = Eng.ovr(p) > avant ? ` Sa cote passe de ${avant} à ${Eng.ovr(p)}.` : '';
    avis(S, 'fin', plus === 2 ? `${p.l} : ça a payé` : plus ? `${p.l} : un petit progrès` : `${p.l} : ça n’a pas débloqué`, [`Quarante jours de travail avec ${nom(p)}. L’objectif : ${n.toLowerCase()}.`,
      plus === 2 ? `Le progrès est net. On le voit dans les matchs.${cote}` : plus ? `Il s’est amélioré un peu. Il a compris quoi faire, le reste viendra avec le temps.${cote}` : 'Il a tout donné, mais ça ne se voit pas encore. On réessaiera l’an prochain.'], p.i);
  }
  function jour(S) {
    if (S.labo?.length) S.labo = encours(S).filter(x => {
      const p = S.P[x.i];
      if (!org(S).includes(p)) return false;
      if (p.inj > 10) { avis(S, 'arret', `On arrête le travail de ${p.l}`, [`${nom(p)} est blessé. Sa guérison passe avant le reste.`], p.i); return false; }
      // Des heures de plus sur la glace : il récupère un peu moins
      p.c = borne((p.c ?? 100) - Math.min(5, S.d - x.vu) * .6, 0, 100); x.vu = S.d;
      if (S.d - x.d < DUREE) return true;
      finir(S, x, p); return false;
    });
    if (!ouvert(S) || encours(S).length >= MAX) return;
    const l = jeunes(S).filter(p => conseil(S, p)).slice(0, 3);
    if (l.length) avis(S, S.r < 42 ? 'plan1' : 'plan2', 'Quoi travailler avec nos jeunes', ['J’ai regardé jouer nos jeunes. Voici ce que je travaillerais avec eux :', ...l.map(p => `${nom(p)}. ${conseil(S, p).texte}`), 'Je peux en suivre trois à la fois, pendant quarante jours. C’est toi qui décides.'], undefined, { labo: true });
  }
  return { DUREE, MAX, NOMS, encours, jeunes, ouvert, conseil, chance, commencer, jour };
})();
if (typeof module !== 'undefined') module.exports = Travail;
