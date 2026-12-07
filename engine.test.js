// @ts-check
/**
 * Parquet — tests automatiques du moteur de calcul.
 * Lancement : ouvrir tests.html (navigateur) ; plus tard avec Node : `node engine.test.js`.
 */
(function () {
  const C = typeof window !== 'undefined' ? /** @type {any} */ (window).PARQUET_CONFIG : require('./config.js');
  const E = typeof window !== 'undefined' ? /** @type {any} */ (window).ParquetEngine : require('./engine.js')(C);
  /** @type {{name: string, ok: boolean, detail: string}[]} */ const results = [];
  /** @param {string} name @param {any} got @param {any} want */
  const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); results.push({ name, ok, detail: ok ? String(got) : 'obtenu ' + JSON.stringify(got) + ', attendu ' + JSON.stringify(want) }); };
  const all = () => 'GFC';

  // ---------- Barème ----------
  eq('Exemple du règlement : 28 pts, 12 reb, 6 pertes = 27', E.score({ pts: 28, reb: 12, tov: 6 }), 27);
  eq('Détail : 28 pts, 12 reb, 6 pertes', E.breakdown({ pts: 28, reb: 12, tov: 6 }), [['28 pts', 28], ['12 reb', 2], ['6 pertes', -3]]);
  {
    const st = { pts: 36, reb: 7, ast: 7, tov: 5, fgm: 13, fga: 34, tp: 5, stl: 3 };
    eq('Détail : la somme du détail = le score', E.breakdown(st).reduce((s, x) => s + x[1], 0), E.score(st));
  }
  eq('Triple-double 10/10/10 = 10 + 2 + 3 + 5 = 20', E.score({ pts: 10, reb: 10, ast: 10 }), 20);
  eq('Seul le palier le plus haut compte : 31 reb = +15', E.score({ reb: 31 }), 15);
  eq('Paliers passes : 15 pd = +6', E.score({ ast: 15 }), 6);
  eq('Paliers contres / interceptions : 5 ctr + 3 int = 6 + 2', E.score({ blk: 5, stl: 3 }), 8);
  eq('Paliers 3 points : 8 paniers = +5', E.score({ tp: 8 }), 5);
  eq('Malus adresse : 12 pts à 3/13 = 12 − 5 = 7', E.score({ pts: 12, fgm: 3, fga: 13 }), 7);
  eq('Pas de malus adresse sous 12 tirs : 3/11', E.score({ pts: 8, fgm: 3, fga: 11 }), 8);
  eq('Exactement 35 % : pas de malus (7/20)', E.score({ pts: 16, fgm: 7, fga: 20 }), 16);
  eq('8 pertes = −10 (pas de cumul avec −3)', E.score({ pts: 20, tov: 8 }), 10);
  eq('Exclusion = −10', E.score({ pts: 20, ex: true }), 10);
  eq('Clutch = +10', E.score({ pts: 20, cl: true }), 30);
  eq('Détail : clutch', E.breakdown({ pts: 2, cl: true }), [['2 pts', 2], ['clutch', 10]]);
  eq('Dončić 17 nov. : 36 pts, 7 reb, 7 pd, 5 pertes, 13/34 = 33', E.score({ pts: 36, reb: 7, ast: 7, tov: 5, fgm: 13, fga: 34 }), 33);

  // ---------- Cotes ----------
  eq('Cote plafonnée à 40 M$ (score moyen 37,2)', E.coteFrom(37.2), 40);
  eq('Cote 0,032 × 29² = 27 M$', E.coteFrom(29), 27);
  eq('Cote minimum 1 M$', E.coteFrom(0), 1);
  eq('Rookie choix n° 1 = 12 M$', E.rookieCote(1), 12);
  eq('Rookie choix n° 25 = 2 M$', E.rookieCote(25), 2);
  eq('Rookie non drafté = 1 M$', E.rookieCote(0), 1);
  const now = Date.parse('2026-11-25T12:00:00');
  eq('Blessé 3,7 semaines sur 5 : 27 → 7 M$', E.effCote(27, { s: 'Out', d: '2026-12-21' }, now, 5), 7);
  eq('Blessé plus longtemps que la saison : 1 M$', E.effCote(40, { s: 'Out', d: '2027-01-15' }, now, 5), 1);
  eq('Date de retour passée : cote normale', E.effCote(27, { s: 'Out', d: '2026-11-20' }, now, 5), 27);

  // ---------- Postes ----------
  const pos = /** @type {Record<string,string>} */ ({ g1: 'G', g2: 'G', g3: 'GF', f1: 'F', f2: 'F', c1: 'C', c2: 'C', c3: 'FC' });
  const catsOf = (/** @type {string} */ id) => pos[id] || '';
  eq('Compo valide 2 arrières / 2 ailiers / 1 pivot', E.assignSlots(['c1', 'f1', 'g1', 'f2', 'g2'], catsOf), ['g1', 'g2', 'f1', 'f2', 'c1']);
  eq('Double poste : un arrière-ailier peut jouer ailier', !!E.assignSlots(['g1', 'g2', 'g3', 'f1', 'c1'], catsOf), true);
  eq('5 pivots refusés', E.assignSlots(['c1', 'c2', 'c3', 'c1', 'c2'], catsOf), null);
  eq('2 arrières, 2 pivots et 1 seul ailier refusés', E.assignSlots(['g1', 'g2', 'c1', 'c2', 'f1'], catsOf), null);

  // ---------- Remplacements ----------
  {
    const roster = ['g1', 'g2', 'f1', 'f2', 'c1', 'g3', 'c2'];
    const compo = { st: ['g1', 'g2', 'f1', 'f2', 'c1'], bench: ['g3', 'c2'] };
    const stats = { g1: { played: true, pts: 10 }, g2: { played: true, pts: 10 }, f1: { played: true, pts: 10 }, f2: { played: true, pts: 10 }, c1: { played: false }, g3: { played: true, pts: 40 }, c2: { played: true, pts: 8 } };
    const r = E.lineup(roster, compo, stats, { euro: null, wilt: null, paul: false, donkey: false, thibs: false }, catsOf);
    eq('Pivot absent remplacé par le pivot du banc, pas par le 1er remplaçant', r.lines.find((/** @type {any} */ l) => l.r === 'auto').p, 'c2');
    eq('Total avec le pivot remplaçant = 48', r.total, 48);
  }
  {
    // Banc sans ordre : le meilleur remplaçant du poste entre, sauf s'il est prévu pour un remplacement tactique
    const roster = ['g1', 'g2', 'f1', 'f2', 'c1', 'c2', 'c3'];
    pos.c3 = 'C';
    const stats = { g1: { played: true, pts: 10 }, g2: { played: true, pts: 10 }, f1: { played: true, pts: 10 }, f2: { played: true, pts: 10 }, c1: { played: false }, c2: { played: true, pts: 8 }, c3: { played: true, pts: 30 } };
    const fx = { euro: null, wilt: null, paul: false, donkey: false, thibs: false };
    const r = E.lineup(roster, { st: ['g1', 'g2', 'f1', 'f2', 'c1'], bench: ['c2', 'c3'], free: true }, stats, fx, catsOf);
    eq('Banc sans ordre : le meilleur pivot remplace l\'absent', r.lines.find((/** @type {any} */ l) => l.r === 'auto').p, 'c3');
    const r2 = E.lineup(roster, { st: ['g1', 'g2', 'f1', 'f2', 'c1'], bench: ['c2', 'c3'], free: true, subs: [{ o: 'g1', s: 'pts', v: 5, i: 'c3' }] }, stats, fx, catsOf);
    eq('Banc sans ordre : le remplaçant tactique est gardé', r2.lines.find((/** @type {any} */ l) => l.r === 'auto').p, 'c2');
  }
  {
    const roster = ['g1', 'g2', 'f1', 'f2', 'c1', 'f3'];
    pos.f3 = 'F';
    const compo = { st: ['g1', 'g2', 'f1', 'f2', 'c1'], bench: ['f3'], subs: [{ o: 'f1', s: 'pts', v: 20, i: 'f3' }] };
    const stats = { g1: { played: true, pts: 10 }, g2: { played: true, pts: 10 }, f1: { played: true, pts: 12 }, f2: { played: true, pts: 10 }, c1: { played: true, pts: 10 }, f3: { played: true, pts: 25 } };
    const fx = { euro: null, wilt: null, paul: false, donkey: false, thibs: false };
    eq('Remplacement tactique : 12 pts < 20, le remplaçant entre (65)', E.lineup(roster, compo, stats, fx, catsOf).total, 65);
    eq('Coach Pingouin adverse annule le remplacement tactique (52)', E.lineup(roster, compo, stats, { ...fx, thibs: true }, catsOf).total, 52);
  }

  // ---------- Bonus ----------
  {
    const r = E.resolveBonuses({ st: [], bonus: 'No no no' }, { st: [], bonus: 'Paul' });
    eq('No no no contre Paul : Paul frappe celui qui l\'a posé', [r.e.a.paul, r.e.b.paul], [false, true]);
    const r2 = E.resolveBonuses({ st: [], bonus: 'No no no' }, { st: [], bonus: 'Wilt Chamberlain' });
    eq('No no no contre Wilt : le doublement profite au joueur du No no no', [r2.e.a.wilt, r2.e.b.wilt], ['auto', null]);
    const r3 = E.resolveBonuses({ st: [], bonus: 'No no no' }, { st: [], bonus: 'No no no' });
    eq('Double No no no : aucun effet', JSON.stringify(r3.e.a) + JSON.stringify(r3.e.b), JSON.stringify({ euro: null, wilt: null, paul: false, donkey: false, thibs: false }).repeat(2));
  }
  {
    // Match vérifié ensemble : Ari 102 – 100 Dit l'âne (Wilt ×2, remplacement tactique, absent remplacé, malus tir, exclusion, Donkey)
    const A = { roster: ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7'], compo: { st: ['a1', 'a2', 'a3', 'a4', 'a5'], bench: ['a7', 'a6'], subs: [{ o: 'a2', s: 'pts', v: 20, i: 'a6' }], bonus: 'Wilt Chamberlain', bp: 'a1' } };
    const B = { roster: ['d1', 'd2', 'd3', 'd4', 'd5', 'd6'], compo: { st: ['d1', 'd2', 'd3', 'd4', 'd5'], bench: ['d6'], bonus: 'Donkey' } };
    const stats = { a1: { played: true, pts: 28, reb: 12, tov: 6 }, a2: { played: true, pts: 15 }, a3: { played: false }, a4: { played: true, pts: 10, reb: 10, ast: 10 }, a5: { played: true, pts: 12, fgm: 3, fga: 13 }, a6: { played: true, pts: 22 }, a7: { played: true, pts: 9 },
      d1: { played: true, pts: 30 }, d2: { played: true, pts: 20 }, d3: { played: true, pts: 20 }, d4: { played: true, pts: 20 }, d5: { played: true, pts: 20, ex: true }, d6: { played: true, pts: 5 } };
    const m = E.match(A, B, stats, all);
    eq('Match de référence : Ari 102 – 100 Dit l\'âne', [m.a.total, m.b.total], [102, 100]);
  }
  {
    const A = { roster: ['x1', 'x2', 'x3', 'x4', 'x5', 'x6'], compo: { st: ['x1', 'x2', 'x3', 'x4', 'x5'], bench: ['x6'] } };
    const B = { roster: ['y1', 'y2', 'y3', 'y4', 'y5', 'y6'], compo: { st: ['y1', 'y2', 'y3', 'y4', 'y5'], bench: ['y6'] } };
    /** @type {Record<string, any>} */ const stats = {};
    for (const id of ['x1', 'x2', 'x3', 'x4', 'x5', 'y1', 'y2', 'y3', 'y4', 'y5']) stats[id] = { played: true, pts: 20 };
    stats.x6 = { played: true, pts: 15 }; stats.y6 = { played: true, pts: 9 };
    const m = E.match(A, B, stats, all);
    eq('Égalité 100–100 : le meilleur banc gagne la prolongation (+1)', [m.a.total, m.b.total], [101, 100]);
    const m2 = E.match({ ...A, compo: { ...A.compo, bonus: 'Paul' } }, B, stats, all);
    eq('Paul divise par 2 le meilleur joueur adverse (100 → 90)', m2.b.total, 90);
    const m3 = E.match({ ...A, compo: { ...A.compo, bonus: 'Euro Step', bp: 'x6' } }, B, stats, all);
    eq('Euro Step : le remplaçant choisi compte en plus (100 + 15)', m3.a.total, 115);
  }

  // ---------- Calendrier ----------
  {
    /** @type {Record<string, number>} */ const met = {};
    for (let j = 1; j <= C.journees; j++) for (const [a, b] of E.fixtures(j)) { const k = [a, b].sort().join('-'); met[k] = (met[k] || 0) + 1; }
    eq('Calendrier : 15 affiches, chacune jouée 2 fois (aller-retour)', [Object.keys(met).length, Object.values(met).every((v) => v === 2)], [15, true]);
  }

  if (typeof window !== 'undefined') /** @type {any} */ (window).PARQUET_TESTS = results;
  else { for (const r of results) console.log((r.ok ? 'OK   ' : 'ÉCHEC') + '  ' + r.name + (r.ok ? '' : ' — ' + r.detail)); process.exitCode = results.every((r) => r.ok) ? 0 : 1; }
})();
