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
  // L'arbitre et son signal : le bras pointé vers le filet, ou les deux bras qui balaient à l'horizontale
  function arbitre(bon) {
    const N = '#14161a', PEAU = '#d9a07a';
    // Une manche rayée qui s'affine, le brassard orange, puis la main à plat
    const manche = (x1, y1, x2, y2) => {
      const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, ang = Math.atan2(dy, dx) * 180 / Math.PI;
      const pt = (d, c) => `${(x1 + ux * d - uy * c).toFixed(1)},${(y1 + uy * d + ux * c).toFixed(1)}`;
      const bande = (a, b, coul) => `<polygon points="${pt(a, 8.5 - 3.5 * a / l)} ${pt(b, 8.5 - 3.5 * b / l)} ${pt(b, -(8.5 - 3.5 * b / l))} ${pt(a, -(8.5 - 3.5 * a / l))}" fill="${coul}"/>`;
      let h = `<circle cx="${x1}" cy="${y1}" r="8.5" fill="#f7f7f5"/>` + bande(0, l, '#f7f7f5');
      for (let d = 4; d < l - 16; d += 11) h += bande(d, d + 5, N);
      return h + bande(l - 15, l - 7, '#ff6d12') + bande(l - 3, l + 1, N) + `<g transform="translate(${x2} ${y2}) rotate(${ang.toFixed(1)})"><path d="M0-4.5h8q5 0 5 4.5t-5 4.5H0z" fill="${PEAU}"/><path d="M2 4q5 5 9 2" stroke="${PEAU}" stroke-width="3" stroke-linecap="round" fill="none"/></g>`;
    };
    const patin = (x, sens) => `<g transform="translate(${x} 150) scale(${sens} 1)"><path d="M-7-8h13l9 8q1 4-4 4H-8z" fill="${N}"/><path d="M-10 9h25" stroke="#8d99a6" stroke-width="2.5" stroke-linecap="round"/><path d="M-4 4v5M9 4v5" stroke="#8d99a6" stroke-width="2"/></g>`;
    const jambes = `<path d="M84 98h32l3 14 9 32-13 4-13-31h-4l-13 31-13-4 9-32z" fill="${N}"/><path d="M100 108v8" stroke="#2b2f36" stroke-width="2"/>${patin(78, -1)}${patin(122, 1)}`;
    const tronc = `<clipPath id="rv-chandail"><path d="M86 46q14-6 28 0l9 6-5 16-2 32H84l-2-32-5-16z"/></clipPath><g clip-path="url(#rv-chandail)"><rect x="70" y="36" width="60" height="70" fill="#f7f7f5"/>${[76, 87, 98, 109, 120].map(x => `<rect x="${x}" y="36" width="5" height="70" fill="${N}"/>`).join('')}</g><path d="M84 96h32v7H84z" fill="${N}"/><path d="M93 44l7 9 7-9z" fill="${N}"/>`;
    const tete = `<path d="M94 36h12v10q-6 5-12 0z" fill="${PEAU}"/><ellipse cx="100" cy="27" rx="11" ry="12.5" fill="${PEAU}"/><path d="M87.500 26q-1-18 12.500-18t12.500 18l-4-4q-8-3-17 0z" fill="${N}"/><path d="M89 22q11-4 22 0l-1 7q-10-3-20 0z" fill="#9fd0ee" opacity=".55"/><path d="M89 28q1 10 9 12M111 28q-1 10-9 12" stroke="${N}" stroke-width="1" fill="none"/><path d="M96 34q4 2 8 0" stroke="#7a4a35" stroke-width="1.3" fill="none"/>`;
    const filet = '<path d="M168 112h26v38h-26" fill="none" stroke="#d0213a" stroke-width="3"/><path d="M172 112l18 38M180 112l12 26M168 124l14 26M194 118l-20 32M188 112l-20 40" stroke="#aab4bf" stroke-width=".8"/>';
    const signe = bon ? `<g class="pointe">${manche(114, 53, 160, 90)}</g>${manche(86, 53, 73, 94)}` : `<g class="bg">${manche(87, 54, 38, 55)}</g><g class="bd">${manche(113, 54, 162, 55)}</g>`;
    return `<svg class="rv-arbitre" viewBox="0 0 200 170" role="img" aria-label="${bon ? 'L’arbitre signale un bon but' : 'L’arbitre signale : pas de but'}"><rect width="200" height="170" fill="#dde8f2"/><path d="M0 128h200v42H0z" fill="#f6f9fc"/><path d="M0 128h200" stroke="#2456b8" stroke-width="2" opacity=".35"/><ellipse cx="100" cy="160" rx="46" ry="5" fill="#000" opacity=".12"/>${bon ? filet : ''}${jambes}${tronc}${tete}${signe}</svg>`;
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
