<?php
/* Streams an uploaded proof file — auth required (files are denied
   from direct web access via uploads/proofs/.htaccess). */
require_once 'inc.php';
require_login();

$id = (int)($_GET['id'] ?? 0);
$st = db()->prepare('SELECT proof_file FROM bookings WHERE id = ?');
$st->bind_param('i', $id);
$st->execute();
$b = $st->get_result()->fetch_assoc();
if (!$b || !$b['proof_file']) { http_response_code(404); exit('Not found'); }

$file = basename($b['proof_file']);          // no path traversal
$path = UPLOAD_DIR . $file;
if (!is_file($path)) { http_response_code(404); exit('Not found'); }

$mime = (new finfo(FILEINFO_MIME_TYPE))->file($path);
header('Content-Type: ' . $mime);
header('Content-Length: ' . filesize($path));
header('Content-Disposition: inline; filename="' . $file . '"');
readfile($path);
