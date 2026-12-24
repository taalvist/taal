// Admin page renderers — server-side HTML (ported from the PHP admin).
import { esc, peso, initials } from './http.js';

const NAV = [
  ['index',    'Bookings',   'bi-calendar2-check'],
  ['messages', 'Messages',   'bi-envelope'],
  ['rooms',    'Room Rates', 'bi-tag'],
  ['settings', 'Settings',   'bi-sliders'],
];

export function layout({ title, active, crumb = '', user = 'admin', pending = 0, flash = '', flashErr = '', body = '' }) {
  const nav = NAV.map(([href, label, icon]) => `
    <a class="${active === href ? 'active' : ''}" href="/admin/${href}.php">
      <i class="bi ${icon}"></i>${label}
      ${href === 'index' && pending ? `<span class="pill">${pending}</span>` : ''}
    </a>`).join('');
  return `<!DOCTYPE html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · Taal Vista Admin</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:wght@500;600;700&display=swap" rel="stylesheet">
<link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" rel="stylesheet">
<link href="/assets/admin/admin.css" rel="stylesheet">
</head><body>
<div class="ad-shell">
  <div class="side-backdrop"></div>
  <aside class="ad-side" id="adSide">
    <div class="ad-brand"><span class="ad-brand-mark">TV</span>
      <span class="ad-brand-name">TAAL VISTA<small>Hotel Admin</small></span></div>
    <nav class="ad-nav"><div class="ad-nav-label">Manage</div>${nav}</nav>
    <div class="ad-side-foot">
      <div class="ad-user"><span class="ad-avatar">${esc(initials(user))}</span>
        <span><span class="who">${esc(user)}</span><br><span class="role">Administrator</span></span></div>
      <a href="/index.html" target="_blank"><i class="bi bi-box-arrow-up-right"></i>View website</a>
      <a href="/admin/logout.php"><i class="bi bi-box-arrow-left"></i>Sign out</a>
    </div>
  </aside>
  <div class="ad-main">
    <div class="ad-top">
      <button class="ad-burger" id="adBurger" aria-label="Menu"><i class="bi bi-list"></i></button>
      <div><h1>${esc(title)}</h1>${crumb ? `<div class="crumb">${esc(crumb)}</div>` : ''}</div>
      <div class="spacer"></div>
      <a class="btn-x sm btn-ghost" href="/booking.html" target="_blank"><i class="bi bi-globe2"></i>Live booking page</a>
    </div>
    <div class="ad-content">${body}</div>
  </div>
</div>
${flash ? `<div class="toasts"><div class="toast-x"><i class="bi bi-check-circle-fill"></i>${esc(flash)}</div></div>` : ''}
${flashErr ? `<div class="toasts"><div class="toast-x err"><i class="bi bi-exclamation-triangle-fill"></i>${esc(flashErr)}</div></div>` : ''}
<script src="/assets/admin/admin.js"></script>
</body></html>`;
}

export function loginPage(error = '') {
  return `<!DOCTYPE html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sign in · Taal Vista Admin</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:wght@500;600;700&display=swap" rel="stylesheet">
<link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" rel="stylesheet">
<link href="/assets/admin/admin.css" rel="stylesheet">
</head><body>
<div class="login-wrap">
  <div class="login-visual">
    <img src="/assets/images/hotel-view.jpg" alt="">
    <div class="veil"></div>
    <div class="quote"><div class="k">Administration</div>
      <h3>&ldquo;A timeless retreat where the beauty of Taal Lake meets 85 years of gracious hospitality.&rdquo;</h3></div>
  </div>
  <div class="login-form-side"><div class="login-card">
    <div class="lc-brand"><div class="lc-mark">TV</div>
      <div class="lc-name">TAAL VISTA</div><div class="lc-sub">Hotel Admin</div></div>
    ${error ? `<div class="login-err"><i class="bi bi-exclamation-circle"></i>${esc(error)}</div>` : ''}
    <form method="post" action="/admin/login.php">
      <div style="margin-bottom:16px"><label class="f-label">Username</label>
        <input type="text" name="username" class="f-input" required autofocus autocomplete="username"></div>
      <div style="margin-bottom:26px"><label class="f-label">Password</label>
        <input type="password" name="password" class="f-input" required autocomplete="current-password"></div>
      <button class="btn-x btn-gold" style="width:100%;justify-content:center;padding:13px">Sign in to dashboard</button>
    </form>
    <p class="mut" style="text-align:center;font-size:12px;margin-top:22px">
      <a href="/index.html" style="color:var(--gold-dark)">← Back to website</a></p>
  </div></div>
</div></body></html>`;
}

const fmtD = d => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const fmtDT = d => new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const fmtFull = d => new Date(d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
const PAY_IC = { bank_transfer: 'bi-bank', gcash: 'bi-phone', qr_code: 'bi-qr-code' };

export function indexPage({ stats, days, rows, status }) {
  const total = Object.values(stats).reduce((a, s) => a + Number(s.c), 0);
  const revenue = Object.values(stats).reduce((a, s) => a + Number(s.t), 0);
  const maxDay = Math.max(1, ...Object.values(days));
  const valid = ['pending', 'confirmed', 'declined', 'cancelled'];

  const statCard = (color, bg, icon, num, lbl, hint) => `
    <div class="stat" style="--sc:${color};--si:${bg}">
      <span class="stat-ic"><i class="bi ${icon}"></i></span>
      <span><span class="num">${num}</span><div class="lbl">${lbl}</div><div class="hint">${hint}</div></span>
    </div>`;

  const chart = total ? `
    <div class="card"><div class="card-body" style="padding:18px 20px 10px">
      <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted);font-weight:600;letter-spacing:1px;text-transform:uppercase;margin-bottom:4px">
        <span>Requests — last 14 days</span></div>
      <div class="chart">${Object.entries(days).map(([d, c]) =>
        `<div class="bar" style="height:${Math.max(3, Math.round(c / maxDay * 100))}%"><span class="tip">${fmtD(d)} · ${c}</span></div>`).join('')}
      </div>
      <div class="chart-x">${Object.keys(days).map(d => `<span>${new Date(d).getDate()}</span>`).join('')}</div>
    </div></div>` : '';

  const pills = `<div class="sec-tabs">
    <a class="btn-pill ${!status ? 'on' : ''}" href="/admin/index.php">All <span class="cnt">${total}</span></a>
    ${valid.map(s => `<a class="btn-pill ${status === s ? 'on' : ''}" href="/admin/index.php?status=${s}">
      ${s[0].toUpperCase() + s.slice(1)} <span class="cnt">${stats[s]?.c || 0}</span></a>`).join('')}
  </div>`;

  const trs = rows.map(b => `
    <tr class="row-link" data-href="/admin/booking.php?id=${b.id}">
      <td><span class="ref-chip">${esc(b.ref)}</span></td>
      <td><div class="guest-cell"><span class="g-av">${esc(initials(b.first_name + ' ' + b.last_name))}</span>
        <span><span class="g-name">${esc(b.first_name + ' ' + b.last_name)}</span><br>
        <span class="g-sub">${esc(b.email)}</span></span></div></td>
      <td><span class="g-name">${esc(b.room_name)}</span><br><span class="g-sub">${esc(b.room_type)}</span></td>
      <td><span class="g-name">${fmtD(b.checkin)} → ${fmtD(b.checkout)}</span><br>
        <span class="g-sub">${b.nights}n · ${b.adults}+${b.children} pax · ${b.rooms_qty} rm</span></td>
      <td class="num"><strong>${esc(peso(b.total))}</strong></td>
      <td><span class="pay-ic"><i class="bi ${PAY_IC[b.payment_method] || 'bi-dash'}"></i>
        ${b.payment_method ? esc(b.payment_method.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())) : '—'}</span></td>
      <td>${b.proof_file ? '<i class="bi bi-check-circle-fill proof-ok"></i>' : '<i class="bi bi-circle proof-no"></i>'}</td>
      <td><span class="st st-${esc(b.status)}">${esc(b.status[0].toUpperCase() + b.status.slice(1))}</span></td>
      <td><span class="g-sub">${fmtDT(b.created_at)}</span></td>
      <td><i class="bi bi-chevron-right mut"></i></td>
    </tr>`).join('');

  const body = `
  <div class="page-head">
    <div><h2>Bookings</h2><div class="sub">All reservation requests submitted through the website</div></div>
    <div class="actions"><div class="search-box"><i class="bi bi-search"></i>
      <input class="f-input" placeholder="Search ref, guest, room…" data-search="#bkRows"></div></div>
  </div>
  <div class="stat-grid">
    ${statCard('#C4942A', '#FBF4E2', 'bi-hourglass-split', stats.pending?.c || 0, 'Pending review', 'Awaiting verification')}
    ${statCard('#2A523B', '#E4EEE6', 'bi-check-circle', stats.confirmed?.c || 0, 'Confirmed', 'Payment verified')}
    ${statCard('#B3402F', '#FBEBE7', 'bi-x-circle', (stats.declined?.c || 0) + (stats.cancelled?.c || 0), 'Declined / cancelled', 'Rejected requests')}
    ${statCard('#1E3B2A', '#E4EEE6', 'bi-cash-stack', `<span style="font-size:18px">${esc(peso(revenue))}</span>`, 'Pipeline value', `${total} total request(s)`)}
  </div>
  ${chart}${pills}
  <div class="card"><div class="card-body flush"><div class="tbl-wrap">
    <table class="tbl"><thead><tr>
      <th>Reference</th><th>Guest</th><th>Room</th><th>Stay</th>
      <th class="num">Total</th><th>Payment</th><th>Proof</th><th>Status</th><th>Received</th><th></th>
    </tr></thead><tbody id="bkRows">
      ${trs || `<tr><td colspan="10"><div class="empty-state"><i class="bi bi-inbox"></i>
        No booking requests yet.<br><small>New website bookings will appear here instantly.</small></div></td></tr>`}
    </tbody></table>
  </div></div></div>`;
  return body;
}

export function bookingPage(b) {
  const isImg = b.proof_mime?.startsWith('image/');
  const stat = v => `<button name="status" value="${v}" class="btn-x ${{confirmed:'btn-green',declined:'btn-danger-o'}[v]||'btn-ghost'}" style="justify-content:center" ${b.status===v?'disabled':''}>`;
  const body = `
  <div class="page-head">
    <div><h2>${esc(b.room_name)}</h2>
      <div class="sub">${fmtFull(b.checkin)} → ${fmtFull(b.checkout)} · ${b.nights} night(s)</div></div>
    <div class="actions">
      <span class="st st-${esc(b.status)}" style="font-size:12px;padding:8px 14px">${esc(b.status[0].toUpperCase()+b.status.slice(1))}</span>
      <a class="btn-x btn-ghost sm" href="/admin/index.php"><i class="bi bi-arrow-left"></i>All bookings</a>
    </div>
  </div>
  <div class="row" style="display:grid;grid-template-columns:1.4fr 1fr;gap:22px;align-items:start">
    <div>
      <div class="card"><div class="card-head"><i class="bi bi-moon-stars"></i>Stay details
        <span class="right"><button class="btn-x sm btn-ghost" data-copy="${esc(b.ref)}"><i class="bi bi-clipboard"></i>Copy ref</button></span></div>
        <div class="card-body"><table class="kv">
          <tr><th>Reference</th><td><span class="ref-chip">${esc(b.ref)}</span></td></tr>
          <tr><th>Room</th><td>${esc(b.room_name)} <span class="mut">(${esc(b.room_type)})</span></td></tr>
          <tr><th>Check-in</th><td>${fmtFull(b.checkin)}</td></tr>
          <tr><th>Check-out</th><td>${fmtFull(b.checkout)}</td></tr>
          <tr><th>Guests</th><td>${b.adults} adult(s) · ${b.children} child(ren) · ${b.rooms_qty} room(s)</td></tr>
          <tr><th>Total</th><td class="big">${esc(peso(b.total))}</td></tr>
          ${b.special_requests ? `<tr><th>Special requests</th><td>${esc(b.special_requests).replace(/\n/g,'<br>')}</td></tr>` : ''}
        </table></div></div>
      <div class="card"><div class="card-head"><i class="bi bi-person"></i>Guest</div>
        <div class="card-body">
          <div class="guest-cell" style="margin-bottom:16px">
            <span class="g-av" style="width:46px;height:46px;font-size:15px">${esc(initials(b.first_name + ' ' + b.last_name))}</span>
            <span><span class="g-name" style="font-size:16px">${esc(b.first_name + ' ' + b.last_name)}</span><br>
            <span class="g-sub">Submitted ${fmtDT(b.created_at)}</span></span></div>
          <table class="kv">
            <tr><th>Email</th><td><a href="mailto:${esc(b.email)}" style="color:var(--gold-dark)">${esc(b.email)}</a></td></tr>
            <tr><th>Phone</th><td><a href="tel:${esc(b.phone)}" style="color:var(--gold-dark)">${esc(b.phone)}</a></td></tr>
            <tr><th>Payment method</th><td><span class="pay-ic"><i class="bi ${PAY_IC[b.payment_method] || 'bi-dash'}"></i>
              ${b.payment_method ? esc(b.payment_method.replace(/_/g,' ')) : '<span class="mut">Not selected</span>'}</span></td></tr>
          </table></div></div>
    </div>
    <div>
      <div class="card"><div class="card-head"><i class="bi bi-flag"></i>Review status</div>
        <div class="card-body">
          <p class="mut" style="font-size:12.5px;margin-top:0">Verify the proof of payment below, then update the request.</p>
          <form method="post" action="/admin/booking.php?id=${b.id}" style="display:grid;gap:8px">
            ${stat('confirmed')}<i class="bi bi-check-lg"></i>Confirm booking</button>
            ${stat('pending')}<i class="bi bi-hourglass-split"></i>Keep pending</button>
            ${stat('declined')}<i class="bi bi-x-lg"></i>Decline</button>
            ${stat('cancelled')}<i class="bi bi-slash-circle"></i>Cancel</button>
          </form>
          <hr class="hr">
          <form method="post" action="/admin/booking.php?id=${b.id}" onsubmit="return confirm('Permanently delete booking ${esc(b.ref)}? This cannot be undone.')">
            <button name="delete" value="1" class="btn-x btn-danger-o" style="justify-content:center;width:100%">
              <i class="bi bi-trash3"></i>Delete booking</button>
          </form></div></div>
      <div class="card"><div class="card-head"><i class="bi bi-receipt"></i>Proof of payment
        ${b.proof_file ? `<span class="right"><a class="btn-x sm btn-ghost" href="/admin/proof.php?id=${b.id}" target="_blank"><i class="bi bi-box-arrow-up-right"></i>Open</a></span>` : ''}</div>
        <div class="card-body">
          ${b.proof_file ? `
            <div class="proof-box">
              ${isImg ? `<a href="/admin/proof.php?id=${b.id}" target="_blank"><img src="/admin/proof.php?id=${b.id}" alt="Proof of payment"></a>`
                      : `<i class="bi bi-file-earmark-pdf" style="font-size:42px;color:var(--danger)"></i>
                         <p style="margin:10px 0 2px"><a href="/admin/proof.php?id=${b.id}" target="_blank" style="color:var(--gold-dark);font-weight:600">${esc(b.proof_file)}</a></p>`}
            </div>
            <p class="mut" style="font-size:11.5px;margin:10px 0 0">Attached to the notification email — only admins can view it.</p>`
          : `<div class="empty-state"><i class="bi bi-cloud-arrow-up"></i>The guest hasn't uploaded proof of payment yet.</div>`}
        </div></div>
    </div>
  </div>
  <style>@media (max-width:900px){ .row{grid-template-columns:1fr !important} }</style>`;
  return body;
}

export function roomsPage(rooms) {
  const cards = rooms.map(r => {
    const disc = r.original_rate > 0 ? Math.round((1 - r.promo_rate / r.original_rate) * 100) : 0;
    const img = r.has_img
      ? `/api/room-img.php?slug=${encodeURIComponent(r.slug)}&v=${r.image_ver || 0}`
      : '/' + String(r.image || '').replace(/^\/+/, '');
    return `
  <form method="post" action="/admin/rooms.php" enctype="multipart/form-data" class="card room-edit">
    <input type="hidden" name="room_id" value="${r.id}">
    <div class="room-edit-photo">
      <img src="${esc(img)}" alt="" loading="lazy">
      ${r.has_img ? '<span class="room-edit-badge">custom</span>' : ''}
    </div>
    <div class="card-body">
      <div class="f-row">
        <div class="f-field"><label class="f-label">Page title (name)</label>
          <input name="name" class="f-input" value="${esc(r.name)}"></div>
        <div class="f-field"><label class="f-label">Booking card label</label>
          <input name="display_name" class="f-input" value="${esc(r.display_name)}"></div>
      </div>
      <div class="f-field"><label class="f-label">Wing / category</label>
        <input name="wing" class="f-input" value="${esc(r.wing)}"></div>
      <div class="f-field"><label class="f-label">Spec line (booking card)</label>
        <input name="description" class="f-input" value="${esc(r.description)}"></div>
      <div class="f-row">
        <div class="f-field"><label class="f-label">Original rate (PHP)</label>
          <input type="number" step="0.01" min="0" name="original_rate" class="f-input" value="${esc(r.original_rate)}"></div>
        <div class="f-field"><label class="f-label">Promo rate (PHP) — charged</label>
          <input type="number" step="0.01" min="0" name="promo_rate" class="f-input" value="${esc(r.promo_rate)}"></div>
      </div>
      <div class="f-row" style="align-items:center;">
        <span class="ref-chip" style="background:var(--gold-50);color:var(--gold-dark);border-color:#EBD9A8">−${disc}% off</span>
        <label class="switch" style="margin-left:auto"><input type="checkbox" name="is_bookable" ${r.is_bookable ? 'checked' : ''}><span class="tr"></span></label>
        <span class="g-sub">Bookable</span>
      </div>
      <div class="f-field" style="margin-top:10px;"><label class="f-label">Room photo (JPG/PNG/WebP — compressed automatically)</label>
        <input type="file" name="image" accept="image/jpeg,image/png,image/webp" class="f-input room-img-input"></div>
      ${r.has_img ? `<label class="f-check"><input type="checkbox" name="remove_img" value="1"> Remove custom photo (use default)</label>` : ''}
      <button class="btn-x btn-gold" style="width:100%;margin-top:14px;"><i class="bi bi-check2"></i>Save ${esc(r.name)}</button>
    </div>
  </form>`;
  }).join('');
  return `
  <div class="page-head">
    <div><h2>Rooms &amp; Rates</h2><div class="sub">Edit each room and save — changes go live immediately</div></div>
    <div class="actions"><a class="btn-x btn-ghost sm" href="/booking.html" target="_blank"><i class="bi bi-eye"></i>Preview booking page</a></div>
  </div>
  <div class="room-grid">${cards}</div>
  <p class="form-note" style="margin-top:14px;">Slug: fixed per room · Rooms switched off are hidden from booking options.</p>`;
}

export function messagesPage(rows) {
  const trs = rows.map(m => `
    <tr>
      <td><span class="g-sub">${fmtDT(m.created_at)}</span></td>
      <td><div class="guest-cell"><span class="g-av">${esc(initials(m.name))}</span>
        <span><span class="g-name">${esc(m.name)}</span><br>
        <span class="g-sub"><a href="mailto:${esc(m.email)}" style="color:var(--gold-dark)">${esc(m.email)}</a>
          ${m.phone ? ' · ' + esc(m.phone) : ''}</span></span></div></td>
      <td><span class="ref-chip">${esc(m.subject)}</span></td>
      <td><span class="g-sub" style="color:var(--ink)">${esc(String(m.message).slice(0, 240)).replace(/\n/g,'<br>')}</span></td>
    </tr>`).join('');
  return `
  <div class="page-head">
    <div><h2>Messages</h2><div class="sub">Enquiries submitted through the website contact form</div></div>
    <div class="actions"><div class="search-box"><i class="bi bi-search"></i>
      <input class="f-input" placeholder="Search messages…" data-search="#msgRows"></div></div>
  </div>
  <div class="card"><div class="card-body flush"><div class="tbl-wrap">
    <table class="tbl"><thead><tr><th>Received</th><th>From</th><th>Subject</th><th style="width:44%">Message</th></tr></thead>
    <tbody id="msgRows">${trs || `<tr><td colspan="4"><div class="empty-state"><i class="bi bi-envelope-open"></i>No messages yet.</div></td></tr>`}</tbody></table>
  </div></div></div>`;
}

export function settingsPage(s, flashMsg) {
  const v = k => esc(s[k] ?? '');
  const inp = (k, extra = '') => `<input name="${k}" class="f-input" ${extra} value="${v(k)}">`;
  const social = ['facebook_url|Facebook','instagram_url|Instagram','youtube_url|YouTube','twitter_url|X / Twitter','tripadvisor_url|Tripadvisor']
    .map(pair => { const [k, l] = pair.split('|'); return `<div><label class="f-label">${l}</label><input name="${k}" class="f-input" placeholder="https://…" value="${v(k)}"></div>`; }).join('');
  const body = `
  <div class="page-head"><div><h2>Settings</h2>
    <div class="sub">Everything here updates the live website immediately — no redeploy needed</div></div></div>
  <form method="post" action="/admin/settings.php" enctype="multipart/form-data">
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:22px;align-items:start" class="set-grid">
    <div>
      <div class="card"><div class="card-head"><i class="bi bi-bank"></i>Bank transfer <span class="sub">shown on the payment step</span></div>
        <div class="card-body"><div class="f-grid c2">
          <div><label class="f-label">Bank name</label>${inp('bank_name')}</div>
          <div><label class="f-label">Branch</label>${inp('bank_branch')}</div>
          <div><label class="f-label">Account name</label>${inp('bank_account_name')}</div>
          <div><label class="f-label">Account number</label>${inp('bank_account_number', 'class="f-input mono"')}</div>
        </div></div></div>
      <div class="card"><div class="card-head"><i class="bi bi-phone"></i>GCash &amp; QR</div>
        <div class="card-body"><div class="f-grid c2">
          <div><label class="f-label">GCash account name</label>${inp('gcash_name')}</div>
          <div><label class="f-label">GCash number</label>${inp('gcash_number', 'class="f-input mono"')}</div>
          <div><label class="f-label">QR image</label>
            <input type="file" name="qr_image" class="f-input" accept="image/*" style="padding:8px">
            <div class="f-hint">PNG/JPG up to 4 MB — shown in the QR payment panel.</div></div>
          <div>${s.qr_image ? `<label class="f-label">Current</label>
            <div class="qr-preview"><img src="/${esc(s.qr_image)}?v=${Date.now()}" alt="QR"></div>` : ''}</div>
          <div style="grid-column:1/-1"><label class="f-label">QR caption</label>${inp('qr_note')}</div>
        </div></div></div>
      <div class="card"><div class="card-head"><i class="bi bi-shield-lock"></i>Admin password</div>
        <div class="card-body"><label class="f-label">New password</label>
          <input type="password" name="new_password" class="f-input" minlength="8" autocomplete="new-password" placeholder="Leave blank to keep current">
          <div class="f-hint">Minimum 8 characters.</div></div></div>
    </div>
    <div>
      <div class="card"><div class="card-head"><i class="bi bi-telephone"></i>Contact details <span class="sub">top bar · footer · contact page</span></div>
        <div class="card-body"><div class="f-grid c2">
          <div><label class="f-label">Reservations email</label>${inp('reservations_email')}</div>
          <div><label class="f-label">Landline</label>${inp('landline')}</div>
          <div><label class="f-label">Mobile number</label>${inp('mobile_number')}</div>
          <div><label class="f-label">WhatsApp number</label>${inp('whatsapp_number', 'class="f-input mono"')}
            <div class="f-hint">Digits only — e.g. 639178091254</div></div>
          <div style="grid-column:1/-1"><label class="f-label">Address</label>${inp('address')}</div>
        </div></div></div>
      <div class="card"><div class="card-head"><i class="bi bi-share"></i>Social links <span class="sub">blank = icon hidden</span></div>
        <div class="card-body"><div class="f-grid">${social}</div></div></div>
      <div class="card"><div class="card-head"><i class="bi bi-envelope-at"></i>Email notifications</div>
        <div class="card-body"><div class="f-grid c2">
          <div style="grid-column:1/-1"><label class="f-label">Notification email</label>${inp('admin_email')}
            <div class="f-hint">Receives payment notifications with the proof attached.</div></div>
          <div><label class="f-label">SMTP host</label>${inp('smtp_host', 'placeholder="smtp.gmail.com"')}</div>
          <div><label class="f-label">Port</label>${inp('smtp_port')}</div>
          <div><label class="f-label">SMTP username</label>${inp('smtp_user', 'placeholder="you@gmail.com"')}</div>
          <div><label class="f-label">SMTP app password</label>
            <input type="password" name="smtp_pass" class="f-input" placeholder="${s.smtp_pass ? '•••••••• (saved)' : 'Gmail App Password'}"></div>
          <div><label class="f-label">From address</label>${inp('smtp_from')}</div>
          <div><label class="f-label">From name</label>${inp('smtp_from_name')}</div>
          <div style="grid-column:1/-1"><div class="f-hint">On Vercel, SMTP values also come from environment
            variables — values saved here take precedence.</div></div>
        </div></div></div>
    </div>
  </div>
  <div class="save-bar"><button class="btn-x btn-gold"><i class="bi bi-check2"></i>Save all settings</button>
    <span class="note">Payment, contact and social changes reflect on the website on the next page load.</span></div>
  </form>
  <style>@media (max-width:1000px){ .set-grid{grid-template-columns:1fr !important} }</style>`;
  return body;
}
