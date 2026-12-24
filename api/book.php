<?php
/* POST api/book.php (FormData) -> { ok, ref, total }
   Creates a pending booking request. Total is always computed
   server-side from the rooms table — never trusted from the client. */
require_once __DIR__ . '/lib/util.php';

try {
    $f = [
        'first_name' => clean($_POST['first_name'] ?? '', 100),
        'last_name'  => clean($_POST['last_name'] ?? '', 100),
        'email'      => clean($_POST['email'] ?? '', 190),
        'phone'      => clean($_POST['phone'] ?? '', 60),
        'room_type'  => clean($_POST['room_type'] ?? '', 80),
        'checkin'    => clean($_POST['checkin'] ?? '', 10),
        'checkout'   => clean($_POST['checkout'] ?? '', 10),
        'adults'     => max(1, (int)($_POST['adults'] ?? 1)),
        'children'   => max(0, (int)($_POST['children'] ?? 0)),
        'rooms_qty'  => max(1, (int)($_POST['rooms'] ?? 1)),
        'special_requests' => clean($_POST['special_requests'] ?? '', 2000),
    ];

    if (!$f['first_name'] || !$f['last_name'])
        json_out(['ok' => false, 'error' => 'Guest name is required.'], 422);
    if (!filter_var($f['email'], FILTER_VALIDATE_EMAIL))
        json_out(['ok' => false, 'error' => 'Valid email is required.'], 422);
    if (!$f['phone'])
        json_out(['ok' => false, 'error' => 'Phone number is required.'], 422);

    $ci = DateTime::createFromFormat('Y-m-d', $f['checkin']);
    $co = DateTime::createFromFormat('Y-m-d', $f['checkout']);
    if (!$ci || !$co || $co <= $ci)
        json_out(['ok' => false, 'error' => 'Invalid stay dates.'], 422);
    $nights = (int)$ci->diff($co)->format('%a');

    /* Look up room + rate server-side */
    $st = db()->prepare('SELECT name, display_name, promo_rate, is_bookable FROM rooms WHERE slug = ?');
    $st->bind_param('s', $f['room_type']);
    $st->execute();
    $room = $st->get_result()->fetch_assoc();
    if (!$room || !$room['is_bookable'])
        json_out(['ok' => false, 'error' => 'Selected room is not available.'], 422);

    $total = (float)$room['promo_rate'] * $nights * $f['rooms_qty'];
    $ref   = 'TVH-' . strtoupper(bin2hex(random_bytes(4)));
    $roomName = $room['display_name'] ?: $room['name'];

    $st = db()->prepare('INSERT INTO bookings
        (ref, first_name, last_name, email, phone, room_type, room_name,
         checkin, checkout, nights, adults, children, rooms_qty,
         special_requests, total, status, created_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, "pending", NOW())');
    $st->bind_param('sssssssssiiiisd',
        $ref, $f['first_name'], $f['last_name'], $f['email'], $f['phone'],
        $f['room_type'], $roomName, $f['checkin'], $f['checkout'],
        $nights, $f['adults'], $f['children'], $f['rooms_qty'],
        $f['special_requests'], $total);
    $st->execute();

    json_out(['ok' => true, 'ref' => $ref, 'total' => $total, 'nights' => $nights]);
} catch (Throwable $t) {
    error_log('book.php: ' . $t->getMessage());
    json_out(['ok' => false, 'error' => 'unavailable'], 500);
}
