import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateAdminAccess, ADMIN_PANEL_DRAFT } from '../src/adminPolicy.js';

const MOCK_ALLOWLIST = ['mock-admin@example.test'];

const mockVerifier = async (token) => {
  const table = {
    'valid-mock-admin': { uid: 'u-admin-1', email: 'mock-admin@example.test', email_verified: true },
    'valid-mock-teacher': { uid: 'u-teacher-1', email: 'teacher@example.test', email_verified: true, role: 'teacher_moderator' },
    'unverified-allowlisted': { uid: 'u-unv-1', email: 'mock-admin@example.test', email_verified: false },
    'valid-student': { uid: 'u-stu-1', email: 'student@example.test', email_verified: true },
    'unverified-claim': { uid: 'u-unv-2', email: 'teacher@example.test', email_verified: false, role: 'coordinator' }
  };
  if (token === 'throw-expired') throw new Error('token expired');
  return table[token] || null;
};

test('evaluateAdminAccess rejects missing header, empty bearer, Explorer Code, and guest session keys with 401', async () => {
  assert.deepEqual(
    await evaluateAdminAccess({ authHeader: '', verifyToken: mockVerifier, allowedEmails: MOCK_ALLOWLIST }),
    { ok: false, status: 401, error: 'auth_required' }
  );
  assert.deepEqual(
    await evaluateAdminAccess({ authHeader: 'Bearer   ', verifyToken: mockVerifier, allowedEmails: MOCK_ALLOWLIST }),
    { ok: false, status: 401, error: 'auth_required' }
  );
  // Explorer code and session entry key MUST never be accepted as auth tokens
  assert.deepEqual(
    await evaluateAdminAccess({ authHeader: 'Bearer PV-DEMO-4K7M', verifyToken: mockVerifier, allowedEmails: MOCK_ALLOWLIST }),
    { ok: false, status: 401, error: 'invalid_token' }
  );
  assert.deepEqual(
    await evaluateAdminAccess({ authHeader: 'Bearer pv-abc123-def456', verifyToken: mockVerifier, allowedEmails: MOCK_ALLOWLIST }),
    { ok: false, status: 401, error: 'invalid_token' }
  );
  assert.deepEqual(
    await evaluateAdminAccess({ authHeader: 'Bearer throw-expired', verifyToken: mockVerifier, allowedEmails: MOCK_ALLOWLIST }),
    { ok: false, status: 401, error: 'invalid_token' }
  );
});

test('evaluateAdminAccess rejects non-admin students and unverified emails with 403', async () => {
  assert.deepEqual(
    await evaluateAdminAccess({ authHeader: 'Bearer valid-student', verifyToken: mockVerifier, allowedEmails: MOCK_ALLOWLIST }),
    { ok: false, status: 403, error: 'coordinator_only' }
  );
  assert.deepEqual(
    await evaluateAdminAccess({ authHeader: 'Bearer unverified-allowlisted', verifyToken: mockVerifier, allowedEmails: MOCK_ALLOWLIST }),
    { ok: false, status: 403, error: 'coordinator_only' }
  );
  assert.deepEqual(
    await evaluateAdminAccess({ authHeader: 'Bearer unverified-claim', verifyToken: mockVerifier, allowedEmails: MOCK_ALLOWLIST }),
    { ok: false, status: 403, error: 'coordinator_only' }
  );
});

test('evaluateAdminAccess allows verified mock allowlist coordinator and custom-claim teacher_moderator', async () => {
  assert.deepEqual(
    await evaluateAdminAccess({ authHeader: 'Bearer valid-mock-admin', verifyToken: mockVerifier, allowedEmails: MOCK_ALLOWLIST }),
    { ok: true, status: 200, role: 'coordinator', uid: 'u-admin-1', email: 'mock-admin@example.test' }
  );
  assert.deepEqual(
    await evaluateAdminAccess({ authHeader: 'Bearer valid-mock-teacher', verifyToken: mockVerifier, allowedEmails: MOCK_ALLOWLIST }),
    { ok: true, status: 200, role: 'teacher_moderator', uid: 'u-teacher-1', email: 'teacher@example.test' }
  );
  // Disabling custom claims restricts teacher_moderator cleanly
  assert.deepEqual(
    await evaluateAdminAccess({
      authHeader: 'Bearer valid-mock-teacher',
      verifyToken: mockVerifier,
      allowedEmails: MOCK_ALLOWLIST,
      allowCustomClaim: false
    }),
    { ok: false, status: 403, error: 'coordinator_only' }
  );
});

test('ADMIN_PANEL_DRAFT catalogs implemented endpoints, backend-only product endpoint, and proposed modules', () => {
  assert.equal(ADMIN_PANEL_DRAFT.authModel, 'server-verified-firebase-id-token-only');
  assert.equal(ADMIN_PANEL_DRAFT.implementedInBackendAndUi.length, 6);
  assert.equal(ADMIN_PANEL_DRAFT.implementedInBackendOnly.length, 1);
  assert.equal(ADMIN_PANEL_DRAFT.implementedInBackendOnly[0].path, '/api/admin/products');
  assert.ok(ADMIN_PANEL_DRAFT.proposedControlModules.length >= 4);
});
