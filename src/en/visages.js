/* Fabriqué par outils/anglais.js à partir de src/visages.js : ne pas modifier ici. */
/* Les têtes des entraîneurs : une par entraîneur, toujours la même d'une partie à l'autre.
   Dessinées ici, sans image à télécharger. Aucun accès à la page. */
const Visages = (() => {
  const PEAU = [['#e6bd9c', '#d3a582', '#bd8c6b'], ['#dbad8a', '#c99a78', '#b98a68'], ['#cd9b74', '#b98660', '#a0704c'], ['#a8744f', '#935f3d', '#7b4d30'], ['#80533a', '#6d442e', '#573423'], ['#5f3d2b', '#4e3022', '#3b2318']];
  const POIL = ['#1f1b19', '#3b2a1e', '#6b4527', '#b0813f', '#a14d22', '#7d838a', '#c3c8cc', '#eceff1'];
  const VESTON = ['#1d2836', '#232323', '#3a3f47', '#4a2f27', '#24382f', '#33284a', '#5a5348'];
  const CRAVATE = ['#d4a44c', '#a33b43', '#2f6fb0', '#3b7d5c', '#8a8f96', '#e9edf0', '#c2622d'];
  // Forme du visage : ovale, carrée, ronde, longue
  const FORME = ['M39 28c0-16 9-24 21-24s21 8 21 24c0 17-9 29-21 29S39 45 39 28z', 'M39 27c0-15 9-23 21-23s21 8 21 23c0 8 0 14-2 19-3 7-11 11-19 11s-16-4-19-11c-2-5-2-11-2-19z', 'M37 30c0-17 10-26 23-26s23 9 23 26c0 16-10 27-23 27S37 46 37 30z', 'M41 27c0-15 8-23 19-23s19 8 19 23c0 19-8 32-19 32S41 46 41 27z'];
  const boucles = l => l.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
  // Cheveux : [derrière la tête, devant]
  const CHEVEUX = {
    0: ['', '<path d="M38 29C35 9 46 1 60 1s25 8 22 28c-3-9-6-13-10-14-8 3-20 3-26 0-3 2-6 6-8 14z"/>'],
    1: ['', '<path d="M38 27C37 10 47 4 60 4s23 6 22 23c-2-6-4-9-7-11-9-3-21-3-30 0-3 2-5 5-7 11z"/>'],
    2: ['', '<path d="M50 9q8-4 16-1" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".28"/>'],
    3: ['', '<path d="M38 40c-4-7-4-14 0-20l4 2c-1 5-1 11 0 17zM82 40c4-7 4-14 0-20l-4 2c1 5 1 11 0 17z"/>'],
    4: ['', '<path d="M37 31C33 8 46-1 61 0c15 0 25 9 22 31-2-9-4-14-8-17-7-4-22-4-29 0-4 3-7 8-9 17z"/><path d="M48 9q12-6 24 0M52 5q9-4 17 1" fill="none" stroke="#fff" stroke-width="1.2" opacity=".22"/>'],
    5: ['', boucles([[42, 20, 6], [44, 12, 7], [52, 7, 7], [61, 5, 7], [70, 8, 7], [77, 13, 6.5], [79, 21, 5.5], [52, 13, 5], [66, 13, 5]])],
    6: ['', '<path d="M37 31C32 9 46-1 62 0c15 1 24 12 20 31-1-7-4-12-7-15-12 2-24-1-31-6 1 9-5 12-7 21z"/>'],
    7: ['', '<path d="M38 32C35 16 42 6 52 4c-4 5-5 8-5 11-4 3-7 9-9 17zM82 32c3-16-4-26-14-28 4 5 5 8 5 11 4 3 7 9 9 17zM51 5c6-3 12-3 18 0-6 3-12 3-18 0z"/>'],
    8: ['<path d="M38 24c-4 12-5 24-7 36 6 4 12 5 17 4h24c5 1 11 0 17-4-2-12-3-24-7-36z"/>', '<path d="M37 30C34 9 46 1 60 1s26 8 23 29c-3-9-6-13-10-15-8 3-20 3-26 0-4 2-7 6-10 15z"/>'],
    9: ['', '<path d="M36 34C32 11 45 0 60 2c15-2 28 9 24 32-4-10-10-15-24-23-14 8-20 13-24 23z"/>'],
    a: ['<path d="M34 30C32 6 46 0 60 0s29 6 26 30c-1 13 2 23 4 35 1 9-1 17-6 21-4-1-8-4-9-9l-3-17H48l-3 17c-1 5-5 8-9 9-5-4-7-12-6-21 2-12 5-22 4-35z"/>', '<path d="M38 29C35 9 46 1 60 1s25 8 22 28c-3-9-6-13-10-14-8 3-20 3-26 0-3 2-6 6-8 14z"/>'],
    b: ['<path d="M33 50C28 10 43-1 60-1s32 11 27 51c-5 4-11 4-15 1H48c-4 3-10 3-15-1z"/>', '<path d="M37 34C34 10 46 1 60 1s26 9 23 33c-3-8-5-13-8-17-9 2-22 0-28-4-1 8-7 11-10 21z"/>'],
    c: ['<circle cx="78" cy="7" r="9"/>', '<path d="M38 28C35 9 46 2 60 2s25 7 22 26c-3-8-6-11-10-13-8 2-20 2-26 0-3 2-6 5-8 13z"/>'],
    d: ['<path d="M76 8c16 2 20 18 16 34-1 9-3 14-7 20 0-14-3-28-12-38z"/>', '<path d="M38 29C35 9 46 1 60 1s25 8 22 28c-2-10-5-14-9-16-9 1-20 1-26 1-4 3-7 7-9 15z"/>'],
    e: [boucles([[36, 20, 9], [33, 33, 9], [34, 46, 8], [46, 7, 9], [60, 3, 9], [74, 7, 9], [84, 20, 9], [87, 33, 9], [86, 46, 8]]), boucles([[43, 16, 6], [51, 11, 6], [60, 9, 6], [69, 11, 6], [77, 16, 6]])],
  };
  const barbe = (n, k) => { const plein = 'M39 33c2 9 5 11 10 11 4-3 18-3 22 0 5 0 8-2 10-11 1 15-8 26-21 26S38 48 39 33z', mous = 'M49 45c3-4 8-4 11-2 3-2 8-2 11 2-4 2-8 2-11 0-3 2-7 2-11 0z';
    return ['', `<path d="${plein}" fill="${k}" opacity=".26"/>`, `<path d="${mous}" fill="${k}"/>`, `<path d="${mous}" fill="${k}"/><path d="M53 51h14c0 6-3 9-7 9s-7-3-7-9z" fill="${k}"/>`, `<path d="${plein}" fill="${k}"/><path d="${mous}" fill="${k}"/>`, `<path d="M38 32c2 10 6 12 11 12 4-3 18-3 22 0 5 0 9-2 11-12 3 20-7 36-22 36S35 52 38 32z" fill="${k}"/><path d="${mous}" fill="${k}"/>`][n]; };
  const lunettes = n => ['', '<g fill="#ffffff18" stroke="#15181c" stroke-width="1.8"><circle cx="51.500" cy="34" r="6"/><circle cx="68.500" cy="34" r="6"/><path d="M57.500 33q2.500-2 5 0M45.500 33l-5-2M74.500 33l5-2" fill="none"/></g>', '<g fill="#ffffff18" stroke="#15181c" stroke-width="2"><rect x="44.500" y="29.500" width="13" height="9" rx="2"/><rect x="62.500" y="29.500" width="13" height="9" rx="2"/><path d="M57.500 33h5M44.500 32l-4-1M75.500 32l4-1" fill="none"/></g>', '<g fill="none" stroke="#c9a45a" stroke-width="1.300"><circle cx="51.500" cy="34.500" r="5.500"/><circle cx="68.500" cy="34.500" r="5.500"/><path d="M57 34q3-2 6 0M46 33l-5-2M74 33l5-2"/></g>'][n];
  // Une tête par ligne, dans l'ordre de Entraineurs.BANC : peau, forme, cheveux, couleur, barbe, lunettes, rides, veston, cravate
  const TETES = ('105500100 100210000 107200211 003620115 113101020 101602123 116502210 104100011 012001121 008310030 114040212 103710140 102001200 119250003 107630160 019300204 103522211 201150033 106110022 '
    + '115420240 009700134 202141021 401010206 114230126 006310041 107401213 115101052 004300222 103721151 201350000 002000224 105640110 112131035 009140203 114300142 10a200050 107510221 004630116 206110031 113641160 205010215 401050044 '
    + '117602210 001303120 421012034 010440200 026002010 106611110 213620201 014600224 300050110 000712105 511040000 402031213 121120030 234520121 027301102 007410120 034310065 022650244 006713100 116620234 031231010 019110026 '
    // Les adjoints montés derrière le banc : hommes, puis femmes
    + '101241001 206130212 119400020 205250134 501010143 114521226 000340201 112141012 303600120 007430235 116251004 402040216 210110132 108121225 '
    + '10b100002 00a300040 20c100055 10d401000 50e000020 10b602110 32a000035 00c303001').split(' ');
  const HOMMES = [64, 78], FEMMES = [78, 86];
  // n : la tête voulue ; club : la couleur de cravate du club quand la tête n'en a pas
  function tete(n, club) {
    const [pe, fo, ch, co, ba, lu, ri, ve, cr] = TETES[n] || TETES[0], [p1, p2, p3] = PEAU[pe], k = POIL[co], [der, dev] = CHEVEUX[ch], fem = /[a-e]/.test(ch), blanc = +co >= 5;
    const sourcil = ch === '2' ? POIL[1] : blanc ? '#8d9399' : k, v = VESTON[ve], c = cr === '0' && club ? club : CRAVATE[cr];
    return `<path d="M8 112c2-30 18-42 38-46h28c20 4 36 16 38 46z" fill="${v}"/>${der ? `<g fill="${k}">${der}</g>` : ''}<path d="M46 66l14 26 14-26-6-6H52z" fill="#e9edf0"/>${fem ? '' : `<path d="M57 72h6l4 34-7 6-7-6z" fill="${c}"/>`}<path d="M46 66l-6 10 18 30M74 66l6 10-18 30" fill="none" stroke="#0a0e13" stroke-opacity=".7" stroke-width="3"/>
      <path d="M50 48h20v14q-10 10-20 0z" fill="${p2}"/>${fem || ch === '8' ? '' : `<circle cx="${fo === '2' ? 36.5 : 38.5}" cy="34" r="4" fill="${p2}"/><circle cx="${fo === '2' ? 83.5 : 81.5}" cy="34" r="4" fill="${p2}"/>`}<path d="${FORME[fo]}" fill="${p1}"/>${+ri > 1 ? `<path d="M52 21q8-2 16 0M53 24.500q7-1.500 14 0" stroke="${p3}" stroke-width="1" fill="none" opacity=".7"/>` : ''}${+ri > 0 ? `<path d="M50 41q-2 3-1 6M70 41q2 3 1 6" stroke="${p3}" stroke-width="1.200" fill="none" stroke-linecap="round"/>` : ''}
      <path d="M46.500 29.500q4.500-3 9.500-.5M64 29q5-2.500 9.500.5" stroke="${sourcil}" stroke-width="${fem ? 1.8 : 2.6}" fill="none" stroke-linecap="round"/><circle cx="51.500" cy="34" r="1.800" fill="#2b221c"/><circle cx="68.500" cy="34" r="1.800" fill="#2b221c"/><path d="M60 34l-2 8h4" fill="none" stroke="${p3}" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"/>
      ${barbe(+ba, k)}<path d="${n % 3 === 1 || n === 35 ? 'M54 48q6 3 12 0' : n % 3 === 2 ? 'M54 49.500q6-2 12 0' : 'M54 48.500h12'}" stroke="${fem ? '#a5524e' : '#8d5a48'}" stroke-width="2" fill="none" stroke-linecap="round"/>${lunettes(+lu)}<g fill="${k}">${dev}</g>`;
  }
  // La tête d'un entraîneur : son rang sur la liste. Les adjoints promus prennent les suivantes chacun leur tour.
  function rang(i, k) {
    if (i < 1000) return i % HOMMES[0];
    const [a, b] = (typeof Entraineurs !== 'undefined' ? Entraineurs : require('./coachs.js')).femme(k) ? FEMMES : HOMMES;
    return a + (i - 1000) % (b - a);
  }
  // Un DG garde la même tête d'une saison à l'autre : elle est tirée de son nom
  const DAMES = /^(Sylvie|Dana|Julie|Nancy|Ingrid|Chantal|Hélène|Francine|Karen|Audrey) /;
  function dg(nom) {
    const f = DAMES.test(nom), l = TETES.map((x, i) => i).filter(i => /[a-e]/.test(TETES[i][2]) === f); let h = 7;
    for (const c of nom) h = (h * 31 + c.charCodeAt(0)) % 99991;
    return l[h % l.length];
  }
  // Le visage seul d'un joueur, pour aller sous un casque : toujours le même pour le même joueur
  function visage(id) {
    const q = k => { const v = Math.sin(id * 57.31 + k * 19.7) * 43758.5; return v - Math.floor(v); }, x = q(1), [p1, p2, p3] = PEAU[x < .42 ? 0 : x < .74 ? 1 : x < .86 ? 2 : x < .92 ? 3 : x < .97 ? 4 : 5], k = POIL[x > .86 ? 0 : Math.floor(q(2) * 5)], fo = Math.floor(q(3) * 4), ba = [0, 1, 1, 2, 3, 4, 4, 5][Math.floor(q(4) * 8)], b = Math.floor(q(5) * 3);
    return `<path d="M47 48h26v22q-13 9-26 0z" fill="${p2}"/><path d="${FORME[fo]}" fill="${p1}"/><path d="M50 41q-2 3-1 6M70 41q2 3 1 6" stroke="${p3}" stroke-width="1.200" fill="none" stroke-linecap="round"/><path d="M46 28.500l10 1.800M64 30.300l10-1.800" stroke="${k}" stroke-width="2.800" fill="none" stroke-linecap="round"/><g class="yeux64"><ellipse cx="51.500" cy="34" rx="3.400" ry="2" fill="#f4f6f8"/><ellipse cx="68.500" cy="34" rx="3.400" ry="2" fill="#f4f6f8"/><circle cx="51.500" cy="34" r="1.700" fill="#2b221c"/><circle cx="68.500" cy="34" r="1.700" fill="#2b221c"/></g><path d="M60 34l-2 8h4" fill="none" stroke="${p3}" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"/>${barbe(ba, k)}<path d="${['M54 49.500q6-2 12 0', 'M54 48.500h12', 'M55 49.500q5-3 11-1'][b]}" stroke="#8d5a48" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  }
  return { TETES, tete, rang, dg, visage };
})();
if (typeof module !== 'undefined') module.exports = Visages;
