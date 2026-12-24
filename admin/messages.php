<?php
require_once 'inc.php';
require_login();
$rows = db()->query('SELECT * FROM messages ORDER BY created_at DESC LIMIT 200');
admin_head('Messages', 'messages.php', 'Contact form enquiries');
?>
<div class="page-head">
  <div><h2>Messages</h2><div class="sub">Enquiries submitted through the website contact form</div></div>
  <div class="actions">
    <div class="search-box"><i class="bi bi-search"></i>
      <input class="f-input" placeholder="Search messages…" data-search="#msgRows"></div>
  </div>
</div>

<div class="card"><div class="card-body flush"><div class="tbl-wrap">
  <table class="tbl"><thead><tr>
    <th>Received</th><th>From</th><th>Subject</th><th style="width:44%">Message</th>
  </tr></thead><tbody id="msgRows">
  <?php while ($m = $rows->fetch_assoc()): ?>
    <tr>
      <td><span class="g-sub"><?= date('M j, g:ia', strtotime($m['created_at'])) ?></span></td>
      <td><div class="guest-cell"><span class="g-av"><?= e(initials($m['name'])) ?></span>
        <span><span class="g-name"><?= e($m['name']) ?></span><br>
        <span class="g-sub"><a href="mailto:<?= e($m['email']) ?>" style="color:var(--gold-dark)"><?= e($m['email']) ?></a>
          <?= $m['phone'] ? ' · ' . e($m['phone']) : '' ?></span></span></div></td>
      <td><span class="ref-chip"><?= e($m['subject']) ?></span></td>
      <td><span class="g-sub" style="color:var(--ink)"><?= nl2br(e(mb_strimwidth($m['message'], 0, 240, '…'))) ?></span></td>
    </tr>
  <?php endwhile; ?>
  <?php if (!$rows->num_rows): ?>
    <tr><td colspan="4"><div class="empty-state"><i class="bi bi-envelope-open"></i>No messages yet.</div></td></tr>
  <?php endif; ?>
  </tbody></table>
</div></div></div>
<?php admin_foot();
