import { logger } from '../../config/logger.js';
import { UnauthorizedError } from '../../shared/errors/AppError.js';
import { MAX_TOKEN_ATTEMPTS } from './auth.constants.js';
import { constantTimeHashMatch, maskEmail, sha256Hex } from './auth.crypto.js';
import { AuditLog, VerificationToken } from './auth.model.js';

const GENERIC_CODE_ERROR = 'Invalid or expired verification code';

/**
 * Invalidates prior active tokens for (userId, purpose) and stores a new SHA-256 hashed token.
 */
export async function issueHashedToken({ userId, purpose, rawSecret, ttlMs }) {
  const now = new Date();
  await VerificationToken.updateMany(
    { userId, purpose, consumedAt: null },
    { $set: { consumedAt: now } }
  );

  return VerificationToken.create({
    userId,
    purpose,
    tokenHash: sha256Hex(rawSecret),
    attempts: 0,
    maxAttempts: MAX_TOKEN_ATTEMPTS,
    expiresAt: new Date(now.getTime() + ttlMs),
    consumedAt: null,
  });
}

/**
 * Verifies a raw OTP or reset token in constant time, enforcing expiry, single-use, and max 5 attempts.
 */
export async function consumeHashedToken({ userId, purpose, candidateRaw, errorMessage = GENERIC_CODE_ERROR }) {
  const now = new Date();
  const record = await VerificationToken.findOne({
    userId,
    purpose,
    consumedAt: null,
  }).sort({ createdAt: -1 });

  if (!record || record.expiresAt <= now || record.attempts >= record.maxAttempts) {
    throw new UnauthorizedError(errorMessage);
  }

  const isMatch = constantTimeHashMatch(candidateRaw, record.tokenHash);
  if (!isMatch) {
    record.attempts += 1;
    if (record.attempts >= record.maxAttempts) {
      record.consumedAt = now;
    }
    await record.save();
    throw new UnauthorizedError(errorMessage);
  }

  record.consumedAt = now;
  await record.save();
  return record;
}

/**
 * Persists an audit trail entry with masked email PII and emits a structured log line.
 */
export async function recordAuditEvent({ action, userId = null, email = null, ip = null, metadata = {} }) {
  const emailMasked = email ? maskEmail(email) : null;
  try {
    await AuditLog.create({
      action,
      userId,
      emailMasked,
      ip,
      metadata,
    });
    logger.info('Security audit event', {
      feature: 'auth',
      action,
      userId: userId ? String(userId) : null,
      email: emailMasked,
    });
  } catch (err) {
    logger.error('Failed to persist audit event', {
      feature: 'auth',
      action,
      message: err.message,
    });
  }
}
