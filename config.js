// @ts-check
/**
 * Parquet — réglages du jeu, à un seul endroit.
 * Toute valeur du règlement (budget, barème, bonus, cotes, calendrier) se change ici et nulle part ailleurs.
 * Les valeurs marquées « à valider » dans le règlement sont des propositions de départ.
 */

/** @typedef {[seuil: number, points: number][]} Paliers */

/**
 * @typedef {Object} ParquetConfig
 * @property {number} budget              Plafond salarial par équipe (M$)
 * @property {number} minRoster           Nombre minimum de joueurs par effectif
 * @property {Record<'G'|'F'|'C', number>} minPos Minimum par poste pour terminer la première free agency
 * @property {number} maxRoster           Nombre maximum de joueurs par effectif
 * @property {number} bonusShare          Part des matchs avec un bonus par manager (0.6 = 60 %, arrondi à l'inférieur)
 * @property {{ cle: string, part: number, max: number, bonus: string[] }[]} bonusTiers  Forces de bonus : part des bonus de chaque manager nombre de fois où un même bonus peut être joué (max), et bonus tirés au sort dedans
 * @property {number} cannePts            Effet du bonus Canne à pêche
 * @property {number} journees            Nombre de journées (aller-retour, ligue de 6)
 * @property {number} starters            Nombre de titulaires qui marquent
 * @property {number} maxTacticalSubs     Remplacements tactiques autorisés
 * @property {('G'|'F'|'C')[]} slots      Cases de la compo : G = arrière, F = ailier, C = pivot
 * @property {Record<'G'|'F'|'C', string>} slotLabels
 * @property {{ reb: Paliers, ast: Paliers, blk: Paliers, stl: Paliers, tp: Paliers }} tiers  Bonus par paliers (seul le plus haut compte)
 * @property {Paliers} turnoverMalus      Malus pertes de balle
 * @property {number} tripleDouble        Bonus triple-double
 * @property {number} clutch              Bonus clutch : points de la victoire marqués dans la dernière minute
 * @property {{ minAttempts: number, maxPct: number, malus: number }} shooting  Malus adresse
 * @property {number} ejectionMalus       Malus exclusion
 * @property {number} donkeyMalus         Effet du bonus Donkey (affiché « Rachid »)
 * @property {number} tieBreakBonus       Point donné au vainqueur de la prolongation au banc
 * @property {{ small: number, buffer: number, big: number, plus: number, hardLine: number }} trade  Trades : salaires qu'une équipe au-dessus du cap peut recevoir (voir tradeMax dans engine.js)
 * @property {number} luxuryLine          Salaires au-dessus desquels une équipe est en luxury tax (M$)
 * @property {number} maxCuts             Coupes autorisées par équipe et par saison
 * @property {number} [luxuryMalus]       Points retirés à chaque match d'une équipe en luxury tax
 * @property {{ coef: number, min: number, max: number, rookie: [dernierChoix: number, cote: number][] }} cote
 * @property {string[]} bonus             Noms des bonus
 * @property {Record<string, string>} bonusText
 * @property {[string, string][]} subStats  Stats possibles pour un remplacement tactique
 * @property {[number, number][][]} rounds  Calendrier aller (5 journées, indices d'équipes) ; le retour inverse domicile/extérieur
 */

/** @type {Readonly<ParquetConfig>} */
const PARQUET_CONFIG = Object.freeze({
  budget: 165,
  minRoster: 10,
  // Minimum par poste pour terminer la première free agency (le total fait minRoster)
  minPos: { G: 4, F: 4, C: 2 },
  maxRoster: 17,
  bonusShare: 0.6,
  journees: 10,
  starters: 5,
  maxTacticalSubs: 5,
  slots: ['G', 'G', 'F', 'F', 'C'],
  slotLabels: { G: 'Arrière', F: 'Ailier', C: 'Pivot' },
  tiers: {
    reb: [[10, 2], [15, 4], [20, 6], [25, 8], [30, 15]],
    ast: [[10, 3], [15, 6], [20, 10], [25, 15], [30, 20]],
    blk: [[3, 2], [5, 6], [10, 12]],
    stl: [[3, 2], [5, 6], [8, 10]],
    tp: [[5, 2], [8, 5], [10, 10]],
  },
  turnoverMalus: [[5, 3], [8, 10]],
  tripleDouble: 5,
  clutch: 10,
  shooting: { minAttempts: 12, maxPct: 0.35, malus: 5 },
  ejectionMalus: 10,
  donkeyMalus: 10,
  cannePts: 5,
  // Répartition des bonus d'une ligue, tirée au sort à son lancement (voir bonusHand dans engine.js). La force n'est jamais montrée aux joueurs.
  bonusTiers: [
    { cle: 'fort', part: 0.4, max: 1, bonus: ['Wilt Chamberlain', 'Paul', 'Euro Step', 'No no no'] },
    { cle: 'moyen', part: 0.3, max: 2, bonus: ['Donkey', 'Pluie', 'Tradition'] },
    { cle: 'faible', part: 0.3, max: 3, bonus: ['Canne', 'Avocat', 'Coach Thibs'] },
  ],
  tieBreakBonus: 1,
  // Trades. Sous le cap après l'échange : aucune limite. Au-dessus : le double du salaire donné (petits salaires), le salaire donné + buffer (moyens)
  // ou 125 % (gros), plus 0,25 M$. Au-dessus de hardLine : jamais plus que ce qu'on donne.
  trade: { small: 2, buffer: 9.1, big: 1.25, plus: 0.25, hardLine: 209 },
  luxuryLine: 200,
  maxCuts: 3,
  luxuryMalus: 10,
  cote: {
    coef: 0.032, min: 1, max: 40,
    // Rookies : cote selon le rang à la draft (choix 1 : 15 M$, choix 2 à 4 : 12 M$, etc.) ; au-delà du dernier seuil : min
    rookie: [[1, 15], [4, 12], [10, 7], [20, 4], [30, 2]],
  },
  // Les 6 bonus d'origine : ligues lancées avant le tirage au sort (une fois chacun)
  bonus: ['Paul', 'Euro Step', 'Wilt Chamberlain', 'Donkey', 'Coach Thibs', 'No no no'],
  bonusText: {
    'Paul': 'Le score du meilleur joueur adverse est divisé par 2.',
    'Euro Step': 'Un remplaçant choisi compte en plus des 5 titulaires.',
    'Wilt Chamberlain': "Le score d'un joueur choisi est doublé.",
    'Donkey': "−10 points sur le score final de l'adversaire.",
    'Coach Thibs': "Annule les remplacements tactiques de l'adversaire.",
    'No no no': "Le bonus de l'adversaire se retourne contre lui.",
    'Pluie': '+1 point par panier à 3 points de tes titulaires.',
    'Canne': '+5 points pour un titulaire choisi.',
    'Tradition': "Les paliers de l'adversaire (rebonds, passes, contres…) ne comptent plus : il ne garde que ses points marqués, moins ses malus.",
    'Avocat': 'Annule tous les malus de ton équipe : pertes de balle, adresse, exclusions, Rachid et luxury tax.',
  },
  // Nom affiché (les clés internes restent inchangées pour ne pas casser les compos déjà enregistrées)
  bonusName: { 'Paul': 'Pas comme eux', 'No no no': 'Finger wag', 'Donkey': 'Rachid', 'Wilt Chamberlain': 'Wilt', 'Coach Thibs': 'Coach Pingouin', 'Pluie': 'Pluie de trois', 'Canne': 'Canne à pêche', 'Tradition': 'Tradition', 'Avocat': "L'avocat" },
  bonusFlavor: {
    'Paul': 'Un joueur « différent » vient renforcer ta défense (92 dans la maison).',
    'Euro Step': "Ton 6e homme réussit ses appuis décalés et s'ajoute à ton 5.",
    'Wilt Chamberlain': 'Un colosse débarque pour salir la feuille de stats.',
    'Donkey': "Rachid a encore fait des siennes… C'est la faute technique de trop. Exclusion !",
    'Coach Thibs': "Le coach d'en face se transforme en pingouin et n'a pas compris qu'il pouvait utiliser plus de 5 joueurs.",
    'No no no': "55 ! C'est le nombre de fois que ton pivot a prononcé ces mots : « Not in my house ! »",
    'Pluie': 'Sortez les parapluies : ça tombe de partout, même depuis le parking.',
    'Canne': "L'équipe adverse mord à l'hameçon de toutes les feintes de ton joueur. Une belle soirée sur la ligne des lancers francs.",
    'Tradition': 'Une tradition, pas trop cuite ! La recette à l\'ancienne : des points, et rien d\'autre dans la pâte.',
    'Avocat': 'Objection, votre honneur ! Toujours mûr au bon moment, il fait acquitter toute ton équipe.',
  },
  subStats: [['pts', 'points'], ['reb', 'rebonds'], ['ast', 'passes'], ['blk', 'contres'], ['stl', 'interceptions'], ['tp', 'paniers à 3 pts']],
  rounds: [
    [[0, 5], [1, 4], [2, 3]], [[0, 4], [5, 3], [1, 2]], [[0, 3], [4, 2], [5, 1]],
    [[0, 2], [3, 1], [4, 5]], [[0, 1], [2, 5], [3, 4]],
  ],
});

if (typeof window !== 'undefined') /** @type {any} */ (window).PARQUET_CONFIG = PARQUET_CONFIG;
if (typeof module !== 'undefined') module.exports = PARQUET_CONFIG;
