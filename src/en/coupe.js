/* Fabriqué par outils/anglais.js à partir de src/coupe.js : ne pas modifier ici. */
/* Gagner la Coupe : le chemin parcouru, à qui le capitaine la passe en premier, et le lendemain. Aucun accès à la page.
   S.coupe = { an, i, genre, scene, mots[], change[] } une fois la Coupe remise ; sans réponse, le capitaine choisit. */
const Coupe = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const Vi = () => typeof Vie !== 'undefined' ? Vie : require('./vie.js');
  const V = () => typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js');
  const Presse = () => typeof News !== 'undefined' ? News : require('./news.js');
  const Cour = () => typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js');
  const Ret = () => typeof Retraite !== 'undefined' ? Retraite : require('./retraite.js');
  const borne = x => Math.max(0, Math.min(100, x)), nom = p => `${p.f} ${p.l}`;
  const dire = (S, cle, l) => Vi().dire(S, 'cup_' + cle, l);
  const bouge = (p, d) => { p.moral = borne(V().moral(p) + d); };

  const gagnee = S => S.ph === 'done' && S.champ === S.me && !!S.po;
  const remise = S => S.coupe?.an === S.yr ? S.coupe : null;
  const club = S => Eng.roster(S, S.me);
  const capitaine = S => S.P[S.capitaine]?.t === S.me ? S.P[S.capitaine] : club(S).sort((a, b) => V().leadership(b) - V().leadership(a))[0];

  // Chaque série gagnée, dans l'ordre : [adversaire, mes victoires, les siennes]
  function chemin(S) {
    return S.po.map((r, n) => { const s = r.find(x => x.a === S.me || x.b === S.me); if (!s) return null; const k = s.a === S.me ? 0 : 1; return { ronde: n, der: n === S.po.length - 1, t: k ? s.a : s.b, v: s.w[k], d: s.w[1 - k] }; }).filter(Boolean);
  }
  function vedette(S) {
    const x = (S.aw || []).find(a => a[0] === 'Playoff MVP Trophy'), p = x && S.P[x[1]]; if (!p) return null;
    const q = p.q, g = p.p === 'G';
    return { p, n: g ? q[1] : q[1] + q[2], mot: g ? 'wins' : 'points', fiche: g ? x[2] : `${q[1]} goal${q[1] !== 1 ? 's' : ''}, ${q[2]} assist${q[2] !== 1 ? 's' : ''} in ${((n,m)=>n+" "+(+n===1?m:m+"s"))(q[0],'game')}` };
  }

  /* ---------- À qui la passer ---------- */
  const saisons = p => new Set((p.car || []).map(c => c.an)).size + 1;
  const GENRES = {
    veteran: { effet: 'The room won’t forget this gesture.', ch: ['The room', 'The whole group saw who you respect.'] },
    gardien: { effet: 'He’ll trust you more on future contracts.', ch: ['His trust in you', 'Stronger. It’ll count at the negotiating table.'] },
    jeune: { effet: 'He gains confidence for what’s next.', ch: ['His composure', 'He’ll play the big moments with more confidence.'] },
    blesse: { effet: 'Nobody forgot him, and he’ll remember that.', ch: ['His ties with the group', 'Closer to his teammates than before his injury.'] },
    meneur: { effet: 'He gave everything, and the group knows it.', ch: ['His morale', 'He feels recognized for what he did.'] },
  };
  function candidats(S) {
    const cap = capitaine(S), l = club(S).filter(p => p !== cap), pris = new Set(), out = [];
    const mettre = (genre, p, n, mot, texte) => { if (!p || pris.has(p.i) || out.length >= 4) return; pris.add(p.i); out.push({ genre, i: p.i, n, mot, texte, effet: GENRES[genre].effet }); };
    const joue = p => p.q[0] > 0, finit = p => p.rt?.ann;
    const vet = l.filter(p => p.age >= 30 && !Ret().coupe(S, p)).sort((a, b) => (finit(b) ? 1 : 0) - (finit(a) ? 1 : 0) || b.age - a.age || saisons(b) - saisons(a))[0];
    if (vet) { const s = saisons(vet); mettre('veteran', vet, vet.age, 'yrs', `${s > 1 ? `${((n,m)=>n+" "+(+n===1?m:m+"s"))(s,'season')}, his first Cup.` : 'He waited for it his whole career.'}${finit(vet) ? ' It was his last season.' : ''}`); }
    const g = l.filter(p => p.p === 'G' && p.q[0] >= 8).sort((a, b) => b.q[0] - a.q[0])[0];
    if (g) mettre('gardien', g, g.q[1], 'wins', `Your goalie. ${g.q[6] ? `${g.q[6]} shutout${g.q[6] !== 1 ? 's' : ''} in the playoffs.` : `${((n,m)=>n+" "+(+n===1?m:m+"s"))(g.q[0],'start')} in the playoffs.`}`);
    const b = l.filter(p => p.inj >= 7).sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0];
    const j = l.filter(p => p.age <= 23 && joue(p) && !p.inj).sort((a, b) => a.age - b.age || b.q[0] - a.q[0])[0];
    if (j) mettre('jeune', j, j.age, 'yrs', `${saisons(j) === 1 ? 'His first season' : 'The youngest in the group'}, and already ${j.q[0]} playoff game${j.q[0] !== 1 ? 's' : ''}.`);
    if (b) mettre('blesse', b, b.q[0], b.q[0] > 1 ? 'games' : 'game', `Injured, ${b.q[0] ? 'he couldn’t finish the playoffs.' : 'he watched it all from the stands.'}`);
    const pts = p => p.q[1] + p.q[2];
    for (const p of l.filter(p => p.p !== 'G' && joue(p) && !p.inj).sort((a, b) => pts(b) - pts(a)).slice(0, 6)) if (out.length < 4) mettre('meneur', p, pts(p), pts(p) > 1 ? 'points' : 'point', `${p.q[0]} playoff games, ${p.q[1]} goal${p.q[1] !== 1 ? 's' : ''}.`);
    return out;
  }

  /* ---------- Ce qu'on en dit ---------- */
  const SCENES = {
    veteran: ['{p} held it for a long time without raising it. Then up it went, and nobody heard what came next.', '{p} looked at the Cup, then the ceiling, then his gloves. In the end, he raised it.', '{p} skated around the rink twice. Nobody dared ask him to pass it.'],
    gardien: ['{p} grabbed it with his big mitts and nearly dropped it. One last save.', '{p} kept his mask on to raise it. He was crying and didn’t want it to show.', '{p} raised it in front of his net, right where he spent the whole spring.'],
    jeune: ['{p} asked twice if it was really his turn. Then he took off with it to the far end of the ice.', '{p} wasn’t quite sure how to hold it. You learn fast.', '{p} raised it so fast the photographers missed the shot.'],
    blesse: ['{p} came to get it in dress shoes, at center ice. The whole team tapped their sticks.', '{p} couldn’t lift it alone. Two teammates held it with him.', '{p} hadn’t worn his jersey since the injury. Tonight, he had it on.'],
    meneur: ['{p} yelled so loud they heard him in the last row.', '{p} kissed it, raised it, then handed it to the next guy. Exactly how he plays.', '{p} raised it and pointed at the bench. It was for everyone.'],
  };
  const MOTS = {
    veteran: ['I’d pictured that moment a hundred times. I was wrong every time. Thank you.', 'You didn’t have to do that. I’ll remember it for a long time.', 'My dad called four times last night. He wasn’t talking, he was crying. Thank you.'],
    gardien: ['People mostly talk to a goalie when things go wrong. Thanks for thinking of me.', 'I looked at it longer than at any puck.', 'I thought I’d go last. It touched me.'],
    jeune: ['My mom has put the picture everywhere. Everywhere. Thanks for the chance.', 'I thought it was a mistake. Thank you for believing in me.', 'I didn’t sleep. I want to do it again next year.'],
    blesse: ['Watching the others play was the hardest thing I’ve done. Last night, I was on the team.', 'I thought I’d be the forgotten one in the picture. Thank you.', 'I’ll be ready in October. I owe you that.'],
    meneur: ['We’ve worked for this since the first day of camp. Thanks for noticing.', 'I already can’t wait to do it again. Give me a week.', 'This group is special. Keep it together if you can.'],
  };
  const PROPRIO = [['I didn’t sleep', 'I spent the night answering people I don’t know. Take your week, you’ve earned it.'], ['Congratulations', 'When I handed you this team, this is the night I was thinking of. Thank you.'], ['The Cup is home', 'I saw it this morning in the lobby. I stood there ten minutes without saying a word.'], ['What a night', 'My neighbors honked until four in the morning. For once, I thanked them.']];
  const RONDES = n => n === 7 ? 'seven' : n === 6 ? 'six' : n === 5 ? 'five' : 'four';
  function article(S) {
    const c = S.teams[S.me], l = chemin(S), f = l.at(-1), adv = S.teams[f.t], v = vedette(S), rang = Eng.table(S).findIndex(x => x.t === S.me) + 1;
    const dur = l.filter(x => x.d === 3), deja = (S.hist || []).filter(h => h.ct === S.me).length > 1;
    const titre = deja ? dire(S, 'tit2', [`${c.city} does it again`, `${c.city} again`, `The ${c.nick} come back for more`]) : dire(S, 'tit', [`${c.city}, at last`, `The Cup is in ${c.city}`, `The ${c.nick} on top`]);
    return { titre, corps: [
      `The ${c.nick} beat ${adv.city} in ${((n,m)=>n+" "+(+n===1?m:m+"s"))(RONDES(f.v + f.d),'game')} to lift the War Room Cup.`,
      rang === 1 ? 'First in the season, last standing in the spring: nobody found the answer.' : rang > 16 ? `${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(rang)} in the standings, they weren’t on anyone’s list.` : `${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(rang)} overall, they found their best hockey at the right time.`,
      dur.length ? `It took a seventh game against ${dur.map(x => S.teams[x.t].city).join(' and ')}.` : 'Not one series went to seven games.',
      ...(v ? [`${nom(v.p)} is named playoff MVP: ${v.fiche}.`] : [])] };
  }

  function remettre(S, i, seul) {
    if (!gagnee(S) || remise(S)) return remise(S);
    const x = candidats(S).find(c => c.i === i) || candidats(S)[0]; if (!x) return null;
    const p = S.P[x.i], cap = capitaine(S), rs = (a, b, n) => { if (a !== b) Vi().rapprocher(S, a.i, b.i, n); };
    const mv = () => { const l = club(S); return l.reduce((s, p) => s + V().moral(p), 0) / l.length; };
    const m0 = mv(), f0 = S.fans ?? 55;
    for (const q of club(S)) bouge(q, 6);
    S.fans = borne(f0 + 12); S.confiance = borne((S.confiance ?? 60) + 10);
    bouge(p, 8); rs(cap, p, 14);
    if (x.genre === 'veteran') for (const q of club(S)) bouge(q, 2);
    if (x.genre === 'gardien') p.mef = { t: S.me, v: Math.max(-2, (p.mef?.t === S.me ? p.mef.v : 0) - 1) };
    if (x.genre === 'jeune') Eng.vivre(S, p, 'honneur');
    if (x.genre === 'blesse') for (const q of club(S).filter(q => q !== p && q !== cap).sort((a, b) => V().leadership(b) - V().leadership(a)).slice(0, 3)) rs(q, p, 10);
    (p.fil ||= []).push([`${2025 + S.yr}-${String(26 + S.yr).slice(-2)}`, 'The first to receive the Cup from his captain’s hands']);
    const c = S.teams[S.me], pr = dire(S, 'pro', PROPRIO), mot = dire(S, 'mot_' + x.genre, MOTS[x.genre]), art = article(S);
    const rep = (S.reputFil || []).find(r => r.yr === S.yr && r.motif === 'Cup champion');
    S.coupe = { an: S.yr, i: p.i, genre: x.genre, seul: !!seul, scene: dire(S, 'sc_' + x.genre, SCENES[x.genre]).replace('{p}', p.l),
      mots: [['In the papers', art.titre, art.corps[0]], ['Your owner', ...pr], [nom(p), 'Thank you', mot]],
      tuiles: [['Reputation', rep ? rep.v : 0], ['Fans', Math.round(S.fans - f0)], ['Morale', Math.round(mv() - m0)]], change: GENRES[x.genre].ch };
    Cour().poste(S, `coupe:pro:${S.yr}`, { dos: 'proprio', de: 'Owner’s office', role: c.city, suj: pr[0], corps: [pr[1]] });
    Cour().poste(S, `coupe:mot:${S.yr}`, { dos: 'direction', de: nom(p), role: 'Player', joueur: p.i, suj: 'Thank you for the Cup', corps: [mot] });
    Presse().note(S, `${cap.l} handed the Cup to ${p.l} first.`);
    return S.coupe;
  }
  return { gagnee, remise, chemin, vedette, candidats, capitaine, article, remettre };
})();
if (typeof module !== 'undefined') module.exports = Coupe;
