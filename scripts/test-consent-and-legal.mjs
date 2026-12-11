import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

let failed = 0;
function assert(label, ok) {
  if (!ok) {
    failed += 1;
    console.error('fail', label);
  } else {
    console.log('ok  ', label);
  }
}

const layout = read('src/layouts/MainLayout.astro');
const defer = read('src/assets/js/e5-defer.js');
const banner = read('src/core/components/CookieBanner.astro');
const footer = read('src/core/components/Footer.astro');
const nav = read('src/core/portal/nav.ts');
const privacy = read('src/pages/privacy-policy.astro');
const terms = read('src/pages/terms-and-conditions.astro');
const dns = read('src/pages/do-not-sell.astro');
const a11y = read('src/pages/accessibility.astro');
const mw = read('src/middleware.ts');
const vercel = read('vercel.json');
const html = read('src/core/portal/html.ts');
const events = read('src/core/services/EventsService.ts');
const eventPage = read('src/core/components/EventPage.astro');
const upcoming = read('src/pages/events/upcoming.astro');
const about = read('src/pages/about-us.astro');
const slides = read('src/core/portal/slides.ts');

assert('no gtag config before consent', !layout.includes("gtag('config'"));
assert('no GTM noscript iframe', !layout.includes('googletagmanager.com/ns.html'));
assert('no Meta noscript pixel', !layout.includes('facebook.com/tr?id='));
assert('default GTM and pixel ids', layout.includes('GTM-NHFPDTJ7') && layout.includes('754148749448686'));
assert('defer waits for consent', defer.includes("effective() === 'accepted'") && defer.includes('e5-consent-change'));
assert('defer does not load on pointerdown', !defer.includes('pointerdown'));
assert('defer does not force tracking during first 4s', !defer.includes('timeout: 4000') && defer.includes('timeout: 12000') && defer.includes('}, 3000)'));
assert('accept still loads tracking after consent-change', defer.includes("event.type === 'e5-consent-change'"));
assert('banner is bottom bar not modal', banner.includes('We use cookies.') && banner.includes('e5-cookie-banner') && banner.includes('role="region"'));
assert('consent key e5_consent 12 months', banner.includes("KEY = 'e5_consent'") && banner.includes('60 * 60 * 24 * 365'));
assert('GPC honored', banner.includes('globalPrivacyControl'));
assert('footer cookie settings', footer.includes('COOKIE SETTINGS') && footer.includes('data-cookie-settings'));
assert('footer do not sell and accessibility', footer.includes('DO_NOT_SELL_ROUTE') && footer.includes('ACCESSIBILITY_ROUTE') && nav.includes('DO NOT SELL OR SHARE MY PERSONAL INFORMATION'));
assert('GM notice', footer.includes('not affiliated with, sponsored by, or endorsed by General Motors'));
assert('privacy placeholders kept', privacy.includes('[mailing address – CONFIRM]') && privacy.includes('[retention period – CONFIRM; suggested placeholder: 7 years]') && privacy.includes('[CONFIRM: 3]') && privacy.includes('[CONFIRM: 90]'));
assert('terms placeholders kept', terms.includes('[order confirmation / receipt of deposit – CONFIRM]') && terms.includes('[Deposit/payment terms – CONFIRM') && terms.includes('[CONFIRM exact cut-off and any fee]') && terms.includes('[Florida – CONFIRM; previous terms said only "laws of United States"]') && terms.includes('[Miami-Dade County, Florida – CONFIRM]') && terms.includes('[mailing address – CONFIRM]'));
assert('terms made-to-order section', terms.includes('Made-to-order products and custom sales') && terms.includes('id="shipping"'));
assert('do-not-sell opt out', dns.includes('Opt out of sale/sharing') && dns.includes('Your opt-out choice has been saved on this browser.'));
assert('accessibility statement', a11y.includes('WCAG) 2.1, Level AA') && a11y.includes('Last reviewed: December 8, 2026'));
assert('blog link rewrites', html.includes('/contact-us') && html.includes('/e5-visualizer') && html.includes('rewriteLegacySiteHrefs'));
assert('contact and visualize redirects', mw.includes("'/contact': '/contact-us'") && mw.includes("'/visualize': '/e5-visualizer'") && vercel.includes('"/contact"') && vercel.includes('"/visualize"'));
assert('past events skip RSVP', events.includes('isPastEvent') && eventPage.includes('Past Event') && eventPage.includes('showForm') && upcoming.includes("Astro.redirect('/events'"));
assert('about-us claims', about.includes('Decades of Wheel Industry Experience') && about.includes('creating custom forged Corvette wheels built to the highest standards we can achieve') && about.includes('engineered to the SAE J2530') && !about.includes('40+ Years of Wheel Industry Excellence') && !about.includes('meet or exceed'));
assert('GT.03 not in-stock', slides.includes('MADE TO ORDER · ESTIMATED 6-WEEK LEAD TIME') && slides.includes('publicHomepageSlideCopy') && slides.includes('IN-STOCK'));

if (failed) {
  console.error(`${failed} consent/legal checks failed`);
  process.exit(1);
}
console.log('all consent/legal checks passed');
