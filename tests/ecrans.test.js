/* Ouvre le jeu dans un vrai navigateur, au format téléphone et ordinateur, et passe tous les écrans.
   Les autres tests ne voient pas la page : un texte coupé ou une lettre seule sur sa ligne leur échappait.
   Sans Playwright sur la machine, ce fichier est sauté. */
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const SRC = path.join(__dirname, '../src');
const { chromium } = (() => { try { return require('playwright'); } catch { try { return require(path.join(execSync('npm root -g', { encoding: 'utf8', stdio: 'pipe' }).trim(), 'playwright')); } catch { return {}; } } })();
const installe = () => { try { return !!chromium && fs.existsSync(chromium.executablePath()); } catch { return false; } };
const ONGLETS = ['bureau', 'mail', 'cal', 'equipe', 'tact', 'fin', 'ligue', 'contacts', 'nouv', 'reg'];

const CLE = 'hockey-simule.dg.v2'; let JOUEURS = [], texte = '';
// Deux mois de saison avec le club 3, puis la partie telle que le jeu l'enregistre
function partie() {
  if (texte) return texte;
  const E = require('../src/engine.js'), C = require('../src/contracts.js'), F = require('../src/farm.js'), T = require('../src/trade.js'), Co = require('../src/courrier.js'), D = require('../src/draft.js');
  const S = F.assurer(C.assurer(E.diriger(E.newLeague(null), 3))); F.completer(S); D.assurer?.(S); S.pas = { fini: true }; S.guide = { fini: true };
  for (let n = 0; n < 30 && S.ph === 'season'; n++) { T.jouer(S); Co.relever(S); }
  // Un palmarès : ma Coupe, puis celle d'un autre
  S.hist = [[2, 3], [1, 8]].map(([yr, ct]) => ({ yr, ct, champ: `${S.teams[ct].city} ${S.teams[ct].nick}`, my: yr === 2 ? 3 : 27, rec: '52-24-8', pts: 112, top: 'Maximilian Desrosiers, 104 points', mvp: 'Wyatt Donovan' }));
  const miens = S.P.filter(p => p.t === 3); JOUEURS = [miens.find(p => p.p !== 'G' && p.age > 28), miens.find(p => p.p === 'G'), miens.find(p => p.age <= 23), S.P.find(p => p.t < 0 && p.droits === 3), S.P[S.classe?.[0]]].filter(Boolean).map(p => p.i);
  return texte = JSON.stringify(E.compacter(S));
}

// Ce qui cloche dans l'écran affiché. Tourne dans la page.
function defauts(polices) {
  const d = [...document.querySelectorAll('dialog[open]')].pop(), r = d || document.querySelector('#app'), l = [], large = document.documentElement.clientWidth;
  const vu = e => e.checkVisibility() && e.getBoundingClientRect().width > 0, dit = e => e.textContent.trim().replace(/\s+/g, ' ').slice(0, 40), texte = r.innerText || '';
  const mot = texte.match(/.{0,20}(\bundefined\b|\bNaN\b|\[object|\d[.,]\d{4,}).{0,10}/); if (mot) l.push(`texte brisé : « ${mot[0]} »`);
  if (!texte.trim()) l.push('écran vide');
  if (document.documentElement.scrollWidth > large + 1) l.push(`la page dépasse de ${document.documentElement.scrollWidth - large} px`);
  // Sur grand écran, le jeu tient dans la fenêtre
  if (large >= 1100 && document.body.classList.contains('pc47') && document.documentElement.scrollHeight > innerHeight + 1) l.push(`la page défile de ${document.documentElement.scrollHeight - innerHeight} px`);
  if (d && d.scrollWidth > d.clientWidth + 1) l.push('la fenêtre dépasse en largeur');
  for (const e of r.querySelectorAll('*')) {
    if (!vu(e)) continue;
    const s = getComputedStyle(e);
    // Un mot au milieu d'une phrase (« pot. B · 5 M$ ») ne tombe pas seul sur sa ligne
    if (/^(block|flex|grid|table)$/.test(s.display) && s.position === 'static' && s.float === 'none' && !/flex|grid/.test(getComputedStyle(e.parentElement).display)) {
      const av = e.previousSibling, ap = e.nextSibling;
      if ((av?.nodeType === 3 && /[·:,.] ?$/.test(av.data) && /pot\. $|· $|, $|: $/.test(av.data)) || (ap?.nodeType === 3 && /^ ?[·,)]/.test(ap.data))) l.push(`seul sur sa ligne : « ${dit(e)} » dans « ${dit(e.parentElement)} »`);
    }
    // Le texte lui-même, mesuré : plus large que sa case, il passe par-dessus son voisin
    const large9 = () => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect().width - e.getBoundingClientRect().width; };
    if (polices && !e.children.length && dit(e) && s.overflowX === 'visible' && !/^(inline|contents)$/.test(s.display) && s.transform === 'none' && large9() > 8) l.push(`déborde de sa case : « ${dit(e)} »`);
    if (polices && !e.children.length && !e.closest('[data-a^="mail:"]') && dit(e) && s.textOverflow === 'ellipsis' && s.overflowX !== 'visible' && e.clientWidth && e.scrollWidth > e.clientWidth + 1) l.push(`coupé : « ${dit(e)} »`);
  }
  // Un menu déroulé montre son contenu sous son titre, jamais à côté. Trop long, il se poursuit en haut de la colonne suivante : on regarde où il commence
  for (const e of r.querySelectorAll('details[open]')) {
    const t = e.querySelector(':scope > summary'); if (!t || !vu(t)) continue; const bas = t.getBoundingClientRect().bottom;
    for (const x of e.children) if (x !== t && vu(x) && getComputedStyle(x).position === 'static' && x.getClientRects()[0].top < bas - 3) { l.push(`à côté de son titre : « ${dit(t)} »`); break; }
  }
  return [...new Set(l)].slice(0, 6);
}

async function visite(nom, largeur, hauteur, tel, page = 'index.html') {
  const mandataire = process.env.HTTPS_PROXY || process.env.https_proxy;
  const nav = await chromium.launch(mandataire ? { proxy: { server: mandataire } } : {}), trouve = [], erreurs = [];
  try {
    const c = await nav.newContext({ viewport: { width: largeur, height: hauteur }, isMobile: tel, hasTouch: tel, ignoreHTTPSErrors: !!mandataire }), p = await c.newPage();
    p.on('pageerror', e => erreurs.push(e.message));
    await c.addInitScript(() => { let a = 20261224; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
    await c.route('**/*', r => {
      const u = new URL(r.request().url()); if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.host)) return r.continue();
      const f = path.join(SRC, u.pathname === '/' ? page : u.pathname); return u.host === 'jeu.test' && f.startsWith(SRC) && fs.existsSync(f) ? r.fulfill({ path: f }) : r.abort();
    });
    await p.goto('http://jeu.test/', { waitUntil: 'domcontentloaded' });
    const faire = async a => { await p.evaluate(x => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); const b = document.createElement('button'); b.dataset.a = x; document.body.append(b); b.click(); b.remove(); }, a); await p.waitForTimeout(80); };
    const polices = await p.evaluate(async () => { await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 4000))]); return [...document.fonts].some(f => f.status === 'loaded'); });
    const regarder = async a => {
      const l = await p.evaluate(defauts, polices); if (l.length) trouve.push(`${nom}, ${a} : ${l.join(' ; ')}`);
      // Puis tout ce qui se déroule, ouvert, et refermé ensuite pour ne rien changer à la visite
      const n = await p.evaluate(() => { const r = [...document.querySelectorAll('dialog[open]')].pop() || document.querySelector('#app'), l = [...r.querySelectorAll('details:not([open])')]; l.forEach(d => { d.dataset.essai = 1; d.open = true; }); return l.length; });
      if (!n) return; const m = (await p.evaluate(defauts, polices)).filter(x => !l.includes(x)); if (m.length) trouve.push(`${nom}, ${a}, déroulé : ${m.join(' ; ')}`);
      await p.evaluate(() => document.querySelectorAll('details[data-essai]').forEach(d => { d.open = false; delete d.dataset.essai; }));
    };
    if (page === 'index.html') { const b = p.locator('[data-a="langue:fr"]'); await b.waitFor(); await regarder('choix de langue'); await b.click(); }
    await regarder('accueil'); await p.locator('[data-a="sanscompte"]').click(); await p.locator('[data-a="pick:3"]').waitFor(); await regarder('choix du club');
    // Une partie déjà commencée, pour avoir des statistiques, des courriels et des blessés
    await p.evaluate(([k, x]) => { localStorage.clear(); localStorage.setItem(k, x); }, [CLE, partie()]); await p.reload({ waitUntil: 'domcontentloaded' });
// Le navigateur ne connaît pas encore cette version : si elle est importante, son écran s'ouvre d'abord. On le regarde aussi. Une version sans note n'en a pas
    if (/name="maj-importante" content="([\d.]+)"/.exec(fs.readFileSync(path.join(SRC, 'index.html'), 'utf8'))[1] === require('../package.json').version && JSON.parse(fs.readFileSync(path.join(SRC, 'nouveautes.json'), 'utf8')).points.length) { const b = p.locator('#maj9 .vas9'); await b.waitFor(); await regarder('mise à jour'); await b.click(); }
    if (await p.locator('[data-a="sanscompte"]').isVisible()) await p.locator('[data-a="sanscompte"]').click(); await p.locator('[data-a="tab:ligue"]').first().waitFor({ state: 'attached' });
    const vus = new Set(); let n = 0;
    for (const t of ONGLETS) {
      await faire('tab:' + t); await regarder(t); n++;
      const file = [], cueillir = async () => { for (const a of await p.evaluate(() => [...document.querySelectorAll('#app [data-a^="sub:"],#app [data-a^="voirech:"],#app [data-a^="tbl:cote:"],#app [data-a^="ldr:"]')].filter(e => e.offsetParent && e.getAttribute('aria-pressed') !== 'true').map(e => e.dataset.a))) if (!vus.has(a)) { vus.add(a); file.push(a); } };
      await cueillir(); for (let i = 0; i < file.length && i < 30; i++) { await faire(file[i]); await regarder(file[i]); n++; await cueillir(); }
    }
    // Les fiches : un patineur, un gardien, un jeune et un espoir, avec tous leurs onglets
    const qui = JOUEURS;
    for (const i of qui) {
      await faire('player:' + i); await regarder('fiche ' + i); n++;
      for (const o of await p.evaluate(() => [...document.querySelectorAll('dialog[open] .onglets-f button')].map(b => b.dataset.a))) { await p.evaluate(a => document.querySelector(`dialog[open] [data-a="${a}"]`).click(), o); await regarder(`fiche ${i}, ${o}`); n++; }
    }
    for (const a of ['team:' + 4, 'plus', 'nouveautes', 'signaler', 'bilandg:ech']) { await faire(a); await regarder(a); n++; }
    return { n, trouve, erreurs };
  } finally { await nav.close(); }
}

for (const [nom, l, h, tel, page] of [['téléphone', 360, 780, true], ['ordinateur', 1366, 768, false], ['téléphone, en anglais', 360, 780, true, 'en.html'], ['ordinateur, en anglais', 1366, 768, false, 'en.html']])
  test(`tous les écrans s’affichent bien : ${nom}`, { skip: !installe() && 'Playwright n’est pas installé', timeout: 240000 }, async () => {
    const r = await visite(nom, l, h, tel, page); if (process.env.DETAILS) console.log(`${nom} : ${r.n} écrans`, r.erreurs, r.trouve);
    assert.ok(r.n >= 40, `${r.n} écrans vus`); assert.deepEqual(r.erreurs, []); assert.deepEqual(r.trouve, []);
    
  });
