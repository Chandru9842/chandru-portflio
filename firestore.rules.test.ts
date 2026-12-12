/**
 * Phase 0: Payload-First Security TDD Test Specification for Firestore Security Rules.
 * Verifies all 12 "Dirty Dozen" adversarial payloads are rejected with PERMISSION_DENIED.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

const VALID_BASE_PROFILE = {
  ownerUid: 'admin_uid_1',
  updatedAt: 'SERVER_TIMESTAMP',
  updatedAtIso: '2026-12-12T07:45:00.000Z',
  version: 2,
  identity: { fullName: 'Chandru Mohan', title: 'Principal Systems Architect' },
  about: { aboutBadge: 'ABOUT ME', aboutHeading: 'About Chandru', biography: 'Systems architect.' },
  hero: { heroName: 'CHANDRU M', heroVisibility: true },
  media: { profileImage: '/assets/aistudio/chandru_portrait_cutout.webp' },
  seo: { seoTitle: 'Chandru M | Full-Stack, MERN & AI Software Engineer' },
  layout: { sectionLayouts: { about: 'half-arc-portrait' } },
};

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Profile Overwrite',
    operation: 'create',
    path: '/portfolio_public/profile',
    auth: null,
    payload: VALID_BASE_PROFILE,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Non-Admin Authenticated Profile Overwrite',
    operation: 'update',
    path: '/portfolio_public/profile',
    auth: { uid: 'attacker_uid', email: 'attacker@example.com', email_verified: true },
    payload: { ...VALID_BASE_PROFILE, ownerUid: 'attacker_uid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified Admin Email Spoof',
    operation: 'update',
    path: '/portfolio_public/profile',
    auth: { uid: 'spoof_uid', email: 'chandrumohan550@gmail.com', email_verified: false },
    payload: { ...VALID_BASE_PROFILE, ownerUid: 'spoof_uid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow / Ghost Field Injection',
    operation: 'update',
    path: '/portfolio_public/profile',
    auth: { uid: 'admin_uid_1', email: 'chandrumohan550@gmail.com', email_verified: true },
    payload: { ...VALID_BASE_PROFILE, isSuperAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Owner UID Spoofing',
    operation: 'create',
    path: '/portfolio_public/profile',
    auth: { uid: 'admin_uid_1', email: 'chandrumohan550@gmail.com', email_verified: true },
    payload: { ...VALID_BASE_PROFILE, ownerUid: 'other_user_uid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Client Timestamp Forgery',
    operation: 'update',
    path: '/portfolio_public/profile',
    auth: { uid: 'admin_uid_1', email: 'chandrumohan550@gmail.com', email_verified: true },
    payload: { ...VALID_BASE_PROFILE, updatedAt: '1999-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Invalid Document ID Poisoning',
    operation: 'create',
    path: '/portfolio_public/' + 'x'.repeat(200),
    auth: { uid: 'admin_uid_1', email: 'chandrumohan550@gmail.com', email_verified: true },
    payload: VALID_BASE_PROFILE,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Resource Exhaustion (Oversized String)',
    operation: 'update',
    path: '/portfolio_public/profile',
    auth: { uid: 'admin_uid_1', email: 'chandrumohan550@gmail.com', email_verified: true },
    payload: { ...VALID_BASE_PROFILE, updatedAtIso: '2'.repeat(100) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Value Type Poisoning',
    operation: 'update',
    path: '/portfolio_public/profile',
    auth: { uid: 'admin_uid_1', email: 'chandrumohan550@gmail.com', email_verified: true },
    payload: { ...VALID_BASE_PROFILE, version: 'invalid_string', about: 'not_a_map' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Self-Assigned Admin Escalation',
    operation: 'create',
    path: '/admins/attacker_uid',
    auth: { uid: 'attacker_uid', email: 'attacker@example.com', email_verified: true },
    payload: {
      uid: 'attacker_uid',
      email: 'attacker@example.com',
      role: 'admin',
      createdAt: 'SERVER_TIMESTAMP',
      updatedAt: 'SERVER_TIMESTAMP',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'PII / Admin Directory Scraping',
    operation: 'list',
    path: '/admins',
    auth: { uid: 'attacker_uid', email: 'attacker@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Immutable Field Tampering on Admin Record',
    operation: 'update',
    path: '/admins/admin_uid_1',
    auth: { uid: 'admin_uid_1', email: 'chandrumohan550@gmail.com', email_verified: true },
    payload: {
      uid: 'tampered_uid',
      email: 'chandrumohan550@gmail.com',
      role: 'admin',
      createdAt: 'SERVER_TIMESTAMP',
      updatedAt: 'SERVER_TIMESTAMP',
    },
    expected: 'PERMISSION_DENIED',
  },
];
