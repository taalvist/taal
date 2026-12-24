// TiDB setup — creates schema, seeds settings/rooms, creates admin user.
// Usage:  cp .env.example .env  → fill in TiDB + admin values  →  node scripts/setup-tidb.mjs
import { readFileSync, existsSync } from 'node:fs';
import crypto from 'node:crypto';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';

/* minimal .env loader (no dependency) */
if (existsSync('.env')) {
  for (const line of readFileSync('.env', 'utf8').split('\n')) {
    const m = /^\s*([A-Z_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (m && !line.trim().startsWith('#')) process.env[m[1]] ??= m[2].replace(/^["']|["']$/g, '');
  }
}

const cfg = {
  host: process.env.TIDB_HOST, port: Number(process.env.TIDB_PORT || 4000),
  user: process.env.TIDB_USER, password: process.env.TIDB_PASSWORD,
  ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true },
  multipleStatements: true,
};
if (!cfg.host || !cfg.user) { console.error('Set TIDB_HOST/TIDB_USER/TIDB_PASSWORD in .env'); process.exit(1); }

const db = process.env.TIDB_DATABASE || 'taal_vista';
console.log('Taal Vista Hotel — TiDB setup\n================================');

const conn = await mysql.createConnection(cfg);
await conn.query(`CREATE DATABASE IF NOT EXISTS \`${db}\` CHARACTER SET utf8mb4`);
await conn.changeUser({ database: db });
console.log(`[ok] database ${db}`);

const schema = readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8');
await conn.query(schema);
console.log('[ok] schema applied');

/* ---- seed settings ---- */
const settings = {
  hotel_name: 'Taal Vista Hotel',
  reservations_email: 'reservations@taalvista-hotels.com',
  admin_email: process.env.ADMIN_EMAIL || 'troydates4@gmail.com',
  landline: '+63 2 7917 8225',
  mobile_number: '+63 917 809 1254',
  whatsapp_number: '639178091254',
  address: 'Km 60, Aguinaldo Highway, Tagaytay City 4120, Philippines',
  bank_name: 'Gotyme', bank_account_name: 'Taal Vista Hotel',
  bank_account_number: '018947053021', bank_branch: 'Tagaytay Branch',
  gcash_name: 'Reynaldo Leanillo / Taal Vista', gcash_number: '09120549203',
  qr_image: 'assets/images/payment-qr.jpg', qr_note: 'Scan with any banking app',
  facebook_url: 'https://facebook.com/taalvistahotel',
  instagram_url: 'https://instagram.com/taalvistahotel',
  youtube_url: '', twitter_url: '', tripadvisor_url: '',
  smtp_host: process.env.SMTP_HOST || 'smtp.gmail.com',
  smtp_port: process.env.SMTP_PORT || '587',
  smtp_user: process.env.SMTP_USER || '', smtp_pass: process.env.SMTP_PASS || '',
  smtp_from: process.env.SMTP_FROM || 'no-reply@taalvistahotel-ph.com',
  smtp_from_name: process.env.SMTP_FROM_NAME || 'Taal Vista Hotel',
};
for (const [k, v] of Object.entries(settings)) {
  await conn.query(
    'INSERT INTO settings (skey,svalue) VALUES (?,?) ON DUPLICATE KEY UPDATE svalue=IF(svalue="",VALUES(svalue),svalue)',
    [k, v]);
}
console.log('[ok] settings seeded');

/* ---- seed rooms (live rates) ---- */
const rooms = [
  ['mountain-superior','Superior Twin Room','Mountain Wing Superior Twin','Mountain Wing','Twin Beds | Courtyard View','assets/images/rooms/mountain-deluxe.jpg',8400,4200,1,1],
  ['mountain-deluxe','Deluxe Room','Mountain Wing Deluxe','Mountain Wing','King · Queen · Twin | Garden View','assets/images/rooms/mountain-deluxe.jpg',10300,5150,1,2],
  ['mountain-ridge','Ridge Room','Ridge Room','Mountain Wing','King Bed | Mountain & Lake View','assets/images/rooms/lake-deluxe.jpg',12300,6150,1,3],
  ['mountain-premier','Premier Room','Mountain Wing Premier','Mountain Wing','King Bed | Premium View','assets/images/rooms/mountain-deluxe.jpg',14300,7150,0,4],
  ['lake-deluxe','Deluxe Room','Lake Wing Deluxe','Lake Wing','Queen Beds | Lake View','assets/images/rooms/lake-deluxe.jpg',11300,5650,0,5],
  ['lake-premier','Premier Queen Room','Premier Queen','Lake Wing','2 Queen Beds | Balcony, Lake View','assets/images/rooms/premier-queen.jpg',15700,7850,1,6],
  ['one-bedroom-suite','One-Bedroom Deluxe Suite','One-Bedroom Deluxe Suite','Lake Wing · Suite','Spacious suite with separate living area.','assets/images/rooms/one-bedroom-suite.jpg',21100,10550,1,7],
  ['taal-suite','Taal Suite One Bedroom','Taal Suite One Bedroom','Mountain Wing · Signature Suite','King Bed | Taal Volcano View','assets/images/rooms/tagaytay-suite.jpg',25900,12950,1,8],
  ['lake-two-bedroom-suite','Deluxe Suite Two Bedroom','Deluxe Suite Two Bedroom','Lake Wing · Suite','2 Bedrooms | Balcony, Lake View','assets/images/rooms/two-bedroom-suite.jpg',31700,15850,1,9],
  ['tagaytay-suite','Tagaytay Suite Two Bedroom','Tagaytay Suite','Mountain Wing · Signature Suite','King Bed · 196 sqm | Panoramic View','assets/images/rooms/tagaytay-suite.jpg',33240,16620,1,10],
  ['batangas-suite','Batangas Suite Four Bedroom','Batangas Suite','Lake Wing · Suite','King Bed · 84 sqm | Balcony, Taal Volcano View','assets/images/rooms/batangas-suite.jpg',57780,28890,1,11],
  ['presidential-villa','Presidential Villa','Presidential Villa','Signature Villa','The pinnacle of Tagaytay luxury.','assets/images/presidential-villa-view.jpg',150200,75100,1,12],
];
for (const r of rooms) {
  await conn.query(
    'INSERT INTO rooms (slug,name,display_name,wing,description,image,original_rate,promo_rate,is_bookable,sort) VALUES (?,?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE slug=slug',
    r);
}
console.log(`[ok] rooms seeded (${rooms.length})`);

/* ---- admin user ---- */
const user = process.env.ADMIN_USERNAME || 'admin';
const [rows] = await conn.query('SELECT id FROM admins WHERE username = ?', [user]);
if (!rows.length) {
  const pass = 'TaalVista@' + crypto.randomBytes(4).toString('hex').slice(0, 6);
  await conn.query('INSERT INTO admins (username, password_hash, created_at) VALUES (?,?,NOW())',
    [user, bcrypt.hashSync(pass, 10)]);
  console.log('[ok] admin user created');
  console.log(`     username: ${user}\n     password: ${pass}`);
  console.log('     >>> SAVE THIS PASSWORD — shown only once.\n');
} else {
  console.log('[ok] admin user exists (password unchanged)');
}

await conn.end();
console.log('Done.');
