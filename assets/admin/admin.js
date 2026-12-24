/* Admin UI behaviours: sidebar, toasts, table search, row links. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* sidebar (mobile) */
  var side = $('#adSide'), backdrop = $('.side-backdrop');
  var burger = $('#adBurger');
  function toggleSide(open) {
    if (!side) return;
    side.classList.toggle('open', open);
    if (backdrop) backdrop.classList.toggle('show', open);
  }
  if (burger) burger.addEventListener('click', function () { toggleSide(!side.classList.contains('open')); });
  if (backdrop) backdrop.addEventListener('click', function () { toggleSide(false); });

  /* toasts auto-dismiss */
  $$('.toast-x').forEach(function (t) {
    setTimeout(function () {
      t.style.transition = 'opacity .35s, transform .35s';
      t.style.opacity = '0'; t.style.transform = 'translateX(30px)';
      setTimeout(function () { t.remove(); }, 380);
    }, 4200);
  });

  /* instant table search: input[data-search] filters rows of [data-rows] */
  $$('input[data-search]').forEach(function (inp) {
    var tbody = $(inp.getAttribute('data-search'));
    if (!tbody) return;
    inp.addEventListener('input', function () {
      var q = inp.value.trim().toLowerCase();
      $$('tr', tbody).forEach(function (tr) {
        tr.style.display = tr.textContent.toLowerCase().indexOf(q) === -1 ? 'none' : '';
      });
    });
  });

  /* clickable table rows */
  $$('tr.row-link').forEach(function (tr) {
    tr.addEventListener('click', function (e) {
      if (e.target.closest('a,button,input')) return;
      var href = tr.getAttribute('data-href');
      if (href) location.href = href;
    });
  });

  /* copy buttons */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-copy]');
    if (!b) return;
    e.stopPropagation();
    navigator.clipboard.writeText(b.getAttribute('data-copy')).then(function () {
      var t = b.textContent; b.textContent = 'Copied';
      setTimeout(function () { b.textContent = t; }, 1200);
    });
  });

  /* Room photo inputs — compress client-side (Vercel's 4.5 MB body cap)
     and preview the new photo instantly in the card. */
  function compressImage(file) {
    return new Promise(function (resolve) {
      if (file.type.indexOf('image/') !== 0 || file.size <= 2 * 1024 * 1024) return resolve(file);
      var img = new Image();
      img.onload = function () {
        var max = 1920, w = img.width, h = img.height;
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

  $$('.room-img-input').forEach(function (input) {
    input.addEventListener('change', function () {
      var f = input.files && input.files[0];
      if (!f) return;
      if (f.size > 8 * 1024 * 1024) {
        input.value = '';
        alert('Photo is too large — please use an image under 8 MB.');
        return;
      }
      var preview = input.closest('.room-edit') && input.closest('.room-edit').querySelector('.room-edit-photo img');
      if (preview) preview.src = URL.createObjectURL(f);
      compressImage(f).then(function (compressed) {
        if (compressed === f) return;
        var dt = new DataTransfer();
        dt.items.add(compressed);
        input.files = dt.files;
      });
    });
  });
})();
