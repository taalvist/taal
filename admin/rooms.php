<?php
require_once 'inc.php';
require_login();

/* per-room save — one room per form so a photo upload stays under limits */
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $id      = (int)($_POST['room_id'] ?? 0);
    $name    = trim((string)($_POST['name'] ?? ''));
    $display = trim((string)($_POST['display_name'] ?? ''));
    $wing    = trim((string)($_POST['wing'] ?? ''));
    $desc    = trim((string)($_POST['description'] ?? ''));
    $orig    = max(0, (float)($_POST['original_rate'] ?? 0));
    $promo   = max(0, (float)($_POST['promo_rate'] ?? 0));
    $bookable = !empty($_POST['is_bookable']) ? 1 : 0;

    $st = db()->prepare('UPDATE rooms SET name=?, display_name=?, wing=?, description=?,
        original_rate=?, promo_rate=?, is_bookable=? WHERE id=?');
    $st->bind_param('sssssddi', $name, $display, $wing, $desc, $orig, $promo, $bookable, $id);
    $st->execute();

    if (!empty($_POST['remove_img'])) {
        db()->query("UPDATE rooms SET image_data=NULL, image_mime=NULL, image_ver=NULL WHERE id=$id");
    }

    if (!empty($_FILES['image']['tmp_name']) && is_uploaded_file($_FILES['image']['tmp_name'])) {
        $tmp  = $_FILES['image']['tmp_name'];
        $info = @getimagesize($tmp);
        $mime = $info['mime'] ?? '';
        if (!in_array($mime, ['image/jpeg','image/png','image/webp'], true)) {
            flash('err', 'Image must be JPG, PNG or WebP.');
            header('Location: rooms.php'); exit;
        }
        if (filesize($tmp) > 8 * 1024 * 1024) {
            flash('err', 'Image is too large (max 8 MB).');
            header('Location: rooms.php'); exit;
        }
        $data = file_get_contents($tmp);
        $ver  = time();
        $st = db()->prepare('UPDATE rooms SET image_data=?, image_mime=?, image_ver=? WHERE id=?');
        $st->bind_param('ssii', $data, $mime, $ver, $id);
        $st->send_long_data(0, $data);
        $st->execute();
    }

    flash('ok', 'Room "' . ($display ?: $name) . '" saved — live on the site.');
    header('Location: rooms.php'); exit;
}

$rooms = db()->query('SELECT id, slug, name, display_name, wing, description, image,
    image_ver, (image_data IS NOT NULL) AS has_img, original_rate, promo_rate, is_bookable
    FROM rooms ORDER BY sort ASC, id ASC');
admin_head('Rooms & Rates', 'rooms.php', 'Names, photos, pricing & availability shown to guests');
?>
<div class="page-head">
  <div><h2>Rooms &amp; Rates</h2><div class="sub">Edit each room and save — changes go live immediately</div></div>
  <div class="actions"><a class="btn-x btn-ghost sm" href="../booking.html" target="_blank"><i class="bi bi-eye"></i>Preview booking page</a></div>
</div>

<div class="room-grid">
<?php while ($r = $rooms->fetch_assoc()):
    $disc = $r['original_rate'] > 0 ? round((1 - $r['promo_rate'] / $r['original_rate']) * 100) : 0;
    $img  = $r['has_img']
        ? '../api/room-img.php?slug=' . urlencode($r['slug']) . '&v=' . (int)$r['image_ver']
        : '../' . ltrim($r['image'], '/');
?>
  <form method="post" enctype="multipart/form-data" class="card room-edit">
    <input type="hidden" name="room_id" value="<?= (int)$r['id'] ?>">
    <div class="room-edit-photo">
      <img src="<?= e($img) ?>" alt="" loading="lazy">
      <?php if ($r['has_img']): ?><span class="room-edit-badge">custom</span><?php endif; ?>
    </div>
    <div class="card-body">
      <div class="f-row">
        <div class="f-field"><label class="f-label">Page title (name)</label>
          <input name="name" class="f-input" value="<?= e($r['name']) ?>"></div>
        <div class="f-field"><label class="f-label">Booking card label</label>
          <input name="display_name" class="f-input" value="<?= e($r['display_name']) ?>"></div>
      </div>
      <div class="f-field"><label class="f-label">Wing / category</label>
        <input name="wing" class="f-input" value="<?= e($r['wing']) ?>"></div>
      <div class="f-field"><label class="f-label">Spec line (booking card)</label>
        <input name="description" class="f-input" value="<?= e($r['description']) ?>"></div>
      <div class="f-row">
        <div class="f-field"><label class="f-label">Original rate (PHP)</label>
          <input type="number" step="0.01" min="0" name="original_rate" class="f-input" value="<?= e($r['original_rate']) ?>"></div>
        <div class="f-field"><label class="f-label">Promo rate (PHP) — charged</label>
          <input type="number" step="0.01" min="0" name="promo_rate" class="f-input" value="<?= e($r['promo_rate']) ?>"></div>
      </div>
      <div class="f-row" style="align-items:center;">
        <span class="ref-chip" style="background:var(--gold-50);color:var(--gold-dark);border-color:#EBD9A8">−<?= $disc ?>% off</span>
        <label class="switch" style="margin-left:auto"><input type="checkbox" name="is_bookable" <?= $r['is_bookable'] ? 'checked' : '' ?>><span class="tr"></span></label>
        <span class="g-sub">Bookable</span>
      </div>
      <div class="f-field" style="margin-top:10px;"><label class="f-label">Room photo (JPG/PNG/WebP — compressed automatically)</label>
        <input type="file" name="image" accept="image/jpeg,image/png,image/webp" class="f-input room-img-input"></div>
      <?php if ($r['has_img']): ?>
      <label class="f-check"><input type="checkbox" name="remove_img" value="1"> Remove custom photo (use default)</label>
      <?php endif; ?>
      <button class="btn-x btn-gold" style="width:100%;margin-top:14px;"><i class="bi bi-check2"></i>Save <?= e($r['name']) ?></button>
    </div>
  </form>
<?php endwhile; ?>
</div>
<p class="form-note" style="margin-top:14px;">Slug: fixed per room · Rooms switched off are hidden from booking options.</p>
<?php admin_foot();
