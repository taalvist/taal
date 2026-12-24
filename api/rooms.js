// GET /api/rooms(.php) -> { ok, rooms: [...] }
import { pool } from './_lib/db.js';
import { json } from './_lib/http.js';

export default async function handler(req, res) {
  try {
    const [rows] = await pool().query(
      `SELECT slug, name, display_name, wing, description, image,
              (image_data IS NOT NULL) AS has_img, image_ver,
              original_rate, promo_rate, is_bookable
       FROM rooms ORDER BY sort ASC, id ASC`);
    json(res, { ok: true, rooms: rows.map(r => ({
      ...r,
      image: r.has_img ? `api/room-img.php?slug=${r.slug}&v=${r.image_ver || 0}` : r.image,
      has_img: undefined, image_ver: undefined,
      original_rate: Number(r.original_rate),
      promo_rate: Number(r.promo_rate),
      is_bookable: Number(r.is_bookable),
    })) });
  } catch (e) {
    console.error('rooms:', e.message);
    json(res, { ok: false, error: 'unavailable' }, 500);
  }
}
