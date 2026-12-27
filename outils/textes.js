/* Sort tous les textes français du code, découpés comme à l'écran : entre deux balises, avec {0}, {1} pour ce qui varie.
   node outils/textes.js            compte
   node outils/textes.js --json     la liste, avec les fichiers d'où elle vient */
const fs = require('fs'), path = require('path'), acorn = (() => { for (const p of ['acorn', '/opt/node-tools/node_modules/acorn']) try { return require(p); } catch { } throw Error('acorn manque'); })();
const SRC = path.join(__dirname, '../src');
const HORS = new Set(['parole.js']);
// Un gabarit devient une suite de morceaux ; chaque morceau hors balises est un texte
function morceaux(quasis) {
  let s = ''; quasis.forEach((q, i) => { s += (i ? `\u0001${i - 1}\u0002` : '') + q; });
  const out = []; let deb = 0, dans = false, g = null;
  for (let i = 0; i <= s.length; i++) {
    const c = s[i];
    if (!dans && (c === undefined || (c === '<' && /[a-z/!]/i.test(s[i + 1] || '')))) { if (i > deb) out.push({ t: s.slice(deb, i), d: deb, f: i }); dans = true; deb = i; g = null; }
    else if (dans) {
      if (g) { if (c === g) g = null; } else if (c === '"') g = c; else if (c === '>') { dans = false; const bal = s.slice(deb, i + 1); for (const m of bal.matchAll(/\b(aria-label|title|placeholder|alt|data-b1|data-tt)="([^"]*)"/g)) out.push({ t: m[2], d: deb + m.index + m[0].indexOf('"') + 1, f: deb + m.index + m[0].length - 1 }); deb = i + 1; }
    }
  }
  return { s, out };
}
const lisible = t => t.replace(/\u0001(\d+)\u0002/g, '{$1}');
const francais = t => { const x = t.replace(/\u0001\d+\u0002/g, ' ').replace(/&[a-z]+;/g, ' '); if (!/[a-zà-ÿœ]{2}/i.test(x)) return false; if (/^[\w$.#-]+$/.test(x.trim()) && !/^[A-ZÀ-ÝŒ][a-zà-ÿœ]+$/.test(x.trim()) && !/[à-ÿœ]/i.test(x)) return false; return !/^[\s\w-]*:[^ ]|[{}]|^\W*(var|calc|rgba?|linear-gradient)\(|^(M|m)\d/.test(x); };
function lire(fichier) {
  const code = fs.readFileSync(path.join(SRC, fichier), 'utf8'), ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'script', allowHashBang: true }), l = [];
  const voir = (n, par, cle) => {
    if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach(x => voir(x, par, cle)); if (!n.type) return;
    if (n.type === 'TemplateLiteral') l.push({ n, par, cle, q: n.quasis.map(q => q.value.cooked) });
    else if (n.type === 'Literal' && typeof n.value === 'string') l.push({ n, par, cle, q: [n.value] });
    for (const k in n) if (k !== 'type' && k !== 'start' && k !== 'end') voir(n[k], n, k);
  }; voir(ast.body, null, ''); return { code, ast, l };
}
module.exports = { SRC, HORS, lire, morceaux, lisible, francais };
if (require.main === module) {
  const T = new Map(); for (const f of fs.readdirSync(SRC).filter(f => f.endsWith('.js') && f !== 'sw.js')) for (const x of lire(f).l) for (const m of morceaux(x.q).out) { const t = m.t.trim(); if (!francais(t)) continue; const k = lisible(t); if (!T.has(k)) T.set(k, new Set()); T.get(k).add(f); }
  if (process.argv[2] === '--json') console.log(JSON.stringify([...T].map(([t, f]) => [t, [...f]]), null, 0)); else { const par = {}; let mots = 0; for (const [t, f] of T) { const a = [...f][0], w = t.split(/\s+/).length; mots += w; (par[a] ||= [0, 0])[0]++; par[a][1] += w; } console.log(T.size, 'textes différents,', mots, 'mots'); console.log(Object.entries(par).sort((a, b) => b[1][1] - a[1][1]).map(([f, x]) => `${f} ${x}`).join(' | ')); }
}
