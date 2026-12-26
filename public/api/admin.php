<?php
// Panel Administrator — khusus user dengan is_admin = 1 (superadmin).
// Aksi: overview (konten+user+statistik) | save_content | upload | users | set_admin
require __DIR__ . '/_lib.php';
$admin = require_admin();
$action = $_GET['action'] ?? 'overview';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

// Tolak POST dari origin lain (perlindungan CSRF sederhana di atas cookie SameSite=Lax)
if ($method === 'POST' && !empty($_SERVER['HTTP_ORIGIN'])) {
    $originHost = parse_url($_SERVER['HTTP_ORIGIN'], PHP_URL_HOST);
    if ($originHost && $originHost !== ($_SERVER['HTTP_HOST'] ?? '')) fail('Origin tidak dikenal.', 403);
}

function admin_users(): array {
    $rows = db()->query(
        'SELECT u.id, u.username, u.is_admin, u.created_at, COUNT(j.id) AS jobs
         FROM users u LEFT JOIN jobs j ON j.user_id = u.id
         GROUP BY u.id, u.username, u.is_admin, u.created_at
         ORDER BY u.id ASC')->fetchAll();
    foreach ($rows as &$r) {
        $r['id'] = (int)$r['id'];
        $r['is_admin'] = !empty($r['is_admin']) ? 1 : 0;
        $r['jobs'] = (int)$r['jobs'];
    }
    return $rows;
}
function admin_stats(): array {
    $one = fn(string $sql) => db()->query($sql)->fetchColumn();
    $byStatus = [];
    foreach (db()->query('SELECT status, COUNT(*) c FROM jobs GROUP BY status')->fetchAll() as $r) {
        $byStatus[$r['status']] = (int)$r['c'];
    }
    $byMode = [];
    foreach (db()->query('SELECT mode, COUNT(*) c FROM jobs GROUP BY mode')->fetchAll() as $r) {
        $byMode[$r['mode']] = (int)$r['c'];
    }
    return [
        'users'        => (int)$one('SELECT COUNT(*) FROM users'),
        'admins'       => (int)$one('SELECT COUNT(*) FROM users WHERE is_admin = 1'),
        'jobs'         => (int)$one('SELECT COUNT(*) FROM jobs'),
        'jobs_today'   => (int)$one('SELECT COUNT(*) FROM jobs WHERE DATE(created_at) = CURDATE()'),
        'jobs_status'  => $byStatus,
        'jobs_mode'    => $byMode,
        'credits_used' => (float)($one('SELECT COALESCE(SUM(credits_used),0) FROM jobs') ?: 0),
        'provider_keys'=> (int)$one('SELECT COUNT(*) FROM provider_keys'),
    ];
}

try {
    if ($action === 'overview' || $action === 'users') {
        json_out(['content' => get_site_content(), 'users' => admin_users(), 'stats' => admin_stats()]);
    }

    if ($action === 'save_content') {
        if ($method !== 'POST') fail('Method tidak didukung.', 405);
        $b = body();
        $content = is_array($b['content'] ?? null) ? $b['content'] : [];
        foreach ($content as $kunci => $nilai) {
            if (!in_array($kunci, content_keys(), true)) continue;
            if ($kunci === 'faq_items') {
                $items = is_string($nilai) ? json_decode($nilai, true) : $nilai;
                if (!is_array($items)) fail('Format FAQ tidak valid.');
                $clean = [];
                foreach (array_slice($items, 0, 30) as $it) {
                    $q = trim((string)($it['q'] ?? ''));
                    $a = trim((string)($it['a'] ?? ''));
                    if ($q !== '' && $a !== '') $clean[] = ['q' => mb_substr($q, 0, 300), 'a' => mb_substr($a, 0, 2000)];
                }
                $nilai = json_encode($clean, JSON_UNESCAPED_UNICODE);
            } else {
                $nilai = mb_substr(trim((string)$nilai), 0, 2000);
            }
            set_site_content($kunci, (string)$nilai);
        }
        json_out(['ok' => true, 'content' => get_site_content()]);
    }

    if ($action === 'upload') {
        if ($method !== 'POST') fail('Method tidak didukung.', 405);
        $field = (string)($_POST['field'] ?? '');
        if (!in_array($field, ['hero_video', 'hero_image'], true)) fail('Field upload tidak dikenal.');
        if (empty($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) fail('File tidak terkirim.');
        $f = $_FILES['file'];
        $mime = mime_content_type($f['tmp_name']) ?: '';
        if ($field === 'hero_video') {
            $allowed = ['video/mp4' => 'mp4', 'video/webm' => 'webm', 'video/quicktime' => 'mov'];
            if ($f['size'] > 100 * 1024 * 1024) fail('Video maksimal 100 MB.');
            if (!isset($allowed[$mime])) fail('Format video tidak didukung. Pakai MP4/WebM/MOV.');
        } else {
            $allowed = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif'];
            if ($f['size'] > 20 * 1024 * 1024) fail('Gambar maksimal 20 MB.');
            if (!isset($allowed[$mime])) fail('Format gambar tidak didukung. Pakai JPG/PNG/WebP/GIF.');
        }
        $dir = dirname(__DIR__) . '/uploads';
        if (!is_dir($dir)) mkdir($dir, 0755, true);
        $name = 'admin-' . $field . '-' . date('YmdHis') . '-' . bin2hex(random_bytes(6)) . '.' . $allowed[$mime];
        if (!move_uploaded_file($f['tmp_name'], $dir . '/' . $name)) fail('Gagal menyimpan file.', 500);
        $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
        $base = rtrim(dirname(dirname($_SERVER['SCRIPT_NAME'])), '/');
        $url = $scheme . '://' . $_SERVER['HTTP_HOST'] . $base . '/uploads/' . $name;
        set_site_content($field, $url);
        json_out(['ok' => true, 'field' => $field, 'url' => $url, 'content' => get_site_content()]);
    }

    if ($action === 'set_admin') {
        if ($method !== 'POST') fail('Method tidak didukung.', 405);
        $b = body();
        $id = (int)($b['id'] ?? 0);
        $isAdmin = !empty($b['is_admin']) ? 1 : 0;
        if (!$id) fail('User tidak dikenal.');
        if (!$isAdmin && $id === (int)$admin['id']) fail('Tidak bisa mencabut admin akun sendiri.');
        $st = db()->prepare('SELECT id, username FROM users WHERE id = ?');
        $st->execute([$id]);
        if (!$st->fetch()) fail('User tidak ditemukan.', 404);
        if (!$isAdmin) {
            $admins = (int)db()->query('SELECT COUNT(*) FROM users WHERE is_admin = 1')->fetchColumn();
            if ($admins <= 1) fail('Harus ada minimal satu superadmin.');
        }
        db()->prepare('UPDATE users SET is_admin = ? WHERE id = ?')->execute([$isAdmin, $id]);
        json_out(['ok' => true, 'users' => admin_users(), 'stats' => admin_stats()]);
    }

    fail('Aksi tidak dikenal.', 404);
} catch (PDOException $e) {
    fail('Database error. Pastikan migrasi admin (admin-migration.sql) sudah diimport.', 500);
}
