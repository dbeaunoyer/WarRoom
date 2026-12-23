// Regroupe la version construite en un seul fichier HTML (dist/hockey-simule.html).
import { readFileSync, writeFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../dist/${path}`, import.meta.url), 'utf8');

let html = read('index.html');
const script = html.match(/<script type="module" crossorigin src="\.\/([^"]+)"><\/script>/);
const style = html.match(/<link rel="stylesheet" crossorigin href="\.\/([^"]+)">/);
if (!script || !style) throw new Error('Balises introuvables dans dist/index.html');

// Des fonctions de remplacement : le code contient des « $ » que replace() interpréterait.
html = html.replace(style[0], () => `<style>${read(style[1])}</style>`).replace(script[0], () => '');
const code = read(script[1]).replace(/<\/script/gi, '<\\/script');
html = html.replace('</body>', () => `<script type="module">${code}</script>\n</body>`);

writeFileSync(new URL('../dist/hockey-simule.html', import.meta.url), html);
