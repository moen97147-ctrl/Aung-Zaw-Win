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
];
