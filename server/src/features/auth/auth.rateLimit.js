import { env } from '../../config/env.js';
import { TooManyRequestsError } from '../../shared/errors/AppError.js';
import { createRateLimiter } from '../../shared/middleware/rateLimit.js';
import { AUTH_EMAIL_RATE_LIMIT, AUTH_IP_RATE_LIMIT } from './auth.constants.js';

export const authIpRateLimiter = createRateLimiter({
  windowMs: AUTH_IP_RATE_LIMIT.windowMs,
  max: env.NODE_ENV === 'test' ? 500 : AUTH_IP_RATE_LIMIT.max,
});

const emailBuckets = new Map();

function pruneExpiredBuckets(now) {
  if (emailBuckets.size < 500) return;
  for (const [key, entry] of emailBuckets.entries()) {
    if (entry.resetAt <= now) emailBuckets.delete(key);
  }
}

/**
 * Per-email sliding window limiter to defend against distributed IP credential/OTP stuffing.
 */
export function authEmailRateLimiter(req, _res, next) {
  const rawEmail = req.body?.email;
  if (!rawEmail || typeof rawEmail !== 'string') {
    return next();
  }

  const maxAllowed = env.NODE_ENV === 'test' ? 100 : AUTH_EMAIL_RATE_LIMIT.max;
  const now = Date.now();
  pruneExpiredBuckets(now);

  const key = `${req.path}:${rawEmail.trim().toLowerCase()}`;
  const bucket = emailBuckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    emailBuckets.set(key, { count: 1, resetAt: now + AUTH_EMAIL_RATE_LIMIT.windowMs });
    return next();
  }

  if (bucket.count >= maxAllowed) {
    return next(new TooManyRequestsError());
  }

  bucket.count += 1;
  return next();
}
