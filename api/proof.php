<?php
/* POST api/proof.php (FormData: ref, payment_method, proof) -> { ok }
   Stores the proof file, links it to the booking, then emails:
     - guest  → "booking request received"
     - admin  → payment notification WITH the proof attached.     */
require_once __DIR__ . '/lib/util.php';
require_once __DIR__ . '/lib/mailer.php';
require_once __DIR__ . '/lib/templates.php';

$METHODS = [
    'bank_transfer' => 'Bank Transfer',
    'gcash'         => 'GCash',
    'qr_code'       => 'QR / Scan-to-Pay',
];

try {
    $ref    = clean($_POST['ref'] ?? '', 40);
    $method = clean($_POST['payment_method'] ?? '', 30);
    if (!$ref) json_out(['ok' => false, 'error' => 'Missing booking reference.'], 422);
    if (!isset($METHODS[$method])) json_out(['ok' => false, 'error' => 'Invalid payment method.'], 422);

    $st = db()->prepare('SELECT * FROM bookings WHERE ref = ?');
    $st->bind_param('s', $ref);
    $st->execute();
    $b = $st->get_result()->fetch_assoc();
    if (!$b) json_out(['ok' => false, 'error' => 'Booking not found.'], 404);

    if (empty($_FILES['proof']) || $_FILES['proof']['error'] !== UPLOAD_ERR_OK)
        json_out(['ok' => false, 'error' => 'No proof file received.'], 422);
    if ($_FILES['proof']['size'] > UPLOAD_MAX_BYTES)
        json_out(['ok' => false, 'error' => 'File too large (max 8 MB).'], 422);

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime  = $finfo->file($_FILES['proof']['tmp_name']);
    $exts  = [
        'image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp',
        'image/gif'  => 'gif', 'application/pdf' => 'pdf',
    ];
    if (!isset($exts[$mime]))
        json_out(['ok' => false, 'error' => 'File must be an image or PDF.'], 422);

    if (!is_dir(UPLOAD_DIR)) mkdir(UPLOAD_DIR, 0755, true);
    $fileName = $ref . '-' . bin2hex(random_bytes(4)) . '.' . $exts[$mime];
    $dest = UPLOAD_DIR . $fileName;
    if (!move_uploaded_file($_FILES['proof']['tmp_name'], $dest))
        json_out(['ok' => false, 'error' => 'Could not store file.'], 500);

    $st = db()->prepare('UPDATE bookings SET payment_method = ?, proof_file = ?, updated_at = NOW() WHERE ref = ?');
    $st->bind_param('sss', $method, $fileName, $ref);
    $st->execute();

    /* --- emails --- */
    $b['payment_method_label'] = $METHODS[$method];
    $adminEmail = [setting_get('admin_email', 'troydates4@gmail.com'),
                   setting_get('reservations_email', '')];

    @send_mail($b['email'], 'Booking Request Received — ' . $ref, guest_booking_email($b));

    $proofData = file_get_contents($dest);
    @send_mail($adminEmail,
        'Payment Proof Received — ' . $ref . ' (' . $METHODS[$method] . ')',
        admin_payment_email($b),
        [['name' => 'proof-' . $ref . '.' . $exts[$mime], 'type' => $mime, 'data' => $proofData]]);

    json_out(['ok' => true]);
} catch (Throwable $t) {
    error_log('proof.php: ' . $t->getMessage());
    json_out(['ok' => false, 'error' => 'unavailable'], 500);
}
