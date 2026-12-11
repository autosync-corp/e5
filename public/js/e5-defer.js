/**
 * Load third-party scripts after first paint so they stay off the critical path.
 * IDs are read from <html data-*> attributes set by MainLayout.
 * GA4 / GTM / Meta Pixel load only after cookie consent (Accept). GPC keeps them off.
 * Bundled via Vite `?url` so the file is hashed under /_astro with a long cache.
 *
 * Do not inline this file as a data: URI. Combined with `is:inline`, a data URI
 * is parser-blocking (`defer` is ignored) and shows up in Lighthouse as a
 * 200ms+ long task attributed to `scheduleTracking()` on www.e5wheels.com.
 */
(function () {
  function loadScript(src) {
    var s = document.createElement('script');
    s.async = true;
    s.src = src;
    document.head.appendChild(s);
  }

  function loadStylesheet(href) {
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = href;
    document.head.appendChild(l);
  }

  function consentAllowsTracking() {
    if (window.E5Consent && typeof window.E5Consent.effective === 'function') {
      return window.E5Consent.effective() === 'accepted';
    }
    return false;
  }

  function loadTracking() {
    if (!consentAllowsTracking()) return;
    var root = document.documentElement;
    var gaId = root.getAttribute('data-ga-id');
    var gtmId = root.getAttribute('data-gtm-id');
    var fbPixelId = root.getAttribute('data-fb-pixel-id');

    if (gtmId && !window.__e5GtmLoaded) {
      window.__e5GtmLoaded = true;
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
      loadScript('https://www.googletagmanager.com/gtm.js?id=' + gtmId);
    }

    if (gaId && !window.__e5GaLoaded) {
      window.__e5GaLoaded = true;
      window.dataLayer = window.dataLayer || [];
      if (typeof window.gtag !== 'function') {
        window.gtag = function () { window.dataLayer.push(arguments); };
      }
      window.gtag('js', new Date());
      window.gtag('config', gaId);
      loadScript('https://www.googletagmanager.com/gtag/js?id=' + gaId);
    }

    if (fbPixelId && !window.__e5FbLoaded) {
      window.__e5FbLoaded = true;
      !function (f, b, e, v, n, t, s) {
        if (f.fbq) return;
        n = f.fbq = function () {
          n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
        };
        if (!f._fbq) f._fbq = n;
        n.push = n;
        n.loaded = !0;
        n.version = '2.0';
        n.queue = [];
        t = b.createElement(e);
        t.async = !0;
        t.src = v;
        s = b.getElementsByTagName(e)[0];
        s.parentNode.insertBefore(t, s);
      }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('init', fbPixelId);
      window.fbq('track', 'PageView');
    }
  }

  function loadBlogFonts() {
    var root = document.documentElement;
    if (!window.__e5FontsLoaded && root.getAttribute('data-blog-fonts') === 'true') {
      window.__e5FontsLoaded = true;
      loadStylesheet('https://fonts.googleapis.com/css2?family=Libre+Franklin:wght@400;500;600;700;800;900&family=Work+Sans:wght@400;500;600;700;800;900&display=swap');
    }
  }

  if ('requestIdleCallback' in window) {
    requestIdleCallback(loadBlogFonts, { timeout: 3000 });
  } else if (document.readyState === 'complete') {
    loadBlogFonts();
  } else {
    window.addEventListener('load', loadBlogFonts);
  }

  function afterLoad(fn) {
    if (document.readyState === 'complete') fn();
    else window.addEventListener('load', fn);
  }

  function scheduleTracking(event) {
    if (!consentAllowsTracking()) return;
    if (window.__e5TrackingScheduled) return;
    window.__e5TrackingScheduled = true;

    var fromConsentChange = !!(event && event.type === 'e5-consent-change');

    function start() {
      if (fromConsentChange) {
        loadTracking();
        return;
      }
      // Returning visitors already have e5_consent=accepted on www.e5wheels.com.
      // requestIdleCallback can fire in the same turn the page goes idle, which
      // is still inside Lighthouse's FCP→TTI window. Wait until load, then a
      // minimum delay, then idle. Analytics still fire without another click.
      setTimeout(function () {
        if ('requestIdleCallback' in window) {
          requestIdleCallback(loadTracking, { timeout: 12000 });
        } else {
          setTimeout(loadTracking, 2500);
        }
      }, 3000);
    }

    if (fromConsentChange) {
      setTimeout(start, 0);
    } else {
      afterLoad(function () { setTimeout(start, 0); });
    }
  }

  window.addEventListener('e5-consent-change', scheduleTracking);
  scheduleTracking();
})();
