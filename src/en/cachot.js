/* Fabriqué par outils/anglais.js à partir de src/cachot.js : ne pas modifier ici. */
/* Le plan du cachot : après certaines punitions, la caméra montre le joueur puni, de face, derrière la baie vitrée.
   plan(o) donne un dessin complet, aux couleurs et aux motifs du vrai chandail. Aucun accès au match ni à la page.
   o = { id, s: style du chandail (Bonshommes.style), logo: lien ou null, ab, fond: couleur du local, decor: logo du local, mot: ce que dit le panneau lumineux } */
const Cachot = (() => {
  const V = typeof Visages !== 'undefined' ? Visages : require('./visages.js');
  const h = (n, k) => { const v = Math.sin(n * 91.7 + k * 37.3) * 43758.5; return v - Math.floor(v); };
  // Une manche : un gros trait courbe, et ses bandes en travers
  const manche = (d, w, s) => `<path d="${d}" stroke="${s.bord}" stroke-width="${w + 7}"/><path d="${d}" stroke="${s.b}" stroke-width="${w}"/>${s.manches.map(([a, b, c]) => `<path d="${d}" pathLength="100" stroke="${c}" stroke-width="${w}" stroke-linecap="butt" stroke-dasharray="0 ${a * 84} ${(b - a) * 84} 200"/>`).join('')}`;
  // Un gant de hockey : le rouleau du poignet, le dos en boudins, le pouce
  const gant = (x, y, a, s, k = 1) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k} 1)" stroke="#0d1118" stroke-width="3.500" stroke-linejoin="round"><path d="M-34-25q34-13 68 0l-3 25h-62z" fill="${s.gants}"/><path d="M-31 0h62l5 32q-5 23-36 23t-36-23z" fill="${s.gants}"/><path d="M-35 7q-18 3-16 23 5 11 18 5" fill="${s.gants}"/><path d="M-14 3l-3 49M2 3v52M18 3l3 49M-33 20h66M-34 36h68" fill="none" stroke-width="2.500" opacity=".55"/><path d="M-27-20q27-8 54 0" fill="none" stroke="${s.x === s.gants ? '#ffffff' : s.x}" stroke-width="5" opacity=".9"/></g>`;
  const jambe = (x, y, x2, y2, s) => `<path d="M${x} ${y}L${x2} ${y2}" stroke="#0d1118" stroke-width="109"/><path d="M${x} ${y}L${x2} ${y2}" stroke="${s.culotte}" stroke-width="101"/>`;
  function foule(n0, c) {
    let t = ''; const L = ['#5d6b7c', '#39465a', '#7b6a5c', '#8a949f', '#4a3b46', c, c];
    for (let r = 0; r < 6; r++) { const y = 92 + r * 33, e = 20 + r * 2.4; t += `<path d="M0 ${y + 17}h640" stroke="#0c1320" stroke-width="5"/>`; for (let x = -8 + r % 2 * e; x < 650; x += e * 1.9) { const q = n0 + r * 71 + x; if (h(q, 1) > .9) { t += `<rect x="${x - e * .5}" y="${y - 4}" width="${e}" height="20" rx="4" fill="#26344c"/>`; continue; } t += `<ellipse cx="${x}" cy="${y + 14}" rx="${e * .78}" ry="15" fill="${L[Math.floor(h(q, 2) * L.length)]}"/><circle cx="${x + h(q, 4) * 5}" cy="${y - 5 + h(q, 3) * 5}" r="${e * .37}" fill="${['#d9ae8a', '#c99a78', '#a8744f', '#6d442e'][Math.floor(h(q, 5) * 4)]}"/>`; } }
    return t;
  }
  function plan(o) {
    const { s, id } = o, T = 'M296 218C318 196 346 190 385 190s67 6 89 28c16 46 14 120 8 186H288c-6-66-8-140 8-186z', E = s.x === s.b ? s.y : s.x, col = { r: '<path d="M280 180h210v44q-105 48-210 0z"/>', p: '<path d="M284 190h202l-4 24-97 62-97-62z"/>', e: '<path d="M280 180h62l-26 74-40 20zM490 180h-62l26 74 40 20z"/>', c: '' }[s.col] || '';
    const bas = { ourlet: '<path d="M270 372h230v22H270z"/>', double: '<path d="M270 356h230v13H270zM270 380h230v13H270z"/>', ceinture: '<path d="M270 352h230v26H270z"/>', cerceaux: '<path d="M270 330h230v16H270zM270 364h230v16H270z"/>' }[s.torse] || '';
    const mot = Array(7).fill(o.mot).join('   ·   '), fond = V.visage(id);
    return `<svg class="cachot64" viewBox="0 0 640 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><clipPath id="to64"><path d="${T}"/></clipPath><linearGradient id="no64" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050a14" stop-opacity=".72"/><stop offset=".5" stop-color="#050a14" stop-opacity=".25"/><stop offset="1" stop-color="#050a14" stop-opacity=".5"/></linearGradient><linearGradient id="ba64" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2f241a"/><stop offset=".45" stop-color="#8b7355"/><stop offset="1" stop-color="#3a2c20"/></linearGradient><filter id="fl64" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="2.600"/></filter></defs>
    <rect width="640" height="500" fill="#131c2b"/><g filter="url(#fl64)">${foule(id % 50, o.fond)}</g><rect width="640" height="300" fill="url(#no64)"/>
    <rect y="40" width="640" height="30" fill="#0a0e16"/><g class="ruban64"><text x="0" y="62" fill="#ffb04a" font-family="IBM Plex Sans Condensed,sans-serif" font-size="21" font-weight="700" letter-spacing="2">${mot}</text></g><path d="M0 40h640M0 70h640" stroke="#2c3a52" stroke-width="2"/>
    <path d="M150 0l-34 330M436 0l24 330M600 0l40 330" stroke="#dfe9f2" stroke-width="5" opacity=".75"/><path d="M156 0l-34 330M442 0l24 330" stroke="#0a111c" stroke-width="2" opacity=".6"/><path d="M215 0h70L190 330h-60zM520 0h34l-40 330h-20z" fill="#ffffff" opacity=".07"/>
    <path d="M0 286h640v214H0z" fill="#dfe6ec"/><path d="M0 286h640v9H0z" fill="#9aa8b5"/>${o.decor ? [[22, 304], [92, 304], [492, 304], [562, 304], [22, 370], [92, 370]].map(([x, y]) => `<image href="${o.decor}" x="${x}" y="${y}" width="58" height="58" opacity=".8"/>`).join('') : ''}
    <path d="M0 438h640v62H0z" fill="#8c6a45"/><path d="M0 438h640v9H0z" fill="#b08a5b"/>
    <g fill="#f4f7fa" stroke="#9aa8b5" stroke-width="2"><rect x="520" y="414" width="88" height="15" rx="6"/><rect x="524" y="400" width="84" height="15" rx="6"/><rect x="521" y="386" width="86" height="15" rx="6"/></g>
    <g transform="translate(-58 0)"><g class="puni64" fill="none" stroke-linecap="round" stroke-linejoin="round">
      ${jambe(338, 420, 268, 466, s)}${jambe(436, 420, 508, 466, s)}<path d="M282 424q-44 6-62 46M492 424q44 6 62 46" stroke="#ffffff" stroke-width="4" opacity=".16"/>
      <g class="torse64">${manche('M462 236C506 262 528 306 494 372', 62, s)}
      <path d="${T}" fill="${s.b}" stroke="${s.bord}" stroke-width="5"/><g clip-path="url(#to64)" stroke="none"><g fill="${E}">${col}</g><g fill="${E}">${bas}</g><path d="M288 400c-10-70-8-130 6-186l34 2c-18 60-20 120-10 190zM482 400c10-70 8-130-6-186l-22 2c14 60 16 120 6 190z" fill="#000" opacity=".13"/><path d="M330 300q16 50 6 100M440 306q-12 44-6 96M352 380q34 10 66-2" fill="none" stroke="#000" stroke-width="3" opacity=".14"/></g>
      <path d="M352 190q33 34 66 0l-6-12h-54z" fill="${E}" stroke="${s.bord}" stroke-width="4"/>${o.logo ? `<image href="${o.logo}" x="327" y="238" width="116" height="116"/>` : `<text x="385" y="318" text-anchor="middle" font-family="IBM Plex Sans Condensed,sans-serif" font-size="56" font-weight="700" fill="${s.num}" stroke="none">${o.ab}</text>`}</g>
      <g class="tete64"><g transform="translate(277 62) scale(1.800)" stroke="none">${fond}
        <path d="M35 27C32 4 45-9 60-9S88 4 85 27l-5 1c0-5-1-8-4-10-9-3-23-3-32 0-3 2-4 5-4 10z" fill="${s.casque}" stroke="#0d1118" stroke-width="2"/><path d="M35 26c-2 6-1 13 2 18l6-1c-1-6-1-11 0-17zM85 26c2 6 1 13-2 18l-6-1c1-6 1-11 0-17z" fill="${s.casque}" stroke="#0d1118" stroke-width="1.600"/><path d="M46-3q14-8 28 0M44 4q4-3 8-3M76 4q-4-3-8-3" fill="none" stroke="#ffffff" stroke-width="1.800" opacity=".38" stroke-linecap="round"/><path d="M50 9h20" stroke="#ffffff" stroke-width="4" opacity=".5"/>
        <path d="M42 20q18-6 36 0l1 16q-19 6-38 0z" fill="#cfe6f5" opacity=".22"/><path d="M42 20q18-6 36 0M41 36q19 6 38 0" fill="none" stroke="#eaf5fc" stroke-width="1.100" opacity=".85"/><path d="M47 21l8-1-5 16-6-1z" fill="#ffffff" opacity=".3"/><path d="M39 43q4 16 21 18 17-2 21-18" fill="none" stroke="#15181d" stroke-width="1.800"/></g></g>
      <g class="bras64"><path d="M268 112L236 520" stroke="#0d1118" stroke-width="25" stroke-linecap="butt"/><path d="M268 112L236 520" stroke="url(#ba64)" stroke-width="18" stroke-linecap="butt"/><path d="M262 118L231 520" stroke="#ffffff" stroke-width="3" opacity=".35"/><path d="M269 96L266 146" stroke="#15181d" stroke-width="25" stroke-linecap="butt"/><path d="M269 96l-4 50" stroke="#e9eef2" stroke-width="18" stroke-linecap="butt" stroke-dasharray="6 4"/>
      ${manche('M312 236C290 282 262 306 250 300C236 292 246 258 256 226', 54, s)}${gant(261, 184, 188, s)}</g>${gant(478, 398, 24, s, -1)}
    </g></g><path d="M560 500l80-88v88z" fill="#8f1f2b"/><path d="M548 500l92-101v12l-80 89z" fill="#e8b93c"/><path d="M0 0h640v500H0z" fill="none"/></svg>`;
  }
  return { plan };
})();
if (typeof module !== 'undefined') module.exports = Cachot;
