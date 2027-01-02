/* Fabriqué par outils/anglais.js à partir de src/chronique.js : ne pas modifier ici. */
/* La mémoire du club : carrières, meneurs de tous les temps, arbre des échanges,
   et les histoires des journalistes, qui partent des chiffres. Aucun accès à la page. */
const Chronique = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const C = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
  const R = Math.random, pick = a => a[Math.floor(R() * a.length)], ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const borne = x => Math.max(0, Math.min(100, x));
  const nom = p => `${p.f} ${p.l}`;
  const annee = yr => `${2025 + yr}-${String(26 + yr).slice(-2)}`;
  // Le niveau d'histoires : 0 faible, 1 réaliste, 2 élevé
  const DOSES = ['Low', 'Realistic', 'High'];
  const dose = S => S.dose ?? 1;

  /* ---------- Le passé d'une nouvelle ligue ---------- */
  const courbe = age => age <= 20 ? .5 : age === 21 ? .65 : age === 22 ? .78 : age === 23 ? .9 : age <= 30 ? 1 : age <= 33 ? .9 : .8;
  function saison(p, age, ovr, taille) {
    const s = Array(taille).fill(0), f = Math.min(1.25, courbe(age) / courbe(p.age)), v = .8 + R() * .4;
    if (p.p === 'G') {
      const pj = Math.round((ovr >= 76 ? ri(42, 60) : ri(12, 34)) * Math.min(1, f + .15)), w = Math.round(pj * Math.max(.25, Math.min(.65, .42 + (ovr - 76) * .012)) * v);
      const tirs = pj * ri(27, 31), sv = .898 + (ovr - 76) * .0012 + (R() - .5) * .012;
      s[0] = pj; s[1] = Math.min(pj, w); s[2] = Math.round((pj - s[1]) * .75); s[3] = pj - s[1] - s[2]; s[4] = tirs; s[5] = Math.round(tirs * (1 - sv)); s[6] = Math.round(s[1] / 12 * R() * 1.5); s[7] = pj * 3550;
    } else {
      const pj = ri(58, 84), parMatch = Math.max(.08, Math.pow(Math.max(0, ovr - 56) / 34, 1.5)) * (p.p === 'D' ? .65 : 1);
      const pts = Math.round(pj * parMatch * f * v), g = Math.round(pts * (p.p === 'D' ? .2 : .42) * (.8 + R() * .4));
      s[0] = pj; s[1] = g; s[2] = pts - g; s[3] = ri(-14, 14); s[4] = ri(4, 60);
    }
    return s;
  }
  function passe(S) {
    if (S.passe) return false;
    S.passe = true;
    S.records ||= {};
    const marque = (cle, v, p, an) => { if (v > (S.records[cle]?.v ?? 0)) S.records[cle] = { v, i: p.i, qui: nom(p), t: p.t, detail: an }; };
    for (const p of S.P) {
      // L'âge qu'il avait à la première saison de la partie
      const debut = p.age - (S.yr - 1);
      if (p.t < -1 || debut < 21) continue;
      const n = Math.min(12, debut - 20), taille = p.s.length;
      let t = p.t >= 0 ? p.t : ri(0, S.teams.length - 1);
      const l = [];
      for (let k = 1; k <= n; k++) {
        if (R() < .13) t = pick(S.teams.filter(x => x.id !== t)).id;
        const age = debut - k, s = saison(p, age, Eng.ovr(p), taille), an = annee(1 - k);
        l.unshift({ an, t, s, q: Array(taille).fill(0) });
        if (p.p === 'G') { marque('saisonVict', s[1], p, an); marque('saisonBl', s[6], p, an); }
        else { marque('saisonPts', Eng.pts(s), p, an); marque('saisonButs', s[1], p, an); }
      }
      p.car = l.concat(p.car || []);
    }
    return true;
  }

  /* ---------- Meneurs de tous les temps du club ---------- */
  // Les saisons d'un joueur, celle en cours comprise
  const saisons = (S, p) => (typeof Recits !== 'undefined' ? Recits : require('./recits.js')).parClub(p.car || []).concat(S.archive !== S.yr ? Eng.etapes(p).map(x => ({ an: annee(S.yr), ...x })) : []);
  function cumul(S, p, t = S.me) {
    const l = saisons(S, p).filter(x => x.t === t), g = p.p === 'G';
    const som = i => l.reduce((n, x) => n + x.s[i], 0);
    return { saisons: l.length, pj: som(0), b: g ? 0 : som(1), a: g ? 0 : som(2), pts: g ? 0 : som(1) + som(2), v: g ? som(1) : 0, bl: g ? som(6) : 0 };
  }
  const LISTES = [['pts', 'Points'], ['b', 'Goals'], ['a', 'Passing'], ['pj', 'Games played'], ['v', 'Goalie wins'], ['bl', 'Shutouts']];
  function meneurs(S, n = 5) {
    const tous = S.P.map(p => ({ i: p.i, ...cumul(S, p) })).filter(x => x.pj);
    return LISTES.map(([k, titre]) => ({ k, titre, l: tous.filter(x => x[k] > 0).sort((a, b) => b[k] - a[k]).slice(0, n) }));
  }

  /* ---------- Arbre des échanges ---------- */
  function arbre(S) {
    const j = S.journal || [];
    return j.map((x, n) => {
      const cote = (i, id, lib) => {
        const l = [];
        if (i != null) l.push({ i });
        if (lib) l.push({ choix: lib, i: S.arbre?.[id] });
        return l.map(e => {
          // Ce que le joueur reçu est devenu : un échange suivant le fait repartir
          const suite = e.i != null ? j.slice(n + 1).find(y => y.donne === e.i) : null;
          return { ...e, suite: suite ? suite.de : null };
        });
      };
      return { an: annee(x.yr), de: x.de, recu: cote(x.recu, x.clId, x.cl), cede: cote(x.donne, x.cmId, x.cm) };
    }).reverse();
  }

  /* ---------- Les histoires ---------- */
  const PAUSE = [20, 12, 7]; // jours entre deux histoires
  // Les points d'un joueur à ses n derniers matchs d'équipe de la saison
  function recents(S, p, n) {
    let pj = 0, pts = 0, b = 0;
    for (let r = S.res.length - 1; r >= 0 && pj < n; r--) {
      const m = (S.res[r] || []).find(z => z.h === p.t || z.a === p.t);
      if (!m) continue;
      pj++;
      for (const g of m.go) { if (g[3] === p.i) { b++; pts++; } else if (g[4] === p.i || g[5] === p.i) pts++; }
    }
    return { pj, pts, b };
  }
  const REPONSES = {
    creux: [['I believe in him, it’ll come.', 7, -1, 'The player read it. It did him good.'], ['We expect a lot more from him.', -7, 2, 'The message gets through, and it makes the rounds of the locker room.'], ['I don’t comment on individuals.', 0, 0, 'The reporter puts the notebook away.']],
    feu: [['He deserves everything that’s happening to him.', 5, 2, 'The city wants more.'], ['The team makes him look good.', -3, 0, 'He didn’t like that too much.'], ['We’ll see in a month.', 0, 0, 'Sobre.']],
    equipe: [['It’s on me to fix this.', 3, 0, 'The room appreciates it.'], ['The players need to look in the mirror.', -3, 2, 'The room stiffens.'], ['It’s a long season.', 0, -2, 'The fans find that a bit thin.']],
  };
  /* ---------- Les joueurs qui viennent te voir ---------- */
  const RELANCE = [25, 16, 10]; // jours entre deux visites
  Object.assign(REPONSES, {
    minutes: [['You’ll get your chance soon.', 7, 0, 'He leaves motivated. He’ll be counting the games.', 'promesse'], ['I hear you. Let me look into it.', 0, 0, 'He nods. Neither happy nor upset.'], ['Ice time is earned.', -6, 0, 'He takes it without a word.'], ['Talk to the coach about it.', -2, 0, 'He would’ve liked an answer from you.']],
    rumeur: [['You’re not going anywhere.', 9, 0, 'He’s relieved. He’ll remember it if you change your mind.', 'serment'], ['Nothing is decided. You’ll know before the papers do.', 0, 0, 'He takes you at your word, no smile.'], ['I listen to offers, like I do for everyone.', -5, 0, 'Honest, but he doesn’t like it.'], ['I don’t comment on rumors.', -3, 0, 'He leaves with his doubts.']],
    contrat: [['We want to keep you, let’s talk.', 7, 1, 'His agent is waiting for your offer.'], ['Play your season, we’ll sit down in due time.', 0, 0, 'He understands. His agent, a little less.'], ['We’ll see at the end of the season.', -5, 0, 'He gets that he’s not a priority.'], ['Show me what you’re worth until then.', -1, 1, 'He takes it as a challenge.']],
  });
  function visites(S) {
    const moi = Eng.roster(S, S.me).filter(p => !Eng.absent(S, p)), habilles = new Set([...S.teams[S.me].L.F.flat(), ...S.teams[S.me].L.D.flat()]), haut = new Set([...S.teams[S.me].L.F.slice(0, 2).flat(), ...S.teams[S.me].L.D.slice(0, 2).flat()]);
    const out = [];
    for (const p of moi) {
      if (p.p !== 'G' && Eng.dispo(S, p) && Eng.ovr(p) >= 72 && !haut.has(p.i)) out.push({ type: 'minutes', p, suj: ['My ice time', 'My role on the team', 'I’d like to play more'][(p.i + S.d) % 3], texte: habilles.has(p.i) ? ['I’m not playing much lately. What’s my role?', 'A few shifts a game makes it hard to keep the rhythm. What do you expect from me?', 'I think I can do more. Do you see it too?'][(p.i + S.d) % 3] : ['I’m watching games from the stands. What did I do wrong?', 'Another game in a suit. Tell me what I need to improve.', 'I practice hard, but I don’t play. Do I still have a place here?'][(p.i + S.d) % 3], poids: Eng.ovr(p) - 70 });
      if ((S.offres || []).some(o => o.veut === p.i)) out.push({ type: 'rumeur', p, suj: 'I saw my name in print', texte: 'My name is out there. Am I on the market?', poids: 20 });
      if (p.k?.an === 1 && !p.k.prol && S.r >= 25 && Eng.ovr(p) >= 76) out.push({ type: 'contrat', p, suj: 'My future here', texte: 'My contract is up this year. Do you want to keep me?', poids: Eng.ovr(p) - 68 });
    }
    return out;
  }
  // Il voulait jouer plus, mais il s'est blessé ou il est parti depuis : le message n'attend plus de réponse
  function fermer(S, m) {
    const p = m.rep === 'minutes' && m.etat === 'recu' && S.P[m.cible]; if (!p) return false;
    const parti = p.t !== S.me; if (!parti && !Eng.absent(S, p)) return false;
    m.etat = 'clos'; if (S.courrier?.vu) delete S.courrier.vu[`visite:${m.yr}:${p.i}`];
    m.suite = parti ? `${p.l} is no longer with the team. His message no longer needs an answer.` : `${p.l} is ${p.inj ? 'injured' : p.sus > 0 ? 'suspended' : 'out'}. His ice time can wait: he’ll bring it up again after he’s back if needed.`;
    return true;
  }
  function visite(S) {
    if (S.visite !== undefined && S.d >= S.visite && S.d - S.visite < RELANCE[dose(S)]) return;
    const x = visites(S).filter(v => !S.courrier.vu[`visite:${S.yr}:${v.p.i}`] && v.type !== S.visiteType).sort((a, b) => b.poids + R() * 8 - a.poids - R() * 8)[0];
    if (!x) return;
    S.visite = S.d; S.visiteType = x.type; S.courrier.vu[`visite:${S.yr}:${x.p.i}`] = 1;
    S.mail.unshift({ id: ++S.courrier.n, d: Eng.auj(S), yr: S.yr, lu: false, drap: false, etat: 'recu', dos: 'direction', de: nom(x.p), role: 'Player', suj: x.suj, joueur: x.p.i, corps: [x.texte], rep: x.type, cible: x.p.i, choix: REPONSES[x.type].map(r => r[0]), nego: x.type === 'contrat' });
    if (S.mail.length > 80) S.mail.length = 80;
  }

  /* ---------- Le fil social ---------- */
  const PARTISANS = [['Mélanie B.', 'mel_en_bleu'], ['Jo Tremblay', 'jotrem'], ['Dave K.', 'davek_hockey'], ['The Pay Zone', 'zonepayante'], ['Sam Ouellet', 'samo_77'], ['Kim R.', 'kimr_rondelle']];
  const ECART = [5, 3, 2]; // jours entre deux publications
  function publier(S, post) {
    S.fil ||= []; S.nFil = (S.nFil || 0) + 1;
    S.fil.unshift({ id: S.nFil, d: Eng.auj(S), yr: S.yr, jaime: ri(12, 900), ...post });
    S.fil.length = Math.min(S.fil.length, 12);
  }
  const partisan = () => { const [qui, compte] = pick(PARTISANS); return { qui, compte }; };
  function fil(S) {
    const b = (S.res[S.r - 1] || []).find(z => z.h === S.me || z.a === S.me);
    if (!b || (S.dernFil !== undefined && S.d >= S.dernFil && S.d - S.dernFil < ECART[dose(S)])) return;
    S.dernFil = S.d;
    const k = b.h === S.me ? 0 : 1, gagne = b.s[k] > b.s[1 - k], club = S.teams[S.me].nick;
    const pts = {};
    for (const g of b.go) if (g[0] === k) for (const i of [g[3], g[4], g[5]]) if (i >= 0) pts[i] = (pts[i] || 0) + 1;
    const [best, n] = Object.entries(pts).sort((a, c) => c[1] - a[1])[0] || [];
    const froid = Eng.roster(S, S.me).filter(p => p.p !== 'G' && !p.inj && p.k && C.coup(p) >= 5000 && p.s[0] >= 12 && recents(S, p, 10).pts <= 2)[0];
    const p = best !== undefined ? S.P[+best] : null, r = R();
    if (p && n >= 3) return publier(S, { ...partisan(), joueur: p.i, texte: `${p.l}!!! ${((n,m)=>n+" "+(+n===1?m:m+"s"))(n,'point')} tonight. I want his jersey for Christmas.` });
    if (p && p.age <= 22 && r < .5) return publier(S, { ...partisan(), joueur: p.i, texte: `The whole arena was yelling “${p.l}! ${p.l}!” tonight. The kid is here to stay.` });
    if (!gagne && froid && r < .5) return publier(S, { ...partisan(), joueur: froid.i, texte: `${froid.l} got booed on his last shift. Hard to blame them.` });
    if (r < .2) { const j = pick(Eng.roster(S, S.me)); return publier(S, { qui: nom(j), compte: `${j.f}${j.n}`.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, ''), joueur: j.i, texte: pick(gagne ? ['What an atmosphere tonight. Thank you for being there.', 'Two points. We keep going.'] : ['Not the night we wanted. We’ll be back stronger.', 'We owe you better.']) }); }
    const banque = gagne ? [`Now that’s hockey. Go ${club}!`, 'I hardly dare say it, but this team has something.', 'Finally a game where nobody fell asleep.', `The ${club} tonight: a real beauty.`, 'I’m going home without a voice.', 'Ten more like that and I’m booking for the playoffs.', 'My neighbor thinks I’m crazy. I yelled the whole game.', 'More like that, please.'] : ['Can someone wake up the bench?', `I love the ${club}, but this is painful.`, 'We paid for this?', 'Three periods of looking for the puck.', 'My season tickets and I need to talk.', 'Tomorrow is another day. Thankfully.', `Go ${club}… whenever you feel like it.`, 'I’ve seen more intensity in a waiting line.'];
    // Ce qui est déjà dans le fil ne se répète pas
    const neufs = banque.filter(t => !(S.fil || []).some(f => f.texte === t));
    publier(S, { ...partisan(), texte: pick(neufs.length ? neufs : banque) });
  }
  const RIPOSTES = ['Say thanks', 'Reply with humor', 'Defend the team'];
  function reagir(S, id, n) {
    const x = (S.fil || []).find(f => f.id === id);
    if (!x || x.suite) return null;
    let fans, suite;
    if (n === 0) { fans = 1; suite = 'A simple word. It goes over well.'; }
    else if (n === 1) { const ok = R() < .65; fans = ok ? 3 : -3; suite = ok ? 'Your comeback makes the rounds of the city.' : 'The joke doesn’t land. You’re accused of laughing at the fans.'; }
    else { const ok = R() < .5; fans = ok ? 2 : -2; suite = ok ? 'The fans appreciate you stepping up.' : 'Some think you have thin skin.'; }
    S.fans = borne((S.fans ?? 55) + fans); x.suite = suite; x.repondu = RIPOSTES[n];
    return suite;
  }
  // Après un de tes échanges : le sondage, et la parole donnée qui revient
  function echange(S, recu, cede, gain) {
    // Le même public que la réaction du jour : deux sondages ne se contredisent pas
    const r = S.reac, base = r && r.yr === S.yr && r.d === S.d ? r.pct : 50 + gain * 45, oui = Math.round(Math.max(8, Math.min(92, base + (R() - .5) * 8)));
    publier(S, { qui: 'The Pay Zone', compte: 'zonepayante', texte: `Flash poll on the trade${recu ? ` that brings ${nom(S.P[recu.i])}` : ''}: ${oui}% of fans approve.` });
    S.fans = borne((S.fans ?? 55) + Math.round((oui - 50) / 10));
    const jure = cede && (S.serments || []).find(s => s.i === cede.i && s.yr === S.yr);
    if (jure) {
      S.fans = borne(S.fans - 5);
      for (const p of Eng.roster(S, S.me)) p.moral = borne((p.moral ?? 70) - 3);
      publier(S, { qui: 'Julie Fontaine', compte: 'jfontaine', texte: `“You’re not going anywhere.” That’s what the GM had told ${nom(S.P[cede.i])}. The room has a memory.` });
    }
  }

  function sujets(S) {
    const moi = Eng.roster(S, S.me).filter(p => !p.inj), patineurs = moi.filter(p => p.p !== 'G'), out = [];
    for (const p of patineurs) {
      const paie = p.k ? C.coup(p) : 0;
      if (p.s[0] < 14) continue;
      const x = recents(S, p, 14), argent = paie >= 3000 ? `, at $${(paie / 1000).toLocaleString('en-US')}M` : '';
      if (x.pts <= 4 && (Eng.ovr(p) >= 76 || paie >= 4000)) out.push({ cle: `creux:${p.i}`, poids: 3 + paie / 4000, p, type: 'creux', suj: [`${p.l} has gone cold`, `${p.l} is searching for points`, `What’s going on with ${p.l}?`, `${p.l}’s silence`.replace(/de (?=[AEIOUYÉÈÊÎÔ])/, 'd’'), `${p.l} is gripping his stick`][(p.i + S.d) % 5], fait: `${nom(p)}: ${x.pts} point${x.pts !== 1 ? 's' : ''} in his last ${((n,m)=>n+" "+(+n===1?m:m+"s"))(x.pj,'game')}${argent}.`, q: ['What do you say about it?', 'Are you worried?', 'Is his spot in danger?', 'Have you talked to him?', 'Is it in his head or in his legs?', 'How long will you give him?', 'Would you move him to another line?'][(p.i + S.d) % 7] });
      const y = recents(S, p, 7);
      if (y.pts >= 9) out.push({ cle: `feu:${p.i}`, poids: 3, p, type: 'feu', suj: [`${p.l} is on fire`, `Nothing stops ${p.l}`, `${p.l}’s streak`.replace(/de (?=[AEIOUYÉÈÊÎÔ])/, 'd’')][(p.i + S.d) % 3], fait: `${nom(p)}: ${((n,m)=>n+" "+(+n===1?m:m+"s"))(y.pts,'point')}, ${y.b ? `including ${y.b} goal${y.b !== 1 ? 's' : ''}` : 'all assists'}, in his last ${((n,m)=>n+" "+(+n===1?m:m+"s"))(y.pj,'game')}${p.age <= 22 ? `. He’s ${p.age}` : ''}.`, q: ['How far can he go?', 'What’s changed in his game?', 'Did you expect this from him?'][(p.i + S.d) % 3] });
    }
    for (const p of moi.filter(p => p.p === 'G' && p.s[4] >= 300)) {
      const sv = Eng.sv(p.s), txt = sv.toFixed(3).replace(/^0/, '');
      if (sv < .888) out.push({ cle: `gcreux:${p.i}`, poids: 3, p, type: 'creux', suj: `Questions in net`, fait: `${nom(p)}: ${txt} save percentage in ${((n,m)=>n+" "+(+n===1?m:m+"s"))(p.s[0],'start')}.`, q: 'Is he still your guy?' });
      if (sv > .918) out.push({ cle: `gfeu:${p.i}`, poids: 3, p, type: 'feu', suj: `${p.l} shuts the door`, fait: `${nom(p)}: ${txt} save percentage and ${((n,m)=>n+" "+(+n===1?m:m+"s"))(p.s[1],'win')}.`, q: 'Does he surprise you?' });
    }
    // Un palier approche dans les livres du club
    const liste = meneurs(S, 11).find(x => x.k === 'pts').l;
    liste.slice(0, 5).forEach((x, k) => {
      const p = S.P[x.i], devant = liste[k - 1];
      if (devant && p.t === S.me && p.p !== 'G' && devant.pts - x.pts <= 6 && x.saisons) out.push({ cle: `palier:${p.i}:${k}`, poids: 2, p, type: null, suj: [`${p.l} nears a milestone`, `${p.l} in the team’s record book`, `${devant.pts - x.pts + 1} to go for ${p.l}`][(p.i + S.d) % 3], fait: [`${nom(p)} has ${((n,m)=>n+" "+(+n===1?m:m+"s"))(x.pts,'point')} in the team’s uniform, ${devant.pts - x.pts + 1} away from passing ${nom(S.P[devant.i])} for ${k}${((v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(k)).replace(/\d+/,'')} place of all time.`, `Just ${devant.pts - x.pts + 1} point${devant.pts - x.pts ? 's' : ''} to go, and ${nom(p)} (${x.pts}) passes ${nom(S.P[devant.i])} for ${k}${((v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(k)).replace(/\d+/,'')} place in team history.`, `${nom(S.P[devant.i])} has held ${k}${((v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(k)).replace(/\d+/,'')} place in team scoring for a long time. ${nom(p)}, with ${((n,m)=>n+" "+(+n===1?m:m+"s"))(x.pts,'point')}, is ${devant.pts - x.pts + 1} away from taking it.`][(p.i + S.d) % 3], q: '' });
    });
    // Un ancien revient
    const g = Eng.myGame(S);
    if (g) {
      const adv = g.h === S.me ? g.a : g.h;
      for (const x of S.journal || []) {
        const p = x.donne != null ? S.P[x.donne] : null;
        if (p && p.t === adv && p.s[0] >= 5) out.push({ cle: `ancien:${p.i}`, poids: 5, p, type: null, suj: `${p.l} is back to face you`, fait: `${nom(p)}, whom you traded, faces your team tonight. Since the start of the season: ${p.p === 'G' ? `${((n,m)=>n+" "+(+n===1?m:m+"s"))(p.s[1],'win')} in ${((n,m)=>n+" "+(+n===1?m:m+"s"))(p.s[0],'game')}` : `${((n,m)=>n+" "+(+n===1?m:m+"s"))(Eng.pts(p.s),'point')} in ${((n,m)=>n+" "+(+n===1?m:m+"s"))(p.s[0],'game')}`}.`, q: '' });
      }
    }
    const f = S.res.map(r => r.find(b => b.h === S.me || b.a === S.me)).filter(Boolean).slice(-10);
    const v = f.filter(b => { const k = b.h === S.me ? 0 : 1; return b.s[k] > b.s[1 - k]; }).length;
    if (f.length === 10 && v <= 3) out.push({ cle: `equipe:${Math.floor(S.r / 20)}`, poids: 4, p: null, type: 'equipe', suj: `${v} win${v !== 1 ? 's' : ''} in 10 games`, fait: `The ${S.teams[S.me].nick} have ${v} win${v !== 1 ? 's' : ''} in their last 10 games.`, q: 'Who’s responsible?' });
    return out;
  }
  const PLUMES_EN = [['Claire Bennett', 'The Continental Sports'], ['Kevin Marsh', 'Blue Line Radio'], ['Hannah Cole', 'The Hockey Tribune']];
  const PLUMES = [['Julie Fontaine', 'The Continental Sports'], ['Kevin Marsh', 'Blue Line, on the radio'], ['Isabelle Côté', 'The Hockey Tribune']];
  function apres(S) {
    (S.mail || []).forEach(m => fermer(S, m));
    if (S.ph !== 'season') return;
    fil(S);
    if (S.r < 10 || !S.courrier) return;
    S.courrier.vu ||= {};
    const Nv = S.niv && (typeof Niveaux !== 'undefined' ? Niveaux : require('./niveaux.js'));
    if (!Nv?.delegue(S, 'ves')) visite(S);
    if (Nv?.delegue(S, 'med')) return;
    if (S.chron !== undefined && S.d >= S.chron && S.d - S.chron < PAUSE[dose(S)]) return;
    // Jamais deux fois de suite le même genre d'histoire
    const genre = x => x.cle.split(':')[0];
    const s = sujets(S).filter(x => !S.courrier.vu[`hist:${S.yr}:${x.cle}`] && genre(x) !== S.chronGenre).sort((a, b) => b.poids + R() * 3 - a.poids - R() * 3)[0];
    if (!s) return;
    const [de, role] = pick(Eng.anglophone(S) ? PLUMES_EN : PLUMES), rep = s.type ? REPONSES[s.type] : null;
    S.chron = S.d; S.chronGenre = s.cle.split(':')[0]; S.courrier.vu[`hist:${S.yr}:${s.cle}`] = 1;
    S.mail.unshift({ id: ++S.courrier.n, d: Eng.auj(S), yr: S.yr, lu: false, drap: false, etat: 'recu', dos: 'media', de, role, suj: s.suj, joueur: s.p?.i, corps: [s.fait, ...(s.q ? [s.q] : [])], rep: s.type, cible: s.p?.i ?? null, choix: rep ? rep.map(x => x[0]) : null });
    if (S.mail.length > 80) S.mail.length = 80;
  }
  const pourLui = (p, moral) => moral < 0 && p.a[p.p === 'G' ? 5 : 12] >= 14 ? 3 : moral;
  function effets(S, m) {
    const V = typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js'), p = m.cible != null ? S.P[m.cible] : null;
    return (REPONSES[m.rep] || []).map(([, moral, fans, , gage]) => V.indice(p ? { fans, joueur: p, lui: p.t === S.me ? pourLui(p, moral) : 0, gage } : { fans, moral, gage }));
  }
  // Les réponses offertes viennent toujours de la liste actuelle : un vieux message profite des nouvelles
  const choix = m => m.etat === 'recu' && REPONSES[m.rep]?.map(r => r[0]) || m.choix;
  function repondre(S, id, n) {
    const m = S.mail.find(m => m.id === id);
    if (!m?.choix || m.etat !== 'recu' || !REPONSES[m.rep]?.[n]) return null;
    const [texte, moral, fans, suite, gage] = REPONSES[m.rep][n];
    if (gage === 'promesse' && S.promesses && !S.promesses.some(x => x.i === m.cible)) S.promesses.push({ i: m.cible, reste: 8, tenus: 0 });
    if (gage === 'serment') (S.serments ||= []).push({ i: m.cible, yr: S.yr });
    const vises = m.cible != null ? [S.P[m.cible]].filter(p => p.t === S.me) : Eng.roster(S, S.me);
    for (const p of vises) {
      // Un compétiteur orgueilleux répond bien à la critique
      const d = m.cible != null ? pourLui(p, moral) : moral;
      p.moral = borne((p.moral ?? 70) + d);
    }
    S.fans = borne((S.fans ?? 55) + fans);
    m.etat = 'repondu'; m.reponse = texte; m.suite = suite;
    return suite;
  }
  return { fermer, DOSES, RIPOSTES, visites, visite, fil, reagir, echange, dose, passe, cumul, meneurs, arbre, recents, sujets, apres, repondre, effets, choix };
})();
if (typeof module !== 'undefined') module.exports = Chronique;
