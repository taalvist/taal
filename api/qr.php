<?php
/* GET api/qr.php — streams the payment QR image.
   Priority: settings_bin (uploaded via admin) → uploads/qr-code.* → default asset. */
require_once __DIR__ . '/lib/util.php';

try {
    db()->query("CREATE TABLE IF NOT EXISTS settings_bin (
        skey VARCHAR(100) PRIMARY KEY, sdata MEDIUMBLOB, smime VARCHAR(80)) ENGINE=InnoDB");
    $r = db()->query("SELECT sdata, smime FROM settings_bin WHERE skey = 'qr_image_blob'")->fetch_assoc();
    if ($r && $r['sdata']) {
        header('Content-Type: ' . ($r['smime'] ?: 'image/jpeg'));
        header('Cache-Control: public, max-age=60');
        echo $r['sdata'];
        exit;
    }
} catch (Throwable $t) { /* fall through to files */ }

foreach (glob(dirname(__DIR__) . '/uploads/qr-code.*') ?: [] as $f) {
    header('Content-Type: ' . (new finfo(FILEINFO_MIME_TYPE))->file($f));
    header('Cache-Control: public, max-age=60');
    readfile($f);
    exit;
}
header('Location: ../assets/images/payment-qr.jpg');
