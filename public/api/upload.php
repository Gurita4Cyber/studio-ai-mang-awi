<?php
require __DIR__ . '/_lib.php';
$user = require_user();

if (empty($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) fail('File tidak terkirim.');
$f = $_FILES['file'];
if ($f['size'] > 100 * 1024 * 1024) fail('File maksimal 100 MB.');
$mime = mime_content_type($f['tmp_name']) ?: '';
$allowed = [
    'image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif',
    'video/mp4' => 'mp4', 'video/webm' => 'webm', 'video/quicktime' => 'mov',
];
if (!isset($allowed[$mime])) fail('Format file tidak didukung. Pakai JPG/PNG/WebP atau MP4/WebM/MOV.');

$dir = dirname(__DIR__) . '/uploads';
if (!is_dir($dir)) mkdir($dir, 0755, true);
$name = date('Ymd') . '-' . bin2hex(random_bytes(8)) . '.' . $allowed[$mime];
if (!move_uploaded_file($f['tmp_name'], $dir . '/' . $name)) fail('Gagal menyimpan file.', 500);

// URL absolut supaya provider bisa mengambil file ini
$scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$base = rtrim(dirname(dirname($_SERVER['SCRIPT_NAME'])), '/');
json_out(['ok' => true, 'url' => $scheme . '://' . $_SERVER['HTTP_HOST'] . $base . '/uploads/' . $name]);
