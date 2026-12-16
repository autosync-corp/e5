/**
 * Gallery duplicate-URL and 301 checks.
 * This script only GETs. It must never write Redis key e5:portal:galleries.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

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

const REQUIRED_STATIC_SLUGS = [
  '2025-corvette-z06-black-downtown-sebring',
  'c6-grand-sport',
  '2025-c8-z06',
  '2025-c8-corvette-zr1',
  '2025-c8-corvette-z06-downtown',
  '2025-c8-corvette-z06-cathedral',
  '2025-c8-corvette-z06-blessing-farms',
  '2024-chevrolet-c8-3lt',
  '2024-c8-stingray',
  '2023-corvette-c8-stingray-torch-red-sebring',
  '2023-corvette-c8-stingray-torch-red-daytona',
  '2023-c8-green-stingray',
  'c8-stingray-black-sebring',
  '2023-c8-stingray-daytona',
  '2023-c8-stingray-3lt',
  '2023-c8-corvette-stingray-blue',
  '2019-c7-z06-purple',
  '2019-c7-z06',
  '2017-c7-z06-racing-yellow',
  'c7-z06-sebring',
  '2016-corvette-c7-z06-white',
  '2016-c7-z06-white-with-e5-daytona-gloss-black-wheels',
  '2015-c7-z06-laguna-blue',
  'c7-white',
  '2012-c6-corvette',
  '2012-corvette-c6',
  '2026-c8-z06-white-with-sonoma-brushed-silver-wheels-night-shot',
  '2026-c8-z06-black-and-white-duo-with-sonoma-brushed-silver-wheels',
  '2026-c8-z06-white-with-e5-sonoma-brushed-aluminum-wheels',
];

const WHITE_C7 = '2016-arctic-white-c7-z06-e5-daytona-gloss-black-wheels';
const SEBRING_2P = '2025-black-c8-z06-e5-sebring-2p-forged-gloss-black-with-stainless-steel-lip-wheels';

const redirects = JSON.parse(read('src/data/gallery-static-redirects.json'));
const vercel = JSON.parse(read('vercel.json'));
const seo = read('src/core/portal/gallerySeo.ts');
const store = read('src/core/portal/galleryStore.ts');
const galleries = read('src/core/portal/galleries.ts');
const sync = read('src/core/portal/gallerySync.ts');
const middleware = read('src/middleware.ts');
const page = read('src/pages/gallery/[id].astro');
const sitemap = read('src/pages/sitemap-galleries.xml.ts');
const sitemapImages = read('src/pages/sitemap-gallery-images.xml.ts');
const renameMap = JSON.parse(read('src/data/gallery-seo-rename-map.json'));
const staticData = read('src/pages/gallery/constants/CorvetteGalleryData.ts');
assert('sync does not write portal overlay', !sync.includes('GALLERIES_REDIS_KEY'));

for (const slug of REQUIRED_STATIC_SLUGS) {
  assert(`static data still has ${slug}`, staticData.includes(`"galleryId": "${slug}"`));
  assert(`redirect map has ${slug}`, Boolean(redirects[slug]));
}

assert('2017-c7-stingray redirects to white C7 import', redirects['2017-c7-stingray'] === WHITE_C7);
assert('c7-white redirects to white C7 import', redirects['c7-white'] === WHITE_C7);
assert(
  'c6-grand-sport redirect unchanged',
  redirects['c6-grand-sport'] === '2015-torch-red-c7-stingray-e5-sebring-gloss-black-wheels',
);
assert('Sebring previous SEO slug redirects to import copy', redirects['2025-black-c8-z06-e5-wheels'] === SEBRING_2P);
assert(
  'downtown sebring redirects to Sebring 2P import',
  redirects['2025-corvette-z06-black-downtown-sebring'] === SEBRING_2P,
);

const vercelBySource = new Map(vercel.redirects.map((row) => [row.source, row]));
for (const [from, to] of Object.entries(redirects)) {
  const row = vercelBySource.get(`/gallery/${from}`);
  assert(
    `vercel 301 ${from}`,
    Boolean(row) && row.destination === `/gallery/${to}` && row.permanent === true,
  );
}

assert('middleware 301s dropped gallery slugs', middleware.includes('galleryRedirectTarget') && middleware.includes("pathname.startsWith('/gallery/')"));
assert('detail page 301s dropped slugs before load', page.includes('galleryRedirectTarget') && page.includes('Astro.redirect(`/gallery/${redirectTo}`, 301)'));
assert('store matches previousSlugs and autosyncId', store.includes('previousSlugs') && store.includes('byAutosync') && store.includes('isDroppedStaticSlug'));
assert('public listing uniqueByPublicSlug', galleries.includes('uniqueByPublicSlug') && galleries.includes('loadPublicGalleries'));
assert('sitemaps use loadPublicGalleries', sitemap.includes('loadPublicGalleries') && sitemapImages.includes('loadPublicGalleries'));
assert('sync claims related static and seeds previousSlugs', sync.includes('relatedStaticGalleryIds') && sync.includes('staticSlugsRedirectingTo') && sync.includes('DROPPED_STATIC_SLUGS'));
assert('sync seeds claimed with previousSlugs', sync.includes('item.previousSlugs'));
assert('bare filenames are not photo-map keys', seo.includes('isBareFilename') && seo.includes('photoLookupKeys') && seo.includes('never index them'));
assert('cover lookup qualifies 0.webp by old slug', seo.includes('projectMediaEntry') && seo.includes('/assets/images/gallery/corvette/${oldSlug}/${file}'));

const slugOldToNew = new Map((renameMap.slugs || []).map((row) => [row.old, row.new]));
function publicSlugFor(slug) {
  return slugOldToNew.get(slug) || slug;
}

const staticIds = [...staticData.matchAll(/"galleryId": "([^"]+)"/g)].map((match) => match[1]);
assert('static catalog has 78 ids', staticIds.length === 78);

const remaining = staticIds.filter((id) => !redirects[id]);
const publicUrls = remaining.map((id) => publicSlugFor(id));
const uniquePublic = new Set(publicUrls);
assert(
  'remaining static public URLs are unique',
  uniquePublic.size === publicUrls.length,
);

const sebringSources = Object.entries(redirects).filter(([, dest]) => dest === SEBRING_2P).map(([src]) => src);
assert('Sebring 2P keeps one public URL', sebringSources.includes('2025-corvette-z06-black-downtown-sebring') && sebringSources.includes('2025-black-c8-z06-e5-wheels') && !remaining.includes('2025-corvette-z06-black-downtown-sebring'));

const whiteC7Sources = Object.entries(redirects).filter(([, dest]) => dest === WHITE_C7).map(([src]) => src);
assert(
  'white C7 drops 2017-c7-stingray and c7-white',
  whiteC7Sources.includes('2017-c7-stingray') && whiteC7Sources.includes('c7-white') && !remaining.includes('c7-white') && !remaining.includes('2017-c7-stingray'),
);

function photoLookupKeys(row) {
  const oldPath = String(row.oldPath || '').split('?')[0].replace(/\/+$/, '');
  if (!oldPath) return [];
  const file = oldPath.split('/').pop() || oldPath;
  const slug = row.oldSlug || '';
  const keys = [];
  if (oldPath.includes('/')) keys.push(oldPath);
  if (slug && file) {
    keys.push(`/assets/images/gallery/corvette/${slug}/${file}`);
    keys.push(`/gallery-media/${slug}/${file}`);
  }
  return keys;
}

const bareZero = (renameMap.photos || []).filter((row) => row.oldPath === '0.webp');
assert('rename map has colliding bare 0.webp rows', bareZero.length > 1);
const zeroKeys = new Set();
let collided = false;
for (const row of bareZero) {
  for (const key of photoLookupKeys(row)) {
    if (zeroKeys.has(key)) collided = true;
    zeroKeys.add(key);
  }
}
assert('qualified 0.webp keys do not collide', !collided && ![...zeroKeys].includes('0.webp'));

const PORT = process.env.GALLERY_DEDUPE_TEST_PORT || '8794';
const BASE = `http://127.0.0.1:${PORT}`;

function waitForServer(child) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`astro did not start\n${buf}`)), 120000);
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
  env: { ...process.env, BROWSER: 'none' },
  stdio: ['ignore', 'pipe', 'pipe'],
});

try {
  await waitForServer(child);

  const listing = await fetch(`${BASE}/gallery/vehicles`);
  const listingHtml = await listing.text();
  const ssr = listingHtml.split('id="gallery-ssr"')[1] || listingHtml;
  const hrefs = [...ssr.matchAll(/href="(\/gallery\/[^"]+)"/g)].map((match) => match[1]).filter((href) => href !== '/gallery/vehicles' && !href.includes('/gallery/wheels'));
  const uniqueHrefs = new Set(hrefs);
  assert(`listing has no duplicate public URLs (${hrefs.length} cards)`, listing.status === 200 && hrefs.length > 0 && uniqueHrefs.size === hrefs.length);
  assert('dropped static slugs are not listed', REQUIRED_STATIC_SLUGS.every((slug) => !hrefs.includes(`/gallery/${slug}`)));
  assert('2017-c7-stingray is not listed', !hrefs.includes('/gallery/2017-c7-stingray'));
  assert('Sebring 2P import copy is listed once', hrefs.filter((href) => href === `/gallery/${SEBRING_2P}`).length <= 1);
  assert('white C7 import copy is listed once', hrefs.filter((href) => href === `/gallery/${WHITE_C7}`).length <= 1);
  assert('C6 section heading is present', listingHtml.includes('C6 2005-2013'));
  const C6_LIVE_SLUGS = [
    '2006-c6-stingray',
    '2007-c6-base-black',
    '2012-torch-red-c6-base-e5-daytona-titanium-brushed-wheels',
    '2012-torch-red-c6-base-e5-daytona-titanium-brushed-wheels-2',
    'c6-2012-grand-sport',
  ];
  const headingAt = listingHtml.indexOf('C6 2005-2013');
  for (const slug of C6_LIVE_SLUGS) {
    const href = `/gallery/${slug}`;
    const matches = hrefs.filter((item) => item === href);
    assert(`C6 ${slug} listed once`, matches.length === 1);
    assert(`C6 ${slug} is after the C6 heading`, listingHtml.indexOf(`href="${href}"`) > headingAt);
  }
  assert('C6 partition is on the vehicles page', read('src/pages/gallery/vehicles/index.astro').includes('partitionC6GalleryItems'));
  assert('C6 partition is not on generations C6 pages', !read('src/pages/generations/c6/index.astro').includes('partitionC6GalleryItems'));

  const sitemapRes = await fetch(`${BASE}/sitemap-galleries.xml`);
  const sitemapXml = await sitemapRes.text();
  const locs = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  const galleryLocs = locs.filter((loc) => /\/gallery\/(?!vehicles\b)/.test(loc));
  assert('sitemap gallery URLs are unique', new Set(galleryLocs).size === galleryLocs.length);
  assert('sitemap omits dropped static slugs', REQUIRED_STATIC_SLUGS.every((slug) => !galleryLocs.some((loc) => loc.endsWith(`/gallery/${slug}`))));

  for (const [from, to] of Object.entries(redirects)) {
    const res = await fetch(`${BASE}/gallery/${from}`, { redirect: 'manual' });
    const location = res.headers.get('location') || '';
    assert(
      `301 /gallery/${from} -> /gallery/${to}`,
      res.status === 301 && (location === `/gallery/${to}` || location.endsWith(`/gallery/${to}`)),
    );
  }
} finally {
  child.kill('SIGTERM');
}

if (failed) {
  console.error(`${failed} gallery dedupe checks failed`);
  process.exit(1);
}
console.log('gallery dedupe checks passed');
