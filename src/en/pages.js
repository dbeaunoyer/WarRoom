/* Fabriqué par outils/anglais.js à partir de src/pages.js : ne pas modifier ici. */
/* Sur grand écran, le jeu tient dans la fenêtre : rien ne défile.
   Ce qui ne rentre pas se lit par pages, avec des colonnes de la hauteur exacte de l'écran. */
const Pages = (() => {
  const ECART = 28, zones = [], zonesF = new WeakMap();
  let retenues = {}, cleVue = '';

  /* Combien de pages prend un contenu : une page montre n colonnes, et les suivantes sont à droite.
     Un détail qui dépasse dans la marge ne fait pas une page de plus. */
  const compter = (largeurTotale, largeur, ecart = ECART) => 1 + Math.max(0, Math.floor((largeurTotale - ecart - 2) / (largeur + ecart)));
  /* Le nombre de colonnes qui donne le moins de pages ; à égalité, le moins de colonnes */
  const meilleur = essais => essais.reduce((a, b) => b.pages < a.pages ? b : a);

  const pas = z => z.flux.clientWidth + ECART;
  // Safari n'ouvre pas de colonnes avec un compte de 1 : une seule colonne se demande par sa largeur
  function poserColonnes(z, n) {
    z.cale.style.display = 'none'; z.flux.scrollLeft = 0; z.flux.style.columnCount = n > 1 ? n : 'auto'; z.flux.style.columnWidth = n > 1 ? 'auto' : `${z.flux.clientWidth}px`; z.flux.style.columnFill = 'auto';
    return { n, pages: compter(z.flux.scrollWidth, z.flux.clientWidth), large: n > 1 && [...z.flux.querySelectorAll('table')].some(t => t.scrollWidth > t.parentElement.clientWidth + 1) };
  }
  function mesurer(z) {
    if (!z.flux.isConnected || !z.flux.clientWidth) return;
    const calculer = () => {
      const essais = [poserColonnes(z, 1)];
      for (let n = 2; n <= z.max && essais.at(-1).pages > 1; n++) if (z.flux.clientWidth / n >= z.mini) { const e = poserColonnes(z, n); if (!e.large) essais.push(e); }
      const m = meilleur(essais); return poserColonnes(z, m.n);
    };
    z.pied.hidden = true; let m = calculer();
    if (m.pages > 1) { z.pied.hidden = false; m = calculer(); }
    z.pages = m.pages;
    // Tout rentre sur plusieurs colonnes : on les égalise, sauf si l'équilibre déborde
    if (m.pages === 1 && m.n > 1) { z.flux.style.columnFill = 'balance'; if (compter(z.flux.scrollWidth, z.flux.clientWidth) > 1 || z.flux.scrollHeight > z.flux.clientHeight + 1) z.flux.style.columnFill = 'auto'; }
    // La dernière page est rarement pleine : une cale garde la place des colonnes vides
    z.cale.style.display = ''; z.cale.style.left = `${z.pages * pas(z) - ECART - 1}px`;
    aller(z, Math.min(retenues[z.cle] || 0, z.pages - 1));
  }
  function aller(z, p) {
    z.page = Math.max(0, Math.min(z.pages - 1, p)); retenues[z.cle] = z.page; z.flux.scrollLeft = z.page * pas(z); z.flux.scrollTop = 0;
    const [avant, texte, apres] = z.pied.children; avant.disabled = !z.page; apres.disabled = z.page === z.pages - 1;
    const t = z.petit ? `${z.page + 1} / ${z.pages}` : `Page ${z.page + 1} of ${z.pages}`; if (texte.textContent !== t) texte.textContent = t;
  }
  /* Les titres d'un tableau se répètent en haut de chaque colonne */
  function entetes(boite) {
    for (const t of boite.querySelectorAll('table')) { const l = t.rows[0]; if (t.tHead || !l || t.rows.length < 8 || ![...l.cells].every(c => c.tagName === 'TH')) continue; t.createTHead().append(l); }
  }
  function monter(boite, cle, { max = 1, mini = 370, petit = false, liste = null } = {}) {
    const flux = document.createElement('div'), pied = document.createElement('div'), cale = document.createElement('i');
    flux.className = 'flux47'; flux.append(...boite.childNodes); cale.className = 'cale47'; cale.setAttribute('aria-hidden', 'true'); flux.append(cale);
    pied.className = `pied47${petit ? ' petit' : ''}`; pied.hidden = true;
    pied.innerHTML = petit ? '<button type="button" class="btn alt" aria-label="Previous page">‹</button><span role="status"></span><button type="button" class="btn alt" aria-label="Next page">›</button>'
      : '<button type="button" class="btn alt">‹ Previous</button><span role="status"></span><button type="button" class="btn">Next ›</button>';
    entetes(flux); boite.classList.add('zone47'); boite.append(flux, pied);
    const z = { flux, pied, cale, cle, max, mini, petit, pages: 1, page: 0 };
    pied.children[0].onclick = () => aller(z, z.page - 1); pied.children[2].onclick = () => aller(z, z.page + 1);
    // Au clavier, un bouton d'une autre page amène à sa page
    flux.addEventListener('scroll', () => { const p = Math.round(flux.scrollLeft / pas(z)); if (p !== z.page || flux.scrollTop || Math.abs(flux.scrollLeft - p * pas(z)) > 1) aller(z, p); });
    if (liste) liste.set(flux, z); else zones.push(z); return z;
  }
  // Les zones de la fiche ouverte : elles suivent leurs éléments, même quand la fiche est mise de côté puis remise
  const deFiche = d => [...d.querySelectorAll('.flux47')].map(f => zonesF.get(f)).filter(Boolean);
  const fiches = () => [...document.querySelectorAll('dialog[open]')].flatMap(deFiche);
  /* La roulette et les touches Page tournent la page sous le pointeur, une à la fois */
  let repos = 0;
  function tourner(z, sens) { if (z && z.pages > 1) aller(z, z.page + sens); }
  function brancher() {
    document.addEventListener('wheel', e => {
      const z = [...fiches(), ...zones].find(z => z.pages > 1 && z.flux.parentElement.contains(e.target)); if (!z || e.ctrlKey || Math.abs(e.deltaY) < 8) return;
      const t = Date.now(); if (t - repos < 350) return; repos = t; tourner(z, e.deltaY > 0 ? 1 : -1);
    }, { passive: true });
    document.addEventListener('keydown', e => {
      if (!['PageDown', 'PageUp'].includes(e.key) || e.target.closest?.('input, select, textarea')) return;
      const z = (document.querySelector('dialog[open]') ? fiches().filter(z => z.flux.clientWidth) : zones).find(z => z.pages > 1); if (z) { e.preventDefault(); tourner(z, e.key === 'PageDown' ? 1 : -1); }
    });
    let attente = 0; const plusTard = () => { clearTimeout(attente); attente = setTimeout(refaire, 80); };
    addEventListener('resize', plusTard); document.addEventListener('toggle', e => { if (e.target.closest?.('.flux47')) plusTard(); }, true);
    document.fonts?.addEventListener?.('loadingdone', plusTard);
  }
  const refaire = () => [...zones, ...fiches()].forEach(mesurer);

  const TETE = '.entree, .banniere, .groupes, .sub, .tete-mois', FIXES = '.pc8, .table9, .courrier';
  let branche = false, bas = 0;
  /* Range un écran : le titre et les onglets en haut, le reste dans la hauteur qui reste */
  function ranger(app, cle, haut) {
    if (!branche) { branche = true; brancher(); }
    if (haut || cle !== cleVue) { retenues = {}; bas = 0; } cleVue = cle; zones.length = 0;
    const tete = document.createElement('div'), corps = document.createElement('div'); tete.className = 'tete47'; corps.className = 'corps47';
    while (app.firstChild && (app.firstChild.nodeType === 3 || app.firstChild.matches?.(TETE))) tete.append(app.firstChild);
    corps.append(...app.childNodes); app.append(tete, corps); tete.classList.toggle('duo47', !!tete.querySelector('.banniere') && tete.children.length > 1);
    if (corps.querySelector(FIXES)) {
      corps.classList.add('fixe47');
      corps.querySelectorAll('.cote47 > .haut47, .pc8-cols > section, .table9 .rangs, .courrier .liste').forEach((e, n) => monter(e, `${cle}:${n}`, { petit: true }));
    } else monter(corps, cle, { max: corps.querySelector('.cols, .eff38, .divs47, .pickt, .mur53') ? 1 : 3 });
    refaire();
    // Une offre reçue au-dessus de la table : l'écran défile, et un toucher ne ramène pas en haut
    if (bas) corps.scrollTop = bas; corps.addEventListener('scroll', () => { bas = corps.scrollTop; });
  }
  /* Une fiche trop haute s'élargit sur deux ou trois colonnes, puis se lit par pages */
  const DEBUT = '.affiche, .onglets-f, .tabs9, .hero9', FIN = '.actions, .acts, .pied9', PAS = '.textos, textarea, video';
  function fiche(d) {
    if (!d.open) { for (const k in retenues) if (k.startsWith('fiche:')) delete retenues[k]; return; }
    const db = d.querySelector('.db'); if (!db) return;
    if (d.querySelector('.zone47')) return deFiche(d).forEach(mesurer);
    d.classList.remove('deux47', 'trois-c47', 'pages47'); const haut = () => d.scrollHeight > d.clientHeight + 8 || db.scrollHeight > db.clientHeight + 8 && /auto|scroll/.test(getComputedStyle(db).overflowY);
    if (!haut()) return; const grande = d.classList.contains('large');
    if (!grande) for (const c of ['deux47', 'trois-c47']) { if (c !== 'deux47' && innerWidth < 1600) break; d.classList.remove('deux47'); d.classList.add(c); if (!haut()) return; }
    if (db.querySelector(PAS)) return;
    let base = db; while (base.children.length === 1 && base.firstElementChild.matches('div, article, section')) base = base.firstElementChild;
    const cle = `fiche:${d.querySelector('.dh h3')?.textContent}${db.querySelector('.affiche strong')?.textContent || ''}:`, voletsF = [...db.querySelectorAll('[data-volet]')], o = { max: 3, mini: 340, liste: zonesF };
    d.classList.add('pages47');
    if (voletsF.length) voletsF.forEach(v => monter(v, cle + v.dataset.volet, o));
    else {
      const l = [...base.children]; let a = 0, z = l.length; const nego = l.findIndex(e => e.matches('.table-nego')); while (a < z && (l[a].matches(DEBUT) || a < nego)) a++; while (z > a && l[z - 1].matches(FIN)) z--;
      const boite = document.createElement('div'); base.insertBefore(boite, l[a] || null); boite.append(...l.slice(a, z)); monter(boite, cle, o);
    }
    deFiche(d).forEach(mesurer);
  }
  /* Montre la page où se trouve un élément */
  function montrer(e) { const z = [...fiches(), ...zones].find(z => z.flux.contains(e)); if (z) { const f = z.flux.getBoundingClientRect(); aller(z, z.page + Math.floor((e.getBoundingClientRect().left - f.left + 2) / (f.width + ECART * f.width / z.flux.clientWidth))); }; return !!z; }
  return { ranger, refaire, fiche, montrer, compter, meilleur };
})();
if (typeof module !== 'undefined') module.exports = Pages;
