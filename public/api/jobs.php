<?php
require __DIR__ . '/_lib.php';
$user = require_user();
$action = $_GET['action'] ?? 'list';

function kie_input(array $b): array {
    $input = ['prompt' => (string)($b['prompt'] ?? '')];
    $imgs = array_values(array_filter((array)($b['image_urls'] ?? [])));
    if (($b['mode'] ?? '') === 'foto') {
        if ($imgs) $input['image_input'] = $imgs;
        if (!empty($b['ratio'])) $input['aspect_ratio'] = $b['ratio'];
        if (!empty($b['resolution'])) $input['resolution'] = $b['resolution'];
        $input['output_format'] = 'png';
    } elseif (($b['mode'] ?? '') === 'motion') {
        // Kie.ai Motion Control: input_urls [foto], video_urls [video],
        // character_orientation, mode std/pro (1080p = pro).
        $input['input_urls'] = $imgs ? [$imgs[0]] : [];
        $video = (string)($b['video_url'] ?? '');
        $input['video_urls'] = $video !== '' ? [$video] : [];
        $input['character_orientation'] = $b['orientation'] ?? 'video';
        $input['mode'] = (($b['resolution'] ?? '') === '1080p') ? '1080p' : '720p';
    } else { // i2v
        $input['image_urls'] = $imgs;
        if (!empty($b['duration'])) $input['duration'] = (string)(int)$b['duration'];
        if (!empty($b['ratio'])) $input['aspect_ratio'] = $b['ratio'];
        $input['sound'] = !empty($b['sound']);
    }
    return $input;
}
// Kie.ai Motion Control menolak URL file dari server lain ("File type not
// supported"); bahan harus diupload dulu lewat File Upload API Kie.ai,
// lalu URL hasil upload (tempfile.redpandaai.co) yang dikirim ke createTask.
function kie_reupload(string $url, string $apiKey, string $uploadPath, string $host = 'kieai.redpandaai.co'): ?string {
    $name = basename(parse_url($url, PHP_URL_PATH) ?: '');
    $r = http_json('POST', 'https://' . $host . '/api/file-url-upload',
        ['fileUrl' => $url, 'uploadPath' => $uploadPath, 'fileName' => $name],
        ['Authorization: Bearer ' . $apiKey]);
    return $r['data']['data']['downloadUrl'] ?? null;
}
// FreeBeat: minta presigned URL, PUT file foto dari uploads/ lokal, pakai finalStaticUrl.
function fb_upload_image(string $url, string $apiKey): ?string {
    $name = basename(parse_url($url, PHP_URL_PATH) ?: '');
    $path = dirname(__DIR__) . '/uploads/' . $name;
    if ($name === '' || !is_file($path)) return null;
    $ext = strtolower(pathinfo($name, PATHINFO_EXTENSION));
    $key = 'agent/character/' . time() . '_' . bin2hex(random_bytes(3)) . '.' . $ext;
    $r = http_json('POST', 'https://api.freebeatfit.com/v1/mcp/agent/genUploadSignUrl',
        ['reqList' => [['key' => $key, 'fileName' => $name, 'bucketName' => 'freebeat-static']]],
        ['Authorization: ' . $apiKey]);
    $item = $r['data']['data'][0] ?? null;
    if (!$item || empty($item['signURL']) || empty($item['finalStaticUrl'])) return null;
    $mime = mime_content_type($path) ?: 'image/jpeg';
    $ch = curl_init($item['signURL']);
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_CUSTOMREQUEST => 'PUT',
        CURLOPT_POSTFIELDS => file_get_contents($path), CURLOPT_TIMEOUT => 120,
        CURLOPT_HTTPHEADER => ['Content-Type: ' . $mime]]);
    curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);
    return ($code >= 200 && $code < 300) ? $item['finalStaticUrl'] : null;
}
function fal_input(array $b): array {
    $imgs = array_values(array_filter((array)($b['image_urls'] ?? [])));
    if (($b['mode'] ?? '') === 'motion') {
        // fal Kling Motion Control: image_url + video_url + character_orientation.
        return ['prompt' => (string)($b['prompt'] ?? ''), 'image_url' => $imgs[0] ?? '',
            'video_url' => (string)($b['video_url'] ?? ''),
            'character_orientation' => $b['orientation'] ?? 'video',
            'keep_original_sound' => true];
    }
    $input = ['prompt' => (string)($b['prompt'] ?? ''), 'image_url' => $imgs[0] ?? ''];
    if (!empty($b['duration'])) $input['duration'] = (string)(int)$b['duration'];
    if (!empty($b['ratio'])) $input['aspect_ratio'] = $b['ratio'];
    return $input;
}
// Weavy (Figma Weave) API resmi: jalankan tool/workflow milik workspace pengguna.
// Input dipetakan dari skema inspect: string pertama/bernama prompt = prompt,
// media berurutan = foto lalu video gerakan, sisanya pakai default terbitan tool.
function weavy_inputs(array $inspect, array $b): array {
    $imgs = array_values(array_filter((array)($b['image_urls'] ?? [])));
    $media = [];
    if ($imgs) $media[] = ['url' => $imgs[0], 'kind' => 'image'];
    if (!empty($b['video_url'])) $media[] = ['url' => (string)$b['video_url'], 'kind' => 'video'];
    $inputs = []; $promptUsed = false; $mediaIdx = 0;
    foreach (($inspect['inputs'] ?? []) as $in) {
        $id = $in['id'] ?? null; if (!$id) continue;
        $type = $in['type'] ?? ''; $name = strtolower((string)($in['name'] ?? ''));
        if ($type === 'string' && !$promptUsed && ($name === '' || str_contains($name, 'prompt') || str_contains($name, 'text'))) {
            $inputs[] = ['id' => $id, 'value' => ['type' => 'string', 'value' => (string)($b['prompt'] ?? '')]];
            $promptUsed = true;
        } elseif ($type === 'media' && $mediaIdx < count($media)) {
            $m = $media[$mediaIdx++];
            $inputs[] = ['id' => $id, 'value' => ['type' => 'media', 'value' => $m['url'], 'kind' => $m['kind']]];
        } elseif (($in['default_value'] ?? null) !== null) {
            $inputs[] = ['id' => $id, 'use_default' => true];
        } else {
            fail('Input tool Weavy "' . ($in['name'] ?? $id) . '" (' . $type . ') tidak punya default dan Studio belum bisa mengisinya. Isi default input itu di Weave lalu publish ulang tool-nya, atau pakai tool lain.');
        }
    }
    if (!$inputs) fail('Tool Weavy tidak punya input yang bisa diisi dari Studio.');
    return $inputs;
}

try {
    if ($action === 'list') {
        $mode = $_GET['mode'] ?? '';
        $sql = 'SELECT id, mode, model_id, provider, prompt, status, result_url, error, credits_used, created_at
                FROM jobs WHERE user_id=?' . ($mode ? ' AND mode=?' : '') . ' ORDER BY id DESC LIMIT 200';
        $st = db()->prepare($sql);
        $st->execute($mode ? [$user['id'], $mode] : [$user['id']]);
        json_out(['jobs' => $st->fetchAll()]);
    }

    if ($action === 'create') {
        $b = body();
        $provider = (string)($b['provider'] ?? '');
        if (!in_array($provider, ['kie', 'fal', 'emix', 'freebeat', 'weavy'], true)) fail('Provider tidak dikenal.');
        $reqKeyId = (int)($b['provider_key_id'] ?? 0);
        $key = $reqKeyId ? pick_key_by_id((int)$user['id'], $provider, $reqKeyId) : pick_key((int)$user['id'], $provider);
        if ($reqKeyId && !$key) fail('Akun provider pilihan tidak ditemukan, tidak aktif, atau bukan milikmu. Pilih Auto atau akun lain.');
        if (!$key || $key['api_key'] === '') {
            $name = ['kie' => 'Kie.ai', 'fal' => 'fal.ai', 'emix' => 'Emix', 'freebeat' => 'FreeBeat', 'weavy' => 'Weavy'][$provider] ?? $provider;
            fail("Belum ada API key $name aktif. Pasang dulu di menu Kelola Akun Provider, lalu coba lagi.");
        }
        $taskId = null; $statusUrl = null;
        if ($provider === 'kie') {
            $model = (string)($b['kie_model'] ?? '');
            if (!$model) fail('Model Kie.ai kosong.');
            if (($b['mode'] ?? '') === 'motion') {
                $img = (string)(($b['image_urls'] ?? [])[0] ?? '');
                $vid = (string)($b['video_url'] ?? '');
                if (!preg_match('/\.(jpe?g|png)(\?|$)/i', $img)) fail('Foto karakter Motion Control harus JPG/PNG. Konversi dulu fotonya, lalu upload lagi.');
                if (!preg_match('/\.(mp4|mov)(\?|$)/i', $vid)) fail('Video gerakan Motion Control harus MP4/MOV. Konversi dulu videonya, lalu upload lagi.');
                $imgUp = kie_reupload($img, $key['api_key'], 'images/motion');
                $vidUp = kie_reupload($vid, $key['api_key'], 'videos/motion');
                if (!$imgUp || !$vidUp) fail('Gagal mengupload bahan ke Kie.ai. Coba generate lagi sebentar lagi.', 502);
                $b['image_urls'] = [$imgUp];
                $b['video_url'] = $vidUp;
            }
            $r = http_json('POST', 'https://api.kie.ai/api/v1/jobs/createTask',
                ['model' => $model, 'input' => kie_input($b)],
                ['Authorization: Bearer ' . $key['api_key']]);
            $taskId = $r['data']['data']['taskId'] ?? null;
            if (!$taskId) {
                $msg = 'Kie.ai menolak task: ' . ($r['data']['msg'] ?? ('HTTP ' . $r['code']));
                // Catat kegagalan ke Library sebelum fail, biar errornya terlihat.
                try {
                    db()->prepare('INSERT INTO jobs (user_id, mode, model_id, provider, provider_key_id, prompt, params_json, provider_task_id, status, error)
                                   VALUES (?,?,?,?,?,?,?,?,?,?)')
                        ->execute([$user['id'], $b['mode'] ?? '', $b['model_id'] ?? '', $provider, $key['id'],
                                   $b['prompt'] ?? '', json_encode($b), null, 'fail', $msg]);
                } catch (PDOException $e) { /* jangan tutupi error asli provider */ }
                fail($msg, 502);
            }
        } elseif ($provider === 'emix') {
            $model = (string)($b['emix_model'] ?? '');
            if (!$model) fail('Model Emix kosong.');
            if (($b['mode'] ?? '') === 'motion') {
                $img = (string)(($b['image_urls'] ?? [])[0] ?? '');
                $vid = (string)($b['video_url'] ?? '');
                if (!preg_match('/\.(jpe?g|png)(\?|$)/i', $img)) fail('Foto karakter Motion Control harus JPG/PNG. Konversi dulu fotonya, lalu upload lagi.');
                if (!preg_match('/\.(mp4|mov)(\?|$)/i', $vid)) fail('Video gerakan Motion Control harus MP4/MOV. Konversi dulu videonya, lalu upload lagi.');
                $imgUp = kie_reupload($img, $key['api_key'], 'images/motion', 'emixai.redpandaai.co');
                $vidUp = kie_reupload($vid, $key['api_key'], 'videos/motion', 'emixai.redpandaai.co');
                if (!$imgUp || !$vidUp) fail('Gagal mengupload bahan ke Emix. Coba generate lagi sebentar lagi.', 502);
                $b['image_urls'] = [$imgUp];
                $b['video_url'] = $vidUp;
            }
            $emixInput = kie_input($b);
            if (($b['mode'] ?? '') === 'i2v') unset($emixInput['aspect_ratio']);
            $r = http_json('POST', 'https://api.emix.ai/api/v1/client/tasks',
                ['model' => $model, 'input' => $emixInput],
                ['Authorization: Bearer ' . $key['api_key']]);
            $taskId = $r['data']['data']['taskId'] ?? null;
            if (!$taskId) {
                $msg = 'Emix menolak task: ' . ($r['data']['msg'] ?? ('HTTP ' . $r['code']));
                try {
                    db()->prepare('INSERT INTO jobs (user_id, mode, model_id, provider, provider_key_id, prompt, params_json, provider_task_id, status, error)
                                   VALUES (?,?,?,?,?,?,?,?,?,?)')
                        ->execute([$user['id'], $b['mode'] ?? '', $b['model_id'] ?? '', $provider, $key['id'],
                                   $b['prompt'] ?? '', json_encode($b), null, 'fail', $msg]);
                } catch (PDOException $e) { /* jangan tutupi error asli provider */ }
                fail($msg, 502);
            }
        } elseif ($provider === 'freebeat') {
            $modelId = (string)($b['fb_model'] ?? '');
            if (!$modelId) fail('Model FreeBeat kosong.');
            $img = (string)(($b['image_urls'] ?? [])[0] ?? '');
            $imgUp = $img !== '' ? fb_upload_image($img, $key['api_key']) : null;
            if (!$imgUp) fail('Gagal mengupload foto ke FreeBeat. Coba generate lagi sebentar lagi.', 502);
            $item = ['modelId' => $modelId, 'generationType' => 1,
                'prompt' => (string)($b['prompt'] ?? ''), 'images' => [$imgUp],
                'duration' => (int)($b['duration'] ?? 5),
                'resolution' => $modelId === '71' ? '1080p' : '720p',
                'aspectRatio' => (string)($b['ratio'] ?? '9:16'),
                'audio' => 0, 'generateAudio' => 0, 'watermark' => 0];
            $r = http_json('POST', 'https://api.freebeatfit.com/v1/ai/cli/createVideoBatch',
                ['items' => [$item]], ['Authorization: ' . $key['api_key']]);
            $d = $r['data']['data'] ?? [];
            $taskId = $d['batchId'] ?? null;
            $serialNo = $d['items'][0]['serialNo'] ?? null;
            if (!$taskId || (int)($d['acceptedCount'] ?? 0) < 1) {
                $msg = 'FreeBeat menolak task: ' . ($d['items'][0]['message'] ?? ($r['data']['msg'] ?? ('HTTP ' . $r['code'])));
                try {
                    db()->prepare('INSERT INTO jobs (user_id, mode, model_id, provider, provider_key_id, prompt, params_json, provider_task_id, status, error)
                                   VALUES (?,?,?,?,?,?,?,?,?,?)')
                        ->execute([$user['id'], $b['mode'] ?? '', $b['model_id'] ?? '', $provider, $key['id'],
                                   $b['prompt'] ?? '', json_encode($b), null, 'fail', $msg]);
                } catch (PDOException $e) { /* jangan tutupi error asli provider */ }
                fail($msg, 502);
            }
            $b['_fb_serial_no'] = $serialNo;
        } elseif ($provider === 'weavy') {
            $toolId = trim((string)($b['weavy_tool_id'] ?? ''));
            if ($toolId === '') fail('Isi tool_id workflow Weavy kamu dulu (lihat daftar tool di Kelola Provider > Weavy > Tes koneksi, atau dari workspace Weave).');
            $hdr = ['X-Figma-Token: ' . $key['api_key']];
            $ins = http_json('GET', 'https://developer.api.weavy.ai/v1/tools/' . urlencode($toolId) . '/inspect', null, $hdr);
            if (($ins['code'] ?? 0) >= 400 || empty($ins['data']['inputs'])) {
                fail('Weavy menolak inspect tool: ' . ($ins['data']['error']['message'] ?? ($ins['data']['message'] ?? ('HTTP ' . $ins['code']))) . '. Cek tool_id, token, dan paket Weave Pro ke atas.', 502);
            }
            $r = http_json('POST', 'https://developer.api.weavy.ai/v1/tools/' . urlencode($toolId) . '/runs',
                ['count' => 1, 'inputs' => weavy_inputs($ins['data'], $b)], $hdr);
            $taskId = $r['data']['runs'][0]['id'] ?? null;
            if (!$taskId) {
                $msg = 'Weavy menolak run: ' . ($r['data']['error']['message'] ?? ($r['data']['message'] ?? ('HTTP ' . $r['code'])));
                try {
                    db()->prepare('INSERT INTO jobs (user_id, mode, model_id, provider, provider_key_id, prompt, params_json, provider_task_id, status, error)
                                   VALUES (?,?,?,?,?,?,?,?,?,?)')
                        ->execute([$user['id'], $b['mode'] ?? '', $b['model_id'] ?? '', $provider, $key['id'],
                                   $b['prompt'] ?? '', json_encode($b), null, 'fail', $msg]);
                } catch (PDOException $e) { /* jangan tutupi error asli provider */ }
                fail($msg, 502);
            }
            $b['_weavy_tool_id'] = $toolId;
        } else {
            $endpoint = (string)($b['fal_endpoint'] ?? '');
            if (!$endpoint) fail('Endpoint fal.ai kosong.');
            $r = http_json('POST', 'https://queue.fal.run/' . $endpoint, fal_input($b),
                ['Authorization: Key ' . $key['api_key']]);
            $taskId = $r['data']['request_id'] ?? null;
            $statusUrl = $r['data']['status_url'] ?? null;
            if (!$taskId) {
                $detail = $r['data']['detail'] ?? null;
                if (is_array($detail)) $detail = $detail[0]['msg'] ?? json_encode($detail);
                fail('fal.ai menolak task: ' . ($detail ?: ('HTTP ' . $r['code'])), 502);
            }
            $b['_fal_status_url'] = $statusUrl;
            $b['_fal_response_url'] = $r['data']['response_url'] ?? null;
        }
        db()->prepare('INSERT INTO jobs (user_id, mode, model_id, provider, provider_key_id, prompt, params_json, provider_task_id, status)
                       VALUES (?,?,?,?,?,?,?,?,?)')
            ->execute([$user['id'], $b['mode'] ?? '', $b['model_id'] ?? '', $provider, $key['id'],
                       $b['prompt'] ?? '', json_encode($b), $taskId, 'processing']);
        $id = (int)db()->lastInsertId();
        json_out(['ok' => true, 'job' => ['id' => $id, 'status' => 'processing']]);
    }

    if ($action === 'status') {
        $id = (int)($_GET['id'] ?? 0);
        $st = db()->prepare('SELECT * FROM jobs WHERE id=? AND user_id=?');
        $st->execute([$id, $user['id']]);
        $job = $st->fetch();
        if (!$job) fail('Job tidak ditemukan.', 404);
        if ($job['status'] === 'processing') {
            $key = null;
            if ($job['provider_key_id']) {
                $ks = db()->prepare('SELECT * FROM provider_keys WHERE id=?');
                $ks->execute([$job['provider_key_id']]);
                $row = $ks->fetch();
                if ($row) $key = dec_key($row['api_key_enc']);
            }
            if (!$key) { $pk = pick_key((int)$user['id'], $job['provider']); $key = $pk['api_key'] ?? ''; }
            $params = json_decode($job['params_json'] ?? '', true) ?: [];
            $newStatus = null; $resultUrl = null; $error = null; $credits = null;
            if ($job['provider'] === 'kie' && $key) {
                $r = http_json('GET', 'https://api.kie.ai/api/v1/jobs/recordInfo?taskId=' . urlencode($job['provider_task_id']),
                    null, ['Authorization: Bearer ' . $key]);
                $d = $r['data']['data'] ?? [];
                $state = $d['state'] ?? '';
                if ($state === 'success') {
                    $rj = json_decode($d['resultJson'] ?? '', true) ?: [];
                    $resultUrl = $rj['resultUrls'][0] ?? null;
                    $credits = $d['creditsConsumed'] ?? null;
                    $newStatus = $resultUrl ? 'success' : 'fail';
                    if (!$resultUrl) $error = 'Sukses di provider tapi URL hasil kosong.';
                } elseif ($state === 'fail') {
                    $newStatus = 'fail'; $error = $d['failMsg'] ?? 'Generate gagal di Kie.ai.';
                }
            } elseif ($job['provider'] === 'fal' && $key && !empty($params['_fal_status_url'])) {
                $r = http_json('GET', $params['_fal_status_url'], null, ['Authorization: Key ' . $key]);
                $state = $r['data']['status'] ?? '';
                if ($state === 'COMPLETED' && !empty($params['_fal_response_url'])) {
                    $res = http_json('GET', $params['_fal_response_url'], null, ['Authorization: Key ' . $key]);
                    $d = $res['data'] ?? [];
                    $resultUrl = $d['video']['url'] ?? ($d['images'][0]['url'] ?? null);
                    $newStatus = $resultUrl ? 'success' : 'fail';
                    if (!$resultUrl) $error = 'Sukses di fal.ai tapi URL hasil kosong.';
                } elseif (in_array($state, ['ERROR', 'FAILED'], true)) {
                    $newStatus = 'fail'; $error = 'Generate gagal di fal.ai.';
                }
            } elseif ($job['provider'] === 'emix' && $key) {
                $r = http_json('GET', 'https://api.emix.ai/api/v1/client/tasks/' . urlencode($job['provider_task_id']),
                    null, ['Authorization: Bearer ' . $key]);
                $d = $r['data']['data'] ?? [];
                $state = strtolower((string)($d['state'] ?? ($d['status'] ?? '')));
                $urls = $d['resultUrls'] ?? [];
                if (!$urls && !empty($d['resultJson'])) { $rj = json_decode($d['resultJson'], true) ?: []; $urls = $rj['resultUrls'] ?? []; }
                if (in_array($state, ['success', 'succeeded', 'completed'], true) || $urls) {
                    $resultUrl = $urls[0] ?? null;
                    $credits = $d['creditsConsumed'] ?? null;
                    $newStatus = $resultUrl ? 'success' : 'fail';
                    if (!$resultUrl) $error = 'Sukses di Emix tapi URL hasil kosong.';
                } elseif (in_array($state, ['fail', 'failed', 'failure'], true)) {
                    $newStatus = 'fail'; $error = $d['failMsg'] ?? ($d['error'] ?? 'Generate gagal di Emix.');
                }
            } elseif ($job['provider'] === 'freebeat' && $key) {
                $payload = ['batchId' => $job['provider_task_id']];
                if (!empty($params['_fb_serial_no'])) $payload['serialNo'] = $params['_fb_serial_no'];
                $r = http_json('POST', 'https://api.freebeatfit.com/v1/ai/cli/queryBatch',
                    $payload, ['Authorization: ' . $key]);
                $item = $r['data']['data']['items'][0] ?? [];
                $state = strtolower(trim((string)($item['status'] ?? '')));
                if (in_array($state, ['success', 'succeeded', 'completed'], true)) {
                    $resultUrl = $item['videoUrl'] ?? ($item['imageUrl'] ?? null);
                    $credits = $item['usedCredits'] ?? null;
                    $newStatus = $resultUrl ? 'success' : 'fail';
                    if (!$resultUrl) $error = 'Sukses di FreeBeat tapi URL hasil kosong.';
                } elseif (in_array($state, ['failed', 'failure', 'rejected'], true)) {
                    $newStatus = 'fail'; $error = $item['errorMessage'] ?? 'Generate gagal di FreeBeat.';
                }
            }
            } elseif ($job['provider'] === 'weavy' && $key && !empty($params['_weavy_tool_id'])) {
                $r = http_json('GET', 'https://developer.api.weavy.ai/v1/tools/' . urlencode($params['_weavy_tool_id'])
                    . '/runs?run_ids=' . urlencode($job['provider_task_id']), null, ['X-Figma-Token: ' . $key]);
                $run = $r['data']['runs'][0] ?? [];
                $state = $run['status'] ?? '';
                if ($state === 'completed') {
                    foreach (($run['outputs'] ?? []) as $out) {
                        foreach (($out['assets'] ?? []) as $asset) {
                            if (!empty($asset['url']) && in_array($asset['type'] ?? '', ['image', 'video'], true)) { $resultUrl = $asset['url']; break 2; }
                        }
                    }
                    $newStatus = $resultUrl ? 'success' : 'fail';
                    if (!$resultUrl) $error = 'Run Weavy selesai tapi tidak ada output gambar/video.';
                } elseif (in_array($state, ['failed', 'canceled'], true)) {
                    $newStatus = 'fail'; $error = $run['error']['message'] ?? 'Run Weavy gagal.';
                }
            }
            if ($newStatus) {
                db()->prepare('UPDATE jobs SET status=?, result_url=?, error=?, credits_used=? WHERE id=?')
                    ->execute([$newStatus, $resultUrl, $error, $credits, $id]);
                notify((int)$user['id'],
                    $newStatus === 'success' ? 'Generate selesai' : 'Generate gagal',
                    ($job['model_id'] ?? 'Model') . ($newStatus === 'success' ? ' berhasil. Hasil ada di Library.' : ': ' . $error));
                $job['status'] = $newStatus; $job['result_url'] = $resultUrl;
                $job['error'] = $error; $job['credits_used'] = $credits;
            }
        }
        json_out(['job' => [
            'id' => (int)$job['id'], 'status' => $job['status'], 'result_url' => $job['result_url'],
            'error' => $job['error'], 'credits_used' => $job['credits_used'], 'model_id' => $job['model_id'],
        ]]);
    }

    // Ambil file hasil job milik sendiri lewat server (menghindari CORS CDN
    // provider saat frontend menyambung hasil per bagian).
    if ($action === 'fetch_result') {
        $id = (int)($_GET['id'] ?? 0);
        $st = db()->prepare('SELECT result_url, status FROM jobs WHERE id=? AND user_id=?');
        $st->execute([$id, $user['id']]);
        $job = $st->fetch();
        if (!$job || $job['status'] !== 'success' || empty($job['result_url'])) fail('Hasil job tidak ditemukan.', 404);
        if (!preg_match('#^https?://#i', $job['result_url'])) fail('URL hasil tidak valid.', 502);
        header('Content-Type: video/mp4');
        header('Content-Disposition: attachment; filename="hasil-' . $id . '.mp4"');
        $sent = 0; $max = 200 * 1024 * 1024;
        $ch = curl_init($job['result_url']);
        curl_setopt_array($ch, [CURLOPT_FOLLOWLOCATION => true, CURLOPT_TIMEOUT => 300,
            CURLOPT_WRITEFUNCTION => function ($ch, $chunk) use (&$sent, $max) {
                $sent += strlen($chunk);
                if ($sent > $max) return 0; // berhenti: file kelewat besar
                echo $chunk; flush();
                return strlen($chunk);
            }]);
        curl_exec($ch);
        curl_close($ch);
        exit;
    }

    // Simpan hasil sambungan per bagian (MP4 dari frontend) sebagai job Library.
    if ($action === 'save_concat') {
        if (empty($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) fail('File sambungan tidak terkirim.');
        $f = $_FILES['file'];
        if ($f['size'] > 100 * 1024 * 1024) fail('Hasil sambungan maksimal 100 MB.');
        $head = file_get_contents($f['tmp_name'], false, null, 0, 12);
        if ($head === false || substr($head, 4, 4) !== 'ftyp') fail('File sambungan harus MP4.');
        $dir = dirname(__DIR__) . '/uploads';
        if (!is_dir($dir)) mkdir($dir, 0755, true);
        $name = date('Ymd') . '-sambungan-' . bin2hex(random_bytes(8)) . '.mp4';
        if (!move_uploaded_file($f['tmp_name'], $dir . '/' . $name)) fail('Gagal menyimpan hasil sambungan.', 500);
        $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
        $base = rtrim(dirname(dirname($_SERVER['SCRIPT_NAME'])), '/');
        $url = $scheme . '://' . $_SERVER['HTTP_HOST'] . $base . '/uploads/' . $name;
        $meta = json_decode((string)($_POST['meta'] ?? ''), true) ?: [];
        $credits = isset($meta['credits_used']) && is_numeric($meta['credits_used']) ? (float)$meta['credits_used'] : null;
        db()->prepare('INSERT INTO jobs (user_id, mode, model_id, provider, provider_key_id, prompt, params_json, provider_task_id, status, result_url, credits_used)
                       VALUES (?,?,?,?,?,?,?,?,?,?,?)')
            ->execute([$user['id'], 'motion', (string)($meta['model_id'] ?? 'sambungan'), (string)($meta['provider'] ?? ''),
                       null, (string)($meta['prompt'] ?? ''), json_encode(['sambungan_dari' => $meta['part_job_ids'] ?? []]),
                       null, 'success', $url, $credits]);
        $id = (int)db()->lastInsertId();
        notify((int)$user['id'], 'Sambungan selesai', 'Video utuh hasil sambungan per bagian ada di Library.');
        json_out(['ok' => true, 'job' => ['id' => $id, 'status' => 'success', 'result_url' => $url]]);
    }

    if ($action === 'delete') {
        $b = body();
        db()->prepare('DELETE FROM jobs WHERE id=? AND user_id=?')->execute([(int)($b['id'] ?? 0), $user['id']]);
        json_out(['ok' => true]);
    }
    fail('Aksi tidak dikenal.', 404);
} catch (PDOException $e) {
    fail('Database error.', 500);
}
