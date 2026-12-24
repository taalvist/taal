/* ============================================================
   TAAL VISTA HOTEL — booking.js
   Reproduces the original booking engine flow:

     Step 1  Check-in / check-out dates + adults / children / rooms
     Step 2  Room selection (live rates from api/rooms.php)
     Step 3  Guest details + special requests
     Step 4  Payment method (bank transfer / GCash / QR) — api/settings.php
     Step 5  Proof of payment upload — api/proof.php → request received

   Backend contract (same as the original engine):
     GET  api/rooms.php     -> { ok, rooms: [...] }
     GET  api/settings.php  -> { ok, settings: {...} }
     POST api/book.php      -> { ok, ref, total }   (FormData)
     POST api/proof.php     -> { ok }               (FormData)
     POST api/contact.php   -> { ok }

   When the API is not present (static hosting) the interface still
   runs the full flow and produces a provisional reservation REQUEST
   reference; payment details are shown from built-in settings and the
   guest is asked to email proof to reservations@taalvista-hotels.com.
   No reservation is presented as confirmed — requests are verified
   manually by the reservations team, as on the original platform.
   ============================================================ */
(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function fmt(n) { return 'PHP ' + Number(n).toLocaleString('en-PH'); }

  /* Fallback rooms — last observed live rates from api/rooms.php */
  var FALLBACK_ROOMS = [
    { slug: 'mountain-superior', name: 'Superior Twin Room', display_name: 'Mountain Wing Superior Twin', wing: 'Mountain Wing', description: 'Twin Beds | Courtyard View', image: 'assets/images/rooms/mountain-deluxe.jpg', original_rate: 8400, promo_rate: 4200, is_bookable: 1 },
    { slug: 'mountain-deluxe', name: 'Deluxe Room', display_name: 'Mountain Wing Deluxe', wing: 'Mountain Wing', description: 'King · Queen · Twin | Garden View', image: 'assets/images/rooms/mountain-deluxe.jpg', original_rate: 10300, promo_rate: 5150, is_bookable: 1 },
    { slug: 'mountain-ridge', name: 'Ridge Room', display_name: 'Ridge Room', wing: 'Mountain Wing', description: 'King Bed | Mountain & Lake View', image: 'assets/images/rooms/lake-deluxe.jpg', original_rate: 12300, promo_rate: 6150, is_bookable: 1 },
    { slug: 'lake-premier', name: 'Premier Queen Room', display_name: 'Premier Queen', wing: 'Lake Wing', description: '2 Queen Beds | Balcony, Lake View', image: 'assets/images/rooms/premier-queen.jpg', original_rate: 15700, promo_rate: 7850, is_bookable: 1 },
    { slug: 'taal-suite', name: 'Taal Suite One Bedroom', display_name: 'Taal Suite One Bedroom', wing: 'Mountain Wing · Signature Suite', description: 'King Bed | Taal Volcano View', image: 'assets/images/rooms/tagaytay-suite.jpg', original_rate: 25900, promo_rate: 12950, is_bookable: 1 },
    { slug: 'lake-two-bedroom-suite', name: 'Deluxe Suite Two Bedroom', display_name: 'Deluxe Suite Two Bedroom', wing: 'Lake Wing · Suite', description: '2 Bedrooms | Balcony, Lake View', image: 'assets/images/rooms/two-bedroom-suite.jpg', original_rate: 31700, promo_rate: 15850, is_bookable: 1 },
    { slug: 'batangas-suite', name: 'Batangas Suite Four Bedroom', display_name: 'Batangas Suite', wing: 'Lake Wing · Suite', description: 'King Bed · 84 sqm | Balcony, Taal Volcano View', image: 'assets/images/rooms/batangas-suite.jpg', original_rate: 57780, promo_rate: 28890, is_bookable: 1 },
    { slug: 'tagaytay-suite', name: 'Tagaytay Suite Two Bedroom', display_name: 'Tagaytay Suite', wing: 'Mountain Wing · Signature Suite', description: 'King Bed · 196 sqm | Panoramic View', image: 'assets/images/rooms/tagaytay-suite.jpg', original_rate: 33240, promo_rate: 16620, is_bookable: 1 },
    { slug: 'one-bedroom-suite', name: 'One-Bedroom Deluxe Suite', display_name: 'One-Bedroom Deluxe Suite', wing: 'Lake Wing · Suite', description: 'Spacious suite with separate living area.', image: 'assets/images/rooms/one-bedroom-suite.jpg', original_rate: 21100, promo_rate: 10550, is_bookable: 1 },
    { slug: 'presidential-villa', name: 'Presidential Villa', display_name: 'Presidential Villa', wing: 'Signature Villa', description: 'The pinnacle of Tagaytay luxury.', image: 'assets/images/presidential-villa-view.jpg', original_rate: 150200, promo_rate: 75100, is_bookable: 1 }
  ];

  var ROOM_RATES = {};
  var bookingRef = null, bookingTotal = 0, payMethod = null, apiLive = false;

  /* ------------------------------------------------------------
     Render room options
  ------------------------------------------------------------ */
  function renderRooms(list) {
    var wrap = $('#roomOptions');
    if (!wrap) return;
    var html = '';
    list.forEach(function (rm) {
      if (rm.is_bookable === 0) return;
      ROOM_RATES[rm.slug] = { name: rm.display_name || rm.name, rate: rm.promo_rate };
      var old = (rm.original_rate > rm.promo_rate && rm.promo_rate > 0)
        ? '<div class="old"><s>' + fmt(rm.original_rate) + '</s></div>' : '';
      var price = rm.promo_rate > 0
        ? '<div class="new">' + fmt(rm.promo_rate) + '</div><div class="meta">per night <b>-50%</b></div>'
        : '<div class="new" style="font-size:.95rem;">Rate on request</div>';
      html += '<label class="room-option" data-slug="' + esc(rm.slug) + '">'
        + '<input type="radio" name="roomType" value="' + esc(rm.slug) + '">'
        + (rm.image ? '<img src="' + esc(rm.image) + '" alt="' + esc(rm.name) + '" loading="lazy">' : '')
        + '<span class="ro-info"><span class="ro-wing">' + esc(rm.wing) + '</span>'
        + '<span class="ro-name">' + esc(rm.name) + '</span>'
        + '<span class="ro-desc">' + esc(rm.description) + '</span></span>'
        + '<span class="ro-price"><span class="bk-label" style="margin-bottom:2px;">Starting from</span>' + old + price + '</span>'
        + '</label>';
    });
    wrap.innerHTML = html;
    $$('.room-option', wrap).forEach(function (opt) {
      opt.addEventListener('click', function () { selectRoom(opt); });
    });
  }

  function selectRoom(opt) {
    var radio = $('input[type="radio"]', opt);
    $$('.room-option').forEach(function (x) { x.classList.remove('selected'); });
    opt.classList.add('selected');
    radio.checked = true;
    var r = ROOM_RATES[radio.value];
    setSum('summaryRoom', r ? r.name : radio.value);
    markStep('room', true);
    updateTotal();
  }

  /* ------------------------------------------------------------
     Summary helpers
  ------------------------------------------------------------ */
  function setSum(id, val, muted) {
    var el = $('#' + id + ' .v');
    if (!el) return;
    el.textContent = val;
    el.classList.toggle('muted', !!muted);
  }
  function getNights() {
    var ci = $('#bookCheckin') && $('#bookCheckin').dataset.isoValue;
    var co = $('#bookCheckout') && $('#bookCheckout').dataset.isoValue;
    if (!ci || !co) return 0;
    return Math.round((new Date(co) - new Date(ci)) / 86400000);
  }
  function getRoomSlug() {
    var r = $('input[name="roomType"]:checked');
    return r ? r.value : null;
  }

  function updateDates() {
    var ci = $('#bookCheckin'), co = $('#bookCheckout');
    setSum('summaryCheckin', ci.value || 'Select date', !ci.dataset.isoValue);
    setSum('summaryCheckout', co.value || 'Select date', !co.dataset.isoValue);
    var n = getNights();
    setSum('summaryNights', n > 0 ? n + (n === 1 ? ' Night' : ' Nights') : '—', n <= 0);
    markStep('dates', n > 0);
    updateTotal();
  }
  function updateGuests() {
    var a = ($('[data-adults]') || {}).value || '1';
    var c = ($('[data-children]') || {}).value || '0';
    setSum('summaryGuests', a + ' Adult' + (a > 1 ? 's' : '') + ', ' + c + ' Child' + (c != 1 ? 'ren' : ''));
    updateTotal();
  }
  function updateTotal() {
    var slug = getRoomSlug(), n = getNights();
    if (slug && ROOM_RATES[slug] && n > 0) {
      var rooms = parseInt(($('[data-rooms]') || {}).value, 10) || 1;
      bookingTotal = ROOM_RATES[slug].rate * n * rooms;
      setSum('summaryTotal', fmt(bookingTotal));
    } else {
      setSum('summaryTotal', '—', true);
    }
  }

  function markStep(key, done) {
    var tab = $('.bk-step-tab[data-step="' + key + '"]');
    if (tab) tab.classList.toggle('done', !!done);
  }

  /* ------------------------------------------------------------
     Wire inputs
  ------------------------------------------------------------ */
  var ciEl = $('#bookCheckin'), coEl = $('#bookCheckout');
  if (!ciEl) return;

  ciEl.addEventListener('change', updateDates);
  coEl.addEventListener('change', updateDates);
  $$('[data-adults],[data-children]').forEach(function (s) { s.addEventListener('change', updateGuests); });
  var roomsSel = $('[data-rooms]');
  if (roomsSel) roomsSel.addEventListener('change', function () { updateGuests(); });

  /* ------------------------------------------------------------
     Load rooms (api → fallback)
  ------------------------------------------------------------ */
  var ROOM_ALIASES = {
    'lake-2br-suite': 'lake-two-bedroom-suite',
    '1br-suite': 'one-bedroom-suite',
    'mountain-ridge-room': 'mountain-ridge'
  };

  function prefill() {
    var params = new URLSearchParams(location.search);
    var room = params.get('room');
    if (room) {
      room = ROOM_ALIASES[room] || room;
      var radio = document.querySelector('input[name="roomType"][value="' + room + '"]');
      if (radio) selectRoom(radio.closest('.room-option'));
    }
    if (params.get('checkin') && window.setCalInput) setCalInput(ciEl, params.get('checkin'));
    if (params.get('checkout') && window.setCalInput) setCalInput(coEl, params.get('checkout'));
    var a = params.get('adults'), c = params.get('children'), r = params.get('rooms');
    if (a && $('[data-adults]')) { $('[data-adults]').value = a; }
    if (c && $('[data-children]')) { $('[data-children]').value = c; }
    if (r && roomsSel) { roomsSel.value = r; }
    updateGuests();
    if (params.get('package')) {
      var note = $('#packageNote');
      if (note) {
        note.classList.add('show');
        note.innerHTML = '<i class="bi bi-info-circle me-2"></i>You are booking the <strong>' +
          esc(params.get('package').replace(/-/g, ' ')) + '</strong> package. Our reservations team will confirm inclusions with your booking request.';
      }
    }
    if (params.get('type') === 'spa') {
      var spa = $('#spaNote');
      if (spa) {
        spa.classList.add('show');
        spa.innerHTML = '<i class="bi bi-info-circle me-2"></i>For Rain, The Spa reservations, please email ' +
          '<a href="mailto:reservations@taalvista-hotels.com?subject=Spa Reservation">reservations@taalvista-hotels.com</a> or call +63 917 809 1254 — or continue below to request a room + spa package.';
      }
    }
    updateDates();
  }

  fetch('api/rooms.php')
    .then(function (r) { return r.json(); })
    .then(function (d) {
      apiLive = !!(d && d.ok);
      renderRooms(apiLive && d.rooms && d.rooms.length ? d.rooms : FALLBACK_ROOMS);
      prefill();
    })
    .catch(function () { renderRooms(FALLBACK_ROOMS); prefill(); });

  /* ------------------------------------------------------------
     Step 3 → create booking
  ------------------------------------------------------------ */
  window.submitBooking = function () {
    var err = $('#bookError');
    err.classList.remove('show');
    var bad = null;
    $$('.bk-ctrl[required]').forEach(function (el) { el.classList.remove('is-invalid'); });

    if (!ciEl.dataset.isoValue || !coEl.dataset.isoValue || getNights() <= 0)
      return fail('Please select your check-in and check-out dates.', ciEl);
    if (!getRoomSlug())
      return fail('Please select a room.', $('#roomOptions'));
    var fn = $('#gFirstName').value.trim(), ln = $('#gLastName').value.trim();
    var em = $('#gEmail').value.trim(), ph = $('#gPhone').value.trim();
    if (!fn || !ln) {
      bad = !fn ? $('#gFirstName') : $('#gLastName');
      return fail('Please enter your first and last name.', bad);
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return fail('Please enter a valid email address.', $('#gEmail'));
    if (!ph) return fail('Please enter your phone number.', $('#gPhone'));

    function fail(msg, el) {
      err.textContent = msg; err.classList.add('show');
      if (el && el.classList) el.classList.add('is-invalid');
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (el && el.focus) el.focus();
    }

    var btn = $('#bookBtn');
    btn.disabled = true; btn.textContent = 'Processing…';

    var fd = new FormData();
    fd.append('first_name', fn); fd.append('last_name', ln);
    fd.append('email', em); fd.append('phone', ph);
    fd.append('room_type', getRoomSlug());
    fd.append('checkin', ciEl.dataset.isoValue); fd.append('checkout', coEl.dataset.isoValue);
    fd.append('adults', $('[data-adults]').value);
    fd.append('children', $('[data-children]').value);
    fd.append('rooms', (roomsSel || {}).value || '1');
    fd.append('special_requests', $('#gRequests').value);

    fetch('api/book.php', { method: 'POST', body: fd })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d || !d.ok) throw new Error((d && d.error) || 'unavailable');
        bookingRef = d.ref; bookingTotal = d.total;
        openPayment(false);
      })
      .catch(function () {
        /* Static hosting: create a provisional reservation REQUEST and
           continue to the payment instructions exactly like the live
           engine. This is a request — never a confirmed reservation. */
        bookingRef = 'TVH-' + Date.now().toString(36).toUpperCase();
        openPayment(true);
      })
      .finally(function () { btn.disabled = false; btn.textContent = 'Proceed to Payment'; });
  };

  function openPayment(provisional) {
    $('#payRef').textContent = bookingRef;
    $('#payTotal').textContent = fmt(bookingTotal);
    var note = $('#payProvisional');
    if (note) note.style.display = provisional ? 'block' : 'none';
    $('#submitBlock').style.display = 'none';
    $('#paymentStep').style.display = 'block';
    $('#proofStep').style.display = 'block';
    setTab('details'); setTab('payment', true);
    $('#paymentStep').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function setTab(key, current) {
    $$('.bk-step-tab').forEach(function (t) { t.classList.remove('current'); });
    var tab = $('.bk-step-tab[data-step="' + key + '"]');
    if (tab) tab.classList.add(current ? 'current' : 'done');
  }

  /* ------------------------------------------------------------
     Step 4: payment method
  ------------------------------------------------------------ */
  window.pickPayMethod = function (el, method) {
    payMethod = method;
    $$('.pay-card').forEach(function (c) { c.classList.remove('selected'); });
    el.classList.add('selected');
    var r = $('input', el); if (r) r.checked = true;
    $('#bankDetails').classList.toggle('is-visible', method === 'bank_transfer');
    $('#gcashDetails').classList.toggle('is-visible', method === 'gcash');
    $('#qrDetails').classList.toggle('is-visible', method === 'qr_code');
  };

  window.copyPayVal = function (btn, key) {
    var el = document.querySelector('[data-pay="' + key + '"]');
    if (!el) return;
    navigator.clipboard.writeText(el.textContent.trim()).then(function () {
      btn.textContent = 'Copied';
      setTimeout(function () { btn.textContent = 'Copy'; }, 1500);
    });
  };

  /* ------------------------------------------------------------
     Step 5: proof of payment
  ------------------------------------------------------------ */
  /* Compress image proofs client-side so phone photos always fit the
     4 MB upload cap (Vercel request limit). PDFs pass through untouched. */
  function compressProof(file) {
    return new Promise(function (resolve) {
      if (file.type.indexOf('image/') !== 0 || file.size <= 2 * 1024 * 1024) return resolve(file);
      var img = new Image();
      img.onload = function () {
        var max = 1600, w = img.width, h = img.height;
        var scale = Math.min(1, max / Math.max(w, h));
        var canvas = document.createElement('canvas');
        canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(function (blob) {
          URL.revokeObjectURL(img.src);
          resolve(blob && blob.size < file.size
            ? new File([blob], file.name.replace(/\.\w+$/, '.jpg'), { type: 'image/jpeg' })
            : file);
        }, 'image/jpeg', 0.85);
      };
      img.onerror = function () { resolve(file); };
      img.src = URL.createObjectURL(file);
    });
  }

  window.proofFileChosen = function (input) {
    var f = input.files[0];
    if (!f) return;
    if (f.size > 8 * 1024 * 1024) {
      input.value = '';
      showErr('proofError', 'File is too large — please use a photo or PDF under 8 MB.');
      return;
    }
    $('#proofLabel').textContent = f.name;
    $('#proofDrop').classList.add('has-file');
    var img = $('#proofPreview');
    if (f.type.indexOf('image/') === 0) {
      img.src = URL.createObjectURL(f);
      img.style.display = 'block';
    } else { img.style.display = 'none'; }
  };

  function showErr(id, msg) {
    var el = $('#' + id);
    el.textContent = msg; el.classList.add('show');
  }

  window.submitProof = function () {
    var err = $('#proofError');
    err.classList.remove('show');
    var f = $('#proofFile').files[0];
    if (!payMethod) return showErr('proofError', 'Please select a payment method first.');
    if (!f) return showErr('proofError', 'Please choose your proof of payment file.');

    var btn = $('#proofBtn');
    btn.disabled = true; btn.textContent = 'Uploading…';

    compressProof(f).then(function (proofFile) {
      var fd = new FormData();
      fd.append('ref', bookingRef);
      fd.append('payment_method', payMethod);
      fd.append('proof', proofFile);
      return fetch('api/proof.php', { method: 'POST', body: fd });
    })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d || !d.ok) throw new Error('unavailable');
        showSuccess(false);
      })
      .catch(function () { showSuccess(true); })
      .finally(function () { btn.disabled = false; btn.textContent = 'Submit Proof of Payment'; });
  };

  function showSuccess(emailFallback) {
    $('#successRef').textContent = bookingRef;
    $('#successRefBig').textContent = bookingRef;
    var fb = $('#successEmailNote');
    if (fb) fb.style.display = emailFallback ? 'block' : 'none';
    if (emailFallback) {
      var mail = $('#successMailto');
      if (mail) {
        var slug = getRoomSlug();
        var subj = 'Proof of Payment — ' + bookingRef;
        var body = 'Booking reference: ' + bookingRef +
          '\nRoom: ' + (ROOM_RATES[slug] ? ROOM_RATES[slug].name : slug) +
          '\nCheck-in: ' + ciEl.dataset.isoValue +
          '\nCheck-out: ' + coEl.dataset.isoValue +
          '\nTotal: ' + fmt(bookingTotal) +
          '\n\nPlease find my proof of payment attached.';
        mail.href = 'mailto:reservations@taalvista-hotels.com?subject=' +
          encodeURIComponent(subj) + '&body=' + encodeURIComponent(body);
      }
    }
    $('#paymentStep').style.display = 'none';
    $('#proofStep').style.display = 'none';
    $('#successStep').style.display = 'block';
    setTab('confirm', true);
    $('#successStep').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  /* QR enlarge */
  document.addEventListener('click', function (e) {
    var img = e.target.closest('[data-pay-img="qr_image"]');
    if (img && img.src) window.open(img.src, '_blank');
  });
})();
