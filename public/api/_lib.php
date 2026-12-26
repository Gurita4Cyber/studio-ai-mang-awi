<?php
// Library bersama Studio AI Mang Awi (PHP + MySQL)
declare(strict_types=1);

function cfg(): array {
    static $c = null;
    if ($c === null) {
        $file = __DIR__ . '/config.php';
        $c = file_exists($file) ? require $file : require __DIR__ . '/config.sample.php';
    }
    return $c;
}
function db(): PDO {
    static $pdo = null;
    if ($pdo === null) {
        $c = cfg();
        $dsn = "mysql:host={$c['db_host']};dbname={$c['db_name']};charset=utf8mb4";
        $pdo = new PDO($dsn, $c['db_user'], $c['db_pass'], [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
    }
    return $pdo;
}
function json_out($data, int $code = 200): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data);
    exit;
}
function fail(string $msg, int $code = 400): void { json_out(['error' => $msg], $code); }
function body(): array {
    $raw = file_get_contents('php://input');
    $d = json_decode($raw ?: '', true);
    return is_array($d) ? $d : [];
}
function start_session(): void {
    if (session_status() === PHP_SESSION_NONE) {
        session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax', 'path' => '/']);
        session_start();
    }
}
function current_user(): ?array {
    start_session();
    if (empty($_SESSION['user_id'])) return null;
    try {
        $st = db()->prepare('SELECT id, username, is_admin, created_at FROM users WHERE id = ?');
        $st->execute([$_SESSION['user_id']]);
        $u = $st->fetch();
    } catch (PDOException $e) {
        // Kolom is_admin belum ada (migrasi admin belum diimport): anggap bukan admin
        $st = db()->prepare('SELECT id, username, created_at FROM users WHERE id = ?');
        $st->execute([$_SESSION['user_id']]);
        $u = $st->fetch();
        if ($u) $u['is_admin'] = 0;
    }
    if (!$u) return null;
    $u['id'] = (int)$u['id'];
    $u['is_admin'] = !empty($u['is_admin']) ? 1 : 0;
    return $u;
}
function require_user(): array {
    $u = current_user();
    if (!$u) fail('Belum login.', 401);
    return $u;
}
function require_admin(): array {
    $u = require_user();
    if (empty($u['is_admin'])) fail('Khusus superadmin.', 403);
    return $u;
}
// Kunci konten situs yang boleh disimpan/ditampilkan (tabel site_content)
function content_keys(): array {
    return ['hero_badge','hero_title','hero_accent','hero_subcopy','hero_cta',
            'hero_video','hero_image',
            'fitur_title','fitur_accent','galeri_title','galeri_accent','galeri_subcopy',
            'faq_title','faq_accent','faq_items'];
}
function get_site_content(): array {
    try {
        $rows = db()->query('SELECT kunci, nilai FROM site_content')->fetchAll();
    } catch (PDOException $e) {
        return []; // tabel belum ada: frontend memakai konten default
    }
    $out = [];
    foreach ($rows as $r) {
        if (in_array($r['kunci'], content_keys(), true)) $out[$r['kunci']] = $r['nilai'];
    }
    return $out;
}
function set_site_content(string $kunci, string $nilai): void {
    db()->prepare('INSERT INTO site_content (kunci, nilai) VALUES (?,?)
                   ON DUPLICATE KEY UPDATE nilai = VALUES(nilai)')
        ->execute([$kunci, $nilai]);
}
// Enkripsi API key provider: AES-256-GCM, kunci dari config app_key
function enc_key(string $plain): string {
    $key = hash('sha256', cfg()['app_key'], true);
    $iv = random_bytes(12); $tag = '';
    $ct = openssl_encrypt($plain, 'aes-256-gcm', $key, OPENSSL_RAW_DATA, $iv, $tag);
    return base64_encode($iv . $tag . $ct);
}
function dec_key(string $enc): string {
    $key = hash('sha256', cfg()['app_key'], true);
    $raw = base64_decode($enc, true);
    if ($raw === false || strlen($raw) < 29) return '';
    $iv = substr($raw, 0, 12); $tag = substr($raw, 12, 16); $ct = substr($raw, 28);
    $pt = openssl_decrypt($ct, 'aes-256-gcm', $key, OPENSSL_RAW_DATA, $iv, $tag);
    return $pt === false ? '' : $pt;
}
function mask_key(string $k): string {
    $k = trim($k);
    return strlen($k) <= 8 ? '••••' : substr($k, 0, 4) . '••••' . substr($k, -4);
}
function notify(int $userId, string $title, string $body): void {
    db()->prepare('INSERT INTO notifications (user_id, title, body) VALUES (?,?,?)')
        ->execute([$userId, $title, $body]);
}
// HTTP helper (curl)
function http_json(string $method, string $url, ?array $payload, array $headers): array {
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true, CURLOPT_CUSTOMREQUEST => $method,
        CURLOPT_TIMEOUT => 60, CURLOPT_HTTPHEADER => array_merge(['Content-Type: application/json'], $headers),
    ]);
    if ($payload !== null) curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload));
    $res = curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    $err = curl_error($ch); curl_close($ch);
    if ($res === false) return ['code' => 0, 'data' => null, 'error' => $err];
    return ['code' => $code, 'data' => json_decode($res, true), 'raw' => $res];
}
// Pilih key aktif provider dengan saldo terbesar (saldo belum dicek = terakhir)
function pick_key(int $userId, string $provider): ?array {
    $st = db()->prepare(
        'SELECT * FROM provider_keys WHERE user_id=? AND provider=? AND enabled=1
         ORDER BY (balance IS NULL) ASC, balance DESC, id ASC LIMIT 1');
    $st->execute([$userId, $provider]);
    $row = $st->fetch();
    if (!$row) return null;
    $row['api_key'] = dec_key($row['api_key_enc']);
    return $row;
}

// Ambil key tertentu milik user (validasi kepemilikan, provider, aktif)
function pick_key_by_id(int $userId, string $provider, int $keyId): ?array {
    $st = db()->prepare('SELECT * FROM provider_keys WHERE id=? AND user_id=? AND provider=? AND enabled=1');
    $st->execute([$keyId, $userId, $provider]);
    $row = $st->fetch();
    if (!$row) return null;
    $row['api_key'] = dec_key($row['api_key_enc']);
    return $row;
}
