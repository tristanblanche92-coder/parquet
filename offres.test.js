/**
 * Parquet — test automatique de l'écran des offres (free agency), dans un vrai navigateur sans fenêtre.
 * Lancement : `node offres.test.js` (Node 22 ou plus, Edge ou Chrome installé). Rien à installer.
 * Le site est ouvert en mode démo : aucune ligue réelle n'est lue ni modifiée.
 *
 * Bug couvert (30/12/2026) : on modifiait le montant d'une offre déjà validée, on revalidait, et l'ancien montant repartait.
 */
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); results.push(ok); console.log((ok ? 'OK   ' : 'ÉCHEC') + '  ' + name + (ok ? '' : ' — obtenu ' + JSON.stringify(got) + ', attendu ' + JSON.stringify(want))); };

const browserPath = [process.env.PARQUET_BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => p && fs.existsSync(p));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((q, r) => {
  const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  if (!f.startsWith(__dirname) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});

/** Ligue de démo : free agency ouverte, deux offres (20 et 30 M$) déjà validées, une autre équipe pas encore prête (le tour ne part donc pas). */
function demo(uid, players, validated = true, season = false) {
  const [a, b] = players;
  return {
    'league/config': { teams: [{ k: 'A', n: 'Équipe A' }, { k: 'B', n: 'Équipe B' }, { k: 'C', n: 'Équipe C' }, { k: 'D', n: 'Équipe D' }], mercatoOpen: !season, compoOpen: season, start: '2099-01-05' },
    ['claims/' + uid]: { team: 'A', name: 'Testeur', club: { n: 'Les Testeurs', a: 'TST', s: 'Labo' }, at: 1, bidsOk: validated, bidsAt: 2 },
    'claims/autre': { team: 'B', name: 'Autre', club: { n: 'Les Autres', a: 'AUT', s: 'Ailleurs' }, at: 1 },
    ['bids/' + uid]: { team: 'A', validated, at: 2, offers: [{ p: a.id, a: 20, c: a.c, t: Date.now() }, { p: b.id, a: 30, c: b.c, t: Date.now() }] },
  };
}

(async () => {
  if (!browserPath) throw new Error('Edge ou Chrome introuvable (indiquer son chemin dans PARQUET_BROWSER)');
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = 'http://localhost:' + server.address().port + '/index.html', dir = fs.mkdtempSync(path.join(os.tmpdir(), 'parquet-test-'));
  const proc = spawn(browserPath, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + dir, '--no-first-run', '--no-default-browser-check', '--window-size=390,844', 'about:blank'], { stdio: 'ignore' });
  let ws;
  try {
    const portFile = path.join(dir, 'DevToolsActivePort');
    for (let i = 0; i < 100 && !(fs.existsSync(portFile) && fs.readFileSync(portFile, 'utf8').includes('\n')); i++) await wait(100);
    const port = fs.readFileSync(portFile, 'utf8').split('\n')[0];
    const tab = (await (await fetch('http://127.0.0.1:' + port + '/json')).json()).find((t) => t.type === 'page');
    ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r, k) => { ws.onopen = r; ws.onerror = k; });
    let id = 0; const pend = new Map(), errors = [];
    ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { pend.get(d.id)?.(d); pend.delete(d.id); } else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); };
    const cmd = (method, params = {}) => new Promise((r) => { pend.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
    const js = async (expression) => { const r = (await cmd('Runtime.evaluate', { expression: '(async()=>{' + expression + '})()', awaitPromise: true, returnByValue: true })).result; if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
    const until = async (cond, what) => { for (let i = 0; i < 80; i++) { if (await js('return !!(' + cond + ')').catch(() => false)) return; await wait(100); } throw new Error('Attente trop longue : ' + what + ' — page : ' + (await js('return document.body.innerText.slice(0,400)')) + ' — ' + errors.join(' / ')); };
    await cmd('Runtime.enable'); await cmd('Page.enable');
    await cmd('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });

    const players = JSON.parse(fs.readFileSync(path.join(__dirname, 'players.json'), 'utf8')).filter((p) => p.c <= 10).slice(0, 2);
    let script = null;
    /** Recharge le site avec une ligue de démo toute neuve. */
    const open = async (validated, season) => {
      if (script) await cmd('Page.removeScriptToEvaluateOnNewDocument', { identifier: script });
      const uid = 'demo-local';
      script = (await cmd('Page.addScriptToEvaluateOnNewDocument', { source: 'if(location.hostname==="localhost"){localStorage.clear();localStorage.setItem("parquet-demo",' + JSON.stringify(JSON.stringify(demo(uid, players, validated, season))) + ')}' })).result.identifier;
      await cmd('Page.navigate', { url: 'about:blank' }); await cmd('Page.navigate', { url });
      await until('document.querySelector("#app .bn-item,.bnav .bn-item")||document.body.innerText.includes("Mes ligues")', 'la page d\'accueil'); await js('go("mercato:contrats")');
      await until('document.querySelectorAll(".fa-offers .fa-offer").length===2', 'les deux offres à l\'écran');
    };
    const saved = () => js('const b=JSON.parse(localStorage.getItem("parquet-demo"))["bids/demo-local"];return{m:b.offers.map(o=>o.a),v:!!b.validated}');
    const click = (t) => js('const b=[...document.querySelectorAll("#app button")].find(b=>b.offsetParent&&b.textContent.trim()===' + JSON.stringify(t) + ');if(!b)throw new Error("Bouton absent : "+' + JSON.stringify(t) + ');b.click()');
    const type = (i, v) => js('const x=document.querySelectorAll(".fa-offers .fa-offer input")[' + i + '];x.focus();x.value=' + v + ';x.dispatchEvent(new Event("input",{bubbles:true}));x.blur()');
    const toValidate = '[...document.querySelectorAll("#app button")].some(b=>b.textContent.trim()==="Valider mes offres")';

    // 1) Le cas signalé : offre validée → Modifier → +10 M$ → Valider
    await open(true); await click('Modifier'); await until(toValidate, 'le bouton « Valider mes offres »');
    await type(0, 30); await click('Valider mes offres'); await wait(400);
    eq('Modifier puis valider : le nouveau montant est enregistré', await saved(), { m: [30, 30], v: true });

    // 2) Plusieurs montants changés d'un coup
    await open(false); await type(0, 25); await type(1, 41); await click('Valider mes offres'); await wait(400);
    eq('Deux montants modifiés : les deux sont enregistrés', await saved(), { m: [25, 41], v: true });

    // 3) L'argent restant suit la saisie et reste visible en bas de l'écran, même tout en bas de la page (budget 165)
    await open(false); await type(0, 30); await js('window.scrollTo(0,1e6)'); await wait(1500); // la page a une courte animation d'ouverture
    eq('Le reste (165 − 30 − 30 = 105) est à l\'écran en bas de la page', await js('const b=document.querySelector(".offer-bar"),r=b&&b.getBoundingClientRect();return b?[b.querySelector("b").textContent,r.top>=0&&r.bottom<=innerHeight]:null'), ['105 M$', true]);

    // 4) Budget dépassé : rien ne part
    await open(false); await type(0, 160); await click('Valider mes offres'); await wait(400);
    eq('Budget dépassé : la validation est refusée, rien n\'est enregistré', await saved(), { m: [20, 30], v: false });

    // 5) Retirer une offre ne fait pas perdre le montant tapé sur l'autre
    await open(false); await type(0, 33); await js('document.querySelectorAll(".fa-offers .fa-offer")[1].querySelector("button.link:last-child").click()');
    await until('document.querySelectorAll(".fa-offers .fa-offer").length===1', 'une seule offre'); await click('Valider mes offres'); await wait(400);
    eq('Retirer une offre garde le montant tapé sur l\'autre', await saved(), { m: [33], v: true });

    // 6) Pendant la saison, les offres partent sans validation : un bouton « Enregistrer » apparaît dès qu'un montant change
    await open(true, true); await type(1, 44); await click('Enregistrer'); await wait(400);
    eq('En saison : le montant modifié est enregistré', await saved(), { m: [20, 44], v: true });
    eq('Aucune erreur dans la page', errors, []);
  } finally {
    try { ws?.close(); } catch (e) {}
    proc.kill(); server.close(); server.closeAllConnections?.();
    await wait(500); try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch (e) {}
  }
  process.exit(results.length && results.every(Boolean) ? 0 : 1);
})().catch((e) => { console.error('ÉCHEC  ' + e.message); process.exit(1); });
