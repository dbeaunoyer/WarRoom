# Hockey simulé

Jeu de gérant d'équipe de hockey, en solo, avec une ligue entièrement fictive. Tout roule dans le navigateur, sans serveur.

## Démarrer

```bash
npm install
npm run dev      # serveur local
npm test         # tests du moteur
npm run build    # version de production dans dist/
npm run build:page   # jeu complet en un seul fichier : dist/hockey-simule.html
```

## Ce que fait la version 1

- 16 équipes fictives de villes québécoises, avec leurs écussons, et 368 joueurs inventés à chaque nouvelle partie
- Saison de 60 matchs, puis séries 4 de 7 pour la Coupe Boréale
- Trios, paires de défense et gardiens modifiables
- Simulation par tranches de 30 secondes : tirs, buts, aides, punitions, avantages numériques, prolongation et tirs de barrage
- Sommaires détaillés des matchs de ton équipe (pointage par période, buts, punitions), classement et statistiques
- Plusieurs saisons de suite, avec palmarès
- Sauvegarde automatique dans le navigateur

## Structure

- `src/engine/` : règles et simulation, en TypeScript pur, sans dépendance à l'interface
- `src/ui/` : interface React
- `tests/` : tests du moteur

La suite est décrite dans [ROADMAP.md](ROADMAP.md).
