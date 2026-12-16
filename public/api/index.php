<?php
declare(strict_types=1);

ini_set('display_errors', '0');
error_reporting(E_ALL);

header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');

$CONFIG = require __DIR__ . '/config.php';
require_once __DIR__ . '/messenger.php';

const COLLECTION_TABLE_MAP = [
    'categories'      => 'categories',
    'products'        => 'products',
    'banners'         => 'banners',
    'solutions'       => 'solutions',
    'services'        => 'services',
    'projects'        => 'projects',
    'articles'        => 'articles',
    'faqs'            => 'faqs',
    'reviews'         => 'reviews',
    'downloads'       => 'downloads',
    'popupCampaigns'  => 'popup_campaigns',
    'jobPositions'    => 'job_positions',
    'inquiries'       => 'inquiries',
    'jobApplications' => 'job_applications',
];

const PUBLIC_READ_COLLECTIONS = [
    'categories',
    'products',
    'banners',
    'solutions',
    'services',
    'projects',
    'articles',
    'faqs',
    'reviews',
    'downloads',
    'popupCampaigns',
    'jobPositions',
];

const ADMIN_UPLOAD_FOLDERS = [
    'products',
    'projects',
    'banners',
    'articles',
    'services',
    'branding',
    'popups',
    'downloads',
];

const PRIVATE_UPLOAD_FOLDERS = [
    'inquiries',
    'career-cvs',
    'career-docs',
];

function isHttpsRequest(): bool
{
    if (!empty($_SERVER['HTTPS']) && strtolower((string) $_SERVER['HTTPS']) !== 'off') {
        return true;
    }
    if ((string) ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https') {
        return true;
    }
    return ((int) ($_SERVER['SERVER_PORT'] ?? 80)) === 443;
}

function sendJson(int $status, array $payload): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, no-cache, must-revalidate');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function readJsonBody(int $maxBytes = 4194304): array
{
    $raw = file_get_contents('php://input', false, null, 0, $maxBytes + 1);
    if ($raw === false || $raw === '') {
        return [];
    }
    if (strlen($raw) > $maxBytes) {
        sendJson(413, ['error' => 'PAYLOAD_TOO_LARGE', 'message' => 'Request payload is too large.']);
    }
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        sendJson(400, ['error' => 'INVALID_JSON', 'message' => 'Invalid JSON request body.']);
    }
    return $decoded;
}

function slugifyId(string $input, int $maxLen = 120): string
{
    $s = strtolower(trim($input));
    $s = preg_replace('/[^a-z0-9\s-]/', '', $s) ?? '';
    $s = preg_replace('/\s+/', '-', $s) ?? '';
    $s = preg_replace('/-+/', '-', $s) ?? '';
    $s = trim($s, '-');
    $s = substr($s, 0, $maxLen);
    return $s !== '' ? $s : ('item-' . time());
}

function clampStr(mixed $val, int $maxLen): string
{
    $s = trim((string) ($val ?? ''));
    if (function_exists('mb_substr')) {
        return mb_substr($s, 0, $maxLen, 'UTF-8');
    }
    return substr($s, 0, $maxLen);
}

function isSafeUrlOrPath(string $url): bool
{
    $trimmed = trim($url);
    if ($trimmed === '') {
        return true;
    }
    return (bool) preg_match('/^(\/|https:\/\/|viber:\/\/|mailto:|tel:)/i', $trimmed);
}

function getClientIp(): string
{
    $forwarded = (string) ($_SERVER['HTTP_X_FORWARDED_FOR'] ?? '');
    if ($forwarded !== '') {
        $parts = explode(',', $forwarded);
        $candidate = trim($parts[0]);
        if (filter_var($candidate, FILTER_VALIDATE_IP)) {
            return $candidate;
        }
    }
    $remote = (string) ($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0');
    return filter_var($remote, FILTER_VALIDATE_IP) ? $remote : '0.0.0.0';
}

function dbIsConfigured(array $cfg): bool
{
    return trim((string) ($cfg['DB_NAME'] ?? '')) !== '' && trim((string) ($cfg['DB_USER'] ?? '')) !== '';
}

function getPdo(array $cfg): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    if (!dbIsConfigured($cfg)) {
        sendJson(503, [
            'error' => 'DB_NOT_CONFIGURED',
            'message' => 'MySQL database credentials are not configured yet in api/config.php.',
        ]);
    }

    $dsn = sprintf(
        'mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',
        $cfg['DB_HOST'] ?: 'localhost',
        (int) ($cfg['DB_PORT'] ?: 3306),
        $cfg['DB_NAME']
    );

    try {
        $pdo = new PDO($dsn, (string) $cfg['DB_USER'], (string) $cfg['DB_PASS'], [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    } catch (\Throwable $e) {
        sendJson(503, [
            'error' => 'DB_CONNECTION_FAILED',
            'message' => 'Could not connect to MySQL database. Verify DB_HOST, DB_NAME, DB_USER, and DB_PASS in api/config.php.',
        ]);
    }

    ensureSchema($pdo);
    return $pdo;
}

function ensureSchema(PDO $pdo): void
{
    static $checked = false;
    if ($checked) {
        return;
    }
    $checked = true;

    try {
        $pdo->query('SELECT 1 FROM `admin_users` LIMIT 1');
        return;
    } catch (\Throwable) {
        // Auto-create tables from schema.sql if user has not imported it yet
    }

    $schemaFile = __DIR__ . '/schema.sql';
    if (!is_file($schemaFile)) {
        return;
    }
    $sql = file_get_contents($schemaFile);
    if ($sql === false) {
        return;
    }
    $sql = preg_replace('/^\s*--.*$/m', '', $sql) ?? $sql;
    $statements = array_filter(array_map('trim', explode(';', $sql)));
    foreach ($statements as $stmt) {
        if ($stmt === '') {
            continue;
        }
        $pdo->exec($stmt);
    }
}

function ensureVisitorTable(PDO $pdo): void
{
    static $checked = false;
    if ($checked) {
        return;
    }
    $checked = true;
    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS `visitor_logs` (
          `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
          `visitor_id` VARCHAR(64) NOT NULL,
          `ip_address` VARCHAR(64) NOT NULL DEFAULT \'\',
          `country` VARCHAR(64) NOT NULL DEFAULT \'\',
          `page_path` VARCHAR(255) NOT NULL DEFAULT \'/\',
          `page_title` VARCHAR(180) NOT NULL DEFAULT \'\',
          `referrer_host` VARCHAR(160) NOT NULL DEFAULT \'\',
          `referrer_url` VARCHAR(500) NOT NULL DEFAULT \'\',
          `device_type` VARCHAR(24) NOT NULL DEFAULT \'Desktop\',
          `browser` VARCHAR(48) NOT NULL DEFAULT \'Other\',
          `os` VARCHAR(48) NOT NULL DEFAULT \'Other\',
          `lang` VARCHAR(10) NOT NULL DEFAULT \'my\',
          `visited_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          INDEX `idx_visitor_visited_at` (`visited_at`),
          INDEX `idx_visitor_id_at` (`visitor_id`, `visited_at`),
          INDEX `idx_visitor_page` (`page_path`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
    );
}

function parseUserAgentInfo(string $ua): array
{
    if (preg_match('/ipad|tablet|playbook|silk|(android(?!.*mobi))/i', $ua)) {
        $device = 'Tablet';
    } elseif (preg_match('/mobile|iphone|ipod|android|blackberry|iemobile|opera mini/i', $ua)) {
        $device = 'Mobile';
    } else {
        $device = 'Desktop';
    }

    if (preg_match('/android/i', $ua)) {
        $os = 'Android';
    } elseif (preg_match('/iphone|ipad|ipod/i', $ua)) {
        $os = 'iOS';
    } elseif (preg_match('/windows/i', $ua)) {
        $os = 'Windows';
    } elseif (preg_match('/mac os x|macintosh/i', $ua)) {
        $os = 'macOS';
    } elseif (preg_match('/linux/i', $ua)) {
        $os = 'Linux';
    } else {
        $os = 'Other';
    }

    if (preg_match('/FBAN|FBAV|FB_IAB|Messenger/i', $ua)) {
        $browser = 'Facebook App';
    } elseif (preg_match('/Viber/i', $ua)) {
        $browser = 'Viber App';
    } elseif (preg_match('/Edg\//i', $ua)) {
        $browser = 'Edge';
    } elseif (preg_match('/OPR\/|Opera/i', $ua)) {
        $browser = 'Opera';
    } elseif (preg_match('/Firefox\//i', $ua)) {
        $browser = 'Firefox';
    } elseif (preg_match('/Chrome\/|CriOS\//i', $ua)) {
        $browser = 'Chrome';
    } elseif (preg_match('/Safari\//i', $ua)) {
        $browser = 'Safari';
    } else {
        $browser = 'Other';
    }

    return ['device' => $device, 'os' => $os, 'browser' => $browser];
}

function normalizeReferrerSource(string $referrer): array
{
    $cleanUrl = clampStr($referrer, 500);
    if ($cleanUrl === '') {
        return ['host' => 'Direct', 'url' => ''];
    }
    $host = strtolower((string) parse_url($cleanUrl, PHP_URL_HOST));
    $host = preg_replace('/^www\./', '', $host) ?? $host;
    $currentHost = strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
    $currentHost = preg_replace('/^www\./', '', explode(':', $currentHost)[0]) ?? $currentHost;

    if ($host === '' || ($currentHost !== '' && $host === $currentHost)) {
        return ['host' => 'Direct', 'url' => ''];
    }
    if (preg_match('/(^|\.)google\./i', $host)) {
        return ['host' => 'Google Search', 'url' => $cleanUrl];
    }
    if (preg_match('/(^|\.)(facebook\.com|fb\.com|messenger\.com)$/i', $host)) {
        return ['host' => 'Facebook', 'url' => $cleanUrl];
    }
    if (preg_match('/(^|\.)(youtube\.com|youtu\.be)$/i', $host)) {
        return ['host' => 'YouTube', 'url' => $cleanUrl];
    }
    if (preg_match('/(^|\.)tiktok\.com$/i', $host)) {
        return ['host' => 'TikTok', 'url' => $cleanUrl];
    }
    if (preg_match('/(^|\.)bing\.com$/i', $host)) {
        return ['host' => 'Bing Search', 'url' => $cleanUrl];
    }
    return ['host' => clampStr($host, 160), 'url' => $cleanUrl];
}

function getAuthSecret(PDO $pdo, array $cfg): string
{
    $configured = trim((string) ($cfg['APP_AUTH_SECRET'] ?? ''));
    if (strlen($configured) >= 32) {
        return $configured;
    }

    $stmt = $pdo->prepare('SELECT secret_value FROM app_secrets WHERE secret_key = ? LIMIT 1');
    $stmt->execute(['auth_hmac_secret']);
    $row = $stmt->fetch();
    if ($row && !empty($row['secret_value'])) {
        return (string) $row['secret_value'];
    }

    $generated = bin2hex(random_bytes(32));
    $ins = $pdo->prepare('INSERT IGNORE INTO app_secrets (secret_key, secret_value) VALUES (?, ?)');
    $ins->execute(['auth_hmac_secret', $generated]);

    $stmt->execute(['auth_hmac_secret']);
    $final = $stmt->fetch();
    return $final ? (string) $final['secret_value'] : $generated;
}

function base64UrlEncode(string $data): string
{
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function base64UrlDecode(string $data): string
{
    $pad = strlen($data) % 4;
    if ($pad > 0) {
        $data .= str_repeat('=', 4 - $pad);
    }
    $decoded = base64_decode(strtr($data, '-_', '+/'), true);
    return $decoded === false ? '' : $decoded;
}

function getAuthorizationHeader(): string
{
    $candidates = [
        $_SERVER['HTTP_AUTHORIZATION'] ?? '',
        $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '',
    ];
    foreach ($candidates as $val) {
        if (trim((string) $val) !== '') {
            return trim((string) $val);
        }
    }
    if (function_exists('apache_request_headers')) {
        $headers = apache_request_headers();
        if (is_array($headers)) {
            foreach ($headers as $k => $v) {
                if (strtolower((string) $k) === 'authorization') {
                    return trim((string) $v);
                }
            }
        }
    }
    return '';
}

function issueAdminToken(PDO $pdo, array $cfg, string $uid, string $email, string $pwFingerprint): string
{
    $secret = getAuthSecret($pdo, $cfg);
    $now = time();
    $payload = [
        'sub' => $uid,
        'email' => $email,
        'role' => 'main_admin',
        'pwv' => $pwFingerprint,
        'iat' => $now,
        'exp' => $now + (7 * 86400),
    ];
    $payloadB64 = base64UrlEncode(json_encode($payload, JSON_UNESCAPED_SLASHES));
    $sig = hash_hmac('sha256', $payloadB64, $secret, true);
    return $payloadB64 . '.' . base64UrlEncode($sig);
}

function setAdminSessionCookie(string $token, int $expiresAt): void
{
    setcookie('xt_admin_session', $token, [
        'expires' => $expiresAt,
        'path' => '/',
        'secure' => isHttpsRequest(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}

function clearAdminSessionCookie(): void
{
    setcookie('xt_admin_session', '', [
        'expires' => time() - 3600,
        'path' => '/',
        'secure' => isHttpsRequest(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}

function verifyCsrfForCookieMutation(): void
{
    $method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
    if (in_array($method, ['GET', 'HEAD', 'OPTIONS'], true)) {
        return;
    }
    $xrw = (string) ($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '');
    if (strtolower($xrw) === 'xmlhttprequest') {
        return;
    }
    $host = strtolower((string) ($_SERVER['HTTP_X_FORWARDED_HOST'] ?? ($_SERVER['HTTP_HOST'] ?? '')));
    $origin = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
    if ($origin !== '') {
        $originHost = strtolower((string) parse_url($origin, PHP_URL_HOST));
        $hostOnly = explode(':', $host)[0];
        if ($originHost !== '' && $hostOnly !== '' && $originHost === $hostOnly) {
            return;
        }
    }
    sendJson(403, ['error' => 'CSRF_CHECK_FAILED', 'message' => 'Missing CSRF verification header.']);
}

function getAuthenticatedAdmin(PDO $pdo, array $cfg): ?array
{
    $authHeader = getAuthorizationHeader();
    $token = '';
    $viaCookie = false;

    if (preg_match('/^Bearer\s+(.+)$/i', $authHeader, $m)) {
        $token = trim($m[1]);
    } elseif (!empty($_COOKIE['xt_admin_session'])) {
        $token = trim((string) $_COOKIE['xt_admin_session']);
        $viaCookie = true;
    }

    if ($token === '' || !str_contains($token, '.')) {
        return null;
    }

    if ($viaCookie) {
        verifyCsrfForCookieMutation();
    }

    [$payloadB64, $sigB64] = explode('.', $token, 2);
    $secret = getAuthSecret($pdo, $cfg);
    $expectedSig = base64UrlEncode(hash_hmac('sha256', $payloadB64, $secret, true));
    if (!hash_equals($expectedSig, $sigB64)) {
        return null;
    }

    $payloadJson = base64UrlDecode($payloadB64);
    $payload = json_decode($payloadJson, true);
    if (!is_array($payload)) {
        return null;
    }

    if (((int) ($payload['exp'] ?? 0)) < time()) {
        return null;
    }

    $adminEmail = strtolower(trim((string) ($cfg['ADMIN_EMAIL'] ?? 'xingtaisolar@gmail.com')));
    if (strtolower((string) ($payload['email'] ?? '')) !== $adminEmail) {
        return null;
    }

    // Verify password fingerprint against DB row (revokes old tokens after password change)
    $stmt = $pdo->prepare('SELECT id, email, password_hash, role FROM admin_users WHERE LOWER(email) = ? LIMIT 1');
    $stmt->execute([$adminEmail]);
    $row = $stmt->fetch();

    $initialPw = (string) ($cfg['INITIAL_ADMIN_PASSWORD'] ?? '');
    $expectedPwv = $row
        ? substr(hash('sha256', (string) $row['password_hash']), 0, 12)
        : ($initialPw !== '' ? substr(hash('sha256', $initialPw), 0, 12) : '');

    if ($expectedPwv === '' || !hash_equals($expectedPwv, (string) ($payload['pwv'] ?? ''))) {
        return null;
    }

    return [
        'uid' => $row ? (string) $row['id'] : 'main-admin',
        'email' => $row ? (string) $row['email'] : $adminEmail,
        'role' => 'main_admin',
    ];
}

function requireAdmin(PDO $pdo, array $cfg): array
{
    $admin = getAuthenticatedAdmin($pdo, $cfg);
    if (!$admin) {
        sendJson(401, ['error' => 'UNAUTHORIZED', 'message' => 'Administrator authentication is required.']);
    }
    return $admin;
}

function checkAndTouchRateLimit(PDO $pdo, string $key, int $windowSec): int
{
    $now = time();
    $stmt = $pdo->prepare('SELECT last_hit FROM rate_limits WHERE rate_key = ? LIMIT 1');
    $stmt->execute([$key]);
    $row = $stmt->fetch();
    if ($row) {
        $elapsed = $now - (int) $row['last_hit'];
        if ($elapsed >= 0 && $elapsed < $windowSec) {
            return $windowSec - $elapsed;
        }
    }
    $up = $pdo->prepare(
        'INSERT INTO rate_limits (rate_key, last_hit) VALUES (?, ?) ON DUPLICATE KEY UPDATE last_hit = VALUES(last_hit)'
    );
    $up->execute([$key, $now]);
    return 0;
}

function dbDateToIso(?string $dt): ?string
{
    if (!$dt) {
        return null;
    }
    $ts = strtotime($dt . ' UTC');
    return $ts === false ? $dt : gmdate('c', $ts);
}

function hydrateRow(string $colName, array $row): array
{
    $data = json_decode((string) ($row['data'] ?? '{}'), true);
    if (!is_array($data)) {
        $data = [];
    }
    $data['id'] = (string) $row['id'];
    if ($colName === 'jobApplications') {
        $data['submittedAt'] = dbDateToIso($row['submitted_at'] ?? null);
        $data['updatedAt'] = dbDateToIso($row['updated_at'] ?? null);
    } else {
        $data['createdAt'] = dbDateToIso($row['created_at'] ?? null);
        $data['updatedAt'] = dbDateToIso($row['updated_at'] ?? null);
    }
    return $data;
}

function fetchCollectionItems(PDO $pdo, string $colName, bool $includeDrafts): array
{
    $table = COLLECTION_TABLE_MAP[$colName] ?? null;
    if (!$table) {
        return [];
    }
    if ($colName === 'popupCampaigns') {
        $sql = $includeDrafts
            ? 'SELECT * FROM `popup_campaigns` ORDER BY sort_order ASC, updated_at DESC LIMIT 100'
            : 'SELECT * FROM `popup_campaigns` WHERE published = 1 AND enabled = 1 ORDER BY sort_order ASC, updated_at DESC LIMIT 30';
    } elseif ($colName === 'inquiries') {
        $sql = 'SELECT * FROM `inquiries` ORDER BY created_at DESC LIMIT 300';
    } elseif ($colName === 'jobApplications') {
        $sql = 'SELECT * FROM `job_applications` ORDER BY submitted_at DESC LIMIT 300';
    } else {
        $sql = $includeDrafts
            ? "SELECT * FROM `{$table}` ORDER BY sort_order ASC, created_at DESC LIMIT 250"
            : "SELECT * FROM `{$table}` WHERE published = 1 ORDER BY sort_order ASC, created_at DESC LIMIT 250";
    }

    $rows = $pdo->query($sql)->fetchAll();
    return array_map(static fn(array $r) => hydrateRow($colName, $r), $rows);
}

function upsertCollectionRecord(PDO $pdo, string $colName, string $id, array $payload, bool $isNew): void
{
    $table = COLLECTION_TABLE_MAP[$colName] ?? null;
    if (!$table) {
        sendJson(404, ['error' => 'UNKNOWN_COLLECTION']);
    }

    $clean = $payload;
    unset($clean['id'], $clean['createdAt'], $clean['updatedAt'], $clean['submittedAt']);
    $json = json_encode($clean, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($json === false) {
        sendJson(400, ['error' => 'INVALID_DATA']);
    }

    if ($colName === 'popupCampaigns') {
        $enabled = !empty($clean['enabled']) ? 1 : 0;
        $published = !empty($clean['published']) ? 1 : 0;
        $sortOrder = (int) ($clean['sortOrder'] ?? 1);
        if ($isNew) {
            $stmt = $pdo->prepare(
                "INSERT INTO `{$table}` (id, enabled, published, sort_order, data)
                 VALUES (?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE enabled = VALUES(enabled), published = VALUES(published), sort_order = VALUES(sort_order), data = VALUES(data), updated_at = CURRENT_TIMESTAMP"
            );
            $stmt->execute([$id, $enabled, $published, $sortOrder, $json]);
        } else {
            $stmt = $pdo->prepare(
                "UPDATE `{$table}` SET enabled = ?, published = ?, sort_order = ?, data = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?"
            );
            $stmt->execute([$enabled, $published, $sortOrder, $json, $id]);
        }
        return;
    }

    if ($colName === 'inquiries') {
        $ref = clampStr($clean['referenceNumber'] ?? $id, 64);
        $inqType = clampStr($clean['inquiryType'] ?? 'general_contact', 40);
        $custName = clampStr($clean['customerName'] ?? '', 120);
        $phone = clampStr($clean['phone'] ?? '', 40);
        $email = clampStr($clean['email'] ?? '', 160);
        $city = clampStr($clean['cityTownship'] ?? '', 120);
        $status = clampStr($clean['status'] ?? 'new', 32);
        $quoted = (int) ($clean['quotedAmountMMK'] ?? 0);

        $stmt = $pdo->prepare(
            "INSERT INTO `inquiries` (id, reference_number, inquiry_type, customer_name, phone, email, city_township, status, quoted_amount_mmk, data)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE status = VALUES(status), quoted_amount_mmk = VALUES(quoted_amount_mmk), data = VALUES(data), updated_at = CURRENT_TIMESTAMP"
        );
        $stmt->execute([$id, $ref, $inqType, $custName, $phone, $email, $city, $status, $quoted, $json]);
        return;
    }

    if ($colName === 'jobApplications') {
        $ref = clampStr($clean['applicationReference'] ?? $id, 64);
        $posId = clampStr($clean['positionId'] ?? '', 140);
        $posTitle = clampStr($clean['positionTitle'] ?? '', 180);
        $fullName = clampStr($clean['fullName'] ?? '', 120);
        $phone = clampStr($clean['phone'] ?? '', 40);
        $email = clampStr($clean['email'] ?? '', 160);
        $status = clampStr($clean['status'] ?? 'new', 32);

        $stmt = $pdo->prepare(
            "INSERT INTO `job_applications` (id, application_reference, position_id, position_title, full_name, phone, email, status, data)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE status = VALUES(status), data = VALUES(data), updated_at = CURRENT_TIMESTAMP"
        );
        $stmt->execute([$id, $ref, $posId, $posTitle, $fullName, $phone, $email, $status, $json]);
        return;
    }

    $slug = isset($clean['slug']) ? clampStr($clean['slug'], 140) : null;
    $published = !empty($clean['published']) ? 1 : 0;
    $sortOrder = (int) ($clean['sortOrder'] ?? 10);

    if ($isNew) {
        $stmt = $pdo->prepare(
            "INSERT INTO `{$table}` (id, slug, published, sort_order, data)
             VALUES (?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE slug = VALUES(slug), published = VALUES(published), sort_order = VALUES(sort_order), data = VALUES(data), updated_at = CURRENT_TIMESTAMP"
        );
        $stmt->execute([$id, $slug, $published, $sortOrder, $json]);
    } else {
        $stmt = $pdo->prepare(
            "UPDATE `{$table}` SET slug = ?, published = ?, sort_order = ?, data = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?"
        );
        $stmt->execute([$slug, $published, $sortOrder, $json, $id]);
        if ($stmt->rowCount() === 0) {
            $check = $pdo->prepare("SELECT 1 FROM `{$table}` WHERE id = ? LIMIT 1");
            $check->execute([$id]);
            if (!$check->fetch()) {
                $ins = $pdo->prepare(
                    "INSERT INTO `{$table}` (id, slug, published, sort_order, data) VALUES (?, ?, ?, ?, ?)"
                );
                $ins->execute([$id, $slug, $published, $sortOrder, $json]);
            }
        }
    }
}

function getPrivateSafeRealPath(string $privateBase, string $relativePath): ?string
{
    $clean = str_replace('\\', '/', trim($relativePath));
    if ($clean === '' || str_contains($clean, '..') || str_contains($clean, "\0")) {
        return null;
    }
    if (!preg_match('/^(career-cvs|career-docs|inquiries)\/[a-zA-Z0-9._\/-]+$/', $clean)) {
        return null;
    }
    $baseReal = realpath($privateBase);
    if ($baseReal === false) {
        return null;
    }
    $targetReal = realpath($baseReal . DIRECTORY_SEPARATOR . $clean);
    if ($targetReal === false || !is_file($targetReal)) {
        return null;
    }
    if (!str_starts_with($targetReal, $baseReal . DIRECTORY_SEPARATOR)) {
        return null;
    }
    return $targetReal;
}

function normalizeMimeAlias(string $mime): string
{
    $m = strtolower(trim($mime));
    return match ($m) {
        'image/x-png' => 'image/png',
        'image/pjpeg', 'image/jpg' => 'image/jpeg',
        'application/x-pdf' => 'application/pdf',
        default => $m,
    };
}

function detectMagicMime(string $tmpFile): string
{
    $fh = @fopen($tmpFile, 'rb');
    if ($fh === false) {
        return '';
    }
    $head = fread($fh, 16);
    fclose($fh);
    if (!is_string($head) || $head === '') {
        return '';
    }
    if (str_starts_with($head, "\x89PNG\r\n\x1A\n")) {
        return 'image/png';
    }
    if (str_starts_with($head, "\xFF\xD8\xFF")) {
        return 'image/jpeg';
    }
    if (strlen($head) >= 12 && str_starts_with($head, 'RIFF') && substr($head, 8, 4) === 'WEBP') {
        return 'image/webp';
    }
    if (str_starts_with($head, '%PDF-')) {
        return 'application/pdf';
    }
    if (str_starts_with($head, "PK\x03\x04")) {
        return 'application/zip';
    }
    if (str_starts_with($head, "\xD0\xCF\x11\xE0\xA1\xB1\x1A\xE1")) {
        return 'application/msword';
    }
    return '';
}

function detectValidatedImage(string $tmpFile): ?array
{
    if (function_exists('getimagesize')) {
        $info = @getimagesize($tmpFile);
        if (is_array($info) && isset($info[2])) {
            return match ((int) $info[2]) {
                IMAGETYPE_JPEG => ['mime' => 'image/jpeg', 'ext' => 'jpg'],
                IMAGETYPE_PNG => ['mime' => 'image/png', 'ext' => 'png'],
                18 /* IMAGETYPE_WEBP */ => ['mime' => 'image/webp', 'ext' => 'webp'],
                default => null,
            };
        }
    }
    $magic = detectMagicMime($tmpFile);
    return match ($magic) {
        'image/jpeg' => ['mime' => 'image/jpeg', 'ext' => 'jpg'],
        'image/png' => ['mime' => 'image/png', 'ext' => 'png'],
        'image/webp' => ['mime' => 'image/webp', 'ext' => 'webp'],
        default => null,
    };
}

function detectMimeType(string $tmpFile): string
{
    $magic = detectMagicMime($tmpFile);
    if ($magic !== '') {
        return $magic;
    }
    if (function_exists('finfo_open')) {
        $finfo = @finfo_open(FILEINFO_MIME_TYPE);
        if ($finfo !== false) {
            $mime = finfo_file($finfo, $tmpFile);
            finfo_close($finfo);
            if (is_string($mime) && $mime !== '' && $mime !== 'application/octet-stream') {
                return normalizeMimeAlias($mime);
            }
        }
    }
    if (function_exists('mime_content_type')) {
        $mime = @mime_content_type($tmpFile);
        if (is_string($mime) && $mime !== '' && $mime !== 'application/octet-stream') {
            return normalizeMimeAlias($mime);
        }
    }
    $img = detectValidatedImage($tmpFile);
    if ($img !== null) {
        return $img['mime'];
    }
    return 'application/octet-stream';
}

// ============================================================================
// ROUTE DISPATCHER
// ============================================================================

$method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$rawRoute = (string) ($_GET['route'] ?? '');
if ($rawRoute === '') {
    $uriPath = (string) parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH);
    $rawRoute = preg_replace('/^\/?api\/?/', '', $uriPath) ?? '';
}
$route = trim($rawRoute, '/');
$segments = $route === '' ? [] : explode('/', $route);

try {
    // 1. Health check
    if ($route === 'health' && $method === 'GET') {
        $configured = dbIsConfigured($CONFIG);
        $connected = false;
        if ($configured) {
            try {
                getPdo($CONFIG);
                $connected = true;
            } catch (\Throwable) {
                $connected = false;
            }
        }
        sendJson(200, ['ok' => true, 'dbConfigured' => $configured, 'dbConnected' => $connected]);
    }

    // 2. Auth status (safe public metadata for login/setup UI)
    if ($route === 'auth/status' && $method === 'GET') {
        $configured = dbIsConfigured($CONFIG);
        if (!$configured) {
            sendJson(200, [
                'configured' => false,
                'dbConnected' => false,
                'needsSetup' => false,
                'adminEmail' => $CONFIG['ADMIN_EMAIL'],
            ]);
        }
        $pdo = getPdo($CONFIG);
        $count = (int) $pdo->query('SELECT COUNT(*) FROM admin_users')->fetchColumn();
        $hasInitialConfigPw = trim((string) ($CONFIG['INITIAL_ADMIN_PASSWORD'] ?? '')) !== '';
        sendJson(200, [
            'configured' => true,
            'dbConnected' => true,
            'needsSetup' => ($count === 0 && !$hasInitialConfigPw),
            'adminEmail' => $CONFIG['ADMIN_EMAIL'],
        ]);
    }

    $pdo = getPdo($CONFIG);

    if (handleMessengerRoutes($pdo, $CONFIG, $route, $method, $segments)) {
        exit;
    }

    // 3. First-run one-time admin setup (locks permanently once admin row exists)
    if ($route === 'auth/setup' && $method === 'POST') {
        $body = readJsonBody();
        $email = strtolower(trim((string) ($body['email'] ?? '')));
        $password = (string) ($body['password'] ?? '');
        $adminEmail = strtolower(trim((string) ($CONFIG['ADMIN_EMAIL'] ?? 'xingtaisolar@gmail.com')));

        if (trim((string) ($CONFIG['INITIAL_ADMIN_PASSWORD'] ?? '')) !== '') {
            sendJson(403, ['error' => 'SETUP_DISABLED', 'message' => 'Initial password is configured in api/config.php.']);
        }
        if ($email !== $adminEmail) {
            sendJson(403, ['error' => 'INVALID_ADMIN_EMAIL', 'message' => 'Only the main administrator email can be claimed.']);
        }
        if (strlen($password) < 8 || strlen($password) > 128) {
            sendJson(400, ['error' => 'WEAK_PASSWORD', 'message' => 'Password must be between 8 and 128 characters.']);
        }

        $pdo->beginTransaction();
        $existingCount = (int) $pdo->query('SELECT COUNT(*) FROM admin_users FOR UPDATE')->fetchColumn();
        if ($existingCount > 0) {
            $pdo->rollBack();
            sendJson(409, ['error' => 'ALREADY_INITIALIZED', 'message' => 'Administrator account already exists. Please sign in.']);
        }

        $hash = password_hash($password, PASSWORD_DEFAULT);
        $stmt = $pdo->prepare('INSERT INTO admin_users (id, email, password_hash, role) VALUES (?, ?, ?, ?)');
        $stmt->execute(['main-admin', $adminEmail, $hash, 'main_admin']);
        $pdo->commit();

        $pwv = substr(hash('sha256', $hash), 0, 12);
        $token = issueAdminToken($pdo, $CONFIG, 'main-admin', $adminEmail, $pwv);
        setAdminSessionCookie($token, time() + (7 * 86400));

        sendJson(201, [
            'token' => $token,
            'user' => ['uid' => 'main-admin', 'email' => $adminEmail, 'role' => 'main_admin'],
        ]);
    }

    // 4. Login
    if ($route === 'auth/login' && $method === 'POST') {
        $ipKey = 'login_' . sha1(getClientIp());
        $body = readJsonBody();
        $email = strtolower(trim((string) ($body['email'] ?? '')));
        $password = (string) ($body['password'] ?? '');
        $adminEmail = strtolower(trim((string) ($CONFIG['ADMIN_EMAIL'] ?? 'xingtaisolar@gmail.com')));

        if ($email !== $adminEmail || $password === '' || strlen($password) > 128) {
            checkAndTouchRateLimit($pdo, $ipKey, 2);
            sendJson(401, ['error' => 'INVALID_CREDENTIALS', 'message' => 'Invalid administrator email or password.']);
        }

        $stmt = $pdo->prepare('SELECT id, email, password_hash FROM admin_users WHERE LOWER(email) = ? LIMIT 1');
        $stmt->execute([$adminEmail]);
        $row = $stmt->fetch();

        $initialPw = (string) ($CONFIG['INITIAL_ADMIN_PASSWORD'] ?? '');
        $ok = false;
        $pwv = '';

        if ($row) {
            if (password_verify($password, (string) $row['password_hash'])) {
                $ok = true;
                $pwv = substr(hash('sha256', (string) $row['password_hash']), 0, 12);
            } elseif ($initialPw !== '' && hash_equals($initialPw, $password)) {
                $newHash = password_hash($password, PASSWORD_DEFAULT);
                $upd = $pdo->prepare('UPDATE admin_users SET password_hash = ? WHERE id = ?');
                $upd->execute([$newHash, $row['id']]);
                $ok = true;
                $pwv = substr(hash('sha256', $newHash), 0, 12);
            }
        } elseif ($initialPw !== '' && hash_equals($initialPw, $password)) {
            $newHash = password_hash($password, PASSWORD_DEFAULT);
            $ins = $pdo->prepare('INSERT INTO admin_users (id, email, password_hash, role) VALUES (?, ?, ?, ?)');
            $ins->execute(['main-admin', $adminEmail, $newHash, 'main_admin']);
            $ok = true;
            $pwv = substr(hash('sha256', $newHash), 0, 12);
        }

        if (!$ok) {
            checkAndTouchRateLimit($pdo, $ipKey, 2);
            sendJson(401, ['error' => 'INVALID_CREDENTIALS', 'message' => 'Invalid administrator email or password.']);
        }

        $token = issueAdminToken($pdo, $CONFIG, 'main-admin', $adminEmail, $pwv);
        setAdminSessionCookie($token, time() + (7 * 86400));

        sendJson(200, [
            'token' => $token,
            'user' => ['uid' => 'main-admin', 'email' => $adminEmail, 'role' => 'main_admin'],
        ]);
    }

    // 5. Session inspection
    if ($route === 'auth/me' && $method === 'GET') {
        $admin = getAuthenticatedAdmin($pdo, $CONFIG);
        sendJson(200, ['user' => $admin]);
    }

    // 6. Logout
    if ($route === 'auth/logout' && $method === 'POST') {
        clearAdminSessionCookie();
        sendJson(200, ['ok' => true]);
    }

    // 7. Change password (Admin only)
    if ($route === 'auth/change-password' && $method === 'POST') {
        $admin = requireAdmin($pdo, $CONFIG);
        $body = readJsonBody();
        $currentPw = (string) ($body['currentPassword'] ?? '');
        $newPw = (string) ($body['newPassword'] ?? '');

        if (strlen($newPw) < 8 || strlen($newPw) > 128) {
            sendJson(400, ['error' => 'WEAK_PASSWORD', 'message' => 'New password must be between 8 and 128 characters.']);
        }

        $stmt = $pdo->prepare('SELECT id, email, password_hash FROM admin_users WHERE id = ? LIMIT 1');
        $stmt->execute([$admin['uid']]);
        $row = $stmt->fetch();
        $initialPw = (string) ($CONFIG['INITIAL_ADMIN_PASSWORD'] ?? '');

        $currentOk = false;
        if ($row && password_verify($currentPw, (string) $row['password_hash'])) {
            $currentOk = true;
        } elseif ($initialPw !== '' && hash_equals($initialPw, $currentPw)) {
            $currentOk = true;
        }

        if (!$currentOk) {
            sendJson(403, ['error' => 'WRONG_CURRENT_PASSWORD', 'message' => 'Current password is incorrect.']);
        }

        $newHash = password_hash($newPw, PASSWORD_DEFAULT);
        if ($row) {
            $upd = $pdo->prepare('UPDATE admin_users SET password_hash = ? WHERE id = ?');
            $upd->execute([$newHash, $row['id']]);
        } else {
            $ins = $pdo->prepare('INSERT INTO admin_users (id, email, password_hash, role) VALUES (?, ?, ?, ?)');
            $ins->execute(['main-admin', $admin['email'], $newHash, 'main_admin']);
        }

        $pwv = substr(hash('sha256', $newHash), 0, 12);
        $token = issueAdminToken($pdo, $CONFIG, $admin['uid'], $admin['email'], $pwv);
        setAdminSessionCookie($token, time() + (7 * 86400));

        sendJson(200, ['ok' => true, 'token' => $token]);
    }

    // 8. Site settings
    if ($route === 'site-settings') {
        if ($method === 'GET') {
            $stmt = $pdo->prepare('SELECT data, updated_at FROM site_settings WHERE id = ? LIMIT 1');
            $stmt->execute(['main']);
            $row = $stmt->fetch();
            if (!$row) {
                sendJson(200, ['settings' => null]);
            }
            $data = json_decode((string) $row['data'], true);
            if (is_array($data)) {
                $data['updatedAt'] = dbDateToIso($row['updated_at'] ?? null);
            }
            sendJson(200, ['settings' => is_array($data) ? $data : null]);
        }

        if ($method === 'PUT' || $method === 'POST') {
            requireAdmin($pdo, $CONFIG);
            $body = readJsonBody();
            $settings = $body['settings'] ?? $body;
            if (!is_array($settings)) {
                sendJson(400, ['error' => 'INVALID_SETTINGS']);
            }
            unset($settings['updatedAt']);
            $json = json_encode($settings, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            $stmt = $pdo->prepare(
                'INSERT INTO site_settings (id, data) VALUES (?, ?) ON DUPLICATE KEY UPDATE data = VALUES(data), updated_at = CURRENT_TIMESTAMP'
            );
            $stmt->execute(['main', $json]);
            sendJson(200, ['ok' => true]);
        }
    }

    // 9. File uploads (Public inquiry/career attachments -> private-storage; Admin media/PDF -> public uploads)
    if ($route === 'upload' && $method === 'POST') {
        $folder = trim((string) ($_POST['folder'] ?? ''));
        $isPrivateFolder = in_array($folder, PRIVATE_UPLOAD_FOLDERS, true);
        $isAdminFolder = in_array($folder, ADMIN_UPLOAD_FOLDERS, true);

        if (!$isPrivateFolder && !$isAdminFolder) {
            sendJson(400, ['error' => 'INVALID_FOLDER', 'message' => 'Unsupported upload folder.']);
        }

        if ($isAdminFolder) {
            requireAdmin($pdo, $CONFIG);
        }

        if (empty($_FILES['file']) || !is_array($_FILES['file'])) {
            sendJson(400, ['error' => 'NO_FILE', 'message' => 'No file received.']);
        }
        $file = $_FILES['file'];
        if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            sendJson(400, ['error' => 'UPLOAD_ERROR', 'message' => 'File upload failed or exceeded server limit.']);
        }

        $tmpPath = (string) ($file['tmp_name'] ?? '');
        $origName = (string) ($file['name'] ?? 'file');
        $size = (int) ($file['size'] ?? 0);
        $ext = strtolower(pathinfo($origName, PATHINFO_EXTENSION));
        $mime = detectMimeType($tmpPath);

        if ($folder === 'downloads') {
            if ($ext !== 'pdf' || $mime !== 'application/pdf') {
                sendJson(400, ['error' => 'INVALID_FILE_TYPE', 'message' => 'Only PDF files are allowed for the Download Center.']);
            }
            if ($size <= 0 || $size > 15 * 1024 * 1024) {
                sendJson(400, ['error' => 'INVALID_FILE_SIZE', 'message' => 'PDF file size must not exceed 15 MB.']);
            }
        } elseif ($folder === 'career-cvs') {
            $allowedCv = [
                'pdf' => ['application/pdf'],
                'doc' => ['application/msword', 'application/octet-stream'],
                'docx' => [
                    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                    'application/zip',
                    'application/octet-stream',
                ],
            ];
            if (!isset($allowedCv[$ext]) || !in_array($mime, $allowedCv[$ext], true)) {
                sendJson(400, ['error' => 'INVALID_CV_TYPE', 'message' => 'CV must be a PDF, DOC, or DOCX file.']);
            }
            if ($size <= 0 || $size > 5 * 1024 * 1024) {
                sendJson(400, ['error' => 'INVALID_FILE_SIZE', 'message' => 'CV file size must not exceed 5 MB.']);
            }
        } elseif ($folder === 'career-docs') {
            $imgCheck = detectValidatedImage($tmpPath);
            if ($imgCheck !== null && in_array($ext, ['jpg', 'jpeg', 'png', 'webp'], true)) {
                $mime = $imgCheck['mime'];
                $ext = $imgCheck['ext'];
            } else {
                $allowedExtra = [
                    'pdf' => ['application/pdf'],
                    'doc' => ['application/msword', 'application/octet-stream'],
                    'docx' => [
                        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                        'application/zip',
                        'application/octet-stream',
                    ],
                ];
                if (!isset($allowedExtra[$ext]) || !in_array($mime, $allowedExtra[$ext], true)) {
                    sendJson(400, ['error' => 'INVALID_EXTRA_TYPE', 'message' => 'Unsupported attachment file type.']);
                }
            }
            if ($size <= 0 || $size > 5 * 1024 * 1024) {
                sendJson(400, ['error' => 'INVALID_FILE_SIZE', 'message' => 'File size must not exceed 5 MB.']);
            }
        } elseif ($folder === 'inquiries') {
            $imgCheck = detectValidatedImage($tmpPath);
            if ($imgCheck !== null && in_array($ext, ['jpg', 'jpeg', 'png', 'webp'], true)) {
                $mime = $imgCheck['mime'];
                $ext = $imgCheck['ext'];
            } elseif ($ext === 'pdf' && $mime === 'application/pdf') {
                // valid PDF
            } else {
                sendJson(400, ['error' => 'INVALID_FILE_TYPE', 'message' => 'Only PDF, JPG, PNG, and WEBP files are allowed.']);
            }
            if ($size <= 0 || $size > 5 * 1024 * 1024) {
                sendJson(400, ['error' => 'INVALID_FILE_SIZE', 'message' => 'File size must not exceed 5 MB.']);
            }
        } else {
            $imgCheck = detectValidatedImage($tmpPath);
            if ($imgCheck === null || !in_array($ext, ['jpg', 'jpeg', 'png', 'webp'], true)) {
                sendJson(400, ['error' => 'INVALID_FILE_TYPE', 'message' => 'Only JPG, PNG, and WEBP image files are allowed.']);
            }
            $mime = $imgCheck['mime'];
            $ext = $imgCheck['ext'];
            if ($size <= 0 || $size > 5 * 1024 * 1024) {
                sendJson(400, ['error' => 'INVALID_FILE_SIZE', 'message' => 'Image file size must not exceed 5 MB.']);
            }
        }

        $stem = preg_replace('/[^a-zA-Z0-9_-]/', '_', pathinfo($origName, PATHINFO_FILENAME)) ?? '';
        $stem = trim(preg_replace('/_+/', '_', $stem) ?? '', '_');
        $stem = substr($stem !== '' ? $stem : 'file', 0, 64);
        $uniqueFile = time() . '_' . bin2hex(random_bytes(3)) . '_' . $stem . '.' . $ext;

        if ($isPrivateFolder) {
            $subId = '';
            if ($folder === 'career-cvs' || $folder === 'career-docs') {
                $subId = slugifyId((string) ($_POST['applicationId'] ?? 'app'), 80);
            }
            $relSub = $subId !== '' ? ($folder . '/' . $subId) : $folder;
            $targetDir = rtrim((string) $CONFIG['PRIVATE_STORAGE_DIR'], '/') . '/' . $relSub;
            if (!is_dir($targetDir) && !mkdir($targetDir, 0750, true) && !is_dir($targetDir)) {
                sendJson(500, ['error' => 'STORAGE_DIR_FAILED', 'message' => 'Unable to prepare private storage folder.']);
            }
            $dest = $targetDir . '/' . $uniqueFile;
            if (!move_uploaded_file($tmpPath, $dest)) {
                sendJson(500, ['error' => 'UPLOAD_MOVE_FAILED', 'message' => 'Unable to save uploaded file.']);
            }
            $storagePath = $relSub . '/' . $uniqueFile;
            sendJson(200, [
                'url' => $storagePath,
                'path' => $storagePath,
                'fileName' => clampStr($origName, 180) ?: $uniqueFile,
                'mimeType' => $mime,
                'sizeBytes' => $size,
            ]);
        }

        $targetDir = rtrim((string) $CONFIG['UPLOAD_DIR'], '/') . '/' . $folder;
        if (!is_dir($targetDir) && !mkdir($targetDir, 0755, true) && !is_dir($targetDir)) {
            sendJson(500, ['error' => 'UPLOAD_DIR_FAILED', 'message' => 'Unable to create uploads folder on server.']);
        }
        $dest = $targetDir . '/' . $uniqueFile;
        if (!move_uploaded_file($tmpPath, $dest)) {
            sendJson(500, ['error' => 'UPLOAD_MOVE_FAILED', 'message' => 'Unable to save uploaded file.']);
        }

        sendJson(200, [
            'url' => '/uploads/' . $folder . '/' . $uniqueFile,
            'fileName' => clampStr($origName, 160) ?: $uniqueFile,
        ]);
    }

    // 10. Private file download (Admin only)
    if ($route === 'private-file' && $method === 'GET') {
        requireAdmin($pdo, $CONFIG);
        $relPath = (string) ($_GET['path'] ?? '');
        $realFile = getPrivateSafeRealPath((string) $CONFIG['PRIVATE_STORAGE_DIR'], $relPath);
        if ($realFile === null) {
            sendJson(404, ['error' => 'FILE_NOT_FOUND', 'message' => 'Requested file not found.']);
        }
        $dlName = basename($realFile);
        $mime = detectMimeType($realFile);
        header('Content-Type: ' . $mime);
        header('Content-Disposition: attachment; filename="' . str_replace('"', '', $dlName) . '"');
        header('Content-Length: ' . (string) filesize($realFile));
        header('Cache-Control: no-store');
        readfile($realFile);
        exit;
    }

    // 11. Public Inquiry Submission
    if ($route === 'inquiries' && $method === 'POST') {
        $body = readJsonBody();
        if (trim((string) ($body['honeypot'] ?? '')) !== '') {
            sendJson(400, ['error' => 'SPAM_DETECTED']);
        }
        $waitSec = checkAndTouchRateLimit($pdo, 'inq_' . sha1(getClientIp()), 15);
        if ($waitSec > 0) {
            sendJson(429, ['error' => 'RATE_LIMIT:' . $waitSec, 'retryAfter' => $waitSec]);
        }

        $customerName = clampStr($body['customerName'] ?? '', 120);
        $phone = clampStr($body['phone'] ?? '', 30);
        $email = clampStr($body['email'] ?? '', 160);
        $cityTownship = clampStr($body['cityTownship'] ?? '', 120);

        if (strlen($customerName) < 2) {
            sendJson(400, ['error' => 'INVALID_NAME']);
        }
        if (strlen($phone) < 6 || !preg_match('/^[0-9+\-\s()]+$/', $phone)) {
            sendJson(400, ['error' => 'INVALID_PHONE']);
        }
        if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            sendJson(400, ['error' => 'INVALID_EMAIL']);
        }
        if (strlen($cityTownship) < 2) {
            sendJson(400, ['error' => 'INVALID_CITY']);
        }

        $allowedInqTypes = ['product_quote', 'system_quote', 'installation', 'general_contact'];
        $inquiryType = in_array($body['inquiryType'] ?? '', $allowedInqTypes, true)
            ? (string) $body['inquiryType']
            : 'general_contact';

        $ref = clampStr($body['referenceNumber'] ?? '', 64);
        if ($ref === '') {
            $ref = 'XT-' . gmdate('ymd') . '-' . strtoupper(substr(bin2hex(random_bytes(4)), 0, 6));
        }
        $docId = slugifyId($ref, 120);
        $dupCheck = $pdo->prepare('SELECT 1 FROM inquiries WHERE id = ? LIMIT 1');
        $dupCheck->execute([$docId]);
        if ($dupCheck->fetch()) {
            $ref = 'XT-' . gmdate('ymd') . '-' . strtoupper(substr(bin2hex(random_bytes(5)), 0, 8));
            $docId = slugifyId($ref, 120);
        }

        $attachmentUrl = clampStr($body['attachmentUrl'] ?? '', 500);
        if ($attachmentUrl !== '' && !str_starts_with($attachmentUrl, 'inquiries/') && !isSafeUrlOrPath($attachmentUrl)) {
            $attachmentUrl = '';
        }

        $record = [
            'referenceNumber' => $ref,
            'inquiryType' => $inquiryType,
            'customerName' => $customerName,
            'phone' => $phone,
            'email' => $email,
            'cityTownship' => $cityTownship,
            'productId' => clampStr($body['productId'] ?? '', 120),
            'productName' => clampStr($body['productName'] ?? '', 180),
            'productModel' => clampStr($body['productModel'] ?? '', 80),
            'quantity' => min(10000, max(0, (int) ($body['quantity'] ?? 1))),
            'requiredService' => clampStr($body['requiredService'] ?? '', 120),
            'estimatedCapacity' => clampStr($body['estimatedCapacity'] ?? '', 80),
            'message' => clampStr($body['message'] ?? '', 3000),
            'attachmentUrl' => $attachmentUrl,
            'attachmentName' => clampStr($body['attachmentName'] ?? '', 160),
            'status' => 'new',
            'adminNotes' => '',
            'quotedAmountMMK' => 0,
        ];

        upsertCollectionRecord($pdo, 'inquiries', $docId, $record, true);
        sendJson(201, ['id' => $docId, 'referenceNumber' => $ref]);
    }

    // 12. Public Job Application Submission
    if ($route === 'job-applications' && $method === 'POST') {
        $body = readJsonBody();
        if (trim((string) ($body['honeypot'] ?? '')) !== '') {
            sendJson(400, ['error' => 'SPAM_DETECTED']);
        }
        $waitSec = checkAndTouchRateLimit($pdo, 'job_' . sha1(getClientIp()), 15);
        if ($waitSec > 0) {
            sendJson(429, ['error' => 'RATE_LIMIT:' . $waitSec, 'retryAfter' => $waitSec]);
        }

        $fullName = clampStr($body['fullName'] ?? '', 120);
        $phone = clampStr($body['phone'] ?? '', 30);
        $email = clampStr($body['email'] ?? '', 160);
        $address = clampStr($body['address'] ?? '', 240);
        $education = clampStr($body['education'] ?? '', 160);
        $positionId = slugifyId((string) ($body['positionId'] ?? ''), 128);
        $positionTitle = clampStr($body['positionTitle'] ?? '', 180);

        if ($positionId === '' || strlen($positionTitle) < 2) {
            sendJson(400, ['error' => 'INVALID_POSITION']);
        }
        if (strlen($fullName) < 2) {
            sendJson(400, ['error' => 'INVALID_NAME']);
        }
        if (strlen($phone) < 6 || !preg_match('/^[0-9+\-\s()]+$/', $phone)) {
            sendJson(400, ['error' => 'INVALID_PHONE']);
        }
        if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            sendJson(400, ['error' => 'INVALID_EMAIL']);
        }
        if (strlen($address) < 2) {
            sendJson(400, ['error' => 'INVALID_ADDRESS']);
        }
        if (strlen($education) < 2) {
            sendJson(400, ['error' => 'INVALID_EDUCATION']);
        }
        if (empty($body['privacyConsent'])) {
            sendJson(400, ['error' => 'CONSENT_REQUIRED']);
        }

        $ref = clampStr($body['applicationReference'] ?? '', 64);
        if ($ref === '') {
            $ref = 'XT-JOB-' . gmdate('ymd') . '-' . strtoupper(substr(bin2hex(random_bytes(4)), 0, 6));
        }
        $docId = slugifyId($ref, 120);
        $dupCheck = $pdo->prepare('SELECT 1 FROM job_applications WHERE id = ? LIMIT 1');
        $dupCheck->execute([$docId]);
        if ($dupCheck->fetch()) {
            $ref = 'XT-JOB-' . gmdate('ymd') . '-' . strtoupper(substr(bin2hex(random_bytes(5)), 0, 8));
            $docId = slugifyId($ref, 120);
        }

        $cvPath = clampStr($body['cvStoragePath'] ?? '', 300);
        if ($cvPath === '' || getPrivateSafeRealPath((string) $CONFIG['PRIVATE_STORAGE_DIR'], $cvPath) === null) {
            sendJson(400, ['error' => 'UPLOAD_FAILED']);
        }

        $extras = [];
        if (!empty($body['additionalDocuments']) && is_array($body['additionalDocuments'])) {
            foreach (array_slice($body['additionalDocuments'], 0, 3) as $att) {
                if (!is_array($att)) {
                    continue;
                }
                $attPath = clampStr($att['path'] ?? '', 300);
                if ($attPath !== '' && getPrivateSafeRealPath((string) $CONFIG['PRIVATE_STORAGE_DIR'], $attPath) !== null) {
                    $extras[] = [
                        'path' => $attPath,
                        'fileName' => clampStr($att['fileName'] ?? 'document', 180),
                        'mimeType' => clampStr($att['mimeType'] ?? 'application/octet-stream', 100),
                        'sizeBytes' => max(0, (int) ($att['sizeBytes'] ?? 0)),
                    ];
                }
            }
        }

        $record = [
            'applicationReference' => $ref,
            'fullName' => $fullName,
            'phone' => $phone,
            'email' => $email,
            'address' => $address,
            'dateOfBirth' => clampStr($body['dateOfBirth'] ?? '', 20),
            'positionId' => $positionId,
            'positionTitle' => $positionTitle,
            'preferredPosition' => clampStr($body['preferredPosition'] ?? '', 180),
            'expectedSalary' => clampStr($body['expectedSalary'] ?? '', 80),
            'education' => $education,
            'experience' => clampStr($body['experience'] ?? '', 3000),
            'introduction' => clampStr($body['introduction'] ?? '', 3000),
            'cvStoragePath' => $cvPath,
            'cvFileName' => clampStr($body['cvFileName'] ?? 'cv.pdf', 180),
            'cvMimeType' => clampStr($body['cvMimeType'] ?? 'application/pdf', 120),
            'cvSizeBytes' => max(0, (int) ($body['cvSizeBytes'] ?? 0)),
            'additionalDocuments' => $extras,
            'privacyConsent' => true,
            'status' => 'new',
            'adminNotes' => '',
        ];

        upsertCollectionRecord($pdo, 'jobApplications', $docId, $record, true);
        sendJson(201, [
            'id' => $docId,
            'applicationReference' => $ref,
            'positionTitle' => $positionTitle,
            'fullName' => $fullName,
        ]);
    }

    // 13. Admin Starter Seed & Sync Missing
    if ($route === 'seed' && $method === 'POST') {
        requireAdmin($pdo, $CONFIG);
        $body = readJsonBody(8388608);
        $count = 0;

        $pdo->beginTransaction();
        if (!empty($body['siteSettings']) && is_array($body['siteSettings'])) {
            $settings = $body['siteSettings'];
            unset($settings['updatedAt']);
            $json = json_encode($settings, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            $stmt = $pdo->prepare(
                'INSERT INTO site_settings (id, data) VALUES (?, ?) ON DUPLICATE KEY UPDATE data = VALUES(data), updated_at = CURRENT_TIMESTAMP'
            );
            $stmt->execute(['main', $json]);
            $count++;
        }

        $collections = $body['collections'] ?? [];
        if (is_array($collections)) {
            foreach ($collections as $colName => $items) {
                if (!isset(COLLECTION_TABLE_MAP[$colName]) || !is_array($items)) {
                    continue;
                }
                foreach ($items as $item) {
                    if (!is_array($item) || empty($item['id'])) {
                        continue;
                    }
                    upsertCollectionRecord($pdo, $colName, slugifyId((string) $item['id'], 140), $item, true);
                    $count++;
                }
            }
        }
        $pdo->commit();
        sendJson(200, ['ok' => true, 'count' => $count]);
    }

    if ($route === 'sync-missing' && $method === 'POST') {
        requireAdmin($pdo, $CONFIG);
        $body = readJsonBody(8388608);
        $count = 0;

        $pdo->beginTransaction();
        if (!empty($body['deletes']) && is_array($body['deletes'])) {
            foreach ($body['deletes'] as $del) {
                if (!is_array($del)) {
                    continue;
                }
                $colName = (string) ($del['col'] ?? '');
                $id = (string) ($del['id'] ?? '');
                $table = COLLECTION_TABLE_MAP[$colName] ?? null;
                if ($table && $id !== '') {
                    $stmt = $pdo->prepare("DELETE FROM `{$table}` WHERE id = ?");
                    $stmt->execute([$id]);
                    $count += $stmt->rowCount();
                }
            }
        }
        if (!empty($body['upserts']) && is_array($body['upserts'])) {
            foreach ($body['upserts'] as $up) {
                if (!is_array($up)) {
                    continue;
                }
                $colName = (string) ($up['col'] ?? '');
                $id = (string) ($up['id'] ?? '');
                $data = $up['data'] ?? null;
                if ($colName === 'siteSettings' && is_array($data)) {
                    unset($data['updatedAt']);
                    $stmt = $pdo->prepare(
                        'INSERT INTO site_settings (id, data) VALUES (?, ?) ON DUPLICATE KEY UPDATE data = VALUES(data), updated_at = CURRENT_TIMESTAMP'
                    );
                    $stmt->execute(['main', json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)]);
                    $count++;
                } elseif (isset(COLLECTION_TABLE_MAP[$colName]) && $id !== '' && is_array($data)) {
                    upsertCollectionRecord($pdo, $colName, slugifyId($id, 140), $data, !empty($up['isNew']));
                    $count++;
                }
            }
        }
        $pdo->commit();
        sendJson(200, ['ok' => true, 'count' => $count]);
    }

    // 13b. Visitor Analytics Tracking & Admin Reporting
    if ($route === 'track-visit' && $method === 'POST') {
        $ua = (string) ($_SERVER['HTTP_USER_AGENT'] ?? '');
        if ($ua === '' || preg_match('/bot|crawl|spider|slurp|facebookexternalhit|WhatsApp|TelegramBot|Lighthouse|HeadlessChrome|curl\/|python-requests/i', $ua)) {
            sendJson(200, ['ok' => true, 'ignored' => true]);
        }

        $body = readJsonBody(16384);
        $pagePath = clampStr($body['pagePath'] ?? '/', 255);
        if ($pagePath === '' || $pagePath[0] !== '/') {
            $pagePath = '/' . ltrim($pagePath, '/');
        }
        if (str_starts_with($pagePath, '/admin')) {
            sendJson(200, ['ok' => true, 'ignored' => true]);
        }

        ensureVisitorTable($pdo);

        $rawVid = trim((string) ($body['visitorId'] ?? ''));
        $visitorId = preg_match('/^[a-zA-Z0-9_-]{8,64}$/', $rawVid)
            ? $rawVid
            : substr(sha1(getClientIp() . '|' . $ua . '|' . gmdate('Y-m-d')), 0, 24);

        $dupStmt = $pdo->prepare(
            'SELECT 1 FROM visitor_logs WHERE visitor_id = ? AND page_path = ? AND visited_at >= DATE_SUB(UTC_TIMESTAMP(), INTERVAL 15 SECOND) LIMIT 1'
        );
        $dupStmt->execute([$visitorId, $pagePath]);
        if ($dupStmt->fetch()) {
            sendJson(200, ['ok' => true, 'dedup' => true]);
        }

        $uaInfo = parseUserAgentInfo($ua);
        $refInfo = normalizeReferrerSource((string) ($body['referrer'] ?? ''));
        $country = clampStr($_SERVER['HTTP_CF_IPCOUNTRY'] ?? ($_SERVER['HTTP_X_COUNTRY_CODE'] ?? ''), 64);
        $pageTitle = clampStr($body['pageTitle'] ?? '', 180);
        $langCode = (($body['lang'] ?? '') === 'en') ? 'en' : 'my';

        $ins = $pdo->prepare(
            'INSERT INTO visitor_logs (visitor_id, ip_address, country, page_path, page_title, referrer_host, referrer_url, device_type, browser, os, lang, visited_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP())'
        );
        $ins->execute([
            $visitorId,
            getClientIp(),
            $country,
            $pagePath,
            $pageTitle,
            $refInfo['host'],
            $refInfo['url'],
            $uaInfo['device'],
            $uaInfo['browser'],
            $uaInfo['os'],
            $langCode,
        ]);

        if (random_int(1, 50) === 1) {
            $pdo->exec('DELETE FROM visitor_logs WHERE visited_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL 90 DAY)');
        }

        sendJson(201, ['ok' => true]);
    }

    if ($route === 'admin/visitors') {
        requireAdmin($pdo, $CONFIG);
        ensureVisitorTable($pdo);

        if ($method === 'DELETE') {
            $pdo->exec('DELETE FROM visitor_logs');
            sendJson(200, ['ok' => true]);
        }

        if ($method === 'GET') {
            $totals = $pdo->query('SELECT COUNT(*) AS total_views, COUNT(DISTINCT visitor_id) AS unique_visitors FROM visitor_logs')->fetch() ?: [];
            $today = $pdo->query(
                'SELECT COUNT(*) AS today_views, COUNT(DISTINCT visitor_id) AS today_unique
                 FROM visitor_logs
                 WHERE DATE(DATE_ADD(visited_at, INTERVAL 390 MINUTE)) = DATE(DATE_ADD(UTC_TIMESTAMP(), INTERVAL 390 MINUTE))'
            )->fetch() ?: [];
            $week = $pdo->query(
                'SELECT COUNT(*) AS week_views, COUNT(DISTINCT visitor_id) AS week_unique
                 FROM visitor_logs
                 WHERE visited_at >= DATE_SUB(UTC_TIMESTAMP(), INTERVAL 7 DAY)'
            )->fetch() ?: [];

            $topPagesRows = $pdo->query(
                'SELECT page_path, COUNT(*) AS views, COUNT(DISTINCT visitor_id) AS unique_visitors
                 FROM visitor_logs
                 GROUP BY page_path
                 ORDER BY views DESC
                 LIMIT 10'
            )->fetchAll();

            $topSourcesRows = $pdo->query(
                "SELECT COALESCE(NULLIF(referrer_host, ''), 'Direct') AS source, COUNT(*) AS views
                 FROM visitor_logs
                 GROUP BY source
                 ORDER BY views DESC
                 LIMIT 8"
            )->fetchAll();

            $deviceRows = $pdo->query(
                'SELECT device_type, COUNT(*) AS views
                 FROM visitor_logs
                 GROUP BY device_type
                 ORDER BY views DESC'
            )->fetchAll();

            $dailyRows = $pdo->query(
                'SELECT DATE(DATE_ADD(visited_at, INTERVAL 390 MINUTE)) AS day_mmt, COUNT(*) AS views, COUNT(DISTINCT visitor_id) AS unique_visitors
                 FROM visitor_logs
                 WHERE visited_at >= DATE_SUB(UTC_TIMESTAMP(), INTERVAL 15 DAY)
                 GROUP BY day_mmt
                 ORDER BY day_mmt ASC'
            )->fetchAll();

            $dailyMap = [];
            foreach ($dailyRows as $r) {
                $dailyMap[(string) $r['day_mmt']] = [
                    'views' => (int) $r['views'],
                    'uniqueVisitors' => (int) $r['unique_visitors'],
                ];
            }
            $dailyChart = [];
            $mmtNow = time() + (390 * 60);
            for ($i = 13; $i >= 0; $i--) {
                $dayStr = gmdate('Y-m-d', $mmtNow - ($i * 86400));
                $dailyChart[] = [
                    'date' => $dayStr,
                    'views' => $dailyMap[$dayStr]['views'] ?? 0,
                    'uniqueVisitors' => $dailyMap[$dayStr]['uniqueVisitors'] ?? 0,
                ];
            }

            $recentRows = $pdo->query(
                'SELECT v.id, v.visitor_id, v.ip_address, v.country, v.page_path, v.page_title, v.referrer_host, v.device_type, v.browser, v.os, v.lang, v.visited_at,
                        (SELECT COUNT(*) FROM visitor_logs v2 WHERE v2.visitor_id = v.visitor_id) AS visitor_total_hits
                 FROM visitor_logs v
                 ORDER BY v.visited_at DESC, v.id DESC
                 LIMIT 150'
            )->fetchAll();

            $recentVisits = array_map(static fn(array $r) => [
                'id' => (int) $r['id'],
                'visitorId' => (string) $r['visitor_id'],
                'ipAddress' => (string) $r['ip_address'],
                'country' => (string) $r['country'],
                'pagePath' => (string) $r['page_path'],
                'pageTitle' => (string) $r['page_title'],
                'referrerHost' => (string) ($r['referrer_host'] ?: 'Direct'),
                'deviceType' => (string) $r['device_type'],
                'browser' => (string) $r['browser'],
                'os' => (string) $r['os'],
                'lang' => (string) $r['lang'],
                'visitorTotalHits' => (int) $r['visitor_total_hits'],
                'visitedAt' => dbDateToIso((string) $r['visited_at']),
            ], $recentRows);

            sendJson(200, [
                'summary' => [
                    'totalViews' => (int) ($totals['total_views'] ?? 0),
                    'uniqueVisitors' => (int) ($totals['unique_visitors'] ?? 0),
                    'todayViews' => (int) ($today['today_views'] ?? 0),
                    'todayUnique' => (int) ($today['today_unique'] ?? 0),
                    'weekViews' => (int) ($week['week_views'] ?? 0),
                    'weekUnique' => (int) ($week['week_unique'] ?? 0),
                ],
                'topPages' => array_map(static fn(array $r) => [
                    'pagePath' => (string) $r['page_path'],
                    'views' => (int) $r['views'],
                    'uniqueVisitors' => (int) $r['unique_visitors'],
                ], $topPagesRows),
                'topSources' => array_map(static fn(array $r) => [
                    'source' => (string) $r['source'],
                    'views' => (int) $r['views'],
                ], $topSourcesRows),
                'devices' => array_map(static fn(array $r) => [
                    'deviceType' => (string) $r['device_type'],
                    'views' => (int) $r['views'],
                ], $deviceRows),
                'dailyChart' => $dailyChart,
                'recentVisits' => $recentVisits,
            ]);
        }
    }

    // 13c. Single-request bootstrap endpoints (prevents shared hosting concurrent-connection limits)
    if ($route === 'admin/bootstrap' && $method === 'GET') {
        requireAdmin($pdo, $CONFIG);
        $collections = array_keys(COLLECTION_TABLE_MAP);
        $payload = [];
        foreach ($collections as $col) {
            $payload[$col] = fetchCollectionItems($pdo, $col, true);
        }
        $todayViews = 0;
        try {
            ensureVisitorTable($pdo);
            $todayViews = (int) $pdo->query(
                'SELECT COUNT(*) FROM visitor_logs WHERE DATE(DATE_ADD(visited_at, INTERVAL 390 MINUTE)) = DATE(DATE_ADD(UTC_TIMESTAMP(), INTERVAL 390 MINUTE))'
            )->fetchColumn();
        } catch (\Throwable) {
            $todayViews = 0;
        }
        $payload['todayVisitorViews'] = $todayViews;
        $messengerOpen = 0;
        try {
            ensureMessengerSchema($pdo);
            $messengerOpen = (int) $pdo->query("SELECT COUNT(*) FROM messenger_handovers WHERE status IN ('open', 'in_progress')")->fetchColumn();
        } catch (\Throwable) {
            $messengerOpen = 0;
        }
        $payload['messengerUnreadCount'] = $messengerOpen;
        sendJson(200, $payload);
    }

    if ($route === 'public/bootstrap' && $method === 'GET') {
        $publicCols = ['banners', 'categories', 'products', 'solutions', 'services', 'projects', 'reviews', 'articles', 'faqs'];
        $payload = [];
        foreach ($publicCols as $col) {
            $payload[$col] = fetchCollectionItems($pdo, $col, false);
        }
        sendJson(200, $payload);
    }

    // 14. Generic Collections CRUD (/api/collection/{name} and /api/collection/{name}/{id})
    if (count($segments) >= 2 && $segments[0] === 'collection') {
        $colName = $segments[1];
        $table = COLLECTION_TABLE_MAP[$colName] ?? null;
        if (!$table) {
            sendJson(404, ['error' => 'UNKNOWN_COLLECTION']);
        }
        $itemId = $segments[2] ?? '';

        if ($method === 'GET') {
            $isPublicCol = in_array($colName, PUBLIC_READ_COLLECTIONS, true);
            $requestedDrafts = ((string) ($_GET['published'] ?? '1')) === '0' || ((string) ($_GET['allowDraft'] ?? '0')) === '1';

            if (!$isPublicCol || $requestedDrafts) {
                requireAdmin($pdo, $CONFIG);
            }

            if ($itemId !== '') {
                if ($colName === 'jobPositions') {
                    $sql = $requestedDrafts
                        ? "SELECT * FROM `{$table}` WHERE id = ? LIMIT 1"
                        : "SELECT * FROM `{$table}` WHERE id = ? AND published = 1 LIMIT 1";
                    $stmt = $pdo->prepare($sql);
                    $stmt->execute([$itemId]);
                } else {
                    $sql = $requestedDrafts
                        ? "SELECT * FROM `{$table}` WHERE slug = ? OR id = ? LIMIT 1"
                        : "SELECT * FROM `{$table}` WHERE published = 1 AND (slug = ? OR id = ?) LIMIT 1";
                    $stmt = $pdo->prepare($sql);
                    $stmt->execute([$itemId, $itemId]);
                }
                $row = $stmt->fetch();
                sendJson(200, ['item' => $row ? hydrateRow($colName, $row) : null]);
            }

            sendJson(200, ['items' => fetchCollectionItems($pdo, $colName, $requestedDrafts)]);
        }

        // All collection writes/deletes require Admin
        requireAdmin($pdo, $CONFIG);

        if ($method === 'POST' || $method === 'PUT') {
            $body = readJsonBody();
            $targetId = $itemId !== '' ? slugifyId($itemId, 140) : slugifyId((string) ($body['id'] ?? ''), 140);
            $isNew = ($method === 'POST') || !empty($body['_isNew']);
            unset($body['_isNew']);
            upsertCollectionRecord($pdo, $colName, $targetId, $body, $isNew);
            sendJson(200, ['ok' => true, 'id' => $targetId]);
        }

        if ($method === 'PATCH' && $itemId !== '') {
            $body = readJsonBody();
            $stmt = $pdo->prepare("SELECT * FROM `{$table}` WHERE id = ? LIMIT 1");
            $stmt->execute([$itemId]);
            $row = $stmt->fetch();
            if (!$row) {
                sendJson(404, ['error' => 'NOT_FOUND']);
            }
            $existing = hydrateRow($colName, $row);
            $merged = array_merge($existing, $body);
            upsertCollectionRecord($pdo, $colName, $itemId, $merged, false);
            sendJson(200, ['ok' => true, 'id' => $itemId]);
        }

        if ($method === 'DELETE' && $itemId !== '') {
            if ($colName === 'inquiries') {
                $stmt = $pdo->prepare('SELECT data FROM inquiries WHERE id = ? LIMIT 1');
                $stmt->execute([$itemId]);
                $row = $stmt->fetch();
                if ($row) {
                    $data = json_decode((string) $row['data'], true);
                    if (is_array($data) && !empty($data['attachmentUrl'])) {
                        $real = getPrivateSafeRealPath((string) $CONFIG['PRIVATE_STORAGE_DIR'], (string) $data['attachmentUrl']);
                        if ($real !== null) {
                            @unlink($real);
                        }
                    }
                }
            }
            if ($colName === 'jobApplications') {
                $stmt = $pdo->prepare('SELECT data FROM job_applications WHERE id = ? LIMIT 1');
                $stmt->execute([$itemId]);
                $row = $stmt->fetch();
                if ($row) {
                    $data = json_decode((string) $row['data'], true);
                    if (is_array($data)) {
                        $paths = [];
                        if (!empty($data['cvStoragePath'])) {
                            $paths[] = (string) $data['cvStoragePath'];
                        }
                        if (!empty($data['additionalDocuments']) && is_array($data['additionalDocuments'])) {
                            foreach ($data['additionalDocuments'] as $docItem) {
                                if (!empty($docItem['path'])) {
                                    $paths[] = (string) $docItem['path'];
                                }
                            }
                        }
                        foreach ($paths as $rel) {
                            $real = getPrivateSafeRealPath((string) $CONFIG['PRIVATE_STORAGE_DIR'], $rel);
                            if ($real !== null) {
                                @unlink($real);
                            }
                        }
                    }
                }
            }
            $stmt = $pdo->prepare("DELETE FROM `{$table}` WHERE id = ?");
            $stmt->execute([$itemId]);
            sendJson(200, ['ok' => true]);
        }
    }

    sendJson(404, ['error' => 'NOT_FOUND', 'message' => 'API endpoint not found.']);
} catch (\Throwable $e) {
    sendJson(500, ['error' => 'SERVER_ERROR', 'message' => 'An unexpected server error occurred.']);
}
