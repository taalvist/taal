<?php
require_once 'inc.php';
require_login();

$EDITABLE = [
    ['bank_name','bank_account_name','bank_account_number','bank_branch',
     'gcash_name','gcash_number','qr_note'],
    ['reservations_email','landline','mobile_number','whatsapp_number','address'],
    ['facebook_url','instagram_url','youtube_url','twitter_url','tripadvisor_url'],
    ['admin_email','smtp_host','smtp_port','smtp_user','smtp_pass','smtp_from','smtp_from_name'],
];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    foreach ($EDITABLE as $keys) {
        foreach ($keys as $k) {
            if (!array_key_exists($k, $_POST)) continue;
            $v = clean($_POST[$k], 500);
            if ($k === 'smtp_pass' && $v === '') continue;   // keep existing if blank
            setting_set($k, $v);
        }
    }
    if (!empty($_FILES['qr_image']) && $_FILES['qr_image']['error'] === UPLOAD_ERR_OK) {
        $mime = (new finfo(FILEINFO_MIME_TYPE))->file($_FILES['qr_image']['tmp_name']);
        if (in_array($mime, ['image/jpeg','image/png','image/webp']) && $_FILES['qr_image']['size'] < 4*1024*1024) {
            $dir = dirname(__DIR__) . '/uploads/';
            $ext = ['image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp'][$mime];
            move_uploaded_file($_FILES['qr_image']['tmp_name'], $dir . 'qr-code.' . $ext);
            setting_set('qr_image', 'uploads/qr-code.' . $ext);
        }
    }
    if (!empty($_POST['new_password'])) {
        if (strlen($_POST['new_password']) < 8) {
            flash('err', 'New password must be at least 8 characters.');
        } else {
            $hash = password_hash($_POST['new_password'], PASSWORD_DEFAULT);
            $st = db()->prepare('UPDATE admins SET password_hash = ? WHERE username = ?');
            $u = $_SESSION[ADMIN_SESSION];
            $st->bind_param('ss', $hash, $u);
            $st->execute();
            flash('ok', 'Password updated.');
        }
    } else {
        flash('ok', 'Settings saved — changes are live on the website.');
    }
    header('Location: settings.php'); exit;
}

$s = settings_all();
function v($s, $k) { return e($s[$k] ?? ''); }
admin_head('Settings', 'settings.php', 'Payment · contact · social · email');
?>
<div class="page-head">
  <div><h2>Settings</h2><div class="sub">Everything here updates the live website immediately — no redeploy needed</div></div>
</div>

<form method="post" enctype="multipart/form-data">
<div style="display:grid;grid-template-columns:1fr 1fr;gap:22px;align-items:start" class="set-grid">

  <div>
    <div class="card">
      <div class="card-head"><i class="bi bi-bank"></i>Bank transfer <span class="sub">shown on the payment step</span></div>
      <div class="card-body"><div class="f-grid c2">
        <div><label class="f-label">Bank name</label><input name="bank_name" class="f-input" value="<?= v($s,'bank_name') ?>"></div>
        <div><label class="f-label">Branch</label><input name="bank_branch" class="f-input" value="<?= v($s,'bank_branch') ?>"></div>
        <div><label class="f-label">Account name</label><input name="bank_account_name" class="f-input" value="<?= v($s,'bank_account_name') ?>"></div>
        <div><label class="f-label">Account number</label><input name="bank_account_number" class="f-input mono" value="<?= v($s,'bank_account_number') ?>"></div>
      </div></div>
    </div>

    <div class="card">
      <div class="card-head"><i class="bi bi-phone"></i>GCash &amp; QR</div>
      <div class="card-body"><div class="f-grid c2">
        <div><label class="f-label">GCash account name</label><input name="gcash_name" class="f-input" value="<?= v($s,'gcash_name') ?>"></div>
        <div><label class="f-label">GCash number</label><input name="gcash_number" class="f-input mono" value="<?= v($s,'gcash_number') ?>"></div>
        <div>
          <label class="f-label">QR image</label>
          <input type="file" name="qr_image" class="f-input" accept="image/*" style="padding:8px">
          <div class="f-hint">PNG/JPG up to 4 MB — shown in the QR payment panel.</div>
        </div>
        <div><?php if (!empty($s['qr_image'])): ?>
          <label class="f-label">Current</label>
          <div class="qr-preview"><img src="../<?= e($s['qr_image']) ?>?v=<?= time() ?>" alt="QR"></div>
        <?php endif; ?></div>
        <div style="grid-column:1/-1"><label class="f-label">QR caption</label><input name="qr_note" class="f-input" value="<?= v($s,'qr_note') ?>"></div>
      </div></div>
    </div>

    <div class="card">
      <div class="card-head"><i class="bi bi-shield-lock"></i>Admin password</div>
      <div class="card-body">
        <label class="f-label">New password</label>
        <input type="password" name="new_password" class="f-input" minlength="8" autocomplete="new-password" placeholder="Leave blank to keep current">
        <div class="f-hint">Minimum 8 characters.</div>
      </div>
    </div>
  </div>

  <div>
    <div class="card">
      <div class="card-head"><i class="bi bi-telephone"></i>Contact details <span class="sub">top bar · footer · contact page</span></div>
      <div class="card-body"><div class="f-grid c2">
        <div><label class="f-label">Reservations email</label><input name="reservations_email" class="f-input" value="<?= v($s,'reservations_email') ?>"></div>
        <div><label class="f-label">Landline</label><input name="landline" class="f-input" value="<?= v($s,'landline') ?>"></div>
        <div><label class="f-label">Mobile number</label><input name="mobile_number" class="f-input" value="<?= v($s,'mobile_number') ?>"></div>
        <div><label class="f-label">WhatsApp number</label><input name="whatsapp_number" class="f-input mono" value="<?= v($s,'whatsapp_number') ?>">
          <div class="f-hint">Digits only — e.g. 639178091254</div></div>
        <div style="grid-column:1/-1"><label class="f-label">Address</label><input name="address" class="f-input" value="<?= v($s,'address') ?>"></div>
      </div></div>
    </div>

    <div class="card">
      <div class="card-head"><i class="bi bi-share"></i>Social links <span class="sub">blank = icon hidden</span></div>
      <div class="card-body"><div class="f-grid">
        <?php foreach (['facebook_url'=>'Facebook','instagram_url'=>'Instagram','youtube_url'=>'YouTube','twitter_url'=>'X / Twitter','tripadvisor_url'=>'Tripadvisor'] as $k=>$l): ?>
        <div><label class="f-label"><?= $l ?></label>
          <input name="<?= $k ?>" class="f-input" placeholder="https://…" value="<?= v($s,$k) ?>"></div>
        <?php endforeach; ?>
      </div></div>
    </div>

    <div class="card">
      <div class="card-head"><i class="bi bi-envelope-at"></i>Email notifications</div>
      <div class="card-body"><div class="f-grid c2">
        <div style="grid-column:1/-1"><label class="f-label">Notification email</label>
          <input name="admin_email" class="f-input" value="<?= v($s,'admin_email') ?>">
          <div class="f-hint">Receives payment notifications with the proof attached.</div></div>
        <div><label class="f-label">SMTP host</label><input name="smtp_host" class="f-input" placeholder="smtp.gmail.com" value="<?= v($s,'smtp_host') ?>"></div>
        <div><label class="f-label">Port</label><input name="smtp_port" class="f-input" value="<?= v($s,'smtp_port') ?>"></div>
        <div><label class="f-label">SMTP username</label><input name="smtp_user" class="f-input" placeholder="you@gmail.com" value="<?= v($s,'smtp_user') ?>"></div>
        <div><label class="f-label">SMTP app password</label>
          <input type="password" name="smtp_pass" class="f-input" placeholder="<?= !empty($s['smtp_pass']) ? '•••••••• (saved)' : 'Gmail App Password' ?>"></div>
        <div><label class="f-label">From address</label><input name="smtp_from" class="f-input" value="<?= v($s,'smtp_from') ?>"></div>
        <div><label class="f-label">From name</label><input name="smtp_from_name" class="f-input" value="<?= v($s,'smtp_from_name') ?>"></div>
        <div style="grid-column:1/-1"><div class="f-hint">
          For Gmail use an <a href="https://support.google.com/accounts/answer/185833" target="_blank" style="color:var(--gold-dark)">App Password</a>
          (requires 2-Step Verification). Without SMTP the server falls back to PHP mail().</div></div>
      </div></div>
    </div>
  </div>
</div>

<div class="save-bar">
  <button class="btn-x btn-gold"><i class="bi bi-check2"></i>Save all settings</button>
  <span class="note">Payment, contact and social changes reflect on the website on the next page load.</span>
</div>
</form>
<style>@media (max-width:1000px){ .set-grid{grid-template-columns:1fr !important} }</style>
<?php admin_foot();
