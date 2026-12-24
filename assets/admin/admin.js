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
})();
