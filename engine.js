// @ts-check
/**
 * Parquet — moteur de calcul. Fonctions pures : aucune dépendance à la page, à la base ou à la date courante
 * (la date est passée en paramètre). Réutilisable tel quel côté serveur ou dans une appli mobile.
 */

/**
 * @typedef {'G'|'F'|'C'} Slot
 * @typedef {Object} StatLine   Ligne de stats d'un match
 * @property {boolean} [played] A joué dans la fenêtre
 * @property {number} [pts] @property {number} [reb] @property {number} [ast] @property {number} [blk] @property {number} [stl]
 * @property {number} [tp]  Paniers à 3 points réussis
 * @property {number} [tov] Pertes de balle
 * @property {number} [fgm] Tirs réussis
 * @property {number} [fga] Tirs tentés
 * @property {boolean} [ex] Exclu (6 fautes ou faute disqualifiante)
 * @property {boolean} [cl] Clutch : a marqué les points de la victoire dans la dernière minute du match
 * @typedef {Object} Injury     @property {string} [s] Statut ESPN @property {string} [d] Date de retour AAAA-MM-JJ @property {string} [ty] Type
 * @typedef {Object} TacticalSub @property {string} o Titulaire @property {string} s Stat @property {number} v Seuil @property {string} i Remplaçant
 * @typedef {Object} Compo
 * @property {string[]} st      Titulaires (dans l'ordre des cases si possible)
 * @property {string[]} [bench] Banc (ordre de priorité pour les anciennes compos ; sans ordre si free)
 * @property {boolean} [free] Banc sans ordre : l'absent est remplacé par le meilleur remplaçant du même poste
 * @property {TacticalSub[]} [subs]
 * @property {string} [bonus]   Bonus joué
 * @property {string} [bp]      Joueur ciblé par Euro Step, Wilt Chamberlain ou Canne
 * @property {boolean} [auto]   Compo générée automatiquement
 * @typedef {Object} Effects    Effets de bonus subis ou obtenus par une équipe
 * @property {string|null} euro @property {string|null} wilt @property {boolean} paul @property {boolean} donkey @property {boolean} thibs
 * @property {string|null} canne @property {boolean} pluie @property {boolean} tradition @property {boolean} avocat
 * @typedef {Object} Line       Ligne d'une équipe dans le résultat
 * @property {string} p Joueur @property {'tit'|'auto'|'tact'|'euro'|'abs'} r Rôle @property {number} s Score retenu
 * @property {string} [from] Joueur remplacé @property {string} [why] @property {boolean} [wilt] @property {number} [paul] Score annulé
 * @property {number} [canne] @property {number} [pluie] @property {number} [tradition] @property {number} [avocat] Points ajoutés ou retirés par ces bonus
 * @typedef {Object} TeamResult
 * @property {Line[]} lines @property {number} total @property {string[]} notes @property {number} benchBest @property {string} bonus @property {boolean} auto @property {boolean} [avocat] Malus annulés, luxury tax comprise
 * @typedef {(id: string) => string} CatsOf  Postes possibles d'un joueur, ex. 'GF'
 */

/** @param {import('./config.js') | any} C config du jeu */
function createEngine(C) {
  const num = (/** @type {any} */ v) => Number(v) || 0;
  const bn = (/** @type {string} */ b) => (C.bonusName && C.bonusName[b]) || b;

  /** Palier le plus haut atteint. @param {number} v @param {[number, number][]} paliers */
  const tier = (v, paliers) => paliers.reduce((best, [seuil, pts]) => (v >= seuil ? pts : best), 0);

  /** Score fantasy d'un match selon le barème. @param {StatLine|null|undefined} st @returns {number} */
  function score(st) {
    if (!st) return 0;
    const s = (/** @type {keyof StatLine} */ k) => num(st[k]);
    let t = s('pts') + tier(s('reb'), C.tiers.reb) + tier(s('ast'), C.tiers.ast) + tier(s('blk'), C.tiers.blk)
      + tier(s('stl'), C.tiers.stl) + tier(s('tp'), C.tiers.tp);
    if (['pts', 'reb', 'ast', 'blk', 'stl'].filter((k) => s(/** @type {any} */ (k)) >= 10).length >= 3) t += C.tripleDouble;
    t -= tier(s('tov'), C.turnoverMalus);
    if (s('fga') >= C.shooting.minAttempts && s('fgm') / s('fga') < C.shooting.maxPct) t -= C.shooting.malus;
    if (st.ex) t -= C.ejectionMalus;
    if (st.cl) t += num(C.clutch);
    return t;
  }

  /**
   * Détail du score d'une ligne de stats : [libellé, points] pour chaque élément qui compte (la somme = score(st)).
   * @param {StatLine|null|undefined} st @returns {[string, number][]}
   */
  function breakdown(st) {
    if (!st) return [];
    const s = (/** @type {keyof StatLine} */ k) => num(st[k]);
    /** @type {[string, number][]} */ const out = [];
    const add = (/** @type {string} */ l, /** @type {number} */ v) => { if (v) out.push([l, v]); };
    add(s('pts') + ' pts', s('pts'));
    for (const [k, l] of /** @type {[any, string][]} */ ([['reb', 'reb'], ['ast', 'pd'], ['blk', 'ctr'], ['stl', 'int'], ['tp', 'à 3 pts']])) add(s(k) + ' ' + l, tier(s(k), /** @type {any} */ (C.tiers)[k]));
    if (['pts', 'reb', 'ast', 'blk', 'stl'].filter((k) => s(/** @type {any} */ (k)) >= 10).length >= 3) add('triple-double', C.tripleDouble);
    add(s('tov') + ' pertes', -tier(s('tov'), C.turnoverMalus));
    if (s('fga') >= C.shooting.minAttempts && s('fgm') / s('fga') < C.shooting.maxPct) add('adresse ' + s('fgm') + '/' + s('fga'), -C.shooting.malus);
    if (st.ex) add('exclusion', -C.ejectionMalus);
    if (st.cl) add('clutch', num(C.clutch));
    return out;
  }

  /** Cote depuis le score moyen. @param {number} avg */
  const coteFrom = (avg) => Math.min(C.cote.max, Math.max(C.cote.min, Math.round(C.cote.coef * avg * avg)));

  /** Cote d'un rookie selon son rang à la draft (0 = non drafté). @param {number} pick */
  const rookieCote = (pick) => { if (!pick) return C.cote.min; for (const [last, c] of C.cote.rookie) if (pick <= last) return c; return C.cote.min; };

  /** Semaines d'absence restantes. @param {Injury|null|undefined} inj @param {number} nowMs */
  const weeksOut = (inj, nowMs) => (inj && inj.d ? Math.max(0, (Date.parse(inj.d + 'T12:00:00') - nowMs) / (7 * 864e5)) : 0);

  /**
   * Cote d'un joueur blessé. 5 matchs joués ou plus cette saison : baisse au prorata de l'absence.
   * Moins de 5 matchs (sa cote vient de la saison passée) : rien la première semaine, puis divisée par 2 toutes les 2 semaines d'absence.
   * Absent jusqu'à la fin de la ligue : cote minimale.
   * @param {number} base @param {Injury|null|undefined} inj @param {number} nowMs @param {number} seasonWeeks @param {number} [games] Matchs joués cette saison
   */
  function effCote(base, inj, nowMs, seasonWeeks, games = 5) {
    const w = weeksOut(inj, nowMs), few = games < 5;
    if (w <= 0 || (few && w <= 1)) return base;
    if (w >= seasonWeeks) return C.cote.min;
    const k = few ? Math.min(0.5 ** ((w - 1) / 2), (seasonWeeks - w) / (seasonWeeks - 1)) : 1 - w / seasonWeeks;
    return Math.max(C.cote.min, Math.round(base * k));
  }

  /** Salaires qu'une équipe peut recevoir au plus dans un trade. @param {number} payroll Masse salariale avant le trade @param {number} give Salaires donnés */
  function tradeMax(payroll, give) {
    const t = C.trade, base = payroll - give;
    const match = Math.max(Math.min(give * t.small + t.plus, give + t.buffer), give * t.big + t.plus);
    return Math.max(C.budget - base, Math.min(match, t.hardLine - base), give);
  }

  /** Place 5 titulaires dans les cases 2 arrières / 2 ailiers / 1 pivot, ou null si impossible. @param {string[]} ids @param {CatsOf} catsOf @returns {string[]|null} */
  function assignSlots(ids, catsOf) {
    if (ids.length !== C.slots.length) return null;
    /** @type {string[]} */ const res = []; const used = new Set();
    const rec = (/** @type {number} */ k) => {
      if (k === C.slots.length) return true;
      for (const id of ids) {
        if (used.has(id) || !catsOf(id).includes(C.slots[k])) continue;
        used.add(id); res[k] = id; if (rec(k + 1)) return true; used.delete(id);
      }
      return false;
    };
    return rec(0) ? res : null;
  }

  /** @returns {Effects} */ const noEffects = () => ({ euro: null, wilt: null, paul: false, donkey: false, thibs: false, canne: null, pluie: false, tradition: false, avocat: false });

  /** Effets des bonus des deux équipes, No no no compris. @param {Compo} A @param {Compo} B */
  function resolveBonuses(A, B) {
    const e = { a: noEffects(), b: noEffects() }; /** @type {string[]} */ const notes = [];
    /** @param {string} x @param {'a'|'b'} own @param {'a'|'b'} opp @param {string|null|undefined} pick */
    const give = (x, own, opp, pick) => {
      if (x === 'Euro Step') e[own].euro = pick || 'auto';
      else if (x === 'Wilt Chamberlain') e[own].wilt = pick || 'auto';
      else if (x === 'Paul') e[opp].paul = true;
      else if (x === 'Donkey') e[opp].donkey = true;
      else if (x === 'Coach Thibs') e[opp].thibs = true;
      else if (x === 'Canne') e[own].canne = pick || 'auto';
      else if (x === 'Pluie') e[own].pluie = true;
      else if (x === 'Tradition') e[opp].tradition = true;
      else if (x === 'Avocat') e[own].avocat = true;
    };
    const a = A.bonus || '', b = B.bonus || '';
    if (a === 'No no no' && b === 'No no no') notes.push("Double " + bn('No no no') + " : les effets s'annulent.");
    else if (a === 'No no no' && b) { give(b, 'a', 'b', null); notes.push(bn('No no no') + ' : le ' + bn(b) + ' adverse se retourne contre lui.'); }
    else if (b === 'No no no' && a) { give(a, 'b', 'a', null); notes.push(bn('No no no') + ' : le ' + bn(a) + ' adverse se retourne contre lui.'); }
    else { if (a && a !== 'No no no') give(a, 'a', 'b', A.bp); if (b && b !== 'No no no') give(b, 'b', 'a', B.bp); }
    return { e, notes };
  }

  /**
   * Score d'une équipe pour une journée : remplacements (absents puis tactiques, au même poste), bonus, total.
   * @param {string[]} roster  Effectif (ids)
   * @param {Compo} c
   * @param {Record<string, StatLine>} stats
   * @param {Effects} eff
   * @param {CatsOf} catsOf
   * @returns {TeamResult}
   */
  function lineup(roster, c, stats, eff, catsOf) {
    const sc = (/** @type {string} */ id) => { const s = stats[id]; return s && s.played ? score(s) : null; };
    const st0 = (c.st || []).filter((id) => roster.includes(id)).slice(0, C.starters);
    const sl = st0.length === C.starters ? assignSlots(st0, catsOf) : null;
    const st = sl || st0;
    const fits = (/** @type {string} */ id, /** @type {number} */ i) => !sl || catsOf(id).includes(C.slots[i]);
    const bench = c.bench || [];
    const benchOrder = [...bench.filter((id) => roster.includes(id) && !st.includes(id)), ...roster.filter((id) => !st.includes(id) && !bench.includes(id))];
    const used = new Set(st); /** @type {Line[]} */ const lines = []; /** @type {string[]} */ const notes = [];
    st.forEach((id, i) => {
      if (sc(id) != null) { lines.push({ p: id, r: 'tit', s: 0 }); return; }
      /* Banc sans ordre (c.free) : le remplaçant du même poste qui a le meilleur score, en gardant d'abord ceux prévus pour un remplacement tactique */
      const ok = (/** @type {string} */ b) => !used.has(b) && sc(b) != null && fits(b, i);
      const tact = new Set((c.subs || []).map((s) => s.i));
      const best = (/** @type {string[]} */ a) => a.filter(ok).sort((x, y) => num(sc(y)) - num(sc(x)))[0];
      const rep = c.free ? best(benchOrder.filter((b) => !tact.has(b))) || best(benchOrder) : benchOrder.find(ok);
      if (rep) { used.add(rep); lines.push({ p: rep, r: 'auto', from: id, s: 0 }); } else lines.push({ p: id, r: 'abs', s: 0 });
    });
    if (eff.thibs && (c.subs || []).length) notes.push(bn('Coach Thibs') + ' adverse : remplacements tactiques annulés.');
    else for (const s of (c.subs || []).slice(0, C.maxTacticalSubs)) {
      const i = lines.findIndex((l) => l.p === s.o && l.r === 'tit'); if (i < 0) continue;
      const v = num(/** @type {any} */ (stats[s.o] || {})[s.s]);
      if (v < num(s.v) && sc(s.i) != null && !used.has(s.i) && fits(s.i, i)) {
        used.add(s.i);
        const lbl = (C.subStats.find((/** @type {[string,string]} */ x) => x[0] === s.s) || [, s.s])[1];
        lines[i] = { p: s.i, r: 'tact', from: s.o, why: v + ' ' + lbl + ' < ' + s.v, s: 0 };
      }
    }
    for (const l of lines) l.s = l.r === 'abs' ? 0 : /** @type {number} */ (sc(l.p));
    if (eff.euro) {
      let id = eff.euro !== 'auto' && !used.has(eff.euro) && sc(eff.euro) != null ? eff.euro : null;
      if (!id) id = benchOrder.filter((b) => !used.has(b) && sc(b) != null).sort((x, y) => num(sc(y)) - num(sc(x)))[0] || null;
      if (id) { used.add(id); lines.push({ p: id, r: 'euro', s: /** @type {number} */ (sc(id)) }); } else notes.push("Euro Step : aucun remplaçant n'a joué.");
    }
    /* Tradition adverse : seuls les points marqués restent ; les paliers, le triple-double et le clutch sautent, les malus sont gardés */
    if (eff.tradition) for (const l of lines) {
      if (l.r === 'abs') continue;
      const plus = breakdown(stats[l.p]).reduce((s, x) => s + Math.max(0, x[1]), 0) - num((stats[l.p] || {}).pts);
      if (plus > 0) { l.s -= plus; l.tradition = plus; }
    }
    if (eff.wilt) {
      let l = eff.wilt !== 'auto' ? lines.find((x) => x.p === eff.wilt && x.r !== 'abs') : undefined;
      if (!l) l = [...lines].sort((x, y) => y.s - x.s)[0];
      if (l) { l.s *= 2; l.wilt = true; }
    }
    const on = lines.filter((x) => x.r !== 'abs'); const top = () => [...on].sort((x, y) => y.s - x.s)[0];
    if (eff.avocat) {
      for (const l of on) { const m = -breakdown(stats[l.p]).reduce((s, x) => s + Math.min(0, x[1]), 0); if (m) { l.s += m; l.avocat = m; } }
      notes.push(bn('Avocat') + ' : malus annulés.');
    }
    if (eff.canne) { const l = on.find((x) => x.p === eff.canne) || top(); if (l) { l.s += C.cannePts; l.canne = C.cannePts; } }
    if (eff.pluie) for (const l of on) { const tp = num((stats[l.p] || {}).tp); if (tp) { l.s += tp; l.pluie = tp; } }
    if (eff.paul) { const l = [...lines].filter((x) => x.r !== 'abs').sort((x, y) => y.s - x.s)[0]; if (l) { l.paul = l.s; l.s = Math.floor(l.s / 2); } }
    let total = lines.reduce((s, l) => s + l.s, 0);
    if (eff.donkey && !eff.avocat) { total -= C.donkeyMalus; notes.push(bn('Donkey') + ' adverse : −' + C.donkeyMalus + '.'); }
    const benchScores = roster.filter((id) => !used.has(id)).map(sc).filter((v) => v != null);
    const benchBest = Math.max(0, .../** @type {number[]} */ (benchScores));
    return { lines, total, notes, benchBest, bonus: c.bonus || '', auto: !!c.auto, ...(eff.avocat ? { avocat: true } : {}) };
  }

  /**
   * Un match complet entre deux équipes, prolongation au banc comprise.
   * @param {{ roster: string[], compo: Compo }} A @param {{ roster: string[], compo: Compo }} B
   * @param {Record<string, StatLine>} stats @param {CatsOf} catsOf
   */
  function match(A, B, stats, catsOf) {
    const { e, notes } = resolveBonuses(A.compo, B.compo);
    const ra = lineup(A.roster, A.compo, stats, e.a, catsOf), rb = lineup(B.roster, B.compo, stats, e.b, catsOf);
    ra.notes.unshift(...notes); rb.notes.unshift(...notes);
    if (ra.total === rb.total) {
      const msg = 'Égalité : prolongation au banc gagnée (+' + C.tieBreakBonus + ').';
      if (ra.benchBest > rb.benchBest) { ra.total += C.tieBreakBonus; ra.notes.push(msg); }
      else if (rb.benchBest > ra.benchBest) { rb.total += C.tieBreakBonus; rb.notes.push(msg); }
    }
    return { a: ra, b: rb };
  }

  /**
   * Bonus d'une ligue, calculés une seule fois à son lancement et identiques pour tous ses managers.
   * 1) nombre total : part des matchs avec un bonus (60 %, arrondi à l'inférieur), dans la limite de ce que permettent les maximums ;
   * 2) jusqu'à un exemplaire de chaque bonus : 40 % forts, 30 % moyens, 30 % légers, au plus fort reste ;
   * 3) au-delà, des 2e puis des 3e exemplaires, des plus légers aux plus forts, sans dépasser le maximum de chaque force (1, 2, 3) ;
   * 4) tirage au sort dans chaque force : un bonus ne revient que si tous ceux de sa force sont déjà sortis autant de fois.
   * @param {number} matches Matchs joués par manager dans la saison @param {() => number} [rnd] Hasard (Math.random par défaut)
   * @returns {Record<string, number>} Bonus → nombre de fois jouable
   */
  function bonusHand(matches, rnd = Math.random) {
    const T = C.bonusTiers, kinds = T.reduce((s, t) => s + t.bonus.length, 0), most = T.reduce((s, t) => s + t.bonus.length * t.max, 0);
    const total = Math.min(most, Math.max(1, Math.floor(matches * C.bonusShare + 1e-9))), once = Math.min(total, kinds);
    const parts = T.map((t, i) => { const x = once * t.part, k = Math.floor(x + 1e-9); return { t, i, k, rest: x - k }; });
    let left = once - parts.reduce((s, p) => s + p.k, 0);
    for (const p of [...parts].sort((a, b) => (Math.abs(b.rest - a.rest) > 1e-9 ? b.rest - a.rest : a.i - b.i))) { if (left <= 0) break; p.k++; left--; }
    left = total - once;
    for (let turn = 2; left > 0; turn++) for (const p of [...parts].reverse()) { if (p.t.max < turn) continue; const k = Math.min(left, p.t.bonus.length); p.k += k; left -= k; }
    /** @type {Record<string, number>} */ const hand = {};
    for (const p of parts) {
      /** @type {string[]} */ let bag = [];
      for (let k = 0; k < p.k; k++) {
        if (!bag.length) bag = [...p.t.bonus];
        const b = bag.splice(Math.floor(rnd() * bag.length), 1)[0]; hand[b] = (hand[b] || 0) + 1;
      }
    }
    return hand;
  }

  /**
   * Offres avec les montants tapés à l'écran : ce qui sera enregistré, l'argent qui reste, et l'offre sous son minimum s'il y en a une.
   * @param {{p: string, a: number}[]} offers Offres enregistrées @param {Record<string, any>} draft Joueur → montant tapé
   * @param {number} money Budget hors salaires @param {(o: any) => number} minOf Montant minimum d'une offre
   */
  function offerAmounts(offers, draft, money, minOf) {
    const out = offers.map((o) => (draft[o.p] == null ? o : { ...o, a: Math.floor(Number(draft[o.p])) || 0 }));
    const bad = out.find((o) => o.a < minOf(offers.find((x) => x.p === o.p)));
    return { offers: out, left: money - out.reduce((s, o) => s + (Number(o.a) || 0), 0), changed: out.some((o, i) => o.a !== offers[i].a), low: bad ? { p: bad.p, min: minOf(offers.find((x) => x.p === bad.p)) } : null };
  }

  /** Affiches d'une journée (indices d'équipes) : aller puis retour inversé. @param {number} j */
  const fixtures = (j) => C.rounds[(j - 1) % C.rounds.length].map(([x, y]) => (j > C.rounds.length ? [y, x] : [x, y]));

  return { tier, score, breakdown, coteFrom, rookieCote, weeksOut, effCote, tradeMax, assignSlots, resolveBonuses, lineup, match, bonusHand, offerAmounts, fixtures };
}

if (typeof window !== 'undefined') /** @type {any} */ (window).ParquetEngine = createEngine(/** @type {any} */ (window).PARQUET_CONFIG);
if (typeof module !== 'undefined') module.exports = createEngine;
