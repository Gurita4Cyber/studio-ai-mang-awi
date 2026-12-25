<?php
require __DIR__ . '/_lib.php';
$user = require_user();
if (($_GET['action'] ?? '') === 'read') {
    db()->prepare('UPDATE notifications SET is_read=1 WHERE user_id=?')->execute([$user['id']]);
    json_out(['ok' => true]);
}
$st = db()->prepare('SELECT id, title, body, is_read, created_at FROM notifications WHERE user_id=? ORDER BY id DESC LIMIT 100');
$st->execute([$user['id']]);
json_out(['notifications' => $st->fetchAll()]);
