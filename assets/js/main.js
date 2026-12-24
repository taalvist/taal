/* ============================================================
   TAAL VISTA HOTEL — main.js
   Shared UI behaviour: nav, reveal, calendar, lightbox, forms
   ============================================================ */
(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ------------------------------------------------------------
     Sticky navigation
  ------------------------------------------------------------ */
  var nav = $('#siteNav');
  if (nav) {
    var navTop = nav.offsetTop;
    var lastStuck = null;
    window.addEventListener('scroll', function () {
      var stuck = window.scrollY > navTop + 4;
      if (stuck !== lastStuck) {
        nav.classList.toggle('is-stuck', stuck);
        document.body.style.paddingTop = stuck ? nav.offsetHeight + 'px' : '';
        lastStuck = stuck;
      }
    }, { passive: true });
  }

  /* ------------------------------------------------------------
     Back to top
  ------------------------------------------------------------ */
  var btt = $('#backToTop');
  if (btt) {
    window.addEventListener('scroll', function () {
      btt.classList.toggle('show', window.scrollY > 500);
    }, { passive: true });
    btt.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ------------------------------------------------------------
     Scroll reveal
  ------------------------------------------------------------ */
  var revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && revealEls.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ------------------------------------------------------------
     Animated counters  [data-count]
  ------------------------------------------------------------ */
  var counters = $$('[data-count]');
  if (counters.length && 'IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        cio.unobserve(en.target);
        var target = parseInt(en.target.getAttribute('data-count'), 10);
        var suffix = en.target.getAttribute('data-count-suffix') || '';
        var t0 = null, dur = 1600;
        function step(ts) {
          if (!t0) t0 = ts;
          var p = Math.min((ts - t0) / dur, 1);
          var eased = 1 - Math.pow(1 - p, 3);
          en.target.textContent = Math.round(target * eased) + suffix;
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  /* ------------------------------------------------------------
     Two-month date-range picker
     Attach to input pairs:  data-checkin / data-checkout
     Reads/writes input.dataset.isoValue + visible formatted date.
  ------------------------------------------------------------ */
  var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var DOW = ['Su','Mo','Tu','We','Th','Fr','Sa'];
  var calState = null, calBackdrop = null, calPopup = null;

  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function toISO(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseDate(s) {
    if (!s) return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    var d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(s);
    return isNaN(d) ? null : d;
  }
  function fmtDisplay(d) {
    return d ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
  }
  function today0() { var d = new Date(); d.setHours(0, 0, 0, 0); return d; }

  window.setCalInput = function (input, str) {
    var d = parseDate(str);
    input.dataset.isoValue = d ? toISO(d) : '';
    input.value = d ? fmtDisplay(d) : '';
    input.dispatchEvent(new Event('change', { bubbles: true }));
  };

  function calSave() {
    if (!calState) return;
    calState.in.dataset.isoValue = calState.start ? toISO(calState.start) : '';
    calState.in.value = calState.start ? fmtDisplay(calState.start) : '';
    calState.out.dataset.isoValue = calState.end ? toISO(calState.end) : '';
    calState.out.value = calState.end ? fmtDisplay(calState.end) : '';
  }

  function closeCal() {
    if (calBackdrop) calBackdrop.remove();
    if (calPopup) calPopup.remove();
    calBackdrop = calPopup = calState = null;
  }

  function monthHTML(year, month, allowPrev, allowNext) {
    var t = today0();
    var first = new Date(year, month, 1);
    var dim = new Date(year, month + 1, 0).getDate();
    var html = '<div class="tv-cal-month"><div class="tv-cal-month-head">';
    html += '<button type="button" class="tv-cal-nav prev' + (allowPrev ? '' : ' is-hidden') + '" data-dir="-1" aria-label="Previous month"><i class="bi bi-chevron-left"></i></button>';
    html += '<span class="tv-cal-month-title">' + MONTHS[month] + ' ' + year + '</span>';
    html += '<button type="button" class="tv-cal-nav next' + (allowNext ? '' : ' is-hidden') + '" data-dir="1" aria-label="Next month"><i class="bi bi-chevron-right"></i></button>';
    html += '</div><div class="tv-cal-dow-row">';
    DOW.forEach(function (d) { html += '<span class="tv-cal-dow">' + d + '</span>'; });
    html += '</div><div class="tv-cal-grid">';
    for (var i = 0; i < first.getDay(); i++) html += '<span class="tv-cal-day is-empty"></span>';
    for (var day = 1; day <= dim; day++) {
      var d = new Date(year, month, day);
      var cls = 'tv-cal-day', dis = d < t;
      if (dis) cls += ' is-disabled';
      if (calState.start && toISO(d) === toISO(calState.start)) cls += ' is-start';
      if (calState.end && toISO(d) === toISO(calState.end)) cls += ' is-end';
      if (calState.start && calState.end && d > calState.start && d < calState.end) cls += ' is-inrange';
      if (calState.start && !calState.end && calState.hover && d > calState.start && d < calState.hover) cls += ' is-inrange';
      html += '<button type="button" class="' + cls + '"' + (dis ? ' disabled' : '') + ' data-iso="' + toISO(d) + '">' + day + '</button>';
    }
    html += '</div></div>';
    return html;
  }

  function renderCal() {
    var y = calState.year, m = calState.month;
    var m2 = m === 11 ? 0 : m + 1, y2 = m === 11 ? y + 1 : y;
    var t = today0();
    var isFirst = (y === t.getFullYear() && m === t.getMonth());
    var html = '<div class="tv-cal-head"><span>Select dates</span><button type="button" class="tv-cal-close" aria-label="Close">&times;</button></div>';
    html += '<div class="tv-cal-body">' + monthHTML(y, m, !isFirst, true) + monthHTML(y2, m2, false, true) + '</div>';
    var nights = calState.start && calState.end ? Math.round((calState.end - calState.start) / 86400000) : 0;
    html += '<div class="tv-cal-footer"><span class="tv-cal-nights">' + (nights ? nights + (nights === 1 ? ' night' : ' nights') + ' selected' : 'Select check-in & check-out') + '</span>';
    html += '<div class="tv-cal-footer-actions"><button type="button" class="tv-cal-clear">Clear</button><button type="button" class="tv-cal-done">Done</button></div></div>';
    calPopup.innerHTML = html;
  }

  function openCal(inEl, outEl) {
    closeCal();
    var s = parseDate(inEl.dataset.isoValue), e = parseDate(outEl.dataset.isoValue);
    var base = s || today0();
    calState = { in: inEl, out: outEl, start: s, end: e, hover: null, year: base.getFullYear(), month: base.getMonth() };
    calBackdrop = document.createElement('div');
    calBackdrop.className = 'tv-cal-backdrop';
    calPopup = document.createElement('div');
    calPopup.className = 'tv-cal-popup';
    document.body.appendChild(calBackdrop);
    document.body.appendChild(calPopup);
    renderCal();

    function commitCal() {
      calSave();
      calState.in.dispatchEvent(new Event('change', { bubbles: true }));
      calState.out.dispatchEvent(new Event('change', { bubbles: true }));
      closeCal();
    }

    calBackdrop.addEventListener('click', commitCal);
    calPopup.addEventListener('click', function (ev) {
      var nav = ev.target.closest('.tv-cal-nav');
      if (nav && !nav.classList.contains('is-hidden')) {
        calState.month += +nav.getAttribute('data-dir');
        if (calState.month < 0) { calState.month = 11; calState.year--; }
        if (calState.month > 11) { calState.month = 0; calState.year++; }
        renderCal(); return;
      }
      var day = ev.target.closest('.tv-cal-day[data-iso]');
      if (day && !day.disabled) {
        var d = parseDate(day.getAttribute('data-iso'));
        if (!calState.start || (calState.start && calState.end) || d <= calState.start) {
          calState.start = d; calState.end = null;
        } else {
          calState.end = d;
        }
        renderCal(); return;
      }
      if (ev.target.closest('.tv-cal-clear')) {
        calState.start = calState.end = calState.hover = null;
        calSave();
        calState.in.dispatchEvent(new Event('change', { bubbles: true }));
        calState.out.dispatchEvent(new Event('change', { bubbles: true }));
        renderCal(); return;
      }
      if (ev.target.closest('.tv-cal-done') || ev.target.closest('.tv-cal-close')) {
        commitCal();
      }
    });
    calPopup.addEventListener('mouseover', function (ev) {
      var day = ev.target.closest('.tv-cal-day[data-iso]');
      if (day && calState.start && !calState.end) {
        var iso = day.getAttribute('data-iso');
        if (calState.hoverIso !== iso) {
          calState.hoverIso = iso;
          calState.hover = parseDate(iso);
          renderCal();
        }
      }
    });
    calPopup.addEventListener('mouseleave', function () {
      if (calState && calState.hoverIso) {
        calState.hoverIso = null;
        calState.hover = null;
        renderCal();
      }
    });
  }

  $$('[data-checkin]').forEach(function (inEl) {
    var scope = inEl.closest('form') || inEl.closest('.bookbar') || inEl.closest('.bk-panel') || document;
    var outEl = $('[data-checkout]', scope) || $('[data-checkout]');
    inEl.readOnly = true;
    inEl.addEventListener('click', function () { openCal(inEl, outEl); });
    if (outEl) {
      outEl.readOnly = true;
      outEl.addEventListener('click', function () { openCal(inEl, outEl); });
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && calState) {
      calSave();
      calState.in.dispatchEvent(new Event('change', { bubbles: true }));
      calState.out.dispatchEvent(new Event('change', { bubbles: true }));
      closeCal();
    }
  });

  /* ------------------------------------------------------------
     Availability / booking bar forms  → booking.html
  ------------------------------------------------------------ */
  $$('form[data-bookbar]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ci = $('[data-checkin]', form), co = $('[data-checkout]', form);
      if (!ci.dataset.isoValue) { floatAlert('Please select a check-in date.', 'err'); ci.click(); return; }
      if (!co.dataset.isoValue) { floatAlert('Please select a check-out date.', 'err'); co.click(); return; }
      var params = new URLSearchParams({
        checkin: ci.dataset.isoValue,
        checkout: co.dataset.isoValue,
        adults: ($('[data-adults]', form) || {}).value || '2',
        children: ($('[data-children]', form) || {}).value || '0',
        rooms: ($('[data-rooms]', form) || {}).value || '1'
      });
      var base = form.getAttribute('data-bookbar') || 'booking.html';
      window.location.href = base + '?' + params.toString();
    });
  });

  window.floatAlert = function (msg, kind) {
    var a = document.createElement('div');
    a.className = 'alert-float ' + (kind === 'err' ? 'err' : 'ok');
    a.textContent = msg;
    document.body.appendChild(a);
    setTimeout(function () { a.remove(); }, 4200);
  };

  /* ------------------------------------------------------------
     Gallery: filters + lightbox
  ------------------------------------------------------------ */
  var galItems = $$('.gal-item');
  if (galItems.length) {
    $$('.gal-filter').forEach(function (btn) {
      btn.addEventListener('click', function () {
        $$('.gal-filter').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        var cat = btn.getAttribute('data-filter');
        galItems.forEach(function (it) {
          it.classList.toggle('is-hidden', cat !== 'all' && it.getAttribute('data-cat') !== cat);
        });
      });
    });

    var lb = document.createElement('div');
    lb.className = 'lightbox';
    lb.innerHTML = '<button class="lightbox-btn lightbox-close" aria-label="Close">&times;</button>' +
      '<button class="lightbox-btn lightbox-prev" aria-label="Previous">&#8249;</button>' +
      '<img src="" alt=""><div class="lightbox-cap"></div>' +
      '<button class="lightbox-btn lightbox-next" aria-label="Next">&#8250;</button>';
    document.body.appendChild(lb);
    var lbImg = $('img', lb), lbCap = $('.lightbox-cap', lb);
    var cur = 0;

    function visible() { return galItems.filter(function (it) { return !it.classList.contains('is-hidden'); }); }
    function show(i) {
      var vis = visible();
      cur = (i + vis.length) % vis.length;
      var img = $('img', vis[cur]);
      lbImg.src = img.src; lbImg.alt = img.alt;
      lbCap.textContent = img.getAttribute('data-cap') || img.alt;
    }
    galItems.forEach(function (it) {
      it.addEventListener('click', function () {
        var vis = visible();
        show(vis.indexOf(it));
        lb.classList.add('open');
        document.body.style.overflow = 'hidden';
      });
    });
    function close() { lb.classList.remove('open'); document.body.style.overflow = ''; }
    $('.lightbox-close', lb).addEventListener('click', close);
    $('.lightbox-prev', lb).addEventListener('click', function (e) { e.stopPropagation(); show(cur - 1); });
    $('.lightbox-next', lb).addEventListener('click', function (e) { e.stopPropagation(); show(cur + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(cur - 1);
      if (e.key === 'ArrowRight') show(cur + 1);
    });
  }

  /* ------------------------------------------------------------
     Testimonial slider  [data-testimonials]
  ------------------------------------------------------------ */
  $$('[data-testimonials]').forEach(function (root) {
    var slides = $$('.testimonial-slide', root);
    var dots = $$('.testimonial-dot', root);
    if (slides.length < 2) return;
    var idx = 0, timer;
    function go(i) {
      idx = (i + slides.length) % slides.length;
      slides.forEach(function (s, j) { s.style.display = j === idx ? 'block' : 'none'; });
      dots.forEach(function (d, j) { d.classList.toggle('active', j === idx); });
    }
    dots.forEach(function (d, j) { d.addEventListener('click', function () { go(j); restart(); }); });
    function restart() { clearInterval(timer); timer = setInterval(function () { go(idx + 1); }, 6500); }
    go(0); restart();
  });

  /* ------------------------------------------------------------
     Room detail gallery slider  [data-room-gallery]
  ------------------------------------------------------------ */
  $$('[data-room-gallery]').forEach(function (root) {
    var main = $('img[data-main]', root);
    var thumbs = $$('.room-thumb', root);
    if (!main || !thumbs.length) return;
    var idx = 0;
    function show(i) {
      idx = (i + thumbs.length) % thumbs.length;
      main.src = thumbs[idx].src; main.alt = thumbs[idx].alt;
      thumbs.forEach(function (t, j) { t.classList.toggle('active', j === idx); });
    }
    thumbs.forEach(function (t, j) { t.addEventListener('click', function () { show(j); }); });
    var prev = $('.room-gallery-prev', root), next = $('.room-gallery-next', root);
    if (prev) prev.addEventListener('click', function () { show(idx - 1); });
    if (next) next.addEventListener('click', function () { show(idx + 1); });
  });

  /* ------------------------------------------------------------
     Newsletter forms (client-side acknowledgement only)
  ------------------------------------------------------------ */
  $$('.newsletter-form').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = $('input[type="email"]', form);
      if (!input.value || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(input.value)) {
        floatAlert('Please enter a valid email address.', 'err'); return;
      }
      floatAlert('Thank you for subscribing! Watch your inbox for our latest offers.', 'ok');
      form.reset();
    });
  });

  /* ------------------------------------------------------------
     Contact form → api/contact.php with graceful fallback
  ------------------------------------------------------------ */
  var cForm = $('#contactForm');
  if (cForm) {
    cForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!cForm.checkValidity()) { cForm.classList.add('was-validated'); return; }
      var btn = $('[type="submit"]', cForm);
      var ok = $('#contactSuccess'), err = $('#contactError');
      if (ok) ok.style.display = 'none';
      if (err) err.style.display = 'none';
      btn.disabled = true; btn.textContent = 'Sending...';
      fetch('api/contact.php', { method: 'POST', body: new FormData(cForm) })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (!d.ok) throw new Error(d.error || 'Failed to send');
          cForm.reset(); cForm.classList.remove('was-validated');
          if (ok) ok.style.display = 'block';
        })
        .catch(function () {
          // No backend on static hosting — route the enquiry by email instead.
          var name = (cForm.querySelector('[name="name"]') || {}).value || '';
          var subj = (cForm.querySelector('[name="subject"]') || {}).value || 'Website inquiry';
          var msg = (cForm.querySelector('[name="message"]') || {}).value || '';
          var href = 'mailto:reservations@taalvista-hotels.com?subject=' +
            encodeURIComponent(subj + ' — ' + name) + '&body=' + encodeURIComponent(msg);
          window.location.href = href;
          if (err) {
            err.textContent = 'Our online form is temporarily unavailable — your email app has been opened so you can send your message directly to reservations@taalvista-hotels.com.';
            err.style.display = 'block';
          }
        })
        .finally(function () { btn.disabled = false; btn.textContent = 'Send Message'; });
    });
  }

  /* ------------------------------------------------------------
     Hotel/payment settings — fetch api/settings.php, else fallback.
     Fills: [data-pay="key"] -> text, [data-pay-img="key"] -> src,
            [data-pay-show="key"] -> hidden when key empty,
            [data-contact="mobile|whatsapp|landline"] -> href/text
  ------------------------------------------------------------ */
  var FALLBACK_SETTINGS = {
    bank_name: 'Gotyme', bank_account_name: 'Taal Vista Hotel',
    bank_account_number: '018947053021', bank_branch: 'Tagaytay Branch',
    gcash_name: 'Reynaldo Leanillo / Taal Vista', gcash_number: '09120549203',
    qr_note: 'Scan with any banking app',
    mobile_number: '+63 917 809 1254', whatsapp_number: '+63 917 809 1254',
    landline: '+63 2 7917 8225',
    facebook_url: 'https://facebook.com/taalvistahotel',
    instagram_url: 'https://instagram.com/taalvistahotel'
  };

  function applySettings(s) {
    s = s || FALLBACK_SETTINGS;
    $$('[data-pay]').forEach(function (el) {
      var k = el.getAttribute('data-pay');
      if (s[k]) el.textContent = s[k];
    });
    $$('[data-pay-img]').forEach(function (el) {
      var k = el.getAttribute('data-pay-img');
      if (s[k]) el.src = s[k];
      else if (el.getAttribute('data-local-src')) el.src = el.getAttribute('data-local-src');
    });
    $$('[data-pay-show]').forEach(function (el) {
      var k = el.getAttribute('data-pay-show');
      el.style.display = s[k] ? '' : 'none';
    });
    /* Contact details — text value */
    $$('[data-contact]').forEach(function (el) {
      var v = s[el.getAttribute('data-contact')];
      if (!v) return;
      el.textContent = (el.getAttribute('data-contact-prefix') || '') + v +
                       (el.getAttribute('data-contact-suffix') || '');
    });
    /* Contact links — href only: data-contact-href="scheme:key" */
    $$('a[data-contact-href]').forEach(function (el) {
      var m = el.getAttribute('data-contact-href').split(':');
      var v = s[m[1]];
      if (!v) return;
      if (m[0] === 'tel') el.href = 'tel:+' + v.replace(/[^0-9]/g, '');
      else if (m[0] === 'whatsapp') el.href = 'https://wa.me/' + v.replace(/[^0-9]/g, '');
      else if (m[0] === 'mailto') el.href = 'mailto:' + v;
      else if (m[0] === 'url') el.href = v;
    });
    /* Social links — href; icon hidden when the URL is blank */
    $$('a[data-social]').forEach(function (el) {
      var v = s[el.getAttribute('data-social')];
      el.href = v || '#';
      el.style.display = v ? '' : 'none';
    });
  }
  window.TVH_APPLY_SETTINGS = applySettings;

  (function fetchSettings() {
    if (!document.querySelector('[data-pay],[data-pay-img],[data-contact],[data-contact-href],[data-social]')) return;
    /* Derive the site root from the stylesheet href so subpages reach /api/ correctly. */
    var css = document.querySelector('link[href*="assets/css/style.css"]');
    var base = css ? css.getAttribute('href').replace(/assets\/css\/style\.css.*$/, '') : '';
    fetch(base + 'api/settings.php', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) { applySettings(d && d.ok && d.settings ? d.settings : FALLBACK_SETTINGS); })
      .catch(function () { applySettings(FALLBACK_SETTINGS); });
  })();

  /* Patch room cards / detail pages with live room data (name, photo, rates)
     so admin edits reflect on static pages. Cards are found via their
     ?room=slug book links — no markup changes needed. */
  (function applyRooms() {
    var detailSlug = (location.pathname.match(/rooms\/([^/]+)\.html/) || [])[1];
    var hasCards = document.querySelector('.lux-card a[href*="room="]');
    if (!detailSlug && !hasCards) return;
    var css = document.querySelector('link[href*="assets/css/style.css"]');
    var base = css ? css.getAttribute('href').replace(/assets\/css\/style\.css.*$/, '') : '';
    var fmt = function (n) { return 'PHP ' + Number(n).toLocaleString('en-US'); };
    var imgUrl = function (r) { return base + String(r.image || '').replace(/^\/+/, ''); };
    fetch(base + 'api/rooms.php', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d || !d.ok) return;
        var map = {};
        d.rooms.forEach(function (r) { map[r.slug] = r; });

        /* room detail page */
        var r = detailSlug && map[detailSlug];
        if (r) {
          var hero = document.querySelector('.page-hero-bg');
          if (hero && r.image) hero.style.backgroundImage = 'url("' + imgUrl(r) + '")';
          var main = document.querySelector('img[data-main]');
          if (main && r.image) main.src = imgUrl(r);
          var h1 = document.querySelector('.page-hero h1');
          if (h1 && r.name) h1.textContent = r.name;
          var old = document.querySelector('.rp-old');
          if (old && r.original_rate) old.textContent = fmt(r.original_rate);
          var nu = document.querySelector('.rp-new');
          if (nu && r.promo_rate) nu.innerHTML = fmt(r.promo_rate) + ' <span class="rp-per">/ night</span>';
          var lbl = document.querySelector('.rp-label');
          if (lbl && r.original_rate > 0 && r.promo_rate < r.original_rate)
            lbl.textContent = Math.round((1 - r.promo_rate / r.original_rate) * 100) + '% Off Promo';
        }

        /* index / featured cards */
        document.querySelectorAll('.lux-card').forEach(function (card) {
          var a = card.querySelector('a[href*="room="]');
          var slug = a && (a.href.match(/room=([a-z0-9-]+)/) || [])[1];
          var cr = slug && map[slug];
          if (!cr) return;
          var img = card.querySelector('.lux-card-img img');
          if (img && cr.image) img.src = imgUrl(cr);
          var t = card.querySelector('.lux-card-title');
          if (t && cr.name) t.textContent = cr.name;
          var w = card.querySelector('.lux-card-wing');
          if (w && cr.wing) w.textContent = cr.wing;
          var p = card.querySelector('.lux-card-price');
          if (p && cr.promo_rate) p.innerHTML = '<small>From</small>' + fmt(cr.promo_rate);
        });
      })
      .catch(function () {});
  })();
})();
