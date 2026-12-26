---
name: design-war-room
description: Normes graphiques du jeu War Room. À lire avant de créer ou modifier un écran, une fenêtre, un bouton, une tuile, une liste ou un texte visible du jeu, et avant toute maquette ou image promotionnelle.
---

# Le design de War Room

Une télédiffusion de hockey, sur fond sombre, aux couleurs du club. Le style en place est la référence : on le prolonge, on ne le remplace pas.

## Avant de coder
1. Chercher un écran qui fait déjà la même chose et reprendre ses classes (`src/index.html` pour le CSS, `src/ui.js` pour le HTML).
2. Montrer une maquette ou une capture avant tout changement visuel important.
3. Penser d'abord au téléphone (370 px de large), puis au PC (1440 px).

## Couleurs
Toujours par variable, jamais une nouvelle teinte.

| Variable | Valeur | Usage |
|---|---|---|
| `--bg` | `#0e1116` | Fond de la page et des fenêtres |
| `--soft` | `#151a21` | Cartes, rangées, boutons secondaires |
| `--ln` | `#262c35` | Filets et séparateurs |
| `--ink` / `--mut` | `#e6e8eb` / `#8b939e` | Texte / texte secondaire |
| `--or` | `#d3a44b` | Action principale, titres de section, soulignements, risque à surveiller |
| `--ok` / `--red` | `#5fb98a` / `#e0696f` | Bon, monte / mauvais, descend, blessé |
| `--c1` | couleur du club | Dégradés d'en-tête, tuiles, onglet actif |
| `--tc` | dérivée de `--c1` | Texte aux couleurs du club, lisible sur fond sombre |

- Dégradé du club : `linear-gradient(115deg, var(--c1), #141a22 75%)`. Il meurt toujours vers le sombre.
- L'or est réservé à ce qui se touche en premier : un seul bouton doré par écran ou par fenêtre.
- Une couleur ne porte jamais l'information seule : ajouter un mot, une flèche ou un signe.
- Tableaux qui montrent seulement mon équipe : pas de fond de club ni de logo répété sur chaque rangée.

## Typographie
- Titres, chiffres, boutons, noms en évidence : `IBM Plex Sans Condensed`, gras 700.
- Texte courant : `IBM Plex Sans`.
- Sur téléphone, titres de section, onglets et boutons d'action en italique et en majuscules. Surtitres en petites majuscules espacées (`letter-spacing` de .08em à .18em).
- Texte à lire : 14 px au minimum. Étiquettes : 12 px, 11 px au minimum quand la place manque.

## Formes
- Coins de 3 à 8 px. Trait doré de 3 px sous un en-tête, une tuile ou l'onglet actif.
- Biais (`skewX` de -6 à -8 degrés) : bouton principal, onglet actif du menu, pastilles. Pas sur les cartes ni les listes.
- Logo du club en filigrane dans les bannières, jamais derrière un texte long.
- Pas d'icône décorative ni de chandail sur les rangées.

## Composants
- **Fenêtre** : `fenetre(titre, corps)`. En-tête au dégradé du club, titre court sur une ligne, × à droite. Sur téléphone elle monte du bas.
- **Boutons** : `.btn` (doré, action principale) et `.btn alt` (secondaire). Texte centré dans les deux sens, 48 px de haut, 44 px au minimum pour toute zone à toucher. Deux boutons côte à côte ont la même hauteur.
- **Décision** : l'action principale sur toute la largeur, les autres dessous côte à côte, « Annuler » en dernier. Si le contenu peut défiler, les boutons restent collés en bas (`.choixmvt9.fixe9`).
- **Tuiles de chiffres** : `.pc8-tuiles`, étiquette au-dessus, chiffre dessous, tout est centré.
- **Cartes de liste** : fond `--soft`, bordure gauche de 4 px qui dit l'état (vert sans risque, or à surveiller, rouge urgent).
- **Section** : titre puis filet, doré sur le premier huitième.
- **Avis** : `toast()` pour ce qui est fait, une fenêtre pour ce qui demande un choix.

## Textes
- Français québécois, tutoiement, phrases courtes. Dire ce qui se passe et ce que ça change.
- Un bouton dit ce qu'il fait : « Accepter les 3 mouvements », pas « Faire quand même » ni « OK ».
- Majuscule au premier mot seulement, virgule décimale, `M$`, espace insécable avant `:` `%` `$`.
- Jamais de texte coupé par « … » : raccourcir, passer sur deux lignes ou élargir.
- Aucun nom, logo ou joueur de la LNH.

## Vérifier avant de montrer
Captures à 370, 412 et 1440 px, avec un nom de club long (Timberwolves de Saskatoon, par exemple).
- Aucun débordement horizontal, aucun texte coupé, aucune hauteur qui saute en changeant d'onglet.
- Texte centré mesuré, pas jugé à l'œil : écart de 0 px entre le centre du texte et celui du bouton.
- Le clavier atteint chaque action, et `prefers-reduced-motion` coupe les animations.
