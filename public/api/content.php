<?php
// Konten situs publik (hero, judul section, FAQ) — dibaca landing page tanpa login.
// Diubah oleh superadmin lewat admin.php / menu Administrator.
require __DIR__ . '/_lib.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') fail('Method tidak didukung.', 405);
json_out(['content' => get_site_content()]);
