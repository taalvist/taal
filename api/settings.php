<?php
/* GET api/settings.php -> { ok, settings: {...} }
   Returns payment details, contact numbers and social links —
   everything the public site reads live from the admin dashboard. */
require_once __DIR__ . '/lib/util.php';

/* Public-safe keys only — credentials and admin internals never leave the server. */
$PUBLIC = [
    'hotel_name','reservations_email','landline','mobile_number','whatsapp_number','address',
    'bank_name','bank_account_name','bank_account_number','bank_branch',
    'gcash_name','gcash_number','qr_image','qr_note',
    'facebook_url','instagram_url','youtube_url','twitter_url','tripadvisor_url',
];

try {
    $all = settings_all();
    $out = [];
    foreach ($PUBLIC as $k) $out[$k] = $all[$k] ?? '';
    json_out(['ok' => true, 'settings' => $out]);
} catch (Throwable $t) {
    json_out(['ok' => false, 'error' => 'unavailable'], 500);
}
