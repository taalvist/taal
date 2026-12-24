<?php
/* ============================================================
   TAAL VISTA HOTEL — backend configuration
   ============================================================ */

/* --- Database (XAMPP / MariaDB defaults) --- */
define('DB_HOST', '127.0.0.1');
define('DB_PORT', 3306);
define('DB_USER', 'root');
define('DB_PASS', '');
define('DB_NAME', 'taal_vista');

/* --- SMTP (outgoing email) ---
   Real credentials live in the DB settings table (editable in
   Admin → Settings → Email) or environment variables — never
   commit secrets to this file. */
define('SMTP_HOST', getenv('SMTP_HOST') ?: '');
define('SMTP_PORT', (int)(getenv('SMTP_PORT') ?: 587));
define('SMTP_USER', getenv('SMTP_USER') ?: '');
define('SMTP_PASS', getenv('SMTP_PASS') ?: '');
define('SMTP_FROM', getenv('SMTP_FROM') ?: 'no-reply@taalvistahotel-ph.com');
define('SMTP_FROM_NAME', getenv('SMTP_FROM_NAME') ?: 'Taal Vista Hotel');

/* If SMTP is not configured, PHP mail() is used as fallback. */

/* --- Uploads --- */
define('UPLOAD_DIR', dirname(__DIR__) . '/uploads/proofs/');
define('UPLOAD_MAX_BYTES', 8 * 1024 * 1024); // 8 MB — matches booking.js

/* --- Sessions --- */
define('ADMIN_SESSION', 'tvh_admin');
