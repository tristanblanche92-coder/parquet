/**
 * Parquet — tests d'écran du cahier des specs (SPECS.md) : un navigateur invisible refait les gestes de l'utilisateur.
 * Lancement : `node specs.test.js` (tout) ou `node specs.test.js OFF TAC-01` (une partie). Node 22+, Edge ou Chrome installé.
 * Le site est ouvert en mode démo, avec une ligue et des joueurs fictifs : aucune ligue réelle n'est lue ni modifiée.
 */
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), Q = JSON.stringify;

/* ---------- Ligue fictive ---------- */
const ME = 'demo-local', NAME = { G: 'Arrière', F: 'Ailier', C: 'Pivot' };
/** 60 joueurs : G1…G20, F1…F20, C1…C20 ; cotes 5, 10, 15, 20, 5… */
const PLAYERS = ['G', 'F', 'C'].flatMap((k) => Array.from({ length: 20 }, (_, i) => ({ id: k + (i + 1), n: NAME[k] + ' Num' + String(i + 1).padStart(2, '0'), t: 'LAL', a: 20 - i / 10, c: 5 + (i % 4) * 5, g: 20, pos: { G: 'PG', F: 'SF', C: 'C' }[k], k, s: { g: 20, min: 30, pts: 20, reb: 5, ast: 5, stl: 1, blk: 1, fgp: 45, tpp: 35, tov: 2, pf: 2 } })));
const cote = (id) => PLAYERS.find((p) => p.id === id).c;
const R = (g, c) => [0, 1, 2, 3].flatMap((i) => ['G' + (g + i), 'F' + (g + i)]).concat(['C' + c, 'C' + (c + 1)]);
const ROSTER = { A: R(1, 1), B: R(5, 3), C: R(9, 5), D: R(13, 7) };
const TEAMS = ['A', 'B', 'C', 'D'].map((k) => ({ k, n: 'Équipe ' + k }));
const club = (k) => ({ n: 'Club ' + k, ab: k + k + k, st: 'Stade ' + k });
const offer = (p, a, t = Date.now()) => ({ p, a, c: cote(p), t });
/** Base de départ. season : saison lancée, effectifs complets. sal : salaire de chaque joueur. */
function league({ season = false, rosters = season ? ROSTER : {}, sal = 10, claims = {}, ...docs } = {}) {
  const db = { 'league/config': { teams: TEAMS, format: 'ar', journee: 1, mercatoOpen: !season, compoOpen: season, start: '2099-01-05', hand: { 'Wilt Chamberlain': 1, 'Euro Step': 2 } } };
  for (const t of TEAMS) db['claims/' + (t.k === 'A' ? ME : 'u' + t.k)] = { team: t.k, name: 'Manager ' + t.k, club: club(t.k), at: 1, ...(claims[t.k] || {}) };
  for (const [k, ids] of Object.entries(rosters)) for (const id of ids) db['players/' + id] = { owner: k, salary: sal };
  return Object.assign(db, docs);
}
const bids = (offers, validated = false, more = {}) => ({ ['bids/' + ME]: { team: 'A', offers, validated, at: 2, ...more } });
const FA = 'mercato:contrats', TR = 'mercato:trade', TABS = ['detail', 'compo', 'mercato', FA, TR, 'mercato:indesirables', 'classement', 'resultats', 'scouting', 'saison', 'regles', 'social', 'admin'];
/** Options de la free agency visibles à l'écran (couper, trade, open to work). */
const OPTIONS = '[...document.querySelectorAll(".fx-act strong,.fx-sub button,.tr-page h2,.fx-tip strong")].map(x=>x.textContent)';
const two = () => [offer('G17', 20), offer('F17', 30)];

/** Deux tours joués : au tour 2, B et A à égalité sur F17 (B quatre minutes plus tôt) ; le tour 1 date d'avant l'enregistrement de l'heure. */
const H5 = Date.UTC(2026, 0, 5, 13, 5), TIE = 'égalité, offre arrivée après';
const ROUNDS = {
  'mercato/r1': { n: 1, at: H5 - 864e5, open: true, res: { D: { won: [{ p: 'C17', a: 9 }], lost: [] }, A: { won: [], lost: [{ p: 'C17', a: 9, by: 'D', why: TIE }] } } },
  'mercato/r2': { n: 2, at: H5 + 36e5, open: true, res: { A: { won: [{ p: 'G17', a: 20, t: H5 }], lost: [{ p: 'F17', a: 30, by: 'B', why: TIE, t: H5 + 24e4 }] }, B: { won: [{ p: 'F17', a: 30, t: H5 }], lost: [] }, C: { won: [{ p: 'G16', a: 40, t: H5 }], lost: [{ p: 'F17', a: 12, by: 'B', why: 'offre plus haute', t: H5 }] } } },
};

/* ---------- Les tests, un par spec ---------- */
/** @type {Record<string, (p: any) => Promise<void>>} */
const T = {
  async 'NAV-01'(p) { await p.open(league({ season: true }), 'recap', { real: true }); for (const t of ['recap', ...TABS]) { await p.go(t); p.ok(t + ' a un contenu', await p.js('return document.getElementById("app").innerText.length>80')); } },
  async 'NAV-02'(p) { await p.open(league({ season: true })); for (const t of ['recap', ...TABS]) { await p.go(t); await wait(450); /* fin de l'animation d'ouverture */ p.eq(t + ' : dépassement', await p.over(), 0); } },
  async 'NAV-03'(p) {
    await p.open(league({ season: true })); await p.js('document.getElementById("menu-btn").click()'); await p.until('document.querySelector("dialog.settings")?.open', 'les paramètres'); await wait(100); await p.until('!document.querySelector("dialog.settings").getAnimations().length', 'la fin de l\'animation');
    p.ok('marges gauche et droite égales', await p.js('const r=document.querySelector("dialog.settings").getBoundingClientRect();return Math.abs(r.left-(document.documentElement.clientWidth-r.right))<=2&&r.left>=0'));
    p.ok('marges haut et bas égales', await p.js('const r=document.querySelector("dialog.settings").getBoundingClientRect();return Math.abs(r.top-(innerHeight-r.bottom))<=2&&r.top>=0'));
  },
  async 'NAV-04'(p) {
    /* display:block : sur iPhone, un contenu flexible s'écrase à zéro dans une fenêtre à hauteur automatique (bug du 31 déc. 2026) */
    const see = async (what) => { await p.until('document.querySelector("dialog.settings")?.open', what); await wait(450); p.eq(what, await p.js('const d=document.querySelector("dialog.settings"),b=d.querySelector(".set-body"),r=d.getBoundingClientRect(),c=b.getBoundingClientRect(),s=getComputedStyle(b);return[getComputedStyle(d).display,c.height>=Math.min(200,b.scrollHeight),r.top>=0&&r.bottom<=innerHeight&&c.bottom<=r.bottom+1,b.scrollHeight<=b.clientHeight+1||s.overflowY==="auto"]'), ['block', true, true, true]); await p.js('document.querySelector("dialog.settings").close()'); await p.until('!document.querySelector("dialog.settings")', 'la fermeture'); };
    await p.open(league({ season: true, ...ROUNDS }), 'compo');
    await p.js('document.getElementById("menu-btn").click()'); await see('Paramètres'); await p.js('openProfile()'); await see('Profil');
    await p.js('document.querySelector(".slot-tap").click()'); await see('Choix d\'un joueur'); await p.js('openRecap()'); await see('Récapitulatif');
  },
  async 'STY-01'(p) {
    await p.open(league({ season: true, ...bids(two(), true) }), FA);
    for (const s of ['classic', 'match', 'street', 'galaxy', 'cards']) for (const t of ['light', 'dark']) {
      await p.js(`setPref("style",${Q(s)});setPref("theme",${Q(t)});render()`); await wait(80);
      p.eq(s + ' ' + t, await p.js('const d=document.documentElement.dataset;return[d.style||"classic",d.theme,document.querySelectorAll(".fa-offer").length]'), [s, t, 2]); p.eq(s + ' ' + t + ' : dépassement', await p.over(), 0);
    }
  },
  async 'STY-02'(p) { await p.open(league({ season: true })); await p.js('setPref("style","street")'); await p.reload(); p.eq('style', await p.js('return document.documentElement.dataset.style'), 'street'); },

  async 'PRO-01'(p) {
    await p.open(league({ season: true })); await p.js('openProfile()'); await p.fill('dialog input[placeholder="Ton pseudo"]', 'Nouveau'); await p.fill('dialog input[placeholder="Ton prénom"]', 'Alex');
    await p.click('Enregistrer', 'dialog'); await p.toast('Profil enregistré'); await p.reload(); await p.js('openProfile()');
    p.eq('profil', await p.js('return[...document.querySelectorAll("dialog .pf-fields input")].map(x=>x.value)'), ['Nouveau', 'Alex']);
  },
  async 'PRO-02'(p) {
    await p.open(league({ season: true })); await p.js('openProfile()'); await p.fill('dialog input[placeholder="Ton pseudo"]', ''); await p.click('Enregistrer', 'dialog'); await p.toast('Choisis un pseudo');
    p.eq('rien d\'enregistré', await p.js('return localStorage.getItem("parquet-profile")'), null);
  },
  async 'EQU-01'(p) {
    await p.open(league({ claims: { A: { club: null } } }), 'recap'); await p.until('document.querySelector(".club-form")', 'le formulaire d\'équipe');
    await p.fill('.club-form input[placeholder^="Ex. : Les"]', 'Les Testeurs'); await p.fill('.club-form input[placeholder="CDB"]', 'tst'); await p.fill('.club-form input[placeholder="Ex. : Le Hangar"]', 'Le Labo'); await p.click('Créer mon équipe');
    await p.until('!document.querySelector(".club-gate,.club-form input[placeholder=CDB]")||document.body.innerText.includes("Mes ligues")', 'l\'entrée dans la ligue');
    const c = (await p.db())['claims/' + ME].club; p.eq('équipe', [c.n, c.ab, c.st], ['Les Testeurs', 'TST', 'Le Labo']);
  },
  async 'EQU-02'(p) {
    await p.open(league({ claims: { A: { club: null } } }), 'recap'); await p.until('document.querySelector(".club-form")', 'le formulaire d\'équipe');
    await p.fill('.club-form input[placeholder^="Ex. : Les"]', 'Les Testeurs'); await p.fill('.club-form input[placeholder="CDB"]', 'BBB'); await p.fill('.club-form input[placeholder="Ex. : Le Hangar"]', 'Le Labo'); await p.click('Créer mon équipe');
    p.ok('message', await p.has('BBB est déjà prise')); p.eq('rien d\'enregistré', (await p.db())['claims/' + ME].club, null);
  },

  async 'LIG-01'(p) {
    await p.open({}, null); await p.js('go("detail")'); await p.until('document.querySelector(".seg-n")', 'le choix du nombre d\'équipes');
    await p.click('4', '.seg-n'); await p.click('Lancer la ligue'); await p.toast('Ligue lancée'); const c = (await p.db())['league/config'];
    p.eq('équipes et free agency', [c.teams.length, c.mercatoOpen], [4, true]); p.eq('bonus tirés (60 % de 6 matchs)', Object.values(c.hand).reduce((a, b) => a + b, 0), 3);
  },

  async 'OUV-01'(p) {
    await p.open(league({ rosters: { A: ROSTER.A.slice(0, 3) } }), 'mercato'); p.ok('titre', await p.has('Construis ton équipe')); p.eq('étapes', await p.js('return document.querySelectorAll(".fa-step").length'), 3); p.ok('liste des joueurs libres', await p.has('Joueurs libres'));
    for (const t of ['mercato', TR, 'mercato:indesirables']) { await p.go(t); p.eq('options absentes (' + t + ')', await p.js('return' + OPTIONS), []); }
    await wait(450); p.eq('dépassement', await p.over(), 0);
  },
  async 'OUV-02'(p) {
    const step = () => p.js('return document.querySelector(".fa-step.on strong").textContent'); await p.open(league(), 'mercato'); p.eq('au début', await step(), 'Choisis tes joueurs');
    await p.offer('Arrière Num20'); await p.until('document.querySelectorAll(".fa-offer").length===1', 'mon offre'); p.eq('après une offre', await step(), 'Valide tes offres');
    await p.click('Valider mes offres'); await p.until(p.btn('Modifier'), 'les offres validées'); p.eq('après la validation', await step(), 'Découvre qui tu as obtenu');
  },
  async 'OUV-03'(p) {
    const fin = { faDone: true }; await p.open(league({ rosters: ROSTER, claims: { B: fin, C: fin, D: fin } }), 'mercato'); p.eq('avant', await p.js('return' + OPTIONS), []);
    await p.click('Terminer ma free agency'); await p.until(OPTIONS + '.length===3', 'les trois options'); p.eq('après', await p.js('return' + OPTIONS), ['Couper / offrir un contrat', 'Trade deadline', 'Open to work']);
  },
  async 'OUV-04'(p) {
    const no = async (what) => { p.eq(what + ' : couper absent', await p.js('return ' + p.btn('Couper un joueur')), false); };
    await p.open(league({ rosters: { A: ROSTER.A.slice(0, 8) } }), 'mercato'); await no('équipe en cours'); p.ok('pas d\'alerte', !(await p.has('demande au commissaire')));
    await p.open(league({ rosters: { A: [...ROSTER.A.filter((x) => x[0] !== 'C'), 'G17', 'F17'] } }), 'mercato'); await no('10 joueurs sans pivot');
    await p.open(league({ rosters: { A: ROSTER.A.slice(0, 8) }, sal: 20.5 }), 'mercato'); await no('plus assez d\'argent'); p.ok('le commissaire peut aider', await p.has('demande au commissaire de libérer un de tes joueurs'));
  },
  async 'OUV-05'(p) {
    const l = league({ rosters: {} }); l['league/config'].open = true; await p.open(l, 'mercato'); p.ok('titre', await p.has('Construis ton équipe')); p.eq('options absentes', await p.js('return' + OPTIONS), []); p.ok('pré-offres', await p.js('return ' + p.btn('Pré-offre')));
  },

  async 'OUV-06'(p) {
    const ok = { bidsOk: true, bidsAt: 5 }, seen = () => p.js('const e=document.querySelector(".who-c"),o=document.querySelector(".fa-offers"),s=document.querySelector(".fa-steps");return[e.offsetHeight>0,!e.closest("details"),s.getBoundingClientRect().bottom<=e.getBoundingClientRect().top,!o||e.getBoundingClientRect().bottom<=o.getBoundingClientRect().top,[...e.querySelectorAll(".who-t")].map(x=>x.classList.contains("ok"))]');
    await p.open(league({ claims: { B: ok, C: { faDone: true } } }), 'mercato'); p.eq('sans offre', await seen(), [true, true, true, true, [false, true, true, false]]);
    await p.open(league({ claims: { B: ok }, ...bids(two(), true) }), 'mercato'); p.eq('avec mes offres validées', await seen(), [true, true, true, true, [true, true, false, false]]);
  },

  async 'OUV-07'(p) {
    const line = () => p.js('return[document.querySelector(".five-l")?.textContent??null,!!document.querySelector(".five")]'), NOC = { ...ROSTER, A: [...ROSTER.A.filter((x) => x[0] !== 'C'), 'G17', 'F17'] }, M = ['Il te manque 1 pivot pour ton 5 de départ.', false];
    await p.open(league({ season: true }), 'compo'); p.eq('Tactique, équipe complète : aucun rappel', await line(), [null, false]); p.ok('la règle en petit', await p.has('2 arrières, 2 ailiers et 1 pivot.')); await p.go(FA); p.eq('Free agency, équipe complète : aucun rappel', await line(), [null, false]);
    await p.open(league({ season: true, rosters: NOC }), FA); p.eq('Free agency, sans pivot', await line(), M); await p.go('compo'); p.eq('Tactique, sans pivot', await line(), M);
  },

  async 'OUV-08'(p) {
    const card = () => p.js('const e=document.querySelector(".five");return[e.querySelector("strong").textContent,e.querySelector("p").textContent,...[...e.querySelectorAll(".five-p")].map(b=>b.innerText.replace(/\\s+/g," "))]');
    await p.open(league({ rosters: { A: ['G1', 'G2', 'F1'] }, ...bids([offer('G17', 20), offer('C17', 5)]) }), 'mercato');
    p.eq('compteurs', await card(), ['Minimum à recruter : 4 arrières, 4 ailiers et 2 pivots', 'Il te manque encore 1 arrière, 3 ailiers et 1 pivot, en comptant tes offres en cours.', '2 / 4 Arrières +1 en offre', '1 / 4 Ailiers', '0 / 2 Pivots +1 en offre']);
    p.ok('visible en haut de page, sans défiler', await p.js('return document.querySelector(".five").getBoundingClientRect().bottom<=Math.min(innerHeight-160,document.querySelector(".fa-hero").getBoundingClientRect().top)')); await wait(450); /* fin de l'animation d'ouverture */ p.eq('dépassement', await p.over(), 0);
    await p.go('regles'); p.ok('dans les règles', await p.js('return document.getElementById("app").textContent.includes("Minimum par poste : 4 arrières, 4 ailiers et 2 pivots")'));
  },
  async 'OUV-09'(p) {
    const end = () => p.js('return ' + p.btn('Terminer ma free agency')), NOC = [...ROSTER.A.filter((x) => x[0] !== 'C'), 'G17', 'F17'];
    await p.open(league({ rosters: { A: NOC } }), 'mercato'); p.eq('10 joueurs sans pivot', await end(), false);
    await p.open(league({ rosters: { A: ROSTER.A } }), 'mercato'); p.eq('4, 4 et 2', await end(), true);
    const all = Object.fromEntries(['A', 'B', 'C', 'D'].map((k) => [k, { faDone: true }]));
    await p.open(league({ rosters: { ...ROSTER, A: NOC }, claims: all }), 'compo'); p.ok('compos fermées', await p.has('Les compos ouvrent quand'));
    await p.open(league({ rosters: ROSTER, claims: all }), 'compo'); p.eq('compos ouvertes', await p.js('return document.querySelectorAll(".slot-tap").length'), 5);
  },
  async 'OUV-10'(p) {
    const eight = ROSTER.A.filter((x) => x[0] !== 'C'); /* 8 joueurs à 10 M$ : reste 85 M$ ; les deux pivots libres les moins chers coûtent 5 M$ chacun */
    await p.open(league({ rosters: { A: eight }, ...bids([offer('G17', 80)]) }), 'mercato'); await p.click('Valider mes offres'); await p.toast('Il te manque encore 2 pivots : garde au moins 10 M$ pour les recruter'); p.eq('rien n\'est validé', (await p.bid()).validated, false);
    await p.amount(0, 75); await p.click('Valider mes offres'); await p.toast('Offres validées'); p.eq('validé', [(await p.bid()).validated, (await p.bid()).offers[0].a], [true, 75]);
  },
  async 'OUV-11'(p) {
    await p.open(league({ rosters: { A: [...ROSTER.A.filter((x) => x[0] !== 'C'), 'G17', 'F17'] }, ...ROUNDS }), 'mercato'); p.eq('terminer oui, couper non', await p.js('return[' + p.btn('Terminer ma free agency') + ',' + p.btn('Couper un joueur') + ']'), [true, false]);
  },
  async 'OUV-12'(p) {
    const stars = [offer('G17', 45), offer('F17', 45), offer('C9', 45)], l = (o) => league({ rosters: { A: ['G1', 'F1'] }, sal: 15, ...ROUNDS, ...bids(o) });
    await p.open(l(stars), 'mercato'); await p.click('Valider mes offres'); await p.toast('Il te manquera encore 5 joueurs sur 10 : garde au moins 5 M$ pour les recruter'); p.eq('rien n\'est validé', (await p.bid()).validated, false);
    await p.amount(0, 40); await p.click('Valider mes offres'); await p.toast('Offres validées'); p.eq('validé', (await p.bid()).validated, true);
  },

  async 'OFF-01'(p) {
    await p.open(league(), FA); await p.fill('input[aria-label="Offre pour Arrière Num20"]', 25); await p.offer('Arrière Num20'); await p.until('document.querySelectorAll(".fa-offers .fa-offer").length===1', 'mon offre');
    p.eq('offre enregistrée', (await p.bid()).offers.map((o) => [o.p, o.a, o.c]), [['G20', 25, 20]]); p.eq('argent restant', await p.left(), '140 M$');
  },
  async 'OFF-02'(p) { await p.open(league(), FA); await p.fill('input[aria-label="Offre pour Arrière Num20"]', 19); await p.offer('Arrière Num20'); await p.toast('Minimum : la cote (20 M$)'); p.eq('rien d\'enregistré', await p.bid(), null); },
  async 'OFF-03'(p) {
    await p.open(league(bids(two(), true)), FA); await p.click('Modifier'); await p.until(p.btn('Valider mes offres'), 'le bouton « Valider mes offres »');
    await p.amount(0, 30); await p.click('Valider mes offres'); await p.toast('Offres validées'); p.eq('montants et validation', await p.saved(), [[30, 30], true]);
  },
  async 'OFF-04'(p) { await p.open(league(bids(two())), FA); await p.amount(0, 25); await p.amount(1, 41); await p.click('Valider mes offres'); await p.toast('Offres validées'); p.eq('montants et validation', await p.saved(), [[25, 41], true]); },
  async 'OFF-05'(p) {
    await p.open(league(bids(two())), FA); await p.amount(0, 30); await p.js('window.scrollTo(0,1e6)'); await wait(1300); // la page a une courte animation d'ouverture
    p.eq('reste (165 − 30 − 30)', await p.left(), '105 M$'); p.ok('barre à l\'écran', await p.js('const r=document.querySelector(".offer-bar").getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight'));
  },
  async 'OFF-06'(p) { await p.open(league(bids(two())), FA); await p.amount(0, 160); await p.click('Valider mes offres'); await p.toast('Budget dépassé de 25 M$'); p.eq('rien d\'enregistré', await p.saved(), [[20, 30], false]); },
  async 'OFF-07'(p) {
    await p.open(league(bids(two())), FA); await p.amount(0, 33); await p.js('document.querySelectorAll(".fa-offer")[1].querySelector("button.link").click()'); await p.until('document.querySelectorAll(".fa-offer").length===1', 'une seule offre');
    await p.click('Valider mes offres'); await p.toast('Offres validées'); p.eq('montants et validation', await p.saved(), [[33], true]);
  },
  async 'OFF-08'(p) {
    await p.open(league(bids(two())), FA); await p.amount(0, 33); await p.offer('Arrière Num20'); await p.until('document.querySelectorAll(".fa-offer").length===3', 'trois offres');
    await p.click('Valider mes offres'); await p.toast('Offres validées'); p.eq('montants et validation', await p.saved(), [[33, 30, 20], true]);
  },
  async 'OFF-09'(p) { await p.open(league({ season: true, sal: 5, ...bids(two(), true) }), FA); await p.amount(1, 44); await p.click('Enregistrer'); await p.toast('Montants enregistrés'); p.eq('montants et validation', await p.saved(), [[20, 44], true]); },
  async 'OFF-10'(p) {
    const ids = ['G17', 'F17', 'G18', 'F18', 'C13', 'C17', 'C9']; await p.open(league({ season: true, sal: 5, ...bids(ids.map((id) => offer(id, cote(id))), true) }), FA);
    await p.offer('Arrière Num20'); await p.toast('Maximum 17 joueurs'); p.eq('toujours 7 offres', (await p.bid()).offers.length, 7);
  },
  async 'OFF-11'(p) {
    await p.open(league(), FA); const names = () => p.js('return[...document.querySelectorAll(".fa-pl input")].map(x=>x.getAttribute("aria-label").replace("Offre pour ",""))');
    await p.fill('input[aria-label="Chercher un joueur"]', 'ailier num07'); p.eq('recherche', await names(), ['Ailier Num07']); await p.fill('input[aria-label="Chercher un joueur"]', ''); await p.click('Pivots');
    p.ok('poste', (await names()).length === 20 && (await names()).every((x) => x.startsWith('Pivot')));
  },
  async 'OFF-12'(p) {
    await p.open(league({ claims: { B: { bidsOk: true, bidsAt: 5 } }, 'bids/uB': { team: 'B', validated: true, at: 5, offers: [offer('G19', 77)] } }), FA);
    p.ok('je vois que B a validé', await p.js('return[...document.querySelectorAll("#app .card")].some(c=>/Club B[\\s\\S]{0,40}validé/i.test(c.innerText)&&!/Club B\\s*Pas encore/i.test(c.innerText))')); p.ok('son montant est caché', !(await p.has('77 M$')));
  },
  async 'PRE-01'(p) {
    await p.open(league(), 'recap'); await p.js('window.PF=()=>document.getElementById("app").replaceChildren(vPreFA());PF()'); await p.fill('input[aria-label="Pré-offre pour Arrière Num20"]', 22); await p.offer('Arrière Num20'); await p.toast('Pré-offre enregistrée');
    p.eq('pré-offre', (await p.bid()).pre.map((o) => [o.p, o.a]), [['G20', 22]]);
  },
  async 'PRE-02'(p) {
    await p.open(league({ ['bids/' + ME]: { pre: two() } }), 'recap'); await p.js('document.getElementById("app").replaceChildren(vPreFA())'); await p.amount(0, 26); p.eq('argent restant', await p.left(), '109 M$');
    await p.click('Enregistrer'); await p.toast('Pré-offres enregistrées'); p.eq('montants', (await p.bid()).pre.map((o) => o.a), [26, 30]);
  },
  async 'PRE-03'(p) {
    await p.open(league({ ['bids/' + ME]: { pre: two() } }), FA); await p.click('Récupérer mes pré-offres'); await p.toast('2 pré-offres récupérées');
    const b = await p.bid(); p.eq('offres à valider', [b.offers.map((o) => o.a), b.validated, b.pre], [[20, 30], false, undefined]);
  },

  async 'ATT-01'(p) {
    const rival = (k, a) => ({ ['bids/u' + k]: { team: k, validated: true, at: 5, offers: [offer('G17', a)] } }), ok = { bidsOk: true, bidsAt: 5 };
    await p.open(league({ claims: { B: ok, C: ok, D: ok }, ...rival('B', 25), ...rival('C', 18), ...rival('D', 12), ...bids([offer('G17', 20)]) }), FA);
    await p.amount(0, 26); await p.click('Valider mes offres'); await p.untilDb((d) => d['mercato/r1'], 'l\'attribution'); const d = await p.db();
    p.eq('le joueur est à moi, au montant modifié', [d['players/G17'].owner, d['players/G17'].salary], ['A', 26]); p.eq('offres vidées', Object.keys(d).filter((k) => k.startsWith('bids/')), []);
  },

  async 'ATT-06'(p) {
    const rows = 'return[...document.querySelectorAll("dialog.rr .rr-p")].map(c=>[c.querySelector(".rr-h strong").textContent,...[...c.querySelectorAll(".rr-o")].map(o=>(o.classList.contains("ok")?"vert ":"rouge ")+o.querySelector("strong").textContent+" "+o.querySelector(".num").textContent)])';
    await p.open(league({ ...ROUNDS }), 'mercato'); await p.click('Voir le récapitulatif'); const l = await p.js(rows), [A, B, C] = ['A', 'B', 'C'].map((k) => club(k).n);
    p.eq('cartes', l.map((x) => x.slice(1)), [['vert ' + B + ' 30 M$', 'rouge ' + A + ' (toi) 30 M$', 'rouge ' + C + ' 12 M$'], ['vert ' + A + ' (toi) 20 M$'], ['vert ' + C + ' 40 M$']]);
    p.eq('raisons', await p.js('return[...document.querySelectorAll("dialog.rr .rr-o small")].slice(2).map(x=>x.textContent)'), ['Battu par une offre plus haute', 'Seule offre', 'Seule offre']);
    p.ok('vert et rouge différents', await p.js('const c=x=>getComputedStyle(document.querySelector(x)).backgroundColor;return c(".rr-o.ok .rr-i")!==c(".rr-o:not(.ok) .rr-i")')); p.eq('dépassement', await p.over(), 0);
  },
  async 'ATT-07'(p) {
    const why = () => p.js('return[...document.querySelectorAll("dialog.rr .rr-p")][0].innerText.match(/Égalité[^\\n]*/g)');
    await p.open(league({ ...ROUNDS }), 'mercato'); await p.click('Voir le récapitulatif'); const l = await why();
    p.eq('deux heures affichées', l.map((x) => /^Égalité : offre faite le 5 janv\. à \d\d:0[59](, la première)?$/.test(x)), [true, true]); p.eq('la première', l.map((x) => x.includes('la première')), [true, false]);
    await p.click('Tour 1', 'dialog.rr'); p.eq('ancien tour, heure inconnue', await why(), ['Égalité : première offre arrivée', 'Égalité : offre arrivée après']);
  },
  async 'ATT-08'(p) {
    const n = () => p.js('return document.querySelectorAll("dialog.rr .rr-p").length');
    await p.open(league({ season: true, ...ROUNDS }), 'mercato'); await p.click('Voir le récapitulatif'); p.eq('dernier tour', await n(), 3);
    await p.click('Mes offres', 'dialog.rr'); p.eq('mes offres', await n(), 2); await p.click('Tour 1', 'dialog.rr'); p.eq('tour 1, mes offres', await n(), 1);
    await p.click('✕', 'dialog.rr'); await p.go(FA); p.ok('aussi dans « Couper / offrir un contrat »', await p.has('Voir le récapitulatif'));
  },

  async 'EFF-01'(p) {
    await p.open(league({ season: true }), FA); await p.click('Couper un joueur'); await p.cut('Arrière Num04'); await p.click('Oui, couper'); await p.toast('20 M$ récupérés'); await p.until('document.querySelectorAll(".fa-kpi b")[1].textContent==="9 / 17"', '9 joueurs dans l\'effectif');
    p.eq('10 joueurs à 10 M$ : 65 + sa cote de 20', await p.js('return[...document.querySelectorAll(".fa-kpi b")].slice(0,2).map(x=>x.textContent)'), ['85 M$', '9 / 17']);
  },
  async 'EFF-06'(p) {
    const left = () => p.js('return document.querySelector(".fa-kpi b").textContent'), cut = async (name, txt) => { await p.open(league({ season: true, sal: 16.5 }), FA); p.eq('au plafond', await left(), '0 M$'); await p.click('Couper un joueur'); await p.cut(name); p.ok('annonce : ' + txt, await p.has(txt)); await p.click('Oui, couper'); await p.untilDb((d) => d['claims/' + ME].sales?.length === 1, 'la coupe'); await wait(300); };
    await cut('Arrière Num04', 'Tu récupères sa cote actuelle, 20 M$ (acheté 16.5 M$)'); p.eq('cote en hausse', await left(), '20 M$');
    await cut('Arrière Num01', 'Tu récupères sa cote actuelle, 5 M$ (acheté 16.5 M$)'); p.eq('cote en baisse', await left(), '5 M$');
    await p.open(league({ season: true, claims: { A: { sales: [{ p: 'G20', s: 1, c: 4, done: true, at: 1 }] } } }), 'scouting'); p.ok('Scouting explique l\'écart', await p.has('Salaires 100 M$ − 3 M$ gagnés en coupant des joueurs'));
  },
  async 'EFF-07'(p) {
    const old = (k) => ({ A: { sales: ['G18', 'G19', 'G20'].slice(0, k).map((x) => ({ p: x, s: 1, c: 1, done: true, at: 1 })) } });
    await p.open(league({ season: true, claims: old(2) }), FA); await p.click('Couper un joueur'); p.ok('il en reste 1', await p.has('Coupes restantes cette saison : 1 sur 3.')); await p.cut('Arrière Num04'); await p.click('Oui, couper');
    await p.until('document.querySelector(".cut-left")?.textContent==="Tu as utilisé tes 3 coupes de la saison."', 'le message de fin'); p.eq('plus aucun bouton Couper', await p.js('return[...document.querySelectorAll("button")].filter(b=>b.textContent==="Couper").length'), 0);
  },
  async 'EFF-02'(p) { await p.open(league({ season: true }), FA); await p.click('Couper un joueur'); await p.cut('Arrière Num04'); await wait(300); const d = await p.db(); p.eq('rien n\'a changé', [d['players/G4'].owner, d['claims/' + ME].sales], ['A', undefined]); },
  async 'EFF-03'(p) {
    await p.open(league({ rosters: ROSTER }), FA); await p.click('Terminer ma free agency'); await p.untilDb((d) => d['claims/' + ME].faDone, 'la fin de ma free agency');
    await p.until(p.btn('Reprendre ma free agency'), 'le bouton pour la reprendre'); await p.click('Reprendre ma free agency'); await p.untilDb((d) => !d['claims/' + ME].faDone, 'la reprise');
  },
  async 'EFF-04'(p) { await p.open(league({ rosters: { A: ROSTER.A.slice(0, 9) } }), FA); p.ok('message', await p.has('Encore 1 au minimum')); p.eq('bouton absent', await p.js('return ' + p.btn('Terminer ma free agency')), false); },
  async 'EFF-05'(p) {
    await p.open(league({ season: true }), 'mercato:indesirables'); await p.click('Signaler'); await p.untilDb((d) => d['claims/' + ME].unw?.length === 1, 'le signalement'); await p.until(p.btn('Retirer'), 'le bouton « Retirer »');
    await p.click('Retirer'); await p.untilDb((d) => d['claims/' + ME].unw?.length === 0, 'le retrait');
  },

  async 'TRD-01'(p) {
    await p.open(league({ season: true }), TR); await p.pick(0, 'Arrière Num01'); await p.pick(1, 'Arrière Num05'); await p.click('Envoyer la proposition'); await p.toast('Proposition envoyée');
    p.eq('proposition', (await p.db())['trades/' + ME].list.map((x) => [x.to, x.give, x.get]), [['B', ['G1'], ['G5']]]);
  },
  async 'TRD-02'(p) {
    await p.open(league({ season: true, sal: 16.5, 'players/G5': { owner: 'B', salary: 30 } }), TR); await p.pick(0, 'Arrière Num01'); await p.pick(1, 'Arrière Num05');
    p.eq('envoi bloqué, avec la raison', await p.js('return[[...document.querySelectorAll("button")].find(b=>b.textContent==="Envoyer la proposition").disabled,document.querySelector(".tr-msg").classList.contains("bad"),document.querySelector(".tr-msg").textContent.includes("peut recevoir 25,6 M$ au plus")]'), [true, true, true]);
  },
  async 'TRD-05'(p) {
    const ok = () => p.js('return![...document.querySelectorAll("button")].find(b=>b.textContent==="Envoyer la proposition").disabled');
    await p.open(league({ season: true, 'players/G5': { owner: 'B', salary: 40 } }), TR); await p.pick(0, 'Arrière Num01'); await p.pick(1, 'Arrière Num05'); p.eq('10 contre 40 M$, sous le cap', await ok(), true);
    await p.open(league({ season: true, sal: 16.5, 'players/G5': { owner: 'B', salary: 25.5 } }), TR); await p.pick(0, 'Arrière Num01'); await p.pick(1, 'Arrière Num05'); p.eq('16,5 contre 25,5 M$, au-dessus du cap', await ok(), true); p.ok('pas encore de luxury tax', !(await p.has('passerait en luxury tax')));
  },
  async 'TRD-06'(p) {
    await p.open(league({ season: true }), TR); await p.pick(0, 'Arrière Num01'); await p.pick(0, 'Arrière Num02'); await p.pick(1, 'Arrière Num05');
    p.eq('bloqué, avec la raison', await p.js('return[[...document.querySelectorAll("button")].find(b=>b.textContent==="Envoyer la proposition").disabled,/passerait sous 10 joueurs/.test(document.querySelector(".tr-msg").textContent)]'), [true, true]);
  },
  async 'TRD-03'(p) {
    await p.open(league({ season: true, 'trades/uB': { team: 'B', list: [{ id: 'x1', to: 'A', give: ['G5'], get: ['G1'], t: Date.now() }] } }), TR); await p.click('Accepter l\'échange');
    await p.untilDb((d) => d['players/G5'].owner === 'A' && d['players/G1'].owner === 'B', 'le changement d\'équipe');
  },
  async 'TRD-04'(p) {
    await p.open(league({ season: true, ['trades/' + ME]: { team: 'A', list: [{ id: 'x1', to: 'B', give: ['G1'], get: ['G5'], t: Date.now() }] } }), TR); await p.click('Retirer'); await p.toast('Proposition retirée');
    p.eq('plus de proposition', (await p.db())['trades/' + ME].list, []);
  },

  async 'TAC-01'(p) { await p.open(league({ season: true }), 'compo'); await p.five(); await p.click('Valider ma tactique'); p.eq('titulaires', await p.compo('st'), FIVE); await p.reload('compo'); p.eq('après rechargement', await p.starters(), FIVE); },
  async 'TAC-02'(p) { await p.open(league({ season: true }), 'compo'); await p.five(['G1', 'G2', 'F1', 'F2', '']); await p.click('Valider ma tactique'); await p.toast('Choisis tes 5 titulaires'); p.eq('rien d\'enregistré', (await p.db())['compos/' + ME], undefined); },
  async 'TAC-03'(p) {
    await p.open(league({ season: true, ...tactic() }), 'compo'); await p.five(['G3', 'G2', 'F1', 'F2', 'C1']); await p.until('!document.querySelector(".tac-bar").classList.contains("calm")', 'la barre du bas');
    await p.click('Valider', '.save-float'); await wait(300); p.eq('titulaires', await p.compo('st'), ['G3', 'G2', 'F1', 'F2', 'C1']);
  },
  async 'TAC-04'(p) { await p.open(league({ season: true, ...tactic() }), 'compo'); await p.five(['G3', 'G2', 'F1', 'F2', 'C1']); await p.until('!document.querySelector(".tac-bar").classList.contains("calm")', 'la barre du bas'); await p.click('Annuler', '.save-float'); await wait(300); p.eq('titulaires à l\'écran', await p.starters(), FIVE); p.eq('titulaires enregistrés', await p.compo('st'), FIVE); },
  async 'TAC-05'(p) { await p.open(league({ season: true }), 'compo'); await p.five(); await p.js('const s=document.querySelector("select[aria-label=Bonus]"),b=[...document.querySelectorAll(".bcard")][1];b.click()'); await p.click('Valider ma tactique'); p.ok('bonus de la ligue', ['Wilt Chamberlain', 'Euro Step'].includes(await p.compo('bonus'))); },
  async 'TAC-06'(p) {
    await p.open(league({ season: true }), 'compo'); await p.five(); await p.js('document.querySelector(".ss-add").click()'); await p.choose('.ss-card:not([hidden]) select[aria-label="Titulaire concerné"]', 'G1');
    await p.click('Valider ma tactique'); await p.toast('Remplacement 1 à compléter'); p.eq('rien d\'enregistré', (await p.db())['compos/' + ME], undefined);
  },
  async 'TAC-07'(p) { await p.open(league({ season: true, rosters: { ...ROSTER, A: ROSTER.A.slice(0, 7) } }), 'compo'); p.ok('message', await p.has('Tu n\'as pas le nombre de joueurs requis')); p.eq('aucun titulaire à choisir', await p.js('return document.querySelectorAll(".court select").length'), 0); },
  async 'TAC-08'(p) {
    const d = new Date(Date.now() - 7 * 864e5); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); const l = league({ season: true }); l['league/config'].start = d.toISOString().slice(0, 10); // journées 1 et 2 passées
    await p.open(l, 'compo'); p.ok('journée proposée : 3 ou plus', await p.js('return Number(document.querySelector(".th-j b").textContent)>=3'));
  },

  async 'TAC-13'(p) {
    await p.open(league({ season: true }), 'compo'); const cd = () => p.js('return document.querySelector(".th-cd p").textContent'), a = await cd();
    p.ok('temps restant et heure : ' + a, /^Commence dans \d+ j \d+ h \d+ minmardi 6 janvier à 01:00/.test(a));
    p.eq('sans cadre ni fond', await p.js('const c=getComputedStyle(document.querySelector(".th-cd"));return[c.borderTopWidth,c.backgroundColor]'), ['0px', 'rgba(0, 0, 0, 0)']);
    p.ok('au-dessus de l\'adversaire', await p.js('return document.querySelector(".th-cd").getBoundingClientRect().bottom<=document.querySelector(".th-opp").getBoundingClientRect().top')); p.eq('dépassement', await p.over(), 0);
    const l = league({ season: true }); l['league/config'].start = '2026-01-05'; await p.open(l, 'compo'); p.ok('commencée', /^La journée a commencé .+ à \d\d:\d\d.*Plus personne ne peut changer sa tactique\.$/.test(await cd())); p.eq('plus de bandeau', await p.js('return document.querySelector(".tac-bar").hidden'), true);
  },
  async 'TAC-14'(p) {
    await p.open(league({ season: true, ...tactic() }), 'compo');
    for (const g of ['G3', 'G4']) { await p.five([g, 'G2', 'F1', 'F2', 'C1']); await p.until('!document.querySelector(".tac-bar").classList.contains("calm")', 'la barre du bas'); await p.click('Valider', '.save-float'); await wait(300); p.eq('enregistrée avec ' + g, (await p.compo('st'))[0], g); await p.until('document.querySelector(".th-cd-t").textContent.includes("Tu peux encore changer ta tactique jusque-là")', 'le message « tu peux encore la changer »'); }
  },

  async 'TAC-15'(p) {
    for (const [z, d, t, due] of [['America/New_York', 'lundi 5 janvier à 19:00', [['13:00', false], ['20:00', false], ['19:00', false]], '2 h'], ['Asia/Tokyo', 'mardi 6 janvier à 09:00', [['03:00', true], ['10:00', true], ['08:00', true]], '16 h'], ['Europe/Paris', 'mardi 6 janvier à 01:00', [['19:00', false], ['02:00', true], ['00:00', true]], '8 h']]) {
      await p.tz(z); await p.open(league({ season: true }), 'compo'); p.ok('Tactique à ' + z, (await p.js('return document.querySelector(".th-cd-w").textContent')).startsWith(d)); p.eq('aucun pays cité', await p.has('heure française'), false);
      p.eq('matchs à ' + z, await p.js('return[tipoff("2026-12-31","1:00p"),tipoff("2026-12-31","8:00p"),tipoff("2027-03-20","7:00p")].map(x=>[x.time,x.next])'), t);
      await p.go(FA); p.ok('attribution des offres à ' + z, await p.has('Attribution à ' + due));
    }
  },

  async 'TAC-16'(p) {
    const bar = () => p.js('const e=document.querySelector(".tac-bar"),r=e.getBoundingClientRect();return[e.querySelector("b").textContent,[...e.querySelectorAll("button")].map(b=>b.textContent),r.height>0&&r.top>=0&&r.bottom<=innerHeight]');
    await p.open(league({ season: true }), 'compo'); await p.five(['G1', 'G2', 'F1', 'F2', '']); await p.until('document.querySelector(".tac-bar b").textContent==="4 / 5"', 'le compte des titulaires'); p.eq('à faire', await bar(), ['4 / 5', ['Valider ma tactique'], true]);
    await p.js('scrollTo(0,document.body.scrollHeight)'); await wait(100); p.eq('toujours là en bas de page', (await bar())[2], true); await p.five(); await p.click('Valider ma tactique', '.tac-bar'); await p.until('document.querySelector(".tac-bar b").textContent==="Validée ✓"', 'la validation'); p.eq('validée', await bar(), ['Validée ✓', [], true]);
    await p.five(['G3', 'G2', 'F1', 'F2', 'C1']); await p.until('!document.querySelector(".tac-bar").classList.contains("calm")', 'la modification'); p.eq('modifiée', await bar(), ['Modifiée', ['Annuler', 'Valider'], true]); p.eq('dépassement', await p.over(), 0);
  },

  async 'TAC-10'(p) {
    await p.open(league({ season: true }), 'compo'); await p.js('document.querySelector(".slot-tap").click()'); await p.until('document.querySelector("dialog.pick")?.open', 'le panneau');
    p.eq('joueurs du poste', await p.js('return[...document.querySelectorAll("dialog.pick .pk-row strong")].map(x=>x.textContent.split(" ")[0])'), ['Arrière', 'Arrière', 'Arrière', 'Arrière']); p.eq('dépassement', await p.over(), 0);
    for (const x of ['Arrière Num02', 'Arrière Num01', 'Ailier Num03', 'Ailier Num01', 'Pivot Num02']) await p.row(x);
    await p.until('!document.querySelector("dialog.pick")', 'la fermeture du panneau'); p.eq('mon cinq', await p.starters(), ['G2', 'G1', 'F3', 'F1', 'C2']);
    await p.click('Valider ma tactique'); p.eq('enregistré', await p.compo('st'), ['G2', 'G1', 'F3', 'F1', 'C2']);
  },
  async 'TAC-11'(p) { await p.open(league({ season: true, ...tactic() }), 'compo'); await p.js('document.querySelector(".slot-tap").click()'); await p.row('Arrière Num02'); await p.until('!document.querySelector("dialog.pick")', 'la fermeture du panneau'); p.eq('places échangées', await p.starters(), ['G2', 'G1', 'F1', 'F2', 'C1']); },
  async 'TAC-12'(p) {
    const native = () => p.js('return[...document.querySelectorAll("#app select")].filter(x=>x.offsetParent).map(x=>x.getAttribute("aria-label"))');
    await p.open(league({ season: true, ...tactic() }), 'compo'); await p.js('document.querySelector(".ss-add").click();[...document.querySelectorAll(".bcard")].slice(1).forEach(b=>b.click())'); p.eq('listes du téléphone', await native(), []);
    const pk = async (t, name) => { await p.js('[...document.querySelectorAll(".pk-btn")].find(b=>b.offsetParent&&b.getAttribute("aria-label").startsWith(' + Q(t) + ')).click()'); await p.row(name); await p.until('!document.querySelector("dialog.pick")', 'la fermeture du panneau'); };
    await pk('Titulaire concerné', 'Arrière Num01'); await pk('Remplaçant', 'Arrière Num03'); await p.fill('.ss-card:not([hidden]) input', 15); await p.click('Valider', '.save-float');
    p.eq('remplacement enregistré', await p.compo('subs'), [{ o: 'G1', s: 'pts', v: 15, i: 'G3' }]);
    await p.js('document.querySelector(".slot-g.multi button").click()'); await p.row('LAL vs DAL'); await p.until('!document.querySelector("dialog.pick")', 'la fermeture du panneau'); await p.click('Valider', '.save-float');
    p.eq('match choisi (le deuxième)', (await p.compo('choice')).G1, '2099-01-07'); p.eq('listes du téléphone, à la fin', await native(), []);
  },

  async 'CAL-07'(p) { await p.open(played(), 'resultats'); await p.untilDb((d) => d['journees/j1'].res?.A, 'le calcul de la journée'); p.eq('5 titulaires à 20 points', (await p.db())['journees/j1'].res.A.total, 100); await p.go('resultats'); p.ok('score à l\'écran', await p.js('return[...document.querySelectorAll(".res-match")].some(m=>/Club A/i.test(m.innerText)&&/\\b100\\b/.test(m.innerText))')); },
  async 'CAL-08'(p) { for (const [sal, want] of [[17, [100, false]], [20.5, [90, true]]]) { await p.open(played(sal), 'resultats'); await p.untilDb((d) => d['journees/j1'].res?.A, 'le calcul de la journée'); const r = (await p.db())['journees/j1'].res; p.eq(sal * 10 + ' M$ de salaires', [r.A.total, !!r.A.lux], want); } },
  async 'CAL-10'(p) {
    const line = () => p.js('const e=document.querySelector(".fa-hero .lux-line");return[e.textContent.replace(/\u00a0/g," "),e.classList.contains("on")]'), info = ['Luxury taxAu-dessus de 200 M$ de salaires : −10 pts à chaque match.', false];
    await p.open(league(), 'mercato'); p.eq('première free agency', await line(), info); await p.open(league({ season: true }), 'mercato'); p.eq('en saison', await line(), info); await wait(450); p.eq('dépassement', await p.over(), 0);
    await p.open(league({ season: true, sal: 20.5 }), 'mercato'); p.eq('à 205 M$', await line(), ['Luxury taxTu dépasses 200 M$ : −10 pts à chaque match.', true]);
  },
  async 'CLA-01'(p) {
    await p.open(played(), 'classement'); await p.untilDb((d) => d['journees/j1'].res?.A, 'le calcul de la journée'); await wait(300); await p.go('classement');
    p.ok('A est premier avec 1 victoire', await p.js('const l=document.querySelector(".lb-list li").innerText;return /Club A/i.test(l)&&/1 V . 0 D/.test(l)'));
  },
  async 'REG-02'(p) {
    await p.open(league({ season: true }), 'regles'); const t = await p.js('return document.querySelector(".rules").textContent'); p.eq('ni site ni application', t.match(/\bsites?\b|\bapplis?\b|\bapplications?\b|\bNBA\b/gi), null);
    for (const x of ['Luxury tax : 200 M$', '3 joueurs au maximum par saison', 'divisée par 2 toutes les 2 semaines', '1er choix15 M$', '2 à 412 M$', 'le double + 0,25 M$']) p.ok(x, t.includes(x)); await wait(450); p.eq('dépassement', await p.over(), 0);
  },
  async 'REG-01'(p) {
    await p.open(league({ season: true }), 'regles'); p.ok('budget', await p.has('165 M$')); p.eq('bonus', await p.js('return document.querySelectorAll(".rules .bcard").length'), 10);
    await p.js('document.querySelector(".rules .bgrid").scrollIntoView()'); await p.until('[...document.querySelectorAll(".rules .bcard img")].length>=10&&[...document.querySelectorAll(".rules .bcard img")].every(i=>i.complete&&i.naturalWidth>0)', 'les 10 logos');
  },
};
const FIVE = ['G1', 'G2', 'F1', 'F2', 'C1'];
const tactic = () => ({ ['compos/' + ME]: { team: 'A', j: { 1: { st: FIVE, bench: [], subs: [], choice: {}, bonus: '', bp: '', free: true, at: 1 } } } });
/** Journée 1 jouée : 20 points par joueur chez A, 10 chez les autres ; stats prêtes à être calculées. */
function played(sal = 10) { const stats = {}; for (const [k, ids] of Object.entries(ROSTER)) for (const id of ids) stats[id] = { played: true, pts: k === 'A' ? 20 : 10 }; const l = league({ season: true, sal: 10, 'journees/j1': { stats, autoAt: Date.now() } }); for (const id of ROSTER.A) l['players/' + id].salary = sal; return l; }

/* ---------- Navigateur ---------- */
const BROWSER = [process.env.PARQUET_BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => p && fs.existsSync(p));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
const FAKE = { '/players.json': Q(PLAYERS), '/season.json': '{}', '/schedule.json': Q({ '2099-01-05': [['LAL', 'BOS']], '2099-01-07': [['DAL', 'LAL']] }) };
/** Petit serveur local ; fake : joueurs et calendrier fictifs à la place des fichiers du jour. */
const serve = (fake) => new Promise((ok) => { const s = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]); if (fake && FAKE[u]) { r.writeHead(200, { 'Content-Type': TYPES['.json'] }); return r.end(FAKE[u]); }
  const f = path.join(__dirname, u === '/' ? '/index.html' : u); if (!f.startsWith(__dirname) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0, '127.0.0.1', () => ok(s)); });

/** Lance les tests d'écran ; renvoie [{ id, ok, detail }]. */
async function run(filter = [], workers = 4) {
  if (!BROWSER) throw new Error('Edge ou Chrome introuvable (indiquer son chemin dans PARQUET_BROWSER)');
  const fake = await serve(true), real = await serve(false), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'parquet-test-'));
  const proc = spawn(BROWSER, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + dir, '--no-first-run', '--no-default-browser-check', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--window-size=390,844', 'about:blank'], { stdio: 'ignore' });
  let ws; const results = [];
  try {
    const pf = path.join(dir, 'DevToolsActivePort'); for (let i = 0; i < 150 && !(fs.existsSync(pf) && fs.readFileSync(pf, 'utf8').includes('\n')); i++) await wait(100);
    const [port, wsPath] = fs.readFileSync(pf, 'utf8').split('\n'); ws = new WebSocket('ws://127.0.0.1:' + port + wsPath.trim()); await new Promise((r, k) => { ws.onopen = r; ws.onerror = k; });
    let n = 0; const pend = new Map(), errs = new Map();
    ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { pend.get(d.id)?.(d); pend.delete(d.id); } else if (d.method === 'Runtime.exceptionThrown') errs.get(d.sessionId)?.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); };
    const cmd = (method, params = {}, sessionId) => new Promise((r) => { pend.set(++n, r); ws.send(Q({ id: n, method, params, sessionId })); });
    const todo = Object.keys(T).filter((id) => !filter.length || filter.some((f) => id.startsWith(f)));
    const one = async (id) => {
      const bad = [], ctx = (await cmd('Target.createBrowserContext')).result.browserContextId; // une fenêtre privée par test : aucun test n'en gêne un autre
      try {
        const { targetId } = (await cmd('Target.createTarget', { url: 'about:blank', browserContextId: ctx })).result, sid = (await cmd('Target.attachToTarget', { targetId, flatten: true })).result.sessionId, errors = []; errs.set(sid, errors);
        const c = (m, p) => cmd(m, p, sid); await c('Runtime.enable'); await c('Page.enable'); await c('Emulation.setFocusEmulationEnabled', { enabled: true }); await c('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
        const js = async (x) => { const r = (await c('Runtime.evaluate', { expression: '(async()=>{' + x + '})()', awaitPromise: true, returnByValue: true })).result; if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description?.split('\n')[0] || r.exceptionDetails.text); return r.result.value; };
        const until = async (cond, what, ms = 8000) => { for (const t = Date.now(); Date.now() - t < ms;) { if (await js('return !!(' + cond + ')').catch(() => false)) return; await wait(50); } throw new Error('Jamais vu : ' + what); };
        const p = {
          js, until, eq: (name, got, want) => { if (Q(got) !== Q(want)) bad.push(name + ' : obtenu ' + Q(got) + ', attendu ' + Q(want)); }, ok: (name, v) => { if (!v) bad.push(name); },
          async open(db, tab = 'recap', { real: r = false } = {}) {
            const url = 'http://localhost:' + (r ? real : fake).address().port + '/index.html', s = (await c('Page.addScriptToEvaluateOnNewDocument', { source: 'if(location.hostname==="localhost"){localStorage.clear();localStorage.setItem("parquet-demo",' + Q(Q(db)) + ')}' })).result.identifier;
            await c('Page.navigate', { url }); await until('document.readyState==="complete"&&document.getElementById("app")?.innerText.length>40&&!/Chargement de la ligue/.test(document.body.innerText)', 'le site'); await c('Page.removeScriptToEvaluateOnNewDocument', { identifier: s }); await wait(250); if (tab) await p.go(tab);
          },
          go: async (t) => { await js('go(' + Q(t) + ')'); await wait(250); }, // laisse passer un éventuel rafraîchissement
          tz: (z) => c('Emulation.setTimezoneOverride', { timezoneId: z }),
          reload: async (t) => { await wait(100); await c('Page.reload'); await wait(300); await until('document.getElementById("app")?.innerText.length>40&&!/Chargement de la ligue/.test(document.body.innerText)', 'le site rechargé'); await wait(250); if (t) await p.go(t); },
          db: () => js('return JSON.parse(localStorage.getItem("parquet-demo"))'), bid: async () => (await p.db())['bids/' + ME] ?? null, saved: async () => { const b = await p.bid(); return [b.offers.map((o) => o.a), !!b.validated]; },
          untilDb: async (f, what) => { for (const t = Date.now(); Date.now() - t < 8000;) { if (f(await p.db())) return; await wait(50); } throw new Error('Jamais enregistré : ' + what); },
          btn: (t, root = '#app') => '[...document.querySelectorAll(' + Q(root + ' button') + ')].some(b=>b.offsetParent&&b.textContent.trim()===' + Q(t) + ')',
          click: async (t, root = '#app') => { await until(p.btn(t, root), 'le bouton « ' + t + ' »'); await js('[...document.querySelectorAll(' + Q(root + ' button') + ')].find(b=>b.offsetParent&&b.textContent.trim()===' + Q(t) + ').click()'); await wait(60); },
          fill: async (sel, v) => { await until('document.querySelector(' + Q(sel) + ')', 'le champ ' + sel); await js('const x=document.querySelector(' + Q(sel) + ');x.focus();x.value=' + Q(String(v)) + ';x.dispatchEvent(new Event("input",{bubbles:true}));x.blur()'); },
          choose: (sel, v) => js('const x=document.querySelector(' + Q(sel) + ');x.value=' + Q(v) + ';x.dispatchEvent(new Event("change",{bubbles:true}))'),
          amount: (i, v) => js('const x=document.querySelectorAll(".fa-offer input")[' + i + '];x.focus();x.value=' + v + ';x.dispatchEvent(new Event("input",{bubbles:true}));x.blur()'),
          offer: async (name) => { await js('[...document.querySelectorAll(".fa-pl")].find(c=>c.innerText.includes(' + Q(name) + ')).querySelector("button.pri").click()'); await wait(60); },
          cut: (name) => js('[...document.querySelectorAll("#app .line")].find(c=>c.innerText.includes(' + Q(name) + ')).querySelector("button.link.small").click()'),
          pick: (col, name) => js('[...document.querySelectorAll(".tr-col")[' + col + '].querySelectorAll(".tr-row")].find(c=>c.innerText.includes(' + Q(name) + ')).click()'),
          five: async (ids = FIVE) => { for (let i = 0; i < 5; i++) await js('const x=document.querySelectorAll(".court .slot>select")[' + i + '];x.value=' + Q(ids[i]) + ';x.dispatchEvent(new Event("change",{bubbles:true}))'); await wait(80); },
          row: async (name) => { const c = '[...document.querySelectorAll("dialog.pick .pk-row")].find(b=>b.innerText.includes(' + Q(name) + '))'; await until(c, 'le choix « ' + name + ' »'); await js(c + '.click()'); await wait(60); },
          starters: () => js('return[...document.querySelectorAll(".court .slot>select")].map(x=>x.value)'), compo: async (k) => { await wait(150); return (await p.db())['compos/' + ME]?.j?.[1]?.[k]; },
          toast: (t) => until('document.querySelector(".msg")?.innerText.includes(' + Q(t) + ')', 'le message « ' + t + ' »', 4000), has: (t) => js('return document.body.innerText.includes(' + Q(t) + ')'),
          left: () => js('return document.querySelector(".offer-bar b")?.textContent'), over: () => js('return Math.max(0,document.documentElement.scrollWidth-document.documentElement.clientWidth)'),
        };
        try { await T[id](p); } catch (e) { bad.push(e.message); }
        if (errors.length) bad.push('erreur dans la page : ' + errors[0].split('\n').slice(0, 2).join(' '));
      } finally { await cmd('Target.disposeBrowserContext', { browserContextId: ctx }); }
      return { id, ok: !bad.length, detail: bad.join(' ; ') };
    };
    await Promise.all(Array.from({ length: workers }, async () => { while (todo.length) results.push(await one(todo.shift())); }));
  } finally {
    try { ws?.close(); } catch (e) {} proc.kill(); for (const s of [fake, real]) { s.close(); s.closeAllConnections?.(); }
    await wait(400); try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch (e) {}
  }
  return results.sort((a, b) => Object.keys(T).indexOf(a.id) - Object.keys(T).indexOf(b.id));
}
module.exports = { run, ids: Object.keys(T) };
if (require.main === module) run(process.argv.slice(2)).then((r) => { for (const x of r) console.log((x.ok ? 'OK     ' : 'ÉCHEC  ') + x.id + (x.ok ? '' : ' — ' + x.detail)); process.exit(r.length && r.every((x) => x.ok) ? 0 : 1); }).catch((e) => { console.error('ÉCHEC  ' + e.message); process.exit(1); });
