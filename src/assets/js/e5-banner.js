  (function () {
    var root = document.getElementById('e5-banner');
    if (!root) return;
    var track = root.querySelector('.e5-banner-track');
    var dotsHost = root.querySelector('.e5-banner-dots');
    var prev = root.querySelector('[data-prev]');
    var next = root.querySelector('[data-next]');
    var live = root.querySelector('[data-live]');
    if (!track) return;
    var slides = [];
    var dots = [];
    var n = 0;
    var i = 0;
    var timer = null;
    var paused = false;
    var filmOpen = false;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var vizRoot = root.querySelector('[data-viz-cycle]');
    var vizFrames = vizRoot ? vizRoot.querySelectorAll('[data-viz-frame]') : [];
    var vizCaption = root.querySelector('[data-viz-caption]');
    var vizTimer = null;
    var vizI = 0;
    var vizLoaded = false;
    var vizHoldMs = 3000;

    function querySlides() {
      slides = root.querySelectorAll('.e5-banner-track [data-slide]');
      dots = dotsHost ? dotsHost.querySelectorAll('[data-dot]') : [];
      n = slides.length;
    }

    function currentHasViz() {
      return !!(slides[i] && slides[i].querySelector('[data-viz-cycle]') && !slides[i].classList.contains('is-static-image'));
    }

    function hydrateLazyMedia(scope) {
      if (!scope) return;
      var skipLocal = scope.classList && scope.classList.contains('is-static-image');
      if (!skipLocal) {
        var sources = scope.querySelectorAll('source[data-srcset]');
        for (var s = 0; s < sources.length; s++) {
          if (!sources[s].getAttribute('srcset')) {
            sources[s].setAttribute('srcset', sources[s].getAttribute('data-srcset'));
          }
        }
      }
      var imgs = scope.querySelectorAll('img[data-src]');
      for (var m = 0; m < imgs.length; m++) {
        if (skipLocal && !imgs[m].hasAttribute('data-banner-override')) continue;
        imgs[m].setAttribute('src', imgs[m].getAttribute('data-src'));
        imgs[m].removeAttribute('data-src');
      }
    }

    function loadViz() {
      if (vizLoaded || !vizFrames.length) return;
      vizLoaded = true;
      hydrateLazyMedia(vizRoot);
    }

    function paintViz() {
      for (var f = 0; f < vizFrames.length; f++) {
        vizFrames[f].classList.toggle('is-active', f === vizI);
      }
      if (vizCaption && vizFrames[vizI]) {
        vizCaption.textContent = vizFrames[vizI].getAttribute('data-combo') || '';
      }
    }

    function stopViz() {
      if (vizTimer) {
        clearInterval(vizTimer);
        vizTimer = null;
      }
    }

    function startViz() {
      if (reduce || !currentHasViz() || !vizFrames.length) return;
      loadViz();
      if (vizTimer) return;
      vizTimer = setInterval(function () {
        vizI = (vizI + 1) % vizFrames.length;
        paintViz();
      }, vizHoldMs);
    }

    function paint(idx) {
      querySlides();
      if (!n) return;
      i = ((idx % n) + n) % n;
      track.style.transform = 'translate3d(' + (-i * 100) + '%,0,0)';
      for (var s = 0; s < n; s++) {
        var hidden = s !== i;
        slides[s].setAttribute('aria-hidden', hidden ? 'true' : 'false');
        slides[s].setAttribute('data-slide', String(s));
        if (hidden) slides[s].setAttribute('inert', '');
        else slides[s].removeAttribute('inert');
        if (dots[s]) {
          dots[s].setAttribute('aria-current', s === i ? 'true' : 'false');
          dots[s].classList.toggle('is-active', s === i);
        }
      }
      if (live) live.textContent = 'Slide ' + (i + 1) + ' of ' + n;
      hydrateLazyMedia(slides[i]);
      if (currentHasViz()) startViz();
      else stopViz();
    }

    function go(idx, fromUser) {
      paint(idx);
      if (fromUser && !paused) restart();
    }

    function stop() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    }

    function start() {
      if (reduce || paused || filmOpen) return;
      stop();
      timer = setInterval(function () { go(i + 1, false); }, 6000);
      startViz();
    }

    function restart() {
      stop();
      start();
    }

    function pause() {
      paused = true;
      stop();
    }

    function resume() {
      if (filmOpen) return;
      paused = false;
      start();
    }

    prev.addEventListener('click', function () { go(i - 1, true); });
    next.addEventListener('click', function () { go(i + 1, true); });
    if (dotsHost) {
      dotsHost.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-dot]');
        if (!btn) return;
        go(Number(btn.getAttribute('data-dot')), true);
      });
    }

    root.addEventListener('mouseenter', pause);
    root.addEventListener('mouseleave', resume);
    root.addEventListener('focusin', pause);
    root.addEventListener('focusout', function (e) {
      if (!root.contains(e.relatedTarget)) resume();
    });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1, true); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1, true); }
    });

    var startX = 0;
    var dx = 0;
    var swiping = false;
    root.addEventListener('pointerdown', function (e) {
      if (e.target.closest('a, button')) return;
      swiping = true;
      startX = e.clientX;
      dx = 0;
    });
    root.addEventListener('pointermove', function (e) {
      if (!swiping) return;
      dx = e.clientX - startX;
    });
    function endSwipe() {
      if (!swiping) return;
      swiping = false;
      if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1), true);
    }
    root.addEventListener('pointerup', endSwipe);
    root.addEventListener('pointercancel', endSwipe);

    var modal = document.getElementById('e5-film-modal');
    var filmFrame = modal ? modal.querySelector('[data-film-frame]') : null;
    var filmId = modal ? modal.getAttribute('data-film-id') || '' : '';
    var lastFocus = null;

    function openFilm() {
      if (!modal || !filmFrame || !filmId) return;
      lastFocus = document.activeElement;
      filmOpen = true;
      pause();
      if (!filmFrame.querySelector('iframe')) {
        var iframe = document.createElement('iframe');
        iframe.setAttribute(
          'src',
          'https://www.youtube-nocookie.com/embed/' + filmId + '?rel=0&modestbranding=1'
        );
        iframe.setAttribute('title', 'E5 Wheels film');
        iframe.setAttribute('allowfullscreen', '');
        iframe.setAttribute(
          'allow',
          'accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
        );
        iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
        filmFrame.appendChild(iframe);
      }
      modal.hidden = false;
      document.documentElement.style.overflow = 'hidden';
      var closeBtn = modal.querySelector('.e5-film-x');
      if (closeBtn) closeBtn.focus();
    }

    function closeFilm() {
      if (!modal || !filmOpen) return;
      filmOpen = false;
      modal.hidden = true;
      if (filmFrame) filmFrame.innerHTML = '';
      document.documentElement.style.overflow = '';
      if (!root.matches(':hover') && !root.contains(document.activeElement)) {
        resume();
      }
      if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    }

    root.addEventListener('click', function (e) {
      if (e.target.closest('[data-film-open]')) {
        e.preventDefault();
        openFilm();
      }
    });
    if (modal) {
      modal.addEventListener('click', function (e) {
        if (e.target && e.target.closest('[data-film-close]')) closeFilm();
      });
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && filmOpen) {
        e.preventDefault();
        closeFilm();
      }
    });

    function setField(el, name, text) {
      var node = el.querySelector('[data-field="' + name + '"]');
      if (!node) return;
      if (name === 'subtitle-wrap') {
        node.hidden = !text;
        return;
      }
      node.hidden = !text;
      if (name !== 'body') node.textContent = text || '';
    }

    var OPT_WIDTHS = [400, 640, 750, 828, 1080, 1280, 1920];
    function isBlob(url) {
      return typeof url === 'string' && /blob\.vercel-storage\.com\//i.test(url);
    }
    function optUrl(url, w) {
      var host = location.hostname;
      if (host === 'localhost' || host === '127.0.0.1') return url;
      return '/_vercel/image?url=' + encodeURIComponent(url) + '&w=' + w + '&q=75';
    }
    function optSrcset(url) {
      return OPT_WIDTHS.map(function (w) { return optUrl(url, w) + ' ' + w + 'w'; }).join(', ');
    }
    function applyOverride(el, url, alt, high) {
      var override = el.querySelector('[data-banner-override]');
      if (!override) return;
      if (!url) {
        el.classList.remove('is-static-image');
        override.hidden = true;
        override.removeAttribute('src');
        override.removeAttribute('srcset');
        override.removeAttribute('data-src');
        override.setAttribute('fetchpriority', 'low');
        override.setAttribute('loading', 'lazy');
        return;
      }
      el.classList.add('is-static-image');
      override.hidden = false;
      override.alt = alt || '';
      var blob = isBlob(url);
      var nextSrc = blob ? optUrl(url, 1280) : url;
      var nextSrcset = blob ? optSrcset(url) : '';
      if (high) {
        if (nextSrcset) override.srcset = nextSrcset;
        else override.removeAttribute('srcset');
        override.src = nextSrc;
        override.removeAttribute('data-src');
        override.setAttribute('fetchpriority', 'high');
        override.setAttribute('loading', 'eager');
        override.setAttribute('decoding', 'sync');
      } else {
        if (!override.getAttribute('src')) override.setAttribute('data-src', url);
        else {
          if (nextSrcset) override.srcset = nextSrcset;
          override.src = nextSrc;
        }
        override.setAttribute('fetchpriority', 'low');
        override.setAttribute('loading', 'lazy');
      }
    }

    function rebuildDots(items) {
      if (!dotsHost) return;
      dotsHost.innerHTML = '';
      for (var d = 0; d < items.length; d++) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'e5-banner-dot' + (d === 0 ? ' is-active' : '');
        btn.setAttribute('data-dot', String(d));
        btn.setAttribute('aria-label', 'Go to slide ' + (d + 1) + ': ' + (items[d].title || ''));
        btn.setAttribute('aria-current', d === 0 ? 'true' : 'false');
        dotsHost.appendChild(btn);
      }
    }

    function fillSlide(el, slide, high) {
      setField(el, 'kicker', slide.kicker);
      setField(el, 'title', slide.title);
      setField(el, 'subtitle', slide.subtitle);
      setField(el, 'subtitle-wrap', slide.subtitle);
      setField(el, 'code', slide.code);
      var bodyText = el.querySelector('[data-field="body-text"]');
      var body = el.querySelector('[data-field="body"]');
      if (bodyText) bodyText.textContent = slide.body || '';
      if (body) body.hidden = !slide.body;
      setField(el, 'script', slide.script);
      setField(el, 'credits', slide.credits);
      var cta = el.querySelector('[data-field="cta"]') || el.querySelector('.e5-banner-cta a');
      if (cta) cta.textContent = slide.cta || '';
      var link = el.querySelector('.e5-banner-cta a');
      if (link && slide.href) link.setAttribute('href', slide.href);
      var img = el.querySelector('.e5-banner-picture img');
      if (img && slide.alt) img.setAttribute('alt', slide.alt);
      applyOverride(el, slide.imageUrl || '', slide.alt || '', high);
    }

    function applyLiveSlides(payload) {
      if (!payload || !payload.slides || !payload.slides.length) return false;
      if (payload.fingerprint && payload.fingerprint === root.getAttribute('data-slides-fp')) return false;
      var incoming = payload.slides;
      var byId = {};
      var existing = root.querySelectorAll('.e5-banner-track [data-slide]');
      for (var e = 0; e < existing.length; e++) {
        byId[existing[e].getAttribute('data-slide-id')] = existing[e];
      }
      var proto = null;
      for (var p = 0; p < existing.length; p++) {
        if (existing[p].getAttribute('data-layout') === 'promo') {
          proto = existing[p];
          break;
        }
      }
      proto = proto || existing[0];
      var used = {};
      for (var s = 0; s < incoming.length; s++) {
        var slide = incoming[s];
        var el = byId[slide.id];
        if (!el && proto) el = proto.cloneNode(true);
        if (!el) continue;
        el.setAttribute('data-slide-id', slide.id);
        el.setAttribute('data-layout', slide.layout || el.getAttribute('data-layout') || 'promo');
        fillSlide(el, slide, s === 0);
        track.appendChild(el);
        used[slide.id] = true;
      }
      var leftover = root.querySelectorAll('.e5-banner-track [data-slide]');
      for (var l = 0; l < leftover.length; l++) {
        var id = leftover[l].getAttribute('data-slide-id');
        if (!used[id]) leftover[l].remove();
      }
      rebuildDots(incoming);
      return true;
    }

    querySlides();
    if (!n) return;
    paint(0);
    start();

    var api = root.getAttribute('data-slides-api');
    function pullLive() {
      if (!api) return;
      fetch(api, { credentials: 'omit' })
        .then(function (res) { return res.ok ? res.json() : null; })
        .then(function (data) {
          if (applyLiveSlides(data)) {
            paint(0);
            start();
          }
        })
        .catch(function () {});
    }
    if (api) {
      if ('requestIdleCallback' in window) requestIdleCallback(pullLive, { timeout: 2500 });
      else setTimeout(pullLive, 1);
    }
  })();
