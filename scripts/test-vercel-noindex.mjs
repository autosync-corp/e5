import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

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

const vercel = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8'));
const robots = readFileSync(join(root, 'public/robots.txt'), 'utf8');
const vercelRobots = readFileSync(join(root, 'public/robots-vercel.txt'), 'utf8');
const layout = readFileSync(join(root, 'src/layouts/MainLayout.astro'), 'utf8');
const mw = readFileSync(join(root, 'src/middleware.ts'), 'utf8');
const host = readFileSync(join(root, 'src/core/portal/host.ts'), 'utf8');
const site = readFileSync(join(root, 'src/core/constants/Site.ts'), 'utf8');

const VERCEL_HOST = '(?<h>.*\\.vercel\\.app)';

function hasVercelHost(rule) {
  return rule.has?.some((h) => h.type === 'host' && h.value === VERCEL_HOST);
}

const vercelHeader = vercel.headers.find((h) => h.source === '/(.*)' && hasVercelHost(h));
const vercelRewrite = vercel.rewrites.find((r) => r.source === '/robots.txt' && hasVercelHost(r));
const vercelRoute = vercel.routes.find((r) => r.src === '^/robots\\.txt$' && hasVercelHost(r));

assert(
  'vercel.json sets X-Robots-Tag noindex on *.vercel.app',
  vercelHeader?.headers?.some((h) => h.key === 'X-Robots-Tag' && h.value === 'noindex, nofollow'),
);

const wwwHeaderRules = vercel.headers.filter((h) => {
  const hosts = (h.has || []).map((x) => x.value);
  return hosts.includes('www.e5wheels.com') || hosts.includes('e5wheels.com');
});
assert(
  'www/e5wheels.com header rules are not the vercel noindex rule',
  wwwHeaderRules.every((h) => !hasVercelHost(h)) &&
    !vercelHeader?.has?.some((h) => String(h.value || '').includes('e5wheels.com')),
);

const hostRe = new RegExp(VERCEL_HOST.replace('(?<h>', '(').replace('\\.', '\\.'), 'i');
assert('regex matches preview host', hostRe.test('e5-git-cursor-vercel-noindex-b1de-e5-wheels.vercel.app'));
assert('regex does not match www.e5wheels.com', !hostRe.test('www.e5wheels.com'));
assert('regex does not match e5wheels.com', !hostRe.test('e5wheels.com'));
assert('regex does not match portal.e5wheels.com', !hostRe.test('portal.e5wheels.com'));

assert(
  'production robots.txt still allows indexing',
  robots.includes('User-agent: *') && robots.includes('Allow: /') && robots.includes('Sitemap: https://www.e5wheels.com/sitemap-index.xml'),
);
assert(
  'vercel robots.txt disallows all',
  vercelRobots.includes('User-agent: *') && vercelRobots.includes('Disallow: /') && !vercelRobots.includes('Allow: /'),
);
assert('robots.txt rewrite on vercel.app hosts', vercelRewrite?.destination === '/robots-vercel.txt');
assert('legacy route rewrite on vercel.app hosts', vercelRoute?.dest === '/robots-vercel.txt');

assert('isVercelHost helper', host.includes("requestHost(request).includes('vercel')") && mw.includes('isVercelHost'));
assert('middleware noindex on vercel hosts', mw.includes('isVercelHost(request)') && mw.includes('noindex(response)'));
assert('middleware serves Disallow robots on vercel hosts', mw.includes('vercelRobots') && mw.includes("pathname === '/robots.txt'"));
assert(
  'MainLayout SSR noindex only when host contains vercel',
  layout.includes("requestHost(Astro.request).includes('vercel')") &&
    layout.includes('vercelNoindex') &&
    layout.includes('(noindex || vercelNoindex)'),
);
assert(
  'canonical origin stays www.e5wheels.com',
  site.includes("SITE_URL = 'https://www.e5wheels.com'") &&
    layout.includes('canonical || new URL(Astro.url.pathname, siteUrl).href'),
);

if (failed) {
  console.error(`${failed} vercel noindex checks failed`);
  process.exit(1);
}
console.log('all vercel noindex checks passed');
