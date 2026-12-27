/* La vie de vestiaire : le souper des recrues, les accrochages, le trophée d'après-victoire, la barbe des séries,
   les voyages et les premières fois. Aucun accès à la page.
   Un seul moment attend ta réponse à la fois (S.vie.att) ; sans réponse, le capitaine s'en occupe.
   Le hasard vient de la date et du club : recharger la partie ne change pas la suite. */
const Vie = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const V = () => typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js');
  const Presse = () => typeof News !== 'undefined' ? News : require('./news.js');
  const Rec = () => typeof Recits !== 'undefined' ? Recits : require('./recits.js');
  const borne = x => Math.max(0, Math.min(100, x)), nom = p => `${p.f} ${p.l}`;
  const Fin = () => typeof Retraite !== 'undefined' ? Retraite : require('./retraite.js');
  const DELAI = 6, ECART = 12;

  /* ---------- Outils ---------- */
  function etat(S) {
    if (!S.vie || S.vie.an !== S.yr) S.vie = { an: S.yr, fait: {}, hist: [], tir: 0, tro: null, passe: S.vie?.tro ? { k: S.vie.tro.k } : S.vie?.passe };
    return S.vie;
  }
  function hasard(S) {
    const v = etat(S); v.tir++;
    let t = (S.yr * 7919 + S.d * 104729 + S.me * 1299709 + v.tir * 15485863 + (S.P[0]?.n || 0) * 31 + (S.ts || 0) % 1e6) >>> 0;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const parmi = (S, l) => l[Math.floor(hasard(S) * l.length)];
  // Une phrase ne revient pas avant que les autres de sa famille aient servi
  function dire(S, cle, liste) {
    const vus = (S.varies ||= {})['vie_' + cle] ||= [], libres = liste.map((x, i) => i).filter(i => !vus.includes(i)), i = libres.length ? parmi(S, libres) : 0;
    vus.push(i); while (vus.length >= liste.length) vus.shift();
    return liste[i];
  }
  const club = S => Eng.roster(S, S.me), sains = S => club(S).filter(p => !p.inj);
  const paire = (a, b) => a < b ? `${a}-${b}` : `${b}-${a}`;
  const lien = (S, a, b) => (S.liens ||= {})[paire(a, b)] ||= { f: 0, h: 0, yr: S.yr };
  const rapprocher = (S, a, b, n) => { const r = lien(S, a, b); r.f = Math.min(100, Math.max(r.f, 25) + n); r.h = Math.max(0, r.h - n); r.yr = S.yr; };
  const bouge = (p, d) => { p.moral = borne(V().moral(p) + d); };
  const tous = (S, d) => club(S).forEach(p => bouge(p, d));
  const groupe = S => { const l = club(S); return Math.round(l.reduce((s, p) => s + V().moral(p), 0) / (l.length || 1)); };
  const annee = S => `${2025 + S.yr}-${String(26 + S.yr).slice(-2)}`;
  const date = (S, d = S.d) => new Date(Date.UTC(2025 + S.yr, 9, 2 + d)).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', timeZone: 'UTC' }).replace(/^1 /, '1er ');
  const souvenir = (S, p, texte) => { (p.fil ||= []).push([annee(S), texte]); };
  const auClub = (S, x) => S.P[x].t === S.me;
  const matchsAvant = p => (p.car || []).reduce((s, c) => s + (c.s?.[0] || 0), 0), butsAvant = p => (p.car || []).reduce((s, c) => s + (c.s?.[1] || 0), 0);
  const recrue = p => p.age <= 24 && (p.sais || 0) <= 1 && matchsAvant(p) <= 25;
  const capitaine = S => S.P[S.capitaine]?.t === S.me ? S.P[S.capitaine] : club(S).sort((a, b) => V().leadership(b) - V().leadership(a))[0];
  const veterans = S => sains(S).filter(p => p.age >= 29).sort((a, b) => V().leadership(b) - V().leadership(a));
  const prochain = S => S.ph === 'season' || S.ph === 'playoffs' ? Eng.today(S).find(g => g.h === S.me || g.a === S.me) : null;
  const argent = n => `${String(Math.round(n / 100) * 100).replace(/\B(?=(\d{3})+$)/g, ' ')} $`;
  const reagir = (S, p, d, dit) => ({ i: p.i, d, dit: `«\u00a0${dit}\u00a0»` });

  /* ---------- Les moments à décider ---------- */
  const COSTUMES = ['en homard', 'en mariée', 'en poulet', 'en Elvis', 'en ballerine', 'en facteur', 'en pirate', 'en banane', 'en moine', 'en cowboy rose', 'en hot-dog', 'en fée des dents', 'en Père Noël', 'en chef cuisinier', 'en licorne', 'en gondolier'];
  const PLATS = ['Côte de bœuf', 'Homard', 'Plateau de fruits de mer', 'Steak vieilli 60 jours', 'Crabe royal', 'Filet mignon'], DESSERTS = ['Dessert, « pour la table »', 'Deuxième dessert, « par politesse »', 'Le gâteau commandé par erreur', 'Trois tournées de tiramisu', 'Une assiette de fromages que personne n’a touchée'];
  const M = {
    trophee: {
      titre: 'Le trophée du vestiaire', n: 'Le trophée',
      quand: S => S.ph === 'season' && S.r >= 1 && S.r <= 8 ? {} : null,
      sous: () => ['Un objet pour les soirs de victoire', 'Le dernier gagnant le remet à un coéquipier'],
      avis: S => [capitaine(S), 'ton capitaine', dire(S, 'tro', ['Ça prend un objet ridicule, sinon ça ne vaut rien. Les gars vont se battre pour l’avoir.', 'Chaque bonne équipe en a un. Choisis bien, on va le traîner jusqu’en juin.', 'L’an passé, dans mon ancien club, c’était un canard. On a perdu 50 matchs. Choisis mieux.', 'Il faut que ça paraisse bien en photo et que ça soit gênant à porter.'])],
      choix: () => Object.entries(OBJETS).map(([k, o]) => [k, o.n, o.t]),
      parDefaut: S => parmi(S, Object.keys(OBJETS)),
      regler(S, x, k) { const v = etat(S), o = OBJETS[k], p = capitaine(S); v.tro = { k, i: null, n: {} }; tous(S, 1);
        return { scene: `${o.scene} Le trophée attend maintenant sa première victoire.`, reactions: [reagir(S, p, 1, dire(S, 'trr', ['Parfait. C’est laid, c’est lourd, c’est nous autres.', 'Je le veux en premier.', 'Mes enfants vont me demander pourquoi papa porte ça.', 'Là, on a une raison de gagner.']))], change: [['Après chaque victoire', 'Le trophée change de mains. Tu suis le compte dans l’onglet Vestiaire.']] }; }
    },
    souper: {
      titre: 'Souper des recrues', n: 'Souper',
      quand(S) { const g = prochain(S), l = sains(S).filter(p => recrue(p) && p.s[0] >= 3); return S.ph === 'season' && S.r >= 9 && S.r <= 34 && g?.a === S.me && l.length ? { l: l.sort((a, b) => a.age - b.age).slice(0, 4).map(p => p.i), v: S.teams[g.h].city } : null; },
      cree(S, x) { const n = sains(S).length, plat = 260 * n + Math.floor(hasard(S) * 900), vin = 5200 + Math.floor(hasard(S) * 9800), des = 900 + Math.floor(hasard(S) * 1300), vet = veterans(S)[0] || capitaine(S);
        x.cos = x.l.map(() => dire(S, 'cos', COSTUMES)); x.fac = [[`${dire(S, 'plat', PLATS)} pour ${n}`, plat], [`Les bouteilles ${de(vet.l)}`, vin], [dire(S, 'des', DESSERTS), des]].map(([t, m]) => [t, Math.round(m / 100) * 100]); },
      sous: (S, x) => [`Ce soir, ${a(x.v)}`, x.l.length > 1 ? `${NB[x.l.length]} recrues, un resto choisi par les vétérans` : 'Une seule recrue, un resto choisi par les vétérans'],
      avis: (S, x) => [capitaine(S), 'ton capitaine', `${x.l.slice(0, 2).map((i, k) => `${S.P[i].l} ${k ? '' : 's’en vient '}${x.cos[k]}`).join(', ')}. ${dire(S, 'soa', ['La carte des vins fait douze pages. On te demande juste une affaire : tu nous laisses aller ?', 'On a réservé la salle du fond. Le proprio du resto a l’air content, trop content.', 'C’est la tradition. Moi, j’y ai goûté à ma première année, et je m’en souviens encore.', 'Ça va coûter cher à quelqu’un. Tu veux t’en mêler, ou tu dors sur tes deux oreilles ?', 'Personne ne sort avant minuit, mais tout le monde est à la pratique demain. Promis.'])}`],
      choix: (S, x) => [['amuse', 'Amusez-vous', x.l.length > 1 ? 'Le groupe adore. Un jeune à petit salaire pourrait la trouver moins drôle.' : 'Le groupe adore. Le jeune, lui, regarde les prix.'], ['plafond', 'Oui, mais on plafonne', 'Moins de vin, moins de souvenirs. Personne n’est fâché.'], ['carte', 'Glisser ta carte au serveur', 'Les recrues ne l’oublieront pas. Le propriétaire non plus.']],
      parDefaut: () => 'amuse', expire: (S, x) => !x.l.some(i => auClub(S, i)),
      regler(S, x, k) {
        const J = x.l.map(i => S.P[i]).filter(p => p.t === S.me), j = J[0] || sains(S)[0], vets = veterans(S), vet = vets[0] || capitaine(S), vet2 = vets[1] || vet, r = [], change = [], total = x.fac.reduce((s, f) => s + f[1], 0), seul = J.length < 2;
        const fete = dire(S, 'sos', [`${j.l} a chanté debout sur une chaise.`, `${j.l} a fait un discours de trois minutes sur l’honneur d’être là. Personne n’a rien compris, tout le monde a pleuré.`, `${j.l} a servi les vétérans toute la soirée, un linge sur le bras.`, `${j.l} a perdu à pile ou face, puis au deux de trois, puis au trois de cinq.`, `Le serveur a demandé un autographe à ${j.l}. Il croyait que c’était le chanteur.`, `${j.l} a raconté son pire rendez-vous. La table n’a pas fini son dessert.`]);
        let scene;
        if (k === 'amuse') { tous(S, 3); scene = `${fete} ${seul ? `Il a tendu sa carte en tremblant, puis le serveur est revenu : ${vet.l}${vet2 !== vet ? ` et ${vet2.l} avaient` : ' avait'} déjà tout payé.` : `L’addition a fini à ${argent(total)}. ${J[1].l} a tendu sa carte en tremblant, puis le serveur est revenu : ${vet.l} avait déjà réglé les deux tiers.`}`; J.forEach(p => bouge(p, 3)); r.push(reagir(S, j, 6, dire(S, 'soj', ['Ma mère a vu la photo. Je suis un homme mort.', 'Je n’ai jamais eu aussi honte. C’était la plus belle soirée de l’année.', 'J’ai compris la moitié des blagues. J’ai ri à toutes.', 'Je fais partie de la gang, on dirait.']))); if (vet !== j) r.push(reagir(S, vet, 3, dire(S, 'sov', ['À ma première année, c’est moi qui avais payé. Tout.', 'Il a tenu bon. J’aime ça.', 'J’ai mal à la tête, et j’assume.', 'On recommence l’an prochain. Avec d’autres.'])));
          const radin = J.slice(1).find(p => (p.k?.sal || 0) < 1100); if (radin) { bouge(radin, -5); r.push(reagir(S, radin, -2, dire(S, 'sor', ['Le costume, il faisait chaud là-dedans.', 'J’ai regardé mon compte de banque ce matin. Mauvaise idée.', 'C’était drôle. Pour les autres.']))); }
          if (hasard(S) < .2) { club(S).forEach(p => p.c = Math.max(40, p.c - 5)); change.push(['La pratique du lendemain', 'Les jambes étaient lourdes. L’entraîneur a compris sans poser de question.']); } }
        else if (k === 'plafond') { tous(S, 1); scene = `${fete} Personne n’a commandé la bouteille à quatre chiffres, et tout le monde était couché à une heure raisonnable.`; r.push(reagir(S, j, 1, dire(S, 'sop', ['Correct. J’ai encore un compte de banque.', 'Une belle soirée tranquille.', 'Le costume, par contre, personne ne l’a plafonné.']))); if (vet !== j) r.push(reagir(S, vet, 0, dire(S, 'soq', ['Dans mon temps, il n’y avait pas de plafond.', 'C’est plus sage. C’est plus plate aussi.', 'Le patron surveille. C’est sa job.']))); }
        else { tous(S, 2); J.forEach(p => bouge(p, 5)); S.confiance = borne((S.confiance ?? 60) - 1); scene = `${fete} Au moment de payer, le serveur a secoué la tête : quelqu’un avait déjà laissé une carte. La tienne. ${argent(total)}, pourboire non compris.`; r.push(reagir(S, j, 7, dire(S, 'soc', ['Il a payé ? Lui ? Je vais bloquer des tirs avec mon visage.', 'Mon père m’a dit de te remercier. Moi aussi.', 'Je ne savais même pas que tu savais où on était.']))); change.push(['Le propriétaire', 'Il a vu passer la facture. Il a souri, mais il l’a vue.']); }
        if (vet !== j) { rapprocher(S, j.i, vet.i, 18); change.push([`${j.l} et ${vet.l}`, S.liens[paire(j.i, vet.i)].f >= 40 ? 'Un lien est né. Ils se cherchent sur la glace.' : 'Ils se parlent davantage depuis ce soir-là.']); }
        J.forEach(p => souvenir(S, p, `Souper des recrues, ${a(x.v)}. ${maj(x.cos[x.l.indexOf(p.i)])}.`));
        return { scene, reactions: r, change };
      }
    },
    voyage: {
      titre: 'Un voyage à deux', n: 'Voyage',
      quand(S) { const g = prochain(S); return S.ph === 'season' && S.r >= 36 && S.r <= 52 && g?.a === S.me ? { v: S.teams[g.h].city } : null; },
      sous: (S, x) => ['Deux matchs sur la route, un siège de plus par joueur', `Premier arrêt : ${x.v}`],
      avis: S => [capitaine(S), 'ton capitaine', dire(S, 'voa', ['Une fois par année, on emmène quelqu’un. Tu choisis qui. Attention, tout le monde a déjà appelé chez lui.', 'L’avion est réservé, les chambres aussi. Il manque juste les invités.', 'C’est le voyage que les gars attendent depuis octobre. Dis-nous qui on emmène.'])],
      choix: () => [['peres', 'Les pères', 'Ils vont critiquer l’avantage numérique. Leurs gars vont jouer debout.'], ['meres', 'Les mères', 'L’avion n’aura jamais été aussi propre. Attention aux albums photo.'], ['mentors', 'Les mentors d’enfance', 'Le premier entraîneur, l’oncle, la voisine qui conduisait à l’aréna.'], ['non', 'Pas cette année', 'On garde la tête au hockey. Quelques-uns vont être déçus.']],
      parDefaut: S => parmi(S, ['peres', 'meres']),
      regler(S, x, k) {
        if (k === 'non') { tous(S, -2); const p = capitaine(S); return { scene: 'L’avion est parti avec des sièges vides. Personne n’a rien dit, et c’était un peu ça le problème.', reactions: [reagir(S, p, -2, dire(S, 'von', ['Mon père avait déjà fait sa valise.', 'On comprend. On est déçus pareil.', 'L’an prochain, peut-être.']))], change: [] }; }
        const L = sains(S), p = parmi(S, L.filter(z => z.age <= 25)) || parmi(S, L), q = parmi(S, L.filter(z => z !== p)), qui = { peres: 'pères', meres: 'mères', mentors: 'mentors' }[k];
        tous(S, 3); bouge(p, 4); etat(S).voy = { d: S.d, k };
        const scene = { peres: dire(S, 'vop', [`Le père ${de(p.l)} a donné ses consignes au gardien pendant l’échauffement. Le gardien a hoché la tête.`, `Celui ${de(p.l)} a expliqué l’échec avant à tout l’avion, avec des salières.`, `Vingt-trois pères dans la même loge, et pas un seul d’accord sur le premier trio.`, `Le père ${de(p.l)} a gardé son vieux manteau d’entraîneur pour l’occasion. Il avait encore son sifflet.`]), meres: dire(S, 'vom', [`La mère ${de(p.l)} a montré les photos du bain à toute la rangée 12.`, `Elles ont fait les lits à l’hôtel. L’hôtel a envoyé un mot de remerciement.`, `La mère ${de(p.l)} a demandé à l’entraîneur pourquoi son garçon ne jouait pas plus. Devant tout le monde.`, `Elles ont crié plus fort que l’aréna au complet, et l’arbitre a entendu son nom.`]), mentors: dire(S, 'voe', [`${p.l} a emmené l’homme qui ouvrait l’aréna à cinq heures du matin. Il a pleuré à l’hymne national. Les deux ont pleuré.`, `La voisine qui conduisait ${p.l} aux pratiques a eu droit à un chandail à son nom.`, `Le premier entraîneur ${de(p.l)} avait encore la feuille de ses premières statistiques, pliée dans son portefeuille.`]) }[k];
        souvenir(S, p, `Voyage des ${qui}, ${a(x.v)}`);
        return { scene, reactions: [reagir(S, p, 7, dire(S, 'vor', ['Tout ce que j’ai commence là.', 'On n’a pas dormi. On a jasé toute la nuit.', 'Je ne l’avais jamais vu aussi fier.', 'Ça m’a rappelé pourquoi je joue.'])), reagir(S, q, 3, dire(S, 'voq', ['Il a mangé tout mon dessert, puis il m’a donné des conseils.', 'Ils se sont échangé leurs numéros. On est faits.', 'Le meilleur voyage de l’année, et de loin.']))], change: [['Au prochain match', 'Ils seront dans les gradins. Un but devant eux, ça ne s’oublie pas.']] };
      }
    },
    retraite: {
      titre: 'Deux jours en gang', n: 'Retraite',
      quand: S => S.ph === 'season' && S.r >= 56 && S.r <= 74 && S.gap >= 2 ? {} : null,
      sous: () => ['Un trou dans le calendrier', 'L’équipe part ensemble, loin de l’aréna'],
      avis: S => [{ l: '', f: Rec().coach(S.me) }, 'ton entraîneur', dire(S, 'rea', ['Ils se voient tous les jours, mais ils ne se regardent plus. Emmenons-les ailleurs.', 'La saison est longue. Deux jours sans rondelle, ça vaut parfois mieux que dix pratiques.', 'Choisis l’endroit. Moi, je m’occupe de l’autobus.'])],
      choix: () => [['chalet', 'Un chalet dans le bois', 'Le foyer, les raquettes, pas de réseau. Les trios se resserrent.'], ['peche', 'La pêche', 'Le silence règle bien des chicanes.'], ['golf', 'Le golf au soleil', 'On recharge les batteries.'], ['casino', 'Le casino', 'Le groupe va triper. Un portefeuille, moins.']],
      parDefaut: S => parmi(S, ['chalet', 'peche', 'golf']),
      regler(S, x, k) {
        const L = sains(S), p = parmi(S, L), q = parmi(S, L.filter(z => z !== p)), change = []; let scene, r;
        if (k === 'chalet') { tous(S, 2); (typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js')).roder(S, 3);
          scene = dire(S, 'rec', [`La panne d’électricité a duré toute la soirée. ${p.l} a sorti sa guitare. Il connaît deux chansons.`, `${p.l} a brûlé le souper. Tout le monde l’a mangé pareil, en mentant.`, `Le tournoi de hockey bottine a fini à minuit, sous la neige. Score inconnu, trois contestations.`, `${p.l} et ${q.l} se sont perdus en raquettes. On les a retrouvés à cent pieds du chalet.`]); change.push(['La chimie des trios', 'Elle monte d’un cran partout.']); r = ['On s’est parlé, pour vrai.', 'Pas de téléphone pendant deux jours. J’ai survécu.', 'Je connais maintenant le ronflement de chacun.']; }
        else if (k === 'peche') { tous(S, 1.5); let n = 0; const dans = new Set(club(S).map(z => z.i)); for (const [z, l] of Object.entries(S.liens || {})) { const [i, j] = z.split('-').map(Number); if (dans.has(i) && dans.has(j) && l.h >= 15) { l.h = Math.max(0, l.h - 25); n++; } }
          scene = dire(S, 'rep', [`${p.l} a sorti une truite grosse comme un doigt et a exigé une photo. ${q.l} jure qu’il a perdu un monstre.`, `Six heures dans une chaloupe avec ${q.l}, ça règle tout, dit ${p.l}. Ou ça règle un des deux.`, `Personne n’a rien pris, sauf ${p.l}, qui a pris un hameçon dans sa tuque.`]); change.push(['Les chicanes', n ? 'Elles ont perdu du mordant.' : 'Il n’y en avait pas à régler. Tant mieux.']); r = ['Le poisson était gros comme ça. Non, plus gros.', 'Le silence, ça fait du bien.', 'J’ai compris que je n’aime pas la pêche. Mais j’aime les gars.']; }
        else if (k === 'golf') { tous(S, 2); club(S).forEach(z => z.c = Math.min(100, z.c + 8)); scene = dire(S, 'reg', [`${p.l} a envoyé trois balles dans le même étang. À la quatrième, il a lancé le bâton. Il a mieux volé.`, `${q.l} s’est endormi au soleil avec une casquette sur le ventre. La marque est encore là.`, `${p.l} annonce un 84. Son quatuor parle plutôt d’un 97.`]); change.push(['La forme', 'Les jambes sont reposées.']); r = ['Le soleil, ça existe encore.', 'J’ai la peau brûlée et le moral au plafond.', 'Je préfère mon lancer du poignet à mon coup de départ.']; }
        else { tous(S, 4); bouge(p, -8); scene = dire(S, 'rek', [`${q.l} est reparti avec les jetons ${de(p.l)}. Et sa montre.`, `${p.l} avait un système infaillible. Il a failli en vingt minutes.`, `La table de blackjack a applaudi quand ${p.l} s’est enfin levé.`]); change.push([p.l, 'Il a promis de ne plus jamais jouer. Il l’avait promis l’an passé aussi.']); r = ['Une soirée de fou. On était tous là.', 'J’ai gagné de quoi payer le taxi.', 'Ce qui se passe là-bas reste là-bas.']; }
        rapprocher(S, p.i, q.i, 15);
        return { scene, reactions: [reagir(S, q, k === 'casino' ? 4 : 2, dire(S, 'rr' + k, r))], change };
      }
    },
    plateau: {
      titre: 'Un gros chiffre', n: 'Plateau',
      quand(S) { const p = sains(S).find(z => palier(z)); return p && (S.ph === 'season' || S.ph === 'playoffs') ? { i: p.i, n: palier(p) } : null; },
      sous: (S, x) => [`${x.n} matchs`, `${nom(S.P[x.i])}, ${S.P[x.i].age} ans, le même sac de hockey depuis le début`],
      avis: (S, x) => { const c = capitaine(S), z = c.i === x.i ? veterans(S).find(p => p.i !== x.i) || c : c; return [z, z.i === S.capitaine ? 'ton capitaine' : 'dans la chambre', dire(S, 'pla', [`${x.n} matchs, avec tout ce qu’il a bloqué. Faut souligner ça comme du monde.`, 'Il va dire qu’il ne veut rien. Il va mentir.', 'Sa famille est en ville. On fait quoi ?', 'Les jeunes ne réalisent pas ce que ça prend, jouer autant. Montrons-leur.'])]; },
      choix: () => [['baton', 'Un bâton en argent', 'Le cadeau classique, remis au centre de la glace avant le match.'], ['famille', 'Un voyage pour sa famille', 'Pour ceux qui ont gardé les enfants pendant tous ces matchs.'], ['souper', 'Un souper avec toute l’équipe', 'Des discours, des vieilles photos, des histoires à moitié vraies.']],
      parDefaut: () => 'baton', expire: (S, x) => !auClub(S, x.i),
      regler(S, x, k) {
        const p = S.P[x.i], q = parmi(S, sains(S).filter(z => z.i !== p.i)); (p.vie ||= {}).pl = x.n; let scene, change = [];
        if (k === 'baton') { bouge(p, 7); S.fans = borne((S.fans ?? 55) + 1); scene = dire(S, 'plb', [`La foule s’est levée avant même l’annonce. ${p.l} a soulevé le bâton d’argent, et le banc a frappé la bande jusqu’à la mise au jeu.`, `${p.l} a pris le bâton, puis le micro. Il a dit merci onze fois.`, `Ses enfants ont poussé le chariot jusqu’au centre de la glace. Le plus petit a lâché le bâton. Le bâton va bien.`]); change.push(['Les partisans', 'Ils ont aimé la cérémonie.']); }
        else if (k === 'famille') { bouge(p, 10); scene = dire(S, 'plf', [`${p.l} n’a rien dit pendant un long moment. Sa blonde a répondu à sa place.`, `L’enveloppe contenait quatre billets d’avion. ${p.l} a regardé ses filles, et la chambre a regardé ses patins.`, `« C’est elle qui a joué ${x.n} matchs », a dit ${p.l} en montrant sa femme.`]); }
        else { bouge(p, 5); tous(S, 2); if (q) rapprocher(S, p.i, q.i, 18); scene = dire(S, 'pls', [`Quelqu’un avait retrouvé sa photo de repêchage. La coupe de cheveux a eu droit à son propre discours.`, `${q?.l || 'Un jeune'} a fait une imitation ${de(p.l)} qui restera dans les annales.`, `Les histoires de vestiaire ont duré jusqu’à une heure du matin. Certaines étaient peut-être vraies.`]); change.push([`${p.l}${q ? ` et ${q.l}` : ''}`, 'Ils se sont rapprochés.']); }
        souvenir(S, p, `${x.n}e match dans la grande ligue, le ${date(S)}`);
        return { scene, reactions: [reagir(S, p, { baton: 7, famille: 10, souper: 7 }[k], dire(S, 'plr', ['Le premier, c’était hier. Je vous jure.', 'Merci. J’ai mal partout, mais merci.', 'J’en veux encore quelques-uns.', 'Je n’étais pas censé en jouer dix.']))], change };
      }
    },
    accrochage: {
      titre: 'Accrochage à l’entraînement', n: 'Accrochage', quand: () => null,
      sous: (S, x) => [`${S.P[x.a].l} contre ${S.P[x.b].l}`, x.s >= 3 ? `Après ${x.s} défaites de suite` : 'La chambre est à fleur de peau'],
      scene: (S, x) => dire(S, 'aco', [`${S.P[x.a].l} finit sa mise en échec sur ${S.P[x.b].l} au milieu d’un exercice. Les gants tombent. Le sifflet ne sert plus à rien.`, `Un coup de bâton de trop, un mot de trop. ${S.P[x.a].l} et ${S.P[x.b].l} roulent sur la glace pendant que les autres regardent.`, `${S.P[x.b].l} rit d’une passe ratée ${de(S.P[x.a].l)}. Mauvais moment. Il faut trois hommes pour les séparer.`, `Tout le monde a entendu ${S.P[x.a].l} crier après ${S.P[x.b].l}. Puis tout le monde a vu la suite.`, `Un exercice de un contre un, ça se fait à un contre un. ${S.P[x.a].l} et ${S.P[x.b].l} l’ont pris au pied de la lettre.`]),
      avis: S => [{ l: '', f: Rec().coach(S.me) }, 'ton entraîneur', dire(S, 'aca', ['Ça faisait une semaine que ça mijotait. Moi, je les laisserais se vider le cœur.', 'J’aime mieux ça que des gars qui s’en foutent. Mais il faut faire quelque chose.', 'Les autres regardent ce que tu vas faire. Pas ce que je vais faire, moi.', 'Je peux gérer la glace. Le reste, c’est ton bureau.'])],
      choix: () => [['laisser', 'Laisser faire', 'Ça peut crever l’abcès et réveiller l’équipe. Ou créer deux clans.'], ['asseoir', 'Les asseoir ensemble', 'Une rencontre à trois dans ton bureau. Plus long, plus sûr.'], ['trio', 'Les jumeler à l’entraînement', 'Une semaine côte à côte dans tous les exercices. Un vrai pari.'], ['pizza', 'Payer la pizza à tout le monde', 'On en rit. Le problème reste là.']],
      parDefaut: () => 'asseoir', expire: (S, x) => !auClub(S, x.a) || !auClub(S, x.b),
      regler(S, x, k) {
        const p = S.P[x.a], q = S.P[x.b], l = lien(S, p.i, q.i), de100 = hasard(S), r = [], change = []; let scene;
        const paix = (h, t) => { l.h = Math.min(l.h, h); change.push([`${p.l} et ${q.l}`, t]); }, pire = (n, t) => { l.h = Math.min(100, l.h + n); change.push([`${p.l} et ${q.l}`, t]); };
        if (k === 'laisser') { if (de100 < .55) { tous(S, 3); paix(10, 'C’est réglé, à leur manière.'); scene = dire(S, 'acl', [`Le lendemain, ${p.l} avait un œil au beurre noir et ${q.l} lui a apporté un café. La chambre a respiré.`, `Ils n’en ont plus jamais reparlé. Mais au match suivant, c’est ${q.l} qui a sauté dans la mêlée pour ${p.l}.`]); r.push(reagir(S, p, 3, dire(S, 'acp', ['Il cogne bien, le tabarnouche.', 'C’est fait. On passe à autre chose.']))); } else { tous(S, -3); pire(10, 'La rivalité s’est envenimée. Mieux vaut les séparer.'); scene = `Le silence a gagné la chambre, puis deux coins se sont formés. Celui ${de(p.l)}, et celui ${de(q.l)}.`; r.push(reagir(S, q, -3, dire(S, 'acq', ['Tant qu’il est là, je n’ai rien à dire.', 'Personne n’a rien fait. C’est noté.']))); } }
        else if (k === 'asseoir') { if (de100 < .8) { tous(S, 1); paix(20, 'Ils se respectent. C’est un début.'); scene = dire(S, 'acs', [`Dix minutes de silence, puis ${q.l} a commencé. Une heure plus tard, ils sont sortis en parlant de pêche.`, `${p.l} a parlé en premier. Il s’agissait de tout, sauf de l’exercice de mardi.`, `Tu as fermé la porte et posé deux cafés sur le bureau. Ils les ont bus froids, mais ils se sont parlé.`]); r.push(reagir(S, p, 1, dire(S, 'act', ['On n’ira pas en vacances ensemble. Mais ça va.', 'Il avait des raisons. Moi aussi.']))); } else { change.push([`${p.l} et ${q.l}`, 'Rien n’est réglé. Garde-les loin l’un de l’autre.']); scene = `Ils ont hoché la tête aux bons moments. Dans le corridor, ils sont partis chacun de leur côté.`; r.push(reagir(S, q, -1, 'J’ai dit ce qu’il voulait entendre.')); } }
        else if (k === 'trio') { if (de100 < .5) { tous(S, 2); l.h = 0; l.f = Math.max(l.f, 48); change.push([`${p.l} et ${q.l}`, 'Un vrai duo. Essaie-les ensemble.']); scene = dire(S, 'acj', [`Le lundi, pas un mot. Le mercredi, une passe. Le vendredi, ${p.l} a fini la phrase ${de(q.l)}.`, `À force de courir derrière la même rondelle, ils ont fini par courir ensemble.`]); r.push(reagir(S, q, 4, dire(S, 'acu', ['Finalement, il est drôle, le grand niaiseux.', 'On voyait la même game. On se l’était juste jamais dit.']))); } else { tous(S, -2); pire(15, 'Le pari n’a pas marché. C’est pire qu’avant.'); scene = `Trois jours. C’est ce que ça a pris avant la deuxième ronde. ${q.l} a quitté la glace en premier.`; r.push(reagir(S, p, -4, 'Plus jamais sur la même ligne. Jamais.')); } }
        else { tous(S, 2); l.h = Math.max(0, l.h - 10); change.push([`${p.l} et ${q.l}`, 'Ils ont mangé à deux tables différentes.']); scene = dire(S, 'acz', ['Quatorze pizzas, pas une croûte de reste. Tout le monde a ri, sauf deux.', 'Le livreur a demandé si c’était une fête. Personne n’a su quoi répondre.']); r.push(reagir(S, parmi(S, sains(S)), 2, dire(S, 'acy', ['De la pizza un mardi ? Battez-vous plus souvent.', 'Toute garnie. Le patron connaît son monde.']))); }
        return { scene, reactions: r, change };
      }
    },
    adieu: {
      titre: 'Avant le match', n: 'Son dernier match',
      quand: () => null, // ouvert par Retraite, le jour du dernier match à la maison
      expire: (S, x) => !auClub(S, x.i),
      sous: (S, x) => [nom(S.P[x.i]), `Nº ${S.P[x.i].n} · ${Fin().matchs(S.P[x.i])} matchs`],
      scene: S => dire(S, 'adi', ['Il est resté seul sur le banc une demi-heure avant tout le monde.', 'Il a lacé ses patins deux fois. La première était correcte.', 'Ses parents sont dans la section 112. Il a fait semblant de ne pas les voir.', 'Il a fait le tour du vestiaire et serré la main de chaque soigneur.']),
      avis: S => [capitaine(S), 'ton capitaine', dire(S, 'ada', ['Peu importe ce que tu choisis, les gars vont être derrière lui.', 'Fais-le bien. Les jeunes regardent comment on traite nos vieux.', 'Il va dire qu’il ne veut rien. Écoute-le pas.'])],
      choix: (S, x) => [['fete', 'Une cérémonie avant la mise au jeu', 'Plaît aux partisans et au vestiaire.'], ['match', 'Le faire commencer le match', `Plaît beaucoup à ${S.P[x.i].l}.`], ['rien', 'Rien de spécial, on joue pour gagner', `Déplaît à ${S.P[x.i].l} et aux vétérans.`]],
      parDefaut: () => 'match',
      regler(S, x, k) {
        const p = S.P[x.i], vieux = club(S).filter(q => q.age >= 31 && q !== p), change = []; let scene, d, dit;
        if (k === 'fete') { d = 6; bouge(p, d); tous(S, 3); S.fans = borne((S.fans ?? 55) + 4); dit = 'J’avais dit pas de discours. J’ai parlé six minutes.'; scene = dire(S, 'adf', ['Une vidéo, un bâton encadré, sa famille sur le tapis. L’ovation a duré plus longtemps que la cérémonie.', 'L’annonceur a dit son nom et n’a pas pu continuer. La foule a fini la phrase.']); change.push(['Les partisans', 'Ils se souviendront de cette soirée.']); souvenir(S, p, 'Une cérémonie avant son dernier match à la maison'); }
        else if (k === 'match') { d = 12; bouge(p, d); tous(S, 1); dit = 'L’hymne, la mise au jeu, la première présence. C’est tout ce que je voulais.'; scene = dire(S, 'adm', ['Il a été le dernier à quitter la ligne bleue après l’hymne. L’arbitre a attendu.', 'La foule s’est levée avant même la mise au jeu. Il a regardé ses patins.']); change.push(['Dans la chambre', 'Le groupe a aimé le geste.']); souvenir(S, p, 'Il a commencé son dernier match à la maison'); }
        else { d = -10; bouge(p, d); vieux.forEach(q => bouge(q, -4)); dit = 'On joue pour gagner. J’ai compris.'; scene = 'Il s’est habillé, il a joué, il est rentré. Quelqu’un a laissé une rondelle dans son casier, sans mot.'; change.push(['Les vétérans', 'Ils ont remarqué la façon dont on part d’ici.']); }
        return { scene, reactions: [reagir(S, p, d, dit)], change };
      }
    },
    golf: {
      titre: 'Le golf de fin de saison', n: 'Golf',
      quand: S => etat(S).fini ? {} : null,
      sous: () => ['Les casiers sont vidés', 'Une dernière journée ensemble avant l’été'],
      avis: S => [capitaine(S), 'ton capitaine', dire(S, 'goa', ['On joue au golf plus tôt qu’on voulait. Tant qu’à y être, faisons-le bien.', 'Dernière chance de voir tout le monde avant septembre. Tu viens jouer ?', 'Les voiturettes sont réservées. Personne n’a dit qu’on les rapporterait intactes.'])],
      choix: () => [['quatuors', 'Quatuors mêlés', 'Un vétéran, un jeune, deux gars qui ne se parlent jamais. Des liens pour l’an prochain.'], ['partisans', 'Avec les partisans', 'Une journée pour ceux qui ont payé leur billet jusqu’à la fin.'], ['bilan', 'Des rencontres à la place', 'Chacun son tour dans ton bureau. Utile, moins drôle.']],
      parDefaut: () => 'quatuors',
      regler(S, x, k) {
        const L = sains(S), p = parmi(S, L), q = parmi(S, L.filter(z => z !== p)), change = []; let scene;
        if (k === 'quatuors') { tous(S, 2); rapprocher(S, p.i, q.i, 22); scene = dire(S, 'goq', [`${p.l} a enfoncé une voiturette dans une trappe de sable. ${q.l} conduisait. Les versions divergent.`, `${q.l} a frappé le coup de l’année au 14e, dans la mauvaise direction.`, `Le quatuor ${de(p.l)} a rapporté une carte de 71. Elle a été refusée à l’unanimité.`]); change.push([`${p.l} et ${q.l}`, 'Ils passent une partie de l’été ensemble.']); }
        else if (k === 'partisans') { S.fans = borne((S.fans ?? 55) + 3); scene = dire(S, 'gof', [`Un garçon de neuf ans a battu ${p.l} au concours de coups roulés. ${p.l} a demandé une revanche.`, `${q.l} a signé des casquettes, des chandails et un plâtre.`, `Une abonnée depuis trente ans a fini sa ronde devant ${p.l}. Elle le lui a rappelé tout l’après-midi.`]); change.push(['Les partisans', 'Ils repartent avec le sourire, malgré tout.']); }
        else { S.confiance = borne((S.confiance ?? 60) + 1); scene = dire(S, 'gob', [`Vingt-deux rencontres, quinze minutes chacune. ${p.l} a parlé quarante minutes. ${q.l}, trente secondes.`, `Des promesses, des doutes, deux gars qui ont pleuré. Tu connais mieux ton équipe ce soir.`]); change.push(['Le propriétaire', 'Il apprécie le sérieux.']); }
        return { scene, reactions: [reagir(S, p, 2, dire(S, 'gor', ['Bon été, patron. On va revenir plus forts.', 'J’ai déjà hâte au camp. Presque.', 'Je pars demain. Je garde mon téléphone ouvert.', 'Le golf, c’est bien. En juillet, j’aurais mieux aimé.']))], change };
      }
    }
  };
  const NB = ['Zéro', 'Une', 'Deux', 'Trois', 'Quatre'], maj = t => t[0].toUpperCase() + t.slice(1);
  function de(x) { return (/^[aeiouhâàéèêîôûáíóúøöåä]/i.test(x) ? 'd’' : 'de ') + x; }
  function a(v) { return /^Caroline$/.test(v) ? 'en Caroline' : `à ${v}`; }
  function palier(p) { const n = matchsAvant(p) + p.s[0]; for (const z of [1000, 500]) if (n >= z && n <= z + 12 && (p.vie?.pl || 0) < z) return z; return 0; }

  /* ---------- Le trophée d'après-victoire ---------- */
  const OBJETS = {
    ceinture: { n: 'La ceinture de champion', le: 'La ceinture', t: 'Large comme une assiette, dorée comme un sapin.', scene: 'La ceinture est arrivée par la poste. Elle ne ferme sur personne.' },
    casque: { n: 'Le casque de chantier', le: 'Le casque', t: 'Pour celui qui a fait la sale besogne.', scene: 'Le casque vient du chantier derrière l’aréna. Le contremaître a gardé un chandail en échange.' },
    cape: { n: 'La cape', le: 'La cape', t: 'Rouge, avec un col doré. Impossible de garder son sérieux.', scene: 'La cape vient d’un magasin de déguisements. Il reste l’étiquette dans le cou.' },
    hache: { n: 'La hache', le: 'La hache', t: 'En mousse. Les assurances ont insisté.', scene: 'La hache est en mousse, mais personne n’ose la prendre à la légère.' }
  };
  const REMISES = ['Il a mangé une rondelle sur la jambe et il est revenu. Donnez-lui ça.', 'Il n’a pas arrêté de patiner. C’est à lui, point.', 'Il l’a cherché toute la semaine. Il l’a.', 'On sait tous à qui ça va ce soir.', 'Regardez-le pas de même, il va le porter dans l’autobus.', 'Il a gagné ses batailles, toutes ses batailles.', 'Je voulais le garder. Il a trop bien joué.', 'Pour l’ensemble de l’œuvre, et pour le lunch qu’il m’a payé.', 'C’est le genre de match que ses parents vont encadrer.', 'Personne d’autre. Même pas proche.'];
  function remettre(S, b) {
    const v = etat(S), t = v.tro; if (!t || !b) return;
    const k = b.h === S.me ? 0 : 1; if (b.s[k] <= b.s[1 - k]) return;
    const l = sains(S).filter(p => p.i !== t.i && p.nt?.d?.length).map(p => [p.nt.d.at(-1) + hasard(S) * 1.6, p]).sort((x, y) => y[0] - x[0]), p = l[0]?.[1]; if (!p) return;
    const but = b.go.filter(g => g[0] === k && g[3] === p.i).length, pas = b.go.filter(g => g[0] === k && (g[4] === p.i || g[5] === p.i)).length, adv = S.teams[k ? b.h : b.a].city, tirs = (b.sog[1 - k] || []).reduce((s, z) => s + (z || 0), 0), arrets = tirs - b.go.filter(g => g[0] !== k).length;
    const fait = p.p === 'G' ? `${arrets} arrêts contre ${adv}` : but || pas ? `${[but && `${but} but${but > 1 ? 's' : ''}`, pas && `${pas} passe${pas > 1 ? 's' : ''}`].filter(Boolean).join(' et ')} contre ${adv}` : dire(S, 'omb', ['Un match dans l’ombre, vu par toute la chambre,', 'Tout sur la glace, rien au pointage,', 'Des tirs bloqués et des bleus,', 'Le travail que personne ne filme,']) + ` contre ${adv}`;
    t.de = t.i != null && auClub(S, t.i) ? t.i : capitaine(S).i; if (t.de === p.i) t.de = null;
    t.i = p.i; t.fait = fait; t.mot = dire(S, 'rem', REMISES); t.d = S.d; t.n[p.i] = (t.n[p.i] || 0) + 1; bouge(p, 1);
  }

  /* ---------- La barbe des séries ---------- */
  const BARBES = [['Bûcheron', ['On ne lui voit plus la bouche.', 'Un oiseau a tourné autour.', 'Il a trouvé un morceau de barre tendre du match 3.']], ['Respectable', ['Sa blonde vote pour le rasoir.', 'Elle lui donne cinq ans de plus.', 'Il la peigne entre les périodes.']], ['Inégale', ['Belle à gauche. À droite, on prie.', 'Il y a un trou, et tout le monde le fixe.', 'De loin, ça passe.']], ['Onze poils', ['Il les a comptés. Tout le monde les a comptés.', 'Sa mère trouve ça beau.', 'Il a demandé du temps supplémentaire.']]];
  function enVie(S) { if (S.ph !== 'playoffs' || !S.po) return null; const l = S.po.flat().filter(s => s.a === S.me || s.b === S.me), s = l.at(-1); return s && s.w[s.a === S.me ? 1 : 0] < 4 ? l.length : null; }
  function barbe(S) {
    const ronde = enVie(S); if (!ronde) return null;
    const cote = p => Math.min(3, Math.max(0, (p.age >= 31 ? 0 : p.age >= 26 ? 1 : p.age >= 22 ? 2 : 3) + ((p.i * 7 + S.yr) % 5 === 0 ? 1 : 0)));
    const l = club(S).map(p => [cote(p), p]).sort((x, y) => x[0] - y[0] || x[1].i - y[1].i), pris = [];
    for (let n = 0; n < 4; n++) { const x = l.filter(z => z[0] === n), z = x[(S.yr + n) % (x.length || 1)]; if (z) pris.push({ p: z[1], titre: BARBES[n][0], mot: BARBES[n][1][(S.yr + ronde + z[1].i) % 3], n }); }
    return { ronde, l: pris };
  }

  /* ---------- Surnoms et superstitions ---------- */
  const SURNOMS = [
    [p => p.p === 'G' && Eng.ovr(p) >= 78, ['Le Mur', 'La Grande Porte', 'Le Notaire']], [p => p.p !== 'G' && p.a[7] >= 15, ['Le Rouleau', 'Le Camion', 'La Tornade']], [p => p.p !== 'G' && p.a[4] >= 16, ['La Fusée', 'Le Courant d’air', 'La Flèche']],
    [p => p.p !== 'G' && p.a[1] >= 16, ['Le Professeur', 'Le Facteur', 'Le Chef d’orchestre']], [p => p.p !== 'G' && p.a[0] >= 16, ['Le Canon', 'Tonnerre', 'La Mitraille']], [p => p.p !== 'G' && p.a[9] >= 15, ['Le Paravent', 'Le Bouclier', 'La Clôture']],
    [p => p.age >= 34, ['Grand-papa', 'Le Doyen', 'Le Musée']], [p => p.age <= 20, ['Le Kid', 'La Garderie', 'Bébé']], [p => p.p !== 'G' && p.a[12] >= 15, ['Le Shérif', 'Le Huissier', 'La Grêle']], [() => true, ['Le Maire', 'Café', 'La Machine', 'Le Moteur', 'L’Horloge', 'Le Fantôme', 'Tuyau', 'Pantoufle', 'Le Concierge', 'Moustache', 'Biscuit', 'Le Voisin']]
  ];
  const SUPERSTITIONS = ['Il met toujours son patin gauche en premier. Une fois, il s’est trompé : il a tout enlevé.', 'Il mange le même spaghetti à 13 h 15, dans la même assiette.', 'Il ne marche jamais sur le logo du vestiaire. Il saute.', 'Il tape trois fois sur le cadre de porte, et une quatrième si l’adversaire est bon.', 'Il porte le même chandail de corps depuis le junior. On garde nos distances.', 'Il refuse de compter ses buts à voix haute.', 'Il doit être le dernier à sortir du vestiaire. Un autre aussi. C’est long.', 'Il parle à ses bâtons. Il jure qu’ils répondent.', 'Il refait ses rubans entre chaque période, même quand ils sont parfaits.', 'Il n’avale rien de rouge un jour de match.', 'Il appelle sa grand-mère avant chaque départ. Elle connaît les trios.', 'Il s’assoit toujours au même siège dans l’autobus. Un jeune l’a appris à ses dépens.', 'Il embrasse son poteau préféré après l’échauffement.', 'Il a gardé la même gomme pendant une séquence de sept victoires.', 'Il lace ses patins, les délace, puis les lace pour vrai.', 'Il jongle avec trois balles avant de s’habiller. S’il en échappe une, il recommence.'];
  function etiqueter(S) {
    const v = etat(S);
    if (S.ph !== 'season') return;
    if (S.r % 14 === 11 && v.sur !== S.r) { v.sur = S.r; const pris = new Set(club(S).map(p => p.vie?.n).filter(Boolean)), l = club(S).filter(p => !p.vie?.n && p.s[0] >= 8); if (l.length) { const p = parmi(S, l), n = SURNOMS.filter(([f]) => f(p)).slice(0, 2).flatMap(x => x[1]).filter(z => !pris.has(z)); if (n.length) { (p.vie ||= {}).n = parmi(S, n); Presse().note(S, dire(S, 'suo', [`Dans la chambre, plus personne n’appelle ${p.l} par son nom. C’est « ${p.vie.n} », maintenant.`, `${nom(p)} a un surnom : « ${p.vie.n} ». Il fait semblant de ne pas aimer ça.`, `Quelqu’un a écrit « ${p.vie.n} » au-dessus du casier ${de(p.l)}. C’est resté.`])); } } }
    if (S.r % 14 === 4 && v.sup !== S.r) { v.sup = S.r; const pris = new Set(S.P.map(p => p.vie?.u).filter(z => z != null)), l = club(S).filter(p => p.vie?.u == null && p.s[0] >= 3), n = SUPERSTITIONS.map((x, i) => i).filter(i => !pris.has(i)); if (l.length && n.length) (parmi(S, l).vie ||= {}).u = parmi(S, n); }
  }
  // Ce que la fiche raconte : surnom, manie, première rondelle
  const portrait = p => p.vie ? { surnom: p.vie.n || '', manie: p.vie.u != null ? SUPERSTITIONS[p.vie.u] || '' : '', but: p.vie.b || null } : null;

  /* ---------- Les premières fois ---------- */
  function premieres(S, b) {
    const k = b.h === S.me ? 0 : 1, adv = S.teams[k ? b.h : b.a].city, jour = S.d - (S.gap || 0), le = `le ${date(S, jour)}`;
    const neufs = club(S).filter(p => p.s[0] === 1 && !matchsAvant(p) && p.age <= (S.yr === 1 ? 21 : 26) && !p.vie?.m);
    for (const p of neufs) { (p.vie ||= {}).m = 1; bouge(p, 2); souvenir(S, p, `Premier match, contre ${adv}, ${le}. ${dire(S, 'solo', ['Les autres sont restés dans le tunnel : deux tours seul sur la glace, puis il est tombé sur la ligne bleue.', 'Un tour de glace en solo, sans casque, avec les yeux d’un enfant.', 'Seul sur la patinoire pendant une minute. Il a envoyé la main à ses parents.', 'Il a cru que le groupe le suivait. Il a fait trois tours avant de se retourner.', 'Tour solo, et une rondelle lancée dans le filet désert. La foule a compté le but.', 'Le banc a retenu tout le monde. Il a patiné seul, rouge comme une lumière de but.'])}`); }
    if (neufs.length) Presse().note(S, neufs.length > 1 ? `Premier match dans la grande ligue pour ${neufs.map(p => p.l).join(', ').replace(/, ([^,]*)$/, ' et $1')}. Le vestiaire les a laissés patiner seuls à l’échauffement.` : `Premier match dans la grande ligue pour ${nom(neufs[0])}. Le vestiaire l’a laissé patiner seul à l’échauffement.`);
    for (const g of [...b.go].sort((x, y) => x[1] - y[1] || x[2] - y[2])) { const p = S.P[g[3]]; if (g[0] !== k || p.t !== S.me || g[7] !== 1 || p.vie?.b || butsAvant(p) || !p.vie?.m) continue;
      const q = S.P[g[4]] || capitaine(S); (p.vie ||= {}).b = { d: date(S, jour), an: 2025 + S.yr + (jour > 90 ? 1 : 0), adv, par: q && q !== p ? q.l : '' }; bouge(p, 4); souvenir(S, p, `Premier but, contre ${adv}, ${le}`);
      Presse().note(S, dire(S, 'pbu', [`Premier but en carrière pour ${nom(p)}. ${p.vie.b.par ? `${p.vie.b.par} a récupéré la rondelle.` : 'La rondelle est à lui.'}`, `${nom(p)} a son premier but. La rondelle est déjà chez l’encadreur.`, `La rondelle du premier but ${de(p.l)} dort ce soir chez ses parents.`])); }
    const v = etat(S);
    if (v.voy && S.d - v.voy.d > 0) { const g = b.go.find(z => z[0] === k), p = g && S.P[g[3]], qui = { peres: 'son père', meres: 'sa mère', mentors: 'son mentor' }[v.voy.k]; delete v.voy; if (p) { bouge(p, 3); souvenir(S, p, `Un but devant ${qui}, contre ${adv}`); Presse().note(S, `${nom(p)} a marqué devant ${qui}. Il a pointé les gradins avant même de lever les bras.`); } }
  }

  /* ---------- Jour après jour ---------- */
  const libre = S => { const v = etat(S); return !v.att && !S.evt && (v.dern === undefined || S.d - v.dern >= ECART); };
  function ouvrir(S, cle, x) {
    const v = etat(S), m = M[cle]; x = { cle, d: S.d, ...x }; m.cree?.(S, x);
    const [t, s] = m.sous(S, x), av = m.avis(S, x);
    Object.assign(x, { t, s, avis: [`${av[0].f}${av[0].l ? ` ${av[0].l}` : ''}, ${av[1]}`, `«\u00a0${av[2]}\u00a0»`], ...(m.scene ? { scene: m.scene(S, x) } : {}) });
    v.att = x; v.dern = S.d; v.fait[cle] = (v.fait[cle] || 0) + 1;
    return x;
  }
  function decider(S, k, parCap) {
    const v = etat(S), x = v.att; if (!x) return null;
    const m = M[x.cle], c = m.choix(S, x).find(z => z[0] === k); if (!c) return null;
    const avant = groupe(S), r = m.regler(S, x, k), res = { cle: x.cle, titre: m.titre, choix: c[1], avant, apres: groupe(S), parCap: !!parCap, d: S.d, ...r };
    delete v.att; v.res = res; v.hist.unshift([S.d, m.titre, c[1], r.scene]); v.hist.length = Math.min(v.hist.length, 10);
    if (parCap) Presse().note(S, `${m.titre} : ${capitaine(S).l} s’en est occupé. ${r.scene}`);
    return res;
  }
  const laisser = S => { const x = etat(S).att; return x ? decider(S, M[x.cle].parDefaut(S, x), true) : null; };
  function jour(S, matchs, ph) {
    const v = etat(S), b = matchs?.find(z => z.h === S.me || z.a === S.me);
    if (b) { premieres(S, b); remettre(S, b); etiqueter(S); }
    // Sans réponse, le capitaine s'en occupe ; un joueur parti emporte l'affaire avec lui
    if (v.att) { const m = M[v.att.cle]; if (m.expire?.(S, v.att)) delete v.att; else if (S.d - v.att.d > DELAI || S.d < v.att.d) laisser(S); }
    if (S.ph === 'playoffs' && enVie(S) && !v.rasoir) { v.rasoir = 1; Presse().note(S, 'Les rasoirs sont rangés. Plus personne ne se rase tant que l’équipe est en vie.'); }
    const dehors = S.ph === 'done' || (S.ph === 'playoffs' && !enVie(S));
    if (dehors && !v.fini && S.champ !== S.me) { v.fini = 1; if (v.rasoir) Presse().note(S, 'Le lendemain de l’élimination, le barbier de l’aréna n’a pas soufflé de la journée.'); }
    if (v.fini && !v.att && !v.fait.golf) { ouvrir(S, 'golf', {}); return; }
    if (!libre(S) || !b) return;
    for (const cle of ['plateau', 'trophee', 'souper', 'voyage', 'retraite']) {
      if (cle !== 'plateau' && v.fait[cle]) continue;
      const x = M[cle].quand(S); if (!x) continue;
      // Un rendez-vous de saison ne tombe pas toujours au même match
      if (['souper', 'voyage', 'retraite'].includes(cle) && hasard(S) > .3) continue;
      ouvrir(S, cle, x); return;
    }
  }
  // Appelé par la chambre quand deux coéquipiers se prennent aux cheveux : faux si le moment n'est pas bon
  function accrochage(S, p, q, suite) { const v = etat(S); if (v.att || S.evt || S.ph !== 'season' || (v.dern !== undefined && S.d >= v.dern && S.d - v.dern < 5)) return false; ouvrir(S, 'accrochage', { a: p.i, b: q.i, s: suite }); return true; }

  const attend = S => { const x = S.vie?.an === S.yr ? S.vie.att : null; return x && !M[x.cle].expire?.(S, x) ? { ...x, titre: M[x.cle].titre, choix: M[x.cle].choix(S, x) } : null; };
  const trophee = S => { const t = S.vie?.an === S.yr ? S.vie.tro : null; return t ? { ...t, nom: OBJETS[t.k].le, compte: Object.entries(t.n).map(([i, n]) => [+i, n]).filter(([i]) => auClub(S, i)).sort((x, y) => y[1] - x[1]) } : null; };
  return { jour, attend, decider, laisser, accrochage, trophee, barbe, portrait, OBJETS, MOMENTS: M, ouvrir, etat, enVie, dire, rapprocher };
})();
if (typeof module !== 'undefined') module.exports = Vie;
