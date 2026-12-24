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
   For Gmail: create an App Password (Google Account → Security →
   2-Step Verification → App passwords) and enter it below, OR
   enter the same values in Admin → Settings → Email.
   Host: smtp.gmail.com  Port: 587  Encryption: STARTTLS       */
define('SMTP_HOST', '');          // e.g. smtp.gmail.com
define('SMTP_PORT', 587);
define('SMTP_USER', '');          // e.g. troydates4@gmail.com
define('SMTP_PASS', '');          // Gmail App Password (16 chars)
define('SMTP_FROM', 'no-reply@taalvistahotel-ph.com');
define('SMTP_FROM_NAME', 'Taal Vista Hotel');

/* If SMTP is not configured, PHP mail() is used as fallback. */

/* --- Uploads --- */
define('UPLOAD_DIR', dirname(__DIR__) . '/uploads/proofs/');
define('UPLOAD_MAX_BYTES', 8 * 1024 * 1024); // 8 MB — matches booking.js

/* --- Sessions --- */
define('ADMIN_SESSION', 'tvh_admin');
