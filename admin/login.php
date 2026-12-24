<?php
require_once 'inc.php';
if (admin_logged_in()) { header('Location: index.php'); exit; }

$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $u = clean($_POST['username'] ?? '', 60);
    $p = (string)($_POST['password'] ?? '');
    $st = db()->prepare('SELECT password_hash FROM admins WHERE username = ?');
    $st->bind_param('s', $u);
    $st->execute();
    $row = $st->get_result()->fetch_assoc();
    if ($row && password_verify($p, $row['password_hash'])) {
        session_regenerate_id(true);
        $_SESSION[ADMIN_SESSION] = $u;
        header('Location: index.php'); exit;
    }
    $error = 'Invalid username or password.';
}
?>
<!DOCTYPE html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sign in · Taal Vista Admin</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:wght@500;600;700&display=swap" rel="stylesheet">
<link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" rel="stylesheet">
<link href="../assets/admin/admin.css" rel="stylesheet">
</head><body>
<div class="login-wrap">
  <div class="login-visual">
    <img src="../assets/images/hotel-view.jpg" alt="">
    <div class="veil"></div>
    <div class="quote">
      <div class="k">Administration</div>
      <h3>&ldquo;A timeless retreat where the beauty of Taal Lake meets 85 years of gracious hospitality.&rdquo;</h3>
    </div>
  </div>
  <div class="login-form-side">
    <div class="login-card">
      <div class="lc-brand">
        <div class="lc-mark">TV</div>
        <div class="lc-name">TAAL VISTA</div>
        <div class="lc-sub">Hotel Admin</div>
      </div>
      <?php if ($error): ?><div class="login-err"><i class="bi bi-exclamation-circle"></i><?= e($error) ?></div><?php endif; ?>
      <form method="post">
        <div style="margin-bottom:16px">
          <label class="f-label">Username</label>
          <input type="text" name="username" class="f-input" required autofocus autocomplete="username">
        </div>
        <div style="margin-bottom:26px">
          <label class="f-label">Password</label>
          <input type="password" name="password" class="f-input" required autocomplete="current-password">
        </div>
        <button class="btn-x btn-gold" style="width:100%;justify-content:center;padding:13px">Sign in to dashboard</button>
      </form>
      <p class="mut" style="text-align:center;font-size:12px;margin-top:22px">
        <a href="../index.html" style="color:var(--gold-dark)">← Back to website</a></p>
    </div>
  </div>
</div></body></html>
