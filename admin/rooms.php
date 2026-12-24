<?php
require_once 'inc.php';
require_login();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    foreach ($_POST['room'] ?? [] as $id => $r) {
        $id = (int)$id;
        $orig = max(0, (float)($r['original_rate'] ?? 0));
        $promo = max(0, (float)($r['promo_rate'] ?? 0));
        $bookable = !empty($r['is_bookable']) ? 1 : 0;
        $st = db()->prepare('UPDATE rooms SET original_rate=?, promo_rate=?, is_bookable=? WHERE id=?');
        $st->bind_param('ddii', $orig, $promo, $bookable, $id);
        $st->execute();
    }
    flash('ok', 'Room rates saved — live on the booking page.');
    header('Location: rooms.php'); exit;
}

$rooms = db()->query('SELECT * FROM rooms ORDER BY sort ASC, id ASC');
admin_head('Room Rates', 'rooms.php', 'Pricing & availability shown to guests');
?>
<div class="page-head">
  <div><h2>Room Rates</h2><div class="sub">Promo rate is what guests are charged per night — changes apply immediately</div></div>
  <div class="actions"><a class="btn-x btn-ghost sm" href="../booking.html" target="_blank"><i class="bi bi-eye"></i>Preview booking page</a></div>
</div>

<form method="post">
<div class="card"><div class="card-body flush"><div class="tbl-wrap">
  <table class="tbl"><thead><tr>
    <th>Room</th><th>Wing</th><th class="num">Original rate (PHP)</th>
    <th class="num">Promo rate (PHP)</th><th>Discount</th><th style="text-align:center">Bookable</th>
  </tr></thead><tbody>
  <?php while ($r = $rooms->fetch_assoc()):
    $disc = $r['original_rate'] > 0 ? round((1 - $r['promo_rate'] / $r['original_rate']) * 100) : 0; ?>
    <tr>
      <td><span class="g-name"><?= e($r['display_name'] ?: $r['name']) ?></span><br>
          <span class="g-sub"><?= e($r['slug']) ?></span></td>
      <td><span class="g-sub"><?= e($r['wing']) ?></span></td>
      <td class="num"><input type="number" step="0.01" min="0" class="f-input" style="width:130px;margin-left:auto;text-align:right;padding:8px 11px"
          name="room[<?= $r['id'] ?>][original_rate]" value="<?= e($r['original_rate']) ?>"></td>
      <td class="num"><input type="number" step="0.01" min="0" class="f-input" style="width:130px;margin-left:auto;text-align:right;padding:8px 11px"
          name="room[<?= $r['id'] ?>][promo_rate]" value="<?= e($r['promo_rate']) ?>"></td>
      <td><span class="ref-chip" style="background:var(--gold-50);color:var(--gold-dark);border-color:#EBD9A8">−<?= $disc ?>%</span></td>
      <td style="text-align:center"><label class="switch"><input type="checkbox"
          name="room[<?= $r['id'] ?>][is_bookable]" <?= $r['is_bookable'] ? 'checked' : '' ?>><span class="tr"></span></label></td>
    </tr>
  <?php endwhile; ?>
  </tbody></table>
</div></div></div>
<div class="save-bar">
  <button class="btn-x btn-gold"><i class="bi bi-check2"></i>Save all rates</button>
  <span class="note">Guests see the promo rate; rooms switched off are hidden from the booking options.</span>
</div>
</form>
<?php admin_foot();
