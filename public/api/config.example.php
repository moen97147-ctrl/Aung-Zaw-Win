<?php
/**
 * XING TAI Solar Service Center - Server Configuration Template
 * Copy or edit api/config.php on your z.com cPanel File Manager with your MySQL database details.
 */
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'config.example.php') {
    http_response_code(403);
    exit;
}

return [
    // MySQL Database settings from z.com cPanel -> Manage My Databases / Database Wizard
    'DB_HOST' => 'localhost',
    'DB_PORT' => 3306,
    'DB_NAME' => 'your_cpanel_db_name',
    'DB_USER' => 'your_cpanel_db_user',
    'DB_PASS' => 'your_cpanel_db_password',

    // Single Main Administrator Email
    'ADMIN_EMAIL' => 'xingtaisolar@gmail.com',

    // Optional: Leave empty ('') to create your admin password directly on your first visit to /admin.
    // Or set a temporary password here if you ever need to reset access, then clear it after changing password in Admin Settings.
    'INITIAL_ADMIN_PASSWORD' => '',

    // Optional: Leave empty ('') to auto-generate and store a cryptographic secret in MySQL `app_secrets`.
    'APP_AUTH_SECRET' => '',

    // Storage directories
    'UPLOAD_DIR' => dirname(__DIR__) . '/uploads',
    'PRIVATE_STORAGE_DIR' => __DIR__ . '/private-storage',

    // ========================================================================
    // FACEBOOK MESSENGER AI CUSTOMER SERVICE AGENT SECRETS (SERVER-ONLY)
    // Set these values directly here on z.com cPanel File Manager OR via env.
    // Never commit real secrets to Git or expose them in frontend files.
    // ========================================================================
    'GEMINI_API_KEY' => getenv('GEMINI_API_KEY') ?: '',
    'META_APP_ID' => getenv('META_APP_ID') ?: '',
    'META_APP_SECRET' => getenv('META_APP_SECRET') ?: '',
    'META_PAGE_ID' => getenv('META_PAGE_ID') ?: '',
    'META_PAGE_ACCESS_TOKEN' => getenv('META_PAGE_ACCESS_TOKEN') ?: '',
    'META_VERIFY_TOKEN' => getenv('META_VERIFY_TOKEN') ?: '',
    'META_GRAPH_API_VERSION' => getenv('META_GRAPH_API_VERSION') ?: 'v21.0',
];
