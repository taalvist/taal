// Settings store — key/value rows, cached briefly per warm instance.
import { pool } from './db.js';

let cache = null, cacheAt = 0;

export async function settingsAll(force = false) {
  if (!force && cache && Date.now() - cacheAt < 10_000) return cache;
  const [rows] = await pool().query('SELECT skey, svalue FROM settings');
  cache = {};
  for (const r of rows) cache[r.skey] = r.svalue;
  cacheAt = Date.now();
  return cache;
}

export async function settingGet(key, fallback = '') {
  const s = await settingsAll();
  return s[key] !== undefined && s[key] !== '' ? s[key] : fallback;
}

export async function settingSet(key, value) {
  await pool().query(
    'INSERT INTO settings (skey, svalue) VALUES (?, ?) ON DUPLICATE KEY UPDATE svalue = VALUES(svalue)',
    [key, String(value ?? '')]);
  cache = null;
}
