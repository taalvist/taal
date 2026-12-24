// POST /api/contact(.php) -> { ok }
import { pool } from './_lib/db.js';
import { json, parseForm } from './_lib/http.js';
import { sendMail, adminEmail } from './_lib/mail.js';
import { contactEmail } from './_lib/templates.js';

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  try {
    const { fields: f } = await parseForm(req);
    const name = (f.name || '').trim().slice(0, 120);
    const email = (f.email || '').trim().slice(0, 190);
    const subject = (f.subject || 'Website inquiry').trim().slice(0, 190);
    const message = (f.message || '').trim().slice(0, 4000);
    const phone = (f.phone || '').trim().slice(0, 60);

    if (!name) return json(res, { ok: false, error: 'Name is required.' }, 422);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json(res, { ok: false, error: 'Valid email is required.' }, 422);
    if (!message) return json(res, { ok: false, error: 'Message is required.' }, 422);

    await pool().query(
      'INSERT INTO messages (name, email, phone, subject, message, created_at) VALUES (?,?,?,?,?, NOW())',
      [name, email, phone, subject, message]);

    const admin = await adminEmail();
    if (admin) {
      try {
        await sendMail({ to: admin, subject: `Website Inquiry — ${subject}`, html: await contactEmail({ name, email, phone, subject, message }) });
      } catch (e2) { console.error('contact mail:', e2.message); }
    }
    json(res, { ok: true });
  } catch (e) {
    console.error('contact:', e.message);
    json(res, { ok: false, error: 'unavailable' }, 500);
  }
}
