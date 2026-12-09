/**
 * One-time trusted server-side script to register the single main administrator
 * in Firestore (/admins/{uid}) and optionally assign a Firebase Auth custom claim.
 *
 * Usage (in a trusted local terminal or Cloud Shell, NEVER in frontend code):
 *   GOOGLE_APPLICATION_CREDENTIALS=/path/to/serviceAccount.json \
 *   ADMIN_EMAIL=xingtaisolar@gmail.com \
 *   FIRESTORE_DATABASE_ID=ai-studio-4a2b01a2-7442-4d54-8aba-18081a5436db \
 *   node scripts/set-admin-claim.mjs
 *
 * Requires: npm install firebase-admin (run outside the frontend bundle).
 */

console.log(
  'Run this script in a trusted server environment with firebase-admin installed ' +
    'and GOOGLE_APPLICATION_CREDENTIALS pointing to a private service account JSON file.'
);
console.log(
  'Expected env vars: ADMIN_EMAIL, FIRESTORE_DATABASE_ID, GOOGLE_APPLICATION_CREDENTIALS'
);

/*
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const adminEmail = process.env.ADMIN_EMAIL;
const databaseId = process.env.FIRESTORE_DATABASE_ID;
if (!adminEmail || !databaseId) {
  throw new Error('Set ADMIN_EMAIL and FIRESTORE_DATABASE_ID before running.');
}

const app = initializeApp({ credential: applicationDefault() });
const user = await getAuth(app).getUserByEmail(adminEmail);
await getAuth(app).setCustomUserClaims(user.uid, { mainAdmin: true });
const db = getFirestore(app, databaseId);
await db.collection('admins').doc(user.uid).set({
  email: adminEmail,
  role: 'main_admin',
  createdAt: FieldValue.serverTimestamp(),
});
console.log(`Main administrator provisioned: ${adminEmail} (${user.uid})`);
*/
