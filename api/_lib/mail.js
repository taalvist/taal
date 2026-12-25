// Email via nodemailer — SMTP (STARTTLS :587 or implicit SSL :465).
import nodemailer from 'nodemailer';
import { settingGet } from './settings.js';

function transport() {
  const port = Number(process.env.SMTP_PORT || 587);
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    connectionTimeout: 10_000,
  });
}

// attachments: [{ filename, content (Buffer), contentType }]
export async function sendMail({ to, subject, html, attachments = [] }) {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.warn('sendMail skipped — SMTP_USER/SMTP_PASS not configured');
    return false;
  }
  const fromName = process.env.SMTP_FROM_NAME || 'Taal Vista Hotel';
  const fromAddr = process.env.SMTP_FROM || process.env.SMTP_USER;
  const info = await transport().sendMail({
    from: `"${fromName}" <${fromAddr}>`,
    to, subject, html,
    attachments: attachments.map(a => ({
      filename: a.filename, content: a.content, contentType: a.contentType,
    })),
  });
  return !!info.messageId;
}

export async function adminEmail() {
  const list = [
    await settingGet('admin_email', process.env.ADMIN_EMAIL || ''),
    await settingGet('reservations_email', ''),
  ].map(s => String(s || '').trim()).filter(Boolean);
  return [...new Set(list)].join(', ');
}
