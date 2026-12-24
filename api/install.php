<?php
/* ============================================================
   INSTALLER — creates the taal_vista database, tables and seed
   data. Run once:  http://localhost/taal/api/install.php
   Safe to re-run — schema is idempotent and seeds are INSERT
   IGNORE / ON DUPLICATE KEY. A .installed lock guards re-runs.
   ============================================================ */
require_once __DIR__ . '/config.php';
header('Content-Type: text/plain; charset=utf-8');

$lock = __DIR__ . '/.installed';
if (file_exists($lock) && !isset($_GET['force'])) {
    exit("Already installed. Delete api/.installed or visit install.php?force to re-run.\n");
}
$cli = PHP_SAPI === 'cli';

echo "Taal Vista Hotel — installer\n============================\n";

/* --- connect (no DB yet) --- */
$m = new mysqli(DB_HOST, DB_USER, DB_PASS, '', DB_PORT);
$m->set_charset('utf8mb4');
$m->query("CREATE DATABASE IF NOT EXISTS `" . DB_NAME . "` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
$m->select_db(DB_NAME);
echo "[ok] database `" . DB_NAME . "`\n";

/* --- schema --- */
$schema = [
"CREATE TABLE IF NOT EXISTS settings (
   skey VARCHAR(100) PRIMARY KEY,
   svalue TEXT
 ) ENGINE=InnoDB",
"CREATE TABLE IF NOT EXISTS rooms (
   id INT AUTO_INCREMENT PRIMARY KEY,
   slug VARCHAR(80) UNIQUE,
   name VARCHAR(160), display_name VARCHAR(160), wing VARCHAR(120),
   description VARCHAR(300), image VARCHAR(300),
   image_data LONGBLOB NULL, image_mime VARCHAR(80) NULL, image_ver INT NULL,
   original_rate DECIMAL(10,2) DEFAULT 0, promo_rate DECIMAL(10,2) DEFAULT 0,
   is_bookable TINYINT DEFAULT 1, sort INT DEFAULT 0
 ) ENGINE=InnoDB",
"ALTER TABLE rooms ADD COLUMN IF NOT EXISTS image_data LONGBLOB NULL",
"ALTER TABLE rooms ADD COLUMN IF NOT EXISTS image_mime VARCHAR(80) NULL",
"ALTER TABLE rooms ADD COLUMN IF NOT EXISTS image_ver INT NULL",
"CREATE TABLE IF NOT EXISTS bookings (
   id INT AUTO_INCREMENT PRIMARY KEY,
   ref VARCHAR(40) UNIQUE,
   first_name VARCHAR(100), last_name VARCHAR(100),
   email VARCHAR(190), phone VARCHAR(60),
   room_type VARCHAR(80), room_name VARCHAR(160),
   checkin DATE, checkout DATE, nights INT,
   adults INT, children INT, rooms_qty INT,
   special_requests TEXT,
   total DECIMAL(12,2) DEFAULT 0,
   payment_method VARCHAR(30) NULL,
   proof_file VARCHAR(190) NULL,
   status ENUM('pending','confirmed','declined','cancelled') DEFAULT 'pending',
   created_at DATETIME, updated_at DATETIME NULL,
   INDEX (status), INDEX (created_at)
 ) ENGINE=InnoDB",
"CREATE TABLE IF NOT EXISTS messages (
   id INT AUTO_INCREMENT PRIMARY KEY,
   name VARCHAR(120), email VARCHAR(190), phone VARCHAR(60),
   subject VARCHAR(190), message TEXT, created_at DATETIME
 ) ENGINE=InnoDB",
"CREATE TABLE IF NOT EXISTS admins (
   id INT AUTO_INCREMENT PRIMARY KEY,
   username VARCHAR(60) UNIQUE,
   password_hash VARCHAR(255),
   created_at DATETIME
 ) ENGINE=InnoDB",
];
foreach ($schema as $sql) { $m->query($sql); }
echo "[ok] tables\n";

/* --- seed settings (real values from the live site) --- */
$settings = [
    'hotel_name'          => 'Taal Vista Hotel',
    'reservations_email'  => 'reservations@taalvista-hotels.com',
    'admin_email'         => 'troydates4@gmail.com',
    'landline'            => '+63 2 7917 8225',
    'mobile_number'       => '+63 917 809 1254',
    'whatsapp_number'     => '639178091254',
    'address'             => 'Km 60, Aguinaldo Highway, Tagaytay City 4120, Philippines',
    'bank_name'           => 'Gotyme',
    'bank_account_name'   => 'Taal Vista Hotel',
    'bank_account_number' => '018947053021',
    'bank_branch'         => 'Tagaytay Branch',
    'gcash_name'          => 'Reynaldo Leanillo / Taal Vista',
    'gcash_number'        => '09120549203',
    'qr_image'            => 'assets/images/payment-qr.jpg',
    'qr_note'             => 'Scan with any banking app',
    'facebook_url'        => 'https://facebook.com/taalvistahotel',
    'instagram_url'       => 'https://instagram.com/taalvistahotel',
    'youtube_url'         => '',
    'twitter_url'         => '',
    'tripadvisor_url'     => '',
    'smtp_host'           => SMTP_HOST,
    'smtp_port'           => (string)SMTP_PORT,
    'smtp_user'           => SMTP_USER,
    'smtp_pass'           => SMTP_PASS,
    'smtp_from'           => SMTP_FROM,
    'smtp_from_name'      => SMTP_FROM_NAME,
];
$st = $m->prepare('INSERT INTO settings (skey, svalue) VALUES (?, ?)
                   ON DUPLICATE KEY UPDATE svalue = IF(svalue = "", VALUES(svalue), svalue)');
foreach ($settings as $k => $v) { $st->bind_param('ss', $k, $v); $st->execute(); }
echo "[ok] settings seeded\n";

/* --- seed rooms (live rates captured from the original engine) --- */
$rooms = [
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
$st = $m->prepare('INSERT INTO rooms (slug,name,display_name,wing,description,image,original_rate,promo_rate,is_bookable,sort)
                   VALUES (?,?,?,?,?,?,?,?,?,?)
                   ON DUPLICATE KEY UPDATE slug = slug');
foreach ($rooms as $r) { $st->bind_param('ssssssddii', ...$r); $st->execute(); }
echo "[ok] rooms seeded (" . count($rooms) . ")\n";

/* --- admin user --- */
$user = 'admin';
$pass = 'TaalVista@' . substr(bin2hex(random_bytes(4)), 0, 6);
$hash = password_hash($pass, PASSWORD_DEFAULT);
$exists = $m->query("SELECT id FROM admins WHERE username = 'admin'")->num_rows;
if (!$exists) {
    $st = $m->prepare('INSERT INTO admins (username, password_hash, created_at) VALUES (?,?,NOW())');
    $st->bind_param('ss', $user, $hash);
    $st->execute();
    echo "[ok] admin user created\n";
    echo "     username: admin\n     password: $pass\n";
    if (!$cli) echo "     >>> SAVE THIS PASSWORD — it is shown only once. Change it after login.\n";
} else {
    echo "[ok] admin user exists (password unchanged)\n";
}

/* --- uploads dir --- */
if (!is_dir(UPLOAD_DIR)) mkdir(UPLOAD_DIR, 0755, true);
@file_put_contents(UPLOAD_DIR . '.htaccess', "Require all denied\nDeny from all\n");
@file_put_contents(dirname(UPLOAD_DIR) . '/index.html', '');
echo "[ok] uploads/proofs ready\n";

@file_put_contents($lock, date('c'));
echo "\nDone. Admin dashboard: " . ($cli ? 'admin/' : 'admin/') . "\n";
