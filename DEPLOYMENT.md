# XING TAI Solar Service Center — Production Deployment Guide

## 1. Architecture Overview
- **Frontend**: React 19 + TypeScript + Tailwind CSS v4 (Vite SPA, builds to `dist/`).
- **Database**: Cloud Firestore (`firebase-applet-config.json` with explicit `firestoreDatabaseId`).
- **Authentication**: Firebase Authentication (Single Main Administrator: `xingtaisolar@gmail.com`).
- **File Storage**: Firebase Storage (`storage.rules` enforcing MIME type and file size limits).
- **Hosting**: Firebase Hosting (recommended for static SPA) or Google Cloud Run.

## 2. Environment Configuration
1. Copy `.env.example` to `.env` if running optional external services.
2. Firebase client config is stored in `/firebase-applet-config.json`. Never commit private service account JSON files or Admin SDK keys into this repository.
3. Optional Firebase App Check: Set `VITE_RECAPTCHA_ENTERPRISE_SITE_KEY` or `VITE_RECAPTCHA_V3_SITE_KEY` after enabling App Check in the Firebase Console.

## 3. Enabling Email/Password Admin Login (Optional)
Google Sign-In is pre-configured for `xingtaisolar@gmail.com`. To also enable Email/Password login and Password Reset from `/admin`:
1. Open Firebase Console -> **Authentication** -> **Sign-in method**.
2. Click **Add new provider** -> **Email/Password** -> Enable -> Save.
3. Under **Users**, create or verify the single admin account (`xingtaisolar@gmail.com`) and ensure its email is marked verified.
4. Keep public sign-ups closed in the app (no registration routes exist).

## 4. Security Rules Deployment
Deploy both Firestore and Storage rules using the Firebase CLI:
```bash
npm install -g firebase-tools
firebase login
firebase use <YOUR_FIREBASE_PROJECT_ID>
firebase deploy --only firestore:rules,firestore:indexes,storage
```

## 5. Production Build & Hosting Deployment
```bash
npm ci
npm run build
firebase deploy --only hosting
```

## 6. Custom Domain & HTTPS Setup
1. In Firebase Console -> **Hosting** -> **Add custom domain**.
2. Enter your own registered domain (do not use placeholder domains).
3. Add the TXT verification record at your DNS registrar.
4. Once verified, add the A / AAAA records provided by Firebase Hosting.
5. Firebase automatically provisions and renews the SSL/TLS HTTPS certificate (typically within 1–24 hours).
6. Update `public/sitemap.xml` `<loc>` entries to your verified `https://` custom domain before rebuilding.

## 7. Automated Firestore Backups
Enable scheduled backups in Google Cloud / Firebase Console:
- Open **Firestore** -> **Backups & Recovery** -> create a daily or weekly backup schedule in your database's region.
- Alternatively, run scheduled exports with `gcloud firestore export gs://<YOUR_BACKUP_BUCKET> --database=<YOUR_DATABASE_ID>`.

## 8. Initial Catalog Seeding
Sign in to `/admin` as `xingtaisolar@gmail.com` and click **Publish Starter Catalog & Content** once from the Admin Overview panel to populate Firestore with XING TAI's initial categories, products, hero slides, solutions, services, projects, articles, FAQs, reviews, downloads, and company settings.
