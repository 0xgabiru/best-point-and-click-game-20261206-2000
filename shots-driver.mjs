// shots-driver.mjs — headless Chromium (Playwright cache) via CDP + Node WebSocket.
// Serves game/ locally, takes the 4 staged screenshots, runs the full puzzle
// play-test and a 30 s random-click soak. Node 22, standard library only.
// Usage: node shots-driver.mjs [--shots-only|--playtest-only]

import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const gameDir = join(here, 'game');
const shotsDir = join(here, 'screenshots');
const CHROME = join(process.env.HOME, '.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell');
const PORT = 8931;
const CDP_PORT = 9222;
const only = process.argv[2] ?? '';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
    const file = join(gameDir, path === '/' ? 'index.html' : path);
    if (!file.startsWith(gameDir)) { res.writeHead(403); res.end(); return; }
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
    res.end(data);
  } catch { res.writeHead(404); res.end('not found'); }
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

const chrome = spawn(CHROME, ['--no-sandbox', '--disable-gpu', `--remote-debugging-port=${CDP_PORT}`, '--window-size=1280,720', 'about:blank'], { stdio: 'ignore' });
const errors = [];
let ws, msgId = 0;
const pending = new Map();
try {
  // Wait for the DevTools endpoint.
  let targets = null;
  for (let i = 0; i < 50 && !targets; i++) {
    await sleep(200);
    try { targets = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json(); } catch { /* not up yet */ }
  }
  if (!targets) throw new Error('devtools endpoint never came up');
  const page = targets.find((t) => t.type === 'page');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') errors.push(`exception: ${m.params.exceptionDetails?.text ?? ''} ${m.params.exceptionDetails?.exception?.description ?? ''}`);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(`console.error: ${m.params.args.map((a) => a.value ?? a.description ?? '').join(' ')}`);
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(`log: ${m.params.entry.text} ${m.params.entry.url ?? ''}`);
  };
  const send = (method, params = {}) => new Promise((res) => {
    const id = ++msgId;
    pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evalJs = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error(`evaluate failed: ${r.result.exceptionDetails.text}`);
    return r.result?.result?.value;
  };
  const navigate = async (url) => {
    await send('Page.navigate', { url });
    for (let i = 0; i < 40; i++) {
      await sleep(150);
      const ok = await evalJs(`!!window.__game`).catch(() => false);
      if (ok) return;
    }
    throw new Error(`page never booted: ${url}`);
  };
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });

  // ---- screenshots ----
  if (only !== '--playtest-only') {
    await mkdir(shotsDir, { recursive: true });
    const names = { 1: '1-harbor-dusk.jpg', 2: '2-lamp-lit.jpg', 3: '3-brass-key.jpg', 4: '4-light-returns.jpg' };
    for (const n of [1, 2, 3, 4]) {
      await navigate(`http://127.0.0.1:${PORT}/index.html?shot=${n}`);
      await sleep(900);
      for (const quality of [80, 70, 60]) {
        const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality });
        const buf = Buffer.from(shot.result.data, 'base64');
        if (buf.length <= 262144 || quality === 60) {
          await writeFile(join(shotsDir, names[n]), buf);
          console.log(`shot ${n}: ${names[n]} ${buf.length} bytes (quality ${quality})`);
          break;
        }
      }
    }
  }

  // ---- play-test: the full puzzle chain ----
  if (only !== '--shots-only') {
    await navigate(`http://127.0.0.1:${PORT}/index.html`);
    await sleep(600);
    const steps = [
      ['title click', 'window.__game.clickAt(640,360)'],
      ['take oil can', 'window.__game.clickAt(344,500)'],
      ['take brass key', 'window.__game.clickAt(1028,458)'],
      ['select oil', 'window.__game.clickAt(240,687)'],
      ['pour oil into lamp', 'window.__game.clickAt(640,420)'],
      ['select key', 'window.__game.clickAt(556,687)'],
      ['unlock iron door', 'window.__game.clickAt(1130,500)'],
    ];
    for (const [label, expr] of steps) {
      const r = await evalJs(expr);
      await sleep(650); // let the spark travel
      const st = await evalJs('({screen: window.__game.state.screen, hasOil: window.__game.state.hasOil, hasKey: window.__game.state.hasKey, lampLit: window.__game.state.lampLit, doorOpen: window.__game.state.doorOpen})');
      console.log(`play-test ${label}: ${r} -> ${JSON.stringify(st)}`);
    }
    const final = await evalJs('window.__game.state.screen');
    console.log(`play-test final screen: ${final}`);
    if (final !== 'ending') throw new Error('play-test did NOT reach the ending');

    // ---- soak: 30 s of random clicks ----
    await evalJs('window.__game.clickAt(640,360)');
    await sleep(400);
    let seed = 42;
    const rand = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    const t0 = Date.now();
    let clicks = 0;
    while (Date.now() - t0 < 30000) {
      await evalJs(`window.__game.clickAt(${Math.floor(rand() * 1280)},${Math.floor(rand() * 720)})`);
      clicks++;
      await sleep(120);
    }
    const soak = await evalJs('({screen: window.__game.state.screen, lampLit: window.__game.state.lampLit})');
    console.log(`soak: ${clicks} random clicks, state ${JSON.stringify(soak)}`);
  }
  console.log(`console errors: ${errors.length}`);
  for (const e of errors) console.log(`  ${e}`);
  if (errors.length > 0) process.exitCode = 1;
} finally {
  if (ws) ws.close();
  chrome.kill('SIGKILL');
  server.close();
}
