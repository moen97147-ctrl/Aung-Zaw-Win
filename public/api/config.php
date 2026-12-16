<?php
/**
 * XING TAI Solar Service Center - Active Server Configuration
 * Update DB_NAME, DB_USER, and DB_PASS with the database you created in z.com cPanel.
 */
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'config.php') {
    http_response_code(403);
    exit;
}

return [
    'DB_HOST' => getenv('XT_DB_HOST') ?: 'localhost',
    'DB_PORT' => (int) (getenv('XT_DB_PORT') ?: 3306),
    'DB_NAME' => getenv('XT_DB_NAME') ?: '',
    'DB_USER' => getenv('XT_DB_USER') ?: '',
    'DB_PASS' => getenv('XT_DB_PASS') ?: '',

    'ADMIN_EMAIL' => getenv('XT_ADMIN_EMAIL') ?: 'xingtaisolar@gmail.com',

    // Leave empty ('') so you can set your password directly on your first visit to /admin.
    'INITIAL_ADMIN_PASSWORD' => getenv('XT_INITIAL_ADMIN_PASSWORD') ?: '',

    // Leave empty ('') to auto-generate a secure 256-bit HMAC secret in MySQL `app_secrets`.
    'APP_AUTH_SECRET' => getenv('XT_APP_AUTH_SECRET') ?: '',

    'UPLOAD_DIR' => dirname(__DIR__) . '/uploads',
    'PRIVATE_STORAGE_DIR' => __DIR__ . '/private-storage',

    // Messenger AI Agent server-only secrets (set via env or cPanel api/config.php)
    'GEMINI_API_KEY' => getenv('GEMINI_API_KEY') ?: '',
    'META_APP_ID' => getenv('META_APP_ID') ?: '',
    'META_APP_SECRET' => getenv('META_APP_SECRET') ?: '',
    'META_PAGE_ID' => getenv('META_PAGE_ID') ?: '',
    'META_PAGE_ACCESS_TOKEN' => getenv('META_PAGE_ACCESS_TOKEN') ?: '',
    'META_VERIFY_TOKEN' => getenv('META_VERIFY_TOKEN') ?: '',
    'META_GRAPH_API_VERSION' => getenv('META_GRAPH_API_VERSION') ?: 'v21.0',
];
