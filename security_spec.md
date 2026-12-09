# Security Specification — XING TAI Solar Service Center

## 1. Data Invariants

1. **Single Verified Main Administrator**: Only `request.auth.token.email == 'xingtaisolar@gmail.com'` with `request.auth.token.email_verified == true` (or a pre-provisioned document in `/admins/{uid}` created exclusively by the main admin / Admin SDK) can mutate catalog/CMS data or view private inquiries.
2. **No Public Registration or Self-Escalation**: No user may create, update, or delete `/admins/{uid}` documents unless they already satisfy `isMainAdmin()`.
3. **Public Read Isolation for Drafts**: Public visitors (`get` and `list`) can ONLY read documents where `resource.data.published == true` across `products`, `categories`, `projects`, `services`, `solutions`, `articles`, `faqs`, `reviews`, `banners`, and `downloads`.
4. **Strict PII Isolation for Inquiries**: Customer inquiries in `/inquiries/{inquiryId}` contain `customerName`, `phone`, `email`, and `cityTownship`. Public visitors may `create` a validated inquiry with `status == 'new'`, `adminNotes == ''`, and `quotedAmountMMK == 0`. Public visitors can NEVER `get`, `list`, `update`, or `delete` any inquiry.
5. **Path Variable Hardening**: Every single-document `get`, `create`, `update`, and `delete` enforces `isValidId(docId)` (`^[a-zA-Z0-9_\-]+$`, `<= 128` chars).
6. **Strict Keys & Anti-Shadow Fields**: Every write uses `hasAll` + `hasOnly` (on create) and `affectedKeys().hasOnly(...)` (on update) paired with `isValid[Entity](incoming())`.
7. **Temporal Integrity**: `createdAt == request.time` on `create`; `createdAt == existing().createdAt` and `updatedAt == request.time` on `update`.
8. **Bounded Arrays & Strings**: Every `string` check enforces `.size() <= MAX`; every `list` check enforces `.size() <= MAX` and checks element 0 type when non-empty.
9. **Terminal State Protection**: Once an inquiry reaches `completed` or `cancelled`, only the verified main admin may override/update status.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)

1. **Unauthenticated Product Create**: Anonymous user creates `/products/fake-panel`.
2. **Email Spoofing Attack**: Signed-in user with `email: 'xingtaisolar@gmail.com'` and `email_verified: false` tries to read `/inquiries`.
3. **Self-Admin Escalation**: Authenticated non-admin user writes `/admins/{theirUid}` with `{ role: 'main_admin' }`.
4. **PII Inquiry Scraping (`list`)**: Non-admin user calls `getDocs(collection(db, 'inquiries'))`.
5. **PII Inquiry Direct Read (`get`)**: Non-admin user calls `getDoc(doc(db, 'inquiries', 'known-id'))`.
6. **Draft Product Leak**: Public visitor queries `/products` without `where('published', '==', true)` or calls `getDoc` on an unpublished product.
7. **Shadow Field Injection on Inquiry**: Public user submits inquiry with extra ghost field `isVerified: true` or `priority: 'urgent'`.
8. **Pre-Approved Inquiry Spoofing**: Public user creates inquiry with `status: 'approved'` or `quotedAmountMMK: 1`.
9. **Timestamp Forgery**: Public user creates inquiry with client-side timestamp (`new Date('2020-01-01')`) instead of `serverTimestamp()`.
10. **ID Poisoning Attack**: Public user creates inquiry at `/inquiries/bad..id..with..200..chars...`.
11. **Oversized Payload / Denial of Wallet**: Public user submits inquiry with `message` length `10000` (> `3000`).
12. **Public Inquiry Modification / Value Poisoning**: Non-admin tries to `update` an inquiry's `status` or admin tries to set `quotedAmountMMK: 'free'` (wrong type).
