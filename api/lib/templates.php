<?php
/* Branded HTML email templates — forest green / antique gold. */
require_once __DIR__ . '/util.php';

function email_wrap($kicker, $title, $inner) {
    $hotel = setting_get('hotel_name', 'Taal Vista Hotel');
    $land  = setting_get('landline', '+63 2 7917 8225');
    $mob   = setting_get('mobile_number', '+63 917 809 1254');
    $email = setting_get('reservations_email', 'reservations@taalvista-hotels.com');
    return '<!DOCTYPE html><html><body style="margin:0;padding:0;background:#f4f0e8;font-family:Georgia,\'Times New Roman\',serif;">'
      . '<div style="max-width:600px;margin:0 auto;background:#ffffff;">'
      . '<div style="background:#1E3B2A;padding:34px 40px;text-align:center;">'
      . '<div style="font-size:10px;letter-spacing:4px;color:#C4942A;text-transform:uppercase;">' . e($kicker) . '</div>'
      . '<div style="font-size:24px;color:#FAF7F2;margin-top:8px;letter-spacing:1px;">' . e($hotel) . '</div>'
      . '<div style="width:44px;height:1px;background:#C4942A;margin:16px auto 0;"></div></div>'
      . '<div style="padding:36px 40px;">'
      . '<h1 style="font-size:20px;color:#1E3B2A;margin:0 0 18px;font-weight:normal;">' . e($title) . '</h1>'
      . $inner
      . '</div>'
      . '<div style="background:#1E3B2A;padding:22px 40px;text-align:center;">'
      . '<div style="font-size:11px;color:#9fb3a6;line-height:1.8;">Km 60, Aguinaldo Highway, Tagaytay City 4120, Philippines<br>'
      . e($land) . ' &nbsp;·&nbsp; ' . e($mob) . ' &nbsp;·&nbsp; ' . e($email) . '</div></div>'
      . '</div></body></html>';
}

function email_rows($rows) {
    $html = '<table style="width:100%;border-collapse:collapse;font-size:13px;color:#33463a;margin:0 0 22px;">';
    foreach ($rows as $k => $v) {
        $html .= '<tr><td style="padding:9px 12px;border-bottom:1px solid #ece5d8;color:#8a9a8e;width:38%;text-transform:uppercase;font-size:10px;letter-spacing:1.5px;">' . e($k) . '</td>'
              . '<td style="padding:9px 12px;border-bottom:1px solid #ece5d8;font-weight:bold;">' . $v . '</td></tr>';
    }
    return $html . '</table>';
}

/* ---- Guest: booking request received ---- */
function guest_booking_email($b) {
    $inner = '<p style="font-size:14px;color:#33463a;line-height:1.7;">Dear ' . e($b['first_name']) . ',</p>'
      . '<p style="font-size:14px;color:#33463a;line-height:1.7;">Thank you for choosing ' . e(setting_get('hotel_name','Taal Vista Hotel'))
      . '. We have received your booking request and your proof of payment. Our reservations team is now verifying your payment — '
      . 'you will receive a confirmation once it is approved.</p>'
      . '<div style="background:#FAF7F2;border:1px solid #ece5d8;border-left:3px solid #C4942A;padding:14px 18px;margin:0 0 22px;">'
      . '<div style="font-size:10px;letter-spacing:2px;color:#C4942A;text-transform:uppercase;">Booking Reference</div>'
      . '<div style="font-size:22px;color:#1E3B2A;letter-spacing:2px;margin-top:4px;">' . e($b['ref']) . '</div></div>'
      . email_rows([
          'Room'        => e($b['room_name']),
          'Check-in'    => e(date('M j, Y', strtotime($b['checkin']))),
          'Check-out'   => e(date('M j, Y', strtotime($b['checkout']))),
          'Nights'      => e($b['nights']),
          'Guests'      => e($b['adults'] . ' adult(s), ' . $b['children'] . ' child(ren)'),
          'Rooms'       => e($b['rooms_qty']),
          'Total'       => e(peso($b['total'])),
          'Payment via' => e($b['payment_method_label']),
      ])
      . '<p style="font-size:13px;color:#8a9a8e;line-height:1.7;">Please keep your booking reference for any correspondence. '
      . 'If you have questions, reply to this email or contact our reservations team.</p>'
      . '<p style="font-size:14px;color:#33463a;">Warm regards,<br><strong>The ' . e(setting_get('hotel_name','Taal Vista Hotel')) . ' Team</strong></p>';
    return email_wrap('Reservation Request', 'Your booking request has been received', $inner);
}

/* ---- Admin: payment proof notification ---- */
function admin_payment_email($b) {
    $inner = '<p style="font-size:14px;color:#33463a;line-height:1.7;">A guest has submitted proof of payment. '
      . 'The uploaded file is attached to this email and is also available in the admin dashboard.</p>'
      . '<div style="background:#1E3B2A;padding:14px 18px;margin:0 0 22px;">'
      . '<div style="font-size:10px;letter-spacing:2px;color:#C4942A;text-transform:uppercase;">Booking Reference</div>'
      . '<div style="font-size:22px;color:#FAF7F2;letter-spacing:2px;margin-top:4px;">' . e($b['ref']) . '</div></div>'
      . email_rows([
          'Guest'       => e($b['first_name'] . ' ' . $b['last_name']),
          'Email'       => e($b['email']),
          'Phone'       => e($b['phone']),
          'Room'        => e($b['room_name']),
          'Check-in'    => e(date('M j, Y', strtotime($b['checkin']))),
          'Check-out'   => e(date('M j, Y', strtotime($b['checkout']))),
          'Guests'      => e($b['adults'] . ' adult(s), ' . $b['children'] . ' child(ren)'),
          'Total'       => e(peso($b['total'])),
          'Payment via' => e($b['payment_method_label']),
      ])
      . ($b['special_requests']
          ? '<p style="font-size:13px;color:#33463a;"><strong>Special requests:</strong><br>' . nl2br(e($b['special_requests'])) . '</p>'
          : '')
      . '<p style="font-size:13px;color:#8a9a8e;">Review and update this booking in the admin dashboard.</p>';
    return email_wrap('Payment Notification', 'Proof of payment submitted', $inner);
}
