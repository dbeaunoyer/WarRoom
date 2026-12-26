/* Lance les tests fichier par fichier et affiche la progression à mesure.
   npm test                      tous les fichiers
   npm test -- trade room        seulement ces fichiers
   PARALLELE=1 npm test          un fichier à la fois */
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');

const racine = path.join(__dirname, '..');
const demandes = process.argv.slice(2).map(a => path.basename(a).replace(/\.test\.js$|\.js$/, ''));
// les plus longs partent en premier : la suite finit plus vite
const LONGS = ['news', 'contracts', 'engine', 'draftroom', 'room', 'recits', 'ligue', 'signature', 'draft', 'trade'], rang = f => (LONGS.indexOf(f.slice(0, -8)) + 1) || 99;
const fichiers = fs.readdirSync(__dirname).filter(f => f.endsWith('.test.js') && (!demandes.length || demandes.includes(f.slice(0, -8)))).sort((a, b) => rang(a) - rang(b) || (a < b ? -1 : 1));
if (!fichiers.length) { console.log('Aucun fichier de test ne correspond.'); process.exit(1); }

const parallele = Math.max(1, +process.env.PARALLELE || os.cpus().length - 1);
const debut = Date.now(), encours = new Map(), rates = [];
let suivant = 0, finis = 0, reussis = 0, echecs = 0;

const duree = ms => { const s = Math.round(ms / 1000); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}`; };
const barre = () => { const n = Math.round(20 * finis / fichiers.length); return `[${'#'.repeat(n)}${'.'.repeat(20 - n)}] ${finis}/${fichiers.length}`; };

function lancer() {
  if (suivant >= fichiers.length) return;
  const f = fichiers[suivant++];
  let sortie = '';
  encours.set(f, Date.now());
  const p = spawn(process.execPath, ['--require', './tests/graine.js', '--test-reporter=tap', path.join('tests', f)], { cwd: racine });
  p.stdout.on('data', d => sortie += d);
  p.stderr.on('data', d => sortie += d);
  p.on('close', (code, signal) => {
    const n = c => +(sortie.match(new RegExp(`^# ${c} (\\d+)`, 'm')) || [0, 0])[1];
    const rate = code !== 0 || signal;
    reussis += n('pass'); echecs += rate ? Math.max(1, n('fail')) : 0;
    finis++;
    const t = duree(Date.now() - encours.get(f));
    encours.delete(f);
    console.log(`${barre()}  ${rate ? 'ÉCHEC' : 'ok   '}  ${f}  (${n('pass')} tests, ${t})`);
    if (rate) rates.push([f, sortie]);
    if (finis === fichiers.length) terminer(); else lancer();
  });
}

function terminer() {
  clearInterval(rappel);
  for (const [f, sortie] of rates) console.log(`\n===== ${f} =====\n${sortie}`);
  console.log(`\nTerminé en ${duree(Date.now() - debut)} : ${reussis} réussis, ${echecs} échec(s).`);
  process.exitCode = echecs ? 1 : 0;
}

// Toutes les 30 secondes, dit ce qui roule encore : un fichier lent ne ressemble plus à un blocage
const rappel = setInterval(() => console.log(`      ... en cours depuis ${duree(Date.now() - debut)} : ${[...encours].map(([f, t]) => `${f} (${duree(Date.now() - t)})`).join(', ')}`), 30000);

console.log(`${fichiers.length} fichiers de test, ${parallele} à la fois.`);
for (let i = 0; i < parallele; i++) lancer();
