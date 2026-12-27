/* Fabriqué par outils/anglais.js à partir de src/place.js : ne pas modifier ici. */
/* La partie gardée sur l'appareil, compressée : une longue carrière y tient au lieu de dépasser la limite du navigateur.
   Compresser prend un instant. Si la page se ferme avant la fin, `forcer` écrit la partie telle quelle, sans attendre.
   Une partie d'avant (du JSON simple) se lit toujours. */
const Place = (() => {
  const MARQUE = 'gz:';
  // stockage : localStorage ; pack(texte) → { gz } ou { raw } ; apres(ok) : appelé à chaque écriture
  function creer(stockage, cle, pack, apres = () => { }) {
    let attente = null, boucle = null, reussi = true, dernier = null;
    const mettre = x => { try { stockage().setItem(cle, x); reussi = true; } catch { reussi = false; } apres(reussi); return reussi; };
    async function vider() {
      while (attente !== null) {
        const texte = attente, d = await pack(texte);
        if (attente === null) break; // écrite entre-temps par `forcer`
        dernier = { texte, d }; mettre(d.gz ? MARQUE + d.gz : texte);
        if (attente === texte) attente = null;
      }
      return reussi;
    }
    return {
      // Plusieurs sauvegardes de suite : seule la plus récente compte. La promesse dit si l'écriture a réussi
      poser(texte) { attente = texte; return boucle ||= vider().finally(() => { boucle = null; }); },
      // La page se ferme. Sans place pour le texte complet, la dernière copie compressée reste
      forcer() { if (attente !== null) try { stockage().setItem(cle, attente); attente = null; } catch { } },
      // Le paquet déjà fait pour ce texte, pour ne pas le compresser deux fois
      paquet: texte => dernier?.texte === texte ? dernier.d : null,
      lire() { const x = stockage().getItem(cle); return !x ? null : x.startsWith(MARQUE) ? { gz: x.slice(MARQUE.length) } : { raw: x }; }
    };
  }
  return { creer };
})();
if (typeof module !== 'undefined') module.exports = Place;
