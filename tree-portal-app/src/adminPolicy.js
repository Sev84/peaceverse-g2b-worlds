// Isolated server-side admin authorization policy & control-panel draft blueprint.
// Pure module: zero live credentials, zero Firebase writes, zero changes to server.js.

const EXPLORER_CODE_TOKEN_RE = /^PV-[A-Z0-9]{2,6}-[A-Z0-9]{4}$/i;
const SESSION_KEY_TOKEN_RE = /^pv-[a-z0-9-]{9,80}$/i;
const ALLOWED_ADMIN_ROLES = new Set(['admin', 'coordinator', 'teacher_moderator']);

export async function evaluateAdminAccess({
  authHeader = '',
  verifyToken,
  allowedEmails = [],
  allowCustomClaim = true
} = {}) {
  const header = String(authHeader || '');
  if (!header.startsWith('Bearer ')) {
    return { ok: false, status: 401, error: 'auth_required' };
  }
  const token = header.slice(7).trim();
  if (!token) {
    return { ok: false, status: 401, error: 'auth_required' };
  }
  // Explorer codes and guest session keys are convenience identifiers, NEVER authentication tokens.
  if (EXPLORER_CODE_TOKEN_RE.test(token) || SESSION_KEY_TOKEN_RE.test(token)) {
    return { ok: false, status: 401, error: 'invalid_token' };
  }
  if (typeof verifyToken !== 'function') {
    return { ok: false, status: 401, error: 'invalid_token' };
  }

  let decoded = null;
  try {
    decoded = await verifyToken(token);
  } catch {
    return { ok: false, status: 401, error: 'invalid_token' };
  }
  if (!decoded || typeof decoded !== 'object' || !decoded.uid) {
    return { ok: false, status: 401, error: 'invalid_token' };
  }

  const emailVerified = decoded.email_verified === true;
  const email = String(decoded.email || '').trim().toLowerCase();
  const normalizedAllowlist = new Set(
    (allowedEmails || []).map((e) => String(e || '').trim().toLowerCase()).filter(Boolean)
  );
  const roleClaim = String(decoded.role || '').trim().toLowerCase();

  const hasValidClaim = Boolean(allowCustomClaim && emailVerified && ALLOWED_ADMIN_ROLES.has(roleClaim));
  const hasAllowlistedEmail = Boolean(emailVerified && email && normalizedAllowlist.has(email));

  if (!hasValidClaim && !hasAllowlistedEmail) {
    return { ok: false, status: 403, error: 'coordinator_only' };
  }

  return {
    ok: true,
    status: 200,
    role: hasValidClaim ? roleClaim : 'coordinator',
    uid: decoded.uid,
    email: decoded.email || ''
  };
}

export const ADMIN_PANEL_DRAFT = {
  authModel: 'server-verified-firebase-id-token-only',
  implementedInBackendAndUi: [
    { method: 'GET', path: '/api/admin/responses', uiHook: '#load-mod', purpose: 'List all anonymous leaf wall responses (published & hidden)' },
    { method: 'PATCH', path: '/api/admin/responses/:id', uiHook: '[data-mod-toggle]', purpose: 'Publish or hide an anonymous wall response' },
    { method: 'DELETE', path: '/api/admin/responses/:id', uiHook: '[data-mod-del]', purpose: 'Delete an anonymous wall response' },
    { method: 'GET', path: '/api/admin/garden', uiHook: '#load-gmod', purpose: 'List garden flowers with messages and collaboration ideas' },
    { method: 'DELETE', path: '/api/admin/garden/:kind/:id', uiHook: '[data-gmod]', purpose: 'Hide a garden flower or collaboration idea' },
    { method: 'DELETE', path: '/api/admin/live/:kind/:id', uiHook: 'live.js', purpose: 'Hide a live chat message, Q&A question, or Q&A answer' }
  ],
  implementedInBackendOnly: [
    { method: 'POST', path: '/api/admin/products', uiHook: null, purpose: 'Add a new common product to portal_products (backend exists, no UI form yet)' }
  ],
  proposedControlModules: [
    { id: 'products-manager', title: 'Common Products Manager', requiredRole: 'coordinator', note: 'Wire existing POST /api/admin/products into the coordinator panel plus edit/archive endpoints' },
    { id: 'leaderboard-moderation', title: 'Leaderboard & Duplicate Review', requiredRole: 'coordinator', note: 'Inspect, hide or remove invalid/duplicate leaderboard entries with audit log' },
    { id: 'month-portal-controls', title: 'Monthly Branch & Maintenance Controls', requiredRole: 'admin', note: 'Toggle active monthly focus, TwinSpace/Padlet links, and read-only mode' },
    { id: 'role-management', title: 'Teacher Moderator Roles (Custom Claims)', requiredRole: 'admin', note: 'Grant/revoke teacher_moderator claims exclusively via trusted backend Admin SDK' },
    { id: 'anonymous-kpi-export', title: 'Anonymous School KPI Summary', requiredRole: 'teacher_moderator', note: 'Read-only aggregated counts by country/school without exposing student PII' }
  ]
};
