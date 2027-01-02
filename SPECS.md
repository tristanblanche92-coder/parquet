# Cahier des specs de Parquet

Ce que le site doit faire, écrit du point de vue de l'utilisateur. Chaque spec est vérifiée par un test.

## Comment s'en servir

1. **Nouvelle fonctionnalité ou bug corrigé** : ajouter une spec ici, au même format.
2. **Ajouter son test** dans `specs.test.js`, sous le même numéro. Une spec « écran » sans test, ou un test sans spec, est rouge.
3. **Lancer tous les tests** : `node tests.js`.
4. **Un test est rouge** : on ne met pas en ligne, on corrige d'abord. `git push` lance les tests et refuse d'envoyer le code s'ils échouent.

La ligne **Test** dit comment la spec est vérifiée :

- **écran** : un navigateur invisible refait les gestes de l'utilisateur, dans une ligue fictive ;
- **moteur** : test de calcul, dans `engine.test.js` ;
- **serveur** : test de l'attribution des joueurs, sur le PC du projet ;
- **données** : contrôle des fichiers du jour ;
- **à la main** : pas encore automatique (il faut un vrai compte ou plusieurs personnes). À vérifier soi-même quand on y touche.

## 1. Navigation et apparence

### NAV-01 · Toutes les pages s'ouvrent
- **Je suis** un manager
- **Je vais sur** chaque onglet du site, avec les vraies données du jour
- **Je fais** : j'ouvre la page
- **Je m'attends à** : elle s'affiche, sans erreur
- **Test** : écran

### NAV-02 · Le site tient sur un téléphone
- **Je suis** un manager sur téléphone
- **Je vais sur** chaque onglet du site
- **Je fais** : je regarde la page
- **Je m'attends à** : rien ne dépasse sur le côté
- **Test** : écran

### NAV-03 · Les paramètres sont centrés
- **Je suis** un manager sur téléphone
- **Je vais sur** n'importe quelle page
- **Je fais** : j'ouvre le menu
- **Je m'attends à** : la fenêtre des paramètres est au milieu de l'écran
- **Test** : écran

### STY-01 · Cinq styles, en clair et en sombre
- **Je suis** un manager
- **Je vais sur** la free agency
- **Je fais** : je change de style et de thème
- **Je m'attends à** : la page s'affiche dans les 10 combinaisons, sans erreur ni débordement
- **Test** : écran

### STY-02 · Le style choisi est gardé
- **Je suis** un manager
- **Je vais sur** n'importe quelle page
- **Je fais** : je choisis un style, puis je recharge
- **Je m'attends à** : le site garde mon style
- **Test** : écran

### NAV-04 · Les panneaux ne s'écrasent jamais
- **Je suis** un joueur sur téléphone, iPhone compris
- **Je vais sur** Paramètres, Profil, choix d'un joueur, récapitulatif
- **Je fais** : j'ouvre le panneau
- **Je m'attends à** : je vois son contenu en entier, ou je le fais défiler ; il ne se réduit jamais à son titre
- **Test** : écran

## 2. Compte, profil et équipe

### CPT-01 · Se connecter
- **Je suis** un visiteur
- **Je vais sur** la page d'accueil
- **Je fais** : je me connecte avec Google
- **Je m'attends à** : mes ligues s'affichent, et je reste connecté la fois suivante
- **Test** : à la main

### CPT-02 · Visiter en spectateur
- **Je suis** un visiteur sans compte
- **Je vais sur** la page d'accueil
- **Je fais** : je clique sur « Visiter en spectateur »
- **Je m'attends à** : je vois la ligue mais je ne peux rien modifier
- **Test** : à la main

### PRO-01 · Modifier mon profil
- **Je suis** un manager
- **Je vais sur** Mon profil
- **Je fais** : je change mon pseudo et mon prénom, puis « Enregistrer »
- **Je m'attends à** : ils sont gardés après un rechargement
- **Test** : écran

### PRO-02 · Pseudo obligatoire
- **Je suis** un manager
- **Je vais sur** Mon profil
- **Je fais** : j'efface mon pseudo, puis « Enregistrer »
- **Je m'attends à** : un message me le demande et rien n'est enregistré
- **Test** : écran

### EQU-01 · Créer mon équipe
- **Je suis** un nouveau manager
- **Je vais sur** la page de création d'équipe
- **Je fais** : je donne un nom, une abréviation et un stade, puis « Créer mon équipe »
- **Je m'attends à** : mon équipe est créée et j'entre dans la ligue
- **Test** : écran

### EQU-02 · Abréviation déjà prise
- **Je suis** un nouveau manager
- **Je vais sur** la page de création d'équipe
- **Je fais** : je choisis l'abréviation d'une autre équipe
- **Je m'attends à** : un message m'explique le problème et rien n'est enregistré
- **Test** : écran

## 3. Ligue

### LIG-01 · Lancer une ligue
- **Je suis** un commissaire
- **Je vais sur** la page « Lancer la ligue »
- **Je fais** : je choisis 4 équipes, puis « Lancer la ligue »
- **Je m'attends à** : la ligue existe avec 4 équipes, free agency ouverte et bonus tirés au sort
- **Test** : écran

### LIG-02 · Rejoindre une ligue avec un code
- **Je suis** un manager invité
- **Je vais sur** Rejoindre une saison
- **Je fais** : j'entre le code reçu
- **Je m'attends à** : j'entre dans la ligue et je crée mon équipe
- **Test** : à la main

### LIG-03 · Démarrer une ligue ouverte
- **Je suis** le créateur de la ligue
- **Je vais sur** le bandeau « Inscriptions ouvertes »
- **Je fais** : je démarre avec au moins 4 équipes, en nombre pair
- **Je m'attends à** : la ligue est lancée et plus personne ne peut la rejoindre
- **Test** : à la main

### LIG-04 · Calendrier aller-retour
- **Je suis** un manager
- **Je vais sur** Résultats
- **Je fais** : je parcours les journées
- **Je m'attends à** : chaque équipe rencontre toutes les autres deux fois
- **Test** : moteur · `Calendrier : 15 affiches, chacune jouée 2 fois (aller-retour)`

## 4. Première free agency (ouverture de la ligue)

### OUV-01 · Je ne fais que construire mon équipe
- **Je suis** un manager dont la ligue vient de s'ouvrir
- **Je vais sur** Free agency
- **Je fais** : j'ouvre la page
- **Je m'attends à** : elle me dit de construire mon équipe et me donne les étapes ; couper, « Trade deadline » et « Open to work » n'y sont pas
- **Test** : écran

### OUV-02 · Les étapes suivent mes actions
- **Je suis** un manager dont la ligue vient de s'ouvrir
- **Je vais sur** Free agency
- **Je fais** : je fais une offre, puis je la valide
- **Je m'attends à** : l'étape en cours passe de « Choisis » à « Valide », puis à « Découvre »
- **Test** : écran

### OUV-03 · Les options reviennent quand toutes les équipes sont faites
- **Je suis** le dernier manager à terminer
- **Je vais sur** Free agency
- **Je fais** : « Terminer ma free agency »
- **Je m'attends à** : couper, « Trade deadline » et « Open to work » apparaissent
- **Test** : écran

### OUV-04 · On ne coupe pas pendant la première free agency
- **Je suis** un manager qui constitue son équipe, même s'il lui manque un poste ou de l'argent
- **Je vais sur** Free agency
- **Je fais** : j'ouvre la page
- **Je m'attends à** : couper n'est jamais proposé, et je ne peux pas récupérer d'argent sur un joueur ; si je n'ai plus de quoi compléter mon équipe, la page me dit de demander au commissaire de libérer un joueur (prix payé rendu)
- **Test** : écran

### OUV-05 · Avant le lancement, même écran
- **Je suis** un manager d'une ligue aux inscriptions ouvertes
- **Je vais sur** Free agency
- **Je fais** : j'ouvre la page
- **Je m'attends à** : elle me dit de construire mon équipe, sans les options
- **Test** : écran

### OUV-06 · Voir qui a validé, tout le temps
- **Je suis** un manager dont la ligue vient de s'ouvrir
- **Je vais sur** Free agency
- **Je fais** : j'ouvre la page, avec ou sans offre
- **Je m'attends à** : je vois chaque équipe et si elle a validé, juste sous les étapes, sans rien déplier
- **Test** : écran

### OUV-07 · Rappel du 5 de départ
- **Je suis** un manager
- **Je vais sur** Tactique, ou Free agency pendant la saison
- **Je fais** : j'ouvre la page
- **Je m'attends à** : une ligne discrète, sans cadre, me dit ce qu'il me manque pour mon 5 de départ ; si j'ai tout, aucun rappel
- **Test** : écran

### OUV-08 · Minimum par poste
- **Je suis** un manager qui construit son équipe
- **Je vais sur** Free agency
- **Je fais** : j'ouvre la page
- **Je m'attends à** : tout en haut, le minimum à recruter (4 arrières, 4 ailiers et 2 pivots), ce que j'ai, ce que j'ai en offre et ce qu'il me manque ; un joueur à double poste ne compte qu'une fois
- **Test** : écran

### OUV-09 · Pas de fin de free agency sans le minimum
- **Je suis** un manager avec 10 joueurs ou plus, mais à qui il manque un poste
- **Je vais sur** Free agency
- **Je fais** : je veux terminer ma free agency
- **Je m'attends à** : le bouton n'apparaît qu'avec le minimum à chaque poste, et les compos n'ouvrent pas sans
- **Test** : écran

### OUV-10 · Garder de quoi recruter les postes manquants
- **Je suis** un manager qui met tout son budget sans pivot
- **Je vais sur** Free agency
- **Je fais** : je valide mes offres
- **Je m'attends à** : c'est refusé : le site me dit quels postes manquent et combien garder
- **Test** : écran

### OUV-11 · Les ligues déjà commencées ne sont pas bloquées
- **Je suis** un manager d'une ligue dont un tour a été joué avant la règle (31 décembre 2026)
- **Je vais sur** Free agency
- **Je fais** : je termine avec 10 joueurs sans pivot
- **Je m'attends à** : c'est accepté ; je pourrai couper un joueur une fois toutes les équipes faites
- **Test** : écran

### OUV-12 · Toujours de quoi finir à 10 joueurs
- **Je suis** un manager de n'importe quelle ligue, même lancée avant la règle des postes
- **Je vais sur** Free agency
- **Je fais** : je mets tout mon budget sur quelques joueurs
- **Je m'attends à** : mes offres sont refusées tant que je ne garde pas au moins 1 M$ par joueur manquant ; si une offre passe quand même, le tirage la refuse et dit pourquoi
- **Test** : écran · serveur · `jamais bloqué à 5 joueurs`

## 5. Offres (free agency)

### OFF-01 · Faire une offre
- **Je suis** un manager
- **Je vais sur** Free agency → Couper / offrir un contrat
- **Je fais** : je choisis un montant et je clique sur « Offrir »
- **Je m'attends à** : l'offre apparaît dans « Mes offres secrètes », et l'argent restant baisse d'autant
- **Test** : écran

### OFF-02 · Offre sous la cote
- **Je suis** un manager
- **Je vais sur** Free agency → Couper / offrir un contrat
- **Je fais** : je propose moins que la cote du joueur
- **Je m'attends à** : un message donne le minimum et l'offre n'est pas enregistrée
- **Test** : écran

### OFF-03 · Modifier une offre déjà validée
- **Je suis** un manager qui a validé ses offres
- **Je vais sur** Free agency → Couper / offrir un contrat
- **Je fais** : « Modifier », je change un montant, puis « Valider mes offres »
- **Je m'attends à** : le nouveau montant est enregistré et l'offre est validée (bug du 30/12/2026)
- **Test** : écran

### OFF-04 · Modifier plusieurs offres d'un coup
- **Je suis** un manager
- **Je vais sur** Free agency → Couper / offrir un contrat
- **Je fais** : je change deux montants, puis « Valider mes offres »
- **Je m'attends à** : les deux montants sont enregistrés
- **Test** : écran

### OFF-05 · Argent restant toujours visible
- **Je suis** un manager sur téléphone
- **Je vais sur** Free agency → Couper / offrir un contrat
- **Je fais** : je change un montant, puis je descends tout en bas
- **Je m'attends à** : l'argent restant est à jour et reste à l'écran
- **Test** : écran

### OFF-06 · Budget dépassé
- **Je suis** un manager
- **Je vais sur** Free agency → Couper / offrir un contrat
- **Je fais** : je tape des montants au-dessus de mon budget, puis « Valider mes offres »
- **Je m'attends à** : un message me prévient et rien n'est enregistré
- **Test** : écran

### OFF-07 · Retirer une offre
- **Je suis** un manager
- **Je vais sur** Free agency → Couper / offrir un contrat
- **Je fais** : je change le montant d'une offre et j'en retire une autre
- **Je m'attends à** : l'offre est retirée et le montant tapé sur l'autre est gardé
- **Test** : écran

### OFF-08 · Ajouter une offre pendant que j'en modifie une autre
- **Je suis** un manager
- **Je vais sur** Free agency → Couper / offrir un contrat
- **Je fais** : je change un montant, puis j'offre un contrat à un autre joueur
- **Je m'attends à** : la nouvelle offre est ajoutée et le montant tapé est gardé
- **Test** : écran

### OFF-09 · Modifier une offre pendant la saison
- **Je suis** un manager en cours de saison
- **Je vais sur** Free agency → Couper / offrir un contrat
- **Je fais** : je change un montant, puis « Enregistrer »
- **Je m'attends à** : le nouveau montant est enregistré, sans étape de validation
- **Test** : écran

### OFF-10 · 17 joueurs maximum
- **Je suis** un manager avec 17 joueurs et offres au total
- **Je vais sur** Free agency → Couper / offrir un contrat
- **Je fais** : je tente une offre de plus
- **Je m'attends à** : un message rappelle le maximum et rien n'est ajouté
- **Test** : écran

### OFF-11 · Chercher un joueur libre
- **Je suis** un manager
- **Je vais sur** Free agency → Couper / offrir un contrat
- **Je fais** : je tape un nom, ou je choisis un poste
- **Je m'attends à** : seuls les joueurs correspondants restent dans la liste
- **Test** : écran

### OFF-12 · Offres secrètes
- **Je suis** un manager
- **Je vais sur** Free agency → Couper / offrir un contrat
- **Je fais** : je regarde la page pendant que les autres préparent leurs offres
- **Je m'attends à** : je vois qui a validé, jamais sur quel joueur ni combien
- **Test** : écran

### OFF-13 · Montants : le calcul
- **Je suis** un manager
- **Je vais sur** Free agency → Couper / offrir un contrat
- **Je fais** : je tape des montants
- **Je m'attends à** : les montants tapés remplacent les anciens, et le reste est juste
- **Test** : moteur · `Offres : les montants tapés remplacent les anciens` · `Offres : montant sous la cote signalé` · `Offres : budget dépassé donne un reste négatif`

## 6. Pré-offres (avant le lancement)

### PRE-01 · Préparer une pré-offre
- **Je suis** un manager d'une ligue pas encore lancée
- **Je vais sur** Prépare ton équipe
- **Je fais** : je clique sur « Pré-offre » pour un joueur
- **Je m'attends à** : elle est gardée dans ma liste
- **Test** : écran

### PRE-02 · Modifier une pré-offre
- **Je suis** un manager d'une ligue pas encore lancée
- **Je vais sur** Prépare ton équipe
- **Je fais** : je change un montant, puis « Enregistrer »
- **Je m'attends à** : le nouveau montant est enregistré
- **Test** : écran

### PRE-03 · Récupérer mes pré-offres
- **Je suis** un manager dont la ligue vient d'être lancée
- **Je vais sur** Free agency → Couper / offrir un contrat
- **Je fais** : « Récupérer mes pré-offres »
- **Je m'attends à** : elles deviennent de vraies offres, à valider
- **Test** : écran

## 7. Attribution des joueurs

### ATT-01 · Le tour se joue tout seul
- **Je suis** un manager
- **Je vais sur** Free agency → Couper / offrir un contrat
- **Je fais** : je valide mes offres alors que tous les autres ont validé
- **Je m'attends à** : le joueur va à la plus haute offre, et les offres sont vidées
- **Test** : écran

### ATT-02 · La plus haute offre gagne
- **Je suis** le serveur
- **Je vais sur** l'attribution
- **Je fais** : deux équipes veulent le même joueur
- **Je m'attends à** : la plus haute gagne ; à égalité, la première envoyée
- **Test** : serveur · `La plus haute gagne ; à égalité la plus ancienne ; offre non validée ignorée`

### ATT-03 · Budget, cote et effectif respectés
- **Je suis** le serveur
- **Je vais sur** l'attribution
- **Je fais** : une offre dépasse le budget, est sous la cote ou l'effectif est plein
- **Je m'attends à** : l'offre est perdue et la raison est donnée
- **Test** : serveur · `Budget : a a déjà 150 M$` · `Effectif plein (17)`

### ATT-04 · Attribution à 8 h pendant la saison
- **Je suis** le serveur
- **Je vais sur** l'attribution
- **Je fais** : une offre est faite un jour donné
- **Je m'attends à** : elle est tranchée le lendemain à 8 h, heure de Paris, été comme hiver
- **Test** : serveur · `échéance = lendemain 8 h Paris (hiver)` · `échéance en heure d`

### ATT-05 · Pas de tour tant que les inscriptions sont ouvertes
- **Je suis** le serveur
- **Je vais sur** l'attribution
- **Je fais** : la ligue n'est pas encore lancée
- **Je m'attends à** : aucun joueur n'est attribué
- **Test** : serveur · `inscriptions ouvertes : pré-offres seulement`

### ATT-06 · Récapitulatif d'un tour
- **Je suis** un manager, entre deux tours
- **Je vais sur** Free agency → Voir le récapitulatif
- **Je fais** : j'ouvre le récapitulatif
- **Je m'attends à** : une carte par joueur avec toutes les offres : en vert celle qui l'emporte, en rouge les autres avec la raison ; mes enchères en premier
- **Test** : écran

### ATT-07 · Heure des offres à égalité
- **Je suis** un manager
- **Je vais sur** le récapitulatif d'un tour
- **Je fais** : je regarde un joueur où deux équipes ont offert le même montant
- **Je m'attends à** : je vois l'heure de chaque offre, et laquelle est arrivée la première
- **Test** : écran

### ATT-08 · Tous les tours restent consultables
- **Je suis** un manager
- **Je vais sur** le récapitulatif
- **Je fais** : je change de tour ou d'équipe
- **Je m'attends à** : je vois les offres de ce tour, filtrées sur cette équipe si je veux
- **Test** : écran

### ATT-09 · L'heure des offres est gardée
- **Je suis** le serveur
- **Je vais sur** l'attribution
- **Je fais** : un tour se joue
- **Je m'attends à** : l'heure de chaque offre est enregistrée avec le résultat
- **Test** : serveur · `heure des offres gardée dans le tour`

## 8. Effectif

### EFF-01 · Couper un joueur
- **Je suis** un manager, une fois toutes les équipes de la ligue faites
- **Je vais sur** Free agency → Couper / offrir un contrat, « Couper un joueur »
- **Je fais** : « Couper », puis « Oui, couper »
- **Je m'attends à** : il quitte mon effectif et je récupère sa cote actuelle, pas son prix d'achat
- **Test** : écran

### EFF-02 · Couper demande une confirmation
- **Je suis** un manager
- **Je vais sur** Free agency → Couper / offrir un contrat, « Couper un joueur »
- **Je fais** : je clique sur « Couper » sans confirmer
- **Je m'attends à** : le joueur reste dans mon effectif
- **Test** : écran

### EFF-03 · Terminer ma free agency
- **Je suis** un manager avec au moins 10 joueurs
- **Je vais sur** Free agency → Couper / offrir un contrat
- **Je fais** : « Terminer ma free agency »
- **Je m'attends à** : elle est terminée, et je peux la reprendre
- **Test** : écran

### EFF-04 · Pas avant 10 joueurs
- **Je suis** un manager avec moins de 10 joueurs
- **Je vais sur** Free agency → Couper / offrir un contrat
- **Je fais** : je cherche à terminer ma free agency
- **Je m'attends à** : ce n'est pas proposé, et la page rappelle combien de joueurs il me manque
- **Test** : écran

### EFF-05 · Open to work
- **Je suis** un manager
- **Je vais sur** Free agency → Open to work
- **Je fais** : je signale un joueur, puis je le retire
- **Je m'attends à** : il est signalé à toute la ligue, puis ne l'est plus
- **Test** : écran

### EFF-06 · La cote a changé depuis l'achat
- **Je suis** un manager dont un joueur a pris ou perdu de la valeur, une fois toutes les équipes faites
- **Je vais sur** Free agency → Couper / offrir un contrat, « Couper un joueur »
- **Je fais** : je le coupe
- **Je m'attends à** : je récupère sa cote actuelle : je gagne la différence si elle a monté, je la perds si elle a baissé ; Scouting montre cet écart
- **Test** : écran

### EFF-07 · 3 coupes au maximum par saison
- **Je suis** un manager
- **Je vais sur** Free agency → Couper / offrir un contrat, « Couper un joueur »
- **Je fais** : je coupe mon 3e joueur de la saison
- **Je m'attends à** : la page me dit combien de coupes il me reste ; après la 3e, je ne peux plus couper. Les joueurs libérés par le commissaire ne comptent pas
- **Test** : écran

## 9. Trades

### TRD-01 · Proposer un trade
- **Je suis** un manager
- **Je vais sur** Free agency → Trade deadline
- **Je fais** : je choisis les joueurs des deux équipes, puis « Envoyer la proposition »
- **Je m'attends à** : la proposition est envoyée à l'autre manager
- **Test** : écran

### TRD-02 · Salaires trop différents
- **Je suis** un manager
- **Je vais sur** Free agency → Trade deadline
- **Je fais** : mon équipe finirait au-dessus de 165 M$ et recevrait trop par rapport à ce qu'elle donne
- **Je m'attends à** : l'envoi est bloqué, et la page dit combien je peux recevoir au plus. Petit salaire donné : le double + 0,25 M$ ; moyen : + 9,1 M$ ; gros : 125 % + 0,25 M$ ; au-dessus de 209 M$ : pas plus que ce que je donne
- **Test** : écran · moteur · `Trade au-dessus du cap, petit salaire : le double + 0,25` · `Trade au-dessus du cap, salaire moyen : + 9,1` · `Trade au-dessus du cap, gros salaire : 125 % + 0,25` · `Trade : pas plus haut que 209 M$ en recevant plus` · `Trade au-dessus de 209 M$ : pas plus que le salaire donné`

### TRD-03 · Accepter un trade
- **Je suis** un manager qui a reçu une proposition
- **Je vais sur** Free agency → Trade deadline
- **Je fais** : « Accepter l'échange »
- **Je m'attends à** : les joueurs changent d'équipe
- **Test** : écran

### TRD-04 · Retirer ma proposition
- **Je suis** un manager
- **Je vais sur** Free agency → Trade deadline
- **Je fais** : « Retirer »
- **Je m'attends à** : la proposition disparaît
- **Test** : écran

### TRD-05 · Trade sous le salary cap
- **Je suis** un manager dont l'équipe reste sous 165 M$ après le trade
- **Je vais sur** Free agency → Trade deadline
- **Je fais** : je donne un petit salaire contre un gros
- **Je m'attends à** : le trade est possible : je reçois ce que je veux tant que je reste sous 165 M$
- **Test** : écran · moteur · `Trade sous le cap : tout ce qui tient sous 165 M$`

### TRD-06 · Un trade ne fait pas passer sous 10 joueurs
- **Je suis** un manager avec 10 joueurs
- **Je vais sur** Free agency → Trade deadline
- **Je fais** : je donne 2 joueurs contre 1
- **Je m'attends à** : l'envoi est bloqué et la raison est affichée
- **Test** : écran

## 10. Tactique

### TAC-01 · Enregistrer ma tactique
- **Je suis** un manager
- **Je vais sur** Tactique
- **Je fais** : je choisis mes 5 titulaires, puis « Valider ma tactique »
- **Je m'attends à** : ils sont enregistrés et toujours là après un rechargement
- **Test** : écran

### TAC-02 · Tactique incomplète
- **Je suis** un manager
- **Je vais sur** Tactique
- **Je fais** : je choisis 4 titulaires et j'enregistre
- **Je m'attends à** : un message me le dit et rien n'est enregistré
- **Test** : écran

### TAC-03 · Modifier une tactique enregistrée
- **Je suis** un manager
- **Je vais sur** Tactique
- **Je fais** : je change un titulaire, puis « Valider » dans la barre du bas
- **Je m'attends à** : le nouveau titulaire est enregistré
- **Test** : écran

### TAC-04 · Annuler une modification
- **Je suis** un manager
- **Je vais sur** Tactique
- **Je fais** : je change un titulaire, puis « Annuler »
- **Je m'attends à** : l'ancien titulaire revient
- **Test** : écran

### TAC-05 · Jouer un bonus
- **Je suis** un manager
- **Je vais sur** Tactique
- **Je fais** : je choisis un bonus et j'enregistre
- **Je m'attends à** : il est enregistré pour cette journée
- **Test** : écran

### TAC-06 · Remplacement tactique à compléter
- **Je suis** un manager
- **Je vais sur** Tactique
- **Je fais** : j'ajoute un remplacement sans choisir le remplaçant, puis j'enregistre
- **Je m'attends à** : un message me demande de le compléter et rien n'est enregistré
- **Test** : écran

### TAC-07 · Il faut 10 joueurs
- **Je suis** un manager avec moins de 10 joueurs
- **Je vais sur** Tactique
- **Je fais** : j'ouvre la page
- **Je m'attends à** : elle m'explique qu'il me manque des joueurs
- **Test** : écran

### TAC-08 · Une journée commencée est verrouillée
- **Je suis** un manager
- **Je vais sur** Tactique
- **Je fais** : j'ouvre la page alors que la journée 1 a commencé
- **Je m'attends à** : la page prépare une journée suivante
- **Test** : écran

### TAC-09 · Un joueur à son poste
- **Je suis** un manager
- **Je vais sur** Tactique
- **Je fais** : je choisis mes titulaires
- **Je m'attends à** : il faut 2 arrières, 2 ailiers et 1 pivot
- **Test** : moteur · `5 pivots refusés` · `2 arrières, 2 pivots et 1 seul ailier refusés` · `Double poste : un arrière-ailier peut jouer ailier`

### TAC-10 · Choisir mon cinq dans l'appli
- **Je suis** un manager sur téléphone
- **Je vais sur** Tactique
- **Je fais** : je touche une case vide, puis je choisis un joueur
- **Je m'attends à** : un panneau de l'appli s'ouvre avec les joueurs du poste ; après chaque choix il passe à la case vide suivante, puis se ferme quand le cinq est complet
- **Test** : écran

### TAC-11 · Déplacer un joueur déjà placé
- **Je suis** un manager
- **Je vais sur** Tactique
- **Je fais** : je choisis pour une case un joueur déjà placé dans une autre
- **Je m'attends à** : les deux joueurs échangent leur place, sans doublon
- **Test** : écran

### TAC-12 · Aucune liste du téléphone
- **Je suis** un manager sur téléphone
- **Je vais sur** Tactique
- **Je fais** : je règle titulaires, remplacements, match compté et bonus
- **Je m'attends à** : tous les choix s'ouvrent dans l'appli, jamais dans la liste du téléphone
- **Test** : écran

### TAC-13 · Compte à rebours de la journée
- **Je suis** un manager
- **Je vais sur** Tactique
- **Je fais** : j'ouvre la page avant le premier match de la journée
- **Je m'attends à** : en haut, sur une ligne discrète et sans cadre, le temps restant et l'heure exacte du premier match ; une fois la journée commencée, l'heure à laquelle ma tactique s'est verrouillée
- **Test** : écran

### TAC-14 · Changer ma tactique jusqu'au bout
- **Je suis** un manager qui a déjà enregistré sa tactique
- **Je vais sur** Tactique
- **Je fais** : je change un titulaire avant la fin du compte à rebours
- **Je m'attends à** : je peux enregistrer à nouveau, autant de fois que je veux, jusqu'au premier match
- **Test** : écran

### TAC-15 · Heures dans mon fuseau horaire
- **Je suis** un manager, où que je sois dans le monde
- **Je vais sur** Tactique, Free agency, puis Saison
- **Je fais** : je regarde l'heure d'un match ou de l'attribution des offres
- **Je m'attends à** : c'est l'heure de mon appareil (un match à 13 h à New York s'affiche à 19 h à Paris et à 3 h à Tokyo) ; dans Paramètres, je peux choisir New York ou Los Angeles à la place
- **Test** : écran

### TAC-16 · Bandeau pour valider ma tactique
- **Je suis** un manager sur téléphone
- **Je vais sur** Tactique
- **Je fais** : je choisis mes titulaires et je fais défiler la page
- **Je m'attends à** : un bandeau reste toujours en bas : nombre de titulaires choisis et « Valider ma tactique », puis « Validée ✓ », puis « Annuler » et « Valider » si je change quelque chose ; il disparaît quand la journée a commencé
- **Test** : écran

## 11. Calcul des matchs

### CAL-01 · Barème
- **Je suis** un manager
- **Je vais sur** Résultats
- **Je fais** : je compare un score à la feuille de match
- **Je m'attends à** : le score suit le règlement
- **Test** : moteur · `Exemple du règlement : 28 pts, 12 reb, 6 pertes = 27` · `Triple-double 10/10/10 = 10 + 2 + 3 + 5 = 20` · `Malus adresse : 12 pts à 3/13 = 12 − 5 = 7` · `Exclusion = −10` · `Clutch = +10`

### CAL-02 · Titulaire absent
- **Je suis** un manager
- **Je vais sur** Résultats
- **Je fais** : un de mes titulaires n'a pas joué
- **Je m'attends à** : le meilleur remplaçant du même poste entre
- **Test** : moteur · `Banc sans ordre : le meilleur pivot remplace l'absent`

### CAL-03 · Remplacement tactique
- **Je suis** un manager
- **Je vais sur** Résultats
- **Je fais** : mon titulaire fait moins que le seuil choisi
- **Je m'attends à** : mon remplaçant entre avec son propre score
- **Test** : moteur · `Remplacement tactique : 12 pts < 20, le remplaçant entre (65)`

### CAL-04 · Bonus de match
- **Je suis** un manager
- **Je vais sur** Résultats
- **Je fais** : un bonus est joué
- **Je m'attends à** : il a l'effet écrit dans les règles
- **Test** : moteur · `Match de référence : Ari 102 – 100 Dit l'âne` · `Euro Step : le remplaçant choisi compte en plus (100 + 15)` · `Canne à pêche : +5 au total` · `Pluie de trois : +1 par panier à 3 points` · `Avocat : malus de stats annulés` · `Double No no no : aucun effet`

### CAL-05 · Égalité
- **Je suis** un manager
- **Je vais sur** Résultats
- **Je fais** : les deux équipes ont le même total
- **Je m'attends à** : le meilleur banc gagne la prolongation
- **Test** : moteur · `Égalité 100–100 : le meilleur banc gagne la prolongation (+1)`

### CAL-06 · Cote d'un joueur
- **Je suis** un manager
- **Je vais sur** la fiche d'un joueur
- **Je fais** : je regarde sa cote
- **Je m'attends à** : elle suit son score moyen, de 1 à 40 M$, et baisse s'il est blessé longtemps ; un rookie qui n'a pas encore joué a une cote fixe : 15 M$ pour le 1er choix, 12 M$ pour les choix 2 à 4
- **Test** : moteur · `Cote plafonnée à 40 M$ (score moyen 37,2)` · `Cote minimum 1 M$` · `Blessé 3,7 semaines sur 5 : 27 → 7 M$` · `Rookie choix n° 1 = 15 M$` · `Rookie choix n° 2 à 4 = 12 M$`

### CAL-07 · La journée se calcule toute seule
- **Je suis** un manager
- **Je vais sur** Résultats
- **Je fais** : les stats d'une journée terminée arrivent
- **Je m'attends à** : le match est calculé et son score s'affiche
- **Test** : écran

### CAL-08 · Luxury tax
- **Je suis** un manager au-dessus de 200 M$ de salaires
- **Je vais sur** Résultats
- **Je fais** : ma journée est calculée
- **Je m'attends à** : mon équipe perd 10 points ; entre 165 et 200 M$, elle ne perd rien
- **Test** : écran

### CAL-09 · Blessé qui a peu joué cette saison
- **Je suis** un manager
- **Je vais sur** la fiche d'un joueur blessé qui a joué moins de 5 matchs cette saison
- **Je fais** : je regarde sa cote
- **Je m'attends à** : elle ne change pas pour une semaine d'absence ou moins, puis elle est divisée par 2 toutes les 2 semaines ; 1 M$ s'il ne revient pas avant la fin de la ligue
- **Test** : moteur · `Moins de 5 matchs, absent 5 jours : cote inchangée` · `Moins de 5 matchs, absent 3, 5 et 9 semaines : 30 → 15, 8, 2 M$` · `Moins de 5 matchs, absent 6 mois : 1 M$` · `Moins de 5 matchs, absent jusqu'à la fin de la ligue : 1 M$`

### CAL-10 · La luxury tax est annoncée
- **Je suis** un manager
- **Je vais sur** Free agency
- **Je fais** : j'ouvre la page
- **Je m'attends à** : en haut, je vois que la luxury tax commence à 200 M$ et ce qu'elle coûte ; si je la paie, c'est écrit
- **Test** : écran

### CAL-11 · Nombre de bonus selon la ligue
- **Je suis** un manager
- **Je vais sur** Règles, « Bonus de match »
- **Je fais** : je regarde les bonus de ma ligue, tirés au sort à son lancement
- **Je m'attends à** : j'ai des bonus pour 60 % de mes matchs au plus (3 pour 4 managers, 6 pour 6, 10 pour 10, 19 au maximum) ; certains ne se jouent jamais plus d'une fois, les autres 2 ou 3 fois dans les grandes ligues
- **Test** : moteur · `Bonus : répartition pour 4, 6, 8, 10, 12, 16 et 20 managers` · `Bonus : aucun ne dépasse son maximum, de 1 à 80 matchs`

## 12. Classement, règles et données

### CLA-01 · Classement
- **Je suis** un manager
- **Je vais sur** Classement
- **Je fais** : une journée a été calculée
- **Je m'attends à** : les vainqueurs passent devant, avec leur bilan à jour
- **Test** : écran

### REG-01 · Règles du jeu
- **Je suis** un manager
- **Je vais sur** Règles
- **Je fais** : j'ouvre la page
- **Je m'attends à** : je vois le budget de 165 M$ et les 10 bonus avec leur logo
- **Test** : écran

### REG-02 · Des règles pour tous les écrans
- **Je suis** un manager, sur téléphone ou sur ordinateur
- **Je vais sur** Règles
- **Je fais** : je lis la page
- **Je m'attends à** : elle ne parle ni de site ni d'application ; les règles des trades, des coupes, des blessés et de la luxury tax y sont
- **Test** : écran

### SOC-01 · Discuter
- **Je suis** un manager
- **Je vais sur** Social
- **Je fais** : j'envoie un message
- **Je m'attends à** : toute ma ligue le voit
- **Test** : à la main

### DON-01 · Fichiers de données
- **Je suis** le site
- **Je vais sur** les fichiers de joueurs et de calendrier
- **Je fais** : ils sont chargés
- **Je m'attends à** : ils sont complets : pas de doublon, chaque joueur a un nom, un poste et une cote de 1 à 40 M$
- **Test** : données
