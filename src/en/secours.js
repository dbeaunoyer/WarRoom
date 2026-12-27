/* Fabriqué par outils/anglais.js à partir de src/secours.js : ne pas modifier ici. */
/* Les copies de secours : après chaque journée, une copie compressée de la partie est gardée à part, dans IndexedDB.
   Si la sauvegarde s'abîme, on reprend la plus récente qui se lit. Rien ici ne doit pouvoir faire planter le jeu. */
const Secours = (() => {
  const BASE = 'warroom-secours', TABLE = 'copies', JOUR = 864e5;
  // Les trois dernières de cette partie, plus une d'au moins 24 heures ; deux seulement pour une partie d'avant
  function aJeter(liste, gid, maintenant) {
    const garde = new Set(), l = [...liste].sort((a, b) => b.id - a.id), ici = l.filter(x => x.gid === gid);
    ici.slice(0, 3).forEach(x => garde.add(x.id));
    const vieille = ici.find(x => maintenant - x.id >= JOUR); if (vieille) garde.add(vieille.id);
    l.filter(x => x.gid !== gid).slice(0, 2).forEach(x => garde.add(x.id));
    return l.filter(x => !garde.has(x.id)).map(x => x.id);
  }
  const attendre = r => new Promise((oui, non) => { r.onsuccess = () => oui(r.result); r.onerror = () => non(r.error); });
  let base = null;
  const ouvrir = () => base ||= new Promise((oui, non) => {
    const r = indexedDB.open(BASE, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(TABLE, { keyPath: 'id' });
    r.onsuccess = () => oui(r.result); r.onerror = r.onblocked = () => { base = null; non(r.error || new Error('busy')); };
  });
  const table = async mode => (await ouvrir()).transaction(TABLE, mode).objectStore(TABLE);
  // Du plus récent au plus ancien
  const liste = async () => (await attendre((await table('readonly')).getAll())).sort((a, b) => b.id - a.id);
  // fiche : { gid, titre, detail } ; paquet : la partie compressée, comme pour la sauvegarde en ligne
  async function garder(fiche, paquet) {
    const id = Date.now();
    await attendre((await table('readwrite')).put({ id, ...fiche, paquet }));
    const jeter = aJeter(await liste(), fiche.gid, id);
    if (jeter.length) { const t = await table('readwrite'); for (const x of jeter) t.delete(x); }
  }
  return { garder, liste, aJeter };
})();
if (typeof module !== 'undefined') module.exports = Secours;
