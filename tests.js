/**
 * Parquet — lance tous les tests et les compare au cahier des specs (SPECS.md) : `node tests.js`.
 * Rouge (code de sortie 1) si un test échoue, si une spec n'a pas son test, ou si un test n'a pas sa spec.
 */
const fs = require('fs'), path = require('path'), { execFile } = require('child_process'), screen = require('./specs.test.js');
const file = (...p) => path.join(__dirname, ...p), json = (f) => JSON.parse(fs.readFileSync(file(f), 'utf8'));
const node = (f) => new Promise((r) => execFile(process.execPath, [f], { cwd: path.dirname(f), timeout: 60e3 }, (e, out, err) => r({ ok: !e, out: out + err })));

/** Contrôle des fichiers du jour ; renvoie la liste des problèmes. */
function data() {
  const bad = [], P = json('players.json'), ids = new Set(P.map((p) => p.id));
  if (P.length < 400) bad.push('seulement ' + P.length + ' joueurs'); if (ids.size !== P.length) bad.push('joueurs en double');
  const wrong = P.filter((p) => !p.id || !p.n || !/^[GFC]+$/.test(p.k || '') || !(p.c >= 1 && p.c <= 40)); if (wrong.length) bad.push('fiche incomplète : ' + wrong.slice(0, 3).map((p) => p.n || p.id).join(', '));
  if (Object.keys(json('schedule.json')).length < 100) bad.push('calendrier incomplet'); json('season.json'); json('meta.json');
  return bad;
}

(async () => {
  const t0 = Date.now(), srv = file('..', 'server', 'functions', 'auction.test.js'), hasSrv = fs.existsSync(srv);
  const specs = fs.readFileSync(file('SPECS.md'), 'utf8').split(/^### /m).slice(1).map((b) => { const [, id, title] = /^(\S+) · (.+)/.exec(b) || [], t = /^- \*\*Test\*\* : (.+)$/m.exec(b)?.[1] || ''; return { id, title, kind: t.split(' · ')[0].trim(), refs: [...t.matchAll(/`([^`]+)`/g)].map((m) => m[1]) }; });
  const [S, M, V] = await Promise.all([screen.run(), node(file('engine.test.js')), hasSrv ? node(srv) : null]);
  const red = [], line = (s, bad, note) => { console.log((bad ? 'ÉCHEC  ' : note ? '–      ' : 'OK     ') + s.id + ' · ' + s.title + (bad || note ? ' — ' + (bad || note) : '')); if (bad) red.push(s.id); }, seen = new Set(), srvTxt = hasSrv ? fs.readFileSync(srv, 'utf8') : '';
  let hand = 0;
  for (const s of specs) {
    if (seen.has(s.id)) { line(s, 'numéro utilisé deux fois'); continue; } seen.add(s.id);
    if (s.kind === 'écran') { const r = S.find((x) => x.id === s.id); line(s, !r ? 'aucun test écrit pour cette spec' : r.ok ? '' : r.detail); }
    else if (s.kind === 'moteur') { const miss = s.refs.filter((n) => !M.out.includes('OK     ' + n + '\n') && !M.out.includes('OK     ' + n + '\r')); line(s, !s.refs.length ? 'aucun test cité' : miss.length ? 'rouge ou introuvable : ' + miss.join(', ') : ''); }
    else if (s.kind === 'serveur') { if (!hasSrv) line(s, '', 'serveur absent de cette copie, non vérifié'); else { const miss = s.refs.filter((n) => !srvTxt.includes(n)); line(s, !V.ok ? 'tests du serveur rouges' : !s.refs.length || miss.length ? 'test introuvable : ' + miss.join(', ') : ''); } }
    else if (s.kind === 'données') line(s, data().join(' ; '));
    else if (s.kind === 'à la main') { hand++; line(s, '', 'à vérifier à la main'); }
    else line(s, 'ligne « Test » absente ou inconnue');
  }
  for (const id of screen.ids) if (!seen.has(id)) line({ id, title: '(sans titre)' }, 'test sans spec dans SPECS.md');
  if (!M.ok) { red.push('moteur'); console.log(M.out.split('\n').filter((l) => !l.startsWith('OK')).join('\n')); }
  if (V && !V.ok) { red.push('serveur'); console.log(V.out.split('\n').slice(0, 12).join('\n')); }
  console.log('\n' + (red.length ? 'ROUGE : ' + red.join(', ') + '. Ne pas mettre en ligne.' : 'VERT : tout est bon.') + ' ' + specs.length + ' specs, dont ' + hand + ' à vérifier à la main. ' + Math.round((Date.now() - t0) / 1000) + ' s.');
  process.exit(red.length ? 1 : 0);
})().catch((e) => { console.error('ROUGE : les tests n\'ont pas pu tourner — ' + e.message); process.exit(1); });
