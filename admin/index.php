<?php
require_once 'inc.php';
require_login();

$status = $_GET['status'] ?? '';
$valid  = ['pending','confirmed','declined','cancelled'];

/* stats */
$stats = [];
$sres = db()->query("SELECT status, COUNT(*) c, COALESCE(SUM(total),0) t FROM bookings GROUP BY status");
while ($r = $sres->fetch_assoc()) $stats[$r['status']] = $r;
$totalCount = array_sum(array_column($stats, 'c'));
$revenue = 0; foreach ($stats as $s) { $revenue += $s['t']; }

/* 14-day trend */
$days = [];
for ($i = 13; $i >= 0; $i--) $days[date('Y-m-d', strtotime("-$i days"))] = 0;
$tres = db()->query("SELECT DATE(created_at) d, COUNT(*) c FROM bookings
                     WHERE created_at >= CURDATE() - INTERVAL 13 DAY GROUP BY d");
while ($r = $tres->fetch_assoc()) if (isset($days[$r['d']])) $days[$r['d']] = (int)$r['c'];
$maxDay = max(1, max($days));

/* rows */
$where = in_array($status, $valid) ? 'WHERE status = ?' : '';
$sql = "SELECT * FROM bookings $where ORDER BY created_at DESC LIMIT 300";
if ($where) { $st = db()->prepare($sql); $st->bind_param('s', $status); $st->execute(); $rows = $st->get_result(); }
else $rows = db()->query($sql);

admin_head('Dashboard', 'index.php', 'Reservation requests & payments');
?>
<div class="page-head">
  <div><h2>Bookings</h2><div class="sub">All reservation requests submitted through the website</div></div>
  <div class="actions">
    <div class="search-box"><i class="bi bi-search"></i>
      <input class="f-input" placeholder="Search ref, guest, room…" data-search="#bkRows"></div>
  </div>
</div>

<div class="stat-grid">
  <div class="stat" style="--sc:#C4942A;--si:#FBF4E2">
    <span class="stat-ic"><i class="bi bi-hourglass-split"></i></span>
    <span><span class="num"><?= (int)($stats['pending']['c'] ?? 0) ?></span>
    <div class="lbl">Pending review</div>
    <div class="hint">Awaiting verification</div></span>
  </div>
  <div class="stat" style="--sc:#2A523B;--si:#E4EEE6">
    <span class="stat-ic"><i class="bi bi-check-circle"></i></span>
    <span><span class="num"><?= (int)($stats['confirmed']['c'] ?? 0) ?></span>
    <div class="lbl">Confirmed</div>
    <div class="hint">Payment verified</div></span>
  </div>
  <div class="stat" style="--sc:#B3402F;--si:#FBEBE7">
    <span class="stat-ic"><i class="bi bi-x-circle"></i></span>
    <span><span class="num"><?= (int)(($stats['declined']['c'] ?? 0) + ($stats['cancelled']['c'] ?? 0)) ?></span>
    <div class="lbl">Declined / cancelled</div>
    <div class="hint">Rejected requests</div></span>
  </div>
  <div class="stat" style="--sc:#1E3B2A;--si:#E4EEE6">
    <span class="stat-ic"><i class="bi bi-cash-stack"></i></span>
    <span><span class="num" style="font-size:18px;word-break:break-word"><?= e(peso($revenue)) ?></span>
    <div class="lbl">Pipeline value</div>
    <div class="hint"><?= $totalCount ?> total request(s)</div></span>
  </div>
</div>

<?php if ($totalCount): ?>
<div class="card"><div class="card-body" style="padding:18px 20px 10px">
  <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted);font-weight:600;letter-spacing:1px;text-transform:uppercase;margin-bottom:4px">
    <span>Requests — last 14 days</span></div>
  <div class="chart">
    <?php foreach ($days as $d => $c): ?>
      <div class="bar" style="height:<?= max(3, round($c / $maxDay * 100)) ?>%">
        <span class="tip"><?= date('M j', strtotime($d)) ?> · <?= $c ?></span></div>
    <?php endforeach; ?>
  </div>
  <div class="chart-x">
    <?php foreach ($days as $d => $c): ?><span><?= date('j', strtotime($d)) ?></span><?php endforeach; ?>
  </div>
</div></div>
<?php endif; ?>

<div class="sec-tabs">
  <a class="btn-pill <?= !$status ? 'on' : '' ?>" href="index.php">All <span class="cnt"><?= $totalCount ?></span></a>
  <?php foreach ($valid as $s): ?>
    <a class="btn-pill <?= $status === $s ? 'on' : '' ?>" href="?status=<?= $s ?>">
      <?= ucfirst($s) ?> <span class="cnt"><?= (int)($stats[$s]['c'] ?? 0) ?></span></a>
  <?php endforeach; ?>
</div>

<div class="card"><div class="card-body flush"><div class="tbl-wrap">
  <table class="tbl"><thead><tr>
    <th>Reference</th><th>Guest</th><th>Room</th><th>Stay</th>
    <th class="num">Total</th><th>Payment</th><th>Proof</th><th>Status</th><th>Received</th><th></th>
  </tr></thead><tbody id="bkRows">
  <?php while ($b = $rows->fetch_assoc()):
    $payIc = ['bank_transfer'=>'bi-bank','gcash'=>'bi-phone','qr_code'=>'bi-qr-code'][$b['payment_method']] ?? 'bi-dash'; ?>
  <tr class="row-link" data-href="booking.php?id=<?= $b['id'] ?>">
    <td><span class="ref-chip"><?= e($b['ref']) ?></span></td>
    <td><div class="guest-cell"><span class="g-av"><?= e(initials($b['first_name'].' '.$b['last_name'])) ?></span>
      <span><span class="g-name"><?= e($b['first_name'].' '.$b['last_name']) ?></span><br>
      <span class="g-sub"><?= e($b['email']) ?></span></span></div></td>
    <td><span class="g-name"><?= e($b['room_name']) ?></span><br><span class="g-sub"><?= e($b['room_type']) ?></span></td>
    <td><span class="g-name"><?= date('M j', strtotime($b['checkin'])) ?> → <?= date('M j', strtotime($b['checkout'])) ?></span><br>
      <span class="g-sub"><?= $b['nights'] ?>n · <?= $b['adults'] ?>+<?= $b['children'] ?> pax · <?= $b['rooms_qty'] ?> rm</span></td>
    <td class="num"><strong><?= e(peso($b['total'])) ?></strong></td>
    <td><span class="pay-ic"><i class="bi <?= $payIc ?>"></i>
      <?= $b['payment_method'] ? e(ucwords(str_replace('_',' ',$b['payment_method']))) : '—' ?></span></td>
    <td><?= $b['proof_file'] ? '<i class="bi bi-check-circle-fill proof-ok" title="Uploaded"></i>' : '<i class="bi bi-circle proof-no"></i>' ?></td>
    <td><span class="st st-<?= e($b['status']) ?>"><?= ucfirst($b['status']) ?></span></td>
    <td><span class="g-sub"><?= date('M j, g:ia', strtotime($b['created_at'])) ?></span></td>
    <td><i class="bi bi-chevron-right mut"></i></td>
  </tr>
  <?php endwhile; ?>
  <?php if (!$rows->num_rows): ?>
    <tr><td colspan="10"><div class="empty-state"><i class="bi bi-inbox"></i>
      No booking requests yet.<br><small>New website bookings will appear here instantly.</small></div></td></tr>
  <?php endif; ?>
  </tbody></table>
</div></div></div>
<?php admin_foot();
