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
        $input['image_url'] = $imgs[0] ?? '';
        $input['video_url'] = (string)($b['video_url'] ?? '');
        $input['character_orientation'] = $b['orientation'] ?? 'video';
        $input['mode'] = '720p';
    } else { // i2v
        $input['image_urls'] = $imgs;
        if (!empty($b['duration'])) $input['duration'] = (string)(int)$b['duration'];
        if (!empty($b['ratio'])) $input['aspect_ratio'] = $b['ratio'];
        $input['sound'] = !empty($b['sound']);
    }
    return $input;
}
function fal_input(array $b): array {
    $imgs = array_values(array_filter((array)($b['image_urls'] ?? [])));
    $input = ['prompt' => (string)($b['prompt'] ?? ''), 'image_url' => $imgs[0] ?? ''];
    if (!empty($b['duration'])) $input['duration'] = (string)(int)$b['duration'];
    if (!empty($b['ratio'])) $input['aspect_ratio'] = $b['ratio'];
    return $input;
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
        if ($provider === 'emix') fail('Adapter generate Emix belum terverifikasi live. Pakai model Kie.ai (utama) atau fal.ai dulu; key Emix tetap bisa disimpan di Kelola.');
        if (!in_array($provider, ['kie', 'fal'], true)) fail('Provider tidak dikenal.');
        $key = pick_key((int)$user['id'], $provider);
        if (!$key || $key['api_key'] === '') {
            $name = $provider === 'kie' ? 'Kie.ai' : 'fal.ai';
            fail("Belum ada API key $name aktif. Pasang dulu di menu Kelola Akun Provider, lalu coba lagi.");
        }
        $taskId = null; $statusUrl = null;
        if ($provider === 'kie') {
            $model = (string)($b['kie_model'] ?? '');
            if (!$model) fail('Model Kie.ai kosong.');
            $r = http_json('POST', 'https://api.kie.ai/api/v1/jobs/createTask',
                ['model' => $model, 'input' => kie_input($b)],
                ['Authorization: Bearer ' . $key['api_key']]);
            $taskId = $r['data']['data']['taskId'] ?? null;
            if (!$taskId) fail('Kie.ai menolak task: ' . ($r['data']['msg'] ?? ('HTTP ' . $r['code'])), 502);
        } else {
            $endpoint = (string)($b['fal_endpoint'] ?? '');
            if (!$endpoint) fail('Endpoint fal.ai kosong.');
            $r = http_json('POST', 'https://queue.fal.run/' . $endpoint, fal_input($b),
                ['Authorization: Key ' . $key['api_key']]);
            $taskId = $r['data']['request_id'] ?? null;
            $statusUrl = $r['data']['status_url'] ?? null;
            if (!$taskId) fail('fal.ai menolak task: HTTP ' . $r['code'], 502);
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

    if ($action === 'delete') {
        $b = body();
        db()->prepare('DELETE FROM jobs WHERE id=? AND user_id=?')->execute([(int)($b['id'] ?? 0), $user['id']]);
        json_out(['ok' => true]);
    }
    fail('Aksi tidak dikenal.', 404);
} catch (PDOException $e) {
    fail('Database error.', 500);
}
