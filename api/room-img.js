// GET /api/room-img(.php)?slug=x -> streams the admin-uploaded room photo
// from TiDB (image_data blob); falls back to the static asset path.
import { pool } from './_lib/db.js';
import { redirect } from './_lib/http.js';

export default async function handler(req, res) {
  try {
    const slug = String(req.query.slug || '').replace(/[^a-z0-9-]/g, '');
    if (!slug) return res.status(400).end();
    const [rows] = await pool().query(
      'SELECT image, image_data, image_mime FROM rooms WHERE slug = ?', [slug]);
    const r = rows[0];
    if (!r) return res.status(404).end();

    if (r.image_data && r.image_data.length) {
      res.setHeader('Content-Type', r.image_mime || 'image/jpeg');
      res.setHeader('Cache-Control', 'public, max-age=300'); // short cache — admin may re-upload
      return res.status(200).end(r.image_data);
    }
    if (r.image) return redirect(res, '/' + String(r.image).replace(/^\/+/, ''));
    return res.status(404).end();
  } catch (e) {
    console.error('room-img:', e.message);
    return res.status(500).end();
  }
}
