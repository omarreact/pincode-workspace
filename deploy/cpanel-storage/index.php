<?php
declare(strict_types=1);
$cfg = require '/home/akogsfas/pincode-storage/config.php';

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '' && in_array($origin, $cfg['origins'], true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
    header('Access-Control-Allow-Methods: GET, HEAD, PUT, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization, Range');
    header('Access-Control-Expose-Headers: Content-Length, Content-Range, Accept-Ranges');
    header('Access-Control-Max-Age: 600');
}
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header('Cache-Control: private, no-store');

function fail(int $code, string $msg): void {
    http_response_code($code);
    header('Content-Type: application/json');
    echo json_encode(['error' => $msg]);
    exit;
}
function b64u_dec(string $s): string {
    return (string) base64_decode(strtr($s, '-_', '+/'));
}
function verify_token(string $tok, string $secret): ?array {
    $p = explode('.', $tok);
    if (count($p) !== 2) return null;
    $calc = hash_hmac('sha256', $p[0], $secret, true);
    if (!hash_equals($calc, b64u_dec($p[1]))) return null;
    $d = json_decode(b64u_dec($p[0]), true);
    if (!is_array($d) || (int) ($d['exp'] ?? 0) < time()) return null;
    return $d;
}

$method = $_SERVER['REQUEST_METHOD'];
if ($method === 'OPTIONS') { http_response_code(204); exit; }

$path = (string) parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
if ($path === '/' || $path === '/health') {
    header('Content-Type: application/json');
    echo json_encode(['ok' => true, 'service' => 'pincode-storage']);
    exit;
}
if (!preg_match('#^/v1/files/([A-Za-z0-9_-]{8,64})$#', $path, $m)) fail(404, 'not found');
$id = $m[1];

$tok = $_GET['t'] ?? '';
if ($tok === '') {
    $h = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if (stripos($h, 'Bearer ') === 0) $tok = substr($h, 7);
}
$claims = $tok !== '' ? verify_token($tok, $cfg['secret']) : null;
if ($claims === null) fail(401, 'invalid or expired token');
if (($claims['id'] ?? '') !== $id) fail(403, 'token is for another file');

$bin = $cfg['dir'] . '/' . $id . '.bin';
$meta = $cfg['dir'] . '/' . $id . '.json';
$op = (string) ($claims['op'] ?? '');

if ($method === 'PUT') {
    if ($op !== 'put') fail(403, 'token does not allow upload');
    if (file_exists($bin)) fail(409, 'file already exists');
    $max = min((int) ($claims['max'] ?? $cfg['max_bytes']), $cfg['max_bytes']);
    foreach ([$cfg['dir'], $cfg['tmp']] as $d) {
        if (!is_dir($d) && !@mkdir($d, 0700, true) && !is_dir($d)) fail(500, 'storage unavailable');
    }
    $in = fopen('php://input', 'rb');
    $tmp = tempnam($cfg['tmp'], 'up');
    if ($in === false || $tmp === false) fail(500, 'storage unavailable');
    $out = fopen($tmp, 'wb');
    if ($out === false) { fclose($in); @unlink($tmp); fail(500, 'storage unavailable'); }
    $ctx = hash_init('sha256');
    $size = 0;
    while (!feof($in)) {
        $b = fread($in, 1048576);
        if ($b === false) { fclose($out); fclose($in); @unlink($tmp); fail(500, 'read failed'); }
        $len = strlen($b);
        if ($len === 0) continue;
        $size += $len;
        if ($size > $max) { fclose($out); fclose($in); @unlink($tmp); fail(413, 'file too large'); }
        hash_update($ctx, $b);
        if (fwrite($out, $b) !== $len) { fclose($out); fclose($in); @unlink($tmp); fail(507, 'disk write failed'); }
    }
    fclose($in);
    if (!fclose($out) || filesize($tmp) !== $size) { @unlink($tmp); fail(507, 'disk write failed'); }
    $declared = isset($_SERVER['CONTENT_LENGTH']) ? (int) $_SERVER['CONTENT_LENGTH'] : -1;
    if ($declared >= 0 && $declared !== $size) { @unlink($tmp); fail(400, 'incomplete upload'); }
    if ($size === 0) { @unlink($tmp); fail(400, 'empty body'); }
    $sha = hash_final($ctx);
    if (!rename($tmp, $bin)) { @unlink($tmp); fail(500, 'could not store file'); }
    chmod($bin, 0600);
    $type = (string) ($claims['type'] ?? ($_SERVER['CONTENT_TYPE'] ?? 'application/octet-stream'));
    file_put_contents($meta, json_encode([
        'name' => substr((string) ($claims['name'] ?? $id), 0, 200),
        'type' => substr($type, 0, 120),
        'size' => $size,
        'sha256' => $sha,
        'created' => time(),
    ]));
    http_response_code(201);
    header('Content-Type: application/json');
    echo json_encode(['id' => $id, 'size' => $size, 'sha256' => $sha]);
    exit;
}

if ($method === 'DELETE') {
    if ($op !== 'del') fail(403, 'token does not allow delete');
    if (!file_exists($bin)) fail(404, 'not found');
    if (!unlink($bin)) fail(500, 'could not delete file');
    if (file_exists($meta) && !unlink($meta)) fail(500, 'could not delete file details');
    http_response_code(204);
    exit;
}

if ($method === 'GET' || $method === 'HEAD') {
    if ($op !== 'get') fail(403, 'token does not allow download');
    if (!is_file($bin)) fail(404, 'not found');
    $info = json_decode((string) @file_get_contents($meta), true) ?: [];
    $type = (string) ($info['type'] ?? 'application/octet-stream');
    $name = preg_replace('/[^A-Za-z0-9._ -]/', '_', (string) ($info['name'] ?? $id));
    $total = filesize($bin);
    $inline = !empty($claims['inline']) && preg_match('#^(image/(png|jpeg|gif|webp|avif)|video/|audio/|application/pdf$)#', $type);
    header('Content-Type: ' . ($inline ? $type : 'application/octet-stream'));
    header('Content-Disposition: ' . ($inline ? 'inline' : 'attachment') . '; filename="' . $name . '"');
    header('Accept-Ranges: bytes');
    header("Content-Security-Policy: default-src 'none'; sandbox");
    $start = 0; $end = $total - 1;
    if (isset($_SERVER['HTTP_RANGE']) && preg_match('/^bytes=(\d*)-(\d*)$/', $_SERVER['HTTP_RANGE'], $r)) {
        if ($r[1] === '' && $r[2] !== '') { $start = max(0, $total - (int) $r[2]); }
        else { $start = (int) $r[1]; if ($r[2] !== '') $end = min($end, (int) $r[2]); }
        if ($start > $end || $start >= $total) { header('Content-Range: bytes */' . $total); fail(416, 'bad range'); }
        http_response_code(206);
        header("Content-Range: bytes $start-$end/$total");
    }
    header('Content-Length: ' . ($end - $start + 1));
    if ($method === 'HEAD') exit;
    $f = fopen($bin, 'rb');
    fseek($f, $start);
    $left = $end - $start + 1;
    while ($left > 0 && !feof($f)) {
        $chunk = fread($f, (int) min(1048576, $left));
        if ($chunk === false) break;
        echo $chunk;
        $left -= strlen($chunk);
        flush();
    }
    fclose($f);
    exit;
}
fail(405, 'method not allowed');
