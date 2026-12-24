/* La reprise vidéo à l'écran : la demande au DG, les angles de caméra, puis le verdict.
   Dessin vu de haut, à l'échelle : un gardien à peine plus large qu'un patineur. */
const Reprise = (() => {
  const NOMS = { obstruction: 'Obstruction sur le gardien', horsjeu: 'Hors-jeu avant le but', arret: 'Arrêt de jeu manqué', ligne: 'Rondelle sur la ligne', patin: 'Coup de patin', baton: 'Bâton élevé', majeure: 'Punition majeure' };
  const QUESTIONS = { obstruction: 'Est-ce que l’attaquant touche le gardien ?', horsjeu: 'Qui a franchi la ligne bleue en premier ?', arret: 'La rondelle a-t-elle touché le filet protecteur ?', ligne: 'La rondelle a-t-elle traversé au complet ?', patin: 'Est-ce un mouvement de botté ?', baton: 'Le bâton est-il plus haut que la barre ?', majeure: 'Le geste vaut-il cinq minutes ?' };
  // Un patineur ou un gardien, centré sur (0, 0) et tourné vers la droite
  const patineur = (id, c) => `<g id="${id}" class="bouge"><path d="M2 5 L20 14 l6-1" stroke="#6b4a26" stroke-width="1.6" fill="none"/><ellipse rx="5" ry="7.5" fill="${c}"/><circle r="3.4" fill="#1a1d22"/></g>`;
  const gardien = (id, c) => `<g id="${id}" class="bouge"><rect x="-2" y="-11" width="7" height="6" rx="2" fill="#e9e4da" stroke="#555" stroke-width=".6"/><rect x="-2" y="5" width="7" height="6" rx="2" fill="#e9e4da" stroke="#555" stroke-width=".6"/><ellipse rx="5.5" ry="8" fill="${c}"/><circle r="3.6" fill="#1a1d22"/></g>`;
  const FILET = '<path d="M165 6v108" stroke="#d0213a" stroke-width="1.5"/><path d="M165 42h16v36h-16" fill="none" stroke="#d0213a" stroke-width="2.5"/><path d="M165 38a22 22 0 0 0 0 44z" fill="#bcd8f5"/>';
  const LIGNE = '<path d="M112 0v120" stroke="#2456b8" stroke-width="4"/><path d="M186 6v108" stroke="#d0213a" stroke-width="1.5"/>';
  const RONDELLE = '<g id="r" class="bouge"><circle r="2.4" fill="#111"/></g>';
  /* Les positions à chaque angle : départ, vitesse réelle, ralenti, dernier angle.
     `faute` : la reprise montre bien ce qui était reproché. */
  function scene(motif, faute, a, d) {
    if (motif === 'horsjeu') return {
      svg: LIGNE + patineur('a', a) + patineur('b', a) + patineur('c', d) + RONDELLE,
      plans: [{ a: [40, 80], b: [55, 30], c: [150, 62], r: [58, 84] }, { a: [96, 76], b: [faute ? 119 : 104, 34], r: [106, 82] }, { a: [100, 74], b: [faute ? 122 : 108, 34], r: [110, 80], zoom: [1.8, 112, 56] }, { a: [103, 73], b: [faute ? 124 : 109, 34], r: [113, 79], zoom: [2.6, 112, 40] }],
    };
    const fin = { obstruction: { a: faute ? [151, 63] : [142, 88], g: faute ? [162, 50] : [156, 58], r: [174, faute ? 68 : 62] }, arret: { a: [128, 82], g: [156, 60], r: [faute ? 196 : 186, faute ? 14 : 30] }, ligne: { a: [134, 78], g: [160, 66], r: [faute ? 165 : 172, 50] }, patin: { a: [faute ? 160 : 150, 70], g: [155, 50], r: [172, 64] }, baton: { a: [150, 72], g: [155, 54], r: [172, 58] } }[motif] || { a: [140, 70], g: [156, 60], r: [172, 60] };
    return {
      svg: FILET + gardien('g', d) + patineur('a', a) + patineur('c', d) + RONDELLE,
      plans: [{ a: [66, 86], g: [156, 60], c: [118, 38], r: [88, 92] }, { a: [126, 76], g: [156, 60], c: [136, 46], r: [146, 80] }, { a: [(126 + fin.a[0]) / 2, (76 + fin.a[1]) / 2], r: [158, 68], zoom: [1.8, 156, 62] }, { ...fin, c: [142, 44], zoom: [2.2, 164, 60] }],
    };
  }
  // L'arbitre en plan rapproché : un bras tendu à l'horizontale pour le bon but, les deux qui balaient pour le refus
  function arbitre(bon) {
    const N = '#101215', B = '#f4f4f2', O = '#ff7a12', PEAU = '#d7a07c', OMBRE = '#b98161';
    // Bras vers la gauche, depuis l'épaule (78, 92) ; on le retourne pour le côté droit
    const main = `<g fill="${PEAU}" stroke="${OMBRE}" stroke-width=".7"><path d="M22 84l-9-2q-6 1-7 7l1 7q3 5 10 4l9-2z"/>${[[14, 83, 2, 77], [11, 87, -3, 84], [11, 92, -2, 92], [13, 96, 3, 100], [17, 85, 12, 72]].map(([x1, y1, x2, y2]) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${PEAU}" stroke-width="4.6" stroke-linecap="round" fill="none"/>`).join('')}</g>`;
    const bras = `<path d="M82 80L50 81 22 84v12l28 6 30 8z" fill="${N}"/><path d="M78 84L56 86l-30 1v3l30-1 22-2z" fill="${B}"/><path d="M26 93l20 4 4 1 1-3-25-4z" fill="${B}"/><path d="M54 80.800l13-.3 6 28.5-13-3.5z" fill="${O}"/><path d="M54 98l-30-6v3l28 7 9 1z" fill="${O}"/>${main}`;
    // L'autre bras, au repos le long du corps
    const repos = `<path d="M118 82q16 3 20 18l8 52h-20l-6-40z" fill="${N}"/><path d="M123 86q9 5 11 16l6 46h-4l-8-42z" fill="${B}"/><path d="M129.500 112l13-2 3 17-13 2z" fill="${O}"/>`;
    const torse = `<clipPath id="rv-chandail"><path d="M72 84q12-8 20-9h18q10 2 18 9l-6 34 2 40H76l2-40z"/></clipPath><g clip-path="url(#rv-chandail)"><rect x="66" y="70" width="70" height="90" fill="${B}"/>${[68, 82, 96, 110, 124].map(x => `<path d="M${x} 70h7l-2 90h-7z" fill="${N}"/>`).join('')}</g><path d="M88 73l13 14 13-14-6-5H94z" fill="${N}"/><path d="M113 98h10v7q-1 5-5 7-4-2-5-7z" fill="${O}" stroke="${N}" stroke-width="1"/>`;
    const tete = `<path d="M92 58h18v17q-9 8-18 0z" fill="${OMBRE}"/><path d="M84 40q0-8 17-8t17 8l-1 16q-3 13-16 15-13-2-16-15z" fill="${PEAU}"/><path d="M92 49h6M105 49h6" stroke="#4a3226" stroke-width="2" stroke-linecap="round"/><path d="M101 49v9l-3 1" stroke="${OMBRE}" stroke-width="1.4" fill="none"/><path d="M95 63q6 2 12 0" stroke="#7a4636" stroke-width="1.6" fill="none"/>
      <path d="M81 43q-4-33 20-33t20 33l-4-3q-16-7-32 0z" fill="${N}"/><path d="M90 16q10-4 21 0M88 22q13-4 26 0" stroke="#3b4048" stroke-width="2" fill="none"/><path d="M83 40q18-6 36 0l-2 12q-6 5-12 2l-4-3-4 3q-6 3-12-2z" fill="#cfe9fb" opacity=".32" stroke="#e8f4ff" stroke-width=".8"/><path d="M84 45q2 18 17 27 15-9 17-27" stroke="${N}" stroke-width="1.2" fill="none"/>`;
    const miroir = x => `<g transform="translate(200 0) scale(-1 1)">${x}</g>`;
    const signe = bon ? `${repos}${torse}<g class="pointe">${bras}</g>${tete}` : `${torse}<g class="bg">${bras}</g>${miroir(`<g class="bg">${bras}</g>`)}${tete}`;
    const foule = [[14, 34, 11], [44, 22, 9], [60, 52, 10], [146, 28, 11], [176, 46, 10], [188, 18, 8], [30, 130, 13], [170, 122, 14], [52, 140, 10], [152, 62, 9]].map(([x, y, r], n) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${['#6b4a3d', '#3d4a63', '#7a3b2e', '#515761'][n % 4]}" opacity=".45"/><ellipse cx="${x}" cy="${y + r * 1.9}" rx="${r * 1.5}" ry="${r}" fill="${['#3d4a63', '#7a3b2e', '#515761', '#6b4a3d'][n % 4]}" opacity=".3"/>`).join('');
    return `<svg class="rv-arbitre" viewBox="-10 0 220 150" role="img" aria-label="${bon ? 'L’arbitre signale un bon but' : 'L’arbitre signale : pas de but'}"><rect x="-10" width="220" height="150" fill="#1b1e25"/>${foule}${signe}</svg>`;
  }
  // La vibration suit un cœur : deux coups rapprochés, de plus en plus vite. Sans effet sur iPhone.
  const COUPS = [50, 110, 80];
  const vibre = motif => { if (voulue() && typeof navigator !== 'undefined') try { navigator.vibrate?.(motif); } catch (e) { /* appareil sans vibreur */ } };
  const voulue = () => { try { return localStorage.getItem('warroom.vibration') !== 'non'; } catch (e) { return true; } };

  const $ = (e, q) => e.querySelector(q);
  function placer(e, plan) {
    for (const [id, p] of Object.entries(plan)) if (id !== 'zoom') { const g = $(e, `#${id}`); if (g) g.style.transform = `translate(${p[0]}px,${p[1]}px)`; }
    const [z, x, y] = plan.zoom || [1, 100, 60];
    $(e, '.cam').style.transform = `translate(100px,60px) scale(${z}) translate(${-x}px,${-y}px)`;
  }

  // La question au DG ; `reponse(true)` conteste
  function demander(boite, r, ctx, reponse) {
    boite.innerHTML = `<div class="rv-carte"><h4>Contester ?</h4><p>${ctx.but}<br><b>Motif :</b> ${NOMS[r.motif].toLowerCase()}.${r.refuse ? ' L’arbitre a refusé le but.' : ''}</p>
      <div class="rv-avis"><span>Ton entraîneur vidéo : <b class="f${r.force}">${r.avis}</b></span><span class="rv-jauge f${r.force}">${[1, 2, 3].map(n => `<i class="${n <= r.force ? 'on' : ''}"></i>`).join('')}</span></div>
      <button class="rv-oui">${r.refuse ? 'Contester le refus' : 'Contester le but'}<small>Si tu perds : ${ctx.minutes} minutes à ton équipe</small></button><button class="rv-non">${r.refuse ? 'Accepter la décision' : 'Laisser le but'}</button></div>`;
    $(boite, '.rv-oui').onclick = () => reponse(true);
    $(boite, '.rv-non').onclick = () => reponse(false);
  }

  /* La reprise : quelques secondes, plus longues quand tout se joue. `fini` est appelé une seule fois. */
  function montrer(boite, r, ctx, fini) {
    const faute = ['ligne'].includes(r.motif) ? !r.annule : r.annule, maj = r.motif === 'majeure';
    const sc = scene(r.motif, faute, ctx.attaque, ctx.defense), rythme = r.grave ? 1 : .5, t = [];
    boite.innerHTML = `<div class="rv-ecran coeur"><h4 class="rv-titre">Révision vidéo</h4><div class="rv-angle"></div>
      <div class="rv-cadre"><svg viewBox="0 0 200 120" role="img" aria-label="Reprise vidéo"><rect width="200" height="120" fill="#fff"/><g class="cam bouge">${sc.svg}</g></svg></div>
      <div class="rv-balance"><i></i></div><div class="rv-bouts"><span>${maj ? 'Ramenée à 2' : 'But refusé'}</span><span>${maj ? 'Maintenue' : 'But accordé'}</span></div>
      <p class="rv-dit"></p><button class="rv-passer">Passer</button><button class="rv-vib">Vibration : ${voulue() ? 'oui' : 'non'}</button></div>`;
    const e = $(boite, '.rv-ecran'), dit = x => { $(e, '.rv-dit').textContent = x; }, angle = x => { $(e, '.rv-angle').textContent = x; }, aig = x => { $(e, '.rv-balance i').style.left = x + '%'; };
    placer(e, sc.plans[0]);
    dit(r.auto ? 'La salle de Toronto demande à revoir la séquence.' : 'Les arbitres mettent le casque. La foule retient son souffle.');
    let termine = false;
    const sortir = () => { if (termine) return; termine = true; t.forEach(clearTimeout); vibre(0); fini(); };
    $(boite, '.rv-vib').onclick = ev => { const non = voulue(); try { localStorage.setItem('warroom.vibration', non ? 'non' : 'oui'); } catch (e) { /* mode privé */ } if (non) navigator.vibrate?.(0); ev.target.textContent = `Vibration : ${non ? 'non' : 'oui'}`; };
    const coeur = (ecart, fin) => { if (ecart > fin) return; t.push(setTimeout(() => { vibre(COUPS); const d = Math.max(430, 1100 - ecart / 14 / rythme); t.push(setTimeout(() => coeur(ecart + d, fin), d)); }, 0)); };
    coeur(0, 11400 * rythme - 900);
    const verdict = () => {
      t.forEach(clearTimeout); placer(e, sc.plans[3]);
      const bon = !r.annule;
      e.className = 'rv-ecran ' + (bon ? 'oui' : 'non');
      $(e, '.rv-titre').textContent = maj ? 'Majeure réduite' : bon ? 'But accordé' : 'But refusé';
      angle(NOMS[r.motif]); aig(bon ? 96 : 4);
      if (!maj) $(e, '.rv-cadre').innerHTML = arbitre(bon);
      vibre(bon ? [220, 90, 220] : [500]);
      dit(maj ? 'Deux minutes au lieu de cinq.' : r.perdu ? `Contestation perdue : ${r.minutes} minutes.` : bon ? 'Le but compte.' : 'Le pointage ne bouge pas.');
      const b = $(e, '.rv-passer'); b.textContent = 'Retour au match'; b.onclick = sortir;
      t.push(setTimeout(sortir, 4200));
    };
    $(boite, '.rv-passer').onclick = verdict;
    const a = (ms, f) => t.push(setTimeout(f, ms * rythme));
    a(1400, () => { angle('Caméra 1 · vitesse réelle'); placer(e, sc.plans[1]); dit('À première vue, difficile à dire…'); aig(62); });
    a(3600, () => { angle('Caméra 2 · au ralenti'); placer(e, sc.plans[2]); dit(QUESTIONS[r.motif]); aig(34); });
    a(6000, () => { angle('Caméra 3 · gros plan'); placer(e, sc.plans[3]); dit('On regarde image par image…'); aig(r.annule ? 30 : 70); });
    a(8200, () => { angle(''); placer(e, { ...sc.plans[3], zoom: null }); dit('L’arbitre se rend au centre de la glace…'); aig(50); });
    a(9800, () => dit('« Après révision… »'));
    a(11400, verdict);
    // Pour fermer proprement quand le match se termine autrement
    return () => { termine = true; t.forEach(clearTimeout); vibre(0); };
  }
  return { NOMS, scene, arbitre, demander, montrer };
})();
if (typeof module !== 'undefined') module.exports = Reprise;
