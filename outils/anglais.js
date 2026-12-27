/* Fabrique la version anglaise du jeu : src/en/*.js et src/en.html, à partir du même code et de outils/anglais.json.
   node outils/anglais.js           écrit les fichiers
   node outils/anglais.js --verif   dit seulement s'ils sont à jour (et s'il manque des textes)
   Dans une traduction : {0} la valeur ; {0o} en rang (1st) ; {0?a|b} a si la valeur n'est pas vide, sinon b ; {0~x=a|y=b} remplace x par a, y par b. */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { SRC, entrees, FICHIERS, cle, francais, acorn, COURTS } = require('./textes.js');
const DICO = JSON.parse(fs.readFileSync(path.join(__dirname, 'anglais.json'), 'utf8')), PROPRE = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'anglais-fichier.json'), 'utf8')); } catch { return {}; } })();
const manque = new Map(), ORD = `(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})`, ARG = `((v,u)=>(v=''+v)[0]==='-'||v[0]==='−'?v[0]+'$'+v.slice(1)+u:'$'+v+u)`;
const q = t => `'${t.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`, brut = t => t.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
// Ponctuation anglaise : « x » → “x”, pas d'espace avant : ; ? ! %
const ponct = t => t.replace(/«[ \u00a0]?/g, '“').replace(/([.,]?)[ \u00a0]?»([.,]?)/g, (_, a, b) => `${b || a}”`).replace(/(^|[^\s:?{(,=])[ \u00a0]:(?=[\s<\u00a0]|$)/g, '$1:').replace(/(^|[^\s?:{(,=])[ \u00a0]([?!;])(?=[\s<”"]|$)/g, '$1$2').replace(/(^|\d)[ \u00a0]%/g, '$1%');
// « 1 points » : le nom s'accorde avec le nombre au moment d'afficher
const NOMS = 'points|games|goals|assists|wins|saves|shots|seasons|years|yrs|days|weeks|picks|players|teams|starts|shutouts|offers|rounds|months|minutes|tries|times';
const accord = t => t.replace(new RegExp(`\\{(\\d+)\\} (${NOMS})(?![\\w’'-])`, 'g'), (_, i, m) => `{${i}#${m}}`);
const traduire = (f, k) => { const t = PROPRE[f]?.[k] ?? DICO[k]; if (t === undefined) { if (!manque.has(k)) manque.set(k, f); return k; } return t; };
const court = (f, g) => { const c = COURTS[g.court], n = f.replace('.js', ''); const r = c[`${n}|${g.k}`] ?? c[g.k]; if (r === undefined) throw Error(`${f} : court « ${g.k} » (${g.court})`); return r; };
function fabriquer(f) {
  const { code, ast, out } = entrees(f), ed = new Map();
  for (const x of out) ed.set(x.n, x);
  // Le français écrit 3,5 : l'anglais garde le point
  const calls = [], regles = new Map(); const val = z => z?.type === 'Literal' && typeof z.value === 'string' ? z.value : null, regle = (n, f) => { regles.set(n, f); calls.push(n); }, voir = n => { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach(voir); if (n.type === 'CallExpression' && n.callee.property?.name === 'replace' && n.arguments[0]?.value === '.' && n.arguments[1]?.value === ',') calls.push(n); if (n.type === 'Literal' && n.value === 'fr-CA') calls.push(n); 
    // 1er, 2e : le rang ; 3,5 M$ : $3.5M ; un pluriel dès que ce n'est pas 1 ; ' et ' entre deux noms
    if (n.type === 'BinaryExpression' && n.operator === '+') { const v = val(n.right); if (/^(e|es|er|re)$/.test(v)) regle(n, m => `${ORD}(${m(n.left)})`); else if (/^[ \u00a0][Mk]\$$/.test(v)) regle(n, m => `${ARG}(${m(n.left)},'${v[1].toUpperCase()}')`); }
    if (n.type === 'ConditionalExpression' && val(n.alternate) === '' && /^[sx]$/.test(val(n.consequent)) && n.test.type === 'BinaryExpression' && n.test.operator === '>' && n.test.right.value === 1) regle(n, m => `${m(n.test.left)} !== 1 ? 's' : ''`);
    if (n.type === 'TemplateLiteral') n.expressions.forEach((e, i) => { if (i && !n.quasis[i].value.cooked && e.type === 'ConditionalExpression' && /^e|er|re$/.test(val(e.consequent)) && /^(e|er|re)$/.test(val(e.alternate) ?? '') || i && !n.quasis[i].value.cooked && e.type === 'ConditionalExpression' && val(e.consequent) === 'e' && e.alternate.type === 'ConditionalExpression' && /^(er|re)$/.test(val(e.alternate.alternate))) regle(e, m => `(${ORD}(${m(n.expressions[i - 1])})).replace(/\\d+/,'')`); });
    if (n.type === 'Literal' && typeof n.value === 'string' && !ed.has(n) && !n.value.startsWith('<') && ponct(n.value) !== n.value && !/\w+\{/.test(n.value)) regle(n, () => q(ponct(n.value)));
    if (n.type === 'TemplateElement' && ponct(n.value.raw) !== n.value.raw) regle(n, () => ponct(n.value.raw));
    if (n.type === 'Property' && !n.computed && (n.key.name === 'AG' || n.key.name === 'AD')) regle(n.key, () => n.key.name === 'AG' ? 'LW' : 'RW');
    // { Calme: … }[trait] : la clé change avec le mot qu'elle nomme
    if (n.type === 'Property' && !n.computed && !n.shorthand && n.key.type === 'Identifier' && /^(personnel|ui)\.js$/.test(f) && /^[A-ZÀ-Ý][a-zà-ÿ]/.test(n.key.name) && typeof DICO[n.key.name] === 'string') regle(n.key, () => q(DICO[n.key.name]));
    if (n.regex && /[«»]/.test(n.raw)) regle(n, () => n.raw.replace(/« /g, '“').replace(/ »/g, '”').replace(/«/g, '“').replace(/»/g, '”'));
    const f1 = { '1er': '1st', '1re': '1st', '1ers': '1st', '2e': '2nd', '3e': '3rd', ' et ': ' and ', ' %': '%', '\u00a0%': '%' }[val(n)]; if (f1 && !ed.has(n)) regle(n, () => `'${f1}'`);
    for (const k in n) if (k !== 'type') voir(n[k]); }; voir(ast.body);
  const tous = [...[...ed.keys()], ...calls].sort((a, b) => a.start - b.start || b.end - a.end);
  const morceau = (d, fin, sauf) => {
    let s = '', p = d;
    for (const n of tous) { if (n === sauf || n.start < p || n.end > fin || n.start < d) continue; s += code.slice(p, n.start) + ecrire(n); p = n.end; }
    return s + code.slice(p, fin);
  };
  const ecrire = n => {
    if (regles.has(n) && !(ed.has(n))) return regles.get(n)(z => morceau(z.start, z.end, n));
    if (n.type === 'CallExpression') return morceau(n.callee.object.start, n.callee.object.end, n);
    if (n.value === 'fr-CA') return "'en-US'";
    const x = ed.get(n); let s = '', p = 0;
    for (const g of x.garde) {
      s += x.s.slice(p, g.d) + accord(g.court ? court(f, g) : traduire(f, g.k)).replace(/\{(\d+)([^{}]*)\}/g, (_, i, mod) => { if (g.idx[i] === undefined) throw Error(`${f} : trou {${i}} de trop dans « ${g.k} »`); return `\u0001${g.idx[i]}\u0002${mod}\u0003`; }); p = g.f;
    }
    s += x.s.slice(p);
    if (n.type === 'Literal') return q(ponct(s));
    return '`' + s.split(/(\u0001\d+\u0002(?:[^\u0003\u0001<>]*\u0003)?)/).map((t, j) => {
      const m = /^\u0001(\d+)\u0002(?:([^\u0003]*)\u0003)?$/.exec(t); if (!m) return brut(ponct(t));
      const e = n.expressions[+m[1]], E = morceau(e.start, e.end, n), mod = m[2] || '';
      if (!mod) return '${' + E + '}'; if (mod === 'o') return '${' + ORD + `(${E})}`;
      if (mod[0] === '#') return '${((n,m)=>n+" "+(+n===1?m:m+"s"))(' + E + `,'${mod.slice(1).replace(/s$/, '')}')}`;
      if (mod === 'p') return '${(x=>x+(/s$/.test(x)?"’":"’s"))(' + E + ')}'; if (mod[0] === '?') { const [a, b = ''] = mod.slice(1).split('|'); return '${(' + E + `)?${q(a)}:${q(b)}}`; }
      if (mod[0] === '~') { const o = mod.slice(1).split('|').map(z => { const i = z.indexOf('='); return `${q(z.slice(0, i))}:${q(z.slice(i + 1))}`; }).join(','); return '${(v=>({' + o + `})[v]??v)(${E})}`; }
      throw Error(`${f} : {${m[1]}${mod}} inconnu dans « ${x.s.slice(0, 80)} »`);
    }).join('') + '`';
  };
  const r = morceau(0, code.length).replaceAll('§', ''); acorn.parse(r, { ecmaVersion: 'latest', sourceType: 'script' });
  return `/* Fabriqué par outils/anglais.js à partir de src/${f} : ne pas modifier ici. */\n${r}`;
}
function page() {
  const RET = require('./retouches.js').page || []; let h = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
  for (const [a, b] of RET) { if (!h.includes(a)) throw Error('retouche de page introuvable : ' + a.slice(0, 80)); h = h.replaceAll(a, () => b); }
  h = h.replace(/<script src="([\w]+\.js\?v=)/g, '<script src="en/$1').replace('<html lang="fr-CA">', '<html lang="en">');
  const t = s => { const k = s.trim(); return francais(k) ? s.replace(k, () => traduire('index.html', k)) : s; };
  h = h.split(/(<style>[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<!--[\s\S]*?-->)/).map((b, i) => {
    if (/^<style/.test(b)) return b; if (/^<!--/.test(b)) return ''; if (/^<script>/.test(b)) return b.replace(/(const PHRASES = \[)(.*?)(\];)/, (_, d, l, f) => d + l.replace(/'([^']+)'/g, (_, k) => JSON.stringify(traduire('index.html', k))) + f);
    return b.replace(/>([^<]+)</g, (_, s) => `>${t(s)}<`).replace(/\b(aria-label|title|placeholder|alt|content)="([^"]*)"/g, (m0, a, s) => /^(default-src|width=|https?:|#|[\d.]+$|\w+$)/.test(s) ? m0 : `${a}="${t(s)}"`);
  }).join('');
  const js = /<script>([\s\S]*?)<\/script>/.exec(h)[1];
  return h.replace(/'sha256-[^']+'/, () => `'sha256-${crypto.createHash('sha256').update(js).digest('base64')}'`);
}
const sorties = { 'en.html': page() }; for (const f of FICHIERS()) sorties[`en/${f}`] = fabriquer(f);
// Le dictionnaire des parties sauvegardées (src/langue.js) : seulement les textes du jeu, pas les mots de code
{ const vus = new Map(); for (const f of FICHIERS()) for (const x of entrees(f).out) for (const g of x.garde) if (!g.court || g.court === 'gabarits' && /[a-zà-ÿ]{3}/.test(g.k.replace(/\{\d+\}/g, ''))) { const t = g.court ? court(f, g) : traduire(f, g.k); if (!vus.has(g.k)) vus.set(g.k, ponct(t)); }
  for (const [k, v] of Object.entries(COURTS.force)) if (/^engine\|[a-z]{6,}$/.test(k) && !/obstruction|cinglage|rudesse|assaut|plongeon|inconduite|instigateur|dardage|victoires|blanchissages/.test(k)) vus.set(k.slice(7), v);
  for (const [a, b] of [['Dre Karine Phaneuf', 'Dr. Karine Phaneuf'], ['DG, {0}', 'GM, {0}'], ['Toujours intéressé?', 'Still interested?']]) vus.set(a, b);
  sorties['en/dico.json'] = '[\n' + [...vus].filter(([a, b]) => a !== b).map(x => JSON.stringify(x)).join(',\n') + '\n]\n'; }
{ const { version, points } = require('./nouveautes-en.json'); sorties['en/nouveautes.json'] = JSON.stringify({ version, points }, null, 2) + '\n';
  const m = JSON.parse(fs.readFileSync(path.join(SRC, 'manifest.webmanifest'), 'utf8')); sorties['en/manifest.webmanifest'] = JSON.stringify({ ...m, description: 'Hockey general manager simulation', lang: 'en', start_url: '../en.html', scope: '../', icons: m.icons.map(x => ({ ...x, src: `../${x.src}` })) }, null, 2) + '\n'; }
/* Le jeu en un seul fichier, dans l'ordre de outils/ordre.json : une seule demande au lieu de 59, et jamais deux versions mêlées.
   Sans les commentaires, mais les lignes restent en place : PLAN dit où commence chaque fichier, pour les codes de panne.
   `const` devient `var` au premier niveau : « typeof Autre » se lit alors sans erreur, même avant que l'autre soit chargé. */
function paquet(lire) {
  const plan = []; let ligne = 2, corps = '';
  for (const n of require('./ordre.json')) {
    const code = lire(`${n}.js`), notes = [], ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'script', onComment: notes });
    const coupes = [...notes.map(c => [c.start, c.end, code.slice(c.start, c.end).replace(/[^\n]/g, '')]), ...ast.body.filter(x => x.type === 'VariableDeclaration' && x.kind !== 'var').map(x => [x.start, x.start + x.kind.length, 'var'])].sort((a, b) => a[0] - b[0]);
    let s = '', p = 0; for (const [d, f, r] of coupes) { s += code.slice(p, d) + r; p = f; } s += code.slice(p);
    if (!s.endsWith('\n')) s += '\n'; plan.push([n, ligne]); ligne += s.split('\n').length; corps += s + ';\n';
  }
  return `var PLAN = ${JSON.stringify(plan)};\n${corps}`;
}
{ const lire = f => fs.readFileSync(path.join(SRC, f), 'utf8'); sorties['jeu.js'] = paquet(lire); sorties['en/jeu.js'] = paquet(f => sorties[`en/${f}`] || lire(f)); }
module.exports = { sorties, manque };
if (require.main === module) {
  const verif = process.argv.includes('--verif'); let vieux = 0; fs.mkdirSync(path.join(SRC, 'en'), { recursive: true });
  for (const [f, t] of Object.entries(sorties)) { const p = path.join(SRC, f), a = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null; if (a !== t) { vieux++; if (!verif) fs.writeFileSync(p, t); } }
  console.log(`${Object.keys(sorties).length} fichiers, ${vieux} ${verif ? 'pas à jour' : 'écrits'}, ${manque.size} textes sans traduction`); if (verif && (vieux || manque.size)) process.exit(1);
}
