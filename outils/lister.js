/* Ce qui reste à traduire, numéroté, avec le code derrière chaque trou. node outils/lister.js [fichier…] */
const fs = require('fs'), path = require('path'), { entrees, FICHIERS } = require('./textes.js');
const D = path.join(__dirname, 'anglais.json'), dico = fs.existsSync(D) ? JSON.parse(fs.readFileSync(D, 'utf8')) : {};
const vus = new Map(), noms = process.argv.slice(2).length ? process.argv.slice(2) : FICHIERS();
for (const f of noms) { for (const x of entrees(f).out) for (const g of x.garde) if (dico[g.k] === undefined && !vus.has(g.k)) vus.set(g.k, [f, g.hints]); }
const l = [...vus]; fs.writeFileSync(path.join(__dirname, '../../afaire.json'), JSON.stringify(l.map(x => x[0])));
let f0 = ''; const sort = []; l.forEach(([k, [f, h]], i) => { if (f !== f0) sort.push(`# ${f0 = f}`); sort.push(`${i} ${k.replace(/\n/g, '⏎')}${h.map((x, j) => /^[\w.$]+$/.test(x) && x.length < 4 ? '' : ` «${j}:${x.replace(/\s+/g, ' ').slice(0, 34)}»`).join('')}`); });
console.log(sort.join('\n'));
