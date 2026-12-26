# War Room — hockey simulé

Jeu de directeur général de hockey, en solo, avec une ligue fictive de 32 clubs du Canada et des États-Unis. Tout roule dans le navigateur.

## Démarrer

```bash
npm run dev    # http://localhost:8000
npm test       # tests du moteur
```

Aucune dépendance à installer.

## Le jeu

- Événements de match : arrêts de jeu, contestations, tirs de pénalité, doubles mineures, inconduites, retours au jeu
- Derrière le banc : trios modifiables et joueurs cloués au banc pendant le match ; bilan de blessure après le match
- Expulsions et suspensions (gestes sur la glace, dopage, paris sportifs), et une fenêtre d’après-match pour les événements majeurs
- Actions de DG : liste des blessés à long terme, ballottage (réclamations par priorité) et arbitrage salarial
- Un descriptif en phrases sur la fiche de chaque joueur : forces, point faible, tempérament et priorités au contrat
- 32 équipes avec logos, saison de 84 matchs, séries 4 de 7 à seize équipes
- Trios, unités spéciales, tactiques et gardiens, avec tuiles de joueurs à glisser-déposer
- Matchs simulés ou suivis en direct sur une patinoire
- Section Nouvelles : compte rendu après chaque match, rumeurs et dossiers entre les matchs, avec fenêtres désactivables
- Échanges : offres à accepter ou refuser, et propositions que l’autre équipe accepte, refuse ou négocie, jusqu’au 40e match, avec retenue de salaire et clauses de non-échange
- Comparaison des joueurs d’un échange, habileté par habileté
- Contrats et plafond salarial de 104 M$ : prolongations, agents libres, offres qualificatives, rachats, blessés à long terme
- Repêchage de 7 rondes avec loterie, espoirs à développer et à signer, choix des trois prochaines années échangeables
- Dépistage : trois dépisteurs à répartir par région, cinq joueurs suivis, rapports qui se précisent et qui peuvent se tromper
- Listes de dépistage en cartes et rachats de contrats (ballottage inconditionnel, entre-saison seulement)
- Blessures précises avec grades et délais, rechutes de commotion, patin diminué après une rupture du tendon d’Achille ou du ligament croisé
- Négociation de contrat en plusieurs rondes : agent, priorités du joueur, bonis à la signature, rôle promis, clauses, comparables et effet sur le plafond
- Bureau « jour de match » : affiche du prochain match aux couleurs des deux clubs, forme récente, alertes, point de presse, meneurs
- Après la sirène (entraîneur et joueurs), crises de vestiaire, appels de DG chronométrés à la date limite
- Histoire : carrières, records, rivalités et chandails retirés
- Soirée de match : foule, gardiens prévus, recruteurs dans les gradins (avec leur raison, et une offre possible), réactions de partisans inventés
- Échange négocié à trois équipes : destinations, retenues de salaire (y compris par une équipe intermédiaire), clauses, réaction des directeurs généraux
- Repêchage en direct : les équipes choisissent une à une, horloge, dossiers en fourchettes, table des dépisteurs, offres pour ton choix et montées au classement
- Statistiques complètes de tes joueurs dans le Bureau, triables, saison et séries
- Section Finances : masse et plafond, chiffres clés, mouvements, grille des choix et projection sur cinq saisons ; cartes de meneurs
- Potentiel de A à E pour chaque joueur, qui guide sa progression
- Entre-saison : vieillissement, progression et retraites
- Club-école : matchs et développement des jeunes, renvois, rappels et ballottage
- Vestiaire : moral, chimie, capitaine, rencontres et promesses, conférences de presse, objectif du propriétaire, juniors et blessures détaillées
- Coulisses : marchés, partisans, demandes du propriétaire, rumeurs de date limite, bonis, clauses à lever, retenue par une troisième équipe, rapports d’éclaireurs, évolution des styles et anciens reconvertis
- Blessures, fatigue et forme des joueurs
- Sommaires, classement, meneurs, trophées et palmarès
- Sauvegarde dans le navigateur et, dans l'artefact Claude, dans sa base privée

## Structure

- `src/engine.js` : règles et simulation, sans accès à la page
- `src/news.js` : rédaction des articles
- `src/contracts.js` : contrats, plafond et entre-saison
- `src/draft.js` : repêchage, choix et espoirs
- `src/farm.js` : club-école et ballottage
- `src/room.js` : moral, chimie, presse et propriétaire
- `src/backstage.js` : coulisses de la ligue
- `src/trade.js` : offres d’échange
- `src/ui.js` : interface
- `src/index.html` : page et styles
- `tests/` : tests du moteur

La suite est décrite dans [ROADMAP.md](ROADMAP.md).

## Courrier

L’onglet Courrier réunit les offres d’échange, les bilans médicaux, les agents, ta direction, le propriétaire, la ligue et les demandes d’entrevue. Répondre à une entrevue agit sur les partisans, le propriétaire et le vestiaire. Pendant un match, les records et les jalons sont annoncés au direct.

## Droits

© 2026 dbeaunoyer. Tous droits réservés. Voir [LICENSE](LICENSE).
