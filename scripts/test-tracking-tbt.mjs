import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(join(root, 'src/assets/js/e5-defer.js'), 'utf8');

let failed = 0;
function assert(label, ok) {
  if (!ok) {
    failed += 1;
    console.error('fail', label);
  } else {
    console.log('ok  ', label);
  }
}

function harness({ consent, readyState = 'loading' }) {
  let storedConsent = consent;
  const timers = [];
  const idle = [];
  const scripts = [];
  const listeners = Object.create(null);

  const document = {
    readyState,
    documentElement: {
      getAttribute(name) {
        return {
          'data-ga-id': 'G-TEST',
          'data-gtm-id': 'GTM-TEST',
          'data-fb-pixel-id': '123',
          'data-blog-fonts': null
        }[name];
      }
    },
    createElement() {
      return { async: false, src: '', rel: '', href: '' };
    },
    head: {
      appendChild(el) {
        scripts.push(el.src || el.href);
      }
    },
    getElementsByTagName() {
      return [{
        parentNode: {
          insertBefore(el) {
            scripts.push(el.src);
          }
        }
      }];
    }
  };

  function requestIdleCallback(fn, opts) {
    idle.push({ fn, timeout: opts && opts.timeout });
  }

  const window = {
    E5Consent: {
      effective() {
        return storedConsent;
      }
    },
    requestIdleCallback,
    addEventListener(type, fn) {
      (listeners[type] ||= []).push(fn);
    },
    dispatchEvent(event) {
      (listeners[event.type] || []).forEach((fn) => fn(event));
      return true;
    },
    dataLayer: []
  };

  const ctx = {
    window,
    document,
    setTimeout(fn, ms) {
      timers.push({ fn, ms: ms || 0 });
      return timers.length;
    },
    requestIdleCallback
  };

  vm.runInNewContext(source, ctx);

  return {
    scripts,
    idle,
    fireLoad() {
      document.readyState = 'complete';
      (listeners.load || []).forEach((fn) => fn());
    },
    flushTimers(maxMs) {
      const keep = [];
      const run = [];
      timers.splice(0).forEach((item) => {
        if (maxMs != null && item.ms > maxMs) keep.push(item);
        else run.push(item);
      });
      timers.push(...keep);
      run.forEach((item) => item.fn());
    },
    flushIdle() {
      const batch = idle.splice(0);
      batch.forEach((item) => item.fn());
    },
    accept() {
      storedConsent = 'accepted';
      window.dispatchEvent({ type: 'e5-consent-change' });
    },
    hasGtm() {
      return scripts.some((src) => String(src).includes('gtm.js?id=GTM-TEST'));
    },
    hasGtag() {
      return scripts.some((src) => String(src).includes('gtag/js?id=G-TEST'));
    },
    hasMeta() {
      return scripts.some((src) => String(src).includes('fbevents.js'));
    }
  };
}

{
  const h = harness({ consent: null });
  h.flushTimers();
  h.flushIdle();
  assert('no consent does not inject GTM/gtag/Meta during parse', !h.hasGtm() && !h.hasGtag() && !h.hasMeta());
  h.fireLoad();
  h.flushTimers();
  h.flushIdle();
  assert('no consent does not inject after load', !h.hasGtm() && !h.hasGtag() && !h.hasMeta());
}

{
  const h = harness({ consent: 'accepted', readyState: 'loading' });
  assert('accepted returning visitor does not inject during parse', !h.hasGtm());
  h.flushTimers();
  h.flushIdle();
  assert('accepted returning visitor still waits for load', !h.hasGtm());
  h.fireLoad();
  h.flushTimers(0);
  h.flushIdle();
  assert('accepted returning visitor waits 3s after load before idle', !h.hasGtm());
  h.flushTimers();
  assert('accepted returning visitor waits for idle after the 3s delay', !h.hasGtm());
  h.flushIdle();
  assert('accepted returning visitor injects GTM after load+idle', h.hasGtm());
  assert('accepted returning visitor injects gtag after load+idle', h.hasGtag());
  assert('accepted returning visitor injects Meta after load+idle', h.hasMeta());
}

{
  const h = harness({ consent: null });
  h.accept();
  h.flushTimers();
  assert('Accept click injects GTM without waiting for load', h.hasGtm());
  assert('Accept click injects gtag', h.hasGtag());
  assert('Accept click injects Meta', h.hasMeta());
}

if (failed) process.exit(1);
console.log('all tracking TBT checks passed');
