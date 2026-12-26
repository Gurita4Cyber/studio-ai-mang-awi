<?php
require __DIR__ . '/_lib.php';
$user = require_user();
$action = $_GET['action'] ?? 'list';
const PROVIDERS = ['kie', 'emix', 'fal', 'freebeat', 'weavy'];

function fetch_balance(string $provider, string $key): ?float {
    // Best-effort: endpoint saldo tiap provider bisa berubah; null = belum bisa dicek.
    if ($provider === 'kie') {
        $r = http_json('GET', 'https://api.kie.ai/api/v1/chat/credit', null, ['Authorization: Bearer ' . $key]);
        $d = $r['data']['data'] ?? null;
        if (is_numeric($d)) return (float)$d;
        if (is_array($d)) foreach (['credit', 'credits', 'balance'] as $f) if (isset($d[$f]) && is_numeric($d[$f])) return (float)$d[$f];
    }
    if ($provider === 'fal') {
        $r = http_json('GET', 'https://api.fal.ai/v1/account/billing', null, ['Authorization: Key ' . $key]);
        $d = $r['data'] ?? null;
        if (is_array($d)) foreach (['balance', 'credits', 'credit'] as $f) if (isset($d[$f]) && is_numeric($d[$f])) return (float)$d[$f];
    }
    return null; // Emix: belum ada endpoint saldo terverifikasi
}

try {
    if ($action === 'list') {
        $st = db()->prepare('SELECT id, provider, label, masked_key, balance, enabled, last_synced_at, created_at
                             FROM provider_keys WHERE user_id=? ORDER BY provider, id');
        $st->execute([$user['id']]);
        json_out(['keys' => $st->fetchAll()]);
    }
    $b = body();
    if ($action === 'add') {
        $provider = (string)($b['provider'] ?? '');
        $apiKey = trim((string)($b['api_key'] ?? ''));
        $label = substr(trim((string)($b['label'] ?? '')), 0, 100);
        if (!in_array($provider, PROVIDERS, true)) fail('Provider tidak dikenal. Hanya Kie.ai, Emix, fal.ai, FreeBeat, Weavy (key/token resmi).');
        if (strlen($apiKey) < 8) fail('API key terlalu pendek.');
        db()->prepare('INSERT INTO provider_keys (user_id, provider, label, api_key_enc, masked_key) VALUES (?,?,?,?,?)')
            ->execute([$user['id'], $provider, $label, enc_key($apiKey), mask_key($apiKey)]);
        json_out(['ok' => true, 'id' => (int)db()->lastInsertId()]);
    }
    if ($action === 'test') {
        // Tes koneksi token Weavy: list tools workspace (tidak menghabiskan kredit).
        $st = db()->prepare('SELECT * FROM provider_keys WHERE id=? AND user_id=?');
        $st->execute([(int)($b['id'] ?? 0), $user['id']]);
        $row = $st->fetch();
        if (!$row) fail('Key tidak ditemukan.', 404);
        if ($row['provider'] !== 'weavy') fail('Tes koneksi hanya untuk token Weavy.');
        $r = http_json('GET', 'https://developer.api.weavy.ai/v1/tools', null,
            ['X-Figma-Token: ' . dec_key($row['api_key_enc'])]);
        if (($r['code'] ?? 0) >= 400) {
            fail('Weavy menolak token: ' . ($r['data']['error']['message'] ?? ($r['data']['message'] ?? ('HTTP ' . $r['code']))) . '. Cek token dan paket Weave Pro ke atas.', 502);
        }
        $tools = array_slice($r['data']['tools'] ?? [], 0, 20);
        json_out(['ok' => true, 'tools' => array_map(fn($t) => ['id' => $t['id'] ?? '', 'name' => $t['name'] ?? ''], $tools)]);
    }
    if ($action === 'toggle') {
        db()->prepare('UPDATE provider_keys SET enabled=? WHERE id=? AND user_id=?')
            ->execute([!empty($b['enabled']) ? 1 : 0, (int)($b['id'] ?? 0), $user['id']]);
        json_out(['ok' => true]);
    }
    if ($action === 'delete') {
        db()->prepare('DELETE FROM provider_keys WHERE id=? AND user_id=?')
            ->execute([(int)($b['id'] ?? 0), $user['id']]);
        json_out(['ok' => true]);
    }
    if ($action === 'sync') {
        $st = db()->prepare('SELECT * FROM provider_keys WHERE user_id=? AND enabled=1');
        $st->execute([$user['id']]);
        $upd = db()->prepare('UPDATE provider_keys SET balance=?, last_synced_at=NOW() WHERE id=?');
        foreach ($st->fetchAll() as $row) {
            $bal = fetch_balance($row['provider'], dec_key($row['api_key_enc']));
            if ($bal !== null) $upd->execute([$bal, $row['id']]);
        }
        json_out(['ok' => true]);
    }
    fail('Aksi tidak dikenal.', 404);
} catch (PDOException $e) {
    fail('Database error.', 500);
}
