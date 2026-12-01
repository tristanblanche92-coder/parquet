# Parquet — règles de sécurité de la base de données

Les règles ci-dessous sont **actives** sur la ligue test (déclarées à la publication de l'artifact).
Niveaux d'accès, du plus faible au plus fort :

| Niveau | Qui | Peut |
|---|---|---|
| `view` | Lecteur, Commentateur | lire les données partagées, rien écrire |
| `interact` | Contributeur (les amis de la ligue) | jouer : écrire **uniquement** ses propres documents |
| `admin` | Éditeur, propriétaire (le commissaire) | tout lire, tout écrire |

`{self}` = le document qui porte l'identifiant de la personne connectée. Personne d'autre ne peut l'écrire, et il est invisible aux autres quand le dossier parent est en lecture `admin`.

## Les 11 règles

| Chemin | Lecture | Écriture | Pourquoi |
|---|---|---|---|
| *(racine)* | view | admin | Par défaut, seul le commissaire modifie la ligue : config, joueurs, journées, résultats, tours de mercato. |
| `claims` | view | admin | Tout le monde voit quelle équipe est prise. |
| `claims/{self}` | view | interact | Chacun choisit **sa** propre équipe, une fois. |
| `bids` | **admin** | admin | Les offres du mercato sont **secrètes** : seul le commissaire les voit pour attribuer les joueurs. |
| `bids/{self}` | view | interact | Chacun écrit et voit **ses** offres, pas celles des autres. |
| `compos` | **admin** | admin | Les compos des autres sont **cachées** avant le calcul de la journée. |
| `compos/{self}` | view | interact | Chacun écrit **sa** compo. |
| `trades` | view | admin | Les propositions d'échange sont visibles (l'autre équipe doit pouvoir les lire). |
| `trades/{self}` | view | interact | Chacun écrit **ses** propositions. |
| `acks` | view | admin | Les acceptations d'échange sont visibles. |
| `acks/{self}` | view | interact | Chacun accepte **ses** échanges. |

## Ce que ces règles garantissent

- Un ami ne peut **pas** : modifier un effectif, un salaire, une cote ou un résultat ; voir les offres ou les compos des autres ; écrire au nom d'une autre équipe ; changer la journée ou l'heure limite.
- Le commissaire valide tout ce qui touche à plusieurs équipes : attribution des enchères, échanges, agents libres, stats, calcul.
- La vérification se fait **côté serveur** : même en modifiant le code de la page, un ami ne peut pas contourner ces règles.

## Limites connues (à traiter dans la version finale)

1. **Heure limite des compos** : elle est contrôlée par la page, pas par le serveur. Un ami qui modifierait le code pourrait encore changer sa compo après l'heure limite. → Version finale : verrouillage côté serveur (fonction serveur ou règle sur la date).
2. **Budget et cote minimale des offres** : contrôlés par la page ; le commissaire revérifie le budget à l'attribution, et les offres sous la cote sont rejetées à ce moment-là.
3. **Une seule équipe par personne** : un ami pourrait réécrire son `claims/{self}` vers une équipe libre. Impact faible entre amis ; à verrouiller côté serveur dans la version finale.
4. **Comptes** : l'accès repose sur les comptes Claude et le partage de l'artifact. La version finale aura sa propre authentification (et le RGPD qui va avec).

## Vérification

Les règles ont été testées en lisant la base avec un niveau `interact` simulé : les joueurs et les équipes prises sont lisibles, les offres et compos des autres ne le sont pas.
