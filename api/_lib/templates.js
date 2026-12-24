// Branded HTML email templates — forest green / antique gold.
import { esc, peso } from './http.js';
import { settingGet } from './settings.js';

function fmtDate(d) {
  return new Date(d + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

async function wrap(kicker, title, inner) {
  const hotel = await settingGet('hotel_name', 'Taal Vista Hotel');
  const land  = await settingGet('landline', '+63 2 7917 8225');
  const mob   = await settingGet('mobile_number', '+63 917 809 1254');
  const email = await settingGet('reservations_email', 'reservations@taalvista-hotels.com');
  return `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#f4f0e8;font-family:Georgia,'Times New Roman',serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;">
  <div style="background:#1E3B2A;padding:34px 40px;text-align:center;">
    <div style="font-size:10px;letter-spacing:4px;color:#C4942A;text-transform:uppercase;">${esc(kicker)}</div>
    <div style="font-size:24px;color:#FAF7F2;margin-top:8px;letter-spacing:1px;">${esc(hotel)}</div>
    <div style="width:44px;height:1px;background:#C4942A;margin:16px auto 0;"></div></div>
  <div style="padding:36px 40px;">
    <h1 style="font-size:20px;color:#1E3B2A;margin:0 0 18px;font-weight:normal;">${esc(title)}</h1>
    ${inner}
  </div>
  <div style="background:#1E3B2A;padding:22px 40px;text-align:center;">
    <div style="font-size:11px;color:#9fb3a6;line-height:1.8;">Km 60, Aguinaldo Highway, Tagaytay City 4120, Philippines<br>
    ${esc(land)} &nbsp;·&nbsp; ${esc(mob)} &nbsp;·&nbsp; ${esc(email)}</div></div>
  </div></body></html>`;
}

function rows(map) {
  let h = '<table style="width:100%;border-collapse:collapse;font-size:13px;color:#33463a;margin:0 0 22px;">';
  for (const [k, v] of Object.entries(map)) {
    h += `<tr><td style="padding:9px 12px;border-bottom:1px solid #ece5d8;color:#8a9a8e;width:38%;text-transform:uppercase;font-size:10px;letter-spacing:1.5px;">${esc(k)}</td>
          <td style="padding:9px 12px;border-bottom:1px solid #ece5d8;font-weight:bold;">${v}</td></tr>`;
  }
  return h + '</table>';
}

export async function guestBookingEmail(b) {
  const hotel = await settingGet('hotel_name', 'Taal Vista Hotel');
  const inner = `
    <p style="font-size:14px;color:#33463a;line-height:1.7;">Dear ${esc(b.first_name)},</p>
    <p style="font-size:14px;color:#33463a;line-height:1.7;">Thank you for choosing ${esc(hotel)}.
    We have received your booking request and your proof of payment. Our reservations team is now
    verifying your payment — you will receive a confirmation once it is approved.</p>
    <div style="background:#FAF7F2;border:1px solid #ece5d8;border-left:3px solid #C4942A;padding:14px 18px;margin:0 0 22px;">
      <div style="font-size:10px;letter-spacing:2px;color:#C4942A;text-transform:uppercase;">Booking Reference</div>
      <div style="font-size:22px;color:#1E3B2A;letter-spacing:2px;margin-top:4px;">${esc(b.ref)}</div></div>
    ${rows({
      'Room': esc(b.room_name), 'Check-in': esc(fmtDate(b.checkin)), 'Check-out': esc(fmtDate(b.checkout)),
      'Nights': esc(b.nights), 'Guests': esc(`${b.adults} adult(s), ${b.children} child(ren)`),
      'Rooms': esc(b.rooms_qty), 'Total': esc(peso(b.total)), 'Payment via': esc(b.payment_method_label),
    })}
    <p style="font-size:13px;color:#8a9a8e;line-height:1.7;">Please keep your booking reference for any
    correspondence. If you have questions, reply to this email or contact our reservations team.</p>
    <p style="font-size:14px;color:#33463a;">Warm regards,<br><strong>The ${esc(hotel)} Team</strong></p>`;
  return wrap('Reservation Request', 'Your booking request has been received', inner);
}

export async function adminPaymentEmail(b) {
  const inner = `
    <p style="font-size:14px;color:#33463a;line-height:1.7;">A guest has submitted proof of payment.
    The uploaded file is attached to this email and is also available in the admin dashboard.</p>
    <div style="background:#1E3B2A;padding:14px 18px;margin:0 0 22px;">
      <div style="font-size:10px;letter-spacing:2px;color:#C4942A;text-transform:uppercase;">Booking Reference</div>
      <div style="font-size:22px;color:#FAF7F2;letter-spacing:2px;margin-top:4px;">${esc(b.ref)}</div></div>
    ${rows({
      'Guest': esc(`${b.first_name} ${b.last_name}`), 'Email': esc(b.email), 'Phone': esc(b.phone),
      'Room': esc(b.room_name), 'Check-in': esc(fmtDate(b.checkin)), 'Check-out': esc(fmtDate(b.checkout)),
      'Guests': esc(`${b.adults} adult(s), ${b.children} child(ren)`),
      'Total': esc(peso(b.total)), 'Payment via': esc(b.payment_method_label),
    })}
    ${b.special_requests ? `<p style="font-size:13px;color:#33463a;"><strong>Special requests:</strong><br>${esc(b.special_requests).replace(/\n/g,'<br>')}</p>` : ''}
    <p style="font-size:13px;color:#8a9a8e;">Review and update this booking in the admin dashboard.</p>`;
  return wrap('Payment Notification', 'Proof of payment submitted', inner);
}

export async function contactEmail(m) {
  const inner = `
    <p style="font-size:14px;color:#33463a;line-height:1.7;">A new message was sent through the website contact form.</p>
    ${rows({ 'From': esc(m.name), 'Email': esc(m.email), 'Phone': esc(m.phone || '—'), 'Subject': esc(m.subject) })}
    <div style="background:#FAF7F2;border:1px solid #ece5d8;padding:16px 18px;font-size:14px;color:#33463a;line-height:1.7;">
    ${esc(m.message).replace(/\n/g, '<br>')}</div>`;
  return wrap('Contact Form', 'New website inquiry', inner);
}
