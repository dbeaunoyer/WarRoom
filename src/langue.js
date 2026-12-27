/* Une partie commencée dans une langue et ouverte dans l'autre : ses textes déjà écrits (courriels, journal, blessures…)
   passent par le même dictionnaire que le jeu (en/dico.json). Ce qui n'y est pas garde sa langue d'origine. */
'use strict';
const Langue = (() => {
  const TROU = /\{(\d+|[a-zA-Z]\w*)([^{}]*)\}/g, esc = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rang = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  // Une phrase à trous devient un motif ; motif null si la phrase ne peut pas se lire à l'envers
  function motif(t) {
    const ordre = []; let r = '^', p = 0, lit = '', long = '';
    for (const m of t.matchAll(TROU)) {
      lit = t.slice(p, m.index); if (lit.length > long.length) long = lit; r += esc(lit); p = m.index + m[0].length;
      const [, i, mod] = m; if (ordre.includes(i)) return null;
      if (!mod) r += '(.*?)'; else if (mod === 'o') r += '(\\d+)(?:st|nd|rd|th)'; else if (mod === 'p') r += '(.+?)(?:’s|’)'; else return null;
      ordre.push(i);
    }
    lit = t.slice(p); if (lit.length > long.length) long = lit;
    if (long.trim().length < 3) return null;
    // « {0} {1} rangs » : rien ne dit où finit le premier trou. On essaie aussi avec deux, trois et quatre mots
    const s = r + esc(lit) + '$', autres = s.includes('(.*?) (.*?)') ? [2, 3, 4].map(n => RegExp(s.replace('(.*?) (.*?)', `((?:\\S+ ){${n - 1}}\\S+) (.*?)`), 's')) : [];
    return { re: RegExp(s, 's'), autres, long, ordre };
  }
  function remplir(t, v) {
    return t.replace(TROU, (_, i, mod) => {
      const x = v[i] ?? ''; if (!mod) return x; if (mod === 'o') return isNaN(parseInt(x)) ? x : rang(parseInt(x)); if (mod === 'p') return x + (/s$/.test(x) ? '’' : '’s');
      if (mod[0] === '?') { const [a, b = ''] = mod.slice(1).split('|'); return x ? a : b; }
      if (mod[0] === '~') { for (const z of mod.slice(1).split('|')) { const k = z.indexOf('='); if (z.slice(0, k) === x) return z.slice(k + 1); } return x; }
      return x;
    });
  }
  /* Traduit la partie sur place. paires : [français, anglais] ; vers : 'en' ou 'fr'. */
  function traduire(S, paires, vers) {
    // Des mots qui trahissent l'ancienne langue dans un morceau déjà traduit : la phrase n'a pas été lue comme il faut
    const trahi = vers === 'en' ? /(^|\s)(le|la|les|des|une|est|dans|pour|avec|du|et|qui|que)(?=[\s.,]|$)/ : /(^|\s)(the|of|with|for|and|is|was|his|that|who|across|He’s|She’s)(?=[\s.,]|$)/;
    const phrases = t => t.replace(/([.!?])\s+(?=[A-ZÀ-Ý«“])/g, '$1\n§').split('\n§');
    const exact = new Map(), motifs = [], memo = new Map(), de = vers === 'en' ? 0 : 1;
    // Un morceau encore dans l'ancienne langue : mieux vaut laisser toute la phrase que la traduire à moitié
    const reste = vers === 'en' ? /(^|\s)(le|la|les|des|un|une|est|dans|pour|avec|sur|du|pas|de|et|à|en|sans|mon|ton|son|ce|qui|que)\s|\s:|[«»]/i : /(^|\s)(the|a|an|is|in|for|with|on|of|not|to|and|my|your|his|that|who)\s|[“”]/i;
    for (const p of paires) { const a = p[de], b = p[1 - de]; if (a.includes('{')) { const m = motif(a); if (m) motifs.push([m, b]); } else if (!exact.has(a)) exact.set(a, b); }
    motifs.sort((x, y) => y[0].long.length - x[0].long.length);
    // « Verdict des examens : » est gardé avec son deux-points
    const tete = (t, n) => { const x = exact.get(vers === 'en' ? `${t} :` : `${t}:`); return x === undefined ? mot(t, n) : x.replace(/\s*:$/, ''); };
    const mot = (t, n = 0) => {
      if (t.length < 2 || !/[a-zà-ÿ]/i.test(t)) return t;
      const e = exact.get(t); if (e !== undefined) return e;
      // « Étoiles : tir le plus puissant », « Diagnostic : Commotion » : le jeu change la première lettre selon la place dans la phrase
      if (n) { const c = t[0], bas = c === c.toLowerCase(), h = exact.get((bas ? c.toUpperCase() : c.toLowerCase()) + t.slice(1)); if (h) return (bas ? h[0].toLowerCase() : h[0].toUpperCase()) + h.slice(1); }
      const g = memo.get(t); if (g !== undefined) return g; let r = t;
      const s = t.trim(); if (s !== t && s) r = t.replace(s, () => mot(s, n + 1));
      else {
        if (/\s/.test(t)) for (const [m, b] of motifs) { if (!t.includes(m.long)) continue; const x0 = m.re.exec(t); if (!x0) continue; let x = x0, v = {}; const net = y => m.ordre.every((i, k) => { const z = mot(y[k + 1], n + 1); return !trahi.test(z) && (z !== y[k + 1] || !reste.test(z + ' ')); });
          if (m.autres.length && !net(x0)) for (const a of m.autres) { const y = a.exec(t); if (y && net(y)) { x = y; break; } }
          if (m.ordre.some((i, k) => (v[i] = mot(x[k + 1], n + 1)) === x[k + 1] ? reste.test(v[i]) : trahi.test(v[i]))) continue; r = remplir(b, v);
          // Un seul motif a avalé plusieurs phrases : si chacune se traduit à part, c'est la bonne lecture
          if (n < 2 && x.slice(1).some(y => phrases(y).length > 1)) { const l = phrases(t), o = l.map(y => mot(y, n + 1)); if (o.every((y, k) => y !== l[k] && !trahi.test(y))) r = o.join(' '); }
          break; }
        // « … » autour, ou un titre suivi d'un deux-points
        const g9 = r === t && n < 3 ? /^« ([^«]*) »$|^“([^“]*)”$/s.exec(t) : null; if (g9) { const d = g9[1] || g9[2], e9 = mot(d, n + 1); if (e9 !== d) r = vers === 'en' ? `“${e9}”` : `« ${e9} »`; }
        const p9 = r === t && n < 3 ? t.indexOf(vers === 'en' ? ' : ' : ': ') : -1; if (p9 > 0) { const a = t.slice(0, p9), b = t.slice(p9 + (vers === 'en' ? 3 : 2)), c = tete(a, n + 1), d = mot(b, n + 1); if ((c !== a || !reste.test(a + ' ')) && (d !== b || !reste.test(b + ' ')) && !/[\d\s]$/.test(a)) r = `${c}${vers === 'en' ? ': ' : ' : '}${d}`; }
        // Plusieurs phrases collées : chacune à son tour
        if (r === t && n < 2) { const l = phrases(t); if (l.length > 1) r = l.map(x => mot(x, n + 1)).join(' '); }
      }
      if (r !== t && vers === 'en') r = r.replace(/(^|\s),(\d{3})\b/g, '$1.$2').replace(/(\d),(\d\d?)(?!\d)/g, '$1.$2');
      memo.set(t, r); return r;
    };
    // Un prénom et un nom ne se traduisent jamais (Ville Hakala est finlandais)
    const voir = x => { if (!x || typeof x !== 'object') return; const nomme = typeof x.f === 'string' && typeof x.l === 'string'; for (const k of Object.keys(x)) { const v = x[k]; if (typeof v === 'string') { if (!nomme) x[k] = mot(v); else if (k === 'f' && v === 'City') x[k] = 'Ville'; else if (k !== 'f' && k !== 'l') x[k] = mot(v); } else voir(v); if (!Array.isArray(x) && /[^\w:.-]/.test(k) && exact.has(k)) { x[exact.get(k)] = x[k]; delete x[k]; } } };
    voir(S); S.langue = vers; return S;
  }
  /* Avant la 3.51.0, le retour au français mêlait deux phrases dans les dossiers du repêchage :
     « Moyen de across the board. (…) He’s down 18 rangs à la centrale. » On les relit une par une. */
  const MELE = /^(\S+) de (.*?)\s*(He’s up|He’s down) (\d+ rangs? à la centrale\.)$/;
  const boites = S => (S.P || []).flatMap(p => p.sem?.b || []).filter(b => MELE.test(b[2]));
  function reparer(S, paires) {
    const l = boites(S); if (!l.length) return 0;
    const enAnglais = new Map(paires.map(([a, b]) => [a, b]));
    for (const b of l) {
      const [, un, suite, sens, fin] = MELE.exec(b[2]), x = { a: `${enAnglais.get(un) || un} ${suite}` };
      traduire(x, paires, 'fr'); b[2] = `${x.a} ${sens === 'He’s up' ? 'Il monte' : 'Il descend'} de ${fin}`;
    }
    return l.length;
  }
  return { traduire, reparer, mele: S => boites(S).length > 0 };
})();
if (typeof module !== 'undefined') module.exports = Langue;
