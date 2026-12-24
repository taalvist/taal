// POST /api/book(.php) -> { ok, ref, total }
// Creates a pending booking. Total computed server-side — never from the client.
import crypto from 'node:crypto';
import { pool } from './_lib/db.js';
import { json, parseForm } from './_lib/http.js';

export const config = { api: { bodyParser: false } };
export const maxDuration = 30;

export default async function handler(req, res) {
  try {
    const { fields: f } = await parseForm(req);
    const first = (f.first_name || '').trim(), last = (f.last_name || '').trim();
    const email = (f.email || '').trim(), phone = (f.phone || '').trim();
    if (!first || !last) return json(res, { ok: false, error: 'Guest name is required.' }, 422);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json(res, { ok: false, error: 'Valid email is required.' }, 422);
    if (!phone) return json(res, { ok: false, error: 'Phone number is required.' }, 422);

    const ci = new Date(f.checkin + 'T00:00:00'), co = new Date(f.checkout + 'T00:00:00');
    const nights = Math.round((co - ci) / 86400000);
    if (!(nights > 0)) return json(res, { ok: false, error: 'Invalid stay dates.' }, 422);

    const slug = (f.room_type || '').trim();
    const [rrows] = await pool().query(
      'SELECT name, display_name, promo_rate, is_bookable FROM rooms WHERE slug = ?', [slug]);
    const room = rrows[0];
    if (!room || !room.is_bookable) return json(res, { ok: false, error: 'Selected room is not available.' }, 422);

    const adults = Math.max(1, parseInt(f.adults) || 1);
    const children = Math.max(0, parseInt(f.children) || 0);
    const qty = Math.max(1, parseInt(f.rooms) || 1);
    const total = Number(room.promo_rate) * nights * qty;
    const ref = 'TVH-' + crypto.randomBytes(4).toString('hex').toUpperCase();
    const roomName = room.display_name || room.name;

    await pool().query(
      `INSERT INTO bookings
       (ref, first_name, last_name, email, phone, room_type, room_name,
        checkin, checkout, nights, adults, children, rooms_qty,
        special_requests, total, status, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, 'pending', NOW())`,
      [ref, first, last, email, phone, slug, roomName, f.checkin, f.checkout,
       nights, adults, children, qty, (f.special_requests || '').slice(0, 2000), total]);

    json(res, { ok: true, ref, total, nights });
  } catch (e) {
    console.error('book:', e.message);
    json(res, { ok: false, error: 'unavailable' }, 500);
  }
}
