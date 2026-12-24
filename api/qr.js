// GET /api/qr(.php) — streams the uploaded payment QR image (stored in DB).
import { pool } from './_lib/db.js';

export default async function handler(req, res) {
  try {
    const [rows] = await pool().query(
      "SELECT sdata, smime FROM settings_bin WHERE skey = 'qr_image_blob'");
    if (!rows.length || !rows[0].sdata) {
      res.statusCode = 404; return res.end('No QR uploaded');
    }
    res.setHeader('Content-Type', rows[0].smime || 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.end(rows[0].sdata);
  } catch (e) {
    res.statusCode = 500; res.end('error');
  }
}
