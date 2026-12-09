/**
 * Security Rules Verification Spec for XING TAI Solar Service Center.
 * Run against the Firebase Emulator Suite (`firebase emulators:exec`) with @firebase/rules-unit-testing.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  actor: 'anon' | 'unverified_admin_email' | 'other_verified_user' | 'main_admin';
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Product Create',
    actor: 'anon',
    operation: 'create',
    path: 'products/fake-panel',
    payload: { slug: 'fake-panel', price: 100, published: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Email Spoofing Attack (email_verified: false)',
    actor: 'unverified_admin_email',
    operation: 'list',
    path: 'inquiries',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Self-Admin Privilege Escalation',
    actor: 'other_verified_user',
    operation: 'create',
    path: 'admins/attacker-uid',
    payload: { email: 'attacker@example.com', role: 'main_admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'PII Inquiry List Scraping',
    actor: 'other_verified_user',
    operation: 'list',
    path: 'inquiries',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'PII Inquiry Direct Get',
    actor: 'anon',
    operation: 'get',
    path: 'inquiries/inq-001',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Unpublished Draft Product Read',
    actor: 'anon',
    operation: 'get',
    path: 'products/draft-unit',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Shadow Field Injection on Public Inquiry',
    actor: 'anon',
    operation: 'create',
    path: 'inquiries/inq-shadow',
    payload: {
      referenceNumber: 'XT-261208-AB12',
      inquiryType: 'product_quote',
      customerName: 'Test User',
      phone: '09795015853',
      status: 'new',
      isVerified: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Pre-Approved Inquiry Status Spoofing',
    actor: 'anon',
    operation: 'create',
    path: 'inquiries/inq-spoof',
    payload: {
      referenceNumber: 'XT-261208-CD34',
      inquiryType: 'system_quote',
      customerName: 'Test User',
      phone: '09795015853',
      status: 'approved',
      adminNotes: 'auto approved',
      quotedAmountMMK: 1,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client-Side Timestamp Forgery',
    actor: 'anon',
    operation: 'create',
    path: 'inquiries/inq-time',
    payload: {
      referenceNumber: 'XT-261208-EF56',
      createdAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Document ID Poisoning',
    actor: 'anon',
    operation: 'create',
    path: `inquiries/${'a'.repeat(180)}`,
    payload: { referenceNumber: 'XT-261208-GH78' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Oversized Message Payload (Denial of Wallet)',
    actor: 'anon',
    operation: 'create',
    path: 'inquiries/inq-big',
    payload: {
      referenceNumber: 'XT-261208-IJ90',
      message: 'X'.repeat(5000),
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Value Poisoning on Admin Update',
    actor: 'main_admin',
    operation: 'update',
    path: 'inquiries/inq-001',
    payload: {
      status: 'quoted',
      quotedAmountMMK: 'not-a-number',
    },
    expected: 'PERMISSION_DENIED',
  },
];
