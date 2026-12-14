# XING TAI Solar Service Center — z.com Hosting Deployment Guide (PHP + MySQL)

This project runs completely on **z.com (cPanel)** using **Apache + PHP + MySQL** (no Firebase or Node server required).

## 1. Build the Production Bundle
```bash
npm install
npm run build
```
The build outputs everything inside `dist/`, including:
- `.htaccess` (React SPA routing + Apache `Authorization` header forwarding + excludes `/api` and `/uploads`)
- `api/index.php`, `api/config.php`, `api/schema.sql`, `api/.htaccess`, `api/private-storage/.htaccess`
- `uploads/.htaccess`
- Static assets (`assets/`, `src/assets/`, `robots.txt`, `sitemap.xml`)

## 2. Create MySQL Database in z.com cPanel
1. Open **cPanel → Manage My Databases** (or **Database Wizard**).
2. Create a database (e.g., `cpaneluser_xingtai`) and a MySQL user with **ALL PRIVILEGES**.
3. Open **cPanel → phpMyAdmin**, select the new database, and **Import** `dist/api/schema.sql`.

## 3. Upload Files & Configure `api/config.php`
1. Upload the contents of `dist/` into `public_html/` using **cPanel File Manager** (make sure "Show Hidden Files (dotfiles)" is enabled so `.htaccess` files are uploaded).
2. Edit `public_html/api/config.php` and set:
   - `DB_NAME`
   - `DB_USER`
   - `DB_PASS`
3. Make sure PHP 8.1+ is active in **cPanel → Select PHP Version** (`pdo_mysql` and `fileinfo` extensions enabled).

## 4. First-Time Admin Setup & Starter Data
1. Visit `https://xingtaisolar.com/admin`.
2. Create the initial password for `xingtaisolar@gmail.com` (locked automatically after creation).
3. Click **Publish Starter Catalog & Content** on the Overview tab to populate MySQL with products, categories, banners, projects, FAQs, and initial jobs.
