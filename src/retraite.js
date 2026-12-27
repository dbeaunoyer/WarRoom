/* La fin de carrière : un vétéran t'en parle, ce qui le retient, la blessure de trop, le dernier match à la maison,
   la dernière chance de gagner la Coupe, le retour surprise, la relève du capitaine et le bilan de l'été.
   Aucun accès à la page. S.retr appartient au DG ; p.rt suit le joueur : { ann, hors, adj, conv, essai, fini, t, cap }.
   Le hasard vient de la date et du joueur : recharger la partie ne change pas la suite. */
const Retraite = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const C = () => typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
  const V = () => typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js');
  const Presse = () => typeof News !== 'undefined' ? News : require('./news.js');
  const Cour = () => typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js');
  const Tr = () => typeof Trade !== 'undefined' ? Trade : require('./trade.js');
  const K = () => typeof Entraineurs !== 'undefined' ? Entraineurs : require('./coachs.js');
  const Vi = () => typeof Vie !== 'undefined' ? Vie : require('./vie.js');
  const borne = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x)), nom = p => `${p.f} ${p.l}`;
  const de = n => /^[aeiouyhâàéèêëîïôöûü]/i.test(n) ? `d’${n}` : `de ${n}`;
  const LONGUE = 60, FINALE = 90, ECART = 9;

  /* ---------- Outils ---------- */
  function etat(S) { if (S.retr?.an !== S.yr) S.retr = { an: S.yr, dits: 0, ete: S.retr?.ete, staff: (S.retr?.staff || []).filter(x => x.yr >= S.yr - 1) }; return S.retr; }
  // Un nombre entre 0 et 1, toujours le même pour une personne, une saison et une question
  function jet(S, i, q) {
    let t = (S.yr * 7919 + i * 104729 + q * 1299709 + (S.P[0]?.n || 0) * 31 + (S.ts || 0) % 1e6) >>> 0;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const dire = (S, cle, l) => Presse().varie(S, 'rt_' + cle, l);
  const rt = p => p.rt ||= {};
  const club = S => Eng.roster(S, S.me);
  const bouge = (p, d) => { p.moral = borne(V().moral(p) + d); };
  const tous = (S, d) => club(S).forEach(p => bouge(p, d));
  const fans = (S, d) => { S.fans = borne((S.fans ?? 55) + d); };
  const rangDe = (S, t) => Eng.table(S).findIndex(x => x.t === t) + 1;
  const longues = p => (p.hb || []).filter(h => h.j >= LONGUE).length;
  // Une Coupe gagnée depuis le début de la partie
  const coupe = (S, p) => (S.hist || []).some(h => (p.car || []).some(c => +c.an.slice(0, 4) === 2025 + h.yr && c.t === h.ct));
  const passes = p => Math.max(C().mj(p), (p.car || []).reduce((s, c) => s + (c.s?.[0] || 0), 0)), matchs = p => passes(p) + (p.s?.[0] || 0);

  /* ---------- Ce qui le retient, ce qui le pousse à arrêter ---------- */
  // age : celui qu'il aura au camp suivant. Rend la chance d'arrêter, de 0 à 1, et les raisons.
  function bilan(S, p, age = p.age + 1) {
    const note = Eng.ovr(p), l = longues(p), m = V().moral(p), pour = [], contre = [];
    if (p.rt?.hors) return { x: 1, pour, contre: ['Le médecin ne croit pas à un retour'] };
    let x = age < 35 ? 0 : (age - 34) * .14;
    const pese = (d, liste, mot) => { x += d; liste.push(mot); };
    if (note >= 80) pese(-.16, pour, `Encore coté ${note}`); else if (note >= 75) pese(-.06, pour, `Encore coté ${note}`); else if (note < 69) pese(.1, contre, `Coté ${note}, il ralentit`);
    if (p.s?.[0] >= 10 && p.p !== 'G') { const min = Math.round(p.s[14] / p.s[0] / 60); if (min >= 15) pour.push(`${min} min par match`); else if (min < 11) contre.push(`Seulement ${min} min par match`); }
    if (coupe(S, p)) pese(.05, contre, 'Il a déjà sa Coupe'); else if (age >= 35) pour.push('Il court après la Coupe');
    if (p.k?.an > 1) pese(-.08, pour, 'Encore sous contrat après cette saison');
    if (p.p === 'G') pese(-.04, pour, 'Les gardiens durent plus longtemps');
    if (p.rt?.adj) pese(-p.rt.adj, p.rt.adj > 0 ? pour : contre, p.rt.adj > 0 ? 'Tu lui as dit que tu avais besoin de lui' : 'Il a senti qu’il n’était plus utile');
    if (age >= 35) contre.push(`${p.age} ans`);
    if (l) pese(Math.min(.24, l * .07), contre, l > 1 ? `${l} longues blessures` : 'Une longue blessure');
    if (m >= 75) pese(-.05, pour, 'Heureux dans la chambre'); else if (m < 45) pese(.08, contre, 'Moral bas');
    if (age >= 40) x = 1; else x = age < 35 ? 0 : borne(x, .03, .95);
    if (p.rt?.dec) { x = 0; pour.unshift('Il t’a dit qu’il revenait'); }
    if (p.rt?.ann) x = 1;
    return { x, pour, contre };
  }
  const chance = (S, p, age) => bilan(S, p, age).x;
  // La section de la fiche : seulement pour tes joueurs qui approchent de la fin
  function avenir(S, p) {
    if (p.t !== S.me || !p.k?.an && S.ph !== 'intersaison' || (p.age < 34 && !p.rt?.hors && !p.rt?.ann)) return null;
    const b = bilan(S, p), x = Math.round((1 - b.x) * 100);
    const mot = p.rt?.ann ? 'C’est sa dernière saison' : p.rt?.dec ? 'Il revient l’an prochain' : p.rt?.hors ? 'Il ne rejouera pas' : p.age >= 39 ? 'Il arrive au bout de la route' : x >= 65 ? 'Il veut continuer' : x >= 45 ? 'Il hésite' : 'Il penche pour la retraite';
    return { x: borne(x, 3, 97), mot, pour: b.pour, contre: b.contre, sur: !!(p.rt?.ann || p.rt?.hors) };
  }

  /* ---------- Les courriels ---------- */
  const ind = (plus, moins, gage) => ({ plus, moins, gage });
  // opts : [réponse, ce que ça change][]
  function ecrire(S, cle, genre, p, x, opts) {
    const m = Cour().poste(S, `rt:${S.yr}:${cle}`, { dos: 'direction', de: nom(p), role: 'Joueur', joueur: p.i, retr: genre, ...x, options: opts.map(o => [o[0], 0, '']), ind: opts.map(o => o[1]) });
    if (m) etat(S).dern = S.d;
    return m;
  }
  const calme = S => { const e = etat(S); return e.dern === undefined || S.d - e.dern >= ECART; };

  // 1. Il t'en parle
  function parler(S) {
    const e = etat(S); if (S.r < 34 + jet(S, 3, 20) * 12 || S.r > 70 || e.dits >= 3) return false;
    const p = club(S).filter(p => p.age >= 34 && !p.rt?.ann && !p.rt?.hors && p.rt?.dit !== S.yr && !p.inj && chance(S, p) >= .3).sort((a, b) => chance(S, b) - chance(S, a))[0];
    if (!p) return false;
    rt(p).dit = S.yr; e.dits++;
    if (p.age >= 39) {
      ecrire(S, `mot:${p.i}`, 'mot', p, { suj: 'C’est ma dernière', corps: dire(S, 'sur', [[`${p.age} ans. J’ai assez triché avec le temps. Cet été, j’arrête.`, 'Je voulais que tu l’apprennes de moi, pas du journal.'], ['J’ai fait le tour. Je finis la saison, puis je range mes patins.', 'Dis-moi juste comment tu veux qu’on fasse ça.']]) },
        [['Fais-nous une dernière saison spéciale.', ind('', '', 'Il l’annonce : le vestiaire et la ville se rallient')], ['Merci. On garde ça entre nous.', ind(`Plaît à ${p.l}`)]]);
      rt(p).adj = 0; return true;
    }
    const corps = dire(S, 'mot', [
      ['J’en ai parlé à la maison pendant le congé. Mon corps me le dit chaque matin.', 'J’ai pas encore décidé. Mais je voulais que tu le saches avant tout le monde.'],
      ['Mon plus vieux m’a demandé si j’allais être là pour sa fête, l’an prochain. J’ai pas su quoi répondre.', 'Je pense à la suite. Toi, tu me vois encore dans tes plans ?'],
      ['Les matchs, ça va. Ce sont les lendemains qui sont longs.', 'Je me demande si c’est ma dernière. J’aimerais savoir ce que tu en penses.'],
      ['Hier, un jeune m’a dit que son père avait mon affiche dans sa chambre. Ça fait réfléchir.', 'Je suis pas rendu là. Mais j’y pense.'],
      ['Je regardais le calendrier et j’ai compté les villes où je ne retournerai peut-être pas.', 'Rien de décidé. Je voulais t’en parler face à face, disons.'],
    ]);
    ecrire(S, `mot:${p.i}`, 'mot', p, { suj: dire(S, 'mots', ['Je pense que ça achève', 'La suite, pour moi', 'As-tu deux minutes ?', 'Un an de plus, ou pas']), corps },
      [['J’ai encore besoin de toi.', ind('Il pourrait revenir un an de plus')], ['Prends ton temps, on en reparle au printemps.', {}], ['Fais-nous une dernière saison spéciale.', ind('', '', 'Il l’annonce : le vestiaire et la ville se rallient')]]);
    return true;
  }
  // Au printemps, il te redonne des nouvelles : c'est décidé
  function decision(S) {
    if (S.r < 73) return false;
    const p = club(S).find(p => p.rt?.dit === S.yr && !p.rt.ann && !p.rt.dec && !p.rt.hors); if (!p) return false;
    const ok = jet(S, p.i, 19) >= chance(S, p), conv = p.rt.conv, e = etat(S);
    if (ok) { p.rt.dec = 1; bouge(p, 4); } else p.rt.ann = 1;
    e.dern = S.d;
    Cour().poste(S, `rt:${S.yr}:dec:${p.i}`, { dos: 'direction', de: nom(p), role: 'Joueur', joueur: p.i, suj: ok ? 'Je reviens' : 'C’est décidé', corps: ok
      ? dire(S, 'dec', [[conv ? 'Tu m’as dit que t’avais besoin de moi. J’ai fini par te croire.' : 'J’ai compté ce que ça me coûte et ce que ça m’apporte. Ça m’apporte encore plus.', 'Garde mon casier. Un an de plus.'], ['À la maison, ils ont voté. J’ai gagné trois à un.', 'Je serai au camp en septembre.'], ['Je pensais que j’étais fatigué. J’étais juste tanné de perdre mes mises en jeu.', 'Compte sur moi pour l’an prochain.']])
      : dire(S, 'fin', [[conv ? 'J’ai bien réfléchi à ce que tu m’as dit. Ça m’a fait plaisir. Mais c’est non.' : 'J’ai pris mon temps, comme tu me l’avais dit.', 'Je finis la saison et j’arrête.'], ['Ce matin, j’ai attaché mes patins et j’ai su que c’était la dernière année.', 'Pas de peine. Je voulais juste que tu sois le premier.'], ['Mon genou, mon dos, mon plus jeune. Ils sont tous d’accord entre eux.', 'Cet été, je range tout ça.']]) });
    return true;
  }
  // Il annonce sa dernière saison
  function annoncer(S, p) {
    Object.assign(rt(p), { ann: 1 }); tous(S, 3); fans(S, 3);
    Presse().publier(S, { genre: 'Retraite', titre: dire(S, 'annt', [`${p.l} : une dernière saison`, `${p.l} partira au printemps`, `Le dernier tour ${de(p.l)}`]), corps: [`${nom(p)}, ${p.age} ans, a annoncé à ses coéquipiers qu’il jouait sa dernière saison.`, dire(S, 'anna', ['Personne n’a parlé pendant un moment. Puis quelqu’un a frappé son bâton sur le plancher, et tout le monde a suivi.', 'Il l’a dit en trois phrases, debout devant son casier, puis il a demandé à quelle heure était l’entraînement.', 'Il a remercié les soigneurs avant les entraîneurs. Ça a fait rire tout le monde.']), `À ${S.teams[S.me].city}, chaque match à la maison vient de changer de couleur.`] });
  }

  /* ---------- 4. La blessure de trop ---------- */
  const risque = p => borne((.1 + Math.max(0, p.age - 33) * .1 + Math.max(0, longues(p) - 1) * .1 + (p.inj >= 180 ? .2 : 0)) * 100, 0, 80) / 100;
  function garder(p) { rt(p).hors = 1; p.rt.iw = p.iw; p.inj = Math.max(p.inj, 200); p.ltir = true; p.ltirS = true; delete p.bil; }
  function blessures(S) {
    for (const p of S.P) {
      if (!(p.inj >= FINALE) || p.age < 33 || p.t < 0 || !p.iw || p.rt?.hors || p.rt?.bl === S.yr + p.iw) continue;
      const moi = p.t === S.me; if (!moi && Eng.humain(S, p.t)) continue;
      if (moi && ((p.ifait || 0) < 4 || !calme(S))) continue;
      rt(p).bl = S.yr + p.iw;
      if (jet(S, p.i, 11) >= risque(p)) continue;
      if (!moi) {
        garder(p); p.rt.ann = 1;
        if (Eng.ovr(p) >= 78) Presse().publier(S, { genre: 'Retraite', titre: `La carrière ${de(p.l)} est terminée`, corps: [`${nom(p)}, ${p.age} ans, ne rejouera pas. Sa blessure (${p.iw}) est celle de trop.`, `${S.teams[p.t].city} le garde sur la liste des blessés jusqu’à la fin de la saison.`] });
        continue;
      }
      const n = longues(p);
      ecrire(S, `bless:${p.i}`, 'bless', p, { dos: 'medical', de: Cour().medecin(S), role: 'Médecin de l’équipe', suj: `${p.l} : la suite n’est pas certaine`,
        corps: [n > 1 ? `Diagnostic : ${p.iw}. C’est sa ${n}e longue blessure. À ${p.age} ans, je ne peux pas te promettre qu’il rejouera.` : `Diagnostic : ${p.iw}. À ${p.age} ans, je ne peux pas te promettre qu’il rejouera.`, dire(S, 'medr', ['Il n’est pas prêt à l’entendre de moi. C’est à toi de lui parler.', 'Il m’a demandé une date. Je n’en ai pas donné. Il attend ta visite.', 'Il parle déjà de son retour. Quelqu’un doit lui dire la vérité, et il te respecte.'])] },
        [['La liste des blessés, sans date de retour.', { note: `Son salaire ne bloque plus ton plafond, il reste sous contrat` }], ['Essaie un retour, on va t’attendre.', ind(`Plaît à ${p.l}`, 'Une chance sur quatre de revenir')], ['Ta santé d’abord. Accroche tes patins.', ind('', '', 'Sa carrière finit ici : il garde une place dans le club')]]);
      return true;
    }
    return false;
  }
  // La tentative de retour, le jour où il est guéri
  function essais(S) {
    for (const p of club(S)) {
      if (!p.rt?.essai || p.inj) continue;
      const iw = p.rt.essai; delete p.rt.essai;
      if (jet(S, p.i, 12) < .25) {
        bouge(p, 12); tous(S, 2); fans(S, 2);
        Presse().publier(S, { genre: 'Retour', titre: `Personne n’y croyait, sauf ${p.l}`, corps: [`${nom(p)} est de retour. À ${p.age} ans, après « ${iw} », les médecins lui donnaient une chance sur quatre.`, 'Il a fait son tour d’échauffement comme si de rien n’était. Le reste du groupe, non.'] });
      } else {
        p.inj = 120; p.iw = iw; (p.hb ||= []).unshift({ yr: S.yr, d: S.d, iw, j: 120 }); garder(p); p.rt.ann = 1; bouge(p, -6); tous(S, -1);
        Cour().poste(S, `rt:${S.yr}:rech:${p.i}`, { dos: 'medical', de: Cour().medecin(S), role: 'Médecin de l’équipe', joueur: p.i, suj: `${p.l} : c’est fini`, corps: ['Ça a lâché dès les premiers entraînements avec contact. Même endroit.', `Il a tout essayé, et il est en paix avec ça. ${p.l} arrêtera cet été. D’ici là, il reste sur la liste des blessés et son salaire ne bloque pas ton plafond.`] });
      }
      return true;
    }
    return false;
  }

  /* ---------- Une dernière chance de gagner la Coupe ---------- */
  const fenetre = S => { const l = Tr().limite(S); return Tr().ouvert(S) && !Eng.gel(S) && S.r >= l - 28 + jet(S, 4, 21) * 14 && S.r <= l - 6; };
  const affame = (S, p) => p.age >= 33 && p.k?.an === 1 && !p.k.prol && Eng.ovr(p) >= 72 && !p.inj && !p.rt?.hors && !p.rt?.ann && !coupe(S, p) && !p.sus;
  function derniereChance(S) {
    const e = etat(S); if (e.cp || !fenetre(S) || S.d - (e.cpd ?? -9) < 6) return false;
    e.cpd = S.d;
    const rang = rangDe(S, S.me);
    if (rang >= 20) {
      const p = club(S).filter(p => affame(S, p)).sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0]; if (!p) return false;
      e.cp = 1;
      ecrire(S, `coupe:${p.i}`, 'coupe', p, { suj: dire(S, 'cps', ['Une dernière chance', 'La Coupe', 'J’ai une demande difficile']), corps: dire(S, 'cp', [
        ['J’ai jamais soulevé la Coupe. À mon âge, je peux plus me dire que ce sera pour l’an prochain.', 'Je t’en voudrai pas si c’est non. Mais si un aspirant appelle, pense à moi.'],
        [`J’aime ${S.teams[S.me].city}. Mais on regarde tous les deux le même classement.`, 'J’aimerais finir ma carrière en jouant pour quelque chose, en juin.'], ['J’ai regardé la parade à la télévision l’an passé. J’ai fermé avant la fin.', 'Il me reste une chance, peut-être. Ici, cette année, ce sera pas ça. Tu le sais aussi bien que moi.'], ['Mon père garde une place vide sur sa cheminée depuis que j’ai douze ans.', 'Si tu peux m’envoyer dans un club qui va loin, je partirais sans rancune.']]) },
        [['D’accord, je te trouve un aspirant.', ind(`Plaît à ${p.l}`, '', 'Tu t’engages : il s’attend à partir avant la date limite')], ['J’ai besoin de toi ici.', ind('', `Déplaît beaucoup à ${p.l}`)], ['Finis ta carrière ici, on va te fêter.', ind('Plaît aux partisans', '', 'Il l’annonce : c’est sa dernière saison')]]);
      return true;
    }
    if (rang > 12) return false;
    // Un vétéran d'un club largué te choisit : son DG te l'offre pour un petit choix
    const T = Tr(), D = typeof Repechage !== 'undefined' ? Repechage : require('./draft.js'), bas = Eng.table(S).slice(-10).map(x => x.t).filter(t => !Eng.humain(S, t));
    const l = S.P.filter(p => bas.includes(p.t) && affame(S, p) && Eng.ovr(p) >= 73 && Eng.ovr(p) <= 84 && T.echangeable(S, p)).sort((a, b) => jet(S, a.i, 13) - jet(S, b.i, 13)).slice(0, 6);
    const ch = D.choixDe(S, S.me).sort((a, b) => D.valeur(S, a) - D.valeur(S, b));
    for (const p of l) {
      const n = ch.findIndex(c => T.evaluer(S, { t: p.t, miens: [], leurs: [p.i], cm: [c.id], cl: [], ret: {}, tiers: null }).accepte); if (n < 0) continue;
      e.cp = 1; e.dern = S.d;
      const o = { id: (S.nOffre = (S.nOffre || 0) + 1), de: p.t, veut: null, donne: p.i, cm: ch[Math.max(0, n - 1)].id, cl: null, fin: S.d + 6 }, Co = Cour(); (S.offres ||= []).push(o);
      Co.poste(S, `offre:${S.yr}:${o.id}`, { dos: 'echange', de: Co.nomDG(p.t, S), role: `${S.teams[p.t].city} ${S.teams[p.t].nick}`, eq: p.t, offre: o.id, termes: Co.termes(S, o), suj: `${p.l} veut courir la Coupe`, corps: [`${nom(p)} a ${p.age} ans et n’a jamais gagné. Il est venu me voir avec une courte liste de clubs. Le tien est en haut.`, 'Je lui dois bien ça. Je te le laisse à un prix d’ami, mais décide vite.'] });
      return true;
    }
    return false;
  }
  // La promesse de le placer, une fois la date limite passée ou l'échange fait
  function promesse(S) {
    const e = etat(S), i = e.prom; if (i == null) return;
    const p = S.P[i];
    if (p.t !== S.me) {
      delete e.prom; if (p.t < 0) return;
      const ok = rangDe(S, p.t) <= 14; tous(S, ok ? 2 : -1); if (ok) fans(S, 2); Eng.parole?.(S, p, ok);
      Cour().poste(S, `rt:${S.yr}:merci:${i}`, { dos: 'direction', de: nom(p), role: 'Ancien joueur', joueur: i, suj: ok ? 'Merci' : 'Pas ce que j’espérais', corps: ok ? [dire(S, 'mer', [`Mes valises sont faites. ${S.teams[p.t].city}, c’est une vraie chance.`, `Premier entraînement à ${S.teams[p.t].city} ce matin. On sent que ça joue pour vrai, ici.`]), 'T’étais pas obligé. Les gars ont vu ce que t’as fait.'] : [`${S.teams[p.t].city}, c’est pas vraiment un aspirant.`, 'Je vais jouer mon hockey. Mais on s’était pas compris.'] });
    } else if (!Tr().ouvert(S)) {
      delete e.prom; bouge(p, -15); tous(S, -2); Eng.parole?.(S, p, false);
      Cour().poste(S, `rt:${S.yr}:rate:${i}`, { dos: 'direction', de: nom(p), role: 'Joueur', joueur: i, suj: 'Je suis encore ici', corps: ['La date limite est passée. Tu m’avais dit que tu me trouverais un aspirant.', 'Je vais finir la saison. Demande-moi pas de sourire.'] });
    }
  }

  /* ---------- 3. Le dernier match à la maison ---------- */
  function adieu(S) {
    const V9 = Vi(), a = S.vie?.att, mien = r => (S.sched[r] || []).find(g => g[0] === S.me || g[1] === S.me);
    let der = S.sched.length - 1; while (der >= 0 && !(S.sched[der] || []).some(g => g[0] === S.me)) der--;
    if (a?.cle === 'adieu') { if (S.r > der) V9.laisser(S); return false; }
    const e = etat(S); if (e.adieu || S.r > der || S.r < der - 6) return false;
    for (let r = S.r; r < der; r++) if (mien(r)) return false;
    const p = club(S).filter(p => !p.rt?.hors && !p.inj && (p.rt?.ann || chance(S, p) >= .55)).sort((x, y) => (y.rt?.ann || 0) - (x.rt?.ann || 0) || matchs(y) - matchs(x))[0]; if (!p) return false;
    if (a) V9.laisser(S);
    e.adieu = 1; V9.ouvrir(S, 'adieu', { i: p.i, sur: !!p.rt?.ann });
    return true;
  }

  /* ---------- Le retour surprise ---------- */
  function retour(S) {
    const e = etat(S); if (e.ret || S.r < 42 + jet(S, 5, 22) * 14 || S.r > 64) return false;
    e.ret = 1; if (jet(S, 7, 14) > .4) return false;
    const l = S.P.filter(p => p.t === -2 && p.rt?.fini === S.yr && !p.rt.blesse && !p.retour && p.age <= 40 && Eng.ovr(p) >= 70 && passes(p) >= 400 && !(S.anciens || []).some(a => a.i === p.i && a.role) && !(S.chandails || []).some(x => x.i === p.i));
    const p = l.sort((a, b) => (b.rt.t === S.me) - (a.rt.t === S.me) || Eng.ovr(b) - Eng.ovr(a))[0]; if (!p) return false;
    const chez = p.rt.t === S.me;
    ecrire(S, `retour:${p.i}`, 'retour', p, { role: 'Retraité', suj: dire(S, 'rets', ['Je m’ennuie de la chambre', 'T’as encore une place ?', 'Une dernière danse']), corps: [chez ? dire(S, 'retm', ['Six mois de retraite. J’ai peint le cabanon deux fois.', 'Ma conjointe a trouvé une annonce d’emploi et l’a laissée sur la table. Je pense que c’est un message.', 'Je regarde tous tes matchs. Je crie après la télévision. Ça peut pas continuer.']) : dire(S, 'reta', [`J’ai arrêté l’été passé${S.teams[p.rt.t] ? ` à ${S.teams[p.rt.t].city}` : ''}. Je pensais que ça me manquerait moins.`, 'On se connaît pas beaucoup, mais j’ai toujours aimé jouer dans ton aréna.', 'J’ai essayé le golf, la pêche et le pain maison. Rien de tout ça ne se joue à cinq contre cinq.']), `${dire(S, 'retp', ['Je patine tous les matins, je suis en forme.', 'Je m’entraîne avec les jeunes du coin. Ils me ménagent pas.', 'Le médecin m’a passé au complet : tout est beau.'])} Salaire minimum, je viens aider jusqu’au printemps. ${p.p === 'G' ? 'Même comme réserviste.' : 'Même sur la quatrième ligne.'}`] },
      [['Reviens. Une dernière danse.', ind('Plaît aux partisans et au vestiaire', '', `Contrat d’un an au salaire minimum, coté environ ${Eng.ovr(p)}`)], ['Garde ce beau souvenir-là.', {}]]);
    return true;
  }
  function revenir(S, p) {
    const c = C();
    if (p.t !== -2) return { non: 'Il a changé d’idée.' };
    if (c.places(S, S.me) >= c.MAX_EFFECTIF) return { non: `Ta formation est pleine : ${c.MAX_EFFECTIF} joueurs. Libère une place, puis réponds-lui.` };
    if (c.contrats(S, S.me) >= c.MAX_CONTRATS) return { non: `Tu as déjà ${c.MAX_CONTRATS} contrats. Libère une place, puis réponds-lui.` };
    if (c.marge(S, S.me) < c.minimum(S.yr)) return { non: 'Tu n’as pas la place sous le plafond, même au salaire minimum.' };
    c.engager(S, p.i, S.me, c.minimum(S.yr), 1);
    Object.assign(p, { inj: 0, c: 80, fo: 0, moral: 88, demande: false, chim: 0, courbe: 'normale', hb: p.hb || [], s: p.s.map(() => 0), q: p.q.map(() => 0), rt: { ann: 1, dit: S.yr } }); p.retour = 1; delete p.retraiteVue; delete p.dern; delete p.eq; delete p.et;
    if (p.p !== 'G') p.a[4] = Math.max(1, p.a[4] - 1);
    const pris = new Set(club(S).filter(x => x !== p).map(x => x.n)); (S.chandails || []).forEach(x => pris.add(x.n)); if (pris.has(p.n)) for (let n = 98; n > 1; n--) if (!pris.has(n)) { p.n = n; break; }
    S.anciens = (S.anciens || []).filter(a => a.i !== p.i); S.candidats = (S.candidats || []).filter(i => i !== p.i);
    tous(S, 2); fans(S, 3);
    Presse().publier(S, { genre: 'Signature', titre: `${p.l} sort de sa retraite`, corps: [`${nom(p)}, ${p.age} ans, s’entend avec ${S.teams[S.me].city} jusqu’à la fin de la saison.`, 'Il s’entraînait seul depuis l’automne. Il a demandé un casier près de la porte.'] });
    return { mot: `« Je suis dans l’avion. » ${p.l} portera le ${p.n}. Place-le dans tes lignes.` };
  }

  /* ---------- Les entraîneurs-chefs ---------- */
  const BASE = 5e5;
  function ageChef(S, i) {
    const k = K().par(S, i), q = k.pid !== undefined ? (S.pers?.l || []).find(x => x.id === k.pid) : null; if (q) return q.age;
    if (k.ne) return S.yr - k.ne;
    let t = Math.imul(i + 17, 2654435761) >>> 0; t = (t ^ (t >>> 13)) >>> 0; return 40 + t % 23 + S.yr - 1;
  }
  function banc(S) {
    const e = etat(S), i = S.bancs?.[S.me]; if (e.banc || i === undefined || S.r < 48 || S.pers?.interim) return false;
    e.banc = 1; const age = ageChef(S, i); if (age < 64 || jet(S, BASE + i, 15) > (age >= 68 ? 1 : .4)) return false;
    e.chef = i; const n = K().par(S, i).nom;
    Cour().poste(S, `rt:${S.yr}:chef`, { dos: 'direction', de: n, role: K().titre(K().par(S, i)), suj: 'Ma dernière saison', corps: [`${age} ans, des milliers d’heures d’autobus et d’avion. Cet été, j’accroche mon sifflet.`, 'Je te le dis tôt pour que tu aies le temps de chercher. Tu verras les noms libres dans Équipe, Personnel.'] });
    Presse().note(S, `${n} dirige sa dernière saison derrière le banc.`);
    return true;
  }
  const PRENOMS = ['Rémi', 'Owen', 'Émilie', 'Tomas', 'Jonah', 'Félix', 'Grant', 'Karl', 'Dominic', 'Wes', 'Audrey', 'Petr', 'Nolan', 'Sébastien', 'Ingrid', 'Colby', 'Mathis', 'Leif'], FAMILLES = ['Castonguay', 'Radley', 'Garneau', 'Lindahl', 'Pruitt', 'Arsenault', 'Ellery', 'Mäntylä', 'Rancourt', 'Tolliver', 'Lessard', 'Vondra', 'Whitcombe', 'Beaulac', 'Nyquist-Roy', 'Farrow', 'Quesnel', 'Sandvik'];
  const MOTS = ['Des équipes gagnantes partout, dans le junior comme dans la ligue américaine.', 'Peu de mots, beaucoup de préparation.', 'La vidéo d’abord, l’émotion ensuite.', 'Une vraie confiance envers les jeunes.', 'La défensive avant tout.', 'Des trios qui changent souvent, et ça marche.', 'Exigence à l’entraînement, calme le soir du match.', 'Un hockey qui frappe.', 'Un système serré : deux buts suffisent.', 'La rondelle, tout le temps.'];
  // L'été : les entraîneurs qui s'arrêtent, avant que les bancs bougent
  function chefs(S) {
    const Ks = K(), e = etat(S), parti = i => { (S.chefsPartis ||= []).push(i); releve(S); };
    const noter = (i, t) => (e.staff ||= []).push({ yr: S.yr + 1, n: Ks.par(S, i).nom, age: ageChef(S, i), r: Ks.titre(Ks.par(S, i)).toLowerCase(), t });
    for (const t of S.teams) {
      const i = S.bancs[t.id]; if (t.id === S.me || Eng.humain(S, t.id)) continue;
      const age = ageChef(S, i); if (age < 65 || jet(S, BASE + i, 16) > (age >= 69 ? 1 : .35)) continue;
      noter(i, t.id); parti(i); const l = Ks.libres(S); if (!l.length) { S.chefsPartis.pop(); e.staff.pop(); continue; }
      const n = l[Math.floor(jet(S, BASE + i, 17) * l.length)]; Ks.changer(S, t.id, n); if (n >= 1000) Ks.par(S, n).libre = false;
    }
    for (const i of Ks.libres(S)) if (ageChef(S, i) >= 69 && Ks.libres(S).length > 6) { parti(i); if (S.pers?.chefs) S.pers.chefs = S.pers.chefs.filter(x => x !== i); }
    const i = e.chef; delete e.chef; if (i === undefined || i !== S.bancs[S.me] || S.pers?.interim) return;
    noter(i, S.me); parti(i);
    if (S.pers) { const c = (typeof Personnel !== 'undefined' ? Personnel : require('./personnel.js')).contratCoach(S); c.an = 1; }
    else { const l = Ks.libres(S); if (l.length) Ks.changer(S, S.me, l[0]); }
  }
  // Un nouveau nom sur le marché pour chaque départ
  function releve(S) {
    const n0 = (S.bancX ||= []).length, pris = new Set([...K().BANC, ...S.bancX].map(k => k.nom)), j = n => jet(S, n0 + 900, n), un = (n, l) => l[Math.floor(j(n) * l.length)], base = 9 + j(1) * 5;
    let nom9; for (let k = 0; k < 40 && (!nom9 || pris.has(nom9)); k++) nom9 = `${un(40 + k, PRENOMS)} ${un(90 + k, FAMILLES)}`;
    S.bancX.push({ nom: nom9, mot: un(9, MOTS), fore: un(2, ['eq', 'agr', 'trap']), style: un(3, ['ctrl', 'vol', 'dump']), ment: 1 + Math.floor(j(4) * 5), phys: 2 + Math.floor(j(5) * 4), patience: 1 + Math.floor(j(6) * 5), salaire: 1500 + Math.round(j(7) * 80) * 10, libre: true, ne: S.yr - 38 - Math.floor(j(8) * 12), notes: Object.fromEntries(['att', 'def', 'spe', 'dev', 'mot'].map((c, n) => [c, borne(Math.round(base + j(20 + n) * 6 - 3), 6, 19)])) });
  }
  // Un membre du personnel ou un dépisteur s'arrête ; yr : l'été concerné
  const partant = (S, yr, n, age, r) => { const e = S.retr ||= { an: S.yr, dits: 0 }; (e.staff ||= []).push({ yr, n, age, r, t: S.me }); };

  /* ---------- L'été, joueur par joueur (appelé par les contrats) ---------- */
  function arrete(S, p, R) {
    const r = p.rt;
    if (r?.hors) return r.ann || p.k.an === 0;
    return p.age >= 40 || (p.t === -1 && p.age >= 33) || (p.age >= 35 && R() < chance(S, p, p.age));
  }
  function partir(S, p, t) { const cap = S.capitaine === p.i || Object.values(S.bureaux || {}).some(b => b?.capitaine === p.i); p.rt = { fini: S.yr, t, ...(cap ? { cap: 1 } : {}), ...(p.rt?.hors ? { blesse: 1 } : {}) }; p.inj = 0; }
  // Il reste : on oublie ce qui ne valait que pour la saison finie
  function rester(S, p) {
    if (!p.rt) return;
    if (p.rt.hors) { p.inj = 300; p.iw ||= p.rt.iw; p.ltir = true; p.ltirS = true; return; }
    if (p.rt.conv && p.t >= 0) p.rt = { conv: 1, essai: p.rt.essai }; else p.rt = { essai: p.rt.essai };
    if (!p.rt.essai) delete p.rt.essai; if (!Object.keys(p.rt).length) delete p.rt;
  }
  // Le bilan, dans le bureau de chaque DG, une fois l'été ouvert
  function ete(S) {
    const e = etat(S), moi = S.P.filter(p => p.t === -2 && p.rt?.fini === S.yr && p.rt.t === S.me).map(p => p.i);
    const restes = club(S).filter(p => p.rt?.conv).map(p => p.i); restes.forEach(i => { delete S.P[i].rt.conv; if (!Object.keys(S.P[i].rt).length) delete S.P[i].rt; });
    const ligue = S.P.filter(p => p.t === -2 && p.rt?.fini === S.yr && p.rt.t >= 0 && p.rt.t !== S.me && passes(p) >= 400).sort((a, b) => passes(b) - passes(a)).slice(0, 6).map(p => p.i);
    e.ete = { yr: S.yr, moi, restes, ligue };
    const v = [...moi].sort((a, b) => passes(S.P[b]) - passes(S.P[a]))[0];
    if (v !== undefined) { const p = S.P[v], a = adieux(S, p); Presse().publier(S, { genre: 'Fin de carrière', titre: a.titre, corps: [a.texte, `« ${a.mot} »`, a.suite] }); }
    const c = moi.map(i => S.P[i]).find(p => p.rt.cap); if (c) succession(S, c);
  }
  function succession(S, c) {
    const l = club(S).filter(p => p.p !== 'G' && !p.rt?.hors && p.k?.an > 0), L = V().leadership, ami = p => { const k = c.i < p.i ? `${c.i}-${p.i}` : `${p.i}-${c.i}`; return (S.liens?.[k]?.f || 0) - (S.liens?.[k]?.h || 0); };
    const a = l.slice().sort((x, y) => L(y) + ami(y) * .25 - L(x) - ami(x) * .25)[0], b = l.filter(p => p !== a).sort((x, y) => L(y) - L(x))[0]; if (!a || !b) return;
    const m = ecrire(S, 'cap', 'cap', c, { role: 'Ancien capitaine', joueur: a.i, suj: 'Pour la suite', corps: [`Je laisse un C derrière moi. Si tu veux mon avis, donne-le à ${nom(a)}.`, L(a) >= 75 ? 'Les gars l’écoutent déjà. Il s’en rend juste pas compte.' : L(a) >= 60 ? 'Il parle pas fort, mais quand il parle, ça s’arrête de jaser.' : 'Il est pas prêt à cent pour cent. Moi non plus, je l’étais pas.', `Certains vont te parler ${de(b.l)}. C’est ta décision. Je voulais juste te le dire avant de vider mon casier.`] },
      [[`Le C va à ${a.l}.`, ind(`Plaît à ${a.l} et au vestiaire`)], [`Je préfère ${b.l}.`, ind(`Plaît à ${b.l}`, `Déplaît à ${a.l}`)], ['Le vestiaire votera.', ind('Plaît un peu au vestiaire')]]);
    if (m) { m.a = a.i; m.b = b.i; }
  }

  /* ---------- L'au revoir ---------- */
  function adieux(S, p) {
    const g = p.p === 'G', car = p.car || [], n = car.reduce((s, c) => s + (c.s?.[0] || 0), 0), som = k => car.reduce((s, c) => s + (c.s?.[k] || 0), 0), pts = c => (c.s?.[1] || 0) + (c.s?.[2] || 0);
    const ch = l => l[Math.floor(jet({ ...S, yr: p.rt?.fini || S.yr }, p.i, 18 + l.length) * l.length)], clubs = [...new Set(car.map(c => c.t))], best = g ? null : car.slice().sort((a, b) => pts(b) - pts(a))[0], debut = car[0]?.an;
    const mots = ['J’ai fait le tour. Je veux voir mes gars jouer, à leur tour.', 'Je ne m’ennuierai pas des bleus. Je vais m’ennuyer de l’autobus.', 'On ne quitte pas ça. Un matin, on n’y retourne pas, c’est tout.', 'J’ai été payé pour jouer dehors avec mes amis. Qui peut dire ça ?', 'Je pars sur mes deux jambes. Enfin, presque.'];
    const suites = ['Il veut coacher l’équipe de ses enfants. Il a promis de ne pas crier.', 'Il aimerait travailler avec les jeunes du club-école.', 'Il prend un an de congé. Sa famille parie sur deux mois.', 'Il a acheté une terre à bois. Il ne sait pas encore se servir d’une scie.', 'Il retourne aux études, dans la même classe que sa nièce.'];
    const total = passes(p);
    return { titre: ch([`${p.l} accroche ses patins`, `Le dernier chapitre ${de(p.l)}`, `${p.l} tire sa révérence`]), saisons: Math.max(p.sais || 0, new Set(car.map(c => c.an)).size), matchs: total, buts: g ? null : som(1), pts: g ? null : som(1) + som(2), depuis: total > n ? debut : null,
      texte: `${nom(p)} arrête à ${p.age} ans, après ${total} matchs${p.rt?.blesse ? '. Son corps a décidé avant lui.' : clubs.length > 1 && total <= n ? ` et ${clubs.length} chandails depuis ${debut}.` : '. ' + ch(['Il part comme il a joué : sans faire de bruit.', 'Il a rangé son casier lui-même, un tiroir à la fois.', 'Il a laissé une rondelle dans le casier du plus jeune.'])}`,
      mot: p.rt?.blesse ? ch(['J’aurais aimé choisir la date. Mais je n’ai rien à regretter.', 'Mon genou a voté. J’ai perdu.', 'J’ai eu plus que je demandais. Je vais bien.'].filter(x => x[4] !== 'g' || /genou/.test(p.rt?.iw || ''))) : ch(mots), suite: ch(suites),
      best: best && pts(best) ? { an: best.an, b: best.s[1], pts: pts(best), t: best.t } : null };
  }
  const bilanEte = S => S.retr?.ete?.yr === S.yr ? { ...S.retr.ete, staff: (S.retr.staff || []).filter(x => x.yr === S.yr) } : null;

  /* ---------- Tes réponses ---------- */
  function repondre(S, m, n) {
    const p = S.P[m.joueur], fin = (mot, x) => { m.etat = 'repondu'; m.reponse = m.options[n][0]; return m.suite = x ? mot : `« ${mot} »`; }, parti = m.retr !== 'retour' && m.retr !== 'cap' && p.t !== S.me;
    if (parti) return fin(`${p.l} n’est plus dans ton club.`, 1);
    if (m.retr === 'mot') {
      if (m.options.length === 2) { if (n === 0) { annoncer(S, p); return fin('Une tournée d’adieu, moi ? Bon. Si ça peut faire du bien au groupe.'); } rt(p).ann = 1; bouge(p, 5); return fin('Merci. J’aime mieux ça de même.'); }
      if (n === 0) { const ok = V().moral(p) >= 50; rt(p).adj = ok ? .28 : .1; rt(p).conv = 1; bouge(p, 5); return fin(ok ? 'Ça fait du bien à entendre. Laisse-moi en parler à la maison.' : 'C’est gentil. Mais c’est pas juste une question de besoin.'); }
      if (n === 1) return fin('Correct. Je te redis ça.');
      annoncer(S, p); return fin('Alors c’est décidé. On fait ça comme du monde.');
    }
    if (m.retr === 'bless') {
      if (n === 0) { garder(p); bouge(p, -4); return fin('Il a hoché la tête sans rien dire. Son nom va sur la liste des blessés, sans date.', 1); }
      if (n === 1) { rt(p).essai = p.iw || 'blessure'; bouge(p, 8); return fin('Tu le regretteras pas. Je suis au gym demain matin.'); }
      garder(p); p.rt.ann = 1; bouge(p, 6); tous(S, 1);
      Presse().publier(S, { genre: 'Retraite', titre: `${p.l} ne rejouera pas`, corps: [`${nom(p)}, ${p.age} ans, met fin à sa carrière à cause d’une blessure (${p.iw}).`, `Il reste avec le groupe jusqu’à l’été. ${S.teams[S.me].city} lui a promis une place après.`] });
      return fin('J’avais besoin que quelqu’un me le dise. Merci.');
    }
    if (m.retr === 'coupe') {
      if (n === 0) { etat(S).prom = p.i; bouge(p, 6); if (!(S.bloc ||= []).includes(p.i) && S.bloc.length < Tr().MAX_BLOC) { p.blocAn = S.yr; S.bloc.push(p.i); } return fin(`${p.l} est au bloc. Le marché ferme bientôt : tu as jusqu’à la date limite.`, 1); }
      if (n === 1) { bouge(p, -8); return fin('Je comprends. Ça veut pas dire que ça fait pas mal.'); }
      annoncer(S, p); return fin('Finir ici... Oui. C’est peut-être ça, la bonne façon.');
    }
    if (m.retr === 'retour') {
      if (n === 1) return fin('T’as sûrement raison. Je vais peindre la clôture.');
      const r = revenir(S, p); return r.non ? r.non : fin(r.mot, 1);
    }
    if (m.retr === 'cap') {
      const a = S.P[m.a], b = S.P[m.b], ici = x => x.t === S.me, vote = club(S).filter(x => x.p !== 'G' && !x.rt?.hors).sort((x, y) => V().leadership(y) - V().leadership(x))[0], x = n === 0 ? a : n === 1 ? b : vote;
      if (!x || !ici(x)) return fin('Il n’est plus dans ton club.', 1);
      S.capitaine = x.i; bouge(x, 8); if (n === 0) tous(S, 3); if (n === 1 && ici(a)) bouge(a, -6); if (n === 2) tous(S, 1);
      V().assurer(S); Presse().note(S, `${nom(x)} est le nouveau capitaine à ${S.teams[S.me].city}.`);
      return fin(n === 0 ? `Tu vas voir, il va grandir dans ce chandail-là. ${x.l} est ton capitaine.` : n === 1 ? `C’est toi le patron. ${x.l} est ton capitaine.` : `Le vestiaire a choisi ${x.l}.`, n === 2);
    }
    return null;
  }
  // Sans réponse dans les délais
  function echu(S, m) {
    const p = S.P[m.joueur];
    if (m.retr === 'bless' && p.t === S.me && p.inj && !p.rt?.hors) { garder(p); return 'L’équipe médicale a tranché : il reste sur la liste des blessés, sans date de retour.'; }
    if ((m.retr === 'mot' || m.retr === 'coupe') && p.t === S.me) { bouge(p, -5); if (m.retr === 'mot') rt(p).adj = -.05; return 'Sans réponse, il en tire ses conclusions.'; }
    if (m.retr === 'cap') return 'Le vestiaire a réglé ça entre lui.';
    return 'Il n’a pas attendu plus longtemps.';
  }

  /* ---------- Jour après jour, dans le bureau de chaque DG ---------- */
  function jour(S) {
    if (S.ph !== 'season') { if (S.vie?.att?.cle === 'adieu') Vi().laisser(S); return; }
    promesse(S);
    if (essais(S) || blessures(S) || adieu(S) || !calme(S)) return;
    decision(S) || derniereChance(S) || parler(S) || retour(S) || banc(S);
  }
  return { jour, avenir, bilan, chance, risque, arrete, partir, rester, ete, bilanEte, adieux, repondre, echu, chefs, ageChef, partant, coupe, matchs, passes, etat, garder };
})();
if (typeof module !== 'undefined') module.exports = Retraite;
