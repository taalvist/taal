// Admin catch-all — serves every /admin/* route on Vercel.
// Rewrites send /admin/(.*) here; slugs may carry a .php suffix
// (same URLs as the XAMPP/PHP version).
import bcrypt from 'bcryptjs';
import { pool } from '../_lib/db.js';
import { settingsAll, settingSet } from '../_lib/settings.js';
import { html, redirect, parseForm, adminUser, setAdminCookie, clearAdminCookie, checkLogin } from '../_lib/http.js';
import * as V from '../_lib/adminViews.js';

export const config = { api: { bodyParser: false } };
export const maxDuration = 30;

const MIME_EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

function setFlash(res, msg, err = false) {
  res.setHeader('Set-Cookie', `tvh_flash=${Buffer.from((err ? 'E' : 'O') + msg).toString('base64url')}; Path=/; HttpOnly; SameSite=Lax; Max-Age=30`);
}
function getFlash(req, res) {
  const raw = (req.headers.cookie || '').split(';').map(s => s.trim()).find(c => c.startsWith('tvh_flash='));
  if (!raw) return { ok: '', err: '' };
  res.setHeader('Set-Cookie', 'tvh_flash=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
  const v = Buffer.from(decodeURIComponent(raw.split('=')[1]), 'base64url').toString();
  return v[0] === 'E' ? { ok: '', err: v.slice(1) } : { ok: v.slice(1), err: '' };
}

export default async function handler(req, res) {
  try {
    const url = new URL(req.url, 'http://x');
    // Derive the page from the path itself — rewrite destinations like
    // /api/admin/login.php arrive here whether or not Vercel populates slug.
    let seg = url.pathname.replace(/^\/(?:api\/)?admin\/?/, '').replace(/\.php$/, '');
    let page = seg.split('/')[0] || 'index';
    const q = url.searchParams;
    const user = adminUser(req);

    /* ---------- public: login / logout ---------- */
    if (page === 'login') {
      if (req.method === 'POST') {
        const { fields } = await parseForm(req);
        if (await checkLogin((fields.username || '').trim(), fields.password || '')) {
          setAdminCookie(res, fields.username.trim());
          return redirect(res, '/admin/index.php');
        }
        return html(res, V.loginPage('Invalid username or password.'), 401);
      }
      if (user) return redirect(res, '/admin/index.php');
      return html(res, V.loginPage());
    }
    if (page === 'logout') {
      clearAdminCookie(res);
      return redirect(res, '/admin/login.php');
    }

    /* ---------- everything else needs auth ---------- */
    if (!user) return redirect(res, '/admin/login.php');
    const fl = getFlash(req, res);
    const [pc] = await pool().query("SELECT COUNT(*) c FROM bookings WHERE status='pending'");
    const ctx = { user, pending: pc[0].c, flash: fl.ok, flashErr: fl.err };

    if (page === 'index') {
      const status = q.get('status') || '';
      const valid = ['pending','confirmed','declined','cancelled'];
      const [srows] = await pool().query('SELECT status, COUNT(*) c, COALESCE(SUM(total),0) t FROM bookings GROUP BY status');
      const stats = {}; for (const r of srows) stats[r.status] = r;
      const days = {};
      for (let i = 13; i >= 0; i--) days[new Date(Date.now() - i * 86400000).toISOString().slice(0, 10)] = 0;
      const [trows] = await pool().query("SELECT DATE(created_at) d, COUNT(*) c FROM bookings WHERE created_at >= CURDATE() - INTERVAL 13 DAY GROUP BY d");
      for (const r of trows) { const k = new Date(r.d).toISOString().slice(0, 10); if (k in days) days[k] = r.c; }
      const [rows] = valid.includes(status)
        ? await pool().query('SELECT * FROM bookings WHERE status = ? ORDER BY created_at DESC LIMIT 300', [status])
        : await pool().query('SELECT * FROM bookings ORDER BY created_at DESC LIMIT 300');
      return html(res, V.layout({ title: 'Dashboard', active: 'index', crumb: 'Reservation requests & payments', ...ctx, body: V.indexPage({ stats, days, rows, status }) }));
    }

    if (page === 'booking') {
      const id = Number(q.get('id')) || 0;
      const [rows] = await pool().query('SELECT * FROM bookings WHERE id = ?', [id]);
      const b = rows[0];
      if (!b) return redirect(res, '/admin/index.php');
      if (req.method === 'POST') {
        const { fields } = await parseForm(req);
        if (fields.delete) {
          await pool().query('DELETE FROM bookings WHERE id = ?', [id]);
          setFlash(res, `Booking ${b.ref} deleted.`);
          return redirect(res, '/admin/index.php');
        }
        const s = fields.status;
        if (['pending','confirmed','declined','cancelled'].includes(s)) {
          await pool().query('UPDATE bookings SET status = ?, updated_at = NOW() WHERE id = ?', [s, id]);
          setFlash(res, `Booking ${b.ref} marked as ${s}.`);
        }
        return redirect(res, `/admin/booking.php?id=${id}`);
      }
      return html(res, V.layout({ title: b.ref, active: 'index', crumb: 'Booking request · received ' + new Date(b.created_at).toLocaleString(), ...ctx, body: V.bookingPage(b) }));
    }

    if (page === 'proof') {
      const id = Number(q.get('id')) || 0;
      const [rows] = await pool().query('SELECT proof_data, proof_mime FROM bookings WHERE id = ?', [id]);
      const b = rows[0];
      if (!b || !b.proof_data) { res.statusCode = 404; return res.end('Not found'); }
      res.setHeader('Content-Type', b.proof_mime || 'application/octet-stream');
      res.setHeader('Cache-Control', 'private, max-age=60');
      return res.end(b.proof_data);
    }

    if (page === 'messages') {
      const [rows] = await pool().query('SELECT * FROM messages ORDER BY created_at DESC LIMIT 200');
      return html(res, V.layout({ title: 'Messages', active: 'messages', crumb: 'Contact form enquiries', ...ctx, body: V.messagesPage(rows) }));
    }

    if (page === 'rooms') {
      if (req.method === 'POST') {
        const { fields, files } = await parseForm(req);
        const id = Number(fields.room_id) || 0;
        const name = String(fields.name || '').trim();
        await pool().query(
          `UPDATE rooms SET name=?, display_name=?, wing=?, description=?,
             original_rate=?, promo_rate=?, is_bookable=? WHERE id=?`,
          [name, String(fields.display_name || '').trim(), String(fields.wing || '').trim(),
           String(fields.description || '').trim(),
           Math.max(0, Number(fields.original_rate) || 0), Math.max(0, Number(fields.promo_rate) || 0),
           fields.is_bookable ? 1 : 0, id]);
        if (fields.remove_img) {
          await pool().query('UPDATE rooms SET image_data=NULL, image_mime=NULL, image_ver=NULL WHERE id=?', [id]);
        }
        const img = files.image;
        if (img && img.data && !img.tooBig) {
          const ok = ['image/jpeg', 'image/png', 'image/webp'].includes(img.mime);
          if (ok) {
            await pool().query('UPDATE rooms SET image_data=?, image_mime=?, image_ver=? WHERE id=?',
              [img.data, img.mime, Math.floor(Date.now() / 1000), id]);
          } else {
            setFlash(res, 'Saved — but the photo was skipped (use JPG, PNG or WebP).', true);
            return redirect(res, '/admin/rooms.php');
          }
        }
        setFlash(res, `Room "${fields.display_name || name}" saved — live on the site.`);
        return redirect(res, '/admin/rooms.php');
      }
      const [rooms] = await pool().query(
        `SELECT id, slug, name, display_name, wing, description, image, image_ver,
                (image_data IS NOT NULL) AS has_img, original_rate, promo_rate, is_bookable
         FROM rooms ORDER BY sort ASC, id ASC`);
      return html(res, V.layout({ title: 'Rooms & Rates', active: 'rooms', crumb: 'Names, photos, pricing & availability shown to guests', ...ctx, body: V.roomsPage(rooms) }));
    }

    if (page === 'settings') {
      if (req.method === 'POST') {
        const { fields, files } = await parseForm(req);
        const KEYS = ['bank_name','bank_account_name','bank_account_number','bank_branch',
          'gcash_name','gcash_number','qr_note',
          'reservations_email','landline','mobile_number','whatsapp_number','address',
          'facebook_url','instagram_url','youtube_url','twitter_url','tripadvisor_url',
          'admin_email','smtp_host','smtp_port','smtp_user','smtp_pass','smtp_from','smtp_from_name'];
        for (const k of KEYS) {
          if (!(k in fields)) continue;
          if (k === 'smtp_pass' && !fields[k]) continue;
          await settingSet(k, String(fields[k]).slice(0, 500));
        }
        if (files.qr_image?.data?.length && MIME_EXT[files.qr_image.mime]) {
          await pool().query(
            'INSERT INTO settings_bin (skey, sdata, smime) VALUES ("qr_image_blob", ?, ?) ON DUPLICATE KEY UPDATE sdata=VALUES(sdata), smime=VALUES(smime)',
            [files.qr_image.data, files.qr_image.mime]);
          await settingSet('qr_image', 'api/qr.php');
        }
        if (fields.new_password) {
          if (String(fields.new_password).length < 8) {
            setFlash(res, 'New password must be at least 8 characters.', true);
          } else {
            await pool().query('UPDATE admins SET password_hash = ? WHERE username = ?',
              [bcrypt.hashSync(fields.new_password, 10), user]);
            setFlash(res, 'Password updated.');
          }
        } else {
          setFlash(res, 'Settings saved — changes are live on the website.');
        }
        return redirect(res, '/admin/settings.php');
      }
      const s = await settingsAll(true);
      return html(res, V.layout({ title: 'Settings', active: 'settings', crumb: 'Payment · contact · social · email', ...ctx, body: V.settingsPage(s) }));
    }

    res.statusCode = 404;
    res.end('Not found');
  } catch (e) {
    console.error('admin:', e);
    res.statusCode = 500;
    res.end('Admin error: ' + e.message);
  }
}
