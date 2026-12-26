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
    const x = (S.aw || []).find(a => a[0] === 'Trophée des Séries'), p = x && S.P[x[1]]; if (!p) return null;
    const q = p.q, g = p.p === 'G';
    return { p, n: g ? q[1] : q[1] + q[2], mot: g ? 'victoires' : 'points', fiche: g ? x[2] : `${q[1]} but${q[1] > 1 ? 's' : ''}, ${q[2]} passe${q[2] > 1 ? 's' : ''} en ${q[0]} matchs` };
  }

  /* ---------- À qui la passer ---------- */
  const saisons = p => new Set((p.car || []).map(c => c.an)).size + 1;
  const GENRES = {
    veteran: { effet: 'Le vestiaire n’oubliera pas ce geste.', ch: ['Le vestiaire', 'Tout le groupe a vu qui tu respectes.'] },
    gardien: { effet: 'Il te fera plus confiance aux prochains contrats.', ch: ['Sa confiance en toi', 'Plus forte. Ça comptera à la table des négociations.'] },
    jeune: { effet: 'Il prend de l’assurance pour la suite.', ch: ['Son sang-froid', 'Il jouera les gros moments avec plus d’assurance.'] },
    blesse: { effet: 'Personne ne l’a oublié, et il va s’en souvenir.', ch: ['Ses liens avec le groupe', 'Plus proche de ses coéquipiers qu’avant sa blessure.'] },
    meneur: { effet: 'Il a tout donné, le groupe le sait.', ch: ['Son moral', 'Il se sent reconnu pour ce qu’il a fait.'] },
  };
  function candidats(S) {
    const cap = capitaine(S), l = club(S).filter(p => p !== cap), pris = new Set(), out = [];
    const mettre = (genre, p, n, mot, texte) => { if (!p || pris.has(p.i) || out.length >= 4) return; pris.add(p.i); out.push({ genre, i: p.i, n, mot, texte, effet: GENRES[genre].effet }); };
    const joue = p => p.q[0] > 0, finit = p => p.rt?.ann;
    const vet = l.filter(p => p.age >= 30 && !Ret().coupe(S, p)).sort((a, b) => (finit(b) ? 1 : 0) - (finit(a) ? 1 : 0) || b.age - a.age || saisons(b) - saisons(a))[0];
    if (vet) { const s = saisons(vet); mettre('veteran', vet, vet.age, 'ans', `${s > 1 ? `${s} saisons, sa première Coupe.` : 'Il l’a attendue toute sa carrière.'}${finit(vet) ? ' C’était sa dernière saison.' : ''}`); }
    const g = l.filter(p => p.p === 'G' && p.q[0] >= 8).sort((a, b) => b.q[0] - a.q[0])[0];
    if (g) mettre('gardien', g, g.q[1], 'victoires', `Ton gardien. ${g.q[6] ? `${g.q[6]} blanchissage${g.q[6] > 1 ? 's' : ''} en séries.` : `${g.q[0]} départs en séries.`}`);
    const b = l.filter(p => p.inj >= 7).sort((a, b) => Eng.ovr(b) - Eng.ovr(a))[0];
    const j = l.filter(p => p.age <= 23 && joue(p) && !p.inj).sort((a, b) => a.age - b.age || b.q[0] - a.q[0])[0];
    if (j) mettre('jeune', j, j.age, 'ans', `${saisons(j) === 1 ? 'Sa première saison' : 'Le plus jeune du groupe'}, et déjà ${j.q[0]} match${j.q[0] > 1 ? 's' : ''} de séries.`);
    if (b) mettre('blesse', b, b.q[0], b.q[0] > 1 ? 'matchs' : 'match', `Blessé, ${b.q[0] ? 'il n’a pas pu finir les séries.' : 'il a tout regardé des gradins.'}`);
    const pts = p => p.q[1] + p.q[2];
    for (const p of l.filter(p => p.p !== 'G' && joue(p) && !p.inj).sort((a, b) => pts(b) - pts(a)).slice(0, 6)) if (out.length < 4) mettre('meneur', p, pts(p), pts(p) > 1 ? 'points' : 'point', `${p.q[0]} matchs de séries, ${p.q[1]} but${p.q[1] > 1 ? 's' : ''}.`);
    return out;
  }

  /* ---------- Ce qu'on en dit ---------- */
  const SCENES = {
    veteran: ['{p} l’a tenue longtemps sans la soulever. Puis il l’a levée, et personne n’a entendu la suite.', '{p} a regardé la Coupe, puis le plafond, puis ses gants. Il a fini par la lever.', '{p} a fait le tour de la patinoire deux fois. Personne n’a osé lui demander de la passer.'],
    gardien: ['{p} l’a prise avec ses grosses mitaines et a failli l’échapper. Un dernier arrêt.', '{p} a gardé son masque sur la tête pour la soulever. Il pleurait, et il ne voulait pas que ça paraisse.', '{p} l’a levée devant son filet, là où il a passé tout le printemps.'],
    jeune: ['{p} a demandé deux fois si c’était bien à lui. Puis il est parti avec, au bout de la patinoire.', '{p} ne savait pas trop comment la tenir. Ça s’apprend vite.', '{p} l’a soulevée tellement vite que les photographes ont raté la photo.'],
    blesse: ['{p} est venu la chercher en souliers, au milieu de la glace. Toute l’équipe a frappé du bâton.', '{p} ne pouvait pas la lever seul. Deux coéquipiers l’ont tenue avec lui.', '{p} n’avait pas mis son chandail depuis sa blessure. Ce soir, il l’avait.'],
    meneur: ['{p} a crié si fort qu’on l’a entendu jusque dans la dernière rangée.', '{p} l’a embrassée, levée, puis l’a tendue au suivant. Exactement comme il joue.', '{p} l’a soulevée et a montré le banc du doigt. C’était pour tout le monde.'],
  };
  const MOTS = {
    veteran: ['J’ai imaginé ce moment-là cent fois. Je m’étais trompé à chaque fois. Merci.', 'Tu avais pas à faire ça. Je vais m’en souvenir longtemps.', 'Mon père a appelé quatre fois hier soir. Il parlait pas, il pleurait. Merci.'],
    gardien: ['Un gardien, on lui parle surtout quand ça va mal. Merci d’y avoir pensé.', 'Je l’ai regardée plus longtemps que n’importe quelle rondelle.', 'Je pensais passer en dernier. Ça m’a touché.'],
    jeune: ['Ma mère a mis la photo partout. Partout. Merci pour la chance.', 'Je pensais que c’était une erreur. Merci de croire en moi.', 'J’ai pas dormi. Je veux recommencer l’an prochain.'],
    blesse: ['Regarder les autres jouer, c’est ce que j’ai fait de plus dur. Hier, j’étais dans l’équipe.', 'Je pensais être l’oublié de la photo. Merci.', 'Je serai prêt en octobre. Je te le dois.'],
    meneur: ['On a travaillé pour ça depuis le premier jour du camp. Merci de l’avoir remarqué.', 'J’ai déjà hâte de recommencer. Laisse-moi une semaine.', 'Le groupe est spécial. Garde-le ensemble si tu peux.'],
  };
  const PROPRIO = [['Je n’ai pas dormi', 'J’ai passé la nuit à répondre à des gens que je ne connais pas. Prends ta semaine, tu l’as méritée.'], ['Bravo', 'Quand je t’ai confié ce club, c’est à ce soir-là que je pensais. Merci.'], ['La Coupe est à la maison', 'Je l’ai vue ce matin dans le hall. Je suis resté dix minutes devant sans rien dire.'], ['Quelle soirée', 'Mes voisins ont klaxonné jusqu’à quatre heures. Pour une fois, je les ai remerciés.']];
  const RONDES = n => n === 7 ? 'sept' : n === 6 ? 'six' : n === 5 ? 'cinq' : 'quatre';
  function article(S) {
    const c = S.teams[S.me], l = chemin(S), f = l.at(-1), adv = S.teams[f.t], v = vedette(S), rang = Eng.table(S).findIndex(x => x.t === S.me) + 1;
    const dur = l.filter(x => x.d === 3), deja = (S.hist || []).filter(h => h.ct === S.me).length > 1;
    const titre = deja ? dire(S, 'tit2', [`${c.city} remet ça`, `Encore ${c.city}`, `Les ${c.nick} en redemandent`]) : dire(S, 'tit', [`${c.city}, enfin`, `La Coupe est à ${c.city}`, `Les ${c.nick} au sommet`]);
    return { titre, corps: [
      `Les ${c.nick} ont battu ${adv.city} en ${RONDES(f.v + f.d)} matchs pour soulever la Coupe War Room.`,
      rang === 1 ? 'Premiers en saison, derniers debout au printemps : personne n’a trouvé la solution.' : rang > 16 ? `${rang}es au classement, ils n’étaient sur la liste de personne.` : `${rang}es au classement général, ils ont trouvé leur meilleur hockey au bon moment.`,
      dur.length ? `Il a fallu un septième match contre ${dur.map(x => S.teams[x.t].city).join(' et ')}.` : 'Pas une seule série ne s’est rendue à sept matchs.',
      ...(v ? [`${nom(v.p)} est nommé meilleur joueur des séries : ${v.fiche}.`] : [])] };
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
    (p.fil ||= []).push([`${2025 + S.yr}-${String(26 + S.yr).slice(-2)}`, 'Le premier à recevoir la Coupe des mains de son capitaine']);
    const c = S.teams[S.me], pr = dire(S, 'pro', PROPRIO), mot = dire(S, 'mot_' + x.genre, MOTS[x.genre]), art = article(S);
    const rep = (S.reputFil || []).find(r => r.yr === S.yr && r.motif === 'Champion de la Coupe');
    S.coupe = { an: S.yr, i: p.i, genre: x.genre, seul: !!seul, scene: dire(S, 'sc_' + x.genre, SCENES[x.genre]).replace('{p}', p.l),
      mots: [['Dans les journaux', art.titre, art.corps[0]], ['Ton propriétaire', ...pr], [nom(p), 'Merci', mot]],
      tuiles: [['Réputation', rep ? rep.v : 0], ['Partisans', Math.round(S.fans - f0)], ['Moral', Math.round(mv() - m0)]], change: GENRES[x.genre].ch };
    Cour().poste(S, `coupe:pro:${S.yr}`, { dos: 'proprio', de: 'Bureau du propriétaire', role: c.city, suj: pr[0], corps: [pr[1]] });
    Cour().poste(S, `coupe:mot:${S.yr}`, { dos: 'direction', de: nom(p), role: 'Joueur', joueur: p.i, suj: 'Merci pour la Coupe', corps: [mot] });
    Presse().note(S, `${cap.l} a passé la Coupe à ${p.l} en premier.`);
    return S.coupe;
  }
  return { gagnee, remise, chemin, vedette, candidats, capitaine, article, remettre };
})();
if (typeof module !== 'undefined') module.exports = Coupe;
