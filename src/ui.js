/* Interface du jeu. La partie est l'objet S ; chaque écran est redessiné à partir de S. */
{
  const $ = i => document.getElementById(i), app = $('app'), dlg = $('dlg'), live = $('live');
  const esc = x => String(x).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  let S = null, tab = 'bureau', sub = { bureau: 'auj', equipe: 'trios', ligue: 'class', nouv: 'club', dep: 'cuv', fin: 'bud', reg: 'match' }, month = null, seen = null, undo = [], pickMe = null, ldr = 'apercu';
  // Un joueur sans club (agent libre, retraité, espoir) n'a pas d'équipe : un club neutre évite de planter l'écran
  const SANS_CLUB = { id: -1, city: 'Sans club', nick: 'Sans club', ab: '–', c1: '#566070', c2: '#e6e8eb' };
  const P = i => S.P[i], T = i => S.teams[i] || SANS_CLUB, me = () => S.teams[S.me];
  // Une liste de joueurs se lit par position
  const parPoste = (l, titre, rendu, de = x => x) => [['F', 'Attaquants'], ['D', 'Défenseurs'], ['G', 'Gardiens']].map(([c, n]) => { const g = l.filter(x => E.cat(de(x)) === c); return g.length ? titre(n) + g.map(rendu).join('') : ''; }).join('');
  const nm = p => esc(p.f[0] + '. ' + p.l), full = p => esc(p.f + ' ' + p.l), sg = n => (n > 0 ? '+' : '') + n, pct = x => x.toFixed(3).replace('0.', ',').replace('1.', '1,'), dec = (x, n = 2) => x.toFixed(n).replace('.', ',');
  const day = (d, o = { day: 'numeric', month: 'short' }) => new Date(Date.UTC(2025 + S.yr, 9, 2 + d)).toLocaleDateString('fr-CA', { ...o, timeZone: 'UTC' }).replace(/(^|\s)1 (?=\p{L})/u, '$11er ');
  const ords = n => n === 1 ? '1er' : n + 'e', rangDe = (x, n) => x && x.w + x.l + x.o ? ords(n) : '–', mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const PN = { C: 'Centre', AG: 'Ailier gauche', AD: 'Ailier droit', D: 'Défenseur', G: 'Gardien' };
  const pot9 = p => `<span class="fl9">${Potentiel.vu(S, p).court}</span>`; // la fourchette de potentiel, en une ou deux lettres
  const lk = (p, x) => `<button class="lk" data-a="player:${p.i}">${x || nm(p)}</button>`;

  /* Monogrammes d'équipe */
  const crest = (t, w = 30) => Logos.de(t) ? `<span class="logo9" aria-hidden="true" data-lg="${esc(t.ab)}" style="width:${w}px;height:${w}px"></span>` : `<span class="mono" aria-hidden="true" style="--eq:${t.c1};--eq2:${t.c2};width:${w}px;height:${Math.round(w * .8)}px;--fs:${Math.max(9, Math.round(w * .34))}px">${esc(t.ab)}</span>`;
  const tm = (t, long) => `<span class="tm">${crest(t, 24)}${esc(long ? t.city : t.ab)}</span>`;
  const board = (a, h, score, status) => {
    const TB = E.table(S), side = t => { const x = TB.find(z => z.t === t); return `<div class="side">${crest(T(t), 58)}<b>${esc(T(t).ab)}</b><small>${x.w}-${x.l}-${x.o}</small></div>`; };
    return `<div class="board" style="--away:${T(a).c1};--home:${T(h).c1}">${side(a)}${score ? `<span class="pts">${score[0]}</span>` : ''}<span class="etat">${status}</span>${score ? `<span class="pts">${score[1]}</span>` : ''}${side(h)}</div>`;
  };
  // Un match extérieur : le terrain du stade autour, des bandes de bois, une glace bleutée et rayée, et la neige qui tombe
  const terrain47 = x => { const g = x.temp <= 1; return `<defs><linearGradient id="gd47" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2f1fa"/><stop offset=".5" stop-color="#bcdcee"/><stop offset="1" stop-color="#d5e9f5"/></linearGradient></defs><rect x="-103" y="-45.500" width="206" height="91" rx="5" fill="${g ? '#dfe8ef' : '#2f6b3c'}"/>${[-80, -40, 0, 40, 80].map(k => `<rect x="${k - 10}" y="-45.500" width="20" height="91" fill="${g ? '#cfdbe4' : '#37794a'}"/>`).join('')}`; };
  const rayures47 = '<path d="M-92-20q30 14 62 2M-60 34q28-16 50-4M-18-34q24 20 58 8M12 30q30-20 66-6M40-14q18 12 44 4M-88 10q14 12 34 10" fill="none" stroke="#fff" stroke-width=".7" opacity=".8"/>';
  const neige47 = x => !x.neige ? '' : `<g class="neige47" fill="#fff" stroke="#7fa6bf" stroke-width=".25" aria-hidden="true">${[0, 1].map(n => `<g>${[...Array(26)].map((_, i) => { const k = i * 37 + n * 19, r = .5 + (k % 5) * .14; return [-91, 0].map(y => `<circle cx="${-100 + (k * 13) % 200}" cy="${y - 45 + (k * 29) % 91}" r="${r}"/>`).join(''); }).join('')}</g>`).join('')}</g>`;
  const rink = (inner = '', c = '#c9d6dc', bare = false, x = null) => `<svg class="rink" viewBox="-103 -45.500 206 91" role="img" aria-label="${x ? 'Patinoire extérieure' : 'Patinoire'}">${x ? terrain47(x) : ''}<rect x="-101" y="-43.500" width="202" height="87" rx="27" fill="${x ? 'url(#gd47)' : '#fff'}" stroke="${x ? '#8a5a34' : c}" stroke-width="2.500"/><clipPath id="rk"><rect x="-100" y="-42.500" width="200" height="85" rx="26"/></clipPath><g clip-path="url(#rk)"><path d="M-26-43v86M26-43v86" stroke="#2456b8" stroke-width="2"/><path d="M0-43v86" stroke="#d0213a" stroke-width="2"/>${bare ? '' : `<path d="M-89-43v86M89-43v86" stroke="#d0213a" stroke-width=".7"/><g fill="none" stroke="#d0213a" stroke-width=".7"><circle cx="-69" cy="-22" r="15"/><circle cx="-69" cy="22" r="15"/><circle cx="69" cy="-22" r="15"/><circle cx="69" cy="22" r="15"/><circle r="15" stroke="#2456b8"/></g><path d="M-89-5a7 7 0 0 1 0 10zM89-5a7 7 0 0 0 0 10z" fill="#bfe0f5" stroke="#d0213a" stroke-width=".6"/><g fill="#d0213a"><circle cx="-69" cy="-22" r="1.300"/><circle cx="-69" cy="22" r="1.300"/><circle cx="69" cy="-22" r="1.300"/><circle cx="69" cy="22" r="1.300"/></g>`}${x ? rayures47 : ''}</g>${inner}${x ? neige47(x) : ''}</svg>`;

  /* ---------- Sauvegarde : appareil + base privée de l'artefact ---------- */
  const KEY = 'hockey-simule.dg.v2'; // v1 : la ligue à huit clubs, qu'on ne touche pas
  const actuelle = g => g && g.teams && g.teams.length === E.TEAMS.length; let db = null, cloudOK = false, dirty = false, hold = false, tmr, stat = '', writing = false;
  const pack = async s => { try { const b = await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer(); let o = ''; new Uint8Array(b).forEach(c => o += String.fromCharCode(c)); return { gz: btoa(o) }; } catch { return { raw: s }; } };
  const ecrire = g => JSON.stringify(E.compacter(g)), lire = E.ouvrir;
  const unpack = async d => { if (d.raw) return lire(d.raw); const b = Uint8Array.from(atob(d.gz), c => c.charCodeAt(0)); return lire(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text()); };
  const status = x => { stat = x; const e = $('st'); if (e) e.textContent = x; };
  /* La sauvegarde : tout de suite sur l'appareil, puis en ligne au plus une fois par deux minutes, et toujours quand on quitte la page.
     `nonEnvoye` : il reste quelque chose à mettre en ligne. `echecs` : les envois ratés de suite. */
  const RYTHME = 120000, DELAI_ENVOI = 20000, heure = t => new Date(t).toLocaleTimeString('fr-CA', { hour: '2-digit', minute: '2-digit' });
  let nonEnvoye = false, dernierEssai = 0, dernierEnvoi = 0, echecs = 0, bloque = false, plein = false, alerteVue = '';
  const programmer = () => { clearTimeout(tmr); tmr = setTimeout(cloud, vu() ? Math.max(1500, dernierEssai + RYTHME - Date.now()) : 1500); };
  function save() {
    if (!S) return; if (lg) return pousser();
    S.gid ||= Math.random().toString(36).slice(2, 10); S.ts = Date.now(); dirty = nonEnvoye = true;
    const texte = ecrire(S);
    place.poser(texte); programmer(); secourir(texte);
  }
  // Après chaque écriture sur l'appareil
  const place = Place.creer(() => localStorage, KEY, pack, ok => {
    plein = !ok; status(ok ? `Sauvegardée sur cet appareil${dernierEnvoi ? `, en ligne à ${heure(dernierEnvoi)}` : ''}` : 'Sauvegarde impossible sur cet appareil'); alerter();
  });
  // La partie de cet appareil, ou null ; une partie illisible lance une erreur
  async function relire() { const d = place.lire(); if (!d) return null; const g = await unpack(d); if (!actuelle(g)) throw new Error('partie illisible'); return g; }
  // L'avis sous l'en-tête, quand une sauvegarde ne passe pas
  function alerter() {
    const quoi = plein ? 'plein' : echecs >= 3 && navigator.onLine !== false && compte ? 'ligne' : '', b = $('avis-sauv');
    if (!quoi) { b.hidden = true; alerteVue = ''; return; }
    if (alerteVue === quoi) return;
    b.innerHTML = quoi === 'plein' ? '<p><b>Ta partie n’est pas sauvegardée.</b> Cet appareil n’a plus de place. Télécharge une copie avant de fermer.</p><div><button class="btn" data-a="exporter">Télécharger une copie</button></div>'
      : '<p><b>La sauvegarde en ligne ne répond pas.</b> Ta partie reste gardée sur cet appareil.</p><div><button class="btn" data-a="sauvessai">Réessayer</button><button class="btn alt" data-a="avisferme">Fermer</button></div>';
    b.hidden = false;
  }
  function rater() { echecs++; status('Sauvegardée sur cet appareil seulement'); alerter(); }
  function reussir(ts) { echecs = 0; dernierEnvoi = Date.now(); if (S?.ts === ts) nonEnvoye = false; status(`Sauvegardée en ligne à ${heure(dernierEnvoi)}`); alerteVue = 'fini'; alerter(); }
  // Une copie de secours par journée de jeu, sans retarder la partie
  let cleSecours = '', tmrSecours = 0;
  function secourir(texte) {
    const cle = `${S.gid}|${S.yr}|${S.ph}|${S.d}`; if (cle === cleSecours) return; cleSecours = cle;
    const x = E.table(S).find(z => z.t === S.me), fiche = { gid: S.gid, titre: enTeteDate(), detail: `${me().city} ${me().nick}, ${x.w}-${x.l}-${x.o}` };
    clearTimeout(tmrSecours); tmrSecours = setTimeout(async () => { try { await Secours.garder(fiche, place.paquet(texte) || await pack(texte)); } catch { } }, 400);
  }
  let copies = [];
  async function ouvrirSecours() {
    $('filet').hidden = true;
    try { copies = await Secours.liste(); } catch { copies = []; }
    fenetre('Copies de secours', copies.length ? `<p>Le jeu garde une copie après chaque journée. Reprendre une copie remplace ta partie actuelle.</p><ul class="ls">${copies.map((c, i) => `<li><span class="g"><b>${esc(c.titre)}</b><br><span class="mut">${esc(c.detail)}<br>Gardée le ${new Date(c.id).toLocaleDateString('fr-CA', { day: 'numeric', month: 'short' })}, ${heure(c.id).replace(/ /g, '\u00a0')}</span></span><button class="btn alt" data-a="copieprend:${i}">Reprendre</button></li>`).join('')}</ul>` : '<p>Aucune copie pour le moment. La première sera gardée à la prochaine journée.</p>');
  }
  window.ouvrirSecours = ouvrirSecours;
  async function reprendreCopie(i) {
    const c = copies[i]; if (!c || lg) return;
    let g = null; try { g = await unpack(c.paquet); } catch { }
    if (!actuelle(g)) return toast('Cette copie ne se lit pas. Essaies-en une autre.');
    if (!confirm(`Reprendre ta partie du ${c.titre} ? Ce que tu as fait depuis sera perdu.`)) return;
    if (dlg.open) dlg.close(); S = g; hold = false; undo = []; tab = 'bureau'; save(); draw(true); toast('Copie reprise.');
  }
  // Au démarrage, la sauvegarde ne se lit pas : la copie de secours la plus récente prend sa place
  async function reparer() {
    let l = []; try { l = await Secours.liste(); } catch { }
    for (const c of l) {
      let g = null; try { g = await unpack(c.paquet); } catch { }
      if (S) return; // la partie en ligne est arrivée avant
      if (actuelle(g)) { S = g; keep(); draw(true); return toast(`Ta sauvegarde était abîmée. La copie du ${c.titre} est reprise.`); }
    }
  }
  // La dernière version échangée avec le nuage, pour reconnaître le travail d'un autre appareil
  const compter = (page, evenement) => window.compter?.(page, evenement);
  const VU = 'warroom.vu';
  const vu = () => { try { const v = JSON.parse(localStorage.getItem(VU)); return v && v.gid === S?.gid ? v.ts : 0; } catch { return 0; } };
  const marquer = g => { try { localStorage.setItem(VU, JSON.stringify({ gid: g.gid, ts: g.ts })); } catch { } };
  const enLigne = async () => { const s = await db.doc('saves/meta').get(); return s.exists ? s.data() : null; };
  async function envoyer() {
    const ts = S.ts, g = S;
    await db.doc('saves/main').set({ ts, v: 1, ...(await pack(ecrire(g))) });
    await db.doc('saves/meta').set({ ts, gid: g.gid }); marquer({ gid: g.gid, ts });
  }
  // Un autre appareil a écrit depuis notre dernier échange ?
  async function verifier() {
    if (lg || !cloudOK || hold || !S || writing || !compte) return false;
    const m = await enLigne(); if (!m || m.gid !== S.gid || !vu() || m.ts === vu()) return false;
    const s = await db.doc('saves/main').get(); if (!s.exists) return false;
    const g = await unpack(s.data()); if (!actuelle(g)) return false;
    if (Nuage.decider(S.ts, g.ts, vu()) === 'choisir') { hold = g; draw(true); return true; }
    if (g.ts > S.ts) { S = g; keep(); marquer(g); toast('La partie jouée sur ton autre appareil est chargée.'); draw(true); return true; }
    return false;
  }
  async function cloud() {
    clearTimeout(tmr); if (lg || hold || !S) return;
    if (!cloudOK) { if (compte) rater(); return; }
    // Un envoi resté sans réponse : on ne l'empile pas, on attend qu'il passe
    if (writing) { if (bloque) rater(); tmr = setTimeout(cloud, bloque ? RYTHME : 1500); return; }
    dernierEssai = Date.now();
    try { if (compte && await verifier()) return; } catch { }
    if (writing || !S) return;
    writing = true; const ts = S.ts; let fin = false;
    const envoi = envoyer().then(() => { fin = true; reussir(ts); }, () => { fin = true; rater(); tmr = setTimeout(cloud, RYTHME); }).finally(() => { writing = bloque = false; });
    await Promise.race([envoi, new Promise(r => setTimeout(r, DELAI_ENVOI))]);
    if (!fin) { bloque = true; rater(); tmr = setTimeout(cloud, RYTHME); }
  }
  async function link() {
    try {
      db = await window.claude?.use?.('db'); if (!db) return; const s = await db.doc('saves/main').get(); if (s.metadata?.fromCache && !s.exists) return; const d = s.exists ? s.data() : null; cloudOK = true;
      if (d && d.ts > (S?.ts || 0)) { const g = await unpack(d); if (!actuelle(g)) return; if (!S) { S = g; keep(); draw(); } else if (!dirty) { S = g; keep(); draw(); toast('Partie la plus récente chargée.'); } else { hold = g; draw(); } }
      else if (d && dirty && d.ts > bootTs) { const g = await unpack(d); if (actuelle(g)) { hold = g; draw(); } } else if (S && (!d || S.ts > d.ts)) cloud();
    } catch { cloudOK = false; }
  }
  /* Compte Google : la même partie sur tous les appareils */
  const VERSION = '3.65.0'; // majeure.mineure.correctif, comme dans package.json
  // Le journal des nouveautés, la plus récente en premier : une entrée par version publiée
  const NOUVEAUTES = [
    ['3.65.0', ['Le match complet pour tous : Le choix « Tout » est activé une fois pour tout le monde. Pour en voir moins : Réglages, onglet Match.']],
    ['3.64.0', ['Tout le match sur la glace : En vitesse Normal, tu vois chaque jeu, du début à la fin. Rapide et Finir sont toujours là.', 'Un joueur de moins : Le joueur puni s’assoit au banc des punitions et son équipe se défend à court d’un homme.', 'Des mises en échec qui cognent : Les joueurs se frappent, tombent et se relèvent. La caméra se rapproche sur les gros coups.', 'Une glace qui s’use : Luisante au début de la période, puis marquée par les patins au fil du jeu.']],
    ['3.63.0', ['De vrais arrêts de gardien : Papillon, mitaine, bloqueur, harponnage en échappée : le gardien fait le bon geste pour chaque tir.', 'Les bancs des joueurs : Tes joueurs attendent leur tour au banc, changent de trio et sautent de joie quand vous marquez.', 'Une foule qui réagit : Les partisans se lèvent sur une chance, fêtent les buts du club local et se prennent la tête sur ceux du visiteur.', 'Des gradins plus ou moins pleins : Avec les finances actives, les sièges vides suivent l’assistance attendue du soir.']],
    ['3.62.0', ['Mises au jeu animées : Les deux centres se font face au début des périodes et après certaines punitions.', 'Reprise des buts : Chaque but est rejoué de près, au ralenti.', 'Bandeau du but : Le marqueur, ses buts de la saison et les passeurs s’affichent comme à la télé.', 'Le klaxon du club local : Le klaxon et les lumières, c’est seulement quand le club à domicile marque.']],
    ['3.61.0', ['De vrais joueurs sur la glace : Les pastilles ont disparu : chaque joueur patine, passe, tire et fête ses buts.', 'Un chandail par club : Chaque club a son motif, à ses couleurs : en couleur à domicile, en blanc à l’étranger.', 'Du poids et de l’élan : Vitesse, agilité, force et équilibre se voient : virages larges, mises en échec, chutes et retours de lancer.', 'Chacun à sa position : Boîte, losange, 1-3-1 : chaque joueur tient son poste selon le système, comme au vrai hockey.', 'Des tirs variés : Frappe de la pointe, tir du poignet, tir sur réception, feinte : chaque tir a son élan et son geste.', 'Trois officiels : L’arbitre en chef, au brassard orange, suit le jeu. Les juges de lignes séparent les bagarres.', 'Comme à la télé : La caméra suit le jeu et se rapproche au tir, sous les lumières de l’aréna.']],
    ['3.60.0', ['Trois niveaux de gestion : Simple, Normal ou Complet, dans les Réglages. En Simple, tes adjoints s’occupent du quotidien.', 'Ton style de match : Dans Préparer le match : ferme le jeu, fonce au filet ou joue robuste, pour ce match seulement.', 'De vraies rivalités : Les matchs contre ton rival s’annoncent d’avance. La foule pousse plus fort et le jeu est plus dur.', 'Lumières et klaxon : Quand ton club marque, l’aréna s’allume. Un bouton sur la patinoire coupe le son.', 'Un match plus clair : Le bouton nomme la période à jouer. Un changement de tactique compte tout de suite, même en plein match.', 'Des vedettes plus réalistes : Le meilleur pointeur finit autour de 120 points. Les saisons de 150 points deviennent très rares.', 'Historique des transactions : Regarde tous les échanges de la ligue, ou seulement les tiens.', 'Plus de noms, moins de doublons : Beaucoup plus de noms de famille chez les joueurs, même dans une partie déjà commencée.', 'Une sauvegarde plus solide : Une grosse partie s’envoie en ligne d’un seul coup, et une copie abîmée se répare.', 'Ton compte : Tu peux supprimer ton compte et ta partie en ligne. Sans réseau, le jeu te le dit clairement.']],
    ['3.59.3', ['Des statistiques plus réelles : Buts, passes, points et moyennes des gardiens ressemblent à ceux d’une vraie saison.', 'Des meneurs crédibles : Le meilleur buteur finit autour de 55 buts, le meilleur défenseur autour de 90 points.', 'Unités spéciales mieux dosées : L’écart se resserre entre les meilleurs et les pires clubs, à cinq contre quatre comme à court d’un joueur.', 'Dès ton prochain match : Ta partie continue. Les statistiques déjà accumulées ne changent pas.']],
    ['3.59.0', ['Un DG rival : Un DG de la ligue t’a dans sa mire : il vise tes joueurs, parle contre toi, te lance des paris. À toi de répondre.', 'Une histoire qui te suit : Ses coups et vos séries restent au dossier d’une saison à l’autre. Tu peux aussi faire la paix.', 'Un été plus tendu : Ton rival peut doubler ton offre à un agent libre. Tu as une heure pour monter la tienne.', 'Un autre club te veut : Après une bonne saison, un club peut t’offrir son poste. Pars, négocie avec ton propriétaire, ou refuse.']],
    ['3.58.0', ['Trois niveaux de difficulté : Facile, normal ou difficile, pour les matchs et pour les échanges. Change quand tu veux dans les Réglages.', 'La vision du propriétaire : Rebâtir, faire les séries ou viser la Coupe : il fixe un plan de trois ans et te juge dessus.', 'Les impôts comptent : Un joueur demande un peu moins au Texas ou en Floride, un peu plus à Montréal ou à Toronto.', 'Des jeunes signés plus tôt : Les clubs gardent leurs meilleurs jeunes. Une offre hostile devient rare et vise surtout les clubs serrés.']],
    ['3.57.0', ['Vraies offres hostiles : Monte un contrat à un jeune d’un autre club. Son équipe doit égaler, ou te le laisser contre tes choix.', 'Vise les clubs serrés : Un club sans espace ou un petit marché hésite. S’il égale, il reste pris avec ton contrat.', 'Une attente sous tension : Pendant qu’ils réfléchissent, les rumeurs tombent. Tes choix et ton argent restent gelés jusqu’au verdict.']],
    ['3.56.0', ['Prolongations en saison : Les autres clubs signent leurs vedettes avant l’été. Celles qui refusent peuvent bouger à la date limite.']],
    ['3.55.0', ['Tes étoiles à l’honneur : Au match des étoiles, tes joueurs portent les couleurs de ton club et leur rang se voit tout de suite.', 'Des partisans plus vrais : Leur humeur suit tes résultats, sans rester collée au maximum ou à zéro.', 'Un repêchage plus mystérieux : Tes dépisteurs apprennent vite au début, puis moins. Suis un espoir avec l’étoile pour bien le connaître.']],
    ['3.54.0', ['Confirme ton plan de match : Dans Prépare ton match, le bouton C’est prêt garde tes confrontations.', 'Une relève plus équilibrée : Les repêchages donnent un défenseur pour deux attaquants. Les bons défenseurs redeviennent rares.']],
    ['3.53.0', ['Prépare ton match : Bureau : la force, la faiblesse et le gardien de l’autre club sur un seul écran.', 'Choisis tes confrontations : À domicile, décide quel trio et quelle paire affrontent leur premier trio.', 'Plan de relève : Équipe, Relève : qui est en poste, qui prend la suite et où il te manque quelqu’un.', 'Des DG plus malins : Les clubs, tes partisans et ton bilan jugent un échange avec la même tête. Un vol reste possible, mais rare.']],
    ['3.52.0', ['De vraies vedettes : Les meilleurs font la différence : le meneur vise 120 points, et quelques joueurs en ont 100.', 'Des DG selon leur club : Un club en reconstruction vend dès octobre. Un club fort cherche à acheter.', 'Des refus expliqués : Un joueur avec clause M-NTC nomme trois clubs, et dit pourquoi il n’ira pas.', 'Défenseur gauche ou droit : DG et DD disent de quel côté joue un défenseur, comme AG et AD pour un ailier.']],
    ['3.51.0', ['Le jeu ouvre plus vite, surtout sur une connexion lente : tout arrive en un seul fichier', 'Ta partie prend trois fois moins de place sur ton appareil. Une longue carrière tient, sans rien enlever à son historique']],
    ['3.50.0', ['Un compte sans Google : un courriel et un mot de passe suffisent', 'L’écran d’entrée et le chargement ont maintenant leur patinoire', 'Les journées se simulent plus vite', 'Sur iPhone, l’installation tient sur un seul écran']],
    ['3.49.0', ['Les finances du club, en trois modes. Désactivé : le plafond salarial seulement. Simple : un budget donné par le propriétaire. Complet : tu gères aussi les billets, le commanditaire et les investissements', 'L’assistance change à chaque match à domicile, selon l’humeur des partisans, le prix des billets, l’adversaire et le jour. Tu la vois après le match', 'À la fin de la saison, le bilan décide de ton prochain budget et touche la confiance du propriétaire', 'Deux années de grosses pertes de suite et le club est mis en vente. Le nouveau propriétaire peut te donner plus d’argent, couper ton budget ou investir davantage', 'Pour une partie déjà commencée : Réglages, Finances du club. Simple et Complet commencent la saison suivante']],
    ['3.48.0', ['Ta conférence de presse : avant le premier match, tu annonces toi-même l’objectif de la saison devant les journalistes. Le vestiaire, les partisans et le propriétaire réagissent, et le classement donne le verdict au printemps', 'À la mi-saison, tu peux hausser ou baisser ton objectif, une seule fois', 'Arriver après une saison : la ligue joue une année sans toi, puis tu choisis ton club en voyant son classement, ses choix au repêchage et son plafond']],
    ['3.47.0', ['Matchs extérieurs : deux ou trois par saison, dans un stade, entre des clubs tirés au hasard. Un article les annonce en début de saison, un autre avant chaque match', 'La glace d’un match extérieur est différente : bleutée et rayée, avec des bandes de bois, et de la neige certains soirs']],
    ['3.45.0', ['Ligue, Équipes : un tableau de statistiques des 32 clubs. Tirs, unités spéciales, mises au jeu, punitions, matchs serrés, forme. Ton club et la fiche des autres clubs montrent leur rang', 'Joueurs : points et tirs par match, tours du chapeau, buts en prolongation, passes en infériorité, départs des gardiens. Meneurs : buts en avantage, buts gagnants, tirs, temps de glace, punitions et recrues', 'Gaucher ou droitier : un défenseur du mauvais côté joue sur son revers, une unité d’un seul côté marque moins, et les défenseurs droitiers valent plus cher', 'Simulation plus réaliste : gardiens mieux reposés, temps de glace mieux réparti, deuxième période plus ouverte, prolongations plus décisives']],
    ['3.44.0', ['Chaque entraîneur a son visage : 86 têtes différentes, au point de presse et dans sa fiche. Tu changes de coach, tu changes de tête', '22 nouveaux entraîneurs, dont 7 femmes. La liste ressemble maintenant à celle des directeurs généraux de la ligue']],
    ['3.43.0', ['Point de presse après les gros moments : premier match, séries, grosse victoire ou défaite, match robuste. Choisis les réponses de ton entraîneur, ou laisse-le parler', 'Le DG est convoqué à la date limite, un joueur peut pointer du doigt, et l’autre entraîneur répond : des rivalités et des amitiés naissent', 'Sommaire d’un match : les buts et les punitions dans l’ordre', 'Ligue, Équipes : la place qui reste à chaque club sous le plafond salarial, et deux menus pour choisir lesquels voir et dans quel ordre', 'Fiche d’une équipe : sa fiche, son rang, sa place sous le plafond, ses blessés et ses choix au repêchage', 'Fiche d’un joueur : ses séries, année par année', 'Classement au téléphone : les buts, puis la forme à domicile et à l’étranger']],
    ['3.42.0', ['Deuxième position : plus d’un attaquant sur quatre est aussi à l’aise ailleurs. « AG/C » joue au centre sans rien perdre, les autres sont hors position', 'La chambre : après un échange, choisis comment en parler. Expliquer, remercier, miser sur le nouveau ou tourner la page', 'Transactions : l’historique affiche la condition d’un choix conditionnel, puis comment elle a fini', 'Club-école : la fiche du joueur montre sa saison en cours et garde les suivantes, année par année']],
    ['3.41.0', ['War Room en anglais : tout le jeu est traduit. Change de langue quand tu veux dans les Réglages, ta partie te suit']],
    ['3.40.0', ['Match en direct : sous la minute, le tableau montre les dixièmes et l’horloge coule en continu, un peu plus lentement']],
    ['3.39.0', ['La semaine du repêchage, refaite : le combine, trois entrevues et trois débats entre tes dépisteurs. Chaque étape corrige vraiment ta liste', 'C’est ton tour : au repêchage, ta liste avec une seule raison par joueur, et ce que ta semaine a changé', 'Des dépisteurs avec leur propre opinion : chacun a sa spécialité, les pays qu’il connaît et son palmarès, et il ne parle que des joueurs qu’il a vus', 'Des espoirs plus variés : moins de joueurs au plafond dès le repêchage, plus de surprises à développer', 'Un potentiel plus vrai : une fourchette comme « B à D » qui se précise avec le temps. Il monte ou descend selon le temps de glace, le travail et les blessures, et la fiche dit pourquoi', 'Le dossier d’espoir en clair : est-ce qu’il progresse, quelle est sa prochaine étape et où ça peut mener']],
    ['3.36.0', ['Les droits de tes espoirs : dans la table d’échange, l’onglet Espoirs permet d’offrir ou d’obtenir les droits d’un joueur repêché', 'Un espoir peut hésiter : oublié, bloqué ou inquiet, il peut refuser de signer. Trouve les bons mots, ou échange ses droits', 'Les universitaires libres : en fin de saison, des joueurs jamais repêchés choisissent leur club. Fais ton offre avant les autres', 'Des bonis selon les chiffres : buts, passes, points ou victoires : les bonis d’une recrue se gagnent sur la glace. Suis-les dans sa fiche']],
    ['3.35.0', ['Une vraie année au junior : chacun joue avec son équipe selon les règles de son âge, et ton adjoint te dit quand il y a une décision à prendre', 'Renforts de fin de saison : leur saison junior finie, tes espoirs peuvent te rejoindre ou faire un essai au club-école', 'Un été avec du jeu : l’été, tu peux dépasser le plafond de 10 %. Il faut revenir dessous pour commencer la saison', 'Choix de compensation : un choix de 1re ronde jamais signé te rapporte un choix en 2e ronde au repêchage suivant', 'Règles de 2026 : le ballottage suit le classement de la saison passée jusqu’au 1er novembre, l’ordre du repêchage tient compte des séries, et à 19 ans un choix de 1re ronde peut jouer au club-école']],
    ['3.34.0', ['Match en direct : les buts et les grosses chances se jouent sous tes yeux, avec les vrais joueurs sur la glace. Tu peux passer une action, ou choisir ce que tu vois dans Réglages', 'Bagarres : les deux joueurs quittent vraiment la glace pour cinq minutes. Des mêlées peuvent éclater devant le filet, avec plusieurs punitions sur le même arrêt', 'Gagner la Coupe : la remise du trophée, à qui ton capitaine la passe en premier, et le lendemain de la victoire']],
    ['3.32.0', ['Fin de carrière : tes vétérans t’en parlent, leur fiche montre ce qui les retient, et tu choisis comment saluer leur dernier match', 'Une très longue blessure peut mettre fin à la carrière d’un vétéran', 'Un retraité peut revenir, un vétéran peut te demander une dernière chance de gagner la Coupe, et un capitaine qui part recommande sa relève', 'L’été, le bilan des retraites : joueurs, entraîneurs et dépisteurs']],
    ['3.31.0', ['Match en direct : une annonce pour les bagarres et pour chaque avantage numérique, et le temps qui reste à l’avantage sous la période']],
    ['3.30.0', ['Les buts viennent d’un vrai jeu : un revirement, une échappée, un surnombre ou un retour de lancer, avec le nom de celui qui a perdu la rondelle', 'Les habiletés comptent selon la situation : un rapide s’échappe, un costaud prend les retours, un bon relanceur sort la rondelle de sa zone', 'La fiche du joueur montre la saison en cours, avec une ligne par équipe s’il est échangé pendant l’année']],
    ['3.29.0', ['Les DG ont l’opinion de leurs dépisteurs : certains surestiment un jeune, d’autres laissent passer un bon. Chaque DG garde son idée', 'Un DG peut perdre son emploi après de mauvaises saisons. Le nouveau a son style, son plan, et aucune rancune envers toi', 'Le caractère de ton personnel compte et se lit dans sa fiche : ambition, fidélité, franchise, calme ou exigence', 'La carrière d’un joueur change son caractère : un échange, une longue blessure, une coupe, une promesse tenue ou brisée']],
    ['3.27.0', ['Table d’échange : « Demander son prix ». Choisis un joueur ou un choix de l’autre club, et son DG te dit ce qu’il veut en retour', 'Il te propose deux prix quand il le peut, ou te répond franchement que son joueur n’est pas à vendre, et pourquoi', 'Transactions : un onglet Historique avec chaque échange de la ligue, la date, les joueurs, les cotes, les salaires et les choix', 'Partie déjà commencée ? L’historique retrouve tes échanges et la plupart de ceux de la saison en cours']],
    ['3.26.0', ['Lignes : la chimie de chaque trio et de chaque paire est écrite à côté de sa cote, de faible à excellente', 'Touche la chimie pour voir d’où elle vient : matchs ensemble, moral, ambiance, duos et rivaux, et ce qui arrive si quelqu’un sort', 'La chimie se bâtit à deux. Si tu changes un joueur, les deux autres gardent ce qu’ils ont bâti', 'Quand tu déplaces un joueur, un message te dit ce que ça change pour la chimie']],
    ['3.25.0', ['Équipe, Personnel : neuf postes à gérer, de l’entraîneur-chef au gérant de l’équipement. Chacun a deux habiletés, un salaire, un contrat et un effet écrit noir sur blanc', 'Un bassin d’agents libres par département, avec ce qu’il te resterait à chaque nom. Un appel ou une entrevue précise leur cote', 'Congédier coûte le reste du contrat, jamais sous le plafond des joueurs. Un adjoint peut prendre le banc par intérim', 'Un courriel t’avise quand un entraîneur ou un adjoint se libère ailleurs, ou quand un de tes anciens retrouve un emploi', 'Dépisteurs : même présentation, avec un contrat à durée, un carnet d’adresses et leurs études', 'Négociation : répartis le salaire année par année. Le plafond compte la moyenne', 'Plafond des séries : les 20 joueurs en uniforme doivent entrer sous le plafond', 'Gardien d’urgence : un par club, avec un vrai métier la semaine, si deux gardiens tombent', 'Blessés à long terme : l’espace libéré s’arrête au salaire moyen de la ligue, sauf pour une saison terminée. Tes blessés déjà placés gardent l’ancienne règle', 'Une deuxième équipe peut retenir du salaire après 75 jours de saison, et les offres hostiles suivent les paliers de 2026', 'Fenêtres : les titres de section ont partout le même style, plus faciles à repérer']],
    ['3.24.0', ['La vie de vestiaire : souper des recrues, voyage des pères ou des mères, retraite d’équipe, plateau de 500 ou 1000 matchs et golf de fin de saison. Tu choisis, tu vois le lendemain', 'Accrochage à l’entraînement : quand ça va mal, deux coéquipiers peuvent se battre en pratique. Tu décides quoi faire', 'Le trophée du vestiaire change de mains après chaque victoire. Le compte est dans Équipe, Vestiaire', 'La barbe des séries pousse d’une ronde à l’autre, avec le palmarès du barbier', 'Fiche de joueur : surnom, superstition, premier match et rondelle du premier but', 'Pas le goût de t’en mêler ? Ton capitaine s’en occupe', 'Un joueur t’écrit pour son temps de glace, son contrat ou une rumeur ? Tu peux maintenant lui répondre sans rien promettre et sans le froisser', 'Négociation : le tableau de l’offre ne montre plus l’âge futur du joueur, et les gardiens comparables affichent leur pourcentage d’arrêts', 'Négociation : après une contre-offre, le tableau et le bouton « Accepter toutes ses demandes » suivent les nouvelles conditions de l’agent']],
    ['3.23.0', ['Statistiques, contrats, agents libres, espoirs, gardiens et plafond : une ligne par joueur sur téléphone, plus rien de tassé ni de coupé', 'Articles d’après-match réécrits : ils partent de ce qui a marqué la soirée, remontée, gardien qui vole le match, but à la dernière minute, revanche', 'Fiche de joueur : le contrat se lit d’un coup d’œil, et les tirs, mises en échec et tirs bloqués sont là', 'Repêchage : un joueur échangé garde son vrai club repêcheur, et l’échange paraît dans son parcours', 'Mondial junior : un joueur régulier de la grande ligue n’y est plus invité']],
    ['3.22.0', ['Fiche de joueur : l’année, le rang, la ronde et le club de son repêchage', 'Avantage et désavantage numériques : ton pourcentage de la saison et ton rang, dans Tactique. Tous les clubs, dans Ligue, Équipes', 'Mentors : tout vétéran de 29 ans et plus qui fait une chose mieux que le jeune peut l’aider, et tu vois quoi', 'Effectif : ceux qui descendent au club-école sans risque sont en vert', 'Vestiaire : le moral de chaque groupe et quoi faire pour le ramener', 'Entraîneur : son système est écrit en mots, une ligne par réglage', 'Bloc : « Sonder les clubs » en douce, ou « Annoncer » à toute la ligue', 'À faire : une seule rangée pour les blessés à long terme, avec le plafond à libérer', 'Contrat : les saisons identiques tiennent sur une ligne']],
    ['3.21.1', ['Corrigé : dans la fiche d’un joueur, les onglets ne répondaient plus après avoir ouvert Relations', 'Tactique : les chiffres sont centrés dans leurs cases']],
    ['3.21.0', ['Contre-offre : quand un DG refuse ton échange, il répond avec sa version. Tu l’acceptes, tu l’ajustes ou tu la refuses', 'Si le joueur que tu vises est hors de prix, il peut t’en proposer un autre à la même position', 'Chaque DG négocie à sa façon : un dur en affaires demande un petit extra, un DG proche de toi va droit au but', 'Sa parole tient jusqu’au lendemain. Mais si tu répètes deux fois sans t’approcher, il ferme le dossier pour 7 jours', 'Ton DG adjoint te dit ce qu’il ferait à ta place devant une contre-offre', 'Équipe, sur téléphone : moins de menus, et les boutons Absents, Auto et Annuler descendent près du pouce', 'Tactique : tes réglages se voient d’un coup d’œil, avec ceux qui conviennent ou non à ton équipe', 'Nouvelles : le dernier match en manchette, le reste en rangées courtes. Finances : la barre du plafond d’abord, et les postes à zéro repliés', 'Les petits textes sont plus gros, et les noms dans les tableaux se touchent plus facilement', 'Corrigé : un compte rendu portait la date du match suivant, et la liste des réservistes et les réponses au point de presse s’affichaient mal sur téléphone']],
    ['3.20.0', ['Table d’échange : plus de limite de trois par côté. Tu proposes autant de joueurs et de choix que tu veux', 'L’autre DG refait son équipe avec et sans l’échange : un joueur qui ne jouerait pas chez lui ne vaut presque rien, et lui prendre sa vedette demande un vrai gros morceau en retour', 'Un club qui rebâtit préfère les choix et les espoirs ; un aspirant veut de l’aide tout de suite', 'Il te dit ce qui cloche dans ton offre et quoi mettre à la place']],
    ['3.19.0', ['iPhone et iPad : après ton premier match, le jeu te montre en images comment l’ajouter à l’écran d’accueil pour jouer en plein écran', 'Avant d’ajouter l’icône, le jeu t’aide à garder ta partie en te connectant avec Google', 'Ouvert à partir de Facebook ou Messenger : les étapes pour passer dans ton navigateur, et un bouton pour copier le lien']],
    ['3.18.0', ['iPhone : les menus déroulants suivent le style du jeu, et la page ne zoome plus toute seule quand tu touches un champ', 'iPhone : les boutons au bas des fenêtres restent au-dessus de la barre de l’appareil, et les articles s’ouvrent aussi sur les modèles plus vieux', 'Repêchage : la saison affichée d’un espoir est maintenant la même que dans son dossier junior', 'Calendrier, blessures, négociation et tactique : flèches, chiffres et boutons mieux alignés sur téléphone']],
    ['3.17.0', ['Effectif : le bouton « Par position » classe tes meilleurs à chaque poste, puis tes meilleurs espoirs, avec une couleur pour les pros et une autre pour le club-école', 'Chaque joueur a maintenant ses saisons d’avant les pros : équipe, ligue et statistiques, dans sa fiche et au repêchage', 'Dossier d’espoir : sa progression, ce que ses points vaudraient chez les pros, un joueur de la ligue qui lui ressemble et le fil de sa saison', 'Nouvelles : trois ans après un repêchage, un article refait la première ronde et note tes choix', 'Mes suivis : une carte par espoir, avec sa saison, ses habiletés estimées et son rang, au lieu d’un grand tableau', 'La fiche d’un ancien espoir ne plante plus quand son rang au repêchage n’est pas connu']],
    ['3.16.0', ['Joueur incertain le soir du match : il joue, il se repose, ou il fait l’échauffement et tu tranches après. Si tu simules, l’entraîneur décide avec l’avis de la médecin', 'Camp : tu invites jusqu’à trois vétérans sans contrat à l’essai. Un bon camp fait monter leur prix, et un autre club peut les signer avant toi', 'Mise à jour : l’écran te dit combien de versions tu as manquées, et l’essentiel de chacune']],
    ['3.15.0', ['Effectif : « Mouvements automatiques » monte et descend les joueurs pour toi. S’il y a un risque de ballottage ou un autre enjeu, le jeu t’explique pourquoi et demande ton accord', 'Les entraîneurs adverses s’adaptent : ils préparent un plan contre toi, changent ce qui ne marche pas et répondent à chaque défaite en séries. Ton adjoint te dit ce qu’il voit venir', 'Bureau : les grands rendez-vous sont annoncés un mois d’avance (Mondial junior, étoiles, date limite, séries, repêchage, joueurs autonomes)', 'Après une mauvaise passe, ton adjoint explique pourquoi tu perds et propose des solutions à un toucher', 'Les DG se souviennent de tes offres et des leurs que tu as refusées, protègent leurs meilleurs espoirs et planifient leur plafond deux ans d’avance', 'Ballottage : trois jours au lieu de neuf, avec le temps qu’il reste', 'Parler à un joueur : une seule vraie conversation. Il te dit son problème, tu vois l’effet sur son moral, et tes promesses sont suivies match par match. Des centaines de phrases, et le jeu évite celles que tu as déjà lues', 'Table d’échange : deux boutons clairs, Joueurs et Choix au repêchage, et les choix classés par année. Changer de club ne vide plus ton côté', 'Nouvel écran d’ouverture']],
    ['3.14.0', ['Copies de secours : le jeu garde une copie après chaque journée. Tu peux en reprendre une dans Réglages, et le jeu le fait tout seul si ta sauvegarde s’abîme', 'Sauvegarde en ligne plus légère, aux deux minutes et quand tu quittes le jeu, avec un avis clair si elle ne répond pas', 'Les pannes sont comptées sans rien dire de toi, pour les corriger plus vite']],
    ['3.13.0', ['Signaler un problème : ton message part maintenant par courriel, déjà prêt à envoyer', 'Tes premiers pas : un petit guide dans le Bureau aide les nouveaux DG à découvrir le jeu, une étape à la fois. Tu peux aussi l’ouvrir dans Réglages', 'Statistiques du club sur téléphone : une ligne par joueur, avec les colonnes réparties en groupes']],
    ['3.12.0', ['Un compteur de visites anonyme, expliqué dans la page de confidentialité', 'Les Barracudas de Tampa Bay deviennent les Makos', 'Vancouver et Edmonton ont un nouveau nom d’aréna', 'Les noms de vrais joueurs connus ne sont plus tirés au hasard dans les nouvelles générations']],
    ['3.11.1', ['Sécurité : une copie de partie reçue de quelqu’un d’autre ne peut plus contenir de code caché', 'Sécurité : le navigateur refuse maintenant tout script qui ne vient pas du jeu ou de la connexion Google']],
    ['3.11.0', ['Choix du club : la cote globale et l’objectif du propriétaire sont affichés pour les 32 clubs. Choisis ton défi : viser la coupe, faire les séries ou reconstruire', 'Une fois le club choisi, tu vois son rang, son attaque, sa défense, ses gardiens et la patience du propriétaire', '« Tirer une autre ligue » refait les 32 clubs avec de nouveaux joueurs', 'Nouvelles parties : les écarts entre les clubs sont plus grands, avec de vrais favoris et de vrais clubs à reconstruire. Ton club ne part plus toujours au milieu. Ta partie actuelle ne change pas']],
    ['3.10.0', ['Réglages refaits : cinq groupes clairs, une page plus courte et un seul style de boutons. Les crédits ont leur place', 'Semaine, événement et fin de saison : tu vois la date, ta fiche et tes résultats avancer, et tu peux arrêter en chemin', 'Sauvegarde plus légère : l’historique des joueurs prend beaucoup moins de place', 'Plafond salarial : il monte maintenant de 2 à 8 % selon l’année. La ligue annonce le prochain plafond à la fin de la saison, puis le rappelle au premier match avec ton espace', 'Révision vidéo redessinée : une caméra par question, de vrais joueurs avec leur numéro, et l’image qui explique la décision', 'Une révision claire se règle vite ; une décision serrée repasse sous plusieurs angles', 'Réputation de négociateur : les DG se parlent. Sois correct, ils t’appellent plus et demandent moins. Fais des offres insultantes ou ne réponds pas, et le téléphone sonne moins (Bureau, Mon club)', 'Travail individuel : ton entraîneur recommande quoi développer chez chaque jeune. Tu acceptes, tu choisis autre chose ou tu laisses faire', 'Ligue à deux : fermée pour le moment, disponible bientôt', 'Corrigé : au retour d’un blessé, un joueur pouvait se retrouver deux fois dans la même unité d’avantage numérique', 'Jouer sans compte : le choix est offert dès le premier écran, et le jeu s’en souvient', 'Signaler un problème : dans les Réglages, un message prêt à envoyer avec les détails utiles', 'Le lien du jeu montre une image et une description quand tu le partages']],
    ['3.9.0', ['Choix médical refait : la date de retour, le risque en clair et la recommandation de la médecin pour chaque option. Tu touches une option, puis tu confirmes', 'Une grosse blessure soignée au repos seulement peut revenir, environ une fois sur sept. L’opération est plus longue, mais plus sûre', 'Jouer blessé : tu vois maintenant le vrai risque que ça s’aggrave', 'Entrevues et points de presse : sous chaque réponse, tu vois à qui elle plaît et à qui elle déplaît', 'Appel d’une suspension : tes chances en chiffres, ce qui t’aide, ce qui te nuit, et ce que tu risques', 'La suite de tes décisions : un message te dit ce que tes soins, tes échanges, tes déclarations et tes promesses ont donné', 'Corrigé : fermer le dernier article ne ramène plus à l’article d’avant']],
    ['3.8.0', ['Bilan de DG : tes échanges, tes signatures et tes choix au repêchage sont notés 1, 3 et 5 ans plus tard (Bureau, Mon club). On voit aussi quels dépisteurs voient juste', 'Repêchage : le téléphone sonne pendant ton choix, et le chrono roule. Demande qui il vise, exige plus ou raccroche', 'Guerre d’information au repêchage : ton souper se remarque, et tu peux couler un nom à un journaliste, vrai ou faux', 'En saison, les rumeurs font bouger les prix. Appelle un journaliste pour en lancer une, ou démens celles des autres. Ta crédibilité monte et descend', 'Appel d’une suspension : conteste la décision devant le commissaire, puis devant l’arbitre indépendant à 6 matchs et plus. Une cause perdue nuit aux suivantes', 'Audience : la ligue t’écrit la décision et ses raisons', 'Récidivistes : un joueur déjà suspendu dans les 18 derniers mois reçoit une peine plus longue. Son dossier est dans sa fiche, onglet Stats', 'Suspensions automatiques : trop d’expulsions, ou une bagarre provoquée dans les cinq dernières minutes', 'Un bâton élevé qui blesse vaut quatre minutes ; un cinglage qui blesse, une majeure et l’expulsion']],
    ['3.6.0', ['Liste des blessés : un joueur absent 7 jours et plus libère sa place dans les 23, mais son salaire compte encore. À son retour, il attend si ta formation est pleine', 'Rappel d’urgence : s’il ne te reste plus assez de joueurs en santé à une position, un joueur du club-école monte même si ta formation est pleine', 'Club-école : un joueur que personne n’a réclamé monte et descend librement pendant 10 matchs ou 30 jours. Un joueur descendu doit jouer un match là-bas avant de remonter', 'Espoirs : la fin de tes droits est affichée, et ton adjoint t’avertit avant que tu les perdes', 'Junior : avant 20 ans, un espoir du junior canadien reste avec toi ou retourne dans son équipe. Sous 10 matchs, son contrat ne perd pas d’année', 'Gel des Fêtes : aucun échange ni renvoi du 20 au 27 décembre, et les DG se dépêchent juste avant', 'Après la date limite des échanges, tu as cinq rappels. Les urgences ne comptent pas', 'Quand un remplacement est impossible, le jeu dit la vraie raison']],
    ['3.5.0', ['L’écran d’échange sur téléphone est refait : tu choisis les joueurs en pleine page, un résumé reste en bas, et l’onglet « L’offre » montre tout', 'La condition sur un choix se coche clairement, et le pourcentage d’intérêt reste visible sur le bouton', 'Sur téléphone : le Vestiaire a trois onglets, le Courriel montre les plus récents d’abord, et l’Effectif n’a plus de bouton « Descendre » à toucher par erreur, c’est dans la fiche du joueur', 'Depuis un courriel ou un article sur une signature, la fiche du joueur s’ouvre directement sur son contrat', 'Choisis les mentors : jumelle un vétéran et un jeune dans Équipe, Vestiaire. S’ils s’entendent, le jeune progresse plus vite ; sinon, les deux y perdent', 'Les retrouvailles : un joueur affronte son ancien club avec quelque chose à prouver, ou avec trop d’émotion', 'Quand un ancien revient chez toi, tu décides de lui offrir une vidéo d’accueil ou non', 'Avant le match, tu vois les amis et les rivaux qui se retrouvent']],
    ['3.4.1', ['Les boutons côte à côte ont toujours la même hauteur, et les choix pour parler à un joueur sont tous de la même taille']],
    ['3.4.0', ['Un joueur demande moins pour rester avec son grand ami, plus s’il y a un rival dans ton club, et un agent libre peut refuser de venir', 'Chaque duo et chaque rivalité raconte son histoire dans la fiche : depuis quand, et combien de buts ensemble', 'L’entraîneur et tes joueurs ont maintenant une relation : des favoris, des brouillés, et des conflits que tu tranches', 'Congédier l’entraîneur soulage les uns et déçoit les autres', 'Correction : un ami n’apparaît plus deux fois dans la fiche', 'Correction : les rivalités durent maintenant des semaines au lieu de s’effacer en quelques jours']],
    ['3.3.0', ['La chambre a de la mémoire : tiens tes promesses et ta voix prend du poids, sinon les gars ne t’écoutent plus', 'Un geste avec la parole : souper d’équipe, congé, entraînement punitif, nouveau capitaine ou promesse d’échange, chacun avec son prix', 'Les clans : vétérans, jeunes, noyau et amis d’un joueur échangé ne réagissent pas pareil', 'Ton capitaine peut te demander de descendre, ou de lui laisser la chambre', 'Des moments spéciaux : match numéro 7, date limite, retour d’un blessé, grosse transaction', 'Ta visite se voit au match suivant : mises en échec, punitions, chances']],
    ['3.2.0', ['La chambre : descends parler à tout le groupe, une fois aux trois semaines. Cinq messages, et le même peut porter ou se retourner contre toi', 'Ton entraîneur te dit ce qu’il sent avant que tu entres, selon son caractère ; il peut se tromper', 'Mauvaise passe : deux coéquipiers peuvent se brouiller, et la chambre permet de régler la chicane']],
    ['3.1.0', ['Offres d’échange : ton DG adjoint analyse chaque offre en deux phrases, selon les besoins du club, les contrats et l’avenir. Il a ses penchants et il se trompe parfois', 'Fermer une fiche ouverte pendant un appel te ramène à l’appel, tel que tu l’as laissé', 'Derrière le banc : la fenêtre reste en place quand tu touches un joueur', 'Fin de match : les trois étoiles en haut du sommaire', 'Fiche de joueur : la fenêtre garde sa hauteur d’un onglet à l’autre', 'Noms des clubs : jamais coupés ni cachés par le pointage, même les plus longs', 'Notes de match : le contrôle du jeu et la qualité des chances comptent, plus seulement les buts et le +/-']],
    ['3.0.0', ['La semaine du repêchage : combine, entrevues, souper et réunion des dépisteurs, du 14 au 22 juin. À vivre au complet ou à confier à ton recruteur-chef', 'Combine : les cent meilleurs espoirs sont testés et examinés. Leurs résultats font bouger la centrale, parfois à tort', 'Entrevues : tu choisis tes invités et tes questions. Plus de 60 questions et 180 réponses, sans répétition d’une année à l’autre', 'Chaque joueur a maintenant un vrai caractère caché, qui influence sa progression, le vestiaire et ses fins de match', 'Salle du repêchage : combine, entrevue et médical se voient à côté de chaque nom, et ta liste est séparée en étages', 'Calendrier : le mois de juin avec toutes les dates', 'Notes de match plus généreuses : un but ou une passe rapporte davantage', 'Fiche de joueur : le graphique de progression est maintenant dans Stats']],
    ['2.99.0', ['Centrale de repêchage : un bulletin en octobre, novembre, janvier et mars décrit la cuvée, le top 5 et ce que ça change pour ton club. Chaque année, la cuvée est vraiment différente, et le prix des choix suit', 'Courriel : une offre expirée montre ce qu’elle contenait et pourquoi elle est tombée', 'Chaque club a son logo : dans les listes, au classement, pendant les matchs et en filigrane', 'Blessés : ton adjoint les remplace chaque jour, fait monter le meilleur joueur d’un trio plus bas et remet chacun à sa place au retour. Tes changements sont gardés, et tu peux reprendre la main dans Réglages', 'Corrigé : si ton gardien numéro 1 se blesse, le numéro 2 prend le filet, pas le rappelé du club-école', 'Corrigé : l’été et au camp, l’en-tête affiche le bon moment de l’année', 'Ballottage : les noms sont affichés dans À faire. Si un joueur améliore nettement ton équipe, ton adjoint t’écrit et la simulation s’arrête', 'Séries sur ordinateur : tes quatre trios sont visibles pendant le match']],
    ['2.98.0', ['Match sur ordinateur : sommaire, glace, banc et fil visibles en même temps, avec tes trios, leurs notes et leur temps de glace', 'Équipe sur téléphone : le menu tient sur deux rangées', 'Partout, un bouton choisi prend la couleur de ton club avec un trait doré ; le doré plein est réservé aux actions', 'Corrigé : l’heure des punitions au sommaire du match suit celle du fil']],
    ['2.97.0', ['La date affichée est celle d’aujourd’hui, et chaque nouvelle ou courriel porte la date de l’événement', 'Une offre d’échange pour toi passe avant les nouvelles des autres clubs, avec un titre clair', 'Partisans : plus de 130 nouveaux commentaires, et ils ne se répètent plus d’un échange à l’autre', 'Fiches : Précédent ou la flèche ‹ ramène à la fenêtre d’avant', 'Première partie : on choisit d’abord son club, puis quand commencer', 'Effectif : un onglet Club pro et un onglet Club-école, avec « Descendre » d’un côté et « Monter » de l’autre', 'Agents libres : deux fois plus de joueurs, et un filtre « Acceptent 2 volets » dans « Libres maintenant »', 'Bloc : une rangée par joueur, avec l’intérêt des autres clubs et les boutons sur la même ligne', 'À faire : le nom de chaque blessé à long terme ; courriel : les vieux messages d’information ne comptent plus comme non lus']],
    ['2.96.0', ['Note de performance de 4 à 10 pour chaque joueur : pendant le match, au sommaire, dans les stats et sur sa fiche', 'Entre les périodes, ton adjoint peut proposer de monter un joueur qui connaît un gros match', 'Derrière le banc : chaque statistique garde sa place', 'Téléphone : les DG appellent plus souvent, et une pastille montre les appels en attente', 'Agents libres : filtre par position dans « Libres maintenant »']],
    ['2.95.0', ['Sur téléphone : un bouton Téléphone dans la barre du bas', 'Courriel : les messages non lus ressortent des messages lus', 'Grosses signatures et bons échanges : les partisans réagissent davantage', 'Lignes auto : les relations départagent les joueurs de cote proche', 'Boutons de même largeur, pointage stable en avantage numérique, fin d’appel polie']],
    ['2.94.0', ['Relations entre joueurs : duos, rivalités, compatriotes et mentors, visibles dans la fiche', 'Page Lignes : des traits relient les duos et les rivaux ; touche le compteur d’un joueur pour voir ses liens', 'Noms de joueurs plus variés dans les nouvelles parties', 'Temps morts plus rares, élan stable pendant les matchs', 'Appels et textos : les noms de joueurs sont cliquables', 'Appel d’un DG : comparatif de ton joueur et du sien, avec cap et contrat', 'Remplacement : le choix explique quoi faire']],
    ['2.93.0', ['Sur téléphone : le nouveau style sur les autres écrans', 'La page Lignes est plus courte : un groupe à la fois']],
    ['2.92.0', ['Un cahier d’avant-saison : pronostics, joueurs à surveiller et coups de l’été', 'À la première visite, une fenêtre propose d’installer le jeu ; sur Android, il s’ouvre en plein écran']],
    ['2.91.0', ['Sur téléphone : le menu Plus au nouveau style']],
    ['2.90.0', ['Ligue à deux : le bilan de l’entre-saison et les appels téléphoniques', 'Sur téléphone : nouveau Bureau (l’ancien reste offert dans les Réglages)']],
    ['2.89.0', ['Repêchage : le mot du recruteur-chef sur chaque espoir', 'Sur ordinateur : la table de négociation est bien alignée', 'Corrigé : l’onglet Échanges ne plante plus après le repêchage', '1er juillet : le potentiel des agents libres et un filtre « Acceptent 2 volets »', 'Un bilan de ton entre-saison, avec une note, au début de la saison']],
    ['2.88.0', ['Trophées et coupe renommés, sans noms de personnes réelles', 'Page de confidentialité, et un bouton pour effacer ta sauvegarde en ligne']],
    ['2.87.0', ['Date limite : les DG t’appellent vraiment, avec le décompte', 'Rapport de progression : nouveau titre, et il arrive maintenant au courriel', 'Après la date limite, le capitaine ne demande plus de renfort', 'Séries : les matchs de la veille au Bureau, avec l’état de la série et le sommaire', 'Sur ordinateur : nouveau Bureau pleine largeur, menu à gauche aux couleurs de ton club']],
    ['2.86.0', ['Meneurs : chaque joueur aux couleurs de son équipe']],
    ['2.85.0', ['Contrats : des ponts de 2 ou 3 ans pour les jeunes, des durées qui varient selon la cote et le joueur']],
    ['2.84.0', ['Match : le bouton dit « Reprendre » une fois la partie commencée']],
    ['2.83.0', ['Fin de contrat : tous les joueurs, classés par cote, avec filtres par position']],
    ['2.82.0', ['Agents libres : nouveau bouton « Fin de contrat » pour voir qui n’a rien signé pour l’an prochain']],
    ['2.81.0', ['Listes avec bouton : l’abréviation de l’équipe n’est plus cachée derrière']],
    ['2.80.0', ['Plantage corrigé : l’écran Dépisteurs après un échange']],
    ['2.79.0', ['Date limite, Mon club : « Proposer aux équipes » sur les joueurs du bloc']],
    ['2.78.0', ['Date limite : ouvrir une offre ne fait plus quitter la journée']],
    ['2.77.0', ['Réponse d’un agent : un bouton rouvre la négociation']],
    ['2.76.0', ['Battements de cœur quand un chrono tourne : appel à la date limite et repêchage', 'Texte des onglets centré']],
    ['2.75.0', ['Appel à la date limite : consulter une fiche ne fait plus perdre l’offre, le temps s’arrête']],
    ['2.74.0', ['Les joueurs ont de la mémoire : après un coup salaud, le coupable est visé au prochain duel']],
    ['2.73.0', ['Punitions selon le vrai règlement : toutes les infractions, la mineure du gardien purgée par un coéquipier, le jeu à 4 contre 4']],
    ['2.72.0', ['Plus de vie en match : blessure à l’échauffement, instigateur, but après la sirène, passes avec la main, annonces, cérémonies et retour d’un ancien']],
    ['2.71.0', ['En match : un gardien peut être chassé, punitions à retardement, ton entraîneur brasse aussi tes trios']],
    ['2.70.0', ['Rapport de dépistage mieux présenté : une rangée par joueur, potentiel en couleur']],
    ['2.69.0', ['Corrigé : plantage pendant un match quand le gardien était retiré']],
    ['2.68.0', ['En cas de plantage, un code indique l’endroit exact, avec un bouton pour le copier']],
    ['2.67.0', ['Conversations plus variées, selon le caractère et la situation', 'Les contacts se souviennent de vos derniers échanges, avec un historique', 'Pages plus courtes : listes et tactiques se déplient', 'Toute la rangée d’un joueur ouvre sa fiche', 'Séries et Palmarès cachés tant qu’ils sont vides']],
    ['2.66.0', ['Journalistes : défendre un joueur, secouer le vestiaire, démentir une rumeur, mettre de la pression sur un agent']],
    ['2.65.0', ['Offres reçues : « Comparer les habiletés » montre de nouveau le bon tableau', 'Contacts : appelle ou texte les DG, tes joueurs, leurs agents et les journalistes', 'Le téléphone sonne pour les gros dossiers et à la date limite']],
    ['2.64.0', ['Contrats : les joueurs à échéance sont listés à part, en premier', 'Courriel : onglet « À répondre » et délai affiché ; sans réponse, le message tombe, avec des conséquences', 'Journalistes : une relation avec chacun, selon que tu réponds, déclines ou ignores']],
    ['2.63.0', ['Échanges : chaque club est vendeur, acheteur ou indécis, et le prix suit sa situation', 'Locations à la date limite, contrats boulets, urgences devant le filet, rancunes et rivalités', 'Le DG adverse dit pourquoi il hésite']],
    ['2.62.0', ['Négociation : l’agent bâtit son dossier (production, comparables, salaires de ton vestiaire, restriction, blessures) et cite ses arguments', 'Un jeune en saison du tonnerre peut refuser de négocier avant le 55e match']],
    ['2.61.0', ['Agents : chaque joueur a une priorité (argent, gagner, rôle, stabilité, sécurité) qui change son prix', 'Jeunes : certains plafonnent, d’autres éclosent, et la centrale rate des perles', 'Camp : des vétérans à l’essai, des duels pour les derniers postes et l’avis de l’entraîneur']],
    ['2.60.0', ['Échanges : choix conditionnels', 'Avant le match : tu choisis le gardien, avec l’avis de l’entraîneur', 'Séries : des joueurs jouent blessés ou diminués', 'Club-école : le rôle de chaque jeune compte, et tu peux en prioriser trois', 'Les DG adverses suivent un plan sur plusieurs saisons : reconstruction, équilibre ou course à la coupe']],
    ['2.59.0', ['Bilan du médecin : progression de chaque blessure, avec des avances et des retards', 'Remplacements sur un seul écran : une ligne par absent et un bouton « Régler »', 'Nouveau réglage : ton adjoint peut gérer les blessures à ta place']],
    ['2.58.1', ['Choix au repêchage : des colonnes bien séparées, pour voir à quelle ronde appartient chaque choix']],
    ['2.58.0', ['Pastilles : un chiffre seulement quand une réponse t’attend, un point pour le reste', 'Absents : une ligne par remplacement', 'Espoirs : les boutons passent sous le texte', 'Fil social : plus de commentaire répété']],
    ['2.57.0', ['Date limite : un joueur prolongé n’est plus annoncé en fin de contrat, et le compte de matchs restants est juste', 'Articles et messages plus variés : transactions, rumeurs, blessures, comptes rendus de match, rapports des dépisteurs']],
    ['2.56.0', ['Flèches ▲▼ dans l’effectif et les trios quand une cote a bougé', 'Les autres clubs congédient aussi leur entraîneur en cours de saison', 'Rapport de dépistage par région dans le courriel, chaque mois', 'Propriétaire plus patient quand le club reçu est en reconstruction', 'Congédier l’entraîneur fait réagir : article, partisans et moral des joueurs', 'Les cotes bougent davantage aux deux mois, selon la production', 'Bilan de mi-saison : titres plus clairs et points prévus', 'Listes de joueurs classées par position : table d’échange, bloc, agents libres et ballottage', 'Agents libres : un autre club peut te souffler le joueur pendant que son agent réfléchit', 'Les homonymes reçoivent une initiale', 'Table d’échange : la boîte vide prend moins de place']],
    ['2.55.1', ['Échanges : les joueurs sont classés par position dans la table', 'Courriel : le nom d’un joueur dans un message ouvre sa fiche', 'Médias : journaux et journalistes anglophones pour les clubs hors Montréal']],
    ['2.55.0', ['Échanges : les offres reçues sont en haut ; sans réponse, le DG relance puis retire son offre', 'Agents : ils ne donnent plus de date, ils te disent où ils en sont', 'Choix au repêchage : le rang de leur club au classement est affiché', 'Calendrier : aucun match les 24, 25 et 26 décembre', 'Échanges : le petit rond étrange sous la liste des joueurs est corrigé', 'Plafond : les autres clubs le respectent au retour de leurs blessés']],
    ['2.54.0', ['Ta partie : télécharge une copie et restaure-la (Plus, Réglages)', 'Longues parties : les buts restent autour de six par match et la sauvegarde grossit moins vite', 'Évolution aux deux mois : moins de baisses']],
    ['2.53.0', ['Aux deux mois : des joueurs montent ou descendent selon leurs statistiques', 'Gardiens : après 5 départs de suite, la fatigue coûte des buts', 'Échanges : « Proposer aux équipes » sonde la ligue et les offres arrivent tout de suite', 'Contrats : l’agent prend le temps de réfléchir avant de répondre', 'Signatures : un article et les réactions des partisans', 'Match : un temps d’arrêt par équipe, et le changement de gardien comme l’entracte peuvent relancer le club', 'Sixième patineur : choisis qui embarque quand tu retires ton gardien', 'Fiche de l’entraîneur : victoires et défaites cette saison et en carrière, Coupes comprises', 'Entraîneurs : une cote globale et cinq habiletés (attaque, défense, unités spéciales, développement, motivation) qui comptent pendant les matchs', 'Alignement : trios et unités spéciales dans un seul onglet, avec un filtre']],
    ['2.52.1', ['Sur PC, les pastilles de nouvelles restent sur leur onglet', 'Espoirs et choix : tes choix au repêchage en grille, par année et par ronde']],
    ['2.52.0', ['Courriel d’un agent : réponds « pas de prolongation » ou « on en reparlera », avec l’effet sur le moral du joueur', 'Fin de saison : le Bureau dit clairement que tu es éliminé, et par qui', 'Calendrier plus réaliste : saison d’octobre à la mi-avril, matchs plus rapprochés, date limite en mars', 'Onglet Équipe allégé : les trios apparaissent plus vite', 'Manchettes de match beaucoup moins répétitives', 'Effectif : monte ou descends un joueur d’un seul toucher, rangés par attaquants, défenseurs et gardiens', 'Le compteur de formation affiche 23/23']],
    ['2.51.0', ['Réaction des partisans : l’âge et le potentiel comptent, un jeune vedette n’est plus jugé comme un recul', 'Table d’échange : le comparatif de joueurs reste fermé tant que tu ne l’ouvres pas', 'Table d’échange : les choix de repêchage sont en haut de chaque liste, et s’ouvrent d’eux-mêmes quand une offre en contient', 'Tirs de barrage : tu choisis tes cinq tireurs et leur ordre dans les lignes, avec les unités spéciales', 'Bâtons brisés, surtout coûteux en désavantage numérique', 'Dégagement refusé : les joueurs épuisés restent sur la glace', 'La foule réagit : ovations, huées et le nom du gardien scandé']],
    ['2.50.0', ['Contestations : tu décides, avec l’avis de ton entraîneur vidéo ; perdre coûte 2 puis 4 minutes', 'Reprise vidéo avec angles de caméra et suspense, plus longue quand tout se joue', 'L’arbitre signale le verdict et le téléphone bat comme un cœur pendant l’attente (Android)', 'La salle de Toronto vérifie aussi certains buts et des punitions majeures']],
    ['2.49.0', ['Écran de match : bannière à chaque but, logo au centre de la glace et onglets Fil du match, Banc et Sommaire']],
    ['2.48.0', ['Séries : matchs en noir et or, victoires en pastilles et bannière quand tout se joue', 'Entre deux matchs, ton adjoint propose des ajustements qui changent vraiment le match suivant', 'L’adversaire mené dans la série ajuste lui aussi', 'Résultats de la série toujours visibles et arbre des séries']],
    ['2.47.0', ['Mondial junior à la fin décembre : tes espoirs y jouent et leur potentiel peut bouger', 'Fin de semaine des étoiles : sept épreuves d’habiletés avec les gagnants, et le tournoi à trois contre trois', 'Bilan de mi-saison : ta note, quoi améliorer et un bouton pour y aller']],
    ['2.46.0', ['Calendrier en vue d’un mois : touche une journée libre pour choisir l’entraînement']],
    ['2.45.0', ['Bloc d’échange : plus d’air avant tes choix, classés par année']],
    ['2.44.0', ['Boutons de simulation plus compacts : chaque tuile dit où tu t’arrêtes']],
    ['2.43.0', ['Comparer deux joueurs face à face, à partir de la fiche', 'Fiche de joueur en onglets, avec les gestes au bas de l’écran', 'Sous-menus Équipe et Ligue en grille']],
    ['2.42.0', ['Capitaine et deux assistants : leur leadership compte dans le vestiaire', 'Un an après un échange, on juge qui l’a gagné', 'Ménage des doublons : blessures dans Équipe, agents avec les contrats, finances allégées']],
    ['2.41.0', ['Les agents ont du caractère : prix, patience et rancune différents', 'Ils se souviennent de toi : la relation suit tous leurs clients (Bureau, Mon club)']],
    ['2.40.0', ['Camp d’entraînement avant chaque nouvelle saison : trois jours de bataille pour les derniers postes, puis tes coupures', 'En ligue à deux, le camp avance avec « Prêt »']],
    ['2.39.0', ['Après un échange, les partisans et les médias réagissent : approbation, commentaires et effet sur l’appui du public', 'Réputation du DG (Bureau → Mon club) : elle change le prix des joueurs, l’accueil des autres DG et les offres d’emploi']],
    ['2.38.0', ['Matchs : l’élan change après un but, un gros arrêt ou une bagarre', 'Les gardiens traversent des séquences chaudes et des passages à vide']],
    ['2.37.0', ['1er juillet en direct : de midi à 18 h, les clubs se disputent les agents libres et ton offre est comparée aux leurs', 'En ligue à deux, même horloge : vous pouvez vous disputer le même joueur']],
    ['2.36.0', ['Médias : une trentaine de nouvelles questions qui suivent ta saison, avec plus de journalistes', 'L’entraîneur et les joueurs t’écrivent, et tu leur réponds']],
    ['2.35.0', ['Ligue à deux : la date limite se joue avec la même horloge, une heure à la fois quand les deux DG sont prêts']],
    ['2.34.0', ['Parle à tes joueurs : échange, clause, place dans l’équipe ; ils peuvent aussi t’écrire', 'La date limite paraît au calendrier, avec le compte à rebours sur le Bureau']],
    ['2.33.0', ['Journée de la date limite : de 8 h à 15 h, heure par heure, avec les joueurs recherchés et le fil en direct']],
    ['2.32.0', ['Courriel : des messages plus variés (blessures, entraîneur, offres, joueurs, agents, dépisteurs)']],
    ['2.31.0', ['Point de presse : les réponses ont toutes la même largeur', 'Les DG adverses ont un nom, un style et une mémoire : cadeaux, arnaques, insultes et blessures comptent']],
    ['2.30.1', ['Sommaire du match : les abréviations ne se chevauchent plus']],
    ['2.30.0', ['Mon club : la liste des blessés n’est plus écrasée', 'Ligue → Équipes : chaque club sur un fond à ses couleurs', 'Bloc d’échange : tes choix au repêchage aussi, et ceux des autres équipes, une équipe à la fois']],
    ['2.29.0', ['Corrigé : la fenêtre d’une blessure à l’entraînement plantait', 'Consulte le bloc des autres équipes (et celui de ton ami en ligue) ; un joueur disponible coûte moins cher', 'Bloc d’échange : annonce des joueurs disponibles et reçois des offres selon l’intérêt réel']],
    ['2.28.0', ['La tuile Nouvelles du menu Plus est entourée de rouge quand il y a du neuf', 'Dix dépisteurs au lieu de trois, avec un budget à la hauteur', 'Tu peux confier tout le dépistage à ton adjoint']],
    ['2.27.1', ['Nouvelles : les dossiers sur ton club sont sous « Mon club » ; les autres prennent les couleurs du club concerné']],
    ['2.27.0', ['Ligue à deux : jusqu’à trois joueurs ou choix par côté entre DG', 'Ligue à deux : résumé de ce qui traîne avant de cliquer « Prêt »']],
    ['2.26.1', ['La séance « Trios » s’appelle maintenant « Chimie des trios »']],
    ['2.26.0', ['Calendrier : règle d’avance tes pratiques et tes congés, avec de vrais effets (trios, unités spéciales, système, jeunes, forme, blessures)', 'Simuler aujourd’hui ou jusqu’au prochain match', 'Boîte courriel : le menu des dossiers s’affiche correctement']],
    ['2.25.0', ['Fatigue plus réaliste : les joueurs récupèrent entre les matchs et la forme ne s’affiche que si elle compte', 'Avant de simuler une semaine ou plus, un résumé de ce qui attend une décision', 'Table d’échange : ajoute d’un toucher, jusqu’à trois joueurs ou choix par côté', 'L’intérêt de l’autre DG en direct, avec ce qu’il demande de plus', 'Potentiel sur chaque joueur et dans la comparaison']],
    ['2.24.0', ['Dépistage refait : Cuvée, Mes suivis, Dépisteurs, une ligne par joueur', 'Ton adjoint peut proposer les trajets (✓ / ✗)']],
    ['2.23.0', ['Fiche joueur : son style (« Tireur d’élite », « Patineur explosif »)', 'En cas d’erreur, un message et un bouton recharger', 'Corrige un gel rare à la création d’un gardien']],
    ['2.22.0', ['Habiletés détaillées sur 99 : patin, tir, mains, défense, physique et tête', 'Elles comptent dans les matchs, et se voient au dépistage et au repêchage (en fourchettes)', 'Nouvelle icône marine et orange']],
    ['2.21.0', ['Blessures : choix médical (opération, réadaptation, spécialiste, jouer blessé, retour précipité), chacun avec son risque']],
    ['2.20.0', ['Équipe → Blessures : tous les blessés et la liste à long terme au même endroit']],
    ['2.19.0', ['Contrats à deux volets', 'Formation pleine : un joueur à deux volets se signe et va au club-école', 'Tes joueurs de soutien et tes jeunes déjà sous contrat sont maintenant à deux volets', 'Nouvelles en volets : Mon club, Échanges, La ligue, Réseaux']],
    ['2.18.0', ['Échanges : la retenue de salaire se tape en M$, le pourcentage et le salaire restant se calculent']],
    ['2.17.0', ['Fiche joueur : historique des blessures', 'Sur ordinateur, le tableau de négociation est aligné']],
    ['2.16.1', ['Icônes ✓ et ✗ centrées', 'Sur ordinateur, les avis ne prennent plus toute la hauteur']],
    ['2.16.0', ['Blessés : « Proposer » montre les changements (rappels, liste des blessés, trios) avant de les faire', 'L’alignement d’avant se remet quand ils reviennent', 'Plus de tableaux coupés sur téléphone', 'Chaque changement proposé s’accepte (✓) ou se refuse (✗)']],
    ['2.15.1', ['Réglages : les notes de mise à jour sont affichées']],
    ['2.15.0', ['Conversations plus humaines : chacun a sa façon de parler, cite ses vrais chiffres, doute de toi et se souvient d’une promesse brisée']],
    ['2.14.0', ['Un joueur veut partir : texte-le pour le retenir, cherche un échange ou ignore-le', 'Les promesses faites par texto sont vérifiées']],
    ['2.13.0', ['Bureau en quatre volets : Aujourd’hui, Hier soir, La ligue, Mon club', 'En-tête d’équipe compact sur le téléphone', 'Sauvegarde en ligne et ligue à deux : maintenant dans Réglages', 'Un avis rouge annonce les mises à jour importantes ; toucher pour recharger']],
    ['2.12.0', ['Réglages (dans Plus) : icône sur le téléphone, niveau d’histoires et de blessures : faible, réaliste ou élevé']],
    ['2.11.0', ['Négociation : le joueur juge l’ensemble de l’offre', 'Coups salauds : riposte, match robuste et rancune au prochain duel', 'Entraîneurs-chefs plus réalistes', 'Plus de texte coupé ; « Jouer le match » visible dès l’ouverture', 'Banc : menus lisibles au téléphone, éteints après le match']],
    ['2.10.1', ['Corrigé : le bouton « Voir les trios »']],
    ['2.10.0', ['Ligue à deux : page face-à-face, annonce et résultats des matchs entre vous', 'Corrigé : les boutons « Voir » de la liste À faire', 'La notification ne couvre plus les boutons']],
    ['2.9.0', ['Ligue à deux : loterie, repêchage à tour de rôle, agents libres et saison suivante']],
    ['2.8.0', ['Ligue à deux : créer ou rejoindre avec un code, « Prêt » pour avancer, échanges et messages entre DG (saison et séries)']],
    ['2.7.2', ['Préparation de la ligue à deux DG']],
    ['2.7.1', ['Crédits']],
    ['2.7.0', ['Journal des nouveautés, au bas du Bureau et à l’écran de connexion']],
    ['2.6.0', ['Bouton « Prochain événement », et la semaine simulée s’arrête s’il se passe quelque chose de sérieux', 'La pastille des nouvelles ne compte que ton club', 'Liste des blessés à long terme directement au Bureau', 'Échange de choix au repêchage : plus de refus pour un effectif trop gros']],
    ['2.5.0', ['Installation sur l’écran d’accueil et jeu hors ligne', 'Avertissement quand deux appareils n’ont pas la même partie', 'Soirée des trophées, un lauréat à la fois', 'Barre du bas allégée avec un menu « Plus »', 'Rappels d’urgence quand il manque des joueurs', 'Frères dans la ligue et nationalités plus proches de la réalité']],
    ['2.4.1', ['Plus de prolongations', 'Gros salaires et progression des vedettes mieux dosés']],
    ['2.4.0', ['22 trophées de fin de saison', 'Sauvegarde plus légère', 'Statistiques, blessures, suspensions et échanges entre DG plus réalistes']],
    ['2.3', ['Ligue à 32 clubs, associations et divisions', 'Dépistage par pays et par ville', 'Connexion Google et sauvegarde en ligne', 'Le bouton retour du téléphone fonctionne dans le jeu']],
  ];
  // Jouer sans compte : l'appareil s'en souvient, jusqu'à une déconnexion
  const CLE_SANS = 'warroom.sanscompte', lireSans = () => { try { return localStorage.getItem(CLE_SANS) === '1'; } catch { return false; } };
  const retenirSans = x => { sansCompte = x; try { x ? localStorage.setItem(CLE_SANS, '1') : localStorage.removeItem(CLE_SANS); } catch { } };
  let compte, panne = false, sansCompte = lireSans(), essai = ''; // compte : undefined tant que Google n'a pas répondu
  async function relier(c, base) {
    // En ligue, la reconnexion ne doit pas remettre la partie solo à l'écran
    if (lg && c) { db = base; compte = c; retenirSans(false); draw(); return suiteCompte(); }
    db = base; cloudOK = false; hold = false; panne = false;
    if (base) try {
      const s = await db.doc('saves/main').get(), d = s.exists ? s.data() : null, g = d ? await unpack(d) : null; cloudOK = true;
      if (!actuelle(g)) setTimeout(cloud);
      else if (!S) { S = g; keep(); marquer(g); toast('Ta partie en ligne est chargée.'); }
      else if (S.gid !== g.gid) hold = g; // deux parties différentes : c'est à toi de choisir
      else {
        const quoi = Nuage.decider(S.ts, g.ts, vu());
        if (quoi === 'choisir') hold = g;
        else if (quoi === 'charger') { S = g; keep(); marquer(g); toast('Ta partie en ligne est chargée.'); }
        else if (quoi === 'envoyer') setTimeout(cloud);
        else marquer(g);
      }
    } catch (e) {
      if (c) compte = c;
      // Une copie en ligne coupée en plein envoi ne se lira plus jamais : la partie de cet appareil la remplace
      if (e.code === 'incomplete' && S) { cloudOK = true; setTimeout(cloud); } else { echecs = Math.max(echecs, 2); rater(); }
    }
    compte = c; if (c) retenirSans(false); draw(true); suiteCompte();
    if (!c) { if (lg) { finEcoute?.(); lg = null; } return; }
    let code = null; try { code = localStorage.getItem(CLE_LIGUE); } catch { }
    if (code && !lg) entrer(code).catch(rate2);
  }
  // Le délai de la ligue peut expirer pendant que la page reste ouverte
  setInterval(() => { if (lg) avancerSiPret(); }, 60000);
  /* ---------- La ligue à deux ----------
     En ligue, S est la partie partagée, ouverte sur mon bureau. La partie solo reste intacte sur
     l'appareil et dans la sauvegarde en ligne. `lg` : { code, fiche, rev, attente } */
  let lg = null, envoi = null, aEnvoyer = false, dernierTexte = '', finEcoute = null;
  const CLE_LIGUE = 'warroom.ligue', salle2 = () => Nuage.ligues();
  const codeNeuf = () => 'WR-' + [...crypto.getRandomValues(new Uint8Array(5))].map(n => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n % 32]).join('');
  const autreDg = () => S.ligue?.humains.find(t => t !== S.me);
  const monClub = fiche => fiche.dg[salle2().uid]?.club;
  // La partie est toujours rangée en ligne avec le bureau du créateur ouvert
  function texteLigue() {
    const moi = S.me; if (S.ligue) E.prendre(S, S.ligue.humains[0]);
    const x = ecrire(S); E.prendre(S, moi); return x;
  }
  function pousser() {
    if (!lg || lg.attente) return;
    aEnvoyer = true;
    envoi ||= (async () => {
      await new Promise(f => setTimeout(f, 600));
      while (aEnvoyer && lg) {
        aEnvoyer = false;
        const texte = texteLigue(); if (texte === dernierTexte) continue;
        try {
          const rev = await salle2().ecrire(lg.code, lg.rev, await pack(texte));
          if (rev === null) { await recharger(); toast('L’autre DG vient de jouer : vérifie ton dernier geste.'); }
          else { lg.rev = rev; dernierTexte = texte; status('Ligue à jour'); }
        } catch { status('La ligue ne répond pas'); toast('La ligue ne répond pas : ton dernier geste n’est pas enregistré.'); }
      }
      envoi = null; avancerSiPret();
    })();
  }
  async function recharger() {
    const d = await salle2().etat(lg.code); if (!d || !lg) return;
    const g = await unpack(d); if (!actuelle(g)) return;
    const avant = S?.ligue && Ligue.auMicro(S);
    S = g; lg.rev = d.rev; if (S.ligue) E.prendre(S, monClub(lg.fiche));
    if (S.ligue && Ligue.auMicro(S) === S.me && avant !== S.me) toast('C’est à ton tour de repêcher.');
    dernierTexte = texteLigue(); aEnvoyer = false; undo = []; draw();
  }
  // La fiche de la ligue change : quelqu'un s'est joint, a joué ou a cliqué « Prêt »
  async function nouvelle(fiche) {
    if (!lg) return;
    const attendait = lg.attente; lg.fiche = fiche; lg.attente = fiche.membres.length < 2 || !fiche.commencee;
    if (lg.attente) return draw();
    if (attendait || fiche.rev > lg.rev) { if (envoi) return; await recharger(); if (attendait) toast('La ligue est commencée.'); }
    else draw();
    avancerSiPret();
  }
  let avance = false;
  async function avancerSiPret() {
    if (!lg || lg.attente || avance || envoi || !Ligue.peutAvancer(S, lg.fiche.prets || {}, Date.now()).ok) return;
    avance = true;
    try {
      // La semaine se joue sur une copie : si l'autre appareil l'a déjà jouée, la mienne est jetée
      const moi = S.me, etape = Ligue.etape(S), copie = lire(texteLigue()); Ligue.avancer(copie);
      const texte = ecrire(copie), rev = await salle2().ecrire(lg.code, lg.rev, await pack(texte), { prets: {} });
      if (rev === null) await recharger();
      else { S = copie; E.prendre(S, moi); lg.rev = rev; lg.fiche = { ...lg.fiche, prets: {}, rev }; dernierTexte = texte; undo = []; tab = 'bureau'; draw(true); toast(ETAPES[etape][2]); }
    } catch { toast('La ligue n’a pas pu avancer. Réessaie.'); }
    avance = false;
  }
  async function entrer(code) {
    const fiche = await salle2().lire(code);
    if (!fiche || !fiche.membres.includes(salle2().uid)) { try { localStorage.removeItem(CLE_LIGUE); } catch { } return toast('Cette ligue est introuvable.'); }
    try { localStorage.setItem(CLE_LIGUE, code); } catch { }
    finEcoute?.(); clearTimeout(tmr); hold = false;
    lg = { code, fiche, rev: -1, attente: true };
    if (dlg.open) dlg.close();
    tab = 'bureau';
    finEcoute = salle2().ecouter(code, f => nouvelle(f).catch(() => toast('La ligue ne répond pas.')));
    draw(true);
  }
  async function sortir() {
    finEcoute?.(); finEcoute = null; lg = null; S = null; undo = []; tab = 'bureau';
    try { localStorage.removeItem(CLE_LIGUE); place.forcer(); const g = await relire(); if (lg || S) return; S = g; } catch { }
    draw(true);
  }
  const nomDg = () => (compte?.nom || 'DG').split(' ')[0].slice(0, 20);
  const listeClubs = (sauf, choisi) => E.TEAMS.map((t, i) => i === sauf ? '' : `<option value="${i}" ${i === choisi ? 'selected' : ''}>${esc(t.city)} ${esc(t.nick)}</option>`).join('');
  async function creerLigue() {
    const club = +$('lg-club').value, delai = +$('lg-delai').value, code = codeNeuf(), base = E.newLeague(club);
    Contrats.assurer(base); Ferme.assurer(base); Repechage.assurer(base); Ferme.completer(base); Vestiaire.assurer(base); base.gid = code;
    await salle2().creer(code, { membres: [salle2().uid], dg: { [salle2().uid]: { club, nom: nomDg() } }, clubHote: club, delai, rev: 0, prets: {}, commencee: false });
    if (await salle2().ecrire(code, 0, await pack(ecrire(base))) === null) throw new Error('écriture refusée');
    await entrer(code);
  }
  let trouvee = null;
  async function chercherLigue() {
    const code = $('lg-code').value.trim().toUpperCase().replace(/^(WR)?-?/, 'WR-'), fiche = await salle2().lire(code);
    if (!fiche) return toast('Aucune ligue avec ce code.');
    if (fiche.membres.includes(salle2().uid)) return entrer(code);
    if (fiche.membres.length > 1) return toast('Cette ligue est complète.');
    trouvee = { code, fiche };
    const hote = fiche.dg[fiche.membres[0]];
    fenetre('Rejoindre la ligue', `<p>Ligue de ${esc(hote.nom)}, qui dirige ${esc(E.TEAMS[hote.club].city)}.</p><label for="lg-club">Ton club<select id="lg-club">${listeClubs(hote.club)}</select></label><div class="row" style="margin-top:12px"><button class="btn" data-a="lgjoindre">Rejoindre</button></div>`);
  }
  async function joindreLigue() {
    const { code, fiche } = trouvee, club = +$('lg-club').value, uid = salle2().uid;
    // S'inscrire d'abord : seuls les membres peuvent lire la partie
    await salle2().changer(code, { membres: [...fiche.membres, uid], [`dg.${uid}`]: { club, nom: nomDg() } });
    await terminerInscription(code);
    await entrer(code);
  }
  async function terminerInscription(code) {
    const fiche = await salle2().lire(code), d = await salle2().etat(code), g = await unpack(d);
    if (!g.ligue) Ligue.creer(g, [fiche.dg[fiche.membres[1]].club], fiche.delai);
    if (await salle2().ecrire(code, d.rev, await pack(ecrire(g)), { commencee: true }) === null) throw new Error('la ligue a changé');
  }
  const rate2 = e => toast(`La ligue n’a pas répondu (${e.code || e.message}).`);
  // La ligue à deux est fermée pour le moment : mettre `true` pour la rouvrir. Une ligue déjà commencée continue
  const LIGUE_OUVERTE = false, LIGUE_ENTREES = ['lgcreer', 'lgcode', 'lgouvrir', 'lgchercher', 'lgjoindre'], BIENTOT = '<em class="bient9">Disponible bientôt</em>';
  const blocLigue = () => !LIGUE_OUVERTE && !lg ? `<div class="compte"><span>Ligue à deux : joue contre un ami.</span>${BIENTOT}</div>` : !Nuage.actif() || !compte ? '' : lg ? `<div class="compte"><span>Ligue à deux : <b>${esc(lg.code)}</b></span><button class="btn alt" data-a="lgsortir">Revenir à ma partie solo</button></div>` : `<div class="compte"><span>Joue contre un ami dans la même ligue.</span><button class="btn alt" data-a="lgcreer">Créer une ligue</button><button class="btn alt" data-a="lgcode">Rejoindre avec un code</button></div>`;
  function salleAttente() {
    $('top').hidden = $('nav').hidden = true; $('sync').innerHTML = '';
    const complet = lg.fiche.membres.length > 1;
    app.innerHTML = `<div class="porte" data-ab="WR"><small>Ligue à deux</small><h1>${esc(lg.code)}</h1><p>${complet ? 'Ton ami s’est joint : la ligue se prépare.' : 'Envoie ce code à ton ami. Il ouvre War Room, se connecte avec Google et choisit « Rejoindre avec un code ».'}</p>${complet && lg.fiche.membres[1] === salle2().uid ? '<button class="btn" data-a="lgfinir">Terminer l’inscription</button>' : ''}<button class="btn alt" data-a="lgsortir">Revenir à ma partie solo</button></div>${pied()}`;
  }
  /* Le bandeau du Bureau : qui est prêt, et ce qui retient la suite */
  const ETAPES = {
    semaine: ['', 'Prêt pour la semaine', 'La semaine est jouée.'],
    limite: ['Date limite : vous partagez la même horloge.', 'Prêt pour l’heure suivante', 'Une heure a passé.'],
    camp: ['Camp d’entraînement : faites vos choix avant de dire « Prêt ».', 'Prêt pour la suite du camp', 'Le camp avance.'],
    juillet: ['1er juillet : vous partagez la même horloge.', 'Prêt pour l’heure suivante', 'Une heure a passé.'],
    loterie: ['La saison est terminée. La saison morte commence.', 'Prêt pour la loterie', 'La loterie est tirée.'],
    repechage: ['', '', ''],
    marche: ['Le repêchage est terminé.', 'Prêt pour le marché', 'Le marché des agents libres est ouvert.'],
    depart: ['Le marché reste ouvert : le premier qui signe un joueur l’obtient.', 'Prêt pour la saison', 'La nouvelle saison commence.']
  };
  const nomLigue = t => Object.values(lg.fiche.dg).find(d => d.club === t)?.nom || T(t).city;
  function blocSemaine() {
    const prets = lg.fiche.prets || {}, r = Ligue.peutAvancer(S, prets, Date.now()), autre = autreDg(), e = Ligue.etape(S), qui = esc(nomLigue(autre));
    const ecrireBtn = `<button class="btn alt" data-a="lgecrire">Écrire à ${qui}</button><button class="btn alt" data-a="tab:face">Face-à-face</button>`;
    if (e === 'repechage') { const t = Ligue.auMicro(S); return `<div class="ligue-semaine"><p><b>${t === S.me ? 'C’est ton tour de repêcher.' : `${qui} est au micro (${esc(T(t).city)}).`}</b></p><p class="mut">La salle attend le DG au micro. L’ordinateur choisit pour les autres clubs.</p><div class="row">${ecrireBtn}</div><p class="mut"><a href="confidentialite.html" target="_blank" rel="noopener">Confidentialité : ce qui est conservé</a></p></div>`; }
    const manque = e === 'depart' ? Ligue.obstacles(S, S.me) : [];
    const quand = r.attente === 'delai' ? `La semaine avancera d’elle-même le ${new Date(r.fin).toLocaleString('fr-CA', { weekday: 'long', hour: '2-digit', minute: '2-digit' })}.` : e === 'semaine' && Ligue.grandMoment(S) ? 'La date limite approche : la ligue attend les deux DG.' : manque.length ? 'Règle d’abord ce qui empêche ton club de commencer la saison.' : '';
    const duel = e === 'semaine' && Ligue.cetteSemaine(S)[0];
    const affiche_ = duel ? `<div class="annonce-duel"><b>${duel.serie ? `Vous vous affrontez en séries (${duel.w[0]} à ${duel.w[1]})` : `${esc(T(duel.a).city)} à ${esc(T(duel.h).city)}, le ${Ligue.date(S.yr, duel.d)}`}</b><span>Match entre vous cette semaine. Prépare tes trios.</span><button class="btn alt" data-a="tab:tact">Mes trios</button></div>` : '';
    return `${affiche_}<div class="ligue-semaine">${ETAPES[e][0] ? `<p><b>${ETAPES[e][0]}</b></p>` : ''}<p><b>Toi</b> : ${prets[S.me] ? 'prêt' : 'pas encore'} · <b>${qui}</b> (${esc(T(autre).city)}) : ${prets[autre] ? 'prêt' : 'pas encore'}</p>${quand ? `<p class="mut">${quand}</p>` : ''}<div class="row"><button class="btn" data-a="lgpret" ${prets[S.me] || manque.length ? 'disabled' : ''}>${prets[S.me] ? 'En attente de l’autre DG' : ETAPES[e][1]}</button>${ecrireBtn}</div></div>`;
  }
  /* La page face-à-face : les deux clubs côte à côte, leurs duels et leurs échanges */
  function face() {
    const moi = S.me, lui = autreDg(), TB = E.table(S), l = Ligue.duels(S), an = y => `${2025 + y}-${String(26 + y).slice(-2)}`;
    const gagnant = m => m.s[0] > m.s[1] ? m.h : m.a, buts = (m, t) => m.s[m.h === t ? 0 : 1];
    const fiche = t => { const k = TB.findIndex(x => x.t === t), x = TB[k], eff = E.roster(S, t); return [`${x.w}-${x.l}-${x.o}`, x.pts, rangDe(x, k + 1), x.gf, x.ga, Math.round(E.teamOvr(S, t).all), M$(Contrats.espace(S, t)), eff.filter(p => p.inj).length]; };
    const A = fiche(moi), B = fiche(lui), noms = ['Fiche', 'Points', 'Rang', 'Buts pour', 'Buts contre', 'Cote', 'Plafond libre', 'Blessés'];
    const v = l.filter(m => gagnant(m) === moi).length, total = t => l.reduce((s, m) => s + buts(m, t), 0);
    const match = m => `<li><span class="g"><b>${esc(T(m.a).ab)} ${m.s[1]} · ${m.s[0]} ${esc(T(m.h).ab)}</b> <span class="mut">${an(m.yr)}${m.po ? ', séries' : ''}${m.x ? ', prol.' : ''}</span></span><span class="${gagnant(m) === moi ? 'V' : 'neg'}">${gagnant(m) === moi ? 'Victoire' : 'Défaite'}</span>${m.yr === S.yr && !m.po && m.r !== undefined ? `<button class="btn alt" data-a="box:s:${m.r}:${m.h}">Sommaire</button>` : ''}</li>`;
    const suite = Ligue.prochains(S).slice(0, 4), echanges = [...(S.ligue.echanges || [])].reverse(), lots = x => x?.length ? x.map(esc).join(', ') : 'rien';
    const tete = t => `<div style="--h:${T(t).c1}"><span class="av" style="--c:${T(t).c1}">${esc(T(t).ab)}</span><b>${t === moi ? 'Toi' : esc(nomLigue(t))}</b></div>`;
    return `<div class="acts"><button class="btn alt" data-a="tab:bureau">Retour au Bureau</button></div>
    <div class="faf-tete">${tete(moi)}<strong>${v} - ${l.length - v}</strong>${tete(lui)}</div>
    <p class="mut" style="text-align:center">${l.length ? `Victoires entre vous · buts ${total(moi)} à ${total(lui)}` : 'Aucun match entre vous pour le moment.'}</p>
    <h2>Les deux clubs</h2><ul class="faf">${noms.map((n, i) => `<li><b>${A[i]}</b><small>${n}</small><b>${B[i]}</b></li>`).join('')}</ul>
    <h2>Prochains duels</h2>${suite.length ? `<ul class="ls">${suite.map(m => `<li><span class="g">${m.serie ? `Série en cours, ${m.w[0]} à ${m.w[1]}` : `${esc(T(m.a).city)} à ${esc(T(m.h).city)}`}</span><span class="mut">${m.serie ? '' : Ligue.date(S.yr, m.d)}</span></li>`).join('')}</ul>` : '<p class="mut">Aucun autre match entre vous au calendrier.</p>'}
    ${l.length ? `<h2>Vos matchs</h2><ul class="ls">${[...l].reverse().slice(0, 12).map(match).join('')}</ul>` : ''}
    <h2>Vos échanges</h2>${echanges.length ? `<ul class="ls">${echanges.map(x => `<li><span class="g"><span class="mut">${an(x.yr)}, ${Ligue.date(x.yr, x.d)}</span><br>Tu as reçu : ${lots(x.recu[moi])}<br>${esc(nomLigue(lui))} a reçu : ${lots(x.recu[lui])}</span></li>`).join('')}</ul>` : '<p class="mut">Aucun échange entre vous.</p>'}`;
  }
  function ecrireAuDg(sujet = '') {
    fenetre(`Message au DG de ${esc(T(autreDg()).city)}`, `<label for="lg-sujet">Sujet<input type="text" id="lg-sujet" maxlength="80" value="${esc(sujet)}"></label><label for="lg-texte">Message<textarea id="lg-texte" rows="5" maxlength="1000"></textarea></label><div class="row" style="margin-top:12px"><button class="btn" data-a="lgenvoyer">Envoyer</button></div>`);
  }
  const LOGO_G = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
  const pied = () => `<p class="pied"><button data-a="nouveautes">War Room ${VERSION} · Nouveautés</button></p>`;
  /* Signaler un problème : la personne raconte, le jeu ajoute de quoi le retrouver. Rien ne part tout seul. */
  const details = () => {
    let err = ''; try { err = localStorage.getItem('warroom.erreur') || ''; } catch { }
    const u = navigator.userAgent, app = /Android/.test(u) ? 'Android' : /iPhone|iPad|iPod/.test(u) ? 'iPhone ou iPad' : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'Mac' : 'autre', nav = /SamsungBrowser/.test(u) ? 'Samsung Internet' : /Edg/.test(u) ? 'Edge' : /Firefox|FxiOS/.test(u) ? 'Firefox' : /Chrome|CriOS/.test(u) ? 'Chrome' : /Safari/.test(u) ? 'Safari' : 'autre';
    return [`Version ${VERSION}`, `Écran ${window.contexteErreur()}`, S ? `Club ${T(S.me).city} ${T(S.me).nick}` : '', `Appareil ${app}, ${nav}, ${innerWidth} x ${innerHeight}${dansAppli() ? ', dans une autre application' : autonome() ? ', installé' : ''}`, err.includes(`v${VERSION}`) ? `Dernière erreur : ${err.split('\n').slice(0, 2).join(' ')}` : ''].filter(Boolean).join('\n');
  };
  const rapport = () => `War Room, un problème\n\n${$('sig-texte').value.trim() || '(sans description)'}\n\n${details()}`;
  function signaler() {
    fenetre('Signaler un problème', `<div class="sig9"><label for="sig-texte">Qu’est-ce qui s’est passé ?</label><textarea id="sig-texte" maxlength="1500" placeholder="Ce que tu faisais, et ce qui cloche"></textarea>
      <p class="mut">Ton application de courriel s’ouvre avec le message prêt. Ajoute une capture d’écran si tu peux. Le créateur du jeu verra ton adresse de courriel.</p><details><summary>Ce qui est ajouté à ton message</summary><pre>${esc(details())}</pre></details>
      <div class="pied9"><button class="btn" data-a="sigenvoi">Écrire le courriel</button><button class="btn alt" data-a="sigcopie">Copier le message</button></div><p class="mut" id="sig-aide" role="status" hidden></p></div>`);
  }
  const copierRapport = () => navigator.clipboard.writeText(rapport()).then(() => toast('Message copié. Colle-le où tu veux.'), () => toast('Ton navigateur bloque la copie.'));
  const envoyerRapport = () => {
    const t = $('sig-texte'), aide = $('sig-aide');
    if (t.value.trim().length < 10) { t.focus(); return toast('Écris quelques mots sur le problème.'); }
    if (!window.ecrireRapport('War Room : un problème', rapport())) return toast('Tu as déjà envoyé cinq messages aujourd’hui. Réessaie demain.');
    aide.hidden = false; aide.textContent = `Rien ne s’ouvre ? Copie le message et envoie-le à ${window.adresseRapport()}.`;
  };
  // Sans réseau, on ne bloque pas une partie déjà sur l'appareil derrière la connexion
  const dansAppli = () => /FBAN|FBAV|FB_IAB|Instagram|Messenger|Line\//.test(navigator.userAgent);
  const enPorte = () => Nuage.actif() && !compte && !sansCompte && !(navigator.onLine === false && S);
  /* La langue : demandée une fois, avant tout le reste. La version anglaise est une page à part (en.html), fabriquée à partir du même code ; la partie sauvegardée est la même. */
  const CLE_LANGUE = 'warroom.langue', ANGLAIS = document.documentElement.lang === 'en', LG = ANGLAIS ? 'en' : 'fr';
  const lireLangue = () => { try { return localStorage.getItem(CLE_LANGUE); } catch { return 'fr'; } }, retenirLangue = k => { try { localStorage.setItem(CLE_LANGUE, k); } catch { } };
  const LANGUES = [['fr', 'Français', 'Dirige ton club en français'], ['en', 'English', 'Run your club in English']];
  // Le jeu vient d'ici : les drapeaux du Canada et du Québec, en haut à droite des écrans d'entrée. Dessinés, car Windows n'affiche pas ceux des emojis
  const PAYS9 = `<span class="pays9" role="img" aria-label="Fait au Québec, Canada"><svg viewBox="0 0 9600 4800" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="#fff" d="M0 0h9600v4800H0z"/><path fill="#d8202a" d="M0 0h2400v4800H0zM7200 0h2400v4800H7200zM4890 4430l-45-863a95 95 0 0 1 111-98l859 151-116-320a65 65 0 0 1 20-73l941-762-212-99a65 65 0 0 1-34-79l186-572-542 115a65 65 0 0 1-73-38l-105-247-423 454a65 65 0 0 1-111-57l204-1052-327 189a65 65 0 0 1-91-27l-332-652-332 652a65 65 0 0 1-91 27l-327-189 204 1052a65 65 0 0 1-111 57l-423-454-105 247a65 65 0 0 1-73 38l-542-115 186 572a65 65 0 0 1-34 79l-212 99 941 762a65 65 0 0 1 20 73l-116 320 859-151a95 95 0 0 1 111 98l-45 863z"/></svg><svg viewBox="0 0 600 400" aria-hidden="true"><path fill="#1f4fa3" d="M0 0h600v400H0z"/><path fill="#fff" d="M260 0h80v160h260v80H340v160h-80V240H0v-80h260z"/><g fill="#fff">${[[80, 25], [420, 25], [80, 265], [420, 265]].map(([x, y]) => `<path transform="translate(${x} ${y})" d="M50 0C44 12 36 22 36 36c0 12 7 20 10 30h8c3-10 10-18 10-30C64 22 56 12 50 0zM42 66C40 54 32 40 20 38 8 36 1 46 3 56c2 9 11 12 16 6-5-2-5-10 1-11 8-1 12 7 13 15zM58 66c2-12 10-26 22-28 12-2 19 8 17 18-2 9-11 12-16 6 5-2 5-10-1-11-8-1-12 7-13 15zM28 69h44v8H28zM45 80h10c1 11 5 17-5 29-10-12-6-18-5-29zM42 80c-1 10-7 16-16 14 4-4 7-8 7-14zM58 80c1 10 7 16 16 14-4-4-7-8-7-14z"/>`).join('')}</g></svg></span>`;
  function choixLangue() {
    $('top').hidden = $('nav').hidden = true; $('sync').innerHTML = '';
    const l = /^fr/i.test(navigator.language || '') ? LANGUES : [...LANGUES].reverse();
    app.innerHTML = `<div class="porte lng9" data-ab="WR">${PAYS9}<img src="icone-192.png" alt="" width="72" height="72"><h1>War Room <b class="hg9">Hockey Game</b></h1><p>${l.map(([k]) => `<span lang="${k}">${k === 'fr' ? 'Choisis ta langue' : 'Choose your language'}</span>`).join('')}</p>${l.map(([k, n, d]) => `<button lang="${k}" data-a="langue:${k}"><i aria-hidden="true">${k.toUpperCase()}</i><span><b>${n}</b><small>${d}</small></span></button>`).join('')}<p class="mut ou9"><span lang="${l[0][0]}">${l[0][0] === 'fr' ? 'Tu peux changer plus tard dans les Réglages.' : 'You can change this later in Settings.'}</span></p></div>`;
  }
  // L'autre langue, à portée de main avant même d'avoir un compte
  const autre51 = () => { const [k, n] = LANGUES.find(x => x[0] !== LG); return `<button class="lang51" lang="${k}" data-a="langue:${k}">${n}</button>`; };
  /* Le premier écran : se connecter. La partie suit le compte d'un appareil à l'autre. */
  function porte() {
    if (!lireLangue()) return choixLangue();
    $('top').hidden = $('nav').hidden = true; $('sync').innerHTML = ''; if (dlg.open) dlg.close();
    const google = `<button class="google" data-a="connecter">${LOGO_G}<span>Se connecter avec Google</span></button>`, creer = '<button class="or51" data-a="courriel"><span>Créer un compte</span></button><button class="lien51" data-a="courriel:entrer">J’ai déjà un compte</button>';
    const sans = principal => (principal ? '<button class="or51" data-a="sanscompte"><span>Jouer sans compte</span></button>' : '<button class="lien51 gris51" data-a="sanscompte">Jouer sans compte</button>') + '<p class="mot51">Ta partie reste sur cet appareil.</p>';
    // Google refuse souvent la connexion dans le navigateur de Messenger, Facebook ou Instagram : là, le compte par courriel passe devant
    const corps = compte === undefined && !panne ? '<p class="mot51">Vérification de ton compte…</p>'
      : panne ? `<p class="mot51" role="alert">La connexion en ligne ne répond pas. Tu pourras te connecter plus tard.</p>${sans(true)}`
      : dansAppli() ? `<p class="mot51">Pour te connecter avec Google, ouvre le menu <b>⋯</b> ou <b>⋮</b>, puis <b>Ouvrir dans le navigateur</b>.</p>${creer}${sans()}`
      : `${google}${creer}${sans()}`;
    app.innerHTML = `<div class="porte entree51" data-ab="WR"><div class="glace51" aria-hidden="true"></div>${autre51()}<div class="coeur51"><small>Deviens directeur général</small><h1>War Room <b class="hg9">Hockey Game</b></h1><p class="acc51">Bâtis ton club, du camp aux séries.</p>${corps}${essai && !panne ? `<p class="mot51" role="alert">${esc(essai)}</p>` : ''}</div><div class="bas51"><span>Fait au Québec</span>${PAYS9}</div></div>`;
  }
  /* Le compte par courriel : créer, se connecter, mot de passe oublié. Un vrai formulaire, pour que le téléphone propose et retienne le mot de passe. */
  const MOTS50 = {
    pris: 'Ce courriel a déjà un compte. Connecte-toi, ou utilise Google.', courriel: 'Vérifie ton courriel : il manque quelque chose.', court: 'Ton mot de passe doit avoir au moins 8 caractères.', faux: 'Le courriel ou le mot de passe ne marche pas.',
    trop: 'Trop d’essais. Attends quelques minutes, puis réessaie.', reseau: 'Pas de connexion. Réessaie quand le réseau revient.', autre: 'La connexion n’a pas abouti. Réessaie dans un moment.' };
  const VUES50 = {
    creer: ['Crée ton compte', 'Ta partie te suivra sur tous tes appareils.', 'Créer mon compte', [['entrer', 'J’ai déjà un compte']]],
    entrer: ['Se connecter', 'Avec ton courriel et ton mot de passe.', 'Se connecter', [['oubli', 'Mot de passe oublié ?'], ['creer', 'Créer un compte']]],
    oubli: ['Mot de passe oublié', 'On t’envoie un lien pour en choisir un autre.', 'Envoyer le lien', [['entrer', 'Retour']]]
  };
  function compteCourriel(vue = 'creer', garde = '') {
    let d = $('cpt50');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'cpt50'; d.setAttribute('aria-labelledby', 'cpt50-titre');
      d.addEventListener('close', () => { if (!compte) apresCompte = false; d.remove(); });
      d.addEventListener('click', e => {
        const b = e.target.closest('[data-c]'); if (!b) return; e.stopPropagation(); const k = b.dataset.c;
        if (k === 'fermer') return d.close();
        if (k === 'voir') { const m = $('cpt50-m'), cache = m.type === 'password'; m.type = cache ? 'text' : 'password'; b.textContent = cache ? 'Cacher' : 'Afficher'; b.setAttribute('aria-pressed', cache); return; }
        compteCourriel(k, $('cpt50-c').value);
      });
      d.addEventListener('submit', e => { e.preventDefault(); envoyer50(d); });
      document.body.append(d);
    }
    const [titre, mot, bouton, liens] = VUES50[vue]; d.dataset.vue = vue;
    d.innerHTML = `<form class="inst9 cpt50" novalidate><button type="button" class="x50" data-c="fermer" aria-label="Fermer">×</button><h2 id="cpt50-titre">${titre}</h2><p>${mot}</p>
      <label for="cpt50-c">Ton courriel</label><input id="cpt50-c" name="email" type="email" inputmode="email" autocomplete="${vue === 'creer' ? 'email' : 'username'}" autocapitalize="none" spellcheck="false" value="${esc(garde)}">
      ${vue === 'oubli' ? '' : `<label for="cpt50-m">Mot de passe</label><span class="mdp50"><input id="cpt50-m" name="password" type="password" autocomplete="${vue === 'creer' ? 'new-password' : 'current-password'}"><button type="button" data-c="voir" aria-pressed="false">Afficher</button></span>${vue === 'creer' ? '<small>Au moins 8 caractères.</small>' : ''}`}
      <p class="err50" role="alert" id="cpt50-mot" hidden></p><button class="btn large-plein" id="cpt50-ok">${bouton}</button>
      <div class="liens50">${liens.map(([k, t]) => `<button type="button" data-c="${k}">${t}</button>`).join('')}</div></form>`;
    if (!d.open) d.showModal(); $('cpt50-c').value ? $('cpt50-m')?.focus() : $('cpt50-c').focus();
  }
  async function envoyer50(d) {
    const vue = d.dataset.vue, c = $('cpt50-c').value.trim(), m = $('cpt50-m')?.value || '', ok = $('cpt50-ok'), dit = (t, bien) => { const e = $('cpt50-mot'); if (!e) return; e.textContent = t; e.hidden = false; e.className = bien ? 'ok50' : 'err50'; };
    if (ok.disabled) return; if (!/^\S+@\S+\.\S+$/.test(c)) return dit(MOTS50.courriel); if (vue === 'creer' && m.length < 8 || vue === 'entrer' && !m) return dit(vue === 'creer' ? MOTS50.court : MOTS50.faux);
    ok.disabled = true;
    try {
      if (vue === 'oubli') { await Nuage.oublier(c, LG).catch(e => { if (Nuage.motif(e) !== 'faux') throw e; }); dit('Si ce courriel a un compte, le lien arrive bientôt. Regarde aussi dans les indésirables.', true); return; }
      await (vue === 'creer' ? Nuage.creer(c, m, LG) : Nuage.entrer(c, m));
      const garde = apresCompte; d.close(); apresCompte = garde; if (compte) suiteCompte();
      toast(vue === 'creer' ? 'Compte créé. Confirme ton courriel avec le lien reçu, au besoin dans les indésirables.' : 'Te voilà connecté.');
    } catch (e) { dit(MOTS50[Nuage.motif(e)]); } finally { ok.disabled = false; }
  }
  const btnCourriel = '<button class="btn alt" data-a="courriel">Créer un compte</button>';
  const blocCompte = () => !Nuage.actif() ? '' : compte ? `<div class="compte"><span>Sauvegarde en ligne : <b>${esc(compte.courriel)}</b></span><button class="btn alt" data-a="deconnecter">Se déconnecter</button></div>` : `<div class="compte"><span>Ta partie reste sur cet appareil.</span><button class="google" data-a="connecter">${LOGO_G}<span>Se connecter avec Google</span></button>${btnCourriel}</div>`;
  /* Installer sur l'écran d'accueil : le navigateur nous prête son invitation */
  let invite = null;
  const blocInstall = () => invite ? '<div class="compte"><span>Ajoute War Room à ton écran d’accueil : une icône, et ça marche sans réseau.</span><button class="btn alt" data-a="installer">Installer</button></div>' : '';
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); invite = e; proposerInstall(); if (S && !enPorte() && (tab === 'bureau' || tab === 'reg')) draw(); });
  window.addEventListener('appinstalled', () => { invite = null; document.getElementById('inst')?.remove(); });
  /* Le plein écran : sur iPhone, seule l'icône de l'écran d'accueil l'ouvre, et aucun navigateur n'offre de bouton pour l'ajouter.
     On montre donc les étapes : sortir du navigateur de Facebook, garder sa partie, puis ajouter l'icône. */
  const surApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || surIPad();
  const surIPad = () => /iPad/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
  const PICTOS = { partager: 'M12 15V3M8 6.5L12 3l4 3.500M7 10H5.500v11h13V10H17', plus: 'M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM12 8.500v7M8.500 12h7', nav: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM15.500 8.500l-2 5-5 2 2-5z' };
  const picto = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PICTOS[k]}"/></svg>`;
  const etapes19 = l => `<ol class="et19">${l.map(([d, t, s], n) => `<li><i aria-hidden="true">${n + 1}</i><span class="pi19">${d}</span><span><b>${t}</b><small>${s}</small></span></li>`).join('')}</ol>`;
  const etapesNavig = () => etapes19([['<b aria-hidden="true">⋯</b>', 'Ouvre le menu ⋯ ou ⋮', 'Dans un coin de l’écran'], [picto('nav'), 'Ouvrir dans le navigateur', surApple() ? 'Le jeu s’ouvre dans Safari' : 'Le jeu s’ouvre dans Chrome']]);
  // Où est le bouton ? Safari 26 l'a rangé sous ⋯, à droite en bas ; avant, il était au centre ; sur iPad et dans Chrome, en haut
  const safari51 = () => +(navigator.userAgent.match(/Version\/(\d+)/) || [])[1] || 0, enHaut51 = () => surIPad() || /CriOS|FxiOS|EdgiOS/.test(navigator.userAgent);
  const fleche51 = () => enHaut51() ? 'haut' : safari51() === 26 ? 'droite' : safari51() < 26 ? 'centre' : '';
  const etapesApple = () => etapes19([
    enHaut51() || safari51() < 26 ? [picto('partager'), 'Touche Partager', enHaut51() ? 'En haut, à côté de l’adresse' : 'Au centre, en bas de l’écran'] : ['<b aria-hidden="true">⋯</b>', 'Touche ⋯, puis Partager', safari51() === 26 ? 'En bas de l’écran, à droite' : 'Dans la barre de Safari'],
    [picto('plus'), 'Sur l’écran d’accueil', 'Fais défiler la liste au besoin'],
    ['<img src="icone-192.png" alt="">', 'Touche Ajouter', 'Puis ouvre War Room par l’icône']]);
  // 'appli' : navigateur de Facebook ou Messenger ; 'offre' : iPhone et iPad, tout sur un écran ; 'invite' : Android et ordinateur
  const ECRANS19 = {
    invite: () => ['Installe War Room', '<p>Une icône sur ton écran, le jeu en plein écran et sans réseau.</p>', [['oui', 'Installer'], ['non', 'Plus tard']]],
    appli: () => [surApple() ? 'Passe dans Safari' : 'Passe dans ton navigateur', `<p>Tu es dans le navigateur d’une autre application. Le plein écran et ta sauvegarde marchent mieux dans ${surApple() ? 'Safari' : 'Chrome'}.</p>${etapesNavig()}`, [['copier', 'Copier le lien'], ['non', 'Jouer ici quand même']]],
    offre: () => ['Joue en plein écran', `${sansSauvegarde() ? '<div class="avant51"><span>Crée un compte d’abord pour retrouver ta partie dans l’icône.</span><button class="btn" data-i="courriel">Créer un compte</button></div>' : ''}${etapesApple()}`, [['non', 'Plus tard']], fleche51() ? `<i class="fl51 ${fleche51()}" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3v17M5 13l7 7 7-7"/></svg></i>` : '']
  };
  const sansSauvegarde = () => !!S && Nuage.actif() && !compte;
  let apresCompte = false;
  function ecranInstall(quoi) {
    let d = $('inst');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'inst'; d.setAttribute('aria-labelledby', 'inst-titre');
      d.addEventListener('close', () => { try { localStorage.setItem(CLE_INSTALL, d.dataset.vu); } catch { } d.remove(); });
      d.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; e.stopPropagation(); GESTES19[b.dataset.i](d); });
      document.body.append(d);
    }
    // Vu une fois à l'arrivée, puis une dernière fois après un premier match
    d.dataset.vu = quoi === 'appli' || quoi === 'invite' ? '1' : '2';
    const [titre, corps, boutons, pied19 = ''] = ECRANS19[quoi]();
    d.innerHTML = `<div class="inst9">${quoi === 'offre' ? '' : '<img src="icone-192.png" alt="" width="64" height="64">'}<h2 id="inst-titre">${titre}</h2>${corps}<p class="mut" role="status" id="inst-mot" hidden></p>
      ${boutons.map(([k, t], n) => `<button class="btn ${n || boutons.length === 1 ? 'alt ' : ''}large-plein" data-i="${k}">${t}</button>`).join('')}${pied19}</div>`;
    if (!d.open) d.showModal();
  }
  const motInstall = t => { const e = $('inst-mot'); if (e) { e.textContent = t; e.hidden = false; } };
  const GESTES19 = {
    non: d => d.close(),
    oui: d => { invite?.prompt(); invite = null; d.close(); },
    courriel: () => { compteCourriel(); apresCompte = true; },
    copier: () => { const lien = location.origin + location.pathname, rate = () => motInstall(`Copie bloquée ici. L’adresse : ${lien}`); try { navigator.clipboard.writeText(lien).then(() => motInstall('Lien copié. Colle-le dans la barre d’adresse de ton navigateur.'), rate); } catch { rate(); } }
  };
  // Une fois connecté, on reprend aux étapes, là où il était rendu
  const suiteCompte = () => { if (!apresCompte || !compte) return; apresCompte = false; if ($('inst')) ecranInstall('offre'); };
  const CLE_INSTALL = 'warroom.install';
  let attente19;
  const matchJoue = () => { const x = S && (S.yr > 1 ? { w: 1, l: 0, o: 0 } : E.table(S).find(t => t.t === S.me)); return !!x && x.w + x.l + x.o > 0; };
  function proposerInstall() {
    clearTimeout(attente19);
    let vu; try { vu = localStorage.getItem(CLE_INSTALL); } catch { return; }
    if (autonome() || $('inst') || vu === '2') return;
    const quoi = dansAppli() ? 'appli' : invite ? 'invite' : surApple() ? 'offre' : '';
    if (!quoi || quoi !== 'offre' && vu) return;
    // Jamais par-dessus autre chose : un match, un article, une offre. Sur iPhone, on attend aussi un premier match, de retour au Bureau
    const occupe = !lireLangue() || $('maj9').open || dlg.open || live.open || simu;
    if (occupe || quoi === 'offre' && (enPorte() || tab !== 'bureau' || !matchJoue())) { attente19 = setTimeout(proposerInstall, 2500); return; }
    ecranInstall(quoi);
  }
  setTimeout(proposerInstall, 1500);
  if (window.isSecureContext && !window.claude && navigator.serviceWorker && /^https?:/.test(location.protocol)) navigator.serviceWorker.register(`sw.js?v=${VERSION}`).then(() => ANGLAIS && navigator.serviceWorker.ready).then(r => r && r.active?.postMessage('anglais')).catch(() => { });
  const enPanne = () => { if (compte === undefined || compte === null) { panne = true; if (enPorte()) porte(); } };
  const keep = () => { place.poser(ecrire(S)); };
  let bootTs = 0;

  let tt; function toast(x) {
    clearTimeout(tt); dlg.querySelector('.avis')?.remove();
    // Une fenêtre ouverte passe par-dessus la page : le message doit s'afficher dedans
    if (dlg.open) { const e = document.createElement('p'); e.className = 'avis'; e.setAttribute('role', 'alert'); e.textContent = x; dlg.append(e); $('toast').textContent = ''; tt = setTimeout(() => e.remove(), 6000); return; }
    $('toast').textContent = x; tt = setTimeout(() => $('toast').textContent = '', 3200);
  }
  const colors = t => { document.documentElement.style.setProperty('--c1', t.c1); document.documentElement.style.setProperty('--c2', t.c2); };

  // Sur le fond presque noir, une couleur de club trop sombre disparaît : on prend sa deuxième couleur
  const clarte = h => [1, 3, 5].reduce((t, k, n) => { const v = parseInt(h.slice(k, k + 2), 16) / 255; return t + [.2126, .7152, .0722][n] * (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); }, 0);
  const vif = t => clarte(t.c1) < .035 ? t.c2 : t.c1;

  /* ---------- Écrans ---------- */
  const NAV = [['bureau', 'Bureau', '<path d="M4 11l8-7 8 7v9H4zM10 20v-6h4v6"/>'], ['mail', 'Courriel', '<path d="M3 6h18v12H3zM3 7l9 7 9-7"/>'], ['cal', 'Calendrier', '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>'], ['equipe', 'Équipe', '<circle cx="9" cy="8" r="3.500"/><path d="M3 20c0-4 3-6 6-6s6 2 6 6M16 5a3.500 3.500 0 0 1 0 6.500M18 14c2 .8 3 3 3 6"/>'], ['fin', 'Finances', '<circle cx="12" cy="12" r="9"/><path d="M15 9c-1-1.500-6-1.500-6 .800s6 1.700 6 4.200-5 2.500-6 1M12 6v12"/>'], ['ligue', 'Ligue', '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 5H4c0 4 2 5 4 5M16 5h4c0 4-2 5-4 5M12 13v4M8 20h8M10 17h4"/>'], ['contacts', 'Téléphone', '<path d="M5 4h4l2 5-2.500 1.500a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/>'], ['nouv', 'Nouvelles', '<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-3 2M7 9h7M7 12h7M7 15h4"/>'], ['reg', 'Réglages', '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>']];
  // Sur cellulaire, ces quatre sections passent sous « Plus »
  const SECONDAIRES = ['cal', 'fin', 'nouv', 'reg'];
  const POINT = '<span class="badge point" role="img" aria-label="nouveau"></span>';
  const menuPlus = () => fenetre('Plus', `<div class="menu">${NAV.filter(x => SECONDAIRES.includes(x[0])).map(([i, n, d]) => `<button class="btn alt ${i === 'nouv' && nonLusClub() ? 'aneuf' : ''}" data-a="tab:${i}"><svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>${n}${i === 'nouv' && nonLusClub() ? POINT : ''}</button>`).join('')}</div>`);
  // Dans le téléphone : le logo pour un DG, les initiales pour les autres
  const rondClub = ab => { const t = S.teams.find(t => t.ab === ab); return t && Logos.de(t) ? crest(t, 42) : `<span class="rond9">${esc(ab)}</span>`; };
  // La partie vient de l'autre langue : ses textes passent dans celle-ci, une seule fois
  let accorde = false;
  async function accorderLangue() {
    const g = S; accorde = true;
    try { const paires = await (await fetch(`en/dico.json?v=${VERSION}`)).json(); if (S !== g) return; Langue.traduire(g, paires, LG); save(); draw(); }
    catch { /* sans réseau : au prochain chargement */ } finally { accorde = S === g; }
  }
  // Des dossiers mêlés par une ancienne version : réparés une fois, à l'ouverture
  async function reparerLangue() {
    const g = S; if (LG !== 'fr' || !g || lg || !Langue.mele(g) || !/^https?:/.test(location.protocol)) return;
    try { const paires = await (await fetch(`en/dico.json?v=${VERSION}`)).json(); if (S === g && Langue.reparer(g, paires)) { save(); if (!dlg.open) draw(); } } catch { /* sans réseau : au prochain chargement */ }
  }
  function draw(top) {
    if (S && !lg && !accorde && (S.langue || 'fr') !== LG && /^https?:/.test(location.protocol)) accorderLangue();
    Logos.poser(S ? S.teams : E.TEAMS);
    if (S && !lg && !M && !simu && Niveaux.tenir(S)) save(); // l'adjoint règle ce qui lui est confié
    // Le bilan de l’entre-saison : photo du club à la fin de la saison, note quand la suivante commence (en ligue, c’est Ligue.avancer)
    if (S && !lg && ['done', 'repechage', 'intersaison'].includes(S.ph) && !S.ete && S.P) { S.ete = Reaction.photo(S); save(); }
    else if (S && !lg && S.ete && S.ph === 'season') { Reaction.bilanEte(S); delete S.ete; save(); }
    if (S && !lg && !Camp.actif(S) && News.avantSaison(S)) save();
    // La Coupe gagnée s'ouvre toute seule, une fois, dès que rien d'autre n'est ouvert
    if (S && !lg && S.P && S.vuCoupe !== S.yr && Coupe.gagnee(S) && !Coupe.remise(S)) setTimeout(() => { if (S && S.vuCoupe !== S.yr && Coupe.gagnee(S) && !enPorte() && !document.querySelector('dialog[open]')) { S.vuCoupe = S.yr; etape34 = 1; save(); soiree34(); } }, 500);
    // Une partie d'avant les finances : on demande une seule fois comment gérer l'argent, au Bureau, quand rien d'autre n'est ouvert
    if (S && !lg && S.P && tab === 'bureau' && jamaisDemande()) setTimeout(() => { if (S && !lg && tab === 'bureau' && jamaisDemande() && !(S.reac && !S.reac.vu) && !enPorte() && !simu && !document.querySelector('dialog[open]')) { S.finDit = 1; save(); act.offre49(); } }, 700);
    if (S?.reac && !S.reac.vu) setTimeout(() => { if (S?.reac && !S.reac.vu && !$('maj9').open) montrerReac(); }, 450);
    document.body.classList.remove('pc47');
    if (!lireLangue()) return choixLangue();
    if (enPorte()) return porte();
    document.body.classList.toggle('ligue', !!lg);
    // Au repêchage, l'écran reste neutre tant que ce n'est pas mon club qui parle ; à la loterie, tant que je n'y suis pas
    app.classList.toggle('neutre35', !!S && tab === 'bureau' && S.ph === 'repechage' && !!S.rep && !Repechage.termine(S) && (loterieEnCours() ? !S.rep.tours.slice(0, S.rep.dehors.length).some(x => x.t === S.me) : !Repechage.auTour(S)));
    document.body.classList.toggle('tel8', !large.matches && nouveauTel());
    if (lg?.attente) return salleAttente();
    if (tab === 'face' && !lg) tab = 'bureau';
    if (!S) return start(); if (!lg && !S.potE) { Repechage.marges(S); save(); } if (!S.lah) { Contrats.assurer(S); Ferme.assurer(S); save(); } Parcours.assurer(S); if (Contrats.volets(S)) save(); if (!lg && S.ph === 'season' && Contrats.garnirBassin(S)) save(); if (Ferme.completer(S)) save(); if (Repechage.potentiels(S)) save(); if (!lg && Carriere.reprendre(S)) save(); if (!lg && (!S.tete56 || S.ph === 'repechage' && !S.rep.v)) corrigerRep(); Vestiaire.assurer(S); Entraineurs.assurer(S); if (!lg && !S.pers) { Personnel.assurer(S); save(); } if (Contrats.maj26(S)) save(); if (Contrats.motiver(S)) save(); Carriere.assurer(S); if (Chronique.passe(S)) save(); if (Trophees.renommer(S)) save(); Recits.brancher(t => S?.bancs && Entraineurs.coach(S, t).nom); Coulisses.assurer(S); Gestion.assurer(S); if (!S.plafonne || !S.choix || (S.ph === 'season' && !S.classe)) { Contrats.assurer(S); Repechage.assurer(S); save(); } colors(me()); if (Courrier.relever(S)) save(); const TB = E.table(S), k = TB.findIndex(x => x.t === S.me), m = TB[k];
    if (!lg && Finances.assurer(S)) save();
    $('top').hidden = $('nav').hidden = false;
    const [quoi, esp] = limite52();
    const maSerie = E.serieDe(S, S.me);
    $('top').innerHTML = `<div class="w">${crest(me(), 44)}<div><h1>${esc(me().city)} ${esc(me().nick)}</h1><p>${enTeteDate()}, direction des opérations hockey</p></div><div class="cap-top"><p>${maSerie ? `Série ${gagnees(maSerie, S.me)}-${gagnees(maSerie, maSerie.a === S.me ? maSerie.b : maSerie.a)} contre ${esc(T(maSerie.a === S.me ? maSerie.b : maSerie.a).ab)}` : S.ph === 'intersaison' ? `Entre-saison ${S.yr - 1}-${S.yr}` : Camp.actif(S) ? 'Camp d’entraînement' : `${m.w}-${m.l}-${m.o}, ${m.pts} pts${m.w + m.l + m.o ? `, ${ords(k + 1)} rang` : ''}`}</p><p>${quoi} : <span class="${esp < 0 ? 'neg' : ''}">${M$(esp)}</span> libres</p></div></div>`;
    $('nav').dataset.ab = me().ab; $('nav').firstElementChild.dataset.nom = `${me().city}\n${me().nick}`;
    $('nav').firstElementChild.innerHTML = NAV.map(([i, n, d]) => `<button class="${SECONDAIRES.includes(i) ? 'sec' : ''}" data-a="tab:${i}" ${tab === i ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>${n}${i === 'mail' ? (Courrier.aRepondre(S) ? `<span class="badge">${Courrier.aRepondre(S)}</span>` : Courrier.nonLus(S) ? POINT : '') : ''}${i === 'nouv' && nonLusClub() ? POINT : ''}${i === 'contacts' && Appels.enAttente(S).length ? `<span class="badge" aria-label="appels en attente">${Appels.enAttente(S).length}</span>` : ''}${i === 'equipe' && nbOffres() ? `<span class="badge">${nbOffres()}</span>` : ''}</button>`).join('') + `<button class="plus" data-a="plus" ${SECONDAIRES.includes(tab) ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>Plus${nonLusClub() ? POINT : ''}</button>`;
    const resume = g => { const k = E.table(g).findIndex(x => x.t === g.me), x = E.table(g)[k]; return `jouée le ${new Date(g.ts).toLocaleString('fr-CA', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}, saison ${g.yr}, ${esc(g.teams[g.me].nick)}, ${x.w}-${x.l}-${x.o}, ${ords(k + 1)} rang`; };
    $('sync').innerHTML = hold ? `<p><b>${hold.gid === S.gid ? 'Ta partie a avancé sur deux appareils.' : 'Une autre partie existe dans ta sauvegarde en ligne.'}</b> Laquelle gardes-tu ? L’autre sera remplacée.</p><p>En ligne : ${resume(hold)}<br>Sur cet appareil : ${resume(S)}</p><div class="row"><button class="btn" data-a="hold:1">Prendre celle en ligne</button><button class="btn alt" data-a="hold:0">Garder celle d’ici</button></div>` : '';
    suivrePas();
    const corps = (lg && tab === 'bureau' ? blocSemaine() : '') + { mail, bureau, equipe, fin, cal, ligue, nouv, face, reg, contacts }[tab](TB);
    app.innerHTML = (S.ph === 'repechage' && loterieEnCours() ? '' : banniere(TB)) + corps; if (top) scrollTo(0, 0);
    plier();
    // Sur grand écran, tout tient dans la fenêtre
    if (large.matches) { document.body.classList.add('pc47'); Pages.ranger(app, `${tab}:${JSON.stringify(sub)}:${vueClass}:${vue45}:${vueLignes}`, top); }
    setTimeout(telephoner, 700);
  }
  /* Les longues pages : les listes s'arrêtent après quelques rangées, les sections de tactique se referment */
  const deplie = new Set();
  function plier() {
    const listes = { fin: '.scroll tbody', contacts: '.cont9 ul', ligue: sub.ligue === 'eq' ? '.cols' : sub.ligue === 'hist' ? 'ul.ls' : '', equipe: sub.equipe === 'eff' ? '.scroll tbody' : sub.equipe === 'ctr' ? '.scroll tbody' : sub.equipe === 'vest' || sub.equipe === 'ent' ? '.humeurs' : sub.equipe === 'ferme' ? '.scroll tbody' : '' }[tab];
    if (listes && !large.matches) app.querySelectorAll(listes).forEach((l, n) => {
      const rangees = [...l.children].filter(x => !x.querySelector(':scope > th')), cle = `${tab}:${sub[tab] || ''}:${n}`;
      // Les fiches hautes (moral, candidats) se replient plus tôt que les rangées simples
      const garde = l.classList.contains('humeurs') ? 4 : 10;
      if (rangees.length <= garde + 2) return;
      const ouvert = deplie.has(cle);
      rangees.slice(garde).forEach(x => x.classList.toggle('plie9', !ouvert));
      const b = document.createElement('button');
      b.className = 'btn alt voirplus9'; b.textContent = ouvert ? 'Réduire' : `Voir les ${rangees.length - garde} autres`;
      b.onclick = () => { if (!deplie.delete(cle)) deplie.add(cle); draw(); };
      (l.closest('.scroll') || l).after(b);
    });
    if (tab === 'equipe' && sub.equipe === 'tact') [...app.querySelectorAll(':scope > h2')].forEach((h, n) => {
      const corps = [];
      for (let e = h.nextElementSibling; e && e.tagName !== 'H2'; e = e.nextElementSibling) corps.push(e);
      if (!n) return; // le résumé du plan reste toujours visible
      const cle = `tact:${n}`, ouvert = deplie.has(cle);
      corps.forEach(e => e.classList.toggle('plie9', !ouvert));
      h.classList.add('pli9'); h.setAttribute('role', 'button'); h.tabIndex = 0; h.setAttribute('aria-expanded', ouvert);
      h.onclick = () => { if (!deplie.delete(cle)) deplie.add(cle); draw(); };
      h.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); h.onclick(); } };
    });
  }
  // Ce que le filet d'erreur ajoute à son code : l'écran ouvert et le jour de la partie
  window.contexteErreur = () => `${tab}${sub[tab] ? `/${sub[tab]}` : ''}${S ? ` · s${S.yr} j${S.d}${S.ligue ? ' ligue' : ''}` : ''}`;
  // La même affiche en tête de chaque section ; le Bureau a déjà celle du match
  function banniere(TB) {
    if (tab === 'bureau' && S.ph !== 'repechage' && S.ph !== 'intersaison') return '';
    if (tab === 'bureau' && Contrats.enJuillet(S)) return '';
    if (tab === 'cal' || tab === 'fin') return ''; // la journée a sa propre horloge, les finances leur propre carte
    const k = TB.findIndex(x => x.t === S.me), m = TB[k], eff = E.roster(S, S.me), o = E.teamOvr(S, S.me);
    const [sur, titre, chiffres] = {
      bureau: S.ph === 'repechage' ? ['Soirée du repêchage', `Repêchage ${2026 + S.yr}`, []] : S.ph === 'intersaison' ? ['Le marché est ouvert', 'Entre-saison', []] : ['Ta saison', 'Statistiques', [['Buts pour', m.gf], ['Buts contre', m.ga], ['Rang', rangDe(m, k + 1)]]],
      equipe: ['Ton effectif', 'L’équipe', [['Formation', Contrats.limiteEffectif(S) === Contrats.MAX_EFFECTIF ? `${Contrats.places(S, S.me)}/${Contrats.MAX_EFFECTIF}` : eff.length], ['Cote', Math.round(o.all)], ['Blessés', eff.filter(p => p.inj).length]]],
      mail: ['Ton bureau', 'Courriel', [['Non lus', Courrier.nonLus(S)], ['À répondre', Courrier.aRepondre(S)]]],
      nouv: ['La presse', 'Nouvelles', [['Non lus', nonLus()], ['Partisans', `${Math.round(S.fans)} %`]]],
      reg: ['Ton jeu', 'Réglages', []],
      contacts: ['Au bout du fil', 'Téléphone', []],
      cal: ['La route', 'Calendrier', [['Joués', m.gp], ['Restants', Math.max(0, S.sched.length - m.gp)], ['Fiche', `${m.w}-${m.l}-${m.o}`]]],
      face: ['Toi contre ton ami', 'Face-à-face', []],
      ligue: ['Coupe War Room', 'La ligue', [['Meneur', esc(T(TB[0].t).ab)], ['Points', TB[0].pts], ['Ton rang', rangDe(m, k + 1)]]],
    }[tab];
    return `<section class="affiche banniere ${tab === 'equipe' ? 'mince' : ''}" style="--a:${me().c1};--b:${me().c1}" data-b1="${esc(me().ab)}"><div><small>${sur}</small><b>${titre}</b></div><div class="chiffres">${chiffres.map(([n, v]) => `<div><b>${v}</b><small>${n}</small></div>`).join('')}</div></section>`;
  }
  /* ---------- Contacts, appels et textos ---------- */
  let ongletC = 'dg';
  const TEL9 = { tel: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/>', sms: '<path d="M4 5h16v11H9l-5 4z"/>' };
  function contacts() {
    const l = Appels.contacts(S, ongletC), bouton = (x, m, dit) => `<button class="joindre9" data-a="joindre:${ongletC}:${x.cle}:${m}" aria-label="${dit} ${esc(x.nom)}"><svg viewBox="0 0 24 24" aria-hidden="true">${TEL9[m]}</svg></button>`;
    const la = Appels.enAttente(S);
    return `${la.length ? `<h2>Appels en attente</h2><ul class="ls">${la.map(o => `<li ${bande(o.de)}><span class="g"><b>${esc(Carriere.nomDG(o.de, S))}</b><br><span class="mut">${esc(T(o.de).city)}${o.veut != null ? ` · au sujet de ${nm(P(o.veut))}` : ''}</span></span><button class="btn" data-a="decrocher:${o.id}">Rappeler</button></li>`).join('')}</ul>` : ''}<div class="cont9"><div class="ong">${Object.entries(Appels.GROUPES).map(([k, n]) => `<button data-a="cont:${k}" aria-pressed="${k === ongletC}">${n}</button>`).join('')}</div>
      <ul>${l.map(x => `<li>${rondClub(x.ab)}<span class="qui"><b>${esc(x.nom)}</b><span>${esc(x.sous)}</span></span>${x.sms ? bouton(x, 'sms', 'Texter') : ''}${x.tel ? bouton(x, 'tel', 'Appeler') : ''}</li>`).join('') || '<li class="mut">Personne à joindre ici pour le moment.</li>'}</ul></div>`;
  }
  // Les derniers échanges avec ce contact, à déplier
  function histoAppels(c) {
    const l = Appels.historique(S, c).filter(x => !(x.yr === S.yr && x.d === S.d));
    return l.length ? `<details class="histo9"><summary>Derniers échanges (${l.length})</summary><ul>${l.map(x => `<li><span class="mut">${x.yr === S.yr ? day(x.d, { day: 'numeric', month: 'short' }) : `saison ${2026 + x.yr}`}</span> ${esc(x.dit)}</li>`).join('')}</ul></details>` : '';
  }
  // Dans un appel d'offre : ton joueur contre celui du DG, pour évaluer l'offre avant de répondre
  function comparaisonOffre(c) {
    const o = c.offre != null ? (S.offres || []).find(x => x.id === c.offre) : null;
    if (!o || o.lot || o.veut == null || o.donne == null) return '';
    const a = P(o.veut), b = P(o.donne), rangPot = p => 'EDCBA'.indexOf(Potentiel.vu(S, p).lettre);
    const ca = Contrats.coup(a), cb = Contrats.coup(b), lignes = [['Cote', E.ovr(a), E.ovr(b)], ['Potentiel', pot9(a), pot9(b), rangPot(b) - rangPot(a)], ['Âge', a.age, b.age, a.age - b.age], ['Cap', M$(ca), M$(cb), ca - cb], ['Contrat', `${a.k?.an ?? 0} ans`, `${b.k?.an ?? 0} ans`, 0], ...familles(a).map(([n, l]) => [n, moyenne(a, l), moyenne(b, l)])];
    return `<details class="comp9 appel9"><summary>Comparer : ${esc(a.l)} contre ${esc(b.l)}</summary>${lignes.map(([n, va, vb, e = vb - va]) => `<div class="ligne9"><b class="${e < 0 ? 'mieux' : ''}">${va}</b><span>${n}</span><b class="${e > 0 ? 'mieux' : ''}">${vb}</b></div>`).join('')}</details>`;
  }
  function conversation() {
    const c = S.conv;
    if (!c) return;
    fenetre(c.mode === 'sms' ? 'Textos' : 'En ligne', `<div class="tete9">${rondClub(c.ab)}<div><b>${esc(c.nom)}</b><span>${esc(c.sous)}</span></div></div>
      ${histoAppels(c)}
      ${c.lignes.map(([q, t]) => `<p class="bul9 ${q}">${lier({ corps: [t] })[0]}</p>`).join('')}
      ${comparaisonOffre(c)}
      ${(o => o ? avisAdjoint(o) : '')(c.offre != null && !c.fini && (S.offres || []).find(x => x.id === c.offre))}
      <div>${c.choix.map(([k, t, n]) => `<button class="rep9" data-a="dire:${k}">${esc(t)}${n ? ` <small>· ${esc(n)}</small>` : ''}</button>`).join('')}${c.fini ? `<button class="rep9" data-a="close">${c.mode === 'sms' ? 'Fermer' : 'Raccrocher'}</button>` : ''}</div>`);
    dlg.classList.add('tel9');
    const d = dlg.querySelector('.db'); d.scrollTop = d.scrollHeight;
  }
  // Le téléphone sonne : un DG veut parler d'un gros dossier
  function telephoner() {
    if ($('maj9').open || live.open) return; // Pas pendant un match : il rappellera au retour
    const o = !dlg.open && Appels.sonnerie(S);
    if (!o) return;
    o.sonne = true; save();
    const t = T(o.de);
    fenetre('Appel entrant', `<div class="sonne9">${rondClub(t.ab)}<h2><button class="lk" data-a="team:${o.de}">${esc(Carriere.nomDG(o.de, S))}</button></h2><p class="mut">DG · ${esc(t.city)} ${esc(t.nick)}<br>Relation : ${Carriere.LIEN(Carriere.relation(S, o.de)).toLowerCase()}</p>${o.veut != null ? `<p>Au sujet de ${lk(P(o.veut))}</p>` : ''}<div class="duo9"><button class="non9" data-a="refuserappel:${o.id}">Refuser</button><button class="oui9" data-a="decrocher:${o.id}">Répondre</button></div></div>`);
    dlg.classList.add('tel9');
  }

  /* ---------- Courrier ---------- */
  const DOSSIERS = [['recu', 'Boîte de réception'], ['echange', 'Échanges'], ['direction', 'Ma direction'], ['agent', 'Agents'], ['medical', 'Médical'], ['proprio', 'Propriétaire'], ['media', 'Médias'], ['ligue', 'Ligue'], ['drap', 'À suivre'], ['archive', 'Archives']];
  let mdos = 'recu', msel = null;
  const dans = (m, d) => d === 'archive' ? m.etat === 'archive' : Courrier.ouvert(m) && (d === 'recu' || (d === 'drap' ? m.drap : m.dos === d));
  const quand = m => m.yr !== S.yr ? 'Saison passée' : m.d >= E.auj(S) ? 'Aujourd’hui' : m.d === E.auj(S) - 1 ? 'Hier' : day(m.d);
  const pastille = m => m.eq != null && Logos.de(T(m.eq)) ? crest(T(m.eq), 40) : m.eq != null ? `<span class="av" style="--c:${T(m.eq).c1}">${esc(T(m.eq).ab)}</span>` : `<span class="av">${m.dos === 'medical' ? '✚' : esc(m.de.split(' ').filter(x => /^\p{Lu}/u.test(x)).slice(-2).map(x => x[0]).join(''))}</span>`;
  const gestesDepart = p => `<div class="tons"><button class="btn" data-a="texto:${p.i}">${Vestiaire.texto(S, p)?.fini ? 'Relire la conversation' : 'Le convaincre de rester'}</button>${p.demande ? `<button class="btn alt" data-a="chercher:${p.i}">Chercher un échange</button><button class="btn alt" data-a="ignorer:${p.i}" ${p.ignore === S.yr ? 'disabled' : ''}>${p.ignore === S.yr ? 'Ignoré' : 'Ignorer'}</button>` : ''}</div>`;
  // Parler à un de mes joueurs : son problème, ta réponse, ce que ça change
  const barreMoral = (a, b = a) => `<div class="moral9"><div><small>Moral</small><b>${a === b ? a : `${a} → ${b}`}</b></div><i><u style="width:${Math.min(a, b)}%;background:${teinte(b)}"></u>${a !== b ? `<u class="${b > a ? 'plus' : 'moins'}" style="width:${Math.abs(b - a)}%"></u>` : ''}</i></div>`;
  function suiviPromesse(p) {
    const x = Vestiaire.promesse(S, p); if (!x) return '';
    const titre = { role: 'un grand rôle', gagner: 'une équipe qui gagne', contrat: 'une prolongation' }[x.type], n = (k, m) => `${k} ${m}${k > 1 ? 's' : ''}`;
    const texte = x.type === 'contrat' ? `Encore ${n(x.reste, 'match')} pour lui faire signer un contrat.` : x.type === 'gagner' ? `${n(x.tenus, 'victoire')} sur les 10 promises, encore ${n(x.reste, 'match')}.` : `${n(x.tenus, 'match')} avec un grand rôle sur les 6 qu’il faut, encore ${x.reste} à jouer.`;
    const rates = x.type === 'contrat' ? 0 : x.joues - x.tenus, bons = x.type === 'contrat' ? x.joues : x.tenus;
    return `<div class="gage9"><b>Ta promesse : ${titre}</b><span>${texte}</span><div class="promesse9">${Array.from({ length: x.total }, (_, k) => `<i class="${k < bons ? 'oui' : k < bons + rates ? 'non' : ''}"></i>`).join('')}</div></div>`;
  }
  function discussion(i, r) {
    const p = P(i), attente = Vestiaire.attenteDG(S, p), s = r ? r.sujet : Vestiaire.sujet(S, p), m = Math.round(Vestiaire.moral(p)), bouton = (a, b, note) => `<button data-a="${a}"><b>${esc(b)}</b><span>${esc(note)}</span></button>`;
    const autres = [p.k?.cl && p.leve !== S.yr ? bouton(`lever:${i}`, 'Lui demander de lever sa clause', 'Il peut refuser') : '', p.k?.an && !Trade.bloc(S).includes(i) ? bouton(`bloc:${i}`, 'Le mettre sur le bloc d’échange', 'Toute la ligue va le savoir') : ''].join('');
    fenetre(`Parler à ${esc(p.f)} ${esc(p.l)}`, `<div class="cause9"><p class="mut">${Vestiaire.portrait(p)}</p>
      ${r ? '' : `${barreMoral(m)}<div class="souci9 ${s.ton ? 'bon' : ''}"><b>${s.titre}</b><span>${esc(s.detail)}</span></div>`}
      <div class="textos"><p class="lui">${esc(s.dit)}</p>${r ? `<p class="moi">${esc(r.dit)}</p><p class="lui">${esc(r.reponse)}</p>` : ''}</div>
      ${r ? `${barreMoral(r.avant, r.apres)}${r.note ? `<p class="mut">${esc(r.note)}</p>` : ''}${suiviPromesse(p)}<div class="mots9">${r.gage === 'role' ? bouton('voir:trios', 'Le placer dans tes lignes', 'Il doit jouer sur tes deux premiers trios ou paires') : r.gage === 'contrat' ? bouton(`negocier:${i}`, 'Lui faire une offre', 'Ouvre la négociation') : ''}${bouton('close', 'Fermer', 'Vous pourrez vous reparler dans 10 jours')}</div>`
        : `${suiviPromesse(p)}${p.demande ? `<div class="mots9">${bouton(`texto:${i}`, 'Le convaincre de rester', 'Une vraie conversation par texto')}</div>` : ''}${attente ? `<p class="mut">Vous venez de vous parler. Possible de nouveau dans ${attente} jour${attente > 1 ? 's' : ''}.</p>` : `<h3>Ta réponse</h3><div class="mots9">${Vestiaire.reponses(S, p).map(x => bouton(`causer:${i}:${x.k}`, x.b, x.note)).join('')}</div>`}${autres ? `<h3>Autres demandes</h3><div class="mots9">${autres}</div>` : ''}`}</div>`);
  }
  // « … » avant sa réponse : il est en train d'écrire
  function textos(i, ecrit) {
    const p = P(i), t = Vestiaire.texto(S, p), choix = Vestiaire.repliques(S, p);
    fenetre(full(p), `<div class="textos">${t.fil.map(([q, m]) => `<p class="${q}">${esc(m)}</p>`).join('')}</div><div class="apres">
      ${choix.length ? `<div class="tons">${choix.map(([k, m]) => `<button class="btn alt" data-a="texter:${i}:${k}">${esc(m)}</button>`).join('')}</div>`
        : `<p class="mut">${t.sursis ? 'Il reste pour le moment. Surveille-le.' : t.reste ? 'Il reste. Tiens ta parole : le jeu la vérifie.' : 'Il veut toujours partir.'}</p>${p.demande ? `<p><button class="btn" data-a="chercher:${i}">Chercher un échange</button></p>` : ''}`}</div>`);
    const fil = dlg.querySelector('.textos'), dernier = fil.lastElementChild, suite = dlg.querySelector('.apres'), voir = () => suite.scrollIntoView({ block: 'nearest' });
    if (!ecrit) return voir();
    const texte = dernier.textContent; dernier.textContent = '…'; suite.hidden = true; dernier.scrollIntoView({ block: 'nearest' });
    setTimeout(() => { dernier.textContent = texte; suite.hidden = false; voir(); }, Math.min(2200, 500 + texte.length * 12));
  }
  // Le rapport du recruteur-chef, rangée par rangée. Il se lit à partir du texte : les rapports déjà reçus en profitent.
  function rapportDepistage(m) {
    if (m.role !== 'Dépistage' || !/région/.test(m.suj)) return '';
    const noms = new Map((S.classe || S.rep?.classe || []).map(i => [`${P(i).f} ${P(i).l}`, i]));
    const couleur = { A: 'a', B: 'b', C: 'c' }, [intro, ...suite] = m.corps;
    return `<p>${esc(intro)}</p><p class="mut">Rang · joueur · potentiel (A à E)</p>${suite.map(t => {
      const x = t.match(/^(.+), (\S+) : potentiel (\S(?: à \S)?) \((.+)\), rang (\d+)(, encore peu vu)?\.$/);
      if (!x) return `<h3 class="reg9">${esc(t)}</h3>`;
      const [, nom, pos, lettre, role, rang, peu] = x, i = noms.get(nom);
      const dedans = `<span class="r">${rang}</span><span class="n"><b>${esc(nom)}</b><small>${esc(pos)} · ${esc(role)}${peu ? ' · peu vu' : ''}</small></span><span class="pot9 ${couleur[lettre[0]] || ''}">${esc(lettre.replace(' à ', '-'))}</span>`;
      return i == null ? `<div class="rang9">${dedans}</div>` : `<button class="rang9" data-a="player:${i}">${dedans}</button>`;
    }).join('')}`;
  }
  // Le bulletin de la centrale : la lecture, le top 5 en rangées, puis ce que ça change pour le club
  function bulletinCuvee(m) {
    const c = m.cuvee; if (!c?.top) return '';
    const texte = l => lier({ corps: l, joueurs: News.nommes(S, l.join(' ')).map(([i]) => [i, null]) }).map(t => `<p>${t}</p>`).join('');
    const bouge = t => t.avant === null ? '' : t.avant === t.rang ? '<span class="pot9" aria-label="Inchangé">=</span>' : `<span class="pot9 ${t.avant > t.rang ? 'a' : 'c'}" aria-label="${t.avant > t.rang ? 'En hausse' : 'En baisse'}, il était ${t.avant}e">${t.avant > t.rang ? '▲' : '▼'} ${Math.abs(t.avant - t.rang)}</span>`;
    return `${texte(c.debut)}<h3 class="reg9">Top 5 à surveiller</h3>${c.top.map(t => `<button class="rang9" data-a="player:${t.i}"><span class="r">${t.rang}</span><span class="n"><b>${esc(t.nom)}</b><small>${esc(t.pos)} · ${esc(t.proj)}</small></span>${bouge(t)}</button>`).join('')}${texte(c.chute)}<h3 class="reg9">Ce que ça change pour toi</h3>${texte(c.toi)}${S.classe && m.yr === S.yr ? '<p><button class="btn alt" data-a="voir:dep">Voir la cuvée</button></p>' : ''}`;
  }
  // L'offre d'un courriel n'existe plus : on dit ce qu'elle contenait et pourquoi elle est tombée
  function offrePassee(m) {
    const x = m.termes, ici = m.yr === S.yr, d = S.mail.filter(q => q.offre === m.offre && q.termes)[0]?.termes || x;
    const cause = m.issue === 'oui' ? 'Tu as accepté cette offre.' : m.issue === 'non' ? 'Tu as refusé cette offre.' : d && (!ici || S.d >= d.fin) ? `Elle a expiré${ici ? ` le ${day(d.fin)}` : ''} avant ta réponse.` : 'Elle a expiré, ou un des joueurs n’était plus disponible.';
    return `<div class="offre"><b>Offre terminée</b>${d ? `<p>${esc(T(m.eq ?? S.me).city)} offrait <b>${esc(d.eux)}</b> contre <b>${esc(d.toi)}</b>.</p>` : ''}<p class="mut">${cause}</p>${Trade.ouvert(S) && m.eq != null && m.issue !== 'oui' ? `<div class="row"><button class="btn alt" data-a="voir:ech">Proposer un échange</button></div>` : ''}</div>`;
  }
  const issueOffre = (id, issue) => S.mail.forEach(m => { if (m.offre === +id) m.issue = issue; });
  function lecture(m) {
    if (!m) return '<p class="mut">Choisis un message pour le lire.</p>';
    Chronique.fermer(S, m);
    const p = m.joueur != null ? P(m.joueur) : null, o = m.offre != null ? (S.offres || []).find(o => o.id === m.offre) : null;
    let geste = '';
    if (lg && m.vrai !== undefined) geste = `<button class="btn" data-a="lgrepondre:${m.id}">Répondre</button>`;
    else if (m.offre != null) geste = o ? offre(o) : offrePassee(m);
    else if (m.bal) { const b = (S.bal || []).find(b => b.i === m.joueur && p.t === b.de); geste = b ? `<div class="tons"><button class="btn" data-a="reclamer:${p.i}">${b.reclame === S.me ? 'Annuler la réclamation' : 'Réclamer'}</button><button class="btn alt" data-a="voir:bal">Voir le ballottage</button></div>` : '<p class="mut">Il n’est plus au ballottage.</p>'; }
    else if (m.entrevue != null) geste = m.etat === 'recu' ? `<p class="mut">Ta réponse, d’ici le ${day(m.fin)} :</p><div class="tons">${Courrier.choix(m).map((c, n) => `<button class="btn alt" data-a="entrevue:${m.id}:${n}">${esc(c)}${indice9(Courrier.effets(S, m)[n])}</button>`).join('')}<button class="btn alt" data-a="entrevue:${m.id}:-1">Décliner<small class="ind9"><i>Déplaît à ${esc(m.de)}</i></small></button></div>` : `<p class="rep">${m.reponse ? `Tu as répondu : « ${esc(m.reponse)} » ` : ''}${esc(m.suite || 'La demande est expirée.')}</p>`;
    else if (m.etat === 'expire' || ((m.choix || m.options) && m.etat !== 'recu' && !m.reponse)) geste = `<p class="rep">Trop tard. ${esc(m.suite || 'Le délai est passé.')}</p>`;
    else if (m.choix) geste = m.etat === 'recu' ? `<div class="tons">${Chronique.choix(m).map((c, n) => `<button class="btn alt" data-a="histoire:${m.id}:${n}">${esc(c)}${indice9(Chronique.effets(S, m)[n])}</button>`).join('')}</div>` : `<p class="rep">Tu as répondu : « ${esc(m.reponse)} » ${esc(m.suite)}</p>`;
    else if (m.parti && !m.reponse) geste = '<p class="rep">Il n’est plus avec ton club. Ce message date d’avant son départ.</p>';
    else if (m.role === 'Joueur' && p && p.t === S.me && (p.demande || Vestiaire.texto(S, p))) geste = gestesDepart(p);
    else if (m.labo) geste = '<button class="btn" data-a="labo">Choisir leur travail</button>';
    else if (m.bilan) geste = '<button class="btn" data-a="bilandg:ech">Voir mon bilan</button>';
    else if (m.options) geste = m.etat === 'recu' ? `${m.appel ? cause9(p) : ''}<div class="tons">${m.options.map((o, n) => `<button class="btn alt" data-a="entrevue:${m.id}:${n}">${esc(o[0])}${indice9(Courrier.effets(S, m)[n])}</button>`).join('')}</div>` : `<p class="rep">Tu as répondu : « ${esc(m.reponse)} » ${esc(m.suite)}</p>`;
    else if (m.parler && p && p.t === S.me) geste = `<button class="btn" data-a="jaser:${p.i}">Lui parler</button>`;
    // Une offre est partie : le courriel le dit, au lieu de proposer encore d'ouvrir la négociation
    else if ((m.nego || m.role === 'Représentant') && p && Negociation.attente(S, p.i)) geste = `<p class="rep">Offre envoyée. L’agent : « ${esc(Negociation.attente(S, p.i).mot || 'On y réfléchit.')} »</p><p class="mut">Sa réponse arrivera par courriel dans les prochains jours. Rien d’autre à faire ici.</p><button class="btn alt" data-a="negocier:${p.i}">Voir mon offre</button>`;
    else if (m.nego && p && p.t === S.me && p.k?.prol) geste = '<p class="rep">C’est réglé : il a signé sa prolongation.</p>';
    else if (m.nego && m.etat === 'repondu' && m.offert) geste = `<p class="rep">Tu as déjà fait une offre : ${esc(m.reponse)}</p>${p && p.t === S.me && negociable(p) ? `<button class="btn alt" data-a="negocier:${p.i}">Revenir à la négociation</button>` : ''}`;
    else if (m.nego && m.etat === 'repondu') geste = `<p class="rep">Tu as répondu : « ${esc(m.reponse)} » ${esc(m.suite)}</p>${p && p.t === S.me && negociable(p) ? `<button class="btn alt" data-a="negocier:${p.i}">Changer d’idée et négocier</button>` : ''}`;
    else if (m.nego && p && p.t === S.me && negociable(p)) geste = `<div class="tons"><button class="btn" data-a="negocier:${p.i}">Ouvrir la négociation</button>${m.etat === 'recu' ? `<button class="btn alt" data-a="prol:${m.id}:tard">On en reparlera plus tard</button><button class="btn alt" data-a="prol:${m.id}:non">Pas de prolongation</button>` : ''}</div>`;
    // Toute réponse d'un agent permet de rouvrir la table sur-le-champ
    else if (m.role === 'Représentant' && p && negociable(p)) geste = `<button class="btn large-plein" data-a="negocier:${p.i}">Rouvrir la négociation</button>`;
    if (m.etat === 'clos') geste = `<p class="rep">${esc(m.suite)}</p>`;
    else if (m.etat === 'expire') geste = `<p class="rep">Trop tard. ${esc(m.suite || 'Le délai est passé.')}</p>`;
    if (m.entrevue != null) geste += `<p class="mut">Relation avec ${esc(m.de)} : ${Courrier.climatPresse(Courrier.relationPresse(S, m.de))}.</p>`;
    return `<div class="ol ol-actions"><button data-a="mail:0" aria-label="Retour aux messages">${ico('retour')}</button><span></span><button data-a="march:${m.id}" aria-label="${m.etat === 'archive' ? 'Remettre dans la boîte' : 'Archiver'}">${ico('arch')}</button><button data-a="msup:${m.id}" aria-label="Supprimer">${ico('sup')}</button><button data-a="mdrap:${m.id}" aria-pressed="${!!m.drap}" aria-label="Drapeau">${ico('drap')}</button></div><button class="retour" data-a="mail:0">‹ Messages</button><h2>${esc(m.suj)}</h2><div class="exp">${pastille(m)}<div>${esc(m.de)}<small>${esc(m.role)}</small></div><time>${quand(m)}</time></div><div class="corps">${rapportDepistage(m) || bulletinCuvee(m) || (x => `${x.map(t => `<p>${t}</p>`).join('')}${p && !x.join('').includes(`data-a="player:${p.i}"`) ? `<p>Fiche : ${lk(p)}</p>` : ''}`)(lier({ corps: m.corps, joueurs: News.nommes(S, m.corps.join(' ')).map(([i]) => [i, null])
      // Des homonymes existent : le dernier l'emporte (le joueur du message, puis mon club, puis la grande ligue)
      .sort(([a], [b]) => (x => x(a) - x(b))(i => i === m.joueur ? 3 : P(i).t === S.me ? 2 : P(i).t >= 0 ? 1 : 0)) }))}</div>${carteP(m)}${geste}<div class="row outils"><button class="btn alt" data-a="mdrap:${m.id}">${m.drap ? 'Retirer le drapeau' : 'Marquer à suivre'}</button><button class="btn alt" data-a="march:${m.id}">${m.etat === 'archive' ? 'Remettre dans la boîte' : 'Archiver'}</button><button class="btn alt" data-a="msup:${m.id}">Supprimer</button></div>`;
  }
  // Sur téléphone : la boîte à la Outlook, avec ses deux onglets et son menu de dossiers
  const PAGE9 = 15;
  let mmenu = false, mfil = null, mvus = PAGE9;
  const prioritaire = m => !['media', 'ligue'].includes(m.dos);
  const ICO = { menu: 'M4 6h16M4 12h16M4 18h16', lu: 'M3 12l4 4 6-8M11 15l2 2 8-10', retour: 'M15 5l-7 7 7 7', arch: 'M4 8h16v12H4zM3 4h18v4H3zM10 12h4', sup: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', drap: 'M6 21V4h11l-2 4 2 4H6', plume: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4' };
  const ico = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[k]}"/></svg>`;
  function mail() {
    const etroit = matchMedia('(max-width:860px)').matches, tous = S.mail.filter(m => dans(m, mdos) && m.etat !== 'supprime');
    const dues = tous.filter(m => Courrier.attend(S, m)), fil28 = mfil || (dues.length ? 'r' : 'l');
    const l = etroit && mdos === 'recu' ? tous.filter(m => !!Courrier.attend(S, m) === (fil28 === 'r')) : tous, m = S.mail.find(x => x.id === msel && x.etat !== 'supprime');
    let jour = null;
    return `<div class="courrier ${m ? 'lire' : ''} ${mmenu ? 'tiroir' : ''}"><div class="ol ol-tete"><button data-a="mmenu" aria-label="Dossiers">${ico('menu')}</button><b>${DOSSIERS.find(d => d[0] === mdos)[1]}</b>${Trade.ouvert(S) ? `<button class="ecrire21" data-a="voir:ech" aria-label="Proposer un échange" title="Proposer un échange">${ico('plume')}</button>` : ''}<button data-a="mtoutlu" aria-label="Tout marquer comme lu">${ico('lu')}</button></div>
    ${mdos === 'recu' ? `<div class="ol ol-onglets">${[['r', 'À répondre'], ['l', 'À lire']].map(([v, n]) => { const c = v === 'r' ? dues.length : tous.filter(x => !x.lu && !Courrier.attend(S, x)).length; return `<button data-a="mfil:${v}" aria-pressed="${fil28 === v}">${n}${c ? ` <em>${c}</em>` : ''}</button>`; }).join('')}</div>` : ''}
    <div class="outils-haut"><button class="btn alt" data-a="tab:contacts">Téléphone</button>${Trade.ouvert(S) ? '<button class="btn" data-a="voir:ech">Proposer un échange</button>' : ''}<button class="btn alt" data-a="mtoutlu">Tout marquer comme lu</button></div>
    <div class="dossiers">${DOSSIERS.map(([d, n]) => { const c = S.mail.filter(x => dans(x, d) && !x.lu && x.etat !== 'supprime').length; return `<button data-a="mdos:${d}" aria-pressed="${mdos === d}">${n}${c ? `<b>${c}</b>` : ''}</button>`; }).join('')}</div>
    <div class="liste">${l.length ? (etroit ? l.slice(0, mvus) : l).map(x => { const q = quand(x), t = q !== jour ? `<h3>${q}</h3>` : ''; jour = q; return `${t}<button class="m ${x.lu ? '' : 'nl'} ${x.id === msel ? 'sel' : ''}" data-a="mail:${x.id}">${pastille(x)}<span class="de">${esc(x.de)}<i>${esc(x.role)}</i></span><time class="ol">${x.yr !== S.yr ? '' : x.d >= E.auj(S) ? 'Auj.' : day(x.d, { day: 'numeric', month: 'short' })}${Courrier.reste(S, x) !== null ? `<span class="delai9">${Courrier.reste(S, x) ? `${Courrier.reste(S, x)} j` : 'dernier jour'}</span>` : ''}</time><span class="suj">${x.drap ? '⚑ ' : ''}${esc(x.suj)}</span><span class="ap">${esc(x.corps[0])}</span></button>`; }).join('') + (etroit && l.length > mvus ? `<button class="btn alt suite9" data-a="mplus">Voir les ${Math.min(PAGE9, l.length - mvus)} suivants<small>${l.length - mvus} plus anciens</small></button>` : '') : '<p class="mut">Aucun message dans ce dossier.</p>'}</div>
    <article>${lecture(m)}</article></div>`;
  }
  const subs = (key, a) => `<div class="sub">${a.map(([i, n]) => `<button data-a="sub:${key}:${i}" aria-pressed="${sub[key] === i}">${n}</button>`).join('')}</div>`;

  // La ligue est tirée avant le choix du club : les cotes et les objectifs affichés sont les vrais
  let tirage = null, defi = '', avantMorte = null; // avantMorte : la ligue telle qu'elle était avant de jouer une première saison
  const DEFIS = [['', 'Tous'], ['a', 'Viser la coupe'], ['s', 'Faire les séries'], ['r', 'Reconstruire']], nomDefi = k => DEFIS.find(x => x[0] === k)[1];
  function start() {
    tirage ||= E.newLeague(null);
    $('top').hidden = $('nav').hidden = true; const choisi = pickMe !== null, t = E.TEAMS[pickMe ?? 0]; colors(t);
    const morte = !!avantMorte, ordre = morte ? E.power(tirage) : tirage.pred, rang = i => ordre.indexOf(i) + 1, vise = i => Vestiaire.viser(rang(i)), nb = k => E.TEAMS.filter((_, i) => !k || vise(i).k === k).length;
    const force = o => Object.entries({ 'Attaque': o.f, 'Défense': o.d, 'Gardiens': o.g }).map(([n, v]) => `<div class="fo11"><span>${n}</span><u aria-hidden="true"><i style="width:${Math.max(4, Math.min(100, (v - 60) * 3.4))}%"></i></u><b>${Math.round(v)}</b></div>`).join('');
    // Après une saison jouée : ce que le club laisse à son prochain DG
    const an = `${2025 + tirage.yr}-${2026 + tirage.yr}`, legs = i => { const x = Carriere.bilanClub(tirage, i), as = tirage.P[x.as]; return `<ul class="legs48">${[['Fiche', `${x.w}-${x.l}-${x.o}`], ['Classement', `${ords(x.rang)}, ${x.pts} points`], ['Printemps', Carriere.parcours(x)], ['Repêchage', `${x.prem > 1 ? `${x.prem} choix de 1re ronde` : x.prem ? '1 choix de 1re ronde' : 'Aucun choix de 1re ronde'}${x.lot && x.lot < 17 ? `, ${ords(x.lot)} à la loterie` : ''}`], ['Plafond', `${M$(x.espace)} ${x.espace < 0 ? 'de dépassement' : 'libres'}`], ['Contrats', x.fins > 1 ? `${x.fins} finissent cet été` : x.fins ? '1 finit cet été' : 'Aucun ne finit'], ...(as ? [['Meilleur joueur', `${nm(as)}, ${E.ovr(as)}`]] : [])].map(([n, v]) => `<li><span>${n}</span><b>${v}</b></li>`).join('')}</ul>`; };
    const fiche = i => { const o = E.teamOvr(tirage, i), v = vise(i), d = Vestiaire.delai(rang(i)); return `<div class="fi11"><div class="nb11">${Math.round(o.all)}<small>${ords(rang(i))} sur 32</small></div><div>${force(o)}</div></div>
      <div class="ob11"><b>${nomDefi(v.k)}</b><span>Objectif : ${v.texte.toLowerCase()}.</span><span>${d ? `Le propriétaire te laisse ${d === 3 ? 'trois' : 'deux'} saisons pour bâtir.` : 'Les résultats comptent dès la première saison.'}</span></div>`; };
    const tuile = (c, i) => { const v = vise(i); return `<button style="--eq:${c.c1};--eq2:${c.c2}" data-a="pick:${i}" aria-pressed="${i === pickMe}" data-ab="${esc(c.ab)}"><span class="h11"><strong>${Math.round(E.teamOvr(tirage, i).all)}</strong><span>${esc(c.city)}</span><b>${esc(c.nick)}</b></span><span class="o11"><i class="${v.k}"></i>${morte ? fini(i) : nomDefi(v.k)}</span></button>`; };
    const T0 = morte ? E.table(tirage) : [], fini = i => { const k = T0.findIndex(x => x.t === i); return `${ords(k + 1)}, ${T0[k].pts} points`; }, champ = morte && tirage.teams[tirage.champ];
    const groupes = defi ? `<div class="pickt">${ordre.filter(i => vise(i).k === defi).map(i => tuile(E.TEAMS[i], i)).join('')}</div>`
      : E.DIVISIONS.map((d, k) => `<h3 class="div-titre">Association de l’${E.ASSOCIATIONS[k >> 1]} · ${d}</h3><div class="pickt">${E.TEAMS.map((c, i) => c.div !== k ? '' : tuile(c, i)).join('')}</div>`).join('');
    app.innerHTML = `<section class="affiche entree" style="--a:${t.c1};--b:${t.c1}" data-b1="${choisi ? esc(t.ab) : ''}">
      <small>${choisi ? 'Ton club' : 'Simulation de directeur général de hockey'}</small>
      ${choisi ? `<div class="elu"><span>${esc(t.city)}</span><b>${esc(t.nick)}</b></div>${fiche(pickMe)}
      <div class="co"><label for="fc">Ville<input type="text" id="fc" maxlength="18" value="${esc(t.city)}"></label><label for="fn">Nom de l’équipe<input type="text" id="fn" maxlength="18" value="${esc(t.nick)}"></label></div>
      ${morte ? `${legs(pickMe)}<div class="row"><button class="btn" data-a="new">Prendre ce club</button><button class="btn alt" data-a="octobre">Revenir en octobre ${2025 + tirage.yr}</button></div>
      <p class="mut">Tu commences par la loterie, le repêchage et les agents libres.</p>` : `<p><b>Par où veux-tu commencer ?</b> Tu peux encore changer de club plus bas.</p>
      <div class="row"><button class="btn" data-a="new">Commencer en octobre</button><button class="btn alt" data-a="morte">Arriver après la saison ${an}</button></div>
      <p class="mut">Arriver après : la saison ${an} se joue sans toi, puis tu choisis ton club en voyant le classement, les choix au repêchage et le plafond de chacun.</p>`}` : morte ? `<h1>Choisis ton club</h1>
      <p>La saison ${an} est terminée, et ${`<b>${esc(champ.city)}</b>`} a gagné la Coupe. Chaque club affiche sa cote d’aujourd’hui et son rang final.</p>
      <p>Tu arrives pour la loterie, le repêchage et les agents libres.</p>
      <div class="row"><button class="btn alt" data-a="octobre">Revenir en octobre ${2025 + tirage.yr}</button></div>` : `<h1>Prends les commandes</h1>
      <p>Trente-deux clubs, 84 matchs, seize places en séries. Le chiffre est la cote globale du club. Dessous, ce que le propriétaire attend de toi.</p>
      <p><b>Choisis ton club ci-dessous.</b> Les joueurs sont inventés, et les forces changent à chaque nouvelle ligue.</p>
      <div class="row"><button class="btn alt" data-a="morte">Arriver après la saison ${an}</button></div>`}
    </section>
    ${choisi ? blocLigue() + blocCompte() : ''}
    <h2 id="clubs11">${choisi ? 'Changer de club' : 'Choisis ton club'}</h2>
    <div class="de11">${DEFIS.map(([k, n]) => `<button data-a="defi:${k}" aria-pressed="${k === defi}"><b>${n}</b><small>${nb(k)} clubs</small></button>`).join('')}</div>
    ${morte ? '' : '<p class="ti11"><button class="btn alt" data-a="tirer">Tirer une autre ligue</button></p>'}
    ${groupes}
    ${choisi ? '' : blocLigue() + blocCompte()}<p><button class="btn alt" data-a="importer">Restaurer une copie de ma partie</button></p>
    ${pied()}`;
    if (large.matches) { document.body.classList.add('pc47'); Pages.ranger(app, `depart:${defi}:${morte}`); }
  }

  const last5 = (b, k) => { const w = b.s[k] > b.s[1 - k]; return `<span class="${w ? 'V' : b.x ? 'P' : 'D'}">${w ? 'V' : b.x && !b.po ? 'DP' : 'D'} ${b.s[k]}-${b.s[1 - k]}</span>`; };
  const mine = () => S.res.map((r, i) => [i, r.find(b => b.h === S.me || b.a === S.me)]);
  function mySer() { return S.po ? S.po.flat().filter(s => s.a === S.me || s.b === S.me).pop() : null; }
  /* Statistiques complètes de mes joueurs : un toucher sur un titre de colonne trie. */
  const ratio = (a, b) => b ? Math.round(a / b * 1000) / 10 : null, un = n => n === null ? '-' : n.toFixed(1).replace('.', ',');
  // Note de performance : rouge, orange ou vert. Une moyenne de saison bouge moins qu'un match, ses seuils sont plus serrés
  const note9 = (n, moy) => n === null || n === undefined ? '<span class="nt9">-</span>' : `<span class="nt9 ${n >= (moy ? 6.8 : 7) ? 'v' : n < (moy ? 6 : 5.5) ? 'r' : 'o'}">${n.toFixed(1).replace('.', ',')}</span>`;
  const colNote = ['NOTE', (s, p, k) => E.noteMoy(p, k), n => note9(n, true)];
  // Les petits compteurs n'existent que si la saison les a tenus depuis son premier match : sinon un tiret, jamais un faux zéro
  const menu45 = (p, k, x) => S.menuAn === S.yr ? p.menu?.[k]?.[x] || 0 : null, tiret = n => n === null ? '-' : n;
  const COLS_P = [['PJ', s => s[0]], colNote, ['B', s => s[1]], ['A', s => s[2]], ['PTS', s => E.pts(s)], ['+/-', s => s[3], sg], ['PUN', s => s[4]], ['TIR', s => s[5]], ['%TIR', s => ratio(s[1], s[5]), un], ['BAN', s => s[6]], ['PAN', s => s[7]], ['BIN', s => s[8]], ['BG', s => s[9]], ['MÉ', s => s[10]], ['TB', s => s[11]], ['%MJ', s => ratio(s[12], s[13]), un], ['TG/PJ', s => s[0] ? s[14] / s[0] : 0, mmss], ['PTS/PJ', s => s[0] ? E.pts(s) / s[0] : 0, n => dec(n)], ['TIR/PJ', s => s[0] ? s[5] / s[0] : 0, un], ['3B', (s, p, k) => menu45(p, k, 0), tiret], ['BPR', (s, p, k) => menu45(p, k, 1), tiret], ['PIN', (s, p, k) => menu45(p, k, 2), tiret]];
  const COLS_G = [['PJ', s => s[0]], colNote, ['V', s => s[1]], ['D', s => s[2]], ['DP', s => s[3]], ['TC', s => s[4]], ['BC', s => s[5]], ['ARR', s => s[4] - s[5]], ['MOY', s => s[7] ? E.gaa(s) : null, n => n === null ? '-' : dec(n)], ['%ARR', s => s[4] ? E.sv(s) : null, n => n === null ? '-' : pct(n)], ['BL', s => s[6]], ['MIN', s => Math.round(s[7] / 60)], ['DÉP', (s, p, k) => menu45(p, k, 3), tiret], ['%V', s => ratio(s[1], s[1] + s[2] + s[3]), un], ['TC/PJ', s => s[0] ? s[4] / s[0] : 0, un]];
  let tri = { p: 'PTS', g: 'PJ' };
  // Sur téléphone, les colonnes sont réparties en groupes : [nom, colonne de tri proposée, colonnes]. Le tri choisi dit quel groupe est ouvert
  const GROUPES = {
    p: [['Points', 'PTS', ['PJ', 'NOTE', 'B', 'A', 'PTS']], ['Tirs et buts', 'TIR', ['BAN', 'PAN', 'BIN', 'BG', '%TIR', 'TIR']], ['Jeu complet', 'TG/PJ', ['+/-', 'PUN', 'MÉ', 'TB', '%MJ', 'TG/PJ']], ['Par match', 'PTS/PJ', ['PTS/PJ', 'TIR/PJ', '3B', 'BPR', 'PIN']]],
    g: [['Fiche', 'PJ', ['PJ', 'V', 'D', 'DP', 'BL', 'NOTE']], ['Arrêts', '%ARR', ['MIN', 'TC', 'BC', 'ARR', 'MOY', '%ARR']], ['Départs', '%V', ['DÉP', '%V', 'TC/PJ']]]
  };
  function tableauTel(genre, cols, lignes, k) {
    const t = tri[genre], ici = GROUPES[genre].find(g => g[2].includes(t)) || GROUPES[genre][0], c5 = ici[2].map(n => cols.find(c => c[0] === n));
    return `<div class="sub groupes-stats">${GROUPES[genre].map(g => `<button data-a="tri:${genre}:${g[1]}" aria-pressed="${g === ici}">${g[0]}</button>`).join('')}</div>
    <table class="meneurs club9"><tr><th>Joueur</th>${c5.map(c => `<th><button class="lk" data-a="tri:${genre}:${c[0]}" aria-pressed="${t === c[0]}">${c[0]}</button></th>`).join('')}</tr>${lignes.map((p, i) => `<tr><td>${lk(p)}<small>${p.p} · cote ${E.ovr(p)}${fleche(p)}</small></td>${c5.map(c => { const v = c[1](p[k], p, k), x = p[k][0] ? (c[2] ? c[2](v) : v) : '-'; return `<td>${t === c[0] ? `<b>${x}</b>` : x}</td>`; }).join('')}</tr>`).join('')}</table>`;
  }
  function tableau(genre, cols, joueurs, k) {
    const col = cols.find(c => c[0] === tri[genre]), lignes = joueurs.sort((a, b) => (col[1](b[k], b, k) ?? -Infinity) - (col[1](a[k], a, k) ?? -Infinity) || E.raw(b) - E.raw(a));
    if (!large.matches) return tableauTel(genre, cols, lignes, k);
    return `<div class="scroll stats"><table><tr><th>Joueur</th><th>Pos</th>${cols.map(c => `<th><button class="lk" data-a="tri:${genre}:${c[0]}" aria-pressed="${tri[genre] === c[0]}">${c[0]}</button></th>`).join('')}</tr>${lignes.map(p => `<tr><td>${lk(p)}</td><td>${p.p}</td>${cols.map(c => { const v = c[1](p[k], p, k); return `<td>${p[k][0] ? (c[2] ? c[2](v) : v) : '-'}</td>`; }).join('')}</tr>`).join('')}</table></div>`;
  }
  let phase = 's';
  function stats() {
    const r = E.roster(S, S.me), k = S.po ? phase : 's';
    return `${S.po ? `<div class="sub"><button data-a="phase:s" aria-pressed="${k === 's'}">Saison</button><button data-a="phase:q" aria-pressed="${k === 'q'}">Séries</button></div>` : ''}
    ${r.some(p => p.s[0]) && k === 's' ? cartesStats(r) : ''}${k === 's' ? chiffres45(S.me) : ''}
    <p class="mut">Touche un titre de colonne pour trier${large.matches ? ', et glisse le tableau pour voir la suite' : ''}.</p>
    <h2>Patineurs</h2>${tableau('p', COLS_P, r.filter(p => p.p !== 'G'), k)}<h2>Gardiens</h2>${tableau('g', COLS_G, r.filter(p => p.p === 'G'), k)}
    <p class="mut">NOTE : performance moyenne par match, de 4 à 10. PUN : minutes de punition. BAN : buts en avantage numérique. PAN : passes en avantage numérique. BIN : buts en infériorité numérique. BG : buts gagnants. MÉ : mises en échec. TB : tirs bloqués. %MJ : mises au jeu gagnées. TG/PJ : temps de jeu par match. TC : tirs reçus. BC : buts accordés. 3B : tours du chapeau. BPR : buts en prolongation. PIN : passes en infériorité numérique. DÉP : départs. %V : part de ses décisions qui sont des victoires.${S.menuAn === S.yr ? '' : ' Un tiret : cette statistique se compte à partir de la prochaine saison.'}</p>`;
  }
  /* « Tes premiers pas » : une étape à la fois en haut du Bureau, pour une première partie. S.pas retient les étapes faites (un bit par étape) ; absent, il n'y a pas de guide */
  const PAS = [
    ['Objectif vu', 'Regarde ce que ton propriétaire attend', 'Ton objectif de la saison décide de ta sécurité d’emploi. Mieux vaut le connaître avant d’échanger qui que ce soit.', 'Voir mon objectif', () => { tab = 'bureau'; sub.bureau = 'poste'; }, () => tab === 'bureau' && sub.bureau === 'poste'],
    ['Lignes vues', 'Place tes lignes', 'Choisis tes trios, ou touche Auto : ton entraîneur place les meilleurs pour toi.', 'Aller aux lignes', () => { tab = 'equipe'; sub.equipe = 'trios'; }, () => tab === 'equipe' && sub.equipe === 'trios'],
    ['Premier match joué', 'Joue ton premier match', 'Regarde-le en direct et change tes tactiques, ou simule-le si tu es pressé.', 'Aller au match', null, () => mine().length > 0],
    ['Courriel ouvert', 'Lis ton courriel', 'Ton adjoint, tes joueurs et les autres clubs t’écrivent. Certains messages attendent une réponse.', 'Ouvrir le courriel', () => { tab = 'mail'; }, () => tab === 'mail'],
    ['Contacts vus', 'Appelle un autre DG', 'C’est au téléphone que se préparent les échanges. Une bonne relation aide à négocier.', 'Ouvrir le téléphone', () => { tab = 'contacts'; }, () => tab === 'contacts'],
    ['Plafond vérifié', 'Vérifie ton plafond salarial', 'Tes contrats doivent entrer sous le plafond. Regarde ce qu’il te reste avant de signer un joueur.', 'Voir mes finances', () => { tab = 'fin'; }, () => tab === 'fin']
  ];
  const pasFait = i => S.pas.v >> i & 1, pasIci = () => PAS.findIndex((x, i) => !pasFait(i));
  function suivrePas() {
    if (!S.pas || lg) return;
    PAS.forEach((x, i) => { if (!pasFait(i) && x[5]()) { S.pas.v |= 1 << i; S.pas.der = i; save(); } });
  }
  function premiersPas() {
    if (!S.pas || lg) return '';
    const n = pasIci(), fini = n < 0, x = PAS[n], ok = !fini && S.pas.der !== undefined ? PAS[S.pas.der][0] : '';
    return `<section class="pas9" aria-label="Tes premiers pas"><header><b>Tes premiers pas</b><span>${fini ? 'Terminé' : `${n + 1} sur ${PAS.length}`}</span><button data-a="pas:ferme" aria-label="Fermer le guide">×</button></header>
    <div class="bar" aria-hidden="true">${PAS.map((_, i) => `<i class="${pasFait(i) ? 'f' : i === n ? 'a' : ''}"></i>`).join('')}</div>${ok ? `<div class="ok">✓ ${ok}</div>` : ''}
    <h3>${fini ? 'Le bureau est à toi' : x[1]}</h3><p>${fini ? 'Tu connais l’essentiel. Pour revoir ces étapes, va dans Réglages.' : x[2]}</p>
    <div class="bas"><button class="pas-go" data-a="${fini ? 'pas:ferme' : 'pas:va'}">${fini ? 'C’est parti' : x[3]}</button>${fini ? '' : '<button class="ps" data-a="pas:passe">Passer</button>'}</div></section>`;
  }
  function bureau(TB) {
    if (S.ph === 'repechage') return repechage();
    const sem = S.ph === 'done' && semaineVue(); if (sem) return sem;
    if (S.congedie) return congedie();
    if (S.ph === 'intersaison') return Contrats.enJuillet(S) ? journeeJuillet() : intersaison();
    const ici = sub.bureau === 'stats' ? 'poste' : sub.bureau;
    return `<div class="sub onglets-bureau">${[['auj', 'Aujourd’hui'], ['hier', 'Hier soir'], ['poste', 'Mon club']].map(([i, n]) => `<button data-a="sub:bureau:${i}" aria-pressed="${ici === i}">${n}</button>`).join('')}</div>` + (sub.bureau === 'auj' ? premiersPas() : '') + (sub.bureau === 'stats' ? stats() : apercu(TB));
  }
  // Les cinq derniers résultats d'une équipe, le plus récent à droite
  function forme(t) {
    const l = [];
    for (let r = S.res.length - 1; r >= 0 && l.length < 5; r--) {
      const b = S.res[r].find(b => b.h === t || b.a === t); if (!b) continue;
      const k = b.h === t ? 0 : 1, v = b.s[k] > b.s[1 - k];
      l.unshift(v ? ['V', 'v', 'victoire'] : b.x ? ['P', 'p', 'défaite en prolongation'] : ['D', '', 'défaite']);
    }
    return `<div class="forme">${l.map(x => `<i class="${x[1]}" title="${x[2]}">${x[0]}</i>`).join('')}</div>`;
  }
  // La grande affiche du prochain match : ton équipe à gauche
  // Entre deux matchs : la journée d'aujourd'hui
  const jourLibre = () => !lg && S.ph !== 'done' && E.myGame(S) && Vestiaire.plan(S).auj < S.d;
  const tuile = (a, n, detail, cls = '') => `<button class="${cls}" data-a="${a}"><b>${n}</b><small>${detail}</small></button>`;
  function journee() {
    const p = Vestiaire.plan(S), d = p.auj, g = E.myGame(S), adv = g.h === S.me ? g.a : g.h, t = Vestiaire.typeJour(S, d, d - p.dern - 1), x = Vestiaire.SEANCES[t], reste = S.d - d;
    const sr = g.ser, riv = sr ? null : enjeuRival(adv), jeu = sr ? enjeu(sr) : riv;
    return `<section class="affiche libre ${sr ? 'po9' : ''}" style="--a:${T(S.me).c1};--b:${T(adv).c1}">
    ${jeu ? `<div class="enjeu9"><b>${jeu[0]}</b><span>${jeu[1]}</span>${riv ? '' : `<span class="serie9">${esc(T(sr.a).ab)} ${pastilles9(sr.w[0])} ${pastilles9(sr.w[1])} ${esc(T(sr.b).ab)}</span>${resultatsSerie(sr)}${boutonArbre()}`}</div>` : ''}<div class="k"><span>${day(d, { weekday: 'long', day: 'numeric', month: 'long' })}</span><span>Match ${g.h === S.me ? 'contre' : 'à'} ${esc(T(adv).city)} ${reste === 1 ? 'demain' : `dans ${reste} jours`}</span></div>
    ${Niveaux.delegue(S, 'tac') ? '' : `<label class="seance9">Entraînement<select data-jour="${d}">${Object.entries(Vestiaire.SEANCES).map(([k, v]) => `<option value="${k}" ${k === t ? 'selected' : ''}>${v.n}</option>`).join('')}</select></label><p class="eff60">${Vestiaire.SEANCES[t].effet}</p>`}
    <div class="go3">${tuile('sim:jour', 'Simuler aujourd’hui', 'Avance à demain', 'prim')}<h4>Sauter jusqu’à</h4>${tuile('sim:match', 'Prochain match', `${reste === 1 ? 'demain' : `dans ${reste} jours`}, ${g.h === S.me ? 'contre' : 'à'} ${esc(T(adv).city)}`)}${tuile('sim:7', 'Une semaine', '7 jours')}${tuile('sim:ev', 'Événement', 'offre, blessure')}${tuile('sim:end', sr ? 'Fin des séries' : 'Fin de saison', 'tout d’un coup')}</div></section>${sr ? carteAjust(sr) : ''}`;
  }
  /* ---------- Ambiance des séries ---------- */
  const pastilles9 = n => `<span class="pips9" role="img" aria-label="${n} victoire${n > 1 ? 's' : ''} sur 4">${[0, 1, 2, 3].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
  const gagnees = (sr, t) => sr.w[sr.a === t ? 0 : 1];
  // Un match de rivalité s'affiche comme un match des séries : un titre, et la raison
  function enjeuRival(x) {
    const r = E.rivalite(S, x); if (!r) return null;
    const pl = r.series > 1 ? 's' : '';
    return ['Match de rivalité', r.k === 'rancune' ? `Personne n’a oublié ${r.mot}.` : r.k === 'series' ? `${r.series} série${pl} entre vous, ${r.gagnees} gagnée${r.gagnees > 1 ? 's' : ''}.` : 'Vos deux villes sont voisines.'];
  }
  // Ce qui est en jeu ce soir
  function enjeu(sr) {
    const [a, b] = sr.w, finale = S.po.length === RONDES_PO.length;
    if (a === 3 && b === 3) return ['Match 7', 'Un seul gagne. L’autre rentre à la maison.'];
    if (a === 3 || b === 3) { const t = a === 3 ? sr.a : sr.b; return [finale ? 'La Coupe est dans le bâtiment' : 'Match sans lendemain', `${esc(T(t).city)} peut ${finale ? 'soulever la Coupe' : 'clore la série'} ce soir.`]; }
    return [`Match ${a + b + 1}`, a === b ? (a ? 'Série égale.' : 'Tout commence.') : `${esc(T(a > b ? sr.a : sr.b).city)} mène la série ${Math.max(a, b)}-${Math.min(a, b)}.`];
  }
  // Les matchs déjà joués de la série, chacun ouvrant son sommaire
  function resultatsSerie(sr, liens = true) {
    if (!sr.g.length) return '';
    const n = S.po.flat().indexOf(sr), moi = sr.a === S.me || sr.b === S.me;
    return `<div class="res9">${sr.g.map((b, i) => { const k = (moi ? b.h === S.me : b.s[0] > b.s[1]) ? 0 : 1, gagne = b.s[k] > b.s[1 - k], txt = `<small>M${i + 1}${b.x ? ' · prol.' : ''}</small><b>${moi ? (gagne ? 'V' : 'D') : esc(T(k ? b.a : b.h).ab)} ${b.s[k]}-${b.s[1 - k]}</b>`, cls = moi ? (gagne ? 'v' : 'd') : ''; return liens ? `<button class="${cls}" data-a="box:p:${n}:${i}">${txt}</button>` : `<span class="${cls}">${txt}</span>`; }).join('')}</div>`;
  }
  /* La dernière soirée des séries : un match par carte, où en est la série, et le sommaire qui s'ouvre sur place */
  let vueSom = -1;
  function soireeSeries() {
    if (S.ph !== 'playoffs' || !S.po) return '';
    const tous = S.po.flatMap((ronde, r) => ronde.map(sr => ({ sr, r, b: sr.g.at(-1) }))).filter(x => x.b?.d !== undefined);
    if (!tous.length) return '';
    const soir = Math.max(...tous.map(x => x.b.d)), l = tous.filter(x => x.b.d === soir);
    const carte = ({ sr, b }, n) => {
      const eq = k => { const t = k ? b.a : b.h, gagne = b.s[k] > b.s[1 - k]; return `<div class="ligne8 ${gagne ? 'gagne' : ''}"><span><i style="background:${T(t).c1}"></i>${esc(T(t).city)}</span><b>${b.s[k]}</b></div>`; };
      const w = sr.w, haut = w[0] >= w[1] ? sr.a : sr.b, etat = w[0] === w[1] ? `Série égale ${w[0]}-${w[1]}` : `${esc(T(haut).city)} ${Math.max(...w) === 4 ? 'remporte' : 'mène'} la série ${Math.max(...w)}\u2011${Math.min(...w)}`;
      const gagnant = T(b.s[0] > b.s[1] ? b.h : b.a);
      return `<section class="po8" style="--a:${gagnant.c1}" data-b1="${esc(gagnant.ab)}"><small>Final${b.x === 'P' ? ' · prolongation' : ''}</small>${eq(1)}${eq(0)}<div class="pied8"><b>${etat}</b><button class="btn alt" data-a="som:${n}" aria-expanded="${vueSom === n}">${vueSom === n ? 'Fermer' : 'Sommaire'}</button></div>${vueSom === n ? sommaireSerie(b) : ''}</section>`;
    };
    const rondes = [...new Set(l.map(x => x.r))];
    return `<h2>Hier soir en séries${rondes.length === 1 ? ` <span class="mut">${RONDES_PO[rondes[0]]}</span>` : ''}</h2>${l.map(carte).join('')}`;
  }
  function sommaireSerie(b) {
    const cotes = [1, 0], ab = k => esc(T(k ? b.a : b.h).ab), n = b.sog[0].length, somme = a => a.reduce((x, y) => x + (y || 0), 0);
    const buts = [...b.go].sort((x, y) => x[1] - y[1] || x[2] - y[2]), periode = p => p > 3 ? 'Pr.' : p === 1 ? '1re' : p + 'e';
    const titre = x => `<h4>${x}</h4>`;
    return `<div class="som8"><table><tr><th>Tirs</th>${[...Array(n).keys()].map(i => `<th>${i < 3 ? i + 1 : 'Pr.'}</th>`).join('')}<th>Tot.</th></tr>${cotes.map(k => `<tr><td>${ab(k)}</td>${b.sog[k].map(x => `<td>${x || 0}</td>`).join('')}<td><b>${somme(b.sog[k])}</b></td></tr>`).join('')}</table>
      ${titre('Buts')}${buts.map(g => { const aides = [g[4], g[5]].filter(i => i >= 0); return `<div class="but8"><span>${periode(g[1])} ${mmss(g[2])}</span><span><b>${ab(g[0] ? 1 : 0)}</b> ${lk(P(g[3]))} (${g[7]})${g[6] ? `, ${g[6]}` : ''}<small>${aides.map(i => nm(P(i))).join(', ') || 'sans aide'}</small></span></div>`; }).join('') || '<p class="mut">Aucun but.</p>'}
      ${titre('Gardiens')}${cotes.map(k => { const tirs = somme(b.sog[1 - k]); return `<div>${ab(k)} : ${tirs - buts.filter(g => (g[0] ? 1 : 0) !== k).length} arrêts sur ${tirs} (${lk(P(b.g[k]))})</div>`; }).join('')}
      ${titre('3 étoiles')}<div>${b.st.map((i, x) => `${x + 1}. ${lk(P(i))}`).join(' · ')}</div></div>`;
  }
  // L'été, le calendrier de la prochaine saison est déjà prêt mais n'a pas commencé : on affiche le vrai moment de l'année
  const enTeteDate = () => Semaine.jour(S) ? `${Semaine.jour(S)} juin ${2026 + S.yr}` : S.ph === 'intersaison' ? `${Contrats.enJuillet(S) ? '1er juillet' : 'Été'} ${2025 + S.yr}` : Camp.actif(S) ? `Septembre ${2025 + S.yr}` : day(E.auj(S), { day: 'numeric', month: 'long', year: 'numeric' });
  const boutonArbre = () => '<button class="btn alt arbre-btn" data-a="arbre:">Arbre des séries</button>';
  function carteAjust(sr) {
    const l = E.ajustements(S);
    if (!l.length || (sr.a !== S.me && sr.b !== S.me)) return '';
    const pris = E.ajustement(S, S.me);
    return `<section class="aj9"><h3>Ajustement pour ce match</h3>${l.map(x => `<button data-a="aj:${x.k}" aria-pressed="${pris === x.k}"><b>${x.n}</b><small>${pris === x.k ? x.effet : x.raison}</small></button>`).join('')}</section>`;
  }
  // Éliminé ou exclu des séries : le Bureau le dit avant tout le reste
  function saisonFinie() {
    if (S.ph !== 'playoffs' || E.myGame(S)) return null;
    const miennes = S.po.flat().filter(s => s.a === S.me || s.b === S.me), sr = miennes[miennes.length - 1];
    if (!sr) return { titre: 'Pas de séries cette année', texte: `Les ${esc(me().nick)} ont raté les qualifications.`, sr: null };
    const moi = gagnees(sr, S.me), autre = sr.a === S.me ? sr.b : sr.a, eux = gagnees(sr, autre);
    if (eux < 4) return null;
    const ronde = RONDES_PO[S.po.findIndex(r => r.includes(sr))].toLowerCase();
    return { titre: 'Ta saison est terminée', texte: `Éliminé par ${esc(T(autre).city)}, ${eux}-${moi} (${ronde}).`, sr };
  }
  // Série gagnée, la prochaine ronde n'est pas commencée : on le dit, au lieu de montrer l'enjeu d'une autre série
  function serieGagnee() {
    if (S.ph !== 'playoffs' || !S.po || E.myGame(S)) return null;
    const sr = S.po.at(-1).find(s => (s.a === S.me || s.b === S.me) && gagnees(s, S.me) === 4); if (!sr) return null;
    // Le vainqueur de la série voisine dans le tableau sera l'adversaire
    const autre = sr.a === S.me ? sr.b : sr.a, l = S.po.at(-1), v = l[l.indexOf(sr) ^ 1], g = v && Math.max(...v.w) === 4 ? (v.w[0] === 4 ? v.a : v.b) : null;
    return { sr, v, g, jeu: ['Série gagnée', `4-${gagnees(sr, autre)} contre ${esc(T(autre).city)}. Tu attends ton prochain adversaire.`] };
  }
  function carteFin(x) {
    return `<section class="affiche po9 fini9" style="--a:${me().c1};--b:${me().c1}" data-b1="${esc(me().ab)}"><div class="enjeu9"><b>${x.titre}</b><span>${x.texte}</span>${x.sr ? resultatsSerie(x.sr) : ''}${boutonArbre()}</div><div class="go3">${tuile('sim:end', 'Terminer les séries', 'et passer à l’entre-saison', 'prim')}<h4>Ou suivre les autres</h4>${tuile('sim:1', 'Une journée', 'les matchs de ce soir')}${tuile('sim:7', 'Une semaine', '7 jours')}</div></section>`;
  }
  // Ce que l'entraîneur adverse prépare, tel que ton adjoint le voit venir
  function planAdverse(g, t) {
    if (E.humain(S, t)) return '';
    const l = [...E.planDuMatch(S, t, S.me, g.h === t).raisons], k = E.ajustement(S, t), v = T(t).vire;
    if (k) l.unshift(`Depuis sa défaite : ${{ matchup: 'sa meilleure paire suivra ton premier trio', fermer: 'il referme le jeu', attaque: 'il ouvre le jeu', discipline: 'il veut éviter les punitions', gardien: 'il change de gardien', discours: 'il joue sa saison' }[k]}.`);
    if (v && v.yr === S.yr && S.r - v.r <= 10 && S.ph === 'season') l.push(`Changement récent : ${v.texte}.`);
    return l.length ? carte53('or', 'Ce qu’ils préparent', '', '', l.slice(0, 2).map(esc).join('<br>')) : '';
  }
  /* ---------- Avant le match : ce qu'il faut savoir, et qui affronte leur premier trio ---------- */
  const carte53 = (k, petit, titre, v, texte) => `<div class="av53 ${k}"><small>${petit}</small>${titre ? `<b>${titre}</b>` : ''}${v ? `<em>${v}</em>` : ''}<p>${texte}</p></div>`;
  function duel53(x) {
    const d = Plans.duel(S), L = me().L, moy = u => Math.round(u.reduce((a, i) => a + E.ovr(P(i)), 0) / u.length), mieuxF = E.defensif(S, L.F), mieuxD = E.defensif(S, L.D);
    const rang = (q, l, noms, ici) => `<div class="cr53 n${l.length}">${l.map((u, k) => `<button data-a="duel53:${q}:${k}" aria-pressed="${ici === k}">${noms[k]}<small>cote ${moy(u)}</small></button>`).join('')}</div>`;
    const effet = d.moi && d.f === 0 ? '<b class="moy">Plus d’action des deux côtés.</b>' : d.f !== mieuxF ? '<b class="neg">Un autre trio défend mieux.</b>' : d.d !== mieuxD ? '<b class="neg">Une autre paire défend mieux.</b>' : '<b class="pos">Moins de chances pour eux.</b>';
    return `<h2>Qui affronte leur 1er trio ?</h2><div class="duel53" style="--b:${T(x.adv).c1}"><div class="eux53"><div>${x.meneur && x.trio.includes(x.meneur) ? `<small>${esc(x.meneur.l)} mène son club avec ${E.pts(x.meneur[S.ph === 'playoffs' ? 'q' : 's'])} pts</small>` : ''}<b>${x.trio.map(p => esc(p.l)).join(', ')}</b></div><em>${x.cote}</em></div>
      ${x.chez ? `<div class="nous53"><small>Ton trio</small>${rang('f', L.F, ['1er', '2e', '3e', '4e'], d.f)}<small>Ta paire</small>${rang('d', L.D, ['1re', '2e', '3e'], d.d)}<p>${effet}</p></div>` : `<div class="nous53"><p>Sur la route, ${esc(T(x.adv).city)} change en dernier et choisit ses confrontations. Ton choix revient au prochain match à domicile.</p></div>`}</div>
      ${x.chez ? d.moi ? '<p class="garde54"><b class="pos">Choix enregistré</b><button class="lien53" data-a="duel53:adjoint">Laisser mon adjoint choisir</button></p>' : '<p class="mut">Choisi par ton adjoint. Touche un trio ou une paire pour changer.</p>' : ''}`;
  }
  // Comment on joue ce soir : un seul choix, pour ce match seulement
  function style60(x) {
    if (Niveaux.delegue(S, 'tac')) return '';
    const pris = E.jeuDuMatch(S, S.me, x.adv), bati = k => { const f = E.jeuFit(S, S.me, k); return f > .2 ? ' Ton club est bâti pour ça.' : f < -.2 ? ' Ton club n’est pas bâti pour ça.' : ''; };
    return `<h2>Comment on joue ?</h2>${choix49([{ a: 'jeu60:', on: !pris, nom: 'Équilibré', mot: 'Le plan habituel de ta page Tactique.' }, ...Object.entries(E.JEUX).map(([k, j]) => ({ a: `jeu60:${k}`, on: pris === k, nom: j.n, mot: j.effet + bati(k) }))])}`;
  }
  function avant53() {
    const x = Plans.rapport(S); if (!x) return;
    const p = x.gardien, s = p.s, carte = (a, petit) => carte53(petit === 'Leur force' ? 'red' : 'ok', petit, a.nom, a.v, a.texte);
    const abs = x.absents.length ? `${x.absents.length > 1 ? 'Absents' : 'Absent'} : ${x.absents.map(q => esc(q.l)).join(', ')}.` : 'Aucun absent important en face.';
    // Seulement ce qui change la soirée : la route, la fatigue, un malade, la météo dehors
    const etat = [[S.me, 'Chez toi'], [x.adv, 'En face']].map(([t, n]) => { const l = [], v = E.voyage(S, t, x.g.h); if (v.facteur < .995) l.push(...[S.gap === 1 ? '2e match en deux soirs' : '', v.km > 500 ? `${v.km.toLocaleString('fr-CA')} km de route` : '', v.fuseaux ? `${v.fuseaux} fuseau${v.fuseaux > 1 ? 'x' : ''} de décalage` : ''].filter(Boolean)); l.push(...E.roster(S, t).filter(p => p.grippe || p.conge).map(p => `${esc(p.l)} ${p.grippe ? 'a la grippe' : 'est absent pour une naissance'}`)); return l.length ? `<li><span class="mut">${n}</span><span>${l.join(', ')}</span></li>` : ''; }).join('');
    const air = Dehors.soir(S, x.g), a = air && Ambiance.avantMatch(S), meteo = a?.dehors ? `<li><span class="mut">Météo</span><span>${Dehors.temps(a.dehors)}</span></li>` : '';
    fenetre(x.chez ? `Contre ${esc(T(x.adv).city)}` : `Match à ${esc(T(x.adv).city)}`, `<div class="deux53"><div><h2>Ce qu’il faut savoir</h2>${carte(x.force, 'Leur force')}${carte(x.faible, 'Leur faiblesse')}${carte53('or', 'Leur gardien', `${esc(p.l)}, cote ${E.ovr(p)}`, s[0] && s[4] ? pct(E.sv(s)) : '', abs)}${planAdverse(x.g, x.adv)}${etat || meteo ? `<ul class="ls faits">${meteo}${etat}</ul>` : ''}</div><div>${lg ? '' : style60(x) + duel53(x)}</div></div><button class="btn large-plein pret54" data-a="close">C’est prêt</button>`);
    dlg.classList.add('large', 'prep53d');
  }
  // Un joueur presque guéri ou grippé : le DG tranche avant le match
  const pc9 = x => `${Math.round(x * 100)} %`;
  function incertains9() {
    const l = Incertains.liste(S); if (!l.length) return '';
    return `<div class="inc9"><small>À décider avant le match</small>${l.map(p => { const x = Incertains.decision(S, p), fait = x && ['joue', 'repos'].includes(x.etat);
      return fait ? `<p><b>${esc(p.l)}</b> ${x.etat === 'joue' ? 'joue ce soir, diminué' : 'se repose ce soir'}</p>` : `<button data-a="incertain:${p.i}"><b>${full(p)} est incertain</b><span>${p.p} · cote ${E.ovr(p)} · ${p.inj ? esc(p.iw) : 'grippe'}</span></button>`; }).join('')}</div>`;
  }
  function finIncertain(i, joue) {
    const r = Incertains.trancher(S, i, joue); if (!r.ok) return toast(r.raison);
    dlg.close(); save(); draw(); toast(`${P(i).l} ${joue ? 'joue ce soir.' : 'se repose ce soir.'}`); if (versMatch) play();
  }
  const avantMatch9 = () => incertains9() + gardienDuSoir();
  function incertain(i) {
    const p = P(i), x = Incertains.portrait(S, p), g = E.myGame(S), apres = x.etat === 'echauffe', r = x.remplacant, adv = g && T(g.h === S.me ? g.a : g.h).city;
    const ligne = (n, v, c = '') => `<div><dt>${n}</dt><dd class="${c}">${v}</dd></div>`, bouton = (a, b, note, or) => `<button class="${or ? 'or' : ''}" data-a="${a}"><b>${b}</b><span>${note}</span></button>`;
    const change = apres && pc9(x.avant) !== pc9(x.risque), sort = r ? `${esc(r.l)} prend sa place${x.place ? ` sur ${p.p === 'D' ? 'la' : 'le'} ${x.place}` : ''}` : 'Ta formation reste comme elle est';
    fenetre(apres ? 'Après l’échauffement' : 'À décider avant le match', `<div class="inc9f"><p class="mut">${apres ? 'Le match commence dans 15 minutes' : `${day(S.d, { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, c => c.toUpperCase())}${adv ? ` · contre ${esc(adv)}` : ''}`}</p>
      ${apres ? `<div class="souci9 ${P(i).soir.ton === 'bon' ? 'bon' : P(i).soir.ton === 'pareil' ? 'moyen' : ''}"><b>${esc(x.constat[0])}</b><span>${esc(x.constat[1])}</span></div>` : `<div class="souci9 moyen"><b>${full(p)} est incertain</b><span>${[x.place, `cote ${E.ovr(p)}`, x.malade ? 'grippe' : esc(p.iw)].filter(Boolean).join(' · ')}</span></div>`}
      <dl>${apres ? '' : ligne(x.malade ? 'Grippe' : 'Guérison complète', `${x.malade ? 'encore' : 'dans'} ${E.duree(x.jours)}`)}${ligne('S’il joue ce soir', `cote d’environ ${x.cote}`, 'moy')}${ligne(x.malade ? 'Risque de contagion' : 'Risque d’aggraver', change ? `${pc9(x.avant)} → ${pc9(x.risque)}` : pc9(x.risque), x.risque < .1 ? 'bas' : x.risque < .17 ? 'moy' : 'haut')}${apres || x.malade ? '' : ligne('S’il l’aggrave', '2 à 4 semaines')}${ligne('Remplaçant', r ? `${esc(r.l)}, cote ${E.ovr(r)}` : 'personne')}</dl>
      ${apres ? `<div class="gage9"><b>${doc25()} ${x.avis.joue ? 'ne s’y oppose pas' : 'recommande le repos'}</b><span>${x.avis.texte}</span></div>` : ''}
      <div class="textos"><p class="lui">${esc(x.mot)}</p></div>
      <h3>${apres ? 'Dernier mot' : 'Ta décision'}</h3><div class="choix9">${apres ? bouton(`incjoue:${i}`, x.avis.joue ? 'Il joue' : 'Il joue quand même', x.malade ? 'Son moral monte un peu, les autres sont exposés' : 'Son moral monte un peu, mais il court un risque', x.avis.joue) + bouton(`increpos:${i}`, 'Je le retire', sort, !x.avis.joue)
        : bouton(`incchauffe:${i}`, 'Il fait l’échauffement', 'Tu décides après, avec un meilleur portrait', true) + bouton(`incjoue:${i}`, 'Il joue', 'Pas besoin de l’échauffement') + bouton(`increpos:${i}`, 'Repos ce soir', sort)}</div></div>`);
  }
  // Le choix du gardien avant le match, avec l'avis de l'entraîneur
  function gardienDuSoir() {
    const c = E.conseilGardien(S, S.me);
    if (!c) return '';
    const choisi = E.gardienPrevu(S, S.me, S.ph === 'playoffs');
    return `<div class="filet9"><small>Devant le filet</small><div>${c.gardiens.map(i => `<button data-a="gardien:${i}" aria-pressed="${i === choisi}"><b>${esc(P(i).l)}</b><span>${E.ovr(P(i))} · forme ${Math.round(P(i).c)} %</span></button>`).join('')}</div><p>${esc(c.texte)}</p></div>`;
  }
  function affiche(TB) {
    if (jourLibre()) return journee();
    const fini = saisonFinie();
    if (fini) return carteFin(fini);
    const g = E.myGame(S), f = g || (S.ph === 'playoffs' ? E.today(S)[0] : null), sr = f.ser;
    const [x, y] = g ? [S.me, g.h === S.me ? g.a : g.h] : [f.h, f.a], chez = f.h === x;
    const bb = S.ph === 'season' && S.gap === 1 && S.r > 0;
    const titre = sr ? `${RONDES_PO[S.po.length - 1]} · ${T(sr.a).ab} ${sr.w[0]}, ${T(sr.b).ab} ${sr.w[1]}` : `Match ${S.r + 1} de la saison`, air = Dehors.soir(S, g);
    const eq = (t, cls) => { const k = TB.findIndex(z => z.t === t), z = TB[k]; return `<div class="eq ${cls}"><small>${esc(T(t).city)}${z.w + z.l + z.o ? ` · ${ords(k + 1)}` : ''}</small><b>${esc(T(t).nick)}</b>${sr ? pastilles9(gagnees(sr, t)) : `<div class="rec">${z.w}-${z.l}-${z.o} · ${z.pts} pts</div>${forme(t)}`}</div>`; };
    const jeu = sr ? enjeu(sr) : null;
    return `<section class="affiche ${sr ? 'po9' : ''}" style="--a:${T(x).c1};--b:${T(y).c1}" data-a1="${esc(T(x).ab)}" data-b1="${esc(T(y).ab)}">
    ${jeu ? `<div class="enjeu9"><b>${jeu[0]}</b><span>${jeu[1]}</span>${resultatsSerie(sr)}${boutonArbre()}</div>` : ''}<div class="k"><span>${air ? 'Match extérieur' : g ? 'Jour de match' : 'Séries'} · ${day(S.d, { weekday: 'long', day: 'numeric', month: 'long' })}${bb ? ' · 2e en 2 soirs' : ''}</span><span>${titre}</span></div>
    <div class="duel">${eq(x, '')}<div class="vs">${chez ? 'vs' : '@'}<span>${!g ? 'ce soir' : air ? 'en plein air' : chez ? 'à domicile' : 'à l’étranger'}</span></div>${eq(y, 'd')}</div>
    ${g && !lg ? avantMatch9() : ''}<div class="go3">${g ? `${tuile('play', 'Jouer le match', 'Tu diriges derrière le banc', 'prim')}${tuile('avant53', 'Préparer le match', 'leur force, ton plan')}<h4>Ou simuler jusqu’à</h4>${tuile('sim:1', 'Ce match', 'résultat tout de suite')}` : `${tuile('sim:1', 'Simuler la journée', 'Les matchs de ce soir', 'prim')}<h4>Sauter jusqu’à</h4>`}${tuile('sim:7', 'Une semaine', '7 jours')}${tuile('sim:ev', 'Événement', 'offre, blessure')}${tuile('sim:end', S.ph === 'season' ? 'Fin de saison' : 'Fin des séries', 'tout d’un coup')}</div></section>${sr && g ? carteAjust(sr) : ''}`;
  }
  // La date du match de la date limite, et les jours qu'il reste
  function joursLimite() {
    let d = S.d;
    d += E.jourDe(Trade.limite(S) - 1) - E.jourDe(S.r);
    return { d, reste: d - S.d };
  }
  /* Ce qui s'en vient : les grands rendez-vous de l'année, annoncés un mois d'avance. Chaque date est un jour depuis le 2 octobre. */
  const ANNONCE = 30, REPECHAGE = 266, AUTONOMIE = 272; // 25 juin, 1er juillet
  function rendezVousAn() {
    const l = [], saison = S.ph === 'season';
    if (saison) {
      if (S.mondial?.an !== S.yr) l.push({ d: Pause.MONDIAL[0], nom: 'le Mondial junior', titre: 'Mondial junior', quand: 'Du 26 décembre au 5 janvier' });
      if (S.etoiles?.an !== S.yr) l.push({ d: Pause.ETOILES, nom: 'le match des étoiles', titre: 'Étoiles et bilan de mi-saison' });
      if (Trade.ouvert(S) && Trade.limite(S) > S.r) l.push({ d: joursLimite().d, nom: 'la date limite des échanges', titre: 'Date limite des échanges', limite: true });
      for (const x of Dehors.liste(S)) if (x.r >= S.r && (x.h === S.me || x.a === S.me)) l.push({ d: S.d - E.jourDe(S.r) + x.d, nom: 'ton match extérieur', titre: 'Match extérieur' });
      l.push({ d: S.d + E.jourDe(S.sched.length - 1) - E.jourDe(S.r) + 5, nom: 'le début des séries', titre: 'Début des séries' });
    }
    if (saison || S.ph === 'playoffs' || S.ph === 'done') l.push({ d: REPECHAGE, nom: 'le repêchage', titre: 'Repêchage' });
    l.push({ d: AUTONOMIE, nom: 'l’ouverture du marché des agents libres', titre: 'Agents libres' });
    return l.sort((a, b) => a.d - b.d);
  }
  function dateLimite() {
    if (!['season', 'playoffs', 'done'].includes(S.ph) || Camp.actif(S)) return '';
    const auj = E.auj(S), jours = n => n === 0 ? 'aujourd’hui' : n === 1 ? 'demain' : `dans ${n} jours`, l = rendezVousAn().map(x => ({ ...x, n: x.d - auj })).filter(x => x.n >= 0 && x.n <= ANNONCE);
    if (!l.length) return '';
    const [x, ...suite] = l, presse = x.limite && Trade.limite(S) - S.r <= 5;
    return `<button class="limite avenir9 ${x.limite ? '' : 'autre9'} ${presse ? '' : 'calme'}" data-a="tab:cal"><b>${x.n || '!'}</b><span>${x.n ? `jour${x.n > 1 ? 's' : ''} avant ${x.nom}, le ${day(x.d, { day: 'numeric', month: 'long' }).replace(' ', '\u00a0')}.` : `C’est aujourd’hui : ${x.nom}.`}${presse ? ' Les téléphones sonnent.' : ''}${suite.slice(0, 2).map(y => `<small>${y.titre} ${jours(y.n)}</small>`).join('')}</span></button>`;
  }
  // Après une mauvaise passe, l'adjoint dit ce qui ne va pas et ce qu'il ferait
  function pourquoi() {
    const a = Diagnostic.avis(S);
    if (!a) return '';
    return `<div class="micro vestiaire diag9"><div class="titre-bloc">Ton adjoint · ${a.pertes} défaites en ${a.n} matchs</div>${a.causes.map(c => `<p>${esc(c.titre)}</p><div class="dit">${esc(c.texte)}</div>${c.sol.length ? `<div class="sol9">${c.sol.map(x => `<button class="btn alt" data-a="${x.act}"><b>${esc(x.b)}</b><small>${esc(x.effet)}</small></button>`).join('')}</div>` : ''}`).join('')}<button class="lien9" data-a="diagtaire">Merci, je m’en occupe</button></div>`;
  }
  function crise() {
    Recits.ajuster(S);
    const x = S.evt;
    return x ? `<div class="micro vestiaire"><div class="titre-bloc">Vestiaire</div><p>${esc(x.titre)}</p><div class="dit">${esc(x.texte)}</div><div class="row">${x.choix.map((c, n) => `<button class="btn alt" data-a="evt:${n}">${esc(c)}</button>`).join('')}</div></div>` : '';
  }
  function sirene() {
    const a = S.apres;
    if (!a || S.d - a.d > 4 || S.d < a.d) return '';
    return `<h2>Après la sirène <span class="mut">${a.pour > a.contre ? 'Victoire' : 'Défaite'} ${a.pour}-${a.contre} contre ${esc(T(a.adv).city)}</span></h2><div class="citations">${a.lignes.map(([qui, role, mot]) => `<figure><blockquote>« ${esc(mot)} »</blockquote><figcaption><b>${esc(qui)}</b> · ${esc(role)}</figcaption></figure>`).join('')}</div>`;
  }
  // Les retrouvailles du prochain match et les réactions des partisans
  function soiree() {
    if (S.ph !== 'season' && S.ph !== 'playoffs') return { avant: '', reseaux: '' };
    return { avant: E.myGame(S) ? retrouvailles9() : '', reseaux: `<h2>Sur les réseaux</h2><ul class="fil-fans">${Ambiance.reactions(S).map(x => `<li><p class="qui"><b>${esc(x.qui)}</b> <span class="mut">@${x.compte} · ${x.quand}</span></p><p>${esc(x.texte)}</p><p class="mut">♥ ${x.jaime}</p></li>`).join('')}</ul>` };
  }
  // Les remplacements sur un seul écran : une ligne par absent, rien ne bouge avant « Régler »
  const doc25 = () => esc(Courrier.medecin(S).replace(/^(Dre?) \S+ /, '$1 '));
  const petit = i => `${P(i).f[0]}. ${esc(P(i).l)}`;
  function montrerReleve() {
    const r = Gestion.releve(S);
    if (r.rien) return toast(r.raison || 'Personne de disponible pour faire mieux.');
    const libere = r.ltir.reduce((a, i) => a + Contrats.soulage(S, P(i)), 0), n = r.sortis.length;
    fenetre('Remplacements', `<p>${n ? `${n} absent${n > 1 ? 's' : ''}. Voici qui joue à leur place.` : 'Personne à remplacer dans les trios.'}</p>
      <ul class="rempl9">${r.lignes.map(x => `<li><small class="mut">${x.poste}</small><span class="mut">${petit(x.i)}</span><span class="mut">→</span><span>${x.par == null ? '<span class="neg">personne</span>' : `<b>${petit(x.par)}</b>${r.rappels.includes(x.par) ? '<small>rappelé</small>' : ''}`}</span></li>`).join('')}</ul>
      ${r.ltir.length ? `<p class="mut">${r.ltir.length > 1 ? `${r.ltir.length} blessés vont` : 'Un blessé va'} sur la liste à long terme : ${M$(libere)} libérés.</p>` : ''}${r.lignes.some(x => x.par == null) && r.raison ? `<p class="neg">${esc(r.raison)}</p>` : ''}<p class="mut">L’alignement d’avant revient à leur retour.</p>
      <div class="row fin54"><button class="btn" data-a="releveok">Régler</button><button class="btn alt" data-a="releveajuster">Ajuster les trios</button></div>
      ${lg ? '' : '<label class="case9"><input type="checkbox" id="toujours9"> Toujours laisser mon adjoint s’en occuper</label>'}`);
  }
  function reglerReleve() {
    undo.push(JSON.stringify(me().L)); Gestion.appliquerReleve(S);
    if ($('toujours9')?.checked) { S.adjointBlesses = true; Gestion.adjoint(S); }
    dlg.close(); save(); draw();
  }
  // Ce qui attend une décision. `tout` : même les jours sans match (avant une simulation)
  const VOLET_DE = { accueil: 'ves', moment: 'ves', chambre: 'ves', partants: 'ves', rentree: 'med', objectif: 'med', micro: 'med', 'tab:mail': 'med', finsete: 'per' };
  function choses(tout) {
    const l = [], confie = k => Niveaux.delegue(S, k), add = (titre, detail, act, bouton, urgent, voir) => { if (!confie(VOLET_DE[act])) l.push({ titre, detail, act, bouton, urgent, voir }); };
    const club = E.roster(S, S.me), habilles = new Set([...me().L.F.flat(), ...me().L.D.flat(), ...me().L.G]), qui = a => a.map(p => `${p.f[0]}. ${esc(p.l)}`).join(', ');
    if (tout || E.myGame(S)) {
      const out = club.filter(p => habilles.has(p.i) && (p.inj || p.sus || p.conge)), grippes = club.filter(p => habilles.has(p.i) && p.grippe);
      if (out.length) {
        // Les mêmes remplaçants que dans la fenêtre « Proposer »
        const plan = Gestion.releve(S);
        const releves = out.map(p => { const x = plan.lignes.find(l => l.i === p.i); return x && x.par != null ? `<i>${qui([p])}</i> → <b>${qui([P(x.par)])}</b>${plan.rappels.includes(x.par) ? ' <small>rappel</small>' : ''}` : `<i>${qui([p])}</i> → <span class="mut">un joueur du club-école dépanne le temps d’un match${plan.raison ? `. ${esc(plan.raison)}` : ''}</span>`; });
        add(`${out.length} absent${out.length > 1 ? 's' : ''} dans tes trios`, releves.map(x => `<span class="releve9">${x}</span>`).join(''), 'releve', 'Proposer', 1);
      }
      // Un malade se décide dans sa fenêtre ; un gardien ou un troisième malade se change dans les trios
      const malades = lg ? [] : Incertains.attente(S).filter(p => p.grippe && !p.inj), autres = lg || E.myGame(S) ? grippes.filter(p => !malades.includes(p) && !Incertains.decision(S, p)) : [];
      for (const p of malades) add(`${qui([p])} a la grippe`, 'Il joue diminué, au risque de la donner aux autres, ou il se repose ?', `incertain:${p.i}`, 'Décider');
      if (autres.length) add('Grippe dans l’alignement', `${qui(autres)} : diminué ce soir. Pour le reposer, mets quelqu’un à sa place.`, 'voir:trios', 'Voir les trios');
    }
    { const p = Relations.aSaluer(S); if (p) add(`${esc(p.l)} revient chez toi`, 'Son premier match ici depuis son départ.', 'accueil', 'Choisir'); }
    if (Rentree.attendue(S)) add('Ta conférence de presse', 'Les journalistes veulent connaître ton objectif de la saison.', 'rentree', 'Y aller');
    if (!lg && !S.finVu && !S.fin && !S.fveut && Finances.ouvert(S)) add('Les finances du club', 'Nouveau : gère un budget cette saison, ou garde seulement le plafond.', 'offre49', 'Choisir', 0, 1);
    if (Finances.rencontre(S)) add('Le nouveau propriétaire veut te voir', 'Sans réponse après dix matchs, il suppose que tu demandes du temps.', 'rencontre49', 'Y aller');
    if (Finances.mode(S) === 2 && S.ph === 'season' && S.r < 20 && Finances.reste(S) && Finances.investir(S).some(x => !x.plein)) add('Un investissement à choisir', 'Le propriétaire paie. À toi de décider quoi.', 'aller49', 'Choisir', 0, 1);
    if (Finances.mode(S) === 2 && S.fin.off && S.ph === 'season') add('Commanditaire : deux offres', 'Sans réponse après dix matchs, ton adjoint signe la première.', 'aller49', 'Choisir', 0, 1);
    if (Finances.depasse(S) > 500 && S.ph === 'season') add('Masse au-dessus du budget', `Le propriétaire tolère ${M1(Finances.depasse(S))} de trop, mais sa confiance baisse.`, 'aller49:bud', 'Voir', 0, 1);
    { const x = Rival.attend(S); if (x) add(esc(x.titre), 'Sans réponse d’ici une semaine, tu laisses passer.', 'rival', 'Répondre', 1); }
    { const x = Niveaux.banc(S); if (x) add('Changer d’entraîneur ?', `Ton adjoint propose ${esc(x.neuf.nom)}. Il ne fera rien sans ton accord.`, 'banc60', 'Décider', 1); }
    { const x = Poste.attend(S); if (x) add('Un autre club te veut', `${esc(x.ville)} t’offre son poste de DG. Réponds avant le repêchage.`, 'autreclub', 'Regarder', 1); }
    { const x = Vision.discussion(S); if (x) add('La vision du propriétaire', `${esc(x.texte)}. Tu peux en discuter une fois.`, 'vision', 'En parler', 0, 1); }
    if (Rentree.revision(S)) add('Mi-saison : ton objectif', 'Le garder, le hausser ou le baisser. Une seule fois.', 'objectif', 'Décider', 0, 1);
    { Micro.avant(S); const x = Micro.attend(S); if (x) add(x.qui === 'joueur' ? `${esc(P(x.i).l)} s’est vidé le cœur` : x.qui === 'dg' ? 'Les journalistes te convoquent' : 'Point de presse', esc(x.titre), 'micro', x.qui === 'joueur' ? 'Écouter' : 'Y aller'); }
    { const x = Vie.attend(S); if (x) add(esc(x.titre), esc(x.t), 'moment', 'Voir'); }
    { const a = Chambre.alerte(S); if (a) add(esc(a.titre), esc(a.texte), 'chambre', a.bouton || 'Descendre', a.urgent); }
    if (Gestion.revenus(S)) add('Tes blessés sont de retour', 'Remettre l’alignement d’avant ?', 'retablir', 'Voir', 1);
    if (Contrats.espace(S, S.me) < 0) add('Plafond dépassé', `De ${M$(-Contrats.espace(S, S.me))}.`, 'voir:ctr', 'Voir', 1);
    if (S.ph === 'season') {
      if (S.mondial?.an === S.yr && S.d <= Pause.MONDIAL.at(-1) + 7) add('Mondial junior', S.mondial.podium ? 'Le tournoi est terminé.' : 'Tes espoirs sont sur la glace.', 'mondial', 'Voir', 0, 1);
      if (S.etoiles?.an === S.yr && S.d <= Pause.ETOILES + 10) add('Étoiles et mi-saison', 'Les gagnants et ta note.', 'etoiles', 'Voir', 0, 1);
    }
    { const f = finsJ38(), n = f.length; if (n) add(`${n} joueur${n > 1 ? 's' : ''} en fin de contrat`, `${qui(f.slice(0, 3))}${n > 3 ? ` et ${n - 3} autre${n > 4 ? 's' : ''}` : ''} : ${n > 1 ? 'leur contrat finit' : 'son contrat finit'} le 30 juin.`, 'finsj', 'Régler', 1); }
    { const f = Pe.finsEte(S), n = f.length; if (n) add(`${n} contrat${n > 1 ? 's' : ''} du personnel à régler`, `${f.slice(0, 2).map(x => esc(x.nom)).join(', ')}${n > 2 ? ` et ${n - 2} autre${n > 3 ? 's' : ''}` : ''} : ${n > 1 ? 'ils partent' : 'départ'} cet été sans prolongation.`, 'finsete', 'Régler', 1); }
    if (nbOffres()) add(`${nbOffres()} offre${nbOffres() > 1 ? 's' : ''} d’échange`, 'Une réponse est attendue.', 'offres', 'Répondre', 1);
    const entrevues = (S.mail || []).filter(m => m.entrevue != null && m.etat === 'recu');
    if (entrevues.length) add(`${entrevues.length} demande${entrevues.length > 1 ? 's' : ''} d’entrevue`, 'Les journalistes n’attendront pas longtemps.', 'tab:mail', 'Répondre');
    { const l = club.filter(p => Gestion.soins(S, p).length); if (l.length) add('Choix médical à faire', `${qui(l)} : à toi de décider des soins.`, 'voir:bles', 'Voir', 1); }
    if (!finie38()) { const l = club.filter(p => p.inj >= Contrats.LTIR_JOURS && !p.ltir), noms = l.map(p => qui([p])); if (l.length) add(`Libère ${M$(l.reduce((s, p) => s + Contrats.soulage(S, p), 0))} de plafond`, `${noms.length > 1 ? `${noms.slice(0, -1).join(', ')} et ${noms.at(-1)} peuvent` : `${noms[0]} peut`} aller sur la liste des blessés à long terme.`, 'voir:bles', 'Choisir'); }
    const partir = club.filter(p => p.demande);
    if (partir.length) add(partir.length > 1 ? `${partir.length} joueurs veulent partir` : `${qui(partir)} veut partir`, partir.length > 1 ? `${qui(partir)}.` : 'Le vestiaire attend ta réponse.', 'partants', 'Voir');
    if (S.bal?.length) {
      const l = S.bal.map(b => P(b.i)).filter(p => p.t >= 0).sort((a, b) => !!Gestion.utile(S, b) - !!Gestion.utile(S, a) || E.ovr(b) - E.ovr(a)), bon = l.length && Gestion.utile(S, l[0]);
      if (l.length) add(bon ? 'Ballottage : il peut t’aider' : 'Ballottage', `${l.slice(0, 2).map(p => `${qui([p])} (${p.p}, ${E.ovr(p)}), ${esc(T(p.t).city)}`).join(' · ')}${l.length > 2 ? ` · ${l.length - 2} autre${l.length > 3 ? 's' : ''}` : ''}`, 'voir:bal', 'Voir', 0, 1);
    }
    const fin = club.filter(p => Contrats.prolongeable(S, p) && E.ovr(p) >= 72);
    if (fin.length && S.r >= 28 && !finie38()) add('Contrats à échéance', `${qui(fin.slice(0, 4))}${fin.length > 4 ? ` et ${fin.length - 4} autres` : ''}.`, 'voir:ctr', 'Voir', 0, 1);
    return l;
  }
  function aFaire() {
    const l = choses(), dec28 = l.filter(x => !x.voir), info = l.filter(x => x.voir);
    return `<section class="afaire"><h2>À décider${dec28.length ? ` <span class="mut">${dec28.length}</span>` : ''}</h2>${dec28.length ? `<ul>${dec28.map(x => `<li class="${x.urgent ? 'urgent' : ''} ${/^(voir:(bles|trios)|incertain:)/.test(x.act) ? 'dit22' : ''}"><div><b>${x.titre}</b><span>${x.detail}</span></div><button class="btn alt" data-a="${x.act}">${x.bouton}</button></li>`).join('')}</ul>` : '<p class="mut">Rien qui presse. Tu peux jouer.</p>'}${info.length ? `<h2>À voir <span class="mut">${info.length}</span></h2><div class="voir28">${info.map(x => `<button data-a="${x.act}"><span><b>${x.titre}</b><small>${x.detail}</small></span><i aria-hidden="true">›</i></button>`).join('')}</div>` : ''}</section>`;
  }
  /* Sur grand écran, le Bureau prend toute la place : l'affiche, quatre chiffres, puis trois colonnes. Le téléphone ne change pas. */
  const large = matchMedia('(min-width:1100px)');
  large.addEventListener?.('change', () => S && draw());
  /* Le même style sur téléphone. L’ancien Bureau reste disponible dans les Réglages. */
  const CLE_TEL = 'warroom.bureauTel';
  const nouveauTel = () => { try { return localStorage.getItem(CLE_TEL) !== 'classique'; } catch { return true; } };
  let telOnglet = 'face';
  function affichePC(TB) {
    if (saisonFinie()) return affiche(TB);
    const g = E.myGame(S), att33 = serieGagnee(), libre = jourLibre(), f = g || (S.ph === 'playoffs' ? E.today(S)[0] : null), sr = f.ser;
    const [x, y] = g ? [S.me, g.h === S.me ? g.a : g.h] : att33 ? [S.me, att33.g] : [f.h, f.a], chez = !!att33 || f.h === x;
    // L'autre série n'est pas finie : les deux clubs possibles, jamais le match de quelqu'un d'autre
    const venir = () => `<div class="pc8-eq" style="--l:${longNom}"><small>Adversaire</small><b>À venir</b><em>${att33.v ? `${esc(T(att33.v.a).city)} ou ${esc(T(att33.v.b).city)}` : ''}</em></div>`;
    const bb = S.ph === 'season' && S.gap === 1 && S.r > 0, riv = !att33 && !sr && g ? enjeuRival(y) : null, jeu = att33 ? att33.jeu : sr ? enjeu(sr) : riv;
    // Le nom le plus long des deux clubs fixe la taille : chacun sur une ligne, et les deux pareils
    const longNom = Math.max(T(x).nick.length, y === null ? 7 : T(y).nick.length);
    const eq = t => { const k = TB.findIndex(z => z.t === t), z = TB[k]; if (att33) return `<div class="pc8-eq" style="--l:${longNom}"><small>${esc(T(t).city)} · ${ords(k + 1)}</small><b>${esc(T(t).nick)}</b><em>${t === S.me ? 'Qualifié' : 'Ton adversaire'}</em></div>`; return `<div class="pc8-eq" style="--l:${longNom}"><small>${esc(T(t).city)}${z.w + z.l + z.o ? ` · ${ords(k + 1)}` : ''}</small><b>${esc(T(t).nick)}</b>${sr ? pastilles9(gagnees(sr, t)) : `<em>${z.w}-${z.l}-${z.o} · ${z.pts} pts</em>${forme(t)}`}</div>`; };
    const sim = (a, n) => `<button data-a="${a}">${n}</button>`, prep53 = '<button class="prep53" data-a="avant53">Préparer le match</button>';
    // Entre deux matchs : la séance du jour prend la place du « Jouer le match »
    const air = Dehors.soir(S, g); let haut = `${air ? 'Match extérieur' : g ? 'Jour de match' : 'Séries'} · ${day(S.d, { weekday: 'long', day: 'numeric', month: 'long' })}${bb ? ' · 2e en 2 soirs' : ''}`;
    let geste = `${g ? '<button class="pc8-go" data-a="play">Jouer le match</button>' : '<button class="pc8-go" data-a="sim:1">Simuler la journée</button>'}<div class="pc8-sims">${g ? prep53 + sim('sim:1', 'Ce match') : ''}`;
    if (libre) {
      const p = Vestiaire.plan(S), d = p.auj, t = Vestiaire.typeJour(S, d, d - p.dern - 1), reste = S.d - d;
      haut = `${day(d, { weekday: 'long', day: 'numeric', month: 'long' })} · match ${reste === 1 ? 'demain' : `dans ${reste} jours`}`;
      geste = `${Niveaux.delegue(S, 'tac') ? '' : `<label class="seance9">Entraînement<select data-jour="${d}">${Object.entries(Vestiaire.SEANCES).map(([k, v]) => `<option value="${k}" ${k === t ? 'selected' : ''}>${v.n}</option>`).join('')}</select></label><p class="eff60">${Vestiaire.SEANCES[t].effet}</p>`}
      <button class="pc8-go" data-a="sim:jour">Simuler aujourd’hui</button><div class="pc8-sims">${g ? prep53 : ''}${sim('sim:match', 'Prochain match')}`;
    }
    return `${jeu ? `<div class="enjeu9 pc8-enjeu"><b>${jeu[0]}</b><span>${jeu[1]}</span>${riv ? '' : `${resultatsSerie(att33 ? att33.sr : sr)}${boutonArbre()}`}</div>` : ''}<section class="pc8-affiche" style="--a:${T(x).c1};--b:${y === null ? '#2b333c' : T(y).c1}" data-a1="${esc(T(x).ab)}"${y === null ? '' : ` data-b1="${esc(T(y).ab)}"`}>${eq(x)}
      <div class="pc8-centre"><small>${haut}</small><div class="pc8-vs">${chez ? 'VS' : '@'}</div>
      ${geste}${sim('sim:7', 'Semaine')}${sim('sim:ev', 'Prochain événement')}${sim('sim:end', S.ph === 'season' ? 'Fin de saison' : 'Fin des séries')}</div></div>${y === null ? venir() : eq(y)}</section>`;
  }
  function faceAFace(TB) {
    const g = E.myGame(S); if (!g) return '';
    const adv = g.h === S.me ? g.a : g.h, a = TB.find(z => z.t === S.me), b = TB.find(z => z.t === adv), moy = (z, n) => (z.gp ? n / z.gp : 0).toFixed(2).replace('.', ',');
    const li = (n, f) => `<div class="pc8-face"><span>${f(a)}</span><small>${n}</small><span>${f(b)}</span></div>`;
    return `<h2>Face à face <span class="mut">${esc(T(S.me).ab)} · ${esc(T(adv).ab)}</span></h2>${li('Buts par match', z => moy(z, z.gf))}${li('Buts alloués', z => moy(z, z.ga))}${li('V. en 60 min', z => z.rw)}${li('À domicile', z => z.hr.join('-'))}${li('À l’étranger', z => z.ar.join('-'))}`;
  }
  function classementPC(TB) {
    const mien = TB.findIndex(x => x.t === S.me), rangs = [...Array(8).keys()].filter(i => TB[i]);
    if (mien > 7) rangs[7] = mien;
    return `<h2>Classement</h2><div class="pc8-class">${rangs.map(i => { const x = TB[i], t = T(x.t); return `<div class="${x.t === S.me ? 'me' : ''}" style="--eqc:${t.c1}" data-ab="${esc(t.ab)}"><span>${i + 1}</span><span>${crest(t, 22)}${esc(t.city)}</span><span>${x.gp}</span><strong>${x.pts}</strong></div>`; }).join('')}</div><p><button class="btn alt" data-a="sub:bureau:ligue">La ligue</button></p>`;
  }
  function bureauPC(TB, soir, presse) {
    const fini = S.ph === 'done', rang = TB.findIndex(x => x.t === S.me) + 1, z = TB[rang - 1], series = soireeSeries();
    const dehors = S.ph === 'playoffs' && !S.po.at(-1).some(sr => (sr.a === S.me || sr.b === S.me) && Math.max(...sr.w) < 4);
    const tu = (n, v) => `<div><small>${n}</small><b>${v}</b></div>`, g = !fini && !saisonFinie() && E.myGame(S);
    const ajust = g && g.ser ? carteAjust(g.ser) : '', gardien = g && !lg && !jourLibre() ? avantMatch9() : '';
    const taches = `${bilanLimite()}${aFaire()}${dateLimite()}${pourquoi()}${crise()}${presse}`, avant = g ? soir.avant : '';
    // Spectateur en séries : les résultats prennent la première colonne
    const large2 = dehors && series, cols = large2 ? [series, taches + longTerme() + classementPC(TB)] : [taches, series + gardien + ajust + avant, faceAFace(TB), classementPC(TB) + longTerme()].filter(Boolean);
    return `<div class="pc8${fini || dehors ? ' cote47' : ''}"><div class="haut47">${fini ? champion() : affichePC(TB)}
      <div class="pc8-tuiles">${tu('Fiche', `${z.w}-${z.l}-${z.o}`)}${tu('Rang', rangDe(z, rang))}${tu('Points', z.pts)}${tu(limite52()[0] === 'Budget' ? 'Budget libre' : 'Plafond libre', M$(limite52()[1]))}</div></div>
      <div class="pc8-cols${large2 ? ' dehors' : cols.length > 3 ? ' quatre47' : ''}">${cols.map(c => `<section>${c}</section>`).join('')}</div></div>`;
  }
  function bureauTel(TB, soir, presse) {
    const fini = S.ph === 'done', rang = TB.findIndex(x => x.t === S.me) + 1, z = TB[rang - 1], series = soireeSeries();
    const dehors = S.ph === 'playoffs' && !S.po.at(-1).some(sr => (sr.a === S.me || sr.b === S.me) && Math.max(...sr.w) < 4);
    const g = !fini && !saisonFinie() && E.myGame(S), tu = (n, v) => `<div><small>${n}</small><b>${v}</b></div>`;
    const face = faceAFace(TB), vu = face && telOnglet === 'face' ? 'face' : 'class';
    const sous = face ? `<div class="tel8-ong">${[['face', 'Face à face'], ['class', 'Classement']].map(([k, n]) => `<button data-a="tel8o:${k}" aria-pressed="${vu === k}">${n}</button>`).join('')}</div>` : '';
    const match = `${g && g.ser ? carteAjust(g.ser) : ''}${g && !lg && !jourLibre() ? avantMatch9() : ''}`;
    const tete = fini ? champion() : affichePC(TB);
    return `<div class="tel8-bur">${bilanLimite()}${tete}${match}
      <div class="pc8-tuiles">${tu('Fiche', `${z.w}-${z.l}-${z.o}`)}${tu('Rang', rangDe(z, rang))}${tu('Points', z.pts)}${tu(limite52()[0], `${(limite52()[1] / 1000).toFixed(1).replace('.', ',')} M$`)}</div>
      ${dehors ? aFaire() + series : series + aFaire()}${dateLimite()}${pourquoi()}${crise()}${presse}${longTerme()}${sous}<div class="tel8-vue ${vu}">${vu === 'face' ? face : classementPC(TB)}</div>${soir.avant}</div>`;
  }
  function apercu(TB) {
    const hero = S.ph === 'done' ? champion() : affiche(TB);
    const rang = TB.findIndex(x => x.t === S.me) + 1, m = Vestiaire.equipe(S), q = Vestiaire.question(S), esp = Contrats.espace(S, S.me);
    const done = mine().slice(-5).reverse(), serieMoi = mySer();
    const inj = E.roster(S, S.me).filter(p => p.inj), k = S.ph === 'season' ? 's' : 'q', sk = E.roster(S, S.me).filter(p => p.p !== 'G' && p[k][0]).sort((a, b) => E.pts(b[k]) - E.pts(a[k]) || b[k][1] - a[k][1]).slice(0, 3), tired = [...me().L.F.flat(), ...me().L.D.flat(), me().L.G[0]].map(P).filter(p => p.c < 72).sort((a, b) => a.c - b.c).slice(0, 3);
    const last = S.ph === 'season' && S.r ? S.res[S.r - 1] : [];
    const mien = b => (b.h === S.me || b.a === S.me ? 0 : T(b.h).div === T(S.me).div || T(b.a).div === T(S.me).div ? 1 : 2);
    const tri = [...last].sort((a, b) => mien(a) - mien(b)), score = b => `<button class="mini" data-a="box:s:${S.r - 1}:${b.h}" style="--a:${T(b.a).c1};--b:${T(b.h).c1}" aria-label="${esc(T(b.a).city)} ${b.s[1]}, ${esc(T(b.h).city)} ${b.s[0]}">${[[b.a, b.s[1]], [b.h, b.s[0]]].map(([t, n]) => `<span>${tm(T(t))}<b>${n}</b></span>`).join('')}</button>`;
    const strip = tri.length ? `<div class="strip">${tri.slice(0, 6).map(score).join('')}</div>${tri.length > 6 ? `<details class="autres-scores"><summary>Les ${tri.length - 6} autres matchs</summary><div class="strip">${tri.slice(6).map(score).join('')}</div></details>` : ''}` : '';
    const alertes = [
      inj.length ? `<span><b>Infirmerie :</b> ${inj.length} blessé${inj.length > 1 ? 's' : ''}</span>` : tired.length ? `<span><b>${esc(tired[0].l)}</b> fatigué : condition ${Math.round(tired[0].c)} %</span>` : '',
      `<span><b>${S.obj.dit ? 'Ton objectif' : 'Objectif du proprio'} :</b> ${esc(S.obj.texte.toLowerCase())}${S.ph === 'season' && S.r ? `, tu es ${ords(rang)}` : ''}</span>`,
    ].join('');
    const presse = q ? `<div class="micro"><div class="titre-bloc">Point de presse</div><p>« ${esc(q.texte)} »</p><div class="row">${q.choix.map((x, n) => `<button class="btn alt" data-a="presse:${n}">${esc(x)}${indice9(q.effets[n])}</button>`).join('')}</div></div>` : '';
    const jg = (n, v, texte) => `<div class="jg"><div><span>${n}</span><b>${texte ?? `${Math.round(v)} %`}</b></div><i><u style="width:${Math.round(v)}%"></u></i></div>`;
    const soir = soiree(), volet = x => `<div class="cols"><section>${x[0]}</section><section>${x[1]}</section></div>`;
    if (sub.bureau === 'hier') return strip + sirene() + volet([`<h2>Derniers matchs</h2>${S.ph !== 'season' && serieMoi ? serie(serieMoi) : done.length ? `<ul class="ls">${done.map(([r, b]) => { const h = b.h === S.me; return `<li ${bande(h ? b.a : b.h)}><span class="g"><span class="lieu">${h ? 'contre' : 'à'}</span>${esc(T(h ? b.a : b.h).city)}</span><button class="lk" data-a="box:s:${r}:${b.h}">${last5(b, h ? 0 : 1)}</button></li>`; }).join('')}</ul>` : '<p>La saison commence. Regarde tes trios et tes tactiques avant la première mise au jeu.</p>'}`, soir.reseaux]);
    if (sub.bureau === 'poste') return `<div class="alertes">${alertes}</div>` + volet([`${carteBut()}${carteRival()}${carteVision()}${carteDg()}${carteBilan()}<h2>Ton poste</h2>${jg('Confiance du propriétaire', S.confiance)}${jg('Appui des partisans', S.fans)}${jg('Moral du vestiaire', m, Vestiaire.humeur(m))}${jg('Crédibilité auprès des médias', Bruit.credit(S))}
      <p class="mut">Demande : ${esc(Coulisses.demande(S).toLowerCase())}. Marché : ${Vestiaire.MARCHES[S.me].nom.toLowerCase()}.</p>`, `<h2>Tes meneurs</h2>${sk.length ? `<div class="meneurs">${sk.map(p => `<button data-a="player:${p.i}"><strong>${esc(p.f[0])}. ${esc(p.l)}</strong><b>${E.pts(p[k])}</b><span>points · ${p[k][1]} B · ${p[k][2]} A</span></button>`).join('')}</div>` : `<p>Prévision des experts : ${ords(S.pred.indexOf(S.me) + 1)} rang.</p>`}
      <p><button class="btn alt" data-a="sub:bureau:stats">Toutes mes statistiques</button></p>`]);
    // Aujourd'hui : le match et ce qui attend une décision
    if (Camp.actif(S)) return campJour();
    if (Trade.enCours(S)) return journeeLimite();
    if (large.matches) return bureauPC(TB, soir, presse);
    if (nouveauTel()) return bureauTel(TB, soir, presse);
    // Les boutons pour avancer restent toujours devant les résultats des autres
    return bilanLimite() + hero + soireeSeries() + aFaire() + dateLimite() + pourquoi() + crise() + presse + longTerme() + soir.avant;
  }
  // Les plus attendus à la fin : on garde la coupe pour le dernier
  const ORDRE = ['Gentilhomme', 'Fondation', 'Ouverture', 'Leadership', 'Engagement', 'Persévérance', 'du DG', 'Entraîneur', 'Muraille', 'Attaquant défensif', 'du Gardien', 'Défenseur', 'Recrue', 'Franc-tireur', 'Marqueur', 'des Joueurs', 'Joueur utile', 'Président', 'de l’Est', 'de l’Ouest', 'des Séries', 'War Room'];
  function trophees() {
    const joueur = a => ({ titre: a[0], qui: lk(P(a[1]), full(P(a[1]))), note: [T(P(a[1]).t)?.ab, a[3]].filter(Boolean).map(esc).join(' · '), fiche: a[2], mien: P(a[1]).t === S.me, t: P(a[1]).t });
    const club = a => ({ titre: a[0], qui: `<b>${esc(a[1])}</b>`, note: esc(a[3]), fiche: a[2], mien: a[4] === S.me, t: a[4], club: true });
    const rang = x => ORDRE.findIndex(n => x.titre.includes(n));
    const tous = [...(S.awc || []).map(club), ...(S.aw || []).map(joueur)].sort((a, b) => rang(a) - rang(b));
    const ligne = x => `<li class="${x.mien ? 'me' : ''}"><span class="g">${esc(x.titre)}<br>${x.qui} <span class="mut">${x.note}</span></span><b>${esc(x.fiche)}</b></li>`;
    const vus = S.gala || 0;
    if (vus >= tous.length) return `<h2>Trophées d’équipe et de direction</h2><ul class="ls">${tous.filter(x => x.club).map(ligne).join('')}</ul>
    <h2>Trophées individuels</h2><ul class="ls">${tous.filter(x => !x.club).map(ligne).join('')}</ul>`;
    const x = tous[vus - 1], c = x && T(x.t)?.c1;
    return `<h2>La soirée des trophées</h2>${x ? `<article class="prix" style="--eqc:${c || '#333'}" aria-live="polite"><small>${esc(x.titre)}</small><div>${x.qui}</div><p>${x.note}</p><b>${esc(x.fiche)}</b>${x.mien ? '<em>Un des tiens !</em>' : ''}</article>` : '<p class="mut">Les enveloppes sont prêtes. La coupe sera remise en dernier.</p>'}
    <div class="actions"><button class="btn" data-a="gala:suite">${vus ? 'Trophée suivant' : 'Ouvrir l’enveloppe'} · ${vus + 1}/${tous.length}</button><button class="btn alt" data-a="gala:tout">Tout voir</button></div>
    ${vus > 1 ? `<ul class="ls">${tous.slice(0, vus - 1).reverse().map(ligne).join('')}</ul>` : ''}`;
  }
  // Comment ma saison a fini : la dernière série jouée, ou le rang au classement
  function maSaison38() {
    const sr = (S.po || []).flat().filter(s => s.a === S.me || s.b === S.me).at(-1), k = E.table(S).findIndex(x => x.t === S.me) + 1, moi = E.table(S)[k - 1];
    const fin = sr ? `${['Éliminé en première ronde', 'Éliminé en deuxième ronde', 'Éliminé en finale d’association', 'Battu en finale'][S.po.findIndex(r => r.includes(sr))]} par ${esc(T(sr.a === S.me ? sr.b : sr.a).city)}, ${Math.max(...sr.w)} à ${Math.min(...sr.w)}` : 'Exclu des séries';
    return `<div class="fin38"><small>Ta saison</small><b>${fin}</b><span>${nieme(k)} au classement · ${moi.w}-${moi.l}-${moi.o}</span></div>`;
  }
  function champion() {
    const c = T(S.champ), mineW = S.champ === S.me, fete = mineW && !lg && !Coupe.remise(S), f = S.po.at(-1)[0];
    const suite = `${trophees()}
    ${Semaine.actif(S) && S.semaine?.etape !== 'fini' ? '<div class="acts"><button class="btn" data-a="sem:ouvrir">Semaine du repêchage</button></div>' : lg ? '' : '<div class="acts"><button class="btn" data-a="replay">Passer au repêchage</button></div>'}`;
    return `<div class="champ34" style="--a:${c.c1}">${coupe34(mineW ? 150 : 120, c.nick, 'b')}<h2>${mineW ? 'La Coupe War Room est à toi !' : `${esc(c.city)} gagne la Coupe War Room`}</h2><p>${f.w.slice().sort((a, b) => b - a).join(' à ')} contre ${esc(T(f.a === S.champ ? f.b : f.a).city)}.</p>${mineW ? '' : maSaison38()}${mineW && !lg ? `<button class="btn ${fete ? '' : 'alt'}" data-a="coupe:ouvrir">${fete ? 'Célébrer la Coupe' : 'Revoir la soirée'}</button>` : ''}</div>${fete ? '' : suite}`;
  }

  /* ---------- La soirée de la Coupe : la victoire, à qui la passer, le lendemain ---------- */
  // La Coupe dessinée, avec le nom du club gravé ; k distingue les dégradés quand deux coupes sont sur la page
  const coupe34 = (h, nick, k) => `<svg class="coupe34" viewBox="0 0 200 210" style="height:${h}px" aria-hidden="true"><defs><linearGradient id="ag${k}" x1="0" x2="1"><stop offset="0" stop-color="#8f9ba6"/><stop offset=".22" stop-color="#f7fafc"/><stop offset=".45" stop-color="#c3ccd4"/><stop offset=".7" stop-color="#eef2f5"/><stop offset="1" stop-color="#7d8994"/></linearGradient><linearGradient id="or${k}" x1="0" x2="1"><stop offset="0" stop-color="#a87a2c"/><stop offset=".3" stop-color="#f4d58c"/><stop offset="1" stop-color="#b98634"/></linearGradient></defs><path d="M56 30C18 22 16 82 72 80M144 30c38-8 40 52-16 50" fill="none" stroke="url(#ag${k})" stroke-width="9" stroke-linecap="round"/><path d="M48 14h104c0 52-20 82-52 82S48 66 48 14z" fill="url(#ag${k})"/><ellipse cx="100" cy="14" rx="52" ry="7" fill="#5f6b76" stroke="#f7fafc" stroke-width="3"/><path d="M88 94h24l5 18H83z" fill="url(#ag${k})"/><g fill="url(#ag${k})"><rect x="66" y="112" width="68" height="24" rx="3"/><rect x="58" y="138" width="84" height="24" rx="3"/><rect x="42" y="164" width="116" height="34" rx="4"/></g><g fill="url(#or${k})"><rect x="66" y="134" width="68" height="4"/><rect x="58" y="160" width="84" height="4"/><rect x="50" y="173" width="100" height="16" rx="2"/></g><path d="M74 122h52M74 128h40M66 148h68M66 154h54" stroke="#6d7883" stroke-width="2" opacity=".75"/><text x="100" y="185" text-anchor="middle" font-family="IBM Plex Sans Condensed,sans-serif" font-weight="700" font-size="11" fill="#33240a" ${nick.length > 9 ? 'textLength="92" lengthAdjust="spacingAndGlyphs"' : ''}>${esc(nick.toUpperCase())} ${2026 + S.yr}</text></svg>`;
  let etape34 = 1, choix34 = null;
  const NOMSRONDES = ['1re ronde', '2e ronde', 'Demi-finale', 'Finale'];
  const confettis = () => { let r = 7; const al = () => (r = r * 16807 % 2147483647) / 2147483647, c = ['#fff', '#d8a34a', 'color-mix(in srgb,var(--a) 55%,#fff)', 'color-mix(in srgb,var(--a) 80%,#fff)']; return `<div class="conf34" aria-hidden="true">${Array.from({ length: 44 }, (_, i) => `<i style="left:${(al() * 100).toFixed(1)}%;top:${(al() * 44).toFixed(1)}%;width:${(4 + al() * 4).toFixed(0)}px;height:${(9 + al() * 6).toFixed(0)}px;background:${c[i % 4]};opacity:${(.4 + al() * .5).toFixed(2)};--r:${(al() * 180).toFixed(0)}deg;animation-delay:${(al() * .7).toFixed(2)}s"></i>`).join('')}</div>`; };
  function soiree34() {
    const d = $('coupe34'), c = me(), fait = Coupe.remise(S); if (!Coupe.gagnee(S)) return;
    if (etape34 === 2 && fait) etape34 = 3;
    let haut, corps, bas;
    if (etape34 === 1) {
      const l = Coupe.chemin(S), v = Coupe.vedette(S);
      haut = `<small class="sur34">${esc(c.city)} ${esc(c.nick)} · Juin ${2026 + S.yr}</small>${coupe34(190, c.nick, 's')}<h1 id="cp34-t" tabindex="-1" autofocus>Champions</h1><p class="ss34">La Coupe War Room est à toi.</p>`;
      corps = `<h2>Le chemin</h2><ul class="ch34r">${l.map(x => `<li class="${x.der ? 'fin' : ''}"><small>${x.der ? 'Finale' : NOMSRONDES[x.ronde]}</small>${crest(T(x.t), 26)}<b>${esc(T(x.t).city)}</b><em>${x.v}\u2011${x.d}</em></li>`).join('')}</ul>${v ? `<div class="mvp34"><div class="n34">${v.n}<small>${v.mot}</small></div><div><span>Joueur par excellence des séries</span><b>${esc(full(v.p))}</b><span>${esc(v.fiche)}</span></div></div>` : ''}`;
      bas = `<button class="btn" data-a="coupe:${fait ? 'fin' : 'aqui'}">${fait ? 'Voir le lendemain' : 'Remettre la Coupe'}</button>`;
    } else if (etape34 === 2) {
      const l = Coupe.candidats(S), cap = Coupe.capitaine(S); if (!l.some(x => x.i === choix34)) choix34 = l[0]?.i;
      haut = `<small class="sur34">Sur la glace</small>${coupe34(110, c.nick, 's')}<h1 id="cp34-t" class="pt" tabindex="-1" autofocus>À qui d’abord ?</h1><p class="ss34">${esc(cap.l)}, ton capitaine, l’a soulevée. Il te demande à qui il la passe.</p>`;
      corps = `<div class="lst34" role="group" aria-label="À qui passer la Coupe">${l.map(x => `<button data-a="coupe:choix:${x.i}" aria-pressed="${x.i === choix34}"><span class="n34">${x.n}<small>${x.mot}</small></span><span><b>${esc(full(P(x.i)))}</b><span>${esc(x.texte)}</span><i>${esc(x.effet)}</i></span></button>`).join('')}</div>`;
      bas = `<button class="btn" data-a="coupe:donner">La passer à ${esc(P(choix34).l)}</button>`;
    } else {
      haut = `<small class="sur34">Le lendemain</small><h1 id="cp34-t" class="pt" tabindex="-1" autofocus>La ville est à toi</h1>`;
      corps = `<p class="cit34">${esc(fait.scene)}</p><h2>On te parle</h2><div class="msg34">${fait.mots.map(m => `<div><small>${esc(m[0])}</small><b>${esc(m[1])}</b><p>${esc(m[2])}</p></div>`).join('')}</div><h2>Ce que ça change</h2><div class="ch34 trois">${fait.tuiles.map(t => `<div><small>${t[0]}</small><b>${t[1] > 0 ? '+' : ''}${t[1]}</b></div>`).join('')}</div><p class="eff34"><b>${esc(P(fait.i).l)} · ${esc(fait.change[0])}</b> ${esc(fait.change[1])}</p>`;
      bas = '<button class="btn" data-a="coupe:gala">Soirée des trophées</button>';
    }
    d.style.setProperty('--a', c.c1);
    d.innerHTML = `<button class="x" data-a="coupe:fermer" aria-label="Fermer">×</button><div class="fond34" aria-hidden="true">${crest(c, 430)}</div>${etape34 === 1 ? confettis() : ''}<div class="dedans34"><header>${haut}</header>${corps}</div><div class="bas34">${bas}</div>`;
    if (!d.open) d.showModal(); d.querySelector('.dedans34').scrollTop = 0;
  }
  const act34 = (v, i) => {
    if (v === 'fermer') { $('coupe34').close(); return draw(); }
    if (v === 'gala') { $('coupe34').close(); return draw(1); }
    if (v === 'ouvrir') etape34 = 1; else if (v === 'aqui') etape34 = 2; else if (v === 'fin') etape34 = 3;
    else if (v === 'choix') { choix34 = +i; const y = $('coupe34').querySelector('.dedans34').scrollTop; soiree34(); $('coupe34').querySelector('.dedans34').scrollTop = y; return $('coupe34').querySelector('[aria-pressed=true]')?.focus({ preventScroll: true }); }
    else if (v === 'donner') { if (!Coupe.remettre(S, choix34)) return; etape34 = 3; save(); }
    soiree34();
  };
  // Fond aux couleurs d'un club, avec son abréviation en filigrane
  const bande = (t, plus = '') => `class="bande ${plus}" style="--eqc:${T(t).c1}" data-ab="${esc(T(t).ab)}"`;
  const serie = s => `<div style="margin-bottom:18px"><div class="lab" style="color:var(--ink);font-weight:600;font-size:16px"><span>${tm(T(s.a), 1)} ${s.w[0]}</span><span>${s.w[1]} ${tm(T(s.b), 1)}</span></div><ul class="ls">${s.g.map((b, i) => `<li ${bande(b.h)}><span class="g">Match ${i + 1}</span><button class="lk" data-a="box:p:${S.po.flat().indexOf(s)}:${i}">${T(b.a).ab} ${b.s[1]}, ${T(b.h).ab} ${b.s[0]}${b.x ? ' (P)' : ''}</button></li>`).join('') || '<li>La série commence.</li>'}</ul></div>`;

  // Les anciens onglets sont devenus des vues : les liens d'avant y mènent encore
  const ANCIENS28 = { ferme: ['eff', () => { mvt = 'ecole'; }], bles: ['eff', () => { mvt = 'bles'; }], dispo: ['ech', () => { vueEch = 'bloc'; }], bal: ['lib', () => { vueLib = 'bal'; }] };
  let vueEch = 'table';
  function versEquipe(v) {
    mvt = 'pro'; vueEch = 'table'; vueLib = 'libres'; vueCtr = 'an'; armeMvt = null;
    const x = ANCIENS28[v]; sub.equipe = x ? x[0] : v; x?.[1]();
  }
  const nbBal28 = () => (S.bal || []).filter(b => P(b.i).t === b.de).length;
  function equipe() {
    if (ANCIENS28[sub.equipe]) versEquipe(sub.equipe);
    const a = k => Niveaux.delegue(S, k), cache = { tact: a('tac'), vest: a('ves'), ent: a('per'), dep: a('rep'), esp: a('rep') && a('eco'), histo: Niveaux.simple(S) };
    if (cache[sub.equipe]) sub.equipe = 'trios';
    const groupes = [['Alignement', [['trios', 'Lignes'], ['tact', 'Tactique'], ['eff', 'Effectif'], ['vest', 'Vestiaire'], ['ent', S.pers ? 'Personnel' : 'Entraîneur']]],
      ['Transactions', [['ech', `Échanges${nbOffres() ? ` (${nbOffres()})` : ''}`], ['lib', `Agents libres${nbBal28() ? `&nbsp;(${nbBal28()})` : ''}`], ['ctr', 'Contrats'], ['histo', 'Historique']]],
      ['Relève', [['esp', 'Plan de relève'], ['dep', 'Dépistage']]]].map(([n, l]) => [n, l.filter(x => !cache[x[0]])]).filter(g => g[1].length);
    const actif = groupes.find(g => g[1].some(x => x[0] === sub.equipe)) || groupes[0];
    return `<div class="groupes">${groupes.map(g => `<button data-a="sub:equipe:${g[1][0][0]}" aria-pressed="${g === actif}">${g[0]}${g[0] === 'Transactions' && nbOffres() ? `<span class="badge">${nbOffres()}</span>` : ''}</button>`).join('')}</div>` + subs('equipe', actif[1]) + { trios: lignes, tact, eff, vest, ent, ctr, dep, esp, lib, ech, histo: historique }[sub.equipe]();
  }
  function bal() {
    const l = (S.bal || []).filter(b => P(b.i).t === b.de);
    return `<div class="tq28"><h2>Au ballottage <span class="mut">${l.length}</span></h2>${aide28('bal', 'le ballottage')}</div>${l.length ? parPoste(l, n => `<h3 class="grp9"><span>${n}</span></h3>`, b => { const p = P(b.i), n = b.jour + Gestion.DUREE - S.d; return `<ul class="dll bal23"><li ${fond(b.de)}><b class="cote9">${E.ovr(p)}${fleche(p)}</b><div>${lk(p)}<small>${poste52(p)} · ${p.age} ans · ${esc(T(b.de).city)}</small><small>${M$(Contrats.coup(p))} · ${ans(p.k.an)}</small><small class="${n <= 1 ? 'neg' : ''}">${n <= 1 ? 'Dernière chance' : `Encore ${n} jours`}</small></div><button class="btn ${b.reclame === S.me ? 'alt' : ''}" data-a="reclamer:${p.i}">${b.reclame === S.me ? 'Annuler' : 'Réclamer'}</button></li></ul>`; }, b => P(b.i)) : '<p>Personne au ballottage pour le moment.</p>'}`;
  }
  // Les séries sont finies : le plafond ne compte plus avant le prochain camp
  const finie38 = () => S.ph === 'done' || S.ph === 'repechage';
  // Liste des blessés à long terme, sur le Bureau et dans la fiche
  function longTerme() {
    const a = Gestion.admissibles(S), l = Gestion.liste(S);
    if (finie38()) return '';
    if (!a.length && !l.some(p => !p.inj)) return '';
    return `<div class="offre lt9"><p><b>Liste des blessés à long terme</b></p>${a.map(p => `<p>${lk(p)} est absent ${E.duree(p.inj)}. Le placer libère ${M$(Contrats.soulage(S, p))}${Contrats.saisonFinie(S, p) ? ', mais sa saison est finie' : ''}. <button class="btn" data-a="ltir:${p.i}">Placer sur la liste</button></p>`).join('')}${l.filter(p => !p.inj).map(p => `<p>${lk(p)} est rétabli. ${Gestion.manque(S, p) ? `Il te manque ${M$(Gestion.manque(S, p))} sous le plafond pour l’activer.` : 'Tu as la place pour l’activer.'} <button class="btn" data-a="activer:${p.i}">Activer</button></p>`).join('')}</div>`;
  }
  // Tous les blessés au même endroit, avec la liste à long terme à un toucher
  function bles() {
    const club = E.roster(S, S.me), l = club.filter(p => p.inj || p.ltir || p.ir || p.joue).sort((a, b) => b.inj - a.inj), ecole = S.P.filter(p => p.t === -4 && p.ferme === S.me && p.inj).sort((a, b) => b.inj - a.inj);
    const choix = p => Gestion.soins(S, p).length ? `<button class="btn alt" data-a="soins:${p.i}">Soins</button>` : p.inj && p.iw.startsWith('commotion') ? '<span class="mut">Protocole des commotions : aucun raccourci.</span>' : '';
    const geste = p => p.joue && !p.inj ? '' : p.ir && !p.inj && !p.ltir ? '<span class="mut">Rétabli · envoie ou échange quelqu’un pour lui faire une place</span>' : p.ltir ? (p.ltirS ? '<span class="mut">Saison terminée · de retour au prochain camp</span>' : p.inj ? '<span class="mut">Sur la liste à long terme</span>' : Gestion.manque(S, p) ? `<span class="mut">Rétabli · il manque ${M$(Gestion.manque(S, p))} pour l’activer</span>` : `<button class="btn" data-a="activer:${p.i}">Activer</button>`)
      : p.inj >= Contrats.LTIR_JOURS ? `<button class="btn" data-a="ltir:${p.i}">Libérer son salaire</button>` : Contrats.surListe(p) ? '<span class="mut">Liste des blessés · sa place est libre, son salaire compte</span>' : `<span class="mut">Moins de ${Contrats.IR_JOURS} jours : il garde sa place dans les ${Contrats.MAX_EFFECTIF}</span>`;
    const BILANS = { avance: ['Très bonne réponse aux traitements.', 'La guérison va plus vite que prévu.', 'Il a repris le patin plus tôt qu’espéré.', 'Les derniers examens sont excellents.'], temps: ['La réadaptation suit le plan.', 'Rien à signaler, on continue.', 'La force revient au rythme attendu.', 'Les examens sont conformes.'], retard: ['L’enflure persiste.', 'La douleur revient à l’effort.', 'La mobilité tarde à revenir.', 'On ralentit le programme par prudence.'] };
    const bilan = p => {
      const d = p.bil?.d || 0, k = d < 0 ? 'avance' : d > 0 ? 'retard' : 'temps', fait = p.iq === p.iw ? p.ifait || 0 : 0, pc = Math.round(100 * fait / (fait + p.inj));
      const mot = !p.bil ? 'Premier bilan dans quelques jours.' : `${BILANS[k][p.bil.v]}${d ? ` ${d < 0 ? `On gagne environ ${E.duree(-d)}` : `Il faut ajouter environ ${E.duree(d)}`}.` : ''}`;
      return `<div class="bil9 ${k}"><p><b>${{ avance: 'En avance', temps: 'Dans les temps', retard: 'Retard' }[k]}</b><span class="mut">${pc} %</span></p><div class="jauge9"><i style="width:${pc}%"></i></div><small class="mut">${doc25()} : ${mot}</small></div>`;
    };
    const carte = (p, bouton) => `<li class="blesse"><div><span>${lk(p)} <span class="mut">${p.p} · cote ${E.ovr(p)}</span></span><span class="${p.inj || p.joue ? 'neg' : 'mut'}">${p.inj ? `${esc(p.iw)} · ${p.rt?.hors ? 'aucun retour prévu' : `encore ${E.duree(p.inj)}`}` : p.joue ? `Joue diminué : ${esc(p.joue.iw)}, encore ${E.duree(Math.max(1, p.joue.j))}` : 'Rétabli'}</span>${p.inj ? bilan(p) : ''}${p.t === S.me && p.inj >= Contrats.LTIR_JOURS && !p.ltir ? `<small class="mut">Sur la liste à long terme, il libère ${M$(Contrats.soulage(S, p))}${Contrats.saisonFinie(S, p) ? ', mais il revient seulement au prochain camp' : ''}.</small>` : ''}</div>${bouton ? `<div class="act23">${bouton}</div>` : ''}</li>`;
    return `<div class="tq28">${Gestion.absents(S).length ? '<button class="btn" data-a="releve">Remplacer les absents</button>' : `<h2>Dans ta formation <span class="mut">${l.length}</span></h2>`}${aide28('bles', 'joueurs blessés')}</div>${l.length ? `<ul class="blesses">${l.map(p => carte(p, choix(p) + geste(p))).join('')}</ul>` : '<p>Aucun blessé dans ta formation.</p>'}${ecole.length ? `<h2>Au club-école</h2><ul class="blesses">${ecole.map(p => carte(p, '')).join('')}</ul>` : ''}`;
  }
  // Sous une réponse : à qui elle plaît (vert) et à qui elle déplaît (rouge)
  const indice9 = x => !x ? '' : `<small class="ind9">${[x.plus && `<b>${esc(x.plus)}</b>`, x.moins && `<i>${esc(x.moins)}</i>`, x.gage && `<u>${esc(x.gage)}</u>`, x.note && `<s>${esc(x.note)}</s>`].filter(Boolean).join('') || '<s>Aucun effet</s>'}</small>`;
  // Le dossier d'appel d'une suspension : les chances en chiffres, et ce qui pèse dans la balance
  function cause9(p) {
    const c = Discipline.cause(S, p); if (!c) return '';
    const col = c.pct >= 50 ? 'bas' : c.pct >= 30 ? 'moy' : 'haut', li = (l, k, t) => l.length ? `<div class="${k}"><b>${t}</b>${l.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : '';
    return `<div class="cause9"><p class="opl9"><b>Chances de gagner l’appel</b><strong class="opr9 ${col}">${c.pct} %</strong></p><span class="opb9"><i style="width:${c.pct}%"></i></span><div class="pc9">${li(c.pour, 'p', 'Pour toi')}${li(c.contre, 'c', 'Contre toi')}</div><p><b>Si tu gagnes.</b> ${esc(c.gain)}.</p><p><b>Si tu perds.</b> ${esc(c.perte)}.</p></div>`;
  }
  // Le choix de soins : la date de retour, le risque et l'avis de la médecin, puis une confirmation
  function montrerSoins(i, cle) {
    const p = P(i), l = Gestion.soins(S, p), avis = Gestion.conseilMedical(S, p);
    if (!l.length) return;
    cle = l.some(x => x.cle === cle) ? cle : avis.cle;
    const long = { day: 'numeric', month: 'long' }, quand = j => day(E.auj(S) + j, long), maxi = Math.max(...l.map(x => x.max), 1);
    const LE = { repos: 'le repos', operation: 'l’opération', readaptation: 'la réadaptation', specialiste: 'le spécialiste', jouer: 'son retour au jeu', precipiter: 'son retour au jeu' };
    const sur = r => r >= .4 && r < .5 ? 'presque 1 chance sur 2' : r >= .5 && r < .56 ? '1 chance sur 2' : r >= .56 ? `${Math.round(r * 10)} chances sur 10` : `1 chance sur ${Math.round(1 / r)}`;
    const risque = x => !x.risque ? ['bas', 'Aucun risque de rechute'] : x.aggrave ? ['haut', `S’aggrave : ${sur(x.risque)}. Il raterait 2 à 5 semaines.`] : x.risque <= .03 ? ['bas', 'Rechute : presque aucune'] : [x.risque < .1 ? 'bas' : x.risque < .25 ? 'moy' : 'haut', `Rechute : ${sur(x.risque)}`];
    const carte = x => {
      const [c, r] = risque(x), pct = v => Math.round(v / maxi * 100), dispo = !x.max;
      const date = dispo ? 'Tout de suite' : x.min === x.max ? quand(x.max) : `${day(E.auj(S) + x.min)} au ${day(E.auj(S) + x.max)}`;
      const g = dispo ? `Diminué pendant ${E.duree(x.duree)}` : x.cle === 'specialiste' ? 'Il refait le diagnostic' : E.duree(x.max);
      return `<button class="op9" data-a="soinvu:${i}:${x.cle}" aria-pressed="${x.cle === cle}"><span class="opl9"><b>${x.nom}</b><strong>${date}</strong></span><span class="opl9 mut"><span>${g}</span><span>${dispo ? 'Disponible' : x.min === x.max ? 'Retour prévu' : 'Retour possible'}</span></span>${dispo ? '' : `<span class="opb9"><i style="width:${pct(x.min)}%"></i>${x.max > x.min ? `<u style="left:${pct(x.min)}%;width:${pct(x.max) - pct(x.min)}%"></u>` : ''}</span>`}<span class="opr9 ${c}">${r}</span></button>`;
    };
    fenetre(l.some(x => x.aggrave) ? `${esc(p.l)} joue ou se repose ?` : `Comment soigner ${esc(p.l)} ?`, `<p class="opi9"><b class="neg">${esc(p.iw.charAt(0).toUpperCase() + p.iw.slice(1))}</b><br>Avec du repos, il revient vers le ${quand(p.inj)}.</p>
      <div class="avis9"><b>${doc25()} recommande ${LE[avis.cle]}</b><p>« ${esc(avis.texte)} »</p></div>${l.map(carte).join('')}<button class="btn large-plein" data-a="soin:${i}:${cle}">Confirmer ${LE[cle]}</button>`);
  }
  // Pastilles de relation sur chaque nom, et résumé sous chaque trio (duos actifs, rivaux sur la glace)
  const cle9 = (a, b) => a < b ? `${a}-${b}` : `${b}-${a}`;
  // Ponts de couleur entre deux tuiles voisines : doré pour un duo, rouge pour un rival (le rival l'emporte)
  const ponts9 = (ids, k2) => { let out = ''; for (let j = 0; j < ids.length - 1; j++) { const r = S.liens?.[cle9(ids[j], ids[j + 1])]; if (!r) continue; const c = r.h >= 30 ? 'riv9' : r.f >= 40 ? 'duo9' : ''; if (!c) continue; const x = k2 ? 'calc((100% - 6px) / 2 + 3px - 7px)' : `calc((100% - 12px) / 3 * ${j + 1} + 6px * ${j} + 3px - 7px)`; out += `<i class="pont9 ${c}" style="left:${x}"></i>`; } return out; };
  /* ---------- La chimie d'une unité : un mot sur la ligne, le détail au toucher ---------- */
  const COUL28 = { excellente: '#5fb98a', bonne: '#5fb98a', moyenne: '#d6a549', faible: '#e0606a' };
  const chim28 = (u, ou) => { const mot = Vestiaire.motChimie(Vestiaire.chimie(S, u)); return `<button class="ch28" data-a="chimie:${ou}" style="--k:${COUL28[mot]}">Chimie <b>${mot}</b></button>`; };
  const nomUnite = (g, k) => `${k + 1}${k ? 'e' : g === 'F' ? 'er' : 're'} ${g === 'F' ? 'trio' : 'paire'}`;
  const pc28 = x => `${x > 0 ? '+' : ''}${dec(x, 1)} %`.replace('-', '−');
  const unites28 = () => [...me().L.F.map((u, k) => ['F', k, u]), ...me().L.D.map((u, k) => ['D', k, u])];
  const chimAvant = () => new Map(unites28().map(([g, k, u]) => [g + k, Vestiaire.chimie(S, u)]));
  // Après un déplacement : ce que ça change, si un mot change
  function chimApres(av) {
    const l = unites28().map(([g, k, u]) => [nomUnite(g, k), Vestiaire.motChimie(av.get(g + k)), Vestiaire.motChimie(Vestiaire.chimie(S, u))]).filter(([, a, b]) => a !== b);
    if (l.length) toast(l.slice(0, 2).map(([n, a, b]) => `${n} : chimie ${a} → ${b}`).join('. ') + '.');
  }
  function chimie28(g, k) {
    const u = me().L[g][k], x = Vestiaire.detailChimie(S, u), nf = i => esc(P(i).l), n = v => dec(v, v % 1 ? 1 : 0), li = (v, t, s) => li25(v > .04 ? 1 : v < -.04 ? -1 : 0, t, s, pc28(v)), et = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l.at(-1)}` : l[0], elan = x.effet > .04 ? 'montent' : 'baissent';
    const pareil = x.sortie.every(s => s.mot === x.sortie[0].mot), sort = (qui, s) => li25(s.mot === 'faible' ? -1 : s.mot === 'moyenne' ? 0 : 1, qui, `${s.reste.length < 2 ? 'La paire repart de zéro.' : s.matchs ? (pareil ? 'Les deux autres gardent leurs matchs ensemble.' : `Les deux autres gardent ${n(Math.floor(s.matchs))} match${s.matchs >= 2 ? 's' : ''} ensemble.`) : 'Les deux autres n’ont presque pas joué ensemble.'} Avec un nouveau, la chimie serait ${s.mot}.`);
    // Les liens : ceux de l'unité, puis les bons partenaires ailleurs dans le club
    const club = new Set(E.roster(S, S.me).map(p => p.i)), liens = [];
    u.forEach((a, m) => u.slice(m + 1).forEach(b => { const r = S.liens?.[cle9(a, b)], q = `${lk(P(a), nf(a))} et ${lk(P(b), nf(b))}`; if (r?.h >= 30) liens.push(li25(-1, q, 'Rivaux : ils ne s’endurent pas, et l’ambiance du club en souffre.')); else if (r?.f >= 40) liens.push(li25(1, q, 'Duo : ils jouent bien ensemble.', '+1 %')); }));
    const ailleurs = u.flatMap(i => E.liens(S, i).filter(l => l.duo && !l.riv && club.has(l.j) && !u.includes(l.j)).map(l => li25(0, `${lk(P(i), nf(i))} et ${lk(P(l.j), nf(l.j))}`, 'Un duo que tu as séparé. Ensemble, ils jouent un peu mieux.')));
    const temps = g === 'F' ? { top: [35, 31, 20, 14], eq: [30, 27, 24, 19], roll: [26, 25, 25, 24] }[me().T.use][k] : 0;
    fenetre(`Chimie, ${nomUnite(g, k)}`, `<div class="ch9"><div class="tete28" style="--k:${COUL28[x.mot]};--v:${x.v}%"><span>${et(u.map(nf))}${temps ? `<small>${temps} % du temps de jeu</small>` : ''}</span><b>${x.mot}</b><i></i></div>
      <p class="mut">${Math.abs(x.effet) < .05 ? 'La chimie ne change rien à leurs habiletés pour l’instant.' : `Leurs habiletés ${elan} de ${dec(Math.abs(x.effet), 1)} % sur la glace.`}</p>
      <h2>D’où ça vient</h2><ul class="rx9">${li(x.parts.depart, 'Départ', 'Des joueurs qui ne se connaissent pas perdent un peu.')}${li(x.parts.matchs, 'Matchs ensemble', `${Math.round(x.matchs)} sur 20. ${u.length > 2 ? 'Les deux plus habitués comptent plus.' : 'À 20, c’est le maximum.'}`)}${li(x.parts.moral, 'Leur moral', `${Math.round(x.moral)} en moyenne. Au-dessus de 70, ça aide.`)}${li(x.parts.ambiance, 'Ambiance du club', 'Les duos aident, les rivaux nuisent.')}</ul>
      ${liens.length ? `<h2>Leurs relations</h2><ul class="rx9">${liens.join('')}</ul>` : ''}${ailleurs.length ? `<h2>Bons partenaires ailleurs</h2><ul class="rx9">${ailleurs.join('')}</ul>` : ''}
      <h2>Si tu changes quelqu’un</h2><ul class="rx9">${pareil ? sort('N’importe qui sort', x.sortie[0]) : x.sortie.map(s => sort(`${nf(s.i)} sort`, s)).join('')}</ul>
      ${x.matchs < 19.5 ? `<h2>Pour la faire monter</h2><ul class="rx9">${li25(1, 'Garde-les ensemble', `Encore ${Math.ceil(20 - x.matchs)} match${Math.ceil(20 - x.matchs) > 1 ? 's' : ''}${x.plein === x.mot ? ' pour atteindre le maximum' : ` et la chimie serait ${x.plein}`}. Les pratiques « Chimie des trios » vont plus vite.`)}</ul>` : ''}</div>`);
  }
  // La main du joueur : affichée là où elle compte, chez les défenseurs et en avantage numérique
  // Un défenseur a son côté dans son poste, comme un ailier : DG pour un gaucher, DD pour un droitier
  const poste52 = p => p.p === 'D' ? 'D' + E.MAIN(p) : E.postes(p);
  const main45 = p => E.MAIN(p) === 'G' ? 'gaucher' : 'droitier', cote45 = l => { const a = l.map(P).filter(p => p.p !== 'D'); return E.unCote(S, l) ? E.MAIN(a[0]) === 'G' ? 'Avants tous gauchers' : 'Avants tous droitiers' : 'Danger des deux côtés'; };
  const slot = (i, s, where, note) => { const p = P(i), f = s === '*' ? 1 : E.fit(p, s); return `<button class="slot" data-a="slot:${where}" data-drag="${where}" data-p="${i}"><b class="${p.l.length > 9 ? 'long' : ''}">${esc(p.l)}</b><em>${E.ovr(p)}${fleche(p)}${Vestiaire.lettre(S, i) ? `<sup class="lettre9">${Vestiaire.lettre(S, i)}</sup>` : ''}</em><span>${poste52(p)}${where.startsWith('PP') && p.p !== 'D' ? ` · ${main45(p)}` : ''}${note ? ' · ' + note : ''}</span>${p.inj ? '<small class="forme">Hors de combat</small>' : p.joue ? '<small class="forme">Diminué</small>' : p.grippe ? '<small class="forme">Grippe</small>' : p.c < 80 ? `<small class="forme">Forme ${Math.round(p.c)} %</small>` : ''}<div class="bar" title="Forme physique" ${p.inj || p.c < 80 ? '' : 'hidden'}><i class="${p.c < 65 ? 'lo' : p.c < 80 ? 'moy' : ''}" style="width:${p.inj ? 0 : Math.round(p.c)}%"></i></div>${p.inj ? `<span class="bad">Blessé ${p.inj} j</span>` : p.sus ? `<span class="bad">Suspendu ${p.sus} m</span>` : f < .95 ? '<span class="bad">Hors position</span>' : where[0] === 'D' && E.malPlace(p, +where.split(':')[2]) ? '<span class="cote45">Mauvais côté</span>' : ''}</button>`; };
  const cote = a => Math.round(a.map(i => E.ovr(P(i))).reduce((x, y) => x + y, 0) / a.length);
  const tools = () => `<div class="row outils9" style="margin:10px 0 16px">${Gestion.absents(S).length ? `<button class="btn" data-a="releve">Remplacer les absents</button>` : ''}${Gestion.revenus(S) ? `<button class="btn" data-a="retablir">Remettre l’alignement d’avant</button>` : ''}<button class="btn" data-a="auto">Alignement automatique</button><button class="btn alt" data-a="undo">Annuler</button></div>`;
  function barre21() {
    const n = Gestion.absents(S).length, l = [n && ['releve', `Absents (${n})`], Gestion.revenus(S) && ['retablir', 'Rétablir'], ['auto', 'Auto'], ['undo', 'Annuler']].filter(Boolean);
    return `<div class="barre21 n${l.length}">${l.map(([a, t], i) => `<button class="btn ${i ? 'alt' : ''}" data-a="${a}">${t}</button>`).join('')}</div>`;
  }
  // Les trios et les unités spéciales : un seul onglet, un filtre pour passer de l'un à l'autre
  let vueLignes = 'trios';
  // Sur téléphone au nouveau style, la page Lignes montre un groupe à la fois
  let groupeTel = 'att';
  const ecranCourt = () => !large.matches && nouveauTel();
  // Plafond des séries : seuls les 20 en uniforme comptent
  function plafSeries() {
    if (S.ph !== 'playoffs' || lg || !E.serieDe(S, S.me)) return '';
    // Les absents sont déjà remplacés dans l'alignement du soir
    const uni = x => [...x.F.flat(), ...x.D.flat(), ...x.G], dans = uni(E.gameLines(S, S.me, false)).filter(i => !P(i).inj && !(P(i).sus > 0)), x = Contrats.series(S, S.me, dans), soir = E.gameLines(S, S.me), sort = x.trop ? dans.filter(i => !uni(soir).includes(i)) : [];
    return `<div class="cap26 ${x.trop ? 'trop' : ''}"><small>Plafond des séries</small><b>${M$(x.total)} sur ${M$(x.plaf)}</b><span>${x.trop ? `${M$(x.trop)} de trop.${sort.length ? ` ${sort.map(i => nm(P(i))).join(', ')} ${sort.length > 1 ? 'resteraient' : 'resterait'} dans les gradins.` : ''}` : 'Seuls les 20 joueurs en uniforme comptent.'}</span>${x.trop ? '<div class="row"><button class="btn" data-a="plafser">Ajuster l’alignement</button></div>' : ''}</div>`;
  }
  const lignesTel = () => {
    const adj = Niveaux.delegue(S, 'tac'), vue = vueLignes === 'spe' && !adj ? 'spe' : groupeTel;
    const o = E.teamOvr(S, S.me);
    // La cote du groupe est dans son onglet : pas besoin de la répéter dans un titre dessous
    const onglets = `<div class="sub groupes-tel">${[['att', 'Attaque', o.f], ['def', 'Défense', o.d], ['gar', 'Gardiens', o.g], ...(adj ? [] : [['spe', 'Spéciales']])].map(([k, n, c]) => `<button data-a="groupe:${k}" aria-pressed="${vue === k}"${c ? ` aria-label="${n}, cote ${Math.round(c)}"` : ''}><span>${n}</span>${c ? `<b>${Math.round(c)}</b>` : ''}</button>`).join('')}</div>`;
    // Sur téléphone, les actions restent en bas, près du pouce
    return plafSeries() + (vue === 'spe' ? onglets + spe() : onglets + trios() + barre21());
  };
  const lignes = () => ecranCourt() ? lignesTel() : Niveaux.delegue(S, 'tac') ? plafSeries() + trios() : `${plafSeries()}<div class="filtre9" role="group" aria-label="Afficher">${[['trios', 'Trios et paires'], ['spe', 'Unités spéciales']].map(([k, n]) => `<button data-a="vuelignes:${k}" aria-pressed="${vueLignes === k}">${n}</button>`).join('')}</div>${vueLignes === 'spe' ? spe() : trios()}`;
  function trios() {
    const L = me().L, o = E.teamOvr(S, S.me), u = { top: [35, 31, 20, 14], eq: [30, 27, 24, 19], roll: [26, 25, 25, 24] }[me().T.use], dr = new Set([...L.F.flat(), ...L.D.flat(), ...L.G]), out = E.roster(S, S.me).filter(p => !dr.has(p.i));
    const court = ecranCourt(), haut = court ? '' : tools();
    return `${haut}
    ${court ? '' : '<p class="legende9"><i class="pont9 duo9"></i>Duo<i class="pont9 riv9"></i>Rival <span>· les traits relient deux joueurs voisins</span></p>'}
    <div class="cols${large.matches ? ' trois47' : ''}" data-groupe="${ecranCourt() ? groupeTel : ''}"><section class="att9">${court ? '' : `<h2 style="margin-top:6px">Attaque <span class="mut">cote ${Math.round(o.f)}</span></h2>`}${L.F.map((l, k) => `<div class="lab"><span>${k + 1}${k ? 'e' : 'er'} trio, ${u[k]} %${court ? '' : ' du temps'}</span>${chim28(l, `F:${k}`)}<span>cote ${cote(l)}</span></div><div class="trio">${l.map((i, j) => slot(i, ['AG', 'C', 'AD'][j], `F:${k}:${j}`)).join('')}${ponts9(l)}</div>`).join('')}</section>
    <section class="def9">${court ? '' : `<h2 style="margin-top:6px">Défense <span class="mut">cote ${Math.round(o.d)}</span></h2>`}${L.D.map((l, k) => `<div class="lab"><span>${k + 1}${k ? 'e' : 're'} paire</span>${chim28(l, `D:${k}`)}<span>cote ${cote(l)}</span></div><div class="trio k2">${l.map((i, j) => slot(i, 'D', `D:${k}:${j}`)).join('')}${ponts9(l, true)}</div>`).join('')}
    ${ecranCourt() ? '</section><section class="gar9">' : large.matches ? '</section><section class="gar9"><h2 style="margin-top:6px">Gardiens</h2>' : '<h2>Gardiens</h2>'}<div class="trio k2">${L.G.map((i, j) => slot(i, 'G', `G:0:${j}`, j ? 'adjoint' : 'partant')).join('')}</div>${L.G.map(P).filter(g => g?.ds >= 4).map(g => `<p class="neg">${esc(g.l)} : ${g.ds} départs de suite. ${me().T.g === 'one' ? 'La fatigue va lui coûter des buts.' : 'Il soufflera au prochain match.'}</p>`).join('')}
    ${ecranCourt() ? '</section><section class="reserv21">' : ''}<h2>Réservistes</h2><ul class="ls">${out.map(p => `<li class="res" data-p="${p.i}">${lk(p)}<span class="mut">${poste52(p)} · ${E.ovr(p)}${p.inj ? ` · blessé ${p.inj} j` : ''}</span></li>`).join('')}</ul></section></div>`;
  }
  function spe() {
    const L = me().L, d = new Set([...L.F.flat(), ...L.D.flat()]);
    return `<p>Seuls les joueurs habillés peuvent servir. En avantage numérique, la passe et le tir comptent le plus. En désavantage, c'est le jeu défensif et le blocage. Mélange gauchers et droitiers à l’avant : une unité d’un seul côté marque moins.</p>${ecranCourt() ? barre21() : tools()}<div class="cols"><section><h2 style="margin-top:6px">Avantage numérique</h2>${L.PP.map((l, k) => `<div class="lab"><span>${k + 1}${k ? 'e' : 're'} unité, ${k ? 40 : 60} %</span><span class="${E.unCote(S, l) ? 'cote45' : 'mut'}">${cote45(l)}</span></div><div class="trio">${l.map((i, j) => slot(i, '*', `PP:${k}:${j}`, d.has(i) ? '' : 'non habillé')).join('')}</div>`).join('')}</section><section><h2 style="margin-top:6px">Désavantage numérique</h2>${L.PK.map((l, k) => `<div class="lab"><span>${k + 1}${k ? 'e' : 're'} unité, ${k ? 45 : 55} %</span></div><div class="trio k2">${l.map((i, j) => slot(i, '*', `PK:${k}:${j}`, d.has(i) ? '' : 'non habillé')).join('')}</div>`).join('')}<h2>Tirs de barrage</h2><p class="mut">Ils tirent dans cet ordre.</p><div class="trio">${E.tireurs(S, S.me).map((i, j) => slot(i, '*', `SO:0:${j}`, d.has(i) ? `${j + 1}${j ? 'e' : 'er'} tireur` : 'non habillé')).join('')}</div><h2>Sixième patineur</h2><div class="lab"><span>Qui embarque quand tu retires ton gardien, en ordre de priorité</span></div><div class="trio">${E.sixiemes(S, S.me).map((i, j) => slot(i, '*', `SX:0:${j}`, d.has(i) ? `priorité ${j + 1}` : 'non habillé')).join('')}</div></section></div>`;
  }
  // La flèche à côté d'une cote qui a bougé à la dernière révision
  const fleche = p => { const y = S.evol?.an === S.yr && S.evol.l.find(y => y.i === p.i); return y ? `<sup class="${y.apres > y.avant ? 'V' : 'neg'}" title="${y.avant} → ${y.apres}">${y.apres > y.avant ? '▲' : '▼'}</sup>` : ''; };
  // Au téléphone : une ligne par joueur, les mêmes groupes de colonnes que « Toutes mes statistiques »
  const rosterTel = t => { const a = E.roster(S, t); return `<h2>Patineurs</h2>${tableau('p', COLS_P, a.filter(p => p.p !== 'G'), 's')}<h2>Gardiens</h2>${tableau('g', COLS_G, a.filter(p => p.p === 'G'), 's')}`; };
  const rosterT = t => { if (!large.matches) return `<div data-tt="${t}">${rosterTel(t)}</div>`; const k = S.ph === 'season' ? 's' : 's', a = E.roster(S, t).sort((x, y) => E.raw(y) - E.raw(x)), sk = a.filter(p => p.p !== 'G'), g = a.filter(p => p.p === 'G'); return `<div class="scroll"><table><tr><th>Joueur</th><th>Pos</th><th>Cote</th><th>Pot.</th><th>PJ</th><th>B</th><th>A</th><th>PTS</th><th>+/-</th><th>PUN</th><th>TIR</th><th>MÉ</th><th>TG/PJ</th><th>Âge</th></tr>${sk.map(p => `<tr><td>${lk(p)}</td><td>${p.p}</td><td><b>${E.ovr(p)}</b>${fleche(p)}</td><td>${pot9(p)}</td><td>${p[k][0]}</td><td>${p[k][1]}</td><td>${p[k][2]}</td><td><b>${E.pts(p[k])}</b></td><td>${sg(p[k][3])}</td><td>${p[k][4]}</td><td>${p[k][5]}</td><td>${p[k][10]}</td><td>${p[k][0] ? mmss(p[k][14] / p[k][0]) : '-'}</td><td>${p.age}</td></tr>`).join('')}</table></div><h2>Gardiens</h2>${goalT(g)}`; };
  const goalT = (g, team) => team && !large.matches ? `<table class="meneurs gk23"><tr><th>Gardien</th><th>PJ</th><th>V</th><th>D</th><th>BL</th><th>MOY</th><th>% ARR</th></tr>${g.map((p, i) => `<tr class="${p.t === S.me ? 'me' : ''}" style="--eqc:${T(p.t).c1}"><td data-ab="${esc(T(p.t).ab)}">${i + 1}. ${lk(p)}<small>${esc(T(p.t).ab)} · cote ${E.ovr(p)}</small></td><td>${p.s[0]}</td><td>${p.s[1]}</td><td>${p.s[2] + p.s[3]}</td><td>${p.s[6]}</td><td>${p.s[0] ? dec(E.gaa(p.s)) : '-'}</td><td><b>${p.s[4] ? pct(E.sv(p.s)) : '-'}</b></td></tr>`).join('')}</table><p class="mut">D compte aussi les défaites en prolongation.</p>` : `<div class="scroll"><table><tr><th>Joueur</th>${team ? '<th>Éq.</th>' : ''}<th>Cote</th>${team ? '' : '<th>Pot.</th>'}<th>PJ</th><th>V</th><th>D</th><th>DP</th><th>MOY</th><th>% ARR</th><th>BL</th></tr>${g.map(p => `<tr class="${team && p.t === S.me ? 'me' : ''}"><td>${lk(p)}</td>${team ? `<td>${T(p.t).ab}</td>` : ''}<td>${E.ovr(p)}${fleche(p)}</td>${team ? '' : `<td>${pot9(p)}</td>`}<td>${p.s[0]}</td><td>${p.s[1]}</td><td>${p.s[2]}</td><td>${p.s[3]}</td><td>${p.s[0] ? dec(E.gaa(p.s)) : '-'}</td><td><b>${p.s[4] ? pct(E.sv(p.s)) : '-'}</b></td><td>${p.s[6]}</td></tr>`).join('')}</table></div>`;
  /* Monter et descendre sans ouvrir les fiches : la formation ou le club-école, rangés par position */
  const POSITIONS9 = [['F', 'Attaquants'], ['D', 'Défenseurs'], ['G', 'Gardiens']];
  let mvt = 'pro', armeMvt = null;
  function mouvements() {
    const pro = E.roster(S, S.me), ecole = Ferme.liste(S, S.me), max = Contrats.limiteEffectif(S) === Contrats.MAX_EFFECTIF ? `/${Contrats.MAX_EFFECTIF}` : '';
    const liste = mvt === 'pro' ? pro : ecole;
    const bouton = p => {
      if (mvt === 'ecole') return p.ato ? '' : `<button class="btn alt" data-a="rappeler:${p.i}">Monter</button>`;
      const non = Ferme.empeche(S, p.i);
      if (non) return '';
      return `<button class="btn ${armeMvt === p.i ? '' : 'alt'} desc9" data-a="descendre:${p.i}">${armeMvt === p.i ? 'Confirmer' : 'Descendre'}</button>`;
    };
    const ligne = p => {
      const non = mvt === 'pro' ? Ferme.empeche(S, p.i) : null;
      const note = p.inj ? `<b class="neg">blessé ${p.inj} j</b>` : p.ir && mvt === 'pro' ? '<b class="alerte9">rétabli, attend une place</b>' : p.papier && mvt === 'ecole' ? 'doit jouer un match ici' : non ? (p.k.cl === 'NMC' ? 'clause de non-mouvement' : 'ne peut pas descendre') : mvt === 'pro' && Ferme.ballottage(p) ? '' : mvt === 'pro' ? '<span class="libre22">descend sans risque</span>' : p.k.type === 'AHL' ? p.ato ? 'à l’essai jusqu’à l’été' : 'contrat de club-école' : '';
      return `<li><b class="cote9">${E.ovr(p)}${fleche(p)}</b><button class="corps" data-a="player:${p.i}"><span>${full(p)}</span><small>${poste52(p)} · ${p.age} ans${note ? ` · ${note}` : ''}</small></button>${bouton(p)}</li>`;
    };
    const hors = max ? pro.length - Contrats.places(S, S.me) : 0, quota = Ferme.rappels(S);
    const regles = [mvt === 'pro' && hors ? `${hors} blessé${hors > 1 ? 's' : ''} de 7 jours et plus ne compte${hors > 1 ? 'nt' : ''} pas dans les ${Contrats.MAX_EFFECTIF}.` : '', mvt === 'ecole' && quota ? `Rappels depuis la date limite : ${quota.faits} sur ${quota.max}. Encore avec le grand club : ${quota.ici} sur ${quota.maxIci}. Les urgences ne comptent pas.` : '', mvt === 'pro' && E.gel(S) ? 'Gel des Fêtes : aucun renvoi jusqu’au 28 décembre.' : ''].filter(Boolean).map(t => `<p class="mut">${t}</p>`).join('');
    const groupes = POSITIONS9.map(([c, n]) => {
      const l = liste.filter(p => E.cat(p) === c).sort((a, b) => E.ovr(b) - E.ovr(a)), sains = l.filter(p => !p.inj).length;
      return `<section><h3 class="grp9"><span>${n}</span><span>${l.length}${l.length - sains ? ` · ${sains} en santé` : ''}</span></h3><ul class="mv9">${l.map(ligne).join('')}</ul></section>`;
    }).join('');
    const nb = pro.filter(p => p.inj).length, onglet = (k, n, x) => `<button data-a="mvt:${k}" aria-pressed="${mvt === k}"><span>${n}</span> <span>${x}</span></button>`;
    const tete = `<div class="sub clubs9">${onglet('pro', 'Club pro', `${max ? Contrats.places(S, S.me) : pro.length}${max}`)}${onglet('ecole', 'École', `${ecole.length}/${Ferme.MAX}`)}${onglet('bles', 'Blessés', nb)}</div>`;
    return tete + (mvt === 'bles' ? bles() : `<div class="tq28"><button class="btn mvauto9" data-a="mouvauto">Mouvements automatiques</button>${aide28('eff', 'pro et club-école')}</div>${regles}<div class="eff38">${groupes}</div>`);
  }
  const eff = () => `${mouvements()}${mvt === 'bles' ? '' : mvt === 'ecole' ? ferme() : `${large.matches ? '<h2>Statistiques des patineurs</h2>' : ''}${rosterT(S.me)}`}`;

  const FIT = x => x > .5 ? ['Très bien adapté à ton équipe', 'V'] : x > .1 ? ['Convient à ton équipe', 'V'] : x > -.35 ? ['Correct pour ton équipe', 'P'] : ['Mal adapté à ton équipe', 'D'];
  /* ---------- Entraîneur ---------- */
  const PATIENCE = ['', 'Aucune patience avec les jeunes', 'Peu patient avec les jeunes', 'Juste avec les jeunes', 'Patient avec les jeunes', 'Développeur de jeunes'];
  const PATIENCE_F = ['', PATIENCE[1], 'Peu patiente avec les jeunes', PATIENCE[3], 'Patiente avec les jeunes', 'Développeuse de jeunes'], patience = k => (Entraineurs.femme(k) ? PATIENCE_F : PATIENCE)[k.patience];
  const systeme = k => [['Échec avant', E.TAC.fore.o[k.fore][0]], ['Attaque', E.TAC.style.o[k.style][0]], ['Mentalité', MENT[k.ment - 1]], ['Jeu physique', PHYS[k.phys - 1]]].map(([n, v]) => `<li><span class="mut">${n}</span><span>${v}</span></li>`).join('');
  let armeCoach = null;
  // La fiche d'habiletés d'un entraîneur : des barres sur 20, comme pour les joueurs
  const habCoach = k => { const n = Entraineurs.notes(k); return `<div class="habc9">${Entraineurs.HABILETES.map(([c, nom]) => `<div><span>${nom}</span><i><b style="width:${n[c] * 5}%;background:${n[c] >= 15 ? 'var(--ok)' : n[c] >= 11 ? 'var(--or)' : 'var(--red)'}"></b></i><em>${n[c]}</em></div>`).join('')}</div>`; };
  const vdp = f => `${f.w}-${f.l}-${f.o}`;
  const pctV = f => f.w + f.l + f.o ? `${Math.round((f.w * 2 + f.o) / ((f.w + f.l + f.o) * 2) * 100)} %` : '—';
  function ficheCoach(i) {
    const f = Entraineurs.fiche(S, i), c = f.carriere;
    if (!(c.w + c.l + c.o)) return '';
    return `<table class="fiche9"><tr><th></th><th>V-D-P</th><th>Pts %</th></tr><tr><td>Cette saison</td><td>${vdp(f.saison)}</td><td>${pctV(f.saison)}</td></tr><tr><td>Carrière dans ta partie</td><td>${vdp(c)}</td><td>${pctV(c)}</td></tr></table>${f.an ? `<p class="mut fiche9n">${f.an} saison${f.an > 1 ? 's' : ''} complétée${f.an > 1 ? 's' : ''}${f.coupes ? ` · ${f.coupes} Coupe${f.coupes > 1 ? 's' : ''}` : ''}</p>` : ''}`;
  }
  function entSeul() {
    const k = Entraineurs.coach(S), a = Entraineurs.accord(S), du = Entraineurs.du(S), ses = E.roster(S, S.me).map(p => [p, Relations.avecCoach(S, p)]).sort((x, y) => y[1].v - x[1].v), bons = ses.filter(x => x[1].ton > 0), froids = ses.filter(x => x[1].v <= 40).reverse();
    const rangs = l => `<ul class="rx9">${l.map(([p, x]) => `<li style="--k:${x.v >= 58 ? '#5fb98a' : x.ton < 0 ? '#e0606a' : 'var(--or)'}">${lk(p)}<em>${x.v}</em><small><b>${x.nom}.</b> ${esc(x.mot)}</small></li>`).join('')}</ul>`;
    return `<section class="affiche climat" style="--a:${me().c1};--b:${me().c1}" data-b1="${esc(me().ab)}"><div><small>${Entraineurs.titre(k)}</small><strong>${esc(k.nom)}</strong><span>${esc(k.mot)}</span></div><div class="chiffres"><div><b>${Entraineurs.cote(k)}</b><small>Cote</small></div><div><b>${a}/4</b><small>Accord avec ton plan</small></div><div><b>${k.patience}/5</b><small>Patience</small></div></div></section>
    ${habCoach(k)}
    ${ficheCoach(S.bancs[S.me])}
    <ul class="ls faits">${systeme(k)}<li><span class="mut">Avec les jeunes</span><span>${patience(k)}</span></li><li><span class="mut">Salaire</span><span>${M$(k.salaire)} par saison</span></li>${du ? `<li><span class="mut">Encore à payer aux anciens</span><span class="D">${M$(du)}</span></li>` : ''}${S.regain ? `<li><span class="mut">Regain après le changement</span><span class="V">encore ${S.regain} matchs</span></li>` : ''}</ul>
    <p class="mut">Quand ton plan suit son système, l’équipe joue mieux. À 0 sur 4, elle joue à contrecœur.</p>
    <div class="row"><button class="btn" data-a="systeme" ${a === 4 ? 'disabled' : ''}>Appliquer son système</button></div>
    <h2>Avec tes joueurs</h2><p class="mut">Un favori joue avec plus de confiance. Un joueur brouillé en donne moins et perd le moral. Le rôle, la forme et l’effort font bouger la relation.</p>${rangs([...(bons.length ? bons.slice(0, 4) : ses.slice(0, 3)), ...froids.slice(0, 5)])}${froids.length ? '' : '<p class="mut">Personne n’est en froid avec lui en ce moment.</p>'}
    <h2>Disponibles</h2><div class="humeurs">${Entraineurs.libres(S).sort((a, b) => Entraineurs.cote(Entraineurs.par(S, b)) - Entraineurs.cote(Entraineurs.par(S, a))).map(i => { const c = Entraineurs.par(S, i); return `<article class="humeur" style="--h:var(--or)"><div class="tete" data-ab="${c.patience}"><small>Cote ${Entraineurs.cote(c)} · ${M$(c.salaire)} par saison</small><strong>${esc(c.nom)}</strong></div>${habCoach(c)}${ficheCoach(i)}<p class="trait">${esc(c.mot)} ${patience(c)}.</p><ul class="ls faits sys22">${systeme(c)}</ul><footer><button class="btn ${armeCoach === i ? '' : 'alt'}" data-a="embaucher-coach:${i}">${armeCoach === i ? `Confirmer : congédier ${esc(k.nom)}` : 'Embaucher'}</button></footer></article>`; }).join('')}</div>`;
  }

  /* ---------- Le personnel ---------- */
  const Pe = Personnel, k$ = n => Math.abs(n) >= 1000 ? `${n < 0 ? '−' : ''}${(Math.abs(n) / 1000).toFixed(Math.abs(n) % 100 ? 2 : 1).replace('.', ',')}\u00a0M$` : `${n < 0 ? '−' : ''}${Math.abs(n)}\u00a0k$`;
  let vuePers = 'eq', groupeP = 'ent', posteP = '', ongletP = 'ap', offreP = null, renvoiP = null, armeP = null;
  const barre25 = (n, v, w = v) => `<div class="b25"><span>${n}</span><i><s style="width:${(v + w) / 2 * 5}%;background:${(v + w) / 2 >= 15 ? '#5fb98a' : (v + w) / 2 >= 11 ? 'var(--or)' : '#e0606a'}"></s></i><b>${v === w ? v : `${v}\u2011${w}`}</b></div>`;
  const barres25 = p => Pe.vues(S, p).map(([a, z], i) => barre25(Pe.METIERS[p.m].h[i], a, z)).join('');
  const li25 = (ton, n, t, e = '') => `<li style="--k:${ton > 0 ? '#5fb98a' : ton < 0 ? '#e0606a' : 'var(--or)'}"><b>${n}</b>${e ? `<em>${e}</em>` : ''}<small>${t}</small></li>`;
  const tete25 = (c, n, s) => `<div class="k26 t26"><em class="${c.length > 3 ? 'large' : ''}">${c}<small>cote</small></em><div><strong>${esc(n)}</strong><span>${s}</span></div></div>`;
  const tri25 = l => `<div class="o25 ${l.length === 2 ? 'd' : ''}">${l.map(([n, v, s, c]) => `<div><small>${n}</small><b class="${c || ''}">${v}</b>${s ? `<small>${s}</small>` : ''}</div>`).join('')}</div>`;
  const gang25 = l => `<ul class="rx9">${l.map(x => li25(x.ton, x.i != null ? lk(P(x.i)) : esc(x.nom), esc(x.mot))).join('')}</ul>`;
  const cote25 = c => { const t = `${c}`.replace(' à ', '\u2011'); return `<b class="c27 ${t.length > 3 ? 'large' : ''}">${t}<small>cote</small></b>`; };
  const duree25 = n => n === 1 ? '<small class="fin">dernière année</small>' : `<small>${ans(n)}</small>`;
  const seg25 = (v, l, a) => `<div class="s25" role="group">${l.map(([k, n]) => `<button data-a="${a}:${k}" aria-pressed="${v === k}">${n}</button>`).join('')}</div>`;
  const reste25 = n => `<div class="r25"><span>Il te resterait</span><b class="${n < 0 ? 'neg' : ''}">${k$(n)}</b></div>`;
  function budget25(reste, engage, total, postes, note = '') {
    return `<div class="h25 une38"><strong class="${reste < 0 ? 'neg' : ''}">${k$(Math.abs(reste))} <small>${reste < 0 ? 'de trop' : 'libres'}</small></strong><div class="g25" role="img" aria-label="${k$(engage)} engagés sur ${k$(total)}, ${postes}"><s style="width:${Math.min(100, engage / total * 100)}%"></s></div><span>sur ${k$(total)}</span>${note ? `<p class="n25">${note}</p>` : ''}</div>`;
  }
  const bandeauP = () => { const n = Pe.equipe(S).length + 1, du = Pe.du(S), at = Pe.reserve(S); return budget25(Pe.reste(S), Pe.engage(S), S.pers.bud, `${n} postes sur 9`, [du ? `Dont ${k$(du)} à d’anciens employés` : '', at ? `${k$(at)} en offres, réponse demain` : ''].filter(Boolean).join(' · ')); };
  function ent() {
    if (!S.pers) return entSeul();
    const c = Pe.contratCoach(S), k = Entraineurs.coach(S), att = Pe.attend(S);
    const tete = `${att ? `<div class="offre"><p><b>${esc(att.ville)} veut parler à ${esc(att.p.nom)}</b></p><p class="mut">Un poste d’entraîneur-chef. Sans réponse, il part.</p>${choixAtt(att)}</div>` : ''}${groupeP === 'dep' ? bandeauD() : bandeauP()}${seg25(vuePers, [['eq', 'Mon équipe'], ['lib', 'Agents libres']], 'persvue')}${groupes25()}`;
    if (groupeP === 'dep') return tete + depisteursP();
    if (vuePers === 'lib') return tete + libresP();
    const rang = (a, poste, nom, b, sal, an, cote) => `<li><button data-a="${a}"><div class="t25">${cote25(cote)}<div><small>${poste}</small><strong>${esc(nom)}</strong></div><em>${k$(sal)}${duree25(an)}</em></div>${b}</button></li>`;
    const n = Entraineurs.notes(k), tri = Entraineurs.HABILETES.map(([c, nom]) => [nom, n[c]]).sort((a, b) => b[1] - a[1]);
    const chef = rang(`chefp:${S.bancs[S.me]}`, S.pers.interim ? Entraineurs.femme(k) ? 'Entraîneuse-chef par intérim' : 'Entraîneur-chef par intérim' : Entraineurs.titre(k), k.nom, barre25(...tri[0]) + barre25(...tri.at(-1)), c.sal, c.an, Entraineurs.cote(k));
    const de = m => { const p = Pe.de(S, m), x = Pe.METIERS[m]; return p ? rang(`staff:${p.id}`, x.n, p.nom, barres25(p), p.sal, p.an, Pe.cote(p)) : `<li class="v25"><div><small>${x.n}</small><strong>Poste libre</strong><span>${x.vide}</span></div><button class="btn" data-a="perscherche:${m}">Engager</button></li>`; };
    return groupeP === 'sou' ? `${tete}<ul class="p25">${SOUTIEN.map(de).join('')}</ul>${gardienU()}` : `${tete}<ul class="p25">${chef}${ENTRS.map(de).join('')}</ul>`;
  }
  // Trois groupes, les mêmes pour ton équipe et pour les agents libres
  const ENTRS = ['att', 'def', 'gar', 'vid'], SOUTIEN = ['med', 'phy', 'equ', 'ana'];
  function groupes25() {
    const la = l => l.filter(m => Pe.de(S, m)).length, lib = l => l.reduce((n, m) => n + Pe.libres(S, m).length, 0), eq = vuePers === 'eq', x = (a, b) => [eq ? `${a} sur ${b}` : a, eq && a < b];
    const l = [['ent', 'Entraîneurs', ...(eq ? x(la(ENTRS) + 1, 5) : x(lib(ENTRS) + Entraineurs.libres(S).length))], ['sou', 'Soutien', ...(eq ? x(la(SOUTIEN), 4) : x(lib(SOUTIEN)))], ['dep', 'Dépisteurs', eq ? `${Depistage.assurer(S).scouts.length} sur ${Depistage.MAX}` : S.libresDep.length, false]];
    return `<div class="g27" role="group" aria-label="Afficher">${l.map(([k, n, t, vide]) => `<button data-a="persgrp:${k}" aria-pressed="${groupeP === k}"><span>${n}</span><b class="${vide ? 'neg' : ''}">${t}</b></button>`).join('')}</div>`;
  }
  function bandeauD() {
    const dette = Depistage.dette(S), sal = Depistage.assurer(S).scouts.reduce((n, s) => n + s.salaire, 0);
    return budget25(Depistage.reste(S), S.dep.depense, S.dep.budget, 'Dépistage', [sal !== S.dep.depense ? `Dont ${k$(sal)} en salaires` : '', dette ? `${k$(dette)} à d’anciens dépisteurs l’an prochain` : ''].filter(Boolean).join(' · '));
  }
  // Ce qui distingue un dépisteur : son pays, sa position, son palmarès
  const pays39 = s => { const c = s.c || { [s.fort]: .6 }, l = Object.keys(c).filter(k => c[k] >= .25).sort((a, b) => c[b] - c[a]).slice(0, 2); return l.length ? l.join(' et ') : s.fort; };
  const ligne39 = s => `Connaît : ${pays39(s)}<br>Spécialité : ${Depistage.SPES[Depistage.specialite(s)].toLowerCase()}<br><b>${Depistage.palDit(s)}</b>`;
  function depisteursP() {
    const reste = Depistage.reste(S), par = l => l.map(s => [s, Pe.depisteur(S, s)]).sort((a, b) => Pe.cote(b[1]) - Pe.cote(a[1]));
    if (vuePers === 'lib') return `<ul class="p25">${par(S.libresDep).map(([s, d]) => `<li><div class="t25">${cote25(Pe.cote(d))}<div><strong>${esc(s.nom)}</strong><small>${d.age} ans${s.dit ? ' · ton ancien' : ''}</small></div><em>${k$(s.salaire)}</em></div>${barresD(s)}${reste25(reste - s.salaire)}<div class="f25"><span>${ligne39(s)}</span><button class="btn" data-a="scout:${s.id}">Voir</button></div></li>`).join('')}</ul>`;
    return `<ul class="p25">${par(S.scouts).map(([s, d]) => `<li><button data-a="scout:${s.id}"><div class="t25">${cote25(Pe.cote(d))}<div><strong>${esc(s.nom)}</strong></div><em>${k$(s.salaire)}${duree25(d.an)}</em></div>${barresD(s)}<p>${ligne39(s)}</p></button></li>`).join('') || '<li><p>Aucun dépisteur.</p></li>'}</ul><div class="row"><button class="btn alt large-plein" data-a="voirdep">Voir leurs voyages</button></div>`;
  }
  // Le gardien d'urgence : pas un employé, mais il a son casier
  function gardienU() {
    let u = S.P.find(p => p.ebug === S.me); if (!u && !lg) { u = E.urgenceG(S, S.me); if (u) save(); } if (!u) return ''; // gardé tout de suite : le même au prochain démarrage
    return `<h2>Gardien d’urgence</h2><ul class="p25"><li class="u25"><div class="t25"><div><small>Numéro 00</small><strong>${full(u)}</strong></div><em>${u.age} ans</em></div><p>${esc(u.metier.charAt(0).toUpperCase() + u.metier.slice(1))} la semaine. S’habille seulement si deux de tes gardiens ne peuvent pas.${u.s[0] ? ` ${u.s[0]} match${u.s[0] > 1 ? 's' : ''} dans la grande ligue.` : ''}</p></li></ul>`;
  }
  const choixAtt = a => `<div class="tons"><button class="btn alt" data-a="persatt:partir">Le laisser partir</button><button class="btn alt" data-a="persatt:hausse">Bonifier son contrat (+${k$(Math.round(a.p.sal * .25 / 10) * 10)})</button><button class="btn alt" data-a="persatt:refus">Refuser la permission</button></div>`;
  let tousChefs = false; const CHEFS_VUS = 12;
  function libresP() {
    const chefs = Entraineurs.libres(S);
    const postes = [...(groupeP === 'ent' ? [['che', 'Chef']] : []), ...(groupeP === 'ent' ? ENTRS : SOUTIEN).map(m => [m, Pe.METIERS[m].c])];
    if (!postes.some(x => x[0] === posteP)) posteP = postes[0][0];
    const reste = Pe.reste(S) - Pe.reserve(S), pied = (v, a, n) => `<div class="f25"><span class="${v > 1 ? 'ch' : ''}">${v ? `${v} club${v > 1 ? 's' : ''} l’appelle${v > 1 ? 'nt' : ''}` : n || 'Aucun intérêt ailleurs'}</span><button class="btn" data-a="${a}">Voir</button></div>`;
    const cartes = posteP === 'che'
      ? chefs.sort((a, b) => Entraineurs.cote(Entraineurs.par(S, b)) - Entraineurs.cote(Entraineurs.par(S, a))).slice(0, tousChefs ? 99 : CHEFS_VUS).map(i => { const c = Entraineurs.par(S, i), n = Entraineurs.notes(c), f = Entraineurs.fiche(S, i).carriere, moi = (S.indemnites || []).find(x => x.coach === i); return `<li><div class="t25">${cote25(Entraineurs.cote(c))}<div><strong>${esc(c.nom)}</strong><small>${f.w + f.l + f.o ? vdp(f) : 'Aucun bilan encore'}</small></div><em>${k$(c.salaire)}</em></div>${barre25('Attaque', n.att)}${barre25('Défense', n.def)}<p>${esc(c.mot)}</p>${reste25(reste - c.salaire)}${pied(0, `chefp:${i}`, moi ? 'Encore payé par toi' : patience(c))}</li>`; })
      : Pe.libres(S, posteP).map(p => { const v = Pe.veut(S, p, 2), pr = p.pot && Math.max(...p.a) < p.pot; return `<li><div class="t25">${cote25(Pe.texteCote(S, p))}<div><strong>${esc(p.nom)}</strong><small>${p.age} ans${p.ex ? ` · ex-${esc(p.ex)}` : p.exMoi ? ' · ton ancien' : ''}</small></div><em>${k$(v)}</em></div>${barres25(p)}<p>«\u00a0${esc(Pe.mot(p))}\u00a0»</p>${reste25(reste + Pe.libere(S, posteP) - v)}${pied(Pe.interet(S, p), `staff:${p.id}`, Pe.offreA(S, p.id) ? 'Ton offre est partie' : pr ? 'Peut encore progresser' : '')}</li>`; });
    return `<div class="c25 pt">${postes.map(([m, n]) => `<button data-a="persposte:${m}" aria-pressed="${posteP === m}">${n}</button>`).join('')}</div><ul class="p25">${cartes.join('') || '<li><p>Personne pour le moment.</p></li>'}</ul>${posteP === 'che' && !tousChefs && chefs.length > CHEFS_VUS ? `<div class="row"><button class="btn alt" data-a="cheftous">Voir les ${chefs.length - CHEFS_VUS} autres</button></div>` : ''}`;
  }
  function bilan25(p, titre = '<h2>Son bilan chez toi</h2>') {
    const b = Pe.bilan(S, p); if (!b) return ''; const pc = x => `${x.pct.toFixed(1).replace('.', ',')}\u00a0%`, rang = x => `${ords(x.rang)} de la ligue`;
    const l = b.type === 'l' ? b.l.map(([n, v, s]) => [n, esc(String(v)), esc(s)]) : [...(b.avant ? [['À son arrivée', pc(b.avant), rang(b.avant)]] : []), [b.avant ? 'Maintenant' : 'Cette saison', pc(b.la), rang(b.la), b.avant ? b.la.pct >= b.avant.pct ? 'V' : 'neg' : '']];
    return `${titre}${tri25(l)}${b.type === 'an' ? '<p class="mut">Part des avantages numériques qui finissent par un but.</p>' : b.type === 'dn' ? '<p class="mut">Part des désavantages écoulés sans but accordé.</p>' : ''}`;
  }
  // La fiche du personnel suit celle des joueurs : bandeau, chiffres, rangées qui s'ouvrent, gestes au bas
  const K34 = v => v > 0 ? 'var(--ok)' : v < 0 ? 'var(--red)' : 'var(--or)';
  const bande34 = (nom, sous, t, tete) => { const c = t === null ? '#3b4656' : T(t).c1; return `<section class="affiche fiche-j" style="--a:${c};--b:${c}" data-b1="${t === null ? 'AL' : esc(T(t).ab)}"><small>${t === null ? 'Sans contrat' : `${esc(T(t).city)} ${esc(T(t).nick)}`}</small><strong>${esc(nom)}</strong><span>${sous}</span>${tete || ''}</section>`; };
  // Le visage de l’entraîneur dans sa bande
  const tete46 = (i, c) => `<svg class="te46" viewBox="0 -4 120 116" aria-hidden="true">${Visages.tete(Visages.rang(i, Entraineurs.par(S, i)), c)}</svg>`;
  const chiffres34 = l => `<div class="ch34 ${['', 'un', 'deux', 'trois'][l.length] || ''}">${l.map(([n, v, c]) => `<div><small>${n}</small><b class="${c || ''}">${v}</b></div>`).join('')}</div>`;
  const barre34 = l => dlg.insertAdjacentHTML('beforeend', `<div class="barre-f ${l[1][1] === 'Annuler' ? 'sur34' : ''}">${l.map(([a, n, off], k) => `<button class="btn ${k ? 'alt' : ''}" data-a="${a}" ${off ? 'disabled' : ''}>${n}</button>`).join('')}</div>`);
  const etudes34 = p => { const e = Pe.etudes(S, p), maj = t => t.charAt(0).toUpperCase() + t.slice(1), li = (n, v) => `<li><span>${n}</span><b>${v}</b></li>`; return `<h2>Études</h2><ul class="id34">${li('Diplôme', maj(e.nom.replace(/^Doctorat en médecine, (médecine )?/, (x, m) => m ? 'médecine ' : 'médecine, ')))}${li('École', `${e.ecole}${e.an ? `, ${e.an}` : ''}`)}${li('Formation', maj(e.plus.replace(/^Formation en /, '')))}</ul>`; };
  const effet34 = (l, plus = '') => { const [a, b] = l, court = n => ({ 'Progression des gardiens': 'Progression' })[n] || n.replace('antage numérique', 'antage num.'); return rangee34(K34(Math.round(a[0]) || Math.round(b?.[0] || 0)), 'Effet', `${court(a[1])} ${a[2].replace(' %', '\u00a0%')}`, b ? `${b[1]} ${b[2]}` : '', `<ul class="rx9">${l.map(([x, n, v, t]) => li25(Math.round(x), n, t, v)).join('')}</ul>${plus}`); };
  const liens34 = l => { const b = l.filter(x => x.ton > 0).length, m = l.filter(x => x.ton < 0).length, n = l.length - b - m, s = (k, t) => k ? `${k} ${t}${k > 1 ? 's' : ''}` : ''; return l.length ? rangee34(K34(b && m ? (m > b ? -1 : 0) : b - m), 'Relations', m > b ? 'Tendues' : b && m ? 'Partagées' : b ? 'Bonnes' : 'Neutres', [s(b, 'bonne'), s(m, 'difficile'), s(n, 'neutre')].filter(Boolean).join(', '), gang25(l)) : ''; };
  const caractere34 = p => rangee34('var(--or)', 'Caractère', Pe.trait(p)[0], Pe.traitCourt(p), `<p>${esc(Pe.effetTrait(p))}</p>`);
  // Un membre du personnel : le mien, ou un candidat
  function ficheP(id) {
    const p = Pe.trouver(S, id); if (!p) return toast('Cette personne n’est plus dans la ligue.'); const m = Pe.METIERS[p.m], moi = p.t === S.me && !p.chef, y = dlg.open ? dlg.scrollTop : 0;
    if (p.chef) return ficheChef(1000 + (S.bancX || []).findIndex(k => k.pid === p.id));
    if (moi) {
      const apte = p.m === 'att' || p.m === 'def' ? Pe.coteChef(p) : 0, ouverts = p.m === 'med' ? E.roster(S, S.me).filter(x => x.inj).sort((a, b) => b.inj - a.inj) : [], v = Pe.veut(S, p, 2);
      const pire = ouverts[0], arme = armeP === p.id, blesses = p.m === 'med' ? E.roster(S, S.me).filter(x => x.inj).length : 0;
      fenetre(m.n, `<div class="ch9">${bande34(p.nom, `${p.age} ans · ${p.dep === S.yr ? 'première saison ici' : `${S.yr - p.dep + 1}e saison avec le club`}`, S.me)}${chiffres34([['Cote', Pe.cote(p)], ['Salaire', k$(p.sal)], ['Contrat', ans(p.an), p.an === 1 ? 'neg' : '']])}${barres25(p)}
        <div class="et34">${effet34(Pe.change(S, p), bilan25(p, ''))}
        ${pire ? rangee34(K34(pire.inj > 28 ? -1 : 0), 'Dossiers', `${blesses} blessé${blesses > 1 ? 's' : ''}`, `Le plus long : ${esc(pire.l)}, ${E.duree(pire.inj).replace(/semaines?/, 'sem.')}`, `<ul class="rx9">${ouverts.map(x => li25(x.inj > 28 ? -1 : 0, lk(x), `${esc(x.iw.charAt(0).toUpperCase() + x.iw.slice(1))}.`, E.duree(x.inj).replace(/semaines?/, 'sem.'))).join('')}</ul>`) : ''}
        ${apte ? rangee34(K34(apte >= 74 ? 1 : apte >= 66 ? 0 : -1), 'Avenir', apte >= 74 ? 'Prêt pour un banc' : apte >= 66 ? 'Presque prêt' : 'Pas encore prêt', `Cote d’entraîneur-chef : ${apte}`, '') : ''}
        ${liens34(Pe.gang(S, p))}${caractere34(p)}${p.an > 2 ? '' : rangee34('var(--or)', 'Demande', `${k$(v)} par saison`, 'Pour 2 ans de plus', '')}</div>${etudes34(p)}</div>`);
      dlg.classList.add('pers34');
      barre34(arme ? [[`persprol:${p.id}`, `Confirmer à ${k$(v)}`], [`staff:${p.id}`, 'Annuler']] : [[`persprol:${p.id}`, 'Prolonger', p.an > 2], [`perscherche:${p.m}`, 'Remplacer'], [`persviref:${p.id}`, 'Congédier']]);
      return;
    }
    if (p.t !== null) return fenetre(m.n, `<div class="ch9">${bande34(p.nom, `${p.age} ans`, p.t)}${chiffres34([['Cote', Pe.texteCote(S, p)], ['Contrat', ans(p.an)]])}${barres25(p)}${etudes34(p)}<p class="mut" style="margin-top:12px">Sous contrat à ${esc(T(p.t).city)}. Pas disponible.</p></div>`);
    if (offreP?.id !== p.id) offreP = { id: p.id, an: 2, sal: Pe.veut(S, p, 2) };
    const o = offreP, base = Pe.veut(S, p, o.an), vieux = Pe.de(S, p.m), ac = Pe.accord(S, p.m), partie = Pe.offreA(S, p.id), f = Pe.flou(S, p), pc = Math.round(Pe.chance(S, p, o.sal, o.an) * 100), part = Pe.partant(S, p.m), reste = Pe.reste(S) - Pe.reserve(S) + Pe.libere(S, p.m) - o.sal;
    fenetre('Candidat', `<div class="ch9">${bande34(p.nom, `${m.n} · ${p.age} ans${p.ex ? ` · ex-${esc(p.ex)}` : ''}`, null)}${chiffres34([['Cote', Pe.texteCote(S, p)], ['Demande', k$(base)]])}${barres25(p)}
      ${f ? `<p class="mut">De l’extérieur, une cote reste une fourchette. ${3 === f ? 'Un appel la resserre, une entrevue la précise.' : 'Une entrevue la précise.'}</p><div class="deux25">${f > 2 ? `<button class="btn alt" data-a="persenq:${p.id}:appel">Appeler son ancien club</button>` : ''}<button class="btn alt" data-a="persenq:${p.id}:entrevue">Passer une entrevue</button></div>` : ''}${enqueteP?.id === p.id ? `<div class="e26">${enqueteP.dit.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
      <div class="et34">${rangee34(K34(ac.v >= 1.1 ? 1 : ac.v < .9 ? -1 : 0), 'Besoin', ac.nom, '', `<p>${ac.mot}</p>`)}${f ? '' : effet34(Pe.change(S, p))}${rangee34(K34(Pe.avisCoach(S, p).v), 'Banc', esc(Entraineurs.coach(S).nom), Pe.avisCoach(S, p).v > 0 ? 'Avis favorable' : Pe.avisCoach(S, p).v < 0 ? 'Avis défavorable' : 'Sans avis tranché', `<p>${esc(Pe.avisCoach(S, p).mot)}</p>`)}${f ? '' : caractere34(p)}</div>${etudes34(p)}
      <h2>Ton offre</h2><div class="m26"><button data-a="persoff:sal:-10" aria-label="Moins">−</button><div><small>Salaire</small><b>${k$(o.sal)}</b></div><button data-a="persoff:sal:10" aria-label="Plus">+</button></div><div class="m26"><button data-a="persoff:an:-1" ${o.an === 1 ? 'disabled' : ''} aria-label="Moins">−</button><div><small>Durée</small><b>${ans(o.an)}</b></div><button data-a="persoff:an:1" ${o.an === 4 ? 'disabled' : ''} aria-label="Plus">+</button></div>
      <p class="mut">Sa demande : ${k$(base)}. ${pc >= 85 ? 'Ça devrait être oui.' : pc >= 55 ? 'Ça se discute.' : 'Ça sent le refus.'} Réponse ${S.ph === 'season' ? 'demain' : 'tout de suite'}.</p>${part ? `<ul class="rx9">${li25(1, `Laisser partir ${esc(part.p.nom)}`, `Si c’est oui, il part pour ${esc(part.ville)}. Son contrat ne te coûte plus rien.`.replace('il part', p => part.p.g === 'f' ? 'elle part' : p))}</ul>` : vieux ? `<p class="mut">${esc(vieux.nom)} perd son poste. Tu lui dois encore ${k$(vieux.sal)} par saison (${ans(vieux.an)}).</p>` : ''}${reste25(reste)}
      <div class="pied9"><button class="btn" data-a="persoffrir:${p.id}" ${partie || reste < 0 ? 'disabled' : ''}>${partie ? 'Offre partie, réponse demain' : reste < 0 ? 'Budget dépassé' : 'Faire l’offre'}</button></div></div>`);
    dlg.scrollTop = y;
  }
  let enqueteP = null;
  // L'entraîneur-chef : trois onglets, comme la fiche d'un joueur
  function ficheChef(i) {
    const k = Entraineurs.par(S, i), n = Entraineurs.notes(k), moi = S.bancs[S.me] === i, t = S.bancs.indexOf(i), f = Entraineurs.fiche(S, i), it = moi && S.pers.interim, bars = Entraineurs.HABILETES.map(([c, nom]) => barre25(nom, n[c])).join(''), et = etudes34({ id: 5000 + i, m: 'che' }), F = Entraineurs.femme(k);
    const dossier = rangee34('var(--or)', 'Dossier', `${vdp(f.saison)} cette saison`, `${f.coupes} Coupe${f.coupes > 1 ? 's' : ''} dans ta partie`, tri25([['Saison', vdp(f.saison)], ['Carrière', vdp(f.carriere)]]));
    if (!moi) {
      const c = Pe.contratCoach(S), vieux = Entraineurs.coach(S), reste = Pe.reste(S) - Pe.reserve(S) - k.salaire, a = Entraineurs.SYSTEME.filter(x => typeof k[x] === 'number' ? Math.abs(k[x] - me().T[x]) < 1 : k[x] === me().T[x]).length, li = t < 0;
      return fenetre(Entraineurs.titre(k), `<div class="ch9">${bande34(k.nom, Entraineurs.titre(k), li ? null : t, tete46(i, li ? '' : T(t).c1))}${chiffres34([['Cote', Entraineurs.cote(k)], ...(li ? [['Demande', k$(k.salaire)]] : [])])}${bars}<div class="et34">${rangee34(K34(a >= 3 ? 1 : a ? 0 : -1), 'Accord', `${a} sur 4`, 'Entre son système et ton plan', '')}${dossier}</div><h2>Son style</h2><p class="portrait">${esc(k.mot)}</p><h2>Son système</h2><ul class="ls faits">${systeme(k)}<li><span class="mut">Avec les jeunes</span><span>${patience(k)}</span></li></ul>${et}
        ${li ? `<h2>${F ? 'Si elle prend ton banc' : 'S’il prend ton banc'}</h2>${S.pers.interim ? `<p class="mut">${esc(vieux.nom)} reprend ${Entraineurs.femme(vieux) ? 'son poste d’adjointe' : 'son poste d’adjoint'}.</p>` : `<p class="mut">${esc(vieux.nom)} est ${Entraineurs.femme(vieux) ? 'congédiée' : 'congédié'}. Tu lui dois encore ${k$(c.sal)} par saison (${ans(c.an)}).</p>`}${tri25([['Salaire', k$(k.salaire)], ['Durée', '3 ans'], ['Réponse', 'maintenant']])}${reste25(reste)}<div class="pied9"><button class="btn" data-a="embaucher-coach:${i}" ${reste < 0 ? 'disabled' : ''}>${reste < 0 ? 'Budget dépassé' : armeCoach === i ? `Confirmer : ${S.pers.interim ? 'lui donner le banc' : `congédier ${esc(vieux.nom.split(' ').slice(1).join(' '))}`}` : 'Lui offrir le poste'}</button></div>` : ''}</div>`);
    }
    const c = Pe.contratCoach(S), a = Entraineurs.accord(S), v = Pe.veutChef(S), ses = E.roster(S, S.me).map(p => [p, Relations.avecCoach(S, p)]).sort((x, y) => y[1].v - x[1].v), bons = ses.filter(x => x[1].ton > 0), froids = ses.filter(x => x[1].v <= 40).reverse();
    const rangs = l => `<ul class="rx9">${l.map(([p, x]) => `<li style="--k:${x.v >= 58 ? '#5fb98a' : x.ton < 0 ? '#e0606a' : 'var(--or)'}">${lk(p)}<em>${x.v}</em><small><b>${x.nom}.</b> ${esc(x.mot)}</small></li>`).join('')}</ul>`;
    const volet = (k, h) => `<div data-volet="${k}" ${ongletP === k ? '' : 'hidden'}>${h}</div>`;
    fenetre(it ? F ? 'Entraîneuse-chef par intérim' : 'Entraîneur-chef par intérim' : Entraineurs.titre(k), `<div class="ch9">${bande34(k.nom, it ? 'Par intérim' : `${vdp(f.saison)} cette saison`, S.me, tete46(i, me().c1))}<div class="onglets-f">${[['ap', 'Aperçu'], ['gg', 'Tes joueurs'], ['ct', 'Contrat']].map(([x, nom]) => `<button data-a="persong:${x}" aria-pressed="${x === ongletP}">${nom}</button>`).join('')}</div>
      ${volet('ap', `${chiffres34([['Cote', Entraineurs.cote(k)], ['Salaire', k$(c.sal)], ['Contrat', ans(c.an), c.an === 1 ? 'neg' : '']])}${bars}<div class="et34">${rangee34(K34(a >= 3 ? 1 : a ? 0 : -1), 'Accord', `${a} sur 4 avec ton plan`, a === 4 ? 'L’équipe joue mieux' : a ? 'Plus il monte, mieux l’équipe joue' : 'L’équipe joue à contrecœur', a === 4 ? '' : '<button class="btn alt" data-a="systeme">Appliquer son système</button>')}${dossier}${S.regain ? rangee34('var(--ok)', 'Regain', `Encore ${S.regain} match${S.regain > 1 ? 's' : ''}`, 'Après le changement', '') : ''}</div><h2>Son style</h2><p class="portrait">${esc(k.mot)}</p><h2>Son système</h2><ul class="ls faits">${systeme(k)}<li><span class="mut">Avec les jeunes</span><span>${patience(k)}</span></li></ul>${et}`)}
      ${volet('gg', `<p class="mut">Un favori joue avec plus de confiance. Un joueur brouillé en donne moins et perd le moral.</p>${rangs([...(bons.length ? bons.slice(0, 4) : ses.slice(0, 3)), ...froids.slice(0, 5)])}${froids.length ? '' : F ? '<p class="mut">Personne n’est en froid avec elle en ce moment.</p>' : '<p class="mut">Personne n’est en froid avec lui en ce moment.</p>'}<h2>Avec le personnel</h2>${gang25(Pe.equipe(S).filter(p => Pe.METIERS[p.m].dep === 'ent').map(p => ({ ton: Pe.affinite(S, p), nom: p.nom, mot: Pe.avisCoach(S, p).mot })))}`)}
      ${volet('ct', `${tri25([['Salaire', k$(c.sal)], ['Reste', ans(c.an), '', c.an === 1 ? 'neg' : ''], ['Demande', k$(it ? Pe.enChef(Pe.trouver(S, it.id)).salaire : v)]])}${it ? F ? '<p class="mut">Elle garde son salaire d’adjointe et son ancien poste reste vide. Tu peux lui donner le banc pour de bon.</p>' : '<p class="mut">Il garde son salaire d’adjoint et son ancien poste reste vide. Tu peux lui donner le banc pour de bon.</p>' : `<p class="mut">${c.an === 1 ? F ? 'Sans prolongation, elle part cet été.' : 'Sans prolongation, il part cet été.' : 'Son contrat compte dans ton budget de personnel, jamais sous le plafond des joueurs.'}</p>`}`)}</div>`);
    dlg.classList.add('pers34');
    const quitte = [`chefp:${i}`, 'Annuler'];
    barre34(it ? armeP === 'conf' ? [['persconf', `Confirmer à ${k$(Pe.enChef(Pe.trouver(S, it.id)).salaire)}`], quitte] : [['persconf', 'Lui donner le poste'], ['perscherche:che', 'Chercher ailleurs']] : armeP === 'chef' ? [['persprol:chef', `Confirmer à ${k$(v)}`], quitte] : [['persprol:chef', 'Prolonger', c.an > 2], ['perscherche:che', 'Remplacer'], ['persviref:chef', 'Congédier']]);
  }
  // Congédier : ce que ça coûte, qui prend la place, ce qu'en dit la chambre
  function licencier(id) {
    const chef = id === 'chef', c = chef ? Pe.contratCoach(S) : Pe.trouver(S, id), nom = chef ? Entraineurs.coach(S).nom : c.nom, y = dlg.open && renvoiP?.de === id ? dlg.scrollTop : 0; if (renvoiP?.de !== id) renvoiP = { de: id, par: '' };
    const at = Pe.attend(S), courtise = !chef && at?.id === id ? at : null, joue = Math.min(1, (S.r || 0) / 82), cette = Math.round(c.sal * (1 - joue) / 10) * 10, aptes = chef ? Pe.aptes(S) : [], libres = Entraineurs.libres(S).filter(i => Entraineurs.par(S, i).salaire <= Pe.reste(S) - Pe.reserve(S)); if (chef && !renvoiP.par) renvoiP.par = aptes[0] ? `${aptes[0].id}` : 'libre';
    const op = (v, t, s) => `<button data-a="perspar:${v}" aria-pressed="${renvoiP.par === v}"><div><b>${t}</b><span>${s}</span></div></button>`;
    const froid = chef ? E.roster(S, S.me).map(p => [p, Relations.avecCoach(S, p)]).filter(x => x[1].ton).sort((a, b) => Math.abs(b[1].v - 50) - Math.abs(a[1].v - 50)).slice(0, 3) : Pe.gang(S, c).filter(x => x.i != null).map(x => [P(x.i), { ton: x.ton }]);
    fenetre('Congédier', `<div class="ch9">${tete25(chef ? `${Entraineurs.cote(Entraineurs.coach(S))}` : `${Pe.cote(c)}`, nom, `${chef ? Entraineurs.titre(Entraineurs.coach(S)) : Pe.METIERS[c.m].n}, encore ${ans(c.an)} à ${k$(c.sal)}`)}${courtise ? `<h2>${esc(courtise.ville)} veut l’engager</h2><ul class="rx9">${li25(1, 'Une sortie sans frais', 'Si tu acceptes, tu ne lui dois plus rien. Un congédiement te coûte son contrat.')}</ul><div class="pied9"><button class="btn" data-a="persatt:partir">Laisser partir</button></div>` : ''}<h2>Ce que ça coûte</h2>${tri25([['Cette saison', k$(cette)], ['L’an prochain', c.an > 1 ? k$(c.sal) : '0 $'], ['Plafond', '0 $']])}<p class="mut">Tu paies son contrat jusqu’à la fin. Si un autre club l’engage, il prend la relève.</p>
      ${chef ? `<h2>Qui prend le banc ?</h2><div class="mots9 liste9">${aptes.map(p => op(`${p.id}`, `${esc(p.nom)}, par intérim`, `${Pe.METIERS[p.m].n}, cote ${Pe.coteChef(p)} derrière un banc. Garde son salaire et laisse son poste vide.`)).join('')}${op('libre', 'Un agent libre', libres.length ? `${libres.length} entraîneur${libres.length > 1 ? 's' : ''}-chef${libres.length > 1 ? 's' : ''} dans ton budget. Un nouveau système à apprendre.` : 'Aucun n’entre dans ton budget en ce moment.')}</div>` : `<p class="mut">Le poste reste vide jusqu’à ce que tu engages quelqu’un. ${Pe.METIERS[c.m].vide}</p>`}
      ${froid.length ? `<h2>Dans la chambre</h2><ul class="rx9">${froid.map(([p, x]) => li25(-x.ton, lk(p), x.ton > 0 ? 'Il va mal le prendre.' : 'Il ne s’ennuiera pas.')).join('')}</ul>` : ''}
      <div class="pied9"><button class="btn ${courtise ? 'alt' : ''}" data-a="persvire">${chef && renvoiP.par === 'libre' ? 'Voir les agents libres' : 'Congédier'}</button><button class="btn alt" data-a="${chef ? `chefp:${S.bancs[S.me]}` : `staff:${c.id}`}">Changer d’idée</button></div></div>`); dlg.scrollTop = y;
  }
  // La fiche d'un membre du personnel tient sur une page : on descend jusqu'à son contrat
  const versContrat = () => { const h = [...dlg.querySelectorAll('h2')].find(x => /^(Son contrat|Ton offre)$/.test(x.textContent)); if (h) h.scrollIntoView({ block: 'center' }); };
  // Le courriel des contrats qui achèvent mène à chaque personne encore à prolonger
  function finsP() {
    const c = Pe.contratCoach(S), l = [...(c.an === 1 ? [[Entraineurs.coach(S).nom, Entraineurs.titre(Entraineurs.coach(S)), `chefp:${S.bancs[S.me]}`]] : []), ...Pe.equipe(S).filter(p => p.an === 1).map(p => [p.nom, Pe.METIERS[p.m].n, `staff:${p.id}`])];
    return l.length ? `<div class="mots9 liste9">${l.map(([n, q, a]) => `<button data-a="${a}"><div><b>${esc(n)}</b><span>${esc(q)}</span></div></button>`).join('')}</div>` : '<p class="mut">Tout le monde est prolongé.</p>';
  }
  // Mes joueurs dont le contrat finit cet été, une fois les séries jouées
  const finsJ38 = () => finie38() ? E.roster(S, S.me).filter(p => Contrats.prolongeable(S, p)).sort((a, b) => E.ovr(b) - E.ovr(a)) : [];
  function finsJoueurs38(passer) {
    const l = finsJ38(), n = l.length; if (!n) { if (dlg.open) dlg.close(); return passer ? act.fermer('oui') : draw(); }
    const libre = p => p.age + 1 >= 27 || (p.sais || 0) + 1 - (p.xr || 0) >= 7;
    fenetre('Joueurs en fin de contrat', `<div class="ch9"><p class="mut">Le 1er juillet, les autres clubs pourront leur faire une offre. Tu peux encore les prolonger maintenant.</p>${dll(l.map(p => `<li ${fond(S.me)}><b class="cote9">${E.ovr(p)}</b><div>${lk(p)}<small>${p.p} · ${p.age} ans · ${M$(p.k.sal)}</small><small>${libre(p) ? 'Il pourra signer ailleurs' : 'Tu gardes ses droits'}</small></div><button class="btn alt" data-a="negocier:${p.i}">Prolonger</button></li>`).join(''))}</div>`);
    dlg.classList.add('pers34'); barre34(passer ? [['close', 'Revenir'], ['fermer:oui', 'Passer quand même']] : [['close', 'Plus tard'], ['voir:ctr', 'Tous mes contrats']]);
  }
  // Ta saison est finie : qui part cet été si tu ne fais rien ? Prolonger se fait dans sa fiche
  function finsEte33() {
    const l = Pe.finsEte(S), n = l.length; if (!n) { if (dlg.open) dlg.close(); return draw(); }
    fenetre('Contrats qui achèvent', `<div class="ch9"><p class="mut">Sans prolongation, ${n > 1 ? 'ces personnes partent' : 'cette personne part'} après le repêchage. Touche un nom pour voir sa fiche et prolonger.</p>${chiffres34([['À décider', n], ['Budget libre', k$(Pe.reste(S))]])}<div class="mots9 liste9" style="margin-top:12px">${l.map(x => `<button data-a="${x.chef ? `chefp:${S.bancs[S.me]}` : x.dep ? `scout:${x.id}` : `staff:${x.id}`}"><div><b>${esc(x.nom)}</b><span>${esc(x.poste)} · cote ${x.cote} · demande ${k$(x.veut)}</span></div></button>`).join('')}</div></div>`);
    dlg.classList.add('pers34'); barre34([['close', 'Plus tard'], ['finslaisse', n > 1 ? 'Les laisser partir' : 'Laisser partir']]); dlg.querySelector('.barre-f .btn').classList.add('alt');
  }
  // La carte d'une personne dans un courriel
  function carteP(m) {
    const p = m.pers != null && S.pers ? Pe.trouver(S, m.pers) : null, k = m.coach != null ? Entraineurs.par(S, m.coach) : null; let h = '';
    if (p || k) h += `<div class="k26"><em class="${p && Pe.texteCote(S, p).length > 3 ? 'large' : ''}">${p ? Pe.texteCote(S, p) : Entraineurs.cote(k)}<small>cote</small></em><div><strong>${esc(p ? p.nom : k.nom)}</strong><span>${k$(p ? p.sal : k.salaire)} par saison</span></div><button class="btn" data-a="${p ? `staff:${p.id}` : `chefp:${m.coach}`}">Sa fiche</button></div>`;
    if (S.pers && m.suj === 'Des contrats du personnel achèvent' && m.yr === S.yr) h += finsP();
    if (m.article) h += `<div class="a26"><small>Le Continent sportif</small><b>${esc(m.article[0])}</b><span>${esc(m.article[1])}</span></div>`;
    const a = S.pers && Pe.attend(S); if (a && a.id === m.pers && /veut parler/.test(m.suj)) h += choixAtt(a);
    return h;
  }
  /* ---------- Tactique : le tableau de l'entraîneur ---------- */
  const DEMI = `<rect x="2" y="2" width="196" height="166" rx="26" class="glace"/><path d="M2 118h196" class="bleue"/><path d="M14 20h172" class="rouge"/><path d="M88 20a12 12 0 0 0 24 0z" class="enclave"/><circle cx="52" cy="56" r="22" class="cercle"/><circle cx="148" cy="56" r="22" class="cercle"/>`;
  const PLANS = {
    fore: { trap: [[[100, 70, 'A'], [45, 108, 'A'], [155, 108, 'A'], [100, 108, 'D'], [100, 148, 'D']], ['M100 70 L100 44', 'M45 108 L68 92', 'M155 108 L132 92']],
      eq: [[[100, 48, 'A'], [62, 88, 'A'], [138, 88, 'A'], [68, 134, 'D'], [132, 134, 'D']], ['M100 48 L130 28', 'M62 88 L52 62', 'M138 88 L148 62']],
      agr: [[[74, 58, 'A'], [132, 54, 'A'], [100, 90, 'A'], [55, 110, 'D'], [145, 110, 'D']], ['M74 58 L46 30', 'M132 54 L156 30', 'M100 90 L100 58', 'M55 110 L44 86', 'M145 110 L156 86']] },
    style: { ctrl: [[[60, 140, 'A'], [120, 134, 'A'], [160, 140, 'A'], [70, 160, 'D'], [130, 160, 'D']], ['M60 140 C62 108 76 90 96 76', 'M96 76 L130 58', 'M120 134 L128 66']],
      dump: [[[50, 138, 'A'], [110, 140, 'A'], [160, 138, 'A'], [70, 158, 'D'], [130, 158, 'D']], ['M50 138 C20 100 16 40 40 26', 'M160 138 L150 40', 'M110 140 L60 44']],
      vol: [[[55, 70, 'A'], [100, 44, 'A'], [145, 70, 'A'], [60, 126, 'D'], [140, 126, 'D']], ['M60 126 L96 30', 'M140 126 L104 30', 'M55 70 L90 28', 'M145 70 L110 28']] },
    pp: { '131': [[[100, 122, 'D'], [48, 76, 'A'], [152, 76, 'A'], [100, 68, 'A'], [100, 36, 'A']], ['M48 76 L96 30', 'M100 122 L52 80', 'M100 122 L148 80']],
      ovl: [[[60, 118, 'D'], [38, 72, 'A'], [46, 34, 'A'], [92, 62, 'A'], [130, 46, 'A']], ['M38 72 L46 38', 'M46 34 L90 60', 'M92 62 L42 72']],
      umb: [[[48, 108, 'D'], [100, 126, 'D'], [152, 108, 'A'], [78, 42, 'A'], [122, 42, 'A']], ['M100 126 L100 34', 'M48 108 L96 122', 'M152 108 L104 122']] },
    pk: { box: [[[72, 52, 'D'], [128, 52, 'D'], [72, 98, 'A'], [128, 98, 'A']], ['M72 52 L128 52 L128 98 L72 98 Z']],
      dia: [[[100, 42, 'D'], [56, 74, 'D'], [144, 74, 'A'], [100, 108, 'A']], ['M100 42 L144 74 L100 108 L56 74 Z']],
      agr: [[[78, 54, 'D'], [122, 58, 'D'], [64, 98, 'A'], [134, 108, 'A']], ['M64 98 L40 112', 'M134 108 L158 124', 'M78 54 L46 46', 'M122 58 L156 52']] },
  };
  const patinoire = (k, v) => { const [j, f] = PLANS[k][v]; return `<svg class="patin" viewBox="0 0 200 170" role="img" aria-label="${esc(E.TAC[k].o[v][0])}"><defs><marker id="fl-${k}" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L8 4L0 8z" class="tete-f"/></marker></defs>${DEMI}${f.map(d => `<path d="${d}" class="course" ${d.endsWith('Z') ? '' : `marker-end="url(#fl-${k})"`}/>`).join('')}${j.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="10" class="pion ${r}"/><text x="${x}" y="${y + 3.5}">${r}</text>`).join('')}</svg>`; };
  const choix = (k, t) => `<div class="choix">${Object.entries(E.TAC[k].o).map(([v, [n, d]]) => { const note = ['style', 'pp', 'pk'].includes(k) || (k === 'fore' && v !== 'eq'), f = note ? FIT(E.tacFit(S, S.me, k, v)) : null; return `<button data-a="tac:${k}:${v}" aria-pressed="${t[k] === v}"><b>${n}</b><span>${d}</span>${f ? `<em class="${f[1]}">${f[0]}</em>` : ''}</button>`; }).join('')}</div>`;
  // Le titre d'une section porte le réglage en cours, et s'il convient à l'équipe
  const NOTE21 = { V: ['bon21', 'Convient'], D: ['mal21', 'Mal adapté'] };
  const titre21 = (n, v, note) => `<h2 class="reg21 ${note ? note[0] : ''}"><span>${n}</span><em>${v}${note ? `<small>${note[1]}</small>` : ''}</em></h2>`;
  const noteTac = (k, v) => ['style', 'pp', 'pk'].includes(k) || (k === 'fore' && v !== 'eq') ? NOTE21[FIT(E.tacFit(S, S.me, k, v))[1]] : null;
  const titreTac = (k, t) => { const x = k === 'pp' ? Pause.speciales(S)[S.me].an : k === 'pk' ? Pause.speciales(S)[S.me].dn : null; return titre21(E.TAC[k].n, `${E.TAC[k].o[t[k]][0]}${x ? ` · ${dec(x.pct, 1)} %` : ''}`, noteTac(k, t[k])); };
  // Ce que donnent tes unités spéciales cette saison, et ton rang dans la ligue
  const saison22 = (x, n) => `<p class="an22"><span>${n}</span>${x ? `<b>${dec(x.pct, 1)} %</b><em>${nieme(x.rang)} de la ligue</em>` : '<em>Rien à compter pour l’instant</em>'}</p>`;
  const special22 = k => k === 'pp' ? saison22(Pause.speciales(S)[S.me].an, 'Cette saison') : k === 'pk' ? saison22(Pause.speciales(S)[S.me].dn, 'Cette saison') : '';
  const planche = (k, t) => `${titreTac(k, t)}${special22(k)}<div class="planche">${patinoire(k, t[k])}<div>${choix(k, t)}</div></div>`;
  const MENT = ['Très défensive', 'Défensive', 'Équilibrée', 'Offensive', 'Tout à l\'attaque'], PHYS = ['Discipline avant tout', 'Prudent', 'Normal', 'Robuste', 'Frapper sans arrêt'], PULL = ['Jamais', '1 minute', '2 minutes', '3 minutes', '4 minutes'];
  const crans = (k, n, noms, min, d) => { const v = me().T[k]; return `<div class="cran"><small>${n}</small><b>${noms[v - min]}</b><div>${noms.map((x, i) => `<button data-a="tacn:${k}:${i + min}" aria-pressed="${v === i + min}" aria-label="${n} : ${x}" title="${x}" class="${i + min <= v ? 'plein' : ''}">${k === 'pull' ? i : i + 1}</button>`).join('')}</div><p class="mut">${d}</p></div>`; };
  function effetsPlan() {
    const e = E.effets(S, S.me), c = (n, x, bon) => { const p = Math.round((x - 1) * 100), sens = !p ? '' : (p > 0) === (bon > 0) ? 'V' : 'D'; return `<div class="${sens}"><b>${p > 0 ? '+' : ''}${p} %</b><small>${n}</small></div>`; };
    return `<div class="effets">${c('Tes tirs', e.tirs, 1)}${c('Tes chances', e.chances, 1)}${c('Tirs contre', e.contreTirs, -1)}${c('Chances contre', e.contreChances, -1)}${c('Tes punitions', e.punitions, -1)}</div>`;
  }
  function tact() {
    const t = me().T, usage = E.USE[t.use];
    return `<h2>Ton plan en ce moment</h2>${effetsPlan()}<p class="mut">Comparé à un plan neutre, avec tes trios actuels. Touche une rangée pour la changer.</p>
    ${planche('fore', t)}${planche('style', t)}
    ${titre21('Mentalité', MENT[t.ment - 1])}<div class="crans">${crans('ment', 'Mentalité', MENT, 1, 'Plus offensive : plus de tirs pour toi, mais de meilleures chances contre toi.')}</div>
    ${titre21('Jeu physique', PHYS[t.phys - 1])}<div class="crans">${crans('phys', 'Jeu physique', PHYS, 1, 'Plus robuste : plus de mises en échec, l’adversaire tire un peu moins, mais tu prends plus de punitions.')}</div>
    ${titreTac('use', t)}${choix('use', t)}<div class="usage">${usage.map((w, i) => `<div><small>${i + 1}${i ? 'e' : 'er'} trio</small><b>${Math.round(w * 100)} %</b><i style="height:${Math.round(w * 160)}px"></i></div>`).join('')}</div>
    ${planche('pp', t)}${planche('pk', t)}
    ${titreTac('g', t)}${choix('g', t)}
    ${titre21('Retirer le gardien', PULL[t.pull])}<div class="crans">${crans('pull', 'Retirer le gardien', PULL, 0, 'Moment du retrait en troisième période avec un but de retard. Un peu plus tôt avec deux buts de retard.')}</div>`;
  }

  // Le calendrier en mois : un coup d'œil sur le rythme, une touche pour changer une journée
  const moisMatchs = () => { const base = S.ph === 'season' ? S.d - E.jourDe(S.r) : 0; return S.sched.map((r, i) => { const g = r.find(g => g.includes(S.me)), o = { i, d: base + E.jourDe(i), h: g[0] === S.me, o: g[0] === S.me ? g[1] : g[0], b: S.res[i]?.find(b => b.h === S.me || b.a === S.me) }; return o; }); };
  const COURT = { repos: 'congé', leger: 'léger', trios: 'chimie', speciales: 'unités', systeme: 'système', intense: 'intense' };
  // Juin : le combine, les entrevues, les débats et les deux jours du repêchage
  function calJuin() {
    const an = 2026 + S.yr, vide = new Date(Date.UTC(an, 5, 1)).getUTCDay(), auj = Semaine.jour(S), court = { combine: 'Combine', entrevues: 'Entre­vues', reunion: 'Débats' };
    let cases = '<span class="vide"></span>'.repeat(vide);
    for (let q = 1; q <= 30; q++) { const e = Semaine.CALENDRIER.find(([a, b]) => q >= a && q <= b); cases += `<span class="${e ? (e[3] === 'rep' ? 'jr9' : 'js9') : ''} ${q === auj ? 'auj' : ''}"><i>${q}</i>${e ? `<small>${e[3] === 'rep' ? (q === 25 ? '1re ronde' : 'Suite') : court[e[3]]}</small>` : ''}</span>`; }
    return `<div class="mois9">${['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'].map(x => `<em>${x}</em>`).join('')}${cases}</div>${S.ph === 'done' && Semaine.actif(S) && S.semaine?.etape !== 'fini' ? '<div class="acts"><button class="btn" data-a="sem:ouvrir">Semaine du repêchage</button></div>' : ''}<h2>La semaine du repêchage</h2>${aVenir()}`;
  }
  function cal() {
    const P9 = Vestiaire.plan(S), G = moisMatchs(), cle = d => day(d, { month: 'long', year: 'numeric' });
    const base = Date.UTC(2025 + S.yr, 9, 2), juin = cle(Math.round((Date.UTC(2026 + S.yr, 5, 14) - base) / 864e5));
    const M = [...new Set([...G.map(x => cle(x.d)), juin])], cur = M.includes(month) ? month : ['done', 'repechage'].includes(S.ph) ? juin : cle(G[Math.min(S.r, G.length - 1)].d), n = M.indexOf(cur);
    const fleche = (k, signe, nom) => `<button data-a="month:${M[k] || cur}" ${M[k] ? '' : 'disabled'} aria-label="${nom}">${signe}</button>`;
    const tete = `<div class="tete-mois" style="--a:${me().c1}" data-ab="${esc(me().ab)}">${fleche(n - 1, '‹', 'Mois précédent')}<b>${cur[0].toUpperCase() + cur.slice(1)}</b>${fleche(n + 1, '›', 'Mois suivant')}</div>`;
    if (cur === juin && !G.some(x => cle(x.d) === juin)) return tete + calJuin();
    const du = G.filter(x => cle(x.d) === cur), date = new Date(Date.UTC(2025 + S.yr, 9, 2 + du[0].d)), an = date.getUTCFullYear(), m = date.getUTCMonth();
    const jours = new Date(Date.UTC(an, m + 1, 0)).getUTCDate(), vide = new Date(Date.UTC(an, m, 1)).getUTCDay();
    const match = new Map(G.map(x => [x.d, x])), fin = G[G.length - 1].d, limite = Trade.limite(S) - 1;
    const airs = Dehors.liste(S), air = x => airs.some(z => z.r === x.i && (z.h === S.me || z.a === S.me));
    let cases = '<span class="vide"></span>'.repeat(vide);
    const marque = d => d >= Pause.MONDIAL[0] && d <= Pause.MONDIAL.at(-1) ? ' cmj' : d === Pause.ETOILES ? ' etl' : '';
    for (let q = 1; q <= jours; q++) {
      const d = Math.round((Date.UTC(an, m, q) - base) / 864e5), x = match.get(d);
      if (x) {
        const k = x.b && (x.b.h === S.me ? 0 : 1), gagne = x.b && x.b.s[k] > x.b.s[1 - k];
        const sous = x.b ? `<small class="${gagne ? 'v' : 'd'}">${gagne ? 'V' : 'D'} ${x.b.s[k]}-${x.b.s[1 - k]}</small>` : `<small>${air(x) ? 'dehors' : x.h ? 'maison' : 'route'}</small>`;
        cases += `<button class="m${marque(d)} ${x.h ? 'dom' : ''} ${x.i === S.r ? 'suivant' : ''} ${x.i === limite ? 'lim' : ''} ${air(x) ? 'air47' : ''}" style="--eqc:${T(x.o).c1}" data-a="${x.b ? `box:s:${x.i}:${x.b.h}` : `team:${x.o}`}" aria-label="${q} : ${x.h ? 'contre' : 'à'} ${esc(T(x.o).city)}"><i>${q}</i>${Logos.de(T(x.o)) ? crest(T(x.o), 26) : `<b>${esc(T(x.o).ab)}</b>`}${sous}</button>`;
      } else if (d > 0 && d < fin) {
        const t = Vestiaire.typeJour(S, d, d - Math.max(...G.filter(g => g.d < d).map(g => g.d)) - 1), passe = d < P9.auj;
        cases += `<button class="l${marque(d)} ${t === 'repos' ? '' : 'pr'} ${passe ? 'passe' : ''} ${d === P9.auj ? 'auj' : ''}" data-a="jour:${d}" ${passe ? 'disabled' : ''}><i>${q}</i><small>${COURT[t]}</small></button>`;
      } else cases += `<span><i>${q}</i></span>`;
    }
    return `${tete}
      <label class="plan9">Journées libres<select data-prat="def">${Object.entries(Vestiaire.PLANS).map(([v, x]) => `<option value="${v}" ${P9.def === v ? 'selected' : ''}>${x.n}</option>`).join('')}</select></label>
      <div class="mois9">${['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'].map(x => `<em>${x}</em>`).join('')}${cases}</div>
      <p class="mut">Touche une journée libre pour choisir son entraînement, ou un match pour le voir.${du.some(x => x.i === limite) ? ` <span class="neg">Cadre rouge : date limite des échanges, de 8 h à 15 h.</span>` : ''}${du.some(air) ? ' <span class="glace47">Cadre bleu : match extérieur.</span>' : ''}</p>${rendezVous()}${S.po ? `<h2>Séries</h2>${series()}` : ''}`;
  }
  /* ---------- Les pauses de la saison : Mondial junior, étoiles, mi-saison ---------- */
  const paysDe = c => esc(E.PAYS[c] || c);
  const joueurEt = i => { const p = P(i); return `${lk(p, full(p))} <span class="mut">${p.t >= 0 ? esc(T(p.t).ab) : p.t === -4 ? esc(T(p.ferme).ab) : p.droits !== undefined ? esc(T(p.droits).ab) : 'à repêcher'}</span>`; };
  const sien = i => { const p = P(i); return p.t === S.me || (p.t === -4 && p.ferme === S.me) || (p.t === -3 && p.droits === S.me); };
  // Trois écrans compacts : une carte, trois onglets, une ligne par élément
  const vueP = { etoiles: 'hab', bilan: 'am', mondial: 'mes' };
  const carte9 = (petit, titre, detail, grand = '') => `<div class="hero9"><div><small>${petit}</small><b>${titre}</b>${detail ? `<span>${detail}</span>` : ''}</div>${grand ? `<i>${grand}</i>` : ''}</div>`;
  function volets(ecran, l) {
    const actif = vueP[ecran];
    return `<div class="tabs9">${l.map(([k, n]) => `<button data-a="vp:${ecran}:${k}" aria-pressed="${k === actif}">${n}</button>`).join('')}</div>${l.find(x => x[0] === actif)[2]()}`;
  }
  const EPREUVE_COURT = { vitesse: 'Vitesse', puissance: 'Puissance', precision: 'Précision', maniement: 'Maniement', reception: 'Réception', passes: 'Passes', arrets: 'Arrêts' };
  function voirEtoiles() {
    const x = S.etoiles; if (!x) return;
    S.vuPause = S.yr; save();
    const div = d => esc(E.DIVISIONS[d]), mes = x.divisions.flatMap(d => d.j).filter(i => P(i).t === S.me);
    // Mes joueurs portent les couleurs du club ; un des miens qui n'a pas gagné se lit sans ouvrir l'épreuve
    const mien55 = e => { const r = e.res.map((r, n) => [r, n]).filter(([r]) => sien(r.i)); return r.length && r[0][1] ? `<span class="moi55">${crest(T(S.me), 16)}${r.map(([r, n]) => `${nm(P(r.i))}, ${n === 0 ? '1er' : `${n + 1}e`}`).join(' · ')}</span>` : ''; };
    const habiletes = () => x.epreuves.map(e => { const g = e.res[0], val = v => `${v.toFixed(e.dec).replace('.', ',')} ${e.u}`; return `<details class="epreuve9 ${sien(g.i) ? 'sien' : ''}"><summary><small>${EPREUVE_COURT[e.k]}</small><b>${sien(g.i) ? crest(T(S.me), 18) : ''}${nm(P(g.i))}</b><em>${val(g.v)}</em>${mien55(e)}</summary><p class="mut">${e.n}. ${e.d}</p><ol>${e.res.map(r => `<li class="${sien(r.i) ? 'sien' : ''}">${joueurEt(r.i)}<em>${val(r.v)}</em></li>`).join('')}</ol></details>`; }).join('');
    const tournoi = () => `<ul class="ls">${x.matchs.map((m, i) => `<li><span class="g">${i < 2 ? 'Demi-finale' : 'Finale'}<br><span class="mut">${div(m.a)} contre ${div(m.b)}</span></span><b>${m.s[0]}-${m.s[1]}</b></li>`).join('')}</ul>`;
    fenetre('Étoiles', `${carte9('Joueur par excellence', full(P(x.mvp)), `Division ${div(x.champion)} championne`)}<div class="mes55">${crest(T(S.me), 34)}<div><small>${mes.length > 1 ? 'Tes étoiles' : 'Ton étoile'}</small>${mes.length ? mes.map(i => lk(P(i))).join(', ') : 'Aucun de tes joueurs n’a été choisi.'}</div></div>
      ${volets('etoiles', [['hab', 'Habiletés', habiletes], ['tour', 'Tournoi', tournoi]])}<div class="row"><button class="btn alt" data-a="miparcours">Ton bilan de mi-saison</button></div>`);
  }
  const OU = { trios: 'Lignes', spe: 'Unités spéciales', eff: 'Effectif', ent: 'Personnel', cal: 'Calendrier' };
  function voirBilan() {
    const b = S.bilanMi; if (!b || b.an !== S.yr) return toast('Le bilan arrive à la pause des étoiles.');
    const liste = (titre, l) => l.length ? `<h3>${titre}</h3><ul class="ls">${l.map(y => `<li><span class="g">${joueurEt(y.i)}</span><span>${y.pts} pts en ${y.pj} PJ <span class="mut">(prévu ${Math.round(Pause.prevu(P(y.i)) * y.pj)})</span></span></li>`).join('')}</ul>` : '';
    const ameliorer = () => b.pistes?.length ? b.pistes.map(x => `<div class="piste9"><div><b>${x.n}</b><span>${x.val} <em>${ords(x.rang)} sur ${S.teams.length}</em></span></div><div><span>${x.piste}</span>${x.ou ? `<button data-a="aller:${x.ou}">${OU[x.ou]} ›</button>` : ''}</div></div>`).join('') : '<p class="mut">Aucune faiblesse marquée pour le moment.</p>';
    const evol = () => S.evol?.an === S.yr && S.evol.l.length ? `<h3>Cotes qui ont changé</h3><p class="mut">Révision aux deux mois, selon la production.</p><ul class="ls">${S.evol.l.map(y => `<li><span class="g">${joueurEt(y.i)}</span><span class="${y.apres > y.avant ? 'V' : 'neg'}">${y.apres > y.avant ? '▲' : '▼'} ${y.avant} → ${y.apres}</span></li>`).join('')}</ul>` : '';
    const joueurs = () => evol() + liste('Produisent plus que prévu', b.surprises) + liste('Produisent moins que prévu', b.deceptions) + (b.surprises.length || b.deceptions.length ? '<p class="mut">« Prévu » : les points attendus d’un joueur de cette cote à sa position.</p>' : '');
    const forces = () => b.forces?.length ? `<ul class="ls">${b.forces.map(x => `<li><span class="g">${x.n}</span><span>${x.val} · ${ords(x.rang)}</span></li>`).join('')}</ul>` : '<p class="mut">Aucune statistique dans le premier quart de la ligue.</p>';
    fenetre('Bilan de mi-saison', `${carte9(`${ords(b.rang)} rang, objectif ${ords(b.vise)}`, `${b.fiche.join('-')}, ${b.pts} points`, b.mot, b.note)}
      ${volets('bilan', [['am', 'À améliorer', ameliorer], ['jou', 'Joueurs', joueurs], ['for', 'Forces', forces]])}`);
  }
  function voirMondial() {
    const M = S.mondial; if (!M || M.an !== S.yr) return toast('Le Mondial junior commence le 26 décembre.');
    const pts = i => { const x = M.stats[i]; return P(i).p === 'G' ? `${x[0]} PJ` : `${x[1]}-${x[2]}-${x[1] + x[2]}`; };
    const rang = l => `<ul class="ls compact9">${l.map(i => `<li class="${sien(i) ? 'sien' : ''}"><span class="g">${joueurEt(i)} <span class="mut">· ${paysDe(P(i).pays)}${M.effets?.[i] ? ` · potentiel ${M.effets[i] > 0 ? '▲' : '▼'}` : ''}</span></span><span>${pts(i)}</span></li>`).join('')}</ul>`;
    const mes = () => { const l = Pause.miens(S, M); return l.length ? rang(l) : '<p class="mut">Aucun de tes espoirs n’y est.</p>'; };
    const marqueurs = () => `<p class="mut">Buts, aides, points.</p>${rang(Pause.marqueurs(S, M, 10))}`;
    const resultats = () => `<ul class="ls compact9">${[...M.matchs].reverse().map(m => `<li><span class="g">${paysDe(m.a)} – ${paysDe(m.b)} <span class="mut">· ${m.ronde}${m.prol ? ' (prol.)' : ''}</span></span><b>${m.s[0]}-${m.s[1]}</b></li>`).join('')}</ul>`;
    fenetre('Mondial junior', `${M.podium ? carte9('Médaille d’or', paysDe(M.champion), `Argent : ${paysDe(M.podium[1])} · Bronze : ${paysDe(M.podium[2])}`) : carte9('En cours', M.matchs.at(-1)?.ronde, 'Fin du tournoi le 5 janvier')}
      ${volets('mondial', [['mes', 'Mes espoirs', mes], ['top', 'Marqueurs', marqueurs], ['res', 'Résultats', resultats]])}`);
  }
  // Les rendez-vous de la saison, sous le calendrier : ceux qui sont passés gardent leur résultat
  function rendezVous() {
    const fait = (titre, act) => `<li><span class="g"><b>${titre}</b></span><button class="btn alt" data-a="${act}">Voir</button></li>`, auj = E.auj(S);
    return `<h3 style="margin:20px 0 8px">Rendez-vous de la saison</h3><ul class="ls">${S.mondial?.an === S.yr ? fait('Mondial junior', 'mondial') : ''}${S.etoiles?.an === S.yr ? fait('Étoiles et bilan de mi-saison', 'etoiles') : ''}${rendezVousAn().filter(x => x.d >= auj).map(x => `<li><span class="g"><b>${x.titre}</b><br><span class="mut">${x.quand || day(x.d, { day: 'numeric', month: 'long' })}</span></span><span class="mut">${x.d > auj ? `dans ${x.d - auj} j` : 'aujourd’hui'}</span></li>`).join('')}</ul>`;
  }
  // La fiche d'une journée libre : chaque séance avec son effet
  function journeeLibre(d) {
    if (Niveaux.delegue(S, 'tac')) return toast('Ton adjoint choisit les entraînements.');
    const G = moisMatchs(), t = Vestiaire.typeJour(S, d, d - Math.max(...G.filter(g => g.d < d).map(g => g.d)) - 1), titre = day(d, { weekday: 'long', day: 'numeric', month: 'long' });
    fenetre(titre[0].toUpperCase() + titre.slice(1), `<div class="seances9">${Object.entries(Vestiaire.SEANCES).map(([k, x]) => `<button data-a="seance:${d}:${k}" aria-pressed="${k === t}"><b>${x.n}</b><small>${x.effet}</small></button>`).join('')}</div>`);
  }

  // Une table de classement ; `coupe` trace la ligne sous ce rang
  // Au téléphone, trois vues au lieu d'une table trop large
  let colsClass = 'pts';
  const forme43 = x => `<span class="f5">${x.f.slice(-5).map(r => `<i class="${r === 'D' ? 'D' : r === 'P' ? 'P' : 'V'}">${r === 'P' ? 'DP' : r}</i>`).join('') || '–'}</span>`;
  const VUES43 = { but: [['BP', 'BC', 'Diff', 'PTS'], x => [x.gf, x.ga, sg(x.gf - x.ga), `<b>${x.pts}</b>`]], forme: [['Dom.', 'Étr.', '5 derniers'], x => [x.hr.join('-'), x.ar.join('-'), forme43(x)]] };
  const COLS43 = [['pts', 'Points'], ['but', 'Buts'], ['forme', 'Forme']];
  const tabClass = (TB, mini, coupe = -1) => mini && VUES43[colsClass] ? `<div class="scroll classement c43"><table><tr><th>Équipe</th>${VUES43[colsClass][0].map(n => `<th>${n}</th>`).join('')}</tr>${TB.map((x, i) => `<tr class="${x.t === S.me ? 'me' : ''} ${i === coupe ? 'cut' : ''}" style="--eqc:${T(x.t).c1}"><td data-ab="${esc(T(x.t).ab)}"><i class="rg">${i + 1}</i>${crest(T(x.t), 24)}<button class="lk" data-a="team:${x.t}">${colsClass === 'forme' ? esc(T(x.t).ab) : esc(T(x.t).city)}</button></td>${VUES43[colsClass][1](x).map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</table></div>` : `<div class="scroll classement"><table><tr><th>Équipe</th><th>PJ</th><th>V</th><th>D</th><th>DP</th><th>PTS</th>${mini ? '' : '<th>BP</th><th>BC</th><th>Diff</th><th>Domicile</th><th>Étranger</th><th>5 derniers</th>'}</tr>${TB.map((x, i) => `<tr class="${x.t === S.me ? 'me' : ''} ${i === coupe ? 'cut' : ''}" style="--eqc:${T(x.t).c1}"><td data-ab="${esc(T(x.t).ab)}"><i class="rg">${i + 1}</i>${crest(T(x.t), 24)}<button class="lk" data-a="team:${x.t}">${esc(T(x.t).city)}</button></td><td>${x.gp}</td><td>${x.w}</td><td>${x.l}</td><td>${x.o}</td><td><b>${x.pts}</b></td>${mini ? '' : `<td>${x.gf}</td><td>${x.ga}</td><td>${sg(x.gf - x.ga)}</td><td>${x.hr.join('-')}</td><td>${x.ar.join('-')}</td><td>${x.f.slice(-5).map(r => `<span class="${r === 'D' ? 'D' : r === 'P' ? 'P' : 'V'}">${r === 'P' ? 'DP' : r}</span>`).join(' ')}</td>`}</tr>`).join('')}</table></div>`;
  let vueClass = 'div';
  function classement(TB) {
    // Sur ordinateur, des boutons ; plus petit, deux menus : le classement arrive tout de suite
    const mini = telephone(), vues = [['div', 'Divisions'], ['assoc', 'Course aux séries'], ['ligue', 'Toute la ligue']], menu52 = (k, nom, l, x) => `<label>${nom}<select class="club9" data-classe="${k}">${l.map(([v, n]) => `<option value="${v}" ${x === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;
    const chips = large.matches ? `<div class="sub">${vues.map(([k, n]) => `<button data-a="vc:${k}" aria-pressed="${vueClass === k}">${n}</button>`).join('')}</div>` : `<div class="v52">${menu52('vc', 'Afficher', vues, vueClass)}${mini ? menu52('cols', 'Colonnes', COLS43, colsClass) : ''}</div>`;
    if (vueClass === 'ligue') return chips + tabClass(TB, mini);
    const mienne = T(S.me).conf, confs = [mienne, 1 - mienne];
    if (vueClass === 'div') { const l = confs.flatMap(c => [c * 2, c * 2 + 1]).map(d => `<h3 class="div-titre">${E.DIVISIONS[d]}</h3>${tabClass(TB.filter(x => T(x.t).div === d), mini, 3)}`); return chips + (large.matches ? `<div class="divs47">${l.map(x => `<section>${x}</section>`).join('')}</div>` : l.join('')); }
    const ligne = t => TB.find(x => x.t === t);
    return chips + confs.map(c => {
      const q = E.qualifies(S, c), dedans = [...q.tetes.flat(), ...q.repeches], suite = TB.filter(x => T(x.t).conf === c && !dedans.includes(x.t));
      return `<h2>Association de l’${E.ASSOCIATIONS[c]}</h2>${q.tetes.map(d => `<h3 class="div-titre">${E.DIVISIONS[T(d[0]).div]}</h3>${tabClass(d.map(ligne), mini)}`).join('')}<h3 class="div-titre">Clubs repêchés</h3>${tabClass([...q.repeches.map(ligne), ...suite], mini, 2)}`;
    }).join('');
  }
  const RONDES_PO = ['Première ronde', 'Deuxième ronde', 'Finale d’association', 'Finale de la Coupe'];
  // L'arbre : une colonne par ronde, toute la largeur d'un téléphone sans défilement
  function arbreSeries() {
    const plat = S.po.flat(), RONDES = ['1re', '2e', 'Assoc.', 'Finale'];
    const case9 = sr => {
      if (!sr) return '<span class="tbd9"><i>?</i><i>?</i></span>';
      const fini = Math.max(...sr.w) === 4;
      return `<button class="${sr.a === S.me || sr.b === S.me ? 'moi' : ''}" data-a="serie9:${plat.indexOf(sr)}">${[0, 1].map(k => { const t = k ? sr.b : sr.a; return `<i class="${fini && sr.w[k] < 4 ? 'out' : ''}" style="--eqc:${T(t).c1}"><span>${esc(T(t).ab)}</span><b>${sr.w[k]}</b></i>`; }).join('')}</button>`;
    };
    return `<div class="arbre9">${RONDES.map((nom, r) => `<div><em>${nom}</em><div>${Array.from({ length: 8 >> r }, (_, n) => case9(S.po[r]?.[n])).join('')}</div></div>`).join('')}</div><p class="mut">Les quatre séries du haut mènent à une finale d’association, les quatre du bas à l’autre. Touche une série pour voir ses matchs.</p>`;
  }
  function voirSerie(n) {
    const sr = S.po.flat()[n];
    fenetre(`${esc(T(sr.a).ab)} ${sr.w[0]}, ${esc(T(sr.b).ab)} ${sr.w[1]}`, `<p>${esc(T(sr.a).city)} contre ${esc(T(sr.b).city)}</p>${resultatsSerie(sr) || '<p class="mut">Aucun match joué.</p>'}<div class="row"><button class="btn alt" data-a="arbre:">Retour à l’arbre</button></div>`);
  }
  const series = () => S.po ? arbreSeries() : '<p style="padding-top:12px">Seize clubs font les séries : les trois premiers de chaque division, puis deux clubs repêchés par association. Voici la course dans « Classement ».</p>';
  const LD = { pts: ['Points', p => E.pts(p.s) + p.s[1] / 1e3, p => E.pts(p.s)], g: ['Buts', p => p.s[1], p => p.s[1]], a: ['Passes', p => p.s[2], p => p.s[2]], d: ['Défenseurs', p => p.p === 'D' ? E.pts(p.s) : -1, p => E.pts(p.s)], pm: ['+/-', p => p.s[3], p => sg(p.s[3])], hit: ['Mises en échec', p => p.s[10], p => p.s[10]], blk: ['Tirs bloqués', p => p.s[11], p => p.s[11]], fo: ['Mises au jeu', p => p.s[13] >= S.r * 6 && p.s[13] ? p.s[12] / p.s[13] : -1, p => dec(p.s[12] / p.s[13] * 100, 1) + ' %'], an: ['Buts en avantage', p => p.s[6], p => p.s[6]], bg: ['Buts gagnants', p => p.s[9], p => p.s[9]], tir: ['Tirs', p => p.s[5], p => p.s[5]], tg: ['Temps de glace', p => p.s[0] >= S.r * .4 && p.s[0] ? p.s[14] / p.s[0] : -1, p => mmss(p.s[14] / p.s[0])], pun: ['Punitions', p => p.s[4], p => p.s[4]], rec: ['Recrues', p => p.age <= 26 && (p.sais || 0) <= 1 && !(p.car || []).some(c => c.s[0] > 25) ? E.pts(p.s) + p.s[1] / 1e3 : -1, p => E.pts(p.s)], gk: ['Gardiens'], po: ['Séries', p => p.q[0] ? E.pts(p.q) + p.q[1] / 1e3 : -1, p => E.pts(p.q)] };
  function meneurs() {
    const chips = `<div class="sub ldr9"><button data-a="ldr:apercu" aria-pressed="${ldr === 'apercu'}">Aperçu</button>${Object.entries(LD).filter(([k]) => k !== 'po' || S.po).map(([k, v]) => `<button data-a="ldr:${k}" aria-pressed="${ldr === k}">${v[0]}</button>`).join('')}</div>`; if (!S.r) return chips + '<p>Les statistiques arrivent après le premier match.</p>';
    if (ldr === 'apercu') return chips + cartesStats(S.P.filter(p => p.t >= 0), true);
    if (ldr === 'gk') return chips + goalT(S.P.filter(p => p.t >= 0 && p.p === 'G' && p.s[0] >= S.r * .3).sort((a, b) => E.sv(b.s) - E.sv(a.s)), 1);
    const [n, f, v] = LD[ldr], q = ldr === 'po' ? 'q' : 's', a = S.P.filter(p => p.t >= 0 && p.p !== 'G' && f(p) !== -1).sort((x, y) => f(y) - f(x)).slice(0, 25);
    return chips + `<table class="meneurs"><tr><th>Joueur</th><th>Éq.</th><th>PJ</th><th>B</th><th>A</th><th>${['pts', 'd', 'po', 'rec'].includes(ldr) ? 'PTS' : ({ Passes: 'P', 'Mises en échec': 'MÉ', 'Tirs bloqués': 'TB', 'Mises au jeu': '% MJ', 'Buts en avantage': 'BAN', 'Buts gagnants': 'BG', Tirs: 'TIR', 'Temps de glace': 'TG', Punitions: 'PUN' })[n] || n}</th></tr>${a.map((p, i) => `<tr class="${p.t === S.me ? 'me' : ''}" style="--eqc:${T(p.t).c1}"><td data-ab="${esc(T(p.t).ab)}">${i + 1}. ${lk(p)}</td><td>${T(p.t).ab}</td><td>${p[q][0]}</td><td>${p[q][1]}</td><td>${p[q][2]}</td><td><b>${v(p)}</b></td></tr>`).join('')}</table>`;
  }
  // La place sous le plafond : la barre montre la part déjà dépensée
  // Quand le club a un budget, c'est souvent lui qui manque avant le plafond : on montre la limite qui compte
  const limite52 = () => { const p = Contrats.espace(S, S.me), b = Finances.actif(S) ? S.fin.budget - Contrats.masse(S, S.me) : Infinity; return b < p ? ['Budget', b] : ['Plafond', p]; };
  const plafond43 = t => { const e = Contrats.espace(S, t), m = Contrats.masse(S, t); return `<div class="lab" style="margin:6px 0 2px"><span>Plafond</span><span><b class="${e < 0 ? 'neg' : ''}">${M$(Math.abs(e))}</b> ${e < 0 ? 'de trop' : 'libres'}</span></div><div class="bar"><i class="${e < 0 ? 'lo' : ''}" style="width:${Math.min(100, Math.round(m / (m + e) * 100))}%"></i></div>`; };
  /* Trente-deux clubs, c'est long à descendre : on choisit lesquels voir et dans quel ordre */
  const eq43 = { voir: 'tous', tri: 'rang' };
  const TRIS43 = { rang: 'Classement', plafond: 'Place sous le plafond', f: 'Attaque', d: 'Défense', g: 'Gardien', an: 'Avantage numérique', dn: 'Désavantage numérique' };
  function choixEquipes(sp) {
    const v = eq43.voir, k = eq43.tri, dg = t => t !== S.me && !E.humain(S, t), l = E.table(S).filter(({ t }) => v === 'tous' || (v[0] === 'd' ? T(t).div === +v[1] : dg(t) && Trade.situation(S, t) === v.slice(2)));
    const val = t => k === 'plafond' ? Contrats.espace(S, t) : k === 'an' || k === 'dn' ? -(sp[t][k]?.rang ?? 99) : E.teamOvr(S, t)[k];
    return k === 'rang' ? l : l.map(x => [val(x.t), x]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  }
  const filtre43 = () => { const o = (l, c) => l.map(([k, n]) => `<option value="${k}" ${k === c ? 'selected' : ''}>${n}</option>`).join('');
    return `<div class="f43"><label>Afficher<select class="club9" data-eq43="voir"><option value="tous">Toutes les équipes</option><optgroup label="Division">${o(E.DIVISIONS.map((n, k) => [`d${k}`, n]), eq43.voir)}</optgroup><optgroup label="Situation">${o([['s:acheteur', 'Acheteurs'], ['s:vendeur', 'Vendeurs'], ['s:indecis', 'Indécis']], eq43.voir)}</optgroup></select></label><label>Classer par<select class="club9" data-eq43="tri">${o(Object.entries(TRIS43), eq43.tri)}</select></label></div>`; };
  /* Les chiffres des clubs : [valeur, texte, le plus petit est le meilleur]. Sur téléphone, un groupe à la fois. */
  const fiche45 = a => a.join('-'), part45 = (a, b) => b ? 100 * a / b : null, pm45 = (x, n) => x.pj ? n / x.pj : null, cl45 = (x, n) => x.n ? n / x.n : null;
  // Une fiche se classe à la part des points gagnés, puis au nombre de matchs
  const pts45 = a => { const n = a[0] + a[1] + (a[2] || 0); return n ? (a[0] * 2 + (a[2] || 0)) / (n * 2) + n / 1e4 : null; };
  const d1_45 = n => n === null ? '-' : dec(n, 1), d2_45 = n => n === null ? '-' : dec(n);
  const COLS45 = {
    'BP/PJ': [x => pm45(x, x.bp), d2_45], 'BC/PJ': [x => pm45(x, x.bc), d2_45, 1], DIFF: [x => x.bp - x.bc, sg],
    'TIR/PJ': [x => pm45(x, x.tp), d1_45], 'TC/PJ': [x => pm45(x, x.tc), d1_45, 1], '%TIR': [x => part45(x.bp, x.tp), d1_45], '%ARR': [x => part45(x.tc - x.bc, x.tc), d1_45],
    '%AN': [x => part45(x.an, x.anx), d1_45], '%DN': [x => part45(x.dnx - x.dn, x.dnx), d1_45], '%MJ': [x => part45(x.mj, x.mjt), d1_45],
    'PUN/PJ': [x => cl45(x, x.pun), d1_45, 1], 'MÉ/PJ': [x => cl45(x, x.me), d1_45],
    '1er but': [x => pts45(x.pb), (n, x) => fiche45(x.pb)], 'Serrés': [x => pts45(x.un), (n, x) => fiche45(x.un)], 'Prol.': [x => pts45(x.pr), (n, x) => fiche45(x.pr)],
    '10 dern.': [x => pts45(x.dix), (n, x) => fiche45(x.dix)], 'Série': [x => x.suite, n => n > 0 ? `${n} V` : n < 0 ? `${-n} D` : '-']
  };
  const GR45 = [['Buts', 'DIFF', ['BP/PJ', 'BC/PJ', 'DIFF']], ['Tirs', 'TIR/PJ', ['TIR/PJ', 'TC/PJ', '%TIR', '%ARR']], ['Unités', '%AN', ['%AN', '%DN', '%MJ']], ['Physique', 'MÉ/PJ', ['PUN/PJ', 'MÉ/PJ']], ['Moments', '1er but', ['1er but', 'Serrés', 'Prol.']], ['Forme', '10 dern.', ['10 dern.', 'Série']]];
  let vue45 = 'cartes', tri45 = 'DIFF';
  const rang45 = (l, k) => { const [v, , bas] = COLS45[k], w = x => v(x) ?? (bas ? Infinity : -Infinity); return [...l].sort((a, b) => { const x = w(a), y = w(b); return (x === y ? 0 : bas ? x - y : y - x) || a.t - b.t; }); };
  const valeur45 = (x, k) => { const c = COLS45[k], n = c[0](x); return x.pj ? c[1](n, x) : '-'; };
  function tableau45() {
    const l = Pause.clubs(S);
    if (!l.some(x => x.pj)) return '<p style="padding-top:12px">Les statistiques arrivent après le premier match.</p>';
    const ici = GR45.find(g => g[2].includes(tri45)), noms = large.matches ? GR45.flatMap(g => g[2]) : ici[2], rangs = rang45(l, tri45);
    return `${large.matches ? '' : `<div class="sub gr45" role="group" aria-label="Colonnes">${GR45.map(g => `<button data-a="tri45:${g[1]}" aria-pressed="${g === ici}">${g[0]}</button>`).join('')}</div>`}
    <div class="scroll classement t45"><table><tr><th>Équipe</th>${noms.map(n => `<th><button class="lk" data-a="tri45:${n}" aria-pressed="${n === tri45}">${n}</button></th>`).join('')}</tr>${rangs.map((x, i) => `<tr class="${x.t === S.me ? 'me' : ''}" style="--eqc:${T(x.t).c1}"><td data-ab="${esc(T(x.t).ab)}"><i class="rg">${i + 1}</i>${crest(T(x.t), 24)}<button class="lk" data-a="team:${x.t}">${esc(T(x.t).ab)}</button></td>${noms.map(n => `<td>${n === tri45 ? `<b>${valeur45(x, n)}</b>` : valeur45(x, n)}</td>`).join('')}</tr>`).join('')}</table></div>
    <p class="mut">Touche un titre de colonne pour classer les clubs. BP : buts marqués. BC : buts accordés. TIR : tirs. TC : tirs reçus. %AN et %DN : réussite en avantage et en désavantage numérique. %MJ : mises au jeu gagnées. PUN : minutes de punition. MÉ : mises en échec. Les fiches se lisent victoires, défaites, défaites en prolongation. 1er but : quand le club marque le premier. Serrés : matchs finis avec un but d’écart. Prol. : prolongation et tirs de barrage.</p>`;
  }
  // Les chiffres d'un seul club, avec son rang dans la ligue
  function chiffres45(t) {
    const l = Pause.clubs(S), x = l[t]; if (!x.pj) return '';
    const u = { '%AN': ' %', '%DN': ' %', '%MJ': ' %' };
    return `<h2>Statistiques d’équipe</h2><ul class="ls eq45">${[['Buts marqués par match', 'BP/PJ'], ['Buts accordés par match', 'BC/PJ'], ['Tirs par match', 'TIR/PJ'], ['Tirs reçus par match', 'TC/PJ'], ['Avantage numérique', '%AN'], ['Désavantage numérique', '%DN'], ['Mises au jeu', '%MJ'], ['Punitions par match (min)', 'PUN/PJ'], ['Quand il marque le premier', '1er but'], ['Matchs serrés (un but d’écart)', 'Serrés'], ['Dix derniers matchs', '10 dern.']].map(([n, k]) => { const rien = COLS45[k][0](x) === null; return `<li><span class="g">${n}</span><span class="mut">${rien ? '' : nieme(rang45(l, k).indexOf(x) + 1)}</span><b>${rien ? '-' : valeur45(x, k) + (u[k] || '')}</b></li>`; }).join('')}</ul>`;
  }
  const equipes = () => { const choix = `<div class="sub" role="group" aria-label="Affichage">${[['cartes', 'Cartes'], ['stats', 'Statistiques']].map(([k, n]) => `<button data-a="vue45:${k}" aria-pressed="${vue45 === k}">${n}</button>`).join('')}</div>`; return choix + (vue45 === 'stats' ? tableau45() : cartes45()); };
  const cartes45 = () => { const sp = Pause.speciales(S), l43 = choixEquipes(sp); return `${filtre43()}${l43.length ? '' : '<p class="mut">Aucune équipe dans cette situation pour l’instant.</p>'}<div class="cols" style="padding-top:8px">${l43.map(x => { const o = E.teamOvr(S, x.t); return `<section class="eqc9" style="--a:${T(x.t).c1}" data-b1="${esc(T(x.t).ab)}"><button class="lk" data-a="team:${x.t}"><h3>${esc(T(x.t).city)} ${esc(T(x.t).nick)}</h3></button>${x.t === S.me || E.humain(S, x.t) ? '' : `<div class="dg9"><b>${Carriere.nomDG(x.t, S)}</b><span>${Carriere.DESCRIPTION(S.dgs[x.t].style)[0]} · relation ${Carriere.LIEN(Carriere.relation(S, x.t)).toLowerCase()} · ${Trade.SITUATIONS[Trade.situation(S, x.t)].toLowerCase()} · ${Carriere.PLANS[Carriere.planDe(S, x.t)][0].toLowerCase()}</span></div>`}${[['Attaque', o.f], ['Défense', o.d], ['Gardien', o.g]].map(([n, v]) => `<div class="lab" style="margin:6px 0 2px"><span>${n}</span><span>${Math.round(v)}</span></div><div class="bar"><i style="width:${Math.round((v - 60) * 2.6)}%"></i></div>`).join('')}${plafond43(x.t)}${[['Avantage numérique', sp[x.t].an], ['Désavantage numérique', sp[x.t].dn]].map(([n, v]) => v ? `<div class="lab an22b"><span>${n}</span><span><b>${dec(v.pct, 1)} %</b> · ${nieme(v.rang)}</span></div>` : '').join('')}</section>`; }).join('')}</div>`; };
  // Une saison par carte, aux couleurs du champion
  const palm = () => S.hist.length ? `<div class="pal9">${S.hist.map(h => {
    const c = S.teams[h.ct] || S.teams.find(t => `${t.city} ${t.nick}` === h.champ), an = saison(h.yr - S.yr), li = (n, v) => v ? `<li><span>${n}</span><b>${v}</b></li>` : '', [top, pts] = (h.top || '').split(', ');
    return `<article class="pal-c" style="--c1:${c?.c1 || 'var(--soft)'}"><header>${c ? crest(c, 46) : ''}<div><small>Saison ${h.yr} · ${an}</small><h3>${esc(h.champ)}</h3></div>${h.ct === S.me ? '<em>Ta Coupe</em>' : ''}</header>
      <ul>${li('Ton club', `${ords(h.my)} rang · ${h.pts} points`)}${li('Ta fiche', h.rec)}${li('Meilleur pointeur', `${esc(top)}${pts ? `, <span class="nw42">${esc(pts)}</span>` : ''}`)}${li('Joueur des séries', esc(h.mvp))}</ul></article>`; }).join('')}</div>` : '<p style="padding-top:12px">Ton palmarès se remplit à la fin de chaque saison.</p>';
  /* Une seule rangée d'onglets hors ordinateur : quatre boutons, le reste dans « Autres ». Pendant les séries, elles passent devant.
     Le quatrième bouton prend le nom de l'écran ouvert quand il vient du menu. */
  let autres52 = false;
  function onglets52(l) {
    if (large.matches || l.length <= 4) return subs('ligue', l);
    const tete = S.ph === 'playoffs' ? ['ser', 'men', 'eq'] : ['class', 'men', 'eq'], devant = tete.map(k => l.find(x => x[0] === k)).filter(Boolean), reste = l.filter(x => !devant.includes(x)), ici = reste.find(x => x[0] === sub.ligue);
    const b = ([k, n]) => `<button data-a="sub:ligue:${k}" aria-pressed="${sub.ligue === k}">${n}</button>`;
    return `<div class="o52"><div class="sub">${devant.map(b).join('')}<button class="aut52" data-a="autres52" aria-pressed="${!!ici}" aria-expanded="${autres52}">${ici ? ici[1] : 'Autres'}&nbsp;▾</button></div>${autres52 ? `<div class="m52">${reste.map(b).join('')}</div>` : ''}</div>`;
  }
  function ligue(TB) {
    // Séries et Palmarès n'apparaissent que lorsqu'il y a quelque chose à voir
    const vides = { ser: !S.po, pal: !S.hist.length };
    if (vides[sub.ligue]) sub.ligue = 'class';
    return onglets52([['class', 'Classement'], ['men', 'Meneurs'], ['eq', 'Équipes'], ['ser', 'Séries'], ['pal', 'Palmarès'], ['hist', 'Histoire']].filter(x => !vides[x[0]])) + { hist: histoire, class: () => classement(TB), men: meneurs, eq: equipes, ser: series, pal: palm }[sub.ligue](); }

  /* ---------- Histoire ---------- */
  const LIBELLES = { saisonPts: 'Points en une saison', saisonButs: 'Buts en une saison', saisonVict: 'Victoires d’un gardien', saisonBl: 'Blanchissages en une saison', matchPts: 'Points en un match', matchButs: 'Buts en un match', seriePts: 'Matchs d’affilée avec un point' };
  function arbreEchanges() {
    const l = Chronique.arbre(S);
    if (!l.length) return '<h2>Arbre des échanges</h2><p class="mut">Tes échanges apparaîtront ici, avec ce que chaque joueur et chaque choix est devenu.</p>';
    // Le même modèle que l'historique des transactions : le club, puis une rangée par joueur ou choix
    const un = e => {
      const p = e.i != null ? P(e.i) : null, m = /(\d)(?:re|e) ronde (\d{4})/i.exec(e.choix || ''), r = m && (m[1] === '1' ? '1re' : `${m[1]}e`);
      const ou = p ? (e.suite != null ? `parti à ${esc(T(e.suite).city)}` : p.t === -2 ? 'retraité' : p.t >= 0 ? esc(T(p.t).city) : p.t === -4 ? 'club-école' : p.t === -3 ? 'espoir' : 'sans club') : '';
      if (!e.choix) return `<li><b>${p.t === -2 ? '–' : E.ovr(p)}</b><button data-a="player:${p.i}">${nm(p)}</button><small>${ou}</small></li>`;
      const vrai = m && S.teams.find(t => e.choix.toLowerCase().includes(`(${t.ab.toLowerCase()})`)), quoi = m ? `Choix ${m[2]}${vrai ? ` de ${esc(vrai.city)}`.replace(/de (?=[AEIOUÉÈÎÔ])/, 'd’') : ''}` : esc(e.choix);
      return p ? `<li class="cx28"><b>${r || ''}</b><button data-a="player:${p.i}">${nm(p)}</button><small>${m ? `choix ${m[2]}` : quoi} · ${ou}</small></li>` : `<li class="cx28"><b>${r || ''}</b><span>${quoi}</span><small>à venir</small></li>`;
    };
    const cote = (cls, t, titre, x) => `<section class="${cls}"><h3>${crest(T(t), 30)}<span>${titre}</span></h3><ul>${x.map(un).join('') || '<li class="rien27">Rien en retour</li>'}</ul></section>`;
    return `<h2>Arbre des échanges</h2><p class="mut">Ce que chacun est devenu, avec sa cote d’aujourd’hui.</p><div class="liste27">${l.map(x => `<article class="h27" style="--c1:${T(x.de).c1}"><header><span>${x.an}</span></header>${cote('recu28', S.me, 'Tu as reçu', x.recu)}${cote('cede28', x.de, `Cédé à ${esc(T(x.de).city)}`, x.cede)}</article>`).join('')}</div>`;
  }
  function histoire() {
    Recits.assurer(S);
    const rec = Object.entries(LIBELLES).filter(([k]) => S.records[k]);
    const candidats = S.candidats.map(i => { const p = P(i), c = Recits.chezNous(S, p); return `<li><span class="g">${lk(p)} <span class="mut">n° ${p.n} · ${c.saisons} saisons, ${c.total} ${p.p === 'G' ? 'victoires' : 'points'} chez toi</span></span><span class="row"><button class="btn" data-a="chandail:${i}:1">Retirer le n° ${p.n}</button><button class="btn alt" data-a="chandail:${i}:0">Non</button></span></li>`; }).join('');
    return `${candidats ? `<h2>Cérémonie à décider</h2><ul class="ls">${candidats}</ul>` : ''}
    <h2>Chandails retirés</h2>${S.chandails.length ? `<div class="chandails">${S.chandails.map(x => `<div><b>${x.n}</b><strong>${esc(x.qui)}</strong><span>${x.saisons} saisons · ${x.total} ${x.g ? 'victoires' : 'points'}</span></div>`).join('')}</div>` : '<p class="mut">Aucun pour l’instant. Un retraité qui a marqué le club (3 saisons productives ou 6 saisons) pourra être honoré.</p>'}
    <h2>Meneurs de tous les temps : ${esc(me().nick)}</h2><div class="meneurs-club">${Chronique.meneurs(S).filter(x => x.l.length).map(x => `<div><h3>${x.titre}</h3><ol>${x.l.map(y => { const p = P(y.i); return `<li class="${p.t === S.me ? 'actif' : ''}">${lk(p)}<b>${y[x.k]}</b></li>`; }).join('')}</ol></div>`).join('')}</div><p class="mut">En surbrillance : encore dans ton club.</p>
    ${arbreEchanges()}
    <h2>Records de la ligue</h2>${rec.length ? `<ul class="ls">${rec.map(([k, n]) => { const r = S.records[k]; return `<li><span class="g">${n}<br><span class="mut">${lk(P(r.i), esc(r.qui))} (${esc(T(r.t >= 0 ? r.t : S.me).ab)}) · ${esc(r.detail)}</span></span><b class="gros">${r.v}</b></li>`; }).join('')}</ul>` : '<p class="mut">Les records s’écrivent au fil des matchs.</p>'}
    <h2>Rivalités</h2><ul class="ls">${Recits.rivalites(S).map(x => `<li ${bande(x.t)}><span class="g">${esc(T(x.t).city)}${x.series ? `<br><span class="mut">${x.series} série${x.series > 1 ? 's' : ''}, ${x.gagnees} gagnée${x.gagnees > 1 ? 's' : ''}</span>` : ''}</span><b>${x.v} V - ${x.d} D</b></li>`).join('')}</ul>`;
  }
  function ecole42(p) {
    const l = Ferme.saisons(S, p); if (!l.length) return '';
    const g = p.p === 'G', bas = s => g ? `<td>${s[1]}</td><td>${s[2] ? pct(1 - s[3] / s[2]) : '-'}</td>` : `<td>${s[1]}</td><td>${s[2]}</td><td>${s[1] + s[2]}</td>`, total = l[0].s.map((_, k) => l.reduce((n, x) => n + x.s[k], 0));
    return `<h2>Au club-école</h2><table class="tj9 ec42"><thead><tr><th>Saison</th><th>Éq.</th><th>PJ</th>${g ? '<th>V</th><th>% arr.</th>' : '<th>B</th><th>A</th><th>PTS</th>'}</tr></thead><tbody>${l.slice().reverse().map(x => `<tr${x.encours ? ' class="cours9"' : ''}><td>${x.an}-${String(x.an + 1).slice(-2)}</td><td>${esc(T(x.t).ab)}</td><td>${x.s[0]}</td>${bas(x.s)}</tr>`).join('')}${l.length > 1 ? `<tr class="tot42"><td>Total</td><td></td><td>${total[0]}</td>${bas(total)}</tr>` : ''}</tbody></table>`;
  }
  function carriere(p) {
    // La saison en cours ferme la liste ; un échange en cours d'année ajoute une ligne par club
    const l = [...Recits.parClub(p.car || []), ...(S.archive === S.yr ? [] : E.etapes(p).map(x => ({ an: `${2025 + S.yr}-${String(26 + S.yr).slice(-2)}`, ...x, sal: p.k?.sal })))], g = p.p === 'G';
    const fil = [...[Parcours.repeche(S, p)].filter(Boolean).map(r => [String(r.an), `Repêché au ${nieme(r.rang)} rang par ${T(r.t).city}`]), ...(p.fil || [])];
    const parcours = fil.length ? `<h2>Son parcours</h2><ul class="parcours">${fil.slice().reverse().map(([an, x]) => `<li><time>${esc(an)}</time><span>${esc(x)}</span></li>`).join('')}</ul>` : '';
    if (!l.length) return parcours;
    const tot = i => l.reduce((n, x) => n + x.s[i], 0);
    const ligne = x => g ? `<td>${x[1]}</td><td>${x[6]}</td><td>${x[4] ? pct(E.sv(x)) : '-'}</td>` : `<td>${x[1]}</td><td>${x[2]}</td><td><b>${x[1] + x[2]}</b></td><td>${x[4]}</td>`;
    const total = Array.from({ length: l[0].s.length }, (_, i) => tot(i));
    // Ses séries, année par année : le club de la fin de saison
    const se = [...(p.car || []).filter(x => x.q?.[0]).map(x => [x.an, x.t, x.q]), ...(S.archive !== S.yr && p.q?.[0] ? [[`${2025 + S.yr}-${String(26 + S.yr).slice(-2)}`, p.t >= 0 ? p.t : p.eq, p.q]] : [])], totQ = se.length ? se[0][2].map((_, i) => se.reduce((n, x) => n + (x[2][i] || 0), 0)) : [];
    const series43 = se.length ? `<h2>En séries</h2><div class="scroll"><table class="car"><tr><th>Saison</th><th>Éq.</th><th>PJ</th>${g ? '<th>V</th><th>BL</th><th>%ARR</th>' : '<th>B</th><th>A</th><th>PTS</th><th>PUN</th>'}</tr>${se.map(([an, t, q]) => `<tr><td>${an}</td><td>${t == null ? '–' : esc(T(t).ab)}</td><td>${q[0]}</td>${ligne(q)}</tr>`).join('')}${se.length > 1 ? `<tr class="me"><td>Total</td><td></td><td>${totQ[0]}</td>${ligne(totQ)}</tr>` : ''}</table></div>` : '';
    return `<h2>Carrière</h2><div class="scroll"><table class="car"><tr><th>Saison</th><th>Éq.</th><th>PJ</th>${g ? '<th>V</th><th>BL</th><th>%ARR</th>' : '<th>B</th><th>A</th><th>PTS</th><th>PUN</th>'}<th>Salaire</th></tr>${l.map(x => `<tr><td>${x.an}</td><td>${esc(T(x.t).ab)}</td><td>${x.s[0]}</td>${ligne(x.s)}<td>${x.sal ? M$(x.sal) : '-'}</td></tr>`).join('')}<tr class="me"><td>Carrière</td><td></td><td>${total[0]}</td>${ligne(total)}<td></td></tr></table></div>${series43}${parcours}`;
  }

  /* ---------- Échanges ---------- */
  const nbOffres = () => (S.offres || []).length;
  const fiche = (i, sens) => { const p = P(i), s = p.s; return `<button class="jt ${sens}" data-a="player:${i}"><span class="lbl">${sens === 'in' ? 'Tu reçois' : 'Tu cèdes'}</span><b>${full(p)}</b><small>${poste52(p)} · cote ${E.ovr(p)} · pot. ${pot9(p)} · ${p.age} ans</small><small>${M$(Contrats.coup(p))} × ${p.k.an} an${p.k.an > 1 ? 's' : ''}${volet(p)}${p.k.cl ? ' · ' + p.k.cl : ''}</small><small>${p.p === 'G' ? `${s[0]} PJ, ${s[4] ? pct(E.sv(s)) : '-'}` : `${s[0]} PJ, ${s[1]} B, ${s[2]} A`}${p.inj ? ` · blessé ${p.inj} j` : ''}</small></button>`; };
  // La valeur d'un choix dépend du club d'où il vient : son rang au classement
  const rangClub = t => { const T = E.table(S), x = T.find(l => l.t === t); return x && x.w + x.l + x.o ? T.indexOf(x) + 1 : 0; };
  const rangChoix = c => { if (c.comp || c.droit !== undefined) return ''; const r = rangClub(c.orig); return r ? `${r}${r === 1 ? 'er' : 'e'} sur ${S.teams.length}` : ''; };
  const jeton = (id, sens) => { const c = Repechage.parId(S, id); return c ? `<div class="jt ${sens}"><span class="lbl">${sens === 'in' ? 'Tu reçois' : 'Tu cèdes'}</span><b>${esc(Repechage.nomChoix(S, c))}</b><small>${c.droit !== undefined ? 'Repêché par ' : 'Choix de '}${esc(S.teams[c.orig].city)}${rangChoix(c) ? ` · ${rangChoix(c)} au classement` : ''}</small></div>` : ''; };
  const lot = (i, id, sens) => `<div class="lot">${i != null ? fiche(i, sens) : ''}${id != null ? jeton(id, sens) : ''}</div>`;
  /* Comparaison habileté par habileté : un tableau, la barre part du centre vers le meilleur des deux. */
  const sansBalise = x => String(x).replace(/<[^>]*>/g, '');
  function faceAface(i, j) {
    const a = P(i), b = P(j), N = a.p === 'G' ? E.GK : E.SK, rangPot = p => 'EDCBA'.indexOf(Potentiel.vu(S, p).lettre);
    const mixte = (a.p === 'G') !== (b.p === 'G');
    // ecart > 0 : le joueur reçu est meilleur ; ech = écart qui remplit la moitié de la barre ; delta = texte de la colonne Écart
    const ligne = (nom, va, vb, ecart, ech, delta) => { const n = Math.min(100, Math.abs(ecart) / ech * 100), c = ecart > 0 ? 'd' : ecart < 0 ? 'g' : '';
      return `<div class="cmp" role="img" aria-label="${nom} : ${a.l} ${sansBalise(va)}, ${b.l} ${sansBalise(vb)}"><span>${nom}</span><b class="${c === 'g' ? 'mieux' : ''}">${va}</b><div class="axe">${c ? `<i class="${c}" style="width:${Math.max(4, n) / 2}%"></i>` : ''}</div><b class="${c === 'd' ? 'mieux' : ''}">${vb}</b><em class="${c === 'd' ? 'V' : c === 'g' ? 'D' : 'P'}">${delta}</em></div>`; };
    const num = (nom, va, vb, ecart, ech) => ligne(nom, va, vb, ecart, ech, ecart ? sg(ecart) : '=');
    const sal = Contrats.coup(a) - Contrats.coup(b);
    const paires = mixte ? [] : familles(a).map(([nom, l]) => [nom, moyenne(a, l), moyenne(b, l)]), plus = paires.filter(x => x[2] > x[1]).length, moins = paires.filter(x => x[1] > x[2]).length;
    return `<div class="cmps"><div class="cmp tete-cmp"><b>${esc(a.l)}<small>tu cèdes</small></b><b>${esc(b.l)}<small>tu reçois</small></b><em>Écart</em></div>
    ${num('Cote', E.ovr(a), E.ovr(b), E.ovr(b) - E.ovr(a), 15)}${ligne('Potentiel', pot9(a), pot9(b), rangPot(b) - rangPot(a), 3, rangPot(b) === rangPot(a) ? '=' : sg(rangPot(b) - rangPot(a)))}${ligne('Âge', a.age, b.age, a.age - b.age, 10, b.age === a.age ? '=' : sg(b.age - a.age))}${ligne('Salaire (M$)', dec(Contrats.coup(a) / 1000), dec(Contrats.coup(b) / 1000), sal, 5000, sal ? (sal > 0 ? '−' : '+') + dec(Math.abs(sal) / 1000) : '=')}${mixte ? '' : num(a.p === 'G' ? 'Victoires' : 'Points', a.p === 'G' ? a.s[1] : E.pts(a.s), b.p === 'G' ? b.s[1] : E.pts(b.s), a.p === 'G' ? b.s[1] - a.s[1] : E.pts(b.s) - E.pts(a.s), 20)}
    ${mixte ? '<p class="mut" role="note">Un gardien et un patineur n’ont pas les mêmes habiletés : elles ne se comparent pas.</p>' : `<h2>Habiletés (sur 99)</h2>${paires.map(([n, x, y]) => num(n, x, y, y - x, 25)).join('')}
    <p class="mut">Familles à l’avantage du joueur reçu : ${plus}. Du joueur cédé : ${moins}.</p>`}</div>`;
  }
  // Ce que le DG adjoint ferait, en deux phrases
  const avisAdjoint = o => { const a = Conseiller.avis(S, o); return a ? `<div class="avis9"><b>Ton DG adjoint</b><p>${esc(a.texte[0])}</p><p class="dit9">${esc(a.texte[1])}</p></div>` : ''; };
  const offre = o => `<div class="offre"><b>${tm(T(o.de), 1)}</b>${o.contre ? ' <span class="genre">Contre-proposition</span>' : ''}<div class="deux">${o.lot ? [['miens', 'cm', 'out'], ['leurs', 'cl', 'in']].map(([j, c, sens]) => `<div class="lot">${o.lot[j].map(i => fiche(i, sens)).join('')}${o.lot[c].map(id => jeton(id, sens)).join('')}</div>`).join('') : lot(o.veut, o.cm, 'out') + lot(o.donne, o.cl, 'in')}</div>${o.veut != null && o.donne != null ? `<details><summary>Comparer les habiletés</summary>${faceAface(o.veut, o.donne)}</details>` : ''}${avisAdjoint(o)}<p class="mut">L'offre expire dans ${o.fin - S.d} jour${o.fin - S.d > 1 ? 's' : ''}.</p><div class="row"${E.gel(S) ? ' style="display:none"' : ''}><button class="btn" data-a="oui:${o.id}">Accepter</button><button class="btn alt" data-a="modifier:${o.id}">Contre-offre</button><button class="btn alt" data-a="non:${o.id}">Refuser</button></div></div>`;
  /* L'historique des transactions : une carte par échange, une rangée par club */
  let histoMax = 30;
  // La date est gardée en mots, dans la langue du moment : on la relit, puis on l'écrit dans la langue d'aujourd'hui
  function dateHisto(d) {
    const mois = l => [...Array(12)].map((_, m) => new Date(Date.UTC(2026, m, 15)).toLocaleDateString(l, { month: 'long', timeZone: 'UTC' }).toLowerCase()), rang = m => Math.max(mois('fr').indexOf(m.toLowerCase()), mois('en').indexOf(m.toLowerCase()));
    const a = d.match(/^(\d+)(?:er)? (\p{L}+),? (\d{4})$/u), b = d.match(/^(\p{L}+) (\d+),? (\d{4})$/u), m = a ? rang(a[2]) : b ? rang(b[1]) : -1;
    if (m >= 0) return new Date(Date.UTC(+(a || b)[3], m, +(a ? a[1] : b[2]))).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(/^1 /, '1er ');
    const n = d.split(' ').pop();
    return /^(Saison|Season) /.test(d) ? `Saison ${n}` : /^(Été|Summer) /.test(d) ? `Été ${n}` : /^Septemb(re|er) /.test(d) ? `Septembre ${n}` : d;
  }
  function historique() {
    const l = [...Trade.histo(S)].reverse(), v = sub.histo === 'miens' ? 'miens' : 'tous', a = x => x.x.some(([t]) => t === S.me), vus = l.filter(x => v === 'tous' || a(x));
    const joueur = ([i, n, pos, cote, sal, an]) => `<li><b>${cote || '–'}</b><button data-a="player:${i}">${esc(n)}</button><small>${pos}${sal ? ` · ${M$(sal)} × ${an}` : ''}</small></li>`;
    const de = c => `${/^[aeiouyéèêîô]/i.test(c) ? 'd’' : 'de '}${esc(c)}`, aClub = t => `à ${esc(T(t).city)}`;
    // Le club d'origine d'un choix : dit seulement quand il n'est pas évident
    const rg28 = n => n === 1 ? '1re' : `${n}e`, cond28 = (r, etat, t, dit) => etat === 1 ? (dit ? `${rg28(r - 1)} si séries` : `${rg28(r - 1)} si ${esc(T(t).city)} en séries`) : etat === 2 ? `monté en ${rg28(r - 1)}` : etat ? `reste en ${rg28(r)}` : '';
    const choix = autres => ([r, an, orig, i, etat, , t]) => i != null ? `<li class="cx28"><b>${pot9(P(i))}</b><button data-a="player:${i}">${esc(an)}</button><small>droits</small></li>` : `<li class="cx28"><b>${r === 1 ? '1re' : `${r}e`}</b><span>${an ? `Choix ${an}` : 'Choix au repêchage'}</span><small>${[autres.includes(orig) || etat === 1 ? '' : de(T(orig).city), cond28(r, etat, t, autres.includes(orig))].filter(Boolean).join(' · ')}</small></li>`;
    const bloc = (cls, t, titre, js, cs, autres) => `<section class="${cls}"><h3>${crest(T(t), 30)}<span>${titre}</span></h3><ul>${js.map(joueur).join('')}${cs.map(choix(autres)).join('') || (js.length ? '' : '<li class="rien27">Rien en retour</li>')}</ul></section>`;
    // À deux clubs, ma transaction se lit de mon côté. À trois, chaque club dit ce qu'il reçoit.
    const corps = x => {
      const duo = x.x.length === 2, ids = x.x.map(k => k[0]), moi = x.x.find(k => k[0] === S.me), eux = x.x.find(k => k[0] !== S.me);
      if (moi && duo) return bloc('recu28', S.me, 'Tu reçois', moi[1], moi[2], [eux[0]]) + bloc('cede28', eux[0], `Tu cèdes ${aClub(eux[0])}`, eux[1], eux[2], [S.me]);
      return x.x.map(([t, js, cs]) => bloc(t === S.me ? 'recu28' : '', t, t === S.me ? 'Tu reçois' : `${esc(T(t).city)} reçoit`, js, cs, duo ? ids.filter(z => z !== t) : [])).join('');
    };
    return `<h2>Historique des transactions</h2>
      <div class="sub f27">${[['tous', 'Toutes'], ['miens', 'Mes transactions']].map(([k, n]) => `<button data-a="sub:histo:${k}" aria-pressed="${k === v}">${n}</button>`).join('')}</div>
      <div class="liste27">${vus.slice(0, histoMax).map(x => `<article class="h27 ${a(x) ? 'moi27' : ''}"><header><span>${esc(dateHisto(x.d))}</span>${a(x) && v === 'tous' ? '<em>Ma transaction</em>' : ''}</header>${corps(x)}</article>`).join('')}</div>
      ${vus.length ? '' : `<p class="mut">${v === 'miens' ? 'Tu n’as conclu aucun échange pour l’instant.' : 'Aucun échange pour l’instant.'} Les prochains s’afficheront ici, avec les cotes et les salaires du moment.</p>`}
      ${vus.length > histoMax ? '<button class="btn alt large-plein" data-a="histoplus">Voir plus</button>' : ''}`;
  }
  function ech() {
    const nb = Trade.bloc(S).length + Trade.blocChoix(S).length;
    if (vueEch === 'bloc') return `<div class="ch38"><button class="btn alt" data-a="voirech:table">‹ Table d’échange</button></div>${blocEchange()}`;
    return tableEch(`<button class="btn alt" data-a="voirech:bloc">Mon bloc${nb ? ` (${nb})` : ''}</button>`);
  }
  function tableEch(versBloc) {
    const a = S.offres || [], fini = !Trade.ouvert(S);
    // Ce qui attend une réponse passe avant la table pour en proposer une
    const date9 = fini || S.ph === 'intersaison' ? '' : (n => n > 1 ? `limite : ${n} matchs` : n === 1 ? 'limite : prochain match' : 'limite : aujourd’hui')(Trade.limite(S) - S.r);
    const recues = !a.length && date9 ? '' : `<h2>Offres reçues${a.length ? ` (${a.length})` : ''}</h2><p>${fini ? 'La date limite des échanges est passée : le marché rouvre à la saison morte.' : S.ph === 'intersaison' ? 'C’est la saison morte : le marché est ouvert.' : `Date limite : le ${Trade.limite(S)}e match (${Trade.limite(S) - S.r} à jouer).`}</p>${a.length ? a.map(offre).join('') : fini ? '' : '<p class="mut">Aucune offre en attente.</p>'}`;
    // Le jour de la date limite, la table d'échange garde un chemin direct vers la journée
    const retour = Trade.enCours(S) ? '<button class="btn large-plein" data-a="retourdl">‹ Retour à la date limite</button>' : '';
    if (E.gel(S)) return `<div class="ch38">${versBloc}</div><h2>Gel des Fêtes</h2><p>Du 20 au 27 décembre, personne ne peut échanger ni renvoyer un joueur. Le marché rouvre le 28.</p>${a.length ? `<h2>Offres reçues (${a.length})</h2><p class="mut">Elles attendent : tu pourras y répondre le 28.</p>${a.map(offre).join('')}` : ''}`;
    return `${retour}${fini ? `<div class="ch38">${versBloc}</div>` : ''}${recues}${fini ? '' : proposition(versBloc, a.length ? '' : date9, !!recues)}`;
  }
  // Le bloc d'échange : qui est disponible, l'intérêt qu'il suscite, les offres reçues
  // Un choix en pastille : année, ronde et club d'origine s'il vient d'ailleurs
  const court = c => `${2026 + c.an} · ${c.ronde === 1 ? '1re' : c.ronde + 'e'}${c.orig !== c.t ? ` ${T(c.orig).ab}` : ''}`;
  const pastilleChoix = (id, act, pris) => `<button data-a="${act}" aria-pressed="${!!pris}">${court(Repechage.parId(S, id))}</button>`;
  // Une rangée par année : la liste des choix reste courte
  function choixParAn() {
    const ans_ = {};
    for (const c of Repechage.choixDe(S, S.me)) { const [an, ...reste] = court(Repechage.parId(S, c.id)).split(' · '); (ans_[an] ||= []).push(`<button data-a="blocchoix:${c.id}" aria-pressed="${Trade.blocChoix(S).includes(c.id)}">${reste.join(' · ')}</button>`); }
    return Object.entries(ans_).map(([an, l]) => `<div class="an9"><b>${an}</b><div>${l.join('')}</div></div>`).join('');
  }
  // Le bloc des autres, une équipe à la fois
  const vueBloc = { cote: 'moi', t: null };
  function blocAutres() {
    const clubs = S.teams.filter(t => t.id !== S.me).map(t => ({ t, j: Trade.blocDe(S, t.id), c: Trade.choixDispo(S, t.id), dg: E.humain(S, t.id) })).sort((a, b) => b.dg - a.dg || a.t.city.localeCompare(b.t.city));
    const x = clubs.find(k => k.t.id === vueBloc.t) || clubs.find(k => k.j.length) || clubs[0], ouvert = Trade.ouvert(S) ? '' : 'disabled';
    return `<select class="club9" data-bloct aria-label="Équipe">${clubs.map(k => `<option value="${k.t.id}" ${k === x ? 'selected' : ''}>${esc(k.t.city)}${k.dg ? ' (DG adverse)' : ''} · ${k.j.length} joueur${k.j.length > 1 ? 's' : ''}, ${k.c.length} choix</option>`).join('')}</select>
    <ul class="rangs">${x.j.map(P).map(p => `<li><b class="cote9">${E.ovr(p)}${fleche(p)}</b><button class="corps" data-a="player:${p.i}"><span>${full(p)}</span><small>${poste52(p)} · ${p.age} ans · pot. ${pot9(p)}</small><small>${M$(Contrats.coup(p))} · ${ans(p.k.an)}${volet(p)}</small></button><button class="btn alt" data-a="viser:${p.i}" ${ouvert}>Proposer</button></li>`).join('') || '<li class="mut">Aucun joueur disponible.</li>'}</ul>
    <h2>Choix disponibles</h2>${x.c.length ? `<div class="pastilles">${x.c.map(id => pastilleChoix(id, `viserchoix:${x.t.id}:${id}`)).join('')}</div><p class="mut">Touche un choix pour le mettre sur la table.</p>` : '<p class="mut">Aucun.</p>'}`;
  }
  function blocEchange() {
    const onglets = `<div class="tq28"><div class="pastilles">${[['moi', 'Mon bloc'], ['eux', 'Les autres équipes']].map(([k, n]) => `<button data-a="bloccote:${k}" aria-pressed="${vueBloc.cote === k}">${n}</button>`).join('')}</div>${aide28('bloc', 'le bloc d’échange')}</div>`;
    if (vueBloc.cote === 'eux') return onglets + blocAutres();
    const l = Trade.bloc(S).map(P), ligne = (p, dedans) => {
      const x = Trade.interet(S, p), recues = (S.offres || []).filter(o => o.veut === p.i).length;
      return `<li><b class="cote9">${E.ovr(p)}${fleche(p)}</b><button class="corps" data-a="player:${p.i}"><span>${full(p)}</span><small>${poste52(p)} · ${p.age} ans · ${p.k?.an ? `${M$(Contrats.coup(p))} × ${p.k.an}` : 'sans contrat'}</small></button><span class="int9 n${x.niveau}">${x.texte}${x.raisons.length ? `<span class="mut">${x.raisons.join(', ')}</span>` : ''}</span><div class="actes9">${dedans && recues ? `<button class="btn" data-a="voir:ech">${recues} offre${recues > 1 ? 's' : ''}</button>` : ''}<button class="btn alt" data-a="offrirj:${p.i}" ${Trade.ouvert(S) ? '' : 'disabled'}>Sonder les clubs</button><button class="btn alt" data-a="bloc:${p.i}">${dedans ? 'Retirer' : 'Annoncer'}</button></div></li>`;
    };
    const listeBloc = (j, dedans) => POSITIONS9.map(([c, n]) => [n, j.filter(p => E.cat(p) === c)]).filter(x => x[1].length).map(([n, g]) => `<h3 class="grp9"><span>${n}</span><span>${g.length}</span></h3><ul class="mv9 bloc9">${g.map(p => ligne(p, dedans)).join('')}</ul>`).join('');
    const reste = E.roster(S, S.me).filter(p => p.k?.an && !l.includes(p)).sort((a, b) => E.ovr(b) - E.ovr(a));
    const nbc = Trade.blocChoix(S).length;
    return `${onglets}${Trade.ouvert(S) ? '' : '<p class="neg">Le marché est fermé : aucune offre avant sa réouverture.</p>'}
    <h2>Annoncés <span class="mut">${l.length} sur ${Trade.MAX_BLOC}</span></h2>${l.length ? listeBloc(l.slice().sort((a, b) => E.ovr(b) - E.ovr(a)), true) : '<p class="mut">Personne sur le bloc.</p>'}
    <details class="autres-scores"><summary>Mes choix au repêchage${nbc ? ` · ${nbc} annoncé${nbc > 1 ? 's' : ''}` : ''}</summary>${choixParAn()}</details>
    <h2>Ajouter un joueur</h2>${listeBloc(reste, false)}`;
  }
  const volet = p => p.k?.an && (p.k.v2 || p.k.type === 'ELC') ? ' · 2 volets' : '';
  // Retenue de salaire : on tape le montant, le jeu calcule le pourcentage (50 % au plus)
  const montantRetenu = (p, pct) => Math.round(p.k.sal * (pct || 0) / 100);
  const enPct = (p, texte) => { const m = Math.round(parseFloat(String(texte).replace(',', '.').replace(/[^\d.]/g, '')) * 1000) || 0; return Math.min(50, Math.max(0, m / p.k.sal * 100)); };
  const retenue = (nom, attr, p, pct) => `<label>${nom} (M$)<input class="retenue" ${attr} inputmode="decimal" autocomplete="off" value="${p && pct ? String(montantRetenu(p, pct) / 1000).replace('.', ',') : ''}" placeholder="${p ? '0' : 'Choisis un joueur'}" ${p ? '' : 'disabled'}>${p ? `<small class="mut">${pct ? `${String(Math.round(pct * 10) / 10).replace('.', ',')} % · ${M$(p.k.sal - montantRetenu(p, pct))} comptent pour le club qui le reçoit` : `Maximum ${M$(Math.floor(p.k.sal / 2))} (50 %)`}</small>` : ''}</label>`;
  // La table d'échange : on ajoute d'un toucher, l'échange reste visible, l'intérêt de l'autre DG se lit en direct
  const tableVide = t => ({ t, cote: 'moi', miens: [], leurs: [], cm: [], cl: [], cond: [], ret: {}, b: -1, bp: 25, msg: '' });
  let prop = tableVide(null);
  // Changer de club garde ce que je donne ; seul leur côté se vide
  const memeCote = t => ({ ...tableVide(t), miens: prop.miens, cm: prop.cm, cond: (prop.cond || []).filter(id => prop.cm.includes(id)), ret: Object.fromEntries(Object.entries(prop.ret).filter(([i]) => prop.miens.includes(+i))), vues: { moi: prop.vues?.moi }, cote: prop.miens.length + prop.cm.length ? 'eux' : prop.cote === 'offre' ? 'moi' : prop.cote });
  // Le comparatif reste comme le DG les a laissés, même quand la table se redessine
  let voirComp = true;
  document.addEventListener('toggle', e => {
    const d = e.target;
    if (d.classList?.contains('comp9')) voirComp = d.open;
  }, true);
  const entre = () => !!lg && prop.t === autreDg();
  const offreTable = () => ({ t: prop.t, miens: prop.miens, leurs: prop.leurs, cm: prop.cm, cl: prop.cl, cond: entre() ? [] : prop.cond || [], ret: prop.ret, tiers: prop.b >= 0 && prop.leurs.length === 1 ? { t: prop.b, pct: enPct(P(prop.leurs[0]), prop.bpm) || 25 } : null });
  /* Sa contre-offre : ce qui change, et trois réponses. Elle reste à l'écran tant que la table montre l'offre envoyée. */
  const contreVue = () => { const c = !entre() && ContreOffre.active(S); return c && c.t === prop.t ? c : null; };
  const surTable = (T, plus = {}) => ({ ...tableVide(T.t), miens: [...T.miens], leurs: [...T.leurs], cm: [...T.cm], cl: [...T.cl], cond: [...T.cond], ret: { ...T.ret }, ...(T.tiers ? { b: T.tiers.t, bpm: String(montantRetenu(P(T.leurs[0]), T.tiers.pct) / 1000).replace('.', ',') } : {}), cote: 'offre', vues: prop.vues, origine: prop.origine, ...plus });
  // Le calcul peut prendre une seconde sur un vieux téléphone : le bouton le dit
  function demanderPrix() {
    if (!prop.leurs.length && !prop.cl.length) return fenetre('Demander son prix', `<p>Choisis d’abord un joueur ou un choix de ${esc(T(prop.t).city)} dans « Je reçois ».</p><p class="mut">Le DG te dira ce qu’il veut en retour. Tu n’as rien à offrir avant.</p><div class="pied9"><button class="btn" data-a="close">Compris</button></div>`);
    const b = app.querySelector('[data-a="prix"]'); if (b) { b.textContent = 'Il réfléchit…'; b.disabled = true; }
    setTimeout(repondrePrix, 40);
  }
  function repondrePrix() {
    const r = ContreOffre.demander(S, offreTable());
    prop.cote = 'offre'; prop.msg = r.raison || '';
    save(); draw(); (app.querySelector('.co21') || app.querySelector('.bac9 [role="status"]'))?.scrollIntoView({ block: 'center' });
  }
  function carteContre(c) {
    const ville = esc(T(c.t).city), de9 = /^[aeiouyéèêîôh]/i.test(T(c.t).city) ? `d’${ville}` : `de ${ville}`, qui = `${Carriere.nomDG(c.t, S)}, ${Carriere.DESCRIPTION(S.dgs[c.t].style)[0].toLowerCase()}`;
    if (c.fin) return `<section class="co21" role="status"><h3>Dernier mot ${de9}</h3><span class="qui21">${qui}</span><blockquote>« ${esc(c.q)} »</blockquote><p class="fin21">Dossier fermé jusqu’au ${Carriere.dateDe(S, c.jusqua)}. Les autres clubs t’écoutent encore.</p><div class="bt21"><button class="btn" data-a="contre:autre">Autre club</button><button class="btn alt" data-a="contre:non">Fermer</button></div></section>`;
    if (c.non) { const a = c.autre != null && P(c.autre).t === c.t ? P(c.autre) : null;
      return `<section class="co21" role="status"><h3>Réponse ${de9}</h3><span class="qui21">${qui}</span><blockquote>« ${esc(c.q)} »</blockquote><div class="bt21">${a ? `<button class="btn" data-a="contre:plutot">Parler de ${esc(a.l)}</button>` : ''}<button class="btn alt" data-a="contre:non">${c.genre === 'deja' ? 'Revenir à l’offre' : 'Fermer'}</button></div></section>`; }
    const quoi = k => k.i !== undefined ? `${esc(P(k.i).l)} <em>${E.ovr(P(k.i))} · ${pot9(P(k.i))}</em>` : (x => x.droit !== undefined ? `Droits : ${esc(P(x.droit).l)} <em>${pot9(P(x.droit))}</em>` : esc(Repechage.nomChoix(S, x)))(Repechage.parId(S, k.id));
    const dit = { '-eux': `Reste à ${ville}`, '+eux': 'Offert à la place', '-moi': 'Reste chez toi', '+moi': 'Tu l’ajoutes' };
    const apres = Trade.evaluer(S, c.T);
    return `<section class="co21" role="status"><h3>${c.genre === 'prix' ? 'Le prix' : 'Contre-offre'} ${de9}</h3><span class="qui21">${qui}</span><blockquote>« ${esc(c.q)} »</blockquote><ul>${c.l.map(([s, cote, k]) => `<li class="${s === '-' ? 'moins' : 'plus'}"><i>${s === '-' ? '−' : '+'}</i><span><b>${quoi(k)}</b><small>${dit[s + cote]}</small></span></li>`).join('')}</ul>${avisAdjoint(ContreOffre.enOffre(c))}<p class="fin21">Le reste ne change pas. Offre valable jusqu’à demain. Ton plafond après : <b>${M$(apres.apres)}</b></p><div class="bt21"><button class="btn" data-a="contre:ok">Accepter</button><button class="btn alt" data-a="contre:ajuster">Ajuster</button>${c.suivant ? '<button class="btn alt" data-a="contre:suivant">Autre façon</button>' : ''}<button class="btn alt" data-a="contre:non">Refuser</button></div></section>`;
  }
  function gesteContre(quoi) {
    const c = ContreOffre.active(S);
    if (!c) { draw(); return toast('Cette contre-offre ne tient plus.'); }
    if (quoi === 'ok') { prop = surTable(c.T); return soumettre(); }
    if (quoi === 'suivant') { ContreOffre.autrePrix(S); save(); draw(); return app.querySelector('.co21')?.scrollIntoView({ block: 'center' }); }
    if (quoi === 'plutot') { const i = c.autre; S.contre = null; prop.leurs = [i]; prop.cl = []; prop.ret = {}; prop.b = -1; return demanderPrix(); }
    if (quoi === 'ajuster') prop = surTable(c.T, { msg: 'Voici sa version. Change ce que tu veux, puis envoie.' });
    else if (quoi === 'revoir') prop = surTable(c.envoye);
    else { S.contre = null; save(); if (c.fin) { prop.leurs = []; prop.cl = []; prop.ret = {}; prop.b = -1; } }
    draw();
    const club = quoi === 'autre' && app.querySelector('.club9');
    if (club) { club.scrollIntoView({ block: 'center' }); club.focus(); } else montrerOffre();
  }
  function proposition(versBloc, date9, titre) {
    const equipes = S.teams.filter(t => t.id !== S.me);
    // Au retour dans la partie, une contre-offre qui tient encore revient sur la table
    if (prop.t === null && ContreOffre.active(S)) prop = surTable(S.contre.envoye);
    if (prop.t === null || prop.t === S.me) prop.t = equipes[0].id;
    prop.miens = prop.miens.filter(i => P(i).t === S.me); prop.leurs = prop.leurs.filter(i => P(i).t === prop.t);
    prop.cm = prop.cm.filter(id => Repechage.parId(S, id)?.t === S.me); prop.cl = prop.cl.filter(id => Repechage.parId(S, id)?.t === prop.t);
    const dg = S.dgs[prop.t], fiche9 = Carriere.DESCRIPTION(dg.style);
    const carte = E.humain(S, prop.t) ? (date9 ? `<p class="mut">${date9}</p>` : '') : `<details class="dg9" ${matchMedia('(max-width:899px)').matches ? '' : 'open'}><summary><b>${Carriere.nomDG(prop.t, S)}</b> · ${fiche9[0].toLowerCase()}${date9 ? ` · ${date9}` : ''}</summary><span> ${Trade.SITUATIONS[Trade.situation(S, prop.t)].toLowerCase()}, cherche ${Trade.besoin(S, prop.t).quoi} · plan : ${Carriere.PLANS[Carriere.planDe(S, prop.t)][0].toLowerCase()} · relation ${Carriere.LIEN(Carriere.relation(S, prop.t)).toLowerCase()}</span></details>`;
    const liste = (t, k, ids, choisis) => {
      const picks = Repechage.choixDe(S, t), droits = Repechage.espoirs(S, t);
      const rangee = (cle, val, gros, nom, detail, pris) => `<li class="${pris ? 'pris' : ''}"><b class="cote9">${gros}</b><button class="corps" data-a="${val}"><span>${nom}</span><small>${detail}</small></button><button class="plus9" data-a="tbl:${cle}" aria-pressed="${pris}" aria-label="${pris ? 'Retirer' : 'Ajouter'}">${pris ? '✓' : '+'}</button></li>`;
      const vue = prop.vues?.[k] || 'j', joueurs = E.roster(S, t), onglet = (x, nom, n) => `<button data-a="tbl:vue:${k}-${x}" aria-pressed="${vue === x}"><b>${nom}</b><small>${n}</small></button>`;
      const ronde = n => n === 1 ? '1re' : `${n}e`, de = v => /^[aeiouyéèêîô]/i.test(v) ? `d’${v}` : `de ${v}`, ans9 = [...new Set(picks.map(c => c.an))].sort((a, b) => a - b);
      const choix = c => rangee(`${choisis}:${c.id}`, `tbl:${choisis}:${c.id}`, ronde(c.ronde), c.orig === t && k === 'moi' ? 'Ton choix' : `Choix ${esc(de(T(c.orig).city))}`, [`${ronde(c.ronde)} ronde`, c.orig === t ? '' : 'obtenu par échange', c.orig !== t && rangChoix(c) ? rangChoix(c) : '', c.cond && c.cond.yr === S.yr ? 'conditionnel' : ''].filter(Boolean).join(' · '), prop[choisis].includes(c.id));
      return `<div class="col9 ${k}"><h3>${k === 'moi' ? 'Je donne' : `Je reçois ${esc(de(T(t).city))}`}</h3><div class="vues9">${onglet('j', 'Joueurs', joueurs.length)}${onglet('c', 'Choix', picks.length)}${onglet('d', 'Espoirs', droits.length)}</div>
      ${vue === 'd' ? `<ul class="rangs">${droits.map(p => rangee(`${choisis}:${Repechage.DROIT + p.i}`, `player:${p.i}`, pot9(p), full(p), `${p.p} · ${p.age} ans · ${p.k?.an > 0 ? 'signé' : p.refus ? (k === 'moi' ? 'ne signera pas avec toi' : 'veut un autre club') : `droits jusqu’en ${Repechage.finDroits(S, p)}`}`, prop[choisis].includes(Repechage.DROIT + p.i))).join('') || '<li class="mut">Aucun espoir.</li>'}</ul></div>` : vue === 'c' ? `<ul class="rangs">${ans9.map(a => `<li class="poste9">Repêchage ${2026 + a}</li>${picks.filter(c => c.an === a).sort((x, y) => x.ronde - y.ronde).map(choix).join('')}`).join('') || '<li class="mut">Aucun choix.</li>'}</ul></div>` : `
      <ul class="rangs">${parPoste(joueurs.sort((a, b) => E.ovr(b) - E.ovr(a)), n => `<li class="poste9">${n}</li>`, p => rangee(`${ids}:${p.i}`, `player:${p.i}`, E.ovr(p), full(p), `${poste52(p)} · ${p.age} ans · pot. ${pot9(p)} · ${p.k?.an ? `${M$(Contrats.coup(p))} × ${p.k.an}` : 'sans contrat'}${p.k?.cl ? ` · ${p.k.cl}` : ''}${volet(p)}${p.inj ? ' · blessé' : ''}`, prop[ids].includes(p.i)))}</ul></div>`}`;
    };
    const puce = (cle, id, texte, p) => `<div class="puce9"><span>${texte}</span><button data-a="tbl:${cle}:${id}" aria-label="Retirer">×</button></div>${p && !entre() && prop[cle].length === 1 ? retient(cle) : ''}`;
    // Plusieurs joueurs : une seule section de retenue par côté, sinon l'offre s'étire
    const retient = cle => `<details class="ret9" ${prop[cle].some(i => prop.ret[i]) ? 'open' : ''}><summary>Retenue de salaire</summary>${prop[cle].map(i => retenue((cle === 'miens' ? 'Tu retiens' : 'Ils retiennent') + (prop[cle].length > 1 ? ` sur ${esc(P(i).l)}` : ''), `data-prop="ret:${i}"`, P(i), prop.ret[i])).join('')}</details>`;
    // Un choix de cette année peut monter d'une ronde si le club qui le cède fait les séries
    const condition = id => { const c = Repechage.parId(S, id), oui = (prop.cond || []).includes(id); if (entre() || !Repechage.conditionnable(S, c)) return '';
      return `<button class="cond9" data-a="tbl:cond:${id}" aria-pressed="${oui}"><i>${oui ? '✓' : ''}</i><span>Devient une ${c.ronde - 1 === 1 ? '1re' : `${c.ronde - 1}e`} ronde si ${esc(T(c.t).city)} fait les séries<small>${oui ? 'Condition ajoutée' : 'Condition possible'}</small></span></button>`; };
    const bac = (titre, joueurs, choix, ids, idc) => `<div><small class="lbl9">${titre}</small>${ids.map(i => puce(joueurs, i, `${esc(P(i).l)} <em>${E.ovr(P(i))} · ${pot9(P(i))}</em>`, P(i))).join('')}${idc.map(id => puce(choix, id, (c => c.droit !== undefined ? `Droits : ${esc(P(c.droit).l)} <em>${pot9(P(c.droit))}</em>` : `${esc(Repechage.nomChoix(S, c))}${rangChoix(c) ? ` <em class="orig9">${esc(T(c.orig).city)}, ${rangChoix(c)}</em>` : ''}`)(Repechage.parId(S, id))) + condition(id)).join('')}${ids.length > 1 && !entre() ? retient(joueurs) : ''}${ids.length + idc.length ? '' : '<p class="mut">Rien</p>'}</div>`;
    const complet = prop.miens.length + prop.cm.length && prop.leurs.length + prop.cl.length, x = complet ? Trade.evaluer(S, offreTable()) : null;
    const co = contreVue(), carte21 = co && ContreOffre.memes(co.envoye, offreTable()) ? carteContre(co) : '';
    const avis = entre() ? `<p class="${x?.raison ? 'neg' : 'mut'}">${x?.raison ? esc(x.raison) : 'Entre DG : sans retenue de salaire. C’est lui qui décide.'}</p>`
      : !x ? (E.humain(S, prop.t) ? '' : `<p class="mut"><b>${fiche9[0]}.</b> ${fiche9[1]}</p>`) : x.raison ? `<p class="neg">${esc(x.raison)}</p>`
        : `<div class="interet"><div><span>Intérêt de ${esc(T(prop.t).city)}</span><b class="${x.accepte ? 'v' : ''}">${x.interet} %</b></div><i><u style="width:${x.interet}%"></u></i></div>${!x.accepte && x.motifs?.length ? `<ul class="motifs9">${x.motifs.map(t => `<li>« ${esc(t)} »</li>`).join('')}</ul>` : ''}<p class="mut">${x.accepte ? '« Ça me va. »' : x.ratio < .7 ? '« On est loin du compte. »' : '« Il en manque. Envoie, je te reviens avec ma version. »'}</p><p class="mut">Ton plafond après : <b class="${x.apres < 0 ? 'neg' : ''}">${M$(x.apres)}</b> libres</p>`;
    const a = prop.miens.length ? prop.miens.map(P).sort((p, q) => E.ovr(q) - E.ovr(p))[0] : null, c = prop.leurs.length ? prop.leurs.map(P).sort((p, q) => E.ovr(q) - E.ovr(p))[0] : null;
    // Le même tableau que dans une offre reçue, ouvert d'avance : mon meilleur joueur contre leur meilleur
    const compare = a && c ? `<details class="comp9" ${voirComp ? 'open' : ''}><summary>Comparer les habiletés</summary>${faceAface(a.i, c.i)}</details>` : '';
    const tiers = !entre() && prop.leurs.length === 1 ? `<details class="ret9" ${prop.b >= 0 ? 'open' : ''}><summary>Faire retenir par une troisième équipe (payée d’un choix)</summary><label>Équipe<select data-prop="b"><option value="-1">Aucune</option>${S.teams.filter(t => t.id !== S.me && t.id !== prop.t).map(t => `<option value="${t.id}" ${t.id === prop.b ? 'selected' : ''}>${esc(t.city)}</option>`).join('')}</select></label>${prop.b >= 0 ? retenue('Elle retient', 'data-prop="bp"', P(prop.leurs[0]), enPct(P(prop.leurs[0]), prop.bpm) || 25) : ''}</details>` : '';
    // Sur téléphone, la barre du bas résume l'offre pendant qu'on choisit ; l'onglet « L'offre » montre tout
    const noms9 = (ids, idc) => { const l = [...ids.map(i => esc(P(i).l)), ...idc.map(id => { const c = Repechage.parId(S, id); return c.droit !== undefined ? esc(P(c.droit).l) : `${c.ronde === 1 ? '1re' : `${c.ronde}e`} ${2026 + c.an}`; })]; return l.length > 3 ? `${l.slice(0, 2).join(', ')} et ${l.length - 2} autres` : l.length ? l.join(', ') : '<span class="mut">rien</span>'; };
    const nMoi = prop.miens.length + prop.cm.length, nEux = prop.leurs.length + prop.cl.length;
    // Sans rien offrir, un toucher suffit pour connaître son prix
    const sonPrix = nEux && !nMoi && !entre() && !carte21;
    const barre9 = nMoi + nEux ? `<button class="barre9" data-a="${sonPrix ? 'prix' : 'tbl:cote:offre'}"><span><small>Tu donnes</small>${noms9(prop.miens, prop.cm)}</span><span><small>Tu reçois</small>${noms9(prop.leurs, prop.cl)}</span><b>${sonPrix ? 'Demander<small>son prix</small>' : carte21 ? 'Voir<small>sa réponse</small>' : x && !x.raison && !entre() ? `${x.interet} %<small>d’intérêt</small>` : 'Voir<small>l’offre</small>'}</b></button>` : '';
    return `${titre ? '<h2 style="margin-top:14px">Table d’échange</h2>' : ''}
    <div class="ch38"><select class="club9" data-prop="t" aria-label="Avec quelle équipe">${equipes.map(t => `<option value="${t.id}" ${t.id === prop.t ? 'selected' : ''}>${esc(t.city)} ${esc(t.nick)}</option>`).join('')}</select>${versBloc}</div>
    ${carte}<div class="table9" data-cote="${prop.cote}"><div class="sub onglets9"><button data-a="tbl:cote:moi" aria-pressed="${prop.cote === 'moi'}">Je donne${nMoi ? ` (${nMoi})` : ''}</button><button data-a="tbl:cote:eux" aria-pressed="${prop.cote === 'eux'}">Je reçois${nEux ? ` (${nEux})` : ''}</button><button data-a="tbl:cote:offre" aria-pressed="${prop.cote === 'offre'}">L’offre</button></div>
    ${liste(S.me, 'moi', 'miens', 'cm')}<div class="bac9 ${complet || prop.miens.length + prop.cm.length + prop.leurs.length + prop.cl.length ? '' : 'sans9'}"><div class="deux9">${bac('TU DONNES', 'miens', 'cm', prop.miens, prop.cm)}<span class="fl9">⇄</span>${bac('TU REÇOIS', 'leurs', 'cl', prop.leurs, prop.cl)}</div>${carte21 || `${prop.msg ? `<p role="status"><b>${esc(prop.msg)}</b></p>` : ''}${avis}${co && !co.fin && !co.non && co.genre !== 'prix' ? '<button class="btn alt revoir21" data-a="contre:revoir">Revoir sa contre-offre</button>' : ''}
    ${entre() ? '' : '<div class="bt21 envoi27">'}<button class="btn ${entre() ? 'large-plein' : complet && x?.ratio >= .7 ? '' : 'alt'}" data-a="soumettre" ${nMoi + nEux ? '' : 'disabled'}>${prop.origine !== undefined ? 'Envoyer la contre-offre' : 'Envoyer l’offre'}</button>${entre() ? '' : `<button class="btn ${complet && x?.ratio >= .7 ? 'alt' : ''}" data-a="prix">Demander son prix</button></div>`}`}</div><div class="extra9">${compare}${tiers}</div>${liste(prop.t, 'eux', 'leurs', 'cl')}${barre9}</div><button class="btn alt trois9" data-a="trois">Négocier un échange à trois équipes</button>`;
  }
  // Un toucher dans la table : ajouter, retirer, changer de côté
  // L'offre en vue : l'onglet sur téléphone, le panneau du centre sur PC
  function montrerOffre() { const t = matchMedia('(max-width:899px)').matches; app.querySelector(t ? '.onglets9' : '.bac9')?.scrollIntoView(t ? true : { block: 'end' }); }
  function gesteTable(quoi, id) {
    prop.msg = '';
    if (quoi === 'cote') prop.cote = id;
    else if (quoi === 'vue') { const [k, x] = id.split('-'); (prop.vues ||= {})[k] = x; }
    else if (quoi === 'cond') { const l = prop.cond ||= [], k = l.indexOf(+id); if (k >= 0) l.splice(k, 1); else l.push(+id); }
    else {
      const l = prop[quoi], v = +id, k = l.indexOf(v);
      if (k >= 0) { l.splice(k, 1); delete prop.ret[v]; }
      else l.push(v);
    }
    draw();
    // Sur téléphone, on remonte les listes en haut pour qu'elles restent visibles au-dessus du bac
    const o = app.querySelector('.onglets9');
    if (o && matchMedia('(max-width:899px)').matches && (quoi === 'cote' || o.getBoundingClientRect().top > 110)) o.scrollIntoView();
  }
  function soumettre() {
    // Une règle bloque l'échange : la raison s'affiche au moment d'envoyer, et l'autre DG n'en sait rien
    const bloque = Trade.evaluer(S, offreTable()).raison;
    if (bloque) return fenetre('Échange impossible', `<p>${esc(bloque)}</p><p class="mut">Ton offre reste sur la table. Tu peux la changer.</p><div class="pied9"><button class="btn" data-a="close">Compris</button></div>`);
    if (entre()) {
      const x = Ligue.offrir(S, S.me, prop.t, { joueurs: prop.miens, choix: prop.cm }, { joueurs: prop.leurs, choix: prop.cl });
      if (x.ok) { if (prop.origine !== undefined) S.offres = (S.offres || []).filter(o => o.id !== prop.origine); prop = { ...tableVide(prop.t), cote: 'offre', msg: 'Offre envoyée. Elle tient une semaine.' }; save(); }
      else prop.msg = x.raison;
      return draw();
    }
    const r = Trade.negocier(S, offreTable()), ville = T(prop.t).city;
    if (r.reponse === 'oui') { if (prop.origine !== undefined) S.offres = (S.offres || []).filter(o => o.id !== prop.origine); prop = { ...tableVide(prop.t), cote: 'offre', msg: `${ville} accepte.${r.leurs.length ? ` ${r.leurs.map(p => `${p.f} ${p.l}`).join(', ')} : bienvenue.` : ' La transaction est conclue.'}${r.monte?.length ? ` ${r.monte.map(p => `${p.f} ${p.l}`).join(', ')} arrive du club-école pour combler le trou.` : ''}` }; undo = []; save(); }
    else if (r.contre) { prop.msg = ''; prop.cote = 'offre'; save(); draw(); return app.querySelector('.co21')?.scrollIntoView({ block: 'center' }); }
    else prop.msg = `${ville} refuse. ${r.raison}`;
    draw();
  }
  // Reprend une offre reçue sur la table pour la changer avant de répondre
  function modifier(id) {
    const o = (S.offres || []).find(o => o.id === id); if (!o) return;
    Appels.voir(S, o); save();
    if (dlg.open) dlg.close();
    const un = v => v === null || v === undefined ? [] : [v];
    prop = { ...tableVide(o.de), ...(o.lot ? { miens: [...o.lot.miens], leurs: [...o.lot.leurs], cm: [...o.lot.cm], cl: [...o.lot.cl] } : { miens: un(o.veut), leurs: un(o.donne), cm: un(o.cm), cl: un(o.cl) }), origine: id, cote: 'offre', msg: `Voici leur offre. Change ce que tu veux, puis envoie-la à ${T(o.de).city}.` };
    tab = 'equipe'; versEquipe('ech'); draw(true); montrerOffre();
  }
  function viser(j) {
    if (dlg.open) dlg.close();
    prop = { ...tableVide(P(j).t), leurs: [j] }; tab = 'equipe'; versEquipe('ech'); draw(true);
  }

  /* ---------- Échange à trois ---------- */
  function trois() {
    const d = Trois.dossier(S), eq = Trois.equipes(S, d), garde = dlg.open && dlg.dataset.tri ? dlg.scrollTop : 0;
    const opt = (v, l, sel) => `<option value="${v}" ${v === sel ? 'selected' : ''}>${l}</option>`;
    const ville = t => esc(T(t).city);
    const actif = a => a.k === 'j' ? `${lk(P(a.id))} <span class="mut">${P(a.id).p} · cote ${E.ovr(P(a.id))} · ${M$(Contrats.coup(P(a.id)))}${volet(P(a.id))}${P(a.id).k.cl ? ` · ${P(a.id).k.cl}` : ''}</span>` : esc(Repechage.nomChoix(S, Repechage.parId(S, a.id)));
    const envoie = t => {
      const l = d.actifs.map((a, n) => [a, n]).filter(([a]) => a.de === t);
      const ajout = `<select data-tri="ajout:${t}" aria-label="Ajouter un actif de ${ville(t)}"><option value="">Ajouter un joueur ou un choix…</option><optgroup label="Joueurs">${E.roster(S, t).sort((a, b) => E.ovr(b) - E.ovr(a)).filter(p => !d.actifs.some(a => a.k === 'j' && a.id === p.i)).map(p => `<option value="j:${p.i}">${full(p)} (${p.p}) ${E.ovr(p)}${volet(p)}</option>`).join('')}</optgroup><optgroup label="Choix">${Repechage.choixDe(S, t).filter(c => !d.actifs.some(a => a.k === 'c' && a.id === c.id)).map(c => `<option value="c:${c.id}">${esc(Repechage.nomChoix(S, c))}</option>`).join('')}</optgroup></select>`;
      return bloc(`${t === S.me ? 'Tu envoies' : `${ville(t)} envoie`}`, '', `${l.map(([a, n]) => `<div class="actif"><p>${actif(a)}</p><div class="regl"><label>Vers<select data-tri="vers:${n}">${eq.filter(x => x !== a.de).map(x => opt(x, ville(x), a.vers)).join('')}</select></label>${a.k === 'j' ? `${retenue('Salaire retenu', `data-tri="montant:${n}"`, P(a.id), a.pct)}${a.pct ? `<label>Retenu par<select data-tri="par:${n}">${eq.filter(x => x !== a.vers).map(x => opt(x, ville(x), a.par)).join('')}</select></label>` : ''}` : ''}<button class="btn alt" data-a="trois:oter:${n}" aria-label="Retirer">Retirer</button></div></div>`).join('')}<div class="pad">${ajout}</div>`);
    };
    const jauges = d.t.map(t => { const b = Trois.bilan(S, d, t); return `<div class="interet"><div><span>${ville(t)} <span class="mut">${esc(Trois.dg(t))}</span></span><b class="${b.accepte && d.actifs.length ? 'v' : ''}">${d.actifs.length ? b.interet : 0} %</b></div><i><u style="width:${d.actifs.length ? b.interet : 0}%"></u></i></div>`; }).join('');
    const clauses = Trois.clauses(S, d).map(a => `<p>${lk(P(a.id))} refuse d’aller à ${ville(a.vers)}. <button class="btn alt" data-a="trois:lever:${a.id}-${a.vers}">Lui demander de lever sa clause</button></p>`).join('');
    const non = Trois.obstacle(S, d);
    const impact = `<div class="scroll"><table><tr><th>Équipe</th><th>Reçoit (valeur)</th><th>Cède</th><th>Espace avant</th><th>Espace après</th></tr>${eq.map(t => { const b = Trois.bilan(S, d, t), c = Trois.plafond(S, d, t); return `<tr class="${t === S.me ? 'me' : ''}"><td>${ville(t)}</td><td>${b.recu.toFixed(1).replace('.', ',')}</td><td>${b.cede.toFixed(1).replace('.', ',')}</td><td>${M$(c.avant)}</td><td><b class="${c.apres < 0 ? 'neg' : ''}">${M$(c.apres)}</b></td></tr>`; }).join('')}</table></div>`;
    fenetre('Échange à trois équipes', `<div class="regl">${d.t.map((t, k) => `<label>Équipe ${k + 2}<select data-tri="eq:${k}">${S.teams.filter(x => x.id !== S.me && x.id !== d.t[1 - k]).map(x => opt(x.id, `${esc(x.city)} ${esc(x.nick)}`, t)).join('')}</select></label>`).join('')}</div>
    <div class="table-nego"><div>${eq.map(envoie).join('')}${bloc('Effet sur les trois équipes', '', impact)}</div>
    <div>${bloc('Intérêt des directeurs généraux', `patience ${d.patience} sur ${Trois.PATIENCE}`, `<div class="pad">${jauges}${clauses}</div>`)}
    ${bloc('Conversation', '', `<div class="fil">${d.msgs.slice(-7).map(([t, m]) => `<p><b>${t === S.me ? 'Toi' : esc(Trois.dg(t))}</b><br>${esc(m)}</p>`).join('') || '<p class="mut">Monte l’échange, puis soumets-le aux deux autres équipes.</p>'}${d.demande ? `<p><button class="btn alt" data-a="trois:ajout:0">Ajouter ce qu’il demande</button></p>` : ''}</div>`)}</div></div>
    ${d.actifs.length && non ? `<p role="status"><b>${esc(non)}</b></p>` : ''}
    <div class="actions"><button class="btn" data-a="trois:soumettre:0" ${non || d.rompu !== null ? 'disabled' : ''}>Soumettre aux deux équipes</button><button class="btn alt" data-a="trois:vider:0">Tout retirer</button></div>`);
    dlg.classList.add('large'); dlg.dataset.tri = '1'; dlg.scrollTop = garde;
  }
  function gesteTrois(quoi, x) {
    const d = Trois.dossier(S);
    if (quoi === 'oter') Trois.retirer(S, +x);
    else if (quoi === 'vider') { d.actifs = []; d.demande = null; }
    else if (quoi === 'ajout' && d.demande) Trois.ajouter(S, d.demande.k, d.demande.id, S.me, d.demande.vers);
    else if (quoi === 'lever') { const [i, t] = x.split('-').map(Number), r = Trois.lever(S, i, t); toast(r.ok ? 'Il accepte de lever sa clause.' : r.raison); }
    else if (quoi === 'soumettre') { const r = Trois.proposer(S); if (r.reponse === 'oui') { undo = []; toast('Les trois équipes s’entendent. La transaction est conclue.'); save(); dlg.close(); return draw(); } if (r.reponse === 'impossible') toast(r.raison); }
    save(); trois();
  }
  function reglerTrois(cle, v) {
    const [champ, n] = cle.split(':');
    if (champ === 'eq') Trois.choisir(S, +n, +v);
    else if (champ === 'ajout') { const [k, id] = v.split(':'); if (k) Trois.ajouter(S, k, +id, +n); }
    else if (champ === 'montant') Trois.regler(S, +n, 'pct', enPct(P(Trois.dossier(S).actifs[+n].id), v));
    else Trois.regler(S, +n, champ, +v);
    save(); trois();
  }

  let appel = null;
  // Le même cœur qu'à la reprise vidéo : deux coups rapprochés, de plus en plus vite. Sans vibration sur iPhone.
  const pouls = () => { try { navigator.vibrate?.([50, 110, 80]); } catch { /* appareil sans vibreur */ } };
  const cadence = (reste, total) => Math.round(430 + 670 * Math.max(0, reste) / total);
  const calmer = () => { dlg.classList.remove('chrono9'); try { navigator.vibrate?.(0); } catch { } };
  function sonner(o) {
    appel = { id: o.id, ecoule: 0, quand: Date.now() };
    montrerAppel(o);
  }
  function montrerAppel(o) {
    const reste = 45 - Math.floor(appel.ecoule / 1000);
    fenetre(`Appel du DG : ${esc(T(o.de).city)}`, `<p class="decompte"><b id="decompte">${reste}</b> secondes pour répondre</p><p><b>${esc(Trois.dg(o.de))}</b> : « J’ai une offre sur la table et deux autres appels à faire. C’est oui ou c’est non ? »</p>${offre(o)}`);
  }
  // Le décompte ne tourne que devant l'offre : consulter une fiche met l'appel en attente, sans le perdre
  function sonnerie() {
    if (!appel) return;
    const o = (S.offres || []).find(o => o.id === appel.id), maintenant = Date.now(), devant = dlg.open && !!$('decompte');
    if (!o) { appel = null; return calmer(); }
    if (devant) { appel.ecoule += maintenant - appel.quand; appel.fiche = false; }
    appel.quand = maintenant;
    if (!devant) {
      if (dlg.classList.contains('chrono9')) calmer();
      if (!dlg.open) { if (appel.fiche) montrerAppel(o); else appel = null; return; }
      appel.fiche = true;
      const corps = dlg.querySelector('.db');
      if (corps && !$('retour-offre')) corps.insertAdjacentHTML('afterbegin', '<button id="retour-offre" class="btn large-plein" data-a="retouroffre">‹ Retour à l’offre (le temps est arrêté)</button>');
      return;
    }
    const reste = 45 - Math.floor(appel.ecoule / 1000);
    if (reste <= 0) { Trade.refuser(S, appel.id); appel = null; dlg.close(); save(); draw(); return toast('Trop tard : il a raccroché.'); }
    $('decompte').textContent = reste;
    const d = cadence(reste, 45);
    dlg.classList.add('chrono9'); dlg.style.setProperty('--pouls', `${d}ms`);
    if (maintenant >= (appel.prochain || 0)) { pouls(); appel.prochain = maintenant + d; }
  }
  setInterval(sonnerie, 250);
  function voirOffre(id) {
    const o = (S.offres || []).find(o => o.id === id); if (!o) return;
    file = file.filter(x => x !== 'offre:' + id); Appels.voir(S, o); save();
    if (o.appel) { delete o.appel; o.sonne = true; save(); return sonner(o); }
    fenetre(`Offre pour toi : ${esc(T(o.de).city)}`, `<p>${esc(T(o.de).city)} te propose un échange. À toi de répondre.</p>` + offre(o) + `<button class="btn alt" data-a="${file[0] || 'close'}">${file.length ? 'Article suivant' : 'Décider plus tard'}</button>`);
  }

  /* ---------- Contrats ---------- */
  // Les blessures du joueur, la plus récente d'abord ; les anciennes parties n'ont que les longues absences
  function blessures(p) {
    const saison = yr => `${2025 + yr}-${String(26 + yr).slice(-2)}`;
    const notees = (p.hb || []).map(b => [saison(b.yr), `${b.iw}, ${E.duree(b.j)}`]);
    const anciennes = (p.fil || []).filter(([s, t]) => /^Blessure \(/.test(t) && !(p.hb || []).some(b => saison(b.yr) === s && t.includes(b.iw))).map(([s, t]) => [s, t.replace(/^Blessure \((.*)\), environ /, '$1, ')]).reverse();
    const l = [...notees, ...anciennes];
    return `<h2>Historique des blessures</h2>${p.inj ? `<p><b class="neg">En ce moment :</b> ${esc(p.iw)}, ${p.rt?.hors ? 'aucun retour prévu' : `encore ${E.duree(p.inj)}`}.</p>` : ''}${l.length ? `<ul class="ls">${l.map(([s, t]) => `<li><span class="g">${esc(t)}</span><span class="mut">${s}</span></li>`).join('')}</ul>` : p.inj ? '' : '<p class="mut">Aucune blessure notée.</p>'}`;
  }
  // Le dossier disciplinaire : ce que la ligue regarde avant de trancher
  function discipline(p) {
    const l = p.disc?.s || [], g = (p.disc?.g || []).filter(x => x.yr === S.yr).length;
    if (!l.length && !g) return '';
    const saison = yr => `${2025 + yr}-${String(26 + yr).slice(-2)}`, m = n => `${n} match${n > 1 ? 's' : ''}`;
    return `<h2>Discipline</h2><p class="mut">${g ? `${g} expulsion${g > 1 ? 's' : ''} cette saison. ` : ''}${Discipline.recidiviste(S, p) ? 'Récidiviste aux yeux de la ligue : suspendu dans les 18 derniers mois.' : 'Aucune suspension dans les 18 derniers mois.'}</p>${l.length ? `<ul class="ls">${l.map(x => `<li><span class="g">${m(x.n)} pour ${esc(x.w)}</span><span class="mut">${saison(x.yr)}</span></li>`).join('')}</ul>` : ''}`;
  }
  const M$ = n => (n / 1000).toFixed(n % 100 ? 3 : 1).replace('.', ',') + ' M$';
  const ans = n => `${n} an${n > 1 ? 's' : ''}`;
  // Dans les joueurs libres, l'en-tête du jeu donne déjà l'espace : on garde seulement les avis
  function sommaireCap(avis) {
    const e = Contrats.espace(S, S.me), al = Contrats.allegement(S, S.me);
    return `${avis ? '' : `<div class="cap"><div><small>Plafond</small><b>${M$(Contrats.plafond(S.yr, S))}</b></div><div><small>Masse salariale</small><b>${M$(Contrats.masse(S, S.me))}</b></div><div><small>Espace</small><b class="${e < 0 ? 'neg' : ''}">${M$(e)}</b></div></div>`}${al ? `<p class="mut">Blessés à long terme : ${M$(al)} d’allègement.</p>` : ''}${Contrats.coussin(S, S.me) ? `<p class="mut">L’été, tu peux dépasser le plafond de 10 % : il te reste ${M$(Math.max(0, Contrats.marge(S, S.me)))} en tout. Il faudra revenir dessous pour commencer la saison.</p>` : ''}`;
  }
  // Deux limites différentes : le plafond de la ligue et le budget du propriétaire. On les montre côte à côte, avec leur nom
  function limites60() {
    const e = Contrats.espace(S, S.me), b = Finances.actif(S) ? S.fin.budget - Contrats.masse(S, S.me) : null;
    const carte = (nom, v, de) => `<div><small>${nom}</small><b class="${v < 0 ? 'neg' : ''}">${M$(v)}</b><small>${de}</small></div>`;
    return `<div class="cap lim60 ${b === null ? 'seul' : ''}">${carte('Libre sous le plafond', e, `Ligue : ${M$(Contrats.plafond(S.yr, S))}`)}${b === null ? '' : carte('Libre au budget', b, `Propriétaire : ${M$(S.fin.budget)}`)}</div><p class="mut">Tes joueurs comptent pour ${M$(Contrats.masse(S, S.me))}.${(x => x.sens > 0 ? ` Impôts élevés à ${esc(me().city)} : les joueurs demandent environ ${x.pct} % de plus.` : x.sens ? ` Impôts bas à ${esc(me().city)} : les joueurs demandent environ ${x.pct} % de moins.` : '')(Contrats.impots(S.me))}</p>${sommaireCap(true)}`;
  }
  let vueCtr = 'an';
  function ctr() {
    const choix = `<div class="sub f27 v28">${[['an', 'Cette saison'], ['suite', 'Années à venir']].map(([k, n]) => `<button data-a="ctrv:${k}" aria-pressed="${vueCtr === k}">${n}</button>`).join('')}</div>`;
    return `${choix}${vueCtr === 'suite' ? projection() : `${limites60()}${contratsAn()}`}`;
  }
  const situation = p => p.k.an === 0 ? `<b class="neg">Sans contrat (${Contrats.statut(p)})</b>` : `${ans(p.k.an)}${p.k.prol ? ' + prolongé' : p.k.an === 1 ? ` · ${Contrats.statut(p)}` : ''}`;
  function contratsAn() {
    const r = E.roster(S, S.me).sort((a, b) => Contrats.coup(b) - Contrats.coup(a)), f = Contrats.frais(S, S.me);
    // Ceux qui attendent une décision passent devant, à part
    const echus = r.filter(p => p.k.an === 0 || (p.k.an === 1 && !p.k.prol));
    const tableCtr = (l, titre) => l.length ? `${titre ? `<h2>${titre} <span class="mut">${l.length}</span></h2>` : ''}<div class="scroll"><table><tr><th>Joueur</th><th>Salaire</th><th>Contrat</th><th>Âge</th><th>Clause</th></tr>${l.map(p => `<tr><td>${lk(p)}</td><td><b>${p.k.an ? M$(Contrats.coup(p)) : '-'}</b></td><td>${situation(p)}${p.k.type === 'ELC' && p.k.an ? ' · entrée' : ''}${p.k.v2 && p.k.an ? ' <small class="mut">2 volets</small>' : ''}</td><td>${p.age}</td><td>${p.k.cl || ''}</td></tr>`).join('')}</table></div>` : '';
    if (!large.matches) {
      const fin = p => `<span class="${Contrats.autonome(p) || Contrats.statut(p) === 'UFA' ? 'neg' : ''}">${Contrats.statut(p)}</span>`, plus = p => `${p.k.cl ? ` · ${p.k.cl}` : ''}${volet(p)}`;
      const ligne = (p, x, bouton) => `<li><b class="cote9">${E.ovr(p)}${fleche(p)}</b><button class="corps" data-a="player:${p.i}"><span>${full(p)}</span><small>${poste52(p)} · ${p.age} ans${bouton ? ` · <b>${p.k.an ? M$(Contrats.coup(p)) : 'sans contrat'}</b>` : x ? ` · ${x}` : ''}</small>${bouton ? `<small>${x}</small>` : ''}</button>${bouton || `<span class="sal23"><b>${M$(Contrats.coup(p))}</b><small>${ans(p.k.an)}</small></span>`}</li>`;
      const reste = r.filter(p => !echus.includes(p));
      return `${echus.length ? `<div class="tq28"><h2>À échéance <span class="mut">${echus.length}</span></h2>${aide28('ctr', 'les termes d’un contrat')}</div><ul class="mv9 ct23">${echus.map(p => ligne(p, fin(p) + plus(p), negociable(p) ? `<button class="btn alt" data-a="negocier:${p.i}">${Negociation.attente(S, p.i) ? 'Offre envoyée' : p.k.an ? 'Prolonger' : 'Offrir'}</button>` : '<span class="mut att23">Pas encore</span>')).join('')}</ul>` : ''}${reste.length ? `<div class="tq28"><h2>Sous contrat <span class="mut">${reste.length}</span></h2>${echus.length ? '' : aide28('ctr', 'les termes d’un contrat')}</div><ul class="mv9 ct23">${reste.map(p => ligne(p, [p.k.prol && 'prolongé', p.k.cl, volet(p).slice(3)].filter(Boolean).join(' · '))).join('')}</ul>` : ''}${f.length ? `<h2>Autres frais sur le plafond</h2><ul class="ls">${f.map(x => `<li><span class="g">${esc(x.lib)}</span><span>${M$(x.montant)} · ${ans(x.an)}</span></li>`).join('')}</ul>` : ''}${carteAgents()}`;
    }
    return `<div class="tq28"><p class="mut">Touche un joueur pour voir son contrat. ${r.length} joueurs.</p>${aide28('ctr', 'les termes d’un contrat')}</div>${tableCtr(echus, 'À échéance')}${tableCtr(r.filter(p => !echus.includes(p)), echus.length ? 'Sous contrat' : '')}${f.length ? `<h2>Autres frais sur le plafond</h2><ul class="ls">${f.map(x => `<li><span class="g">${esc(x.lib)}</span><span>${M$(x.montant)} · ${ans(x.an)}</span></li>`).join('')}</ul>` : ''}${carteAgents()}`;
  }
  let vueLib = 'libres', posFin = '', lib2v = false;
  // Ceux dont le contrat finit cette saison ailleurs : les nôtres sont dans Contrats
  const echeants = () => S.P.filter(p => p.t >= 0 && p.t !== S.me && p.k?.an <= 1 && !p.k.prol);
  function lib() {
    const hos = S.hostiles?.length || Carriere.cibles(S).length || (S.feuilles || []).some(f => f.de === S.me);
    if (vueLib === 'hos' && !hos) vueLib = 'libres';
    const fin = echeants(), onglets = `<div class="sub f27 v28">${[['libres', 'Agents libres'], ['bal', `Ballottage${nbBal28() ? ` ${nbBal28()}` : ''}`], ['fin', 'Bientôt libres'], ...(hos ? [['hos', 'Offres hostiles']] : [])].map(([k, n]) => `<button data-a="libv:${k}" aria-pressed="${vueLib === k}">${n}</button>`).join('')}</div>`;
    if (vueLib === 'bal') return `${onglets}${sommaireCap(true)}${bal()}`;
    if (vueLib === 'hos') return `${onglets}${sommaireCap(true)}${attentes()}${hostiles()}`;
    // Le même filtre de position pour les deux onglets
    const auPoste = p => !posFin || (posFin === 'A' ? p.p === 'AG' || p.p === 'AD' : p.p === posFin);
    const filtres = `<div class="pastilles p28">${[['', 'Tous'], ['C', 'Centres'], ['A', 'Ailiers'], ['D', 'Défense'], ['G', 'Gardiens']].map(([k, n]) => `<button data-a="finpos:${k}" aria-pressed="${posFin === k}">${n}</button>`).join('')}${vueLib === 'fin' ? '' : `<button data-a="lib2v" aria-pressed="${lib2v}">2 volets</button>`}</div>`;
    if (vueLib === 'fin') {
      const l = fin.filter(auPoste).sort((x, y) => E.ovr(y) - E.ovr(x));
      return `${onglets}${sommaireCap(true)}<p class="mut">Sans contrat pour l’an prochain dans les autres clubs : ${l.length}. Les tiens sont dans Contrats.</p>${filtres}${dll(l.map(p => `<li ${fond(p.t)}><b class="cote9">${E.ovr(p)}${fleche(p)}</b><div>${lk(p)}<small>${poste52(p)} · ${p.age} ans · ${esc(T(p.t).city)} · ${M$(Contrats.coup(p))} · ${Contrats.statut(p)}</small></div></li>`).join('') || '<li class="mut">Personne : tout le monde est sous contrat.</li>')}`;
    }
    const libres = S.P.filter(p => p.t === -1), a = libres.filter(p => auPoste(p) && (!lib2v || Contrats.accepte2v(S, p))).sort((x, y) => E.ovr(y) - E.ovr(x)).slice(0, 80);
    return `${onglets}${sommaireCap(true)}${libres.length ? filtres : ''}${a.length && !large.matches ? parPoste(a, n => `</ul><h3 class="grp9"><span>${n}</span><span>par saison</span></h3><ul class="mv9 ct23">`, p => `<li><b class="cote9">${E.ovr(p)}</b><button class="corps" data-a="player:${p.i}"><span>${full(p)}</span><small>${poste52(p)} · ${p.age} ans · pot. ${pot9(p)}</small></button><span class="sal23"><b>${M$(Contrats.demande(S, p, Math.min(6, Contrats.dureeVoulue(p)), null))}</b><small>${ans(Math.min(6, Contrats.dureeVoulue(p)))}</small></span></li>`).replace('</ul>', '') + '</ul>' : a.length ? `<div class="scroll"><table><tr><th>Joueur</th><th>Pos</th><th>Cote</th><th>Pot.</th><th>Âge</th><th>Demande</th></tr>${parPoste(a, n => `<tr class="poste9"><th colspan="6">${n}</th></tr>`, p => `<tr><td>${lk(p)}</td><td>${p.p}</td><td><b>${E.ovr(p)}</b></td><td>${pot9(p)}</td><td>${p.age}</td><td>${M$(Contrats.demande(S, p, Math.min(6, Contrats.dureeVoulue(p)), null))}</td></tr>`)}</table></div>` : libres.length ? `<p>Aucun agent libre ${lib2v ? 'n’accepte un contrat à deux volets' : 'à cette position'}${lib2v && posFin ? ' à cette position' : ''}.</p>` : '<p>Aucun agent libre pour le moment. Le marché se remplit à l’entre-saison.</p>'}`;
  }
  const negociable = p => Contrats.prolongeable(S, p) || Contrats.enSuspens(S, p) || p.t === -1;
  // Les bonis d'une recrue : les cibles, où il en est, ce que ça te coûte
  function bonisElc(p) {
    const l = Coulisses.cibles(p), gagne = Coulisses.montantBonis(p);
    return `<h2>Bonis</h2><p class="mut">${M$(250)} par cible atteinte, jusqu’à ${M$(p.k.bonis)}. Ils comptent sur ton plafond de l’an prochain.</p><ul class="cib36">${l.map(([n, v, c, ok]) => `<li><span>${n}</span><b class="${ok ? 'oui' : ''}">${ok ? '✓ ' : ''}${v}${c ? ` sur ${c}` : ''}</b></li>`).join('')}</ul>${gagne ? `<p>Gagné jusqu’ici : <b>${M$(gagne)}</b></p>` : ''}`;
  }
  // Bloc « contrat » de la fiche d'un joueur
  function blocContrat(p) {
    if (p.t === -2) return '<p>Retraité.</p>';
    let h = `<div class="tq28"><h2>Contrat</h2>${aide28('ctr', 'les termes d’un contrat')}</div>${p.k.an ? phraseContrat(p) : ''}${saisonsContrat(p)}${(l => l.length ? `<p>${l.join(' ')}</p>` : '')([
      !p.k.an && (p.rfa ? `Sans contrat. ${T(p.t).city} garde ses droits et négocie avec lui.` : `Sans contrat, agent libre ${Contrats.autonome(p) ? 'sans' : 'avec'} restriction.`),
      p.k.cl === 'M-NTC' && `Il refuse d’aller à : ${(p.k.motifs || []).map(x => `${T(x[0]).city} (${Contrats.motRefus(S, x)})`).join(', ')}.`,
      p.k.ret.length && `Salaire retenu : ${p.k.ret.map(x => `${T(x.t).ab} ${x.pct} %`).join(', ')}.`].filter(Boolean))}`;
    if (p.t === S.me && p.k.cl && p.leve !== S.yr) h += `<button class="btn alt lever22" data-a="lever:${p.i}">Lui demander de lever sa clause</button> `;
    if (p.k.bonis) h += p.k.type === 'ELC' ? bonisElc(p) : `<p class="mut">Bonis de performance : ${M$(p.k.bonis)} s’il joue ${Coulisses.SEUIL_BONIS} matchs.</p>`;
    if (p.t === S.me && p.ltir) h += `<p>Sur la liste des blessés à long terme. ${p.rt?.hors ? 'Aucun retour prévu : sa carrière est finie.' : p.inj ? `Retour prévu dans ${E.duree(p.inj)}.` : `<button class="btn" data-a="activer:${p.i}">Activer</button>`}</p>`;
    else if (p.t === S.me && p.inj >= Contrats.LTIR_JOURS) h += `<p><button class="btn" data-a="ltir:${p.i}">Placer sur la liste des blessés à long terme</button></p>`;
    if (p.arb) return h + `<p>Décision de l’arbitre : <b>${M$(p.arb.sal)}</b> pour ${ans(p.arb.an)} (tu offrais ${M$(p.arb.offre)}, l’agent demandait ${M$(p.arb.demande)}).</p><button class="btn" data-a="arbaccepter:${p.i}">Accepter la décision</button> <button class="btn alt" data-a="arbrefuser:${p.i}">Me désister (il devient libre)</button>`;
    h += `<p class="mut">Ballottage : ${Contrats.ballottage(p) ? 'doit y passer avant un renvoi' : 'descend sans risque'} · ${Contrats.mj(p)} matchs joués${p.k.an ? ` · ${Contrats.statut(p)} à l’échéance` : ''}.</p>`;
    if (Gestion.arbitrable(S, p)) h += `<p class="mut">Admissible à l’arbitrage : un arbitre tranche entre ton offre et la demande de l’agent. À ${M$(Gestion.SEUIL_DESISTEMENT)} et plus, tu peux te désister.</p><button class="btn alt" data-a="arbitrage:${p.i}:1">Arbitrage, 1 an</button> <button class="btn alt" data-a="arbitrage:${p.i}:2">Arbitrage, 2 ans</button> `;
    if (negociable(p)) h += `<button class="btn" data-a="negocier:${p.i}">${Negociation.attente(S, p.i) ? 'Voir mon offre' : p.t === S.me ? (p.k.an ? 'Offrir une prolongation' : 'Offrir un contrat') : 'Offrir un contrat'}</button> `;
    if (Contrats.enSuspens(S, p)) h += `${Contrats.autonome(p) ? '' : `<button class="btn alt" data-a="qualifier:${p.i}">Offre qualificative (${M$(Contrats.qualificative(S, p))}, 1 an)</button> `}<button class="btn alt" data-a="laisser:${p.i}">Laisser partir</button>`;
    if (p.t === S.me && p.k.an > 0) {
      const r = Contrats.rachat(S, p), peut = S.ph === 'intersaison';
      h += `<h2>Rachat</h2><p class="mut">Tu paies ${p.age < 26 ? 'le tiers (moins de 26 ans)' : 'les deux tiers (26 ans ou plus)'} du salaire restant, étalé sur le double des années : <b>${M$(r.montant)}</b> par saison sur le plafond pendant ${ans(r.an)}, au lieu de ${M$(Contrats.coup(p))} pendant ${ans(p.k.an)}. Le joueur passe d’abord au ballottage inconditionnel.</p>${peut ? `<button class="btn alt" data-a="racheter:${p.i}">Racheter le contrat</button>` : '<p><b>Offert à l’entre-saison seulement</b>, après le repêchage.</p>'}`;
    }
    return h;
  }
  /* ---------- Table de négociation ---------- */
  const champ = (k, n, v, o) => `<select data-neg="${k}" aria-label="${n}">${o.map(([x, t]) => `<option value="${x}" ${String(v) === String(x) ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  const bloc = (titre, note, corps) => `<section class="bloc"><h2><span>${titre}</span><span>${note}</span></h2>${corps}</section>`;
  // Ce qui change quand on modifie l'offre, sans redessiner les champs
  function chiffres(i) {
    const p = P(i), d = Negociation.dossier(S, i), o = d.off, v = Negociation.demandes(S, p, d), premier = Contrats.prolongeable(S, p) ? 1 : 0;
    const saisons = Array.from({ length: o.an }, (_, n) => n + premier), sb = Math.round(o.sal * o.sb / 100);
    const ecart = { an: v.an - o.an, sal: v.sal - o.sal, sb: v.sb - o.sb };
    const dire = (id, e, f) => { const x = $(id); if (x) { x.textContent = e > 0 ? f(e) : '✓'; x.className = e > 0 ? 'D' : 'V'; } };
    dire('ec-an', Math.abs(ecart.an), ans); dire('ec-sal', ecart.sal, M$); dire('ec-sb', ecart.sb, x => x + ' %'); dire('ec-cl', Negociation.CLAUSES.indexOf(v.cl) - Negociation.CLAUSES.indexOf(o.cl), () => 'à discuter'); dire('ec-role', v.role - o.role, () => 'à discuter');
    $('ng-total').textContent = `${ans(o.an)}, ${M$(o.par ? o.par.reduce((a, b) => a + b, 0) : o.sal * o.an)}`;
    $('ng-struct').innerHTML = parAnnee26(p, i, o, premier);
    $('ng-cap').innerHTML = `<table><tr><th>Saison</th><th>Engagé</th><th>Reste avec l’offre</th></tr>${(premier ? [1, 2, 3] : [0, 1, 2]).map(n => { const e = Negociation.engage(S, n), r = Contrats.plafond(S.yr + n, S) - e - (saisons.includes(n) ? o.sal : 0); return `<tr><td>${saison(n)}</td><td>${M$(e)}</td><td class="${r < 0 ? 'neg' : ''}">${M$(r)}</td></tr>`; }).join('')}</table>`;
    const a = Negociation.avis(S, i);
    $('ng-avis').innerHTML = `<p>Je viserais ${ans(a.an)} à environ <b>${M$(a.cible)}</b>${a.role ? `, avec ${a.role === 2 ? (p.p === 'D' ? 'la première paire' : 'le premier trio') : 'un rôle important'} promis` : ''}. Avec l’offre affichée, les chances sont <b>${a.chance}</b>.</p>`;
  }
  /* Année par année : trois départs rapides, puis chaque saison à la main. Les règles bloquent les boutons. */
  function parAnnee26(p, i, o, debut) {
    const par = o.par || Array(o.an).fill(o.sal), haut = Math.max(...par) * 1.15, rep = o.rep || 'egal', sb = Math.round(o.sal * o.sb / 100), x = Contrats.verifierPar(S, par, debut, sb), pt = Contrats.pente(o.par);
    const nom = n => `${2025 + S.yr + n + debut}-${String(26 + S.yr + n + debut).slice(-2)}`;
    const pas = (n, d) => `<button type="button" data-a="negan:${i}:${n}:${d}" ${Negociation.bouger(S, i, n, d) ? '' : 'disabled'} aria-label="${d > 0 ? 'Monter' : 'Baisser'} ${nom(n)}">${d > 0 ? '+' : '−'}</button>`;
    const dit = (c, t, m) => `<li class="${c}"><b aria-hidden="true">${c ? '!' : '✓'}</b><span><b>${t}</b><small>${m}</small></span></li>`, effet = Math.round(Math.abs(pt) * 20) / 10;
    const regles = !o.par || !x.ok ? '' : `<ul class="rg26">${dit('', 'Répartition permise', x.sens > 0 ? `Aucune saison sous 71 % de la meilleure. La plus basse ici : ${M$(x.bas).replace(' ', ' ')}.` : `La hausse d’une saison à l’autre reste sous ${M$(x.base).replace(' ', ' ')}, le salaire du début.`)}${effet ? pt > 0 ? dit('', 'Son agent aime ça', `L’argent rentre plus vite : il baisse sa demande de ${String(effet).replace('.', ',')} %.`) : dit('st', 'Son agent est moins chaud', `Il attend son argent : il monte sa demande de ${String(effet).replace('.', ',')} %.`) : ''}${pt > 0 ? dit('', 'Si tu le rachètes un jour', 'Les grosses saisons sont déjà payées. Il en reste moins à racheter.') : pt < 0 ? dit('st', 'Un rachat coûterait plus cher', 'Le gros de l’argent est à la fin.') : ''}</ul>`;
    return `${o.an > 1 ? `<div class="sg26">${[['egal', 'Égal'], ['tot', 'Plus tôt'], ['tard', 'Plus tard']].map(([k, t]) => `<button type="button" data-a="negrep:${i}:${k}" aria-pressed="${rep === k}">${t}</button>`).join('')}</div>` : ''}<ul class="an26 ${o.an > 1 ? '' : 'un'}">${par.map((v, n) => `<li><span>${nom(n)}</span><i><s style="width:${v / haut * 100}%"></s></i>${o.an > 1 ? `${pas(n, -100)}<b>${dec(v / 1000)}</b>${pas(n, 100)}` : `<b>${dec(v / 1000)}</b>`}</li>`).join('')}</ul>${sb ? `<p class="mo26"><span>Dont boni à la signature</span><b>${M$(sb)}</b></p>` : ''}<p class="mo26"><span>Sur ton plafond, chaque saison</span><b>${M$(o.sal)}</b></p>${regles}`;
  }
  function negocier(i) {
    const p = P(i), d = Negociation.dossier(S, i), o = d.off, v = Negociation.demandes(S, p, d), g = Negociation.agent(p), t = Negociation.traits(S, p), ferme_ = Negociation.bloque(S, p, d), signe = !negociable(p);
    const haut = dlg.open && dlg.dataset.neg === String(i) ? dlg.scrollTop : 0;
    const ligne = (n, c, x, k) => `<tr><td>${n}</td><td>${c}</td><td>${x}</td><td id="ec-${k}"></td></tr>`;
    const jauge_ = (n, x) => `<div class="lab"><span>${n}</span><b>${x} %</b></div>${barre(x)}`;
    const comp = Negociation.comparables(S, p), moy = x => x.s[0] && x.p !== 'G' ? dec(E.pts(x.s) / x.s[0]) : '—';
    const rangee = (x, moi) => `<tr class="${moi ? 'me' : ''}"><td>${lk(x)}</td><td>${x.age}</td><td>${E.ovr(x)}</td><td>${x.p === 'G' ? x.s[4] ? E.sv(x.s).toFixed(3).replace('0.', ',') : '—' : moy(x)}</td><td>${moi ? '—' : x.k.an}</td><td>${moi ? '—' : dec(x.k.sal / 1000)}</td><td>${moi ? '—' : (x.k.sal / Contrats.plafond(S.yr, S) * 100).toFixed(1).replace('.', ',') + ' %'}</td></tr>`;
    fenetre(`Négociation · ${full(p)}`, `<p class="mut">${E.pos2(p) ? poste52(p) : PN[p.p]} · ${p.age} ans · cote ${E.ovr(p)} · autonome ${Contrats.autonome(p) ? 'sans' : 'avec'} restriction · ronde ${d.tours + 1} · espace actuel ${M$(Contrats.espace(S, S.me))}${Contrats.coussin(S, S.me) ? `, plus ${M$(Contrats.coussin(S, S.me))} permis l’été` : ''}</p>${p.age >= 35 ? '<p class="mut">35 ans et plus : sur plus d’un an, avec un boni à la signature ou un salaire qui baisse, son salaire compte au complet, même au club-école ou à la retraite.</p>' : ''}
    <p class="prio9"><b>Sa priorité : ${Negociation.PRIORITES[Negociation.priorite(p)][0].toLowerCase()}.</b> ${Negociation.PRIORITES[Negociation.priorite(p)][1]}</p>
    ${argumentsAgent(p)}
    <div class="table-nego"><div>
    ${bloc('Offres sur la table', Negociation.contreOffre(S, d) ? 'Demande à jour' : '', `<div class="scroll"><table class="termes"><tr><th>Terme</th><th>Ton offre</th><th>Demande</th><th>Écart</th></tr>
      ${ligne('Type', champ('v2', 'Type de contrat', o.v2 ??= Contrats.pleine(S) && p.t === -1 && Contrats.accepte2v(S, p) ? 1 : 0, [[0, 'Un volet'], [1, 'Deux volets']]), Contrats.accepte2v(S, p) ? 'un ou deux' : 'un volet', 'v2')}${Contrats.pleine(S) && p.t === -1 ? `<tr class="note"><td colspan="4" class="mut">Ta formation est pleine : ${Contrats.accepte2v(S, p) ? 'à deux volets, il ira au club-école.' : 'il n’accepte pas les mineures. Libère un poste.'}</td></tr>` : ''}
      ${ligne('Durée', champ('an', 'Durée', o.an, Array.from({ length: Contrats.dureeMax(S, p) }, (_, n) => [n + 1, ans(n + 1)])), ans(v.an), 'an')}
      ${ligne('Cap annuel (M$)', `<span class="pas"><button type="button" data-a="negsal:${i}:-100" aria-label="Baisser de 100 000 $">−</button><input data-neg="sal" aria-label="Salaire annuel en millions" type="number" inputmode="decimal" step="0.025" min="${Contrats.minimum(S.yr) / 1000}" max="${Contrats.maximum(S.yr, S) / 1000}" value="${o.sal / 1000}"><button type="button" data-a="negsal:${i}:100" aria-label="Monter de 100 000 $">+</button></span>`, M$(v.sal), 'sal')}
      ${ligne('Bonis à la signature', champ('sb', 'Bonis à la signature', o.sb, [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60].map(x => [x, x + ' %'])), v.sb + ' %', 'sb')}
      ${Contrats.autonome(p) ? ligne(`Clause ${aide28('ctr', 'les clauses')}`, champ('cl', 'Clause', o.cl, Negociation.CLAUSES.map(x => [x, x || 'Aucune'])), v.cl || 'aucune', 'cl') : '<tr><td>Clause</td><td><span class="mut">Non permise</span></td><td></td><td></td></tr><tr class="note"><td colspan="4" class="mut">Les clauses sont réservées aux joueurs autonomes sans restriction (27 ans ou 7 saisons).</td></tr>'}
      ${p.p !== 'G' ? ligne('Rôle promis', champ('role', 'Rôle promis', o.role, [[0, 'Aucun'], [1, 'Important'], [2, p.p === 'D' ? '1re paire' : '1er trio']]), ['aucun', 'important', p.p === 'D' ? '1re paire' : '1er trio'][v.role], 'role') : ''}
      ${Contrats.bonisPermis(p, o.an) ? `<tr><td>Bonis de performance</td><td>${champ('bonis', 'Bonis de performance', o.bonis, [0, 500, 1000, 2000].map(x => [x, x ? M$(x) : 'Aucun']))}</td><td></td><td></td></tr>` : ''}</table></div><div class="pad"><button class="btn alt" data-a="negcopier:${i}">Accepter toutes ses demandes</button><p class="mut">Remplit ton offre avec ce qu’il demande. Tu n’es pas obligé de tout donner : plus d’argent, d’années ou de boni peut compenser le reste.</p></div>`)}
    ${bloc('Année par année', '<b id="ng-total"></b>', '<div class="scroll" id="ng-struct"></div>')}
    ${comp.length ? bloc('Comparables', 'en M$', `<div class="scroll"><table><tr><th>Joueur</th><th>Âge</th><th>Cote</th><th>${p.p === 'G' ? '%ARR' : 'PTS/PJ'}</th><th>Ans</th><th>Cap</th><th>% plafond</th></tr>${comp.map(x => rangee(x)).join('')}${rangee(p, true)}</table></div>`) : ''}
    </div><div>
    ${bloc(esc(g.nom), 'agent · ' + g.style, `<p class="mut relag">Votre relation : <b>${Negociation.climat(Negociation.relation(S, g.nom))}</b>. ${esc(g.effet)}</p><div class="fil">${d.msgs.slice(-5).map(([qui, x]) => `<p class="${qui ? 'moi' : ''}"><b>${qui ? 'Toi' : esc(g.nom.split(' ').pop())}</b>${esc(x)}</p>`).join('')}</div>`)}
    ${bloc('Lecture du joueur', `patience ${Math.max(0, d.patience)}/${(d.max || Negociation.PATIENCE)}`, `<div class="pad">${jauge_('Envie d’être ici', t.rester)}${jauge_('Importance de l’argent', t.argent)}${jauge_('Importance du rôle', t.role)}${jauge_('Patience', t.patience)}</div>`)}
    ${bloc('Effet sur le plafond', '', '<div class="scroll" id="ng-cap"></div>')}
    ${bloc('Ton adjoint', '', '<div class="pad" id="ng-avis"></div>')}
    </div></div>
    <div class="actions">${signe ? '<p class="V">Contrat signé.</p>' : ferme_ ? `<p class="neg">Les discussions sont rompues. ${S.ph === 'season' ? `Tu pourras rappeler dans ${d.rompu - S.d} jour${d.rompu - S.d > 1 ? 's' : ''}.` : 'Tu pourras rappeler une fois la saison commencée ou la prochaine saison.'}</p>` : Negociation.attente(S, i) ? `<p class="rep">Offre envoyée. L’agent : « ${Negociation.attente(S, i).mot || 'On y réfléchit.'} »</p><button class="btn alt" data-a="retoffre:${i}">Retirer l’offre</button>` : `<button class="btn" data-a="signer:${i}">Envoyer l’offre</button><button class="btn alt" data-a="rompre:${i}">Rompre les discussions</button>`}</div>`);
    dlg.dataset.neg = i; dlg.classList.add('large'); dlg.scrollTop = haut;
    chiffres(i);
  }
  function signer(i) {
    const r = lg ? Negociation.proposer(S, i) : Negociation.envoyer(S, i);
    if (!r.ok) { save(); return toast(r.raison); }
    Courrier.offreFaite(S, i, Negociation.dossier(S, i).msgs);
    if (r.differe) { dlg.close(); save(); draw(); return toast(`Offre envoyée. « ${r.mot} »`); }
    Reaction.signatures(S);
    if (r.attente) { dlg.close(); save(); draw(); return toast('Offre déposée. Réponse à l’heure suivante.'); }
    if (r.accepte) { News.note(S, `${full(P(i))} a signé un contrat.`); dlg.close(); save(); draw(); return toast(`${P(i).f} ${P(i).l} a signé.${r.ecole ? ' Il se rapporte au club-école.' : ''}`); }
    save(); negocier(i); toast(r.rompu ? 'L’agent rompt les discussions.' : 'Offre refusée : lis la réponse de l’agent.');
  }
  function geste(r, texte) { if (!r.ok) return toast(r.raison); dlg.close(); save(); draw(); toast(texte); }

  /* ---------- Vestiaire, presse et propriétaire ---------- */
  const barre = v => `<div class="bar"><i class="${v < 45 ? 'lo' : ''}" style="width:${v}%"></i></div>`;
  let vfiltre = 'tous', vong = 'chambre';
  const teinte = m => m < 45 ? 'var(--red)' : m < 70 ? 'var(--or)' : 'var(--ok)';
  const thermo = (m, n = '') => `<div class="connu"><span>${n || Vestiaire.humeur(m)}</span><i><b style="width:${Math.round(m)}%;background:${teinte(m)}"></b></i></div>`;
  function carteHumeur(p) {
    const m = Math.round(Vestiaire.moral(p)), promis = S.promesses.find(x => x.i === p.i), mots = [p.i === S.capitaine ? 'Capitaine' : S.adjoints?.includes(p.i) ? 'Assistant' : '', p.demande ? 'Veut partir' : '', promis ? 'Promesse en cours' : '', p.inj ? 'Blessé' : ''].filter(Boolean);
    return `<article class="humeur" style="--h:${teinte(m)}"><button class="tete" data-a="player:${p.i}" data-ab="${p.p}"><small>${PN[p.p]} · ${p.age} ans · cote ${E.ovr(p)}</small><strong>${full(p)}</strong></button>
      ${mots.length ? `<p class="etiq">${mots.map(x => `<em>${x}</em>`).join('')}</p>` : ''}${thermo(m, `${Vestiaire.humeur(m)} · ${m} %`)}<p class="trait">${Vestiaire.portrait(p)}</p>
      <footer><button class="btn alt" data-a="jaser:${p.i}">Lui parler</button></footer></article>`;
  }
  /* ---------- Descendre dans la chambre ---------- */
  let motChambre = null, gesteChambre = 'rien';
  const CONSEIL22 = { amis: 'Ils digèrent mal son départ. Descends leur en parler.', vet: 'Ils veulent gagner tout de suite. Une victoire ou un bon mot dans la chambre les ramène.', jeune: 'Donne-leur de la glace ou va leur parler.', noyau: 'Une victoire ou un bon mot dans la chambre les ramène.' };
  const clans22 = l => `<div class="clans22">${l.map(g => `<div class="${g.ton > 0 ? 'oui' : g.ton < 0 ? 'non' : ''}"><b>${esc(g.nom)}<em>Moral ${g.moral} %</em></b><span>${g.ids.length} joueur${g.ids.length > 1 ? 's' : ''}. ${g.ton > 0 ? 'Avec toi. Rien à faire, continue.' : `${g.ton < 0 ? 'Loin de toi.' : 'Entre deux.'} ${CONSEIL22[g.k]}`}</span></div>`).join('')}</div>`;
  const clans9 = (l, avecD) => !avecD ? clans22(l) : `<div class="clans9">${l.map(g => `<div class="${g.ton > 0 ? 'oui' : g.ton < 0 ? 'non' : ''}"><b>${esc(g.nom)}</b><span>${g.mot}${g.d ? ` · ${g.d > 0 ? '+' : '−'}${Math.abs(g.d)}` : ' · 0'}</span></div>`).join('')}</div>`;
  const porteChambre = () => {
    const n = Chambre.attente(S), ok = Chambre.possible(S), mo = Chambre.moment(S), hier = Chambre.lendemain(S), v = Chambre.voix(S);
    return `<div class="porte9"><div><b>Descendre dans la chambre</b><span>${mo ? esc(mo.texte) : ok ? 'Parler à tout le groupe. Une fois aux trois semaines, pas plus.' : n ? `Tu y es allé récemment. De nouveau possible dans ${n} jour${n > 1 ? 's' : ''}.` : 'Possible pendant la saison, après trois matchs.'}${v ? ` ${v}` : ''}${hier ? `<br>${hier}` : ''}</span></div>${ok ? '<button class="btn" data-a="chambre">Descendre</button>' : ''}</div>${S.ph === 'season' || S.ph === 'playoffs' ? clans9(Chambre.clans(S)) : ''}`;
  };
  function chambre() {
    if (!Chambre.possible(S)) return toast(Chambre.attente(S) ? 'Tu y es allé récemment. Laisse-les respirer.' : 'Ce n’est pas le moment.');
    const c = Chambre.climat(S), k = Chambre.conseil(S), mo = Chambre.moment(S), reg = Chambre.regulier(S), dem = Chambre.demande(S), v = Chambre.voix(S);
    const occ = mo ? [[mo.genre, mo.n, mo.d, 1], ...(mo.choix || []).map(x => [...x, 2])] : [], jours = reg ? Chambre.MESSAGES : [], l = [...occ, ...jours], special = occ.some(x => x[0] === motChambre), range = !!mo?.choix && jours.length > 0,
      boutons = l => `<div class="mots9">${l.map(([x, n, t, s]) => `<button class="${s ? 'moment9' : ''}" data-a="chambremot:${x}" aria-pressed="${motChambre === x}">${s === 1 && !mo.choix ? '<i>Pour l’occasion</i>' : ''}<b>${esc(n)}</b><span>${esc(t)}</span></button>`).join('')}</div>`, choisi = l.some(x => x[0] === motChambre), G = reg && choisi && !special ? Chambre.gestes(S) : null;
    if (!G || !G.some(g => g[0] === gesteChambre)) gesteChambre = 'rien';
    fenetre('La chambre', `<div class="ch9"><div class="climat9"><b>${c.moral}</b><strong>${c.titre}</strong><small>${c.texte}${v ? ` ${v}` : ''}</small></div>
      ${clans9(Chambre.clans(S))}
      <div class="avis9"><b>${esc(k.nom)}, ${k.titre}</b><p>${esc(k.texte)}</p></div>
      ${dem ? `<div class="avis9"><b>${esc(P(S.capitaine).f)} ${esc(P(S.capitaine).l)}, ton capitaine</b><p>${dem.veut === 'viens' ? 'Les gars auraient besoin de t’entendre. Descends donc.' : 'Laisse-moi la chambre quelques jours. Je m’en occupe.'}</p></div>` : ''}
      <h2>Qu’est-ce que tu leur dis ?</h2>${range ? `${boutons(occ)}<details class="autre9" ${choisi && !special ? 'open' : ''}><summary>Parler d’autre chose</summary>${boutons(jours)}</details>` : boutons(l)}
      ${G ? `<h2>Avec un geste ?</h2><div class="mots9 gestes9">${G.map(([x, n, t]) => `<button data-a="chambregeste:${x}" aria-pressed="${gesteChambre === x}"><b>${esc(n)}</b><span>${esc(t)}</span></button>`).join('')}</div>` : ''}
      <div class="pied9"><button class="btn" data-a="chambreparler" ${choisi ? '' : 'disabled'}>${choisi ? 'Entrer dans la chambre' : 'Choisis ton message'}</button><p class="mut">${special ? 'Cette visite ne compte pas dans tes trois semaines.' : reg ? 'Tu ne pourras pas y redescendre avant trois semaines.' : 'Une visite pour l’occasion seulement.'}</p></div></div>`);
  }
  function apresChambre(r) {
    const signe = d => d > 0 ? `+${d}` : `−${-d}`, coul = d => d > 0 ? '#5fb98a' : '#e0606a';
    fenetre('La chambre', `<div class="ch9"><p class="scene9">${esc(r.scene)}</p>
      <div class="bilan9"><b>${r.avant}</b><i>→</i><b ${r.apres === r.avant ? '' : `style="color:${coul(r.apres - r.avant)}"`}>${r.apres}</b><span>Moral du groupe.<br>L’effet s’estompe en une dizaine de jours.</span></div>
      ${clans9(r.camps, true)}
      ${r.reactions.length ? `<h2>Les réactions</h2><ul class="rx9">${r.reactions.map(x => `<li style="--k:${coul(x.d)}">${lk(P(x.i))}<em>${signe(x.d)}</em><small>${esc(x.dit)}</small></li>`).join('')}</ul>` : ''}
      ${r.change.length ? `<h2>Ce qui change</h2><ul class="rx9">${r.change.map(([n, t]) => `<li style="--k:var(--or)"><b>${esc(n)}</b><small>${esc(t)}</small></li>`).join('')}</ul>` : ''}
      <div class="pied9"><button class="btn" data-a="close">Sortir de la chambre</button></div></div>`);
  }
  /* ---------- La vie de vestiaire : un moment à décider, puis le lendemain ---------- */
  const OBJ9 = {
    ceinture: '<path d="M2 14h16v12H2zM46 14h16v12H46z" fill="#6b4a2b"/><rect x="16" y="5" width="32" height="30" rx="9" fill="#d4a44c"/><rect x="21" y="10" width="22" height="20" rx="6" fill="#8d6722"/><path d="M32 12l2.4 5 5.4.6-4 3.7 1.1 5.3-4.9-2.7-4.9 2.7 1.1-5.3-4-3.7 5.4-.6z" fill="#ffe09a"/>',
    casque: '<path d="M10 28a22 22 0 0 1 44 0z" fill="#e5b52f"/><path d="M28 7h8v14h-8z" fill="#ffd766"/><rect x="4" y="27" width="56" height="6" rx="3" fill="#c7951c"/>',
    cape: '<path d="M22 5h20l11 31q-10-5-21 0-11-5-21 0z" fill="#a72b36"/><path d="M22 5h20l-3 6H25z" fill="#d4a44c"/><path d="M28 12l-5 21M36 12l5 21" stroke="#7a1c26" stroke-width="2"/>',
    hache: '<path d="M14 36L44 6" stroke="#8a5f36" stroke-width="5" stroke-linecap="round"/><path d="M36 6q10-6 18 2 4 8-2 16-3-9-16-11z" fill="#b8c2cc"/>'
  };
  const objet9 = k => `<svg viewBox="0 0 64 40" aria-hidden="true">${OBJ9[k]}</svg>`;
  let choixM = null;
  function moment() {
    const x = Vie.attend(S); if (!x) return toast('C’est réglé : le capitaine s’en est occupé.');
    if (!x.choix.some(c => c[0] === choixM)) choixM = null;
    const total = x.fac ? x.fac.reduce((s, f) => s + f[1], 0) : 0, sous9 = n => `${String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0')}\u00a0$`, neuf = x.cle === 'trophee';
    fenetre(esc(x.titre), `<div class="ch9">${x.cle === 'adieu' ? `<section class="affiche fiche-j" style="--a:${me().c1};--b:${me().c1}" data-b1="${P(x.i).n}"><small>${x.sur ? 'Son dernier match à la maison' : 'Peut-être son dernier match ici'}</small><strong>${esc(x.t)}</strong><span>${esc(x.s)}</span></section>` : `<div class="climat9 v24"><div><strong>${esc(x.t)}</strong><small>${esc(x.s)}</small></div></div>`}
      ${x.scene ? `<p class="scene9">${esc(x.scene)}</p>` : ''}
      <div class="avis9"><b>${esc(x.avis[0])}</b><p>${esc(x.avis[1])}</p></div>
      ${x.fac ? `<div class="fact24">${x.fac.map(([t, m]) => `<p><span>${esc(t)}</span><b>${sous9(m)}</b></p>`).join('')}<p class="t"><span>L’addition, environ</span><b>${sous9(total)}</b></p></div>` : ''}
      <h2>${neuf ? 'Ton objet cette saison' : 'Tu réponds quoi ?'}</h2><div class="mots9 liste9 ${neuf ? 'objets24' : ''}">${x.choix.map(([k, n, t]) => `<button data-a="momentchoix:${k}" aria-pressed="${choixM === k}">${neuf ? objet9(k) : ''}<div><b>${esc(n)}</b><span>${esc(t)}</span></div></button>`).join('')}</div>
      <div class="pied9"><button class="btn" data-a="momentok" ${choixM ? '' : 'disabled'}>${choixM ? 'Confirmer' : 'Fais ton choix'}</button><button class="btn alt" data-a="momentcap">Laisser le capitaine décider</button></div></div>`);
  }
  function lendemain24(r) {
    const signe = d => d > 0 ? `+${d}` : `−${-d}`, coul = d => d > 0 ? '#5fb98a' : d < 0 ? '#e0606a' : 'var(--or)';
    fenetre(esc(r.titre), `<div class="ch9"><p class="mut">${r.parCap ? 'Ton capitaine a choisi' : 'Ton choix'} : ${esc(r.choix)}</p><p class="scene9">${esc(r.scene)}</p>
      <div class="bilan9"><b>${r.avant}</b><i>→</i><b ${r.apres === r.avant ? '' : `style="color:${coul(r.apres - r.avant)}"`}>${r.apres}</b><span>Moral du groupe.</span></div>
      ${r.reactions.length ? `<h2>Les réactions</h2><ul class="rx9">${r.reactions.map(x => `<li style="--k:${coul(x.d)}">${lk(P(x.i))}${x.d ? `<em>${signe(x.d)}</em>` : '<em></em>'}<small>${esc(x.dit)}</small></li>`).join('')}</ul>` : ''}
      ${r.change.length ? `<h2>Ce qui change</h2><ul class="rx9">${r.change.map(([n, t]) => `<li style="--k:var(--or)"><b>${esc(n)}</b><small>${esc(t)}</small></li>`).join('')}</ul>` : ''}
      <div class="pied9"><button class="btn" data-a="close">Fermer</button></div></div>`);
  }
  /* ---------- Le point de presse ---------- */
  // Celui qui parle, devant le mur aux couleurs du club : l'entraîneur, le DG (de dos aux lumières) ou un joueur en chandail
  function podium44(qui, titre, sous, p) {
    if (qui === 'coach') return pupitre44(Visages.tete(Visages.rang(S.bancs[S.me], Entraineurs.coach(S)), me().c1), titre, sous);
    const poil = '#4a3524', c = me().c1;
    const corps = qui === 'joueur' ? `<path d="M8 112c2-30 18-42 38-46h28c20 4 36 16 38 46z" fill="${c}"/><path d="M12 100h96" stroke="#fff" stroke-width="7" opacity=".85"/><path d="M50 62l10 12 10-12" fill="none" stroke="#fff" stroke-width="4"/>` : `<path d="M8 112c2-30 18-42 38-46h28c20 4 36 16 38 46z" fill="#232323"/><path d="M46 66l14 26 14-26-6-6H52z" fill="#e9edf0"/><path d="M57 72h6l4 34-7 6-7-6z" fill="${c}"/><path d="M46 66l-6 10 18 30M74 66l6 10-18 30" fill="none" stroke="#0f1720" stroke-width="3"/>`;
    const tete = `<path d="M50 48h20v14q-10 10-20 0z" fill="#c99a78"/><path d="M39 28c0-16 9-24 21-24s21 8 21 24c0 17-9 29-21 29S39 45 39 28z" fill="#dbad8a"/><path d="M47 30q4-3 9-1M64 29q5-2 9 1" stroke="${poil}" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="52" cy="34" r="1.7" fill="#2b221c"/><circle cx="68" cy="34" r="1.7" fill="#2b221c"/><path d="M60 34l-2 8h4" fill="none" stroke="#b98a68" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M54 48.5h12" stroke="#8d5a48" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M38 29C35 9 46 1 60 1s25 8 22 28c-3-9-6-13-10-14-8 3-20 3-26 0-3 2-6 6-8 14z" fill="${poil}"/>`;
    return pupitre44(`${corps}${tete}`, titre, sous);
  }
  // Le mur du club, les micros et le nom de celui qui parle
  function pupitre44(tete, titre, sous) {
    const mic = [[38, '#2f6fb0'], [62, '#a33b43'], [88, '#3b7d5c'], [112, '#c2872f']].map(([x, k], n) => `<path d="M${x} 40L${x + (n < 2 ? 6 : -6)} 14" stroke="#0a0d11" stroke-width="4"/><rect x="${x + (n < 2 ? 1 : -11)}" y="2" width="10" height="15" rx="5" fill="#0a0d11"/><rect x="${x + (n < 2 ? -2 : -10)}" y="17" width="13" height="10" fill="${k}"/>`).join('');
    return `<div class="pt44"><div class="mur44" aria-hidden="true">${crest(me(), 34).repeat(18)}</div><svg class="co44" viewBox="0 0 120 112" aria-hidden="true">${tete}</svg><svg class="mi44" viewBox="0 0 150 40" aria-hidden="true">${mic}</svg><div class="tb44"><b>${titre}</b><small>${sous}</small></div></div>`;
  }
  let micPris = false;
  function micro() {
    const x = Micro.attend(S); if (!x) return toast('Les journalistes sont partis.');
    const adv = x.t != null && x.s ? ` · ${x.s} contre ${esc(T(x.t).city)}` : '', nomC = esc(x.coach.nom), b9 = (a, n, t) => `<button data-a="${a}"><b>${n}</b>${t}</button>`;
    if (x.qui === 'joueur') return fenetre('Il s’est vidé le cœur', `<div class="ch9">${podium44('joueur', esc(full(P(x.i))), `${esc(x.titre)}${adv}`)}
      <div class="qj44"><small>${esc(x.sens)}</small><p>« ${esc(x.dit)} »</p></div><h2>Tu fais quoi ?</h2><div class="mots9 liste9">${x.choix.map(([k, n, t]) => b9(`micreac:${k}`, esc(n), `<span>${esc(t)}</span>`)).join('')}</div></div>`);
    const dg = x.qui === 'dg', tete = podium44(dg ? 'dg' : 'coach', dg ? 'Le directeur général' : nomC, `${esc(x.titre)}${adv}`);
    if (!dg && !micPris && x.no === 1) return fenetre('Point de presse', `<div class="ch9">${tete}<p>Les journalistes attendent. ${x.total} questions.</p><div class="mots9 liste9">${b9('micmoi', 'Choisir ses réponses', '<span>Tu décides ce que ton entraîneur va dire. Tout le monde écoute.</span>')}${b9('miclui', `Laisser ${nomC} y aller`, `<span>${x.coach.patience <= 2 ? 'Un caractère dur et des phrases courtes. Il y en aura peut-être une de trop.' : x.coach.patience >= 4 ? 'Du genre à protéger ses joueurs, rarement mordant.' : 'Des réponses franches, sans surprise.'}</span>`)}</div><p class="mut">Si tu n’y touches pas, ton entraîneur ira sans toi avant le prochain match.</p></div>`);
    const q = x.question;
    fenetre('Point de presse', `<div class="ch9">${tete}<div class="pas44" role="img" aria-label="Question ${x.no} sur ${x.total}">${Array.from({ length: x.total }, (_, i) => `<i class="${i < x.no ? 'f' : ''}"></i>`).join('')}</div>
      <div class="qj44"><small>${esc(q.de)}, ${esc(q.media)}</small><em>${esc(q.style)}</em><p>${esc(q.texte)}</p></div>
      <div class="mots9 liste9">${q.choix.map(([n, t, e]) => b9(`micrep:${n}`, `« ${esc(t)} »`, indice9(e))).join('')}${b9('micrep:rien', 'Pas de commentaire', '<span>Ils écriront leur propre version.</span>')}</div></div>`);
  }
  /* ---------- La conférence du DG avant le premier match ---------- */
  let entree48 = false; // il s'est assis : on ne montre plus l'invitation
  function conference() {
    const x = Rentree.attend(S); if (!x) return toast('Les journalistes sont partis.');
    for (const c of [x, ...x.choix || []]) for (const k of ['texte', 'dit']) if (c[k]) c[k] = c[k].replace(/ ([?!:])/g, '\u00a0$1');
    const tete = podium44('dg', 'Le directeur général', `Saison ${2025 + S.yr}-${2026 + S.yr}`), b = (a, n, t) => `<button data-a="${a}"><b>${n}</b>${t}</button>`;
    if (!entree48 && x.no === 1) return fenetre('Ta conférence de presse', `<div class="ch9">${tete}<p>Toute la presse est là. C’est toi qui annonces l’objectif de la saison, et le classement dira au printemps si tu avais raison.</p>
      <div class="jr48"><p><small>Le propriétaire espère</small><b>${esc(x.voulu)}</b></p><p><small>Les experts te voient</small><b>${ords(x.rang)} sur ${S.teams.length}</b></p></div>
      <div class="mots9 liste9">${b('confmoi', 'S’asseoir devant les micros', '<span>Quatre questions. Tout le monde écoute.</span>')}${b('confnon', 'Ne pas y aller', '<span>L’objectif sera celui du propriétaire. Les partisans et les médias n’aimeront pas la chaise vide.</span>')}</div><p class="mut">Tu peux aussi y aller plus tard, avant le premier match.</p></div>`);
    fenetre('Ta conférence de presse', `<div class="ch9">${tete}<div class="pas44" role="img" aria-label="Question ${x.no} sur ${x.total}">${Array.from({ length: x.total }, (_, i) => `<i class="${i < x.no ? 'f' : ''}"></i>`).join('')}</div>
      <div class="qj44"><small>${esc(x.de)}, ${esc(x.media)}</small><p>${esc(x.texte)}</p></div>
      <div class="mots9 liste9 conf48">${x.choix.map(c => b(`confrep:${c.n}`, c.nom ? `${esc(c.nom)}${c.voulu ? ' <em>ce que le proprio espère</em>' : ''}` : `« ${esc(c.dit)} »`, `${c.nom ? `<span>« ${esc(c.dit)} »</span>` : ''}${c.but ? `<small class="but48">${esc(c.but)}</small>` : ''}${indice9(c.effet)}${c.gage ? `<small class="but48">${esc(c.gage)}</small>` : ''}`)).join('')}</div></div>`);
  }
  const listeEffets = l => { const signe = d => d > 0 ? `+${d}` : d < 0 ? `−${-d}` : '0', coul = d => d > 0 ? '#5fb98a' : d < 0 ? '#e0606a' : 'var(--or)'; return `<ul class="rx9">${l.map(x => `<li style="--k:${coul(x.d)}">${x.i != null ? lk(P(x.i)) : `<b>${esc(x.n)}</b>`}<em style="color:${coul(x.d)}">${signe(x.d)}</em><small>${esc(x.t)}</small></li>`).join('')}</ul>`; };
  function apresConf(r) {
    fenetre('Après ta conférence', `<div class="ch9"><section class="une44"><small>La manchette de demain</small><p>${esc(r.titre)}</p></section>
      <div class="jr48"><p><small>${r.absent ? 'L’objectif du propriétaire' : 'Ton objectif'}</small><b>${esc(S.obj.texte)}</b><span>${esc(r.but)}</span></p></div>
      <h2>Ce que ça change</h2>${listeEffets(r.lignes)}
      ${r.coach ? `<h2>Ton entraîneur</h2><div class="qj44"><small>${esc(r.coach.nom)}</small><p>« ${esc(r.coach.dit)} »</p></div>` : ''}
      ${r.appel != null ? `<p>Une reconstruction, ça fait sonner le téléphone : un club te fait déjà une offre pour ${lk(P(r.appel))}.</p>` : ''}
      <p class="mut">Tu peux suivre ton objectif dans Bureau, « Mon club ». À la mi-saison, tu pourras le changer une fois.</p>
      <div class="pied9"><button class="btn" data-a="close">Fermer</button></div></div>`);
  }
  function carteBut() {
    const x = Rentree.suivi(S); if (!x) return Rentree.attendue(S) ? '<h2>Ton objectif</h2><p>Tu l’annonces en conférence de presse avant le premier match.</p><p><button class="btn" data-a="rentree">Y aller</button></p>' : '';
    const coul = { tenu: '#5fb98a', bon: '#5fb98a', rate: '#e0606a', loin: '#e0606a' }[x.etat] || 'var(--or)';
    return `<h2>${x.absent ? 'L’objectif du propriétaire' : 'Ton objectif'}</h2><div class="jr48" style="--k:${coul}"><p><small>${x.mot}</small><b>${esc(x.texte)}</b><span>${x.etat === 'debut' ? esc(x.but) : `Tu es au ${ords(x.rang)} rang. ${esc(x.but)}`}</span></p></div>
      ${x.visage != null && !x.absent ? `<p>Le visage de ta saison : ${lk(P(x.visage))}.</p>` : ''}${x.change ? `<p class="mut">${x.change === 'h' ? 'Haussé' : 'Baissé'} à la mi-saison.</p>` : ''}${Rentree.revision(S) ? '<p><button class="btn alt" data-a="objectif">Réviser mon objectif</button></p>' : ''}`;
  }
  function carteVision() {
    const x = Vision.suivi(S); if (!x) return '';
    const coul = { tenu: '#5fb98a', rate: '#e0606a' }[x.etat] || 'var(--or)';
    return `<h2>La vision du propriétaire</h2><div class="jr48" style="--k:${coul}"><p><small>${x.mot}</small><b>${esc(x.texte)}</b><span>${esc(x.but)}</span></p></div>
      ${x.res.length ? `<ul class="ls">${x.res.map(r => `<li><span class="g">${2025 + r.yr}-${String(26 + r.yr).slice(-2)}${x.k === 'r' ? `<br><span class="mut">${r.jeunes} jeune${r.jeunes > 1 ? 's' : ''} avec un vrai rôle</span>` : ''}</span><b>${Vision.annee(r)}</b></li>`).join('')}</ul>` : ''}${Vision.discussion(S) ? '<p><button class="btn alt" data-a="vision">En discuter avec lui</button></p>' : ''}`;
  }
  /* ---------- Le DG rival, et le club qui te veut ---------- */
  const tete59 = (nom, t) => `<svg class="te59" viewBox="4 -8 112 108" aria-hidden="true" style="background:${T(t).c1}">${Visages.tete(Visages.dg(nom), T(t).c1)}</svg>`;
  const quand59 = x => x.ete ? `Été ${2025 + x.yr}` : new Date(Date.UTC(2025 + x.yr, 9, 2 + x.d)).toLocaleDateString('fr-CA', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const depuis59 = n => n > 1 ? ` · depuis ${n} ans` : n ? ' · depuis un an' : '';
  function carteRival() {
    const x = Rival.fiche(S); if (!x) return '';
    return `<h2>Ton rival</h2><div class="riv59" style="--c1:${T(x.t).c1}">${tete59(x.nom, x.t)}<div><small>DG de ${esc(T(x.t).city)}${depuis59(x.depuis)}</small><b>${esc(x.nom)}</b><span>« ${esc(x.mot)} »</span></div></div>
      <div class="nbs9 trois59"><div><b>${x.mm.join('-')}</b><span>Contre ce club</span></div><div><b>${x.ser.join('-')}</b><span>En séries</span></div><div><b>${x.vol}</b><span>Joueurs perdus</span></div></div>
      ${x.enjeu ? `<p class="mut">${esc(x.enjeu)}</p>` : ''}<ul class="ls">${x.h.map(y => `<li><span class="g">${esc(y.t)}<br><span class="mut">${esc(quand59(y))}</span></span></li>`).join('')}</ul>`;
  }
  const choix59 = (l, act) => `<div class="mots9 liste9 conf48">${l.map(c => `<button data-a="${act}:${c.k}"><b>${esc(c.nom)}</b><small class="but48">${esc(c.but)}</small>${indice9(c.effet)}</button>`).join('')}</div>`;
  function coupRival() {
    const x = Rival.attend(S); if (!x) return toast('C’est déjà réglé.');
    fenetre(esc(x.titre), `<div class="ch9"><div class="riv59" style="--c1:${T(x.t).c1}">${tete59(x.nom, x.t)}<div><small>DG de ${esc(T(x.t).city)}</small><b>${esc(x.nom)}</b><span>« ${esc(x.dit)} »</span></div></div><p>${esc(x.texte)}</p>${choix59(x.choix, 'rivalrep')}</div>`);
  }
  function offrePoste() {
    const x = Poste.attend(S); if (!x) return toast('Cette offre n’est plus là.');
    const col = y => `<div style="--c1:${y.c1}"><b>${esc(y.ville)}</b>${[['Saison', `${ords(y.rang)}, ${y.serie}`], ['Plafond libre', M1(y.espace)], ['Meilleur joueur', esc(y.as || '—')], ['Vision du proprio', esc(y.mission)]].map(([k, v]) => `<span>${k}<strong>${v}</strong></span>`).join('')}</div>`;
    fenetre('Un autre club te veut', `<div class="ch9"><p>Le propriétaire de <b>${esc(x.ville)}</b> cherche un DG et il a pensé à toi. Il attend ta réponse avant le repêchage.</p><div class="cmp59">${col(x.ici)}${col(x.la)}</div>${choix59(x.choix, 'offreposte')}</div>`);
  }
  function parlerVision() {
    const x = Vision.discussion(S); if (!x) return toast('Sa vision est fixée pour les trois ans.');
    fenetre('La vision du propriétaire', `<div class="ch9"><div class="jr48"><p><small>Sur trois ans</small><b>${esc(x.texte)}</b><span>« ${esc(x.dire)} »</span></p></div>
      <div class="mots9 liste9 conf48">${x.choix.map(c => `<button data-a="visionrep:${c.k}"><b>${esc(c.nom)}</b><small class="but48">${esc(c.but)}</small>${indice9(c.effet)}</button>`).join('')}</div><p class="mut">Tu ne peux le faire qu’une fois. Il te jugera au bout des trois ans, ou dès que c’est fait.</p></div>`);
  }
  // L'adjoint a un nom pour le banc : il ne congédie jamais l'entraîneur sans ton accord
  function banc60() {
    const b = Niveaux.banc(S); if (!b) return toast('Ce n’est plus d’actualité.');
    fenetre('Changer d’entraîneur ?', `<div class="ch9"><div class="jr48"><p><small>${ords(b.rang)} rang, ${b.v} victoire${b.v > 1 ? 's' : ''} à tes 10 derniers matchs</small><b>${esc(b.neuf.nom)}</b><span>Ton adjoint le verrait derrière ton banc.</span></p></div>
      <div class="mots9 liste9"><button data-a="banc60ok:oui"><b>Engager ${esc(b.neuf.nom)}</b><span>Cote ${b.cote[1]}, contre ${b.cote[0]} pour ${esc(b.ancien.nom)}, qui serait payé jusqu’à la fin de son contrat.</span></button><button data-a="banc60ok:non"><b>Garder ${esc(b.ancien.nom)}</b><span>Ton adjoint n’en reparlera pas cette saison.</span></button></div></div>`);
  }
  function reviserBut() {
    const x = Rentree.revision(S); if (!x) return toast('Ton objectif ne peut plus changer cette saison.');
    fenetre('Mi-saison : ton objectif', `<div class="ch9"><div class="jr48"><p><small>${x.mot}</small><b>${esc(x.texte)}</b><span>Tu es au ${ords(x.rang)} rang.</span></p></div>
      <div class="mots9 liste9 conf48">${x.choix.map(c => `<button data-a="objrev:${c.k}"><b>${esc(c.nom)}</b><small class="but48">${esc(c.but)}</small>${indice9(c.effet)}</button>`).join('')}</div><p class="mut">Tu ne peux le faire qu’une fois. Ensuite, c’est le classement qui parle.</p></div>`);
  }
  function apresMicro(r) {
    const signe = d => d > 0 ? `+${d}` : d < 0 ? `−${-d}` : '0', coul = d => d > 0 ? '#5fb98a' : d < 0 ? '#e0606a' : 'var(--or)', li = (n, d, t) => `<li style="--k:${coul(d)}">${n}<em style="color:${coul(d)}">${signe(d)}</em><small>${t}</small></li>`;
    fenetre('Après les micros', `<div class="ch9">${r.seul && r.qui !== 'joueur' ? `<p class="mut">${r.qui === 'dg' ? 'Tu ne t’es pas présenté.' : 'Ton entraîneur a répondu sans toi.'}</p>` : ''}
      <section class="une44"><small>La manchette de demain</small><p>${esc(r.titre)}</p></section>
      ${r.gaffe && !r.fait ? `<h2>Une phrase de trop</h2><p>La phrase fait le tour des tribunes. Tu fais quoi ?</p><div class="mots9 liste9">${Object.entries(Micro.APRES).map(([k, [n, t]]) => `<button data-a="micapres:${k}"><b>${esc(n)}</b><span>${esc(t)}</span></button>`).join('')}</div>` : ''}
      ${r.fait ? `<p class="scene9">${esc(r.fait.t)}</p><ul class="rx9">${r.fait.l.map(([n, d]) => li(`<b>${esc(n)}</b>`, d, '')).join('')}</ul>` : ''}
      <h2>Ce que ça change</h2><ul class="rx9">${r.lignes.map(x => li(x.i != null ? lk(P(x.i)) : `<b>${esc(x.n)}</b>`, x.d, esc(x.t))).join('')}</ul>
      ${r.rel ? `<h2>L’autre banc répond</h2><div class="qj44"><small>${esc(r.rel.nom)}, ${esc(T(r.rel.t).city)}</small><p>« ${esc(r.rel.dit)} »</p></div>${r.rel.mot ? `<p class="mut">${esc(r.rel.mot)}</p>` : ''}` : ''}
      ${r.gage.length ? `<p><b>On va te le rappeler :</b> ${r.gage.includes('gar') ? 'le gardien promis doit commencer le prochain match.' : 'tu as promis une victoire au prochain match.'}</p>` : ''}${r.rep ? `<p class="mut">${esc(r.rep)}</p>` : ''}
      <div class="pied9"><button class="btn" data-a="close">Fermer</button></div></div>`);
  }
  // Le visage des séries : la barbe allonge d'une ronde à l'autre
  const visage24 = (n, on) => { const poil = on ? '#3b2a1e' : '#2c323a'; return `<svg viewBox="0 0 60 74" aria-hidden="true"><path d="M13 26c0-14 8-20 17-20s17 6 17 20v10c0 13-8 20-17 20s-17-7-17-20z" fill="${on ? '#d9b08c' : '#59616b'}"/><path d="M11 27C10 9 20 3 30 3s20 6 19 24c-3-8-8-11-19-11S14 19 11 27z" fill="${poil}"/>${n ? `<path d="M13 ${41 - n}c2 3 5 4 8 3 3-3 15-3 18 0 3 1 6 0 8-3v3c0 8-2 ${8 + [0, 5, 10, 17, 25][n] * .7}-17 ${12 + [0, 5, 10, 17, 25][n]}C15 ${52 + [0, 5, 10, 17, 25][n] * .7} 13 48 13 43z" fill="${poil}" opacity="${n === 1 ? .45 : 1}"/>` : ''}<path d="M25 47q5 3 10 0" stroke="${on ? '#a5705a' : '#8a929b'}" stroke-width="2.4" fill="none" stroke-linecap="round"/><g fill="#14171c"><circle cx="23" cy="31" r="2"/><circle cx="37" cy="31" r="2"/></g></svg>`; };
  function vie24() {
    const t = Vie.trophee(S), b = Vie.barbe(S), x = Vie.attend(S), h = S.vie?.an === S.yr ? S.vie.hist : [];
    return `${x ? `<div class="avis9 att24"><b>${esc(x.titre)}</b><p>${esc(x.t)}</p><button class="btn" data-a="moment">Voir</button></div>` : ''}
    ${b ? `<h2>La barbe des séries</h2><p class="mut">Plus personne ne se rase tant que vous êtes en vie.</p><div class="brb24">${['Avant', '1re ronde', '2e ronde', 'Demi-finale', 'Finale'].map((n, i) => `<div class="${i <= b.ronde ? 'on' : ''} ${i === b.ronde ? 'ici' : ''}">${visage24(i, i <= b.ronde)}<small>${n}</small></div>`).join('')}</div><h3>Le palmarès du barbier</h3><ul class="rx9 cpt24">${b.l.map(z => `<li style="--k:${['#5fb98a', 'var(--or)', 'var(--or)', '#e0606a'][z.n]}">${lk(z.p)}<em>${z.titre}</em><small>${esc(z.mot)}</small></li>`).join('')}</ul>` : ''}
    ${t ? `<h2>Le trophée du vestiaire</h2><div class="port24">${objet9(t.k)}<div>${t.i == null ? `<small>${t.nom}</small><strong>Libre</strong><small>En attente de la prochaine victoire</small>` : `<small>${t.nom} appartient à</small><strong>${lk(P(t.i), full(P(t.i)))}</strong><small>${esc(t.fait)}</small>`}</div></div>${t.mot ? `<div class="avis9"><b>${t.de != null ? `${full(P(t.de))}, qui le lui a remis` : 'Dans la chambre'}</b><p>«\u00a0${esc(t.mot)}\u00a0»</p></div>` : ''}${t.compte.length ? `<ul class="rx9 cpt24">${t.compte.slice(0, 5).map(([i, n]) => `<li style="--k:var(--or)">${lk(P(i))}<em>${n} fois</em></li>`).join('')}</ul>` : ''}` : ''}
    ${h.length ? `<h2>Souvenirs de la saison</h2><ul class="rx9">${h.map(([d, n, c, s]) => `<li style="--k:var(--or)"><b>${esc(n)}</b><span class="mut">${day(d)}</span><small>${esc(s)}</small></li>`).join('')}</ul>` : ''}`;
  }
  // La fiche : son surnom, sa manie et la rondelle de son premier but
  function chambre24(p) {
    const v = Vie.portrait(p); if (!v || (!v.surnom && !v.manie && !v.but)) return '';
    return `${v.surnom || v.manie ? `<h2>Dans la chambre</h2>${v.surnom ? `<p>On l’appelle <b>« ${esc(v.surnom)} »</b>.</p>` : ''}${v.manie ? `<p class="mut">${esc(v.manie)}</p>` : ''}` : ''}`;
  }
  const rondelle24 = p => { const b = Vie.portrait(p)?.but; return b ? `<h2>Son premier but</h2><div class="port24"><svg viewBox="0 0 80 54" aria-hidden="true"><ellipse cx="40" cy="36" rx="32" ry="14" fill="#060708"/><path d="M8 24v12M72 24v12" stroke="#2b3038"/><ellipse cx="40" cy="24" rx="32" ry="14" fill="#20252c" stroke="#4a525c"/><text x="40" y="28" text-anchor="middle" font-size="11" font-weight="700" fill="#d4a44c">1er BUT</text></svg><div><small>${esc(b.d)} ${b.an}</small><strong>Contre ${esc(b.adv)}</strong><small>${b.par ? `Rondelle récupérée par ${esc(b.par)}` : 'La rondelle est encadrée'}</small></div></div>` : ''; };
  /* ---------- Les mentors : tu jumelles un vétéran et un jeune ---------- */
  const coul9 = t => t > 0 ? '#5fb98a' : t < 0 ? '#e0606a' : 'var(--or)';
  const attribut = (p, k) => (p.p === 'G' ? E.GK : E.SK)[k].toLowerCase();
  function mentors9() {
    const l = Relations.paires(S), libres = Relations.aspirants(S), place = l.length < Relations.MAX_DUOS && libres.some(p => Relations.guides(S, p.i).length);
    return `<h2>Mentors <span class="mut">${l.length} sur ${Relations.MAX_DUOS}</span></h2><p class="mut">Jumelle un vétéran et un jeune. S’ils s’entendent, le jeune progresse plus vite. Sinon, les deux y perdent.</p>
    ${l.length ? `<ul class="rx9 paires9">${l.map(x => `<li style="--k:${coul9(x.ton)}"><div>${lk(x.mentor)} <span class="mut">avec</span> ${lk(x.jeune)}</div><em>${Math.round(x.u)}</em><small><b>${x.nom}.</b> ${x.absent ? 'Le jeune est au club-école, le jumelage attend son retour.' : x.g ? `${x.g} progrès, le dernier : ${attribut(x.jeune, x.k)}.` : 'Pas encore de progrès.'}</small><button class="btn alt" data-a="mseparer:${x.j}">Séparer</button></li>`).join('')}</ul>` : ''}
    ${place ? '<button class="btn large-plein" data-a="mentorat">Jumeler un jeune</button>' : l.length >= Relations.MAX_DUOS ? '' : '<p class="mut">Aucun autre jeune à jumeler dans ta formation.</p>'}`;
  }
  function choisirJeune() {
    const l = Relations.aspirants(S).filter(p => Relations.guides(S, p.i).length);
    if (!l.length) return toast('Aucun jeune à jumeler en ce moment.');
    fenetre('Quel jeune ?', `<div class="mots9 liste9">${l.map(p => `<button data-a="mjeune:${p.i}"><b>${full(p)}</b><span>${p.p} · ${p.age} ans · cote ${E.ovr(p)} · potentiel ${pot9(p)}</span></button>`).join('')}</div>`);
  }
  function choisirMentor(j) {
    const p = P(j), l = Relations.guides(S, j).slice(0, 8);
    fenetre(`Un mentor pour ${esc(p.l)}`, `<p class="aide22">Touche un vétéran pour former le duo.</p><p class="portrait">${Vestiaire.portrait(p)}</p><div class="mots9 liste9 duo22">${l.map(x => `<button data-a="mjumeler:${x.p.i}:${j}" style="border-left-color:${coul9(x.ton)}"><b>${full(x.p)}</b><span>${x.p.p} · ${x.p.age} ans · cote ${E.ovr(x.p)}</span><span><strong style="color:${coul9(x.ton)}">${x.avis}</strong>${x.pourquoi.length ? ` · ${x.pourquoi.join(' · ')}` : ''}</span><span class="mt22">Peut lui montrer : ${x.lecons.map(k => attribut(p, k)).join(', ')}</span></button>`).join('')}</div>${l.length < 3 ? `<p class="mut">Peu de choix : il faut ${p.p === 'G' ? 'un gardien' : 'un vétéran'} de 29 ans et plus, libre, qui fait au moins une chose mieux que lui.</p>` : ''}<p class="mut">C’est l’impression de l’extérieur. La vraie entente se voit après quelques matchs.</p><div class="pied9"><button class="btn alt" data-a="mentorat">Choisir un autre jeune</button></div>`);
  }
  // Un ancien revient chez toi pour la première fois
  function accueil9() {
    const p = Relations.aSaluer(S); if (!p) return;
    const x = Relations.face(S).l.find(z => z.p === p), emu = E.elanRetour(p, false) < 1;
    fenetre(`Le retour ${/^[aeiouyhéèêàâîôûáíóúøå]/i.test(p.l) ? 'd’' : 'de '}${esc(p.l)}`, `<p class="portrait">${lk(p)} joue chez toi ce soir pour la première fois depuis son départ. ${esc(x.texte)}</p><div class="mots9 liste9"><button data-a="saluer:${p.i}:1"><b>Une vidéo d’accueil</b><span>Tes partisans vont aimer le geste${emu ? ', et l’émotion pourrait le sortir de son match' : ', et lui, il n’aura plus rien à prouver'}. Mais la foule sera moins hostile, et ton avantage de la glace baisse.</span></button><button data-a="saluer:${p.i}:0"><b>Rien de spécial</b><span>Un match comme un autre. Ton aréna garde toute son énergie${emu ? ', et lui, ses papillons' : ', et lui, ses raisons de se surpasser'}.</span></button></div>`);
  }
  function retrouvailles9() {
    const f = Relations.face(S); if (!f?.l.length) return '';
    return `<h2>Retrouvailles</h2><ul class="rx9 retro9">${f.l.map(x => `<li style="--k:${x.genre === 'rival' || x.genre === 'eux' ? '#e0606a' : x.genre === 'nous' ? '#5fb98a' : 'var(--or)'}"><div>${lk(x.p)}${x.q ? ` <span class="mut">contre</span> ${lk(x.q)}` : ''}</div><small>${esc(x.texte)}</small></li>`).join('')}</ul>`;
  }
  function vest() {
    const L = me().L, r = E.roster(S, S.me).sort((a, b) => Vestiaire.moral(a) - Vestiaire.moral(b));
    const moy = Math.round(r.reduce((t, p) => t + Vestiaire.moral(p), 0) / r.length), bas = r.filter(p => Vestiaire.moral(p) < 55 || p.demande), haut = r.filter(p => Vestiaire.moral(p) >= 70), cap = P(S.capitaine);
    const unite = (u, n, ou) => { const v = Vestiaire.chimie(S, u); return `<div class="unite" style="--h:${teinte(v)}"><small>${n}</small><p>${u.map(i => `<span>${lk(P(i))}</span>`).join('')}</p><button class="ouvre28" data-a="chimie:${ou}">${thermo(v, `Chimie ${Vestiaire.motChimie(v)} ›`)}</button></div>`; };
    const filtres = { tous: r, regler: bas, content: haut, attaque: r.filter(p => E.cat(p) === 'F'), defense: r.filter(p => E.cat(p) !== 'F') }, liste = filtres[vfiltre] || r;
    return `<section class="affiche climat" style="--a:${me().c1};--b:${me().c1}" data-b1="${esc(me().ab)}"><div><small>Climat du vestiaire</small><strong>${Vestiaire.humeur(moy)}</strong><span>${moy} % de moral en moyenne</span></div><div class="chiffres"><div><b>${haut.length}</b><small>Satisfaits</small></div><div><b>${bas.length}</b><small>À régler</small></div><div><b>${r.filter(p => p.demande).length}</b><small>Veulent partir</small></div></div></section>
    <div class="sub onglets9">${[['chambre', 'Chambre'], ['mentors', 'Mentors'], ['joueurs', `Joueurs${bas.length ? ` (${bas.length})` : ''}`]].map(([v, n]) => `<button data-a="vong:${v}" aria-pressed="${vong === v}">${n}</button>`).join('')}</div>
    <div class="vest9" data-v="${vong}"><section class="chambre">${porteChambre()}
    ${vie24()}
    <h2>Capitaine et assistants</h2><div class="offre capitaine">${[S.capitaine, ...(S.adjoints || [])].map((choisi, rang) => { const c = P(choisi); return `<label>${rang ? 'Assistant (A)' : 'Capitaine (C)'}<select data-cap="${rang}">${E.roster(S, S.me).sort((a, b) => Vestiaire.leadership(b) - Vestiaire.leadership(a)).map(p => `<option value="${p.i}" ${p.i === choisi ? 'selected' : ''}>${full(p)} · ${p.age} ans · ${Vestiaire.leadership(p)}</option>`).join('')}</select></label>${c ? `<p class="mut">${esc(Vestiaire.avisMeneur(Vestiaire.leadership(c)))}${Vestiaire.moral(c) < 55 ? ', mais malheureux' : ''}.</p>` : ''}`; }).join('')}<p class="mut">Le chiffre est le leadership. De bons meneurs soutiennent le moral après chaque match ; retirer une lettre blesse.</p></div>
    </section><section class="mentors">${mentors9()}</section><section class="chambre">
    <h2>Chimie des unités</h2><p class="mut">Le moral et la chimie changent le rendement sur la glace. La chimie monte quand deux joueurs restent sur la même unité.</p><div class="unites">${L.F.map((u, k) => unite(u, `${k + 1}${k ? 'e' : 'er'} trio`, `F:${k}`)).join('')}${L.D.map((u, k) => unite(u, `${k + 1}${k ? 'e' : 're'} paire`, `D:${k}`)).join('')}</div>
    </section><section class="joueurs"><h2>Les joueurs</h2><div class="puces filtres-v">${[['tous', 'Tous'], ['regler', `À régler (${bas.length})`], ['content', 'Satisfaits'], ['attaque', 'Attaquants'], ['defense', 'Défenseurs et gardiens']].map(([v, n]) => `<button data-a="vf:${v}" aria-pressed="${vfiltre === v}">${n}</button>`).join('')}</div>
    <div class="humeurs">${liste.map(carteHumeur).join('') || '<p class="mut">Personne dans cette catégorie.</p>'}</div></section></div>`;
  }
  // Fiche : moral et rencontre
  function blocMoral(p, m) {
    return `${barre(m)}<p>${Vestiaire.portrait(p)}</p>${suiviPromesse(p)}${(p.echos || []).filter(x => x.yr === S.yr).length ? `<h3>Vos conversations</h3><ul class="rx9">${p.echos.filter(x => x.yr === S.yr).map(x => `<li style="--k:${x.e > 0 ? '#5fb98a' : x.e < 0 ? '#e0606a' : 'var(--or)'}"><b>${day(x.d, { day: 'numeric', month: 'long' })} · ${esc(x.k)}</b><em>${x.e > 0 ? '+' : x.e < 0 ? '−' : ''}${Math.abs(x.e)}</em><small>${esc(x.s)}</small></li>`).join('')}</ul>` : ''}${(n => `${n ? `<p class="mut">Vous vous êtes parlé récemment. Prochaine conversation dans ${n} jour${n > 1 ? 's' : ''}.</p>` : ''}`)(Vestiaire.attenteDG(S, p))}`;
  }

  // Le dossier que l'agent met sur la table, pour que le prix ne tombe jamais du ciel
  function argumentsAgent(p) {
    const a = Negociation.evaluation(S, p).args.slice(0, 4);
    if (Negociation.pari(S, p)) return `<p class="neg">${esc(Negociation.PARI)}</p>`;
    return a.length ? `<details class="args9"><summary>Ses arguments et les tiens (${a.length})</summary><ul>${a.map(x => `<li class="${x.pour ? 'pour' : 'contre'}"><b>${x.pour ? 'Pour lui' : 'Pour toi'}</b> ${esc(x.texte)}</li>`).join('')}</ul></details>` : '';
  }
  /* ---------- Travail individuel des jeunes ---------- */
  function labo9() {
    const l = Travail.encours(S), j = Travail.ouvert(S) ? Travail.jeunes(S).map(p => [p, Travail.conseil(S, p)]).filter(x => x[1]) : [], plein = l.length >= Travail.MAX, pc = x => `${Math.round(x * 20) * 5} %`;
    return `<p class="mut">Ton entraîneur suit ${Travail.MAX} jeunes à la fois, pendant ${Travail.DUREE} jours. Le pourcentage est la chance d’un net progrès. Le joueur récupère un peu moins bien entre les matchs.</p>
      ${l.length ? `<h2>En cours <span class="mut">${l.length}/${Travail.MAX}</span></h2><div class="trv9">${l.map(x => { const p = P(x.i), n = Math.min(Travail.DUREE, S.d - x.d); return `<div><b>${lk(p)}</b><p>${Travail.NOMS(p)[x.k]} · encore ${Travail.DUREE - n} jour${Travail.DUREE - n > 1 ? 's' : ''}</p><i><em style="width:${n / Travail.DUREE * 100}%"></em></i></div>`; }).join('')}</div>` : ''}
      ${plein ? '' : `<h2>Recommandations de l’entraîneur</h2>${j.length ? `<div class="trv9">${j.map(([p, c]) => `<div><b>${lk(p)}</b> <small>${p.p} · ${p.age} ans · cote ${E.ovr(p)}${p.t === S.me ? '' : ' · club-école'}</small><p>${esc(c.texte)}</p><div class="deux9"><button class="btn" data-a="laboc:${p.i}:${c.faible}">${Travail.NOMS(p)[c.faible]}<small>Son conseil · ${pc(Travail.chance(S, p, true))}</small></button><button class="btn alt" data-a="laboc:${p.i}:${c.fort}">${Travail.NOMS(p)[c.fort]}<small>Sa force · ${pc(Travail.chance(S, p, false))}</small></button></div></div>`).join('')}</div>` : `<p class="mut">${Travail.ouvert(S) ? 'Aucun jeune à développer en ce moment.' : 'Le travail individuel se fait en saison, du 8e match jusqu’à 15 matchs de la fin.'}</p>`}`}`;
  }
  /* ---------- Club-école ---------- */
  function jeunesEcole(r) {
    const jeunes = r.filter(p => p.age <= 23), roles = Ferme.roles(S, S.me);
    if (!jeunes.length) return '';
    const l = jeunes.sort((a, b) => Repechage.plafondJoueur(b) - Repechage.plafondJoueur(a)).slice(0, 12).sort((a, b) => E.ovr(b) - E.ovr(a));
    return `<h2>Développement <span class="mut">${jeunes.filter(p => p.prio).length}/${Ferme.MAX_PRIO} priorités</span></h2><p class="mut">Plus son rôle est grand, plus un jeune progresse.</p><div class="row"><button class="btn alt" data-a="labo">Travail individuel ${Travail.encours(S).length}/${Travail.MAX}</button></div>${POSITIONS9.map(([c, n]) => [n, l.filter(p => E.cat(p) === c)]).filter(x => x[1].length).map(([n, g]) => `<h3 class="grp9"><span>${n}</span><span>${g.length}</span></h3><ul class="mv9 jeunes9">${g.map(p => `<li><b class="cote9">${E.ovr(p)}${fleche(p)}</b><button class="corps" data-a="player:${p.i}"><span>${full(p)}</span><small>${poste52(p)} · ${p.age} ans · pot. ${pot9(p)} · ${Ferme.ROLES[roles.get(p.i)]}</small></button><button class="btn ${p.prio ? '' : 'alt'}" data-a="prio:${p.i}" aria-pressed="${!!p.prio}">Priorité</button></li>`).join('')}</ul>`).join('')}`;
  }
  function ferme() {
    const r = Ferme.liste(S, S.me).sort((a, b) => E.ovr(b) - E.ovr(a)), sk = [...r.filter(p => E.cat(p) === 'F'), ...r.filter(p => E.cat(p) === 'D')], g = r.filter(p => p.p === 'G'), l = S.lah;
    const debut = p => `<td>${lk(p)}${p.k.type === 'AHL' ? ` <small class="mut">${p.ato ? 'Essai' : 'Club-école'}</small>` : ''}</td><td>${p.p}</td><td><b>${E.ovr(p)}</b></td><td>${pot9(p)}</td><td>${p.age}</td>`, s = p => p.lah || [0, 0, 0, 0];
    const nomT = p => `<td>${lk(p)}<small>${p.p} · ${p.age} ans · cote ${E.ovr(p)}${p.k.type === 'AHL' ? p.ato ? ' · à l’essai' : ' · contrat de club-école' : ''}</small></td>`;
    if (!large.matches) return `${jeunesEcole(r)}<h2>${esc(Ferme.nomClub(S, S.me))} <span class="mut">${l.v}-${l.d}-${l.dp}</span></h2>
    <table class="meneurs club9"><tr><th>Patineur</th><th>PJ</th><th>B</th><th>A</th><th>PTS</th></tr>${sk.sort((a, b) => s(b)[1] + s(b)[2] - s(a)[1] - s(a)[2]).map(p => `<tr>${nomT(p)}<td>${s(p)[0]}</td><td>${s(p)[1]}</td><td>${s(p)[2]}</td><td><b>${s(p)[1] + s(p)[2]}</b></td></tr>`).join('')}</table>
    <h2>Gardiens</h2><table class="meneurs club9"><tr><th>Gardien</th><th>PJ</th><th>V</th><th>% ARR</th></tr>${g.map(p => `<tr>${nomT(p)}<td>${s(p)[0]}</td><td>${s(p)[1]}</td><td><b>${s(p)[2] ? pct(1 - s(p)[3] / s(p)[2]) : '-'}</b></td></tr>`).join('')}</table>`;
    return `${jeunesEcole(r)}<h2>Statistiques des patineurs <span class="mut">${esc(Ferme.nomClub(S, S.me))}, ${l.v}-${l.d}-${l.dp}</span></h2>
    <div class="scroll stats"><table><tr><th>Patineur</th><th>Pos</th><th>Cote</th><th>Pot.</th><th>Âge</th><th>PJ</th><th>B</th><th>A</th><th>PTS</th></tr>${sk.map(p => `<tr>${debut(p)}<td>${s(p)[0]}</td><td>${s(p)[1]}</td><td>${s(p)[2]}</td><td><b>${s(p)[1] + s(p)[2]}</b></td></tr>`).join('')}</table></div>
    <h2>Gardiens</h2><div class="scroll stats"><table><tr><th>Gardien</th><th>Pos</th><th>Cote</th><th>Pot.</th><th>Âge</th><th>PJ</th><th>V</th><th>% ARR</th></tr>${g.map(p => `<tr>${debut(p)}<td>${s(p)[0]}</td><td>${s(p)[1]}</td><td>${s(p)[2] ? pct(1 - s(p)[3] / s(p)[2]) : '-'}</td></tr>`).join('')}</table></div>`;
  }
  // Boutons de mouvement sur la fiche d'un de mes joueurs
  function blocFerme(p) {
    if (p.t === -4) return p.ferme === S.me ? `<h2>Club-école</h2>${p.papier ? '<p class="mut">Il doit jouer un match au club-école avant de remonter, sauf urgence.</p>' : ''}${p.ato ? '<p class="mut">Essai amateur : il joue ici jusqu’à l’été, mais ne peut pas monter avec toi.</p>' : `<button class="btn" data-a="rappeler:${p.i}">Rappeler</button>`}` : '';
    if (p.t !== S.me || p.k.an === 0 || !['season', 'playoffs', 'intersaison'].includes(S.ph)) return '';
    const non = Ferme.empeche(S, p.i);
    const jr = Ferme.junior(S, p) && !Parcours.juniorFini(S, p), titre = jr ? 'Retour au junior' : 'Club-école', va = Ferme.libre(p);
    if (non) return `<h2>${titre}</h2><p class="neg" role="note"><b>Renvoi impossible.</b> ${esc(non)}</p>`;
    if (jr) return `<h2>${titre}</h2><p class="mut">${Ferme.premier19(S, p) ? 'Choix de 1re ronde de 19 ans : il a aussi le droit d’aller au club-école.' : p.age >= 19 ? 'À 19 ans, seul un choix de 1re ronde peut aller au club-école.' : `À ${p.age} ans, il ne peut pas aller au club-école.`} S’il retourne au junior, il y reste jusqu’à la fin de sa saison, sauf urgence. ${p.k.type === 'ELC' ? p.s[0] + p.q[0] < 10 ? `Sous 10 matchs avec toi, séries comprises, son contrat ne perd pas d’année : il en a joué ${p.s[0] + p.q[0]}.` : `Avec ${p.s[0] + p.q[0]} matchs joués, son année de contrat est déjà utilisée.` : ''}</p><button class="btn alt" data-a="renvoyer:${p.i}">Retourner au junior</button>${Ferme.premier19(S, p) ? `<button class="btn alt" data-a="renvoyer19:${p.i}">Envoyer au club-école</button>` : ''}`;
    return `<h2>Club-école</h2><p class="mut">${Ferme.ballottage(p) ? 'Il doit passer au ballottage : une autre équipe peut le réclamer.' : va ? `Il a passé le ballottage : il monte et descend librement pour encore ${va.matchs} match${va.matchs > 1 ? 's' : ''} ou ${va.jours} jour${va.jours > 1 ? 's' : ''} avec toi.` : 'Exempté du ballottage.'}${S.ph === 'season' && S.r > 0 ? ' Il devra jouer un match là-bas avant de remonter.' : ''}${Contrats.enfoui(S, p) ? ` Il compterait encore ${M$(Contrats.enfoui(S, p))} au plafond${Contrats.sansRepit(p.k) ? ' : son contrat de 35 ans et plus ne donne aucun allègement' : ''}.` : ''}</p><button class="btn alt" data-a="renvoyer:${p.i}">Renvoyer au club-école</button>`;
  }
  /* Les mouvements automatiques : sans risque, ils se font tout de suite ; sinon une fenêtre dit pourquoi et demande */
  let planMvt = null;
  const nomMvt = i => `${full(P(i))} <small>${P(i).p} · ${E.ovr(P(i))}</small>`;
  const carteMvt = m => `<li class="${m.risques.length ? 'risque9' : ''}">${m.haut !== null ? `<p class="monte9"><i>▲</i><span>${nomMvt(m.haut)}</span><b>monte</b></p>` : ''}${m.bas !== null ? `<p class="descend9"><i>▼</i><span>${nomMvt(m.bas)}</span><b>descend</b></p>` : ''}<p class="mut">${esc(m.pourquoi)}</p>${m.risques.map(x => `<p class="attention9">${esc(x.texte)}</p>`).join('')}</li>`;
  const texteBloque = x => x.quoi === 'plafond' ? `${full(P(x.i))} aiderait, mais il ferait dépasser le plafond de ${M$(x.manque)}.` : `${full(P(x.i))} ne peut pas monter : ${x.raison}`;
  const blocBloques = l => l.length ? `<h4 class="titre9">Impossible pour l’instant</h4><ul class="bloques9">${l.map(x => `<li>${esc(texteBloque(x))}</li>`).join('')}</ul>` : '';
  function mouvementsAuto() {
    const x = Ferme.planifier(S); if (x.raison) return toast(x.raison);
    if (!x.plan.length) return x.bloques.length ? fenetre('Mouvements', `<p>Aucun mouvement possible pour améliorer ton effectif.</p>${blocBloques(x.bloques)}`) : toast('Ton effectif est déjà à son meilleur.');
    planMvt = x; const surs = x.plan.filter(m => !m.risques.length), n = x.plan.length - surs.length;
    if (!n) return faireMouvements(x.plan);
    fenetre('Mouvements', `<p><b>${n === 1 ? 'Un mouvement demande' : `${n} mouvements demandent`} ton accord.</b> Rien n’est encore fait.</p><ul class="mvts9">${[...x.plan].sort((a, b) => b.risques.length - a.risques.length).map(carteMvt).join('')}</ul>${blocBloques(x.bloques)}<div class="choixmvt9 fixe9"><button class="btn" data-a="mouvfaire:tout">${x.plan.length === 1 ? 'Accepter le mouvement' : `Accepter les ${x.plan.length} mouvements`}</button><div>${surs.length ? '<button class="btn alt" data-a="mouvfaire:surs">Sans risque seulement</button>' : ''}<button class="btn alt" data-a="close">Annuler</button></div></div>`);
  }
  function faireMouvements(plan) {
    const faits = Ferme.appliquer(S, plan), bloques = planMvt?.bloques || []; planMvt = null;
    for (const f of faits) {
      if (f.bas != null) {
        const p = P(f.bas); if (f.reclame === undefined) p.moral = Math.max(0, Vestiaire.moral(p) - 15);
        News.note(S, f.reclame !== undefined ? `${full(p)} réclamé au ballottage par ${T(f.reclame).city}.` : `${full(p)} ${f.junior ? 'retourne au junior' : 'renvoyé au club-école'}.`);
      }
      if (f.haut != null) News.note(S, `${full(P(f.haut))} rappelé du club-école.`);
    }
    undo = []; armeMvt = null; save(); draw();
    fenetre('Mouvements faits', `<ul class="mvts9">${faits.map(f => f.refus ? `<li><p class="attention9">${full(P(f.i))} : ${esc(f.refus)}</p></li>` : `<li>${f.haut !== null ? `<p class="monte9"><i>▲</i><span>${nomMvt(f.haut)}</span><b>monte</b></p>` : ''}${f.bas !== null ? `<p class="descend9"><i>▼</i><span>${nomMvt(f.bas)}</span><b>${f.reclame !== undefined ? 'réclamé' : 'descend'}</b></p>` : ''}${f.reclame !== undefined ? `<p class="attention9">${T(f.reclame).city} le réclame au ballottage.</p>` : ''}</li>`).join('')}</ul>${blocBloques(bloques)}<div class="choixmvt9"><button class="btn" data-a="close">Fermer</button></div>`);
  }
  function renvoyer(i, a19 = false) {
    const r = Ferme.renvoyer(S, i, S.me, false, a19); if (!r.ok) return toast(r.raison);
    if (r.reclame === undefined) P(i).moral = Math.max(0, Vestiaire.moral(P(i)) - 15);
    News.note(S, r.reclame !== undefined ? `${full(P(i))} réclamé au ballottage par ${T(r.reclame).city}.` : `${full(P(i))} ${r.junior ? 'retourne au junior' : 'renvoyé au club-école'}.`);
    undo = []; dlg.close(); save(); draw(); toast(r.reclame !== undefined ? `${T(r.reclame).city} le réclame au ballottage.` : `${P(i).f} ${P(i).l} ${r.junior ? 'retourne dans son équipe junior' : 'rejoint le club-école'}.`);
  }

  /* ---------- Repêchage et espoirs ---------- */
  const ligneEspoir = (p, bouton, rang) => { const r = Repechage.rapport(S, p); return `<li><span class="g">${lk(p)} <span class="mut">${p.p} · ${p.age} ans · ${r.potentiel} · ${r.niveau}${rang ? ` · centrale ${rang === 1 ? '1er' : rang + 'e'}` : ''}${p.droits === S.me && S.ph !== 'repechage' ? `<br>${p.k?.an > 0 || p.age < 22 ? droits9(p) : `<b class="alerte9">${droits9(p)}</b>`}` : ''}${p.lah && p.droits === S.me ? `<br>Junior : ${p.p === 'G' ? `${p.lah[0]} PJ, ${p.lah[1]} V, ${pct(1 - p.lah[3] / p.lah[2])} d’efficacité` : `${p.lah[0]} PJ, ${p.lah[1]} B, ${p.lah[2]} A`}` : ''}</span></span>${bouton}</li>`; };
  const RECRU = { region: -1, pos: '', tri: 'eux', n: 12 };
  const ZONES = [['QC', '#1f4f9c', 'Québec'], ['O-C', '#8a2d2d', 'Ontario et Ouest'], ['É-U', '#2c3e66', 'États-Unis'], ['EUR', '#1f5c46', 'Europe']];
  const POSTES = [['', 'Tous'], ['C', 'Centres'], ['A', 'Ailiers'], ['D', 'Défenseurs'], ['G', 'Gardiens']];
  const taille = p => { const [pi, po] = Salle.profil(p).taille.split('-'); return `${pi} pi ${po} po`; };
  const jauge = k => `<div class="connu"><span>Connu à ${Math.round(k * 100)} %</span><i><b style="width:${Math.round(k * 100)}%"></b></i></div>`;
  const etoile = p => `<button class="suivre" aria-pressed="${S.suivis.includes(p.i)}" data-a="suivre:${p.i}">${S.suivis.includes(p.i) ? '★ Suivi' : '☆ Suivre'}</button>`;
  // Une carte par espoir suivi : mêmes informations, mêmes endroits, donc faciles à comparer
  function comparatif(l, rangs) {
    const maj = x => x[0].toUpperCase() + x.slice(1), rg = n => n === 1 ? '1er' : `${n}e`;
    return `<div class="suivis9">${l.map(p => {
      const r = Repechage.rapport(S, p), x = Parcours.saisons(S, p)[0], g = p.p === 'G';
      return `<article><header><button data-a="player:${p.i}"><b>${full(p)}</b><small>${p.p} · ${p.age} ans · ${taille(p)} · ${Salle.profil(p).poids} lb</small></button><button class="etoile" data-a="suivre:${p.i}" aria-pressed="true" aria-label="Ne plus suivre ${full(p)}">★</button></header>
      <dl class="trois17"><div><dt>Centrale</dt><dd>${rg(rangs.get(p.i))}</dd></div><div><dt>Projection</dt><dd>${maj(r.potentiel)}</dd></div><div><dt>Échéance</dt><dd>${maj(r.niveau)}</dd></div></dl>
      ${x ? `<p class="sais9"><span>${esc(x.ville)} <small>${x.li}</small></span><b>${g ? `${x.s[0]} PJ · ${x.s[1]} V · ${pct(Parcours.arret(x))}` : `${x.s[0]} PJ · ${x.s[1]} B · ${x.s[2]} A · ${x.s[1] + x.s[2]} PTS`}</b></p>` : ''}
      <div class="fam9">${Salle.fourchettes(S, p).map(f => etendue(f.famille, 0, f.bas, f.haut)).join('')}</div>
      ${r.forces.length ? `<p class="fort9"><small>Points forts</small>${maj(r.forces.join(', ').toLowerCase())}</p>` : ''}${jauge(r.connu)}</article>`;
    }).join('')}</div>`;
  }
  // Le dépistage en trois volets : la cuvée, mes suivis, les dépisteurs
  let refusDep = new Set();
  const cuvee = () => S.classe.map(P).filter(p => p.droits === undefined);
  function ligneCuvee(p, rang) {
    const r = Repechage.rapport(S, p), pct = Math.round(r.connu * 100), suivi = S.suivis.includes(p.i);
    return `<li><button class="corps" data-a="player:${p.i}"><b>${full(p)} <em>${p.p}</em></b><small>${r.potentiel}</small><i><u style="width:${pct}%"></u></i><small>Connu ${pct} % · ${rang === 1 ? '1er' : rang + 'e'} à la centrale</small></button><button class="etoile" data-a="suivre:${p.i}" aria-pressed="${suivi}" aria-label="${suivi ? 'Ne plus suivre' : 'Suivre'}">${suivi ? '★' : '☆'}</button></li>`;
  }
  function propositions() {
    const rangs = Repechage.rangs(S);
    return Depistage.proposer(S, p => 1 / (1 + rangs.get(p.i) / 20), p => Repechage.connu(S, p), refusDep);
  }
  function dep() {
    if (!S.classe) return '<p>La prochaine cuvée sera connue au début de la saison.</p>';
    const Dp = Depistage, L = Dp.LIEUX, rangs = Repechage.rangs(S), dispo = cuvee(), suivis = S.suivis.map(P), ici = sub.dep || 'cuv';
    const onglets = `<div class="sub trois">${[['cuv', 'Cuvée'], ['suivis', `Mes suivis (${suivis.length})`], ['dep', S.pers ? 'Voyages' : 'Dépisteurs']].map(([k, n]) => `<button data-a="sub:dep:${k}" aria-pressed="${ici === k}">${n}</button>`).join('')}</div>`;
    if (ici === 'suivis') return onglets + (suivis.length ? comparatif(suivis, rangs) : '<p class="mut">Touche ☆ à côté d’un espoir : il est évalué plus vite et apparaît ici, côte à côte avec les autres.</p>') + listes();
    if (ici === 'dep') {
      const rangee = s => {
        const l = s.ville === null ? null : L[s.ville], la = Dp.present(S, s), siens = l ? dispo.filter(p => p.lieu === s.ville) : [];
        const vu = siens.length ? Math.round(siens.reduce((t, p) => t + Repechage.connu(S, p), 0) / siens.length * 100) : 0;
        return `<li><div class="corps"><b>${esc(s.nom)} <em>œil ${Math.round(s.oeil * 75)}</em></b><small>${!l ? 'Au bureau' : la ? `${l.ville}, ${l.pays}${s.tour ? ' · en tournée' : ''}` : `En route vers ${l.ville}`}</small><small>${l ? `${siens.length} espoirs, connus à ${vu} %` : `Connaît surtout : ${s.fort}`}</small></div><button class="btn alt" data-a="scout:${s.id}">${l ? 'Déplacer' : 'Envoyer'}</button></li>`;
      };
      if (S.pers) return onglets + depP25(propositions());
      const prop = propositions(), embauche = S.scouts.length < Dp.MAX ? `<details class="autres-scores"><summary>Embaucher un dépisteur (${S.scouts.length} sur ${Dp.MAX})</summary><ul class="ls">${[...S.libresDep].sort((a, b) => b.oeil - a.oeil).map(s => `<li><span class="g">${esc(s.nom)}<br><span class="mut">Œil ${Math.round(s.oeil * 75)}/100 · connaît ${s.fort} · ${s.salaire} k$ par saison</span></span><button class="btn alt" data-a="embdep:${s.id}">Embaucher</button></li>`).join('')}</ul></details>` : '';
      return `${onglets}<p>Budget : <b>${Dp.reste(S)} k$</b> restants sur ${Dp.BUDGET}</p><button class="btn large-plein ${S.dep.auto ? 'alt' : ''}" data-a="autodep">${S.dep.auto ? 'Reprendre le contrôle du dépistage' : 'Confier le dépistage à mon adjoint'}</button><p class="mut">${S.dep.auto ? 'Ton adjoint déplace lui-même les dépisteurs, aux dix jours, en étalant le budget sur la saison.' : 'Ou demande-lui seulement ses idées, à accepter une par une.'}</p>${S.dep.auto ? '' : '<div class="row" style="margin-bottom:8px"><button class="btn alt" data-a="adjdep">Voir les trajets proposés</button></div>'}<ul class="liste-dep">${S.scouts.map(rangee).join('') || '<li><span class="mut">Aucun dépisteur.</span></li>'}</ul>${refusDep.montre ? trajets(prop) : ''}${embauche}`;
    }
    const liste = dispo.filter(p => (RECRU.region < 0 || p.region === RECRU.region) && (!RECRU.pos || (RECRU.pos === 'A' ? p.p === 'AG' || p.p === 'AD' : p.p === RECRU.pos)));
    const est = new Map(liste.map(p => [p.i, Repechage.rapport(S, p).estime]));
    liste.sort({ eux: (a, b) => est.get(b.i) - est.get(a.i), centrale: (a, b) => rangs.get(a.i) - rangs.get(b.i), connus: (a, b) => (b.vu || 0) - (a.vu || 0) }[RECRU.tri]);
    const menu = (cle, nom, choix, v) => `<select data-rec="${cle}" aria-label="${nom}">${choix.map(([x, t]) => `<option value="${x}" ${String(x) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
    return `${onglets}<div class="menus-dep">${menu('pos', 'Position', POSTES.map(([v, n]) => [v, v ? n : 'Toutes positions']), RECRU.pos)}${menu('region', 'Région', [[-1, 'Toutes régions'], ...ZONES.map((z, i) => [i, z[2]])], RECRU.region)}${menu('tri', 'Classement', [['eux', 'Tes dépisteurs'], ['centrale', 'La centrale'], ['connus', 'Les mieux connus']], RECRU.tri)}</div>
    <ul class="liste-dep">${liste.slice(0, RECRU.n).map(p => ligneCuvee(p, rangs.get(p.i))).join('') || '<li><span class="mut">Aucun espoir avec ces filtres.</span></li>'}</ul>
    ${liste.length > RECRU.n ? `<div class="row"><button class="btn alt" data-a="rec:n:${RECRU.n + 12}">Voir 12 de plus</button></div>` : ''}`;
  }
  // Les voyages des dépisteurs. Leurs contrats et leurs agents libres sont dans Personnel.
  const barresD = s => { const a = Pe.depisteur(S, s).a; return barre25('Œil', a[0]) + barre25('Carnet d’adresses', a[1]); };
  function depP25(prop) {
    const Dp = Depistage, L = Dp.LIEUX, dispo = cuvee(), dehors = S.scouts.filter(s => s.ville !== null).length;
    const tete = budget25(Dp.reste(S), S.dep.depense, S.dep.budget, `${dehors} parti${dehors > 1 ? 's' : ''} sur ${S.scouts.length}`);
    const rang = s => { const l = s.ville === null ? null : L[s.ville], la = Dp.present(S, s), siens = l ? dispo.filter(p => p.lieu === s.ville) : [], vu = siens.length ? Math.round(siens.reduce((t, p) => t + Repechage.connu(S, p), 0) / siens.length * 100) : 0;
      return `<li><button data-a="scout:${s.id}"><div class="t25">${cote25(Pe.cote(Pe.depisteur(S, s)))}<div><small>${!l ? 'Au bureau' : la ? `${l.ville}, ${l.pays}${s.tour ? ' · en tournée' : ''}` : `En route vers ${l.ville}`}</small><strong>${esc(s.nom)}</strong></div>${l ? `<em>${vu}\u00a0%<small>connus</small></em>` : ''}</div><p>${l ? `${siens.length} espoir${siens.length > 1 ? 's' : ''} ici. ` : ''}Connaît surtout : ${pays39(s)}.</p></button></li>`; };
    return `${tete}<button style="margin-top:14px" class="btn large-plein ${S.dep.auto ? 'alt' : ''}" data-a="autodep">${S.dep.auto ? 'Reprendre le contrôle du dépistage' : 'Confier le dépistage à mon adjoint'}</button><p class="mut">${S.dep.auto ? 'Ton adjoint déplace lui-même les dépisteurs, étale le budget et renouvelle leurs contrats.' : 'Ou demande-lui seulement ses idées, à accepter une par une.'}</p>${S.dep.auto ? '' : '<div class="row" style="margin-bottom:8px"><button class="btn alt" data-a="adjdep">Voir les trajets proposés</button></div>'}${refusDep.montre ? trajets(prop) : ''}<ul class="p25">${S.scouts.map(rang).join('') || '<li><p>Aucun dépisteur.</p></li>'}</ul><div class="row"><button class="btn alt large-plein" data-a="depvue:eq">Contrats et agents libres</button></div>`;
  }
  // Les trajets de l'adjoint : chacun s'accepte ou se refuse, rien ne part avant « Envoyer »
  function trajets(prop) {
    if (!prop.length && !refusDep.size) return '<p class="mut">Ton adjoint ne voit pas de meilleur trajet pour le moment (ou le budget est épuisé).</p>';
    const carte = x => `<li><div><b>${esc(x.nom.split(' ').pop())} → ${Depistage.LIEUX[x.ville].ville}</b><span>${x.jours} jour${x.jours > 1 ? 's' : ''} · ${x.cout} k$ · ${x.espoirs.length} espoirs${x.espoirs[0] ? `, dont ${esc(x.espoirs[0].l)}` : ''}</span></div><button class="oui" data-a="trajet:1:${x.id}" aria-pressed="true" aria-label="Accepter">✓</button><button class="non" data-a="trajet:0:${x.id}" aria-label="Refuser">✗</button></li>`;
    return `<h2>Trajets proposés</h2><ul class="releve">${prop.map(carte).join('')}</ul><div class="row" style="margin-top:8px"><button class="btn" data-a="partir" ${prop.length ? '' : 'disabled'}>Envoyer (${prop.length})</button><button class="btn alt" data-a="adjnon">Annuler</button></div>`;
  }
  // Un dépisteur : où l'envoyer, la tournée, le congédier
  function fenetreScout(id) {
    const s = S.scouts.find(x => x.id === id) || (S.pers && S.libresDep.find(x => x.id === id)); if (!s) return;
    const Dp = Depistage, L = Dp.LIEUX, dispo = cuvee(), combien = i => dispo.filter(p => p.lieu === i).length;
    if (S.pers) {
      const d = Pe.depisteur(S, s), moi = S.scouts.includes(s), l = s.ville === null || s.ville === undefined ? null : L[s.ville], reste = Dp.reste(S) - s.salaire, v = Dp.veut(s);
      const pc = x => `${x < 0 ? '−' : '+'}${Math.abs(x)} %`, oeil = Math.round((s.oeil - 1) * 100), cout = (12 - d.a[1]) * 3, palm = Dp.palmares(s), connus = Object.keys(s.c || {}).filter(k => s.c[k] >= .1).sort((a, b) => s.c[b] - s.c[a]).slice(0, 4);
      const tete = `${bande34(s.nom, `${d.age} ans${l ? ` · en mission à ${esc(l.ville)}` : ''}`, moi ? S.me : null)}${chiffres34([['Cote', Pe.cote(d)], ['Salaire', k$(s.salaire)], ['Contrat', ans(Math.max(1, d.an)), moi && d.an === 1 ? 'neg' : '']])}${barresD(s)}<div class="et34">${rangee34(K34(oeil >= 0 ? 1 : oeil < -10 ? -1 : 0), 'Effet', `Évaluation ${pc(oeil)}`, `Coût des voyages ${pc(cout)}`, `<ul class="rx9">${li25(oeil >= 0 ? 1 : oeil < -10 ? -1 : 0, 'Évaluation', 'Plus son œil est bon, plus vite un espoir est évalué.', pc(oeil))}${li25(-cout, 'Coût de ses voyages', 'Des contacts partout, des billets moins chers.', pc(cout))}</ul>`)}${rangee34(K34(palm[0] / palm[1] >= .55 ? 1 : palm[0] / palm[1] < .4 ? -1 : 0), 'Palmarès', Dp.palDit(s), 'Un choix est bon s’il devient meilleur que ceux repêchés autour de lui', '')}${rangee34('var(--ok)', 'Connaît', pays39(s), 'Il apprend un pays en y travaillant, et l’oublie sinon', connus.length ? `<ul class="rx9">${connus.map(k => li25(s.c[k] >= .5 ? 1 : 0, k, s.c[k] >= .8 ? 'Il connaît tout le monde là-bas.' : s.c[k] >= .5 ? 'Il y est comme chez lui.' : 'Il commence à s’y retrouver.', `${Math.round(s.c[k] * 100)} %`)).join('')}</ul>` : '')}${rangee34('var(--ok)', 'Spécialité', Dp.SPES[Dp.specialite(s)], 'Il se trompe moins sur eux', '')}${moi && d.an <= 2 ? rangee34('var(--or)', 'Demande', `${k$(v)} par saison`, S.dep.auto ? 'Ton adjoint s’en occupe à la fin' : 'Pour 2 ans de plus', '') : ''}</div>${etudes34(d)}`;
      if (!moi) return fenetre('Dépisteur', `<div class="ch9">${tete}<div style="margin-top:12px">${reste25(reste)}</div><div class="pied9"><button class="btn" data-a="embdep:${s.id}" ${reste < 0 || S.scouts.length >= Dp.MAX ? 'disabled' : ''}>${S.scouts.length >= Dp.MAX ? `Maximum de ${Dp.MAX} dépisteurs` : reste < 0 ? 'Budget dépassé' : 'Embaucher'}</button></div></div>`);
      fenetre('Dépisteur', `<div class="ch9">${tete}<h2>Le déplacer</h2><label class="envoi">Envoyer à<select data-dep="${s.id}"><option value="">Choisir une ville…</option>${[...new Set(L.map(l => l.continent))].map(c => `<optgroup label="${c}">${L.map((l, i) => l.continent !== c || i === s.ville ? '' : `<option value="${i}">${l.pays} · ${l.ville} (${combien(i)}) · ${Dp.trajet(S, s, i).cout} k$</option>`).join('')}</optgroup>`).join('')}</select></label><p class="mut">Entre parenthèses : le nombre d’espoirs dans la ville.</p>${l ? `<div class="deux25"><button class="btn alt" data-a="tournee:${s.id}" aria-pressed="${s.tour}">${s.tour ? 'Arrêter la tournée' : 'Tournée du pays'}</button></div>` : ''}${armeP === `v${s.id}` ? `<p class="mut">${d.an > 1 ? `Tu le paies encore ${ans(d.an)}, ${k$(s.salaire)} par saison, sauf s’il est engagé ailleurs.` : 'Son salaire de cette saison reste payé.'}</p>` : ''}</div>`);
      dlg.classList.add('pers34');
      return barre34(armeP === `d${s.id}` ? [[`depprol:${s.id}`, `Confirmer à ${k$(v)}`], [`scout:${s.id}`, 'Annuler']] : armeP === `v${s.id}` ? [[`virer:${s.id}`, 'Confirmer'], [`scout:${s.id}`, 'Annuler']] : [[`depprol:${s.id}`, 'Prolonger', d.an > 2], ['depvue:lib', 'Remplacer'], [`virer:${s.id}`, 'Congédier']]);
    }
    fenetre(esc(s.nom), `<p class="mut">Œil ${Math.round(s.oeil * 75)}/100 · connaît surtout : ${s.fort} · ${s.salaire} k$ par saison. Entre parenthèses : le nombre d’espoirs dans la ville.</p><label class="envoi">Envoyer à<select data-dep="${s.id}"><option value="">Choisir une ville…</option>${[...new Set(L.map(l => l.continent))].map(c => `<optgroup label="${c}">${L.map((l, i) => l.continent !== c || i === s.ville ? '' : `<option value="${i}">${l.pays} · ${l.ville} (${combien(i)}) · ${Dp.trajet(S, s, i).cout} k$</option>`).join('')}</optgroup>`).join('')}</select></label><div class="row" style="margin-top:12px">${s.ville !== null ? `<button class="btn alt" data-a="tournee:${s.id}" aria-pressed="${s.tour}">${s.tour ? 'Arrêter la tournée' : 'Tournée du pays'}</button>` : ''}<button class="btn alt" data-a="virer:${s.id}">Congédier</button></div>`);
  }
  function listeCarte(titre, joueurs, action, note) {
    return `<section class="carte liste"><button class="titre" data-a="${action}"><span>${titre}</span><b aria-hidden="true">›</b></button><p><b>${joueurs.length}</b> joueur${joueurs.length > 1 ? 's' : ''} <span class="mut">${note}</span></p><ul>${joueurs.slice(0, 3).map(p => `<li>${p.t >= 0 || p.droits !== undefined ? crest(T(p.droits ?? p.t), 18) : '<span class="puce"></span>'}<span class="g">${lk(p, `${esc(p.l)}, ${esc(p.f)}`)}</span><span class="mut">${p.p}</span></li>`).join('') || '<li class="mut">Personne pour le moment.</li>'}</ul></section>`;
  }
  function listes() {
    const libres = S.P.filter(p => p.t === -1).sort((a, b) => E.ovr(b) - E.ovr(a));
    return `<h2>Aussi à surveiller</h2><div class="cartes">${listeCarte('Repêchés en développement', Repechage.espoirs(S, S.me), 'voir:esp', 'tes espoirs')}${listeCarte('Agents libres prioritaires', libres, 'voir:lib', 'sans contrat')}</div>`;
  }
  /* ---------- Habiletés détaillées : un volet par famille, la moyenne sur le volet ---------- */
  const etendue = (nom, v, bas = v, haut = v) => `<div class="fourchette"><span>${nom}</span><div><i style="left:${(bas - 25) / 75 * 100}%;width:${Math.max(2, (haut - bas) / 75 * 100 || 2)}%"></i></div><b>${bas === haut ? bas : `${bas}–${haut}`}</b></div>`;
  const familles = p => E.HAB[p.p === 'G' ? 'gardien' : 'patineur'];
  const moyenne = (p, l) => Math.round(l.reduce((t, [k]) => t + E.hab(p, k), 0) / l.length);
  const volets9 = l => `<div class="habiletes">${l.map(([nom, val, corps], n) => `<details${n ? '' : ' open'}><summary><span>${nom}</span><b>${val}</b></summary>${corps}</details>`).join('')}</div>`;
  // Pour un joueur connu : la barre part de 25, chaque habileté a sa cote
  const habiletes = p => volets9(familles(p).map(([nom, l]) => [nom, moyenne(p, l), l.map(([k, n]) => `<div class="fourchette plein"><span>${n}</span><div><i style="width:${(E.hab(p, k) - 25) / 75 * 100}%"></i></div><b>${E.hab(p, k)}</b></div>`).join('')]));
  // Pour un espoir : des fourchettes selon ce que les dépisteurs ont vu
  const rapportHab = p => volets9(Salle.fourchettes(S, p).map(f => [f.famille, `${f.bas}–${f.haut}`, f.liste.map(x => etendue(x.nom, 0, x.bas, x.haut)).join('')]));
  /* ---------- Avant les pros : une saison par ligne, la ligue en abréviation ---------- */
  function tableauJunior(p, l = Parcours.saisons(S, p)) {
    if (!l.length) return '';
    const g = p.p === 'G', ligues = [...new Set(l.map(x => x.li))], sv = x => x.s[2] ? pct(Parcours.arret(x)) : '-';
    return `<table class="tj9"><thead><tr><th>Saison</th><th>Équipe</th><th>Ligue</th><th>PJ</th>${g ? '<th>V</th><th>% arr.</th>' : '<th>B</th><th>A</th><th>PTS</th>'}</tr></thead><tbody>${l.map(x => `<tr${x.encours ? ' class="cours9"' : ''}><td>${x.an}-${String(x.an + 1).slice(-2)}</td><td>${esc({ 'Örnsköldsvik': 'Örnsköld.', Youngstown: 'Youngst.' }[x.ville] || x.ville)}${x.rep ? ' <u>★</u>' : ''}</td><td>${x.li}</td><td>${x.s[0]}</td><td>${x.s[1]}</td>${g ? `<td>${sv(x)}</td>` : `<td>${x.s[2]}</td><td>${x.s[1] + x.s[2]}</td>`}</tr>`).join('')}</tbody></table>
    <p class="lg9">${ligues.map(k => `${k} : ${Parcours.LIGUES[k][0]}`).join(' · ')}${l.some(x => x.rep) ? ' · <u>★</u> repêché cette saison-là' : ''}</p>`;
  }
  const TON9 = { V: 'var(--ok)', P: 'var(--or)', D: 'var(--red)' }, encadre9 = (ton, titre, texte) => `<div class="jr17" style="border-color:${TON9[ton]}"><b>${titre}</b><span>${texte}</span></div>`;
  const tendance9 = p => { const t = Parcours.tendance(S, p); return t ? encadre9(t.ton, t.titre, t.texte) : ''; };
  const avantPros = p => { const x = tableauJunior(p); return x ? `<h2>Avant les pros</h2>${x}${tendance9(p)}` : ''; };
  function dossierJunior(p) {
    const x = tableauJunior(p); if (!x) return '';
    const d = Potentiel.dossier(S, p), fil = p.droits === S.me ? Parcours.fil(p) : [];
    const rep = z => `<li class="${z.k}"><div><b>${z.q}</b><em>${z.r}</em></div><p>${z.i !== undefined ? `${lk(P(z.i), full(P(z.i)))}` : ''}${esc(z.x)}</p></li>`;
    return `<section class="clair9"><small>En clair</small><b>${d.titre}</b><p>${esc(d.texte)}</p></section>
    <h2>Pourquoi</h2><ul class="qr9">${d.q.map(rep).join('')}</ul>${blocPot(p, d)}
    <details class="sais9"><summary>Voir toutes ses saisons</summary>${x}</details>
    ${fil.length ? `<h2>Le fil de sa saison</h2><ul class="filj9">${fil.map(([, d, t, s]) => `<li><time>${day(d)}</time><div><b>${esc(t)}</b><span>${esc(s)}</span></div></li>`).join('')}</ul>` : ''}`;
  }
  // Sa fourchette, sûr ou pari, et ce qui la fait bouger
  function blocPot(p, d = { vu: Potentiel.vu(S, p), profil: Potentiel.profil(p), facteurs: Potentiel.facteurs(S, p), ev: p.ev }) {
    const pos = l => 'EDCBA'.indexOf(l), v = d.vu;
    return `<h2>Son potentiel</h2><section class="ptl9"><div class="ech9" role="img" aria-label="Potentiel ${v.long}">${[...'EDCBA'].map((l, k) => `<i class="${k >= pos(v.bas) && k <= pos(v.haut) ? 'on' : ''}">${l}</i>`).join('')}</div>
      <p><b>${v.bas === v.haut ? `Potentiel ${v.haut}` : `Entre ${v.bas} et ${v.haut}`}</b>${d.profil ? ` · ${d.profil.nom.toLowerCase()}. ${d.profil.texte}` : '.'} ${v.bas === v.haut ? '' : 'Plus on le voit jouer, plus on précise.'}</p>
      ${d.facteurs.length ? `<ul>${d.facteurs.map(([n, t]) => `<li class="${n > 0 ? 'V' : 'D'}"><i aria-hidden="true">${n > 0 ? '▲' : '▼'}</i>${esc(t)}</li>`).join('')}</ul>` : ''}
      ${d.ev ? `<p class="mut">Été ${d.ev[0]} : potentiel ${d.ev[1] > 0 ? 'en hausse' : 'en baisse'}. ${esc(d.ev[2] || '')}</p>` : ''}</section>`;
  }
  // Pendant le repêchage, la fiche d'un espoir encore libre permet d'agir : le repêcher, ou couler son nom
  const enSalle57 = p => S.ph === 'repechage' && p.droits === undefined && S.rep.classe.includes(p.i) && !Repechage.termine(S) && !loterieEnCours();
  function gestesSalle57(p) {
    if (Repechage.auTour(S)) return `<div class="pied9"><button class="btn" data-a="repecher:${p.i}">Repêcher ${esc(p.l)}</button></div>`;
    return !lg && S.piste && !S.piste.coule && S.rep.tours.some((x, n) => n >= S.rep.n && x.t === S.me) ? `<p class="mut">Une fois par repêchage, tu peux faire croire que tu le veux. Les clubs juste devant toi pourraient le prendre.</p><div class="pied9"><button class="btn alt" data-a="couler:${p.i}">Couler son nom à un journaliste</button></div>` : '';
  }
  // Rapport de dépistage affiché à la place des attributs d'un espoir
  function ficheEspoir(p) {
    const r = Repechage.rapport(S, p), dispo = p.droits === undefined;
    fenetre('Dossier d’espoir', `${identite(p)}<p>${p.uni ? 'Jamais repêché. Il est libre de choisir son club.' : dispo ? 'Pas encore repêché.' : `Droits : ${esc(T(p.droits).city)}.`}</p>${enSalle57(p) ? motDuChef(p, Salle.profil(p, S)) : ''}${dossierJunior(p)}
    <h2>Rapport de dépistage</h2><p><b>Projection : ${r.potentiel}</b><br>${r.niveau[0].toUpperCase() + r.niveau.slice(1)}.<br><span class="mut">Connu à ${Math.round(r.connu * 100)} %. Une projection reste une opinion.</span></p><div class="citations">${r.avis.map(a => `<figure><blockquote>« ${esc(a.texte)} »</blockquote><figcaption class="mut">${esc(a.nom)} · l’a vu ${a.n} fois${jauge9(Depistage.barres(a.cr))}</figcaption></figure>`).join('')}</div>
    <p>${r.forces.length ? 'Points forts : ' + r.forces.join(', ').toLowerCase() + '.' : 'Pas assez vu pour cerner ses points forts.'}${r.faiblesses.length ? ' À travailler : ' + r.faiblesses.join(', ').toLowerCase() + '.' : ''}</p>
    ${p.sem ? souvenir(p) : S.semaine?.an === S.yr && S.semaine.etape !== 'accueil' && S.classe?.includes(p.i) ? `<h2>Semaine du repêchage</h2>${boites4(Semaine.boites(S, p.i))}<p class="mut">${esc(Semaine.contradiction(S, p.i))}</p>${barresCombine(p.i)}` : ''}
    <h2>Habiletés estimées</h2>${rapportHab(p)}
    ${uni36(p)}${p.droits === S.me ? `<h2>${p.hes || p.refus ? 'Sa décision' : 'Où il peut jouer'}</h2><p class="mut">${ou36(p)}</p>${boutonsEspoir(p)}` : !dispo && !E.humain(S, p.droits) && Trade.ouvert(S) ? `${p.refus ? `<p class="mut">Il ne veut pas signer à ${esc(T(p.droits).city)}. Ses droits coûtent moins cher.</p>` : ''}<button class="btn" data-a="visdroit:${p.i}">Demander ses droits</button>` : dispo && S.classe?.includes(p.i) && S.ph !== 'repechage' ? `<button class="btn" data-a="suivre:${p.i}">${S.suivis.includes(p.i) ? 'Ne plus suivre' : 'Suivre ce joueur'}</button>` : ''}${enSalle57(p) ? gestesSalle57(p) : ''}`);
  }
  const boutonUni = p => { const oui = S.uni.off[S.me]?.includes(p.i); return `<button class="btn ${oui ? 'alt' : ''}" data-a="offreuni:${p.i}">${oui ? 'Retirer mon offre' : 'Lui faire une offre'}</button>`; };
  const uni36 = p => Espoirs.ouvert(S) && S.uni.l.includes(p.i) ? (([t]) => `<h2>Son choix</h2><p class="mut">${t}. Il décide vers le ${day(S.uni.fin, { day: 'numeric', month: 'long' })}. Il regarde sa place dans ton équipe, tes résultats et ta réputation.</p>${boutonUni(p)}`)(Espoirs.chance(S, p)) : '';
  // Ce qu'on dit à un espoir qui hésite
  function parlerEspoir(i) {
    const p = P(i); if (!p.hes) return ficheEspoir(p);
    fenetre(`Parler à ${esc(p.l)}`, `<p>${Espoirs.motif(p)}${p.hes.n ? ' <b>C’est ta dernière chance.</b>' : ''}</p><div class="ton36">${Object.entries(Espoirs.TONS).map(([k, [n, d]]) => `<button data-a="tonjr:${i}:${k}"><b>${n}</b><small>${d}</small></button>`).join('')}</div>`);
  }
  // Les gestes permis avec un espoir, selon les règles du moment
  const GESTES36 = { equipe: ['espoir', 'Signer', 'Rappeler'], urgence: ['espoir', '', 'Rappel d’urgence'], ecole: ['ecole', 'Club-école', 'Club-école'], essai: ['essai', 'Essai amateur'], reste: ['reste', 'Signer, il reste au junior'], parler: ['parlerjr', 'Lui parler'], droits: ['droitsjr', 'Échanger ses droits'] };
  const boutonsEspoir = (p, l = Repechage.options(S, p)) => { return l.length ? `<span class="row">${l.map(k => { const [a, n, s] = GESTES36[k]; return `<button class="btn alt" data-a="${a}:${p.i}">${p.k?.an > 0 && s || n}</button>`; }).join('')}</span>` : ''; };
  const droits9 = p => p.k?.an > 0 ? 'sous contrat' : `droits jusqu’en juin ${Repechage.finDroits(S, p)}`;
  // La fin de sa saison junior, en date
  const finJr36 = p => day((S.ph === 'season' ? S.d - E.jourDe(S.r) : 0) + E.jourDe(Math.min(S.sched.length - 1, Math.ceil(Parcours.arretSaison(S, p) * S.sched.length))), { day: 'numeric', month: 'long' });
  // Une phrase : où il en est et ce que les règles permettent
  function ou36(p) {
    if (p.refus && !(p.k?.an > 0)) return `Il ne signera pas avec toi. ${Trade.ouvert(S) ? 'Tu peux échanger ses droits.' : 'Le marché des échanges est fermé pour l’instant.'}`;
    if (p.hes && !(p.k?.an > 0)) return Espoirs.motif(p);
    const signe = p.k?.an > 0, uni = Parcours.universitaire(S, p), jr = Ferme.junior(S, p), glisse = signe && p.age <= 19 ? ' Son contrat ne perd pas d’année.' : '';
    if (Ferme.auJunior(S, p)) return uni ? 'À l’université jusqu’à la fin de sa saison. S’il signe, il passe chez les pros pour de bon.' : `Au junior jusque vers le ${finJr36(p)}.${glisse}`;
    if (uni) return `S’il signe, il ne peut pas retourner à l’université. ${p.age > 19 && (S.ph === 'playoffs' || (S.ph === 'season' && S.r)) ? 'Maintenant, une année de son contrat passe tout de suite. En juin, après les séries, il la garde.' : ''}`;
    if (!jr) return 'Il peut jouer avec toi ou au club-école.';
    if (S.ph === 'playoffs' || (S.ph === 'season' && S.r)) return `Sa saison junior est finie : ${signe ? 'il peut finir l’année avec toi ou au club-école.' : 'signe-le, ou fais-le essayer au club-école sans contrat.'}`;
    return Ferme.premier19(S, p) ? 'Choix de 1re ronde de 19 ans : grand club, club-école ou junior.' : `À ${p.age} ans : grand club ou junior, pas le club-école.`;
  }
  // Seuls ceux qui demandent une décision ont une carte ; les autres tiennent sur une ligne, et leur dossier garde tous les gestes
  let decider53 = false, poste53 = 'C';
  const espoir53 = p => { const x = Parcours.saisons(S, p, 1)[0], s = x?.s, tard = !(p.k?.an > 0) && p.age >= 22;
      return `<li><button class="corps" data-a="player:${p.i}"><span>${full(p)}</span><small>${p.p} · ${p.age} ans${x ? ` · ${esc(x.ville)} · ${p.p === 'G' ? `${s[1]} V` : `${s[1] + s[2]} PTS`}` : ''}</small>${tard ? `<small class="alerte9">Droits jusqu’en juin ${Repechage.finDroits(S, p)}</small>` : ''}</button><b class="lt36">${pot9(p)}</b></li>`; };
  function esp() {
    const a = Repechage.espoirs(S, S.me), avis = a.map(p => [p, Repechage.conseil(S, p)]), agir = avis.filter(x => x[1]);
    const unis = Espoirs.universitaires(S), carteUni = p => { const [t, c] = Espoirs.chance(S, p); return `<li><button data-a="player:${p.i}"><b>${full(p)}</b><small>${p.p} · ${p.age} ans</small><span class="pot36"><small>Potentiel</small>${pot9(p)}</span></button><p class="${c}">${t}</p><span class="row">${boutonUni(p)}</span></li>`; };
    const carte = ([p, [quoi, mot]]) => { const l = [...new Set([quoi, ...Repechage.options(S, p)])].slice(0, 2);
      return `<li><button data-a="player:${p.i}"><b>${full(p)}</b><small>${p.p} · ${p.age} ans</small><span class="pot36"><small>Potentiel</small>${pot9(p)}</span></button><p>${mot}</p>${boutonsEspoir(p, l)}</li>`; };
    const nd = agir.length + unis.length;
    // Les décisions sur les espoirs, à part : le plan reste une seule image de la relève
    if (decider53 && nd) return `<p><button class="lien53" data-a="decider53">‹ Plan de relève</button></p>${agir.length ? `<h2>À décider <span class="mut">${agir.length}</span></h2><button class="btn large-plein" data-a="avisjr">Laisser mon adjoint s’en occuper</button><ul class="jr36">${agir.map(carte).join('')}</ul>` : ''}
    ${unis.length ? `<h2>Universitaires libres <span class="mut">${unis.length}</span></h2><p class="mut">Jamais repêchés. Ils choisissent leur club vers le ${day(S.uni.fin, { day: 'numeric', month: 'long' })}.</p><ul class="jr36">${unis.map(carteUni).join('')}</ul>` : ''}`;
    decider53 = false;
    const perdus = Repechage.finissants(S, S.me).filter(p => agir.some(x => x[0] === p)).length;
    const Q = Plans.POSTES.map(([c, n]) => [Plans.poste(S, c), n]), dit = x => x.trous ? ['neg', x.trous > 1 ? `${x.trous} trous` : '1 trou'] : x.etat === 'solide' ? ['pos', 'Solide'] : ['moy', 'Correct'];
    const jeune = x => x.releve ? `<button class="${x.pret ? 'ok' : 'or'}" data-a="player:${x.releve.i}"><em>${E.ovr(x.releve)}</em><span><b>${nm(x.releve)}</b><small>Potentiel ${pot9(x.releve)}</small><small class="${x.pret ? 'pos' : 'moy'}">${ans(x.releve.age)} · ${x.pret ? 'prêt' : 'plus tard'}</small></span></button>` : `<div class="vide53 ${x.part ? 'red' : ''}"><span><b>Personne</b><small>${x.part ? 'Poste à combler' : 'Rien ne presse'}</small></span></div>`;
    const rangee = x => `<li><button data-a="player:${x.p.i}"><em>${E.ovr(x.p)}</em><span><b>${nm(x.p)}</b><small>${x.p.age} ans</small><small class="${x.p.k.an <= 1 && !x.p.k.prol ? 'neg' : ''}">${x.p.k.prol ? 'Prolongé' : x.p.k.an <= 1 ? 'Finit en juin' : `Il reste ${ans(x.p.k.an)}`}</small></span></button>${jeune(x)}</li>`;
    const colonne = ([x, n]) => `<section class="po53${x.c === poste53 ? ' ici53' : ''}"><h2>${n}</h2><div class="tt53"><span>En poste</span><span>Prend la relève</span></div><ul class="pl53">${x.lignes.map(rangee).join('')}</ul>${x.autres.length ? `<p><button class="lien53" data-a="autres53:${x.c}">${x.autres.length > 1 ? `${x.autres.length} autres espoirs` : '1 autre espoir'}</button></p>` : ''}</section>`;
    return `${nd ? `<div class="ac53"><div><b>${nd > 1 ? `${nd} décisions à prendre` : '1 décision à prendre'}</b><small>${perdus ? `Tu perds les droits ${perdus > 1 ? `de ${perdus} espoirs` : 'd’un espoir'} en juin.` : agir.length ? 'Des espoirs attendent ta réponse.' : 'Des universitaires cherchent un club.'}</small></div><button class="btn" data-a="decider53">Voir</button></div>` : ''}
    <div class="pt53">${Q.map(([x, n]) => { const [k, m] = dit(x); return `<button data-a="poste53:${x.c}" aria-pressed="${x.c === poste53}" aria-label="${n}">${{ C: 'Centres', AG: 'AG', AD: 'AD', D: 'Défense', G: 'Gardiens' }[x.c]}<small class="${k}">${m}</small></button>`; }).join('')}</div>
    <div class="mur53">${Q.slice(0, 3).map(colonne).join('')}</div><div class="mur53">${Q.slice(3).map(colonne).join('')}<section class="ch53">${grilleChoix()}</section></div>`;
  }
  /* ---------- Repêchage en direct ---------- */
  const DELAI = [2600, 900], TEMPS = 180;
  let salle = { pause: false, vite: 0, reste: TEMPS, tour: -1, vu: null, dernier: 0 };
  const nieme = n => n === 1 ? '1er' : n + 'e';
  const mmssBas = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  /* ---------- La semaine du repêchage : combine, entrevues, débats, bilan ---------- */
  let semOuvre = false, semQui = null, semTout = false;
  const pu = ([t, k]) => `<span class="pu9 ${k}">${esc(t)}</span>`;
  const boites4 = l => `<div class="q49">${l.map(([t, b, d, k]) => `<div class="${k}"><small>${t}</small><b>${esc(b)}</b>${esc(d)}</div>`).join('')}</div>`;
  const teteSem = (petit, titre) => `<section class="affiche banniere" style="--a:${me().c1};--b:${me().c1}" data-b1="${2026 + S.yr}"><div><small>${petit}</small><b>${titre}</b></div></section>`;
  const etapes9 = n => `<ol class="etp9">${['Combine', 'Entrevues', 'Débats', 'Bilan'].map((x, k) => `<li class="${k <= n ? 'on' : ''}" ${k === n ? 'aria-current="step"' : ''}>${x}</li>`).join('')}</ol>`;
  const mvt39 = n => pu(n ? [`${n > 0 ? '▲' : '▼'} ${Math.abs(n)}`, n > 0 ? 'v' : 'd'] : ['=', '']);
  // Une rangée : son rang sur ta liste, son nom, une seule raison, une pastille
  const rangSem = (i, rang, detail, bout = '', cls = '') => { const p = P(i); return `<li class="${cls}"><i>${rang}</i><span>${lk(p, full(p))} <em>${p.p}</em><small>${esc(detail)}</small></span>${bout}</li>`; };
  const projete = i => Repechage.rapport(S, P(i)).potentiel, maj1 = t => t.charAt(0).toUpperCase() + t.slice(1), suite9 = (a, b) => maj1(a) + (b ? ` · ${b.charAt(0).toLowerCase()}${b.slice(1)}` : '');
  const bas9 = (principal, plus = '') => `<div class="actions sem-bas">${principal}${plus}<button class="btn alt" data-a="sem:auto">Laisser mon recruteur-chef finir</button></div>`;
  function semaineVue() {
    const s = S.semaine;
    if (!s || !Semaine.enCours(S) || (s.etape === 'accueil' && !semOuvre)) return null;
    return `<div class="sem9">${{ accueil: semAccueil, combine: semCombine, entrevues: semEntrevues, reunion: semDebats, liste: semBilan }[s.etape]()}</div>`;
  }
  const aVenir = () => `<ul class="sl9">${Semaine.CALENDRIER.map(([a, , n]) => `<li><i>${a}</i><span><b>${n}</b><small>${{ Combine: 'Les 100 meilleurs espoirs, testés et examinés', Entrevues: 'Trois joueurs, deux questions chacun', 'Débats des dépisteurs': 'Trois fois, ils se contredisent et tu tranches', 'Repêchage, 1re ronde': 'Ta liste te suit dans la salle', 'Repêchage, suite': 'Rondes 2 à 7' }[n]}</small></span></li>`).join('')}</ul>`;
  function semAccueil() {
    const choix = [['complete', 'Vivre la semaine', 'Le combine, trois entrevues et trois débats. Environ deux minutes.'], ['deleguer', 'Laisser mon recruteur-chef s’en occuper', 'Il fait tout et te remet sa liste.']];
    return `${teteSem('Du 14 au 26 juin', 'Semaine du repêchage')}<div class="cols"><section><h2>Comment tu veux la vivre ?</h2><div class="sem-modes">${choix.map(([k, n, d], j) => `<button class="${j ? '' : 'or'}" data-a="sem:mode:${k}"><b>${n}</b><span>${d}</span></button>`).join('')}</div><p class="mut">Chaque étape corrige ta liste. Elle te suit ensuite dans la salle du repêchage.</p></section><section><h2>À venir</h2>${aVenir()}</section></div>`;
  }
  function semCombine() {
    const r = Semaine.bilanCombine(S), l = (titre, a, f) => a.length ? `<h2>${titre}</h2><ul class="sl9">${a.map(f).join('')}</ul>` : '';
    const bouge = ([i, n, m]) => rangSem(i, n, Semaine.surprise(S, i, m > 0), mvt39(m)), med = ([i, n]) => { const a = Semaine.alerte(S, i); return rangSem(i, n, a.texte, pu(a.risque ? ['Risque', 'd'] : ['À suivre', ''])); };
    return `${teteSem('Étape 1 de 3 · 14 juin', 'Le combine')}${etapes9(0)}<p class="mut">À gauche : son nouveau rang sur ta liste. À droite : de combien il a bougé.</p>
      <div class="cols"><section>${l('Ils montent', r.hausse, bouge)}</section><section>${l('Ils descendent', r.baisse, bouge)}${l('Le médecin est inquiet', r.medecin, med)}</section></div>${bas9('<button class="btn" data-a="sem:suite">Passer aux entrevues</button>')}`;
  }
  function semEntrevues() {
    const s = S.semaine, fini = i => !Semaine.restent(S, i), rg = Semaine.rangPrevu(S);
    if (!s.invites.includes(semQui)) semQui = s.invites.find(i => !fini(i)) ?? s.invites[0];
    const i = semQui, p = P(i), e = s.ent[i], reste = Semaine.restent(S, i), suivant = s.invites.find(j => !fini(j) && j !== i), faits = Semaine.sujetsDe(S, i);
    const bulle = (qui, texte, moi) => `<div class="bul9 ${moi ? 'moi' : ''}"><small>${qui}</small>${texte}</div>`;
    const fil = (e?.q || []).map(x => { const v = Semaine.verdict(x); return `${bulle(`Ta question · ${Semaine.SUJETS[x.k][0].toLowerCase()}`, esc(Entrevues.QUESTIONS[x.n][2]), 1)}${bulle(esc(full(p)), `${x.geste ? `<em>${esc(x.geste)}</em> ` : ''}${esc(x.rep)}${x.plus ? ` ${esc(x.plus.replace(/^« | »$/g, ''))}` : ''}`)}<div class="avis9 fin9 ${v.ton}"><b>${esc(v.titre)}</b><p>${esc(v.texte)}</p>${x.a ? '' : pu([x.m ? `${x.m > 0 ? '▲' : '▼'} ${Math.abs(x.m)} sur ta liste` : 'Même rang sur ta liste', x.m > 0 ? 'v' : x.m < 0 ? 'd' : ''])}</div>`; }).join('');
    const sujets = `<ul class="sl9 suj9">${Object.entries(Semaine.SUJETS).map(([k, [n, q]]) => `<li><span><b>${n}</b><small>${q}</small></span>${faits.includes(k) ? pu(['Vérifié', 'v']) : reste ? `<button class="btn alt mini9" data-a="sem:poser:${k}">Demander</button>` : pu(['Pas demandé', 'nx'])}</li>`).join('')}</ul>`;
    const al = Semaine.alerte(S, i);
    return `${teteSem('Étape 2 de 3 · 17 juin', 'Les entrevues')}${etapes9(1)}<p class="mut">${rg ? `Des joueurs qui pourraient être libres à ton ${nieme(rg)} choix.` : 'Tu n’as pas de choix cette année, mais on ne sait jamais.'}</p><div class="tabs9">${s.invites.map(j => `<button data-a="sem:qui:${j}" aria-pressed="${j === i}">${esc(P(j).l)}${fini(j) ? ' ✓' : ''}</button>`).join('')}</div>
      <div class="cols"><section>${fil || `<ul class="sl9">${rangSem(i, Semaine.liste(S).indexOf(i) + 1, `${maj1(projete(i))}${al ? ` · ${al.texte.toLowerCase()}` : ''}`)}</ul><p class="mut">${esc(Salle.reputation(p).texte)}</p>`}</section><section><h2>${faits.length ? 'Ce qui te reste à vérifier' : 'Ce que tu peux vérifier'}</h2>${sujets}<p class="mut">${reste ? `${reste > 1 ? 'Deux questions' : 'Encore une question'} pour lui.` : 'Il est parti. À qui le tour ?'}</p></section></div>
      ${bas9(suivant !== undefined ? `<button class="btn ${reste ? 'alt' : ''}" data-a="sem:qui:${suivant}">Suivant : ${esc(P(suivant).l)}</button>` : `<button class="btn ${reste ? 'alt' : ''}" data-a="sem:suite">Passer aux débats</button>`)}`;
  }
  function semDebats() {
    const s = S.semaine, n = s.debats.findIndex(d => d.choix == null), d = s.debats[n];
    const carte = i => { const p = P(i), c = [d.a, d.b].find(x => x.i === i); return `<div class="duel9">${lk(p, full(p))}<small>${p.p} · ${nieme(d.rg[i])} sur ta liste</small><p>« ${esc(c.dit)} »</p><small>${esc(c.nom)}</small>${jauge9(c.b)}<small class="vu9">L’a vu ${c.n} fois</small></div>`; };
    return `${teteSem(`Étape 3 de 3 · 21 juin · débat ${n + 1} sur ${s.debats.length}`, 'Qui passe devant ?')}${etapes9(2)}<p class="mut">Tes deux dépisteurs ne s’entendent pas. Celui qui connaît le mieux son joueur a raison trois fois sur quatre.</p><div class="duels9">${carte(d.x)}${carte(d.y)}</div>
      <h2>À toi de trancher</h2><div class="duels9">${[d.x, d.y].map(i => `<button class="btn" data-a="sem:trancher:${n}:${i}">${esc(P(i).l)}</button>`).join('')}</div>${bas9('')}`;
  }
  // Ce que vaut l'avis d'un dépisteur sur ce joueur, sur cinq
  const jauge9 = b => `<span class="jg9" role="img" aria-label="Connaissance du joueur : ${b} sur 5">${[1, 2, 3, 4, 5].map(k => `<i class="${k <= b ? 'on' : ''}"></i>`).join('')}</span>`;
  function semBilan() {
    const l = Semaine.changements(S), c = Semaine.cibles(S);
    const detail = (i, m) => Semaine.raison(S, i, true) || (m ? 'Les autres ont bougé autour de lui' : 'Toujours ton premier');
    const cible = c ? `<h2>À retenir à ton ${nieme(c.rang)} choix</h2><ul class="sl9">${c.viser.map(([i, n], k) => rangSem(i, n, suite9(projete(i), Semaine.atout(S, i)), pu(['À viser', 'v']), k ? '' : 'on')).join('')}${c.risque ? rangSem(c.risque[0], c.risque[1], `Bon joueur, mais ${Semaine.alerte(S, c.risque[0]).texte.toLowerCase()}`, pu(['Risque', 'd'])) : ''}</ul>` : '';
    const tout = semTout ? `<h2>Toute ta liste</h2><ul class="sl9 sem-deux">${Semaine.liste(S).slice(0, 60).map((i, k) => rangSem(i, k + 1, suite9(projete(i), Semaine.raison(S, i)), mvt39(Semaine.mvt(S, i)))).join('')}</ul>` : '';
    return `${teteSem('22 juin · terminé', 'Ce que tu as appris')}${etapes9(3)}<div class="cols"><section><h2>Ta liste a changé</h2><ul class="sl9">${l.map(([i, n, m]) => rangSem(i, n, detail(i, m), mvt39(m))).join('')}</ul></section><section>${cible}<p class="mut">Dans quelques années, ton bilan de DG te dira si tu avais raison.</p></section></div>${tout}<div class="actions sem-bas"><button class="btn" data-a="sem:fin">${lg ? 'Garder cette liste' : 'Aller au repêchage'}</button><button class="btn alt" data-a="sem:tout" aria-expanded="${semTout}">${semTout ? 'Cacher ma liste' : 'Voir toute ma liste'}</button></div>`;
  }
  // Les cinq tests d'un joueur, en rang sur 100
  function barresCombine(i) {
    if (!Semaine.teste(S, i) || !S.semaine || S.semaine.etape === 'accueil') return '';
    return `<h2>Tests du combine, rang sur 100</h2><div class="bar9">${Semaine.TESTS.map(([n], k) => { const r = S.combine.r[i][k]; return `<div><span>${n}</span><u><i class="${r <= 33 ? '' : r <= 70 ? 'o' : 'd'}" style="width:${101 - r}%"></i></u><b>${nieme(r)}</b></div>`; }).join('')}</div>`;
  }
  const souvenir = p => p.sem?.t === S.me ? `<h2>Ce que tu savais au repêchage ${p.sem.an}</h2>${boites4(p.sem.b)}` : '';
  function gesteSemaine(q, a, b) {
    const s = S.semaine;
    if (q === 'ouvrir') { Semaine.ouvrir(S); semOuvre = true; semTout = false; tab = 'bureau'; save(); return draw(true); }
    if (q === 'qui') { semQui = +a; return draw(true); }
    if (q === 'tout') { semTout = !semTout; return draw(); }
    if (!s) return;
    if (q === 'mode') { Semaine.choisir(S, a); semTout = false; if (a === 'deleguer') toast('Ton recruteur-chef a préparé ta liste.'); }
    else if (q === 'suite') Semaine.suivant(S);
    else if (q === 'auto') { Semaine.auto(S); toast('Ton recruteur-chef a terminé la semaine.'); }
    else if (q === 'poser') { Semaine.poser(S, semQui, a); save(); return draw(); }
    else if (q === 'trancher') { Semaine.trancher(S, +a, +b); if (s.debats.every(d => d.choix != null)) Semaine.suivant(S); }
    else if (q === 'fin') { Semaine.suivant(S); if (!lg) return act.replay(); toast('Ta liste est prête.'); }
    save(); draw(true);
  }
  // La loterie, première soirée de la saison morte : les rangs sont dévoilés du dernier au premier
  const cleLot = () => `warroom.lot.${lg.code}.${S.rep.an}`;
  const lotVue = () => { try { return !!localStorage.getItem(cleLot()); } catch { return true; } };
  const loterieEnCours = () => !!S.rep?.dehors && (lg ? lg.lotPasse !== cleLot() && !lotVue() : !S.rep.n && !S.rep.lotVue);
  // Les deux premiers choix : le club qui parle, et d'où vient son choix
  const gagnants9 = r => r.tours.filter(x => x.ronde === 1).slice(0, 2).map((x, i) => `${i + 1}. ${esc(T(x.t).city)}${x.t !== x.orig ? ` (choix de ${esc(T(x.orig).city)})` : ''}`).join(', ');
  // Un repêchage déjà commencé profite du nouveau jugement des clubs, et on le dit une fois
  function corrigerRep() {
    const n = S.ph === 'repechage' ? Repechage.corriger(S) : 0, l = Repechage.corrigerTete(S); save();
    if ((n || l.length) && !loterieEnCours()) setTimeout(() => fenetre('Repêchage corrigé', `<div class="pad">${n ? '<p>Les autres clubs ont refait leurs choix avec leur propre liste. Tes choix n’ont pas bougé.</p>' : ''}${l.map(p => `<p>Le potentiel de ${lk(p, full(p))} a été corrigé. Il était trop bas pour un choix de ce rang.</p>`).join('')}</div><div class="pied9"><button class="btn" data-a="close">Compris</button></div>`), 300);
  }
  function loterie() {
    const r = S.rep, n = r.dehors.length, lot = lg ? lg.lot || 0 : r.lot, ordre9 = r.tours.filter(x => x.ronde === 1).slice(0, n), fini = lot >= n, ch = [18.5, 13.5, 11.5, 9.5, 8.5, 7.5, 6.5, 6, 5, 3.5, 3, 2.5, 2, 1.5, .5, .5];
    return `<section class="affiche banniere" style="--a:${me().c1};--b:${me().c1}" data-b1="${2026 + r.an}"><div><small>La saison morte commence</small><b>Soirée de la loterie</b></div></section>
    <p class="mut">Les équipes exclues des séries se disputent les deux premiers choix. La dernière au classement a les meilleures chances, et un gagnant monte d’au plus dix rangs.</p>
    <ol class="lot-rangs">${ordre9.map((x, i) => { const vu = i >= n - lot, t = T(x.t), avant = r.dehors.indexOf(x.orig), monte = avant - i; return `<li class="${vu ? 'vu' : ''} ${vu && x.t === S.me ? 'me' : ''}" ${vu ? `style="--h:${t.c1}" data-ab="${esc(t.ab)}"` : ''}><i>${nieme(i + 1)}</i>${vu ? `${crest(t, 40)}<b>${esc(t.city)}</b><small>${x.t !== x.orig ? `Choix de ${esc(T(x.orig).city)} · ` : ''}${String(ch[avant] ?? .5).replace('.', ',')} % de chances${monte > 0 ? ` · monte de ${monte} rang${monte > 1 ? 's' : ''}` : monte < 0 ? ` · recule de ${-monte}` : ''}</small>` : '<b>?</b><small>sous enveloppe</small>'}</li>`; }).reverse().join('')}</ol>
    <div class="actions">${fini ? '<button class="btn" data-a="loterie:fin">Passer au repêchage</button>' : `<button class="btn" data-a="loterie:suite">${lot ? `Dévoiler le ${nieme(n - lot)} choix` : `Dévoiler du ${nieme(n)} au 4e choix`}</button><button class="btn alt" data-a="loterie:fin">Tout passer</button>`}</div>`;
  }
  function motDuChef(p, x) {
    const m = Repechage.motChef(S, p, x);
    return `<div class="mot9"><small>Le mot du recruteur-chef</small><p>« ${esc(m.texte)} »</p><b>Avis : ${m.avis} · Risque : ${m.risque} · Arrivée : ${m.arrivee}</b></div>`;
  }
  function repechage() {
    if (loterieEnCours()) return loterie();
    const r = S.rep, fin = Repechage.termine(S), t = !fin && r.tours[r.n], moi = !fin && Repechage.auTour(S);
    if (r.n !== salle.tour) { salle.tour = r.n; salle.reste = TEMPS; salle.dernier = Date.now(); if (moi) salle.vu = null; }
    const liste = fin ? [] : Repechage.disponibles(S), rangs = Repechage.rangs(S);
    const vise = liste.find(p => p.i === salle.vu) || liste[0];
    const miens = fin ? [] : r.tours.map((x, n) => [x, n]).filter(([x, n]) => x.t === S.me && n >= r.n).map(([, n]) => n + 1);
    const c = (n, v, cls = '') => `<div><small>${n}</small><b class="${cls}">${v}</b></div>`;
    const tete = `<div class="bandeau" style="--n:4">${c(`Repêchage ${2026 + r.an}`, `${t.ronde === 1 ? '1re' : t.ronde + 'e'} ronde`)}${c('Au micro', `<span class="mic35">${crest(T(t.t), 26)}<span>${moi ? 'Toi' : esc(T(t.t).city)}</span></span>`, moi ? 'V' : '')}${c(moi && !lg ? 'Temps restant' : 'Choix au total', moi && !lg ? `<span id="horloge">${mmssBas(salle.reste)}</span>` : fin ? r.faits.length : r.n + 1)}${c('Tes choix', miens.slice(0, 4).map(nieme).join(', ') || '—')}</div>`;
    if (fin) return `${lg ? '' : '<div class="actions"><button class="btn" data-a="fermer">Passer à l’entre-saison</button></div>'}${bloc('Tes sélections', '', tableChoix(r.faits.filter(f => f.t === S.me), true))}${bloc('Tout le repêchage', '', tableChoix(r.faits, true))}`;
    const offres = moi ? Salle.offres(S) : [], monte = moi ? null : Salle.monter(S);
    const noms = ids => ids.map(id => Salle.nom(S, Repechage.parId(S, id))).join(' et ');
    const commandes = lg && !moi ? '' : `<div class="actions">${moi ? `<button class="btn" data-a="repecher:${vise.i}">Repêcher ${esc(vise.l)}</button><button class="btn alt" data-a="adjoint">Laisser l’adjoint choisir</button>` : `<button class="btn" data-a="salle:pause">${salle.pause ? 'Reprendre' : 'Pause'}</button><button class="btn alt" data-a="salle:vite" aria-pressed="${!!salle.vite}">${salle.vite ? 'Vitesse normale' : 'Accélérer'}</button>${adjRep() ? '<button class="btn alt" data-a="salle:main">Choisir moi-même</button>' : '<button class="btn alt" data-a="salle:montour">Aller à mon tour</button>'}`}${lg ? '' : '<button class="btn alt" data-a="toutrep">Simuler le reste</button>'}</div>`;
    // Ta liste, une seule raison par joueur : ce que la semaine t'a appris de plus important
    const sem = S.semaine?.an === S.yr, pourquoi = p => (sem && Semaine.raison(S, p.i)) || (Repechage.connu(S, p) < .15 ? 'presque jamais vu' : `${nieme(rangs.get(p.i))} à la centrale`), bouge = p => sem && Semaine.risque(S, p.i) ? pu(['Risque', 'd']) : sem ? mvt39(Semaine.mvt(S, p.i)) : '';
    const maListe = `<div class="scroll"><table class="ma-liste9"><tr><th></th><th>Joueur</th><th>Pos</th><th>Projection</th><th>Ce que tu sais de lui</th><th>Ta semaine</th></tr>${liste.slice(0, 10).map((p, k) => `<tr class="${p === vise ? 'me' : ''}"><td>${k + 1}</td><td><button class="lk" data-a="salle:voir:${p.i}">${esc(p.f)} ${esc(p.l)}</button></td><td>${p.p}</td><td>${maj1(Repechage.rapport(S, p).potentiel)}</td><td>${esc(maj1(pourquoi(p)))}</td><td>${bouge(p)}</td></tr>`).join('')}</table></div>`;
    let dossier = '';
    const etroit = telephone();
    if (vise) {
      const x = Salle.profil(vise, S), rap = Repechage.rapport(S, vise);
      dossier = bloc(`Dossier : ${esc(vise.f)} ${esc(vise.l)}`, `${vise.p} · ${x.taille}, ${x.poids} lb · ${esc(x.club)}`, `<div class="pad">${sem ? `${boites4(Semaine.boites(S, vise.i))}<p class="mut">${x.saison} · ${nieme(rangs.get(vise.i))} à la centrale. ${esc(Semaine.contradiction(S, vise.i))}</p>` : ''}${motDuChef(vise, x)}${rapportHab(vise)}<p class="mut">${Salle.visionnements(S, vise)} visionnements : les fourchettes rétrécissent quand tes dépisteurs le voient souvent.</p>${sem ? '' : `<p><b>Réputation.</b> ${x.entrevue}</p>`}${rap.avis.map(a => `<p>« ${esc(a.texte)} » <span class="mut">${esc(a.nom)} · l’a vu ${a.n} fois</span></p>`).join('')}${!moi && !lg && S.piste && !S.piste.coule && miens.length ? `<p class="mut">Une fois par repêchage, tu peux faire croire que tu le veux. Les clubs juste devant toi pourraient le prendre.</p><button class="btn alt" data-a="couler:${vise.i}">Couler son nom à un journaliste</button>` : ''}</div>`);
    }
    const faits = tableChoix(r.faits.slice(-(etroit ? 4 : 8)).reverse());
    // Sur téléphone : une carte par espoir ; la toucher ouvre sa fiche
    const cartes = () => {
      const l = liste.slice(0, 10);
      if (vise && salle.vu === vise.i && !l.includes(vise)) l.unshift(vise);
      const rang = p => { const x = pourquoi(p); return `<li class="${p === vise ? 'on' : ''}"><button data-a="salle:voir:${p.i}"><i>${liste.indexOf(p) + 1}</i><span><b>${esc(p.f)} ${esc(p.l)}</b> <em>${p.p}</em><small>${esc(suite9(Repechage.rapport(S, p).potentiel, x))}</small></span>${bouge(p)}</button></li>`; };
      return `<ul class="sl9 salle9">${l.slice(0, 6).map(rang).join('')}</ul><details class="plus" ${l.indexOf(vise) >= 6 ? 'open' : ''}><summary>Les suivants</summary><ul class="sl9 salle9">${l.slice(6).map(rang).join('')}</ul></details>`;
    };
    // Avant ton tour comme pendant : l'échange et la montée sont en haut, pas sous la liste
    const nego = `<div class="nego35">${monte?.donne ? `<button class="btn alt" data-a="salle:monter">Prendre le ${nieme(r.n + 1)} choix<small>contre ton ${esc(noms(monte.donne))}</small></button>` : ''}<button class="btn alt" data-a="pex:ouvrir:0">Proposer un échange</button></div>`;
    const offresTel = offres.length ? bloc('Offres pour ton choix', `${offres.length}`, offres.map((o, k) => `<div class="offre-choix"><p><b>${esc(T(o.t).city)}</b> offre son ${esc(noms(o.donne))}.</p><div class="row"><button class="btn" data-a="salle:oui:${k}">Accepter</button>${o.relance ? '' : `<button class="btn alt" data-a="salle:plus:${k}">Exiger plus</button>`}<button class="btn alt" data-a="salle:non:${k}">Refuser</button></div></div>`).join('')) : '';
    const coulisses = `<details class="plus"><summary>Dépisteurs, rumeurs et loterie</summary><div class="fil">${Salle.table(S).map(([qui, mot, i]) => `<p><button class="lk" data-a="salle:voir:${i}">${esc(qui)}</button><br>${esc(mot)}</p>`).join('')}${Salle.rumeurs(S).map(x => `<p>${esc(x)}</p>`).join('')}<p>Loterie : ${gagnants9(r)}</p></div></details>`;
    // Ton tour, sur téléphone : ta liste d'abord, les trois gestes juste en dessous
    if (etroit && moi) return `<section class="affiche banniere" style="--a:${me().c1};--b:${me().c1}" data-b1="${2026 + r.an}"><div><small>Ronde ${t.ronde} · ${nieme(r.n + 1)} choix${lg ? '' : ` · <span id="horloge">${mmssBas(salle.reste)}</span>`}</small><b>C’est ton tour</b></div></section><p class="mut">Ta liste, dans l’ordre. Touche un nom pour voir son dossier.</p>${offresTel ? `<details class="off9"><summary>${offres.length} offre${offres.length > 1 ? 's' : ''} pour ton choix</summary><div class="salle-tel">${offresTel}</div></details>` : ''}${cartes()}
      <div class="actions sem-bas"><button class="btn" data-a="repecher:${vise.i}">Repêcher ${esc(vise.l)}</button><button class="btn alt" data-a="pex:ouvrir:0">Proposer un échange</button><button class="btn alt" data-a="adjoint">Laisser l’adjoint choisir</button>${lg ? '' : '<button class="btn alt" data-a="toutrep">Simuler le reste</button>'}</div>
      <div class="salle-tel">${coulisses}</div>`;
    if (etroit) return `${tete}${nego}<div class="salle-tel">${bloc('Choix précédents', '', faits)}
      ${offresTel}
      ${bloc('Ta liste', 'encore disponibles', cartes())}
      ${coulisses}
      ${commandes}</div>`;
    return `${tete}${commandes}<div class="table-nego"><div>
    ${moi ? bloc('Ta liste', 'touche un nom pour voir son dossier', maListe) + dossier : bloc('Choix précédents', '', faits) + bloc('Ta liste', 'encore disponibles', maListe) + dossier}
    </div><div>
    ${fin ? '' : '<div class="nego35"><button class="btn alt" data-a="pex:ouvrir:0">Proposer un échange</button></div>'}
    ${offres.length ? bloc('Offres pour ton choix', `${offres.length}`, offres.map((o, k) => `<div class="offre-choix"><p><b>${esc(T(o.t).city)}</b> offre son ${esc(noms(o.donne))}.</p><div class="row"><button class="btn" data-a="salle:oui:${k}">Accepter</button>${o.relance ? '' : `<button class="btn alt" data-a="salle:plus:${k}">Exiger plus</button>`}<button class="btn alt" data-a="salle:non:${k}">Refuser</button></div></div>`).join('')) : ''}
    ${monte?.donne ? bloc('Monter', `${nieme(r.n + 1)} rang`, `<div class="pad"><p>${esc(T(t.t).city)} céderait ce choix contre ton ${esc(noms(monte.donne))}.</p><button class="btn alt" data-a="salle:monter">Monter au ${nieme(r.n + 1)} rang</button></div>`) : monte?.refuse ? bloc('Monter', `${nieme(r.n + 1)} rang`, `<div class="pad"><p class="mut">${esc(T(t.t).city)} garde son choix.</p></div>`) : ''}
    ${bloc('Table des dépisteurs', '', `<div class="fil">${Salle.table(S).map(([qui, mot, i]) => `<p><button class="lk" data-a="salle:voir:${i}">${esc(qui)}</button><br>${esc(mot)}</p>`).join('')}</div>`)}
    ${bloc('Rumeurs de la salle', '', `<div class="fil">${Salle.rumeurs(S).map(x => `<p>${esc(x)}</p>`).join('')}</div>`)}
    ${moi ? bloc('Choix précédents', '', faits) : ''}
    ${bloc('Loterie', '', `<div class="pad">${gagnants9(r)}</div>`)}
    </div></div>`;
  }
  const telephone = () => matchMedia('(max-width:600px)').matches;
  function tableChoix(faits, tous) {
    if (!faits.length) return '<div class="pad">Aucun choix pour le moment.</div>';
    if (telephone() || tous && large.matches) return `<ul class="choix-tel${telephone() ? '' : ' liste47'}">${faits.map(f => { const p = P(f.i); return `<li class="${f.t === S.me ? 'me' : ''}"><i>${f.n}</i><em>${esc(T(f.t).ab)}</em>${lk(p)}<span>${p.p}${telephone() ? '' : ` · ${Repechage.rapport(S, p).potentiel}`}</span></li>`; }).join('')}</ul>`;
    return `<div class="scroll"><table><tr><th>#</th><th>Équipe</th><th>Joueur</th><th>Pos</th><th>Projection</th><th>Club</th><th>Saison</th></tr>${faits.map(f => { const p = P(f.i), x = Salle.profil(p); return `<tr class="${f.t === S.me ? 'me' : ''}"><td>${f.n}</td><td>${esc(T(f.t).ab)}</td><td>${lk(p)}</td><td>${p.p}</td><td>${Repechage.rapport(S, p).potentiel}</td><td>${esc(x.club)}</td><td>${Salle.saison(p, S)}</td></tr>`; }).join('')}</table></div>`;
  }
  // L'horloge de la salle : les autres équipes choisissent, ton temps s'écoule
  const enSalle = () => S && !lg && S.ph === 'repechage' && S.rep && !loterieEnCours() && tab === 'bureau' && (!dlg.open || enAppelRep()) && !document.hidden && !Repechage.termine(S);
  const adjRep = () => Niveaux.delegue(S, 'rep') && S.rep && !S.rep.main; // ton recruteur-chef choisit, sauf si tu reprends la main
  let ficheAppel = false; // une fiche ouverte pendant l'appel ne le fait pas perdre
  function battement() {
    const ap = S?.ph === 'repechage' && S.rep && !lg ? Salle.appelActif(S) : null;
    if (ap && (ap.etat === 'ligne' || ap.etat === 'sonne') && !enAppelRep()) {
      if (dlg.open) ficheAppel = true;
      else if (ficheAppel || tab !== 'bureau') { ficheAppel = false; if (tab === 'bureau') montrerAppelRep(); }
      else { Salle.repondreAppel(S, 'non'); save(); }
    }
    if (!enSalle()) { salle.dernier = Date.now(); return; }
    const passe = Date.now() - salle.dernier;
    if (Repechage.auTour(S)) {
      if (passe < 1000) return;
      if (adjRep()) return act.adjoint();
      salle.dernier = Date.now(); salle.reste--;
      if (salle.reste <= 0) { if (enAppelRep()) dlg.close(); act.adjoint(); return toast('Temps écoulé : ton adjoint a choisi.'); }
      const a = Salle.preparerAppel(S) || Salle.appelActif(S);
      if (a?.etat === 'attente' && salle.reste <= a.reste && salle.reste > 25 && !dlg.open) { a.etat = 'sonne'; save(); montrerAppelRep(); pouls(); }
      const h = document.querySelectorAll('#horloge'); h.forEach(x => x.textContent = mmssBas(salle.reste));
      // Les trente dernières secondes, le cœur s'emballe
      h.forEach(x => x.classList.toggle('chrono9', salle.reste <= 30));
      if (salle.reste <= 30 && (salle.reste <= 12 || salle.reste % 2 === 0)) pouls();
    } else if (!salle.pause && passe >= DELAI[salle.vite]) {
      salle.dernier = Date.now(); Repechage.pas(S); save(); draw();
      if (Repechage.auTour(S) && !adjRep()) toast('C’est à ton tour.');
    }
  }
  setInterval(battement, 300);
  /* ---------- Proposer un échange en pleine salle de repêchage ---------- */
  let pex = null;
  const vide = () => ({ choix: [], joueurs: [] });
  function fenetreEchange(msg = '') {
    const t = T(pex.t), r = Salle.interet(S, pex.mien, pex.leur, pex.t), mic35 = !Repechage.termine(S) && S.rep.tours[S.rep.n].t === pex.t;
    const lot = (cote, club) => `<div class="lot-rep choix35">${Salle.choixOfferts(S, club).map(c => `<button data-a="pex:${cote}-choix:${c.id}" aria-pressed="${pex[cote].choix.includes(c.id)}">${esc(Salle.nom(S, c).replace(/^choix de /, '').replace(' choix au total', ' au total'))}</button>`).join('')}</div><details ${pex[cote].joueurs.length ? 'open' : ''} data-d="${cote}"><summary>Ajouter des joueurs</summary><div class="lot-rep">${Salle.joueursOfferts(S, club).map(p => `<button data-a="pex:${cote}-joueurs:${p.i}" aria-pressed="${pex[cote].joueurs.includes(p.i)}">${esc(p.f[0])}. ${esc(p.l)} <small>${p.p} ${E.ovr(p)} · ${M$(Contrats.coup(p))}</small></button>`).join('')}</div></details>`;
    const ouverts = [...dlg.querySelectorAll('details[open]')].map(d => d.dataset.d), haut = dlg.scrollTop;
    fenetre('Proposer un échange', `<details class="club35"><summary>${crest(t, 34)}<span><small>${mic35 ? 'Au micro' : 'Tu parles à'}</small><b>${esc(t.city)}</b></span><em>Changer</em></summary><div class="sub">${S.teams.filter(x => x.id !== S.me).map(x => `<button data-a="pex:club:${x.id}" aria-pressed="${x.id === pex.t}">${esc(x.ab)}</button>`).join('')}</div></details>
      <h2>Tu cèdes</h2>${lot('mien', S.me)}<h2>${esc(t.city)} cède</h2>${lot('leur', pex.t)}
      <div class="jg"><div><span>Intérêt de ${esc(t.city)}</span><b>${Math.min(100, Math.round(r * 100))} %</b></div><i><u style="width:${Math.min(100, Math.round(r * 100))}%"></u></i></div>
      ${msg ? `<p role="status"><b>${esc(msg)}</b></p>` : ''}<div class="acts"><button class="btn" data-a="pex:soumettre:0">Soumettre l’offre</button></div>`);
    ouverts.forEach(c => dlg.querySelector(`details[data-d="${c}"]`)?.setAttribute('open', '')); dlg.scrollTop = haut;
  }
  function gesteEchangeRep(quoi, k) {
    if (quoi === 'ouvrir') { salle.pause = true; const mic = !Repechage.termine(S) && S.rep.tours[S.rep.n].t; pex = { t: mic !== false && mic !== S.me ? mic : S.teams.find(x => x.id !== S.me).id, mien: vide(), leur: vide() }; draw(); return fenetreEchange(); }
    if (quoi === 'club') { pex.t = +k; pex.leur = vide(); return fenetreEchange(); }
    if (quoi === 'soumettre') {
      const x = Salle.proposer(S, pex.t, pex.mien, pex.leur);
      if (!x.ok) return fenetreEchange(x.raison);
      News.note(S, `Échange conclu au repêchage avec ${T(pex.t).city}.`); if (lg) Ligue.tourner(S); dlg.close(); salle.dernier = Date.now(); save(); draw(); return toast('Échange conclu.');
    }
    const [cote, type] = quoi.split('-'), l = pex[cote][type], i = l.indexOf(+k);
    if (i < 0) l.push(+k); else l.splice(i, 1);
    fenetreEchange();
  }
  // Un DG appelle pendant ton choix : le chrono de la salle continue
  const chronoAppel = () => `<p class="decompte"><b id="horloge">${mmssBas(salle.reste)}</b> avant la fin de ton choix</p>`;
  const enAppelRep = () => dlg.open && dlg.classList.contains('salle9');
  function montrerAppelRep() {
    const a = Salle.appelActif(S); if (!a) return;
    const t = T(a.t), relation = Carriere.LIEN(Carriere.relation(S, a.t)).toLowerCase();
    if (a.etat === 'sonne') fenetre('Appel entrant', `<div class="sonne9">${rondClub(t.ab)}<h2>${esc(Carriere.nomDG(a.t, S))}</h2><p class="mut">DG · ${esc(t.city)} ${esc(t.nick)}<br>Relation : ${relation}</p>${chronoAppel()}<div class="duo9"><button class="non9" data-a="apl:ignore">Refuser</button><button class="oui9" data-a="apl:decroche">Répondre</button></div></div>`);
    else {
      const offert = a.joueur != null ? [`${lk(P(a.joueur))} (${P(a.joueur).p}, ${E.ovr(P(a.joueur))}, ${P(a.joueur).age} ans, ${M$(Contrats.coup(P(a.joueur)))})`, ...Salle.contenu(S, a).slice(1).map(esc)] : Salle.contenu(S, a).map(esc);
      fenetre('En ligne', `<div class="tete9">${rondClub(t.ab)}<div><b>${esc(Carriere.nomDG(a.t, S))}</b><span>DG, ${esc(t.city)}</span></div></div>${chronoAppel()}
        <p class="bul9 lui">Je veux ton choix au ${esc(nieme(S.rep.n + 1))} rang. Je te donne ${offert.join(' et ')}.</p>${a.dits.map(([q, x]) => `<p class="bul9 ${q}">${esc(x)}</p>`).join('')}
        <div>${[['oui', 'Marché conclu.', 'l’échange se fait'], ...(a.demande ? [] : [['qui', 'Tu montes pour qui ?', 'il peut mentir']]), ...(a.pousse ? [] : [['plus', 'Il m’en faut plus.', 'il peut raccrocher']]), ['non', 'Non merci.', 'raccroche']].map(([k, x, n]) => `<button class="rep9" data-a="apl:${k}">${x} <small>· ${n}</small></button>`).join('')}</div>`);
    }
    dlg.classList.add('tel9', 'salle9');
  }
  function gesteAppelRep(q) {
    const a = Salle.appelActif(S);
    if (!a) { dlg.close(); return toast('Il a raccroché.'); }
    if (q === 'decroche') { a.etat = 'ligne'; save(); return montrerAppelRep(); }
    const r = Salle.repondreAppel(S, q); save();
    if (!r.fini) return montrerAppelRep();
    dlg.close(); if (r.conclu) salle.dernier = Date.now();
    draw(); toast(r.texte);
  }
  function gesteSalle(quoi, k) {
    if (quoi === 'pause') salle.pause = !salle.pause;
    else if (quoi === 'vite') salle.vite = 1 - salle.vite;
    else if (quoi === 'voir') salle.vu = +k;
    else if (quoi === 'main') { S.rep.main = 1; toast('C’est toi qui choisis, à ton prochain tour.'); }
    else if (quoi === 'montour') Repechage.avancer(S);
    else if (quoi === 'oui') { if (Salle.accepter(S, +k)) toast('Échange de choix conclu.'); }
    else if (quoi === 'non') Salle.refuser(S, +k);
    else if (quoi === 'plus') { const x = Salle.relancer(S, +k); if (x.ok) toast(x.ajoute ? 'Ils ajoutent un choix.' : 'Ils retirent leur offre.'); }
    else if (quoi === 'monter') { if (Salle.confirmerMontee(S)) toast('Tu montes : c’est à toi.'); }
    if (lg) Ligue.tourner(S);
    salle.dernier = Date.now(); save(); draw(); if (quoi === 'voir') ficheEspoir(P(+k));
  }

  // Le verdict du public après un échange : la jauge, le titre et les voix
  function montrerReac() {
    const r = S?.reac;
    if (!r || dlg.open) return;
    r.vu = true; save();
    const pos = (r.score + 100) / 2, ton = r.score >= 20 ? 'oui' : r.score <= -20 ? 'non' : 'moyen';
    const e = r.ete, tete = e ? `<p class="mut"><b>Arrivées :</b> ${esc(e.arr)}<br><b>Départs :</b> ${esc(e.dep)}<br><b>Masse salariale :</b> ${M$(e.libre)} libres</p><div class="verdict"><b>${e.note}</b><span>Note de ton été</span></div>` : `<p class="mut">Tu reçois : ${esc(r.resume.recu)}<br>Tu cèdes : ${esc(r.resume.donne)}</p>`;
    fenetre(e ? 'Bilan de l’entre-saison' : 'Réaction des partisans', `<div class="reac9 ${ton}">${tete}
      <div class="verdict"><b>${r.pct} %</b><span>${esc(r.titre)}</span></div>
      <div class="jauge9" role="img" aria-label="${r.pct} % d’approbation"><i style="--p:${pos}%"></i></div><div class="lab9"><span>Tollé</span><span>Partagé</span><span>Euphorie</span></div>
      <p class="effet9">Appui des partisans <b class="${r.effet < 0 ? 'neg' : ''}">${r.effet > 0 ? '+' : r.effet < 0 ? '−' : ''}${Math.abs(r.effet)}</b></p>
      <blockquote>${esc(r.media.texte)}<cite>${esc(r.media.qui)} · ${esc(r.media.media)}</cite></blockquote>
      <ul>${r.com.map(c => `<li class="${c.ton > 0 ? 'oui' : 'non'}"><b>@${esc(c.qui)}</b><p>${esc(c.texte)}</p><small>♥ ${c.j}</small></li>`).join('')}</ul></div>`);
  }
  // La réputation du DG : la note, ce qu'elle change et ce qui l'a fait bouger
  // Les agents avec qui tu brasses des affaires
  function carteAgents() {
    const miens = E.roster(S, S.me).filter(p => p.k);
    const lignes = Negociation.AGENTS.map(g => ({ g, r: Negociation.relation(S, g.nom), n: miens.filter(p => Negociation.agent(p) === g).length })).sort((a, b) => b.n - a.n);
    return `<h2>Les agents</h2><p class="mut">La relation suit tous les clients d’un agent : elle change le prix et sa patience.</p><ul class="ls">${lignes.map(x => `<li><span class="g"><b>${esc(x.g.nom)}</b><br><span class="mut">${x.g.style} · ${x.n} de tes joueurs</span></span><span class="${x.r >= 2 ? 'pos' : x.r <= -2 ? 'neg' : 'mut'}">${Negociation.climat(x.r)}</span></li>`).join('')}</ul>`;
  }

  // Le bilan : une note par volet, puis chaque décision avec ses verdicts
  const noteB = n => `<b class="nb9 ${n ? 'n' + n : 'nx'}">${n || '–'}</b>`;
  function carteBilan() {
    const g = Bilan.global(S);
    return `<h2>Ton bilan de DG</h2><div class="nbs9"><div>${noteB(g.n === '—' ? null : g.n)}<span>Global</span></div>${g.par.map(x => `<div>${noteB(x.n)}<span>${x.titre}</span></div>`).join('')}</div>
      <p class="mut">Tes décisions sont revues chaque été, après 1, 3 et 5 ans.</p><div class="row"><button class="btn alt" data-a="bilandg:ech">Voir chaque décision</button></div>`;
  }
  let vueBilan = 'ech';
  function voirBilanDg(k = vueBilan) {
    vueBilan = Bilan.TITRES[k] ? k : 'ech';
    const g = Bilan.global(S), l = Bilan.lignes(S, vueBilan), sc = Bilan.depisteurs(S);
    const noms = (js, cs) => [...js.map(([i]) => lk(P(i))), ...cs.map(c => `${esc(c[1])}${S.arbre?.[c[0]] != null ? ` (${lk(P(S.arbre[c[0]]))})` : ''}`)].join(', ') || 'rien';
    const detail = x => x.k === 'ech' ? `<p>Reçu : ${noms(x.r, x.cr)}<br>Cédé : ${noms(x.d, x.cd)}</p>` : '';
    const vide = { ech: 'Aucun échange pour le moment.', sig: 'Aucune signature notée pour le moment.', rep: 'Aucun joueur repêché pour le moment.' }[vueBilan];
    fenetre('Ton bilan de DG', `<div class="nbs9"><div>${noteB(g.n === '—' ? null : g.n)}<span>Global</span></div>${g.par.map(x => `<div>${noteB(x.n)}<span>${x.titre}</span></div>`).join('')}</div>
      <div class="puces">${Object.entries(Bilan.TITRES).map(([c, n]) => `<button data-a="bilandg:${c}" aria-pressed="${c === vueBilan}">${n}</button>`).join('')}</div>
      ${l.length ? `<ul class="bil9">${l.slice(0, 40).map(y => `<li>${noteB(y.now)}<div><strong>${y.x.i != null ? lk(P(y.x.i)) : esc(y.titre)}</strong> <span class="mut">${esc(y.saison)}</span>${detail(y.x)}<p>${esc(y.texte)}</p>${Object.keys(y.x.v).length ? `<small>${Bilan.ANS.filter(a => y.x.v[a]).map(a => `Après ${ans(a)} : <b>${y.x.v[a]}</b>`).join(' · ')}</small>` : ''}</div></li>`).join('')}</ul>` : `<p class="mut">${vide}</p>`}
      ${vueBilan === 'rep' && sc.length ? `<h2>Qui voit juste</h2><p class="mut">Chaque année, un dépisteur se mouille pour quatre joueurs. Le choix est bon s’il devient meilleur que ceux repêchés autour de lui.</p><ul class="ls">${sc.map(y => `<li><span class="g">${esc(y.nom)}${y.actif ? '' : ' <span class="mut">(parti)</span>'}</span><b>${y.justes} sur ${y.vus}</b></li>`).join('')}</ul>` : ''}`);
  }
  // Ce que les autres DG disent de toi à la table
  function carteNego() {
    const v = Carriere.nego(S), [, n, effet] = Carriere.niveau(v), l = S.nego9?.l || [];
    return `<h2>Ta réputation de négociateur</h2><div class="rep9"><b>${Math.round(v)}</b><div><strong>${n}</strong><i><em style="width:${v}%"></em></i></div></div><p class="mut">${effet}</p>
      <ul class="ls">${l.map(x => `<li><span class="g">${esc(x.t)}<br><span class="mut">${2025 + x.yr}-${String(26 + x.yr).slice(-2)}</span></span><b class="${x.x < 0 ? 'neg' : ''}">${x.x > 0 ? '+' : '−'}${String(Math.abs(x.x)).replace('.', ',')}</b></li>`).join('') || '<li class="mut">Un échange équitable ou une réponse claire la fait monter. Une offre insultante ou un long silence la fait baisser.</li>'}</ul>`;
  }
  function carteDg() {
    const r = E.reput(S), nom = r >= 80 ? 'Légende' : r >= 65 ? 'Respecté' : r >= 45 ? 'Établi' : r >= 30 ? 'Contesté' : 'Mal vu';
    const prix = Math.round((E.attrait(S) - 1) * 1000) / 10;
    const dern = S.reac ? `<div class="row"><button class="btn alt" data-a="reac">${S.reac.ete ? 'Revoir le bilan de l’entre-saison' : 'Revoir la réaction au dernier échange'}</button></div>` : '';
    return `<h2>Ta réputation</h2><div class="rep9"><b>${Math.round(r)}</b><div><strong>${nom}</strong><i><em style="width:${r}%"></em></i></div></div>
      <p class="mut">${prix < 0 ? `Les joueurs acceptent ${String(-prix).replace('.', ',')} % de moins pour venir chez toi, et les autres DG sont plus ouverts.` : prix > 0 ? `Les joueurs demandent ${String(prix).replace('.', ',')} % de plus, et les autres DG se méfient.` : 'Les joueurs et les autres DG te traitent comme n’importe quel DG.'}</p>
      <ul class="ls">${(S.reputFil || []).slice(0, 5).map(x => `<li><span class="g">${esc(x.motif)}<br><span class="mut">${2025 + x.yr}-${String(26 + x.yr).slice(-2)}</span></span><b class="${x.v < 0 ? 'neg' : ''}">${x.v > 0 ? '+' : '−'}${String(Math.abs(x.v)).replace('.', ',')}</b></li>`).join('') || '<li class="mut">Objectifs, promesses, échanges et championnats la font bouger.</li>'}</ul>${carteNego()}${dern}`;
  }
  /* ---------- Entre-saison ---------- */
  function congedie() {
    return `<section class="affiche banniere" style="--a:#5a1620;--b:#5a1620" data-b1="FIN"><div><small>Bureau du propriétaire</small><b>Tu es congédié</b></div></section>
    <p>La confiance est rompue. ${S.congedie.clubs.length > 2 ? 'Trois' : 'Deux'} clubs en bas du classement t’offrent leur poste de directeur général.</p>
    <div class="humeurs">${S.congedie.clubs.map(t => { const c = T(t), x = E.table(S).find(z => z.t === t); return `<article class="humeur" style="--h:${c.c1}"><div class="tete" data-ab="${esc(c.ab)}" style="--c1:${c.c1}"><small>${x.w}-${x.l}-${x.o} · cote ${Math.round(E.teamOvr(S, t).all)}</small><strong>${esc(c.city)} ${esc(c.nick)}</strong></div><p class="trait">${M$(Contrats.espace(S, t))} d’espace sous le plafond. Une équipe à reconstruire.</p><footer><button class="btn" data-a="poste:${t}">Prendre ce poste</button></footer></article>`; }).join('')}</div>
    <p style="margin-top:20px"><button class="btn alt" data-a="reset">Recommencer avec une nouvelle ligue</button></p>`;
  }
  /* ---------- Offres hostiles ----------
     Un jeune avec restriction n'a pas encore signé : on lui monte un contrat, puis son club égale ou le laisse partir. */
  const compRondes = l => l.length ? l.map(r => r === 1 ? '1re' : r + 'e').join(', ') : 'aucune';
  const vueH = { tri: 'cote', plus: false, off: {} };
  const nCibles = () => Carriere.cibles(S).length;
  function listeHostile() {
    const l = Carriere.cibles(S), serres = vueH.tri === 'serre', marge = new Map(l.map(p => [p.i, Contrats.espace(S, p.t)]));
    if (!l.length) return '';
    if (serres) l.sort((a, b) => marge.get(a.i) - marge.get(b.i) || E.ovr(b) - E.ovr(a));
    return `<h2>Faire une offre hostile</h2><p class="mut">Ils n’ont pas encore signé. Monte un contrat : si le joueur dit oui, son club doit égaler ou le laisser partir contre tes choix.</p>
    <div class="sub">${[['cote', 'Les meilleurs'], ['serre', 'Clubs serrés']].map(([k, n]) => `<button data-a="htri:${k}" aria-pressed="${vueH.tri === k}">${n}</button>`).join('')}</div>${dll(l.slice(0, vueH.plus ? 40 : 8).map(p => `<li ${fond(p.t)}><b class="cote9">${E.ovr(p)}${fleche(p)}</b><div>${lk(p)}<small>${poste52(p)} · ${p.age} ans · Potentiel <b>${pot9(p)}</b><br>${esc(T(p.t).city)} : ${marge.get(p.i) < 0 ? '<span class="neg">aucun espace</span>' : `${M$(marge.get(p.i))} d’espace`}</small></div><button class="btn alt" data-a="hofr:${p.i}">Offrir</button></li>`).join(''))}${l.length > 8 && !vueH.plus ? '<div class="row"><button class="btn alt" data-a="hplus">Voir plus de joueurs</button></div>' : ''}`;
  }
  function hostiles() {
    return `${S.hostiles.length ? `<h2>Offres hostiles reçues</h2><p class="mut">Ces clubs ont fait signer tes joueurs. Tu égales le contrat, ou tu prends les choix.</p><ul class="ls">${S.hostiles.map(o => { const p = P(o.i); return `<li><span class="g">${lk(p)} <span class="mut">${esc(T(o.t).city)}${S.rival?.t === o.t ? ' (ton rival)' : ''} offre ${M$(o.sal)} × ${ans(o.an)} · compensation : ${o.libre ? 'aucune, il est autonome' : compRondes(Carriere.compensation(o.sal, S))}</span></span><span class="row"><button class="btn" data-a="hostile:${o.i}:1">Égaler</button><button class="btn alt" data-a="hostile:${o.i}:0">Laisser partir</button></span></li>`; }).join('')}</ul>` : ''}${listeHostile()}`;
  }
  function feuille(i) {
    const p = P(i);
    if (!p.rfa || Carriere.feuilleDe(S, i)) return toast('Ce joueur ne peut plus recevoir d’offre hostile.');
    const haut = dlg.open && dlg.dataset.feu === String(i) ? dlg.scrollTop : 0, c = T(p.t), ville = esc(c.city);
    const o = vueH.off[i] ||= (an => ({ an, sal: Carriere.exigeFeuille(S, p, an), sb: 0 }))(Math.min(7, Contrats.dureeVoulue(p)));
    const veut = Carriere.exigeFeuille(S, p, o.an, o.sb), ok = o.sal >= veut, k = Carriere.casseTete(S, i, o), pris = Carriere.gageDispo(S, o.sal), moi = Contrats.espace(S, S.me) - o.sal, bon = Math.round(o.sal * o.sb / 100);
    const choix = (n, nom, v, l) => `<select data-feu="${n}" aria-label="${nom}">${l.map(([x, t]) => `<option value="${x}" ${x === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
    const rang = (n, v, neg) => `<p class="mo26"><span>${n}</span><b class="${neg ? 'neg' : ''}">${v}</b></p>`;
    fenetre(`Offre hostile · ${full(p)}`, `<p class="mut">${poste52(p)} · ${p.age} ans · cote ${E.ovr(p)} · droits à ${ville}</p>
    <div class="table-nego"><div>
    ${bloc('Ton contrat', ok ? 'Il signerait' : 'Il refuserait', `<div class="scroll"><table class="termes"><tr><th>Terme</th><th>Ton offre</th><th>Demande</th><th>Écart</th></tr>
      <tr><td>Durée</td><td>${choix('an', 'Durée', o.an, [1, 2, 3, 4, 5, 6, 7].map(n => [n, ans(n)]))}</td><td></td><td></td></tr>
      <tr><td>Cap annuel (M$)</td><td><span class="pas"><button type="button" data-a="feusal:${i}:-100" aria-label="Baisser de 100 000 $">−</button><input data-feu="sal" aria-label="Salaire annuel en millions" type="number" inputmode="decimal" step="0.025" min="${Contrats.minimum(S.yr) / 1000}" max="${Contrats.maximum(S.yr, S) / 1000}" value="${o.sal / 1000}"><button type="button" data-a="feusal:${i}:100" aria-label="Monter de 100 000 $">+</button></span></td><td>${M$(veut)}</td><td class="${ok ? 'V' : 'D'}">${ok ? '✓' : M$(veut - o.sal)}</td></tr>
      <tr><td>Bonis à la signature</td><td>${choix('sb', 'Bonis à la signature', o.sb, [0, 10, 20, 30, 40, 50, 60].map(x => [x, x + ' %']))}</td><td></td><td></td></tr></table></div>
      <div class="pad"><p class="mut">Payé tout de suite, un gros boni fait mal à un petit marché.</p></div>`)}
    ${bloc('Ce que ça te coûte', '', `<div class="pad">${rang('Choix à céder', pris ? compRondes(pris.map(c => c.ronde)) : `${compRondes(Carriere.compensation(o.sal, S))} : il t’en manque`, !pris)}${rang('Salaire', `${M$(o.sal)} × ${ans(o.an)}`)}${bon ? rang('Dont boni, chaque saison', M$(bon)) : ''}${rang('Espace qu’il te resterait', M$(moi), moi < 0)}</div>`)}
    </div><div>
    ${bloc(`Casse-tête de ${ville}`, '', `<div class="pad">${rang('Moyens du club', k.moyens)}${rang('Espace sans lui', M$(k.libre), k.libre < 0)}${rang('S’ils égalent, il reste', M$(k.reste), k.reste < 0)}<div class="lab"><span>Chances qu’ils égalent</span><b>${k.mot}</b></div>${barre(Math.round(k.x * 100))}<p class="mut">${k.reste < 0 ? 'Pour égaler, ils devraient libérer un autre contrat.' : 'Plus ton offre est salée, plus ils hésitent. S’ils égalent, ils gardent ce contrat-là.'}</p></div>`)}
    </div></div>
    <div class="actions"><button class="btn" data-a="feuenvoi:${i}" ${ok && pris && Contrats.marge(S, S.me) >= o.sal ? '' : 'disabled'}>Envoyer l’offre</button><button class="btn alt" data-a="close">Annuler</button></div>`);
    dlg.dataset.feu = i; dlg.classList.add('large'); dlg.scrollTop = haut;
  }
  // L'attente : deux clubs tirent sur la même barre, une rumeur à la fois
  function carteAttente(f, seul) {
    const p = P(f.i), t = Math.round(Carriere.tendance(S, f) * 100), juil = Contrats.enJuillet(S), der = f.bruits.at(-1);
    return `<section class="att57" style="--a:${T(f.t).c1};--b:${me().c1};--t:${t}%"><small>${juil ? `Réponse au plus tard à 18 h` : `Jour ${f.j} sur 7`}</small><strong>${full(p)}</strong><span class="mut">${M$(f.sal)} × ${ans(f.an)}</span>
      <div class="tir57" role="img" aria-label="${esc(T(f.t).city)} ${t} %"><i></i></div><p class="cot57"><b>${esc(T(f.t).ab)} égale</b><b>Il vient à ${esc(me().ab)}</b></p>
      ${seul ? f.bruits.map((b, n) => `<p class="ru57${n === f.bruits.length - 1 ? ' neuf' : ''}">${esc(b.texte)}</p>`).join('') || '<p class="ru57 neuf">La ligue a reçu le contrat. Le compte à rebours commence.</p>' : `<p class="ru57">${der ? esc(der.texte) : 'Tes choix et ton argent sont gelés jusqu’à leur réponse.'}</p>`}
      ${seul || juil ? '' : `<button class="btn" data-a="suivreh:${f.i}">Suivre l’attente</button>`}</section>`;
  }
  const attentes = () => (S.feuilles || []).filter(f => f.de === S.me).map(f => carteAttente(f)).join('');
  function suivreHostile(i) {
    const f = Carriere.feuilleDe(S, i); if (!f) return;
    fenetre('Ils ont sept jours', `${carteAttente(f, true)}<div class="pied9"><button class="btn" data-a="jourh:${i}">${f.j >= 5 ? 'Dernier jour : leur réponse' : 'Attendre deux jours'}</button></div>`);
  }
  // La réponse du club : égaler ou laisser partir. Un court silence, puis le verdict
  function reponseHostile(l) {
    fenetre('Réponse à ton offre hostile', `<div class="ver57"><div class="sil57" aria-hidden="true"><small>Le téléphone de la ligue sonne</small><b>${esc(T(l[0].t).city)}</b><span>${esc(l.length > 1 ? `${l.length} réponses` : `${P(l[0].i).f} ${P(l[0].i).l}`)}</span><i></i></div><div class="dit57">${l.map(x => { const p = P(x.i), v = esc(T(x.t).city); return `<section class="affiche banniere" style="--a:${T(x.egale || x.tombe ? x.t : S.me).c1};--b:${T(x.egale || x.tombe ? x.t : S.me).c1}" data-b1="${esc(T(x.egale || x.tombe ? x.t : S.me).ab)}"><div><small>${x.tombe ? 'Ton offre tombe' : x.egale ? `${v} égale` : `${v} n’égale pas`}</small><b>${full(p)}</b></div></section><p>${x.tombe ? esc(x.raison) : x.egale ? `Il reste à ${v}, à ton prix : ${M$(x.sal)} pour ${ans(x.an)}. ${x.reste < 0 ? `Ils dépassent le plafond de ${M$(-x.reste)} et devront libérer un contrat avant la saison.` : `Il leur reste ${M$(x.reste)} sous le plafond.`}` : `Il est à toi : ${M$(x.sal)} pour ${ans(x.an)}. Choix cédés : ${compRondes(x.choix)}.`}</p>`; }).join('')}<div class="pied9"><button class="btn" data-a="close">Compris</button></div></div></div>`);
  }
  function intersaison() {
    const attente = E.roster(S, S.me).filter(p => p.k.an === 0), non = Contrats.obstacles(S), b = S.bilan || { retraites: [] };
    const liste = a => a.map(i => `${full(P(i))}`).join(', ');
    return `<h2>Entre-saison ${S.yr - 1}-${S.yr}</h2>${sommaireCap()}
    ${Retraite.bilanEte(S) ? '<p><button class="btn alt" data-a="retraites">Les retraites de l’été</button></p>' : b.retraites.length ? `<p>Retraite : ${liste(b.retraites)}.</p>` : ''}${Repechage.espoirs(S, S.me).length ? `<p>${Repechage.espoirs(S, S.me).length} espoirs à surveiller : <button class="lk" data-a="voir:esp">voir la liste</button></p>` : ''}
    ${Coulisses.aEmbaucher(S).length ? `<h2>Anciens à embaucher</h2><ul class="ls">${Coulisses.aEmbaucher(S).map(a => `<li><span class="g">${full(P(a.i))}</span><span class="row"><button class="btn alt" data-a="embauche:${a.i}:coach">Entraîneur au club-école</button><button class="btn alt" data-a="embauche:${a.i}:depisteur">Dépisteur</button></span></li>`).join('')}</ul>` : ''}
    ${bilanJuillet()}${attentes()}${hostiles()}
    ${attente.length ? `<h2>Contrats échus</h2><ul class="ls">${attente.map(p => `<li><span class="g">${lk(p)} <span class="mut">${p.p} · ${E.ovr(p)} · ${p.age} ans · ${Contrats.statut(p)}</span></span><button class="btn" data-a="player:${p.i}">Gérer</button></li>`).join('')}</ul>` : ''}
    <div class="row" style="margin-top:14px"><button class="btn alt" data-a="voir:ctr">Mes contrats et rachats</button><button class="btn alt" data-a="voir:lib">Agents libres</button><button class="btn alt" data-a="completer">Compléter l’effectif</button></div>
    ${non.length ? `<ul>${non.map(x => `<li class="neg">${esc(x)}</li>`).join('')}</ul>` : ''}
    ${lg ? '' : `<button class="btn" data-a="commencer" style="width:100%;margin-top:10px;min-height:54px;font-size:18px" ${non.length ? 'disabled' : ''}>Commencer la saison ${S.yr}</button>`}`;
  }

  /* ---------- Cartes de meneurs ---------- */
  function cartes(titre, note, liste, unite, equipe) {
    if (!liste.length) return '';
    const [a, ...reste] = liste, qui = x => equipe ? `${x.p.p} · ${T(x.p.t).ab}` : x.p.p;
    return `<section class="carte${equipe ? ' cl42' : ''}"${equipe ? ` style="--c1:${T(a.p.t).c1}"` : ''}><header><h3>${titre}</h3><span>${note}</span></header><div class="tete">${equipe ? crest(T(a.p.t), 40) : `<span class="num" style="background:${T(a.p.t).c1}">${a.p.n}</span>`}<span class="g">${lk(a.p, full(a.p))}<small>${qui(a)}, ${a.p.s[0]} PJ</small></span><span class="gros">${a.v}<small>${unite}</small></span></div><ol start="2">${reste.map((x, n) => `<li><span class="mut">${n + 2}</span><span class="g">${lk(x.p)}</span><span class="mut">${qui(x)}</span><b>${x.v}</b></li>`).join('')}</ol></section>`;
  }
  // Les cinq premiers selon f ; v met la valeur en forme
  const top5 = (joueurs, f, v = x => x) => joueurs.map(p => [p, f(p)]).sort((a, b) => b[1] - a[1] || E.raw(b[0]) - E.raw(a[0])).slice(0, 5).map(([p, x]) => ({ p, v: v(x) }));
  const kd$ = n => Math.round(n) + ' k$';
  function cartesStats(joueurs, equipe) {
    const gpMax = Math.max(0, ...joueurs.map(p => p.s[0])), min = Math.max(1, Math.ceil(gpMax * .5)), mn = `min. ${min} PJ`;
    const sk = joueurs.filter(p => p.p !== 'G' && p.s[0]), reg = sk.filter(p => p.s[0] >= min), g = joueurs.filter(p => p.p === 'G' && p.s[0] >= Math.max(1, Math.ceil(gpMax * .2))), pay = reg.filter(p => E.pts(p.s) > 0);
    const par = p => Contrats.coup(p) / E.pts(p.s);
    return `<div class="cartes">${cartes('Points', '', top5(sk, p => E.pts(p.s)), 'points', equipe)}${cartes('Buts', '', top5(sk, p => p.s[1]), 'buts', equipe)}${cartes('Passes', '', top5(sk, p => p.s[2]), 'passes', equipe)}${cartes('Note moyenne', mn, top5(reg.filter(p => E.noteMoy(p) !== null), p => E.noteMoy(p), x => note9(x, true)), 'sur 10', equipe)}${cartes('Points par match', mn, top5(reg, p => E.pts(p.s) / p.s[0], x => dec(x)), 'PTS/PJ', equipe)}${cartes('Meilleur rapport', mn, top5(pay, p => -par(p), x => kd$(-x)), 'salaire par point', equipe)}${cartes('Pire rapport', mn, top5(pay, par, x => k$(Math.round(x))), 'salaire par point', equipe)}${cartes('Temps de glace', mn, top5(reg, p => p.s[14] / p.s[0], mmss), 'par match', equipe)}${cartes('% d’arrêts', 'gardiens', top5(g, p => E.sv(p.s), pct), '% arr.', equipe)}</div>`;
  }

  /* ---------- Finances ---------- */
  const saison = i => `${2025 + S.yr + i}-${String(26 + S.yr + i).slice(-2)}`;
  /* ---------- Les finances du club ---------- */
  const M1 = x => `${x < 0 ? '−' : ''}${(Math.round(Math.abs(x) / 100) / 10).toFixed(1).replace('.', ',')} M$`, gens49 = n => n.toLocaleString('fr-CA'), dol49 = n => n + ' $';
  const MOT49 = ['Le plafond salarial seulement.', 'Le propriétaire te donne un budget. Ton adjoint s’occupe du reste.', 'Tu fixes le prix des billets, tu choisis un commanditaire et un investissement.'];
  const choix49 = (l, plus = '') => `<div class="ch49">${l.map(x => `<button data-a="${x.a}" ${x.non ? 'disabled' : ''} aria-pressed="${!!x.on}"><span><b>${x.nom}</b>${x.val ? `<i>${x.val}</i>` : ''}</span><small${x.c ? ` class="${x.c}"` : ''}>${x.mot}</small></button>`).join('')}</div>${plus}`;
  function fin() {
    Finances.assurer(S); if (!Finances.actif(S)) return `${S.fveut ? `<div class="mot49"><small>Finances du club</small>Le mode ${Finances.MODES[S.fveut]} commence la saison prochaine.</div>` : ''}${plafond49()}`;
    const fini = !!Finances.dernier(S) && !!S.fin.bilan, complet = Finances.mode(S) === 2 && !fini, l = [['plaf', 'Plafond'], ['bud', fini ? 'Bilan' : complet && large.matches ? 'Budget et décisions' : 'Budget'], ...(complet && !large.matches ? [['dec', 'Décisions']] : [])];
    if (!l.some(x => x[0] === sub.fin)) sub.fin = 'bud';
    return subs('fin', l) + (sub.fin === 'plaf' ? plafond49() : `<div class="f49 ${complet && large.matches ? 'pc49' : ''}">${sub.fin === 'dec' ? decisions49() : complet && large.matches ? `${budget49()}${decisions49()}` : budget49()}</div>`);
  }
  function bilan49(b) {
    const [mot] = Finances.verdict(b);
    return `<section><h2>Bilan ${2025 + b.yr}-${2026 + b.yr}</h2><div class="plaf21"><small>${b.solde < 0 ? 'Perte de la saison' : 'Profit de la saison'}</small><b class="${b.solde < 0 ? 'neg' : ''}">${M1(b.solde)}</b><p><span>Limite du propriétaire : ${M1(-b.limite)}</span></p></div>
      <div class="duo49"><div><small>Revenus</small><b>${M1(b.revenus)}</b></div><div><small>Dépenses</small><b>${M1(b.depenses)}</b></div></div></section>
      <section><h2>Ce qui a compté</h2><ul class="l49">${b.compte.map(([n, v]) => `<li><p><span>${n}</span><b class="${v > 0 ? 'bon49' : v < 0 ? 'mal49' : ''}">${v > 0 ? '+' : ''}${M1(v)}</b></p></li>`).join('')}<li><p><span>Assistance moyenne</span><b>${gens49(b.moy)}</b></p></li></ul>
      <div class="mot49"><small>Le propriétaire</small>« ${mot} »${b.promis ? `<br>${Finances.promis(b)}` : ''}</div></section>
      <section><h2>L’an prochain</h2><ul class="l49"><li><p><span>Budget des joueurs</span><b>${M1(b.suivant)}</b></p></li>${b.extra && Finances.mode(S) === 2 ? '<li><p><span>Investissement de plus</span><b class="bon49">+1</b></p></li>' : ''}</ul></section>`;
  }
  function budget49() {
    const F = S.fin, x = Finances.prevoir(S), d = Finances.dernier(S), max = Math.max(...Object.values(x.rev), x.dep.joueurs), complet = Finances.mode(S) === 2;
    if (d && F.bilan) return bilan49(d);
    const barres = (l, tot, c = '') => `<ul class="l49 ${c}">${l.map(([n, v]) => `<li><p><span>${n}</span><b>${M1(v)}</b></p>${v ? `<i style="width:${Math.max(1, v / max * 100)}%"></i>` : ''}</li>`).join('')}<li class="tot"><p><span>Total</span><b>${M1(tot)}</b></p></li></ul>`;
    const cinq = F.gens.slice(-5).reverse(), moy = Finances.moyenne(S);
    return `<section><div class="plaf21"><small>${x.reste < 0 ? 'Tu dépasses le budget des joueurs de' : 'Reste au budget des joueurs'}</small><b class="${x.reste < 0 ? 'neg' : ''}">${M1(Math.abs(x.reste))}</b><div class="jauge" role="img" aria-label="${M1(x.masse)} sur ${M1(x.budget)}"><i class="${x.reste < 0 ? 'trop' : ''}" style="width:${Math.min(100, x.masse / x.budget * 100)}%"></i></div><p><span>Masse : ${M1(x.masse)}</span><span>Budget : ${M1(x.budget)}</span></p></div>
      ${complet ? '' : `<div class="mot49"><small>Ton adjoint</small>« ${Finances.adjoint(S)} »</div>`}
      <div class="duo49"><div><small>Bilan prévu</small><b class="${x.solde < 0 ? 'mal49' : ''}">${M1(x.solde)}</b></div><div><small>${F.gens.length ? 'Assistance' : 'Assistance prévue'}</small><b>${gens49(moy)}</b></div></div>
      <div class="mot49"><small>${F.proprio?.yr === S.yr ? 'Le nouveau propriétaire' : 'Le propriétaire'}</small>« ${Finances.attente(S)} »</div></section>
      ${complet ? `<section><h2>Revenus prévus</h2>${barres([[F.loges ? 'Billets et loges' : 'Billets', x.rev.billets], ['Commandites et télé', x.rev.com], ['Boutique', x.rev.boutique], ...(x.rev.series ? [['Séries', x.rev.series]] : [])], x.revenus)}</section>
      <section><h2>Dépenses prévues</h2>${barres([['Joueurs', x.dep.joueurs], ['Aréna, personnel et voyages', x.fixes]], x.depenses, 'dep')}</section>`
        : `<section><h2>Cette saison</h2><ul class="l49"><li><p><span>Revenus prévus</span><b>${M1(x.revenus)}</b></p></li><li><p><span>Dépenses prévues</span><b>${M1(x.depenses)}</b></p></li></ul></section>`}
      ${cinq.length ? `<section><h2>Derniers matchs à domicile</h2><ul class="l49">${cinq.map(([, a, n]) => `<li><p><span>Contre ${esc(T(a).city)}</span><b>${n >= me().places ? '<em>complet</em> ' : ''}${gens49(n)}</b></p><i style="width:${n / me().places * 100}%"></i></li>`).join('')}</ul><p class="mut">${gens49(me().places)} places au ${esc(me().arena)}.</p></section>` : ''}
      ${F.hist.length ? `<section><h2>Bilans passés</h2><ul class="l49">${F.hist.map(b => `<li><p><span>${2025 + b.yr}-${2026 + b.yr}</span><b class="${b.solde < 0 ? 'mal49' : 'bon49'}">${b.solde > 0 ? '+' : ''}${M1(b.solde)}</b></p></li>`).join('')}</ul></section>` : ''}`;
  }
  function decisions49() {
    const F = S.fin;
    const po = Finances.prixOuvert(S), c = F.com, inv = Finances.investir(S);
    const prix = po ? choix49(Finances.options(S).map(o => ({ a: `prix49:${o.k}`, on: o.choisi, nom: `${{ b: 'Baisser à', g: 'Garder à', h: 'Monter à' }[o.k]} ${dol49(o.prix)}`, val: o.k === 'g' || !o.delta ? '' : `${o.delta > 0 ? '+' : ''}${M1(o.delta)}`, c: { b: 'bon49', h: 'mal49' }[o.k], mot: `${gens49(o.gens)} spectateurs${{ b: '. Les partisans apprécient.', g: ' par match.', h: '. Les partisans grognent.' }[o.k]}` })), `<p class="mut">${S.ph === 'season' && S.r ? 'Tu peux le changer une seule fois pendant la saison.' : 'Tu pourras le changer une fois pendant la saison.'}</p>`)
      : `<div class="mot49">${dol49(F.prix)} jusqu’à la fin de la saison.</div>`;
    const com = c ? `<div class="mot49"><small>${c.n}</small>${M1(c.m)} par saison. ${Finances.clause(c)} ${c.an > 1 ? `Encore ${c.an} saisons.` : 'Dernière saison du contrat.'}</div>`
      : choix49(F.off.map((o, n) => ({ a: `com49:${n}`, nom: o.n, val: M1(o.m), mot: `${o.an > 1 ? `Pour ${o.an} ans.` : 'Pour 1 an.'} ${Finances.clause(o)}` })), '<p class="mut">Sans réponse après dix matchs, ton adjoint signe la première offre.</p>');
    const n = Finances.reste(S), note = F.vente ? 'Rien avant l’arrivée du nouveau propriétaire.' : !F.droit ? 'Le propriétaire n’investit pas cette année : la limite a été dépassée l’an passé.'
      : `${n > 1 ? `Le propriétaire en paie ${n} cette saison.` : n ? 'Le propriétaire en paie un cette saison.' : 'C’est fait pour cette saison.'} Avec ${M1(Finances.seuil(S))} de profit, tu en auras un de plus l’an prochain.`;
    return `<section><h2>Prix moyen d’un billet</h2>${prix}</section><section><h2>Commanditaire</h2>${com}</section>
      <section><h2>Investissements</h2><p class="mut">${note}</p>${choix49(inv.map(x => ({ a: `inv49:${x.k}`, on: x.niv, non: !n || x.plein, nom: x.nom, val: x.niv ? `Niveau ${x.niv}` : '', mot: `${x.effet} ${!x.niv ? `Dure ${Finances.DUREE} saisons.` : x.encore > 1 ? `Encore ${x.encore} saisons.` : 'Dernière saison.'}` })))}</section>`;
  }
  // Une signature ou un chantier ne se défait pas : on confirme avant
  function confirmer49(k, n) {
    if (k === 'com') { const o = S.fin.off?.[+n]; if (!o) return; return fenetre(`Signer avec ${o.n} ?`, `<p>${M1(o.m)} par saison. ${Finances.clause(o)} ${o.an > 1 ? `Le contrat dure ${o.an} saisons.` : 'Le contrat dure une saison.'}</p><div class="row"><button class="btn" data-a="com49ok:${n}">Signer</button><button class="btn alt" data-a="close">Annuler</button></div>`); }
    const x = Finances.investir(S).find(z => z.k === n); fenetre(`${x.nom} ?`, `<p>${Finances.INVEST[n].effet[x.niv]} Dure ${Finances.DUREE} saisons.</p><div class="row"><button class="btn" data-a="inv49ok:${n}">Construire</button><button class="btn alt" data-a="close">Annuler</button></div>`);
  }
  // Le nouveau propriétaire : deux réponses, chacune avec son prix
  function rencontre49() {
    const x = Finances.rencontre(S); if (!x) return;
    fenetre('Le nouveau propriétaire', `<div class="ch9"><div class="mot49"><small>${x.qui}</small>« ${x.mot} »</div><div class="ch49">${x.choix.map(o => `<button data-a="proprio49:${o.k}"><span><b>${o.nom}</b></span><small class="bon49">${o.bon}</small><small class="mal49">${o.mal}</small></button>`).join('')}</div></div>`);
  }
  // Au début d'une carrière : comment gérer l'argent
  let mode49 = 1, niv60 = 1, noms49 = null, cours49 = false, diff61 = { m: 1, e: 1 };
  const DIFF = [['m', 'Difficulté des matchs', ['Ton équipe lance plus souvent que l’adversaire.', 'Le meilleur club a l’avantage, sans coup de pouce.', 'L’adversaire lance plus souvent que ton équipe.']], ['e', 'Difficulté des échanges', ['Les autres DG acceptent un peu moins que la valeur.', 'Les autres DG veulent un échange juste.', 'Les autres DG veulent plus que la valeur.']]];
  const jamaisDemande = () => !S.finDit && !S.finVu && !S.fin && !S.fveut && !Camp.actif(S) && ['season', 'intersaison'].includes(S.ph);
  const MOT60 = ['Les trios, les échanges et les contrats. Parfait pour commencer.', 'En plus : le repêchage, la tactique, l’entraîneur et un budget.', 'Tout : le club-école, le vestiaire, les médias et toutes les finances.'];
  function choisirMode(cours) {
    const haut = dlg.open ? dlg.scrollTop : 0;
    fenetre(cours ? 'Les finances du club' : 'Ta nouvelle partie', `<div class="ch9">${cours ? `<p class="mut">Choisis comment tu veux gérer l’argent. Tu peux changer d’idée dans Réglages.</p>${Finances.ouvert(S) ? '' : '<div class="mot49"><small>Ta saison est déjà commencée</small>Simple ou Complet commence la saison prochaine.</div>'}${choix49(Finances.MODES.map((n, i) => ({ a: `mode49:${i}`, on: i === mode49, nom: n, mot: MOT49[i] })))}`
      : `<h2 style="margin-top:0">Comment veux-tu jouer ?</h2><p class="mut">Ton adjoint s’occupe du reste. Tu peux changer d’idée dans Réglages.</p>${choix49(Niveaux.NIVEAUX.map((n, i) => ({ a: `niv60:${i}`, on: i === niv60, nom: n, mot: MOT60[i] })))}`}${cours ? '' : `<h2>Difficulté</h2><div class="rg9">${DIFF.map(([k, t, mots]) => `<div class="rc9"><b>${t}</b><small>${mots[diff61[k]]}</small><div class="sg9">${E.NIVEAUX_DIFF.map((n, v) => `<button data-a="choix61:${k}${v}" aria-pressed="${v === diff61[k]}">${n}</button>`).join('')}</div></div>`).join('')}</div>`}<div class="pied9"><button class="btn" data-a="${cours ? 'offre49ok' : 'new49'}">${cours ? 'Choisir' : 'Commencer'}</button></div></div>`);
    dlg.scrollTop = haut;
  }
  function plafond49() {
    const r = E.roster(S, S.me), plaf = Contrats.plafond(S.yr, S), masse = Contrats.masse(S, S.me), esp = Contrats.espace(S, S.me), al = Contrats.allegement(S, S.me), ecole = Ferme.liste(S, S.me), frais = Contrats.frais(S, S.me);
    const retenues = S.P.filter(p => p.k && (p.t >= -1 || p.t === -4) && p.k.ret.some(x => x.t === S.me)).length;
    const somme = f => frais.filter(f).reduce((a, x) => a + x.montant, 0);
    const bonis = r.reduce((a, p) => a + (p.k.bonis || 0), 0), dus = (S.bonisDus || []).filter(b => b.t === S.me).reduce((a, b) => a + b.montant, 0);
    const suivant = r.filter(p => p.k.an > 1 || p.k.prol).reduce((a, p) => a + (p.k.an > 1 ? Contrats.coup(p) : p.k.prol.sal), 0) + somme(f => f.an > 1);
    const cle = ([n, v]) => `<li><span class="g">${n}</span><b>${v}</b></li>`, tuile = (n, v) => `<div><small>${n}</small><b>${v}</b></div>`;
    const pc = Math.min(100, masse / plaf * 100), an = saison(1), libre1 = Contrats.plafond(S.yr + 1, S) - suivant;
    // Un poste à zéro n'apprend rien : il se replie, et ressort dès qu'il compte
    const postes = [['Allègement pour blessés à long terme', al], ['Salaires retenus à payer', somme(f => f.lib.startsWith('Salaire retenu'))], ['Rachats et autres frais', somme(f => !f.lib.startsWith('Salaire retenu'))], ['Bonis de performance possibles', bonis], ['Bonis à payer l’an prochain', dus]];
    const zero = postes.filter(x => !x[1]), dit = x => cle([x[0], M$(x[1])]);
    return `<div class="plaf21"><small>${esp < 0 ? 'Tu dépasses le plafond de' : 'Espace sous le plafond'}</small><b class="${esp < 0 ? 'neg' : ''}">${M$(Math.abs(esp))}</b><div class="jauge" role="img" aria-label="${M$(masse)} sur ${M$(plaf)}"><i class="${esp < 0 ? 'trop' : ''}" style="width:${pc}%"></i></div><p><span>Masse : ${M$(masse)}</span><span>Plafond : ${M$(plaf)}</span></p></div>
    <div class="fins21"><section><div class="tuiles21">${tuile('Équipe', `${Contrats.places(S, S.me)} / ${Contrats.MAX_EFFECTIF}`)}${tuile('Club-école', `${ecole.length} / ${Ferme.MAX}`)}${tuile('Retenues libres', `${3 - retenues} / 3`)}</div></section>
    <section><ul class="ls">${cle([`Déjà engagé pour ${an}`, M$(suivant)])}${cle([`Espace en ${an}`, `<span class="${libre1 < 0 ? 'neg' : ''}">${M$(libre1)}</span>`])}${postes.filter(x => x[1]).map(dit).join('')}</ul>
    ${zero.length ? `<details class="zeros21"><summary>${zero.length > 1 ? `${zero.length} autres postes, tous à zéro` : '1 autre poste, à zéro'}</summary><ul class="ls">${zero.map(dit).join('')}</ul></details>` : ''}</section></div>
    <div class="row" style="margin-top:14px"><button class="btn alt" data-a="voirctr:suite">Voir tes contrats</button></div>`;
  }
  function grilleChoix(t = S.me) {
    const annees = [...new Set(S.choix.map(c => c.an))].sort((a, b) => a - b).slice(0, 3), rondes = Array.from({ length: Repechage.RONDES }, (_, i) => i + 1);
    const cellule = (an, ronde) => {
      const miens = S.choix.filter(c => c.an === an && c.ronde === ronde && c.t === t), parti = !miens.some(c => c.orig === t && !c.comp);
      return `<td>${parti ? '<span class="vide" role="img" aria-label="Choix échangé" title="Choix échangé"></span>' : ''}${miens.map(c => `<span role="img" aria-label="${esc(T(c.orig).city)}" title="${esc(T(c.orig).city)}">${crest(T(c.orig), 26)}</span>`).join('')}</td>`;
    };
    return `<h2>Choix au repêchage</h2><div class="scroll"><table class="grille choix9"><tr><th>Année</th>${rondes.map(n => `<th>R${n}</th>`).join('')}</tr>${annees.map(an => `<tr><td><b>${2026 + an}</b></td>${rondes.map(n => cellule(an, n)).join('')}</tr>`).join('')}</table></div><p class="mut"><span class="vide petit"></span> Choix échangé. Un écusson d’une autre équipe indique un choix obtenu d’elle.</p>`;
  }
  function projection() {
    const n = 5, idx = Array.from({ length: n }, (_, i) => i);
    const montant = (p, i) => i < p.k.an ? Contrats.coup(p) : p.k.prol && i < p.k.an + p.k.prol.an ? p.k.prol.sal : null;
    const fin_ = (p, i) => i === p.k.an + (p.k.prol?.an || 0) ? (p.age + i >= 27 || (p.sais || 0) + i >= 7 ? 'UFA' : 'RFA') : '';
    const r = E.roster(S, S.me).sort((a, b) => Contrats.coup(b) - Contrats.coup(a)), frais = Contrats.frais(S, S.me);
    const total = idx.map(i => r.reduce((a, p) => a + (montant(p, i) || 0), 0) + frais.filter(f => f.an > i).reduce((a, f) => a + f.montant, 0));
    const court = v => (v / 1000).toFixed(v % 100 ? 2 : 1).replace('.', ',');
    const groupes = [['F', 'Attaquants'], ['D', 'Défenseurs'], ['G', 'Gardiens']];
    const an2 = i => `${String(25 + S.yr + i).slice(-2)}-${String(26 + S.yr + i).slice(-2)}`, bas = (nom, l, neg) => `<tr class="total"><td>${nom}</td>${l.map((v, i) => `<td class="${neg && neg(i) ? 'neg' : ''}">${v}</td>`).join('')}</tr>`;
    if (!large.matches) return `<h2>Perspective du plafond</h2><p class="mut">En millions. UFA : libre d’aller où il veut. RFA : tu gardes un droit sur lui. ≈ : plafond estimé.</p>${groupes.map(([c, nom], n0) => `<table class="plaf23"><tr><th>${nom}</th>${idx.map(i => `<th>${an2(i)}</th>`).join('')}</tr>${r.filter(p => E.cat(p) === c).map(p => `<tr><td>${lk(p, esc(p.l))}<small>${p.p} · ${p.age} ans</small></td>${idx.map(i => { const v = montant(p, i), f = fin_(p, i); return `<td>${v !== null ? `<i>${court(v)}</i>` : f ? `<b class="${f}">${f}</b>` : ''}</td>`; }).join('')}</tr>`).join('')}</table>`).join('')}
    <table class="plaf23 bilan23"><tr><th>Total</th>${idx.map(i => `<th>${an2(i)}</th>`).join('')}</tr>${bas('Engagé', total.map(court))}${bas('Plafond', idx.map(i => Contrats.connu(S.yr + i, S) ? court(Contrats.plafond(S.yr + i, S)) : `≈${Math.round(Contrats.plafond(S.yr + i, S) / 1000)}`))}${bas('Espace', total.map((v, i) => court(Contrats.plafond(S.yr + i, S) - v)), i => Contrats.plafond(S.yr + i, S) < total[i])}</table>`;
    return `<h2>Perspective du plafond</h2><p class="mut">En millions. UFA : autonome sans restriction. RFA : avec restriction. ≈ : plafond estimé, la ligue l’annonce à la fin de la saison précédente.</p><div class="scroll stats"><table><tr><th>Joueur</th><th>Âge</th>${idx.map(i => `<th>${saison(i)}</th>`).join('')}</tr>${groupes.map(([c, nom]) => `<tr class="grp"><td colspan="${n + 2}">${nom}</td></tr>` + r.filter(p => E.cat(p) === c).map(p => `<tr><td>${lk(p)}</td><td>${p.age}</td>${idx.map(i => { const v = montant(p, i), f = fin_(p, i); return `<td>${v !== null ? court(v) : f ? `<span class="statut ${f}">${f}</span>` : ''}</td>`; }).join('')}</tr>`).join('')).join('')}
    <tr class="total"><td>Engagé</td><td></td>${total.map(v => `<td>${court(v)}</td>`).join('')}</tr><tr class="total"><td>Plafond</td><td></td>${idx.map(i => `<td>${Contrats.connu(S.yr + i, S) ? '' : '≈ '}${court(Contrats.plafond(S.yr + i, S))}</td>`).join('')}</tr><tr class="total"><td>Espace</td><td></td>${total.map((v, i) => `<td class="${Contrats.plafond(S.yr + i, S) < v ? 'neg' : ''}">${court(Contrats.plafond(S.yr + i, S) - v)}</td>`).join('')}</tr></table></div>`;
  }

  /* ---------- Nouvelles ---------- */
  const nonLus = () => (S.art || []).filter(a => !a.lu).length;
  // La pastille ne compte que la presse qui parle de ton club
  const autonome = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
  let aideIcone = '';
  function reg() {
    const icone = autonome() ? '<p>War Room est installé : il s’ouvre en plein écran, sans la barre du navigateur.</p>'
      : `<p>Avec une icône, War Room s’ouvre en plein écran, sans la barre du navigateur, et marche sans réseau.</p>${invite ? '<p><button class="btn" data-a="installer">Ajouter à l’écran d’accueil</button></p>'
      : surApple() ? etapesApple() + '<p class="mut">Sur iPhone, l’icône garde sa propre sauvegarde : connecte ta sauvegarde en ligne avant, pour retrouver ta partie.</p>'
      : '<p>Dans Chrome : menu <b>⋮</b> en bas ou en haut, puis <b>Ajouter à l’écran d’accueil</b> et <b>Installer</b>.</p><p class="mut">Si le menu dit plutôt <b>Ouvrir War Room</b>, c’est déjà fait : utilise l’icône.</p>'}`;
    aideIcone = icone;
    const seg = (a, noms, k) => `<div class="sg9">${noms.map((n, v) => `<button data-a="${a}:${v}" aria-pressed="${v === k}">${n}</button>`).join('')}</div>`;
    const choix = (t, d, x) => `<div class="rc9"><b>${t}</b><small>${d}</small>${x}</div>`;
    const rang = (t, d, a, mot, plus = '') => `<div class="rl9 ${plus}"><span><b>${t}</b><small>${d}</small></span>${a ? `<button data-a="${a}">${mot}</button>` : mot || ''}</div>`;
    const groupe = (t, l) => { const x = l.filter(Boolean).join(''); return x ? `<section><h2>${t}</h2><div class="rg9">${x}</div></section>` : ''; };
    const dose = Chronique.dose(S), bles = S.blessures ?? 1, adj = Gestion.adjointActif(S);
    const nv = Niveaux.niveau(S), cle = { match: 1, partie: 1, gestion: !lg, compte: 1, appli: 1 }[sub.reg] ? sub.reg : 'match';
    // Un choix entre deux : un interrupteur, sur une seule ligne
    const inter = (t, d, on, a) => rang(t, d, '', `<button class="it9" role="switch" aria-checked="${!!on}" aria-label="${t}" data-a="${a}"></button>`);
    const onglets = subs('reg', [['match', 'Match'], ['partie', 'Règles'], ...(lg ? [] : [['gestion', 'Gestion']]), ['compte', 'Compte'], ['appli', 'Appli']]).replace('class="sub"', 'class="sub cinq65"');
    const pages = {
      match: () => `${groupe('Pendant le match', [
      choix('Match animé', ['Le match se déroule sans animation.', 'Chaque but se joue sur la glace.', 'En vitesse Normal, tout le match se joue sur la glace.'][animations()], seg('animations', ANIMS, animations())),
      inter('Klaxon des buts', 'Il sonne quand le club local marque.', klaxonOn(), 'klaxon60'),
      rang('Articles après un match', S.nopop ? 'Ils t’attendent dans Nouvelles' : 'Ils s’ouvrent tout seuls', '', `<button class="it9" role="switch" aria-checked="${!S.nopop}" aria-label="Ouvrir les articles après un match" data-a="popups"></button>`)])}`,
      partie: () => `${groupe('Ta partie', [
      choix('Histoires et imprévus', `Entrevues, vestiaire, appels et transactions : ${['moins souvent', 'un rythme normal', 'plus souvent'][dose]}.`, seg('dose', Chronique.DOSES, dose)),
      ...(lg ? [] : DIFF.map(([k, t, mots]) => choix(t, mots[E.difficulte(S, k)], seg(`diff${k}`, E.NIVEAUX_DIFF, E.difficulte(S, k))))),
      lg ? '' : choix('Finances du club', S.fveut ? `Le mode ${Finances.MODES[S.fveut]} commence la saison prochaine.` : MOT49[Finances.mode(S)], seg('fin49', Finances.MODES, S.fveut || Finances.mode(S))),
      choix('Blessures', ['Moins de blessés que dans la réalité.', 'Environ deux ou trois blessés par club.', 'Plus de blessés que dans la réalité.'][bles], seg('bles', Chronique.DOSES, bles)),
      `<p class="mut">${lg ? 'Dans la ligue à deux, ces réglages valent pour les deux DG.' : 'Les changements s’appliquent à partir des prochains matchs.'}</p>`])}`,
      gestion: () => `${groupe('Ce que tu gères', [
      choix('Niveau de gestion', 'Les trios, les échanges et les contrats restent toujours à toi.', seg('niveau60', Niveaux.NIVEAUX, nv)),
      '<p class="mut">Allumé : tu t’en occupes. Éteint : ton adjoint s’en charge.</p>',
      ...Niveaux.VOLETS.map(([k, n, d]) => { const oui = Niveaux.delegue(S, k); return inter(n, oui ? 'Ton adjoint s’en occupe. Tu ne reçois plus ces courriels.' : d, !oui, `volet60:${k}:${oui ? 0 : 1}`); }),
      inter('Remplacer les blessés', adj ? 'Ton adjoint s’en occupe chaque jour. La liste à long terme reste ta décision.' : 'Tu remplaces toi-même chaque blessé.', !adj, `adj:${adj ? 0 : 1}`)])}`,
      compte: () => `${groupe('Sauvegarde', [
      !Nuage.actif() ? '' : compte ? rang(compte.mdp ? 'Compte' : 'Compte Google', esc(compte.courriel), 'deconnecter', 'Se déconnecter') : rang('Compte Google', 'Retrouve ta partie sur tous tes appareils', 'connecter', `${LOGO_G}Se connecter`),
      !Nuage.actif() || compte ? '' : rang('Compte par courriel', 'Pas besoin de compte Google', 'courriel', 'Créer un compte'),
      compte?.mdp && !compte.verifie ? rang('Confirme ton courriel', 'Utile si tu oublies ton mot de passe', 'confirmer50', 'Renvoyer le lien') : '',
      rang('Ta partie', `<span id="st">${stat}</span>`),
      lg ? '' : rang('Copies de secours', 'Gardées toutes seules après chaque journée', 'secours', 'Voir ›'),
      lg ? '' : rang('Télécharger une copie', 'Un fichier, si ton navigateur efface tes données', 'exporter', 'Télécharger'),
      lg ? '' : rang('Restaurer une copie', 'Reprendre à partir d’un fichier', 'importer', 'Choisir')])}
    ${groupe('Ligue à deux', !LIGUE_OUVERTE && !lg ? [rang('Jouer contre un ami', 'Deux DG dans la même ligue', '', BIENTOT)] : !Nuage.actif() || !compte ? [] : lg ? [rang(`Code ${esc(lg.code)}`, 'Ta partie solo t’attend', 'lgsortir', 'Revenir au solo')] : [rang('Créer une ligue', 'Joue contre un ami dans la même ligue', 'lgcreer', 'Créer'), rang('Rejoindre un ami', 'Avec le code de sa ligue', 'lgcode', 'Entrer le code')])}
${groupe('Recommencer', [
      rang('Nouvelle ligue', 'Efface ta partie actuelle', 'reset', 'Effacer', 'dan9'),
      compte ? rang('Mon compte', 'Efface ta sauvegarde en ligne et ton compte', 'effacer', 'Effacer', 'dan9') : ''])}`,
      appli: () => `${groupe('Affichage', [
      choix('Langue · Language', 'Le jeu se recharge, ta partie reste la même.', `<div class="sg9">${LANGUES.map(([k, n]) => `<button lang="${k}" data-a="langue:${k}" aria-pressed="${(k === 'en') === ANGLAIS}">${n}</button>`).join('')}</div>`),
      choix('Bureau sur téléphone', nouveauTel() ? 'L’essentiel sur un écran.' : 'L’ancienne présentation.', `<div class="sg9">${[['nouveau', 'Nouveau'], ['classique', 'Classique']].map(([k, n]) => `<button data-a="tel8:${k}" aria-pressed="${nouveauTel() === (k === 'nouveau')}">${n}</button>`).join('')}</div>`),
      lg ? '' : rang('Tes premiers pas', S.pas ? 'Le guide est ouvert dans ton Bureau' : 'Six étapes pour découvrir le jeu', 'pas:revoir', S.pas ? 'Recommencer' : 'Revoir')])}
    ${groupe('L’application', [
      autonome() ? rang('Installée', 'Plein écran, et marche sans réseau') : rang('Installer sur le téléphone', 'Plein écran, et marche sans réseau', invite ? 'installer' : 'aideinst', invite ? 'Installer' : 'Comment ›'),
      rang('Nouveautés', `Version ${VERSION}`, 'nouveautes', 'Voir ›'),
      rang('Signaler un problème', 'Un bogue, une idée, quelque chose de pas clair', 'signaler', 'Écrire ›'),
      rang('Confidentialité', 'Ce qui est conservé', '', '<a href="confidentialite.html" target="_blank" rel="noopener">Lire ›</a>')])}` };
    return `${onglets}<div class="regl9">${pages[cle]()}</div>`;
  }
  const nonLusClub = () => (S.art || []).filter(a => !a.lu && (a.joueurs?.some(x => x[1] === S.me) || [a.titre, ...(a.corps || [])].join(' ').includes(S.teams[S.me].nick))).length;
  // Un article sur mon club porte mes couleurs ; ailleurs, celles du club dont on parle, sinon du gris
  const couleurArt = a => rubrique(a) === 'club' ? '' : `style="--c1:${T(a.joueurs?.find(x => S.teams[x[1]])?.[1]).c1}"`;
  const carte = a => `<button class="art ${a.lu ? '' : 'neuf'}" ${couleurArt(a)} data-a="art:${a.id}"><span class="genre">${esc(a.genre)}</span><b>${esc(a.titre)}</b><small>${esc(a.by)}, ${esc(a.media)} · ${day(dateArt(a))}</small></button>`;
  // Un match a sa vraie date : les articles d'avant la 3.21 portaient celle du match suivant
  const dateArt = a => a.ref?.[0] === 's' && S.res[a.ref[1]] ? (S.ph === 'season' ? S.d - E.jourDe(S.r) : 0) + E.jourDe(a.ref[1]) : a.d;
  // Le dernier match (ou la nouvelle du jour) en manchette, le reste en rangées courtes
  const boiteDe = a => !a.ref ? null : a.ref[0] === 's' ? S.res[a.ref[1]]?.find(b => b.h === a.ref[2]) : S.po?.flat()[a.ref[1]]?.g[a.ref[2]];
  const scoreDe = a => { const b = boiteDe(a); if (!b || (b.h !== S.me && b.a !== S.me)) return null; const k = b.h === S.me ? 0 : 1; return { moi: b.s[k], eux: b.s[1 - k], adv: T(k ? b.h : b.a), route: k === 1 }; };
  const titre21n = a => esc(a.titre).replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
  const une21 = a => { const m = scoreDe(a), mot = a.corps?.[0] || '', chapo = mot.length > 150 ? (mot.match(/^.{20,}?[.!?](?=\s|$)/) || [''])[0] : mot; return `<button class="une21 ${a.lu ? '' : 'neuf'}" ${couleurArt(a)} data-a="art:${a.id}">${m ? `<span class="pt21">${crest(me(), 44)}<i>${esc(me().ab)}</i><strong>${m.moi} - ${m.eux}</strong><i>${esc(m.adv.ab)}</i>${crest(m.adv, 44)}</span>` : `<span class="genre">${esc(a.genre)}</span>`}<b>${titre21n(a)}</b>${chapo ? `<span class="chapo21">${esc(chapo)}</span>` : ''}<small>${m ? 'Match du ' : ''}${day(dateArt(a))} · ${esc(a.by)}, ${esc(a.media)}</small></button>`; };
  const ligne21 = a => { const m = scoreDe(a); return `<button class="ln21 ${a.lu ? '' : 'neuf'}" ${couleurArt(a)} data-a="art:${a.id}"><i class="${m ? (m.moi > m.eux ? 'V' : 'D') : ''}">${m ? `${m.moi} - ${m.eux}` : day(dateArt(a))}</i><span><b>${titre21n(a)}</b><small>${m ? `${day(dateArt(a))} · ${m.route ? 'à' : 'contre'} ${esc(m.adv.city)}` : esc(a.genre)}</small></span></button>`; };
  // Les nouvelles en volets : une courte page chacun plutôt qu'une longue liste
  const RUBRIQUES = { club: ['Match', 'Vestiaire', 'Propriétaire', 'Direction', 'Infirmerie', 'Conférence de presse'], ech: ['Transaction', 'Rumeur', 'Date limite'] };
  // Un dossier sur mes joueurs ou ma ville va sous « Mon club », pas sous « La ligue »
  const chezMoi = a => a.joueurs?.[0]?.[1] === S.me || String(a.titre || '').includes(S.teams[S.me].city);
  const rubrique = a => Object.keys(RUBRIQUES).find(k => RUBRIQUES[k].includes(a.genre)) || (chezMoi(a) ? 'club' : 'ligue');
  const listeNouv = a => { const u = a.find(scoreDe) || a[0]; return une21(u) + a.filter(x => x !== u).map(ligne21).join(''); };
  function nouv() {
    const tous = S.art || [], ici = sub.nouv, a = tous.filter(x => rubrique(x) === ici);
    const neufs = k => { const n = tous.filter(x => !x.lu && rubrique(x) === k).length; return n ? POINT : ''; };
    const onglets = subs('nouv', [['club', `Mon club${neufs('club')}`], ['ech', `Échanges${neufs('ech')}`], ['ligue', `La ligue${neufs('ligue')}`], ['fil', 'Réseaux']]);
    const posts = (S.fil || []).slice(0, 5);
    const social = posts.length ? `<h2>Fil social</h2><ul class="fil-fans">${posts.map(x => `<li><p class="qui"><b>${esc(x.qui)}</b> <span class="mut">@${esc(x.compte)} · ${x.yr === S.yr ? day(x.d, { day: 'numeric', month: 'short' }) : 'saison passée'}</span></p><p>${esc(x.texte)}</p><p class="mut">♥ ${x.jaime}${x.joueur != null ? ` · ${lk(P(x.joueur))}` : ''}</p>${x.suite ? `<p class="rep">Ta réponse : ${esc(x.repondu.toLowerCase())}. ${esc(x.suite)}</p>` : `<details class="repondre"><summary>Répondre</summary><div class="row">${Chronique.RIPOSTES.map((c, n) => `<button class="btn alt" data-a="fil:${x.id}:${n}">${c}</button>`).join('')}</div></details>`}</li>`).join('')}</ul>` : '';
    return ici === 'fil' ? onglets + (social || '<p>Rien sur les réseaux pour le moment.</p>') : `${onglets}${a.length ? listeNouv(a) : `<p>${tous.length ? 'Rien dans ce volet.' : 'La presse attend ton premier match.'}</p>`}
    <div class="row" style="margin-top:16px">${nonLus() ? '<button class="btn alt" data-a="toutlu">Tout marquer comme lu</button>' : ''}</div>`;
  }
  let file = [];
  // Dans un article, chaque joueur nommé ouvre sa fiche et porte l'abréviation de son équipe.
  // Pas de recherche arrière (?<!…) : Safari ne la connaît que depuis iOS 16.4
  function lier(a) {
    const liste = a.joueurs || News.nommes(S, a.corps.join(' ')), cibles = new Map();
    for (const [i, t] of liste) cibles.set(esc(full(P(i))), [i, t]);
    for (const [i] of liste) if (!cibles.has(esc(P(i).l))) cibles.set(esc(P(i).l), [i, null]);
    if (!cibles.size) return a.corps.map(esc);
    const re = new RegExp(`(^|[^\\p{L}-])(${[...cibles.keys()].sort((x, y) => y.length - x.length).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}-])`, 'gu');
    return a.corps.map(c => esc(c).replace(re, (_, av, x) => { const [i, t] = cibles.get(x); return `${av}<button class="lk" data-a="player:${i}">${x}</button>${t === null ? '' : ` (${esc(T(t).ab)})`}`; }));
  }
  // Le palmarès refait : rang d'aujourd'hui, joueur, rang d'origine
  function repechageRevu(r) {
    const rg = n => n === 1 ? '1er' : `${n}e`, eq = t => t === null ? 'sans club' : esc(T(t).city), nomP = i => lk(P(i), nm(P(i)));
    return `<h2>Le nouveau palmarès</h2><ul class="rr9">${r.top.map(([n, i, de, cote, t]) => `<li class="${de >= n * 2 && de - n >= 4 ? 'h' : ''}${P(i).rep?.t === r.moi ? ' m' : ''}"><i>${n}</i><div><b>${nomP(i)}</b><small>${P(i).p} · ${eq(t)} · cote ${cote}</small></div><em>Était ${rg(de)}</em></li>`).join('')}</ul>
    <h2>Tes choix</h2>${r.note === null ? '<p>Tu n’avais aucun choix encore actif à ce repêchage.</p>' : `${r.vol ? encadre9('V', `Ton meilleur coup : ${nm(P(r.vol[1]))}`, `Choisi ${rg(r.vol[2])}, il serait ${rg(r.vol[0])} aujourd’hui.`) : ''}${r.rate ? encadre9('D', `À oublier : ${nm(P(r.rate[1]))}`, `Choisi ${rg(r.rate[2])}, il serait ${rg(r.rate[0])} aujourd’hui, avec une cote de ${r.rate[3]}.`) : ''}<p class="note17">Note de ton repêchage : <b>${r.note}</b></p>`}`;
  }
  function article(id) {
    const a = S.art.find(a => a.id === id); if (!a) return;
    a.lu = true; file = file.filter(x => x !== 'art:' + id); save(); draw();
    fenetre(esc(a.media), `<article class="texte"><span class="genre">${esc(a.genre)}</span><h2>${esc(a.titre)}</h2><p class="mut">Par ${esc(a.by)} · ${day(dateArt(a), { day: 'numeric', month: 'long' })}</p>${lier(a).map(p => `<p>${p}</p>`).join('')}${a.revu ? repechageRevu(a.revu) : ''}</article>
    <div class="row">${a.ref ? `<button class="btn alt" data-a="box:${a.ref[0]}:${a.ref[1]}:${a.ref[2]}">Voir le sommaire</button>` : ''}<button class="btn" data-a="${file[0] || 'close'}">${file.length ? (file[0].startsWith('offre') ? 'Suivant : une offre pour toi' : 'Article suivant') : 'Fermer'}</button></div>`);
  }
  // Après une simulation : le dernier compte rendu, puis la dernière nouvelle entre les matchs
  const montrer = x => { const [f, id] = x.split(':'); (f === 'etoiles' ? voirEtoiles : f === 'maj' ? majeurs : f === 'art' ? article : voirOffre)(+id); };
  // Fenêtre d'après-match : blessures, expulsions et suspensions de mon club
  // Le bilan de l'équipe médicale, façon communiqué
  function bilanBlessure(e) {
    // Les parties d'avant ont pu garder un bilan en texte : on le reconstruit du joueur
    const p = P(e.i), { w = p.iw || 'Blessure à l’entraînement', d = p.inj || 7, per, t } = typeof e.bilan === 'object' ? e.bilan : {}, semaines = d < 7 ? 'Au jour le jour' : `${Math.max(1, Math.floor(d * .85 / 7))} à ${Math.ceil(d * 1.15 / 7)} semaines`;
    const gravite = d < 10 ? 'Mineure' : d < 28 ? 'Modérée' : d < 90 ? 'Sérieuse' : 'Grave';
    const soins = w.includes('opéré') || w.includes('réparation') || w.includes('ablation') ? 'Intervention chirurgicale puis réadaptation' : w.includes('commotion') ? 'Protocole des commotions : repos, puis reprise par étapes' : w.includes('fractur') ? 'Immobilisation, imagerie de contrôle' : 'Physiothérapie et réévaluation quotidienne';
    const releve = S.P.filter(x => !x.inj && !x.sus && x.i !== p.i && E.cat(x) === E.cat(p) && ((x.t === S.me && ![...me().L.F.flat(), ...me().L.D.flat(), me().L.G[0]].includes(x.i)) || (x.t === -4 && x.ferme === S.me))).sort((a, b) => E.ovr(b) - E.ovr(a))[0];
    const moment = per === undefined ? '' : `${per > 3 ? 'En prolongation' : `${per === 1 ? '1re' : per + 'e'} période`}, ${mmss(Math.max(0, (per <= 3 ? 1200 : 300) - t))} à faire`;
    const ligne = (n, v) => v ? `<div><dt>${n}</dt><dd>${v}</dd></div>` : '';
    return `<article class="bilan"><header><small>Bilan de blessure · équipe médicale</small><p>${lk(p, full(p))} <span>n° ${p.n} · ${PN[p.p]} · ${p.age} ans</span></p></header>
      <p class="diag">${esc(w[0].toUpperCase() + w.slice(1))}</p>
      <div class="absence"><b>${semaines}</b><span>absence prévue · retour vers le ${day(e.d + d, { day: 'numeric', month: 'long' })}</span></div>
      <dl>${ligne('Gravité', `<span class="g${gravite[0]}">${gravite}</span>`)}${ligne('Survenue', moment)}${ligne('Traitement', soins)}${ligne('Relève suggérée', releve ? `${lk(releve)} (cote ${E.ovr(releve)}${releve.t === -4 ? ', à rappeler' : ''})` : 'Personne de disponible')}${ligne('Plafond', d >= Contrats.LTIR_JOURS ? `Admissible à la liste des blessés à long terme : ${M$(Contrats.coup(p))}` : '')}</dl></article>`;
  }
  function majeurs() {
    const l = (S.majeurs || []).filter(e => !e.discret);
    S.majeurs = []; save(); if (!l.length) return;
    file = file.filter(x => x !== 'maj:0');
    fenetre('Après le match', l.map(e => e.bilan ? bilanBlessure(e) : `<div class="majeur"><small>${e.genre}</small><p>${lk(P(e.i), full(P(e.i)))}</p><p>${esc(e.texte)}</p></div>`).join('') + `<div class="acts"><button class="btn" data-a="${file[0] || 'close'}">${file.length ? 'Suivant' : 'Compris'}</button></div>`);
  }
  function annoncer(depuis, o) {
    if (S.nopop) return;
    const neufs = (S.art || []).filter(a => a.id > depuis), m = neufs.find(a => a.ref), autre = neufs.find(a => !a.ref);
    file = [m, autre].filter(Boolean).map(a => 'art:' + a.id);
    if (S.majeurs?.some(e => !e.discret)) file.unshift('maj:0');
    if (o) file.unshift('offre:' + o.id); // une offre pour moi passe avant les nouvelles des autres
    if (S.ph === 'season' && S.etoiles?.an === S.yr && S.vuPause !== S.yr) file.unshift('etoiles:0');
    if (file.length) montrer(file[0]);
  }

  /* ---------- Fenêtres ---------- */
  // Le « ? » : une explication par-dessus l'écran, sans quitter ce qu'on faisait
  const aide28 = (k, n) => `<button class="q28" data-a="aide:${k}" aria-label="Aide : ${n}">?</button>`;
  const AIDES = {
    eff: ['Pro et club-école', () => `<p>Pour descendre un joueur, ${large.matches ? 'utilise le bouton « Descendre »' : 'touche son nom, puis « Contrat »'}.</p><p>Descendre un joueur l’expose au ballottage : un autre club peut le prendre. Ceux en vert descendent sans risque.</p><p>Un blessé de ${Contrats.IR_JOURS} jours et plus libère sa place dans les ${Contrats.MAX_EFFECTIF}.</p>`],
    bles: ['Joueurs blessés', () => `<dl><dt>Moins de ${Contrats.IR_JOURS} jours</dt><dd>Le joueur garde sa place dans les ${Contrats.MAX_EFFECTIF}.</dd><dt>${Contrats.IR_JOURS} jours et plus</dt><dd>Sa place est libre, mais son salaire compte.</dd><dt>Libérer son salaire</dt><dd>Le joueur va sur la liste des blessés à long terme. Une partie de son salaire se libère : au plus ${M$(Contrats.moyen(S))}, le salaire moyen de la ligue.</dd><dt>Absent pour toute la saison et les séries</dt><dd>Il libère tout son salaire, mais il revient seulement au prochain camp.</dd></dl>`],
    bloc: ['Le bloc d’échange', () => `<dl><dt>Annoncer</dt><dd>Toute la ligue l’apprend et les offres arrivent au fil des jours. Le joueur n’aime pas ça. Au plus ${Trade.MAX_BLOC} joueurs.</dd><dt>Sonder les clubs</dt><dd>Les clubs répondent tout de suite, sans que ça se sache.</dd><dt>Tes choix</dt><dd>Touche un choix pour l’annoncer disponible.</dd></dl>`],
    bal: ['Le ballottage', () => `<p>Réclame un joueur avant la prochaine journée de matchs. La priorité va au club le moins bien classé. Avant le 1er novembre, c’est le classement de la saison passée qui compte.</p><p>Si personne n’en veut après ${Gestion.DUREE} jours, il descend au club-école.</p>`],
    ctr: ['Les termes d’un contrat', () => `<h4>Les clauses</h4><dl><dt>NTC · non-échange</dt><dd>Il refuse d’aller dans un club moins bien classé que le sien. Avant le premier match de la saison, il refuse tout échange.</dd><dt>M-NTC · non-échange limitée</dt><dd>Il refuse seulement les 3 clubs de sa liste.</dd><dt>NMC · non-mouvement</dt><dd>Comme NTC, et tu ne peux pas le descendre au club-école.</dd></dl><p>Tu peux lui demander de lever sa clause, à partir de sa fiche.</p><h4>La fin du contrat</h4><dl><dt>UFA · sans restriction</dt><dd>Il signe où il veut.</dd><dt>RFA · avec restriction</dt><dd>Tu gardes un droit sur lui.</dd></dl><h4>Le type</h4><dl><dt>2 volets</dt><dd>Son salaire baisse quand il joue au club-école.</dd><dt>Entrée</dt><dd>Le premier contrat d’un jeune joueur.</dd></dl>`],
  };
  function ouvrirAide(k) {
    let d = $('aide28');
    if (!d) { d = document.createElement('dialog'); d.id = 'aide28'; document.body.append(d); d.addEventListener('click', e => { if (e.target === d || e.target.closest('.x')) { e.stopPropagation(); d.close(); } }); }
    d.innerHTML = `<div class="dh"><h3>${AIDES[k][0]}</h3><button class="x" aria-label="Fermer">×</button></div><div class="db">${AIDES[k][1]()}</div>`;
    if (!d.open) d.showModal(); d.scrollTop = 0;
  }
  function fenetre(title, body) { dlg.classList.remove('large', 'tel9', 'salle9', 'pers34'); delete dlg.dataset.tri; delete dlg.dataset.neg; delete dlg.dataset.feu; dlg.innerHTML = `<div class="dh"><h3>${title}</h3><button class="x" data-a="close" aria-label="Fermer">×</button></div><div class="db">${body}</div>`; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
  // Tête de fiche : le club en fond, puis qui est le joueur
  function identite(p) {
    const g = p.p === 'G', zone = p.t === -3 && p.region !== undefined ? ZONES[p.region] : null, t = p.t >= 0 ? T(p.t) : p.t === -4 ? T(p.ferme) : null, c1 = t ? t.c1 : zone ? zone[1] : '#3b4656', ab = t ? t.ab : zone ? zone[0] : 'AL';
    const [pi, po] = Salle.profil(p).taille.split('-'), club = p.t >= 0 ? `${esc(t.city)} ${esc(t.nick)}` : p.t === -4 ? esc(Ferme.nomClub(S, p.ferme)) : p.t === -2 ? 'Retraité' : p.t === -3 ? `Espoir · ${esc(Salle.profil(p).club)}` : 'Agent libre';
    const c = (n, v) => `<div><small>${n}</small><b>${v}</b></div>`;
    return `<section class="affiche fiche-j" style="--a:${c1};--b:${c1}" data-b1="${esc(ab)}"><small>${club}</small><strong>${full(p)}</strong><span>${E.pos2(p) ? poste52(p) : PN[p.p]}${p.r ? `, ${esc(p.r.toLowerCase())}` : ''}</span></section>
    ${p.frere !== undefined && S.P[p.frere]?.l === p.l ? `<p class="mut">Frère de ${lk(P(p.frere), full(P(p.frere)))}${P(p.frere).t >= 0 ? ` (${esc(T(P(p.frere).t).city)})` : ''}.</p>` : ''}<div class="identite">${c('Nationalité', p.pays ? E.PAYS[p.pays] : '—')}${c('Âge', `${p.age} ans`)}${c('Grandeur', `${pi} pi ${po} po`)}${c('Poids', `${Salle.profil(p).poids} lb`)}${c(g ? 'Attrape' : 'Tire', p.h === 'G' ? 'Gauche' : 'Droite')}${c('Numéro', p.n)}${repeche22(p)}</div>`;
  }
  /* ---------- La fin de carrière : ce qui le retient, l'au revoir, le bilan de l'été ---------- */
  function avenir33(p, x) {
    const col = (l, t) => `<div><b>${t}</b>${l.length ? l.map(z => `<span>${esc(z)}</span>`).join('') : '<span class="mut">Rien de particulier</span>'}</div>`;
    return x.sur ? '' : `<div class="pen33"><div class="j" role="img" aria-label="Chances qu’il continue : environ ${x.x} %"><i style="left:${x.x}%"></i></div><small><span>Il arrête</span><span>Il continue</span></small></div><div class="bil33">${col(x.pour, 'Pour continuer')}${col(x.contre, 'Pour arrêter')}</div>`;
  }
  /* ---------- L'aperçu : ce qui sert à décider en haut, l'identité en bas ---------- */
  // Petits drapeaux dessinés : ceux en emoji ne s'affichent pas partout
  const DRAPEAUX = (() => {
    const r = (x, y, w, t, c) => `<rect x="${x}" y="${y}" width="${w}" height="${t}" fill="${c}"/>`, hz = (...c) => c.map((k, i) => r(0, i * 16 / c.length, 24, 16 / c.length, k)).join(''), vt = (...c) => c.map((k, i) => r(i * 24 / c.length, 0, 24 / c.length, 16, k)).join('');
    const croix = (f, c, d) => r(0, 0, 24, 16, f) + r(7, 0, 4, 16, c) + r(0, 6, 24, 4, c) + (d ? r(8, 0, 2, 16, d) + r(0, 7, 24, 2, d) : '');
    return { CAN: r(0, 0, 24, 16, '#fff') + r(0, 0, 6, 16, '#d52b1e') + r(18, 0, 6, 16, '#d52b1e') + '<path d="M12 2.6l1.1 2 1.3-.6-.4 2.6 1.5-1.2.4 1 1.6-.2-.7 1.5.8.5-2.7 2.2.3 1.1-2.8-.4v2.3h-.8v-2.3l-2.8.4.3-1.1-2.7-2.2.8-.5-.7-1.5 1.6.2.4-1L10 6.600l-.4-2.6 1.300.6z" fill="#d52b1e"/>',
      USA: [0, 1, 2, 3, 4, 5, 6].map(i => r(0, i * 16 / 7, 24, 16 / 7 + .05, i % 2 ? '#fff' : '#b22234')).join('') + r(0, 0, 10.5, 9.14, '#3c3b6e') + [[2, 2], [5.2, 2], [8.400, 2], [3.6, 4.5], [6.800, 4.5], [2, 7], [5.2, 7], [8.400, 7]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".7" fill="#fff"/>`).join(''),
      SWE: croix('#006aa7', '#fecc00'), FIN: croix('#fff', '#003580'), DEN: croix('#c8102e', '#fff'), NOR: croix('#ba0c2f', '#fff', '#00205b'),
      RUS: hz('#fff', '#0039a6', '#d52b1e'), GER: hz('#000', '#dd0000', '#ffce00'), AUT: hz('#ed2939', '#fff', '#ed2939'), FRA: vt('#0055a4', '#fff', '#ef4135'),
      LAT: r(0, 0, 24, 16, '#9e3039') + r(0, 6.4, 24, 3.2, '#fff'), CZE: hz('#fff', '#d7141a') + '<path d="M0 0l12 8-12 8z" fill="#11457e"/>', SUI: r(0, 0, 24, 16, '#da291c') + r(10.5, 3.500, 3, 9, '#fff') + r(7.5, 6.5, 9, 3, '#fff'),
      SVK: hz('#fff', '#0b4ea2', '#ee1c25') + '<path d="M4 3.500h7v5c0 2.500-1.700 3.700-3.500 4.600C5.700 12.200 4 11 4 8.500z" fill="#ee1c25" stroke="#fff" stroke-width=".8"/>' + r(7.05, 4.6, .9, 6, '#fff') + r(5.7, 5.7, 3.6, .8, '#fff') + r(5.300, 7.5, 4.4, .8, '#fff'),
      BLR: r(0, 0, 24, 10.700, '#ce1720') + r(0, 10.700, 24, 5.300, '#007c30') + r(0, 0, 2.6, 16, '#fff') + '<path d="M1.3 1l1 2-1 2-1-2zM1.300 6l1 2-1 2-1-2zM1.300 11l1 2-1 2-1-2z" fill="#ce1720"/>' };
  })();
  const drapeau = c => DRAPEAUX[c] ? `<svg class="drap34" viewBox="0 0 24 16" aria-hidden="true">${DRAPEAUX[c]}</svg>` : '';
  // Une rangée d'état : elle s'ouvre seulement s'il y a quelque chose de plus à lire
  const rangee34 = (k, nom, mot, sous, plus) => { const t = `<small>${nom}</small><b>${mot}${sous ? `<span>${sous}</span>` : ''}</b>`; return plus ? `<details style="--k:${k}"><summary>${t}</summary><div class="in">${plus}</div></details>` : `<div class="fixe34" style="--k:${k}">${t}</div>`; };
  function apercu34(p, etat) {
    const V = 'var(--ok)', O = 'var(--or)', R = 'var(--red)', l = [], c = (n, v) => `<div><small>${n}</small><b>${v}</b></div>`;
    const chiffres = [c('Cote', E.ovr(p)), c('Potentiel', pot9(p)), ...(p.t >= 0 && p.k?.an > 0 ? [c('Au plafond', M$(Contrats.coup(p))), c('Contrat', ans(p.k.an))] : [])];
    if (p.t !== -2) {
      const cond = `Condition ${Math.round(p.c)} %`;
      l.push(p.rt?.hors ? rangee34(R, 'Santé', 'Carrière terminée', esc(p.iw || ''), etat) : p.inj ? rangee34(R, 'Santé', `Blessé, ${E.duree(p.inj)}`, esc(p.iw || ''), '') : p.sus ? rangee34(R, 'Statut', `Suspendu, ${p.sus} match${p.sus > 1 ? 's' : ''}`, p.susp?.etat === 'appel' ? 'Appel en cours' : '', p.disc?.s?.[0] ? etat : '') : rangee34(p.c < 60 ? O : V, 'Santé', 'En santé', cond, ''));
      if (p.t === S.me) { const m = Math.round(Vestiaire.moral(p)), [mot, suite] = Vestiaire.portrait(p).split(' : '); l.push(rangee34(p.demande || m < 45 ? R : m < 70 ? O : V, 'Moral', Vestiaire.humeur(m), p.demande ? 'Il veut être échangé' : suite ? mot : '', blocMoral(p, m))); }
      if (!p.inj && !p.rt?.hors) {
        const f = p.gar ? (p.gar.v > 0 ? [V, 'En feu', 'Depuis quelques matchs'] : [R, 'En passage à vide', 'Depuis quelques matchs']) : p.fo > .9 ? [V, 'Séquence chaude', ''] : p.fo < -.9 ? [O, 'Dans un creux', ''] : [V, 'Normale', ''];
        l.push(rangee34(f[0], 'Forme', f[1], f[2], p.nt?.d?.length ? `<p class="cinq9"><span>Derniers matchs</span>${p.nt.d.map(n => note9(n)).join('')}</p>` : ''));
      }
      const x = Retraite.avenir(S, p); if (x) l.push(rangee34(x.sur ? R : x.x >= 65 ? V : x.x >= 45 ? O : R, 'Avenir', x.mot, x.sur ? '' : `Chances de continuer : ${x.x} %`, avenir33(p, x)));
    }
    const pr = Salle.profil(p), [pi, po] = pr.taille.split('-'), r = Parcours.repeche(S, p), li = (n, v) => `<li><span>${n}</span><b>${v}</b></li>`, fr = p.frere !== undefined && S.P[p.frere]?.l === p.l ? P(p.frere) : null;
    return `<div class="ch34 ${chiffres.length === 2 ? 'deux' : ''}">${chiffres.join('')}</div>${l.length ? `<div class="et34">${l.join('')}</div>` : ''}${p.t !== -2 && Potentiel.profil(p) ? blocPot(p) : ''}
      <h2>Portrait</h2><p class="portrait">${esc(Recits.portrait(S, p))}</p>${p.t === S.me ? chambre24(p) : ''}
      <h2>Identité</h2><ul class="id34">${li('Numéro', p.n)}${li('Taille', `${pi} pi ${po} po, ${pr.poids} lb`)}${li(p.p === 'G' ? 'Attrape' : 'Tire', p.h === 'G' ? 'De la gauche' : 'De la droite')}${li('Nationalité', p.pays ? `${drapeau(p.pays)}${E.PAYS[p.pays]}` : '—')}${r === undefined ? '' : li('Repêchage', r ? `${r.an}, ${nieme(r.rang)} au total, par ${esc(T(r.t).city)}` : 'Jamais repêché')}${fr ? li('Frère', `${lk(fr, full(fr))}${fr.t >= 0 ? `, ${esc(T(fr.t).city)}` : ''}`) : ''}</ul>${souvenir(p)}`;
  }
  function adieu33(i, poste) {
    const p = P(i), a = Retraite.adieux(S, p), offrir = Coulisses.aEmbaucher(S).some(z => z.i === i), t = (n, v) => `<div><small>${n}</small><b>${v}</b></div>`;
    fenetre('Fin de carrière', `<article class="texte"><h2>${esc(a.titre)}</h2></article><div class="til33 ${a.buts === null ? 'deux' : ''}">${t('Saisons', a.saisons)}${t('Matchs', a.matchs)}${a.buts === null ? '' : t('Buts', a.buts) + t('Points', a.pts)}</div>${a.depuis && a.buts !== null ? `<p class="mut">Buts et points depuis la saison ${a.depuis}.</p>` : ''}
      <p>${esc(a.texte)}</p><p class="scene9">« ${esc(a.mot)} »</p>
      <ul class="lst33">${a.best ? `<li><b>Sa plus belle saison</b><small>${a.best.b} buts et ${a.best.pts} points à ${esc(T(a.best.t).city)}, en ${a.best.an}</small></li>` : ''}<li><b>Et maintenant ?</b><small>${esc(a.suite)}</small></li></ul>
      ${offrir && poste ? `<h2>Lui offrir quel poste ?</h2><div class="duo33 haut"><button class="btn alt" data-a="embauche:${i}:coach">Entraîneur au club-école</button><button class="btn alt" data-a="embauche:${i}:depisteur">Dépisteur</button></div>` : `<div class="duo33"><button class="btn alt" data-a="${Retraite.bilanEte(S) ? 'retraites' : 'close'}">${Retraite.bilanEte(S) ? 'Retour' : 'Fermer'}</button>${offrir ? `<button class="btn" data-a="poste33:${i}">Offrir un poste</button>` : ''}</div>`}`);
  }
  function retraites33() {
    const x = Retraite.bilanEte(S); if (!x) return;
    const li = (c, n, s, e, a) => `<li style="--e:${c}">${a ? `<button class="lk" data-a="${a}">${esc(n)}</button>` : `<b>${esc(n)}</b>`}<small>${esc(s)}</small><em>${esc(e)}</em></li>`, bloc = (t, l) => l.length ? `<h2>${t}</h2><ul class="lst33">${l.join('')}</ul>` : '', pos = p => PN[p.p].toLowerCase();
    // Autour de la ligue : la rangée aux couleurs du club, comme au classement
    const club = (t, n, s, a) => `<li class="cl38" style="--h:${T(t).c1}" data-ab="${esc(T(t).ab)}">${crest(T(t), 38)}<div>${a ? `<button class="lk" data-a="${a}">${esc(n)}</button>` : `<b>${esc(n)}</b>`}<small>${esc(s)}</small></div><em>${esc(T(t).city)}</em></li>`;
    fenetre('Retraites de l’été', `${bloc('Ton club', [...x.moi.map(i => li('var(--red)', full(P(i)), `${P(i).age} ans · ${pos(P(i))}`, 'Retraite', `adieu:${i}`)), ...x.restes.map(i => li('var(--ok)', full(P(i)), `${P(i).age} ans · tu l’as convaincu`, 'Il reste', `player:${i}`))]) || '<p class="mut">Personne n’arrête dans ton club cet été.</p>'}
      ${bloc('Ton personnel', x.staff.filter(z => z.t === S.me).map(z => li('var(--red)', z.n, `${z.age} ans · ${z.r}`, 'Retraite')))}
      ${bloc('Autour de la ligue', [...x.ligue.map(i => club(P(i).rt.t, full(P(i)), `${P(i).age} ans · ${Retraite.passes(P(i))} matchs`, `adieu:${i}`)), ...x.staff.filter(z => z.t !== S.me).map(z => club(z.t, z.n, `${z.age} ans · ${z.r}`))])}
      <div class="pied9"><button class="btn" data-a="close">Fermer</button></div>`);
  }
  // Une rangée à lui sous l'identité : l'année et le rang, puis la ronde et le club
  function repeche22(p) {
    const r = Parcours.repeche(S, p); if (r === undefined) return '';
    return `<div class="rep22"><small>Repêchage</small><b>${r ? `${r.an}, ${nieme(r.rang)} au total` : 'Jamais repêché'}</b><span>${r ? `${r.ronde === 1 ? '1re' : `${r.ronde}e`} ronde, par ${esc(T(r.t).city)}` : p.t === -3 ? 'Libre de signer' : 'Signé comme agent libre'}</span></div>`;
  }
  // Le contrat en cours, puis la prolongation, une ligne par saison
  function phraseContrat(p) {
    const k = p.k, imp = Contrats.coup(p), bouts = [k.par ? `Il gagne ${M$(Contrats.paie(k)[0])} cette saison, et ${M$(k.sal)} en moyenne sur tout son contrat. Encore ${ans(k.an)}.` : `Il gagne ${M$(k.sal)} par saison pour encore ${ans(k.an)}.`];
    if (imp < k.sal) bouts.push(`Il compte ${M$(imp)} au plafond : un autre club paie le reste.`);
    if (k.sb) bouts.push(`Il reçoit ${M$(k.sb)} par saison en bonis à la signature.`);
    if (k.cl) bouts.push(`Son contrat contient une clause ${{ NTC: 'de non-échange (NTC)', 'M-NTC': 'de non-échange limitée (M-NTC)', NMC: 'de non-mouvement (NMC)' }[k.cl]}.`);
    if (k.v2 || k.type === 'ELC') bouts.push(`Contrat à deux volets : au club-école, il gagne ${M$(k.v2 || Contrats.SAL_2V)}.`);
    return `<p class="portrait">${bouts.join(' ')}</p>`;
  }
  // Les saisons identiques tiennent sur une ligne ; la prolongation a la sienne
  function saisonsContrat(p) {
    if (!p.k || !p.k.an) return '';
    const saison = j => `${2025 + S.yr + j}-${String(26 + S.yr + j).slice(-2)}`; let n = 0;
    const ligne = (k, an, impact, prol) => { const de = saison(n), a = saison(n + an - 1); n += an; return `<li><b>${de}${an > 1 ? ` à ${a}` : ''}${prol ? ' <span class="mut">prolongation</span>' : ''}</b><div><span><small>${k.par ? 'Moyenne' : 'Par saison'}</small>${M$(k.sal)}</span>${impact < k.sal ? `<span><small>Au plafond</small>${M$(impact)}</span>` : ''}<span><small>Reste à payer</small>${M$(Contrats.paie(k).reduce((x, y) => x + y, 0))}</span><span><small>Clause</small>${k.cl || 'Aucune'}</span><span><small>Type</small>${k.type === 'ELC' ? 'Entrée' : k.v2 ? 'Deux volets' : 'Un volet'}</span></div>${k.par ? `<p class="parK26">${Contrats.paie(k).map((v, j) => `<span><small>${saison(n - an + j)}</small>${dec(v / 1000)}</span>`).join('')}</p>` : ''}</li>`; };
    const l = [ligne(p.k, p.k.an, Contrats.coup(p), false), ...(p.k.prol ? [ligne(p.k.prol, p.k.prol.an, p.k.prol.sal, true)] : [])];
    return `<ul class="sais23">${l.join('')}<li><b>${saison(n)}</b><span class="mut">${p.k.prol ? 'Fin de la prolongation' : `Fin du contrat : ${Contrats.statut(p)}`}</span></li></ul>`;
  }
  /* ---------- Comparer deux joueurs, côte à côte ---------- */
  function comparer(i, j) {
    const p = P(i), cat = E.cat(p), g = p.p === 'G';
    const autres = S.P.filter(x => x !== p && x.t >= -1 && x.k && E.cat(x) === cat).sort((a, b) => E.ovr(b) - E.ovr(a));
    const miens = autres.filter(x => x.t === S.me), ligue = autres.filter(x => x.t !== S.me && x.t >= 0).slice(0, 60), libres = autres.filter(x => x.t === -1).slice(0, 20);
    // Par défaut : un des tiens face à celui qu'on regarde, sinon son plus proche voisin dans la ligue
    const proche = l => l.slice().sort((a, b) => Math.abs(E.ovr(a) - E.ovr(p)) - Math.abs(E.ovr(b) - E.ovr(p)))[0];
    const q = autres.find(x => x.i === j) || (p.t === S.me ? proche(ligue) : proche(miens)) || autres[0];
    if (!q) return toast('Personne à comparer.');
    const groupe = (nom, l) => l.length ? `<optgroup label="${nom}">${l.map(x => `<option value="${x.i}" ${x === q ? 'selected' : ''}>${full(x)} · ${E.ovr(x)}${x.t >= 0 ? ` · ${T(x.t).ab}` : ''}</option>`).join('')}</optgroup>` : '';
    // sens : 1, le plus grand l'emporte ; -1, le plus petit ; 0, personne. Les barres montrent les valeurs brutes.
    const coul = x => x.t >= 0 ? T(x.t).c1 : '#3b4656';
    const barre = (v, m, x) => `<u style="width:${Math.abs(v) / m * 100}%;background:${coul(x)}"></u>`;
    const ligne = (nom, x, y, sens, montre = v => v) => { const m = Math.max(Math.abs(x), Math.abs(y)); return `<div class="l"><b class="${sens && (x - y) * sens > 0 ? 'mieux9' : ''}">${montre(x)}</b><span>${nom}</span><b class="${sens && (y - x) * sens > 0 ? 'mieux9' : ''}">${montre(y)}</b>${m ? `<i class="g">${barre(x, m, p)}</i><i>${barre(y, m, q)}</i>` : ''}</div>`; };
    const titre = t => `<h4>${t}</h4>`;
    const tete = x => `<div class="tc" style="--a:${coul(x)}" data-ab="${esc(x.t >= 0 ? T(x.t).ab : 'AL')}"><b>${E.ovr(x)}</b><strong>${full(x)}</strong><small>${poste52(x)} · ${x.t >= 0 ? esc(T(x.t).city) : 'agent libre'}</small></div>`;
    const cap = x => x.k?.an ? Contrats.coup(x) : 0, ans_ = x => x.k?.an || 0, st = (x, n) => x.s[n] || 0;
    const stats = g ? ligne('Matchs', st(p, 0), st(q, 0), 1) + ligne('Victoires', st(p, 1), st(q, 1), 1) + ligne('Moyenne', p.s[0] ? E.gaa(p.s) : 0, q.s[0] ? E.gaa(q.s) : 0, p.s[0] && q.s[0] ? -1 : 0, v => dec(v)) + ligne('% d’arrêts', p.s[0] ? E.sv(p.s) : 0, q.s[0] ? E.sv(q.s) : 0, 1, v => pct(v))
      : ligne('Matchs', st(p, 0), st(q, 0), 1) + ligne('Buts', st(p, 1), st(q, 1), 1) + ligne('Passes', st(p, 2), st(q, 2), 1) + ligne('Points', E.pts(p.s), E.pts(q.s), 1) + ligne('+/-', st(p, 3), st(q, 3), 1, v => sg(v));
    fenetre('Comparer', `<div class="duo9">${tete(p)}${tete(q)}</div><label class="choix9">Comparer avec<select data-cmp="${p.i}">${groupe('Ton équipe', miens)}${groupe('La ligue', ligue)}${groupe('Agents libres', libres)}</select></label>
      <div class="face9"><div class="l"><b>${pot9(p)}</b><span>Potentiel</span><b>${pot9(q)}</b></div>${ligne('Âge', p.age, q.age, -1)}${titre('Contrat')}${ligne('Cap', cap(p), cap(q), -1, v => v ? M$(v) : '—')}${ligne('Années', ans_(p), ans_(q), 0)}${titre('Cette saison')}${stats}${titre('Habiletés')}${familles(p).map(([nom, l]) => ligne(nom, moyenne(p, l), moyenne(q, l), 1)).join('')}</div>
      <div class="row"><button class="btn alt" data-a="player:${p.i}">Fiche de ${esc(p.l)}</button><button class="btn alt" data-a="player:${q.i}">Fiche de ${esc(q.l)}</button></div>`);
  }
  let ficheDe = null, ongletF = 'ap';
  // Un courriel ou un article sur un contrat ouvre la fiche sur le contrat
  const CONTRATS9 = /^(Signature|Contrat|Prolongation|Ballottage)\b/;
  // Les mots d'un contrat ; « en prolongation » tout court parle d'un match, pas d'un contrat
  const PARLE26 = /contrat|négociation|renégoci|\bprolonger?\b|à échéance|[sl]a prolongation offerte/i;
  // Ce qui entoure le nom touché : la rangée ou la phrase où il se trouve
  let autour26 = '';
  document.addEventListener('click', e => { const b = e.target.closest?.('[data-a]'); autour26 = b?.closest('li,p,tr')?.textContent || ''; }, true);
  const courriel26 = () => tab === 'mail' && !dlg.open && msel ? S.mail.find(x => x.id === msel) : null;
  const parleContrat = () => { const m = courriel26(); return !!m && m.offre == null && PARLE26.test(`${m.suj} ${(m.corps || []).join(' ')}`); };
  function ongletDepart(i) {
    const m = courriel26(), genre = dlg.open ? dlg.querySelector('article.texte .genre')?.textContent : '';
    if (m && (m.joueur == null || m.joueur === i) && (m.dos === 'agent' || m.role === 'Représentant' || m.nego || m.bal || CONTRATS9.test(m.suj) || parleContrat())) return 'ct';
    // La table de négociation, la page Contrats, ou une rangée qui parle de contrat
    if (dlg.open && /^Négociation/.test(titreDe() || '') || !dlg.open && tab === 'equipe' && sub.equipe === 'ctr' || !m && PARLE26.test(autour26)) return 'ct';
    return CONTRATS9.test(genre || '') ? 'ct' : 'ap';
  }
  function player(i) {
    if (P(i).t === -3) return ficheEspoir(P(i));
    const p = P(i), g = p.p === 'G', N = g ? E.GK : E.SK, st = (k, n) => p[k][0] ? (g ? `<tr><td>${n}</td><td>${p[k][0]}</td><td>${p[k][1]}-${p[k][2]}-${p[k][3]}</td><td>${dec(E.gaa(p[k]))}</td><td>${pct(E.sv(p[k]))}</td><td>${p[k][6]}</td><td>${note9(E.noteMoy(p, k), true)}</td></tr>` : `<tr><td>${n}</td><td>${p[k][0]}</td><td>${note9(E.noteMoy(p, k), true)}</td><td>${p[k][1]}</td><td>${p[k][2]}</td><td><b>${E.pts(p[k])}</b></td><td>${sg(p[k][3])}</td><td>${p[k][4]}</td><td>${p[k][6]}</td><td>${mmss(p[k][14] / p[k][0])}</td></tr>`) : '';
    const rows = st('s', 'Saison') + st('q', 'Séries');
    if (ficheDe !== i || !dlg.open) ongletF = ongletDepart(i);
    ficheDe = i;
    const bande = identite(p).split('</section>')[0].replace(/<\/span>$/, ` · ${p.age} ans</span>`);
    const volet = (k, html) => `<div data-volet="${k}" ${k === ongletF ? '' : 'hidden'}>${html}</div>`;
    const etat = p.rt?.hors ? `<span class="D">Blessé : ${esc(p.iw)}. Aucun retour prévu, sa carrière est finie.</span>` : p.inj ? `<span class="D">Blessé : ${esc(p.iw)}. Retour prévu dans ${E.duree(p.inj)}.</span>` : p.sus ? `<span class="D">Suspendu : encore ${p.sus} match${p.sus > 1 ? 's' : ''}${p.disc?.s?.[0] ? ` pour ${esc(p.disc.s[0].w)}` : ''}.${p.susp?.etat === 'appel' ? ' Appel en cours.' : ''}</span>` : `Condition ${Math.round(p.c)} %. ${p.gar ? (p.gar.v > 0 ? 'En feu depuis quelques matchs.' : 'En passage à vide.') : p.fo > .9 ? 'En pleine séquence chaude.' : p.fo < -.9 ? 'Traverse un creux.' : 'Forme normale.'}`;
    const stats = rows ? `<h2>Statistiques</h2><div class="scroll"><table><tr>${(g ? ['', 'PJ', 'V-D-DP', 'MOY', '% ARR', 'BL', 'NOTE'] : ['', 'PJ', 'NOTE', 'B', 'A', 'PTS', '+/-', 'PUN', 'BAN', 'TG/PJ']).map(x => `<th>${x}</th>`).join('')}</tr>${rows}</table></div>${!g && p.s[0] ? `<p class="mut">${p.s[5]} tirs · ${p.s[10]} mises en échec · ${p.s[11]} tirs bloqués<br>${p.s[9]} but${p.s[9] > 1 ? 's' : ''} gagnant${p.s[9] > 1 ? 's' : ''} · ${p.s[5] ? dec(p.s[1] / p.s[5] * 100, 1) : 0} % des tirs dans le but${p.s[13] >= 20 ? ` · ${dec(p.s[12] / p.s[13] * 100, 1)} % aux mises au jeu` : ''}</p>` : ''}${p.nt?.d?.length ? `<p class="cinq9"><span>Derniers matchs</span>${p.nt.d.map(n => note9(n)).join('')}</p>` : ''}` : '';
    fenetre('Fiche de joueur', `${bande}</section><div class="onglets-f">${[['ap', 'Aperçu'], ['ct', 'Contrat'], ['hb', 'Habiletés'], ['rl', 'Relations'], ['st', 'Stats']].map(([k, n]) => `<button data-a="of:${k}" aria-pressed="${k === ongletF}">${n}</button>`).join('')}</div>
    ${volet('ap', `${apercu34(p, etat)}`)}
    ${volet('ct', `${blocContrat(p)}${blocFerme(p)}${p.t === S.me && p.k?.an ? `<h2>Sur le marché</h2><p class="mut">${Trade.interet(S, p).texte}</p>` : ''}`)}
    ${volet('hb', `<h2>Habiletés</h2>${E.style(p).length ? `<p class="styles">${E.style(p).map(x => `<span>${x}</span>`).join('')}</p>` : ''}${habiletes(p)}`)}
    ${volet('rl', blocLiens(p) || '<p class="mut">Aucune relation pour l’instant. Un duo se forme sur la même ligne ; une rivalité naît d’un geste salaud.</p>')}
    ${volet('st', `${stats}${rondelle24(p)}${p.t === -4 ? ecole42(p) + carriere(p) : carriere(p) + ecole42(p)}${avantPros(p)}${blessures(p)}${discipline(p)}${progression(p)}`)}`);
    // Les gestes restent au bas de l'écran, sous le pouce
    const gestes = [
      p.t === S.me && [`jaser:${p.i}`, 'Lui parler'],
      p.rfa && p.t !== S.me && !Carriere.feuilleDe(S, p.i) && [`hofr:${p.i}`, 'Offre hostile'],
      p.t >= 0 && p.t !== S.me && !p.rfa && Trade.ouvert(S) && [`viser:${p.i}`, 'Échanger'],
      p.t >= -1 && p.k && [`comparer:${p.i}`, 'Comparer'],
      p.t === S.me && p.k?.an && [`bloc:${p.i}`, Trade.bloc(S).includes(p.i) ? 'Retirer du bloc' : 'Au bloc']
    ].filter(Boolean);
    if (gestes.length) dlg.insertAdjacentHTML('beforeend', `<div class="barre-f">${gestes.map(([a, n], k) => `<button class="btn ${k ? 'alt' : ''}" data-a="${a}">${n}</button>`).join('')}</div>`);
  }
  // Bandeau de tête de la fiche : les chiffres d'un coup d'œil
  // Production cumulée de la saison, match après match, tirée des sommaires
  const SERIES = [['Points', '#3987e5'], ['Buts', '#d95926'], ['Passes', '#199e70']];
  function progression(p) {
    if (p.p === 'G') return '';
    const pas = [];
    let b = 0, a = 0;
    for (const jour of S.res) {
      let joue = false;
      for (const m of jour || []) {
        const lui = m.go.filter(x => x[3] === p.i || x[4] === p.i || x[5] === p.i);
        if (m.h === p.t || m.a === p.t || lui.length) joue = true;
        for (const x of lui) if (x[3] === p.i) b++; else a++;
      }
      if (joue) pas.push([b + a, b, a]);
    }
    if (pas.length < 5 || !(b + a) || b !== p.s[1] || a !== p.s[2]) return ''; // les vieux sommaires des autres clubs ne sont pas gardés
    const W = 320, H = 96, n = pas.length, haut = Math.max(4, b + a), px = i => (i / (n - 1) * (W - 4) + 2).toFixed(1), py = v => (H - 4 - v / haut * (H - 10)).toFixed(1);
    return `<h2>Progression</h2><figure class="prog" data-pas="${pas.map(x => x.join('.')).join(' ')}"><figcaption>${SERIES.map(([nom, c], k) => `<span><i style="background:${c}"></i>${nom} <b>${pas[n - 1][k]}</b></span>`).join('')}<small>après ${n} matchs</small></figcaption>
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Après ${n} matchs : ${b + a} points, ${b} buts, ${a} passes"><path class="grille" d="M0 ${py(haut)}H${W}M0 ${py(haut / 2)}H${W}M0 ${py(0)}H${W}"/>${SERIES.map(([, c], k) => `<polyline stroke="${c}" points="${pas.map((x, i) => `${px(i)},${py(x[k])}`).join(' ')}"/>`).join('')}<line class="repere" y1="0" y2="${H}" x1="-9" x2="-9"/></svg></figure>`;
  }
  // En glissant sur le graphique, la légende affiche les totaux à ce match
  function viserProgression(e) {
    const f = e.target.closest?.('.prog'), svg = f?.querySelector('svg');
    if (!svg) return;
    const pas = f.dataset.pas.split(' ').map(x => x.split('.')), r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(pas.length - 1, Math.round((e.clientX - r.left) / r.width * (pas.length - 1))));
    f.querySelectorAll('figcaption b').forEach((b, k) => b.textContent = pas[i][k]);
    f.querySelector('small').textContent = `après ${i + 1} matchs`;
    const l = f.querySelector('.repere'), x = i / (pas.length - 1) * 316 + 2; l.setAttribute('x1', x); l.setAttribute('x2', x);
  }
  document.addEventListener('pointermove', viserProgression);
  document.addEventListener('pointerdown', viserProgression);
  // Relations : duos (joueurs qui jouent ensemble) et rivalités (gestes salauds), où qu'ils soient
  function blocLiens(p) {
    const l = E.liens(S, p.i), comp = p.t >= 0 ? S.P.filter(q => q.i !== p.i && q.t === p.t && q.pays === p.pays && !l.some(x => x.j === q.i)) : [], m = E.mentor(S, p), k = Relations.avecCoach(S, p), jum = p.t === S.me ? Relations.paires(S).find(x => x.j === p.i || x.m === p.i) : null;
    const effets = p.t === -1 || Contrats.prolongeable(S, p) || Contrats.enSuspens(S, p) ? Relations.raisons(S, p) : [];
    if (!l.length && !comp.length && !m && !k && !jum && !effets.length) return '';
    // Une ligne par type : les relations de même nature sont regroupées ; duos et rivaux racontent leur histoire
    const groupe = (badge, cls, liste, detail) => liste.length ? `<p class="${cls}"><b>${badge}${liste.length > 1 ? ` (${liste.length})` : ''}</b><span class="noms9">${liste.map(q => `<span class="it9">${lk(q)}${detail(q)}</span>`).join('')}</span></p>` : '';
    const club = q => q.t >= 0 ? ` <span class="mut">${esc(T(q.t).ab)}</span>` : ' <span class="mut">(ancien club)</span>';
    const recit = (badge, cls, liste) => liste.map(q => `<p class="${cls} recit9"><b>${badge}</b><span>${lk(q)}${club(q)}<small>${esc(Relations.histoire(S, p.i, q.i))}</small></span></p>`).join('');
    const duos = l.filter(x => x.duo && !x.riv).slice(0, 5).map(x => P(x.j)), rivaux = l.filter(x => x.riv).slice(0, 5).map(x => P(x.j));
    return `<section class="liens9"><h2>Relations</h2>${k ? `<p class="recit9 coach9 ${k.ton > 0 ? 'oui' : k.ton < 0 ? 'non' : ''}"><b>Coach</b><span><strong>${k.nom}</strong><small>${esc(k.mot)}</small></span></p>` : ''}${recit('Duo', 'duo9', duos)}${recit('Rival', 'riv9', rivaux)}${jum ? `<p class="mentor9 recit9"><b>${jum.m === p.i ? 'Protégé' : 'Mentor'}</b><span>${lk(jum.m === p.i ? jum.jeune : jum.mentor)}<small>${jum.nom}. ${jum.g ? `${jum.g} progrès jusqu’ici.` : 'Pas encore de progrès.'}</small></span></p>` : m ? groupe('Mentor', 'mentor9', [m], () => '') : ''}${groupe('Compatriote', 'compat9', comp, q => ` <span class="mut">${esc(q.pays)}</span>`)}${effets.length ? `<p class="recit9 contrat9"><b>Contrat</b><span>${effets.map(x => `<small>${esc(x[1])}</small>`).join('')}</span></p>` : ''}</section>`;
  }
  // Ce qu'un DG veut savoir d'un club avant d'appeler : sa fiche, sa place sous le plafond, ses blessés
  function bilanClub(t) {
    const TB = E.table(S), k = TB.findIndex(x => x.t === t), x = TB[k], e = Contrats.espace(S, t), c = (n, v, cl = '') => `<div><small>${n}</small><b class="${cl}">${v}</b></div>`, l = E.roster(S, t).filter(p => p.inj).sort((a, b) => E.ovr(b) - E.ovr(a));
    return `<div class="ch34 trois cl43">${c('Fiche', `${x.w}-${x.l}-${x.o}`)}${c('Rang', x.gp ? rangDe(x, k + 1) : '–')}${c(e < 0 ? 'De trop' : 'Plafond libre', M$(Math.abs(e)), e < 0 ? 'neg' : '')}</div>
      <h2>Blessés <span class="mut">${l.length}</span></h2>${l.length ? `<ul class="rx9">${l.map(p => `<li style="--k:var(--red)"><div>${lk(p)} <span class="mut">${poste52(p)} · cote ${E.ovr(p)}</span></div><small>${esc(p.iw || '')}${p.rt?.hors ? '' : `, ${E.duree(p.inj)}`}</small></li>`).join('')}</ul>` : '<p class="mut">Personne.</p>'}${t !== S.me && Micro.motRelation(S, t) ? `<p>${esc(Micro.motRelation(S, t))}</p>` : ''}`;
  }
  function team(t) { const x = T(t), o = x.T, g = t === S.me || E.humain(S, t) ? null : S.dgs[t]; fenetre(`${esc(x.city)}, ${esc(x.nick)}`, `${g ? `<div class="dg9"><b>${Carriere.nomDG(t, S)}, DG</b><span>${Carriere.DESCRIPTION(g.style).join('. ')} Plan : ${Carriere.PLANS[Carriere.planDe(S, t)].join('. ')} Relation ${Carriere.LIEN(Carriere.relation(S, t)).toLowerCase()}.</span>${(g.faits || []).map(f => `<small>${2025 + f.yr}-${String(26 + f.yr).slice(-2)} : ${esc(f.t)}</small>`).join('')}</div>` : ''}${bilanClub(t)}${chiffres45(t)}<h2>Son jeu</h2><p>Échec avant : ${E.TAC.fore.o[o.fore][0]}. Attaque : ${E.TAC.style.o[o.style][0].toLowerCase()}. Avantage numérique : ${E.TAC.pp.o[o.pp][0]}.</p>${rosterT(t)}${grilleChoix(t)}`); }
  // Les trois étoiles en cartes : au sommaire du calendrier comme à la fin d'un match en direct
  const etoiles3 = (st, buts, club) => `<div class="etoiles">${st.map((i, n) => { const p = P(i), t = club(i, n), b = buts.filter(g => g.sh === i).length, a = buts.filter(g => g.as.includes(i)).length; return `<button data-a="player:${i}" style="--eqc:${T(t).c1}"><i>${'★'.repeat(3 - n)}</i><strong>${esc(p.f[0])}. ${esc(p.l)}</strong><span>${esc(T(t).ab)} · ${p.p === 'G' ? 'gardien' : `${b} B, ${a} A`}</span></button>`; }).join('')}</div>`;
  let shownBox = null;
  function box(b, view = 'but') {
    shownBox = b;
    const sides = [b.a, b.h], per = n => n > 3 ? 'Prolongation' + (n > 4 ? ' ' + (n - 3) : '') : (n === 1 ? '1re' : n + 'e') + ' période';
    const goals = b.go.map(g => ({ k: g[0], per: g[1], t: g[2], sh: g[3], as: [g[4], g[5]].filter(i => i >= 0), ty: g[6], n: g[7], an: g.slice(8) })).sort((x, y) => x.per - y.per || x.t - y.t);
    const run = [0, 0]; goals.forEach(g => { run[g.k]++; g.run = [run[1], run[0]]; });
    const n = b.sog[0].length, cols = [...Array(n).keys()], total = a => a.reduce((x, y) => x + (y || 0), 0);
    const table = `<table><tr><th></th>${cols.map(i => `<th>${i < 3 ? i + 1 : 'Pr.'}</th>`).join('')}${b.x === 'TB' ? '<th>TB</th>' : ''}<th>Buts</th><th>Tirs</th><th>AN</th></tr>${sides.map((t, j) => { const k = 1 - j; return `<tr><td>${tm(T(t))}</td>${cols.map(i => `<td>${goals.filter(g => g.k === k && g.per === i + 1).length}</td>`).join('')}${b.x === 'TB' ? `<td>${b.s[k] - run[k]}</td>` : ''}<td><b>${b.s[k]}</b></td><td>${total(b.sog[k])}</td><td>${b.pp[k].join('/')}</td></tr>`; }).join('')}</table>`;
    // Buts et punitions dans l'ordre où ils sont arrivés : on relit le match au complet
    const items = [...goals, ...b.pn.map(p => ({ k: p[0], per: p[1], t: p[2], sh: p[3], why: p[4], min: p[5] }))];
    const line = e => e.why ? `<li class="pun44" style="--eqc:${T(e.k ? b.a : b.h).c1}"><span class="time">${mmss(e.t)}</span>${crest(T(e.k ? b.a : b.h), 26)}<span class="what">${lk(P(e.sh))}<em>${esc(e.why[0].toUpperCase() + e.why.slice(1))}</em></span><b class="min44">${e.min} min</b></li>` : `<li style="--eqc:${T(e.k ? b.a : b.h).c1}"><span class="time">${mmss(e.t)}</span>${crest(T(e.k ? b.a : b.h), 26)}<span class="what">${lk(P(e.sh))} (${e.n})${e.ty ? ` <b>${e.ty}</b>` : ''}<em>${e.as.length ? 'Aides : ' + e.as.map((i, x) => `${nm(P(i))} (${e.an[x]})`.replaceAll(' ', ' ')).join(', ') : 'Sans aide'}</em></span><span class="runs"><span class="${e.k ? 'on' : ''}">${e.run[0]}</span><span class="${e.k ? '' : 'on'}">${e.run[1]}</span></span></li>`;
    const list = [...new Set(items.map(e => e.per))].sort((x, y) => x - y).map(p => `<div class="ph"><span>${per(p)}</span><span class="runs">${sides.map(t => `<span>${T(t).ab}</span>`).join('')}</span></div><ul class="ev">${items.filter(e => e.per === p).sort((x, y) => x.t - y.t).map(line).join('')}</ul>`).join('');
    const TB = E.table(S), pointe = (t, k, cls) => { const x = TB.find(z => z.t === t); return `<div class="eq ${cls}"><small>${esc(T(t).city)} · ${x.w}-${x.l}-${x.o}</small><b>${esc(T(t).nick)}</b><div class="score ${b.s[k] > b.s[1 - k] ? '' : 'perd'}">${b.s[k]}</div></div>`; };
    const marque = `<section class="affiche sommaire" style="--a:${T(b.a).c1};--b:${T(b.h).c1}" data-a1="${esc(T(b.a).ab)}" data-b1="${esc(T(b.h).ab)}"><div class="duel">${pointe(b.a, 1, '')}<div class="vs">Final<span>${b.x === 'P' ? 'en prolongation' : b.x === 'TB' ? 'tirs de barrage' : 'temps réglementaire'}</span></div>${pointe(b.h, 0, 'd')}</div></section>`;
    const etoiles = etoiles3(b.st, goals, (i, n) => b.stt?.[n] ?? P(i).t);
    fenetre('Sommaire', `${marque}<h2>Étoiles du match</h2>${etoiles}
    ${b.nt ? `<div class="sub">${[['but', 'Le match'], ['note', 'Notes']].map(([v, t]) => `<button data-a="bx:${v}" aria-pressed="${view === v}">${t}</button>`).join('')}</div>` : ''}
    ${view === 'note' && b.nt ? [1, 0].map(k => `<h3>${esc(T(k ? b.a : b.h).city)}</h3><ul class="ls">${b.nt[k].map(([i, n]) => `<li ${bande(k ? b.a : b.h)}><span class="g">${lk(P(i))} <span class="mut">${P(i).p}</span></span>${note9(n)}</li>`).join('')}</ul>`).join('') : `<div class="scroll">${table}</div>${list || '<p class="mut">Aucun but, aucune punition.</p>'}`}
    ${b.ass ? `<p class="mut">Assistance : ${gens49(b.ass)}${b.ass === T(b.h).places ? ', à guichets fermés' : ''}.</p>` : ''}<p class="mut">Gardiens : ${lk(P(b.g[1]))} (${T(b.a).ab}), ${lk(P(b.g[0]))} (${T(b.h).ab}).</p>`);
  }
  function picker(k, a, b) {
    const L = me().L, cur = L[k][k === 'G' ? b : a], id = k === 'G' ? cur : cur[b], s = k === 'F' ? ['AG', 'C', 'AD'][b] : k === 'D' ? 'D' : '*', where = {};
    ['F', 'D'].forEach(q => L[q].forEach((l, i) => l.forEach(x => where[x] = q === 'F' ? `trio ${i + 1}` : `paire ${i + 1}`))); const uw = {}, special = k[0] === 'P' || k === 'SO' || k === 'SX'; if (special) L[k].forEach((l, i) => l.forEach((x, j) => uw[x] = k === 'SX' ? `priorité ${j + 1}` : k === 'SO' ? `tireur ${j + 1}` : `unité ${i + 1}`));
    const c = E.roster(S, S.me).filter(p => special ? where[p.i] : E.cat(p) === k).sort((x, y) => (k === 'SO' || k === 'SX' ? y.a[0] + y.a[2] - x.a[0] - x.a[2] : k === 'PP' ? y.a[0] + y.a[1] + y.a[2] - x.a[0] - x.a[1] - x.a[2] : k === 'PK' ? y.a[8] * 2 + y.a[9] - x.a[8] * 2 - x.a[9] : E.raw(y) * E.fit(y, s) - E.raw(x) * E.fit(x, s)));
    const ou = p => p.i === id ? 'Titulaire ici' : (special ? uw[p.i] : where[p.i]) ? `Joue : ${special ? uw[p.i] : where[p.i]}` : 'Réserviste';
    fenetre(`Qui joue à la place de ${nm(P(id))} ?`, `<p class="mut choix9">Touche un joueur pour le mettre ici. S’il joue déjà ailleurs, il échange sa place avec ${nm(P(id))} ; sinon, ${nm(P(id))} devient réserviste.</p><ul class="ls choix9">${c.map(p => `<li class="${p.i === id ? 'actuel' : ''}"><button class="g" data-a="set:${k}:${a}:${b}:${p.i}" ${p.i === id ? 'disabled' : ''}><b>${full(p)}</b><span class="mut">${poste52(p)}${k === 'PP' && p.p !== 'D' ? ` · ${main45(p)}` : ''} · cote ${E.ovr(p)}${p.inj ? '' : ` · condition ${Math.round(p.c)} %`}${k === 'SO' ? ` · tir ${p.a[0]}, maniement ${p.a[2]}` : k === 'PP' ? ` · tir ${p.a[0]}, passe ${p.a[1]}` : k === 'PK' ? ` · défensif ${p.a[8]}, blocage ${p.a[9]}` : ''}${p.inj ? ` · blessé ${p.inj} j` : ''}</span><em class="ou9">${ou(p)}</em></button><button class="btn alt fiche9" data-a="player:${p.i}" aria-label="Fiche de ${full(p)}">Fiche</button></li>`).join('')}</ul>`);
  }
  function setSlot(k, a, b, i) {
    const L = me().L, av = chimAvant(); undo.push(JSON.stringify(L)); if (undo.length > 20) undo.shift(); i = +i;
    if (k === 'G') L.G.reverse();
    else { const old = L[k][a][b]; let sw = false; L[k].forEach(l => l.forEach((x, j) => { if (x === i && !sw) { l[j] = old; sw = true; } })); L[k][a][b] = i; if (!sw && k.length === 1) ['PP', 'PK', 'SO', 'SX'].forEach(q => L[q]?.forEach(l => l.forEach((x, j) => { if (x === old) l[j] = i; }))); }
    dlg.close(); save(); draw(); chimApres(av);
  }

  /* ---------- Glisser-déposer des joueurs ---------- */
  // from : « groupe:unité:case » d'une tuile, ou null pour un réserviste
  const idAt = w => { const [k, a, b] = w.split(':'); return k === 'G' ? me().L.G[+b] : me().L[k][+a][+b]; };
  const canDrop = (from, i, to) => to !== from && (P(i).p === 'G') === to.startsWith('G:') && idAt(to) !== i;
  function drop(from, i, to) {
    const L = me().L, [k, a, b] = to.split(':'), [fk, fa, fb] = (from || '').split(':'), skater = x => x === 'F' || x === 'D';
    if (from && k !== 'G' && (fk === k || (skater(fk) && skater(k)))) {
      const av = chimAvant(); undo.push(JSON.stringify(L)); if (undo.length > 20) undo.shift();
      [L[fk][fa][fb], L[k][a][b]] = [L[k][a][b], L[fk][fa][fb]];
      // Un échange attaque-défense ne change pas qui est habillé : les unités spéciales restent.
      save(); draw(); chimApres(av);
    } else setSlot(k, +a, +b, i);
  }
  let dr = null, noClick = false;
  const slotAt = (x, y) => document.elementFromPoint(x, y)?.closest('[data-drag]');
  function lift() {
    dr.on = true; const r = dr.el.getBoundingClientRect(), g = dr.el.cloneNode(true);
    g.removeAttribute('data-drag'); g.removeAttribute('data-a'); g.className += ' ghost'; g.style.width = r.width + 'px';
    document.body.append(g); dr.ghost = g; dr.el.classList.add('lifted'); document.body.classList.add('dragging'); navigator.vibrate?.(15);
    // Défilement automatique près du haut et du bas de l'écran
    dr.scroll = setInterval(() => { const d = dr.y < 70 ? -12 : dr.y > innerHeight - 130 ? 12 : 0; if (d) { scrollBy(0, d); mark(); } }, 16);
    move();
  }
  function mark() {
    document.querySelectorAll('.over').forEach(e => e.classList.remove('over'));
    const t = slotAt(dr.x, dr.y); if (t && canDrop(dr.from, dr.i, t.dataset.drag)) t.classList.add('over');
  }
  function move() { dr.ghost.style.transform = `translate(${dr.x - dr.ghost.offsetWidth / 2}px,${dr.y - dr.ghost.offsetHeight / 2}px)`; mark(); }
  function end(commit) {
    if (!dr) return; const d = dr; dr = null; clearTimeout(d.timer); clearInterval(d.scroll);
    if (!d.on) return;
    const t = commit && slotAt(d.x, d.y);
    d.ghost.remove(); d.el.classList.remove('lifted'); document.body.classList.remove('dragging'); document.querySelectorAll('.over').forEach(e => e.classList.remove('over'));
    noClick = true; setTimeout(() => noClick = false, 80);
    if (t && canDrop(d.from, d.i, t.dataset.drag)) drop(d.from, d.i, t.dataset.drag);
  }
  app.addEventListener('pointerdown', e => {
    const el = e.target.closest('[data-p]'); if (!el || e.button || dr) return;
    dr = { el, from: el.dataset.drag || null, i: +el.dataset.p, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, touch: e.pointerType === 'touch', on: false };
    if (dr.touch) dr.timer = setTimeout(lift, 280);
  });
  document.addEventListener('pointermove', e => {
    if (!dr) return; dr.x = e.clientX; dr.y = e.clientY;
    if (dr.on) return move();
    if (Math.hypot(dr.x - dr.x0, dr.y - dr.y0) > 8) { if (dr.touch) end(false); else lift(); }
  });
  document.addEventListener('pointerup', e => { if (dr) { dr.x = e.clientX; dr.y = e.clientY; end(true); } });
  document.addEventListener('pointercancel', () => end(false));
  document.addEventListener('touchmove', e => { if (dr?.on) e.preventDefault(); }, { passive: false });
  app.addEventListener('contextmenu', e => { if (e.target.closest('[data-p]')) e.preventDefault(); });
  document.addEventListener('click', e => { if (noClick) { e.preventDefault(); e.stopImmediatePropagation(); noClick = false; } }, true);

  /* ---------- Match en direct ---------- */
  let M = null, clock = null, speed = 420, my = 0;
  let versMatch = false;
  function play() {
    if (lg) return toast('En ligue, les matchs se jouent quand la semaine avance.');
    const g = E.myGame(S); if (!g) return;
    // Un joueur incertain : on en parle avant de sauter sur la glace
    const doute = Incertains.attente(S)[0]; if (doute) { versMatch = true; return incertain(doute.i); }
    versMatch = false; M = E.mk(S, g); my = g.h === S.me ? 0 : 1; const s = M.sd, sel = (k, n, o) => `<label for="c-${k}">${n}<select id="c-${k}" data-c="${k}">${o.map(([v, x]) => `<option value="${v}" ${String(s[my].T[k]) === String(v) ? 'selected' : ''}>${x}</option>`).join('')}</select></label>`, tac = k => Object.entries(E.TAC[k].o).map(([v, x]) => [v, x[0]]);
    const sr = g.ser; live.classList.toggle('po9', !!sr);
    voletM = 'fil'; butsVus = 0; combatsVus = 0; avantageVu = ''; vuesR = 0; butBandeau = 0; arretR?.(); arretR = null; film = null; filmsVus = 0; chanceVue = -9e9;
    // Deux coéquipiers avec le même numéro, après un échange par exemple : le plus jeune en prend un libre
    for (const q of M.sd) { const pris = new Set(); for (const x of S.P.filter(x => x.t === q.t && x.n).sort((a, b) => b.age - a.age || a.i - b.i)) { let n = x.n; while (pris.has(n)) n = n % 98 + 1; if (n !== x.n) x.n = n; pris.add(n); } }
    const air47 = Dehors.soir(S, g); M.dehors = !!air47; M.dg = my; M.decisif = !!sr && Math.max(...sr.w) === 3;
    // Au centre de la glace : le logo du club local, ou le mot Séries au printemps
    const centre = !sr && Logos.de(T(s[0].t)) ? `<image aria-hidden="true" x="-15" y="-15" width="30" height="30" href="${Logos.lien(T(s[0].t))}"/>` : `<g aria-hidden="true"><circle r="14" fill="${sr ? '#d4a24a' : T(s[0].t).c1}"/><text text-anchor="middle" dominant-baseline="central" font-size="${sr ? 6.5 : 8.5}" font-weight="700" fill="${sr ? '#111' : '#fff'}">${sr ? 'SÉRIES' : esc(T(s[0].t).ab)}</text></g>`;
    live.innerHTML = `${sr ? `<div class="enjeu9"><b>${enjeu(sr)[0]}</b></div>` : M.rival ? '<div class="enjeu9"><b>Match de rivalité</b></div>' : ''}<div class="sb" tabindex="-1" autofocus style="--a:${T(s[1].t).c1};--b:${T(s[0].t).c1}"><div>${crest(T(s[1].t), 64)}<p><em style="--l:${T(s[1].t).nick.length}">${esc(T(s[1].t).nick)}</em>${sr ? pastilles9(gagnees(sr, s[1].t)) : ''}<small id="h1"></small></p><span class="big" id="s1">0</span></div><div class="ck"><span class="big" id="ck"></span><small id="str"></small></div><div>${crest(T(s[0].t), 64)}<p><em style="--l:${T(s[0].t).nick.length}">${esc(T(s[0].t).nick)}</em>${sr ? pastilles9(gagnees(sr, s[0].t)) : ''}<small id="h0"></small></p><span class="big" id="s0">0</span></div></div>
    <div class="elan" style="--a:${vif(T(s[1].t))};--b:${vif(T(s[0].t))}"><p><b id="el1"></b><span>Momentum</span><b id="el0"></b></p><div class="pousse" role="img" id="elb" aria-label="Momentum"><i></i></div><div class="frise" id="frise"></div></div>
    ${air47 ? `<p class="air47"><b>Match extérieur</b> ${esc(air47.stade)} · ${Dehors.temps(air47)}</p>` : ''}<div class="rv" id="rv" hidden></div><div class="lv"><div class="lg"><div><div class="glace9">${rink(centre + '<g id="dots"></g>', undefined, false, air47)}<div class="but9" id="but" role="status" hidden></div><button class="klax60" id="klax" data-a="klaxon60"></button></div><button class="voir65" id="voir65" data-a="voir65" hidden>Voir les joueurs</button></div><div>
    <div class="tabs9 volets-m">${[['fil', 'Fil du match'], ['banc', 'Banc'], ['som', 'Sommaire']].map(([k, n]) => `<button data-a="lv:${k}" aria-pressed="${k === 'fil'}">${n}</button>`).join('')}</div>
    <div data-lv="banc" hidden><h2 class="tb9">Tactique</h2><p class="mut" id="ice" style="min-height:3em"></p><div class="co">${sel('ment', 'Mentalité', MENT.map((x, i) => [i + 1, x]))}${sel('fore', 'Échec avant', tac('fore'))}${sel('style', 'Attaque', tac('style'))}${sel('use', 'Temps de glace', tac('use'))}<button class="btn alt mt9" data-a="banc" style="grid-column:1/-1">Changer mes trios</button><button class="btn alt" data-a="gswap">Changer de gardien</button><button class="btn alt" data-a="gpull" id="gp">Retirer le gardien</button></div><div class="tt9"><h2>Tes trios <span class="mut">en couleur : sur la glace</span></h2><button class="btn alt" data-a="banc">Changer mes trios</button></div><div id="trios9"></div></div><ul class="feed" id="feed" data-lv="fil"></ul><div id="som" data-lv="som" hidden></div></div></div></div>
    <div class="conseil9" id="conseil" role="status" hidden></div><div class="ct" id="ct"></div>`; live.showModal(); boutonKlaxon(); seen = 0; ctl(); paint(); run();
  }
  let voletM = 'fil', butsVus = 0, combatsVus = 0, avantageVu = '', finBut;
  function voletMatch(k) {
    voletM = k;
    live.querySelectorAll('[data-lv]').forEach(x => x.hidden = x.dataset.lv !== k);
    live.querySelectorAll('.volets-m button').forEach(b => b.setAttribute('aria-pressed', b.dataset.a === `lv:${k}`));
  }
  // La bannière de but, par-dessus la glace ; rien quand plusieurs buts tombent d'un coup (« Finir »)
  // La même heure que le fil : le temps qui reste à la période
  const heureButs = () => M.log.filter(e => e.ty === 'goal').map(e => mmss(Math.max(0, (e.per <= 3 || M.po ? 1200 : 300) - e.t)));
  function annoncerBut() {
    const n = M.goals.length, neufs = n - butsVus; butsVus = n;
    if (neufs !== 1) return false;
    if (butBandeau === n) { klaxonSonne = -1; butBandeau = 0; return true; } // Le bandeau vient de tout dire
    const [k, per, t, sh, a1, a2] = M.goals[n - 1], club = T(M.sd[k].t), aides = [a1, a2].filter(i => i >= 0).map(i => esc(P(i).l)), e = $('but');
    e.style.setProperty('--a', club.c1);
    const chezLui = k === 0; if (chezLui && klaxonSonne !== n) klaxon(); // Le klaxon et les lumières : seulement quand le club local marque, comme dans un vrai aréna
    klaxonSonne = -1;
    e.innerHTML = `${chezLui ? '<div class="lum60" aria-hidden="true"><i></i><i></i><u></u><u></u></div>' : ''}<b>BUT !</b><strong>${nm(P(sh))}</strong><span>${esc(club.nick)} · ${aides.length ? `de ${aides.join(' et ')}` : 'sans aide'} · ${per > 3 ? 'prol.' : (per === 1 ? '1re' : per + 'e') + ' période'}, ${heureButs()[n - 1]}</span>`;
    e.hidden = false; clearTimeout(finBut); finBut = setTimeout(() => { e.hidden = true; }, 3500); e.className = 'but9';
    return true;
  }
  // Une bagarre ou un avantage qui commence prend la même place, moins longtemps. Un but marqué au même moment passe devant.
  function annoncer31(but) {
    const nc = (M.combats || []).length, combat = nc > combatsVus && nc <= combatsVus + 2, deux = nc === combatsVus + 2; combatsVus = nc;
    const a = M.avantage(), cle = a ? `${a.k}${a.n}` : '', debut = a && cle !== avantageVu && a.reste >= 60; avantageVu = cle;
    const e = $('but'); if (but || M.over) return false;
    if (combat) {
      const [i, j, w] = M.combats[nc - 1], coin = (t, x) => `<div>${crest(T(t), 42)}<strong>${nm(P(x))}</strong></div>`;
      e.className = 'but9 bag31'; e.style.setProperty('--a', T(M.sd[1].t).c1); e.style.setProperty('--b', T(M.sd[0].t).c1);
      e.innerHTML = `<b>${deux ? 'DEUX BAGARRES !' : 'BAGARRE !'}</b><div class="duel31">${coin(M.sd[1].t, j)}<em>CONTRE</em>${coin(M.sd[0].t, i)}</div><span>${nm(P(w ? j : i))} a le dessus · 5 minutes chacun</span>`;
    } else if (debut) {
      const pour = a.k === my, [, , , i, why, min] = M.pens.filter(x => x[0] !== a.k && x[4] !== 'bagarre' && x[5] < 10).at(-1) || [];
      e.className = 'but9 av31'; e.style.setProperty('--a', T(M.sd[a.k].t).c1);
      e.innerHTML = `<b>${pour ? 'AVANTAGE NUMÉRIQUE' : a.n[0] - a.n[1] > 1 ? 'À COURT DE DEUX' : 'À COURT D’UN HOMME'}</b><i>${(pour ? a.n : [...a.n].reverse()).join(' contre ')}</i><strong>${esc(T(M.sd[my].t).nick)}</strong>${i == null ? '' : `<span>${nm(P(i))}, ${min} min pour ${esc(why)}</span>`}`;
    } else return false;
    e.hidden = false; clearTimeout(finBut); finBut = setTimeout(() => { e.hidden = true; }, 2500);
    return true;
  }
  // Les trois meilleures notes de chaque club, visiteurs d'abord comme au tableau
  function notesDirect() {
    const l = [1, 0].map(k => { const s = M.sd[k]; return Object.keys(s.b).map(i => [+i, E.note(P(+i), s.b[i], s.av?.[i]), s]).filter(x => x[1] !== null).sort((x, y) => y[1] - x[1]).slice(0, 3); });
    return l.flat().length ? `<h2>Meilleures notes</h2><ul class="ls">${l.flat().map(([i, n, s]) => `<li ${bande(s.t)}><span class="g"><b>${nm(P(i))}</b> <span class="mut">${P(i).p}</span></span>${note9(n)}</li>`).join('')}</ul>` : '';
  }
  function sommaireDirect() {
    const s = M.sd, col = [...new Set([1, 2, 3, M.per])];
    const tirs = k => col.map(i => `<td>${s[k].sog[i - 1] || 0}</td>`).join('');
    const heures = heureButs(), buts = M.goals.map(([k, per, , sh, a1, a2], i) => `<li ${bande(s[k].t)}><span class="g"><b>${nm(P(sh))}</b><br><span class="mut">${[a1, a2].filter(i => i >= 0).map(i => esc(P(i).l)).join(', ') || 'sans aide'}</span></span><span class="mut">${per > 3 ? 'P' : per} · ${heures[i]}</span></li>`).reverse().join('');
    // Comme le fil et les buts : le temps qui reste (une punition est notée 20 secondes plus tard que sa ligne au fil)
    const penal = M.pens.map(([k, per, t, i, why, min]) => ({ k, per, t, i, why, min })).reverse().map(x => `<li ${bande(s[x.k].t)}><span class="g"><b>${nm(P(x.i))}</b><br><span class="mut">${esc(x.why[0].toUpperCase() + x.why.slice(1))}, ${x.min} min</span></span><span class="mut">${x.per > 3 ? 'P' : x.per} · ${mmss(Math.max(0, (x.per <= 3 || M.po ? 1200 : 300) - x.t + 20))}</span></li>`).join('');
    const etoiles = M.over && M.st ? `<h2>Étoiles du match</h2>${etoiles3(M.st, M.goals.map(g => ({ sh: g[3], as: [g[4], g[5]] })), i => s.find(x => x.b[i]).t)}` : '';
    $('som').innerHTML = `${etoiles}<table class="tirs9"><tr><th>Tirs</th>${col.map(i => `<th>${i > 3 ? 'Pr.' : i}</th>`).join('')}<th>Pun.</th></tr>${[1, 0].map(k => `<tr><th>${esc(T(s[k].t).ab)}</th>${tirs(k)}<td>${M.pens.filter(x => x[0] === k).length}</td></tr>`).join('')}</table>${buts ? `<ul class="ls">${buts}</ul>` : '<p class="mut">Aucun but encore.</p>'}${notesDirect()}<h2>Punitions</h2>${penal ? `<ul class="ls">${penal}</ul>` : '<p class="mut">Aucune punition encore.</p>'}`;
  }
  // Mes trios sous la glace, sur ordinateur : note, temps de glace, et ceux qui sont sur la patinoire
  function triosDirect() {
    const e = $('trios9'), s = M.sd[my], la = new Set(M.on?.[my] || []);
    if (!e.offsetParent) return;
    const etat = i => s.hurt.has(i) ? 'blessé' : s.bench.has(i) ? 'cloué' : s.pen.some(x => x.i === i) ? 'au cachot' : s.sit[i] ? s.sit[i].cachot ? 'au cachot' : 'absent' : '';
    const j = i => `<button data-a="banc" class="${la.has(i) ? 'glace' : ''}"><b>${esc(P(i).l)}</b><small>${etat(i) ? `<em>${etat(i)}</em>` : mmss(s.b[i]?.[14] || 0)}</small>${note9(E.note(P(i), s.b[i], s.av?.[i]))}</button>`;
    const rang = (n, l) => `<div class="r9"><span>${n}</span>${l.map(j).join('')}</div>`;
    e.innerHTML = `<div>${s.L.F.map((l, n) => rang(n ? n + 1 + 'e' : '1er', l)).join('')}</div><div>${s.L.D.map((l, n) => rang(n ? n + 1 + 'e' : '1re', l)).join('')}</div>`;
  }
  /* Derrière le banc : changer les trios et clouer un joueur, pour ce match seulement */
  let choisi = null;
  // `touche` : la tuile sous le doigt. La fenêtre se redessine sans qu'elle bouge à l'écran
  function banc(touche = null) {
    if (!M || M.over) return;
    const tuiles = () => [...dlg.querySelectorAll('.bj')], place = touche !== null && dlg.open ? tuiles().findIndex(b => b.dataset.a === `bsel:${touche}`) : -1, avant = place >= 0 ? tuiles()[place].getBoundingClientRect().top : 0;
    if (film) film.basculer(true); if (clock) { clearTimeout(clock); clock = null; ctl(); }
    const s = M.sd[my], L = s.L;
    const etat = i => s.hurt.has(i) ? 'blessé' : s.bench.has(i) ? 'cloué au banc' : s.pen.some(x => x.i === i) ? 'au cachot' : s.sit[i] ? s.sit[i].cachot ? 'au cachot' : 'absent' : '';
    const tuile = i => { const p = P(i), b = s.b[i]; return `<button class="bj" data-a="bsel:${i}" aria-pressed="${choisi === i}" data-etat="${etat(i)}"><b>${esc(p.l)}</b><small>${p.p} · ${E.ovr(p)}</small>${note9(E.note(p, b, s.av?.[i]))}<small>${mmss(b[14])} de glace</small><span class="st9">${[['B', b[1]], ['A', b[2]], ['+/-', (b[3] > 0 ? '+' : '') + b[3]]].map(([n, v]) => `<span><i>${n}</i>${v}</span>`).join('')}</span>${etat(i) ? `<em>${etat(i)}</em>` : ''}</button>`; };
    const option = () => `<div class="offre"><p><b>${esc(full(P(choisi)))}</b></p><button class="btn ${s.bench.has(choisi) ? '' : 'alt'}" data-a="clouer:${choisi}">${s.bench.has(choisi) ? 'Le renvoyer au jeu' : 'Le clouer au banc'}</button></div>`;
    const bloc3 = (titre, l) => `<h3>${titre}</h3><div class="bl" style="--n:${l.length}">${l.map(tuile).join('')}</div>${l.includes(choisi) ? option() : ''}`;
    fenetre('Derrière le banc', `<p class="mut">Touche deux joueurs pour inverser leurs places dans les trios. Les changements valent pour ce match. La note de performance, de 4 à 10, apparaît après 4 minutes de glace.</p>
      ${L.F.map((l, n) => bloc3(`${n ? n + 1 + 'e' : '1er'} trio`, l)).join('')}${L.D.map((l, n) => bloc3(`${n ? n + 1 + 'e' : '1re'} paire`, l)).join('')}
      <div class="acts"><button class="btn" data-a="close">Retour au match</button></div>`);
    if (place >= 0) dlg.scrollTop += tuiles()[place].getBoundingClientRect().top - avant;
  }
  // Deux joueurs échangent leurs places, pour ce match seulement
  function permuter(x, y) {
    const L = M.sd[my].L, trouve = id => { for (const g of [L.F, L.D]) for (const l of g) { const j = l.indexOf(id); if (j >= 0) return [l, j]; } };
    const a = trouve(x), b = trouve(y);
    if (a && b) { a[0][a[1]] = y; b[0][b[1]] = x; M.pushLog('info', my, `Changement de trios : ${P(x).l} et ${P(y).l} inversent leurs places.`); }
  }
  // Entre deux périodes, l'adjoint propose au plus un changement
  function conseil() {
    const c = !M.over && E.conseilTrio(M, my), z = $('conseil'); z.hidden = !c; if (!c) { z.innerHTML = ''; return; }
    const rang = n => c.d ? `${n ? n + 1 + 'e' : '1re'} paire` : `${n ? n + 1 + 'e' : '1er'} trio`;
    z.innerHTML = `<h3>Conseil de ton adjoint</h3><p><span>${nm(P(c.monte))} <small>${rang(c.de)}</small></span>${note9(c.n1)}<em>connaît un gros match</em></p><p><span>${nm(P(c.descend))} <small>${rang(c.vers)}</small></span>${note9(c.n2)}<em>est discret</em></p><div class="row"><button class="btn" data-a="suivreconseil:${c.monte}:${c.descend}">${c.d ? 'Inverser leurs paires' : 'Inverser leurs trios'}</button><button class="btn alt" data-a="passerconseil">Non merci</button></div>`;
  }
  const finConseil = () => { const z = $('conseil'); if (z) { z.hidden = true; z.innerHTML = ''; } };
  function bsel(i) {
    if (choisi === null || choisi === i) { choisi = choisi === i ? null : i; return banc(i); }
    permuter(choisi, i); finConseil();
    choisi = null; paint(); banc(i);
  }
  function clouer(i) {
    const s = M.sd[my], p = P(i);
    if (s.bench.has(i)) { s.bench.delete(i); M.pushLog('info', my, `${p.l} revient dans la rotation.`); }
    else {
      if (s.bench.size >= 4) return toast('Quatre joueurs au banc, c’est le maximum.');
      s.bench.add(i); M.pushLog('info', my, `${p.l} est cloué au banc.`);
      // Le moral en prend un coup, une seule fois par match
      s.puni ||= new Set(); if (!s.puni.has(i)) { s.puni.add(i); p.moral = Math.max(0, Vestiaire.moral(p) - 4); }
    }
    choisi = null; paint(); banc(i);
  }
  const roule = () => film?.direct ? !film.pause : !!clock;
  // L'ancienne patinoire à points : un toucher ramène les joueurs
  const ctl = () => { const v = $('voir65'); if (v) { v.hidden = M.over || !!film?.direct || enContinu(); v.style.visibility = film ? 'hidden' : ''; } $('ct').innerHTML = film && !film.direct ? `<button class="btn alt" data-a="pause" style="grid-column:span 2">${film.pause ? 'Reprendre' : 'Pause'}</button><button class="btn alt" data-a="skip" style="grid-column:span 2">Finir</button><button class="btn" data-a="passerfilm" style="grid-column:1/-1">Passer l’action</button>` : M.over ? `<button class="btn" data-a="liveend" style="grid-column:1/-1">Retour au bureau</button>` : `<button class="btn" data-a="pause"${!roule() && !film && M.per > 1 && !M.t ? ' style="grid-column:1/-1"' : ''}>${roule() ? 'Pause' : film ? 'Reprendre' : M.per > 1 && !M.t ? M.per === 2 ? 'Jouer la 2e période' : M.per === 3 ? 'Jouer la 3e période' : 'Jouer la prolongation' : M.t ? 'Reprendre' : 'Jouer'}</button>${[[420, 'Normal'], [110, 'Rapide']].map(([v, n]) => `<button class="btn alt" data-a="speed:${v}" ${speed === v ? 'style="box-shadow:inset 0 0 0 2px var(--tc)"' : ''} aria-pressed="${speed === v}">${n}</button>`).join('')}<button class="btn alt" data-a="skip">Finir</button><button class="btn alt" data-a="tarret" ${M.sd[my].to ? 'disabled' : ''} style="grid-column:1/-1">${M.sd[my].to ? 'Temps d’arrêt utilisé' : 'Temps d’arrêt'}</button>`; };
  /* Sous la minute, le tableau montre les dixièmes et l'horloge coule jusqu'au prochain jeu, un peu plus lentement.
     En pause, elle s'arrête où elle est et repart de là. */
  let reste40 = 0;
  const tableau40 = s => s > 0 && s < 60 ? (Math.floor(s * 10) / 10).toFixed(1) : mmss(s);
  function avancer40(ms) {
    const fin = Math.max(0, M.len() - M.t), but = Math.max(0, fin - 20), de = Math.min(fin, Math.max(but, reste40));
    if (M.over || fin > 60) { clock = setTimeout(tick, ms); return; }
    const duree = Math.max(60, ms * 3 * (de - but) / 20), debut = performance.now(), moi = clock = setTimeout(tick, duree);
    const couler = () => { if (clock !== moi || !$('ck')) return; reste40 = Math.max(but, de - (de - but) * (performance.now() - debut) / duree); $('ck').textContent = reste40 <= 0 ? '0.0' : tableau40(reste40); requestAnimationFrame(couler); };
    requestAnimationFrame(couler);
  }
  const run = () => { if (M.attente || arretR) return; finConseil(); clearTimeout(clock); if (enContinu()) return continu(); avancer40(speed); ctl(); };
  /* ---------- Reprise vidéo pendant le match ---------- */
  let vuesR = 0, arretR = null;
  const couleurs = k => ({ attaque: T(M.sd[k].t).c1, defense: T(M.sd[1 - k].t).c1 });
  function ecranReprise(on) { $('rv').hidden = !on; live.querySelector('.lv').hidden = on; $('ct').hidden = on; if (!on) $('rv').innerHTML = ''; }
  function reprendre() { arretR = null; ecranReprise(false); paint(); if (M.over) return ctl(); run(); }
  // Les vrais numéros sur la glace : le marqueur, un coéquipier, un défenseur et le gardien adverse
  function chandails9(r) {
    const n = i => i == null || !P(i) ? undefined : P(i).n, on = k => (M.on?.[k] || []).filter(i => i !== r.sh && P(i)?.p !== 'G');
    return { tireur: n(r.sh), autre: n(on(r.k)[0]), def: n(on(1 - r.k).find(i => P(i).p === 'D')), garde: n(M.sd[1 - r.k].g) };
  }
  function diffuser(r) {
    ecranReprise(true);
    arretR = Reprise.montrer($('rv'), r, { ...couleurs(r.k), minutes: r.minutes, nums: chandails9(r) }, reprendre);
  }
  function demanderDefi() {
    const r = M.attente, b = r.but, club = T(M.sd[r.k].t);
    ecranReprise(true);
    Reprise.demander($('rv'), r, { but: `But de ${nm(P(b.sh))} (${esc(club.city)}), ${M.per > 3 ? 'en prolongation' : (M.per === 1 ? '1re' : M.per + 'e') + ' période'}, ${mmss(Math.max(0, M.len() - M.t))}.`, minutes: M.minutesDefi(r.defi) }, oui => {
      M.decider(oui);
      const neuve = (M.revues || []).length > vuesR; vuesR = (M.revues || []).length; filmsVus = (M.films || []).length;
      if (neuve) return diffuser(M.revues.at(-1));
      reprendre();
    });
  }
  /* ---------- Les buts et les grosses chances, joués sur la glace avant que le pointage change ---------- */
  /* Le klaxon de l'aréna quand le club local marque : deux cornes graves, fabriquées sur place, sans fichier à charger */
  const CLE_KLAXON = 'warroom.klaxon', klaxonOn = () => { try { return localStorage.getItem(CLE_KLAXON) !== '0'; } catch { return true; } };
  let son60 = null, cornes60 = null, klaxonSonne = -1;
  function taireKlaxon() { try { cornes60?.forEach(o => o.stop()); } catch { /* déjà finies */ } cornes60 = null; }
  // Un téléphone ne laisse jouer un son qu'après un toucher : on prépare la sortie au premier toucher du match
  function preparerSon() { try { son60 ||= new (window.AudioContext || window.webkitAudioContext)(); if (son60.state !== 'running') son60.resume?.()?.catch?.(() => {}); } catch { /* pas de son sur cet appareil */ } }
  document.addEventListener('pointerup', () => { if (live.open && klaxonOn()) preparerSon(); }, { passive: true });
  function klaxon(duree = 2) {
    if (!klaxonOn() || document.hidden) return; preparerSon(); if (!son60) return;
    const jouer = () => { try {
      taireKlaxon(); const t = son60.currentTime + .03, f = t + duree, vol = son60.createGain(), filtre = son60.createBiquadFilter(), plafond = son60.createDynamicsCompressor(); filtre.type = 'lowpass'; filtre.frequency.value = 3200; plafond.threshold.value = -14; plafond.ratio.value = 8;
      vol.gain.setValueAtTime(.0001, t); vol.gain.exponentialRampToValueAtTime(.24, t + .07); vol.gain.setValueAtTime(.24, f - .5); vol.gain.exponentialRampToValueAtTime(.0001, f);
      filtre.connect(vol); vol.connect(plafond); plafond.connect(son60.destination);
      cornes60 = [233.1, 234.6, 311.1, 392, 466.2].map(h => { const o = son60.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(h * .94, t); o.frequency.exponentialRampToValueAtTime(h, t + .12); o.connect(filtre); o.start(t); o.stop(f + .05); return o; });
    } catch { /* pas de son sur cet appareil : le match continue */ } };
    if (son60.state === 'running') jouer(); else son60.resume?.()?.then?.(jouer, () => {});
  }
  function boutonKlaxon() {
    const b = $('klax'), on = klaxonOn(); if (!b) return; b.setAttribute('aria-label', on ? 'Couper le klaxon' : 'Remettre le klaxon'); b.title = b.getAttribute('aria-label');
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="p" d="M4 9h4l5-4v14l-5-4H4z"/>${on ? '<path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>' : '<path d="M17 9.5l5 5M22 9.5l-5 5"/>'}</svg>`;
  }
  const CLE_ANIM = 'warroom.animations', ANIMS = ['Aucune', 'Buts', 'Tout'];
  // La 3.65 remet « Tout » une seule fois à qui avait « Buts » : le match complet n'existait pas quand ce choix a été fait
  try { if (!localStorage.getItem('warroom.anim65')) { localStorage.setItem('warroom.anim65', '1'); if (localStorage.getItem(CLE_ANIM) === '1') localStorage.setItem(CLE_ANIM, '2'); } } catch { /* sans mémoire locale : « Tout » par défaut */ }
  const animations = () => { try { return +(localStorage.getItem(CLE_ANIM) ?? (matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 2)); } catch { return 2; } };
  let film = null, filmsVus = 0, chanceVue = -9e9;
  // Une échappée se montre toujours ; les autres chances et les bagarres, seulement en vitesse normale et pas coup sur coup
  function aMontrer() {
    const l = (M.films || []).slice(filmsVus), mode = animations(); filmsVus = (M.films || []).length;
    return l.filter(f => {
      if (!mode) return false; if (f.but) return true; if (mode < 2 || speed < 200) return false; if (f.type === 'bagarre') return true;
      const t = f.per * 1200 + f.t; if (f.type === 'mise') return !f.t || t - chanceVue > 300; // La première de la période toujours, celle d'après une punition de temps en temps
      if (t - chanceVue < (f.type === 'echappee' ? 120 : 420)) return false; chanceVue = t; return true;
    }).slice(0, 2);
  }
  // Une couleur assez foncée pour porter un numéro blanc
  const encre34 = t => clarte(vif(t)) < .3 ? vif(t) : clarte(t.c1) < .3 ? t.c1 : clarte(t.c2) < .3 ? t.c2 : '#2b3440';
  // Ce que la fiche dit du corps : la physique des séquences s'en sert
  const physique61 = i => { const p = P(i), h = {}; for (const k of p.p === 'G' ? ['lat', 'end'] : ['vit', 'acc', 'agi', 'equ', 'end', 'for', 'ech', 'con']) h[k] = E.hab(p, k); return { l: p.l, d: p.p === 'D', p: p.p, h, c: p.c }; };
  // Le bandeau du but, comme à la télé : qui, combien cette saison, et les passes
  let butBandeau = 0;
  function bandeau62(f, e) {
    const g = M.goals.filter(q => q[0] === f.k && q[3] === f.sh).at(-1); if (!g || !e) return; butBandeau = M.goals.length;
    const club = T(M.sd[f.k].t), p = P(f.sh), aides = [[g[4], g[8]], [g[5], g[9]]].filter(q => q[0] >= 0).map(([i, n]) => `${esc(P(i).l)}${n ? ` (${n})` : ''}`);
    e.insertAdjacentHTML('beforeend', `<div class="band62" role="status" style="--a:${club.c1};--b:${vif(club)}">${crest(club, 38)}<div><strong><i>${p.n ?? ''}</i>${esc(p.l)}</strong><span>${aides.length > 1 ? `Passes : ${aides.join(', ')}` : aides.length ? `Passe : ${aides[0]}` : 'Sans aide'}</span></div><p><b>${g[7]}</b>${g[7] > 1 ? 'Buts' : 'But'}</p></div>`);
  }
  // Ceux qui sont au banc pendant l'action : habillés ce soir, ni sur la glace, ni punis, ni blessés
  const banc63 = f => M.sd.map((s, k) => { const pris = new Set([...(f.u?.[k] || []), ...s.pen.map(p => p.i)]), L = s.L; return [...L.F.slice(0, 3), ...L.D, L.F[3] || []].flat().filter((i, n, a) => i >= 0 && P(i) && a.indexOf(i) === n && !pris.has(i) && !s.hurt.has(i) && !s.sit?.[i]); });
  // Les sièges occupés : la vraie foule attendue chez moi si les finances sont actives, sinon une bonne salle
  const salle63 = () => { const t = M.sd[0].t, n = Finances.attendus(S, { h: t, a: M.sd[1].t, ser: S.ph === 'playoffs' }); return n ? Math.min(1, n / T(t).places) : .93; };
  function animer(l, fin) {
    const f = l.shift(); if (!f) { film = null; arretR = null; const z = live.querySelector('.glace9'); z.classList.remove('film34'); z.querySelector('.vue34')?.remove(); return fin(); }
    const z = live.querySelector('.glace9'), att = T(M.sd[f.k ?? 0].t); clearTimeout(finBut); $('but').hidden = true;
    z.classList.add('film34'); z.querySelector('.vue34')?.remove();
    z.insertAdjacentHTML('beforeend', `<div class="vue34"><p class="qui34">${f.type === 'mise' ? f.t ? 'Mise au jeu après la punition' : 'Mise au jeu' : f.type === 'bagarre' ? f.mele ? 'Mêlée devant le filet' : 'Bagarre' : `${crest(att, 22)}<span>${esc(att.nick)} à l’attaque</span>`}</p><div class="ecran62"><canvas role="img" aria-label="L’action vue de haut"></canvas></div><p class="dit34" aria-live="polite"></p></div>`);
    const hote = T(M.sd[0].t); let logo = null; if (Logos.de(hote)) { logo = new Image(); logo.src = Logos.lien(hote); }
    const suite = () => { film?.arreter(); animer(l, fin); };
    const j = Anime.jouer(f, physique61, { toile: z.querySelector('canvas'), clubs: M.sd.map(s => T(s.t)), couleurs: M.sd.map(s => encre34(T(s.t))), num: i => P(i).n ?? '', bancs: banc63(f), part: salle63(), logo, dehors: M.dehors ? Dehors.soir(S, { h: M.sd[0].t }) : null, dit: t => { z.querySelector('.dit34').textContent = t; }, bandeau: !!f.but, reprise: f.but ? n => { const e = z.querySelector('.ecran62'); if (n === 1) e.insertAdjacentHTML('beforeend', `<div class="volet62" style="--a:${att.c1}">${crest(att, 46)}</div>`); else e.classList.add('rep62'), e.insertAdjacentHTML('beforeend', '<b class="etiq62">Reprise</b>'); } : null, but: () => { bandeau62(f, z.querySelector('.ecran62')); if (f.but && f.k === 0) { z.querySelector('.ecran62')?.insertAdjacentHTML('beforeend', '<div class="lum60" aria-hidden="true"><i></i><i></i><u></u><u></u></div>'); klaxonSonne = M.goals.length; klaxon(); } }, fin: suite });
    film = { arreter: j.arreter, pause: false, passer: suite, basculer(x = !this.pause) { this.pause = x; j.pauser(x); ctl(); } };
    arretR = () => { j.arreter(); film = null; const g = live.querySelector('.glace9'); g?.classList.remove('film34'); g?.querySelector('.vue34')?.remove(); }; ctl();
  }
  /* ---------- Le match en continu ----------
     En vitesse Normal, avec les animations à « Tout » : chaque période se joue au complet sur la glace.
     Le moteur avance de vingt secondes à la fois ; le tableau et le fil ne dévoilent une tranche qu'une fois vue. */
  // Au premier match seulement : où changer ce qu'on voit
  function avis65(e) {
    try { if (localStorage.getItem('warroom.avis65') || e.parentElement.querySelector('.avis65')) return; } catch { return; }
    e.insertAdjacentHTML('afterend', '<div class="avis65"><p>Tout le match se joue maintenant sur la glace. Tu peux en voir moins dans Réglages, onglet Match.</p><button data-a="avis65">Compris</button></div>');
  }
  const enContinu = () => animations() === 2 && speed >= 200 && !M.over;
  function continu() {
    clearTimeout(clock); clock = null; clearTimeout(finBut); $('but').hidden = true;
    const e = live.querySelector('.glace9'), long = M.len(), per = M.per, t0 = M.t, hote = T(M.sd[0].t), f = { k: 0, t: t0, per }; let tour = null, premiere = null, j = null;
    const moi = film = { direct: true, pause: false, secret: false, arreter: () => j?.arreter(), basculer(x = !this.pause) { this.pause = x; j.pauser(x); ctl(); } };
    const montrer = () => { moi.secret = false; if (film === moi) paint(); }, L = Direct.lire(M, () => { if (premiere) montrer(); });
    const suivant = () => { const q = L.suivant(); premiere ||= q; moi.secret = !!q && (q.pens.length > 0 || q.bref || q.tirs.some(x => x.but)); return q; };
    const z = Direct.creer({ qui: physique61, suivant, per, graine: per * 7919 + M.sd[0].t * 131 + t0 + (S.day || 0), film: f, finPeriode: () => !L.stop && !M.attente, permuter: (k, a, b) => tour?.permuter(k, a, b), cachot: l => tour?.cachot(l), siffle: pens => { if (!pens) return false; montrer(); const q = pens[0]; return pens.length === 1 && !M.dehors && (q.min > 2 || (q.i + per * 3 + M.pens.length) % 5 < 2); },
      plan: q => { // La caméra du cachot : pas à chaque punition
        ecran.querySelector('.plan64')?.remove(); if (!q) return; const club = T(M.sd[q.k].t), p = P(q.i);
        ecran.insertAdjacentHTML('beforeend', `<div class="plan64">${Cachot.plan({ id: q.i, s: Bonshommes.style(club, encre34(club), q.k === 0), logo: Logos.de(club) ? Logos.lien(club) : null, ab: esc(club.ab), fond: encre34(hote), decor: Logos.de(hote) ? Logos.lien(hote) : null, mot: esc(hote.nick.toUpperCase()) })}<div class="band62" style="--a:${club.c1};--b:${vif(club)}">${crest(club, 38)}<div><strong><i>${p.n ?? ''}</i>${esc(p.l)}</strong><span>${esc(q.motif[0].toUpperCase() + q.motif.slice(1))}</span></div><p><b>${q.min}</b>min</p></div></div>`);
      } });
    z.tour = t => { tour = t; };
    e.classList.add('film34', 'direct64'); e.querySelector('.vue34')?.remove();
    e.insertAdjacentHTML('beforeend', '<div class="vue34"><div class="ecran62"><canvas role="img" aria-label="Le match vu de haut"></canvas></div><p class="dit34" aria-live="polite"></p></div>');
    avis65(e);
    const ecran = e.querySelector('.ecran62'), dit = e.querySelector('.dit34'), oter = q => ecran.querySelectorAll(q).forEach(x => x.remove()); let logo = null; if (Logos.de(hote)) { logo = new Image(); logo.src = Logos.lien(hote); }
    const fermer = () => { j?.arreter(); if (film === moi) film = null; arretR = null; e.classList.remove('film34', 'direct64'); e.querySelector('.vue34')?.remove(); };
    moi.fermer = () => { fermer(); paint(); if (M.attente) { demanderDefi(); return true; } vuesR = (M.revues || []).length; filmsVus = (M.films || []).length; return false; };
    j = Anime.jouer(f, physique61, { direct: z, toile: ecran.querySelector('canvas'), clubs: M.sd.map(s => T(s.t)), couleurs: M.sd.map(s => encre34(T(s.t))), num: i => P(i).n ?? '', bancs: banc63(premiere), punis: premiere.box, part: salle63(), logo, dehors: M.dehors ? Dehors.soir(S, { h: M.sd[0].t }) : null, bandeau: true, dit: t => { dit.textContent = t; },
      image: () => { reste40 = Math.max(0, long - z.jeu); const t = tableau40(reste40); if ($('ck').textContent !== t) $('ck').textContent = t; },
      but: x => { f.k = x.k; if (!x.doute) { bandeau62(x, ecran); montrer(); } if (x.k === 0) { ecran.insertAdjacentHTML('beforeend', '<div class="lum60" aria-hidden="true"><i></i><i></i><u></u><u></u></div>'); klaxonSonne = M.goals.length; klaxon(); } },
      reprise: n => { const club = T(M.sd[z.butK ?? 0].t); oter('.volet62'); if (n === 1) ecran.insertAdjacentHTML('beforeend', `<div class="volet62" style="--a:${club.c1}">${crest(club, 46)}</div>`); else if (n === 2) { ecran.classList.add('rep62'); ecran.insertAdjacentHTML('beforeend', '<button class="etiq62" data-a="passerfilm">Reprise · Passer</button>'); } else { ecran.classList.remove('rep62'); oter('.etiq62,.band62,.lum60'); } },
      fin: () => {
        moi.secret = false; if (M.attente) { fermer(); return demanderDefi(); }
        filmsVus = (M.films || []).length; const q = L.stop; fermer();
        if (q?.revue) { vuesR = M.revues.length; return diffuser(M.revues.at(-1)); }
        if (q?.bagarre && M.per === per && !M.over) return animer([q.bagarre], () => { paint(); run(); });
        paint(); if (M.over || M.per !== per) { conseil(); return ctl(); } run();
      } });
    moi.passer = () => j.passer(); arretR = fermer; ctl();
  }
  function tick() {
    const per = M.per; M.step();
    if (M.attente) { clock = null; paint(); return demanderDefi(); }
    // Une reprise passe avant le pointage : on ne dévoile rien d'avance
    if ((M.revues || []).length > vuesR) { clock = null; vuesR = M.revues.length; filmsVus = (M.films || []).length; return diffuser(M.revues.at(-1)); }
    const l = aMontrer(); if (l.length) { clock = null; return animer(l, () => apresTick(per)); }
    apresTick(per);
  }
  function apresTick(per) {
    const g = M.log.slice(seen).some(x => x.big); paint(); const pas = g ? 4 : annonce31 ? 3 : 1;
    if (M.over || M.per !== per) { clock = null; conseil(); return ctl(); } avancer40(speed * pas); if (!$('ct').querySelector('[data-a^=speed]')) ctl();
  }
  // Élan : les tirs récents pèsent plus que les vieux ; un but compte triple, un tir raté à moitié
  function elan(s) {
    const temps = d => (d.per - 1) * 1200 + d.t, ici = temps(M), poids = [0, 0];
    for (const d of M.shots) { const age = ici - temps(d); if (age >= 0 && age < 240) poids[d.k] += (d.r === 'g' ? 3 : d.r === 's' ? 1 : .5) * (1 - age / 240); }
    const brut = Math.round((poids[1] + 1) / (poids[0] + poids[1] + 2) * 100);
    // N'avance qu'à partir de 3 points d'écart : la barre ne tremble plus quand la simulation va vite
    if (M.elanAff === undefined || Math.abs(brut - M.elanAff) >= 3) M.elanAff = brut;
    const part = M.elanAff;
    $('elb').firstElementChild.style.width = part + '%'; $('el1').textContent = `${esc(T(s[1].t).ab)} ${part} %`; $('el0').textContent = `${100 - part} % ${T(s[0].t).ab}`;
    $('elb').setAttribute('aria-label', `Élan : ${T(s[1].t).nick} ${part} %, ${T(s[0].t).nick} ${100 - part} %`);
    // La frise de la période : visiteur en haut, local en bas ; les buts sont marqués en grand
    const long = M.len(), x = t => Math.min(100, t / long * 100);
    $('frise').innerHTML = M.shots.filter(d => d.per === M.per).map(d => `<i class="${d.k ? 'h' : 'b'}${d.r === 'g' ? ' g' : ''}" style="left:${x(d.t)}%;--c:${vif(T(s[d.k].t))}"></i>`).join('') + M.log.filter(e => e.per === M.per && e.ty === 'pen' && e.k !== null).map(e => `<em class="${e.k ? 'h' : 'b'}" style="left:${x(e.t)}%">P</em>`).join('') + `<u style="left:${x(M.t)}%"></u>`;
  }
  let annonce31 = false;
  function paint() {
    if (film && (!film.direct || film.secret)) return; // rien n'est dévoilé pendant l'action
    const s = M.sd, tot = k => s[k].sog.reduce((a, b) => a + b, 0), left = Math.max(0, M.len() - M.t); [0, 1].forEach(k => { $('s' + k).textContent = s[k].sc; $('h' + k).textContent = tot(k) + (tot(k) > 1 ? ' tirs' : ' tir'); });
    if (!film) { reste40 = left; $('ck').textContent = M.over ? 'Final' : tableau40(left); } const n = s.map(x => M.strength(x) + (x.pulled ? 1 : 0)); $('str').textContent = M.over ? (M.x === 'P' ? 'Prolongation' : M.x === 'TB' ? 'Tirs de barrage' : '') : (M.per > 3 ? 'Prolongation' : ['1re', '2e', '3e'][M.per - 1] + ' période'); const av = M.avantage(); if (!M.over && n[0] !== n[1]) $('str').insertAdjacentHTML('beforeend', `<span class="mn31">${n[1]} contre ${n[0]}${av ? ` · ${mmss(av.reste)}` : ''}</span>`);
    elan(s); if (film) { butsVus = M.goals.length; combatsVus = (M.combats || []).length; const a = M.avantage(); avantageVu = a ? `${a.k}${a.n}` : ''; annonce31 = false; } else annonce31 = annoncer31(annoncerBut()); sommaireDirect(); triosDirect();
    const now = M.shots.filter(d => d.per === M.per);
    $('dots').innerHTML = now.map((d, i) => { const t = T(s[d.k].t), l = i === now.length - 1; return d.r === 'g' ? `<circle cx="${d.x}" cy="${d.y}" r="4.500" fill="${t.c1}" stroke="#15181d" stroke-width="1"/><circle cx="${d.x}" cy="${d.y}" r="1.800" fill="${t.c2}"/>` : `<circle cx="${d.x}" cy="${d.y}" r="${l ? 2.8 : 1.9}" fill="${d.r === 'm' ? '#fff' : t.c1}" stroke="${t.c1}" stroke-width=".8" opacity="${l ? 1 : .6}"/>`; }).join('');
    $('ice').textContent = M.over ? 'Point plein : tir. Cercle : but. Dernière période affichée.' : M.on ? 'Sur la glace : ' + M.on[my].map(i => P(i).l).join(', ') + '. Devant le filet : ' + (s[my].pulled ? 'personne' : P(s[my].g).l) + '.' : 'Point : tir au but. Grand cercle : but.';
    $('gp').textContent = s[my].pulled ? 'Remettre le gardien' : 'Retirer le gardien'; $('gp').disabled = M.over || M.per !== 3 || s[1 - my].sc <= s[my].sc; $('gp').closest('.co').querySelectorAll('select,button:not(#gp)').forEach(x => x.disabled = M.over);
    const add = M.log.slice(seen); seen = M.log.length; $('feed').insertAdjacentHTML('afterbegin', add.reverse().map(e => `<li class="${e.big ? 'goal' : e.ty}" ${e.k === null ? '' : `style="--eqc:${T(s[e.k].t).c1}"`}><time>${e.ty === 'per' || e.ty === 'so' ? '' : (e.per > 3 ? 'P' : e.per) + ' · ' + mmss(Math.max(0, (e.per <= 3 || M.po ? 1200 : 300) - e.t))}</time><span>${e.k === null ? '' : crest(T(s[e.k].t), 18) + ' '}${esc(e.x)}</span></li>`).join(''));
  }
  live.addEventListener('cancel', e => { e.preventDefault(); if (M?.over) act.liveend(); });

  let armeFin = 0;
  // Avant d'avancer de plusieurs jours : on montre ce qui traîne, une seule fois par situation
  let vuAvant = '';
  function avantSim(n) {
    const l = choses(true).filter(x => !x.titre.startsWith('Ballottage') && x.act !== 'chambre'), signe = l.map(x => x.titre + x.detail).join('|');
    if (!l.length || signe === vuAvant) return false;
    vuAvant = signe;
    fenetre(n === 'pret' ? 'Avant de dire « Prêt »' : 'Avant de simuler', `<ul class="avant9">${l.map(x => `<li class="${x.urgent ? 'urgent' : ''} ${/^(voir:(bles|trios)|incertain:)/.test(x.act) ? 'dit22' : ''}"><div><b>${x.titre}</b><span>${x.detail}</span></div><button class="btn alt" data-a="regler:${x.act}">${x.bouton}</button></li>`).join('')}</ul><button class="btn large-plein" data-a="quandmeme:${n}">${n === 'pret' ? 'Je suis prêt quand même' : 'Simuler quand même'}</button>`);
    return true;
  }
  // La journée de la date limite remplace la simulation : on avance une heure à la fois
  function versLimite() {
    Trade.ouvrirLimite(S); tab = 'bureau'; sub.bureau = 'auj'; save(); draw(true); toast('C’est la date limite. Avance heure par heure.');
  }
  const vueDL = { o: 'direct', pos: '' };
  const dll = l => `<ul class="dll">${l}</ul>`;
  // Chaque carte porte les couleurs du club et son abréviation en fond, comme partout dans l'appli
  const fond = t => `class="eq9" style="--a:${T(t).c1}" data-b1="${esc(T(t).ab)}"`;
  function journeeLimite() {
    const d = S.dl, ofr = (S.offres || []).filter(o => Trade.valide(S, o));
    const course = i => d.recherches.find(r => r.i === i && r.vers === undefined)?.clubs.length || 0;
    const ligne = p => `<li ${fond(p.t)}><b class="cote9">${E.ovr(p)}${fleche(p)}</b><div>${lk(p)}<small>${poste52(p)} · ${esc(T(p.t).city)} · ${M$(Contrats.coup(p))}${p.k.an <= 1 && !p.k.prol ? ' · fin de contrat' : ''}${course(p.i) ? ` · <span class="neg">${course(p.i)} club${course(p.i) > 1 ? 's' : ''} dans la course</span>` : ''}</small></div><button class="btn alt" data-a="viser:${p.i}">Proposer</button></li>`;
    const vues = {
      direct: () => `${ofr.length ? `<h2>Sur ton bureau</h2>${dll(ofr.map(o => `<li ${fond(o.de)}><div><b>${esc(T(o.de).city)}</b> t’a fait une offre<small>${o.h ? `Expire à ${o.h} h.` : 'Elle attend ta réponse.'}</small></div><button class="btn alt" data-a="offre:${o.id}">Voir</button></li>`).join(''))}` : ''}
        <h2>Rumeurs</h2>${dll(d.rumeurs.slice(0, 5).map(f => `<li><span class="dlt">${f.h} h</span><div>${esc(f.texte)}</div></li>`).join(''))}
        <h2>Transactions</h2>${dll(d.fil.slice(0, 6).map(f => `<li><span class="dlt">${f.h} h</span><div>${esc(f.texte)}</div></li>`).join(''))}`,
      marche: () => {
        const tous = S.teams.filter(t => t.id !== S.me).flatMap(t => Trade.blocDe(S, t.id).map(P)), l = tous.filter(p => !vueDL.pos || (vueDL.pos === 'A' ? p.p === 'AG' || p.p === 'AD' : p.p === vueDL.pos)).sort((a, b) => course(b.i) - course(a.i) || E.ovr(b) - E.ovr(a));
        return `<h2>Bloc d’échange</h2><div class="pastilles">${[['', 'Tous'], ['C', 'Centres'], ['A', 'Ailiers'], ['D', 'Défense'], ['G', 'Gardiens']].map(([k, n]) => `<button data-a="dlpos:${k}" aria-pressed="${vueDL.pos === k}">${n}</button>`).join('')}</div>${dll(l.slice(0, 10).map(ligne).join('') || '<li class="mut">Personne à cette position.</li>')}`;
      },
      besoins: () => {
        const moi = Trade.besoin(S, S.me), m = Trade.marcheurs(S), place = Contrats.espace(S, S.me);
        const cible = S.teams.filter(t => t.id !== S.me).flatMap(t => Trade.blocDe(S, t.id).map(P)).filter(p => E.cat(p) === moi.c && Contrats.coup(p) <= place).sort((a, b) => E.ovr(b) - E.ovr(a))[0];
        const club = (t, texte) => `<li ${fond(t)}><div><button class="lk" data-a="team:${t}"><b>${esc(T(t).city)}</b></button> · ${texte}<small>${M$(Contrats.espace(S, t))} libres · ${Carriere.nomDG(t, S)}</small></div></li>`;
        return `<h2>Conseil de ton adjoint</h2>${dll(`<li class="tip"><div>Ton point le plus faible : ${moi.c === 'G' ? 'les buts' : moi.c === 'D' ? 'la défense' : 'l’attaque'}, ${ords(moi.rang)} de la ligue.<small>${cible ? `Vise ${esc(cible.l)} (cote ${E.ovr(cible)}), qui entre sous ton plafond.` : 'Personne de disponible n’entre sous ton plafond à cette position.'}</small></div>${cible ? `<button class="btn alt" data-a="viser:${cible.i}">Proposer</button>` : ''}</li>`)}
          <h2>Acheteurs</h2>${dll(m.acheteurs.map(t => club(t, `cherche ${Trade.besoin(S, t).quoi}`)).join(''))}
          <h2>Vendeurs</h2>${dll(m.vendeurs.map(t => { const n = Trade.blocDe(S, t).length; return club(t, `${n} joueur${n > 1 ? 's' : ''} disponible${n > 1 ? 's' : ''}`); }).join(''))}`;
      },
      club: () => {
        const c = d.convoites.filter(x => P(x.i).t === S.me), bloc = Trade.bloc(S).map(P);
        return `<h2>Tes joueurs convoités</h2>${dll(c.map(x => `<li ${fond(x.t)}><b class="cote9">${E.ovr(P(x.i))}</b><div>${lk(P(x.i))}<small>${esc(T(x.t).city)} s’y intéresse</small></div><span class="deux9"><button class="btn alt" data-a="jaser:${x.i}">Lui parler</button><button class="btn alt" data-a="bloc:${x.i}">${bloc.includes(P(x.i)) ? 'Retirer' : 'Annoncer'}</button></span></li>`).join('') || '<li class="mut">Personne pour l’instant.</li>')}
          <h2>Ton bloc</h2>${dll(bloc.map(p => `<li ${fond(S.me)}><b class="cote9">${E.ovr(p)}${fleche(p)}</b><div>${lk(p)}<small>${Trade.interet(S, p).texte}</small></div><span class="deux9 rang2"><button class="btn alt" data-a="offrirj:${p.i}">Proposer aux équipes</button><button class="btn alt" data-a="jaser:${p.i}">Lui parler</button></span></li>`).join('') || '<li class="mut">Vide.</li>')}<div class="row"><button class="btn alt" data-a="voir:dispo">Gérer mon bloc</button></div>`;
      },
    };
    return `<section class="affiche dl9" style="--a:${me().c1};--b:${me().c1}" data-b1="${esc(me().ab)}"><small>Date limite des échanges</small><div class="dlh"><b>${d.h} h 00</b><span>${15 - d.h} heure${15 - d.h > 1 ? 's' : ''} restante${15 - d.h > 1 ? 's' : ''}<br>Plafond libre : ${M$(Contrats.espace(S, S.me))}</span></div><div class="dlb">${[9, 10, 11, 12, 13, 14, 15].map(h => `<i class="${h <= d.h ? 'on' : ''}"></i>`).join('')}</div></section>
    ${lg ? '' : `<button class="btn large-plein" data-a="dlh">${d.h < 14 ? `Avancer à ${d.h + 1} h` : 'Fermer le marché (15 h)'}</button>`}
    <div class="sub dlo">${[['direct', `En direct${ofr.length ? ` (${ofr.length})` : ''}`], ['marche', 'Marché'], ['besoins', 'Besoins'], ['club', 'Mon club']].map(([k, n]) => `<button data-a="dlv:${k}" aria-pressed="${vueDL.o === k}">${n}</button>`).join('')}</div>${vues[vueDL.o]()}`;
  }
  // Après 15 h, le résumé de la journée reste au Bureau jusqu'au prochain match
  function bilanLimite() {
    const d = S.dl;
    if (!d?.fini || d.yr !== S.yr || S.ph !== 'season' || S.r !== Trade.limite(S) - 1) return '';
    const n = d.fil.filter(f => / obtient /.test(f.texte)).length, gros = d.recherches.filter(r => r.vers !== undefined).map(r => P(r.i)).sort((a, b) => E.ovr(b) - E.ovr(a))[0], moi = (S.journal?.length || 0) - (d.faits?.[S.me] ?? S.journal?.length ?? 0);
    return `<div class="micro"><div class="titre-bloc">Bilan de la date limite</div><p>${n} transaction${n > 1 ? 's' : ''} autour de la ligue. ${gros ? `Le gros coup : ${esc(gros.f)} ${esc(gros.l)} passe à ${esc(T(gros.t).city)}.` : 'Les gros noms sont restés chez eux.'} ${moi ? `Toi : ${moi} échange${moi > 1 ? 's' : ''}.` : 'Toi : aucun échange.'}</p></div>`;
  }
  /* ---------- Camp d'entraînement ---------- */
  function campJour() {
    const c = S.camp, a = Camp.apercu(S), non = Camp.obstacles(S), garde = new Set(c.garde);
    const carte = i => {
      const p = P(i), note = Camp.moyenne(S, i), on = garde.has(i), ecole = p.t === -4, essai = (c.essais || []).includes(i);
      return `<li ${on ? fond(S.me) : ''}><b class="cote9">${E.ovr(p)}${fleche(p)}</b><div>${lk(p)}<small>${poste52(p)} · ${p.age} ans · ${essai ? `<span class="essai9">à l’essai</span>${c.jour ? ` · demande ${M$(Camp.prix(S, i))}` : ''}` : ecole ? 'club-école' : 'formation'}${p.inj ? ' · <span class="neg">blessé</span>' : ''}${!ecole && Ferme.ballottage(p) ? ' · ballottage' : ''}</small></div><span class="note9">${note === null ? '—' : String(note).replace('.', ',')}</span><button class="btn ${on ? '' : 'alt'}" data-a="campg:${i}" aria-pressed="${on}">${on ? 'Gardé' : 'Coupé'}</button></li>`;
    };
    const ordre = c.invites.slice().sort((x, y) => (Camp.moyenne(S, y) ?? 0) - (Camp.moyenne(S, x) ?? 0) || E.ovr(P(y)) - E.ovr(P(x)));
    // Avant le premier jour : les vétérans que tu invites à l'essai
    const passe = p => { const s = p.car?.at(-1)?.s; return s?.[0] > 5 && p.p !== 'G' ? `${E.pts(s)} points l’an passé` : p.sais ? `${p.sais} saison${p.sais > 1 ? 's' : ''}` : ''; };
    const invit = x => { const p = P(x.i), on = c.essais.includes(x.i); return `<li ${on ? fond(S.me) : ''}><b class="cote9">${E.ovr(p)}</b><div>${lk(p)}<small>${[p.p, `${p.age} ans`, passe(p)].filter(Boolean).join(' · ')}</small><small class="rep9 ${x.etat}">${{ oui: 'Accepte', peut: 'Hésite', non: 'Refuse' }[x.etat]} · ${esc(x.mot)}</small></div><button class="btn ${on ? '' : 'alt'}" data-a="campinv:${x.i}" aria-pressed="${on}" ${x.etat === 'non' ? 'disabled' : ''}>${on ? '✓ Invité' : 'Inviter'}</button></li>`; };
    const invitations = !lg && c.jour === 0 && c.cand?.length ? `<h2>Invitations à l’essai <span class="mut">${c.essais.length} sur ${Camp.MAX_ESSAIS}</span></h2><p class="mut">Des vétérans sans contrat se battent pour un poste pendant trois jours. Tu ne paies rien si tu ne les gardes pas.</p>${dll(c.cand.map(invit).join(''))}<div class="gage9"><b>À la fin du camp</b><span>S’il mérite sa place, tu lui offres un an. Un bon camp fait monter son prix, et un autre club peut le signer avant toi.</span></div>` : '';
    const bouton = lg ? '' : c.jour < Camp.JOURS ? `<button class="btn large-plein" data-a="campj">${c.jour ? `Jouer le jour ${c.jour + 1}` : 'Ouvrir le camp : jour 1'}</button>` : `<button class="btn large-plein" data-a="campfin" ${non.length ? 'disabled' : ''}>Confirmer la formation</button>`;
    return `<section class="affiche dl9" style="--a:${me().c1};--b:${me().c1}" data-b1="${esc(me().ab)}"><small>Camp d’entraînement</small><div class="dlh"><b>${c.jour ? `Jour ${c.jour}` : 'Ouverture'}</b><span>${a.total} / ${Contrats.MAX_EFFECTIF} joueurs<br>${a.n.F} A · ${a.n.D} D · ${a.n.G} G</span></div><div class="dlb">${[1, 2, 3].map(j => `<i class="${j <= c.jour ? 'on' : ''}"></i>`).join('')}</div></section>
      ${bouton}${non.map(x => `<p class="neg">${esc(x)}</p>`).join('')}${invitations}
      <h2>La bataille pour les postes</h2><p class="mut">La note est la moyenne du camp, sur 10. Touche « Gardé » ou « Coupé » pour changer ton choix.</p>${lg ? '' : '<div class="row" style="margin-bottom:8px"><button class="btn alt" data-a="campconseil">Suivre l’avis de l’entraîneur</button></div>'}${dll(ordre.map(carte).join(''))}
      ${c.fil.length ? `<h2>Vu à la patinoire</h2>${dll(c.fil.slice(0, 6).map(f => `<li><span class="dlt">J${f.j}</span><div>${esc(f.texte)}</div></li>`).join(''))}` : ''}`;
  }

  /* ---------- Le 1er juillet, heure par heure ---------- */
  const vueJF = { o: 'libres' };
  function journeeJuillet() {
    const d = S.jf, miennes = Object.entries(d.offres).filter(([, o]) => o[S.me]), res = d.resultats[S.me] || [];
    const engage = miennes.reduce((s, [, o]) => s + o[S.me].sal, 0), attente = E.roster(S, S.me).filter(p => p.k.an === 0);
    const fil = l => dll(l.slice(0, 8).map(f => `<li><span class="dlt">${f.h} h</span><div>${esc(f.texte)}</div></li>`).join('') || '<li class="mut">Rien pour l’instant.</li>');
    const carte = (p, sous, bouton) => { const top = Contrats.meilleur(d.rivaux[p.i]); return `<li ${top ? fond(top.t) : ''}><b class="cote9">${E.ovr(p)}${fleche(p)}</b><div>${lk(p)}<small>${sous}</small></div>${bouton}</li>`; };
    const vues = {
      libres: () => {
        const nh = nCibles(), filtres = `<div class="sub">${[[0, 'Tous'], [1, 'Acceptent 2 volets'], ...(nh ? [[2, `Offre hostile (${nh})`]] : [])].map(([v, n]) => `<button data-a="jf2:${v}" aria-pressed="${(vueJF.v2 || 0) === v}">${n}</button>`).join('')}</div>`;
        if (vueJF.v2 === 2 && nh) return filtres + listeHostile();
        const deux = vueJF.v2 === 1, l = S.P.filter(p => p.t === -1 && p.k && (!deux || Contrats.accepte2v(S, p))).sort((a, b) => (d.rivaux[b.i] ? 1 : 0) - (d.rivaux[a.i] ? 1 : 0) || E.ovr(b) - E.ovr(a)).slice(0, 12);
        return `<h2>Les plus recherchés</h2>${filtres}${dll(l.map(p => { const r = d.rivaux[p.i] || [], top = Contrats.meilleur(r); return carte(p, `${poste52(p)} · ${p.age} ans · Potentiel <b>${pot9(p)}</b>${Contrats.accepte2v(S, p) ? ' · 2 volets' : ''}<br>${r.length ? `<span class="neg">${r.length} club${r.length > 1 ? 's' : ''}</span>, jusqu’à environ ${M$(Math.round(top.sal / 250) * 250)}` : 'personne encore'}`, `<button class="btn alt" data-a="negocier:${p.i}">Offrir</button>`); }).join(''))}<div class="row"><button class="btn alt" data-a="voir:lib">Tous les agents libres</button></div>`;
      },
      offres: () => `<h2>Offres en attente</h2>${dll(miennes.map(([i, o]) => carte(P(+i), `${o[S.me].an} an${o[S.me].an > 1 ? 's' : ''} · ${M$(o[S.me].sal)} · réponse à ${d.h + 1} h`, `<button class="btn alt" data-a="jfretirer:${i}">Retirer</button>`)).join('') || '<li class="mut">Aucune offre déposée.</li>')}${engage ? `<p class="mut">Engagé si tous disent oui : ${M$(engage)}.</p>` : ''}
        <h2>Réponses</h2>${fil(res)}`,
      direct: () => `<h2>Rumeurs</h2>${fil(d.rumeurs)}<h2>Signatures</h2>${fil(d.fil)}`,
      club: () => `<h2>Tes contrats échus</h2>${dll(attente.map(p => `<li ${fond(S.me)}><b class="cote9">${E.ovr(p)}${fleche(p)}</b><div>${lk(p)}<small>${poste52(p)} · ${p.age} ans · ${Contrats.statut(p)}</small></div><button class="btn alt" data-a="player:${p.i}">Gérer</button></li>`).join('') || '<li class="mut">Tout est réglé.</li>')}<div class="row"><button class="btn alt" data-a="voir:ctr">Mes contrats et rachats</button></div>`,
    };
    return `<section class="affiche dl9" style="--a:${me().c1};--b:${me().c1}" data-b1="${esc(me().ab)}"><small>1er juillet · agents libres</small><div class="dlh"><b>${d.h} h 00</b><span>${18 - d.h} heure${18 - d.h > 1 ? 's' : ''} restante${18 - d.h > 1 ? 's' : ''}<br>Plafond libre : ${M$(Contrats.espace(S, S.me))}</span></div><div class="dlb">${[13, 14, 15, 16, 17, 18].map(h => `<i class="${h <= d.h ? 'on' : ''}"></i>`).join('')}</div></section>
    ${lg ? '' : `<button class="btn large-plein" data-a="jfh">${d.h < 17 ? `Avancer à ${d.h + 1} h` : 'Terminer la journée (18 h)'}</button>`}${attentes()}
    <div class="sub dlo">${[['libres', 'Libres'], ['offres', `Tes offres${miennes.length ? ` (${miennes.length})` : ''}`], ['direct', 'En direct'], ['club', `Mon club${attente.length ? ` (${attente.length})` : ''}`]].map(([k, n]) => `<button data-a="jfv:${k}" aria-pressed="${vueJF.o === k}">${n}</button>`).join('')}</div>${vues[vueJF.o]()}`;
  }
  // Une fois la journée finie, les réponses restent au-dessus de l'entre-saison
  function bilanJuillet() {
    const d = S.jf;
    if (!d?.fini || d.yr !== S.yr) return '';
    const res = d.resultats[S.me] || [];
    return `<div class="micro"><div class="titre-bloc">Bilan du 1er juillet</div><p>${d.fil.filter(f => /embauche|choisit/.test(f.texte)).length} signatures dans la ligue. ${res.length ? res.map(x => esc(x.texte)).join(' ') : 'Tu n’as déposé aucune offre contestée.'}</p></div>`;
  }
  /* Une longue simulation rend la main à l'écran après chaque journée : on voit la date avancer, et on peut arrêter */
  let simu = null;
  const boiteSimu = $('simu9'), souffler = () => new Promise(r => setTimeout(r, 12));
  function ouvrirSimu(titre, arretable) {
    simu = { arret: false, l: [] };
    boiteSimu.innerHTML = `<h3>${titre}</h3><p class="simd9"></p><span class="opb9"><i style="width:0"></i></span><p class="simf9"></p><ul></ul>${arretable ? '<button class="btn alt" data-a="simstop">Arrêter ici</button>' : ''}`;
    if (!boiteSimu.open) boiteSimu.showModal();
  }
  function avancerSimu(part, res) {
    const z = E.table(S).find(x => x.t === S.me), b = res?.find(b => b.h === S.me || b.a === S.me);
    if (b) { const k = b.h === S.me ? 0 : 1, v = b.s[k] > b.s[1 - k]; simu.l.unshift(`<li><b class="${v ? 'v' : 'd'}">${v ? 'V' : 'D'}</b><span>${b.s[k]}-${b.s[1 - k]} ${k ? 'à' : 'contre'} ${esc(T(k ? b.h : b.a).city)}</span></li>`); simu.l.length = Math.min(simu.l.length, 4); }
    boiteSimu.querySelector('.simd9').textContent = day(S.d, { day: 'numeric', month: 'long' });
    boiteSimu.querySelector('.opb9 i').style.width = `${Math.round(Math.max(0, Math.min(1, part)) * 100)}%`;
    boiteSimu.querySelector('.simf9').textContent = z ? `${z.w}-${z.l}-${z.o} · ${z.pts} points` : '';
    boiteSimu.querySelector('ul').innerHTML = simu.l.join('');
  }
  const fermerSimu = () => { simu = null; boiteSimu.close(); };
  const partSaison = () => S.ph === 'season' ? S.r / S.sched.length : S.ph === 'playoffs' ? (S.po.length - 1 + S.po.at(-1).reduce((t, x) => t + x.w[0] + x.w[1], 0) / (S.po.at(-1).length * 6)) / 4 : 1;
  boiteSimu.addEventListener('cancel', e => { e.preventDefault(); if (simu) simu.arret = true; });
  async function sim(n, force) {
    if (simu) return;
    if (lg) return toast('En ligue, la semaine avance avec le bouton « Prêt ».');
    if (Camp.actif(S)) { tab = 'bureau'; sub.bureau = 'auj'; draw(true); return toast('Termine d’abord le camp d’entraînement.'); }
    if (Trade.jourLimite(S)) return versLimite();
    if (!force && !['1', 'jour', 'match'].includes(n) && avantSim(n)) return;
    if (!force && n === 'end' && Date.now() - armeFin > 5000) { armeFin = Date.now(); return toast('Toute la saison sera simulée, sans retour possible. Touche le bouton encore une fois pour confirmer.'); }
    armeFin = 0;
    const wasPh = S.ph, d0 = S.d, avant = S.nArt || 0, connus = new Set(S.majeurs || []); let c = 0;
    // Blessure sérieuse, suspension ou autre nouvelle grave touchant ton club
    const riv0 = !!Rival.attend(S), rep0 = S.reponses9 || 0, bal0 = S.alertesBal || 0, aideBal = () => (S.alertesBal || 0) > bal0, grave = () => (S.reponses9 || 0) > rep0 || !riv0 && !!Rival.attend(S) || aideBal() || (S.majeurs || []).some(e => !e.discret && !connus.has(e)); const my0 = E.myGame(S); let res;
    // Journée par journée jusqu'au prochain match : une blessure à l'entraînement arrête tout
    const pratiques = un => { const p = Vestiaire.plan(S); while (p.auj < S.d) { Vestiaire.vivre(S, p.auj); if (un || (n !== 'end' && grave())) return true; } return false; };
    if (n === 'jour' || n === 'match') { pratiques(n === 'jour'); save(); draw(true); if ((S.reponses9 || 0) > rep0) toast('Un agent a répondu à ton offre : regarde tes courriels.'); else if (!riv0 && Rival.attend(S)) toast('Ton rival fait parler de lui.'); else if (grave()) toast('Blessure à l’entraînement : regarde ton alignement.'); return annoncer(avant); }
    let o, halte = false, arret = false; const long = ['7', 'ev', 'end'].includes(n), partie = S;
    if (long) { ouvrirSimu({ 7: 'Une semaine', ev: 'Jusqu’au prochain événement', end: S.ph === 'playoffs' ? 'Fin des séries' : 'Fin de la saison' }[n], true); avancerSimu(n === '7' ? 0 : partSaison()); await souffler(); }
    try { do {
      if (pratiques() && n !== '1') { halte = true; break; } ({ matchs: res, offre: o } = Trade.jouer(S)); c++;
      if (long) { avancerSimu(n === '7' ? (S.d - d0) / 7 : partSaison(), res); await souffler(); if (S !== partie) return; if (simu.arret) { arret = true; break; } }
    } while (!Trade.jourLimite(S) && (!o || n === 'end') && !S.congedie && S.ph !== 'done' && c < 200 && (n === 'end' ? S.ph === wasPh : n === '7' ? S.d < d0 + 7 && S.ph === wasPh && !grave() : n === 'ev' ? S.ph === wasPh && !grave() : false)); } finally { if (long) fermerSimu(); }
    save(); draw(true); const b = n === '1' && my0 && res.find(b => b.h === S.me || b.a === S.me); if (b) { const k = b.h === S.me ? 0 : 1; toast(`${b.s[k] > b.s[1 - k] ? 'Victoire' : 'Défaite'} ${b.s[k]}-${b.s[1 - k]}${b.x ? (b.x === 'P' ? ' en prolongation' : ' en tirs de barrage') : ''}`); }
    if (arret && (n === 'end' || !(o || grave()))) toast('Simulation arrêtée.');
    if ((n === '7' || n === 'ev') && (o || grave())) toast(o ? 'Simulation arrêtée : nouvelle offre d’échange.' : aideBal() ? 'Simulation arrêtée : un joueur au ballottage peut t’aider.' : 'Simulation arrêtée : il se passe quelque chose dans ton club.');
    if (Trade.jourLimite(S)) return versLimite();
    annoncer(avant, o);
  }
  /* Arriver après une saison : la ligue la joue au complet, puis on choisit son club en voyant ce qui s'est passé.
     Rien n'est sauvegardé avant ce choix, et la ligue d'octobre reste à portée. */
  async function jouerSansMoi() {
    if (simu || S) return; const x = tirage ||= E.newLeague(null), copie0 = JSON.stringify(x); if (dlg.open) dlg.close();
    ouvrirSimu(`La saison ${2025 + x.yr}-${2026 + x.yr} se joue sans toi`, true); const q = s => boiteSimu.querySelector(s), partie = simu; q('button').textContent = 'Annuler'; await souffler();
    let ok = false;
    try {
      E.diriger(x, x.pred[15]); x.news = [];
      Repechage.marges(x); Contrats.assurer(x); Ferme.assurer(x); Repechage.assurer(x); Parcours.assurer(x); Contrats.volets(x); Contrats.garnirBassin(x); Ferme.completer(x); Repechage.potentiels(x); Vestiaire.assurer(x); Entraineurs.assurer(x); Personnel.assurer(x); Contrats.maj26(x); Carriere.assurer(x); Coulisses.assurer(x); Gestion.assurer(x);
      for (let n = 0; x.ph !== 'done' && n < 400 && !partie.arret; n++) {
        Trade.jouer(x); x.congedie = null; x.confiance = 60; const t = E.table(x)[0], part = x.ph === 'season' ? x.r / x.sched.length * .8 : x.ph === 'playoffs' ? .8 + (x.po.length - 1) / 4 * .2 : 1;
        q('.simd9').textContent = x.ph === 'season' ? new Date(Date.UTC(2025 + x.yr, 9, 2 + x.d)).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', timeZone: 'UTC' }) : 'Les séries'; q('.opb9 i').style.width = `${Math.round(part * 100)}%`;
        q('.simf9').textContent = `En tête : ${x.teams[t.t].city}, ${t.pts} points`; await souffler();
      }
      ok = x.ph === 'done';
    } finally { fermerSimu(); if (!ok) tirage = JSON.parse(copie0); }
    if (ok) { avantMorte = copie0; pickMe = null; defi = ''; }
    start(); scrollTo(0, 0);
  }
  const ask = (q, yes, a) => fenetre(q, `<p>Cette action efface la partie en cours, y compris le palmarès.</p><div class="row"><button class="btn" data-a="${a}">${yes}</button><button class="btn alt" data-a="close">Annuler</button></div>`);
  /* ---------- Copie de la partie dans un fichier ---------- */
  function exporter() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ecrire(S)], { type: 'application/json' }));
    a.download = `warroom-${me().ab}-saison${S.yr}-jour${S.d}.json`; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000); toast('Copie téléchargée.');
  }
  let copie = null;
  function importer() {
    const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json';
    f.onchange = async () => {
      try { const g = lire(await f.files[0].text()); if (!actuelle(g)) throw 0; copie = g; } catch { return toast('Ce fichier n’est pas une partie War Room.'); }
      if (!S) return act.restaurer();
      fenetre('Restaurer cette copie?', `<p>${esc(copie.teams[copie.me].city)} ${esc(copie.teams[copie.me].nick)}, saison ${copie.yr}, jour ${copie.d}. Elle remplace la partie en cours.</p><div class="row"><button class="btn" data-a="restaurer">Restaurer</button><button class="btn alt" data-a="close">Annuler</button></div>`);
    };
    f.click();
  }
  const act = {
    exporter: () => exporter(), importer: () => importer(), restaurer: () => { if (!copie) return; if (dlg.open) dlg.close(); S = copie; copie = tirage = avantMorte = null; undo = []; tab = 'bureau'; save(); draw(true); toast('Partie restaurée.'); },
    nouveautes: () => fenetre('Nouveautés', NOUVEAUTES.map(([v, l], i) => `<details ${i ? '' : 'open'}><summary>Version ${v}</summary><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul></details>`).join('')),
    simstop: () => { if (simu) { simu.arret = true; const b = boiteSimu.querySelector('button'); b.disabled = true; b.textContent = 'On finit la journée…'; } },
    aideinst: () => surApple() || dansAppli() ? dansAppli() ? ecranInstall('appli') : ecranInstall('offre') : fenetre('Installer sur le téléphone', aideIcone + '<div class="row"><button class="btn" data-a="close">Compris</button></div>'),
    majeure: () => { rechargerVersion().catch(() => location.reload()); }, majfin: () => { $('maj9').close(); if (S) draw(); setTimeout(proposerInstall, 1500); }, installer: () => { invite?.prompt(); invite = null; draw(); }, plus: () => menuPlus(), chimie: (g, k) => chimie28(g, +k), tab: t => { if (dlg.open) dlg.close(); if (t === 'mail') { mdos = 'recu'; msel = null; mmenu = false; mfil = null; mvus = PAGE9; } if (t === 'tact') return act.voir('tact'); tab = t; draw(true); },
    coupe: (v, i) => act34(v, i),
    gala: v => { S.gala = v === 'tout' ? 99 : (S.gala || 0) + 1; save(); draw(); }, aide: k => ouvrirAide(k), voirech: v => { vueEch = v; draw(); }, sub: (k, v) => { autres52 = false; if (k === 'equipe') versEquipe(v); else sub[k] = v; histoMax = 30; draw(); }, histoplus: () => { histoMax += 30; draw(); }, month: m => { month = m; draw(); }, ldr: k => { ldr = k; draw(); }, tri: (g, c) => { const z = dlg.open && dlg.querySelector('[data-tt]'); if (z) { tri[g] = c; z.innerHTML = rosterTel(+z.dataset.tt); return; } const x = [...app.querySelectorAll('.stats')].map(e => e.scrollLeft); tri[g] = c; draw(); app.querySelectorAll('.stats').forEach((e, i) => e.scrollLeft = x[i]); }, phase: k => { phase = k; draw(); }, pick: i => { pickMe = +i; start(); scrollTo(0, 0); }, defi: k => { defi = k || ''; const y = scrollY; start(); scrollTo(0, y); }, tirer: () => { tirage = null; const y = scrollY; start(); scrollTo(0, y); toast('Nouvelle ligue tirée.'); },
    new: () => { noms49 = [$('fc').value.trim(), $('fn').value.trim()]; cours49 = false; niv60 = 1; diff61 = { m: 1, e: 1 }; choisirMode(); }, choix61: x => { diff61[x[0]] = +x[1]; choisirMode(); }, diffm: n => { E.regler(S, 'm', n); save(); draw(); }, diffe: n => { E.regler(S, 'e', n); save(); draw(); }, mode49: i => { mode49 = +i; choisirMode(cours49); },
    niv60: i => { niv60 = +i; choisirMode(); },
    niveau60: n => { Niveaux.poser(S, +n); S.finVu = 1; const r = Finances.choisir(S, n); save(); draw(); toast(+n && r && !r.tout ? 'Niveau changé. Les finances suivent la saison prochaine.' : 'Niveau de gestion changé.'); },
    volet60: (k, v) => { Niveaux.confier(S, k, v === '1'); save(); draw(); },
    banc60: () => banc60(), banc60ok: k => { const b = Niveaux.banc(S), r = Niveaux.changerBanc(S, k === 'oui'); if (dlg.open) dlg.close(); if (!r) return draw(); if (!r.ok) { save(); draw(); return toast(r.raison); } if (!r.garde) News.note(S, `${b.neuf.nom} remplace ${b.ancien.nom} derrière le banc.`); save(); draw(); toast(r.garde ? `${b.ancien.nom} reste en poste.` : `${b.neuf.nom} prend le banc.`); },
    offre49: () => { cours49 = true; mode49 = 1; choisirMode(true); }, offre49ok: () => { S.finVu = 1; const r = Finances.choisir(S, mode49); if (dlg.open) dlg.close(); if (mode49 && r?.tout) { sub.fin = 'bud'; tab = 'fin'; } save(); draw(true); if (mode49 && r && !r.tout) toast(`Le mode ${Finances.MODES[mode49]} commence la saison prochaine.`); },
    rencontre49: () => rencontre49(), proprio49: k => { const x = Finances.repondre(S, k); if (dlg.open) dlg.close(); if (!x) return; save(); draw(); toast(k === 'p' ? 'Promesse faite : les séries.' : 'Il te donne du temps.'); },
    prix49: k => { const o = Finances.fixerPrix(S, k); if (!o) return; save(); draw(); toast(`Prix moyen d’un billet : ${dol49(o.prix)}.`); },
    com49: n => confirmer49('com', n), inv49: k => confirmer49('inv', k), com49ok: n => { const c = Finances.signer(S, +n); dlg.close(); if (!c) return; save(); draw(); toast(`Contrat signé avec ${c.n}.`); }, inv49ok: k => { const ok = Finances.batir(S, k); dlg.close(); if (!ok) return; save(); draw(); toast('Les travaux commencent.'); },
    aller49: v => { sub.fin = v || (large.matches ? 'bud' : 'dec'); if (dlg.open) dlg.close(); tab = 'fin'; draw(true); },
    fin49: m => { const r = Finances.choisir(S, m); if (!r) return; save(); draw(); toast(r.tout ? 'Finances du club : réglage changé.' : 'Le changement commence la saison prochaine.'); },
    new49: () => {
      const [c, n] = noms49 || ['', ''], morte = !!avantMorte; noms49 = null; if (dlg.open) dlg.close();
      S = morte ? Carriere.arriver(tirage, pickMe, c, n) : E.diriger(tirage || E.newLeague(null), pickMe, c, n); S.langue = LG; if (!morte) S.pas = { v: 0 }; S.finVu = 1; Niveaux.poser(S, niv60); if (niv60) S.fveut = niv60; S.diff = { ...diff61 };
      tirage = avantMorte = null; defi = ''; undo = []; tab = 'bureau'; save(); draw(true); compter('partie-commencee', true); if (morte) act.replay();
    },
    morte: () => jouerSansMoi(), octobre: () => { tirage = JSON.parse(avantMorte); avantMorte = null; defi = ''; start(); scrollTo(0, 0); },
    arbre: () => fenetre('Arbre des séries', arbreSeries()), serie9: n => voirSerie(+n),
    lv: k => voletMatch(k),
    aj: k => { E.ajuster(S, k); save(); draw(); },
    vp: (ecran, k) => { vueP[ecran] = k; ({ etoiles: voirEtoiles, bilan: voirBilan, mondial: voirMondial })[ecran](); },
    aller: v => { dlg.close(); if (v === 'cal') { tab = 'cal'; draw(true); } else { tab = 'equipe'; if (v === 'spe' || v === 'trios') vueLignes = v; sub.equipe = v === 'spe' ? 'trios' : v; draw(true); } },
    etoiles: () => voirEtoiles(), mondial: () => voirMondial(), miparcours: () => voirBilan(), jour: d => journeeLibre(+d), seance: (d, k) => { Vestiaire.plan(S).j[d] = k; dlg.close(); save(); draw(); },
    of: k => { ongletF = k; dlg.scrollTop = 0; dlg.querySelectorAll('[data-volet]').forEach(x => x.hidden = x.dataset.volet !== k); dlg.querySelectorAll('.onglets-f button').forEach(x => x.setAttribute('aria-pressed', x.dataset.a === `of:${k}`)); if (large.matches) Pages.fiche(dlg); }, comparer: i => comparer(+i), player: i => player(+i), team: i => team(+i), close: () => dlg.close(), box: (k, a, b) => box(k === 's' ? S.res[a].find(x => x.h === +b) : S.po.flat()[a].g[b]),
    bx: v => box(shownBox, v), slot: (k, a, b) => picker(k, +a, +b), set: (k, a, b, i) => setSlot(k, +a, +b, i),
    auto: () => { undo.push(JSON.stringify(me().L)); me().L = E.autoLines(S, S.me); save(); draw(); toast('Meilleur alignement disponible en place.'); }, undo: () => { if (!undo.length) return toast('Rien à annuler.'); me().L = JSON.parse(undo.pop()); save(); draw(); },
    cont: k => { ongletC = k; draw(); },
    bilandg: k => voirBilanDg(k), couler: i => { const p = P(+i), r = Bruit.coulerNom(S, +i); if (!r) return; if (dlg.open) dlg.close(); save(); draw(); toast(r.cru ? `Un journaliste écrit que tu veux ${p.l}.` : `Le journaliste ne te croit pas pour ${p.l}.`); },
    apl: q => gesteAppelRep(q),
    joindre: (g, k, m) => { Appels.ouvrir(S, { dg: 'dg', joueurs: 'joueur', agents: 'agent', medias: 'media' }[g], +k, m === 'sms' ? 'sms' : 'appel'); save(); conversation(); },
    dire: (...k) => {
      const r = Appels.repondre(S, k.join(':')); save();
      if (r.table !== undefined) { dlg.close(); prop = tableVide(r.table); tab = 'equipe'; versEquipe('ech'); return draw(true); }
      if (r.nego !== undefined) { dlg.close(); draw(); return negocier(r.nego); }
      draw(); conversation();
    },
    retouroffre: () => { const o = appel && (S.offres || []).find(o => o.id === appel.id); if (o) { appel.fiche = false; appel.quand = Date.now(); montrerAppel(o); } },
    decrocher: id => { const o = S.offres?.find(x => x.id === +id); if (!o) { dlg.close(); return toast('Il a raccroché.'); } Appels.voir(S, o); Appels.ouvrir(S, 'dg', o.de, 'appel', o.id); save(); conversation(); },
    refuserappel: id => { const o = S.offres?.find(x => x.id === +id); if (o) Appels.ignorer(S, o); dlg.close(); save(); draw(); toast('Appel refusé. Son offre reste dans ta boîte.'); },
    mail: id => { msel = +id || null; const m = S.mail.find(x => x.id === msel); if (m) m.lu = true; save(); draw(); if (matchMedia('(max-width:860px)').matches) scrollTo(0, 0); },
    mmenu: () => { mmenu = !mmenu; draw(); }, mfil: v => { mfil = v; mvus = PAGE9; draw(); }, mplus: () => { mvus += PAGE9; draw(); },
    mdos: d => { mmenu = false; mvus = PAGE9; mdos = d; msel = null; draw(); }, mdrap: id => { const m = S.mail.find(x => x.id === +id); m.drap = !m.drap; save(); draw(); },
    march: id => { const m = S.mail.find(x => x.id === +id); m.etat = m.etat === 'archive' ? 'recu' : 'archive'; msel = null; save(); draw(); },
    msup: id => { S.mail.find(x => x.id === +id).etat = 'supprime'; msel = null; save(); draw(); toast('Message supprimé.'); },
    mtoutlu: () => { S.mail.forEach(x => x.lu = true); save(); draw(); },
    entrevue: (id, n) => { const mot = Courrier.repondre(S, +id, +n); save(); draw(); if (mot) toast(mot); },
    poste: t => { if (!Carriere.accepter(S, +t)) return; undo = []; tab = 'bureau'; Vestiaire.assurer(S); Coulisses.assurer(S); save(); draw(true); },
    hostile: (i, e) => { const r = Carriere.repondre(S, +i, e === '1'); if (!r.ok) return toast(r.raison); save(); draw(); },
    hofr: i => feuille(+i), htri: k => { vueH.tri = k; draw(); }, hplus: () => { vueH.plus = true; draw(); },
    feusal: (i, d) => { const o = vueH.off[i]; o.sal = Math.max(Contrats.minimum(S.yr), Math.min(Contrats.maximum(S.yr, S), o.sal + +d)); feuille(+i); },
    feuenvoi: i => {
      const r = Carriere.offrir(S, +i, vueH.off[i]);
      if (!r.ok) return toast(r.raison);
      if (!r.accepte) return feuille(+i);
      delete vueH.off[i]; Reaction.signatures(S); save(); draw();
      if (r.juillet) { dlg.close(); scrollTo(0, 0); return toast('Il a signé ton offre. Son club a jusqu’à 18 h pour répondre.'); }
      suivreHostile(+i);
    }, suivreh: i => suivreHostile(+i),
    jourh: i => { const r = Carriere.lendemain(S, +i); Reaction.signatures(S); save(); draw(); if (r) reponseHostile([r]); else suivreHostile(+i); },
    histoire: (id, n) => { if (Chronique.repondre(S, +id, +n) === null) return; save(); draw(); },
    dose: n => { S.dose = +n; save(); draw(); }, bles: n => { S.blessures = +n; save(); draw(); },
    prol: (id, c) => { if (Courrier.prolongation(S, +id, c) !== null) { save(); draw(); } },
    vuelignes: v => { vueLignes = v; draw(); },
    groupe: v => { vueLignes = v === 'spe' ? 'spe' : 'trios'; if (v !== 'spe') groupeTel = v; draw(); },
    negrep: (i, k) => { if (!Negociation.repartition(S, +i, k)) toast('À ce salaire, il n’y a pas assez de jeu pour répartir autrement.'); save(); negocier(+i); },
    negan: (i, n, d) => { Negociation.saison(S, +i, +n, +d); save(); negocier(+i); },
    negsal: (i, d) => { const o = Negociation.dossier(S, +i).off; o.sal = Math.max(Contrats.minimum(S.yr), Math.min(Contrats.maximum(S.yr, S), o.sal + +d)); Negociation.ajusterPar(S, +i); save(); negocier(+i); },
    negcopier: i => { const p = P(+i), d = Negociation.dossier(S, +i), v = Negociation.demandes(S, p, d); Object.assign(d.off, { an: v.an, sal: v.sal, sb: v.sb, cl: v.cl, role: v.role }); Negociation.ajusterPar(S, +i); save(); negocier(+i); toast('Ton offre reprend ses demandes.'); },
    vc: k => { vueClass = k; draw(); }, autres52: () => { autres52 = !autres52; draw(); }, vue45: k => { vue45 = k; draw(); }, tri45: k => { tri45 = k; draw(); },
    loterie: q => {
      if (lg) { if (q === 'fin') { lg.lotPasse = cleLot(); lg.lot = 0; try { localStorage.setItem(cleLot(), '1'); } catch { } } else lg.lot = Math.max((lg.lot || 0) + 1, S.rep.dehors.length - 3); return draw(q === 'fin'); }
      if (q === 'fin') { S.rep.lotVue = true; salle.dernier = Date.now(); } else S.rep.lot = Math.max(S.rep.lot + 1, S.rep.dehors.length - 3); save(); draw(q === 'fin'); },
    fil: (id, n) => { const x = Chronique.reagir(S, +id, +n); if (x === null) return; save(); draw(); toast(x); },
    systeme: () => { Entraineurs.appliquer(S); save(); draw(); if (dlg.open && S.pers) ficheChef(S.bancs[S.me]); toast('Ton plan suit maintenant son système.'); },
    plafser: () => { undo.push(JSON.stringify(me().L)); const L = E.gameLines(S, S.me); for (const k of Object.keys(L)) if (me().L[k]) me().L[k] = JSON.parse(JSON.stringify(L[k])); save(); draw(); toast('Alignement ajusté sous le plafond des séries.'); },
    persvue: v => { vuePers = v; draw(); }, persgrp: g => { groupeP = g; posteP = ''; draw(); }, persposte: m => { posteP = m; tousChefs = false; draw(); }, cheftous: () => { tousChefs = true; draw(); },
    perscherche: m => { if (dlg.open) dlg.close(); tab = 'equipe'; sub.equipe = 'ent'; vuePers = 'lib'; posteP = m; groupeP = SOUTIEN.includes(m) ? 'sou' : 'ent'; draw(true); },
    finsete: () => finsEte33(), finslaisse: () => { S.pers.laisse = S.yr; dlg.close(); save(); draw(); toast('C’est noté : ils partent cet été.'); },
    staff: id => { armeP = null; const ct = parleContrat(); ficheP(+id); if (ct) versContrat(); }, chefp: i => { armeP = null; armeCoach = null; if (!dlg.open) ongletP = parleContrat() || /pour de bon/.test((courriel26()?.corps || []).join(' ')) ? 'ct' : 'ap'; ficheChef(+i); },
    persong: k => { ongletP = k; dlg.scrollTop = 0; dlg.querySelectorAll('[data-volet]').forEach(x => x.hidden = x.dataset.volet !== k); dlg.querySelectorAll('.onglets-f button').forEach(x => x.setAttribute('aria-pressed', x.dataset.a === `persong:${k}`)); if (large.matches) Pages.fiche(dlg); },
    persoff: (c, d) => { const p = Pe.trouver(S, offreP.id); if (c === 'an') { const r = offreP.sal / Pe.veut(S, p, offreP.an); offreP.an = Math.max(1, Math.min(4, offreP.an + +d)); offreP.sal = Math.round(Pe.veut(S, p, offreP.an) * r / 10) * 10; } else { const b = Pe.veut(S, p, offreP.an); offreP.sal = Math.max(Math.round(b * .7 / 10) * 10, Math.min(Math.round(b * 1.3 / 10) * 10, offreP.sal + +d)); } ficheP(p.id); },
    persenq: (id, q) => { const r = Pe.enquete(S, +id, q); if (!r.ok) return toast(r.raison); enqueteP = { id: +id, dit: r.dit }; save(); ficheP(+id); draw(); },
    persoffrir: id => { const r = Pe.offrir(S, +id, offreP.an, offreP.sal); save(); draw(); if (r.attente) { ficheP(+id); return toast('Offre envoyée. Réponse demain par courriel.'); } if (r.ok) dlg.close(); toast(r.ok ? r.mot : r.raison); draw(); },
    persprol: id => { const n = id === 'chef' ? id : +id, refaire = () => id === 'chef' ? ficheChef(S.bancs[S.me]) : ficheP(n); if (armeP !== n) { armeP = n; const y = dlg.scrollTop; refaire(); dlg.scrollTop = y; return; } armeP = null; const r = Pe.prolonger(S, n); if (!r.ok) return toast(r.raison); save(); draw(); refaire(); toast(`${r.nom} prolonge de 2 ans.${r.refuse ? ` ${r.refuse} devra chercher ailleurs.` : ''}`); },
    persviref: id => licencier(id === 'chef' ? id : +id), perspar: v => { renvoiP.par = v; licencier(renvoiP.de); },
    persvire: () => { const id = renvoiP.de; renvoiP.arme = false; if (id === 'chef') { if (renvoiP.par === 'libre') return act.perscherche('che'); const r = Pe.interim(S, +renvoiP.par); if (!r.ok) return toast(r.raison); News.note(S, `${r.ancien} ${Entraineurs.femme(Entraineurs.parNom(S, r.ancien)) ? 'congédiée' : 'congédié'}. ${r.neuf} prend les commandes par intérim.`); Reaction.limogeage(S, r.ancien, r.neuf); save(); dlg.close(); draw(true); return toast(`${r.neuf} prend le banc par intérim.`); } const r = Pe.congedier(S, id); if (!r.ok) return toast(r.raison); save(); dlg.close(); draw(); toast(`${r.nom} ne travaille plus pour toi.`); },
    persconf: () => { if (armeP !== 'conf') { armeP = 'conf'; return ficheChef(S.bancs[S.me]); } armeP = null; const r = Pe.confirmer(S); if (!r.ok) return toast(r.raison); News.note(S, `${r.nom} n’est plus intérimaire : le banc est ${Entraineurs.femme(Entraineurs.coach(S)) ? 'à elle' : 'à lui'}.`); save(); draw(); ficheChef(S.bancs[S.me]); toast(`${r.nom} est ${Entraineurs.femme(Entraineurs.coach(S)) ? 'ton entraîneuse-chef' : 'ton entraîneur-chef'}.`); },
    persatt: q => { const m = Pe.attend(S)?.p.m, r = Pe.repondre(S, q); if (!r) return; save();
      // Le poste est vide : on arrive sur les personnes qui peuvent le prendre
      if (r.ok && q === 'partir' && m) act.perscherche(m); else draw(); toast(r.ok ? r.mot : r.raison); },
    'embaucher-coach': i => { if (armeCoach !== +i) { armeCoach = +i; if (S.pers) { const y = dlg.scrollTop; ficheChef(+i); dlg.scrollTop = y; return; } return draw(); } armeCoach = null; const r = S.pers ? Pe.engagerChef(S, +i) : Entraineurs.congedier(S, +i); if (!r.ok) return toast(r.raison); News.note(S, `${r.ancien} ${Entraineurs.femme(Entraineurs.parNom(S, r.ancien)) ? 'congédiée' : 'congédié'}. ${r.neuf} prend les commandes.`); Reaction.limogeage(S, r.ancien, r.neuf); save(); draw(true); toast(`${r.neuf} est ${Entraineurs.femme(Entraineurs.coach(S)) ? 'ta nouvelle entraîneuse-chef' : 'ton nouvel entraîneur-chef'}.`); },
    diagtaire: () => { Diagnostic.taire(S); save(); draw(); },
    diagtac: (k, v) => { me().T[k] = k === 'phys' ? +v : v; Diagnostic.taire(S); save(); draw(); toast(k === 'phys' ? 'C’est passé aux joueurs : on reste loin du cachot.' : `${E.TAC[k].n} : ${E.TAC[k].o[v][0]}.`); },
    diagplace: (a, b) => { undo.push(JSON.stringify(me().L)); if (!Diagnostic.placer(S, +a, +b)) { undo.pop(); return toast('Ce changement n’est plus possible.'); } Diagnostic.taire(S); save(); draw(); toast(`${P(+b).l} prend la place de ${P(+a).l}.`); },
    diaggardien: i => { me().gs = { yr: S.yr, d: S.d, g: +i }; Diagnostic.taire(S); save(); draw(); toast(`${P(+i).l} sera devant le filet au prochain match.`); },
    tacn: (k, v) => { me().T[k] = +v; save(); draw(); },
    tac: (k, v) => { me().T[k] = v; save(); draw(); }, sim, play,
    jeu60: k => { const x = Plans.rapport(S); if (!x) return; E.choisirJeu(S, S.me, x.adv, k); save(); const y = dlg.scrollTop; avant53(); dlg.scrollTop = y; }, klaxon60: v => { try { localStorage.setItem(CLE_KLAXON, v ?? (klaxonOn() ? 0 : 1)); } catch { return toast('Impossible de garder ce choix sur cet appareil.'); } if (klaxonOn()) klaxon(1); else taireKlaxon(); if (live.open) boutonKlaxon(); else draw(); },
    avant53, duel53: (q, n) => { Plans.choisir(S, q, +n); save(); const y = dlg.scrollTop; avant53(); dlg.scrollTop = y; },
    autres53: c => fenetre(Plans.POSTES.find(x => x[0] === c)[1], `<ul class="mv9 ca36">${Plans.poste(S, c).autres.map(espoir53).join('')}</ul>`),
    decider53: () => { decider53 = !decider53; draw(true); }, poste53: c => { poste53 = c; draw(); },
    voir65: () => { if (film || M.over) return; try { localStorage.setItem(CLE_ANIM, '2'); } catch { /* « Tout » par défaut sans mémoire locale */ } speed = 420; run(); ctl(); },
    avis65: () => { try { localStorage.setItem('warroom.avis65', '1'); } catch { /* l'avis reviendra */ } document.querySelector('.avis65')?.remove(); },
    passerfilm: () => film?.passer(), animations: v => { try { localStorage.setItem(CLE_ANIM, v); } catch { return toast('Impossible de garder ce choix sur cet appareil.'); } draw(); },
    pause: () => { if (film) return film.basculer(); if (clock) { clearTimeout(clock); clock = null; ctl(); } else run(); }, speed: v => { speed = +v; if (film?.direct && speed < 200) { const va = !film.pause; if (film.fermer()) return; if (va && !M.over) return run(); } if (clock) run(); else ctl(); }, skip: () => { clearTimeout(clock); clock = null; arretR?.(); arretR = null; ecranReprise(false); M.run(); filmsVus = (M.films || []).length; paint(); ctl(); },
    tarret: () => { if (M && !M.over && M.tempsArret(my)) { if (film?.direct) film.basculer(true); if (clock) { clearTimeout(clock); clock = null; } paint(); ctl(); } },
    banc: () => { choisi = null; banc(); }, bsel: i => bsel(+i), clouer: i => clouer(+i), suivreconseil: (a, b) => { permuter(+a, +b); finConseil(); paint(); toast('Changement fait, pour ce match.'); }, passerconseil: () => finConseil(), gswap: () => { if (!M.over) M.swapGoalie(my); paint(); }, gpull: () => { const s = M.sd[my]; s.man = !s.pulled; s.pulled = s.man; paint(); },
    liveend: () => { const avant = S.nArt || 0, o = Trade.jouer(S, M).offre; M = null; live.close(); save(); tab = 'bureau'; draw(true); annoncer(avant, o); },
    oui: id => { const r = Trade.accepter(S, +id); if (r) issueOffre(id, 'oui'); if (dlg.open) dlg.close(); if (!r) return toast('Cette offre n’est plus valide.'); undo = []; save(); draw(); toast(r.arrive ? `Échange conclu : ${r.arrive.l} se joint à ton équipe.` : 'Échange conclu.'); },
    non: id => { Trade.refuser(S, +id); issueOffre(id, 'non'); if (dlg.open) dlg.close(); save(); draw(); toast('Offre refusée.'); },
    evt: n => { const mot = Recits.regler(S, +n); save(); draw(); if (mot) toast(mot); }, chandail: (i, oui) => { Recits.honorer(S, +i, oui === '1'); save(); draw(); if (oui === '1') toast('Le chandail monte dans les hauteurs.'); }, soumettre, trois: (q, x) => q ? gesteTrois(q, x) : trois(), viser: j => viser(+j), negocier: i => negocier(+i), signer: i => signer(+i), rompre: i => { Negociation.rompre(S, +i); save(); negocier(+i); },
    ltir: i => geste(Gestion.placer(S, +i), 'Placé sur la liste des blessés à long terme.'), activer: i => geste(Gestion.activer(S, +i), 'Joueur activé.'),
    reclamer: i => { const x = Gestion.reclamer(S, +i); if (!x.ok) return toast(x.raison); save(); draw(); toast(x.reclame ? 'Réclamation déposée. Réponse à la prochaine journée.' : 'Réclamation retirée.'); },
    arbitrage: (i, an) => { const x = Gestion.audience(S, +i, +an); if (!x.ok) return toast(x.raison); save(); draw(); if (x.signe) { dlg.close(); toast(`L’arbitre tranche à ${M$(x.sal)}.`); } else player(+i); },
    arbaccepter: i => geste(Gestion.accepter(S, +i), 'Contrat signé.'), arbrefuser: i => geste(Gestion.desister(S, +i), 'Il devient agent libre.'),
    qualifier: i => geste(Contrats.qualifier(S, +i), 'Offre qualificative acceptée.'), racheter: i => { const x = Contrats.racheter(S, +i); if (x.ok) News.note(S, x.reclame !== undefined ? `${full(P(+i))} réclamé au ballottage par ${T(x.reclame).city}.` : `Contrat de ${full(P(+i))} racheté.`); geste(x, x.ok && x.reclame !== undefined ? `${T(x.reclame).city} le réclame au ballottage : aucun frais.` : 'Contrat racheté.'); },
    laisser: i => { Contrats.laisser(S, +i); dlg.close(); save(); draw(); }, modifier: id => modifier(+id), voir: v => { tab = 'equipe'; versEquipe(v); draw(true); },
    completer: () => { Contrats.completer(S, S.me); save(); draw(); toast('Positions manquantes comblées.'); },
    commencer: () => { if (!Contrats.commencer(S)) return; S.pred = E.table(S).map(x => x.t); Camp.ouvrir(S); tab = 'bureau'; sub.bureau = 'auj'; undo = []; save(); draw(true); },
    libv: k => { vueLib = k; draw(); }, som: n => { vueSom = vueSom === +n ? -1 : +n; draw(); }, lib2v: () => { lib2v = !lib2v; draw(); }, finpos: k => { posFin = k; draw(); }, offre: id => voirOffre(+id), retourdl: () => { tab = 'bureau'; sub.bureau = 'auj'; draw(true); }, offres: () => { tab = 'equipe'; versEquipe('ech'); draw(true); },
    art: id => article(+id), maj: () => majeurs(), popups: () => { S.nopop = !S.nopop; save(); draw(); }, toutlu: () => { S.art.forEach(a => a.lu = true); save(); draw(); },
    sem: (q, a, b) => gesteSemaine(q, a, b),
    replay: () => { if (Niveaux.delegue(S, 'rep')) { if (!S.rep) Niveaux.tenir(S); } else if (Semaine.actif(S) && !Semaine.ouvrir(S)) return; if (Semaine.enCours(S)) return gesteSemaine('ouvrir'); Repechage.ouvrir(S, true); salle = { pause: false, vite: 0, reste: TEMPS, tour: -1, vu: null, dernier: Date.now() }; tab = 'bureau'; save(); draw(true); },
    salle: (q, k) => gesteSalle(q, k), pex: (q, k) => gesteEchangeRep(q, k), repecher: i => { if (dlg.open) dlg.close(); if (lg) Ligue.choisir(S, S.me, +i); else Repechage.repecher(S, +i, true); salle.dernier = Date.now(); save(); draw(); }, adjoint: () => { if (lg) Ligue.adjoint(S, S.me); else Repechage.choisirAuto(S); salle.dernier = Date.now(); save(); draw(); }, toutrep: () => { if (lg) return; Repechage.finir(S); save(); draw(true); },
    rec: (k, v) => { RECRU[k] = k === 'region' || k === 'n' ? +v : v || ''; if (k !== 'n') RECRU.n = 12; draw(); },
    courriel: vue => compteCourriel(vue || 'creer'),
    confirmer50: () => Nuage.confirmer(LG).then(ok => { if (ok) { compte.verifie = true; draw(); } toast(ok ? 'Ton courriel est confirmé.' : 'Lien envoyé. Regarde aussi dans les indésirables.'); }).catch(e => toast(MOTS50[Nuage.motif(e)])),
    connecter: () => {
      const rate = e => { essai = `La connexion n’a pas abouti (${e.code || e.message}).` + (e.code === 'auth/popup-blocked' ? ' Autorise les fenêtres pop-up pour ce site, puis réessaie.' : '') + (/native code/.test(String(window.open)) ? '' : ' Fonction d’ouverture remplacée.'); if (enPorte()) porte(); else toast(essai); };
      Nuage.connecter().catch(rate);
      essai = 'La fenêtre Google ne s’ouvre pas ou reste bloquée ? Crée un compte avec ton courriel, ou joue sans compte.'; if (enPorte()) porte();
    },
    langue: k => { retenirLangue(k); if ((k === 'en') === ANGLAIS) return draw(true); if (S && !lg) save(); location.href = k === 'en' ? 'en.html' : './'; },
    sanscompte: () => { retenirSans(true); draw(true); },
    lgcreer: () => fenetre('Créer une ligue', `<p>La ligue part d’une saison neuve. Ta partie solo ne change pas.</p><label for="lg-club">Ton club<select id="lg-club">${listeClubs(-1, S ? S.me : pickMe ?? 0)}</select></label><label for="lg-delai">Si ton ami tarde à être prêt<select id="lg-delai"><option value="24">La semaine avance après 24 h</option><option value="48" selected>La semaine avance après 48 h</option><option value="72">La semaine avance après 72 h</option><option value="0">La ligue attend toujours</option></select></label><div class="row" style="margin-top:12px"><button class="btn" data-a="lgouvrir">Créer la ligue</button></div>`),
    lgouvrir: () => { toast('Création de la ligue…'); creerLigue().catch(rate2); },
    lgcode: () => fenetre('Rejoindre une ligue', '<label for="lg-code">Code de la ligue<input type="text" id="lg-code" maxlength="10" placeholder="WR-XXXXX" autocapitalize="characters"></label><div class="row" style="margin-top:12px"><button class="btn" data-a="lgchercher">Chercher</button></div>'),
    lgchercher: () => { chercherLigue().catch(rate2); }, lgjoindre: () => { toast('Inscription…'); joindreLigue().catch(rate2); },
    lgfinir: () => { terminerInscription(lg.code).catch(rate2); }, lgsortir: () => sortir(),
    lgpret: force => { if (!force && !['limite', 'juillet', 'camp'].includes(Ligue.etape(S)) && avantSim('pret')) return; const prets = { ...(lg.fiche.prets || {}), [S.me]: Date.now() }; salle2().changer(lg.code, { [`prets.${S.me}`]: prets[S.me] }).then(() => { lg.fiche = { ...lg.fiche, prets }; draw(); avancerSiPret(); }).catch(rate2); },
    lgecrire: () => ecrireAuDg(), lgrepondre: id => { const m = S.mail.find(x => x.id === +id); ecrireAuDg(/^Re : /.test(m.suj) ? m.suj : `Re : ${m.suj}`); },
    lgenvoyer: () => { const r = Ligue.ecrire(S, S.me, autreDg(), $('lg-sujet').value, $('lg-texte').value); if (!r.ok) return toast(r.raison); save(); dlg.close(); toast('Message envoyé.'); },
    deconnecter: async () => { retenirSans(false); if (nonEnvoye && cloudOK) await Promise.race([cloud(), new Promise(r => setTimeout(r, 4000))]).catch(() => { }); return Nuage.deconnecter(); },
    secours: () => ouvrirSecours(), copieprend: i => reprendreCopie(+i), avisferme: () => { $('avis-sauv').hidden = true; },
    sauvessai: () => { $('avis-sauv').hidden = true; alerteVue = ''; echecs = 2; toast('Nouvel essai…'); return cloudOK ? cloud() : relier(compte, db); },
    signaler: () => signaler(), sigenvoi: () => envoyerRapport(), sigcopie: () => copierRapport(),
    effacer: () => { if (confirm('Effacer ta sauvegarde en ligne et ton compte du jeu ? La partie sur cet appareil reste.')) Nuage.effacer().then(fait => fait ? toast('Ta sauvegarde en ligne et ton compte sont effacés.') : fenetre('Reconnecte-toi d’abord', '<div class="pad"><p>Par sécurité, un compte s’efface seulement juste après une connexion. Le tien n’est pas encore effacé.</p><p>Reconnecte-toi, puis touche Effacer dans les quatre minutes.</p></div>')).catch(() => toast('L’effacement a échoué. Réessaie avec une connexion.')); },
    tournee: id => { const r = Depistage.tournee(S, +id); if (!r.ok) return toast(r.raison); dlg.close(); save(); draw(); },
    voirdep: () => { sub.equipe = 'dep'; sub.dep = 'dep'; draw(true); }, depvue: v => { if (dlg.open) dlg.close(); tab = 'equipe'; sub.equipe = 'ent'; groupeP = 'dep'; vuePers = v; draw(true); }, depprol: id => { if (armeP !== `d${id}`) { armeP = `d${id}`; const y = dlg.scrollTop; fenetreScout(+id); dlg.scrollTop = y; return; } armeP = null; const r = Depistage.prolonger(S, +id); if (!r.ok) return toast(r.raison); save(); draw(); fenetreScout(+id); toast(`${r.nom} prolonge de 2 ans.`); },
    virer: id => { if (S.pers && armeP !== `v${id}`) { armeP = `v${id}`; const y = dlg.scrollTop; fenetreScout(+id); dlg.scrollTop = y + 60; return; } armeP = null; const r = Depistage.congedier(S, +id); if (!r.ok) return toast(r.raison); dlg.close(); save(); draw(); toast('Dépisteur congédié.'); },
    embdep: id => { const r = Depistage.embaucher(S, +id); if (!r.ok) return toast(r.raison); if (dlg.open) dlg.close(); vuePers = 'eq'; save(); draw(); toast('Dépisteur embauché. Envoie-le quelque part.'); },
    scout: id => { armeP = null; fenetreScout(+id); }, adjdep: () => { refusDep = new Set(); refusDep.montre = true; draw(); }, adjnon: () => { refusDep = new Set(); draw(); },
    trajet: (oui, id) => { if (!+oui) refusDep.add(+id); draw(); },
    partir: () => { let n = 0; for (const x of propositions()) if (Depistage.envoyer(S, x.id, x.ville).ok) n++; refusDep = new Set(); save(); draw(); toast(`${n} dépisteur${n > 1 ? 's' : ''} en route.`); },
    tbl: (quoi, id) => gesteTable(quoi, id), prix: () => demanderPrix(), contre: quoi => gesteContre(quoi),
    incertain: i => { versMatch = false; incertain(+i); }, incchauffe: i => { const r = Incertains.echauffement(S, +i); if (!r.ok) return toast(r.raison); save(); draw(); incertain(+i); },
    incjoue: i => finIncertain(+i, true), increpos: i => finIncertain(+i, false),
    gardien: i => { me().gs = { yr: S.yr, d: S.d, g: +i }; save(); draw(); },
    prio: i => { const r = Ferme.prioriser(S, +i); if (!r.ok) return toast(r.raison); save(); draw(); },
    regler: (k, v) => { dlg.close(); vuAvant = ''; act[k](v); }, quandmeme: n => { dlg.close(); if (n === 'pret') act.lgpret(true); else sim(n, true); },
    autodep: () => { Depistage.assurer(S); S.dep.auto = !S.dep.auto; delete S.dep.vu; refusDep = new Set(); let n = 0; if (S.dep.auto) { const rangs = Repechage.rangs(S); n = Depistage.gerer(S, p => 1 / (1 + rangs.get(p.i) / 20), p => Repechage.connu(S, p)); } save(); draw(); toast(S.dep.auto ? `Ton adjoint s’en occupe.${n ? ` ${n} dépisteur${n > 1 ? 's' : ''} en route.` : ''}` : 'Tu reprends le dépistage.'); },
    offrirj: i => { const r = Trade.solliciter(S, +i); if (!r.ok) return toast(r.raison); save(); draw(); toast(r.n ? `${r.n} offre${r.n > 1 ? 's' : ''} reçue${r.n > 1 ? 's' : ''} pour ${P(+i).l}.` : `Personne ne mord pour ${P(+i).l} pour le moment.`); },
    bloc: i => { const r = Trade.annoncer(S, +i); if (!r.ok) return toast(r.raison); save(); const fiche = dlg.open; draw(); if (fiche) player(+i); toast(r.retire ? 'Retiré du bloc.' : `${P(+i).l} est annoncé disponible.`); },
    bloccote: k => { vueBloc.cote = k; draw(); }, blocchoix: id => { const r = Trade.annoncerChoix(S, +id); if (!r.ok) return toast(r.raison); save(); draw(); }, viserchoix: (t, id) => { prop = { ...tableVide(+t), cl: [+id], cote: 'moi' }; tab = 'equipe'; versEquipe('ech'); draw(true); montrerOffre(); },
    dlh: () => {
      const d = Trade.avancerLimite(S); if (!d) return; save(); draw(); if (d.fini) return toast('15 h : le marché est fermé. Tu peux reprendre la saison.');
      // Une offre de l'heure : le téléphone sonne
      const o = !S.nopop && !dlg.open && (S.offres || []).find(o => o.appel && !Appels.connue(S, o) && Trade.valide(S, o)); if (o) voirOffre(o.id);
    },
    reac: () => montrerReac(),
    campj: () => { if (!Camp.avancer(S)) return; save(); draw(); }, campinv: i => { const r = Camp.inviter(S, +i); if (!r.ok) return toast(r.raison); if (r.refus) toast(`${P(+i).l} a choisi un autre camp.`); save(); draw(); }, campconseil: () => { Camp.conseil(S); save(); draw(); }, campg: i => { Camp.basculer(S, +i); save(); draw(); },
    campfin: () => { const r = Camp.terminer(S); if (!r.ok) return toast(r.raison); save(); draw(true); fenetre('Fin du camp', `<ul class="ls">${r.bilan.map(x => `<li><span class="g">${esc(x)}</span></li>`).join('')}</ul>`); },
    retoffre: i => { Negociation.retirerOffre(S, +i); save(); negocier(+i); toast('Offre retirée.'); },
    tel8: v => { try { localStorage.setItem(CLE_TEL, v); } catch { return toast('Impossible de garder ce choix sur cet appareil.'); } draw(); },
    pas: v => {
      if (v === 'revoir') { S.pas = { v: mine().length ? 4 : 0 }; tab = 'bureau'; sub.bureau = 'auj'; }
      else if (!S.pas) return;
      else if (v === 'ferme') { if (pasIci() >= 0) toast('Guide fermé. Tu peux le rouvrir dans Réglages.'); delete S.pas; }
      else if (v === 'passe') { S.pas.v |= 1 << pasIci(); delete S.pas.der; }
      else if (v === 'va') { const x = PAS[pasIci()]; if (x[4]) x[4](); else { const b = document.querySelector('[data-a="play"]') || document.querySelector('[data-a="sim:match"]'); return b ? b.click() : toast('Aucun match à jouer pour le moment.'); } }
      save(); draw(v !== 'passe');
    },
    tel8o: v => { telOnglet = v; draw(); },
    ctrv: v => { vueCtr = v; draw(); }, voirctr: v => { act.voir('ctr'); vueCtr = v; draw(true); },
    jf2: v => { vueJF.v2 = +v; draw(); },
    jfh: () => { const d = Contrats.avancerJuillet(S); if (!d) return; Reaction.signatures(S); save(); draw(); const hs = (d.hostiles || []).filter(x => x.de === S.me); if (hs.length) reponseHostile(hs); if (d.fini) toast('18 h : la première journée est terminée.'); },
    jfv: k => { vueJF.o = k; draw(); }, jfretirer: i => { Contrats.retirer(S, +i); save(); draw(); },
    dlv: k => { vueDL.o = k; draw(); }, dlpos: k => { vueDL.pos = k || ''; draw(); },
    jaser: i => discussion(+i), causer: (i, k) => { const r = Vestiaire.causer(S, +i, k); if (!r.ok) return toast(r.raison); save(); draw(); discussion(+i, r); },
    suivre: i => { const r = Repechage.suivre(S, +i); if (!r.ok) return toast(r.raison); const fiche = dlg.open; save(); draw(); if (fiche) player(+i); },
    lever: i => { const r = Coulisses.demanderLever(S, +i); if (!r.ok) return toast(r.raison); save(); draw(); player(+i); toast(r.mot); },
    embauche: (i, r) => { const x = Coulisses.embaucher(S, +i, r); if (!x.ok) return toast(x.raison); save(); draw(); if (dlg.open) dlg.close(); toast(`${P(+i).f} ${P(+i).l} joint l’organisation.`); },
    presse: n => { const s = Vestiaire.repondre(S, +n); save(); draw(); if (s) toast(s); },
    vf: v => { vfiltre = v; draw(); }, vong: v => { vong = v; draw(); },
    partants: () => { vong = 'joueurs'; vfiltre = 'regler'; tab = 'equipe'; sub.equipe = 'vest'; draw(true); },
    texto: i => { const r = Vestiaire.ecrire(S, +i); if (!r.ok) return toast(r.raison); save(); textos(+i); },
    texter: (i, k) => { if (!Vestiaire.texter(S, +i, k)) return; save(); draw(); textos(+i, true); },
    chercher: i => { const l = Trade.chercher(S, +i); save(); if (dlg.open) dlg.close(); draw(); if (!l.length) return toast(Trade.ouvert(S) ? 'Aucun club ne mord pour l’instant. Réessaie dans quelques jours.' : 'Le marché des échanges est fermé pour le moment.'); toast(`${l.length} club${l.length > 1 ? 's' : ''} répond${l.length > 1 ? 'ent' : ''}.`); act.offres(); },
    ignorer: i => { const r = Vestiaire.ignorer(S, +i); if (!r) return; save(); draw(); toast(r.fuite ? 'Ça sort dans les médias.' : 'Il encaisse. Son moral baisse.'); },
    releve: () => montrerReleve(),
    releveajuster: () => { reglerReleve(); act.voir('trios'); },
    adj: v => { S.adjointBlesses = !!+v; const r = Gestion.adjoint(S); if (r && !r.rien) Courrier.adjoint(S, r); save(); draw(); },
    soins: i => montrerSoins(+i), soinvu: (i, cle) => { const d = dlg.querySelector('.db'), h = dlg.scrollTop, k = d?.scrollTop; montrerSoins(+i, cle); dlg.scrollTop = h; const e = dlg.querySelector('.db'); if (e) e.scrollTop = k || 0; }, soin: (i, cle) => { const r = Gestion.soigner(S, +i, cle); if (!r.ok) return toast(r.raison); dlg.close(); save(); draw(); toast(`${P(+i).l} : ${r.suite}.`); },
    releveok: () => { reglerReleve(); toast('Changements faits.'); },
    retablir: () => { const r = Gestion.retablir(S); if (!r.ok) return toast(r.raison); save(); draw(); toast(r.complet ? 'Alignement d’avant remis.' : 'Des joueurs sont partis : meilleur alignement mis en place.'); },
    labo: () => fenetre('Travail individuel', labo9()), laboc: (i, k) => { const x = Travail.commencer(S, +i, +k); if (!x.ok) return toast(x.raison); save(); draw(); fenetre('Travail individuel', labo9()); toast(`${P(+i).l} travaille : ${x.nom.toLowerCase()}.`); },
    mentorat: () => choisirJeune(), mjeune: j => choisirMentor(+j), mjumeler: (m, j) => { const r = Relations.jumeler(S, +m, +j); if (!r.ok) return toast(r.raison); dlg.close(); save(); draw(); toast(`${P(+m).l} prend ${P(+j).l} sous son aile.`); }, mseparer: j => { if (!Relations.separer(S, +j)) return; save(); draw(); toast('Jumelage terminé.'); },
    accueil: () => accueil9(), saluer: (i, oui) => { const ok = Relations.saluer(S, +i, oui === '1'); dlg.close(); if (!ok) return; save(); draw(); toast(oui === '1' ? 'La vidéo sera prête pour ce soir.' : 'Un match comme un autre.'); },
    rentree: () => { entree48 = !!S.rentree?.att?.rep.length; conference(); }, confmoi: () => { entree48 = true; conference(); dlg.scrollTop = 0; }, confnon: () => { const r = Rentree.laisser(S); if (!r) return; save(); draw(); apresConf(r); },
    confrep: n => { entree48 = true; const r = Rentree.repondre(S, n === 'tous' ? n : +n); save(); if (r) { draw(); apresConf(r); } else conference(); dlg.scrollTop = 0; },
    rival: () => coupRival(), rivalrep: k => { const r = Rival.repondre(S, k); if (!r) return; save(); dlg.close(); draw(); if (r.k === 'vise' && k === 'signe') return act.negocier(r.i); toast(r.texte); },
    autreclub: () => offrePoste(), offreposte: k => { if (k === 'oui') { const x = Poste.attend(S); if (!x) return; return fenetre('Tu pars pour de bon ?', `<p>Tu quittes ${esc(x.ici.ville)} pour ${esc(x.ville)}. Tu ne pourras pas revenir en arrière.</p><div class="pied9"><button class="btn" data-a="offreposte:sur">Prendre ce poste</button><button class="btn alt" data-a="autreclub">Retour</button></div>`); }
      const r = Poste.repondre(S, k === 'sur' ? 'oui' : k); if (!r) return; if (r.parti) { undo = []; tab = 'bureau'; Vestiaire.assurer(S); Coulisses.assurer(S); } save(); dlg.close(); draw(!!r.parti); toast(r.texte); },
    vision: () => parlerVision(), visionrep: k => { if (!Vision.repondre(S, k)) return; save(); dlg.close(); draw(); toast(k === 'g' ? 'Le propriétaire compte sur toi.' : `Nouvelle vision : ${Vision.suivi(S).texte.toLowerCase()}.`); },
    objectif: () => reviserBut(), objrev: k => { if (!Rentree.reviser(S, k)) return; save(); dlg.close(); draw(); toast(k === 'g' ? 'Ton objectif reste le même.' : `Nouvel objectif : ${S.obj.texte.toLowerCase()}.`); },
    micro: () => { micPris = false; micro(); }, micmoi: () => { micPris = true; micro(); }, micrep: n => { micPris = true; const r = Micro.repondre(S, n === 'rien' ? n : +n); save(); if (r) { micPris = false; draw(); apresMicro(r); } else { micro(); dlg.scrollTop = 0; } },
    miclui: () => { const r = Micro.laisser(S, true); if (!r) return; save(); draw(); apresMicro(r); }, micreac: k => { const r = Micro.reagir(S, k); if (!r) return; save(); draw(); apresMicro(r); }, micapres: k => { const r = Micro.rattraper(S, k); if (!r) return; save(); draw(); apresMicro(r); },
    moment: () => { choixM = null; moment(); }, momentchoix: k => { const y = dlg.scrollTop; choixM = k; moment(); dlg.scrollTop = y; }, momentok: () => { const r = Vie.decider(S, choixM); if (!r) return; choixM = null; save(); draw(); lendemain24(r); }, momentcap: () => { const r = Vie.laisser(S); if (!r) return; save(); draw(); lendemain24(r); },
    chambre: () => { motChambre = null; gesteChambre = 'rien'; chambre(); }, chambremot: v => { const y = dlg.scrollTop; motChambre = v; chambre(); dlg.scrollTop = y; }, chambregeste: v => { const y = dlg.scrollTop; gesteChambre = v; chambre(); dlg.scrollTop = y; },
    chambreparler: () => { const r = Chambre.parler(S, motChambre, gesteChambre); if (!r.ok) return toast(r.raison); motChambre = null; save(); draw(); apresChambre(r); },
    mouvauto: () => mouvementsAuto(), mouvfaire: q => { if (planMvt) faireMouvements(q === 'surs' ? planMvt.plan.filter(m => !m.risques.length) : planMvt.plan); },
    mvt: v => { mvt = v; armeMvt = null; draw(); },
    // Un joueur qui doit passer au ballottage peut être perdu : on demande un second toucher
    descendre: i => { i = +i; if (Ferme.ballottage(P(i)) && armeMvt !== i) { armeMvt = i; draw(); return toast('Il doit passer au ballottage : touche encore pour confirmer.'); } armeMvt = null; renvoyer(i); },
    renvoyer19: i => renvoyer(+i, true),
    renvoyer: i => { i = +i; const b = dlg.querySelector('[data-a^="renvoyer:"]'); if (b && Ferme.ballottage(P(i)) && !b.dataset.sur) { b.dataset.sur = 1; b.classList.remove('alt'); b.textContent = 'Confirmer le ballottage'; return toast('Une autre équipe peut le réclamer : touche encore pour confirmer.'); } renvoyer(i); }, rappeler: i => { const x = Ferme.rappeler(S, +i); if (x.ok) News.note(S, `${full(P(+i))} rappelé du club-école.`); geste(x, 'Joueur rappelé.'); }, ecole: i => geste(Repechage.signer(S, +i, S.me, true), 'Signé et envoyé au club-école.'),
    avisjr: () => { const r = Repechage.suivreAvis(S); save(); draw(); fenetre('C’est réglé', `${r.faits.length ? `<ul class="ls">${r.faits.map(p => `<li><span class="g">${full(p)}</span><span>${p.t === S.me ? 'Avec toi' : p.t === -3 ? 'Prêt à signer' : p.ato ? 'Essai au club-école' : 'Club-école'}</span></li>`).join('')}</ul>` : ''}${r.refus.map(([p, m]) => `<p class="neg">${full(p)} : ${esc(m)}</p>`).join('')}`); },
    parlerjr: i => parlerEspoir(+i),
    tonjr: (i, k) => { const r = Espoirs.convaincre(S, +i, k); save(); draw(); if (r.encore) parlerEspoir(+i); else ficheEspoir(P(+i)); toast(r.ok ? r.texte : r.raison); },
    droitsjr: i => { if (dlg.open) dlg.close(); prop = { ...tableVide(prop.t), cote: 'eux', cm: [Repechage.DROIT + +i], vues: { moi: 'd' } }; tab = 'equipe'; versEquipe('ech'); draw(true); },
    visdroit: i => { if (dlg.open) dlg.close(); prop = { ...tableVide(P(+i).droits), cote: 'moi', cl: [Repechage.DROIT + +i], vues: { eux: 'd' } }; tab = 'equipe'; versEquipe('ech'); draw(true); },
    offreuni: i => { const r = Espoirs.offrir(S, +i); if (!r.ok) return toast(r.raison); const f = dlg.open; save(); draw(); if (f) ficheEspoir(P(+i)); toast(r.retire ? 'Offre retirée.' : 'Offre envoyée. Il te répond dans quelques jours.'); },
    essai: i => geste(Repechage.essayer(S, +i), 'À l’essai au club-école jusqu’à la fin de la saison.'),
    reste: i => geste(Repechage.reserver(S, +i), 'Contrat signé. Il finit sa saison junior.'),
    espoir: i => { const deja = P(+i).k?.an > 0; geste(Repechage.signer(S, +i), deja ? 'De retour dans l’équipe.' : 'Contrat d’entrée signé.'); },
    finsj: () => finsJoueurs38(), fermer: ok => { if (ok !== 'oui' && !lg && Repechage.termine(S) && finsJ38().length) return finsJoueurs38(true); if (dlg.open) dlg.close(); if (Repechage.termine(S)) Semaine.noter(S); if (!Repechage.fermer(S)) return; Semaine.ranger(S); semOuvre = false; Recits.archiver(S); Entraineurs.intersaison(S); E.replay(S); Contrats.ouvrir(S); Coulisses.intersaison(S); Carriere.intersaison(S); Recits.chandails(S); Repechage.entreSaison(S); Repechage.assurer(S); S.art = []; S.vus = []; S.offres = []; Retraite.ete(S); Contrats.ouvrirJuillet(S); prop = tableVide(null); S.P.forEach(p => delete p.ech); undo = []; save(); draw(true); const x = Retraite.bilanEte(S); if (x.moi.length || x.restes.length || x.staff.length) retraites33(); }, retraites: () => retraites33(), adieu: i => adieu33(+i), poste33: i => adieu33(+i, true), reset: () => ask('Nouvelle ligue?', 'Effacer et recommencer', 'reset2'), reset2: () => { dlg.close(); S = null; start(); scrollTo(0, 0); },
    hold: v => { const autre = hold; if (v === '1') { S = hold; keep(); marquer(S); } else marquer({ gid: S.gid, ts: autre.ts }); hold = false; if (v === '0') save(); draw(true); }
  };
  /* Une fiche ouverte depuis une autre : le bouton Précédent et la flèche ramènent à la première.
     ouverte : l'action qui a ouvert la fenêtre affichée ; pile : celles d'avant, avec leur défilement */
  const FICHES = ['player', 'team', 'box', 'art'];
  let pile = [], ouverte = null, defil = 0, avantClic = null;
  // Un appel, une offre ou une négociation : on garde la fenêtre telle quelle pour la remettre après la fiche
  const garder9 = () => ({ noeuds: [...dlg.childNodes], classe: dlg.className, donnees: { ...dlg.dataset }, bas: dlg.querySelector('.db')?.scrollTop || 0 });
  function remettre9(x) {
    dlg.replaceChildren(...x.noeuds); dlg.className = x.classe;
    for (const k of Object.keys(dlg.dataset)) delete dlg.dataset[k];
    Object.assign(dlg.dataset, x.donnees); const b = dlg.querySelector('.db'); if (b) b.scrollTop = x.bas;
  }
  const titreDe = () => dlg.querySelector('.dh h3')?.textContent || '';
  const fleche9 = () => { const h = dlg.querySelector('.dh'); if (pile.length && h && !h.querySelector('.retour9')) h.insertAdjacentHTML('afterbegin', '<button class="x retour9" data-a="retour9" aria-label="Fenêtre précédente">‹</button>'); };
  dlg.addEventListener('close', () => { pile = []; ouverte = null; });
  dlg.addEventListener('click', () => { defil = dlg.scrollTop; }, true);
  // Échap et le geste retour d'Android : une fenêtre à la fois
  dlg.addEventListener('cancel', e => { if (e.target === dlg && pile.length) { e.preventDefault(); reculer(); } });
  function empiler(f, id, titreAv, suite) {
    if (!dlg.open || f === 'retour9') return;
    // « Article suivant » avance dans la file : l'article lu ne revient pas quand on ferme
    if (suite) { ouverte = FICHES.includes(f) ? id : null; return fleche9(); }
    const fiche = FICHES.includes(f), change = fiche ? id !== ouverte : titreAv !== null && titreDe() !== titreAv;
    const quoi = ouverte || (fiche ? avantClic : null);
    if (titreAv !== null && quoi && change) { pile.push([quoi, defil]); if (pile.length > 20) pile.shift(); }
    if (fiche) ouverte = id; else if (change || titreAv === null) ouverte = null;
    fleche9();
  }
  function reculer() {
    const x = pile.pop(); if (!x) return false;
    if (typeof x[0] !== 'string') { remettre9(x[0]); ouverte = null; dlg.scrollTop = x[1]; fleche9(); return true; }
    const [f, ...a] = x[0].split(':'), reste = pile; act[f](...a);
    pile = reste; ouverte = x[0]; dlg.scrollTop = x[1]; fleche9(); return true;
  }
  act.retour9 = () => { reculer(); };
  // Fermer une fiche ramène à l'appel ou à l'offre d'où elle vient ; sinon, tout se ferme
  const quitter9 = () => { const k = pile.findLastIndex(x => typeof x[0] !== 'string'); if (k < 0) return dlg.close(); pile.length = k + 1; reculer(); };
  act.close = quitter9;
  const SOLO = ['new', 'reset', 'neuf', 'replay', 'fermer', 'commencer', 'poste', 'new49'];
  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (e.target === dlg) return quitter9(); if (!b || b.disabled) return; const [f, ...a] = b.dataset.a.split(':'); const id = b.dataset.a; if (!LIGUE_OUVERTE && LIGUE_ENTREES.includes(f)) return toast('La ligue à deux sera disponible bientôt.'); if (lg && SOLO.includes(f)) return toast('Pas encore offert dans la ligue à deux.'); const titreAv = dlg.open && b.closest('dialog') === dlg ? titreDe() : null; const suite = titreAv !== null && file[0] === id; avantClic = titreAv !== null && !ouverte && !suite ? garder9() : null; act[f](...a); empiler(f, id, titreAv, suite);
    try { sessionStorage.setItem('warroom.vue', JSON.stringify({ tab, sub })); } catch { }
    if (!b.isConnected && !dlg.open) app.querySelector(`[data-a="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }); });
  // Toucher n'importe où sur la rangée d'un joueur ouvre sa fiche
  document.addEventListener('click', e => {
    if (e.target.closest('[data-a], button, a, input, select, label, summary')) return;
    const rangee = e.target.closest('tr, li'), l = rangee?.querySelectorAll('[data-a^="player:"]');
    if (l?.length === 1) l[0].click();
  });
  addEventListener('beforeunload', e => { if (M && !M.over) e.preventDefault(); });
  /* Le bouton retour du téléphone : ferme la fiche ouverte, sinon revient à l'écran précédent.
     Chaque écran visité ajoute une entrée à l'historique du navigateur. */
  const vue = () => ({ tab, sub: { ...sub }, d: dlg.open, m: tab === 'mail' ? msel : null }), memeVue = (a, b) => a && a.tab === b.tab && (a.m ?? null) === (b.m ?? null) && JSON.stringify(a.sub) === JSON.stringify(b.sub);
  let ignorer = false;
  history.replaceState(vue(), '');
  function suivreVue() {
    // Un match ouvert compte comme une fiche : une entrée de plus, pour que retour reste dans le jeu
    const avant = history.state, ici = vue(); ici.d ||= live.open;
    if (ici.d && !avant?.d) history.pushState(ici, '');
    else if (!ici.d && avant?.d) { if (memeVue(avant, ici)) { ignorer = true; history.back(); } else history.replaceState(ici, ''); }
    else if (!memeVue(avant, ici)) history[ici.d ? 'replaceState' : 'pushState'](ici, '');
  }
  document.addEventListener('click', suivreVue);
  // Toucher ailleurs referme « Autres »
  document.addEventListener('click', e => { if (autres52 && !e.target.closest?.('.o52')) { autres52 = false; document.querySelector('.m52')?.remove(); document.querySelector('.aut52')?.setAttribute('aria-expanded', 'false'); } });
  addEventListener('popstate', e => {
    if (ignorer) { ignorer = false; return; }
    // Pendant un match, on ne perd rien : retour met le match en pause
    if (simu) { simu.arret = true; history.pushState({ ...vue(), d: true }, ''); return; }
    if (live.open) { if (M?.over) act.liveend(); else { if (clock) act.pause(); else film?.basculer(true); history.pushState({ ...vue(), d: true }, ''); toast('Match en pause. Touche « Finir » pour le quitter.'); } return; }
    if (dlg.open && pile.length) { reculer(); history.pushState({ ...vue(), d: true }, ''); return; }
    if (dlg.open) { dlg.close(); if (!e.state?.d && memeVue(e.state, vue())) return; }
    if (!e.state) return;
    tab = e.state.tab; Object.assign(sub, e.state.sub); msel = tab === 'mail' ? e.state.m ?? null : null; if (S) draw(true); history.replaceState(vue(), '');
  });
  document.addEventListener('input', e => { const k = e.target.dataset.k; if (k) { me().T[k] = +e.target.value; $('l-' + k).innerHTML = `<b>${{ ment: MENT, phys: PHYS, pull: PULL }[k][+e.target.value - (k === 'pull' ? 0 : 1)]}</b>`; } });
  document.addEventListener('change', e => { if (e.target.dataset.feu !== undefined && dlg.dataset.feu !== undefined) { const i = +dlg.dataset.feu, o = vueH.off[i], v = parseFloat(String(e.target.value).replace(',', '.')); if (e.target.dataset.feu === 'sal') { if (v > 0) o.sal = Math.max(Contrats.minimum(S.yr), Math.min(Contrats.maximum(S.yr, S), Math.round(v * 40) * 25)); } else o[e.target.dataset.feu] = v; return feuille(i); } if (e.target.dataset.dep !== undefined && e.target.value !== '') { const r = Depistage.envoyer(S, +e.target.dataset.dep, +e.target.value); dlg.close(); save(); draw(); return toast(r.ok ? `En route : ${r.km.toLocaleString('fr-CA')} km, ${r.jours} jour${r.jours > 1 ? 's' : ''}, ${r.cout} k$.` : r.raison); } if (e.target.dataset.tri !== undefined && e.target.dataset.tri !== '1') return reglerTrois(e.target.dataset.tri, e.target.value); if (e.target.dataset.classe) { if (e.target.dataset.classe === 'vc') vueClass = e.target.value; else colsClass = e.target.value; draw(); return; } if (e.target.dataset.eq43) { eq43[e.target.dataset.eq43] = e.target.value; draw(); return; } if (e.target.dataset.bloct !== undefined) { vueBloc.t = +e.target.value; draw(); return; } if (e.target.dataset.jour) { Vestiaire.plan(S).j[e.target.dataset.jour] = e.target.value; save(); draw(); return; } if (e.target.dataset.prat) { Vestiaire.plan(S).def = e.target.value; Vestiaire.plan(S).j = {}; save(); draw(); return; } if (e.target.dataset.rec) { const k = e.target.dataset.rec; RECRU[k] = k === 'region' ? +e.target.value : e.target.value; RECRU.n = 12; draw(); return; } if (e.target.dataset.cmp !== undefined) { comparer(+e.target.dataset.cmp, +e.target.value); return; } if (e.target.dataset.cap) { Vestiaire.nommer(S, +e.target.dataset.cap, +e.target.value); save(); draw(); return; } const sc = e.target.dataset.scout; if (sc !== undefined) { S.scouts[+sc].region = +e.target.value; save(); draw(); return; } if (e.target.dataset.region) { region = +e.target.value; draw(); return; } const c2 = e.target.dataset.neg; if (c2) { const i = +dlg.dataset.neg, d = Negociation.dossier(S, i), x = e.target.value; d.off[c2] = c2 === 'sal' ? Math.round(parseFloat(String(x).replace(',', '.')) * 40) * 25 || 0 : c2 === 'cl' ? x : +x; if (['sal', 'an', 'sb'].includes(c2)) Negociation.ajusterPar(S, i); save(); if (c2 === 'an') negocier(i); else chiffres(i); return; } const q = e.target.dataset.prop; if (q) { const v = e.target.value; if (q === 't') prop = memeCote(+v); else if (q === 'b') prop.b = +v; else if (q === 'bp') prop.bpm = v; else if (q.startsWith('ret:')) { const i = +q.slice(4), x = enPct(P(i), v); if (x) prop.ret[i] = x; else delete prop.ret[i]; } prop.msg = ''; return draw(); } if (e.target.dataset.k) save(); const c = e.target.dataset.c; if (c && M) { const v = c === 'ment' ? +e.target.value : e.target.value; me().T[c] = v; M.sd[my].T[c] = v; M.refit(M.sd[my]); } });
  if (!ANGLAIS && lireLangue() === 'en' && /^https?:/.test(location.protocol)) location.replace('en.html');
  let abimee = false;
  $('maj9').addEventListener('cancel', e => { e.preventDefault(); if ($('maj9').querySelector('.vas9')) act.majfin(); });
  // Une page restée ouverte garde l'ancien code : on le dit, et on recharge sans rien perdre
  const rang = v => v.split('.').reduce((n, x) => n * 1000 + +x, 0);
  async function nouvelleVersion() {
    if (!/^https?:/.test(location.protocol) || !$('maj').hidden) return;
    const page = await (await fetch('index.html', { cache: 'no-store' })).text(), v = page.match(/name="maj-importante" content="([\d.]+)"/)?.[1];
    if (v && rang(v) > rang(VERSION)) $('maj').hidden = false;
  }
  /* L'écran de mise à jour : ce qui change (nouveautes.json, lu dans la nouvelle version), d'abord avec la progression, puis avec « Continuer » une fois le jeu rechargé */
  async function ecranMaj(v, pret, avant = '') {
    let n = null; try { n = await (await fetch(`nouveautes.json?v=${v}`, { cache: 'no-store' })).json(); } catch { }
    const points = n?.version === v && Array.isArray(n.points) ? n.points.slice(0, 10) : pret && NOUVEAUTES[0][0] === v ? NOUVEAUTES[0][1].slice(0, 10).map(x => [x, '']) : [], d = $('maj9');
    // Les versions sautées depuis sa dernière visite, l'essentiel de chacune
    const sautees = pret && avant ? NOUVEAUTES.filter(([x]) => rang(x) > rang(avant) && rang(x) < rang(v)) : [], ns = sautees.length;
    if (pret && !points.length && !ns) return; // une correction sans note : on rentre tout de suite dans la partie
    if (S) d.style.setProperty('--m1', me().c1);
    d.innerHTML = `<div class="haut"><img src="icone-192.png" alt="" width="58" height="58"><small>${pret ? 'Mise à jour installée' : 'Mise à jour en cours'}</small><h1 id="maj9-titre" tabindex="-1" autofocus>Version ${esc(v)}</h1></div><div class="rayure"></div>
      <ul>${points.map((x, i) => `<li><i>${i + 1}</i><b>${esc(x[0])}</b>${x[1] ? `<span>${esc(x[1])}</span>` : ''}</li>`).join('')}${ns ? `<li class="rate9"><details><summary>Tu as aussi manqué ${ns} version${ns > 1 ? 's' : ''}</summary>${sautees.slice(0, 8).map(([x, l]) => `<div><b>Version ${x}</b>${l.slice(0, 2).map(t => `<span>${t}</span>`).join('')}</div>`).join('')}<p>Tout le détail est dans Réglages, Nouveautés.</p></details></li>` : ''}</ul>
      <div class="pied9">${pret ? '<p>Ta partie est prête, rien n’a été perdu.</p><div class="bas9"><button class="vas9" data-a="majfin">Continuer ma partie</button></div>' : '<p><span>Ta partie est sauvegardée</span><b id="maj9-pc">0 %</b></p><div class="bas9"><div class="jauge"><i id="maj9-j"></i></div></div>'}</div>`;
    if (!d.open) d.showModal();
  }
  const avancerMaj = p => { const b = $('maj9-pc'); if (b) { b.textContent = `${Math.round(p)} %`; $('maj9-j').style.width = `${p}%`; } };
  // Les fichiers de la nouvelle version, chargés d'avance : la barre avance pour vrai et le rechargement est presque immédiat
  async function chargerFichiers(page) {
    const l = [...page.matchAll(/<script src="([\w./]+\.js\?v=[\d.]+)"/g)].map(m => m[1]), POIDS = 2.1e6; let lu = 0; // la taille du jeu, à peu près
    await Promise.all(l.map(async f => { try { const r = (await fetch(f)).body.getReader(); for (;;) { const { done, value } = await r.read(); if (done) break; lu += value.length; avancerMaj(8 + Math.min(1, lu / POIDS) * 90); } } catch { } }));
  }
  // Au retour d'une mise à jour importante, l'écran reste jusqu'à ce qu'on touche « Continuer »
  function accueillirMaj() {
    let avant = ''; try { avant = localStorage.getItem('warroom.version') || ''; localStorage.setItem('warroom.version', VERSION); } catch { return; }
    if (S && avant !== VERSION && document.querySelector('meta[name="maj-importante"]')?.content === VERSION) ecranMaj(VERSION, true, avant).catch(() => { });
  }
  async function rechargerVersion() {
    if (simu) return;
    if (live.open && !M?.over) return toast('Termine ton match d’abord.');
    // La partie est réécrite telle quelle (sans changer son heure) avant de partir
    if (S && !lg && !hold && !await place.poser(ecrire(S))) return toast('Attention : la partie ne peut pas être sauvegardée sur cet appareil.');
    $('maj').textContent = 'Sauvegarde de ta partie…';
    const page = await (await fetch('index.html', { cache: 'no-store' })).text().catch(() => ''), v = page.match(/name="maj-importante" content="([\d.]+)"/)?.[1] || '';
    await ecranMaj(v, false); avancerMaj(8);
    await Promise.race([lg ? new Promise(r => setTimeout(r, 1500)) : nonEnvoye ? cloud() : null, new Promise(r => setTimeout(r, 4000))]).catch(() => { });
    await Promise.race([chargerFichiers(page), new Promise(r => setTimeout(r, 10000))]); avancerMaj(100);
    // Après un court délai : la gestion du « retour » (suivreVue) finit d'abord, sinon elle annule le rechargement
    setTimeout(() => location.reload(), 300);
  }
  const guetter = () => { if (document.visibilityState === 'visible') nouvelleVersion().catch(() => { }); };
  document.addEventListener('visibilitychange', guetter);
  setInterval(guetter, 5 * 60 * 1000);
  // Aucun tableau coupé sur téléphone : s'il ne rentre pas, on le serre, puis chaque ligne devient une carte
  function ajuster() {
    for (const t of document.querySelectorAll('#app table, dialog table')) {
      const boite = t.parentElement;
      if (t.classList.contains('en-cartes') || !boite.clientWidth || t.scrollWidth <= boite.clientWidth + 1) continue;
      t.classList.add('serre');
      if (t.scrollWidth <= boite.clientWidth + 1) continue;
      const lignes = [...t.rows], tetes = [...(lignes[0]?.cells || [])].map(c => c.textContent.trim());
      lignes.forEach((l, i) => { if (i) [...l.cells].forEach((c, j) => c.dataset.l = tetes[j] || ''); });
      lignes[0].classList.add('tete-cartes'); if (lignes[0].querySelector('button')) lignes[0].classList.add('tris');
      t.classList.add('en-cartes'); boite.classList.add('sans-defile');
    }
  }
  let aAjuster = 0;
  new MutationObserver(() => { aAjuster ||= requestAnimationFrame(() => { aAjuster = 0; if (large.matches) Pages.fiche(dlg); ajuster(); if (large.matches) Pages.refaire(); }); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] });
  // Au retour dans l'application, on regarde si l'autre appareil a joué entre-temps
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') verifier().catch(() => { }); else quitter(); });
  // On quitte la page : ce qui attend part tout de suite
  const quitter = () => { place.forcer(); if (nonEnvoye && cloudOK && !writing && !lg) cloud().catch(() => { }); };
  window.addEventListener('pagehide', quitter);
  window.addEventListener('online', () => { if (compte && !cloudOK) relier(compte, db); });
  // La partie d'abord : le compte et les écrans ont besoin de savoir s'il y en a une
  (async () => {
    try { S = await relire(); } catch { abimee = true; }
    if (abimee) reparer();
    Nuage.demarrer(relier).catch(enPanne);
    if (Nuage.actif()) setTimeout(() => { if (compte === undefined) enPanne(); }, 12000);
    try { const v = JSON.parse(sessionStorage.getItem('warroom.vue')); if (v && S) { tab = v.tab; Object.assign(sub, v.sub); } } catch { }
    // Une partie commencée avant le choix de langue reste en français ; l'adresse de la version anglaise vaut un choix
    if (ANGLAIS) retenirLangue('en'); else if (S && !lireLangue()) retenirLangue('fr');
    bootTs = S?.ts || 0; draw(); link(); accueillirMaj(); reparerLangue(); compter('jeu');
  })();
}
