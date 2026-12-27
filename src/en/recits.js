/* Fabriqué par outils/anglais.js à partir de src/recits.js : ne pas modifier ici. */
/* Les récits de la saison : déclarations d'après-match, crises de vestiaire et mémoire de la ligue. Aucun accès à la page. */
const Recits = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const V = typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js');
  const R = Math.random, parmi = a => a[Math.floor(R() * a.length)], borne = x => Math.max(0, Math.min(100, x));
  const COACHS = ['Gaétan Roy', 'Pierre-Luc Simard', 'Mario Lavigne', 'Yvon Drouin', 'Serge Paradis', 'André Morency', 'Claude Bérubé', 'Dany Lafrance'];
  let banc = null;
  const coach = t => banc?.(t) || COACHS[t % COACHS.length];
  const brancher = f => { banc = f; };
  const nom = p => `${p.f} ${p.l}`;
  const annee = S => `${2025 + S.yr}-${String(26 + S.yr).slice(-2)}`;

  function assurer(S) {
    S.records ||= {}; S.riv ||= {}; S.chandails ||= []; S.candidats ||= [];
    return S;
  }
  const record = (S, cle, v, p, detail) => { if (v > 0 && v > (S.records[cle]?.v ?? 0)) S.records[cle] = { v, i: p.i, qui: nom(p), t: p.t, detail: detail || annee(S) }; };

  /* ---------- Après la sirène ---------- */
  function declarations(S, b) {
    const k = b.h === S.me ? 0 : 1, adv = S.teams[k ? b.h : b.a], pour = b.s[k], contre = b.s[1 - k], gagne = pour > contre;
    const eq = k ? b.a : b.h, pts = {};
    for (const g of b.go) if (g[0] === k) for (const i of [g[3], g[4], g[5]]) if (i >= 0) pts[i] = (pts[i] || 0) + 1;
    const [meilleur, n] = Object.entries(pts).sort((a, c) => c[1] - a[1])[0] || [];
    const gardien = S.P[b.g[k]], vedette = meilleur !== undefined ? S.P[+meilleur] : gardien;
    const l = [[coach(eq), 'head coach', gagne
      ? parmi(contre === 0 ? [`When ${gardien.l} plays like that, my job is easy.`, 'We gave up nothing. That’s the identity we want.'] : pour - contre >= 3 ? ['A full sixty minutes. I don’t have to look very far.', 'All four lines contributed, that’s what we want.'] : ['We won the little battles late in the game.', 'Not perfect, but we found a way.'])
      : parmi(contre - pour >= 3 ? ['It’s unacceptable. We’re going to talk at practice, and not gently.', 'I’m not pointing at anyone. We were all bad, me first.'] : [`${adv.city} was more opportunistic than we were.`, 'The chances were there. You have to bury them.'])]];
    if (vedette) l.push([nom(vedette), vedette.p === 'G' ? 'goalie' : `${n} point${n !== 1 ? 's' : ''}`, gagne
      ? parmi(['The guys put the puck on my tape, I just had to finish.', 'The most important thing is the two points.', 'You can feel that the room believes.'])
      : parmi(['My points are worth nothing when we lose.', 'We’ll watch the video and move on to the next one.'])]);
    if (!gagne && gardien !== vedette) l.push([nom(gardien), 'goalie', parmi(['I would’ve liked to stop one or two more.', 'I don’t want to put the blame on anyone.'])]);
    S.apres = { d: S.d, adv: adv.id ?? (k ? b.h : b.a), pour, contre, eq, lignes: l };
    for (const [i, x] of Object.entries(pts)) if (x >= 3) record(S, 'matchPts', x, S.P[+i], `against ${adv.city}, ${annee(S)}`);
  }

  /* ---------- Le vestiaire ---------- */
  const ligne = (S, c) => Eng.roster(S, S.me).filter(p => !p.inj).sort((a, b) => c(a) - c(b));
  function crise(S) {
    if (S.evt && (S.d - S.evt.d > 8 || S.d < S.evt.d || [S.evt.a, S.evt.b].some(i => i !== undefined && S.P[i].t !== S.me))) {
      if (S.d - S.evt.d > 8) Eng.roster(S, S.me).forEach(p => p.moral = borne(V.moral(p) - 3));
      S.evt = null;
    }
    if (S.evt || S.ph !== 'season' || S.r < 6 || (S.dernEvt !== undefined && S.d - S.dernEvt < [45, 30, 20][S.dose ?? 1] && S.d >= S.dernEvt)) return;
    const f = S.res.map(r => r.find(b => b.h === S.me || b.a === S.me)).filter(Boolean).slice(-4).map(b => b.s[b.h === S.me ? 0 : 1] > b.s[b.h === S.me ? 1 : 0]);
    const creux = f.filter(x => !x).length >= 3, moral = V.equipe(S);
    if (R() > (creux ? .3 : moral < 55 ? .25 : .03)) return;
    const bas = ligne(S, p => V.moral(p)), cap = S.P[S.capitaine];
    if (cap && cap.t === S.me && (creux || R() < .5)) {
      S.evt = { type: 'capitaine', a: cap.i, d: S.d, titre: `${nom(cap)}, your captain, asks to talk to you`, texte: creux ? '“The guys are looking at each other. Something has to move, or you have to come tell them you believe.”' : '“Morale is fragile in the room. I wanted you to hear it from me.”',
        choix: ['I trust you. Nobody’s moving.', 'I’ll go get some help.', 'It’s up to you to hold the room.'] };
    } else {
      const a = bas[0], b = parmi(bas.slice(-8));
      if (!a || !b || a === b) return;
      S.evt = { type: 'chicane', a: a.i, b: b.i, d: S.d, titre: `Tension between ${nom(a)} and ${nom(b)}`, texte: `Words were exchanged at practice. ${a.l} is on ${b.l} for not backchecking.`,
        choix: [`Back ${a.l}`, `Back ${b.l}`, 'Lock them in your office'] };
    }
    S.dernEvt = S.d;
  }
  // Le marché fermé, le capitaine ne peut plus réclamer un échange : le propos et les réponses changent
  function ajuster(S) {
    const x = S.evt, Tr = typeof Trade !== 'undefined' ? Trade : require('./trade.js');
    if (!x || x.type !== 'capitaine' || x.tard || S.ph !== 'season' || Tr.ouvert(S)) return;
    x.tard = true;
    x.texte = '“The market is closed, everyone knows it. The guys are wondering if the season is still worth it. Come tell them.”';
    x.choix = ['We finish with this group. I believe in it.', 'The changes will come this summer. Show me who stays.', 'It’s up to you to hold the room.'];
  }
  function regler(S, n) {
    ajuster(S);
    const x = S.evt; if (!x) return null;
    if (x.type === 'coach') { S.dernEvt = S.d; return (typeof Relations !== 'undefined' ? Relations : require('./relations.js')).regler(S, n); }
    const tous = d => Eng.roster(S, S.me).forEach(p => p.moral = borne(V.moral(p) + d)), un = (i, d) => S.P[i].moral = borne(V.moral(S.P[i]) + d);
    let mot;
    if (x.type === 'capitaine') {
      if (n === 0) { tous(3); S.confiance = borne(S.confiance - 2); mot = 'The room breathes. The owner thinks you’re waiting too long.'; }
      else if (n === 1 && x.tard) {
        // Ceux qui jouent pour un contrat se réveillent ; les autres encaissent
        Eng.roster(S, S.me).forEach(p => p.moral = borne(V.moral(p) + (p.k?.an <= 1 && !p.k.prol ? 4 : -2)));
        mot = 'The guys on expiring deals got it. The others found it cold.';
      }
      else if (n === 1) { tous(1); S.renfort = S.d; un(x.a, 4); mot = 'The captain leaves reassured. He expects to see some movement within a month.'; }
      else { const fort = S.P[x.a].a[12] >= 13; tous(fort ? 4 : -4); un(x.a, fort ? 2 : -6); mot = fort ? 'He takes charge of the room.' : 'He didn’t have the shoulders for it.'; }
    } else if (n < 2) { const [oui, non] = n === 0 ? [x.a, x.b] : [x.b, x.a]; un(oui, 8); un(non, -12); mot = `${S.P[non].l} storms out of your office and slams the door.`; }
    else if (R() < .65) { un(x.a, 5); un(x.b, 5); mot = 'A handshake. The matter is closed.'; }
    else { un(x.a, -5); un(x.b, -5); tous(-1); mot = 'The meeting goes badly.'; }
    S.evt = null;
    return mot;
  }

  /* ---------- Après chaque journée ---------- */
  function apres(S, matchs) {
    assurer(S);
    const b = (matchs || []).find(z => z.h === S.me || z.a === S.me);
    if (b) declarations(S, b);
    for (const m of matchs || []) {
      const buts = {};
      for (const g of m.go) buts[g[3]] = (buts[g[3]] || 0) + 1;
      for (const [i, x] of Object.entries(buts)) if (x >= 3) record(S, 'matchButs', x, S.P[+i], `in one game, ${annee(S)}`);
    }
    crise(S);
  }

  /* ---------- La mémoire ---------- */
  // Fiche contre chaque club, saison en cours comprise
  function rivalites(S) {
    assurer(S);
    const tot = {};
    for (const t of S.teams) if (t.id !== S.me) tot[t.id] = { t: t.id, v: 0, d: 0, series: 0, gagnees: 0, ...S.riv[t.id] };
    for (const r of S.res) for (const m of r) if (m.h === S.me || m.a === S.me) { const k = m.h === S.me ? 0 : 1, x = tot[k ? m.h : m.a]; m.s[k] > m.s[1 - k] ? x.v++ : x.d++; }
    for (const s of (S.po || []).flat()) if ((s.a === S.me || s.b === S.me) && s.w.includes(4)) { const x = tot[s.a === S.me ? s.b : s.a]; x.series++; if (s.w[s.a === S.me ? 0 : 1] === 4) x.gagnees++; }
    return Object.values(tot).sort((a, b) => (b.series - a.series) * 100 + (b.v + b.d) - (a.v + a.d) || Math.abs(a.v - a.d) - Math.abs(b.v - b.d));
  }
  /* Avant de repartir à zéro : la saison entre dans les carrières, les records et les rivalités. */
  function archiver(S) {
    assurer(S);
    if (S.archive === S.yr) return;
    S.archive = S.yr;
    (typeof Ferme !== 'undefined' ? Ferme : require('./farm.js')).noterSaison(S);
    // Coupe gagnée mais jamais remise : le capitaine a choisi tout seul
    { const Cu = typeof Coupe !== 'undefined' ? Coupe : require('./coupe.js'); for (const t of Eng.humains(S)) Eng.chez(S, t, () => { if (S.po && S.champ === t) Cu.remettre(S, null, true); }); }
    (typeof Carriere !== 'undefined' ? Carriere : require('./carriere.js')).noterSaison(S);
    for (const [titre, i] of S.aw || []) (S.P[i].fil ||= []).push([annee(S), titre]);
    if (S.champ != null) for (const p of Eng.roster(S, S.champ)) { (p.fil ||= []).push([annee(S), 'War Room Cup champion']); Eng.vivre(S, p, 'coupe'); }
    S.riv = Object.fromEntries(rivalites(S).map(x => [x.t, x]));
    for (const p of S.P) {
      // Un joueur renvoyé à l'école en fin d'année garde les matchs joués en haut
      const t = p.t >= 0 ? p.t : p.eq, e = Eng.etapes(p);
      if (t === undefined || !(p.s[0] || p.q[0])) continue;
      (p.car ||= []).push({ an: annee(S), t, s: [...p.s], q: [...p.q], sal: p.k?.sal, ...(e.length > 1 ? { e: e.map(x => [x.t, x.s]) } : {}) });
      if (p.p === 'G') { record(S, 'saisonVict', p.s[1], p); record(S, 'saisonBl', p.s[6], p); }
      else { record(S, 'saisonPts', Eng.pts(p.s), p); record(S, 'saisonButs', p.s[1], p); }
    }
  }
  // Une saison partagée entre deux clubs compte une ligne pour chacun
  const parClub = l => l.flatMap(x => x.e ? x.e.map(([t, s]) => ({ ...x, t, s, e: undefined })) : [x]);
  // Ce qu'un joueur a fait dans ton uniforme
  function chezNous(S, p) {
    const l = parClub(p.car || []).filter(x => x.t === S.me), g = p.p === 'G';
    return { saisons: l.length, pj: l.reduce((s, x) => s + x.s[0], 0), total: l.reduce((s, x) => s + (g ? x.s[1] : Eng.pts(x.s)), 0) };
  }
  const merite = (S, p) => { const c = chezNous(S, p); return c.saisons >= 6 || (c.saisons >= 3 && c.total >= (p.p === 'G' ? 70 : 140)); };
  // Les retraités qui ont marqué le club
  function chandails(S) {
    assurer(S);
    for (const p of S.P) if (p.t === -2 && p.car && merite(S, p) && !S.candidats.includes(p.i) && !S.chandails.some(x => x.i === p.i)) S.candidats.push(p.i);
  }
  function honorer(S, i, oui = true) {
    assurer(S);
    if (!S.candidats.includes(i)) return false;
    S.candidats = S.candidats.filter(x => x !== i);
    if (oui) { const p = S.P[i]; S.chandails.push({ i, n: p.n, qui: nom(p), an: annee(S), ...chezNous(S, p), g: p.p === 'G' }); S.fans = borne((S.fans ?? 50) + 5); }
    return true;
  }

  // Sa place dans la ligue, d'abord : un joueur coté 88 ne se décrit pas comme un joueur de soutien
  function niveau(S, p, choisir) {
    const c = Eng.ovr(p), sorte = p.p === 'G' ? 'goalies' : p.p === 'D' ? 'defensemen' : p.p === 'C' ? 'centers' : 'wingers', aile = x => x.p === 'LW' || x.p === 'RW';
    const rang = S.P.reduce((n, x) => n + (x.t >= 0 && x.i !== p.i && (x.p === p.p || (aile(x) && aile(p))) && Eng.ovr(x) > c ? 1 : 0), 1);
    if (c >= 84 && rang <= (sorte === 'wingers' ? 14 : 8)) return `He’s one of the best ${sorte} in the league.`;
    if (c >= 86) return choisir(['He’s one of the stars of the league.', 'He’s among the league’s elite.'], 5);
    // Les seuils suivent la place réelle dans un club : à 77, un attaquant est le septième du sien, pas une vedette
    if (p.p === 'G') return c >= 82 ? 'He’s a true number one goalie.' : c >= 77 ? 'He can battle for the number one job.' : c >= 72 ? 'He can share the net.' : c >= 66 ? 'He’s a backup goalie.' : p.age <= 23 ? 'He still has a lot to prove.' : 'He’s a depth goalie.';
    const d = p.p === 'D';
    if (c >= (d ? 82 : 83)) return d ? choisir(['He’s a top-pair defenseman.', 'He plays against the best opposing lines.'], 5) : choisir(['He’s a top-line forward.', 'He belongs on a top line.'], 5);
    if (c >= (d ? 77 : 78)) return d ? 'He’s a top-four defenseman.' : 'He’s a top-six forward.';
    if (c >= (d ? 72 : 74)) return d ? 'He’s a third-pair defenseman.' : 'He’s a third-line forward.';
    if (c >= 68) return choisir(['He’s a role player.', d ? 'He fills in on a third pair.' : 'He belongs on a fourth line.'], 5);
    return p.age <= 23 ? 'He still has a lot to prove.' : 'He’s a depth player.';
  }
  /* Portrait en phrases : tiré de sa cote, de ses attributs, de son contrat et de l'humeur du moment.
     Le choix des tournures est stable pour un même joueur. */
  function portrait(S, p) {
    const Neg = typeof Negociation !== 'undefined' ? Negociation : require('./negotiation.js');
    const g = p.p === 'G', N = g ? Eng.GK : Eng.SK;
    const choisir = (liste, sel) => liste[(p.i * 31 + p.l.length * 7 + sel) % liste.length];
    // Seuls les centres font des mises au jeu
    const tri = N.map((n, j) => [n.toLowerCase(), p.a[j]]).filter(([n]) => p.p === 'C' || n !== 'faceoffs').sort((a, b) => b[1] - a[1]);
    const cote = Eng.ovr(p), vedette = cote >= 86, bienPaye = (p.k?.sal || 0) >= 8000;
    const phrases = [niveau(S, p, choisir), `${choisir(['His assets', 'His strengths', 'What sets him apart'], 0)}: ${tri[0][0]} and ${tri[1][0]}. ${vedette ? choisir(['His only ordinary area', 'What he’s missing a little'], 1) : choisir(['Still needs work', 'His area to improve', 'Where he looks less comfortable'], 1)}: ${tri.at(-1)[0]}.`];
    if (!g) {
      const dis = p.a[11], combat = p.a[12];
      phrases.push(combat >= 14 ? choisir(['He backs down from nobody and finishes his checks.', 'He plays every shift as if it were his last.'], 2)
        : combat <= 8 ? choisir(['He avoids the rough stuff and relies on his talent.', 'On rough nights, you notice him less.'], 2)
          : vedette ? choisir(['He gives the same effort every night.', 'His effort is steady from game to game.'], 2) : choisir(['He does his job without needless flash.', 'His effort is steady from game to game.'], 2));
      if (dis <= 8) phrases.push(choisir(['His temper costs him penalties.', 'He sometimes loses his cool.'], 3));
      else if (dis >= 15) phrases.push(choisir(['He keeps a cool head and rarely visits the box.', 'Rarely penalized, he plays with composure.'], 3));
    }
    phrases.push(p.age <= 22 ? cote >= 77 ? 'Despite his age, he’s already a presence in the group.' : choisir(['In the locker room, he watches and learns.', 'Still young, he’s looking for his place in the group.'], 4)
      : p.age >= 32 ? choisir(['The younger guys go to him for advice.', 'His experience carries weight in the room.'], 4)
        : choisir(['His teammates like him.', 'He’s comfortable with everyone.', 'Quiet, he prefers to talk on the ice.'], 4));
    const t = Neg.traits(S, p), prio = [];
    if (t.argent >= 70) prio.push('salary weighs heavily for him');
    else if (t.argent <= 40 && bienPaye) prio.push('money comes after the rest despite his big contract');
    else if (t.argent <= 40) prio.push('money isn’t what drives him');
    if (t.role >= 68) prio.push(cote >= 78 ? 'he wants a leading role' : 'he’s hoping for a bigger role');
    else if (t.role <= 38) prio.push(cote >= 78 ? 'he puts the team ahead of his ice time' : 'he accepts a supporting role');
    if (p.t === S.me && t.rester >= 70) prio.push('he likes it here');
    else if (p.t === S.me && t.rester <= 35) prio.push('he doesn’t see himself extending here');
    if (prio.length) phrases.push(`At the negotiating table, ${prio.join(', ').replace(/, ([^,]*)$/, ' and $1')}.`);
    if (p.t === S.me) {
      if (S.capitaine === p.i) phrases.push('He’s your captain.');
      if (p.demande) phrases.push('He’s asked to be traded.');
      else if (V.moral(p) < 45) phrases.push('These days, he’s visibly unhappy.');
      else if (V.moral(p) >= 85) phrases.push('These days, he’s glowing.');
    }
    return phrases.join(' ');
  }
  return { parClub, brancher, portrait, coach, assurer, apres, regler, rivalites, ajuster, archiver, chandails, honorer, chezNous };
})();
if (typeof module !== 'undefined') module.exports = Recits;
