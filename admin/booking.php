<?php
require_once 'inc.php';
require_login();

$id = (int)($_GET['id'] ?? 0);
$st = db()->prepare('SELECT * FROM bookings WHERE id = ?');
$st->bind_param('i', $id);
$st->execute();
$b = $st->get_result()->fetch_assoc();
if (!$b) { header('Location: index.php'); exit; }

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['status'])) {
    $s = $_POST['status'];
    if (in_array($s, ['pending','confirmed','declined','cancelled'])) {
        $st = db()->prepare('UPDATE bookings SET status = ?, updated_at = NOW() WHERE id = ?');
        $st->bind_param('si', $s, $id);
        $st->execute();
        flash('ok', 'Booking ' . $b['ref'] . ' marked as ' . $s . '.');
        header('Location: booking.php?id=' . $id); exit;
    }
}
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['delete'])) {
    if ($b['proof_file']) @unlink(UPLOAD_DIR . basename($b['proof_file']));
    $st = db()->prepare('DELETE FROM bookings WHERE id = ?');
    $st->bind_param('i', $id);
    $st->execute();
    flash('ok', 'Booking ' . $b['ref'] . ' deleted.');
    header('Location: index.php'); exit;
}

admin_head($b['ref'], 'index.php', 'Booking request · received ' . date('M j, Y g:i a', strtotime($b['created_at'])));
$isImg = $b['proof_file'] && preg_match('/\.(jpe?g|png|gif|webp)$/i', $b['proof_file']);
$payIc = ['bank_transfer'=>'bi-bank','gcash'=>'bi-phone','qr_code'=>'bi-qr-code'][$b['payment_method']] ?? 'bi-dash';
?>
<div class="page-head">
  <div><h2><?= e($b['room_name']) ?></h2>
    <div class="sub"><?= date('l, M j', strtotime($b['checkin'])) ?> → <?= date('l, M j, Y', strtotime($b['checkout'])) ?> · <?= $b['nights'] ?> night(s)</div></div>
  <div class="actions">
    <span class="st st-<?= e($b['status']) ?>" style="font-size:12px;padding:8px 14px"><?= ucfirst($b['status']) ?></span>
    <a class="btn-x btn-ghost sm" href="index.php"><i class="bi bi-arrow-left"></i>All bookings</a>
  </div>
</div>

<div class="row" style="display:grid;grid-template-columns:1.4fr 1fr;gap:22px;align-items:start">
  <div>
    <div class="card">
      <div class="card-head"><i class="bi bi-moon-stars"></i>Stay details
        <span class="right"><button class="btn-x sm btn-ghost" data-copy="<?= e($b['ref']) ?>"><i class="bi bi-clipboard"></i>Copy ref</button></span></div>
      <div class="card-body"><table class="kv">
        <tr><th>Reference</th><td><span class="ref-chip"><?= e($b['ref']) ?></span></td></tr>
        <tr><th>Room</th><td><?= e($b['room_name']) ?> <span class="mut">(<?= e($b['room_type']) ?>)</span></td></tr>
        <tr><th>Check-in</th><td><?= date('l, M j, Y', strtotime($b['checkin'])) ?></td></tr>
        <tr><th>Check-out</th><td><?= date('l, M j, Y', strtotime($b['checkout'])) ?></td></tr>
        <tr><th>Guests</th><td><?= $b['adults'] ?> adult(s) · <?= $b['children'] ?> child(ren) · <?= $b['rooms_qty'] ?> room(s)</td></tr>
        <tr><th>Total</th><td class="big"><?= e(peso($b['total'])) ?></td></tr>
        <?php if ($b['special_requests']): ?>
        <tr><th>Special requests</th><td><?= nl2br(e($b['special_requests'])) ?></td></tr>
        <?php endif; ?>
      </table></div>
    </div>

    <div class="card">
      <div class="card-head"><i class="bi bi-person"></i>Guest</div>
      <div class="card-body">
        <div class="guest-cell" style="margin-bottom:16px">
          <span class="g-av" style="width:46px;height:46px;font-size:15px"><?= e(initials($b['first_name'].' '.$b['last_name'])) ?></span>
          <span><span class="g-name" style="font-size:16px"><?= e($b['first_name'].' '.$b['last_name']) ?></span><br>
          <span class="g-sub">Submitted <?= date('M j, Y \a\t g:i a', strtotime($b['created_at'])) ?></span></span>
        </div>
        <table class="kv">
          <tr><th>Email</th><td><a href="mailto:<?= e($b['email']) ?>" style="color:var(--gold-dark)"><?= e($b['email']) ?></a></td></tr>
          <tr><th>Phone</th><td><a href="tel:<?= e($b['phone']) ?>" style="color:var(--gold-dark)"><?= e($b['phone']) ?></a></td></tr>
          <tr><th>Payment method</th><td><span class="pay-ic"><i class="bi <?= $payIc ?>"></i>
            <?= $b['payment_method'] ? e(ucwords(str_replace('_',' ',$b['payment_method']))) : '<span class="mut">Not selected</span>' ?></span></td></tr>
        </table>
      </div>
    </div>
  </div>

  <div>
    <div class="card">
      <div class="card-head"><i class="bi bi-flag"></i>Review status</div>
      <div class="card-body">
        <p class="mut" style="font-size:12.5px;margin-top:0">Verify the proof of payment below, then update the request.</p>
        <form method="post" style="display:grid;gap:8px">
          <button name="status" value="confirmed" class="btn-x btn-green" style="justify-content:center" <?= $b['status']==='confirmed'?'disabled':'' ?>>
            <i class="bi bi-check-lg"></i>Confirm booking</button>
          <button name="status" value="pending" class="btn-x btn-ghost" style="justify-content:center" <?= $b['status']==='pending'?'disabled':'' ?>>
            <i class="bi bi-hourglass-split"></i>Keep pending</button>
          <button name="status" value="declined" class="btn-x btn-danger-o" style="justify-content:center" <?= $b['status']==='declined'?'disabled':'' ?>>
            <i class="bi bi-x-lg"></i>Decline</button>
          <button name="status" value="cancelled" class="btn-x btn-ghost" style="justify-content:center" <?= $b['status']==='cancelled'?'disabled':'' ?>>
            <i class="bi bi-slash-circle"></i>Cancel</button>
        </form>
        <hr class="hr">
        <form method="post" onsubmit="return confirm('Permanently delete booking <?= e($b['ref']) ?>? This cannot be undone.')">
          <button name="delete" value="1" class="btn-x btn-danger-o" style="justify-content:center;width:100%">
            <i class="bi bi-trash3"></i>Delete booking</button>
        </form>
      </div>
    </div>

    <div class="card">
      <div class="card-head"><i class="bi bi-receipt"></i>Proof of payment
        <?php if ($b['proof_file']): ?><span class="right"><a class="btn-x sm btn-ghost" href="proof.php?id=<?= $b['id'] ?>" target="_blank"><i class="bi bi-box-arrow-up-right"></i>Open</a></span><?php endif; ?></div>
      <div class="card-body">
        <?php if ($b['proof_file']): ?>
          <div class="proof-box">
            <?php if ($isImg): ?>
              <a href="proof.php?id=<?= $b['id'] ?>" target="_blank"><img src="proof.php?id=<?= $b['id'] ?>" alt="Proof of payment"></a>
            <?php else: ?>
              <i class="bi bi-file-earmark-pdf" style="font-size:42px;color:var(--danger)"></i>
              <p style="margin:10px 0 2px"><a href="proof.php?id=<?= $b['id'] ?>" target="_blank" style="color:var(--gold-dark);font-weight:600"><?= e($b['proof_file']) ?></a></p>
            <?php endif; ?>
          </div>
          <p class="mut" style="font-size:11.5px;margin:10px 0 0">Attached to the notification email and stored privately — only admins can view it.</p>
        <?php else: ?>
          <div class="empty-state"><i class="bi bi-cloud-arrow-up"></i>
            The guest hasn't uploaded proof of payment yet.</div>
        <?php endif; ?>
      </div>
    </div>
  </div>
</div>
<style>@media (max-width:900px){ .row{grid-template-columns:1fr !important} }</style>
<?php admin_foot();
