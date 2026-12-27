/* Fabriqué par outils/anglais.js à partir de src/reprise.js : ne pas modifier ici. */
/* La reprise vidéo à l'écran : la demande au DG, les angles de caméra, puis le verdict.
   Dessin vu de haut, à l'échelle : un gardien à peine plus large qu'un patineur. */
const Reprise = (() => {
  const NOMS = { obstruction: 'Goaltender interference', horsjeu: 'Offside before the goal', arret: 'Missed stoppage', ligne: 'Puck on the line', patin: 'Skating', baton: 'High stick', majeure: 'Major penalty' };
  const QUESTIONS = { obstruction: 'Does the forward make contact with the goalie?', horsjeu: 'Who crossed the blue line first?', arret: 'Did the puck touch the protective netting?', ligne: 'Did the puck cross completely?', patin: 'Is it a kicking motion?', baton: 'Is the stick higher than the crossbar?', majeure: 'Is the play worth five minutes?' };
  /* ---------- Le dessin des reprises ----------
     Une caméra par question, dans un cadre de 360 x 240. Chaque élément mobile est un groupe `id` placé par [x, y, angle].
     Vu de haut, un joueur est dessiné tourné vers la droite : l'angle vient toujours de ce qu'il regarde (`cap`). */
  const cap = (de, vers) => Math.round(Math.atan2(vers[1] - de[1], vers[0] - de[0]) * 180 / Math.PI);
  const DEFS = `<defs><radialGradient id="rv-glace" cx=".42" cy=".3" r=".95"><stop offset="0" stop-color="#fbfdff"/><stop offset=".6" stop-color="#dfeaf2"/><stop offset="1" stop-color="#a9bfcf"/></radialGradient>
    <linearGradient id="rv-om" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></linearGradient>
    <linearGradient id="rv-noir" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#59616b"/><stop offset=".5" stop-color="#1b1f25"/><stop offset="1" stop-color="#050608"/></linearGradient>
    <linearGradient id="rv-jambe" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b9c0c6"/><stop offset=".45" stop-color="#fff"/><stop offset="1" stop-color="#aab2b9"/></linearGradient>
    <linearGradient id="rv-acier" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#9aa7b2"/><stop offset="1" stop-color="#dfe6eb"/></linearGradient>
    <linearGradient id="rv-rouge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7480"/><stop offset=".35" stop-color="#d9293a"/><stop offset="1" stop-color="#8d1522"/></linearGradient>
    <linearGradient id="rv-nuit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0f16"/><stop offset="1" stop-color="#26313f"/></linearGradient>
    <linearGradient id="rv-vitre" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".4" stop-color="#cfe9fb" stop-opacity=".08"/><stop offset=".6" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#cfe9fb" stop-opacity=".05"/></linearGradient>
    <radialGradient id="rv-coin" r=".75"><stop offset=".62" stop-opacity="0"/><stop offset="1" stop-opacity=".5"/></radialGradient>
    <pattern id="rv-mailles" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H9M0 0V9" stroke="#fff" stroke-width="1.5"/></pattern>
    <pattern id="rv-haut" width="13" height="13" patternUnits="userSpaceOnUse"><path d="M0 0H13M0 0V13" stroke="#dbe3ea" stroke-width=".9" opacity=".75"/></pattern>
    <filter id="rv-ombre" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="3" dy="5" stdDeviation="3.5" flood-opacity=".42"/></filter><filter id="rv-flou"><feGaussianBlur stdDeviation="3.2"/></filter></defs>`;
  // Un hasard fixe : les traces de patins et la foule ne bougent pas d'un angle à l'autre
  const grain = n => { let s = n; return () => (s = s * 16807 % 2147483647) / 2147483647; };
  const traces = (n, x0, y0, w, h) => { const r = grain(77 + n); return Array.from({ length: n }, () => { const x = x0 + r() * w, y = y0 + r() * h, l = 24 + r() * 64, a = r() * 6.3, c = 6 + r() * 12; return `<path d="M${x.toFixed(1)} ${y.toFixed(1)}q${(Math.cos(a) * l / 2 + c).toFixed(1)} ${(Math.sin(a) * l / 2).toFixed(1)} ${(Math.cos(a) * l).toFixed(1)} ${(Math.sin(a) * l).toFixed(1)}" stroke="${r() < .5 ? '#fff' : '#86a0b3'}" stroke-width="${(.5 + r() * .7).toFixed(1)}" fill="none" opacity=".55"/>`; }).join(''); };
  const foule = (h, n = 74) => { const r = grain(431); return `<g filter="url(#rv-flou)">${Array.from({ length: n }, () => `<circle cx="${(r() * 360).toFixed(0)}" cy="${(r() * h).toFixed(0)}" r="${(4 + r() * 5).toFixed(1)}" fill="${['#7a5546', '#46567a', '#8a3f46', '#566070', '#a08a5e', '#d0b48a'][r() * 6 | 0]}"/>`).join('')}</g>`; };
  const glace = '<rect x="-20" y="-20" width="400" height="280" fill="url(#rv-glace)"/>';
  const objet = (id, dessin) => `<g id="${id}" class="bouge"><g filter="url(#rv-ombre)">${dessin}</g></g>`;
  const teinte = (forme, c) => forme.replace('/>', ` fill="${c}"/>`) + forme.replace('/>', ' fill="url(#rv-om)"/>');
  const bras = (d, c) => `<path d="${d}" stroke="#0006" stroke-width="17" stroke-linecap="round" fill="none"/><path d="${d}" stroke="${c}" stroke-width="15" stroke-linecap="round" fill="none"/><path d="${d}" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".2" transform="translate(-2 -3)"/>`;
  const gant = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-9" y="-8" width="18" height="16" rx="6" fill="#171b21"/><path d="M1 -7v14M5 -6v12" stroke="#4b545f" stroke-width="1.3"/><rect x="-10" y="-8" width="5" height="16" rx="2" fill="#eef1f3"/></g>`;
  const numero = (n, t) => `<text transform="translate(-9 0) rotate(90)" text-anchor="middle" y="6" font-size="${t}" font-weight="800" fill="#fff" stroke="#0008" stroke-width="2" paint-order="stroke">${n}</text>`;
  // Un patineur vu de haut, tourné vers la droite : bâton devant, patins derrière
  const patineur = (id, c, n) => objet(id, `<g fill="#14181e"><path d="M-10 -20l-28 -3q-6 5 0 10l28 5z"/><path d="M-6 8l-16 1q-7 5 0 11l18 1z"/></g><path d="M-44 -18h31M-28 15h26" stroke="url(#rv-acier)" stroke-width="2.500"/><g fill="#20252d"><ellipse cx="-8" cy="-13" rx="17" ry="10"/><ellipse cx="-5" cy="13" rx="17" ry="10"/></g>
    <path d="M22 -14L94 28" stroke="#2a2f37" stroke-width="5"/><path d="M24 -14L92 26" stroke="#707a86" stroke-width="1.2"/><path d="M90 24l6 7q12 0 21 -9l-3 -5q-10 5 -24 7z" fill="#15191e"/><path d="M99 29q9 -2 16 -8" stroke="#e9ecef" stroke-width="2" fill="none"/>
    ${bras('M0 -25Q19 -30 31 -11', c)}${bras('M0 25Q30 30 55 8', c)}${gant(33, -8, 40)}${gant(57, 6, 20)}
    ${teinte('<path d="M-17 -27Q-2 -38 11 -27Q17 0 11 27Q-2 38 -17 27Q-22 0 -17 -27z"/>', c)}<path d="M-16 -26Q-21 0 -16 26" stroke="#fff" stroke-width="4" fill="none" opacity=".9"/>${numero(n, 19)}
    <ellipse cx="13" rx="15" ry="13" fill="${c}"/><ellipse cx="13" rx="15" ry="13" fill="url(#rv-om)" stroke="#0009" stroke-width="1"/><path d="M3 -4h13M3 4h13" stroke="#0007" stroke-width="2" stroke-linecap="round"/><path d="M23 -9q8 9 0 18" stroke="#d8eefc" stroke-width="3" fill="none" opacity=".9"/>`);
  // Un gardien en papillon vu de haut, tourné vers la droite : jambières et bâton devant, masque blanc
  const gardien = (id, c, n) => objet(id, `<g stroke="#77818a" stroke-width="1"><rect x="6" y="-56" width="25" height="53" rx="10" fill="url(#rv-jambe)"/><rect x="6" y="3" width="25" height="53" rx="10" fill="url(#rv-jambe)"/></g><path d="M11 -45h15M11 -34h15M11 -23h15M11 -12h15M11 12h15M11 23h15M11 34h15M11 45h15" stroke="#9aa3ab" stroke-width="1.800"/><path d="M7 -47q12 -4 23 0M7 47q12 4 23 0" stroke="${c}" stroke-width="5" fill="none"/>
    <path d="M31 33L42 -14l7 -7" stroke="#efe6cf" stroke-width="8" fill="none" stroke-linejoin="round"/><path d="M31 33L42 -14l7 -7" stroke="#8a7a5c" stroke-width="1" fill="none"/>
    ${bras('M-2 -24Q12 -40 24 -40', c)}${bras('M-2 24Q14 38 24 34', c)}<rect x="17" y="24" width="19" height="27" rx="4" fill="#f5f6f7" stroke="#77818a"/><path d="M21 29h11M21 35h11M21 41h11" stroke="${c}" stroke-width="2.500"/>
    <path d="M17 -54q22 -6 25 12q0 16 -17 16q-14 -4 -8 -28z" fill="#f5f6f7" stroke="#77818a"/><path d="M27 -49q10 3 9 16" stroke="#8a4a2a" stroke-width="5" fill="none"/><path d="M23 -47l8 16M30 -50l-6 21" stroke="#c9a27c" stroke-width="1"/>
    ${teinte('<path d="M-19 -26Q-3 -38 10 -26Q16 0 10 26Q-3 38 -19 26Q-24 0 -19 -26z"/>', c)}<path d="M-18 -25Q-23 0 -18 25" stroke="#fff" stroke-width="4" fill="none" opacity=".9"/>${numero(n, 18)}
    <ellipse cx="12" rx="15" ry="13.500" fill="#f4f6f8" stroke="#77818a"/><path d="M1 -6q10 6 0 12" fill="${c}"/><path d="M20 -10q9 10 0 20M16 -11q8 11 0 22" stroke="#59636d" stroke-width="1.500" fill="none"/>`);
  const rondelle = r => objet('r', `<ellipse cy="${r * .22}" rx="${r}" ry="${r}" fill="#050608"/><circle r="${r}" fill="url(#rv-noir)"/><circle r="${r * .66}" fill="none" stroke="#6a727c" stroke-width="${Math.max(.7, r * .06)}"/>`);
  const rondelleBas = r => objet('r', `<path d="M${-r} -4v8a${r} ${r * .36} 0 0 0 ${2 * r} 0v-8z" fill="#090b0e"/><path d="M${-r + 2} 3h${2 * r - 4}" stroke="#39414a" stroke-width="1" stroke-dasharray="2 2"/><ellipse cy="-4" rx="${r}" ry="${r * .36}" fill="url(#rv-noir)"/><ellipse cy="-4" rx="${r * .6}" ry="${r * .2}" fill="none" stroke="#7b848e" stroke-width=".9"/>`);
  // Un patin de profil, la pointe vers la droite ; la lame touche la glace à y = 14
  const patin = (id, c, k = 1) => objet(id, `<g transform="scale(${k})"><path d="M-27 -150L30 -150 33 -62H-31z" fill="${c}"/><path d="M-27 -150L30 -150 33 -62H-31z" fill="url(#rv-om)"/><path d="M-29 -100h61v13h-62z" fill="#fff" opacity=".92"/><path d="M-29 -118h60v5h-60z" fill="#fff" opacity=".8"/>
    <path d="M-33 -68Q0 -74 32 -66L36 -42Q60 -36 76 -24 86 -14 80 -4H-34Q-42 -34 -33 -68z" fill="#12161b"/><path d="M-33 -68Q0 -74 32 -66L34 -54Q0 -62 -35 -55z" fill="#2f3741"/><path d="M-30 -48Q-20 -20 8 -8" stroke="#4d5763" stroke-width="2" fill="none"/><path d="M52 -34Q74 -26 80 -8" stroke="#5a6470" stroke-width="3" fill="none"/>
    <path d="M36 -44l-17 8M44 -39l-16 8M52 -34l-15 8M60 -29l-13 7" stroke="#f0f4f7" stroke-width="2.800" stroke-linecap="round"/><path d="M-32 -4H80L72 5H52l-6 5H-4l-8 -5h-16z" fill="#f2f5f7" stroke="#8b96a0"/><path d="M4 -1h28v6H8z" fill="#12161b"/><path d="M-36 7Q30 11 84 3 90 7 82 14H-28Q-38 13 -36 7z" fill="url(#rv-acier)" stroke="#5b6670" stroke-width=".7"/></g>`);
  // La glace au ras du sol, avec la bande et la foule au fond
  const basGlace = ligne => `<rect x="-20" y="-20" width="400" height="140" fill="url(#rv-nuit)"/>${foule(60)}<rect x="-20" y="52" width="400" height="18" fill="url(#rv-vitre)"/><rect x="-20" y="68" width="400" height="26" fill="#eef1f3"/><rect x="-20" y="68" width="400" height="4" fill="#2561c4"/><rect x="-20" y="87" width="400" height="8" fill="#e2b93b"/><rect x="-20" y="95" width="400" height="165" fill="url(#rv-glace)"/>${ligne}${traces(24, 0, 112, 360, 130)}<rect x="-20" y="95" width="400" height="16" fill="#fff" opacity=".35"/>`;
  const FILET = `${glace}${traces(34, -10, 0, 290, 240)}<path d="M282 26A94 94 0 0 0 282 214z" fill="#6fb2e8" opacity=".5"/><path d="M282 26A94 94 0 0 0 282 214" fill="none" stroke="#cf2836" stroke-width="3"/><rect x="279" y="-20" width="6" height="280" fill="#cf2836"/><path d="M285 62h40q16 0 16 16v84q0 16 -16 16h-40z" fill="#3f5363" opacity=".38"/><path d="M285 62h40q16 0 16 16v84q0 16 -16 16h-40z" fill="url(#rv-mailles)" opacity=".85"/><path d="M283 62h42q16 0 16 16v84q0 16 -16 16h-42" fill="none" stroke="#7d1420" stroke-width="8"/><path d="M283 62h42q16 0 16 16v84q0 16 -16 16h-42" fill="none" stroke="#e23a4a" stroke-width="5"/>`;
  const cercle = (x, y, rx, ry = rx, c = '#ffd35c') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" fill-opacity=".1" stroke="${c}" stroke-width="2.500"/>`;
  const pointille = (d, c = '#ffd35c') => `<path d="${d}" stroke="${c}" stroke-width="2" stroke-dasharray="6 4" fill="none"/>`;
  /* plans : départ, contact, un peu après, image finale. guides : les repères du gros plan. note : ce que l'image prouve.
     `faute` : la reprise montre bien ce qui était reproché (ou, pour la ligne, que la rondelle est entrée). */
  function scene(motif, faute, a, d, nums = {}) {
    const { tireur = 91, autre = 19, garde = 31, def = 4 } = nums;
    if (motif === 'horsjeu') {
      const x = faute ? 262 : 172;
      return { cam: 'Blue Line', svg: basGlace('<path d="M164 95h24L240 260h-112z" fill="#1f57b8"/><path d="M164 95h12L184 260h-56z" fill="#fff" opacity=".12"/>') + patin('b2', a, .56) + patin('b', a, .84) + patin('a', a, .78) + objet('t', '<path d="M-116 -86L-34 -4l30 6v8h-34L-124 -70z" fill="#20262e"/><path d="M-112 -84L-34 -6" stroke="#77818c" stroke-width="1.500"/><path d="M-34 -4l30 6v8h-34z" fill="#ece6d6"/><path d="M-26 -1l3 9M-18 1l3 8" stroke="#b9b09a"/>') + rondelleBas(17),
        plans: [{ b: [x - 190, 196], b2: [x - 118, 150], a: [-120, 176], t: [-60, 204], r: [-42, 209] }, { b: [x - 60, 196], b2: [x + 14, 150], a: [-10, 176], t: [56, 204], r: [76, 209] }, { b: [x - 14, 196], b2: [x + 58, 150], a: [30, 176], t: [94, 204], r: [114, 209], zoom: [1.25, 190, 150] }, { b: [x, 196], b2: [x + 72, 150], a: [38, 176], t: [104, 204], r: [124, 209], zoom: [1.55, faute ? 214 : 180, 176] }],
        guides: `<path d="M188 95L240 260V64L188 28z" fill="#6fb0ff" opacity=".2"/>${pointille('M188 28V95L240 260')}${cercle(124, 208, 25)}${cercle(x + 19, 203, 58, 17, faute ? '#ff6b76' : '#5fd397')}`, note: faute ? 'The skate enters before the puck' : 'One skate still touches the line' };
    }
    if (motif === 'ligne') {
      const y = faute ? 170 : 137;
      return { cam: 'Above the net', svg: `${glace}${traces(28, 0, 0, 360, 130)}<path d="M36 -20Q36 94 180 94 324 94 324 -20" fill="#6fb2e8" opacity=".45"/><path d="M36 -20Q36 94 180 94 324 94 324 -20" fill="none" stroke="#cf2836" stroke-width="3"/><rect x="-20" y="118" width="400" height="26" fill="#cf2836"/><rect x="-20" y="118" width="400" height="10" fill="#fff" opacity=".16"/><g opacity=".4">${traces(8, 0, 120, 360, 20)}</g><rect x="30" y="144" width="300" height="120" fill="#3f5363" opacity=".3"/><rect x="30" y="204" width="300" height="60" fill="url(#rv-mailles)" opacity=".85"/><path d="M30 133v130M330 133v130" stroke="#b01e2d" stroke-width="9"/><g filter="url(#rv-ombre)"><circle cx="30" cy="133" r="15" fill="url(#rv-rouge)"/><circle cx="330" cy="133" r="15" fill="url(#rv-rouge)"/></g>`
        + objet('g', `<rect x="-78" y="-27" width="156" height="54" rx="17" fill="url(#rv-jambe)" stroke="#77818a"/><path d="M-50 -15H64M-50 0H64M-50 15H64" stroke="#9aa3ab" stroke-width="2"/><path d="M-78 -10q0 -17 17 -17h15v54h-15q-17 0 -17 -17z" fill="${d}"/><path d="M22 -27h13v54H22z" fill="${d}"/><rect x="-78" y="-27" width="156" height="54" rx="17" fill="url(#rv-om)" opacity=".5"/>`)
        + objet('t', '<path d="M120 -112L22 -8 -8 4l5 12 38 -10L132 -100z" fill="#20262e"/><path d="M118 -108L24 -8" stroke="#77818c" stroke-width="1.500"/><path d="M22 -8L-8 4l5 12 38 -10z" fill="#ece6d6"/><path d="M14 -4l5 12M6 0l5 12" stroke="#b9b09a"/>') + rondelle(18),
        plans: [{ r: [262, 24], g: [70, 34, -14], t: [276, 10] }, { r: [222, 96], g: [104, 78, -9], t: [240, 82] }, { r: [212, 122], g: [112, 90, -7], t: [238, 104], zoom: [1.3, 205, 125] }, { r: [206, y], g: [116, 92, -6], t: [244, 112], zoom: [1.9, 214, 164] }],
        guides: `${pointille('M96 144H316')}${cercle(206, y, 27)}`, note: faute ? 'Completely behind the line' : 'It’s still touching the line' };
    }
    if (motif === 'patin') return { cam: 'Ice level', svg: basGlace('<path d="M252 95h12L330 260h-46z" fill="#cf2836"/><path d="M268 24h112v150l-60 -20 -52 -52z" fill="#3f5363" opacity=".45"/><path d="M268 24h112v150l-60 -20 -52 -52z" fill="url(#rv-mailles)" opacity=".7"/><path d="M262 104V22H380" stroke="#7d1420" stroke-width="10" fill="none"/><path d="M262 104V22H380" stroke="#e23a4a" stroke-width="6" fill="none"/>') + patin('b', a, .6) + patin('a', a, .95) + rondelleBas(17),
      plans: [{ a: [-10, 196], b: [-90, 158], r: [-30, 214] }, { a: [66, 196, faute ? 16 : 0], b: [6, 158], r: [166, 212] }, { a: [faute ? 92 : 82, faute ? 190 : 196, faute ? -10 : 0], b: [20, 158], r: [186, 210], zoom: [1.25, 160, 160] }, { a: [faute ? 104 : 86, faute ? 182 : 196, faute ? -20 : 0], b: [24, 158], r: [214, 204], zoom: [1.5, 156, 170] }],
      guides: faute ? `${cercle(214, 203, 25)}<path d="M66 226Q118 236 168 208" stroke="#ff6b76" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M170 206l-15 1 8 12z" fill="#ff6b76"/>` : `${cercle(214, 203, 25)}${cercle(108, 206, 58, 15, '#5fd397')}`, note: faute ? 'The foot pushes the puck' : 'The skate doesn’t move: deflection' };
    if (motif === 'baton') {
      const y = faute ? 72 : 134;
      return { cam: 'Crossbar height', svg: `<rect x="-20" y="-20" width="400" height="230" fill="url(#rv-nuit)"/>${foule(70)}<rect x="-20" y="66" width="400" height="60" fill="url(#rv-vitre)"/><rect x="-20" y="122" width="400" height="66" fill="#e9edf0"/><rect x="-20" y="122" width="400" height="4" fill="#2561c4"/><rect x="-20" y="180" width="400" height="9" fill="#e2b93b"/><rect x="-20" y="189" width="400" height="70" fill="url(#rv-glace)"/><path d="M186 104H330V224H186z" fill="#33424f" opacity=".6"/><path d="M186 104H330V224H186z" fill="url(#rv-mailles)" opacity=".7"/><g fill="none" stroke-linecap="round"><path d="M182 226V102H334V226" stroke="#7d1420" stroke-width="12"/><path d="M181 226V101H333V226" stroke="#e23a4a" stroke-width="8"/><path d="M180 224V99H332" stroke="#ffb0b7" stroke-width="1.800"/></g>`
        + objet('a', `<path d="M-176 52Q-140 6 -96 -4" stroke="#0007" stroke-width="48" fill="none"/><path d="M-176 52Q-140 6 -96 -4" stroke="${a}" stroke-width="44" fill="none"/><path d="M-172 40Q-140 -4 -98 -14" stroke="#fff" stroke-width="7" opacity=".2" fill="none"/><path d="M-119 -26l14 44M-108 -30l14 44" stroke="#fff" stroke-width="5"/><path d="M-120 -10L-6 -1" stroke="#20262e" stroke-width="9"/><path d="M-118 -12L-8 -3" stroke="#77818c" stroke-width="1.800"/><path d="M-10 -8Q18 -6 44 -14l3 13Q20 10 -10 7z" fill="#ece6d6" stroke="#8a816c"/><path d="M4 -6v13M16 -7v13M28 -10v14" stroke="#20262e" stroke-width="3"/><g transform="translate(-82 -5)"><rect x="-19" y="-21" width="36" height="40" rx="11" fill="#171b21"/><path d="M-7 -20v38M2 -20v38M10 -17v32" stroke="#4b545f" stroke-width="2"/><rect x="-24" y="-22" width="11" height="42" rx="4" fill="#eef1f3"/></g>`) + objet('r', '<rect x="-16" y="-6" width="32" height="12" rx="3" fill="url(#rv-noir)"/><path d="M-13 0h26" stroke="#59616b" stroke-dasharray="2 2"/>'),
        plans: [{ a: [50, 200, 12], r: [340, 20, 20] }, { a: [116, y + 26, 5], r: [210, y - 18, 10] }, { a: [134, y + 6, 2], r: [184, y - 14, 4], zoom: [1.25, 180, 110] }, { a: [140, y, 0], r: [170, y - 15, 0], zoom: [1.55, 178, 102] }],
        guides: `${pointille('M-20 101H380')}${cercle(170, y - 10, 30, 24, faute ? '#ff6b76' : '#5fd397')}`, note: faute ? 'The stick is above the crossbar' : 'The stick is below the crossbar' };
    }
    if (motif === 'arret') {
      const x = 226, y = faute ? 62 : 138;
      return { cam: 'Glass', svg: `<rect x="-20" y="-20" width="400" height="280" fill="url(#rv-nuit)"/>${foule(176, 150)}<rect x="-20" y="-20" width="400" height="122" fill="url(#rv-haut)"/><rect x="-20" y="102" width="400" height="92" fill="url(#rv-vitre)"/><path d="M-20 102H380" stroke="#dfe6eb" stroke-width="5"/><path d="M58 102v92M178 102v92M298 102v92" stroke="#c4ced6" stroke-width="4"/><path d="M58 102v92M178 102v92M298 102v92" stroke="#fff" stroke-width="1.200"/><rect x="-20" y="190" width="400" height="6" fill="#2561c4"/><rect x="-20" y="196" width="400" height="44" fill="#eef1f3"/><rect x="-20" y="232" width="400" height="28" fill="#e2b93b"/>` + rondelle(9).replace('<circle r="9"', '<circle r="10.5" fill="#e8f2fa"/><circle r="9"'),
        plans: [{ r: [20, 232] }, { r: [x, y] }, { r: [x - 14, y + 14], zoom: [1.3, 200, 100] }, { r: [x, y], zoom: [1.8, x - 10, y + 12] }],
        guides: `<path d="M20 232Q110 ${y + 40} ${x} ${y}" stroke="#ffd35c" stroke-width="2" stroke-dasharray="3 6" fill="none"/>${faute ? `<g fill="none" stroke="#fff"><circle cx="${x}" cy="${y}" r="15" opacity=".9"/><circle cx="${x}" cy="${y}" r="23" opacity=".5"/><circle cx="${x}" cy="${y}" r="32" opacity=".25"/></g>` : ''}${cercle(x, y, 19, 19, faute ? '#ff6b76' : '#5fd397')}`, note: faute ? 'It touches the protective netting' : 'It only touches the glass' };
    }
    if (motif === 'majeure') {
      const vise = [226, 74], de = [40, 196], fin = [162, 122];
      return { cam: 'Cap hit', svg: `${glace}${traces(34, 0, 30, 360, 210)}<path d="M-20 -20H380V22H-20z" fill="#1c222b"/><path d="M-20 22H380v9H-20z" fill="#e2b93b"/><path d="M-20 14H380" stroke="#cfe9fb" stroke-width="3" opacity=".7"/>` + patineur('c', d, def) + patineur('a', a, autre) + rondelle(6),
        plans: [{ a: [...de, cap(de, vise)], c: [150, 92, -8], r: [262, 108] }, { a: [...fin, cap(de, vise)], c: [...vise, -8], r: [330, 92] }, { a: [148, 134, cap(de, vise)], c: [218, 76, -8], r: [320, 94], zoom: [1.3, 180, 110] }, { a: [...fin, cap(de, vise)], c: [...vise, -14], r: [330, 92], zoom: [1.6, 200, 100] }], guides: cercle(214, 88, 32), note: 'The play is worth two minutes' };
    }
    // Obstruction : le tir vient du haut de l'enclave, un coéquipier passe devant le gardien
    const tir = [128, 60], but = [306, 92], g0 = [240, 118], a0 = [40, 206], a1 = faute ? [172, 154] : [150, 206], vers = faute ? [246, 124] : [300, 236];
    return { cam: 'Cap hit', svg: FILET + rondelle(6) + patineur('c', d, def) + patineur('s', a, tireur) + gardien('g', d, garde) + patineur('a', a, autre),
      plans: [{ s: [14, 40, cap([14, 40], [240, 110])], c: [-40, 120, 0], a: [...a0, cap(a0, a1)], g: [...g0, cap(g0, tir)], r: [118, 74] }, { s: [34, 44, cap([34, 44], [240, 110])], c: [-6, 122, 0], a: [...a1, cap(a1, vers)], g: [faute ? 246 : 240, faute ? 112 : 116, cap(g0, tir)], r: but }, { s: [28, 43, cap([28, 43], [240, 110])], c: [-14, 122, 0], a: [a1[0] - 12, a1[1] + 5, cap(a1, vers)], g: [...g0, cap(g0, tir)], r: [220, 72], zoom: [1.3, 214, 130] }, { s: [34, 44, cap([34, 44], [240, 110])], c: [-6, 122, 0], a: [...a1, cap(a1, vers)], g: [faute ? 248 : 240, faute ? 110 : 116, cap(g0, tir) + (faute ? 12 : 0)], r: but, zoom: [1.55, 226, 134] }],
      guides: faute ? cercle(222, 134, 30, 30, '#ff6b76') : `${pointille('M194 186L226 150', '#5fd397')}${cercle(238, 122, 46, 46, '#5fd397')}`, note: faute ? 'He hits the goalie' : 'No contact with the goalie' };
  }
  // La même action vue d'ailleurs. `tourne` : caméra derrière le filet ; `miroir` : caméra de l'autre côté de la patinoire
  const TOURNE = [1.62, 180, 172];
  const tourner = (sc, cam, doute, z = TOURNE) => ({ ...sc, cam, doute, fixe: true, svg: `<g transform="rotate(90 180 120)">${sc.svg}</g>`, guides: `<g transform="rotate(90 180 120)">${sc.guides}</g>`, plans: sc.plans.map(p => ({ ...p, zoom: z })) });
  const retourner = (sc, cam, doute) => ({ ...sc, cam, doute, svg: `<g transform="matrix(-1 0 0 1 360 0)">${sc.svg}</g>`, guides: `<g transform="matrix(-1 0 0 1 360 0)">${sc.guides}</g>`, plans: sc.plans.map(p => ({ ...p, zoom: p.zoom && [p.zoom[0], 360 - p.zoom[1], p.zoom[2]] })) });
  // Tous les angles d'un motif : le premier est celui qui tranche, les autres laissent un doute
  function angles(motif, faute, a, d, nums = {}) {
    const sc = scene(motif, faute, a, d, nums), sol = 'Ice level', haut = 'Cap hit', arr = 'Behind the net', opp = 'Opposite side';
    // L'enclave vue de haut, sans contact, avec une rondelle qui suit son propre chemin
    const enclave = (r, note) => { const e = scene('obstruction', false, a, d, nums); return { ...e, note, guides: '', plans: e.plans.map((p, i) => ({ ...p, r: r[Math.min(i, r.length - 1)], zoom: i > 1 ? [1.45, 226, 134] : null })) }; };
    if (motif === 'obstruction') {
      const x = faute ? 118 : 62, bas = scene('patin', false, a, d);
      const jambiere = objet('g', `<path d="M-20 -128Q-6 -140 16 -134L30 -8Q30 4 16 6H-22Q-34 2 -32 -12z" fill="url(#rv-jambe)" stroke="#77818a"/><path d="M-22 -100L18 -106M-25 -74L22 -80M-28 -48L25 -54M-31 -22L28 -28" stroke="#9aa3ab" stroke-width="2.500"/><path d="M-20 -128Q-6 -140 16 -134L18 -112L-22 -106z" fill="${d}"/><path d="M-30 -32L27 -38 30 -12-32 -6z" fill="${d}"/><path d="M-30 6H34Q42 6 38 13H-24z" fill="url(#rv-acier)"/>`);
      const plan = (ax, gx, incl, zoom) => ({ a: [ax, 196, 0], b: [ax - 70, 156], g: [gx, 200, incl], r: [420, 200], zoom });
      const fin = plan(x, faute ? 226 : 218, faute ? 7 : 0, [1.35, 176, 160]);
      return [sc, { ...bas, cam: sol, doute: 'You can see the legs, but not all of the contact.', guides: '', svg: bas.svg + jambiere, plans: [plan(-40, 218, 0), plan(x, fin.g[0], fin.g[2]), plan(x - 8, 219, 0, fin.zoom), fin] }, tourner(sc, arr, 'From here, the goalie hides part of the play.')];
    }
    if (motif === 'horsjeu') {
      const x = faute ? 258 : 212, z = [1.35, 190, 116], svg = `${glace}${traces(34, 0, 0, 360, 240)}<rect x="164" y="-20" width="24" height="280" fill="#1f57b8"/><rect x="164" y="-20" width="8" height="280" fill="#fff" opacity=".14"/><path d="M300 -20v280" stroke="#cf2836" stroke-width="3" opacity=".25"/>${patineur('c', d, nums.def || 4)}${patineur('b', a, nums.autre || 19)}${patineur('a', a, nums.tireur || 91)}${rondelle(6)}`;
      const plan = (ax, bx, zoom) => ({ a: [ax, 150, 0], b: [bx, 66, 4], c: [bx + 70, 150, 180], r: [ax + 118, 176], zoom });
      return [sc, retourner(sc, opp, 'From the other side, the gap is a few inches.'), { cam: haut, doute: 'From above, it’s hard to see where the blade is.', note: '', guides: '', svg, plans: [plan(-90, x - 150), plan(34, x), plan(26, x - 10, z), plan(34, x, z)] }];
    }
    if (motif === 'ligne') {
      const bas = scene('patin', false, a, d), x = faute ? 334 : 300, z = [1.4, 250, 170], plan = (r, zoom) => ({ a: [58, 196, 0], b: [0, 158], r, zoom });
      return [sc, tourner(enclave([[118, 74], [faute ? 295 : 284, 168]]), arr, 'The net blocks the view.', [1.62, 160, 190]), { ...bas, cam: sol, doute: 'From the side, you can’t see the edge of the line.', guides: '', plans: [plan([120, 214]), plan([x, 206]), plan([x - 24, 207], z), plan([x, 206], z)] }];
    }
    if (motif === 'patin') return [sc, retourner(sc, opp, 'Is the foot moving forward, or is he braking?'), { ...enclave([[196, 172], [306, 146]]), cam: haut, doute: 'From above, you can’t see the foot’s motion.' }];
    if (motif === 'baton') return [sc, retourner(sc, opp, 'From the other side, it’s almost level with the crossbar.'), { ...enclave([[196, 60], [306, 100]]), cam: haut, doute: 'From above, you can’t judge the height.' }];
    if (motif === 'majeure') return [sc, tourner(sc, 'Corner of the rink', 'The contact is solid, but where does he hit?', [1.62, 180, 150])];
    return [sc, retourner(sc, opp, 'The puck passes in front of the crowd: you lose sight of it.')];
  }
  /* Ce qu'on montre avant de trancher : [angle, vitesse, durée]. Un cas clair se règle en deux images ;
     un cas serré repasse la séquence sous tous les angles. */
  const PRISES = {
    1: [[0, 'Full speed', 1900], [0, 'Close-up', 2300]],
    2: [[0, 'Full speed', 2000], [1, 'Slow motion', 2500], [0, 'Close-up', 2700]],
    3: [[0, 'Full speed', 2000], [1, 'Slow motion', 2500], [2, 'Slow motion', 2500], [0, 'Slow motion', 2500], [1, 'Close-up', 2400], [0, 'Close-up', 3200]],
  };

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
    return `<svg class="rv-arbitre" viewBox="-10 0 220 150" role="img" aria-label="${bon ? 'The ref signals a good goal' : 'The ref signals: no goal'}"><rect x="-10" width="220" height="150" fill="#1b1e25"/>${foule}${signe}</svg>`;
  }
  // La vibration suit un cœur : deux coups rapprochés, de plus en plus vite. Sans effet sur iPhone.
  const COUPS = [50, 110, 80];
  const vibre = motif => { if (typeof navigator !== 'undefined') try { navigator.vibrate?.(motif); } catch (e) { /* appareil sans vibreur */ } };

  const $ = (e, q) => e.querySelector(q);
  // `duree` en secondes : 0 pour un changement de caméra sec, plus long au ralenti. La caméra ne sort jamais du dessin
  const cadrer = ([z, x, y]) => [z, Math.max(180 / z, Math.min(360 - 180 / z, x)), Math.max(120 / z, Math.min(240 - 120 / z, y))];
  function placer(e, plan, duree = 0) {
    const cam = $(e, '.cam'); if (!cam) return;
    cam.style.setProperty('--d', `${duree}s`);
    for (const [id, p] of Object.entries(plan)) if (id !== 'zoom') { const g = $(cam, `#${id}`); if (g) g.style.transform = `translate(${p[0]}px,${p[1]}px) rotate(${p[2] || 0}deg)`; }
    const [z, x, y] = cadrer(plan.zoom || [1, 180, 120]);
    cam.style.transform = `translate(180px,120px) scale(${z}) translate(${-x}px,${-y}px)`;
    if (!duree) void cam.getBoundingClientRect();
  }

  // La question au DG ; `reponse(true)` conteste
  function demander(boite, r, ctx, reponse) {
    boite.innerHTML = `<div class="rv-carte"><h4>Challenge?</h4><p>${ctx.but}<br><b>Reason:</b> ${NOMS[r.motif].toLowerCase()}.${r.refuse ? ' The ref disallowed the goal.' : ''}</p>
      <div class="rv-avis"><span>Your video coach: <b class="f${r.force}">${r.avis}</b></span><span class="rv-jauge f${r.force}">${[1, 2, 3].map(n => `<i class="${n <= r.force ? 'on' : ''}"></i>`).join('')}</span></div>
      <button class="rv-oui">${r.refuse ? 'Challenge the call' : 'Challenge the goal'}<small>If you lose: ${((n,m)=>n+" "+(+n===1?m:m+"s"))(ctx.minutes,'minute')} to your team</small></button><button class="rv-non">${r.refuse ? 'Accept the decision' : 'Let the goal stand'}</button></div>`;
    $(boite, '.rv-oui').onclick = () => reponse(true);
    $(boite, '.rv-non').onclick = () => reponse(false);
  }

  /* La reprise : quelques secondes, plus longues quand tout se joue. `fini` est appelé une seule fois. */
  function montrer(boite, r, ctx, fini) {
    const faute = ['ligne'].includes(r.motif) ? !r.annule : r.annule, maj = r.motif === 'majeure';
    const vues = angles(r.motif, faute, ctx.attaque, ctx.defense, ctx.nums), sc = vues[0], rythme = r.grave ? 1 : .75, t = [], dur = r.dur || 2;
    boite.innerHTML = `<div class="rv-ecran coeur"><h4 class="rv-titre">Video review</h4>
      <div class="rv-cadre"><div class="rv-image"><svg viewBox="0 0 360 240" role="img" aria-label="Video replay, ${sc.cam.toLowerCase()}">${DEFS}<g class="cam bouge"></g><rect width="360" height="240" fill="url(#rv-coin)"/></svg><span class="rv-cam">${sc.cam}</span><span class="rv-angle"></span><b class="rv-note"></b></div></div>
      <div class="rv-balance"><i></i></div><div class="rv-bouts"><span>${maj ? 'Reduced to 2' : 'No goal'}</span><span>${maj ? 'Upheld' : 'Good goal'}</span></div>
      <p class="rv-dit"></p><button class="rv-passer">Skip</button></div>`;
    const e = $(boite, '.rv-ecran'), dit = x => { $(e, '.rv-dit').textContent = x; }, angle = x => { $(e, '.rv-angle').textContent = x; }, aig = x => { $(e, '.rv-balance i').style.left = x + '%'; };
    // Change de caméra : on redessine la scène, on place les joueurs, puis on les lance
    let vue = null;
    const camera = (v, plan) => { if (v !== vue) { vue = v; $(e, '.cam').innerHTML = `${v.svg}<g class="rv-guides">${v.guides}</g>`; $(e, '.rv-cam').textContent = v.cam; } placer(e, plan); };
    const loin = (v, plan) => v.fixe ? plan : { ...plan, zoom: null };
    camera(sc, sc.plans[0]);
    dit(r.auto ? 'The review room wants another look at the sequence.' : 'The refs put on the headset. The crowd holds its breath.');
    let termine = false;
    const sortir = () => { if (termine) return; termine = true; t.forEach(clearTimeout); vibre(0); fini(); };
    const coeur = (ecart, fin) => { if (ecart > fin) return; t.push(setTimeout(() => { vibre(COUPS); const d = Math.max(430, 1100 - ecart / 14 / rythme); t.push(setTimeout(() => coeur(ecart + d, fin), d)); }, 0)); };
    const prises = PRISES[dur], debut = 1300, fin = debut + prises.reduce((x, p) => x + p[2], 0), total = fin + (dur === 1 ? 1500 : 2900);
    coeur(0, total * rythme - 900);
    const verdict = () => {
      t.forEach(clearTimeout); camera(sc, sc.plans[3]); e.classList.remove('eclair'); e.classList.remove('serre9');
      const bon = !r.annule;
      e.className = 'rv-ecran ' + (bon ? 'oui' : 'non');
      $(e, '.rv-titre').textContent = maj ? 'Major reduced' : bon ? 'Good goal' : 'No goal';
      angle(NOMS[r.motif]); aig(bon ? 96 : 4);
      // L'arbitre d'abord, puis l'image qui a tout décidé, avec ce qu'elle prouve
      $(e, '.rv-note').textContent = sc.note;
      // Au ras de la glace, la preuve est en bas : l'étiquette monte
      $(e, '.rv-note').classList.toggle('haut9', ['horsjeu', 'patin'].includes(r.motif));
      const preuve = () => e.classList.add('preuve');
      if (maj) preuve(); else { $(e, '.rv-cadre').insertAdjacentHTML('beforeend', arbitre(bon)); t.push(setTimeout(preuve, 2300)); }
      vibre(bon ? [220, 90, 220] : [500]);
      dit(maj ? 'Two minutes instead of five.' : r.perdu ? `Challenge lost: ${((n,m)=>n+" "+(+n===1?m:m+"s"))(r.minutes,'minute')}.` : bon ? 'The goal counts.' : 'The score doesn’t change.');
      const b = $(e, '.rv-passer'); b.textContent = 'Back to the game'; b.onclick = sortir;
      t.push(setTimeout(sortir, maj ? 4200 : 5800));
    };
    $(boite, '.rv-passer').onclick = verdict;
    const a = (ms, f) => t.push(setTimeout(f, ms * rythme));
    const coupe = () => { e.classList.remove('eclair'); void e.offsetWidth; e.classList.add('eclair'); };
    const DIT = { 1: ['The picture is clear enough.'], 2: ['At first glance, hard to say…'], 3: ['At first glance, impossible to say…'] }, PENCHE = { 1: [58], 2: [60, 42], 3: [60, 38, 62, 45, 54] };
    let quand = debut;
    prises.forEach(([n, vitesse, ms], i) => {
      const v = vues[n % vues.length], dernier = i === prises.length - 1, gros = vitesse === 'Close-up';
      a(quand, () => {
        if (i) coupe();
        angle(vitesse); e.classList.toggle('serre9', gros && dernier);
        const reel = vitesse === 'Full speed', but = reel ? loin(v, v.plans[1]) : v.plans[gros ? 3 : 2];
        camera(v, reel ? loin(v, v.plans[0]) : gros ? { ...v.plans[2], zoom: but.zoom } : { ...v.plans[0], zoom: but.zoom });
        placer(e, but, reel ? .8 : ms * .75 * rythme / 1000);
        dit(dernier ? (dur === 3 ? 'Back to the best angle, frame by frame…' : QUESTIONS[r.motif]) : v.doute && !reel ? v.doute : i ? QUESTIONS[r.motif] : DIT[dur][0]);
        aig(dernier ? (dur === 1 ? (r.annule ? 18 : 82) : r.annule ? 32 : 68) : PENCHE[dur][i]);
      });
      quand += ms;
    });
    a(fin, () => { angle('Freeze frame'); placer(e, loin(sc, sc.plans[3]), 1.1 * rythme); dit(dur === 1 ? '“After review…”' : 'The ref skates to center ice…'); aig(50); });
    if (dur > 1) a(fin + 1500, () => dit('“After review…”'));
    a(total, verdict);
    // Pour fermer proprement quand le match se termine autrement
    return () => { termine = true; t.forEach(clearTimeout); vibre(0); };
  }
  return { NOMS, DEFS, PRISES, scene, angles, placer, arbitre, demander, montrer };
})();
if (typeof module !== 'undefined') module.exports = Reprise;
