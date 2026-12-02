import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { randomBytes, scrypt } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let failed = 0;

function assert(label, ok) {
  if (!ok) {
    failed += 1;
    console.error('fail', label);
  } else {
    console.log('ok  ', label);
  }
}

function read(rel) {
  return readFileSync(join(root, rel), 'utf8');
}

const page = read('src/pages/portal/index.astro');
const dash = read('src/core/portal/dashboard.ts');
const slides = read('src/core/portal/slides.ts');
const nav = read('src/core/portal/nav.ts');
const sales = read('src/core/portal/sales.ts');
const galleries = read('src/core/portal/galleries.ts');
const vehicles = read('src/core/stats/vehicles.ts');
const beacon = read('src/pages/api/stats/vehicle.ts');
const publicLayout = read('src/layouts/MainLayout.astro');
const selector = read('src/core/components/VehicleSelector.vue');
const layout = read('src/layouts/PortalLayout.astro');
const fonts = read('src/assets/fonts/fonts.css');
const compare = JSON.parse(read('src/data/performance/compare.json'));
const docs = read('docs/PORTAL.md');

assert('dashboard helper exists', existsSync(join(root, 'src/core/portal/dashboard.ts')));
assert('cluster markup lives on the dashboard', page.includes('data-cluster') && page.includes('data-tile="performance"') && page.includes('data-tile="sales"') && page.includes('data-tile="slides"') && page.includes('data-tile="galleries"') && page.includes('data-tile="blog"') && page.includes('data-tile="links"') && page.includes('data-tile="corvettes"'));
assert('dashboard uses GET peeks not seed writes', dash.includes('peekHomepageSlides') && dash.includes('peekSiteNav') && dash.includes('peekSalesSnapshot') && dash.includes('loadPortalGalleryStats') && dash.includes('peekVehicleStats') && !dash.includes('redis.set') && !dash.includes('recordVehicleStat') && !dash.includes('saveHomepageSlides') && !dash.includes('saveSiteNav'));
assert('top corvettes uses new stats keys only', vehicles.includes('e5:stats:vehicle-lookups:v1') && vehicles.includes(':lookups:') && vehicles.includes(':searches:') && !vehicles.includes('e5:portal:galleries') && !beacon.includes('e5:portal:galleries'));
const peekVehicleFn = vehicles.split('export async function peekVehicleStats')[1]?.split('async function attachFactoryThumbs')[0] || '';
assert('dashboard peek never writes vehicle stats', peekVehicleFn.includes('hgetall') && !peekVehicleFn.includes('hincrby') && !peekVehicleFn.includes('.set(') && !peekVehicleFn.includes('.incr'));
assert('maps generation and shop fitment paths', vehicles.includes("id: 'c8-z06'") && vehicles.includes("id: 'c7-grand-sport'") && vehicles.includes("id: 'c8-e-ray'") && vehicles.includes('parseWheelUrl') && vehicles.includes('corvetteIdFromPath'));
assert('factory autosync thumbs not ai', vehicles.includes('api.autosyncstudio.com/vehicles') && vehicles.includes("source: 'vvs'") && vehicles.includes('i-img') && vehicles.includes('vehicles.autosyncstudio.com/webp') && !vehicles.includes('openai') && !vehicles.includes('dall-e') && !page.includes('openai'));
assert('collecting-since empty state', page.includes('Collecting data since') && page.includes('cv-empty') && vehicles.includes("VEHICLE_STATS_STARTED = '2026-12-01'"));
assert('period toggle 7/30', page.includes('cvHref(7)') && page.includes('cvHref(30)') && vehicles.includes("raw === '7' ? 7 : 30"));
assert('top corvettes sits below summary tiles', page.indexOf('class="cluster-grid"') < page.indexOf('data-tile="corvettes"') && page.indexOf('data-tile="corvettes"') > page.indexOf('data-tile="links"'));
assert('top corvettes is a compact strip', page.includes('cv-strip') && !page.includes('cv-list') && !page.includes('cv-share'));
assert('dashboard is a light cluster', page.includes('background: #fff') && page.includes('--card: #f6f6f7') && page.includes('--line: #e5e5e5') && page.includes('color: var(--e5-black)') && !page.includes('repeating-linear-gradient'));
assert('public tracking is non-visual beacon', publicLayout.includes("kind: 'search'") && publicLayout.includes('/api/stats/vehicle') && publicLayout.includes('sendBeacon') && selector.includes("kind: 'lookup'") && selector.includes('@change="onVehiclePicked"') && !selector.includes('trackVehicleLookup(selectedOption'));
assert('docs flag public tracking go-live', docs.includes('Public tracking (needs Dave go-live)') && docs.includes('e5:stats:vehicle-lookups:v1'));
assert('slide peek never writes redis', slides.includes('export async function peekHomepageSlides') && /export async function peekHomepageSlides[\s\S]*?export async function loadHomepageSlides/.test(slides) && !/export async function peekHomepageSlides[\s\S]*?redis\.set/.test(slides.split('export async function loadHomepageSlides')[0]));
assert('nav peek never writes redis', nav.includes('export async function peekSiteNav') && !/export async function peekSiteNav[\s\S]*?redis\.set/.test(nav.split('export async function loadSiteNav')[0]));
assert('sales peek never writes redis cache', sales.includes('export async function peekSalesSnapshot') && /export async function peekSalesSnapshot[\s\S]*?memory\.set/.test(sales) && !/export async function peekSalesSnapshot[\s\S]*?writeCache/.test(sales.split('export async function loadSalesSnapshot')[0]));
const galleryStatsFn = galleries.split('export async function loadPortalGalleryStats')[1]?.split('export async function loadPortalGalleries')[0] || '';
assert('gallery stats are GET overlay only', galleries.includes('loadPortalGalleryStats') && galleryStatsFn.includes('loadOverlay') && !galleryStatsFn.includes('redis.set'));
assert('gauges are inline svg', page.includes('<svg') && page.includes('speedo') && !page.includes('chart.js') && !page.includes('Chart.js') && !page.includes("from 'd3") && !page.includes('recharts'));
assert('existing Franklin Gothic only', page.includes('Franklin Gothic') && !/font-family:\s*'[^']+'/i.test(page.replace(/Franklin Gothic (?:Heavy|Demi|Book|Medium)/g, '')) && layout.includes("font-family: 'Franklin Gothic Book'") && fonts.includes('Franklin Gothic Heavy'));
assert('not-connected sales copy exists', page.includes('Not connected') && !page.includes('GoHighLevel') && !page.includes('GHL'));
assert('price editing still forbidden', page.includes('not editable'));
assert('compare snapshot still Dec 1 vs Nov 1', compare.baseline_date === '2026-11-01' && compare.latest_date === '2026-12-01');

const password = 'portal-test-pass';
const N = 16384;
const r = 8;
const p = 1;
const keylen = 32;
const salt = randomBytes(16);
const derived = await scryptAsync(password, salt, keylen, { N, r, p });
const hash = `scrypt$${N}$${r}$${p}$${salt.toString('base64url')}$${derived.toString('base64url')}`;
const secret = 'portal-test-session-secret-32bytes!!';
const PORT = process.env.PORTAL_DASH_TEST_PORT || '8798';
const BASE = `http://127.0.0.1:${PORT}`;

function waitForServer(child) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('astro did not start')), 90000);
    let buf = '';
    const onData = (chunk) => {
      buf += chunk.toString();
      if (buf.includes(`127.0.0.1:${PORT}`) && /ready in/i.test(buf)) {
        clearTimeout(timer);
        child.stdout?.off('data', onData);
        child.stderr?.off('data', onData);
        resolve();
      }
    };
    child.stdout?.on('data', onData);
    child.stderr?.on('data', onData);
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code) {
        clearTimeout(timer);
        reject(new Error(`astro exited ${code}\n${buf}`));
      }
    });
  });
}

const child = spawn(process.execPath, [join(root, 'node_modules/astro/bin/astro.mjs'), 'dev', '--host', '127.0.0.1', '--port', PORT], {
  cwd: root,
  env: {
    ...process.env,
    PORTAL_PASSWORD_HASH: hash,
    PORTAL_SESSION_SECRET: secret,
    BROWSER: 'none',
    KV_REST_API_URL: '',
    KV_REST_API_TOKEN: '',
    GHL_PRIVATE_TOKEN: '',
    GHL_LOCATION_ID: '',
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});

try {
  await waitForServer(child);

  const login = await fetch(`${BASE}/portal/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', origin: BASE },
    body: `password=${encodeURIComponent(password)}`,
    redirect: 'manual',
  });
  const setCookie = login.headers.getSetCookie?.() || (login.headers.get('set-cookie') ? [login.headers.get('set-cookie')] : []);
  const sessionCookie = setCookie.find((c) => c.startsWith('e5_portal=')) || '';
  const cookieValue = sessionCookie.split(';')[0].replace('e5_portal=', '');
  assert('login for dashboard', login.status === 302 && cookieValue);

  const res = await fetch(`${BASE}/portal`, { headers: { cookie: `e5_portal=${cookieValue}` } });
  const html = await res.text();
  assert('dashboard cluster renders', res.status === 200 && html.includes('data-cluster') && html.includes('Dashboard'));
  assert('every nav section has a tile', html.includes('data-tile="slides"') && html.includes('data-tile="links"') && html.includes('data-tile="blog"') && html.includes('data-tile="galleries"') && html.includes('data-tile="performance"') && html.includes('data-tile="sales"') && html.includes('data-tile="corvettes"'));
  assert('tiles link to sections', html.includes('href="/portal/slides"') && html.includes('href="/portal/links"') && html.includes('href="/portal/blog"') && html.includes('href="/portal/galleries"') && html.includes('href="/portal/performance"') && html.includes('href="/portal/sales"'));
  assert('top corvettes collecting state without redis', html.includes('Top Corvettes') && html.includes('Collecting data since December 1, 2026') && html.includes('data-cv-has="0"') && html.includes('data-cv-days="30"') && !html.includes('data-cv-id=') && !html.includes('Lookups are counted when'));
  assert('rendered dashboard is light', html.includes('#f6f6f7') && html.includes('#e5e5e5') && html.includes('#fff'));
  assert('top corvettes period links', html.includes('cv=7') && html.includes('cv=30'));

  const beacon = await fetch(`${BASE}/api/stats/vehicle`, {
    method: 'POST',
    headers: { 'content-type': 'text/plain', origin: BASE },
    body: JSON.stringify({ kind: 'lookup', id: 'c8-z06' }),
  });
  assert('vehicle stats beacon is 204', beacon.status === 204);

  let genPage;
  let genHtml = '';
  for (let i = 0; i < 5; i += 1) {
    genPage = await fetch(`${BASE}/generations/c8/c8-z06`);
    genHtml = await genPage.text();
    if (genPage.status === 200 && genHtml.includes('/api/stats/vehicle')) break;
    await new Promise((r) => setTimeout(r, 400));
  }
  assert('generation trim page has non-visual search beacon', genPage?.status === 200 && genHtml.includes('/api/stats/vehicle') && genHtml.includes('sendBeacon') && !genHtml.includes('data-tile="corvettes"'));

  const seven = await fetch(`${BASE}/portal?cv=7`, { headers: { cookie: `e5_portal=${cookieValue}` } });
  const sevenHtml = await seven.text();
  assert('7-day period is selectable', seven.status === 200 && sevenHtml.includes('data-cv-days="7"') && sevenHtml.includes('Collecting data since'));
  assert('seed slides counts are real', html.includes('Homepage Slides') && html.includes('Active') && html.includes('data-slides-visible="4"') && html.includes('data-slides-hidden="0"'));
  assert('performance gauges show Dec 1 vs Nov 1', html.includes('December 1, 2026') && html.includes('November 1, 2026') && html.includes('>97<') && html.includes('>100<') && html.includes('LCP mobile') && html.includes('CLS mobile'));
  assert('sales is not connected without GHL env', html.includes('data-sales-status="not-connected"') && html.includes('Not connected') && !html.includes('GoHighLevel') && !html.includes('GHL'));
  assert('uses site type', html.includes('Franklin Gothic'));
  assert('accessible gauge text', html.includes('Mobile score 97 out of 100') && html.includes('Desktop score 100 out of 100'));
  assert('no-store on dashboard', (res.headers.get('cache-control') || '').includes('no-store') || html.includes('noindex'));
} finally {
  child.kill('SIGTERM');
}

if (failed) {
  console.error(`${failed} portal dashboard checks failed`);
  process.exit(1);
}
console.log('all portal dashboard checks passed');
