export const ROLES = Object.freeze({
  ADMIN: 'ADMIN',
  OPS_MANAGER: 'OPS_MANAGER',
  WAREHOUSE: 'WAREHOUSE',
  VIEWER: 'VIEWER',
});

export const ROLE_VALUES = Object.freeze(Object.values(ROLES));

const ALL_ROLES = Object.freeze([ROLES.ADMIN, ROLES.OPS_MANAGER, ROLES.WAREHOUSE, ROLES.VIEWER]);
const MANAGER_ROLES = Object.freeze([ROLES.ADMIN, ROLES.OPS_MANAGER]);
const OPS_AND_WAREHOUSE = Object.freeze([ROLES.ADMIN, ROLES.OPS_MANAGER, ROLES.WAREHOUSE]);

/**
 * Central permission -> allowed roles map (single source of truth for RBAC).
 */
export const PERMISSIONS = Object.freeze({
  'shipment:read': ALL_ROLES,
  'shipment:create': MANAGER_ROLES,
  'shipment:event': OPS_AND_WAREHOUSE,
  'inventory:read': ALL_ROLES,
  'inventory:move': OPS_AND_WAREHOUSE,
  'restock:approve': MANAGER_ROLES,
  'simulation:control': MANAGER_ROLES,
  'user:manage': Object.freeze([ROLES.ADMIN]),
});

export function hasPermission(role, permission) {
  const allowed = PERMISSIONS[permission];
  return Array.isArray(allowed) && allowed.includes(role);
}

export function getPermissionsForRole(role) {
  return Object.entries(PERMISSIONS)
    .filter(([, roles]) => roles.includes(role))
    .map(([perm]) => perm);
}

export const TOKEN_PURPOSES = Object.freeze({
  EMAIL_VERIFY: 'EMAIL_VERIFY',
  LOGIN_OTP: 'LOGIN_OTP',
  PASSWORD_RESET: 'PASSWORD_RESET',
});

export const AUDIT_ACTIONS = Object.freeze([
  'SIGNUP',
  'EMAIL_VERIFIED',
  'LOGIN_OTP_SENT',
  'LOGIN_SUCCESS',
  'LOGIN_FAILURE',
  'ACCOUNT_LOCKED',
  'PASSWORD_RESET_REQUESTED',
  'PASSWORD_RESET_COMPLETED',
  'LOGOUT',
  'ROLE_UPDATED',
]);

export const PASSWORD_MIN_LENGTH = 10;
export const PASSWORD_MAX_LENGTH = 128;

export const OTP_TTL_MS = 10 * 60 * 1000;
export const RESET_TTL_MS = 15 * 60 * 1000;
export const SESSION_TTL_MS = 15 * 60 * 1000;
export const SESSION_JWT_EXPIRES_IN = '15m';

export const MAX_TOKEN_ATTEMPTS = 5;
export const MAX_LOGIN_FAILURES = 5;
export const LOCKOUT_DURATION_MS = 15 * 60 * 1000;

export const SESSION_COOKIE_NAME = 'dm_session';

export const AUTH_IP_RATE_LIMIT = Object.freeze({
  windowMs: 15 * 60 * 1000,
  max: 60,
});

export const AUTH_EMAIL_RATE_LIMIT = Object.freeze({
  windowMs: 10 * 60 * 1000,
  max: 12,
});

export const DEMO_USERS = Object.freeze([
  { email: 'admin@dundermifflin.com', role: ROLES.ADMIN, envKey: 'DEMO_ADMIN_PASSWORD', fallback: 'Admin@Dunder2026!' },
  { email: 'ops@dundermifflin.com', role: ROLES.OPS_MANAGER, envKey: 'DEMO_OPS_PASSWORD', fallback: 'OpsMgr@Dunder2026!' },
  { email: 'warehouse@dundermifflin.com', role: ROLES.WAREHOUSE, envKey: 'DEMO_WAREHOUSE_PASSWORD', fallback: 'Warehouse@Dunder2026!' },
  { email: 'viewer@dundermifflin.com', role: ROLES.VIEWER, envKey: 'DEMO_VIEWER_PASSWORD', fallback: 'Viewer@Dunder2026!' },
]);

export const DEMO_EMAIL_SET = new Set(DEMO_USERS.map((u) => u.email));
