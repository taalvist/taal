<?php
/* Shared helpers: DB connection, settings store, JSON output. */
require_once dirname(__DIR__) . '/config.php';

function db() {
    static $mysqli = null;
    if ($mysqli === null) {
        mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
        $mysqli = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME, DB_PORT);
        $mysqli->set_charset('utf8mb4');
    }
    return $mysqli;
}

function json_out($arr, $code = 200) {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($arr);
    exit;
}

function clean($v, $max = 500) {
    return trim(mb_substr((string)$v, 0, $max));
}

/* ---- settings store (key/value table) ---- */
function settings_all() {
    static $cache = null;
    if ($cache === null) {
        $cache = [];
        $res = db()->query('SELECT skey, svalue FROM settings');
        while ($row = $res->fetch_assoc()) $cache[$row['skey']] = $row['svalue'];
    }
    return $cache;
}

function setting_get($key, $default = '') {
    $all = settings_all();
    return array_key_exists($key, $all) && $all[$key] !== '' ? $all[$key] : $default;
}

function setting_set($key, $value) {
    $st = db()->prepare('INSERT INTO settings (skey, svalue) VALUES (?, ?)
                         ON DUPLICATE KEY UPDATE svalue = VALUES(svalue)');
    $st->bind_param('ss', $key, $value);
    $st->execute();
}

/* ---- misc ---- */
function peso($n) { return 'PHP ' . number_format((float)$n, 0); }

function e($s) { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }
