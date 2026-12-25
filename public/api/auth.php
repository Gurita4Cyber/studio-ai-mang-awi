<?php
require __DIR__ . '/_lib.php';
$action = $_GET['action'] ?? 'me';

try {
    if ($action === 'me') {
        json_out(['user' => current_user()]);
    }
    if ($action === 'logout') {
        start_session(); $_SESSION = []; session_destroy();
        json_out(['ok' => true]);
    }
    $b = body();
    $username = trim((string)($b['username'] ?? ''));
    $password = (string)($b['password'] ?? '');

    if ($action === 'register') {
        if (!preg_match('/^[A-Za-z0-9_.-]{3,50}$/', $username)) fail('Username 3–50 karakter: huruf, angka, titik, strip, underscore.');
        if (strlen($password) < 6) fail('Password minimal 6 karakter.');
        $st = db()->prepare('SELECT id FROM users WHERE username = ?');
        $st->execute([$username]);
        if ($st->fetch()) fail('Username sudah dipakai, pilih yang lain.');
        db()->prepare('INSERT INTO users (username, password_hash) VALUES (?,?)')
            ->execute([$username, password_hash($password, PASSWORD_DEFAULT)]);
        start_session(); session_regenerate_id(true);
        $_SESSION['user_id'] = (int)db()->lastInsertId();
        notify($_SESSION['user_id'], 'Selamat datang di Studio AI Mang Awi',
            'Pasang API key resmi Kie.ai/Emix/fal.ai di menu Kelola Akun Provider untuk mulai generate.');
        json_out(['user' => current_user()]);
    }
    if ($action === 'login') {
        $st = db()->prepare('SELECT * FROM users WHERE username = ?');
        $st->execute([$username]);
        $u = $st->fetch();
        if (!$u || !password_verify($password, $u['password_hash'])) fail('Username atau password salah.', 401);
        start_session(); session_regenerate_id(true);
        $_SESSION['user_id'] = (int)$u['id'];
        json_out(['user' => current_user()]);
    }
    fail('Aksi tidak dikenal.', 404);
} catch (PDOException $e) {
    fail('Database belum terhubung. Cek config.php dan import schema.sql.', 500);
}
