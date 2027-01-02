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
  eq('Rookie choix n° 1 = 15 M$', E.rookieCote(1), 15);
  eq('Rookie choix n° 2 à 4 = 12 M$', [2, 4, 5].map(E.rookieCote), [12, 12, 7]);
  eq('Rookie choix n° 25 = 2 M$', E.rookieCote(25), 2);
  eq('Rookie non drafté = 1 M$', E.rookieCote(0), 1);
  const now = Date.parse('2026-11-25T12:00:00');
  eq('Blessé 3,7 semaines sur 5 : 27 → 7 M$', E.effCote(27, { s: 'Out', d: '2026-12-21' }, now, 5), 7);
  eq('Blessé plus longtemps que la saison : 1 M$', E.effCote(40, { s: 'Out', d: '2027-01-15' }, now, 5), 1);
  eq('Date de retour passée : cote normale', E.effCote(27, { s: 'Out', d: '2026-11-20' }, now, 5), 27);

  const out = (/** @type {number} */ days) => ({ s: 'Out', d: new Date(now + days * 864e5).toISOString().slice(0, 10) });
  eq('Moins de 5 matchs, absent 5 jours : cote inchangée', E.effCote(30, out(5), now, 20, 0), 30);
  eq('Moins de 5 matchs, absent 3, 5 et 9 semaines : 30 → 15, 8, 2 M$', [21, 35, 63].map((d) => E.effCote(30, out(d), now, 20, 4)), [15, 8, 2]);
  eq('Moins de 5 matchs, absent 6 mois : 1 M$', E.effCote(40, out(182), now, 30, 0), 1);
  eq('Moins de 5 matchs, absent jusqu\'à la fin de la ligue : 1 M$', E.effCote(30, out(36), now, 5, 0), 1);

  // ---------- Bonus : maximums par force ----------
  {
    const row = (/** @type {number} */ m) => { const hd = E.bonusHand(m); return C.bonusTiers.map((t) => t.bonus.reduce((s, b) => s + (hd[b] || 0), 0)); };
    eq('Bonus : répartition pour 4, 6, 8, 10, 12, 16 et 20 managers', [4, 6, 8, 10, 12, 16, 20].map((k) => row(2 * (k - 1))), [[1, 1, 1], [2, 2, 2], [3, 3, 2], [4, 3, 3], [4, 3, 6], [4, 6, 8], [4, 6, 9]]);
    let ok = true; for (let m = 1; m <= 80; m++) for (let i = 0; i < 10; i++) { const hd = E.bonusHand(m); for (const t of C.bonusTiers) for (const b of t.bonus) if ((hd[b] || 0) > t.max) ok = false; }
    eq('Bonus : aucun ne dépasse son maximum, de 1 à 80 matchs', ok, true);
  }

  // ---------- Trades ----------
  eq('Trade sous le cap : tout ce qui tient sous 165 M$', E.tradeMax(120, 5), 50);
  eq('Trade au-dessus du cap, petit salaire : le double + 0,25', E.tradeMax(165, 4), 8.25);
  eq('Trade au-dessus du cap, salaire moyen : + 9,1', E.tradeMax(165, 20), 29.1);
  eq('Trade au-dessus du cap, gros salaire : 125 % + 0,25', E.tradeMax(165, 40), 50.25);
  eq('Trade : pas plus haut que 209 M$ en recevant plus', E.tradeMax(205, 20), 24);
  eq('Trade au-dessus de 209 M$ : pas plus que le salaire donné', E.tradeMax(215, 20), 20);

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
    eq('Double No no no : aucun effet', [...Object.values(r3.e.a), ...Object.values(r3.e.b)].some(Boolean), false);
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

  // ---------- Nouveaux bonus ----------
  {
    const side = (/** @type {string} */ x, /** @type {string} */ bonus, bp = '') => ({ roster: [1, 2, 3, 4, 5].map((i) => x + i), compo: { st: [1, 2, 3, 4, 5].map((i) => x + i), bench: [], bonus, bp } });
    /** @type {Record<string, any>} */ const stats = {};
    for (const x of ['x', 'y']) for (const i of [1, 2, 3, 4, 5]) stats[x + i] = { played: true, pts: 20 + i, tp: 1 };
    stats.x1 = { played: true, pts: 21, tp: 1, tov: 5, ex: true };
    const t = (/** @type {string} */ a, /** @type {string} */ b, bp = '') => { const m = E.match(side('x', a, bp), side('y', b), stats, all); return [m.a.total, m.b.total]; };
    eq('Sans bonus : 102 – 115', t('', ''), [102, 115]);
    eq('Canne à pêche : +5 au titulaire choisi', E.match(side('x', 'Canne', 'x2'), side('y', ''), stats, all).a.lines[1].s, 27);
    eq('Canne à pêche : +5 au total', t('Canne', ''), [107, 115]);
    eq('Pluie de trois : +1 par panier à 3 points', t('Pluie', ''), [107, 115]);
    {
      const s2 = { ...stats, y1: { played: true, pts: 20, reb: 12, ast: 11, blk: 10, tp: 5, tov: 6 }, y2: { played: true, pts: 0, reb: 15, cl: true, ex: true } };
      const g = (/** @type {string} */ a, /** @type {string} */ b) => E.match(side('x', a), side('y', b), s2, all);
      const m = g('Tradition', '');
      eq('Tradition : 20 pts + paliers − 3 (6 pertes) = 17', m.b.lines[0].s, 17);
      eq('Tradition : 0 pt, clutch et rebonds effacés, exclusion gardée = −10', m.b.lines[1].s, -10);
      eq('Tradition : score sans bonus − points effacés', m.b.lines.map((l) => l.s + (l.tradition || 0)), g('', '').b.lines.map((l) => l.s));
      eq('Tradition ne touche pas celui qui la joue', m.a.total, 102);
      eq('Finger wag contre Tradition : elle frappe celui qui l\'a posée', g('No no no', 'Tradition').b.total, m.b.total);
      eq('Tradition contre Wilt : le double porte sur les points seuls', E.match(side('x', 'Tradition'), side('y', 'Wilt Chamberlain', 'y1'), s2, all).b.lines[0].s, 34);
      eq('Tradition contre L\'avocat : ni paliers ni malus, il reste les points', g('Tradition', 'Avocat').b.lines.slice(0, 2).map((l) => l.s), [20, 0]);
    }
    eq('Avocat : malus de stats annulés', t('Avocat', ''), [115, 115]);
    eq('Avocat contre Rachid', t('Avocat', 'Donkey')[0], 115);
    eq('Finger wag contre Canne à pêche et Pluie de trois', [t('No no no', 'Canne'), t('No no no', 'Pluie')], [[107, 115], [107, 115]]);
    eq('Pas comme eux passe malgré l\'avocat', t('Avocat', 'Paul')[0], 102);
  }

  // ---------- Tirage des bonus d'une ligue ----------
  {
    const by = (/** @type {number} */ m) => { const hd = E.bonusHand(m); return C.bonusTiers.map((/** @type {any} */ x) => x.bonus.reduce((/** @type {number} */ s, /** @type {string} */ b) => s + (hd[b] || 0), 0)); };
    eq('6 matchs : 3 bonus = 1 fort, 1 moyen, 1 léger', by(6), [1, 1, 1]);
    eq('10 matchs : 6 bonus = 2, 2, 2', by(10), [2, 2, 2]);
    eq('18 matchs : 10 bonus = 4, 3, 3', by(18), [4, 3, 3]);
    eq('38 matchs : 19 bonus au maximum = 4, 6, 9', by(38), [4, 6, 9]);
    let ok = true, spread = true; const seen = new Set();
    for (let m = 1; m <= 82; m++) for (let r = 0; r < 40; r++) {
      const hd = E.bonusHand(m); const sum = Object.values(hd).reduce((s, v) => s + v, 0); if (sum !== Math.min(19, Math.max(1, Math.floor(m * C.bonusShare + 1e-9)))) ok = false;
      for (const x of C.bonusTiers) { const v = x.bonus.map((/** @type {string} */ b) => hd[b] || 0); if (Math.max(...v) - Math.min(...v) > 1) spread = false; }
      Object.keys(hd).forEach((b) => seen.add(b));
    }
    eq('1 à 82 matchs : le total tombe toujours juste', ok, true);
    eq('Aucun bonus répété avant que les autres de sa force soient sortis', spread, true);
    eq('Les 10 bonus peuvent sortir', seen.size, 10);
  }

  // ---------- Montants des offres ----------
  {
    const offers = [{ p: 'x', a: 20, c: 5 }, { p: 'y', a: 30, c: 8 }], min = (/** @type {any} */ o) => o.c;
    eq('Offres : les montants tapés remplacent les anciens', E.offerAmounts(offers, { x: '30' }, 165, min), { offers: [{ p: 'x', a: 30, c: 5 }, { p: 'y', a: 30, c: 8 }], left: 105, changed: true, low: null });
    eq('Offres : sans modification, rien ne change', E.offerAmounts(offers, {}, 165, min), { offers, left: 115, changed: false, low: null });
    eq('Offres : montant sous la cote signalé', E.offerAmounts(offers, { y: '7' }, 165, min).low, { p: 'y', min: 8 });
    eq('Offres : champ vide compté 0, donc signalé', E.offerAmounts(offers, { y: '' }, 165, min).low, { p: 'y', min: 8 });
    eq('Offres : budget dépassé donne un reste négatif', E.offerAmounts(offers, { x: '160' }, 165, min).left, -25);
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
