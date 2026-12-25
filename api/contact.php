<?php
/* POST api/contact.php (FormData: name, email, subject, message) -> { ok }
   Stores the message in the DB (visible in Admin → Messages) and
   emails it to the notification address.                        */
require_once __DIR__ . '/lib/util.php';
require_once __DIR__ . '/lib/mailer.php';
require_once __DIR__ . '/lib/templates.php';

try {
    $name    = clean($_POST['name'] ?? '', 120);
    $email   = clean($_POST['email'] ?? '', 190);
    $subject = clean($_POST['subject'] ?? 'Website inquiry', 190);
    $message = clean($_POST['message'] ?? '', 4000);
    $phone   = clean($_POST['phone'] ?? '', 60);

    if (!$name) json_out(['ok' => false, 'error' => 'Name is required.'], 422);
    if (!filter_var($email, FILTER_VALIDATE_EMAIL))
        json_out(['ok' => false, 'error' => 'Valid email is required.'], 422);
    if (!$message) json_out(['ok' => false, 'error' => 'Message is required.'], 422);

    $st = db()->prepare('INSERT INTO messages (name, email, phone, subject, message, created_at)
                         VALUES (?,?,?,?,?, NOW())');
    $st->bind_param('sssss', $name, $email, $phone, $subject, $message);
    $st->execute();

    $adminEmail = [setting_get('admin_email', 'troydates4@gmail.com'),
                   setting_get('reservations_email', '')];
    $inner = '<p style="font-size:14px;color:#33463a;line-height:1.7;">A new message was sent through the website contact form.</p>'
        . email_rows(['From' => e($name), 'Email' => e($email), 'Phone' => e($phone ?: '—'), 'Subject' => e($subject)])
        . '<div style="background:#FAF7F2;border:1px solid #ece5d8;padding:16px 18px;font-size:14px;color:#33463a;line-height:1.7;">'
        . nl2br(e($message)) . '</div>';
    @send_mail($adminEmail, 'Website Inquiry — ' . $subject,
               email_wrap('Contact Form', 'New website inquiry', $inner));

    json_out(['ok' => true]);
} catch (Throwable $t) {
    error_log('contact.php: ' . $t->getMessage());
    json_out(['ok' => false, 'error' => 'unavailable'], 500);
}
