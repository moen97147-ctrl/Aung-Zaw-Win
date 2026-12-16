-- XING TAI Solar Service Center - MySQL / MariaDB Schema
-- Import this file into your z.com cPanel phpMyAdmin database.

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS `admin_users` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `email` VARCHAR(160) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` VARCHAR(40) NOT NULL DEFAULT 'main_admin',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `app_secrets` (
  `secret_key` VARCHAR(64) NOT NULL PRIMARY KEY,
  `secret_value` VARCHAR(255) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `site_settings` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `data` LONGTEXT NOT NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `categories` (
  `id` VARCHAR(140) NOT NULL PRIMARY KEY,
  `slug` VARCHAR(140) DEFAULT NULL,
  `published` TINYINT(1) NOT NULL DEFAULT 1,
  `sort_order` INT NOT NULL DEFAULT 10,
  `data` LONGTEXT NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_categories_pub_sort` (`published`, `sort_order`),
  INDEX `idx_categories_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `products` (
  `id` VARCHAR(140) NOT NULL PRIMARY KEY,
  `slug` VARCHAR(140) DEFAULT NULL,
  `published` TINYINT(1) NOT NULL DEFAULT 1,
  `sort_order` INT NOT NULL DEFAULT 10,
  `data` LONGTEXT NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_products_pub_sort` (`published`, `sort_order`),
  INDEX `idx_products_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `banners` (
  `id` VARCHAR(140) NOT NULL PRIMARY KEY,
  `slug` VARCHAR(140) DEFAULT NULL,
  `published` TINYINT(1) NOT NULL DEFAULT 1,
  `sort_order` INT NOT NULL DEFAULT 1,
  `data` LONGTEXT NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_banners_pub_sort` (`published`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `solutions` (
  `id` VARCHAR(140) NOT NULL PRIMARY KEY,
  `slug` VARCHAR(140) DEFAULT NULL,
  `published` TINYINT(1) NOT NULL DEFAULT 1,
  `sort_order` INT NOT NULL DEFAULT 10,
  `data` LONGTEXT NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_solutions_pub_sort` (`published`, `sort_order`),
  INDEX `idx_solutions_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `services` (
  `id` VARCHAR(140) NOT NULL PRIMARY KEY,
  `slug` VARCHAR(140) DEFAULT NULL,
  `published` TINYINT(1) NOT NULL DEFAULT 1,
  `sort_order` INT NOT NULL DEFAULT 10,
  `data` LONGTEXT NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_services_pub_sort` (`published`, `sort_order`),
  INDEX `idx_services_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `projects` (
  `id` VARCHAR(140) NOT NULL PRIMARY KEY,
  `slug` VARCHAR(140) DEFAULT NULL,
  `published` TINYINT(1) NOT NULL DEFAULT 1,
  `sort_order` INT NOT NULL DEFAULT 10,
  `data` LONGTEXT NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_projects_pub_sort` (`published`, `sort_order`),
  INDEX `idx_projects_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `articles` (
  `id` VARCHAR(140) NOT NULL PRIMARY KEY,
  `slug` VARCHAR(140) DEFAULT NULL,
  `published` TINYINT(1) NOT NULL DEFAULT 1,
  `sort_order` INT NOT NULL DEFAULT 10,
  `data` LONGTEXT NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_articles_pub` (`published`),
  INDEX `idx_articles_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `faqs` (
  `id` VARCHAR(140) NOT NULL PRIMARY KEY,
  `slug` VARCHAR(140) DEFAULT NULL,
  `published` TINYINT(1) NOT NULL DEFAULT 1,
  `sort_order` INT NOT NULL DEFAULT 10,
  `data` LONGTEXT NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_faqs_pub_sort` (`published`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `reviews` (
  `id` VARCHAR(140) NOT NULL PRIMARY KEY,
  `slug` VARCHAR(140) DEFAULT NULL,
  `published` TINYINT(1) NOT NULL DEFAULT 1,
  `sort_order` INT NOT NULL DEFAULT 10,
  `data` LONGTEXT NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_reviews_pub_sort` (`published`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `downloads` (
  `id` VARCHAR(140) NOT NULL PRIMARY KEY,
  `slug` VARCHAR(140) DEFAULT NULL,
  `published` TINYINT(1) NOT NULL DEFAULT 1,
  `sort_order` INT NOT NULL DEFAULT 10,
  `data` LONGTEXT NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_downloads_pub` (`published`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `popup_campaigns` (
  `id` VARCHAR(140) NOT NULL PRIMARY KEY,
  `enabled` TINYINT(1) NOT NULL DEFAULT 1,
  `published` TINYINT(1) NOT NULL DEFAULT 0,
  `sort_order` INT NOT NULL DEFAULT 1,
  `data` LONGTEXT NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_popups_pub_en_sort` (`published`, `enabled`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `job_positions` (
  `id` VARCHAR(140) NOT NULL PRIMARY KEY,
  `slug` VARCHAR(140) DEFAULT NULL,
  `published` TINYINT(1) NOT NULL DEFAULT 1,
  `sort_order` INT NOT NULL DEFAULT 10,
  `data` LONGTEXT NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_jobs_pub` (`published`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `inquiries` (
  `id` VARCHAR(140) NOT NULL PRIMARY KEY,
  `reference_number` VARCHAR(64) NOT NULL,
  `inquiry_type` VARCHAR(40) NOT NULL,
  `customer_name` VARCHAR(120) NOT NULL,
  `phone` VARCHAR(40) NOT NULL,
  `email` VARCHAR(160) NOT NULL DEFAULT '',
  `city_township` VARCHAR(120) NOT NULL,
  `status` VARCHAR(32) NOT NULL DEFAULT 'new',
  `quoted_amount_mmk` BIGINT NOT NULL DEFAULT 0,
  `data` LONGTEXT NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_inquiries_status_created` (`status`, `created_at`),
  INDEX `idx_inquiries_ref` (`reference_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `job_applications` (
  `id` VARCHAR(140) NOT NULL PRIMARY KEY,
  `application_reference` VARCHAR(64) NOT NULL,
  `position_id` VARCHAR(140) NOT NULL,
  `position_title` VARCHAR(180) NOT NULL,
  `full_name` VARCHAR(120) NOT NULL,
  `phone` VARCHAR(40) NOT NULL,
  `email` VARCHAR(160) NOT NULL DEFAULT '',
  `status` VARCHAR(32) NOT NULL DEFAULT 'new',
  `data` LONGTEXT NOT NULL,
  `submitted_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_job_apps_status_sub` (`status`, `submitted_at`),
  INDEX `idx_job_apps_pos` (`position_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `rate_limits` (
  `rate_key` VARCHAR(120) NOT NULL PRIMARY KEY,
  `last_hit` BIGINT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `visitor_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `visitor_id` VARCHAR(64) NOT NULL,
  `ip_address` VARCHAR(64) NOT NULL DEFAULT '',
  `country` VARCHAR(64) NOT NULL DEFAULT '',
  `page_path` VARCHAR(255) NOT NULL DEFAULT '/',
  `page_title` VARCHAR(180) NOT NULL DEFAULT '',
  `referrer_host` VARCHAR(160) NOT NULL DEFAULT '',
  `referrer_url` VARCHAR(500) NOT NULL DEFAULT '',
  `device_type` VARCHAR(24) NOT NULL DEFAULT 'Desktop',
  `browser` VARCHAR(48) NOT NULL DEFAULT 'Other',
  `os` VARCHAR(48) NOT NULL DEFAULT 'Other',
  `lang` VARCHAR(10) NOT NULL DEFAULT 'my',
  `visited_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_visitor_visited_at` (`visited_at`),
  INDEX `idx_visitor_id_at` (`visitor_id`, `visited_at`),
  INDEX `idx_visitor_page` (`page_path`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- XING TAI SOLAR - FACEBOOK MESSENGER AI CUSTOMER SERVICE AGENT TABLES
-- ============================================================================

CREATE TABLE IF NOT EXISTS `messenger_ai_settings` (
  `id` VARCHAR(32) NOT NULL PRIMARY KEY,
  `ai_enabled` TINYINT(1) NOT NULL DEFAULT 1,
  `messenger_replies_enabled` TINYINT(1) NOT NULL DEFAULT 0,
  `testing_mode` TINYINT(1) NOT NULL DEFAULT 1,
  `agent_name` VARCHAR(120) NOT NULL DEFAULT 'XING TAI Solar AI Assistant',
  `model_name` VARCHAR(80) NOT NULL DEFAULT 'gemini-4-hydrogen',
  `default_tone` VARCHAR(80) NOT NULL DEFAULT 'polite_professional',
  `system_instructions` LONGTEXT NOT NULL,
  `fallback_message_en` TEXT NOT NULL,
  `fallback_message_my` TEXT NOT NULL,
  `handover_keywords_json` TEXT NOT NULL,
  `max_history_turns` INT NOT NULL DEFAULT 8,
  `rate_limit_per_min` INT NOT NULL DEFAULT 12,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `messenger_knowledge_base` (
  `id` VARCHAR(120) NOT NULL PRIMARY KEY,
  `category` VARCHAR(80) NOT NULL DEFAULT 'general',
  `title` VARCHAR(180) NOT NULL,
  `content_en` TEXT NOT NULL,
  `content_my` TEXT NOT NULL,
  `tags` VARCHAR(255) NOT NULL DEFAULT '',
  `published` TINYINT(1) NOT NULL DEFAULT 1,
  `sort_order` INT NOT NULL DEFAULT 10,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_kb_pub_cat` (`published`, `category`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `messenger_warranties` (
  `id` VARCHAR(120) NOT NULL PRIMARY KEY,
  `product_model` VARCHAR(120) NOT NULL DEFAULT '',
  `product_name` VARCHAR(180) NOT NULL,
  `warranty_period` VARCHAR(120) NOT NULL,
  `coverage_en` TEXT NOT NULL,
  `coverage_my` TEXT NOT NULL,
  `exclusions_en` TEXT NOT NULL,
  `exclusions_my` TEXT NOT NULL,
  `claim_process_en` TEXT NOT NULL,
  `claim_process_my` TEXT NOT NULL,
  `published` TINYINT(1) NOT NULL DEFAULT 1,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_warranty_pub` (`published`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `messenger_staff` (
  `id` VARCHAR(80) NOT NULL PRIMARY KEY,
  `name` VARCHAR(120) NOT NULL,
  `role` VARCHAR(100) NOT NULL DEFAULT 'Solar Support Specialist',
  `email` VARCHAR(160) NOT NULL DEFAULT '',
  `phone` VARCHAR(40) NOT NULL DEFAULT '',
  `active` TINYINT(1) NOT NULL DEFAULT 1,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `messenger_conversations` (
  `psid` VARCHAR(100) NOT NULL PRIMARY KEY,
  `customer_name` VARCHAR(160) NOT NULL DEFAULT '',
  `profile_pic` VARCHAR(500) NOT NULL DEFAULT '',
  `status` VARCHAR(32) NOT NULL DEFAULT 'ai_active',
  `handling_mode` VARCHAR(16) NOT NULL DEFAULT 'ai',
  `assigned_staff_id` VARCHAR(80) NOT NULL DEFAULT '',
  `assigned_staff_name` VARCHAR(120) NOT NULL DEFAULT '',
  `staff_notes` TEXT NOT NULL,
  `last_message` TEXT NOT NULL,
  `last_message_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `last_customer_message_at` DATETIME NULL DEFAULT NULL,
  `unread_count` INT NOT NULL DEFAULT 0,
  `detected_lang` VARCHAR(10) NOT NULL DEFAULT 'my',
  `asked_topics_json` TEXT NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_conv_status_time` (`status`, `last_message_at`),
  INDEX `idx_conv_mode` (`handling_mode`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `messenger_messages` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `psid` VARCHAR(100) NOT NULL,
  `mid` VARCHAR(180) NULL DEFAULT NULL,
  `sender_type` VARCHAR(16) NOT NULL DEFAULT 'customer',
  `staff_name` VARCHAR(120) NOT NULL DEFAULT '',
  `message_text` TEXT NOT NULL,
  `payload_type` VARCHAR(24) NOT NULL DEFAULT 'text',
  `confidence` VARCHAR(16) NOT NULL DEFAULT '',
  `handover_triggered` TINYINT(1) NOT NULL DEFAULT 0,
  `intent` VARCHAR(80) NOT NULL DEFAULT '',
  `referenced_products_json` TEXT NOT NULL,
  `delivery_status` VARCHAR(24) NOT NULL DEFAULT 'received',
  `api_error` TEXT NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uniq_msg_mid` (`mid`),
  INDEX `idx_msg_psid_time` (`psid`, `created_at`),
  INDEX `idx_msg_sender` (`sender_type`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `messenger_handovers` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `psid` VARCHAR(100) NOT NULL,
  `customer_name` VARCHAR(160) NOT NULL DEFAULT '',
  `trigger_type` VARCHAR(48) NOT NULL DEFAULT 'manual',
  `reason` VARCHAR(255) NOT NULL DEFAULT '',
  `summary` TEXT NOT NULL,
  `status` VARCHAR(24) NOT NULL DEFAULT 'open',
  `assigned_staff_id` VARCHAR(80) NOT NULL DEFAULT '',
  `assigned_staff_name` VARCHAR(120) NOT NULL DEFAULT '',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_handover_status` (`status`, `created_at`),
  INDEX `idx_handover_psid` (`psid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `messenger_system_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `level` VARCHAR(16) NOT NULL DEFAULT 'info',
  `source` VARCHAR(32) NOT NULL DEFAULT 'webhook',
  `event` VARCHAR(160) NOT NULL,
  `details` TEXT NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_logs_time` (`created_at`),
  INDEX `idx_logs_level` (`level`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
