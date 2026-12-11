  (function () {
    var root = document.querySelector('[data-site-nav]');
    if (!root) return;
    var api = root.getAttribute('data-nav-api') || '/api/site-nav';
    var fp = root.getAttribute('data-fp') || '';
    var pin = root.getAttribute('data-pin') || '';
    var phone = root.getAttribute('data-phone') || '';

    function esc(value) {
      return String(value || '').replace(/[&<>"']/g, function (ch) {
        return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
      });
    }

    function contactHtml(contact, accordion) {
      if (!contact) return '';
      var lines = (contact.addressLines || []).map(esc).join('<br />');
      var inner =
        '<a href="' + esc(contact.addressHref) + '" target="_blank" rel="noopener noreferrer" class="ft-contact">' +
        '<img src="' + esc(pin) + '" alt="" class="ft-icon ft-pin" width="22" height="22" loading="lazy" decoding="async" />' +
        '<span>' + lines + '</span></a>' +
        '<a href="' + esc(contact.phoneHref) + '" class="ft-link ft-icon-link">' +
        '<img src="' + esc(phone) + '" alt="" class="ft-icon" width="22" height="22" loading="lazy" decoding="async" />' +
        esc(contact.phoneLabel) + '</a>' +
        '<a href="' + esc(contact.emailHref) + '" class="ft-link">' + esc(contact.emailLabel) + '</a>';
      if (accordion) {
        return '<details class="acc" data-contact><summary class="ft-label">Contact</summary><div class="acc-contact">' + inner + '</div></details>';
      }
      return '<div class="col" data-ft-contact><p class="ft-label">Contact</p>' + inner + '</div>';
    }

    fetch(api)
      .then(function (res) { return res.json(); })
      .then(function (data) {
        if (!data || data.fingerprint === fp || !data.footer) return;
        var footer = data.footer;
        var socials = root.querySelector('[data-ft-socials]');
        if (socials) {
          socials.innerHTML = (footer.socials || []).map(function (s) {
            return '<a href="' + esc(s.href) + '" target="_blank" rel="noopener" aria-label="' + esc(s.label) + '" class="ft-social">' +
              '<img src="' + esc(s.src) + '" alt="' + esc(s.alt) + '" width="48" height="48" loading="lazy" decoding="async" /></a>';
          }).join('');
        }
        var cta = root.querySelector('[data-ft-cta]');
        if (cta) {
          if (footer.cta) {
            cta.hidden = false;
            cta.classList.remove('is-empty');
            cta.setAttribute('href', footer.cta.href);
            cta.textContent = footer.cta.label;
          } else {
            cta.hidden = true;
            cta.textContent = '';
          }
        }
        var cols = root.querySelector('[data-ft-cols]');
        if (cols) {
          var n = (footer.columns || []).length + (footer.contact ? 1 : 0);
          cols.style.gridTemplateColumns = 'repeat(' + Math.max(n, 1) + ', minmax(0, 1fr))';
          cols.innerHTML = (footer.columns || []).map(function (col) {
            return '<div class="col"><p class="ft-label">' + esc(col.heading) + '</p>' +
              (col.links || []).map(function (link) {
                return '<a href="' + esc(link.href) + '" class="ft-link">' + esc(link.label) + '</a>';
              }).join('') + '</div>';
          }).join('') + contactHtml(footer.contact, false);
        }
        var acc = root.querySelector('[data-footer-acc]');
        if (acc) {
          acc.innerHTML = (footer.columns || []).map(function (col) {
            return '<details class="acc"><summary class="ft-label">' + esc(col.heading) + '</summary>' +
              (col.links || []).map(function (link) {
                return '<a href="' + esc(link.href) + '" class="ft-link">' + esc(link.label) + '</a>';
              }).join('') + '</details>';
          }).join('') + contactHtml(footer.contact, true);
        }
        var legal = root.querySelector('[data-ft-legal]');
        if (legal) {
          var required = [
            { id: 'accessibility', label: 'ACCESSIBILITY', href: '/accessibility' },
            { id: 'do-not-sell', label: 'DO NOT SELL OR SHARE MY PERSONAL INFORMATION', href: '/do-not-sell' }
          ];
          var links = (footer.legal || []).slice();
          var hrefs = {};
          var ids = {};
          links.forEach(function (link) {
            ids[link.id] = true;
            hrefs[String(link.href || '').replace(/\/+$/, '') || '/'] = true;
          });
          required.forEach(function (link) {
            if (!ids[link.id] && !hrefs[link.href]) links.push(link);
          });
          var html = '';
          var cookieDone = false;
          function pipe() {
            return html ? '<span aria-hidden="true">|</span>' : '';
          }
          links.forEach(function (link) {
            if (!cookieDone && (link.id === 'do-not-sell' || String(link.href || '').indexOf('/do-not-sell') !== -1)) {
              html += pipe() + '<button type="button" class="ft-legal" data-cookie-settings>COOKIE SETTINGS</button>';
              cookieDone = true;
            }
            html += pipe() + '<a href="' + esc(link.href) + '" class="ft-legal">' + esc(link.label) + '</a>';
          });
          if (!cookieDone) {
            html += pipe() + '<button type="button" class="ft-legal" data-cookie-settings>COOKIE SETTINGS</button>';
          }
          legal.innerHTML = html;
        }
      })
      .catch(function () {});
  })();
