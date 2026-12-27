/* La version anglaise : fabriquée à partir du même code, elle doit rester à jour et complète. */
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const R = path.join(__dirname, '..'), lire = f => fs.readFileSync(path.join(R, f), 'utf8'), json = f => JSON.parse(lire(f));
const Langue = require('../src/langue.js'), PAIRES = json('src/en/dico.json'), VERSION = json('package.json').version;

test('la version anglaise est à jour et tout y est traduit', () => {
  const dit = execFileSync(process.execPath, [path.join(R, 'outils/anglais.js'), '--verif'], { encoding: 'utf8' });
  assert.match(dit, / 0 pas à jour, 0 textes sans traduction/, dit);
});

test('les textes de la version sont écrits en français et en anglais', () => {
  const fr = json('src/nouveautes.json'), en = json('src/en/nouveautes.json');
  assert.equal(fr.version, VERSION); assert.equal(en.version, VERSION, 'la note anglaise de cette version manque (outils/nouveautes-en.json)');
  assert.equal(en.points.length, fr.points.length);
  for (const [t, d] of en.points) { assert.ok(t.length <= 32 && d.length <= 120, `${t} : trop long`); assert.doesNotMatch(` ${t} ${d} `, / (le|la|les|des|une|dans|pour|avec|sur|ton|tes) /i); }
  // Une correction sans note n'a pas d'entrée ; sinon, la même en anglais, avec autant de points
  const hist = json('outils/nouveautes-en.json').historique, u = lire('src/ui.js');
  if (u.includes(`    ['${VERSION}', [`)) assert.equal(hist[0][0], VERSION);
});

test('une partie passe du français à l’anglais, puis revient', () => {
  const S = { mail: [{ suj: 'Mon plan devant le filet', texte: 'Demandé' }], news: ['Bilan de la saison'], P: [{ nom: 'Émile Tremblay', p: 'D' }] };
  const exacts = PAIRES.filter(([a, b]) => !a.includes('{') && a !== b && a.length > 20).slice(0, 400), T = { l: exacts.map(x => x[0]) };
  Langue.traduire(T, PAIRES, 'en'); assert.deepEqual(T.l, exacts.map(([a]) => PAIRES.find(x => x[0] === a)[1])); assert.equal(T.langue, 'en');
  Langue.traduire(T, PAIRES, 'fr'); const bons = T.l.filter((x, i) => x === exacts[i][0]).length; assert.ok(bons > 380, `${bons} textes sur 400 revenus`);
  Langue.traduire(S, PAIRES, 'en'); assert.equal(S.P[0].nom, 'Émile Tremblay', 'un nom ne se traduit pas'); assert.equal(S.P[0].p, 'D');
});

test('changer de langue ne change aucun joueur', () => {
  const F = require('../src/engine.js'), N = require('../src/en/engine.js'), S = F.newLeague(3); S.P[0] = { ...S.P[0], f: 'Ville' };
  const T = Langue.traduire(JSON.parse(JSON.stringify(S)), PAIRES, 'en');
  const CLES = { G: ['ref', 'mit', 'cst', 'sfr'], S: ['vit', 'ppr', 'pas', 'pos', 'com', 'dur'] };
  S.P.forEach((p, i) => {
    const t = T.P[i]; t.p = { AG: 'LW', AD: 'RW' }[t.p] || t.p; // comme au chargement d'une partie en anglais
    assert.equal(`${t.f} ${t.l}`, `${p.f} ${p.l}`); assert.equal(N.ovr(t), F.ovr(p));
    for (const k of CLES[p.p === 'G' ? 'G' : 'S']) assert.equal(N.hab(t, k), F.hab(p, k), `${p.l} (${p.p}), ${k}`);
  });
  assert.equal(Langue.traduire({ f: 'City', l: 'Hakala' }, PAIRES, 'fr').f, 'Ville', 'une partie déjà touchée se répare');
});

test('retour au français : les phrases d’un dossier se traduisent une par une, et les anciens dossiers mêlés se réparent', () => {
  const lire = t => Langue.traduire({ a: t }, PAIRES, 'fr').a;
  assert.equal(lire('Average across the board. He’s down 18 spots with Central Scouting.'), 'Dans la moyenne partout. Il descend de 18 rangs à la centrale.');
  assert.equal(lire('He’s up 1 spot with Central Scouting.'), 'Il monte de 1 rang à la centrale.');
  const S = { P: [{ sem: { b: [['Combine', 'Moyen', 'Moyen de across the board. Jamais entraîné : grosse marge. He’s down 18 rangs à la centrale.', '']] } }, {}] };
  assert.ok(Langue.mele(S)); assert.equal(Langue.reparer(S, PAIRES), 1);
  assert.equal(S.P[0].sem.b[0][2], 'Dans la moyenne partout. Jamais entraîné : grosse marge. Il descend de 18 rangs à la centrale.'); assert.ok(!Langue.mele(S));
});
