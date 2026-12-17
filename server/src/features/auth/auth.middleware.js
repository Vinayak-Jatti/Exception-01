import { ForbiddenError, UnauthorizedError } from '../../shared/errors/AppError.js';
import { parseCookieHeader } from '../../shared/utils/cookies.js';
import {
  SESSION_COOKIE_NAME,
  getPermissionsForRole,
  hasPermission,
} from './auth.constants.js';
import { verifySessionJwt } from './auth.crypto.js';
import { User } from './auth.model.js';

async function resolveSessionUser(rawToken) {
  if (!rawToken) {
    throw new UnauthorizedError('Authentication required');
  }

  let payload;
  try {
    payload = verifySessionJwt(rawToken);
  } catch {
    throw new UnauthorizedError('Invalid or expired session');
  }

  const user = await User.findById(payload.sub)
    .select('email role emailVerified tokenVersion')
    .lean();

  if (!user || !user.emailVerified || user.tokenVersion !== payload.tv) {
    throw new UnauthorizedError('Session expired or invalidated');
  }

  return {
    id: String(user._id),
    email: user.email,
    role: user.role,
    permissions: getPermissionsForRole(user.role),
  };
}

export async function requireAuth(req, _res, next) {
  try {
    const cookieMap = req.cookies || parseCookieHeader(req.headers?.cookie);
    const token = cookieMap?.[SESSION_COOKIE_NAME];
    req.user = await resolveSessionUser(token);
    return next();
  } catch (err) {
    return next(err);
  }
}

export function requirePermission(permission) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }
    if (!hasPermission(req.user.role, permission)) {
      return next(new ForbiddenError('Insufficient permissions for this action'));
    }
    return next();
  };
}

/**
 * Socket.io handshake authenticator reading the httpOnly session cookie.
 */
export async function authenticateSocketHandshake(socket, next) {
  try {
    const cookies = parseCookieHeader(socket.handshake?.headers?.cookie);
    const token = cookies[SESSION_COOKIE_NAME];
    socket.data.user = await resolveSessionUser(token);
    return next();
  } catch {
    return next(new Error('UNAUTHORIZED'));
  }
}
