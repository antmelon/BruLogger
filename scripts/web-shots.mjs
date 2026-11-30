// Screenshots, screen-reader labels and an axe-core audit of the signed-in web app, with Supabase
// faked: a session goes into localStorage and every request to *.supabase.co is answered here from
// the fixtures below, so nothing reaches a real project. Writes (POST/PATCH/DELETE) are recorded in
// <outDir>/writes.txt instead.
//
//   npx expo export --platform web --output-dir /tmp/x/dist
//   node scripts/web-shots.mjs /tmp/x/dist /tmp/x/shots              # every screen
//   node scripts/web-shots.mjs /tmp/x/dist /tmp/x/shots brew coffee  # only these
//   node scripts/web-shots.mjs /tmp/x/dist /tmp/x/shots --flows flows.json
//
// A flows file is a JSON list of [name, path, pageHeight, steps]. Steps run in order:
//   { "click": "Start the timer" }   a button or radio, by aria-label or visible text
//   { "type": ["Dose (g)", "15"] }   a field, by the start of its aria-label
//   { "wait": 1500 }                 milliseconds
//   { "shot": "filled" }             screenshot plus the fields' values (<name>-filled.*)
// Each route ends with <name>.png, <name>.a11y.txt (roles and labels) and an axe summary on stdout.
// axe's "region" best-practice note shows on every screen (react-native-web doesn't render
// landmarks) and isn't a new problem. Needs Node 22+ (global WebSocket) and `chromium` on the PATH.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { createRequire } from 'node:module';

const args = process.argv.slice(2);
const flowsAt = args.indexOf('--flows');
const flowsFile = flowsAt >= 0 ? args.splice(flowsAt, 2)[1] : null;
const [dist, out, ...only] = args;
if (!dist || !out) {
  console.error('Usage: node scripts/web-shots.mjs <distDir> <outDir> [routeNames...] [--flows file.json]');
  process.exit(1);
}
mkdirSync(out, { recursive: true });

// --- the build's Supabase project, whose session key the app reads from localStorage
const bundleDir = join(dist, '_expo/static/js/web');
const bundle = readdirSync(bundleDir).filter((f) => f.endsWith('.js')).map((f) => readFileSync(join(bundleDir, f), 'utf8')).join('\n');
const ref = bundle.match(/https:\/\/([a-z0-9]+)\.supabase\.co/)?.[1];
if (!ref) throw new Error('No Supabase URL in the build');

// --- static server with the SPA fallback Vercel has
const types = { '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.ttf': 'font/ttf', '.webmanifest': 'application/manifest+json' };
const server = createServer((q, r) => {
  let p = join(dist, decodeURIComponent(q.url.split('?')[0]));
  if (!existsSync(p) || statSync(p).isDirectory()) {
    const h = p.replace(/\/$/, '') + '.html';
    p = existsSync(h) ? h : join(dist, 'index.html');
  }
  r.writeHead(200, { 'content-type': types[extname(p)] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(0);
const port = server.address().port;

// --- fixtures: two coffees in use and a finished one, four brews (b1 has everything, with a photo)
const now = Date.now();
const iso = (daysAgo) => new Date(now - daysAgo * 86400e3).toISOString();
const day = (daysAgo) => iso(daysAgo).slice(0, 10);
const USER = { id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated', email: 'taster@example.com', app_metadata: { provider: 'google' }, user_metadata: { name: 'Test Taster' }, created_at: iso(60) };
const coffee = (o) => ({ user_id: USER.id, created_at: iso(30), roaster: null, origin: null, roast_level: null, varietal: null, processing_method: null, roaster_notes: null, roast_date: null, bag_size_g: null, finished_at: null, ...o });
const COFFEES = [
  coffee({ id: 'c1', name: 'Kiambu AA', roaster: 'Onyx', origin: 'Kenya', roast_level: 'Light', varietal: 'SL28', processing_method: 'Washed', roaster_notes: 'blackcurrant, grapefruit', roast_date: day(11), bag_size_g: 250 }),
  coffee({ id: 'c2', name: 'Halo Hartume', roaster: 'Sey', origin: 'Ethiopia', roast_level: 'Medium-Light', roast_date: day(20), bag_size_g: 100 }),
  coffee({ id: 'c3', name: 'House Blend', roaster: 'Local', roast_level: 'Dark', finished_at: iso(3) }),
];
const brew = (o) => ({ user_id: USER.id, grind_size: null, water_temp_c: null, dose_g: null, yield_g: null, brew_time_s: null, flavor_notes: null, general_notes: null, rating: null, flavor_profile: null, photo_path: null, idempotency_key: null, ...o, coffee: COFFEES.find((c) => c.id === o.coffee_id) });
const BREWS = [
  brew({ id: 'b1', created_at: iso(1), coffee_id: 'c1', brew_method: 'Pour Over', grind_size: '22 clicks', water_temp_c: 94, dose_g: 15, yield_g: 250, brew_time_s: 185, flavor_notes: 'blackcurrant, bright, juicy', general_notes: 'Try a finer grind next time.', rating: 4.5, flavor_profile: { aromatics: 4, acidity: 4.5, sweetness: 3.5, aftertaste: 3, body: 2.5 }, photo_path: `${USER.id}/1.jpg` }),
  brew({ id: 'b2', created_at: iso(2), coffee_id: 'c2', brew_method: 'AeroPress', dose_g: 15, yield_g: 200, rating: 3.5, flavor_notes: 'peach, tea-like' }),
  brew({ id: 'b3', created_at: iso(4), coffee_id: 'c1', brew_method: 'Espresso', dose_g: 18, yield_g: 40, brew_time_s: 28, rating: 4, flavor_profile: { aromatics: 3.5, acidity: 3, sweetness: 4, aftertaste: 4, body: 4 } }),
  brew({ id: 'b4', created_at: iso(9), coffee_id: 'c3', brew_method: 'French Press', rating: 2.5 }),
];
const PHOTO = readFileSync(new URL('../assets/icon.png', import.meta.url));

const b64url = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const exp = Math.floor(now / 1000) + 3600 * 24;
const ACCESS = `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url({ sub: USER.id, role: 'authenticated', aud: 'authenticated', exp, email: USER.email })}.sig`;
const SESSION = { access_token: ACCESS, refresh_token: 'r', token_type: 'bearer', expires_in: 86400, expires_at: exp, user: USER };

/** The fake Supabase: what each request gets back. Extend it when a screen reads something new. */
function answer(url, method, headers) {
  const u = new URL(url);
  const single = (headers.Accept ?? headers.accept ?? '').includes('vnd.pgrst.object');
  const idEq = u.searchParams.get('id')?.replace(/^eq\./, '');
  if (u.pathname.startsWith('/auth/v1/user')) return USER;
  if (u.pathname.startsWith('/auth/v1/token')) return SESSION;
  if (u.pathname.startsWith('/rest/v1/brews')) {
    if (method === 'POST') return { ...BREWS[0], id: 'new-brew' };
    const rows = idEq ? BREWS.filter((b) => b.id === idEq) : BREWS;
    return single ? rows[0] : rows;
  }
  if (u.pathname.startsWith('/rest/v1/coffees')) {
    const rows = idEq ? COFFEES.filter((c) => c.id === idEq) : COFFEES;
    return single ? rows[0] : rows;
  }
  if (u.pathname.startsWith('/storage/v1/object/sign') && method === 'POST') return { signedURL: `/object/sign/brew-photos/${USER.id}/1.jpg?token=t` };
  if (u.pathname.startsWith('/storage/v1/')) return { binary: PHOTO };
  return method === 'GET' ? [] : {};
}

// Every signed-in screen, at the user's iPhone width (402). [name, path, page height]
const SCREENS = [
  ['brews', '/', 874],
  ['coffees', '/coffees', 874],
  ['brew', '/brew/b1', 1700],
  ['brew-missing', '/brew/nope', 600],
  ['coffee', '/coffee/c1', 1400],
  ['edit-brew', '/brew/edit/b1', 2400],
  ['again', '/brew/again/b1', 2400],
  ['new-brew', '/brew/new', 2400],
  ['timer', '/brew/timer', 1500],
  ['edit-coffee', '/coffee/edit/c1', 1400],
  ['new-coffee', '/coffee/new', 1400],
  ['analytics', '/analytics', 1900],
  ['profile', '/profile', 1200],
];
const ROUTES = flowsFile ? JSON.parse(readFileSync(flowsFile, 'utf8')) : SCREENS;

// axe-core, when installed (it's a devDependency)
let AXE = null;
try { AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8'); } catch { /* skip the audit */ }

// --- headless Chromium over the DevTools protocol
const DEBUG_PORT = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn('chromium', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', `--remote-debugging-port=${DEBUG_PORT}`, `--user-data-dir=${join(out, '.profile')}`, 'about:blank'], { stdio: 'ignore' });
let targets = [];
for (let i = 0; i < 50 && !targets.length; i++) {
  try { targets = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`)).json(); } catch { /* starting */ }
  await new Promise((r) => setTimeout(r, 200));
}
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let seq = 0;
const pending = new Map();
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++seq;
  pending.set(id, { resolve, reject });
  ws.send(JSON.stringify({ id, method, params }));
});
const writes = [];
ws.addEventListener('message', async ({ data }) => {
  const msg = JSON.parse(data);
  if (msg.id) {
    const p = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) p.reject(new Error(msg.error.message)); else p.resolve(msg.result);
    return;
  }
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    console.error('  console.error:', msg.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 300));
  }
  if (msg.method !== 'Fetch.requestPaused') return;
  const { requestId, request } = msg.params;
  const cors = [
    { name: 'access-control-allow-origin', value: '*' },
    { name: 'access-control-allow-headers', value: request.headers['Access-Control-Request-Headers'] ?? 'authorization, apikey, content-type, x-client-info, accept-profile, prefer' },
    { name: 'access-control-allow-methods', value: 'GET, POST, PATCH, DELETE, OPTIONS' },
  ];
  if (request.method === 'OPTIONS') {
    await send('Fetch.fulfillRequest', { requestId, responseCode: 204, responseHeaders: cors });
    return;
  }
  const u = new URL(request.url);
  if (request.method !== 'GET') writes.push(`${request.method} ${u.pathname}${u.search} ${request.postData ?? ''}`);
  const body = answer(request.url, request.method, request.headers);
  await send('Fetch.fulfillRequest', {
    requestId,
    responseCode: 200,
    responseHeaders: [...cors, { name: 'content-type', value: body?.binary ? 'image/png' : 'application/json' }],
    body: (body?.binary ?? Buffer.from(JSON.stringify(body ?? null))).toString('base64'),
  });
});

await send('Page.enable');
await send('Runtime.enable');
await send('Fetch.enable', { patterns: [{ urlPattern: '*supabase.co*' }] });
await send('Page.addScriptToEvaluateOnNewDocument', {
  source: `try { localStorage.setItem('sb-${ref}-auth-token', ${JSON.stringify(JSON.stringify(SESSION))}); } catch {}`,
});

const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

for (const [name, path, height, steps = []] of ROUTES) {
  if (only.length && !only.includes(name)) continue;
  await send('Emulation.setDeviceMetricsOverride', { width: 402, height, deviceScaleFactor: 1, mobile: true });
  writes.push(`# ${name}`);
  await send('Page.navigate', { url: `http://localhost:${port}${path}` });
  await sleep(3500);
  for (const step of steps) {
    if (step.click && !(await evaluate(`(() => { const want = ${JSON.stringify(step.click)}; const el = [...document.querySelectorAll('[role=button],[role=radio],[role=link]')].find(e => e.getAttribute('aria-label') === want || e.textContent.trim() === want); if (!el) return false; el.click(); return true; })()`))) {
      console.log(`  ${name}: no button "${step.click}"`);
    }
    if (step.type) {
      const [label, text] = step.type;
      if (!(await evaluate(`(() => { const el = [...document.querySelectorAll('input,textarea')].find(e => (e.getAttribute('aria-label')||'').startsWith(${JSON.stringify(label)})); if (!el) return false; el.focus(); return true; })()`))) {
        console.log(`  ${name}: no field "${label}"`);
      }
      await send('Input.insertText', { text });
    }
    if (step.wait) await sleep(step.wait);
    if (step.shot) {
      console.log(`  ${name}-${step.shot}: ${await evaluate('location.pathname + location.search')}`);
      const { data } = await send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(out, `${name}-${step.shot}.png`), Buffer.from(data, 'base64'));
      writeFileSync(join(out, `${name}-${step.shot}.values.txt`), await evaluate(`[...document.querySelectorAll('input,textarea')].map(e => (e.getAttribute('aria-label')||'').slice(0,30) + '=' + e.value).join('\\n')`));
    }
    await sleep(400);
  }
  if (steps.length) await sleep(1500);
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(out, `${name}.png`), Buffer.from(data, 'base64'));
  writeFileSync(join(out, `${name}.a11y.txt`), await evaluate(`[...document.querySelectorAll('[aria-label],[role],[aria-checked],[aria-expanded]')].map(e => [e.getAttribute('role'), e.getAttribute('aria-label'), e.getAttribute('aria-checked'), e.getAttribute('aria-expanded')].join(' | ')).join('\\n')`));
  let audit = 'axe-core not installed';
  if (AXE) {
    await evaluate(AXE);
    const found = await evaluate(`axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'best-practice'] }).then(r => r.violations.map(v => v.id + ' (' + v.nodes.length + ')'))`);
    audit = found.length ? found.join(', ') : 'clean';
  }
  console.log(`${name}: ${path} -> ${await evaluate('location.pathname + location.search')}  [axe: ${audit}]`);
}
writeFileSync(join(out, 'writes.txt'), writes.join('\n'));
ws.close();
chrome.kill();
server.close();
