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
const francais = t => { if (/^(\$1|,)"[A-Z]{2}"|^[a-z/]+\.json\?|^(\.\.?\/|https?:|rgba?\()|\.(js|png|json|html)$/.test(t)) return false; const x = t.replace(/\u0001\d+\u0002/g, ' ').replace(/\{[a-zA-Z]\w{0,7}\}/g, ' ').replace(/&[a-z]+;/g, ' '); if (!/[a-zà-ÿœ]{2}/i.test(x)) return false; if (/^[\w$.#-]+$/.test(x.trim()) && !/^[A-ZÀ-ÝŒ][a-zà-ÿœ]+(-[a-zà-ÿœ]+)*$/.test(x.trim()) && !/[à-ÿœ]/i.test(x)) return false; return !/^[\s\w-]*:[^ ]|[{}]|^\W*(var|calc|rgba?|linear-gradient)\(|^(M|m)\d/.test(x); };
// Quelques bouts de code écrits pour le français (accords, montants) ont leur version anglaise : outils/retouches.js
const RET = path.join(__dirname, 'retouches.js'), RETOUCHES = fs.existsSync(RET) ? require(RET) : {};
const nu = o => { for (const k in o) o[k] = Object.assign(Object.create(null), o[k]); return o; };
const C9 = path.join(__dirname, 'anglais-courts.json'), COURTS = fs.existsSync(C9) ? nu(JSON.parse(fs.readFileSync(C9, 'utf8'))) : {};
function lire(fichier) {
  let code = fs.readFileSync(path.join(SRC, fichier), 'utf8');
  for (const [a, b] of RETOUCHES[fichier] || []) { if (!code.includes(a)) throw Error(`retouche introuvable dans ${fichier} : ${a.slice(0, 80)}`); code = code.replaceAll(a, () => b); }
  const ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'script', allowHashBang: true }), l = [];
  // Un mot seul ('signe', 'contre') est un texte seulement s'il tombe tel quel dans une phrase affichée : on suit les conditions
  const vus = new Set(), mots = e => { if (!e) return; if (e.type === 'Literal') vus.add(e); else if (e.type === 'ConditionalExpression') { mots(e.consequent); mots(e.alternate); } else if (e.type === 'LogicalExpression') { mots(e.left); mots(e.right); } else if (e.type === 'BinaryExpression' && e.operator === '+') { mots(e.left); mots(e.right); } else if (e.type === 'MemberExpression' && e.computed) { if (e.object.type === 'ArrayExpression') e.object.elements.forEach(mots); if (e.object.type === 'ObjectExpression') e.object.properties.forEach(p => mots(p.value)); } };
  const marquer = n => { const { out } = morceaux(n.quasis.map(q => q.value.cooked)); for (const a of out) for (const m of a.t.matchAll(/\u0001(\d+)\u0002/g)) mots(n.expressions[+m[1]]); };
  const voir = (n, par, cle) => {
    if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach(x => voir(x, par, cle)); if (!n.type) return;
    if (n.type === 'TemplateLiteral') l.push({ n, par, cle, q: n.quasis.map(q => q.value.cooked) });
    else if (n.type === 'Literal' && typeof n.value === 'string') l.push({ n, par, cle, q: [n.value], vu: n.value.includes('<') || vus.has(n) });
    if (n.type === 'TemplateLiteral') marquer(n);
    for (const k in n) if (k !== 'type' && k !== 'start' && k !== 'end') voir(n[k], n, k);
  }; voir(ast.body, null, ''); return { code, ast, l };
}
/* Un morceau devient une clé : {0}, {1}… renumérotés dans le morceau. hints : le code derrière chaque trou. */
function cle(t, exprs) { const idx = [], k = t.replace(/\u0001(\d+)\u0002/g, (_, n) => { idx.push(+n); return `{${idx.length - 1}}`; }); return { k, idx, hints: idx.map(n => exprs[n]) }; }
function entrees(fichier) {
  const { code, ast, l } = lire(fichier), out = [];
  // Les anciennes notes de mise à jour restent en français : la version anglaise ne montre que la dernière
  let zone = [-1, -1]; const m = code.indexOf('const NOUVEAUTES'); if (m >= 0) { const v = trouver(ast, n => n.type === 'VariableDeclarator' && n.id.name === 'NOUVEAUTES'); if (v) zone = [v.start, v.end]; }
  for (const x of l) {
    if (x.n.start >= zone[0] && x.n.end <= zone[1]) continue;
    const ex = x.n.type === 'TemplateLiteral' ? x.n.expressions.map(e => code.slice(e.start, e.end)) : [], { s, out: mo } = morceaux(x.q), garde = [];
    for (const a of mo) { const t = a.t.trim(); const F9 = x.n.type === 'Literal' && COURTS.force && (COURTS.force[`${fichier.replace('.js', '')}|${x.n.value}`] ?? COURTS.force[x.n.value]); if (F9) { garde.push({ k: x.n.value, idx: [], hints: [], court: 'force', d: 0, f: x.n.value.length }); break; } const c = cle(t, ex), court = !francais(t); if (t.includes('§')) continue; const C = COURTS[x.n.type === 'TemplateLiteral' ? 'gabarits' : x.vu ? 'mots' : 'rien'] || Object.create(null); c.k = c.k.replace(/\u00a0/g, court ? ' ' : '\u00a0'); if (court && C[c.k] === undefined && C[`${fichier.replace('.js', '')}|${c.k}`] === undefined) continue; const d = a.d + a.t.indexOf(t); garde.push({ ...c, court: court && (x.n.type === 'TemplateLiteral' ? 'gabarits' : 'mots'), d, f: d + t.length }); }
    if (garde.length) out.push({ n: x.n, s, garde });
  }
  return { code, ast, out };
}
function trouver(n, f) { if (!n || typeof n !== 'object') return null; if (Array.isArray(n)) { for (const x of n) { const r = trouver(x, f); if (r) return r; } return null; } if (n.type && f(n)) return n; for (const k in n) if (k !== 'type') { const r = trouver(n[k], f); if (r) return r; } return null; }
const FICHIERS = () => fs.readdirSync(SRC).filter(f => f.endsWith('.js') && f !== 'sw.js' && f !== 'langue.js' && f !== 'jeu.js');
module.exports = { SRC, lire, morceaux, francais, cle, entrees, FICHIERS, acorn, COURTS };
if (require.main === module) { let T = new Set(), m = 0; for (const f of FICHIERS()) for (const x of entrees(f).out) for (const g of x.garde) if (!T.has(g.k)) { T.add(g.k); m += g.k.split(/\s+/).length; } console.log(T.size, 'textes différents,', m, 'mots'); }
