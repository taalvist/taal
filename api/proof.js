// POST /api/proof(.php) (ref, payment_method, proof) -> { ok }
// Stores proof bytes in TiDB, links to booking, emails guest + admin
// (admin gets the proof file attached).
import crypto from 'node:crypto';
import { pool } from './_lib/db.js';
import { json, parseForm } from './_lib/http.js';
import { sendMail, adminEmail } from './_lib/mail.js';
import { guestBookingEmail, adminPaymentEmail } from './_lib/templates.js';

export const config = { api: { bodyParser: false } };
export const maxDuration = 60;

const METHODS = { bank_transfer: 'Bank Transfer', gcash: 'GCash', qr_code: 'QR / Scan-to-Pay' };
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'application/pdf': 'pdf' };

export default async function handler(req, res) {
  try {
    const { fields: f, files } = await parseForm(req);
    const ref = (f.ref || '').trim();
    const method = (f.payment_method || '').trim();
    if (!ref) return json(res, { ok: false, error: 'Missing booking reference.' }, 422);
    if (!METHODS[method]) return json(res, { ok: false, error: 'Invalid payment method.' }, 422);

    const [brows] = await pool().query('SELECT * FROM bookings WHERE ref = ?', [ref]);
    const b = brows[0];
    if (!b) return json(res, { ok: false, error: 'Booking not found.' }, 404);

    const file = files.proof;
    if (!file || file.tooBig || !file.data?.length)
      return json(res, { ok: false, error: file?.tooBig ? 'File too large (max 4 MB).' : 'No proof file received.' }, 422);

    const mime = EXT[file.mime] ? file.mime : null;
    if (!mime) return json(res, { ok: false, error: 'File must be an image or PDF.' }, 422);

    const fileName = `${ref}-${crypto.randomBytes(4).toString('hex')}.${EXT[mime]}`;
    await pool().query(
      'UPDATE bookings SET payment_method=?, proof_file=?, proof_data=?, proof_mime=?, updated_at=NOW() WHERE ref=?',
      [method, fileName, file.data, mime, ref]);

    /* emails — proof attached to the admin notification */
    const b2 = { ...b, payment_method_label: METHODS[method] };
    const admin = await adminEmail();
    try {
      await sendMail({ to: b.email, subject: `Booking Request Received — ${ref}`, html: await guestBookingEmail(b2) });
      if (admin) await sendMail({
        to: admin,
        subject: `Payment Proof Received — ${ref} (${METHODS[method]})`,
        html: await adminPaymentEmail(b2),
        attachments: [{ filename: `proof-${ref}.${EXT[mime]}`, content: file.data, contentType: mime }],
      });
    } catch (mailErr) {
      console.error('proof mail:', mailErr.message);   // booking still succeeds
    }

    json(res, { ok: true });
  } catch (e) {
    console.error('proof:', e.message);
    json(res, { ok: false, error: 'unavailable' }, 500);
  }
}
