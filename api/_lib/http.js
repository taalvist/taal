// HTTP helpers: JSON, multipart parsing (busboy), cookies, HMAC admin auth.
import Busboy from 'busboy';
import crypto from 'node:crypto';
import { pool } from './db.js';
import bcrypt from 'bcryptjs';

export function json(res, obj, code = 200) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(obj));
}

export function html(res, body, code = 200) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(body);
}

export function redirect(res, location) {
  res.statusCode = 302;
  res.setHeader('Location', location);
  res.end();
}

const MAX_FIELD = 2 * 1024 * 1024;      // 2 MB text fields
export const MAX_FILE = 4 * 1024 * 1024; // 4 MB files (Vercel body limit)

/* Parse multipart/form-data (FormData posts) or urlencoded.
   Returns { fields, files: {name: {filename, mime, data:Buffer}} } */
export function parseForm(req) {
  return new Promise((resolve, reject) => {
    const fields = {}, files = {};
    const ct = req.headers['content-type'] || '';
    if (ct.includes('application/x-www-form-urlencoded')) {
      const chunks = [];
      req.on('data', c => chunks.push(c));
      req.on('end', () => {
        for (const [k, v] of new URLSearchParams(Buffer.concat(chunks).toString())) fields[k] = v;
        resolve({ fields, files });
      });
      req.on('error', reject);
      return;
    }
    const bb = Busboy({ headers: req.headers, limits: { fields: 30, fieldSize: MAX_FIELD, files: 3, fileSize: MAX_FILE } });
    bb.on('field', (name, val) => { fields[name] = val; });
    bb.on('file', (name, stream, info) => {
      const chunks = [];
      let size = 0, tooBig = false;
      stream.on('data', c => { chunks.push(c); size += c.length; if (size > MAX_FILE) tooBig = true; });
      stream.on('limit', () => { tooBig = true; });
      stream.on('end', () => {
        if (!tooBig && info.filename) {
          files[name] = { filename: info.filename, mime: info.mimeType, data: Buffer.concat(chunks) };
        } else if (tooBig) {
          files[name] = { filename: info.filename, mime: info.mimeType, tooBig: true };
        }
      });
    });
    bb.on('close', () => resolve({ fields, files }));
    bb.on('error', reject);
    req.pipe(bb);
  });
}

/* ---------- admin cookie auth (HMAC-signed, no server session) ---------- */
const COOKIE = 'tvh_admin';
const DAY = 86400000;

function secret() { return process.env.ADMIN_SECRET || 'dev-secret-change-me'; }

function sign(payload) {
  return crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
}

export function setAdminCookie(res, username) {
  const exp = Date.now() + 7 * DAY;
  const payload = `${username}|${exp}`;
  const token = `${payload}|${sign(payload)}`;
  res.setHeader('Set-Cookie',
    `${COOKIE}=${Buffer.from(token).toString('base64url')}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${7 * 86400}${process.env.VERCEL ? '; Secure' : ''}`);
}

export function clearAdminCookie(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

export function adminUser(req) {
  const raw = (req.headers.cookie || '').split(';').map(s => s.trim())
    .find(c => c.startsWith(COOKIE + '='));
  if (!raw) return null;
  try {
    const token = Buffer.from(raw.slice(COOKIE.length + 1), 'base64url').toString();
    const [u, exp, sig] = token.split('|');
    if (!u || !exp || sign(`${u}|${exp}`) !== sig) return null;
    if (Date.now() > Number(exp)) return null;
    return u;
  } catch { return null; }
}

export async function checkLogin(username, password) {
  const [rows] = await pool().query('SELECT password_hash FROM admins WHERE username = ?', [username]);
  if (!rows.length) return false;
  const hash = rows[0].password_hash.replace(/^\$2y/, '$2a'); // PHP bcrypt compat
  return bcrypt.compareSync(password, hash);
}

/* ---------- misc ---------- */
export const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const peso = n => 'PHP ' + Number(n).toLocaleString('en-PH');
export const initials = name => {
  const p = String(name || 'A').trim().split(/\s+/);
  return ((p[0]?.[0] || 'A') + (p[1]?.[0] || '')).toUpperCase();
};
