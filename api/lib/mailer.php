<?php
/* ============================================================
   Mailer — SMTP client (STARTTLS + AUTH LOGIN) with mail() fallback.
   SMTP credentials are read from the settings table first
   (Admin → Settings → Email), then from api/config.php.
   ============================================================ */
require_once __DIR__ . '/util.php';

function mail_cfg() {
    return [
        'host' => setting_get('smtp_host', SMTP_HOST),
        'port' => (int)setting_get('smtp_port', SMTP_PORT),
        'user' => setting_get('smtp_user', SMTP_USER),
        'pass' => setting_get('smtp_pass', SMTP_PASS),
        'from' => setting_get('smtp_from', SMTP_FROM),
        'name' => setting_get('smtp_from_name', SMTP_FROM_NAME),
    ];
}

/* $attachments: [ ['name'=>.., 'type'=>.., 'data'=>binary] ] */
function send_mail($to, $subject, $html, $attachments = []) {
    $cfg = mail_cfg();
    $recipients = array_values(array_unique(array_filter(array_map('trim', (array)$to))));
    if (!$recipients) return false;
    $toHeader = implode(', ', $recipients);
    $boundary = '=_TVH_' . bin2hex(random_bytes(12));
    $headers  = 'MIME-Version: 1.0' . "\r\n";
    $headers .= 'From: ' . mail_encode_header($cfg['name']) . ' <' . $cfg['from'] . '>' . "\r\n";
    $headers .= 'Reply-To: ' . $cfg['from'] . "\r\n";
    $headers .= 'Content-Type: multipart/mixed; boundary="' . $boundary . '"' . "\r\n";

    $body  = '--' . $boundary . "\r\n";
    $body .= 'Content-Type: text/html; charset=UTF-8' . "\r\n";
    $body .= 'Content-Transfer-Encoding: base64' . "\r\n\r\n";
    $body .= chunk_split(base64_encode($html));

    foreach ($attachments as $a) {
        $body .= '--' . $boundary . "\r\n";
        $body .= 'Content-Type: ' . $a['type'] . '; name="' . addslashes($a['name']) . '"' . "\r\n";
        $body .= 'Content-Transfer-Encoding: base64' . "\r\n";
        $body .= 'Content-Disposition: attachment; filename="' . addslashes($a['name']) . '"' . "\r\n\r\n";
        $body .= chunk_split(base64_encode($a['data']));
    }
    $body .= '--' . $boundary . '--' . "\r\n";

    if ($cfg['host'] && $cfg['user'] && $cfg['pass']) {
        return smtp_send($cfg, $recipients, $toHeader, $subject, $headers, $body);
    }
    /* Fallback: PHP mail() — works if the host has a local MTA/sendmail. */
    $encSubject = '=?UTF-8?B?' . base64_encode($subject) . '?=';
    return @mail($toHeader, $encSubject, $body, $headers);
}

function mail_encode_header($s) {
    return '=?UTF-8?B?' . base64_encode($s) . '?=';
}

/* Minimal SMTP client: EHLO → STARTTLS → AUTH LOGIN → DATA */
function smtp_send($cfg, $recipients, $toHeader, $subject, $headers, $body) {
    $errno = 0; $errstr = '';
    $ssl = ((int)$cfg['port'] === 465);
    $fp = @fsockopen(($ssl ? 'ssl://' : '') . $cfg['host'], $cfg['port'], $errno, $errstr, 15);
    if (!$fp) { error_log("SMTP connect failed: $errstr"); return false; }
    stream_set_timeout($fp, 15);

    $read = function () use ($fp) {
        $data = '';
        while (($line = fgets($fp, 515)) !== false) {
            $data .= $line;
            if (strlen($line) > 3 && $line[3] === ' ') break;
        }
        return $data;
    };
    $cmd = function ($c) use ($fp, $read) {
        fwrite($fp, $c . "\r\n");
        return $read();
    };

    if (substr($read(), 0, 3) !== '220') { fclose($fp); return false; }
    $ehlo = 'EHLO ' . ($_SERVER['SERVER_NAME'] ?? 'localhost');
    $cmd($ehlo);
    if (!$ssl) {
        if (substr($cmd('STARTTLS'), 0, 3) !== '220') { fclose($fp); return false; }
        if (!stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) { fclose($fp); return false; }
        $cmd($ehlo);
    }
    if (substr($cmd('AUTH LOGIN'), 0, 3) !== '334') { fclose($fp); return false; }
    if (substr($cmd(base64_encode($cfg['user'])), 0, 3) !== '334') { fclose($fp); return false; }
    if (substr($cmd(base64_encode($cfg['pass'])), 0, 3) !== '235') { fclose($fp); return false; }
    $from = $cfg['user'];
    if (substr($cmd('MAIL FROM:<' . $from . '>'), 0, 3) !== '250') { fclose($fp); return false; }
    foreach ($recipients as $rcpt) {
        if (substr($cmd('RCPT TO:<' . $rcpt . '>'), 0, 3) !== '250') { fclose($fp); return false; }
    }
    if (substr($cmd('DATA'), 0, 3) !== '354') { fclose($fp); return false; }
    $msg = 'To: ' . $toHeader . "\r\n"
         . 'Subject: ' . mail_encode_header($subject) . "\r\n"
         . $headers . "\r\n" . $body;
    fwrite($fp, $msg . "\r\n.\r\n");
    $ok = substr($read(), 0, 3) === '250';
    $cmd('QUIT');
    fclose($fp);
    if (!$ok) error_log('SMTP DATA rejected');
    return $ok;
}
