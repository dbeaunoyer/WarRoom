/* Le jeu reste jouable sans réseau : on prend la version en ligne quand elle répond, sinon la copie gardée. */
const V = new URL(self.location).searchParams.get('v'), CACHE = `warroom-${V}`;
const SCRIPTS = ['engine', 'pages', 'dehors', 'trophees', 'coachs', 'visages', 'personnel', 'contracts', 'depistage', 'draft', 'entrevues', 'semaine', 'parcours', 'potentiel', 'espoirs', 'farm', 'gestion', 'news', 'repliques', 'room', 'chambre', 'relations', 'backstage', 'ambiance', 'recits', 'vie', 'micro', 'finances', 'rentree', 'coupe', 'incertains', 'camp', 'pause', 'reprise', 'anime', 'retraite', 'reaction', 'jugement', 'contreoffre', 'trade', 'conseiller', 'diagnostic', 'negotiation', 'draftroom', 'threeway', 'courrier', 'discipline', 'bilan', 'bruit', 'suites', 'travail', 'appels', 'carriere', 'chronique', 'ligue', 'logos', 'nuage', 'secours', 'langue', 'ui'];
const ANGLAIS = [...SCRIPTS.filter(n => n !== 'langue').map(n => `en/${n}.js?v=${V}`), 'en.html']; // la version anglaise, gardée seulement chez ceux qui l'ouvrent
const DEHORS = ['www.gstatic.com', 'fonts.googleapis.com', 'fonts.gstatic.com']; // Firebase et les polices
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', 'manifest.webmanifest', 'nouveautes.json', 'icone-192.png', ...SCRIPTS.map(n => `${n}.js?v=${V}`)])).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n.startsWith('warroom-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'anglais') e.waitUntil(caches.open(CACHE).then(c => c.addAll(ANGLAIS))); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || (u.origin !== self.location.origin && !DEHORS.includes(u.hostname))) return;
  // La page est toujours revérifiée : une vieille page gardée par le navigateur demanderait des fichiers d'une autre version
  e.respondWith((r.mode === 'navigate' ? fetch(r, { cache: 'no-cache' }) : fetch(r)).then(x => { if (x.ok || x.type === 'opaque') { const copie = x.clone(); caches.open(CACHE).then(c => c.put(r, copie)); } return x; })
    .catch(async () => (await caches.match(r, { ignoreSearch: r.mode === 'navigate' })) || (r.mode === 'navigate' && await caches.match('./')) || Response.error()));
});
