<?php
/**
 * PINCODE IT workspace: nightly read-only copy into cPanel MariaDB.
 *
 * Run from a cPanel cron job (never from the web):
 *   /usr/local/bin/php /home/<cpanel-user>/pincode-sql-copy/copy.php
 *
 * 1. Downloads https://team.pincodeit.com/api/export/mysql with a Super Admin's dashboard token.
 * 2. Checks the file is complete (end marker and SHA-256) before touching the database.
 * 3. Loads it into the MariaDB database named in config.php (tables are dropped and re-created).
 * 4. Keeps the file as backups/pincode-workspace-<date>.sql.gz and removes copies older than keep_days.
 *
 * Prints nothing when everything works; prints one error line and exits non-zero otherwise, so the cron
 * e-mail only arrives when something needs attention. Details go to logs/copy.log. Values and secrets are
 * never printed or logged. See docs/CPANEL-SQL-COPY.md.
 */

declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}
if (PHP_VERSION_ID < 80000) {
    fwrite(STDERR, "pincode-sql-copy: needs PHP 8.0 or newer (cPanel > Select PHP Version, or use /usr/local/bin/ea-php81).\n");
    exit(1);
}

const END_MARKER = '-- END OF EXPORT';

function fail(string $message, int $code = 1): void
{
    log_line('ERROR ' . $message);
    fwrite(STDERR, 'pincode-sql-copy: ' . $message . PHP_EOL);
    exit($code);
}

function log_line(string $line): void
{
    $dir = __DIR__ . '/logs';
    if (!is_dir($dir)) @mkdir($dir, 0700, true);
    @file_put_contents($dir . '/copy.log', gmdate('Y-m-d H:i:s') . 'Z ' . $line . PHP_EOL, FILE_APPEND | LOCK_EX);
}

/** @return array<string, mixed> */
function load_config(string $path): array
{
    if (!is_file($path)) fail('config.php is missing. Copy config.example.php to config.php and fill it in.');
    $config = require $path;
    if (!is_array($config)) fail('config.php must return an array.');
    foreach (['export_url', 'token', 'db_name', 'db_user', 'db_pass'] as $key) {
        if (!isset($config[$key]) || !is_string($config[$key]) || $config[$key] === '') fail("config.php: '$key' is empty.");
    }
    // https only; plain http is accepted for a workspace on this same machine (testing).
    if (!preg_match('#^(https://[a-z0-9.-]+|http://(127\.0\.0\.1|localhost))(:\d+)?/api/export/mysql$#i', $config['export_url'])) {
        fail("config.php: 'export_url' must be https://<workspace>/api/export/mysql.");
    }
    if (!preg_match('/^pcd_[A-Za-z0-9_-]{20,100}$/', $config['token'])) {
        fail("config.php: 'token' must be a dashboard token starting with pcd_.");
    }
    $config['db_host'] = is_string($config['db_host'] ?? null) && $config['db_host'] !== '' ? $config['db_host'] : 'localhost';
    $config['keep_days'] = max(1, (int)($config['keep_days'] ?? 14));
    return $config;
}

/** Download to $target. Returns the byte count. */
function download(string $url, string $token, string $target): int
{
    $out = fopen($target, 'wb');
    if ($out === false) fail('Cannot write the download file.');
    $status = 0;
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_FILE => $out,
        CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $token, 'Accept: application/sql'],
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_CONNECTTIMEOUT => 30,
        CURLOPT_TIMEOUT => 600,
        CURLOPT_SSL_VERIFYPEER => true,
        CURLOPT_SSL_VERIFYHOST => 2,
        CURLOPT_ENCODING => '',
        CURLOPT_USERAGENT => 'pincode-sql-copy/1',
    ]);
    $ok = curl_exec($ch);
    $status = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    $error = curl_error($ch);
    curl_close($ch);
    fclose($out);
    if ($ok === false) fail('Download failed: ' . $error);
    if ($status !== 200) {
        $body = substr((string)@file_get_contents($target, false, null, 0, 300), 0, 300);
        $reason = json_decode($body, true)['error'] ?? 'HTTP ' . $status;
        $hint = match ($status) {
            401 => ' The token is wrong, revoked or expired: make a new one in the workspace Settings.',
            403 => ' The token must belong to an active Super Admin.',
            404 => ' Set SQL_EXPORT_ENABLED=true in Vercel.',
            default => '',
        };
        fail('The workspace refused the export (' . $status . '): ' . rtrim((string)$reason, '.') . '.' . $hint);
    }
    return (int)filesize($target);
}

/** Confirm the file ends with the marker and that its SHA-256 matches. */
function verify(string $file): void
{
    $in = fopen($file, 'rb');
    if ($in === false) fail('Cannot read the downloaded file.');
    $hash = hash_init('sha256');
    $previous = null;
    while (($line = fgets($in)) !== false) {
        if ($previous !== null) hash_update($hash, $previous);
        $previous = $line;
    }
    fclose($in);
    if ($previous === null || !preg_match('/^' . preg_quote(END_MARKER, '/') . ' sha256=([0-9a-f]{64})\n$/', $previous, $m)) {
        fail('The download is incomplete (no end marker). Nothing was changed.');
    }
    if (!hash_equals($m[1], hash_final($hash))) fail('The download is damaged (checksum mismatch). Nothing was changed.');
}

/** Run every statement line. Returns the number of statements. */
function import(string $file, array $config): int
{
    mysqli_report(MYSQLI_REPORT_OFF);
    $db = @new mysqli($config['db_host'], $config['db_user'], $config['db_pass'], $config['db_name']);
    if ($db->connect_errno) fail('Cannot connect to MariaDB database ' . $config['db_name'] . ' (' . $db->connect_errno . ').');
    $db->set_charset('utf8mb4');
    $in = fopen($file, 'rb');
    $count = 0;
    $number = 0;
    while (($line = fgets($in)) !== false) {
        $number++;
        $statement = rtrim($line, "\r\n");
        if ($statement === '' || str_starts_with($statement, '--')) continue;
        if (!str_ends_with($statement, ';')) fail("Unexpected line $number in the export. Stopped.");
        if (!$db->query($statement)) {
            fail("MariaDB error " . $db->errno . " on line $number (" . substr($db->error, 0, 160) . '). The copy is incomplete until the next run.');
        }
        $count++;
    }
    fclose($in);
    $db->close();
    return $count;
}

function gzip_file(string $source, string $target): void
{
    $in = fopen($source, 'rb');
    $out = gzopen($target, 'wb6');
    if ($in === false || $out === false) fail('Cannot write the backup file.');
    while (!feof($in)) gzwrite($out, (string)fread($in, 1 << 20));
    fclose($in);
    gzclose($out);
    @chmod($target, 0600);
}

function prune(string $dir, int $keepDays): int
{
    $removed = 0;
    foreach (glob($dir . '/pincode-workspace-*.sql.gz') ?: [] as $file) {
        if (filemtime($file) < time() - $keepDays * 86400 && @unlink($file)) $removed++;
    }
    return $removed;
}

// ---------------------------------------------------------------------------

$config = load_config(__DIR__ . '/config.php');
$lock = fopen(__DIR__ . '/.lock', 'c');
if ($lock === false || !flock($lock, LOCK_EX | LOCK_NB)) fail('Another copy is still running.', 2);

$backups = __DIR__ . '/backups';
if (!is_dir($backups) && !@mkdir($backups, 0700, true)) fail('Cannot create the backups folder.');
$started = microtime(true);
$stamp = gmdate('Y-m-d-His');
$temp = $backups . '/.download-' . $stamp . '.sql';

try {
    $bytes = download($config['export_url'], $config['token'], $temp);
    verify($temp);
    $statements = import($temp, $config);
    gzip_file($temp, $backups . '/pincode-workspace-' . $stamp . '.sql.gz');
    $removed = prune($backups, $config['keep_days']);
    log_line(sprintf('OK bytes=%d statements=%d seconds=%.1f pruned=%d', $bytes, $statements, microtime(true) - $started, $removed));
} finally {
    @unlink($temp);
}
