import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import esbuild from 'esbuild';
import { tmpdir } from 'node:os';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function loadBundled(rel) {
  const outfile = join(tmpdir(), `e5-cfg-${Date.now()}-${Math.random().toString(16).slice(2)}.mjs`);
  esbuild.buildSync({
    entryPoints: [join(root, rel)],
    outfile,
    bundle: true,
    format: 'esm',
    platform: 'neutral',
    packages: 'external',
  });
  return import(pathToFileURL(outfile).href);
}

function read(rel) {
  return readFileSync(join(root, rel), 'utf8');
}

let failed = 0;
function assert(label, ok) {
  if (!ok) {
    failed += 1;
    console.error('fail', label);
  } else {
    console.log('ok  ', label);
  }
}

const {
  parseConfigureFeed,
  resolveConfigureLink,
  CONFIGURE_LINKS_URL,
  CONFIGURE_LABEL_FALLBACK,
} = await loadBundled('src/core/configure/feed.ts');

assert(
  'feed URL is the builder endpoint',
  CONFIGURE_LINKS_URL === 'https://e5-wheel-builder.vercel.app/api/configure-links'
);

const liveFeed = parseConfigureFeed({
  master: true,
  label: 'CONFIGURE',
  styles: [
    { slug: 'daytona', enabled: true, url: 'https://e5-wheel-builder.vercel.app/#/daytona' },
    { slug: 'sebring', enabled: true, url: 'https://e5-wheel-builder.vercel.app/#/sebring-ff' },
    { slug: 'sebring-2p', enabled: true, url: 'https://e5-wheel-builder.vercel.app/#/sebring' },
    { slug: 'speedway', enabled: false, url: null },
    { slug: 'talladega', enabled: true, url: 'https://e5-wheel-builder.vercel.app/#/talladega' },
    { slug: 'gt-03', enabled: true, url: 'https://e5-wheel-builder.vercel.app/#/gt-03' },
    { slug: 'gt-01', enabled: false, url: null },
  ],
});

const daytona = resolveConfigureLink(liveFeed, 'daytona');
assert('daytona uses feed url exactly', daytona?.href === 'https://e5-wheel-builder.vercel.app/#/daytona');
assert('daytona uses feed label', daytona?.label === 'CONFIGURE');

const sebring = resolveConfigureLink(liveFeed, 'sebring');
assert('sebring maps to sebring-ff from feed', sebring?.href === 'https://e5-wheel-builder.vercel.app/#/sebring-ff');

const sebring2p = resolveConfigureLink(liveFeed, 'sebring-2p');
assert('sebring-2p maps to #/sebring from feed', sebring2p?.href === 'https://e5-wheel-builder.vercel.app/#/sebring');

assert('speedway disabled has no button', resolveConfigureLink(liveFeed, 'speedway') === null);
assert('gt-01 disabled has no button', resolveConfigureLink(liveFeed, 'gt-01') === null);
assert('missing slug has no button', resolveConfigureLink(liveFeed, 'does-not-exist') === null);
assert('empty slug has no button', resolveConfigureLink(liveFeed, '') === null);

const masterOff = parseConfigureFeed({
  master: false,
  label: 'CONFIGURE',
  styles: [{ slug: 'daytona', enabled: true, url: 'https://example.com/x' }],
});
assert('master false hides every style', resolveConfigureLink(masterOff, 'daytona') === null);

const noLabel = parseConfigureFeed({
  master: true,
  styles: [{ slug: 'daytona', enabled: true, url: 'https://example.com/x' }],
});
assert('missing label falls back to CONFIGURE', resolveConfigureLink(noLabel, 'daytona')?.label === CONFIGURE_LABEL_FALLBACK);

assert('invalid payload is null', parseConfigureFeed(null) === null);
assert('non-object payload is null', parseConfigureFeed('nope') === null);
assert('missing master is null', parseConfigureFeed({ styles: [] }) === null);

const enabledNoUrl = parseConfigureFeed({
  master: true,
  label: 'CONFIGURE',
  styles: [{ slug: 'daytona', enabled: true, url: null }],
});
assert('enabled without url hides button', resolveConfigureLink(enabledNoUrl, 'daytona') === null);

const wheels = read('src/pages/wheels/index.astro');
const modelPage = read('src/core/components/E5ForgedModelPage.astro');
const navbar = read('src/core/components/Navbar.vue');
const hydrate = read('src/core/configure/hydrate.ts');
const feedSrc = read('src/core/configure/feed.ts');
const button = read('src/core/components/ConfigureButton.astro');

assert('wheels listing imports ConfigureButton', wheels.includes("import ConfigureButton from '@/core/components/ConfigureButton.astro'"));
assert('navbar dropdown items untouched', navbar.includes('class="dropdown-item"') && !navbar.includes('ConfigureButton') && !navbar.includes('data-gtm-event="configure"'));
assert('hydrate opens same tab (no target=_blank)', !hydrate.includes('target'));
assert('gtm event is configure', hydrate.includes("setAttribute('data-gtm-event', 'configure')"));
assert('visible text is hardcoded CUSTOMIZE', hydrate.includes("CUSTOMIZE_TEXT = 'CUSTOMIZE'") && hydrate.includes('textContent = CUSTOMIZE_TEXT'));
assert('visible text ignores feed label', !hydrate.includes('textContent = resolved.label'));
assert('feed label is title', hydrate.includes('link.title = resolved.label'));
assert('feed label is aria-label', hydrate.includes("setAttribute('aria-label', resolved.label)"));
assert('customize is a compact text link, not a copied EXPLORE button', hydrate.includes('text-e5-red') && hydrate.includes('hover:underline') && !hydrate.includes('previousElementSibling') && !hydrate.includes('bg-e5-red') && !hydrate.includes('min-w-[220px]'));
assert('no hardcoded builder style URLs', !feedSrc.includes('e5-wheel-builder.vercel.app/#/') && !hydrate.includes('e5-wheel-builder.vercel.app/#/'));
assert('slot is display:contents (no reserved space)', button.includes('display: contents'));
assert('hydrate swallows fetch errors', feedSrc.includes('} catch {') && feedSrc.includes('return null;'));

for (const slug of ['daytona', 'sebring', 'speedway', 'sebring-2p', 'talladega', 'sonoma', 'laguna']) {
  assert(`listing has slot for ${slug}`, wheels.includes(`slug="${slug}"`));
}
for (const slug of ['gt-01', 'gt-02', 'gt-03', 'gt-04']) {
  assert(`gtCards include ${slug}`, wheels.includes(`slug: '${slug}'`));
}
assert('gt listing uses card.slug', wheels.includes('slug={card.slug}'));

assert(
  'daytona explore then configure',
  /EXPLORE DAYTONA[\s\S]{0,80}<ConfigureButton slug="daytona" variant="listing" \/>/.test(wheels)
);
assert(
  'sebring explore then configure',
  /EXPLORE SEBRING[\s\S]{0,80}<ConfigureButton slug="sebring" variant="listing" \/>/.test(wheels)
);
assert(
  'speedway explore then configure slot',
  /EXPLORE SPEEDWAY[\s\S]{0,80}<ConfigureButton slug="speedway" variant="listing" \/>/.test(wheels)
);
assert(
  'sebring-2p explore then configure',
  /EXPLORE SEBRING 2P[\s\S]{0,120}<ConfigureButton slug="sebring-2p" variant="listing" \/>/.test(wheels)
);
assert(
  'talladega explore then configure',
  /EXPLORE TALLADEGA[\s\S]{0,80}<ConfigureButton slug="talladega" variant="listing" \/>/.test(wheels)
);
assert(
  'gt cards use mapped slug',
  /\{card\.cta\}[\s\S]{0,80}<ConfigureButton slug=\{card\.slug\} variant="listing" \/>/.test(wheels)
);

const shopFitment = modelPage.indexOf('data-gtm-event="shop_fitment"');
const cfgDetail = modelPage.indexOf('<ConfigureButton slug={configureSlug} variant="detail" />');
const exploreCta = modelPage.indexOf('{exploreHref ? (');
assert('detail configure sits after shop_fitment', shopFitment !== -1 && cfgDetail !== -1 && shopFitment < cfgDetail);
assert('detail configure sits before explore CTA', cfgDetail < exploreCta);
assert(
  'detail configure is in the shop_fitment stack',
  /flex flex-col gap-3 items-start[\s\S]{0,900}<ConfigureButton slug=\{configureSlug\} variant="detail" \/>[\s\S]{0,400}\{exploreHref \? \(/.test(
    modelPage
  )
);

const daytonaPage = read('src/pages/wheels/daytona.astro');
const sebringPage = read('src/pages/wheels/sebring.astro');
const sebring2pPage = read('src/pages/wheels/sebring-2p.astro');
const speedwayPage = read('src/pages/wheels/speedway.astro');
assert('daytona detail has configure slot', daytonaPage.includes('slug="daytona"'));
assert('sebring detail has configure slot', sebringPage.includes('slug="sebring"'));
assert('sebring-2p detail has configure slot', sebring2pPage.includes('slug="sebring-2p"'));
assert('speedway detail has configure slot', speedwayPage.includes('slug="speedway"'));

if (failed) {
  console.error(`${failed} configure-button checks failed`);
  process.exit(1);
}
console.log('all configure-button checks passed');
