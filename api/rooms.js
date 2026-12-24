// GET /api/rooms(.php) -> { ok, rooms: [...] }
import { pool } from './_lib/db.js';
import { json } from './_lib/http.js';

export default async function handler(req, res) {
  try {
    const [rows] = await pool().query(
      `SELECT slug, name, display_name, wing, description, image,
              original_rate, promo_rate, is_bookable
       FROM rooms ORDER BY sort ASC, id ASC`);
    json(res, { ok: true, rooms: rows.map(r => ({
      ...r,
      original_rate: Number(r.original_rate),
      promo_rate: Number(r.promo_rate),
      is_bookable: Number(r.is_bookable),
    })) });
  } catch (e) {
    console.error('rooms:', e.message);
    json(res, { ok: false, error: 'unavailable' }, 500);
  }
}
