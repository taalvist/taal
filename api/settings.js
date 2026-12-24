// GET /api/settings(.php) -> { ok, settings } — public-safe keys only.
import { settingsAll } from './_lib/settings.js';
import { json } from './_lib/http.js';

const PUBLIC = [
  'hotel_name','reservations_email','landline','mobile_number','whatsapp_number','address',
  'bank_name','bank_account_name','bank_account_number','bank_branch',
  'gcash_name','gcash_number','qr_image','qr_note',
  'facebook_url','instagram_url','youtube_url','twitter_url','tripadvisor_url',
];

export default async function handler(req, res) {
  try {
    const all = await settingsAll();
    const out = {};
    for (const k of PUBLIC) out[k] = all[k] ?? '';
    json(res, { ok: true, settings: out });
  } catch (e) {
    console.error('settings:', e.message);
    json(res, { ok: false, error: 'unavailable' }, 500);
  }
}
