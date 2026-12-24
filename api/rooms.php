<?php
/* GET api/rooms.php -> { ok, rooms: [...] } */
require_once __DIR__ . '/lib/util.php';

try {
    $res = db()->query('SELECT slug, name, display_name, wing, description, image,
                               original_rate, promo_rate, is_bookable
                        FROM rooms ORDER BY sort ASC, id ASC');
    $rooms = [];
    while ($r = $res->fetch_assoc()) {
        $r['original_rate'] = (float)$r['original_rate'];
        $r['promo_rate']    = (float)$r['promo_rate'];
        $r['is_bookable']   = (int)$r['is_bookable'];
        $rooms[] = $r;
    }
    json_out(['ok' => true, 'rooms' => $rooms]);
} catch (Throwable $t) {
    json_out(['ok' => false, 'error' => 'unavailable'], 500);
}
