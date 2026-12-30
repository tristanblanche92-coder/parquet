# Parquet — fantasy basket entre amis (prototype)

## Organisation du code

| Fichier | Rôle | Réutilisable dans la version finale |
|---|---|---|
| `config.js` | **Tous les réglages du jeu** : budget, barème, bonus, cotes, postes, calendrier. Seul endroit à modifier pour changer une règle. | Oui, tel quel |
| `engine.js` | **Moteur de calcul**, en fonctions pures : score d'un match, cotes, blessures, postes, remplacements, bonus, prolongation, calendrier. Aucune dépendance à la page ni à la base. | Oui, tel quel (serveur ou appli) |
| `engine.test.js` + `tests.html` | **Tests automatiques** du moteur (règlement, cas vérifiés ensemble, bonus, postes, calendrier). Ouvrir `tests.html` pour les lancer. | Oui |
| `SPECS.md` | **Cahier des specs** : ce que le site doit faire, vu par l'utilisateur. Toute nouvelle fonctionnalité y ajoute une ligne, avec son test. | Oui |
| `specs.test.js` | **Tests d'écran** du cahier : un navigateur invisible refait les gestes de l'utilisateur, dans une ligue fictive. | Cas à reprendre |
| `tests.js` | **Lance tous les tests** (écran, moteur, serveur, données) et vérifie que chaque spec a le sien : `node tests.js`. | Oui |
| `.githooks/pre-push` | **Bloque la mise en ligne** si un test est rouge. À activer une fois par copie du projet : `git config core.hooksPath .githooks`. | Oui |
| `index.html` | Interface de la ligue test : affichage, mercato, compo, échanges, commissaire. Branchée sur la base de l'artifact Claude. | À refaire dans la stack finale |
| `players.json` | Liste des joueurs NBA avec cotes, postes, blessures et stats (instantané). | Remplacé par un fournisseur de données sous licence |
| `SECURITY.md` | Règles de sécurité de la base et limites connues. | Sert de cahier des charges |
| `../tools/update-players.ps1` | **Mise à jour quotidienne** (tâche planifiée tous les jours à 9 h) : blessures ESPN, feuilles de match de la saison, effectifs → `players.json` + `meta.json`, puis republication. | Remplacé par le flux du fournisseur |
| `../tools/build-players.ps1` | Construit `players.json` à partir des données brutes de `../data/raw` (formule de cote lue dans `config.js`). | Logique réutilisable |
| `../tools/fetch-stats.ps1` | Stats d'une journée terminée (tâche planifiée lundi et jeudi à 10 h), déposées dans la base ; le site calcule ensuite la journée. | Remplacé par le flux du fournisseur |

## Types

Le code est annoté en **JSDoc** avec `// @ts-check` : VS Code le vérifie comme du TypeScript, sans étape de compilation (le prototype tourne dans un artifact Claude, qui ne compile pas). Pour passer en TypeScript : renommer `config.js` / `engine.js` en `.ts` et transformer les `@typedef` en `type`. La logique ne change pas.

## Changer une règle

1. Modifier la valeur dans `config.js` (ex. `budget: 165`).
2. Ouvrir `tests.html` : les tests dont le résultat attendu dépend de cette valeur échouent → mettre à jour leur valeur attendue.
3. Republier.
