<?php
/* Admin shared: session auth + premium page layout. */
require_once dirname(__DIR__) . '/api/lib/util.php';
session_start();

function admin_logged_in() { return !empty($_SESSION[ADMIN_SESSION]); }
function require_login() {
    if (!admin_logged_in()) { header('Location: login.php'); exit; }
}
function flash($k, $v = null) {
    if ($v === null) { $m = $_SESSION['flash'][$k] ?? null; unset($_SESSION['flash'][$k]); return $m; }
    $_SESSION['flash'][$k] = $v;
}
function initials($name) {
    $p = preg_split('/\s+/', trim((string)$name));
    return strtoupper(mb_substr($p[0] ?? 'A', 0, 1) . mb_substr($p[1] ?? '', 0, 1));
}

function admin_head($title, $active, $crumb = '') {
    $pending = 0;
    try { $pending = (int)db()->query("SELECT COUNT(*) c FROM bookings WHERE status='pending'")->fetch_assoc()['c']; }
    catch (Throwable $t) {}
    $nav = [
        'index.php'    => ['Bookings',  'bi-calendar2-check', $pending ?: null],
        'messages.php' => ['Messages',  'bi-envelope',        null],
        'rooms.php'    => ['Room Rates','bi-tag',             null],
        'settings.php' => ['Settings',  'bi-sliders',         null],
    ];
    ?><!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title><?= e($title) ?> · Taal Vista Admin</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:wght@500;600;700&display=swap" rel="stylesheet">
<link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" rel="stylesheet">
<link href="../assets/admin/admin.css" rel="stylesheet">
</head><body>
<div class="ad-shell">
  <div class="side-backdrop"></div>
  <aside class="ad-side" id="adSide">
    <div class="ad-brand">
      <span class="ad-brand-mark">TV</span>
      <span class="ad-brand-name">TAAL VISTA<small>Hotel Admin</small></span>
    </div>
    <nav class="ad-nav">
      <div class="ad-nav-label">Manage</div>
      <?php foreach ($nav as $href => $n): ?>
        <a class="<?= $active === $href ? 'active' : '' ?>" href="<?= $href ?>">
          <i class="bi <?= $n[1] ?>"></i><?= $n[0] ?>
          <?php if ($n[2]): ?><span class="pill"><?= $n[2] ?></span><?php endif; ?>
        </a>
      <?php endforeach; ?>
    </nav>
    <div class="ad-side-foot">
      <div class="ad-user">
        <span class="ad-avatar"><?= e(initials($_SESSION[ADMIN_SESSION] ?? 'A')) ?></span>
        <span><span class="who"><?= e($_SESSION[ADMIN_SESSION] ?? 'Admin') ?></span><br>
        <span class="role">Administrator</span></span>
      </div>
      <a href="../index.html" target="_blank"><i class="bi bi-box-arrow-up-right"></i>View website</a>
      <a href="logout.php"><i class="bi bi-box-arrow-left"></i>Sign out</a>
    </div>
  </aside>

  <div class="ad-main">
    <div class="ad-top">
      <button class="ad-burger" id="adBurger" aria-label="Menu"><i class="bi bi-list"></i></button>
      <div>
        <h1><?= e($title) ?></h1>
        <?php if ($crumb): ?><div class="crumb"><?= e($crumb) ?></div><?php endif; ?>
      </div>
      <div class="spacer"></div>
      <a class="btn-x sm btn-ghost" href="../booking.html" target="_blank"><i class="bi bi-globe2"></i>Live booking page</a>
    </div>
    <div class="ad-content">
<?php
    if ($m = flash('ok'))  echo '<div class="toasts"><div class="toast-x"><i class="bi bi-check-circle-fill"></i>' . e($m) . '</div></div>';
    if ($m = flash('err')) echo '<div class="toasts"><div class="toast-x err"><i class="bi bi-exclamation-triangle-fill"></i>' . e($m) . '</div></div>';
}

function admin_foot() {
    ?></div></div></div>
<script src="../assets/admin/admin.js"></script>
</body></html><?php }
