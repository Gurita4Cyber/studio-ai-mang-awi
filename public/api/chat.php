<?php
require __DIR__ . '/_lib.php';
$user = require_user();
if (($_GET['action'] ?? '') === 'send') {
    $b = body();
    $msg = trim((string)($b['message'] ?? ''));
    if ($msg === '') fail('Pesan kosong.');
    if (strlen($msg) > 2000) fail('Pesan maksimal 2000 karakter.');
    db()->prepare("INSERT INTO chat_messages (user_id, sender, message) VALUES (?, 'user', ?)")
        ->execute([$user['id'], $msg]);
    // Balasan otomatis sederhana; admin bisa membalas manual lewat phpMyAdmin (sender='admin').
    $reply = 'Terima kasih bre, pesanmu tercatat. Admin Studio AI Mang Awi akan membalas di sini. '
           . 'Kalau soal generate gagal, sebutkan modelnya dan pesan errornya ya.';
    db()->prepare("INSERT INTO chat_messages (user_id, sender, message) VALUES (?, 'admin', ?)")
        ->execute([$user['id'], $reply]);
    json_out(['ok' => true]);
}
$st = db()->prepare('SELECT id, sender, message, created_at FROM chat_messages WHERE user_id=? ORDER BY id ASC LIMIT 200');
$st->execute([$user['id']]);
json_out(['messages' => $st->fetchAll()]);
