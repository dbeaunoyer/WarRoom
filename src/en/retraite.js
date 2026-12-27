/* Fabriqué par outils/anglais.js à partir de src/retraite.js : ne pas modifier ici. */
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
  const de = n => /^[aeiouyhâàéèêëîïôöûü]/i.test(n) ? `${(x=>x+(/s$/.test(x)?"’":"’s"))(n)}` : `${(x=>x+(/s$/.test(x)?"’":"’s"))(n)}`;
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
    if (p.rt?.hors) return { x: 1, pour, contre: ['The doctor doesn’t believe in a return'] };
    let x = age < 35 ? 0 : (age - 34) * .14;
    const pese = (d, liste, mot) => { x += d; liste.push(mot); };
    if (note >= 80) pese(-.16, pour, `Still rated ${note}`); else if (note >= 75) pese(-.06, pour, `Still rated ${note}`); else if (note < 69) pese(.1, contre, `Rated ${note}, he’s slowing down`);
    if (p.s?.[0] >= 10 && p.p !== 'G') { const min = Math.round(p.s[14] / p.s[0] / 60); if (min >= 15) pour.push(`${min} min per game`); else if (min < 11) contre.push(`Only ${min} min per game`); }
    if (coupe(S, p)) pese(.05, contre, 'He already has his Cup'); else if (age >= 35) pour.push('He’s chasing the Cup');
    if (p.k?.an > 1) pese(-.08, pour, 'Still under contract after this season');
    if (p.p === 'G') pese(-.04, pour, 'Goalies last longer');
    if (p.rt?.adj) pese(-p.rt.adj, p.rt.adj > 0 ? pour : contre, p.rt.adj > 0 ? 'You told him you needed him' : 'He felt he wasn’t useful anymore');
    if (age >= 35) contre.push(`${((n,m)=>n+" "+(+n===1?m:m+"s"))(p.age,'year')} old`);
    if (l) pese(Math.min(.24, l * .07), contre, l > 1 ? `${l} long injuries` : 'One long injury');
    if (m >= 75) pese(-.05, pour, 'Happy in the room'); else if (m < 45) pese(.08, contre, 'Low morale');
    if (age >= 40) x = 1; else x = age < 35 ? 0 : borne(x, .03, .95);
    if (p.rt?.dec) { x = 0; pour.unshift('He told you he’s coming back'); }
    if (p.rt?.ann) x = 1;
    return { x, pour, contre };
  }
  const chance = (S, p, age) => bilan(S, p, age).x;
  // La section de la fiche : seulement pour tes joueurs qui approchent de la fin
  function avenir(S, p) {
    if (p.t !== S.me || !p.k?.an && S.ph !== 'intersaison' || (p.age < 34 && !p.rt?.hors && !p.rt?.ann)) return null;
    const b = bilan(S, p), x = Math.round((1 - b.x) * 100);
    const mot = p.rt?.ann ? 'It’s his last season' : p.rt?.dec ? 'He’s back next year' : p.rt?.hors ? 'He won’t play again' : p.age >= 39 ? 'He’s reaching the end of the road' : x >= 65 ? 'He wants to continue' : x >= 45 ? 'He’s torn' : 'He’s leaning toward retirement';
    return { x: borne(x, 3, 97), mot, pour: b.pour, contre: b.contre, sur: !!(p.rt?.ann || p.rt?.hors) };
  }

  /* ---------- Les courriels ---------- */
  const ind = (plus, moins, gage) => ({ plus, moins, gage });
  // opts : [réponse, ce que ça change][]
  function ecrire(S, cle, genre, p, x, opts) {
    const m = Cour().poste(S, `rt:${S.yr}:${cle}`, { dos: 'direction', de: nom(p), role: 'Player', joueur: p.i, retr: genre, ...x, options: opts.map(o => [o[0], 0, '']), ind: opts.map(o => o[1]) });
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
      ecrire(S, `mot:${p.i}`, 'mot', p, { suj: 'This is my last one', corps: dire(S, 'sur', [[`${((n,m)=>n+" "+(+n===1?m:m+"s"))(p.age,'year')} old. I’ve cheated time long enough. This summer, I’m done.`, 'I wanted you to hear it from me, not the paper.'], ['I’ve done it all. I’ll finish the season, then put away my skates.', 'Just tell me how you want to handle this.']]) },
        [['Give us one last special season.', ind('', '', 'He announces it: the room and the city rally around him')], ['Thank you. Let’s keep it between us.', ind(`Pleases ${p.l}`)]]);
      rt(p).adj = 0; return true;
    }
    const corps = dire(S, 'mot', [
      ['I talked about it at home during the break. My body tells me every morning.', 'I haven’t decided yet. But I wanted you to know before everyone else.'],
      ['My oldest asked if I’d be there for his birthday next year. I didn’t know what to say.', 'I’m thinking about what’s next. Do you still see me in your plans?'],
      ['The games are fine. It’s the mornings after that are long.', 'I’m wondering if it’s my last one. I’d like to know what you think.'],
      ['Yesterday, a kid told me his dad had my poster in his bedroom. That makes you think.', 'I’m not there yet. But I’m thinking about it.'],
      ['I was looking at the schedule and counted the cities I may never go back to.', 'Nothing’s decided. I just wanted to talk about it face to face.'],
    ]);
    ecrire(S, `mot:${p.i}`, 'mot', p, { suj: dire(S, 'mots', ['I think it’s winding down', 'What’s next for me', 'Got two minutes?', 'One more year, or not']), corps },
      [['I still need you.', ind('He could come back for one more year')], ['Take your time, we’ll talk again in the spring.', {}], ['Give us one last special season.', ind('', '', 'He announces it: the room and the city rally around him')]]);
    return true;
  }
  // Au printemps, il te redonne des nouvelles : c'est décidé
  function decision(S) {
    if (S.r < 73) return false;
    const p = club(S).find(p => p.rt?.dit === S.yr && !p.rt.ann && !p.rt.dec && !p.rt.hors); if (!p) return false;
    const ok = jet(S, p.i, 19) >= chance(S, p), conv = p.rt.conv, e = etat(S);
    if (ok) { p.rt.dec = 1; bouge(p, 4); } else p.rt.ann = 1;
    e.dern = S.d;
    Cour().poste(S, `rt:${S.yr}:dec:${p.i}`, { dos: 'direction', de: nom(p), role: 'Player', joueur: p.i, suj: ok ? 'I’m coming back' : 'It’s decided', corps: ok
      ? dire(S, 'dec', [[conv ? 'You told me you needed me. I ended up believing you.' : 'I added up what it costs me and what it gives me. It still gives me more.', 'Keep my stall. One more year.'], ['At home, they voted. I won three to one.', 'I’ll be at camp in September.'], ['I thought I was tired. I was just sick of losing my faceoffs.', 'Count on me for next year.']])
      : dire(S, 'fin', [[conv ? 'I thought hard about what you told me. It meant a lot. But it’s a no.' : 'I took my time, like you told me to.', 'I’ll finish the season and I’m done.'], ['This morning I laced up my skates and knew it was the last year.', 'No sadness. I just wanted you to be the first to know.'], ['My knee, my back, my youngest. They all agree.', 'This summer, I’m putting it all away.']]) });
    return true;
  }
  // Il annonce sa dernière saison
  function annoncer(S, p) {
    Object.assign(rt(p), { ann: 1 }); tous(S, 3); fans(S, 3);
    Presse().publier(S, { genre: 'Retirement', titre: dire(S, 'annt', [`${p.l}: one last season`, `${p.l} will leave in the spring`, `${de(p.l)} last lap`]), corps: [`${nom(p)}, ${p.age}, told his teammates he’s playing his last season.`, dire(S, 'anna', ['Nobody spoke for a while. Then someone banged his stick on the floor, and everyone followed.', 'He said it in three sentences, standing at his stall, then asked what time practice was.', 'He thanked the trainers before the coaches. That made everyone laugh.']), `In ${S.teams[S.me].city}, every home game just changed color.`] });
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
        if (Eng.ovr(p) >= 78) Presse().publier(S, { genre: 'Retirement', titre: `${de(p.l)} career is over`, corps: [`${nom(p)}, ${p.age}, won’t play again. This injury (${p.iw}) is one too many.`, `${S.teams[p.t].city} is keeping him on injured reserve until the end of the season.`] });
        continue;
      }
      const n = longues(p);
      ecrire(S, `bless:${p.i}`, 'bless', p, { dos: 'medical', de: Cour().medecin(S), role: 'Team doctor', suj: `${p.l}: the future is uncertain`,
        corps: [n > 1 ? `Diagnosis: ${p.iw}. It’s his ${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(n)} long injury. At ${p.age}, I can’t promise you he’ll play again.` : `Diagnosis: ${p.iw}. At ${p.age}, I can’t promise you he’ll play again.`, dire(S, 'medr', ['He’s not ready to hear it from me. You’re the one who should talk to him.', 'He asked me for a date. I didn’t give him one. He’s waiting for your visit.', 'He’s already talking about coming back. Someone has to tell him the truth, and he respects you.'])] },
        [['Injured reserve, no return date.', { note: `His salary no longer blocks your cap, he stays under contract` }], ['Try to come back, we’ll wait for you.', ind(`Pleases ${p.l}`, 'One chance in four of returning')], ['Your health first. Hang up your skates.', ind('', '', 'His career ends here: he keeps a place with the team')]]);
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
        Presse().publier(S, { genre: 'Back', titre: `Nobody believed it, except ${p.l}`, corps: [`${nom(p)} is back. At ${p.age}, after “${iw},” doctors gave him one chance in four.`, 'He did his warm-up lap as if nothing had happened. The rest of the group didn’t.'] });
      } else {
        p.inj = 120; p.iw = iw; (p.hb ||= []).unshift({ yr: S.yr, d: S.d, iw, j: 120 }); garder(p); p.rt.ann = 1; bouge(p, -6); tous(S, -1);
        Cour().poste(S, `rt:${S.yr}:rech:${p.i}`, { dos: 'medical', de: Cour().medecin(S), role: 'Team doctor', joueur: p.i, suj: `${p.l}: it’s over`, corps: ['It gave out in the first contact practices. Same spot.', `He tried everything, and he’s at peace with it. ${p.l} will retire this summer. Until then, he stays on injured reserve and his salary doesn’t block your cap.`] });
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
      ecrire(S, `coupe:${p.i}`, 'coupe', p, { suj: dire(S, 'cps', ['One last chance', 'The Cup', 'I have a hard request']), corps: dire(S, 'cp', [
        ['I’ve never lifted the Cup. At my age, I can’t tell myself “next year” anymore.', 'I won’t hold it against you if it’s no. But if a contender calls, think of me.'],
        [`I love ${S.teams[S.me].city}. But we’re both looking at the same standings.`, 'I’d like to finish my career playing for something in June.'], ['I watched the parade on TV last year. I turned it off before the end.', 'I’ve got one shot left, maybe. It won’t happen here this year. You know it as well as I do.'], ['My dad has kept an empty spot on his mantel since I was twelve.', 'If you can send me to a team that goes deep, I’d leave with no hard feelings.']]) },
        [['All right, I’ll find you a contender.', ind(`Pleases ${p.l}`, '', 'You’re committing: he expects to leave before the deadline')], ['I need you here.', ind('', `Upsets ${p.l} a lot`)], ['Finish your career here, we’ll celebrate you.', ind('Pleases the fans', '', 'He announces it: this is his last season')]]);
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
      Co.poste(S, `offre:${S.yr}:${o.id}`, { dos: 'echange', de: Co.nomDG(p.t, S), role: `${S.teams[p.t].city} ${S.teams[p.t].nick}`, eq: p.t, offre: o.id, termes: Co.termes(S, o), suj: `${p.l} wants to chase the Cup`, corps: [`${nom(p)} is ${p.age} and has never won. He came to me with a short list of teams. Yours is at the top.`, 'I owe him that much. I’ll let you have him at a friendly price, but decide fast.'] });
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
      Cour().poste(S, `rt:${S.yr}:merci:${i}`, { dos: 'direction', de: nom(p), role: 'Former player', joueur: i, suj: ok ? 'Thank you' : 'Not what I was hoping for', corps: ok ? [dire(S, 'mer', [`My bags are packed. ${S.teams[p.t].city} is a real chance.`, `First practice in ${S.teams[p.t].city} this morning. You can tell they’re playing for keeps here.`]), 'You didn’t have to. The guys saw what you did.'] : [`${S.teams[p.t].city} isn’t really a contender.`, 'I’ll play my game. But we didn’t understand each other.'] });
    } else if (!Tr().ouvert(S)) {
      delete e.prom; bouge(p, -15); tous(S, -2); Eng.parole?.(S, p, false);
      Cour().poste(S, `rt:${S.yr}:rate:${i}`, { dos: 'direction', de: nom(p), role: 'Player', joueur: i, suj: 'I’m still here', corps: ['The deadline has passed. You told me you’d find me a contender.', 'I’ll finish the season. Don’t ask me to smile.'] });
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
    ecrire(S, `retour:${p.i}`, 'retour', p, { role: 'Retired', suj: dire(S, 'rets', ['I miss the room', 'Got a spot left?', 'One last dance']), corps: [chez ? dire(S, 'retm', ['Six months of retirement. I’ve painted the shed twice.', 'My partner found a job listing and left it on the table. I think it’s a message.', 'I watch all your games. I yell at the TV. This can’t go on.']) : dire(S, 'reta', [`I retired last summer${S.teams[p.rt.t] ? ` in ${S.teams[p.rt.t].city}` : ''}. I thought I’d miss it less.`, 'We don’t know each other well, but I’ve always loved playing in your arena.', 'I tried golf, fishing and baking bread. None of them are played five-on-five.']), `${dire(S, 'retp', ['I skate every morning, I’m in shape.', 'I train with the local kids. They don’t go easy on me.', 'The doctor checked everything: all good.'])} League minimum, I’ll come help until spring. ${p.p === 'G' ? 'Even as a backup.' : 'Even on the fourth line.'}`] },
      [['Come back. One last dance.', ind('Pleases the fans and the room', '', `One-year contract at the league minimum, rated about ${Eng.ovr(p)}`)], ['Hold on to that good memory.', {}]]);
    return true;
  }
  function revenir(S, p) {
    const c = C();
    if (p.t !== -2) return { non: 'He changed his mind.' };
    if (c.places(S, S.me) >= c.MAX_EFFECTIF) return { non: `Your roster is full: ${((n,m)=>n+" "+(+n===1?m:m+"s"))(c.MAX_EFFECTIF,'player')}. Free up a spot, then answer him.` };
    if (c.contrats(S, S.me) >= c.MAX_CONTRATS) return { non: `You already have ${c.MAX_CONTRATS} contracts. Free up a spot, then answer him.` };
    if (c.marge(S, S.me) < c.minimum(S.yr)) return { non: 'You don’t have the cap space, even at the league minimum.' };
    c.engager(S, p.i, S.me, c.minimum(S.yr), 1);
    Object.assign(p, { inj: 0, c: 80, fo: 0, moral: 88, demande: false, chim: 0, courbe: 'normale', hb: p.hb || [], s: p.s.map(() => 0), q: p.q.map(() => 0), rt: { ann: 1, dit: S.yr } }); p.retour = 1; delete p.retraiteVue; delete p.dern; delete p.eq; delete p.et;
    if (p.p !== 'G') p.a[4] = Math.max(1, p.a[4] - 1);
    const pris = new Set(club(S).filter(x => x !== p).map(x => x.n)); (S.chandails || []).forEach(x => pris.add(x.n)); if (pris.has(p.n)) for (let n = 98; n > 1; n--) if (!pris.has(n)) { p.n = n; break; }
    S.anciens = (S.anciens || []).filter(a => a.i !== p.i); S.candidats = (S.candidats || []).filter(i => i !== p.i);
    tous(S, 2); fans(S, 3);
    Presse().publier(S, { genre: 'Signing', titre: `${p.l} comes out of retirement`, corps: [`${nom(p)}, ${p.age}, signs with ${S.teams[S.me].city} until the end of the season.`, 'He’d been training alone since the fall. He asked for a stall near the door.'] });
    return { mot: `“I’m on the plane.” ${p.l} will wear ${p.n}. Put him in your lines.` };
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
    Cour().poste(S, `rt:${S.yr}:chef`, { dos: 'direction', de: n, role: K().titre(K().par(S, i)), suj: 'My last season', corps: [`${((n,m)=>n+" "+(+n===1?m:m+"s"))(age,'year')} old, thousands of hours on buses and planes. This summer, I’m hanging up my whistle.`, 'I’m telling you early so you have time to look. You’ll find the available names in Team, Staff.'] });
    Presse().note(S, `${n} is coaching a final season behind the bench.`);
    return true;
  }
  const PRENOMS = ['Rémi', 'Owen', 'Émilie', 'Tomas', 'Jonah', 'Félix', 'Grant', 'Karl', 'Dominic', 'Wes', 'Audrey', 'Petr', 'Nolan', 'Sébastien', 'Ingrid', 'Colby', 'Mathis', 'Leif'], FAMILLES = ['Castonguay', 'Radley', 'Garneau', 'Lindahl', 'Pruitt', 'Arsenault', 'Ellery', 'Mäntylä', 'Rancourt', 'Tolliver', 'Lessard', 'Vondra', 'Whitcombe', 'Beaulac', 'Nyquist-Roy', 'Farrow', 'Quesnel', 'Sandvik'];
  const MOTS = ['Winning teams everywhere, in junior and in the minors.', 'Few words, a lot of preparation.', 'Video first, emotion second.', 'Real trust in young players.', 'Defense above all.', 'Lines that change often, and it works.', 'Demanding in practice, calm on game night.', 'Hard-hitting hockey.', 'A tight system: two goals are enough.', 'The puck, all the time.'];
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
    if (v !== undefined) { const p = S.P[v], a = adieux(S, p); Presse().publier(S, { genre: 'End of career', titre: a.titre, corps: [a.texte, `“${a.mot}”`, a.suite] }); }
    const c = moi.map(i => S.P[i]).find(p => p.rt.cap); if (c) succession(S, c);
  }
  function succession(S, c) {
    const l = club(S).filter(p => p.p !== 'G' && !p.rt?.hors && p.k?.an > 0), L = V().leadership, ami = p => { const k = c.i < p.i ? `${c.i}-${p.i}` : `${p.i}-${c.i}`; return (S.liens?.[k]?.f || 0) - (S.liens?.[k]?.h || 0); };
    const a = l.slice().sort((x, y) => L(y) + ami(y) * .25 - L(x) - ami(x) * .25)[0], b = l.filter(p => p !== a).sort((x, y) => L(y) - L(x))[0]; if (!a || !b) return;
    const m = ecrire(S, 'cap', 'cap', c, { role: 'Former captain', joueur: a.i, suj: 'For what comes next', corps: [`I’m leaving a C behind me. If you want my opinion, give it to ${nom(a)}.`, L(a) >= 75 ? 'The guys already listen to him. He just doesn’t realize it.' : L(a) >= 60 ? 'He doesn’t talk loud, but when he talks, the chatter stops.' : 'He’s not a hundred percent ready. Neither was I.', `Some will talk to you about ${de(b.l)} case. It’s your decision. I just wanted to tell you before I clean out my stall.`] },
      [[`The C goes to ${a.l}.`, ind(`Pleases ${a.l} and the room`)], [`I prefer ${b.l}.`, ind(`Pleases ${b.l}`, `${a.l} won’t like it`)], ['The room will vote.', ind('Pleases the room a little')]]);
    if (m) { m.a = a.i; m.b = b.i; }
  }

  /* ---------- L'au revoir ---------- */
  function adieux(S, p) {
    const g = p.p === 'G', car = p.car || [], n = car.reduce((s, c) => s + (c.s?.[0] || 0), 0), som = k => car.reduce((s, c) => s + (c.s?.[k] || 0), 0), pts = c => (c.s?.[1] || 0) + (c.s?.[2] || 0);
    const ch = l => l[Math.floor(jet({ ...S, yr: p.rt?.fini || S.yr }, p.i, 18 + l.length) * l.length)], clubs = [...new Set(car.map(c => c.t))], best = g ? null : car.slice().sort((a, b) => pts(b) - pts(a))[0], debut = car[0]?.an;
    const mots = ['I’ve done it all. I want to watch my boys play now.', 'I won’t miss the bruises. I’ll miss the bus.', 'You don’t quit this. One morning you just don’t go back.', 'I got paid to play outside with my friends. Who can say that?', 'I’m leaving on my own two legs. Well, almost.'];
    const suites = ['He wants to coach his kids’ team. He promised not to yell.', 'He’d like to work with the kids on the farm team.', 'He’s taking a year off. His family is betting on two months.', 'He bought a woodlot. He doesn’t know how to use a saw yet.', 'He’s going back to school, in the same class as his niece.'];
    const total = passes(p);
    return { titre: ch([`${p.l} hangs up his skates`, `${de(p.l)} final chapter`, `${p.l} bows out`]), saisons: Math.max(p.sais || 0, new Set(car.map(c => c.an)).size), matchs: total, buts: g ? null : som(1), pts: g ? null : som(1) + som(2), depuis: total > n ? debut : null,
      texte: `${nom(p)} retires at ${p.age}, after ${((n,m)=>n+" "+(+n===1?m:m+"s"))(total,'game')}${p.rt?.blesse ? '. His body decided before he did.' : clubs.length > 1 && total <= n ? ` and ${clubs.length} jerseys since ${debut}.` : '. ' + ch(['He leaves the way he played: quietly.', 'He cleaned out his stall himself, one drawer at a time.', 'He left a puck in the youngest guy’s stall.'])}`,
      mot: p.rt?.blesse ? ch(['I would’ve liked to choose the date. But I have no regrets.', 'My knee voted. I lost.', 'I got more than I asked for. I’m good.'].filter(x => x[4] !== 'g' || /genou/.test(p.rt?.iw || ''))) : ch(mots), suite: ch(suites),
      best: best && pts(best) ? { an: best.an, b: best.s[1], pts: pts(best), t: best.t } : null };
  }
  const bilanEte = S => S.retr?.ete?.yr === S.yr ? { ...S.retr.ete, staff: (S.retr.staff || []).filter(x => x.yr === S.yr) } : null;

  /* ---------- Tes réponses ---------- */
  function repondre(S, m, n) {
    const p = S.P[m.joueur], fin = (mot, x) => { m.etat = 'repondu'; m.reponse = m.options[n][0]; return m.suite = x ? mot : `“${mot}”`; }, parti = m.retr !== 'retour' && m.retr !== 'cap' && p.t !== S.me;
    if (parti) return fin(`${p.l} is no longer on your team.`, 1);
    if (m.retr === 'mot') {
      if (m.options.length === 2) { if (n === 0) { annoncer(S, p); return fin('A farewell tour, me? Well. If it can help the group.'); } rt(p).ann = 1; bouge(p, 5); return fin('Thanks. I like it better that way.'); }
      if (n === 0) { const ok = V().moral(p) >= 50; rt(p).adj = ok ? .28 : .1; rt(p).conv = 1; bouge(p, 5); return fin(ok ? 'That’s good to hear. Let me talk about it at home.' : 'That’s kind. But it’s not just about being needed.'); }
      if (n === 1) return fin('All right. I’ll let you know.');
      annoncer(S, p); return fin('So it’s decided. Let’s do it properly.');
    }
    if (m.retr === 'bless') {
      if (n === 0) { garder(p); bouge(p, -4); return fin('He nodded without a word. His name goes on injured reserve, no date.', 1); }
      if (n === 1) { rt(p).essai = p.iw || 'blessure'; bouge(p, 8); return fin('You won’t regret it. I’m at the gym tomorrow morning.'); }
      garder(p); p.rt.ann = 1; bouge(p, 6); tous(S, 1);
      Presse().publier(S, { genre: 'Retirement', titre: `${p.l} won’t play again`, corps: [`${nom(p)}, ${p.age}, ends his career because of an injury (${p.iw}).`, `He stays with the group until summer. ${S.teams[S.me].city} promised him a place afterward.`] });
      return fin('I needed someone to tell me. Thank you.');
    }
    if (m.retr === 'coupe') {
      if (n === 0) { etat(S).prom = p.i; bouge(p, 6); if (!(S.bloc ||= []).includes(p.i) && S.bloc.length < Tr().MAX_BLOC) { p.blocAn = S.yr; S.bloc.push(p.i); } return fin(`${p.l} is on the block. The market closes soon: you have until the deadline.`, 1); }
      if (n === 1) { bouge(p, -8); return fin('I understand. That doesn’t mean it doesn’t hurt.'); }
      annoncer(S, p); return fin('Finish here... Yeah. Maybe that’s the right way.');
    }
    if (m.retr === 'retour') {
      if (n === 1) return fin('You’re probably right. I’ll go paint the fence.');
      const r = revenir(S, p); return r.non ? r.non : fin(r.mot, 1);
    }
    if (m.retr === 'cap') {
      const a = S.P[m.a], b = S.P[m.b], ici = x => x.t === S.me, vote = club(S).filter(x => x.p !== 'G' && !x.rt?.hors).sort((x, y) => V().leadership(y) - V().leadership(x))[0], x = n === 0 ? a : n === 1 ? b : vote;
      if (!x || !ici(x)) return fin('He’s no longer on your team.', 1);
      S.capitaine = x.i; bouge(x, 8); if (n === 0) tous(S, 3); if (n === 1 && ici(a)) bouge(a, -6); if (n === 2) tous(S, 1);
      V().assurer(S); Presse().note(S, `${nom(x)} is the new captain in ${S.teams[S.me].city}.`);
      return fin(n === 0 ? `You’ll see, he’ll grow into that jersey. ${x.l} is your captain.` : n === 1 ? `You’re the boss. ${x.l} is your captain.` : `The room chose ${x.l}.`, n === 2);
    }
    return null;
  }
  // Sans réponse dans les délais
  function echu(S, m) {
    const p = S.P[m.joueur];
    if (m.retr === 'bless' && p.t === S.me && p.inj && !p.rt?.hors) { garder(p); return 'The medical staff made the call: he stays on injured reserve, no return date.'; }
    if ((m.retr === 'mot' || m.retr === 'coupe') && p.t === S.me) { bouge(p, -5); if (m.retr === 'mot') rt(p).adj = -.05; return 'With no answer, he draws his own conclusions.'; }
    if (m.retr === 'cap') return 'The room settled it among themselves.';
    return 'He didn’t wait any longer.';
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
