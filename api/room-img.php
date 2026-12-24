<?php
/* GET api/room-img.php?slug=x -> streams the admin-uploaded room photo,
   falls back to the static asset path stored in rooms.image. */
require_once __DIR__ . '/lib/util.php';

$slug = preg_replace('/[^a-z0-9-]/', '', (string)($_GET['slug'] ?? ''));
if ($slug === '') { http_response_code(400); exit; }

$st = db()->prepare('SELECT image, image_data, image_mime FROM rooms WHERE slug = ?');
$st->bind_param('s', $slug);
$st->execute();
$r = $st->get_result()->fetch_assoc();
if (!$r) { http_response_code(404); exit; }

if (!empty($r['image_data'])) {
    header('Content-Type: ' . ($r['image_mime'] ?: 'image/jpeg'));
    header('Cache-Control: public, max-age=300');   // short cache — admin may re-upload
    header('Content-Length: ' . strlen($r['image_data']));
    echo $r['image_data'];
    exit;
}
if (!empty($r['image'])) {
    header('Location: ../' . ltrim($r['image'], '/'), true, 302);
    exit;
}
http_response_code(404);
